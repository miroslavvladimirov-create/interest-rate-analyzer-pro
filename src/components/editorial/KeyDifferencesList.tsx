import type { ReactNode } from 'react';

export interface KeyDifferenceItem {
  id: string;
  label: string;
  valueText: string;
}

export interface KeyDifferencesListProps {
  ariaLabel?: string;
  heading: string;
  items: KeyDifferenceItem[];
  footerAction?: ReactNode;
}

export default function KeyDifferencesList({
  ariaLabel = 'Ключови разлики',
  heading,
  items,
  footerAction,
}: KeyDifferencesListProps) {
  if (!items || items.length === 0) {
    return null;
  }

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
          <div
            key={item.id}
            style={{
              minHeight: '52px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '0 4px',
              borderBottom: '1px solid var(--le-rule-soft)',
              color: 'var(--le-ink)',
              fontSize: '14px',
            }}
          >
            <span style={{ flex: 1, minWidth: 0 }}>{item.label}</span>
            <span
              className="le-mono"
              style={{
                fontFamily: 'var(--le-font-mono)',
                fontSize: '14px',
                fontWeight: 500,
                whiteSpace: 'nowrap',
                color: 'var(--le-ink)',
              }}
            >
              {item.valueText}
            </span>
          </div>
        ))}
      </div>

      {footerAction && (
        <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 500 }}>
          {footerAction}
        </div>
      )}
    </aside>
  );
}
