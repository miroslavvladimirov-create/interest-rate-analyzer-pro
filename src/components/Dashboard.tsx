import { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell
} from 'recharts';
import { Landmark } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import { useTranslation } from 'react-i18next';
import { COUNTRIES_LIST } from './MortgageRates';
import CountrySelectPopover, { type CountryItem } from './ui/CountrySelectPopover';
import TwoTierSegmentedControl, { type SegmentOption } from './ui/TwoTierSegmentedControl';
import FilterRail from './ui/FilterRail';
import ModernKpiCard from './ui/ModernKpiCard';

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
    { name: `${t('dashboard.banks.dsk')} (37.2%)`, value: 37.2, color: '#22c55e' },
    { name: `${t('dashboard.banks.ubb')} (27.2%)`, value: 27.2, color: '#3b9df5' },
    { name: `${t('dashboard.banks.postbank')} (17.2%)`, value: 17.2, color: '#a78bfa' },
    { name: `${t('dashboard.banks.unicredit')} (11.2%)`, value: 11.2, color: '#d9a63a' },
    { name: `${t('dashboard.banks.allianz')} (5.1%)`, value: 5.1, color: '#34d399' },
    { name: `${t('dashboard.banks.others')} (2.1%)`, value: 2.1, color: '#475569' },
  ];
  // Toggle active segment for 3D flipping cards ('mortgage' | 'consumer')
  const [panelType, setPanelType] = useState<'mortgage' | 'consumer'>('mortgage');
  const [selectedCountryCode, setSelectedCountryCode] = useState('BG');
  const [comparedCountry, setComparedCountry] = useState<string | null>(null);

  const selectedCountryName = useMemo(() => {
    return COUNTRIES_LIST.find(c => c.code === selectedCountryCode)?.name || 'България';
  }, [selectedCountryCode]);

  const countriesForSelect: CountryItem[] = useMemo(() => {
    return COUNTRIES_LIST.map(c => ({
      code: c.code,
      name: c.name,
      formattedValue: c.code === 'BG' ? '2.62%' : (c.code === 'DE' ? '3.65%' : '—')
    }));
  }, []);

  const tier1Options: SegmentOption[] = useMemo(() => [
    { id: 'mortgage', label: 'Ипотечни кредити' },
    { id: 'consumer', label: 'Потребителски кредити' }
  ], []);

  const dynamicBreadcrumbText = useMemo(() => {
    const segName = panelType === 'mortgage' ? 'Ипотечен кредитен профил' : 'Потребителски кредитен профил';
    return `${selectedCountryName} (${selectedCountryCode}) · 2025/2026 · ${segName}`;
  }, [selectedCountryName, selectedCountryCode, panelType]);

  const handleResetFilters = () => {
    setSelectedCountryCode('BG');
    setComparedCountry(null);
    setPanelType('mortgage');
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'dashboard');
    url.searchParams.set('country', selectedCountryCode);
    url.searchParams.set('segment', panelType);
    navigator.clipboard.writeText(url.toString());
  };

  const formatEuro = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(value).replace('EUR', '€');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* 1. Title Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-6 bg-[var(--accent-green)] rounded-full shadow-[0_0_10px_rgba(34,197,94,0.4)]"></div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-wide uppercase">
              НАЦИОНАЛНИ БАНКОВИ ПРОФИЛИ
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-1 pl-4">
            Структура на кредитирането, пазарни дялове на банките и лихвени равнища
          </p>
        </div>
      </div>

      {/* 2. Unified Filter Rail Container */}
      <FilterRail
        breadcrumbText={dynamicBreadcrumbText}
        sourceText="БНБ / ЕЦБ (Макроикономически регистър)"
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
      >
        {/* Country Filter Chip + Popover */}
        <CountrySelectPopover
          countries={countriesForSelect}
          selectedCountry={selectedCountryCode}
          onSelectCountry={setSelectedCountryCode}
          comparedCountry={comparedCountry}
          onSelectComparedCountry={setComparedCountry}
          label="НАЦИОНАЛЕН ПАЗАР"
          unit="%"
        />

        {/* Two-Tier Segmented Indicator Filter */}
        <TwoTierSegmentedControl
          label="КРЕДИТЕН СЕГМЕНТ"
          tier1Options={tier1Options}
          tier1Selected={panelType}
          onTier1Change={(id) => setPanelType(id as 'mortgage' | 'consumer')}
        />
      </FilterRail>

      {/* 3. 4 Modern KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {panelType === 'mortgage' ? (
          <>
            <ModernKpiCard
              label="ОБЕМ ИПОТЕЧНИ КРЕДИТИ"
              value="51.21 млн. €"
              diff="+4.2%"
              diffType="up"
              diffLabel="MoM"
              context="Обща сума на отпуснатите жилищни кредити"
              theme="blue"
              infoTitle="Обем на ипотечно кредитиране"
              infoDefinition="Общата сума на всички одобрени и отпуснати ипотечни кредити за периода."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="БРОЙ СДЕЛКИ / ДОГОВОРИ"
              value="500"
              diff="+24"
              diffType="up"
              diffLabel="сделки"
              context="Сключени договори за жилищни кредити"
              theme="gold"
              infoTitle="Брой кредитни сделки"
              infoDefinition="Броят на сключените договори за жилищни кредити в разглеждания диапазон."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="СРЕДНОПРЕТЕГЛЕНА ЛИХВА"
              value="2.62%"
              diff="-0.08 п.п."
              diffType="down"
              diffLabel="MoM"
              context="Среден договорен лихвен процент (AAR)"
              theme="green"
              infoTitle="Средна ипотечна лихва"
              infoDefinition="Среднопретегленият договорен лихвен процент по жилищни кредити (AAR)."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="ГПР ЗА ЖИЛИЩНИ КРЕДИТИ"
              value="2.89%"
              diff="-0.05 п.п."
              diffType="down"
              diffLabel="MoM"
              context="Пълни разходи с включени такси и комисиони"
              theme="purple"
              infoTitle="ГПР за ипотечни кредити"
              infoDefinition="Годишният процент на разходите за жилищни кредити, включително таксите."
              onAskAi={onAskAi}
            />
          </>
        ) : (
          <>
            <ModernKpiCard
              label="ОБЕМ ПОТРЕБИТЕЛСКИ КРЕДИТИ"
              value="18.45 млн. €"
              diff="+2.8%"
              diffType="up"
              diffLabel="MoM"
              context="Обща сума на отпуснатите потребителски кредити"
              theme="blue"
              infoTitle="Обем на потребителско кредитиране"
              infoDefinition="Общата сума на всички одобрени и отпуснати потребителски кредити за периода."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="БРОЙ ПОТРЕБИТЕЛСКИ ДОГОВОРИ"
              value="1 240"
              diff="+85"
              diffType="up"
              diffLabel="сделки"
              context="Сключени договори за потребителски заеми"
              theme="gold"
              infoTitle="Брой потребителски сделки"
              infoDefinition="Броят на сключените договори за потребителски кредити в разглеждания диапазон."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="СРЕДНА ЛИХВА (AAR)"
              value="7.50%"
              diff="+0.12 п.п."
              diffType="up"
              diffLabel="MoM"
              context="Среден договорен процент по потребителски кредити"
              theme="green"
              infoTitle="Средна потребителска лихва"
              infoDefinition="Среднопретегленият договорен лихвен процент по потребителски кредити (AAR)."
              onAskAi={onAskAi}
            />
            <ModernKpiCard
              label="ГПР ЗА ПОТРЕБИТЕЛСКИ ЗАЕМИ"
              value="8.50%"
              diff="+0.09 п.п."
              diffType="up"
              diffLabel="MoM"
              context="Пълни разходи за потребителско финансиране"
              theme="purple"
              infoTitle="ГПР за потребителски кредити"
              infoDefinition="Годишният процент на разходите за потребителски кредити, включително таксите."
              onAskAi={onAskAi}
            />
          </>
        )}
      </div>

      {/* Charts Layout - Both Cards have EXACTLY the same height (420px) for clean bottom alignment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8 md:mt-12">
        
        {/* Left: Monthly volumes bar chart (lg:col-span-2) */}
        <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-2xl p-6 lg:col-span-2 flex flex-col h-[420px]">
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
                    <stop offset="0%" stopColor="#22c55e" stopOpacity={1} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0.8} />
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
        <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-2xl p-6 flex flex-col h-[420px]">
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
