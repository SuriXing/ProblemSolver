import React, { createContext, useContext, useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SupportedLanguages } from '../types/i18n.types';
import { savedLanguage, rememberLanguage } from '../utils/languagePreference';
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
    // 初始化时从 localStorage 读取语言设置
    const preference = savedLanguage();
    if (preference) {
      i18n.changeLanguage(preference);
    }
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
