import { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Landmark, Info, Sparkles, Calendar, AlertCircle, ArrowUpRight } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';

// Authentic/Realistic Market interest rates historical and projection dataset
const mockMarketHistory = [
  // Past (2024)
  { date: '2024-01-15', estr: 3.90, euribor1m: 3.85, euribor3m: 3.92, euribor6m: 3.90, euribor9m: 3.88, euribor12m: 3.82, forward3m: null, type: 'history' },
  { date: '2024-03-15', estr: 3.91, euribor1m: 3.86, euribor3m: 3.93, euribor6m: 3.89, euribor9m: 3.85, euribor12m: 3.75, forward3m: null, type: 'history' },
  { date: '2024-06-15', estr: 3.66, euribor1m: 3.68, euribor3m: 3.72, euribor6m: 3.70, euribor9m: 3.68, euribor12m: 3.60, forward3m: null, type: 'history' },
  { date: '2024-09-15', estr: 3.40, euribor1m: 3.43, euribor3m: 3.48, euribor6m: 3.42, euribor9m: 3.35, euribor12m: 3.28, forward3m: null, type: 'history' },
  { date: '2024-12-15', estr: 3.02, euribor1m: 3.05, euribor3m: 3.12, euribor6m: 3.08, euribor9m: 3.00, euribor12m: 2.92, forward3m: null, type: 'history' },
  
  // Past/Present (2025)
  { date: '2025-02-15', estr: 2.90, euribor1m: 2.92, euribor3m: 2.98, euribor6m: 2.94, euribor9m: 2.88, euribor12m: 2.80, forward3m: null, type: 'history' },
  { date: '2025-04-15', estr: 2.40, euribor1m: 2.45, euribor3m: 2.48, euribor6m: 2.43, euribor9m: 2.38, euribor12m: 2.30, forward3m: null, type: 'history' },
  { date: '2025-06-15', estr: 2.15, euribor1m: 2.18, euribor3m: 2.22, euribor6m: 2.17, euribor9m: 2.12, euribor12m: 2.05, forward3m: null, type: 'history' },
  { date: '2025-09-15', estr: 2.16, euribor1m: 2.20, euribor3m: 2.25, euribor6m: 2.22, euribor9m: 2.18, euribor12m: 2.12, forward3m: null, type: 'history' },
  { date: '2025-12-15', estr: 2.18, euribor1m: 2.22, euribor3m: 2.28, euribor6m: 2.25, euribor9m: 2.20, euribor12m: 2.15, forward3m: null, type: 'history' },
  
  // Present/Future boundary (June 2026)
  { date: '2026-06-17', estr: 2.41, euribor1m: 2.45, euribor3m: 2.52, euribor6m: 2.50, euribor9m: 2.45, euribor12m: 2.38, forward3m: 2.52, type: 'history' },
  
  // Future expectations (Forward curve projection points)
  { date: '2026-09-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor9m: null, euribor12m: null, forward3m: 2.45, type: 'forward' },
  { date: '2026-12-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor9m: null, euribor12m: null, forward3m: 2.35, type: 'forward' },
  { date: '2027-03-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor9m: null, euribor12m: null, forward3m: 2.22, type: 'forward' },
  { date: '2027-06-15', estr: null, euribor1m: null, euribor3m: null, euribor6m: null, euribor9m: null, euribor12m: null, forward3m: 2.15, type: 'forward' },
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
  const [loading, setLoading] = useState<boolean>(false);
  const [usingMock, setUsingMock] = useState<boolean>(ratesData.length === 0);
  const [selectedMaturity, setSelectedMaturity] = useState<'1m' | '3m' | '6m' | '9m' | '12m'>('3m');

  const rawDisplayData = ratesData.length > 0 ? ratesData : mockMarketHistory;

  // Normalize data ensuring euribor9m is populated via linear interpolation (6M - 12M per ISDA standard) if missing
  const displayData = useMemo(() => {
    return rawDisplayData.map(item => {
      let euribor9m = item.euribor9m;
      if (euribor9m === undefined || euribor9m === null || isNaN(euribor9m)) {
        const e6 = item.euribor6m;
        const e12 = item.euribor12m ?? item.euribor1y;
        if (typeof e6 === 'number' && typeof e12 === 'number') {
          euribor9m = Number(((e6 + e12) / 2).toFixed(3));
        } else {
          euribor9m = null;
        }
      }
      return {
        ...item,
        euribor9m
      };
    });
  }, [rawDisplayData]);

  // Filter states
  const [showEstr, setShowEstr] = useState<boolean>(true);
  const [showEuribor, setShowEuribor] = useState<boolean>(true);
  const [showForward, setShowForward] = useState<boolean>(true);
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
    
    // We keep forward data points anyway so the curve can be seen, but filter history
    return displayData.filter(item => item.type === 'forward' || item.date >= cutoffDateStr);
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
    date: '2026-06-17', estr: 2.41, euribor1m: 2.45, euribor3m: 2.52, euribor6m: 2.50, euribor9m: 2.45, euribor12m: 2.38
  };

  // Helper to get active EURIBOR value
  const getEuriborValue = (ratesObj: any, maturity: string) => {
    if (!ratesObj) return undefined;
    switch (maturity) {
      case '1m': return ratesObj.euribor1m;
      case '3m': return ratesObj.euribor3m;
      case '6m': return ratesObj.euribor6m;
      case '9m': {
        if (typeof ratesObj.euribor9m === 'number') return ratesObj.euribor9m;
        const e6 = ratesObj.euribor6m;
        const e12 = ratesObj.euribor12m ?? ratesObj.euribor1y;
        if (typeof e6 === 'number' && typeof e12 === 'number') {
          return Number(((e6 + e12) / 2).toFixed(3));
        }
        return undefined;
      }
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
      case '9m': return '9 Месеца';
      case '12m': return '12 Месеца';
      default: return '3 Месеца';
    }
  };

  // Get active DFR for spread calculations
  const getLatestDfr = () => {
    if (ecbRatesData && ecbRatesData.length > 0) {
      return ecbRatesData[ecbRatesData.length - 1].dfr;
    }
    return 3.25; // fallback
  };

  const latestDfr = getLatestDfr();

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* Title Header */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 bg-purple-500 rounded-full shadow-[0_0_12px_rgba(168,85,247,0.5)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0">
              Пазарни лихвени проценти (€STR, EURIBOR & Forward)
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Текущи бенчмаркови лихви и пазарни очаквания в еврозоната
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

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Card 1: €STR */}
        <div className="stat-card relative">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 mr-1">
              <div className="flex items-center gap-1 mb-1">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                  €STR (Overnight)
                </span>
                <InfoTooltip 
                  title="€STR (Euro Short-Term Rate)"
                  definition="€STR отразява безрисковата цена на овърнайт заемането в евро за търговски банки в еврозоната. Публикува се ежедневно от ЕЦБ."
                  onAskAi={onAskAi}
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight block truncate text-purple-400">
                {typeof currentRates.estr === 'number' ? `${currentRates.estr.toFixed(2)}%` : '--%'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg border bg-[rgba(168,85,247,0.07)] border-[rgba(168,85,247,0.2)] flex items-center justify-center flex-shrink-0">
              <ArrowUpRight size={20} className="text-purple-400" />
            </div>
          </div>
          <div className="border-t border-[var(--border-color)] mt-3 pt-2">
            <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
              Последна дата: {formatDateBg(currentRates.date)}
            </span>
          </div>
        </div>

        {/* Card 2: EURIBOR with Split Horizontal Maturity Selector */}
        <div className="stat-card relative p-0 flex flex-col overflow-hidden">
          {/* Top Half */}
          <div className="p-5 flex-1">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-1">
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                    EURIBOR ({getMaturityLabel(selectedMaturity)})
                  </span>
                  {selectedMaturity === '9m' && (
                    <span className="text-[9px] bg-purple-500/15 text-purple-400 border border-purple-500/25 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">
                      Интерполиран
                    </span>
                  )}
                  <InfoTooltip 
                    title={selectedMaturity === '9m' ? 'EURIBOR 9M (Интерполиран)' : `EURIBOR ${selectedMaturity.toUpperCase()}`}
                    definition={selectedMaturity === '9m'
                      ? "След 2013 г. EMMI прекрати ежедневното самостоятелно котиране на 9-месечния EURIBOR. Стойността се изчислява по установения ISDA стандарт чрез линейна интерполация между активните бенчмаркове 6M и 12M."
                      : "EURIBOR (Euro Interbank Offered Rate) е средното лихвено ниво, при което банките в еврозоната си предоставят необезпечени кредити."}
                    onAskAi={onAskAi}
                  />
                </div>
                <span className="text-2xl font-extrabold tracking-tight block truncate text-[var(--primary)]">
                  {typeof latestEuriborInfo.value === 'number' 
                    ? `${latestEuriborInfo.value.toFixed(3)}%` 
                    : (typeof getEuriborValue(currentRates, selectedMaturity) === 'number'
                        ? `${getEuriborValue(currentRates, selectedMaturity).toFixed(3)}%`
                        : '--%')}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border bg-[rgba(19,177,91,0.07)] border-[rgba(19,177,91,0.2)] flex items-center justify-center flex-shrink-0">
                <Landmark size={20} className="text-[var(--primary)]" />
              </div>
            </div>
            <div className="mt-1">
              <span className="text-[9px] text-[var(--text-muted)] block font-medium">
                Фиксинг от: {formatDateBg(latestEuriborInfo.date || currentRates.date)}
                {selectedMaturity === '9m' && ' (6M–12M интерполация)'}
              </span>
            </div>
          </div>
          
          {/* Bottom Half: Split Segmented Row */}
          <div className="bg-white/2 border-t border-[var(--border-color)] px-3 py-2 flex items-center justify-between gap-1">
            {(['1m', '3m', '6m', '9m', '12m'] as const).map((mat) => (
              <button
                key={mat}
                onClick={() => setSelectedMaturity(mat)}
                className={`flex-1 text-[10px] font-bold py-1.5 rounded transition-all duration-150 active:scale-95 cursor-pointer text-center ${
                  selectedMaturity === mat
                    ? 'bg-[var(--primary)] text-[#081d3f] shadow-[0_0_8px_rgba(19,177,91,0.25)]'
                    : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5'
                }`}
              >
                {mat.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Card 3: Forward expectations */}
        <div className="stat-card relative">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 mr-1">
              <div className="flex items-center gap-1 mb-1">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                  3M Forward (1 Year Out)
                </span>
                <InfoTooltip 
                  title="Forward 3M EURIBOR (1Y)"
                  definition="Показва очакваната стойност на 3-месечния EURIBOR след точно 1 година, изчислена на база форуърдни суапови сделки."
                  onAskAi={onAskAi}
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight block truncate text-sky-400">
                {/* Find the forward projection 1 year out (approx June 2027) */}
                {(() => {
                  const lastItem = mockMarketHistory[mockMarketHistory.length - 1];
                  const lastForwardVal = lastItem ? lastItem.forward3m : null;
                  return typeof lastForwardVal === 'number'
                    ? `${lastForwardVal.toFixed(2)}%`
                    : '--%';
                })()}
              </span>
            </div>
            <div className="p-2.5 rounded-lg border bg-[rgba(14,165,233,0.07)] border-[rgba(14,165,233,0.2)] flex items-center justify-center flex-shrink-0">
              <Sparkles size={20} className="text-sky-400" />
            </div>
          </div>
          <div className="border-t border-[var(--border-color)] mt-3 pt-2">
            <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
              Пазарен консенсус за средата на 2027 г.
            </span>
          </div>
        </div>

      </div>

      {/* Chart Card */}
      <div className="glass-panel p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 flex-shrink-0">
          <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
            <span className="w-1.5 h-4 bg-purple-500 rounded-full shadow-[0_0_10px_rgba(168,85,247,0.4)]"></span>
            Сравнение на бенчмаркове и пазарни криви
          </h3>
          <div className="flex items-center gap-2">
            {loading && (
              <span className="text-[9px] text-purple-400 font-semibold uppercase animate-pulse">
                Синхронизиране...
              </span>
            )}
            <span className="text-[10px] bg-white/5 text-[var(--text-muted)] px-3 py-1 rounded-full font-semibold uppercase tracking-wider">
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

                <label className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer select-none text-white hover:text-sky-400 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showForward} 
                    onChange={(e) => setShowForward(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-[#0d131f] border-[var(--border-color)] text-sky-400 focus:ring-sky-500 cursor-pointer"
                  />
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-0.5 border-t-2 border-dashed border-sky-400 inline-block"></span>
                    Forward 3M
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
                    stroke="#a855f7" 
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
                    stroke="var(--primary)" 
                    strokeWidth={3} 
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={false}
                    connectNulls={true}
                  />
                )}
                {showForward && (
                  <Line 
                    type="monotone" 
                    dataKey="forward3m" 
                    name="Forward 3M Curve" 
                    stroke="#38bdf8" 
                    strokeWidth={2.5} 
                    strokeDasharray="5 5"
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
            Източник: ECB Data Portal;
          </div>
      </div>

      {/* Dynamic 2-Paragraph Report Panel */}
      <AiAnalysisPanel data={displayData} type="market" />

      {/* Historical Table & Spread Analyzer */}
      {historicalData.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in">
          <div className="mb-4">
            <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
              <Calendar size={14} />
              Исторически пазарен регистър & Спред Анализ
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] mt-1 font-medium">
              Сравнение на бенчмаркове спрямо лихвата за депозитно улеснение на ЕЦБ (DFR: {latestDfr.toFixed(2)}%)
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
              <thead className="bg-white/5 border-b border-[var(--border-color)] text-purple-400 font-semibold uppercase tracking-wider text-[9px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Дата на фиксинг</th>
                  <th className="px-4 py-3 font-semibold text-center">€STR</th>
                  <th className="px-4 py-3 font-semibold text-center">
                    EURIBOR {selectedMaturity.toUpperCase()}
                    {selectedMaturity === '9m' && <span className="block text-[8px] font-normal text-purple-400 lowercase">(интерполиран)</span>}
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
                onAskAi(`Дай ми подробен пазарен анализ на показателя "${title}".`);
                setShowTooltip(false);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-gradient-to-r from-purple-500 to-[#0ea5e9] text-[#0a0e17] font-bold text-[9px] uppercase hover:brightness-110 transition-all cursor-pointer"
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
    const isFuture = data.type === 'forward';

    return (
      <div className="bg-[rgba(10,14,23,0.9)] text-white border border-[var(--border-color)] p-3 rounded-lg shadow-xl text-xs backdrop-blur-md space-y-2">
        <p className="font-bold border-b border-white/10 pb-1.5 mb-1.5 flex items-center gap-1">
          <Calendar size={12} className="text-purple-400" />
          {bgDateStr} {isFuture && <span className="text-[9px] bg-sky-500/20 text-sky-400 px-1.5 py-0.5 rounded font-bold uppercase ml-auto">Прогноза</span>}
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
