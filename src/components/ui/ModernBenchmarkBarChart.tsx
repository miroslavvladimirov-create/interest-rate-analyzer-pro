import type { ReactNode } from 'react';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export interface EuBenchmarkEntry {
  code: string;
  name: string;
  value: number | null;
}

interface ModernBenchmarkBarChartProps {
  data: EuBenchmarkEntry[];
  selectedCountry: string;
  comparedCountry?: string | null;
  title: string;
  viewMode: 'trend' | 'eu_comparison';
  onViewModeChange: (mode: 'trend' | 'eu_comparison') => void;
  unit?: string;
  trendContent?: ReactNode;
}

export default function ModernBenchmarkBarChart({
  data,
  selectedCountry,
  comparedCountry,
  title,
  viewMode,
  onViewModeChange,
  unit = '%',
  trendContent
}: ModernBenchmarkBarChartProps) {
  
  // Custom label on top of each bar
  const renderCustomBarLabel = (props: any) => {
    const { x, y, width, value, payload } = props;
    if (value === undefined || value === null) return null;

    const val = Number(value);
    const formatted = unit === '%' ? `${val.toFixed(2)}%` : `${val.toFixed(0)}`;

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
          fill="#0d1611"
          stroke={strokeColor}
          strokeWidth={1}
        />
        <text
          x={x + width / 2}
          y={pillY + pillH / 2 + 1}
          fill="#ffffff"
          textAnchor="middle"
          dominantBaseline="middle"
          style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 'bold' }}
        >
          {formatted}
        </text>
      </g>
    );
  };

  const getBarColor = (code: string) => {
    if (code === selectedCountry) return '#22c55e'; // Focus country: green
    if (comparedCountry && code === comparedCountry) return '#3b9df5'; // Compared: blue
    if (code === 'U2' || code === 'EZ') return '#3b9df5'; // Eurozone: blue
    return '#d9a63a'; // All others: bright amber
  };

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-sm space-y-4">
      
      {/* Header Row: Title & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-green)]">
            Европейски Бенчмарк
          </span>
          <h3 className="text-sm font-bold text-white mt-0.5">
            {title}
          </h3>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-xl">
          <button
            type="button"
            onClick={() => onViewModeChange('trend')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'trend'
                ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] shadow-[0_2px_8px_rgba(34,197,94,0.3)]'
                : 'text-[var(--text-muted)] hover:text-white'
            }`}
          >
            Исторически тренд
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('eu_comparison')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'eu_comparison'
                ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)] shadow-[0_2px_8px_rgba(34,197,94,0.3)]'
                : 'text-[var(--text-muted)] hover:text-white'
            }`}
          >
            Сравнение в ЕС
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'trend' ? (
        <div>
          {trendContent}
        </div>
      ) : (
        <div className="h-[360px] sm:h-[400px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 25, right: 10, left: -15, bottom: 25 }}
            >
              <CartesianGrid stroke="#16241c" strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="code" 
                tick={{ fill: '#a7b8af', fontSize: 10, fontWeight: 700 }}
                interval={0}
                tickLine={false}
                axisLine={{ stroke: '#1d3127' }}
              />
              <YAxis 
                tick={{ fill: '#6b7f74', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                tickFormatter={(val) => `${val}${unit === '%' ? '%' : ''}`}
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
                          {item.value !== null ? `${item.value.toFixed(2)}${unit}` : 'Няма данни'}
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
    </div>
  );
}
