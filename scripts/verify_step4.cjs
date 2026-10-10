const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const app = initializeApp({
  apiKey: 'AIzaSyAdV89U-NcnB6Gj4Up90YfiwgXhcrULiEY',
  projectId: 'master-data-ecb',
  storageBucket: 'master-data-ecb.firebasestorage.app',
  appId: '1:254468218540:web:6e2f416257932275e10909'
});
const db = getFirestore(app);

function formatTick(dateStr) {
  const parts = dateStr.split('-');
  return parts[1] + '.' + parts[0];
}

function parseMonthIndex(dateStr) {
  const parts = dateStr.split('-');
  return parseInt(parts[0], 10) * 12 + parseInt(parts[1], 10);
}

function getCalendarTicks(data) {
  if (!data || data.length === 0) return [];
  
  const ticks = [];
  const tickDates = [];

  for (let i = 0; i < data.length; i++) {
    const d = data[i].date;
    const parts = d.split('-');
    const m = parts[1];
    if (m === '01' || m === '07') {
      ticks.push(formatTick(d));
      tickDates.push(d);
    }
  }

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

  // Filter valid rows
  const chartData = rows.map(r => {
    const rawBg = r.BG;
    const rawEz = r.U2;
    const rateBg = (rawBg !== undefined && rawBg !== null && rawBg !== '' && !isNaN(Number(rawBg))) ? parseFloat(Number(rawBg).toFixed(2)) : null;
    const rateEz = (rawEz !== undefined && rawEz !== null && rawEz !== '' && !isNaN(Number(rawEz))) ? parseFloat(Number(rawEz).toFixed(2)) : null;
    const spread = (rateBg !== null && rateEz !== null) ? parseFloat((rateBg - rateEz).toFixed(2)) : null;
    return { date: r.date, spread };
  }).filter(r => r.spread !== null);

  // 1. Trend Evaluation for last 24 months
  function oldCodeTrend(maCurr, maPrev) {
    if (Math.abs(maCurr) < 0.15) {
      return 'Пълна конвергенция';
    }
    const diff = Math.abs(maCurr) - Math.abs(maPrev);
    if (diff < -0.05) return 'Конвергенция';
    if (diff > 0.05) return 'Раздалечаване';
    return 'Стабилен';
  }

  function newCriterionTrend(maCurr, maPrev) {
    const absCurr = Math.abs(maCurr);
    const absPrev = Math.abs(maPrev);
    const dAbs = absCurr - absPrev;
    if (Math.abs(dAbs) < 0.05) {
      return 'Без съществена промяна';
    }
    if (dAbs < -0.05) {
      return 'Конвергенция';
    }
    return 'Дивергенция';
  }

  const tableData = [];
  const startIdx = chartData.length - 24;

  for (let i = startIdx; i < chartData.length; i++) {
    const month = chartData[i].date;
    const sliceCurr = chartData.slice(i - 11, i + 1);
    const maCurr = sliceCurr.reduce((sum, d) => sum + d.spread, 0) / sliceCurr.length;
    
    const slicePrev = chartData.slice(i - 23, i - 11);
    const maPrev = slicePrev.reduce((sum, d) => sum + d.spread, 0) / slicePrev.length;

    const absCurr = Math.abs(maCurr);
    const absPrev = Math.abs(maPrev);

    tableData.push({
      'месец': month,
      'MA12': parseFloat(maCurr.toFixed(2)),
      'MA12_{t-12}': parseFloat(maPrev.toFixed(2)),
      '|MA12|': parseFloat(absCurr.toFixed(2)),
      '|MA12_{t-12}|': parseFloat(absPrev.toFixed(2)),
      'етикет по стария код': oldCodeTrend(maCurr, maPrev),
      'етикет по новия критерий': newCriterionTrend(maCurr, maPrev)
    });
  }

  console.log('=== ТАБЛИЦА 1: ТЕНДЕНЦИЯ ЗА ПОСЛЕДНИТЕ 24 МЕСЕЦА ===');
  console.table(tableData);

  // 2. Calendar-aligned Ticks
  const validForTicks = chartData.map(r => ({ date: r.date }));
  console.log('\n=== ТАБЛИЦА 2: КАЛЕНДАРНИ ТИКОВЕ ЗА 4-ТЕ РЕЖИМА ===');
  const modes = {
    'Всички (от 01.2007)': validForTicks,
    '5y': validForTicks.slice(-60),
    '3y': validForTicks.slice(-36),
    '1y': validForTicks.slice(-12)
  };

  for (const [mode, slice] of Object.entries(modes)) {
    const ticks = getCalendarTicks(slice);
    console.log(`\nРежим: ${mode} (${ticks.length} тика)`);
    console.log(JSON.stringify(ticks));
  }
}

main();
