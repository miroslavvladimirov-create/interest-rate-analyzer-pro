import { formatBasisPoints, formatPercent } from '../../utils/formatDisplay';
import { EDITORIAL_CHART_COLORS } from './chartTheme';

export interface TermStructureRowItem {
  id: string;
  label: string;
  value: number | null | undefined;
  decimals: number;
  color: string;
  isSelected?: boolean;
}

export interface TermStructurePanelProps {
  title?: string;
  estr: number | null | undefined;
  euribor1m: number | null | undefined;
  euribor3m: number | null | undefined;
  euribor6m: number | null | undefined;
  euribor12m: number | null | undefined;
  selectedMaturity: '1m' | '3m' | '6m' | '12m';
}

function isFiniteRate(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export default function TermStructurePanel({
  title = 'Срочна структура днес',
  estr,
  euribor1m,
  euribor3m,
  euribor6m,
  euribor12m,
  selectedMaturity,
}: TermStructurePanelProps) {
  const rows: TermStructureRowItem[] = [
    {
      id: 'estr',
      label: '€STR',
      value: estr,
      decimals: 2,
      color: EDITORIAL_CHART_COLORS.series4,
      isSelected: false,
    },
    {
      id: '1m',
      label: 'Euribor 1M',
      value: euribor1m,
      decimals: 3,
      color: EDITORIAL_CHART_COLORS.series1,
      isSelected: selectedMaturity === '1m',
    },
    {
      id: '3m',
      label: 'Euribor 3M',
      value: euribor3m,
      decimals: 3,
      color: EDITORIAL_CHART_COLORS.series1,
      isSelected: selectedMaturity === '3m',
    },
    {
      id: '6m',
      label: 'Euribor 6M',
      value: euribor6m,
      decimals: 3,
      color: EDITORIAL_CHART_COLORS.series1,
      isSelected: selectedMaturity === '6m',
    },
    {
      id: '12m',
      label: 'Euribor 12M',
      value: euribor12m,
      decimals: 3,
      color: EDITORIAL_CHART_COLORS.series1,
      isSelected: selectedMaturity === '12m',
    },
  ];

  const validAbsValues = rows
    .map((r) => (isFiniteRate(r.value) ? Math.abs(r.value) : null))
    .filter((v): v is number => v !== null);

  const maxAbs = validAbsValues.length > 0 ? Math.max(...validAbsValues) : 1;
  const barScaleMax = Math.max(0.5, maxAbs * 1.086);

  const slope12mEstrBps =
    isFiniteRate(euribor12m) && isFiniteRate(estr)
      ? Math.round((euribor12m - estr) * 100)
      : null;

  const curveSummary = (() => {
    if (slope12mEstrBps !== null) {
      if (slope12mEstrBps > 10) {
        return 'По-дългите срокове са с по-висока лихва — кривата е възходяща.';
      }
      if (slope12mEstrBps < -10) {
        return 'По-дългите срокове са с по-ниска лихва — кривата е обърната.';
      }
      return 'Лихвите по срокове са близки — кривата е почти хоризонтална.';
    }

    if (isFiniteRate(euribor12m) && isFiniteRate(euribor1m)) {
      const diffBps = Math.round((euribor12m - euribor1m) * 100);
      if (diffBps > 10) {
        return 'По-дългите срокове са с по-висока лихва — кривата е възходяща.';
      }
      if (diffBps < -10) {
        return 'По-дългите срокове са с по-ниска лихва — кривата е обърната.';
      }
      return 'Лихвите по срокове са близки — кривата е почти хоризонтална.';
    }

    return 'Съпоставка на бенчмарковите лихви по срочност за избрания месец.';
  })();

  return (
    <aside
      aria-label="Срочна структура"
      style={{
        flex: '1 1 320px',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <h2 className="le-h2">{title}</h2>

      <p
        style={{
          margin: 0,
          fontSize: '13px',
          color: 'var(--le-text-secondary)',
          lineHeight: 1.5,
        }}
      >
        {curveSummary}
      </p>

      {/* Term structure rows */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderTop: '2px solid var(--le-rule-strong)',
        }}
      >
        {rows.map((row) => {
          const hasValue = isFiniteRate(row.value);
          const widthPct = hasValue
            ? Math.min(100, Math.max(0, (Math.abs(row.value!) / barScaleMax) * 100))
            : 0;
          const formattedValue = hasValue
            ? formatPercent(row.value, row.decimals)
            : '—';

          return (
            <div
              key={row.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '96px minmax(0, 1fr) 68px',
                alignItems: 'center',
                gap: '12px',
                minHeight: '52px',
                borderBottom: '1px solid var(--le-rule-soft)',
              }}
            >
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: row.isSelected ? 700 : 500,
                  color: 'var(--le-ink)',
                }}
              >
                {row.label}
              </span>

              <span
                aria-hidden="true"
                style={{
                  height: '10px',
                  borderRadius: '2px',
                  background: 'var(--le-bg-sunken)',
                  position: 'relative',
                  display: 'block',
                  overflow: 'hidden',
                }}
              >
                {hasValue && widthPct > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${widthPct.toFixed(1)}%`,
                      borderRadius: '2px',
                      background: row.color,
                      opacity: row.value! < 0 ? 0.55 : 1,
                    }}
                  />
                )}
              </span>

              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '13px',
                  fontWeight: row.isSelected ? 500 : 400,
                  color: hasValue ? 'var(--le-ink)' : 'var(--le-text-muted)',
                  textAlign: 'right',
                }}
              >
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>

      {/* Slope summary tile */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 16px',
          background: 'var(--le-bg-sunken)',
          borderRadius: '4px',
          marginTop: 'auto',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            color: 'var(--le-text-secondary)',
          }}
        >
          {'Наклон 12M \u2212 €STR'}
        </span>
        <span
          className="le-mono"
          style={{
            fontFamily: 'var(--le-font-mono)',
            fontSize: '15px',
            fontWeight: 500,
            color: 'var(--le-ink)',
          }}
        >
          {slope12mEstrBps !== null
            ? formatBasisPoints(slope12mEstrBps, { signed: true })
            : '—'}
        </span>
      </div>
    </aside>
  );
}
