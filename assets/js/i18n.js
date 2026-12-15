/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// French for French-speaking browsers, English for the others. `?lang=fr|en` forces one.
//
// The pages are written in French. Every text to translate carries a key:
//   <h2 data-i18n="big.five-million-triangles">Cinq millions<br>de triangles.</h2>   the whole content
//   <img data-i18n-alt="settings.the-defender-in-the" alt="…">                       an attribute
// (`data-i18n-alt`, `data-i18n-aria-label` and `data-i18n-title`). The English lives in strings.js,
// under the same key, markup included. In French nothing is touched.
// A text written by a script is asked for with `t('key', value)`; its French is in strings.js too.
// `?i18n=check` outlines in red what lacks an English text, and says so in the console.
import { EN, FR } from './strings.js';

const params = new URLSearchParams(location.search);
const asked = params.get('lang') ?? navigator.languages?.[0] ?? navigator.language ?? 'en';
export const lang = asked.toLowerCase().startsWith('fr') ? 'fr' : 'en';

const reported = new Set();
function missing(key, element) {
  if (!reported.has(key)) { reported.add(key); console.warn(`i18n: no English text for "${key}"`); }
  if (element && params.has('i18n')) element.style.outline = '2px dashed red';
}

/** The text of `key` in the page's language; `{0}` is replaced by `value`. */
export function t(key, value) {
  const text = (lang === 'fr' ? FR : EN)[key];
  if (text === undefined) { missing(key); return key; }
  return text.replace('{0}', value);
}

const ATTRIBUTES = ['alt', 'aria-label', 'title'];

export function translatePage(root = document) {
  document.documentElement.lang = lang;
  const check = params.has('i18n');
  if (lang === 'fr' && !check) return;
  for (const e of root.querySelectorAll('[data-i18n]')) {
    const text = EN[e.dataset.i18n];
    if (text === undefined) { missing(e.dataset.i18n, e); continue; }
    if (lang === 'fr') continue;
    if (e.localName === 'title') e.textContent = text; else e.innerHTML = text;
  }
  for (const attribute of ATTRIBUTES) {
    for (const e of root.querySelectorAll(`[data-i18n-${attribute}]`)) {
      const key = e.getAttribute(`data-i18n-${attribute}`), text = EN[key];
      if (text === undefined) { missing(key, e); continue; }
      if (lang !== 'fr') e.setAttribute(attribute, text);
    }
  }
}
