import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  formatDecimal,
  formatDateDdMmYyyy,
} from '../../utils/formatDisplay';

/**
 * Shared Recharts theme & helpers for Light Editorial ("Посока B")
 * Source of truth: DESIGN-SPEC.md §4
 *
 * Zero hex values — strictly references --le-* CSS custom properties.
 */

export const EDITORIAL_CHART_COLORS = {
  series1: 'var(--le-series-1)', // Водеща серия (MRO, Euribor, Средна лихва)
  series2: 'var(--le-series-2)', // Синьо (DFR, ГПР)
  series3: 'var(--le-series-3)', // Оранжево (MLF)
  series4: 'var(--le-series-4)', // Виолетово (€STR, Цена на финансиране)
  seriesNeutral: 'var(--le-series-neutral)',
  bandCorridor: 'var(--le-band-corridor)',
  bandSpread: 'var(--le-band-spread)',
  phaseBg: 'var(--le-bg-phase)',
  grid: 'var(--le-grid)',
  zeroLine: 'var(--le-zero-line)',
  selectedMarker: 'var(--le-accent)',
} as const;

export const EDITORIAL_STROKE = {
  lead: 2.8,
  secondary: 2,
} as const;

export const EDITORIAL_GRID_PROPS = {
  vertical: false,
  stroke: EDITORIAL_CHART_COLORS.grid,
} as const;

export const EDITORIAL_AXIS_TICK_STYLE = {
  fill: 'var(--le-text-muted)',
  fontSize: 11,
  fontFamily: 'var(--le-font-mono)',
} as const;

export function formatAxisPercent(value: number, decimals: number = 2): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  return `${formatDecimal(value, decimals)}%`;
}

export function formatAxisDate(dateStr: string, period?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length >= 2) {
    if (period === '1y' || period === '2y') {
      return `${parts[1]}.${parts[0]}`;
    }
    return parts[0];
  }
  return dateStr;
}

export interface EditorialTooltipSeriesConfig {
  dataKey: string;
  label: string;
  color: string;
  decimals?: number;
  unit?: string;
}

export interface EditorialChartTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  seriesConfig?: EditorialTooltipSeriesConfig[];
  dateFormatter?: (dateStr: string) => string;
  extraFooter?: (row: any) => ReactNode;
}

export function EditorialChartTooltip({
  active,
  payload,
  seriesConfig,
  dateFormatter = formatDateDdMmYyyy,
  extraFooter,
}: EditorialChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const rowData = payload[0]?.payload;
  if (!rowData) return null;

  const dateText = rowData.date ? dateFormatter(String(rowData.date)) : '';

  // Filter out range/area helper series (where value is an array [low, high] or unnamed)
  const itemsToRender = seriesConfig
    ? seriesConfig
        .map((cfg) => {
          const rawVal = rowData[cfg.dataKey];
          if (typeof rawVal !== 'number' || Number.isNaN(rawVal)) return null;
          return {
            key: cfg.dataKey,
            label: cfg.label,
            color: cfg.color,
            formatted: `${formatDecimal(rawVal, cfg.decimals ?? 2)}${cfg.unit ?? '%'}`,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : payload
        .filter(
          (entry: any) =>
            typeof entry.value === 'number' &&
            !Array.isArray(entry.value) &&
            entry.dataKey !== 'corridorRange'
        )
        .map((entry: any) => ({
          key: String(entry.dataKey),
          label: String(entry.name || entry.dataKey),
          color: String(entry.stroke || entry.color || 'var(--le-ink)'),
          formatted: `${formatDecimal(entry.value, 2)}%`,
        }));

  if (itemsToRender.length === 0) return null;

  return (
    <div
      style={{
        background: 'var(--le-bg-raised)',
        border: '1px solid var(--le-rule-soft)',
        borderRadius: '4px',
        padding: '10px 12px',
        boxShadow: 'var(--le-shadow-segment)',
        color: 'var(--le-ink)',
        fontFamily: 'var(--le-font-sans)',
        fontSize: '12px',
        minWidth: '180px',
      }}
    >
      {dateText && (
        <div
          style={{
            fontWeight: 600,
            color: 'var(--le-ink)',
            borderBottom: '1px solid var(--le-rule-soft)',
            paddingBottom: '6px',
            marginBottom: '8px',
            fontFamily: 'var(--le-font-mono)',
            fontSize: '11px',
          }}
        >
          {dateText}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {itemsToRender.map((item) => (
          <div
            key={item.key}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--le-text-secondary)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '12px',
                  height: '3px',
                  borderRadius: '1px',
                  background: item.color,
                  flexShrink: 0,
                }}
              />
              <span>{item.label}</span>
            </span>
            <span
              className="le-mono"
              style={{
                fontFamily: 'var(--le-font-mono)',
                fontWeight: 500,
                color: 'var(--le-ink)',
              }}
            >
              {item.formatted}
            </span>
          </div>
        ))}
      </div>

      {extraFooter && (
        <div
          style={{
            marginTop: '8px',
            paddingTop: '6px',
            borderTop: '1px solid var(--le-rule-soft)',
            fontSize: '11px',
            color: 'var(--le-text-muted)',
            fontFamily: 'var(--le-font-mono)',
          }}
        >
          {extraFooter(rowData)}
        </div>
      )}
    </div>
  );
}

export interface EditorialChartBoxProps {
  height?: number;
  children: (width: number, height: number) => ReactNode;
}

/**
 * Deterministic chart size container for Recharts 3:
 * Measures exact pixel width synchronously via useLayoutEffect + ResizeObserver
 * (without ResponsiveContainer's initial -1x-1 render or throttle race) so charts
 * never mount blank on initial load or rapid viewport changes.
 */
export function EditorialChartBox({
  height = 360,
  children,
}: EditorialChartBoxProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 800;
    const vw = window.innerWidth || 1240;
    const containerPad = vw <= 640 ? 60 : 92;
    return Math.max(260, Math.min(vw, 1240) - containerPad);
  });

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width || el.clientWidth || 0);
      if (w > 0) {
        setMeasuredWidth((prev) => (prev === w ? prev : w));
      }
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(el);
      if (document.documentElement) {
        ro.observe(document.documentElement);
      }
    }

    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => measure()).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('load', measure);
    };
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const timer = window.setTimeout(() => {
      const w = Math.round(el.getBoundingClientRect().width || el.clientWidth || 0);
      if (w > 0) {
        setMeasuredWidth((prev) => (prev === w ? prev : w));
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      ref={boxRef}
      style={{
        width: '100%',
        height: `${height}px`,
        minWidth: 0,
        position: 'relative',
      }}
    >
      {measuredWidth > 0 ? children(measuredWidth, height) : null}
    </div>
  );
}
