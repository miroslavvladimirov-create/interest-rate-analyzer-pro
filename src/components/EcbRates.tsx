import { useState, useEffect, useMemo } from 'react';
import { 
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { TrendingDown, TrendingUp, Calendar, AlertCircle } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import { useTranslation } from 'react-i18next';
import MonthTimelineStepper from './ui/MonthTimelineStepper';
import TwoTierSegmentedControl, { type SegmentOption } from './ui/TwoTierSegmentedControl';
import FilterRail from './ui/FilterRail';
import ModernKpiCard from './ui/ModernKpiCard';

// Authentic ECB interest rate historical dataset as fallback
const mockEcbHistory = [
  { date: '2022-07-27', dfr: 0.00, mro: 0.50, mlf: 0.75 },
  { date: '2022-09-14', dfr: 0.75, mro: 1.25, mlf: 1.50 },
  { date: '2022-11-02', dfr: 1.50, mro: 2.00, mlf: 2.25 },
  { date: '2022-12-21', dfr: 2.00, mro: 2.50, mlf: 2.75 },
  { date: '2023-02-08', dfr: 2.50, mro: 3.00, mlf: 3.25 },
  { date: '2023-03-22', dfr: 3.00, mro: 3.50, mlf: 3.75 },
  { date: '2023-05-10', dfr: 3.25, mro: 3.75, mlf: 4.00 },
  { date: '2023-06-21', dfr: 3.50, mro: 4.00, mlf: 4.25 },
  { date: '2023-08-02', dfr: 3.75, mro: 4.25, mlf: 4.50 },
  { date: '2023-09-20', dfr: 4.00, mro: 4.50, mlf: 4.75 },
  { date: '2024-06-12', dfr: 3.75, mro: 4.25, mlf: 4.50 },
  { date: '2024-09-18', dfr: 3.50, mro: 3.65, mlf: 3.90 },
  { date: '2024-10-23', dfr: 3.25, mro: 3.40, mlf: 3.65 },
  { date: '2024-12-18', dfr: 3.00, mro: 3.15, mlf: 3.40 },
  { date: '2025-02-05', dfr: 2.75, mro: 2.90, mlf: 3.15 },
  { date: '2025-03-12', dfr: 2.50, mro: 2.65, mlf: 2.90 },
  { date: '2025-04-23', dfr: 2.25, mro: 2.40, mlf: 2.65 },
  { date: '2025-06-11', dfr: 2.00, mro: 2.15, mlf: 2.40 },
  { date: '2026-06-17', dfr: 2.25, mro: 2.40, mlf: 2.65 },
];

export default function EcbRates({ 
  ratesData, 
  setRatesData, 
  onAskAi 
}: { 
  ratesData: any[], 
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>, 
  onAskAi?: (query: string) => void 
}) {
  const { t } = useTranslation();
  const [, setLoading] = useState<boolean>(false); // No longer blocks rendering
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);

  // Fallback to mock data for instant display if cache is empty
  const displayData = ratesData.length > 0 ? ratesData : mockEcbHistory;

  // Filter states
  const [showMro, setShowMro] = useState<boolean>(true);
  const [showDfr, setShowDfr] = useState<boolean>(true);
  const [showMlf, setShowMlf] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '5y', '3y'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('ecb_rates_data');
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
        console.error("Error parsing local rates data:", e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

  // Filter data based on selected timeframe
  const getFilteredData = () => {
    if (displayData.length === 0) return [];
    if (timeframe === 'all') return displayData;

    const now = new Date('2026-06-19T00:00:00Z'); // Current context date
    let cutoffYear = now.getFullYear();

    if (timeframe === '3y') cutoffYear -= 3;
    else if (timeframe === '5y') cutoffYear -= 5;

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

  // Get current rates (latest values in displayData)
  const currentRates = displayData[displayData.length - 1];

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('corridor');

  const availableDates = useMemo(() => {
    return filteredData.map(d => d.date);
  }, [filteredData]);

  const activeDate = selectedDate || (availableDates.length > 0 ? availableDates[availableDates.length - 1] : '2026-06-17');

  const activeRates = useMemo(() => {
    const found = filteredData.find(d => d.date === activeDate);
    return found || currentRates;
  }, [filteredData, activeDate, currentRates]);

  const tier1Options: SegmentOption[] = useMemo(() => [
    { id: 'corridor', label: 'Пълен коридор' },
    { id: 'dfr', label: 'DFR (Депозитно)' },
    { id: 'mro', label: 'MRO (Основно)' },
    { id: 'mlf', label: 'MLF (Маргинално)' }
  ], []);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (catId === 'corridor') {
      setShowMro(true);
      setShowDfr(true);
      setShowMlf(true);
    } else if (catId === 'dfr') {
      setShowDfr(true);
      setShowMro(false);
      setShowMlf(false);
    } else if (catId === 'mro') {
      setShowMro(true);
      setShowDfr(false);
      setShowMlf(false);
    } else if (catId === 'mlf') {
      setShowMlf(true);
      setShowMro(false);
      setShowDfr(false);
    }
  };

  const dynamicBreadcrumbText = useMemo(() => {
    const parts = activeDate.split('-');
    let dateFormatted = activeDate;
    if (parts.length >= 2) {
      const months = ['Яну', 'Фев', 'Мар', 'Апр', 'Май', 'Юни', 'Юли', 'Авг', 'Сеп', 'Окт', 'Ное', 'Дек'];
      const mIdx = parseInt(parts[1], 10) - 1;
      dateFormatted = `${months[mIdx] || ''} ${parts[0]}`;
    }
    const catLabel = tier1Options.find(o => o.id === selectedCategory)?.label || 'Пълен коридор';
    return `ЕЦБ (Франкфурт) · ${dateFormatted} · ${catLabel}`;
  }, [activeDate, selectedCategory, tier1Options]);

  const handleResetFilters = () => {
    setSelectedCategory('corridor');
    setShowMro(true);
    setShowDfr(true);
    setShowMlf(true);
    setTimeframe('all');
    if (availableDates.length > 0) {
      setSelectedDate(availableDates[availableDates.length - 1]);
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'ecb');
    url.searchParams.set('date', activeDate);
    url.searchParams.set('view', selectedCategory);
    navigator.clipboard.writeText(url.toString());
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* 1. Title Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-6 bg-[var(--accent-green)] rounded-full shadow-[0_0_10px_rgba(34,197,94,0.4)]"></div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-wide uppercase">
              ОФИЦИАЛНИ ЛИХВЕНИ ПРОЦЕНТИ НА ЕЦБ
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-1 pl-4">
            Парична политика и лихвен коридор на Европейската централна банка (DFR, MRO, MLF)
          </p>
        </div>

        {usingMock && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/20 text-[var(--accent-amber)] rounded-full text-[10px] font-semibold">
            <AlertCircle size={12} />
            <span>Демо данни (ЕЦБ)</span>
          </div>
        )}
      </div>

      {/* 2. Unified Filter Rail Container */}
      <FilterRail
        breadcrumbText={dynamicBreadcrumbText}
        sourceText={`ЕЦБ (ECB Data Portal) към ${formatDateBg(activeDate)}`}
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
      >
        {/* Month Stepper & Interactive Timeline */}
        <MonthTimelineStepper
          availableDates={availableDates}
          selectedDate={activeDate}
          onSelectDate={setSelectedDate}
          label="РЕШЕНИЕ НА УС"
        />

        {/* Segmented Indicator Filter */}
        <TwoTierSegmentedControl
          label="ПОКАЗАТЕЛ / КОРИДОР"
          tier1Options={tier1Options}
          tier1Selected={selectedCategory}
          onTier1Change={handleCategoryChange}
        />
      </FilterRail>

      {/* 3. 4 Modern KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ModernKpiCard
          label="ОСНОВНО РЕФИНАНСИРАНЕ (MRO)"
          value={typeof activeRates.mro === 'number' ? `${activeRates.mro.toFixed(2)}%` : '--%'}
          context="Референтна лихва за регулярна ликвидност на банките"
          theme="green"
          infoTitle="Лихва по основните операции по рефинансиране (MRO)"
          infoDefinition="Лихвеният процент, по който кредитните институции в еврозоната получават едноседмично рефинансиране от ЕЦБ срещу обезпечение."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label="ДЕПОЗИТНО УЛЕСНЕНИЕ (DFR)"
          value={typeof activeRates.dfr === 'number' ? `${activeRates.dfr.toFixed(2)}%` : '--%'}
          context="Ключова водеща ставка за цената на парите в еврозоната"
          theme="blue"
          infoTitle="Лихва по депозитното улеснение (DFR)"
          infoDefinition="Лихвеният процент, който банките получават за овърнайт депозити в ЕЦБ. Определя долната граница на пазарните лихви."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label="ПРЕДЕЛНО КРЕДИТНО (MLF)"
          value={typeof activeRates.mlf === 'number' ? `${activeRates.mlf.toFixed(2)}%` : '--%'}
          context="Горна граница за овърнайт овърдрафт ликвидност"
          theme="gold"
          infoTitle="Лихва по пределното кредитно улеснение (MLF)"
          infoDefinition="Лихвеният процент, по който банките теглят спешна овърнайт ликвидност от ЕЦБ. Формира тавана на лихвения коридор."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label="ШИРИНА НА КОРИДОРА (MLF - DFR)"
          value={(typeof activeRates.mlf === 'number' && typeof activeRates.dfr === 'number') ? `${(activeRates.mlf - activeRates.dfr).toFixed(2)}%` : '--%'}
          diff={(typeof activeRates.mlf === 'number' && typeof activeRates.dfr === 'number') ? `${Math.round((activeRates.mlf - activeRates.dfr) * 100)} bps` : undefined}
          diffType="neutral"
          diffLabel="размах"
          context="Общ обхват на оперативния диапазон на паричната политика"
          theme="purple"
          infoTitle="Ширина на лихвения коридор на ЕЦБ"
          infoDefinition="Разликата между горната ставка (MLF) и долната ставка (DFR), определяща допустимия диапазон на колебания на овърнайт лихвите."
          onAskAi={onAskAi}
        />
      </div>

      {/* 4. Modern Chart Card */}
      <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-2xl p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-green)] animate-pulse"></span>
            <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              {dynamicBreadcrumbText}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] px-3 py-1 rounded-full font-mono font-semibold uppercase tracking-wider">
              ЕЦБ Коридор
            </span>
          </div>
        </div>

      {/* Dynamic Display Area */}
        <div className="h-[320px] w-full min-h-0 relative">
            {/* Floating controls directly on the chart */}
            <div className="absolute top-0 left-12 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none">
              {/* Checkboxes (aligned left) */}
              <div className="flex items-center gap-3 bg-[rgba(13,19,31,0.85)] backdrop-blur px-2.5 py-1 rounded-lg border border-white/5 pointer-events-auto">
                <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--primary)] transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMro} 
                    onChange={(e) => setShowMro(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-[var(--primary)] inline-block"></span>
                    MRO
                  </span>
                </label>

                <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-sky-400 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showDfr} 
                    onChange={(e) => setShowDfr(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-sky-400 focus:ring-sky-500 cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-sky-400 inline-block"></span>
                    DFR
                  </span>
                </label>

                <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-amber-500 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMlf} 
                    onChange={(e) => setShowMlf(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-amber-500 focus:ring-amber-500 cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-amber-500 inline-block"></span>
                    MLF
                  </span>
                </label>
              </div>

              {/* Timeframe buttons (aligned right) */}
              <div className="flex items-center gap-2 pointer-events-auto">
                <TimeframeButton active={timeframe === '3y'} label={t('ecb.chart.timeframe.3y')} onClick={() => setTimeframe('3y')} />
                <TimeframeButton active={timeframe === '5y'} label={t('ecb.chart.timeframe.5y')} onClick={() => setTimeframe('5y')} />
                <TimeframeButton active={timeframe === 'all'} label={t('ecb.chart.timeframe.all')} onClick={() => setTimeframe('all')} />
              </div>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={filteredData} margin={{ top: 35, right: 10, left: 10, bottom: 10 }}>
                <defs>
                  <linearGradient id="colorMro" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorDfr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMlf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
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
                <Tooltip content={<CustomChartTooltip />} />
                
                {showMro && (
                  <Area 
                    type="stepAfter" 
                    dataKey="mro" 
                    fill="url(#colorMro)" 
                    stroke="none"
                    tooltipType="none"
                    isAnimationActive={false}
                  />
                )}
                {showDfr && (
                  <Area 
                    type="stepAfter" 
                    dataKey="dfr" 
                    fill="url(#colorDfr)" 
                    stroke="none"
                    tooltipType="none"
                    isAnimationActive={false}
                  />
                )}
                {showMlf && (
                  <Area 
                    type="stepAfter" 
                    dataKey="mlf" 
                    fill="url(#colorMlf)" 
                    stroke="none"
                    tooltipType="none"
                    isAnimationActive={false}
                  />
                )}

                {showMro && (
                  <Line 
                    type="stepAfter" 
                    dataKey="mro" 
                    name="Основна лихва (MRO)" 
                    stroke="#22c55e" 
                    strokeWidth={3} 
                    dot={filteredData.length < 50 ? { r: 3, strokeWidth: 1 } : false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
                {showDfr && (
                  <Line 
                    type="stepAfter" 
                    dataKey="dfr" 
                    name="Депозитно улеснение (DFR)" 
                    stroke="#3b9df5" 
                    strokeWidth={3} 
                    dot={filteredData.length < 50 ? { r: 3, strokeWidth: 1 } : false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
                {showMlf && (
                  <Line 
                    type="stepAfter" 
                    dataKey="mlf" 
                    name="Пределно кредитно (MLF)" 
                    stroke="#d9a63a" 
                    strokeWidth={3} 
                    dot={filteredData.length < 50 ? { r: 3, strokeWidth: 1 } : false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] italic font-medium">
            Източник: ECB Data Portal;
          </div>
      </div>

      {/* Dynamic 2-Paragraph Report Panel */}
      <AiAnalysisPanel data={displayData} type="ecb" />

      {/* Historical Progression Table */}
      {filteredData.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in">
          <div className="mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--primary)' }}>
              <Calendar size={14} />
              Хронологичен регистър на промените
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
              Списък с последните три решения на ЕЦБ за промени в лихвените нива
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
              <thead className="bg-white/5 border-b border-[var(--border-color)] text-[var(--primary)] font-semibold uppercase tracking-wider text-[9px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Дата на влизане в сила</th>
                  <th className="px-4 py-3 font-semibold text-center">Основна лихва (MRO)</th>
                  <th className="px-4 py-3 font-semibold text-center">Депозитно улеснение (DFR)</th>
                  <th className="px-4 py-3 font-semibold text-center">Пределно кредитно (MLF)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                {(() => {
                  const changeRows: any[] = [];
                  for (let i = 0; i < filteredData.length; i++) {
                    const current = filteredData[i];
                    const prev = i > 0 ? filteredData[i - 1] : null;
                    if (!prev || 
                        current.mro !== prev.mro || 
                        current.dfr !== prev.dfr || 
                        current.mlf !== prev.mlf) {
                      changeRows.push({
                        ...current,
                        prevMro: prev ? prev.mro : null,
                        prevDfr: prev ? prev.dfr : null,
                        prevMlf: prev ? prev.mlf : null
                      });
                    }
                  }
                  
                  const latestChanges = changeRows.reverse().slice(0, 3);
                  
                  return latestChanges.map((row, index) => {
                    return (
                      <tr key={index} className="hover:bg-white/2 transition-colors">
                        <td className="px-4 py-3 font-bold text-[var(--text-main)] whitespace-nowrap">
                          {formatDateBg(row.date)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-semibold text-white">
                            {typeof row.mro === 'number' ? `${row.mro.toFixed(2)}%` : '--'}
                          </span>
                          {row.prevMro !== null && typeof row.mro === 'number' && typeof row.prevMro === 'number' && (
                            <DeltaBadge current={row.mro} previous={row.prevMro} />
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-semibold text-white">
                            {typeof row.dfr === 'number' ? `${row.dfr.toFixed(2)}%` : '--'}
                          </span>
                          {row.prevDfr !== null && typeof row.dfr === 'number' && typeof row.prevDfr === 'number' && (
                            <DeltaBadge current={row.dfr} previous={row.prevDfr} />
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-semibold text-white">
                            {typeof row.mlf === 'number' ? `${row.mlf.toFixed(2)}%` : '--'}
                          </span>
                          {row.prevMlf !== null && typeof row.mlf === 'number' && typeof row.prevMlf === 'number' && (
                            <DeltaBadge current={row.mlf} previous={row.prevMlf} />
                          )}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

// Delta Change Indicator Badge
function DeltaBadge({ current, previous }: { current: number, previous: number }) {
  if (typeof current !== 'number' || typeof previous !== 'number' || isNaN(current) || isNaN(previous)) return null;
  const diff = current - previous;
  if (Math.abs(diff) < 0.001) return null;
  const isUp = diff > 0;
  
  return (
    <span className={`inline-flex items-center gap-0.5 ml-2 text-[9px] font-bold ${
      isUp ? 'text-amber-500' : 'text-[var(--primary)]'
    }`}>
      {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
      {isUp ? `+${diff.toFixed(2)}` : `${diff.toFixed(2)}`}%
    </span>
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
const CustomChartTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const parts = data.date.split('-');
    const bgDateStr = parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : data.date;

    // Filter out the Area series which have entry.name as their dataKey (mro, dfr, mlf)
    const filteredPayload = payload.filter((entry: any) => 
      entry.name !== 'mro' && entry.name !== 'dfr' && entry.name !== 'mlf'
    );

    if (filteredPayload.length === 0) return null;

    return (
      <div className="bg-[rgba(10,14,23,0.9)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md space-y-2">
        <p className="font-bold border-b border-white/10 pb-1.5 mb-1.5 flex items-center gap-1">
          <Calendar size={12} className="text-[var(--primary)]" />
          {bgDateStr}
        </p>
        <div className="space-y-1 font-semibold">
          {filteredPayload.map((entry: any, i: number) => {
            const color = entry.stroke || entry.color || 'var(--primary)';
            return (
              <div key={i} className="flex items-center justify-between gap-6">
                <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></span>
                  {entry.name}:
                </span>
                <span style={{ color: color }} className="font-extrabold">
                  {typeof entry.value === 'number' ? `${entry.value.toFixed(2)}%` : '--'}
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
