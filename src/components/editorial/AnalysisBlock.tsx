import type { ReactNode } from 'react';
import { formatNarrativeDisplayText } from '../../utils/formatDisplay';

export interface AnalysisFactItem {
  label: string;
  value: ReactNode;
}

export interface AnalysisBlockProps {
  kicker?: string;
  title?: string;
  paragraphs: string[];
  facts?: AnalysisFactItem[];
  footerActions?: ReactNode;
}

export default function AnalysisBlock({
  kicker = 'АНАЛИЗ MV CONSULT & AI',
  title = 'Какво показват данните',
  paragraphs,
  facts,
  footerActions,
}: AnalysisBlockProps) {
  if (!paragraphs || paragraphs.length === 0) {
    return null;
  }

  return (
    <article
      style={{
        flex: '999 1 560px',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        userSelect: 'none',
      }}
    >
      {/* Kicker + Dynamic Calculated Badge (preserving AiAnalysisPanel metadata) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <span className="le-kicker">{kicker}</span>
        <span
          style={{
            fontSize: '11px',
            color: 'var(--le-text-muted)',
            fontWeight: 500,
          }}
        >
          · Динамично изчислен
        </span>
      </div>

      <h2 className="le-h2-analysis">{title}</h2>

      {/* Narrative Serif Body (§2: Source Serif 4, 19px / 400, line-height 1.65) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {paragraphs.map((paragraph, index) => (
          <p
            key={index}
            style={{
              margin: 0,
              fontFamily: 'var(--le-font-serif)',
              fontSize: '19px',
              lineHeight: 1.65,
              fontWeight: 400,
              color: 'var(--le-ink-body)',
            }}
          >
            {formatNarrativeDisplayText(paragraph)}
          </p>
        ))}
      </div>

      {/* Summary Facts Strip */}
      {facts && facts.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0 16px',
            borderTop: '1px solid var(--le-rule)',
            marginTop: '8px',
          }}
        >
          {facts.map((fact, idx) => (
            <div
              key={idx}
              style={{
                padding: '14px 8px 14px 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--le-text-muted)' }}>
                {fact.label}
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
                {fact.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Mandatory Disclaimer + Copyright Notice */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px 20px',
          fontSize: '12px',
          color: 'var(--le-text-muted)',
          lineHeight: 1.5,
          paddingTop: '6px',
        }}
      >
        <span>
          Описателен анализ на историческите данни; не представлява прогноза или инвестиционен съвет. Защитено авторско съдържание.
        </span>
        {footerActions}
      </div>
    </article>
  );
}
