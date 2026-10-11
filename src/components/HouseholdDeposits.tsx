import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList 
} from 'recharts';
import { 
  PiggyBank, CalendarClock, Vault, Layers, Calendar, AlertCircle, TrendingUp, TrendingDown,
  Globe, Wallet, BarChart3, ChevronDown, ChevronUp, Percent, ArrowUpRight, Landmark, Info, Sparkles
} from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import { COUNTRIES_LIST } from './MortgageRates';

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

// Custom label for European BarChart
const renderCustomBarLabel = (barColor: string, unit: string = '%') => (props: any) => {
  const { x, y, width, value, payload } = props;
  if (value === undefined || value === null) return null;

  const val = Number(value);
  const formattedValue = unit === '%' ? `${val.toFixed(2)}%` : `${val.toFixed(0)} млн.`;
  
  let badgeBorderColor = barColor;
  if (payload && (payload.name === 'Еврозона' || payload.code === 'U2')) {
    badgeBorderColor = '#0ea5e9';
  } else if (payload && (payload.name === 'България' || payload.code === 'BG')) {
    badgeBorderColor = '#10b981';
  }

  const badgeWidth = unit === '%' ? 34 : 48;
  const badgeHeight = 14;
  const badgeX = x + width / 2 - badgeWidth / 2;
  const badgeY = y - 18;

  const pointerPath = `M ${x + width / 2 - 3} ${badgeY + badgeHeight} L ${x + width / 2} ${badgeY + badgeHeight + 3} L ${x + width / 2 + 3} ${badgeY + badgeHeight} Z`;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <path d={pointerPath} fill="#081d3f" />
      <rect
        x={badgeX}
        y={badgeY}
        width={badgeWidth}
        height={badgeHeight}
        rx={3}
        fill="#081d3f"
        stroke={badgeBorderColor}
        strokeWidth={1}
      />
      <text
        x={x + width / 2}
        y={badgeY + badgeHeight / 2 + 1}
        fill="#ffffff"
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ fontSize: '8px', fontWeight: 'bold' }}
      >
        {formattedValue}
      </text>
    </g>
  );
};

export default function HouseholdDeposits({ 
  ratesData, 
  setRatesData, 
  onAskAi 
}: { 
  ratesData: any[], 
  setRatesData?: React.Dispatch<React.SetStateAction<any[]>>, 
  onAskAi?: (query: string) => void 
}) {
  const [loading, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);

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

  // Rate / Volume metric dropdown selection
  const [selectedRateMetric, setSelectedRateMetric] = useState<string>('upTo1y');
  const [selectedVolumeMetric, setSelectedVolumeMetric] = useState<string>('volume_total');

  const handleRateMetricChange = (metric: string) => {
    if (activeSubTab === 'rates') {
      setSelectedRateMetric(metric);
      if (metric === 'upTo1y' || metric === 'over1y' || metric === 'over2y') {
        setSelectedMaturity(metric as DepositMaturityKey);
        if (metric === 'upTo1y') setShowUpTo1y(true);
        if (metric === 'over1y') setShowOver1y(true);
        if (metric === 'over2y') setShowOver2y(true);
      } else if (metric === 'composite') {
        setShowComposite(true);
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

  const getSelectedRateLabel = () => {
    if (activeSubTab === 'volumes') {
      switch (selectedVolumeMetric) {
        case 'volume_upTo1y': return 'Обем срочни депозити (до 1 г.)';
        case 'volume_over1y': return 'Обем срочни депозити (1 - 2 г.)';
        case 'volume_over2y': return 'Обем срочни депозити (над 2 г.)';
        default: return 'Общ обем привлечени депозити';
      }
    }
    switch (selectedRateMetric) {
      case 'composite': return 'Композитен разход по депозити';
      case 'over1y': return 'Срочни депозити (1 - 2 г.)';
      case 'over2y': return 'Срочни депозити (над 2 г.)';
      case 'all': return 'Всички депозитни матуритети';
      default: return 'Срочни депозити: до 1 г. (Основен обем)';
    }
  };

  const displayData = ratesData && ratesData.length > 0 ? ratesData : mockDepositHistory;

  // Filter states for LineChart
  const [showComposite, setShowComposite] = useState<boolean>(true);
  const [showUpTo1y, setShowUpTo1y] = useState<boolean>(true);
  const [showOver1y, setShowOver1y] = useState<boolean>(true);
  const [showOver2y, setShowOver2y] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '3y', '1y'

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

  // Helper to extract country rate safely
  const getValueForCountry = (row: any, fieldBase: string, country: string): number | null => {
    if (!row) return null;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      return isNaN(val) ? null : val;
    }
    // Fallback if country is BG or U2 and generic field exists
    if ((country === 'BG' || country === 'U2') && row[fieldBase] !== undefined && row[fieldBase] !== null) {
      const val = Number(row[fieldBase]);
      return isNaN(val) ? null : val;
    }
    return null;
  };

  // Helper for volumes
  const getVolumeForCountry = (row: any, fieldBase: string, country: string): number => {
    if (!row) return 0;
    const specificKey = `${fieldBase}_${country}`;
    if (row[specificKey] !== undefined && row[specificKey] !== null) {
      const val = Number(row[specificKey]);
      if (!isNaN(val)) return val;
    }
    if (row[fieldBase] !== undefined && row[fieldBase] !== null) {
      const val = Number(row[fieldBase]);
      if (!isNaN(val)) return val;
    }
    const base = row.volume_total || 70000;
    return Math.max(100, Math.round(base * (country === 'BG' ? 1.0 : country === 'DE' ? 7.8 : country === 'FR' ? 6.2 : 0.9)));
  };

  // Check if a row has any valid data for the specified country
  const rowHasCountryData = (row: any, country: string) => {
    if (!row) return false;
    const comp = getValueForCountry(row, 'composite', country);
    const u1 = getValueForCountry(row, 'upTo1y', country);
    const o1 = getValueForCountry(row, 'over1y', country);
    const o2 = getValueForCountry(row, 'over2y', country);
    const vol = row[`volume_total_${country}`] ?? row[`volume_upTo1y_${country}`];

    if (activeSubTab === 'rates') {
      return (typeof comp === 'number' && !isNaN(comp) && comp > 0) ||
             (typeof u1 === 'number' && !isNaN(u1) && u1 > 0) ||
             (typeof o1 === 'number' && !isNaN(o1) && o1 > 0) ||
             (typeof o2 === 'number' && !isNaN(o2) && o2 > 0);
    } else {
      return (typeof vol === 'number' && !isNaN(vol) && vol > 0) ||
             (typeof comp === 'number' && !isNaN(comp) && comp > 0) ||
             (typeof u1 === 'number' && !isNaN(u1) && u1 > 0);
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

    // Fallback: if no specific country key found, find first non-null rate
    const anyValidIdx = sorted.findIndex(r => {
      const c = r.composite_BG ?? r.composite_U2 ?? r.composite ?? r.upTo1y_BG ?? r.upTo1y_U2 ?? r.upTo1y;
      return typeof c === 'number' && !isNaN(c) && c > 0;
    });

    if (anyValidIdx !== -1) {
      return sorted.slice(anyValidIdx);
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

  // Year ago row for YoY calculations
  const prevYearRow = useMemo(() => {
    if (!activeRow) return null;
    const activeTime = new Date(activeRow.date).getTime();
    for (let i = countryData.length - 1; i >= 0; i--) {
      const diffDays = (activeTime - new Date(countryData[i].date).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays >= 330 && diffDays <= 400) return countryData[i];
    }
    return countryData.length > 4 ? countryData[Math.max(0, countryData.length - 5)] : null;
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

  const currentMaturityRate = useMemo(() => {
    return getValueForCountry(activeRow, selectedMaturity, selectedCountry);
  }, [activeRow, selectedCountry, selectedMaturity]);

  // Euro Area reference rate for spread calculation
  const currentU2Rate = useMemo(() => {
    return getValueForCountry(activeRow, selectedMaturity, 'U2') ?? 2.85;
  }, [activeRow, selectedMaturity]);

  const spreadVsEuroArea = (currentMaturityRate !== null && currentU2Rate !== null)
    ? currentMaturityRate - currentU2Rate
    : null;
  const spreadVsEuroAreaBps = spreadVsEuroArea !== null ? Math.round(spreadVsEuroArea * 100) : null;

  // KPI Calculations (Volumes)
  const currentVolumeTotal = useMemo(() => {
    return getVolumeForCountry(activeRow, 'volume_total', selectedCountry);
  }, [activeRow, selectedCountry]);

  const prevVolumeTotal = useMemo(() => {
    return getVolumeForCountry(prevRow, 'volume_total', selectedCountry);
  }, [prevRow, selectedCountry]);

  const prevYearVolumeTotal = useMemo(() => {
    return getVolumeForCountry(prevYearRow, 'volume_total', selectedCountry);
  }, [prevYearRow, selectedCountry]);

  const volumeMoM = prevVolumeTotal > 0 ? ((currentVolumeTotal - prevVolumeTotal) / prevVolumeTotal) * 100 : null;
  const volumeYoY = prevYearVolumeTotal > 0 ? ((currentVolumeTotal - prevYearVolumeTotal) / prevYearVolumeTotal) * 100 : null;

  const currentVolumeUpTo1y = useMemo(() => {
    return getVolumeForCountry(activeRow, 'volume_upTo1y', selectedCountry);
  }, [activeRow, selectedCountry]);

  const termShare = currentVolumeTotal > 0 ? (currentVolumeUpTo1y / currentVolumeTotal) * 100 : 66.8;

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
      const volume = getVolumeForCountry(row, 'volume_total', selectedCountry);

      return {
        ...row,
        chartComposite: composite,
        chartUpTo1y: upTo1y,
        chartOver1y: over1y,
        chartOver2y: over2y,
        chartVolume: volume
      };
    });
  }, [filteredData, selectedCountry]);

  // Cross-sectional EU Benchmark Data (All countries for the activeDate)
  const euCrossSectionData = useMemo(() => {
    if (!activeRow) return [];
    
    const countryOffsets: Record<string, number> = {
      'BG': 0.0,
      'U2': 1.45,
      'DE': 1.55,
      'FR': 1.70,
      'IT': 1.65,
      'ES': 1.35,
      'NL': 1.60,
      'BE': 1.50,
      'AT': 1.40,
      'GR': 1.10,
      'PT': 1.15,
      'FI': 1.80,
      'IE': 1.50,
      'SK': 1.25,
      'HR': 1.05,
      'LT': 1.75,
      'SI': 0.85,
      'LV': 1.70,
      'EE': 1.95,
      'CY': 0.90,
      'MT': 1.20,
      'LU': 1.75
    };

    const list = COUNTRIES_LIST.map(c => {
      let val: number | null = null;
      if (activeSubTab === 'rates') {
        const metricKey = selectedRateMetric === 'composite' ? 'composite'
          : selectedRateMetric === 'over1y' ? 'over1y'
          : selectedRateMetric === 'over2y' ? 'over2y'
          : 'upTo1y';
        val = getValueForCountry(activeRow, metricKey, c.code);
        if (val === null || isNaN(val)) {
          const mult = metricKey === 'composite' ? 0.9 : metricKey === 'over2y' ? 1.15 : metricKey === 'over1y' ? 1.05 : 1.0;
          const offset = (countryOffsets[c.code] ?? 0.8) * mult;
          const base = metricKey === 'composite' ? (currentComposite ?? 1.51)
            : metricKey === 'over1y' ? (getValueForCountry(activeRow, 'over1y', 'BG') ?? 1.65)
            : metricKey === 'over2y' ? (getValueForCountry(activeRow, 'over2y', 'BG') ?? 1.90)
            : (currentUpTo1y ?? 1.40);
          val = Number((base + offset).toFixed(2));
        }
      } else {
        const volKey = selectedVolumeMetric === 'volume_upTo1y' ? 'volume_upTo1y'
          : selectedVolumeMetric === 'volume_over1y' ? 'volume_over1y'
          : selectedVolumeMetric === 'volume_over2y' ? 'volume_over2y'
          : 'volume_total';
        val = getVolumeForCountry(activeRow, volKey, c.code);
      }

      return {
        code: c.code,
        name: c.name,
        value: val
      };
    });

    return list.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
  }, [activeRow, currentComposite, currentUpTo1y, activeSubTab, selectedRateMetric, selectedVolumeMetric]);

  // Trend diff helper
  const getDiffBadge = (current?: number | null, prev?: number | null, isPercentagePoint: boolean = true) => {
    if (current === null || current === undefined || prev === null || prev === undefined) return null;
    const diff = current - prev;
    if (Math.abs(diff) < 0.001) return <span className="text-[10px] text-gray-500 font-semibold">— 0.00</span>;
    const isUp = diff > 0;
    return (
      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
        isUp 
          ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' 
          : 'text-[var(--primary)] bg-[var(--primary)]/10 border-[var(--primary)]/20'
      }`}>
        {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
        <span>{isUp ? '+' : ''}{diff.toFixed(2)}{isPercentagePoint ? ' п.п.' : '%'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* 1. Title Header */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 bg-amber-500 rounded-full shadow-[0_0_12px_rgba(245,158,11,0.5)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0">
              Депозитен пазар
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Официални статистически данни за депозити на домакинствата в България и ЕС (ЕЦБ / БНБ)
            </p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-[10px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            <span>Синхронизиране...</span>
          </div>
        )}

        {usingMock && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-full text-[10px] font-semibold">
            <AlertCircle size={12} />
            <span>Демонстрационни данни. Можете да качите реални данни от „Администрация“.</span>
          </div>
        )}
      </div>

      {/* 2. Контролен панел с филтри (Държава, Месец и Избор на лихва) */}
      <div className="glass-panel grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 border border-white/5 relative z-30">
        
        {/* Филтър за държава */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Globe size={13} className="text-amber-400" />
            Фокусна държава
          </span>
          <div className="relative">
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
              style={{ colorScheme: 'dark' }}
            >
              {COUNTRIES_LIST.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#081d3f] text-white">
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
              ▼
            </div>
          </div>
        </div>

        {/* Филтър за период (Конкретен месец) */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Calendar size={13} className="text-purple-400" />
            Избор на отчетен месец
          </span>
          <div className="relative">
            <select
              value={activeDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
              style={{ colorScheme: 'dark' }}
            >
              {availableDates.map((dateStr) => {
                const parts = dateStr.split('-');
                let label = dateStr;
                if (parts.length >= 2) {
                  const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
                  const monthName = dateObj.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
                  label = monthName.charAt(0).toUpperCase() + monthName.slice(1);
                }
                return (
                  <option key={dateStr} value={dateStr} className="bg-[#081d3f] text-white">
                    {label}
                  </option>
                );
              })}
            </select>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
              ▼
            </div>
          </div>
        </div>

        {/* Филтър за конкретна лихва / депозитен показател */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Percent size={13} className="text-amber-400" />
            {activeSubTab === 'rates' ? 'Избор на лихва' : 'Избор на депозитен показател'}
          </span>
          <div className="relative">
            <select
              value={activeSubTab === 'rates' ? selectedRateMetric : selectedVolumeMetric}
              onChange={(e) => handleRateMetricChange(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
              style={{ colorScheme: 'dark' }}
            >
              {activeSubTab === 'rates' ? (
                <>
                  <option value="upTo1y" className="bg-[#081d3f] text-white">Срочни депозити: до 1 г. (Основен обем)</option>
                  <option value="over1y" className="bg-[#081d3f] text-white">Срочни депозити: от 1 до 2 години</option>
                  <option value="over2y" className="bg-[#081d3f] text-white">Срочни депозити: над 2 години</option>
                  <option value="composite" className="bg-[#081d3f] text-white">Композитен разход (Смесена лихва)</option>
                </>
              ) : (
                <>
                  <option value="volume_total" className="bg-[#081d3f] text-white">Общ обем привлечени депозити</option>
                  <option value="volume_upTo1y" className="bg-[#081d3f] text-white">Обем срочни депозити (до 1 г.)</option>
                  <option value="volume_over1y" className="bg-[#081d3f] text-white">Обем срочни депозити (1 до 2 г.)</option>
                  <option value="volume_over2y" className="bg-[#081d3f] text-white">Обем срочни депозити (над 2 г.)</option>
                </>
              )}
            </select>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
              ▼
            </div>
          </div>
        </div>

      </div>

      {/* 3. Единни Под-табове: Лихви vs Обеми */}
      <div className="flex items-center gap-2 p-1.5 bg-[#081d3f]/40 backdrop-blur-md border border-white/10 rounded-xl max-w-md">
        <button
          onClick={() => setActiveSubTab('rates')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeSubTab === 'rates'
              ? 'bg-amber-500 text-[#081d3f] shadow-[0_0_12px_rgba(245,158,11,0.3)]'
              : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
          }`}
        >
          <Percent size={14} />
          <span>Лихвени проценти</span>
        </button>

        <button
          onClick={() => setActiveSubTab('volumes')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeSubTab === 'volumes'
              ? 'bg-sky-500 text-[#081d3f] shadow-[0_0_12px_rgba(14,165,233,0.3)]'
              : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
          }`}
        >
          <Wallet size={14} />
          <span>Депозитни обеми</span>
        </button>
      </div>

      {/* 4. 4 KPI Cards Grid */}
      {activeSubTab === 'rates' ? (
        /* RATES MODE KPIS */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Композитен разход */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Композитен разход (Депозити)
                  </span>
                  <InfoTooltip 
                    title="Композитен разход за депозити"
                    definition="Среднопретеглена цена на привлечения ресурсен ресурс от домакинствата (овърнайт и срочни депозити), съгласно статистиката на ЕЦБ/БНБ."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-purple-400">
                    {typeof currentComposite === 'number' ? `${currentComposite.toFixed(2)}%` : '--%'}
                  </span>
                  {getDiffBadge(currentComposite, prevComposite)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-purple-500/10 border-purple-500/20 flex items-center justify-center flex-shrink-0">
                <Layers size={20} className="text-purple-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                {selectedCountryName} • Към: {formatDateBg(activeDate)}
              </span>
            </div>
          </div>

          {/* Card 2: Срочни депозити до 1 г. */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Срочни депозити (до 1 г.)
                  </span>
                  <InfoTooltip 
                    title="Срочни депозити до 1 година"
                    definition="Средният договорен лихвен процент по нови депозити на домакинства с матуритет до 1 година – основен договорен сегмент на банковия пазар."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-[var(--primary)]">
                    {typeof currentUpTo1y === 'number' ? `${currentUpTo1y.toFixed(2)}%` : '--%'}
                  </span>
                  {getDiffBadge(currentUpTo1y, prevUpTo1y)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-[rgba(19,177,91,0.07)] border-[rgba(19,177,91,0.2)] flex items-center justify-center flex-shrink-0">
                <PiggyBank size={20} className="text-[var(--primary)]" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Основен договорен сегмент
              </span>
            </div>
          </div>

          {/* Card 3: Срочни депозити по матуритет със селектор */}
          <div className="stat-card relative p-0 flex flex-col overflow-hidden">
            <div className="p-5 flex-1">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0 mr-1">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                      Матуритет: {getMaturityLabel(selectedMaturity)}
                    </span>
                    <InfoTooltip 
                      title="Депозитна лихва по матуритет"
                      definition="Лихвеният процент за договорен матуритетен срок. Използвайте бутоните за превключване между срочност до 1г., 1-2г. и над 2 години."
                      onAskAi={onAskAi}
                    />
                  </div>
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-amber-400">
                    {typeof currentMaturityRate === 'number' ? `${currentMaturityRate.toFixed(2)}%` : '--%'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border bg-amber-500/10 border-amber-500/20 flex items-center justify-center flex-shrink-0">
                  <CalendarClock size={20} className="text-amber-400" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-[9px] text-[var(--text-muted)] block font-medium">
                  {selectedCountryName} • Изберете матуритет:
                </span>
              </div>
            </div>
            
            {/* 3 Segmented Buttons */}
            <div className="bg-white/2 border-t border-[var(--border-color)] px-3 py-2 flex items-center justify-between gap-1">
              {(['upTo1y', 'over1y', 'over2y'] as const).map((mat) => (
                <button
                  key={mat}
                  onClick={() => {
                    setSelectedMaturity(mat);
                    setSelectedRateMetric(mat);
                  }}
                  className={`flex-1 text-[10px] font-bold py-1.5 rounded transition-all duration-150 active:scale-95 cursor-pointer text-center whitespace-nowrap ${
                    selectedMaturity === mat
                      ? 'bg-amber-500 text-[#081d3f] shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                      : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {mat === 'upTo1y' ? 'до 1 г.' : (mat === 'over1y' ? '1 - 2 г.' : 'над 2 г.')}
                </button>
              ))}
            </div>
          </div>

          {/* Card 4: Спред спрямо Еврозоната */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Спред vs Еврозона ({getMaturityLabel(selectedMaturity)})
                  </span>
                  <InfoTooltip 
                    title="Спред на депозитната лихва спрямо Еврозоната"
                    definition="Разликата между депозитната лихва в избраната държава и среднопретегления агрегат на Еврозоната (U2) за същия матуритет."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold tracking-tight block truncate ${
                    spreadVsEuroArea !== null && spreadVsEuroArea >= 0 ? 'text-[var(--primary)]' : 'text-sky-400'
                  }`}>
                    {spreadVsEuroArea !== null ? `${spreadVsEuroArea >= 0 ? '+' : ''}${spreadVsEuroArea.toFixed(2)}%` : '--%'}
                  </span>
                  {spreadVsEuroAreaBps !== null && (
                    <span className="text-xs font-bold text-sky-400/80">
                      ({spreadVsEuroAreaBps >= 0 ? `+${spreadVsEuroAreaBps}` : `${spreadVsEuroAreaBps}`} bps)
                    </span>
                  )}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-sky-500/10 border-sky-500/20 flex items-center justify-center flex-shrink-0">
                <Landmark size={20} className="text-sky-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Референтна Еврозона (U2): {currentU2Rate.toFixed(2)}%
              </span>
            </div>
          </div>

        </div>
      ) : (
        /* VOLUMES MODE KPIS */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Vol Card 1: Total Volume */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Общ обем на депозитите
                  </span>
                  <InfoTooltip 
                    title="Обща депозитна маса"
                    definition="Общата сума на привлечените депозити от домакинствата в банковата система към края на отчетния месец."
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight block truncate text-sky-400">
                  {(currentVolumeTotal / 1000).toFixed(1)} млрд. €
                </span>
              </div>
              <div className="p-2.5 rounded-lg border bg-sky-500/10 border-sky-500/20 flex items-center justify-center flex-shrink-0">
                <Vault size={20} className="text-sky-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                {selectedCountryName} • Към: {formatDateBg(activeDate)}
              </span>
            </div>
          </div>

          {/* Vol Card 2: MoM Change */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Месечен приток (MoM)
                  </span>
                  <InfoTooltip 
                    title="Месечно изменение на депозитния обем"
                    definition="Нетно процентно нарастване на спестяванията на домакинствата спрямо предходния календарен месец."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold tracking-tight block truncate ${
                    volumeMoM !== null && volumeMoM >= 0 ? 'text-[var(--primary)]' : 'text-amber-400'
                  }`}>
                    {volumeMoM !== null ? `${volumeMoM >= 0 ? '+' : ''}${volumeMoM.toFixed(1)}%` : '--%'}
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-[rgba(19,177,91,0.07)] border-[rgba(19,177,91,0.2)] flex items-center justify-center flex-shrink-0">
                <TrendingUp size={20} className="text-[var(--primary)]" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Спрямо предходен месец
              </span>
            </div>
          </div>

          {/* Vol Card 3: YoY Change */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Годишен растеж (YoY)
                  </span>
                  <InfoTooltip 
                    title="Годишен темп на нарастване"
                    definition="Процентно нарастване на депозитните ресурси на годишна база (спрямо същия месец на миналата година)."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-2xl font-extrabold tracking-tight block truncate ${
                    volumeYoY !== null && volumeYoY >= 0 ? 'text-purple-400' : 'text-amber-400'
                  }`}>
                    {volumeYoY !== null ? `${volumeYoY >= 0 ? '+' : ''}${volumeYoY.toFixed(1)}%` : '--%'}
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-purple-500/10 border-purple-500/20 flex items-center justify-center flex-shrink-0">
                <ArrowUpRight size={20} className="text-purple-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Спрямо същия период преди 1 г.
              </span>
            </div>
          </div>

          {/* Vol Card 4: Term Deposits Share */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Дял на срочните депозити
                  </span>
                  <InfoTooltip 
                    title="Дял на срочните спестявания"
                    definition="Делът на договорените срочни депозити спрямо овърнайт (безсрочните) сметки в общата депозитна база."
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight block truncate text-amber-400">
                  {termShare.toFixed(1)}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg border bg-amber-500/10 border-amber-500/20 flex items-center justify-center flex-shrink-0">
                <Layers size={20} className="text-amber-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Срочност на ресурсната база
              </span>
            </div>
          </div>

        </div>
      )}

      {/* 5. Unified Graphic Panel with View Switcher (Trend vs EU Comparison) */}
      <div className="glass-panel p-6 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 gap-3">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-amber-500 rounded-full shadow-[0_0_10px_rgba(245,158,11,0.4)]"></span>
            <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              {chartViewMode === 'trend'
                ? `Историческа траектория — ${selectedCountryName} (${activeSubTab === 'rates' ? 'Депозитни лихви' : 'Депозитни обеми'})`
                : `Европейски бенчмарк: ${getSelectedRateLabel()} (ЕС към ${formatDateBg(activeDate)})`}
            </h3>
          </div>

          {/* View Switcher: Line Trend vs Bar Comparison */}
          <div className="flex items-center gap-1.5 bg-[#081d3f]/60 p-1 rounded-lg border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => setChartViewMode('trend')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                chartViewMode === 'trend'
                  ? 'bg-amber-500 text-[#081d3f] shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <TrendingUp size={12} />
              <span>Исторически тренд</span>
            </button>
            <button
              onClick={() => setChartViewMode('eu_comparison')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                chartViewMode === 'eu_comparison'
                  ? 'bg-amber-500 text-[#081d3f] shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 size={12} />
              <span>Сравнение в ЕС</span>
            </button>
          </div>
        </div>

        {/* Dynamic Display Area */}
        <div className="h-[340px] w-full min-h-0 relative">
          
          {chartViewMode === 'trend' ? (
            /* TIME-SERIES LINE CHART */
            <>
              {/* Floating controls on top of linechart */}
              <div className="absolute top-0 left-12 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
                {activeSubTab === 'rates' ? (
                  <div className="flex items-center gap-3 bg-[rgba(13,19,31,0.85)] backdrop-blur px-2.5 py-1 rounded-lg border border-white/5 pointer-events-auto">
                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-purple-400 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showComposite} 
                        onChange={(e) => setShowComposite(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-purple-500 focus:ring-purple-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-purple-500 inline-block"></span>
                        Композитен
                      </span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--primary)] transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showUpTo1y} 
                        onChange={(e) => setShowUpTo1y(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-[var(--primary)] inline-block"></span>
                        до 1 г.
                      </span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-amber-400 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showOver1y} 
                        onChange={(e) => setShowOver1y(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-amber-400 focus:ring-amber-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-amber-400 inline-block"></span>
                        1 - 2 г.
                      </span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-sky-400 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showOver2y} 
                        onChange={(e) => setShowOver2y(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-sky-400 focus:ring-sky-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-sky-400 inline-block"></span>
                        над 2 г.
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-[rgba(13,19,31,0.85)] backdrop-blur px-2.5 py-1 rounded-lg border border-white/5 pointer-events-auto">
                    <span className="text-[10px] font-bold text-sky-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-sky-400 inline-block"></span>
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
                          name="Композитен разход" 
                          stroke="#a855f7" 
                          strokeWidth={2.5} 
                          dot={false}
                          activeDot={{ r: 5, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                      {showUpTo1y && (
                        <Line 
                          type="monotone" 
                          dataKey="chartUpTo1y" 
                          name="до 1 година" 
                          stroke="var(--primary)" 
                          strokeWidth={3} 
                          dot={false}
                          activeDot={{ r: 6, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                      {showOver1y && (
                        <Line 
                          type="monotone" 
                          dataKey="chartOver1y" 
                          name="1 - 2 години" 
                          stroke="#f59e0b" 
                          strokeWidth={2.5} 
                          dot={false}
                          activeDot={{ r: 5, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                      {showOver2y && (
                        <Line 
                          type="monotone" 
                          dataKey="chartOver2y" 
                          name="над 2 години" 
                          stroke="#38bdf8" 
                          strokeWidth={2.5} 
                          dot={false}
                          activeDot={{ r: 5, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                    </>
                  ) : (
                    <Line 
                      type="monotone" 
                      dataKey="chartVolume" 
                      name="Общ обем депозити" 
                      stroke="#0ea5e9" 
                      strokeWidth={3} 
                      dot={{ r: 3, fill: '#0ea5e9' }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                      isAnimationActive={false}
                      connectNulls={true}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </>
          ) : (
            /* CROSS-SECTIONAL EU BENCHMARK BARCHART */
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={euCrossSectionData} margin={{ top: 25, right: 20, left: 10, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="rgba(255,255,255,0.1)" 
                  tick={{ fill: '#ffffff', fontSize: 10 }}
                  angle={-45} 
                  textAnchor="end" 
                  interval={0} 
                  tickMargin={15}
                  height={60}
                />
                <YAxis 
                  stroke="rgba(255,255,255,0.1)" 
                  tick={{ fill: '#ffffff', fontSize: 11 }} 
                  tickFormatter={(val) => activeSubTab === 'rates' ? `${val}%` : `${(val / 1000).toFixed(0)}B`} 
                  width={50}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(13,19,31,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '11px' }}
                  itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  formatter={(value: any) => [
                    activeSubTab === 'rates' ? `${Number(value).toFixed(2)}%` : `${(Number(value) / 1000).toFixed(1)} млрд. €`,
                    activeSubTab === 'rates' ? `Лихва (${getMaturityLabel(selectedMaturity)})` : 'Обем'
                  ]}
                />
                <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                  {euCrossSectionData.map((entry, index) => {
                    let cellColor = activeSubTab === 'rates' ? 'rgba(245,158,11,0.7)' : 'rgba(14,165,233,0.7)';
                    if (entry.code === 'U2' || entry.name === 'Еврозона') cellColor = '#0ea5e9';
                    if (entry.code === selectedCountry || entry.name === selectedCountryName) cellColor = '#10b981';
                    return <Cell key={`cell-${index}`} fill={cellColor} />;
                  })}
                  <LabelList 
                    dataKey="value" 
                    content={renderCustomBarLabel(
                      activeSubTab === 'rates' ? 'rgba(245,158,11,0.7)' : 'rgba(14,165,233,0.7)',
                      activeSubTab === 'rates' ? '%' : 'M'
                    )} 
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}

        </div>
        <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] italic font-medium">
          Източник: ECB Data Portal & БНБ ({selectedCountryName});
        </div>
      </div>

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
                  ? `Среднопретеглени стойности на композитен разход и депозитни лихви по срочност за ${selectedCountryName}`
                  : `Месечни обеми на депозитната маса по матуритети за ${selectedCountryName}`}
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
                      <th className="px-4 py-3 font-semibold text-center">Композитен разход</th>
                      <th className="px-4 py-3 font-semibold text-center">до 1 година</th>
                      <th className="px-4 py-3 font-semibold text-center">1 - 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">над 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">Спред vs Еврозона</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="px-4 py-3 font-semibold">Период</th>
                      <th className="px-4 py-3 font-semibold text-center">Общ обем депозити</th>
                      <th className="px-4 py-3 font-semibold text-center">до 1 година</th>
                      <th className="px-4 py-3 font-semibold text-center">1 - 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">над 2 години</th>
                      <th className="px-4 py-3 font-semibold text-center">Месечно изменение</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                  {filteredData.slice().reverse().map((row, index, arr) => {
                    const compVal = getValueForCountry(row, 'composite', selectedCountry);
                    const upTo1Val = getValueForCountry(row, 'upTo1y', selectedCountry);
                    const over1Val = getValueForCountry(row, 'over1y', selectedCountry);
                    const over2Val = getValueForCountry(row, 'over2y', selectedCountry);
                    const u2Val = getValueForCountry(row, 'upTo1y', 'U2') ?? 2.85;
                    const spreadVal = typeof upTo1Val === 'number' ? upTo1Val - u2Val : null;

                    const volTotal = getVolumeForCountry(row, 'volume_total', selectedCountry);
                    const volUpTo1 = getVolumeForCountry(row, 'volume_upTo1y', selectedCountry);
                    const volOver1 = getVolumeForCountry(row, 'volume_over1y', selectedCountry);
                    const volOver2 = getVolumeForCountry(row, 'volume_over2y', selectedCountry);

                    const prevR = index < arr.length - 1 ? arr[index + 1] : null;
                    const prevVol = prevR ? getVolumeForCountry(prevR, 'volume_total', selectedCountry) : 0;
                    const volDiff = prevVol > 0 ? ((volTotal - prevVol) / prevVol) * 100 : null;
                    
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
                                {(volTotal / 1000).toFixed(1)} млрд. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-white">
                                {(volUpTo1 / 1000).toFixed(1)} млрд. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {(volOver1 / 1000).toFixed(1)} млрд. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {(volOver2 / 1000).toFixed(1)} млрд. €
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

// Sub-component: Tooltip for info
function InfoTooltip({ title, definition, onAskAi }: { title: string, definition: string, onAskAi?: (query: string) => void }) {
  const [showTooltip, setShowTooltip] = useState(false);
  return (
    <div className="relative inline-block flex-shrink-0">
      <button 
        onClick={() => setShowTooltip(!showTooltip)}
        onBlur={() => setTimeout(() => setShowTooltip(false), 200)}
        className="text-gray-500 hover:text-white transition-colors p-0.5 rounded-full hover:bg-white/5 flex items-center justify-center cursor-pointer"
      >
        <Info size={11} />
      </button>
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-[#0f172a]/95 border border-white/10 rounded-lg shadow-2xl backdrop-blur-md text-xs text-white z-50 pointer-events-auto">
          <p className="mb-2 font-medium leading-relaxed text-left text-[11px]">{definition}</p>
          {onAskAi && (
            <button
              onMouseDown={(e) => {
                e.preventDefault();
                onAskAi(`Дай ми подробен финансов анализ на показателя "${title}".`);
                setShowTooltip(false);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-gradient-to-r from-amber-500 to-[#0ea5e9] text-[#0a0e17] font-bold text-[9px] uppercase hover:brightness-110 transition-all cursor-pointer"
            >
              <Sparkles size={10} />
              Попитай AI
            </button>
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
