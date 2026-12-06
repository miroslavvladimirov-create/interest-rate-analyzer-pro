export interface EditorialSegmentOption {
  id: string;
  label: string;
}

export interface SegmentedControlProps {
  ariaLabel: string;
  label?: string;
  options: EditorialSegmentOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function SegmentedControl({
  ariaLabel,
  label,
  options,
  selectedId,
  onSelect,
}: SegmentedControlProps) {
  const group = (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        padding: '3px',
        borderRadius: '10px',
        background: 'var(--le-bg-sunken)',
        gap: '2px',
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
              minHeight: '36px',
              minWidth: '44px',
              padding: '0 14px',
              borderRadius: '8px',
              border: 0,
              background: isActive ? 'var(--le-bg-raised)' : 'transparent',
              boxShadow: isActive ? 'var(--le-shadow-segment)' : 'none',
              color: 'var(--le-ink)',
              fontSize: '13px',
              fontWeight: isActive ? 600 : 500,
              cursor: 'pointer',
              transition: 'background-color 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );

  if (!label) return group;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span
        style={{
          fontSize: '11px',
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--le-text-muted)',
        }}
      >
        {label}
      </span>
      {group}
    </div>
  );
}
