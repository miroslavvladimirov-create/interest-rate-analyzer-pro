import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, X, Star } from 'lucide-react';

export interface CountryItem {
  code: string;
  name: string;
  value?: number | null;
  formattedValue?: string;
}

interface CountrySelectPopoverProps {
  countries: CountryItem[];
  selectedCountry: string; // ISO code, e.g. 'BG' or 'HR'
  onSelectCountry: (code: string) => void;
  comparedCountry?: string | null;
  onSelectComparedCountry?: (code: string | null) => void;
  unit?: string;
  label?: string;
}

const PINNED_CODES = ['BG', 'U2', 'DE', 'RO', 'GR'];

export default function CountrySelectPopover({
  countries,
  selectedCountry,
  onSelectCountry,
  comparedCountry,
  onSelectComparedCountry,
  unit = '%',
  label = 'ФОКУСНА ДЪРЖАВА'
}: CountrySelectPopoverProps) {
  const [openMode, setOpenMode] = useState<'primary' | 'compare' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus search input when popover opens
  useEffect(() => {
    if (openMode) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [openMode]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpenMode(null);
      }
    }
    if (openMode) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMode]);

  const activeCountryObj = useMemo(() => {
    return countries.find(c => c.code === selectedCountry) || {
      code: selectedCountry,
      name: selectedCountry
    };
  }, [countries, selectedCountry]);

  const activeComparedCountryObj = useMemo(() => {
    if (!comparedCountry) return null;
    return countries.find(c => c.code === comparedCountry) || {
      code: comparedCountry,
      name: comparedCountry
    };
  }, [countries, comparedCountry]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(c => 
      c.name.toLowerCase().includes(q) || 
      c.code.toLowerCase().includes(q)
    );
  }, [countries, searchQuery]);

  const pinnedCountries = useMemo(() => {
    return filteredCountries.filter(c => PINNED_CODES.includes(c.code));
  }, [filteredCountries]);

  const otherCountries = useMemo(() => {
    return filteredCountries.filter(c => !PINNED_CODES.includes(c.code));
  }, [filteredCountries]);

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

  return (
    <div className="filter-country flex flex-col gap-1.5 relative">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
        {label}
      </span>

      <div className="flex items-center gap-2">
        {/* Main Country Button-Chip */}
        <button
          type="button"
          onClick={() => setOpenMode(openMode === 'primary' ? null : 'primary')}
          className="flex items-center gap-2 bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-hover)] rounded-xl px-3 py-2 text-xs font-semibold text-white transition-all cursor-pointer shadow-sm active:scale-[0.98]"
        >
          <span className="flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--accent-green)] text-[var(--accent-green-dark)] shadow-[0_0_8px_rgba(34,197,94,0.3)]">
            {activeCountryObj.code}
          </span>
          <span className="font-bold text-[var(--text-primary)]">
            {activeCountryObj.name}
          </span>
          <ChevronDown size={14} className={`text-[var(--text-muted)] transition-transform duration-200 ${openMode === 'primary' ? 'rotate-180' : ''}`} />
        </button>

        {/* Compare Country Button-Chip */}
        {onSelectComparedCountry && (
          <>
            {activeComparedCountryObj ? (
              <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--accent-blue)] rounded-xl pl-2.5 pr-1.5 py-1.5 text-xs font-semibold text-white transition-all shadow-sm">
                <span className="flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--accent-blue)] text-white">
                  {activeComparedCountryObj.code}
                </span>
                <span className="font-bold text-[var(--text-primary)] text-xs">
                  {activeComparedCountryObj.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectComparedCountry(null);
                  }}
                  className="p-1 text-[var(--text-muted)] hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                  title="Премахни сравнението"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpenMode(openMode === 'compare' ? null : 'compare')}
                className="flex items-center gap-1.5 bg-transparent border border-dashed border-[var(--border-default)] hover:border-[var(--border-hover)] hover:text-white rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-all cursor-pointer active:scale-[0.98]"
              >
                <span>+ Сравни с…</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Floating Popover Container */}
      {openMode && (
        <div
          ref={popoverRef}
          className="absolute top-full left-0 mt-2 z-50 w-72 sm:w-80 bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-2xl shadow-2xl p-2.5 backdrop-blur-xl animate-fade-in"
          style={{ boxShadow: '0 20px 40px -10px rgba(0,0,0,0.8), 0 0 20px rgba(34,197,94,0.06)' }}
        >
          {/* Search Field */}
          <div className="relative mb-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Търси държава или код..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-green)] text-white placeholder-[var(--text-faint)] rounded-lg outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-faint)] hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-3 pr-1 text-xs">
            {/* Pinned section */}
            {pinnedCountries.length > 0 && (
              <div>
                <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[var(--accent-gold)] px-2 py-1">
                  <Star size={10} className="fill-[var(--accent-gold)] text-[var(--accent-gold)]" />
                  <span>ЛЮБИМИ</span>
                </div>
                <div className="space-y-0.5 mt-0.5">
                  {pinnedCountries.map(c => {
                    const isSelected = (openMode === 'primary' && selectedCountry === c.code) ||
                                       (openMode === 'compare' && comparedCountry === c.code);
                    return (
                      <button
                        key={`pinned-${c.code}`}
                        type="button"
                        onClick={() => handleSelect(c.code)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-all cursor-pointer ${
                          isSelected
                            ? openMode === 'primary' 
                              ? 'bg-[var(--accent-green)]/15 border border-[var(--accent-green)]/40 text-white' 
                              : 'bg-[var(--accent-blue)]/15 border border-[var(--accent-blue)]/40 text-white'
                            : 'hover:bg-white/5 text-[var(--text-body)] hover:text-white border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                            isSelected
                              ? openMode === 'primary'
                                ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)]'
                                : 'bg-[var(--accent-blue)] text-white'
                              : 'bg-[var(--border-default)] text-[var(--text-muted)]'
                          }`}>
                            {c.code}
                          </span>
                          <span className="font-semibold text-xs">{c.name}</span>
                        </div>
                        {c.value !== undefined && c.value !== null && (
                          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                            {c.formattedValue ?? `${c.value.toFixed(2)}${unit}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Other countries */}
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-faint)] px-2 py-1">
                ВСИЧКИ
              </div>
              <div className="space-y-0.5 mt-0.5">
                {otherCountries.map(c => {
                  const isSelected = (openMode === 'primary' && selectedCountry === c.code) ||
                                     (openMode === 'compare' && comparedCountry === c.code);
                  return (
                    <button
                      key={`all-${c.code}`}
                      type="button"
                      onClick={() => handleSelect(c.code)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-all cursor-pointer ${
                        isSelected
                          ? openMode === 'primary' 
                            ? 'bg-[var(--accent-green)]/15 border border-[var(--accent-green)]/40 text-white' 
                            : 'bg-[var(--accent-blue)]/15 border border-[var(--accent-blue)]/40 text-white'
                          : 'hover:bg-white/5 text-[var(--text-body)] hover:text-white border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          isSelected
                            ? openMode === 'primary'
                              ? 'bg-[var(--accent-green)] text-[var(--accent-green-dark)]'
                              : 'bg-[var(--accent-blue)] text-white'
                            : 'bg-[var(--border-default)] text-[var(--text-muted)]'
                        }`}>
                          {c.code}
                        </span>
                        <span className="font-semibold text-xs">{c.name}</span>
                      </div>
                      {c.value !== undefined && c.value !== null && (
                        <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                          {c.formattedValue ?? `${c.value.toFixed(2)}${unit}`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredCountries.length === 0 && (
              <div className="text-center py-4 text-xs text-[var(--text-faint)]">
                Няма намерени държави за „{searchQuery}“
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
