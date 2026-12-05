import { useState, useEffect, useMemo } from 'react';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { generateDynamicAnalysis } from '../utils/mathAnalysis';
import {
  formatDecimal,
  formatBasisPoints,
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
import TermStructurePanel from './editorial/TermStructurePanel';
import AnalysisBlock from './editorial/AnalysisBlock';
import {
  EDITORIAL_CHART_COLORS,
  EDITORIAL_STROKE,
  EDITORIAL_GRID_PROPS,
  EDITORIAL_AXIS_TICK_STYLE,
  EditorialChartTooltip,
  EditorialChartBox,
  formatAxisPercent,
  type EditorialTooltipSeriesConfig,
} from './editorial/chartTheme';

type EuriborMaturity = '1m' | '3m' | '6m' | '12m';

// Authentic Market interest rates historical dataset (fallback when cache/Firestore is empty)
const mockMarketHistory = [
  { date: '2024-01-15', estr: 3.90, euribor1m: 3.85, euribor3m: 3.92, euribor6m: 3.90, euribor12m: 3.82, type: 'history' },
  { date: '2024-03-15', estr: 3.91, euribor1m: 3.86, euribor3m: 3.93, euribor6m: 3.89, euribor12m: 3.75, type: 'history' },
  { date: '2024-06-15', estr: 3.66, euribor1m: 3.68, euribor3m: 3.72, euribor6m: 3.70, euribor12m: 3.60, type: 'history' },
  { date: '2024-09-15', estr: 3.40, euribor1m: 3.43, euribor3m: 3.48, euribor6m: 3.42, euribor12m: 3.28, type: 'history' },
  { date: '2024-12-15', estr: 3.02, euribor1m: 3.05, euribor3m: 3.12, euribor6m: 3.08, euribor12m: 2.92, type: 'history' },
  { date: '2025-02-15', estr: 2.90, euribor1m: 2.92, euribor3m: 2.98, euribor6m: 2.94, euribor12m: 2.80, type: 'history' },
  { date: '2025-04-15', estr: 2.40, euribor1m: 2.45, euribor3m: 2.48, euribor6m: 2.43, euribor12m: 2.30, type: 'history' },
  { date: '2025-06-15', estr: 2.15, euribor1m: 2.18, euribor3m: 2.22, euribor6m: 2.17, euribor12m: 2.05, type: 'history' },
  { date: '2025-09-15', estr: 2.16, euribor1m: 2.20, euribor3m: 2.25, euribor6m: 2.22, euribor12m: 2.12, type: 'history' },
  { date: '2025-12-15', estr: 2.18, euribor1m: 2.22, euribor3m: 2.28, euribor6m: 2.25, euribor12m: 2.15, type: 'history' },
  { date: '2026-06-17', estr: 2.41, euribor1m: 2.45, euribor3m: 2.52, euribor6m: 2.50, euribor12m: 2.38, type: 'history' },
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

function formatMarketAxisTick(ts: number, period: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  if (period === '1y' || period === '3y') {
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${month}.${year}`;
  }
  return String(year);
}

function getEuriborValue(ratesObj: any, maturity: EuriborMaturity): number | null {
  if (!ratesObj) return null;
  let v: unknown;
  switch (maturity) {
    case '1m':
      v = ratesObj.euribor1m;
      break;
    case '3m':
      v = ratesObj.euribor3m;
      break;
    case '6m':
      v = ratesObj.euribor6m;
      break;
    case '12m':
      v = ratesObj.euribor12m ?? ratesObj.euribor1y;
      break;
    default:
      v = ratesObj.euribor3m;
  }
  return isFiniteNum(v) ? v : null;
}

function getMaturityDescriptionLabel(maturity: EuriborMaturity): string {
  switch (maturity) {
    case '1m':
      return '1 месец';
    case '3m':
      return '3 месеца';
    case '6m':
      return '6 месеца';
    case '12m':
      return '12 месеца';
  }
}

function getMonthIndexKey(isoDate: string): number {
  const parts = normalizeIsoDateStr(isoDate).split('-').map(Number);
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return parts[0] * 12 + (parts[1] - 1);
  }
  return 0;
}

const TENOR_OPTIONS: EditorialSegmentOption[] = [
  { id: '1m', label: '1M' },
  { id: '3m', label: '3M' },
  { id: '6m', label: '6M' },
  { id: '12m', label: '12M' },
];

const PERIOD_OPTIONS: PeriodPillOption[] = [
  { id: '1y', label: '1 г.' },
  { id: '3y', label: '3 г.' },
  { id: 'all', label: 'Всички' },
];

export default function MarketRates({
  ratesData,
  setRatesData,
  onAskAi,
  ecbRatesData = [],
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
  const [copied, setCopied] = useState<boolean>(false);

  const [selectedMaturity, setSelectedMaturity] = useState<EuriborMaturity>(() => {
    const m = new URLSearchParams(window.location.search).get('maturity');
    if (m === '1m' || m === '3m' || m === '6m' || m === '12m') return m;
    return '3m';
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new URLSearchParams(window.location.search).get('date') || '';
  });

  // Series visibility toggles (replacing old EURIBOR / €STR / Спред modes with LegendPills)
  const [showEuribor, setShowEuribor] = useState<boolean>(true);
  const [showEstr, setShowEstr] = useState<boolean>(true);
  const [showSpread, setShowSpread] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // '1y', '3y', 'all'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('market_rates_data');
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
        console.error('Error parsing local market rates data:', e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  const rawDisplayData = ratesData.length > 0 ? ratesData : mockMarketHistory;

  const displayData = useMemo(() => {
    return rawDisplayData
      .filter(
        (item) =>
          item &&
          item.date &&
          item.type !== 'forward' &&
          Number.isFinite(dateToUtcMs(String(item.date))) &&
          (isFiniteNum(item.estr) ||
            isFiniteNum(item.euribor1m) ||
            isFiniteNum(item.euribor3m) ||
            isFiniteNum(item.euribor6m) ||
            isFiniteNum(item.euribor12m) ||
            isFiniteNum(item.euribor1y))
      )
      .map((item) => ({
        ...item,
        date: normalizeIsoDateStr(String(item.date)),
        euribor12m: isFiniteNum(item.euribor12m)
          ? item.euribor12m
          : isFiniteNum(item.euribor1y)
            ? item.euribor1y
            : null,
      }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [rawDisplayData]);

  const historicalData = useMemo(
    () =>
      displayData.filter(
        (item) => !item.type || item.type === 'history'
      ),
    [displayData]
  );

  // Build unique monthly entries (latest observation in each YYYY-MM) so the month stepper
  // steps cleanly 1 calendar month per click even when ESTR Daily adds business-day rows.
  const monthlyEntries = useMemo(() => {
    const byMonth = new Map<string, any>();
    for (const row of historicalData) {
      const ym = row.date.slice(0, 7);
      byMonth.set(ym, row);
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([monthKey, row]) => ({ monthKey, date: row.date as string, row }));
  }, [historicalData]);

  const activeMonthIndex = useMemo(() => {
    if (monthlyEntries.length === 0) return -1;
    if (!selectedDate) return monthlyEntries.length - 1;
    const normTarget = normalizeIsoDateStr(selectedDate);
    const targetYm = normTarget.slice(0, 7);

    const exactIdx = monthlyEntries.findIndex((m) => m.monthKey === targetYm);
    if (exactIdx >= 0) return exactIdx;

    for (let i = monthlyEntries.length - 1; i >= 0; i--) {
      if (monthlyEntries[i].monthKey <= targetYm) return i;
    }
    return 0;
  }, [monthlyEntries, selectedDate]);

  const activeRow = useMemo(() => {
    if (historicalData.length === 0) {
      return {
        date: '2026-06-17',
        estr: 2.41,
        euribor1m: 2.45,
        euribor3m: 2.52,
        euribor6m: 2.50,
        euribor12m: 2.38,
      };
    }
    if (selectedDate) {
      const norm = normalizeIsoDateStr(selectedDate);
      const exactRow = historicalData.find((r) => r.date === norm);
      if (exactRow) return exactRow;
    }
    if (activeMonthIndex >= 0) {
      return monthlyEntries[activeMonthIndex].row;
    }
    return historicalData[historicalData.length - 1];
  }, [historicalData, selectedDate, activeMonthIndex, monthlyEntries]);

  const prevMonthRow = useMemo(() => {
    if (activeMonthIndex <= 0) return null;
    const cur = monthlyEntries[activeMonthIndex];
    const prev = monthlyEntries[activeMonthIndex - 1];
    if (!cur || !prev) return null;
    const monthGap = getMonthIndexKey(cur.date) - getMonthIndexKey(prev.date);
    return monthGap <= 2 ? prev.row : null;
  }, [monthlyEntries, activeMonthIndex]);

  const activeDate = activeRow.date;
  const tenorUpper = selectedMaturity.toUpperCase();
  const tenorDataKey = `euribor${selectedMaturity}`;
  const maturityDesc = getMaturityDescriptionLabel(selectedMaturity);

  // Sorted ECB chronological dataset for effective step-after DFR lookup at activeDate & prevMonth
  const ecbChrono = useMemo(() => {
    if (!ecbRatesData || ecbRatesData.length === 0) return [];
    return [...ecbRatesData]
      .filter((r) => r && r.date && isFiniteNum(r.dfr))
      .map((r) => ({ ...r, date: normalizeIsoDateStr(String(r.date)) }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [ecbRatesData]);

  const getEffectiveDfr = (targetDate: string | null | undefined): number | null => {
    if (!targetDate) return null;
    if (ecbChrono.length === 0) return null;
    const norm = normalizeIsoDateStr(targetDate);
    for (let i = ecbChrono.length - 1; i >= 0; i--) {
      if (ecbChrono[i].date <= norm && isFiniteNum(ecbChrono[i].dfr)) {
        return ecbChrono[i].dfr;
      }
    }
    return null;
  };

  // Key values for activeRow
  const activeEstrVal = isFiniteNum(activeRow?.estr) ? activeRow.estr : null;
  const activeEuriborVal = getEuriborValue(activeRow, selectedMaturity);

  const spreadEuriborEstr =
    activeEuriborVal !== null && activeEstrVal !== null
      ? activeEuriborVal - activeEstrVal
      : null;
  const spreadEuriborEstrBps =
    spreadEuriborEstr !== null ? Math.round(spreadEuriborEstr * 100) : null;

  const activeDfrVal = useMemo(() => {
    const lookedUp = getEffectiveDfr(activeDate);
    if (lookedUp !== null) return lookedUp;
    if (ecbChrono.length > 0) return ecbChrono[ecbChrono.length - 1].dfr;
    return 2.50;
  }, [activeDate, ecbChrono]);

  // Month-over-month deltas (where available)
  const prevEstrVal = isFiniteNum(prevMonthRow?.estr) ? prevMonthRow.estr : null;
  const prevEuriborVal = prevMonthRow
    ? getEuriborValue(prevMonthRow, selectedMaturity)
    : null;
  const prevSpread =
    prevEuriborVal !== null && prevEstrVal !== null
      ? prevEuriborVal - prevEstrVal
      : null;
  const prevDfrVal = prevMonthRow ? getEffectiveDfr(prevMonthRow.date) : null;

  const estrMomDiff =
    activeEstrVal !== null && prevEstrVal !== null
      ? activeEstrVal - prevEstrVal
      : null;
  const euriborMomDiff =
    activeEuriborVal !== null && prevEuriborVal !== null
      ? activeEuriborVal - prevEuriborVal
      : null;
  const spreadMomDiffPp =
    spreadEuriborEstr !== null && prevSpread !== null
      ? spreadEuriborEstr - prevSpread
      : null;
  const dfrMomDiff =
    activeDfrVal !== null && prevDfrVal !== null
      ? activeDfrVal - prevDfrVal
      : null;

  // Dynamic Lead H1 from data:
  // „Euribor {срок} е {x}% — с {s} б.т. над €STR“ (при отрицателен спред — „под €STR“)
  const leadHeadline = useMemo(() => {
    if (activeEuriborVal !== null && spreadEuriborEstrBps !== null) {
      const valStr = formatDecimal(activeEuriborVal, 2);
      const absBps = Math.abs(spreadEuriborEstrBps);
      if (spreadEuriborEstrBps > 0) {
        return `Euribor ${tenorUpper} е ${valStr}% — с ${absBps} б.т. над €STR`;
      }
      if (spreadEuriborEstrBps < 0) {
        return `Euribor ${tenorUpper} е ${valStr}% — с ${absBps} б.т. под €STR`;
      }
      return `Euribor ${tenorUpper} е ${valStr}% — на нивото на €STR`;
    }
    if (activeEuriborVal !== null) {
      return `Euribor ${tenorUpper} е ${formatDecimal(activeEuriborVal, 2)}%`;
    }
    if (activeEstrVal !== null) {
      return `Овърнайт лихвата €STR е ${formatDecimal(activeEstrVal, 2)}%`;
    }
    return `Пазарни лихви в еврозоната`;
  }, [activeEuriborVal, activeEstrVal, spreadEuriborEstrBps, tenorUpper]);

  // Timeframe window filtering anchored relative to latest historical date
  const filteredData = useMemo(() => {
    if (historicalData.length === 0) return [];
    if (timeframe === 'all') return historicalData;

    const latestDateStr =
      historicalData[historicalData.length - 1]?.date || '2026-12-01';
    const refDate = new Date(dateToUtcMs(latestDateStr));
    let cutoffYear = refDate.getUTCFullYear();

    if (timeframe === '1y') cutoffYear -= 1;
    else if (timeframe === '3y') cutoffYear -= 3;

    const cutoffDateStr = `${cutoffYear}-${String(
      refDate.getUTCMonth() + 1
    ).padStart(2, '0')}-${String(refDate.getUTCDate()).padStart(2, '0')}`;

    const withinWindow = historicalData.filter(
      (item) => item.date >= cutoffDateStr
    );

    if (withinWindow.length === 0 || withinWindow[0].date > cutoffDateStr) {
      let priorRow: any = null;
      for (let i = historicalData.length - 1; i >= 0; i--) {
        if (historicalData[i].date <= cutoffDateStr) {
          priorRow = historicalData[i];
          break;
        }
      }
      if (priorRow) {
        return [{ ...priorRow, date: cutoffDateStr }, ...withinWindow];
      }
    }

    return withinWindow;
  }, [historicalData, timeframe]);

  const chartData = useMemo(() => {
    return filteredData
      .map((item) => {
        const ts = dateToUtcMs(item.date);
        const eurVal = getEuriborValue(item, selectedMaturity);
        const estrVal = isFiniteNum(item.estr) ? item.estr : null;
        return {
          ...item,
          ts,
          [tenorDataKey]: eurVal,
          estr: estrVal,
          spreadRange:
            eurVal !== null && estrVal !== null ? [estrVal, eurVal] : null,
        };
      })
      .filter((item) => Number.isFinite(item.ts));
  }, [filteredData, selectedMaturity, tenorDataKey]);

  const xDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 1];
    return [chartData[0].ts, chartData[chartData.length - 1].ts];
  }, [chartData]);

  const xTicks = useMemo<number[]>(() => {
    if (chartData.length < 2) return [];
    const [minTs, maxTs] = xDomain;
    const minDate = new Date(minTs);
    const maxDate = new Date(maxTs);
    const startYear = minDate.getUTCFullYear();
    const endYear = maxDate.getUTCFullYear();
    const yearSpan = endYear - startYear;

    if (timeframe === '1y' || timeframe === '3y') {
      const monthStep = timeframe === '1y' ? 2 : 6;
      const ticks: number[] = [];
      let y = startYear;
      let m = Math.ceil(minDate.getUTCMonth() / monthStep) * monthStep;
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

  const { yDomain, yTicks } = useMemo(() => {
    if (chartData.length === 0) {
      return { yDomain: [-1, 5] as [number, number], yTicks: [-1, 0, 1, 2, 3, 4, 5] };
    }
    let minVal = Infinity;
    let maxVal = -Infinity;

    for (const row of chartData) {
      const eurVal = row[tenorDataKey];
      const estrVal = row.estr;
      if (showEuribor && isFiniteNum(eurVal)) {
        minVal = Math.min(minVal, eurVal);
        maxVal = Math.max(maxVal, eurVal);
      }
      if (showEstr && isFiniteNum(estrVal)) {
        minVal = Math.min(minVal, estrVal);
        maxVal = Math.max(maxVal, estrVal);
      }
    }

    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      minVal = 0;
      maxVal = 4;
    }

    if (timeframe === 'all' && minVal > 0) {
      minVal = 0;
    }

    const rawSpan = maxVal - minVal;
    if (timeframe !== 'all' && rawSpan <= 2.2) {
      let lo = Math.floor(minVal * 2) / 2;
      let hi = Math.ceil(maxVal * 2) / 2;
      if (hi - lo < 1.5) {
        lo = Math.floor((minVal - 0.25) * 2) / 2;
        hi = lo + 1.5;
      }
      const ticks: number[] = [];
      for (let v = lo; v <= hi + 0.001; v += 0.5) {
        ticks.push(Number(v.toFixed(2)));
      }
      if (lo <= 0 && hi >= 0 && !ticks.includes(0)) {
        ticks.push(0);
        ticks.sort((a, b) => a - b);
      }
      return { yDomain: [lo, hi] as [number, number], yTicks: ticks };
    }

    const lo = Math.floor(minVal);
    let hi = Math.ceil(maxVal);
    if (hi - lo < 2) hi = lo + 2;
    const step = hi - lo > 8 ? 2 : 1;
    const ticks: number[] = [];
    for (let v = lo; v <= hi; v += step) {
      ticks.push(v);
    }
    if (lo <= 0 && hi >= 0 && !ticks.includes(0)) {
      ticks.push(0);
      ticks.sort((a, b) => a - b);
    }
    return { yDomain: [lo, hi] as [number, number], yTicks: ticks };
  }, [chartData, tenorDataKey, showEuribor, showEstr, timeframe]);

  const selectedChartX = useMemo<number | null>(() => {
    if (chartData.length === 0) return null;
    const targetTs = dateToUtcMs(activeDate);
    const [minTs, maxTs] = xDomain;
    if (targetTs >= minTs && targetTs <= maxTs) {
      return targetTs;
    }
    return null;
  }, [chartData, activeDate, xDomain]);

  const tooltipSeries = useMemo<EditorialTooltipSeriesConfig[]>(() => {
    const items: EditorialTooltipSeriesConfig[] = [];
    if (showEuribor) {
      items.push({
        dataKey: tenorDataKey,
        label: `Euribor ${tenorUpper}`,
        color: EDITORIAL_CHART_COLORS.series1,
        decimals: 3,
      });
    }
    if (showEstr) {
      items.push({
        dataKey: 'estr',
        label: '€STR (овърнайт)',
        color: EDITORIAL_CHART_COLORS.series4,
        decimals: 2,
      });
    }
    return items;
  }, [showEuribor, showEstr, tenorDataKey, tenorUpper]);

  const legendItems: LegendPillItem[] = [
    {
      id: 'euribor',
      label: `Euribor ${tenorUpper}`,
      color: EDITORIAL_CHART_COLORS.series1,
      active: showEuribor,
      isLead: true,
    },
    {
      id: 'estr',
      label: '€STR',
      color: EDITORIAL_CHART_COLORS.series4,
      active: showEstr,
    },
    {
      id: 'spread',
      label: 'Спред',
      color: EDITORIAL_CHART_COLORS.bandSpread,
      active: showSpread && showEuribor && showEstr,
      swatchHeight: 8,
    },
  ];

  const handleToggleLegend = (id: string) => {
    if (id === 'euribor') {
      if (showEuribor && !showEstr) return;
      setShowEuribor(!showEuribor);
      return;
    }
    if (id === 'estr') {
      if (showEstr && !showEuribor) return;
      setShowEstr(!showEstr);
      return;
    }
    if (id === 'spread') {
      if (!showEuribor || !showEstr) {
        setShowEuribor(true);
        setShowEstr(true);
        setShowSpread(true);
      } else {
        setShowSpread(!showSpread);
      }
    }
  };

  const canStepPrev = activeMonthIndex > 0;
  const canStepNext =
    activeMonthIndex >= 0 && activeMonthIndex < monthlyEntries.length - 1;

  const handleStepPrev = () => {
    if (canStepPrev) {
      setSelectedDate(monthlyEntries[activeMonthIndex - 1].date);
    }
  };

  const handleStepNext = () => {
    if (canStepNext) {
      setSelectedDate(monthlyEntries[activeMonthIndex + 1].date);
    }
  };

  const handleResetFilters = () => {
    setSelectedMaturity('3m');
    setShowEuribor(true);
    setShowEstr(true);
    setShowSpread(true);
    setTimeframe('all');
    if (monthlyEntries.length > 0) {
      setSelectedDate(monthlyEntries[monthlyEntries.length - 1].date);
    } else {
      setSelectedDate('');
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'market');
    url.searchParams.set('date', activeDate);
    url.searchParams.set('maturity', selectedMaturity);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  // Dynamic narrative analysis (passes active maturity via context)
  const analysisParagraphs = useMemo(
    () =>
      generateDynamicAnalysis(displayData, 'market', {
        activeDate,
        focusArea: 'Еврозона',
        maturity: selectedMaturity,
      }),
    [displayData, activeDate, selectedMaturity]
  );

  return (
    <div className="le-module-container">
      {/* 1. Editorial Lead */}
      <ModuleLead
        kicker={`ПАЗАРНИ ЛИХВИ · ЕВРОЗОНА · ${formatMonthYearBg(activeDate, {
          uppercase: true,
        })}${usingMock ? ' · ДЕМО ДАННИ' : ''}`}
        title={leadHeadline}
        subtitle="Бенчмарковите лихви на паричния пазар в еврозоната — овърнайт €STR и Euribor по срочност — и надбавката за срочност между тях."
        rightSlot={
          <EditorialDateStepper
            label={formatMonthYearBg(activeDate)}
            canPrev={canStepPrev}
            canNext={canStepNext}
            onPrev={handleStepPrev}
            onNext={handleStepNext}
            prevAriaLabel="Предишен месец"
            nextAriaLabel="Следващ месец"
          />
        }
      />

      {/* 2. Key Figures Row (4 Open Cells: €STR, Euribor {tenor}, Spread, DFR) */}
      <FigureRow ariaLabel="Ключови стойности">
        <FigureCell
          label="€STR (овърнайт)"
          swatchColor={EDITORIAL_CHART_COLORS.series4}
          value={activeEstrVal !== null ? formatDecimal(activeEstrVal, 2) : '—'}
          unit={activeEstrVal !== null ? '%' : undefined}
          delta={
            estrMomDiff !== null ? <DeltaText diff={estrMomDiff} /> : undefined
          }
          description="Безрискова овърнайт котировка на ЕЦБ"
        />

        <FigureCell
          label={`Euribor ${tenorUpper}`}
          swatchColor={EDITORIAL_CHART_COLORS.series1}
          swatchHeight={4}
          value={
            activeEuriborVal !== null ? formatDecimal(activeEuriborVal, 3) : '—'
          }
          unit={activeEuriborVal !== null ? '%' : undefined}
          delta={
            euriborMomDiff !== null ? (
              <DeltaText diff={euriborMomDiff} />
            ) : undefined
          }
          description={`Междубанкова срочна лихва за ${maturityDesc}`}
        />

        <FigureCell
          label={`Спред Euribor ${tenorUpper} \u2212 €STR`}
          swatchColor={EDITORIAL_CHART_COLORS.bandSpread}
          swatchHeight={8}
          value={
            spreadEuriborEstrBps !== null
              ? formatBasisPoints(spreadEuriborEstrBps, {
                  signed: true,
                  includeUnit: false,
                })
              : '—'
          }
          unit={spreadEuriborEstrBps !== null ? ' б.т.' : undefined}
          delta={
            spreadMomDiffPp !== null ? (
              <DeltaText diff={spreadMomDiffPp} />
            ) : undefined
          }
          description={`Срочна надбавка над овърнайт за ${maturityDesc}`}
        />

        <FigureCell
          label="Депозитно улеснение (DFR)"
          swatchColor={EDITORIAL_CHART_COLORS.series2}
          value={activeDfrVal !== null ? formatDecimal(activeDfrVal, 2) : '—'}
          unit={activeDfrVal !== null ? '%' : undefined}
          delta={
            dfrMomDiff !== null ? <DeltaText diff={dfrMomDiff} /> : undefined
          }
          description={
            <>
              Официална депозитна лихва на ЕЦБ —{' '}
              <button
                type="button"
                onClick={() => onNavigateTab?.('ecb')}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: 0,
                  font: 'inherit',
                  color: 'var(--le-accent)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  cursor: 'pointer',
                }}
              >
                виж решенията
              </button>
            </>
          }
        />
      </FigureRow>

      {/* 3 & 4. Two-Column Historical Trend Chart + Term Structure Today */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '32px',
          alignItems: 'stretch',
        }}
      >
        {/* Left Column: Euribor & €STR Chart */}
        <section
          aria-label="Исторически тренд"
          style={{
            flex: '999 1 640px',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
            {/* Chart Header Row: H2 + Tenor SegmentedControl + PeriodPills */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <h2 className="le-h2">Euribor и €STR във времето</h2>
              <div style={{ flex: '1 1 auto' }} />
              <SegmentedControl
                ariaLabel="Срочност на Euribor"
                options={TENOR_OPTIONS}
                selectedId={selectedMaturity}
                onSelect={(id) => setSelectedMaturity(id as EuriborMaturity)}
              />
              <PeriodPills
                options={PERIOD_OPTIONS}
                selectedId={timeframe}
                onSelect={setTimeframe}
              />
            </div>

            {/* Legend Pills + Reset / Copy Link small text buttons */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px 16px',
              }}
            >
              <LegendPills items={legendItems} onToggle={handleToggleLegend} />

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={handleResetFilters}
                  style={{
                    minHeight: '40px',
                    padding: '0 10px',
                    border: 0,
                    background: 'transparent',
                    color: 'var(--le-text-muted)',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                >
                  Нулирай
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  style={{
                    minHeight: '40px',
                    padding: '0 10px',
                    border: 0,
                    background: 'transparent',
                    color: copied ? 'var(--le-accent)' : 'var(--le-text-muted)',
                    fontSize: '12px',
                    fontWeight: copied ? 600 : 500,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                >
                  {copied ? 'Линкът е копиран' : 'Копирай линк'}
                </button>
              </div>
            </div>

            {/* Chart Canvas Panel */}
            <div
              style={{
                background: 'var(--le-bg-panel)',
                border: '1px solid var(--le-rule-soft)',
                borderRadius: '4px',
                padding: '24px 20px 14px 8px',
                width: '100%',
                boxSizing: 'border-box',
                flex: '1 1 auto',
              }}
            >
              <EditorialChartBox height={340}>
                {(chartWidth, chartHeight) => (
                  <ComposedChart
                    width={chartWidth}
                    height={chartHeight}
                    data={chartData}
                    margin={{ top: 10, right: 12, left: 4, bottom: 6 }}
                  >
                    <CartesianGrid {...EDITORIAL_GRID_PROPS} />

                    <XAxis
                      dataKey="ts"
                      type="number"
                      scale="time"
                      domain={xDomain}
                      ticks={xTicks}
                      tick={EDITORIAL_AXIS_TICK_STYLE}
                      tickFormatter={(val) =>
                        formatMarketAxisTick(Number(val), timeframe)
                      }
                      tickLine={false}
                      axisLine={false}
                      dy={8}
                      minTickGap={36}
                    />

                    <YAxis
                      domain={yDomain}
                      ticks={yTicks}
                      tick={EDITORIAL_AXIS_TICK_STYLE}
                      tickFormatter={(val) => formatAxisPercent(Number(val), 2)}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                    />

                    {/* Dedicated 0% line */}
                    <ReferenceLine
                      y={0}
                      stroke={EDITORIAL_CHART_COLORS.zeroLine}
                      strokeWidth={1}
                    />

                    {/* Shaded Spread Band Euribor - €STR */}
                    {showSpread && showEuribor && showEstr && (
                      <Area
                        type="linear"
                        dataKey="spreadRange"
                        fill={EDITORIAL_CHART_COLORS.bandSpread}
                        fillOpacity={1}
                        stroke="none"
                        connectNulls={false}
                        activeDot={false}
                        isAnimationActive={false}
                        tooltipType="none"
                      />
                    )}

                    {/* Dashed Vertical Marker on Selected Month */}
                    {selectedChartX !== null && (
                      <ReferenceLine
                        x={selectedChartX}
                        stroke={EDITORIAL_CHART_COLORS.selectedMarker}
                        strokeDasharray="4 4"
                        strokeWidth={1}
                      />
                    )}

                    <Tooltip
                      content={
                        <EditorialChartTooltip
                          seriesConfig={tooltipSeries}
                          extraFooter={(row) => {
                            const eur = row[tenorDataKey];
                            const estr = row.estr;
                            if (!isFiniteNum(eur) || !isFiniteNum(estr)) {
                              return null;
                            }
                            const bps = Math.round((eur - estr) * 100);
                            return (
                              <span>
                                Спред:{' '}
                                {formatBasisPoints(bps, { signed: true })}
                              </span>
                            );
                          }}
                        />
                      }
                    />

                    {/* Secondary Series: €STR (2px) */}
                    {showEstr && (
                      <Line
                        type="linear"
                        dataKey="estr"
                        name="€STR (овърнайт)"
                        stroke={EDITORIAL_CHART_COLORS.series4}
                        strokeWidth={EDITORIAL_STROKE.secondary}
                        dot={false}
                        connectNulls={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}

                    {/* Lead Series: Euribor {selectedMaturity} (2.8px, rendered on top) */}
                    {showEuribor && (
                      <Line
                        type="linear"
                        dataKey={tenorDataKey}
                        name={`Euribor ${tenorUpper}`}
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
            </div>

            {/* Source Caption Row directly below chart (stays before Term Structure on mobile < 640px) */}
            <div
              style={{
                fontSize: '12px',
                color: 'var(--le-text-muted)',
              }}
            >
              {`Източник: ECB Data Portal / EMMI · към ${formatDateDdMmYyyy(activeDate)}`}
            </div>
        </section>

        {/* Right Column: Term Structure Today */}
        <div className="le-market-term-wrap">
          <TermStructurePanel
            estr={activeEstrVal}
            euribor1m={
              isFiniteNum(activeRow?.euribor1m) ? activeRow.euribor1m : null
            }
            euribor3m={
              isFiniteNum(activeRow?.euribor3m) ? activeRow.euribor3m : null
            }
            euribor6m={
              isFiniteNum(activeRow?.euribor6m) ? activeRow.euribor6m : null
            }
            euribor12m={
              isFiniteNum(activeRow?.euribor12m)
                ? activeRow.euribor12m
                : isFiniteNum(activeRow?.euribor1y)
                  ? activeRow.euribor1y
                  : null
            }
            selectedMaturity={selectedMaturity}
          />
        </div>
      </div>

      {/* 5. Editorial Narrative Analysis */}
      <div style={{ maxWidth: '820px' }}>
        <AnalysisBlock
          paragraphs={analysisParagraphs}
          footerActions={
            onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab('mortgages')}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: 0,
                  font: 'inherit',
                  color: 'var(--le-accent)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  cursor: 'pointer',
                }}
              >
                Как се пренася в ипотечните лихви →
              </button>
            ) : undefined
          }
        />
      </div>
    </div>
  );
}
