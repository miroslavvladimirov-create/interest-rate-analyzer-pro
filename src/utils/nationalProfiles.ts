import { COUNTRIES_LIST } from '../components/MortgageRates';
import { formatDecimal } from './formatDisplay';

export const PROFILE_COUNTRIES = COUNTRIES_LIST.filter((c) => c.code !== 'U2');

export type ProfileIndicatorUnit = '%' | 'п.п.';
export type ProfileIndicatorGroupId = 'deposit_structure' | 'pricing';

export interface ProfileIndicatorDefinition {
  id: string;
  group: ProfileIndicatorGroupId;
  label: string;
  formula: string;
  unit: ProfileIndicatorUnit;
  decimals: number;
}

export interface ProfileIndicatorRow {
  def: ProfileIndicatorDefinition;
  valuesByCountry: Record<string, number | null>;
  u2Value: number | null;
  selectedValue: number | null;
  comparedValue: number | null;
  validCount: number;
  rank: number | null;
  zScore: number | null;
  minVal: number | null;
  maxVal: number | null;
}

export interface NationalProfileGroup {
  id: ProfileIndicatorGroupId;
  title: string;
  rows: ProfileIndicatorRow[];
}

export interface NationalProfileResult {
  activeMonth: string;
  activeDate: string;
  availableMonths: string[];
  defaultMonth: string;
  groups: NationalProfileGroup[];
  allRows: ProfileIndicatorRow[];
  distinctiveRows: ProfileIndicatorRow[];
  withinOneSdCount: number;
  zScoredCount: number;
}

export const PROFILE_INDICATOR_DEFS: ProfileIndicatorDefinition[] = [
  {
    id: 'overnight_share',
    group: 'deposit_structure',
    label: 'Дял на овърнайт депозитите',
    formula: 'Овърнайт / всички депозити на домакинствата (BSI)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'term_share',
    group: 'deposit_structure',
    label: 'Дял на срочните депозити',
    formula: 'Срочни / всички депозити (BSI)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'savings_share',
    group: 'deposit_structure',
    label: 'Дял на спестовните депозити',
    formula: 'С предизвестие / всички депозити (BSI)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'short_term_share',
    group: 'deposit_structure',
    label: 'Къси срочни депозити',
    formula: 'Срочни до 1 г. / всички срочни (BSI)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'deposit_growth_yoy',
    group: 'deposit_structure',
    label: 'Годишен растеж на депозитите',
    formula: 'Изменение за 12 месеца (BSI)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'mortgage_rate',
    group: 'pricing',
    label: 'Лихва по нови жилищни кредити',
    formula: 'Средна лихва, нов бизнес (MIR)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'mortgage_non_interest_cost',
    group: 'pricing',
    label: 'Разходи над лихвата',
    formula: 'ГПР − средна лихва по жилищни кредити (MIR)',
    unit: 'п.п.',
    decimals: 2,
  },
  {
    id: 'term_deposit_1y_rate',
    group: 'pricing',
    label: 'Лихва по срочни депозити до 1 г.',
    formula: 'Нов бизнес (MIR)',
    unit: '%',
    decimals: 1,
  },
  {
    id: 'loan_deposit_margin',
    group: 'pricing',
    label: 'Лихвен марж кредити − депозити',
    formula: 'Лихва по жилищни кредити − срочни депозити до 1 г.',
    unit: 'п.п.',
    decimals: 2,
  },
  {
    id: 'overnight_deposit_rate',
    group: 'pricing',
    label: 'Лихва по овърнайт депозити',
    formula: 'MIR',
    unit: '%',
    decimals: 1,
  },
];

export function formatProfileValue(
  value: number | null | undefined,
  unit: ProfileIndicatorUnit,
  decimals: number
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const numStr = formatDecimal(value, decimals);
  return unit === '%' ? `${numStr}%` : `${numStr} ${unit}`;
}

export function normalizeMonthKey(rawDate: string | null | undefined): string {
  const s = String(rawDate || '').trim();
  const base = s.includes('T') ? s.split('T')[0] : s;
  if (/^\d{4}-\d{2}/.test(base)) {
    return base.slice(0, 7);
  }
  return '';
}

function getFiniteField(row: any, fieldBase: string, countryCode: string): number | null {
  if (!row) return null;
  const raw = row[`${fieldBase}_${countryCode}`];
  if (raw === null || raw === undefined) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function getPrevYearMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  if (!Number.isFinite(y) || !mStr) return '';
  return `${y - 1}-${mStr}`;
}

function computeSingleIndicatorForCountry(
  indicatorId: string,
  countryCode: string,
  depRow: any,
  depPrevYearRow: any,
  mortRow: any
): number | null {
  switch (indicatorId) {
    case 'overnight_share': {
      const ovn = getFiniteField(depRow, 'volume_overnight', countryCode);
      const base = getFiniteField(depRow, 'volume_total', countryCode);
      return ovn !== null && base !== null && base > 0 ? (ovn / base) * 100 : null;
    }
    case 'term_share': {
      const term = getFiniteField(depRow, 'volume_term_total', countryCode);
      const base = getFiniteField(depRow, 'volume_total', countryCode);
      return term !== null && base !== null && base > 0 ? (term / base) * 100 : null;
    }
    case 'savings_share': {
      const sav = getFiniteField(depRow, 'volume_savings', countryCode);
      const base = getFiniteField(depRow, 'volume_total', countryCode);
      return sav !== null && base !== null && base > 0 ? (sav / base) * 100 : null;
    }
    case 'short_term_share': {
      const u1 = getFiniteField(depRow, 'volume_upTo1y', countryCode);
      const term = getFiniteField(depRow, 'volume_term_total', countryCode);
      return u1 !== null && term !== null && term > 0 ? (u1 / term) * 100 : null;
    }
    case 'deposit_growth_yoy': {
      const directGrowth = getFiniteField(depRow, 'growth', countryCode);
      if (directGrowth !== null) return directGrowth;
      const baseCurr = getFiniteField(depRow, 'volume_total', countryCode);
      const basePrev = getFiniteField(depPrevYearRow, 'volume_total', countryCode);
      return baseCurr !== null && basePrev !== null && basePrev > 0
        ? ((baseCurr - basePrev) / basePrev) * 100
        : null;
    }
    case 'mortgage_rate':
      return getFiniteField(mortRow, 'hp_new_business', countryCode);
    case 'mortgage_non_interest_cost': {
      const aprc = getFiniteField(mortRow, 'aprc_upTo1y', countryCode);
      const mort = getFiniteField(mortRow, 'hp_new_business', countryCode);
      return aprc !== null && mort !== null ? aprc - mort : null;
    }
    case 'term_deposit_1y_rate':
      return getFiniteField(depRow, 'upTo1y', countryCode);
    case 'loan_deposit_margin': {
      const mort = getFiniteField(mortRow, 'hp_new_business', countryCode);
      const dep1y = getFiniteField(depRow, 'upTo1y', countryCode);
      return mort !== null && dep1y !== null ? mort - dep1y : null;
    }
    case 'overnight_deposit_rate':
      return getFiniteField(depRow, 'overnight', countryCode);
    default:
      return null;
  }
}

export function buildMonthLookup(rows: any[]): Map<string, any> {
  const map = new Map<string, any>();
  if (!Array.isArray(rows)) return map;
  for (const row of rows) {
    const mk = normalizeMonthKey(row?.date);
    if (mk) {
      map.set(mk, row);
    }
  }
  return map;
}

export function getAvailableProfileMonths(
  depositByMonth: Map<string, any>,
  mortgageByMonth: Map<string, any>
): { availableMonths: string[]; defaultMonth: string } {
  const allMonthsSet = new Set<string>([
    ...depositByMonth.keys(),
    ...mortgageByMonth.keys(),
  ]);
  const availableMonths = Array.from(allMonthsSet).sort((a, b) => a.localeCompare(b));
  if (availableMonths.length === 0) {
    return { availableMonths: [], defaultMonth: '' };
  }

  let defaultMonth = availableMonths[availableMonths.length - 1];
  for (let i = availableMonths.length - 1; i >= 0; i--) {
    const mk = availableMonths[i];
    const depRow = depositByMonth.get(mk);
    const depPrevYearRow = depositByMonth.get(getPrevYearMonthKey(mk));
    const mortRow = mortgageByMonth.get(mk);

    let countriesWithData = 0;
    for (const c of PROFILE_COUNTRIES) {
      const hasAny = PROFILE_INDICATOR_DEFS.some(
        (def) =>
          computeSingleIndicatorForCountry(def.id, c.code, depRow, depPrevYearRow, mortRow) !==
          null
      );
      if (hasAny) {
        countriesWithData += 1;
      }
    }
    if (countriesWithData >= 10) {
      defaultMonth = mk;
      break;
    }
  }

  return { availableMonths, defaultMonth };
}

export function buildNationalProfileBase(params: {
  depositRatesData: any[];
  mortgageRatesData: any[];
  selectedCountry: string;
  comparedCountry?: string | null;
  selectedMonth?: string;
}): NationalProfileResult {
  const {
    depositRatesData,
    mortgageRatesData,
    selectedCountry,
    comparedCountry = null,
    selectedMonth = '',
  } = params;

  const depositByMonth = buildMonthLookup(depositRatesData);
  const mortgageByMonth = buildMonthLookup(mortgageRatesData);
  const { availableMonths, defaultMonth } = getAvailableProfileMonths(
    depositByMonth,
    mortgageByMonth
  );

  const activeMonth =
    selectedMonth && availableMonths.includes(selectedMonth)
      ? selectedMonth
      : defaultMonth;

  const depRow = activeMonth ? depositByMonth.get(activeMonth) : null;
  const depPrevYearRow = activeMonth
    ? depositByMonth.get(getPrevYearMonthKey(activeMonth))
    : null;
  const mortRow = activeMonth ? mortgageByMonth.get(activeMonth) : null;

  const activeDate =
    (depRow?.date ? String(depRow.date) : '') ||
    (mortRow?.date ? String(mortRow.date) : '') ||
    (activeMonth ? `${activeMonth}-01` : '');

  const allRows: ProfileIndicatorRow[] = PROFILE_INDICATOR_DEFS.map((def) => {
    const valuesByCountry: Record<string, number | null> = {};
    let validCount = 0;
    let minVal: number | null = null;
    let maxVal: number | null = null;

    for (const c of PROFILE_COUNTRIES) {
      const v = computeSingleIndicatorForCountry(
        def.id,
        c.code,
        depRow,
        depPrevYearRow,
        mortRow
      );
      valuesByCountry[c.code] = v;
      if (v !== null) {
        validCount += 1;
        minVal = minVal === null ? v : Math.min(minVal, v);
        maxVal = maxVal === null ? v : Math.max(maxVal, v);
      }
    }

    const u2Value = computeSingleIndicatorForCountry(
      def.id,
      'U2',
      depRow,
      depPrevYearRow,
      mortRow
    );
    if (u2Value !== null) {
      minVal = minVal === null ? u2Value : Math.min(minVal, u2Value);
      maxVal = maxVal === null ? u2Value : Math.max(maxVal, u2Value);
    }

    return {
      def,
      valuesByCountry,
      u2Value,
      selectedValue: valuesByCountry[selectedCountry] ?? null,
      comparedValue: comparedCountry ? (valuesByCountry[comparedCountry] ?? null) : null,
      validCount,
      rank: null,
      zScore: null,
      minVal,
      maxVal,
    };
  });

  const groups: NationalProfileGroup[] = [
    {
      id: 'deposit_structure',
      title: 'Структура на депозитите',
      rows: allRows.filter((r) => r.def.group === 'deposit_structure'),
    },
    {
      id: 'pricing',
      title: 'Ценообразуване',
      rows: allRows.filter((r) => r.def.group === 'pricing'),
    },
  ];

  return {
    activeMonth,
    activeDate,
    availableMonths,
    defaultMonth,
    groups,
    allRows,
    distinctiveRows: [],
    withinOneSdCount: 0,
    zScoredCount: 0,
  };
}

export function computeIndicatorStats(
  valuesByCountry: Record<string, number | null>,
  selectedCode: string
): {
  validCount: number;
  rank: number | null;
  zScore: number | null;
} {
  const entries = PROFILE_COUNTRIES.map((c) => ({
    code: c.code,
    value: valuesByCountry[c.code],
  })).filter(
    (entry): entry is { code: string; value: number } =>
      entry.value !== null && entry.value !== undefined && Number.isFinite(entry.value)
  );

  const validCount = entries.length;
  const selectedVal = valuesByCountry[selectedCode];
  if (selectedVal === null || selectedVal === undefined || !Number.isFinite(selectedVal)) {
    return { validCount, rank: null, zScore: null };
  }

  // Descending rank: 1 = highest value across countries with valid data (U2 excluded)
  const higherCount = entries.filter((e) => e.value > selectedVal + 1e-9).length;
  const rank = 1 + higherCount;

  // Leave-one-out Z-score with sample standard deviation (n - 1); requires at least 10 countries
  let zScore: number | null = null;
  if (validCount >= 10) {
    const others = entries.filter((e) => e.code !== selectedCode).map((e) => e.value);
    const m = others.length;
    if (m >= 2) {
      const mean = others.reduce((sum, v) => sum + v, 0) / m;
      const variance = others.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (m - 1);
      const sigma = Math.sqrt(variance);
      if (sigma > 0) {
        zScore = (selectedVal - mean) / sigma;
      }
    }
  }

  return { validCount, rank, zScore };
}

export function buildNationalProfile(params: {
  depositRatesData: any[];
  mortgageRatesData: any[];
  selectedCountry: string;
  comparedCountry?: string | null;
  selectedMonth?: string;
}): NationalProfileResult {
  const base = buildNationalProfileBase(params);
  const scoredRows: ProfileIndicatorRow[] = base.allRows.map((row) => {
    const { validCount, rank, zScore } = computeIndicatorStats(
      row.valuesByCountry,
      params.selectedCountry
    );
    return {
      ...row,
      validCount,
      rank,
      zScore,
    };
  });

  const zRows = scoredRows.filter(
    (r) => r.zScore !== null && Number.isFinite(r.zScore)
  );
  const distinctiveRows = [...zRows]
    .sort((a, b) => Math.abs(b.zScore!) - Math.abs(a.zScore!))
    .slice(0, 3);
  const withinOneSdCount = zRows.filter((r) => Math.abs(r.zScore!) <= 1).length;

  const groups: NationalProfileGroup[] = [
    {
      id: 'deposit_structure',
      title: 'Структура на депозитите',
      rows: scoredRows.filter((r) => r.def.group === 'deposit_structure'),
    },
    {
      id: 'pricing',
      title: 'Ценообразуване',
      rows: scoredRows.filter((r) => r.def.group === 'pricing'),
    },
  ];

  return {
    ...base,
    groups,
    allRows: scoredRows,
    distinctiveRows,
    withinOneSdCount,
    zScoredCount: zRows.length,
  };
}
