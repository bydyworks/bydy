// 새 단계의 장치: 뺑뺑이(우리 아파트 단지), 환풍구(강남역 가는 퇴근길), 비상벨(사무실)
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, R = Math.random, V = (x, y, z) => new T3.Vector3(x, y, z);
  const X = G.gear = {}; let c = null, spin = null, ventT = 0, bellW = -1; const bells = [], RAIN = 5.5;
  // 장치에 쓰는 재질: 해와 하늘빛만 받는 단순한 색
  const sunD = { value: V(0, 1, 0) }, sunC = { value: V(1, 1, 1) }, ambC = { value: V(0.5, 0.5, 0.5) };
  const mat = (col, gl = 0) => new T3.ShaderMaterial({ side: T3.DoubleSide, uniforms: { col: { value: V(...col) }, gl: { value: gl }, sunD, sunC, ambC, ...G.shared }, vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: `uniform vec3 col,sunD,sunC,ambC; uniform float gl; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); vec3 v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float s=max(dot(n,sunD),0.); vec3 c=col*(ambC*(.8+.3*n.y)+sunC*s*.8+dyn()*.6)+pow(max(dot(n,normalize(v+sunD)),0.),50.)*sunC*.4; gl_FragColor=vec4(fogged(mix(c,col,gl)),1.); }` });
  X.mat = mat;
  X.build = ctx => {
    c = ctx; const m = G.MAPS.home, [x, y, z, r] = m.SPIN, o = new T3.Group(), add = (q, t, px = 0, py = 0, pz = 0) => { const k = new T3.Mesh(q, t); k.position.set(px, py, pz); o.add(k); return k; };
    const red = mat([0.85, 0.16, 0.12]), yel = mat([0.98, 0.76, 0.14]), blu = mat([0.12, 0.42, 0.8]), st = mat([0.72, 0.75, 0.78]);
    add(new T3.CylinderGeometry(r, r * 0.94, 0.14, 32), red, 0, 0.36); add(new T3.CylinderGeometry(r * 0.86, r * 0.86, 0.03, 32), yel, 0, 0.44); add(new T3.CylinderGeometry(0.5, 0.7, 0.3, 16), blu, 0, 0.15); add(new T3.CylinderGeometry(0.09, 0.09, 1.1, 10), st, 0, 0.95); add(new T3.SphereGeometry(0.17, 12, 8), yel, 0, 1.55);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, q = new T3.CylinderGeometry(0.035, 0.035, 0.85, 6), b = add(q, st, Math.cos(a) * r * 0.86, 0.85, Math.sin(a) * r * 0.86); b.name = 'p'; const h = add(new T3.CylinderGeometry(0.035, 0.035, r * 0.86, 6).rotateZ(Math.PI / 2).translate(r * 0.43, 0, 0), i & 1 ? yel : blu, 0, 1.27); h.rotation.y = -a; }
    // 비상벨: 빨간 상자에 불이 들어와 있으면 쏠 수 있다
    const yaw = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI }; for (const [a, b, d, f, ...area] of G.MAPS.office.BELLS) {
      const k = new T3.Group(), on = new T3.MeshBasicMaterial({ color: 0xff5a3a }), put = (q, t, u, v, w) => { const e = new T3.Mesh(q, t); e.position.set(u, v, w); k.add(e); return e; }; put(new T3.BoxGeometry(0.62, 0.92, 0.12), mat([0.8, 0.1, 0.07], 0.25), 0, 0, 0.06); put(new T3.CylinderGeometry(0.21, 0.21, 0.07, 20).rotateX(Math.PI / 2), mat([0.86, 0.84, 0.78]), 0, -0.14, 0.15); put(new T3.SphereGeometry(0.1, 12, 8), on, 0, 0.28, 0.15);
      const halo = put(new T3.RingGeometry(0.5, 0.58, 28), new T3.MeshBasicMaterial({ color: 0xffd05a, transparent: true, opacity: 0.8, depthWrite: false, side: T3.DoubleSide }), 0, 0, 0.16); k.position.set(a, b, d); k.rotation.y = yaw[f]; G.MAPS.office.group.add(k); bells.push({ x: a, y: b, z: d, area, on, halo, k, t: 0, used: false });
    }
    // 환풍구 뚜껑: 살 사이로 지하의 불빛이 샌다
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 90); q.addColorStop(0, '#ffc873'); q.addColorStop(0.6, '#b8641f'); q.addColorStop(1, '#3a1c0c'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a4e55'; for (let i = 0; i < 128; i += 12) g.fillRect(0, i, 128, 7); g.fillStyle = '#7d838c'; for (let i = 0; i < 128; i += 12) g.fillRect(0, i, 128, 2); g.fillStyle = '#5c6169'; for (const i of [0, 40, 82, 122]) g.fillRect(i, 0, 6, 128); g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
    const vt = new T3.CanvasTexture(cv), vm = G.fogMat(new T3.MeshBasicMaterial({ map: vt })); vt.anisotropy = 4; for (const [a, b, d, w] of G.MAPS.night.VENTS) { const k = new T3.Mesh(new T3.PlaneGeometry(w * 2, w * 2).rotateX(-Math.PI / 2), vm); k.position.set(a, b + 0.04, d); G.MAPS.night.group.add(k); }
    o.position.set(x, y, z); m.group.add(o); spin = { o, x, y, z, r, v: 0, n: 0, wet: 0 };
  };
  // 비상벨 비추기: 사무실을 시작하기 직전에 눈길이 벽의 비상벨로 다가갔다가, 물러나며 천장의 소화 배관을 올려다보고 돌아온다.
  // 그동안 게임은 멈춰 있고 주인공이 쓸모를 혼잣말한다(DY 요청 2027-01-02). 한 줄: [시각, 벨에서 떨어진 거리, 높이, 고개]. 거리가 없으면 주인공의 눈
  const PEEK = [[0], [0.5], [1.6, 3.7, 1.8, 0.02], [2.7, 3.7, 1.8, 0.02], [3.6, 8.6, 1.5, 0.3], [5.2, 8.6, 1.5, 0.3], [6.2]], BELL = 2, SAY = [[0.7, '저기 비상벨이 있네.'], [2.8, '저걸 쏘면 천장에서 물이 쏟아지겠는데?']];
  let pk = -1; X.peeking = () => pk >= 0; X.peekBack = () => pk > PEEK.at(-2)[0]; X.peek = on => { pk = on ? 0 : -1; if (on) document.body.dataset.peek = ''; else delete document.body.dataset.peek; };
  // 주인공의 눈에 놓인 카메라를 그 시각의 자리로 옮긴다. 다 끝나면 true
  X.peekStep = (dt, cam) => {
    const t0 = pk, b = bells[BELL], eye = [cam.position.z, cam.position.y, cam.rotation.x], at = k => k.length > 1 ? [b.z + k[1], k[2], k[3]] : eye; pk += dt; const i = PEEK.findIndex(k => k[0] > pk); if (i < 0) return true;
    let k = (pk - PEEK[i - 1][0]) / (PEEK[i][0] - PEEK[i - 1][0]); k = k * k * (3 - 2 * k); const p = at(PEEK[i - 1]), q = at(PEEK[i]), v = p.map((a, n) => a + (q[n] - a) * k), far = Math.min(1, (eye[0] - v[0]) / 6); cam.position.set(cam.position.x + (b.x - cam.position.x) * far, v[1], v[0]); cam.rotation.x = v[2];
    for (const [t, s] of SAY) if (t0 < t && pk >= t) c.say(s);
    const w = 0.5 + 0.5 * Math.sin(pk * 7); b.on.color.setHex(0xff6a3a); b.halo.visible = true; b.halo.scale.setScalar(1 + w * 0.22); b.halo.material.opacity = 0.45 + w * 0.55;
    // 배관에서 물이 몇 방울 샌다
    if (pk > 2.9 && R() < dt * 16) { const x = b.x + (R() - 0.5) * 9; FX.p(x, 5.2, b.z + 2.2, 0, 0, 0, 1, 0.06, 0.78, 0.93, 1, 0.95, 0, 9); if (R() < 0.35) c.play('plop'); } return false;
  };
  const arm = () => { for (const b of bells) { b.used = false; b.t = 0; } };
  X.reset = st => { arm(); bellW = -1; const l = Math.hypot(...st.dir); sunD.value.set(...st.dir).divideScalar(l); sunC.value.set(...st.sun); ambC.value.set(...st.amb); if (spin) { spin.v = 0; spin.wet = 0; } };
  // 물줄기가 장치에 닿았나. t: 벽까지의 거리, k: 물의 세기
  X.shoot = (e, dx, dy, dz, t, k) => {
    if (G.BELLS) for (const b of bells) { if (b.used) continue; const px = b.x - e.x, py = b.y - e.y, pz = b.z - e.z, s = px * dx + py * dy + pz * dz; if (s < 0 || s > t + 0.6 || Math.hypot(px - dx * s, py - dy * s, pz - dz * s) > 0.62) continue; b.used = true; b.t = RAIN; b.n = 0; X.rang = (X.rang || 0) + 1; c.play('bell'); c.play('fount'); c.shake(0.35); c.toast('비상벨! 천장에서 물이 쏟아진다', 'good', 2); }
    if (G.SPIN && spin) { const q = spin, px = q.x - e.x, py = q.y + 0.7 - e.y, pz = q.z - e.z, s = px * dx + py * dy + pz * dz; if (s > 0 && s - q.r < t + 1.4) { const mx = px - dx * s, my = py - dy * s, mz = pz - dz * s; if (Math.hypot(mx, mz) < q.r + 0.1 && Math.abs(my) < 0.95) { if (q.v < 1) { q.n++; c.play('plop', 1.2); } q.v = Math.min(15, q.v + 1.35 * k); q.wet = Math.min(1, q.wet + 0.16 * k); if (R() < 0.5) FX.splash(e.x + dx * (s - q.r * 0.8), e.y + dy * s, e.z + dz * (s - q.r * 0.8), -dx, 0.4, -dz, 4, 0.8); } } }
  };
  const REACH = 6.2, LIFT = 11.4;
  X.step = dt => {
    if (G.BELLS) {
      const P = c.P, last = G.STAGES[c.S.stage].waves.length - 1; if (c.S.wave !== bellW) { if (c.S.wave === last && bellW >= 0 && bells.some(b => b.used)) c.toast('비상벨이 다시 켜졌다', 'info', 2); if (c.S.wave === last) arm(); bellW = c.S.wave; }
      for (const b of bells) {
        const live = !b.used, p = 0.5 + 0.5 * Math.sin(c.S.time * 5); b.on.color.setHex(b.t > 0 ? (c.S.time * 8 | 0) % 2 ? 0xffffff : 0xff2a10 : live ? 0xff6a3a : 0x3a2020); b.halo.visible = live; b.halo.scale.setScalar(1 + p * 0.12); b.halo.material.opacity = 0.35 + p * 0.5; if (live && c.S.time > 14 && Math.hypot(P.x - b.x, P.z - b.z) < 14 && Math.abs(P.y - b.y) < 3) c.tell('bell', '빨간 비상벨을 쏘세요');
        if (b.t <= 0) continue; b.t -= dt; const [x0, z0, x1, z1] = b.area, m = (x1 - x0) * (z1 - z0), rnd = () => [x0 + R() * (x1 - x0), z0 + R() * (z1 - z0)];
        for (let i = 0, n = Math.min(14, m * dt * 1.4 + R()); i < n; i++) { let [x, z] = rnd(); if (i & 1) { x = P.x + (R() - 0.5) * 14; z = P.z + (R() - 0.5) * 14; if (x < x0 || x > x1 || z < z0 || z > z1) continue; } FX.p(x, 5.4, z, (R() - 0.5) * 0.8, -5 - R() * 3, (R() - 0.5) * 0.8, 0.62, 0.05, 0.78, 0.93, 1, 0.85, 0, 12); if (R() < 0.5) { const y = G.world.floorAt(x, z); FX.splash(x, y + 0.05, z, 0, 1, 0, 2, 0.45); if (R() < 0.3) FX.wet(x, y, z, 0, 1, 0, 0.5); } }
        if ((b.n -= dt) < 0) { b.n = 0.35; c.play('splat', 0.5); const inA = o => o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1; for (const e of c.foes()) { if (!inA(e)) continue; if (e.bl !== b) { e.bl = b; c.bonus(e, '비상벨!'); if (e.st !== 'zap') c.daze(e, e.T.boss ? 1.2 : 1.8); } const a = R() * 6.3; c.hurt(e, 14, Math.sin(a), 0, Math.cos(a), 0.6, e.x, e.y + e.h * 0.9, e.z, false); } c.wash((x0 + x1) / 2, (z0 + z1) / 2, 0, [x0, z0, x1, z1]); if (inA(P)) c.S.water = Math.min(100, c.S.water + 6); }
      }
    }
    // 환풍구: 밟으면 지하철 바람에 떠오른다. 비둘기도 가끔 떠올라 멍해진다
    if (G.VENTS) {
      const P = c.P; ventT -= dt; const over = (o, [x, y, z, r]) => Math.abs(o.x - x) < r && Math.abs(o.z - z) < r && o.y < y + 0.35;
      for (const v of G.VENTS) {
        const [x, y, z, r] = v, d = Math.hypot(P.x - x, P.z - z); if (d > 40) continue; if (R() < dt * 22) FX.p(x + (R() - 0.5) * r * 1.6, y + 0.1, z + (R() - 0.5) * r * 1.6, (R() - 0.5) * 0.6, 3.5 + R() * 3, (R() - 0.5) * 0.6, 0.8 + R() * 0.5, 0.35, 0.9, 0.92, 0.95, 0.2, 1, 0, 1.4); if (R() < dt * 5) FX.p(x + (R() - 0.5) * r, y + 0.1, z + (R() - 0.5) * r, (R() - 0.5) * 2, 6 + R() * 2, (R() - 0.5) * 2, 1.1, 0.05, 1, 0.92, 0.7, 0.9, 0, 6);
        if (d < 9) c.tell('vent', '환풍구를 밟아 보세요');
        if (P.ground && over(P, v)) { P.vy = LIFT; P.ground = false; const s = Math.hypot(P.vx, P.vz); if (s > 1) { P.vx *= 7.8 / s; P.vz *= 7.8 / s; } c.play('fan'); c.play('jump'); c.shake(0.3); X.lift = (X.lift || 0) + 1; for (let i = 0; i < 16; i++) FX.p(x + (R() - 0.5) * r * 2, y + 0.1, z + (R() - 0.5) * r * 2, (R() - 0.5) * 2, 5 + R() * 5, (R() - 0.5) * 2, 0.8, 0.3, 0.92, 0.94, 0.96, 0.35, 1, 0, 1.4); }
      }
      if (ventT < 0) { ventT = 0.25; for (const e of c.foes()) if (e.ground !== false && !e.T.boss && !((e.vt || 0) > c.S.time)) for (const v of G.VENTS) if (over(e, v)) { e.vt = c.S.time + 5; e.vy = 8.5; if (e.st !== 'zap') c.daze(e, 1.8); break; } }
    }
    if (G.SPIN && spin) {
      const q = spin, P = c.P; q.v = Math.max(0, q.v - dt * (0.5 + q.v * 0.16)); q.o.rotation.y += q.v * dt; q.wet = q.v > 4 ? q.wet : Math.max(0, q.wet - dt * 0.5);
      if (Math.hypot(P.x - q.x, P.z - q.z) < 8) c.tell('spin', '뺑뺑이를 물로 쏘면 돌면서 물을 뿌립니다');
      if (q.v < 5 || q.wet < 0.3) return; const f = Math.min(1, (q.v - 4) / 6);
      for (let i = 0; i < 6; i++) if (R() < dt * 46 * f) { const a = q.o.rotation.y * -1 + i * Math.PI / 3, s = 5.5 + R() * 3.5 * f; FX.p(q.x + Math.cos(a) * q.r, q.y + 1 + R() * 0.3, q.z + Math.sin(a) * q.r, Math.cos(a - 1) * s, 1.8 + R() * 1.6, Math.sin(a - 1) * s, 1, 0.07, 0.8, 0.95, 1, 0.9, 0, 8); if (R() < 0.12) FX.wet(q.x + Math.cos(a) * (2 + R() * 4), 0.3, q.z + Math.sin(a) * (2 + R() * 4), 0, 1, 0, 0.35); }
      if ((q.tk = (q.tk || 0) - dt) < 0) { q.tk = 0.3; c.at(q.x, q.z, 'swish'); const w = 2.6 + (REACH - 2.6) * f; for (const e of c.foes()) { const x = e.x - q.x, z = e.z - q.z, d = Math.hypot(x, z) || 1; if (d > w || !c.sees(q.x, q.y + 1.3, q.z, e.x, e.y + e.h * 0.6, e.z)) continue; if (e.sp !== q.n) { e.sp = q.n; c.bonus(e, '뺑뺑이!'); } c.hurt(e, 17, x / d, 0, z / d, 1.4, e.x, e.y + 0.9, e.z, false); } c.wash(q.x, q.z, w); }
    }
  };
})();
