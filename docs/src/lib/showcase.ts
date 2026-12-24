// Le moteur de la démonstration par chapitres, partagé par le composant Showcase et la page plein cadre.
const SECONDS = { part: 14, model: 6, mpd: 9, add: 6, stage: 10, camera: 8, keys: 13, shot: 9 };
type Id = keyof typeof SECONDS;
const I = '1 0 0 0 1 0 0 0 1';
const DRAW = 8.5; // secondes pour dessiner le dessus
const TUBES_AT = [10.2, 10.9, 11.6]; // puis les tubes, une fois la caméra dessous

// La brique 2x4 écrite à la main, une ligne par étape : arêtes, faces, puis tubes et tenons.
type P = [number, number, number];
const ring = (x: number, z: number, y: number): P[] => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
const [top, foot, hole, ceil] = [ring(40, 20, 0), ring(40, 20, 24), ring(36, 16, 24), ring(36, 16, 4)];
const around = [0, 1, 2, 3].map((i) => [i, (i + 1) % 4]);
const edge = (a: P, b: P) => `2 24 ${a.join(' ')} ${b.join(' ')}`;
const quad = (...c: P[]) => `4 16 ${c.map((v) => v.join(' ')).join(' ')}`;
const loop = (r: P[]) => around.map(([i, j]) => edge(r[i], r[j]));
const posts = (a: P[], b: P[]) => a.map((v, i) => edge(v, b[i]));
const walls = (a: P[], b: P[]) => around.map(([i, j]) => quad(a[i], a[j], b[j], b[i]));
const EDGES = [...loop(top), ...posts(top, foot), ...loop(foot), ...loop(hole), ...posts(hole, ceil), ...loop(ceil)];
const INNER = [quad(...ceil), ...walls(hole, ceil)];
const OUTER = [...walls(foot, hole), quad(...top), ...walls(top, foot)]; // le bord du dessous, puis le dessus et les côtés
const FACES = [...INNER, ...OUTER];
const STUDS = [10, -10].flatMap((z) => [30, 10, -10, -30].map((x) => `1 16 ${x} 0 ${z} ${I} stud.dat`));
const TUBES = [20, 0, -20].map((x) => `1 16 ${x} 4 0 1 0 0 0 -5 0 0 0 1 stud4.dat`);
const ABOVE = [...EDGES, ...FACES, ...STUDS];
const PART = [...ABOVE, ...TUBES];
const partText = (n: number) =>
  `0 FILE demo.ldr\n1 71 0 0 0 ${I} brique-${n}.dat\n0 FILE brique-${n}.dat\n0 BFC NOCERTIFY\n${PART.slice(0, n).join('\n')}\n`;

const BRICKS = [[4, 0, 0], [1, 40, -24], [14, 0, -48], [2, 20, -72]];
const brick = (i: number, lift = 0) => `1 ${BRICKS[i][0]} ${BRICKS[i][1]} ${BRICKS[i][2] - lift} 0 ${I} 3001.dat`;
const modelText = (n: number, lift = 0) => BRICKS.slice(0, n).map((_, i) => brick(i, i === n - 1 ? lift : 0)).join('\n') + '\n';

const PILE = [[4, 0], [14, -24], [2, -48]];
const pileBrick = (i: number, lift = 0) => `1 ${PILE[i][0]} 0 ${PILE[i][1] - lift} 0 ${I} 3001.dat`;
const pileAt = (x: number, lift: number, turned: boolean, name: string) =>
  `1 16 ${x} ${-lift} 0 ${turned ? '0 0 1 0 1 0 -1 0 0' : I} ${name}`;
const PILE_AT = [0, 1.2, 2.4, 3.9, 5.7]; // trois briques, puis les deux copies
// n de 1 à 5 ; les lignes du fichier, sous le nom donné au sous-modèle
const mpdRows = (n: number, lift: number, name: string) => {
  const bricks = PILE.slice(0, n).map((_, i) => pileBrick(i, i === n - 1 ? lift : 0));
  if (n <= 3) return [`0 FILE ${name}`, ...bricks];
  const calls = [pileAt(-60, n === 4 ? lift : 0, false, name), ...(n === 5 ? [pileAt(60, lift, true, name)] : [])];
  return ['0 FILE piles.mpd', ...calls, `0 FILE ${name}`, ...bricks];
};
const mpdText = (n: number, lift = 0) => mpdRows(n, lift, `pile-${n}.ldr`).join('\n') + '\n';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, k: number) => a + (b - a) * smooth(clamp(k));

// la composition (d = distance, en multiple du cadrage ; angles en degrés)
type Pose = { yaw: number; pitch: number; d: number; fov: number };
const WIDE: Pose = { yaw: 30, pitch: 17, d: 3.1, fov: 48 }; // le plan large, d'où l'on voit tout
// le désert, puis son relief retouché : les vues et le décor retenu viennent de tools/scene-shots.mjs
const RELIEF_NOTE = [['désert', 'desert'], ['hauteur 26 r', 'height 26 r'], ['forme : massif en anneau', 'shape: ring range'], ['forme : massif en C, rugosité 3,2', 'shape: C range, roughness 3.2']];
// la caméra réglée en quatre gestes
const SHOT: Pose[] = [
  { yaw: -38, pitch: 30, d: 1.3, fov: 45 }, { yaw: -38, pitch: 10, d: 1.3, fov: 45 },
  { yaw: -38, pitch: 10, d: 1.7, fov: 28 }, { yaw: -38, pitch: 10, d: 1.45, fov: 30 },
];
const KEYS: Pose[] = [SHOT[3], { yaw: 35, pitch: 26, d: 1.7, fov: 30 }, { yaw: 125, pitch: 9, d: 1.3, fov: 30 }, { yaw: 215, pitch: 34, d: 1.8, fov: 30 }];
const between = (a: Pose, b: Pose, k: number): Pose =>
  ({ yaw: mix(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch, k), d: mix(a.d, b.d, k), fov: mix(a.fov, b.fov, k) });
// la trajectoire : une courbe fermée qui passe par les points (v de 0 à 4)
const key = (i: number): Pose => ({ ...KEYS[((i % 4) + 4) % 4], yaw: KEYS[((i % 4) + 4) % 4].yaw + 360 * Math.floor(i / 4) });
const along = (v: number): Pose => {
  const i = Math.floor(v), k = v - i;
  const at = (f: keyof Pose) => {
    const [a, b, c, d] = [key(i - 1)[f], key(i)[f], key(i + 1)[f], key(i + 2)[f]];
    return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);
  };
  return { yaw: at('yaw'), pitch: at('pitch'), d: at('d'), fov: at('fov') };
};

// les gizmos : le viewer ne les dessine pas, on les projette par-dessus la vue
type V = [number, number, number];
const RAD = Math.PI / 180;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const basis = (home: any, s: Pose) => {
  const back: V = [Math.sin(s.yaw * RAD) * Math.cos(s.pitch * RAD), Math.sin(s.pitch * RAD), Math.cos(s.yaw * RAD) * Math.cos(s.pitch * RAD)];
  const eye = add(home.target, back, home.distance * s.d);
  const f: V = [-back[0], -back[1], -back[2]], r = unit(cross(f, [0, 1, 0]));
  return { eye, f, r, u: cross(r, f) };
};
function drawGizmos(svg: SVGSVGElement, home: any, view: Pose, cams: { pose: Pose; label: string; on?: boolean }[], path: Pose[]) {
  const W = svg.clientWidth, H = svg.clientHeight, v = basis(home, view), th = Math.tan((view.fov * RAD) / 2);
  const project = (q: V) => {
    const d = add(q, v.eye, -1), z = dot(d, v.f);
    return z > 1 ? [(W / 2) * (1 + dot(d, v.r) / (z * th * (W / H))), (H / 2) * (1 - dot(d, v.u) / (z * th))] : null;
  };
  const line = (points: V[], cls: string) => {
    const p = points.map(project);
    return p.every(Boolean) ? `<polyline class="${cls}" points="${p.map((c) => c!.map((n) => n.toFixed(1)).join()).join(' ')}"/>` : '';
  };
  let out = path.length ? line(path.map((s) => basis(home, s).eye), 'path') : '';
  for (const { pose, label, on } of cams) {
    const c = basis(home, pose), len = home.distance * 0.3, h = len * Math.tan((pose.fov * RAD) / 2), w = h * (W / H);
    const mid = add(c.eye, c.f, len);
    const [tl, tr, br, bl] = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([x, y]) => add(add(mid, c.r, x * w), c.u, y * h));
    const cls = on ? 'cam on' : 'cam';
    out += line([tl, tr, br, bl, tl], cls) + [tl, tr, br, bl].map((k) => line([c.eye, k], cls)).join('')
      + line([add(tl, c.u, h * 0.2), add(mid, c.u, h * 1.7), add(tr, c.u, h * 0.2)], cls);
    const at = project(c.eye);
    if (at) out += `<circle class="${cls}" cx="${at[0]}" cy="${at[1]}" r="9"/><text x="${at[0]}" y="${at[1]}">${label}</text>`;
  }
  svg.innerHTML = out;
}

// Les étapes de chaque chapitre : « from » dit à partir de quand elle est en cours, « at » l'instant montré quand on la choisit.
const STEPS: Record<Id, { from: number; at: number }[]> = {
  part: [
    ...ABOVE.map((_, i) => ({ from: (i * DRAW) / ABOVE.length, at: ((i + 0.9) * DRAW) / ABOVE.length })),
    { from: DRAW, at: 9.8 }, // la caméra passe dessous
    ...TUBES_AT.map((s) => ({ from: s, at: s + 0.4 })),
  ],
  model: [0, 1, 2, 3].map((i) => ({ from: i * 1.4, at: i * 1.4 + 1.2 })),
  mpd: PILE_AT.map((s) => ({ from: s, at: s + 1 })),
  add: [{ from: 0, at: 1 }, { from: 2, at: 4 }],
  stage: [0, 1, 2, 3].map((i) => ({ from: i * 2.5, at: i * 2.5 + 1.8 })),
  camera: [0, 1, 2, 3].map((i) => ({ from: i * 2, at: i * 2 + 1.7 })),
  keys: [...[0, 1, 2, 3].map((i) => ({ from: i * 1.5, at: i * 1.5 + 1.3 })), { from: 6, at: 9.5 }],
  shot: [0, 1, 2, 3].map((i) => ({ from: i * 2.25, at: i * 2.25 + 0.2 })),
};

/** viewer / screen : à fournir quand l'écran n'est pas dans le bloc ; scene : forcer le mode décor ; keys, clickNext : couper les flèches et le clic sur l'écran. */
export type Options = { viewer?: any; screen?: HTMLElement; scene?: boolean; keys?: boolean; clickNext?: boolean; autoplay?: boolean; hold?: boolean };
export type Remote = { restart: () => void; rewind: () => void; pause: () => void; go: (d: number) => void };

export async function start(box: HTMLElement, opts: Options = {}): Promise<Remote> {
  const screenBox = (opts.screen ?? box) as HTMLElement;
  const viewer = opts.viewer ?? (box.querySelector('tessera-viewer') as any);
  const drop = screenBox.querySelector('.drop') as HTMLElement;
  const list = box.querySelector('.lines') as HTMLElement;
  const banner = box.querySelectorAll<HTMLElement>('.banner > *');
  const play = box.querySelector('.play') as HTMLButtonElement;
  const chapters = [...box.querySelectorAll<HTMLButtonElement>('.chapter')];
  const count = box.querySelector('.count')!;
  const en = document.documentElement.lang === 'en';
  const ids = box.dataset.chapters!.split(',') as Id[];
  const LENGTHS = ids.map((id) => SECONDS[id]);
  const STARTS = LENGTHS.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
  const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
  const steps = ids.flatMap((id, c) => STEPS[id].map((s) => ({ c, from: STARTS[c] + s.from, at: STARTS[c] + s.at })));
  const stepAt = (t: number) => steps.filter((s) => s.from <= t + 1e-6).length - 1;
  await viewer.whenReady();
  const raw = viewer.viewer;
  let loaded = '';
  const load = (text: string) => {
    if (text === loaded) return;
    loaded = text;
    raw.load_model(text);
  };
  const framing = async (text: string) => { load(text); await viewer.reframe(); return viewer.getCamera(); };
  const scene = opts.scene ?? ids.includes('add');
  // les cadrages de référence, pris une fois
  const home = scene ? (await viewer.reframe(), await viewer.getCamera()) : null;
  const part = scene ? null : await framing(partText(PART.length));
  const model = scene ? null : await framing(modelText(4));
  const piles = scene ? null : await framing(mpdText(5));
  const gizmos = screenBox.querySelector('.gizmos') as SVGSVGElement;
  const still = screenBox.querySelector('.still') as HTMLImageElement;
  // Changer de décor ou de relief bloque la page : le viewer garde le décor retenu, les autres états sont des images.
  if (scene) {
    raw.load_stage('desert', await (await fetch('/docs/scene/desert.json')).text());
    await viewer.setCamera({ ...home, distance: home.distance * WIDE.d, yaw: WIDE.yaw, pitch: WIDE.pitch, fov: WIDE.fov });
    for (const n of ['add', 'relief-0', 'relief-1', 'relief-2', 'relief-3']) new Image().src = `/docs/scene/${n}.jpg`;
  }
  const picture = (name: string) => {
    const src = name && `/docs/scene/${name}.jpg`;
    if (src && still.getAttribute('src') !== src) still.src = src;
    still.hidden = !name;
  };
  const look = (s: Pose) => viewer.setCamera({ ...home, distance: home.distance * s.d, yaw: s.yaw, pitch: s.pitch, fov: s.fov });
  // ce que le .tsra contient à cet instant : un fichier de plus à chaque chapitre
  const archive = (c: number, u: number) => {
    const id = ids[c];
    const rows = ['manifest.json'];
    if (id !== 'add' || u >= 2) rows.push('model/defender.mpd');
    if (id !== 'add') {
      const n = id === 'stage' ? Math.min(3, Math.floor(u / 2.5)) : 3;
      rows.push(`stage.json       ${en ? 'setting' : 'décor'} : ${RELIEF_NOTE[0][en ? 1 : 0]}${n ? ', ' + RELIEF_NOTE[n][en ? 1 : 0] : ''}`);
    }
    if (id === 'camera' || id === 'keys' || id === 'shot') {
      const s = id === 'camera' ? SHOT[Math.min(3, Math.floor(u / 2))] : SHOT[3];
      rows.push(`cameras.json     ${en ? 'camera' : 'caméra'} 1 : yaw ${s.yaw}°, pitch ${s.pitch}°, fov ${s.fov}°`);
    }
    if (id === 'keys' || id === 'shot') {
      KEYS.slice(0, id === 'shot' ? 4 : Math.min(4, 1 + Math.floor(u / 1.5))).forEach((k, i) =>
        rows.push(`animation.json   point ${i + 1} : yaw ${k.yaw}°, pitch ${k.pitch}°`));
      if (id === 'shot' || u >= 6) rows.push(`animation.json   ${en ? 'interpolation: smooth, 7 s' : 'interpolation : douce, 7 s'}`);
    }
    return rows;
  };

  const tracks = [...box.querySelectorAll<HTMLElement>('.part')];
  const dots = steps.map((s, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.title = d.ariaLabel = `${en ? 'Step' : 'Étape'} ${i + 1}`;
    d.className = 'dot';
    tracks[s.c].querySelector('.dots')!.append(d);
    return d;
  });
  // la largeur d'un chapitre suit son nombre d'étapes
  tracks.forEach((el, c) => (el.style.flexGrow = String(steps.filter((s) => s.c === c).length)));

  const format = ids.includes('mpd'); // la page du format parle de fichiers, l'autre de métiers
  const TITLES: Record<Id, string[]> = {
    part: format ? [en ? 'Part' : 'Pièce', en ? 'A shape: edges, faces, studs' : 'Une forme : arêtes, faces, tenons', '.dat']
      : [en ? 'Drawer' : 'Dessinateur', en ? 'Draw a part' : 'Dessiner une pièce', '.dat'],
    model: format ? [en ? 'Model' : 'Modèle', en ? 'Placed parts, step by step' : 'Des pièces posées, étape par étape', '.ldr']
      : [en ? 'Builder' : 'Constructeur', en ? 'Build a model' : 'Monter un modèle', '.ldr'],
    mpd: [en ? 'Assembly' : 'Assemblage', en ? 'One sub-model, placed twice' : 'Un sous-modèle, posé deux fois', '.mpd'],
    add: [en ? 'Model' : 'Modèle', en ? 'Add a model' : 'Ajouter un modèle', 'model/'],
    stage: [en ? 'Setting' : 'Décor', en ? 'Set the scene' : 'Installer le décor', 'stage.json'],
    camera: [en ? 'Camera' : 'Caméra', en ? 'Set up the shot' : 'Régler la caméra', 'cameras.json'],
    keys: ['Interpolation', en ? 'Add camera points' : 'Poser les points de la caméra', 'animation.json'],
    shot: [en ? 'Shot' : 'Rendu', en ? 'Play it through the camera' : 'L’animation vue par la caméra', 'MP4'],
  };
  // le contenu du fichier à cet instant : tout ce qui a déjà été écrit
  const partFile = (n: number) => {
    const groups: [number, string][] = [
      [0, en ? 'edges' : 'arêtes'], [EDGES.length, en ? 'inner faces' : 'faces internes'], [EDGES.length + INNER.length, en ? 'outer faces' : 'faces externes'],
      [EDGES.length + FACES.length, en ? 'studs' : 'tenons'], [ABOVE.length, en ? 'tubes, underneath' : 'tubes, dessous'],
    ];
    const rows = ['0 BFC NOCERTIFY'];
    PART.slice(0, n).forEach((row, i) => {
      const g = groups.find(([at]) => at === i);
      if (g) rows.push(`0 // ${g[1]}`);
      rows.push(row);
    });
    return rows;
  };
  const modelFile = (n: number) => BRICKS.slice(0, n).flatMap((_, i) => [brick(i), '0 STEP']);
  let written = '';
  const write = (c: number, rows: string[], fresh = rows.length - 1) => {
    const text = rows.join('\n');
    if (`${c}\n${text}` === written) return;
    written = `${c}\n${text}`;
    list.replaceChildren(...rows.map((row) => {
      const el = document.createElement('span');
      el.textContent = row;
      if (row.startsWith('0 ')) el.className = 'note';
      return el;
    }));
    const added = list.children[fresh] as HTMLElement | undefined;
    added?.classList.add('last');
    // suivre la ligne ajoutée, sans faire défiler la page
    list.scrollTop = added ? added.offsetTop - list.offsetTop - list.clientHeight + 2 * added.offsetHeight : 0;
  };

  async function show(t: number) {
    const c = STARTS.filter((s) => s <= t).length - 1;
    const u = t - STARTS[c];
    chapters.forEach((b, i) => {
      b.classList.toggle('on', i === c);
    });
    const now = stepAt(t);
    dots.forEach((d, i) => { d.classList.toggle('done', i < now); d.classList.toggle('now', i === now); });
    count.textContent = `${stepAt(t) + 1} / ${steps.length}`;
    const id = ids[c];
    TITLES[id].forEach((s, i) => (banner[i].textContent = s));
    drop.hidden = !(id === 'add' && u < 2);
    if (id !== 'camera' && id !== 'keys') gizmos.innerHTML = '';
    picture(id === 'add' ? 'add' : id === 'stage' ? `relief-${Math.min(3, Math.floor(u / 2.5))}` : '');
    if (id === 'part') {
      const n = u < DRAW ? 1 + Math.floor((u / DRAW) * ABOVE.length) : ABOVE.length + TUBES_AT.filter((s) => s <= u).length;
      load(partText(n));
      write(c, partFile(n));
      // la pièce finie, la caméra remonte ; en lecture unique elle s'élève et recule un peu plus, pour garder la pièce entière en dernière image
      const up = opts.hold ? 40 : 30, rise = clamp((u - 12.8) / 1.2);
      const pitch = u < DRAW ? 30 : u < 9.8 ? mix(30, -45, (u - DRAW) / 1.3) : u < 12.8 ? -45 : mix(-45, up, (u - 12.8) / 1.2);
      await viewer.setCamera({ ...part, distance: part.distance * (opts.hold ? mix(1.55, 2.7, rise) : 1.55), yaw: 35 + Math.min(u, DRAW) * 14 + Math.max(0, u - DRAW) * 5, pitch });
    } else if (id === 'mpd') {
      const n = PILE_AT.filter((s) => s <= u).length;
      const k = clamp((u - PILE_AT[n - 1]) / 0.9);
      const lift = Math.round(140 * (1 - k * k));
      load(mpdText(n, lift));
      write(c, mpdRows(n, 0, 'pile.ldr'), n <= 3 ? n : n - 3);
      await viewer.setCamera({ ...piles, distance: piles.distance * 1.15, yaw: 30 + Math.max(0, u - 6.6) * 20, pitch: 24 });
    } else if (id === 'model') {
      const n = 1 + Math.min(3, Math.floor(u / 1.4));
      const k = clamp((u - (n - 1) * 1.4) / 0.9);
      load(modelText(n, Math.round(140 * (1 - k * k))));
      write(c, modelFile(n));
      await viewer.setCamera({ ...model, distance: model.distance * 1.15, yaw: 35, pitch: 24 });
    } else if (id === 'add') {
      write(c, archive(c, u));
    } else if (id === 'stage') {
      write(c, archive(c, u));
    } else if (id === 'camera') {
      const n = Math.min(3, Math.floor(u / 2));
      write(c, archive(c, u));
      await look(WIDE);
      drawGizmos(gizmos, home, WIDE, [{ pose: between(SHOT[Math.max(0, n - 1)], SHOT[n], (u - n * 2) / 1.4), label: '1', on: true }], []);
    } else if (id === 'keys') {
      write(c, archive(c, u));
      await look(WIDE);
      const n = Math.min(3, Math.floor(u / 1.5));
      const cams = KEYS.slice(0, n + 1).map((pose, i) => ({ pose, label: String(i + 1), on: u < 6 && i === n }));
      let path: Pose[] = [];
      if (u >= 6) {
        // la courbe apparaît, et la caméra la parcourt
        path = Array.from({ length: 81 }, (_, i) => along(i / 20));
        cams.push({ pose: along(((u - 6) / 7) * 4), label: '▶', on: true });
      }
      drawGizmos(gizmos, home, WIDE, cams, path);
    } else if (id === 'shot') {
      write(c, archive(c, u));
      await look(along((u / 9) * 4));
    }
  }

  // ?demo=12 : ouvrir à la douzième seconde, en pause
  const asked = new URLSearchParams(location.search).get('demo');
  let t = asked ? clamp(+asked / TOTAL) * (TOTAL - 0.01) : 0;
  let running = opts.autoplay !== false && !asked && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, last = performance.now(), dirty = true;
  // la boucle s'arrête hors écran et en pause ; tout geste la relance
  let pending = false;
  const wake = () => {
    if (pending || !visible || !(running || dirty)) return;
    pending = true; last = performance.now(); requestAnimationFrame(tick);
  };
  // la composition se joue une fois, puis propose de la relire ; les démos des fichiers LDraw bouclent
  const END = TOTAL - 0.01;
  const once = scene || !!opts.hold; // se joue une fois et reste sur la dernière image ; sinon la démo boucle
  const replay = box.querySelector('.replay') as HTMLButtonElement;
  const set = (on: boolean) => {
    if (on && once && t >= END) t = 0;
    running = on; play.textContent = on ? '❚❚' : '▶';
    replay.hidden = true;
    wake();
  };
  replay.onclick = (e) => { e.stopPropagation(); t = 0; dirty = true; set(true); };
  set(running);
  play.onclick = () => set(!running);
  chapters.forEach((b, i) => (b.onclick = () => { t = STARTS[i]; dirty = true; set(true); }));
  const go = (d: number) => {
    replay.hidden = true;
    const i = (stepAt(t) + d + steps.length) % steps.length;
    t = steps[i].at; dirty = true; set(false);
  };
  dots.forEach((d, i) => (d.onclick = () => { replay.hidden = true; t = steps[i].at; dirty = true; set(false); }));
  (box.querySelector('.prev') as HTMLElement).onclick = () => go(-1);
  (box.querySelector('.next') as HTMLElement).onclick = () => go(1);
  if (opts.clickNext !== false) (box.querySelector('.screen') as HTMLElement).onclick = () => go(1);
  if (opts.keys !== false) document.addEventListener('keydown', (e) => {
    const typing = (e.target as HTMLElement).closest('input, select, textarea, [contenteditable]');
    if (!visible || typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  });
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; wake(); }).observe(box);
  async function tick(now: number) {
    const dt = Math.max(0, Math.min(now - last, 100)) / 1000;
    last = now;
    if (visible && (running || dirty)) {
      const over = running && once && t + dt >= END;
      if (over) t = END;
      else if (running) t = (t + dt) % TOTAL;
      dirty = false;
      await show(t);
      if (over) { set(false); replay.hidden = false; }
    }
    pending = false;
    if (visible && (running || dirty)) { pending = true; requestAnimationFrame(tick); }
  }
  wake();
  // la télécommande : rejouer le chapitre depuis le début (le viewer a pu servir ailleurs), s'arrêter, changer d'étape
  // rewind : revenir au début, à l'arrêt ; restart : et jouer
  const rewind = () => { loaded = ''; written = ''; t = 0; dirty = true; set(false); };
  return { rewind, restart() { rewind(); set(true); }, pause() { set(false); }, go };
}

