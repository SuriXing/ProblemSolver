import React, { createContext, useContext, useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SupportedLanguages } from '../types/i18n.types';
import { savedLanguage, rememberLanguage, languageKey } from '../utils/languagePreference';
import { withLocalSuffix } from '../utils/environmentLabel';

interface TranslationContextType {
  changeLanguage: (lang: SupportedLanguages) => Promise<void>;
  getCurrentLanguage: () => SupportedLanguages;
  currentLanguage: string;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

export const TranslationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { i18n } = useTranslation();

  useEffect(() => {
    // A visitor can switch language in a second tab or return via the back cache.
    const refresh = () => {
      const preference = savedLanguage();
      if (preference && i18n.language !== preference) void i18n.changeLanguage(preference);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === languageKey) refresh();
    };
    refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, [i18n]);

  const changeLanguage = useCallback(async (lang: SupportedLanguages) => {
    try {
      await i18n.changeLanguage(lang);
      rememberLanguage(lang);
      document.documentElement.lang = lang;

      // 更新页面标题和描述
      const siteNameTranslation = i18n.t('siteName');
      const siteDescriptionTranslation = i18n.t('siteDescription');
      document.title = withLocalSuffix(siteNameTranslation);
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', siteDescriptionTranslation);
      }
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  }, [i18n]);

  const getCurrentLanguage = useCallback((): SupportedLanguages => {
    const preference = savedLanguage();
    if (preference) {
      return preference;
    }
    return 'zh-CN';
  }, []);

  return (
    <TranslationContext.Provider value={useMemo(() => ({
      changeLanguage,
      getCurrentLanguage,
      currentLanguage: i18n.language,
    }), [changeLanguage, getCurrentLanguage, i18n.language])}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslationContext = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslationContext must be used within a TranslationProvider');
  }
  return context;
};
