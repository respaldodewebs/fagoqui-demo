import { FQ, reduced, isTouch, gsap, ScrollTrigger } from './lib.js';
import { waLink } from './core.js';

/* muro: las fotos caen y se acomodan */
const mems = [...document.querySelectorAll('.mem')];
if (!reduced && mems.length) {
  gsap.set(mems, { y: -700, opacity: 0, rotate: () => gsap.utils.random(-40, 40) });
  ScrollTrigger.create({ trigger: '#wall', start: 'top 80%', once: true, onEnter: () => gsap.to(mems, { y: 0, opacity: 1, rotate: (i, el) => parseFloat(getComputedStyle(el).getPropertyValue('--r')), duration: 1.5, ease: 'bounce.out', stagger: .14, clearProps: 'transform' }) });
}

/* lupa que sigue el cursor / dedo */
document.querySelectorAll('.lupa').forEach((fig) => {
  const img = fig.querySelector('img'), lens = fig.querySelector('.lens'), Z = 3;
  const move = (cx, cy) => {
    const r = img.getBoundingClientRect(); let x = cx - r.left, y = cy - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) { fig.classList.remove('is-on'); return; }
    fig.classList.add('is-on'); lens.style.backgroundImage = `url(${img.currentSrc || img.src})`; lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
    lens.style.backgroundPosition = `${-(x * Z - 95)}px ${-(y * Z - 95)}px`; lens.style.transform = `translate(${x - 95}px,${y - 95}px) scale(1)`; lens.style.left = '0'; lens.style.top = '0';
  };
  fig.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  fig.addEventListener('pointerleave', () => fig.classList.remove('is-on'));
  fig.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
  fig.addEventListener('touchend', () => fig.classList.remove('is-on'));
});

/* cotizador de 3 pasos → mensaje listo por WhatsApp */
const cot = document.getElementById('cot');
if (cot) {
  const st = { tipo: '', n: 30, deco: '' }, steps = [...cot.querySelectorAll('.cot-step')], dots = [...cot.querySelectorAll('.cot-dots i')];
  let cur = 0;
  const go = (i) => {
    const from = steps[cur]; cur = i; steps.forEach((s, k) => s.classList.toggle('is-on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k <= Math.min(i, 2)));
    if (!reduced) gsap.fromTo(steps[i], { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: 'power3.out' });
    if (i === 3) { const m = `Hola Fagoqui, vengo de la web y quiero cotizar: ${st.tipo}, cantidad aproximada ${st.n}, decoración: ${st.deco}.`; document.getElementById('cotMsg').textContent = m; document.getElementById('cotGo').href = waLink(m); }
    ScrollTrigger.refresh();
  };
  cot.querySelectorAll('.opts').forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b) return; g.querySelectorAll('.opt').forEach((o) => o.classList.toggle('is-pick', o === b)); st[g.dataset.key] = b.dataset.v; setTimeout(() => go(cur + 1), 350); }));
  const q = document.getElementById('qty'), qo = document.getElementById('qtyOut');
  q.addEventListener('input', () => { st.n = +q.value; qo.textContent = q.value; });
  cot.querySelector('[data-next]').addEventListener('click', () => go(2));
  document.getElementById('cotReset').addEventListener('click', () => { cot.querySelectorAll('.is-pick').forEach((o) => o.classList.remove('is-pick')); go(0); });
}
