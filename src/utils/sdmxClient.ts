import Papa from 'papaparse';

// Base URL of the ECB Data API
const ECB_BASE_URL = 'https://data-api.ecb.europa.eu/service/data';

// Fetch and parse a single ECB SDMX CSV series
async function fetchSeries(dataflow: string, key: string): Promise<Record<string, number>> {
  const url = `${ECB_BASE_URL}/${dataflow}/${key}?format=csvdata&detail=dataonly`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch series ${key} (HTTP ${response.status})`);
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

/**
 * Synchronizes the ECB interest rates (MRO, DFR, MLF) from the ECB SDMX API.
 */
export async function syncEcbRates(): Promise<any[]> {
  try {
    // Keys for MRO, DFR, MLF
    // 1. MRO: FM.D.U2.EUR.4F.KR.MRR_FR.LEV (Daily-businessweek)
    // 2. DFR: FM.D.U2.EUR.4F.KR.DFR.LEV
    // 3. MLF: FM.D.U2.EUR.4F.KR.MLFR.LEV
    const [mroMap, dfrMap, mlfMap] = await Promise.all([
      fetchSeries('FM', 'D.U2.EUR.4F.KR.MRR_FR.LEV'),
      fetchSeries('FM', 'D.U2.EUR.4F.KR.DFR.LEV'),
      fetchSeries('FM', 'D.U2.EUR.4F.KR.MLFR.LEV')
    ]);

    // Collect all dates
    const allDatesSet = new Set([
      ...Object.keys(mroMap),
      ...Object.keys(dfrMap),
      ...Object.keys(mlfMap)
    ]);
    
    const dates = Array.from(allDatesSet).sort();
    
    // Merge dates
    const mergedList: any[] = [];
    let lastMro: number | null = null;
    let lastDfr: number | null = null;
    let lastMlf: number | null = null;

    dates.forEach(date => {
      if (mroMap[date] !== undefined) lastMro = mroMap[date];
      if (dfrMap[date] !== undefined) lastDfr = dfrMap[date];
      if (mlfMap[date] !== undefined) lastMlf = mlfMap[date];

      mergedList.push({
        date,
        mro: lastMro,
        dfr: lastDfr,
        mlf: lastMlf,
        timestamp: new Date(date).getTime()
      });
    });

    return mergedList;
  } catch (error) {
    console.error("Error syncing ECB Rates from SDMX:", error);
    throw error;
  }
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
