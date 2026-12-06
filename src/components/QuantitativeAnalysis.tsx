import { Fragment, useState, useMemo, useEffect } from 'react';
import { ChevronDown, ChevronUp, ArrowUpDown, ArrowUp, ArrowDown, Download, Activity } from 'lucide-react';
import ModuleLead, { EditorialDateStepper } from './editorial/ModuleLead';
import SegmentedControl from './editorial/SegmentedControl';
import RankList from './editorial/RankList';
import {
  formatDecimal,
  formatSignedDecimal,
  formatMonthYearBg as formatEditorialMonthYearBg,
} from '../utils/formatDisplay';
import { LineChart, Line, BarChart, Bar, Cell, ReferenceLine, LabelList, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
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
  const [hoveredCountryCode, setHoveredCountryCode] = useState<string | null>(null);
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);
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

  // Extract all unique dates in active dataset where the active indicator has valid data, sorted descending
  const sortedDates = useMemo(() => {
    if (!activeDataset || activeDataset.length === 0) return [];
    
    let validRows = activeDataset;
    if (activeSubTab === 'convergence') {
      const pfx = `${convergenceMaturity}_`;
      validRows = activeDataset.filter(r => {
        const bgVal = r[`${pfx}BG`];
        const ezVal = r[`${pfx}U2`];
        return (bgVal !== undefined && bgVal !== null && bgVal !== '') ||
               (ezVal !== undefined && ezVal !== null && ezVal !== '');
      });
    } else if (activeSubTab === 'deposits' || activeSubTab === 'mortgages') {
      const pfx = `${selectedMaturity}_`;
      validRows = activeDataset.filter(r => {
        const bgVal = r[`${pfx}BG`];
        const ezVal = r[`${pfx}U2`];
        return (bgVal !== undefined && bgVal !== null && bgVal !== '') ||
               (ezVal !== undefined && ezVal !== null && ezVal !== '');
      });
    }

    const dates = validRows.map(r => r.date).filter(Boolean);
    return [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  }, [activeDataset, activeSubTab, convergenceMaturity, selectedMaturity]);

  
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
    const prefix = `${selectedMaturity}_`;
    const countriesSet = new Set<string>();
    filteredDataset.forEach(row => {
      Object.keys(row).forEach(k => {
        if (k.startsWith(prefix)) {
          const countryCode = k.replace(prefix, '');
          if (countryCode && 
              !countryCode.includes('EMPTY') && 
              !countryCode.includes('empty') && 
              !countryCode.startsWith('_') && 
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
  }, [filteredDataset, selectedMaturity]);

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
            Данните за {viewMode === 'absolute' ? 'спредовете' : 'матуритетните спредове'} са подготвени. Коментарът се генерира при поискване върху показаните стойности.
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
        <div className="glass-panel p-10 flex flex-col items-center justify-center text-center">
          <Activity size={48} className="text-gray-500 mb-4 opacity-50" />
          <h3 className="text-xl font-bold text-white mb-2">Няма достатъчно данни за този матуритет</h3>
          <p className="text-[var(--text-muted)] max-w-md mb-4">
            В базата данни няма държави със селектирания матуритет ({selectedMaturity}).
          </p>
          <div className="text-left text-xs text-gray-500 bg-black/20 p-4 rounded w-full overflow-auto max-h-40">
            <strong>Debug Info:</strong><br/>
            Заредени записи: {activeDataset?.length || 0}<br/>
            Примерни ключове от първия запис: {activeDataset?.[0] ? Object.keys(activeDataset[0]).join(', ') : 'Няма'}
          </div>
          <select 
              value={selectedMaturity}
              onChange={(e) => setSelectedMaturity(e.target.value)}
              className="mt-4 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-lg px-3 py-1.5"
            >
              <option value="upTo1y">До 1 година</option>
              <option value="over1y">Над 1 година</option>
              <option value="over2y">Над 2 години</option>
              <option value="composite">Композитен индекс</option>
              <option value="growth">Годишен ръст</option>
            </select>
        </div>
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

    const prefix = `${convergenceMaturity}_`;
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
      
      const rawBg = row[`${convergenceMaturity}_${bgCode}`];
      const rawEz = row[`${convergenceMaturity}_${u2Code}`];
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

    const xAxisDateFormatter = (d: any) => {
      const parts = String(d).split('-');
      return parts.length >= 2 ? `${parts[1]}.${parts[0]}` : d;
    };

    const tooltipLabelFormatter = (label: any) => {
      const parts = String(label).split('-');
      if (parts.length >= 2) {
        const y = parts[0];
        const m = parseInt(parts[1], 10);
        const monthsBg = [
          'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
          'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
        ];
        if (m >= 1 && m <= 12) return `${monthsBg[m - 1]} ${y} г.`;
      }
      const dotParts = String(label).split('.');
      if (dotParts.length === 2) {
        const m = parseInt(dotParts[0], 10);
        const y = dotParts[1];
        const monthsBg = [
          'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
          'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
        ];
        if (m >= 1 && m <= 12) return `${monthsBg[m - 1]} ${y} г.`;
      }
      return label;
    };

    // Target period row matching selectedDate directly
    const targetPeriodRow = (selectedDate && filteredConvDataset.find(r => r.date === selectedDate)) 
      || filteredConvDataset[filteredConvDataset.length - 1];
    const rawTargetBg = targetPeriodRow?.[`${convergenceMaturity}_${bgCode}`];
    const rawTargetEz = targetPeriodRow?.[`${convergenceMaturity}_${u2Code}`];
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
        const v = row[`${convergenceMaturity}_${code}`];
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
    let spreadLevelBadgeColor = 'bg-gray-800/50 text-gray-300 border border-gray-700/40';

    if (spreadRatio !== null) {
      if (spreadRatio < 1.0) {
        spreadLevelCategory = 'Близо до центъра';
        spreadLevelBadgeColor = 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40';
      } else if (spreadRatio < 2.0) {
        spreadLevelCategory = 'Умерено отклонение';
        spreadLevelBadgeColor = 'bg-amber-950/50 text-amber-400 border border-amber-800/40';
      } else {
        spreadLevelCategory = 'Силно отклонение';
        spreadLevelBadgeColor = 'bg-rose-950/50 text-rose-400 border border-rose-800/40';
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
    const maxZBgVol = maxZRow?.[`${convergenceMaturity}_volume_${bgCode}`] ?? maxZRow?.[`${convergenceMaturity}_vol_${bgCode}`] ?? null;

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

    const getZPercent = (z: number) => {
      const clamped = Math.max(-zBound, Math.min(zBound, z));
      return ((clamped + zBound) / (2 * zBound)) * 100;
    };

    const pMinus2 = getZPercent(-2);
    const pMinus1 = getZPercent(-1);
    const pPlus1 = getZPercent(1);
    const pPlus2 = getZPercent(2);

    const zTrackBackground = `linear-gradient(to right,
      rgba(244, 63, 94, 0.09) 0%, rgba(244, 63, 94, 0.09) ${pMinus2}%,
      rgba(245, 158, 11, 0.07) ${pMinus2}%, rgba(245, 158, 11, 0.07) ${pMinus1}%,
      rgba(16, 185, 129, 0.07) ${pMinus1}%, rgba(16, 185, 129, 0.07) ${pPlus1}%,
      rgba(245, 158, 11, 0.07) ${pPlus1}%, rgba(245, 158, 11, 0.07) ${pPlus2}%,
      rgba(244, 63, 94, 0.09) ${pPlus2}%, rgba(244, 63, 94, 0.09) 100%
    )`;

    const zTicks: number[] = [];
    for (let t = -zBound; t <= zBound; t++) {
      zTicks.push(t);
    }

    const maxVarianceWeight = Math.max(...sortedDotPlotData.map(d => d.weight || 0), 10);
    const maxVarRounded = Math.ceil(maxVarianceWeight / 10) * 10;
    const varianceTicks = [0, 10, 20, 30, 40].filter(t => t <= maxVarRounded);
    if (!varianceTicks.includes(0)) varianceTicks.unshift(0);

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
        viewMode === 'absolute' ? 'Лихва (%)' : 'Матуритетен спред (пр.п.)',
        'Спред спрямо средното (пр.п.)',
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

    return (
      <div className="space-y-6 w-full min-w-0 max-w-full animate-fade-in">
        {/* Unified Header & Controls Panel */}
        <div className="glass-panel p-4 md:p-6 space-y-4">
          {/* Top Row: Title & Description */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#13b15b]/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_rgba(19,177,91,0.4)]"></div>
              <div>
                <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0" style={{ color: '#ffffff' }}>
                  Монитор за конвергенция с Еврозоната
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Проследяване на лихвената конвергенция и динамиката на лихвените криви спрямо Еврозоната
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Row: Filters & Mode Switcher */}
          <div className="flex flex-row flex-wrap justify-between items-center gap-4 pt-2 w-full">
            {/* Left: Dropdown Filters */}
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-semibold">Вид анализ:</span>
                <select 
                  value={convergenceDatasetType}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setConvergenceDatasetType(val);
                    if (val === 'mortgages' && (convergenceMaturity === 'composite' || convergenceMaturity === 'growth')) {
                      setConvergenceMaturity('upTo1y');
                    }
                  }}
                  className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
                >
                  <option value="deposits" className="bg-[#0d131f]">Анализ на депозити</option>
                  <option value="mortgages" className="bg-[#0d131f]">Анализ на кредити</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-semibold">Държава:</span>
                <select 
                  value={convergenceCountry}
                  onChange={(e) => setConvergenceCountry(e.target.value)}
                  className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
                >
                  {availableCountries.filter(c => c !== 'U2' && c !== 'Еврозона').map(c => (
                    <option key={c} value={c} className="bg-[#0d131f]">
                      {getCountryNameBg(c)} ({c})
                    </option>
                  ))}
                </select>
              </div>

              {viewMode === 'absolute' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-semibold">Матуритет:</span>
                  <select 
                    value={convergenceMaturity}
                    onChange={(e) => setConvergenceMaturity(e.target.value)}
                    className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
                  >
                    <option value="upTo1y" className="bg-[#0d131f]">До 1 година</option>
                    <option value="over1y" className="bg-[#0d131f]">Над 1 година</option>
                    <option value="over2y" className="bg-[#0d131f]">Над 2 години</option>
                    {convergenceDatasetType === 'deposits' && (
                      <option value="composite" className="bg-[#0d131f]">Композитен индекс</option>
                    )}
                  </select>
                </div>
              )}

              {viewMode === 'premiums' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-semibold">Матуритетен спред:</span>
                  <select 
                    value={selectedMaturitySpread}
                    onChange={(e) => setSelectedMaturitySpread(e.target.value as any)}
                    className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
                  >
                    <option value="2y_vs_upTo1y" className="bg-[#0d131f]">Над 2г. спрямо До 1г.</option>
                    <option value="1y_vs_upTo1y" className="bg-[#0d131f]">Над 1г. спрямо До 1г.</option>
                    <option value="2y_vs_over1y" className="bg-[#0d131f]">Над 2г. спрямо Над 1г.</option>
                  </select>
                </div>
              )}

              {/* Period selector removed: top bar is the single source of truth */}
            </div>

            {/* Right: Mode Switcher */}
            <div className="flex gap-4 items-center">
              <button 
                onClick={() => setViewMode('absolute')}
                className={`px-8 py-1.5 md:px-10 text-xs font-bold uppercase tracking-widest rounded-md transition-all border cursor-pointer ${
                  viewMode === 'absolute' 
                    ? 'bg-[var(--primary)] text-[#0a0e17] border-[var(--primary)] shadow-[0_0_15px_rgba(19,177,91,0.3)]' 
                    : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'
                }`}
                style={{ transition: 'var(--transition-normal)' }}
              >
                Спредове
              </button>
              <button 
                onClick={() => setViewMode('premiums')}
                className={`px-8 py-1.5 md:px-10 text-xs font-bold uppercase tracking-widest rounded-md transition-all border cursor-pointer ${
                  viewMode === 'premiums' 
                    ? 'bg-[var(--primary)] text-[#0a0e17] border-[var(--primary)] shadow-[0_0_15px_rgba(19,177,91,0.3)]' 
                    : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'
                }`}
                style={{ transition: 'var(--transition-normal)' }}
              >
                Матуритетни спредове
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {viewMode === 'absolute' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 sm:p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Текущ лихвен спред</span>
              <div className="flex flex-wrap items-center justify-center gap-4 w-full mb-1">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase font-bold text-gray-400">Спрямо U2 (ЕЦБ)</span>
                  <span className="text-xl font-extrabold text-white">
                    {currentSpread !== null ? (currentSpread > 0 ? `+${currentSpread.toFixed(2)}` : currentSpread.toFixed(2)) : '—'} пр.п.
                  </span>
                  <span className="text-[10px] text-gray-400">U2 = {targetEzRate !== null ? `${targetEzRate.toFixed(2)}%` : '—'}</span>
                </div>
                <div className="w-px h-8 bg-white/10 hidden sm:block" />
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase font-bold text-emerald-400">Спрямо ЕЗ без {bgCode}</span>
                  <span className="text-xl font-extrabold text-[#13b15b]">
                    {targetBgRate !== null && ezMean !== null ? ((targetBgRate - ezMean) > 0 ? `+${(targetBgRate - ezMean).toFixed(2)}` : (targetBgRate - ezMean).toFixed(2)) : '—'} пр.п.
                  </span>
                  <span className="text-[10px] text-gray-400">μ = {ezMean !== null ? `${ezMean.toFixed(2)}%` : '—'}</span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 w-full text-center leading-tight">
                * Агрегатът U2 съдържа и самата {bgCode} (претеглена по обеми); „ЕЗ без {bgCode}“ е непретеглено средно на останалите {ezCount} държави.
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Среден 12М спред</span>
              <div className="flex items-center justify-center gap-2 w-full mb-1">
                <span className="text-2xl font-extrabold text-[#13b15b]">
                  {avg12Spread > 0 ? `+${avg12Spread.toFixed(2)}` : avg12Spread.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2 w-full text-center">
                Средна стойност на спреда за последните 12 месеца
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Тенденция (12М средна)</span>
              <div className="flex flex-col items-center justify-center gap-1.5 w-full mb-1">
                <span className={`text-xs md:text-sm font-extrabold px-3 py-1 rounded-full ${
                  trend === 'Конвергенция'
                    ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40' 
                    : trend === 'Дивергенция' 
                      ? 'bg-rose-950/50 text-rose-400 border border-rose-800/40' 
                      : 'bg-gray-800/50 text-gray-300 border border-gray-700/40'
                }`}>
                  {trend}
                </span>
                <span className={`text-[11px] md:text-xs font-semibold px-2.5 py-0.5 rounded-full ${spreadLevelBadgeColor}`}>
                  Ниво: {spreadLevelCategory} ({absMa12Spread.toFixed(2)} / {sigmaBar12 !== null ? sigmaBar12.toFixed(2) : '—'} (σ̄12) = {spreadRatio !== null ? spreadRatio.toFixed(2) : '—'})
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2 w-full text-center">
                |спред| сега {absMa12Spread.toFixed(2)} срещу {Math.abs(avgSpreadPrev).toFixed(2)} преди 12 м.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 sm:p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Матуритетен спред (Разлика)</span>
              <div className="flex flex-wrap items-center justify-center gap-4 w-full mb-1">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase font-bold text-gray-400">Спрямо U2 (ЕЦБ)</span>
                  <span className="text-xl font-extrabold text-white">
                    {tpDifference > 0 ? `+${tpDifference.toFixed(2)}` : tpDifference.toFixed(2)} пр.п.
                  </span>
                  <span className="text-[10px] text-gray-400">U2 = {chartData.length > 0 && chartData[chartData.length-1]?.tpEz != null ? `${chartData[chartData.length-1].tpEz!.toFixed(2)}%` : '—'}</span>
                </div>
                <div className="w-px h-8 bg-white/10 hidden sm:block" />
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase font-bold text-emerald-400">Спрямо ЕЗ без {bgCode}</span>
                  <span className="text-xl font-extrabold text-[#13b15b]">
                    {chartData.length > 0 && chartData[chartData.length-1]?.tpBg != null && ezMean !== null ? (((chartData[chartData.length-1].tpBg! - ezMean)) > 0 ? `+${(chartData[chartData.length-1].tpBg! - ezMean).toFixed(2)}` : (chartData[chartData.length-1].tpBg! - ezMean).toFixed(2)) : '—'} пр.п.
                  </span>
                  <span className="text-[10px] text-gray-400">μ = {ezMean !== null ? `${ezMean > 0 ? '+' : ''}${ezMean.toFixed(2)} пр.п.` : '—'}</span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 w-full text-center leading-tight">
                * Матуритетен спред на {bgCode} ({chartData.length > 0 && chartData[chartData.length-1]?.tpBg != null ? `${chartData[chartData.length-1].tpBg! > 0 ? '+' : ''}${chartData[chartData.length-1].tpBg!.toFixed(2)}` : '—'} пр.п.) спрямо U2 и спрямо непретеглената средна на останалите {ezCount} държави.
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Среден 12М матуритетен спред</span>
              <div className="flex items-center justify-center gap-2 w-full mb-1">
                <span className="text-2xl font-extrabold text-[#13b15b]">
                  {avg12TpSpread > 0 ? `+${avg12TpSpread.toFixed(2)}` : avg12TpSpread.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2 w-full text-center">
                Средна стойност на матуритетния спред за последните 12 месеца
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-5 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Тенденция (12М средна)</span>
              <div className="flex items-center justify-center gap-2 w-full mb-1">
                <span className={`text-sm md:text-base font-extrabold px-3 py-1 rounded-full ${
                  tpTrend === 'Конвергенция'
                    ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40' 
                    : tpTrend === 'Дивергенция' 
                      ? 'bg-rose-950/50 text-rose-400 border border-rose-800/40' 
                      : 'bg-gray-800/50 text-gray-300 border border-gray-700/40'
                }`}>
                  {tpTrend}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2 w-full text-center">
                |спред| сега {Math.abs(avg12TpSpread).toFixed(2)} срещу {Math.abs(avgTpSpreadPrev).toFixed(2)} преди 12 м.
              </p>
            </div>
          </div>
        )}



        {/* Charts Grid */}
        {finalChartData.length === 0 ? (
          <div className="glass-panel p-10 flex flex-col items-center justify-center text-center w-full min-h-[300px]">
            <Activity size={48} className="text-gray-500 mb-4 opacity-50 animate-pulse" />
            <h3 className="text-lg font-bold text-white mb-2">Няма налични данни за избраните параметри</h3>
            <p className="text-xs text-gray-400 max-w-md">
              Моля проверете дали има заредени данни за избрания матуритет/спред за държавата {bgCode === 'BG' ? 'България (BG)' : bgCode}.
            </p>
          </div>
        ) : (
          <div className="w-full min-w-0 flex flex-col gap-6">
            {/* Chart Type Selector Tabs */}
            <div className="flex flex-wrap bg-[#0d131f]/60 rounded-xl p-1.5 border border-white/5 shadow-md gap-1.5 w-full min-w-0">
              <button 
                onClick={() => setConvergenceChartType('rates')}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  convergenceChartType === 'rates' 
                    ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_10px_rgba(19,177,91,0.3)]' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Лихви и Спредове
              </button>
              <button 
                onClick={() => setConvergenceChartType('sigma')}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  convergenceChartType === 'sigma' 
                    ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_10px_rgba(19,177,91,0.3)]' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Динамика на дисперсията (σ_t)
              </button>
              <button 
                onClick={() => setConvergenceChartType('zscores')}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  convergenceChartType === 'zscores' 
                    ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_10px_rgba(19,177,91,0.3)]' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Стандартизирани отклонения (Z-scores)
              </button>
            </div>

            {convergenceChartType === 'rates' && (
              viewMode === 'absolute' ? (
                /* Chart 1: Interest Rate Convergence */
                <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0 !text-white" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Конвергенция на лихвените нива {convergenceDatasetType === 'deposits' ? 'по депозити' : 'по кредити'}: {getCountryNameBg(bgCode)} ({bgCode}) vs Еврозона
                    </h3>
                    {/* Timeframe Selector inside Chart 1 */}
                    <div className="flex bg-[#0d131f]/60 rounded-xl p-1 border border-[#13b15b]/20 shadow-md gap-1 flex-shrink-0">
                      <button 
                        onClick={() => setConvergenceTimeRange('1y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '1y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        1 година
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('3y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '3y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        3 години
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('5y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '5y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        5 години
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('max')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === 'max' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        Всички
                      </button>
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={finalChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} ticks={chart1Ticks} tickFormatter={xAxisDateFormatter} />
                        <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit="%" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                          labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                          labelFormatter={tooltipLabelFormatter}
                        />
                        <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                        <Line type="monotone" name={`${getCountryNameBg(bgCode)} (${bgCode}) лихва (%)`} dataKey="rateBg" stroke="#13b15b" strokeWidth={2.5} dot={false} activeDot={{ r: 6 }} connectNulls={false} />
                        <Line type="monotone" name="Еврозона (%)" dataKey="rateEz" stroke="#0859c6" strokeWidth={2} dot={false} connectNulls={false} />
                        <Line type="monotone" name="Лихвен спред (пр.п.)" dataKey="spread" stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="4 4" dot={false} connectNulls={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {finalChartData.length > 0 && (
                    <p className="text-[11px] text-gray-400 mt-2 text-right">
                      Данни от {formatMonthYearBg(finalChartData[0]?.date)}
                    </p>
                  )}
                </div>
              ) : (
                /* Chart 2: Maturity Spread Gap */
                <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0 !text-white" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Динамика на матуритетните спредове {convergenceDatasetType === 'deposits' ? 'по депозити' : 'по кредити'} ({selectedMaturitySpread === '2y_vs_upTo1y' ? 'Над 2г. спрямо До 1г.' : selectedMaturitySpread === '1y_vs_upTo1y' ? 'Над 1г. спрямо До 1г.' : 'Над 2г. спрямо Над 1г.'})
                    </h3>
                    {/* Timeframe Selector inside Chart 2 */}
                    <div className="flex bg-[#0d131f]/60 rounded-xl p-1 border border-[#13b15b]/20 shadow-md gap-1 flex-shrink-0">
                      <button 
                        onClick={() => setConvergenceTimeRange('1y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '1y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        1 година
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('3y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '3y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        3 години
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('5y')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === '5y' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        5 години
                      </button>
                      <button 
                        onClick={() => setConvergenceTimeRange('max')}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                          convergenceTimeRange === 'max' 
                            ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        Всички
                      </button>
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={finalChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} ticks={chart1Ticks} tickFormatter={xAxisDateFormatter} />
                        <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit="%" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                          labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                          labelFormatter={tooltipLabelFormatter}
                        />
                        <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                        <Line type="monotone" name={`${getCountryNameBg(bgCode)} (${bgCode}) спред (%)`} dataKey="tpBg" stroke="#00d8d6" strokeWidth={2.5} dot={false} connectNulls={false} />
                        <Line type="monotone" name="Еврозона спред (%)" dataKey="tpEz" stroke="#8c7ae6" strokeWidth={2} dot={false} connectNulls={false} />
                        <Line type="monotone" name="Разлика в спреда (пр.п.)" dataKey="tpSpread" stroke="#f5cd79" strokeWidth={1.5} strokeDasharray="4 4" dot={false} connectNulls={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {finalChartData.length > 0 && (
                    <p className="text-[11px] text-gray-400 mt-2 text-right">
                      Данни от {formatMonthYearBg(finalChartData[0]?.date)}
                    </p>
                  )}
                </div>
              )
            )}

            {convergenceChartType === 'sigma' && (
              /* Sigma (Standard Deviation) line chart */
              <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0 !text-white" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Динамика на междудържавното стандартно отклонение (σ_t)
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${deltaSigma <= 0 ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' : 'bg-rose-950/40 text-rose-400 border border-rose-800/30'}`}>
                        Месечна промяна (Δσ_t): {deltaSigma > 0 ? `+${deltaSigma.toFixed(3)}` : deltaSigma.toFixed(3)} пр.п.
                      </span>
                      {sigmaHistory.length >= 13 && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${pctDeltaSigma <= 0 ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' : 'bg-rose-950/40 text-rose-400 border border-rose-800/30'}`}>
                          Годишна промяна (%Δσ_t): {pctDeltaSigma > 0 ? `+${pctDeltaSigma.toFixed(1)}%` : `${pctDeltaSigma.toFixed(1)}%`}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Timeframe Selector inside Sigma Chart */}
                  <div className="flex bg-[#0d131f]/60 rounded-xl p-1 border border-[#13b15b]/20 shadow-md gap-1 flex-shrink-0">
                    <button 
                      onClick={() => setConvergenceTimeRange('1y')}
                      className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                        convergenceTimeRange === '1y' 
                          ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      1 година
                    </button>
                    <button 
                      onClick={() => setConvergenceTimeRange('3y')}
                      className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                        convergenceTimeRange === '3y' 
                          ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      3 години
                    </button>
                    <button 
                      onClick={() => setConvergenceTimeRange('5y')}
                      className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                        convergenceTimeRange === '5y' 
                          ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      5 години
                    </button>
                    <button 
                      onClick={() => setConvergenceTimeRange('max')}
                      className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                        convergenceTimeRange === 'max' 
                          ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.2)]' 
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Всички
                    </button>
                  </div>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={finalSigmaHistory} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} ticks={sigmaTicks} tickFormatter={xAxisDateFormatter} />
                      <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit=" пр.п." />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                        labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                        labelFormatter={tooltipLabelFormatter}
                      />
                      <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                      <Line type="monotone" name="Стандартно отклонение (σ_t, пр.п.)" dataKey="sigma" stroke="#13b15b" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                      <Line type="monotone" name="Коефициент на вариация (CV %)" dataKey="cv" stroke="#f5cd79" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {finalSigmaHistory.length > 0 && (
                  <p className="text-[11px] text-gray-400 mt-2 text-right">
                    Данни от {formatMonthYearBg(finalSigmaHistory[0]?.date)}
                  </p>
                )}
              </div>
            )}

            {convergenceChartType === 'zscores' && (
              /* Z-scores Horizontal BarChart */
              <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0 !text-white" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Стандартизирани отклонения по държави (Z-scores) към {formatMonthYearBg(selectedDate)}
                    </h3>
                    <p className="text-[11px] text-gray-400 italic mt-1 mb-0">
                      Z спрямо разпределението на останалите държави от ЕЗ ({getCountryNameBg(bgCode)} не участва в μ и σ)
                    </p>
                  </div>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      layout="vertical" 
                      data={(bgAnalysisItem ? [...ezCountryAnalysisList, bgAnalysisItem] : [...ezCountryAnalysisList]).sort((a, b) => b.zScore - a.zScore)} 
                      margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                      <XAxis type="number" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                      <YAxis width={110} dataKey="code" type="category" stroke="#ffffff" tickFormatter={(tick) => getCountryNameBg(tick)} tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} />
                      <Tooltip 
                        cursor={false}
                        contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                        labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                        labelFormatter={(label) => getCountryNameBg(label)}
                        formatter={(val: any, _name: any, item: any) => {
                          const isComp = item?.payload?.isComparison;
                          return [`${val !== null && !isNaN(val) ? (val > 0 ? `+${Number(val).toFixed(2)}` : Number(val).toFixed(2)) : ''}${isComp ? ' (Фокус / извън панела)' : ''}`, 'Z-score'];
                        }}
                      />
                      <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                      <Bar dataKey="zScore" fill="#13b15b" radius={[0, 4, 4, 0]}>
                        {(bgAnalysisItem ? [...ezCountryAnalysisList, bgAnalysisItem] : [...ezCountryAnalysisList]).sort((a, b) => b.zScore - a.zScore).map((entry, index) => {
                          const fill = entry.isComparison ? '#00d8d6' :
                                       entry.classification === 'green' ? '#10b981' :
                                       entry.classification === 'yellow' ? '#f59e0b' : '#f43f5e';
                          return <Cell key={`cell-${index}`} fill={fill} />;
                        })}
                        <LabelList 
                          dataKey="zScore" 
                          position="right" 
                          fill="#ffffff" 
                          style={{ fontSize: '9px', fontWeight: 'bold' }} 
                          formatter={(val: any) => val !== null && !isNaN(val) ? val.toFixed(2) : ''}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Historical Z-score Position of Selected Country (e.g. BG) */}
            <div className="bg-[#0d131f]/60 border border-white/5 rounded-xl p-4 md:p-6 flex flex-col gap-4 w-full min-w-0">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-4 bg-[var(--primary)] rounded-full"></span>
                  <h4 className="text-xs font-bold uppercase tracking-wider !text-white m-0" style={{ color: '#ffffff' }}>
                    Историческа Z-позиция на {getCountryNameBg(bgCode)} ({bgCode}) спрямо разпределението
                  </h4>
                </div>
                <p className="text-[11px] text-gray-400 italic m-0">
                  Z спрямо разпределението на останалите държави от ЕЗ ({bgCode} не участва в μ и σ)
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 w-full text-center">Текущ Z-score</span>
                  <span className={`text-xl font-extrabold text-center block w-full ${currentZ >= 2 || currentZ <= -2 ? 'text-rose-400' : Math.abs(currentZ) < 1 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {currentZ > 0 ? `+${currentZ.toFixed(2)}` : currentZ.toFixed(2)}
                  </span>
                </div>
                <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 text-center w-full">Z-score преди 12М</span>
                  <span className="text-xl font-extrabold text-white text-center block w-full">
                    {z12Ago > 0 ? `+${z12Ago.toFixed(2)}` : z12Ago.toFixed(2)}
                  </span>
                </div>
                <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 text-center w-full">Годишна промяна (ΔZ)</span>
                  <span className={`text-xl font-extrabold text-center block w-full ${
                    Math.abs(currentZ) < Math.abs(z12Ago) - 0.005 ? 'text-emerald-400' :
                    Math.abs(currentZ) > Math.abs(z12Ago) + 0.005 ? 'text-rose-400' :
                    'text-gray-400'
                  }`}>
                    {zChange > 0 ? `+${zChange.toFixed(2)}` : zChange.toFixed(2)}
                  </span>
                </div>
                <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-gray-300 font-bold uppercase tracking-wider block mb-2 text-center w-full">Исторически диапазон (Min/Max Z)</span>
                  <span className="text-sm font-extrabold text-gray-200 mt-1 text-center block w-full">
                    от {minZ.toFixed(2)} до +{maxZ.toFixed(2)}
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 italic m-0 pt-2 break-words">
                {maxZBgVol !== null && maxZBgVol !== undefined && !isNaN(Number(maxZBgVol)) ? (
                  `* Забележка: Историческият максимум от +${maxZ.toFixed(2)} (${formatMonthYearBg(maxZItem?.date)}) е реализиран при обем на нов бизнес за ${getCountryNameBg(bgCode)} от ${Number(maxZBgVol).toFixed(2)} млн. €.`
                ) : (
                  `* Забележка: Историческият максимум на Z-score за ${getCountryNameBg(bgCode)} е +${maxZ.toFixed(2)}, регистриран през ${formatMonthYearBg(maxZItem?.date)}.`
                )}
              </p>
            </div>
          </div>
        )}

        {/* ECB Sigma-Convergence & Country Contribution Matrix */}
        <div className="mt-8 glass-panel p-4 md:p-6 space-y-6">
          <div className="flex flex-col items-center justify-center text-center gap-3 border-b border-[#13b15b]/20 pb-4 w-full">
            <div className="p-2 bg-[#13b15b]/10 rounded-lg text-[#13b15b] flex items-center justify-center">
              <Activity size={22} className="animate-pulse" />
            </div>
            <div className="flex flex-col items-center justify-center text-center">
              <h3 className="text-base md:text-lg font-extrabold uppercase tracking-wider m-0 !text-[#13b15b]" style={{ color: '#13b15b' }}>
                {viewMode === 'absolute' ? 'Сигма-конвергенция и национални отклонения' : 'Дисперсия и национални отклонения на матуритетните спредове'}
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                {viewMode === 'absolute' 
                  ? `Изследване на пазарната интеграция чрез непретеглена междудържавна дисперсия към ${formatMonthYearBg(selectedDate)} (балансиран панел за периода)`
                  : `Изследване на дисперсията на матуритетните спредове към ${formatMonthYearBg(selectedDate)} (балансиран панел от държави с налични данни за двата матуритета)`}
              </p>
            </div>
          </div>

          {/* Step 1: 4 Cards in a row (on mobile 1 col in same order) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {/* Sector 1: Mean */}
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] md:text-xs text-gray-300 font-bold uppercase tracking-wider block mb-1">
                {viewMode === 'absolute' ? `Средна лихва – ЕЗ без ${bgCode}` : `Среден спред – ЕЗ без ${bgCode}`}
              </span>
              <span className="text-xl font-extrabold text-white">
                {viewMode === 'absolute' ? `${ezMean.toFixed(2)}%` : `${ezMean > 0 ? '+' : ''}${ezMean.toFixed(2)} пр.п.`}
              </span>
              <p className="text-[10px] text-gray-500 mt-1">
                Средна стойност на останалите {ezCount} държави
              </p>
            </div>
            {/* Sector 2: Sigma with 12M change, historical percentile, and click handler */}
            <div 
              onClick={() => setConvergenceChartType('sigma')}
              className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b] rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] hover:shadow-[0_0_15px_rgba(19,177,91,0.2)] transition-all duration-300 flex flex-col items-center justify-center text-center cursor-pointer group select-none"
              title="Кликнете за преглед на динамиката на дисперсията"
            >
              <span className="text-[10px] md:text-xs text-gray-300 group-hover:text-white font-bold uppercase tracking-wider block mb-1">
                {viewMode === 'absolute' ? 'Междудържавно ст. отклонение (Sigma)' : 'Ст. отклонение на матуритетните спредове (Sigma)'}
              </span>
              <span className="text-xl md:text-2xl font-black text-[#13b15b] tracking-tight">{ezSigma.toFixed(2)} пр.п.</span>
              
              <div className="mt-1.5 flex flex-col items-center gap-1 w-full">
                {cardSigma12Ago !== null ? (
                  <span className="text-xs font-semibold text-gray-300 flex items-center justify-center gap-1">
                    <span>преди 12 м.: {cardSigma12Ago.toFixed(2)}</span>
                    {cardDelta12Sigma !== null && (
                      <span className={`font-bold ml-1 ${cardDelta12Sigma < -0.005 ? 'text-emerald-400' : cardDelta12Sigma > 0.005 ? 'text-rose-400' : 'text-gray-400'}`}>
                        {cardDelta12Sigma < -0.005 ? `↓ ${cardDelta12Sigma.toFixed(2)}` : cardDelta12Sigma > 0.005 ? `↑ +${cardDelta12Sigma.toFixed(2)}` : '0.00'}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">преди 12 м.: —</span>
                )}

                {pctLowerThanHistorical !== null && firstSigmaDate && (
                  <p className="text-[10px] text-gray-400 mt-0.5 leading-snug">
                    Историческа позиция: по-ниско от <strong className="text-gray-200">{pctLowerThanHistorical}%</strong> от месеците от {formatMonthYearBg(firstSigmaDate)}
                  </p>
                )}

                <span className="text-[10px] text-gray-400 mt-1 block">
                  фиксиран състав: ЕЗ-{ezCount} (без {bgCode})
                </span>
              </div>
            </div>
            {/* Sector 3: CV / Negative Premium Share */}
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] md:text-xs text-gray-300 font-bold uppercase tracking-wider block mb-1">
                {viewMode === 'absolute' ? 'Коефициент на вариация (CV)' : 'Дял с отрицателен спред (инвертирана крива)'}
              </span>
              <span className="text-xl font-extrabold text-amber-400">
                {viewMode === 'absolute' ? `${ezCV.toFixed(1)}%` : `${negTpCount} от ${ezCount}`}
              </span>
              <p className="text-[10px] text-gray-400 mt-1">
                {viewMode === 'absolute' 
                  ? 'Относителна дисперсия (σ/|μ|)' 
                  : 'не е приложим CV при средна около нула и смяна на знака'}
              </p>
            </div>
            {/* Sector 4: Max Z */}
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/45 rounded-xl p-4 shadow-[0_4px_15px_-2px_rgba(19,177,91,0.03)] transition-all duration-300 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] md:text-xs text-gray-300 font-bold uppercase tracking-wider block mb-1">Макс. стандартизирано откл. (Max |Z|)</span>
              <span className="text-xl font-extrabold text-rose-400">
                {maxAbsZItem ? `${getCountryNameBg(maxAbsZItem.code)}: ${maxAbsZ.toFixed(2)}` : maxAbsZ.toFixed(2)}
              </span>
              <p className="text-[10px] text-gray-400 mt-1">
                {maxAbsZItem ? `Максимално отклонение (${maxAbsZItem.zScore > 0 ? '+' : ''}${maxAbsZItem.zScore.toFixed(2)})` : 'Максимална аномалия в извадката'}
              </p>
            </div>
          </div>

          {/* Step 2: Selected reference country ribbon (full width, purple accent) */}
          {bgAnalysisItem && (
            <div className="bg-[#8b5cf6]/10 border border-[#8b5cf6]/30 rounded-xl p-4 md:p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.08)] w-full min-w-0 transition-all duration-300">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                {/* Left: Country Title & Subtitle */}
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 bg-[#a855f7] rounded-full animate-pulse shadow-[0_0_10px_rgba(168,85,247,0.7)] flex-shrink-0"></span>
                  <div>
                    <h4 className="text-xs md:text-sm font-extrabold !text-white uppercase tracking-wider m-0 flex items-center gap-2" style={{ color: '#ffffff' }}>
                      Позиция на <span className="text-[#c084fc] font-black">{getCountryNameBg(bgCode)} ({bgCode})</span>
                    </h4>
                    <p className="text-[11px] text-gray-400 m-0 mt-0.5">
                      Leave-one-out съпоставка спрямо панела от {ezCount}-те държави от Еврозоната
                    </p>
                  </div>
                </div>

                {/* Right: Metrics row */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 border-[#8b5cf6]/20 pt-3 lg:pt-0">
                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                      {viewMode === 'absolute' ? 'Лихва' : 'Национален матуритетен спред (пр.п.)'}
                    </span>
                    <strong className="text-white text-sm font-extrabold">
                      {viewMode === 'absolute' ? `${bgAnalysisItem.rate.toFixed(2)}%` : `${bgAnalysisItem.rate > 0 ? '+' : ''}${bgAnalysisItem.rate.toFixed(2)} пр.п.`}
                    </strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Спред vs средно</span>
                    <strong className={`text-sm font-extrabold ${bgAnalysisItem.spread > 0 ? 'text-[#13b15b]' : 'text-rose-400'}`}>
                      {bgAnalysisItem.spread > 0 ? `+${bgAnalysisItem.spread.toFixed(2)}` : bgAnalysisItem.spread.toFixed(2)} пр.п.
                    </strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Z-score</span>
                    <strong className="text-[#c084fc] text-sm font-extrabold">
                      {bgAnalysisItem.zScore > 0 ? `+${bgAnalysisItem.zScore.toFixed(2)}` : bgAnalysisItem.zScore.toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">
                      {viewMode === 'absolute' ? 'Ранг по лихва' : 'Ранг по спред'}
                    </span>
                    <strong className="text-white text-sm font-extrabold">
                      {bgAnalysisItem.rateRank} <span className="text-gray-400 text-xs font-normal">от {totalPanelCountriesCount}</span>
                    </strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Ранг по близост</span>
                    <strong className="text-white text-sm font-extrabold">
                      {bgAnalysisItem.proximityRank} <span className="text-gray-400 text-xs font-normal">от {totalPanelCountriesCount}</span>
                    </strong>
                  </div>

                  {/* 24M Rank Sparkline (120x32 px) with inverted Y axis (1 at the top) */}
                  {rankHistory24m.filter(h => h.rateRank !== null && h.proximityRank !== null).length >= 2 && (() => {
                    const validRanks = rankHistory24m.filter(h => h.rateRank !== null && h.proximityRank !== null);
                    const nPts = validRanks.length;
                    const maxTot = Math.max(...validRanks.map(h => h.total), 21);
                    const svgW = 120;
                    const svgH = 32;
                    const padX = 4;
                    const padY = 3;
                    const innerW = svgW - 2 * padX;
                    const innerH = svgH - 2 * padY;

                    const getX = (i: number) => (padX + (i / (nPts - 1)) * innerW).toFixed(1);
                    // Inverted Y: rank 1 is at top (padY), rank maxTot is at bottom (padY + innerH)
                    const getY = (r: number) => (padY + ((r - 1) / (maxTot - 1)) * innerH).toFixed(1);

                    const ptsRate = validRanks.map((h, i) => `${getX(i)},${getY(h.rateRank!)}`).join(' ');
                    const ptsProx = validRanks.map((h, i) => `${getX(i)},${getY(h.proximityRank!)}`).join(' ');

                    const lastIdx = nPts - 1;
                    const lastX = getX(lastIdx);
                    const lastRateY = getY(validRanks[lastIdx].rateRank!);
                    const lastProxY = getY(validRanks[lastIdx].proximityRank!);

                    return (
                      <div className="flex flex-col items-start justify-center bg-black/25 px-2.5 py-1 rounded-lg border border-white/10 flex-shrink-0">
                        <div className="flex items-center justify-between w-[120px] text-[8px] font-bold text-gray-400 mb-0.5 select-none">
                          <span className="uppercase tracking-wider">24М ранг (1=горе)</span>
                          <div className="flex items-center gap-1.5 font-semibold">
                            <span className="text-[#38bdf8] flex items-center gap-0.5">● ниво</span>
                            <span className="text-[#c084fc] flex items-center gap-0.5">● близост</span>
                          </div>
                        </div>
                        <svg width="120" height="32" viewBox="0 0 120 32" className="overflow-visible block">
                          <title>24-месечна динамика на ранговете (1 най-горе)</title>
                          {/* Reference guide lines at rank 1 (top) and rank maxTot (bottom) */}
                          <line x1={padX} y1={padY} x2={padX + innerW} y2={padY} stroke="#ffffff" strokeOpacity="0.12" strokeDasharray="2 2" strokeWidth="0.8" />
                          <line x1={padX} y1={padY + innerH} x2={padX + innerW} y2={padY + innerH} stroke="#ffffff" strokeOpacity="0.12" strokeDasharray="2 2" strokeWidth="0.8" />
                          {/* Polylines */}
                          <polyline points={ptsRate} fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          <polyline points={ptsProx} fill="none" stroke="#c084fc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          {/* End Dots */}
                          <circle cx={lastX} cy={lastRateY} r="2.2" fill="#38bdf8" />
                          <circle cx={lastX} cy={lastProxY} r="2.2" fill="#c084fc" />
                        </svg>
                      </div>
                    );
                  })()}

                  <div className="flex flex-col">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">12М промяна на |Z|</span>
                    {deltaAbsZ !== null ? (
                      <span className={`text-sm font-extrabold flex items-center gap-1 ${
                        deltaAbsZ < -0.005 ? 'text-emerald-400' :
                        deltaAbsZ > 0.005 ? 'text-rose-400' :
                        'text-gray-400'
                      }`}>
                        {deltaAbsZ < -0.005 ? (
                          <>↓ {deltaAbsZ.toFixed(2)} <span className="text-[10px] font-medium text-emerald-400/80">(към центъра)</span></>
                        ) : deltaAbsZ > 0.005 ? (
                          <>↑ +{deltaAbsZ.toFixed(2)} <span className="text-[10px] font-medium text-rose-400/80">(навън)</span></>
                        ) : (
                          <>0.00 <span className="text-[10px] font-medium text-gray-400">(без промяна)</span></>
                        )}
                      </span>
                    ) : (
                      <span className="text-sm font-extrabold text-gray-400">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Variant B - Three-panel layout with country names in the center */}
          <div className="bg-[#0d131f]/70 border border-white/5 rounded-xl p-4 md:p-6 space-y-4 w-full min-w-0 shadow-xl">
            {/* Header: Title, Subtitle and Mode Switcher */}
            <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h4 className="text-sm font-extrabold uppercase tracking-wider !text-white m-0 flex items-center gap-2" style={{ color: '#ffffff' }}>
                  <span className="w-2 h-4 bg-[var(--primary)] rounded-full"></span>
                  Разпределение по Z-score и принос към дисперсията
                </h4>
                <p className="text-[11px] text-gray-400 m-0 mt-1">
                  Сравнение спрямо средната на ЕЗ (μ = 0, пунктир) и относителен дял във вариацията (σ²)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                {/* Switcher: Подреди: по ниво | по близост */}
                <div className="flex items-center bg-[#0d131f] rounded-lg p-1 border border-white/10 shadow-inner gap-1 text-[10px]">
                  <span className="text-gray-400 font-semibold px-1.5 select-none">Подреди:</span>
                  <button
                    onClick={() => setMatrixSortBy('level')}
                    className={`px-2.5 py-1 font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                      matrixSortBy === 'level'
                        ? 'bg-blue-600/80 text-white font-extrabold shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    По ниво
                  </button>
                  <div className="w-[1px] h-3 bg-white/20 my-auto" />
                  <button
                    onClick={() => setMatrixSortBy('proximity')}
                    className={`px-2.5 py-1 font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                      matrixSortBy === 'proximity'
                        ? 'bg-blue-600/80 text-white font-extrabold shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    По близост
                  </button>
                </div>

                {/* Switcher: Текущ Z / Z преди 12м / И двете */}
                <div className="flex items-center bg-[#0d131f] rounded-lg p-1.5 border border-white/10 shadow-inner gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => setDotPlotMode('current')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                      dotPlotMode === 'current'
                        ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.3)]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Текущ Z
                  </button>
                  <div className="w-[1px] h-3.5 bg-white/20 my-auto" />
                  <button
                    onClick={() => setDotPlotMode('12m')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                      dotPlotMode === '12m'
                        ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.3)]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Z преди 12м
                  </button>
                  <div className="w-[1px] h-3.5 bg-white/20 my-auto" />
                  <button
                    onClick={() => setDotPlotMode('both')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                      dotPlotMode === 'both'
                        ? 'bg-[var(--primary)] text-[#0a0e17] font-extrabold shadow-[0_0_8px_rgba(19,177,91,0.3)]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    И двете (спрямо 12м)
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop Zone Labels Header (above Z Column) */}
            <div className="hidden sm:grid grid-cols-[minmax(0,1.35fr)_150px_minmax(0,1fr)] gap-0 text-[10px] font-bold uppercase select-none">
              <div className="relative h-5 overflow-hidden">
                {/* Zone 1: Strong Negative */}
                <div 
                  className="absolute top-0 bottom-0 left-0 flex items-center justify-start pl-1 text-rose-400/80 overflow-hidden whitespace-nowrap"
                  style={{ width: `${pMinus2}%` }}
                >
                  <span className="truncate">{pMinus2 >= 15 ? 'Силно (|Z| ≥ 2)' : pMinus2 >= 8 ? 'Силно' : ''}</span>
                </div>
                {/* Zone 2: Moderate Negative */}
                <div 
                  className="absolute top-0 bottom-0 flex items-center justify-center text-amber-400/80 overflow-hidden whitespace-nowrap px-0.5"
                  style={{ left: `${pMinus2}%`, width: `${pMinus1 - pMinus2}%` }}
                >
                  <span className="truncate">{(pMinus1 - pMinus2) >= 12 ? 'Умерено' : (pMinus1 - pMinus2) >= 7 ? 'Умер.' : ''}</span>
                </div>
                {/* Zone 3: Near Center */}
                <div 
                  className="absolute top-0 bottom-0 flex items-center justify-center text-emerald-400 font-extrabold overflow-hidden whitespace-nowrap px-0.5"
                  style={{ left: `${pMinus1}%`, width: `${pPlus1 - pMinus1}%` }}
                >
                  <span className="truncate">{(pPlus1 - pMinus1) >= 25 ? 'Близо (|Z| < 1)' : (pPlus1 - pMinus1) >= 12 ? 'Близо' : ''}</span>
                </div>
                {/* Zone 4: Moderate Positive */}
                <div 
                  className="absolute top-0 bottom-0 flex items-center justify-center text-amber-400/80 overflow-hidden whitespace-nowrap px-0.5"
                  style={{ left: `${pPlus1}%`, width: `${pPlus2 - pPlus1}%` }}
                >
                  <span className="truncate">{(pPlus2 - pPlus1) >= 12 ? 'Умерено' : (pPlus2 - pPlus1) >= 7 ? 'Умер.' : ''}</span>
                </div>
                {/* Zone 5: Strong Positive */}
                <div 
                  className="absolute top-0 bottom-0 right-0 flex items-center justify-end pr-1 text-rose-400/80 overflow-hidden whitespace-nowrap"
                  style={{ left: `${pPlus2}%`, width: `${100 - pPlus2}%` }}
                >
                  <span className="truncate">{(100 - pPlus2) >= 15 ? 'Силно (|Z| ≥ 2)' : (100 - pPlus2) >= 8 ? 'Силно' : ''}</span>
                </div>
              </div>
              <div className="text-center text-gray-500 font-semibold"></div>
              <div className="text-right text-gray-500 pr-2"></div>
            </div>

            {/* Desktop Column Names Header */}
            <div className="hidden sm:grid grid-cols-[minmax(0,1.35fr)_150px_minmax(0,1fr)] gap-0 text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b border-white/10 pb-2 select-none">
              <div className="px-2">Позиция (Z)</div>
              <div className="text-center">Държава</div>
              <div className="px-2">Принос към σ (%)</div>
            </div>

            {/* Interactive Grid Rows */}
            <div 
              onMouseLeave={() => setHoveredCountryCode(null)}
              className="flex flex-col w-full divide-y divide-white/5 border border-white/5 rounded-lg overflow-hidden"
            >
              {sortedDotPlotData.map((item, idx) => {
                const isBg = item.isComparison;
                const isHovered = hoveredCountryCode === item.code;
                const isEven = idx % 2 === 0;

                const activeZ = dotPlotMode === '12m' && item.z12Ago !== null ? item.z12Ago : item.zScore;
                const xCurr = getZPercent(item.zScore);
                const x12m = item.z12Ago !== null ? getZPercent(item.z12Ago) : null;
                const has12m = x12m !== null;

                const isConverging = has12m && Math.abs(item.zScore) < Math.abs(item.z12Ago!) - 0.01;
                const isDiverging = has12m && Math.abs(item.zScore) > Math.abs(item.z12Ago!) + 0.01;
                const vectorColor = isConverging ? '#10b981' : isDiverging ? '#f43f5e' : '#94a3b8';

                const dotColor = isBg ? '#a855f7' :
                                 item.classification === 'green' ? '#10b981' :
                                 item.classification === 'yellow' ? '#f59e0b' : '#f43f5e';

                const barWidthPercent = (item.weight !== null && maxVarianceWeight > 0)
                  ? (item.weight / maxVarianceWeight) * 85
                  : 0;

                const rowBg = isBg
                  ? 'bg-[#8b5cf6]/15 hover:bg-[#8b5cf6]/25 border-y border-[#8b5cf6]/40'
                  : isHovered
                    ? 'bg-white/10'
                    : isEven
                      ? 'bg-white/[0.02] hover:bg-white/5'
                      : 'bg-transparent hover:bg-white/5';

                const activeDotX = dotPlotMode === '12m' && has12m ? x12m : xCurr;
                const rankNum = matrixSortBy === 'level' ? item.rateRank : item.proximityRank;

                // Edge placement logic: when dot is near right edge (> 75%), force label on left of dot.
                // When dot is near left edge (< 25%), force label on right of dot.
                // In between, default to left if < 50% or right if >= 50%.
                const isNearRightEdge = activeDotX > 75;
                const isNearLeftEdge = activeDotX < 25;
                const placeLabelOnLeft = isNearRightEdge || (!isNearLeftEdge && activeDotX < 50);

                return (
                  <div
                    key={item.code}
                    onClick={() => setConvergenceCountry(item.code)}
                    onMouseEnter={() => setHoveredCountryCode(item.code)}
                    className={`relative group cursor-pointer transition-all duration-400 ease-in-out ${rowBg}`}
                    title="Кликнете за избор на държавата"
                  >
                    {/* Desktop Row: 3 columns */}
                    <div className="hidden sm:grid grid-cols-[minmax(0,1.35fr)_150px_minmax(0,1fr)] items-center h-[26px]">
                      {/* 1. Z Track Cell */}
                      <div 
                        className="relative h-full flex items-center px-1 overflow-hidden"
                        style={{ background: zTrackBackground }}
                      >
                        {/* Center dashed line at Z = 0 */}
                        <div className="absolute top-0 bottom-0 left-1/2 w-px border-l border-dashed border-white/20 pointer-events-none" />

                        {/* In "both" mode: render vector and 12m pale marker */}
                        {dotPlotMode === 'both' && has12m && (
                          <>
                            {/* Connecting Line */}
                            <div 
                              className="absolute h-[2px] pointer-events-none rounded-full"
                              style={{
                                left: `${Math.min(x12m, xCurr)}%`,
                                width: `${Math.abs(xCurr - x12m)}%`,
                                backgroundColor: vectorColor,
                                top: 'calc(50% - 1px)',
                                opacity: 0.85
                              }}
                            />
                            {/* Arrowhead */}
                            <div 
                              className="absolute w-0 h-0 pointer-events-none -translate-y-1/2"
                              style={{
                                left: `${xCurr}%`,
                                top: '50%',
                                borderTop: '3px solid transparent',
                                borderBottom: '3px solid transparent',
                                borderLeft: xCurr >= x12m ? `5px solid ${vectorColor}` : 'none',
                                borderRight: xCurr < x12m ? `5px solid ${vectorColor}` : 'none',
                                transform: `translate(${xCurr >= x12m ? '-100%' : '0%'}, -50%)`
                              }}
                            />
                            {/* 12m pale dot */}
                            {isBg ? (
                              <div 
                                className="absolute w-2.5 h-2.5 border border-dashed border-[#c084fc] rotate-45 pointer-events-none -translate-x-1/2 -translate-y-1/2 opacity-60"
                                style={{ left: `${x12m}%`, top: '50%' }}
                              />
                            ) : (
                              <div 
                                className="absolute w-2.5 h-2.5 rounded-full border border-dashed pointer-events-none -translate-x-1/2 -translate-y-1/2 opacity-60"
                                style={{ left: `${x12m}%`, top: '50%', borderColor: dotColor }}
                              />
                            )}
                          </>
                        )}

                        {/* Active dot or diamond */}
                        {isBg ? (
                          <div 
                            className="absolute w-3 h-3 bg-[#a855f7] border border-white rotate-45 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_8px_rgba(168,85,247,0.8)] z-10"
                            style={{ left: `${activeDotX}%`, top: '50%' }}
                          />
                        ) : (
                          <div 
                            className="absolute w-2.5 h-2.5 rounded-full border border-white -translate-x-1/2 -translate-y-1/2 shadow-sm z-10"
                            style={{ 
                              left: `${activeDotX}%`, 
                              top: '50%',
                              backgroundColor: dotColor 
                            }}
                          />
                        )}

                        {/* Numerical Z-score label (with edge protection against clipping) */}
                        <span 
                          className="absolute text-[9px] font-bold pointer-events-none z-10 select-none whitespace-nowrap"
                          style={{
                            left: placeLabelOnLeft ? 'auto' : `calc(${activeDotX}% + 8px)`,
                            right: placeLabelOnLeft ? `calc(${100 - activeDotX}% + 8px)` : 'auto',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: isBg ? '#c084fc' : '#ffffff'
                          }}
                        >
                          {activeZ > 0 ? `+${activeZ.toFixed(2)}` : activeZ.toFixed(2)}
                        </span>
                      </div>

                      {/* 2. Country Name Cell (with Rank and Focus badge) */}
                      <div className="h-full flex items-center justify-center px-2 text-center select-none border-x border-white/5">
                        {isBg ? (
                          <span className="text-xs font-black text-[#c084fc] flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 bg-[#a855f7] rotate-45 inline-block flex-shrink-0"></span>
                            <span className="truncate">{rankNum} · {item.name}</span>
                            <span className="ml-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#8b5cf6]/30 text-[#c084fc] border border-[#8b5cf6]/40 uppercase tracking-wider flex-shrink-0">фокус</span>
                          </span>
                        ) : (
                          <span className={`text-xs truncate ${isHovered ? 'text-white font-bold' : 'text-gray-300 font-semibold'}`}>
                            {rankNum} · {item.name}
                          </span>
                        )}
                      </div>

                      {/* 3. Variance Contribution Bar Cell */}
                      <div className="relative h-full flex items-center px-2 overflow-hidden">
                        {isBg ? (
                          <span className="text-[10px] text-gray-400 italic select-none">извън панела (фокус)</span>
                        ) : (
                          <div className="flex items-center w-full">
                            <div 
                              className="h-3 rounded-r transition-all duration-300 flex items-center flex-shrink-0"
                              style={{ 
                                width: `${Math.max(2, barWidthPercent)}%`, 
                                backgroundColor: dotColor,
                                opacity: isHovered ? 1.0 : 0.8
                              }}
                            />
                            <span className="ml-2 text-[10px] font-bold text-gray-200 select-none whitespace-nowrap">
                              {item.weight.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Mobile Row: compact layout (< 640px) */}
                    <div className="sm:hidden flex flex-col p-2 gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-[125px] flex items-center gap-1.5 flex-shrink-0">
                          {isBg && <span className="w-2 h-2 bg-[#a855f7] rotate-45 inline-block flex-shrink-0"></span>}
                          <span className={`text-xs truncate ${isBg ? 'text-[#c084fc] font-black' : 'text-white font-semibold'}`}>
                            {rankNum} · {item.name}
                          </span>
                          {isBg && <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-[#8b5cf6]/30 text-[#c084fc] border border-[#8b5cf6]/40 uppercase flex-shrink-0">фокус</span>}
                        </div>
                        <div 
                          className="relative flex-1 h-6 rounded overflow-hidden flex items-center px-1"
                          style={{ background: zTrackBackground }}
                        >
                          <div className="absolute top-0 bottom-0 left-1/2 w-px border-l border-dashed border-white/20 pointer-events-none" />
                          {isBg ? (
                            <div 
                              className="absolute w-3 h-3 bg-[#a855f7] border border-white rotate-45 -translate-x-1/2 -translate-y-1/2 shadow"
                              style={{ left: `${xCurr}%`, top: '50%' }}
                            />
                          ) : (
                            <div 
                              className="absolute w-2.5 h-2.5 rounded-full border border-white -translate-x-1/2 -translate-y-1/2 shadow"
                              style={{ left: `${xCurr}%`, top: '50%', backgroundColor: dotColor }}
                            />
                          )}
                          <span 
                            className="absolute text-[9px] font-bold pointer-events-none whitespace-nowrap"
                            style={{
                              left: placeLabelOnLeft ? 'auto' : `calc(${xCurr}% + 8px)`,
                              right: placeLabelOnLeft ? `calc(${100 - xCurr}% + 8px)` : 'auto',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              color: isBg ? '#c084fc' : '#ffffff'
                            }}
                          >
                            {activeZ > 0 ? `+${activeZ.toFixed(2)}` : activeZ.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      {/* Mobile variance sub-bar */}
                      <div className="flex items-center pl-[125px] gap-2">
                        <span className="text-[10px] text-gray-400">Принос:</span>
                        {isBg ? (
                          <span className="text-[10px] text-gray-400 italic">извън панела (фокус)</span>
                        ) : (
                          <div className="flex items-center flex-1">
                            <div 
                              className="h-2 rounded-r"
                              style={{ width: `${Math.max(3, barWidthPercent)}%`, backgroundColor: dotColor }}
                            />
                            <span className="ml-2 text-[10px] font-bold text-gray-300">
                              {item.weight.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Floating Tooltip on Row Hover (positioned below row with z-50) */}
                    {isHovered && (
                      <div className="hidden sm:block absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 pointer-events-none animate-fade-in shadow-2xl">
                        <div className="bg-[#0d131f] border border-white/15 rounded-xl p-3 text-xs space-y-1 min-w-[220px] shadow-[0_10px_25px_-5px_rgba(0,0,0,0.8)] backdrop-blur-md">
                          <div className="flex items-center justify-between border-b border-white/10 pb-1">
                            <strong className={isBg ? 'text-[#c084fc] font-black' : 'text-white font-bold'}>
                              {item.name} ({item.code})
                            </strong>
                            {isBg && <span className="text-[9px] bg-[#8b5cf6]/20 text-[#c084fc] px-1.5 py-0.5 rounded font-bold">Фокус</span>}
                          </div>
                          <div className="flex justify-between text-gray-300">
                            <span>{viewMode === 'absolute' ? 'Лихва:' : 'Матуритетен спред:'}</span>
                            <strong className="text-white">
                              {viewMode === 'absolute' ? `${item.rate.toFixed(2)}%` : `${item.rate > 0 ? '+' : ''}${item.rate.toFixed(2)} пр.п.`}
                            </strong>
                          </div>
                          <div className="flex justify-between text-gray-300">
                            <span>Спред vs ЕЗ (μ):</span>
                            <strong className={item.spread > 0 ? 'text-[#13b15b]' : 'text-rose-400'}>
                              {item.spread > 0 ? `+${item.spread.toFixed(2)}` : item.spread.toFixed(2)} пр.п.
                            </strong>
                          </div>
                          <div className="flex justify-between text-gray-300">
                            <span>Текущ Z:</span>
                            <strong className={item.zScore > 0 ? 'text-[#13b15b]' : 'text-rose-400'}>
                              {item.zScore > 0 ? `+${item.zScore.toFixed(2)}` : item.zScore.toFixed(2)}
                            </strong>
                          </div>
                          {item.z12Ago !== null && (
                            <>
                              <div className="flex justify-between text-gray-400">
                                <span>Z преди 12м:</span>
                                <span className="text-gray-200">
                                  {item.z12Ago > 0 ? `+${item.z12Ago.toFixed(2)}` : item.z12Ago.toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between text-gray-400">
                                <span>Промяна (Δ|Z|):</span>
                                <span className={item.deltaAbsZ !== null && item.deltaAbsZ < -0.01 ? 'text-emerald-400 font-bold' : item.deltaAbsZ !== null && item.deltaAbsZ > 0.01 ? 'text-rose-400 font-bold' : 'text-gray-400'}>
                                  {item.deltaAbsZ !== null ? (item.deltaAbsZ > 0 ? `+${item.deltaAbsZ.toFixed(2)}` : item.deltaAbsZ.toFixed(2)) : '—'}
                                </span>
                              </div>
                            </>
                          )}
                          <div className="flex justify-between text-gray-300 border-t border-white/5 pt-1">
                            <span>Принос към σ²:</span>
                            <strong className={isBg ? 'text-gray-400 italic' : 'text-[#13b15b] font-bold'}>
                              {isBg ? 'извън панела (фокус)' : `${item.weight.toFixed(1)}%`}
                            </strong>
                          </div>
                          <div className="flex justify-between text-gray-400">
                            <span>Ранг ({viewMode === 'absolute' ? 'Лихва' : 'Спред'} / |Z|):</span>
                            <span className="text-gray-200">#{item.rateRank} / #{item.proximityRank}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Axes under Columns */}
            <div className="hidden sm:grid grid-cols-[minmax(0,1.35fr)_150px_minmax(0,1fr)] gap-0 pt-2 border-t border-white/10 text-[10px] text-gray-400 font-semibold select-none">
              {/* Z Axis with Tick Marks */}
              <div className="relative h-6">
                {zTicks.map(t => {
                  const isFirst = t === -zBound;
                  const isLast = t === zBound;
                  return (
                    <div 
                      key={t}
                      className={`absolute flex flex-col ${
                        isFirst ? 'items-start translate-x-0' : isLast ? 'items-end -translate-x-full' : 'items-center -translate-x-1/2'
                      }`}
                      style={{ left: `${getZPercent(t)}%` }}
                    >
                      <div className="w-px h-1.5 bg-white/30 mb-0.5" />
                      <span>{t > 0 ? `+${t}` : t}</span>
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-[10px] text-gray-500 font-bold tracking-wider">
              </div>
              {/* Variance Axis with Tick Marks (last tick aligned right inside container) */}
              <div className="relative h-6">
                {varianceTicks.map((t, idx) => {
                  const isLast = idx === varianceTicks.length - 1;
                  const tickPos = maxVarianceWeight > 0 ? (t / maxVarianceWeight) * 85 : 0;
                  return (
                    <div 
                      key={t}
                      className={`absolute flex flex-col items-center ${isLast ? '-translate-x-full text-right' : '-translate-x-1/2'}`}
                      style={{ left: `${Math.min(100, tickPos)}%` }}
                    >
                      <div className="w-px h-1.5 bg-white/30 mb-0.5" />
                      <span>{t}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Out-of-sample comparison note */}
            <div className="p-3 bg-white/5 rounded-lg border border-white/5 text-[10px] text-gray-400 leading-relaxed mt-2">
              ℹ️ <strong>Бележка:</strong> Фокусната държава ({getCountryNameBg(bgCode)}) е извън извадката (leave-one-out съпоставка) и не участва в общата дисперсия на панела от останалите {ezCount} държави в Еврозоната. Клик върху който и да е ред задава съответната държава като фокусна.
            </div>
          </div>

          {/* Collapsible Numerical Table Section with CSV Export */}
          <div className="w-full flex flex-col gap-3 pt-2">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                onClick={() => setIsTableExpanded(!isTableExpanded)}
                className="flex items-center justify-between sm:justify-start gap-2.5 px-4 py-2.5 bg-[#0d131f] hover:bg-[#13b15b]/10 border border-[#13b15b]/30 hover:border-[#13b15b] rounded-xl text-white text-xs font-bold transition-all cursor-pointer shadow-md select-none"
              >
                <span>Подробна таблица ({totalPanelCountriesCount} държави)</span>
                {isTableExpanded ? <ChevronUp size={16} className="text-[var(--primary)]" /> : <ChevronDown size={16} className="text-[var(--primary)]" />}
              </button>
              
              {isTableExpanded && (
                <button
                  onClick={handleExportCsv}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs text-gray-200 font-semibold transition-all cursor-pointer shadow-sm"
                  title="Изтегляне на данните в CSV формат за Excel"
                >
                  <Download size={14} className="text-[var(--primary)]" />
                  <span>Експорт CSV</span>
                </button>
              )}
            </div>

            {isTableExpanded && (
              <div className="overflow-x-auto custom-scrollbar w-full min-w-0 max-w-full border border-white/5 rounded-xl shadow-lg animate-fade-in">
                <table className="w-full text-left text-xs bg-[#0d131f]/60 min-w-[850px]">
                  <thead className="bg-[#081d3f] text-white">
                    <tr>
                      <th
                        onClick={() => handleTableSort('name')}
                        className="p-3 font-bold border-b border-white/10 cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-1.5">
                          <span>Държава</span>
                          {tableSortKey === 'name' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('rate')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{viewMode === 'absolute' ? 'Лихва' : 'Матуритетен спред (пр.п.)'}</span>
                          {tableSortKey === 'rate' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('spread')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Спред спрямо средното</span>
                          {tableSortKey === 'spread' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('zScore')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Z</span>
                          {tableSortKey === 'zScore' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('absZ')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>|Z|</span>
                          {tableSortKey === 'absZ' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('weight')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Принос</span>
                          {tableSortKey === 'weight' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('rateRank')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{viewMode === 'absolute' ? 'Ранг (лихва)' : 'Ранг (спред)'}</span>
                          {tableSortKey === 'rateRank' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('proximityRank')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Ранг (|Z|)</span>
                          {tableSortKey === 'proximityRank' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('z12Ago')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Z преди 12 м.</span>
                          {tableSortKey === 'z12Ago' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                      <th
                        onClick={() => handleTableSort('deltaAbsZ')}
                        className="p-3 font-bold border-b border-white/10 text-center cursor-pointer select-none hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>Δ|Z|</span>
                          {tableSortKey === 'deltaAbsZ' ? (
                            tableSortOrder === 'asc' ? <ArrowUp size={13} className="text-[var(--primary)]" /> : <ArrowDown size={13} className="text-[var(--primary)]" />
                          ) : (
                            <ArrowUpDown size={12} className="text-gray-500 opacity-60" />
                          )}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTableData.map((item, idx) => {
                      const isBg = item.isComparison;
                      const isHovered = hoveredCountryCode === item.code;
                      const isEven = idx % 2 === 0;
                      
                      const rowBg = isBg
                        ? 'bg-[#8b5cf6]/10 hover:bg-[#8b5cf6]/20 border-b border-[#8b5cf6]/30'
                        : isHovered
                          ? 'bg-white/10 border-b border-white/10'
                          : isEven
                            ? 'bg-[#0d131f]/20 hover:bg-white/5 border-b border-white/5'
                            : 'bg-transparent hover:bg-white/5 border-b border-white/5';
                      
                      const colorClass = isBg ? 'text-[#c084fc]' :
                                         item.classification === 'green' ? 'text-emerald-400' :
                                         item.classification === 'yellow' ? 'text-amber-400' : 'text-rose-400';

                      return (
                        <tr
                          key={item.code}
                          className={`${rowBg} transition-colors cursor-pointer`}
                          onMouseEnter={() => setHoveredCountryCode(item.code)}
                          onMouseLeave={() => setHoveredCountryCode(null)}
                        >
                          <td className="p-3 font-semibold text-white flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${
                              isBg ? 'bg-[#a855f7] shadow-[0_0_6px_rgba(168,85,247,0.7)]' :
                              item.classification === 'green' ? 'bg-emerald-500' :
                              item.classification === 'yellow' ? 'bg-amber-500' : 'bg-rose-500'
                            }`}></span>
                            <span className={isBg ? 'font-black text-[#c084fc]' : ''}>
                              {item.name} ({item.code})
                            </span>
                            {isBg && (
                              <span className="text-[10px] text-[#c084fc] bg-[#8b5cf6]/20 px-1.5 py-0.5 rounded font-bold uppercase ml-1">
                                Фокус
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center text-white font-medium">
                            {viewMode === 'absolute' ? `${item.rate.toFixed(2)}%` : `${item.rate > 0 ? '+' : ''}${item.rate.toFixed(2)}`}
                          </td>
                          <td className={`p-3 text-center font-bold ${colorClass}`}>
                            {item.spread > 0 ? `+${item.spread.toFixed(2)}` : item.spread.toFixed(2)}
                          </td>
                          <td className={`p-3 text-center font-semibold ${colorClass}`}>
                            {item.zScore > 0 ? `+${item.zScore.toFixed(2)}` : item.zScore.toFixed(2)}
                          </td>
                          <td className={`p-3 text-center font-semibold ${colorClass}`}>{item.absZ.toFixed(2)}</td>
                          <td className="p-3 text-center font-medium">
                            {isBg ? (
                              <span className="text-gray-400 italic">извън панела (фокус)</span>
                            ) : (
                              <span className={`font-bold ${colorClass}`}>{item.weight.toFixed(1)}%</span>
                            )}
                          </td>
                          <td className="p-3 text-center text-gray-300 font-medium">
                            {item.rateRank} <span className="text-gray-400 text-[11px]">от {totalPanelCountriesCount}</span>
                          </td>
                          <td className="p-3 text-center text-gray-300 font-medium">
                            {item.proximityRank} <span className="text-gray-400 text-[11px]">от {totalPanelCountriesCount}</span>
                          </td>
                          <td className="p-3 text-center text-gray-300">
                            {item.z12Ago !== null ? (item.z12Ago > 0 ? `+${item.z12Ago.toFixed(2)}` : item.z12Ago.toFixed(2)) : '—'}
                          </td>
                          <td className="p-3 text-center font-medium">
                            {item.deltaAbsZ !== null ? (
                              <span className={
                                item.deltaAbsZ < -0.01 ? 'text-emerald-400 font-bold' :
                                item.deltaAbsZ > 0.01 ? 'text-rose-400 font-bold' :
                                'text-gray-400'
                              }>
                                {item.deltaAbsZ > 0 ? `+${item.deltaAbsZ.toFixed(2)}` : item.deltaAbsZ.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="p-4 bg-white/5 rounded-xl border border-white/5">
            <p className="text-[10px] text-gray-400 leading-relaxed m-0">
              ℹ️ <strong>Методология:</strong> {viewMode === 'absolute' 
                ? 'Междудържавното стандартно отклонение измерва общото разсейване на националните лихви около средното за анализираните държави. Намаляването му показва сближаване на лихвените условия, а увеличаването — нарастваща хетерогенност. Ранжирането на държавите по стандартизирано отклонение е авторско аналитично разширение.'
                : 'Междудържавното стандартно отклонение измерва общото разсейване на националните матуритетни спредове около средната за анализираните държави. Намаляването му показва сближаване на формата на лихвените криви (конвергенция на срочната структура), а увеличаването — нарастваща хетерогенност. Ранжирането на държавите по стандартизирано отклонение е авторско аналитично разширение.'
              }
            </p>
          </div>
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
        {activeDataset.length === 0 ? (
           <div className="glass-panel min-h-[400px] flex items-center justify-center flex-col gap-4 text-center">
             <div className="p-4 bg-white/5 rounded-full mb-2">
               <Activity size={48} className="text-gray-500 mb-4 opacity-50" />
             </div>
             <h3 className="text-xl font-bold text-white">Няма налични данни.</h3>
           </div>
        ) : activeSubTab === 'convergence' ? renderConvergenceMonitor() :
         activeSubTab === 'deposits' || activeSubTab === 'mortgages' ? (
           <>
             {renderDataGridFilters()}
             {renderDataGrid()}
           </>
         ) : (
           <div className="glass-panel min-h-[400px] flex items-center justify-center flex-col gap-4 text-center">
             <div className="p-4 bg-white/5 rounded-full mb-2">
               <Activity size={48} className="text-gray-400 animate-pulse" />
             </div>
             <h3 className="text-xl font-medium text-white">В процес на разработка</h3>
             <p className="text-[var(--text-muted)] max-w-md text-sm">
               Този модул ще бъде активиран в следващата фаза на проекта.
             </p>
           </div>
        )}
      </div>
    </div>
  );
}
