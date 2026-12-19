import { describe, expect, it } from 'vitest';
import { entryRoute } from './entryRoute';

describe('root dispatch', () => {
  it.each(['', '#', '#island', '#write', '#unexpected'])('opens 3D for %s', (hash) => {
    expect(entryRoute(hash)).toBe('island');
  });

  it.each(['#/', '#/past-questions?code=example', '#/help/x', '#/admin/login', '#/unknown'])(
    'leaves the entire %s route with Classic', (hash) => {
      expect(entryRoute(hash)).toBe('classic');
    },
  );
});
