const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const app = initializeApp({
  apiKey: 'AIzaSyAdV89U-NcnB6Gj4Up90YfiwgXhcrULiEY',
  projectId: 'master-data-ecb',
  storageBucket: 'master-data-ecb.firebasestorage.app',
  appId: '1:254468218540:web:6e2f416257932275e10909'
});
const db = getFirestore(app);

const ezCountries = ['AT', 'BE', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES', 'HR'];

function getCategory(R) {
  if (R === null) return 'Няма данни';
  if (R < 1.0) return 'Близо до центъра';
  if (R < 2.0) return 'Умерено отклонение';
  return 'Силно отклонение';
}

async function verifyMaturity(docName, label) {
  const snap = await getDoc(doc(db, 'ecb_indicators', docName));
  const rows = snap.exists() ? snap.data().rows : [];
  
  // 1. Calculate monthly cross-sectional sigma without BG
  const monthlyData = [];
  rows.forEach(r => {
    if (!r.date) return;
    const bgRate = r.BG !== undefined && r.BG !== null ? Number(r.BG) : null;
    const ezRate = r.U2 !== undefined && r.U2 !== null ? Number(r.U2) : null;
    
    const panelRates = [];
    ezCountries.forEach(c => {
      if (r[c] !== undefined && r[c] !== null && !isNaN(Number(r[c])) && Number(r[c]) > 0) {
        panelRates.push(Number(r[c]));
      }
    });

    let sigma = null;
    if (panelRates.length >= 10) {
      const mean = panelRates.reduce((s, v) => s + v, 0) / panelRates.length;
      const variance = panelRates.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / panelRates.length;
      sigma = Math.sqrt(variance);
    }

    let spread = null;
    if (bgRate !== null && bgRate > 0 && ezRate !== null && ezRate > 0) {
      spread = bgRate - ezRate;
    }

    monthlyData.push({ date: r.date, bgRate, ezRate, spread, sigma, n: panelRates.length });
  });

  // 2. Compute 12M moving averages
  const results = [];
  for (let i = 0; i < monthlyData.length; i++) {
    if (i < 11) continue;
    const window12 = monthlyData.slice(i - 11, i + 1);
    
    // MA12 of spread
    const spreads12 = window12.map(w => w.spread).filter(s => s !== null);
    const ma12Spread = spreads12.length >= 9 ? spreads12.reduce((s, v) => s + v, 0) / spreads12.length : null;

    // sigmaBar12
    const sigmas12 = window12.map(w => w.sigma).filter(s => s !== null && s > 0);
    const sigmaBar12 = sigmas12.length >= 9 ? sigmas12.reduce((s, v) => s + v, 0) / sigmas12.length : null;

    let R = null;
    if (ma12Spread !== null && sigmaBar12 !== null && sigmaBar12 > 0) {
      R = Math.abs(ma12Spread) / sigmaBar12;
    }

    results.push({
      date: monthlyData[i].date,
      ma12Spread: ma12Spread !== null ? Number(ma12Spread.toFixed(2)) : null,
      sigmaBar12: sigmaBar12 !== null ? Number(sigmaBar12.toFixed(2)) : null,
      R: R !== null ? Number(R.toFixed(2)) : null,
      category: getCategory(R)
    });
  }

  console.log(`\n=== ПОСЛЕДНИ 24 МЕСЕЦА ЗА: ${label} ===`);
  const last24 = results.slice(-24);
  console.table(last24.map(r => ({
    'месец': r.date,
    '|MA12|': r.ma12Spread !== null ? Math.abs(r.ma12Spread) : null,
    'σ̄12': r.sigmaBar12,
    'R = |MA12|/σ̄12': r.R,
    'категория (нова)': r.category
  })));
}

async function main() {
  await verifyMaturity('Deposits Rate up to 1Y', 'Депозити до 1 година');
  await verifyMaturity('Deposits Rate over 2Y', 'Депозити над 2 години');
}

main().catch(console.error);
