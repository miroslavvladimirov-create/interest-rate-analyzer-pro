import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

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

  const CURRENT_SCHEMA_VER = 'v3_euribor_9m';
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
      return {
        ecb: JSON.parse(cachedEcb),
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
    // Mortgage
    hpFloatSnap, hp1_5Snap, hp5_10Snap, hpOver10Snap, aprcSnap, cobSnap, hpNewBusSnap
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
    getDoc(doc(db, 'ecb_indicators', 'HP Floating up to 1Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF 1-5Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF 5-10Y')),
    getDoc(doc(db, 'ecb_indicators', 'HP IRF over 10Y')),
    getDoc(doc(db, 'ecb_indicators', 'APRC')),
    getDoc(doc(db, 'ecb_indicators', 'Cost of Borrowing HP')),
    getDoc(doc(db, 'ecb_indicators', 'HP New Business'))
  ]);

  // A. Process ECB Policy Rates
  const dfrRows = safeRows(dfrSnap);
  const mroRows = safeRows(mroSnap);
  const mlfRows = safeRows(mlfSnap);

  const ecbMap: Record<string, any> = {};
  dfrRows.forEach((r: any) => {
    if (!r.date) return;
    if (!ecbMap[r.date]) ecbMap[r.date] = { date: r.date };
    if (r.U2 !== undefined && r.U2 !== null) ecbMap[r.date].dfr = r.U2;
  });
  mroRows.forEach((r: any) => {
    if (!r.date) return;
    if (!ecbMap[r.date]) ecbMap[r.date] = { date: r.date };
    if (r.U2 !== undefined && r.U2 !== null) ecbMap[r.date].mro = r.U2;
  });
  mlfRows.forEach((r: any) => {
    if (!r.date) return;
    if (!ecbMap[r.date]) ecbMap[r.date] = { date: r.date };
    if (r.U2 !== undefined && r.U2 !== null) ecbMap[r.date].mlf = r.U2;
  });

  const sortedEcbDates = Object.keys(ecbMap).sort();
  let lastDfr: number | null = null;
  let lastMro: number | null = null;
  let lastMlf: number | null = null;

  const ecbRates = sortedEcbDates.map((d) => {
    const item = ecbMap[d];
    if (item.dfr !== undefined && item.dfr !== null) lastDfr = item.dfr; else item.dfr = lastDfr;
    if (item.mro !== undefined && item.mro !== null) lastMro = item.mro; else item.mro = lastMro;
    if (item.mlf !== undefined && item.mlf !== null) lastMlf = item.mlf; else item.mlf = lastMlf;
    return {
      ...item,
      timestamp: new Date(d).getTime()
    };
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

  const depositRates = Object.keys(depMap).sort().map((d) => ({
    ...depMap[d],
    timestamp: new Date(d).getTime()
  }));

  // D. Process Mortgage Rates
  const mortMap: Record<string, any> = {};
  const addMortSeries = (rows: any[], field: string) => {
    rows.forEach((r: any) => {
      if (!r.date) return;
      if (!mortMap[r.date]) mortMap[r.date] = { date: r.date };
      const val = (r.BG !== undefined && r.BG !== null) ? r.BG : r.U2;
      if (val !== undefined && val !== null) {
        mortMap[r.date][field] = val;
      }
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
