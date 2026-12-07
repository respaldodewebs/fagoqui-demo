import { FQ, reduced, isMobile, initReveals } from './core.js';
import { initHero } from './hero/hero.js';
const { gsap, ScrollTrigger } = FQ;

/* ---------- portada ---------- */
const heroDone = initHero().catch((e) => { console.error('hero', e); document.getElementById('hero')?.classList.add('hero--lite'); });
FQ.ready(heroDone);

/* ---------- vídeos perezosos: reproducen solo cuando se ven ---------- */
const vids = document.querySelectorAll('[data-lazyvid]');
const vio = new IntersectionObserver((es) => es.forEach((e) => {
  const v = e.target; if (e.isIntersecting) { v.preload = 'auto'; if (!reduced) v.play().catch(() => {}); } else v.pause();
}), { rootMargin: '200px' });
vids.forEach((v) => vio.observe(v));

/* ---------- líneas de producto: scroll horizontal fijado ---------- */
const track = document.querySelector('.lines-track');
if (track) {
  const mm = gsap.matchMedia();
  mm.add('(min-width:1px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.lines', start: 'top top', end: () => '+=' + dist() * 1.05, pin: true, scrub: reduced ? false : 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
    document.querySelectorAll('.lcard .ph img').forEach((img) => {
      gsap.fromTo(img, { scale: 1 }, { scale: 1.09, ease: 'none', scrollTrigger: { trigger: img.closest('.lcard'), containerAnimation: tw, start: 'left 90%', end: 'right 10%', scrub: true } });
    });
  });
}

/* ---------- IMPERMEABLE: distorsión de gotas (SVG) ---------- */
const word = document.querySelector('[data-water]');
if (word && !reduced) {
  const turb = document.getElementById('dropTurb'), map = document.getElementById('dropMap');
  const st = { s: 0, f: 0.03 }, apply = () => { map.setAttribute('scale', st.s.toFixed(1)); turb.setAttribute('baseFrequency', `0.012 ${st.f.toFixed(4)}`); word.style.filter = st.s < .5 ? 'none' : 'url(#drop)'; };
  const drip = (amt = 70) => gsap.fromTo(st, { s: amt, f: 0.06 }, { s: 0, f: 0.012, duration: 2.4, ease: 'power3.out', onUpdate: apply, overwrite: true });
  ScrollTrigger.create({ trigger: word, start: 'top 82%', onEnter: () => drip(90), onEnterBack: () => drip(60) });
  word.addEventListener('pointerenter', () => drip(45));
  apply();
}

/* ---------- tarjetas que se voltean (táctil) ---------- */
document.querySelectorAll('.flip').forEach((f) => { f.tabIndex = 0; f.addEventListener('click', () => f.classList.toggle('is-flipped')); f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('is-flipped'); } }); });

/* ---------- marco de celular que rota en 3D con el scroll ---------- */
const phone = document.getElementById('phone');
if (phone && !reduced) {
  gsap.fromTo(phone, { '--ry': '-30deg', '--rx': '9deg' }, { '--ry': '26deg', '--rx': '-7deg', ease: 'none', scrollTrigger: { trigger: '.phone-wrap', start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
}
const snd = document.getElementById('promoSnd'), pv = document.getElementById('promoVid');
snd?.addEventListener('click', () => { pv.muted = !pv.muted; snd.setAttribute('aria-pressed', String(!pv.muted)); snd.setAttribute('aria-label', pv.muted ? 'Activar sonido' : 'Silenciar'); snd.querySelector('span').textContent = pv.muted ? 'Sonido' : 'Silenciar'; pv.play().catch(() => {}); });

/* ---------- galería: filtros ---------- */
const chips = document.querySelectorAll('.chip'), items = [...document.querySelectorAll('.gi')];
chips.forEach((c) => c.addEventListener('click', () => {
  chips.forEach((x) => x.classList.toggle('is-on', x === c)); const f = c.dataset.f;
  items.forEach((it) => { const show = f === 'all' || it.dataset.c === f; if (show) { it.classList.remove('is-off'); gsap.fromTo(it, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }); } else it.classList.add('is-off'); });
  ScrollTrigger.refresh();
}));
