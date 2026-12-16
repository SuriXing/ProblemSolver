import { describe, expect, it } from 'vitest';
import { makeOrderDeck } from './order';

describe('island rehearsal order', () => {
  it('balances six permutations separately for self-selected topics', () => {
    const next = makeOrderDeck(3, () => 0.25);
    const orders = [new Set<string>(), new Set<string>(), new Set<string>()];
    for (let i = 0; i < 6; i++) {
      for (const topic of [0, 2, 1]) orders[topic]!.add(next(topic).join(''));
    }
    orders.forEach(block => {
      expect([...block].sort()).toEqual(['012', '021', '102', '120', '201', '210']);
    });
    expect(next(0).sort()).toEqual([0, 1, 2]);
    expect(() => next(3)).toThrow(RangeError);
  });
});
