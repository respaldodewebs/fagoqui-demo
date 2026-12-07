// utilidades compartidas por las páginas internas
import { FQ, reduced, isTouch } from './core.js';
const { gsap, ScrollTrigger } = FQ;
export { FQ, reduced, isTouch, gsap, ScrollTrigger };

// vídeos que solo se reproducen cuando se ven (ahorra batería y datos)
export function lazyVideos(sel = '[data-lazyvid]') {
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { v.preload = 'auto'; if (!reduced) v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '200px' });
  document.querySelectorAll(sel).forEach((v) => io.observe(v));
}
// inclinación 3D al mover el mouse
export function tilt(el, max = 10) {
  if (isTouch || reduced) return;
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    gsap.to(el, { rotateY: x * max * 2, rotateX: -y * max * 2, transformPerspective: 900, duration: .5, ease: 'power3.out' }); el.style.setProperty('--mx', (x + .5) * 100 + '%'); el.style.setProperty('--my', (y + .5) * 100 + '%'); });
  el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: .8, ease: 'power3.out' }));
}
// carrusel arrastrable con inercia
export function dragScroll(el) {
  let down = false, sx = 0, sl = 0, v = 0, lx = 0, raf = 0, moved = 0;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; down = true; sx = e.clientX; sl = el.scrollLeft; lx = e.clientX; v = 0; moved = 0; cancelAnimationFrame(raf); el.classList.add('is-drag'); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!down) return; el.scrollLeft = sl - (e.clientX - sx); v = e.clientX - lx; lx = e.clientX; moved += Math.abs(v); });
  const up = () => { if (!down) return; down = false; el.classList.remove('is-drag'); const step = () => { el.scrollLeft -= v; v *= .94; if (Math.abs(v) > .4) raf = requestAnimationFrame(step); }; step(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
}
// título que "se congela": de borroso a nítido
export function freezeIn(el, delay = 0.2) {
  if (reduced) return; const s = FQ.SplitText.create(el, { type: 'chars' });
  gsap.fromTo(s.chars, { opacity: 0, filter: 'blur(16px)', yPercent: 30 }, { opacity: 1, filter: 'blur(0px)', yPercent: 0, duration: 1.4, stagger: .04, ease: 'power3.out', delay });
}
export function heroIntro(scope = document) {
  const go = () => { scope.querySelectorAll('.phero-tx > *').forEach((n, i) => gsap.fromTo(n, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1.1, delay: .15 + i * .1, ease: 'power3.out' })); };
  if (FQ.isReady) go(); else document.addEventListener('fq:ready', go, { once: true });
}
