import { formatDecimal, formatSignedDecimal } from '../../utils/formatDisplay';

export interface RankListItem {
  code: string;
  name: string;
  value: number | null;
  isFocus?: boolean;
  isAggregate?: boolean;
}

export interface RankListProps {
  ariaLabel?: string;
  title: string;
  items: RankListItem[];
  signed?: boolean;
  decimals?: number;
  focusLegendLabel?: string;
  aggregateLegendLabel?: string;
  otherLegendLabel?: string;
}

export default function RankList({
  ariaLabel = 'Класация',
  title,
  items,
  signed = false,
  decimals = 2,
  focusLegendLabel = 'България (фокус)',
  aggregateLegendLabel = 'Еврозона (средно)',
  otherLegendLabel = 'Останали държави',
}: RankListProps) {
  const finiteValues = items
    .map((item) => item.value)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const minVal = finiteValues.length > 0 ? Math.min(0, ...finiteValues) : 0;
  const maxVal = finiteValues.length > 0 ? Math.max(0, ...finiteValues) : 1;
  const hasNegative = minVal < -0.0001;
  const paddedMax = maxVal > 0 ? maxVal * 1.05 : 1;
  const paddedMin = hasNegative ? minVal * 1.05 : 0;
  const span = Math.max(0.01, paddedMax - paddedMin);
  const zeroPct = hasNegative ? (Math.abs(paddedMin) / span) * 100 : 0;

  const rowCountPerCol = Math.max(1, Math.ceil(items.length / 2));
  const hasAggregate = items.some((i) => i.isAggregate);

  let countryRank = 0;

  return (
    <section
      aria-label={ariaLabel}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          gap: '8px 18px',
        }}
      >
        <h2 className="le-h2">{title}</h2>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px 16px',
            fontSize: '12px',
            color: 'var(--le-text-secondary)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              aria-hidden="true"
              style={{
                width: '18px',
                height: '8px',
                background: 'var(--le-accent)',
                borderRadius: '1px',
              }}
            />
            <span>{focusLegendLabel}</span>
          </span>

          {hasAggregate && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span
                aria-hidden="true"
                style={{
                  width: '18px',
                  height: 0,
                  borderTop: '2px dashed var(--le-text-muted)',
                }}
              />
              <span>{aggregateLegendLabel}</span>
            </span>
          )}

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              aria-hidden="true"
              style={{
                width: '18px',
                height: '8px',
                background: 'var(--le-series-neutral)',
                opacity: 0.55,
                borderRadius: '1px',
              }}
            />
            <span>{otherLegendLabel}</span>
          </span>
        </div>
      </div>

      <div
        className="le-rank-grid"
        style={{
          gridTemplateRows: `repeat(${rowCountPerCol}, auto)`,
        }}
      >
        {items.map((item) => {
          const isAggregate = Boolean(item.isAggregate);
          const isFocus = Boolean(item.isFocus);
          if (!isAggregate) {
            countryRank += 1;
          }

          const val = item.value;
          const hasVal = typeof val === 'number' && Number.isFinite(val);

          let barLeftPct = 0;
          let barWidthPct = 0;
          if (hasVal) {
            if (hasNegative) {
              const valPct = ((val - paddedMin) / span) * 100;
              barLeftPct = Math.min(zeroPct, valPct);
              barWidthPct = Math.abs(valPct - zeroPct);
            } else {
              barLeftPct = 0;
              barWidthPct = Math.max(0, Math.min(100, (val / paddedMax) * 100));
            }
          }

          const formattedValue = !hasVal
            ? '—'
            : signed
              ? Math.abs(val) < 0.005
                ? '0,00'
                : formatSignedDecimal(val, decimals)
              : formatDecimal(val, decimals);

          const displayName = isAggregate ? aggregateLegendLabel : item.name;

          return (
            <div
              key={item.code}
              style={{
                display: 'grid',
                gridTemplateColumns: '28px minmax(110px, 134px) minmax(0, 1fr) 58px',
                alignItems: 'center',
                gap: '10px',
                minHeight: '34px',
                padding: '0 6px',
                borderBottom: '1px solid var(--le-rule-soft)',
                background: isFocus ? 'var(--le-bg-selected)' : 'transparent',
              }}
            >
              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '12px',
                  color: isFocus ? 'var(--le-accent)' : 'var(--le-text-muted)',
                  fontWeight: isFocus ? 600 : 400,
                  textAlign: 'right',
                }}
              >
                {isAggregate ? '' : countryRank}
              </span>

              <span
                style={{
                  fontSize: '13px',
                  fontWeight: isFocus ? 700 : 500,
                  color: isFocus
                    ? 'var(--le-accent)'
                    : isAggregate
                      ? 'var(--le-text-muted)'
                      : 'var(--le-ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </span>

              <span
                aria-hidden="true"
                style={{
                  height: '8px',
                  position: 'relative',
                  display: 'block',
                }}
              >
                {hasNegative && (
                  <span
                    style={{
                      position: 'absolute',
                      left: `${zeroPct.toFixed(1)}%`,
                      top: '-3px',
                      bottom: '-3px',
                      width: '1px',
                      background: 'var(--le-rule)',
                    }}
                  />
                )}
                {hasVal &&
                  (isAggregate ? (
                    <span
                      style={{
                        position: 'absolute',
                        left: `${barLeftPct.toFixed(1)}%`,
                        top: '3px',
                        width: `${Math.max(2, barWidthPct).toFixed(1)}%`,
                        height: 0,
                        borderTop: '2px dashed var(--le-text-muted)',
                      }}
                    />
                  ) : (
                    <span
                      style={{
                        position: 'absolute',
                        left: `${barLeftPct.toFixed(1)}%`,
                        top: 0,
                        bottom: 0,
                        width: `${barWidthPct.toFixed(1)}%`,
                        background: isFocus ? 'var(--le-accent)' : 'var(--le-series-neutral)',
                        opacity: isFocus ? 1 : 0.55,
                        borderRadius: '1px',
                      }}
                    />
                  ))}
              </span>

              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '13px',
                  textAlign: 'right',
                  fontWeight: isFocus ? 700 : 400,
                  color: isFocus ? 'var(--le-ink)' : 'var(--le-ink-body)',
                }}
              >
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
