import React, { useMemo, useState, useEffect } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { HelpCircle, PiggyBank, CalendarClock, Vault, Layers } from 'lucide-react';
import KpiCard, { type KpiSideData } from './common/KpiCard';

interface HouseholdDepositsProps {
  ratesData: any[];
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>;
  onAskAi: (query: string) => void;
}

// Mock cross-sectional data for 21 countries + Euro area
const generateCountryData = (baseRate: number, volatility: number) => {
  const countries = [
    'Германия', 'Франция', 'Италия', 'Испания', 'Нидерландия', 'Белгия', 
    'Австрия', 'Гърция', 'Португалия', 'Финландия', 'Ирландия', 'Словакия', 
    'Хърватия', 'Литва', 'Словения', 'Латвия', 'Естония', 'Кипър', 
    'Малта', 'Люксембург'
  ];
  
  let data = countries.map(c => ({
    name: c,
    value: Math.max(0, baseRate + (Math.random() * volatility - volatility / 2))
  }));
  
  // Add Euro area (usually around the baseRate)
  data.push({ name: 'Еврозона', value: baseRate });
  
  // Add Bulgaria (make it stand out a bit, maybe slightly lower or higher depending on the metric)
  data.push({ name: 'България', value: baseRate * 0.85 });

  // Sort from lowest to highest
  return data.sort((a, b) => a.value - b.value);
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

const renderCustomLabel = (barColor: string) => (props: any) => {
  const { x, y, width, value, payload } = props;
  if (value === undefined || value === null) return null;

  const val = Number(value);
  const formattedValue = `${val.toFixed(2)}%`;
  
  let badgeBorderColor = barColor;
  if (payload && (payload.name === 'Еврозона' || payload.name === 'EA' || payload.name === 'U2')) {
    badgeBorderColor = '#0ea5e9';
  } else if (payload && (payload.name === 'България' || payload.name === 'BG')) {
    badgeBorderColor = '#10b981';
  }

  const badgeWidth = 32;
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

export default function HouseholdDeposits({ ratesData, onAskAi }: HouseholdDepositsProps) {
  // States for filters
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);

  // Calculate spreads and dynamics inside the component based on the raw 20-year data
  const processedData = useMemo(() => {
    // Data is assumed to be sorted by date ascending
    const activeData = ratesData && ratesData.length > 0 ? ratesData : mockDepositHistory;
    return activeData.map((row) => {
      return {
        ...row,
        displayDate: new Date(row.date).toLocaleDateString('bg-BG', { month: 'short', year: '2-digit' })
      };
    });
  }, [ratesData]);

  // Available dates list
  const dates = useMemo(() => processedData.map(r => r.date), [processedData]);

  // Set active selected date (fallback to latest date if not set or invalid)
  const activeDate = selectedDate && dates.includes(selectedDate)
    ? selectedDate
    : (dates[dates.length - 1] || '');

  // Extract active row for KPIs and charts
  const activeRow = useMemo(() => {
    return processedData.find(r => r.date === activeDate) || processedData[processedData.length - 1] || null;
  }, [processedData, activeDate]);

  // Auto-close country dropdown on click outside
  useEffect(() => {
    if (!isCountryDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.country-select-container')) {
        setIsCountryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isCountryDropdownOpen]);

  // Country code map to Bulgarian names
  const countryNameMap: Record<string, string> = {
    'AT': 'Австрия',
    'BE': 'Белгия',
    'BG': 'България',
    'CY': 'Кипър',
    'DE': 'Германия',
    'EE': 'Естония',
    'ES': 'Испания',
    'FI': 'Финландия',
    'FR': 'Франция',
    'GR': 'Гърция',
    'HR': 'Хърватия',
    'IE': 'Ирландия',
    'IT': 'Италия',
    'LT': 'Литва',
    'LU': 'Люксембург',
    'LV': 'Латвия',
    'MT': 'Малта',
    'NL': 'Нидерландия',
    'PT': 'Португалия',
    'SI': 'Словения',
    'SK': 'Словакия',
    'U2': 'Еврозона',
    'EA': 'Еврозона',
    'България': 'България',
    'Еврозона': 'Еврозона',
    'Германия': 'Германия',
    'Франция': 'Франция',
    'Италия': 'Италия',
    'Испания': 'Испания',
    'Нидерландия': 'Нидерландия',
    'Белгия': 'Белгия',
    'Австрия': 'Австрия',
    'Гърция': 'Гърция',
    'Португалия': 'Португалия',
    'Финландия': 'Финландия',
    'Ирландия': 'Ирландия',
    'Словакия': 'Словакия',
    'Хърватия': 'Хърватия',
    'Литва': 'Литва',
    'Словения': 'Словения',
    'Латвия': 'Латвия',
    'Естония': 'Естония',
    'Кипър': 'Кипър',
    'Малта': 'Малта',
    'Люксембург': 'Люксембург'
  };

  // Extract active row for KPIs (keep named lastData to minimize changes)
  const lastData = activeRow;

  // Find index of active row in processedData
  const activeIndex = useMemo(() => {
    if (!activeRow) return -1;
    return processedData.findIndex(r => r.date === activeRow.date);
  }, [processedData, activeRow]);

  // Extract previous row for relative changes
  const prevData = useMemo(() => {
    if (activeIndex <= 0) return null;
    return processedData[activeIndex - 1];
  }, [processedData, activeIndex]);

  // Helper to extract a single rate value (preferring BG, then U2/EA, then raw key)
  const getRateValue = (row: any, key: string): number | undefined => {
    if (!row) return undefined;
    if (row[`${key}_BG`] !== undefined) return row[`${key}_BG`];
    if (row[`${key}_България`] !== undefined) return row[`${key}_България`];
    if (row[`${key}_bg`] !== undefined) return row[`${key}_bg`];
    if (row[`${key}_U2`] !== undefined) return row[`${key}_U2`];
    if (row[`${key}_Еврозона`] !== undefined) return row[`${key}_Еврозона`];
    if (row[key] !== undefined) return row[key];
    return undefined;
  };

  // Helper to extract country series from row for cross-sectional comparison
  const getCountryDataList = (key: string, baseRateDefault: number): { name: string; value: number }[] => {
    if (!lastData) return [];
    const prefix = `${key}_`;
    const dataMap = new Map<string, number>();

    Object.keys(lastData).forEach(k => {
      if (k.startsWith(prefix)) {
        const codeOrName = k.replace(prefix, '');
        const bulgarianName = countryNameMap[codeOrName] || codeOrName;
        if (bulgarianName && 
            !bulgarianName.startsWith('_') && 
            bulgarianName !== 'date' &&
            !bulgarianName.includes('EMPTY') &&
            !bulgarianName.includes('empty') &&
            codeOrName.length >= 2) {
          const val = parseFloat(lastData[k]);
          if (!isNaN(val)) {
            dataMap.set(bulgarianName, val);
          }
        }
      }
    });

    const data = Array.from(dataMap.entries()).map(([name, value]) => ({ name, value }));

    if (data.length > 0) {
      return data.sort((a, b) => a.value - b.value);
    }

    return generateCountryData(getRateValue(lastData, key) || baseRateDefault, 1.5);
  };

  const getChangeBadge = (current?: number, previous?: number) => {
    if (current === undefined || previous === undefined || isNaN(current) || isNaN(previous)) return {};
    const diff = current - previous;
    if (Math.abs(diff) < 0.001) return {};
    return {
      changeText: `${diff > 0 ? '+' : ''}${diff.toFixed(2)}%`,
      changeDirection: diff > 0 ? 'up' as const : 'down' as const
    };
  };

  const displayDateStr = lastData ? new Date(lastData.date).toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

  // Extract rates for cards
  const currentComposite = getRateValue(lastData, 'composite');
  const previousComposite = getRateValue(prevData, 'composite');
  const currentUpTo1y = getRateValue(lastData, 'upTo1y');
  const previousUpTo1y = getRateValue(prevData, 'upTo1y');
  const currentOver1y = getRateValue(lastData, 'over1y');
  const previousOver1y = getRateValue(prevData, 'over1y');
  const currentOver2y = getRateValue(lastData, 'over2y');
  const previousOver2y = getRateValue(prevData, 'over2y');

  const topCards: KpiSideData[] = [
    {
      title: "Композитен разход (Депозити)",
      value: currentComposite !== undefined ? `${currentComposite.toFixed(2)}%` : '-',
      period: `Към ${displayDateStr}`,
      icon: <Layers size={20} />,
      bgClass: "bg-[rgba(168,85,247,0.07)] text-purple-400 border-[rgba(168,85,247,0.2)]",
      infoText: "Смесен (композитен) разход за депозити на домакинствата.",
      onAskAiQuery: "Какво представлява композитният разход за депозити?",
      ...getChangeBadge(currentComposite, previousComposite)
    },
    {
      title: "Срочни депозити (до 1 г.)",
      value: currentUpTo1y !== undefined ? `${currentUpTo1y.toFixed(2)}%` : '-',
      period: `Към ${displayDateStr}`,
      icon: <PiggyBank size={20} />,
      bgClass: "bg-[rgba(19,177,91,0.07)] text-[var(--primary)] border-[rgba(19,177,91,0.2)]",
      infoText: "Средният лихвен процент за домакинства по депозити с договорен матуритет до 1 година.",
      onAskAiQuery: "Каква е тенденцията при срочните депозити до 1 година?",
      ...getChangeBadge(currentUpTo1y, previousUpTo1y)
    },
    {
      title: "Срочни депозити (от 1 до 2 г.)",
      value: currentOver1y !== undefined ? `${currentOver1y.toFixed(2)}%` : '-',
      period: `Към ${displayDateStr}`,
      icon: <CalendarClock size={20} />,
      bgClass: "bg-[rgba(245,158,11,0.07)] text-amber-500 border-[rgba(245,158,11,0.2)]",
      infoText: "Средният лихвен процент за домакинства по депозити с матуритет между 1 и 2 години.",
      onAskAiQuery: "Как се движат лихвите по депозитите между 1 и 2 години?",
      ...getChangeBadge(currentOver1y, previousOver1y)
    },
    {
      title: "Срочни депозити (над 2 г.)",
      value: currentOver2y !== undefined ? `${currentOver2y.toFixed(2)}%` : '-',
      period: `Към ${displayDateStr}`,
      icon: <Vault size={20} />,
      bgClass: "bg-[rgba(14,165,233,0.07)] text-sky-400 border-[rgba(14,165,233,0.2)]",
      infoText: "Средният лихвен процент за домакинства по дългосрочни депозити с матуритет над 2 години.",
      onAskAiQuery: "Как се движат лихвите по депозитите над 2 години?",
      ...getChangeBadge(currentOver2y, previousOver2y)
    }
  ];

  // Generate cross-sectional data for the 4 charts from the actual records
  const chart1Data = useMemo(() => getCountryDataList('composite', 2.5), [lastData]);
  const chart2Data = useMemo(() => getCountryDataList('upTo1y', 3.1), [lastData]);
  const chart3Data = useMemo(() => getCountryDataList('over1y', 3.3), [lastData]);
  const chart4Data = useMemo(() => getCountryDataList('over2y', 3.5), [lastData]);

  // Dynamic lists of unique countries
  const allCountries = useMemo(() => {
    const countriesSet = new Set<string>();
    [chart1Data, chart2Data, chart3Data, chart4Data].forEach(series => {
      series.forEach(item => {
        if (item.name) countriesSet.add(item.name);
      });
    });
    return Array.from(countriesSet).sort((a, b) => a.localeCompare(b, 'bg'));
  }, [chart1Data, chart2Data, chart3Data, chart4Data]);

  // Filtered datasets for rendering in charts
  const filteredChart1Data = useMemo(() => {
    if (selectedCountries.length === 0) return chart1Data;
    return chart1Data.filter(item => selectedCountries.includes(item.name));
  }, [chart1Data, selectedCountries]);

  const filteredChart2Data = useMemo(() => {
    if (selectedCountries.length === 0) return chart2Data;
    return chart2Data.filter(item => selectedCountries.includes(item.name));
  }, [chart2Data, selectedCountries]);

  const filteredChart3Data = useMemo(() => {
    if (selectedCountries.length === 0) return chart3Data;
    return chart3Data.filter(item => selectedCountries.includes(item.name));
  }, [chart3Data, selectedCountries]);

  const filteredChart4Data = useMemo(() => {
    if (selectedCountries.length === 0) return chart4Data;
    return chart4Data.filter(item => selectedCountries.includes(item.name));
  }, [chart4Data, selectedCountries]);

  const renderCountryChart = (title: string, data: any[], color: string) => (
    <div className="glass-panel p-4 flex flex-col h-[320px]">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#ffffff' }}>
          <span className="w-1.5 h-3 bg-white/50 rounded-full"></span>
          {title}
        </h3>
        <button onClick={() => onAskAi(`Анализирай разпределението по държави за ${title}`)} className="text-gray-400 hover:text-white transition-colors">
          <HelpCircle size={14} />
        </button>
      </div>
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 25, right: 20, left: 0, bottom: 40 }}>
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
              tickFormatter={(val) => `${val}%`} 
              width={50}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: 'rgba(13,19,31,0.9)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '11px' }}
              itemStyle={{ color: '#fff', fontWeight: 'bold' }}
              cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              formatter={(value: any) => [`${Number(value).toFixed(2)}%`, 'Лихва']}
            />
            <Bar dataKey="value" radius={[2, 2, 0, 0]}>
              {data.map((entry, index) => {
                let cellColor = color; // default
                if (entry.name === 'Еврозона') cellColor = '#0ea5e9'; // sky blue for euro area
                if (entry.name === 'България') cellColor = '#10b981'; // emerald green for bg
                return <Cell key={`cell-${index}`} fill={cellColor} />;
              })}
              <LabelList dataKey="value" content={renderCustomLabel(color)} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* Title Header */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0" style={{ color: '#ffffff' }}>
              Лихвени проценти по депозити
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Анализ на лихвените нива по депозити на домакинствата в България и ЕС
            </p>
          </div>
        </div>
      </div>

      {/* Контролен панел с филтри */}
      <div className="glass-panel grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border border-white/5 relative z-30">
        {/* Избор на период */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300">
            Избор на период (Месец/Година)
          </span>
          <div className="relative">
            <select
              value={activeDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] outline-none transition-all duration-300 text-sm font-semibold cursor-pointer appearance-none pr-10"
              style={{ colorScheme: 'dark' }}
            >
              {processedData.map((row) => {
                const dateLabel = new Date(row.date).toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
                return (
                  <option key={row.date} value={row.date} className="bg-[#081d3f] text-white">
                    {dateLabel}
                  </option>
                );
              })}
            </select>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
              ▼
            </div>
          </div>
        </div>

        {/* Избор на държави */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-300">
            Филтър по държави
          </span>
          <div className="relative country-select-container">
            <button
              type="button"
              onClick={() => setIsCountryDropdownOpen(!isCountryDropdownOpen)}
              className="w-full flex items-center justify-between bg-[#081d3f]/60 text-white rounded-lg border border-white/10 p-2.5 hover:border-[var(--primary)] focus:border-[var(--primary)] outline-none transition-all duration-300 text-sm font-semibold cursor-pointer text-left"
            >
              <span className="truncate">
                {selectedCountries.length === 0 
                  ? `Всички държави (${allCountries.length})` 
                  : `Избрани: ${selectedCountries.length} държави`}
              </span>
              <span className="text-gray-400 text-xs ml-2 flex-shrink-0">
                {isCountryDropdownOpen ? '▲' : '▼'}
              </span>
            </button>

            {isCountryDropdownOpen && (
              <div className="absolute left-0 right-0 mt-2 bg-[#0d131f] border border-white/10 rounded-lg shadow-2xl z-50 p-2.5">
                <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCountries([])}
                      className="text-[10px] bg-white/5 hover:bg-white/10 text-white px-2.5 py-1 rounded transition-colors font-bold"
                    >
                      Всички ({allCountries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCountries(['България', 'Еврозона'])}
                      className="text-[10px] bg-[var(--primary)]/10 hover:bg-[var(--primary)]/20 text-[var(--primary)] px-2.5 py-1 rounded transition-colors font-bold border border-[var(--primary)]/25"
                    >
                      България и Еврозона
                    </button>
                  </div>
                  {selectedCountries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedCountries([])}
                      className="text-[10px] text-red-400 hover:text-red-300 font-bold"
                    >
                      Изчисти
                    </button>
                  )}
                </div>
                
                {/* Списък с държави */}
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {allCountries.map((country) => {
                    const isChecked = selectedCountries.includes(country);
                    return (
                      <label 
                        key={country}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs transition-colors duration-150 ${
                          isChecked 
                            ? 'bg-[var(--primary)]/10 text-white font-semibold border border-[var(--primary)]/20' 
                            : 'text-gray-300 hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setSelectedCountries(prev => 
                              prev.includes(country) 
                                ? prev.filter(c => c !== country) 
                                : [...prev, country]
                            );
                          }}
                          className="accent-[var(--primary)] cursor-pointer w-3.5 h-3.5 rounded"
                        />
                        <span className="truncate">{country}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topCards.map((card, idx) => (
          <KpiCard key={idx} data={card} onAskAi={onAskAi} />
        ))}
      </div>

      {/* Main Charts Area: 2x2 Grid cross-sectional */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderCountryChart("Композитен разход", filteredChart1Data, "rgba(168,85,247,0.7)")}
        {renderCountryChart("Депозити до 1 година", filteredChart2Data, "rgba(19,177,91,0.7)")}
        {renderCountryChart("Депозити от 1 до 2 години", filteredChart3Data, "rgba(245,158,11,0.7)")}
        {renderCountryChart("Депозити над 2 години", filteredChart4Data, "rgba(14,165,233,0.7)")}
      </div>
    </div>
  );
}
