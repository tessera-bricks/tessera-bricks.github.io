/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// Menu du téléphone : une barre, un tiroir à la fois, les actions rares dans un coin.
// Les contrôles sont ceux de la page, déplacés (leurs actions restent dans site.js et sound.js).
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const phone = matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)');

const MOVES = [
  ['m-corner', ['b-exit', 'b-sound', 'b-full']],
  ['m-decor', ['stages']],
  ['m-air', ['air', 'quick', 'b-settings']],
  ['m-bar', ['b-explode', 'b-spin', 'b-center']],
];
// la place de chacun sur ordinateur
const places = new Map(MOVES.flatMap(([, ids]) => ids).map((id) => {
  const mark = document.createComment(id);
  $(id).before(mark);
  return [id, mark];
}));

const label = $('b-settings').firstChild, tips = $('tips');
const desktop = { settings: label.textContent, tips: tips.textContent };

function openSheet(name) {
  stage.dataset.sheet = name;
  $('b-decor').setAttribute('aria-pressed', name === 'decor');
  $('b-air').setAttribute('aria-pressed', name === 'air');
}

function arrange() {
  const on = phone.matches;
  stage.classList.toggle('phone', on);
  openSheet('');
  for (const [box, ids] of MOVES) {
    for (const id of ids) {
      if (on) $(box).append($(id));
      else places.get(id).after($(id));
    }
  }
  label.textContent = on ? `${t('Tous les réglages')} ` : desktop.settings;
  tips.textContent = on ? t('1 doigt : tourner · 2 doigts : zoom') : desktop.tips;
}

for (const name of ['decor', 'air']) $(`b-${name}`).onclick = () => openSheet(stage.dataset.sheet === name ? '' : name);
$('p-close').onclick = () => $('b-settings').click();
$('b-exit').addEventListener('click', () => openSheet(''));
// toucher la scène referme ce qui est ouvert
$('viewer').addEventListener('pointerdown', () => {
  if (!phone.matches) return;
  openSheet('');
  if (stage.classList.contains('settings')) $('b-settings').click();
});

phone.addEventListener('change', arrange);
arrange();
