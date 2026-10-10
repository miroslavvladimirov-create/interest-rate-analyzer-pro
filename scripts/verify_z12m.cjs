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

async function main() {
  const snap = await getDoc(doc(db, 'ecb_indicators', 'Deposits Rate up to 1Y'));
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
    // Unbiased sample variance: n-1 (like in QuantitativeAnalysis)
    const variance = ezRates.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (ezRates.length - 1);
    const sigma = Math.sqrt(variance);
    
    let bgZ = null;
    if (bgRate !== null && bgRate > 0 && sigma > 0) {
      bgZ = (bgRate - mean) / sigma;
    }
    if (bgZ !== null) {
      history.push({ date: r.date, bgZ, bgRate, mean, sigma, n: ezRates.length });
    }
  });

  console.log(`Общо месеци: ${history.length}`);
  const latestIdx = history.length - 1;
  const latest = history[latestIdx];
  const ago12 = history[latestIdx - 12];

  console.log('\n--- СУРОВ ИЗХОД ЗА Z_t И Z_{t-12} (BG): ---');
  console.log(`Текущ месец (t): ${latest.date}`);
  console.log(`  BG лихва: ${latest.bgRate}%`);
  console.log(`  EZ средно (μ_t): ${latest.mean.toFixed(2)}%`);
  console.log(`  EZ сигма (σ_t): ${latest.sigma.toFixed(2)}`);
  console.log(`  Z_t (BG): ${latest.bgZ > 0 ? '+' : ''}${latest.bgZ.toFixed(2)}`);

  console.log(`\nМесец преди 12м (t-12): ${ago12.date}`);
  console.log(`  BG лихва: ${ago12.bgRate}%`);
  console.log(`  EZ средно (μ_{t-12}): ${ago12.mean.toFixed(2)}%`);
  console.log(`  EZ сигма (σ_{t-12}): ${ago12.sigma.toFixed(2)}`);
  console.log(`  Z_{t-12} (BG): ${ago12.bgZ > 0 ? '+' : ''}${ago12.bgZ.toFixed(2)}`);
  console.log(`  ΔZ = Z_t - Z_{t-12} = ${(latest.bgZ - ago12.bgZ).toFixed(2)}`);

  console.log('\n--- ТАБЛИЦА ПОСЛЕДНИТЕ 14 МЕСЕЦА (Z_t и Z_{t-12}): ---');
  console.log('Месец     | BG лихва | EZ μ  | EZ σ  | Z_t   | Месец (t-12) | Z_{t-12}');
  console.log('----------|----------|-------|-------|-------|--------------|---------');
  for (let i = history.length - 14; i < history.length; i++) {
    const curr = history[i];
    const prev = history[i - 12];
    console.log(
      `${curr.date} | ${curr.bgRate.toFixed(2).padStart(8)}% | ${curr.mean.toFixed(2).padStart(5)}% | ${curr.sigma.toFixed(2).padStart(5)} | ${(curr.bgZ > 0 ? '+' : '') + curr.bgZ.toFixed(2).padStart(5)} | ${prev.date}   | ${(prev.bgZ > 0 ? '+' : '') + prev.bgZ.toFixed(2).padStart(5)}`
    );
  }
}

main().catch(console.error);
