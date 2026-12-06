import SegmentedControl from './SegmentedControl';
import { formatSignedDecimal } from '../../utils/formatDisplay';

export interface ZScoreBarListItem {
  code: string;
  name: string;
  zScore: number;
  z12Ago: number | null;
  isFocus?: boolean;
}

export interface ZScoreBarListProps {
  title?: string;
  subtitle?: string;
  items: ZScoreBarListItem[];
  mode: 'current' | '12m' | 'both';
  onModeChange: (mode: 'current' | '12m' | 'both') => void;
  sortBy: 'level' | 'proximity';
  onSortByChange: (sortBy: 'level' | 'proximity') => void;
  zBound: number;
  onSelectCountry?: (code: string) => void;
  footnote?: string;
}

export default function ZScoreBarList({
  title = 'Стандартизирани отклонения по държави (Z-scores)',
  subtitle,
  items,
  mode,
  onModeChange,
  sortBy,
  onSortByChange,
  zBound,
  onSelectCountry,
  footnote,
}: ZScoreBarListProps) {
  const safeBound = Math.max(3, zBound);
  const getPct = (z: number) => {
    const clamped = Math.max(-safeBound, Math.min(safeBound, z));
    return ((clamped + safeBound) / (2 * safeBound)) * 100;
  };

  const zTicks: number[] = [];
  for (let t = -safeBound; t <= safeBound; t++) {
    zTicks.push(t);
  }

  const guideTicks = [-2, -1, 1, 2].filter((t) => Math.abs(t) < safeBound);

  return (
    <section
      aria-label={title}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Header Row + Switchers */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '12px 20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
          <h2 className="le-h2">{title}</h2>
          {subtitle && (
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--le-text-secondary)' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 14px' }}>
          <SegmentedControl
            ariaLabel="Подредба по Z-score"
            options={[
              { id: 'level', label: 'По Z' },
              { id: 'proximity', label: 'По |Z|' },
            ]}
            selectedId={sortBy}
            onSelect={(id) => onSortByChange(id as 'level' | 'proximity')}
          />

          <SegmentedControl
            ariaLabel="Период на Z-score"
            options={[
              { id: 'current', label: 'Текущо' },
              { id: '12m', label: '12 м.' },
              { id: 'both', label: 'Двете' },
            ]}
            selectedId={mode}
            onSelect={(id) => onModeChange(id as 'current' | '12m' | 'both')}
          />
        </div>
      </div>

      {/* Mode Legend (when 'both' is active) */}
      {mode === 'both' && (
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
                width: '9px',
                height: '9px',
                borderRadius: '999px',
                background: 'var(--le-ink)',
                display: 'inline-block',
              }}
            />
            <span>Текущо</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              aria-hidden="true"
              style={{
                width: '9px',
                height: '9px',
                borderRadius: '999px',
                background: 'var(--le-bg-paper)',
                border: '2px solid var(--le-text-muted)',
                display: 'inline-block',
                boxSizing: 'border-box',
              }}
            />
            <span>Преди 12 м.</span>
          </span>
        </div>
      )}

      {/* Rows List */}
      <div
        style={{
          borderTop: '2px solid var(--le-rule-strong)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {items.map((item) => {
          const isFocus = Boolean(item.isFocus);
          const has12m = item.z12Ago !== null && Number.isFinite(item.z12Ago);
          const activeZ = mode === '12m' && has12m ? (item.z12Ago as number) : item.zScore;
          const absZ = Math.abs(activeZ);

          const categoryLabel =
            absZ < 1 ? 'в рамките на 1σ' : absZ < 2 ? '1–2σ' : 'над 2σ';

          const rowBg = isFocus
            ? 'var(--le-bg-selected)'
            : absZ >= 2
              ? 'color-mix(in srgb, var(--le-delta-up) 7%, var(--le-bg-paper))'
              : 'transparent';

          const xCurr = getPct(item.zScore);
          const x12m = has12m ? getPct(item.z12Ago as number) : null;
          const activeX = mode === '12m' && x12m !== null ? x12m : xCurr;

          const barLeft = Math.min(50, activeX);
          const barWidth = Math.abs(activeX - 50);

          const commonStyle = {
            width: '100%',
            border: 0,
            borderBottom: '1px solid var(--le-rule-soft)',
            background: rowBg,
            textAlign: 'left' as const,
            boxSizing: 'border-box' as const,
          };

          const rowInner = (
            <>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: isFocus ? 700 : 500,
                  color: isFocus ? 'var(--le-accent)' : 'var(--le-ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.name}
              </span>

              <span className="le-zlist-track" aria-hidden="true">
                {guideTicks.map((t) => (
                  <span
                    key={t}
                    style={{
                      position: 'absolute',
                      left: `${getPct(t)}%`,
                      top: 0,
                      bottom: 0,
                      width: 0,
                      borderLeft: '1px dashed var(--le-rule-soft)',
                    }}
                  />
                ))}

                {/* Center zero line */}
                <span
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    bottom: 0,
                    width: 0,
                    borderLeft: '1px solid var(--le-zero-line)',
                  }}
                />

                {mode === 'both' ? (
                  <>
                    {x12m !== null && (
                      <>
                        <span
                          style={{
                            position: 'absolute',
                            left: `${Math.min(x12m, xCurr)}%`,
                            width: `${Math.abs(xCurr - x12m)}%`,
                            top: '11px',
                            height: '2px',
                            background: isFocus ? 'var(--le-accent)' : 'var(--le-rule)',
                            opacity: isFocus ? 0.65 : 1,
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            left: `${x12m}%`,
                            top: '50%',
                            width: '9px',
                            height: '9px',
                            borderRadius: '999px',
                            background: 'var(--le-bg-paper)',
                            border: `2px solid ${isFocus ? 'var(--le-accent)' : 'var(--le-text-muted)'}`,
                            transform: 'translate(-50%, -50%)',
                            boxSizing: 'border-box',
                          }}
                        />
                      </>
                    )}
                    <span
                      style={{
                        position: 'absolute',
                        left: `${xCurr}%`,
                        top: '50%',
                        width: '9px',
                        height: '9px',
                        borderRadius: '999px',
                        background: isFocus ? 'var(--le-accent)' : 'var(--le-ink)',
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  </>
                ) : (
                  <span
                    style={{
                      position: 'absolute',
                      left: `${barLeft}%`,
                      width: `${Math.max(1.2, barWidth)}%`,
                      top: '8px',
                      height: '8px',
                      borderRadius: '1px',
                      background: isFocus ? 'var(--le-accent)' : 'var(--le-series-neutral)',
                      opacity: isFocus ? 1 : 0.65,
                    }}
                  />
                )}
              </span>

              <span
                className="le-mono"
                style={{
                  fontFamily: 'var(--le-font-mono)',
                  fontSize: '13px',
                  fontWeight: isFocus ? 700 : 400,
                  color: isFocus ? 'var(--le-ink)' : 'var(--le-ink-body)',
                  textAlign: 'right',
                  whiteSpace: 'nowrap',
                }}
              >
                {Math.abs(activeZ) < 0.005 ? '0,00' : formatSignedDecimal(activeZ, 2)}
              </span>

              <span
                style={{
                  fontSize: '12px',
                  color: 'var(--le-text-secondary)',
                  textAlign: 'right',
                  whiteSpace: 'nowrap',
                }}
              >
                {categoryLabel}
              </span>
            </>
          );

          if (onSelectCountry) {
            return (
              <button
                key={item.code}
                type="button"
                aria-pressed={isFocus}
                onClick={() => onSelectCountry(item.code)}
                className="le-zlist-row"
                style={{
                  ...commonStyle,
                  cursor: 'pointer',
                }}
              >
                {rowInner}
              </button>
            );
          }

          return (
            <div key={item.code} className="le-zlist-row" style={commonStyle}>
              {rowInner}
            </div>
          );
        })}

        {/* Axis Ticks Row */}
        <div className="le-zlist-axis" aria-hidden="true">
          <div className="le-zlist-axis-spacer" />
          <div style={{ position: 'relative', height: '22px' }}>
            {zTicks.map((t) => {
              const isFirst = t === -safeBound;
              const isLast = t === safeBound;
              return (
                <span
                  key={t}
                  className="le-mono"
                  style={{
                    position: 'absolute',
                    left: `${getPct(t)}%`,
                    transform: isFirst
                      ? 'translateX(0)'
                      : isLast
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                    fontFamily: 'var(--le-font-mono)',
                    fontSize: '11px',
                    color: 'var(--le-text-muted)',
                  }}
                >
                  {t > 0 ? `+${t}` : t === 0 ? '0' : `−${Math.abs(t)}`}
                </span>
              );
            })}
          </div>
          <div className="le-zlist-axis-spacer" />
          <div className="le-zlist-axis-spacer" />
        </div>
      </div>

      {footnote && (
        <p style={{ margin: 0, fontSize: '12px', color: 'var(--le-text-muted)', lineHeight: 1.5 }}>
          {footnote}
        </p>
      )}
    </section>
  );
}
