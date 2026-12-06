import { useLayoutEffect, useRef, useState } from 'react';
import { formatMonthYearBg } from '../../utils/formatDisplay';

export type PolicyPhaseKind = 'tightening' | 'easing' | 'negative';

export interface PhaseRibbonSegment {
  x1: number;
  x2: number;
  startDate: string;
  endDate: string;
  label: string;
  kind: PolicyPhaseKind;
}

export interface PhaseRibbonProps {
  domain: [number, number];
  segments: PhaseRibbonSegment[];
  /** Exact left pixel offset matching ChartPanel border + paddingLeft + Recharts margin.left + YAxis width */
  leftOffsetPx?: number;
  /** Exact right pixel offset matching ChartPanel border + paddingRight + Recharts margin.right */
  rightOffsetPx?: number;
}

function getPhaseColorVar(kind: PolicyPhaseKind): string {
  switch (kind) {
    case 'tightening':
      return 'var(--le-delta-up)';
    case 'easing':
      return 'var(--le-delta-down)';
    case 'negative':
      return 'var(--le-zero-line)';
  }
}

const LEGEND_ITEMS: Array<{ kind: PolicyPhaseKind; label: string }> = [
  { kind: 'tightening', label: 'Затягане' },
  { kind: 'easing', label: 'Облекчаване' },
  { kind: 'negative', label: 'Отрицателни лихви' },
];

export default function PhaseRibbon({
  domain,
  segments,
  leftOffsetPx = 69,
  rightOffsetPx = 33,
}: PhaseRibbonProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 720;
    const vw = window.innerWidth || 1240;
    const pad = vw <= 640 ? 32 : 64;
    return Math.max(180, Math.min(vw, 1240) - pad - leftOffsetPx - rightOffsetPx);
  });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const update = () => {
      const w = el.getBoundingClientRect().width || el.clientWidth || 0;
      if (w > 0) {
        setTrackWidth((prev) => (Math.abs(prev - w) < 0.5 ? prev : w));
      }
    };
    update();
    const rafId = window.requestAnimationFrame(update);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => update());
      ro.observe(el);
      if (document.documentElement) {
        ro.observe(document.documentElement);
      }
    }

    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => update()).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('load', update);
    };
  }, [leftOffsetPx, rightOffsetPx]);

  const [minTs, maxTs] = domain;
  const domainValid = Number.isFinite(minTs) && Number.isFinite(maxTs) && maxTs > minTs;
  const totalSpan = domainValid ? Math.max(1, maxTs - minTs) : 1;

  // Compute pixel geometry with exact 2px gap between touching/adjacent segments
  const computedSegments = (() => {
    if (!domainValid || trackWidth <= 0 || segments.length === 0) return [];

    const raw = segments.map((seg) => {
      const clampedStart = Math.max(minTs, Math.min(maxTs, seg.x1));
      const clampedEnd = Math.max(minTs, Math.min(maxTs, seg.x2));
      return {
        ...seg,
        leftPx: ((clampedStart - minTs) / totalSpan) * trackWidth,
        rightPx: ((clampedEnd - minTs) / totalSpan) * trackWidth,
      };
    });

    for (let i = 1; i < raw.length; i++) {
      const prev = raw[i - 1];
      const cur = raw[i];
      const gap = cur.leftPx - prev.rightPx;
      if (gap < 2) {
        const adjust = (2 - gap) / 2;
        prev.rightPx = Math.max(prev.leftPx, prev.rightPx - adjust);
        cur.leftPx = Math.min(cur.rightPx, cur.leftPx + adjust);
      }
    }

    return raw
      .map((item) => ({
        ...item,
        widthPx: Math.max(0, item.rightPx - item.leftPx),
      }))
      .filter((item) => item.widthPx > 0.5);
  })();

  const hasAnyLabel = computedSegments.some((s) => s.widthPx >= 80);

  return (
    <div
      aria-label="Фази на паричната политика"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Aligned Ribbon Track Container */}
      <div
        style={{
          paddingLeft: `${leftOffsetPx}px`,
          paddingRight: `${rightOffsetPx}px`,
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div
          ref={trackRef}
          style={{
            position: 'relative',
            width: '100%',
            paddingTop: hasAnyLabel ? '18px' : '0px',
          }}
        >
          {/* Labels above segments (>= 80px wide) */}
          {hasAnyLabel &&
            computedSegments.map((seg, idx) => {
              if (seg.widthPx < 80) return null;
              return (
                <span
                  key={`lbl-${seg.label}-${seg.startDate}-${idx}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: `${seg.leftPx}px`,
                    maxWidth: `${seg.widthPx}px`,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontSize: '11px',
                    fontWeight: 600,
                    lineHeight: 1.2,
                    color: 'var(--le-text-secondary)',
                    pointerEvents: 'none',
                  }}
                >
                  {seg.label}
                </span>
              );
            })}

          {/* 6px Ribbon Baseline */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '6px',
              background: 'var(--le-rule-soft)',
              borderRadius: '2px',
            }}
          >
            {computedSegments.map((seg, idx) => {
              const periodRange = `${formatMonthYearBg(seg.startDate)} – ${formatMonthYearBg(
                seg.endDate
              )}`;
              const tooltipTitle = `${seg.label}: ${periodRange}`;
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={`seg-${seg.label}-${seg.startDate}-${idx}`}
                  title={tooltipTitle}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${seg.leftPx}px`,
                    width: `${seg.widthPx}px`,
                    borderRadius: '1px',
                    cursor: 'default',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '1px',
                      background: getPhaseColorVar(seg.kind),
                      opacity: isHovered ? 0.55 : 0.35,
                      transition: 'opacity 0.15s ease',
                    }}
                  />

                  {isHovered && (
                    <div
                      role="tooltip"
                      style={{
                        position: 'absolute',
                        bottom: '12px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'var(--le-bg-raised)',
                        border: '1px solid var(--le-rule-soft)',
                        borderRadius: '4px',
                        padding: '4px 8px',
                        boxShadow: 'var(--le-shadow-segment)',
                        fontSize: '11px',
                        fontWeight: 500,
                        color: 'var(--le-ink)',
                        whiteSpace: 'nowrap',
                        zIndex: 20,
                        pointerEvents: 'none',
                      }}
                    >
                      <strong>{seg.label}</strong> · {periodRange}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Small 3-item Phase Legend below the ribbon */}
      <div
        style={{
          paddingLeft: `${leftOffsetPx}px`,
          paddingRight: `${rightOffsetPx}px`,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '6px 16px',
          fontSize: '12px',
          color: 'var(--le-text-muted)',
        }}
      >
        {LEGEND_ITEMS.map((item) => (
          <span
            key={item.kind}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '12px',
                height: '6px',
                borderRadius: '1px',
                background: getPhaseColorVar(item.kind),
                opacity: 0.35,
                flexShrink: 0,
              }}
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
