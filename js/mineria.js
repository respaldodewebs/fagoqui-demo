import { FQ, reduced, isTouch, gsap, ScrollTrigger, lazyVideos, tilt, heroIntro } from './lib.js';
heroIntro(); lazyVideos();
document.querySelectorAll('.tilt').forEach((c) => tilt(c, 7));

/* haces de luz naranja + polvo flotando (canvas) */
const cv = document.getElementById('beams'), ctx = cv.getContext('2d');
let W = 0, H = 0, dust = [], vis = true, t0 = performance.now();
const mobile = innerWidth < 900, ND = mobile ? 50 : 110;
function size() { const r = cv.parentElement.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio, 1.5); W = cv.width = r.width * dpr; H = cv.height = r.height * dpr; }
size(); addEventListener('resize', size);
for (let i = 0; i < ND; i++) dust.push({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, s: Math.random() * 6 });
new IntersectionObserver((e) => { vis = e[0].isIntersecting; }, { threshold: 0 }).observe(cv);
const beams = [{ x: .12, a: 0, sp: .35, ph: 0, w: .20, c: '255,120,20' }, { x: .55, a: 0, sp: .27, ph: 2, w: .16, c: '255,170,60' }, { x: .88, a: 0, sp: .42, ph: 4, w: .22, c: '255,100,10' }];
function frame(now) {
  requestAnimationFrame(frame); if (!vis) return; const t = (now - t0) / 1000;
  ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
  beams.forEach((b) => {
    const ang = Math.sin(t * b.sp + b.ph) * .55 + (b.x < .5 ? .15 : -.15), ox = b.x * W, L = H * 1.5;
    for (let k = 0; k < 2; k++) {
      const wid = b.w * (k ? .55 : 1) * W, g = ctx.createLinearGradient(ox, -20, ox + Math.sin(ang) * L, Math.cos(ang) * L);
      g.addColorStop(0, `rgba(${b.c},${k ? .34 : .20})`); g.addColorStop(1, `rgba(${b.c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox - 8, -20); ctx.lineTo(ox + 8, -20);
      ctx.lineTo(ox + Math.sin(ang) * L + wid, Math.cos(ang) * L); ctx.lineTo(ox + Math.sin(ang) * L - wid, Math.cos(ang) * L); ctx.fill();
    }
  });
  dust.forEach((d) => { d.y -= .00006 * d.z * 16; d.x += Math.sin(t * .4 + d.s) * .00012; if (d.y < -.02) { d.y = 1.02; d.x = Math.random(); }
    const a = (.25 + .4 * Math.abs(Math.sin(t * .8 + d.s))) * d.z * .8; ctx.fillStyle = `rgba(255,200,140,${a})`; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.z * 1.7 * (W / 1400 + .6), 0, 7); ctx.fill(); });
}
if (!reduced) requestAnimationFrame(frame);

/* linterna: el cursor (o el dedo) ilumina el catálogo */
const dark = document.getElementById('dark'), cat = dark?.parentElement;
if (dark) {
  const set = (x, y) => { dark.style.setProperty('--lx', x + 'px'); dark.style.setProperty('--ly', y + 'px'); };
  const r0 = cat.getBoundingClientRect(); set(r0.width * .5, 140); dark.style.setProperty('--lr', (mobile ? 170 : 240) + 'px');
  let manual = 0, lt = 0;
  const onMove = (e) => { const r = cat.getBoundingClientRect(); set(e.clientX - r.left + 12, e.clientY - r.top + 12); manual = performance.now(); };
  cat.addEventListener('pointermove', onMove); cat.addEventListener('pointerdown', onMove);
  cat.addEventListener('touchmove', (e) => onMove(e.touches[0]), { passive: true });
  // mientras nadie la mueve, la linterna patrulla sola
  if (!reduced) gsap.ticker.add(() => { if (performance.now() - manual < 2500) return; const r = cat.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; lt += .012; set(r.width * (.5 + .36 * Math.sin(lt)), innerHeight * .5 - r.top + 140 * Math.sin(lt * .63 + 1)); });
  else dark.style.display = 'none';
}

/* comparador antes / después */
const box = document.getElementById('ba'), range = document.getElementById('baRange');
if (box) {
  const setP = (v) => { v = Math.max(2, Math.min(98, v)); box.style.setProperty('--p', v + '%'); range.value = v; };
  let drag = false;
  box.addEventListener('pointerdown', (e) => { drag = true; box.setPointerCapture(e.pointerId); move(e); });
  box.addEventListener('pointermove', (e) => { if (drag) move(e); });
  box.addEventListener('pointerup', () => { drag = false; });
  const move = (e) => { const r = box.getBoundingClientRect(); setP((e.clientX - r.left) / r.width * 100); };
  range.addEventListener('input', () => setP(+range.value));
  range.style.pointerEvents = 'none';
  ScrollTrigger.create({ trigger: box, start: 'top 75%', once: true, onEnter: () => { const o = { v: 90 }; gsap.to(o, { v: 50, duration: 1.6, ease: 'power3.inOut', onUpdate: () => setP(o.v) }); } });
}
