import { FQ, reduced, isTouch, gsap, heroIntro } from './lib.js';
import { waLink } from './core.js';

/* HABLEMOS: las letras se separan del cursor y vuelven */
const el = document.getElementById('hablemos');
if (el) {
  el.innerHTML = [...el.textContent].map((c) => `<span class="ch">${c}</span>`).join('');
  const chars = [...el.querySelectorAll('.ch')];
  if (!reduced) {
    const intro = () => gsap.from(chars, { yPercent: 120, opacity: 0, rotate: 8, duration: 1.1, stagger: .05, ease: 'power4.out' });
    if (FQ.isReady) intro(); else document.addEventListener('fq:ready', intro, { once: true });
    const push = (cx, cy) => chars.forEach((c) => {
      const r = c.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, dx = ox - cx, dy = oy - cy, d = Math.hypot(dx, dy), R = 240;
      if (d < R) { const f = (1 - d / R); gsap.to(c, { x: dx / (d || 1) * f * 90, y: dy / (d || 1) * f * 60, rotate: dx / R * 18 * f, duration: .5, ease: 'power3.out', overwrite: 'auto' }); }
      else gsap.to(c, { x: 0, y: 0, rotate: 0, duration: 1.2, ease: 'elastic.out(1,.45)', overwrite: 'auto' });
    });
    addEventListener('pointermove', (e) => push(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerleave', () => gsap.to(chars, { x: 0, y: 0, rotate: 0, duration: 1, ease: 'elastic.out(1,.45)' }));
  }
}

/* formulario → mensaje ordenado por WhatsApp */
const form = document.getElementById('cform'), err = document.getElementById('formErr');
form?.addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(form), nombre = (f.get('nombre') || '').toString().trim(), tipo = (f.get('tipo') || '').toString();
  if (!nombre || !tipo) { err.hidden = false; return; } err.hidden = true;
  const emp = (f.get('empresa') || '').toString().trim(), cant = (f.get('cantidad') || '').toString().trim();
  const msg = ['Hola Fagoqui, vengo de la web y quiero cotizar casacas.', `Nombre: ${nombre}`, emp && `Empresa o grupo: ${emp}`, `Tipo de casaca: ${tipo}`, cant && `Cantidad aproximada: ${cant}`].filter(Boolean).join('\n');
  window.open(waLink(msg), '_blank', 'noopener');
});
