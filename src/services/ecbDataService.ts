import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  mergeMroSeries,
  splitMroRowsBySource,
  buildAlignedEcbPolicySeries,
  type EcbPolicyRow,
  type MroFirestoreDocRow,
  type CorridorValidationWarning,
} from '../utils/ecbPolicyRates';
import { syncEcbRatesDetailed, fetchMroMbrMap } from '../utils/sdmxClient';

export interface MasterEcbDataResult {
  ecb: any[];
  market: any[];
  mortgage: any[];
  deposit: any[];
  lastUpdated?: string;
  fromCache: boolean;
}

const safeRows = (docSnap: any): any[] => {
  if (!docSnap.exists()) return [];
  const data = docSnap.data();
  return Array.isArray(data?.rows) ? data.rows : (Array.isArray(data?.data) ? data.data : []);
};

const CURRENT_SCHEMA_VER = 'v7_dep_stocks_rates';

/**
 * Intelligently fetches and transforms master data from the user's Firestore 'ecb_indicators'
 * and 'ecb_master' collections with version-based caching (0ms load if unchanged).
 */
export async function fetchMasterEcbData(forceRefresh = false): Promise<MasterEcbDataResult> {
  const cachedLastUpdated = localStorage.getItem('master_ecb_last_updated');
  const cachedEcb = localStorage.getItem('ecb_rates_data');
  const cachedMarket = localStorage.getItem('market_rates_data');
  const cachedMortgage = localStorage.getItem('mortgage_rates_data');
  const cachedDeposit = localStorage.getItem('deposit_rates_data');

  let remoteLastUpdated: string | undefined = undefined;

  try {
    // 1. Check metadata document for version
    const metaSnap = await getDoc(doc(db, 'ecb_master', 'metadata'));
    if (metaSnap.exists()) {
      remoteLastUpdated = metaSnap.data()?.lastUpdated;
    }
  } catch (err) {
    console.warn("Could not check ecb_master/metadata:", err);
  }

  const cachedSchemaVer = localStorage.getItem('master_ecb_schema_ver');

  // 2. If version matches, schema matches, and we have complete local cache, return instant cache!
  if (
    !forceRefresh &&
    cachedSchemaVer === CURRENT_SCHEMA_VER &&
    remoteLastUpdated &&
    cachedLastUpdated === remoteLastUpdated &&
    cachedEcb &&
    cachedMarket &&
    cachedMortgage &&
    cachedDeposit
  ) {
    try {
      let parsedEcb = JSON.parse(cachedEcb);

      // TODO: премахни след синхронизация на ECB Policy MRO с mroSource
      if (
        Array.isArray(parsedEcb) &&
        parsedEcb.length > 0 &&
        !parsedEcb.some((r: any) => r?.mroSource === 'MBR')
      ) {
        try {
          const sdmxMbrDaily = await fetchMroMbrMap();
          const dfrCachedMap: Record<string, number> = {};
          const mlfCachedMap: Record<string, number> = {};
          const frCachedMap: Record<string, number> = {};
          const mbrCachedMap: Record<string, number> = {};

          for (const row of parsedEcb) {
            if (!row?.date) continue;
            const d = String(row.date);
            if (typeof row.dfr === 'number') dfrCachedMap[d] = row.dfr;
            if (typeof row.mlf === 'number') mlfCachedMap[d] = row.mlf;
            if (typeof row.mro === 'number' && row.mroSource !== 'MBR') {
              frCachedMap[d] = row.mro;
            }
            if (sdmxMbrDaily[d] !== undefined) {
              mbrCachedMap[d] = sdmxMbrDaily[d];
            }
          }

          if (Object.keys(mbrCachedMap).length > 0) {
            const enriched = buildAlignedEcbPolicySeries({
              mroMergedMap: mergeMroSeries(frCachedMap, mbrCachedMap),
              dfrMap: dfrCachedMap,
              mlfMap: mlfCachedMap,
              compressUnchangedDays: false,
            }).rows;
            if (enriched.length > 0) {
              parsedEcb = enriched;
              localStorage.setItem('ecb_rates_data', JSON.stringify(parsedEcb));
            }
          }
        } catch (mbrCacheErr) {
          console.warn(
            'MRR_MBR browser enrichment failed on cached ECB data; rendering available series without MBR:',
            mbrCacheErr
          );
        }
      }

      return {
        ecb: parsedEcb,
        market: JSON.parse(cachedMarket),
        mortgage: JSON.parse(cachedMortgage),
        deposit: JSON.parse(cachedDeposit),
        lastUpdated: remoteLastUpdated,
        fromCache: true
      };
    } catch (e) {
      console.warn("Error parsing local cache, will re-fetch:", e);
    }
  }

  // 3. Fetch all required indicator documents from ecb_indicators
  const [
    // Policy
    dfrSnap, mroSnap, mlfSnap,
    // Market
    e1mSnap, e3mSnap, e6mSnap, e1ySnap, estrSnap,
    // Deposits
    depTotalSnap, dep1ySnap, dep2ySnap, depOver2ySnap, depGrowthSnap,
    depOvernightRateSnap, depNoticeRateSnap,
    depBaseStockSnap, depTermStockTotalSnap, depTermStockUpTo1ySnap,
    depTermStock1_2ySnap, depTermStockOver2ySnap, depOvernightStockSnap, depNoticeStockSnap,
    // Mortgage
    hpFloatSnap, hp1_5Snap, hp5_10Snap, hpOver10Snap, aprcSnap, cobSnap, hpNewBusSnap,
    // Mortgage Volumes
    hpVolUpTo1ySnap, hpVol1_5Snap, hpVol5_10Snap, hpVolOver10Snap
  ] = await Promise.all([
    getDoc(doc(db, 'ecb_indicators', 'ECB Policy DFR')),
    getDoc(doc(db, 'ecb_indicators', 'ECB Policy MRO')),
    getDoc(doc(db, 'ecb_indicators', 'ECB Policy MLF')),
    getDoc(doc(db, 'ecb_indicators', 'EURIBOR 1M')),
    getDoc(doc(db, 'ecb_indicators', 'EURIBOR 3M')),
    getDoc(doc(db, 'ecb_indicators', 'EURIBOR 6M')),
    getDoc(doc(db, 'ecb_indicators', 'EURIBOR 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'ESTR Daily')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Rate Total')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Rate up to 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Rate 1-2Y')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Rate over 2Y')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Growth Rate YoY')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Overnight Rate')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Notice Rate Total')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Base Stock')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Term Stock Total')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Term Stock up to 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Term Stock 1-2Y')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Term Stock over 2Y')),
    getDoc(doc(db, 'ecb_indicators', 'Deposits Overnight Outstanding')),
    getDoc(doc(db, 'ecb_indicators', 'Dep Notice Stock Total')),
    getDoc(doc(db, 'ecb_indicators', 'HP Floating up to 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF 1-5Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF 5-10Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF over 10Y')),
    getDoc(doc(db, 'ecb_indicators', 'APRC')),
    getDoc(doc(db, 'ecb_indicators', 'Cost of Borrowing HP')),
    getDoc(doc(db, 'ecb_indicators', 'HP New Business')),
    getDoc(doc(db, 'ecb_indicators', 'HP Volume up to 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP Volume 1-5Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP Volume 5-10Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP Volume over 10Y'))
  ]);

  // A. Process ECB Policy Rates via shared mergeMroSeries + bounded forward-fill
  const dfrRows = safeRows(dfrSnap);
  const mroRows = safeRows(mroSnap);
  const mlfRows = safeRows(mlfSnap);

  const dfrMap: Record<string, number> = {};
  dfrRows.forEach((r: any) => {
    if (r?.date && typeof r.U2 === 'number') {
      dfrMap[String(r.date)] = r.U2;
    }
  });

  const mlfMap: Record<string, number> = {};
  mlfRows.forEach((r: any) => {
    if (r?.date && typeof r.U2 === 'number') {
      mlfMap[String(r.date)] = r.U2;
    }
  });

  const { frMap, mbrMap } = splitMroRowsBySource(mroRows);
  // TODO: премахни след синхронизация на ECB Policy MRO с mroSource
  if (Object.keys(mbrMap).length === 0) {
    try {
      const sdmxMbrDaily = await fetchMroMbrMap();
      for (const d of Object.keys(dfrMap)) {
        if (sdmxMbrDaily[d] !== undefined) {
          mbrMap[d] = sdmxMbrDaily[d];
        }
      }
      for (const d of Object.keys(mlfMap)) {
        if (sdmxMbrDaily[d] !== undefined) {
          mbrMap[d] = sdmxMbrDaily[d];
        }
      }
    } catch (mbrErr) {
      console.warn(
        'Could not fetch fallback MRR_MBR series from SDMX; rendering available ECB series without MBR enrichment:',
        mbrErr
      );
    }
  }
  const mroMergedMap = mergeMroSeries(frMap, mbrMap);
  const { rows: ecbRates } = buildAlignedEcbPolicySeries({
    mroMergedMap,
    dfrMap,
    mlfMap,
    compressUnchangedDays: false,
  });

  // B. Process Market Rates
  const marketMap: Record<string, any> = {};
  const addMarketSeries = (rows: any[], key: string) => {
    rows.forEach((r: any) => {
      if (!r.date) return;
      if (!marketMap[r.date]) marketMap[r.date] = { date: r.date, type: 'history' };
      if (r.U2 !== undefined && r.U2 !== null) {
        marketMap[r.date][key] = r.U2;
      }
    });
  };

  addMarketSeries(safeRows(e1mSnap), 'euribor1m');
  addMarketSeries(safeRows(e3mSnap), 'euribor3m');
  addMarketSeries(safeRows(e6mSnap), 'euribor6m');
  addMarketSeries(safeRows(e1ySnap), 'euribor1y');
  addMarketSeries(safeRows(estrSnap), 'estr');

  const sortedMarketDates = Object.keys(marketMap).sort();
  let last1m: number | null = null;
  let last3m: number | null = null;
  let last6m: number | null = null;
  let last12m: number | null = null;
  let lastEstr: number | null = null;

  const marketRates = sortedMarketDates.map((d) => {
    const item = marketMap[d];
    if (item.euribor1m !== undefined && item.euribor1m !== null) last1m = item.euribor1m; else item.euribor1m = last1m;
    if (item.euribor3m !== undefined && item.euribor3m !== null) last3m = item.euribor3m; else item.euribor3m = last3m;
    if (item.euribor6m !== undefined && item.euribor6m !== null) last6m = item.euribor6m; else item.euribor6m = last6m;
    if (item.euribor1y !== undefined && item.euribor1y !== null) last12m = item.euribor1y; else item.euribor1y = last12m;
    if (item.estr !== undefined && item.estr !== null) lastEstr = item.estr; else item.estr = lastEstr;

    // Both aliases
    item.euribor12m = item.euribor1y;

    // Linear interpolation for 9M Euribor (discontinued by EMMI in Nov 2013, derived from 6M and 12M per ISDA standard)
    if (item.euribor9m === undefined || item.euribor9m === null) {
      const e6 = item.euribor6m;
      const e12 = item.euribor12m ?? item.euribor1y;
      if (typeof e6 === 'number' && typeof e12 === 'number') {
        item.euribor9m = Number(((e6 + e12) / 2).toFixed(3));
      }
    }

    return {
      ...item,
      timestamp: new Date(d).getTime()
    };
  });

  // Set the last historical forward3m point to match current euribor3m for seamless curve connection
  if (marketRates.length > 0) {
    const lastHist = marketRates[marketRates.length - 1];
    lastHist.forward3m = lastHist.euribor3m;
  }

  // Forward projection points
  const forwardPoints = [
    { date: '2026-10-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor12m: null, euribor1y: null, forward3m: 2.45, type: 'forward', timestamp: new Date('2026-10-15').getTime() },
    { date: '2026-12-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor12m: null, euribor1y: null, forward3m: 2.35, type: 'forward', timestamp: new Date('2026-12-15').getTime() },
    { date: '2027-03-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor12m: null, euribor1y: null, forward3m: 2.22, type: 'forward', timestamp: new Date('2027-03-15').getTime() },
    { date: '2027-06-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor12m: null, euribor1y: null, forward3m: 2.15, type: 'forward', timestamp: new Date('2027-06-15').getTime() }
  ];
  marketRates.push(...forwardPoints);

  // C. Process Deposit Rates
  const depMap: Record<string, any> = {};
  const addDepSeries = (rows: any[], prefix: string) => {
    rows.forEach((r: any) => {
      if (!r.date) return;
      if (!depMap[r.date]) depMap[r.date] = { date: r.date };
      Object.keys(r).forEach((k) => {
        if (k !== 'date' && r[k] !== null && r[k] !== undefined) {
          depMap[r.date][`${prefix}_${k}`] = r[k];
        }
      });
    });
  };

  addDepSeries(safeRows(depTotalSnap), 'composite');
  addDepSeries(safeRows(dep1ySnap), 'upTo1y');
  addDepSeries(safeRows(dep2ySnap), 'over1y');
  addDepSeries(safeRows(depOver2ySnap), 'over2y');
  addDepSeries(safeRows(depGrowthSnap), 'growth');
  addDepSeries(safeRows(depOvernightRateSnap), 'overnight');
  addDepSeries(safeRows(depNoticeRateSnap), 'savings');
  addDepSeries(safeRows(depBaseStockSnap), 'volume_total');
  addDepSeries(safeRows(depTermStockTotalSnap), 'volume_term_total');
  addDepSeries(safeRows(depTermStockUpTo1ySnap), 'volume_upTo1y');
  addDepSeries(safeRows(depTermStock1_2ySnap), 'volume_over1y');
  addDepSeries(safeRows(depTermStockOver2ySnap), 'volume_over2y');
  addDepSeries(safeRows(depOvernightStockSnap), 'volume_overnight');
  addDepSeries(safeRows(depNoticeStockSnap), 'volume_savings');

  const depositRates = Object.keys(depMap).sort().map((d) => ({
    ...depMap[d],
    timestamp: new Date(d).getTime()
  }));

  // D. Process Mortgage Rates (strictly per-country keys; zero BG-to-U2 or cross-country fallback)
  const mortMap: Record<string, any> = {};
  const addMortSeries = (rows: any[], field: string) => {
    rows.forEach((r: any) => {
      if (!r.date) return;
      if (!mortMap[r.date]) mortMap[r.date] = { date: r.date };
      Object.keys(r).forEach((k) => {
        if (k !== 'date' && r[k] !== null && r[k] !== undefined) {
          mortMap[r.date][`${field}_${k}`] = r[k];
        }
      });
    });
  };

  addMortSeries(safeRows(hpFloatSnap), 'interest_upTo1y');
  addMortSeries(safeRows(hp1_5Snap), 'interest_1to5y');
  addMortSeries(safeRows(hp5_10Snap), 'interest_5to10y');
  addMortSeries(safeRows(hpOver10Snap), 'interest_over10y');
  addMortSeries(safeRows(aprcSnap), 'aprc_upTo1y');
  addMortSeries(safeRows(cobSnap), 'cost_upTo1y');
  addMortSeries(safeRows(hpNewBusSnap), 'hp_new_business');
  addMortSeries(safeRows(hpVolUpTo1ySnap), 'volume_upTo1y');
  addMortSeries(safeRows(hpVol1_5Snap), 'volume_1to5y');
  addMortSeries(safeRows(hpVol5_10Snap), 'volume_5to10y');
  addMortSeries(safeRows(hpVolOver10Snap), 'volume_over10y');

  // Compute total volume strictly when all 4 fixation buckets have finite values for the same country & date
  Object.values(mortMap).forEach((row: any) => {
    const volCountries = new Set<string>();
    Object.keys(row).forEach((k) => {
      if (
        k.startsWith('volume_upTo1y_') ||
        k.startsWith('volume_1to5y_') ||
        k.startsWith('volume_5to10y_') ||
        k.startsWith('volume_over10y_')
      ) {
        volCountries.add(k.slice(k.lastIndexOf('_') + 1));
      }
    });
    volCountries.forEach((cc) => {
      const v1 = row[`volume_upTo1y_${cc}`];
      const v2 = row[`volume_1to5y_${cc}`];
      const v3 = row[`volume_5to10y_${cc}`];
      const v4 = row[`volume_over10y_${cc}`];
      if (
        typeof v1 === 'number' &&
        Number.isFinite(v1) &&
        typeof v2 === 'number' &&
        Number.isFinite(v2) &&
        typeof v3 === 'number' &&
        Number.isFinite(v3) &&
        typeof v4 === 'number' &&
        Number.isFinite(v4)
      ) {
        row[`volume_total_${cc}`] = Number((v1 + v2 + v3 + v4).toFixed(2));
      }
    });
  });

  const mortgageRates = Object.keys(mortMap).sort().map((d) => ({
    ...mortMap[d],
    timestamp: new Date(d).getTime()
  }));

  // 4. Save to local storage for instant offline / reload performance
  try {
    if (ecbRates.length > 0) localStorage.setItem('ecb_rates_data', JSON.stringify(ecbRates));
    if (marketRates.length > 0) localStorage.setItem('market_rates_data', JSON.stringify(marketRates));
    if (depositRates.length > 0) localStorage.setItem('deposit_rates_data', JSON.stringify(depositRates));
    if (mortgageRates.length > 0) localStorage.setItem('mortgage_rates_data', JSON.stringify(mortgageRates));
    if (remoteLastUpdated) localStorage.setItem('master_ecb_last_updated', remoteLastUpdated);
    localStorage.setItem('master_ecb_schema_ver', CURRENT_SCHEMA_VER);
  } catch (e) {
    console.warn("Storage quota warning or localStorage issue:", e);
  }

  return {
    ecb: ecbRates,
    market: marketRates,
    mortgage: mortgageRates,
    deposit: depositRates,
    lastUpdated: remoteLastUpdated,
    fromCache: false
  };
}

export interface PersistEcbPolicyResult {
  rows: EcbPolicyRow[];
  mroDocRows: MroFirestoreDocRow[];
  warnings: CorridorValidationWarning[];
  firestorePersisted: boolean;
  firestoreError?: string;
}

/**
 * Shared Admin SDMX sync & persistence routine for ECB policy rates:
 * fetches FR + MBR + DFR + MLF in parallel, merges MRO with mroSource, validates dfr <= mro <= mlf,
 * updates localStorage cache, and persists the merged MRO series to doc(db, 'ecb_indicators', 'ECB Policy MRO').
 */
export async function syncAndPersistEcbPolicyRates(): Promise<PersistEcbPolicyResult> {
  const { rows, mroDocRows, warnings } = await syncEcbRatesDetailed();
  const nowIso = new Date().toISOString();

  localStorage.setItem('ecb_rates_data', JSON.stringify(rows));
  localStorage.setItem('master_ecb_schema_ver', CURRENT_SCHEMA_VER);

  let firestorePersisted = false;
  let firestoreError: string | undefined;

  try {
    await setDoc(
      doc(db, 'ecb_indicators', 'ECB Policy MRO'),
      {
        name: 'ECB Policy MRO',
        rows: mroDocRows,
        updatedAt: nowIso,
      },
      { merge: true }
    );
    await setDoc(
      doc(db, 'ecb_master', 'metadata'),
      { lastUpdated: nowIso },
      { merge: true }
    );
    localStorage.setItem('master_ecb_last_updated', nowIso);
    firestorePersisted = true;
  } catch (err: any) {
    firestoreError = String(err?.message || err);
  }

  return {
    rows,
    mroDocRows,
    warnings,
    firestorePersisted,
    firestoreError,
  };
}
