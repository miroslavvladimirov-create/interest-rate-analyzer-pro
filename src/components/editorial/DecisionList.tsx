import type { ReactNode } from 'react';
import DeltaText from './DeltaText';

export interface DecisionListItem {
  id: string;
  label: string;
  deltaDiff?: number | null;
  deltaCustom?: ReactNode;
  valueText: string;
  isSelected: boolean;
}

export interface DecisionListProps {
  ariaLabel?: string;
  heading: string;
  items: DecisionListItem[];
  onSelect: (id: string) => void;
}

export default function DecisionList({
  ariaLabel = 'Решения на УС',
  heading,
  items,
  onSelect,
}: DecisionListProps) {
  return (
    <aside
      aria-label={ariaLabel}
      style={{
        flex: '1 1 320px',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--le-text-secondary)',
        }}
      >
        {heading}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderTop: '2px solid var(--le-rule-strong)',
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.isSelected}
            onClick={() => onSelect(item.id)}
            style={{
              minHeight: '48px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '0 10px',
              border: 0,
              borderBottom: '1px solid var(--le-rule-soft)',
              background: item.isSelected ? 'var(--le-bg-selected)' : 'transparent',
              cursor: 'pointer',
              textAlign: 'left',
              color: 'var(--le-ink)',
              fontSize: '14px',
              transition: 'background-color 0.15s ease',
            }}
          >
            <span
              style={{
                flex: 1,
                minWidth: 0,
                fontWeight: item.isSelected ? 600 : 400,
              }}
            >
              {item.label}
            </span>

            <span>
              {item.deltaCustom !== undefined ? (
                item.deltaCustom
              ) : (
                <DeltaText
                  diff={item.deltaDiff}
                  includeUnit={false}
                  fontSize="13px"
                />
              )}
            </span>

            <span
              className="le-mono"
              style={{
                fontFamily: 'var(--le-font-mono)',
                fontSize: '13px',
                minWidth: '54px',
                textAlign: 'right',
                color: 'var(--le-ink)',
              }}
            >
              {item.valueText}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
