export interface LegendPillItem {
  id: string;
  label: string;
  color: string;
  active: boolean;
  isLead?: boolean;
  swatchHeight?: number;
}

export interface LegendPillsProps {
  items: LegendPillItem[];
  onToggle: (id: string) => void;
  ariaLabel?: string;
}

export default function LegendPills({
  items,
  onToggle,
  ariaLabel = 'Серии на графиката',
}: LegendPillsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.active}
          onClick={() => onToggle(item.id)}
          style={{
            height: '38px',
            minWidth: '44px',
            padding: '0 12px',
            borderRadius: '999px',
            border: '1px solid var(--le-control-border)',
            background: item.active ? 'var(--le-bg-panel)' : 'transparent',
            color: item.active ? 'var(--le-ink)' : 'var(--le-text-muted)',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'background-color 0.15s ease, color 0.15s ease',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '18px',
              height: item.swatchHeight
                ? `${item.swatchHeight}px`
                : item.isLead
                  ? '4px'
                  : '3px',
              borderRadius: item.swatchHeight && item.swatchHeight >= 6 ? '1px' : '2px',
              background: item.active ? item.color : 'var(--le-control-border)',
              flexShrink: 0,
            }}
          />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
