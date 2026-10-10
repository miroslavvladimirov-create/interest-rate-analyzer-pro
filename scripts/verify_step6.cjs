const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const app = initializeApp({
  apiKey: 'AIzaSyAdV89U-NcnB6Gj4Up90YfiwgXhcrULiEY',
  projectId: 'master-data-ecb',
  storageBucket: 'master-data-ecb.firebasestorage.app',
  appId: '1:254468218540:web:6e2f416257932275e10909'
});
const db = getFirestore(app);

async function main() {
  const snap = await getDoc(doc(db, 'ecb_indicators', 'Deposits Rate over 2Y'));
  const rows = snap.data().rows || [];

  const countries = new Set();
  rows.forEach(r => {
    Object.keys(r).forEach(k => {
      if (k.length === 2 && k !== 'BG' && k !== 'U2') countries.add(k);
    });
  });
  const ezCountryCodes = Array.from(countries).sort();

  // History with spread and cross-sectional sigma
  const validHistory = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rawBg = r.BG;
    const rawEz = r.U2;
    if (rawBg === null || rawBg === undefined || rawEz === null || rawEz === undefined) continue;
    const rateBg = parseFloat(Number(rawBg).toFixed(2));
    const rateEz = parseFloat(Number(rawEz).toFixed(2));
    const spread = parseFloat((rateBg - rateEz).toFixed(2));

    const rates = ezCountryCodes
      .map(c => r[c])
      .filter(v => v !== null && v !== undefined && v !== '' && !isNaN(Number(v)) && Number(v) > 0)
      .map(v => Number(v));

    let sigma = null;
    if (rates.length >= 10) {
      const mean = rates.reduce((sum, v) => sum + v, 0) / rates.length;
      const variance = rates.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (rates.length - 1);
      if (variance > 0) {
        sigma = Math.sqrt(variance);
      }
    }

    validHistory.push({
      date: r.date,
      spread,
      sigma: sigma !== null ? parseFloat(sigma.toFixed(3)) : null
    });
  }

  function getCategory(r) {
    if (r === null) return 'Няма данни';
    if (r < 0.5) return 'В рамките на ЕЗ';
    if (r <= 1.0) return 'В периферията';
    return 'Извън ЕЗ';
  }

  const tableData = [];
  const startIdx = validHistory.length - 24;

  for (let i = startIdx; i < validHistory.length; i++) {
    const item = validHistory[i];
    const month = item.date;

    // MA12 for spread
    const slice12 = validHistory.slice(i - 11, i + 1);
    const ma12 = slice12.reduce((sum, d) => sum + d.spread, 0) / slice12.length;
    const absMa12 = Math.abs(ma12);

    // Monthly sigma
    const sigmaMonthly = item.sigma;

    // R стар
    let rOld = null;
    if (sigmaMonthly !== null && sigmaMonthly > 0) {
      rOld = parseFloat((absMa12 / sigmaMonthly).toFixed(2));
    }
    const catOld = getCategory(rOld);

    // σ̄12: average of monthly sigmas over the same 12 months, requiring at least 9 valid months
    const sigmas12 = slice12.map(d => d.sigma).filter(s => s !== null && s > 0);
    let sigmaBar12 = null;
    let rNew = null;
    let catNew = 'Няма данни';

    if (sigmas12.length >= 9) {
      sigmaBar12 = sigmas12.reduce((sum, s) => sum + s, 0) / sigmas12.length;
      rNew = parseFloat((absMa12 / sigmaBar12).toFixed(2));
      catNew = getCategory(rNew);
    }

    tableData.push({
      'месец': month,
      'σ_EZ (месечна)': sigmaMonthly !== null ? parseFloat(sigmaMonthly.toFixed(2)) : null,
      'σ̄12': sigmaBar12 !== null ? parseFloat(sigmaBar12.toFixed(2)) : null,
      'R стар': rOld,
      'R нов': rNew,
      'категория стара': catOld,
      'категория нова': catNew
    });
  }

  console.log('=== СРАВНЕНИЕ: НИВО НА СПРЕДА (МЕСЕЧНО σ_EZ vs σ̄12) ЗА 24 МЕСЕЦА ===');
  console.table(tableData);
}

main();
