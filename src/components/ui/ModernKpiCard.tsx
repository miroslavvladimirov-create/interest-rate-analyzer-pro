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

  // Color mapping based on semantic tokens
  const getColorClass = (t: KpiColorTheme) => {
    switch (t) {
      case 'purple': return 'text-[var(--accent-purple)]';
      case 'green': return 'text-[var(--accent-green)]';
      case 'blue': return 'text-[var(--accent-blue)]';
      case 'gold': return 'text-[var(--accent-gold)]';
      default: return 'text-[var(--text-primary)]';
    }
  };

  const effectiveContext = context || contextText;

  return (
    <div className="kpi-card relative bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] rounded-2xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between min-h-[115px] box-border">
      
      {/* Top Row: Label & Info Tooltip Trigger */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--text-faint)] truncate">
          {label}
        </span>

        {infoTitle && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTooltip(!showTooltip)}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="text-[var(--text-faint)] hover:text-[var(--text-primary)] p-0.5 rounded transition-colors cursor-pointer"
              title="Пояснение"
            >
              <Info size={13} />
            </button>

            {/* Hover Tooltip Dropdown */}
            {showTooltip && (
              <div className="absolute right-0 top-full mt-1.5 z-50 w-64 bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-xl p-3 shadow-2xl text-xs text-[var(--text-body)] backdrop-blur-xl animate-fade-in pointer-events-auto">
                <div className="font-bold text-white mb-1">{infoTitle}</div>
                <div className="text-[11px] leading-relaxed text-[var(--text-muted)] mb-2">
                  {infoDefinition}
                </div>
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTooltip(false);
                      onAskAi(`Какво означава показателят „${infoTitle}“ в банковата статистика на ЕЦБ/БНБ?`);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-[var(--accent-green)]/10 hover:bg-[var(--accent-green)]/20 text-[var(--accent-green)] text-[10px] font-bold transition-all cursor-pointer"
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

      {/* Middle Row: Big JetBrains Mono Number + Diff Badge */}
      <div className="my-1 flex items-baseline gap-2 flex-wrap">
        <div className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight leading-none ${getColorClass(theme)}`}>
          {prefix}{value}{suffix}
        </div>

        {diff && (
          <span className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
            diffType === 'up'
              ? 'text-[var(--accent-green)] bg-[var(--accent-green)]/10 border-[var(--accent-green)]/20'
              : diffType === 'down'
                ? 'text-[var(--accent-blue)] bg-[var(--accent-blue)]/10 border-[var(--accent-blue)]/20'
                : 'text-[var(--text-muted)] bg-[var(--border-subtle)] border-[var(--border-default)]'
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
        <div className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-snug line-clamp-2">
          {effectiveContext}
        </div>
      )}
    </div>
  );
}
