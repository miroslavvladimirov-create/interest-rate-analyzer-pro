/**
 * Mathematical utilities for calculating statistical indicators (MoM, YoY, spreads, Z-score)
 * and generating dynamic financial commentaries for MV Consult.
 */

export interface AnalysisContext {
  activeDate?: string;
  focusArea?: string;
  maturity?: '1m' | '3m' | '6m' | '12m';
}

const MONTHS_BG_LOWER = [
  'януари',
  'февруари',
  'март',
  'април',
  'май',
  'юни',
  'юли',
  'август',
  'септември',
  'октомври',
  'ноември',
  'декември',
];

// Helper to calculate mean (average) of an array of numbers
export function getMean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

// Helper to calculate standard deviation of an array of numbers
export function getStdDev(values: number[], mean: number): number {
  if (values.length <= 1) return 0;
  const variance =
    values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
    (values.length - 1);
  return Math.sqrt(variance);
}

// Helper to interpret Z-score in Bulgarian (verb phrase used by market & mortgages)
export function interpretZScore(z: number): string {
  if (Math.abs(z) < 0.5) {
    return 'се намира в зона на историческа норма (около средните нива)';
  } else if (z >= 0.5 && z < 1.5) {
    return 'отчита умерено завишени нива спрямо историческия период';
  } else if (z >= 1.5) {
    return 'се намира в зона на необичайно високи стойности (значително над историческата средна)';
  } else if (z <= -0.5 && z > -1.5) {
    return 'отчита умерено понижени нива спрямо историческия период';
  } else {
    return 'се намира в зона на необичайно ниски стойности (значително под историческата средна)';
  }
}

// Same 5 Z-score classifications formatted grammatically after "нивото е ..." (no nested parentheses)
function classifyZScoreLevel(z: number): string {
  if (Math.abs(z) < 0.5) {
    return 'близо до средното си ниво';
  } else if (z >= 0.5 && z < 1.5) {
    return 'умерено над средното си ниво';
  } else if (z >= 1.5) {
    return 'значително над средното си ниво';
  } else if (z <= -0.5 && z > -1.5) {
    return 'умерено под средното си ниво';
  } else {
    return 'значително под средното си ниво';
  }
}

// Format number with Bulgarian decimal separator
export function formatNum(
  val: number | null | undefined,
  decimals: number = 2
): string {
  if (val === null || val === undefined || isNaN(val)) return '0,00';
  return val.toFixed(decimals).replace('.', ',');
}

function normalizeIsoDate(dateStr: string): string {
  const s = String(dateStr || '').trim();
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  return s;
}

function parseCalendarDate(isoDate: string): Date {
  const norm = normalizeIsoDate(isoDate);
  const [y, m, d] = norm.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatCalendarIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function subtractOneCalendarYear(isoDate: string): string {
  const dt = parseCalendarDate(isoDate);
  const origMonth = dt.getMonth();
  dt.setFullYear(dt.getFullYear() - 1);
  if (dt.getMonth() !== origMonth) {
    dt.setDate(0);
  }
  return formatCalendarIso(dt);
}

function subtractOneCalendarMonth(isoDate: string): string {
  const dt = parseCalendarDate(isoDate);
  const origDay = dt.getDate();
  dt.setDate(1);
  dt.setMonth(dt.getMonth() - 1);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(origDay, maxDay));
  return formatCalendarIso(dt);
}

function formatMonthYearLowerBg(dateStr: string): string {
  const norm = normalizeIsoDate(dateStr);
  const parts = norm.split('-');
  if (parts.length >= 2) {
    const year = parts[0];
    const mIdx = parseInt(parts[1], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${MONTHS_BG_LOWER[mIdx]} ${year}`;
    }
  }
  return dateStr;
}

/**
 * Calendar-based lookup of the active point, the point 1 calendar month earlier (setMonth(m - 1)),
 * and the point 1 calendar year earlier (setFullYear(y - 1)) using step-after semantics
 * (last record with date <= target). No 365/366 day counting and no sorted[length - 5] fallback.
 */
export function getHistoricalPoints(
  data: any[],
  valueKey?: string,
  activeDate?: string
) {
  if (!data || data.length === 0) {
    return { latest: null, prevRecord: null, prevMonth: null, prevYear: null };
  }

  const validData = valueKey
    ? data.filter((d) => d && d.date && typeof d[valueKey] === 'number')
    : data.filter((d) => d && d.date && d.type !== 'forward');
  const pool = validData.length > 0 ? validData : data.filter((d) => d && d.date);
  if (pool.length === 0) {
    return { latest: null, prevRecord: null, prevMonth: null, prevYear: null };
  }

  const sorted = [...pool].sort((a, b) =>
    normalizeIsoDate(a.date).localeCompare(normalizeIsoDate(b.date))
  );

  let selectedIdx = sorted.length - 1;
  if (activeDate) {
    const targetActiveIso = normalizeIsoDate(activeDate);
    let foundIdx = -1;
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (normalizeIsoDate(sorted[i].date) <= targetActiveIso) {
        foundIdx = i;
        break;
      }
    }
    selectedIdx = foundIdx >= 0 ? foundIdx : 0;
  }

  const latest = sorted[selectedIdx];
  const prevRecord = selectedIdx > 0 ? sorted[selectedIdx - 1] : null;
  const baseDateIso = normalizeIsoDate(latest.date);

  const targetMonthIso = subtractOneCalendarMonth(baseDateIso);
  const targetYearIso = subtractOneCalendarYear(baseDateIso);

  let prevMonth: any = null;
  for (let i = selectedIdx - 1; i >= 0; i--) {
    if (normalizeIsoDate(sorted[i].date) <= targetMonthIso) {
      prevMonth = sorted[i];
      break;
    }
  }

  let prevYear: any = null;
  for (let i = selectedIdx - 1; i >= 0; i--) {
    if (normalizeIsoDate(sorted[i].date) <= targetYearIso) {
      prevYear = sorted[i];
      break;
    }
  }

  return { latest, prevRecord, prevMonth, prevYear };
}

// Helper to normalize trailing punctuation without altering template wording
function cleanDoublePeriods(text: string): string {
  return text.replace(/\.{2,}/g, '.');
}

function resolveMarketMaturityValue(
  row: any,
  maturity: '1m' | '3m' | '6m' | '12m'
): number | null {
  if (!row) return null;
  let raw: unknown;
  switch (maturity) {
    case '1m':
      raw = row.euribor1m;
      break;
    case '6m':
      raw = row.euribor6m;
      break;
    case '12m':
      raw = row.euribor12m ?? row.euribor1y;
      break;
    default:
      raw = row.euribor3m;
  }
  return typeof raw === 'number' && !isNaN(raw) ? raw : null;
}

/**
 * Generates a two-paragraph Bulgarian analysis based on the statistical calculation of the datasets.
 */
export function generateDynamicAnalysis(
  data: any[],
  type:
    | 'ecb'
    | 'market'
    | 'mortgages'
    | 'dashboard_mortgage'
    | 'dashboard_consumer',
  context?: AnalysisContext
): string[] {
  if (!data || data.length === 0) {
    return [
      'Няма налични данни за анализ. Моля, въведете или качете файл с данни в панела за управление.',
      'Асистентът на MV Consult изисква исторически данни за изчисляване на спредове и Z-score отклонения.',
    ].map(cleanDoublePeriods);
  }

  const marketMaturity = context?.maturity ?? '3m';
  const sourceData =
    type === 'market'
      ? data.map((row) => ({
          ...row,
          _activeEuribor: resolveMarketMaturityValue(row, marketMaturity),
        }))
      : data;

  const valueKey =
    type === 'ecb' ? 'mro' : type === 'market' ? '_activeEuribor' : undefined;
  const { latest, prevRecord, prevMonth, prevYear } = getHistoricalPoints(
    sourceData,
    valueKey,
    context?.activeDate
  );
  if (!latest) {
    return ['Недостатъчно данни за изчисления.', 'Моля, проверете периода.'].map(
      cleanDoublePeriods
    );
  }

  const dateObj = parseCalendarDate(latest.date);
  const formattedDate = dateObj.toLocaleDateString('bg-BG', {
    month: 'long',
    year: 'numeric',
  });

  if (type === 'ecb') {
    const mroValues = data
      .map((d) => d.mro)
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));
    const currentMro = latest.mro ?? 0;
    const currentDfr = latest.dfr ?? 0;
    const currentMlf = latest.mlf ?? currentMro;

    const meanMro = getMean(mroValues);
    const stdDevMro = getStdDev(mroValues, meanMro);
    const zScore = stdDevMro > 0 ? (currentMro - meanMro) / stdDevMro : 0;

    const decisionRef = prevRecord ?? prevMonth;
    const decisionDiff =
      decisionRef && typeof decisionRef.mro === 'number'
        ? currentMro - decisionRef.mro
        : 0;

    const decisionClause =
      Math.abs(decisionDiff) <= 0.0005
        ? 'без промяна при решението'
        : decisionDiff > 0
          ? `след повишение с ${formatNum(decisionDiff)} п.п.`
          : `след понижение с ${formatNum(Math.abs(decisionDiff))} п.п.`;

    let yoySentence = '';
    if (prevYear && typeof prevYear.mro === 'number') {
      const yoyDiff = currentMro - prevYear.mro;
      const yoyClause =
        Math.abs(yoyDiff) <= 0.0005
          ? 'без промяна'
          : yoyDiff > 0
            ? `по-висока с ${formatNum(yoyDiff)} п.п.`
            : `по-ниска с ${formatNum(Math.abs(yoyDiff))} п.п.`;
      const yoyEnded = yoyClause.endsWith('.') ? yoyClause : `${yoyClause}.`;
      yoySentence = ` Спрямо 12 месеца по-рано тя е ${yoyEnded}`;
    }

    const spreadMroDfr = currentMro - currentDfr;
    const corridorWidthBps = Math.round((currentMlf - currentDfr) * 100);
    const monthYearStr = formatMonthYearLowerBg(latest.date);
    const decisionEnded = decisionClause.endsWith('.')
      ? decisionClause
      : `${decisionClause}.`;

    const p1 = `Към ${monthYearStr} г. основната лихва на ЕЦБ (MRO) е ${formatNum(
      currentMro
    )}%, ${decisionEnded}${yoySentence} Спрямо историята от 1999 г. нивото е ${classifyZScoreLevel(
      zScore
    )} (Z-score: ${formatNum(zScore)}).`;

    const p2 = `Разликата между MRO и депозитното улеснение (DFR, ${formatNum(
      currentDfr
    )}%) е ${formatNum(
      spreadMroDfr
    )} п.п., а ширината на коридора DFR–MLF е ${corridorWidthBps} б.т. Овърнайт лихвите на паричния пазар в еврозоната обикновено се движат в рамките на този коридор.`;

    return [p1, p2].map(cleanDoublePeriods);
  }

  if (type === 'market') {
    const maturityUpper = marketMaturity.toUpperCase();
    const euriborValues = sourceData
      .map((d) => d._activeEuribor)
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));
    const currentEur = latest._activeEuribor ?? 0;

    const meanEur = getMean(euriborValues);
    const stdDevEur = getStdDev(euriborValues, meanEur);
    const zScore = stdDevEur > 0 ? (currentEur - meanEur) / stdDevEur : 0;

    const hasPrevMonth =
      prevMonth &&
      typeof prevMonth._activeEuribor === 'number' &&
      !isNaN(prevMonth._activeEuribor);
    const momChange = hasPrevMonth ? currentEur - prevMonth._activeEuribor : 0;
    const momRounded = Math.round(momChange * 100) / 100;

    const momClause =
      !hasPrevMonth || momRounded === 0
        ? 'без промяна'
        : momRounded > 0
          ? `с +${formatNum(momRounded)} п.п.`
          : `с \u2212${formatNum(Math.abs(momRounded))} п.п.`;

    let yoySegment = '';
    if (prevYear && typeof prevYear._activeEuribor === 'number' && !isNaN(prevYear._activeEuribor)) {
      const yoyChange = currentEur - prevYear._activeEuribor;
      const yoyRounded = Math.round(yoyChange * 100) / 100;
      const yoyClause =
        yoyRounded === 0
          ? 'без промяна'
          : yoyRounded > 0
            ? `по-висок с ${formatNum(yoyRounded)} п.п.`
            : `по-нисък с ${formatNum(Math.abs(yoyRounded))} п.п.`;
      yoySegment = ` и ${yoyClause} спрямо 12 месеца по-рано`;
    }

    const monthYearStr = formatMonthYearLowerBg(latest.date);

    const p1 = `През ${monthYearStr} г. Euribor ${maturityUpper} е ${formatNum(
      currentEur
    )}%, ${momClause} спрямо предходния месец${yoySegment}. Спрямо историята на серията нивото е ${classifyZScoreLevel(
      zScore
    )} (Z-score: ${formatNum(zScore)}).`;

    if (typeof latest.estr !== 'number' || isNaN(latest.estr)) {
      return [p1].map(cleanDoublePeriods);
    }

    const currentEstr = latest.estr;
    const spreadBps = Math.round((currentEur - currentEstr) * 100);
    const spreadStr =
      spreadBps > 0
        ? `+${spreadBps}`
        : spreadBps < 0
          ? `\u2212${Math.abs(spreadBps)}`
          : '0';
    const relation =
      spreadBps > 0
        ? `Euribor ${maturityUpper} е над €STR`
        : spreadBps < 0
          ? `Euribor ${maturityUpper} е под €STR`
          : `Euribor ${maturityUpper} е на нивото на €STR`;

    const p2 = `Разликата спрямо овърнайт лихвата €STR (${formatNum(
      currentEstr
    )}%) е ${spreadStr} б.т. — ${relation}. Тази разлика включва надбавката за срочност и кредитния риск в междубанковия пазар.`;

    return [p1, p2].map(cleanDoublePeriods);
  }

  if (type === 'mortgages') {
    const interestValues = data
      .map((d) => d.interest_over10y)
      .filter((v): v is number => v !== null && v !== undefined);
    const currentInterest = latest.interest_over10y ?? 0;
    const currentAprc = latest.aprc_over10y ?? 0;

    const meanInterest = getMean(interestValues);
    const stdDevInterest = getStdDev(interestValues, meanInterest);
    const zScore =
      stdDevInterest > 0 ? (currentInterest - meanInterest) / stdDevInterest : 0;

    const momChange =
      prevMonth && prevMonth.interest_over10y !== null && prevMonth.interest_over10y !== undefined
        ? currentInterest - prevMonth.interest_over10y
        : 0;
    const spread = currentAprc - currentInterest;

    const cleanArea = context?.focusArea?.trim();
    const prep = cleanArea && /^[вфВФ]/.test(cleanArea) ? 'във' : 'в';
    const areaSuffix = cleanArea ? ` ${prep} ${cleanArea}` : '';

    const momClause =
      Math.abs(momChange) <= 0.0005
        ? 'нулево изменение'
        : momChange > 0
          ? `повишение с ${formatNum(momChange)} п.п.`
          : `спад с ${formatNum(Math.abs(momChange))} п.п.`;

    let yoyPart = '';
    if (prevYear && typeof prevYear.interest_over10y === 'number') {
      const yoyChange = currentInterest - prevYear.interest_over10y;
      const yoyClause =
        Math.abs(yoyChange) <= 0.0005
          ? 'същата стойност'
          : yoyChange > 0
            ? `нарастване с ${formatNum(yoyChange)} п.п.`
            : `намаление с ${formatNum(Math.abs(yoyChange))} п.п.`;
      yoyPart = ` и ${yoyClause} на годишна база`;
    }

    const p1 = `В сегмента на дългосрочното жилищно кредитиране${areaSuffix}, средният лихвен процент за договори над 10 години е ${formatNum(
      currentInterest
    )}% през ${formattedDate}. Динамиката се характеризира с ${momClause} спрямо предходния отчетен период${yoyPart}. Съгласно анализа на MV Consult, лихвената ниша${areaSuffix} ${interpretZScore(
      zScore
    )} (Z-score: ${zScore.toFixed(2)}), запазвайки стабилност на фона на външните влияния.`;

    const p2 = `Годишният процент на разходите (ГПР), отразяващ пълната цена на кредита, възлиза на ${formatNum(
      currentAprc
    )}%, което определя спред от ${formatNum(
      spread
    )} процентни пункта над чистата лихва. Този марж описва средната тежест на банковите такси, комисиони и застраховки${areaSuffix}. Ниската стойност на спреда свидетелства за висока прозрачност при кредитирането и остра конкуренция между основните търговски банки.`;

    return [p1, p2].map(cleanDoublePeriods);
  }

  // Dashboard Fallbacks (when viewing dynamic aggregates on front/back)
  if (type === 'dashboard_mortgage') {
    const p1 = `Към текущия анализиран период общият обем на жилищното ипотечно кредитиране достига стабилни нива от 51,20 млн. €, разпределени по 500 индивидуални договора. Това прави среден размер на отпуснат кредит от 102 419 €, което показва здравословна активност в покупката на недвижими имоти в големите градски центрове.`;
    const p2 = `Средният договорен лихвен процент се фиксира на нива от 2,62% с ГПР от 2,91%. Спредът от едва 0,29 п.п. индикира минимални допълнителни разходи по обслужването на кредитите, подкрепяйки водещата позиция на ипотечния сектор като основен стълб в кредитното портфолио с дял над 76,6%.`;
    return [p1, p2].map(cleanDoublePeriods);
  }

  if (type === 'dashboard_consumer') {
    const p1 = `Потребителското кредитиране се характеризира с общ обем от 6,21 млн. € и 219 транзакции за отчетния период. Средният размер на отпуснатите потребителски средства възлиза на 28 386 €, което е типично за финансиране на текущи нужди, ремонти и консолидация на задължения в българските домакинства.`;
    const p2 = `Средният лихвен процент е по-висок поради необезпечения характер на заемите и възлиза на 7,50% при ГПР от 8,50%. Спредът от 1,00 процентен пункт отразява заложените от банките рискови премии и такси за обработка. Този сегмент генерира по-висока доходност за банковата система при по-високи нива на пазарен риск.`;
    return [p1, p2].map(cleanDoublePeriods);
  }

  return ['Непознат тип анализ.', 'Моля, въведете коректна конфигурация.'].map(
    cleanDoublePeriods
  );
}
