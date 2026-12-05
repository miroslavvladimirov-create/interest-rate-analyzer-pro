export interface PeriodPillOption {
  id: string;
  label: string;
}

export interface PeriodPillsProps {
  options: PeriodPillOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

export default function PeriodPills({
  options,
  selectedId,
  onSelect,
  ariaLabel = 'Период',
}: PeriodPillsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        gap: '4px',
      }}
    >
      {options.map((opt) => {
        const isActive = opt.id === selectedId;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(opt.id)}
            style={{
              height: '40px',
              minWidth: '44px',
              padding: '0 14px',
              borderRadius: '999px',
              border: isActive
                ? '1px solid var(--le-ink)'
                : '1px solid var(--le-control-border)',
              background: isActive ? 'var(--le-ink)' : 'transparent',
              color: isActive ? 'var(--le-bg-raised)' : 'var(--le-ink)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
