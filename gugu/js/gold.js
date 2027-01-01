// 황금 물총: 보너스 단계(스몸비 골목)를 시간 안에 빠져나가면 받고, 그 뒤로 계속 쓰는 총. 물은 기본 물총처럼 소화전에서 채운다.
// 쏘는 재미: 끊기지 않고 이어 맞힐수록 물줄기가 굵어진다(가늘게 → 굵게 → 황금 물살). 황금 물살로 끄면 그 자리에서 분수가 솟아 둘레의 연기를 걷어 낸다.
// 곧게 나가는 총이라 맞는 계산은 game.js의 fire가 기본 물총과 똑같이 하고, 여기서는 세기와 물줄기 그림, 총 모양만 맡는다. 모델은 tools/goldgun.py
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, W = G.world, H = G.haz, T3 = THREE, V3 = T3.Vector3, R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const X = G.gold = { heat: 0, lv: 0 }; let c = null, P = null, S = null;
  // 물줄기 세 단계. heat: 이어 맞힌 시간(초)이 이만큼 차면 다음 단계, dmg: 한 번에 깎는 양, thick: 굵기
  const LV = X.LV = [{ heat: 0, dmg: 12, thick: 0.05 }, { heat: 1.1, dmg: 13.5, thick: 0.085 }, { heat: 2.8, dmg: 16, thick: 0.135 }], MAX = 3.4, REST = 1.6;   // REST: 이만큼 못 맞히면 식기 시작한다
  X.W = { id: 'gold', name: '황금 물총', lux: true, cost: 0.62, cd: 0.08, dmg: LV[0].dmg, n: 1, spread: 0.012, range: 40, far: 30, knock: 2, kick: [0.02, 0.018, 0.004], thick: 0.05, pos: [0.36, -0.245, -0.74], scale: 0.8, hold: [0.13, 0.005, 0.3, 0.1], line: '이어 맞힐수록 물줄기가 굵어진다' };

  // ---------- 총: 깎은 수정 물통과 보석의 반짝임 ----------
  // 수정 물통: 여덟모로 깎아 면마다 따로 번쩍인다 [반지름, 높이, 비튼 정도]
  const CUT = [[0.01, 0, 0], [0.52, 0, 0], [0.9, 0.1, 0.5], [1, 0.3, 0], [1, 0.5, 0.5], [1, 0.7, 0], [0.9, 0.9, 0.5], [0.52, 1, 0], [0.01, 1, 0]];
  function facet(r, h, k) {
    const N = 8, p = [], at = (q, i) => { const a = (i + q[2]) / N * TAU; return [Math.cos(a) * q[0] * r * k, (0.5 + (q[1] - 0.5) * (1 - (1 - k) * 0.6)) * h, Math.sin(a) * q[0] * r * k]; };
    for (let j = 0; j + 1 < CUT.length; j++) for (let i = 0; i < N; i++) { const A = CUT[j], B = CUT[j + 1], o = A[2] === B[2] ? 0 : A[2] ? 1 : 0; p.push(...at(A, i), ...at(B, i + o), ...at(A, i + 1)); p.push(...at(A, i + 1), ...at(B, i + o), ...at(B, i + o + (o ? 1 : 1))); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); g.setAttribute('col', new T3.Float32BufferAttribute(new Float32Array(p.length / 3 * 4), 4)); return g;
  }
  const crystal = view => new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, uniforms: { lit: { value: new V3(1, 1, 1) }, warn: { value: 0 }, ...G.shared }, vertexShader: G.tank.VS, fragmentShader: `uniform vec3 lit; uniform float warn,time; varying vec3 vN,vP; ${G.GLSL_FOG}
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float d=abs(dot(n,v)), r=pow(1.-d,1.6); vec3 q=reflect(-v,n); float g=pow(max(dot(q,normalize(vec3(-.45,.8,.35))),0.),9.)+.8*pow(max(dot(q,normalize(vec3(.7,.5,.5))),0.),14.); vec3 rain=.5+.5*cos(6.283*(q.x*.9+q.y*.6+vec3(0.,.33,.67)));
      vec3 c=mix(vec3(.72,.9,1.),vec3(1.),r); c=mix(c,rain,.30)+g*.9; c=mix(c,vec3(1.,.22,.12),warn*.85); c*=clamp(lit*.7+.4,.7,1.15); gl_FragColor=vec4(${G.tank.out(view)},clamp(.10+warn*.2+r*.55+g*.85,0.,.95)); }` });
  const TANK = G.tank.GUN.gold = { r: 0.0375, h: 0.134, at: [0, 0.098, -0.058], rot: [Math.PI / 2, 0, 0], shell: crystal }; TANK.geo = k => facet(TANK.r, TANK.h, k);
  // 반짝이는 별: 보석과 왕관 끝 [x, y, z, 크기, 박자]
  const STARS = [[0.022, 0.136, 0.082, 0.05, 0], [-0.045, 0.05, -0.385, 0.06, 1.3], [0.014, -0.022, 0.37, 0.06, 2.4], [-0.02, 0.098, -0.25, 0.045, 3.1], [0.043, 0.055, -0.385, 0.05, 4.2], [-0.03, 0.118, 0.03, 0.05, 5.1]];
  let starT = null; const starTex = () => starT ||= (() => { const v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d'); x.translate(32, 32); for (const [a, l, w, o] of [[0, 31, 3.2, 1], [Math.PI / 2, 31, 3.2, 1], [Math.PI / 4, 15, 2.4, 0.7], [-Math.PI / 4, 15, 2.4, 0.7]]) { x.save(); x.rotate(a); x.fillStyle = `rgba(255,255,255,${o})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, 0, 0, -w); x.quadraticCurveTo(0, 0, l, 0); x.quadraticCurveTo(0, 0, 0, w); x.quadraticCurveTo(0, 0, -l, 0); x.fill(); x.restore(); } const g = x.createRadialGradient(0, 0, 0, 0, 0, 12); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); return new T3.CanvasTexture(v); })();
  X.dress = (a, id, view = true) => {
    a.kids = {}; a.jug = G.tank.onGun(a, 'gold', view); a.stars = STARS.map(([x, y, z, s, ph]) => { const o = new T3.Sprite(new T3.SpriteMaterial({ map: starTex(), color: 0xffedb0, transparent: true, depthWrite: false, depthTest: view, blending: T3.AdditiveBlending, opacity: 0 })); o.position.set(x, y, z); o.renderOrder = 9; a.mesh.add(o); return { o, s, ph }; });
    const f = a.free.bind(a); a.free = () => { for (const s of a.stars) s.o.material.dispose(); for (const m of a.jug.o.children) { m.geometry.dispose(); m.material.dispose(); } f(); }; return a;
  };
  X.twinkle = (a, t, k = 1) => { for (const s of a.stars) { const q = Math.max(0, Math.sin(t * 1.9 + s.ph * 1.7)) ** 6 * k; s.o.scale.setScalar(Math.max(0.001, s.s * (0.35 + q))); s.o.material.opacity = Math.min(1, q * 1.3); s.o.material.rotation = t * 0.35 + s.ph; } };
  X.load = async () => { const i = c.W.findIndex(w => w.lux); if (c.guns[i]) return; await G.gunModel('gold'); if (c.guns[i]) return; const a = X.dress(new G.Actor('gold', { view: true }), 'gold'); a.mesh.scale.setScalar(X.W.scale); a.mesh.frustumCulled = false; a.mesh.visible = false; c.vs.add(a.mesh); c.guns[i] = a; };

  // ---------- 물줄기 ----------
  const A = new V3(), B = new V3(), tmp = new V3(), side = new V3(), upv = new V3(), UP = new V3(0, 1, 0); let beam = null, coil = null, k = 0, far = 1, since = 9, cold = 9, hitN = 0, fresh = true;
  function beamInit() {
    const g = new T3.CylinderGeometry(1, 1, 1, 12, 36, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), u = { a: { value: A }, b: { value: B }, sx: { value: side }, sy: { value: upv }, k: { value: 0 }, r: { value: 0.05 }, lv: { value: 0 }, sag: { value: 0 }, ...G.shared };
    beam = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: `uniform vec3 a,b,sx,sy; uniform float r,time,lv,sag; varying vec3 vW,vN; varying float vD,vZ,vA; void main(){ float z=position.z, l=length(b-a), m=z*l; vA=atan(position.y,position.x); vZ=m;
        float w=r*(.34+.66*smoothstep(0.,1.6+lv,m))*(1.+.13*sin(m*4.2-time*46.)+.08*sin(vA*4.+m*2.6-time*30.))*(1.+.5*smoothstep(l-.5,l,m)); vec3 o=sx*position.x+sy*position.y; vN=o; vec3 p=mix(a,b,z)+o*w; p.y+=sag*4.*z*(1.-z); vW=p; vec4 e=viewMatrix*vec4(p,1.); vD=-e.z; gl_Position=projectionMatrix*e; }`,
      fragmentShader: `uniform float k,lv,time; varying vec3 vN; varying float vZ,vA; ${G.GLSL_FOG} float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
        void main(){ float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))), n=ns(vec2(vA*2.,vZ*1.6-time*42.))*.6+ns(vec2(vA*4.,vZ*3.6-time*56.))*.4; vec3 c=mix(vec3(.93,1.,1.),mix(vec3(.02,.40,.95),vec3(.22,.74,1.),n),clamp(.12+f*.5+(.62-n)*1.7,0.,1.));
          float t=step(.95-.04*lv,hs(floor(vec2(vA*3.,vZ*9.-time*70.)))); c=mix(c,vec3(1.,.86,.36),t*.85);
          gl_FragColor=vec4(fogged(c),clamp((.72+.28*n)*k+t*.3*k,0.,1.)*smoothstep(0.,.3,vZ)); }` })); beam.frustumCulled = false; beam.renderOrder = 7; beam.visible = false; c.scene.add(beam);
    // 물줄기를 감고 도는 금빛 띠. 굵어질수록 늘어난다(없음 → 한 줄 → 두 줄)
    coil = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: beam.material.vertexShader.replace('float w=r*(', 'float w=(r*1.25+.025)*('),
      fragmentShader: `uniform float k,lv,time; varying vec3 vN; varying float vZ,vA; ${G.GLSL_FOG} void main(){ float a=vA*max(1.,lv)+vZ*2.6-time*24., s=smoothstep(.72,.9,sin(a)), h=smoothstep(.93,1.,sin(a)); if(s<.02||lv<.5) discard; vec3 c=mix(vec3(.98,.66,.08),vec3(1.,.97,.72),h); gl_FragColor=vec4(c,s*k*(.55+.2*lv)*smoothstep(.1,.7,vZ)); }` })); coil.frustumCulled = false; coil.renderOrder = 7.1; coil.visible = false; c.scene.add(coil);
    // 분수 기둥 셋: 물줄기와 같은 그림을 세워서 쓴다
    for (let i = 0; i < 3; i++) { const v = { ...u, a: { value: new V3() }, b: { value: new V3() }, sx: { value: new V3(1, 0, 0) }, sy: { value: new V3(0, 0, 1) }, k: { value: 0 }, r: { value: 0.3 }, lv: { value: 2 }, sag: { value: 0 } }; cols.push({ u: v, f: null, o: [beam, coil].map(m => { const o = new T3.Mesh(g, m.material.clone()); o.material.uniforms = v; o.frustumCulled = false; o.renderOrder = m.renderOrder; o.visible = false; c.scene.add(o); return o; }) }); }
  }
  // 물이 닿은 자리까지 물줄기를 잇는다. 겨눈 곳이 움직이면 살짝 늦게 따라와 휘어진다
  X.shot = (mz, x, y, z) => { if (fresh || since > 0.25) { B.set(x, y, z); fresh = false; } tmp.set(x, y, z); X.to = [x, y, z]; since = 0; k = 1; if (X.lv) for (let i = 0; i < X.lv; i++) { const q = R(); FX.p(lerp(A.x, x, q), lerp(A.y, y, q), lerp(A.z, z, q), (R() - 0.5) * 1.6, R() * 1.4, (R() - 0.5) * 1.6, 0.35 + R() * 0.3, 0.022 + R() * 0.02, 1, 0.82 + R() * 0.15, 0.35 + R() * 0.3, 1, 0, 4); } };
  // 맞혔을 때(한 번 쏠 때마다): 달아오르고, 단계가 오르면 종소리와 함께 물줄기가 굵어진다
  X.hit = (L, dt) => {
    let on = false; for (const e of L) if (!e.legal) { on = true; if (X.lv > 1 && e.st === 'dead' && !e.fnt) { e.fnt = true; fountain(e.x, W.floorAt(e.x, e.z, e.y + 0.6), e.z); } }
    if (!on) return; cold = 0; X.heat = Math.min(MAX, X.heat + dt); const n = X.lv < 2 && X.heat >= LV[X.lv + 1].heat ? X.lv + 1 : X.lv; if (n > X.lv) { X.lv = n; c.play('crystal', n); c.buzz(n > 1 ? [20, 20, 45] : 20); ringT = 0.35; if (n > 1) c.toast('황금 물살!', 'good', 0.9); } tune();
  };
  const tune = () => { const q = LV[X.lv]; X.W.dmg = q.dmg; X.W.thick = q.thick; X.W.knock = 2 + X.lv * 0.8; };
  let ringT = 0;
  // 분수: 꺼진 자리에서 솟아 둘레의 연기 고리와 연기를 걷어 낸다
  let fts = []; const cols = [], TALL = 2.9;
  function fountain(x, y, z) { const f = { x, y, z, t: 0 }, q = cols.find(q => !q.f) || cols.reduce((a, b) => a.f.t > b.f.t ? a : b); q.f = f; q.u.a.value.set(x, y - 0.05, z); fts.push(f); if (fts.length > 4) fts.shift(); c.at(x, z, 'gush'); c.shake(0.18); wash(x, y, z, 2.2); }
  function wash(x, y, z, r) { for (const q of [...H.rings, ...H.butts, ...H.globs]) { const p = q.m.position; if (!q.back && Math.hypot(p.x - x, p.y - y - 1, p.z - z) < r + 0.5) q.dead = true; } for (const q of [...H.clouds, ...H.spits]) if (Math.hypot(q.x - x, q.z - z) < r && Math.abs(q.y - y) < 2.4) q.hp = 0; }
  function stepFts(dt) {
    for (const f of fts) { const t0 = f.t; f.t += dt; const q = Math.max(0, 1 - f.t / 0.75); if (t0 < 0.3 && f.t >= 0.3) wash(f.x, f.y, f.z, 3.2);
      for (let n = dt * 150 * q; n > 0; n--) if (R() < n) { const a = R() * TAU, s = 0.5 + R() * 1.7, g = R() < 0.3; FX.p(f.x + Math.sin(a) * 0.12, f.y + 0.1, f.z + Math.cos(a) * 0.12, Math.sin(a) * s, 5.2 + R() * 3.4 * (0.4 + q), Math.cos(a) * s, 0.75 + R() * 0.35, g ? 0.03 : 0.045 + R() * 0.06, g ? 1 : 0.62, g ? 0.86 : 0.93, g ? 0.4 : 1, 0.95, 0, 12.5); } }
    fts = fts.filter(f => f.t < 1);
    for (const q of cols) { const t = q.f ? q.f.t : 9, on = t < 0.95, h = TALL * Math.sin(Math.min(1, t / 0.95) * Math.PI) ** 0.6; for (const o of q.o) o.visible = on; if (!on) { q.f = null; continue; } q.u.b.value.copy(q.u.a.value).y += Math.max(0.2, h); q.u.k.value = Math.min(1, (0.95 - t) * 4); q.u.r.value = 0.30 + 0.14 * t; }
  }
  X.fountains = () => fts.length;

  X.init = ctx => { c = ctx; P = c.P; S = c.S; beamInit(); tune(); };
  X.clear = () => { X.heat = X.lv = 0; cold = since = 9; k = 0; fts = []; fresh = true; if (beam) beam.visible = coil.visible = false; for (const q of cols) { q.f = null; for (const o of q.o) o.visible = false; } tune(); };
  X.step = (dt, held) => {
    cold += dt; since += dt; ringT -= dt; if (cold > REST || !held) { X.heat = Math.max(0, X.heat - dt * (held ? 1.3 : 2.5)); while (X.lv && X.heat < LV[X.lv].heat - 0.35) { X.lv--; tune(); } } stepFts(dt);
  };
  // 그리기(매 프레임): 물줄기의 뿌리는 지금 총구에, 끝은 마지막으로 맞은 자리에
  const WIDE = [0.055, 0.095, 0.15]; let wide = WIDE[0];
  X.view = (g, mz, on, dt) => {
    if (g) { g.mesh.updateMatrixWorld(); const q = g.mesh.localToWorld(tmp.copy(g.tip)).project(c.vc); mz.copy(q.set(q.x, q.y, 0.5)).unproject(c.cam).sub(c.cam.position).normalize().multiplyScalar(0.95).add(c.cam.position); }   // 손에 든 총의 총구가 보이는 바로 그 자리에서 나간다
    k = clamp(k + (since < 0.13 && on ? 1 : -1) * dt * 9, 0, 1); beam.visible = k > 0.01 && !!X.to; coil.visible = beam.visible && X.lv > 0; wide = lerp(wide, WIDE[X.lv] + Math.max(0, ringT) * 0.12, 1 - Math.exp(-9 * dt)); if (!k) fresh = true;
    A.copy(mz); if (beam.visible) { B.lerp(tmp.set(...X.to), 1 - Math.exp(-26 * dt)); tmp.copy(B).sub(A); const l = tmp.length() || 1; tmp.divideScalar(l); side.crossVectors(tmp, UP).normalize(); upv.crossVectors(side, tmp); const u = beam.material.uniforms; u.k.value = k; u.r.value = wide * (0.5 + 0.5 * k); u.lv.value = X.lv; u.sag.value = Math.min(0.28, l * 0.012); }
    if (g) X.twinkle(g, G.shared.time.value, 0.75 + X.lv * 0.35);
  };
  // 조준선 둘레의 고리: 얼마나 달아올랐나(0~1)
  X.ring = () => X.heat / MAX;
})();
