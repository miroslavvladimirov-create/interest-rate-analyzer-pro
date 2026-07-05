import { useState, useEffect } from 'react';
import { Sparkles, Activity, ShieldAlert } from 'lucide-react';
import { generateDynamicAnalysis } from '../../utils/mathAnalysis';

interface AiAnalysisPanelProps {
  data: any[];
  type: 'ecb' | 'market' | 'mortgages' | 'dashboard_mortgage' | 'dashboard_consumer';
}

export default function AiAnalysisPanel({ data, type }: AiAnalysisPanelProps) {
  const [paragraphs, setParagraphs] = useState<string[]>([]);

  useEffect(() => {
    const analysis = generateDynamicAnalysis(data, type);
    setParagraphs(analysis);
  }, [data, type]);

  if (paragraphs.length === 0) return null;

  return (
    <div className="glass-panel border-l-4 border-l-[var(--primary)] mt-6 p-5 relative overflow-hidden animate-fade-in">
      
      {/* Decorative background light */}
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-[rgba(0,240,255,0.02)] rounded-full filter blur-xl pointer-events-none"></div>
      
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[rgba(0,240,255,0.06)] rounded-lg border border-[rgba(0,240,255,0.1)] flex items-center justify-center">
            <Sparkles size={14} className="text-[var(--primary)] animate-pulse" />
          </div>
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Анализ MV Consult & AI
          </span>
        </div>
        
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 text-[9px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          <Activity size={10} className="text-[var(--primary)]" />
          <span>Динамично изчислен</span>
        </div>
      </div>

      {/* Narrative Paragraphs */}
      <div className="space-y-3.5 text-xs text-[var(--text-muted)] leading-relaxed font-medium">
        {paragraphs.map((p, index) => (
          <p key={index} className="m-0 text-justify">
            {p}
          </p>
        ))}
      </div>

      {/* Copy Prevention Note */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] text-gray-500 font-semibold uppercase tracking-wider">
        <ShieldAlert size={10} className="text-amber-500/80" />
        <span>Защитено авторско съдържание. Копирането е забранено.</span>
      </div>

    </div>
  );
}
