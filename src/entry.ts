import { entryRoute } from './utils/entryRoute';

// The server never receives a URL fragment. Dispatch here, before loading either
// Classic or its backend configuration. Replace the empty history entry so Back
// cannot bounce between two documents. /island/ has its own HTML and stricter CSP.
function openIsland() {
  window.location.replace(`${import.meta.env.BASE_URL}island/`);
}

if (entryRoute(location.hash) === 'classic') {
  // Clearing #/ on a mounted Classic page is a same-document navigation.
  window.addEventListener('hashchange', () => {
    if (!location.hash) openIsland();
  });
  void import('./main');
} else {
  openIsland();
}
