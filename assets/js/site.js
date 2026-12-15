/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
import { sound } from './sound.js';
import { TIMES, WEATHERS, COLORS, ambienceFor, blend, weatherFx } from './ambience.js';
import { FR } from './decor-fr.js';
import { lang, t, translatePage } from './i18n.js';
translatePage();
// the engine names the settings of a stage in English
const fr = (s) => (lang === 'fr' ? FR[s] ?? s : s);
// Image d'accueil -> viewer Tessera en direct, avec les réglages que chaque décor déclare.

const $ = (id) => document.getElementById(id);
const stage = $('stage'), viewer = $('viewer'), enter = $('enter'), hint = $('hint'), dock = $('dock'), panel = $('panel');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STAGES = [
  ['desert', 'stage.desert'], ['vallee-montagneuse', 'stage.valley'], ['jungle', 'stage.jungle'], ['marecage', 'stage.swamp'],
  ['desert-toundra', 'stage.tundra'], ['desert-arctic', 'stage.arctic-desert'], ['ocean-tropical', 'stage.tropical-ocean'],
  ['ocean-arctic', 'stage.arctic-ocean'], ['studio', 'stage.photo-studio'], ['showroom', 'stage.dark-room'],
  ['plateau', 'stage.turntable'],
];
const TABS = { sky: 'tab.sky', ground: 'tab.ground', structure: 'tab.structure', render: 'tab.render' };
// Réglages mis dans la barre du bas quand le décor les a.
const QUICK = [['sun_az', 'quick.sun_az'], ['sun_el', 'quick.sun_el'], ['relief_on', 'quick.relief_on'], ['relief_height', 'quick.relief_height']];

// Cadrage : mêmes valeurs pour l'image d'accueil et pour le viewer.
const q = new URLSearchParams(location.search);
if (q.get('mot')) $('word').textContent = q.get('mot').slice(0, 12);
// En portrait étroit, le modèle est entier au centre, le texte au-dessus et en dessous.
const UPRIGHT = matchMedia('(orientation: portrait) and (max-width: 760px)');
let base = null; // la vue que le moteur donne au modèle, dont partent les cadrages

function homePose() {
  const [yaw, pitch, dist, shift, lift] = (q.get('cam') ?? (UPRIGHT.matches ? '-38,12,2.3,0,0.07' : '-18,7,1.85,0.36,0.03')).split(',').map(Number);
  const right = [Math.cos(yaw * Math.PI / 180), 0, -Math.sin(yaw * Math.PI / 180)];
  const d = base.distance;
  return {
    target: [base.target[0] - right[0] * d * shift, base.target[1] + d * lift, base.target[2] - right[2] * d * shift],
    distance: d * dist, yaw, pitch, fov: 30,
  };
}
// le téléphone est tourné sur l'accueil : le cadrage suit
UPRIGHT.addEventListener('change', () => {
  if (!base) return;
  home = homePose();
  if (!stage.classList.contains('inside')) viewer.setCamera(home);
});

const ARRIVAL = Number(q.get('arrivee') ?? 38); // angle de la vue d'arrivée (3/4 gauche)
let home, explore;           // poses de caméra
let current = 'desert';
let spec = null;             // JSON du décor affiché
let overrides = new Map();   // id du réglage -> valeur choisie
let defenderStage = '';
let ready = false, wantsIn = false;
let tween = 0, spinning = false;

// ------------------------------------------------------------------ chargement

viewer.addEventListener('tessera-progress', ({ detail }) => {
  const files = detail.files ?? 0;
  // le total n'est pas connu d'avance : l'anneau avance vers la fin sans l'atteindre
  const p = detail.phase === 'wasm' ? 0.06 : detail.phase === 'library' ? 0.1 + 0.85 * (1 - Math.exp(-files / 260)) : 0.1;
  $('progress').style.strokeDashoffset = 282.7 * (1 - p);
  if (files) hint.textContent = t('hint.loading', files);
});
viewer.addEventListener('tessera-error', ({ detail }) => { hint.textContent = detail.message; });

async function boot() {
  await customElements.whenDefined('tessera-viewer');
  await viewer.whenReady();
  defenderStage = await (await fetch('assets/model/defender-stage.json')).text();
  await showStage('desert');
  base = await viewer.getCamera();
  const d = base.distance;
  home = homePose();
  // de loin et un peu plongeant : le décor compte autant que le modèle
  explore = { target: [base.target[0], base.target[1] + d * 0.05, base.target[2]], distance: d * 2.2, yaw: ARRIVAL, pitch: 13, fov: 36 };
  await viewer.setCamera(home);
  viewer.viewer.explode_from_ground(); // écartelé : aucune pièce ne descend s'entasser au sol
  ready = true;
  stage.classList.remove('loading');
  $('progress').style.strokeDashoffset = 0;
  hint.textContent = t('hint.ready');
  if (q.has('poster')) { document.querySelectorAll('#poster, #shade, header, #hero, #enter, #enter-mute, #credits').forEach((e) => (e.style.display = 'none')); }
  document.title = t('page.title');
  if (wantsIn) goInside();
}

// ------------------------------------------------------------------ caméra

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// `move` (recul, hauteur, recentrage) et `rotate` : la part de la durée, [début, fin], de chacun.
function flyTo(to, ms, { move = [0, 1], rotate = [0, 1] } = {}) {
  cancelAnimationFrame(tween);
  return viewer.getCamera().then((from) => new Promise((done) => {
    const turn = ((to.yaw - from.yaw + 540) % 360) - 180; // par le plus court
    const t0 = performance.now();
    const step = (now) => {
      const t = reduced ? 1 : Math.min(1, (now - t0) / ms);
      const part = ([a, b]) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
      const k = part(move);
      viewer.setCamera({
        target: from.target.map((v, i) => lerp(v, to.target[i], k)),
        distance: lerp(from.distance, to.distance, k), yaw: from.yaw + turn * part(rotate),
        pitch: lerp(from.pitch, to.pitch, k), fov: lerp(from.fov, to.fov, k),
      });
      if (t < 1) tween = requestAnimationFrame(step); else done();
    };
    tween = requestAnimationFrame(step);
  }));
}

function spin(on) {
  spinning = on;
  $('b-spin').setAttribute('aria-pressed', on);
  const start = performance.now();
  let last = start;
  const step = (now) => {
    if (!spinning) return;
    const speed = 0.12 * Math.min(1, (now - start) / 1500); // départ en douceur
    viewer.viewer.orbit((Math.max(0, now - last) / 1000) * speed, 0);
    last = now;
    viewer.setEdges(false); // marque l'image à redessiner (les arêtes restent masquées en décor)
    requestAnimationFrame(step);
  };
  if (on) requestAnimationFrame(step);
}
viewer.addEventListener('pointerdown', () => { cancelAnimationFrame(tween); if (spinning) spin(false); });

// ------------------------------------------------------------------ entrer / sortir

const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
let flyTimer = 0, fullTimer = 0, menuTimer = 0, leaving = false;
const MENU_AFTER = 4500; // ms : d'abord la scène seule

function goInside() {
  scrollTo({ top: 0, behavior: 'instant' }); // la scène prend tout l'écran, la page en dessous s'efface
  stage.classList.add('inside');
  dock.inert = false;
  enter.disabled = true;
  sound.immerse();
  menuTimer = setTimeout(() => stage.classList.add('menu'), reduced ? 0 : MENU_AFTER);
  // travelling arrière, puis la caméra tourne (antihoraire vue de dessus) sans marquer d'arrêt
  // puis la rotation prend le relais (sauf si le visiteur a pris la main : le vol est alors interrompu)
  flyTimer = setTimeout(() => flyTo(explore, 5600, { move: [0, 0.5], rotate: [0.3, 1] }).then(() => {
    if (stage.classList.contains('inside') && !leaving && !reduced) spin(true);
  }), reduced ? 0 : 450);
}

/** Le plein écran demande un geste récent (quelques secondes) : on le prend dès la fin du fondu. */
function fullscreenAfterFade() {
  clearTimeout(fullTimer);
  fullTimer = setTimeout(() => {
    if (!stage.classList.contains('inside') || document.fullscreenElement) return;
    const refused = () => $('b-full').classList.add('nudge'); // le bouton se signale
    stage.requestFullscreen ? stage.requestFullscreen().catch(refused) : refused();
  }, 1200);
}

/** Retour : la caméra revient à son angle de départ, puis fondu vers l'accueil. */
async function goOut() {
  if (leaving || !stage.classList.contains('inside')) return;
  leaving = true;
  clearTimeout(flyTimer);
  clearTimeout(fullTimer);
  clearTimeout(menuTimer);
  spin(false);
  showSettings(false);
  stage.classList.add('leaving');
  stage.classList.remove('idle');
  dock.inert = true;
  sound.leave();
  if (exploded) await explode(false);
  if (document.fullscreenElement) { await document.exitFullscreen(); await wait(450); }
  weatherFx('clear', current);
  const changed = current !== 'desert' || overrides.size > 0 || time !== 'day' || weather !== 'clear';
  await flyTo(home, 1600);
  stage.classList.remove('inside', 'leaving', 'menu');
  // le décor de départ est remis une fois que l'image d'accueil recouvre le viewer : rien ne se voit
  if (changed) {
    await wait(1300);
    cancelAnimationFrame(fade);
    time = 'day';
    weather = 'clear';
    showChoices();
    await pickStage('desert');
    await viewer.setCamera(home);
  }
  enter.disabled = false;
  leaving = false;
  enter.focus({ preventScroll: true });
}

function comeIn(withSound) {
  if (leaving) return;
  sound.choose(withSound); // pendant le clic : le navigateur autorise alors le son
  // au doigt, le passage en plein écran fait clignoter la page : le bouton reste là pour qui le veut
  if (!matchMedia('(pointer: coarse)').matches) fullscreenAfterFade();
  if (ready) goInside();
  else { wantsIn = true; hint.textContent = t('hint.entering'); }
}
$('enter-mute').onclick = () => comeIn(false);
enter.addEventListener('click', () => comeIn(true));
$('b-exit').onclick = goOut;
$('b-center').onclick = () => { spin(false); flyTo(restingPose(), 900); };
$('b-spin').onclick = () => spin(!spinning);
$('b-explode').onclick = () => { spin(false); explode(!exploded); };
$('b-full').onclick = () => ($('b-full').classList.remove('nudge'), document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen());
$('b-settings').onclick = () => showSettings(!stage.classList.contains('settings'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && stage.classList.contains('inside') && !document.fullscreenElement) goOut(); });

let idleTimer;
const wake = () => {
  stage.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (document.fullscreenElement && !stage.classList.contains('settings') && !dock.matches(':hover')) stage.classList.add('idle');
  }, 2800);
};
addEventListener('pointermove', wake);
document.addEventListener('fullscreenchange', () => {
  $('b-full').textContent = t(document.fullscreenElement ? 'dock.full-screen.exit' : 'dock.full-screen');
  wake();
});

function showSettings(on) {
  stage.classList.toggle('settings', on);
  panel.inert = !on;
  $('b-settings').setAttribute('aria-pressed', on);
}

// ------------------------------------------------------------------ décors et réglages

async function showStage(name) {
  current = name;
  overrides = new Map();
  air = {};
  await applyOverrides();
  // le désert de la page est celui de la scène « Defender », les autres sont ceux du moteur
  if (name === 'desert') viewer.viewer.load_stage('desert', defenderStage);
  else await viewer.setStage(name);
  spec = JSON.parse(viewer.viewer.stage_json());
  // dans tous les décors, aucun caillou ni élément posé n'entre dans le modèle
  if (spec.ground) {
    spec.ground.clear_under_model = true;
    viewer.viewer.load_stage(name, JSON.stringify(spec));
  }
  cancelAnimationFrame(fade);
  air = ambienceFor(spec, time, weather) ?? {};
  await applyOverrides();
  $('air').hidden = !ambienceFor(spec, 'day', 'clear');
  weatherFx($('air').hidden ? 'clear' : weather, current);
}

// dans le studio, la molette ne peut pas faire traverser le fond
viewer.addEventListener('wheel', () => setTimeout(async () => {
  if (current !== 'studio') return;
  const cam = await viewer.getCamera(), max = explore.distance * (1 + 0.55 * GAP) * 1.05;
  if (cam.distance > max) viewer.setCamera({ ...cam, distance: max });
}), { passive: true });

const painted = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
let picking = false;

async function pickStage(name) {
  if (picking) return;
  picking = true;
  const buttons = [...$('stages').children];
  const chosen = buttons.find((b) => b.dataset.name === name);
  for (const b of buttons) b.setAttribute('aria-checked', b === chosen);
  chosen.classList.add('busy');
  chosen.setAttribute('aria-busy', true);
  // l'anneau doit être à l'écran avant le chargement, qui bloque la page
  await painted();
  const t0 = performance.now();
  try {
    await showStage(name);
    buildControls();
    await painted();
    await wait(Math.max(0, 500 - (performance.now() - t0)));
  } finally {
    chosen.classList.remove('busy');
    chosen.removeAttribute('aria-busy');
    picking = false;
  }
}

/** Le moteur applique lui-même les réglages : chacun est une piste `params/<id>` à une clé. */
async function applyOverrides() {
  await viewer.pause();
  await viewer.loadTimeline(timelineWith(1, [{ t: 0, value: progress }]));
  await viewer.seek(0);
}

/** Les réglages choisis (constants) et l'assemblage du modèle : 1 = monté, 0 = éclaté. */
function timelineWith(duration, progressKeys) {
  const fixed = (path, value) => ({ path, keys: [{ t: 0, value }] });
  // un réglage choisi à la main l'emporte sur l'ambiance
  const values = new Map([...Object.entries(BASE[current] ?? {}).map(([id, v]) => [`params/${id}`, v]), ...Object.entries(air)]);
  for (const [id, value] of overrides) values.set(`params/${id}`, value);
  const tracks = [...values].flatMap(([path, value]) => (COLORS.has(path.split('/').pop())
    ? ['r', 'g', 'b'].map((c, i) => fixed(`${path}/${c}`, (value >> (16 - 8 * i)) & 255))
    : [fixed(path, value)]));
  // écartelé : chaque pièce s'éloigne en ligne droite (mode radial), toutes ensemble, sans tourner
  tracks.push({ path: 'model/assembly/progress', keys: progressKeys },
    fixed('model/assembly/mode', 1), fixed('model/assembly/distance', GAP),
    fixed('model/assembly/scatter', 0), fixed('model/assembly/spin', 0), fixed('model/assembly/stagger', 0));
  return { duration, fps: 60, cuts: [], links: [], tracks };
}

// ------------------------------------------------------------------ moment et météo

let time = 'day', weather = 'clear';
let air = {};   // valeurs d'ambiance appliquées au décor courant
let fade = 0;

/** Passe en douceur à un autre moment ou une autre météo. */
function setAmbience(nextTime, nextWeather) {
  time = nextTime;
  weather = nextWeather;
  showChoices();
  weatherFx(weather, current);
  const target = ambienceFor(spec, time, weather);
  if (!target) return;
  // départ : ce qui est visible, y compris un soleil déplacé à la main
  const from = { ...ambienceFor(spec, 'day', 'clear'), ...air };
  for (const id of ['sun_az', 'sun_el']) {
    if (overrides.has(id)) from[`params/${id}`] = overrides.get(id);
    overrides.delete(id);
  }
  cancelAnimationFrame(fade);
  const t0 = performance.now(), ms = reduced ? 1 : 2200;
  let busy = false;
  const step = async (now) => {
    const t = Math.min(1, (now - t0) / ms);
    if (!busy) {
      busy = true;
      air = blend(from, target, ease(t));
      for (const input of document.querySelectorAll('input[type=range][data-id^="sun_"]')) {
        const v = air[`params/${input.dataset.id}`];
        if (v !== undefined) { input.value = v; input.show?.(v); }
      }
      await applyOverrides();
      busy = false;
      if (t >= 1) return;
    }
    fade = requestAnimationFrame(step);
  };
  fade = requestAnimationFrame(step);
}

function showChoices() {
  for (const [id, value] of [['a-time', time], ['a-weather', weather]]) {
    for (const b of $(id).children) b.setAttribute('aria-checked', b.dataset.value === value);
  }
}
for (const [id, list, pick] of [['a-time', TIMES, (v) => setAmbience(v, weather)], ['a-weather', WEATHERS, (v) => setAmbience(time, v)]]) {
  $(id).replaceChildren(...list.map(([value, label]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t(label) });
    b.dataset.value = value;
    b.setAttribute('role', 'radio');
    b.onclick = () => pick(value);
    return b;
  }));
}
showChoices();

// ------------------------------------------------------------------ éclater / rassembler

// réglages propres à la page, appliqués d'office à un décor : sur l'océan, une zone sèche autour du modèle
const DRY = Number(q.get('ile') ?? 2.2); // rayon, en rayons du modèle
const BASE = { 'ocean-tropical': { water_hole: DRY }, 'ocean-arctic': { water_hole: DRY } };
const BURST = 2.2; // secondes
const GAP = Number(q.get('ecart') ?? 1.1); // 1 : les distances entre pièces doublent
let progress = 1, exploded = false, burstTimer = 0, burst = null;

/** La vue d'arrivée ; éclaté, on recule et on vise plus haut, les pièces montant surtout. */
function restingPose() {
  if (!exploded) return explore;
  const [x, y, z] = explore.target;
  return { ...explore, target: [x, y + explore.distance * 0.04 * GAP, z], distance: explore.distance * (1 + 0.55 * GAP) };
}

async function explode(on) {
  if (on === exploded) return;
  exploded = on;
  $('b-explode').setAttribute('aria-pressed', on);
  $('b-explode').textContent = t(on ? 'dock.explode.gather' : 'dock.explode');
  clearTimeout(burstTimer);
  // repartir de là où en sont les pièces si l'on reclique en cours de route
  let from = progress;
  if (burst) {
    const k = Math.min(1, viewer.viewer.time() / burst.duration);
    from = burst.from + (burst.to - burst.from) * k * k * (3 - 2 * k);
  }
  const to = on ? 0 : 1;
  const duration = reduced ? 0.01 : Math.max(0.3, BURST * Math.abs(to - from));
  progress = to;
  burst = { from, to, duration };
  await viewer.loadTimeline(timelineWith(duration, [{ t: 0, value: from }, { t: duration, value: to, easing: 'smooth' }]));
  await viewer.setLoop(false);
  await viewer.play();
  // un peu de recul pour garder les pièces dans le cadre
  flyTo(restingPose(), duration * 1000);
  return new Promise((done) => {
    burstTimer = setTimeout(() => { burst = null; applyOverrides().then(done); }, duration * 1000 + 120);
  });
}

let pending = 0;
function setParam(id, value) {
  overrides.set(id, value);
  clearTimeout(pending);
  pending = setTimeout(applyOverrides, 30);
}

/** Valeur actuellement visible : lue sur la première cible du réglage. */
function valueOf(p) {
  if (overrides.has(p.id)) return overrides.get(p.id);
  if (`params/${p.id}` in air) return air[`params/${p.id}`];
  if (BASE[current]?.[p.id] !== undefined) return BASE[current][p.id];
  const target = p.targets?.[0];
  let node = spec;
  for (const key of target?.path.split('/') ?? []) {
    if (key === '*') node = node?.[0];
    else if (Array.isArray(node)) node = node.find((e) => e.id === key);
    else node = node?.[key === 'lights' ? 'lighting' : key] ?? node?.kind?.directional?.[key];
  }
  if (typeof node === 'boolean') return node ? 1 : 0;
  if (typeof node === 'number' && target) return (node - (target.offset ?? 0)) / (target.scale ?? 1);
  return p.value ?? p.default;
}

const fmt = (p, v) => `${Math.abs(p.max - p.min) > 20 ? Math.round(v) : v.toFixed(1)}${p.unit ? ` ${p.unit}` : ''}`;

function slider(p, onValue) {
  const input = Object.assign(document.createElement('input'), { type: 'range', min: p.min, max: p.max, step: (p.max - p.min) / 200 });
  input.value = valueOf(p);
  input.setAttribute('aria-label', fr(p.label));
  input.dataset.id = p.id;
  input.show = onValue;
  input.oninput = () => {
    setParam(p.id, +input.value);
    for (const other of document.querySelectorAll(`input[type=range][data-id="${p.id}"]`)) {
      other.value = input.value;
      other.show?.(+input.value);
    }
  };
  return input;
}

function control(p) {
  const row = document.createElement('div');
  row.className = 'row';
  row.append(Object.assign(document.createElement('span'), { textContent: fr(p.label) }));
  if (p.color) {
    const input = Object.assign(document.createElement('input'), { type: 'color', value: `#${Math.round(valueOf(p)).toString(16).padStart(6, '0')}` });
    input.oninput = () => setParam(p.id, parseInt(input.value.slice(1), 16));
    row.append(input);
  } else if (p.options?.length) {
    const seg = document.createElement('div');
    seg.className = 'seg';
    const now = Math.round(valueOf(p));
    p.options.forEach((label, i) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: fr(label) });
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', i === now);
      b.onclick = () => { setParam(p.id, i); for (const o of seg.children) o.setAttribute('aria-checked', o === b); };
      seg.append(b);
    });
    row.append(seg);
  } else {
    const out = document.createElement('output');
    out.textContent = fmt(p, valueOf(p));
    row.append(out, slider(p, (v) => (out.textContent = fmt(p, v))));
  }
  return row;
}

let tab = null;
function buildControls() {
  const params = spec.params ?? [];
  $('count').textContent = params.length ? `(${params.length})` : '';
  $('b-settings').disabled = !params.length;
  if (!params.length) showSettings(false);

  const quick = $('quick');
  quick.replaceChildren();
  for (const [id, label] of QUICK) {
    const p = params.find((x) => x.id === id);
    if (!p) continue;
    const wrap = document.createElement('label');
    if (p.options?.length === 2) {
      const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: valueOf(p) >= 0.5 });
      box.onchange = () => setParam(id, box.checked ? 1 : 0);
      wrap.append(box, t(label));
    } else wrap.append(t(label), slider(p));
    quick.append(wrap);
  }
  if (!quick.children.length) quick.textContent = params.length ? '' : t('panel.none');

  const tabOf = (p) => p.tab ?? 'ground';
  const tabs = [...new Set(params.map(tabOf))];
  if (!tabs.includes(tab)) tab = tabs[0] ?? null;
  $('p-tabs').replaceChildren(...tabs.map((key) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: TABS[key] ? t(TABS[key]) : key });
    b.setAttribute('aria-selected', key === tab);
    b.onclick = () => { tab = key; buildControls(); };
    return b;
  }));
  const groups = new Map();
  for (const p of params.filter((x) => tabOf(x) === tab)) {
    const g = p.group ?? t('panel.general');
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(p);
  }
  $('p-body').replaceChildren(...[...groups].flatMap(([name, list]) => {
    const title = Object.assign(document.createElement('h3'), { textContent: fr(name) });
    const out = [title, ...list.filter((p) => !p.advanced).map(control)];
    const advanced = list.filter((p) => p.advanced);
    if (advanced.length) {
      const d = document.createElement('details');
      d.append(Object.assign(document.createElement('summary'), { textContent: t('panel.advanced', advanced.length) }), ...advanced.map(control));
      out.push(d);
    }
    return out;
  }));
  $('p-title').textContent = t(STAGES.find(([n]) => n === current)?.[1] ?? 'panel.controls');
}
$('p-reset').onclick = () => pickStage(current);

$('stages').replaceChildren(...STAGES.map(([name, label]) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<img src="assets/img/thumbs/${name}.jpg" alt="">${t(label)}` });
  b.dataset.name = name;
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-checked', name === current);
  b.onclick = () => pickStage(name);
  return b;
}));

// La 3D ne démarre que la scène à l'écran : son chargement bloque la page, et une page rechargée plus bas
// (`#parts`) resterait noire en remontant. Après `load`, la position de défilement est rétablie.
addEventListener('load', () => setTimeout(() => new IntersectionObserver(([e], seen) => {
  if (e.intersectionRatio < 0.9) return;
  seen.disconnect();
  // l'image d'accueil est d'abord peinte
  requestAnimationFrame(() => requestAnimationFrame(() => import('../viewer/tessera-viewer.js')));
}, { threshold: 0.9 }).observe(stage), 100));
boot().then(buildControls).catch((e) => { hint.textContent = String(e.message ?? e); console.error(e); });

// Pour essayer sur un appareil : `?quality=balanced|eco` allège le rendu, `?stats` montre le moteur et la cadence.
const tried = new URLSearchParams(location.search);
if (tried.has('quality')) viewer.setAttribute('quality', tried.get('quality'));
if (tried.has('stats')) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:64px;top:6px;z-index:99;padding:4px 7px;border-radius:8px;background:rgba(0,0,0,.75);color:#fff;font:10px/1.4 ui-monospace,monospace;white-space:pre;pointer-events:none';
  document.body.append(box);
  customElements.whenDefined('tessera-viewer').then(() => viewer.whenReady()).then(() => {
    const v = viewer.viewer, render = v.render.bind(v), canvas = viewer.shadowRoot.querySelector('canvas');
    let drawn = 0;
    v.render = () => { drawn += 1; render(); };
    // les images de la page disent si c'est le rendu qui retient tout le reste
    let ticks = 0;
    const tick = () => { ticks += 1; requestAnimationFrame(tick); };
    tick();
    setInterval(() => {
      const limit = v.frame_rate();
      box.textContent = `${v.backend().startsWith('Gl') ? 'WebGL2' : 'WebGPU'} ${canvas.width}×${canvas.height}\n3D ${drawn} img/s · page ${ticks}/s\n`
        + `limite ${limit || 'aucune'} · écran ${innerWidth}×${innerHeight}\nmenu ${stage.classList.contains('phone') ? 'téléphone' : 'ordinateur'}`;
      drawn = ticks = 0;
    }, 1000);
  });
}
