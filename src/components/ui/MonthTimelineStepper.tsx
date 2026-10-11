import { useEffect, useCallback, useMemo } from 'react';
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
  const chronologicalDates = useMemo(() => {
    if (!availableDates || availableDates.length === 0) return [];
    return [...availableDates].sort((a, b) => a.localeCompare(b));
  }, [availableDates]);

  const currentIndex = chronologicalDates.indexOf(selectedDate);
  const safeIndex = currentIndex >= 0 ? currentIndex : chronologicalDates.length - 1;
  const isLatest = safeIndex === chronologicalDates.length - 1;

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      onSelectDate(chronologicalDates[safeIndex - 1]);
    }
  }, [safeIndex, chronologicalDates, onSelectDate]);

  const handleNext = useCallback(() => {
    if (safeIndex < chronologicalDates.length - 1) {
      onSelectDate(chronologicalDates[safeIndex + 1]);
    }
  }, [safeIndex, chronologicalDates, onSelectDate]);

  const handleLatest = useCallback(() => {
    if (chronologicalDates.length > 0) {
      onSelectDate(chronologicalDates[chronologicalDates.length - 1]);
    }
  }, [chronologicalDates, onSelectDate]);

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

  const isStartOfYear = (dateStr: string, idx: number, arr: string[]) => {
    if (idx === 0) return true;
    const currentYear = dateStr.slice(0, 4);
    const prevYear = arr[idx - 1]?.slice(0, 4);
    return currentYear !== prevYear;
  };

  // Timeline display window: 28 bars for crisp, visible capsules matching the mock
  const visibleTimelineDates = useMemo(() => {
    if (chronologicalDates.length <= 28) return chronologicalDates;
    const endIdx = Math.min(chronologicalDates.length, Math.max(28, safeIndex + 3));
    const startIdx = Math.max(0, endIdx - 28);
    return chronologicalDates.slice(startIdx, endIdx);
  }, [chronologicalDates, safeIndex]);

  return (
    <div className="filter-month flex flex-col gap-1.5 min-w-0">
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
          {formatDateLabel(selectedDate || chronologicalDates[safeIndex])}
        </div>

        {/* Next button */}
        <button
          type="button"
          onClick={handleNext}
          disabled={safeIndex >= chronologicalDates.length - 1}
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

      {/* Interactive Month Timeline Bar */}
      <div 
        className="w-full bg-[var(--bg-panel)] border border-[var(--border-subtle)] rounded-lg overflow-hidden"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: '3px',
          height: '26px',
          padding: '0 4px'
        }}
        title="Кликнете на стълбче за избор на месец"
      >
        {visibleTimelineDates.map((dateStr: string, idx: number) => {
          const isSelected = dateStr === (selectedDate || chronologicalDates[safeIndex]);
          const yearStart = isStartOfYear(dateStr, idx, visibleTimelineDates);
          
          let height = '10px';
          let background = '#233d30'; // Clearly visible dark emerald bar

          if (isSelected) {
            height = '26px';
            background = '#22c55e';
          } else if (yearStart) {
            height = '16px';
            background = '#3c5d4b'; // Enhanced contrast for year start
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className="transition-all duration-150 cursor-pointer hover:brightness-150 hover:scale-y-110 active:scale-95"
              style={{
                flex: '1 1 0%',
                minWidth: '4px',
                borderRadius: '2px',
                height,
                background,
                boxShadow: isSelected ? '0 0 10px rgba(34, 197, 94, 0.6)' : 'none'
              }}
              title={formatDateLabel(dateStr)}
              aria-label={formatDateLabel(dateStr)}
            />
          );
        })}
      </div>
    </div>
  );
}
