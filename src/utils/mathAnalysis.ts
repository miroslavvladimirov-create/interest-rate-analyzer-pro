/**
 * Mathematical utilities for calculating statistical indicators (MoM, YoY, spreads, Z-score)
 * and generating dynamic financial commentaries for MV Consult.
 */

export interface AnalysisContext {
  activeDate?: string;
  focusArea?: string;
  maturity?: '1m' | '3m' | '6m' | '12m';
  countryCode?: string;
  mortgageSubTab?: 'rates' | 'volumes';
  fixation?: 'upTo1y' | '1to5y' | '5to10y' | 'over10y';
  rateTypeLabel?: string;
  fixationLabel?: string;
  volumeMetric?: string;
  volumeLabel?: string;
  rank?: number | null;
  totalCountries?: number | null;
  eurozoneAverage?: number | null;
  depositSubTab?: 'rates' | 'volumes';
  segment?: string;
  depositFieldBase?: string;
  depositVolumeFieldBase?: string;
  depositVolumeSubject?: string;
  termSharePct?: number | null;
  profileSummary?: {
    countryName: string;
    activeDate: string;
    topIndicators: Array<{
      label: string;
      valueFormatted: string;
      u2Formatted: string | null;
    }>;
    withinOneSdCount: number;
    totalZIndicators: number;
  };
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

function formatGroupedNum(
  val: number | null | undefined,
  decimals: number = 1
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '0';
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(val * factor) / factor;
  const fixed = Math.abs(rounded).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const absFormatted =
    decimals > 0 && decPart !== undefined ? `${groupedInt},${decPart}` : groupedInt;
  return rounded < 0 ? `\u2212${absFormatted}` : absFormatted;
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

function formatSignedZ(z: number): string {
  const rounded = Math.round(z * 100) / 100;
  if (Math.abs(rounded) < 0.005) return '0,00';
  if (rounded < 0) return `\u2212${formatNum(Math.abs(rounded))}`;
  return formatNum(rounded);
}

function formatBgOrdinalNeuter(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 19) return `${abs}-о`;
  const mod10 = abs % 10;
  if (mod10 === 1) return `${abs}-во`;
  if (mod10 === 2) return `${abs}-ро`;
  if (mod10 === 3 || mod10 === 4) return `${abs}-то`;
  return `${abs}-о`;
}

function extractMortgageCountryRate(
  row: any,
  fieldBase: string,
  country: string
): number | null {
  if (!row) return null;
  const specificKey = `${fieldBase}_${country}`;
  if (row[specificKey] !== undefined && row[specificKey] !== null) {
    const val = Number(row[specificKey]);
    if (Number.isFinite(val)) return val;
  }
  return null;
}

function extractMortgageCountryVol(
  row: any,
  fieldBase: string,
  country: string
): number | null {
  if (!row) return null;
  const specificKey = `${fieldBase}_${country}`;
  if (row[specificKey] !== undefined && row[specificKey] !== null) {
    const val = Number(row[specificKey]);
    if (Number.isFinite(val)) return val;
  }
  return null;
}

function resolveMortgageMetricValue(
  row: any,
  context?: AnalysisContext
): number | null {
  const country = context?.countryCode || 'BG';
  if (context?.mortgageSubTab === 'volumes') {
    const volKey = context.volumeMetric || 'volume_total';
    return extractMortgageCountryVol(row, volKey, country);
  }
  const fix = context?.fixation || 'upTo1y';
  return extractMortgageCountryRate(row, `interest_${fix}`, country);
}

function extractCountryNumericField(
  row: any,
  fieldBase: string,
  country: string
): number | null {
  if (!row) return null;
  const specificKey = `${fieldBase}_${country}`;
  if (row[specificKey] !== undefined && row[specificKey] !== null) {
    const val = Number(row[specificKey]);
    if (Number.isFinite(val)) return val;
  }
  return null;
}

function resolveDepositMetricValue(
  row: any,
  context?: AnalysisContext
): number | null {
  const country = context?.countryCode || 'BG';
  if (context?.depositSubTab === 'volumes') {
    const volKey = context?.depositVolumeFieldBase || 'volume_total';
    return extractCountryNumericField(row, volKey, country);
  }
  const rateKey = context?.depositFieldBase || 'upTo1y';
  return extractCountryNumericField(row, rateKey, country);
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
  type: 'ecb' | 'market' | 'mortgages' | 'deposits' | 'profile',
  context?: AnalysisContext
): string[] {
  if (type === 'profile') {
    const summary = context?.profileSummary;
    if (!summary || !summary.topIndicators || summary.topIndicators.length === 0) {
      return [];
    }
    const monthYearStr = formatMonthYearLowerBg(summary.activeDate);
    const clauses = summary.topIndicators.map((item, idx) => {
      const lowLabel =
        item.label.length > 0
          ? item.label.charAt(0).toLowerCase() + item.label.slice(1)
          : item.label;
      if (idx === 0) {
        return item.u2Formatted
          ? `${lowLabel} (${item.valueFormatted} при ${item.u2Formatted} за еврозоната)`
          : `${lowLabel} (${item.valueFormatted})`;
      }
      return item.u2Formatted
        ? `${lowLabel} (${item.valueFormatted} при ${item.u2Formatted})`
        : `${lowLabel} (${item.valueFormatted})`;
    });

    const joined =
      clauses.length === 1
        ? clauses[0]
        : `${clauses.slice(0, -1).join(', ')} и ${clauses[clauses.length - 1]}`;

    const s1 = `През ${monthYearStr} г. ${summary.countryName} се отличава най-силно по ${joined}.`;
    const s2 =
      summary.totalZIndicators > 0
        ? ` В ${summary.withinOneSdCount} от ${summary.totalZIndicators} показателя стойността е в рамките на едно стандартно отклонение от средното за останалите държави.`
        : '';

    return [cleanDoublePeriods(`${s1}${s2}`)];
  }

  if (!data || data.length === 0) {
    if (type === 'mortgages' || type === 'deposits') {
      return [];
    }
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
      : type === 'mortgages'
        ? data.map((row) => ({
            ...row,
            _activeMortgageVal: resolveMortgageMetricValue(row, context),
          }))
        : type === 'deposits'
          ? data.map((row) => ({
              ...row,
              _activeDepositVal: resolveDepositMetricValue(row, context),
            }))
          : data;

  const valueKey =
    type === 'ecb'
      ? 'mro'
      : type === 'market'
        ? '_activeEuribor'
        : type === 'mortgages'
          ? '_activeMortgageVal'
          : type === 'deposits'
            ? '_activeDepositVal'
            : undefined;
  const { latest, prevRecord, prevMonth, prevYear } = getHistoricalPoints(
    sourceData,
    valueKey,
    context?.activeDate
  );
  if (!latest) {
    if (type === 'mortgages' || type === 'deposits') {
      return [];
    }
    return ['Недостатъчно данни за изчисления.', 'Моля, проверете периода.'].map(
      cleanDoublePeriods
    );
  }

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
    const activeVal = latest._activeMortgageVal;
    if (typeof activeVal !== 'number' || !Number.isFinite(activeVal)) {
      return [];
    }

    const countryCode = context?.countryCode || 'BG';
    const cleanArea = context?.focusArea?.trim() || '';
    const areaPhrase =
      countryCode === 'U2' || cleanArea.toLowerCase() === 'еврозона'
        ? ' в еврозоната'
        : cleanArea
          ? ` ${/^[вфВФ]/.test(cleanArea) ? 'във' : 'в'} ${cleanArea}`
          : '';
    const monthYearStr = formatMonthYearLowerBg(latest.date);

    if (context?.mortgageSubTab === 'volumes') {
      const volKey = context.volumeMetric || 'volume_total';
      const volDesc = (context.volumeLabel || 'общ обем').toLowerCase();
      const hasPrevMonth =
        prevMonth &&
        typeof prevMonth._activeMortgageVal === 'number' &&
        Number.isFinite(prevMonth._activeMortgageVal) &&
        prevMonth._activeMortgageVal > 0;
      const hasPrevYear =
        prevYear &&
        typeof prevYear._activeMortgageVal === 'number' &&
        Number.isFinite(prevYear._activeMortgageVal) &&
        prevYear._activeMortgageVal > 0;

      const changes: string[] = [];
      if (hasPrevMonth) {
        const momPct =
          ((activeVal - prevMonth._activeMortgageVal) / prevMonth._activeMortgageVal) * 100;
        const momRounded = Math.round(momPct * 10) / 10;
        if (momRounded === 0) {
          changes.push('без промяна спрямо предходния месец');
        } else if (momRounded > 0) {
          changes.push(`с +${formatNum(momRounded, 1)}% спрямо предходния месец`);
        } else {
          changes.push(`с \u2212${formatNum(Math.abs(momRounded), 1)}% спрямо предходния месец`);
        }
      }
      if (hasPrevYear) {
        const yoyPct =
          ((activeVal - prevYear._activeMortgageVal) / prevYear._activeMortgageVal) * 100;
        const yoyRounded = Math.round(yoyPct * 10) / 10;
        if (yoyRounded === 0) {
          changes.push('без промяна на годишна база');
        } else if (yoyRounded > 0) {
          changes.push(`с +${formatNum(yoyRounded, 1)}% спрямо 12 месеца по-рано`);
        } else {
          changes.push(`с \u2212${formatNum(Math.abs(yoyRounded), 1)}% спрямо 12 месеца по-рано`);
        }
      }

      const changeSuffix =
        changes.length === 2
          ? `, ${changes[0]} и ${changes[1]}`
          : changes.length === 1
            ? `, ${changes[0]}`
            : '';

      let shareSentence = '';
      const totalVol = extractMortgageCountryVol(latest, 'volume_total', countryCode);
      if (totalVol !== null && totalVol > 0) {
        if (volKey !== 'volume_total') {
          const sharePct = (activeVal / totalVol) * 100;
          shareSentence = ` Делът на избрания сегмент е ${formatNum(sharePct, 1)}% от общия обем (${formatNum(totalVol, 1)} млн. €).`;
        } else {
          const upTo1yVol = extractMortgageCountryVol(latest, 'volume_upTo1y', countryCode);
          if (upTo1yVol !== null) {
            const sharePct = (upTo1yVol / activeVal) * 100;
            shareSentence = ` От общия обем ${formatNum(upTo1yVol, 1)} млн. € (${formatNum(sharePct, 1)}%) са с плаваща лихва (фиксация до 1 година).`;
          }
        }
      }

      const paragraphs = [
        `През ${monthYearStr} г. месечният обем на новите жилищни кредити${areaPhrase} (${volDesc}) е ${formatNum(activeVal, 1)} млн. €${changeSuffix}.${shareSentence}`,
      ];

      if (
        context.rank != null &&
        context.totalCountries != null &&
        context.totalCountries > 0 &&
        countryCode !== 'U2' &&
        cleanArea
      ) {
        paragraphs.push(
          `По месечен обем ${cleanArea} е на ${formatBgOrdinalNeuter(
            context.rank
          )} място от ${context.totalCountries} държави в еврозоната.`
        );
      }

      return paragraphs.map(cleanDoublePeriods);
    }

    // Rates mode
    const fix = context?.fixation || 'upTo1y';
    const rateTypeLabel =
      context?.rateTypeLabel || (fix === 'upTo1y' ? 'плаваща' : 'фиксирана');
    const fixationLabel =
      context?.fixationLabel ||
      (fix === 'upTo1y'
        ? 'до 1 година'
        : fix === '1to5y'
          ? '1–5 години'
          : fix === '5to10y'
            ? '5–10 години'
            : 'над 10 години');

    const interestValues = sourceData
      .map((d) => d._activeMortgageVal)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

    const meanInterest = getMean(interestValues);
    const stdDevInterest = getStdDev(interestValues, meanInterest);
    const zScore =
      stdDevInterest > 0 ? (activeVal - meanInterest) / stdDevInterest : 0;

    const hasPrevMonth =
      prevMonth &&
      typeof prevMonth._activeMortgageVal === 'number' &&
      Number.isFinite(prevMonth._activeMortgageVal);
    const hasPrevYear =
      prevYear &&
      typeof prevYear._activeMortgageVal === 'number' &&
      Number.isFinite(prevYear._activeMortgageVal);

    const changes: string[] = [];
    if (hasPrevMonth) {
      const momRounded = Math.round((activeVal - prevMonth._activeMortgageVal) * 100) / 100;
      if (momRounded === 0) {
        changes.push('без промяна спрямо предходния месец');
      } else if (momRounded > 0) {
        changes.push(`с +${formatNum(momRounded)} п.п. спрямо предходния месец`);
      } else {
        changes.push(`с \u2212${formatNum(Math.abs(momRounded))} п.п. спрямо предходния месец`);
      }
    }
    if (hasPrevYear) {
      const yoyRounded = Math.round((activeVal - prevYear._activeMortgageVal) * 100) / 100;
      if (yoyRounded === 0) {
        changes.push('без промяна спрямо 12 месеца по-рано');
      } else if (yoyRounded > 0) {
        changes.push(`по-висока с ${formatNum(yoyRounded)} п.п. спрямо 12 месеца по-рано`);
      } else {
        changes.push(`по-ниска с ${formatNum(Math.abs(yoyRounded))} п.п. спрямо 12 месеца по-рано`);
      }
    }

    const changeSuffix =
      changes.length === 2
        ? `, ${changes[0]} и ${changes[1]}`
        : changes.length === 1
          ? `, ${changes[0]}`
          : '';

    const zSentence =
      interestValues.length >= 2 && stdDevInterest > 0
        ? ` Спрямо историята на серията нивото е ${classifyZScoreLevel(
            zScore
          )} (Z-score: ${formatSignedZ(zScore)}).`
        : '';

    const paragraphs: string[] = [
      `През ${monthYearStr} г. средната лихва по новите жилищни кредити${areaPhrase} (${rateTypeLabel}, фиксация ${fixationLabel}) е ${formatNum(
        activeVal
      )}%${changeSuffix}.${zSentence}`,
    ];

    // p2: only if APRC exists for the SAME fixation segment
    const segmentAprc = extractMortgageCountryRate(latest, `aprc_${fix}`, countryCode);
    if (segmentAprc !== null) {
      const diffRounded = Math.round((segmentAprc - activeVal) * 100) / 100;
      if (diffRounded > 0) {
        paragraphs.push(
          `Годишният процент на разходите (ГПР) е ${formatNum(
            segmentAprc
          )}%, с ${formatNum(
            diffRounded
          )} п.п. над лихвения процент — разликата включва таксите, комисионите и застраховките по кредита.`
        );
      } else if (diffRounded < 0) {
        paragraphs.push(
          `Годишният процент на разходите (ГПР) е ${formatNum(
            segmentAprc
          )}%, с ${formatNum(
            Math.abs(diffRounded)
          )} п.п. под лихвения процент — разликата отразява различния обхват на показателите.`
        );
      } else {
        paragraphs.push(
          `Годишният процент на разходите (ГПР) е ${formatNum(
            segmentAprc
          )}%, равен на лихвения процент.`
        );
      }
    }

    // p3: only if country rank exists (excludes aggregate U2)
    if (
      context?.rank != null &&
      context?.totalCountries != null &&
      context.totalCountries > 0 &&
      countryCode !== 'U2' &&
      cleanArea
    ) {
      const avgPart =
        typeof context.eurozoneAverage === 'number' &&
        Number.isFinite(context.eurozoneAverage)
          ? ` (средно за еврозоната: ${formatNum(context.eurozoneAverage)}%)`
          : '';
      paragraphs.push(
        `По това ниво ${cleanArea} е на ${formatBgOrdinalNeuter(
          context.rank
        )} място от ${context.totalCountries} държави в еврозоната${avgPart}.`
      );
    }

    return paragraphs.map(cleanDoublePeriods);
  }

  if (type === 'deposits') {
    const activeVal = latest._activeDepositVal;
    if (typeof activeVal !== 'number' || !Number.isFinite(activeVal)) {
      return [];
    }

    const latestIso = normalizeIsoDate(latest.date);
    if (context?.activeDate && latestIso.slice(0, 7) !== normalizeIsoDate(context.activeDate).slice(0, 7)) {
      return [];
    }

    const countryCode = context?.countryCode || 'BG';
    const cleanArea = context?.focusArea?.trim() || '';
    const areaPhrase =
      countryCode === 'U2' || cleanArea.toLowerCase() === 'еврозона'
        ? ' в еврозоната'
        : cleanArea
          ? ` ${/^[вфВФ]/.test(cleanArea) ? 'във' : 'в'} ${cleanArea}`
          : '';
    const monthYearStr = formatMonthYearLowerBg(latest.date);

    const exactPrevMonthYm = subtractOneCalendarMonth(latestIso).slice(0, 7);
    const exactPrevYearYm = subtractOneCalendarYear(latestIso).slice(0, 7);
    const exactPrevMonthRow = sourceData.find(
      (r) =>
        r?.date &&
        normalizeIsoDate(r.date).slice(0, 7) === exactPrevMonthYm &&
        typeof r._activeDepositVal === 'number' &&
        Number.isFinite(r._activeDepositVal)
    );
    const exactPrevYearRow = sourceData.find(
      (r) =>
        r?.date &&
        normalizeIsoDate(r.date).slice(0, 7) === exactPrevYearYm &&
        typeof r._activeDepositVal === 'number' &&
        Number.isFinite(r._activeDepositVal)
    );

    if (context?.depositSubTab === 'volumes') {
      const volSubject = context.depositVolumeSubject || 'депозитите на домакинствата';
      const volStr =
        Math.abs(activeVal) >= 1000
          ? `${formatGroupedNum(activeVal / 1000, 1)} млрд. €`
          : `${formatGroupedNum(activeVal, 1)} млн. €`;

      const changes: string[] = [];
      if (exactPrevMonthRow && exactPrevMonthRow._activeDepositVal > 0) {
        const momPct =
          ((activeVal - exactPrevMonthRow._activeDepositVal) / exactPrevMonthRow._activeDepositVal) *
          100;
        const momRounded = Math.round(momPct * 10) / 10;
        if (momRounded === 0) {
          changes.push('без промяна спрямо предходния месец');
        } else if (momRounded > 0) {
          changes.push(`+${formatNum(momRounded, 1)}% спрямо предходния месец`);
        } else {
          changes.push(`\u2212${formatNum(Math.abs(momRounded), 1)}% спрямо предходния месец`);
        }
      }
      const directGrowth =
        (context.depositVolumeFieldBase || 'volume_total') === 'volume_total'
          ? extractCountryNumericField(latest, 'growth', countryCode)
          : null;
      const yoyPct =
        directGrowth !== null
          ? directGrowth
          : exactPrevYearRow && exactPrevYearRow._activeDepositVal > 0
            ? ((activeVal - exactPrevYearRow._activeDepositVal) /
                exactPrevYearRow._activeDepositVal) *
              100
            : null;
      if (yoyPct !== null) {
        const yoyRounded = Math.round(yoyPct * 10) / 10;
        if (yoyRounded === 0) {
          changes.push('без промяна спрямо 12 месеца по-рано');
        } else if (yoyRounded > 0) {
          changes.push(`+${formatNum(yoyRounded, 1)}% спрямо 12 месеца по-рано`);
        } else {
          changes.push(`\u2212${formatNum(Math.abs(yoyRounded), 1)}% спрямо 12 месеца по-рано`);
        }
      }

      const changeSuffix =
        changes.length === 2
          ? `, ${changes[0]} и ${changes[1]}`
          : changes.length === 1
            ? `, ${changes[0]}`
            : '';

      const paragraphs = [
        `Към края на ${monthYearStr} г. ${volSubject}${areaPhrase} са ${volStr}${changeSuffix}.`,
      ];

      let termShareVal: number | null =
        typeof context.termSharePct === 'number' && Number.isFinite(context.termSharePct)
          ? context.termSharePct
          : null;
      if (termShareVal === null) {
        const baseStock = extractCountryNumericField(latest, 'volume_total', countryCode);
        const termStock = extractCountryNumericField(latest, 'volume_term_total', countryCode);
        if (baseStock !== null && baseStock > 0 && termStock !== null) {
          termShareVal = (termStock / baseStock) * 100;
        }
      }
      if (termShareVal !== null) {
        paragraphs.push(
          `Срочните депозити са ${formatNum(termShareVal, 1)}% от общата депозитна база.`
        );
      }

      return paragraphs.map(cleanDoublePeriods);
    }

    // Rates mode
    const fieldBase = context?.depositFieldBase || 'upTo1y';
    const segment = context?.segment || 'срочни депозити до 1 г.';

    const rateValues = sourceData
      .map((d) => d._activeDepositVal)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const meanRate = getMean(rateValues);
    const stdDevRate = getStdDev(rateValues, meanRate);
    const zScore = stdDevRate > 0 ? (activeVal - meanRate) / stdDevRate : 0;

    const changes: string[] = [];
    if (exactPrevMonthRow) {
      const momRounded =
        Math.round((activeVal - exactPrevMonthRow._activeDepositVal) * 100) / 100;
      if (momRounded === 0) {
        changes.push('без промяна спрямо предходния месец');
      } else if (momRounded > 0) {
        changes.push(`с +${formatNum(momRounded)} п.п. спрямо предходния месец`);
      } else {
        changes.push(`с \u2212${formatNum(Math.abs(momRounded))} п.п. спрямо предходния месец`);
      }
    }
    if (exactPrevYearRow) {
      const yoyRounded =
        Math.round((activeVal - exactPrevYearRow._activeDepositVal) * 100) / 100;
      if (yoyRounded === 0) {
        changes.push('без промяна спрямо 12 месеца по-рано');
      } else if (yoyRounded > 0) {
        changes.push(`по-висока с ${formatNum(yoyRounded)} п.п. спрямо 12 месеца по-рано`);
      } else {
        changes.push(`по-ниска с ${formatNum(Math.abs(yoyRounded))} п.п. спрямо 12 месеца по-рано`);
      }
    }

    const changeSuffix =
      changes.length === 2
        ? `, ${changes[0]} и ${changes[1]}`
        : changes.length === 1
          ? `, ${changes[0]}`
          : '';

    const zSentence =
      rateValues.length >= 2 && stdDevRate > 0
        ? ` Спрямо историята на серията нивото е ${classifyZScoreLevel(
            zScore
          )} (Z-score: ${formatSignedZ(zScore)}).`
        : '';

    const paragraphs: string[] = [
      `През ${monthYearStr} г. лихвата по новите ${segment}${areaPhrase} е ${formatNum(
        activeVal
      )}%${changeSuffix}.${zSentence}`,
    ];

    if (countryCode !== 'U2') {
      const u2Val = extractCountryNumericField(latest, fieldBase, 'U2');
      if (u2Val !== null) {
        const diffRounded = Math.round((activeVal - u2Val) * 100) / 100;
        const signedDiff =
          Math.abs(diffRounded) < 0.005
            ? '0,00'
            : diffRounded > 0
              ? `+${formatNum(diffRounded)}`
              : `\u2212${formatNum(Math.abs(diffRounded))}`;
        paragraphs.push(
          `Средната лихва за еврозоната в същия сегмент е ${formatNum(
            u2Val
          )}% — разлика ${signedDiff} п.п.`
        );
      }
    }

    return paragraphs.map(cleanDoublePeriods);
  }

  return ['Непознат тип анализ.', 'Моля, въведете коректна конфигурация.'].map(
    cleanDoublePeriods
  );
}
