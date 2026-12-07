import { FQ, reduced, gsap, ScrollTrigger, lazyVideos, heroIntro } from './lib.js';
lazyVideos(); heroIntro();

/* mosaico que se arma con el scroll */
const tiles = [...document.querySelectorAll('.mt')];
if (!reduced && tiles.length) {
  const from = [{ x: -240, y: -160, r: -14 }, { x: 260, y: -120, r: 12 }, { x: -200, y: 220, r: 10 }, { x: 240, y: 200, r: -12 }];
  tiles.forEach((t, i) => gsap.set(t, { x: from[i].x, y: from[i].y, rotate: from[i].r, scale: .7, opacity: 0 }));
  gsap.to(tiles, { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '#nHero', start: 'top 20%', end: '+=70%', scrub: .7 } });
  // arranque automático por si el usuario aún no baja
  const go = () => gsap.to(tiles, { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, duration: 1.6, ease: 'power3.out', stagger: .12, delay: .3, overwrite: false });
  if (FQ.isReady) go(); else document.addEventListener('fq:ready', go, { once: true });
}

/* línea de tiempo horizontal fijada */
const track = document.getElementById('tlTrack'), bar = document.getElementById('tlBar');
if (track) {
  const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#tl', start: 'top top', end: () => '+=' + dist() * 1.1, pin: true, scrub: reduced ? false : .6, invalidateOnRefresh: true, anticipatePin: 1,
    onUpdate: (s) => { bar.style.transform = `scaleX(${s.progress})`; } } });
}

/* Misti: zoom lento con el scroll */
const mv = document.querySelector('.misti-media video');
if (mv && !reduced) gsap.fromTo(mv, { scale: 1.04 }, { scale: 1.22, ease: 'none', scrollTrigger: { trigger: '#misti', start: 'top bottom', end: 'bottom top', scrub: true } });
