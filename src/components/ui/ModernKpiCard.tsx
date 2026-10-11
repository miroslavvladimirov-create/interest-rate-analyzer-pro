import { useState, type ReactNode } from 'react';
import { Info, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';

export type KpiColorTheme = 'purple' | 'green' | 'blue' | 'gold' | 'default';

export interface ModernKpiCardProps {
  label: string;
  value: string | number;
  contextText?: string | ReactNode;
  context?: string | ReactNode;
  diff?: string;
  diffType?: 'up' | 'down' | 'neutral';
  diffLabel?: string;
  theme?: KpiColorTheme;
  infoTitle?: string;
  infoDefinition?: string;
  onAskAi?: (query: string) => void;
  prefix?: string;
  suffix?: string;
}

export default function ModernKpiCard({
  label,
  value,
  contextText,
  context,
  diff,
  diffType,
  diffLabel,
  theme = 'green',
  infoTitle,
  infoDefinition,
  onAskAi,
  prefix,
  suffix
}: ModernKpiCardProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  // Color mapping based on semantic tokens: 1=purple #a78bfa, 2=green #22c55e, 3=blue #3b9df5, 4=gold #fbbf24
  const getColorStyle = (t: KpiColorTheme) => {
    switch (t) {
      case 'purple': return { color: '#a78bfa' };
      case 'green': return { color: '#22c55e' };
      case 'blue': return { color: '#3b9df5' };
      case 'gold': return { color: '#fbbf24' };
      default: return { color: '#ffffff' };
    }
  };

  const effectiveContext = context || contextText;

  return (
    <div className="kpi-card relative">
      
      {/* Top Row: Label & Info Tooltip Trigger */}
      <div className="flex items-center justify-between gap-2">
        <span className="kpi-label truncate">
          {label}
        </span>

        {infoTitle && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTooltip(!showTooltip)}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="text-[#6b7f74] hover:text-[#ffffff] p-0.5 rounded transition-colors cursor-pointer"
              title="Пояснение"
            >
              <Info size={13} />
            </button>

            {/* Hover Tooltip Dropdown */}
            {showTooltip && (
              <div className="absolute right-0 top-full mt-1.5 z-50 w-64 bg-[#0d1611] border border-[#1d3127] rounded-xl p-3 shadow-2xl text-xs text-[#d7e3dc] backdrop-blur-xl animate-fade-in pointer-events-auto">
                <div className="font-bold text-white mb-1">{infoTitle}</div>
                <div className="text-[11px] leading-relaxed text-[#8aa095] mb-2">
                  {infoDefinition}
                </div>
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTooltip(false);
                      onAskAi(`Какво означава показателят „${infoTitle}“ в банковата статистика на ЕЦБ/БНБ?`);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-[#22c55e]/10 hover:bg-[#22c55e]/20 text-[#22c55e] text-[10px] font-bold transition-all cursor-pointer"
                  >
                    <Sparkles size={11} />
                    <span>Попитай AI за детайли</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Middle Row: Big JetBrains Mono 32px Number + Diff Badge */}
      <div className="flex items-baseline gap-2 flex-wrap">
        <div 
          className="kpi-value font-mono"
          style={getColorStyle(theme)}
        >
          {prefix}{value}{suffix}
        </div>

        {diff && (
          <span className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
            diffType === 'up'
              ? 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/20'
              : diffType === 'down'
                ? 'text-[#3b9df5] bg-[#3b9df5]/10 border-[#3b9df5]/20'
                : 'text-[#8aa095] bg-[#16241c] border-[#1d3127]'
          }`}>
            {diffType === 'up' && <TrendingUp size={10} />}
            {diffType === 'down' && <TrendingDown size={10} />}
            <span>{diff}</span>
            {diffLabel && <span className="opacity-70 font-sans text-[9px] ml-0.5">{diffLabel}</span>}
          </span>
        )}
      </div>

      {/* Bottom Row: Context description */}
      {effectiveContext && (
        <div className="kpi-context">
          {effectiveContext}
        </div>
      )}
    </div>
  );
}
