// ACTO 3 · Vuelo sobre los Andes: ventisca 3D con profundidad, niebla, logo FAGOQUI 3D metálico y paneles con casacas del cliente
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SNOW_V = /* glsl */`
attribute vec4 aSeed; uniform float uTime,uFly,uPx,uCamZ,uVis; uniform vec2 uView; uniform vec4 uLogo;
varying float vA; varying float vSoft;
void main(){
  vec4 s=aSeed; float zr=1500.;
  float z=mod(-1300.+s.z*zr+uFly+uTime*(40.+s.w*90.),zr)-1300.+80.;
  float x=(s.x-.5)*uView.x*1.9*(1.+(-z)/1400.)+uTime*(25.+s.w*60.)+sin(uTime*.7+s.y*40.)*30.;
  x=mod(x+uView.x*1.1,uView.x*2.2)-uView.x*1.1;
  float y=(s.y-.5)*uView.y*1.9*(1.+(-z)/1400.)-uTime*(60.+s.z*110.)+cos(uTime*.9+s.x*30.)*24.;
  y=mod(y+uView.y*1.1,uView.y*2.2)-uView.y*1.1;
  vec2 d=(vec2(x,y)-uLogo.xy)/uLogo.zw; float r=length(d);
  if(r<1.18&&abs(z)<260.){ float k=1.18-r; x+=d.x/(r+1e-3)*k*uLogo.z*.5; y+=k*uLogo.w*.45+d.y/(r+1e-3)*k*uLogo.w*.2; }
  vec4 mv=modelViewMatrix*vec4(x,y,z,1.); float dist=-mv.z;
  float size=(2.2+s.w*5.5+step(.93,s.x)*(9.+s.y*26.));
  gl_PointSize=min(size*uPx*uCamZ/max(dist,1.),90.*uPx);
  vSoft=1.-smoothstep(150.,700.,dist);
  vA=(.35+.5*s.y)*smoothstep(60.,260.,dist)*smoothstep(1500.,1000.,dist)*uVis; gl_Position=projectionMatrix*mv;
}`;
const SNOW_F = /* glsl */`
varying float vA; varying float vSoft;
void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,mix(.46,.0,vSoft),d); if(a<.01) discard; a*=a; gl_FragColor=vec4(.86,.93,1.,a*vA*mix(1.,.38,vSoft)); }`;

const FOG_F = /* glsl */`
precision highp float; uniform float uTime,uAmt,uOff; uniform vec3 uCol; varying vec2 vUv;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n(p);p=p*2.1+vec2(3.,1.7);a*=.5;}return s;}
void main(){
  vec2 p=vUv*vec2(3.,1.6); p.x+=uTime*.035+uOff; p.y+=sin(uTime*.05+uOff)*.3;
  float f=fbm(p+uTime*.01); float a=smoothstep(.34,.85,f);
  float e=smoothstep(0.,.22,vUv.x)*smoothstep(1.,.78,vUv.x)*smoothstep(0.,.28,vUv.y)*smoothstep(1.,.72,vUv.y);
  gl_FragColor=vec4(uCol,a*e*uAmt);
}`;

export function createFlight({ panelImages, camZ, W, H, px, snowCount }) {
  const group = new THREE.Group(); group.visible = false;
  const lights = new THREE.Group(); group.add(lights);
  /* luces: foco frío arriba-izquierda + contraluz rojo + ambiente */
  const key = new THREE.DirectionalLight(0xcfe0ff, 3.2); key.position.set(-600, 700, 800); lights.add(key);
  const rim = new THREE.DirectionalLight(0xff2a2a, 3.4); rim.position.set(700, 200, -600); lights.add(rim);
  lights.add(new THREE.AmbientLight(0x445577, .9));

  /* nieve 3D */
  const sg = new THREE.BufferGeometry(); const sd = new Float32Array(snowCount * 4);
  for (let i = 0; i < sd.length; i++) sd[i] = Math.random();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(snowCount * 3), 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4)); sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const su = { uTime: { value: 0 }, uFly: { value: 0 }, uPx: { value: px }, uCamZ: { value: camZ }, uVis: { value: 0 }, uView: { value: new THREE.Vector2(W, H) }, uLogo: { value: new THREE.Vector4(0, 0, 200, 140) } };
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ vertexShader: SNOW_V, fragmentShader: SNOW_F, uniforms: su, transparent: true, depthWrite: false }));
  snow.frustumCulled = false; snow.renderOrder = 5; group.add(snow);

  /* niebla: 3 planos a distintas profundidades */
  const fogs = [-520, 140].map((z, i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uOff: { value: i * 3.7 }, uCol: { value: new THREE.Color(i === 0 ? 0x6d86ad : 0x9fb4d2) } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FOG_F });
    const k = (camZ - z) / camZ; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5 * k, H * 1.25 * k), m); mesh.position.z = z; mesh.renderOrder = i === 0 ? 1 : 7; group.add(mesh); return { mesh, m, z };
  });

  /* logo 3D desde el SVG recreado */
  const logo = new THREE.Group(); logo.visible = false; group.add(logo);
  const env = { tex: null };
  const loadLogo = async (renderer) => {
    const pm = new THREE.PMREMGenerator(renderer); env.tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const text = await (await fetch('img/logo.svg')).text(); const data = new SVGLoader().parse(text);
    const red = new THREE.MeshStandardMaterial({ color: 0xe10f1a, metalness: .82, roughness: .30, envMap: env.tex, envMapIntensity: 1.25 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xf2f6fb, metalness: .92, roughness: .22, envMap: env.tex, envMapIntensity: 1.4 });
    const inner = new THREE.Group();
    data.paths.forEach((path) => {
      const cls = path.userData?.node?.getAttribute?.('class') || '';
      const isStar = cls.includes('fq-star'), isLetter = cls.includes('fq-l');
      if (isLetter && path.userData?.style) path.userData.style.fillRule = 'evenodd';
      const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(path), { depth: isLetter ? 20 : isStar ? 16 : 14, bevelEnabled: !isLetter, bevelThickness: 2.2, bevelSize: .8, bevelOffset: -.8, bevelSegments: 4, curveSegments: 12 });
      const mesh = new THREE.Mesh(geo, isStar ? steel : red); mesh.userData.star = isStar; mesh.userData.letter = isLetter; inner.add(mesh);
    });
    inner.scale.y = -1; inner.position.set(-140, 95, -12); logo.add(inner); logo.userData.inner = inner; logo.visible = true;
  };

  /* paneles con casacas del cliente (cada una completa, con sombra) */
  const panels = panelImages.map((im, i) => {
    const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
    const g = new THREE.Group(); const ar = im.width / im.height;
    const main = new THREE.Mesh(new THREE.PlaneGeometry(ar, 1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .04, roughness: .55, metalness: .05, side: THREE.DoubleSide, toneMapped: false }));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(ar, 1), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: .5, alphaTest: .04 }));
    sh.position.set(.05, -.06, -.02); sh.scale.set(1.04, 1.04, 1); g.add(sh, main); g.visible = false; group.add(g); return { g, ar };
  });

  return {
    group, loadLogo, logo, su, fogs, panels,
    update({ time, p3, vel, mx, my, vis, logoIn, zone, side }) {
      group.visible = vis > 0.001;
      su.uTime.value = time; su.uFly.value += (60 + Math.abs(vel) * 90) * 0.016 * (1 + vis); su.uVis.value = vis;
      fogs.forEach((f, i) => { f.m.uniforms.uTime.value = time; const pulse = i === 0 ? .55 : i === 1 ? .22 + .55 * Math.max(0, 1 - Math.abs(logoIn - .35) * 2.2) : .12 + .12 * Math.sin(time * .3); f.m.uniforms.uAmt.value = pulse * vis; });
      // logo
      const lw = Math.min(zone.w * .82, zone.h * .8 * (280 / 190)), sc = lw / 280;
      logo.position.set(zone.x, zone.y + Math.sin(time * .9) * 7, 0);
      const li = logoIn, ease = 1 - Math.pow(1 - Math.min(1, li), 3);
      logo.scale.setScalar(sc * (.55 + .45 * ease)); logo.position.z = (1 - ease) * -520;
      logo.rotation.y = (1 - ease) * .9 + mx * .28 + Math.sin(time * .5) * .06; logo.rotation.x = -my * .16 + Math.sin(time * .4) * .03;
      logo.visible = li > .001 && !!logo.userData.inner;
      const inner = logo.userData.inner;
      if (inner) inner.children.forEach((m, i) => { if (m.userData.star) m.position.z = Math.sin(time * 1.4 + i) * 3; });
      su.uLogo.value.set(zone.x, zone.y, lw * .5, lw * .34 * (1 - 0));
      // paneles
      const sign = zone.x >= 0 ? 1 : -1;
      panels.forEach((pn, i) => {
        const a = .02 + i * .21, u = (p3 - a) / .34, on = u > 0 && u < 1 && vis > 0;
        pn.g.visible = on; if (!on) return;
        const e = u * u * (3 - 2 * u), z = -900 + e * (camZ * .74 + 900);
        const h = Math.min(zone.h * .5, 420); pn.g.scale.set(h, h, 1);
        const lane = (i % 2 ? 1 : -1) * .5;           // alterna alto/bajo para no cruzar el logo
        const x = sign * (zone.w * (.95 + .1 * (i % 2)) + e * e * W * .9);
        pn.g.position.set(x, zone.y + zone.h * .34 * lane * (1 - e * .3), z);
        pn.g.rotation.set(Math.sin(time * .6 + i) * .08, -sign * (.4 - e * .25) + mx * .1, Math.sin(time * .5 + i * 2) * .06);
        pn.g.children[1].material.opacity = Math.min(1, u * 8) * Math.min(1, (1 - u) * 6);
        pn.g.children[0].material.opacity = pn.g.children[1].material.opacity * .5;
      });
    },
    dispose() { group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); },
  };
}
