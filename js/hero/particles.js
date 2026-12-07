// ACTO 1 · La ventisca que forma al modelo (partículas que toman el color de cada píxel de la foto del cliente)
import * as THREE from 'three';

const VERT = /* glsl */`
attribute vec4 aSeed; attribute vec2 aTA; attribute vec2 aTB; attribute vec3 aCA; attribute vec3 aCB;
uniform float uTime,uT,uPx,uSize,uExit,uInit,uOpacity;
uniform vec4 uBox; uniform vec2 uSizeA,uSizeB,uView; uniform vec3 uPush[8];
varying vec3 vCol; varying float vA;
vec2 blizzard(vec4 s,float t){
  float sp=140.+s.z*420.;
  float x=(s.x-.5)*uView.x*1.3+t*sp;
  x=mod(x+uView.x*.65,uView.x*1.3)-uView.x*.65;
  float y=(s.y-.5)*uView.y*1.3-t*(50.+s.w*170.);
  y=mod(y+uView.y*.65,uView.y*1.3)-uView.y*.65;
  y+=sin(t*1.9+s.x*30.)*46.*s.z+sin(t*.9+s.w*20.)*70.;
  x+=cos(t*1.4+s.y*25.)*34.;
  vec2 p=vec2(x,y); vec2 c=uBox.xy; vec2 d=p-c; float r=length(d);
  float ang=(sin(t*.8)*.9+.7)*exp(-r/(uView.y*.8));
  float ca=cos(ang),sa=sin(ang); return c+vec2(ca*d.x-sa*d.y,sa*d.x+ca*d.y);
}
void main(){
  vec4 s=aSeed;
  vec2 tA=uBox.xy+aTA*uSizeA; vec2 tB=uBox.xy+aTB*uSizeB;
  float dis=smoothstep(0.+s.x*.12,.30+s.x*.12,uT);
  float frm=smoothstep(.36+s.x*.30,.86+s.x*.12,uT);
  vec2 chaos=blizzard(s,uTime);
  vec2 pA=mix(tA,chaos,max(dis,uInit));
  vec2 pos=mix(pA,tB,frm);
  vec2 dir=normalize(tB-chaos+1e-3); vec2 perp=vec2(-dir.y,dir.x);
  pos+=perp*sin(frm*3.14159)*(s.z-.3)*170.;
  // el viento se lleva las partículas al salir (scroll)
  pos=mix(pos,chaos+vec2(uExit*uView.x*.5,uExit*60.),uExit);
  float push=0.;
  for(int i=0;i<8;i++){
    vec3 pu=uPush[i]; vec2 dd=pos-pu.xy; float dist=length(dd)+1e-3;
    float f=smoothstep(150.,0.,dist)*pu.z; push+=f;
    pos+=dd/dist*f*(80.+200.*s.z)+vec2(-dd.y,dd.x)/dist*f*90.*(s.w-.5);
  }
  float formed=mix(1.-max(dis,uInit),1.,frm); formed=clamp(formed*(1.-uExit),0.,1.);
  vec3 snow=vec3(.80,.90,1.)*(.7+.3*s.z);
  vec3 colA=mix(snow,aCA,1.-max(dis,uInit));
  vec3 col=mix(colA,aCB,frm);
  vCol=col*(1.+.18*push);
  vA=mix(.45+.5*s.w,1.,formed)*(1.-uExit*.85)*uOpacity;
  float z=(s.w-.5)*26.*formed+push*50.;
  vec4 mv=modelViewMatrix*vec4(pos,z,1.);
  gl_Position=projectionMatrix*mv;
  float snowSz=(1.4+s.z*3.4+step(.97,s.w)*3.);
  gl_PointSize=mix(snowSz,uSize,formed)*uPx;
}`;
const FRAG = /* glsl */`
varying vec3 vCol; varying float vA;
void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); float a=smoothstep(.5,.28,d); if(a<.01)discard; gl_FragColor=vec4(vCol,vA*a); }`;

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// muestrea N puntos opacos de la imagen (recorte con transparencia)
function sampleModel(img, N, seed) {
  const L = 380, k = L / Math.max(img.width, img.height), w = Math.max(2, Math.round(img.width * k)), h = Math.max(2, Math.round(img.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, idx = [];
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 140) idx.push(i);
  const rnd = mulberry(seed), pos = new Float32Array(N * 2), col = new Uint8Array(N * 3);
  for (let i = 0; i < N; i++) {
    const p = idx[(rnd() * idx.length) | 0], px = p % w, py = (p / w) | 0;
    pos[i * 2] = (px + rnd()) / w - .5; pos[i * 2 + 1] = .5 - (py + rnd()) / h;
    const j = p * 4, g = .92 + rnd() * .16;
    col[i * 3] = Math.min(255, d[j] * g * 1.04); col[i * 3 + 1] = Math.min(255, d[j + 1] * g * 1.04); col[i * 3 + 2] = Math.min(255, d[j + 2] * g * 1.04);
  }
  return { pos, col, aspect: img.width / img.height };
}

export function createParticles({ images, count, pixelRatio, pointSize }) {
  const models = images.map((im, i) => sampleModel(im, count, 101 + i * 17));
  const geo = new THREE.BufferGeometry();
  const rnd = mulberry(7), seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = rnd();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const aTA = new THREE.BufferAttribute(new Float32Array(models[0].pos), 2), aTB = new THREE.BufferAttribute(new Float32Array(models[0].pos), 2);
  const aCA = new THREE.BufferAttribute(new Uint8Array(models[0].col), 3, true), aCB = new THREE.BufferAttribute(new Uint8Array(models[0].col), 3, true);
  geo.setAttribute('aTA', aTA); geo.setAttribute('aTB', aTB); geo.setAttribute('aCA', aCA); geo.setAttribute('aCB', aCB);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const push = Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0));
  const u = {
    uTime: { value: 0 }, uT: { value: 0 }, uPx: { value: pixelRatio }, uSize: { value: pointSize }, uExit: { value: 0 }, uInit: { value: 1 }, uOpacity: { value: 1 },
    uBox: { value: new THREE.Vector4() }, uSizeA: { value: new THREE.Vector2(100, 100) }, uSizeB: { value: new THREE.Vector2(100, 100) },
    uView: { value: new THREE.Vector2(1, 1) }, uPush: { value: push },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false;

  let cur = 0, next = 0, boxW = 100, boxH = 100;
  const fit = (m) => { const s = Math.min(boxW / m.aspect, boxH); return [s * m.aspect, s]; };
  const api = {
    points, uniforms: u, models, get index() { return next; },
    setBox(wx, wy, w, h, W, H) { boxW = w; boxH = h; u.uBox.value.set(wx, wy, w, h); u.uView.value.set(W, H); const a = fit(models[cur]), b = fit(models[next]); u.uSizeA.value.set(...a); u.uSizeB.value.set(...b); },
    // arma el siguiente modelo: A <- lo que había, B <- nuevo
    morphTo(i) {
      aTA.array.set(aTB.array); aCA.array.set(aCB.array);
      aTB.array.set(models[i].pos); aCB.array.set(models[i].col);
      aTA.needsUpdate = aTB.needsUpdate = aCA.needsUpdate = aCB.needsUpdate = true;
      cur = next; next = i; u.uInit.value = 0;
      u.uSizeA.value.set(...fit(models[cur])); u.uSizeB.value.set(...fit(models[next]));
    },
    // empuje del mouse / dedo (anillo de 8 posiciones que se apagan solas)
    pushAt(x, y, s = 1) { push.unshift(push.pop().set(x, y, s)); },
    decay(dt) { for (const p of push) p.z *= Math.pow(.02, dt); },
  };
  return api;
}
