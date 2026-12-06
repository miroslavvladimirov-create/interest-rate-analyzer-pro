import { useState } from 'react';

export interface DotStripPoint {
  code: string;
  name: string;
  value: number | null;
  formattedValue: string;
}

export interface DotStripProps {
  points: DotStripPoint[];
  selectedCode: string;
  comparedCode?: string | null;
  u2Value: number | null;
  u2FormattedValue: string;
  minVal: number | null;
  maxVal: number | null;
  ariaLabel: string;
}

export default function DotStrip({
  points,
  selectedCode,
  comparedCode = null,
  u2Value,
  u2FormattedValue,
  minVal,
  maxVal,
  ariaLabel,
}: DotStripProps) {
  const [hoveredItem, setHoveredItem] = useState<{
    name: string;
    valueText: string;
    leftPct: number;
  } | null>(null);

  const validPoints = points.filter(
    (p): p is DotStripPoint & { value: number } =>
      p.value !== null && Number.isFinite(p.value)
  );

  if (validPoints.length === 0 || minVal === null || maxVal === null) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        style={{
          position: 'relative',
          height: '28px',
          display: 'flex',
          alignItems: 'center',
          color: 'var(--le-text-muted)',
          fontSize: '12px',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '2px',
            background: 'var(--le-rule-soft)',
          }}
        />
      </div>
    );
  }

  const span = maxVal - minVal;
  const toLeftPct = (val: number): number => {
    if (span <= 0) return 50;
    const raw = ((val - minVal) / span) * 92 + 4;
    return Math.min(96, Math.max(4, raw));
  };

  // Order rendering back-to-front so compared and selected dots stay visible on top
  const orderedPoints = [...validPoints].sort((a, b) => {
    const rankWeight = (code: string) =>
      code === selectedCode ? 3 : code === comparedCode ? 2 : 1;
    return rankWeight(a.code) - rankWeight(b.code);
  });

  const u2LeftPct =
    u2Value !== null && Number.isFinite(u2Value) ? toLeftPct(u2Value) : null;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      style={{
        position: 'relative',
        height: '28px',
        width: '100%',
      }}
    >
      {/* Baseline horizontal track */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '13px',
          height: '2px',
          background: 'var(--le-rule-soft)',
        }}
      />

      {/* Country dots */}
      {orderedPoints.map((pt) => {
        const isSelected = pt.code === selectedCode;
        const isCompared = Boolean(comparedCode && pt.code === comparedCode && !isSelected);
        const size = isSelected || isCompared ? 14 : 8;
        const leftPct = toLeftPct(pt.value);
        const bg = isSelected
          ? 'var(--le-accent)'
          : isCompared
            ? 'var(--le-series-2)'
            : 'var(--le-rule)';

        return (
          <span
            key={pt.code}
            title={`${pt.name}: ${pt.formattedValue}`}
            onMouseEnter={() =>
              setHoveredItem({
                name: pt.name,
                valueText: pt.formattedValue,
                leftPct,
              })
            }
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              position: 'absolute',
              top: `${14 - size / 2}px`,
              left: `${leftPct.toFixed(2)}%`,
              width: `${size}px`,
              height: `${size}px`,
              marginLeft: `-${size / 2}px`,
              borderRadius: '999px',
              background: bg,
              boxShadow:
                isSelected || isCompared ? '0 0 0 2px var(--le-bg-paper)' : 'none',
              zIndex: isSelected ? 4 : isCompared ? 3 : 1,
              cursor: 'default',
            }}
          />
        );
      })}

      {/* Eurozone aggregate vertical dashed marker */}
      {u2LeftPct !== null && (
        <span
          title={`Еврозона (агрегат): ${u2FormattedValue}`}
          onMouseEnter={() =>
            setHoveredItem({
              name: 'Еврозона (агрегат)',
              valueText: u2FormattedValue,
              leftPct: u2LeftPct,
            })
          }
          onMouseLeave={() => setHoveredItem(null)}
          style={{
            position: 'absolute',
            top: '4px',
            left: `${u2LeftPct.toFixed(2)}%`,
            width: '8px',
            marginLeft: '-4px',
            height: '20px',
            display: 'flex',
            justifyContent: 'center',
            zIndex: 2,
            cursor: 'default',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 0,
              height: '20px',
              borderLeft: '2px dashed var(--le-zero-line)',
            }}
          />
        </span>
      )}

      {/* Lightweight hover tooltip */}
      {hoveredItem && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            bottom: '32px',
            left: `${Math.min(84, Math.max(16, hoveredItem.leftPct)).toFixed(1)}%`,
            transform: 'translateX(-50%)',
            background: 'var(--le-bg-raised)',
            border: '1px solid var(--le-rule)',
            borderRadius: '6px',
            boxShadow: 'var(--le-shadow-segment)',
            padding: '5px 9px',
            fontSize: '12px',
            lineHeight: 1.3,
            whiteSpace: 'nowrap',
            zIndex: 30,
            pointerEvents: 'none',
            color: 'var(--le-ink)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span style={{ fontWeight: 600 }}>{hoveredItem.name}:</span>
          <span
            className="le-mono"
            style={{ fontFamily: 'var(--le-font-mono)', fontWeight: 500 }}
          >
            {hoveredItem.valueText}
          </span>
        </div>
      )}
    </div>
  );
}
