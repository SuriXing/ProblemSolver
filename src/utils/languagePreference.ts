import type { SupportedLanguages } from '../types/i18n.types';

export const languages = [
  { code: 'zh-CN', name: '中文' },
  { code: 'en', name: 'English' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'es', name: 'Español' },
] as const satisfies ReadonlyArray<{ code: SupportedLanguages; name: string }>;

export const languageKey = 'language';

export function isSupportedLanguage(value: unknown): value is SupportedLanguages {
  return languages.some(({ code }) => value === code);
}

export function savedLanguage(): SupportedLanguages | undefined {
  try {
    const value = localStorage.getItem(languageKey);
    return isSupportedLanguage(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function getCurrentLanguage(): SupportedLanguages {
  const choice = savedLanguage();
  if (choice) return choice;
  // Preserve Classic’s English-first default for Chinese browsers as well.
  const base = navigator.language.split('-')[0];
  return isSupportedLanguage(base) ? base : 'en';
}

export function rememberLanguage(value: string) {
  if (!isSupportedLanguage(value)) return;
  try {
    localStorage.setItem(languageKey, value);
  } catch {
    // In a storage-restricted tab the explicit choice still works in memory.
  }
}
