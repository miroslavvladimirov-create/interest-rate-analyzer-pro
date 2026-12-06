import { Fragment, useState, useMemo, useEffect } from 'react';
import ModuleLead, { EditorialDateStepper } from './editorial/ModuleLead';
import SegmentedControl from './editorial/SegmentedControl';
import RankList from './editorial/RankList';
import ZScoreBarList from './editorial/ZScoreBarList';
import EditorialCountrySelect, { type EditorialCountryItem } from './editorial/EditorialCountrySelect';
import PeriodPills from './editorial/PeriodPills';
import { FigureRow, FigureCell } from './editorial/FigureRow';
import DeltaText from './editorial/DeltaText';
import ChartPanel from './editorial/ChartPanel';
import {
  EditorialChartBox,
  EditorialChartTooltip,
  EDITORIAL_CHART_COLORS,
  EDITORIAL_GRID_PROPS,
  EDITORIAL_AXIS_TICK_STYLE,
  computeEvenYAxis,
  formatAxisPercent,
} from './editorial/chartTheme';
import {
  formatDecimal,
  formatSignedDecimal,
  formatPercent,
  formatMonthYearBg as formatEditorialMonthYearBg,
} from '../utils/formatDisplay';
import { ComposedChart, Area, LineChart, Line, ReferenceLine, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { 
  change, movingAverage, movingStdDev, zScore, calcSpreadSeries
} from '../utils/mathModels';

const countryNamesBg: Record<string, string> = {
  BG: 'България',
  U2: 'Еврозона',
  EZ: 'Еврозона',
  DE: 'Германия',
  FR: 'Франция',
  IT: 'Италия',
  ES: 'Испания',
  NL: 'Нидерландия',
  BE: 'Белгия',
  AT: 'Австрия',
  GR: 'Гърция',
  PT: 'Португалия',
  FI: 'Финландия',
  IE: 'Ирландия',
  SK: 'Словакия',
  SI: 'Словения',
  HR: 'Хърватия',
  LT: 'Литва',
  LV: 'Латвия',
  EE: 'Естония',
  CY: 'Кипър',
  LU: 'Люксембург',
  MT: 'Малта',
  'Еврозона': 'Еврозона',
  'България': 'България'
};

const getCountryNameBg = (code: string) => countryNamesBg[code] || code;

const formatMonthYearBg = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length < 2) return dateStr;
  
  const year = parts[0];
  const monthNum = parseInt(parts[1], 10);
  
  const monthsBg = [
    'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
    'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
  ];
  
  if (monthNum >= 1 && monthNum <= 12) {
    return `${monthsBg[monthNum - 1]} ${year} г.`;
  }
  return dateStr;
};



interface QuantitativeAnalysisProps {
  depositRatesData: any[];
  mortgageRatesData: any[];
}

type SubTab = 'deposits' | 'consumer' | 'mortgages' | 'econometrics' | 'convergence';
type ViewMode = 'absolute' | 'premiums';

export default function QuantitativeAnalysis({ 
  depositRatesData, 
  mortgageRatesData 
}: QuantitativeAnalysisProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('deposits');
  const [viewMode, setViewMode] = useState<ViewMode>('absolute');
  const [selectedMaturity, setSelectedMaturity] = useState<string>('upTo1y');
  const [convergenceCountry, setConvergenceCountry] = useState<string>('BG');
  const [convergenceMaturity, setConvergenceMaturity] = useState<string>('upTo1y');
  const [convergenceDatasetType, setConvergenceDatasetType] = useState<'deposits' | 'mortgages'>('deposits');
  const [convergenceTimeRange, setConvergenceTimeRange] = useState<'1y' | '3y' | '5y' | 'max'>('max');
  const [selectedMaturitySpread, setSelectedMaturitySpread] = useState<'2y_vs_upTo1y' | '1y_vs_upTo1y' | '2y_vs_over1y'>('2y_vs_upTo1y');
  const [convergenceChartType, setConvergenceChartType] = useState<'rates' | 'sigma' | 'zscores'>('rates');
  const [dotPlotMode, setDotPlotMode] = useState<'current' | '12m' | 'both'>('current');
  const [matrixSortBy, setMatrixSortBy] = useState<'level' | 'proximity'>('level');
  const [tableSortKey, setTableSortKey] = useState<string>('proximityRank');
  const [tableSortOrder, setTableSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedGridMetric, setSelectedGridMetric] = useState<string>('current');

  useEffect(() => {
    if (viewMode === 'absolute') {
      setSelectedGridMetric('current');
    } else {
      setSelectedGridMetric('tp_2y_vs_upTo1y_curr');
    }
  }, [viewMode]);

  useEffect(() => {
    const isMortgageView =
      activeSubTab === 'mortgages' ||
      (activeSubTab === 'convergence' && convergenceDatasetType === 'mortgages');
    if (isMortgageView && viewMode !== 'absolute') {
      setViewMode('absolute');
    }
  }, [activeSubTab, convergenceDatasetType, viewMode]);


  // State for reference date
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const getMaturityLabelUpper = (maturity: string, mode: ViewMode) => {
    if (mode === 'premiums') return 'МАТУРИТЕТНИ СПРЕДОВЕ';
    switch (maturity) {
      case 'upTo1y':
        return 'ДО 1 Г.';
      case 'over1y':
        return '1–2 Г.';
      case 'over2y':
        return 'НАД 2 Г.';
      case '1to5y':
        return '1–5 Г.';
      case '5to10y':
        return '5–10 Г.';
      case 'over10y':
        return 'НАД 10 Г.';
      case 'composite':
        return 'КОМПОЗИТЕН ИНДЕКС';
      case 'growth':
        return 'ГОДИШЕН РЪСТ';
      default:
        return maturity.toUpperCase();
    }
  };

  const handleResetQuant = () => {
    setActiveSubTab('deposits');
    setSelectedMaturity('upTo1y');
    setViewMode('absolute');
    if (sortedDates.length > 0) {
      setSelectedDate(sortedDates[0]);
    }
  };

  const handleCopyLinkQuant = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'quant');
    url.searchParams.set('sub', activeSubTab);
    url.searchParams.set('date', selectedDate);
    navigator.clipboard.writeText(url.toString());
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const renderTopControls = () => {
    const monthUpper = formatEditorialMonthYearBg(selectedDate, { uppercase: true });
    if (activeSubTab === 'deposits' || activeSubTab === 'mortgages') {
      const subLabel = activeSubTab === 'deposits' ? 'ДЕПОЗИТИ' : 'ИПОТЕКИ';
      const titleWord = activeSubTab === 'deposits' ? 'депозити' : 'ипотеки';
      return (
        <ModuleLead
          kicker={`КОЛИЧЕСТВЕНИ МОДЕЛИ · ${subLabel} · ${getMaturityLabelUpper(selectedMaturity, viewMode)} · ${monthUpper}`}
          title={`Спредове по ${titleWord} в еврозоната`}
          subtitle="Нива, изменения, волатилност, Z-score и спредове спрямо еврозоната за всяка държава — за избрания вид продукт и срок."
        />
      );
    }

    if (activeSubTab === 'consumer' || activeSubTab === 'econometrics') {
      return (
        <ModuleLead
          kicker={`КОЛИЧЕСТВЕНИ МОДЕЛИ · ${activeSubTab === 'consumer' ? 'ПОТРЕБИТЕЛСКИ' : 'ИКОНОМЕТРИЯ'}`}
          title={activeSubTab === 'consumer' ? 'Потребителски кредити' : 'Иконометрични модели'}
          subtitle="Нива, изменения, волатилност, Z-score и спредове спрямо еврозоната за всяка държава — за избрания вид продукт и срок."
        />
      );
    }

    return (
      <ModuleLead
        kicker={`КОЛИЧЕСТВЕНИ МОДЕЛИ · КОНВЕРГЕНЦИЯ · ${convergenceDatasetType === 'deposits' ? 'ДЕПОЗИТИ' : 'КРЕДИТИ'} · ${monthUpper}`}
        title={`Конвергенция на ${getCountryNameBg(convergenceCountry || 'BG')} с еврозоната`}
        subtitle="Проследяване на лихвената конвергенция и динамиката на лихвените криви спрямо Еврозоната"
      />
    );
  };  // Extract relevant dataset based on tab, with fallback to mock data if empty
  const rawDataset = activeSubTab === 'deposits' ? depositRatesData : 
                     activeSubTab === 'mortgages' ? mortgageRatesData : 
                     activeSubTab === 'convergence' ? (convergenceDatasetType === 'deposits' ? depositRatesData : mortgageRatesData) :
                     [];
  const activeDataset = rawDataset && rawDataset.length > 0 ? rawDataset : [];

  const getRateFieldPrefix = (isMortgage: boolean, maturity: string) =>
    isMortgage ? `interest_${maturity}_` : `${maturity}_`;

  // Extract all unique dates in active dataset where the active indicator has valid data, sorted descending
  const sortedDates = useMemo(() => {
    if (!activeDataset || activeDataset.length === 0) return [];
    
    let validRows = activeDataset;
    if (activeSubTab === 'convergence') {
      const pfx = getRateFieldPrefix(convergenceDatasetType === 'mortgages', convergenceMaturity);
      validRows = activeDataset.filter(r => {
        const bgVal = r[`${pfx}BG`];
        const ezVal = r[`${pfx}U2`];
        return (bgVal !== undefined && bgVal !== null && bgVal !== '') ||
               (ezVal !== undefined && ezVal !== null && ezVal !== '');
      });
    } else if (activeSubTab === 'deposits' || activeSubTab === 'mortgages') {
      const pfx = getRateFieldPrefix(activeSubTab === 'mortgages', selectedMaturity);
      validRows = activeDataset.filter(r => {
        const bgVal = r[`${pfx}BG`];
        const ezVal = r[`${pfx}U2`];
        return (bgVal !== undefined && bgVal !== null && bgVal !== '') ||
               (ezVal !== undefined && ezVal !== null && ezVal !== '');
      });
    }

    const dates = validRows.map(r => r.date).filter(Boolean);
    return [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  }, [activeDataset, activeSubTab, convergenceDatasetType, convergenceMaturity, selectedMaturity]);

  
  // Set default selected date: if selectedDate is not available in the new tab/indicator,
  // pick the closest earlier available month (d <= selectedDate).
  useEffect(() => {
    if (sortedDates.length > 0) {
      if (!selectedDate) {
        setSelectedDate(sortedDates[0]);
      } else if (!sortedDates.includes(selectedDate)) {
        const closestEarlier = sortedDates.find(d => d <= selectedDate);
        if (closestEarlier) {
          setSelectedDate(closestEarlier);
        } else {
          setSelectedDate(sortedDates[sortedDates.length - 1]);
        }
      }
    }
  }, [sortedDates, selectedDate]);

  // Filter/slice the dataset up to the selected date
  const filteredDataset = useMemo(() => {
    if (!selectedDate || !activeDataset || activeDataset.length === 0) return activeDataset;
    return activeDataset.filter(row => row.date <= selectedDate);
  }, [activeDataset, selectedDate]);

  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [aiAnalysisResult, setAiAnalysisResult] = useState<string>('');
  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [aiAnalysisError, setAiAnalysisError] = useState<string | null>(null);
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  useEffect(() => {
    setAiAnalysisResult('');
    setAiAnalysisError(null);
  }, [activeSubTab, selectedDate, selectedMaturity, viewMode]);

  // Data processing
  const processedGrid = useMemo(() => {
    if (!filteredDataset || filteredDataset.length === 0) return null;

    // 1. Detect all available countries for the selected maturity
    const prefix = getRateFieldPrefix(activeSubTab === 'mortgages', selectedMaturity);
    const countriesSet = new Set<string>();
    filteredDataset.forEach(row => {
      Object.keys(row).forEach(k => {
        if (k.startsWith(prefix)) {
          const countryCode = k.replace(prefix, '');
          if (countryCode && 
              !countryCode.includes('EMPTY') && 
              !countryCode.includes('empty') && 
              !countryCode.startsWith('_') && 
              !countryCode.includes('volume') &&
              !countryCode.includes('vol') &&
              countryCode !== 'date' &&
              countryCode.length >= 2) {
            countriesSet.add(countryCode);
          }
        }
      });
    });
    
    // Sort countries: U2 first, BG second, rest alphabetical
    const allCountries = Array.from(countriesSet).sort((a, b) => {
      if (a === 'U2' || a === 'Еврозона') return -1;
      if (b === 'U2' || b === 'Еврозона') return 1;
      if (a === 'BG' || a === 'България') return -1;
      if (b === 'BG' || b === 'България') return 1;
      return a.localeCompare(b);
    });

    if (allCountries.length === 0) return null;

    // 2. Build time series for each country across all maturities
    const seriesByCountry: Record<string, number[]> = {};
    const upTo1ySeriesByCountry: Record<string, number[]> = {};
    const over1ySeriesByCountry: Record<string, number[]> = {};
    const over2ySeriesByCountry: Record<string, number[]> = {};

    allCountries.forEach(c => { 
      seriesByCountry[c] = []; 
      upTo1ySeriesByCountry[c] = [];
      over1ySeriesByCountry[c] = [];
      over2ySeriesByCountry[c] = [];
    });
    
    filteredDataset.forEach(row => {
      allCountries.forEach(c => {
        const val = row[`${prefix}${c}`];
        seriesByCountry[c].push(val !== undefined && !isNaN(val) ? val : 0);
        
        const valUpTo = row[`upTo1y_${c}`];
        const valOver1 = row[`over1y_${c}`];
        const valOver2 = row[`over2y_${c}`];
        
        upTo1ySeriesByCountry[c].push(valUpTo !== undefined && !isNaN(valUpTo) ? valUpTo : 0);
        over1ySeriesByCountry[c].push(valOver1 !== undefined && !isNaN(valOver1) ? valOver1 : 0);
        over2ySeriesByCountry[c].push(valOver2 !== undefined && !isNaN(valOver2) ? valOver2 : 0);
      });
    });

    const u2Code = allCountries.find(c => c === 'U2' || c === 'Еврозона');
    const u2Series = u2Code ? seriesByCountry[u2Code] : [];

    // 3. Helper to format numbers safely
    const format = (val: number | null, isPoints = false) => {
      if (val === null || isNaN(val)) return '-';
      const str = Math.abs(val).toFixed(2);
      const sign = val > 0.005 && isPoints ? '+' : val < -0.005 ? '-' : '';
      return `${sign}${str}`;
    };

    // 4. Define metrics (rows)
    const metrics = [
      {
        id: 'current', label: 'Текуща лихва (%)', isPoints: false,
        calc: (c: string) => seriesByCountry[c][seriesByCountry[c].length - 1]
      },
      {
        id: 'avg24', label: 'Историческа средна 24М (%)', isPoints: false,
        calc: (c: string) => movingAverage(seriesByCountry[c], 24)
      },
      {
        id: 'std24', label: 'Историческа волатилност 24М (п.п.)', isPoints: false,
        calc: (c: string) => movingStdDev(seriesByCountry[c], 24)
      },
      {
        id: 'chg1', label: 'Промяна 1 месец (п.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 1)
      },
      {
        id: 'chg3', label: 'Промяна 3 месеца (п.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 3)
      },
      {
        id: 'chg6', label: 'Промяна 6 месеца (п.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 6)
      },
      {
        id: 'chg12', label: 'Промяна 12 месеца (п.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 12)
      },
      {
        id: 'zscore24', label: 'Z-score спрямо последните 24 месеца', isPoints: true,
        calc: (c: string) => zScore(seriesByCountry[c], 24)
      },
      {
        id: 'spread', label: 'Текущ спред спрямо Еврозоната (п.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          return seriesByCountry[c][seriesByCountry[c].length - 1] - u2Series[u2Series.length - 1];
        }
      },
      {
        id: 'spread_avg3', label: 'Среден спред за 3 месеца (п.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return movingAverage(spreadSeries, 3);
        }
      },
      {
        id: 'spread_avg12', label: 'Среден спред за 12 месеца (п.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return movingAverage(spreadSeries, 12);
        }
      },
      {
        id: 'spread_chg3', label: 'Промяна на спреда за 3 месеца (п.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return change(spreadSeries, 3);
        }
      },
      {
        id: 'spread_chg12', label: 'Промяна на спреда за 12 месеца (п.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return change(spreadSeries, 12);
        }
      }
    ];

    // 5. Define term premium metrics (rows)
    const premiumMetrics = [
      {
        id: 'tp_1y_vs_upTo1y_curr', label: 'Текущ матуритетен спред: Над 1г спрямо До 1г (п.п.)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          if (!s1 || !s1.length || !s2 || !s2.length) return null;
          return s1[s1.length - 1] - s2[s2.length - 1];
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_curr', label: 'Текущ матуритетен спред: Над 2г спрямо До 1г (п.п.)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          if (!s1 || !s1.length || !s2 || !s2.length) return null;
          return s1[s1.length - 1] - s2[s2.length - 1];
        }
      },
      {
        id: 'tp_2y_vs_over1y_curr', label: 'Текущ матуритетен спред: Над 2г спрямо Над 1г (п.п.)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = over1ySeriesByCountry[c];
          if (!s1 || !s1.length || !s2 || !s2.length) return null;
          return s1[s1.length - 1] - s2[s2.length - 1];
        }
      },
      {
        id: 'tp_1y_vs_upTo1y_avg24', label: 'Историческа средна 24М (Над 1г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return movingAverage(spread, 24);
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_avg24', label: 'Историческа средна 24М (Над 2г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return movingAverage(spread, 24);
        }
      },
      {
        id: 'tp_2y_vs_over1y_avg24', label: 'Историческа средна 24М (Над 2г спрямо Над 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = over1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return movingAverage(spread, 24);
        }
      },
      {
        id: 'tp_1y_vs_upTo1y_chg3', label: 'Промяна на спреда за 3 месеца (Над 1г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_chg3', label: 'Промяна на спреда за 3 месеца (Над 2г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_2y_vs_over1y_chg3', label: 'Промяна на спреда за 3 месеца (Над 2г спрямо Над 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = over1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_1y_vs_upTo1y_chg12', label: 'Промяна на спреда за 12 месеца (Над 1г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 12);
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_chg12', label: 'Промяна на спреда за 12 месеца (Над 2г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 12);
        }
      },
      {
        id: 'tp_2y_vs_over1y_chg12', label: 'Промяна на спреда за 12 месеца (Над 2г спрямо Над 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = over1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 12);
        }
      }
    ];

    return { allCountries, metrics, premiumMetrics, format };
  }, [filteredDataset, selectedMaturity, activeSubTab]);

  const handleRunAiAnalysis = async () => {
    const keyToUse = geminiApiKey || apiKeyInput;
    if (!keyToUse) {
      setShowKeyInput(true);
      setAiAnalysisError('Моля, въведете валиден API ключ.');
      return;
    }

    setIsAiAnalyzing(true);
    setAiAnalysisError(null);

    try {
      const { allCountries = [], metrics = [], premiumMetrics = [] } = processedGrid || {};
      if (allCountries.length === 0) {
        throw new Error('Няма налични данни за анализ.');
      }

      const currentMetrics = viewMode === 'absolute' ? metrics : premiumMetrics;
      const dataSummary = allCountries.map(c => {
        const rowData: any = { държава: c };
        currentMetrics.forEach(m => {
          const val = m.calc(c);
          rowData[m.label] = typeof val === 'number' ? `${val.toFixed(2)}${m.isPoints ? ' п.п.' : '%'}` : val;
        });
        return rowData;
      });

      const promptText = `
      Вие сте опитен финансов аналитик. Анализирайте следните данни от изчислителната матрица за ${viewMode === 'absolute' ? 'Лихвени спредове спрямо Еврозоната' : 'Матуритетни спредове (наклони на кривите)'} по ${activeSubTab === 'deposits' ? 'депозити' : 'кредити'} към период ${formatMonthYearBg(selectedDate)}.
      
      Данни за държавите:
      ${JSON.stringify(dataSummary, null, 2)}
      
      Моля, изгответе професионален и структуриран макроикономически коментар (до 250 думи) на български език, който ЗАДЪЛЖИТЕЛНО да бъде фокусно ориентиран върху:
      1. Анализ на България (BG) и нейната позиция спрямо Еврозоната (EZ/U2) (какъв е матуритетният спред и отклонението на страната).
      2. Мястото на България в класирането сред останалите държави в извадката (в коя част на спектъра на сближаване се намира страната).
      3. Макроикономически изводи за степента на пазарна интеграция и конвергенция на българските лихвени нива.
      
      Пишете авторитетно, като аналитичен отдел на централна банка. Фокусирайте се върху иконометричната позиция на България. Използвайте параграфи. Важните изводи направете в **удебелен текст**.
      
      В НАЙ-КРАЯ на анализа си (след един празен ред) ЗАДЪЛЖИТЕЛНО завършете с точно следното изречение за контакти:
      "За детайлен и персонален анализ, моля обърнете се към MV Consult Ltd на https://mvconsult.bg/"
      `;

      const endpoints = [
        'https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent',
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
        'https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent',
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
      ];

      let lastErrorMsg = '';
      let text = '';
      
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(`${endpoint}?key=${keyToUse}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: promptText
                }]
              }]
            })
          });

          if (response.ok) {
            const resJson = await response.json();
            text = resJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (text) {
              break;
            }
          } else {
            const errJson = await response.json().catch(() => ({}));
            lastErrorMsg = errJson?.error?.message || `API Error status ${response.status}`;
          }
        } catch (fetchErr: any) {
          lastErrorMsg = fetchErr?.message || 'Network Fetch Error';
        }
      }
      
      if (!text) {
        throw new Error(lastErrorMsg || 'Моделът не върна аналитичен текст. Моля, опитайте отново.');
      }

      setAiAnalysisResult(text);
      if (apiKeyInput) {
        localStorage.setItem('gemini_api_key', apiKeyInput);
        setGeminiApiKey(apiKeyInput);
        setShowKeyInput(false);
      }
    } catch (err: any) {
      console.error('AI Error:', err);
      setAiAnalysisError(err?.message || 'Неуспешна връзка с Gemini API. Проверете ключа и интернет връзката си.');
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const renderAiAnalysisSection = () => {
    return (
      <article
        aria-label="Контекстен AI анализ"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          maxWidth: '820px',
          borderTop: '1px solid var(--le-rule)',
          paddingTop: '28px',
        }}
      >
        <div className="le-kicker">КОНТЕКСТЕН AI АНАЛИЗ</div>
        <h2 className="le-h2-analysis">Коментар към изчисленията</h2>

        {!aiAnalysisResult && (
          <p
            style={{
              margin: 0,
              fontSize: '15px',
              lineHeight: 1.6,
              color: 'var(--le-text-secondary)',
            }}
          >
            Данните за{' '}
            {activeSubTab === 'convergence'
              ? 'конвергенцията, дисперсията и Z-score разпределението'
              : viewMode === 'absolute'
                ? 'спредовете'
                : 'матуритетните спредове'}{' '}
            са подготвени. Коментарът се генерира при поискване върху показаните стойности.
          </p>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleRunAiAnalysis}
            disabled={isAiAnalyzing}
            style={{
              height: '44px',
              padding: '0 18px',
              borderRadius: '8px',
              border: '1px solid var(--le-accent)',
              background: 'var(--le-accent)',
              color: 'var(--le-bg-raised)',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isAiAnalyzing ? 'default' : 'pointer',
              opacity: isAiAnalyzing ? 0.65 : 1,
            }}
          >
            {isAiAnalyzing
              ? 'Генериране…'
              : aiAnalysisResult
                ? 'Обнови коментара'
                : 'Изготви коментар'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowKeyInput((prev) => !prev);
              setAiAnalysisError(null);
            }}
            style={{
              height: '44px',
              padding: '0 16px',
              borderRadius: '8px',
              border: '1px solid var(--le-control-border)',
              background: showKeyInput ? 'var(--le-bg-panel)' : 'transparent',
              color: 'var(--le-ink)',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Ключ (API)
          </button>
        </div>

        {showKeyInput && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '16px',
              borderRadius: '4px',
              border: '1px solid var(--le-rule)',
              background: 'var(--le-bg-panel)',
              maxWidth: '580px',
            }}
          >
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, color: 'var(--le-text-secondary)' }}>
              Въведете вашия Gemini API ключ (съхранява се локално само в браузъра):
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <input
                type="password"
                placeholder="Въведете вашия API ключ..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                style={{
                  flex: '1 1 240px',
                  height: '40px',
                  padding: '0 12px',
                  fontSize: '13px',
                }}
              />
              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={isAiAnalyzing || !apiKeyInput.trim()}
                style={{
                  height: '40px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-accent)',
                  background: 'var(--le-accent)',
                  color: 'var(--le-bg-raised)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: isAiAnalyzing || !apiKeyInput.trim() ? 'default' : 'pointer',
                  opacity: isAiAnalyzing || !apiKeyInput.trim() ? 0.5 : 1,
                }}
              >
                {isAiAnalyzing ? 'Проверка…' : 'Активирай'}
              </button>
              <button
                type="button"
                onClick={() => setShowKeyInput(false)}
                style={{
                  height: '40px',
                  padding: '0 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-control-border)',
                  background: 'transparent',
                  color: 'var(--le-text-secondary)',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Отказ
              </button>
            </div>
          </div>
        )}

        {aiAnalysisError && (
          <div
            style={{
              padding: '10px 14px',
              borderLeft: '3px solid var(--le-delta-up)',
              background: 'var(--le-bg-panel)',
              color: 'var(--le-delta-up)',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            {aiAnalysisError}
          </div>
        )}

        {aiAnalysisResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '6px' }}>
            <div
              style={{
                fontFamily: 'var(--le-font-serif)',
                fontSize: '19px',
                lineHeight: 1.65,
                fontWeight: 400,
                color: 'var(--le-ink-body)',
                whiteSpace: 'pre-line',
              }}
            >
              {aiAnalysisResult}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--le-text-muted)' }}>
              Методологията на анализите и изчисленията е разработена от{' '}
              <a
                href="https://mvconsult.bg/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontWeight: 600 }}
              >
                MV Consult Ltd
              </a>
              . Изготвено с помощта на Gemini.
            </div>
          </div>
        )}

        <p style={{ margin: 0, fontSize: '12px', color: 'var(--le-text-muted)' }}>
          Описателен анализ на историческите данни; не представлява прогноза или инвестиционен съвет.
        </p>
      </article>
    );
  };

  const renderDataGridFilters = () => {
    const activeMetricList = processedGrid
      ? (viewMode === 'absolute' ? processedGrid.metrics : processedGrid.premiumMetrics)
      : [];
    const currentDateIdx = sortedDates.indexOf(selectedDate);
    const canPrevMonth = currentDateIdx >= 0 && currentDateIdx < sortedDates.length - 1;
    const canNextMonth = currentDateIdx > 0;

    const maturityOptions =
      activeSubTab === 'mortgages'
        ? [
            { id: 'upTo1y', label: 'до 1 г.' },
            { id: '1to5y', label: '1–5 г.' },
            { id: '5to10y', label: '5–10 г.' },
            { id: 'over10y', label: 'над 10 г.' },
          ]
        : [
            { id: 'upTo1y', label: 'до 1 г.' },
            { id: 'over1y', label: '1–2 г.' },
            { id: 'over2y', label: 'над 2 г.' },
          ];

    return (
      <section
        aria-label="Филтри"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '16px 24px',
          alignItems: 'flex-end',
          marginTop: '-16px',
          paddingBottom: '18px',
          borderBottom: '1px solid var(--le-rule)',
        }}
      >
        {activeSubTab === 'deposits' && (
          <SegmentedControl
            label="ИЗГЛЕД"
            ariaLabel="Изглед"
            options={[
              { id: 'absolute', label: 'Спредове' },
              { id: 'premiums', label: 'Матуритетни спредове' },
            ]}
            selectedId={viewMode}
            onSelect={(id) => setViewMode(id as ViewMode)}
          />
        )}

        {viewMode === 'absolute' && (
          <SegmentedControl
            label="СРОК"
            ariaLabel="Срок"
            options={maturityOptions}
            selectedId={selectedMaturity}
            onSelect={setSelectedMaturity}
          />
        )}

        {activeMetricList.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0, maxWidth: '100%' }}>
            <label
              htmlFor="quant-ranking-metric"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'var(--le-text-muted)',
              }}
            >
              ПОКАЗАТЕЛ ЗА КЛАСАЦИЯТА
            </label>
            <select
              id="quant-ranking-metric"
              value={selectedGridMetric}
              onChange={(e) => setSelectedGridMetric(e.target.value)}
              style={{
                height: '40px',
                padding: '0 12px',
                borderRadius: '8px',
                border: '1px solid var(--le-control-border)',
                background: 'var(--le-bg-panel)',
                color: 'var(--le-ink)',
                fontSize: '14px',
                fontWeight: 600,
                minWidth: '240px',
                maxWidth: '100%',
              }}
            >
              {activeMetricList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label.replace(/пр\.п\./g, 'п.п.')}
                </option>
              ))}
            </select>
          </div>
        )}

        <div style={{ flex: '1 1 auto' }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '12px 16px' }}>
          {sortedDates.length > 0 && (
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
                label={formatEditorialMonthYearBg(selectedDate)}
                canPrev={canPrevMonth}
                canNext={canNextMonth}
                onPrev={() => canPrevMonth && setSelectedDate(sortedDates[currentDateIdx + 1])}
                onNext={() => canNextMonth && setSelectedDate(sortedDates[currentDateIdx - 1])}
                prevAriaLabel="Предишен месец"
                nextAriaLabel="Следващ месец"
              />
            </div>
          )}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', paddingBottom: '2px' }}>
            <button
              type="button"
              onClick={handleResetQuant}
              style={{
                minHeight: '40px',
                padding: '0 8px',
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
              onClick={handleCopyLinkQuant}
              style={{
                minHeight: '40px',
                padding: '0 8px',
                border: 0,
                background: 'transparent',
                color: copiedLink ? 'var(--le-accent)' : 'var(--le-text-muted)',
                fontSize: '12px',
                fontWeight: copiedLink ? 600 : 500,
                cursor: 'pointer',
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
              }}
            >
              {copiedLink ? 'Линкът е копиран' : 'Копирай линк'}
            </button>
          </div>
        </div>
      </section>
    );
  };

  const renderDataGrid = () => {
    if (!processedGrid) {
      return (
        <section
          aria-label="Липсващи данни"
          style={{
            background: 'var(--le-bg-panel)',
            border: '1px solid var(--le-rule-soft)',
            borderRadius: '4px',
            padding: '44px 32px',
            maxWidth: '680px',
          }}
        >
          <h2 className="le-h2">Няма достатъчно данни за този срок</h2>
          <p
            style={{
              margin: '10px 0 0',
              fontSize: '15px',
              lineHeight: 1.6,
              color: 'var(--le-text-secondary)',
            }}
          >
            В заредения набор няма държави със серии за избрания матуритет ({selectedMaturity}).
          </p>
        </section>
      );
    }

    const { allCountries, metrics, premiumMetrics } = processedGrid;

    const activeMetricList = viewMode === 'absolute' ? metrics : premiumMetrics;
    const currentMetric = activeMetricList.find(m => m.id === selectedGridMetric) || activeMetricList[0];

    const barChartData = allCountries.map(c => {
      const val = currentMetric.calc(c);
      return {
        country: getCountryNameBg(c),
        code: c,
        value: val !== null && !isNaN(val) ? parseFloat(val.toFixed(2)) : 0
      };
    });

    const sortedBarChartData = [...barChartData].sort((a, b) => b.value - a.value);

    const rawMetricTitle = currentMetric.label
      .replace(/\s*\([^)]*\)\s*$/g, '')
      .replace(/пр\.п\./g, 'п.п.');
    const rankTitleSuffix = rawMetricTitle.startsWith('Z-')
      ? rawMetricTitle
      : rawMetricTitle.charAt(0).toLowerCase() + rawMetricTitle.slice(1);

    const rankItems = sortedBarChartData.map((entry) => ({
      code: entry.code,
      name: entry.country,
      value: entry.value,
      isFocus: entry.code === 'BG' || entry.code === 'България',
      isAggregate: entry.code === 'U2' || entry.code === 'Еврозона',
    }));

    type MatrixRowKind = 'lvl' | 'delta' | 'z' | 'spread';
    const metricLookup = new Map(activeMetricList.map((m) => [m.id, m]));
    const matrixGroups: Array<{
      title: string;
      rows: Array<{ id: string; label: string; kind: MatrixRowKind }>;
    }> =
      viewMode === 'absolute'
        ? [
            {
              title: 'НИВО',
              rows: [
                { id: 'current', label: 'Текуща лихва (%)', kind: 'lvl' },
                { id: 'avg24', label: 'Средна за 24 м. (%)', kind: 'lvl' },
                { id: 'std24', label: 'Волатилност за 24 м. (п.п.)', kind: 'lvl' },
              ],
            },
            {
              title: 'ИЗМЕНЕНИЕ (П.П.)',
              rows: [
                { id: 'chg1', label: 'За 1 месец', kind: 'delta' },
                { id: 'chg3', label: 'За 3 месеца', kind: 'delta' },
                { id: 'chg6', label: 'За 6 месеца', kind: 'delta' },
                { id: 'chg12', label: 'За 12 месеца', kind: 'delta' },
              ],
            },
            {
              title: 'ПОЛОЖЕНИЕ СПРЯМО СОБСТВЕНАТА ИСТОРИЯ',
              rows: [
                { id: 'zscore24', label: 'Z-score спрямо последните 24 м.', kind: 'z' },
              ],
            },
            {
              title: 'СПРЕД СПРЯМО ЕВРОЗОНАТА (П.П.)',
              rows: [
                { id: 'spread', label: 'Текущ', kind: 'spread' },
                { id: 'spread_avg3', label: 'Среден за 3 месеца', kind: 'spread' },
                { id: 'spread_avg12', label: 'Среден за 12 месеца', kind: 'spread' },
                { id: 'spread_chg3', label: 'Изменение за 3 месеца', kind: 'spread' },
                { id: 'spread_chg12', label: 'Изменение за 12 месеца', kind: 'spread' },
              ],
            },
          ]
        : [
            {
              title: 'ТЕКУЩ МАТУРИТЕТЕН СПРЕД (П.П.)',
              rows: [
                { id: 'tp_1y_vs_upTo1y_curr', label: 'Над 1 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_upTo1y_curr', label: 'Над 2 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_over1y_curr', label: 'Над 2 г. спрямо над 1 г.', kind: 'delta' },
              ],
            },
            {
              title: 'ИСТОРИЧЕСКА СРЕДНА 24 М. (П.П.)',
              rows: [
                { id: 'tp_1y_vs_upTo1y_avg24', label: 'Над 1 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_upTo1y_avg24', label: 'Над 2 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_over1y_avg24', label: 'Над 2 г. спрямо над 1 г.', kind: 'delta' },
              ],
            },
            {
              title: 'ИЗМЕНЕНИЕ ЗА 3 МЕСЕЦА (П.П.)',
              rows: [
                { id: 'tp_1y_vs_upTo1y_chg3', label: 'Над 1 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_upTo1y_chg3', label: 'Над 2 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_over1y_chg3', label: 'Над 2 г. спрямо над 1 г.', kind: 'delta' },
              ],
            },
            {
              title: 'ИЗМЕНЕНИЕ ЗА 12 МЕСЕЦА (П.П.)',
              rows: [
                { id: 'tp_1y_vs_upTo1y_chg12', label: 'Над 1 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_upTo1y_chg12', label: 'Над 2 г. спрямо до 1 г.', kind: 'delta' },
                { id: 'tp_2y_vs_over1y_chg12', label: 'Над 2 г. спрямо над 1 г.', kind: 'delta' },
              ],
            },
          ];

    const productContextText = `${
      activeSubTab === 'deposits' ? 'Депозити' : 'Ипотеки'
    } ${
      viewMode === 'premiums'
        ? 'матуритетни спредове'
        : selectedMaturity === 'upTo1y'
          ? 'до 1 г.'
          : selectedMaturity === 'over1y'
            ? '1–2 г.'
            : selectedMaturity === 'over2y'
              ? 'над 2 г.'
              : selectedMaturity === '1to5y'
                ? '1–5 г.'
                : selectedMaturity === '5to10y'
                  ? '5–10 г.'
                  : 'над 10 г.'
    }, ${formatEditorialMonthYearBg(selectedDate).toLowerCase()}`;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '100%' }}>
        <RankList
          ariaLabel="Класация"
          title={`Класация: ${rankTitleSuffix}`}
          items={rankItems}
          signed={currentMetric.isPoints}
          decimals={2}
        />

        <section aria-label="Матрица на показателите" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px 16px' }}>
            <h2 className="le-h2">Показатели по държави</h2>
            <span style={{ fontSize: '13px', color: 'var(--le-text-muted)' }}>
              {productContextText} · превърти надясно за всички държави
            </span>
          </div>

          <div
            style={{
              overflowX: 'auto',
              borderTop: '2px solid var(--le-rule-strong)',
              width: '100%',
            }}
          >
            <table
              aria-label="Показатели по държави"
              style={{
                width: '100%',
                minWidth: '1180px',
                borderCollapse: 'separate',
                borderSpacing: 0,
                fontSize: '13px',
              }}
            >
              <thead>
                <tr>
                  <th
                    scope="col"
                    style={{
                      position: 'sticky',
                      left: 0,
                      zIndex: 2,
                      background: 'var(--le-bg-paper)',
                      textAlign: 'left',
                      padding: '12px 14px 12px 0',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      color: 'var(--le-text-muted)',
                      borderBottom: '1px solid var(--le-rule)',
                      minWidth: '220px',
                      maxWidth: '240px',
                    }}
                  >
                    ПОКАЗАТЕЛ
                  </th>
                  {allCountries.map((c) => {
                    const isFocus = c === 'BG' || c === 'България';
                    const isU2 = c === 'U2' || c === 'Еврозона';
                    return (
                      <th
                        key={c}
                        scope="col"
                        style={{
                          textAlign: 'right',
                          padding: '12px 10px',
                          fontSize: '12px',
                          fontWeight: isFocus ? 700 : 600,
                          color: isFocus
                            ? 'var(--le-accent)'
                            : isU2
                              ? 'var(--le-text-secondary)'
                              : 'var(--le-ink)',
                          background: isFocus ? 'var(--le-bg-selected)' : 'transparent',
                          borderBottom: '1px solid var(--le-rule)',
                          whiteSpace: 'nowrap',
                          minWidth: '82px',
                        }}
                      >
                        {getCountryNameBg(c)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {matrixGroups.map((group) => (
                  <Fragment key={group.title}>
                    <tr>
                      <th
                        scope="row"
                        style={{
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          background: 'var(--le-bg-paper)',
                          textAlign: 'left',
                          padding: '18px 12px 8px 0',
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          color: 'var(--le-accent)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {group.title}
                      </th>
                      <td colSpan={allCountries.length} style={{ padding: '18px 0 8px' }} />
                    </tr>
                    {group.rows.map((rowMeta) => {
                      const metricDef = metricLookup.get(rowMeta.id);
                      if (!metricDef) return null;
                      return (
                        <tr key={rowMeta.id}>
                          <th
                            scope="row"
                            style={{
                              position: 'sticky',
                              left: 0,
                              zIndex: 1,
                              background: 'var(--le-bg-paper)',
                              textAlign: 'left',
                              padding: '10px 14px 10px 0',
                              fontWeight: 500,
                              color: 'var(--le-ink)',
                              borderBottom: '1px solid var(--le-rule-soft)',
                              minWidth: '220px',
                              maxWidth: '240px',
                            }}
                          >
                            {rowMeta.label}
                          </th>
                          {allCountries.map((c) => {
                            const isFocus = c === 'BG' || c === 'България';
                            const isU2 = c === 'U2' || c === 'Еврозона';
                            const val = metricDef.calc(c);

                            const showDash =
                              val === null ||
                              Number.isNaN(val) ||
                              (rowMeta.kind === 'spread' && isU2);

                            const formatted = showDash
                              ? '—'
                              : rowMeta.kind === 'lvl'
                                ? formatDecimal(val, 2)
                                : Math.abs(val) < 0.005
                                  ? '0,00'
                                  : formatSignedDecimal(val, 2);

                            let textColor = 'var(--le-ink)';
                            if (showDash) {
                              textColor = 'var(--le-text-muted)';
                            } else if (rowMeta.kind !== 'lvl') {
                              if (val > 0.005) textColor = 'var(--le-delta-up)';
                              else if (val < -0.005) textColor = 'var(--le-delta-down)';
                              else textColor = 'var(--le-text-muted)';
                            }

                            const isExtremeZ =
                              rowMeta.kind === 'z' &&
                              val !== null &&
                              !Number.isNaN(val) &&
                              Math.abs(val) >= 1.5;

                            const cellBg = isExtremeZ
                              ? 'color-mix(in srgb, var(--le-delta-up) 12%, var(--le-bg-paper))'
                              : isFocus
                                ? 'var(--le-bg-selected)'
                                : 'transparent';

                            return (
                              <td
                                key={c}
                                className="le-mono"
                                style={{
                                  fontFamily: 'var(--le-font-mono)',
                                  textAlign: 'right',
                                  padding: '10px',
                                  color: textColor,
                                  background: cellBg,
                                  fontWeight: isFocus ? 600 : 400,
                                  borderBottom: '1px solid var(--le-rule-soft)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {formatted}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 20px',
              fontSize: '12px',
              color: 'var(--le-text-muted)',
              alignItems: 'center',
            }}
          >
            <span>
              <span
                className="le-mono"
                style={{ fontFamily: 'var(--le-font-mono)', color: 'var(--le-delta-up)' }}
              >
                +0,12
              </span>{' '}
              повишение ·{' '}
              <span
                className="le-mono"
                style={{ fontFamily: 'var(--le-font-mono)', color: 'var(--le-delta-down)' }}
              >
                −0,12
              </span>{' '}
              понижение
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span
                aria-hidden="true"
                style={{
                  width: '14px',
                  height: '14px',
                  background: 'color-mix(in srgb, var(--le-delta-up) 12%, var(--le-bg-paper))',
                  display: 'inline-block',
                }}
              />
              <span>|Z| ≥ 1,5 (необичайно спрямо собствената история за 24 м.)</span>
            </span>
            <span>
              Еврозоната е отправна точка — спредовете ѝ спрямо самата нея не се показват.
            </span>
          </div>
        </section>
        
        {renderAiAnalysisSection()}
      </div>
    );
  };

  const renderConvergenceMonitor = () => {
    const convDataset = convergenceDatasetType === 'deposits' ? depositRatesData : mortgageRatesData;
    const activeConvDataset = convDataset && convDataset.length > 0
      ? convDataset
      : [];

    const filteredConvDataset = !selectedDate || !activeConvDataset || activeConvDataset.length === 0
      ? activeConvDataset
      : activeConvDataset.filter(row => row.date <= selectedDate);

    const isConvMortgage = convergenceDatasetType === 'mortgages';
    const prefix = getRateFieldPrefix(isConvMortgage, convergenceMaturity);
    const countries = new Set<string>();
    activeConvDataset.forEach(row => {
      Object.keys(row).forEach(k => {
        if (k.startsWith(prefix)) {
          const code = k.replace(prefix, '');
          if (code && !code.includes('EMPTY') && !code.includes('empty') && !code.startsWith('_') && !code.includes('volume') && !code.includes('vol') && code !== 'date' && code.length >= 2) {
            countries.add(code);
          }
        }
      });
    });
    const availableCountries = Array.from(countries).sort((a, b) => {
      if (a === 'U2' || a === 'Еврозона') return -1;
      if (b === 'U2' || b === 'Еврозона') return 1;
      if (a === 'BG' || a === 'България') return -1;
      if (b === 'BG' || b === 'България') return 1;
      return a.localeCompare(b);
    });

    const bgCode = availableCountries.includes(convergenceCountry) ? convergenceCountry : (availableCountries.includes('BG') ? 'BG' : availableCountries[0]);
    const u2Code = availableCountries.find(c => c === 'U2' || c === 'Еврозона') || 'U2';

    const formatTick = (d: string) => {
      const parts = d.split('-');
      return `${parts[1]}.${parts[0]}`;
    };

    const chartData = filteredConvDataset.map(row => {
      const dateStr = row.date;
      const displayDate = formatTick(dateStr);
      
      const rawBg = row[`${prefix}${bgCode}`];
      const rawEz = row[`${prefix}${u2Code}`];
      const rateBg = (rawBg !== undefined && rawBg !== null && rawBg !== '' && !isNaN(Number(rawBg))) 
        ? parseFloat(Number(rawBg).toFixed(2)) 
        : null;
      const rateEz = (rawEz !== undefined && rawEz !== null && rawEz !== '' && !isNaN(Number(rawEz))) 
        ? parseFloat(Number(rawEz).toFixed(2)) 
        : null;
      const spread = (rateBg !== null && rateEz !== null) 
        ? parseFloat((rateBg - rateEz).toFixed(2)) 
        : null;
      
      let tpBg: number | null = null;
      let tpEz: number | null = null;
      
      const getVal = (key: string): number | null => {
        const v = row[key];
        return (v !== undefined && v !== null && v !== '' && !isNaN(Number(v))) ? Number(v) : null;
      };

      if (selectedMaturitySpread === '2y_vs_upTo1y') {
        const b2 = getVal(`over2y_${bgCode}`);
        const b1 = getVal(`upTo1y_${bgCode}`);
        const u2 = getVal(`over2y_${u2Code}`);
        const u1 = getVal(`upTo1y_${u2Code}`);
        if (b2 !== null && b1 !== null) tpBg = parseFloat((b2 - b1).toFixed(2));
        if (u2 !== null && u1 !== null) tpEz = parseFloat((u2 - u1).toFixed(2));
      } else if (selectedMaturitySpread === '1y_vs_upTo1y') {
        const b2 = getVal(`over1y_${bgCode}`);
        const b1 = getVal(`upTo1y_${bgCode}`);
        const u2 = getVal(`over1y_${u2Code}`);
        const u1 = getVal(`upTo1y_${u2Code}`);
        if (b2 !== null && b1 !== null) tpBg = parseFloat((b2 - b1).toFixed(2));
        if (u2 !== null && u1 !== null) tpEz = parseFloat((u2 - u1).toFixed(2));
      } else if (selectedMaturitySpread === '2y_vs_over1y') {
        const b2 = getVal(`over2y_${bgCode}`);
        const b1 = getVal(`over1y_${bgCode}`);
        const u2 = getVal(`over2y_${u2Code}`);
        const u1 = getVal(`over1y_${u2Code}`);
        if (b2 !== null && b1 !== null) tpBg = parseFloat((b2 - b1).toFixed(2));
        if (u2 !== null && u1 !== null) tpEz = parseFloat((u2 - u1).toFixed(2));
      }
      
      const tpSpread = (tpBg !== null && tpEz !== null) ? parseFloat((tpBg - tpEz).toFixed(2)) : null;
      
      return {
        date: dateStr,
        displayDate,
        rateBg,
        rateEz,
        spread,
        tpBg,
        tpEz,
        tpSpread
      };
    }).filter(item => {
      if (viewMode === 'absolute') {
        return item.rateBg !== null && item.rateEz !== null;
      } else {
        return item.tpBg !== null && item.tpEz !== null;
      }
    });

    const finalChartData = convergenceTimeRange === '1y' ? chartData.slice(-12) :
                           convergenceTimeRange === '3y' ? chartData.slice(-36) :
                           convergenceTimeRange === '5y' ? chartData.slice(-60) :
                           chartData;

    const parseMonthIndex = (dateStr: string) => {
      const parts = dateStr.split('-');
      return parseInt(parts[0], 10) * 12 + parseInt(parts[1], 10);
    };

    const getCalendarTicks = (data: Array<{ date: string; displayDate: string }>, range: string) => {
      if (!data || data.length === 0) return [];

      // 1 year: every month is a tick
      if (range === '1y') {
        return data.map(d => d.date);
      }

      const ticks: string[] = [];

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
          ticks.push(d);
        }
      }

      const lastItem = data[data.length - 1];
      const lastDate = lastItem.date;

      if (ticks.length === 0) {
        return [lastDate];
      }

      if (ticks[ticks.length - 1] !== lastDate) {
        const prevDate = ticks[ticks.length - 1];
        const diffMonths = parseMonthIndex(lastDate) - parseMonthIndex(prevDate);
        if (diffMonths < 3) {
          ticks.pop();
        }
        ticks.push(lastDate);
      }

      return ticks;
    };

    const chart1Ticks = getCalendarTicks(finalChartData, convergenceTimeRange);
    const rateTsTicks = chart1Ticks.map((d) => new Date(d).getTime()).filter((t) => Number.isFinite(t));

    const formatConvTsTick = (ts: number, range: '1y' | '3y' | '5y' | 'max') => {
      if (!Number.isFinite(ts)) return '';
      const d = new Date(ts);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      if (range === '1y' || range === '3y') {
        return `${m}.${y}`;
      }
      return String(y);
    };

    // Target period row matching selectedDate directly
    const targetPeriodRow = (selectedDate && filteredConvDataset.find(r => r.date === selectedDate)) 
      || filteredConvDataset[filteredConvDataset.length - 1];
    const rawTargetBg = targetPeriodRow?.[`${prefix}${bgCode}`];
    const rawTargetEz = targetPeriodRow?.[`${prefix}${u2Code}`];
    const targetBgRate = (rawTargetBg !== undefined && rawTargetBg !== null && rawTargetBg !== '' && !isNaN(Number(rawTargetBg))) 
      ? Number(rawTargetBg) 
      : null;
    const targetEzRate = (rawTargetEz !== undefined && rawTargetEz !== null && rawTargetEz !== '' && !isNaN(Number(rawTargetEz))) 
      ? Number(rawTargetEz) 
      : null;

    let currentSpread: number | null = null;
    if (targetBgRate !== null && targetEzRate !== null) {
      currentSpread = parseFloat((targetBgRate - targetEzRate).toFixed(2));
    }

    let avg12Spread = 0;
    let avgSpreadPrev = 0;
    let trend = 'Без съществена промяна';
    let tpDifference = 0;
    
    let avg12TpSpread = 0;
    let avgTpSpreadPrev = 0;
    let tpTrend = 'Без съществена промяна';

    if (chartData.length > 0) {
      const validSpreads = chartData.filter(d => d.spread !== null);
      if (currentSpread === null) {
        const latestSpreadItem = validSpreads[validSpreads.length - 1];
        currentSpread = latestSpreadItem ? (latestSpreadItem.spread as number) : 0;
      }
      
      const validTpSpreads = chartData.filter(d => d.tpSpread !== null);
      const latestTpItem = validTpSpreads[validTpSpreads.length - 1];
      tpDifference = latestTpItem ? (latestTpItem.tpSpread as number) : 0;
      
      const last12 = validSpreads.slice(-12);
      avg12Spread = last12.length > 0 ? last12.reduce((sum, item) => sum + (item.spread as number), 0) / last12.length : 0;
      
      const last12Tp = validTpSpreads.slice(-12);
      avg12TpSpread = last12Tp.length > 0 ? last12Tp.reduce((sum, item) => sum + (item.tpSpread as number), 0) / last12Tp.length : 0;
      
      const prevYearData = validSpreads.slice(0, -12);
      const last12Prev = prevYearData.slice(-12);
      avgSpreadPrev = last12Prev.length > 0 
        ? last12Prev.reduce((sum, item) => sum + (item.spread as number), 0) / last12Prev.length 
        : avg12Spread;
      avgTpSpreadPrev = last12Prev.length > 0
        ? last12Prev.reduce((sum, item) => sum + (item.tpSpread as number), 0) / last12Prev.length
        : avg12TpSpread;
      
      // Strict absolute value criterion with 0.05 threshold
      const dAbs = Math.abs(avg12Spread) - Math.abs(avgSpreadPrev);
      if (Math.abs(dAbs) < 0.05) {
        trend = 'Без съществена промяна';
      } else if (dAbs < -0.05) {
        trend = 'Конвергенция';
      } else {
        trend = 'Дивергенция';
      }

      const dAbsTp = Math.abs(avg12TpSpread) - Math.abs(avgTpSpreadPrev);
      if (Math.abs(dAbsTp) < 0.05) {
        tpTrend = 'Без съществена промяна';
      } else if (dAbsTp < -0.05) {
        tpTrend = 'Конвергенция';
      } else {
        tpTrend = 'Дивергенция';
      }
    }

    // Helper to get country value depending on viewMode ('absolute' vs 'premiums')
    const getCountryValue = (row: any, code: string): number | null => {
      if (!row) return null;
      if (viewMode === 'absolute') {
        const v = row[`${prefix}${code}`];
        return (v !== undefined && v !== null && v !== '' && !isNaN(Number(v)) && Number(v) > 0) ? Number(v) : null;
      } else {
        let longKey = 'over2y';
        let shortKey = 'upTo1y';
        if (selectedMaturitySpread === '1y_vs_upTo1y') {
          longKey = 'over1y';
          shortKey = 'upTo1y';
        } else if (selectedMaturitySpread === '2y_vs_over1y') {
          longKey = 'over2y';
          shortKey = 'over1y';
        }
        const vLong = row[`${longKey}_${code}`];
        const vShort = row[`${shortKey}_${code}`];
        if (vLong === undefined || vLong === null || vLong === '' || isNaN(Number(vLong))) return null;
        if (vShort === undefined || vShort === null || vShort === '' || isNaN(Number(vShort))) return null;
        return parseFloat((Number(vLong) - Number(vShort)).toFixed(2));
      }
    };

    // ECB Sigma-Convergence & Country Contribution calculation for the selected period
    const currentPeriodRow = filteredConvDataset[filteredConvDataset.length - 1];
    
    // Individual member countries pool (excluding aggregate U2 and Еврозона)
    const allIndividualCountryCodes = availableCountries.filter(c => 
      c !== 'U2' && c !== 'Еврозона' && !c.includes('volume') && !c.includes('vol')
    );
    
    // Panel countries for Leave-One-Out: strictly all individual countries EXCEPT the selected focus country (bgCode)
    const rawPanelCountryCodes = allIndividualCountryCodes.filter(c => c !== bgCode);

    // Filter panel countries that have valid data in the current period
    const currentPanelCountries = rawPanelCountryCodes.filter(code => {
      const val = getCountryValue(currentPeriodRow, code);
      return val !== null && (viewMode === 'premiums' || val > 0);
    });

    const ezRates = currentPeriodRow 
      ? currentPanelCountries.map(code => getCountryValue(currentPeriodRow, code) as number)
      : [];
    const ezCount = ezRates.length;
    const rawU2Curr = getCountryValue(currentPeriodRow, u2Code);
    const fallbackU2Curr = rawU2Curr !== null ? rawU2Curr : 0;
    const ezMean = ezCount > 0 
      ? ezRates.reduce((sum, r) => sum + r, 0) / ezCount 
      : fallbackU2Curr;
    
    const ezVariance = ezCount > 1 
      ? ezRates.reduce((sum, r) => sum + Math.pow(r - ezMean, 2), 0) / (ezCount - 1) 
      : 0;
    const ezSigma = (ezCount >= 10 && ezVariance > 0) ? Math.sqrt(ezVariance) : 0;
    const ezCV = (ezCount >= 10 && Math.abs(ezMean) > 0) ? (ezSigma / Math.abs(ezMean)) * 100 : 0;

    // Time-series calculations of Sigma (dispersion) historically
    const sigmaHistory = filteredConvDataset.map(row => {
      const dateStr = row.date;
      const displayDate = formatTick(dateStr);
      
      const rates = rawPanelCountryCodes
        .map(code => getCountryValue(row, code))
        .filter((r): r is number => r !== null && (viewMode === 'premiums' || r > 0));
      const count = rates.length;
      
      let mean: number | null = null;
      let sigma: number | null = null;
      let cv: number | null = null;
      let bgZ: number | null = null;

      // Threshold: at least 10 countries required for valid cross-sectional distribution
      if (count >= 10) {
        mean = rates.reduce((sum, r) => sum + r, 0) / count;
        const variance = rates.reduce((sum, r) => sum + Math.pow(r - mean!, 2), 0) / (count - 1);
        if (variance > 0) {
          sigma = Math.sqrt(variance);
          cv = Math.abs(mean) > 0 ? (sigma / Math.abs(mean)) * 100 : 0;
          
          // Leave-one-out Z-score for focus country (bgCode)
          const focusVal = getCountryValue(row, bgCode);
          if (focusVal !== null && (viewMode === 'premiums' || focusVal > 0)) {
            bgZ = (focusVal - mean) / sigma;
          }
        }
      }

      return {
        date: dateStr,
        displayDate,
        n: count,
        sigma: sigma !== null ? parseFloat(sigma.toFixed(3)) : null,
        mean: mean !== null ? parseFloat(mean.toFixed(2)) : null,
        cv: cv !== null ? parseFloat(cv.toFixed(2)) : null,
        bgZ: bgZ !== null ? parseFloat(bgZ.toFixed(2)) : null
      };
    });

    const validSigmaHistory = sigmaHistory.filter(h => h.sigma !== null);
    const finalSigmaHistory = convergenceTimeRange === '1y' ? validSigmaHistory.slice(-12) :
                               convergenceTimeRange === '3y' ? validSigmaHistory.slice(-36) :
                               convergenceTimeRange === '5y' ? validSigmaHistory.slice(-60) :
                               validSigmaHistory;

    const sigmaTicks = getCalendarTicks(finalSigmaHistory, convergenceTimeRange);
    const sigmaTsTicks = sigmaTicks.map((d) => new Date(d).getTime()).filter((t) => Number.isFinite(t));

    // Historical dispersion metrics for the Sigma KPI card
    const cardSigma12Ago = validSigmaHistory.length >= 13 ? (validSigmaHistory[validSigmaHistory.length - 13].sigma as number) : null;
    const cardDelta12Sigma = (cardSigma12Ago !== null && ezSigma !== null) ? (ezSigma - cardSigma12Ago) : null;
    const higherSigmaMonthsCount = validSigmaHistory.filter(h => h.sigma !== null && h.sigma > ezSigma).length;
    const pctLowerThanHistorical = validSigmaHistory.length > 0
      ? Math.round((higherSigmaMonthsCount / validSigmaHistory.length) * 100)
      : null;
    const firstSigmaDate = validSigmaHistory.length > 0 ? validSigmaHistory[0].date : null;

    // 12-month average cross-sectional sigma (σ̄12) over the same 12 months as MA12
    const last12Sigmas = sigmaHistory.slice(-12).map(h => h.sigma).filter((s): s is number => s !== null && s > 0);
    const sigmaBar12 = last12Sigmas.length >= 9
      ? last12Sigmas.reduce((sum, s) => sum + s, 0) / last12Sigmas.length
      : null;

    const absMa12Spread = Math.abs(avg12Spread);
    const spreadRatio = (sigmaBar12 !== null && sigmaBar12 > 0) ? absMa12Spread / sigmaBar12 : null;
    let spreadLevelCategory = 'Няма данни';

    if (spreadRatio !== null) {
      if (spreadRatio < 1.0) {
        spreadLevelCategory = 'Близо до центъра';
      } else if (spreadRatio < 2.0) {
        spreadLevelCategory = 'Умерено отклонение';
      } else {
        spreadLevelCategory = 'Силно отклонение';
      }
    }

    // Delta Sigma: current month vs previous month
    let deltaSigma = 0;
    let pctDeltaSigma = 0;
    if (sigmaHistory.length > 1) {
      const validSigmas = sigmaHistory.filter(h => h.sigma !== null);
      if (validSigmas.length > 1) {
        const currentSigma = validSigmas[validSigmas.length - 1].sigma as number;
        const prevSigma = validSigmas[validSigmas.length - 2].sigma as number;
        deltaSigma = currentSigma - prevSigma;
        
        if (validSigmas.length >= 13) {
          const sigma12Ago = validSigmas[validSigmas.length - 13].sigma as number;
          pctDeltaSigma = sigma12Ago > 0 ? ((currentSigma - sigma12Ago) / sigma12Ago) * 100 : 0;
        }
      }
    }

    // Historical position of the selected comparison country (bgCode)
    let currentZ = 0;
    let z12Ago = 0;
    let zChange = 0;
    let minZ = 0;
    let maxZ = 0;
    let maxZItem: any = null;
    let has12mZ = false;
    if (sigmaHistory.length > 0) {
      const validHistoryWithZ = sigmaHistory.filter(h => h.bgZ !== null);
      if (validHistoryWithZ.length > 0) {
        const latest = validHistoryWithZ[validHistoryWithZ.length - 1];
        currentZ = latest.bgZ as number;
        
        if (validHistoryWithZ.length >= 13) {
          has12mZ = true;
          z12Ago = validHistoryWithZ[validHistoryWithZ.length - 13].bgZ as number;
          zChange = currentZ - z12Ago;
        }
        
        const allZValues = validHistoryWithZ.map(h => h.bgZ as number);
        minZ = Math.min(...allZValues);
        maxZ = Math.max(...allZValues);
        maxZItem = validHistoryWithZ.find(h => h.bgZ === maxZ) || null;
      }
    }

    const maxZRow = maxZItem ? activeConvDataset.find((r: any) => r.date === maxZItem.date) : null;
    const maxZBgVol = isConvMortgage
      ? (maxZRow?.[`volume_${convergenceMaturity}_${bgCode}`] ?? null)
      : (maxZRow?.[`${convergenceMaturity}_volume_${bgCode}`] ?? maxZRow?.[`${convergenceMaturity}_vol_${bgCode}`] ?? null);

    // 1. Comparison Panel Countries (all countries EXCEPT the focus country)
    const ezCountryDataList = currentPanelCountries.map(code => {
      const rate = getCountryValue(currentPeriodRow, code) as number;
      const spread = rate - ezMean;
      const zScore = ezSigma > 0 ? spread / ezSigma : 0;
      const absZ = Math.abs(zScore);
      const sqDev = Math.pow(rate - ezMean, 2);
      return { code, rate, spread, zScore, absZ, sqDev };
    });

    const totalEzSqDev = ezCountryDataList.reduce((sum, item) => sum + item.sqDev, 0);
    const negTpCount = ezCountryDataList.filter(item => item.rate < 0).length;

    // 2. Focus country evaluated leave-one-out against the panel
    const focusRateCurrent = getCountryValue(currentPeriodRow, bgCode);
    const hasFocusRate = focusRateCurrent !== null && (viewMode === 'premiums' || focusRateCurrent > 0);
    const focusSpread = hasFocusRate ? focusRateCurrent! - ezMean : 0;
    const focusZ = (hasFocusRate && ezSigma > 0) ? focusSpread / ezSigma : 0;
    const focusAbsZ = Math.abs(focusZ);

    // Complete evaluation list for unified ranking (Panel countries + Focus country):
    const allEvaluatedCountries = [
      ...ezCountryDataList,
      ...(hasFocusRate ? [{ code: bgCode, rate: focusRateCurrent!, spread: focusSpread, zScore: focusZ, absZ: focusAbsZ, sqDev: Math.pow(focusSpread, 2) }] : [])
    ];

    const sortedByRate = [...allEvaluatedCountries].sort((a, b) => b.rate - a.rate);
    const sortedByProximity = [...allEvaluatedCountries].sort((a, b) => a.absZ - b.absZ);
    const totalPanelCountriesCount = allEvaluatedCountries.length;

    const ezCountryAnalysisList = ezCountryDataList.map(item => {
      // Contribution to variance (strictly summing to 100.0% over panel countries)
      const weight = totalEzSqDev > 0 ? (item.sqDev / totalEzSqDev) * 100 : 0;
      let classification: 'green' | 'yellow' | 'red' = 'green';
      if (item.absZ < 1) {
        classification = 'green';
      } else if (item.absZ < 2) {
        classification = 'yellow';
      } else {
        classification = 'red';
      }
      const rateRank = sortedByRate.findIndex(x => x.code === item.code) + 1;
      const proximityRank = sortedByProximity.findIndex(x => x.code === item.code) + 1;
      return { ...item, weight, classification, rateRank, proximityRank, isComparison: false };
    });

    // 2. Comparison country (e.g. BG) evaluated against EZ panel (out of sample)
    let bgAnalysisItem: {
      code: string;
      rate: number;
      spread: number;
      zScore: number;
      absZ: number;
      sqDev: number;
      weight: number | null;
      classification: 'comparison';
      rateRank: number;
      proximityRank: number;
      isComparison: boolean;
    } | null = null;

    if (hasFocusRate) {
      const rateRank = sortedByRate.findIndex(x => x.code === bgCode) + 1;
      const proximityRank = sortedByProximity.findIndex(x => x.code === bgCode) + 1;
      bgAnalysisItem = {
        code: bgCode,
        rate: focusRateCurrent!,
        spread: focusSpread,
        zScore: focusZ,
        absZ: focusAbsZ,
        sqDev: Math.pow(focusSpread, 2),
        weight: null, // Out-of-sample!
        classification: 'comparison',
        rateRank,
        proximityRank,
        isComparison: true
      };
    }

    // maxAbsZ is strictly evaluated over the EZ panel countries
    const maxAbsZ = ezCountryAnalysisList.length > 0 ? Math.max(...ezCountryAnalysisList.map(c => c.absZ)) : 0;
    const maxAbsZItem = ezCountryAnalysisList.length > 0 
      ? [...ezCountryAnalysisList].sort((a, b) => b.absZ - a.absZ)[0] 
      : null;
    void maxAbsZ;
    void maxAbsZItem;

    const deltaAbsZ = (has12mZ && bgAnalysisItem) ? Math.abs(currentZ) - Math.abs(z12Ago) : null;

    // 12 Months Ago baseline for ALL countries (for Dot Plot & 12M comparison)
    const period12AgoRow = filteredConvDataset.length >= 13 ? filteredConvDataset[filteredConvDataset.length - 13] : null;
    const sigma12AgoItem = validSigmaHistory.length >= 13 ? validSigmaHistory[validSigmaHistory.length - 13] : null;
    const mean12Ago = sigma12AgoItem?.mean ?? null;
    const sigma12Ago = (sigma12AgoItem && sigma12AgoItem.sigma !== null && sigma12AgoItem.sigma > 0) ? (sigma12AgoItem.sigma as number) : null;

    // Build complete dot plot dataset
    const ezCountriesWith12m = ezCountryAnalysisList.map(item => {
      let z12: number | null = null;
      let rate12: number | null = null;
      if (period12AgoRow && mean12Ago !== null && sigma12Ago !== null) {
        rate12 = getCountryValue(period12AgoRow, item.code);
        if (rate12 !== null) {
          z12 = (rate12 - mean12Ago) / sigma12Ago;
        }
      }
      const deltaAbsZ = z12 !== null ? item.absZ - Math.abs(z12) : null;
      return {
        ...item,
        name: getCountryNameBg(item.code),
        rate12,
        z12Ago: z12,
        deltaAbsZ
      };
    });

    let bgCountryWith12m: any = null;
    if (bgAnalysisItem) {
      let bgRate12: number | null = null;
      let bgZ12: number | null = null;
      if (period12AgoRow && mean12Ago !== null && sigma12Ago !== null) {
        bgRate12 = getCountryValue(period12AgoRow, bgCode);
        if (bgRate12 !== null) {
          bgZ12 = (bgRate12 - mean12Ago) / sigma12Ago;
        }
      } else if (has12mZ) {
        bgZ12 = z12Ago;
      }
      const bgDeltaAbsZ = bgZ12 !== null ? bgAnalysisItem.absZ - Math.abs(bgZ12) : null;
      bgCountryWith12m = {
        ...bgAnalysisItem,
        name: getCountryNameBg(bgCode),
        rate12: bgRate12,
        z12Ago: bgZ12,
        deltaAbsZ: bgDeltaAbsZ,
        weight: null,
        dummy: 0
      };
    }

    // 24-Month Leave-One-Out Rank History for Focus Country (for Ribbon Sparkline)
    const last24Rows = filteredConvDataset.slice(-24);
    const rankHistory24m = last24Rows.map(row => {
      const date = row.date;
      const focusVal = getCountryValue(row, bgCode);
      if (focusVal === null) return { date, rateRank: null, proximityRank: null, total: 0 };

      const panelVals: { code: string; val: number }[] = [];
      for (const c of rawPanelCountryCodes) {
        const v = getCountryValue(row, c);
        if (v !== null) panelVals.push({ code: c, val: v });
      }

      if (panelVals.length < 5) return { date, rateRank: null, proximityRank: null, total: 0 };

      const n = panelVals.length;
      const mean = panelVals.reduce((sum, item) => sum + item.val, 0) / n;
      const variance = panelVals.reduce((sum, item) => sum + Math.pow(item.val - mean, 2), 0) / (n - 1);
      const sigma = Math.sqrt(variance);

      const allEval = [
        ...panelVals.map(p => ({
          code: p.code,
          val: p.val,
          absZ: sigma > 0 ? Math.abs((p.val - mean) / sigma) : 0
        })),
        {
          code: bgCode,
          val: focusVal,
          absZ: sigma > 0 ? Math.abs((focusVal - mean) / sigma) : 0
        }
      ];

      const sortedByRate = [...allEval].sort((a, b) => b.val - a.val);
      const sortedByProx = [...allEval].sort((a, b) => a.absZ - b.absZ);

      const rRank = sortedByRate.findIndex(x => x.code === bgCode) + 1;
      const pRank = sortedByProx.findIndex(x => x.code === bgCode) + 1;

      return {
        date,
        rateRank: rRank,
        proximityRank: pRank,
        total: allEval.length
      };
    });

    const allDotPlotCountries = (bgCountryWith12m ? [...ezCountriesWith12m, bgCountryWith12m] : [...ezCountriesWith12m]).map(c => ({
      ...c,
      dummy: 0
    }));

    // Sorted for the Matrix:
    // "По ниво" (default): sorted by Z
    // "По близост": sorted by |Z| ascending (closest to center at top)
    const sortedDotPlotData = [...allDotPlotCountries].sort((a, b) => {
      if (matrixSortBy === 'proximity') {
        const aAbsZ = dotPlotMode === '12m' && a.z12Ago !== null ? Math.abs(a.z12Ago) : Math.abs(a.zScore);
        const bAbsZ = dotPlotMode === '12m' && b.z12Ago !== null ? Math.abs(b.z12Ago) : Math.abs(b.zScore);
        return aAbsZ - bAbsZ;
      }
      if (dotPlotMode === '12m') {
        const aZ = a.z12Ago ?? a.zScore;
        const bZ = b.z12Ago ?? b.zScore;
        return aZ - bZ;
      }
      return a.zScore - b.zScore;
    });

    // Dynamic domain bounds and percentage calculations for Variant B (Z-track and variance bars)
    // Mode-dependent domain:
    // - "Текущ Z": ±max(3, ceil(max|Z_t|))
    // - "Z преди 12м": ±max(3, ceil(max|Z_{t-12}|))
    // - "И двете": ±max(3, ceil(max(|Z_t|, |Z_{t-12}|)))
    let relevantAbsZValues: number[] = [];
    if (dotPlotMode === 'current') {
      relevantAbsZValues = allDotPlotCountries
        .map(c => Math.abs(c.zScore))
        .filter(z => z !== null && !isNaN(z));
    } else if (dotPlotMode === '12m') {
      relevantAbsZValues = allDotPlotCountries
        .map(c => c.z12Ago !== null ? Math.abs(c.z12Ago) : null)
        .filter((z): z is number => z !== null && !isNaN(z));
    } else {
      // 'both'
      relevantAbsZValues = allDotPlotCountries
        .flatMap(c => [
          Math.abs(c.zScore),
          c.z12Ago !== null ? Math.abs(c.z12Ago) : null
        ])
        .filter((z): z is number => z !== null && !isNaN(z));
    }

    const maxObservedAbsZ = relevantAbsZValues.length > 0 ? Math.max(...relevantAbsZValues) : 3;
    const zBound = Math.max(3, Math.ceil(maxObservedAbsZ));

    const handleTableSort = (key: string) => {
      if (tableSortKey === key) {
        setTableSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
      } else {
        setTableSortKey(key);
        setTableSortOrder((key === 'rate' || key === 'weight') ? 'desc' : 'asc');
      }
    };

    const sortedTableData = [...allDotPlotCountries].sort((a, b) => {
      let valA = (a as any)[tableSortKey];
      let valB = (b as any)[tableSortKey];
      
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      
      if (typeof valA === 'string') {
        return tableSortOrder === 'asc' 
          ? valA.localeCompare(valB, 'bg')
          : valB.localeCompare(valA, 'bg');
      }
      return tableSortOrder === 'asc' ? valA - valB : valB - valA;
    });

    const handleExportCsv = () => {
      const headers = [
        'Държава',
        'Код',
        viewMode === 'absolute' ? 'Лихва (%)' : 'Матуритетен спред (п.п.)',
        'Спред спрямо средното (п.п.)',
        'Z-score',
        '|Z|',
        'Принос към дисперсията (%)',
        viewMode === 'absolute' ? 'Ранг (Лихва)' : 'Ранг (Спред)',
        'Ранг (|Z|)',
        'Z-score преди 12м',
        'Промяна на |Z|'
      ];
      
      const rows = sortedTableData.map(item => [
        `"${item.name}"`,
        item.code,
        item.rate.toFixed(2),
        item.spread.toFixed(2),
        item.zScore.toFixed(2),
        item.absZ.toFixed(2),
        item.isComparison ? '0.00' : item.weight.toFixed(2),
        item.rateRank,
        item.proximityRank,
        item.z12Ago !== null ? item.z12Ago.toFixed(2) : '',
        item.deltaAbsZ !== null ? item.deltaAbsZ.toFixed(2) : ''
      ]);
      
      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `sigma_convergence_${convergenceMaturity}_${selectedDate || 'latest'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const convCountryOptions: EditorialCountryItem[] = availableCountries
      .filter((c) => c !== 'U2' && c !== 'Еврозона')
      .map((c) => {
        const val = getCountryValue(currentPeriodRow, c);
        return {
          code: c,
          name: getCountryNameBg(c),
          value: val,
          formattedValue:
            val !== null
              ? viewMode === 'absolute'
                ? `${formatDecimal(val, 2)}%`
                : `${formatSignedDecimal(val, 2)} п.п.`
              : '—',
        };
      });

    const convDateIdx = sortedDates.indexOf(selectedDate);
    const canPrevConvMonth = convDateIdx >= 0 && convDateIdx < sortedDates.length - 1;
    const canNextConvMonth = convDateIdx > 0;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '100%' }}>
        <section
          aria-label="Филтри"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px 20px',
            alignItems: 'flex-end',
            marginTop: '-16px',
            paddingBottom: '18px',
            borderBottom: '1px solid var(--le-rule)',
          }}
        >
          {convCountryOptions.length > 0 && (
            <EditorialCountrySelect
              label="ДЪРЖАВА"
              countries={convCountryOptions}
              selectedCountry={bgCode}
              onSelectCountry={setConvergenceCountry}
              unit={viewMode === 'absolute' ? '%' : ' п.п.'}
            />
          )}

          <SegmentedControl
            label="ДАННИ"
            ariaLabel="Данни"
            options={[
              { id: 'deposits', label: 'Депозити' },
              { id: 'mortgages', label: 'Кредити' },
            ]}
            selectedId={convergenceDatasetType}
            onSelect={(val) => {
              const nextType = val as 'deposits' | 'mortgages';
              setConvergenceDatasetType(nextType);
              if (nextType === 'mortgages') {
                setViewMode('absolute');
                if (!['upTo1y', '1to5y', '5to10y', 'over10y'].includes(convergenceMaturity)) {
                  setConvergenceMaturity('upTo1y');
                }
              } else if (!['upTo1y', 'over1y', 'over2y', 'composite'].includes(convergenceMaturity)) {
                setConvergenceMaturity('upTo1y');
              }
            }}
          />

          {convergenceDatasetType === 'deposits' && (
            <SegmentedControl
              label="ИЗГЛЕД"
              ariaLabel="Изглед"
              options={[
                { id: 'absolute', label: 'Спредове' },
                { id: 'premiums', label: 'Матуритетни спредове' },
              ]}
              selectedId={viewMode}
              onSelect={(id) => setViewMode(id as ViewMode)}
            />
          )}

          {viewMode === 'absolute' && (
            <SegmentedControl
              label="СРОК"
              ariaLabel="Срок"
              options={
                convergenceDatasetType === 'deposits'
                  ? [
                      { id: 'upTo1y', label: 'до 1 г.' },
                      { id: 'over1y', label: '1–2 г.' },
                      { id: 'over2y', label: 'над 2 г.' },
                      { id: 'composite', label: 'Композитен' },
                    ]
                  : [
                      { id: 'upTo1y', label: 'до 1 г.' },
                      { id: '1to5y', label: '1–5 г.' },
                      { id: '5to10y', label: '5–10 г.' },
                      { id: 'over10y', label: 'над 10 г.' },
                    ]
              }
              selectedId={convergenceMaturity}
              onSelect={setConvergenceMaturity}
            />
          )}

          {convergenceDatasetType === 'deposits' && viewMode === 'premiums' && (
            <SegmentedControl
              label="МАТУРИТЕТЕН СПРЕД"
              ariaLabel="Матуритетен спред"
              options={[
                { id: '2y_vs_upTo1y', label: 'Над 2 г. − до 1 г.' },
                { id: '1y_vs_upTo1y', label: 'Над 1 г. − до 1 г.' },
                { id: '2y_vs_over1y', label: 'Над 2 г. − над 1 г.' },
              ]}
              selectedId={selectedMaturitySpread}
              onSelect={(id) => setSelectedMaturitySpread(id as any)}
            />
          )}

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
              ПЕРИОД
            </span>
            <PeriodPills
              ariaLabel="Период"
              options={[
                { id: '1y', label: '1 г.' },
                { id: '3y', label: '3 г.' },
                { id: '5y', label: '5 г.' },
                { id: 'max', label: 'Всички' },
              ]}
              selectedId={convergenceTimeRange}
              onSelect={(id) => setConvergenceTimeRange(id as any)}
            />
          </div>

          {sortedDates.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginLeft: 'auto' }}>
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
                label={formatEditorialMonthYearBg(selectedDate)}
                canPrev={canPrevConvMonth}
                canNext={canNextConvMonth}
                onPrev={() => canPrevConvMonth && setSelectedDate(sortedDates[convDateIdx + 1])}
                onNext={() => canNextConvMonth && setSelectedDate(sortedDates[convDateIdx - 1])}
                prevAriaLabel="Предишен месец"
                nextAriaLabel="Следващ месец"
              />
            </div>
          )}
        </section>

        <FigureRow ariaLabel="Ключови показатели за конвергенция">
          <FigureCell
            label={viewMode === 'absolute' ? 'Среден 12 м. спред' : 'Среден 12 м. матуритетен спред'}
            swatchColor="var(--le-series-1)"
            value={formatSignedDecimal(viewMode === 'absolute' ? avg12Spread : avg12TpSpread, 2)}
            unit=" п.п."
            delta={
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--le-text-secondary)',
                }}
              >
                {viewMode === 'absolute' ? trend : tpTrend}
              </span>
            }
            description={
              viewMode === 'absolute'
                ? `Текущ: ${currentSpread !== null ? formatSignedDecimal(currentSpread, 2) : '—'} п.п. спрямо U2 (${targetEzRate !== null ? formatPercent(targetEzRate, 2) : '—'}) · |спред| ${formatDecimal(absMa12Spread, 2)} срещу ${formatDecimal(Math.abs(avgSpreadPrev), 2)} преди 12 м.`
                : `Текущ: ${formatSignedDecimal(tpDifference, 2)} п.п. спрямо U2 · |спред| ${formatDecimal(Math.abs(avg12TpSpread), 2)} срещу ${formatDecimal(Math.abs(avgTpSpreadPrev), 2)} преди 12 м.`
            }
          />

          <FigureCell
            label="Ниво спрямо дисперсията"
            swatchColor="var(--le-series-neutral)"
            value={spreadLevelCategory}
            valueStyle={{ fontSize: 'clamp(20px, 2.5vw, 26px)', lineHeight: 1.2 }}
            delta={
              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '12px',
                  color: 'var(--le-text-secondary)',
                }}
              >
                |спред| / σ̄12 = {formatDecimal(absMa12Spread, 2)} /{' '}
                {sigmaBar12 !== null ? formatDecimal(sigmaBar12, 2) : '—'} ={' '}
                {spreadRatio !== null ? formatDecimal(spreadRatio, 2) : '—'}
              </span>
            }
            description={
              viewMode === 'absolute'
                ? `Коефициент на вариация (CV): ${formatDecimal(ezCV, 1)}%`
                : `${negTpCount} от ${ezCount} държави с отрицателен спред`
            }
          />

          <FigureCell
            label="Дисперсия (σ_t)"
            swatchColor="var(--le-series-2)"
            value={formatDecimal(ezSigma, 2)}
            unit=" п.п."
            delta={
              cardDelta12Sigma !== null ? (
                <DeltaText diff={cardDelta12Sigma} suffix=" за 12 м." />
              ) : (
                <DeltaText staticText="преди 12 м.: —" />
              )
            }
            description={`ЕЗ без ${bgCode} (${ezCount} държави, μ = ${
              viewMode === 'absolute'
                ? formatPercent(ezMean, 2)
                : `${formatSignedDecimal(ezMean, 2)} п.п.`
            })${
              pctLowerThanHistorical !== null && firstSigmaDate
                ? ` · по-ниско от ${pctLowerThanHistorical}% от месеците`
                : ''
            }`}
          />

          <FigureCell
            label={`Z-score (${getCountryNameBg(bgCode)})`}
            swatchColor="var(--le-accent)"
            value={formatSignedDecimal(currentZ, 2)}
            delta={
              has12mZ ? (
                <DeltaText diff={zChange} includeUnit={false} suffix=" за 12 м." />
              ) : (
                <DeltaText staticText="преди 12 м.: —" />
              )
            }
            description={`преди 12 м.: ${
              has12mZ ? formatSignedDecimal(z12Ago, 2) : '—'
            } · диапазон: ${formatDecimal(minZ, 2)} до +${formatDecimal(maxZ, 2)}`}
          />
        </FigureRow>

        <div
          style={{
            marginTop: '-18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            fontSize: '12px',
            color: 'var(--le-text-muted)',
            lineHeight: 1.5,
          }}
        >
          <div>
            {viewMode === 'absolute'
              ? `* Агрегатът U2 съдържа и самата ${bgCode} (претеглена по обеми); „ЕЗ без ${bgCode}“ е непретеглено средно на останалите ${ezCount} държави (спред ${targetBgRate !== null && ezMean !== null ? `${formatSignedDecimal(targetBgRate - ezMean, 2)} п.п.` : '—'}).`
              : `* Матуритетен спред на ${bgCode} (${chartData.length > 0 && chartData[chartData.length - 1]?.tpBg != null ? `${formatSignedDecimal(chartData[chartData.length - 1].tpBg, 2)} п.п.` : '—'}) спрямо U2 и спрямо непретеглената средна на останалите ${ezCount} държави (${chartData.length > 0 && chartData[chartData.length - 1]?.tpBg != null && ezMean !== null ? `${formatSignedDecimal(chartData[chartData.length - 1].tpBg! - ezMean, 2)} п.п.` : '—'}).`}
          </div>
          {maxZItem && (
            <div>
              {maxZBgVol !== null && maxZBgVol !== undefined && !isNaN(Number(maxZBgVol))
                ? `* Историческият максимум на Z-score за ${getCountryNameBg(bgCode)} (+${formatDecimal(maxZ, 2)} през ${formatEditorialMonthYearBg(maxZItem.date).toLowerCase()} г.) е реализиран при обем от ${formatDecimal(Number(maxZBgVol), 2)} млн. €.`
                : `* Историческият максимум на Z-score за ${getCountryNameBg(bgCode)} е +${formatDecimal(maxZ, 2)}, регистриран през ${formatEditorialMonthYearBg(maxZItem.date).toLowerCase()} г.`}
            </div>
          )}
        </div>



        {/* Charts */}
        {finalChartData.length === 0 ? (
          <section
            aria-label="Липсващи данни за графиката"
            style={{
              background: 'var(--le-bg-panel)',
              border: '1px solid var(--le-rule-soft)',
              borderRadius: '4px',
              padding: '44px 32px',
              maxWidth: '680px',
            }}
          >
            <h2 className="le-h2">Няма налични данни за избраните параметри</h2>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '15px',
                lineHeight: 1.6,
                color: 'var(--le-text-secondary)',
              }}
            >
              Няма заредени серии за избрания матуритет/спред за {getCountryNameBg(bgCode)}.
            </p>
          </section>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
            <SegmentedControl
              ariaLabel="Тип графика"
              options={[
                { id: 'rates', label: 'Лихви и спредове' },
                { id: 'sigma', label: 'Дисперсия (σ_t)' },
                { id: 'zscores', label: 'Z-scores' },
              ]}
              selectedId={convergenceChartType}
              onSelect={(id) => setConvergenceChartType(id as 'rates' | 'sigma' | 'zscores')}
            />

            {convergenceChartType === 'rates' && (() => {
              const ratesSeries = finalChartData
                .map((item) => {
                  const ts = new Date(item.date).getTime();
                  const vBg = viewMode === 'absolute' ? item.rateBg : item.tpBg;
                  const vEz = viewMode === 'absolute' ? item.rateEz : item.tpEz;
                  const vSpread = viewMode === 'absolute' ? item.spread : item.tpSpread;
                  const spreadBand =
                    vBg !== null && vEz !== null ? [Math.min(vBg, vEz), Math.max(vBg, vEz)] : null;
                  return { ...item, ts, vBg, vEz, vSpread, spreadBand };
                })
                .filter((r) => Number.isFinite(r.ts));

              const vals = ratesSeries.flatMap((r) => [r.vBg, r.vEz]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
              const rateAxis = computeEvenYAxis(
                vals.length > 0 ? Math.min(...vals) : 0,
                vals.length > 0 ? Math.max(...vals) : 4,
                { includeZero: true, allowHalfStep: true }
              );
              const unitSuffix = viewMode === 'absolute' ? '%' : ' п.п.';
              const spreadTitleSuffix =
                selectedMaturitySpread === '2y_vs_upTo1y'
                  ? 'Над 2 г. − до 1 г.'
                  : selectedMaturitySpread === '1y_vs_upTo1y'
                    ? 'Над 1 г. − до 1 г.'
                    : 'Над 2 г. − над 1 г.';
              const chartTitle =
                viewMode === 'absolute'
                  ? `${getCountryNameBg(bgCode)} срещу Еврозоната (${convergenceDatasetType === 'deposits' ? 'депозити' : 'кредити'})`
                  : `Матуритетни спредове (${spreadTitleSuffix})`;

              return (
                <ChartPanel
                  ariaLabel={chartTitle}
                  title={chartTitle}
                  legendSlot={
                    <div
                      style={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '8px 16px',
                        fontSize: '12px',
                        color: 'var(--le-text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '16px', height: '3px', background: EDITORIAL_CHART_COLORS.series1 }}
                        />
                        <span>{getCountryNameBg(bgCode)}</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '16px', height: 0, borderTop: '2px dashed var(--le-series-neutral)' }}
                        />
                        <span>Еврозона (U2)</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '14px', height: '8px', background: EDITORIAL_CHART_COLORS.bandSpread }}
                        />
                        <span>Спред (п.п.)</span>
                      </span>
                    </div>
                  }
                  captionLeft={
                    ratesSeries.length > 0
                      ? `Данни от ${formatEditorialMonthYearBg(ratesSeries[0].date).toLowerCase()} г. · Засенчена площ: спред спрямо U2`
                      : ''
                  }
                  sourceRight="Източник: ECB Data Portal и БНБ"
                >
                  <EditorialChartBox height={340}>
                    {(chartWidth, chartHeight) => (
                      <ComposedChart
                        width={chartWidth}
                        height={chartHeight}
                        data={ratesSeries}
                        margin={{ top: 10, right: 14, left: 4, bottom: 6 }}
                      >
                        <CartesianGrid {...EDITORIAL_GRID_PROPS} />
                        <XAxis
                          dataKey="ts"
                          type="number"
                          scale="time"
                          domain={['dataMin', 'dataMax']}
                          ticks={rateTsTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) => formatConvTsTick(Number(val), convergenceTimeRange)}
                          tickLine={false}
                          axisLine={false}
                          dy={8}
                          minTickGap={36}
                        />
                        <YAxis
                          domain={rateAxis.yDomain}
                          ticks={rateAxis.yTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) =>
                            viewMode === 'absolute'
                              ? formatAxisPercent(Number(val), 2)
                              : `${formatDecimal(Number(val), 2)} п.п.`
                          }
                          tickLine={false}
                          axisLine={false}
                          width={viewMode === 'absolute' ? 56 : 68}
                        />
                        <ReferenceLine y={0} stroke={EDITORIAL_CHART_COLORS.zeroLine} strokeWidth={1} />
                        <Area
                          type="monotone"
                          dataKey="spreadBand"
                          fill={EDITORIAL_CHART_COLORS.bandSpread}
                          fillOpacity={1}
                          stroke="none"
                          activeDot={false}
                          isAnimationActive={false}
                          tooltipType="none"
                        />
                        <Line
                          type="monotone"
                          dataKey="vBg"
                          stroke={EDITORIAL_CHART_COLORS.series1}
                          strokeWidth={2.8}
                          dot={false}
                          activeDot={{ r: 4 }}
                          connectNulls={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="vEz"
                          stroke={EDITORIAL_CHART_COLORS.seriesNeutral}
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          dot={false}
                          activeDot={{ r: 4 }}
                          connectNulls={false}
                          isAnimationActive={false}
                        />
                        <Tooltip
                          content={
                            <EditorialChartTooltip
                              dateFormatter={(d) => `${formatEditorialMonthYearBg(d)} г.`}
                              seriesConfig={[
                                {
                                  dataKey: 'vBg',
                                  label: getCountryNameBg(bgCode),
                                  color: EDITORIAL_CHART_COLORS.series1,
                                  decimals: 2,
                                  unit: unitSuffix,
                                },
                                {
                                  dataKey: 'vEz',
                                  label: 'Еврозона (U2)',
                                  color: EDITORIAL_CHART_COLORS.seriesNeutral,
                                  decimals: 2,
                                  unit: unitSuffix,
                                },
                                {
                                  dataKey: 'vSpread',
                                  label: 'Спред',
                                  color: EDITORIAL_CHART_COLORS.series1,
                                  decimals: 2,
                                  unit: ' п.п.',
                                },
                              ]}
                            />
                          }
                        />
                      </ComposedChart>
                    )}
                  </EditorialChartBox>
                </ChartPanel>
              );
            })()}

            {convergenceChartType === 'sigma' && (() => {
              const sigmaSeries = finalSigmaHistory
                .map((item) => ({ ...item, ts: new Date(item.date).getTime() }))
                .filter((r) => Number.isFinite(r.ts) && r.sigma !== null);
              const sigmaVals = sigmaSeries.map((r) => r.sigma as number);
              const sigmaAxis = computeEvenYAxis(
                sigmaVals.length > 0 ? Math.min(...sigmaVals) : 0,
                sigmaVals.length > 0 ? Math.max(...sigmaVals) : 1,
                { includeZero: true, candidateSteps: [0.1, 0.2, 0.25, 0.5, 1, 2] }
              );

              return (
                <ChartPanel
                  ariaLabel="Динамика на дисперсията"
                  title="Динамика на междудържавното стандартно отклонение (σ_t)"
                  legendSlot={
                    <div
                      style={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '8px 16px',
                        fontSize: '12px',
                        color: 'var(--le-text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '16px', height: '3px', background: EDITORIAL_CHART_COLORS.series2 }}
                        />
                        <span>σ_t (п.п.)</span>
                      </span>
                      <span className="le-mono" style={{ fontFamily: 'var(--le-font-mono)' }}>
                        Δσ_t (1 м.): {formatSignedDecimal(deltaSigma, 3)} п.п.
                        {sigmaHistory.length >= 13 ? ` · за 12 м.: ${formatSignedDecimal(pctDeltaSigma, 1)}%` : ''}
                      </span>
                    </div>
                  }
                  captionLeft={
                    sigmaSeries.length > 0
                      ? `Данни от ${formatEditorialMonthYearBg(sigmaSeries[0].date).toLowerCase()} г. · Панел ЕЗ без ${bgCode}`
                      : ''
                  }
                  sourceRight="Източник: ECB Data Portal и БНБ"
                >
                  <EditorialChartBox height={340}>
                    {(chartWidth, chartHeight) => (
                      <LineChart
                        width={chartWidth}
                        height={chartHeight}
                        data={sigmaSeries}
                        margin={{ top: 10, right: 14, left: 4, bottom: 6 }}
                      >
                        <CartesianGrid {...EDITORIAL_GRID_PROPS} />
                        <XAxis
                          dataKey="ts"
                          type="number"
                          scale="time"
                          domain={['dataMin', 'dataMax']}
                          ticks={sigmaTsTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) => formatConvTsTick(Number(val), convergenceTimeRange)}
                          tickLine={false}
                          axisLine={false}
                          dy={8}
                          minTickGap={36}
                        />
                        <YAxis
                          domain={sigmaAxis.yDomain}
                          ticks={sigmaAxis.yTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) => `${formatDecimal(Number(val), 2)} п.п.`}
                          tickLine={false}
                          axisLine={false}
                          width={64}
                        />
                        <ReferenceLine y={0} stroke={EDITORIAL_CHART_COLORS.zeroLine} strokeWidth={1} />
                        <Line
                          type="monotone"
                          dataKey="sigma"
                          stroke={EDITORIAL_CHART_COLORS.series2}
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 4 }}
                          connectNulls={false}
                          isAnimationActive={false}
                        />
                        <Tooltip
                          content={
                            <EditorialChartTooltip
                              dateFormatter={(d) => `${formatEditorialMonthYearBg(d)} г.`}
                              seriesConfig={[
                                {
                                  dataKey: 'sigma',
                                  label: 'Стандартно отклонение (σ_t)',
                                  color: EDITORIAL_CHART_COLORS.series2,
                                  decimals: 3,
                                  unit: ' п.п.',
                                },
                              ]}
                              extraFooter={(row) =>
                                viewMode === 'absolute' && typeof row.cv === 'number'
                                  ? `Коефициент на вариация (CV): ${formatDecimal(row.cv, 1)}%`
                                  : null
                              }
                            />
                          }
                        />
                      </LineChart>
                    )}
                  </EditorialChartBox>
                </ChartPanel>
              );
            })()}

            {convergenceChartType === 'zscores' && (() => {
              const zSeries = finalSigmaHistory
                .filter((h) => h.bgZ !== null)
                .map((item) => ({ ...item, ts: new Date(item.date).getTime() }))
                .filter((r) => Number.isFinite(r.ts));
              const zVals = zSeries.map((r) => r.bgZ as number);
              const zAxis = computeEvenYAxis(
                Math.min(-2, ...(zVals.length > 0 ? zVals : [0])),
                Math.max(2, ...(zVals.length > 0 ? zVals : [0])),
                { includeZero: true, candidateSteps: [1, 2] }
              );
              const zTsTicks = getCalendarTicks(zSeries, convergenceTimeRange)
                .map((d) => new Date(d).getTime())
                .filter((t) => Number.isFinite(t));

              return (
                <ChartPanel
                  ariaLabel="Исторически Z-score"
                  title={`Исторически Z-score на ${getCountryNameBg(bgCode)}`}
                  legendSlot={
                    <div
                      style={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '8px 16px',
                        fontSize: '12px',
                        color: 'var(--le-text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '16px', height: '3px', background: EDITORIAL_CHART_COLORS.series1 }}
                        />
                        <span>Z-score ({bgCode})</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          aria-hidden="true"
                          style={{ width: '16px', height: 0, borderTop: '1px dashed var(--le-rule)' }}
                        />
                        <span>Граници ±1σ, ±2σ</span>
                      </span>
                    </div>
                  }
                  captionLeft={
                    zSeries.length > 0
                      ? `Данни от ${formatEditorialMonthYearBg(zSeries[0].date).toLowerCase()} г. · ${getCountryNameBg(bgCode)} не участва в μ и σ`
                      : ''
                  }
                  sourceRight="Източник: ECB Data Portal и БНБ"
                >
                  <EditorialChartBox height={340}>
                    {(chartWidth, chartHeight) => (
                      <LineChart
                        width={chartWidth}
                        height={chartHeight}
                        data={zSeries}
                        margin={{ top: 10, right: 14, left: 4, bottom: 6 }}
                      >
                        <CartesianGrid {...EDITORIAL_GRID_PROPS} />
                        <XAxis
                          dataKey="ts"
                          type="number"
                          scale="time"
                          domain={['dataMin', 'dataMax']}
                          ticks={zTsTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) => formatConvTsTick(Number(val), convergenceTimeRange)}
                          tickLine={false}
                          axisLine={false}
                          dy={8}
                          minTickGap={36}
                        />
                        <YAxis
                          domain={zAxis.yDomain}
                          ticks={zAxis.yTicks}
                          tick={EDITORIAL_AXIS_TICK_STYLE}
                          tickFormatter={(val) => formatSignedDecimal(Number(val), 1)}
                          tickLine={false}
                          axisLine={false}
                          width={48}
                        />
                        <ReferenceLine y={0} stroke={EDITORIAL_CHART_COLORS.zeroLine} strokeWidth={1.2} />
                        <ReferenceLine y={1} stroke="var(--le-rule)" strokeDasharray="4 4" />
                        <ReferenceLine y={-1} stroke="var(--le-rule)" strokeDasharray="4 4" />
                        <ReferenceLine y={2} stroke="var(--le-rule)" strokeDasharray="4 4" />
                        <ReferenceLine y={-2} stroke="var(--le-rule)" strokeDasharray="4 4" />
                        <Line
                          type="monotone"
                          dataKey="bgZ"
                          stroke={EDITORIAL_CHART_COLORS.series1}
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 4 }}
                          connectNulls={false}
                          isAnimationActive={false}
                        />
                        <Tooltip
                          content={
                            <EditorialChartTooltip
                              dateFormatter={(d) => `${formatEditorialMonthYearBg(d)} г.`}
                              seriesConfig={[
                                {
                                  dataKey: 'bgZ',
                                  label: `Z-score (${bgCode})`,
                                  color: EDITORIAL_CHART_COLORS.series1,
                                  decimals: 2,
                                  unit: '',
                                },
                              ]}
                            />
                          }
                        />
                      </LineChart>
                    )}
                  </EditorialChartBox>
                </ChartPanel>
              );
            })()}
          </div>
        )}

        <ZScoreBarList
          title="Стандартизирани отклонения по държави (Z-scores)"
          subtitle={`Z-score спрямо останалите ${ezCount} държави от еврозоната (${getCountryNameBg(bgCode)} не участва в μ и σ) · кликнете за избор на фокус`}
          items={sortedDotPlotData.map((item) => ({
            code: item.code,
            name: item.name,
            zScore: item.zScore,
            z12Ago: item.z12Ago,
            isFocus: Boolean(item.isComparison),
          }))}
          mode={dotPlotMode}
          onModeChange={setDotPlotMode}
          sortBy={matrixSortBy}
          onSortByChange={setMatrixSortBy}
          zBound={zBound}
          onSelectCountry={setConvergenceCountry}
          footnote={`Фокусната държава (${getCountryNameBg(bgCode)}) е извън извадката (leave-one-out съпоставка) и не участва в μ и σ на останалите ${ezCount} държави.`}
        />

        {/* ECB Sigma-Convergence & Country Contribution Matrix */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '100%' }}>

          {/* Step 2: Focus country position & 24M rank history */}
          {bgAnalysisItem && (() => {
            const validRanks = rankHistory24m.filter(
              (h) => h.rateRank !== null && h.proximityRank !== null
            );
            const nPts = validRanks.length;
            const maxTot = nPts > 0 ? Math.max(...validRanks.map((h) => h.total), 21) : 21;
            const svgW = 200;
            const svgH = 54;
            const padX = 4;
            const padY = 6;
            const innerW = svgW - 2 * padX;
            const innerH = svgH - 2 * padY;
            const getRankX = (i: number) =>
              (padX + (nPts > 1 ? (i / (nPts - 1)) * innerW : innerW / 2)).toFixed(1);
            const getRankY = (r: number) =>
              (padY + (maxTot > 1 ? ((r - 1) / (maxTot - 1)) * innerH : innerH / 2)).toFixed(1);
            const ptsRate = validRanks
              .map((h, i) => `${getRankX(i)},${getRankY(h.rateRank!)}`)
              .join(' ');
            const ptsProx = validRanks
              .map((h, i) => `${getRankX(i)},${getRankY(h.proximityRank!)}`)
              .join(' ');

            return (
              <section
                aria-label={`Позиция на ${getCountryNameBg(bgCode)}`}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px 16px' }}>
                  <h2 className="le-h2">Позиция на {getCountryNameBg(bgCode)}</h2>
                  <span style={{ fontSize: '13px', color: 'var(--le-text-muted)' }}>
                    Leave-one-out съпоставка спрямо панела от {ezCount} държави в еврозоната
                  </span>
                </div>

                <FigureRow ariaLabel="Позиция и рангове">
                  <FigureCell
                    label={viewMode === 'absolute' ? 'Текуща лихва' : 'Национален спред'}
                    swatchColor="var(--le-accent)"
                    value={
                      viewMode === 'absolute'
                        ? formatDecimal(bgAnalysisItem.rate, 2)
                        : formatSignedDecimal(bgAnalysisItem.rate, 2)
                    }
                    unit={viewMode === 'absolute' ? '%' : ' п.п.'}
                    delta={<DeltaText diff={bgAnalysisItem.spread} suffix=" спрямо μ" />}
                    description={`Z-score: ${formatSignedDecimal(bgAnalysisItem.zScore, 2)}`}
                  />

                  <FigureCell
                    label={viewMode === 'absolute' ? 'Ранг по лихва' : 'Ранг по спред'}
                    swatchColor="var(--le-series-1)"
                    value={`№ ${bgAnalysisItem.rateRank}`}
                    valueStyle={{ fontFamily: 'var(--le-font-sans)' }}
                    unit={` от ${totalPanelCountriesCount}`}
                    description="1 = най-висока стойност"
                  />

                  <FigureCell
                    label="Ранг по близост (|Z|)"
                    swatchColor="var(--le-series-neutral)"
                    value={`№ ${bgAnalysisItem.proximityRank}`}
                    valueStyle={{ fontFamily: 'var(--le-font-sans)' }}
                    unit={` от ${totalPanelCountriesCount}`}
                    delta={
                      deltaAbsZ !== null ? (
                        <DeltaText
                          diff={deltaAbsZ}
                          includeUnit={false}
                          suffix={
                            deltaAbsZ < -0.005
                              ? ' (към центъра)'
                              : deltaAbsZ > 0.005
                                ? ' (навън)'
                                : ' (без промяна)'
                          }
                        />
                      ) : (
                        <DeltaText staticText="без 12 м. база" />
                      )
                    }
                    description="1 = най-близо до средното"
                  />

                  <div className="le-figure-cell">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '18px',
                          height: '3px',
                          background: 'var(--le-series-1)',
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--le-text-secondary)',
                          lineHeight: 1.3,
                        }}
                      >
                        Ранг за 24 месеца
                      </span>
                    </div>

                    {nPts >= 2 ? (
                      <svg
                        width="100%"
                        height={svgH}
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        preserveAspectRatio="none"
                        role="img"
                        aria-label="24-месечна динамика на ранговете"
                        style={{ display: 'block', marginTop: '4px' }}
                      >
                        <line
                          x1={padX}
                          y1={padY}
                          x2={padX + innerW}
                          y2={padY}
                          stroke="var(--le-rule-soft)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <line
                          x1={padX}
                          y1={padY + innerH}
                          x2={padX + innerW}
                          y2={padY + innerH}
                          stroke="var(--le-rule-soft)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <polyline
                          points={ptsProx}
                          fill="none"
                          stroke="var(--le-series-neutral)"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <polyline
                          points={ptsRate}
                          fill="none"
                          stroke="var(--le-series-1)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <div style={{ fontSize: '13px', color: 'var(--le-text-muted)', padding: '12px 0' }}>
                        Недостатъчна история
                      </div>
                    )}

                    <div style={{ fontSize: '12px', color: 'var(--le-text-muted)', lineHeight: 1.45 }}>
                      1 = най-горе · плътна: ниво · пунктир: близост
                    </div>
                  </div>
                </FigureRow>
              </section>
            );
          })()}

          {/* Variance & Z-score Distribution Table */}
          {(() => {
            const maxTableWeight = Math.max(...sortedTableData.map((d) => d.weight || 0), 10);
            const sortArrow = (key: string) =>
              tableSortKey === key ? (tableSortOrder === 'asc' ? ' ↑' : ' ↓') : '';
            const thStyle = (align: 'left' | 'right'): React.CSSProperties => ({
              textAlign: align,
              padding: '12px 10px',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--le-text-muted)',
              borderBottom: '1px solid var(--le-rule)',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              userSelect: 'none',
            });

            return (
              <section
                aria-label="Разпределение по Z-score и принос към дисперсията"
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: '10px 16px',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px 16px' }}>
                    <h2 className="le-h2">Разпределение по Z-score и принос към дисперсията</h2>
                    <span style={{ fontSize: '13px', color: 'var(--le-text-muted)' }}>
                      {totalPanelCountriesCount} държави · кликнете заглавие за сортиране
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    style={{
                      minHeight: '36px',
                      padding: '0 4px',
                      border: 0,
                      background: 'transparent',
                      color: 'var(--le-accent)',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    }}
                  >
                    Изтегли CSV
                  </button>
                </div>

                <div
                  style={{
                    overflowX: 'auto',
                    borderTop: '2px solid var(--le-rule-strong)',
                    width: '100%',
                  }}
                >
                  <table
                    aria-label="Разпределение по Z-score и принос към дисперсията"
                    style={{
                      width: '100%',
                      minWidth: '920px',
                      borderCollapse: 'collapse',
                      fontSize: '13px',
                    }}
                  >
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          onClick={() => handleTableSort('name')}
                          style={{ ...thStyle('left'), paddingLeft: 0 }}
                        >
                          Държава{sortArrow('name')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('rate')} style={thStyle('right')}>
                          {viewMode === 'absolute' ? 'Лихва (%)' : 'Спред (п.п.)'}
                          {sortArrow('rate')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('spread')} style={thStyle('right')}>
                          Спред vs μ{sortArrow('spread')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('zScore')} style={thStyle('right')}>
                          Z{sortArrow('zScore')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('absZ')} style={thStyle('right')}>
                          |Z|{sortArrow('absZ')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('weight')} style={thStyle('right')}>
                          Принос към σ²{sortArrow('weight')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('rateRank')} style={thStyle('right')}>
                          {viewMode === 'absolute' ? 'Ранг (лихва)' : 'Ранг (спред)'}
                          {sortArrow('rateRank')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('proximityRank')} style={thStyle('right')}>
                          Ранг (|Z|){sortArrow('proximityRank')}
                        </th>
                        <th scope="col" onClick={() => handleTableSort('z12Ago')} style={thStyle('right')}>
                          Z преди 12 м.{sortArrow('z12Ago')}
                        </th>
                        <th
                          scope="col"
                          onClick={() => handleTableSort('deltaAbsZ')}
                          style={{ ...thStyle('right'), paddingRight: 0 }}
                        >
                          Δ|Z|{sortArrow('deltaAbsZ')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedTableData.map((item) => {
                        const isFocus = item.isComparison;
                        const rowBg = isFocus ? 'var(--le-bg-selected)' : 'transparent';
                        const spreadColor =
                          item.spread > 0.005
                            ? 'var(--le-delta-up)'
                            : item.spread < -0.005
                              ? 'var(--le-delta-down)'
                              : 'var(--le-text-muted)';
                        const deltaColor =
                          item.deltaAbsZ !== null
                            ? item.deltaAbsZ > 0.005
                              ? 'var(--le-delta-up)'
                              : item.deltaAbsZ < -0.005
                                ? 'var(--le-delta-down)'
                                : 'var(--le-text-muted)'
                            : 'var(--le-text-muted)';
                        const weightPctWidth =
                          !isFocus && item.weight !== null && maxTableWeight > 0
                            ? Math.min(100, Math.max(0, (item.weight / maxTableWeight) * 100))
                            : 0;

                        return (
                          <tr
                            key={item.code}
                            onClick={() => setConvergenceCountry(item.code)}
                            style={{
                              background: rowBg,
                              cursor: 'pointer',
                              borderBottom: '1px solid var(--le-rule-soft)',
                            }}
                          >
                            <td
                              style={{
                                padding: '10px 10px 10px 0',
                                fontWeight: isFocus ? 700 : 500,
                                color: isFocus ? 'var(--le-accent)' : 'var(--le-ink)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.name}{' '}
                              <span style={{ fontSize: '12px', color: 'var(--le-text-muted)', fontWeight: 400 }}>
                                ({item.code})
                              </span>
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px',
                                fontWeight: isFocus ? 600 : 400,
                                color: 'var(--le-ink)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {viewMode === 'absolute'
                                ? formatDecimal(item.rate, 2)
                                : formatSignedDecimal(item.rate, 2)}
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px',
                                fontWeight: isFocus ? 600 : 400,
                                color: spreadColor,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {Math.abs(item.spread) < 0.005 ? '0,00' : formatSignedDecimal(item.spread, 2)}
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px',
                                fontWeight: isFocus ? 600 : 400,
                                color: 'var(--le-ink-body)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {Math.abs(item.zScore) < 0.005 ? '0,00' : formatSignedDecimal(item.zScore, 2)}
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px',
                                color: 'var(--le-ink-body)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {formatDecimal(item.absZ, 2)}
                            </td>

                            <td style={{ padding: '10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {isFocus ? (
                                <span style={{ fontSize: '12px', color: 'var(--le-text-muted)', fontStyle: 'italic' }}>
                                  извън панела
                                </span>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                  <span
                                    aria-hidden="true"
                                    style={{
                                      width: '58px',
                                      height: '6px',
                                      borderRadius: '1px',
                                      background: 'var(--le-bg-sunken)',
                                      position: 'relative',
                                      display: 'inline-block',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    <span
                                      style={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: `${weightPctWidth.toFixed(1)}%`,
                                        background: 'var(--le-series-2)',
                                      }}
                                    />
                                  </span>
                                  <span
                                    className="le-mono"
                                    style={{
                                      fontFamily: 'var(--le-font-mono)',
                                      fontSize: '13px',
                                      minWidth: '44px',
                                      textAlign: 'right',
                                      color: 'var(--le-ink-body)',
                                    }}
                                  >
                                    {formatPercent(item.weight, 1)}
                                  </span>
                                </span>
                              )}
                            </td>

                            <td
                              style={{
                                fontFamily: 'var(--le-font-sans)',
                                textAlign: 'right',
                                padding: '10px',
                                color: 'var(--le-ink-body)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              № {item.rateRank}{' '}
                              <span style={{ fontSize: '11px', color: 'var(--le-text-muted)' }}>
                                от {totalPanelCountriesCount}
                              </span>
                            </td>

                            <td
                              style={{
                                fontFamily: 'var(--le-font-sans)',
                                textAlign: 'right',
                                padding: '10px',
                                color: 'var(--le-ink-body)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              № {item.proximityRank}{' '}
                              <span style={{ fontSize: '11px', color: 'var(--le-text-muted)' }}>
                                от {totalPanelCountriesCount}
                              </span>
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px',
                                color: 'var(--le-text-secondary)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.z12Ago !== null
                                ? Math.abs(item.z12Ago) < 0.005
                                  ? '0,00'
                                  : formatSignedDecimal(item.z12Ago, 2)
                                : '—'}
                            </td>

                            <td
                              className="le-mono"
                              style={{
                                fontFamily: 'var(--le-font-mono)',
                                textAlign: 'right',
                                padding: '10px 0 10px 10px',
                                color: deltaColor,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.deltaAbsZ !== null
                                ? Math.abs(item.deltaAbsZ) < 0.005
                                  ? '0,00'
                                  : formatSignedDecimal(item.deltaAbsZ, 2)
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <p style={{ margin: 0, fontSize: '12px', color: 'var(--le-text-muted)', lineHeight: 1.55 }}>
                  <strong style={{ color: 'var(--le-text-secondary)', fontWeight: 600 }}>Методология:</strong>{' '}
                  {viewMode === 'absolute'
                    ? 'Междудържавното стандартно отклонение измерва общото разсейване на националните лихви около средното за анализираните държави. Намаляването му показва сближаване на лихвените условия, а увеличаването — нарастваща хетерогенност. Ранжирането на държавите по стандартизирано отклонение е авторско аналитично разширение.'
                    : 'Междудържавното стандартно отклонение измерва общото разсейване на националните матуритетни спредове около средната за анализираните държави. Намаляването му показва сближаване на формата на лихвените криви (конвергенция на срочната структура), а увеличаването — нарастваща хетерогенност. Ранжирането на държавите по стандартизирано отклонение е авторско аналитично разширение.'}
                </p>
              </section>
            );
          })()}

          {renderAiAnalysisSection()}
        </div>
      </div>
    );
  };

  const quantSubTabs: Array<{ id: SubTab; label: string }> = [
    { id: 'deposits', label: 'Депозити' },
    { id: 'mortgages', label: 'Ипотеки' },
    { id: 'consumer', label: 'Потребителски' },
    { id: 'convergence', label: 'Конвергенция с ЕЗ' },
    { id: 'econometrics', label: 'Иконометрия' },
  ];

  const handleSelectSubTab = (tabId: SubTab) => {
    setActiveSubTab(tabId);
    if (tabId === 'mortgages' || (tabId === 'convergence' && convergenceDatasetType === 'mortgages')) {
      setViewMode('absolute');
    }
    if (tabId === 'deposits' && !['upTo1y', 'over1y', 'over2y'].includes(selectedMaturity)) {
      setSelectedMaturity('upTo1y');
    } else if (
      tabId === 'mortgages' &&
      !['upTo1y', '1to5y', '5to10y', 'over10y'].includes(selectedMaturity)
    ) {
      setSelectedMaturity('upTo1y');
    }
  };

  return (
    <div className="le-module-container">
      {renderTopControls()}

      <nav
        aria-label="Подмодули"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px',
          borderBottom: '1px solid var(--le-rule)',
        }}
      >
        {quantSubTabs.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleSelectSubTab(tab.id)}
              style={{
                padding: '10px 16px',
                marginBottom: '-1px',
                border: isActive ? '1px solid var(--le-rule)' : '1px solid transparent',
                borderBottomColor: isActive ? 'var(--le-bg-panel)' : 'transparent',
                borderRadius: '8px 8px 0 0',
                background: isActive ? 'var(--le-bg-panel)' : 'transparent',
                color: isActive ? 'var(--le-ink)' : 'var(--le-text-secondary)',
                fontWeight: isActive ? 600 : 400,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="flex flex-col w-full gap-8">
        {activeSubTab === 'consumer' || activeSubTab === 'econometrics' ? (
          <section
            aria-label="В процес на разработка"
            style={{
              background: 'var(--le-bg-panel)',
              border: '1px solid var(--le-rule-soft)',
              borderRadius: '4px',
              padding: '44px 32px',
              maxWidth: '680px',
            }}
          >
            <h2 className="le-h2">В процес на разработка</h2>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '15px',
                lineHeight: 1.6,
                color: 'var(--le-text-secondary)',
              }}
            >
              Този модул ще бъде активиран в следващата фаза на проекта.
            </p>
          </section>
        ) : activeDataset.length === 0 ? (
          <section
            aria-label="Липсващи данни"
            style={{
              background: 'var(--le-bg-panel)',
              border: '1px solid var(--le-rule-soft)',
              borderRadius: '4px',
              padding: '44px 32px',
              maxWidth: '680px',
            }}
          >
            <h2 className="le-h2">Няма налични данни</h2>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '15px',
                lineHeight: 1.6,
                color: 'var(--le-text-secondary)',
              }}
            >
              Няма заредени редове за избрания подмодул.
            </p>
          </section>
        ) : activeSubTab === 'convergence' ? (
          renderConvergenceMonitor()
        ) : (
          <>
            {renderDataGridFilters()}
            {renderDataGrid()}
          </>
        )}
      </div>
    </div>
  );
}
