import React, { createContext, useContext, useEffect, useState } from 'react';
import { copy, type Language } from '../data/copy';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);
const STORAGE_KEY = 'portfolio-language';
const FONT_ID = 'japanese-font';
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap';

/** English unless the visitor has chosen Japanese before. */
function initialLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'ja' ? 'ja' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setCurrent] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = copy[language].title;
    if (language === 'ja' && !document.getElementById(FONT_ID)) {
      // The Japanese typeface is large, so only readers of Japanese download it.
      document.head.append(Object.assign(document.createElement('link'), { id: FONT_ID, rel: 'stylesheet', href: FONT_URL }));
    }
  }, [language]);

  const setLanguage = (next: Language) => {
    setCurrent(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked. The choice still applies to this visit.
    }
  };

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) throw new Error('useLanguage must be used within a LanguageProvider');
  return { ...context, t: copy[context.language] };
}
