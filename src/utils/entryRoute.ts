/** Slash-prefixed fragments are owned by Classic’s HashRouter (including its 404s).
 * Never copy query strings or fragments into the simulation. */
export function entryRoute(hash: string): 'classic' | 'island' {
  return hash.startsWith('#/') ? 'classic' : 'island';
}
