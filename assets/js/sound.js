/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// Sons du POC. Un navigateur ne joue rien avant un geste de l'utilisateur : le son démarre au clic
// sur « Explorer » (la pastille à côté entre en silence).
// Variantes à l'essai : ?immersion=a|b  ?ambiance=a|b

const q = new URLSearchParams(location.search);
const FILES = {
  immersion: `assets/audio/enter-${q.get('immersion') ?? 'a'}.m4a`,
  ambiance: `assets/audio/ambiance-${q.get('ambiance') ?? 'a'}.m4a`,
};
const LEVEL = { immersion: 0.8, ambiance: 0.28 };

let ctx = null, buffers = {}, bed = null, bedTimer = 0, on = true;

const dockButton = document.getElementById('b-sound');
const inside = () => document.getElementById('stage').classList.contains('inside');

function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    for (const [name, url] of Object.entries(FILES)) {
      buffers[name] = fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b));
    }
  }
  return ctx.resume();
}

async function play(name, { fadeIn = 0, level = LEVEL[name] } = {}) {
  if (!ctx || !on) return null;
  const buffer = await buffers[name];
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(fadeIn ? 0 : level, ctx.currentTime);
  if (fadeIn) gain.gain.linearRampToValueAtTime(level, ctx.currentTime + fadeIn);
  source.connect(gain).connect(ctx.destination);
  source.start();
  return { source, gain, duration: buffer.duration };
}

/** L'ambiance en boucle, chaque reprise se fondant dans la précédente. */
async function startBed(fadeIn = 3) {
  stopBed(0.1);
  const token = {};
  bed = token;
  const next = async (fade) => {
    const voice = await play('ambiance', { fadeIn: fade });
    if (!voice) return;
    if (bed !== token) return voice.source.stop();
    token.voice = voice;
    const cross = 4, end = ctx.currentTime + voice.duration;
    voice.gain.gain.setValueAtTime(LEVEL.ambiance, end - cross);
    voice.gain.gain.linearRampToValueAtTime(0, end);
    bedTimer = setTimeout(() => next(cross), (voice.duration - cross) * 1000);
  };
  await next(fadeIn);
}

function stopBed(seconds = 1.5) {
  clearTimeout(bedTimer);
  const voice = bed?.voice;
  bed = null;
  if (!voice) return;
  const g = voice.gain.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setValueAtTime(g.value, ctx.currentTime);
  g.linearRampToValueAtTime(0, ctx.currentTime + seconds);
  voice.source.stop(ctx.currentTime + seconds);
}

function set(value) {
  on = value;
  dockButton.setAttribute('aria-pressed', on);
  if (!on) return stopBed(0.3);
  unlock();
}

dockButton.onclick = () => {
  set(!on);
  if (on && inside()) startBed(1);
};

export const sound = {
  /** Au clic qui fait entrer : avec ou sans le son. */
  choose(value) { set(value); },
  immerse() { play('immersion'); startBed(3); },
  leave() { stopBed(1.8); },
};
