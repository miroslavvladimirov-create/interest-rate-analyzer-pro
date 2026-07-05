import { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell
} from 'recharts';
import { Home, ShoppingBag, Handshake, Landmark, Wallet } from 'lucide-react';
import KpiCard, { type KpiSideData } from './common/KpiCard';
import AiAnalysisPanel from './common/AiAnalysisPanel';

import { useTranslation } from 'react-i18next';

export default function Dashboard({ onAskAi }: { onAskAi?: (query: string) => void }) {
  const { t } = useTranslation();

  // Monthly Volumes Mock Data
  const mockMonthlyVolumes = [
    { name: `${t('dashboard.months.jan')} 2025`, volume: 10450200 },
    { name: `${t('dashboard.months.apr')} 2025`, volume: 12180400 },
    { name: `${t('dashboard.months.jul')} 2025`, volume: 15620900 },
    { name: `${t('dashboard.months.aug')} 2025`, volume: 22840705 },
    { name: `${t('dashboard.months.jan')} 2026`, volume: 17350200 },
  ];

  // Bank Market Share Mock Data
  const mockBankShare = [
    { name: `${t('dashboard.banks.dsk')} (37.2%)`, value: 37.2, color: '#081d3f' },
    { name: `${t('dashboard.banks.ubb')} (27.2%)`, value: 27.2, color: '#13b15b' },
    { name: `${t('dashboard.banks.postbank')} (17.2%)`, value: 17.2, color: '#1d4ed8' },
    { name: `${t('dashboard.banks.unicredit')} (11.2%)`, value: 11.2, color: '#0ea5e9' },
    { name: `${t('dashboard.banks.allianz')} (5.1%)`, value: 5.1, color: '#10b981' },
    { name: `${t('dashboard.banks.others')} (2.1%)`, value: 2.1, color: '#64748b' },
  ];
  // Toggle active segment for 3D flipping cards ('mortgage' | 'consumer')
  const [panelType, setPanelType] = useState<'mortgage' | 'consumer'>('mortgage');
  const [selectedCountry, setSelectedCountry] = useState('България');

  const formatEuro = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(value).replace('EUR', '€');
  };

  // Structured KPI Data mapping for Front (Mortgages) and Back (Consumer)
  const mortgageCards: KpiSideData[] = [
    {
      title: t('dashboard.kpi.mortgage_volume'),
      value: "51.21 млн. €",
      period: "16.10.2024 - 15.01.2026",
      icon: <Wallet size={20} />,
      bgClass: "bg-[rgba(19,177,91,0.07)] text-[var(--primary)] border-[rgba(19,177,91,0.2)]",
      infoText: "Общата сума на всички одобрени и отпуснати ипотечни кредити за периода.",
      onAskAiQuery: "Каква е методологията на ЕЦБ/БНБ за изчисляване на общия обем на новоотпуснати кредити?",
      changeText: "+4,2%",
      changeDirection: "up",
      changeColorClass: "text-[var(--primary)] bg-[var(--primary)]/10"
    },
    {
      title: t('dashboard.kpi.mortgage_deals'),
      value: `500 ${t('dashboard.kpi.deals')}`,
      period: "16.10.2024 - 15.01.2026",
      icon: <Handshake size={20} />,
      bgClass: "bg-[rgba(19,177,91,0.07)] text-[var(--primary)] border-[rgba(19,177,91,0.2)]",
      infoText: "Броят на сключените договори за жилищни кредити в разглеждания диапазон.",
      onAskAiQuery: "Как се отчитат и класифицират кредитните сделки и договори в банковата статистика?",
      changeText: "+24",
      changeDirection: "up",
      changeColorClass: "text-[var(--primary)] bg-[var(--primary)]/10"
    },
    {
      title: t('dashboard.kpi.mortgage_rate'),
      value: "2,62%",
      period: "Среднопретеглена лихва",
      icon: <Landmark size={20} />,
      bgClass: "bg-[rgba(19,177,91,0.07)] text-[var(--primary)] border-[rgba(19,177,91,0.2)]",
      infoText: "Среднопретегленият договорен лихвен процент по жилищни кредити (AAR).",
      onAskAiQuery: "Каква е методологията за изчисляване на среднопретегления лихвен процент по кредитите (AAR - Annualized Agreed Rate)?",
      changeText: "-0,08%",
      changeDirection: "down",
      changeColorClass: "text-[var(--primary)] bg-[var(--primary)]/10"
    },
    {
      title: t('dashboard.kpi.mortgage_apr'),
      value: "2,91%",
      period: "Пълни средни разходи",
      icon: <Home size={20} />,
      bgClass: "bg-[rgba(19,177,91,0.07)] text-[var(--primary)] border-[rgba(19,177,91,0.2)]",
      infoText: "Годишният процент на разходите за жилищни кредити, включително таксите.",
      onAskAiQuery: "Какво е ГПР (Годишен процент на разходите) и кои такси и застраховки се включват в неговата формула?",
      changeText: "-0,11%",
      changeDirection: "down",
      changeColorClass: "text-[var(--primary)] bg-[var(--primary)]/10"
    }
  ];

  const consumerCards: KpiSideData[] = [
    {
      title: t('dashboard.kpi.consumer_volume'),
      value: "6.22 млн. €",
      period: "16.10.2024 - 15.01.2026",
      icon: <ShoppingBag size={20} />,
      bgClass: "bg-[rgba(99,102,241,0.07)] text-indigo-400 border-[rgba(99,102,241,0.2)]",
      infoText: "Общата сума на всички потребителски кредити, отпуснати за периода.",
      onAskAiQuery: "Каква е методологията на ЕЦБ/БНБ за изчисляване на общия обем на новоотпуснати кредити?",
      changeText: "+2,8%",
      changeDirection: "up",
      changeColorClass: "text-[var(--primary)] bg-[var(--primary)]/10"
    },
    {
      title: t('dashboard.kpi.consumer_deals'),
      value: `219 ${t('dashboard.kpi.deals')}`,
      period: "16.10.2024 - 15.01.2026",
      icon: <Handshake size={20} />,
      bgClass: "bg-[rgba(99,102,241,0.07)] text-indigo-400 border-[rgba(99,102,241,0.2)]",
      infoText: "Броят на сключените договори за потребителски кредити в разглеждания диапазон.",
      onAskAiQuery: "Как се отчитат и класифицират кредитните сделки и договори в банковата статистика?",
      changeText: "-8",
      changeDirection: "down",
      changeColorClass: "text-amber-500 bg-amber-500/10"
    },
    {
      title: t('dashboard.kpi.consumer_rate'),
      value: "7,50%",
      period: "Среднопретеглена лихва",
      icon: <Landmark size={20} />,
      bgClass: "bg-[rgba(99,102,241,0.07)] text-indigo-400 border-[rgba(99,102,241,0.2)]",
      infoText: "Среднопретегленият договорен лихвен процент по потребителски кредити (AAR).",
      onAskAiQuery: "Каква е методологията за изчисляване на среднопретегления лихвен процент по кредитите (AAR - Annualized Agreed Rate)?",
      changeText: "+0,12%",
      changeDirection: "up",
      changeColorClass: "text-amber-500 bg-amber-500/10"
    },
    {
      title: t('dashboard.kpi.consumer_apr'),
      value: "8,50%",
      period: "Пълни средни разходи",
      icon: <ShoppingBag size={20} />,
      bgClass: "bg-[rgba(99,102,241,0.07)] text-indigo-400 border-[rgba(99,102,241,0.2)]",
      infoText: "Годишният процент на разходите за потребителски кредити, включително таксите.",
      onAskAiQuery: "Какво е ГПР (Годишен процент на разходите) и кои такси и застраховки се включват в неговата формула?",
      changeText: "+0,09%",
      changeDirection: "up",
      changeColorClass: "text-amber-500 bg-amber-500/10"
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* Merged Horizontal Header & Controls */}
      {/* Merged Horizontal Header & Controls */}
      <div className="glass-panel flex flex-col lg:flex-row items-center justify-start gap-6 lg:gap-10 py-4 px-4 md:px-6 w-full mb-6">
        
        {/* Left Side: Title */}
        <div className="flex items-center gap-3 min-w-max">
          <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)]"></div>
          <div>
            <h2 className="text-base lg:text-lg xl:text-xl font-extrabold !text-white uppercase tracking-wider m-0 leading-tight">
              {t('dashboard.title')}
            </h2>
            <p className="hidden sm:block text-[10px] lg:text-[11px] text-gray-400 font-semibold mt-0.5 max-w-[200px] lg:max-w-[280px] leading-tight">
              {t('dashboard.subtitle')}
            </p>
          </div>
        </div>

        {/* Middle Separator (Hidden on mobile, visible on desktop) */}
        <div className="hidden lg:block w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)] flex-shrink-0 lg:ml-[140px]"></div>
        {/* Mobile Separator */}
        <div className="lg:hidden w-full h-px bg-white/10"></div>

        {/* Right Side: Controls (Aligned to the left, near separator) */}
        <div className="flex flex-row flex-wrap sm:flex-nowrap items-center justify-start gap-6 lg:gap-10 w-full lg:w-auto">
          
          {/* Country Selector */}
          <div className="flex items-center gap-2 bg-black/20 p-1.5 pr-2 rounded-xl border border-white/5 shadow-inner">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap pl-2">
              {t('dashboard.country')}
            </span>
            <select 
              value={selectedCountry} 
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="text-xs bg-[#0d131f] border border-white/10 rounded-lg py-1.5 px-3 text-white focus:outline-none focus:border-[var(--primary)] transition-all cursor-pointer font-bold shadow-sm"
            >
              <option value="България">България 🇧🇬</option>
              <option value="Германия">Германия 🇩🇪</option>
              <option value="Франция">Франция 🇫🇷</option>
              <option value="Италия">Италия 🇮🇹</option>
              <option value="Испания">Испания 🇪🇸</option>
              <option value="Нидерландия">Нидерландия 🇳🇱</option>
              <option value="Белгия">Белгия 🇧🇪</option>
              <option value="Австрия">Австрия 🇦🇹</option>
              <option value="Гърция">Гърция 🇬🇷</option>
            </select>
          </div>
          
          {/* Segment Switcher Toggle */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 flex-shrink-0">
            <button
              onClick={() => setPanelType('mortgage')}
              className={`relative overflow-hidden flex-shrink-0 h-12 w-[240px] lg:w-[260px] rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer border flex items-center justify-center text-center leading-tight ${
                panelType === 'mortgage'
                  ? 'bg-[var(--primary)] text-[#0a0e17] border-[var(--primary)] shadow-[0_0_15px_var(--primary-glow)] transform scale-105'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              <span className="absolute left-5 text-xl leading-none drop-shadow-md flex items-center justify-center">🏠</span>
              <span className="whitespace-nowrap mt-[1px] ml-4">{t('dashboard.mortgage_tab')}</span>
            </button>
            
            <button
              onClick={() => setPanelType('consumer')}
              className={`relative overflow-hidden flex-shrink-0 h-12 w-[240px] lg:w-[260px] rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer border flex items-center justify-center text-center leading-tight ${
                panelType === 'consumer'
                  ? 'bg-indigo-500 text-white border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.6)] transform scale-105'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              <span className="absolute left-5 text-xl leading-none drop-shadow-md flex items-center justify-center">🛒</span>
              <span className="whitespace-nowrap mt-[1px] ml-4">{t('dashboard.consumer_tab')}</span>
            </button>
          </div>
        </div>
      </div>


      {/* KPI Cards Grid (4 standard cards based on selected panel) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(panelType === 'mortgage' ? mortgageCards : consumerCards).map((card, idx) => (
          <KpiCard
            key={`${panelType}-${idx}`}
            data={card}
            isBackSide={panelType === 'consumer'}
            onAskAi={onAskAi}
          />
        ))}
      </div>

      {/* Charts Layout - Both Cards have EXACTLY the same height (420px) for clean bottom alignment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8 md:mt-12">
        
        {/* Left: Monthly volumes bar chart (lg:col-span-2) */}
        <div className="glass-panel lg:col-span-2 flex flex-col h-[420px]">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 flex-shrink-0">
            <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-4 bg-[var(--primary)] rounded-full shadow-[0_0_10px_var(--primary-glow)]"></span>
              Месечни обеми на Кредитиране
            </h3>
            <span className="text-[10px] bg-white/5 text-[var(--text-muted)] px-3 py-1 rounded-full font-semibold uppercase tracking-wider">
              Аналитичност по Месеци
            </span>
          </div>

          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockMonthlyVolumes} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGlowGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={1} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontWeight: 500 }} 
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontWeight: 500 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M €`}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  content={<BarChartTooltip formatter={formatEuro} />}
                />
                <Bar 
                  dataKey="volume" 
                  fill="url(#barGlowGradient)" 
                  radius={[6, 6, 0, 0]} 
                  maxBarSize={50}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] italic font-medium">
            Източник: ECB Data Portal;
          </div>
        </div>

        {/* Right: Bank distribution donut chart (lg:col-span-1) */}
        <div className="glass-panel flex flex-col h-[420px]">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 flex-shrink-0">
            <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-4 bg-[var(--primary)] rounded-full shadow-[0_0_10px_var(--primary-glow)]"></span>
              Разпределение по Банки
            </h3>
            <Landmark size={18} className="text-[var(--text-muted)]" />
          </div>

          <div className="flex-1 w-full min-h-0 flex flex-col justify-between">
            <div className="flex-1 w-full min-h-0 flex justify-center items-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mockBankShare}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {mockBankShare.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-white tracking-tight">719</span>
                <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Кредита</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-semibold text-[var(--text-muted)] border-t border-[var(--border-color)] pt-3 flex-shrink-0">
              {mockBankShare.map((bank, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: bank.color }}></span>
                  <span className="truncate text-[var(--text-main)]">{bank.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Dynamic 2-Paragraph Report Panel under the charts layout */}
      <AiAnalysisPanel data={mockMonthlyVolumes} type={panelType === 'mortgage' ? 'dashboard_mortgage' : 'dashboard_consumer'} />

    </div>
  );
}

// Custom Tooltip components (Glassmorphism layout)
const BarChartTooltip = ({ active, payload, formatter }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[rgba(10,14,23,0.85)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md">
        <p className="font-bold border-b border-white/10 pb-1.5 mb-1.5">{data.name}</p>
        <div className="flex items-center gap-2 font-medium">
          <span>Обем:</span>
          <span className="text-[var(--primary)] font-bold">{formatter(data.volume)}</span>
        </div>
      </div>
    );
  }
  return null;
};

const DonutChartTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[rgba(10,14,23,0.85)] border border-[var(--border-color)] p-2.5 rounded-lg shadow-lg text-xs font-semibold text-white backdrop-blur-md">
        <p className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }}></span>
          {data.name}
        </p>
      </div>
    );
  }
  return null;
};
