/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// Moment de la journée et météo, appliqués par-dessus le décor choisi.
// Les ciels « Voilé, Couvert, Orage » reprennent les valeurs des ambiances du studio (sky.rs) ;
// la pluie et la neige sont dessinées par la page, le moteur n'en a pas.

export const TIMES = [['day', 'time.day'], ['sunset', 'time.sunset']];
export const WEATHERS = [['clear', 'weather.clear'], ['hazy', 'weather.hazy'], ['overcast', 'weather.overcast'], ['storm', 'weather.storm']];
export const COLORS = new Set(['zenith', 'horizon', 'sun_color', 'color']);

// soleil rasant mais du côté de la caméra, pour que le modèle reste lisible
const SUNSET = { azimuth: 78, elevation: 14, zenith: 0x4a64a8, horizon: 0xffab66, sunColor: 0xffb46a, light: 0xffb072, ambient: 0xc9b0d0 };
const SKIES = {
  hazy:     { coverage: 0.45, cloud: 0.9, haze: 0.35, glow: 0.8, zenith: 0x6f95c8, horizon: 0xd5dce3, sun: 0.8, ambient: 1.3, exposure: 1, warm: 0.6 },
  overcast: { coverage: 0.85, cloud: 1.0, haze: 0.45, glow: 0.2, zenith: 0x7e8a97, horizon: 0xb9c0c7, sun: 0.42, ambient: 2.3, exposure: 1.05, warm: 0.3 },
  storm:    { coverage: 1.0, cloud: 1.4, haze: 0.55, glow: 0.0, zenith: 0x3a4350, horizon: 0x6b7580, sun: 0.24, ambient: 1.9, exposure: 0.98, warm: 0.15 },
};

const mixColor = (a, b, t) => [16, 8, 0].reduce((out, s) => out | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);

/** Les valeurs d'ambiance d'un décor, ou null si son ciel ne s'y prête pas (studio, salle sombre…). */
export function ambienceFor(spec, time, weather) {
  const sky = spec?.sky?.clouds;
  if (!sky) return null;
  const sun = spec.lighting.find((l) => l.kind?.directional && l.cast_shadow) ?? spec.lighting.find((l) => l.kind?.directional);
  const ambient = spec.lighting.find((l) => l.kind?.hemisphere);
  const dusk = time === 'sunset', w = SKIES[weather];
  const out = {
    'sky/coverage': sky.coverage, 'sky/cloud_scale': sky.cloud_scale, 'sky/haze': sky.haze, 'sky/sun_glow': sky.sun_glow,
    'sky/sun_size': sky.sun_size, 'sky/zenith': sky.zenith, 'sky/horizon': sky.horizon, 'sky/sun_color': sky.sun_color,
    'stage/exposure': spec.exposure,
  };
  // le soleil : par les réglages du décor quand il les a (ses curseurs suivent), sinon directement
  const az = dusk ? SUNSET.azimuth : sky.sun_azimuth, el = dusk ? SUNSET.elevation : sky.sun_elevation;
  const has = (id) => spec.params?.some((p) => p.id === id);
  if (has('sun_az') && has('sun_el')) Object.assign(out, { 'params/sun_az': az, 'params/sun_el': el });
  else Object.assign(out, { 'sky/sun_azimuth': az, 'sky/sun_elevation': el }, sun && { [`lights/${sun.id}/azimuth`]: az, [`lights/${sun.id}/elevation`]: el });

  let power = sun?.intensity ?? 0, fill = ambient?.intensity ?? 0;
  let sunLight = sun?.color, fillLight = ambient?.color;
  if (dusk) {
    Object.assign(out, { 'sky/zenith': SUNSET.zenith, 'sky/horizon': SUNSET.horizon, 'sky/sun_color': SUNSET.sunColor,
      'sky/sun_glow': 1.7, 'sky/sun_size': 1.7, 'sky/haze': Math.max(sky.haze, 0.35), 'stage/exposure': spec.exposure * 1.15 });
    sunLight = SUNSET.light;
    fillLight = SUNSET.ambient;
    power *= 1.25;
    fill *= 1.6;
  }
  if (w) {
    const warm = dusk ? w.warm : 0;
    Object.assign(out, { 'sky/coverage': w.coverage, 'sky/cloud_scale': w.cloud, 'sky/haze': w.haze, 'sky/sun_glow': w.glow * (dusk ? 1.5 : 1),
      'sky/zenith': mixColor(w.zenith, out['sky/zenith'], warm), 'sky/horizon': mixColor(w.horizon, out['sky/horizon'], warm),
      'stage/exposure': out['stage/exposure'] * w.exposure });
    power *= w.sun;
    fill *= w.ambient;
    if (!dusk) { sunLight = mixColor(sunLight ?? 0xffffff, 0xc8d4e6, 1 - w.sun); }
  }
  if (sun) Object.assign(out, { [`lights/${sun.id}/intensity`]: power, [`lights/${sun.id}/color`]: sunLight });
  if (ambient) Object.assign(out, { [`lights/${ambient.id}/intensity`]: fill, [`lights/${ambient.id}/color`]: fillLight });
  return out;
}

export function blend(from, to, t) {
  const out = {};
  for (const [path, b] of Object.entries(to)) {
    const a = from[path] ?? b, key = path.split('/').pop();
    if (COLORS.has(key)) out[path] = mixColor(a, b, t);
    else if (key.endsWith('azimuth') || key === 'sun_az') out[path] = a + (((b - a + 540) % 360) - 180) * t; // par le plus court
    else out[path] = a + (b - a) * t;
  }
  return out;
}

// ------------------------------------------------------------------ pluie et neige (dessin 2D par-dessus la scène)

const canvas = document.getElementById('rain');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let drops = [], frame = 0, snow = false;

export function weatherFx(weather, stageName) {
  const on = weather === 'storm' && !reduced;
  snow = stageName.includes('arctic');
  canvas.classList.toggle('on', on);
  cancelAnimationFrame(frame);
  if (!on) { frame = setTimeout(() => canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height), 1200); return; }
  clearTimeout(frame);
  drops = Array.from({ length: snow ? 500 : 700 }, () => ({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.6 }));
  let last = performance.now();
  const draw = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = (canvas.width = canvas.clientWidth), h = (canvas.height = canvas.clientHeight);
    const g = canvas.getContext('2d');
    g.strokeStyle = g.fillStyle = '#cfdcec';
    for (const d of drops) {
      d.y += dt * d.z * (snow ? 0.09 : 1.5);
      d.x += dt * d.z * (snow ? 0.02 * Math.sin(now / 900 + d.z * 20) : 0.12);
      if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
      const x = (d.x % 1) * w, y = d.y * h;
      g.globalAlpha = (snow ? 0.8 : 0.32) * d.z;
      if (snow) { g.beginPath(); g.arc(x, y, 2.2 * d.z, 0, 7); g.fill(); }
      else { g.lineWidth = 1.3 * d.z; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3 * d.z, y - 26 * d.z); g.stroke(); }
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
}
