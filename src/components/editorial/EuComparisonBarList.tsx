import { formatDecimal, formatPercent } from '../../utils/formatDisplay';

export interface EuComparisonEntry {
  code: string;
  name: string;
  value: number | null;
}

export interface EuComparisonBarListProps {
  data: EuComparisonEntry[];
  selectedCountry: string;
  comparedCountry?: string | null;
  onSelectCountry?: (code: string) => void;
  unit?: '%' | ' млн. €';
  decimals?: number;
  ariaLabel?: string;
}

function isFiniteRate(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export default function EuComparisonBarList({
  data,
  selectedCountry,
  comparedCountry,
  onSelectCountry,
  unit = '%',
  decimals = 2,
  ariaLabel = 'Сравнение между държавите в ЕС',
}: EuComparisonBarListProps) {
  const validValues = data
    .map((d) => (isFiniteRate(d.value) ? Math.abs(d.value) : null))
    .filter((v): v is number => v !== null);
  const maxVal = validValues.length > 0 ? Math.max(...validValues) : 1;
  const scaleMax = Math.max(unit === '%' ? 1 : 10, maxVal * 1.06);

  const focusEntry = data.find((d) => d.code === selectedCountry);
  const compareEntry = comparedCountry
    ? data.find((d) => d.code === comparedCountry)
    : undefined;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        padding: '4px 12px 6px',
      }}
    >
      {/* Legend strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px 18px',
          fontSize: '12px',
          color: 'var(--le-text-secondary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '12px',
              height: '8px',
              borderRadius: '2px',
              background: 'var(--le-accent)',
            }}
          />
          <strong style={{ fontWeight: 600, color: 'var(--le-ink)' }}>
            {focusEntry?.name || selectedCountry} (фокус)
          </strong>
        </span>

        {compareEntry && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              aria-hidden="true"
              style={{
                width: '12px',
                height: '8px',
                borderRadius: '2px',
                background: 'var(--le-series-2)',
              }}
            />
            <span>{compareEntry.name} (сравнение)</span>
          </span>
        )}

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '12px',
              height: '8px',
              borderRadius: '2px',
              background: 'var(--le-series-neutral)',
              opacity: 0.6,
            }}
          />
          <span>Останали държави в ЕС</span>
        </span>
      </div>

      {/* Horizontal bar rows ordered by value */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderTop: '2px solid var(--le-rule-strong)',
        }}
      >
        {data.map((entry, idx) => {
          const isFocus = entry.code === selectedCountry;
          const isCompared = !!comparedCountry && entry.code === comparedCountry;
          const hasVal = isFiniteRate(entry.value);
          const pct = hasVal
            ? Math.min(100, Math.max(0, (Math.abs(entry.value!) / scaleMax) * 100))
            : 0;

          const barColor = isFocus
            ? 'var(--le-accent)'
            : isCompared
              ? 'var(--le-series-2)'
              : 'var(--le-series-neutral)';

          const formattedVal = !hasVal
            ? '—'
            : unit === '%'
              ? formatPercent(entry.value, decimals)
              : `${formatDecimal(entry.value, decimals)} млн. €`;

          const rowContent = (
            <>
              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '12px',
                  color: isFocus ? 'var(--le-accent)' : 'var(--le-text-muted)',
                  fontWeight: isFocus ? 600 : 400,
                }}
              >
                {`${idx + 1}.`}
              </span>

              <span
                style={{
                  fontSize: '13px',
                  fontWeight: isFocus ? 700 : isCompared ? 600 : 500,
                  color: isFocus ? 'var(--le-accent)' : 'var(--le-ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {entry.name}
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
                {hasVal && pct > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${pct.toFixed(1)}%`,
                      borderRadius: '2px',
                      background: barColor,
                      opacity: isFocus || isCompared ? 1 : 0.6,
                    }}
                  />
                )}
              </span>

              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '13px',
                  fontWeight: isFocus ? 600 : 400,
                  color: hasVal
                    ? isFocus
                      ? 'var(--le-accent)'
                      : 'var(--le-ink)'
                    : 'var(--le-text-muted)',
                  textAlign: 'right',
                  whiteSpace: 'nowrap',
                }}
              >
                {formattedVal}
              </span>
            </>
          );

          const sharedRowStyle = {
            display: 'grid',
            gridTemplateColumns: '28px minmax(88px, 124px) minmax(0, 1fr) minmax(82px, auto)',
            alignItems: 'center',
            gap: '10px',
            minHeight: '36px',
            padding: '0 6px',
            border: 0,
            borderBottom: '1px solid var(--le-rule-soft)',
            background: isFocus ? 'var(--le-bg-selected)' : 'transparent',
            width: '100%',
            boxSizing: 'border-box' as const,
            textAlign: 'left' as const,
          };

          if (onSelectCountry) {
            return (
              <button
                key={entry.code}
                type="button"
                aria-pressed={isFocus}
                onClick={() => onSelectCountry(entry.code)}
                style={{
                  ...sharedRowStyle,
                  cursor: 'pointer',
                }}
              >
                {rowContent}
              </button>
            );
          }

          return (
            <div key={entry.code} style={sharedRowStyle}>
              {rowContent}
            </div>
          );
        })}
      </div>
    </div>
  );
}
