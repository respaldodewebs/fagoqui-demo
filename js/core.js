// FAGOQUI · núcleo común: scroll suave, preloader, menú, cursor, marquee, revelados, transiciones
const doc = document.documentElement;
doc.classList.add('js');
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, SplitText = window.SplitText;
gsap.registerPlugin(ScrollTrigger, SplitText);

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
export const isMobile = () => innerWidth < 900;
export const WA = '51956346483';
export const waLink = (m) => `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;

const readyList = [];
export const FQ = { gsap, ScrollTrigger, SplitText, reduced, isTouch, isMobile, waLink, lenis: null, vel: 0, dir: 1,
  ready(p) { readyList.push(p); } };
window.FQ = FQ;

/* ---------- scroll suave ---------- */
if (!reduced && window.Lenis) {
  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
  FQ.lenis = lenis;
  lenis.on('scroll', (e) => { ScrollTrigger.update(); FQ.vel = e.velocity; if (e.direction) FQ.dir = e.direction; });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- barra de progreso + nav ---------- */
const bar = document.querySelector('#progress i');
const nav = document.getElementById('nav');
let lastY = 0, menuOpen = false;
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  nav.classList.toggle('is-scrolled', y > 40);
  if (!menuOpen) nav.classList.toggle('is-hidden', y > lastY && y > 600 && !FQ.noHideNav);
  if (y < lastY - 2) nav.classList.remove('is-hidden');
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- menú ---------- */
const burger = document.getElementById('burger'), menu = document.getElementById('menu');
function setMenu(o) {
  menuOpen = o; menu.classList.toggle('is-open', o); menu.setAttribute('aria-hidden', String(!o));
  burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
  if (FQ.lenis) o ? FQ.lenis.stop() : FQ.lenis.start();
  nav.classList.remove('is-hidden');
  if (o) gsap.fromTo('.menu-list li', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, stagger: .06, ease: 'power4.out', delay: .25 });
}
burger?.addEventListener('click', () => setMenu(!menuOpen));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });
const mPhoto = document.getElementById('menuPhoto');
document.querySelectorAll('.menu-list a').forEach((a) => {
  const on = () => { if (!mPhoto) return; mPhoto.querySelectorAll('img').forEach((i) => { i.src = a.dataset.img; }); mPhoto.style.aspectRatio = `${a.dataset.iw}/${a.dataset.ih}`; mPhoto.classList.add('is-on'); };
  a.addEventListener('mouseenter', on); a.addEventListener('focus', on);
  a.addEventListener('mouseleave', () => mPhoto.classList.remove('is-on'));
});

/* ---------- cursor ---------- */
if (!isTouch && !reduced) {
  const cur = document.getElementById('cursor'); document.body.classList.add('has-cursor');
  const span = cur.querySelector('span'); let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  gsap.ticker.add(() => { cx += (tx - cx) * .22; cy += (ty - cy) * .22; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor],a,button,[data-magnetic]');
    cur.classList.toggle('is-label', !!(t && t.dataset.cursor && !t.matches('.nav-logo')));
    cur.classList.toggle('is-link', !!t && !(t.dataset.cursor));
    span.textContent = t?.dataset.cursor && !t.matches('.nav-logo') ? t.dataset.cursor : '';
  });
}

/* ---------- botones magnéticos ---------- */
if (!isTouch && !reduced) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const qx = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' }), qy = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .3); qy((e.clientY - r.top - r.height / 2) * .4); });
    el.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });
}

/* ---------- marquee ---------- */
const WORDS = ['IMPERMEABLE', 'TÉRMICA', 'BORDADO PERSONALIZADO', 'HECHO EN AREQUIPA', '¡ARRIBA PERÚ!'];
const marquees = [];
document.querySelectorAll('.marquee').forEach((m, i) => {
  const track = m.querySelector('.marquee-track');
  const group = () => WORDS.map((w) => `<span>${w}<i class="star"></i></span>`).join('');
  track.innerHTML = group() + group() + group() + group();
  marquees.push({ track, x: 0, dir: i % 2 ? 1 : -1 });
});
if (marquees.length) gsap.ticker.add((_, dt) => {
  const boost = 1 + Math.min(Math.abs(FQ.vel) * .35, 9);
  marquees.forEach((m) => {
    const w = m.track.scrollWidth / 4; if (!w) return;
    m.x += m.dir * (reduced ? 0 : (50 * boost * dt / 1000));
    if (m.x <= -w) m.x += w; if (m.x > 0) m.x -= w;
    m.track.style.transform = `translate3d(${m.x}px,0,0)`;
  });
});

/* ---------- revelados ---------- */
export function initReveals(scope = document) {
  scope.querySelectorAll('[data-split]').forEach((el) => {
    if (el._split) return;
    if (reduced) return;
    const mode = el.dataset.split || 'words';
    el._split = SplitText.create(el, { type: mode === 'chars' ? 'chars,words' : 'words', autoSplit: false });
    const t = mode === 'chars' ? el._split.chars : el._split.words;
    gsap.set(t, { yPercent: 70, opacity: 0 });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(t, { yPercent: 0, opacity: 1, duration: 1, ease: 'power4.out', stagger: mode === 'chars' ? .03 : .06 }) });
  });
  scope.querySelectorAll('[data-reveal]').forEach((el) => {
    if (reduced) return;
    const d = parseFloat(el.dataset.reveal) || 0;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: d }) });
  });
  scope.querySelectorAll('[data-count]').forEach((el) => {
    const end = parseInt(el.dataset.count, 10), pad = parseInt(el.dataset.pad || '0', 10), o = { v: 0 };
    const set = (v) => { el.textContent = String(Math.round(v)).padStart(pad, '0'); };
    if (reduced) return set(end);
    set(0);
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => set(o.v) }) });
  });
}
initReveals();

// FAGOQUI gigante del footer
const giant = document.querySelector('.ft-giant span');
if (giant && !reduced) {
  gsap.set(giant, { yPercent: 100 });
  ScrollTrigger.create({ trigger: '.ft-giant', start: 'top 98%', once: true, onEnter: () => gsap.to(giant, { yPercent: 0, duration: 1.4, ease: 'power4.out' }) });
}

/* ---------- enlaces con transición ---------- */
const supportsVT = 'onpageswap' in window || 'PageSwapEvent' in window;
const curtain = document.getElementById('curtain');
if (!supportsVT && !reduced) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname && u.hash) return;
    if (!/\.html$|\/$/.test(u.pathname)) return;
    e.preventDefault(); sessionStorage.setItem('fq-curtain', '1');
    gsap.to(curtain, { y: 0, yPercent: 0, duration: .7, ease: 'power4.inOut', onComplete: () => { location.href = a.href; } });
  });
}
if (sessionStorage.getItem('fq-curtain') && !supportsVT) {
  sessionStorage.removeItem('fq-curtain');
  gsap.set(curtain, { yPercent: 0, y: 0, transform: 'none' });
  gsap.to(curtain, { yPercent: -101, duration: .8, delay: .15, ease: 'power4.inOut' });
}
addEventListener('pageshow', (e) => { if (e.persisted) gsap.set(curtain, { yPercent: 101 }); });

/* ---------- preloader (solo primera visita) ---------- */
function runPreloader() {
  const pre = document.getElementById('pre');
  const fire = () => { FQ.isReady = true; document.dispatchEvent(new Event('fq:ready')); };
  const finish = () => { doc.classList.remove('is-preloading'); pre.style.display = 'none'; FQ.lenis?.start(); fire(); };
  if (!doc.classList.contains('is-preloading')) { setTimeout(() => Promise.race([Promise.all(readyList), new Promise((r) => setTimeout(r, 5000))]).then(fire, fire), 40); return; }
  try { sessionStorage.setItem('fq-pre', '1'); } catch (e) {}
  FQ.lenis?.stop();
  const svg = pre.querySelector('svg'), st = svg.querySelectorAll('.fq-stripe'), stars = svg.querySelectorAll('.fq-star'), ls = svg.querySelectorAll('.fq-l'), fill = pre.querySelector('.pre-bar i');
  gsap.set(svg.querySelectorAll('path'), { transformBox: 'fill-box' });
  gsap.set(st, { scaleY: 0, transformOrigin: '50% 100%' });
  gsap.set(stars, { y: -70, opacity: 0, rotation: -140, transformOrigin: '50% 50%' });
  gsap.set(ls, { y: 26, opacity: 0 });
  const tl = gsap.timeline();
  tl.to(st, { scaleY: 1, duration: .55, ease: 'power3.out', stagger: .22 })
    .to(stars, { y: 0, opacity: 1, rotation: 0, duration: .7, ease: 'bounce.out', stagger: .14 }, '-=.15')
    .to(ls, { y: 0, opacity: 1, duration: .45, ease: 'back.out(2)', stagger: .07 }, '-=.3');
  const minT = new Promise((r) => tl.eventCallback('onComplete', r));
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r)));
  const assets = new Promise((r) => setTimeout(() => Promise.all(readyList).then(r, r), 30));
  const timeout = new Promise((r) => setTimeout(r, 9000));
  gsap.to(fill, { scaleX: .85, duration: 2.4, ease: 'power2.out' });
  Promise.race([Promise.all([minT, loaded, assets]), timeout]).then(() => {
    gsap.to(fill, { scaleX: 1, duration: .25 });
    gsap.timeline({ delay: .3, onComplete: finish })
      .to(pre.querySelector('.pre-logo'), { scale: 1.08, duration: .5, ease: 'power2.in' })
      .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'power4.inOut' }, '-=.1');
  });
}
if (!reduced) runPreloader(); else { doc.classList.remove('is-preloading'); FQ.isReady = true; document.dispatchEvent(new Event('fq:ready')); }

/* ---------- visor de fotos (foto completa, sin recortes) ---------- */
let lb = null;
function closeLb() { if (!lb) return; lb.classList.remove('is-on'); setTimeout(() => { lb?.remove(); lb = null; }, 400); FQ.lenis?.start(); }
document.addEventListener('click', (e) => {
  if (lb) { closeLb(); return; }
  const fig = e.target.closest('.gi,[data-lb]'); if (!fig || e.target.closest('a')) return;
  const img = fig.querySelector('img'); if (!img) return;
  lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Foto ampliada');
  lb.innerHTML = `<img src="${img.currentSrc || img.src}" alt="${img.alt || ''}"><button aria-label="Cerrar">✕</button>`;
  document.body.appendChild(lb); requestAnimationFrame(() => lb.classList.add('is-on')); FQ.lenis?.stop();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });
