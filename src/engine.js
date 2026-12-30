// Renderer, frame loop, dynamic resolution and the post chain (HDR -> bloom -> shafts -> depth of field -> grade).
import * as THREE from 'three';
import { clamp, damp, lerp } from './util.js';
export const QUALITY = {
  low: { px: .9, msaa: 0, ao: 0, shadow: 1536, crowd: .28, bloom: 3, shafts: 0, dof: 0, dust: .4, shells: 5, hair: .4, fine: 0 },
  medium: { px: 1, msaa: 2, ao: 9, shadow: 2048, crowd: .6, bloom: 5, shafts: 1, dof: 1, dust: .75, shells: 9, hair: .7, fine: 1 },
  high: { px: 1.5, msaa: 4, ao: 14, shadow: 4096, crowd: 1, bloom: 6, shafts: 1, dof: 1, dust: 1, shells: 14, hair: 1, fine: 1 },
};
const SHED = [q => { q.shafts = 0; q.dof = 0; }, q => { q.ao = Math.min(q.ao, 7); }, q => { q.msaa = Math.min(q.msaa, 2); }, (q, e) => { e.crowdK = .75; }, (q, e) => { e.res = .9; }, q => { q.ao = 0; q.fine = 0; }, (q, e) => { e.res = .8; }, (q, e) => { if (e.qname === 'low') e.res = .7; }];
export const SHEDS = SHED.length;
const quadVS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
class Engine {
  constructor() { this.time = 0; this.real = 0; this.timeScale = 1; this.freeze = 0; this.slow = null; this.updaters = new Set(); this.res = 1; this.ft = 16; this.fps = 60; this.stuck = this.fine = 0; }
  init(canvas, quality) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fsq.frustumCulled = false; this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsq);
    this.grade = { exposure: 1, lift: new THREE.Color(0, 0, 0), gain: new THREE.Color(1, 1, 1), sat: 1.05, contrast: 1.06, vignette: .32, bloom: .5, grain: .035, shafts: .0, shaftCol: new THREE.Color(1, .85, .6), hurt: 0, focus: 0, dof: 0, ao: .85, fade: 0, fadeCol: new THREE.Color(0, 0, 0), desat: 0 };
    this.sunPos = new THREE.Vector3(0, 1, 0);
    this.makeMats(); this.setQuality(quality); addEventListener('resize', () => this.resize()); this.resize();
  }
  // compiled surface shaders outlive the scene that made them, so the next fight does not build them again
  keep() { const P = this.renderer.info.programs || []; for (const p of P) if (!p.kept && P.length < 260 && !/ShaderMaterial/.test(p.type)) { p.kept = 1; p.usedTimes++; } }
  setQuality(q) { this.qname = q; this.q = { ...(QUALITY[q] || QUALITY.medium) }; this.res = 1; this.shed = 0; this.crowdK = 1; this.calmT = 0; if (this.rt) { this.disposeRT(); this.resize(); } }
  makeMats() {
    const mk = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadVS, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.mBright = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; float g=c.r+c.g+c.b; return g>=0.&&g<1e6?min(c,vec3(24.)):vec3(0.); } /* one broken pixel must never spread through the glow to the whole picture */
      void main(){ vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25; float l=max(c.r,max(c.g,c.b)); float k=max(l-1.05,0.); k=k/(k+.6); gl_FragColor=vec4(c*k,1.); }`);
    this.mDown = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ gl_FragColor=vec4(s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125,1.); }`);
    this.mUp = mk({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .8 } }, `varying vec2 vUv; uniform sampler2D t,b; uniform vec2 px; uniform float k; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ vec3 u=(s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/16.; gl_FragColor=vec4(texture2D(b,vUv).rgb+u*k,1.); }`);
    this.mShaft = mk({ t: { value: null }, d: { value: null }, sun: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t,d; uniform vec2 sun;
      void main(){ vec2 dir=(sun-vUv)/28.; vec2 p=vUv; float a=0.,w=1.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5); p+=dir*j; for(int i=0;i<28;i++){ float sky=step(.99999,texture2D(d,p).x); vec3 c=texture2D(t,p).rgb; a+=sky*min(dot(c,vec3(.33)),3.)*w; w*=.955; p+=dir; } gl_FragColor=vec4(vec3(a/28.),1.); }`);
    this.mAO = mk({ d: { value: null }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector4() }, nf: { value: new THREE.Vector2() }, N: { value: 9 }, sd: { value: new THREE.Vector3() }, cs: { value: 0 } }, `varying vec2 vUv; uniform sampler2D d; uniform vec2 px,nf; uniform vec4 pr; uniform int N; uniform vec3 sd; uniform float cs;
      float lin(vec2 u){ float z=texture2D(d,u).x*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
      vec3 P(vec2 u){ float z=lin(u); return vec3((u*2.-1.)*pr.xy*z,-z); }
      void main(){ float z=lin(vUv); if(z>42.){ gl_FragColor=vec4(1.,min(z,100.)/100.,0.,1.); return; } vec3 p=P(vUv); vec2 e=px*1.; vec3 r=P(vUv+vec2(e.x,0.))-p,l=p-P(vUv-vec2(e.x,0.)),t=P(vUv+vec2(0.,e.y))-p,b=p-P(vUv-vec2(0.,e.y)); vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b; vec3 n=normalize(cross(dx,dy));
        float R=mix(.42,1.5,smoothstep(7.,30.,z)); float sc=R/z/pr.y*.5; sc=min(sc,.16); float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.; for(int i=0;i<16;i++){ if(i>=N) break; float f=(float(i)+.5)/float(N); float a=g+float(i)*2.399963; vec2 q=vUv+vec2(cos(a)*pr.y/pr.x,sin(a))*sc*f; vec3 v=P(q)-p; float L=length(v); o+=max(0.,dot(v,n)/(L+.0001)-.10-.0012*z)*smoothstep(R*1.25,R*.25,L); } o=clamp(1.-o*2.3/float(N),0.,1.);
        float k=0.; if(cs>.5&&z<14.&&dot(n,sd)>.05){ float j=fract(g*1.37); vec3 q0=p+n*(.0035+.0012*z); for(int i=0;i<10;i++){ float s=(float(i)+.35+j*.65)/10.; vec3 q=q0+sd*s*s*.16; vec2 u=vec2(q.x/pr.x,q.y/pr.y)/(-q.z)*.5+.5; float dz=-q.z-lin(u); if(dz>.004+.0010*z&&dz<.07){ k=max(k,1.-s*s*.6); } } k*=smoothstep(.05,.30,dot(n,sd))*smoothstep(14.,8.,z); } // fine shadows the sun's map is too coarse for
        gl_FragColor=vec4(o,min(z,100.)/100.,k,1.); }`);
    this.mAB = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,vUv).rg; float a=0.,w=0.,h=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec3 s=texture2D(t,vUv+(vec2(x,y)+.5)*px).rgb; float k=max(0.,1.-abs(s.g-c.g)/(c.g*.045+.0006))+.0001; a+=s.r*k; h+=s.b*k; w+=k; } gl_FragColor=vec4(a/w,c.g,h/w,1.); }`);
    this.mOut = mk({ mv: { value: new THREE.Matrix4() }, mb: { value: 0 }, ao: { value: null }, aoK: { value: 0 }, punch: { value: 0 }, pc: { value: new THREE.Vector2(.5, .5) }, sharp: { value: .25 }, t: { value: null }, b: { value: null }, sh: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, exposure: { value: 1 }, lift: { value: null }, gain: { value: null }, sat: { value: 1 }, contrast: { value: 1 }, vig: { value: .3 }, bloom: { value: .5 }, grain: { value: .03 }, shK: { value: 0 }, shC: { value: null }, hurt: { value: 0 }, near: { value: .1 }, far: { value: 1000 }, focus: { value: 5 }, dof: { value: 0 }, fade: { value: 0 }, fadeC: { value: null }, desat: { value: 0 }, quiet: { value: 0 }, tS: { value: new THREE.Vector3(-.010, 0, .016) }, tH: { value: new THREE.Vector3(.014, .005, -.014) }, sepC: { value: new THREE.Vector3(1, 1, 1) }, rimD: { value: new THREE.Vector2() }, rimC: { value: new THREE.Vector3() }, flash: { value: 0 } }, `
      uniform vec3 tS,tH,sepC,rimC; uniform vec2 rimD; uniform float flash;
      varying vec2 vUv; uniform mat4 mv; uniform float mb; uniform sampler2D t,b,sh,d,ao; uniform vec2 px,pc; uniform float aoK,punch,sharp,time,exposure,sat,contrast,vig,bloom,grain,shK,hurt,near,far,focus,dof,fade,desat,quiet; uniform vec3 lift,gain,shC,fadeC;
      float lin(float z){ z=z*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec3 agx(vec3 v){ const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
        v=m*v; v=clamp(log2(max(v,1e-8)),-12.47393,4.026069); v=(v+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
        const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return n*v; }
      void main(){
        vec3 c=texture2D(t,vUv).rgb; if(sharp>.001){ vec3 q=min(texture2D(t,vUv+vec2(px.x,0.)).rgb,4.)+min(texture2D(t,vUv-vec2(px.x,0.)).rgb,4.)+min(texture2D(t,vUv+vec2(0.,px.y)).rgb,4.)+min(texture2D(t,vUv-vec2(0.,px.y)).rgb,4.); vec3 cc=min(c,4.); c=max(c+clamp(cc*4.-q,-.35*cc,.35*cc)*sharp,0.); }
        if(punch>.004){ vec2 v=vUv-pc; float r=dot(v,v); vec3 a=c; for(int i=1;i<8;i++){ float s=1.-punch*float(i)/8.*smoothstep(.0,.35,r); vec2 q=pc+v*s; a+=vec3(texture2D(t,pc+v*(s-punch*.05)).r,texture2D(t,q).g,texture2D(t,pc+v*(s+punch*.05)).b); } c=a/8.; }
        if(mb>.001){ float dz=texture2D(d,vUv).x,z=lin(dz); vec4 h=mv*vec4(vUv*2.-1.,dz*2.-1.,1.); vec2 v=(vUv-(h.xy/h.w*.5+.5))*mb*smoothstep(focus+.7,focus+3.5,z); float L=length(v); v*=min(1.,.045/max(L,1e-5)); if(L>.0012){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec3 a=c; float w=1.; for(int i=0;i<7;i++){ vec2 q=vUv+v*((float(i)+.5+j)/7.-.5); float k=step(focus+.7,lin(texture2D(d,q).x)); a+=min(texture2D(t,q).rgb,vec3(9.))*k; w+=k; } c=a/w; } } // the ring streaks past on a fast turn; the fighters stay sharp
        if(dof>.001){ float z=lin(texture2D(d,vUv).x); float co=clamp(abs(z-focus)/max(z,.1)*dof,0.,1.); if(z<focus) co*=.6; if(co>.03){ vec3 a=c; float w=1.; float gA=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.28; for(int i=1;i<20;i++){ float r=sqrt(float(i)/20.)*co*11.; float th=float(i)*2.39996+gA; vec2 q=vUv+vec2(cos(th),sin(th))*r*px; float zz=lin(texture2D(d,q).x); float k=step(z*.92,zz)*.95+.05; a+=min(texture2D(t,q).rgb,vec3(9.))*k; w+=k; } c=a/w; } }
        if(aoK>.001){ vec3 ax=texture2D(ao,vUv).rgb; float o=mix(1.,ax.r,aoK)*(1.-.50*ax.b); c*=mix(vec3(o),vec3(1.),vec3(.16,.05,.0)*(1.-o)); }
        float back=0.; { float z=lin(texture2D(d,vUv).x); back=smoothstep(focus+2.5,focus+17.,z)*step(z,far*.8); c*=mix(vec3(1.),sepC,back); // the ring falls away behind them
          if(rimC.x+rimC.y+rimC.z>.001&&z<focus+5.){ float e=0.,s=clamp(5./z,.6,2.2); for(int i=1;i<5;i++) e+=smoothstep(.5,1.4,lin(texture2D(d,vUv+rimD*px*float(i)*1.5*s).x)-z); e*=.25; c+=(c*1.7+.035)*rimC*e*e; } } // and the sun picks out their edges
        { float g=c.r+c.g+c.b; if(!(g>=0.&&g<1e6)) c=vec3(.02); }
        c+=texture2D(b,vUv).rgb*bloom; c+=texture2D(sh,vUv).r*shC*shK;
        c*=exposure; c=c*gain+lift*.02; vec3 o=agx(c);
        float l=dot(o,vec3(.2126,.7152,.0722)); o=mix(vec3(l),o,sat*(1.-desat)*(1.-quiet*back)); o=(o-.5)*contrast+.5; { float y=clamp(dot(o,vec3(.2126,.7152,.0722)),0.,1.); o+=mix(tS,tH,smoothstep(.10,.72,y))*4.*y*(1.-y); o+=flash*vec3(.55,.62,.72)*(.35+y); }
        vec2 v=vUv-.5; float r=dot(v,v); o*=1.-vig*smoothstep(.12,.62,r*1.35);
        o=mix(o,vec3(.42,.02,.01)*(.4+l),hurt*smoothstep(.08,.5,r));
        o+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
        o=mix(o,fadeC,fade); gl_FragColor=vec4(clamp(o,0.,1.),1.); }`);
  }
  disposeRT() { this.rt.dispose(); this.ao1?.dispose(); this.ao2?.dispose(); this.ao1 = this.ao2 = null; this.bl.forEach(x => x.dispose()); this.up.forEach(x => x.dispose()); this.srt.dispose(); this.rt = null; }
  resize() {
    const w = innerWidth || 800, h = innerHeight || 600, r = this.renderer; const px = Math.min(Math.max(devicePixelRatio || 1, this.qname === 'high' && !this.auto ? 1.25 : 1), this.q.px * (w * h < 520000 ? 1.5 : 1));
    this.w = w; this.h = h; r.setPixelRatio(1); const W = Math.max(2, Math.round(w * px * this.res)), H = Math.max(2, Math.round(h * px * this.res)); this.W = W; this.H = H; r.setSize(W, H, false);
    if (this.rt) this.disposeRT(); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.bl = []; this.up = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < this.q.bloom && a > 4 && b > 4; i++) { this.bl.push(new THREE.WebGLRenderTarget(a, b, o)); this.up.push(new THREE.WebGLRenderTarget(a, b, o)); a >>= 1; b >>= 1; }
    if (this.q.ao) { const w2 = Math.max(2, W >> 1), h2 = Math.max(2, H >> 1); this.ao1 = new THREE.WebGLRenderTarget(w2, h2, o); this.ao2 = new THREE.WebGLRenderTarget(w2, h2, o); }
    this.srt = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), o);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); } this.onresize && this.onresize();
  }
  pass(m, target) { this.fsq.material = m; this.renderer.setRenderTarget(target); this.renderer.render(this.fsScene, this.fsCam); }
  setView(scene, camera) { this.scene = scene; this.camera = camera; camera.aspect = this.w / this.h; camera.updateProjectionMatrix(); }
  render() {
    const r = this.renderer, g = this.grade, cam = this.camera; r.info.reset(); if (!this.scene || this.hold || r.getContext().isContextLost()) return;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam);
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.W, 1 / this.H); this.pass(this.mBright, this.bl[0]);
    for (let i = 1; i < this.bl.length; i++) { this.mDown.uniforms.t.value = this.bl[i - 1].texture; this.mDown.uniforms.px.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this.pass(this.mDown, this.bl[i]); }
    let last = this.bl[this.bl.length - 1]; for (let i = this.bl.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = last.texture; u.b.value = this.bl[i].texture; u.px.value.set(1 / last.width, 1 / last.height); this.pass(this.mUp, this.up[i]); last = this.up[i]; }
    const o = this.mOut.uniforms; let sk = 0; o.aoK.value = 0;
    if (this.ao1 && this.q.ao && g.ao > 0) { const u = this.mAO.uniforms, f = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; u.d.value = this.rt.depthTexture; u.px.value.set(1 / this.W, 1 / this.H); u.pr.value.set(f * cam.aspect, f, 0, 0); u.nf.value.set(cam.near, cam.far); u.N.value = this.q.ao; u.cs.value = this.q.fine && g.contact !== 0 ? 1 : 0; u.sd.value.copy(this.sunPos).transformDirection(cam.matrixWorldInverse); this.pass(this.mAO, this.ao1); this.mAB.uniforms.t.value = this.ao1.texture; this.mAB.uniforms.px.value.set(1 / this.ao1.width, 1 / this.ao1.height); this.pass(this.mAB, this.ao2); o.ao.value = this.ao2.texture; o.aoK.value = g.ao; }
    { const vp = (this.vp ||= new THREE.Matrix4()), iv = (this.iv ||= new THREE.Matrix4()), pv = (this.pv ||= new THREE.Matrix4()); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); iv.copy(vp).invert(); const cut = this.lastCam !== cam || !this.lp || this.lp.distanceToSquared(cam.position) > .8 || this.lf !== cam.fov && Math.abs(this.lf - cam.fov) > 3; o.mv.value.multiplyMatrices(pv, iv); o.mb.value = cut || !this.q.fine || this.calm || this.noBlur ? 0 : clamp((1 / 60) / Math.max(.004, this.dtr || .0166), .3, 1.4) * .6; pv.copy(vp); this.lastCam = cam; (this.lp ||= new THREE.Vector3()).copy(cam.position); this.lf = cam.fov; }
    o.punch.value = this.pk || 0; o.sharp.value = g.sharp ?? .22;
    if (this.q.shafts && g.shafts > 0) { const p = this.sunPos.clone().multiplyScalar(500).add(cam.position).project(cam); const f = p.z < 1 ? clamp(1.6 - Math.max(Math.abs(p.x), Math.abs(p.y))) : 0; if (f > 0) { this.mShaft.uniforms.t.value = this.rt.texture; this.mShaft.uniforms.d.value = this.rt.depthTexture; this.mShaft.uniforms.sun.value.set(p.x * .5 + .5, p.y * .5 + .5); this.pass(this.mShaft, this.srt); sk = f * g.shafts; } }
    o.t.value = this.rt.texture; o.b.value = last.texture; o.sh.value = this.srt.texture; o.d.value = this.rt.depthTexture; o.px.value.set(1 / this.W, 1 / this.H).multiplyScalar(this.H / 900); o.time.value = this.real % 10; o.exposure.value = g.exposure; o.lift.value = g.lift; o.gain.value = g.gain; o.sat.value = g.sat; o.contrast.value = g.contrast; o.vig.value = g.vignette; o.bloom.value = g.bloom / Math.max(1, this.bl.length * .7); o.grain.value = g.grain; o.shK.value = sk; o.shC.value = g.shaftCol; o.hurt.value = g.hurt; o.near.value = cam.near; o.far.value = cam.far; o.focus.value = g.focus || 5; o.dof.value = this.q.dof ? g.dof : 0; o.fade.value = g.fade; o.fadeC.value = g.fadeCol; o.desat.value = g.desat; o.quiet.value = g.quiet || 0; o.flash.value = this.calm ? (g.flash || 0) * .25 : g.flash || 0; if (g.tS) { o.tS.value.fromArray(g.tS); o.tH.value.fromArray(g.tH); } o.sepC.value.fromArray(g.sepC || [1, 1, 1]); { const k = g.rim || 0, v = (this.rv ||= new THREE.Vector3()).copy(this.sunPos).transformDirection(cam.matrixWorldInverse), L = Math.hypot(v.x, v.y) || 1; o.rimD.value.set(v.x / L, Math.max(.15, v.y / L)); o.rimC.value.set(g.shaftCol.r, g.shaftCol.g, g.shaftCol.b).multiplyScalar(k); }
    this.pass(this.mOut, null);
  }
  // build every program a scene needs side by side, while the loading card is up, instead of one by one at first sight
  async prep(scene, cam, rt = this.rt, max = 12000) { const r = this.renderer, o = r.getRenderTarget(); let p; r.setRenderTarget(rt); try { p = r.compileAsync(scene, cam); } catch { } r.setRenderTarget(o); if (p) await Promise.race([p, new Promise(k => setTimeout(k, max))]); }
  punch(k) { if (!this.calm) this.pk = Math.max(this.pk || 0, k); } // a short lens kick on heavy hits
  hitstop(s) { if (s >= this.freeze) this.freeze = this.frz = s; this.struck = true; }
  slowmo(scale, dur) { if (!this.slow || scale <= this.slow.scale) this.slow = { scale, t: dur, d: dur }; }
  start(tick) {
    let last = performance.now(); this.tick = tick;
    const loop = now => { requestAnimationFrame(loop); const ms = now - last, dt = Math.min(.05, ms / 1000); last = now; if (this.manual) return; this.step(dt); this.adapt(ms); };
    requestAnimationFrame(loop);
  }
  step(dt) {
    this.real += dt; this.dtr = dt; if (this.pk) this.pk = this.pk < .004 ? 0 : this.pk * Math.exp(-dt * 9); let s = this.timeScale; if (this.slow) { this.slow.t -= dt; const k = clamp(this.slow.t / Math.min(.25, this.slow.d)); s *= lerp(1, this.slow.scale, k); if (this.slow.t <= 0) this.slow = null; }
    let g = dt * s; if (this.freeze > 0) { this.freeze -= dt; g *= lerp(.32, .04, clamp((this.frz - this.freeze - dt) / .05)); } this.struck = false; /* the blow runs into the stop, it is not cut off by it */ this.time += g; this.tick(g, dt); this.render();
  }
  adapt(ms) { if (this.hold || document.hidden) { this.skipF = 4; return; } if (this.skipF > 0) { this.skipF--; return; } /* loading is not slowness */ ms = Math.min(ms, 400); this.ft = lerp(this.ft, ms, 1 - Math.exp(-ms / 330)); this.fps = 1000 / this.ft; if (!this.auto) return;
    const bare = this.shed >= SHED.length; this.stuck = bare && this.ft > 37 ? this.stuck + ms : Math.min(this.stuck, 0); this.fine = !this.shed && this.ft < 17.5 ? this.fine + ms : 0; this.acc = (this.acc || 0) + ms; if (this.acc < (this.ft > 40 ? 900 : 2500)) return; this.acc = 0;
    // a slow machine gives up the trimmings first and sharpness last; a passing hitch is made good again
    if (this.ft > 21) { this.calmT = 0; if (this.shed < SHED.length) this.trim(Math.min(SHED.length, this.shed + (this.ft > 60 ? 3 : this.ft > 40 ? 2 : 1))); } else if (this.ft < 18 && this.shed > 0 && (this.back || 0) < 4 && ++this.calmT >= 4) { this.calmT = 0; this.back = (this.back || 0) + 1; this.trim(this.shed - 1); } }
  trim(n) { const Q = QUALITY[this.qname] || QUALITY.medium, ms = this.q.msaa, rs = this.res; this.q = { ...Q }; this.res = 1; this.crowdK = 1; for (let i = 0; i < n; i++) SHED[i](this.q, this); this.shed = n; if (this.q.msaa !== ms || this.res !== rs) this.resize(); }
}
export const engine = new Engine();
