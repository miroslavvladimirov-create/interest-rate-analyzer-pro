import { useState, type ReactNode } from 'react';
import { Info, Sparkles } from 'lucide-react';

export type KpiColorTheme = 'purple' | 'green' | 'blue' | 'gold' | 'default';

interface ModernKpiCardProps {
  label: string;
  value: string | number;
  contextText?: string | ReactNode;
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

  return (
    <div className="relative bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] rounded-2xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between min-h-[115px]">
      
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

      {/* Middle Row: Big JetBrains Mono Number */}
      <div className="my-1">
        <div className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight leading-none ${getColorClass(theme)}`}>
          {prefix}{value}{suffix}
        </div>
      </div>

      {/* Bottom Row: Context description / trend */}
      {contextText && (
        <div className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-snug line-clamp-2">
          {contextText}
        </div>
      )}
    </div>
  );
}
