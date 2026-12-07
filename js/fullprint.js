import { FQ, reduced, gsap, ScrollTrigger, lazyVideos, tilt, heroIntro } from './lib.js';
lazyVideos();
const neon = document.getElementById('neon');
const splitFp = document.querySelectorAll('.fp-title span');
const intro = () => gsap.from(splitFp, { yPercent: 100, opacity: 0, duration: 1.2, stagger: .14, ease: 'power4.out' });
if (!reduced) { if (FQ.isReady) intro(); else document.addEventListener('fq:ready', intro, { once: true }); }
document.querySelectorAll('.zs').forEach((sec) => {
  const fig = sec.querySelector('.zs-fig'), tx = sec.querySelector('.zs-tx'), g = sec.dataset.glow;
  sec.style.setProperty('--g', g); fig.style.setProperty('--g', g);
  if (reduced) { fig.style.transform = 'none'; tx.style.opacity = 1; tx.style.transform = 'none'; }
  else {
    gsap.fromTo(fig, { scale: .3, rotateY: -22, opacity: .2 }, { scale: 1, rotateY: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 80%', end: 'top 0%', scrub: .6 } });
    gsap.to(tx, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 25%', end: 'top -15%', scrub: .6 } });
    gsap.to(fig, { scale: 1.06, opacity: .0, ease: 'none', scrollTrigger: { trigger: sec, start: 'bottom 55%', end: 'bottom 5%', scrub: .6 } });
    gsap.to(tx, { opacity: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'bottom 45%', end: 'bottom 10%', scrub: .6 } });
  }
  ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) neon.style.setProperty('--glow', g); } });
  tilt(fig, 6);
});
