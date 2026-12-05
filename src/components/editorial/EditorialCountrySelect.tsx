import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';
import { formatDecimal } from '../../utils/formatDisplay';

export interface EditorialCountryItem {
  code: string;
  name: string;
  value?: number | null;
  formattedValue?: string;
}

export interface EditorialCountrySelectProps {
  label?: string;
  countries: EditorialCountryItem[];
  selectedCountry: string;
  onSelectCountry: (code: string) => void;
  comparedCountry?: string | null;
  onSelectComparedCountry?: (code: string | null) => void;
  unit?: string;
}

const PINNED_CODES = ['BG', 'U2', 'DE', 'RO', 'GR'];

export default function EditorialCountrySelect({
  label = 'ДЪРЖАВА',
  countries,
  selectedCountry,
  onSelectCountry,
  comparedCountry,
  onSelectComparedCountry,
  unit = '%',
}: EditorialCountrySelectProps) {
  const [openMode, setOpenMode] = useState<'primary' | 'compare' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (openMode) {
      const id = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(id);
    }
    setSearchQuery('');
  }, [openMode]);

  useEffect(() => {
    if (!openMode) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpenMode(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMode(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [openMode]);

  const activeCountryObj = useMemo(() => {
    return (
      countries.find((c) => c.code === selectedCountry) || {
        code: selectedCountry,
        name: selectedCountry,
      }
    );
  }, [countries, selectedCountry]);

  const activeComparedCountryObj = useMemo(() => {
    if (!comparedCountry) return null;
    return (
      countries.find((c) => c.code === comparedCountry) || {
        code: comparedCountry,
        name: comparedCountry,
      }
    );
  }, [countries, comparedCountry]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countries, searchQuery]);

  const pinnedCountries = useMemo(
    () => filteredCountries.filter((c) => PINNED_CODES.includes(c.code)),
    [filteredCountries]
  );

  const otherCountries = useMemo(
    () => filteredCountries.filter((c) => !PINNED_CODES.includes(c.code)),
    [filteredCountries]
  );

  const handleSelect = (code: string) => {
    if (openMode === 'primary') {
      onSelectCountry(code);
      if (comparedCountry === code && onSelectComparedCountry) {
        onSelectComparedCountry(null);
      }
    } else if (openMode === 'compare' && onSelectComparedCountry) {
      onSelectComparedCountry(code === selectedCountry ? null : code);
    }
    setOpenMode(null);
  };

  const renderCountryOptionRow = (c: EditorialCountryItem, prefix: string) => {
    const isSelected =
      (openMode === 'primary' && selectedCountry === c.code) ||
      (openMode === 'compare' && comparedCountry === c.code);

    const displayVal =
      c.formattedValue ??
      (c.value !== undefined && c.value !== null && Number.isFinite(c.value)
        ? `${formatDecimal(c.value, 2)}${unit}`
        : '—');

    return (
      <button
        key={`${prefix}-${c.code}`}
        type="button"
        aria-pressed={isSelected}
        onClick={() => handleSelect(c.code)}
        style={{
          width: '100%',
          minHeight: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '6px 10px',
          borderRadius: '6px',
          border: isSelected
            ? '1px solid var(--le-rule)'
            : '1px solid transparent',
          background: isSelected ? 'var(--le-bg-selected)' : 'transparent',
          color: 'var(--le-ink)',
          fontSize: '13px',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span
            className="le-mono"
            style={{
              fontFamily: 'var(--le-font-mono)',
              fontSize: '11px',
              fontWeight: 500,
              padding: '2px 6px',
              borderRadius: '4px',
              background: isSelected
                ? openMode === 'compare'
                  ? 'var(--le-series-2)'
                  : 'var(--le-accent)'
                : 'var(--le-bg-sunken)',
              color: isSelected ? 'var(--le-bg-raised)' : 'var(--le-text-secondary)',
              flexShrink: 0,
            }}
          >
            {c.code}
          </span>
          <span style={{ fontWeight: isSelected ? 600 : 500 }}>{c.name}</span>
        </span>

        <span
          className="le-mono"
          style={{
            fontFamily: 'var(--le-font-mono)',
            fontSize: '12px',
            color: 'var(--le-text-secondary)',
            flexShrink: 0,
          }}
        >
          {displayVal}
        </span>
      </button>
    );
  };

  return (
    <div
      ref={wrapperRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        position: 'relative',
      }}
    >
      <span
        style={{
          fontSize: '11px',
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--le-text-muted)',
        }}
      >
        {label}
      </span>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
        <button
          type="button"
          aria-expanded={openMode === 'primary'}
          aria-label={`Избор на държава: ${activeCountryObj.name}`}
          onClick={() => setOpenMode(openMode === 'primary' ? null : 'primary')}
          style={{
            height: '40px',
            padding: '0 12px',
            borderRadius: '8px',
            border: '1px solid var(--le-control-border)',
            background: 'var(--le-bg-panel)',
            color: 'var(--le-ink)',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>{activeCountryObj.name}</span>
          <ChevronDown
            size={15}
            style={{
              color: 'var(--le-text-muted)',
              transform: openMode === 'primary' ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.15s ease',
            }}
          />
        </button>

        {onSelectComparedCountry && (
          <>
            {activeComparedCountryObj ? (
              <div
                style={{
                  height: '40px',
                  padding: '0 6px 0 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--le-series-2)',
                  background: 'var(--le-bg-raised)',
                  color: 'var(--le-ink)',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span style={{ color: 'var(--le-series-2)' }}>спрямо</span>
                <span>{activeComparedCountryObj.name}</span>
                <button
                  type="button"
                  aria-label="Премахни сравнението"
                  title="Премахни сравнението"
                  onClick={() => onSelectComparedCountry(null)}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '6px',
                    border: 0,
                    background: 'transparent',
                    color: 'var(--le-text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-expanded={openMode === 'compare'}
                onClick={() => setOpenMode(openMode === 'compare' ? null : 'compare')}
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px dashed var(--le-control-border)',
                  background: 'transparent',
                  color: 'var(--le-text-secondary)',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                + Сравни с…
              </button>
            )}
          </>
        )}
      </div>

      {openMode && (
        <div
          role="dialog"
          aria-label={openMode === 'primary' ? 'Избор на фокусна държава' : 'Избор на държава за сравнение'}
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: '8px',
            zIndex: 60,
            width: '300px',
            maxWidth: 'calc(100vw - 32px)',
            background: 'var(--le-bg-raised)',
            border: '1px solid var(--le-rule)',
            borderRadius: '8px',
            boxShadow: 'var(--le-shadow-segment)',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '10px',
                color: 'var(--le-text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              ref={searchInputRef}
              type="text"
              className="le-country-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Търси държава или код…"
              style={{
                width: '100%',
                height: '38px',
                fontSize: '13px',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Изчисти търсенето"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '6px',
                  width: '28px',
                  height: '28px',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--le-text-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div
            style={{
              maxHeight: '280px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {pinnedCountries.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: 'var(--le-text-muted)',
                    padding: '4px 8px',
                  }}
                >
                  ЛЮБИМИ
                </div>
                {pinnedCountries.map((c) => renderCountryOptionRow(c, 'pinned'))}
              </div>
            )}

            {otherCountries.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: 'var(--le-text-muted)',
                    padding: '4px 8px',
                  }}
                >
                  ВСИЧКИ
                </div>
                {otherCountries.map((c) => renderCountryOptionRow(c, 'all'))}
              </div>
            )}

            {filteredCountries.length === 0 && (
              <div
                style={{
                  padding: '16px 8px',
                  textAlign: 'center',
                  fontSize: '12px',
                  color: 'var(--le-text-muted)',
                }}
              >
                Няма намерени държави за „{searchQuery}“
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
