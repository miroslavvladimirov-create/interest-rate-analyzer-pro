import { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Calendar, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import MonthTimelineStepper from './ui/MonthTimelineStepper';
import TwoTierSegmentedControl, { type SegmentOption } from './ui/TwoTierSegmentedControl';
import FilterRail from './ui/FilterRail';
import ModernKpiCard from './ui/ModernKpiCard';

// Authentic Market interest rates historical dataset
const mockMarketHistory = [
  // Past (2024)
  { date: '2024-01-15', estr: 3.90, euribor1m: 3.85, euribor3m: 3.92, euribor6m: 3.90, euribor12m: 3.82, type: 'history' },
  { date: '2024-03-15', estr: 3.91, euribor1m: 3.86, euribor3m: 3.93, euribor6m: 3.89, euribor12m: 3.75, type: 'history' },
  { date: '2024-06-15', estr: 3.66, euribor1m: 3.68, euribor3m: 3.72, euribor6m: 3.70, euribor12m: 3.60, type: 'history' },
  { date: '2024-09-15', estr: 3.40, euribor1m: 3.43, euribor3m: 3.48, euribor6m: 3.42, euribor12m: 3.28, type: 'history' },
  { date: '2024-12-15', estr: 3.02, euribor1m: 3.05, euribor3m: 3.12, euribor6m: 3.08, euribor12m: 2.92, type: 'history' },
  
  // Past/Present (2025)
  { date: '2025-02-15', estr: 2.90, euribor1m: 2.92, euribor3m: 2.98, euribor6m: 2.94, euribor12m: 2.80, type: 'history' },
  { date: '2025-04-15', estr: 2.40, euribor1m: 2.45, euribor3m: 2.48, euribor6m: 2.43, euribor12m: 2.30, type: 'history' },
  { date: '2025-06-15', estr: 2.15, euribor1m: 2.18, euribor3m: 2.22, euribor6m: 2.17, euribor12m: 2.05, type: 'history' },
  { date: '2025-09-15', estr: 2.16, euribor1m: 2.20, euribor3m: 2.25, euribor6m: 2.22, euribor12m: 2.12, type: 'history' },
  { date: '2025-12-15', estr: 2.18, euribor1m: 2.22, euribor3m: 2.28, euribor6m: 2.25, euribor12m: 2.15, type: 'history' },
  
  // Latest (June 2026)
  { date: '2026-06-17', estr: 2.41, euribor1m: 2.45, euribor3m: 2.52, euribor6m: 2.50, euribor12m: 2.38, type: 'history' },
];

export default function MarketRates({ 
  ratesData, 
  setRatesData, 
  onAskAi,
  ecbRatesData = []
}: { 
  ratesData: any[], 
  setRatesData: React.Dispatch<React.SetStateAction<any[]>>, 
  onAskAi?: (query: string) => void,
  ecbRatesData?: any[]
}) {
  const [, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);
  const [selectedMaturity, setSelectedMaturity] = useState<'1m' | '3m' | '6m' | '12m'>('3m');
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);

  const rawDisplayData = ratesData.length > 0 ? ratesData : mockMarketHistory;

  const displayData = useMemo(() => {
    return rawDisplayData
      .filter(item => item && item.type !== 'forward' && (
        typeof item.estr === 'number' || 
        typeof item.euribor1m === 'number' || 
        typeof item.euribor3m === 'number' || 
        typeof item.euribor6m === 'number' || 
        typeof item.euribor12m === 'number'
      ))
      .map(item => ({
        ...item
      }));
  }, [rawDisplayData]);

  // Filter states
  const [showEstr, setShowEstr] = useState<boolean>(true);
  const [showEuribor, setShowEuribor] = useState<boolean>(true);
  const [timeframe, setTimeframe] = useState<string>('all'); // 'all', '3y', '1y'

  useEffect(() => {
    if (ratesData && ratesData.length > 0) {
      setUsingMock(false);
      setLoading(false);
      return;
    }

    const localDataStr = localStorage.getItem('market_rates_data');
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
        console.error("Error parsing local market rates data:", e);
      }
    }

    setUsingMock(true);
    setLoading(false);
  }, [ratesData, setRatesData]);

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

  // Get current rates (latest values in historical data)
  const historicalData = displayData.filter(item => item.type === 'history');
  const currentRates = historicalData[historicalData.length - 1] || {
    date: '2026-06-17', estr: 2.41, euribor1m: 2.45, euribor3m: 2.52, euribor6m: 2.50, euribor12m: 2.38
  };

  // Helper to get active EURIBOR value
  const getEuriborValue = (ratesObj: any, maturity: string) => {
    if (!ratesObj) return undefined;
    switch (maturity) {
      case '1m': return ratesObj.euribor1m;
      case '3m': return ratesObj.euribor3m;
      case '6m': return ratesObj.euribor6m;
      case '12m': return ratesObj.euribor12m ?? ratesObj.euribor1y;
      default: return ratesObj.euribor3m;
    }
  };

  // Find latest valid rate and date for the selected EURIBOR maturity
  const latestEuriborInfo = useMemo(() => {
    for (let i = historicalData.length - 1; i >= 0; i--) {
      const val = getEuriborValue(historicalData[i], selectedMaturity);
      if (typeof val === 'number') {
        return { value: val, date: historicalData[i].date };
      }
    }
    return { value: undefined, date: currentRates.date };
  }, [historicalData, selectedMaturity, currentRates.date]);

  const getMaturityLabel = (maturity: string) => {
    switch (maturity) {
      case '1m': return '1 Месец';
      case '3m': return '3 Месеца';
      case '6m': return '6 Месеца';
      case '12m': return '12 Месеца';
      default: return '3 Месеца';
    }
  };

  // Active rates & spread calculations
  const activeEuriborVal = typeof latestEuriborInfo.value === 'number' 
    ? latestEuriborInfo.value 
    : (typeof getEuriborValue(currentRates, selectedMaturity) === 'number'
        ? getEuriborValue(currentRates, selectedMaturity)
        : null);

  const activeEstrVal = typeof currentRates.estr === 'number' ? currentRates.estr : null;
  const spreadEuriborEstr = (activeEuriborVal !== null && activeEstrVal !== null)
    ? activeEuriborVal - activeEstrVal
    : null;
  const spreadEuriborEstrBps = spreadEuriborEstr !== null ? Math.round(spreadEuriborEstr * 100) : null;

  // Get active DFR for spread calculations
  const getLatestDfr = () => {
    if (ecbRatesData && ecbRatesData.length > 0) {
      return ecbRatesData[ecbRatesData.length - 1].dfr;
    }
    return 3.25; // fallback
  };

  const latestDfr = getLatestDfr();

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('euribor');

  const availableDates = useMemo(() => {
    return historicalData.map(d => d.date);
  }, [historicalData]);

  const activeDate = selectedDate || (availableDates.length > 0 ? availableDates[availableDates.length - 1] : '2026-06-17');

  const tier1Options: SegmentOption[] = useMemo(() => [
    { id: 'euribor', label: 'EURIBOR' },
    { id: 'estr', label: '€STR' },
    { id: 'spread', label: 'Спред vs €STR' }
  ], []);

  const tier2Options: SegmentOption[] = useMemo(() => [
    { id: '1m', label: '1M' },
    { id: '3m', label: '3M' },
    { id: '6m', label: '6M' },
    { id: '12m', label: '12M' }
  ], []);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (catId === 'euribor') {
      setShowEuribor(true);
      setShowEstr(false);
    } else if (catId === 'estr') {
      setShowEstr(true);
      setShowEuribor(false);
    } else {
      setShowEuribor(true);
      setShowEstr(true);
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
    const indicatorText = selectedCategory === 'estr' ? '€STR (Overnight)' : `EURIBOR ${selectedMaturity.toUpperCase()}`;
    return `Еврозона (U2) · ${dateFormatted} · ${indicatorText}`;
  }, [activeDate, selectedCategory, selectedMaturity]);

  const handleResetFilters = () => {
    setSelectedCategory('euribor');
    setSelectedMaturity('3m');
    setShowEuribor(true);
    setShowEstr(true);
    if (availableDates.length > 0) {
      setSelectedDate(availableDates[availableDates.length - 1]);
    }
  };

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'market');
    url.searchParams.set('date', activeDate);
    url.searchParams.set('maturity', selectedMaturity);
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
              ПАЗАРНИ ЛИХВЕНИ ПРОЦЕНТИ (€STR & EURIBOR)
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-1 pl-4">
            Официални бенчмаркови лихви на паричния пазар в еврозоната (ЕЦБ / EMMI)
          </p>
        </div>

        {usingMock && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/20 text-[var(--accent-amber)] rounded-full text-[10px] font-semibold">
            <AlertCircle size={12} />
            <span>Демо данни (ЕЦБ / EMMI)</span>
          </div>
        )}
      </div>

      {/* 2. Unified Filter Rail Container */}
      <FilterRail
        breadcrumbText={dynamicBreadcrumbText}
        sourceText={`ЕЦБ/EMMI към ${formatDateBg(activeDate)}`}
        onReset={handleResetFilters}
        onCopyLink={handleCopyLink}
      >
        {/* Month Stepper & Interactive Timeline */}
        <MonthTimelineStepper
          availableDates={availableDates}
          selectedDate={activeDate}
          onSelectDate={setSelectedDate}
          label="ОТЧЕТЕН ПЕРИОД"
        />

        {/* Two-Tier Segmented Indicator Filter */}
        <TwoTierSegmentedControl
          label="БЕНЧМАРК / СРОЧНОСТ"
          tier1Options={tier1Options}
          tier1Selected={selectedCategory}
          onTier1Change={handleCategoryChange}
          tier2Options={selectedCategory !== 'estr' ? tier2Options : undefined}
          tier2Selected={selectedMaturity}
          onTier2Change={(m) => setSelectedMaturity(m as '1m' | '3m' | '6m' | '12m')}
        />
      </FilterRail>

      {/* 3. 4 Modern KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ModernKpiCard
          label="€STR (OVERNIGHT)"
          value={typeof currentRates.estr === 'number' ? `${currentRates.estr.toFixed(2)}%` : '--%'}
          context="Безрискова овърнайт котировка на ЕЦБ"
          theme="purple"
          infoTitle="€STR (Euro Short-Term Rate)"
          infoDefinition="€STR отразява безрисковата цена на овърнайт заемането в евро за търговски банки в еврозоната. Публикува се ежедневно от ЕЦБ."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label={`EURIBOR (${selectedMaturity.toUpperCase()})`}
          value={typeof activeEuriborVal === 'number' ? `${activeEuriborVal.toFixed(3)}%` : '--%'}
          context={`Междубанкова срочна лихва за ${getMaturityLabel(selectedMaturity)}`}
          theme="green"
          infoTitle={`EURIBOR ${selectedMaturity.toUpperCase()}`}
          infoDefinition="EURIBOR (Euro Interbank Offered Rate) е средното лихвено ниво, при което първокласни банки в еврозоната си предоставят необезпечени срочни кредити на междубанковия пазар."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label={`СПРЕД EURIBOR VS €STR`}
          value={spreadEuriborEstr !== null ? `${spreadEuriborEstr >= 0 ? '+' : ''}${spreadEuriborEstr.toFixed(2)}%` : '--%'}
          diff={spreadEuriborEstrBps !== null ? `${spreadEuriborEstrBps >= 0 ? '+' : ''}${spreadEuriborEstrBps} bps` : undefined}
          diffType={spreadEuriborEstr !== null ? (spreadEuriborEstr >= 0 ? 'up' : 'down') : undefined}
          diffLabel="надбавка"
          context={`Срочна надбавка над овърнайт за ${getMaturityLabel(selectedMaturity)}`}
          theme="blue"
          infoTitle={`Спред EURIBOR ${selectedMaturity.toUpperCase()} vs €STR`}
          infoDefinition="Отразява разликата (премията) между срочния междубанков процент и безрисковата овърнайт лихва (€STR). Измерва цената на срочността и кредитния риск на паричния пазар."
          onAskAi={onAskAi}
        />
        <ModernKpiCard
          label="ДЕПОЗИТНО УЛЕСНЕНИЕ (DFR)"
          value={`${latestDfr.toFixed(2)}%`}
          context="Официална депозитна референтна лихва на ЕЦБ"
          theme="gold"
          infoTitle="Депозитно улеснение на ЕЦБ (DFR)"
          infoDefinition="Основната лихва по депозитите на търговските банки в ЕЦБ, определяща долната граница на лихвения коридор на паричния пазар."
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
              Пазарен Анализ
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
                    checked={showEstr} 
                    onChange={(e) => setShowEstr(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-purple-500 focus:ring-purple-500 cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-purple-500 inline-block"></span>
                    €STR
                  </span>
                </label>

                <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-[var(--primary)] transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showEuribor} 
                    onChange={(e) => setShowEuribor(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded bg-[var(--primary)] inline-block"></span>
                    EURIBOR {selectedMaturity.toUpperCase()}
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
              <LineChart data={filteredData} margin={{ top: 35, right: 10, left: 10, bottom: 10 }}>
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
                <Tooltip content={<CustomChartTooltip selectedMaturity={selectedMaturity} />} />
                {showEstr && (
                  <Line 
                    type="monotone" 
                    dataKey="estr" 
                    name="€STR Overnight" 
                    stroke="#a78bfa" 
                    strokeWidth={2.5} 
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                )}
                {showEuribor && (
                  <Line 
                    type="monotone" 
                    dataKey={`euribor${selectedMaturity}`} 
                    name={`EURIBOR ${selectedMaturity.toUpperCase()}`} 
                    stroke="#22c55e" 
                    strokeWidth={3} 
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                    connectNulls={true}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] italic font-medium">
            Източник: ECB Data Portal / EMMI;
          </div>
      </div>

      {/* Dynamic 2-Paragraph Report Panel */}
      <AiAnalysisPanel data={displayData} type="market" />

      {/* Historical Table & Spread Analyzer (Collapsible) */}
      {historicalData.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                <Calendar size={14} />
                Исторически пазарен регистър & Спред Анализ
              </h3>
              <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
                Сравнение на бенчмаркове спрямо лихвата за депозитно улеснение на ЕЦБ (DFR: {latestDfr.toFixed(2)}%)
              </p>
            </div>

            <button
              onClick={() => setIsTableExpanded(!isTableExpanded)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-purple-300 border border-purple-500/20 transition-all duration-200 active:scale-95 cursor-pointer self-start sm:self-auto"
              title={isTableExpanded ? 'Свий таблицата' : 'Разгъни таблицата'}
            >
              <span>{isTableExpanded ? 'Свий таблицата' : `Покажи таблицата (${historicalData.length} записа)`}</span>
              {isTableExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Collapsible Content */}
          {isTableExpanded && (
            <div className="mt-4 pt-4 border-t border-[var(--border-color)] overflow-x-auto rounded-lg animate-fade-in">
              <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
                <thead className="bg-white/5 border-b border-[var(--border-color)] text-purple-400 font-semibold uppercase tracking-wider text-[9px]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Дата на фиксинг</th>
                    <th className="px-4 py-3 font-semibold text-center">€STR</th>
                    <th className="px-4 py-3 font-semibold text-center">
                      EURIBOR {selectedMaturity.toUpperCase()}
                    </th>
                    <th className="px-4 py-3 font-semibold text-center">Спред EURIBOR vs DFR</th>
                    <th className="px-4 py-3 font-semibold text-center">Спред €STR vs DFR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                  {historicalData.slice().reverse().map((row, index) => {
                    const euriborVal = getEuriborValue(row, selectedMaturity);
                    const estrVal = row.estr;
                    
                    // Spreads vs DFR
                    const euriborSpread = typeof euriborVal === 'number' ? euriborVal - latestDfr : null;
                    const estrSpread = typeof estrVal === 'number' ? estrVal - latestDfr : null;
                    
                    return (
                      <tr key={index} className="hover:bg-white/2 transition-colors">
                        <td className="px-4 py-3 font-bold text-[var(--text-main)] whitespace-nowrap">
                          {formatDateBg(row.date)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-semibold text-white">
                            {typeof estrVal === 'number' ? `${estrVal.toFixed(2)}%` : '--'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-semibold text-white">
                            {typeof euriborVal === 'number' ? `${euriborVal.toFixed(3)}%` : '--'}
                          </span>
                        </td>
                        <td className={`px-4 py-3 text-center font-bold ${
                          euriborSpread !== null && euriborSpread >= 0 ? 'text-amber-500' : 'text-[var(--primary)]'
                        }`}>
                          {euriborSpread !== null ? `${euriborSpread > 0 ? '+' : ''}${euriborSpread.toFixed(3)}%` : '--'}
                        </td>
                        <td className={`px-4 py-3 text-center font-semibold ${
                          estrSpread !== null && estrSpread >= 0 ? 'text-amber-500' : 'text-[var(--primary)]'
                        }`}>
                          {estrSpread !== null ? `${estrSpread > 0 ? '+' : ''}${estrSpread.toFixed(2)}%` : '--'}
                        </td>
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
          ? 'bg-purple-500 text-white border-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.35)] scale-105' 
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

    return (
      <div className="bg-[rgba(10,14,23,0.9)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md space-y-2">
        <p className="font-bold border-b border-white/10 pb-1.5 mb-1.5 flex items-center gap-1">
          <Calendar size={12} className="text-purple-400" />
          {bgDateStr}
        </p>
        <div className="space-y-1 font-semibold">
          {payload.map((entry: any, i: number) => {
            if (entry.value === null || entry.value === undefined) return null;
            return (
              <div key={i} className="flex items-center justify-between gap-6">
                <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.stroke }}></span>
                  {entry.name}:
                </span>
                <span style={{ color: entry.stroke }} className="font-extrabold">
                  {typeof entry.value === 'number' ? `${entry.value.toFixed(entry.name.includes('EURIBOR') ? 3 : 2)}%` : '--'}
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
