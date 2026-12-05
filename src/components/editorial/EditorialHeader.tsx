import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export interface EditorialHeaderProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  dataFreshnessText: string;
  isAiOpen: boolean;
  onToggleAi: () => void;
  onLogout: () => void;
}

interface NavTabDef {
  id: string;
  labelBg: string;
  i18nKey: string;
}

const NAV_TABS: NavTabDef[] = [
  { id: 'ecb', labelBg: 'ЕЦБ лихви', i18nKey: 'nav.ecb' },
  { id: 'market', labelBg: 'Пазарни лихви', i18nKey: 'nav.market' },
  { id: 'mortgages', labelBg: 'Ипотечен пазар', i18nKey: 'nav.mortgages' },
  { id: 'deposits', labelBg: 'Депозитен пазар', i18nKey: 'nav.deposits' },
  { id: 'volume', labelBg: 'Национални профили', i18nKey: 'nav.volume' },
  { id: 'math', labelBg: 'Количествени модели', i18nKey: 'nav.math' },
];

export default function EditorialHeader({
  activeTab,
  onSelectTab,
  dataFreshnessText,
  isAiOpen,
  onToggleAi,
  onLogout,
}: EditorialHeaderProps) {
  const { t, i18n } = useTranslation();
  const isBg = !i18n.language || i18n.language.startsWith('bg');
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const navEl = navRef.current;
    const activeEl = tabRefs.current[activeTab];
    if (!navEl || !activeEl || navEl.scrollWidth <= navEl.clientWidth) return;

    const navRect = navEl.getBoundingClientRect();
    const btnRect = activeEl.getBoundingClientRect();
    if (btnRect.left < navRect.left) {
      navEl.scrollTo({
        left: Math.max(0, navEl.scrollLeft + (btnRect.left - navRect.left) - 16),
        behavior: 'smooth',
      });
    } else if (btnRect.right > navRect.right) {
      navEl.scrollTo({
        left: navEl.scrollLeft + (btnRect.right - navRect.right) + 16,
        behavior: 'smooth',
      });
    }
  }, [activeTab]);

  const handleToggleLanguage = () => {
    const newLang = isBg ? 'en' : 'bg';
    i18n.changeLanguage(newLang);
    localStorage.setItem('app_language', newLang);
  };

  return (
    <header
      className="theme-light w-full flex-shrink-0"
      style={{
        borderTop: '4px solid var(--le-accent)',
        borderBottom: '1px solid var(--le-rule)',
        background: 'var(--le-bg-paper)',
        color: 'var(--le-ink)',
        fontFamily: 'var(--le-font-sans)',
      }}
    >
      <div
        className="le-header-inner"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Top Masthead Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '12px 16px',
          }}
        >
          {/* Brand Identity */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', minWidth: 0 }}>
            <span
              aria-hidden="true"
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                background: 'var(--le-accent)',
                color: 'var(--le-bg-raised)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                flexShrink: 0,
              }}
            >
              MV
            </span>
            <span
              style={{
                fontFamily: 'var(--le-font-serif)',
                fontSize: '24px',
                fontWeight: 700,
                letterSpacing: '-0.01em',
                lineHeight: 1.15,
                color: 'var(--le-ink)',
              }}
            >
              {isBg ? 'Лихвен анализатор' : 'Interest Rate Analyzer'}
            </span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: 'var(--le-accent)',
                whiteSpace: 'nowrap',
              }}
            >
              PRO
            </span>
            <a
              href="https://mvconsult.bg/"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: '12px',
                color: 'var(--le-text-muted)',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              · MV Consult
            </a>
          </div>

          <div style={{ flex: '1 1 auto' }} />

          {/* Right Controls: Freshness + Single-row Action Buttons */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px 14px',
              maxWidth: '100%',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                color: 'var(--le-text-muted)',
              }}
            >
              {dataFreshnessText}
            </span>

            <div
              style={{
                display: 'flex',
                flexWrap: 'nowrap',
                alignItems: 'center',
                gap: '8px',
                maxWidth: '100%',
              }}
            >
              <button
                type="button"
                onClick={onToggleAi}
                aria-pressed={isAiOpen}
                style={{
                  height: '40px',
                  minWidth: '44px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-control-border)',
                  background: isAiOpen ? 'var(--le-bg-raised)' : 'transparent',
                  boxShadow: isAiOpen ? 'var(--le-shadow-segment)' : 'none',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  color: 'var(--le-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--le-accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" />
                </svg>
                <span>{isBg ? 'AI асистент' : 'AI Assistant'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleLanguage}
                aria-label={isBg ? 'Превключи езика на английски' : 'Switch language to Bulgarian'}
                title={isBg ? 'Switch to English' : 'Премини на Български'}
                style={{
                  height: '40px',
                  minWidth: '44px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-control-border)',
                  background: 'transparent',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: 'var(--le-ink)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {isBg ? 'BG' : 'EN'}
              </button>

              <button
                type="button"
                onClick={onLogout}
                title={isBg ? 'Изход от профила' : 'Sign out'}
                style={{
                  height: '40px',
                  minWidth: '44px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-control-border)',
                  background: 'transparent',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  color: 'var(--le-ink)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {isBg ? 'Изход' : 'Sign out'}
              </button>
            </div>
          </div>
        </div>

        {/* Module Navigation Tabs */}
        <nav
          ref={navRef}
          aria-label={isBg ? 'Модули' : 'Modules'}
          className="le-header-tabs"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const label = isBg ? tab.labelBg : t(tab.i18nKey);
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  minHeight: '44px',
                  padding: '12px 0',
                  border: 0,
                  borderBottom: isActive
                    ? '2px solid var(--le-ink)'
                    : '2px solid transparent',
                  background: 'transparent',
                  color: isActive ? 'var(--le-ink)' : 'var(--le-text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: '14px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  transition: 'color 0.15s ease, border-color 0.15s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
