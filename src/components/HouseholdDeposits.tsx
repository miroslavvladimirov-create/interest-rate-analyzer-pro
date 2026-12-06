import { useState, useEffect, useMemo } from 'react';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { generateDynamicAnalysis } from '../utils/mathAnalysis';
import {
  formatDecimal,
  formatSignedDecimal,
  formatMonthYearBg,
  formatDateDdMmYyyy,
  MINUS_SIGN,
} from '../utils/formatDisplay';
import { COUNTRIES_LIST } from './MortgageRates';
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

// Fallback demo history used strictly when Firestore/cache has no deposit data (rates only)
const mockDepositHistory = [
  {
    date: '2024-01-15',
    composite_U2: 2.05, composite_BG: 0.95, composite_DE: 2.10, composite_FR: 2.20,
    upTo1y_U2: 2.75, upTo1y_BG: 0.88, upTo1y_DE: 2.85, upTo1y_FR: 3.05,
    over1y_U2: 2.60, over1y_BG: 1.05, over1y_DE: 2.50, over1y_FR: 2.65,
    over2y_U2: 2.45, over2y_BG: 1.15, over2y_DE: 2.30, over2y_FR: 2.55,
  },
  {
    date: '2024-03-15',
    composite_U2: 2.08, composite_BG: 0.98, composite_DE: 2.12, composite_FR: 2.22,
    upTo1y_U2: 2.78, upTo1y_BG: 0.92, upTo1y_DE: 2.88, upTo1y_FR: 3.08,
    over1y_U2: 2.62, over1y_BG: 1.10, over1y_DE: 2.52, over1y_FR: 2.68,
    over2y_U2: 2.48, over2y_BG: 1.20, over2y_DE: 2.32, over2y_FR: 2.58,
  },
  {
    date: '2024-06-15',
    composite_U2: 2.12, composite_BG: 1.05, composite_DE: 2.15, composite_FR: 2.25,
    upTo1y_U2: 2.82, upTo1y_BG: 1.02, upTo1y_DE: 2.92, upTo1y_FR: 3.12,
    over1y_U2: 2.65, over1y_BG: 1.15, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.25, over2y_DE: 2.35, over2y_FR: 2.60,
  },
  {
    date: '2024-09-15',
    composite_U2: 2.15, composite_BG: 1.12, composite_DE: 2.18, composite_FR: 2.28,
    upTo1y_U2: 2.85, upTo1y_BG: 1.08, upTo1y_DE: 2.95, upTo1y_FR: 3.15,
    over1y_U2: 2.68, over1y_BG: 1.22, over1y_DE: 2.58, over1y_FR: 2.72,
    over2y_U2: 2.52, over2y_BG: 1.30, over2y_DE: 2.38, over2y_FR: 2.62,
  },
  {
    date: '2024-12-15',
    composite_U2: 2.18, composite_BG: 1.18, composite_DE: 2.20, composite_FR: 2.30,
    upTo1y_U2: 2.88, upTo1y_BG: 1.14, upTo1y_DE: 2.98, upTo1y_FR: 3.18,
    over1y_U2: 2.70, over1y_BG: 1.28, over1y_DE: 2.60, over1y_FR: 2.75,
    over2y_U2: 2.55, over2y_BG: 1.35, over2y_DE: 2.40, over2y_FR: 2.65,
  },
  {
    date: '2025-02-15',
    composite_U2: 2.16, composite_BG: 1.22, composite_DE: 2.15, composite_FR: 2.28,
    upTo1y_U2: 2.86, upTo1y_BG: 1.18, upTo1y_DE: 2.94, upTo1y_FR: 3.14,
    over1y_U2: 2.68, over1y_BG: 1.32, over1y_DE: 2.58, over1y_FR: 2.72,
    over2y_U2: 2.52, over2y_BG: 1.40, over2y_DE: 2.38, over2y_FR: 2.62,
  },
  {
    date: '2025-04-15',
    composite_U2: 2.12, composite_BG: 1.25, composite_DE: 2.10, composite_FR: 2.24,
    upTo1y_U2: 2.82, upTo1y_BG: 1.20, upTo1y_DE: 2.90, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.35, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.45, over2y_DE: 2.35, over2y_FR: 2.60,
  },
  {
    date: '2025-06-15',
    composite_U2: 2.10, composite_BG: 1.28, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.80, upTo1y_BG: 1.22, upTo1y_DE: 2.90, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.38, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.50, over2y_DE: 2.35, over2y_FR: 2.60,
  },
  {
    date: '2025-09-15',
    composite_U2: 2.25, composite_BG: 1.32, composite_DE: 2.15, composite_FR: 2.35,
    upTo1y_U2: 2.95, upTo1y_BG: 1.26, upTo1y_DE: 3.05, upTo1y_FR: 3.20,
    over1y_U2: 2.75, over1y_BG: 1.42, over1y_DE: 2.65, over1y_FR: 2.85,
    over2y_U2: 2.60, over2y_BG: 1.52, over2y_DE: 2.45, over2y_FR: 2.70,
  },
  {
    date: '2025-12-15',
    composite_U2: 2.30, composite_BG: 1.35, composite_DE: 2.20, composite_FR: 2.40,
    upTo1y_U2: 3.00, upTo1y_BG: 1.28, upTo1y_DE: 3.10, upTo1y_FR: 3.25,
    over1y_U2: 2.80, over1y_BG: 1.46, over1y_DE: 2.70, over1y_FR: 2.90,
    over2y_U2: 2.65, over2y_BG: 1.55, over2y_DE: 2.50, over2y_FR: 2.75,
  },
  {
    date: '2026-06-17',
    composite_U2: 2.15, composite_BG: 1.40, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.85, upTo1y_BG: 1.32, upTo1y_DE: 2.85, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.50, over1y_DE: 2.55, over1y_FR: 2.75,
    over2y_U2: 2.50, over2y_BG: 1.60, over2y_DE: 2.35, over2y_FR: 2.60,
  },
];

type DepositMaturityKey = 'upTo1y' | 'over1y' | 'over2y';
type DepositCategoryKey = 'term' | 'overnight' | 'savings' | 'composite';

const DATA_MODE_OPTIONS: PeriodPillOption[] = [
  { id: 'rates', label: 'Лихвени проценти' },
  { id: 'volumes', label: 'Обеми' },
];

const PERIOD_OPTIONS: PeriodPillOption[] = [
  { id: '1y', label: '1 г.' },
  { id: '3y', label: '3 г.' },
  { id: 'all', label: 'Всички' },
];

const CATEGORY_OPTIONS: EditorialSegmentOption[] = [
  { id: 'term', label: 'Срочни' },
  { id: 'overnight', label: 'Овърнайт' },
  { id: 'savings', label: 'Спестовни' },
  { id: 'composite', label: 'Общо' },
];

const MATURITY_OPTIONS: EditorialSegmentOption[] = [
  { id: 'upTo1y', label: 'до 1 г.' },
  { id: 'over1y', label: '1–2 г.' },
  { id: 'over2y', label: 'над 2 г.' },
];

const CHART_VIEW_OPTIONS: EditorialSegmentOption[] = [
  { id: 'trend', label: 'Исторически тренд' },
  { id: 'eu_comparison', label: 'Сравнение в еврозоната' },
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

function formatGroupedDecimal(
  value: number | null | undefined,
  decimals: number = 1
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const fixed = Math.abs(rounded).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const formattedAbs = decimals > 0 && decPart !== undefined ? `${groupedInt},${decPart}` : groupedInt;
  return rounded < 0 ? `${MINUS_SIGN}${formattedAbs}` : formattedAbs;
}

function formatCompactStockParts(valueMln: number | null | undefined): {
  value: string;
  unit?: string;
} {
  if (valueMln === null || valueMln === undefined || !Number.isFinite(valueMln)) {
    return { value: '—' };
  }
  if (Math.abs(valueMln) >= 1000) {
    return {
      value: formatGroupedDecimal(valueMln / 1000, 1),
      unit: ' млрд. €',
    };
  }
  return {
    value: formatGroupedDecimal(valueMln, 1),
    unit: ' млн. €',
  };
}

function formatSignedStockAbs(diffMln: number | null): {
  text: string;
  direction: 'up' | 'down' | 'flat';
} | null {
  if (diffMln === null || !Number.isFinite(diffMln)) return null;
  const useBillions = Math.abs(diffMln) >= 100;
  const scaled = useBillions ? diffMln / 1000 : diffMln;
  const unit = useBillions ? ' млрд. €' : ' млн. €';
  const rounded = Math.round(scaled * 10) / 10;
  if (rounded === 0) {
    return { text: `0,0${unit}`, direction: 'flat' };
  }
  const absFormatted = formatGroupedDecimal(Math.abs(rounded), 1);
  if (rounded > 0) {
    return { text: `+${absFormatted}${unit}`, direction: 'up' };
  }
  return { text: `${MINUS_SIGN}${absFormatted}${unit}`, direction: 'down' };
}

function getShortMaturityLabel(mat: DepositMaturityKey): string {
  switch (mat) {
    case 'upTo1y':
      return 'до 1 г.';
    case 'over1y':
      return '1–2 г.';
    case 'over2y':
      return 'над 2 г.';
    default:
      return 'до 1 г.';
  }
}

function getVolumeMetricKeyForCategory(cat: DepositCategoryKey): string {
  switch (cat) {
    case 'term':
      return 'volume_term_total';
    case 'overnight':
      return 'volume_overnight';
    case 'savings':
      return 'volume_savings';
    default:
      return 'volume_total';
  }
}

function getVolumeSegmentMeta(volMetric: string) {
  switch (volMetric) {
    case 'volume_term_total':
      return {
        cellLabel: 'Срочни депозити към края на месеца',
        headlineSubject: 'Срочните депозити на домакинствата',
        shortLabel: 'срочни депозити',
      };
    case 'volume_overnight':
      return {
        cellLabel: 'Овърнайт депозити към края на месеца',
        headlineSubject: 'Овърнайт депозитите на домакинствата',
        shortLabel: 'овърнайт депозити',
      };
    case 'volume_savings':
      return {
        cellLabel: 'Спестовни депозити към края на месеца',
        headlineSubject: 'Спестовните депозити на домакинствата',
        shortLabel: 'спестовни депозити',
      };
    default:
      return {
        cellLabel: 'Депозити към края на месеца',
        headlineSubject: 'Депозитите на домакинствата',
        shortLabel: 'депозити към края на месеца',
      };
  }
}

export default function HouseholdDeposits({
  ratesData,
  setRatesData,
  onAskAi,
}: {
  ratesData: any[];
  setRatesData?: React.Dispatch<React.SetStateAction<any[]>>;
  onAskAi?: (query: string) => void;
}) {
  void onAskAi;

  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);
  const [, setLoading] = useState<boolean>(false);

  // Sub-tabs: Rates vs Volumes
  const [activeSubTab, setActiveSubTab] = useState<'rates' | 'volumes'>('rates');

  // Chart view: Trend vs EU Comparison
  const [chartViewMode, setChartViewMode] = useState<'trend' | 'eu_comparison'>('trend');

  // Deposit category & maturity filters
  const [selectedCategory, setSelectedCategory] = useState<DepositCategoryKey>('term');
  const [selectedMaturity, setSelectedMaturity] = useState<DepositMaturityKey>('upTo1y');

  // Country, comparison country, and active date
  const [selectedCountry, setSelectedCountry] = useState<string>('BG');
  const [comparedCountry, setComparedCountry] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Historical table collapse state (collapsed by default)
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);

  // Legend toggles & period
  const [showComposite, setShowComposite] = useState<boolean>(true);
  const [showUpTo1y, setShowUpTo1y] = useState<boolean>(true);
  const [showOver1y, setShowOver1y] = useState<boolean>(true);
  const [showOver2y, setShowOver2y] = useState<boolean>(true);
  const [showOvernight, setShowOvernight] = useState<boolean>(true);
  const [showSavings, setShowSavings] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // '1y', '3y', 'all'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('deposit_rates_data');
    if (localDataStr && setRatesData) {
      try {
        const localData = JSON.parse(localDataStr);
        if (Array.isArray(localData) && localData.length > 0) {
          setRatesData(localData);
          setUsingMock(false);
          setLoading(false);
          return;
        }
      } catch (e) {
        console.error('Error parsing local deposit rates data:', e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  // Active volume metric follows selected deposit category in Volumes mode
  const selectedVolumeMetric = useMemo(
    () => getVolumeMetricKeyForCategory(selectedCategory),
    [selectedCategory]
  );

  // Active rate field base follows selectedCategory + selectedMaturity in Rates mode
  const activeRateFieldBase = useMemo(() => {
    if (selectedCategory === 'overnight') return 'overnight';
    if (selectedCategory === 'savings') return 'savings';
    if (selectedCategory === 'composite') return 'composite';
    return selectedMaturity;
  }, [selectedCategory, selectedMaturity]);

  // Real Firestore/cache pool (volumes NEVER use mockDepositHistory)
  const rawRatesDisplayData =
    ratesData && ratesData.length > 0 ? ratesData : mockDepositHistory;
  const rawVolumeDisplayData = ratesData && ratesData.length > 0 ? ratesData : [];

  const ratesDisplayData = useMemo(() => {
    return rawRatesDisplayData
      .filter((item) => item && item.date && Number.isFinite(dateToUtcMs(String(item.date))))
      .map((item) => ({
        ...item,
        date: normalizeIsoDateStr(String(item.date)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [rawRatesDisplayData]);

  const volumeDisplayData = useMemo(() => {
    return rawVolumeDisplayData
      .filter((item) => item && item.date && Number.isFinite(dateToUtcMs(String(item.date))))
      .map((item) => ({
        ...item,
        date: normalizeIsoDateStr(String(item.date)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [rawVolumeDisplayData]);

  const displayData = activeSubTab === 'rates' ? ratesDisplayData : volumeDisplayData;

  const selectedCountryName = useMemo(() => {
    return COUNTRIES_LIST.find((c) => c.code === selectedCountry)?.name || selectedCountry;
  }, [selectedCountry]);

  const comparedCountryName = useMemo(() => {
    if (!comparedCountry) return null;
    return COUNTRIES_LIST.find((c) => c.code === comparedCountry)?.name || comparedCountry;
  }, [comparedCountry]);

  // Strictly per-country extraction (zero cross-country substitution)
  const getValueForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  const getVolumeForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  const rowHasCountryData = (row: any, country: string) => {
    if (!row) return false;
    if (activeSubTab === 'rates') {
      const comp = getValueForCountry(row, 'composite', country);
      const u1 = getValueForCountry(row, 'upTo1y', country);
      const o1 = getValueForCountry(row, 'over1y', country);
      const o2 = getValueForCountry(row, 'over2y', country);
      const ovn = getValueForCountry(row, 'overnight', country);
      const sav = getValueForCountry(row, 'savings', country);
      return (
        isFiniteNum(comp) ||
        isFiniteNum(u1) ||
        isFiniteNum(o1) ||
        isFiniteNum(o2) ||
        isFiniteNum(ovn) ||
        isFiniteNum(sav)
      );
    }
    const volTotal = getVolumeForCountry(row, 'volume_total', country);
    const volTerm = getVolumeForCountry(row, 'volume_term_total', country);
    const volOvn = getVolumeForCountry(row, 'volume_overnight', country);
    const volSav = getVolumeForCountry(row, 'volume_savings', country);
    const volU1 = getVolumeForCountry(row, 'volume_upTo1y', country);
    return (
      isFiniteNum(volTotal) ||
      isFiniteNum(volTerm) ||
      isFiniteNum(volOvn) ||
      isFiniteNum(volSav) ||
      isFiniteNum(volU1)
    );
  };

  // Dynamic series trimmed to start from first valid date for selected country (chronological ascending)
  const countryData = useMemo(() => {
    if (displayData.length === 0) return [];
    const firstValidIdx = displayData.findIndex((r) => rowHasCountryData(r, selectedCountry));
    if (firstValidIdx !== -1) {
      return displayData.slice(firstValidIdx);
    }
    return [];
  }, [displayData, selectedCountry, activeSubTab]);

  // Chronological unique dates (oldest -> newest) for EditorialDateStepper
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

  // Exact calendar 12 months earlier row (null if missing)
  const prevYearRow = useMemo(() => {
    if (!activeRow || !activeRow.date) return null;
    const parts = String(activeRow.date).split('-');
    if (parts.length < 2) return null;
    const targetYm = `${Number(parts[0]) - 1}-${parts[1]}`;
    return (
      countryData.find(
        (d: any) => typeof d?.date === 'string' && d.date.slice(0, 7) === targetYm
      ) || null
    );
  }, [countryData, activeRow]);

  // KPI Calculations — Rates
  const currentComposite = useMemo(
    () => getValueForCountry(activeRow, 'composite', selectedCountry),
    [activeRow, selectedCountry]
  );
  const prevComposite = useMemo(
    () => getValueForCountry(prevRow, 'composite', selectedCountry),
    [prevRow, selectedCountry]
  );
  const diffComposite =
    currentComposite !== null && prevComposite !== null
      ? currentComposite - prevComposite
      : null;

  const currentUpTo1y = useMemo(
    () => getValueForCountry(activeRow, 'upTo1y', selectedCountry),
    [activeRow, selectedCountry]
  );
  const prevUpTo1y = useMemo(
    () => getValueForCountry(prevRow, 'upTo1y', selectedCountry),
    [prevRow, selectedCountry]
  );

  const currentActiveRate = useMemo(
    () => getValueForCountry(activeRow, activeRateFieldBase, selectedCountry),
    [activeRow, activeRateFieldBase, selectedCountry]
  );
  const prevActiveRate = useMemo(
    () => getValueForCountry(prevRow, activeRateFieldBase, selectedCountry),
    [prevRow, activeRateFieldBase, selectedCountry]
  );

  // Cell 2 in Rates mode: active segment (when category='composite', show до 1 г. so it doesn't duplicate Cell 1)
  const segmentCellRate = selectedCategory === 'composite' ? currentUpTo1y : currentActiveRate;
  const segmentCellPrevRate = selectedCategory === 'composite' ? prevUpTo1y : prevActiveRate;
  const segmentCellDiff =
    segmentCellRate !== null && segmentCellPrevRate !== null
      ? segmentCellRate - segmentCellPrevRate
      : null;

  const currentU2Rate = useMemo(
    () => getValueForCountry(activeRow, activeRateFieldBase, 'U2'),
    [activeRow, activeRateFieldBase]
  );

  const spreadVsEuroArea =
    currentActiveRate !== null && currentU2Rate !== null
      ? currentActiveRate - currentU2Rate
      : null;

  // KPI Calculations — Volumes (BSI stocks at end of month)
  const currentVolumeTotal = useMemo(
    () => getVolumeForCountry(activeRow, selectedVolumeMetric, selectedCountry),
    [activeRow, selectedVolumeMetric, selectedCountry]
  );
  const prevVolumeTotal = useMemo(
    () => getVolumeForCountry(prevRow, selectedVolumeMetric, selectedCountry),
    [prevRow, selectedVolumeMetric, selectedCountry]
  );
  const prevYearVolumeTotal = useMemo(
    () => getVolumeForCountry(prevYearRow, selectedVolumeMetric, selectedCountry),
    [prevYearRow, selectedVolumeMetric, selectedCountry]
  );

  const volumeMoM =
    currentVolumeTotal !== null && prevVolumeTotal !== null && prevVolumeTotal > 0
      ? ((currentVolumeTotal - prevVolumeTotal) / prevVolumeTotal) * 100
      : null;
  const calculatedStockYoY =
    currentVolumeTotal !== null && prevYearVolumeTotal !== null && prevYearVolumeTotal > 0
      ? ((currentVolumeTotal - prevYearVolumeTotal) / prevYearVolumeTotal) * 100
      : null;
  const currentDirectGrowthYoY =
    selectedVolumeMetric === 'volume_total'
      ? getValueForCountry(activeRow, 'growth', selectedCountry)
      : null;
  const volumeYoY =
    currentDirectGrowthYoY !== null ? currentDirectGrowthYoY : calculatedStockYoY;
  const volumeMoMAbsFmt = formatSignedStockAbs(
    currentVolumeTotal !== null && prevVolumeTotal !== null
      ? currentVolumeTotal - prevVolumeTotal
      : null
  );
  const volumeYoYAbsFmt = formatSignedStockAbs(
    currentVolumeTotal !== null && prevYearVolumeTotal !== null
      ? currentVolumeTotal - prevYearVolumeTotal
      : null
  );

  const currentBaseStock = useMemo(
    () => getVolumeForCountry(activeRow, 'volume_total', selectedCountry),
    [activeRow, selectedCountry]
  );
  const currentTermStockTotal = useMemo(
    () => getVolumeForCountry(activeRow, 'volume_term_total', selectedCountry),
    [activeRow, selectedCountry]
  );
  const termShare =
    currentBaseStock !== null && currentBaseStock > 0 && currentTermStockTotal !== null
      ? (currentTermStockTotal / currentBaseStock) * 100
      : null;

  // Filtered time range
  const filteredData = useMemo(() => {
    if (countryData.length === 0) return [];
    if (timeframe === 'all') return countryData;

    const latestItem = countryData[countryData.length - 1];
    const latestDate = latestItem?.date ? new Date(latestItem.date) : new Date();
    let cutoffYear = latestDate.getFullYear();
    const cutoffMonth = String(latestDate.getMonth() + 1).padStart(2, '0');
    const cutoffDay = String(latestDate.getDate() || 1).padStart(2, '0');

    if (timeframe === '1y') cutoffYear -= 1;
    else if (timeframe === '3y') cutoffYear -= 3;

    const cutoffDateStr = `${cutoffYear}-${cutoffMonth}-${cutoffDay}`;
    return countryData.filter((item) => item.date >= cutoffDateStr);
  }, [countryData, timeframe]);

  // Cross-sectional Eurozone comparison data (excluding U2 from country rank 1..21)
  const { euCrossSectionData, rankedEntries, volumeComparisonInBillions } = useMemo(() => {
    if (!activeRow) {
      return {
        euCrossSectionData: [] as EuComparisonEntry[],
        rankedEntries: [] as EuComparisonEntry[],
        volumeComparisonInBillions: true,
      };
    }

    const extractVal = (code: string) =>
      activeSubTab === 'rates'
        ? getValueForCountry(activeRow, activeRateFieldBase, code)
        : getVolumeForCountry(activeRow, selectedVolumeMetric, code);

    const countryList: EuComparisonEntry[] = COUNTRIES_LIST.filter((c) => c.code !== 'U2').map(
      (c) => ({
        code: c.code,
        name: c.name,
        value: extractVal(c.code),
      })
    );

    const withValues = countryList.filter((item) => isFiniteNum(item.value));
    const withoutValues = countryList.filter((item) => !isFiniteNum(item.value));

    const sortByMode = (a: EuComparisonEntry, b: EuComparisonEntry) =>
      activeSubTab === 'rates'
        ? (a.value ?? 0) - (b.value ?? 0)
        : (b.value ?? 0) - (a.value ?? 0);

    withValues.sort(sortByMode);

    const u2Val = extractVal('U2');
    const aggregateEntry: EuComparisonEntry = {
      code: 'U2',
      name: activeSubTab === 'rates' ? 'Еврозона (средно)' : 'Еврозона (общо)',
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

    const combined = [...mergedWithValues, ...mergedWithoutValues];
    const maxAbs = combined.reduce(
      (acc, item) => (isFiniteNum(item.value) ? Math.max(acc, Math.abs(item.value)) : acc),
      0
    );
    const useBillions = activeSubTab === 'volumes' && maxAbs >= 1000;

    const scaledCombined = useBillions
      ? combined.map((item) => ({
          ...item,
          value: isFiniteNum(item.value) ? item.value / 1000 : item.value,
        }))
      : combined;

    return {
      euCrossSectionData: scaledCombined,
      rankedEntries: withValues,
      volumeComparisonInBillions: useBillions,
    };
  }, [activeRow, activeSubTab, activeRateFieldBase, selectedVolumeMetric]);

  const countriesWithCurrentValues = useMemo<EditorialCountryItem[]>(() => {
    return COUNTRIES_LIST.map((c) => {
      const val = activeRow
        ? activeSubTab === 'rates'
          ? getValueForCountry(activeRow, activeRateFieldBase, c.code)
          : getVolumeForCountry(activeRow, selectedVolumeMetric, c.code)
        : null;
      return {
        code: c.code,
        name: c.name,
        value: val,
        formattedValue:
          val !== null
            ? activeSubTab === 'rates'
              ? `${formatDecimal(val, 2)}%`
              : `${formatGroupedDecimal(val, 0)} млн. €`
            : '—',
      };
    });
  }, [activeRow, activeSubTab, activeRateFieldBase, selectedVolumeMetric]);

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
      return 'Подредба по салдо (1 = най-висок обем)';
    }
    const third = Math.ceil(totalCountries / 3);
    if (euRank <= third) return 'Сред най-ниските в еврозоната';
    if (euRank <= third * 2) return 'Около средното в еврозоната';
    return 'Сред най-високите в еврозоната';
  }, [selectedCountry, activeSubTab, euRank, totalCountries]);

  // Scale volumes cleanly (млрд. € when max >= 1000 млн. € so ticks stay compact)
  const { chartData, volAxisInBillions } = useMemo(() => {
    let maxAbsVol = 0;
    const raw = filteredData.map((row) => {
      const ts = dateToUtcMs(row.date);
      const composite = getValueForCountry(row, 'composite', selectedCountry);
      const upTo1y = getValueForCountry(row, 'upTo1y', selectedCountry);
      const over1y = getValueForCountry(row, 'over1y', selectedCountry);
      const over2y = getValueForCountry(row, 'over2y', selectedCountry);
      const overnight = getValueForCountry(row, 'overnight', selectedCountry);
      const savings = getValueForCountry(row, 'savings', selectedCountry);
      const volume = getVolumeForCountry(row, selectedVolumeMetric, selectedCountry);
      const compareVal = comparedCountry
        ? activeSubTab === 'rates'
          ? getValueForCountry(row, activeRateFieldBase, comparedCountry)
          : getVolumeForCountry(row, selectedVolumeMetric, comparedCountry)
        : null;

      if (activeSubTab === 'volumes') {
        if (isFiniteNum(volume)) maxAbsVol = Math.max(maxAbsVol, Math.abs(volume));
        if (isFiniteNum(compareVal)) maxAbsVol = Math.max(maxAbsVol, Math.abs(compareVal));
      }

      return {
        ...row,
        ts,
        chartComposite: composite,
        chartUpTo1y: upTo1y,
        chartOver1y: over1y,
        chartOver2y: over2y,
        chartOvernight: overnight,
        chartSavings: savings,
        chartVolumeRaw: volume,
        chartCompareRaw: compareVal,
      };
    });

    const useBillions = activeSubTab === 'volumes' && maxAbsVol >= 1000;
    const scaled = raw.map((item) => ({
      ...item,
      chartVolume: isFiniteNum(item.chartVolumeRaw)
        ? useBillions
          ? item.chartVolumeRaw / 1000
          : item.chartVolumeRaw
        : null,
      chartCompare:
        activeSubTab === 'volumes'
          ? isFiniteNum(item.chartCompareRaw)
            ? useBillions
              ? item.chartCompareRaw / 1000
              : item.chartCompareRaw
            : null
          : item.chartCompareRaw,
    }));

    return { chartData: scaled, volAxisInBillions: useBillions };
  }, [
    filteredData,
    selectedCountry,
    comparedCountry,
    activeSubTab,
    activeRateFieldBase,
    selectedVolumeMetric,
  ]);

  const volShortUnit = volAxisInBillions ? 'млрд. €' : 'млн. €';

  const hasRateChartData = useMemo(() => {
    return chartData.some((row) => {
      if (showComposite && isFiniteNum(row.chartComposite)) return true;
      if (selectedCategory === 'overnight' && showOvernight && isFiniteNum(row.chartOvernight)) return true;
      if (selectedCategory === 'savings' && showSavings && isFiniteNum(row.chartSavings)) return true;
      if ((selectedCategory === 'term' || selectedCategory === 'composite') && (
        (showUpTo1y && isFiniteNum(row.chartUpTo1y)) ||
        (showOver1y && isFiniteNum(row.chartOver1y)) ||
        (showOver2y && isFiniteNum(row.chartOver2y))
      )) {
        return true;
      }
      if (comparedCountry && isFiniteNum(row.chartCompare)) return true;
      return false;
    });
  }, [
    chartData,
    selectedCategory,
    showComposite,
    showOvernight,
    showSavings,
    showUpTo1y,
    showOver1y,
    showOver2y,
    comparedCountry,
  ]);

  const hasVolumeChartData = useMemo(() => {
    return chartData.some(
      (row) => isFiniteNum(row.chartVolume) || (comparedCountry && isFiniteNum(row.chartCompare))
    );
  }, [chartData, comparedCountry]);

  const hasComparisonData = useMemo(() => {
    return euCrossSectionData.some((item) => isFiniteNum(item.value));
  }, [euCrossSectionData]);

  // X-axis time domain and ticks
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
      if (startDate.getUTCDate() > 15) m += 1;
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
      if (t >= minTs && t <= maxTs) ticks.push(t);
    }
    return ticks;
  }, [chartData, xDomain, timeframe]);

  // Uniform Y-axis domain & ticks using shared computeEvenYAxis
  const {
    yDomain: rateYDomain,
    yTicks: rateYTicks,
    step: rateYStep,
  } = useMemo(() => {
    if (chartData.length === 0) {
      return computeEvenYAxis(NaN, NaN, {
        includeZero: true,
        minSpan: 1,
        maxTicks: 7,
        defaultDomain: [0, 5],
      });
    }
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const row of chartData) {
      if (showComposite && isFiniteNum(row.chartComposite)) {
        minVal = Math.min(minVal, row.chartComposite);
        maxVal = Math.max(maxVal, row.chartComposite);
      }
      if (selectedCategory === 'overnight' && showOvernight && isFiniteNum(row.chartOvernight)) {
        minVal = Math.min(minVal, row.chartOvernight);
        maxVal = Math.max(maxVal, row.chartOvernight);
      }
      if (selectedCategory === 'savings' && showSavings && isFiniteNum(row.chartSavings)) {
        minVal = Math.min(minVal, row.chartSavings);
        maxVal = Math.max(maxVal, row.chartSavings);
      }
      if (selectedCategory === 'term' || selectedCategory === 'composite') {
        if (showUpTo1y && isFiniteNum(row.chartUpTo1y)) {
          minVal = Math.min(minVal, row.chartUpTo1y);
          maxVal = Math.max(maxVal, row.chartUpTo1y);
        }
        if (showOver1y && isFiniteNum(row.chartOver1y)) {
          minVal = Math.min(minVal, row.chartOver1y);
          maxVal = Math.max(maxVal, row.chartOver1y);
        }
        if (showOver2y && isFiniteNum(row.chartOver2y)) {
          minVal = Math.min(minVal, row.chartOver2y);
          maxVal = Math.max(maxVal, row.chartOver2y);
        }
      }
      if (comparedCountry && isFiniteNum(row.chartCompare)) {
        minVal = Math.min(minVal, row.chartCompare);
        maxVal = Math.max(maxVal, row.chartCompare);
      }
    }
    return computeEvenYAxis(minVal, maxVal, {
      includeZero: timeframe === 'all',
      allowHalfStep: timeframe !== 'all' || maxVal - minVal <= 2.2,
      minSpan: timeframe !== 'all' ? 1 : 2,
      maxTicks: 8,
      defaultDomain: [0, 5],
    });
  }, [
    chartData,
    selectedCategory,
    showComposite,
    showOvernight,
    showSavings,
    showUpTo1y,
    showOver1y,
    showOver2y,
    comparedCountry,
    timeframe,
  ]);

  const { yDomain: volYDomain, yTicks: volYTicks } = useMemo(() => {
    if (chartData.length === 0) {
      return computeEvenYAxis(NaN, NaN, {
        includeZero: true,
        maxTicks: 7,
        defaultDomain: [0, 100],
        candidateSteps: [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000],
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
      maxTicks: 6,
      defaultDomain: [0, 100],
      candidateSteps: [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000],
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

  const handleCategorySelect = (catId: string) => {
    const cat = catId as DepositCategoryKey;
    setSelectedCategory(cat);
    if (activeSubTab === 'rates') {
      if (cat === 'composite') setShowComposite(true);
      if (cat === 'overnight') setShowOvernight(true);
      if (cat === 'savings') setShowSavings(true);
      if (cat === 'term') setShowUpTo1y(true);
    }
  };

  const handleMaturitySelect = (matId: string) => {
    const mat = matId as DepositMaturityKey;
    setSelectedMaturity(mat);
    if (mat === 'upTo1y') setShowUpTo1y(true);
    if (mat === 'over1y') setShowOver1y(true);
    if (mat === 'over2y') setShowOver2y(true);
  };

  const handleResetFilters = () => {
    setSelectedCountry('BG');
    setComparedCountry(null);
    setSelectedCategory('term');
    setSelectedMaturity('upTo1y');
    setShowComposite(true);
    setShowUpTo1y(true);
    setShowOver1y(true);
    setShowOver2y(true);
    setShowOvernight(true);
    setShowSavings(true);
    setTimeframe('all');
    if (chronologicalDates.length > 0) {
      setSelectedDate(chronologicalDates[chronologicalDates.length - 1]);
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'deposits');
    url.searchParams.set('country', selectedCountry);
    if (comparedCountry) url.searchParams.set('compare', comparedCountry);
    else url.searchParams.delete('compare');
    if (activeDate) url.searchParams.set('date', activeDate);
    url.searchParams.set('maturity', selectedMaturity);
    navigator.clipboard.writeText(url.toString());
  };

  // Segment labels & Lead headlines
  const segmentShortName = useMemo(() => {
    if (selectedCategory === 'overnight') return 'овърнайт депозити';
    if (selectedCategory === 'savings') return 'спестовни депозити';
    if (selectedCategory === 'composite') return 'срочни депозити — общо';
    return `срочни депозити ${getShortMaturityLabel(selectedMaturity)}`;
  }, [selectedCategory, selectedMaturity]);

  const volMeta = useMemo(
    () => getVolumeSegmentMeta(selectedVolumeMetric),
    [selectedVolumeMetric]
  );

  const leadHeadline = useMemo(() => {
    if (activeSubTab === 'rates') {
      if (selectedCategory === 'overnight') {
        return currentActiveRate !== null
          ? `Лихвата по овърнайт депозитите е ${formatDecimal(currentActiveRate, 2)}%`
          : 'Няма данни за лихвата по овърнайт депозитите';
      }
      if (selectedCategory === 'savings') {
        return currentActiveRate !== null
          ? `Лихвата по спестовните депозити е ${formatDecimal(currentActiveRate, 2)}%`
          : 'Няма данни за лихвата по спестовните депозити';
      }
      if (selectedCategory === 'composite') {
        return currentComposite !== null
          ? `Лихвата по новите срочни депозити — общо е ${formatDecimal(currentComposite, 2)}%`
          : 'Няма данни за лихвата по срочни депозити — общо';
      }
      return currentActiveRate !== null
        ? `Лихвата по новите срочни депозити (${getShortMaturityLabel(selectedMaturity)}) е ${formatDecimal(currentActiveRate, 2)}%`
        : `Няма данни за лихвата по срочни депозити (${getShortMaturityLabel(selectedMaturity)})`;
    }

    if (currentVolumeTotal === null) {
      return 'Няма данни за депозитите към края на месеца';
    }
    const compact = formatCompactStockParts(currentVolumeTotal);
    return `${volMeta.headlineSubject} към края на месеца са ${compact.value}${compact.unit || ''}`;
  }, [
    activeSubTab,
    selectedCategory,
    selectedMaturity,
    currentActiveRate,
    currentComposite,
    currentVolumeTotal,
    volMeta,
  ]);

  const leadSubtitle =
    'Официални статистически данни за лихвите и салдата по депозитите на домакинствата — по вид и срок, със сравнение в еврозоната (ЕЦБ / БНБ).';

  // Legend pills
  const rateLegendItems = useMemo<LegendPillItem[]>(() => {
    const items: LegendPillItem[] = [];
    if (selectedCategory === 'overnight') {
      items.push({
        id: 'overnight',
        label: 'Овърнайт',
        color: EDITORIAL_CHART_COLORS.series1,
        active: showOvernight,
        isLead: true,
      });
    } else if (selectedCategory === 'savings') {
      items.push({
        id: 'savings',
        label: 'Спестовни',
        color: EDITORIAL_CHART_COLORS.series1,
        active: showSavings,
        isLead: true,
      });
    } else {
      items.push(
        {
          id: 'upTo1y',
          label: 'до 1 г.',
          color: EDITORIAL_CHART_COLORS.series1,
          active: showUpTo1y,
          isLead: true,
        },
        {
          id: 'over1y',
          label: '1–2 г.',
          color: EDITORIAL_CHART_COLORS.series2,
          active: showOver1y,
        },
        {
          id: 'over2y',
          label: 'над 2 г.',
          color: EDITORIAL_CHART_COLORS.series3,
          active: showOver2y,
        }
      );
    }

    items.push({
      id: 'composite',
      label: 'Срочни — общо',
      color: EDITORIAL_CHART_COLORS.series4,
      active: showComposite,
    });
    return items;
  }, [
    selectedCategory,
    showOvernight,
    showSavings,
    showUpTo1y,
    showOver1y,
    showOver2y,
    showComposite,
  ]);

  const handleToggleRateLegend = (id: string) => {
    const toggle = (
      current: boolean,
      setter: React.Dispatch<React.SetStateAction<boolean>>
    ) => {
      const activeCount = rateLegendItems.filter((item) => item.active).length;
      if (current && activeCount <= 1) return;
      setter(!current);
    };
    if (id === 'upTo1y') toggle(showUpTo1y, setShowUpTo1y);
    if (id === 'over1y') toggle(showOver1y, setShowOver1y);
    if (id === 'over2y') toggle(showOver2y, setShowOver2y);
    if (id === 'composite') toggle(showComposite, setShowComposite);
    if (id === 'overnight') toggle(showOvernight, setShowOvernight);
    if (id === 'savings') toggle(showSavings, setShowSavings);
  };

  // Tooltip configurations
  const rateTooltipSeries = useMemo<EditorialTooltipSeriesConfig[]>(() => {
    const list: EditorialTooltipSeriesConfig[] = [];
    if (selectedCategory === 'overnight' && showOvernight) {
      list.push({
        dataKey: 'chartOvernight',
        label: 'Овърнайт',
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 2,
        unit: '%',
      });
    }
    if (selectedCategory === 'savings' && showSavings) {
      list.push({
        dataKey: 'chartSavings',
        label: 'Спестовни',
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 2,
        unit: '%',
      });
    }
    if (selectedCategory === 'term' || selectedCategory === 'composite') {
      if (showUpTo1y) {
        list.push({
          dataKey: 'chartUpTo1y',
          label: 'Срочни до 1 г.',
          color: EDITORIAL_CHART_COLORS.series1,
          decimals: 2,
          unit: '%',
        });
      }
      if (showOver1y) {
        list.push({
          dataKey: 'chartOver1y',
          label: 'Срочни 1–2 г.',
          color: EDITORIAL_CHART_COLORS.series2,
          decimals: 2,
          unit: '%',
        });
      }
      if (showOver2y) {
        list.push({
          dataKey: 'chartOver2y',
          label: 'Срочни над 2 г.',
          color: EDITORIAL_CHART_COLORS.series3,
          decimals: 2,
          unit: '%',
        });
      }
    }
    if (showComposite) {
      list.push({
        dataKey: 'chartComposite',
        label: 'Срочни — общо',
        color: EDITORIAL_CHART_COLORS.series4,
        decimals: 2,
        unit: '%',
      });
    }
    if (comparedCountry && comparedCountryName) {
      list.push({
        dataKey: 'chartCompare',
        label: `${comparedCountry === 'U2' ? 'Еврозона' : comparedCountryName} (${segmentShortName})`,
        color: EDITORIAL_CHART_COLORS.seriesNeutral,
        decimals: 2,
        unit: '%',
      });
    }
    return list;
  }, [
    selectedCategory,
    showOvernight,
    showSavings,
    showUpTo1y,
    showOver1y,
    showOver2y,
    showComposite,
    comparedCountry,
    comparedCountryName,
    segmentShortName,
  ]);

  const volumeTooltipSeries = useMemo<EditorialTooltipSeriesConfig[]>(() => {
    const list: EditorialTooltipSeriesConfig[] = [
      {
        dataKey: 'chartVolumeRaw',
        label: `${selectedCountryName} (${volMeta.shortLabel})`,
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 1,
        unit: ' млн. €',
      },
    ];
    if (comparedCountry && comparedCountryName) {
      list.push({
        dataKey: 'chartCompareRaw',
        label: comparedCountry === 'U2' ? 'Еврозона (общо)' : comparedCountryName,
        color: EDITORIAL_CHART_COLORS.seriesNeutral,
        decimals: 1,
        unit: ' млн. €',
      });
    }
    return list;
  }, [selectedCountryName, volMeta, comparedCountry, comparedCountryName]);

  // Rank tick bar (21 segments, no U2 aggregate)
  const rankBarSegments = useMemo(() => {
    if (euRank === null || totalCountries <= 0) {
      return (
        <DeltaText
          staticText={selectedCountry === 'U2' ? 'Агрегат на еврозоната' : 'Няма данни'}
        />
      );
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
  }, [totalCountries, euRank, selectedCountry]);

  // Late-start notes below chart when selected country starts after visible period start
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
    const fmtDate = (d: string) => formatMonthYearBg(d).toLowerCase();

    if (activeSubTab === 'rates') {
      if (selectedCategory === 'overnight' && showOvernight) {
        const d = findFirstDate((r) => getValueForCountry(r, 'overnight', selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: Овърнайт от ${fmtDate(d)}.`);
        }
      } else if (selectedCategory === 'savings' && showSavings) {
        const d = findFirstDate((r) => getValueForCountry(r, 'savings', selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: Спестовни от ${fmtDate(d)}.`);
        }
      } else if (showUpTo1y) {
        const d = findFirstDate((r) => getValueForCountry(r, 'upTo1y', selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: Срочни до 1 г. от ${fmtDate(d)}.`);
        }
      }
      if (showComposite) {
        const d = findFirstDate((r) => getValueForCountry(r, 'composite', selectedCountry));
        if (d && d.slice(0, 7) > periodStartYm) {
          notes.push(`Данни за ${selectedCountryName}: Срочни — общо от ${fmtDate(d)}.`);
        }
      }
    } else if (hasVolumeChartData) {
      const d = findFirstDate((r) =>
        getVolumeForCountry(r, selectedVolumeMetric, selectedCountry)
      );
      if (d && d.slice(0, 7) > periodStartYm) {
        notes.push(
          `Данни за ${selectedCountryName}: ${volMeta.shortLabel} от ${fmtDate(d)}.`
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
    selectedCategory,
    showOvernight,
    showSavings,
    showUpTo1y,
    showComposite,
    hasVolumeChartData,
    selectedCountry,
    selectedCountryName,
    selectedVolumeMetric,
    volMeta,
  ]);

  const sourceDatePart = activeDate ? ` · към ${formatDateDdMmYyyy(activeDate)}` : '';
  const sourceCaptionText =
    selectedCountry === 'BG'
      ? `Източник: ECB Data Portal и БНБ${sourceDatePart}`
      : `Източник: ECB Data Portal${sourceDatePart}`;

  const chartCaptionLeft =
    activeSubTab === 'rates'
      ? `${selectedCountryName} · ${segmentShortName}`
      : `${selectedCountryName} · ${volMeta.shortLabel}`;

  const analysisParagraphs = useMemo(
    () =>
      generateDynamicAnalysis(displayData, 'deposits', {
        activeDate,
        focusArea: selectedCountryName,
        countryCode: selectedCountry,
        depositSubTab: activeSubTab,
        segment: segmentShortName,
        depositFieldBase: activeRateFieldBase,
        depositVolumeFieldBase: selectedVolumeMetric,
        depositVolumeSubject: volMeta.headlineSubject.toLowerCase(),
        termSharePct: termShare,
      }),
    [
      displayData,
      activeDate,
      selectedCountryName,
      selectedCountry,
      activeSubTab,
      segmentShortName,
      activeRateFieldBase,
      selectedVolumeMetric,
      volMeta.headlineSubject,
      termShare,
    ]
  );

  const cell2Label =
    selectedCategory === 'overnight'
      ? 'Овърнайт депозити'
      : selectedCategory === 'savings'
        ? 'Спестовни депозити'
        : selectedCategory === 'composite'
          ? 'Срочни депозити (до 1 г.)'
          : `Срочни депозити (${getShortMaturityLabel(selectedMaturity)})`;

  const cell2Note =
    selectedCategory === 'overnight'
      ? 'Лихва по овърнайт (безсрочни) депозити на домакинствата'
      : selectedCategory === 'savings'
        ? 'Лихва по депозити с предизвестие на домакинствата'
        : 'Договорен лихвен процент по нови срочни депозити';

  const currentVolumeCompact = formatCompactStockParts(currentVolumeTotal);
  const currentTermCompact = formatCompactStockParts(currentTermStockTotal);

  return (
    <div className="le-module-container">
      {/* 1. Editorial Lead */}
      <ModuleLead
        kicker={`ДЕПОЗИТЕН ПАЗАР · ${selectedCountryName.toUpperCase()}${
          activeDate ? ` · ${formatMonthYearBg(activeDate, { uppercase: true })}` : ''
        }`}
        title={leadHeadline}
        subtitle={leadSubtitle}
        rightSlot={
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {usingMock && activeSubTab === 'rates' && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: '34px',
                  padding: '0 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--le-rule)',
                  background: 'var(--le-bg-panel)',
                  color: 'var(--le-delta-up)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                Демо данни (ЕЦБ)
              </span>
            )}
            <PeriodPills
              ariaLabel="Показател"
              options={DATA_MODE_OPTIONS}
              selectedId={activeSubTab}
              onSelect={(id) => setActiveSubTab(id as 'rates' | 'volumes')}
            />
          </div>
        }
      />

      {/* 2. Single-Row Filter Bar between --le-rule lines */}
      <section
        aria-label="Филтри"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px 24px',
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

        <SegmentedControl
          label="ВИД ДЕПОЗИТ"
          ariaLabel="Вид депозит"
          options={CATEGORY_OPTIONS}
          selectedId={selectedCategory}
          onSelect={handleCategorySelect}
        />

        {activeSubTab === 'rates' && selectedCategory === 'term' && (
          <SegmentedControl
            label="СРОК"
            ariaLabel="Срок"
            options={MATURITY_OPTIONS}
            selectedId={selectedMaturity}
            onSelect={handleMaturitySelect}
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
            label={activeDate ? formatMonthYearBg(activeDate) : 'Няма данни'}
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
              label="Срочни депозити — общо"
              swatchColor={EDITORIAL_CHART_COLORS.series4}
              value={currentComposite !== null ? formatDecimal(currentComposite, 2) : '—'}
              unit={currentComposite !== null ? '%' : undefined}
              delta={
                currentComposite !== null ? (
                  <DeltaText diff={diffComposite} decimals={2} suffix=" за месец" />
                ) : (
                  <DeltaText staticText="Няма данни" />
                )
              }
              description="Среднопретеглена лихва по нови срочни депозити (всички матуритети)"
            />
            <FigureCell
              label={cell2Label}
              swatchColor={EDITORIAL_CHART_COLORS.series1}
              swatchHeight={4}
              value={segmentCellRate !== null ? formatDecimal(segmentCellRate, 2) : '—'}
              unit={segmentCellRate !== null ? '%' : undefined}
              delta={
                segmentCellRate !== null ? (
                  <DeltaText diff={segmentCellDiff} decimals={2} suffix=" за месец" />
                ) : (
                  <DeltaText staticText="Няма данни" />
                )
              }
              description={cell2Note}
            />
            <FigureCell
              label={`Спред спрямо еврозоната (${
                selectedCategory === 'overnight'
                  ? 'овърнайт'
                  : selectedCategory === 'savings'
                    ? 'спестовни'
                    : selectedCategory === 'composite'
                      ? 'общо'
                      : getShortMaturityLabel(selectedMaturity)
              })`}
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={spreadVsEuroArea !== null ? formatSignedDecimal(spreadVsEuroArea, 2) : '—'}
              unit={spreadVsEuroArea !== null ? ' п.п.' : undefined}
              delta={
                <DeltaText
                  staticText={
                    currentU2Rate !== null
                      ? `Еврозона: ${formatDecimal(currentU2Rate, 2)}%`
                      : 'Няма данни'
                  }
                />
              }
              description="Разлика спрямо агрегата на еврозоната за същия сегмент"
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
              label={volMeta.cellLabel}
              swatchColor={EDITORIAL_CHART_COLORS.series1}
              swatchHeight={4}
              value={currentVolumeCompact.value}
              unit={currentVolumeCompact.unit}
              delta={
                <span
                  style={{
                    fontFamily: 'var(--le-font-sans)',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: 'var(--le-delta-flat)',
                  }}
                >
                  {euRank !== null
                    ? `Позиция № ${euRank} от ${totalCountries} в еврозоната`
                    : selectedCountry === 'U2'
                      ? 'Агрегат на еврозоната'
                      : 'Няма данни за позиция'}
                </span>
              }
              description={
                currentVolumeTotal !== null
                  ? `Салдо към края на месеца (${formatGroupedDecimal(currentVolumeTotal, 1)} млн. €)`
                  : 'Салдо към края на месеца'
              }
            />
            <FigureCell
              label="Изменение за месеца"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={volumeMoM !== null ? formatSignedDecimal(volumeMoM, 1) : '—'}
              unit={volumeMoM !== null ? '%' : undefined}
              delta={
                volumeMoMAbsFmt ? (
                  <span
                    className="le-mono"
                    style={{
                      fontFamily: 'var(--le-font-mono)',
                      fontSize: '12px',
                      color:
                        volumeMoMAbsFmt.direction === 'up'
                          ? 'var(--le-delta-up)'
                          : volumeMoMAbsFmt.direction === 'down'
                            ? 'var(--le-delta-down)'
                            : 'var(--le-delta-flat)',
                    }}
                  >
                    {volumeMoMAbsFmt.text}
                  </span>
                ) : undefined
              }
              description="Спрямо предходния месец"
            />
            <FigureCell
              label="Годишен растеж"
              swatchColor={EDITORIAL_CHART_COLORS.series2}
              value={volumeYoY !== null ? formatSignedDecimal(volumeYoY, 1) : '—'}
              unit={volumeYoY !== null ? '%' : undefined}
              delta={
                volumeYoYAbsFmt ? (
                  <span
                    className="le-mono"
                    style={{
                      fontFamily: 'var(--le-font-mono)',
                      fontSize: '12px',
                      color:
                        volumeYoYAbsFmt.direction === 'up'
                          ? 'var(--le-delta-up)'
                          : volumeYoYAbsFmt.direction === 'down'
                            ? 'var(--le-delta-down)'
                            : 'var(--le-delta-flat)',
                    }}
                  >
                    {volumeYoYAbsFmt.text}
                  </span>
                ) : undefined
              }
              description="Спрямо същия месец преди 1 г."
            />
            <FigureCell
              label="Дял на срочните депозити"
              swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
              value={termShare !== null ? formatDecimal(termShare, 1) : '—'}
              unit={termShare !== null ? '%' : undefined}
              delta={
                <DeltaText
                  staticText={
                    currentTermStockTotal !== null
                      ? `Срочни: ${currentTermCompact.value}${currentTermCompact.unit || ''}`
                      : 'Няма данни'
                  }
                />
              }
              description="Срочни депозити спрямо общата депозитна база"
            />
          </>
        )}
      </FigureRow>

      {/* 4. Full-Width Chart Panel (Trend vs EU Comparison) */}
      <ChartPanel
        ariaLabel={
          chartViewMode === 'trend'
            ? 'Историческа графика'
            : 'Сравнение между държавите в еврозоната'
        }
        title={
          chartViewMode === 'trend'
            ? activeSubTab === 'rates'
              ? 'Лихви по депозити във времето'
              : 'Обем на депозитите във времето'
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
          chartViewMode === 'trend' ? (
            activeSubTab === 'rates' ? (
              <LegendPills items={rateLegendItems} onToggle={handleToggleRateLegend} />
            ) : (
              <LegendPills
                items={[
                  {
                    id: 'volume_series',
                    label: `${volMeta.shortLabel.charAt(0).toUpperCase() + volMeta.shortLabel.slice(1)}, ${volShortUnit}`,
                    color: EDITORIAL_CHART_COLORS.series1,
                    active: true,
                    isLead: true,
                  },
                ]}
                onToggle={() => {}}
              />
            )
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
              unit={
                activeSubTab === 'rates'
                  ? '%'
                  : volumeComparisonInBillions
                    ? ' млрд. €'
                    : ' млн. €'
              }
              decimals={activeSubTab === 'rates' ? 2 : 1}
              ariaLabel="Сравнение между държавите в еврозоната"
              otherLegendLabel="Останали държави в еврозоната"
              aggregateLegendLabel={
                activeSubTab === 'rates' ? 'Еврозона (средно)' : 'Еврозона (общо)'
              }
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
                  ? 'Няма данни за депозитните салда за сравнение'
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

                  {showComposite && (
                    <Line
                      type="linear"
                      dataKey="chartComposite"
                      name="Срочни — общо"
                      stroke={EDITORIAL_CHART_COLORS.series4}
                      strokeWidth={EDITORIAL_STROKE.secondary}
                      dot={false}
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  )}

                  {selectedCategory === 'overnight' && showOvernight && (
                    <Line
                      type="linear"
                      dataKey="chartOvernight"
                      name="Овърнайт"
                      stroke={EDITORIAL_CHART_COLORS.series1}
                      strokeWidth={EDITORIAL_STROKE.lead}
                      dot={false}
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  )}

                  {selectedCategory === 'savings' && showSavings && (
                    <Line
                      type="linear"
                      dataKey="chartSavings"
                      name="Спестовни"
                      stroke={EDITORIAL_CHART_COLORS.series1}
                      strokeWidth={EDITORIAL_STROKE.lead}
                      dot={false}
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  )}

                  {(selectedCategory === 'term' || selectedCategory === 'composite') && (
                    <>
                      {showOver1y && (
                        <Line
                          type="linear"
                          dataKey="chartOver1y"
                          name="Срочни 1–2 г."
                          stroke={EDITORIAL_CHART_COLORS.series2}
                          strokeWidth={EDITORIAL_STROKE.secondary}
                          dot={false}
                          connectNulls={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          isAnimationActive={false}
                        />
                      )}
                      {showOver2y && (
                        <Line
                          type="linear"
                          dataKey="chartOver2y"
                          name="Срочни над 2 г."
                          stroke={EDITORIAL_CHART_COLORS.series3}
                          strokeWidth={EDITORIAL_STROKE.secondary}
                          dot={false}
                          connectNulls={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          isAnimationActive={false}
                        />
                      )}
                      {showUpTo1y && (
                        <Line
                          type="linear"
                          dataKey="chartUpTo1y"
                          name="Срочни до 1 г."
                          stroke={EDITORIAL_CHART_COLORS.series1}
                          strokeWidth={EDITORIAL_STROKE.lead}
                          dot={false}
                          connectNulls={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          isAnimationActive={false}
                        />
                      )}
                    </>
                  )}

                  {comparedCountry && comparedCountryName && (
                    <Line
                      type="linear"
                      dataKey="chartCompare"
                      name={comparedCountry === 'U2' ? 'Еврозона' : comparedCountryName}
                      stroke={EDITORIAL_CHART_COLORS.seriesNeutral}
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
                {`Няма данни за лихвените проценти за ${selectedCountryName}`}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', maxWidth: '460px' }}>
                В текущо заредените данни липсват серии за избрания сегмент.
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
                  tickFormatter={(v) => formatGroupedDecimal(v, 0)}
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

                {comparedCountry && comparedCountryName && (
                  <Line
                    type="linear"
                    dataKey="chartCompare"
                    name={comparedCountry === 'U2' ? 'Еврозона (общо)' : comparedCountryName}
                    stroke={EDITORIAL_CHART_COLORS.seriesNeutral}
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
              {`Няма данни за обемите по депозити за ${selectedCountryName}`}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', maxWidth: '460px' }}>
              В текущо заредените данни липсват серии за салдата по депозити.
            </div>
          </div>
        )}
      </ChartPanel>

      {/* 5. Analysis Block (preserving current narrative generator) */}
      {analysisParagraphs.length > 0 && (
        <AnalysisBlock paragraphs={analysisParagraphs} />
      )}

      {/* 6. Collapsible Historical Register (collapsed by default) */}
      {filteredData.length > 0 && (
        <section
          aria-label="Исторически регистър"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              gap: '8px 16px',
            }}
          >
            <h2 className="le-h2">Исторически регистър</h2>
            <span style={{ fontSize: '13px', color: 'var(--le-text-muted)' }}>
              {activeSubTab === 'rates'
                ? `Месечни стойности за ${selectedCountryName}, %`
                : `Салда към края на месеца за ${selectedCountryName}, млн. €`}
            </span>
            <div style={{ flex: '1 1 auto' }} />
            <button
              type="button"
              onClick={() => setIsTableExpanded((prev) => !prev)}
              aria-expanded={isTableExpanded}
              style={{
                height: '36px',
                padding: '0 4px',
                border: 0,
                background: 'transparent',
                color: 'var(--le-accent)',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
                cursor: 'pointer',
              }}
            >
              {isTableExpanded
                ? 'Скрий таблицата'
                : `Покажи таблицата (${filteredData.length} записа)`}
            </button>
          </div>

          {isTableExpanded && (
            <div style={{ overflowX: 'auto', borderTop: '2px solid var(--le-rule-strong)' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '13px',
                  minWidth: '640px',
                }}
              >
                <thead>
                  {activeSubTab === 'rates' ? (
                    <tr>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'left',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ПЕРИОД
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        СРОЧНИ — ОБЩО
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ДО 1 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        1–2 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        НАД 2 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        СПРЯМО ЕВРОЗОНАТА
                      </th>
                    </tr>
                  ) : (
                    <tr>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'left',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ПЕРИОД
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ОБЩО
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ДО 1 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        1–2 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        НАД 2 Г.
                      </th>
                      <th
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          letterSpacing: '0.08em',
                          color: 'var(--le-text-muted)',
                          borderBottom: '1px solid var(--le-rule)',
                        }}
                      >
                        ЗА МЕСЕЦ, %
                      </th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {filteredData
                    .slice()
                    .reverse()
                    .map((row, index, arr) => {
                      const compVal = getValueForCountry(row, 'composite', selectedCountry);
                      const upTo1Val = getValueForCountry(row, 'upTo1y', selectedCountry);
                      const over1Val = getValueForCountry(row, 'over1y', selectedCountry);
                      const over2Val = getValueForCountry(row, 'over2y', selectedCountry);
                      const countrySpreadVal = getValueForCountry(
                        row,
                        activeRateFieldBase,
                        selectedCountry
                      );
                      const u2Val = getValueForCountry(row, activeRateFieldBase, 'U2');
                      const spreadVal =
                        countrySpreadVal !== null && u2Val !== null
                          ? countrySpreadVal - u2Val
                          : null;

                      const volTotal = getVolumeForCountry(row, 'volume_total', selectedCountry);
                      const volUpTo1 = getVolumeForCountry(row, 'volume_upTo1y', selectedCountry);
                      const volOver1 = getVolumeForCountry(row, 'volume_over1y', selectedCountry);
                      const volOver2 = getVolumeForCountry(row, 'volume_over2y', selectedCountry);

                      const prevR = index < arr.length - 1 ? arr[index + 1] : null;
                      const prevVol = prevR
                        ? getVolumeForCountry(prevR, 'volume_total', selectedCountry)
                        : null;
                      const volDiff =
                        volTotal !== null && prevVol !== null && prevVol > 0
                          ? ((volTotal - prevVol) / prevVol) * 100
                          : null;

                      return (
                        <tr key={row.date || index}>
                          <td
                            style={{
                              padding: '11px 8px',
                              borderBottom: '1px solid var(--le-rule-soft)',
                              color: 'var(--le-ink)',
                              fontWeight: 500,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatMonthYearBg(row.date)}
                          </td>
                          {activeSubTab === 'rates' ? (
                            <>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {compVal !== null ? `${formatDecimal(compVal, 2)}%` : '—'}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                  fontWeight: 500,
                                }}
                              >
                                {upTo1Val !== null ? `${formatDecimal(upTo1Val, 2)}%` : '—'}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {over1Val !== null ? `${formatDecimal(over1Val, 2)}%` : '—'}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {over2Val !== null ? `${formatDecimal(over2Val, 2)}%` : '—'}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color:
                                    spreadVal === null || Math.abs(spreadVal) < 0.005
                                      ? 'var(--le-delta-flat)'
                                      : spreadVal > 0
                                        ? 'var(--le-delta-up)'
                                        : 'var(--le-delta-down)',
                                }}
                              >
                                {spreadVal !== null
                                  ? `${formatSignedDecimal(spreadVal, 2)} п.п.`
                                  : '—'}
                              </td>
                            </>
                          ) : (
                            <>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                  fontWeight: 500,
                                }}
                              >
                                {formatGroupedDecimal(volTotal, 1)}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {formatGroupedDecimal(volUpTo1, 1)}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {formatGroupedDecimal(volOver1, 1)}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color: 'var(--le-ink)',
                                }}
                              >
                                {formatGroupedDecimal(volOver2, 1)}
                              </td>
                              <td
                                className="le-mono"
                                style={{
                                  padding: '11px 8px',
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  textAlign: 'right',
                                  fontFamily: 'var(--le-font-mono)',
                                  color:
                                    volDiff === null || Math.abs(volDiff) < 0.05
                                      ? 'var(--le-delta-flat)'
                                      : volDiff > 0
                                        ? 'var(--le-delta-up)'
                                        : 'var(--le-delta-down)',
                                }}
                              >
                                {volDiff !== null ? `${formatSignedDecimal(volDiff, 1)}%` : '—'}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
