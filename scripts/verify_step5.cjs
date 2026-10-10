const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const app = initializeApp({
  apiKey: 'AIzaSyAdV89U-NcnB6Gj4Up90YfiwgXhcrULiEY',
  projectId: 'master-data-ecb',
  storageBucket: 'master-data-ecb.firebasestorage.app',
  appId: '1:254468218540:web:6e2f416257932275e10909'
});
const db = getFirestore(app);

const safeRows = (docSnap) => {
  if (!docSnap.exists()) return [];
  const data = docSnap.data();
  return Array.isArray(data?.rows) ? data.rows : (Array.isArray(data?.data) ? data.data : []);
};

function formatTick(dateStr) {
  const parts = dateStr.split('-');
  return parts[1] + '.' + parts[0];
}

function parseMonthIndex(dateStr) {
  const parts = dateStr.split('-');
  return parseInt(parts[0], 10) * 12 + parseInt(parts[1], 10);
}

function getCalendarTicksForRange(data, range) {
  if (!data || data.length === 0) return [];

  // 1 year: every month is a tick
  if (range === '1y') {
    return data.map(d => formatTick(d.date));
  }

  const ticks = [];
  const tickDates = [];

  for (let i = 0; i < data.length; i++) {
    const d = data[i].date;
    const parts = d.split('-');
    const m = parts[1];

    let match = false;
    if (range === 'max') {
      // 'Всички' -> само януари
      match = (m === '01');
    } else if (range === '5y') {
      // 5 години -> януари и юли
      match = (m === '01' || m === '07');
    } else if (range === '3y') {
      // 3 години -> януари, април, юли, октомври
      match = (m === '01' || m === '04' || m === '07' || m === '10');
    }

    if (match) {
      ticks.push(formatTick(d));
      tickDates.push(d);
    }
  }

  // Always include the last month
  const lastItem = data[data.length - 1];
  const lastDate = lastItem.date;
  const lastTick = formatTick(lastDate);

  if (ticks.length === 0) {
    return [lastTick];
  }

  if (ticks[ticks.length - 1] !== lastTick) {
    const prevDate = tickDates[tickDates.length - 1];
    const diffMonths = parseMonthIndex(lastDate) - parseMonthIndex(prevDate);
    if (diffMonths < 3) {
      ticks.pop();
      tickDates.pop();
    }
    ticks.push(lastTick);
  }

  return ticks;
}

async function main() {
  const snap = await getDoc(doc(db, 'ecb_indicators', 'Deposits Rate over 2Y'));
  const rows = snap.data().rows || [];

  // Get available EZ countries
  const countries = new Set();
  rows.forEach(r => {
    Object.keys(r).forEach(k => {
      if (k.length === 2 && k !== 'BG' && k !== 'U2') countries.add(k);
    });
  });
  const ezCountryCodes = Array.from(countries).sort();

  // 1. Build history for spread and cross-sectional sigma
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

  // --- ЗАДАЧА 1: НИВО НА СПРЕДА ЗА ПОСЛЕДНИТЕ 24 МЕСЕЦА ---
  const tableLevel = [];
  const startIdx = validHistory.length - 24;

  for (let i = startIdx; i < validHistory.length; i++) {
    const item = validHistory[i];
    const month = item.date;
    const sliceCurr = validHistory.slice(i - 11, i + 1);
    const maCurr = sliceCurr.reduce((sum, d) => sum + d.spread, 0) / sliceCurr.length;
    const absMa = Math.abs(maCurr);
    const sigma = item.sigma;

    let ratio = null;
    let category = 'Няма данни';

    if (sigma !== null && sigma > 0) {
      ratio = absMa / sigma;
      if (ratio < 0.5) {
        category = 'В рамките на ЕЗ';
      } else if (ratio <= 1.0) {
        category = 'В периферията';
      } else {
        category = 'Извън ЕЗ';
      }
    }

    tableLevel.push({
      'месец': month,
      '|MA12|': parseFloat(absMa.toFixed(2)),
      'σ_EZ': sigma !== null ? parseFloat(sigma.toFixed(2)) : null,
      'съотношение': ratio !== null ? parseFloat(ratio.toFixed(2)) : null,
      'категория': category
    });
  }

  console.log('=== ЗАДАЧА 1: НИВО НА СПРЕДА ЗА ПОСЛЕДНИТЕ 24 МЕСЕЦА ===');
  console.table(tableLevel);

  // --- ЗАДАЧА 2: КАЛЕНДАРНИ ТИКОВЕ ЗА 4-ТЕ РЕЖИМА ---
  console.log('\n=== ЗАДАЧА 2: КАЛЕНДАРНИ ТИКОВЕ ЗА 4-ТЕ РЕЖИМА ===');
  const validForTicks = validHistory.map(r => ({ date: r.date }));
  const modes = [
    { name: 'Всички (само януари)', range: 'max', slice: validForTicks },
    { name: '5 години (януари и юли)', range: '5y', slice: validForTicks.slice(-60) },
    { name: '3 години (януари, април, юли, октомври)', range: '3y', slice: validForTicks.slice(-36) },
    { name: '1 година (всеки месец)', range: '1y', slice: validForTicks.slice(-12) }
  ];

  for (const m of modes) {
    const ticks = getCalendarTicksForRange(m.slice, m.range);
    console.log(`\nРежим: ${m.name} (${ticks.length} тика)`);
    console.log(JSON.stringify(ticks));
  }

  // --- ЗАДАЧА 3: ПОСЛЕДЕН МЕСЕЦ С ДАННИ ПО ИНДИКАТОРИ ---
  console.log('\n=== ЗАДАЧА 3: ПОСЛЕДЕН МЕСЕЦ С ДАННИ ПО ИНДИКАТОРИ ===');
  const indicatorsList = [
    { label: 'Депозити до 1г. (upTo1y)', doc: 'Deposits Rate up to 1Y' },
    { label: 'Депозити 1-2г. (over1y)', doc: 'Deposits Rate 1-2Y' },
    { label: 'Депозити над 2г. (over2y)', doc: 'Deposits Rate over 2Y' },
    { label: 'Депозити общо (composite)', doc: 'Deposits Rate Total' },
    { label: 'Депозити темп на растеж YoY', doc: 'Deposits Growth Rate YoY' },
    { label: 'Ипотеки плаваща до 1г. (floating up to 1y)', doc: 'HP Floating up to 1Y' },
    { label: 'Ипотеки фиксирана 1-5г. (IRF 1-5y)', doc: 'HP IRF 1-5Y' },
    { label: 'Ипотеки фиксирана 5-10г. (IRF 5-10y)', doc: 'HP IRF 5-10Y' },
    { label: 'Ипотеки фиксирана над 10г. (IRF over 10y)', doc: 'HP IRF over 10Y' },
    { label: 'ГПР по ипотеки (APRC)', doc: 'APRC' },
    { label: 'Цена на заемане (Cost of Borrowing HP)', doc: 'Cost of Borrowing HP' },
    { label: 'Нов бизнес ипотеки (HP New Business)', doc: 'HP New Business' }
  ];

  const tableTask3 = [];
  for (const item of indicatorsList) {
    const s = await getDoc(doc(db, 'ecb_indicators', item.doc));
    const r = safeRows(s);
    const valid = r.filter(x => x.date && (x.BG !== null && x.BG !== undefined || x.U2 !== null && x.U2 !== undefined));
    const lastRow = valid[valid.length - 1];
    tableTask3.push({
      'Индикатор': item.label,
      'Брой редове': valid.length,
      'Последен месец': lastRow ? lastRow.date : 'Няма данни',
      'BG лихва': lastRow && lastRow.BG !== undefined ? lastRow.BG : null,
      'U2 лихва': lastRow && lastRow.U2 !== undefined ? lastRow.U2 : null
    });
  }
  console.table(tableTask3);
}

main();
