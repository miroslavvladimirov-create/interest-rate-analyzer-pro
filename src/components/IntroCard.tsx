import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react';

export default function IntroCard() {
  const { t } = useTranslation();

  return (
    <div className="w-full h-full min-h-[500px] flex items-center justify-center relative overflow-hidden bg-black text-white rounded-xl border border-[var(--border-color)]">
      
      {/* Background Animated Glows (Glassmorphism / Premium broadcast look) */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-[var(--primary)]/10 blur-[100px] animate-pulse" style={{ animationDuration: '6s' }}></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[var(--accent-navy)]/35 blur-[120px] animate-pulse" style={{ animationDuration: '8s' }}></div>
      
      {/* Dynamic Grid Background Accent */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none"></div>

      {/* Main Content Box */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl select-none">
        
        {/* Breathing live badge with green glowing circle */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 mb-6 shadow-[0_0_15px_rgba(255,255,255,0.02)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--primary)] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--primary)]"></span>
          </span>
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">
            {t('intro.badge')}
          </span>
        </div>

        {/* Glowing Title */}
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-widest text-white uppercase leading-tight filter drop-shadow-[0_4px_12px_rgba(19,177,91,0.2)]">
          {t('intro.title')}
        </h1>

        {/* Subtitle */}
        <p className="text-sm md:text-lg text-[var(--text-muted)] font-medium mt-6 tracking-wide max-w-lg border-t border-white/10 pt-6">
          {t('intro.subtitle')}
        </p>

        {/* Decorative breathing visual at the bottom */}
        <div className="mt-12 flex items-center justify-center flex-col gap-2">
          <div className="w-10 h-10 rounded-full border-2 border-dashed border-[var(--primary)]/40 flex items-center justify-center animate-spin" style={{ animationDuration: '10s' }}>
            <Sparkles size={14} className="text-[var(--primary)] animate-pulse" />
          </div>
          <span className="text-[9px] uppercase tracking-[0.3em] text-[var(--primary)] font-semibold mt-1">
            Анализът стартира
          </span>
        </div>
      </div>
      
    </div>
  );
}
