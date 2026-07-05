import React, { useMemo } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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

export default function HouseholdDeposits({ ratesData, onAskAi }: HouseholdDepositsProps) {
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

  // Extract last row for KPIs
  const lastData = processedData.length > 0 ? processedData[processedData.length - 1] : null;
  const prevData = processedData.length > 1 ? processedData[processedData.length - 2] : null;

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
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 40 }}>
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

      {/* KPI Cards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topCards.map((card, idx) => (
          <KpiCard key={idx} data={card} onAskAi={onAskAi} />
        ))}
      </div>

      {/* Main Charts Area: 2x2 Grid cross-sectional */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderCountryChart("Композитен разход", chart1Data, "rgba(168,85,247,0.7)")}
        {renderCountryChart("Депозити до 1 година", chart2Data, "rgba(19,177,91,0.7)")}
        {renderCountryChart("Депозити от 1 до 2 години", chart3Data, "rgba(245,158,11,0.7)")}
        {renderCountryChart("Депозити над 2 години", chart4Data, "rgba(14,165,233,0.7)")}
      </div>
    </div>
  );
}
