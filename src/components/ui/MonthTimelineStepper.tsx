import { useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthTimelineStepperProps {
  availableDates: string[]; // sorted chronological array of date strings, e.g. '2024-01-15'
  selectedDate: string;
  onSelectDate: (date: string) => void;
  label?: string;
  enableKeyboard?: boolean;
}

export default function MonthTimelineStepper({
  availableDates,
  selectedDate,
  onSelectDate,
  label = 'ОТЧЕТЕН МЕСЕЦ',
  enableKeyboard = true
}: MonthTimelineStepperProps) {
  const currentIndex = availableDates.indexOf(selectedDate);
  const safeIndex = currentIndex >= 0 ? currentIndex : availableDates.length - 1;
  const isLatest = safeIndex === availableDates.length - 1;

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      onSelectDate(availableDates[safeIndex - 1]);
    }
  }, [safeIndex, availableDates, onSelectDate]);

  const handleNext = useCallback(() => {
    if (safeIndex < availableDates.length - 1) {
      onSelectDate(availableDates[safeIndex + 1]);
    }
  }, [safeIndex, availableDates, onSelectDate]);

  const handleLatest = useCallback(() => {
    if (availableDates.length > 0) {
      onSelectDate(availableDates[availableDates.length - 1]);
    }
  }, [availableDates, onSelectDate]);

  // Keyboard navigation with Left and Right arrow keys
  useEffect(() => {
    if (!enableKeyboard) return;

    function handleKeyDown(e: KeyboardEvent) {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboard, handlePrev, handleNext]);

  // Formatter for Bulgarian month and year
  const formatDateLabel = (dateStr: string) => {
    if (!dateStr) return '—';
    const parts = dateStr.split('-');
    if (parts.length >= 2) {
      const year = parts[0];
      const monthNum = parseInt(parts[1], 10);
      const monthsBg = [
        'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
        'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
      ];
      if (monthNum >= 1 && monthNum <= 12) {
        return `${monthsBg[monthNum - 1]} ${year}`;
      }
    }
    return dateStr;
  };

  const isStartOfYear = (dateStr: string, idx: number) => {
    if (idx === 0) return true;
    const currentYear = dateStr.slice(0, 4);
    const prevYear = availableDates[idx - 1]?.slice(0, 4);
    return currentYear !== prevYear;
  };

  return (
    <div className="flex flex-col gap-1.5 flex-1 min-w-[260px] max-w-[420px]">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
        {label}
      </span>

      {/* Stepper Control Row */}
      <div className="flex items-center gap-2 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl px-2.5 py-1.5 shadow-sm">
        {/* Prev button */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={safeIndex <= 0}
          className="p-1 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          title="Предишен месец (Стрелка наляво)"
          aria-label="Предишен месец"
        >
          <ChevronLeft size={16} />
        </button>

        {/* Date Display */}
        <div className="flex-1 text-center font-bold text-xs text-[var(--text-primary)] select-none">
          {formatDateLabel(selectedDate || availableDates[safeIndex])}
        </div>

        {/* Next button */}
        <button
          type="button"
          onClick={handleNext}
          disabled={safeIndex >= availableDates.length - 1}
          className="p-1 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          title="Следващ месец (Стрелка надясно)"
          aria-label="Следващ месец"
        >
          <ChevronRight size={16} />
        </button>

        {/* Latest button */}
        <button
          type="button"
          onClick={handleLatest}
          disabled={isLatest}
          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
            isLatest
              ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)] border border-[var(--accent-green)]/30'
              : 'bg-white/5 text-[var(--text-muted)] hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          ПОСЛЕДЕН
        </button>
      </div>

      {/* Thin Interactive Timeline Bar */}
      <div 
        className="flex items-end gap-1 h-3.5 px-2 py-0.5 bg-[var(--bg-panel)] border border-[var(--border-subtle)] rounded-lg overflow-x-auto custom-scrollbar"
        title="Кликнете на точка за избор на месец"
      >
        {availableDates.map((dateStr, idx) => {
          const isSelected = idx === safeIndex;
          const yearStart = isStartOfYear(dateStr, idx);
          
          let heightClass = 'h-1.5';
          let bgClass = 'bg-[var(--border-strong)]';

          if (isSelected) {
            heightClass = 'h-3';
            bgClass = 'bg-[var(--accent-green)] shadow-[0_0_6px_rgba(34,197,94,0.6)]';
          } else if (yearStart) {
            heightClass = 'h-2.5';
            bgClass = 'bg-[var(--text-faint)]';
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className={`flex-1 min-w-[5px] max-w-[12px] rounded-full transition-all duration-150 cursor-pointer hover:scale-150 hover:bg-[var(--border-hover)] ${heightClass} ${bgClass}`}
              title={formatDateLabel(dateStr)}
              aria-label={formatDateLabel(dateStr)}
            />
          );
        })}
      </div>
    </div>
  );
}
