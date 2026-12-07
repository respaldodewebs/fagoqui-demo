// PORTADA "TORMENTA ROJA" · orquestador (4 actos) — Three.js + GSAP ScrollTrigger
import * as THREE from 'three';
import { FQ, reduced } from '../core.js';
import { getZones, toWorld, applyTextZone } from './zones.js';
import { createParticles } from './particles.js';
import { createFrost, createShards, buildMosaic } from './ice.js';
import { createFlight } from './flight.js';
import { createLiquid, createHalo } from './liquid.js';
const { gsap, ScrollTrigger } = FQ;

const IMG = {
  models: ['img/cut/modelo-roja.webp', 'img/cut/modelo-guinda.webp', 'img/cut/modelo-neon.webp', 'img/cut/modelo-negra.webp'],
  atlas: ['img/min/03.webp', 'img/min/04.webp', 'img/alta/01.webp', 'img/alta/02.webp'],
  panels: ['img/cut/panel-amarilla1.webp', 'img/cut/panel-amarilla2.webp', 'img/cut/panel-naranja1.webp', 'img/cut/panel-chaleco.webp'],
  act4: ['img/cut/act4-montana.webp', 'img/cut/act4-mineria.webp', 'img/cut/act4-leon.webp', 'img/cut/act4-promo.webp'],
};
const MODEL_META = [{ n: 'Casaca roja', c: 0xe10f1a }, { n: 'Casaca guinda', c: 0xb3123f }, { n: 'Amarilla neón', c: 0xe8ff1a }, { n: 'Casaca negra', c: 0x9aa3ad }];
const WORD_COL = [0x5e9bff, 0xff6a00, 0xe10f1a, 0xe8ff1a];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

function detect() {
  const q = new URLSearchParams(location.search);
  if (reduced || q.has('static')) return 'static';
  let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) {}
  if (!gl || q.has('lite')) return 'lite';
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (cores <= 2 || mem <= 1) return 'lite';
  return 'full';
}

function setupLite(root, mode) {
  root.classList.add('hero--lite'); root.dataset.mode = mode;
  const img = root.querySelector('.lite-model'); if (img) img.hidden = false;
  const h1 = root.querySelector('.hero-title');
  if (mode === 'lite' && !reduced) {
    const chars = FQ.SplitText.create(h1, { type: 'chars' }).chars;
    gsap.from(chars, { yPercent: 110, duration: 1, stagger: .03, ease: 'power4.out', delay: .2 });
    gsap.from(img, { opacity: 0, scale: .9, duration: 1.4, ease: 'power3.out' });
  }
  FQ.ScrollTrigger.refresh();
}

export async function initHero() {
  const root = document.getElementById('hero'); if (!root) return;
  const mode = detect();
  if (mode !== 'full') { setupLite(root, mode); return; }

  const stage = document.getElementById('stage'), canvas = document.getElementById('hc'), video = document.getElementById('hv');
  const $ = (s) => root.querySelector(s);
  const el = { a1: $('.act-1'), a3: $('.act-3'), a4: $('.act-4'), phrases: [...root.querySelectorAll('.phrase')], words: [...root.querySelectorAll('.word')], caps: [...root.querySelectorAll('.cap')],
    cta: $('.act-4 .cta'), tag: document.getElementById('modelTag'), hudAct: document.getElementById('hudAct'), hudTemp: document.getElementById('hudTemp'), hudBar: document.getElementById('hudBar'), title: $('.hero-title'), sub: $('.act-1 .sub') };

  let W = 0, H = 0, dpr = 1, mobile = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: innerWidth > 900, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.autoClear = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 6000);
  const sceneBack = new THREE.Scene(), sceneOver = new THREE.Scene(), sceneFront = new THREE.Scene(), camOver = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---- carga: acto 1 primero (lo que se ve), el resto en paralelo ---- */
  const imgs1 = await Promise.all(IMG.models.map(loadImg));
  const later = Promise.all([Promise.all(IMG.atlas.map(loadImg)), Promise.all(IMG.panels.map(loadImg)), Promise.all(IMG.act4.map(loadImg))]);

  mobile = innerWidth < 900;
  dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  const count = mobile ? 15000 : 40000;
  const particles = createParticles({ images: imgs1, count, pixelRatio: dpr, pointSize: mobile ? 2.6 : 3.7 });
  sceneBack.add(particles.points);
  const halo = createHalo(); sceneBack.add(halo.mesh);

  let frost, shards, flight, liquid, zones = {}, built = false;
  const NS = mobile ? 30 : 60;

  function layout() {
    const st = stage.getBoundingClientRect(); W = Math.round(st.width); H = Math.round(st.height);
    mobile = W < 900 || H > W * 1.15;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    const camZ = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = W / H; camera.position.set(0, 0, camZ); camera.updateProjectionMatrix(); camera.userData.z = camZ;
    const zR = getZones('right'), zL = getZones('left'); zones = { zR, zL, R: toWorld(zR.stage, W, H), L: toWorld(zL.stage, W, H) };
    if (el.a1) applyTextZone(el.a1, zR.text); if (el.a4) applyTextZone(el.a4, zR.text); if (el.a3) applyTextZone(el.a3, zL.text);
    const pb = zones.R; particles.setBox(pb.x, pb.y, pb.w * .94, pb.h * .96, W, H);
    particles.uniforms.uPx.value = dpr; particles.uniforms.uSize.value = mobile ? 2.6 : 3.7;
    if (built) buildHeavy();
  }

  let atlasImgs = null, panelImgs = null, act4Imgs = null, mosaicTex = null;
  function buildHeavy() {
    const camZ = camera.userData.z;
    if (shards) { sceneFront.remove(shards.mesh); shards.mesh.geometry.dispose(); mosaicTex?.dispose(); }
    if (frost) sceneOver.remove(frost.mesh);
    const sc = Math.min(1, 1100 / Math.max(W, H)); mosaicTex = buildMosaic(atlasImgs, W, H, sc);
    shards = createShards({ n: mobile ? 30 : 60, W, H, camZ, texture: mosaicTex }); sceneFront.add(shards.mesh);
    const n = shards.pts.length; frost = createFrost(n); sceneOver.add(frost.mesh);
    frost.mat.uniforms.uRes.value.set(W * dpr, H * dpr);
    frost.mat.uniforms.uPts.value.forEach((v, i) => v.set(shards.pts[i][0] * dpr, (H - shards.pts[i][1]) * dpr));
    const ic = zones.zR.stage; const ix = ic.x + ic.w / 2, iy = ic.y + ic.h / 2;
    frost.mat.uniforms.uImpact.value.set(ix * dpr, (H - iy) * dpr); shards.mat.uniforms.uImpact.value.set(ix - W / 2, H / 2 - iy);
    shards.mat.uniforms.uView.value.set(W, H);
  }

  layout();
  // piezas pesadas (hielo, vuelo, líquido)
  [atlasImgs, panelImgs, act4Imgs] = await later; built = true;
  buildHeavy();
  flight = createFlight({ panelImages: panelImgs, camZ: camera.userData.z, W, H, px: dpr, snowCount: mobile ? 1800 : 4200 });
  sceneFront.add(flight.group);
  flight.loadLogo(renderer).catch((e) => console.warn('logo 3D', e));
  liquid = createLiquid(act4Imgs); sceneFront.add(liquid.mesh);
  layout();

  /* ---- vídeo de fondo (scroll controla el avance) ---- */
  video.src = mobile ? 'vid/vuelo-scrub-m.mp4' : 'vid/vuelo-scrub.mp4'; video.muted = true; video.playsInline = true; video.preload = 'auto'; video.load();
  let vdur = 7.9; video.addEventListener('loadedmetadata', () => { vdur = video.duration || 7.9; });
  const vready = new Promise((r) => { video.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 4000); });
  const primeVideo = () => { video.play().then(() => video.pause()).catch(() => {}); removeEventListener('pointerdown', primeVideo); };
  addEventListener('pointerdown', primeVideo, { once: true, passive: true });

  /* ---- scroll ---- */
  let target = 0, ps = 0;
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { target = s.progress; } });
  addEventListener('resize', () => { clearTimeout(layout._t); layout._t = setTimeout(() => { layout(); ScrollTrigger.refresh(); }, 180); });

  /* ---- puntero: sopla las partículas ---- */
  let mx = 0, my = 0, tmx = 0, tmy = 0, lastX = 0, lastY = 0, lastT = 0;
  const onMove = (cx, cy, force = 0) => {
    const r = stage.getBoundingClientRect(); const x = cx - r.left - W / 2, y = H / 2 - (cy - r.top);
    tmx = x / (W / 2); tmy = y / (H / 2);
    const now = performance.now(), dx = cx - lastX, dy = cy - lastY, sp = Math.hypot(dx, dy) / Math.max(1, now - lastT);
    lastX = cx; lastY = cy; lastT = now;
    if (ps < .05) particles.pushAt(x, y, force || clamp(.35 + sp * .6, 0, 1.3));
  };
  stage.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY), { passive: true });
  stage.addEventListener('pointerdown', (e) => { for (let i = 0; i < 3; i++) onMove(e.clientX + i * 4, e.clientY, 2.2); }, { passive: true });
  stage.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });

  /* ---- ciclo de modelos: ventisca -> modelo -> ventisca -> otro ---- */
  let cur = 0, nextAt = Infinity, started = false, tweenT = null;
  const setTag = (i) => { if (el.tag) { el.tag.textContent = `${String(i + 1).padStart(2, '0')} / 04 — ${MODEL_META[i].n.toUpperCase()}`; } };
  const formFirst = () => {
    started = true; particles.morphTo(0); particles.uniforms.uInit.value = 1; particles.uniforms.uT.value = .34;
    tweenT = gsap.to(particles.uniforms.uT, { value: 1, duration: 3.1, ease: 'none' }); setTag(0);
    gsap.to(halo.mat.uniforms.uColor.value, { r: .88, g: .06, b: .1, duration: 1 });
    nextAt = performance.now() + 4600;
  };
  const cycle = () => {
    cur = (cur + 1) % 4; particles.morphTo(cur); particles.uniforms.uT.value = 0;
    tweenT = gsap.to(particles.uniforms.uT, { value: 1, duration: 3.4, ease: 'none' });
    setTimeout(() => setTag(cur), 1300);
    const c = new THREE.Color(MODEL_META[cur].c); gsap.to(halo.mat.uniforms.uColor.value, { r: c.r, g: c.g, b: c.b, duration: 1.6, delay: 1 });
    nextAt = performance.now() + 4400;
  };

  /* ---- entrada del titular ---- */
  await document.fonts.ready;
  const split = FQ.SplitText.create(el.title, { type: 'chars,words' });
  gsap.set(split.chars, { yPercent: 115, filter: 'blur(14px)', opacity: 0 });
  gsap.set([el.sub, ...root.querySelectorAll('.act-1 .fade-in')], { opacity: 0, y: 20 });
  const intro = () => {
    formFirst();
    gsap.to(split.chars, { yPercent: 0, filter: 'blur(0px)', opacity: 1, duration: 1.1, stagger: .035, ease: 'power4.out', delay: .35 });
    gsap.to([el.sub, ...root.querySelectorAll('.act-1 .fade-in')], { opacity: 1, y: 0, duration: 1, stagger: .15, ease: 'power3.out', delay: 1.5 });
    gsap.fromTo(el.title, { textShadow: '0 0 40px rgba(156,200,255,1)' }, { textShadow: '0 0 0px rgba(156,200,255,0)', duration: 2.2, delay: .8 });
  };
  if (FQ.isReady) intro(); else document.addEventListener('fq:ready', intro, { once: true });

  /* ---- bucle ---- */
  let visible = true, last = performance.now(), time = 0, p3s = 0, frames = 0, slow = 0, quality = 1;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) last = performance.now(); }, { threshold: 0 }).observe(stage);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  const tag = (e, o, y = 0) => { if (!e) return; e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; e.style.visibility = o < .01 ? 'hidden' : 'visible'; };

  function tick() {
    if (!visible || document.hidden) return;
    const now = performance.now(); let dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    // calidad adaptativa (primeros ~2 s tras el arranque)
    if (started && frames++ < 140) { if (dt > .024) slow++; if (frames === 140 && slow > 50 && quality === 1) { quality = 0; dpr = 1; layout(); particles.points.geometry.setDrawRange(0, Math.floor(count * .6)); } }
    ps += (target - ps) * (1 - Math.exp(-dt * 9)); mx += (tmx - mx) * (1 - Math.exp(-dt * 4)); my += (tmy - my) * (1 - Math.exp(-dt * 4));
    const { R, L } = zones;

    /* ACTO 1 */
    const exit = sm((ps - .035) / .09);
    const u = particles.uniforms; u.uTime.value = time; u.uExit.value = exit; particles.decay(dt);
    particles.points.visible = exit < .995 && started;
    if (started && ps < .02 && performance.now() > nextAt && tweenT && !tweenT.isActive()) cycle();
    const parallax = 1 - exit; particles.points.position.set(mx * 14 * parallax, my * 8 * parallax, 0);
    halo.place(R, (started ? .9 : 0) * (1 - exit) + sm((ps - .74) / .05) * .85 * (1 - sm((ps - .995) / .01)), time);
    if (ps > .74) { const f4 = clamp((ps - .78) / .22 * 3.5, 0, 3), i = Math.min(3, Math.floor(f4)); const c1 = new THREE.Color(WORD_COL[i]), c2 = new THREE.Color(WORD_COL[Math.min(3, i + 1)]); halo.mat.uniforms.uColor.value.lerpColors(c1, c2, sm((f4 - i - .35) / .5)); }
    tag(el.a1, 1 - sm((ps - .008) / .035), -sm((ps - .008) / .035) * 30);

    /* ACTO 2: escarcha -> grietas -> estallido */
    if (frost) {
      const fu = frost.mat.uniforms; const frostP = sm((ps - .07) / .13);
      const burst = clamp((ps - .268) / .11);
      fu.uFrost.value = frostP; fu.uCrack.value = clamp((ps - .20) / .065); fu.uTime.value = time;
      fu.uFlash.value = Math.max(0, 1 - Math.abs(ps - .268) / .009) * .85;
      frost.mesh.visible = ps > .066 && ps < .278;
      shards.mesh.visible = ps > .262 && burst < .999;
      shards.mat.uniforms.uBurst.value = burst; shards.mat.uniforms.uTime.value = time;
    }
    /* vídeo de los Andes (scrub) */
    const vOp = sm((ps - .285) / .08) * (1 - sm((ps - .745) / .05));
    video.style.opacity = vOp.toFixed(3);
    const p3 = clamp((ps - .36) / .385); p3s += (p3 - p3s) * (1 - Math.exp(-dt * 12));
    if (vOp > .01 && video.readyState >= 2) { const tt = p3s * (vdur - .05); if (Math.abs(video.currentTime - tt) > .016) video.currentTime = tt; }

    /* ACTO 3 */
    const vis3 = sm((ps - .30) / .08) * (1 - sm((ps - .735) / .03));
    const logoIn = sm((ps - .405) / .06) * (1 - sm((ps - .715) / .03));
    flight.update({ time, p3: p3s, vel: FQ.vel || 0, mx, my, vis: vis3, logoIn, zone: L, side: -1 });
    const a3 = ps > .35 && ps < .75;
    el.a3.style.visibility = a3 ? 'visible' : 'hidden';
    const W3 = [[.385, .45], [.455, .52], [.525, .59], [.595, .66], [.665, .735]];
    el.phrases.forEach((ph, i) => { const [a, b] = W3[i]; const k = (ps - a) / (b - a); const o = sm(k / .2) * (1 - sm((k - .8) / .2)); tag(ph, o, (1 - sm(k / .2)) * 30 - sm((k - .8) / .2) * 30); });

    /* ACTO 4 */
    const a4in = sm((ps - .745) / .035);
    const f4 = clamp((ps - .78) / .22 * 3.5, 0, 3), i4 = Math.min(3, Math.floor(f4)), fr4 = i4 === 3 ? 0 : sm((f4 - i4 - .3) / .55);
    liquid.set(i4, fr4); liquid.place(R, a4in, time, mx, my);
    tag(el.a4, a4in, (1 - a4in) * 40); el.a4.style.pointerEvents = a4in > .5 ? 'auto' : 'none';
    const pos = i4 + fr4;
    el.words.forEach((w, k) => { w.style.transform = `translate3d(0,${((k - pos) * 135).toFixed(1)}%,0)`; w.style.color = '#' + new THREE.Color(WORD_COL[k]).getHexString(); });
    el.caps.forEach((c, k) => { const o = clamp(1 - Math.abs(k - pos) * 2.4); c.style.opacity = o.toFixed(3); c.style.transform = `translate3d(0,${((k - pos) * 24).toFixed(1)}px,0)`; c.style.visibility = o < .02 ? 'hidden' : 'visible'; });
    if (el.cta) { const co = sm((ps - .93) / .04); el.cta.style.opacity = co.toFixed(3); el.cta.style.transform = `translate3d(0,${(1 - co) * 30}px,0)`; el.cta.style.pointerEvents = co > .4 ? 'auto' : 'none'; el.cta.classList.toggle('btn-pulse', co > .95); }
    root.style.setProperty('--wc', '#' + new THREE.Color(WORD_COL[i4]).lerp(new THREE.Color(WORD_COL[Math.min(3, i4 + 1)]), fr4).getHexString());

    /* HUD */
    if (el.hudAct) { const s = ps < .2 ? 'I · LA VENTISCA' : ps < .36 ? 'II · EL HIELO' : ps < .75 ? 'III · LOS ANDES' : 'IV · TU CASACA'; if (el.hudAct.textContent !== s) el.hudAct.textContent = s; }
    if (el.hudTemp) { const tt = Math.round(4 - 24 * clamp(ps / .75)); el.hudTemp.textContent = `${tt < 0 ? '−' : ''}${Math.abs(tt)} °C`; }
    if (el.hudBar) el.hudBar.style.transform = `scaleX(${ps.toFixed(4)})`;

    /* render en tres pasadas */
    camera.position.x = mx * 10 * (1 - exit); camera.position.y = my * 6 * (1 - exit); camera.lookAt(0, 0, 0);
    renderer.clear();
    renderer.render(sceneBack, camera);
    if (frost && frost.mesh.visible) renderer.render(sceneOver, camOver);
    renderer.clearDepth(); renderer.render(sceneFront, camera);
  }
  gsap.ticker.add(tick);
  await vready;
  tick(); // primer cuadro
  FQ.heroApi = { get progress() { return ps; } };
}

export const heroReady = (fn) => FQ.ready(fn);
