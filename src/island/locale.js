import { createInstance } from 'i18next';
import {
  getCurrentLanguage,
  languages,
  rememberLanguage,
  isSupportedLanguage,
  languageKey,
} from '../utils/languagePreference';

// The island shares Classic's preference, not its React tree or network backend.
// Only this HTML entry imports the fictional material.
const packs = import.meta.glob('../locales/*/island.json', { eager: true, import: 'default' });
const resources = Object.fromEntries(
  languages.map(({ code }) => [code, { island: packs[`../locales/${code}/island.json`] }]),
);
export const locale = createInstance();
locale.init({
  resources,
  lng: getCurrentLanguage(),
  fallbackLng: 'en',
  load: 'currentOnly',
  ns: ['island'],
  defaultNS: 'island',
  initImmediate: false,
});
export const t = (key, values) => locale.t(key, values);

function metadata() {
  document.documentElement.lang = locale.language;
  document.title = 'AnonCafe · ' + t('shell.title');
  document.querySelector('meta[name="description"]').content = t('shell.description');
}
metadata();
locale.on('languageChanged', metadata);

const picker = document.getElementById('islandLanguage');
for (const { code, name } of languages) {
  const option = new Option(name, code);
  option.lang = code;
  picker.add(option);
}
function syncPicker() {
  picker.value = locale.language;
  picker.setAttribute('aria-label', t('shell.language'));
  document.querySelector('#demoBadge').textContent = t('shell.demo');
}
syncPicker();
locale.on('languageChanged', syncPicker);
picker.addEventListener('change', () => {
  if (!isSupportedLanguage(picker.value)) return;
  rememberLanguage(picker.value);
  locale.changeLanguage(picker.value);
});
// A modal has its own focus trap; finish its decision in the original language.
function followClassic() {
  const modal = document.querySelector('dialog[open]');
  if (modal) {
    modal.addEventListener('close', followClassic, { once: true });
    return;
  }
  const lang = getCurrentLanguage();
  if (locale.language !== lang) locale.changeLanguage(lang);
}
window.addEventListener('storage', (e) => {
  if (e.key === languageKey) followClassic();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) followClassic();
});

const header = document.querySelector('header');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
}).observe(header);
