import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type Language,
  type SiteTranslations,
} from '../config/i18n';

interface LanguageContextValue {
  language: Language;
  isRtl: boolean;
  setLanguage: (lang: Language) => void;
  t: SiteTranslations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const VALID_CODES = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && VALID_CODES.has(saved)) {
      return saved as Language;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const isRtl = language === 'fa';

  useEffect(() => {
    const t = TRANSLATIONS[language];
    const html = document.documentElement;
    html.lang = language === 'uz' ? 'uz-Cyrl' : language;
    html.dir = 'ltr';
    html.dataset.lang = language;
    html.dataset.rtl = isRtl ? 'true' : 'false';
    document.title = t.metaTitle;
  }, [language, isRtl]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isRtl,
      setLanguage,
      t: TRANSLATIONS[language],
    }),
    [language, isRtl, setLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
