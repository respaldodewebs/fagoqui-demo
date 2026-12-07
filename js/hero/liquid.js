// ACTO 4 · La casaca se transforma con un shader líquido de desplazamiento + halo/eclipse de luz
import * as THREE from 'three';

const LQ_F = /* glsl */`
precision highp float; uniform sampler2D uA,uB; uniform float uMix,uTime,uArA,uArB,uPlaneAr,uAmt; uniform vec3 uGlow; varying vec2 vUv;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+vec2(5.2,1.3);a*=.5;}return s;}
vec4 samp(sampler2D t,vec2 uv,float ar){
  vec2 s=ar>uPlaneAr?vec2(1.,ar/uPlaneAr):vec2(uPlaneAr/ar,1.); vec2 q=(uv-.5)*s+.5;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return vec4(0.); return texture2D(t,q);
}
void main(){
  float m=uMix; float bell=sin(m*3.14159);
  float f=fbm(vUv*3.2+uTime*.25); float f2=fbm(vUv*5.+9.-uTime*.2);
  vec2 dir=vec2(f-.5,f2-.5)*2.;
  vec2 ua=vUv+dir*m*.42*bell*1.4, ub=vUv-dir*(1.-m)*.42*bell*1.4;
  vec4 a=samp(uA,ua,uArA), b=samp(uB,ub,uArB);
  float k=smoothstep(.0,1.,clamp((m-.5)*3.+.5+(f-.5)*1.6,0.,1.));
  vec4 c=mix(a,b,k);
  // ondas de luz en el cambio
  float rim=bell*smoothstep(.45,.5,abs(f-.5)+.0)*0.0;
  vec3 col=c.rgb+uGlow*bell*.22*c.a;
  gl_FragColor=vec4(col,c.a*uAmt);
}`;

export function createLiquid(images) {
  const texs = images.map((im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; });
  const ars = images.map((im) => im.width / im.height);
  const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: LQ_F, transparent: true, depthWrite: false,
    uniforms: { uA: { value: texs[0] }, uB: { value: texs[1] }, uMix: { value: 0 }, uTime: { value: 0 }, uArA: { value: ars[0] }, uArB: { value: ars[1] }, uPlaneAr: { value: 1 }, uAmt: { value: 0 }, uGlow: { value: new THREE.Color(1, 1, 1) } } });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.visible = false;
  return { mesh, mat, texs, ars,
    set(i, frac) { const j = Math.min(images.length - 1, i + 1); mat.uniforms.uA.value = texs[i]; mat.uniforms.uB.value = texs[j]; mat.uniforms.uArA.value = ars[i]; mat.uniforms.uArB.value = ars[j]; mat.uniforms.uMix.value = i === j ? 0 : frac; },
    place(zone, amt, time, mx, my) {
      mesh.visible = amt > .001; const s = Math.min(zone.w, zone.h * 1.15) * (.9 + .1 * amt); const h = zone.h * .98, w = zone.w * .98;
      mesh.scale.set(w, h, 1); mat.uniforms.uPlaneAr.value = w / h;
      mesh.position.set(zone.x + mx * 10, zone.y + Math.sin(time * .8) * 8 - my * 8, 0); mesh.rotation.y = mx * .12; mesh.rotation.x = -my * .06;
      mat.uniforms.uAmt.value = amt; mat.uniforms.uTime.value = time;
    } };
}

const HALO_F = /* glsl */`
precision highp float; uniform vec3 uColor; uniform float uAmt,uAngle; varying vec2 vUv;
void main(){
  vec2 p=vUv-.5; float r=length(p)*2.; float a=atan(p.y,p.x);
  float ring=smoothstep(.045,0.,abs(r-.80));
  float cres=pow(.5+.5*cos(a-uAngle),5.);
  float glow=exp(-r*r*2.4)*.30;
  float thin=smoothstep(.008,0.,abs(r-.9))*(.2+cres);
  vec3 c=uColor*(glow+ring*(.25+1.5*cres)+thin*.8)+vec3(1.)*ring*cres*.55;
  float fade=1.-smoothstep(.92,1.,r);
  gl_FragColor=vec4(c*uAmt*fade,1.);
}`;
export function createHalo() {
  const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: HALO_F, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(0xe10f1a) }, uAmt: { value: 1 }, uAngle: { value: 0 } } });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.renderOrder = -1;
  return { mesh, mat, place(zone, amt, time) { const s = Math.min(zone.w * 1.08, zone.h * 1.12); mesh.scale.set(s, s, 1); mesh.position.set(zone.x, zone.y, -80); mat.uniforms.uAmt.value = amt; mat.uniforms.uAngle.value = time * .35 - .6; } };
}
