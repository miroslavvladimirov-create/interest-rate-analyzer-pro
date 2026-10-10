import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Landmark, Info, Sparkles, Calendar, AlertCircle, TrendingUp, TrendingDown, Coins, Globe } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';

// Authentic/Realistic Mortgage interest rates and APRC history (ECB / BNB statistics)
const mockMortgageHistory = [
  { 
    date: '2024-01-15', 
    interest_upTo1y: 2.58, aprc_upTo1y: 2.86, cost_upTo1y: 2.68,
    interest_1to5y: 3.25, aprc_1to5y: 3.55, cost_1to5y: 3.35,
    interest_5to10y: 3.82, aprc_5to10y: 4.15, cost_5to10y: 3.92,
    interest_over10y: 4.45, aprc_over10y: 4.85, cost_over10y: 4.55
  },
  { 
    date: '2024-03-15', 
    interest_upTo1y: 2.56, aprc_upTo1y: 2.84, cost_upTo1y: 2.66,
    interest_1to5y: 3.22, aprc_1to5y: 3.52, cost_1to5y: 3.32,
    interest_5to10y: 3.79, aprc_5to10y: 4.11, cost_5to10y: 3.89,
    interest_over10y: 4.40, aprc_over10y: 4.79, cost_over10y: 4.50
  },
  { 
    date: '2024-06-15', 
    interest_upTo1y: 2.54, aprc_upTo1y: 2.82, cost_upTo1y: 2.64,
    interest_1to5y: 3.20, aprc_1to5y: 3.48, cost_1to5y: 3.30,
    interest_5to10y: 3.75, aprc_5to10y: 4.08, cost_5to10y: 3.85,
    interest_over10y: 4.38, aprc_over10y: 4.76, cost_over10y: 4.48
  },
  { 
    date: '2024-09-15', 
    interest_upTo1y: 2.52, aprc_upTo1y: 2.80, cost_upTo1y: 2.62,
    interest_1to5y: 3.16, aprc_1to5y: 3.44, cost_1to5y: 3.26,
    interest_5to10y: 3.70, aprc_5to10y: 4.02, cost_5to10y: 3.80,
    interest_over10y: 4.30, aprc_over10y: 4.68, cost_over10y: 4.40
  },
  { 
    date: '2024-12-15', 
    interest_upTo1y: 2.51, aprc_upTo1y: 2.78, cost_upTo1y: 2.61,
    interest_1to5y: 3.12, aprc_1to5y: 3.39, cost_1to5y: 3.22,
    interest_5to10y: 3.68, aprc_5to10y: 3.98, cost_5to10y: 3.78,
    interest_over10y: 4.25, aprc_over10y: 4.62, cost_over10y: 4.35
  },
  { 
    date: '2025-02-15', 
    interest_upTo1y: 2.49, aprc_upTo1y: 2.75, cost_upTo1y: 2.59,
    interest_1to5y: 3.08, aprc_1to5y: 3.35, cost_1to5y: 3.18,
    interest_5to10y: 3.64, aprc_5to10y: 3.93, cost_5to10y: 3.74,
    interest_over10y: 4.20, aprc_over10y: 4.56, cost_over10y: 4.30
  },
  { 
    date: '2025-04-15', 
    interest_upTo1y: 2.47, aprc_upTo1y: 2.73, cost_upTo1y: 2.57,
    interest_1to5y: 3.02, aprc_1to5y: 3.29, cost_1to5y: 3.12,
    interest_5to10y: 3.58, aprc_5to10y: 3.86, cost_5to10y: 3.68,
    interest_over10y: 4.12, aprc_over10y: 4.47, cost_over10y: 4.22
  },
  { 
    date: '2025-06-15', 
    interest_upTo1y: 2.48, aprc_upTo1y: 2.74, cost_upTo1y: 2.58,
    interest_1to5y: 3.05, aprc_1to5y: 3.31, cost_1to5y: 3.15,
    interest_5to10y: 3.60, aprc_5to10y: 3.89, cost_5to10y: 3.70,
    interest_over10y: 4.15, aprc_over10y: 4.51, cost_over10y: 4.25
  },
  { 
    date: '2025-09-15', 
    interest_upTo1y: 2.50, aprc_upTo1y: 2.76, cost_upTo1y: 2.60,
    interest_1to5y: 3.10, aprc_1to5y: 3.36, cost_1to5y: 3.20,
    interest_5to10y: 3.65, aprc_5to10y: 3.95, cost_5to10y: 3.75,
    interest_over10y: 4.20, aprc_over10y: 4.58, cost_over10y: 4.30
  },
  { 
    date: '2025-12-15', 
    interest_upTo1y: 2.52, aprc_upTo1y: 2.79, cost_upTo1y: 2.62,
    interest_1to5y: 3.15, aprc_1to5y: 3.42, cost_1to5y: 3.25,
    interest_5to10y: 3.70, aprc_5to10y: 4.02, cost_5to10y: 3.80,
    interest_over10y: 4.28, aprc_over10y: 4.65, cost_over10y: 4.38
  },
  { 
    date: '2026-06-17', 
    interest_upTo1y: 2.62, aprc_upTo1y: 2.91, cost_upTo1y: 2.72,
    interest_1to5y: 3.35, aprc_1to5y: 3.65, cost_1to5y: 3.45,
    interest_5to10y: 3.95, aprc_5to10y: 4.28, cost_5to10y: 4.05,
    interest_over10y: 4.55, aprc_over10y: 4.95, cost_over10y: 4.65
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
  const [selectedFixation, setSelectedFixation] = useState<FixationKey>('upTo1y');

  // Filters for Country and Date
  const [selectedCountry, setSelectedCountry] = useState<string>('BG');
  const [selectedDate, setSelectedDate] = useState<string>('');

  const displayData = ratesData.length > 0 ? ratesData : mockMortgageHistory;

  // Filter states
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

  // Available unique dates sorted newest first
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(displayData.map((d: any) => d.date))).filter(Boolean) as string[];
    return dates.sort((a, b) => b.localeCompare(a));
  }, [displayData]);

  // Selected date or default to latest
  const activeDate = selectedDate && availableDates.includes(selectedDate)
    ? selectedDate
    : (availableDates[0] || '');

  // Active record for KPIs
  const activeRow = useMemo(() => {
    if (!activeDate) return displayData[displayData.length - 1] || null;
    return displayData.find((d: any) => d.date === activeDate) || displayData[displayData.length - 1] || null;
  }, [displayData, activeDate]);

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

  // KPI Card 1: Cost of Borrowing
  const currentCost = useMemo(() => {
    return getValueForCountry(activeRow, 'cost_upTo1y', selectedCountry)
      ?? getValueForCountry(activeRow, `cost_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  // KPI Card 2: Average New Business Rate
  const currentNewBusiness = useMemo(() => {
    return getValueForCountry(activeRow, 'hp_new_business', selectedCountry)
      ?? getValueForCountry(activeRow, `interest_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  // KPI Card 3: Fixation period rate
  const currentFixationRate = useMemo(() => {
    return getValueForCountry(activeRow, `interest_${selectedFixation}`, selectedCountry)
      ?? getValueForCountry(activeRow, 'hp_new_business', selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  // KPI Card 4: APRC (ГПР)
  const currentAprc = useMemo(() => {
    return getValueForCountry(activeRow, 'aprc_upTo1y', selectedCountry)
      ?? getValueForCountry(activeRow, `aprc_${selectedFixation}`, selectedCountry);
  }, [activeRow, selectedCountry, selectedFixation]);

  // Filter data based on selected timeframe
  const getFilteredData = () => {
    if (displayData.length === 0) return [];
    if (timeframe === 'all') return displayData;

    const now = new Date('2026-06-19T00:00:00Z');
    let cutoffYear = now.getFullYear();

    if (timeframe === '1y') cutoffYear -= 1;
    else if (timeframe === '3y') cutoffYear -= 3;

    const cutoffDateStr = `${cutoffYear}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    return displayData.filter(item => item.date >= cutoffDateStr);
  };

  const filteredData = getFilteredData();

  // Helper to format date string to Bulgarian format (DD.MM.YYYY)
  const formatDateBg = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }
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

  // Data formatted specifically for the selected country for the Recharts LineChart
  const chartData = useMemo(() => {
    return filteredData.map(row => {
      const cost = getValueForCountry(row, 'cost_upTo1y', selectedCountry)
        ?? getValueForCountry(row, `cost_${selectedFixation}`, selectedCountry);
      const interest = getValueForCountry(row, `interest_${selectedFixation}`, selectedCountry)
        ?? getValueForCountry(row, 'hp_new_business', selectedCountry);
      const aprc = getValueForCountry(row, 'aprc_upTo1y', selectedCountry)
        ?? getValueForCountry(row, `aprc_${selectedFixation}`, selectedCountry);

      return {
        ...row,
        chartCost: cost,
        chartInterest: interest,
        chartAprc: aprc
      };
    });
  }, [filteredData, selectedCountry, selectedFixation]);

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* Title Header */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0">
              Индикатори за ипотечни кредити за домакинства
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Официални статистически данни от Европейската централна банка (ЕЦБ / ECB Data Portal)
            </p>
          </div>
        </div>

        {usingMock && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-full text-[10px] font-semibold">
            <AlertCircle size={12} />
            <span>Демонстрационни данни. Можете да качите реални данни от „Администрация“.</span>
          </div>
        )}
      </div>

      {/* Контролен панел с филтри (Държава и Месец) — НАД ЧЕТИРИТЕ КАРТИ */}
      <div className="glass-panel grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border border-white/5 relative z-30">
        
        {/* Филтър за държава */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Globe size={13} className="text-[var(--primary)]" />
            Избор на държава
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
            Избор на конкретен месец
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

      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Цена на ипотечното финансиране (Cost of Borrowing) */}
        <div className="stat-card relative">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 mr-1">
              <div className="flex flex-col mb-1.5">
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Цена на ипотечното финансиране (Cost of Borrowing)
                  </span>
                  <InfoTooltip 
                    title="Цена на финансиране"
                    definition="Общият претеглен лихвен процент по жилищни кредити за новоотпуснати обеми, съгласуван с дефиницията на ЕЦБ за цена на финансиране за домакинствата."
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-[9px] text-[var(--text-muted)] opacity-85 block italic mt-0.5 leading-normal">
                  (Cost of borrowing for households for house purchase)
                </span>
              </div>
              <span className="text-2xl font-extrabold tracking-tight block truncate text-purple-400">
                {typeof currentCost === 'number' 
                  ? `${currentCost.toFixed(2)}%` 
                  : '--%'}
              </span>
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
                  Средна ипотечна лихва (нов бизнес)
                </span>
                <InfoTooltip 
                  title="Средна ипотечна лихва (Нов бизнес)"
                  definition="Средният претеглен лихвен процент по изплатените жилищни кредити за съответния месец, съгласно класификацията на ЕЦБ/MIR."
                  onAskAi={onAskAi}
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight block truncate text-[var(--primary)]">
                {typeof currentNewBusiness === 'number' 
                  ? `${currentNewBusiness.toFixed(2)}%` 
                  : '--%'}
              </span>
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
          {/* Top Half */}
          <div className="p-5 flex-1">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    Ипотечни кредити с фиксация до:
                  </span>
                  <InfoTooltip 
                    title="Срочност на фиксация"
                    definition="Периодът, за който първоначалният лихвен процент е гарантирано фиксиран. В България най-големият дял са кредитите с плаваща лихва (фиксация до 1 г.)."
                    onAskAi={onAskAi}
                  />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-extrabold tracking-tight block truncate text-emerald-400 capitalize">
                    {getFixationLabel(selectedFixation)}:
                  </span>
                  <span className="text-xl font-extrabold text-white">
                    {typeof currentFixationRate === 'number' ? `${currentFixationRate.toFixed(2)}%` : '--%'}
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-lg border bg-emerald-500/10 border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <Calendar size={20} className="text-emerald-400" />
              </div>
            </div>
            <div className="mt-1.5">
              <span className="text-[9px] text-[var(--text-muted)] block font-medium">
                {selectedCountryName} • Изберете период на фиксация
              </span>
            </div>
          </div>
          
          {/* Bottom Half: Split Segmented Row */}
          <div className="bg-white/2 border-t border-[var(--border-color)] px-3 py-2 flex items-center justify-between gap-1">
            {(['upTo1y', '1to5y', '5to10y', 'over10y'] as const).map((fix) => (
              <button
                key={fix}
                onClick={() => setSelectedFixation(fix)}
                className={`flex-1 text-[10px] font-bold py-1.5 rounded transition-all duration-150 active:scale-95 cursor-pointer text-center whitespace-nowrap ${
                  selectedFixation === fix
                    ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_8px_rgba(19,177,91,0.25)]'
                    : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
                }`}
              >
                {fix === 'upTo1y' ? 'до 1 г.' : (fix === '1to5y' ? '1 - 5 г.' : (fix === '5to10y' ? '5 - 10 г.' : 'над 10 г.'))}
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
                  Годишен процент на разходите (ГПР / APRC)
                </span>
                <InfoTooltip 
                  title="ГПР (Годишен Процент на Разходите)"
                  definition="Пълната цена на кредита за потребителя, изразена като годишен процент, включваща лихва, такси, комисиони и застраховки."
                  onAskAi={onAskAi}
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight block truncate text-sky-400">
                {typeof currentAprc === 'number' 
                  ? `${currentAprc.toFixed(2)}%` 
                  : '--%'}
              </span>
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

      {/* Chart Card */}
      <div className="glass-panel p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 flex-shrink-0">
          <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
            <span className="w-1.5 h-4 bg-[var(--primary)] rounded-full shadow-[0_0_10px_var(--primary-glow)]"></span>
            Историческа траектория по данни на ЕЦБ — {selectedCountryName}
          </h3>
          <div className="flex items-center gap-2">
            {loading && (
              <span className="text-[9px] text-[var(--primary)] font-semibold uppercase animate-pulse">
                Синхронизиране...
              </span>
            )}
            <span className="text-[10px] bg-white/5 text-[var(--text-muted)] px-3 py-1 rounded-full font-semibold uppercase tracking-wider">
              Фиксация: {getFixationLabel(selectedFixation)}
            </span>
          </div>
        </div>

        {/* Dynamic Display Area */}
        <div className="h-[320px] w-full min-h-0 relative">
            {/* Floating controls directly on the chart */}
            <div className="absolute top-0 left-12 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
              {/* Checkboxes (aligned left) */}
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

              {/* Timeframe buttons (aligned right) */}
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
                  tickFormatter={(val) => `${val.toFixed(2)}%`}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                />
                <Tooltip content={<CustomChartTooltip selectedCountryName={selectedCountryName} />} />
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
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] italic font-medium">
            Източник: ECB Data Portal ({selectedCountryName});
          </div>
      </div>

      {/* Dynamic 2-Paragraph Report Panel */}
      <AiAnalysisPanel data={displayData} type="mortgages" />

      {/* Historical Table & Spread Analyzer */}
      {filteredData.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in">
          <div className="mb-4">
            <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
              <Calendar size={14} />
              Исторически регистър на ипотечните лихви (ЕЦБ — {selectedCountryName})
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
              Списък със среднопретеглени стойности на цена на финансиране, лихва по нов бизнес, ГПР и лихвен спред за {selectedCountryName}
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
              <thead className="bg-white/5 border-b border-[var(--border-color)] text-[var(--primary)] font-semibold uppercase tracking-wider text-[9px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Период</th>
                  <th className="px-4 py-3 font-semibold text-center">Цена на финансиране</th>
                  <th className="px-4 py-3 font-semibold text-center">Средна лихва (Нов бизнес)</th>
                  <th className="px-4 py-3 font-semibold text-center">ГПР / APRC</th>
                  <th className="px-4 py-3 font-semibold text-center">Лихвен спред (ГПР - Лихва)</th>
                  <th className="px-4 py-3 font-semibold text-center">Тренд (Спрямо предходен месец)</th>
                </tr>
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
                  
                  const prevRow = index < arr.length - 1 ? arr[index + 1] : null;
                  const prevInterest = prevRow ? (
                    getValueForCountry(prevRow, 'hp_new_business', selectedCountry)
                    ?? getValueForCountry(prevRow, `interest_${selectedFixation}`, selectedCountry)
                  ) : null;
                  const trendDiff = (typeof interestVal === 'number' && typeof prevInterest === 'number') ? interestVal - prevInterest : null;
                  
                  return (
                    <tr key={index} className="hover:bg-white/2 transition-colors">
                      <td className="px-4 py-3 font-bold text-[var(--text-main)] whitespace-nowrap">
                        {formatDateBg(row.date)}
                      </td>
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
const CustomChartTooltip = ({ active, payload, selectedCountryName }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const parts = data.date.split('-');
    const bgDateStr = parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : data.date;

    return (
      <div className="bg-[rgba(10,14,23,0.9)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md space-y-2">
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
                  {entry.value.toFixed(2)}%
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
