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

async function testMaturity(docName, label) {
  const snap = await getDoc(doc(db, 'ecb_indicators', docName));
  const rows = snap.exists() ? snap.data().rows : [];
  
  // Calculate Z for each month
  const history = [];
  rows.forEach(r => {
    if (!r.date) return;
    const bgRate = r.BG !== undefined && r.BG !== null ? Number(r.BG) : null;
    const ezRates = [];
    ezCountries.forEach(c => {
      if (r[c] !== undefined && r[c] !== null && !isNaN(Number(r[c])) && Number(r[c]) > 0) {
        ezRates.push(Number(r[c]));
      }
    });
    if (ezRates.length < 10) return;
    const mean = ezRates.reduce((s, v) => s + v, 0) / ezRates.length;
    const variance = ezRates.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / ezRates.length;
    const sigma = Math.sqrt(variance);
    
    let bgZ = null;
    if (bgRate !== null && bgRate > 0 && sigma > 0) {
      bgZ = (bgRate - mean) / sigma;
    }
    if (bgZ !== null) {
      history.push({ date: r.date, bgZ, bgRate, mean, sigma, n: ezRates.length });
    }
  });

  if (history.length === 0) {
    console.log(`No valid Z for ${label}`);
    return;
  }

  let maxItem = history.reduce((max, h) => h.bgZ > max.bgZ ? h : max, history[0]);
  let minItem = history.reduce((min, h) => h.bgZ < min.bgZ ? h : min, history[0]);
  let maxAbsItem = history.reduce((max, h) => Math.abs(h.bgZ) > Math.abs(max.bgZ) ? h : max, history[0]);

  console.log(`\n=== МАТУРИТЕТ: ${label} (${docName}) ===`);
  console.log(`Общо месеци с валиден Z: ${history.length}`);
  console.log(`Max Z: +${maxItem.bgZ.toFixed(2)} на дата ${maxItem.date} (BG: ${maxItem.bgRate}%, μ: ${maxItem.mean.toFixed(2)}%, σ: ${maxItem.sigma.toFixed(2)}, n: ${maxItem.n})`);
  console.log(`Min Z: ${minItem.bgZ.toFixed(2)} на дата ${minItem.date} (BG: ${minItem.bgRate}%, μ: ${minItem.mean.toFixed(2)}%, σ: ${minItem.sigma.toFixed(2)}, n: ${minItem.n})`);
  console.log(`Max |Z|: ${Math.abs(maxAbsItem.bgZ).toFixed(2)} на дата ${maxAbsItem.date} (Z: ${maxAbsItem.bgZ.toFixed(2)})`);
}

async function main() {
  await testMaturity('Deposits Rate up to 1Y', 'Депозити до 1 година');
  await testMaturity('Deposits Rate over 1Y', 'Депозити 1 до 2 години');
  await testMaturity('Deposits Rate over 2Y', 'Депозити над 2 години');
  await testMaturity('Deposits Rate Total', 'Депозити общо (Total)');

  // Let's also check if volume docs exist in ecb_indicators
  console.log('\n=== ПРОВЕРКА НА ОБЕМИ В FIRESTORE ===');
  const volDocs = [
    'Deposits Volume up to 1Y',
    'Deposits Volume over 1Y',
    'Deposits Volume over 2Y',
    'Deposits Volume Agreed Maturity',
    'Deposits Volume Total'
  ];
  for (const vDoc of volDocs) {
    try {
      const snap = await getDoc(doc(db, 'ecb_indicators', vDoc));
      console.log(`Документ "${vDoc}": съществува ли = ${snap.exists()}`);
      if (snap.exists()) {
        const rows = snap.data().rows || [];
        console.log(`  Брой редове: ${rows.length}`);
        if (rows.length > 0) {
          const sample = rows[rows.length - 1];
          console.log(`  Последен ред: date=${sample.date}, BG=${sample.BG}, DE=${sample.DE}`);
        }
      }
    } catch (e) {
      console.log(`Грешка при проверка на "${vDoc}":`, e.message);
    }
  }
}

main().catch(console.error);
