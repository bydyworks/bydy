// 게임 본체: 플레이어, 무기, 비둘기, 단계, 화면 표시
(() => {
  'use strict';
  const G = window.GUGU, W = G.world, FX = G.fx, A = G.audio, I = G.input, $ = id => document.getElementById(id);
  const R = Math.random, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, V3 = THREE.Vector3;
  const play = A.play;
  const EYE = 1.58, SPEED = 7, JUMP = 5.6, GRAV = 16, DRAIN = 0.1, FILL = 75, REACH = 2, LOW = 30, MAXC = 3;

  // 무기 (전부 물탱크 하나를 나눠 쓴다)
  const WEAPONS = [
    { id: 'pump', name: '펌프 물대포', cost: 5.5, cd: 0.72, dmg: 11, n: 9, spread: 0.052, range: 26, knock: 9, kick: [0.17, 0.2, 0.034], thick: 0.055, pos: [0.36, -0.235, -0.74], scale: 0.8 },
    { id: 'rotary', name: '회전 물총', cost: 1.05, cd: 0.082, dmg: 13, n: 1, spread: 0.02, range: 34, knock: 1.7, kick: [0.035, 0.03, 0.007], thick: 0.045, pos: [0.36, -0.245, -0.74], scale: 0.78, spin: true },
    { id: 'ext', name: '소화기', cost: 1, cd: 0.09, dmg: 17, n: 1, spread: 0, range: 8, knock: 3.4, kick: [0.02, 0.02, 0.004], pos: [0.36, -0.235, -0.72], scale: 0.86, cone: 0.36 },
  ];
  const TYPES = {
    n: { hp: 70, s: 1, v: 1.1, run: 4.2, score: 100, tint: [1, 1, 1], ring: 1, cool: 3.4 },
    r: { hp: 45, s: 0.86, v: 1.8, run: 6.2, score: 150, tint: [0.72, 0.92, 1.25], ring: 1, cool: 4.4 },
    b: { hp: 190, s: 1.28, v: 0.9, run: 2.2, score: 250, tint: [1.12, 0.86, 0.7], ring: 3, cool: 3 },
    boss: { hp: 1500, s: 2, v: 1.5, run: 2.6, score: 2000, tint: [1.25, 0.62, 0.62], ring: 7, cool: 2.5 },
  };

  // ---------- 화면 ----------
  const canvas = $('view'), rd = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let badShader = false; G.shaderErrors = [];
  rd.debug.onShaderError = (gl, pr, vsh, fsh) => { const src = gl.getShaderSource(fsh) || ''; G.shaderErrors.push([gl.getProgramInfoLog(pr), gl.getShaderInfoLog(vsh), gl.getShaderInfoLog(fsh)].join(' ').trim()); if (src.includes('lightTex')) badShader = true; console.error(G.shaderErrors.at(-1)); };
  rd.outputColorSpace = THREE.LinearSRGBColorSpace; rd.autoClear = false; THREE.ColorManagement.enabled = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 2, 0.06, 160), vs = new THREE.Scene(), vc = new THREE.PerspectiveCamera(58, 2, 0.01, 5);
  cam.rotation.order = 'YXZ';
  const QUAL = [300, 420, 600]; const opt = { q: 1, sens: 1, inv: false, snd: true, mus: true };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('gugu3') || '{}')); } catch (e) { /* 저장 못 해도 됨 */ }
  function resize() {
    const w = innerWidth, h = innerHeight, k = Math.min(1.5, QUAL[opt.q] / Math.min(w, h)); rd.setPixelRatio(1); rd.setSize(Math.round(w * k), Math.round(h * k), false);
    cam.aspect = vc.aspect = w / h; cam.fov = baseFov = w > h ? clamp(2 * Math.atan(Math.tan(0.8) / (w / h)) * 57.3, 50, 74) : 74; vc.updateProjectionMatrix(); FX.uH.value = rd.domElement.height;
  }
  let baseFov = 60, skyM;

  // ---------- 상태 ----------
  const P = G.player = { x: 26, y: 0, z: 35, vx: 0, vy: 0, vz: 0, r: 0.34, h: 1.72, ground: true, yaw: 0, pitch: 0 };
  const S = G.S = { air: 100, water: 100, score: 0, combo: 0, comboT: 0, complaints: 0, killed: 0, stage: 0, wave: 0, time: 0, total: 0, owned: [true, false, false], w: 0, shots: 0, hits: 0 };
  let E = [], rings = [], birds = [], items = [], props = [], guns = [];
  G.enemies = () => E; G.playing = false; let mode = 'load', cd = 0, eyeY = EYE, slowT = 0, hitT = 0, shake = 0, haze = 0, spin = 0, bob = 0, swapT = 1, nextW = 0, waveT = 0, lookT = 0, fillT = 0, emptyT = 0, boss = null, lastFire = 9, pumpT = 9, coughT = 0;
  const rec = { z: 0, vz: 0, r: 0, vr: 0, p: 0, vp: 0, roll: 0, sx: 0, sy: 0 }, fwd = new V3(), right = new V3(), up = new V3(), eye = new V3(), tmp = new V3(), tmp2 = new V3(), lit = [1, 1, 1];

  // ---------- 비둘기 ----------
  function spawn(zone, type, drop) {
    const T = TYPES[type], z = G.ZONES[zone], used = E.map(e => e.home), spots = z.filter(q => !used.some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < 1)), q = (spots.length ? spots : z)[R() * (spots.length || z.length) | 0];
    const y = zone === 'booth' ? 0.62 : W.floorAt(q[0], q[1]), e = { x: q[0], y: y + (drop ? 15 + R() * 5 : 0), z: q[1], vx: 0, vy: 0, vz: 0, r: 0.34 * Math.min(1.5, T.s), h: 1.8 * T.s, T, type, hp: T.hp, home: q, st: drop ? 'drop' : 'smoke', t: R() * 3, dir: R() * 6.3, yaw: R() * 6.3, cool: 1.5 + R() * 3, alert: false, flash: 0, wet: 0, puff: R(), stun: 0, regen: 0, call: false };
    e.a = new G.Actor('pigeon'); e.a.u.tint.value.set(...T.tint); e.a.mesh.scale.setScalar(T.s); scene.add(e.a.mesh); e.a.step(R()); E.push(e); return e;
  }
  function spawnLegal() { G.ZONES.booth = G.LEGAL; for (let i = 0; i < 3; i++) { const e = spawn('booth', 'n'); e.legal = true; e.home = G.LEGAL[i]; e.x = e.home[0]; e.z = e.home[1]; e.y = 0.62; e.yaw = i * 1.4 - 1; e.calmT = 0; } }
  const illegal = () => E.reduce((n, e) => n + (!e.legal && e.st !== 'dead' ? 1 : 0), 0);

  function hurt(e, dmg, dx, dy, dz, knock, hx, hy, hz, head) {
    if (e.st === 'dead') return;
    e.flash = 1; e.wet = 1;
    if (e.legal) {
      if (e.calmT > 0) return; e.calmT = 1.6; S.complaints++; S.combo = 0; S.score = Math.max(0, S.score - 150); e.a.play('hit', true); play('bad'); play('coo', 0.8); buzz([60, 40, 60]);
      toast('민원 접수! 흡연부스 안은 쏘면 안 됩니다  −150', 'bad', 2.2); if (S.complaints >= MAXC) finish('complaints'); return;
    }
    S.hits++; const d = dmg * (head ? 1.7 : 1); e.hp -= d; e.regen = 0; e.alert = true;
    const k = knock / (e.T.s * e.T.s); if (e.st !== 'drop') { e.vx += dx * k; e.vz += dz * k; if (e.ground) e.vy = Math.max(e.vy, Math.min(3.2, k * 0.28)); }
    hitT = 0.16; hitKind = head ? 'crit' : ''; FX.splash(hx, hy, hz, -dx, 0.3, -dz, head ? 9 : 5, 0.9);
    if (e.hp <= 0) return kill(e, dx, dz, k, head);
    e.acc = (e.acc || 0) + d; if (e.st !== 'drop' && e.acc > e.T.hp * (e.type === 'boss' ? 0.09 : 0.2)) { e.acc = 0; e.st = 'hit'; e.t = 0; e.mv = 0; e.stun = e.type === 'boss' ? 0.18 : 0.3; e.a.play('hit', true); if (R() < 0.5) play('coo', 1.25 / e.T.s); }
  }
  function kill(e, dx, dz, k, head) {
    e.st = 'dead'; e.t = 0; e.a.play('die', true); const h = Math.hypot(dx, dz) || 1, f = clamp(k, 3.5, 9); e.vx = dx / h * f; e.vz = dz / h * f; e.vy = 3.2 + f * 0.2; e.ground = false; e.yaw = Math.atan2(-dx, -dz); e.dir = e.yaw; FX.burst(e.x, e.y + e.h * 0.62, e.z, dx / h, dz / h);
    e.a.mouth(tmp); FX.spark(tmp.x, tmp.y, tmp.z, 9); FX.steam(tmp.x, tmp.y, tmp.z); FX.feathers(e.x, e.y + e.h * 0.6, e.z, dx, dz, 10);
    S.killed++; S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 6; const gain = e.T.score * Math.min(5, S.combo) + (head ? 50 : 0); S.score += gain; S.air = Math.min(100, S.air + 2.5);
    play('douse'); hitT = 0.3; hitKind = 'kill'; shake = Math.max(shake, 0.35); slowT = e.type === 'boss' ? 1.1 : 0.055; buzz(e.type === 'boss' ? [80, 40, 160] : 28); faceDo('nod');
    tmp.y += 0.45 * e.T.s; pop(tmp, (head ? '명중! ' : '') + '+' + gain, S.combo > 1); if (S.combo > 1) toast('청정 콤보 ×' + S.combo, 'good', 1.1); if (e.type === 'boss') { boss = null; $('boss').classList.add('hidden'); for (const o of E) if (o !== e && !o.legal && o.st !== 'dead') { o.hp = 1; o.regen = -1e9; } }
    if (illegal() === 0) { slowT = Math.max(slowT, 0.5); waveT = 1.6; }
  }
  function poof(e) {
    FX.feathers(e.x, e.y + 0.7 * e.T.s, e.z, 0, 0, 24 * e.T.s | 0); play('wings'); const n = e.type === 'boss' ? 6 : e.type === 'b' ? 2 : 1;
    for (let i = 0; i < n; i++) { const b = { a: new G.Actor('bird'), x: e.x, y: e.y + 0.6, z: e.z, d: R() * 6.3, t: 0 }; b.a.mesh.scale.setScalar(1.3); scene.add(b.a.mesh); birds.push(b); }
    e.a.free(); e.gone = true;
  }
  function ringShot(e) {
    const n = e.T.ring, by = Math.atan2(P.x - e.x, P.z - e.z); play('ring'); e.a.mouth(tmp);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * (e.type === 'boss' ? 0.24 : 0.2), sp = e.type === 'boss' ? 8 : 6, dx = Math.sin(by + o), dz = Math.cos(by + o), dist = Math.hypot(P.x - tmp.x, P.z - tmp.z) || 1;
      const m = new THREE.Mesh(ringG, ringMat); m.position.copy(tmp); scene.add(m); rings.push({ m, dx: dx * sp, dy: (P.y + 1.25 - tmp.y) / dist * sp, dz: dz * sp, t: 0, big: e.type === 'boss' ? 1.7 : 1 });
    }
  }
  const ringG = new THREE.TorusGeometry(0.24, 0.085, 5, 10), ringMat = new THREE.MeshBasicMaterial({ color: 0xdcdcd2, transparent: true, opacity: 0.8 });

  function think(e, dt) {
    const T = e.T; e.t += dt; e.flash = Math.max(0, e.flash - dt * 9); e.wet = Math.max(0, e.wet - dt * 0.35);
    const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), a = e.a; let mvx = 0, mvz = 0, want = null, face = null;
    if (e.legal) { e.calmT = Math.max(0, e.calmT - dt); if (e.calmT <= 0.9) a.play('idle'); }
    else if (e.st === 'dead') {
      e.vy -= GRAV * dt; W.move(e, dt); if (e.ground) { e.vx *= 1 - 6 * dt; e.vz *= 1 - 6 * dt; } if (e.t > (e.type === 'boss' ? 1.4 : 0.8)) return poof(e); FX.p(e.x, e.y + 0.8, e.z, R() - 0.5, 0, R() - 0.5, 0.4, 0.06, 0.5, 0.9, 1);
    } else if (e.st === 'drop') { e.y -= 11 * dt; e.yaw += 7 * dt; a.play('run'); if (R() < 0.4) FX.p(e.x, e.y + 1, e.z, R() - 0.5, 2, R() - 0.5, 0.8, 0.14, 0.7, 0.72, 0.75, 1, 2, 0); const f = W.floorAt(e.x, e.z, 3.5); if (e.y <= f) { e.y = f; e.st = 'smoke'; e.t = 0; for (let i = 0; i < 8; i++) FX.smoke(e.x + R() - 0.5, f + 0.1, e.z + R() - 0.5, 1.6, 0.5); play('land'); if (e.type === 'boss') shake = 1; } }
    else {
      const see = d < 24 && (!((G.tick + (e.home[0] | 0)) & 7) ? (e.see = W.sees(e.x, e.y + 1.5 * T.s, e.z, P.x, P.y + 1.4, P.z)) : e.see);
      e.cool -= dt; e.regen += dt; if (e.regen > 4 && e.hp < T.hp && e.type !== 'boss') e.hp = Math.min(T.hp, e.hp + 12 * dt);
      if (e.st === 'hit') { if (e.t > e.stun) { e.st = e.type === 'n' || e.type === 'r' ? 'flee' : 'chase'; e.t = 0; e.fl = 0.9 + R(); e.dir = Math.atan2(-dx, -dz) + (R() - 0.5) * 1.6; } }
      else if (e.st === 'blow') { face = Math.atan2(dx, dz); if (e.t > 0.42 && !e.shot) { e.shot = true; ringShot(e); } if (e.t > 0.8) { e.st = 'smoke'; e.t = 0; } }
      else if (e.alert && see && e.cool <= 0 && d < 20) { e.st = 'blow'; e.t = 0; e.mv = 0; e.shot = false; e.cool = T.cool * (0.8 + R() * 0.6) * (1.15 - S.stage * 0.12); a.play('blow', true); }
      else if (e.st === 'flee') { want = 'run'; mvx = Math.sin(e.dir) * T.run; mvz = Math.cos(e.dir) * T.run; if (e.t > e.fl) { e.st = 'smoke'; e.t = 0; } }
      else if (e.type === 'b' || e.type === 'boss' || e.st === 'chase') { if (e.alert && see && d > 5) { e.mv = 0; e.dir = Math.atan2(dx, dz); mvx = Math.sin(e.dir) * T.run; mvz = Math.cos(e.dir) * T.run; want = 'walk'; } else idle(e, dt); }
      else idle(e, dt);
      if (!e.alert && see && d < (S.stage ? 13 : 9)) { e.nt = (e.nt || 0) + dt; if (e.nt > 1.1) { e.alert = true; e.cool = 0.4 + R(); pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '!', true); play('coo', 1.1 / T.s); } }
      if (e.mv) { mvx = Math.sin(e.dir) * e.mv; mvz = Math.cos(e.dir) * e.mv; want = 'walk'; }
      if (e.type === 'boss' && e.hp < T.hp * 0.5 && !e.call) { e.call = true; toast('부장이 회식을 소집했다!', 'bad', 2); play('wave'); for (const z of ['plaza', 'plaza', 'street']) spawn(z, 'r', true).alert = true; }
      const k = e.ground ? 7 : 1.2; e.vx += (mvx - e.vx) * Math.min(1, k * dt); e.vz += (mvz - e.vz) * Math.min(1, k * dt); e.vy -= GRAV * dt;
      const px = e.x, pz = e.z; if (W.move(e, dt) && want) e.dir += 1.6 + R() * 2;
      // 걸리는 곳 정리: 흡연부스 안으로는 못 들어가고, 맵 밖으로 나가면 제자리로
      if (e.x > 21.7 && e.x < 30.3 && e.z > 11.7 && e.z < 17 && e.y < 3) { if (px > 21.7 && px < 30.3 && pz > 11.7 && pz < 17) { e.z = 17.2; } else { e.x = px; e.z = pz; } e.vx = e.vz = 0; e.dir = (R() - 0.5) * 2; }
      if (e.y < -3 || e.x < 1 || e.x > 51 || e.z < 1 || e.z > 39) { e.x = e.home[0]; e.z = e.home[1]; e.y = W.floorAt(e.x, e.z); e.vx = e.vy = e.vz = 0; }
      { const m = e.r + P.r + 0.25; if (d < m && d > 0.01 && Math.abs(e.y - P.y) < e.h) { const ux = -dx / d, uz = -dz / d, s = Math.max(0, (m - d) * 8 - e.vx * ux - e.vz * uz); e.vx += ux * s; e.vz += uz * s; } }
      for (const o of E) if (o !== e && o.st !== 'dead') { const ox = e.x - o.x, oz = e.z - o.z, q = Math.hypot(ox, oz), m = e.r + o.r; if (q < m && q > 0.01 && Math.abs(e.y - o.y) < 1) { e.vx += ox / q * 9 * dt; e.vz += oz / q * 9 * dt; } }
      if (want) { a.play(want); face = e.dir; } else if (e.st === 'smoke' || e.st === 'chase') a.play('idle');
      if (e.st === 'smoke' && !want && e.alert && see) face = Math.atan2(dx, dz);
      e.puff -= dt; if (e.puff < 0) { e.puff = 0.3; a.mouth(tmp); FX.smoke(tmp.x, tmp.y + 0.05, tmp.z, 0.8 * T.s); }
    }
    if (e.legal) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.5; a.mouth(tmp); FX.smoke(tmp.x, tmp.y + 0.05, tmp.z, 0.8); } }
    if (face !== null) { let q = (face - e.yaw) % 6.283; if (q > 3.1416) q -= 6.283; if (q < -3.1416) q += 6.283; e.yaw += clamp(q, -9 * dt, 9 * dt); }
    draw(e, dt);
  }
  function idle(e, dt) {
    e.wt = (e.wt ?? R() * 3) - dt; if (e.wt < 0) { if (e.mv) { e.mv = 0; e.wt = 1.5 + R() * 3; } else { e.mv = e.T.v; e.wt = 0.8 + R() * 1.6; const hx = e.home[0] - e.x, hz = e.home[1] - e.z; e.dir = Math.hypot(hx, hz) > 3 ? Math.atan2(hx, hz) : R() * 6.3; } }
  }
  function draw(e, dt) {
    const a = e.a, m = a.mesh; m.position.set(e.x, e.y, e.z); m.rotation.y = e.yaw; m.updateMatrixWorld(); a.step(dt);
    G.lightAt(e.x, e.z, lit); a.u.lit.value.set(lit[0] * 0.95 + 0.2 + S.stage * 0.18, lit[1] * 0.95 + 0.2 + S.stage * 0.18, lit[2] * 0.95 + 0.2 + S.stage * 0.18); a.u.flash.value.w = e.flash * 0.55; a.u.wet.value = e.wet;
  }
  // 담배: 비둘기마다 흰 막대와 빨간 불
  const cigG = new THREE.CylinderGeometry(0.011, 0.011, 0.15, 5).rotateX(Math.PI / 2).translate(0, 0, 0.07), tipG = new THREE.SphereGeometry(0.017, 5, 4).translate(0, 0, 0.15);
  let cigI, tipI; const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), YY = new V3(0, 1, 0), off = new THREE.Matrix4().makeScale(0, 0, 0);
  function drawCigs() {
    let i = 0; for (const e of E) { if (e.st === 'dead' || e.gone || i > 39) continue; e.a.mouth(tmp); qq.setFromAxisAngle(YY, e.yaw); const s = e.T.s; mm.compose(tmp, qq, tmp2.set(s, s, s)); cigI.setMatrixAt(i, mm); const far = Math.max(1, tmp.distanceTo(eye) / 5); mm.compose(tmp, qq, tmp2.set(s * far, s * far, s)); tipI.setMatrixAt(i++, mm); }
    for (; i < 40; i++) { cigI.setMatrixAt(i, off); tipI.setMatrixAt(i, off); } cigI.instanceMatrix.needsUpdate = tipI.instanceMatrix.needsUpdate = true;
  }

  // ---------- 쏘기 ----------
  // 광선이 처음 닿는 비둘기
  function trace(ox, oy, oz, dx, dy, dz, max) {
    let best = null, bt = max; const h2 = dx * dx + dz * dz || 1e-9;
    for (const e of E) {
      if (e.st === 'dead' || e.gone) continue; const cx = e.x - ox, cz = e.z - oz, r = e.r * 1.15, b = (cx * dx + cz * dz) / h2, q = cx * cx + cz * cz - b * b * h2; if (q > r * r || b < 0) continue;
      let t = Math.max(0, b - Math.sqrt((r * r - q) / h2)), y = oy + dy * t; if (y < e.y || y > e.y + e.h * 1.04) { t = b; y = oy + dy * t; if (y < e.y || y > e.y + e.h * 1.04) continue; }
      if (t < bt && t >= 0) { bt = t; best = { e, t, head: y > e.y + e.h * 0.76 }; }
    } return best;
  }
  // 조준 보정: 거의 맞힌 비둘기 쪽으로 살짝 당긴다. 부스 안은 절대 당기지 않는다
  function legalNear(px, pz, w) { const l = Math.hypot(px, pz); return E.some(o => { if (!o.legal) return false; const x = o.x - eye.x, z = o.z - eye.z, t = (x * px + z * pz) / l; return t > 0 && t < l && Math.abs(x * pz - z * px) / l < o.r * 1.15 + w.spread * t; }); }
  function assist(w) {
    let best = null, be = 1; for (const e of E) {
      if (e.legal || e.st === 'dead' || e.gone) continue; const px = e.x - eye.x, pz = e.z - eye.z, py = clamp(eye.y + fwd.y / Math.hypot(fwd.x, fwd.z) * Math.hypot(px, pz), e.y + e.h * 0.35, e.y + e.h * 0.92) - eye.y, d = Math.hypot(px, py, pz);
      if (d > w.range) continue; const c = (px * fwd.x + py * fwd.y + pz * fwd.z) / d; if (c < 0.9) continue; const er = Math.acos(Math.min(1, c)) / Math.max(I.touch ? 0.085 : 0.022, Math.atan((I.touch ? 0.6 : 0.42) * e.T.s / d));
      if (er < be && W.ray(eye.x, eye.y, eye.z, px / d, py / d, pz / d, d).i < 0 && !legalNear(px, pz, w)) { be = er; best = [px / d, py / d, pz / d, e]; }
    } return best;
  }
  function fire(w) {
    cd = w.cd; lastFire = 0; pumpT = 0; S.water = Math.max(0, S.water - w.cost); S.shots++; if (w.id === 'pump') { play('pump'); buzz(18); } else play(w.id);
    rec.vz += w.kick[0] * 26; rec.vr += w.kick[1] * 26; rec.vp += w.kick[2] * 26; rec.roll += (R() - 0.5) * w.kick[1] * 0.16; shake = Math.max(shake, w.kick[2] * 6);
    const mz = tmp2.copy(eye).addScaledVector(fwd, 0.9).addScaledVector(right, 0.33).addScaledVector(up, -0.2).clone();
    G.shared.dl.value[0].set(mz.x + fwd.x, mz.y, mz.z + fwd.z, 6); flashV = w.id === 'pump' ? 0.8 : 0.35;
    for (let i = 0; i < (w.id === 'pump' ? 9 : 2); i++) FX.p(mz.x, mz.y, mz.z, fwd.x * 5 + (R() - 0.5) * 3 + P.vx, fwd.y * 5 + (R() - 0.3) * 2.5, fwd.z * 5 + (R() - 0.5) * 3 + P.vz, 0.22, 0.022, 0.75, 0.96, 1);
    if (w.cone) {
      for (let i = 0; i < 2; i++) FX.powder(mz.x, mz.y, mz.z, fwd.x, fwd.y, fwd.z);
      for (const e of [...E]) { if (e.st === 'dead') continue; const px = e.x - eye.x, py = e.y + e.h * 0.6 - eye.y, pz = e.z - eye.z, d = Math.hypot(px, py, pz); if (d > w.range || (px * fwd.x + py * fwd.y + pz * fwd.z) / d < Math.cos(e.legal ? 0.12 : w.cone) || W.ray(eye.x, eye.y, eye.z, px / d, py / d, pz / d, d).i >= 0) continue; hurt(e, w.dmg, px / d, 0, pz / d, w.knock, e.x - px / d * 0.3, e.y + e.h * 0.65, e.z - pz / d * 0.3, false); if (R() < 0.3) play('splat'); }
      for (const r of rings) if (r.m.position.distanceTo(eye) < w.range) r.dead = true; return;
    }
    let ax = fwd.x, ay = fwd.y, az = fwd.z; const direct = trace(eye.x, eye.y, eye.z, ax, ay, az, w.range); if (!direct) { const a = assist(w); if (a) [ax, ay, az] = a; }
    let slap = false, crit = false, splat = false; const got = new Map();
    for (let i = 0; i < w.n; i++) {
      const s = i ? w.spread : w.spread * 0.2, u = R() * 6.283, v = Math.sqrt(R()) * s; let dx = ax + (right.x * Math.cos(u) + up.x * Math.sin(u)) * v, dy = ay + (right.y * Math.cos(u) + up.y * Math.sin(u)) * v, dz = az + (right.z * Math.cos(u) + up.z * Math.sin(u)) * v; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const wall = W.ray(eye.x, eye.y, eye.z, dx, dy, dz, w.range), wt = wall.t, wi = wall.i, nx = wall.nx, ny = wall.ny, nz = wall.nz, h = trace(eye.x, eye.y, eye.z, dx, dy, dz, wt), t = h ? h.t : wt, x = eye.x + dx * t, y = eye.y + dy * t, z = eye.z + dz * t;
      FX.tracer(mz, tmp.set(x, y, z), w.thick);
      for (const r of rings) { const q = r.m.position, rx = q.x - eye.x, ry = q.y - eye.y, rz = q.z - eye.z, b = rx * dx + ry * dy + rz * dz; if (b > 0 && b < t && rx * rx + ry * ry + rz * rz - b * b < 0.3) r.dead = true; }
      if (h) { const g = got.get(h.e) || { n: 0, head: 0, x, y, z }; g.n++; if (h.head) g.head++; got.set(h.e, g); slap = true; crit = crit || h.head; }
      else if (wi >= 0) { FX.splash(x, y, z, nx, ny, nz, w.n > 1 ? 5 : 7, w.n > 1 ? 1 : 0.8); if (!W.solid[wi].glass && !W.solid[wi].hidden) FX.wet(x, y, z, nx, ny, nz, w.n > 1 ? 0.26 + R() * 0.24 : 0.28); splat = true; }
    }
    for (const [e, g] of got) if (!(e.legal && w.n > 1 && g.n < 4)) hurt(e, w.dmg * g.n, ax, ay, az, w.knock * (w.n > 1 ? 0.35 + 0.65 * g.n / w.n : 1), g.x, g.y, g.z, g.head * 2 > g.n);
    if (crit) play('crit'); else if (slap) play('slap'); if (splat && !slap) play('splat');
  }
  let flashV = 0, hitKind = '';
  G.setWeapon = i => { if (!S.owned[i] || i === S.w || swapT < 0.2) return; nextW = i; swapT = 0; play('swap'); toast(WEAPONS[i].name, 'info', 0.9); };
  G.nextWeapon = (d = 1) => { if (S.owned.filter(Boolean).length < 2) return toast('다른 무기는 지도의 노란 점에 있습니다', 'info', 2); let i = S.w; do i = (i + d + 3) % 3; while (!S.owned[i]); G.setWeapon(i); };
  const buzz = p => { try { navigator.vibrate && I.touch && navigator.vibrate(p); } catch (e) { /* 진동 없는 기기 */ } };

  // ---------- 아이템 ----------
  function item(kind, at) { const a = new G.Actor(kind === 'plant' ? 'plant' : kind); a.mesh.position.set(...at); if (kind !== 'plant') a.mesh.scale.setScalar(1.35); scene.add(a.mesh); items.push({ kind, a, at }); }
  function stepItems(dt) {
    for (const it of items) {
      it.a.step(dt); it.a.mesh.rotation.y += dt * 2; it.a.mesh.position.y = it.at[1] + (it.kind === 'plant' ? 0 : 0.75 + Math.sin(S.time * 3) * 0.08); G.lightAt(it.at[0], it.at[2], lit); it.a.u.lit.value.set(lit[0] + 0.35, lit[1] + 0.35, lit[2] + 0.35);
      if (Math.hypot(P.x - it.at[0], P.z - it.at[2]) < 1.1 && Math.abs(P.y - it.at[1]) < 1.4) {
        if (it.kind === 'plant') { if (S.air > 96) continue; S.air = Math.min(100, S.air + 22); toast('공기정화 화분  공기 +22', 'good', 1.4); } else { const i = it.kind === 'rotary' ? 1 : 2; S.owned[i] = true; nextW = i; swapT = 0; toast(WEAPONS[i].name + ' 획득!', 'good', 2); }
        play('pick'); it.a.free(); it.gone = true;
      }
    } items = items.filter(i => !i.gone);
  }

  // ---------- 화면 글자 ----------
  let toastT = 0, hintLock = 0; const shown = {};
  function toast(t, c = 'info', d = 1.6) { const e = $('toast'); e.textContent = t; e.className = 'on ' + c; toastT = d; hintLock = d; }
  const hint = t => { if (hintLock <= 0) { const e = $('toast'); if (e.textContent !== t) e.textContent = t; e.className = 'on info'; toastT = 0.3; } };
  const show = (id, p, v) => { if (shown[id + p] === v) return; shown[id + p] = v; p === 'text' ? $(id).textContent = v : p === 'cls' ? $(id).className = v : $(id).style.setProperty(p, v); };
  const pops = []; for (let i = 0; i < 8; i++) { const s = document.createElement('span'); s.className = 'pop'; $('pops').append(s); pops.push({ s, t: 9 }); } let popI = 0;
  function pop(v, text, hot) { const o = pops[popI = (popI + 1) % 8]; o.v = v.clone(); o.t = 0; o.s.textContent = text; o.s.classList.toggle('hot', !!hot); }
  function faceDo(c) { const f = $('face'); f.classList.remove('nod', 'ouch'); void f.offsetWidth; f.classList.add(c); }
  const mc = $('map'), mx = mc.getContext('2d'), mapBg = document.createElement('canvas');
  function mapInit() { mapBg.width = 156; mapBg.height = 120; const g = mapBg.getContext('2d'); g.fillStyle = '#2b303b'; g.fillRect(0, 0, 156, 120); g.fillStyle = '#383a42'; g.fillRect(6, 84, 144, 30); for (const b of G.BRUSHES) if (!b.ghost && b.min[1] < 2 && b.max[1] > 2.2 && b.max[0] - b.min[0] > 0.9) { g.fillStyle = b.max[1] < 3 ? '#565c6b' : '#8b93a6'; g.fillRect(b.min[0] * 3, b.min[2] * 3, (b.max[0] - b.min[0]) * 3, (b.max[2] - b.min[2]) * 3); } g.fillStyle = '#4fae6c'; g.fillRect(66, 36, 24, 15); }
  function drawMap() {
    mx.drawImage(mapBg, 0, 0); const dot = (x, z, r, c) => { mx.fillStyle = c; mx.fillRect(x * 3 - r, z * 3 - r, r * 2, r * 2); };
    const low = S.water < LOW && (S.time * 4 & 1); for (const h of G.HYDRANTS) dot(h[0], h[2], low ? 4 : 2.6, '#35d6ff'); for (const i of items) dot(i.at[0], i.at[2], 2, i.kind === 'plant' ? '#7be07a' : '#ffe14f'); for (const e of E) if (!e.legal && e.st !== 'dead') dot(e.x, e.z, e.type === 'boss' ? 4 : 2, '#ff7a2f');
    mx.save(); mx.translate(P.x * 3, P.z * 3); mx.rotate(-P.yaw); mx.fillStyle = 'rgba(255,255,255,.18)'; mx.beginPath(); mx.moveTo(0, 0); mx.lineTo(-22, -28); mx.lineTo(22, -28); mx.fill(); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -5); mx.lineTo(3.5, 4); mx.lineTo(-3.5, 4); mx.fill(); mx.restore();
  }
  // 세계 좌표를 화면 %로. 화면 밖이면 가장자리 화살표용 방향을 준다
  function proj(x, y, z) { tmp.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const bz = tmp.z, bx = tmp.x; tmp.applyMatrix4(cam.projectionMatrix); return { x: (tmp.x + 1) * 50, y: (1 - tmp.y) * 50, on: bz < -0.1 && Math.abs(tmp.x) < 0.98 && Math.abs(tmp.y) < 1, right: bx > 0, d: Math.hypot(x - eye.x, z - eye.z) }; }
  const marks = [];
  function hudInit() { for (let i = 0; i < G.HYDRANTS.length; i++) { const d = document.createElement('div'); d.className = 'mark'; d.innerHTML = '<i></i><b></b>'; $('marks').append(d); marks.push(d); } mapInit(); }
  let noSee = 0;
  function hud(dt) {
    let near = null; const ps = G.HYDRANTS.map(h => { const p = proj(h[0], h[1] + 1.75, h[2]); if (!near || p.d < near.d) near = p; return p; }), low = S.water < LOW;
    ps.forEach((p, i) => { const m = marks[i], on = p.on && p.d > 2.2 && G.playing; m.style.opacity = on ? (p === near ? 1 : low ? 0.75 : 0.45) : 0; if (on) { m.style.left = p.x + '%'; m.style.top = Math.max(9, p.y) + '%'; m.style.setProperty('--s', clamp(12 / p.d, 0.6, 1.25)); m.lastChild.textContent = p === near ? Math.round(p.d) + 'm' : ''; m.classList.toggle('low', low && p === near); } });
    show('arrowW', 'cls', 'arrow water ' + (G.playing && low && !near.on ? near.right ? 'r' : 'l' : 'hidden'));
    let seen = false, ne = null; for (const e of E) if (!e.legal && e.st !== 'dead') { const p = proj(e.x, e.y + 1, e.z); if (p.on && p.d < 26) seen = true; if (!ne || p.d < ne.d) ne = p; } noSee = seen ? 0 : noSee + dt;
    show('arrowT', 'cls', 'arrow target ' + (G.playing && ne && !ne.on && (noSee > 2.5) ? ne.right ? 'r' : 'l' : 'hidden'));
    for (const o of pops) { o.t += dt; if (o.t < 1) { const p = proj(o.v.x, o.v.y + o.t * 0.9, o.v.z); o.s.style.opacity = p.on ? 1 - o.t * o.t : 0; o.s.style.left = p.x + '%'; o.s.style.top = p.y + '%'; } else if (o.s.style.opacity !== '0') o.s.style.opacity = 0; }
    show('left', 'text', S.stage + 1 + '단계 ' + G.STAGES[S.stage].name + ' · 남은 비둘기 ' + illegal()); show('score', 'text', S.score.toLocaleString() + '점'); show('air', 'text', Math.ceil(S.air) + ''); show('water', 'text', Math.ceil(S.water) + '');
    show('airF', 'width', Math.round(S.air) + '%'); show('waterF', 'width', Math.round(S.water) + '%'); show('airM', 'cls', 'meter' + (S.air < 25 ? ' danger' : S.air < 50 ? ' warn' : '')); show('waterM', 'cls', 'meter' + (low ? ' danger' : '')); show('comp', 'text', '민원 ' + S.complaints + '/' + MAXC); for (let i = 0; i < 3; i++) show('w' + i, 'cls', (S.owned[i] ? 'own' : '') + (i === S.w ? ' cur' : ''));
    if (boss) show('bossF', 'width', Math.max(0, boss.hp / boss.T.hp * 100).toFixed(1) + '%');
    hitT -= dt; show('hit', 'cls', hitT > 0 ? 'on ' + hitKind : ''); show('haze', 'opacity', (haze + (S.air < 30 ? (30 - S.air) / 60 : 0)).toFixed(2)); hintLock -= dt; toastT -= dt; if (toastT <= 0) $('toast').className = '';
    if (!(G.tick % 3)) drawMap();
  }

  // ---------- 매 프레임 ----------
  let stepD = 0, wasG = true, aimW = 'none', smooth = 0;
  function update(dt, raw) {
    S.time += dt; S.total += raw; I.poll(raw); P.yaw += I.dyaw; P.pitch = clamp(P.pitch + I.dpitch, -1.35, 1.35); if (I.level) { I.level = false; smooth = 1; } if (smooth > 0) { P.pitch *= 1 - Math.min(1, raw * 16); smooth -= raw * 5; if (I.dpitch) smooth = 0; } I.dyaw = I.dpitch = 0;
    // 이동: 바닥에서는 빨리 붙고 빨리 멈추고, 공중에서는 살짝만 조절
    const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), n = Math.max(1, Math.hypot(I.f, I.s)), tx = (-sn * I.f + cs * I.s) / n * SPEED, tz = (-cs * I.f - sn * I.s) / n * SPEED, moving = Math.hypot(tx, tz) > 0.3, k = P.ground ? (moving ? 13 : 11) : 2.4;
    P.vx += (tx - P.vx) * (1 - Math.exp(-k * dt)); P.vz += (tz - P.vz) * (1 - Math.exp(-k * dt)); P.vy -= GRAV * dt; if (I.jump) { I.jump = false; if (P.ground) { P.vy = JUMP; P.ground = false; play('jump'); } }
    const vy0 = P.vy; W.move(P, dt); if (P.ground && !wasG && vy0 < -4) { rec.sy = -0.05; play('land'); } wasG = P.ground; eyeY = Math.abs(P.y - eyeY) > 1.5 ? P.y : lerp(eyeY, P.y, 1 - Math.exp(-18 * dt));
    const sp = Math.hypot(P.vx, P.vz); if (P.ground) { bob += sp * dt * 1.55; stepD += sp * dt; if (stepD > 2.5) { stepD = 0; play('step'); } }
    // 물 채우기
    let filling = false; for (const h of G.HYDRANTS) if (Math.hypot(h[0] - P.x, h[2] - P.z) < REACH && Math.abs(h[1] - P.y) < 1.2) filling = true;
    if (filling && S.water < 100) { S.water = Math.min(100, S.water + FILL * dt); fillT -= dt; hint('물 채우는 중'); if (fillT < 0) { fillT = 0.1; play('fill'); FX.splash(P.x - sn * 0.6, P.y + 0.4, P.z - cs * 0.6, 0, 1, 0, 3, 0.5); } if (S.water >= 100) { play('full'); toast('물 가득!', 'info', 0.9); } }
    view(dt); // 총알이 나갈 방향을 먼저 정한다
    const w = WEAPONS[S.w]; cd -= dt; emptyT -= dt; lastFire += dt; const p0 = pumpT; pumpT += dt; if (S.w === 0 && p0 < 0.26 && pumpT >= 0.26) { play('rack'); rec.vz -= 1.3; rec.vr -= 1.8; }
    if (swapT < 0.3) { const q = swapT; swapT += dt; if (q < 0.14 && swapT >= 0.14) S.w = nextW; }
    else if (I.fire && cd <= 0) { if (S.water >= w.cost * 0.9) fire(w); else if (emptyT <= 0) { emptyT = 0.35; play('empty'); buzz([15, 30, 15]); } }
    if (S.water < w.cost && !filling) hint('물이 없다! 파란 물방울 표시로'); spin = lerp(spin, I.fire && w.spin && S.water > 1 ? 26 : 0, 1 - Math.exp(-7 * dt));
    // 조준점 색과 감속
    lookT -= raw; if (lookT <= 0) { lookT = 0.06; const h = trace(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z, W.ray(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z, w.range).t), a = h ? null : assist(w); aimW = h ? (h.e.legal ? 'no' : 'yes') : a ? 'yes' : 'none'; I.slow = aimW === 'yes' ? 0.62 : 1; show('cross', 'cls', aimW); }
    for (const e of E) think(e, dt); E = E.filter(e => !e.gone);
    for (const b of birds) { b.t += dt; b.d += (R() - 0.5) * dt * 2; b.x += Math.sin(b.d) * 5 * dt; b.z += Math.cos(b.d) * 5 * dt; b.y += (2.5 + b.t * 3) * dt; b.a.step(dt); b.a.mesh.position.set(b.x, b.y, b.z); b.a.mesh.rotation.y = b.d; if (b.t > 3.4) { b.a.free(); b.gone = true; } } birds = birds.filter(b => !b.gone);
    // 연기 고리
    for (const r of rings) {
      r.t += dt; const p = r.m.position; p.x += r.dx * dt; p.y += r.dy * dt; p.z += r.dz * dt; r.m.scale.setScalar(r.big * (0.7 + r.t * 0.35)); r.m.lookAt(p.x + r.dx, p.y + r.dy, p.z + r.dz); if (R() < 0.3) FX.smoke(p.x, p.y, p.z, 0.6, 0.25);
      if (Math.hypot(p.x - P.x, p.z - P.z) < 0.55 * r.big && p.y > P.y - 0.2 && p.y < P.y + 2) { r.dead = true; if (coughT <= 0) S.air = Math.max(0, S.air - (r.big > 1 ? 9 : 6)); haze = 0.75; shake = Math.max(shake, 0.6); if (coughT <= 0) { play('cough'); coughT = 0.6; } faceDo('ouch'); buzz(45); }
      else if (r.t > 5 || W.overlap(p.x, p.y, p.z, 0.05, 0.05) >= 0) r.dead = true;
      if (r.dead) { for (let i = 0; i < 6; i++) FX.smoke(p.x, p.y, p.z, 1.2, 0.4); r.m.removeFromParent(); }
    } rings = rings.filter(r => !r.dead); coughT -= dt; haze = Math.max(0, haze - dt * 0.9);
    stepItems(dt); S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
    S.air = Math.max(0, S.air - illegal() * DRAIN * (1 + S.stage * 0.08) * dt); if (S.air <= 0) return finish('air');
    if (waveT > 0) { waveT -= dt; if (waveT <= 0 && illegal() === 0) nextWave(); }
    // 처음 하는 사람에게 한 번씩 알려 준다
    if (S.stage === 0 && S.killed === 0) { if (S.time > 1.4 && S.time < 5) hint('담배 문 비둘기를 쏘세요. 흡연부스 안은 안 됩니다'); else if (S.time > 5 && S.time < 10) hint(I.touch ? '오른쪽을 밀면 위아래로도 조준됩니다' : '마우스로 조준하고 눌러서 쏘세요'); }
  }
  function view(dt) {
    const sp = P.ground ? Math.min(1, Math.hypot(P.vx, P.vz) / SPEED) : 0; const sh = shake * shake * 0.05; shake = Math.max(0, shake - dt * 3.2);
    for (const [a, v, k, c] of [['z', 'vz', 210, 19], ['r', 'vr', 190, 17], ['p', 'vp', 170, 21]]) { const s = Math.min(dt, 0.033); rec[v] += (-rec[a] * k - rec[v] * c) * s; rec[a] += rec[v] * s; } rec.roll *= Math.exp(-9 * dt); rec.sy *= Math.exp(-9 * dt);
    cam.rotation.set(P.pitch + rec.p + (R() - 0.5) * sh, P.yaw + (R() - 0.5) * sh, rec.roll + (R() - 0.5) * sh - I.s * 0.012 * sp); cam.position.set(P.x, eyeY + EYE + Math.sin(bob * 2) * 0.028 * sp + rec.sy, P.z); cam.fov = baseFov + clamp(rec.z * 9, -2, 4); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    eye.copy(cam.position); fwd.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); up.crossVectors(right, fwd);
    const w = WEAPONS[S.w], g = guns[S.w], q = swapT < 0.3 ? 1 - Math.abs(swapT - 0.15) / 0.15 : 0, calm = lastFire < 0.4 ? 0.3 : 1; guns.forEach((o, i) => { o.mesh.visible = i === S.w && mode !== 'title'; });
    g.mesh.position.set(w.pos[0] * Math.min(1, 0.3 + vc.aspect * 0.42) + Math.sin(bob) * 0.013 * sp * calm, w.pos[1] + Math.abs(Math.cos(bob)) * -0.013 * sp * calm - q * 0.35 + rec.sy * 0.6, w.pos[2] + rec.z * 0.62); g.mesh.rotation.set(rec.r * 0.5 - q * 0.8, 0.045 + rec.roll, rec.roll * 2 + Math.sin(bob) * 0.012 * sp);
    if (w.spin) g.mesh.rotation.z += Math.sin(S.time * spin * 2.4) * 0.012 * Math.min(1, spin / 12);
    G.lightAt(P.x, P.z, lit); g.u.lit.value.set(lit[0] * 0.9 + 0.22, lit[1] * 0.9 + 0.22, lit[2] * 0.9 + 0.22); g.u.flash.value.set(0.6, 0.95, 1, flashV * 0.22); flashV = Math.max(0, flashV - dt * 7); G.shared.dc.value[0].set(0.35 * flashV, 0.9 * flashV, 1.2 * flashV);
  }
  let last = 0, fpsT = 0, fpsN = 0; G.tick = 0; G.fps = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; G.tick++; fpsT += raw; fpsN++; if (fpsT > 1) { G.fps = Math.round(fpsN / fpsT); fpsT = fpsN = 0; }
    if (mode === 'load') return; if (badShader) { badShader = false; W.fallback(); } let dt = raw; if (slowT > 0) { slowT -= raw; dt *= 0.12; }
    G.shared.time.value += dt;
    if (mode === 'play') update(dt, raw); else if (mode === 'title' || mode === 'over') { S.time += dt; const t = now / 1000 * 0.07; cam.fov = baseFov; cam.position.set(26 + Math.sin(t) * 13, 6.2, 22 + Math.cos(t) * 10); cam.lookAt(26, 1.6, 17); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); eye.copy(cam.position); for (const e of E) { if (e.st === 'dead') continue; e.puff -= dt; if (e.puff < 0) { e.puff = 0.35; e.a.mouth(tmp); FX.smoke(tmp.x, tmp.y, tmp.z, 0.8); } draw(e, dt); } }
    if (mode !== 'pause') { FX.step(dt); drawCigs(); hud(raw); }
    skyM.position.copy(cam.position); rd.clear(); rd.render(scene, cam); if (mode === 'play' || mode === 'pause') { rd.clearDepth(); rd.render(vs, vc); }
  }

  // ---------- 단계 ----------
  function clearAll() { for (const e of E) e.a.free(); for (const b of birds) b.a.free(); for (const r of rings) r.m.removeFromParent(); for (const i of items) i.a.free(); E = []; birds = []; rings = []; items = []; boss = null; $('boss').classList.add('hidden'); }
  function wave() {
    const L = G.STAGES[S.stage].waves[S.wave]; for (const [z, t] of L) { const e = spawn(z, t, S.wave > 0); if (t === 'boss') { boss = e; e.alert = true; $('boss').classList.remove('hidden'); } if (S.wave > 0) e.alert = R() < 0.6; }
    if (S.wave > 0) { play('wave'); toast(boss ? '보스 등장! 골초 부장' : '비둘기 떼가 또 날아온다!', 'bad', 2.2); }
  }
  function nextWave() { S.wave++; if (S.wave >= G.STAGES[S.stage].waves.length) return finish('clear'); S.air = Math.min(100, S.air + 12); wave(); }
  async function loadStage(i) {
    mode = 'load'; S.stage = i; S.wave = 0; const st = G.STAGES[i]; $('load').classList.remove('hidden'); $('loadT').textContent = st.name + ' 준비 중'; clearAll();
    await W.bake(st, p => { $('loadF').style.width = p * 100 + '%'; }); G.shared.fogC.value.set(st.fog); G.skyTop.material.color.set(G.SKY[st.sky][0]); G.shared.fogD.value = st.dens; if (skyM.material.map) skyM.material.map.dispose(); const t = new THREE.CanvasTexture(G.skyCanvas(st.sky)); t.magFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; t.colorSpace = THREE.NoColorSpace; skyM.material.map = t; skyM.material.needsUpdate = true;
    spawnLegal(); wave(); if (!S.owned[1]) item('rotary', G.SPOTS.rotary); if (i > 0 && !S.owned[2]) item('ext', G.SPOTS.ext); for (const p of G.SPOTS.plant) item('plant', p);
    for (const p of props) { G.lightAt(p.at[0], p.at[1], lit); p.a.u.lit.value.set(lit[0] + 0.1, lit[1] + 0.1, lit[2] + 0.1); }
    Object.assign(P, { x: G.START.x, y: G.START.y, z: G.START.z, yaw: G.START.yaw, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true }); eyeY = P.y; waveT = 0; S.water = 100; S.complaints = 0; S.combo = 0; S.time = 0; haze = shake = 0; $('load').classList.add('hidden');
  }
  let ready = false, act = null, lockUntil = 0;
  function overlay(title, desc, go, fn, keys) { $('title').textContent = title; $('desc').innerHTML = desc; $('go').textContent = go; $('keys').classList.toggle('hidden', !keys); $('overlay').classList.remove('hidden'); act = fn; lockUntil = performance.now() + 700; document.body.classList.remove('play'); }
  G.go = () => { if (!ready || !act || performance.now() < lockUntil) return; const f = act; act = null; A.start(); I.lock(); f(); };
  function run() { $('overlay').classList.add('hidden'); document.body.classList.add('play'); I.reset(); I.dyaw = I.dpitch = 0; mode = 'play'; G.playing = true; A.pause(false); }
  function stop(m) { G.playing = false; I.reset(); mode = m; if (document.exitPointerLock) document.exitPointerLock(); }
  G.pause = () => { if (!G.playing) return; stop('pause'); A.pause(true); overlay('잠깐 멈춤', '숨 고르고 돌아오세요.', '계속하기', run, true); };
  const fresh = () => Object.assign(S, { air: 100, water: 100, score: 0, killed: 0, owned: [true, false, false], w: 0, shots: 0, hits: 0, total: 0 });
  const stats = () => '점수 <b>' + S.score.toLocaleString() + '</b> · 끈 담배 ' + S.killed + '개 · 명중 ' + S.hits + '번 · ' + Math.floor(S.total / 60) + '분 ' + Math.floor(S.total % 60) + '초';
  function finish(why) {
    stop('over'); if (why === 'clear') {
      const bonus = Math.round(S.air) * 10 * (S.stage + 1); S.score += bonus; play('win'); if (S.stage < 2) { const n = S.stage + 1; stageScore[n] = S.score; overlay(G.STAGES[S.stage].name + ' 정화 완료', stats() + '<br>공기 보너스 +' + bonus + '<br>' + (n === 1 ? '퇴근길에는 덩치 큰 과장이 나옵니다. 카페 데크에서 새 무기 소화기를 챙기세요.' : '밤에는 골초 부장이 회식을 이끌고 나옵니다.'), '다음: ' + G.STAGES[n].name, async () => { S.air = Math.min(100, S.air + 45); away = false; await loadStage(n); ready2(); toast(G.STAGES[n].name, 'info', 2); }); } else overlay('동네가 맑아졌다!', stats() + '<br>공기 보너스 +' + bonus, '처음부터 다시', restart(0));
      try { const b = +localStorage.getItem('gugu3best') || 0; if (S.score > b) localStorage.setItem('gugu3best', S.score); } catch (e) { /* 저장 못 해도 됨 */ }
    } else { play('lose'); const s = S.stage; overlay(why === 'air' ? '공기가 바닥났다' : '민원 폭주로 업무 정지', (why === 'air' ? '연기를 마시거나 비둘기를 오래 두면 공기가 줄어듭니다.' : '흡연부스 안을 세 번 쐈습니다.') + '<br>' + stats(), G.STAGES[s].name + ' 다시 도전', restart(s)); }
  }
  const restart = s => { const keep = [...S.owned], sc = s ? stageScore[s] || 0 : 0; return async () => { fresh(); if (s) { S.owned = keep; S.score = sc; } away = false; await loadStage(s); ready2(); }; };
  const stageScore = {}; let away = false; G.leave = () => { if (G.playing) G.pause(); else { away = true; A.pause(true); } }; G.back = () => { if (mode === 'title' || mode === 'over') A.pause(false); };
  const ready2 = () => { run(); if (away || document.hidden) G.pause(); };

  // ---------- 설정 ----------
  function setup() {
    const L = { q: ['화질 낮음', '화질 보통', '화질 높음'], sens: { 0.7: '감도 느림', 1: '감도 보통', 1.5: '감도 빠름' } };
    const sync = () => { $('oq').textContent = L.q[opt.q]; $('os').textContent = L.sens[opt.sens] || '감도 보통'; $('oi').textContent = '상하 반전 ' + (opt.inv ? '켬' : '끔'); $('oa').textContent = '소리 ' + (opt.snd ? '켬' : '끔'); $('om').textContent = '음악 ' + (opt.mus ? '켬' : '끔'); I.sens = opt.sens; I.invert = opt.inv; A.on = opt.snd; A.music = opt.mus; A.set(); resize(); try { localStorage.setItem('gugu3', JSON.stringify(opt)); } catch (e) { /* 저장 못 해도 됨 */ } };
    const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); sync(); }); on('oq', () => { opt.q = (opt.q + 1) % 3; }); on('os', () => { opt.sens = { 0.7: 1, 1: 1.5, 1.5: 0.7 }[opt.sens] || 1; }); on('oi', () => { opt.inv = !opt.inv; }); on('oa', () => { opt.snd = !opt.snd; }); on('om', () => { opt.mus = !opt.mus; }); sync();
    let ox = 0, oy = 0; $('overlay').addEventListener('touchstart', e => { ox = e.changedTouches[0].clientX; oy = e.changedTouches[0].clientY; }, { passive: true }); $('overlay').addEventListener('click', e => { if (!e.target.closest('#opts')) G.go(); }); $('pause').addEventListener('click', G.pause); $('pause').addEventListener('touchend', e => { e.preventDefault(); G.pause(); });
    $('overlay').addEventListener('touchend', e => { if (e.target.closest('#opts')) return; e.preventDefault(); const t = e.changedTouches[0]; if (Math.hypot(t.clientX - ox, t.clientY - oy) < 14) G.go(); }); addEventListener('resize', resize);
  }
  async function boot() {
    await document.fonts.load('700 38px Galmuri11', '금연구역구구').catch(() => {}); await Promise.all([G.loadTextures(), G.loadModels()]);
    W.build(scene); FX.init(scene); skyM = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 80, 24, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false })); skyM.geometry.translate(0, 27, 0); skyM.renderOrder = -10; const top = new THREE.Mesh(new THREE.CircleGeometry(92, 24).rotateX(Math.PI / 2).translate(0, 66, 0), new THREE.MeshBasicMaterial({ color: 0x5f93c4, side: THREE.DoubleSide, depthWrite: false })); skyM.add(top); G.skyTop = top; scene.add(skyM);
    WEAPONS.forEach(w => { const a = new G.Actor(w.id, { view: true }); a.mesh.scale.setScalar(w.scale); a.mesh.frustumCulled = false; vs.add(a.mesh); guns.push(a); });
    for (const [k, at] of G.PROPS) { const a = new G.Actor(k); a.mesh.position.set(...at); a.mesh.frustumCulled = false; scene.add(a.mesh); a.mesh.updateMatrixWorld(); props.push({ a, at: [at[0] - 1.6, at[2]] }); }
    for (const h of G.HYDRANTS) { const a = new G.Actor('hydrant'); a.mesh.position.set(...h); scene.add(a.mesh); a.mesh.updateMatrixWorld(); props.push({ a, at: [h[0], h[2]] }); }
    foliage(); cigI = new THREE.InstancedMesh(cigG, new THREE.MeshBasicMaterial({ color: 0xf4f1e6 }), 40); tipI = new THREE.InstancedMesh(tipG, new THREE.MeshBasicMaterial({ color: 0xff5a14 }), 40); cigI.frustumCulled = tipI.frustumCulled = false; scene.add(cigI, tipI);
    hudInit(); setup(); await loadStage(0); mode = 'title'; ready = true; lockUntil = 0;
    overlay('구구', '금연구역에서 담배 피우는 비둘기들을 물대포로 쓸어버리세요.<br>공기가 바닥나면 끝. 흡연부스 안은 쏘면 민원!', I.touch ? '눌러서 시작' : '클릭해서 시작', () => { run(); toast('점심시간', 'info', 1.4); }, true); lockUntil = 0;
  }
  // 나뭇잎 덩어리와 카페 파라솔
  function foliage() {
    const add = (g, tex, x, y, z) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: G.TEX[tex] }, lit: { value: new V3(1, 1, 1) }, ...G.shared }, vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vD; void main(){ vU=uv*3.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }', fragmentShader: `uniform sampler2D map; uniform vec3 lit; varying vec2 vU; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); gl_FragColor=vec4(fogged(texture2D(map,vU).rgb*(lit*(.72+.42*n.y)+dyn())),1.); }` })); m.position.set(x, y, z); scene.add(m); props.push({ a: { u: m.material.uniforms }, at: [x, z] }); };
    for (const [x, z] of G.TREES) { const y = z > 28 ? 0 : 0.6; for (const [dx, dy, dz, r] of [[0, 3.3, 0, 1.25], [0.75, 2.8, 0.35, 0.85], [-0.7, 2.9, -0.3, 0.9], [0.1, 4.2, 0.1, 0.8]]) { const g = new THREE.IcosahedronGeometry(r, 1); add(g, 'leaf', x + dx, y + dy, z + dz); } }
    G.TABLES.forEach(([x, z], i) => add(new THREE.ConeGeometry(1.35, 0.55, 8), i % 2 ? 'tarp' : 'red', x, 3.3, z));
  }
  G.dbg = { S, P, loadStage, run, spawn, kill, fire, WEAPONS, finish, get mode() { return mode; }, get rings() { return rings; }, get ready() { return ready; }, nextWave, rd, cam };
  requestAnimationFrame(t => { last = t; frame(t); });
  boot().catch(e => { $('loadT').textContent = '불러오지 못했습니다: ' + (e && e.message); console.error(e); });
})();
