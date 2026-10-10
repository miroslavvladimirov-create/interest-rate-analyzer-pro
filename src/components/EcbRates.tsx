import { useState, useEffect } from 'react';
import { 
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Landmark, Info, Sparkles, TrendingDown, TrendingUp, Calendar, AlertCircle } from 'lucide-react';
import AiAnalysisPanel from './common/AiAnalysisPanel';
import { useTranslation } from 'react-i18next';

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
  const [loading, setLoading] = useState<boolean>(false); // No longer blocks rendering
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

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* Title Header */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 bg-[var(--primary)] rounded-full shadow-[0_0_12px_var(--primary-glow)]"></div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold !text-white uppercase tracking-wider m-0">
              {t('ecb.title')}
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              {t('ecb.subtitle')}
            </p>
          </div>
        </div>

        {usingMock && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-full text-[10px] font-semibold">
            <AlertCircle size={12} />
            <span>{t('ecb.demo_warning')}</span>
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <RateKpiCard 
          title={t('ecb.kpi.mro_title')}
          value={`${typeof currentRates.mro === 'number' ? currentRates.mro.toFixed(2) : '--'}%`}
          
          definition={t('ecb.kpi.mro_def')}
          colorClass="text-[var(--primary)]"
          bgClass="bg-[rgba(19,177,91,0.07)] border-[rgba(19,177,91,0.2)]"
          onAskAi={onAskAi}
        />
        <RateKpiCard 
          title={t('ecb.kpi.dfr_title')}
          value={`${typeof currentRates.dfr === 'number' ? currentRates.dfr.toFixed(2) : '--'}%`}
          
          definition={t('ecb.kpi.dfr_def')}
          colorClass="text-sky-400"
          bgClass="bg-[rgba(14,165,233,0.07)] border-[rgba(14,165,233,0.2)]"
          onAskAi={onAskAi}
        />
        <RateKpiCard 
          title={t('ecb.kpi.mlf_title')}
          value={`${typeof currentRates.mlf === 'number' ? currentRates.mlf.toFixed(2) : '--'}%`}
          
          definition={t('ecb.kpi.mlf_def')}
          colorClass="text-amber-500"
          bgClass="bg-[rgba(245,158,11,0.07)] border-[rgba(245,158,11,0.2)]"
          onAskAi={onAskAi}
        />
      </div>

      {/* Chart Card */}
      <div className="glass-panel p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 mb-4 flex-shrink-0">
          <h3 className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
            <span className="w-1.5 h-4 bg-[var(--primary)] rounded-full shadow-[0_0_10px_var(--primary-glow)]"></span>
            {t('ecb.chart.title')}
          </h3>
          <div className="flex items-center gap-2">
            {loading && (
              <span className="text-[9px] text-emerald-400 font-semibold uppercase animate-pulse">
                {t('ecb.chart.syncing')}
              </span>
            )}
            <span className="text-[10px] bg-white/5 text-[var(--text-muted)] px-3 py-1 rounded-full font-semibold uppercase tracking-wider">
              {t('ecb.chart.interactive')}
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
                    stroke="var(--primary)" 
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
                    stroke="#38bdf8" 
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
                    stroke="#f59e0b" 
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

// Sub-component: Rate Kpi Card
interface RateKpiCardProps {
  title: string;
  value: string;
  definition: string;
  colorClass: string;
  bgClass: string;
  onAskAi?: (query: string) => void;
}

function RateKpiCard({ title, value, definition, colorClass, bgClass, onAskAi }: RateKpiCardProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="stat-card relative">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0 mr-1">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
              {title}
            </span>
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
                        onAskAi(`Дай ми подробен финансов анализ на показателя "${title}" на ЕЦБ.`);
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
          </div>
          <span className={`text-2xl font-extrabold tracking-tight block truncate ${colorClass}`}>
            {value}
          </span>
        </div>
        <div className={`p-2.5 rounded-lg border ${bgClass} flex items-center justify-center flex-shrink-0`}>
          <Landmark size={20} className={colorClass} />
        </div>
      </div>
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
