/** Balanced simulation blocks. No persisted identifiers or assignments. */
export function makeOrderDeck(topicCount: number, random = Math.random) {
  const pools = Array.from({ length: topicCount }, (): string[] => []);
  return (topic: number): number[] => {
    const pool = pools[topic];
    if (!pool) throw new RangeError('Unknown topic');
    if (!pool.length) {
      pool.push('012', '021', '102', '120', '201', '210');
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [pool[i], pool[j]] = [pool[j]!, pool[i]!];
      }
    }
    return pool.pop()!.split('').map(Number);
  };
}
