import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCurrentLanguage, languages, rememberLanguage } from './languagePreference';

describe('shared locale preference', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each(languages)('honors an explicit $code on either entry', ({ code }) => {
    rememberLanguage(code);
    expect(getCurrentLanguage()).toBe(code);
    expect(Object.keys(localStorage)).toEqual(['language']);
  });

  it.each([['es-MX', 'es'], ['ko-KR', 'ko'], ['ja-JP', 'ja'], ['zh-CN', 'en'], ['fr', 'en']])(
    'uses Classic defaults for %s without overwriting settings', (browser, expected) => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
      localStorage.setItem('language', 'unknown');
      rememberLanguage('invalid');
      expect(getCurrentLanguage()).toBe(expected);
      expect(localStorage.getItem('language')).toBe('unknown');
    },
  );

  it('tolerates private browsing restrictions', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw Error('disabled'); });
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('es');
    expect(getCurrentLanguage()).toBe('es');
    expect(() => rememberLanguage('ko')).not.toThrow();
  });
});
