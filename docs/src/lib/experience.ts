// Timeline d'une composition « expérience » : coupes, pistes de caméra, assemblage.
// Partagé par la page L'expérience (montage complet) et l'accueil (lecture seule).
export const GAP = 1.6;
/** Réglages de l'assemblage (model/assembly/*). mode : 0 par sous-modèles, 1 radial ; scatter : 0 éclaté, 1 ciel, 2 aléatoire ;
 *  order : 0 étapes, 1 de bas en haut, 2 de l'extérieur vers le centre. */
export type Assembly = { mode: number; scatter: number; order: number; distance: number; stagger: number; spin: number; duration: number; easing: string };
/** `ratio` : pour le mouvement « closer », la part de la distance de départ où l'on s'arrête (0,6 par défaut). */
export type Clip = { camera: string; move: string; transition: string; length: number; ratio?: number };

export const makeCameras = (tr: (fr: string, en: string) => string) =>
  [
    { id: 'trois-quarts', name: tr('Trois-quarts', 'Three-quarter'), position: [3.1, 1.2, 3.1], fov: 32 },
    { id: 'face', name: tr('Face', 'Front'), position: [0, 0.5, 4.4], fov: 32 },
    { id: 'profil', name: tr('Profil', 'Side'), position: [4.6, 0.6, 0], fov: 32 },
    { id: 'dessus', name: tr('Dessus', 'Top'), position: [0.6, 4.6, 1.4], fov: 35 },
  ].map((c) => ({ ...c, target: [0, 0, 0], space: 'model', dof: null, locked: false }));

const orbitOf = ([x, y, z]: number[]) => {
  const distance = Math.hypot(x, y, z);
  return { yaw: (Math.atan2(x, z) * 180) / Math.PI, pitch: (Math.asin(y / distance) * 180) / Math.PI, distance };
};
const round = (v: number) => Math.round(v * 100) / 100;

/** La timeline telle que le format la décrit : des coupes, des pistes de caméra, l'assemblage. */
export function timeline(clips: Clip[], build: boolean, cameras: ReturnType<typeof makeCameras>, assembly: Partial<Assembly> = {}) {
  const A: Assembly = { mode: 1, scatter: 0, order: 0, distance: GAP, stagger: 0.6, spin: 0, duration: Math.min(clips[0].length, 4), easing: 'out', ...assembly };
  const tracks: Record<string, { t: number; value: number; easing: string }[]> = {};
  const motion: Record<string, boolean> = {};
  const key = (path: string, t: number, value: number, easing = 'smooth') => (tracks[path] ??= []).push({ t: round(t), value: round(value), easing });
  const cuts: any[] = [];
  let start = 0;
  for (const [i, c] of clips.entries()) {
    const end = start + c.length - 0.02;
    cuts.push({ t: round(start), camera: c.camera, ...(c.transition && i ? { transition: { kind: c.transition, duration: 0.8 } } : {}) });
    const home = orbitOf(cameras.find((q) => q.id === c.camera)!.position);
    const object = `cameras/${c.camera}`;
    motion[object] = true;
    const to = { ...home, ...(c.move === 'orbit' ? { yaw: home.yaw + 60 } : c.move === 'closer' ? { distance: home.distance * (c.ratio ?? 0.6) } : c.move === 'rise' ? { pitch: Math.min(75, home.pitch + 30) } : {}) };
    for (const f of ['yaw', 'pitch', 'distance'] as const) {
      key(`${object}/orbit/${f}`, start, home[f], 'linear');
      key(`${object}/orbit/${f}`, end, to[f], c.move === 'orbit' ? 'linear' : 'smooth');
    }
    start += c.length;
  }
  const duration = round(start);
  if (build) { key('model/assembly/progress', 0, 0); key('model/assembly/progress', A.duration, 1, A.easing); }
  else key('model/assembly/progress', 0, 1);
  for (const [name, value] of Object.entries({ mode: A.mode, distance: A.distance, scatter: A.scatter, order: A.order, spin: A.spin, stagger: A.stagger })) key(`model/assembly/${name}`, 0, value);
  return { duration, fps: 30, tracks: Object.entries(tracks).map(([path, keys]) => ({ path, keys })), cuts, links: [], motion };
}

/** Le plan final de l'accueil : un travelling avant (« closer », ratio 0,6) en trois-quarts. Il arrive sur le cadrage choisi à la souris,
 *  mesuré comme un écart par rapport à la fin précédente (distance ×0,656, lacet −0,46°, cible décalée de [−0,05, −0,12, 0,06]) : arrivée à 2,98 du centre,
 *  lacet 31,86°, tangage 12,09°. Le départ est à 4,97, dans la même direction. */
export const overviewCamera = (tr: (fr: string, en: string) => string) =>
  ({ id: 'ensemble', name: tr('Vue d’ensemble', 'Overview'), position: [2.57, 1.04, 4.13], fov: 30, target: [-0.05, -0.12, 0.06], space: 'model', dof: null, locked: false });
