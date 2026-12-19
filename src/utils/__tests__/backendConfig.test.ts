import { expect, it } from 'vitest';
import { hasBackendConfig } from '../environment';

it.each([
  ['', ''],
  ['', 'anon'],
  ['http://localhost:54321', ''],
  ['https://example.test', '   '],
  ['not a url', 'anon'],
  ['file:///bad', 'anon'],
  ['https://user@example.test', 'anon'],
])('rejects incomplete or invalid backend config (%s)', (url, key) => {
  expect(hasBackendConfig(url, key)).toBe(false);
});

it('allows configured local and hosted backends', () => {
  expect(hasBackendConfig('http://127.0.0.1:54321', 'anon')).toBe(true);
  expect(hasBackendConfig('https://example.test', 'anon')).toBe(true);
});
