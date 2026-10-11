import type { ReactNode } from 'react';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export interface EuBenchmarkEntry {
  code: string;
  name: string;
  value: number | null;
}

export interface ModernBenchmarkBarChartProps {
  data: EuBenchmarkEntry[];
  selectedCountry: string;
  comparedCountry?: string | null;
  title: string;
  viewMode?: 'trend' | 'eu_comparison';
  activeView?: 'trend' | 'eu_comparison';
  onViewModeChange?: (mode: 'trend' | 'eu_comparison') => void;
  onViewChange?: (mode: 'trend' | 'eu_comparison') => void;
  unit?: string;
  valueDecimals?: number;
  sourceText?: string;
  trendContent?: ReactNode;
}

export default function ModernBenchmarkBarChart({
  data,
  selectedCountry,
  comparedCountry,
  title,
  viewMode,
  activeView,
  onViewModeChange,
  onViewChange,
  unit = '%',
  valueDecimals,
  sourceText,
  trendContent
}: ModernBenchmarkBarChartProps) {
  const currentView = activeView || viewMode || 'eu_comparison';
  const handleViewChange = (v: 'trend' | 'eu_comparison') => {
    if (onViewChange) onViewChange(v);
    if (onViewModeChange) onViewModeChange(v);
  };
  
  // Custom label on top of each bar
  const renderCustomBarLabel = (props: any) => {
    const { x, y, width, value, payload } = props;
    if (value === undefined || value === null) return null;

    const val = Number(value);
    const decimals = valueDecimals !== undefined ? valueDecimals : (unit === '%' ? 2 : 0);
    const formatted = unit === '%' ? `${val.toFixed(decimals)}%` : `${val.toFixed(decimals)}`;

    const isFocus = payload?.code === selectedCountry;
    const isComp = payload?.code === comparedCountry;
    const isU2 = payload?.code === 'U2' || payload?.name === 'Еврозона';

    let strokeColor = '#2a4034';
    if (isFocus) strokeColor = '#22c55e';
    else if (isComp || isU2) strokeColor = '#3b9df5';

    const pillW = unit === '%' ? 38 : 46;
    const pillH = 16;
    const pillX = x + width / 2 - pillW / 2;
    const pillY = Math.max(4, y - 20);

    return (
      <g style={{ pointerEvents: 'none' }}>
        <rect
          x={pillX}
          y={pillY}
          width={pillW}
          height={pillH}
          rx={4}
          fill="#16241c"
          stroke={strokeColor}
          strokeWidth={1}
        />
        <text
          x={x + width / 2}
          y={pillY + 11}
          fill="#ffffff"
          fontSize={9}
          fontWeight={600}
          fontFamily="JetBrains Mono, monospace"
          textAnchor="middle"
        >
          {formatted}
        </text>
      </g>
    );
  };

  // Determine bar color by country role
  const getBarColor = (code: string) => {
    if (code === selectedCountry) return '#22c55e'; // accent-green (active focus)
    if (comparedCountry && code === comparedCountry) return '#3b9df5'; // accent-blue (comparison)
    if (code === 'U2') return '#3b9df5'; // accent-blue (Eurozone)
    return '#d9a63a'; // accent-amber (all other benchmark bars)
  };

  return (
    <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-2xl p-5 shadow-sm">
      {/* Top Header: Title & View Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--accent-green)] animate-pulse" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            {title}
          </h3>
        </div>

        {/* Tab Controls: Trend vs EU Comparison */}
        <div className="flex items-center bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl p-1 gap-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleViewChange('trend')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              currentView === 'trend'
                ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] font-bold shadow-sm'
                : 'text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-panel)]'
            }`}
          >
            Исторически тренд
          </button>
          <button
            type="button"
            onClick={() => handleViewChange('eu_comparison')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              currentView === 'eu_comparison'
                ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] font-bold shadow-sm'
                : 'text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-panel)]'
            }`}
          >
            Сравнение в ЕС
          </button>
        </div>
      </div>

      {/* Chart View Content */}
      {currentView === 'trend' ? (
        <div className="w-full h-[360px] relative">
          {trendContent}
        </div>
      ) : (
        <div className="w-full h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={data} 
              margin={{ top: 25, right: 10, left: 10, bottom: 40 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#16241c" vertical={false} />
              <XAxis 
                dataKey="code" 
                stroke="#6b7f74" 
                tick={{ fill: '#a7b8af', fontSize: 10, fontWeight: 700 }}
                interval={0}
                tickLine={false}
                axisLine={{ stroke: '#1d3127' }}
                dy={6}
              />
              <YAxis 
                stroke="#6b7f74" 
                tick={{ fill: '#8aa095', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                tickFormatter={(val) => unit === '%' ? `${val}%` : `${val}`}
                tickLine={false}
                axisLine={{ stroke: '#1d3127' }}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as EuBenchmarkEntry;
                    return (
                      <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] p-2.5 rounded-xl shadow-xl text-xs space-y-1">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--border-default)] text-[var(--accent-green)]">
                            {item.code}
                          </span>
                          <span>{item.name}</span>
                        </div>
                        <div className="text-[var(--text-muted)] font-mono font-bold text-sm">
                          {item.value !== null ? `${item.value.toFixed(valueDecimals ?? 2)}${unit}` : 'Няма данни'}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="value" 
                radius={[4, 4, 0, 0]}
                label={renderCustomBarLabel}
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={getBarColor(entry.code)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {sourceText && (
        <div className="mt-3 text-right text-[10px] text-[var(--text-muted)] font-mono">
          {sourceText}
        </div>
      )}
    </div>
  );
}
