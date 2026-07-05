import React, { useState } from 'react';
import { Info, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';

export interface KpiSideData {
  title: string;
  value: string;
  period: string;
  icon: React.ReactNode;
  bgClass: string; // Background and border classes for the icon container
  infoText: string; // Explanatory text for the tooltip
  onAskAiQuery: string; // Custom methodological question for the AI
  changeText?: string;
  changeDirection?: 'up' | 'down';
  changeColorClass?: string;
}

export default function KpiCard({ data, onAskAi, isBackSide }: { data: KpiSideData; onAskAi?: (query: string) => void; isBackSide?: boolean }) {
  return (
    <div className="stat-card relative flex flex-col justify-between w-full h-full animate-fade-in">
      <KpiSideContent data={data} onAskAi={onAskAi} isBackSide={!!isBackSide} />
    </div>
  );
}

// Side Content Sub-Component
function KpiSideContent({ data, onAskAi, isBackSide }: { data: KpiSideData; onAskAi?: (query: string) => void; isBackSide: boolean }) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="flex flex-col justify-between h-full w-full">
      <div className="flex items-start justify-between">
        
        {/* Title and Tooltip */}
        <div className="flex-1 min-w-0 mr-1">
          <div className="flex flex-col mb-1.5">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                {data.title}
              </span>
            
            <div className="relative inline-block flex-shrink-0">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTooltip(!showTooltip);
                }}
                onBlur={() => setTimeout(() => setShowTooltip(false), 200)}
                className="text-gray-500 hover:text-white transition-colors p-0.5 rounded-full hover:bg-white/5 flex items-center justify-center cursor-pointer"
              >
                <Info size={11} />
              </button>
              
              {showTooltip && (
                <div 
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-[#0a0e17]/98 border border-white/10 rounded-lg shadow-2xl backdrop-blur-lg text-[10px] text-gray-200 z-50 pointer-events-auto"
                  onMouseDown={(e) => e.preventDefault()} // Keep focus, avoid closing
                >
                  <p className="mb-2 leading-relaxed text-left font-medium">{data.infoText}</p>
                  
                  {onAskAi && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskAi(data.onAskAiQuery);
                        setShowTooltip(false);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] text-[#0a0e17] font-bold text-[9px] uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                    >
                      <Sparkles size={10} />
                      Попитай AI
                    </button>
                  )}
                </div>
              )}
            </div>
            </div>
          </div>
          
          {/* Main KPI Value & Trend Indicator */}
          <div className="flex items-baseline gap-1.5 flex-wrap mt-0.5 min-w-0">
            <span className={`text-2xl font-extrabold tracking-tight block truncate ${isBackSide ? 'text-indigo-400' : 'text-[var(--primary)]'}`}>
              {data.value}
            </span>
            {data.changeText && (
              <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                data.changeColorClass || (data.changeDirection === 'up' ? 'text-[var(--primary)] bg-[var(--primary)]/10' : 'text-amber-500 bg-amber-500/10')
              }`}>
                {data.changeDirection === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {data.changeText}
              </span>
            )}
          </div>
        </div>

        {/* Icon Wrapper */}
        <div className={`p-2.5 rounded-lg border flex items-center justify-center flex-shrink-0 transition-all duration-300 ${data.bgClass}`}>
          {data.icon}
        </div>

      </div>

      {/* Date Period Footer */}
      <div className="border-t border-[var(--border-color)] mt-3 pt-2">
        <span className="text-[10px] text-[var(--text-muted)] block font-medium truncate">
          {data.period}
        </span>
      </div>
    </div>
  );
}
