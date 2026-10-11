
export interface SegmentOption {
  id: string;
  label: string;
}

interface TwoTierSegmentedControlProps {
  label?: string;
  tier1Options: SegmentOption[];
  tier1Selected: string;
  onTier1Change: (id: string) => void;
  tier2Options?: SegmentOption[];
  tier2Selected?: string;
  onTier2Change?: (id: string) => void;
}

export default function TwoTierSegmentedControl({
  label = 'ЛИХВА',
  tier1Options,
  tier1Selected,
  onTier1Change,
  tier2Options,
  tier2Selected,
  onTier2Change
}: TwoTierSegmentedControlProps) {
  return (
    <div className="filter-indicator flex flex-col gap-1.5 min-w-0">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
        {label}
      </span>

      {/* Tier 1 Segmented Row */}
      <div className="segment-row seg-container flex items-center p-1 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl gap-1 shadow-sm w-full">
        {tier1Options.map((opt) => {
          const isActive = tier1Selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onTier1Change(opt.id)}
              className={`segment-btn seg-btn flex-1 max-w-[220px] min-w-0 basis-0 flex items-center justify-center text-center py-1.5 px-2 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'seg-btn-active bg-[var(--accent-green)] text-[var(--accent-green-dark)] shadow-[0_2px_8px_rgba(34,197,94,0.3)]'
                  : 'seg-btn-inactive bg-transparent text-[var(--text-muted)] hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="truncate text-center w-full">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tier 2 Segmented Row (Sub-indicator / Maturity) */}
      {tier2Options && tier2Options.length > 0 && onTier2Change && (
        <div className="segment-row flex items-center gap-1.5 px-0.5 w-full">
          {tier2Options.map((opt) => {
            const isActive = tier2Selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTier2Change(opt.id)}
                className={`segment-btn flex-1 max-w-[220px] min-w-0 basis-0 h-[26px] flex items-center justify-center text-center px-2 rounded-lg text-[11px] font-bold transition-all duration-150 cursor-pointer border ${
                  isActive
                    ? 'border-[#34d399] bg-[#22c55e]/15 text-[#ffffff]'
                    : 'border-[#1d3127] bg-transparent text-[#8aa095] hover:text-[#ffffff] hover:border-[#2a4034]'
                }`}
                style={{ height: '26px' }}
              >
                <span className="truncate text-center w-full">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
