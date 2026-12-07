import { FQ, reduced, isTouch, gsap, ScrollTrigger, dragScroll, freezeIn, heroIntro } from './lib.js';
heroIntro();
const h1 = document.querySelector('.a-hero .t-title');
const startFreeze = () => freezeIn(h1, .1); if (FQ.isReady) startFreeze(); else document.addEventListener('fq:ready', startFreeze, { once: true });
if (document.getElementById('drag')) dragScroll(document.getElementById('drag'));

/* cristales de escarcha que crecen desde los bordes (canvas) */
const cv = document.getElementById('crystals'), ctx = cv.getContext('2d');
let W = 0, H = 0, tips = [], vis = true, spawnT = 0, fade = 0;
function size() { const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio, 1.5); W = cv.width = r.width * d; H = cv.height = r.height * d; ctx.clearRect(0, 0, W, H); tips = []; }
size(); addEventListener('resize', size);
new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { threshold: 0 }).observe(cv);
function spawn() {
  const side = (Math.random() * 4) | 0, u = Math.random(); let x, y, a;
  if (side === 0) { x = u * W; y = 0; a = Math.PI / 2; } else if (side === 1) { x = u * W; y = H; a = -Math.PI / 2; } else if (side === 2) { x = 0; y = u * H; a = 0; } else { x = W; y = u * H; a = Math.PI; }
  tips.push({ x, y, a: a + (Math.random() - .5) * .8, w: 2 + Math.random() * 1.6, life: 0, max: 60 + Math.random() * 90, g: 0 });
}
function tickC() {
  requestAnimationFrame(tickC); if (!vis || reduced) return;
  spawnT++; if (spawnT % 14 === 0 && tips.length < 260) spawn();
  ctx.globalCompositeOperation = 'lighter';
  const next = [];
  tips.forEach((t) => {
    const len = 3.2 + Math.random() * 2, na = t.a + (Math.random() - .5) * .35, nx = t.x + Math.cos(na) * len * (W / 1400 + .5), ny = t.y + Math.sin(na) * len * (W / 1400 + .5);
    ctx.strokeStyle = `rgba(${170 + t.g * 25},${210 + t.g * 15},255,${.5 - t.g * .08})`; ctx.lineWidth = Math.max(.5, t.w * (W / 1500 + .3)); ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(nx, ny); ctx.stroke();
    t.x = nx; t.y = ny; t.a = na; t.life++; t.w *= .985;
    if (t.g < 3 && Math.random() < .045) next.push({ x: t.x, y: t.y, a: t.a + (Math.random() < .5 ? 1 : -1) * (.7 + Math.random() * .5), w: t.w * .75, life: 0, max: t.max * .7, g: t.g + 1 });
    if (t.life < t.max && t.w > .3) next.push(t);
  });
  tips = next; fade++;
  if (fade % 900 === 0) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, W, H); }
}
requestAnimationFrame(tickC);

/* termómetro de scroll + escarcha en los bordes */
const hg = document.getElementById('thermoHg'), txt = document.getElementById('thermoTxt'), edge = document.getElementById('frostEdge');
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => {
  const p = s.progress, c = Math.round(15 - 35 * p); if (txt) txt.textContent = `${c < 0 ? '−' : ''}${Math.abs(c)} °C`;
  if (hg) hg.style.height = `${Math.max(4, 80 - 76 * p)}%`; if (edge) edge.style.setProperty('--f', (Math.pow(p, 1.3) * 1).toFixed(3));
} });

/* capas de la casaca (fijado) */
const stack = document.getElementById('stack'), steps = [...document.querySelectorAll('#steps li')];
if (stack) {
  const st = { v: 0 };
  ScrollTrigger.create({ trigger: '#capas', start: 'top top', end: '+=240%', pin: '.layers-pin', scrub: reduced ? false : .6, anticipatePin: 1,
    onUpdate: (s) => { const o = Math.min(1, s.progress * 1.5); stack.style.setProperty('--open', o.toFixed(3));
      const i = Math.min(3, Math.floor(s.progress * 4)); steps.forEach((el, k) => el.classList.toggle('is-on', k === i)); } });
}
