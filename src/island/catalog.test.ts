import { describe, expect, it } from 'vitest';
import { languages } from '../utils/languagePreference';

const packs = import.meta.glob<Record<string, Record<string, string>>>('../locales/*/island.json', {
  eager: true,
  import: 'default',
});
function inventory(code: string) {
  const pack = packs[`../locales/${code}/island.json`];
  if (!pack) throw new Error(`Missing ${code} island resources`);
  return Object.entries(pack)
    .flatMap(([domain, entries]) =>
      Object.entries(entries).map(([name, value]) => {
        expect(value.trim()).not.toBe('');
        // The station templates only accept catalog text, never translated markup.
        expect(value).not.toMatch(/[<>"]/);
        return [domain + '.' + name, ...(value.match(/{{[^}]*}}/g) || []).sort()];
      }),
    )
    .sort();
}

describe('island catalogs', () => {
  it.each(languages)('provides every key and interpolation in $code', ({ code }) => {
    expect(inventory(code)).toEqual(inventory('en'));
  });
});
