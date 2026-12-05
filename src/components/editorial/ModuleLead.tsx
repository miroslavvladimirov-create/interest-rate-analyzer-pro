import { useEffect, type ReactNode } from 'react';

export interface ModuleLeadProps {
  kicker: string;
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export default function ModuleLead({
  kicker,
  title,
  subtitle,
  rightSlot,
}: ModuleLeadProps) {
  return (
    <section
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '24px 32px',
        alignItems: 'flex-end',
      }}
    >
      <div
        style={{
          flex: '1 1 560px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div className="le-kicker">{kicker}</div>
        <h1 className="le-h1">{title}</h1>
        {subtitle && <p className="le-lead-subtitle">{subtitle}</p>}
      </div>

      {rightSlot && (
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          {rightSlot}
        </div>
      )}
    </section>
  );
}

export interface EditorialDateStepperProps {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  prevAriaLabel?: string;
  nextAriaLabel?: string;
  enableKeyboard?: boolean;
}

export function EditorialDateStepper({
  label,
  canPrev,
  canNext,
  onPrev,
  onNext,
  prevAriaLabel = 'Предишно решение',
  nextAriaLabel = 'Следващо решение',
  enableKeyboard = true,
}: EditorialDateStepperProps) {
  useEffect(() => {
    if (!enableKeyboard) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && canPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && canNext) {
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboard, canPrev, canNext, onPrev, onNext]);

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <button
        type="button"
        aria-label={prevAriaLabel}
        title={prevAriaLabel}
        onClick={onPrev}
        disabled={!canPrev}
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '8px',
          border: '1px solid var(--le-control-border)',
          background: 'var(--le-bg-raised)',
          color: 'var(--le-ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: canPrev ? 'pointer' : 'default',
          opacity: canPrev ? 1 : 0.4,
          flexShrink: 0,
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>

      <div
        style={{
          minWidth: '148px',
          padding: '0 6px',
          textAlign: 'center',
          fontWeight: 600,
          fontSize: '14px',
          color: 'var(--le-ink)',
        }}
      >
        {label}
      </div>

      <button
        type="button"
        aria-label={nextAriaLabel}
        title={nextAriaLabel}
        onClick={onNext}
        disabled={!canNext}
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '8px',
          border: '1px solid var(--le-control-border)',
          background: 'var(--le-bg-raised)',
          color: 'var(--le-ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: canNext ? 'pointer' : 'default',
          opacity: canNext ? 1 : 0.4,
          flexShrink: 0,
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
