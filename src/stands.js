// The stands: real figures are dressed, seated and made to cheer once, photographed from the front with their surface
// normals, and those pictures then fill thousands of seats, lit live by each arena's own sun, awning and torches.
import * as THREE from 'three';
import { V } from './util.js';
import { engine } from './engine.js';
import { pose } from './figure.js';
import { STANCES } from './moves.js';
import { garmentMaterial } from './body.js';
import { Civic, lap } from './people.js';
export const CELL = { w: 1.24, h: 2.24, poses: 8, folk: 14, toga: 5, y0: .05 }; // metres per picture, pictures across, people down
const SIT = { hy: -.46, hz: -.22, hYaw: 0, cYaw: 0, look: 0, lf: [.15, .16, .15], rf: [.15, .13, .15], cPitch: .06, nPitch: .04, two: 0, rcurl: .5, lcurl: .5 }, STAND = { hYaw: 0, cYaw: 0, look: 0, lf: [.12, .04, .12], rf: [.12, -.03, .12], two: 0, rcurl: .5, lcurl: .5 };
const lapR = { r: [.10, -.66, .52], rd: [-.3, -.2, .9], rk: [.3, .9, .2] }, lapL = { l: [.10, -.66, .52], ld: [-.3, -.2, .9], lk: [.3, .9, .2] };
const POSE = [
  { ...SIT, ...lapR, ...lapL },
  { ...SIT, hPitch: .16, cPitch: .34, nPitch: -.22, r: [-.10, -.52, .56], rd: [-.9, 0, .4], rk: [0, .6, .8], l: [-.10, -.55, .54], ld: [-.9, 0, .4], lk: [0, .6, .8] },
  { ...SIT, ...lapL, cYaw: .35, hYaw: .1, r: [.18, -.02, .72], rd: [-.1, .3, 1], rk: [.6, .5, 0], rcurl: .25, shout: .4 },
  { ...SIT, cYaw: -.25, cRoll: .10, nPitch: .02, r: [-.12, -.12, .36], rd: [-.4, .9, .1], rk: [.2, 0, 1], l: [-.05, -.42, .42], ld: [-1, .1, 0], lk: [0, .2, 1] },
  { ...STAND, hy: -.02, cPitch: -.08, nPitch: -.10, r: [.30, .86, .22], rd: [-.1, 1, .1], rk: [.2, 0, -1], rcurl: 1.2, l: [.26, .80, .28], ld: [-.1, 1, .1], lk: [.2, 0, -1], lcurl: 1.2, shout: 1 },
  { ...STAND, hy: -.07, cPitch: .05, cYaw: .2, r: [.42, .62, .40], rd: [-.1, 1, .2], rk: [.2, 0, -1], rcurl: 1.2, l: [.20, -.15, .52], ld: [-.4, .8, .2], lk: [.2, 0, 1], lcurl: 1.2, shout: 1 },
  { ...STAND, hy: -.03, cRoll: .08, r: [.22, .90, .12], rd: [.3, 1, 0], rk: [0, .1, -1], rcurl: .1, l: [.24, -.88, .16], ld: [-.2, -.5, .8], shout: .6 },
  { ...STAND, hy: -.04, cPitch: .12, cYaw: .15, r: [.34, .16, .74], rd: [0, -1, .1], rk: [.8, .1, .5], rcurl: 1.25, l: [.20, -.55, .42], ld: [-.6, .5, .3], lcurl: 1.1, shout: 1 }];
const WOOL = '#d8d5cd', SK = ['#c89a76', '#b9825c', '#a8704a', '#8e5a3a', '#d2a684', '#5a3522'];
const FOLK = [ // the first five wear the toga and sit in the front rows
  { toga: 1, sk: 1, hair: 'caesar', hc: '#6d655c', age: .8, mass: .75 }, { toga: 1, sk: 2, hair: 'cropped', hc: '#2a1b12', age: .5, mass: .4 }, { toga: 1, sk: 4, hair: 'bald', hc: '#9a9288', age: .9, mass: .5, trim: '#5a2347' }, { toga: 1, sk: 0, hair: 'curled', hc: '#5a3a20', age: .3, mass: .35 }, { toga: 1, sk: 3, hair: 'caesar', hc: '#17100c', beard: 'full', age: .6, mass: .55 },
  { sk: 2, hair: 'curled', hc: '#1c110b', beard: 'full', mass: .4, shawl: 1 }, { sk: 1, hair: 'cropped', hc: '#3a2416', mass: .55, age: .4 }, { sk: 3, hair: 'caesar', hc: '#17100c', beard: 'full', mass: .3 },
  { sk: 5, hair: 'cropped', hc: '#0e0a08', mass: .35, shawl: 1 }, { sk: 0, hair: 'long', hc: '#6b4524', sex: 'f', mass: .35, shawl: 1 }, { sk: 1, hair: 'knot', hc: '#24150d', sex: 'f', mass: .4 },
  { sk: 4, hair: 'curled', hc: '#8a5a2c', beard: 'full', mass: .45, age: .3 }, { sk: 2, hair: 'bald', hc: '#4a4038', beard: 'full', age: .85, mass: .65, shawl: 1 }, { sk: 3, hair: 'long', hc: '#120c09', sex: 'f', mass: .3, shawl: 1 }];
const REST = pose(STANCES.relaxed, {}); let atlas = null;
// the same work in two ways: all at once, or in small steps so the loading card stays alive
export function crowdAtlas() { if (!atlas) { const g = paintFolk(); while (!g.next().done); } return atlas; }
let warming = null; export function crowdWarm() { return atlas ? null : warming ||= (async () => { const g = paintFolk(true); try { for (let s = g.next(); !s.done; s = g.next()) { if (s.value) await engine.prep(...s.value); await new Promise(k => setTimeout(k, 0)); if (atlas) break; } } finally { warming = null; } })(); }
function* paintFolk(calm) {
  const big = engine.q.crowd > .8, cw = big ? 160 : 104, ch = Math.round(cw * CELL.h / CELL.w), W = cw * CELL.poses, H = ch * CELL.folk, r = engine.renderer;
  const mk = cs => { const t = new THREE.WebGLRenderTarget(W, H, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: cs }); t.texture.anisotropy = 2; return t; }; const col = mk(THREE.SRGBColorSpace), nor = mk(THREE.NoColorSpace);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8d8680', Math.PI * 1.05)); const key = new THREE.DirectionalLight('#ffffff', .55); key.position.set(.3, 1, .6); sc.add(key);
  const cam = new THREE.OrthographicCamera(-CELL.w / 2, CELL.w / 2, CELL.h - CELL.y0, -CELL.y0, .1, 12); cam.position.set(0, 0, 5); cam.updateMatrixWorld(); const nm = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const cc = new THREE.Color(); let old, ca; const take = () => { old = r.getRenderTarget(); r.getClearColor(cc); ca = r.getClearAlpha(); r.setClearColor(0x000000, 0); }, give = () => { r.setRenderTarget(old); r.setClearColor(cc, ca); }; take(); for (const t of [col, nor]) { r.setRenderTarget(t); r.clear(); }
  const men = [], born = o => new Civic(sc, { bake: 1, toga: o.toga ? WOOL : 0, tunic: WOOL, shawl: o.shawl ? '#b7c4dc' : 0, trim: o.trim || (o.toga ? '#7d2436' : '#a89e8c'), len: o.sex === 'f' ? .84 : o.toga ? .86 : .56, look: { skin: SK[o.sk], hair: o.hair, hairCol: o.hc, beard: o.beard || 'none', sex: o.sex || 'm', mass: o.mass, soft: 1, muscle: .02, definition: 0, age: o.age ?? .5 } }, [0, 0, 0], 0); give();
  if (calm) { for (const o of FOLK) { const c = born(o); c.fig.group.visible = false; men.push(c); yield; } sc.add(new THREE.Mesh(men[0].fig.gear.garments[0]?.geometry, nm)); const x = sc.children.at(-1); yield [sc, cam, col]; sc.remove(x); }
  for (const [i, o] of FOLK.entries()) { take(); const c = men[i] || born(o); c.fig.group.visible = true;
    // on their feet first, then they sit down slowly, so the cloth settles over their knees as it would
    const f = c.fig, step = (n, T, k) => { for (let q = 0; q < n; q++) { for (let i = 0; i < f.pose.length; i++) f.pose[i] += (T[i] - f.pose[i]) * k; c.tg = f.pose.slice(); f.snap = true; c.tick(1 / 30); } }; const lp = f.addSkinned(lap(f.shape, o.toga || o.sex ? .16 : .01), garmentMaterial('toga', { col: WOOL, c2: WOOL })); f.gear.garments.push(lp); f.place(V(0, 0, 0), 0); f.snap = true; c.flap.reset(); step(6, pose(REST, POSE[4]), 1);
    [4, 5, 6, 7, 0, 1, 2, 3].forEach((k, n) => { const T = pose(REST, POSE[k]); lp.visible = n > 3; c.flap.loose = n > 3; step(n === 4 ? 26 : 7, T, n === 4 ? .16 : .5); step(1, T, 1);
      for (const [t, m] of [[col, null], [nor, nm]]) { t.viewport.set(k * cw, i * ch, cw, ch); t.scissor.set(k * cw, i * ch, cw, ch); t.scissorTest = true; r.setRenderTarget(t); sc.overrideMaterial = m; r.render(sc, cam); } });
    sc.remove(c.fig.group); c.dispose(); give(); yield; }
  nm.dispose(); atlas = { col: col.texture, nor: nor.texture }; }
export const crowdVS = `attribute vec4 iP,iC; varying vec3 vC,vW,vR,vF; varying vec2 vU; varying float vY,vFl; uniform float time,uEx,uMercy,uDeath; uniform vec4 uW[3]; float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float va=floor(iC.w),sd=fract(iC.w),s2=h1(sd+.13),s3=h1(sd+.37),s4=h1(sd+.71); float wv=0.; for(int i=0;i<3;i++){ vec4 w=uW[i]; if(w.w<=0.) continue; float dw=length(iP.xz-w.xy)-w.z*19.-1.; wv+=w.w*exp(-dw*dw*.085)*smoothstep(2.6,1.2,w.z); } float ex=clamp(uEx*1.6-s2*.85+wv*1.25,0.,1.); float up=max(step(.5,smoothstep(.35,.75,ex)),step(.97,s3)); float hot=smoothstep(.35,.75,ex);
 float mood=h1(sd*3.+floor(time*(.05+.07*s4)+s2*9.)); float k=mood<.42?0.:mood<.64?1.:mood<.78?2.:3.; float beat=time*(1.5+s2*1.1)+sd*40.; if(up>.5) k=fract(beat)<.5+.2*s3?4.:5.; if(hot<.4&&up>.5) k=6.;
 float m=max(uMercy*step(s2,.62),uDeath*step(.4,s2)); if(m>.25+.4*s4) k=uMercy*step(s2,.62)>uDeath*step(.4,s2)?6.:7.;
 vec2 d=normalize(cameraPosition.xz-iP.xz); vec3 R=vec3(d.y,0.,-d.x),F=vec3(d.x,0.,d.y); vFl=s4>.5?1.:-1.; float sc=.93+.13*s3; float bob=(sin(beat*6.2831*1.)*.5+.5)*hot*.09+min(wv,1.)*.20*(.4+s3)+(k==6.?sin(time*5.+sd*30.)*.02:0.); float lean=(sin(time*.6+sd*50.)*.018+(k==6.?sin(time*4.+sd*30.)*.06:0.))*position.y;
 float y=position.y*${CELL.h.toFixed(2)}-${CELL.y0.toFixed(2)}; vW=iP.xyz+R*(position.x*${CELL.w.toFixed(2)}*sc+lean)+F*(k>3.5?.30:.20)+vec3(0.,y*sc-.44+bob,0.); vY=y; vR=R*vFl; vF=F; vC=iC.rgb; vU=vec2((k+.5+position.x*vFl*.985)/${CELL.poses}.,(va+position.y)/${CELL.folk}.); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
export const crowdFS = rim => `varying vec3 vC,vW,vR,vF; varying vec2 vU; varying float vY,vFl; uniform sampler2D tC,tN; uniform vec3 uSun,uSky,uGnd,uFog,uBo; uniform float uFogD,uMs; uniform vec4 uT[4]; ${rim}
void main(){ vec4 t=texture2D(tC,vU); float a=t.a; if(uMs>.5){ a=clamp((a-.45)/max(fwidth(a),.001)+.5,0.,1.); if(a<.02) discard; } else if(a<.45) discard; vec3 c=t.rgb/max(t.a,.02); float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/max(hi,.001); float wool=smoothstep(.27,.17,sat)*smoothstep(.10,.22,hi); float ov=smoothstep(.02,.09,c.b-c.r); float g0=dot(c,vec3(.33)); float hh=fract(vC.r*37.+vC.g*61.+vC.b*17.); vec3 v2=hh<.25?vec3(.62,.50,.34):hh<.45?vec3(.42,.12,.07):hh<.62?vec3(.80,.72,.56):hh<.80?vec3(.17,.23,.30):vec3(.24,.28,.15); c=mix(mix(vec3(g0),c,.80),g0*mix(vC*1.5,v2*1.35,ov),max(wool,ov)); { float g1=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g1)*vec3(1.06,1.,.90),c,.92)*.88; } // undyed wool, sweat and dust; bright dye cost money
 vec4 nt=texture2D(tN,vU); vec3 q=nt.rgb/max(nt.a,.02)*2.-1.; vec3 n=normalize(vR*q.x+vec3(0.,1.,0.)*q.y+vF*max(q.z,.15)); float ao=mix(.38,1.,smoothstep(.15,1.15,vY)); vec3 l=mix(uGnd,uSky,n.y*.5+.5)*ao; l+=uBo*(.62-.38*n.y)*mix(.55,1.,ao); l+=uSun*max(0.,dot(n,uSunD)*.94+.06)*sunVis(vW)*mix(.55,1.,ao);
 for(int i=0;i<4;i++){ vec3 d=uT[i].xyz-vW; float w=dot(d,d); l+=vec3(1.,.48,.16)*uT[i].w*max(.15,dot(n,normalize(d)))/(1.+w*.05); } c*=l; float dc=length(vW-cameraPosition),f=1.-exp(-uFogD*uFogD*dc*dc); gl_FragColor=vec4(mix(c,uFog,f),a); }`;
export function seatGeo() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }
