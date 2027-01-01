// 소나기 기관총: 보너스 단계(스몸비 골목)를 시간 안에 빠져나가면 받고, 그 뒤로 계속 쓰는 총. 물은 기본 물총처럼 소화전에서 채운다.
// 기본 물총의 묵직한 한 발을 회전 물총처럼 잇달아 쏜다(2027-01-02 DY 요청). 누르고 있으면 총열이 돌면서 점점 빨라진다. 대신 물을 빨리 쓴다
// 곧게 나가는 총이라 맞는 계산은 game.js의 fire가 기본 물총과 똑같이 하고, 여기서는 빠르기와 물줄기 그림, 총 모양만 맡는다. 모델은 tools/gatgun.py
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, T3 = THREE, V3 = T3.Vector3, R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const X = G.gat = { sp: 0 }; let c = null;
  // SLOW, FAST: 처음과 다 돌았을 때 한 발 사이의 시간(초), UP, DOWN: 다 빨라지고 다 느려지는 데 걸리는 시간
  const SLOW = X.SLOW = 0.2, FAST = X.FAST = 0.08, UP = X.UP = 0.8, DOWN = 1.1, AXIS = 0.022;
  X.W = { id: 'gat', name: '소나기 기관총', lux: true, cost: 1.25, cd: SLOW, dmg: 22, n: 1, spread: 0.02, range: 36, far: 30, knock: 3.4, kick: [0.06, 0.05, 0.01], thick: 0.075, pos: [0.2, -0.27, -0.6], tall: [0.1, -0.28, -0.66], side: true, yaw: 0.16, tilt: 0.05, scale: 0.84, line: '누르고 있으면 점점 빨라진다' };

  // ---------- 총: 도는 총열과 왼쪽에 눕힌 둥근 물통 ----------
  const TANK = G.tank.GUN.gat = { r: 0.064, h: 0.176, at: [-0.166, -0.04, -0.1], rot: [Math.PI / 2, 0, 0] };
  TANK.geo = k => { const r = TANK.r * k, h = TANK.h * (1 - (1 - k) * 0.5), o = (TANK.h - h) / 2, p = [[0.001, 0], [0.72, 0], [0.93, 0.04], [1, 0.11], [1, 0.3], [0.955, 0.34], [0.955, 0.38], [1, 0.42], [1, 0.62], [0.955, 0.66], [0.955, 0.7], [1, 0.74], [1, 0.9], [0.93, 0.965], [0.72, 1], [0.001, 1]].map(([x, y]) => new T3.Vector2(x * r, o + y * h)), g = new T3.LatheGeometry(p, 30); g.setAttribute('col', new T3.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; };
  X.dress = (a, view = true) => {
    const k = new G.Actor('gatb', { view }); k.mesh.frustumCulled = false; k.mesh.position.set(0, AXIS, 0); a.mesh.add(k.mesh); a.kids = { gatb: k }; a.jug = G.tank.onGun(a, 'gat', view); a.tip = new V3(0, AXIS + 0.05, -0.6);
    const f = a.free.bind(a); a.free = () => { k.free(); f(); }; return a;
  };
  X.load = async () => { const i = c.W.findIndex(w => w.lux); if (c.guns[i]) return; await G.gunModel('gat'); if (c.guns[i]) return; const a = X.dress(new G.Actor('gat', { view: true })); a.mesh.scale.setScalar(X.W.scale); a.mesh.frustumCulled = false; a.mesh.visible = false; c.vs.add(a.mesh); c.guns[i] = a; };

  // ---------- 쏘기 ----------
  let n = 0; const tmp = new V3();
  // 굵은 물 한 덩이. 번갈아 희고 푸르게 나가 소나기처럼 보인다
  X.shot = (mz, x, y, z) => {
n++; const dx = x - mz.x, dy = y - mz.y, dz = z - mz.z, l = Math.hypot(dx, dy, dz) || 1, W = X.W; tmp.set(x, y, z);
    const a = FX.tracer(mz, tmp, W.thick, 52, n & 1 ? 0x7fdcff : 0xd8f6ff); a.s = 0; a.tail = 2.6 + X.sp * 1.6; const b = FX.tracer(mz, tmp, W.thick * 0.5, 60, 0xffffff); b.s = -1.4 - R(); b.tail = 1.6;   // 앞의 굵은 덩이와 뒤따르는 가는 줄기
    for (let i = 0; i < 3; i++) FX.p(mz.x, mz.y, mz.z, dx / l * 7 + (R() - 0.5) * 4, dy / l * 7 + (R() - 0.3) * 3, dz / l * 7 + (R() - 0.5) * 4, 0.18 + R() * 0.1, 0.03 + R() * 0.03, 0.8, 0.96, 1, 0.9);
    FX.splash(x - dx / l * 0.1, y, z - dz / l * 0.1, -dx / l, 0.35, -dz / l, 6, 1.1);
  };
  const tune = () => { X.W.cd = lerp(SLOW, FAST, X.sp * (2 - X.sp)); };
  X.init = ctx => { c = ctx; tune(); }; X.clear = () => { X.sp = 0; tune(); };
  X.step = (dt, held) => { X.sp = clamp(X.sp + (held ? dt / UP : -dt / DOWN), 0, 1); tune(); };
  // 총열: 한 발에 한 칸(여섯 총열)씩 도는 빠르기. 멈출 때는 스르르 선다
  let an = 0; X.view = (g, dt) => { if (!g) return; an = (an + TAU / 6 / FAST * (X.sp > 0.02 ? 0.25 + 0.75 * X.sp : 0) * dt) % TAU; const q = g.kids.gatb; q.mesh.rotation.z = an; q.u.lit.value.copy(g.u.lit.value); q.u.sunK.value = g.u.sunK.value; q.u.flash.value.copy(g.u.flash.value); };
})();
