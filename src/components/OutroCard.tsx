import { useTranslation } from 'react-i18next';
import { Globe, ArrowRight, Award } from 'lucide-react';

export default function OutroCard() {
  const { t } = useTranslation();

  return (
    <div className="w-full h-full min-h-[500px] flex items-center justify-center relative overflow-hidden bg-black text-white rounded-xl border border-[var(--border-color)]">
      
      {/* Background Animated Glows (Branded Navy and Green) */}
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full bg-[var(--accent-navy)]/30 blur-[100px] animate-pulse" style={{ animationDuration: '7s' }}></div>
      <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-[var(--primary)]/10 blur-[120px] animate-pulse" style={{ animationDuration: '9s' }}></div>
      
      {/* Dynamic Grid Background Accent */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none"></div>

      {/* Main Content Box */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-3xl select-none">
        
        {/* Logo / Motto Emblem */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 mb-6">
          <Award size={14} className="text-[var(--primary)]" />
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-[var(--text-muted)]">
            {t('outro.motto')}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-3xl md:text-5xl font-black tracking-widest text-white uppercase leading-tight filter drop-shadow-[0_4px_12px_rgba(19,177,91,0.15)]">
          {t('outro.title')}
        </h1>

        <div className="w-24 h-1 bg-gradient-to-r from-transparent via-[var(--primary)] to-transparent my-8 opacity-70"></div>

        {/* Call to Action website container */}
        <div className="flex flex-col items-center gap-4 bg-white/3 border border-white/10 p-6 md:p-8 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.6)] backdrop-blur-sm max-w-md w-full hover:border-[var(--primary)]/30 transition-all hover:translate-y-[-2px]" style={{ transition: 'var(--transition-normal)' }}>
          <span className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-[var(--primary)] font-bold">
            Заявете кредитна консултация
          </span>
          
          <div className="flex items-center gap-2.5 text-xl md:text-3xl font-black text-white tracking-wide">
            <Globe className="text-[var(--primary)]" size={24} />
            <a href="https://mvconsult.bg" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--primary)] transition-colors border-b border-transparent hover:border-[var(--primary)]">
              {t('outro.website')}
            </a>
          </div>
          
          <span className="text-[10px] text-[var(--text-muted)] font-medium mt-2 flex items-center gap-1">
            Полезни сме с това, което знаем <ArrowRight size={10} />
          </span>
        </div>

        {/* Minimalist footer tagline */}
        <div className="mt-12 text-[10px] text-[var(--text-muted)] tracking-wider">
          Лихвен Анализатор Про &copy; {new Date().getFullYear()} — Всички права запазени.
        </div>
      </div>
      
    </div>
  );
}
