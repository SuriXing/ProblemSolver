// Keep a live view behind the paper, even as the user folds, edits or changes letters.
import * as T from 'three';
import { makeSeaScene } from './seaScenes.js';
import { makeLetterScene } from './letterScenes.js';

export function mountStation(host, kind) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
  if (!context) return () => {};
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const create = ['lookout', 'lighthouse'].includes(kind) ? makeSeaScene : makeLetterScene;
  const view = create(T, kind);
  const compact = matchMedia('(max-width:790px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let frame = 0,
    last = 0,
    elapsed = 0,
    stopped = false;
  function paint() {
    view.update(reduced.matches ? 0 : elapsed);
    renderer.render(view.scene, view.camera);
  }
  function resize() {
    if (stopped) return;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2400000 / (w * h))));
    renderer.setSize(w, h, false);
    view.resize(w, h, compact.matches);
    paint();
  }
  function tick(time) {
    if (stopped || reduced.matches || document.hidden) return;
    frame = requestAnimationFrame(tick);
    if (time - last < 1000 / 30) return;
    elapsed += Math.min(0.09, (time - last) / 1000);
    last = time;
    paint();
  }
  function restart() {
    cancelAnimationFrame(frame);
    if (!stopped && !document.hidden) {
      paint();
      frame = requestAnimationFrame(tick);
    }
  }
  const watcher = new ResizeObserver(resize);
  function destroy() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    watcher.disconnect();
    document.removeEventListener('visibilitychange', restart);
    reduced.removeEventListener('change', restart);
    canvas.removeEventListener('webglcontextlost', destroy);
    view.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost', destroy);
  reduced.addEventListener('change', restart);
  document.addEventListener('visibilitychange', restart);
  host.append(canvas);
  watcher.observe(host);
  resize();
  restart();
  return destroy;
}
