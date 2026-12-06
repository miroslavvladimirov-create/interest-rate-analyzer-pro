import type { CSSProperties, ReactNode } from 'react';

export interface FigureRowProps {
  ariaLabel?: string;
  children: ReactNode;
}

export function FigureRow({
  ariaLabel = 'Ключови стойности',
  children,
}: FigureRowProps) {
  return (
    <section aria-label={ariaLabel} className="le-figure-row">
      {children}
    </section>
  );
}

export interface FigureCellProps {
  label: string;
  swatchColor: string;
  swatchHeight?: number;
  value: string;
  valueStyle?: CSSProperties;
  unit?: string;
  delta?: ReactNode;
  description?: ReactNode;
}

export function FigureCell({
  label,
  swatchColor,
  swatchHeight = 3,
  value,
  valueStyle,
  unit,
  delta,
  description,
}: FigureCellProps) {
  return (
    <div className="le-figure-cell">
      {/* Label with colored bar prefix */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <span
          aria-hidden="true"
          style={{
            width: '18px',
            height: `${swatchHeight}px`,
            background: swatchColor,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--le-text-secondary)',
            lineHeight: 1.3,
          }}
        >
          {label}
        </span>
      </div>

      {/* Big Serif Number + Unit */}
      <div className="le-figure-value" style={valueStyle}>
        {value}
        {unit && <span className="le-figure-unit">{unit}</span>}
      </div>

      {/* Delta Row */}
      {delta && <div>{delta}</div>}

      {/* Optional Explanatory Caption */}
      {description && (
        <div
          style={{
            fontSize: '12px',
            color: 'var(--le-text-muted)',
            lineHeight: 1.45,
          }}
        >
          {description}
        </div>
      )}
    </div>
  );
}

export default FigureRow;
