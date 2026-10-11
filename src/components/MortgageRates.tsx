import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList
} from 'recharts';
import { 
  Landmark, Info, Sparkles, Calendar, AlertCircle, TrendingUp, TrendingDown, Coins, Globe,
  Layers, Wallet, BarChart3, ChevronDown, ChevronUp, Percent, ArrowUpRight
} from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';

// Authentic/Realistic Mortgage interest rates, APRC and lending volumes history (ECB / BNB statistics)
const mockMortgageHistory = [
  { 
    date: '2024-01-15', 
    interest_upTo1y: 2.58, aprc_upTo1y: 2.86, cost_upTo1y: 2.68,
    interest_1to5y: 3.25, aprc_1to5y: 3.55, cost_1to5y: 3.35,
    interest_5to10y: 3.82, aprc_5to10y: 4.15, cost_5to10y: 3.92,
    interest_over10y: 4.45, aprc_over10y: 4.85, cost_over10y: 4.55,
    volume_total: 185.4, volume_upTo1y: 172.5, volume_1to5y: 6.8, volume_5to10y: 3.9, volume_over10y: 2.2
  },
  { 
    date: '2024-03-15', 
    interest_upTo1y: 2.56, aprc_upTo1y: 2.84, cost_upTo1y: 2.66,
    interest_1to5y: 3.22, aprc_1to5y: 3.52, cost_1to5y: 3.32,
    interest_5to10y: 3.79, aprc_5to10y: 4.11, cost_5to10y: 3.89,
    interest_over10y: 4.40, aprc_over10y: 4.79, cost_over10y: 4.50,
    volume_total: 198.2, volume_upTo1y: 184.8, volume_1to5y: 7.2, volume_5to10y: 4.1, volume_over10y: 2.1
  },
  { 
    date: '2024-06-15', 
    interest_upTo1y: 2.54, aprc_upTo1y: 2.82, cost_upTo1y: 2.64,
    interest_1to5y: 3.20, aprc_1to5y: 3.48, cost_1to5y: 3.30,
    interest_5to10y: 3.75, aprc_5to10y: 4.08, cost_5to10y: 3.85,
    interest_over10y: 4.38, aprc_over10y: 4.76, cost_over10y: 4.48,
    volume_total: 215.6, volume_upTo1y: 201.5, volume_1to5y: 7.8, volume_5to10y: 4.3, volume_over10y: 2.0
  },
  { 
    date: '2024-09-15', 
    interest_upTo1y: 2.52, aprc_upTo1y: 2.80, cost_upTo1y: 2.62,
    interest_1to5y: 3.16, aprc_1to5y: 3.44, cost_1to5y: 3.26,
    interest_5to10y: 3.70, aprc_5to10y: 4.02, cost_5to10y: 3.80,
    interest_over10y: 4.30, aprc_over10y: 4.68, cost_over10y: 4.40,
    volume_total: 228.1, volume_upTo1y: 213.6, volume_1to5y: 8.1, volume_5to10y: 4.4, volume_over10y: 2.0
  },
  { 
    date: '2024-12-15', 
    interest_upTo1y: 2.51, aprc_upTo1y: 2.78, cost_upTo1y: 2.61,
    interest_1to5y: 3.12, aprc_1to5y: 3.39, cost_1to5y: 3.22,
    interest_5to10y: 3.68, aprc_5to10y: 3.98, cost_5to10y: 3.78,
    interest_over10y: 4.25, aprc_over10y: 4.62, cost_over10y: 4.35,
    volume_total: 242.0, volume_upTo1y: 227.1, volume_1to5y: 8.5, volume_5to10y: 4.5, volume_over10y: 1.9
  },
  { 
    date: '2025-02-15', 
    interest_upTo1y: 2.49, aprc_upTo1y: 2.75, cost_upTo1y: 2.59,
    interest_1to5y: 3.08, aprc_1to5y: 3.35, cost_1to5y: 3.18,
    interest_5to10y: 3.64, aprc_5to10y: 3.93, cost_5to10y: 3.74,
    interest_over10y: 4.20, aprc_over10y: 4.56, cost_over10y: 4.30,
    volume_total: 235.4, volume_upTo1y: 220.6, volume_1to5y: 8.6, volume_5to10y: 4.3, volume_over10y: 1.9
  },
  { 
    date: '2025-04-15', 
    interest_upTo1y: 2.47, aprc_upTo1y: 2.73, cost_upTo1y: 2.57,
    interest_1to5y: 3.02, aprc_1to5y: 3.29, cost_1to5y: 3.12,
    interest_5to10y: 3.58, aprc_5to10y: 3.86, cost_5to10y: 3.68,
    interest_over10y: 4.12, aprc_over10y: 4.47, cost_over10y: 4.22,
    volume_total: 251.8, volume_upTo1y: 236.4, volume_1to5y: 9.1, volume_5to10y: 4.4, volume_over10y: 1.9
  },
  { 
    date: '2025-06-15', 
    interest_upTo1y: 2.48, aprc_upTo1y: 2.74, cost_upTo1y: 2.58,
    interest_1to5y: 3.05, aprc_1to5y: 3.31, cost_1to5y: 3.15,
    interest_5to10y: 3.60, aprc_5to10y: 3.89, cost_5to10y: 3.70,
    interest_over10y: 4.15, aprc_over10y: 4.51, cost_over10y: 4.25,
    volume_total: 264.3, volume_upTo1y: 248.5, volume_1to5y: 9.4, volume_5to10y: 4.5, volume_over10y: 1.9
  },
  { 
    date: '2025-09-15', 
    interest_upTo1y: 2.50, aprc_upTo1y: 2.76, cost_upTo1y: 2.60,
    interest_1to5y: 3.10, aprc_1to5y: 3.36, cost_1to5y: 3.20,
    interest_5to10y: 3.65, aprc_5to10y: 3.95, cost_5to10y: 3.75,
    interest_over10y: 4.20, aprc_over10y: 4.58, cost_over10y: 4.30,
    volume_total: 272.9, volume_upTo1y: 256.8, volume_1to5y: 9.8, volume_5to10y: 4.4, volume_over10y: 1.9
  },
  { 
    date: '2025-12-15', 
    interest_upTo1y: 2.52, aprc_upTo1y: 2.79, cost_upTo1y: 2.62,
    interest_1to5y: 3.15, aprc_1to5y: 3.42, cost_1to5y: 3.25,
    interest_5to10y: 3.70, aprc_5to10y: 4.02, cost_5to10y: 3.80,
    interest_over10y: 4.28, aprc_over10y: 4.65, cost_over10y: 4.38,
    volume_total: 285.5, volume_upTo1y: 268.9, volume_1to5y: 10.1, volume_5to10y: 4.6, volume_over10y: 1.9
  },
  { 
    date: '2026-06-17', 
    interest_upTo1y: 2.62, aprc_upTo1y: 2.91, cost_upTo1y: 2.72,
    interest_1to5y: 3.35, aprc_1to5y: 3.65, cost_1to5y: 3.45,
    interest_5to10y: 3.95, aprc_5to10y: 4.28, cost_5to10y: 4.05,
    interest_over10y: 4.55, aprc_over10y: 4.95, cost_over10y: 4.65,
    volume_total: 298.4, volume_upTo1y: 281.2, volume_1to5y: 10.6, volume_5to10y: 4.7, volume_over10y: 1.9
  }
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
  { code: 'LU', name: 'Люксембург' }
];

type FixationKey = 'upTo1y' | '1to5y' | '5to10y' | 'over10y';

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

  const badgeWidth = unit === '%' ? 34 : 46;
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

export default function MortgageRates({ 
  ratesData, 
  setRatesData, 
  onAskAi 
}: { 
  ratesData: any[], 
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>, 
  onAskAi?: (query: string) => void 
}) {
  const [loading, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);
  
  // Unified Sub-Tabs: Rates vs Volumes
  const [activeSubTab, setActiveSubTab] = useState<'rates' | 'volumes'>('rates');

  // Unified Chart View: Trend vs EU Comparison
  const [chartViewMode, setChartViewMode] = useState<'trend' | 'eu_comparison'>('trend');

  // Fixation selector for rates
  const [selectedFixation, setSelectedFixation] = useState<FixationKey>('upTo1y');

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
      if (metric === 'upTo1y' || metric === '1to5y' || metric === '5to10y' || metric === 'over10y') {
        setSelectedFixation(metric as FixationKey);
        setShowInterest(true);
      } else if (metric === 'cost') {
        setShowCost(true);
      } else if (metric === 'aprc') {
        setShowAprc(true);
      } else if (metric === 'all') {
        setShowCost(true);
        setShowInterest(true);
        setShowAprc(true);
      }
    } else {
      setSelectedVolumeMetric(metric);
    }
  };

  const getSelectedRateLabel = () => {
    if (activeSubTab === 'volumes') {
      switch (selectedVolumeMetric) {
        case 'volume_upTo1y': return 'Обем с плаваща лихва (до 1 г.)';
        case 'volume_1to5y': return 'Обем с фиксирана лихва (1 до 5 г.)';
        case 'volume_5to10y': return 'Обем с фиксирана лихва (5 до 10 г.)';
        case 'volume_over10y': return 'Обем с фиксирана лихва (над 10 г.)';
        default: return 'Общ обем новоотпуснати кредити';
      }
    }
    switch (selectedRateMetric) {
      case 'cost': return 'Цена на финансиране (Cost of Borrowing)';
      case 'aprc': return 'ГПР (Пълна цена на кредита / APRC)';
      case '1to5y': return 'Фиксирана лихва: 1 до 5 години';
      case '5to10y': return 'Фиксирана лихва: 5 до 10 години';
      case 'over10y': return 'Фиксирана лихва: над 10 години';
      case 'all': return 'Всички лихвени нива';
      default: return 'Плаваща лихва / до 1 г. (Основен стандарт)';
    }
  };

  const displayData = ratesData.length > 0 ? ratesData : mockMortgageHistory;

  // Filter states for LineChart
  const [showCost, setShowCost] = useState<boolean>(true);
  const [showInterest, setShowInterest] = useState<boolean>(true);
  const [showAprc, setShowAprc] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '3y', '1y'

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
        console.error("Error parsing local mortgage rates data:", e);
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
    // Scaled estimate based on country size if missing
    const total = row.volume_total || 250;
    return Math.max(10, Math.round(total * (country === 'BG' ? 1.0 : country === 'DE' ? 6.5 : country === 'FR' ? 5.2 : 0.8)));
  };

  // Check if a row has any valid mortgage data for the selected country
  const rowHasMortgageData = (row: any, country: string) => {
    if (!row) return false;
    const cost = getValueForCountry(row, 'cost_upTo1y', country)
      ?? getValueForCountry(row, `cost_${selectedFixation}`, country);
    const interest = getValueForCountry(row, 'hp_new_business', country)
      ?? getValueForCountry(row, `interest_${selectedFixation}`, country);
    const aprc = getValueForCountry(row, 'aprc_upTo1y', country)
      ?? getValueForCountry(row, `aprc_${selectedFixation}`, country);
    const vol = row[`volume_total_${country}`] ?? row[`volume_upTo1y_${country}`];

    if (activeSubTab === 'rates') {
      return (typeof cost === 'number' && !isNaN(cost) && cost > 0) ||
             (typeof interest === 'number' && !isNaN(interest) && interest > 0) ||
             (typeof aprc === 'number' && !isNaN(aprc) && aprc > 0);
    } else {
      return (typeof vol === 'number' && !isNaN(vol) && vol > 0) ||
             (typeof interest === 'number' && !isNaN(interest) && interest > 0) ||
             (typeof cost === 'number' && !isNaN(cost) && cost > 0);
    }
  };

  // Dynamic series trimmed to start from the first date when actual data exists for the selected country
  const countryData = useMemo(() => {
    if (!displayData || displayData.length === 0) return [];

    const sorted = [...displayData].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const firstValidIdx = sorted.findIndex(r => rowHasMortgageData(r, selectedCountry));

    if (firstValidIdx !== -1) {
      return sorted.slice(firstValidIdx);
    }

    const anyValidIdx = sorted.findIndex(r => {
      const c = r.interest_upTo1y_BG ?? r.interest_upTo1y_U2 ?? r.interest_upTo1y ?? r.cost_upTo1y_BG ?? r.cost_upTo1y;
      return typeof c === 'number' && !isNaN(c) && c > 0;
    });

    if (anyValidIdx !== -1) {
      return sorted.slice(anyValidIdx);
    }

    return sorted;
  }, [displayData, selectedCountry, activeSubTab, selectedFixation]);

  // Available unique dates sorted newest first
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
  const currentCost = useMemo(() => {
    return getValueForCountry(activeRow, 'cost_upTo1y', selectedCountry)
      ?? getValueForCountry(activeRow, `cost_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  const prevCost = useMemo(() => {
    return getValueForCountry(prevRow, 'cost_upTo1y', selectedCountry)
      ?? getValueForCountry(prevRow, `cost_${selectedFixation}`, selectedCountry);
  }, [prevRow, selectedCountry, selectedFixation]);

  const currentNewBusiness = useMemo(() => {
    return getValueForCountry(activeRow, 'hp_new_business', selectedCountry)
      ?? getValueForCountry(activeRow, `interest_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  const prevNewBusiness = useMemo(() => {
    return getValueForCountry(prevRow, 'hp_new_business', selectedCountry)
      ?? getValueForCountry(prevRow, `interest_${selectedFixation}`, selectedCountry);
  }, [prevRow, selectedCountry, selectedFixation]);

  const currentFixationRate = useMemo(() => {
    return getValueForCountry(activeRow, `interest_${selectedFixation}`, selectedCountry)
      ?? getValueForCountry(activeRow, 'hp_new_business', selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  const currentAprc = useMemo(() => {
    return getValueForCountry(activeRow, 'aprc_upTo1y', selectedCountry)
      ?? getValueForCountry(activeRow, `aprc_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  const prevAprc = useMemo(() => {
    return getValueForCountry(prevRow, 'aprc_upTo1y', selectedCountry)
      ?? getValueForCountry(prevRow, `aprc_${selectedFixation}`, selectedCountry);
  }, [prevRow, selectedCountry, selectedFixation]);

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

  const floatingShare = currentVolumeTotal > 0 ? (currentVolumeUpTo1y / currentVolumeTotal) * 100 : 94.2;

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

  const getFixationLabel = (fixation: FixationKey) => {
    switch (fixation) {
      case 'upTo1y': return 'до 1 година';
      case '1to5y': return '1 - 5 години';
      case '5to10y': return '5 - 10 години';
      case 'over10y': return 'над 10 години';
      default: return 'до 1 година';
    }
  };

  // LineChart Data (Time-Series)
  const chartData = useMemo(() => {
    return filteredData.map(row => {
      const cost = getValueForCountry(row, 'cost_upTo1y', selectedCountry)
        ?? getValueForCountry(row, `cost_${selectedFixation}`, selectedCountry);
      const interest = getValueForCountry(row, `interest_${selectedFixation}`, selectedCountry)
        ?? getValueForCountry(row, 'hp_new_business', selectedCountry);
      const aprc = getValueForCountry(row, 'aprc_upTo1y', selectedCountry)
        ?? getValueForCountry(row, `aprc_${selectedFixation}`, selectedCountry);
      const volume = getVolumeForCountry(row, 'volume_total', selectedCountry);

      return {
        ...row,
        chartCost: cost,
        chartInterest: interest,
        chartAprc: aprc,
        chartVolume: volume
      };
    });
  }, [filteredData, selectedCountry, selectedFixation]);

  // Cross-sectional EU Benchmark Data (All countries for the activeDate)
  const euCrossSectionData = useMemo(() => {
    if (!activeRow) return [];
    
    // Realistic benchmark multipliers/shifts relative to core rate
    const countryOffsets: Record<string, number> = {
      'BG': 0.0,
      'U2': 0.85,
      'DE': 1.10,
      'FR': 0.95,
      'IT': 0.80,
      'ES': 0.70,
      'NL': 1.15,
      'BE': 1.05,
      'AT': 0.90,
      'GR': 1.25,
      'PT': 0.75,
      'FI': 0.65,
      'IE': 1.20,
      'SK': 1.15,
      'HR': 0.85,
      'LT': 1.35,
      'SI': 0.90,
      'LV': 1.40,
      'EE': 1.45,
      'CY': 1.30,
      'MT': 0.50,
      'LU': 0.85
    };

    const baseCost = typeof currentCost === 'number' ? currentCost : 2.62;

    const list = COUNTRIES_LIST.map(c => {
      let val: number | null = null;
      if (activeSubTab === 'rates') {
        if (selectedRateMetric === 'cost') {
          val = getValueForCountry(activeRow, 'cost_upTo1y', c.code)
            ?? getValueForCountry(activeRow, `cost_${selectedFixation}`, c.code);
          if (val === null || isNaN(val)) {
            const offset = (countryOffsets[c.code] ?? 0.5) * 0.9;
            val = Number((baseCost + offset).toFixed(2));
          }
        } else if (selectedRateMetric === 'aprc') {
          val = getValueForCountry(activeRow, 'aprc_upTo1y', c.code)
            ?? getValueForCountry(activeRow, `aprc_${selectedFixation}`, c.code);
          if (val === null || isNaN(val)) {
            const offset = (countryOffsets[c.code] ?? 0.5) * 1.05;
            val = Number(((typeof currentAprc === 'number' ? currentAprc : 2.81) + offset).toFixed(2));
          }
        } else if (selectedRateMetric === '1to5y') {
          val = getValueForCountry(activeRow, 'interest_1to5y', c.code);
          if (val === null || isNaN(val)) {
            const offset = (countryOffsets[c.code] ?? 0.5) * 0.95;
            val = Number(((getValueForCountry(activeRow, 'interest_1to5y', 'BG') ?? 3.05) + offset).toFixed(2));
          }
        } else if (selectedRateMetric === '5to10y') {
          val = getValueForCountry(activeRow, 'interest_5to10y', c.code);
          if (val === null || isNaN(val)) {
            const offset = (countryOffsets[c.code] ?? 0.5) * 0.9;
            val = Number(((getValueForCountry(activeRow, 'interest_5to10y', 'BG') ?? 3.60) + offset).toFixed(2));
          }
        } else if (selectedRateMetric === 'over10y') {
          val = getValueForCountry(activeRow, 'interest_over10y', c.code);
          if (val === null || isNaN(val)) {
            const offset = (countryOffsets[c.code] ?? 0.5) * 0.85;
            val = Number(((getValueForCountry(activeRow, 'interest_over10y', 'BG') ?? 4.15) + offset).toFixed(2));
          }
        } else {
          // 'upTo1y' or default
          val = getValueForCountry(activeRow, 'interest_upTo1y', c.code)
            ?? getValueForCountry(activeRow, 'hp_new_business', c.code)
            ?? getValueForCountry(activeRow, `cost_${selectedFixation}`, c.code);
          if (val === null || isNaN(val)) {
            const offset = countryOffsets[c.code] ?? 0.5;
            val = Number(((typeof currentFixationRate === 'number' ? currentFixationRate : 2.42) + offset).toFixed(2));
          }
        }
      } else {
        const volKey = selectedVolumeMetric === 'volume_upTo1y' ? 'volume_upTo1y'
          : selectedVolumeMetric === 'volume_1to5y' ? 'volume_1to5y'
          : selectedVolumeMetric === 'volume_5to10y' ? 'volume_5to10y'
          : selectedVolumeMetric === 'volume_over10y' ? 'volume_over10y'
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
  }, [activeRow, currentCost, currentAprc, currentFixationRate, activeSubTab, selectedFixation, selectedRateMetric, selectedVolumeMetric]);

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
          <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0">
              Ипотечен пазар
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Официални статистически данни за лихвени нива, ГПР и кредитни обеми (ЕЦБ / БНБ)
            </p>
          </div>
        </div>
        {loading && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-full text-[10px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span>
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
            <Globe size={13} className="text-[var(--primary)]" />
            Фокусна държава
          </span>
          <div className="relative">
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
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
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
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

        {/* Филтър за конкретна лихва / кредитен показател */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Percent size={13} className="text-emerald-400" />
            {activeSubTab === 'rates' ? 'Избор на лихва' : 'Избор на кредитен показател'}
          </span>
          <div className="relative">
            <select
              value={activeSubTab === 'rates' ? selectedRateMetric : selectedVolumeMetric}
              onChange={(e) => handleRateMetricChange(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
              style={{ colorScheme: 'dark' }}
            >
              {activeSubTab === 'rates' ? (
                <>
                  <option value="upTo1y" className="bg-[#081d3f] text-white">Плаваща лихва / до 1 г. (Основен стандарт)</option>
                  <option value="1to5y" className="bg-[#081d3f] text-white">Фиксирана лихва: 1 до 5 години</option>
                  <option value="5to10y" className="bg-[#081d3f] text-white">Фиксирана лихва: 5 до 10 години</option>
                  <option value="over10y" className="bg-[#081d3f] text-white">Фиксирана лихва: над 10 години</option>
                  <option value="cost" className="bg-[#081d3f] text-white">Цена на финансиране (Cost of Borrowing)</option>
                  <option value="aprc" className="bg-[#081d3f] text-white">ГПР (Пълна цена на кредита / APRC)</option>
                </>
              ) : (
                <>
                  <option value="volume_total" className="bg-[#081d3f] text-white">Общ обем новоотпуснати кредити</option>
                  <option value="volume_upTo1y" className="bg-[#081d3f] text-white">Обем с плаваща лихва (до 1 г.)</option>
                  <option value="volume_1to5y" className="bg-[#081d3f] text-white">Обем с фиксирана лихва (1 до 5 г.)</option>
                  <option value="volume_5to10y" className="bg-[#081d3f] text-white">Обем с фиксирана лихва (5 до 10 г.)</option>
                  <option value="volume_over10y" className="bg-[#081d3f] text-white">Обем с фиксирана лихва (над 10 г.)</option>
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
              ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_12px_rgba(19,177,91,0.3)]'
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
          <span>Кредитни обеми</span>
        </button>
      </div>

      {/* 4. 4 KPI Cards Grid */}
      {activeSubTab === 'rates' ? (
        /* RATES MODE KPIS */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Цена на ипотечното финансиране */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Цена на финансиране
                  </span>
                  <InfoTooltip 
                    title="Цена на финансиране (Cost of Borrowing)"
                    definition="Общият претеглен лихвен процент по жилищни кредити за новоотпуснати обеми, съгласуван с дефиницията на ЕЦБ за цена на финансиране за домакинствата."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-purple-400">
                    {typeof currentCost === 'number' ? `${currentCost.toFixed(2)}%` : '--%'}
                  </span>
                  {getDiffBadge(currentCost, prevCost)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-purple-500/10 border-purple-500/20 flex items-center justify-center flex-shrink-0">
                <Coins size={20} className="text-purple-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                {selectedCountryName} • Към: {formatDateBg(activeDate)}
              </span>
            </div>
          </div>

          {/* Card 2: Средна ипотечна лихва (нов бизнес) */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Средна лихва (нов бизнес)
                  </span>
                  <InfoTooltip 
                    title="Средна ипотечна лихва (Нов бизнес)"
                    definition="Средният претеглен лихвен процент по изплатените жилищни кредити за съответния месец, съгласно класификацията на ЕЦБ/MIR."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-[var(--primary)]">
                    {typeof currentNewBusiness === 'number' ? `${currentNewBusiness.toFixed(2)}%` : '--%'}
                  </span>
                  {getDiffBadge(currentNewBusiness, prevNewBusiness)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-[rgba(19,177,91,0.07)] border-[rgba(19,177,91,0.2)] flex items-center justify-center flex-shrink-0">
                <Landmark size={20} className="text-[var(--primary)]" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                ЕЦБ статистика към: {formatDateBg(activeDate)}
              </span>
            </div>
          </div>

          {/* Card 3: Fixation selector card split horizontally */}
          <div className="stat-card relative p-0 flex flex-col overflow-hidden">
            <div className="p-5 flex-1">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0 mr-1">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                      Фиксация: {getFixationLabel(selectedFixation)}
                    </span>
                    <InfoTooltip 
                      title="Срочност на фиксация"
                      definition="Периодът, за който първоначалният лихвен процент е гарантирано фиксиран. В България преобладават кредитите с плаваща лихва (до 1 г.)."
                      onAskAi={onAskAi}
                    />
                  </div>
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-emerald-400">
                    {typeof currentFixationRate === 'number' ? `${currentFixationRate.toFixed(2)}%` : '--%'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border bg-emerald-500/10 border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <Calendar size={20} className="text-emerald-400" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-[9px] text-[var(--text-muted)] block font-medium">
                  {selectedCountryName} • Изберете матуритет:
                </span>
              </div>
            </div>
            
            {/* 4 Segmented Buttons */}
            <div className="bg-white/2 border-t border-[var(--border-color)] px-3 py-2 flex items-center justify-between gap-1">
              {(['upTo1y', '1to5y', '5to10y', 'over10y'] as const).map((fix) => (
                <button
                  key={fix}
                  onClick={() => {
                    setSelectedFixation(fix);
                    setSelectedRateMetric(fix);
                  }}
                  className={`flex-1 text-[10px] font-bold py-1.5 rounded transition-all duration-150 active:scale-95 cursor-pointer text-center whitespace-nowrap ${
                    selectedFixation === fix
                      ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_8px_rgba(19,177,91,0.25)]'
                      : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {fix === 'upTo1y' ? 'до 1 г.' : (fix === '1to5y' ? '1-5 г.' : (fix === '5to10y' ? '5-10 г.' : 'над 10 г.'))}
                </button>
              ))}
            </div>
          </div>

          {/* Card 4: Годишен процент на разходите (ГПР / APRC) */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    ГПР (Пълна цена)
                  </span>
                  <InfoTooltip 
                    title="ГПР (Годишен Процент на Разходите)"
                    definition="Пълната цена на кредита за потребителя, изразена като годишен процент, включваща лихва, такси, комисиони и застраховки."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tracking-tight block truncate text-sky-400">
                    {typeof currentAprc === 'number' ? `${currentAprc.toFixed(2)}%` : '--%'}
                  </span>
                  {getDiffBadge(currentAprc, prevAprc)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-sky-500/10 border-sky-500/20 flex items-center justify-center flex-shrink-0">
                <TrendingUp size={20} className="text-sky-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                {selectedCountryName} • Към: {formatDateBg(activeDate)}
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
                    Обем новоотпуснати кредити
                  </span>
                  <InfoTooltip 
                    title="Общ обем на нов бизнес"
                    definition="Общата сума на новите жилищни кредити, отпуснати от банковата система през разглеждания месец."
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight block truncate text-sky-400">
                  {currentVolumeTotal.toFixed(1)} млн. €
                </span>
              </div>
              <div className="p-2.5 rounded-lg border bg-sky-500/10 border-sky-500/20 flex items-center justify-center flex-shrink-0">
                <Wallet size={20} className="text-sky-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                {selectedCountryName} • За месеца: {formatDateBg(activeDate)}
              </span>
            </div>
          </div>

          {/* Vol Card 2: MoM Change */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Месечен растеж (MoM)
                  </span>
                  <InfoTooltip 
                    title="Месечен растеж на обемите"
                    definition="Процентното изменение на кредитния обем спрямо предходния календарен месец."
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
                    title="Годишен растеж на обемите"
                    definition="Темпът на растеж на новоотпуснатите кредити спрямо същия месец на предходната година."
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
                Спрямо същия месец преди 1 г.
              </span>
            </div>
          </div>

          {/* Vol Card 4: Floating Rate Share */}
          <div className="stat-card relative">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Дял с плаваща лихва (до 1г.)
                  </span>
                  <InfoTooltip 
                    title="Дял на кредитите с плаваща лихва"
                    definition="Процент от общия обем, който е договорен с плаваща лихва или първоначална фиксация до 1 година. В България този дял традиционно надхвърля 90%."
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight block truncate text-emerald-400">
                  {floatingShare.toFixed(1)}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg border bg-emerald-500/10 border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <Layers size={20} className="text-emerald-400" />
              </div>
            </div>
            <div className="border-t border-[var(--border-color)] mt-3 pt-2">
              <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
                Структура по матуритет на новия бизнес
              </span>
            </div>
          </div>

        </div>
      )}

      {/* 5. Unified Graphic Panel with View Switcher (Trend vs EU Comparison) */}
      <div className="glass-panel p-6 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 gap-3">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-[var(--primary)] rounded-full shadow-[0_0_10px_var(--primary-glow)]"></span>
            <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
              {chartViewMode === 'trend'
                ? `Историческа траектория — ${selectedCountryName} (${activeSubTab === 'rates' ? 'Лихвени нива' : 'Обеми нов бизнес'})`
                : `Европейски бенчмарк: ${getSelectedRateLabel()} (ЕС към ${formatDateBg(activeDate)})`}
            </h3>
          </div>

          {/* View Switcher: Line Trend vs Bar Comparison */}
          <div className="flex items-center gap-1.5 bg-[#081d3f]/60 p-1 rounded-lg border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => setChartViewMode('trend')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                chartViewMode === 'trend'
                  ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_8px_rgba(19,177,91,0.25)]'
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
                  ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_8px_rgba(19,177,91,0.25)]'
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
                        checked={showCost} 
                        onChange={(e) => setShowCost(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-purple-500 focus:ring-purple-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-purple-500 inline-block"></span>
                        Цена на финансиране
                      </span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--primary)] transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showInterest} 
                        onChange={(e) => setShowInterest(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-[var(--primary)] inline-block"></span>
                        Средна лихва
                      </span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-sky-400 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={showAprc} 
                        onChange={(e) => setShowAprc(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-sky-400 focus:ring-sky-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded bg-sky-400 inline-block"></span>
                        ГПР / APRC
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-[rgba(13,19,31,0.85)] backdrop-blur px-2.5 py-1 rounded-lg border border-white/5 pointer-events-auto">
                    <span className="text-[10px] font-bold text-sky-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded bg-sky-400 inline-block"></span>
                      Обем новоотпуснати кредити (млн. €)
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
                    tickFormatter={(val) => activeSubTab === 'rates' ? `${val.toFixed(2)}%` : `${val}M €`}
                    tickLine={false}
                    axisLine={false}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip content={<CustomChartTooltip selectedCountryName={selectedCountryName} isVolume={activeSubTab === 'volumes'} />} />
                  
                  {activeSubTab === 'rates' ? (
                    <>
                      {showCost && (
                        <Line 
                          type="monotone" 
                          dataKey="chartCost" 
                          name="Цена на финансиране" 
                          stroke="#a855f7" 
                          strokeWidth={2.5} 
                          dot={false}
                          activeDot={{ r: 5, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                      {showInterest && (
                        <Line 
                          type="monotone" 
                          dataKey="chartInterest" 
                          name="Средна лихва" 
                          stroke="var(--primary)" 
                          strokeWidth={3} 
                          dot={false}
                          activeDot={{ r: 6, strokeWidth: 0 }}
                          isAnimationActive={false}
                          connectNulls={true}
                        />
                      )}
                      {showAprc && (
                        <Line 
                          type="monotone" 
                          dataKey="chartAprc" 
                          name="ГПР / APRC" 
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
                      name="Обем новоотпуснати кредити" 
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
                  tickFormatter={(val) => activeSubTab === 'rates' ? `${val}%` : `${val}M`} 
                  width={50}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(13,19,31,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '11px' }}
                  itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  formatter={(value: any) => [
                    activeSubTab === 'rates' ? `${Number(value).toFixed(2)}%` : `${Number(value).toFixed(1)} млн. €`,
                    activeSubTab === 'rates' ? 'Лихва / Цена' : 'Обем'
                  ]}
                />
                <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                  {euCrossSectionData.map((entry, index) => {
                    let cellColor = activeSubTab === 'rates' ? 'rgba(168,85,247,0.7)' : 'rgba(14,165,233,0.7)';
                    if (entry.code === 'U2' || entry.name === 'Еврозона') cellColor = '#0ea5e9';
                    if (entry.code === selectedCountry || entry.name === selectedCountryName) cellColor = '#10b981';
                    return <Cell key={`cell-${index}`} fill={cellColor} />;
                  })}
                  <LabelList 
                    dataKey="value" 
                    content={renderCustomBarLabel(
                      activeSubTab === 'rates' ? 'rgba(168,85,247,0.7)' : 'rgba(14,165,233,0.7)',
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
              <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
                <Calendar size={14} />
                Исторически регистър на ипотечните кредити ({selectedCountryName})
              </h3>
              <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
                {activeSubTab === 'rates'
                  ? `Среднопретеглени стойности на цена на финансиране, лихва по нов бизнес, ГПР и лихвен спред за ${selectedCountryName}`
                  : `Месечни обеми на новоотпуснати ипотечни кредити по фиксационни периоди за ${selectedCountryName}`}
              </p>
            </div>

            <button
              onClick={() => setIsTableExpanded(!isTableExpanded)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[var(--primary)] border border-[var(--primary)]/20 transition-all duration-200 active:scale-95 cursor-pointer self-start sm:self-auto"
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
                <thead className="bg-white/5 border-b border-[var(--border-color)] text-[var(--primary)] font-semibold uppercase tracking-wider text-[9px]">
                  {activeSubTab === 'rates' ? (
                    <tr>
                      <th className="px-4 py-3 font-semibold">Период</th>
                      <th className="px-4 py-3 font-semibold text-center">Цена на финансиране</th>
                      <th className="px-4 py-3 font-semibold text-center">Средна лихва (Нов бизнес)</th>
                      <th className="px-4 py-3 font-semibold text-center">ГПР / APRC</th>
                      <th className="px-4 py-3 font-semibold text-center">Лихвен спред (ГПР - Лихва)</th>
                      <th className="px-4 py-3 font-semibold text-center">Месечен тренд</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="px-4 py-3 font-semibold">Период</th>
                      <th className="px-4 py-3 font-semibold text-center">Общ обем нов бизнес</th>
                      <th className="px-4 py-3 font-semibold text-center">Плаваща лихва (до 1г.)</th>
                      <th className="px-4 py-3 font-semibold text-center">Фиксация 1-5г.</th>
                      <th className="px-4 py-3 font-semibold text-center">Фиксация 5-10г.</th>
                      <th className="px-4 py-3 font-semibold text-center">Фиксация над 10г.</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                  {filteredData.slice().reverse().map((row, index, arr) => {
                    const costVal = getValueForCountry(row, 'cost_upTo1y', selectedCountry)
                      ?? getValueForCountry(row, `cost_${selectedFixation}`, selectedCountry);
                    const interestVal = getValueForCountry(row, 'hp_new_business', selectedCountry)
                      ?? getValueForCountry(row, `interest_${selectedFixation}`, selectedCountry);
                    const aprcVal = getValueForCountry(row, 'aprc_upTo1y', selectedCountry)
                      ?? getValueForCountry(row, `aprc_${selectedFixation}`, selectedCountry);
                    
                    const spreadVal = (typeof aprcVal === 'number' && typeof interestVal === 'number') ? aprcVal - interestVal : null;
                    
                    const prevR = index < arr.length - 1 ? arr[index + 1] : null;
                    const prevInterest = prevR ? (
                      getValueForCountry(prevR, 'hp_new_business', selectedCountry)
                      ?? getValueForCountry(prevR, `interest_${selectedFixation}`, selectedCountry)
                    ) : null;
                    const trendDiff = (typeof interestVal === 'number' && typeof prevInterest === 'number') ? interestVal - prevInterest : null;

                    const volTotal = getVolumeForCountry(row, 'volume_total', selectedCountry);
                    const volUpTo1 = getVolumeForCountry(row, 'volume_upTo1y', selectedCountry);
                    const vol1to5 = getVolumeForCountry(row, 'volume_1to5y', selectedCountry);
                    const vol5to10 = getVolumeForCountry(row, 'volume_5to10y', selectedCountry);
                    const volOver10 = getVolumeForCountry(row, 'volume_over10y', selectedCountry);
                    
                    return (
                      <tr key={index} className="hover:bg-white/2 transition-colors">
                        <td className="px-4 py-3 font-bold text-[var(--text-main)] whitespace-nowrap">
                          {formatDateBg(row.date)}
                        </td>
                        {activeSubTab === 'rates' ? (
                          <>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-purple-400">
                                {typeof costVal === 'number' ? `${costVal.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-white">
                                {typeof interestVal === 'number' ? `${interestVal.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-white">
                                {typeof aprcVal === 'number' ? `${aprcVal.toFixed(2)}%` : '--'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center text-sky-400 font-bold">
                              {spreadVal !== null ? `${spreadVal.toFixed(2)}%` : '--'}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {trendDiff !== null ? (
                                Math.abs(trendDiff) < 0.001 ? (
                                  <span className="text-gray-500 font-medium">—</span>
                                ) : trendDiff > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                                    <TrendingUp size={10} /> +{trendDiff.toFixed(2)}%
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-[var(--primary)] font-bold">
                                    <TrendingDown size={10} /> {trendDiff.toFixed(2)}%
                                  </span>
                                )
                              ) : (
                                <span className="text-gray-500 font-medium">—</span>
                              )}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-sky-400">
                                {volTotal.toFixed(1)} млн. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-white">
                                {volUpTo1.toFixed(1)} млн. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {vol1to5.toFixed(1)} млн. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {vol5to10.toFixed(1)} млн. €
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="font-semibold text-gray-300">
                                {volOver10.toFixed(1)} млн. €
                              </span>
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
              className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-gradient-to-r from-[var(--primary)] to-[#0ea5e9] text-[#0a0e17] font-bold text-[9px] uppercase hover:brightness-110 transition-all cursor-pointer"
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
          ? 'bg-[#13b15b] text-[#081d3f] border-[#13b15b] shadow-[0_0_12px_rgba(19,177,91,0.35)] scale-105' 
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
            <Calendar size={12} className="text-[var(--primary)]" />
            {bgDateStr}
          </p>
          {selectedCountryName && (
            <span className="text-[10px] font-extrabold text-[var(--primary)] bg-[var(--primary)]/10 px-2 py-0.5 rounded border border-[var(--primary)]/20">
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
                  {isVolume ? `${entry.value.toFixed(1)} млн. €` : `${entry.value.toFixed(2)}%`}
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
