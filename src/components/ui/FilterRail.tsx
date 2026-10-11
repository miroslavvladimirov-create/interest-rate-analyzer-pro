import { useState, type ReactNode } from 'react';
import { SlidersHorizontal, RotateCcw, Link2, Check, X } from 'lucide-react';

interface FilterRailProps {
  children: ReactNode;
  breadcrumbText: string;
  sourceText?: string;
  onReset?: () => void;
  onCopyLink?: () => void;
}

export default function FilterRail({
  children,
  breadcrumbText,
  sourceText = 'БНБ / ЕЦБ Data Portal',
  onReset,
  onCopyLink
}: FilterRailProps) {
  const [copied, setCopied] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleCopy = () => {
    if (onCopyLink) {
      onCopyLink();
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Desktop & Tablet Filter Rail Container (Sticky) */}
      <div className="sticky top-[58px] z-30 bg-[var(--bg-panel)]/95 border border-[var(--border-default)] rounded-2xl p-3.5 shadow-2xl backdrop-blur-xl transition-all mb-6">
        
        {/* Mobile Toggle Button (< 768px) */}
        <div className="md:hidden flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex items-center gap-2 px-3 py-2 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl text-xs font-bold text-white shadow-sm active:scale-95"
          >
            <SlidersHorizontal size={14} className="text-[var(--accent-green)]" />
            <span>Филтри за анализ</span>
          </button>

          <div className="flex items-center gap-2">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="p-2 text-[var(--text-muted)] hover:text-white"
                title="Нулирай филтрите"
              >
                <RotateCcw size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="p-2 text-[var(--text-muted)] hover:text-white"
              title="Копирай линк"
            >
              {copied ? <Check size={14} className="text-[var(--accent-green)]" /> : <Link2 size={14} />}
            </button>
          </div>
        </div>

        {/* Desktop Controls Row (>= 768px) */}
        <div className="filter-rail-controls hidden md:flex flex-wrap items-start justify-between gap-4 w-full">
          {children}
        </div>

        {/* Dynamic Breadcrumb & Quick Actions Row */}
        <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Left Side: Pulsing Green Dot + Dynamic Selection Sentence + Source */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-green)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-green)]"></span>
            </span>

            <span className="font-bold text-[var(--text-primary)]">
              {breadcrumbText}
            </span>

            {sourceText && (
              <>
                <span className="text-[var(--border-strong)] select-none">·</span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {sourceText}
                </span>
              </>
            )}
          </div>

          {/* Right Side: Reset & Copy Link Buttons */}
          <div className="hidden sm:flex items-center gap-2">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-white hover:bg-white/5 rounded-lg border border-transparent hover:border-[var(--border-default)] transition-all cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>НУЛИРАЙ</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                copied
                  ? 'bg-[var(--accent-green)]/20 text-[var(--accent-green)] border-[var(--accent-green)]/40'
                  : 'text-[var(--text-muted)] hover:text-white hover:bg-white/5 border-[var(--border-subtle)] hover:border-[var(--border-default)]'
              }`}
            >
              {copied ? <Check size={11} /> : <Link2 size={11} />}
              <span>{copied ? 'КОПИРАНО!' : 'КОПИРАЙ ЛИНК'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet Modal */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm md:hidden animate-fade-in">
          <div className="bg-[var(--bg-panel)] border-t border-[var(--border-default)] rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-[var(--accent-green)]" />
                Филтри
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {children}
            </div>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="w-full py-2.5 bg-[var(--accent-green)] text-[var(--accent-green-dark)] font-bold text-xs rounded-xl shadow-lg cursor-pointer"
            >
              ПРИЛОЖИ ФИЛТРИТЕ
            </button>
          </div>
        </div>
      )}
    </>
  );
}
