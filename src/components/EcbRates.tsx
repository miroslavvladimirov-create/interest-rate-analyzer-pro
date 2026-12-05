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
import { useTranslation } from 'react-i18next';
import { generateDynamicAnalysis } from '../utils/mathAnalysis';
import {
  formatDecimal,
  formatPercent,
  formatBasisPoints,
  formatMonthYearBg,
  formatDateDdMmYyyy,
  getDeltaDirection,
} from '../utils/formatDisplay';
import ModuleLead, { EditorialDateStepper } from './editorial/ModuleLead';
import { FigureRow, FigureCell } from './editorial/FigureRow';
import DeltaText from './editorial/DeltaText';
import LegendPills, { type LegendPillItem } from './editorial/LegendPills';
import PeriodPills, { type PeriodPillOption } from './editorial/PeriodPills';
import ChartPanel from './editorial/ChartPanel';
import PhaseRibbon, {
  type PhaseRibbonSegment,
  type PolicyPhaseKind,
} from './editorial/PhaseRibbon';
import AnalysisBlock from './editorial/AnalysisBlock';
import DecisionList, { type DecisionListItem } from './editorial/DecisionList';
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

// Authentic ECB interest rate historical dataset as fallback
const mockEcbHistory = [
  { date: '2022-07-27', dfr: 0.00, mro: 0.50, mlf: 0.75 },
  { date: '2022-09-14', dfr: 0.75, mro: 1.25, mlf: 1.50 },
  { date: '2022-11-02', dfr: 1.50, mro: 2.00, mlf: 2.25 },
  { date: '2022-12-21', dfr: 2.00, mro: 2.50, mlf: 2.75 },
  { date: '2023-02-08', dfr: 2.50, mro: 3.00, mlf: 3.25 },
  { date: '2023-03-22', dfr: 3.00, mro: 3.50, mlf: 3.75 },
  { date: '2023-05-10', dfr: 3.25, mro: 3.75, mlf: 4.00 },
  { date: '2023-06-21', dfr: 3.50, mro: 4.00, mlf: 4.25 },
  { date: '2023-08-02', dfr: 3.75, mro: 4.25, mlf: 4.50 },
  { date: '2023-09-20', dfr: 4.00, mro: 4.50, mlf: 4.75 },
  { date: '2024-06-12', dfr: 3.75, mro: 4.25, mlf: 4.50 },
  { date: '2024-09-18', dfr: 3.50, mro: 3.65, mlf: 3.90 },
  { date: '2024-10-23', dfr: 3.25, mro: 3.40, mlf: 3.65 },
  { date: '2024-12-18', dfr: 3.00, mro: 3.15, mlf: 3.40 },
  { date: '2025-02-05', dfr: 2.75, mro: 2.90, mlf: 3.15 },
  { date: '2025-03-12', dfr: 2.50, mro: 2.65, mlf: 2.90 },
  { date: '2025-04-23', dfr: 2.25, mro: 2.40, mlf: 2.65 },
  { date: '2025-06-11', dfr: 2.00, mro: 2.15, mlf: 2.40 },
  { date: '2026-06-17', dfr: 2.25, mro: 2.40, mlf: 2.65 },
];

interface EcbDecisionRecord {
  date: string;
  dfr: number | null;
  mro: number | null;
  mlf: number | null;
  prevDfr: number | null;
  prevMro: number | null;
  prevMlf: number | null;
}

interface PolicyPhaseSpan {
  startDate: string;
  endDate: string;
  label: string;
  kind: PolicyPhaseKind;
  isCurrent?: boolean;
}

function normalizeIsoDateStr(raw: string): string {
  const trimmed = String(raw || '').trim();
  const base = trimmed.includes('T') ? trimmed.split('T')[0] : trimmed;
  if (/^\d{4}-\d{2}$/.test(base)) return `${base}-01`;
  return base;
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function dateToUtcMs(dateStr: string): number {
  const norm = normalizeIsoDateStr(dateStr);
  const parts = norm.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(`${norm}T00:00:00Z`).getTime();
}

function formatTsAxisLabel(ts: number, period: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  if (period === '1y' || period === '2y') {
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${month}.${year}`;
  }
  return String(year);
}

function addMonthsUtcMs(dateStr: string, monthsToAdd: number): number {
  const parts = dateStr.split('-').map(Number);
  if (parts.length < 3) return dateToUtcMs(dateStr);
  return Date.UTC(parts[0], parts[1] - 1 + monthsToAdd, parts[2]);
}

function isAtLeastThreeMonths(startDate: string, endDate: string): boolean {
  return dateToUtcMs(endDate) >= addMonthsUtcMs(startDate, 3);
}

/**
 * Pure data-driven computation of monetary policy cycle phases:
 * - Cycle rule: "Затягане" starts at the first DFR hike and continues through the last DFR hike
 *   before the first DFR cut (holding periods inside the cycle remain part of it).
 *   "Облекчаване" — vice versa (first DFR cut through last DFR cut before the first DFR hike).
 * - "Отрицателни лихви": from the first record with DFR < 0 to the first record with DFR >= 0.
 *   Has priority: any cycle overlapping it is trimmed to its boundaries.
 * - Phases shorter than 3 months are excluded.
 */
function computePolicyPhasesFromData(
  chronologicalRows: any[],
  decisions: EcbDecisionRecord[]
): PolicyPhaseSpan[] {
  if (!chronologicalRows || chronologicalRows.length < 2) return [];

  // 1. Priority phase: "Отрицателни лихви" (first DFR < 0 to first DFR >= 0)
  const negativeSpans: PolicyPhaseSpan[] = [];
  let negStart: string | null = null;
  for (let i = 0; i < chronologicalRows.length; i++) {
    const row = chronologicalRows[i];
    const dfr = typeof row.dfr === 'number' ? row.dfr : null;
    if (dfr !== null && dfr < 0) {
      if (negStart === null) {
        negStart = String(row.date);
      }
    } else if (negStart !== null && dfr !== null && dfr >= 0) {
      negativeSpans.push({
        startDate: negStart,
        endDate: String(row.date),
        label: 'Отрицателни лихви',
        kind: 'negative',
      });
      negStart = null;
    }
  }
  if (negStart !== null) {
    const lastDate = String(chronologicalRows[chronologicalRows.length - 1]?.date || '');
    if (lastDate > negStart) {
      negativeSpans.push({
        startDate: negStart,
        endDate: lastDate,
        label: 'Отрицателни лихви',
        kind: 'negative',
      });
    }
  }

  // 2. Extract all non-zero DFR rate changes to form continuous tightening/easing cycles
  const dfrMoves: Array<{ date: string; dir: 'hike' | 'cut' }> = [];

  if (
    decisions.length >= 2 &&
    decisions[0].prevDfr === null &&
    typeof decisions[0].dfr === 'number' &&
    decisions[0].dfr <= 0.001 &&
    typeof decisions[1].dfr === 'number' &&
    decisions[1].dfr > decisions[0].dfr
  ) {
    dfrMoves.push({ date: decisions[0].date, dir: 'hike' });
  }

  for (const d of decisions) {
    if (typeof d.dfr !== 'number' || typeof d.prevDfr !== 'number') continue;
    const diff = d.dfr - d.prevDfr;
    if (Math.abs(diff) <= 0.0005) continue;
    dfrMoves.push({
      date: d.date,
      dir: diff > 0 ? 'hike' : 'cut',
    });
  }

  const lastDataDate = String(
    chronologicalRows[chronologicalRows.length - 1]?.date || ''
  );

  const rawCycles: PolicyPhaseSpan[] = [];
  let cycleStart: string | null = null;
  let cycleEnd: string | null = null;
  let cycleDir: 'hike' | 'cut' | null = null;

  const flushCycle = (isOpenEnded: boolean) => {
    if (cycleDir && cycleStart && cycleEnd) {
      if (isOpenEnded) {
        const ongoingEnd =
          lastDataDate && lastDataDate >= cycleStart ? lastDataDate : cycleEnd;
        rawCycles.push({
          startDate: cycleStart,
          endDate: ongoingEnd,
          label:
            cycleDir === 'hike'
              ? 'Затягане (текущо)'
              : 'Облекчаване (текущо)',
          kind: cycleDir === 'hike' ? 'tightening' : 'easing',
          isCurrent: true,
        });
      } else if (cycleStart < cycleEnd) {
        rawCycles.push({
          startDate: cycleStart,
          endDate: cycleEnd,
          label: cycleDir === 'hike' ? 'Затягане' : 'Облекчаване',
          kind: cycleDir === 'hike' ? 'tightening' : 'easing',
          isCurrent: false,
        });
      }
    }
    cycleStart = null;
    cycleEnd = null;
    cycleDir = null;
  };

  for (const move of dfrMoves) {
    if (move.dir === cycleDir) {
      // Same cycle continues across any intermediate holds up to this move
      cycleEnd = move.date;
    } else {
      flushCycle(false);
      cycleStart = move.date;
      cycleEnd = move.date;
      cycleDir = move.dir;
    }
  }
  flushCycle(true);

  // 3. Trim cycles against priority "Отрицателни лихви" spans
  let trimmedCycles: PolicyPhaseSpan[] = rawCycles;
  for (const neg of negativeSpans) {
    const nextList: PolicyPhaseSpan[] = [];
    for (const cyc of trimmedCycles) {
      if (cyc.endDate < neg.startDate || (cyc.endDate === neg.startDate && !cyc.isCurrent) || cyc.startDate >= neg.endDate) {
        // Disjoint
        nextList.push(cyc);
      } else {
        // Left piece before negative span
        if (cyc.startDate < neg.startDate) {
          nextList.push({
            startDate: cyc.startDate,
            endDate: neg.startDate,
            label: cyc.kind === 'tightening' ? 'Затягане' : 'Облекчаване',
            kind: cyc.kind,
            isCurrent: false,
          });
        }
        // Right piece after negative span
        if (cyc.endDate > neg.endDate) {
          nextList.push({
            startDate: neg.endDate,
            endDate: cyc.endDate,
            label: cyc.label,
            kind: cyc.kind,
            isCurrent: cyc.isCurrent,
          });
        }
      }
    }
    trimmedCycles = nextList;
  }

  // 4. Combine & filter out historical phases shorter than 3 months (rule does NOT apply to current cycle)
  const combined = [...negativeSpans, ...trimmedCycles]
    .filter((p) =>
      p.isCurrent
        ? p.startDate <= p.endDate
        : p.startDate < p.endDate && isAtLeastThreeMonths(p.startDate, p.endDate)
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return combined;
}

const TOOLTIP_SERIES: EditorialTooltipSeriesConfig[] = [
  {
    dataKey: 'mlf',
    label: 'Пределно кредитно (MLF)',
    color: EDITORIAL_CHART_COLORS.series3,
  },
  {
    dataKey: 'mro',
    label: 'Основна лихва (MRO)',
    color: EDITORIAL_CHART_COLORS.series1,
  },
  {
    dataKey: 'dfr',
    label: 'Депозитно улеснение (DFR)',
    color: EDITORIAL_CHART_COLORS.series2,
  },
];

export default function EcbRates({
  ratesData,
  setRatesData,
  onAskAi,
}: {
  ratesData: any[];
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>;
  onAskAi?: (query: string) => void;
}) {
  const { t } = useTranslation();
  void onAskAi;
  const [, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);

  // Fallback to mock data for instant display if cache is empty
  const displayData = ratesData.length > 0 ? ratesData : mockEcbHistory;

  // Filter states (preserving URL params if present)
  const [showMro, setShowMro] = useState<boolean>(() => {
    const view = new URLSearchParams(window.location.search).get('view');
    if (view === 'dfr' || view === 'mlf') return false;
    return true;
  });
  const [showDfr, setShowDfr] = useState<boolean>(() => {
    const view = new URLSearchParams(window.location.search).get('view');
    if (view === 'mro' || view === 'mlf') return false;
    return true;
  });
  const [showMlf, setShowMlf] = useState<boolean>(() => {
    const view = new URLSearchParams(window.location.search).get('view');
    if (view === 'dfr' || view === 'mro') return false;
    return true;
  });
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '5y', '3y', '2y'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('ecb_rates_data');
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
        console.error('Error parsing local rates data:', e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  // Sorted chronological copy for safe display computations (never mutates displayData)
  const chronologicalData = useMemo(() => {
    if (!displayData || displayData.length === 0) return [];
    return [...displayData]
      .filter(
        (r) =>
          r &&
          r.date &&
          Number.isFinite(dateToUtcMs(String(r.date))) &&
          (isFiniteNum(r.dfr) || isFiniteNum(r.mro) || isFiniteNum(r.mlf))
      )
      .map((r) => ({
        ...r,
        date: normalizeIsoDateStr(String(r.date)),
        dfr: isFiniteNum(r.dfr) ? r.dfr : null,
        mro: isFiniteNum(r.mro) ? r.mro : null,
        mlf: isFiniteNum(r.mlf) ? r.mlf : null,
      }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [displayData]);

  // Filter data based on selected timeframe, prepending a synthetic first point on the window's
  // start date carrying the last Governing Council decision strictly before the window so there is
  // never a vertical jump on the left edge of the chart.
  const filteredData = useMemo(() => {
    if (chronologicalData.length === 0) return [];
    if (timeframe === 'all') return chronologicalData;

    const latestDateStr =
      chronologicalData[chronologicalData.length - 1]?.date || '2026-06-19';
    const refMs = dateToUtcMs(latestDateStr);
    const refDate = new Date(refMs);
    let cutoffYear = refDate.getUTCFullYear();

    if (timeframe === '2y') cutoffYear -= 2;
    else if (timeframe === '3y') cutoffYear -= 3;
    else if (timeframe === '5y') cutoffYear -= 5;

    // Anchor window start to the 1st of the cutoff month; if a decision falls within 14 days
    // of that boundary (e.g. Sept 18 right after Sept 16), ensure at least 16 days of flat lead-in
    // so a rate change right near the cutoff never renders as a vertical drop glued to x = 0.
    let windowStartMs = Date.UTC(cutoffYear, refDate.getUTCMonth(), 1);
    const firstDecisionAfter = chronologicalData.find(
      (item) => dateToUtcMs(item.date) > windowStartMs
    );
    const minLeadMs = 16 * 24 * 60 * 60 * 1000;
    if (firstDecisionAfter) {
      const firstAfterMs = dateToUtcMs(firstDecisionAfter.date);
      if (firstAfterMs - windowStartMs < minLeadMs) {
        windowStartMs = firstAfterMs - minLeadMs;
      }
    }

    const startDt = new Date(windowStartMs);
    const windowStartStr = `${startDt.getUTCFullYear()}-${String(
      startDt.getUTCMonth() + 1
    ).padStart(2, '0')}-${String(startDt.getUTCDate()).padStart(2, '0')}`;

    const withinWindow = chronologicalData.filter(
      (item) => item.date >= windowStartStr
    );

    if (withinWindow.length === 0 || withinWindow[0].date > windowStartStr) {
      let priorRow: any = null;
      for (let i = chronologicalData.length - 1; i >= 0; i--) {
        if (chronologicalData[i].date < windowStartStr) {
          priorRow = chronologicalData[i];
          break;
        }
      }
      if (priorRow) {
        return [
          { ...priorRow, date: windowStartStr, isSyntheticAnchor: true },
          ...withinWindow,
        ];
      }
    }

    return withinWindow;
  }, [chronologicalData, timeframe]);

  // Extract all Governing Council rate-change decisions across the full chronological dataset
  const allDecisions = useMemo<EcbDecisionRecord[]>(() => {
    const rows: EcbDecisionRecord[] = [];
    for (let i = 0; i < chronologicalData.length; i++) {
      const cur = chronologicalData[i];
      const prev = i > 0 ? chronologicalData[i - 1] : null;
      const changed =
        !prev ||
        cur.dfr !== prev.dfr ||
        cur.mro !== prev.mro ||
        cur.mlf !== prev.mlf;
      if (changed) {
        rows.push({
          date: cur.date,
          dfr: typeof cur.dfr === 'number' ? cur.dfr : null,
          mro: typeof cur.mro === 'number' ? cur.mro : null,
          mlf: typeof cur.mlf === 'number' ? cur.mlf : null,
          prevDfr: prev && typeof prev.dfr === 'number' ? prev.dfr : null,
          prevMro: prev && typeof prev.mro === 'number' ? prev.mro : null,
          prevMlf: prev && typeof prev.mlf === 'number' ? prev.mlf : null,
        });
      }
    }
    return rows;
  }, [chronologicalData]);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const paramDate = new URLSearchParams(window.location.search).get('date');
    return paramDate || '';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    return new URLSearchParams(window.location.search).get('view') || 'corridor';
  });

  // Available decision dates for stepping (prev/next decision)
  const decisionDates = useMemo(() => allDecisions.map((d) => d.date), [allDecisions]);

  // Resolve active decision: if selectedDate matches or falls after a decision, pick that effective decision
  const activeDecisionIndex = useMemo(() => {
    if (allDecisions.length === 0) return -1;
    if (!selectedDate) return allDecisions.length - 1;
    const exactIdx = allDecisions.findIndex((d) => d.date === selectedDate);
    if (exactIdx >= 0) return exactIdx;

    // Find latest decision on or before selectedDate
    for (let i = allDecisions.length - 1; i >= 0; i--) {
      if (allDecisions[i].date <= selectedDate) return i;
    }
    return 0;
  }, [allDecisions, selectedDate]);

  const activeDecision =
    activeDecisionIndex >= 0
      ? allDecisions[activeDecisionIndex]
      : {
          date: '2026-06-17',
          dfr: 2.25,
          mro: 2.40,
          mlf: 2.65,
          prevDfr: 2.00,
          prevMro: 2.15,
          prevMlf: 2.40,
        };

  const activeDate = activeDecision.date;

  // Deltas vs previous Governing Council decision
  const dfrDelta =
    activeDecision.dfr !== null && activeDecision.prevDfr !== null
      ? activeDecision.dfr - activeDecision.prevDfr
      : null;
  const mroDelta =
    activeDecision.mro !== null && activeDecision.prevMro !== null
      ? activeDecision.mro - activeDecision.prevMro
      : null;
  const mlfDelta =
    activeDecision.mlf !== null && activeDecision.prevMlf !== null
      ? activeDecision.mlf - activeDecision.prevMlf
      : null;

  const corridorWidthBps =
    activeDecision.mlf !== null && activeDecision.dfr !== null
      ? Math.round((activeDecision.mlf - activeDecision.dfr) * 100)
      : null;

  const prevCorridorWidthBps =
    activeDecision.prevMlf !== null && activeDecision.prevDfr !== null
      ? Math.round((activeDecision.prevMlf - activeDecision.prevDfr) * 100)
      : null;

  const corridorWidthDeltaPp =
    corridorWidthBps !== null && prevCorridorWidthBps !== null
      ? (corridorWidthBps - prevCorridorWidthBps) / 100
      : null;

  // DFR vs 12 months earlier (step-after effective rate 1 year prior to activeDate)
  const dfrYoyDiff = useMemo(() => {
    if (activeDecision.dfr === null || chronologicalData.length === 0) return null;
    const parts = activeDate.split('-');
    if (parts.length < 3) return null;
    const oneYearAgoStr = `${Number(parts[0]) - 1}-${parts[1]}-${parts[2]}`;

    let effectivePriorDfr: number | null = null;
    for (let i = chronologicalData.length - 1; i >= 0; i--) {
      const r = chronologicalData[i];
      if (r.date <= oneYearAgoStr && typeof r.dfr === 'number') {
        effectivePriorDfr = r.dfr;
        break;
      }
    }

    if (effectivePriorDfr === null) return null;
    return activeDecision.dfr - effectivePriorDfr;
  }, [activeDecision.dfr, activeDate, chronologicalData]);

  // Dynamic data-driven Lead Headline (Step 4.1)
  const leadHeadline = useMemo(() => {
    const valStr = formatDecimal(activeDecision.dfr);
    const dir = getDeltaDirection(dfrDelta);
    if (dir === 'up') {
      return `ЕЦБ повиши депозитната лихва до ${valStr}%`;
    }
    if (dir === 'down') {
      return `ЕЦБ понижи депозитната лихва до ${valStr}%`;
    }
    return `ЕЦБ запази депозитната лихва на ${valStr}%`;
  }, [activeDecision.dfr, dfrDelta]);

  // Chart data enriched with numeric UTC timestamp (`ts`) for true time-proportional X-axis
  // and `corridorRange` [dfr, mlf] for Recharts 3 range Area
  const chartData = useMemo(() => {
    const base = filteredData
      .map((item) => {
        const ts = dateToUtcMs(String(item.date));
        return {
          ...item,
          ts,
          corridorRange:
            isFiniteNum(item.dfr) && isFiniteNum(item.mlf)
              ? [item.dfr, item.mlf]
              : null,
        };
      })
      .filter((item) => Number.isFinite(item.ts));

    if (base.length > 0) {
      const last = base[base.length - 1];
      const padMs = 45 * 24 * 60 * 60 * 1000;
      base.push({
        ...last,
        ts: last.ts + padMs,
      });
    }

    return base;
  }, [filteredData]);

  const xDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 1];
    return [chartData[0].ts, chartData[chartData.length - 1].ts];
  }, [chartData]);

  const xTicks = useMemo<number[]>(() => {
    if (chartData.length < 2) return [];
    const [minTs, maxTs] = xDomain;
    const startYear = new Date(minTs).getUTCFullYear();
    const endYear = new Date(maxTs).getUTCFullYear();
    const yearSpan = endYear - startYear;

    if (timeframe === '2y') {
      const ticks: number[] = [];
      let y = startYear;
      let m = new Date(minTs).getUTCMonth();
      // Align to quarter / half-year boundaries
      m = Math.ceil(m / 6) * 6;
      if (m >= 12) {
        m = 0;
        y += 1;
      }
      while (true) {
        const t = Date.UTC(y, m, 1);
        if (t > maxTs) break;
        if (t >= minTs) ticks.push(t);
        m += 6;
        if (m >= 12) {
          m -= 12;
          y += 1;
        }
      }
      return ticks;
    }

    const stepYears = yearSpan > 18 ? 4 : yearSpan > 9 ? 2 : 1;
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

  // Y-axis domain rounded cleanly to integer percent bounds (like mock-ecb-rates.html)
  const yDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [-1, 5];
    let minVal = 0;
    let maxVal = 4;
    for (const row of chartData) {
      if (showDfr && typeof row.dfr === 'number') {
        minVal = Math.min(minVal, row.dfr);
        maxVal = Math.max(maxVal, row.dfr);
      }
      if (showMro && typeof row.mro === 'number') {
        minVal = Math.min(minVal, row.mro);
        maxVal = Math.max(maxVal, row.mro);
      }
      if (showMlf && typeof row.mlf === 'number') {
        minVal = Math.min(minVal, row.mlf);
        maxVal = Math.max(maxVal, row.mlf);
      }
    }
    const lo = Math.floor(minVal);
    let hi = Math.ceil(maxVal);
    if (hi - lo < 2) hi = lo + 2;
    return [lo, hi];
  }, [chartData, showDfr, showMro, showMlf]);

  const yTicks = useMemo(() => {
    const [lo, hi] = yDomain;
    const ticks: number[] = [];
    const step = hi - lo > 7 ? 2 : 1;
    for (let v = lo; v <= hi; v += step) {
      ticks.push(v);
    }
    if (!ticks.includes(0) && lo <= 0 && hi >= 0) {
      ticks.push(0);
      ticks.sort((a, b) => a - b);
    }
    return ticks;
  }, [yDomain]);

  // Compute policy phases from data and clip to visible chartData
  const allPolicyPhases = useMemo(
    () => computePolicyPhasesFromData(chronologicalData, allDecisions),
    [chronologicalData, allDecisions]
  );

  const visiblePhases = useMemo<PhaseRibbonSegment[]>(() => {
    if (chartData.length < 2) return [];
    const [minTs, maxTs] = xDomain;
    const result: PhaseRibbonSegment[] = [];

    for (const span of allPolicyPhases) {
      const x1 = Math.max(dateToUtcMs(span.startDate), minTs);
      const rawX2 = span.isCurrent ? maxTs : dateToUtcMs(span.endDate);
      const x2 = Math.min(rawX2, maxTs);
      if (x2 > x1) {
        result.push({
          x1,
          x2,
          startDate: span.startDate,
          endDate: span.endDate,
          label: span.label,
          kind: span.kind,
        });
      }
    }

    return result;
  }, [allPolicyPhases, chartData, xDomain]);

  // Find x timestamp in visible domain for the dashed selected decision marker
  const selectedChartX = useMemo<number | null>(() => {
    if (chartData.length === 0) return null;
    const targetTs = dateToUtcMs(activeDate);
    const [minTs, maxTs] = xDomain;
    if (targetTs >= minTs && targetTs <= maxTs) {
      return targetTs;
    }
    return null;
  }, [chartData, activeDate, xDomain]);

  // Existing AI narrative generator synced to the selected Governing Council decision
  const analysisParagraphs = useMemo(
    () => generateDynamicAnalysis(displayData, 'ecb', { activeDate }),
    [displayData, activeDate]
  );

  // Latest 9 Governing Council decisions for DFR (Step 4.5)
  const latestDecisionItems = useMemo<DecisionListItem[]>(() => {
    const dfrDecisions = allDecisions.filter(
      (d, idx) =>
        idx === 0 ||
        (d.dfr !== null && d.prevDfr !== null && Math.abs(d.dfr - d.prevDfr) > 0.0005)
    );
    const pool = dfrDecisions.length > 0 ? dfrDecisions : allDecisions;
    const slice = pool.slice(-9).reverse();

    // Detect duplicate Month+Year labels so two decisions in the same month remain distinguishable
    const monthCounts: Record<string, number> = {};
    for (const d of slice) {
      const mLabel = formatMonthYearBg(d.date);
      monthCounts[mLabel] = (monthCounts[mLabel] || 0) + 1;
    }

    return slice.map((d) => {
      const baseLabel = formatMonthYearBg(d.date);
      const dayPart = d.date.split('-')[2];
      const label =
        monthCounts[baseLabel] > 1 && dayPart
          ? `${parseInt(dayPart, 10)} ${baseLabel}`
          : baseLabel;

      const diff =
        d.dfr !== null && d.prevDfr !== null ? d.dfr - d.prevDfr : null;

      return {
        id: d.date,
        label,
        deltaDiff: diff,
        valueText: formatPercent(d.dfr),
        isSelected: d.date === activeDate,
      };
    });
  }, [allDecisions, activeDate]);

  // HTML Legend Pills (Step 3 & Step 4.3)
  const legendItems: LegendPillItem[] = [
    {
      id: 'mlf',
      label: 'MLF',
      color: EDITORIAL_CHART_COLORS.series3,
      active: showMlf,
    },
    {
      id: 'mro',
      label: 'MRO',
      color: EDITORIAL_CHART_COLORS.series1,
      active: showMro,
      isLead: true,
    },
    {
      id: 'dfr',
      label: 'DFR',
      color: EDITORIAL_CHART_COLORS.series2,
      active: showDfr,
    },
  ];

  const handleToggleSeries = (id: string) => {
    let nextMro = showMro;
    let nextDfr = showDfr;
    let nextMlf = showMlf;

    if (id === 'mro') nextMro = !showMro;
    if (id === 'dfr') nextDfr = !showDfr;
    if (id === 'mlf') nextMlf = !showMlf;

    // Prevent turning off all three series simultaneously
    if (!nextMro && !nextDfr && !nextMlf) return;

    setShowMro(nextMro);
    setShowDfr(nextDfr);
    setShowMlf(nextMlf);

    if (nextMro && nextDfr && nextMlf) setSelectedCategory('corridor');
    else if (nextDfr && !nextMro && !nextMlf) setSelectedCategory('dfr');
    else if (nextMro && !nextDfr && !nextMlf) setSelectedCategory('mro');
    else if (nextMlf && !nextMro && !nextDfr) setSelectedCategory('mlf');
  };

  const periodOptions: PeriodPillOption[] = useMemo(
    () => [
      { id: '2y', label: '2 години' },
      { id: '5y', label: '5 години' },
      { id: 'all', label: t('ecb.chart.timeframe.all') || 'Всички' },
    ],
    [t]
  );

  const handleResetFilters = () => {
    setSelectedCategory('corridor');
    setShowMro(true);
    setShowDfr(true);
    setShowMlf(true);
    setTimeframe('all');
    if (decisionDates.length > 0) {
      setSelectedDate(decisionDates[decisionDates.length - 1]);
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'ecb');
    url.searchParams.set('date', activeDate);
    url.searchParams.set('view', selectedCategory);
    navigator.clipboard.writeText(url.toString());
  };

  const canStepPrev = activeDecisionIndex > 0;
  const canStepNext =
    activeDecisionIndex >= 0 && activeDecisionIndex < allDecisions.length - 1;

  const handleStepPrev = () => {
    if (canStepPrev) {
      setSelectedDate(allDecisions[activeDecisionIndex - 1].date);
    }
  };

  const handleStepNext = () => {
    if (canStepNext) {
      setSelectedDate(allDecisions[activeDecisionIndex + 1].date);
    }
  };

  return (
    <div className="le-module-container">
      {/* 1. Editorial Lead */}
      <ModuleLead
        kicker={`ПАРИЧНА ПОЛИТИКА НА ЕЦБ · ${formatMonthYearBg(activeDate, {
          uppercase: true,
        })}${usingMock ? ' · ДЕМО ДАННИ' : ''}`}
        title={leadHeadline}
        subtitle="Официалните лихви на Европейската централна банка задават коридора, в който се движат пазарните лихви — и оттам цената на кредита и доходността на депозитите."
        rightSlot={
          <EditorialDateStepper
            label={formatMonthYearBg(activeDate)}
            canPrev={canStepPrev}
            canNext={canStepNext}
            onPrev={handleStepPrev}
            onNext={handleStepNext}
            prevAriaLabel="Предишно решение"
            nextAriaLabel="Следващо решение"
          />
        }
      />

      {/* 2. Key Figures Row (4 Open Cells: DFR, MRO, MLF, Corridor Width) */}
      <FigureRow ariaLabel="Ключови стойности">
        <FigureCell
          label="Депозитно улеснение (DFR)"
          swatchColor={EDITORIAL_CHART_COLORS.series2}
          value={formatDecimal(activeDecision.dfr)}
          unit="%"
          delta={<DeltaText diff={dfrDelta} />}
        />

        <FigureCell
          label="Основно рефинансиране (MRO)"
          swatchColor={EDITORIAL_CHART_COLORS.series1}
          swatchHeight={4}
          value={formatDecimal(activeDecision.mro)}
          unit="%"
          delta={<DeltaText diff={mroDelta} />}
        />

        <FigureCell
          label="Пределно кредитно (MLF)"
          swatchColor={EDITORIAL_CHART_COLORS.series3}
          value={formatDecimal(activeDecision.mlf)}
          unit="%"
          delta={<DeltaText diff={mlfDelta} />}
        />

        <FigureCell
          label="Ширина на коридора"
          swatchColor={EDITORIAL_CHART_COLORS.seriesNeutral}
          value={corridorWidthBps !== null ? String(corridorWidthBps) : '—'}
          unit=" б.т."
          delta={
            corridorWidthDeltaPp !== null &&
            Math.abs(corridorWidthDeltaPp) > 0.0005 ? (
              <span>
                <DeltaText diff={corridorWidthDeltaPp} />{' '}
                <span
                  className="le-mono"
                  style={{
                    fontFamily: 'var(--le-font-mono)',
                    fontSize: '12px',
                    color: 'var(--le-text-muted)',
                  }}
                >
                  · MLF − DFR
                </span>
              </span>
            ) : (
              <DeltaText staticText="MLF − DFR" />
            )
          }
        />
      </FigureRow>

      {/* 3. Corridor Step Chart */}
      <ChartPanel
        ariaLabel="Графика на лихвения коридор"
        title="Коридорът на ЕЦБ във времето"
        legendSlot={
          <LegendPills items={legendItems} onToggle={handleToggleSeries} />
        }
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
        periodSlot={
          <PeriodPills
            options={periodOptions}
            selectedId={timeframe}
            onSelect={setTimeframe}
          />
        }
        aboveChartSlot={
          <PhaseRibbon domain={xDomain} segments={visiblePhases} />
        }
        captionLeft="Засенчено синьо: коридор DFR–MLF. Лентата отгоре: фази на паричната политика."
        sourceRight={`Източник: ECB Data Portal · към ${formatDateDdMmYyyy(activeDate)}`}
      >
        <EditorialChartBox height={360}>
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
                tickFormatter={(val) => formatTsAxisLabel(Number(val), timeframe)}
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

              {/* Shaded Corridor Band DFR–MLF */}
              {showDfr && showMlf && (
                <Area
                  type="stepAfter"
                  dataKey="corridorRange"
                  fill={EDITORIAL_CHART_COLORS.bandCorridor}
                  fillOpacity={1}
                  stroke="none"
                  activeDot={false}
                  isAnimationActive={false}
                  tooltipType="none"
                />
              )}

              {/* Dashed Vertical Marker on Selected Decision */}
              {selectedChartX && (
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
                    seriesConfig={TOOLTIP_SERIES.filter(
                      (s) =>
                        (s.dataKey === 'mro' && showMro) ||
                        (s.dataKey === 'dfr' && showDfr) ||
                        (s.dataKey === 'mlf' && showMlf)
                    )}
                    extraFooter={(row) => {
                      const corridorLine =
                        typeof row.mlf === 'number' && typeof row.dfr === 'number'
                          ? `Коридор: ${formatBasisPoints(
                              Math.round((row.mlf - row.dfr) * 100)
                            )}`
                          : null;
                      const mbrLine =
                        showMro && row.mroSource === 'MBR'
                          ? 'MRO: минимална лихва при търгове с променлива лихва (2000–2008)'
                          : null;

                      if (!corridorLine && !mbrLine) return null;

                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {corridorLine && <span>{corridorLine}</span>}
                          {mbrLine && (
                            <span
                              style={{
                                fontFamily: 'var(--le-font-sans)',
                                fontSize: '11px',
                                lineHeight: 1.35,
                                color: 'var(--le-text-muted)',
                                maxWidth: '240px',
                                whiteSpace: 'normal',
                              }}
                            >
                              {mbrLine}
                            </span>
                          )}
                        </div>
                      );
                    }}
                  />
                }
              />

              {/* Step-after Official ECB Series (MRO is lead 2.8px, rendered on top) */}
              {showMlf && (
                <Line
                  type="stepAfter"
                  dataKey="mlf"
                  name="Пределно кредитно (MLF)"
                  stroke={EDITORIAL_CHART_COLORS.series3}
                  strokeWidth={EDITORIAL_STROKE.secondary}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              )}

              {showDfr && (
                <Line
                  type="stepAfter"
                  dataKey="dfr"
                  name="Депозитно улеснение (DFR)"
                  stroke={EDITORIAL_CHART_COLORS.series2}
                  strokeWidth={EDITORIAL_STROKE.secondary}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              )}

              {showMro && (
                <Line
                  type="stepAfter"
                  dataKey="mro"
                  name="Основна лихва (MRO)"
                  stroke={EDITORIAL_CHART_COLORS.series1}
                  strokeWidth={EDITORIAL_STROKE.lead}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          )}
        </EditorialChartBox>
      </ChartPanel>

      {/* 4 & 5. Two-Column Editorial Analysis + Governing Council Decision List */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '36px 48px',
          alignItems: 'flex-start',
        }}
      >
        <AnalysisBlock
          paragraphs={analysisParagraphs}
          facts={[
            {
              label: 'Промяна при решението',
              value: <DeltaText diff={dfrDelta} fontSize="15px" />,
            },
            {
              label: 'Ширина на коридора',
              value: formatBasisPoints(corridorWidthBps),
            },
            {
              label: 'DFR спрямо 12 м. по-рано',
              value:
                dfrYoyDiff !== null ? (
                  <DeltaText diff={dfrYoyDiff} fontSize="15px" />
                ) : (
                  '—'
                ),
            },
          ]}
        />

        <DecisionList
          heading="РЕШЕНИЯ НА УС ЗА DFR"
          items={latestDecisionItems}
          onSelect={(dateId) => setSelectedDate(dateId)}
        />
      </div>
    </div>
  );
}
