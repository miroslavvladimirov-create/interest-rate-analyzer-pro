import { useState, type ReactNode } from 'react';

export interface ChartPanelProps {
  ariaLabel: string;
  title: string;
  legendSlot?: ReactNode;
  periodSlot?: ReactNode;
  aboveChartSlot?: ReactNode;
  onReset?: () => void;
  onCopyLink?: () => void;
  captionLeft?: ReactNode;
  sourceRight?: ReactNode;
  children: ReactNode;
}

export default function ChartPanel({
  ariaLabel,
  title,
  legendSlot,
  periodSlot,
  aboveChartSlot,
  onReset,
  onCopyLink,
  captionLeft,
  sourceRight,
  children,
}: ChartPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyClick = () => {
    if (onCopyLink) {
      onCopyLink();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label={ariaLabel}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* Top Toolbar Row: H2 + Legend Pills + Reset / Copy Link + Period Pills */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '12px 16px',
        }}
      >
        <h2 className="le-h2">{title}</h2>

        {legendSlot}

        <div style={{ flex: '1 1 auto' }} />

        {(onReset || onCopyLink) && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                style={{
                  minHeight: '40px',
                  padding: '0 10px',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--le-text-muted)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                Нулирай
              </button>
            )}

            {onCopyLink && (
              <button
                type="button"
                onClick={handleCopyClick}
                style={{
                  minHeight: '40px',
                  padding: '0 10px',
                  border: 0,
                  background: 'transparent',
                  color: copied ? 'var(--le-accent)' : 'var(--le-text-muted)',
                  fontSize: '12px',
                  fontWeight: copied ? 600 : 500,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                {copied ? 'Линкът е копиран' : 'Копирай линк'}
              </button>
            )}
          </div>
        )}

        {periodSlot}
      </div>

      {aboveChartSlot}

      {/* Chart Canvas Panel */}
      <div
        style={{
          background: 'var(--le-bg-panel)',
          border: '1px solid var(--le-rule-soft)',
          borderRadius: '4px',
          padding: '24px 20px 14px 8px',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {children}
      </div>

      {/* Caption & Source Row */}
      {(captionLeft || sourceRight) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '8px 16px',
            fontSize: '12px',
            color: 'var(--le-text-muted)',
          }}
        >
          <span>{captionLeft}</span>
          <span>{sourceRight}</span>
        </div>
      )}
    </section>
  );
}
