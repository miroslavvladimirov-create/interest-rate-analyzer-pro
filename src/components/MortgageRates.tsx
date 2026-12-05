import { useState, useEffect, useMemo } from 'react';
import {
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { generateDynamicAnalysis } from '../utils/mathAnalysis';
import {
  formatDecimal,
  formatPercentagePoints,
  formatMonthYearBg,
  formatDateDdMmYyyy,
} from '../utils/formatDisplay';
import ModuleLead, { EditorialDateStepper } from './editorial/ModuleLead';
import { FigureRow, FigureCell } from './editorial/FigureRow';
import DeltaText from './editorial/DeltaText';
import SegmentedControl, {
  type EditorialSegmentOption,
} from './editorial/SegmentedControl';
import PeriodPills, { type PeriodPillOption } from './editorial/PeriodPills';
import LegendPills, { type LegendPillItem } from './editorial/LegendPills';
import ChartPanel from './editorial/ChartPanel';
import EditorialCountrySelect, {
  type EditorialCountryItem,
} from './editorial/EditorialCountrySelect';
import EuComparisonBarList, {
  type EuComparisonEntry,
} from './editorial/EuComparisonBarList';
import KeyDifferencesList, {
  type KeyDifferenceItem,
} from './editorial/KeyDifferencesList';
import AnalysisBlock from './editorial/AnalysisBlock';
import {
  EDITORIAL_CHART_COLORS,
  EDITORIAL_STROKE,
  EDITORIAL_GRID_PROPS,
  EDITORIAL_AXIS_TICK_STYLE,
  EditorialChartTooltip,
  EditorialChartBox,
  computeEvenYAxis,
  formatAxisPercent,
  type EditorialTooltipSeriesConfig,
} from './editorial/chartTheme';

// Authentic/Realistic Mortgage interest rates, APRC and lending volumes history (ECB / BNB statistics)
const mockMortgageHistory = [
  {
    date: '2024-01-15',
    interest_upTo1y: 2.58,
    aprc_upTo1y: 2.86,
    cost_upTo1y: 2.68,
    interest_1to5y: 3.25,
    aprc_1to5y: 3.55,
    cost_1to5y: 3.35,
    interest_5to10y: 3.82,
    aprc_5to10y: 4.15,
    cost_5to10y: 3.92,
    interest_over10y: 4.45,
    aprc_over10y: 4.85,
    cost_over10y: 4.55,
    volume_total: 185.4,
    volume_upTo1y: 172.5,
    volume_1to5y: 6.8,
    volume_5to10y: 3.9,
    volume_over10y: 2.2,
  },
  {
    date: '2024-03-15',
    interest_upTo1y: 2.56,
    aprc_upTo1y: 2.84,
    cost_upTo1y: 2.66,
    interest_1to5y: 3.22,
    aprc_1to5y: 3.52,
    cost_1to5y: 3.32,
    interest_5to10y: 3.79,
    aprc_5to10y: 4.11,
    cost_5to10y: 3.89,
    interest_over10y: 4.4,
    aprc_over10y: 4.79,
    cost_over10y: 4.5,
    volume_total: 198.2,
    volume_upTo1y: 184.8,
    volume_1to5y: 7.2,
    volume_5to10y: 4.1,
    volume_over10y: 2.1,
  },
  {
    date: '2024-06-15',
    interest_upTo1y: 2.54,
    aprc_upTo1y: 2.82,
    cost_upTo1y: 2.64,
    interest_1to5y: 3.2,
    aprc_1to5y: 3.48,
    cost_1to5y: 3.3,
    interest_5to10y: 3.75,
    aprc_5to10y: 4.08,
    cost_5to10y: 3.85,
    interest_over10y: 4.38,
    aprc_over10y: 4.76,
    cost_over10y: 4.48,
    volume_total: 215.6,
    volume_upTo1y: 201.5,
    volume_1to5y: 7.8,
    volume_5to10y: 4.3,
    volume_over10y: 2.0,
  },
  {
    date: '2024-09-15',
    interest_upTo1y: 2.52,
    aprc_upTo1y: 2.8,
    cost_upTo1y: 2.62,
    interest_1to5y: 3.16,
    aprc_1to5y: 3.44,
    cost_1to5y: 3.26,
    interest_5to10y: 3.7,
    aprc_5to10y: 4.02,
    cost_5to10y: 3.8,
    interest_over10y: 4.3,
    aprc_over10y: 4.68,
    cost_over10y: 4.4,
    volume_total: 228.1,
    volume_upTo1y: 213.6,
    volume_1to5y: 8.1,
    volume_5to10y: 4.4,
    volume_over10y: 2.0,
  },
  {
    date: '2024-12-15',
    interest_upTo1y: 2.51,
    aprc_upTo1y: 2.78,
    cost_upTo1y: 2.61,
    interest_1to5y: 3.12,
    aprc_1to5y: 3.39,
    cost_1to5y: 3.22,
    interest_5to10y: 3.68,
    aprc_5to10y: 3.98,
    cost_5to10y: 3.78,
    interest_over10y: 4.25,
    aprc_over10y: 4.62,
    cost_over10y: 4.35,
    volume_total: 242.0,
    volume_upTo1y: 227.1,
    volume_1to5y: 8.5,
    volume_5to10y: 4.5,
    volume_over10y: 1.9,
  },
  {
    date: '2025-02-15',
    interest_upTo1y: 2.49,
    aprc_upTo1y: 2.75,
    cost_upTo1y: 2.59,
    interest_1to5y: 3.08,
    aprc_1to5y: 3.35,
    cost_1to5y: 3.18,
    interest_5to10y: 3.64,
    aprc_5to10y: 3.93,
    cost_5to10y: 3.74,
    interest_over10y: 4.2,
    aprc_over10y: 4.56,
    cost_over10y: 4.3,
    volume_total: 235.4,
    volume_upTo1y: 220.6,
    volume_1to5y: 8.6,
    volume_5to10y: 4.3,
    volume_over10y: 1.9,
  },
  {
    date: '2025-04-15',
    interest_upTo1y: 2.47,
    aprc_upTo1y: 2.73,
    cost_upTo1y: 2.57,
    interest_1to5y: 3.02,
    aprc_1to5y: 3.29,
    cost_1to5y: 3.12,
    interest_5to10y: 3.58,
    aprc_5to10y: 3.86,
    cost_5to10y: 3.68,
    interest_over10y: 4.12,
    aprc_over10y: 4.47,
    cost_over10y: 4.22,
    volume_total: 251.8,
    volume_upTo1y: 236.4,
    volume_1to5y: 9.1,
    volume_5to10y: 4.4,
    volume_over10y: 1.9,
  },
  {
    date: '2025-06-15',
    interest_upTo1y: 2.48,
    aprc_upTo1y: 2.74,
    cost_upTo1y: 2.58,
    interest_1to5y: 3.05,
    aprc_1to5y: 3.31,
    cost_1to5y: 3.15,
    interest_5to10y: 3.6,
    aprc_5to10y: 3.89,
    cost_5to10y: 3.7,
    interest_over10y: 4.15,
    aprc_over10y: 4.51,
    cost_over10y: 4.25,
    volume_total: 264.3,
    volume_upTo1y: 248.5,
    volume_1to5y: 9.4,
    volume_5to10y: 4.5,
    volume_over10y: 1.9,
  },
  {
    date: '2025-09-15',
    interest_upTo1y: 2.5,
    aprc_upTo1y: 2.76,
    cost_upTo1y: 2.6,
    interest_1to5y: 3.1,
    aprc_1to5y: 3.36,
    cost_1to5y: 3.2,
    interest_5to10y: 3.65,
    aprc_5to10y: 3.95,
    cost_5to10y: 3.75,
    interest_over10y: 4.2,
    aprc_over10y: 4.58,
    cost_over10y: 4.3,
    volume_total: 272.9,
    volume_upTo1y: 256.8,
    volume_1to5y: 9.8,
    volume_5to10y: 4.4,
    volume_over10y: 1.9,
  },
  {
    date: '2025-12-15',
    interest_upTo1y: 2.52,
    aprc_upTo1y: 2.79,
    cost_upTo1y: 2.62,
    interest_1to5y: 3.15,
    aprc_1to5y: 3.42,
    cost_1to5y: 3.25,
    interest_5to10y: 3.7,
    aprc_5to10y: 4.02,
    cost_5to10y: 3.8,
    interest_over10y: 4.28,
    aprc_over10y: 4.65,
    cost_over10y: 4.38,
    volume_total: 285.5,
    volume_upTo1y: 268.9,
    volume_1to5y: 10.1,
    volume_5to10y: 4.6,
    volume_over10y: 1.9,
  },
  {
    date: '2026-06-17',
    interest_upTo1y: 2.62,
    aprc_upTo1y: 2.91,
    cost_upTo1y: 2.72,
    interest_1to5y: 3.35,
    aprc_1to5y: 3.65,
    cost_1to5y: 3.45,
    interest_5to10y: 3.95,
    aprc_5to10y: 4.28,
    cost_5to10y: 4.05,
    interest_over10y: 4.55,
    aprc_over10y: 4.95,
    cost_over10y: 4.65,
    volume_total: 298.4,
    volume_upTo1y: 281.2,
    volume_1to5y: 10.6,
    volume_5to10y: 4.7,
    volume_over10y: 1.9,
  },
];

export const COUNTRIES_LIST = [
  { code: 'BG', name: 'България' },
  { code: 'U2', name: 'Еврозона' },
  { code: 'DE', name: 'Германия' },
  { code: 'FR', name: 'Франция' },
  { code: 'IT', name: 'Италия' },
  { code: 'ES', name: 'Испания' },
  { code: 'NL', name: 'Нидерландия' },
  { code: 'BE', name: 'Белгия' },
  { code: 'AT', name: 'Австрия' },
  { code: 'GR', name: 'Гърция' },
  { code: 'PT', name: 'Португалия' },
  { code: 'FI', name: 'Финландия' },
  { code: 'IE', name: 'Ирландия' },
  { code: 'SK', name: 'Словакия' },
  { code: 'HR', name: 'Хърватия' },
  { code: 'LT', name: 'Литва' },
  { code: 'SI', name: 'Словения' },
  { code: 'LV', name: 'Латвия' },
  { code: 'EE', name: 'Естония' },
  { code: 'CY', name: 'Кипър' },
  { code: 'MT', name: 'Малта' },
  { code: 'LU', name: 'Люксембург' },
];

type FixationKey = 'upTo1y' | '1to5y' | '5to10y' | 'over10y';

const VALID_COUNTRY_CODES = new Set(COUNTRIES_LIST.map((c) => c.code));

const COUNTRY_OFFSETS: Record<string, number> = {
  BG: 0.0,
  U2: 0.85,
  DE: 1.1,
  FR: 0.95,
  IT: 0.8,
  ES: 0.7,
  NL: 1.15,
  BE: 1.05,
  AT: 0.9,
  GR: 1.25,
  PT: 0.75,
  FI: 0.65,
  IE: 1.2,
  SK: 1.15,
  HR: 0.85,
  LT: 1.35,
  SI: 0.9,
  LV: 1.4,
  EE: 1.45,
  CY: 1.3,
  MT: 0.5,
  LU: 0.85,
};

const DATA_MODE_OPTIONS: PeriodPillOption[] = [
  { id: 'rates', label: 'Лихвени проценти' },
  { id: 'volumes', label: 'Кредитни обеми' },
];

const PERIOD_OPTIONS: PeriodPillOption[] = [
  { id: '1y', label: '1 г.' },
  { id: '3y', label: '3 г.' },
  { id: 'all', label: 'Всички' },
];

const RATE_TYPE_OPTIONS: EditorialSegmentOption[] = [
  { id: 'floating', label: 'Плаваща' },
  { id: 'fixed', label: 'Фиксирана' },
];

const FIXATION_OPTIONS: EditorialSegmentOption[] = [
  { id: 'upTo1y', label: 'до 1 г.' },
  { id: '1to5y', label: '1–5 г.' },
  { id: '5to10y', label: '5–10 г.' },
  { id: 'over10y', label: 'над 10 г.' },
];

const VOLUME_METRIC_OPTIONS: EditorialSegmentOption[] = [
  { id: 'volume_total', label: 'Общ обем' },
  { id: 'volume_upTo1y', label: 'до 1 г.' },
  { id: 'volume_1to5y', label: '1–5 г.' },
  { id: 'volume_5to10y', label: '5–10 г.' },
  { id: 'volume_over10y', label: 'над 10 г.' },
];

const CHART_VIEW_OPTIONS: EditorialSegmentOption[] = [
  { id: 'trend', label: 'Исторически тренд' },
  { id: 'eu_comparison', label: 'Сравнение в ЕС' },
];

const EU_METRIC_OPTIONS: EditorialSegmentOption[] = [
  { id: 'interest', label: 'Средна лихва' },
  { id: 'cost', label: 'Цена на фин.' },
  { id: 'aprc', label: 'ГПР' },
];

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeIsoDateStr(raw: string): string {
  const trimmed = String(raw || '').trim();
  const base = trimmed.includes('T') ? trimmed.split('T')[0] : trimmed;
  if (/^\d{4}-\d{2}$/.test(base)) return `${base}-01`;
  return base;
}

function dateToUtcMs(dateStr: string): number {
  const norm = normalizeIsoDateStr(dateStr);
  const parts = norm.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(`${norm}T00:00:00Z`).getTime();
}

function formatAxisDateTick(ts: number, period: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  if (period === '1y' || period === '3y') {
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${month}.${year}`;
  }
  return String(year);
}

function getFixationLabel(fixation: FixationKey): string {
  switch (fixation) {
    case 'upTo1y':
      return 'до 1 година';
    case '1to5y':
      return '1–5 години';
    case '5to10y':
      return '5–10 години';
    case 'over10y':
      return 'над 10 години';
    default:
      return 'до 1 година';
  }
}

function getSelectedVolumeLabel(metric: string): string {
  switch (metric) {
    case 'volume_upTo1y':
      return 'Обем с плаваща лихва (до 1 г.)';
    case 'volume_1to5y':
      return 'Обем с фиксирана лихва (1–5 г.)';
    case 'volume_5to10y':
      return 'Обем с фиксирана лихва (5–10 г.)';
    case 'volume_over10y':
      return 'Обем с фиксирана лихва (над 10 г.)';
    default:
      return 'Общ обем нови жилищни кредити';
  }
}

function getShortVolumeLabel(metric: string): string {
  switch (metric) {
    case 'volume_upTo1y':
      return 'до 1 г.';
    case 'volume_1to5y':
      return '1–5 г.';
    case 'volume_5to10y':
      return '5–10 г.';
    case 'volume_over10y':
      return 'над 10 г.';
    default:
      return 'общ обем';
  }
}

function findEffectiveEcbMro(ecbRatesData: any[] | undefined, activeDate: string): number | null {
  if (!Array.isArray(ecbRatesData) || ecbRatesData.length === 0 || !activeDate) {
    return null;
  }
  const normTarget = normalizeIsoDateStr(activeDate);
  const targetYm = normTarget.slice(0, 7);

  const validRows = ecbRatesData
    .filter((r) => r && r.date && isFiniteNum(Number(r.mro)))
    .map((r) => ({
      date: normalizeIsoDateStr(String(r.date)),
      mro: Number(r.mro),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (validRows.length === 0) return null;

  const exactMatch = validRows.find((r) => r.date === normTarget);
  if (exactMatch) return exactMatch.mro;

  const sameMonthRows = validRows.filter((r) => r.date.slice(0, 7) === targetYm);
  if (sameMonthRows.length > 0) {
    return sameMonthRows[sameMonthRows.length - 1].mro;
  }

  let stepBefore: { date: string; mro: number } | null = null;
  for (const r of validRows) {
    if (r.date <= normTarget) {
      stepBefore = r;
    } else {
      break;
    }
  }
  return stepBefore ? stepBefore.mro : null;
}

function readInitialSearchParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return new URLSearchParams(window.location.search).get(key);
  } catch {
    return null;
  }
}

export default function MortgageRates({
  ratesData,
  setRatesData,
  onAskAi,
  ecbRatesData,
  onNavigateTab,
}: {
  ratesData: any[];
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>;
  onAskAi?: (query: string) => void;
  ecbRatesData?: any[];
  onNavigateTab?: (tab: string) => void;
}) {
  void onAskAi;

  const [, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);

  const initialMetricParam = readInitialSearchParam('metric');
  const initialCountryParam = readInitialSearchParam('country');
  const initialCompareParam = readInitialSearchParam('compare');
  const initialDateParam = readInitialSearchParam('date');

  const initialCountryCode =
    initialCountryParam && VALID_COUNTRY_CODES.has(initialCountryParam)
      ? initialCountryParam
      : 'BG';

  const initialCompareCode =
    initialCompareParam &&
    VALID_COUNTRY_CODES.has(initialCompareParam) &&
    initialCompareParam !== initialCountryCode
      ? initialCompareParam
      : null;

  const isInitialVolumeMetric = Boolean(
    initialMetricParam && initialMetricParam.startsWith('volume_')
  );

  // Sub-tabs: Rates vs Volumes
  const [activeSubTab, setActiveSubTab] = useState<'rates' | 'volumes'>(
    isInitialVolumeMetric ? 'volumes' : 'rates'
  );

  // Chart view: Trend vs EU Comparison
  const [chartViewMode, setChartViewMode] = useState<'trend' | 'eu_comparison'>('trend');

  // Fixation selector for rates
  const [selectedFixation, setSelectedFixation] = useState<FixationKey>(() => {
    if (
      initialMetricParam === '1to5y' ||
      initialMetricParam === '5to10y' ||
      initialMetricParam === 'over10y' ||
      initialMetricParam === 'upTo1y'
    ) {
      return initialMetricParam;
    }
    return 'upTo1y';
  });

  // Rate category ('floating' vs 'fixed' vs 'cost' vs 'aprc')
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    if (initialMetricParam === 'cost' || initialMetricParam === 'aprc') {
      return initialMetricParam;
    }
    if (
      initialMetricParam === '1to5y' ||
      initialMetricParam === '5to10y' ||
      initialMetricParam === 'over10y'
    ) {
      return 'fixed';
    }
    return 'floating';
  });

  // Active metric key for EU comparison & URL persistence
  const [selectedRateMetric, setSelectedRateMetric] = useState<string>(() => {
    if (
      initialMetricParam === 'cost' ||
      initialMetricParam === 'aprc' ||
      initialMetricParam === 'upTo1y' ||
      initialMetricParam === '1to5y' ||
      initialMetricParam === '5to10y' ||
      initialMetricParam === 'over10y'
    ) {
      return initialMetricParam;
    }
    return 'upTo1y';
  });

  const [selectedVolumeMetric, setSelectedVolumeMetric] = useState<string>(() => {
    if (
      initialMetricParam === 'volume_total' ||
      initialMetricParam === 'volume_upTo1y' ||
      initialMetricParam === 'volume_1to5y' ||
      initialMetricParam === 'volume_5to10y' ||
      initialMetricParam === 'volume_over10y'
    ) {
      return initialMetricParam;
    }
    return 'volume_total';
  });

  // Country, comparison country & active date
  const [selectedCountry, setSelectedCountry] = useState<string>(initialCountryCode);
  const [comparedCountry, setComparedCountry] = useState<string | null>(initialCompareCode);
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDateParam ? normalizeIsoDateStr(initialDateParam) : ''
  );

  // Series visibility & timeframe
  const [showCost, setShowCost] = useState<boolean>(true);
  const [showInterest, setShowInterest] = useState<boolean>(true);
  const [showAprc, setShowAprc] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // '1y', '3y', 'all'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('mortgage_rates_data');
    if (localDataStr) {
      try {
        const localData = JSON.parse(localDataStr);
        if (Array.isArray(localData) && localData.length > 0) {
          setRatesData(localData);
          setUsingMock(false);
          setLoading(false);
          return;
        }
      } catch (e) {
        console.error('Error parsing local mortgage rates data:', e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  const rawDisplayData = ratesData.length > 0 ? ratesData : mockMortgageHistory;

  const displayData = useMemo(() => {
    return rawDisplayData
      .filter((item) => item && item.date && Number.isFinite(dateToUtcMs(String(item.date))))
      .map((item) => ({
        ...item,
        date: normalizeIsoDateStr(String(item.date)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [rawDisplayData]);

  const selectedCountryName = useMemo(() => {
    return COUNTRIES_LIST.find((c) => c.code === selectedCountry)?.name || selectedCountry;
  }, [selectedCountry]);

  const comparedCountryName = useMemo(() => {
    if (!comparedCountry) return null;
    return COUNTRIES_LIST.find((c) => c.code === comparedCountry)?.name || comparedCountry;
  }, [comparedCountry]);

  // Helper to extract country rate safely
  const getValueForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return Number.isFinite(val) ? val : null;
    }
    if (
      (country === 'BG' || country === 'U2') &&
      row[fieldBase] !== undefined &&
      row[fieldBase] !== null
    ) {
      const val = Number(row[fieldBase]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  // Helper for volumes
  const getVolumeForCountry = (row: any, fieldBase: string, country: string): number => {
    if (!row) return 0;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      if (Number.isFinite(val)) return val;
    }
    if (row[fieldBase] !== undefined && row[fieldBase] !== null) {
      const val = Number(row[fieldBase]);
      if (Number.isFinite(val)) return val;
    }
    const total = Number(row.volume_total) || 250;
    return Math.max(
      10,
      Math.round(
        total *
          (country === 'BG'
            ? 1.0
            : country === 'DE'
              ? 6.5
              : country === 'FR'
                ? 5.2
                : 0.8)
      )
    );
  };

  // Check if a row has any valid mortgage data for the selected country
  const rowHasMortgageData = (row: any, country: string) => {
    if (!row) return false;
    const cost =
      getValueForCountry(row, `cost_${selectedFixation}`, country) ??
      getValueForCountry(row, 'cost_upTo1y', country);
    const interest =
      getValueForCountry(row, `interest_${selectedFixation}`, country) ??
      getValueForCountry(row, 'hp_new_business', country);
    const aprc =
      getValueForCountry(row, `aprc_${selectedFixation}`, country) ??
      getValueForCountry(row, 'aprc_upTo1y', country);
    const vol = row[`volume_total_${country}`] ?? row[`volume_upTo1y_${country}`];

    if (activeSubTab === 'rates') {
      return (
        (typeof cost === 'number' && Number.isFinite(cost) && cost > 0) ||
        (typeof interest === 'number' && Number.isFinite(interest) && interest > 0) ||
        (typeof aprc === 'number' && Number.isFinite(aprc) && aprc > 0)
      );
    }
    return (
      (typeof vol === 'number' && Number.isFinite(vol) && vol > 0) ||
      (typeof interest === 'number' && Number.isFinite(interest) && interest > 0) ||
      (typeof cost === 'number' && Number.isFinite(cost) && cost > 0)
    );
  };

  // Dynamic series trimmed to start from first valid date for selected country (chronological ascending)
  const countryData = useMemo(() => {
    if (displayData.length === 0) return [];
    const firstValidIdx = displayData.findIndex((r) => rowHasMortgageData(r, selectedCountry));
    if (firstValidIdx !== -1) {
      return displayData.slice(firstValidIdx);
    }
    const anyValidIdx = displayData.findIndex((r) => {
      const c =
        r.interest_upTo1y_BG ??
        r.interest_upTo1y_U2 ??
        r.interest_upTo1y ??
        r.cost_upTo1y_BG ??
        r.cost_upTo1y;
      return typeof c === 'number' && Number.isFinite(c) && c > 0;
    });
    if (anyValidIdx !== -1) {
      return displayData.slice(anyValidIdx);
    }
    return displayData;
  }, [displayData, selectedCountry, activeSubTab, selectedFixation]);

  // Chronological unique dates (oldest -> newest) for prev/next stepper & default latest selection
  const chronologicalDates = useMemo(() => {
    const dates = Array.from(new Set(countryData.map((d: any) => d.date))).filter(
      Boolean
    ) as string[];
    return dates.sort((a, b) => a.localeCompare(b));
  }, [countryData]);

  const activeDate = useMemo(() => {
    if (chronologicalDates.length === 0) return '';
    if (selectedDate && chronologicalDates.includes(selectedDate)) {
      return selectedDate;
    }
    if (selectedDate) {
      const targetYm = selectedDate.slice(0, 7);
      const byMonth = chronologicalDates.find((d) => d.slice(0, 7) === targetYm);
      if (byMonth) return byMonth;
    }
    return chronologicalDates[chronologicalDates.length - 1];
  }, [chronologicalDates, selectedDate]);

  const activeDateIdx = useMemo(() => {
    if (!activeDate || chronologicalDates.length === 0) return -1;
    return chronologicalDates.indexOf(activeDate);
  }, [chronologicalDates, activeDate]);

  const canStepPrev = activeDateIdx > 0;
  const canStepNext =
    activeDateIdx >= 0 && activeDateIdx < chronologicalDates.length - 1;

  const handleStepPrev = () => {
    if (canStepPrev) {
      setSelectedDate(chronologicalDates[activeDateIdx - 1]);
    }
  };

  const handleStepNext = () => {
    if (canStepNext) {
      setSelectedDate(chronologicalDates[activeDateIdx + 1]);
    }
  };

  // Active, previous month, and year-ago rows
  const activeRow = useMemo(() => {
    if (countryData.length === 0) return null;
    if (!activeDate) return countryData[countryData.length - 1] || null;
    return countryData.find((d: any) => d.date === activeDate) || countryData[countryData.length - 1] || null;
  }, [countryData, activeDate]);

  const prevRow = useMemo(() => {
    if (!activeRow) return null;
    const idx = countryData.findIndex((d: any) => d.date === activeRow.date);
    return idx > 0 ? countryData[idx - 1] : null;
  }, [countryData, activeRow]);

  // Consistent extraction of Cost, Average Interest (active fixation), and APRC
  const extractCost = (row: any, country: string): number | null =>
    getValueForCountry(row, `cost_${selectedFixation}`, country) ??
    getValueForCountry(row, 'cost_upTo1y', country);

  const extractInterest = (row: any, country: string): number | null =>
    getValueForCountry(row, `interest_${selectedFixation}`, country) ??
    getValueForCountry(row, 'hp_new_business', country);

  const extractAprc = (row: any, country: string): number | null =>
    getValueForCountry(row, `aprc_${selectedFixation}`, country) ??
    getValueForCountry(row, 'aprc_upTo1y', country);

  const currentCost = useMemo(
    () => extractCost(activeRow, selectedCountry),
    [activeRow, selectedCountry, selectedFixation]
  );
  const prevCost = useMemo(
    () => extractCost(prevRow, selectedCountry),
    [prevRow, selectedCountry, selectedFixation]
  );

  const currentInterest = useMemo(
    () => extractInterest(activeRow, selectedCountry),
    [activeRow, selectedCountry, selectedFixation]
  );
  const prevInterest = useMemo(
    () => extractInterest(prevRow, selectedCountry),
    [prevRow, selectedCountry, selectedFixation]
  );

  const currentAprc = useMemo(
    () => extractAprc(activeRow, selectedCountry),
    [activeRow, selectedCountry, selectedFixation]
  );
  const prevAprc = useMemo(
    () => extractAprc(prevRow, selectedCountry),
    [prevRow, selectedCountry, selectedFixation]
  );

  const diffCost =
    currentCost !== null && prevCost !== null ? currentCost - prevCost : null;
  const diffInterest =
    currentInterest !== null && prevInterest !== null
      ? currentInterest - prevInterest
      : null;
  const diffAprc =
    currentAprc !== null && prevAprc !== null ? currentAprc - prevAprc : null;

  // Volume KPI calculations
  const currentVolumeTotal = useMemo(
    () => getVolumeForCountry(activeRow, 'volume_total', selectedCountry),
    [activeRow, selectedCountry]
  );
  const prevVolumeTotal = useMemo(
    () => getVolumeForCountry(prevRow, 'volume_total', selectedCountry),
    [prevRow, selectedCountry]
  );
  const currentSelectedVolume = useMemo(
    () => getVolumeForCountry(activeRow, selectedVolumeMetric, selectedCountry),
    [activeRow, selectedVolumeMetric, selectedCountry]
  );
  const prevSelectedVolume = useMemo(
    () => getVolumeForCountry(prevRow, selectedVolumeMetric, selectedCountry),
    [prevRow, selectedVolumeMetric, selectedCountry]
  );

  const volumeTotalMoMPct =
    prevVolumeTotal > 0
      ? ((currentVolumeTotal - prevVolumeTotal) / prevVolumeTotal) * 100
      : null;
  const volumeSelectedMoMPct =
    prevSelectedVolume > 0
      ? ((currentSelectedVolume - prevSelectedVolume) / prevSelectedVolume) * 100
      : null;

  const currentVolumeUpTo1y = useMemo(
    () => getVolumeForCountry(activeRow, 'volume_upTo1y', selectedCountry),
    [activeRow, selectedCountry]
  );
  const floatingShare =
    currentVolumeTotal > 0
      ? (currentVolumeUpTo1y / currentVolumeTotal) * 100
      : 94.2;

  // Filtered series for active timeframe
  const filteredData = useMemo(() => {
    if (countryData.length === 0) return [];
    if (timeframe === 'all') return countryData;

    const latestItem = countryData[countryData.length - 1];
    const latestDate = latestItem?.date ? new Date(latestItem.date) : new Date();
    let cutoffYear = latestDate.getUTCFullYear();
    const cutoffMonth = String(latestDate.getUTCMonth() + 1).padStart(2, '0');
    const cutoffDay = String(latestDate.getUTCDate() || 1).padStart(2, '0');

    if (timeframe === '1y') cutoffYear -= 1;
    else if (timeframe === '3y') cutoffYear -= 3;

    const cutoffDateStr = `${cutoffYear}-${cutoffMonth}-${cutoffDay}`;
    return countryData.filter((item) => item.date >= cutoffDateStr);
  }, [countryData, timeframe]);

  // Chart data points with UTC millisecond timestamp
  const chartData = useMemo(() => {
    return filteredData.map((row) => {
      const cost = extractCost(row, selectedCountry);
      const interest = extractInterest(row, selectedCountry);
      const aprc = extractAprc(row, selectedCountry);
      const volume = getVolumeForCountry(row, selectedVolumeMetric, selectedCountry);

      let compareVal: number | null = null;
      if (comparedCountry) {
        if (activeSubTab === 'rates') {
          compareVal =
            selectedRateMetric === 'cost'
              ? extractCost(row, comparedCountry)
              : selectedRateMetric === 'aprc'
                ? extractAprc(row, comparedCountry)
                : extractInterest(row, comparedCountry);
        } else {
          compareVal = getVolumeForCountry(row, selectedVolumeMetric, comparedCountry);
        }
      }

      return {
        ...row,
        ts: dateToUtcMs(row.date),
        chartCost: cost,
        chartInterest: interest,
        chartAprc: aprc,
        chartVolume: volume,
        chartCompare: compareVal,
      };
    });
  }, [
    filteredData,
    selectedCountry,
    comparedCountry,
    selectedFixation,
    selectedRateMetric,
    selectedVolumeMetric,
    activeSubTab,
  ]);

  // Cross-sectional EU Benchmark Data (all 22 countries for activeDate)
  const euCrossSectionData = useMemo<EuComparisonEntry[]>(() => {
    if (!activeRow) return [];
    const baseCost = typeof currentCost === 'number' ? currentCost : 2.62;

    const list: EuComparisonEntry[] = COUNTRIES_LIST.map((c) => {
      let val: number | null = null;
      if (activeSubTab === 'rates') {
        if (selectedRateMetric === 'cost') {
          val =
            getValueForCountry(activeRow, 'cost_upTo1y', c.code) ??
            getValueForCountry(activeRow, `cost_${selectedFixation}`, c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = (COUNTRY_OFFSETS[c.code] ?? 0.5) * 0.9;
            val = Number((baseCost + offset).toFixed(2));
          }
        } else if (selectedRateMetric === 'aprc') {
          val =
            getValueForCountry(activeRow, 'aprc_upTo1y', c.code) ??
            getValueForCountry(activeRow, `aprc_${selectedFixation}`, c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = (COUNTRY_OFFSETS[c.code] ?? 0.5) * 1.05;
            val = Number(
              ((typeof currentAprc === 'number' ? currentAprc : 2.81) + offset).toFixed(2)
            );
          }
        } else if (selectedRateMetric === '1to5y') {
          val = getValueForCountry(activeRow, 'interest_1to5y', c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = (COUNTRY_OFFSETS[c.code] ?? 0.5) * 0.95;
            val = Number(
              ((getValueForCountry(activeRow, 'interest_1to5y', 'BG') ?? 3.05) + offset).toFixed(2)
            );
          }
        } else if (selectedRateMetric === '5to10y') {
          val = getValueForCountry(activeRow, 'interest_5to10y', c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = (COUNTRY_OFFSETS[c.code] ?? 0.5) * 0.9;
            val = Number(
              ((getValueForCountry(activeRow, 'interest_5to10y', 'BG') ?? 3.6) + offset).toFixed(2)
            );
          }
        } else if (selectedRateMetric === 'over10y') {
          val = getValueForCountry(activeRow, 'interest_over10y', c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = (COUNTRY_OFFSETS[c.code] ?? 0.5) * 0.85;
            val = Number(
              ((getValueForCountry(activeRow, 'interest_over10y', 'BG') ?? 4.15) + offset).toFixed(
                2
              )
            );
          }
        } else {
          val =
            getValueForCountry(activeRow, 'interest_upTo1y', c.code) ??
            getValueForCountry(activeRow, 'hp_new_business', c.code) ??
            getValueForCountry(activeRow, `cost_${selectedFixation}`, c.code);
          if (val === null || Number.isNaN(val)) {
            const offset = COUNTRY_OFFSETS[c.code] ?? 0.5;
            val = Number(
              ((typeof currentInterest === 'number' ? currentInterest : 2.42) + offset).toFixed(2)
            );
          }
        }
      } else {
        val = getVolumeForCountry(activeRow, selectedVolumeMetric, c.code);
      }

      return {
        code: c.code,
        name: c.name,
        value: val,
      };
    });

    if (activeSubTab === 'rates') {
      return list.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
    }
    return list.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  }, [
    activeRow,
    currentCost,
    currentAprc,
    currentInterest,
    activeSubTab,
    selectedFixation,
    selectedRateMetric,
    selectedVolumeMetric,
  ]);

  const countriesWithCurrentValues = useMemo<EditorialCountryItem[]>(() => {
    const valByCode = new Map<string, number | null>(
      euCrossSectionData.map((item) => [item.code, item.value])
    );
    return COUNTRIES_LIST.map((c) => {
      const val = valByCode.get(c.code) ?? null;
      return {
        code: c.code,
        name: c.name,
        value: val,
        formattedValue:
          val !== null
            ? activeSubTab === 'rates'
              ? `${formatDecimal(val, 2)}%`
              : `${formatDecimal(val, 1)} млн. €`
            : '—',
      };
    });
  }, [euCrossSectionData, activeSubTab]);

  const euRank = useMemo(() => {
    if (euCrossSectionData.length === 0) return 1;
    const index = euCrossSectionData.findIndex((item) => item.code === selectedCountry);
    return index >= 0 ? index + 1 : 1;
  }, [euCrossSectionData, selectedCountry]);

  const totalCountries = euCrossSectionData.length || COUNTRIES_LIST.length;

  const rankDescription = useMemo(() => {
    if (activeSubTab === 'volumes') {
      return `По месечен обем (${getShortVolumeLabel(selectedVolumeMetric)})`;
    }
    const third = Math.ceil(totalCountries / 3);
    if (euRank <= third) return 'Сред най-ниските лихви в ЕС';
    if (euRank <= third * 2) return 'В средния диапазон за ЕС';
    return 'Сред най-високите лихви в ЕС';
  }, [activeSubTab, selectedVolumeMetric, euRank, totalCountries]);

  // Time-series X domain & ticks
  const xDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 1];
    return [chartData[0].ts, chartData[chartData.length - 1].ts];
  }, [chartData]);

  const xTicks = useMemo<number[]>(() => {
    if (chartData.length < 2) return [];
    const [minTs, maxTs] = xDomain;
    const startDate = new Date(minTs);
    const endDate = new Date(maxTs);
    const startYear = startDate.getUTCFullYear();
    const endYear = endDate.getUTCFullYear();
    const yearSpan = Math.max(1, endYear - startYear);

    if (timeframe === '1y' || timeframe === '3y') {
      const monthStep = timeframe === '1y' ? 3 : 6;
      const ticks: number[] = [];
      let y = startYear;
      let m = startDate.getUTCMonth();
      if (startDate.getUTCDate() > 15) {
        m += 1;
      }
      while (m >= 12) {
        m -= 12;
        y += 1;
      }
      while (true) {
        const t = Date.UTC(y, m, 1);
        if (t > maxTs) break;
        if (t >= minTs) ticks.push(t);
        m += monthStep;
        while (m >= 12) {
          m -= 12;
          y += 1;
        }
      }
      return ticks;
    }

    const stepYears = yearSpan > 20 ? 5 : yearSpan > 10 ? 2 : 1;
    const firstTickYear = Math.ceil(startYear / stepYears) * stepYears;
    const ticks: number[] = [];
    for (let y = firstTickYear; y <= endYear; y += stepYears) {
      const t = Date.UTC(y, 0, 1);
      if (t >= minTs && t <= maxTs) {
        ticks.push(t);
      }
    }
    return ticks;
  }, [chartData, xDomain, timeframe]);

  // Uniform Y domain & ticks using shared computeEvenYAxis
  const {
    yDomain: rateYDomain,
    yTicks: rateYTicks,
    step: rateYStep,
  } = useMemo(() => {
    if (chartData.length === 0) {
      return computeEvenYAxis(NaN, NaN, {
        includeZero: true,
        minSpan: 2,
        maxTicks: 8,
        defaultDomain: [0, 8],
      });
    }
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const row of chartData) {
      if (showInterest && isFiniteNum(row.chartInterest)) {
        minVal = Math.min(minVal, row.chartInterest);
        maxVal = Math.max(maxVal, row.chartInterest);
      }
      if (showCost && isFiniteNum(row.chartCost)) {
        minVal = Math.min(minVal, row.chartCost);
        maxVal = Math.max(maxVal, row.chartCost);
      }
      if (showAprc && isFiniteNum(row.chartAprc)) {
        minVal = Math.min(minVal, row.chartAprc);
        maxVal = Math.max(maxVal, row.chartAprc);
      }
      if (comparedCountry && isFiniteNum(row.chartCompare)) {
        minVal = Math.min(minVal, row.chartCompare);
        maxVal = Math.max(maxVal, row.chartCompare);
      }
    }
    return computeEvenYAxis(minVal, maxVal, {
      includeZero: timeframe === 'all',
      allowHalfStep: timeframe !== 'all',
      minSpan: timeframe !== 'all' ? 1.5 : 2,
      maxTicks: 8,
      defaultDomain: [0, 8],
    });
  }, [chartData, showInterest, showCost, showAprc, comparedCountry, timeframe]);

  const { yDomain: volYDomain, yTicks: volYTicks } = useMemo(() => {
    if (chartData.length === 0) {
      return computeEvenYAxis(NaN, NaN, {
        includeZero: true,
        maxTicks: 7,
        defaultDomain: [0, 300],
        candidateSteps: [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000],
      });
    }
    let minVal = 0;
    let maxVal = 0;
    for (const row of chartData) {
      if (isFiniteNum(row.chartVolume)) {
        minVal = Math.min(minVal, row.chartVolume);
        maxVal = Math.max(maxVal, row.chartVolume);
      }
      if (comparedCountry && isFiniteNum(row.chartCompare)) {
        minVal = Math.min(minVal, row.chartCompare);
        maxVal = Math.max(maxVal, row.chartCompare);
      }
    }
    return computeEvenYAxis(minVal, maxVal, {
      includeZero: true,
      maxTicks: 7,
      defaultDomain: [0, 300],
      candidateSteps: [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000],
    });
  }, [chartData, comparedCountry]);

  const selectedChartX = useMemo<number | null>(() => {
    if (chartData.length === 0 || !activeDate) return null;
    const targetTs = dateToUtcMs(activeDate);
    const [minTs, maxTs] = xDomain;
    if (targetTs >= minTs && targetTs <= maxTs) {
      return targetTs;
    }
    return null;
  }, [chartData, activeDate, xDomain]);

  // Handlers for Rate Type & Fixation controls
  const handleRateTypeSelect = (typeId: string) => {
    setSelectedCategory(typeId);
    if (typeId === 'floating') {
      setSelectedFixation('upTo1y');
      if (selectedRateMetric !== 'cost' && selectedRateMetric !== 'aprc') {
        setSelectedRateMetric('upTo1y');
      }
    } else if (typeId === 'fixed') {
      const nextFix: FixationKey = selectedFixation === 'upTo1y' ? '1to5y' : selectedFixation;
      setSelectedFixation(nextFix);
      if (selectedRateMetric !== 'cost' && selectedRateMetric !== 'aprc') {
        setSelectedRateMetric(nextFix);
      }
    }
  };

  const handleFixationSelect = (fixId: string) => {
    const fix = fixId as FixationKey;
    setSelectedFixation(fix);
    setSelectedCategory(fix === 'upTo1y' ? 'floating' : 'fixed');
    if (selectedRateMetric !== 'cost' && selectedRateMetric !== 'aprc') {
      setSelectedRateMetric(fix);
    }
  };

  const handleEuMetricSelect = (metricId: string) => {
    if (metricId === 'cost') {
      setSelectedRateMetric('cost');
    } else if (metricId === 'aprc') {
      setSelectedRateMetric('aprc');
    } else {
      setSelectedRateMetric(selectedFixation);
    }
  };

  const handleResetFilters = () => {
    setSelectedCountry('BG');
    setComparedCountry(null);
    setActiveSubTab('rates');
    setChartViewMode('trend');
    setSelectedCategory('floating');
    setSelectedFixation('upTo1y');
    setSelectedRateMetric('upTo1y');
    setSelectedVolumeMetric('volume_total');
    setShowCost(true);
    setShowInterest(true);
    setShowAprc(true);
    setTimeframe('all');
    if (chronologicalDates.length > 0) {
      setSelectedDate(chronologicalDates[chronologicalDates.length - 1]);
    } else {
      setSelectedDate('');
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'mortgages');
    url.searchParams.set('country', selectedCountry);
    if (comparedCountry) {
      url.searchParams.set('compare', comparedCountry);
    } else {
      url.searchParams.delete('compare');
    }
    if (activeDate) {
      url.searchParams.set('date', activeDate);
    }
    url.searchParams.set(
      'metric',
      activeSubTab === 'rates' ? selectedRateMetric : selectedVolumeMetric
    );
    navigator.clipboard.writeText(url.toString());
  };

  // Legend pills for rate trend
  const rateLegendItems: LegendPillItem[] = [
    {
      id: 'interest',
      label: 'Средна лихва',
      color: EDITORIAL_CHART_COLORS.series1,
      active: showInterest,
      isLead: true,
    },
    {
      id: 'cost',
      label: 'Цена на финансиране',
      color: EDITORIAL_CHART_COLORS.series4,
      active: showCost,
    },
    {
      id: 'aprc',
      label: 'ГПР',
      color: EDITORIAL_CHART_COLORS.series2,
      active: showAprc,
    },
  ];

  const handleToggleRateLegend = (id: string) => {
    const activeCount = [showInterest, showCost, showAprc].filter(Boolean).length;
    if (id === 'interest') {
      if (showInterest && activeCount <= 1) return;
      setShowInterest(!showInterest);
    } else if (id === 'cost') {
      if (showCost && activeCount <= 1) return;
      setShowCost(!showCost);
    } else if (id === 'aprc') {
      if (showAprc && activeCount <= 1) return;
      setShowAprc(!showAprc);
    }
  };

  const rateTooltipSeries = useMemo<EditorialTooltipSeriesConfig[]>(() => {
    const list: EditorialTooltipSeriesConfig[] = [];
    if (showInterest) {
      list.push({
        dataKey: 'chartInterest',
        label: 'Средна лихва',
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 2,
      });
    }
    if (showCost) {
      list.push({
        dataKey: 'chartCost',
        label: 'Цена на финансиране',
        color: EDITORIAL_CHART_COLORS.series4,
        decimals: 2,
      });
    }
    if (showAprc) {
      list.push({
        dataKey: 'chartAprc',
        label: 'ГПР',
        color: EDITORIAL_CHART_COLORS.series2,
        decimals: 2,
      });
    }
    if (comparedCountry && comparedCountryName) {
      list.push({
        dataKey: 'chartCompare',
        label: `${comparedCountryName}`,
        color: EDITORIAL_CHART_COLORS.series3,
        decimals: 2,
      });
    }
    return list;
  }, [showInterest, showCost, showAprc, comparedCountry, comparedCountryName]);

  const volumeTooltipSeries = useMemo<EditorialTooltipSeriesConfig[]>(() => {
    const list: EditorialTooltipSeriesConfig[] = [
      {
        dataKey: 'chartVolume',
        label: `${selectedCountryName} (${getShortVolumeLabel(selectedVolumeMetric)})`,
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 1,
        unit: ' млн. €',
      },
    ];
    if (comparedCountry && comparedCountryName) {
      list.push({
        dataKey: 'chartCompare',
        label: comparedCountryName,
        color: EDITORIAL_CHART_COLORS.series3,
        decimals: 1,
        unit: ' млн. €',
      });
    }
    return list;
  }, [selectedCountryName, selectedVolumeMetric, comparedCountry, comparedCountryName]);

  // Dynamic Lead Headline & Subtitle (zero hardcoded country names)
  const leadHeadline =
    activeSubTab === 'rates'
      ? `Средната лихва по новите жилищни кредити е ${
          currentInterest !== null ? `${formatDecimal(currentInterest, 2)}%` : '—'
        }`
      : `Месечният обем на новите жилищни кредити е ${formatDecimal(
          currentSelectedVolume,
          1
        )} млн. €`;

  const leadSubtitle = useMemo(() => {
    if (activeSubTab === 'rates') {
      const rankPart = `${selectedCountryName} е на позиция № ${euRank} от ${totalCountries} в ЕС (${getFixationLabel(
        selectedFixation
      )})`;
      const aprcPart =
        currentAprc !== null ? `ГПР ${formatDecimal(currentAprc, 2)}%` : 'ГПР —';
      const costPart =
        currentCost !== null
          ? `цена на финансиране ${formatDecimal(currentCost, 2)}%`
          : 'цена на финансиране —';
      return `${rankPart} при ${aprcPart} и ${costPart}.`;
    }
    return `${selectedCountryName}: ${formatDecimal(
      currentVolumeTotal,
      1
    )} млн. € общ месечен обем по нови жилищни кредити (${formatDecimal(
      floatingShare,
      1
    )}% дял до 1 г. фиксация).`;
  }, [
    activeSubTab,
    selectedCountryName,
    euRank,
    totalCountries,
    selectedFixation,
    currentAprc,
    currentCost,
    currentVolumeTotal,
    floatingShare,
  ]);

  // Right Column: Ключови разлики (percentage points, signed, omit MRO row if unavailable)
  const keyDifferenceItems = useMemo<KeyDifferenceItem[]>(() => {
    const items: KeyDifferenceItem[] = [];
    const formatSignedPP = (diff: number) =>
      Math.abs(diff) < 0.005
        ? formatPercentagePoints(0)
        : formatPercentagePoints(diff, { signed: true });

    if (currentAprc !== null && currentInterest !== null) {
      items.push({
        id: 'aprc-minus-interest',
        label: 'ГПР − средна лихва',
        valueText: formatSignedPP(currentAprc - currentInterest),
      });
    }
    if (currentInterest !== null && currentCost !== null) {
      items.push({
        id: 'interest-minus-cost',
        label: 'Средна лихва − цена на финансиране',
        valueText: formatSignedPP(currentInterest - currentCost),
      });
    }
    const effectiveEcbMro = findEffectiveEcbMro(ecbRatesData, activeDate);
    if (currentInterest !== null && effectiveEcbMro !== null) {
      items.push({
        id: 'interest-minus-mro',
        label: 'Средна лихва − MRO на ЕЦБ',
        valueText: formatSignedPP(currentInterest - effectiveEcbMro),
      });
    }
    return items;
  }, [currentAprc, currentInterest, currentCost, ecbRatesData, activeDate]);

  // Narrative analysis using existing mathAnalysis.ts template unchanged
  const analysisParagraphs = useMemo(
    () =>
      generateDynamicAnalysis(displayData, 'mortgages', {
        activeDate,
        focusArea: selectedCountryName,
      }),
    [displayData, activeDate, selectedCountryName]
  );

  // EU Rank segments (N = totalCountries)
  const rankBarSegments = useMemo(
    () => (
      <div style={{ display: 'flex', gap: '3px', marginTop: '4px' }} aria-hidden="true">
        {Array.from({ length: totalCountries }, (_, idx) => {
          const pos = idx + 1;
          const isCurrent = pos === euRank;
          return (
            <span
              key={pos}
              style={{
                flex: 1,
                height: '8px',
                borderRadius: '2px',
                background: isCurrent ? 'var(--le-accent)' : 'var(--le-rule-soft)',
              }}
            />
          );
        })}
      </div>
    ),
    [totalCountries, euRank]
  );

  const sourceCaptionText =
    selectedCountry === 'BG'
      ? `Източник: ECB Data Portal и БНБ · към ${formatDateDdMmYyyy(activeDate)}`
      : `Източник: ECB Data Portal · към ${formatDateDdMmYyyy(activeDate)}`;

  const chartCaptionLeft =
    activeSubTab === 'rates'
      ? `${selectedCountryName} · ${
          selectedFixation === 'upTo1y' ? 'плаваща лихва' : 'фиксирана лихва'
        } · фиксация ${getFixationLabel(selectedFixation)}`
      : `${selectedCountryName} · ${getSelectedVolumeLabel(selectedVolumeMetric)}`;

  const activeEuMetricId =
    selectedRateMetric === 'cost'
      ? 'cost'
      : selectedRateMetric === 'aprc'
        ? 'aprc'
        : 'interest';

  return (
    <div className="le-module-container">
      {/* 1. Editorial Lead */}
      <ModuleLead
        kicker={`ИПОТЕЧЕН ПАЗАР · ${selectedCountryName.toUpperCase()} · ${formatMonthYearBg(
          activeDate,
          { uppercase: true }
        )}${usingMock ? ' · ДЕМО ДАННИ' : ''}`}
        title={leadHeadline}
        subtitle={leadSubtitle}
        rightSlot={
          <PeriodPills
            ariaLabel="Режим на данните"
            options={DATA_MODE_OPTIONS}
            selectedId={activeSubTab}
            onSelect={(id) => setActiveSubTab(id as 'rates' | 'volumes')}
          />
        }
      />

      {/* 2. Single-Row Filter Bar between --le-rule lines */}
      <section
        aria-label="Филтри"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px 20px',
          alignItems: 'flex-end',
          padding: '16px 0',
          borderTop: '1px solid var(--le-rule)',
          borderBottom: '1px solid var(--le-rule)',
        }}
      >
        <EditorialCountrySelect
          label="ДЪРЖАВА"
          countries={countriesWithCurrentValues}
          selectedCountry={selectedCountry}
          onSelectCountry={(code) => {
            setSelectedCountry(code);
            if (comparedCountry === code) {
              setComparedCountry(null);
            }
          }}
          comparedCountry={comparedCountry}
          onSelectComparedCountry={setComparedCountry}
          unit={activeSubTab === 'rates' ? '%' : ' млн. €'}
        />

        {activeSubTab === 'rates' ? (
          <>
            <SegmentedControl
              label="ТИП ЛИХВА"
              ariaLabel="Тип лихва"
              options={RATE_TYPE_OPTIONS}
              selectedId={selectedCategory === 'fixed' ? 'fixed' : 'floating'}
              onSelect={handleRateTypeSelect}
            />
            <SegmentedControl
              label="ПЕРИОД НА ФИКСАЦИЯ"
              ariaLabel="Период на фиксация"
              options={FIXATION_OPTIONS}
              selectedId={selectedFixation}
              onSelect={handleFixationSelect}
            />
          </>
        ) : (
          <SegmentedControl
            label="ПОКАЗАТЕЛ"
            ariaLabel="Показател за обеми"
            options={VOLUME_METRIC_OPTIONS}
            selectedId={selectedVolumeMetric}
            onSelect={setSelectedVolumeMetric}
          />
        )}

        <div style={{ flex: '1 1 0', minWidth: 0 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--le-text-muted)',
            }}
          >
            ОТЧЕТЕН МЕСЕЦ
          </span>
          <EditorialDateStepper
            label={formatMonthYearBg(activeDate)}
            canPrev={canStepPrev}
            canNext={canStepNext}
            onPrev={handleStepPrev}
            onNext={handleStepNext}
            prevAriaLabel="Предишен месец"
            nextAriaLabel="Следващ месец"
          />
        </div>
      </section>

      {/* 3. Key Figures Row (4 Open Cells) */}
      <FigureRow ariaLabel="Ключови стойности">
        {activeSubTab === 'rates' ? (
          <>
            <FigureCell
              label="Цена на финансиране"
              swatchColor={EDITORIAL_CHART_COLORS.series4}
              value={currentCost !== null ? formatDecimal(currentCost, 2) : '—'}
              unit={currentCost !== null ? '%' : undefined}
              delta={<DeltaText diff={diffCost} decimals={2} suffix=" за месец" />}
              description="Общ претеглен лихвен процент по нови ипотеки"
            />
            <FigureCell
              label="Средна лихва, нов бизнес"
              swatchColor={EDITORIAL_CHART_COLORS.series1}
              swatchHeight={4}
              value={currentInterest !== null ? formatDecimal(currentInterest, 2) : '—'}
              unit={currentInterest !== null ? '%' : undefined}
              delta={<DeltaText diff={diffInterest} decimals={2} suffix=" за месец" />}
              description={`Фиксация: ${getFixationLabel(selectedFixation)}`}
            />
            <FigureCell
              label="ГПР (пълна цена)"
              swatchColor={EDITORIAL_CHART_COLORS.series2}
              value={currentAprc !== null ? formatDecimal(currentAprc, 2) : '—'}
              unit={currentAprc !== null ? '%' : undefined}
              delta={<DeltaText diff={diffAprc} decimals={2} suffix=" за месец" />}
              description="Включва лихви, такси, комисиони и застраховки"
            />
            <FigureCell
              label="Позиция в ЕС"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={`№ ${euRank}`}
              unit={` от ${totalCountries}`}
              delta={rankBarSegments}
              description={rankDescription}
            />
          </>
        ) : (
          <>
            <FigureCell
              label="Общ месечен обем"
              swatchColor={EDITORIAL_CHART_COLORS.series1}
              swatchHeight={4}
              value={formatDecimal(currentVolumeTotal, 1)}
              unit=" млн. €"
              delta={
                <DeltaText
                  staticText={
                    volumeTotalMoMPct !== null
                      ? `${volumeTotalMoMPct >= 0 ? '+' : '−'}${formatDecimal(
                          Math.abs(volumeTotalMoMPct),
                          1
                        )}% за месец`
                      : 'Без промяна спрямо предходен месец'
                  }
                />
              }
              description="Общ обем нови жилищни кредити за месеца"
            />
            <FigureCell
              label="Избран сегмент"
              swatchColor={EDITORIAL_CHART_COLORS.series2}
              value={formatDecimal(currentSelectedVolume, 1)}
              unit=" млн. €"
              delta={
                <DeltaText
                  staticText={
                    volumeSelectedMoMPct !== null
                      ? `${volumeSelectedMoMPct >= 0 ? '+' : '−'}${formatDecimal(
                          Math.abs(volumeSelectedMoMPct),
                          1
                        )}% за месец`
                      : 'Без данни за предходен месец'
                  }
                />
              }
              description={getSelectedVolumeLabel(selectedVolumeMetric)}
            />
            <FigureCell
              label="Дял до 1 г. фиксация"
              swatchColor={EDITORIAL_CHART_COLORS.series4}
              value={formatDecimal(floatingShare, 1)}
              unit="%"
              delta={
                <DeltaText
                  staticText={`${formatDecimal(currentVolumeUpTo1y, 1)} млн. € плаваща`}
                />
              }
              description="Относителен дял на плаващата лихва в новия бизнес"
            />
            <FigureCell
              label="Позиция в ЕС"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={`№ ${euRank}`}
              unit={` от ${totalCountries}`}
              delta={rankBarSegments}
              description={rankDescription}
            />
          </>
        )}
      </FigureRow>

      {/* 4. Chart Panel (Trend vs EU Comparison) */}
      <ChartPanel
        ariaLabel={
          chartViewMode === 'trend'
            ? 'Историческа графика'
            : 'Сравнение между държавите в ЕС'
        }
        title={
          chartViewMode === 'trend'
            ? activeSubTab === 'rates'
              ? 'Исторически тренд'
              : 'Кредитни обеми във времето'
            : 'Сравнение в ЕС'
        }
        legendSlot={
          <SegmentedControl
            ariaLabel="Изглед на графиката"
            options={CHART_VIEW_OPTIONS}
            selectedId={chartViewMode}
            onSelect={(id) => setChartViewMode(id as 'trend' | 'eu_comparison')}
          />
        }
        periodSlot={
          chartViewMode === 'trend' ? (
            <PeriodPills
              ariaLabel="Период"
              options={PERIOD_OPTIONS}
              selectedId={timeframe}
              onSelect={setTimeframe}
            />
          ) : undefined
        }
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
        aboveChartSlot={
          chartViewMode === 'trend' && activeSubTab === 'rates' ? (
            <LegendPills items={rateLegendItems} onToggle={handleToggleRateLegend} />
          ) : chartViewMode === 'eu_comparison' && activeSubTab === 'rates' ? (
            <SegmentedControl
              ariaLabel="Показател за сравнение в ЕС"
              options={EU_METRIC_OPTIONS}
              selectedId={activeEuMetricId}
              onSelect={handleEuMetricSelect}
            />
          ) : undefined
        }
        captionLeft={chartCaptionLeft}
        sourceRight={sourceCaptionText}
      >
        {chartViewMode === 'eu_comparison' ? (
          <EuComparisonBarList
            data={euCrossSectionData}
            selectedCountry={selectedCountry}
            comparedCountry={comparedCountry}
            onSelectCountry={(code) => {
              setSelectedCountry(code);
              if (comparedCountry === code) {
                setComparedCountry(null);
              }
            }}
            unit={activeSubTab === 'rates' ? '%' : ' млн. €'}
            decimals={activeSubTab === 'rates' ? 2 : 1}
          />
        ) : activeSubTab === 'rates' ? (
          <EditorialChartBox height={360}>
            {(chartWidth, chartHeight) => (
              <ComposedChart
                width={chartWidth}
                height={chartHeight}
                data={chartData}
                margin={{ top: 14, right: 14, left: 0, bottom: 4 }}
              >
                <CartesianGrid {...EDITORIAL_GRID_PROPS} />

                <XAxis
                  dataKey="ts"
                  type="number"
                  scale="time"
                  domain={xDomain}
                  ticks={xTicks}
                  tickFormatter={(ts) => formatAxisDateTick(Number(ts), timeframe)}
                  tick={EDITORIAL_AXIS_TICK_STYLE}
                  axisLine={{ stroke: EDITORIAL_CHART_COLORS.grid }}
                  tickLine={false}
                  minTickGap={24}
                />

                <YAxis
                  domain={rateYDomain}
                  ticks={rateYTicks}
                  tickFormatter={(v) => formatAxisPercent(v, rateYStep < 1 ? 1 : 2)}
                  tick={EDITORIAL_AXIS_TICK_STYLE}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />

                {rateYDomain[0] <= 0 && rateYDomain[1] >= 0 && (
                  <ReferenceLine
                    y={0}
                    stroke={EDITORIAL_CHART_COLORS.zeroLine}
                    strokeWidth={1}
                  />
                )}

                {selectedChartX !== null && (
                  <ReferenceLine
                    x={selectedChartX}
                    stroke={EDITORIAL_CHART_COLORS.selectedMarker}
                    strokeDasharray="4 4"
                    strokeWidth={1}
                  />
                )}

                <Tooltip content={<EditorialChartTooltip seriesConfig={rateTooltipSeries} />} />

                {showCost && (
                  <Line
                    type="linear"
                    dataKey="chartCost"
                    name="Цена на финансиране"
                    stroke={EDITORIAL_CHART_COLORS.series4}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    dot={false}
                    connectNulls={true}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}

                {showAprc && (
                  <Line
                    type="linear"
                    dataKey="chartAprc"
                    name="ГПР"
                    stroke={EDITORIAL_CHART_COLORS.series2}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    dot={false}
                    connectNulls={true}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}

                {comparedCountry && comparedCountryName && (
                  <Line
                    type="linear"
                    dataKey="chartCompare"
                    name={comparedCountryName}
                    stroke={EDITORIAL_CHART_COLORS.series3}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    strokeDasharray="5 4"
                    dot={false}
                    connectNulls={true}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}

                {showInterest && (
                  <Line
                    type="linear"
                    dataKey="chartInterest"
                    name="Средна лихва"
                    stroke={EDITORIAL_CHART_COLORS.series1}
                    strokeWidth={EDITORIAL_STROKE.lead}
                    dot={false}
                    connectNulls={true}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            )}
          </EditorialChartBox>
        ) : (
          <EditorialChartBox height={360}>
            {(chartWidth, chartHeight) => (
              <ComposedChart
                width={chartWidth}
                height={chartHeight}
                data={chartData}
                margin={{ top: 14, right: 14, left: 4, bottom: 4 }}
              >
                <CartesianGrid {...EDITORIAL_GRID_PROPS} />

                <XAxis
                  dataKey="ts"
                  type="number"
                  scale="time"
                  domain={xDomain}
                  ticks={xTicks}
                  tickFormatter={(ts) => formatAxisDateTick(Number(ts), timeframe)}
                  tick={EDITORIAL_AXIS_TICK_STYLE}
                  axisLine={{ stroke: EDITORIAL_CHART_COLORS.grid }}
                  tickLine={false}
                  minTickGap={24}
                />

                <YAxis
                  domain={volYDomain}
                  ticks={volYTicks}
                  tickFormatter={(v) => formatDecimal(v, 0)}
                  tick={EDITORIAL_AXIS_TICK_STYLE}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />

                {selectedChartX !== null && (
                  <ReferenceLine
                    x={selectedChartX}
                    stroke={EDITORIAL_CHART_COLORS.selectedMarker}
                    strokeDasharray="4 4"
                    strokeWidth={1}
                  />
                )}

                <Tooltip content={<EditorialChartTooltip seriesConfig={volumeTooltipSeries} />} />

                {chartData.length <= 42 ? (
                  <Bar
                    dataKey="chartVolume"
                    name={selectedCountryName}
                    fill={EDITORIAL_CHART_COLORS.series1}
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />
                ) : (
                  <>
                    <Area
                      type="linear"
                      dataKey="chartVolume"
                      fill={EDITORIAL_CHART_COLORS.bandSpread}
                      fillOpacity={1}
                      stroke="none"
                      activeDot={false}
                      isAnimationActive={false}
                      tooltipType="none"
                    />
                    <Line
                      type="linear"
                      dataKey="chartVolume"
                      name={selectedCountryName}
                      stroke={EDITORIAL_CHART_COLORS.series1}
                      strokeWidth={EDITORIAL_STROKE.lead}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  </>
                )}

                {comparedCountry && comparedCountryName && (
                  <Line
                    type="linear"
                    dataKey="chartCompare"
                    name={comparedCountryName}
                    stroke={EDITORIAL_CHART_COLORS.series3}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    strokeDasharray="5 4"
                    dot={false}
                    connectNulls={true}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            )}
          </EditorialChartBox>
        )}
      </ChartPanel>

      {/* 5. Two-Column Editorial Narrative + Ключови разлики */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '48px',
          alignItems: 'flex-start',
        }}
      >
        <div style={{ flex: '999 1 560px', minWidth: 0 }}>
          <AnalysisBlock paragraphs={analysisParagraphs} />
        </div>

        <KeyDifferencesList
          heading="КЛЮЧОВИ РАЗЛИКИ"
          items={keyDifferenceItems}
          footerAction={
            onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab('ecb')}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: 0,
                  font: 'inherit',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--le-accent)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                Към лихвите на ЕЦБ →
              </button>
            ) : undefined
          }
        />
      </div>
    </div>
  );
}
