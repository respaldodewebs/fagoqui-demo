// ACTO 2 · Se congela y se rompe: escarcha con cristales que se ramifican -> grietas -> ~60 fragmentos 3D con fotos del cliente
import * as THREE from 'three';

/* ---------- escarcha (pantalla completa) ---------- */
const FROST_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uFrost,uCrack,uTime,uFade,uFlash; uniform vec2 uImpact;
uniform vec2 uPts[N]; varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
void main(){
  vec2 uv=vUv; float asp=uRes.x/uRes.y; vec2 p=(uv-.5)*vec2(asp,1.);
  // distancia al borde de la pantalla
  float e=min(min(uv.x*asp,(1.-uv.x)*asp),min(uv.y,1.-uv.y)); e=min(e,.62);
  // cristales dendríticos: arrugas finas y ramificadas
  vec2 w=vec2(fbm(p*3.1),fbm(p*3.1+9.))-.5;
  vec2 q=p*6.+w*1.1;
  float r1=1.-abs(fbm(q*1.6)*2.-1.);
  float r2=1.-abs(fbm(q*5.3+3.)*2.-1.);
  float r3=1.-abs(fbm(q*13.+7.)*2.-1.);
  float ridge=pow(r1,6.)*.55+pow(r2,7.)*.7+pow(r3,8.)*.5;
  float t=uFrost*.66;
  float edge=e+(fbm(p*5.)-.5)*.16-ridge*.10;
  float m=smoothstep(t+.02,t-.02,edge);
  vec3 deep=vec3(.17,.31,.50), mid=vec3(.60,.78,.94), hi=vec3(.96,.99,1.);
  float crys=clamp(ridge*1.7,0.,1.);
  float frostBody=.42+fbm(p*22.)*.45;
  vec3 col=mix(deep,mid,frostBody); col=mix(col,hi,pow(crys,1.6)*.95);
  col*=.78+.22*smoothstep(0.,t,edge+.02);
  float cell=h21(floor(uv*uRes/3.));
  float sp=step(.9965,cell)*(.5+.5*sin(uTime*5.+h21(floor(uv*uRes/3.)+3.)*30.));
  col+=sp*.9;
  float a=m*(.70+.30*crys);
  a=mix(a,max(a,.93),smoothstep(.6,1.,uFrost));
  // grietas: bordes de Voronoi exactos (mismos puntos que los fragmentos)
  vec2 px=uv*uRes; float d1=1e9,d2=1e9;
  if(uCrack>.001){ for(int i=0;i<N;i++){float d=distance(px,uPts[i]);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}} }
  float edgeD=(d2-d1)*.5;
  float reach=uCrack*length(uRes)*.75; float dist=distance(px,uImpact);
  float grow=smoothstep(reach,reach-length(uRes)*.12,dist);
  float line=(1.-smoothstep(0.,2.4+uCrack*2.,edgeD))*grow*step(.001,uCrack);
  float glow=(1.-smoothstep(0.,16.,edgeD))*grow*.35*step(.001,uCrack);
  col=mix(col,vec3(1.),clamp(line+glow*.6,0.,1.));
  a=max(a,clamp(line+glow,0.,1.)*.95);
  a*=uFade; col+=uFlash*vec3(.9,.95,1.); a=max(a,uFlash);
  gl_FragColor=vec4(col,a);
}`;

export function createFrost(nPts) {
  const mat = new THREE.ShaderMaterial({
    defines: { N: nPts }, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uFrost: { value: 0 }, uCrack: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 },
      uImpact: { value: new THREE.Vector2() }, uPts: { value: Array.from({ length: nPts }, () => new THREE.Vector2()) } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FROST_FRAG });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false;
  return { mesh, mat };
}

/* ---------- Voronoi por recorte de semiplanos ---------- */
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clip(poly, a, b, c) { // conserva a*x+b*y<=c
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
export function voronoiSites(n, W, H, seed = 5) {
  const rnd = mulberry(seed), cols = Math.round(Math.sqrt(n * W / H)), rows = Math.ceil(n / cols), pts = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (pts.length < n)
    pts.push([(c + .12 + rnd() * .76) / cols * W, (r + .12 + rnd() * .76) / rows * H]);
  return pts;
}
function cells(pts, W, H) {
  return pts.map((s, i) => {
    let poly = [[0, 0], [W, 0], [W, H], [0, H]];
    pts.forEach((o, j) => { if (i === j) return; const a = o[0] - s[0], b = o[1] - s[1]; poly = clip(poly, a, b, (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2); });
    return poly;
  });
}

/* ---------- fragmentos ---------- */
const SH_VERT = /* glsl */`
attribute vec3 aCenter; attribute vec4 aRand; attribute vec2 aSuv; attribute float aEdge; attribute float aSide;
uniform float uBurst,uCamZ; uniform vec2 uView,uImpact;
varying vec2 vUv; varying float vEdge,vSide,vFade; varying vec3 vN,vV;
mat3 rot(vec3 ax,float an){ax=normalize(ax);float s=sin(an),c=cos(an),o=1.-c;
  return mat3(o*ax.x*ax.x+c,o*ax.x*ax.y+ax.z*s,o*ax.z*ax.x-ax.y*s, o*ax.x*ax.y-ax.z*s,o*ax.y*ax.y+c,o*ax.y*ax.z+ax.x*s, o*ax.z*ax.x+ax.y*s,o*ax.y*ax.z-ax.x*s,o*ax.z*ax.z+c);}
void main(){
  vec2 fromI=aCenter.xy-uImpact; float dI=length(fromI);
  float delay=clamp(dI/length(uView),0.,1.)*.45;
  float t=clamp((uBurst-delay)/(1.-.45),0.,1.);
  float e=t*t*(1.6-.6*t);
  vec3 p=position-aCenter;
  mat3 R=rot(aRand.xyz-.5+vec3(.1),e*(4.+aRand.w*7.));
  p=R*p;
  vec2 dir=normalize(fromI+vec2(1e-3));
  vec3 vel=vec3(dir*(uView.x*.55)*(.35+aRand.w), uCamZ*(.35+aRand.x*.65));
  vec3 w=aCenter+p+vel*e+vec3(0.,-uView.y*.25*e*e*aRand.y,0.);
  vN=R*normal; vUv=aSuv; vEdge=aEdge; vSide=aSide; vFade=1.-smoothstep(.82,1.,t);
  vec4 mv=modelViewMatrix*vec4(w,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv;
}`;
const SH_FRAG = /* glsl */`
precision highp float; uniform sampler2D uMap; uniform float uOpacity,uTime;
varying vec2 vUv; varying float vEdge,vSide,vFade; varying vec3 vN,vV;
void main(){
  vec3 n=normalize(vN),v=normalize(vV); vec3 L=normalize(vec3(-.4,.7,.6));
  vec3 tex=texture2D(uMap,vUv).rgb;
  float fres=pow(1.-abs(dot(n,v)),2.4);
  float dif=.55+.45*max(dot(n,L),0.); float spec=pow(max(dot(reflect(-L,n),v),0.),38.);
  vec3 ice=vec3(.55,.80,1.);
  vec3 col;
  if(vSide>.5){ col=mix(ice*.55,vec3(.95,.99,1.),.35+.5*fres)+spec*.6; }
  else { col=mix(tex,ice*.9,.22)*dif+fres*ice*.7+spec*.5; float rim=1.-smoothstep(0.,.07,vEdge); col=mix(col,vec3(.95,.99,1.),rim*.85); }
  gl_FragColor=vec4(col,vFade*uOpacity);
}`;

export function createShards({ n, W, H, camZ, texture }) {
  const pts = voronoiSites(n, W, H), polys = cells(pts, W, H);
  const pos = [], cen = [], rand = [], suv = [], edge = [], side = [], nor = [];
  const T = 7;
  const push = (x, y, z, c, r, e, sd, nx, ny, nz) => { pos.push(x - W / 2, H / 2 - y, z); cen.push(c[0] - W / 2, H / 2 - c[1], 0); rand.push(...r); suv.push(x / W, 1 - y / H); edge.push(e); side.push(sd); nor.push(nx, ny, nz); };
  const rnd = mulberry(99);
  polys.forEach((poly) => {
    if (poly.length < 3) return;
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
    const r = [rnd(), rnd(), rnd(), rnd()];
    for (let i = 0; i < poly.length; i++) { // cara frontal en abanico + lados
      const a = poly[i], b = poly[(i + 1) % poly.length];
      push(c[0], c[1], T, c, r, 1, 0, 0, 0, 1); push(a[0], a[1], T, c, r, 0, 0, 0, 0, 1); push(b[0], b[1], T, c, r, 0, 0, 0, 0, 1);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = dx / l;
      // lado (dos triángulos)
      push(a[0], a[1], T, c, r, 0, 1, nx, ny, 0); push(a[0], a[1], -T, c, r, 0, 1, nx, ny, 0); push(b[0], b[1], T, c, r, 0, 1, nx, ny, 0);
      push(b[0], b[1], T, c, r, 0, 1, nx, ny, 0); push(a[0], a[1], -T, c, r, 0, 1, nx, ny, 0); push(b[0], b[1], -T, c, r, 0, 1, nx, ny, 0);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 3)); g.setAttribute('aRand', new THREE.Float32BufferAttribute(rand, 4));
  g.setAttribute('aSuv', new THREE.Float32BufferAttribute(suv, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({ vertexShader: SH_VERT, fragmentShader: SH_FRAG, side: THREE.DoubleSide, transparent: true,
    uniforms: { uBurst: { value: 0 }, uCamZ: { value: camZ }, uView: { value: new THREE.Vector2(W, H) }, uImpact: { value: new THREE.Vector2(0, 0) }, uMap: { value: texture }, uOpacity: { value: 1 }, uTime: { value: 0 } } });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, mat, pts };
}

/* mosaico de fotos del cliente (cada foto COMPLETA sobre su propio fondo desenfocado: sin recortes) */
export function buildMosaic(images, W, H, scale = 1) {
  const cw = Math.round(W * scale), ch = Math.round(H * scale), c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.fillStyle = '#0b0d10'; x.fillRect(0, 0, cw, ch);
  const n = images.length, cols = cw > ch ? 2 : 2, rows = Math.ceil(n / cols), tw = cw / cols, th = ch / rows;
  images.forEach((im, i) => {
    const tx = (i % cols) * tw, ty = ((i / cols) | 0) * th;
    x.save(); x.beginPath(); x.rect(tx, ty, tw, th); x.clip();
    const cover = Math.max(tw / im.width, th / im.height); x.filter = 'blur(18px) brightness(.45)';
    x.drawImage(im, tx + tw / 2 - im.width * cover / 2, ty + th / 2 - im.height * cover / 2, im.width * cover, im.height * cover); x.filter = 'none';
    const fit = Math.min(tw / im.width, th / im.height); x.drawImage(im, tx + tw / 2 - im.width * fit / 2, ty + th / 2 - im.height * fit / 2, im.width * fit, im.height * fit);
    x.restore();
  });
  // velo helado
  const gr = x.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, 'rgba(120,180,255,.18)'); gr.addColorStop(1, 'rgba(20,60,120,.22)'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
