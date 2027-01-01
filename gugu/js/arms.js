// 새 물총 셋과 던지는 스프링클러. 힘이 아니라 쓰는 행동이 서로 다르다
// 압력솥 물대포(기다렸다 한 방), 오리 욕조총(풀어 놓기), 비눗방울총(가두고 톡). 스프링클러는 총이 아니라 물폭탄처럼 던지는 물건이다(2027-01-02 DY 요청, 줍기와 단추는 game.js)
// 단계마다 정해진 총이 시작 자리 앞에 처음 놓이고(NEW), 그 뒤로는 모든 단계에서 계속 나온다(game.js의 stepOdds). 무기 번호는 game.js WEAPONS의 3부터다
// SPK: 던지는 스프링클러가 처음 나오는 단계(먹자골목)
// 모두 일회용이다: 소화전에서 채우지 못하고, 제 통(S.left[번호], 100이면 가득)을 다 쓰면 버린다
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, W = G.world, H = G.haz, T3 = THREE, V3 = T3.Vector3, R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const X = G.arms = { NEW: { 7: 3, 10: 4, 3: 5 }, SPK: 2 }; let c = null, P = null, S = null;
  // cost: 한 번에 쓰는 양(100이 한 통), far: 저절로 쏘는 거리, line: 처음 주웠을 때 한 줄, scrap: 이보다 적게 남으면 못 쏘고 버린다, tag: 남은 발 수 옆의 짧은 이름, side: 오른쪽 어깨에 멘다(pos의 x를 쓴다. tall은 세로 화면의 자리)
  X.LIST = [
    { id: 'cooker', name: '압력솥 물대포', line: '기다릴수록 세진다', tag: '압력솥', odd: true, cost: 12.5, scrap: 5, cd: 0.3, dmg: 150, n: 1, spread: 0, range: 42, far: 34, knock: 12, kick: [0.05, 0.05, 0.01], pos: [0.3, -0.23, -0.52], tall: [0.14, -0.24, -0.6], side: true, yaw: 0.2, tilt: 0.06, scale: 0.8 },
    { id: 'tub', name: '오리 욕조총', line: '오리가 찾아간다', tag: '오리', odd: true, cost: 10, cd: 0.8, dmg: 110, n: 1, spread: 0, range: 20, far: 19, knock: 6, kick: [0.08, 0.07, 0.012], pos: [0, -0.265, -0.68], scale: 0.74 },
    { id: 'bubble', name: '비눗방울총', line: '가두고 톡!', tag: '비눗방울', odd: true, cost: 0.625, cd: 0.09, dmg: 4, n: 1, spread: 0.06, range: 12, far: 11, knock: 0.3, kick: [0.008, 0.008, 0.001], pos: [0, -0.255, -0.62], scale: 0.84 },
  ];
  const tmp = new V3(), tmp2 = new V3(), m4 = new T3.Matrix4(), q4 = new T3.Quaternion(), lit = [1, 1, 1];
  const foe = e => !e.legal && e.st !== 'dead' && !e.gone, big = e => e.T.boss || e.T.mini, flat = (e, p) => Math.hypot(e.x - p.x, e.z - p.z), near = (p, x, y, z, r) => Math.hypot(p.x - x, p.y - y, p.z - z) < r;
  // 남은 양: 총마다 제 통
  const num = id => 3 + X.LIST.findIndex(w => w.id === id), left = id => S.left[num(id)], pay = (id, n) => { const i = num(id), v = S.left[i] - n; S.left[i] = v < 0.01 ? 0 : v; };
  const ang = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- 총에 붙는 부품과 물통 ----------
  const KIDS = { cooker: [['weight', 0, 0.166, -0.03]], tub: [['duck', 0, -0.005, -0.045]], bubble: [['wand', 0, 0.018, -0.236], ['fan', 0, 0.018, 0.136]] };
  X.is = id => !!KIDS[id];
  // 욕조총의 물통은 욕조다: 물이 줄면 수면이 내려가고 오리도 따라 내려간다
  function bath(a) {
    const g = new T3.BufferGeometry(), p = [0, 0, 0], ix = [], N = 28; for (let i = 0; i < N; i++) { const t = TAU * i / N, k = v => Math.sign(v) * Math.abs(v) ** (2 / 2.6); p.push(k(Math.cos(t)), 0, k(Math.sin(t))); ix.push(0, 1 + (i + 1) % N, 1 + i); } g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const m = new T3.ShaderMaterial({ side: T3.DoubleSide, uniforms: { lit: { value: new V3(1, 1, 1) }, warn: { value: 0 }, go: { value: 0 }, time: G.shared.time }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 lit; uniform float warn,go,time; varying vec2 vP; void main(){ float r=length(vP); vec3 c=mix(vec3(.16,.72,.98),vec3(.05,.48,.9),smoothstep(.2,1.,r)); float w=sin(vP.x*9.+time*3.)+sin(vP.y*16.-time*(4.+go*9.))+sin((vP.x+vP.y)*13.+time*2.3); c+=smoothstep(1.3,2.2,w)*.35; c+=smoothstep(.86,.98,r)*.35; c=mix(c,vec3(1.,.3,.2),warn*.6); gl_FragColor=vec4(c*clamp(lit*.8+.25,.6,1.15),1.); }' });
    const o = new T3.Mesh(g, m); o.frustumCulled = false; a.mesh.add(o); const q = { o, lv: 1, go: 0, y: 0, light: l => m.uniforms.lit.value.set(...l), set(lv, go, warn, sx, sz, dt) { q.lv += (lv - q.lv) * Math.min(1, dt * 12); q.go += (go - q.go) * Math.min(1, dt * 9); q.y = lerp(-0.040, 0.030, q.lv); const k = (q.y + 0.046) / 0.092; o.visible = q.lv > 0.012; o.position.set(0, q.y, 0.02); o.scale.set(lerp(0.05, 0.079, k), 1, lerp(0.136, 0.174, k)); o.rotation.set(sz * 0.16, 0, -sx * 0.22); m.uniforms.go.value = q.go; m.uniforms.warn.value = warn; } }; return q;
  }
  // 압력계 바늘(자리와 기울기는 tools/guns.py의 GAUGE). p: 0~1
  const needleG = new T3.BoxGeometry(0.0058, 0.040, 0.002).translate(0, 0.012, 0.0165), needleM = new T3.MeshBasicMaterial({ color: 0xd8281c }), gq = new T3.Quaternion(), gz = new V3(0, 0, 1), gauge = (a, p) => { a.needle.rotation.set(-0.3, -0.3, 0); a.needle.quaternion.multiply(gq.setFromAxisAngle(gz, 2.2 - 4.4 * p)); };
  // 총 하나를 꾸민다. view: 손에 든 총, 아니면 길에 놓인 총
  X.dress = (a, id, view = true) => {
    a.kids = {}; for (const [n, x, y, z, rx = 0] of KIDS[id]) { const k = new G.Actor(n, { view }); k.mesh.frustumCulled = false; k.mesh.position.set(x, y, z); k.mesh.rotation.x = rx; a.mesh.add(k.mesh); a.kids[n] = k; }
    if (id === 'cooker') { const o = a.needle = new T3.Mesh(needleG, needleM); o.position.set(-0.098, 0.112, 0.07); o.rotation.set(-0.3, -0.3, 0); o.frustumCulled = false; a.mesh.add(o); gauge(a, view ? 0 : 0.3); }
    if (id === 'tub') { a.jug = bath(a); G.tank.tipOf(a); } else a.jug = G.tank.onGun(a, id, view); const f = a.free.bind(a); a.free = () => { for (const k in a.kids) a.kids[k].free(); f(); }; return a;
  };
  X.light = a => { for (const k in a.kids) { const u = a.kids[k].u; u.lit.value.copy(a.u.lit.value); u.sunK.value = a.u.sunK.value; u.flash.value.copy(a.u.flash.value); } };
  // 쓸 총만 그때 연다
  X.load = L => Promise.all(L.filter(i => c.W[i].odd && !c.guns[i]).map(async i => { const w = c.W[i]; await G.gunModel(w.id); if (c.guns[i]) return; const a = X.dress(new G.Actor(w.id, { view: true }), w.id); a.mesh.scale.setScalar(w.scale); a.mesh.frustumCulled = false; a.mesh.visible = false; c.vs.add(a.mesh); c.guns[i] = a; }));
  // 이 단계까지 나온 총
  X.upto = s => { const o = G.ORDER; return o.slice(0, o.indexOf(s) + 1).map(k => X.NEW[k]).filter(Boolean); };

  // ---------- 여럿이 함께 쓰는 것 ----------
  // 던져 놓는 물건은 만들었다 버리지 않고 다시 쓴다. blob: 발밑 그늘의 지름
  const spare = {}; function take(n, s, blob) { const a = (spare[n] ||= []).pop() || new G.Actor(n); a.mesh.scale.setScalar(s); a.mesh.rotation.set(0, 0, 0); a.mesh.visible = true; a.mesh.userData.blob = blob; c.scene.add(a.mesh); return a; }
  function give(n, a) { a.mesh.removeFromParent(); spare[n].push(a); }
  // 얇은 벽 너머로 나가지 않게: 손 앞 몇 걸음까지 비었나
  const room = (ax, az, l, r) => Math.max(0, Math.min(l, W.ray(P.x, P.y + 0.7, P.z, ax, 0, az, l + r).t - r - 0.05));
  // 물이 터진다: 둘레를 적시고 연기를 지운다
  const ballG = new T3.SphereGeometry(1, 28, 18); let booms = [];
  const domeM = () => new T3.ShaderMaterial({ uniforms: { k: { value: 0 }, sd: { value: R() * 50 }, ...G.shared }, transparent: true, depthWrite: false, side: T3.DoubleSide,
    vertexShader: 'uniform float k,sd; varying vec3 vW,vN,vO; varying float vD; void main(){ vO=position; vec3 p=position*(1.+.09*sin(position.x*7.+sd)*sin(position.y*9.+sd*2.)*sin(position.z*8.)); vN=normalize(mat3(modelMatrix)*normal); vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vec4 e=viewMatrix*q; vD=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: `uniform float k,sd; varying vec3 vN,vO; ${G.GLSL_FOG} float hs(vec3 p){ return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5); } float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float n=ns(vO*4.+sd)*.65+ns(vO*9.+sd)*.35, h=k*1.25-.15; if(n<h) discard; float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))), e=1.-smoothstep(0.,.1,n-h); vec3 c=mix(vec3(.25,.7,1.),vec3(.95,1.,1.),clamp(f*.8+e+step(.62,n)*.35,0.,1.)); gl_FragColor=vec4(fogged(c),clamp((.07+f*.5+e*.6)*(1.-k*.5),0.,1.)); }` });
  function boom(x, y, z, r, dmg, knock, dz0 = 0) {
    const b = booms.reduce((a, b) => b.t > a.t ? b : a); b.t = 0; b.r = r; b.m.position.set(x, y + 0.3, z); b.m.scale.setScalar(0.3); b.m.material.uniforms.k.value = 0; b.m.material.uniforms.sd.value = R() * 50; b.m.visible = true;
    FX.splash(x, y + 0.3, z, 0, 1, 0, 14 + r * 4, 1.6); for (let i = 0; i < 12 * r; i++) { const a = R() * TAU, v = (1.6 + R() * 2.6) * r * 0.9; FX.p(x, y + 0.3, z, Math.sin(a) * v, 2 + R() * 4.5, Math.cos(a) * v, 0.45 + R() * 0.4, 0.07 + R() * 0.07, 0.7, 0.93, 1, 0.95, 0, 13); } FX.wet(x, y + 0.02, z, 0, 1, 0, r * 0.45);
    let n = 0; for (const e of [...c.all()]) { if (!foe(e) || e.st === 'drop') continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz), l = d || 1; if (d - e.r > r || Math.abs(e.y + e.h * 0.5 - y) > 2.6 || d > e.r + 0.6 && !W.sees(x, y + 0.5, z, e.x, e.y + e.h * 0.6, e.z)) continue; n++; e.hid = 0; c.hurt(e, dmg * (1 - 0.6 * clamp((d - e.r - 0.3) / (r - 0.3), 0, 1)) * (big(e) ? 0.8 : 1), dx / l, 0, dz / l, knock, e.x - dx / l * e.r, e.y + e.h * 0.55, e.z - dz / l * e.r, false); if (!c.alive()) return n; if (dz0 && foe(e) && !big(e) && !['bub', 'zap', 'daze'].includes(e.st)) { e.st = 'hit'; e.t = 0; e.mv = 0; e.stun = dz0; e.a.play('hit', true); } }
    wash(x, y, z, r); return n;
  }
  function wash(x, y, z, r) { for (const q of [...H.rings, ...H.butts, ...H.globs]) if (!q.back && near(q.m.position, x, y, z, r + 0.4)) q.dead = true; for (const q of [...H.clouds, ...H.spits]) if (Math.hypot(q.x - x, q.z - z) < r && Math.abs(q.y - y) < 2) q.hp = 0; }

  // ---------- 압력솥 물대포 ----------
  // 들고만 있으면 압력이 찬다. 누르는 순간 모인 만큼 나가고, 누르고 있으면 다 찼을 때 나간다
  let press = 0, rest = 0, full = false, rattle = 0, jig = 0, steamN = 0; const FULLT = 1.6, useOf = q => 2.5 + 10 * q;
  X.press = () => press; const beams = []; let steam = [];
  function beamInit() {
    const g = new T3.CylinderGeometry(1, 1, 1, 14, 24, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    for (let i = 0; i < 2; i++) { const u = { k: { value: 0 }, len: { value: 1 }, r: { value: 0.1 }, ...G.shared }, o = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: 'uniform float len,r,time; varying vec3 vW,vN; varying float vD,vZ,vA; void main(){ vec3 p=position; float z=p.z*len; vA=atan(p.y,p.x); float w=r*(.42+.58*smoothstep(0.,2.2,z))*(1.+.16*sin(z*5.-time*60.)+.1*sin(vA*5.+z*3.)); vN=normalize(mat3(modelMatrix)*vec3(p.xy,0.)); p=vec3(p.xy*w,z); vZ=z; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vec4 e=viewMatrix*q; vD=-e.z; gl_Position=projectionMatrix*e; }',
      fragmentShader: `uniform float k,len; uniform float time; varying vec3 vN; varying float vZ,vA; ${G.GLSL_FOG} float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
        void main(){ float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))), n=ns(vec2(vA*2.5,vZ*1.5-time*46.))*.6+ns(vec2(vA*5.,vZ*3.4-time*60.))*.4; vec3 c=mix(vec3(.2,.66,1.),vec3(.96,1.,1.),clamp(floor((n*1.25+f*.35)*4.)/3.,0.,1.)); gl_FragColor=vec4(fogged(c),clamp((.5+.5*n)*k*(1.-.4*f),0.,1.)*smoothstep(0.,.5,vZ)); }` })); o.visible = false; o.frustumCulled = false; o.renderOrder = 7; c.scene.add(o); beams.push({ o, u, t: 9, q: 1 }); }
    // 김: 손에 든 총과 같은 화면에 그린다
    const t = (() => { const v = document.createElement('canvas'); v.width = v.height = 32; const x = v.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(240,248,255,.5)'); g.addColorStop(1, 'rgba(240,248,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T3.CanvasTexture(v); })(), pg = new T3.PlaneGeometry(1, 1);
    for (let i = 0; i < 16; i++) { const o = new T3.Mesh(pg, new T3.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false })); o.visible = false; o.renderOrder = 9; c.vs.add(o); steam.push({ o, t: 0 }); }
  }
  function puff(g, x, y, z, up, side, s) { const o = steam[steamN++ % steam.length]; g.mesh.updateMatrixWorld(); g.mesh.localToWorld(o.o.position.set(x, y, z)); o.t = o.T = 0.35 + R() * 0.25; o.vx = side + (R() - 0.5) * 0.1; o.vy = up; o.s = s; o.o.visible = true; }
  function stepSteam(dt) { for (const q of steam) if (q.t > 0) { q.t -= dt; const k = 1 - q.t / q.T; q.o.position.x += q.vx * dt; q.o.position.y += q.vy * dt; q.o.scale.setScalar(q.s * (0.5 + k * 1.6)); q.o.material.opacity = 0.5 * (1 - k); q.o.visible = q.t > 0; } }
  function cooker(w, mz, ax, ay, az, hands) {
    const q = press, eye = c.eye, e0 = [eye.x, eye.y, eye.z]; pay('cooker', useOf(q)); if (left('cooker') < w.scrap) pay('cooker', 9); press = 0; full = false; rest = 0.25; shotQ = q;
    const h = W.ray(...e0, ax, ay, az, w.range), t = h.t, wall = h.i, n = [h.nx, h.ny, h.nz], fl = Math.hypot(ax, az) || 1e-6, wide = 0.1 + 0.16 * q, L = [];
    for (const e of c.all()) { if (e.st === 'dead' || e.gone) continue; const px = e.x - eye.x, pz = e.z - eye.z, k = (px * ax + pz * az) / (fl * fl), y = eye.y + ay * k; if (k < 0 || k > t + 0.3 || Math.abs(px * az - pz * ax) / fl > e.r * 1.15 + (e.legal ? 0 : wide) || y < e.y - (e.legal ? 0 : wide) || y > e.y + e.h * 1.04 + (e.legal ? 0 : wide)) continue; L.push({ e, k, y }); }
    L.sort((a, b) => a.k - b.k); let p = 1, got = 0, crit = false; const dmg = 10 + 140 * q ** 1.3;
    c.play('cooker', q); c.buzz(q > 0.9 ? [30, 15, 70] : 20); c.shake(0.2 + 0.75 * q); c.recoil(0.36 * q, 0.4 * q, 0.07 * q); if (!G.VOID && P.ground) { P.vx -= ax * 4.5 * q; P.vz -= az * 4.5 * q; }
    const b = beams.find(o => o.t > 1) || beams[0]; b.t = 0; b.q = 0.35 + 0.65 * q; b.o.position.copy(mz); tmp.set(eye.x + ax * t, eye.y + ay * t, eye.z + az * t); b.u.len.value = Math.max(0.5, tmp.distanceTo(mz)); b.o.lookAt(tmp); b.o.visible = true;
    // 포구 둘레로 물이 왕관처럼 튄다
    for (let i = 0, N = 8 + 30 * q; i < N; i++) { const a = TAU * i / N, u = Math.cos(a), v = Math.sin(a), s = (1.6 + R() * 2.2) * (0.5 + q), rx = -az / fl, rz = ax / fl; FX.p(mz.x + rx * u * 0.15, mz.y + v * 0.15, mz.z + rz * u * 0.15, rx * u * s + ax * 3, v * s + 0.8, rz * u * s + az * 3, 0.22 + R() * 0.22, 0.03 + R() * 0.035, 0.8, 0.96, 1, 0.95); }
    const g = c.guns[3]; if (g) for (let i = 0; i < 2 + 7 * q; i++) { const a = R() * TAU; puff(g, Math.cos(a) * 0.13, Math.sin(a) * 0.13, -0.66, Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.1 + 0.1 * q); }
    for (let i = 0; i < 10 + 26 * q; i++) { const k = R() * Math.min(t, 16); FX.p(mz.x + ax * k, mz.y + ay * k, mz.z + az * k, ax * 7 + (R() - 0.5) * 3.4, R() * 2.2, az * 7 + (R() - 0.5) * 3.4, 0.3 + R() * 0.3, 0.04 + R() * 0.06, 0.75, 0.95, 1, 0.9); }
    if (wall >= 0) { FX.splash(e0[0] + ax * t, e0[1] + ay * t, e0[2] + az * t, ...n, 8 + 16 * q, 1 + q); FX.spray(e0[0] + ax * t, e0[1] + ay * t, e0[2] + az * t, ...n); if (!W.solid[wall].glass && !W.solid[wall].hidden) FX.wet(e0[0] + ax * t, e0[1] + ay * t, e0[2] + az * t, ...n, 0.4 + 0.6 * q); }
    H.shoot(eye, ax, ay, az, t, 2 + 10 * q); c.rollShoot(ax, ay, az, t + 0.6, 1 + 5 * q); G.gear.shoot(eye, ax, ay, az, t, 1 + 3 * q);
    for (const o of L) { const e = o.e; if (e.legal) { if (o === L[0]) c.hurt(e, 1, ax, ay, az, 1, e.x, o.y, e.z, false); break; } const head = o.y > e.y + e.h * 0.76; crit = crit || head; got++; FX.splash(e.x - ax * e.r, o.y, e.z - az * e.r, -ax, 0.5, -az, 6 + 8 * q, 1.2); c.hurt(e, dmg * p, ax / fl, 0, az / fl, (3 + 9 * q) * p, e.x - ax * e.r, o.y, e.z - az * e.r, head); p *= 0.88; if (!c.alive()) return; }
    if (got) c.play(crit ? 'crit' : 'slap'); else if (wall >= 0) c.play('splat'); if (got > 1) c.pop(tmp2.set(eye.x + ax * 6, eye.y + 0.5, eye.z + az * 6), got + '마리 관통!', true);
  }
  let shotQ = 1;
  function stepCooker(dt, held) {
    for (const b of beams) if (b.t <= 1) { b.t += dt * 4.2; const k = Math.max(0, 1 - b.t); b.u.k.value = Math.min(1, k * 1.5); b.u.r.value = (0.06 + 0.22 * b.q) * (0.55 + 0.45 * Math.min(1, b.t * 5)) * (0.5 + 0.5 * k); b.o.visible = b.t <= 1; }
    rest -= dt; if (!held) { rattle = 0.2; full = false; press = Math.max(0, press - dt); return; } if (rest < 0) press = Math.min(1, press + dt / FULLT);
    if (press > 0.25 && (rattle -= dt) < 0) { rattle = lerp(0.26, 0.085, press); jig = 1; c.play('boil', press); } if (press >= 0.999 && !full) { full = true; c.play('steamw'); c.buzz(25); }
  }

  // ---------- 오리 욕조총 ----------
  // 태엽 오리가 걸어가 비둘기를 찾는다. 숨은 놈도 찾아낸다
  let ducks = [], duckUp = 1, lastDuck = 9; const MAXD = 4, WIND = 9; X.ducks = () => ducks;
  // 바닥이 없는 지도: 던진 오리가 바닥에 내려앉는 가장 센 힘(0이면 발밑에 놓는다)
  const firm = (x, z, y) => W.floorAt(x, z, y + 0.9) > y - 3.2, toss = (ax, az) => { if (!G.VOID) return 1; for (const k of [1, 0.75, 0.5, 0.25]) { const q = 0.8 + 2.9 * k; if (firm(P.x + ax * q, P.z + az * q, P.y) && firm(P.x + ax * (q + 0.7), P.z + az * (q + 0.7), P.y)) return k; } return 0; };
  // 건너편 지붕이 가까우면 그쪽으로 뛴다
  function leap(d, e) {
    const a = e ? Math.atan2(e.x - d.x, e.z - d.z) : d.dir, sx = Math.sin(a), sz = Math.cos(a); for (let l = 1.6; l <= 6.4; l += 0.4) { const x = d.x + sx * (l + 0.5), z = d.z + sz * (l + 0.5), y = W.floorAt(x, z, d.y + 1.1); if (y < d.y - 3.2 || y < -5) continue; const v = 7, T = (l + 0.5) / v; d.vx = sx * v; d.vz = sz * v; d.vy = Math.max(2.5, 8 * T + (y - d.y) / T + 0.6); d.ground = false; d.dir = a; d.fly = true; c.at(d.x, d.z, 'quack', 1); return true; } return false;
  }
  function launch(ax, az) {
    const k0 = toss(ax, az), l = k0 ? room(ax, az, 0.95 * Math.max(0.3, k0), 0.17) : 0, d = { a: take('duck', 2.9, 0.55), x: P.x + ax * l, y: P.y + 0.7, z: P.z + az * l, vx: ax * 6 * k0 + (G.VOID ? 0 : P.vx * 0.5), vz: az * 6 * k0 + (G.VOID ? 0 : P.vz * 0.5), vy: 2.4, r: 0.17, h: 0.36, t: 0, dir: Math.atan2(ax, az), ground: false, tg: null, think: 0, side: 0, sd: R() < 0.5 ? 1 : -1, f: null, q: 0.4, squash: 0 }; if (W.overlap(d.x, d.y, d.z, d.r, d.h) >= 0) { d.x = P.x; d.z = P.z; }
    ducks.push(d); duckUp = 0; lastDuck = 0; c.play('tub'); c.buzz(25);
  }
  function aimDuck(d) { let b = null, bs = 1e9; for (const e of c.all()) { if (!foe(e) || e.st === 'drop' || Math.abs(e.y - d.y) > 4.5) continue; const l = flat(e, d); if (l > 26) continue; const s = l + (ducks.some(o => o !== d && o.tg === e) && e.hp < 120 ? 7 : 0) - (e.hide ? 2 : 0) + (e.st === 'bub' ? 5 : 0) - (e === d.tg ? 1.5 : 0); if (s < bs) { bs = s; b = e; } } d.tg = b; }
  function stepDucks(dt) {
    lastDuck += dt; duckUp = Math.min(1, duckUp + (ducks.length < MAXD && left('tub') > 0 && lastDuck > 0.45 ? dt * 3.2 : 0));
    for (const d of ducks) {
      d.t += dt; d.vy -= 16 * dt; let run = 0, e = d.tg; if (e && !foe(e)) e = d.tg = null;
      if (d.ground) {
        if ((d.think -= dt) < 0) { d.think = 0.25; aimDuck(d); e = d.tg; d.way = null; if (e && !W.walkable(d.x, d.z, e.x, e.z)) { if (!d.f || d.f.D.length !== W.flow.D.length) d.f = W.field(); W.flowTo(e.x, e.z, d.f); d.way = W.flowNext(d.x, d.z, 6, d.f); } }
        const g = e ? d.way || [e.x, e.z] : null; let want = g ? Math.atan2(g[0] - d.x, g[1] - d.z) : d.dir + dt * 2.6; if ((d.side -= dt) > 0) want += d.sd * 1.2; d.dir += clamp(ang(want - d.dir), -9 * dt, 9 * dt); run = e ? 6.4 : 2.4;
        if (G.VOID && !(firm(d.x + Math.sin(d.dir) * 0.9, d.z + Math.cos(d.dir) * 0.9, d.y) && firm(d.x + d.vx * 0.1, d.z + d.vz * 0.1, d.y))) { if (e && (d.hop = (d.hop || 0) - dt) <= 0) { d.hop = 0.5; if (leap(d, e)) run = -1; } if (run >= 0) { run = 0; d.vx = d.vz = 0; d.dir += 6 * dt * d.sd; } }
        if (run >= 0) d.vx += (Math.sin(d.dir) * run - d.vx) * Math.min(1, 9 * dt), d.vz += (Math.cos(d.dir) * run - d.vz) * Math.min(1, 9 * dt);
      }
      const air = !d.ground, bump = W.move(d, dt); if (air && d.ground) { d.squash = 1; d.fly = false; if (Math.hypot(d.vx, d.vz) > 0.5) d.dir = Math.atan2(d.vx, d.vz); FX.splash(d.x, d.y + 0.05, d.z, 0, 1, 0, 5, 0.6); } if (bump && d.ground) { if (d.side < -0.3) { d.side = 0.45; d.sd = -d.sd; } if (R() < 0.3) d.vy = 3.4; }
      if ((d.q -= dt) < 0) { d.q = 0.55 + R() * 0.5; c.at(d.x, d.z, 'quack', 0.45); } d.squash = Math.max(0, d.squash - dt * 5);
      const wob = Math.sin(d.t * 15), m = d.a.mesh, s = 2.9, k = e ? clamp(1 - flat(e, d) / 3, 0, 1) : 0, sw = 1 + k * 0.12 * (0.5 + 0.5 * Math.sin(d.t * 30)); m.position.set(d.x, d.y + (d.ground ? Math.abs(wob) * 0.05 : 0), d.z); m.rotation.set(0, d.dir + Math.PI, d.ground ? wob * 0.2 : 0); if (!d.ground) m.rotation.x = -d.vy * 0.09; m.scale.set(s * sw * (1 + d.squash * 0.2), s * sw * (1 - d.squash * 0.25), s * sw); d.a.step(dt); G.lightAt(d.x, d.z, lit); d.a.u.lit.value.set(lit[0] + 0.3, lit[1] + 0.3, lit[2] + 0.3); d.a.u.flash.value.set(1, 0.95, 0.7, k > 0 && Math.sin(d.t * 30) > 0 ? 0.4 : 0);
      for (const q of [...H.rings, ...H.globs]) if (!q.back && !q.dead && Math.hypot(q.m.position.x - d.x, q.m.position.z - d.z) < 0.75 && q.m.position.y < d.y + 2.2) { q.dead = true; d.squash = 1; FX.splash(d.x, d.y + 0.6, d.z, 0, 1, 0, 5, 0.8); c.at(d.x, d.z, 'quack', 0.8); }
      if (R() < dt * 9) FX.p(d.x, d.y + 0.1, d.z, 0, 0.6, 0, 0.35, 0.05, 0.6, 0.92, 1, 0.9);
      if (d.y < -3) { d.gone = true; continue; } const hit = d.t > 0.12 && c.all().find(o => foe(o) && o.st !== 'drop' && flat(o, d) < o.r + 0.42 && d.y > o.y - 0.7 && d.y < o.y + o.h);
      if (hit || d.t > WIND) { d.gone = true; c.at(d.x, d.z, 'quack', 1); c.at(d.x, d.z, 'boom2'); c.pop(tmp.set(d.x, d.y + 1, d.z), '꽥!', true); if (flat(P, d) < 6) c.shake(0.45); const n = boom(d.x, d.y, d.z, 2.7, 110, 5, 0.9); if (!c.alive()) break; if (n > 2) c.toast('오리가 ' + n + '마리를 적셨다!', 'good', 1.3); }
    }
    for (const d of ducks) if (d.gone) give('duck', d.a); ducks = ducks.filter(d => !d.gone);
  }

  // ---------- 던지는 스프링클러 ----------
  // 떨어진 자리에서 빙글빙글 돈다. 물줄기 두 가닥이 지나갈 때마다 적신다. 들이받는 놈에게는 넘어진다
  let sps = []; const arms = [], REACH = 5.6, LIFE = 8, SPIN = TAU * 1.05, MAXS = 2, HIT = 26; X.sprinkler = () => sps[sps.length - 1] || null; X.sprinklers = () => sps;
  function armInit() {
    const pos = [], ix = [], N = 44; for (let a = 0; a < 2; a++) for (let pl = 0; pl < 2; pl++) { const b = pos.length / 3; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) pos.push(i / N, s, a + pl * 2); for (let i = 0; i < N; i++) { const k = b + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    for (let i = 0; i < MAXS; i++) { const m = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: { k: { value: 0 }, len: { value: REACH }, ...G.shared }, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: `uniform float len,time; varying vec3 vW; varying float vD,vS,vT; void main(){ float t=position.x,l=t*len,s=position.y,a=mod(position.z,2.)*3.14159-.085*l, w=.045+.1*t; vec3 f=vec3(sin(a),0.,cos(a)),r=vec3(f.z,0.,-f.x); vec3 p=f*l+vec3(0.,.42+.46*l-.108*l*l,0.); p+=(position.z>1.5?vec3(0.,1.,0.):r)*s*w; p.y+=.05*t*sin(l*5.-time*34.); vS=s; vT=t; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vec4 e=viewMatrix*q; vD=-e.z; gl_Position=projectionMatrix*e; }`,
      fragmentShader: `uniform float k,time; varying float vS,vT; ${G.GLSL_FOG} float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } void main(){ float y=vT*17.-time*22., i=floor(y), f=fract(y), q=floor(vS*1.5+9.), n=mix(hs(vec2(q,i)),hs(vec2(q,i+1.)),f*f*(3.-2.*f)), s=1.-abs(vS); vec3 c=mix(vec3(.26,.72,1.),vec3(.97,1.,1.),smoothstep(.3,.6,n*.7+s*.35)); float a=smoothstep(0.,.55,s)*(1.-smoothstep(.55,1.,vT)*.75)*mix(1.,smoothstep(.25,.6,n),vT*.8)*k; gl_FragColor=vec4(fogged(c),clamp(a,0.,1.)); }` })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; c.scene.add(m); arms.push(m); }
  }
  function spOff(s) { give('sprink', s.a); give('sprinkh', s.h); s.m.visible = false; arms.push(s.m); sps = sps.filter(q => q !== s); }
  const busy = q => c.all().some(e => foe(e) && flat(e, q) < REACH);
  // 바닥에 놓인 것(줍기 전)의 모양
  X.spkLoad = () => G.gunModel('sprink');
  X.spkProp = () => { const b = take('sprink', 5, 0.8), h = take('sprinkh', 5, 0); return { set(x, y, z, an, l) { b.mesh.position.set(x, y, z); h.mesh.position.set(x, y + 0.36, z); b.mesh.rotation.y = an * 0.4; h.mesh.rotation.y = an; for (const o of [b, h]) o.u.lit.value.set(l[0] + 0.35, l[1] + 0.35, l[2] + 0.35); }, free() { give('sprink', b); give('sprinkh', h); } }; };
  // 던진다. e: 겨눈 비둘기(그 코앞에 떨어진다). 없으면 보는 쪽 아홉 걸음 앞. 벽, 물건, 낭떠러지에 걸리면 내 쪽으로 당기고, 놓을 데가 없으면 false
  X.cast = (ax, az, e) => {
    if (e) { const d = flat(e, P) || 1; ax = (e.x - P.x) / d; az = (e.z - P.z) / d; } const top = (e ? Math.max(e.y, P.y) : P.y) + 1.3; let l = e ? Math.max(1.4, flat(e, P) - e.r - 0.9) : Math.min(9, W.ray(P.x, P.y + 0.9, P.z, ax, 0, az, 10).t - 0.5), x = 0, y = 0, z = 0;
    for (; l > 0.5; l -= 0.4) { x = P.x + ax * l; z = P.z + az * l; y = W.floorAt(x, z, top); if (y > -5 && W.overlap(x, y + 0.03, z, 0.25, 0.5) < 0) break; } if (e && Math.abs(y - e.y) > 1.9) for (const o of [e.r + 0.6, 0.3, 0, -e.r - 0.6]) { const q = flat(e, P) - o, u = P.x + ax * q, v = P.z + az * q, f = W.floorAt(u, v, e.y + 1.3); if (Math.abs(f - e.y) < 1.9 && W.overlap(u, f + 0.03, v, 0.25, 0.5) < 0) { l = q; x = u; y = f; z = v; break; } }   // 높은 자리 끝에 선 비둘기에게는 그 자리 위에 놓는다
    if (l <= 0.5) { x = P.x; z = P.z; y = W.floorAt(x, z, P.y + 0.3); if (y < -5) return false; l = 0.5; }
    while (sps.length >= MAXS) spOff(sps.find(q => q.st === 'off') || sps.find(q => !busy(q)) || sps[0]); const b = take('sprink', 5, 0.8), h = take('sprinkh', 5, 0), m = arms.pop(); m.visible = false;
    sps.push({ a: b, h, m, st: 'fly', t: 0, T: clamp(l / 13, 0.28, 1.2), up: 0.5 + l * 0.09, x0: P.x + ax * 0.5, y0: P.y + 1.4, z0: P.z + az * 0.5, x, y, z, an: Math.atan2(-ax, -az), k: 0, tk: 0, n: 0, fall: 0 }); c.play('spring'); c.buzz(20); return true;
  };
  function stepSpring(s, dt) {
    const armM = s.m, mb = s.a.mesh, mh = s.h.mesh; s.t += dt; G.lightAt(s.x, s.z, lit); for (const o of [s.a, s.h]) { o.u.lit.value.set(lit[0] + 0.25, lit[1] + 0.25, lit[2] + 0.25); o.step(dt); }
    if (s.st === 'fly') { const k = Math.min(1, s.t / s.T), y = lerp(s.y0, s.y, k) + Math.sin(k * Math.PI) * s.up; mb.position.set(lerp(s.x0, s.x, k), y, lerp(s.z0, s.z, k)); if (R() < 0.6) FX.p(mb.position.x, mb.position.y, mb.position.z, 0, 0, 0, 0.3, 0.05, 0.75, 0.9, 1, 0.8, 0, 6); mb.rotation.x = (1 - k) * 9; mh.position.copy(mb.position); mh.position.y += 0.36; mh.visible = k > 0.99; if (k >= 1) { s.st = 'on'; s.t = 0; mb.rotation.x = 0; c.at(s.x, s.z, 'clunk'); FX.splash(s.x, s.y + 0.1, s.z, 0, 1, 0, 8, 0.8); } return; }
    const on = s.st === 'on', was = s.an; s.k = clamp(s.k + (on ? dt * 3 : -dt * 4), 0, 1); s.an += SPIN * dt * s.k; mb.position.set(s.x, s.y, s.z); mh.position.set(s.x, s.y + 0.36, s.z); mh.rotation.y = s.an;
    armM.visible = s.k > 0.05; armM.position.set(s.x, s.y, s.z); armM.rotation.y = s.an; armM.material.uniforms.k.value = s.k; armM.material.uniforms.len.value = REACH * (0.35 + 0.65 * s.k);
    if (!on) { s.fall += dt; if (s.down) { mb.rotation.z = Math.min(1.5, s.fall * 7); mh.position.set(s.x - Math.sin(mb.rotation.z) * 0.36, s.y + Math.cos(mb.rotation.z) * 0.36 + 0.06, s.z); mh.rotation.z = mb.rotation.z; } const q = clamp((1.1 - s.fall) * 4, 0, 1); mb.scale.setScalar(5 * q); mh.scale.setScalar(5 * q); if (s.fall > 1.1) spOff(s); return; }
    for (const o of [0, Math.PI]) { const a = s.an + o - 0.085 * REACH * 0.9, l = REACH * (0.85 + R() * 0.15), x = s.x + Math.sin(a) * l, z = s.z + Math.cos(a) * l; if (R() < 0.75) FX.p(x, s.y + 0.15, z, Math.sin(a) * 1.5 + R() - 0.5, 1 + R() * 1.6, Math.cos(a) * 1.5 + R() - 0.5, 0.3, 0.06, 0.8, 0.96, 1, 0.9); if (R() < 0.12) FX.wet(x, s.y + 0.02, z, 0, 1, 0, 0.3); }
    if ((s.tk -= dt) < 0) { s.tk = 0.16; c.at(s.x, s.z, 'sprk', s.n++ & 1 ? 0.7 : 1); }
    // 물줄기가 이번 프레임에 지나간 쪽에 있나
    const sweep = s.an - was, cross = (x, z, l, w) => { const b = Math.atan2(x - s.x, z - s.z) + 0.085 * l - was; return ((b + w) % Math.PI + Math.PI) % Math.PI < sweep + w; };
    for (const e of [...c.all()]) {
      if (!foe(e) || e.st === 'drop' || Math.abs(e.y - s.y) > 1.9) continue; const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz) || 0.01;
      if (d < e.r + 0.55 && (e.st === 'lunge' || e.T.boss && e.st !== 'daze')) { s.st = 'off'; s.down = true; c.at(s.x, s.z, 'clang'); c.pop(tmp.set(s.x, s.y + 1, s.z), '와당탕!', true); const trip = !(e.trip > S.time); boom(s.x, s.y, s.z, 1.5, 45, 3); if (trip && foe(e) && c.alive()) { e.trip = S.time + 6; c.daze(e, 1.3); } return; }
      if (d - e.r > REACH || !cross(e.x, e.z, d, 0) || !W.sees(s.x, s.y + 0.5, s.z, e.x, e.y + e.h * 0.5, e.z)) continue; c.hurt(e, HIT, dx / d, 0, dz / d, 1.5, e.x - dx / d * e.r, e.y + Math.min(e.h * 0.6, 0.9), e.z - dz / d * e.r, false); c.at(e.x, e.z, 'splat'); if (!c.alive()) return;
    }
    for (const r of [...H.rings, ...H.butts, ...H.globs]) if (!r.back) { const p = r.m.position, d = Math.hypot(p.x - s.x, p.z - s.z); if (d < REACH && p.y < s.y + 2.4 && cross(p.x, p.z, d, 0.12)) r.dead = true; } for (const q of [...H.clouds, ...H.spits]) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < REACH && Math.abs(q.y - s.y) < 1.2 && cross(q.x, q.z, d, 0)) q.hp -= 2; }
    c.rollNear(s.x, s.z, REACH - 1.5, 2.2 * dt, -2); if (s.t > LIFE) { s.st = 'off'; c.at(s.x, s.z, 'drip'); }
  }

  // ---------- 비눗방울총 ----------
  // 여러 번 맞으면 방울에 갇혀 떠오른다. 터뜨리면 곁의 방울도 줄줄이 터진다
  let bubs = [], ballI = null, chainN = 0, chainT = 0; const BN = 72, HOLD = 4.8; X.bubs = () => bubs;
  function bubInit() {
    ballI = new T3.InstancedMesh(new T3.SphereGeometry(1, 18, 12), new T3.ShaderMaterial({ uniforms: { ...G.shared }, transparent: true, depthWrite: false,
      vertexShader: 'uniform float time; varying vec3 vW,vN; varying float vD,vI; void main(){ vec3 p=position; vI=instanceMatrix[3].x+instanceMatrix[3].z; p*=1.+.05*sin(time*7.+p.y*4.+vI*3.); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }',
      fragmentShader: `uniform float time; varying vec3 vN; varying float vI; ${G.GLSL_FOG} void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float f=1.-max(dot(n,v),0.); vec3 r=.55+.45*cos(6.2832*(f*1.3+n.y*.35+time*.12+vec3(0.,.33,.67))); vec3 c=mix(vec3(.9,.97,1.),r*1.15+.12,smoothstep(.15,.8,f)); float s=smoothstep(.93,.97,dot(n,normalize(v+vec3(-.5,.9,.1))))+.7*smoothstep(.96,.985,dot(n,normalize(v+vec3(.7,-.5,.2)))); gl_FragColor=vec4(fogged(c)+s,clamp(.12+pow(f,2.)*.85+s,0.,.95)); }` }), BN); ballI.frustumCulled = false; ballI.renderOrder = 8; ballI.count = 0; c.scene.add(ballI);
  }
  const need = e => big(e) ? 8 : clamp(Math.ceil(e.T.hp / 34), 3, 8);
  function blow(mz, ax, ay, az, a) {
    const v = 16 + R() * 2, s = 0.11, e = c.eye, q = [mz.x + ax * 0.25, mz.y + 0.06, mz.z + az * 0.25], d = q.map((k, i) => k - [e.x, e.y, e.z][i]), l = Math.hypot(...d), k = Math.max(0, Math.min(l, W.ray(e.x, e.y, e.z, d[0] / l, d[1] / l, d[2] / l, l + 0.1).t - 0.1)) / l; bubs.push({ x: e.x + d[0] * k, y: e.y + d[1] * k, z: e.z + d[2] * k, vx: ax * v + (R() - 0.5) * s * v + P.vx * 0.4, vy: ay * v + (R() - 0.4) * s * v * 0.6, vz: az * v + (R() - 0.5) * s * v + P.vz * 0.4, r: 0.09 + R() * 0.09, t: 0, T: 1.45 + R() * 0.4, to: a && a[3], w: R() * 9 }); c.play('bubble');
  }
  function burst(x, y, z, r) { for (let i = 0; i < 4 + r * 14; i++) { const a = R() * TAU, b = R() * 2 - 1, k = Math.sqrt(1 - b * b), h = R(); FX.p(x + Math.sin(a) * k * r, y + b * r, z + Math.cos(a) * k * r, Math.sin(a) * k * 2.5, b * 2.5 + 0.5, Math.cos(a) * k * 2.5, 0.25 + R() * 0.2, 0.03 + r * 0.03, h < 0.4 ? 1 : 0.6, h < 0.4 ? 0.75 : 0.95, 1, 0.9, 0, 5); } }
  function touch(e, b) {
    b.gone = true; burst(b.x, b.y, b.z, b.r); const l = Math.hypot(b.vx, b.vz) || 1, dx = b.vx / l, dz = b.vz / l; if (e.st === 'bub') { if (e.t > 0.5) X.pop(e); return; }
    e.slow = S.time + 0.8; c.hurt(e, 5, dx, 0, dz, 0.25, b.x, b.y, b.z, false); if (!foe(e) || !big(e) && (e.st === 'drop' || e.st === 'zap') || !c.alive()) return; e.soap = S.time - (e.soapT ?? -9) > 2.5 ? 1 : (e.soap || 0) + 1; e.soapT = S.time; if (e.soap >= need(e)) big(e) ? lather(e, dx, dz) : wrap(e);
  }
  // 두목은 커서 안 갇힌다. 대신 거품이 잔뜩 붙었다가 한꺼번에 터진다
  function lather(e, dx, dz) { e.soap = 0; for (let i = 0; i < 6; i++) burst(e.x + (R() - 0.5) * e.r * 2, e.y + e.h * (0.3 + R() * 0.6), e.z + (R() - 0.5) * e.r * 2, 0.28); c.at(e.x, e.z, 'bubpop', 1.1); c.pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '팡!', true); c.hurt(e, 80, dx, 0, dz, 1, e.x - dx * e.r, e.y + e.h * 0.55, e.z - dz * e.r, false); }
  function wrap(e) { e.soap = 0; Object.assign(e, { st: 'bub', t: 0, mv: 0, hid: 0, by: e.y, vx: 0, vz: 0, vy: 2, bd: 1, bw: R() * 9, stun: 0 }); e.a.play('run', true); c.at(e.x, e.z, 'bubin'); c.pop(tmp.set(e.x, e.y + e.h + 0.5, e.z), '쏙!', false); }
  const ballR = e => Math.max(0.62, e.h * 0.56), ballY = e => e.y + e.h * 0.5;
  // 갇힌 비둘기: 떠올라 버둥거리며 조금씩 밀려난다(같은 높이의 바닥 위에서만). 오래 두면 빠져나온다
  X.float = (e, dt) => {
    e.bd = Math.max(0, e.bd - dt * 4); const top = e.by + 0.95 + Math.sin(e.t * 2 + e.bw) * 0.14, dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * 2.5), fl = W.floorAt(e.x + dx / d * 0.9, e.z + dz / d * 0.9, e.by + 1), go = d < 6 && Math.abs(fl - e.by) < 1 ? 0.5 : 0; e.vy += ((top - e.y) * 3.2 - e.vy) * Math.min(1, dt * 7); e.vx += (dx / d * go - e.vx) * k; e.vz += (dz / d * go - e.vz) * k; W.move(e, dt); e.ground = false; e.x = clamp(e.x, 1.3, G.SIZE[0] - 1.3); e.z = clamp(e.z, 1.3, G.SIZE[1] - 1.3); e.yaw += dt * 1.5; e.a.play('run');
    if (d < e.r + 0.95 && Math.abs(e.y - P.y) < 1.6 && e.t > 0.3) return X.pop(e); if (e.t > HOLD) { e.st = 'daze'; e.t = 0; e.dz = 0.5; burst(e.x, ballY(e), e.z, ballR(e)); c.at(e.x, e.z, 'bubpop', 0.8); c.pop(tmp.set(e.x, e.y + e.h + 0.4, e.z), '빠져나왔다!', false); }
  };
  // 물이든 대걸레든 손이든 건드리면 터진다. 줄줄이 터질수록 세진다
  X.pop = (e, n = 0) => {
    if (e.st !== 'bub') return false; const x = e.x, y = ballY(e), z = e.z, r = ballR(e), dx = x - P.x, dz = z - P.z, l = Math.hypot(dx, dz) || 1; e.st = 'hit'; e.t = 0; e.stun = 0.3; e.vy = 0.5; burst(x, y, z, r); FX.splash(x, y, z, 0, 0.4, 0, 12, 1.2); c.at(x, z, 'bubpop', 1 + Math.min(n, 6) * 0.13); wash(x, y, z, 2.2); chainN = chainT > 0 ? chainN + 1 : 1; chainT = 0.6; c.pop(tmp.set(x, y + r + 0.3, z), chainN > 1 ? '톡! x' + chainN : '톡!', true); if (chainN === 3) c.toast('줄줄이 톡톡톡!', 'good', 1.4);
    c.hurt(e, Math.max(95, e.T.hp * 0.8) + 15 * n, dx / l, 0, dz / l, 3, x, y, z, false); if (!c.alive()) return true; if (foe(e)) { c.daze(e, 1.6); }
    for (const o of c.all()) if (o !== e && foe(o)) { const d = flat(o, { x, z }); if (o.st === 'bub') { if (d < 3.6 && !o.bp) { o.bp = true; c.later(0.12, () => { o.bp = false; if (foe(o)) X.pop(o, n + 1); }); } } else if (d < 2 && Math.abs(o.y - e.y) < 2 && o.st !== 'drop') { const q = d || 1; c.hurt(o, 24, (o.x - x) / q, 0, (o.z - z) / q, 3, o.x, o.y + o.h * 0.6, o.z, false); if (!c.alive()) return true; } } return true;
  };
  function stepBubs(dt) {
    if (chainT > 0) chainT -= dt; let i = 0; const put = (x, y, z, r) => { if (i < BN) ballI.setMatrixAt(i++, m4.compose(tmp.set(x, y, z), q4.identity(), tmp2.set(r, r, r))); };
    for (const b of bubs) {
      b.t += dt; const k = Math.exp(-1.25 * dt); b.vx *= k; b.vz *= k; b.vy = b.vy * k + 0.25 * dt; const e = b.to; if (e && foe(e)) { const x = e.x - b.x, y = e.y + e.h * 0.55 - b.y, z = e.z - b.z, d = Math.hypot(x, y, z) || 1, v = Math.hypot(b.vx, b.vy, b.vz), s = Math.min(1, dt * 2.6); if (d < 5) { b.vx += (x / d * v - b.vx) * s; b.vy += (y / d * v - b.vy) * s; b.vz += (z / d * v - b.vz) * s; } }
      const mx = (b.vx + Math.sin(b.t * 9 + b.w) * 0.25) * dt, my = (b.vy + Math.sin(b.t * 7 + b.w) * 0.2) * dt, mz = b.vz * dt, ml = Math.hypot(mx, my, mz) || 1e-6, far = W.ray(b.x, b.y, b.z, mx / ml, my / ml, mz / ml, ml), f = far.i >= 0 ? Math.max(0, far.t - 0.03) / ml : 1; b.x += mx * f; b.y += my * f; b.z += mz * f; if (b.t > b.T || far.i >= 0 || W.overlap(b.x, b.y - 0.04, b.z, 0.05, 0.08) >= 0) { b.gone = true; burst(b.x, b.y, b.z, b.r); continue; }
      for (const r of [...H.rings, ...H.butts, ...H.globs]) if (!r.back && !r.dead && near(r.m.position, b.x, b.y, b.z, 0.42 * (r.big > 1 ? r.big : 1) + b.r)) { r.dead = b.gone = true; c.at(b.x, b.z, 'bubpop', 1.3); break; } if (b.gone) { burst(b.x, b.y, b.z, b.r); continue; }
      for (const q of H.clouds) if (b.cl !== q && Math.hypot(q.x - b.x, q.z - b.z) < q.r * 0.8 && b.y > q.y - 0.3 && b.y < q.y + 1.8) { b.cl = q; q.hp -= 2; }   // 방울은 바닥 연기를 씻으며 지나간다
      const o = b.t > 0.04 && c.all().find(o => foe(o) && flat(o, b) < (o.st === 'bub' ? ballR(o) : o.r) + b.r + 0.12 && b.y > o.y - 0.3 && b.y < o.y + o.h + 0.25); if (o) { touch(o, b); if (!c.alive()) return; continue; } put(b.x, b.y, b.z, b.r * Math.min(1, 0.4 + b.t * 6));
    } bubs = bubs.filter(b => !b.gone);
    for (const e of c.all()) if (e.st === 'bub') { const r = ballR(e) * (1 + 0.25 * Math.sin(e.bd * 9) * e.bd) * Math.min(1, 0.3 + e.t * 5), late = e.t > HOLD - 1 ? 1 + Math.sin(e.t * 34) * 0.05 : 1; put(e.x, ballY(e), e.z, r * late); }
    ballI.count = i; ballI.instanceMatrix.needsUpdate = true;
  }

  // ---------- 게임과 잇기 ----------
  X.init = ctx => { c = ctx; P = c.P; S = c.S; beamInit(); armInit(); bubInit(); for (let i = 0; i < 4; i++) { const m = new T3.Mesh(ballG, domeM()); m.visible = false; m.renderOrder = 8; c.scene.add(m); booms.push({ m, t: 9 + i, r: 1 }); } };
  X.fire = (w, mz, lock) => { const f = c.fwd; let [x, y, z] = lock || [f.x, f.y, f.z]; if (w.id === 'cooker') return cooker(w, mz, x, y, z); pay(w.id, w.cost); if (w.id === 'bubble') return blow(mz, x, y, z, lock); const l = Math.hypot(x, z) || 1; launch(x / l, z / l); };
  // 지금 쏘지 말고 기다려야 하나. edge: 방금 누른 것
  X.wait = (w, auto, edge, lock) => {
    if (w.id === 'tub') return ducks.length >= MAXD; if (w.id !== 'cooker') return false; let n = edge ? 0.1 : 1;
    if (auto) { const e = lock && lock[3]; n = Math.min(n, !e ? 0.2 : lock[4] < 5 ? e.st === 'lunge' || e.st === 'wind' ? 0.35 : 0.6 : 1); } const no = press < n - 0.001; if (no && edge) c.play('boil', 0.15); return no;
  };
  // 저절로 쏘기. true/false면 그대로 따르고, undefined면 보통 총처럼 정한다
  X.auto = (w, a) => {
    if (w.id === 'tub') { if (lastDuck < 0.85) return false; let n = 0, ok = !!(a && a[3] && a[4] < w.far); for (const e of c.all()) if (foe(e) && e.st !== 'drop' && flat(e, P) < (e.hide ? 13 : 20)) { n++; if (e.hide) ok = true; } return ok && n > ducks.length && !(G.VOID && a && a[4] > 9 && toss(a[0], a[2]) < 0.3); }
    if (w.id === 'cooker' && !(a && a[3])) return false; if (w.id === 'bubble' && a && (a[5] || !a[3] && a[4] > 5)) return false;   // 일회용이라 비둘기에게 아껴 쓴다
  };
  // 겨눌 때: 막 가둔 비둘기보다 아직 안 갇힌 놈이 먼저다
  X.skip = (w, e) => w.id === 'bubble' && e.st === 'bub' ? e.t < 0.55 ? 9 : 0.35 : 0;
  X.step = dt => {
    stepCooker(dt, c.W[S.w].id === 'cooker' && c.ready() && left('cooker') > 0); stepDucks(dt); if (!c.alive()) return; for (const s of [...sps]) { stepSpring(s, dt); if (!c.alive()) return; } stepBubs(dt);
    for (const b of booms) if (b.m.visible) { b.t += dt; const k = Math.min(1, b.t / 0.34); b.m.scale.setScalar(0.3 + (1 - (1 - k) ** 2) * b.r * 0.95); b.m.material.uniforms.k.value = k; if (k >= 1) b.m.visible = false; }
  };
  X.clear = () => { for (const d of ducks) give('duck', d.a); ducks = []; for (const s of [...sps]) spOff(s); bubs = []; if (ballI) ballI.count = 0; for (const b of booms) b.m.visible = false; for (const b of beams) { b.t = 9; b.o.visible = false; } press = 0; full = false; rest = 0; duckUp = 1; lastDuck = 9; chainT = 0; };
  // 손에 든 총의 움직임
  let wandV = 0, wand = 0;
  X.view = (g, w, dt, since) => {
    const k = g.kids; stepSteam(dt); if (!w.odd) return; X.light(g); jig = Math.max(0, jig - dt * 9);
    if (w.id === 'cooker') { const s = press, t = G.shared.time.value, o = k.weight.mesh; gauge(g, clamp(s + (s > 0.02 ? (R() - 0.5) * 0.03 * (1 + 2 * full) : 0), 0, 1.04)); o.position.y = 0.166 + jig * 0.014 * s + (full ? 0.008 + 0.006 * Math.sin(t * 60) : 0); o.rotation.set(Math.sin(t * 47) * 0.22 * s * (jig + full), t * (full ? 14 : 0), Math.cos(t * 41) * 0.22 * s * (jig + full)); if (full) { g.mesh.position.x += (R() - 0.5) * 0.004; g.mesh.position.y += (R() - 0.5) * 0.004; } if (c.alive() && R() < dt * (full ? 46 : s > 0.3 ? 14 * s : 0)) { const sd = R() < 0.5 ? -1 : 1; puff(g, full ? sd * 0.04 : 0, full ? 0.17 : 0.2, -0.03, full ? 0.14 : 0.2, full ? 0.1 + R() * 0.35 : 0.06, full ? 0.07 : 0.055); } if (since < 0.5 && R() < dt * 40 * shotQ) puff(g, 0, 0, -0.64, 0.25, (R() - 0.5) * 0.5, 0.13); }
    else if (w.id === 'tub') { const o = k.duck.mesh, u = duckUp < 1 ? 1 - (1 - duckUp) ** 2 : 1, t = G.shared.time.value; o.visible = duckUp > 0.02; o.position.set(0, g.jug.y - 0.022 - (1 - u) * 0.1 + Math.sin(t * 2.3) * 0.0025 + Math.sin(u * Math.PI) * 0.03, -0.045 - Math.sin(t * 1.1) * 0.006); o.rotation.set(0, 0.95 + Math.sin(t * 0.7) * 0.2, Math.sin(t * 1.9) * 0.06); o.scale.setScalar(0.3 + 0.7 * u); }
    else { wandV = lerp(wandV, since < 0.25 ? 22 : 1.2, 1 - Math.exp(-6 * dt)); wand += wandV * dt; k.wand.mesh.rotation.z = wand * 0.6; k.fan.mesh.rotation.z = -wand * 2.4; }
  };
})();
