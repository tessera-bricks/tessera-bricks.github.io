/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// La page sous la scène : mouvements déclenchés par le défilement, variantes du désert, retour en haut.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
if (!reduced) root.classList.add('js');

// ------------------------------------------------------------------ entrées, jouées une fois

// chaque bloc entre en trois temps : bandeau, titre (+80 ms), texte (+160 ms)
for (const block of $$('.reveal')) {
  if (block.matches('figure')) {
    const r = block.getBoundingClientRect();
    block.dataset.from = r.left + r.width / 2 > innerWidth * 0.55 ? 'right' : r.left + r.width / 2 < innerWidth * 0.45 ? 'left' : 'below';
  }
  for (const tag of $$('.tag', block)) {
    const r = block.getBoundingClientRect();
    if (r.left + r.width / 2 > innerWidth * 0.55) tag.classList.add('right');
  }
}
// les vignettes et les variantes montent l'une après l'autre
for (const list of $$('.variants, .thumbs')) [...list.children].forEach((e, i) => e.style.setProperty('--i', i));

/** Les chiffres comptent de 0 à leur valeur, une seule fois. */
function count(el) {
  const text = el.textContent, end = Number(text.replace(/\D/g, ''));
  const t0 = performance.now();
  const step = (now) => {
    const k = clamp((now - t0) / 1100), v = Math.round(end * (1 - (1 - k) ** 3));
    el.textContent = k < 1 ? v.toLocaleString('fr-FR') : text;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const seen = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('seen');
    if (!reduced) $$('.figures b, .stats b', target).filter((b) => /^[\d\s]+$/.test(b.textContent)).forEach(count);
    seen.unobserve(target);
  }
}, { threshold: 0.15, rootMargin: '0px 0px -25% 0px' });
for (const e of $$('.reveal, .stats')) seen.observe(e);

// ------------------------------------------------------------------ parallaxe

const fan = document.querySelector('.fan');
const floats = $$('.page figure.window');
let pending = 0;

function move() {
  pending = 0;
  const h = innerHeight;
  // les fenêtres flottent un peu sur leur section
  for (const f of floats) {
    const r = f.getBoundingClientRect();
    if (r.bottom > -100 && r.top < h + 100) f.style.setProperty('--float', `${((r.top + r.height / 2 - h / 2) * 0.08).toFixed(1)}px`);
  }
  // l'éventail s'ouvre avec la molette, et se referme
  if (fan) fan.style.setProperty('--open', clamp((h * 0.6 - fan.getBoundingClientRect().top) / 360).toFixed(3));
  // en bas de page, plus rien ne peut monter jusqu'au seuil
  if (scrollY + h >= root.scrollHeight - 4) for (const e of $$('.reveal:not(.seen)')) e.classList.add('seen');
}
const ask = () => { pending ||= requestAnimationFrame(move); };
if (!reduced) {
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  move();
}

// ------------------------------------------------------------------ variantes et retour

const big = document.querySelector('.decors .big');
const variants = $$('.variants button');
for (const button of variants) {
  button.onclick = async () => {
    for (const other of variants) other.setAttribute('aria-pressed', other === button);
    // fondu : la nouvelle image est prête avant de remplacer l'ancienne
    const next = new Image();
    next.src = button.dataset.src;
    big.style.opacity = 0.25;
    await Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, reduced ? 0 : 200))]);
    big.src = next.src;
    big.style.opacity = '';
  };
}

const compare = document.querySelector('.compare');
compare.querySelector('input').oninput = (e) => compare.style.setProperty('--cut', `${e.target.value}%`);

// le lecteur de YouTube n'est chargé qu'au clic : la page ne contacte pas YouTube avant
for (const button of $$('button.video')) {
  button.onclick = () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.video}?autoplay=1&rel=0`;
    frame.title = 'YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.className = 'video';
    button.replaceWith(frame);
  };
}

document.getElementById('back-up').onclick = () => {
  scrollTo({ top: 0 });
  document.getElementById('enter').focus({ preventScroll: true });
};
