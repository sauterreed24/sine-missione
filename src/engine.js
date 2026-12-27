// Renderer, frame loop, dynamic resolution and the post chain (HDR -> bloom -> shafts -> depth of field -> grade).
import * as THREE from 'three';
import { clamp, damp, lerp } from './util.js';
export const QUALITY = {
  low: { px: .9, msaa: 0, shadow: 1536, crowd: .28, bloom: 3, shafts: 0, dof: 0, dust: .4, shells: 5 },
  medium: { px: 1, msaa: 2, shadow: 2048, crowd: .6, bloom: 5, shafts: 1, dof: 1, dust: .75, shells: 9 },
  high: { px: 1.5, msaa: 4, shadow: 4096, crowd: 1, bloom: 6, shafts: 1, dof: 1, dust: 1, shells: 14 },
};
const quadVS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
class Engine {
  constructor() { this.time = 0; this.real = 0; this.timeScale = 1; this.freeze = 0; this.slow = null; this.updaters = new Set(); this.res = 1; this.ft = 16; this.fps = 60; }
  init(canvas, quality) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fsq.frustumCulled = false; this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsq);
    this.grade = { exposure: 1, lift: new THREE.Color(0, 0, 0), gain: new THREE.Color(1, 1, 1), sat: 1.05, contrast: 1.06, vignette: .32, bloom: .5, grain: .035, shafts: .0, shaftCol: new THREE.Color(1, .85, .6), hurt: 0, focus: 0, dof: 0, fade: 0, fadeCol: new THREE.Color(0, 0, 0), desat: 0 };
    this.sunPos = new THREE.Vector3(0, 1, 0);
    this.makeMats(); this.setQuality(quality); addEventListener('resize', () => this.resize()); this.resize();
  }
  setQuality(q) { this.qname = q; this.q = QUALITY[q] || QUALITY.medium; this.res = 1; if (this.rt) { this.disposeRT(); this.resize(); } }
  makeMats() {
    const mk = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadVS, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.mBright = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){ return min(texture2D(t,vUv+o*px).rgb,vec3(24.)); }
      void main(){ vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25; float l=max(c.r,max(c.g,c.b)); float k=max(l-1.05,0.); k=k/(k+.6); gl_FragColor=vec4(c*k,1.); }`);
    this.mDown = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ gl_FragColor=vec4(s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125,1.); }`);
    this.mUp = mk({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .8 } }, `varying vec2 vUv; uniform sampler2D t,b; uniform vec2 px; uniform float k; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ vec3 u=(s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/16.; gl_FragColor=vec4(texture2D(b,vUv).rgb+u*k,1.); }`);
    this.mShaft = mk({ t: { value: null }, d: { value: null }, sun: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t,d; uniform vec2 sun;
      void main(){ vec2 dir=(sun-vUv)/28.; vec2 p=vUv; float a=0.,w=1.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5); p+=dir*j; for(int i=0;i<28;i++){ float sky=step(.99999,texture2D(d,p).x); vec3 c=texture2D(t,p).rgb; a+=sky*min(dot(c,vec3(.33)),3.)*w; w*=.955; p+=dir; } gl_FragColor=vec4(vec3(a/28.),1.); }`);
    this.mOut = mk({ t: { value: null }, b: { value: null }, sh: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, exposure: { value: 1 }, lift: { value: null }, gain: { value: null }, sat: { value: 1 }, contrast: { value: 1 }, vig: { value: .3 }, bloom: { value: .5 }, grain: { value: .03 }, shK: { value: 0 }, shC: { value: null }, hurt: { value: 0 }, near: { value: .1 }, far: { value: 1000 }, focus: { value: 5 }, dof: { value: 0 }, fade: { value: 0 }, fadeC: { value: null }, desat: { value: 0 } }, `
      varying vec2 vUv; uniform sampler2D t,b,sh,d; uniform vec2 px; uniform float time,exposure,sat,contrast,vig,bloom,grain,shK,hurt,near,far,focus,dof,fade,desat; uniform vec3 lift,gain,shC,fadeC;
      float lin(float z){ z=z*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec3 agx(vec3 v){ const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
        v=m*v; v=clamp(log2(max(v,1e-8)),-12.47393,4.026069); v=(v+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
        const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return n*v; }
      void main(){
        vec3 c=texture2D(t,vUv).rgb;
        if(dof>.001){ float z=lin(texture2D(d,vUv).x); float co=clamp(abs(z-focus)/max(z,.1)*dof,0.,1.); if(z<focus) co*=.6; if(co>.03){ vec3 a=c; float w=1.; float gA=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.28; for(int i=1;i<20;i++){ float r=sqrt(float(i)/20.)*co*11.; float th=float(i)*2.39996+gA; vec2 q=vUv+vec2(cos(th),sin(th))*r*px; float zz=lin(texture2D(d,q).x); float k=step(z*.92,zz)*.95+.05; a+=min(texture2D(t,q).rgb,vec3(9.))*k; w+=k; } c=a/w; } }
        c+=texture2D(b,vUv).rgb*bloom; c+=texture2D(sh,vUv).r*shC*shK;
        c*=exposure; c=c*gain+lift*.02; vec3 o=agx(c);
        float l=dot(o,vec3(.2126,.7152,.0722)); o=mix(vec3(l),o,sat*(1.-desat)); o=(o-.5)*contrast+.5;
        vec2 v=vUv-.5; float r=dot(v,v); o*=1.-vig*smoothstep(.12,.62,r*1.35);
        o=mix(o,vec3(.42,.02,.01)*(.4+l),hurt*smoothstep(.08,.5,r));
        o+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
        o=mix(o,fadeC,fade); gl_FragColor=vec4(clamp(o,0.,1.),1.); }`);
  }
  disposeRT() { this.rt.dispose(); this.bl.forEach(x => x.dispose()); this.up.forEach(x => x.dispose()); this.srt.dispose(); this.rt = null; }
  resize() {
    const w = innerWidth || 800, h = innerHeight || 600, r = this.renderer; const px = Math.min(devicePixelRatio || 1, this.q.px * (w * h < 520000 ? 1.5 : 1));
    this.w = w; this.h = h; r.setPixelRatio(1); const W = Math.max(2, Math.round(w * px * this.res)), H = Math.max(2, Math.round(h * px * this.res)); this.W = W; this.H = H; r.setSize(W, H, false);
    if (this.rt) this.disposeRT(); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.bl = []; this.up = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < this.q.bloom && a > 4 && b > 4; i++) { this.bl.push(new THREE.WebGLRenderTarget(a, b, o)); this.up.push(new THREE.WebGLRenderTarget(a, b, o)); a >>= 1; b >>= 1; }
    this.srt = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), o);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); } this.onresize && this.onresize();
  }
  pass(m, target) { this.fsq.material = m; this.renderer.setRenderTarget(target); this.renderer.render(this.fsScene, this.fsCam); }
  setView(scene, camera) { this.scene = scene; this.camera = camera; camera.aspect = this.w / this.h; camera.updateProjectionMatrix(); }
  render() {
    const r = this.renderer, g = this.grade, cam = this.camera; r.info.reset(); if (!this.scene || r.getContext().isContextLost()) return;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam);
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.W, 1 / this.H); this.pass(this.mBright, this.bl[0]);
    for (let i = 1; i < this.bl.length; i++) { this.mDown.uniforms.t.value = this.bl[i - 1].texture; this.mDown.uniforms.px.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this.pass(this.mDown, this.bl[i]); }
    let last = this.bl[this.bl.length - 1]; for (let i = this.bl.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = last.texture; u.b.value = this.bl[i].texture; u.px.value.set(1 / last.width, 1 / last.height); this.pass(this.mUp, this.up[i]); last = this.up[i]; }
    const o = this.mOut.uniforms; let sk = 0;
    if (this.q.shafts && g.shafts > 0) { const p = this.sunPos.clone().multiplyScalar(500).add(cam.position).project(cam); const f = p.z < 1 ? clamp(1.6 - Math.max(Math.abs(p.x), Math.abs(p.y))) : 0; if (f > 0) { this.mShaft.uniforms.t.value = this.rt.texture; this.mShaft.uniforms.d.value = this.rt.depthTexture; this.mShaft.uniforms.sun.value.set(p.x * .5 + .5, p.y * .5 + .5); this.pass(this.mShaft, this.srt); sk = f * g.shafts; } }
    o.t.value = this.rt.texture; o.b.value = last.texture; o.sh.value = this.srt.texture; o.d.value = this.rt.depthTexture; o.px.value.set(1 / this.W, 1 / this.H).multiplyScalar(this.H / 900); o.time.value = this.real % 10; o.exposure.value = g.exposure; o.lift.value = g.lift; o.gain.value = g.gain; o.sat.value = g.sat; o.contrast.value = g.contrast; o.vig.value = g.vignette; o.bloom.value = g.bloom / Math.max(1, this.bl.length * .7); o.grain.value = g.grain; o.shK.value = sk; o.shC.value = g.shaftCol; o.hurt.value = g.hurt; o.near.value = cam.near; o.far.value = cam.far; o.focus.value = g.focus || 5; o.dof.value = this.q.dof ? g.dof : 0; o.fade.value = g.fade; o.fadeC.value = g.fadeCol; o.desat.value = g.desat;
    this.pass(this.mOut, null);
  }
  hitstop(s) { this.freeze = Math.max(this.freeze, s); }
  slowmo(scale, dur) { if (!this.slow || scale <= this.slow.scale) this.slow = { scale, t: dur, d: dur }; }
  start(tick) {
    let last = performance.now(); this.tick = tick;
    const loop = now => { requestAnimationFrame(loop); let dt = Math.min(.05, (now - last) / 1000); last = now; if (this.manual) return; this.step(dt); this.adapt(dt * 1000); };
    requestAnimationFrame(loop);
  }
  step(dt) {
    this.real += dt; let s = this.timeScale; if (this.slow) { this.slow.t -= dt; const k = clamp(this.slow.t / Math.min(.25, this.slow.d)); s *= lerp(1, this.slow.scale, k); if (this.slow.t <= 0) this.slow = null; }
    let g = dt * s; if (this.freeze > 0) { this.freeze -= dt; g *= .04; } this.time += g; this.tick(g, dt); this.render();
  }
  adapt(ms) { this.ft = lerp(this.ft, ms, .05); this.fps = 1000 / this.ft; if (!this.auto) return; this.acc = (this.acc || 0) + ms; if (this.acc < 2500) return; this.acc = 0; const o = this.res; if (this.ft > 21 && this.res > .55) this.res = Math.max(.55, this.res - .1); else if (this.ft < 14 && this.res < 1) this.res = Math.min(1, this.res + .05); if (o !== this.res) this.resize(); }
}
export const engine = new Engine();
