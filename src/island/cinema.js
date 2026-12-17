import { locale, t } from './locale.js';
import './sound.js';

// Playback only begins in a physical browser gesture. No network, recordings or preferences stored.
const audioButton = document.getElementById('sound');
const score = window.CafeSound;
let blind = false;
function audioLabel() {
  const active = !!score?.enabled && score.ready && !blind;
  audioButton.setAttribute('aria-pressed', active);
  audioButton.disabled = blind || !score;
  audioButton.textContent = blind
    ? t('audio.muted')
    : !score
      ? t('audio.missing')
      : active
        ? t('audio.on')
        : score.ready
          ? t('audio.off')
          : t('audio.start');
  audioButton.title = blind ? t('audio.why') : active ? t('audio.disable') : t('audio.activate');
}
locale.on('languageChanged', audioLabel);
function arm(e) {
  if (!e.isTrusted || e.target.closest?.('#sound') || blind || !score?.enabled) return;
  score.unlock();
  audioLabel();
}
for (const event of ['pointerdown', 'keydown', 'click']) document.addEventListener(event, arm, true);
audioButton.onclick = () => {
  if (!score || blind) return;
  if (score.ready || !score.enabled) score.toggle();
  if (score.enabled) {
    score.unlock();
    score.play('near');
  }
  audioLabel();
};
function setAmbience(next, old) {
  blind = next === 'choose';
  const zone = blind
    ? 'research'
    : { lookout: 'beach', write: 'interior', help: 'interior', round: 'table', classic: 'quiet' }[
        next
      ] || next;
  score?.setScene(zone);
  audioLabel();
  if (old && old !== 'island' && next !== old && !blind) {
    const effect = {
      island: 'water',
      beach: 'bottle',
      milkbox: 'letter',
      table: 'table',
      round: 'table',
      lighthouse: 'light',
      write: 'letter',
      help: 'letter',
      shop: 'select',
    }[next];
    if (effect) score?.play(effect);
  }
  document.body.dataset.view = next;
}
document.addEventListener(
  'click',
  (e) => {
    const el = e.target.closest?.('button');
    if (!el || blind) return;
    const a = el.dataset.action || '';
    let name;
    if (
      [
        'bottleReply',
        'bottlePreview',
        'bottleSend',
        'send-wait',
        'send-read',
        'fill',
        'edit',
        'fold',
        'intent',
        'replace',
        'release',
        'received',
      ].includes(a)
    )
      name = 'letter';
    else if (a === 'drift' || a.startsWith('bottle')) name = 'bottle';
    else if (a.startsWith('voice') || a.startsWith('topic')) name = 'table';
    else if (a.startsWith('send-')) name = 'water';
    if (!name) return;
    score?.play(name);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glint = document.createElement('div');
    glint.className = 'ac-glint';
    glint.setAttribute('aria-hidden', 'true');
    const r = el.getBoundingClientRect();
    glint.style.left = r.left + r.width / 2 + 'px';
    glint.style.top = r.top + r.height / 2 + 'px';
    for (let i = 0; i < 12; i++) {
      const mote = document.createElement('i');
      mote.style.setProperty('--theta', 30 * i + 'deg');
      mote.style.setProperty('--r', 25 + Math.random() * 37 + 'px');
      glint.append(mote);
    }
    document.body.append(glint);
    setTimeout(() => glint.remove(), 920);
  },
  true,
);

export { setAmbience };
