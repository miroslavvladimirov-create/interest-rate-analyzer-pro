import Papa from 'papaparse';
import {
  mergeMroSeries,
  buildAlignedEcbPolicySeries,
  type EcbPolicyRow,
  type MroFirestoreDocRow,
  type CorridorValidationWarning,
} from './ecbPolicyRates';

// Base URL of the ECB Data API
const ECB_BASE_URL = 'https://data-api.ecb.europa.eu/service/data';

// Fetch and parse a single ECB SDMX CSV series (with automatic retry on transient HTTP 503)
async function fetchSeries(dataflow: string, key: string): Promise<Record<string, number>> {
  const url = `${ECB_BASE_URL}/${dataflow}/${key}?format=csvdata&detail=dataonly`;

  let response: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url);
    if (response.ok) break;
    if (response.status >= 500 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      continue;
    }
    throw new Error(`Failed to fetch series ${key} (HTTP ${response.status})`);
  }
  if (!response || !response.ok) {
    throw new Error(`Failed to fetch series ${key}`);
  }
  
  const csvText = await response.text();
  
  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        const dataMap: Record<string, number> = {};
        results.data.forEach((row: any) => {
          const date = row['TIME_PERIOD'] || row['time_period'];
          const valStr = row['OBS_VALUE'] || row['obs_value'];
          
          if (date && valStr !== undefined && valStr !== null) {
            const val = parseFloat(valStr);
            if (!isNaN(val)) {
              dataMap[String(date).trim()] = val;
            }
          }
        });
        resolve(dataMap);
      },
      error: (err: any) => {
        reject(err);
      }
    });
  });
}

export interface SyncEcbRatesResult {
  rows: EcbPolicyRow[];
  mroDocRows: MroFirestoreDocRow[];
  warnings: CorridorValidationWarning[];
}

/**
 * Fetches only the MRO Minimum Bid Rate (2000–2008 variable rate tenders) map from ECB SDMX.
 */
export async function fetchMroMbrMap(): Promise<Record<string, number>> {
  return fetchSeries('FM', 'D.U2.EUR.4F.KR.MRR_MBR.LEV');
}

/**
 * Synchronizes ECB policy interest rates (MRO = FR ?? MBR, DFR, MLF) from the ECB SDMX API,
 * returning both the aligned rows, the merged MRO Firestore indicator rows (with mroSource),
 * and corridor validation warnings.
 */
export async function syncEcbRatesDetailed(): Promise<SyncEcbRatesResult> {
  try {
    // Fetch MRO Fixed Rate (MRR_FR) and MRO Minimum Bid Rate (MRR_MBR) in parallel alongside DFR & MLF
    const [mroFrMap, mroMbrMap, dfrMap, mlfMap] = await Promise.all([
      fetchSeries('FM', 'D.U2.EUR.4F.KR.MRR_FR.LEV'),
      fetchSeries('FM', 'D.U2.EUR.4F.KR.MRR_MBR.LEV'),
      fetchSeries('FM', 'D.U2.EUR.4F.KR.DFR.LEV'),
      fetchSeries('FM', 'D.U2.EUR.4F.KR.MLFR.LEV'),
    ]);

    const mroMergedMap = mergeMroSeries(mroFrMap, mroMbrMap);

    return buildAlignedEcbPolicySeries({
      mroMergedMap,
      dfrMap,
      mlfMap,
      compressUnchangedDays: true,
    });
  } catch (error) {
    console.error('Error syncing ECB Rates from SDMX:', error);
    throw error;
  }
}

/**
 * Synchronizes the ECB interest rates (MRO, DFR, MLF) from the ECB SDMX API.
 */
export async function syncEcbRates(): Promise<EcbPolicyRow[]> {
  const result = await syncEcbRatesDetailed();
  return result.rows;
}

/**
 * Synchronizes the market rates (Euribor 3M, ESTR) from the ECB SDMX API.
 */
export async function syncMarketRates(existingMarketData: any[] = []): Promise<any[]> {
  try {
    // 1. Euribor 3M: FM.D.U2.EUR.RT.MM.EURIBOR3MD_.HSTA
    // 2. ESTR: ESTR.B.EU000A2X2A25.WT (Note: ESTR dataflow ESTR)
    const [euriborMap, estrMap] = await Promise.all([
      fetchSeries('FM', 'D.U2.EUR.RT.MM.EURIBOR3MD_.HSTA'),
      fetchSeries('ESTR', 'B.EU000A2X2A25.WT')
    ]);

    const allDatesSet = new Set([
      ...Object.keys(euriborMap),
      ...Object.keys(estrMap)
    ]);

    const dates = Array.from(allDatesSet).sort();

    const mergedList: any[] = [];
    let lastEuribor: number | null = null;
    let lastEstr: number | null = null;

    // We process only history here
    dates.forEach(date => {
      if (euriborMap[date] !== undefined) lastEuribor = euriborMap[date];
      if (estrMap[date] !== undefined) lastEstr = estrMap[date];

      mergedList.push({
        date,
        estr: lastEstr,
        euribor1m: null, // ECB SDMX for 1m could be fetched too, but we fallback
        euribor3m: lastEuribor,
        euribor6m: null,
        euribor9m: null,
        euribor12m: null,
        forward3m: null,
        type: 'history',
        timestamp: new Date(date).getTime()
      });
    });

    // If we have existing forward rates, we preserve them
    const forwardRates = existingMarketData.filter(item => item.type === 'forward');
    
    return [...mergedList, ...forwardRates].sort((a, b) => {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  } catch (error) {
    console.error("Error syncing Market Rates from SDMX:", error);
    throw error;
  }
}
