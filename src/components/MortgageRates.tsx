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
  { id: 'eu_comparison', label: 'Сравнение в еврозоната' },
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
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('mortgage_rates_data');
    if (localDataStr) {
      try {
        const localData = JSON.parse(localDataStr);
        if (Array.isArray(localData) && localData.length > 0) {
          setRatesData(localData);
          setLoading(false);
          return;
        }
      } catch (e) {
        console.error('Error parsing local mortgage rates data:', e);
      }
    }

    setLoading(false);
  }, [ratesData, setRatesData]);

  const rawDisplayData = Array.isArray(ratesData) ? ratesData : [];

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

  // Helper to extract country rate safely (strictly country-specific key, zero substitution)
  const getValueForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  // Helper for volumes: returns null when real volume data is absent (strictly country-specific key)
  const getVolumeForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      if (Number.isFinite(val)) return val;
    }
    return null;
  };

  // Check if a row has any valid mortgage data for the selected country
  const rowHasMortgageData = (row: any, country: string) => {
    if (!row) return false;
    const cost =
      getValueForCountry(row, `cost_${selectedFixation}`, country) ??
      getValueForCountry(row, 'cost_upTo1y', country);
    const interest = getValueForCountry(row, `interest_${selectedFixation}`, country);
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
    getValueForCountry(row, `interest_${selectedFixation}`, country);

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
    currentVolumeTotal !== null && prevVolumeTotal !== null && prevVolumeTotal > 0
      ? ((currentVolumeTotal - prevVolumeTotal) / prevVolumeTotal) * 100
      : null;
  const volumeSelectedMoMPct =
    currentSelectedVolume !== null &&
    prevSelectedVolume !== null &&
    prevSelectedVolume > 0
      ? ((currentSelectedVolume - prevSelectedVolume) / prevSelectedVolume) * 100
      : null;

  const currentVolumeUpTo1y = useMemo(
    () => getVolumeForCountry(activeRow, 'volume_upTo1y', selectedCountry),
    [activeRow, selectedCountry]
  );
  const floatingShare =
    currentVolumeTotal !== null &&
    currentVolumeTotal > 0 &&
    currentVolumeUpTo1y !== null
      ? (currentVolumeUpTo1y / currentVolumeTotal) * 100
      : null;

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

  // Cross-sectional Eurozone Benchmark Data (U2 inserted by value as aggregate, excluded from country ranking)
  const { euCrossSectionData, rankedEntries, eurozoneAverage } = useMemo(() => {
    if (!activeRow) {
      return {
        euCrossSectionData: [] as EuComparisonEntry[],
        rankedEntries: [] as EuComparisonEntry[],
        eurozoneAverage: null as number | null,
      };
    }

    const extractEntryVal = (code: string): number | null => {
      if (activeSubTab === 'rates') {
        if (selectedRateMetric === 'cost') {
          return (
            getValueForCountry(activeRow, 'cost_upTo1y', code) ??
            getValueForCountry(activeRow, `cost_${selectedFixation}`, code)
          );
        }
        if (selectedRateMetric === 'aprc') {
          return (
            getValueForCountry(activeRow, 'aprc_upTo1y', code) ??
            getValueForCountry(activeRow, `aprc_${selectedFixation}`, code)
          );
        }
        if (selectedRateMetric === '1to5y') {
          return getValueForCountry(activeRow, 'interest_1to5y', code);
        }
        if (selectedRateMetric === '5to10y') {
          return getValueForCountry(activeRow, 'interest_5to10y', code);
        }
        if (selectedRateMetric === 'over10y') {
          return getValueForCountry(activeRow, 'interest_over10y', code);
        }
        return getValueForCountry(activeRow, 'interest_upTo1y', code);
      }
      return getVolumeForCountry(activeRow, selectedVolumeMetric, code);
    };

    const countryList: EuComparisonEntry[] = COUNTRIES_LIST.filter((c) => c.code !== 'U2').map(
      (c) => ({
        code: c.code,
        name: c.name,
        value: extractEntryVal(c.code),
      })
    );

    const withValues = countryList.filter((item) => isFiniteNum(item.value));
    const withoutValues = countryList.filter((item) => !isFiniteNum(item.value));

    const sortByMode = (a: EuComparisonEntry, b: EuComparisonEntry) =>
      activeSubTab === 'rates'
        ? (a.value ?? 0) - (b.value ?? 0)
        : (b.value ?? 0) - (a.value ?? 0);

    withValues.sort(sortByMode);

    const u2Val = extractEntryVal('U2');
    const aggregateEntry: EuComparisonEntry = {
      code: 'U2',
      name: 'Еврозона (средно)',
      value: u2Val,
      isAggregate: true,
    };

    const mergedWithValues = [...withValues];
    if (isFiniteNum(u2Val)) {
      mergedWithValues.push(aggregateEntry);
      mergedWithValues.sort(sortByMode);
    }

    const mergedWithoutValues = !isFiniteNum(u2Val)
      ? [...withoutValues, aggregateEntry]
      : withoutValues;

    return {
      euCrossSectionData: [...mergedWithValues, ...mergedWithoutValues],
      rankedEntries: withValues,
      eurozoneAverage: isFiniteNum(u2Val) ? u2Val : null,
    };
  }, [
    activeRow,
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

  const euRank = useMemo<number | null>(() => {
    if (selectedCountry === 'U2' || rankedEntries.length === 0) return null;
    const index = rankedEntries.findIndex((item) => item.code === selectedCountry);
    return index >= 0 ? index + 1 : null;
  }, [rankedEntries, selectedCountry]);

  const totalCountries = rankedEntries.length;

  const rankDescription = useMemo(() => {
    if (selectedCountry === 'U2') {
      return totalCountries > 0
        ? `Агрегат за ${totalCountries} държави в еврозоната`
        : 'Няма данни';
    }
    if (euRank === null || totalCountries === 0) {
      return 'Няма данни за класация';
    }
    if (activeSubTab === 'volumes') {
      return `По месечен обем (${getShortVolumeLabel(selectedVolumeMetric)})`;
    }
    const third = Math.ceil(totalCountries / 3);
    if (euRank <= third) return 'Сред най-ниските в еврозоната';
    if (euRank <= third * 2) return 'В средния диапазон за еврозоната';
    return 'Сред най-високите в еврозоната';
  }, [selectedCountry, activeSubTab, selectedVolumeMetric, euRank, totalCountries]);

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
      candidateSteps: [
        5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 25000, 50000,
      ],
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

  // Dynamic Lead Headline & Subtitle (zero hardcoded country names; honest empty state)
  const leadHeadline =
    activeSubTab === 'rates'
      ? currentInterest !== null
        ? `Средната лихва по новите жилищни кредити е ${formatDecimal(currentInterest, 2)}%`
        : 'Няма данни за средната лихва'
      : currentSelectedVolume !== null
        ? `Месечният обем на новите жилищни кредити е ${formatDecimal(
            currentSelectedVolume,
            1
          )} млн. €`
        : 'Няма данни за кредитните обеми';

  const leadSubtitle = useMemo(() => {
    if (activeSubTab === 'rates') {
      if (currentInterest === null) {
        return `${selectedCountryName}: няма налични данни за избрания период и фиксация.`;
      }
      const rankPart =
        selectedCountry === 'U2'
          ? `Средно ниво за еврозоната (${getFixationLabel(selectedFixation)})`
          : euRank !== null && totalCountries > 0
            ? `${selectedCountryName} е на позиция № ${euRank} от ${totalCountries} в еврозоната (${getFixationLabel(
                selectedFixation
              )})`
            : `${selectedCountryName} (${getFixationLabel(selectedFixation)})`;
      const aprcPart =
        currentAprc !== null ? `ГПР ${formatDecimal(currentAprc, 2)}%` : 'ГПР —';
      const costPart =
        currentCost !== null
          ? `цена на финансиране ${formatDecimal(currentCost, 2)}%`
          : 'цена на финансиране —';
      return `${rankPart} при ${aprcPart} и ${costPart}.`;
    }
    if (currentVolumeTotal === null) {
      return `${selectedCountryName}: няма налични данни за месечния обем на новите жилищни кредити.`;
    }
    const shareText =
      floatingShare !== null ? ` (${formatDecimal(floatingShare, 1)}% дял до 1 г. фиксация)` : '';
    return `${selectedCountryName}: ${formatDecimal(
      currentVolumeTotal,
      1
    )} млн. € общ месечен обем по нови жилищни кредити${shareText}.`;
  }, [
    activeSubTab,
    currentInterest,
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

  // Narrative analysis wired to active filter (type + fixation / volume mode) and eurozone position
  const analysisParagraphs = useMemo(
    () =>
      generateDynamicAnalysis(countryData, 'mortgages', {
        activeDate,
        focusArea: selectedCountryName,
        countryCode: selectedCountry,
        mortgageSubTab: activeSubTab,
        fixation: selectedFixation,
        rateTypeLabel: selectedFixation === 'upTo1y' ? 'плаваща' : 'фиксирана',
        fixationLabel: getFixationLabel(selectedFixation),
        volumeMetric: selectedVolumeMetric,
        volumeLabel: getSelectedVolumeLabel(selectedVolumeMetric),
        rank: euRank,
        totalCountries,
        eurozoneAverage,
      }),
    [
      countryData,
      activeDate,
      selectedCountryName,
      selectedCountry,
      activeSubTab,
      selectedFixation,
      selectedVolumeMetric,
      euRank,
      totalCountries,
      eurozoneAverage,
    ]
  );

  const hasRateChartData = useMemo(
    () =>
      chartData.some(
        (r) =>
          (showInterest && isFiniteNum(r.chartInterest)) ||
          (showCost && isFiniteNum(r.chartCost)) ||
          (showAprc && isFiniteNum(r.chartAprc))
      ),
    [chartData, showInterest, showCost, showAprc]
  );

  const hasVolumeChartData = useMemo(
    () => chartData.some((r) => isFiniteNum(r.chartVolume)),
    [chartData]
  );

  const hasComparisonData = useMemo(
    () => euCrossSectionData.some((e) => isFiniteNum(e.value)),
    [euCrossSectionData]
  );

  // Eurozone rank segments (N = totalCountries)
  const rankBarSegments = useMemo(() => {
    if (selectedCountry === 'U2') {
      return <DeltaText staticText="Среден агрегат" />;
    }
    if (euRank === null || totalCountries <= 0) {
      return <DeltaText staticText="Няма данни" />;
    }
    return (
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
    );
  }, [totalCountries, euRank]);

  const sourceDatePart = activeDate ? ` · към ${formatDateDdMmYyyy(activeDate)}` : '';
  const sourceCaptionText =
    selectedCountry === 'BG'
      ? `Източник: ECB Data Portal и БНБ${sourceDatePart}`
      : `Източник: ECB Data Portal${sourceDatePart}`;

  const chartCaptionLeft =
    activeSubTab === 'rates'
      ? `${selectedCountryName} · ${
          selectedFixation === 'upTo1y' ? 'плаваща лихва' : 'фиксирана лихва'
        } · фиксация ${getFixationLabel(selectedFixation)}`
      : `${selectedCountryName} · ${getSelectedVolumeLabel(selectedVolumeMetric)}`;

  const lateStartNotes = useMemo<string[]>(() => {
    if (chartViewMode !== 'trend' || displayData.length === 0 || chartData.length === 0) {
      return [];
    }
    const periodStartDate =
      timeframe === 'all' ? displayData[0]?.date || '' : chartData[0]?.date || '';
    if (!periodStartDate) return [];
    const periodStartYm = periodStartDate.slice(0, 7);

    const findFirstDate = (extractor: (row: any) => number | null): string | null => {
      for (const row of displayData) {
        if (isFiniteNum(extractor(row))) {
          return row.date;
        }
      }
      return null;
    };

    const notes: string[] = [];
    const formatNoteDate = (d: string) => formatMonthYearBg(d).toLowerCase();

    if (activeSubTab === 'rates') {
      if (showInterest) {
        const d = findFirstDate((r) => extractInterest(r, selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: Средна лихва от ${formatNoteDate(d)}.`);
        }
      }
      if (showCost) {
        const d = findFirstDate((r) => extractCost(r, selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(
            `Данни за ${selectedCountryName}: Цена на финансиране от ${formatNoteDate(d)}.`
          );
        }
      }
      if (showAprc) {
        const d = findFirstDate((r) => extractAprc(r, selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: ГПР от ${formatNoteDate(d)}.`);
        }
      }
    } else if (hasVolumeChartData) {
      const d = findFirstDate((r) =>
        getVolumeForCountry(r, selectedVolumeMetric, selectedCountry)
      );
      if (d && d.slice(0, 7) > periodStartYm) {
        notes.push(
          `Данни за ${selectedCountryName}: ${getShortVolumeLabel(
            selectedVolumeMetric
          )} от ${formatNoteDate(d)}.`
        );
      }
    }

    return notes;
  }, [
    chartViewMode,
    displayData,
    chartData,
    timeframe,
    activeSubTab,
    showInterest,
    showCost,
    showAprc,
    hasVolumeChartData,
    selectedCountry,
    selectedCountryName,
    selectedFixation,
    selectedVolumeMetric,
  ]);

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
        kicker={`ИПОТЕЧЕН ПАЗАР · ${selectedCountryName.toUpperCase()}${
          activeDate ? ` · ${formatMonthYearBg(activeDate, { uppercase: true })}` : ''
        }`}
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
              delta={
                currentCost !== null ? (
                  <DeltaText diff={diffCost} decimals={2} suffix=" за месец" />
                ) : (
                  <DeltaText staticText="Няма данни" />
                )
              }
              description="Общ претеглен лихвен процент по нови ипотеки"
            />
            <FigureCell
              label="Средна лихва, нов бизнес"
              swatchColor={EDITORIAL_CHART_COLORS.series1}
              swatchHeight={4}
              value={currentInterest !== null ? formatDecimal(currentInterest, 2) : '—'}
              unit={currentInterest !== null ? '%' : undefined}
              delta={
                currentInterest !== null ? (
                  <DeltaText diff={diffInterest} decimals={2} suffix=" за месец" />
                ) : (
                  <DeltaText staticText="Няма данни" />
                )
              }
              description={`Фиксация: ${getFixationLabel(selectedFixation)}`}
            />
            <FigureCell
              label="ГПР (пълна цена)"
              swatchColor={EDITORIAL_CHART_COLORS.series2}
              value={currentAprc !== null ? formatDecimal(currentAprc, 2) : '—'}
              unit={currentAprc !== null ? '%' : undefined}
              delta={
                currentAprc !== null ? (
                  <DeltaText diff={diffAprc} decimals={2} suffix=" за месец" />
                ) : (
                  <DeltaText staticText="Няма данни" />
                )
              }
              description="Включва лихви, такси, комисиони и застраховки"
            />
            <FigureCell
              label="Позиция в еврозоната"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={euRank !== null ? `№ ${euRank}` : '—'}
              unit={euRank !== null ? ` от ${totalCountries}` : undefined}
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
              value={currentVolumeTotal !== null ? formatDecimal(currentVolumeTotal, 1) : '—'}
              unit={currentVolumeTotal !== null ? ' млн. €' : undefined}
              delta={
                <DeltaText
                  staticText={
                    currentVolumeTotal === null
                      ? 'Няма данни'
                      : volumeTotalMoMPct !== null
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
              value={
                currentSelectedVolume !== null ? formatDecimal(currentSelectedVolume, 1) : '—'
              }
              unit={currentSelectedVolume !== null ? ' млн. €' : undefined}
              delta={
                <DeltaText
                  staticText={
                    currentSelectedVolume === null
                      ? 'Няма данни'
                      : volumeSelectedMoMPct !== null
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
              value={floatingShare !== null ? formatDecimal(floatingShare, 1) : '—'}
              unit={floatingShare !== null ? '%' : undefined}
              delta={
                <DeltaText
                  staticText={
                    floatingShare !== null && currentVolumeUpTo1y !== null
                      ? `${formatDecimal(currentVolumeUpTo1y, 1)} млн. € плаваща`
                      : 'Няма данни'
                  }
                />
              }
              description="Относителен дял на плаващата лихва в новия бизнес"
            />
            <FigureCell
              label="Позиция в еврозоната"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={euRank !== null ? `№ ${euRank}` : '—'}
              unit={euRank !== null ? ` от ${totalCountries}` : undefined}
              delta={rankBarSegments}
              description={rankDescription}
            />
          </>
        )}
      </FigureRow>

      {/* 4. Chart Panel (Trend vs Eurozone Comparison) */}
      <ChartPanel
        ariaLabel={
          chartViewMode === 'trend'
            ? 'Историческа графика'
            : 'Сравнение между държавите в еврозоната'
        }
        title={
          chartViewMode === 'trend'
            ? activeSubTab === 'rates'
              ? 'Исторически тренд'
              : 'Кредитни обеми във времето'
            : 'Сравнение в еврозоната'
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
              ariaLabel="Показател за сравнение в еврозоната"
              options={EU_METRIC_OPTIONS}
              selectedId={activeEuMetricId}
              onSelect={handleEuMetricSelect}
            />
          ) : undefined
        }
        captionLeft={
          lateStartNotes.length > 0 ? (
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span>{chartCaptionLeft}</span>
              {lateStartNotes.map((note, idx) => (
                <span key={idx}>{note}</span>
              ))}
            </span>
          ) : (
            chartCaptionLeft
          )
        }
        sourceRight={sourceCaptionText}
      >
        {chartViewMode === 'eu_comparison' ? (
          hasComparisonData ? (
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
              ariaLabel="Сравнение между държавите в еврозоната"
              otherLegendLabel="Останали държави в еврозоната"
              aggregateLegendLabel="Еврозона (средно)"
            />
          ) : (
            <div
              style={{
                minHeight: '280px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '32px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--le-ink)' }}>
                {activeSubTab === 'volumes'
                  ? 'Няма данни за кредитните обеми за сравнение'
                  : 'Няма данни за сравнение'}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', maxWidth: '460px' }}>
                В текущо заредените данни липсват налични наблюдения за избрания показател и месец.
              </div>
            </div>
          )
        ) : activeSubTab === 'rates' ? (
          hasRateChartData ? (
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
                    connectNulls={false}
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
                    connectNulls={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}

                {comparedCountry && comparedCountryName && (
                  <Line
                    type="linear"
                    dataKey="chartCompare"
                    name={comparedCountry === 'U2' ? 'Еврозона (средно)' : comparedCountryName}
                    stroke={EDITORIAL_CHART_COLORS.series3}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    strokeDasharray="5 4"
                    dot={false}
                    connectNulls={false}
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
                    connectNulls={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            )}
          </EditorialChartBox>
          ) : (
            <div
              style={{
                minHeight: '360px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '32px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--le-ink)' }}>
                {`Няма данни за лихвените проценти за ${selectedCountryName}`}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', maxWidth: '460px' }}>
                В текущо заредените данни липсват серии за избрания период и фиксация.
              </div>
            </div>
          )
        ) : hasVolumeChartData ? (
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
                  tickFormatter={(v) =>
                    Math.abs(v) >= 1000
                      ? Math.round(v).toLocaleString('bg-BG').replace(/\u00a0/g, ' ')
                      : formatDecimal(v, 0)
                  }
                  tick={EDITORIAL_AXIS_TICK_STYLE}
                  axisLine={false}
                  tickLine={false}
                  width={68}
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
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  </>
                )}

                {comparedCountry && comparedCountryName && (
                  <Line
                    type="linear"
                    dataKey="chartCompare"
                    name={comparedCountry === 'U2' ? 'Еврозона (средно)' : comparedCountryName}
                    stroke={EDITORIAL_CHART_COLORS.series3}
                    strokeWidth={EDITORIAL_STROKE.secondary}
                    strokeDasharray="5 4"
                    dot={false}
                    connectNulls={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            )}
          </EditorialChartBox>
        ) : (
          <div
            style={{
              minHeight: '360px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '32px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--le-ink)' }}>
              {`Няма данни за кредитните обеми за ${selectedCountryName}`}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', maxWidth: '460px' }}>
              В текущо заредените данни липсват серии за обемите по нови жилищни кредити.
            </div>
          </div>
        )}
      </ChartPanel>

      {/* 5. Two-Column Editorial Narrative + Ключови разлики */}
      {(analysisParagraphs.length > 0 ||
        (activeSubTab === 'rates' && keyDifferenceItems.length > 0)) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '48px',
            alignItems: 'flex-start',
          }}
        >
          {analysisParagraphs.length > 0 && (
            <div style={{ flex: '999 1 560px', minWidth: 0 }}>
              <AnalysisBlock paragraphs={analysisParagraphs} />
            </div>
          )}

          {activeSubTab === 'rates' && (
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
          )}
        </div>
      )}
    </div>
  );
}
