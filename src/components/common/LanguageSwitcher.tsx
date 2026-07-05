import React from 'react';
import { useTranslation } from 'react-i18next';

const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'bg' ? 'en' : 'bg';
    i18n.changeLanguage(newLang);
    localStorage.setItem('app_language', newLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-300 text-sm font-medium text-[var(--text-muted)] hover:text-white"
      title={i18n.language === 'bg' ? 'Switch to English' : 'Премини на Български'}
    >
      <span>{i18n.language === 'bg' ? '🇧🇬 BG' : '🇬🇧 EN'}</span>
    </button>
  );
};

export default LanguageSwitcher;
