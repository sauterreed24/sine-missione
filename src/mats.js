// Scanned materials in one texture array: sand, grit, beaten metal, leather, linen, wood, stone, cracked plaster. R,G = relief, B = tone.
import * as THREE from 'three';
import { engine } from './engine.js';
export const MT = { sand: 0, grit: 1, metal: 2, leather: 3, linen: 4, wood: 5, stone: 6, plaster: 7 };
const u = { value: null }; export const matU = u;
export async function loadMats(base, img) {
  const S = engine.qname === 'low' ? 512 : 1024, ims = await Promise.all(Array.from({ length: 8 }, (_, i) => img(`${base}m${i}.jpg`))), D = new Uint8Array(S * S * 4 * 8), cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true });
  ims.forEach((im, k) => { g.drawImage(im, 0, 0, S, S); D.set(g.getImageData(0, 0, S, S).data, k * S * S * 4); }); for (let i = 1; i < D.length; i += 4) D[i] = 255 - D[i]; // image rows run down, the relief's up is up
  const t = new THREE.DataArrayTexture(D, S, S, 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = S > 512 ? 8 : 2; t.needsUpdate = true; u.value = t;
}
export const MATLIB = `uniform sampler2DArray tM; vec3 mT(vec2 p,float l){ vec3 c=texture(tM,vec3(p,l)).xyz; c.xy=c.xy*2.-1.; return c; }
  vec4 m3(vec3 p,vec3 n,float s,float l){ vec3 w=max(abs(n)-.25,0.)+.0001; w/=w.x+w.y+w.z; vec3 a=mT(p.zy*s,l),b=mT(p.xz*s+.37,l),c=mT(p.xy*s+.71,l); return vec4(b.x*w.y+c.x*w.z,a.y*w.x+c.y*w.z,a.x*w.x+b.y*w.y,a.z*w.x+b.z*w.y+c.z*w.z); }
  vec3 mN(vec3 N,vec2 uv,vec2 t){ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(uv),s1=dFdy(uv); vec3 A=cross(q1,N),B=cross(N,q0),T=A*s0.x+B*s1.x,U=A*s0.y+B*s1.y; float d=max(dot(T,T),dot(U,U)); d=d==0.?0.:inversesqrt(d); return normalize(T*d*t.x+U*d*t.y+N); }\n`;
// a plain object made of one scanned material, projected from three sides
export function stuff(col, kind, o = {}) {
  const l = MT[kind], m = new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .8, vertexColors: !o.nv, side: o.side ?? THREE.DoubleSide }); m.userData.u = { tM: u }; const s0 = (o.s || 4).toFixed(2), nk = (o.n ?? .8).toFixed(2), tk = (o.t ?? 1).toFixed(2), rk = (o.r ?? .5).toFixed(2);
  m.onBeforeCompile = s => { s.uniforms.tM = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo=position; vNo=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo; uniform mat3 normalMatrix; vec4 mm;\n' + MATLIB).replace('#include <map_fragment>', `mm=m3(vPo${o.along === 'x' ? '.yxz' : ''},normalize(vNo)${o.along === 'x' ? '.yxz' : ''},${s0},${l}.);${o.along === 'x' ? 'mm.xyz=mm.yxz;' : ''} diffuseColor.rgb*=max(.12,1.+(mm.w-.5)*2.*${tk});`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness+(.5-mm.w)*${rk},.12,1.);`).replace('#include <normal_fragment_maps>', `normal=normalize(normal+normalMatrix*mm.xyz*${nk}*(gl_FrontFacing?1.:-1.));`); };
  m.customProgramCacheKey = () => ['stuff', l, s0, nk, tk, rk, o.along].join(); return m;
}
// lay a scanned surface over an existing painted material
export function grain(m, kind, o = {}) { const l = MT[kind], s0 = (o.s || 1).toFixed(2), tk = (o.t ?? .7).toFixed(2), nk = (o.n ?? .7).toFixed(2); m.onBeforeCompile = s => { s.uniforms.tM = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo=position; vNo=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo; uniform mat3 normalMatrix; vec4 mm;\n' + MATLIB).replace('#include <map_fragment>', `#include <map_fragment>\nmm=m3(vPo,normalize(vNo),${s0},${l}.); diffuseColor.rgb*=max(.25,1.+(mm.w-.5)*2.*${tk});`).replace('#include <normal_fragment_maps>', `normal=normalize(normal+normalMatrix*mm.xyz*${nk}*(gl_FrontFacing?1.:-1.));`); }; m.customProgramCacheKey = () => ['grain', l, s0, tk, nk].join(); return m; }
