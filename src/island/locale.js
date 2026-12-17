import { createInstance } from 'i18next';
import { getCurrentLanguage, languages } from '../utils/languagePreference';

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
