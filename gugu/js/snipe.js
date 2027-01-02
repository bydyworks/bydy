// 뒷골목 저격(보너스): 옥상에 선 채로 골목의 비둘기 24마리를 저격한다. 켜져 있는 동안 game.js의 update 대신 이 파일이 한 프레임을 돈다
// 왼쪽을 밀어 겨누고, 오른쪽 단추로 쏘고, 그 위의 세 칸으로 망원경(끔, 3배, 6배)을 바꾼다. 머리는 늘 한 발에 꺼지고 비둘기가 되어 날아간다
// 일반 사람은 쏘면 안 된다: MAXP번 맞히면 게임 오버. 비둘기와 똑같은 옷(sn_)에 사람 머리(hd_)를 얹은 사람이 비둘기 틈에 섞여 선다. 막대사탕은 담뱃불처럼, 커피 김은 연기처럼 보인다
// 골목과 비둘기 자리는 js/level10.js(G.NEST), 모양과 자세는 tools/poses.py, 소리는 assets/snd/snipe.js(tools/snipe_snd.py)
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, W = G.world, I = G.input, A = G.audio, T3 = THREE, V3 = T3.Vector3, $ = id => document.getElementById(id), R = Math.random, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
  const Sn = G.snipe = { on: false, kick: 0, roll: 0, N: [], F: [] };
  // ---------- 손맛을 정하는 수 ----------
  const ZOOM = [1, 3, 6], CD = 0.58, BUF = 0.2;          // 망원경 배율, 한 발 사이(초), 미리 누른 것을 기억하는 시간
  const SPEED = 290, KICK = 13, KW = 21;                 // 물줄기 빠르기(m/초), 반동(화면 점), 돌아오는 빠르기
  const HEAD = 1.06, MINT = 10, MINM = 5;                // 머리 크기 여유, 아무리 작아도 이만큼(화면 점)은 머리로 친다: 손가락, 마우스
  const SLOW = 0.55, LATE = 70;                          // 머리 위에서 시선이 느려지는 정도, 이만큼(초) 지나면 머리가 조금씩 커진다
  const YAW = 0.5, LOW = -1.02, HIGH = 0.1;              // 시선이 도는 범위: 골목 밖은 안 본다
  const MAXP = 3, CROWD = 15, ROAM = 7;                  // 사람을 이만큼 맞히면 끝, 골목의 사람 수, 한꺼번에 자리를 비우는 비둘기 수
  const WHO = [[1, 0.95], [3, 1.03], [4, 0.94], [7, 1], [10, 0.97], [12, 0.94]];   // 지나가기만 하는 사람(assets/m/wk_번호.js, 키)
  const TWIN = [['suit', 'grey'], ['suit', 'navy'], ['suit', 'beige'], ['shirt', 'band'], ['shirt', 'blue'], ['boss', 'brown'], ['boss', 'coal'], ['driver', 'tan'], ['driver', 'courier'], ['uncle', 'green'], ['student', 'navy'], ['student', 'wine']];   // 비둘기와 같은 옷을 입은 사람
  const XA = 12.5, XB = 15.5, END = 51.4, ASH = [[16.05, 39.75], [11.6, 25.45], [16.35, 20.75]];   // 걸어 다닐 수 있는 폭, 내 옥상 밑(안 보이는 곳), 재떨이
  let F = [], next = 0, hurt = 0, overT = -1, haze = 0;
  let C, st, N, zi = 0, zk = 1, kv = 0, cd = 0, buf = 0, bolt = 0, jobs = [], streak = 0, heads = 0, outs = 0, t = 0, run = false, endT = -1, aim = null, mist = 1, mistTo = 1, teach = 0, moved = 0, fireN = 0, flock = 0, rad = 0.002, dots = [], shownT = '', ms = [];
  const o3 = new V3(), d3 = new V3(), tmp = new V3(), lit = [1, 1, 1], left = () => N.reduce((n, e) => n + (e.live ? 1 : 0), 0), pan = x => clamp((x - 14) / 9, -0.6, 0.6);

  // ---------- 준비 ----------
  Sn.models = s => [...new Set(G.MAPS[s.map].NEST.map(q => 'sn_' + q[1]))].concat(WHO.map(q => 'wk_' + q[0]), [...new Set(TWIN.map(q => 'hd_' + q[0]))]);
  Sn.MAXP = MAXP; Sn.start = (c, s) => {
    C = c; st = s; Sn.on = I.snipe = true; document.body.dataset.snipe = ''; meshes(); N = Sn.N = G.NEST.map(make); F = Sn.F = []; hurt = 0; overT = -1; next = 2; crowd0(); zi = 0; zk = 1; kv = Sn.kick = Sn.roll = cd = buf = bolt = streak = heads = outs = t = moved = fireN = flock = 0; jobs = []; run = false; endT = -1; aim = null; mist = mistTo = 1; teach = 1; c.P.pitch = -0.36; c.P.yaw = 0; c.S.total = 0; c.S.killed = 0; I.trig = 0; I.zoom = -1; I.slow = 1;
    $('snD').innerHTML = N.map(() => '<i></i>').join(''); dots = [...$('snD').children]; $('snP').innerHTML = '<i></i>'.repeat(MAXP); shownT = ''; cells(); A.snipe('load'); fog.visible = true; for (const e of [...N, ...F]) draw(e, 0); cigs();
  };
  Sn.off = () => { if (!Sn.on) return; Sn.on = I.snipe = false; delete document.body.dataset.snipe; delete document.body.dataset.sn; for (const e of [...N, ...F]) drop(e); N = Sn.N = []; F = Sn.F = []; jobs = []; I.slow = I.kz = 1; Sn.kick = Sn.roll = kv = 0; $('scope').className = ''; $('combo').className = ''; for (const m of ms) m.visible = false; };
  function make([pose, who, skin, x, z, deg, z1, v], i) {
    const a = new G.Actor('sn_' + who, { skin }), m = a.m, s = (who === 'student' ? 0.97 : 1) * (0.97 + (i * 37 % 7) * 0.01), e = { i, pose, a, s, x, z, y: 0, hx: x, hz: z, yaw: deg * Math.PI / 180, hy: deg * Math.PI / 180, live: true, t: i * 0.37, st: 'rest', hp: 2, wet: 0, flash: 0, puff: R() * 2, drag: R() * 4, hot: 0, hd: new V3(), mo: new V3(), hr: (m.hr || 0.17) * s, mix: 0, go: pose === 'phone' ? 0.3 + R() * 3 : 0.5 + R() * 9 };
    if (m.pack && skin === 'wine') a.mesh.geometry.setDrawRange(0, m.pack); a.mesh.scale.setScalar(s);
    if (pose === 'walk') { e.z0 = z; e.z1 = z1; e.v = v; e.z = lerp(z, z1, (i * 0.31) % 1); e.dir = i & 1 ? 1 : -1; e.st = 'walk'; e.yaw = e.dir > 0 ? 0 : Math.PI; a.play('walk'); } else a.play(pose); a.step(R() * 4); G.scene.add(a.mesh); return e;
  }
  // 담배(다른 단계와 같은 모양), 담뱃불, 번지는 불빛, 바닥에 깔린 연기
  let cigI, tipI, halI, balI, cupI, fog; const mm = new T3.Matrix4(), qq = new T3.Quaternion(), YY = new V3(0, 1, 0), ZZ = new V3(0, 0, 1), sc = new V3(), col = new T3.Color(), zero = new T3.Matrix4().makeScale(0, 0, 0);
  function meshes() {
    if (fog) return; const n = 48, put = (g, m, o) => { const q = new T3.InstancedMesh(g, m, n); q.frustumCulled = false; if (o) q.renderOrder = o; q.setColorAt(0, col.set(0xffffff)); G.scene.add(q); ms.push(q); return q; };
    cigI = put(new T3.CylinderGeometry(0.011, 0.011, 0.15, 5).rotateX(Math.PI / 2).translate(0, 0, 0.07), G.fogMat(new T3.MeshBasicMaterial({ color: 0xffffff }))); tipI = put(new T3.SphereGeometry(0.017, 6, 5).translate(0, 0, 0.15), new T3.MeshBasicMaterial({ color: 0xffffff }));
    const ball = new T3.SphereGeometry(0.03, 9, 7), bn = ball.attributes.normal, bc = []; for (let i = 0; i < bn.count; i++) { const v = clamp(bn.getX(i) * 0.3 + bn.getY(i) * 0.8 + bn.getZ(i) * 0.5, 0, 1), w = v > 0.86 ? 0.8 : 0; bc.push(0.5 + 0.5 * v, 0.03 + 0.07 * v + w, 0.06 + 0.07 * v + w); } ball.setAttribute('color', new T3.Float32BufferAttribute(bc, 3)); balI = put(ball, G.fogMat(new T3.MeshBasicMaterial({ vertexColors: true })));
    cupI = put(new T3.CylinderGeometry(0.042, 0.031, 0.12, 8).translate(0, 0.03, 0), G.fogMat(new T3.MeshBasicMaterial({ color: 0xffffff })));
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, v] of [[0, '#fff'], [0.1, '#e8e8e8'], [0.24, '#8a8a8a'], [0.5, '#2c2c2c'], [1, '#000']]) q.addColorStop(k, v); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    halI = put(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), 9);
    // 낮게 깔린 연기: 높이가 다른 판 넷에 흐르는 무늬. 비둘기를 끌 때마다 가라앉고 옅어진다
    const geo = new T3.BufferGeometry(), pos = [], ix = [], X0 = 10.6, X1 = 17.8, Z0 = 2, Z1 = 52; for (let k = 0; k < 4; k++) { pos.push(X0, k, Z0, X1, k, Z0, X1, k, Z1, X0, k, Z1); ix.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4, k * 4 + 3, k * 4 + 2); } geo.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); geo.setIndex(ix);
    fog = new T3.Mesh(geo, new T3.ShaderMaterial({ uniforms: { k: { value: 1 }, ...G.shared }, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: 'uniform float k; varying vec3 vP; varying float vL; void main(){ vL=position.y; vP=vec3(position.x,.18+vL*.4*(.4+.6*k),position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: `uniform float k,time; varying vec3 vP; varying float vL; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 q=vP.xz*.55+vec2(vL*3.7,vL*1.9); float t=time*.12; float v=n(q+vec2(t,t*.6))*.6+n(q*2.3-vec2(t*1.4,-t))*.28+n(q*5.1+vec2(-t,t*2.))*.12; v=smoothstep(.24+.09*vL,.8,v); float e=smoothstep(52.,47.,vP.z)*smoothstep(2.,9.,vP.z);
          vec3 c=mix(vec3(.42,.41,.47),vec3(.86,.66,.46),.5+.5*sin(vP.z*.42+1.)); c=mix(c,vec3(.6,.78,.9),smoothstep(16.,6.,vP.z)); gl_FragColor=vec4(c*.8,v*e*k*(.62-.09*vL)); }` }));
    fog.frustumCulled = false; fog.renderOrder = 6; G.scene.add(fog); ms.push(fog);
  }
  function cigs() {
    const glow = new T3.Quaternion().copy(C.cam.quaternion); let k = 0;
    for (const e of N) {
      if (!e.live || e.lost) continue; e.a.mouth(e.mo); e.look = Math.atan2(e.mo.x - e.hd.x, e.mo.z - e.hd.z); qq.setFromAxisAngle(YY, e.look); const d = e.mo.distanceTo(C.cam.position), px = d * rad, s = e.s; mm.compose(e.mo, qq, sc.set(s, s, s)); cigI.setMatrixAt(k, mm); cigI.setColorAt(k, col.set(0xffffff));
      const f = Math.max(1, px * 1.7 / 0.017); mm.compose(e.mo, qq, sc.set(s * f, s * f, s)); tipI.setMatrixAt(k, mm); tipI.setColorAt(k, col.setRGB(1, 0.2 + 0.4 * e.hot, 0.05 + 0.12 * e.hot));
      tmp.set(0, 0, 0.16 * s).applyQuaternion(qq).add(e.mo).addScaledVector(d3.copy(C.cam.position).sub(e.mo).normalize(), 0.1); const w = Math.max(0.2, px * 15) * (0.85 + 0.45 * e.hot); mm.compose(tmp, glow, sc.set(w, w, w)); halI.setMatrixAt(k, mm); halI.setColorAt(k, col.setRGB(0.95, 0.09 + 0.14 * e.hot, 0.03)); k++;
    }
    const n = k; let c = n, b = 0, u = 0;
    // 막대사탕과 커피. 망원경 없이 보면 사탕에 비친 불빛이 담뱃불 같고, 망원경으로 보면 사탕이다
    const gl = clamp((4.2 - zk) / 3.2, 0, 1); for (const p of F) {
      if (!p.a || !p.kit) continue; if (p.kit === 'cup') { at(p, p.a.m.hands, tmp); mm.compose(tmp, qq.setFromAxisAngle(YY, p.yaw), sc.set(1, 1, 1)); cupI.setMatrixAt(u, mm); cupI.setColorAt(u++, col.setRGB(0.93, 0.9, 0.84).multiplyScalar(clamp(p.a.u.lit.value.y, 0.35, 1))); continue; }
      const px = p.mo.distanceTo(C.cam.position) * rad; d3.set(Math.sin(p.look), -0.75, Math.cos(p.look)); mm.compose(tmp.copy(p.mo).addScaledVector(d3, 0.01), qq.setFromUnitVectors(ZZ, d3.normalize()), sc.set(0.7, 0.7, 0.8)); cigI.setMatrixAt(c, mm); cigI.setColorAt(c, col.setRGB(0.9, 0.9, 0.9)); const f = Math.max(1, px * 1.6 / 0.03); mm.compose(p.mo, qq.identity(), sc.set(f, f, f)); balI.setMatrixAt(b, mm); balI.setColorAt(b++, col.set(0xffffff));
      tmp.copy(C.cam.position).sub(p.mo).normalize().multiplyScalar(0.1).add(p.mo); const w = Math.max(0.16, px * 14) * (0.9 + 0.08 * Math.sin(p.t * 2)); mm.compose(tmp, glow, sc.set(w, w, w)); halI.setMatrixAt(c, mm); halI.setColorAt(c, col.setRGB(0.9 * gl, 0.09 * gl, 0.05 * gl)); c++;
    }
    for (const [m, v] of [[cigI, c], [tipI, n], [halI, c], [balI, b], [cupI, u]]) { m.count = v; m.visible = v > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---------- 비둘기 ----------
  const at = (e, L, o) => { const a = e.a, p = L[a.fa], q = L[a.fb], k = a.u.k.value; return o.set(lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)).applyMatrix4(a.mesh.matrixWorld); };   // 프레임마다 적어 둔 자리(머리, 입, 손)
  function head(e) { const m = (e.h || e.a).m; return m.heads ? at(e, m.heads, e.hd) : e.hd.set(e.x, 1.55 * e.s, e.z); }
  const drop = e => { if (e.a) e.a.free(); if (e.h) e.h.free(); e.a = e.h = null; };
  const face = (e, yaw, dt, w = 7) => { const d = Math.atan2(Math.sin(yaw - e.yaw), Math.cos(yaw - e.yaw)); e.yaw += clamp(d, -w * dt, w * dt); return Math.abs(d) < 0.15; };
  // 동작이 바뀔 때 뚝 끊기지 않게, 앞 동작의 마지막 모습에서 새 동작으로 녹인다(draw)
  function play(e, clip, T = 0.3) { const a = e.a; if (a.clip === clip) return; e.from = a.u.k.value < 0.5 ? a.fa : a.fb; a.play(clip); e.mix = e.mixT = T; }
  // (x, z)로 걷는다. 앞에 다른 몸이 있으면 옆으로 비켜 간다. 골목 폭(XA~XB) 밖으로는 밀려나지 않는다
  function go(e, x, z, v, dt) {
    let dx = x - e.x, dz = z - e.z; const d = Math.hypot(dx, dz); if (d < v * dt + 0.03) { e.x = x; e.z = z; return true; } dx /= d; dz /= d; let p = 0, sx = 0, sz = 0, slow = 1;
    if (e.thru > 0) e.thru -= dt; else for (const L of [N, F]) for (const q of L) {
      if (q === e || q.gone || q.lost) continue; const ax = q.x - e.x, az = q.z - e.z, l = Math.hypot(ax, az) || 0.01; if (l > 1.5) continue; if (l < 0.56) { const k = (0.56 - l) / l * 3.2; sx -= ax * k; sz -= az * k; } if (l > d + 0.3) continue;
      const f = ax * dx + az * dz, s = ax * dz - az * dx; if (f > -0.15 && Math.abs(s) < 0.68) { p += (s > 0 ? -1 : 1) * (1.55 - l) * 1.5; if (f > 0.2 && l < 0.8 && Math.abs(s) < 0.4) slow = 0.45; }   // 코앞이 막히면 걸음을 늦추고, 너무 붙으면 서로 밀려난다
    }
    p = clamp(p, -1.3, 1.3); let nx = dx + dz * p, nz = dz - dx * p; const k = Math.hypot(nx, nz); nx /= k; nz /= k; const X = e.x + nx * v * dt; if (p && (X < XA && nx < 0 || X > XB && nx > 0)) nx = dx * 0.6; face(e, Math.atan2(nx, nz), dt, 7); const m = v * slow * dt; e.slow = slow; e.x += nx * m; e.z += nz * m;
    if ((sx || sz) && e.x > XA - 0.2 && e.x < XB + 0.2) { e.x = clamp(e.x + sx * dt, XA - 0.2, XB + 0.2); e.z += sz * dt; }
    if (slow < 1 || sx || sz) { if ((e.jam = (e.jam || 0) + dt) > 1.5) { e.jam = 0; e.thru = 0.8; } } else e.jam = 0; return false;   // 서로 막혀 제자리걸음을 하면 잠깐 그냥 지나간다
  }
  // (ax, az)에서 (bx, bz)까지 벽, 물건, 재떨이에 안 걸리고 걸어갈 수 있는지. m: 끝에서 더 비어 있어야 하는 길이
  function open(ax, az, bx, bz, m) {
    const ux = bx - ax, uz = bz - az, l = Math.hypot(ux, uz) || 1; if (ASH.some(([p, q]) => { const k = clamp(((p - ax) * ux + (q - az) * uz) / (l * l), 0, 1); return Math.hypot(ax + ux * k - p, az + uz * k - q) < 0.4; })) return false;
    return [-0.2, 0, 0.2].every(k => W.ray(ax + uz / l * k, 0.3, az - ux / l * k, ux / l, 0, uz / l, l + m).t > l + m - 0.05);
  }
  // 서 있거나 앉아 있던 비둘기가 잠깐 거닐 곳: 벽과 물건과 다른 비둘기를 피하고, 옥상에서 머리가 보이는 자리
  function pick(e) {
    for (let n = 0; n < 10; n++) {
      const a = R() * TAU, d = 0.8 + R() * 1.4, x = clamp(e.hx + Math.sin(a) * d, XA, XB), z = clamp(e.hz + Math.cos(a) * d, 13.2, 45.4), ux = x - e.x, uz = z - e.z, l = Math.hypot(ux, uz); if (l < 0.7 || Math.hypot(x - e.hx, z - e.hz) < 0.6) continue;
      if (N.some(o => o !== e && o.live && (Math.hypot(o.x - x, o.z - z) < 0.85 || Math.hypot(o.hx - x, o.hz - z) < 0.85 && o.pose !== 'walk' || o.out && Math.hypot(o.tx - x, o.tz - z) < 0.85)) || F.some(p => p.sp && Math.hypot(p.sp[1] - x, p.sp[2] - z) < 0.85)) continue;
      if (!open(e.x, e.z, x, z, 0.3) || !open(x, z, e.hx, e.hz, 0)) continue; const o = C.cam.position, hx = x - o.x, hy = 1.5 - o.y, hz = z - o.z, h = Math.hypot(hx, hy, hz); if (W.ray(o.x, o.y, o.z, hx / h, hy / h, hz / h, h).t < h - 0.2) continue;
      e.tx = x; e.tz = z; return true;
    }
    return false;
  }
  function think(e, dt) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt * 6); e.wet = Math.max(0, e.wet - dt * 0.12); let k = 1;
    if (e.st === 'walk') { k = e.v / 1.15; if (go(e, e.hx, e.dir > 0 ? e.z0 : e.z1, e.v, dt)) { e.st = 'turn'; e.w = 0.7 + R() * 1.1; e.dir = -e.dir; play(e, 'idle'); } }
    else if (e.st === 'turn') { if ((e.w -= dt) < 0.5) face(e, e.dir > 0 ? 0 : Math.PI, dt, 5); if (e.w <= 0) { e.st = 'walk'; play(e, 'walk'); } }
    // 자리 둘레를 거닌다: 가서(out) 잠깐 피우다가(stay) 또 옮기거나 제자리로 온다(back). 전화하는 비둘기는 걸으면서도 전화한다
    else if (e.st === 'out') { k = e.sp / 1.15; if (go(e, e.tx, e.tz, e.sp, dt) || (e.w -= dt) < 0) { e.st = 'stay'; e.w = 1.4 + R() * 2.6; e.fy = Math.atan2(14 - e.x + (R() - 0.5) * 5, 52 - e.z) + (R() - 0.5) * 1.6; play(e, e.pose === 'phone' ? 'phone' : 'idle'); } }
    else if (e.st === 'stay') { face(e, e.fy, dt, 3); if ((e.w -= dt) < 0 && !eyed(e)) { if (--e.legs > 0 && pick(e)) { e.st = 'out'; e.w = 5; play(e, e.pose === 'phone' ? 'call' : 'walk'); } else { e.st = 'back'; play(e, e.pose === 'phone' ? 'call' : 'walk'); } } }
    else if (e.st === 'hit') { if ((e.w -= dt) <= 0) shy(e, 2.2); }
    // 물이 튀면 잠깐 이리저리 피했다가 제자리로 돌아간다. 골목 밖으로는 안 나간다
    else if (e.st === 'shy') { k = 0.72; e.w -= dt; if (go(e, e.tx, e.tz, e.sp, dt)) { if (e.w > 0) spot(e); else { e.st = 'back'; play(e, 'walk', 0.2); } } }
    else if (e.st === 'back') { const home = e.pose === 'walk' ? [e.hx, clamp(e.z, Math.min(e.z0, e.z1), Math.max(e.z0, e.z1))] : [e.hx, e.hz]; const v = e.out ? e.sp : 1.3; k = v / 1.15; if (go(e, home[0], home[1], v, dt)) { e.st = e.pose === 'walk' ? 'walk' : 'sit'; play(e, e.pose, e.pose === 'squat' ? 0.5 : 0.35); } }
    else if (e.st === 'sit') { if (face(e, e.hy, dt, 8)) { e.yaw = e.hy; e.st = 'rest'; e.out = false; e.go = e.pose === 'phone' ? 1 + R() * 2.5 : 3.5 + R() * 6; } }
    else { face(e, e.hy + Math.sin(e.t * (e.pose === 'phone' ? 0.5 : 0.8) + e.i) * (e.pose === 'phone' ? 0.4 : 0.09), dt, 2); if ((e.go -= dt) < 0) { if (!eyed(e) && N.reduce((n, o) => n + (o.live && o.out ? 1 : 0), 0) < ROAM && pick(e)) { e.st = 'out'; e.out = true; e.w = 5; e.legs = e.pose === 'phone' ? 2 + R() * 2 : 1 + R() * 1.6; e.sp = 0.75 + R() * 0.35; play(e, e.pose === 'phone' ? 'call' : 'walk', e.pose === 'squat' ? 0.55 : 0.35); } else e.go = 0.5 + R(); } }
    // 한 모금: 불이 밝아졌다가 연기를 길게 뿜는다
    e.drag -= dt; if (e.drag < 0) { e.drag = 3 + R() * 3.5; e.blow = 0.9; } e.hot = clamp(e.hot + (e.drag < 0.9 ? 2.4 : -1.8) * dt, 0, 1);
    if (!e.lost) { e.puff -= dt; if (e.blow > 0) { e.blow -= dt; if (e.puff > 0.12) e.puff = 0.12; } if (e.puff < 0) { e.puff = 0.5 + R() * 0.7; const s = Math.sin(e.look || e.yaw), c = Math.cos(e.look || e.yaw), b = e.blow > 0; FX.p(e.mo.x + s * 0.12, e.mo.y + 0.02, e.mo.z + c * 0.12, s * (b ? 0.55 : 0.1), 0.3 + R() * 0.15, c * (b ? 0.55 : 0.1), 1.8 + R(), 0.08, 0.8, 0.8, 0.8, b ? 0.34 : 0.26, 1, -0.05, 0.32); } }
    draw(e, dt * k, dt);
  }
  const eyed = e => !!aim && (aim.e === e || aim.at === e) && (Sn.scoped() || aim.head || aim.face);   // 겨누고 있으면 그때 갑자기 떠나지 않는다
  const spot = e => { const a = Math.atan2(e.hx - e.x, e.hz - e.z) + (R() - 0.5) * 2.4, d = 0.9 + R() * 1.1; e.tx = clamp(e.x + Math.sin(a) * d, 12.5, 15.5); e.tz = clamp(e.z + Math.cos(a) * d, e.hz - 2.5, e.hz + 2.5); e.sp = 1.6 + R() * 0.4; };
  function shy(e, w) { if (!e.live || e.doom) return; e.st = 'shy'; e.out = false; e.w = w * (0.8 + R() * 0.4); play(e, 'run', 0.15); spot(e); }

  // ---------- 일반 사람 ----------
  // 큰길 모퉁이와 내 옥상 밑 사이를 오간다. 둘 다 여기서 안 보이는 자리라 갑자기 나타나거나 사라지지 않는다
  // 비둘기와 같은 옷을 입은 사람은 가다가 빈자리(G.STAND)에 비둘기처럼 한참 서 있다가 간다. 나머지는 지나가기만 하고, 연기 곁에서는 코를 막는다
  const ok = n => G.MODELS[n] && !G.MODELS[n].sub;   // 모델을 못 받았으면 안 내보낸다(비둘기 모습으로 대신 나오면 억울하게 쏜다)
  const spots = () => G.STAND.filter(q => !F.some(p => p.sp === q) && !N.some(e => e.live && Math.hypot(e.x - q[1], e.z - q[2]) < 0.75));
  function walker(z, dir, twin, sp) {
    const use = (twin ? TWIN.filter(w => ok('sn_' + w[0]) && G.MODELS['sn_' + w[0]].cut && ok('hd_' + w[0])) : WHO.filter(w => ok('wk_' + w[0]))).filter(w => !F.some(p => p.who === w)); if (!use.length) return;
    const w = use[R() * use.length | 0], s = twin ? 0.96 + R() * 0.05 : w[1], a = new G.Actor(twin ? 'sn_' + w[0] : 'wk_' + w[0], { skin: twin && w[1] }), h = twin ? new G.Actor('hd_' + w[0]) : null, side = R() < 0.5 ? 8.8 : 19.2, far = z === undefined;
    if (twin) a.mesh.geometry.setDrawRange(0, a.m.cut);
    let x = 14, best = -1; for (let n = 0; n < 8; n++) { const q = 12.9 + R() * 2.2, m = far ? 9 : Math.min(...[...N, ...F].map(e => Math.hypot(e.x - q, e.z - z))); if (m > best) { best = m; x = q; } if (m > 1.3) break; }
    const p = { folk: true, who: w, a, h, s, x: far && dir > 0 ? side : x, z: far ? dir > 0 ? 8 : END : z, y: 0, yaw: dir > 0 ? 0 : Math.PI, dir, side, v: 1.15 + R() * 0.35, st: 'walk', wet: 0, flash: 0, mix: 0, hd: new V3(), mo: new V3(), look: 0, hr: h ? h.m.hr * s : 0.13 * s, cov: 0, lane: x, sp, t: R() * 9, puff: R() };
    p.gait = twin && sp && sp[0] === 'phone' || twin && R() < 0.2 ? 'call' : 'walk'; p.kit = twin && p.gait === 'walk' ? sp && sp[0] === 'idle' ? R() < 0.5 ? 'cup' : 'pop' : R() < 0.6 ? 'pop' : '' : !twin && R() < 0.3 ? 'pop' : '';   // pop: 막대사탕, cup: 커피
    if (h) h.mesh.userData.blob = 0; for (const q of [a, h]) if (q) { q.mesh.scale.setScalar(s); G.scene.add(q.mesh); } a.play(p.gait); a.step(R() * 2); F.push(p); return p;
  }
  // 처음에는 아홉 명이 서 있고 여섯 명이 지나간다
  function crowd0() { for (let i = 0; i < 9; i++) { const L = spots(), q = L[R() * L.length | 0], p = q && walker(q[2], R() < 0.5 ? 1 : -1, true, q); if (p) { p.x = q[1]; p.z = q[2]; p.yaw = q[3] * Math.PI / 180; p.st = 'stand'; p.w = 7 + R() * 60; p.a.play(q[0]); p.a.step(R() * 4); } } [[17, 1], [24.5, -1], [29, 1], [33.5, 1], [39.5, -1], [46, -1]].forEach(([z, d], i) => walker(z + R() * 2, d, i % 3 === 2)); }
  function pass(p, dt) {
    p.t += dt; p.flash = Math.max(0, p.flash - dt * 6); p.wet = Math.max(0, p.wet - dt * 0.06); let k = 1; const q = p.sp;
    if (p.st === 'hit') { if ((p.w -= dt) <= 0) { p.st = 'run'; p.v = 3.3; p.off = true; if (p.z < 24) p.dir = -1; else if (p.z > 38) p.dir = 1; play(p, 'run', 0.2); } }
    else if (p.st === 'stand') {   // 비둘기처럼 서 있는다. 겨누고 있을 때는 떠나지 않는다
      face(p, q[3] * Math.PI / 180 + Math.sin(p.t * (q[0] === 'phone' ? 0.5 : 0.8)) * (q[0] === 'phone' ? 0.4 : 0.09), dt, 3); if ((p.w -= dt) < 0 && !eyed(p)) { p.st = 'walk'; p.sp = null; p.off = true; play(p, p.gait, q[0] === 'squat' ? 0.55 : 0.35); } }
    else {
      k = p.st === 'run' ? 0.95 : p.v / 1.2; const t = q ? Math.abs(p.z - q[2]) > 0.2 && !p.by ? [p.lane, q[2]] : (p.by = true, [q[1], q[2]]) : p.off ? [p.lane, p.z] : p.dir > 0 ? p.z < 11.4 ? [p.lane, 11.5] : [p.lane, END] : p.z > 11.6 ? [p.lane, 11.5] : [p.side, 8];
      if (q && p.z < 11.4 && p.dir > 0) t[1] = 11.5; const there = go(p, t[0], t[1], p.v, dt); if (p.off && Math.abs(p.x - p.lane) < 0.25) p.off = false;
      if (q) { if (there && p.by) { p.st = 'stand'; p.w = 16 + R() * 20; play(p, q[0], q[0] === 'squat' ? 0.5 : 0.35); } } else if (there && (p.dir > 0 ? p.z > END - 0.1 : p.z < 8.1)) { drop(p); p.gone = true; return; }
      if (!p.h && p.st === 'walk' && (p.cov -= dt) < 0) { const near = N.some(e => e.live && Math.hypot(e.x - p.x, e.z - p.z) < 2.3), c = near ? 'cover' : 'walk'; p.cov = near ? 1.4 : 0.3; if (p.a.clip !== c) { const u = p.a.t; play(p, c, 0.25); p.a.t = u; } }
    }
    draw(p, dt * k, dt); if (p.kit === 'pop') { (p.h ? at(p, p.h.m.mouths, p.mo) : p.a.mouth(p.mo)); p.look = p.h ? Math.atan2(p.mo.x - p.hd.x, p.mo.z - p.hd.z) : p.yaw; p.mo.x += Math.sin(p.look) * 0.025; p.mo.z += Math.cos(p.look) * 0.025; }
    if (p.kit === 'cup' && (p.puff -= dt) < 0) { p.puff = 0.35 + R() * 0.5; at(p, p.a.m.hands, tmp); FX.p(tmp.x, tmp.y + 0.12, tmp.z, (R() - 0.5) * 0.12, 0.3 + R() * 0.15, (R() - 0.5) * 0.12, 1.6 + R(), 0.08, 0.82, 0.82, 0.82, 0.28, 1, -0.05, 0.3); }   // 커피에서 오르는 김
  }
  function crowd(dt) {
    if ((haze -= dt) < 0) { haze = 0.16; const e = N[R() * N.length | 0]; if (e && e.live) FX.p(e.x + (R() - 0.5) * 2, 0.9 + R() * 1.1, e.z + (R() - 0.5) * 2, (R() - 0.5) * 0.25, 0.1 + R() * 0.1, -0.1 - R() * 0.2, 4 + R() * 2, 0.5, 0.78, 0.76, 0.78, 0.13, 1, 0, 0.22); }   // 피우는 자리 위에 머무는 연기
    for (const p of F) pass(p, dt); if (F.some(p => p.gone)) F = Sn.F = F.filter(p => !p.gone);
    if ((next -= dt) < 0) { const d = F.filter(p => p.dir > 0).length > F.length / 2 ? -1 : 1, z = d > 0 ? 8 : END; next = 0.5; if (F.length < CROWD && !F.some(p => Math.abs(p.z - z) < 2.6)) { next = 1 + R() * 1.5; const twin = R() < 0.72, L = twin && R() < 0.85 ? spots() : []; walker(undefined, d, twin, L[R() * L.length | 0]); } }
  }
  // 사람을 맞혔다: 젖어서 깜짝 놀라 뛰어간다. 같은 사람은 한 번만 센다
  function oops(p, q, f) {
    streak = 0; $('combo').className = ''; FX.splash(q.x, q.y, q.z, -f.x, 0.3, -f.z, 9, 0.8); A.snipe('body', { pan: pan(p.x) }); mark(''); if (p.gone) return; p.wet = 1; p.flash = 0.5; if (p.hit || endT >= 0 || overT >= 0) return; p.hit = true; p.st = 'hit'; p.sp = null; p.w = 0.55; p.mix = 0; p.kit = ''; p.a.play('hit', true); hurt++; const i = $('snP').children[hurt - 1]; if (i) i.className = 'x'; C.bad(); C.buzz([60, 40, 60]);
    C.pop(tmp.set(p.x, 1.75 * p.s + 0.35, p.z), '민원 ' + hurt + '/' + MAXP, 'no'); if (hurt === 1) C.toast('사람을 ' + MAXP + '번 맞히면 게임 오버', 'bad', 2.4); if (hurt >= MAXP) { overT = 0; }
  }

  function draw(e, dt, real = dt) {
    const a = e.a, m = a.mesh, g = 0.26 + st.glow; m.position.set(e.x, e.y, e.z); m.rotation.y = e.yaw; m.updateMatrixWorld(); a.step(dt * (e.slow || 1)); e.slow = 1;
    if (e.mix > 0) { e.mix -= real; const k = clamp(1 - e.mix / e.mixT, 0, 1), q = m.geometry.attributes; q.position = a.m.attr[e.from]; if (G.gfx.on) q.nA = G.gfx.normals(a.m, e.from); a.fa = e.from; a.u.k.value = k * k * (3 - 2 * k); }
    G.lightAt(e.x, e.z, lit); a.u.lit.value.set(lit[0] + g, lit[1] + g, lit[2] + g).multiplyScalar(G.shared.gain.value); a.u.sunK.value = G.sunK; a.u.flash.value.set(1, 1, 1, e.flash * 0.7); a.u.wet.value = e.wet; if (!e.folk || e.h) head(e);
    if (e.h) { const h = e.h, u = h.u, v = a.u, n = e.a; h.mesh.position.copy(m.position); h.mesh.rotation.y = e.yaw; h.step(0); const q = h.mesh.geometry.attributes; q.position = h.m.attr[n.fa]; q.posB = h.m.attr[n.fb]; if (G.gfx.on) { q.nA = G.gfx.normals(h.m, n.fa); q.nB = G.gfx.normals(h.m, n.fb); } u.k.value = v.k.value; u.lit.value.copy(v.lit.value); u.flash.value.copy(v.flash.value); u.sunK.value = v.sunK.value; u.wet.value = v.wet.value; }
  }

  // ---------- 쏘기 ----------
  // 지금 겨눈 것: 머리, 몸, 벽. 머리는 화면에서 너무 작아지지 않게 잡아 준다. 오래 걸리면 조금씩 더 너그럽다
  const size = (e, d) => Math.max(e.hr * HEAD, (I.touch ? MINT : MINM) * rad * d) * (1 + 0.35 * clamp((t - LATE) / 40, 0, 1));
  function look() {
    const o = C.eye, f = C.fwd, w = W.ray(o.x, o.y, o.z, f.x, f.y, f.z, 80); let hit = { t: w.t, n: [w.nx, w.ny, w.nz] }, bt = w.t + 0.25, off = 9;
    for (const e of N) {
      if (!e.live || e.doom) continue; const q = o3.copy(e.hd).sub(o), b = q.dot(f), c = Math.sqrt(Math.max(0, q.lengthSq() - b * b)), r = size(e, b); if (b > 0 && b - e.hr < bt && c < r) { const k = c / r + (b < hit.t - 1.2 || !hit.head ? 0 : 1); if (!hit.head || k < off) { off = k; hit = { t: b - e.hr * 0.6, e, head: true, c: c / e.hr }; } }
    }
    for (const e of N) {   // 몸은 세워 놓은 통으로 본다. 앞의 몸이 뒤의 머리를 가린다
      if (!e.live || e.doom || hit.e === e) continue; const ox = e.x - o.x, oz = e.z - o.z, l = f.x * f.x + f.z * f.z, b = (ox * f.x + oz * f.z) / l, c = Math.hypot(ox - f.x * b, oz - f.z * b), y = o.y + f.y * b, top = e.hd.y - e.hr * 0.6; if (b > 0 && c < 0.27 * e.s && y > 0 && y < top && b < hit.t + (hit.head ? -0.6 : 0.3)) hit = { t: b - 0.2, e, head: false };
    }
    for (const e of F) {   // 사람도 몸으로 막는다. 스친 것은 봐준다: 보이는 몸에 맞아야 맞은 것이다
      if (!e.a) continue; const ox = e.x - o.x, oz = e.z - o.z, l = f.x * f.x + f.z * f.z, b = (ox * f.x + oz * f.z) / l, c = Math.hypot(ox - f.x * b, oz - f.z * b), y = o.y + f.y * b, h = y / e.s; if (!e.h) e.hd.set(e.x, 1.56 * e.s, e.z);
      const q = o3.copy(e.hd).sub(o), d = q.dot(f), r = Math.sqrt(Math.max(0, q.lengthSq() - d * d)), on = e.h ? r < e.hr * 0.95 || h > 0 && y < e.hd.y - e.hr && c < (h > 0.5 ? 0.22 : 0.17) * e.s : h > 0 && h < 1.72 && c < (h > 1.42 ? 0.12 : h > 0.5 ? 0.21 : 0.15) * e.s;
      if (b > 0 && on && b < hit.t + (hit.head ? -0.5 : 0.3)) hit = { t: b - 0.2, e, folk: true, face: r < size(e, d) }; else if (d > 0 && !hit.head && d - e.hr < bt && r < size(e, d)) hit = { ...hit, face: true, at: e };   // face: 조준점은 사람 머리에서도 비둘기 머리와 똑같이 움직인다. 누구인지는 눈으로 가려야 한다
    }
    return hit;
  }
  function shoot() {
    let h = look(); if (h.folk && aim && aim.head && aim.e.live && !aim.e.doom) h = aim;   // 방금 화면에 '머리'라고 보여 줬으면 그대로 믿는다
    const d = Math.max(1, h.t), o = C.eye, f = C.fwd, end = new V3().copy(o).addScaledVector(f, d), from = new V3().copy(o).addScaledVector(f, zi ? 3 : 0.9).addScaledVector(C.right, zi ? 0.06 : 0.1).addScaledVector(C.up, zi ? -0.16 : -0.16), wait = d / SPEED + 0.012;
    cd = CD; buf = 0; bolt = 0.2; fireN++; run = true; C.S.shots++; kv = KICK * rad * KW * Math.E; Sn.roll = (R() - 0.5) * 0.012 / zk; C.recoil(zi ? 0 : 0.16, zi ? 0 : 0.18, 0); C.shot(); C.buzz(12); A.snipe('shot'); pulse();
    const tr = FX.tracer(from, end, clamp(d * rad * 1.5, 0.012, 0.06), SPEED, 0xc9f6ff); tr.s = 0; tr.tail = 5; for (let i = 1; i < 9; i++) { const k = i / 9; FX.p(lerp(from.x, end.x, k), lerp(from.y, end.y, k), lerp(from.z, end.z, k), (R() - 0.5) * 0.3, R() * 0.3, (R() - 0.5) * 0.3, 0.16 + R() * 0.14, 0.02 + 0.05 * k, 0.8, 0.97, 1, 0.5, 1, 1, 0.25); }
    if (h.e && !h.folk) { h.e.doom = h.head; if (h.head) h.e.hold = true; } jobs.push({ t: wait, f: () => h.folk ? oops(h.e, end, f) : h.e ? h.head ? kill(h.e, f) : body(h.e, end, f) : miss(end, h.n, d) });
  }
  const mark = k => { C.mark(k); };
  // 머리: 딱 하고 머리가 젖혀지며 불이 꺼지고, 깃털이 터지며 비둘기가 되어 날아오른다
  function kill(e, f) {
    const p = e.hd, d = p.distanceTo(C.eye), m = d * rad, q = Math.max(1, m * 42); e.live = false; e.dying = 0.15; e.lost = true; e.flash = 1; e.wet = 1; e.mix = 0; e.a.play('hit', true); e.a.step(0.12); heads++; streak++; C.S.killed++; C.S.hits++;
    A.snipe('hit', { k: streak, pan: pan(e.x), last: !left() }); C.buzz(left() ? [10, 20, 34] : [20, 30, 90]); mark('kill'); dot(e, 'h'); mistTo = left() / N.length;
    // 멀리서 맞혀도 화면에서 비슷한 크기로 터지게 한다(m: 화면 한 점의 너비, q: 그만큼 키우는 배율)
    const L = 1.1 + d / 13, put = (v, h, a, life, w, k, g) => FX.p(p.x - f.x * 0.25, p.y - f.y * 0.25, p.z - f.z * 0.25, C.right.x * v + f.x * a, h, C.right.z * v + f.z * a, life, w, (k ? 0.78 : 0.8) * L, (k ? 0.95 : 0.85) * L, k ? L : 0.8 * L + 0.01, 0.95, k, g, k ? 2.5 : 0);   // L: 먼 곳은 안개에 묻혀 어두워지는 만큼 밝힌다. 방울은 푸른 기를 빼야 비치는 물이 아니라 하얗게 빛난다(gfx.js)
    put(0, 0, 0, 0.09, Math.max(0.55, m * 52), 1, 0); put(0, 0.3, 0, 0.26, Math.max(0.35, m * 30), 1, 0);
    for (let i = 0; i < 30; i++) { const a = R() * TAU, s = (0.8 + R() * 3) * q; put(Math.sin(a) * s, Math.cos(a) * s * 0.8 + 1.2, 2, 0.2 + R() * 0.32, Math.max(0.035, m * (1.5 + R() * 2.6)), 0, 8 * Math.sqrt(q)); }
    FX.steam(e.mo.x, e.mo.y, e.mo.z); FX.spark(e.mo.x, e.mo.y, e.mo.z, 5); C.pop(tmp.set(p.x, p.y + 0.42, p.z), '헤드킬!', true); if (streak > 1) combo(); if (!left()) all();
  }
  function away(e) {   // 사람 모습이 깃털과 김으로 흩어지고, 그 자리에서 비둘기가 날아간다
    const y = Math.max(0.5, e.hd.y * 0.62); FX.feathers(e.x, y, e.z, 0, 0, 18, 7); FX.p(e.x, y, e.z, 0, 0.6, 0, 0.35, 0.7, 0.95, 0.97, 1, 0.75, 1, 0, 1.8); const d = Math.hypot(e.x - 14, e.z - 52); C.bird(e.x, e.hd.y - 0.2, e.z, e.x < 14 ? 0.4 + R() * 0.9 : -0.4 - R() * 0.9).a.mesh.scale.setScalar(1.3 * clamp(d / 17, 1, 1.9)); e.a.free(); e.a = null; e.gone = true;
  }
  // 몸: 젖기만 하고 곁의 비둘기까지 놀라 움직인다. 두 번 맞으면 꺼지지만 헤드킬은 아니다
  function body(e, p, f) {
    if (!e.live) return; streak = 0; e.hp--; e.wet = 1; e.flash = 0.5; FX.splash(p.x, p.y, p.z, -f.x, 0.3, -f.z, 9, 0.8); A.snipe('body', { pan: pan(e.x) }); mark(''); C.S.hits++; C.buzz(10); $('combo').className = '';
    if (e.hp <= 0) { e.live = false; e.lost = true; e.dying = 0.3; e.mix = 0; e.a.play('hit', true); outs++; C.S.killed++; dot(e, 'b'); mistTo = left() / N.length; FX.steam(e.mo.x, e.mo.y, e.mo.z); C.pop(tmp.set(e.hd.x, e.hd.y + 0.4, e.hd.z), '치익!', false); if (!left()) all(); return; }
    e.st = 'hit'; e.w = 0.35; e.mix = 0; e.a.play('hit', true); for (const o of N) if (o !== e && o.live && !o.doom && o.st !== 'shy' && Math.hypot(o.x - e.x, o.z - e.z) < 2.5) later(0.12 + R() * 0.2, () => shy(o, 1.6)); A.snipe('coo', { pan: pan(e.x) });
  }
  function miss(p, n, d) { streak = 0; $('combo').className = ''; FX.splash(p.x, p.y, p.z, ...n, 12, 1); FX.wet(p.x, p.y, p.z, ...n, 0.34); A.snipe('miss', { pan: pan(p.x), v: clamp(1.25 - d / 45, 0.4, 1) }); }
  const later = (w, f) => jobs.push({ t: w, f });
  function combo() { const c = $('combo'); $('comboN').textContent = streak; $('comboT').textContent = '연속 헤드킬'; c.className = ''; void c.offsetWidth; c.className = 'on' + (streak > 11 ? ' c3' : streak > 6 ? ' c2' : streak > 3 ? ' c1' : ''); comboT = 1.5; } let comboT = 0;
  function all() { endT = 0; streak = 0; later(0.42, () => { $('word').textContent = '올킬!'; $('word').className = 'on'; A.snipe('all'); flock = 9; zoom(0); C.buzz([40, 40, 40, 40, 160]); }); }

  // ---------- 망원경과 화면 표시 ----------
  Sn.fov = b => { const k = Math.tan(b * Math.PI / 360) / zk; rad = k * 2 / innerHeight; I.rad = rad; I.kz = 1 / zk; return Math.atan(k) * 360 / Math.PI; };
  Sn.scoped = () => zk > 1.25;
  function zoom(i) { i = clamp(i, 0, ZOOM.length - 1); if (i === zi) return; A.snipe(i ? 'in' : 'out'); zi = i; cells(); } Sn.zoom = zoom; Sn.step = d => zoom(zi + d); Sn.flip = () => zoom(zi ? 0 : 1); Sn.cycle = () => zoom((zi + 1) % ZOOM.length); Sn.cell = i => zoom(i === zi ? 0 : i);
  function cells() { for (const b of $('snZ').children) b.classList.toggle('lit', +b.dataset.z === zi); }
  function pulse() { const s = $('scope'); s.style.setProperty('--k', 1); }
  const dot = (e, c) => { const q = dots.filter(o => !o.className)[0]; if (q) q.className = c; };
  // 처음 한 번: 왼쪽 밀기 → 망원경 → 발사. 해내면 바로 다음으로 넘어간다
  const TIP = { 1: ['왼쪽을 밀어 겨누세요', '마우스로 겨누세요'], 2: ['망원경을 켜세요', '휠을 굴려 망원경을 켜세요'], 3: ['비둘기 머리를 맞추고 발사!', '비둘기 머리를 맞추고 클릭!'] };
  function lesson() { if (teach === 1 && moved > 0.13) teach = 2; if (teach === 2 && zi) teach = 3; if (teach && heads) teach = 0; const v = teach && C.S.time > 1 ? String(teach) : ''; if (document.body.dataset.sn !== v) document.body.dataset.sn = v; if (v && endT < 0) C.hint(TIP[teach][I.touch ? 0 : 1]); }
  const clock = s => s < 60 ? s.toFixed(1) + '초' : (s / 60 | 0) + '분 ' + Math.floor(s % 60) + '초';
  Sn.stats = () => '헤드킬 <b>' + heads + '</b>/' + N.length + ' · ' + clock(t) + (endT < 0 ? '<br>남은 비둘기 ' + left() : '') + ' · 민원 ' + hurt + '/' + MAXP;

  // ---------- 매 프레임 ----------
  Sn.update = (dt, raw) => {
    const { P, S } = C; S.time += dt; I.poll(raw); const a = I.dyaw, b = I.dpitch; I.dyaw = I.dpitch = 0; moved += Math.abs(a) + Math.abs(b); if (moved > 0.02) run = true; P.yaw = clamp(P.yaw + a, -YAW, YAW); P.pitch = clamp(P.pitch + b, LOW, HIGH); I.jump = I.melee = I.bomb = I.spk = I.level = false;
    if (I.zoom >= 0) { Sn.cell(I.zoom); I.zoom = -1; } zk += (ZOOM[zi] - zk) * (1 - Math.exp(-raw * 26)); if (Math.abs(zk - ZOOM[zi]) < 0.01) zk = ZOOM[zi];
    { const s = Math.min(raw, 0.04), n = Math.ceil(s / 0.008); for (let i = 0; i < n; i++) { const h = s / n; kv += (-Sn.kick * KW * KW - 2 * KW * kv) * h; Sn.kick += kv * h; } Sn.roll *= Math.exp(-14 * raw); if (Math.abs(Sn.kick) < 1e-6 && Math.abs(kv) < 1e-5) Sn.kick = kv = 0; }
    C.view(dt); cd -= raw; buf -= raw; if (I.trig) { I.trig = 0; buf = BUF; } if (buf > 0 && cd <= 0 && endT < 0 && overT < 0 && left()) shoot(); if (bolt > 0 && (bolt -= raw) <= 0) A.snipe('bolt');
    for (const j of jobs) if ((j.t -= raw) <= 0) { j.done = true; j.f(); } if (jobs.some(j => j.done)) jobs = jobs.filter(j => !j.done);
    if (run && endT < 0 && overT < 0) { t += raw; } S.total = t;
    for (const e of N) { if (e.gone) continue; if (!e.live) { e.flash = Math.max(0, e.flash - dt * 5); e.y += dt * 1.1; draw(e, dt * 2); if ((e.dying -= dt) <= 0) away(e); } else think(e, e.hold ? dt * 0.2 : dt); }
    crowd(dt); C.birds(dt); mist += clamp(mistTo - mist, -raw * 0.5, raw * 0.5); fog.material.uniforms.k.value = 0.25 + 0.75 * mist; if (endT >= 0 && endT > 0.6) fog.material.uniforms.k.value *= Math.max(0, 1 - (endT - 0.6)); cigs();
    // 조준: 머리에 올라가면 시선이 느려지고 점이 붉어진다
    aim = look(); I.slow = aim.head || aim.face ? SLOW : 1; const on = Sn.scoped(), hot = (aim.head || aim.face) && endT < 0; C.show('scope', 'cls', (on ? 'on' : '') + (hot ? ' yes' : '')); C.show('cross', 'cls', hot ? 'yes' : 'none');
    { const s = $('scope'), k = clamp(Sn.kick / (KICK * rad || 1), 0, 1.2); C.show('scope', '--k', k.toFixed(2)); } if (comboT > 0 && (comboT -= raw) <= 0) $('combo').className = ''; const c = t.toFixed(1); if (c !== shownT) $('snT').textContent = shownT = c; lesson(); A.heat = heads + outs > N.length * 0.6 ? 2 : 1;
    if (overT >= 0 && (overT += raw) > 1.1) { overT = -1; return C.lose(); }
    if (endT >= 0) { endT += raw; if (flock > 0 && (endT * 7 | 0) !== ((endT - raw) * 7 | 0)) { flock--; C.bird(12.4 + R() * 3.2, 0.6 + R() * 2, 22 + R() * 18, (R() - 0.5) * 2); } if (endT > 2.9) { $('word').className = ''; endT = 99; C.done(); } }
  };
  // 결과 화면: 쏘는 사람만 없을 뿐 골목은 그대로 움직인다
  Sn.idle = dt => { aim = null; rad = Math.tan(C.cam.fov * Math.PI / 360) * 2 / innerHeight; for (const e of N) if (e.live) think(e, dt); crowd(dt); cigs(); };
  Sn.result = () => (heads === N.length ? '<b class="got">전부 헤드킬!</b><br>' : '') + '헤드킬 <b>' + heads + '</b>/' + N.length + ' · <b>' + clock(t) + '</b>';
  Sn.dbg = { get z() { return zi; }, get aim() { return aim; }, look, shoot, get t() { return t; }, set t(v) { t = v; }, get heads() { return heads; }, get outs() { return outs; }, get streak() { return streak; }, get rad() { return rad; }, get teach() { return teach; }, get endT() { return endT; }, get hurt() { return hurt; }, left, size, walker, pick, spots };
})();
