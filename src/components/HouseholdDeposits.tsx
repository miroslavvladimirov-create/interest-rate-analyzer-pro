import { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Calendar, AlertCircle, ChevronDown, ChevronUp, TrendingUp, TrendingDown
} from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import { COUNTRIES_LIST } from './MortgageRates';
import CountrySelectPopover, { type CountryItem } from './ui/CountrySelectPopover';
import MonthTimelineStepper from './ui/MonthTimelineStepper';
import TwoTierSegmentedControl, { type SegmentOption } from './ui/TwoTierSegmentedControl';
import FilterRail from './ui/FilterRail';
import ModernKpiCard from './ui/ModernKpiCard';
import ModernBenchmarkBarChart from './ui/ModernBenchmarkBarChart';

// Realistic Deposit interest rates and volumes history (ECB / BNB statistics)
const mockDepositHistory = [
  {
    date: '2024-01-15',
    composite_U2: 2.05, composite_BG: 0.95, composite_DE: 2.10, composite_FR: 2.20,
    upTo1y_U2: 2.75, upTo1y_BG: 0.88, upTo1y_DE: 2.85, upTo1y_FR: 3.05,
    over1y_U2: 2.60, over1y_BG: 1.05, over1y_DE: 2.50, over1y_FR: 2.65,
    over2y_U2: 2.45, over2y_BG: 1.15, over2y_DE: 2.30, over2y_FR: 2.55,
    volume_total: 62450, volume_upTo1y: 41200, volume_over1y: 12400, volume_over2y: 8850
  },
  {
    date: '2024-03-15',
    composite_U2: 2.08, composite_BG: 0.98, composite_DE: 2.12, composite_FR: 2.22,
    upTo1y_U2: 2.78, upTo1y_BG: 0.92, upTo1y_DE: 2.88, upTo1y_FR: 3.08,
    over1y_U2: 2.62, over1y_BG: 1.10, over1y_DE: 2.52, over1y_FR: 2.68,
    over2y_U2: 2.48, over2y_BG: 1.20, over2y_DE: 2.32, over2y_FR: 2.58,
    volume_total: 63100, volume_upTo1y: 41800, volume_over1y: 12500, volume_over2y: 8800
  },
  {
    date: '2024-06-15',
    composite_U2: 2.12, composite_BG: 1.05, composite_DE: 2.15, composite_FR: 2.25,
    upTo1y_U2: 2.82, upTo1y_BG: 1.02, upTo1y_DE: 2.92, upTo1y_FR: 3.12,
    over1y_U2: 2.65, over1y_BG: 1.15, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.25, over2y_DE: 2.35, over2y_FR: 2.60,
    volume_total: 64200, volume_upTo1y: 42600, volume_over1y: 12700, volume_over2y: 8900
  },
  {
    date: '2024-09-15',
    composite_U2: 2.15, composite_BG: 1.12, composite_DE: 2.18, composite_FR: 2.28,
    upTo1y_U2: 2.85, upTo1y_BG: 1.08, upTo1y_DE: 2.95, upTo1y_FR: 3.15,
    over1y_U2: 2.68, over1y_BG: 1.22, over1y_DE: 2.58, over1y_FR: 2.72,
    over2y_U2: 2.52, over2y_BG: 1.30, over2y_DE: 2.38, over2y_FR: 2.62,
    volume_total: 65150, volume_upTo1y: 43300, volume_over1y: 12900, volume_over2y: 8950
  },
  {
    date: '2024-12-15',
    composite_U2: 2.18, composite_BG: 1.18, composite_DE: 2.20, composite_FR: 2.30,
    upTo1y_U2: 2.88, upTo1y_BG: 1.14, upTo1y_DE: 2.98, upTo1y_FR: 3.18,
    over1y_U2: 2.70, over1y_BG: 1.28, over1y_DE: 2.60, over1y_FR: 2.75,
    over2y_U2: 2.55, over2y_BG: 1.35, over2y_DE: 2.40, over2y_FR: 2.65,
    volume_total: 66400, volume_upTo1y: 44200, volume_over1y: 13100, volume_over2y: 9100
  },
  {
    date: '2025-02-15',
    composite_U2: 2.16, composite_BG: 1.22, composite_DE: 2.15, composite_FR: 2.28,
    upTo1y_U2: 2.86, upTo1y_BG: 1.18, upTo1y_DE: 2.94, upTo1y_FR: 3.14,
    over1y_U2: 2.68, over1y_BG: 1.32, over1y_DE: 2.58, over1y_FR: 2.72,
    over2y_U2: 2.52, over2y_BG: 1.40, over2y_DE: 2.38, over2y_FR: 2.62,
    volume_total: 66900, volume_upTo1y: 44600, volume_over1y: 13150, volume_over2y: 9150
  },
  {
    date: '2025-04-15',
    composite_U2: 2.12, composite_BG: 1.25, composite_DE: 2.10, composite_FR: 2.24,
    upTo1y_U2: 2.82, upTo1y_BG: 1.20, upTo1y_DE: 2.90, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.35, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.45, over2y_DE: 2.35, over2y_FR: 2.60,
    volume_total: 67600, volume_upTo1y: 45100, volume_over1y: 13300, volume_over2y: 9200
  },
  {
    date: '2025-06-15',
    composite_U2: 2.10, composite_BG: 1.28, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.80, upTo1y_BG: 1.22, upTo1y_DE: 2.90, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.38, over1y_DE: 2.55, over1y_FR: 2.70,
    over2y_U2: 2.50, over2y_BG: 1.50, over2y_DE: 2.35, over2y_FR: 2.60,
    volume_total: 68400, volume_upTo1y: 45700, volume_over1y: 13450, volume_over2y: 9250
  },
  {
    date: '2025-09-15',
    composite_U2: 2.25, composite_BG: 1.32, composite_DE: 2.15, composite_FR: 2.35,
    upTo1y_U2: 2.95, upTo1y_BG: 1.26, upTo1y_DE: 3.05, upTo1y_FR: 3.20,
    over1y_U2: 2.75, over1y_BG: 1.42, over1y_DE: 2.65, over1y_FR: 2.85,
    over2y_U2: 2.60, over2y_BG: 1.52, over2y_DE: 2.45, over2y_FR: 2.70,
    volume_total: 69500, volume_upTo1y: 46400, volume_over1y: 13700, volume_over2y: 9400
  },
  {
    date: '2025-12-15',
    composite_U2: 2.30, composite_BG: 1.35, composite_DE: 2.20, composite_FR: 2.40,
    upTo1y_U2: 3.00, upTo1y_BG: 1.28, upTo1y_DE: 3.10, upTo1y_FR: 3.25,
    over1y_U2: 2.80, over1y_BG: 1.46, over1y_DE: 2.70, over1y_FR: 2.90,
    over2y_U2: 2.65, over2y_BG: 1.55, over2y_DE: 2.50, over2y_FR: 2.75,
    volume_total: 70800, volume_upTo1y: 47300, volume_over1y: 13950, volume_over2y: 9550
  },
  {
    date: '2026-06-17',
    composite_U2: 2.15, composite_BG: 1.40, composite_DE: 2.05, composite_FR: 2.25,
    upTo1y_U2: 2.85, upTo1y_BG: 1.32, upTo1y_DE: 2.85, upTo1y_FR: 3.10,
    over1y_U2: 2.65, over1y_BG: 1.50, over1y_DE: 2.55, over1y_FR: 2.75,
    over2y_U2: 2.50, over2y_BG: 1.60, over2y_DE: 2.35, over2y_FR: 2.60,
    volume_total: 72400, volume_upTo1y: 48400, volume_over1y: 14200, volume_over2y: 9800
  }
];

type DepositMaturityKey = 'upTo1y' | 'over1y' | 'over2y';



export default function HouseholdDeposits({ 
  ratesData, 
  setRatesData, 
  onAskAi 
}: { 
  ratesData: any[], 
  setRatesData?: React.Dispatch<React.SetStateAction<any[]>>, 
  onAskAi?: (query: string) => void 
}) {
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);
  const [, setLoading] = useState<boolean>(false);

  // Unified Sub-Tabs: Rates vs Volumes
  const [activeSubTab, setActiveSubTab] = useState<'rates' | 'volumes'>('rates');

  // Unified Chart View: Trend vs EU Comparison
  const [chartViewMode, setChartViewMode] = useState<'trend' | 'eu_comparison'>('trend');

  // Maturity selector for rates
  const [selectedMaturity, setSelectedMaturity] = useState<DepositMaturityKey>('upTo1y');

  // Filters for Country and Date
  const [selectedCountry, setSelectedCountry] = useState<string>('BG');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Table collapse state (collapsed by default)
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);

  // Volume metric selection
  const [selectedVolumeMetric, setSelectedVolumeMetric] = useState<string>('volume_total');

  const [selectedCategory, setSelectedCategory] = useState<string>('term');

  // Filter states for LineChart
  const [showComposite, setShowComposite] = useState<boolean>(true);
  const [showUpTo1y, setShowUpTo1y] = useState<boolean>(true);
  const [showOver1y, setShowOver1y] = useState<boolean>(true);
  const [showOver2y, setShowOver2y] = useState<boolean>(true);
  const [showOvernight, setShowOvernight] = useState<boolean>(true);
  const [showSavings, setShowSavings] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '3y', '1y'

  const handleRateMetricChange = (metric: string) => {
    if (activeSubTab === 'rates') {
      if (metric === 'upTo1y' || metric === 'over1y' || metric === 'over2y') {
        setSelectedMaturity(metric as DepositMaturityKey);
        if (metric === 'upTo1y') setShowUpTo1y(true);
        if (metric === 'over1y') setShowOver1y(true);
        if (metric === 'over2y') setShowOver2y(true);
      } else if (metric === 'composite') {
        setShowComposite(true);
      } else if (metric === 'overnight') {
        setShowOvernight(true);
      } else if (metric === 'savings') {
        setShowSavings(true);
      } else if (metric === 'all') {
        setShowComposite(true);
        setShowUpTo1y(true);
        setShowOver1y(true);
        setShowOver2y(true);
      }
    } else {
      setSelectedVolumeMetric(metric);
    }
  };

  const activeRateFieldBase = useMemo(() => {
    if (selectedCategory === 'overnight') return 'overnight';
    if (selectedCategory === 'savings') return 'savings';
    if (selectedCategory === 'composite') return 'composite';
    return selectedMaturity;
  }, [selectedCategory, selectedMaturity]);

  const ratesDisplayData = ratesData && ratesData.length > 0 ? ratesData : mockDepositHistory;
  const volumeDisplayData = ratesData && ratesData.length > 0 ? ratesData : [];
  const displayData = activeSubTab === 'rates' ? ratesDisplayData : volumeDisplayData;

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
        console.error("Error parsing local deposit rates data:", e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  // Selected Country display name
  const selectedCountryName = useMemo(() => {
    return COUNTRIES_LIST.find(c => c.code === selectedCountry)?.name || selectedCountry;
  }, [selectedCountry]);

  // Helper to extract country rate safely (strictly per-country key, zero substitution)
  const getValueForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  // Helper for volumes (strictly per-country key, zero estimation or cross-country fallback)
  const getVolumeForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      if (Number.isFinite(val)) return val;
    }
    return null;
  };

  // Check if a row has any valid data for the specified country
  const rowHasCountryData = (row: any, country: string) => {
    if (!row) return false;
    const comp = getValueForCountry(row, 'composite', country);
    const u1 = getValueForCountry(row, 'upTo1y', country);
    const o1 = getValueForCountry(row, 'over1y', country);
    const o2 = getValueForCountry(row, 'over2y', country);
    const ovn = getValueForCountry(row, 'overnight', country);
    const sav = getValueForCountry(row, 'savings', country);
    const volTotal = getVolumeForCountry(row, 'volume_total', country);
    const volTerm = getVolumeForCountry(row, 'volume_term_total', country);
    const volOvn = getVolumeForCountry(row, 'volume_overnight', country);
    const volSav = getVolumeForCountry(row, 'volume_savings', country);
    const volU1 = getVolumeForCountry(row, 'volume_upTo1y', country);

    if (activeSubTab === 'rates') {
      return (typeof comp === 'number' && !isNaN(comp) && comp > 0) ||
             (typeof u1 === 'number' && !isNaN(u1) && u1 > 0) ||
             (typeof o1 === 'number' && !isNaN(o1) && o1 > 0) ||
             (typeof o2 === 'number' && !isNaN(o2) && o2 > 0) ||
             (typeof ovn === 'number' && !isNaN(ovn) && ovn > 0) ||
             (typeof sav === 'number' && !isNaN(sav) && sav > 0);
    } else {
      return (typeof volTotal === 'number' && !isNaN(volTotal) && volTotal > 0) ||
             (typeof volTerm === 'number' && !isNaN(volTerm) && volTerm > 0) ||
             (typeof volOvn === 'number' && !isNaN(volOvn) && volOvn > 0) ||
             (typeof volSav === 'number' && !isNaN(volSav) && volSav > 0) ||
             (typeof volU1 === 'number' && !isNaN(volU1) && volU1 > 0);
    }
  };

  // Dynamic series trimmed to start from the first date when actual data exists for the selected country
  const countryData = useMemo(() => {
    if (!displayData || displayData.length === 0) return [];

    // Sort chronologically
    const sorted = [...displayData].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Find the first index where the selected country has actual data
    const firstValidIdx = sorted.findIndex(r => rowHasCountryData(r, selectedCountry));

    // If found, slice from firstValidIdx so the chart dynamically scales from when data actually exists!
    if (firstValidIdx !== -1) {
      return sorted.slice(firstValidIdx);
    }

    return sorted;
  }, [displayData, selectedCountry, activeSubTab]);

  // Available unique dates for the selected country, newest first
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(countryData.map((d: any) => d.date))).filter(Boolean) as string[];
    return dates.sort((a, b) => b.localeCompare(a));
  }, [countryData]);

  // Selected date or default to latest
  const activeDate = selectedDate && availableDates.includes(selectedDate)
    ? selectedDate
    : (availableDates[0] || '');

  // Active record for KPIs
  const activeRow = useMemo(() => {
    if (!activeDate) return countryData[countryData.length - 1] || null;
    return countryData.find((d: any) => d.date === activeDate) || countryData[countryData.length - 1] || null;
  }, [countryData, activeDate]);

  // Previous row for MoM calculations
  const prevRow = useMemo(() => {
    if (!activeRow) return null;
    const idx = countryData.findIndex((d: any) => d.date === activeRow.date);
    return idx > 0 ? countryData[idx - 1] : null;
  }, [countryData, activeRow]);

  // Exact calendar year-ago row (no fallback to unrelated older records)
  const prevYearRow = useMemo(() => {
    if (!activeRow || !activeRow.date) return null;
    const parts = String(activeRow.date).split('-');
    if (parts.length < 2) return null;
    const targetYm = `${Number(parts[0]) - 1}-${parts[1]}`;
    return countryData.find((d: any) => typeof d?.date === 'string' && d.date.slice(0, 7) === targetYm) || null;
  }, [countryData, activeRow]);

  // KPI Calculations (Rates)
  const currentComposite = useMemo(() => {
    return getValueForCountry(activeRow, 'composite', selectedCountry);
  }, [activeRow, selectedCountry]);

  const prevComposite = useMemo(() => {
    return getValueForCountry(prevRow, 'composite', selectedCountry);
  }, [prevRow, selectedCountry]);

  const currentUpTo1y = useMemo(() => {
    return getValueForCountry(activeRow, 'upTo1y', selectedCountry);
  }, [activeRow, selectedCountry]);

  const prevUpTo1y = useMemo(() => {
    return getValueForCountry(prevRow, 'upTo1y', selectedCountry);
  }, [prevRow, selectedCountry]);

  const currentActiveRate = useMemo(() => {
    return getValueForCountry(activeRow, activeRateFieldBase, selectedCountry);
  }, [activeRow, activeRateFieldBase, selectedCountry]);

  const prevActiveRate = useMemo(() => {
    return getValueForCountry(prevRow, activeRateFieldBase, selectedCountry);
  }, [prevRow, activeRateFieldBase, selectedCountry]);

  // Euro Area reference rate for spread calculation
  const currentU2Rate = useMemo(() => {
    return getValueForCountry(activeRow, activeRateFieldBase, 'U2');
  }, [activeRow, activeRateFieldBase]);

  const spreadVsEuroArea = (currentActiveRate !== null && currentU2Rate !== null)
    ? currentActiveRate - currentU2Rate
    : null;
  const spreadVsEuroAreaBps = spreadVsEuroArea !== null ? Math.round(spreadVsEuroArea * 100) : null;

  // KPI Calculations (Volumes — strictly from real BSI stock series, never mockDepositHistory)
  const currentVolumeTotal = useMemo(() => {
    return getVolumeForCountry(activeRow, selectedVolumeMetric, selectedCountry);
  }, [activeRow, selectedVolumeMetric, selectedCountry]);

  const prevVolumeTotal = useMemo(() => {
    return getVolumeForCountry(prevRow, selectedVolumeMetric, selectedCountry);
  }, [prevRow, selectedVolumeMetric, selectedCountry]);

  const prevYearVolumeTotal = useMemo(() => {
    return getVolumeForCountry(prevYearRow, selectedVolumeMetric, selectedCountry);
  }, [prevYearRow, selectedVolumeMetric, selectedCountry]);

  const volumeMoM = (currentVolumeTotal !== null && prevVolumeTotal !== null && prevVolumeTotal > 0)
    ? ((currentVolumeTotal - prevVolumeTotal) / prevVolumeTotal) * 100
    : null;
  const volumeYoY = (currentVolumeTotal !== null && prevYearVolumeTotal !== null && prevYearVolumeTotal > 0)
    ? ((currentVolumeTotal - prevYearVolumeTotal) / prevYearVolumeTotal) * 100
    : null;

  const currentBaseStock = useMemo(() => {
    return getVolumeForCountry(activeRow, 'volume_total', selectedCountry);
  }, [activeRow, selectedCountry]);

  const currentTermStockTotal = useMemo(() => {
    return getVolumeForCountry(activeRow, 'volume_term_total', selectedCountry);
  }, [activeRow, selectedCountry]);

  const termShare = (currentBaseStock !== null && currentBaseStock > 0 && currentTermStockTotal !== null)
    ? (currentTermStockTotal / currentBaseStock) * 100
    : null;

  // Filter data based on selected timeframe with dynamic country scaling
  const getFilteredData = () => {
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
    return countryData.filter(item => item.date >= cutoffDateStr);
  };

  const filteredData = getFilteredData();

  // Helper to format date string to Bulgarian format (DD.MM.YYYY)
  const formatDateBg = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}`;
    return dateStr;
  };

  const getMaturityLabel = (mat: DepositMaturityKey) => {
    switch (mat) {
      case 'upTo1y': return 'до 1 година';
      case 'over1y': return '1 - 2 години';
      case 'over2y': return 'над 2 години';
      default: return 'до 1 година';
    }
  };

  // LineChart Data (Time-Series)
  const chartData = useMemo(() => {
    return filteredData.map(row => {
      const composite = getValueForCountry(row, 'composite', selectedCountry);
      const upTo1y = getValueForCountry(row, 'upTo1y', selectedCountry);
      const over1y = getValueForCountry(row, 'over1y', selectedCountry);
      const over2y = getValueForCountry(row, 'over2y', selectedCountry);
      const overnight = getValueForCountry(row, 'overnight', selectedCountry);
      const savings = getValueForCountry(row, 'savings', selectedCountry);
      const volume = getVolumeForCountry(row, selectedVolumeMetric, selectedCountry);

      return {
        ...row,
        chartComposite: composite,
        chartUpTo1y: upTo1y,
        chartOver1y: over1y,
        chartOver2y: over2y,
        chartOvernight: overnight,
        chartSavings: savings,
        chartVolume: volume
      };
    });
  }, [filteredData, selectedCountry, selectedVolumeMetric]);

  // Cross-sectional Eurozone Benchmark Data (no cross-country / offset fabrication)
  const euCrossSectionData = useMemo(() => {
    if (!activeRow) return [];

    const list = COUNTRIES_LIST.map(c => {
      let val: number | null = null;
      if (activeSubTab === 'rates') {
        val = getValueForCountry(activeRow, activeRateFieldBase, c.code);
      } else {
        val = getVolumeForCountry(activeRow, selectedVolumeMetric, c.code);
      }

      return {
        code: c.code,
        name: c.name,
        value: val
      };
    });

    const withValues = list.filter(item => item.value !== null && !isNaN(item.value));
    const withoutValues = list.filter(item => item.value === null || isNaN(item.value));
    withValues.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
    return [...withValues, ...withoutValues];
  }, [activeRow, activeSubTab, activeRateFieldBase, selectedVolumeMetric]);


  const [comparedCountry, setComparedCountry] = useState<string | null>(null);

  const tier1Options: SegmentOption[] = useMemo(() => [
    { id: 'term', label: 'Срочни' },
    { id: 'overnight', label: 'Овърнайт' },
    { id: 'savings', label: 'Спестовни' },
    { id: 'composite', label: 'Общо' }
  ], []);

  const tier2Options: SegmentOption[] = useMemo(() => [
    { id: 'upTo1y', label: 'до 1 г.' },
    { id: 'over1y', label: '1 - 2 г.' },
    { id: 'over2y', label: 'над 2 г.' }
  ], []);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (activeSubTab === 'volumes') {
      const volMetric =
        catId === 'term'
          ? 'volume_term_total'
          : catId === 'overnight'
            ? 'volume_overnight'
            : catId === 'savings'
              ? 'volume_savings'
              : 'volume_total';
      setSelectedVolumeMetric(volMetric);
      return;
    }
    if (catId === 'term') {
      handleRateMetricChange(selectedMaturity);
    } else if (catId === 'composite') {
      handleRateMetricChange('composite');
    } else if (catId === 'overnight') {
      handleRateMetricChange('overnight');
    } else if (catId === 'savings') {
      handleRateMetricChange('savings');
    }
  };

  const handleMaturityChange = (mat: DepositMaturityKey) => {
    setSelectedMaturity(mat);
  };

  const countriesWithCurrentValues: CountryItem[] = useMemo(() => {
    return COUNTRIES_LIST.map(c => {
      let val: number | null = null;
      if (activeSubTab === 'rates') {
        val = getValueForCountry(activeRow, activeRateFieldBase, c.code);
      } else {
        val = getVolumeForCountry(activeRow, selectedVolumeMetric, c.code);
      }
      return {
        code: c.code,
        name: c.name,
        value: val,
        formattedValue: val !== null ? (activeSubTab === 'rates' ? `${val.toFixed(2)}%` : `${val.toFixed(0)} млн. €`) : '—'
      };
    });
  }, [activeRow, activeRateFieldBase, activeSubTab, selectedVolumeMetric]);

  const rankedEuEntries = useMemo(() => {
    return euCrossSectionData.filter(item => item.code !== 'U2' && item.value !== null && !isNaN(item.value));
  }, [euCrossSectionData]);

  const euRank = useMemo<number | null>(() => {
    if (selectedCountry === 'U2' || rankedEuEntries.length === 0) return null;
    const index = rankedEuEntries.findIndex(item => item.code === selectedCountry);
    return index >= 0 ? index + 1 : null;
  }, [rankedEuEntries, selectedCountry]);

  const diffComposite = (currentComposite !== null && prevComposite !== null)
    ? currentComposite - prevComposite
    : null;

  const dynamicBreadcrumbText = useMemo(() => {
    const cName = selectedCountryName;
    const parts = activeDate.split('-');
    let dateFormatted = activeDate;
    if (parts.length >= 2) {
      const months = ['Яну', 'Фев', 'Мар', 'Апр', 'Май', 'Юни', 'Юли', 'Авг', 'Сеп', 'Окт', 'Ное', 'Дек'];
      const mIdx = parseInt(parts[1], 10) - 1;
      dateFormatted = `${months[mIdx] || ''} ${parts[0]}`;
    }
    const matLabel = selectedCategory === 'composite'
      ? 'Срочни депозити — общо'
      : selectedCategory === 'overnight'
        ? 'Овърнайт'
        : selectedCategory === 'savings'
          ? 'Спестовни'
          : `Срочни ${getMaturityLabel(selectedMaturity)}`;
    return `${cName} · ${dateFormatted} · ${matLabel}`;
  }, [selectedCountryName, activeDate, selectedCategory, selectedMaturity]);

  const handleResetFilters = () => {
    setSelectedCountry('BG');
    setComparedCountry(null);
    setSelectedCategory('term');
    setSelectedMaturity('upTo1y');
    if (availableDates.length > 0) {
      setSelectedDate(availableDates[availableDates.length - 1]);
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'deposits');
    url.searchParams.set('country', selectedCountry);
    if (comparedCountry) url.searchParams.set('compare', comparedCountry);
    url.searchParams.set('date', activeDate);
    url.searchParams.set('maturity', selectedMaturity);
    navigator.clipboard.writeText(url.toString());
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* 1. Modern Section Title Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-6 bg-[var(--accent-green)] rounded-full shadow-[0_0_10px_rgba(34,197,94,0.4)]"></div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-wide uppercase">
              ЛИХВЕНИ ПРОЦЕНТИ И ОБЕМИ ПО ДЕПОЗИТИ
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-1 pl-4">
            Официални статистически данни за депозити на домакинствата в България и ЕС (ЕЦБ / БНБ)
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Sub-tab toggle: Rates vs Volumes */}
          <div className="flex items-center bg-[var(--bg-panel)] p-1 rounded-xl border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveSubTab('rates')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeSubTab === 'rates'
                  ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] font-bold shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              Лихвени проценти
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('volumes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeSubTab === 'volumes'
                  ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] font-bold shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              Обеми
            </button>
          </div>

          {usingMock && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/20 text-[var(--accent-amber)] rounded-full text-[10px] font-semibold">
              <AlertCircle size={12} />
              <span>Демо данни (ЕЦБ)</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Unified Filter Rail Container */}
      <FilterRail
        breadcrumbText={dynamicBreadcrumbText}
        sourceText={`БНБ/ЕЦБ към ${formatDateBg(activeDate)}`}
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
      >
        {/* Country Filter Chip + Popover */}
        <CountrySelectPopover
          countries={countriesWithCurrentValues}
          selectedCountry={selectedCountry}
          onSelectCountry={setSelectedCountry}
          comparedCountry={comparedCountry}
          onSelectComparedCountry={setComparedCountry}
          label="ФОКУСНА ДЪРЖАВА"
          unit={activeSubTab === 'rates' ? '%' : ' млн. €'}
        />

        {/* Month Stepper & Interactive Timeline */}
        <MonthTimelineStepper
          availableDates={availableDates}
          selectedDate={activeDate}
          onSelectDate={setSelectedDate}
          label="ОТЧЕТЕН МЕСЕЦ"
        />

        {/* Two-Tier Segmented Indicator Filter */}
        <TwoTierSegmentedControl
          label={activeSubTab === 'rates' ? 'ЛИХВА' : 'ОБЕМ'}
          tier1Options={tier1Options}
          tier1Selected={selectedCategory}
          onTier1Change={handleCategoryChange}
          tier2Options={selectedCategory === 'term' ? tier2Options : undefined}
          tier2Selected={selectedMaturity}
          onTier2Change={(m) => handleMaturityChange(m as DepositMaturityKey)}
        />
      </FilterRail>

      {/* 4. 4 KPI Cards Grid */}
      {activeSubTab === 'rates' ? (
        <div className="kpi-grid">
          <ModernKpiCard
            label="СРОЧНИ ДЕПОЗИТИ — ОБЩО"
            value={typeof currentComposite === 'number' ? `${currentComposite.toFixed(2)}%` : '—'}
            diff={diffComposite !== null ? `${diffComposite >= 0 ? '+' : ''}${diffComposite.toFixed(2)} п.п.` : undefined}
            diffType={diffComposite !== null ? (diffComposite >= 0 ? 'up' : 'down') : undefined}
            diffLabel="MoM"
            context="Среднопретеглена лихва по нови срочни депозити (всички матуритети)"
            theme="purple"
            infoTitle="Срочни депозити — общо"
            infoDefinition="Среднопретеглен лихвен процент по нови срочни депозити на домакинствата (всички договорени матуритети), съгласно статистиката на ЕЦБ/БНБ."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label={
              selectedCategory === 'overnight'
                ? 'ОВЪРНАЙТ ДЕПОЗИТИ'
                : selectedCategory === 'savings'
                  ? 'СПЕСТОВНИ ДЕПОЗИТИ'
                  : 'СРОЧНИ ДЕПОЗИТИ (ДО 1 Г.)'
            }
            value={
              selectedCategory === 'overnight' || selectedCategory === 'savings'
                ? (typeof currentActiveRate === 'number' ? `${currentActiveRate.toFixed(2)}%` : '—')
                : (typeof currentUpTo1y === 'number' ? `${currentUpTo1y.toFixed(2)}%` : '—')
            }
            diff={
              selectedCategory === 'overnight' || selectedCategory === 'savings'
                ? ((currentActiveRate !== null && prevActiveRate !== null) ? `${(currentActiveRate - prevActiveRate) >= 0 ? '+' : ''}${(currentActiveRate - prevActiveRate).toFixed(2)} п.п.` : undefined)
                : ((currentUpTo1y !== null && prevUpTo1y !== null) ? `${(currentUpTo1y - prevUpTo1y) >= 0 ? '+' : ''}${(currentUpTo1y - prevUpTo1y).toFixed(2)} п.п.` : undefined)
            }
            diffType={
              selectedCategory === 'overnight' || selectedCategory === 'savings'
                ? ((currentActiveRate !== null && prevActiveRate !== null) ? ((currentActiveRate - prevActiveRate) >= 0 ? 'up' : 'down') : undefined)
                : ((currentUpTo1y !== null && prevUpTo1y !== null) ? ((currentUpTo1y - prevUpTo1y) >= 0 ? 'up' : 'down') : undefined)
            }
            diffLabel="MoM"
            context="Основен договорен сегмент на пазара"
            theme="green"
            infoTitle="Избран депозитен сегмент"
            infoDefinition="Средният договорен лихвен процент по избрания депозитен сегмент."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label={`СПРЕД VS ЕВРОЗОНА (${getMaturityLabel(selectedMaturity)})`}
            value={spreadVsEuroArea !== null ? `${spreadVsEuroArea >= 0 ? '+' : ''}${spreadVsEuroArea.toFixed(2)}%` : '--%'}
            diff={spreadVsEuroAreaBps !== null ? `${spreadVsEuroAreaBps >= 0 ? '+' : ''}${spreadVsEuroAreaBps} bps` : undefined}
            diffType={spreadVsEuroArea !== null ? (spreadVsEuroArea >= 0 ? 'up' : 'down') : undefined}
            diffLabel="спрямо U2"
            context={`Референтна Еврозона (U2): ${currentU2Rate !== null ? `${currentU2Rate.toFixed(2)}%` : '—'}`}
            theme="blue"
            infoTitle="Спред на депозитната лихва спрямо Еврозоната"
            infoDefinition="Разликата между депозитната лихва в избраната държава и среднопретегления агрегат на Еврозоната (U2) за същия матуритет."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label="ЕС РАНГ / ПОЗИЦИЯ"
            value={euRank !== null ? `#${euRank} от ${rankedEuEntries.length}` : '—'}
            context={
              euRank === null
                ? 'Няма данни за класация'
                : euRank <= 5
                  ? 'Сред най-ниските лихви в ЕС'
                  : euRank >= 20
                    ? 'Сред най-високите лихви в ЕС'
                    : 'Около средното равнище в ЕС'
            }
            theme="gold"
            infoTitle="Позиция в Европейския съюз"
            infoDefinition="Подреждане на държавите в ЕС по възходяща стойност на избрания депозитен показател."
            onAskAi={onAskAi}
          />
        </div>
      ) : (
        <div className="kpi-grid">
          <ModernKpiCard
            label="ДЕПОЗИТИ КЪМ КРАЯ НА МЕСЕЦА"
            value={currentVolumeTotal !== null ? `${(currentVolumeTotal / 1000).toFixed(1)} млрд. €` : '—'}
            context={`${selectedCountryName} • ${
              euRank !== null
                ? `Позиция № ${euRank} от ${rankedEuEntries.length}`
                : `Към ${formatDateBg(activeDate)}`
            }`}
            theme="blue"
            infoTitle="Депозити към края на месеца"
            infoDefinition="Общата сума на привлечените депозити от домакинствата в банковата система към края на отчетния месец (BSI салда)."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label="ИЗМЕНЕНИЕ ЗА МЕСЕЦА"
            value={volumeMoM !== null ? `${volumeMoM >= 0 ? '+' : ''}${volumeMoM.toFixed(1)}%` : '—'}
            diff={volumeMoM !== null ? `${volumeMoM >= 0 ? '+' : ''}${volumeMoM.toFixed(1)}%` : undefined}
            diffType={volumeMoM !== null ? (volumeMoM >= 0 ? 'up' : 'down') : undefined}
            diffLabel="MoM"
            context="Спрямо предходен месец"
            theme="green"
            infoTitle="Изменение за месеца"
            infoDefinition="Процентно изменение на депозитните салда на домакинствата спрямо предходния календарен месец."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label="ГОДИШЕН РАСТЕЖ (YOY)"
            value={volumeYoY !== null ? `${volumeYoY >= 0 ? '+' : ''}${volumeYoY.toFixed(1)}%` : '—'}
            diff={volumeYoY !== null ? `${volumeYoY >= 0 ? '+' : ''}${volumeYoY.toFixed(1)}%` : undefined}
            diffType={volumeYoY !== null ? (volumeYoY >= 0 ? 'up' : 'down') : undefined}
            diffLabel="YoY"
            context="Спрямо същия месец преди 1 г."
            theme="purple"
            infoTitle="Годишен темп на нарастване"
            infoDefinition="Процентно нарастване на депозитните салда на годишна база."
            onAskAi={onAskAi}
          />
          <ModernKpiCard
            label="ДЯЛ НА СРОЧНИТЕ ДЕПОЗИТИ"
            value={termShare !== null ? `${termShare.toFixed(1)}%` : '—'}
            context={euRank !== null ? `Позиция № ${euRank} от ${rankedEuEntries.length} (без U2)` : 'Срочни спрямо общата депозитна маса'}
            theme="gold"
            infoTitle="Дял на срочните депозити"
            infoDefinition="Делът на срочните депозити (Dep Term Stock Total) спрямо общата депозитна база (Dep Base Stock)."
            onAskAi={onAskAi}
          />
        </div>
      )}

      {/* 5. Modern Benchmark Bar Chart & Historical Trend */}
      <ModernBenchmarkBarChart
        title={dynamicBreadcrumbText}
        data={euCrossSectionData.map(d => ({ code: d.code, name: d.name, value: d.value }))}
        selectedCountry={selectedCountry}
        comparedCountry={comparedCountry}
        unit={activeSubTab === 'rates' ? '%' : 'M'}
        valueDecimals={activeSubTab === 'rates' ? 2 : 0}
        sourceText={`Източник: ECB Data Portal & БНБ (${selectedCountryName})`}
        activeView={chartViewMode}
        onViewChange={setChartViewMode}
        trendContent={
          <>
            {/* Floating controls on top of linechart */}
            <div className="absolute top-0 left-12 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
              {activeSubTab === 'rates' ? (
                <div className="flex items-center gap-3 bg-[var(--bg-panel)]/90 backdrop-blur px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] pointer-events-auto">
                  <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--accent-purple)] transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showComposite} 
                      onChange={(e) => setShowComposite(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--accent-purple)] focus:ring-[var(--accent-purple)] cursor-pointer"
                    />
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-[var(--accent-purple)] inline-block"></span>
                      Срочни — общо
                    </span>
                  </label>

                  <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--accent-green)] transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showUpTo1y} 
                      onChange={(e) => setShowUpTo1y(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--accent-green)] focus:ring-[var(--accent-green)] cursor-pointer"
                    />
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-[var(--accent-green)] inline-block"></span>
                      до 1 г.
                    </span>
                  </label>

                  <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--accent-amber)] transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showOver1y} 
                      onChange={(e) => setShowOver1y(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--accent-amber)] focus:ring-[var(--accent-amber)] cursor-pointer"
                    />
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-[var(--accent-amber)] inline-block"></span>
                      1 - 2 г.
                    </span>
                  </label>

                  <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--accent-blue)] transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showOver2y} 
                      onChange={(e) => setShowOver2y(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--accent-blue)] focus:ring-[var(--accent-blue)] cursor-pointer"
                    />
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-[var(--accent-blue)] inline-block"></span>
                      над 2 г.
                    </span>
                  </label>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-[var(--bg-panel)]/90 backdrop-blur px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] pointer-events-auto">
                  <span className="text-[10px] font-bold text-[var(--accent-blue)] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-[var(--accent-blue)] inline-block"></span>
                    Обем депозити (млн. €)
                  </span>
                </div>
              )}

              {/* Timeframe buttons */}
              <div className="flex items-center gap-2 pointer-events-auto">
                <TimeframeButton active={timeframe === '1y'} label="1 г." onClick={() => setTimeframe('1y')} />
                <TimeframeButton active={timeframe === '3y'} label="3 г." onClick={() => setTimeframe('3y')} />
                <TimeframeButton active={timeframe === 'all'} label="Макс" onClick={() => setTimeframe('all')} />
              </div>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 35, right: 10, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 500 }} 
                  tickFormatter={formatDateBg}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                  minTickGap={50}
                />
                <YAxis 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 500 }}
                  tickFormatter={(val) => activeSubTab === 'rates' ? `${val.toFixed(2)}%` : `${(val / 1000).toFixed(0)}B €`}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                />
                <Tooltip content={<CustomChartTooltip selectedCountryName={selectedCountryName} isVolume={activeSubTab === 'volumes'} />} />
                
                {activeSubTab === 'rates' ? (
                  <>
                    {showComposite && (
                      <Line 
                        type="monotone" 
                        dataKey="chartComposite" 
                        name="Срочни — общо" 
                        stroke="#a78bfa" 
                        strokeWidth={2.5} 
                        dot={false}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                    {selectedCategory === 'overnight' && showOvernight && (
                      <Line 
                        type="monotone" 
                        dataKey="chartOvernight" 
                        name="Овърнайт" 
                        stroke="#22c55e" 
                        strokeWidth={2.5} 
                        dot={false}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                    {selectedCategory === 'savings' && showSavings && (
                      <Line 
                        type="monotone" 
                        dataKey="chartSavings" 
                        name="Спестовни" 
                        stroke="#22c55e" 
                        strokeWidth={2.5} 
                        dot={false}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                    {(selectedCategory === 'term' || selectedCategory === 'composite') && showUpTo1y && (
                      <Line 
                        type="monotone" 
                        dataKey="chartUpTo1y" 
                        name="Срочни до 1 г." 
                        stroke="#22c55e" 
                        strokeWidth={2.5} 
                        dot={false}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                    {(selectedCategory === 'term' || selectedCategory === 'composite') && showOver1y && (
                      <Line 
                        type="monotone" 
                        dataKey="chartOver1y" 
                        name="Срочни 1-2 г." 
                        stroke="#d9a63a" 
                        strokeWidth={2} 
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                    {(selectedCategory === 'term' || selectedCategory === 'composite') && showOver2y && (
                      <Line 
                        type="monotone" 
                        dataKey="chartOver2y" 
                        name="Срочни над 2 г." 
                        stroke="#3b9df5" 
                        strokeWidth={2} 
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    )}
                  </>
                ) : (
                  <Line 
                    type="monotone" 
                    dataKey="chartVolume" 
                    name="Депозити към края на месеца" 
                    stroke="#3b9df5" 
                    strokeWidth={3} 
                    dot={{ r: 3, fill: '#3b9df5' }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </>
        }
      />

      {/* 6. Dynamic AI Analysis Panel */}
      <AiAnalysisPanel data={displayData} type="mortgages" />

      {/* 7. Collapsible Historical Table & Register */}
      {filteredData.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Calendar size={14} />
                Исторически регистър на депозитите ({selectedCountryName})
              </h3>
              <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
                {activeSubTab === 'rates'
                  ? `Среднопретеглени стойности на срочните депозити — общо и по срочност за ${selectedCountryName}`
                  : `Салда към края на месеца по матуритети за ${selectedCountryName}`}
              </p>
            </div>

            <button
              onClick={() => setIsTableExpanded(!isTableExpanded)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-amber-400 border border-amber-500/20 transition-all duration-200 active:scale-95 cursor-pointer self-start sm:self-auto"
              title={isTableExpanded ? 'Свий таблицата' : 'Разгъни таблицата'}
            >
              <span>{isTableExpanded ? 'Свий таблицата' : `Покажи таблицата (${filteredData.length} записа)`}</span>
              {isTableExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Collapsible Content */}
          {isTableExpanded && (
            <div className="mt-4 pt-4 border-t border-[var(--border-color)] overflow-x-auto rounded-lg animate-fade-in">
              <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
                <thead className="bg-white/5 border-b border-[var(--border-color)] text-amber-400 font-semibold uppercase tracking-wider text-[9px]">
                  {activeSubTab === 'rates' ? (
                    <tr>
                      <th className="px-4 py-3 font-semibold">Период</th>
                      <th className="px-4 py-3 font-semibold text-center">Срочни — общо</th>
                      <th className="px-4 py-3 font-semibold text-center">до 1 година</th>
                      <th className="px-4 py-3 font-semibold text-center">1 - 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">над 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">Спред vs Еврозона</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="px-4 py-3 font-semibold">Период</th>
                      <th className="px-4 py-3 font-semibold text-center">Депозити (общо)</th>
                      <th className="px-4 py-3 font-semibold text-center">до 1 година</th>
                      <th className="px-4 py-3 font-semibold text-center">1 - 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">над 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">Изменение за месеца</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                  {filteredData.slice().reverse().map((row, index, arr) => {
                    const compVal = getValueForCountry(row, 'composite', selectedCountry);
                    const upTo1Val = getValueForCountry(row, 'upTo1y', selectedCountry);
                    const over1Val = getValueForCountry(row, 'over1y', selectedCountry);
                    const over2Val = getValueForCountry(row, 'over2y', selectedCountry);
                    const u2Val = getValueForCountry(row, 'upTo1y', 'U2');
                    const spreadVal = (typeof upTo1Val === 'number' && typeof u2Val === 'number') ? upTo1Val - u2Val : null;

                    const volTotal = getVolumeForCountry(row, 'volume_total', selectedCountry);
                    const volUpTo1 = getVolumeForCountry(row, 'volume_upTo1y', selectedCountry);
                    const volOver1 = getVolumeForCountry(row, 'volume_over1y', selectedCountry);
                    const volOver2 = getVolumeForCountry(row, 'volume_over2y', selectedCountry);

                    const prevR = index < arr.length - 1 ? arr[index + 1] : null;
                    const prevVol = prevR ? getVolumeForCountry(prevR, 'volume_total', selectedCountry) : null;
                    const volDiff = (volTotal !== null && prevVol !== null && prevVol > 0) ? ((volTotal - prevVol) / prevVol) * 100 : null;
                    
                    return (
                      <tr key={index} className="hover:bg-white/2 transition-colors">
                        <td className="px-4 py-3 font-bold text-[var(--text-main)] whitespace-nowrap">
                          {formatDateBg(row.date)}
                        </td>
                        {activeSubTab === 'rates' ? (
                          <>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-purple-400">
                                {typeof compVal === 'number' ? `${compVal.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-[var(--primary)]">
                                {typeof upTo1Val === 'number' ? `${upTo1Val.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-amber-400">
                                {typeof over1Val === 'number' ? `${over1Val.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-sky-400">
                                {typeof over2Val === 'number' ? `${over2Val.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`font-bold ${spreadVal !== null && spreadVal >= 0 ? 'text-[var(--primary)]' : 'text-sky-400'}`}>
                                {spreadVal !== null ? `${spreadVal >= 0 ? '+' : ''}${spreadVal.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-sky-400">
                                {volTotal !== null ? `${(volTotal / 1000).toFixed(1)} млрд. €` : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-white">
                                {volUpTo1 !== null ? `${(volUpTo1 / 1000).toFixed(1)} млрд. €` : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {volOver1 !== null ? `${(volOver1 / 1000).toFixed(1)} млрд. €` : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {volOver2 !== null ? `${(volOver2 / 1000).toFixed(1)} млрд. €` : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {volDiff !== null ? (
                                Math.abs(volDiff) < 0.05 ? (
                                  <span className="text-gray-500 font-medium">—</span>
                                ) : volDiff > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 text-[var(--primary)] font-bold">
                                    <TrendingUp size={10} /> +{volDiff.toFixed(1)}%
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                                    <TrendingDown size={10} /> {volDiff.toFixed(1)}%
                                  </span>
                                )
                              ) : (
                                <span className="text-gray-500 font-medium">—</span>
                              )}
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
        </div>
      )}

    </div>
  );
}

// Sub-component: Timeframe Select Button
function TimeframeButton({ active, label, onClick }: { active: boolean, label: string, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 border ${
        active 
          ? 'bg-amber-500 text-[#081d3f] border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.35)] scale-105' 
          : 'bg-[#0d131f]/80 text-[#94a3b8] border-white/10 hover:text-white hover:border-white/20 hover:bg-[#131e33]'
      } cursor-pointer`}
    >
      {label}
    </button>
  );
}

// Sub-component: Custom tooltip for Recharts LineChart
const CustomChartTooltip = ({ active, payload, selectedCountryName, isVolume }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const parts = data.date.split('-');
    const bgDateStr = parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : data.date;

    return (
      <div className="bg-[rgba(10,14,23,0.95)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md space-y-2">
        <div className="border-b border-white/10 pb-1.5 mb-1.5 flex items-center justify-between gap-4">
          <p className="font-bold flex items-center gap-1">
            <Calendar size={12} className="text-amber-400" />
            {bgDateStr}
          </p>
          {selectedCountryName && (
            <span className="text-[10px] font-extrabold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              {selectedCountryName}
            </span>
          )}
        </div>
        <div className="space-y-1 font-semibold">
          {payload.map((entry: any, i: number) => {
            if (typeof entry.value !== 'number') return null;
            return (
              <div key={i} className="flex items-center justify-between gap-6">
                <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.stroke }}></span>
                  {entry.name}:
                </span>
                <span style={{ color: entry.stroke }} className="font-extrabold">
                  {isVolume ? `${(entry.value / 1000).toFixed(1)} млрд. €` : `${entry.value.toFixed(2)}%`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};
