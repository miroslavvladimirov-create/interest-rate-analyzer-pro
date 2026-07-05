import { useState, useMemo, useEffect } from 'react';
import { PiggyBank, Home, CreditCard, Activity, TrendingUp } from 'lucide-react';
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

const mockDepositHistory = [
  {
    date: '2025-06-01',
    composite_U2: 2.10, composite_BG: 1.20, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.80, upTo1y_BG: 1.15, upTo1y_DE: 2.90, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.30, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.40, over2y_DE: 2.35, over2y_FR: 2.60,
    growth_U2: 1.20, growth_BG: 3.50, growth_DE: 1.10, growth_FR: 1.80,
  },
  {
    date: '2025-09-01',
    composite_U2: 2.25, composite_BG: 1.25, composite_DE: 2.15, composite_FR: 2.35,
    upTo1y_U2: 2.95, upTo1y_BG: 1.20, upTo1y_DE: 3.05, upTo1y_FR: 3.20,
    over1y_U2: 2.75, over1y_BG: 1.35, over1y_DE: 2.65, over1y_FR: 2.85,
    over2y_U2: 2.60, over2y_BG: 1.45, over2y_DE: 2.45, over2y_FR: 2.70,
    growth_U2: 1.35, growth_BG: 4.10, growth_DE: 1.20, growth_FR: 2.10,
  },
  {
    date: '2025-12-01',
    composite_U2: 2.30, composite_BG: 1.28, composite_DE: 2.20, composite_FR: 2.40,
    upTo1y_U2: 3.00, upTo1y_BG: 1.22, upTo1y_DE: 3.10, upTo1y_FR: 3.25,
    over1y_U2: 2.80, over1y_BG: 1.38, over1y_DE: 2.70, over1y_FR: 2.90,
    over2y_U2: 2.65, over2y_BG: 1.50, over2y_DE: 2.50, over2y_FR: 2.75,
    growth_U2: 1.45, growth_BG: 4.80, growth_DE: 1.30, growth_FR: 2.30,
  },
  {
    date: '2026-03-01',
    composite_U2: 2.20, composite_BG: 1.35, composite_DE: 2.10, composite_FR: 2.30,
    upTo1y_U2: 2.90, upTo1y_BG: 1.28, upTo1y_DE: 2.95, upTo1y_FR: 3.15,
    over1y_U2: 2.70, over1y_BG: 1.42, over1y_DE: 2.60, over1y_FR: 2.80,
    over2y_U2: 2.55, over2y_BG: 1.55, over2y_DE: 2.40, over2y_FR: 2.65,
    growth_U2: 1.50, growth_BG: 5.20, growth_DE: 1.35, growth_FR: 2.50,
  },
  {
    date: '2026-04-01',
    composite_U2: 2.15, composite_BG: 1.30, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.85, upTo1y_BG: 1.25, upTo1y_DE: 2.85, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.40, over1y_DE: 2.55, over1y_FR: 2.75,
    over2y_U2: 2.50, over2y_BG: 1.52, over2y_DE: 2.35, over2y_FR: 2.60,
    growth_U2: 1.55, growth_BG: 5.50, growth_DE: 1.40, growth_FR: 2.70,
  }
];

const mockMortgageGridData = [
  {
    date: '2025-06-01',
    upTo1y_U2: 3.80, upTo1y_BG: 2.55, upTo1y_DE: 3.90, upTo1y_FR: 3.60,
    over1y_U2: 3.65, over1y_BG: 2.70, over1y_DE: 3.75, over1y_FR: 3.45,
    over2y_U2: 3.50, over2y_BG: 2.85, over2y_DE: 3.60, over2y_FR: 3.30,
  },
  {
    date: '2025-09-01',
    upTo1y_U2: 3.90, upTo1y_BG: 2.50, upTo1y_DE: 4.05, upTo1y_FR: 3.70,
    over1y_U2: 3.75, over1y_BG: 2.65, over1y_DE: 3.90, over1y_FR: 3.55,
    over2y_U2: 3.60, over2y_BG: 2.80, over2y_DE: 3.75, over2y_FR: 3.40,
  },
  {
    date: '2025-12-01',
    upTo1y_U2: 3.95, upTo1y_BG: 2.48, upTo1y_DE: 4.10, upTo1y_FR: 3.75,
    over1y_U2: 3.80, over1y_BG: 2.60, over1y_DE: 3.95, over1y_FR: 3.60,
    over2y_U2: 3.65, over2y_BG: 2.75, over2y_DE: 3.80, over2y_FR: 3.45,
  },
  {
    date: '2026-03-01',
    upTo1y_U2: 3.85, upTo1y_BG: 2.52, upTo1y_DE: 3.95, upTo1y_FR: 3.65,
    over1y_U2: 3.70, over1y_BG: 2.65, over1y_DE: 3.80, over1y_FR: 3.50,
    over2y_U2: 3.55, over2y_BG: 2.80, over2y_DE: 3.65, over2y_FR: 3.35,
  },
  {
    date: '2026-04-01',
    upTo1y_U2: 3.75, upTo1y_BG: 2.58, upTo1y_DE: 3.85, upTo1y_FR: 3.55,
    over1y_U2: 3.60, over1y_BG: 2.68, over1y_DE: 3.70, over1y_FR: 3.40,
    over2y_U2: 3.45, over2y_BG: 2.78, over2y_DE: 3.55, over2y_FR: 3.25,
  }
];

interface QuantitativeAnalysisProps {
  depositRatesData: any[];
  marketRatesData: any[];
  mortgageRatesData: any[];
  ecbRatesData: any[];
  onAskAi: (query: string) => void;
}

type SubTab = 'deposits' | 'consumer' | 'mortgages' | 'econometrics' | 'convergence';
type ViewMode = 'absolute' | 'premiums';

export default function QuantitativeAnalysis({ 
  depositRatesData, 
  // marketRatesData, 
  mortgageRatesData, 
  // ecbRatesData,
  // onAskAi 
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
  const [selectedGridMetric, setSelectedGridMetric] = useState<string>('current');

  useEffect(() => {
    if (viewMode === 'absolute') {
      setSelectedGridMetric('current');
    } else {
      setSelectedGridMetric('tp_2y_vs_upTo1y_curr');
    }
  }, [viewMode]);


  const renderTopControls = () => (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 w-full">
      <nav className="premium-nav-bar justify-start mb-0 flex-wrap">
        <button 
          onClick={() => setActiveSubTab('deposits')}
          className={`nav-item ${activeSubTab === 'deposits' ? 'active' : ''} whitespace-nowrap`}
        >
          <PiggyBank size={18} />
          <span>Депозити</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('consumer')}
          className={`nav-item ${activeSubTab === 'consumer' ? 'active' : ''} whitespace-nowrap`}
        >
          <CreditCard size={18} />
          <span>Потребителски</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('mortgages')}
          className={`nav-item ${activeSubTab === 'mortgages' ? 'active' : ''} whitespace-nowrap`}
        >
          <Home size={18} />
          <span>Ипотеки</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('econometrics')}
          className={`nav-item ${activeSubTab === 'econometrics' ? 'active' : ''} whitespace-nowrap`}
        >
          <Activity size={18} />
          <span>Иконометрия</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('convergence')}
          className={`nav-item ${activeSubTab === 'convergence' ? 'active' : ''} whitespace-nowrap`}
        >
          <TrendingUp size={18} />
          <span>Конвергенция с ЕЗ</span>
        </button>
      </nav>

      {sortedDates.length > 0 && (
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2 shadow-lg backdrop-blur-md">
          <span className="text-xs text-gray-300 font-bold uppercase tracking-wider">Към период:</span>
          <select 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
          >
            {sortedDates.map(d => (
              <option key={d} value={d} className="bg-[#0d131f] text-white">
                {formatMonthYearBg(d)}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  // Extract relevant dataset based on tab, with fallback to mock data if empty
  const rawDataset = activeSubTab === 'deposits' ? depositRatesData : 
                     activeSubTab === 'mortgages' ? mortgageRatesData : 
                     activeSubTab === 'convergence' ? (convergenceDatasetType === 'deposits' ? depositRatesData : mortgageRatesData) :
                     [];
  const activeDataset = rawDataset && rawDataset.length > 0 
    ? rawDataset 
    : (activeSubTab === 'deposits' || (activeSubTab === 'convergence' && convergenceDatasetType === 'deposits') ? mockDepositHistory : mockMortgageGridData);

  // Extract all unique dates in active dataset, sorted descending
  const sortedDates = useMemo(() => {
    if (!activeDataset || activeDataset.length === 0) return [];
    const dates = activeDataset.map(r => r.date).filter(Boolean);
    return [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  }, [activeDataset]);

  // State for reference date
  const [selectedDate, setSelectedDate] = useState<string>('');
  
  // Set default selected date to the latest available
  useEffect(() => {
    if (sortedDates.length > 0) {
      if (!selectedDate || !sortedDates.includes(selectedDate)) {
        setSelectedDate(sortedDates[0]);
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
  const [showKeyInput, setShowKeyInput] = useState<boolean>(!localStorage.getItem('gemini_api_key'));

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
        id: 'std24', label: 'Историческа волатилност 24М (пр.п.)', isPoints: false,
        calc: (c: string) => movingStdDev(seriesByCountry[c], 24)
      },
      {
        id: 'chg1', label: 'Промяна 1 месец (пр.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 1)
      },
      {
        id: 'chg3', label: 'Промяна 3 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 3)
      },
      {
        id: 'chg6', label: 'Промяна 6 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 6)
      },
      {
        id: 'chg12', label: 'Промяна 12 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => change(seriesByCountry[c], 12)
      },
      {
        id: 'zscore24', label: 'Z-score спрямо последните 24 месеца', isPoints: true,
        calc: (c: string) => zScore(seriesByCountry[c], 24)
      },
      {
        id: 'spread', label: 'Текущ спред спрямо Еврозоната (пр.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          return seriesByCountry[c][seriesByCountry[c].length - 1] - u2Series[u2Series.length - 1];
        }
      },
      {
        id: 'spread_avg3', label: 'Среден спред за 3 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return movingAverage(spreadSeries, 3);
        }
      },
      {
        id: 'spread_avg12', label: 'Среден спред за 12 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return movingAverage(spreadSeries, 12);
        }
      },
      {
        id: 'spread_chg3', label: 'Промяна на спреда за 3 месеца (пр.п.)', isPoints: true,
        calc: (c: string) => {
          if (!u2Series.length || c === u2Code) return 0;
          const spreadSeries = calcSpreadSeries(seriesByCountry[c], u2Series);
          return change(spreadSeries, 3);
        }
      },
      {
        id: 'spread_chg12', label: 'Промяна на спреда за 12 месеца (пр.п.)', isPoints: true,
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
        id: 'tp_1y_vs_upTo1y_curr', label: 'Текуща премия: Над 1г спрямо До 1г (пр.п.)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          if (!s1 || !s1.length || !s2 || !s2.length) return null;
          return s1[s1.length - 1] - s2[s2.length - 1];
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_curr', label: 'Текуща премия: Над 2г спрямо До 1г (пр.п.)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          if (!s1 || !s1.length || !s2 || !s2.length) return null;
          return s1[s1.length - 1] - s2[s2.length - 1];
        }
      },
      {
        id: 'tp_2y_vs_over1y_curr', label: 'Текуща премия: Над 2г спрямо Над 1г (пр.п.)', isPoints: true,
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
        id: 'tp_1y_vs_upTo1y_chg3', label: 'Промяна на премията за 3 месеца (Над 1г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_chg3', label: 'Промяна на премията за 3 месеца (Над 2г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_2y_vs_over1y_chg3', label: 'Промяна на премията за 3 месеца (Над 2г спрямо Над 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = over1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 3);
        }
      },
      {
        id: 'tp_1y_vs_upTo1y_chg12', label: 'Промяна на премията за 12 месеца (Над 1г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over1ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 12);
        }
      },
      {
        id: 'tp_2y_vs_upTo1y_chg12', label: 'Промяна на премията за 12 месеца (Над 2г спрямо До 1г)', isPoints: true,
        calc: (c: string) => {
          const s1 = over2ySeriesByCountry[c];
          const s2 = upTo1ySeriesByCountry[c];
          const spread = calcSpreadSeries(s1, s2);
          return change(spread, 12);
        }
      },
      {
        id: 'tp_2y_vs_over1y_chg12', label: 'Промяна на премията за 12 месеца (Над 2г спрямо Над 1г)', isPoints: true,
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
          rowData[m.label] = typeof val === 'number' ? `${val.toFixed(2)}${m.isPoints ? ' пр.п.' : '%'}` : val;
        });
        return rowData;
      });

      const promptText = `
      Вие сте опитен финансов аналитик. Анализирайте следните данни от изчислителната матрица за ${viewMode === 'absolute' ? 'Лихвени спредове спрямо Еврозоната' : 'Срочни премии (наклони на кривите)'} по ${activeSubTab === 'deposits' ? 'депозити' : 'кредити'} към период ${formatMonthYearBg(selectedDate)}.
      
      Данни за държавите:
      ${JSON.stringify(dataSummary, null, 2)}
      
      Моля, изгответе професионален и структуриран макроикономически коментар (до 250 думи) на български език, който ЗАДЪЛЖИТЕЛНО да бъде фокусно ориентиран върху:
      1. Анализ на България (BG) и нейната позиция спрямо Еврозоната (EZ/U2) (какъв е спредът/премията и отклонението на страната).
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
      <div className="mt-6 border border-[#13b15b]/20 bg-[#0d131f]/40 rounded-xl p-4 md:p-6 backdrop-blur-md">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-4 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#13b15b]/10 rounded-lg text-[#13b15b]">
              <TrendingUp size={20} className={isAiAnalyzing ? 'animate-spin' : 'animate-pulse'} />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>🧠 Контекстен AI Анализ (Gemini)</h3>
              <p className="text-[10px] text-gray-400">Генериране на автоматичен макроикономически коментар на изчисленията в реално време</p>
            </div>
          </div>
          
          {!showKeyInput && geminiApiKey && (
            <div className="flex gap-2">
              <button
                onClick={handleRunAiAnalysis}
                disabled={isAiAnalyzing}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-[var(--primary)] text-[#0a0e17] shadow-[0_0_12px_rgba(19,177,91,0.3)] disabled:opacity-50 cursor-pointer transition-all"
              >
                {isAiAnalyzing ? 'Анализиране...' : '🔄 Обнови Анализа'}
              </button>
              <button
                onClick={() => setShowKeyInput(true)}
                className="px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border border-white/10 text-gray-300 hover:text-white hover:bg-white/5 transition-all"
              >
                Ключ
              </button>
            </div>
          )}
        </div>

        {showKeyInput ? (
          <div className="space-y-4 max-w-xl">
            <p className="text-xs text-gray-300">
              За да активирате автоматичния анализ от изкуствен интелект под таблицата, моля въведете вашия **Gemini API Ключ** (пази се сигурно локално във вашия браузър):
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="Въведете вашия API ключ..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#13b15b]"
              />
              <button
                onClick={handleRunAiAnalysis}
                disabled={isAiAnalyzing || !apiKeyInput.trim()}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-[var(--primary)] text-[#0a0e17] disabled:opacity-50 cursor-pointer"
              >
                {isAiAnalyzing ? 'Проверка...' : 'Активирай'}
              </button>
              {geminiApiKey && (
                <button
                  onClick={() => setShowKeyInput(false)}
                  className="px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border border-white/10 text-gray-300 hover:text-white hover:bg-white/5"
                >
                  Отказ
                </button>
              )}
            </div>
            {aiAnalysisError && <p className="text-xs text-rose-400 font-semibold">{aiAnalysisError}</p>}
          </div>
        ) : (
          <div className="space-y-4">
            {aiAnalysisError && (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/30 text-rose-400 text-xs font-semibold">
                {aiAnalysisError}
              </div>
            )}
            
            {aiAnalysisResult ? (
              <div className="text-xs text-gray-200 leading-relaxed whitespace-pre-line bg-[#081d3f]/40 p-4 rounded-xl border border-white/5 space-y-4">
                <div>{aiAnalysisResult}</div>
                <div className="border-t border-white/10 pt-3 mt-3 text-[11px] text-gray-300">
                  <span>
                    Методологията на анализите и изчисленията са разработени от{' '}
                    <a 
                      href="https://mvconsult.bg/" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-[#13b15b] hover:underline font-extrabold hover:text-[#17d06c] transition-colors"
                    >
                      MV Consult Ltd
                    </a>. Изготвено автоматично с помощта на AI модел Gemini.
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center">
                <p className="text-xs text-gray-400 mb-4">
                  Всички данни за {viewMode === 'absolute' ? 'спредовете' : 'срочните премии'} са подготвени. Натиснете бутона за стартиране на Gemini анализа:
                </p>
                <button
                  onClick={handleRunAiAnalysis}
                  className="nav-item active px-6 py-2.5 text-[0.85rem] font-semibold text-white border border-[#13b15b]/40 bg-gradient-to-r from-[#13b15b]/20 to-[#13b15b]/5 shadow-[0_4px_12px_rgba(19,177,91,0.15)] hover:bg-[#13b15b]/30 transition-all duration-300 cursor-pointer flex items-center gap-2"
                >
                  <span>🚀</span>
                  <span>Изготви AI Коментар</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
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

    const { allCountries, metrics, premiumMetrics, format } = processedGrid;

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

    return (
      <div className="glass-panel p-4 md:p-6 flex flex-col w-full overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 mb-6 border-b border-[#13b15b]/20 gap-4">
          <div className="flex gap-4 items-center flex-wrap">
            <h2 className="text-lg font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#ffffff' }}>
              <span className="w-2 h-4 bg-[var(--primary)] rounded-full"></span>
              {viewMode === 'absolute' ? 'Спредове' : 'Срочни премии'} {activeSubTab === 'deposits' ? 'по депозити' : 'по кредити'}
            </h2>
            {viewMode === 'absolute' && (
              <select 
                value={selectedMaturity}
                onChange={(e) => setSelectedMaturity(e.target.value)}
                className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold"
              >
                <option value="upTo1y">До 1 година</option>
                <option value="over1y">Над 1 година</option>
                <option value="over2y">Над 2 години</option>
                {activeSubTab === 'deposits' && (
                  <>
                    <option value="composite">Композитен индекс</option>
                    <option value="growth">Годишен ръст</option>
                  </>
                )}
              </select>
            )}

            {/* Metric Dropdown Selector */}
            <div className="flex items-center gap-1">
              <select 
                value={selectedGridMetric}
                onChange={(e) => setSelectedGridMetric(e.target.value)}
                className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-[var(--primary)] font-semibold max-w-[220px] sm:max-w-xs"
              >
                {activeMetricList.map(m => (
                  <option key={m.id} value={m.id} className="bg-[#0d131f] text-white">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setViewMode('absolute')}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all border cursor-pointer ${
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
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all border cursor-pointer ${
                viewMode === 'premiums' 
                  ? 'bg-[var(--primary)] text-[#0a0e17] border-[var(--primary)] shadow-[0_0_15px_rgba(19,177,91,0.3)]' 
                  : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
              style={{ transition: 'var(--transition-normal)' }}
            >
              Срочни премии
            </button>
          </div>
        </div>

        {/* 📊 Bar Chart representing selected metric for alignment */}
        <div className="bg-[#0d131f]/60 border border-white/5 rounded-xl p-4 md:p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 m-0">
              <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
              Сравнително класиране (Подредба): {currentMetric.label}
            </h3>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sortedBarChartData} margin={{ top: 20, right: 10, left: -25, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="country" 
                  stroke="#ffffff" 
                  tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} 
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis 
                  stroke="#ffffff" 
                  tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} 
                  unit={currentMetric.isPoints ? " пр.п." : "%"}
                />
                <Tooltip 
                  cursor={false}
                  contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {sortedBarChartData.map((entry, index) => {
                    const fill = entry.code === 'BG' ? '#eab308' :
                                 entry.code === 'U2' || entry.code === 'Еврозона' ? '#0859c6' :
                                 '#13b15b';
                    return <Cell key={`cell-${index}`} fill={fill} />;
                  })}
                  <LabelList 
                    dataKey="value" 
                    position="top" 
                    fill="#ffffff" 
                    style={{ fontSize: '9px', fontWeight: 'bold' }} 
                    formatter={(val: any) => val !== null && !isNaN(val) ? val.toFixed(2) : ''}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 mt-2 justify-center text-[10px] flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#eab308] rounded-sm"></span>
              <span className="text-gray-300">България (BG - Акцент)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#0859c6] rounded-sm"></span>
              <span className="text-gray-300">Еврозона (EZ)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#13b15b] rounded-sm"></span>
              <span className="text-gray-300">Други държави (Бранд зелено)</span>
            </div>
          </div>
        </div>

        {viewMode === 'absolute' && (
          <div className="overflow-x-auto custom-scrollbar w-full border border-white/10 rounded-lg shadow-lg">
            <table className="w-full text-left text-xs md:text-sm whitespace-nowrap min-w-full bg-[#0d131f]">
              <thead className="bg-[#081d3f]">
                <tr>
                  <th className="p-3 font-semibold text-white sticky left-0 z-20 bg-[#081d3f] border-b border-r border-white/10 w-64 shadow-[2px_0_10px_rgba(0,0,0,0.5)]">
                    Метрика \ Държава
                  </th>
                  {allCountries.map(c => (
                    <th key={c} className="p-3 font-bold text-center text-white border-b border-white/10 min-w-[80px]">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-[#0d131f]">
                {metrics.map((m, idx) => {
                  const isEven = idx % 2 === 0;
                  const rowBg = isEven ? 'bg-[#0d131f]' : 'bg-[#0a0e17]';
                  return (
                    <tr key={m.id} className={`border-b border-white/5 hover:bg-[#13b15b]/10 ${rowBg} transition-colors`}>
                      <td className={`p-3 font-medium text-white sticky left-0 z-10 border-r border-white/5 shadow-[2px_0_10px_rgba(0,0,0,0.3)] whitespace-normal min-w-[250px] ${rowBg}`}>
                        {m.label}
                      </td>
                      {allCountries.map(c => {
                        const val = m.calc(c);
                        const formatted = format(val, m.isPoints);
                        
                        // Default text color is green for numerical interest rates
                        let colorClass = "text-[#13b15b] font-semibold";
                        
                        // For changes / points / Z-scores, customize color
                        if (m.isPoints && val !== null) {
                          if (val > 0.005) colorClass = "text-[#13b15b] font-bold";
                          else if (val < -0.005) colorClass = "text-rose-400 font-bold";
                          else colorClass = "text-gray-400";
                        }
                        
                        // Highlight Z-score differently
                        if (m.id === 'zscore24' && val !== null) {
                          if (val > 1) colorClass = "bg-rose-950/40 text-rose-300 font-bold px-2 py-0.5 rounded border border-rose-800/30";
                          else if (val < -1) colorClass = "bg-sky-950/40 text-sky-300 font-bold px-2 py-0.5 rounded border border-sky-800/30";
                          else colorClass = "text-gray-400";
                        }

                        // Highlight U2
                        const isU2 = c === 'U2' || c === 'Еврозона';
                        
                        return (
                          <td key={c} className={`p-3 text-center border-r border-white/5 ${isU2 ? 'bg-[#13b15b]/10' : ''}`}>
                            <span className={colorClass}>{formatted}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {viewMode === 'premiums' && (
          <div className="overflow-x-auto custom-scrollbar w-full border border-white/10 rounded-lg shadow-lg">
            <table className="w-full text-left text-xs md:text-sm whitespace-nowrap min-w-full bg-[#0d131f]">
              <thead className="bg-[#081d3f]">
                <tr>
                  <th className="p-3 font-semibold text-white sticky left-0 z-20 bg-[#081d3f] border-b border-r border-white/10 w-64 shadow-[2px_0_10px_rgba(0,0,0,0.5)]">
                    Метрика \ Държава
                  </th>
                  {allCountries.map(c => (
                    <th key={c} className="p-3 font-bold text-center text-white border-b border-white/10 min-w-[80px]">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-[#0d131f]">
                {premiumMetrics.map((m, idx) => {
                  const isEven = idx % 2 === 0;
                  const rowBg = isEven ? 'bg-[#0d131f]' : 'bg-[#0a0e17]';
                  return (
                    <tr key={m.id} className={`border-b border-white/5 hover:bg-[#13b15b]/10 ${rowBg} transition-colors`}>
                      <td className={`p-3 font-medium text-white sticky left-0 z-10 border-r border-white/5 shadow-[2px_0_10px_rgba(0,0,0,0.3)] whitespace-normal min-w-[250px] ${rowBg}`}>
                        {m.label}
                      </td>
                      {allCountries.map(c => {
                        const val = m.calc(c);
                        const formatted = format(val, m.isPoints);
                        
                        let colorClass = "text-[#13b15b] font-semibold";
                        if (m.isPoints && val !== null) {
                          if (val > 0.005) colorClass = "text-[#13b15b] font-bold";
                          else if (val < -0.005) colorClass = "text-rose-400 font-bold";
                          else colorClass = "text-gray-400";
                        }
                        
                        const isU2 = c === 'U2' || c === 'Еврозона';
                        
                        return (
                          <td key={c} className={`p-3 text-center border-r border-white/5 ${isU2 ? 'bg-[#13b15b]/10' : ''}`}>
                            <span className={colorClass}>{formatted}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        
        {renderAiAnalysisSection()}
      </div>
    );
  };

  const renderConvergenceMonitor = () => {
    const convDataset = convergenceDatasetType === 'deposits' ? depositRatesData : mortgageRatesData;
    const activeConvDataset = convDataset && convDataset.length > 0
      ? convDataset
      : (convergenceDatasetType === 'deposits' ? mockDepositHistory : mockMortgageGridData);

    const filteredConvDataset = !selectedDate || !activeConvDataset || activeConvDataset.length === 0
      ? activeConvDataset
      : activeConvDataset.filter(row => row.date <= selectedDate);

    const prefix = `${convergenceMaturity}_`;
    const countries = new Set<string>();
    activeConvDataset.forEach(row => {
      Object.keys(row).forEach(k => {
        if (k.startsWith(prefix)) {
          const code = k.replace(prefix, '');
          if (code && !code.includes('EMPTY') && !code.includes('empty') && !code.startsWith('_') && code !== 'date' && code.length >= 2) {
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

    const chartData = filteredConvDataset.map(row => {
      const dateStr = row.date;
      const displayDate = formatMonthYearBg(dateStr).replace(' г.', '');
      
      const rateBg = row[`${convergenceMaturity}_${bgCode}`] || 0;
      const rateEz = row[`${convergenceMaturity}_${u2Code}`] || 0;
      const spread = rateBg - rateEz;
      
      let tpBg = 0;
      let tpEz = 0;
      
      if (selectedMaturitySpread === '2y_vs_upTo1y') {
        tpBg = (row[`over2y_${bgCode}`] || 0) - (row[`upTo1y_${bgCode}`] || 0);
        tpEz = (row[`over2y_${u2Code}`] || 0) - (row[`upTo1y_${u2Code}`] || 0);
      } else if (selectedMaturitySpread === '1y_vs_upTo1y') {
        tpBg = (row[`over1y_${bgCode}`] || 0) - (row[`upTo1y_${bgCode}`] || 0);
        tpEz = (row[`over1y_${u2Code}`] || 0) - (row[`upTo1y_${u2Code}`] || 0);
      } else if (selectedMaturitySpread === '2y_vs_over1y') {
        tpBg = (row[`over2y_${bgCode}`] || 0) - (row[`over1y_${bgCode}`] || 0);
        tpEz = (row[`over2y_${u2Code}`] || 0) - (row[`over1y_${u2Code}`] || 0);
      }
      
      const tpSpread = tpBg - tpEz;
      
      return {
        date: dateStr,
        displayDate,
        rateBg: parseFloat(rateBg.toFixed(2)),
        rateEz: parseFloat(rateEz.toFixed(2)),
        spread: parseFloat(spread.toFixed(2)),
        tpBg: parseFloat(tpBg.toFixed(2)),
        tpEz: parseFloat(tpEz.toFixed(2)),
        tpSpread: parseFloat(tpSpread.toFixed(2))
      };
    }).filter(item => item.rateBg > 0 || item.rateEz > 0);

    const finalChartData = convergenceTimeRange === '1y' ? chartData.slice(-12) :
                           convergenceTimeRange === '3y' ? chartData.slice(-36) :
                           convergenceTimeRange === '5y' ? chartData.slice(-60) :
                           chartData;

    let currentSpread = 0;
    let avg12Spread = 0;
    let trend = 'Стабилен';
    let tpDifference = 0;
    let spreadChg12 = 0;
    
    let avg12TpSpread = 0;
    let tpTrend = 'Стабилен';
    let tpSpreadChg12 = 0;

    if (chartData.length > 0) {
      const latest = chartData[chartData.length - 1];
      currentSpread = latest.spread;
      tpDifference = latest.tpSpread;
      
      const last12 = chartData.slice(-12);
      avg12Spread = last12.reduce((sum, item) => sum + item.spread, 0) / Math.max(1, last12.length);
      avg12TpSpread = last12.reduce((sum, item) => sum + item.tpSpread, 0) / Math.max(1, last12.length);
      
      const prevYearData = chartData.slice(0, -12);
      const last12Prev = prevYearData.slice(-12);
      const avgSpreadPrev = last12Prev.length > 0 
        ? last12Prev.reduce((sum, item) => sum + item.spread, 0) / last12Prev.length 
        : avg12Spread;
      const avgTpSpreadPrev = last12Prev.length > 0
        ? last12Prev.reduce((sum, item) => sum + item.tpSpread, 0) / last12Prev.length
        : avg12TpSpread;
      
      spreadChg12 = avg12Spread - avgSpreadPrev;
      tpSpreadChg12 = avg12TpSpread - avgTpSpreadPrev;
      
      if (Math.abs(avg12Spread) < 0.15) {
        trend = 'Пълна конвергенция';
      } else {
        const diff = Math.abs(avg12Spread) - Math.abs(avgSpreadPrev);
        if (diff < -0.05) {
          trend = 'Конвергенция';
        } else if (diff > 0.05) {
          trend = 'Раздалечаване';
        } else {
          trend = 'Стабилен';
        }
      }

      if (Math.abs(avg12TpSpread) < 0.15) {
        tpTrend = 'Пълна конвергенция';
      } else {
        const diff = Math.abs(avg12TpSpread) - Math.abs(avgTpSpreadPrev);
        if (diff < -0.05) {
          tpTrend = 'Конвергенция';
        } else if (diff > 0.05) {
          tpTrend = 'Раздалечаване';
        } else {
          tpTrend = 'Стабилен';
        }
      }
    }

    // ECB Sigma-Convergence & Country Contribution calculation for the selected period
    const currentPeriodRow = filteredConvDataset[filteredConvDataset.length - 1];
    
    // Filter Eurozone countries (members only, excluding aggregate U2 and BG/non-EZ)
    const ezCountryCodes = availableCountries.filter(c => c !== 'U2' && c !== 'BG' && c !== 'България' && c !== 'Еврозона');
    const ezRates = currentPeriodRow 
      ? ezCountryCodes.map(code => currentPeriodRow[`${convergenceMaturity}_${code}`] || 0).filter(r => r > 0)
      : [];
    const ezCount = ezRates.length;
    const ezMean = ezCount > 0 
      ? ezRates.reduce((sum, r) => sum + r, 0) / ezCount 
      : (currentPeriodRow?.[`${convergenceMaturity}_U2`] || 0);
    
    const ezVariance = ezCount > 1 
      ? ezRates.reduce((sum, r) => sum + Math.pow(r - ezMean, 2), 0) / (ezCount - 1) 
      : 0;
    const ezSigma = ezCount > 1 ? Math.sqrt(ezVariance) : 0.20; // fallback to 0.20% if only one country has data
    const ezCV = ezMean > 0 ? (ezSigma / ezMean) * 100 : 0;

    // Time-series calculations of Sigma (dispersion) historically
    const sigmaHistory = filteredConvDataset.map(row => {
      const dateStr = row.date;
      const displayDate = formatMonthYearBg(dateStr).replace(' г.', '');
      
      const rates = ezCountryCodes.map(code => row[`${convergenceMaturity}_${code}`] || 0).filter(r => r > 0);
      const count = rates.length;
      const mean = count > 0 ? rates.reduce((sum, r) => sum + r, 0) / count : (row[`${convergenceMaturity}_U2`] || 0);
      const variance = count > 1 ? rates.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (count - 1) : 0;
      const sigma = count > 1 ? Math.sqrt(variance) : 0.20;
      const cv = mean > 0 ? (sigma / mean) * 100 : 0;
      
      // Track Z-score of selected country historically
      const bgRate = row[`${convergenceMaturity}_${bgCode}`] || 0;
      const bgSpread = bgRate - mean;
      const bgZ = sigma > 0 ? bgSpread / sigma : 0;

      return {
        date: dateStr,
        displayDate,
        sigma: parseFloat(sigma.toFixed(3)),
        mean: parseFloat(mean.toFixed(2)),
        cv: parseFloat(cv.toFixed(2)),
        bgZ: parseFloat(bgZ.toFixed(2))
      };
    });

    const finalSigmaHistory = convergenceTimeRange === '1y' ? sigmaHistory.slice(-12) :
                               convergenceTimeRange === '3y' ? sigmaHistory.slice(-36) :
                               convergenceTimeRange === '5y' ? sigmaHistory.slice(-60) :
                               sigmaHistory;

    // Delta Sigma: current month vs previous month
    let deltaSigma = 0;
    let pctDeltaSigma = 0;
    if (sigmaHistory.length > 1) {
      const currentSigma = sigmaHistory[sigmaHistory.length - 1].sigma;
      const prevSigma = sigmaHistory[sigmaHistory.length - 2].sigma;
      deltaSigma = currentSigma - prevSigma;
      
      if (sigmaHistory.length >= 13) {
        const sigma12Ago = sigmaHistory[sigmaHistory.length - 13].sigma;
        pctDeltaSigma = sigma12Ago > 0 ? ((currentSigma - sigma12Ago) / sigma12Ago) * 100 : 0;
      }
    }

    // Historical position of the selected comparison country (bgCode)
    let currentZ = 0;
    let z12Ago = 0;
    let zChange = 0;
    let minZ = 0;
    let maxZ = 0;
    if (sigmaHistory.length > 0) {
      const latest = sigmaHistory[sigmaHistory.length - 1];
      currentZ = latest.bgZ;
      
      if (sigmaHistory.length >= 13) {
        z12Ago = sigmaHistory[sigmaHistory.length - 13].bgZ;
        zChange = currentZ - z12Ago;
      }
      
      const allZValues = sigmaHistory.map(h => h.bgZ);
      minZ = Math.min(...allZValues);
      maxZ = Math.max(...allZValues);
    }

    const allAnalysedCountries = availableCountries.filter(c => c !== 'U2' && c !== 'Еврозона');
    const countryDataList = allAnalysedCountries.map(code => {
      const rate = currentPeriodRow?.[`${convergenceMaturity}_${code}`] || 0;
      const spread = rate - ezMean;
      const zScore = ezSigma > 0 ? spread / ezSigma : 0;
      const absZ = Math.abs(zScore);
      const sqDev = Math.pow(rate - ezMean, 2);
      return { code, rate, spread, zScore, absZ, sqDev };
    }).filter(item => item.rate > 0);

    const totalSqDev = countryDataList.reduce((sum, item) => sum + item.sqDev, 0);
    
    // Two separate ranks: Rate Rank (descending) & Proximity Rank (absZ ascending)
    const sortedByRate = [...countryDataList].sort((a, b) => b.rate - a.rate);
    const sortedByProximity = [...countryDataList].sort((a, b) => a.absZ - b.absZ);
    
    const countryAnalysisList = countryDataList.map(item => {
      const weight = totalSqDev > 0 ? (item.sqDev / totalSqDev) * 100 : 0;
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
      return { ...item, weight, classification, rateRank, proximityRank };
    });

    const maxAbsZ = countryAnalysisList.length > 0 ? Math.max(...countryAnalysisList.map(c => c.absZ)) : 0;

    return (
      <div className="space-y-6 w-full animate-fade-in">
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
                      {c === 'BG' ? 'България (BG)' : c}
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
                  <span className="text-xs text-gray-400 font-semibold">Спред по срочност:</span>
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
                Спредове по срочност
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {/* Stats Grid */}
        {viewMode === 'absolute' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Текущ лихвен спред</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-white">
                  {currentSpread > 0 ? `+${currentSpread.toFixed(2)}` : currentSpread.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Разлика спрямо лихвата в Еврозоната ({chartData[chartData.length-1]?.rateEz.toFixed(2)}%)
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Среден 12М спред</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#13b15b]">
                  {avg12Spread > 0 ? `+${avg12Spread.toFixed(2)}` : avg12Spread.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Средна стойност на спреда за последните 12 месеца
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Тенденция</span>
              <div className="flex items-baseline gap-2">
                <span className={`text-xl font-extrabold px-2 py-0.5 rounded ${
                  trend === 'Сближаване' || trend === 'Пълно сближаване' 
                    ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' 
                    : trend === 'Раздалечаване' 
                      ? 'bg-rose-950/40 text-rose-400 border border-rose-800/30' 
                      : 'bg-gray-800/40 text-gray-400 border border-gray-700/30'
                }`}>
                  {trend}
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Спрямо състоянието преди 12 месеца ({spreadChg12 > 0 ? `+${spreadChg12.toFixed(2)}` : spreadChg12.toFixed(2)} пр.п.)
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Спред по срочност (Разлика)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-white">
                  {tpDifference > 0 ? `+${tpDifference.toFixed(2)}` : tpDifference.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Спред у нас ({chartData[chartData.length-1]?.tpBg.toFixed(2)}%) спрямо Еврозоната ({chartData[chartData.length-1]?.tpEz.toFixed(2)}%)
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Среден 12М спред по срочност</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#13b15b]">
                  {avg12TpSpread > 0 ? `+${avg12TpSpread.toFixed(2)}` : avg12TpSpread.toFixed(2)} пр.п.
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Средна стойност на спреда по срочност за последните 12 месеца
              </p>
            </div>

            <div className="bg-[#0d131f] border border-[#13b15b]/20 hover:border-[#13b15b]/50 rounded-xl p-4 shadow-[0_4px_20px_-2px_rgba(19,177,91,0.05)] transition-all duration-300">
              <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Тенденция на спреда</span>
              <div className="flex items-baseline gap-2">
                <span className={`text-xl font-extrabold px-2 py-0.5 rounded ${
                  tpTrend === 'Сближаване' || tpTrend === 'Пълно сближаване' 
                    ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' 
                    : tpTrend === 'Раздалечаване' 
                      ? 'bg-rose-950/40 text-rose-400 border border-rose-800/30' 
                      : 'bg-gray-800/40 text-gray-400 border border-gray-700/30'
                }`}>
                  {tpTrend}
                </span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Спрямо състоянието преди 12 месеца ({tpSpreadChg12 > 0 ? `+${tpSpreadChg12.toFixed(2)}` : tpSpreadChg12.toFixed(2)} пр.п.)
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
          <div className="w-full space-y-6">
            {/* Chart Type Selector Tabs */}
            <div className="flex bg-[#0d131f]/60 rounded-xl p-1 border border-white/5 shadow-md gap-1 w-max">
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
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Конвергенция на лихвените нива {convergenceDatasetType === 'deposits' ? 'по депозити' : 'по кредити'}: {bgCode} vs Еврозона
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
                      <LineChart data={finalChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="displayDate" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} />
                        <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit="%" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                          labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                        <Line type="monotone" name={`${bgCode} лихва (%)`} dataKey="rateBg" stroke="#13b15b" strokeWidth={2.5} dot={false} activeDot={{ r: 6 }} />
                        <Line type="monotone" name="Еврозона (%)" dataKey="rateEz" stroke="#0859c6" strokeWidth={2} dot={false} />
                        <Line type="monotone" name="Лихвен спред (пр.п.)" dataKey="spread" stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                /* Chart 2: Maturity Spread Gap */
                <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0" style={{ color: '#ffffff' }}>
                      <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                      Динамика на спредовете по срочност {convergenceDatasetType === 'deposits' ? 'по депозити' : 'по кредити'} ({selectedMaturitySpread === '2y_vs_upTo1y' ? 'Над 2г. спрямо До 1г.' : selectedMaturitySpread === '1y_vs_upTo1y' ? 'Над 1г. спрямо До 1г.' : 'Над 2г. спрямо Над 1г.'})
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
                      <LineChart data={finalChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="displayDate" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} />
                        <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit="%" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                          labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                        <Line type="monotone" name={`${bgCode} спред (%)`} dataKey="tpBg" stroke="#00d8d6" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" name="Еврозона спред (%)" dataKey="tpEz" stroke="#8c7ae6" strokeWidth={2} dot={false} />
                        <Line type="monotone" name="Разлика в спреда (пр.п.)" dataKey="tpSpread" stroke="#f5cd79" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )
            )}

            {convergenceChartType === 'sigma' && (
              /* Sigma (Standard Deviation) line chart */
              <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0" style={{ color: '#ffffff' }}>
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
                    <LineChart data={finalSigmaHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="displayDate" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} />
                      <YAxis stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} unit=" пр.п." />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                        labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                      <Line type="monotone" name="Стандартно отклонение (σ_t, пр.п.)" dataKey="sigma" stroke="#13b15b" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                      <Line type="monotone" name="Коефициент на вариация (CV %)" dataKey="cv" stroke="#f5cd79" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {convergenceChartType === 'zscores' && (
              /* Z-scores Horizontal BarChart */
              <div className="glass-panel p-4 md:p-6 flex flex-col min-h-[380px] w-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 m-0" style={{ color: '#ffffff' }}>
                    <span className="w-1.5 h-3 bg-[var(--primary)] rounded-full"></span>
                    Стандартизирани отклонения по държави (Z-scores) към {formatMonthYearBg(selectedDate)}
                  </h3>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      layout="vertical" 
                      data={[...countryAnalysisList].sort((a, b) => b.zScore - a.zScore)} 
                      margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                      <XAxis type="number" stroke="#ffffff" tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                      <YAxis dataKey="code" type="category" stroke="#ffffff" tickFormatter={(tick) => getCountryNameBg(tick)} tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 'bold' }} />
                      <Tooltip 
                        cursor={false}
                        contentStyle={{ backgroundColor: '#0d131f', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                        labelStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                      />
                      <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                      <Bar dataKey="zScore" fill="#13b15b" radius={[0, 4, 4, 0]}>
                        {[...countryAnalysisList].sort((a, b) => b.zScore - a.zScore).map((entry, index) => {
                          const fill = entry.classification === 'green' ? '#10b981' :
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
            <div className="bg-[#0d131f]/60 border border-white/5 rounded-xl p-4 md:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-[var(--primary)] rounded-full"></span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white m-0">
                  Историческа Z-позиция на {bgCode === 'BG' ? 'България (BG)' : bgCode} спрямо разпределението
                </h4>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/5 rounded-lg p-3">
                  <span className="text-[10px] text-gray-400 block mb-1">Текущ Z-score</span>
                  <span className={`text-lg font-extrabold ${currentZ >= 2 || currentZ <= -2 ? 'text-rose-400' : Math.abs(currentZ) < 1 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {currentZ > 0 ? `+${currentZ.toFixed(2)}` : currentZ.toFixed(2)}
                  </span>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <span className="text-[10px] text-gray-400 block mb-1">Z-score преди 12М</span>
                  <span className="text-lg font-extrabold text-white">
                    {z12Ago > 0 ? `+${z12Ago.toFixed(2)}` : z12Ago.toFixed(2)}
                  </span>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <span className="text-[10px] text-gray-400 block mb-1">Годишна промяна (ΔZ)</span>
                  <span className={`text-lg font-extrabold ${zChange < 0 ? 'text-emerald-400' : zChange > 0 ? 'text-rose-400' : 'text-gray-400'}`}>
                    {zChange > 0 ? `+${zChange.toFixed(2)}` : zChange.toFixed(2)}
                  </span>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <span className="text-[10px] text-gray-400 block mb-1">Исторически диапазон (Min/Max Z)</span>
                  <span className="text-sm font-extrabold text-gray-300 block mt-1">
                    от {minZ.toFixed(2)} до {maxZ.toFixed(2)}
                  </span>
                </div>
              </div>
              <p className="text-[9px] text-gray-500 italic m-0">
                * Отрицателен Z-score обозначава лихвено ниво под средното за Еврозоната; положителен Z-score — над средното.
              </p>
            </div>
          </div>
        )}

        {/* ECB Sigma-Convergence & Country Contribution Matrix */}
        <div className="mt-8 glass-panel p-4 md:p-6 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#13b15b]/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#13b15b]/10 rounded-lg text-[#13b15b]">
                <Activity size={22} className="animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider text-white m-0" style={{ color: '#ffffff' }}>
                  Сигма-конвергенция и национални отклонения
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Изследване на пазарната интеграция чрез непретеглена междудържавна дисперсия към {formatMonthYearBg(selectedDate)}
                </p>
              </div>
            </div>
          </div>

          {/* Sigma Summary stats cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0d131f] border border-white/5 rounded-xl p-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Средна лихва на ЕЗ (Mean)</span>
              <span className="text-xl font-extrabold text-white">{ezMean.toFixed(2)}%</span>
              <p className="text-[10px] text-gray-500 mt-2">Средна стойност за Еврозоната</p>
            </div>
            <div className="bg-[#0d131f] border border-white/5 rounded-xl p-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Междудържавно ст. отклонение (Sigma)</span>
              <span className="text-xl font-extrabold text-[#13b15b]">{ezSigma.toFixed(2)} пр.п.</span>
              <p className="text-[10px] text-gray-500 mt-2">Непретеглена дисперсия</p>
            </div>
            <div className="bg-[#0d131f] border border-white/5 rounded-xl p-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Коефициент на вариация (CV)</span>
              <span className="text-xl font-extrabold text-amber-400">{ezCV.toFixed(1)}%</span>
              <p className="text-[10px] text-gray-500 mt-2">Относителна дисперсия (σ/μ)</p>
            </div>
            <div className="bg-[#0d131f] border border-white/5 rounded-xl p-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Макс. стандартизирано откл. (Max |Z|)</span>
              <span className="text-xl font-extrabold text-rose-400">{maxAbsZ.toFixed(2)}</span>
              <p className="text-[10px] text-gray-500 mt-2">Максимална аномалия в извадката</p>
            </div>
          </div>

          {/* Traffic-light bucket columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Green bucket: Close to Center */}
            <div className="bg-[#13b15b]/5 border border-[#13b15b]/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3 border-b border-[#13b15b]/10 pb-2">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Близо до центъра (|Z| &lt; 1)</span>
              </div>
              <div className="space-y-2">
                {countryAnalysisList.filter(c => c.classification === 'green').map(c => (
                  <div key={c.code} className="flex justify-between items-center bg-[#0d131f]/50 p-2 rounded-lg text-xs">
                    <span className="font-semibold text-white">{c.code === 'BG' ? 'България (BG)' : c.code}</span>
                    <span className="text-emerald-400 font-bold">{c.rate.toFixed(2)}% (Z: {c.zScore > 0 ? `+${c.zScore.toFixed(2)}` : c.zScore.toFixed(2)})</span>
                  </div>
                ))}
                {countryAnalysisList.filter(c => c.classification === 'green').length === 0 && (
                  <p className="text-[10px] text-gray-500 italic text-center py-2">Няма държави в тази група</p>
                )}
              </div>
            </div>

            {/* Yellow bucket: Moderate Deviation */}
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3 border-b border-amber-500/10 pb-2">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-full"></span>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Умерено отклонение (1 ≤ |Z| &lt; 2)</span>
              </div>
              <div className="space-y-2">
                {countryAnalysisList.filter(c => c.classification === 'yellow').map(c => (
                  <div key={c.code} className="flex justify-between items-center bg-[#0d131f]/50 p-2 rounded-lg text-xs">
                    <span className="font-semibold text-white">{c.code === 'BG' ? 'България (BG)' : c.code}</span>
                    <span className="text-amber-400 font-bold">{c.rate.toFixed(2)}% (Z: {c.zScore > 0 ? `+${c.zScore.toFixed(2)}` : c.zScore.toFixed(2)})</span>
                  </div>
                ))}
                {countryAnalysisList.filter(c => c.classification === 'yellow').length === 0 && (
                  <p className="text-[10px] text-gray-500 italic text-center py-2">Няма държави в тази група</p>
                )}
              </div>
            </div>

            {/* Red bucket: Strong Statistical Deviation */}
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3 border-b border-rose-500/10 pb-2">
                <span className="w-2.5 h-2.5 bg-rose-500 rounded-full"></span>
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">Силно отклонение (|Z| ≥ 2)</span>
              </div>
              <div className="space-y-2">
                {countryAnalysisList.filter(c => c.classification === 'red').map(c => (
                  <div key={c.code} className="flex justify-between items-center bg-[#0d131f]/50 p-2 rounded-lg text-xs">
                    <span className="font-semibold text-white">{c.code === 'BG' ? 'България (BG)' : c.code}</span>
                    <span className="text-rose-400 font-bold">{c.rate.toFixed(2)}% (Z: {c.zScore > 0 ? `+${c.zScore.toFixed(2)}` : c.zScore.toFixed(2)})</span>
                  </div>
                ))}
                {countryAnalysisList.filter(c => c.classification === 'red').length === 0 && (
                  <p className="text-[10px] text-gray-500 italic text-center py-2">Няма държави в тази група</p>
                )}
              </div>
              <p className="text-[9px] text-gray-500 italic mt-3 text-center border-t border-rose-500/10 pt-2">
                * Праг за силно статистическо отклонение — 2σ. Авторски диагностичен праг, а не официална граница на ЕЦБ.
              </p>
            </div>
          </div>

          {/* Matrix table of contributions */}
          <div className="overflow-x-auto custom-scrollbar w-full border border-white/5 rounded-xl">
            <table className="w-full text-left text-xs whitespace-nowrap bg-[#0d131f]/40">
              <thead className="bg-[#081d3f] text-white">
                <tr>
                  <th className="p-3 font-bold border-b border-white/10 text-center w-16">Ранг (Лихва)</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center w-16">Ранг (|Z|)</th>
                  <th className="p-3 font-bold border-b border-white/10">Държава</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center">Национална лихва (%)</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center">Спред (Dᵢ,ₜ, пр.п.)</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center">Z-score</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center">|Z|</th>
                  <th className="p-3 font-bold border-b border-white/10 text-center">Принос към дисперсията (Cᵢ,ₜ %)</th>
                </tr>
              </thead>
              <tbody>
                {[...countryAnalysisList].sort((a, b) => a.proximityRank - b.proximityRank).map((item, idx) => {
                  const isEven = idx % 2 === 0;
                  const rowBg = isEven ? 'bg-[#0d131f]/20' : 'bg-transparent';
                  
                  // Color classes based on classification
                  const colorClass = item.classification === 'green' ? 'text-emerald-400' :
                                     item.classification === 'yellow' ? 'text-amber-400' : 'text-rose-400';
                                     
                  const barBgClass = item.classification === 'green' ? 'bg-emerald-500' :
                                    item.classification === 'yellow' ? 'bg-amber-500' : 'bg-rose-500';

                  return (
                    <tr key={item.code} className={`border-b border-white/5 hover:bg-white/5 ${rowBg} transition-colors`}>
                      <td className="p-3 text-center text-gray-400 font-bold border-r border-white/5">{item.rateRank}</td>
                      <td className="p-3 text-center text-gray-400 font-bold border-r border-white/5">{item.proximityRank}</td>
                      <td className="p-3 font-semibold text-white flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          item.classification === 'green' ? 'bg-emerald-500' :
                          item.classification === 'yellow' ? 'bg-amber-500' : 'bg-rose-500'
                        }`}></span>
                        {item.code === 'BG' ? 'България (BG)' : item.code}
                      </td>
                      <td className="p-3 text-center text-white">{item.rate.toFixed(2)}%</td>
                      <td className={`p-3 text-center font-bold ${colorClass}`}>
                        {item.spread > 0 ? `+${item.spread.toFixed(2)}` : item.spread.toFixed(2)}
                      </td>
                      <td className={`p-3 text-center font-semibold ${colorClass}`}>{item.zScore.toFixed(2)}</td>
                      <td className={`p-3 text-center font-semibold ${colorClass}`}>{item.absZ.toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className={`font-extrabold min-w-[50px] ${colorClass}`}>{item.weight.toFixed(1)}%</span>
                          <div className="w-24 bg-white/5 rounded-full h-1.5 overflow-hidden">
                            <div className={`${barBgClass} h-full`} style={{ width: `${item.weight}%` }}></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-white/5 rounded-xl border border-white/5">
            <p className="text-[10px] text-gray-400 leading-relaxed m-0">
              ℹ️ <strong>Методология:</strong> Междудържавното стандартно отклонение измерва общото разсейване на националните лихви около средното за анализираните държави. Намаляването му показва сближаване на лихвените условия, а увеличаването — нарастваща хетерогенност. Ранжирането на държавите по стандартизирано отклонение е авторско аналитично разширение.
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10 min-h-[600px] flex flex-col w-full">
      {renderTopControls()}
      
      <div className="flex-1 flex flex-col w-full">
        {activeSubTab === 'convergence' ? renderConvergenceMonitor() :
         activeSubTab === 'deposits' || activeSubTab === 'mortgages' ? renderDataGrid() : (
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
