// 게임 본체: 플레이어, 무기, 비둘기, 단계, 화면 표시
(() => {
  'use strict';
  const G = window.GUGU, W = G.world, FX = G.fx, H = G.haz, Ar = G.arms, Gd = G.gat, TYPES = G.TYPES, PR = G.PRESS, A = G.audio, I = G.input, $ = id => document.getElementById(id);
  const R = Math.random, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, V3 = THREE.Vector3;
  const play = A.play, playE = (e, ...a) => A.at(e.x, e.z, ...a);
  const EYE = 1.58, SPEED = 7, JUMP = 5.6, GRAV = 16, FILL = 75, REACH = 2.1, LOW = 30, REGEN = 6, MAXC = 3;

  // 무기. 펌프와 연발 소총은 물탱크 하나(S.water)를 나눠 쓰고 소화전에서 채운다. 나머지는 주워서 제 통(S.left)을 다 쓰면 버리는 일회용이다
  const WEAPONS = [
    { id: 'pump', name: '펌프 물대포', cost: 5.5, cd: 0.72, dmg: 8, n: 9, spread: 0.052, range: 26, knock: 7, kick: [0.17, 0.2, 0.034], thick: 0.055, pos: [0.36, -0.235, -0.74], scale: 0.8 },
    { id: 'rifle', name: '연발 소총', cost: 1.05, cd: 0.082, dmg: 11, n: 1, spread: 0.02, range: 34, knock: 1.7, kick: [0.035, 0.03, 0.007], thick: 0.045, pos: [0.19, -0.2, -0.66], tall: [0.1, -0.25, -0.8], side: true, yaw: 0.17, tilt: 0.05, scale: 0.8 },
    // can: 꾹 눌러 뿜는 일회용. weak: 보스에게 들어가는 비율
    { id: 'ext', name: '소화기', can: true, cost: 1.15, cd: 0.07, dmg: 24, n: 1, spread: 0, range: 11, knock: 3.6, kick: [0.045, 0.02, 0.006], pos: [0.36, -0.235, -0.72], scale: 0.86, cone: 0.42, weak: 0.45 },
    ...Ar.LIST,   // 뒤 단계에서 하나씩 나오는 새 물총 셋(js/arms.js). 일회용이고, odd: 쏘는 법이 따로 있다
    Gd.W,   // 보너스 단계부터 주는 소나기 기관총(js/gat.js). 기본 물총처럼 곧게 나가고 물도 소화전에서 채운다
  ], GAT = WEAPONS.indexOf(Gd.W), bare = () => WEAPONS.map((_, i) => !i), single = w => !!(w.can || w.odd), ONE = WEAPONS.map((_, i) => i).filter(i => single(WEAPONS[i]));   // single: 일회용
  // 대걸레: 물 없이 휘두르는 근접 무기. 고리와 꽁초를 되받아치고 돌진을 쳐낸다
  const MOP = { dmg: 85, range: 2.9, cos: 0.35, knock: 11, cd: 0.62, hit: 0.1, reach: 3.6 };

  // ---------- 화면 ----------
  const canvas = $('view'), rd = (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { G.fail('이 브라우저에서 3D 화면을 켤 수 없습니다. 크롬이나 사파리에서 열어 주세요'); throw e; } })();
  const Go = G.goal, Gr = G.gear, Op = G.open, Sw = G.swarm, rng = w => w.range, ammo = w => single(w) ? S.left[WEAPONS.indexOf(w)] : S.water, chief = T => !!T.line; let badShader = false; G.shaderErrors = [];
  rd.debug.onShaderError = (gl, pr, vsh, fsh) => { const src = gl.getShaderSource(fsh) || ''; G.shaderErrors.push([gl.getProgramInfoLog(pr), gl.getShaderInfoLog(vsh), gl.getShaderInfoLog(fsh)].join(' ').trim()); if (G.gfx.on) G.gfx.bad = true; else if (src.includes('lightTex')) badShader = true; console.error(G.shaderErrors.at(-1)); };
  rd.outputColorSpace = THREE.LinearSRGBColorSpace; rd.autoClear = false; THREE.ColorManagement.enabled = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 2, 0.06, 160), vs = new THREE.Scene(), vc = new THREE.PerspectiveCamera(58, 2, 0.01, 5);
  cam.rotation.order = 'YXZ';
  const QUAL = [300, 420, 600]; const opt = { q: 1, sens: 1, inv: false, snd: true, mus: true, free: true };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('gugu3') || '{}')); } catch (e) { /* 저장 못 해도 됨 */ }
  if (opt.fv !== 1) { opt.fv = 1; opt.free = true; }   // 2027-01-02 DY: 위아래 시선을 기본으로. 예전 설정이 남은 폰도 한 번은 켠다. 그 뒤로는 고른 대로 둔다
  function resize() {
    const w = innerWidth, h = innerHeight, px = G.gfx.px(), k = px ? Math.min(devicePixelRatio || 1, px / Math.min(w, h)) : Math.min(1.5, QUAL[opt.q] / Math.min(w, h)); rd.setPixelRatio(1); rd.setSize(Math.round(w * k), Math.round(h * k), false);
    cam.aspect = vc.aspect = w / h; cam.fov = baseFov = w > h ? clamp(2 * Math.atan(Math.tan(0.8) / (w / h)) * 57.3, 50, 74) : 74; vc.updateProjectionMatrix(); FX.uH.value = rd.domElement.height; G.gfx.size(rd.domElement.width, rd.domElement.height);
  }
  G.scene = scene; G.resize = resize; G.canvas = canvas; G.gfx.init(rd, scene, cam);
  let baseFov = 60, skyM;

  // ---------- 상태 ----------
  const P = G.player = { x: 26, y: 0, z: 35, vx: 0, vy: 0, vz: 0, r: 0.34, h: 1.72, ground: true, yaw: 0, pitch: 0 };
  // air는 화면의 얼굴 옆 숫자(목숨): 연기를 맞으면 줄고 얼굴이 창백해진다. 0이면 콜록대다 쓰러진다
  const S = G.S = { air: 100, water: 100, combo: 0, comboT: 0, complaints: 0, killed: 0, stage: 0, wave: 0, time: 0, total: 0, owned: bare(), left: WEAPONS.map(() => 0), w: 0, shots: 0, hits: 0, bomb: 0, spk: 0, spitN: 0, spitC: 0 };   // spk: 들고 있는 스프링클러, left: 일회용 무기마다 통에 남은 양(0~100)
  Object.defineProperty(S, 'ext', { get: () => S.left[2], set: v => { S.left[2] = v; } });   // 소화기
  let stillT = 0, fillOn = false, filled = false, dryT = 0, canT = 0, canW = 0, gmT = '', E = [], pend = [], jobs = [], birds = [], items = [], props = [], guns = [], mopA = null, decor = [];
  G.enemies = () => E; G.playing = false; let mode = 'load', cd = 0, eyeY = EYE, slowT = 0, hitT = 0, shake = 0, haze = 0, bob = 0, swapT = 1, nextW = 0, waveT = 0, lookT = 0, fillT = 0, emptyT = 0, boss = null, lastFire = 9, pumpT = 9, coughT = 0, breathT = 0, mopT = 9, mopHit = true, quiet = 0, noiseT = 0, smearT = 0, candyN = 0;
  const rec = { z: 0, vz: 0, r: 0, vr: 0, p: 0, vp: 0, roll: 0, sx: 0, sy: 0 }, fwd = new V3(), right = new V3(), up = new V3(), eye = new V3(), tmp = new V3(), tmp2 = new V3(), lit = [1, 1, 1];

  // ---------- 비둘기 ----------
  const later = (t, fn) => jobs.push({ t, fn }), vary = (a, b) => 1 + (R() * 2 - 1) * a + (b || 0);
  function spawn(zone, type, drop) {
    const T = G.typeOf(type, S.stage), z = G.ZONES[zone], used = E.map(e => e.home), spots = z.filter(q => !used.some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < 1)), q = (spots.length ? spots : z)[R() * (spots.length || z.length) | 0];
    // 같은 캐릭터라도 키, 덩치, 머리, 배가 조금씩 다르다
    const k = T.boss ? 0 : 1, sh = T.shape, s = T.s * vary(0.07 * k), wd = sh[0] * vary(0.09 * k), hh = sh[1] * vary(0.05 * k), hd = sh[2] * vary(0.09 * k), be = sh[3] + R() * 0.14 * k;
    const y = zone === 'booth' ? 0.62 : W.floorAt(q[0], q[1]), e = { x: q[0], y: y + (drop ? 15 + R() * 5 : 0), z: q[1], vx: 0, vy: 0, vz: 0, r: 0.34 * Math.min(1.7, s * wd), h: 1.8 * s * hh * (1 + (hd - 1) * 0.18), s, T, type, hp: T.hp, home: q, st: drop ? 'drop' : 'smoke', t: R() * 3, dir: R() * 6.3, yaw: R() * 6.3, cool: 1 + R() * 2.4, alert: false, flash: 0, wet: 0, spT: 2 + R() * 9, puff: R(), stun: 0, sog: 0, zc: 0, zp: 0, hid: 0, gh: 0, vn: R() * 2 | 0, regen: 0, phase: 0, side: 0, sd: 1 };
    e.a = new G.Actor(T.model); const c = type === 'n' ? [0.82 + R() * 0.36, 0.82 + R() * 0.3, 0.82 + R() * 0.36] : [vary(0.06), vary(0.06), vary(0.06)]; e.tint = c; e.a.u.tint.value.set(...c); e.a.u.shp.value.set(hd, be); e.a.mesh.scale.set(s * wd, s * hh, s * wd); scene.add(e.a.mesh); e.a.step(R()); E.push(e); return e;
  }
  function spawnLegal() { G.ZONES.booth = G.LEGAL; if (!G.LEGAL.length) return; const B = G.BOOTH, [ox, oz] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[B.open], who = [...(B.who || ['p1', 'p2', 'p3', 'p4'])].sort(() => R() - 0.5); for (let i = 0; i < G.LEGAL.length; i++) { const e = spawn('booth', who[i % 4]); e.legal = true; e.home = G.LEGAL[i]; e.x = e.home[0]; e.z = e.home[1]; e.y = G.BOOTH.y + 0.02; e.yaw = Math.atan2(B.x + ox * 3.4 - e.x, B.z + oz * 3.4 - e.z) + (R() - 0.5) * 0.8; e.calmT = 0; } }
  const illegal = () => E.reduce((n, e) => n + (!e.legal && e.st !== 'dead' ? 1 : 0), 0), dist = e => Math.hypot(e.x - P.x, e.z - P.z);
  const facing = e => { const x = e.x - P.x, z = e.z - P.z, d = Math.hypot(x, z) || 1; return (-Math.sin(P.yaw) * x - Math.cos(P.yaw) * z) / d > 0.74; };
  const busy = () => E.reduce((n, o) => n + (o.st === 'wind' && o.plan !== 'spit' || o.st === 'lunge' || o.st === 'beam' ? 1 : 0), 0);

  // dry: 물이 아닌 것(소화기 가루, 되받아친 연기)은 전기가 통하지 않는다
  function hurt(e, dmg, dx, dy, dz, knock, hx, hy, hz, head, mop, dry) {
    if (e.st === 'dead' || mode !== 'play' || e.st === 'bub' && Ar.pop(e)) return;   // 방울에 갇힌 놈은 무엇에 맞든 먼저 터진다
    if (e.hide) Go.find(e); e.flash = 1; e.ht = S.time; if (!dry) { e.wet = 1; if (!e.legal) for (const o of E) if (o !== e && !o.legal && Math.hypot(o.x - e.x, o.z - e.z) < (den ? 2.6 : 1.7)) o.wet = Math.max(o.wet, 0.75); }
    if (e.legal) {
      if (e.calmT > 0 || X.on) return; e.calmT = 1.6; if (les) { play('bad'); toast('초록 흡연부스 안의 사람은 쏘면 안 됩니다', 'bad', 2.2); return; } S.complaints++; S.combo = 0; e.a.play('hit', true); play('bad'); play('cough'); buzz([60, 40, 60]);
      toast('민원 ' + S.complaints + '/' + MAXC + '  흡연부스 안의 사람은 쏘면 안 됩니다', 'bad', 2.2); if (S.complaints >= MAXC) finish('complaints'); return;
    }
    const T = e.T; let m = (head ? 1.7 : 1); if (e.st === 'daze') m *= 2; else if (e.st === 'zap') m *= 1.2; else if (e.st === 'rest' && e.tired) m *= 1.4;
    if (T.back) { const f = -(Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz); if (f < -0.3) { m *= 1.7; if (!e.told) { e.told = true; pop(tmp.set(e.x, e.y + e.h, e.z), '약점!', true); } } else if (f > 0.3) m *= 0.6; }
    S.hits++; const d = dmg * m; e.hp -= d; if (e.coy) e.hp = Math.max(e.hp, e.coy); e.regen = 0; e.alert = true;
    const k = knock / (e.s * e.s) * (T.stiff || 1); if (e.st !== 'drop' && !e.dummy) { e.vx += dx * k; e.vz += dz * k; if (e.ground) e.vy = Math.max(e.vy, Math.min(3.2, k * 0.28)); }
    hitT = 0.16; hitKind = head ? 'crit' : ''; FX.splash(hx, hy, hz, -dx, 0.3, -dz, head ? 9 : 5, 0.9);
    const elec = T.vape && !e.broke && !dry; if (elec && mop && e.zc <= 0) jolt();
    if (e.hp <= 0) return kill(e, dx, dz, k, head, mop, dry);
    if (elec && e.st !== 'zap' && e.st !== 'drop') { e.sog += d; if (e.zc <= 0 && (mop && !T.mini || e.sog > (T.mini ? e.st === 'wind' || e.st === 'beam' ? 90 : 190 : T.mob ? 45 : 80))) return zap(e, 0); }
    if (e.st === 'zap' || e.run) return;
    if (mop && e.st === 'lunge' || e.st === 'hop' && d > (T.boss ? 30 : 15)) { daze(e, 1.3); pop(tmp.set(e.x, e.y + e.h + 0.2, e.z), mop ? '쳐냈다!' : '격추!', true); play('bonk'); return; }
    if (T.boss || T.mini) { e.press = (e.press || 0) + d; if (!mop && e.press > T.hp * 0.06 && dodge(e)) return; }
    const tough = T.boss || T.mini || e.type === 'x' || T.back; if (tough && (e.st === 'wind' || e.st === 'lunge' || e.st === 'beam')) return;
    e.acc = (e.acc || 0) + d; if (e.st !== 'drop' && e.st !== 'daze' && e.acc > T.hp * (T.boss || T.mini ? 0.09 : 0.2)) { e.acc = 0; if (R() > T.pain && !mop) return; e.st = 'hit'; e.t = 0; e.mv = 0; e.stun = T.boss || T.mini ? 0.18 : 0.3; e.a.play('hit', true); if (R() < 0.6) playE(e, 'pain', 1.2 / e.s); }
  }
  function daze(e, t) { if (e.st === 'bub') return void Ar.pop(e); if (e.hide) Go.find(e); if (e.st === 'zap' && e.own) return; e.st = 'daze'; e.t = 0; e.dz = t; e.mv = 0; e.a.play('hit', true); }
  // ---------- 감전 ----------
  // 젖은 전자담배는 합선된다. 젖어 있는 이웃에게 번개가 옮겨붙는다
  const mid = (e, k = 0.6) => [e.x, e.y + e.h * k, e.z];
  function zap(e, n) {
    const T = e.T, own = T.vape && !n; e.st = 'zap'; e.t = 0; e.mv = 0; e.dz = own ? T.mini ? 1.6 : 1.2 : 0.7; e.zp = e.dz; e.zc = e.dz + (T.mini ? 5 : 1.5); e.sog = 0; e.hid = 0; e.own = own; e.vx = e.vz = 0; e.a.play('hit', true);
    play('zap', n ? 0.6 : 1); if (own) { pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '감전!', true); shake = Math.max(shake, 0.3); tell('zap', '전자담배는 흠뻑 젖으면 감전! 잠깐 멈춘 틈에 쏘세요'); } else { pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '찌릿!', false); }
    chain(e, n);
  }
  // 곁의 젖은 두 마리까지만 잠깐 굳는다. 이 전기로는 꺼지지 않고, 거기서 또 번지지도 않는다
  function chain(e, n) {
    if (n) return; const a = mid(e), near = o => Math.hypot(o.x - e.x, o.z - e.z);
    for (const o of E.filter(o => o !== e && !o.legal && !o.hide && o.st !== 'dead' && o.st !== 'drop' && o.st !== 'bub' && !o.gone && o.zc <= 0 && o.wet >= 0.2 && near(o) < 3 && Math.abs(o.y - e.y) < 1.6).sort((p, q) => near(p) - near(q)).slice(0, 2)) {
      const b = mid(o), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; if (W.ray(...a, (b[0] - a[0]) / l, 0, (b[2] - a[2]) / l, l).i >= 0) continue; o.zc = 0.5;
      later(0.14, () => { if (o.st === 'dead' || o.st === 'bub' || o.gone || mode !== 'play') return; for (let i = 0; i < 3; i++) FX.arc(...a, ...mid(o), 0.22, 0.16); o.hp = Math.max(Math.min(o.hp, 1), o.hp - 12); o.regen = 0; o.alert = true; if (o.T.boss || o.T.mini) { o.zp = 0.4; o.zc = 2.5; play('zap', 0.6); } else zap(o, 1); });
    }
  }
  // 젖은 대걸레로 전자담배를 치면 나도 찌릿
  function jolt() { S.air = Math.max(1, S.air - 5); play('zap', 0.7); shake = Math.max(shake, 0.8); buzz([30, 20, 30, 20, 60]); faceDo('ouch'); show('volt', 'cls', ''); void $('volt').offsetWidth; show('volt', 'cls', 'on'); const m = tmp2.copy(eye).addScaledVector(fwd, 1.2); for (let i = 0; i < 4; i++) FX.arc(m.x + (R() - 0.5), m.y - 0.6, m.z + (R() - 0.5), m.x + (R() - 0.5) * 2, m.y + (R() - 0.5), m.z + (R() - 0.5) * 2, 0.3, 0.14); toast('찌릿! 젖은 대걸레는 전기가 통합니다', 'bad', 1.8); }
  H.on.burn = () => { FX.steam(P.x, P.y + 0.6, P.z); tell('beam', '광선은 무릎 높이! 점프하거나 벽 뒤로 숨으세요'); };
  function stepZap(e, dt) {
    e.zc -= dt; e.zp = Math.max(0, e.zp - dt); e.sog = Math.max(0, e.sog - dt * (e.T.mini ? 30 : 12)); if (e.zp <= 0) return; const r = e.r * 1.3, q = () => { const a = R() * 6.3; return [e.x + Math.sin(a) * r, e.y + R() * e.h, e.z + Math.cos(a) * r]; };
    if (R() < dt * 26) FX.arc(...q(), ...q(), 0.18, 0.08);
  }
  function pops1(e) { const a = mid(e, 0.75); FX.p(...a, 0, 0, 0, 0.08, 0.6 * e.s, 1, 1, 1, 0.95); FX.spark(...a, 16); for (let i = 0; i < 14; i++) FX.vapor(a[0] + (R() - 0.5) * 0.5, a[1] + (R() - 0.5) * 0.5, a[2] + (R() - 0.5) * 0.5, 2.2, 0.5); play('burst'); }

  function kill(e, dx, dz, k, head, mop, dry) {
    const T = e.T;
    e.st = 'dead'; e.t = 0; e.a.play('die', true); const h = Math.hypot(dx, dz) || 1, f = clamp(k, 3.5, 9); e.vx = dx / h * f; e.vz = dz / h * f; e.vy = 3.2 + f * 0.2; e.ground = false; e.yaw = Math.atan2(-dx, -dz); e.dir = e.yaw; if (Sw.on) Sw.fly(e, dx, dz, k, mop); FX.burst(e.x, e.y + e.h * 0.62, e.z, dx / h, dz / h, Sw.on ? 12 : 26);
    e.a.mouth(tmp); FX.spark(tmp.x, tmp.y, tmp.z, 9); if (!Sw.on) FX.steam(tmp.x, tmp.y, tmp.z); FX.feathers(e.x, e.y + e.h * 0.6, e.z, dx, dz, Sw.on ? 4 : 10, Sw.on ? 1 : 10);
    e.hid = e.gh = 0; if (e.T.vape && !e.broke && !dry) { e.zp = 0.7; play('zap', 0.8); chain(e, 0); pops1(e); } if (e === boss && !T.boss) { boss = null; $('boss').classList.add('hidden'); }
    S.killed++; S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = Sw.on ? 2 : den ? 4 : 6; if (den) denKill(e); if (les && les.op) Op.killed(e);
    playE(e, 'douse'); playE(e, 'dead', 1.15 / e.s); hitT = 0.3; hitKind = 'kill'; shake = Math.max(shake, 0.35); slowT = Math.max(slowT, chief(T) ? 1.1 : den ? 0.018 : 0.055); buzz(chief(T) ? [80, 40, 160] : 28); faceDo('nod');
    tmp.y += 0.45 * e.s; if (!Sw.on || head) pop(tmp, head ? '명중!' : mop ? '청소!' : '치익!', head || S.combo > 1); if (S.combo > 2 && !den) toast(S.combo + '마리 연속!', 'good', 1.1); if (chief(T)) { boss = null; pend = []; H.clear(true); $('boss').classList.add('hidden'); X.start(endC, e); }
    if (!den && !les && !X.on && !G.ROAD && !Go.on && illegal() + pend.length === 0) { slowT = Math.max(slowT, 0.5); waveT = 1.6; H.clear(true); }
  }
  // 할 일이 다른 단계(js/goal.js)와 오프닝(js/open.js)이 쓰는 것들
  const goalC = { P, S, train: { hold: () => { train.t = 1e9; }, call: () => { train.t = -1; train.stop = true; }, stopped: () => train.on === 3, go: () => { train.on = 4; train.v = 0; play('chime'); }, away: () => !train.on }, all: () => E, count: () => illegal(), pend: () => pend.length, spawn: (...a) => spawn(...a), later: (z, k, t) => pend.push({ z, k, t }), free: e => { e.a.free(); e.gone = true; E = E.filter(o => o !== e); }, card: (...a) => card(...a), toast: (...a) => toast(...a), pop: (e, t) => pop(tmp.set(e.x, e.y + e.h + 0.4, e.z), t, true), play, playE, shake: v => { shake = Math.max(shake, v); }, cough: () => { haze = Math.max(haze, 0.7); play('cough'); faceDo('ouch'); buzz(60); }, wave: n => { S.wave = n; }, boss: () => { nextWave(); if (train && G.TRAIN) train.t = 12; } };
  const openC = { P, S, out: () => !land, play, playE, teach: () => !!(les && les.teach), say: (t, d) => { say(t, true); sayN = d; }, cough: () => { haze = 1; shake = Math.max(shake, 0.8); play('cough'); buzz([80, 40, 80]); }, haze: v => { haze = Math.max(haze, v); }, shake: v => { shake = Math.max(shake, v); }, slow: v => { slowT = Math.max(slowT, v); }, buzz: p => buzz(p), bird: (x, y, z, d) => bird(x, y, z, d), foe: (x, z, up) => dummy(x, z, 'still', 1, up), flee: (e, s) => flee(e, s), near: e => Math.abs(turn(...e.run ? e.run.at(-1) : [e.x, e.z])) < SIDE() * 0.4, arm: () => { les.bare = false; S.w = nextW = 0; swapT = 0.16; play('rack'); play('pick'); buzz(30); }, done: skip => stageGo(skip),
    gun: (x, z) => { const a = new G.Actor('pump'), y = W.floorAt(x, z); a.mesh.position.set(x, y + 0.6, z); a.mesh.scale.setScalar(1.7); a.mesh.rotation.z = 0.25; a.jug = G.tank.onGun(a, 'pump', false); scene.add(a.mesh); gateMake(); gate.visible = true; gate.children[1].visible = false; gate.position.set(x, y, z); a.u.lit.value.set(1.25, 1.25, 1.25); a.jug.light([1.1, 1.1, 1.1]); let t = 0; return { step: dt => { t += dt; a.step(dt); a.jug.set(1, 0, 0, 0, 0, dt); a.mesh.rotation.y += dt * 2; a.mesh.position.y = y + 0.7 + Math.sin(t * 3) * 0.08; gate.scale.setScalar(1 + Math.sin(t * 5) * 0.06); }, free: () => { if (a.off) return; a.off = true; a.free(); gate.visible = false; } }; } };
  // 새 물총(js/arms.js)이 쓰는 것들
  const armsC = { P, S, W: WEAPONS, guns, scene, vs, vc, cam, eye, fwd, all: () => E, alive: () => mode === 'play', ready: () => swapT >= 0.14, play, at: A.at, hurt: (...a) => hurt(...a), daze: (...a) => daze(...a), later, pop: (...a) => pop(...a), toast: (...a) => toast(...a), buzz: p => buzz(p), shake: v => { shake = Math.max(shake, v); }, recoil: (z, r, p) => { rec.vz += z * 26; rec.vr += r * 26; rec.vp += p * 26; }, rollShoot: (...a) => rollShoot(...a), rollNear: (...a) => rollNear(...a),
    // 옆으로 멘 총의 포구가 실제로 있는 자리. 총만 그리는 카메라와 화각이 달라 화면에서 겹치는 곳으로 맞춘다
    muzzle: g => { const k = Math.tan(baseFov * Math.PI / 360) / Math.tan(vc.fov * Math.PI / 360); g.mesh.updateMatrixWorld(); tmp.copy(g.tip).applyMatrix4(g.mesh.matrixWorld); return new V3().copy(eye).addScaledVector(fwd, -tmp.z).addScaledVector(right, tmp.x * k).addScaledVector(up, tmp.y * k); } };
  // 끝나는 장면(js/end.js)이 쓰는 것들
  const X = G.end, endC = { P, get decor() { return decor; }, get last() { return G.ORDER.at(-1) === S.stage; }, foes: () => E.filter(e => !e.legal && e.st !== 'dead'), douse: (e, at) => kill(e, e.x - at[0], e.z - at[2], 4, false, false, true), sky: k => setSky(k), bird: (x, y, z, d) => { if (birds.length < 18) bird(x, y, z, d); }, done: () => endC.last && !G.STAGES[S.stage].fin ? homecoming() : finish('clear'), hold: () => { if (!Rd.far()) return false; hint('지하철역으로 내려가자'); return true; } };
  // 나아가는 단계(js/road.js)가 쓰는 것들
  const Rd = G.road, roadC = { P, S, late: () => finish('late'), shed: z => { for (const e of E) if (!e.legal && !e.T.boss && e.st !== 'dead' && e.z > z) { FX.feathers(e.x, e.y + 1, e.z, 0, 0, 6); e.a.free(); e.gone = true; } E = E.filter(e => !e.gone); }, left: () => illegal() + pend.length, toast: (...a) => toast(...a), hint: t => hint(t), breath: v => H.on.breath(v), next: name => { for (const h of hyd) if (!Rd.inside(h.at[2])) h.on = h.run = false; hydT = []; hydLast = null; hydRise(); hydRise(); nextWave(); toast(name, 'info', 2); } };
  // 구구 소굴의 떼(js/swarm.js)가 쓰는 것들
  const swarmC = { P, S, foes: () => E.filter(e => !e.legal && e.st !== 'dead' && !e.gone), mob: (k, x, z) => mobAt(k, x, z), hurt: (...a) => hurt(...a), toast: (...a) => toast(...a), pop: (x, y, z, s) => pop(tmp.set(x, y, z), s, true), cheer: s => pop(tmp.copy(eye).addScaledVector(fwd, 2.2), s, true), shake: v => { shake = Math.max(shake, v); }, buzz: p => buzz(p), nudge: b => nudge(b),
    ext: () => items.find(i => i.kind === 'ext' && !i.gone), bomb: () => bomb, drop: (k, x, z) => { const y = W.floorAt(x, z); if (k === 'bomb') { bombOff(); bombRise([x, z]); } else { for (const i of items) if (i.kind === 'ext') { i.a.free(); i.gone = true; } items = items.filter(i => !i.gone); const at = [x, y, z]; item('ext', at); beacon(items[items.length - 1].a, at); } FX.splash(x, y + 0.6, z, 0, 1, 0, 14, 1.2); play('drop'); } };
  const Sn = G.snipe, snC = { P, S, cam, eye, fwd, right, up, view: dt => view(dt), birds: dt => stepBirds(dt), recoil: armsC.recoil, shot: () => { flashV = 1; lastFire = 0; }, buzz: p => buzz(p), mark: k => { hitT = k ? 0.3 : 0.14; hitKind = k; }, pop: (...a) => { for (const o of pops) o.t = 1; pop(...a); }, bird: (...a) => bird(...a), hint: t => hint(t), show: (...a) => show(...a), bad: () => play('bad'), toast: (...a) => toast(...a), done: () => finish('clear'), lose: () => finish('folk') };   // 뒷골목 저격(snipe.js)이 쓰는 것
  function bird(x, y, z, d) { const b = { a: new G.Actor('bird'), x, y, z, d, t: 0 }; b.a.mesh.scale.setScalar(1.3); scene.add(b.a.mesh); birds.push(b); return b; }
  function poof(e) {
    FX.feathers(e.x, e.y + 0.7 * e.s, e.z, 0, 0, (Sw.on ? 9 : 24) * e.s | 0, Sw.on ? 3 : 10); playE(e, 'wings'); const n = chief(e.T) ? 8 : den ? birds.length < 6 ? 1 : 0 : e.s > 1.15 ? 2 : 1;
    for (let i = 0; i < n; i++) bird(e.x, e.y + 0.6, e.z, R() * 6.3);
    e.a.free(); e.gone = true;
  }

  // ---------- 내가 맞을 때 ----------
  H.on.hit = (dmg, x, z, hard) => {
    if (X.on) return;
    if (hard || coughT <= 0) { S.air = Math.max(0, S.air - dmg * PR.hurt[S.stage]); coughT = 0.6; play('ouch'); play('cough'); }
    haze = Math.max(haze, 0.4 + dmg * 0.035); shake = Math.max(shake, 0.35 + dmg * 0.04); faceDo('ouch'); buzz(dmg > 10 ? 110 : 45);
    const ax = x - P.x, az = z - P.z; show('smear', 'transform', 'rotate(' + Math.round(Math.atan2(Math.cos(P.yaw) * ax - Math.sin(P.yaw) * az, -Math.sin(P.yaw) * ax - Math.cos(P.yaw) * az) * 57.3) + 'deg)'); smearT = 1;
  };
  H.on.breath = v => { if (X.on) return; S.air = Math.max(0, S.air - v * PR.hurt[S.stage]); haze = Math.max(haze, 0.5); if (breathT <= 0) { breathT = 1.1; play('ouch'); play('cough'); faceDo('ouch'); buzz(30); } };
  H.on.shot = p => { pop(p, '탁!', false); FX.steam(p.x, p.y, p.z); };
  H.on.foe = (e, r) => { const l = Math.hypot(r.dx, r.dz) || 1; hurt(e, r.n ? 20 : 80, r.dx / l, 0, r.dz / l, 7, r.m.position.x, r.m.position.y, r.m.position.z, false, true, true); play('slap'); };

  // 침: 밟으면 느려지고, 가래를 맞으면 화면에 붙는다. 대걸레를 휘두르면 화면도 닦인다
  let spitG = 4, stuck = false, stickT = 0, told = {}; const goos = [], tell = (k, t, b) => { if (!told[k] && !les) { told[k] = true; toast(t, 'info', 2.6); if (b) nudge(b); } };
  // 그 단추가 필요해진 순간에 한 번, 잠깐 반짝인다
  let nudgeT = 0; const nudge = b => { document.body.dataset.nudge = b; nudgeT = 3.4; };
  function gooPic() {
    const c = document.createElement('canvas'), w = 72, h = 56; c.width = w; c.height = h; const x = c.getContext('2d'), B = Array.from({ length: 9 }, (_, i) => i ? (a => [36 + Math.cos(a) * (13 + R() * 17), 22 + Math.sin(a) * (8 + R() * 10), 1.6 + R() * 3])(i * 0.7 + R()) : [36, 21, 8.5]), D = Array.from({ length: 5 }, () => [24 + R() * 24, 34 + R() * 18, 0.8 + R() * 0.9]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let f = 0; for (const [a, b, r] of B) f += r * r / ((i - a) ** 2 + (j - b) ** 2 + 1); for (const [a, b, r] of D) if (j > 16 && j < b) f += r * r / ((i - a) ** 2 + 1) * 1.1; else f += r * r * 1.5 / ((i - a) ** 2 + (j - b) ** 2 + 1); if (f < 1) continue; x.fillStyle = Math.hypot(i - 32, j - 17) < 2.2 || Math.hypot(i - 40, j - 20) < 1.1 ? '#fbfff0' : f < 1.18 ? 'rgba(108,146,52,.96)' : f < 1.6 ? 'rgba(170,206,86,.93)' : 'rgba(200,228,126,.9)'; x.fillRect(i, j, 1, 1); } return c;
  }
  function goo() { while (goos.length > 4) goos.shift().c.remove(); const c = gooPic(), k = [50, 27, 73, 40, 62].find(x => !goos.some(g => g.k === x)) || 50; c.style.left = k + (R() - 0.5) * 8 + '%'; c.style.top = (innerHeight > innerWidth ? 20 + R() * 22 : 2 + R() * 18) + '%'; c.style.scale = 0.8 + R() * 0.3; $('goo').append(c); goos.push({ c, k, t: 0 }); tell('goo', '대걸레를 휘둘러 화면을 닦으세요', 'mop'); }
  function ungoo(fast) { for (const g of goos) { if (fast) g.c.remove(); else { g.c.classList.add('off'); setTimeout(() => g.c.remove(), 350); } } const n = goos.length; goos.length = 0; return n; }
  function stepSpit(dt) {
    spitG -= dt; stickT -= dt; stuck = P.ground && H.spits.some(c => Math.hypot(c.x - P.x, c.z - P.z) < c.r * 0.9 && Math.abs(c.y - P.y) < 0.35); if (stuck && stickT <= 0 && Math.hypot(P.vx, P.vz) > 0.8) { stickT = 0.38; play('sticky'); tell('stick', '침을 밟으면 느려집니다. 물이나 대걸레로 닦으세요', 'mop'); }
    for (const g of goos) { g.t += dt; g.c.style.transform = 'translate(-50%,' + (g.t * 1.6).toFixed(1) + '%)'; g.c.style.opacity = Math.min(1, (7 - g.t) / 1.5); } if (goos.length && goos[0].t > 7) goos.shift().c.remove();
  }
  // 바닥에 뱉을 자리: 나와 자기 사이. 벽 너머나 높이가 다른 곳은 피한다
  function spitSpot(e, d) { for (let i = 0; i < 6; i++) { const a = Math.atan2(P.x - e.x, P.z - e.z) + (R() - 0.5) * 0.9, q = clamp(d - 1.2 - R() * 2, 1.1, 4.6), x = e.x + Math.sin(a) * q, z = e.z + Math.cos(a) * q; if (inB(x, z) || Math.abs(W.floorAt(x, z, e.y + 0.6) - e.y) > 0.3 || W.overlap(x, e.y + 0.4, z, 0.3, 0.8) >= 0 || W.ray(e.x, e.y + 1, e.z, Math.sin(a), 0, Math.cos(a), q).i >= 0 || H.spits.some(c => Math.hypot(c.x - x, c.z - z) < 0.9)) continue; return [x, z]; } return null; }
  H.on.made = () => { S.spitN++; play('plop', 0.7); };
  H.on.clean = c => { S.spitC++; pop(tmp.set(c.x, c.y + 0.5, c.z), '깨끗!', false); play('wash'); };
  H.on.goo = (dmg, x, z) => { H.on.hit(dmg, x, z, true); play('goo'); goo(); };
  H.on.gooFoe = (e, g) => { const l = Math.hypot(g.vx, g.vz) || 1; hurt(e, 70, g.vx / l, 0, g.vz / l, 4, g.x, g.y, g.z, false, true, true); play('goo'); if (e.st !== 'dead') { daze(e, 3); e.a.u.tint.value.set(0.8, 1.25, 0.45); pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '제 가래에 맞았다!', true); } };

  // ---------- 공격 ----------
  const LEAD = { blow: 0.42, throw: 0.42, slam: 0.55 }, PLAN = { butt: 'throw', butts: 'throw', wall: 'slam', burst: 'slam', stomp: 'slam' };
  const flat = e => Math.abs(P.y - e.y) < 1.3, one = a => a[R() * a.length | 0];
  // 사이에 난간이나 기계가 있으면 돌진이 헛돈다
  const way = e => !G.FLOW || W.walkable(e.x, e.z, P.x, P.z);
  // 보스가 지금 쓸 수 있는 공격
  const VOLT = ['fan', 'mist', 'cloud', 'face', 'beam'];
  function moves(e) {
    const T = e.T, k = e.hp / T.hp, w = way(e); if (T.atk === 'volt') return VOLT.filter(p => p !== 'beam' || P.y - e.y > -0.3 && P.y - e.y < 0.8);
    const q = T.acts.find(a => k > a[0]) || T.acts.at(-1); return q[flat(e) ? 1 : 2].filter(p => w || p !== 'lunge').filter(p => p !== 'kick' || G.ROLLS).filter(p => p !== 'horn' || train && G.TRAIN && !train.on && train.t > 5);
  }
  // 상황에 맞는 공격일수록 자주 고른다: 멀면 뛰어들고, 서 있으면 꽁초를 던지고, 붙으면 터뜨린다. 방금 쓴 것은 거의 안 쓴다
  function pick(e, d, L = moves(e)) {
    const lazy = stillT > 0.9 || fillOn, W8 = { fan: d < 4 ? 0.6 : 1.3, lunge: d < 3 ? 0.7 : d < 11 ? 2 : 0.5, leap: d > 7 ? 2 : d < 4 ? 0.2 : 1, burst: d < 7 ? 2.2 : 0.5, butts: lazy ? 3 : d > 8 ? 1.5 : 0.7, wall: d > 5 ? 1.5 : 0.5, kick: d > 5 ? 2 : 0.8, mist: e.press > e.T.hp * 0.03 ? 2.5 : 0.8, horn: P.z < (G.TRAIN ? G.TRAIN.edge + 4 : 0) ? 4 : 1, beam: lazy ? 2.5 : 1.3, face: d < 12 ? 1.8 : 0.8, cloud: lazy ? 2.5 : 0.8 };
    const w = L.map(p => (W8[p] || 1) * (p === e.last ? 0.12 : 1)); let q = R() * w.reduce((a, b) => a + b, 0); return L[w.findIndex(v => (q -= v) < 0)] || L[0];
  }
  // 이어 치기: 앞 공격을 피하는 쪽을 노려 다음 공격을 붙인다
  const NEXT = { fan: ['lunge', 'leap', 'face'], butts: ['lunge', 'leap', 'fan'], wall: ['butts', 'leap', 'lunge'], lunge: ['burst', 'fan', 'lunge'], stomp: ['burst', 'lunge', 'fan'], burst: ['butts', 'lunge'], kick: ['lunge', 'fan'], horn: ['fan', 'butts'], mist: ['fan', 'burst'], beam: ['face', 'fan'], face: ['fan', 'cloud'], cloud: ['face', 'fan'] };
  const wit = () => clamp(0.4 + 0.075 * (G.no(S.stage) || 5), 0.4, 1), brainy = T => !!(T.boss || T.mini);
  function follow(e, d) { const can = e.T.atk === 'volt' ? VOLT : [...new Set(e.T.acts.flatMap(a => a[1]))], L = (NEXT[e.last] || []).filter(p => can.includes(p) && (p !== 'lunge' || d < 12 && way(e)) && (p !== 'burst' || d < 8) && (p !== 'leap' || d > 5)); return flat(e) && L.length ? pick(e, d, L) : null; }
  function plan(e, d) {
    const T = e.T; if (brainy(T) && T.atk !== 'vape') return pick(e, d);
    if (T.vape && T.mob) return d < 2.7 ? 'puff' : 'face'; if (T.atk === 'vape') return e.broke || d < 4 ? 'face' : ['face', 'mist', 'face', 'cloud'][++e.vn % 4]; return T.atk;
  }
  // 물줄기를 오래 맞으면 옆으로 몸을 뺀다. 벽이나 낭떠러지 쪽으로는 가지 않는다
  function dodge(e) {
    if (e.dc > 0 || e.st !== 'smoke' && e.st !== 'rest' || e.tired || !e.ground) return false; const to = Math.atan2(P.x - e.x, P.z - e.z), s = R() < 0.5 ? 1 : -1;
    for (const k of [s, -s]) { const a = to + k * (1.35 + R() * 0.3), x = Math.sin(a), z = Math.cos(a); if (W.ray(e.x, e.y + 0.8, e.z, x, 0, z, 3.4).i >= 0 || inB(e.x + x * 3, e.z + z * 3, 0.5) || [1, 2, 3.4].some(q => Math.abs(W.floorAt(e.x + x * q, e.z + z * q, e.y + 0.6) - e.y) > 0.6)) continue;
      e.st = 'dash'; e.t = 0; e.mv = 0; e.dir = a; e.sd = k; e.press = 0; e.acc = 0; e.dc = 4.2 - 2 * wit(); e.cool = Math.min(e.cool, 0.25); playE(e, 'wings'); FX.feathers(e.x, e.y + 1, e.z, 0, 0, 8); for (let i = 0; i < 4; i++) FX.smoke(e.x, e.y + 0.2, e.z, 1.6, 0.4); return true; }
    e.press = 0; return false;
  }
  // 보스의 발: 곧장 걸어오지 않고 돌며 다가온다. 부하가 있으면 뒤로 빠지고, 물이 떨어지면 달려든다
  function prowl(e, d, see, to, dt) {
    const T = e.T, weak = S.water < 15 || fillOn, near = weak ? 2.5 : T.keep; e.orb = (e.orb || 0) - dt; if (e.orb < 0) { e.orb = 1.4 + R() * 1.8; const c = -Math.sin(P.yaw) * (e.z - P.z) + Math.cos(P.yaw) * (e.x - P.x); e.sd = R() < 0.65 ? c > 0 ? 1 : -1 : -e.sd; }
    if (!see || !flat(e) || !way(e)) return [nav(e, P.x, P.z, P.y), T.run * 1.15];
    if (e.cover > 0 && d < 14 && illegal() > 2) return [to + Math.PI - e.sd * 0.8, T.run]; if (d > near + 3) return [nav(e, P.x, P.z, P.y) + e.sd * 0.5, T.run * (weak ? 1.4 : 1.15)]; if (d < near - 2) return [to + Math.PI - e.sd * 0.8, T.run * 0.85]; return [to + e.sd * 1.45, T.run * 0.85];
  }
  // 옥상에서는 내려앉을 자리가 있는 쪽으로만 뛴다
  const hopA = (e, d) => Math.atan2(P.x - e.x, P.z - e.z) + e.sd * (d > 9 ? 0.9 : 1.6), hopOk = (e, d) => { if (G.VOID) { const a = hopA(e, d); for (let q = 0.5; q <= 5.5; q += 0.5) if (W.floorAt(e.x + Math.sin(a) * q, e.z + Math.cos(a) * q) < -5) return false; } return true; };
  function begin(e, d, go) {
    let p = go || plan(e, d); e.last = p === 'leap' ? 'stomp' : p; const T = e.T, hv = G.VOID ? 4 : 6; if (p === 'hop') { e.sd = R() < 0.5 ? 1 : -1; if (!hopOk(e, d) && (e.sd = -e.sd, !hopOk(e, d))) p = 'ring'; } e.plan = p; e.t = 0; e.mv = 0; e.an = false; e.cool = T.cool * (0.8 + R() * 0.5) * PR.pace[S.stage] * (e.fired ? 0.65 : 1);
    // 보스의 도약: 내 앞까지 뛰어올라 내려찍는다. 떠 있을 때 세게 맞으면 떨어진다
    if (p === 'leap') { if (d < 3.5) p = e.plan = 'fan'; else { const lx = P.x + P.vx * 0.5 - e.x, lz = P.z + P.vz * 0.5 - e.z, a = Math.atan2(lx, lz), v = Math.min(11, Math.max(2, Math.hypot(lx, lz) - 2) / 1.4); e.plan = 'stomp'; e.st = 'hop'; e.left = go ? e.left : R() < wit() * 0.7 ? 1 : 0; e.vy = 8.4; e.ground = false; e.vx = Math.sin(a) * v; e.vz = Math.cos(a) * v; e.a.play('run'); playE(e, 'wings'); playE(e, 'lunge'); FX.feathers(e.x, e.y + 1, e.z, 0, 0, 14); return; } }
    if (p === 'hop') { e.st = 'hop'; e.vy = 5.6; e.ground = false; const a = hopA(e, d); e.vx = Math.sin(a) * hv; e.vz = Math.cos(a) * hv; e.a.play('run'); playE(e, 'wings'); FX.feathers(e.x, e.y + 1, e.z, 0, 0, 5); return; }
    if (brainy(T) && !go) { const k = wit() * (e.hp < T.hp * 0.5 ? 0.85 : 0.5); e.left = R() < k ? e.hp < T.hp * 0.5 && R() < 0.4 ? 2 : 1 : 0; }
    e.st = 'wind'; e.w = Math.max(p === 'lunge' ? (T.boss ? 0.85 : T.wind) : p === 'burst' ? 0.8 : T.wind, facing(e) ? 0 : 0.8) * (go ? 0.72 : 1); if (p === 'phlegm' || p === 'face') return playE(e, 'hawk', 1.5, 0.75); if (p === 'beam') { const by = Math.atan2(P.x - e.x, P.z - e.z), s = R() < 0.5 ? 0.75 : -0.75, two = e.hp < T.hp * 0.5; e.hid = 0; e.w = 1.15; e.bt = two ? 3 : 1.9; e.bm = H.beam(e, by - s, by + s, { arm: e.w, T: e.bt, legs: two ? 2 : 1, dmg: 13 }); return playE(e, 'heat'); } playE(e, { lunge: 'snort', cloud: 'vape', mist: 'vape', butt: 'flick', butts: 'flick', wall: 'rumble', burst: 'rumble', horn: 'whistle', kick: 'whistle' }[p] || 'inhale');
  }
  const T9 = e => e.T.hp * 0.5;
  function strike(e, d) {
    const ld = brainy(e.T) && (e.plan === 'lunge' || R() < 0.6) ? clamp(d / (e.plan === 'lunge' ? 12 : 8), 0, 0.9) * 0.6 : 0, by = Math.atan2(P.x + P.vx * ld - e.x, P.z + P.vz * ld - e.z), D = e.T.boss ? 9 : e.T.helper ? 4 : PR.dmg[S.stage], V = PR.speed[S.stage] + (e.T.boss ? 0.5 : 0), at = () => { e.a.mouth(tmp); if (e.low) tmp.y = e.y + 1.3; return tmp.clone(); }, o = { dmg: D, from: e, big: e.T.boss ? 1.7 : 1 };
    e.st = 'rest'; e.t = 0; if (e.plan !== 'mist') e.hid = 0; const lead = () => [P.x + P.vx * 0.45 + (R() - 0.5), P.z + P.vz * 0.45 + (R() - 0.5)];
    switch (e.plan) {
      case 'hop': for (let i = 0; i < 2; i++) later(i * 0.26, () => { if (e.st !== 'dead' && e.st !== 'hit' && e.st !== 'zap' && e.st !== 'bub') { playE(e, 'ring'); H.ring(at(), Math.atan2(P.x - e.x, P.z - e.z), V + 0.5, { ...o, dmg: 5 }); } }); break;
      case 'fan': { const n = e.T.fan || 3, g = e.T.gap || (e.T.boss || e.T.mini ? 0.23 : 0.13); playE(e, 'ring'); for (let i = 0; i < n; i++) H.ring(at(), by + (i - (n - 1) / 2) * g, V, o); break; }
      case 'burst': playE(e, 'ring'); shake = Math.max(shake, 0.8); for (let k = 0; k < 2; k++) later(k * 0.55, () => { if (e.st === 'dead') return; const q = at(); q.y = P.y + 1.2; for (let i = 0; i < 14; i++) H.ring(q, by + (i + k * 0.5) * 6.283 / 14, 6.5, { ...o, flat: true, hot: true }); }); break;
      case 'stomp': { play('land'); playE(e, 'ring'); shake = Math.max(shake, 1); buzz(60); const q = at(); q.y = P.y + 1.2; for (let i = 0; i < 12; i++) { const a = by + (i + 0.5) * 6.283 / 12; H.ring(q, a, 6.5, { ...o, flat: true, hot: true }); FX.smoke(e.x + Math.sin(a), e.y + 0.2, e.z + Math.cos(a), 2, 0.5); } if (d < e.r + 1.9 && Math.abs(P.y - e.y) < 1.2) H.on.hit(12, e.x, e.z, true); break; }
      case 'horn': train.t = 0; e.cool = Math.min(e.cool, 1); toast('급행을 부른다! 선로에서 나와라', 'bad', 2.2); break;
      case 'kick': rollKick(e, lead()); break;
      case 'puff': { playE(e, 'ring'); const q = at(); for (let i = 0; i < 9; i++) FX.p(q.x, q.y, q.z, Math.sin(by) * (3 + R() * 3) + R() - 0.5, R() - 0.6, Math.cos(by) * (3 + R() * 3) + R() - 0.5, 0.6, 0.2, 0.8, 0.8, 0.76, 0.6, 1, 0, 1.1, 1.5); if (d < 3.4 && Math.abs(P.y - e.y) < 1.4 && clearTo(e, e.y + 1.2)) H.on.hit(D, e.x, e.z); break; }
      case 'spit': { const q = spitSpot(e, d); if (q) { play('ptui', clamp(1.1 - d / 22, 0.25, 1)); H.glob(at(), q[0], q[1], { from: e, time: 0.45 + Math.hypot(q[0] - e.x, q[1] - e.z) * 0.06 }); } break; }
      case 'phlegm': for (let i = 0; i < (e.hp < T9(e) ? 2 : 1); i++) later(i * 0.45, () => { if (['dead', 'hit', 'daze', 'zap', 'bub'].includes(e.st)) return; playE(e, 'ptui', 1.4); const [x, z] = lead(); H.glob(at(), x, z, { from: e, big: true, dmg: 10, time: clamp(d / 12, 0.75, 1.5) }); }); break;
      // 얼굴에 연달아 뱉는 침: 맞으면 화면이 가려진다. 물로 떨어뜨리거나 대걸레로 되받아친다
      case 'face': for (let i = 0; i < (e.T.mini ? 4 : e.T.mob ? 1 : 3); i++) later(i * 0.24, () => { if (['dead', 'hit', 'daze', 'zap', 'bub'].includes(e.st) || e.gone) return; playE(e, 'ptui', 1.2); const q = Math.hypot(P.x - e.x, P.z - e.z), t = clamp(q / 13, 0.5, 1.3), k = i % 2 ? 0.8 : 0.2; H.glob(at(), P.x + P.vx * t * k + (R() - 0.5) * 0.7, P.z + P.vz * t * k + (R() - 0.5) * 0.7, { from: e, big: true, sz: 1.3, r: 0.6, dmg: e.T.mini ? 6 : 4, time: t }); }); break;
      case 'beam': e.st = 'beam'; play('beam'); break;
      case 'mist': { play('mist'); e.hid = e.T.mini ? 3.2 : 4.2; e.cool = 1.9 + R() * 0.8; e.sd = R() < 0.5 ? 1 : -1; for (let i = 0; i < 26; i++) FX.vapor(e.x + (R() - 0.5) * 1.6 * e.s, e.y + R() * e.h, e.z + (R() - 0.5) * 1.6 * e.s, 2.6, 0.6); if (den && e.T.boss) den.puff = Math.min(0.5, den.puff + 0.34); tell('mist', e.T.vape ? '안개 속 푸른 불빛을 쏘세요' : '연기 속 불빛을 쏘세요'); break; }
      case 'cloud': { playE(e, 'ring'); if (H.clouds.filter(c => c.col === 'pink').length < 2) H.cloud(P.x, P.z, { r: 2.2, life: 5.5, dps: 5, col: 'pink', hp: 16, arm: 0.7 }); const q = at(); for (let i = 0; i < 14; i++) FX.p(q.x, q.y, q.z, Math.sin(by) * (4 + R() * 4), R(), Math.cos(by) * (4 + R() * 4), 0.8, 0.25, 1, 0.8, 0.95, 0.5, 1, -0.4, 0.9, 1); break; }
      case 'butt': play('throw'); H.butt(at(), ...lead(), { from: e, dmg: 8, time: clamp(d / 11, 0.9, 1.35) }); break;
      case 'butts': for (let i = 0; i < (e.type === 'king' ? 5 : 3); i++) later(i * 0.16, () => { if (e.st === 'dead' || e.st === 'bub') return; playE(e, 'throw'); const [x, z] = lead(); H.butt(at(), x + (R() - 0.5) * 3.4, z + (R() - 0.5) * 3.4, { from: e, dmg: 9, time: 1.15 }); }); break;
      case 'wall': { playE(e, 'ring'); const dx = Math.sin(by), dz = Math.cos(by), n = e.T.boss ? 7 : 5; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.45; H.cloud(e.x + dx * 1.8 + dz * q, e.z + dz * 1.8 - dx * q, { y: P.y, r: 0.95, life: 5, dps: 11, col: 'ash', hp: 9, dx: dx * 3, dz: dz * 3, arm: 0.2, tall: 2.4 }); } break; }
      case 'lunge': e.st = 'lunge'; e.dir = by; e.lt = e.T.boss ? Math.min(1.1, d / 12 + 0.25) : 0.6; e.lv = e.T.boss ? 12 : 10; e.a.play(e.a.m.clips.charge ? 'charge' : 'run'); playE(e, 'lunge'); break;
      default: playE(e, 'ring'); H.ring(at(), by, V, o);
    }
  }

  // 길찾기: 흡연부스는 모서리로 돌아가고, 2층 데크는 계단으로 오르내린다
  const inB = (x, z, m = 0) => { const r = G.BOOTH && G.BOOTH.r; return !!r && x > r[0] - 0.3 - m && x < r[2] + 0.3 + m && z > r[1] - 0.3 - m && z < r[3] + m; };
  const crossB = (ax, az, bx, bz) => { if (!G.BOOTH) return false; let a = 0, b = 1; for (const [o, d, l, h] of [[ax, bx - ax, 21.5, 30.5], [az, bz - az, 11.5, 17.2]]) { if (Math.abs(d) < 1e-6) { if (o <= l || o >= h) return false; continue; } const p = (l - o) / d, q = (h - o) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a < b; };
  function nav(e, tx, tz, ty) {
    if (G.FLOW) { if (!W.walkable(e.x, e.z, tx, tz)) { const q = W.flowNext(e.x, e.z); if (q) [tx, tz] = q; } return Math.atan2(tx - e.x, tz - e.z); }
    if (ty - e.y > 1.4 && tx > 35.5 && tx < 42.5 && tz > 12) { if (Math.abs(e.x - 39) < 1.5 && e.z < 16.8) { tx = 39; tz = 17.4; } else if (e.z > 12.2 && e.x < 37.5) { tx = 36.2; tz = 11.4; } else if (e.z > 12.2 && e.x > 40.5) { tx = 41.8; tz = 11.4; } else { tx = 39; tz = 12.6; } }
    else if (e.y > 2 && e.y - ty > 1.4 && e.x > 35.8 && e.x < 42.2 && e.z > 15.8) { tx = 35; tz = 21.5; }
    if (inB(e.x, e.z)) { if (!inB(tx, tz)) { tx = clamp(e.x, 23, 29); tz = 18; } }
    else if (inB(tx, tz)) { if (e.z < 17.2 || e.x < 22.6 || e.x > 29.4) { const s = e.x < 26 ? -1 : 1, cx = 26 + s * 5.2; if (e.z < 17.4 && Math.abs(e.x - 26) < 4.9) { tx = cx; tz = 11; } else if (e.z < 17.4) { tx = cx; tz = 18; } else { tx = 26 + s * 3; tz = 17.8; } } }
    else if (crossB(e.x, e.z, tx, tz)) { let best = 1e9, bx = tx, bz = tz; for (const x of [20.8, 31.2]) for (const z of [10.8, 17.9]) { const q = Math.hypot(x - e.x, z - e.z); if (q < 0.5 || crossB(e.x, e.z, x, z)) continue; const c = q + Math.hypot(tx - x, tz - z) + (crossB(x, z, tx, tz) ? 5 : 0); if (c < best) { best = c; bx = x; bz = z; } } tx = bx; tz = bz; }
    return Math.atan2(tx - e.x, tz - e.z);
  }
  const clearTo = (e, y) => { const x = P.x - e.x, z = P.z - e.z, h = P.y + 1.4 - y, d = Math.hypot(x, h, z) || 1; return W.ray(e.x, y, e.z, x / d, h / d, z / d, d).i < 0; };
  function think(e, dt) {
    const T = e.T, a = e.a; e.t += dt; e.flash = Math.max(0, e.flash - dt * 9); e.wet = Math.max(0, e.wet - dt * 0.25); stepZap(e, dt); e.hid = Math.max(0, e.hid - dt); if (e.broke && e.st !== 'dead' && (e.fix -= dt) < 0) { e.broke = false; e.sog = 0; playE(e, 'vape'); pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '다시 켰다!', true); }
    const br = brainy(T); if (br) { e.dc = (e.dc || 0) - dt; e.cover = (e.cover || 0) - dt; e.press = Math.max(0, (e.press || 0) - T.hp * 0.02 * dt); }
    const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); if (e.hide && e.st !== 'dead') { Go.hiding(e, dt, d, y => clearTo(e, y)); return draw(e, dt); } let mvx = 0, mvz = 0, want = null, face = null; const go = (dir, v) => { e.dir = dir; mvx = Math.sin(dir) * v; mvz = Math.cos(dir) * v; want = v > 2.8 ? 'run' : 'walk'; };
    if (e.legal) { e.calmT = Math.max(0, e.calmT - dt); if (e.calmT <= 0.9) a.play('idle'); }
    else if (e.st === 'bub') { Ar.float(e, dt); return draw(e, dt); }
    else if (e.st === 'dead') {
      e.vy -= GRAV * dt; W.move(e, dt); if (e.ground) { e.vx *= 1 - 6 * dt; e.vz *= 1 - 6 * dt; } if (Sw.on && !T.boss) { if (!e.ground) e.yaw += e.spin * dt; Sw.bowl(e); } if (e.t > (T.boss ? 1.4 : Sw.on ? 0.7 : den ? 0.55 : 0.8)) return poof(e); if (R() < dt * (Sw.on ? 25 : 60)) FX.p(e.x, e.y + 0.8, e.z, R() - 0.5, 0, R() - 0.5, 0.4, 0.06, 0.5, 0.9, 1);
    } else if (e.st === 'drop') { e.y -= 11 * dt; e.yaw += 7 * dt; a.play('run'); if (R() < 0.4) FX.p(e.x, e.y + 1, e.z, R() - 0.5, 2, R() - 0.5, 0.8, 0.14, 0.7, 0.72, 0.75, 1, 2, 0); const f = W.floorAt(e.x, e.z, 3.5); if (e.y <= f) { e.y = f; e.st = 'smoke'; e.t = 0; e.see = true; for (let i = 0; i < 8; i++) FX.smoke(e.x + R() - 0.5, f + 0.1, e.z + R() - 0.5, 1.6, 0.5); play('land'); if (T.boss) shake = 1; } }
    else {
      const see = d < 28 && (!((G.tick + (e.home[0] | 0)) & 7) ? (e.low = false, e.see = clearTo(e, e.y + Math.min(3, e.h * 0.83)) || !!T.boss && (e.low = clearTo(e, e.y + 1.2))) : e.see), was = e.st;
      e.cool -= dt; e.regen += dt; if (e.regen > 4 && e.hp < T.hp && !T.boss && !T.noRegen) e.hp = Math.min(T.hp, e.hp + 12 * dt);
      // 알아채기: 보이거나, 가까이서 총소리가 나거나
      if (e.wk !== undefined && !e.alert && !e.dummy && (e.wk -= dt) < 0) { e.alert = true; e.cool = 0.3 + R(); }
      if (!e.alert && !e.dummy && see && d < PR.sight[S.stage]) { e.nt = (e.nt || 0) + dt; if (e.nt > 0.6) { e.alert = true; e.cool = 0.3 + R() * 0.8; pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '!', true); playE(e, 'alert', 1.1 / e.s); } }
      if (e.st === 'smoke' && !T.helper && !T.mob && T.atk !== 'phlegm' && (e.spT -= dt) < 0 && spitG <= 0 && d < 17 && d > 2.2 && see && H.spits.length < 10) { spitG = PR.spit[S.stage] * (0.8 + R() * 0.4); e.spT = 7 + R() * 8; e.st = 'wind'; e.plan = 'spit'; e.t = 0; e.w = 0.75; e.an = false; e.mv = 0; playE(e, 'hawk', clamp(1.1 - d / 40, 0.5, 1), 0.9 + R() * 0.35 / e.s); tell('spit', '카악~ 퉤! 물을 맞히면 못 뱉습니다'); }
      if (e.st === 'hit') { if (e.t > e.stun) { e.t = 0; if (!T.boss && T.keep && !e.dummy && R() < 0.3) { e.st = 'flee'; e.fl = 0.7 + R() * 0.7; e.dir = to + Math.PI + (R() - 0.5) * 1.6; } else { e.st = 'smoke'; e.cool = Math.min(e.cool, 0.3); } } }
      else if (e.st === 'daze') { if (R() < 0.2) FX.p(e.x, e.y + e.h, e.z, (R() - 0.5) * 2, 0.6, (R() - 0.5) * 2, 0.6, 0.09, 1, 0.9, 0.3, 1, 0, 0); if (e.t > e.dz) { e.st = 'smoke'; e.t = 0; e.cool = Math.min(e.cool, 0.5); } }
      else if (e.st === 'zap') { if (R() < dt * 9) a.play('hit', true); if (e.t > e.dz) { e.st = 'smoke'; e.t = 0; e.cool = Math.min(e.cool, 0.8); if (e.own) { pops1(e); if (!T.mini) { e.broke = true; e.fix = 6; pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '기기 펑!', true); } e.hp -= T.mini ? 60 : 30; if (e.hp <= 0) return kill(e, -dx, -dz, 4, false, false, true); } } }
      else if (e.st === 'beam') { face = e.bm.a; if (e.t > e.bt) { e.st = 'rest'; e.t = -0.6; } }
      else if (e.st === 'wind') {
        face = e.plan === 'beam' ? e.bm.a0 : to; if (T.vape && R() < 0.6) { a.mouth(tmp); FX.vapor(tmp.x, tmp.y, tmp.z, 0.9 * e.s, 0.4); if (e.plan === 'beam') for (const s of [1, -1]) FX.p(e.x + Math.cos(e.yaw) * 0.3 * e.s * s, e.y + e.h * 0.86, e.z - Math.sin(e.yaw) * 0.3 * e.s * s, 0, 1, 0, 0.3, 0.12, 0.4, 0.85, 1, 1, 0, 0); } const an = PLAN[e.plan] || 'blow', clip = a.m.clips[an] ? an : 'blow'; if (!e.an && e.t >= e.w - LEAD[clip]) { e.an = true; a.play(clip, true); } if (e.plan === 'lunge' && R() < 0.5) { a.mouth(tmp); FX.p(tmp.x, tmp.y, tmp.z, Math.sin(e.yaw + 1) * 2, -0.6, Math.cos(e.yaw + 1) * 2, 0.4, 0.12, 0.95, 0.95, 0.9, 0.7, 1, 0, 0.7); FX.p(tmp.x, tmp.y, tmp.z, Math.sin(e.yaw - 1) * 2, -0.6, Math.cos(e.yaw - 1) * 2, 0.4, 0.12, 0.95, 0.95, 0.9, 0.7, 1, 0, 0.7); }
        if (e.t >= e.w) strike(e, d);
      } else if (e.st === 'lunge') {
        mvx = e.vx = Math.sin(e.dir) * e.lv; mvz = e.vz = Math.cos(e.dir) * e.lv; face = e.dir; FX.smoke(e.x, e.y + 0.2, e.z, 1.2, 0.3);
        if (d < e.r + P.r + 0.42 && Math.abs(e.y - P.y) < 1.6 && clearTo(e, e.y + 1)) { P.vx += Math.sin(e.dir) * 9; P.vz += Math.cos(e.dir) * 9; P.vy = 2.6; H.on.hit(T.boss ? 15 : 12, e.x, e.z, true); play('bonk'); e.st = 'rest'; e.t = -0.4; e.vx = e.vz = 0; } else if (e.t > e.lt) { T.boss ? (e.st = 'rest', e.t = -0.5) : daze(e, 1.2); }
      } else if (e.st === 'hop') { if (e.ground && e.t > 0.15) { if (G.VOID) e.vx = e.vz = 0; e.st = 'wind'; e.t = 0; e.w = e.plan === 'stomp' ? 0.16 : T.wind; e.an = false; } else { face = to; e.vy += GRAV * 0.25 * dt; if (R() < 0.3) FX.feathers(e.x, e.y + 1, e.z, 0, 0, 0); } mvx = e.vx; mvz = e.vz; }
      else if (e.st === 'dash') { mvx = e.vx = Math.sin(e.dir) * 9; mvz = e.vz = Math.cos(e.dir) * 9; want = 'run'; if (e.t > 0.36) { e.st = 'smoke'; e.t = 0; e.vx *= 0.3; e.vz *= 0.3; } }
      else if (e.st === 'rest') {
        if (e.t > 0.42) {
          const nx = e.left > 0 && see && d < 22 && P.ground ? follow(e, d) : null; if (nx) { e.left--; e.chain = true; begin(e, d, nx); }
          // 몰아친 뒤에는 숨이 차서 잠깐 빈틈이 생긴다
          else if (e.chain) { e.chain = false; e.left = 0; e.tired = true; e.t = -1.1; a.play('hit', true); playE(e, 'cough'); pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '헉헉…', true); } else { e.tired = false; e.st = 'smoke'; e.t = 0; }
        }
      }
      else if (e.st === 'light') { const o = e.pal; if (!o || o.st === 'dead' || o.gone) e.st = 'smoke'; else { face = Math.atan2(o.x - e.x, o.z - e.z); const k = R(), oy = o.y + o.h * 0.6; FX.p(lerp(e.x, o.x, k), lerp(e.y + 1, oy, k), lerp(e.z, o.z, k), 0, 0.6, 0, 0.3, 0.09, 1, 0.6, 0.15, 1); if (((e.t * 5) | 0) !== (((e.t - dt) * 5) | 0)) playE(e, 'click'); if (e.t > 2) { o.fired = true; o.hp = Math.max(o.hp, o.T.hp) * 1.6; o.regen = 0; e.st = 'smoke'; e.t = 0; e.cool = 1; pop(tmp.set(o.x, o.y + o.h + 0.2, o.z), '불붙었다!', true); FX.spark(o.x, oy, o.z, 14); playE(o, 'snort'); play('puff'); } } }
      else if (e.st === 'flee') { go(e.dir, T.run); if (e.t > e.fl) { e.st = 'smoke'; e.t = 0; } }
      else if (Go.board(e)) { const q = Go.board(e); go(nav(e, q[0], q[1], G.TRAIN.y), 7.5); }
      else if (e.dummy) { const q = e.run && e.run[0]; if (!q) face = to; else if ((e.runT -= dt) < 0 || Math.hypot(q[0] - e.x, q[1] - e.z) < 0.3) { if (e.runT < 0 || e.run.length < 2) fled(e); else e.run.shift(); } else go(Math.atan2(q[0] - e.x, q[1] - e.z), 5.5); }
      else if (e.alert) {
        const mate = T.helper && E.reduce((b, o) => !o.legal && o !== e && o.st !== 'dead' && o.st !== 'drop' && !o.fired && !o.spent && !o.T.helper && !o.T.boss && !o.T.mini && Math.hypot(o.x - e.x, o.z - e.z) < (b ? Math.hypot(b.x - e.x, b.z - e.z) : 15) ? o : b, null), reach = T.boss ? 24 : T.far;
        if (mate && Math.hypot(mate.x - e.x, mate.z - e.z) < 2.4) { e.st = 'light'; e.t = 0; e.pal = mate; e.mv = 0; }
        else if (see && e.cool <= 0 && d < reach && (T.atk !== 'lunge' || Math.abs(P.y - e.y) < 1.3) && busy() < PR.cap[S.stage] && (T.atk !== 'lunge' || !E.some(o => o !== e && (o.st === 'lunge' || o.st === 'wind' && o.plan === 'lunge'))) && (facing(e) || !E.some(o => (o.st === 'wind' || o.st === 'lunge' || o.st === 'beam') && !facing(o)))) begin(e, d);
        else {
          if (br && !e.hid) { e.mv = 0; e.ns = !see ? (e.ns || 0) + dt : way(e) ? 0 : (e.ns || 0) + dt * 0.7; if (flying.some(b => b.t > 0.15 && Math.hypot(b.x + b.vx * 0.3 - e.x, b.z + b.vz * 0.3 - e.z) < 4)) dodge(e); if (e.st === 'smoke') { if (e.ns > 7 && T.boss) { e.ns = 3; landBy(e); } else if (e.ns > 1.6 && e.cool < 0 && d > 5 && d < 15 && flat(e) && T.acts && T.acts.some(q => q[1].includes('leap'))) { e.ns = 0; begin(e, d, 'leap'); } else go(...prowl(e, d, see, to, dt)); } }
          else { const turn = e.side > 0 ? e.sd * 1.25 : 0; e.side -= dt;
          if (e.hid > 0) { e.mv = 0; go(to + e.sd * (d < 6 ? 1.9 : 1.35), T.mini ? 3.6 : 4.4); }
          else if (mate) { e.mv = 0; go(nav(e, mate.x, mate.z, mate.y) + turn, T.run); }
          else if (d > (T.keep || 1.2) + (e.mvg ? 0 : 1.5) || !see && d > 1.5 || !T.keep && Math.abs(P.y - e.y) > 1.3) { e.mv = 0; e.mvg = true; go(nav(e, P.x, P.z, P.y) + turn, T.keep && T.run > 3 ? Math.max(3, T.run * 0.65) : T.run); }
          else if (T.keep > 8 && d < T.keep - 4.5) { e.mv = 0; go(to + Math.PI + turn, T.run * 0.8); }
          else { e.mvg = false; idle(e, dt); } }
        }
      } else idle(e, dt);
      if (e.mv && (e.st === 'smoke') && !e.board) { go(e.dir, e.mv); }
      // 보스가 부하를 부른다
      const call = T.calls && T.calls[e.phase]; if (call && e.hp < T.hp * call[0]) { e.phase++; e.cover = 4.5; toast(call[1], 'bad', 2.2); play('wave'); shake = 1; call[2].forEach((k, i) => { const z = den ? 'den' : ['plaza', 'street', 'plaza'][R() * 3 | 0]; if (illegal() < CAP) { if (den) return mob(k); spawn(z, k, true).alert = true; } else pend.push({ z, k, t: 1 + i * 0.4 }); }); }
      if (e.slow > S.time && e.st !== 'hop') { mvx *= 0.5; mvz *= 0.5; }   // 비눗물에 미끄덩
      // 옥상에서는 제 발로 낭떠러지에 나가지 않는다
      if (G.VOID && e.ground && e.st !== 'lunge' && (mvx || mvz)) { const l = Math.hypot(mvx, mvz), q = 0.3 + e.r, off = (x, z) => W.floorAt(e.x + x * q, e.z + z * q, e.y + 0.6) < -5; if (off(mvx / l, mvz / l)) { const sx = Math.sign(mvx), sz = Math.sign(mvz), okX = Math.abs(mvx) > 0.15 * l && !off(sx, 0), okZ = Math.abs(mvz) > 0.15 * l && !off(0, sz); if (okX && (!okZ || Math.abs(mvx) >= Math.abs(mvz))) { mvx = sx * l * 0.8; mvz = 0; e.vz *= 0.6; } else if (okZ) { mvz = sz * l * 0.8; mvx = 0; e.vx *= 0.6; } else { mvx = mvz = 0; e.vx *= 0.6; e.vz *= 0.6; e.sd = -e.sd; e.dir += 2.2; } } }
      if (e.st !== 'hop') { const k = e.ground ? 7 : 1.2; e.vx += (mvx - e.vx) * Math.min(1, k * dt); e.vz += (mvz - e.vz) * Math.min(1, k * dt); } e.vy -= GRAV * dt;
      const px = e.x, pz = e.z; if (e.ground && e.st !== 'lunge') hydBump(e); if (W.move(e, dt) && want) { if (e.alert && e.st === 'smoke') { if (e.side <= 0) { e.side = 0.5 + R() * 0.7; e.sd = R() < 0.5 ? 1 : -1; } } else e.dir += 1.6 + R() * 2; }
      // 걸리는 곳 정리: 흡연부스 안으로는 못 들어가고, 맵 밖으로 나가면 제자리로
      if (inB(e.x, e.z) && !inB(px, pz) && !(inB(P.x, P.z) && !T.keep)) { if (!inB(px, e.z)) { e.x = px; e.vx = 0; } else if (!inB(e.x, pz)) { e.z = pz; e.vz = 0; } else { e.x = px; e.z = pz; e.vx = e.vz = 0; } }
      if (G.VOID && e.y < -2.4) { fell(e); if (e.st === 'dead') return; }
      if (e.y < -3 || e.x < 1 || e.x > G.SIZE[0] - 1 || e.z < 1 || e.z > G.SIZE[1] - 1) { e.x = e.home[0]; e.z = e.home[1]; e.y = W.floorAt(e.x, e.z); e.vx = e.vy = e.vz = 0; }
      if (Sw.on && e.T.boss) Sw.keep(e);   // 두목도 문 밖 복도로 밀려 나가지 않는다
      if (e.st !== 'lunge') { const m = Sw.on && e.T.boss ? 2.7 : e.r + P.r + 0.25; if (d < m && d > 0.01 && Math.abs(e.y - P.y) < e.h) { const ux = -dx / d, uz = -dz / d, s = Math.max(0, (m - d) * 8 - e.vx * ux - e.vz * uz); e.vx += ux * s; e.vz += uz * s; } }
      for (const o of E) if (o !== e && o.st !== 'dead') { const ox = e.x - o.x, oz = e.z - o.z, q = Math.hypot(ox, oz), m = e.r + o.r; if (q < m && q > 0.01 && Math.abs(e.y - o.y) < 1) { e.vx += ox / q * 9 * dt; e.vz += oz / q * 9 * dt; } }
      if (want && e.st !== 'hop') { a.play(want === 'run' && e.type === 'x' && a.m.clips.charge ? 'charge' : want); face = e.dir; } else if (e.st === 'smoke' || e.st === 'light' || e.st === 'rest' && a.done && was === 'rest') a.play('idle');
      if (e.st === 'smoke' && !want && e.alert && see) face = to;
      e.puff -= dt; if (e.puff < 0) { e.puff = e.type === 'c' ? 0.16 : 0.3; a.mouth(tmp); if (T.vape) { if (!e.broke && !e.hid) FX.vapor(tmp.x, tmp.y + 0.05, tmp.z, e.s); } else FX.smoke(tmp.x, tmp.y + 0.05, tmp.z, 0.8 * e.s); if (e.type === 'c') for (const s of [1, -1]) FX.smoke(e.x + Math.cos(e.yaw) * 0.42 * e.s * s, e.y + e.h * 0.9, e.z - Math.sin(e.yaw) * 0.42 * e.s * s, 2.4, 0.5); if (e.fired) FX.spark(e.x, e.y + e.h * 0.7, e.z, 2); }
    }
    if (e.legal) { e.puff -= dt; if (e.puff < 0) { e.puff = 0.5; a.mouth(tmp); FX.smoke(tmp.x, tmp.y + 0.05, tmp.z, 0.8); } }
    if (face !== null) { let q = (face - e.yaw) % 6.283; if (q > 3.1416) q -= 6.283; if (q < -3.1416) q += 6.283; const v = T.back ? 1.5 : 9; e.yaw += clamp(q, -v * dt, v * dt); }
    draw(e, dt);
  }
  // 아무도 안 덤비면 먼 녀석들이 푸드덕 날아와 눈앞에 내린다
  function flyIn(dt) {
    if (den || les || X.on) return; if (Go.on === 'train' && pend.length === 0 && illegal() === 0) return;
    quiet = E.some(e => !e.legal && e.st !== 'dead' && (e.st === 'drop' || e.alert && e.see && dist(e) < 16)) ? 0 : quiet + dt; if (quiet < PR.quiet[S.stage] || S.time < 3) return; quiet = 0;
    for (const e of E.filter(o => !o.legal && !o.hide && !o.board && !o.T.boss && o.st !== 'dead' && o.st !== 'wind' && o.st !== 'daze' && o.st !== 'zap' && o.st !== 'beam' && o.st !== 'bub' && !o.hid && !H.globs.some(g => g.big && g.from === o)).sort((a, b) => dist(b) - dist(a)).slice(0, PR.fly[S.stage])) landBy(e);
  }
  // 보이는 곳에 내려앉는다. 자리가 없으면 false
  function landBy(e) {
    for (let i = 0; i < 30; i++) {
      const a = P.yaw + Math.PI + (R() - 0.5) * 1.6, q = 9 + R() * 4, x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q; if (x < 2.6 || x > G.SIZE[0] - 2.6 || z < 2.6 || z > G.SIZE[1] - 3 || inB(x, z, 0.7) || !Rd.inside(z)) continue;
      const y = W.floorAt(x, z, P.y + 2); if (Math.abs(y - P.y) > 1.3 || W.overlap(x, y + 0.5, z, 0.45, 1.3) >= 0 || !W.sees(x, y + 1.5, z, P.x, P.y + 1.4, P.z)) continue;
      FX.feathers(e.x, e.y + 1, e.z, 0, 0, 6); Object.assign(e, { x, z, y: y + 9, home: [x, z], st: 'drop', alert: true, cool: 0.4 + R() * 0.8, vx: 0, vy: 0, vz: 0, see: true, mv: 0 }); play('wings'); return true;
    } return false;
  }
  function idle(e, dt) {
    e.wt = (e.wt ?? R() * 3) - dt; if (e.wt < 0) { if (e.mv) { e.mv = 0; e.wt = (e.alert ? 0.5 : 1.5) + R() * (e.alert ? 1 : 3); } else { e.mv = e.T.v * (e.alert ? 1.6 : 1); e.wt = 0.8 + R() * 1.6; const hx = e.home[0] - e.x, hz = e.home[1] - e.z; e.dir = e.alert ? Math.atan2(P.x - e.x, P.z - e.z) + (R() < 0.5 ? 1.5 : -1.5) : Math.hypot(hx, hz) > 3 ? Math.atan2(hx, hz) : R() * 6.3; } }
  }
  function draw(e, dt) {
    e.gh = e.hid > 0 ? Math.min(0.94, e.gh + dt * 3) : Math.max(0, e.gh - dt * 5); e.a.u.gho.value = e.gh; e.a.u.zap.value = e.zp > 0 ? Math.sin(G.shared.time.value * 60 + e.home[0]) > -0.1 ? 1 : 0.4 : 0; if (e.zp > 0) e.yaw += (R() - 0.5) * 0.3;
    if (e.hid > 0) { e.a.mouth(tmp); const k = 0.75 + Math.sin(e.t * 11) * 0.25; const c = e.T.vape ? [0.1, 0.45, 1, 0.6, 0.9, 1] : [1, 0.3, 0.05, 1, 0.8, 0.4]; FX.p(tmp.x, tmp.y, tmp.z, 0, 0, 0, 0.14, 1.15 * k, c[0], c[1], c[2], 1, 1, 0, 0); FX.p(tmp.x, tmp.y, tmp.z, 0, 0, 0, 0.09, 0.24 * k, c[3], c[4], c[5], 1, 0, 0); if (R() < 0.12) FX.vapor(e.x + (R() - 0.5) * 0.8, e.y + R() * e.h, e.z + (R() - 0.5) * 0.8, 1.8, 0.3); }
    const a = e.a, m = a.mesh, g = 0.2 + G.STAGES[S.stage].glow;
    m.position.set(e.x, e.y, e.z); m.rotation.y = e.yaw; m.updateMatrixWorld(); a.step(dt);
    G.lightAt(e.x, e.z, lit); a.u.lit.value.set(lit[0] * 0.95 + g, lit[1] * 0.95 + g, lit[2] * 0.95 + g).multiplyScalar(G.shared.gain.value); a.u.sunK.value = G.sunK; a.u.flash.value.w = e.flash * 0.55; a.u.wet.value = e.wet; if (e.fired && !e.lit2) { e.lit2 = true; a.u.tint.value.set(e.tint[0] * 1.6, e.tint[1] * 0.95, e.tint[2] * 0.6); }
  }
  // 담배: 비둘기마다 흰 막대와 빨간 불
  const cigG = new THREE.CylinderGeometry(0.011, 0.011, 0.15, 5).rotateX(Math.PI / 2).translate(0, 0, 0.07), tipG = new THREE.SphereGeometry(0.017, 5, 4).translate(0, 0, 0.15);
  let cigI, tipI, haloI; const haloC = { tan: 0xff2010, d1: 0xff4a12, d2: 0xff2a3a, d3: 0x2f9bff, d4: 0xffa21a }; const tipC = new THREE.Color(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), YY = new V3(0, 1, 0), off = new THREE.Matrix4().makeScale(0, 0, 0);
  function drawCigs() {
    let i = 0; for (const e of E) { if (e.st === 'dead' || e.gone || i > 39) continue; e.a.mouth(tmp); qq.setFromAxisAngle(YY, e.yaw); const s = e.s; const hid = e.gh > 0.5; const fog = hid || den && tmp.distanceTo(eye) > den.vis * 0.7; mm.compose(tmp, qq, tmp2.set(fog ? 0 : s, fog ? 0 : s, s)); cigI.setMatrixAt(i, mm); cigI.setColorAt(i, tipC.set(e.T.vape ? 0x2a3440 : 0xffffff)); const far = Math.max(1, tmp.distanceTo(eye) / 5) * (hid ? 2.6 + Math.sin(e.t * 9) * 0.6 : e.T.vape ? 1.5 : 1) * (den ? 1 + Math.min(1, Math.max(0, tmp.distanceTo(eye) - 2) * 0.15) * (0.6 + Math.sin(S.time * 3 + e.home[0] * 5) * 0.35) : 1); mm.compose(tmp, qq, tmp2.set(s * far, s * far, s)); tipI.setColorAt(i, tipC.set(e.broke ? 0x333333 : e.T.tip2 || 0xff5a14)); tipI.setMatrixAt(i++, mm); }
    drawHalos();
    for (; i < 40; i++) { cigI.setMatrixAt(i, off); tipI.setMatrixAt(i, off); } cigI.instanceMatrix.needsUpdate = tipI.instanceMatrix.needsUpdate = true; if (tipI.instanceColor) tipI.instanceColor.needsUpdate = true; if (cigI.instanceColor) cigI.instanceColor.needsUpdate = true;
  }

  // 구구 소굴: 연기 너머로 번지는 담뱃불. 종류마다 색과 크기가 다르고, 뿜기 직전에 확 밝아진다
  function drawHalos() {
    haloI.visible = !!den && !den.open; if (!haloI.visible) return; let i = 0; const m = Math.min(1, den.smoke * 2);
    for (const e of E) {
      if (e.st === 'dead' || e.gone || i > 39 || e.broke) continue; e.a.mouth(tmp); const d = tmp.distanceTo(eye), hot = e.st === 'wind', draw = 0.8 + 0.2 * Math.sin(S.time * 2.6 + e.home[0] * 5 + e.home[1]), far = clamp((d - 1.5) / 4, 0.25, 1), k = m * far * (hot ? 1.7 : draw), s = (0.34 + d * 0.042) * (e.T.boss ? 1.4 + clamp(d - 3, 0, 3) * 0.4 : e.type === 'd4' ? 1.7 : e.type === 'd2' ? 0.8 : 1) * (hot ? 1.5 : 1);
      if (k < 0.02) continue; mm.compose(tmp, cam.quaternion, tmp2.set(s, s, s)); haloI.setMatrixAt(i, mm); tipC.set(hot ? 0xffd23a : haloC[e.type] || 0xff4a12).multiplyScalar(k); haloI.setColorAt(i++, tipC);
    }
    haloI.count = i; haloI.instanceMatrix.needsUpdate = true; if (haloI.instanceColor) haloI.instanceColor.needsUpdate = true;
  }
  function haloInit() {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.14, '#ddd'); q.addColorStop(0.3, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter;
    haloI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 40); haloI.frustumCulled = false; haloI.renderOrder = 9; haloI.setColorAt(0, tipC); scene.add(haloI);
  }
  // 불빛이 보이는 데까지는 겨눌 수 있다
  const sight = () => Math.max(den.vis, 13);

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
  // 위아래 시선(I.free)이 기본이다. 겨눈 높이로 나가되, 손가락은 위아래가 반쯤 어긋나도 맞은 것으로 쳐 준다. '조준 좌우만'이면 둠처럼 위아래는 저절로 맞춘다. 머리 위로 떨어지는 꽁초는 꽁초를 노린다
  const seen = (x, y, z, d) => W.ray(eye.x, eye.y, eye.z, x, y, z, d).i < 0;   // 벽에 가리지 않았나
  function assist(w) {
    let best = null, be = 1; const fl = Math.hypot(fwd.x, fwd.z) || 1, hx = fwd.x / fl, hz = fwd.z / fl, fp = Math.asin(clamp(fwd.y, -1, 1)), on = (x, y, z, l, c) => (x * hx + z * hz) / l > c && (!I.free || Math.abs(Math.atan2(y, l) - fp) < (I.touch ? 0.6 : 0.17));   // on: 날아오는 것, 바닥의 침을 겨눴나. 손가락은 위아래를 넉넉히 봐준다
    if (!w.cone) for (const o of [...H.butts, ...H.globs]) { if (o.back || o.big === undefined && !o.mk) continue; const q = o.m.position, x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z, l = Math.hypot(x, z) || 1, d = Math.hypot(x, y, z); if (d < 8 && W.ray(eye.x, eye.y, eye.z, x / d, y / d, z / d, d).i < 0 && on(x, y, z, l, 0.99) && !legalNear(x, z, w)) return [x / d, y / d, z / d, null, d]; }
    for (const e of E) {
      if (e.legal || e.hide || e.st === 'dead' || e.gone || den && dist(e) > sight()) continue; const px = e.x - eye.x, pz = e.z - eye.z, l = Math.hypot(px, pz) || 0.01, at = l < 4.5 ? [0.86, 0.6, 0.35] : [0.62, 0.86, 0.95, 0.4], off = I.free ? (Math.atan2(clamp(eye.y + fwd.y / fl * l, e.y + e.h * 0.35, e.y + e.h * 0.92) - eye.y, l) - fp) * (I.touch ? 0.5 : 1) : 0;
      // 난간이나 낮은 벽에 가리면 보이는 곳을 찾아 맞힌다
      for (const q of at) {
        const py = e.y + e.h * q - eye.y, d = Math.hypot(px, py, pz);
        if (d > rng(w) || Math.abs(py) > l * 2.4) continue; let c = Math.acos(clamp((px * hx + pz * hz) / l, -1, 1)); if (I.free) c = Math.hypot(c * fl, off); if (c > 0.45) break; const er = c / Math.max(w.cone ? w.cone * 0.7 : I.touch ? 0.085 : 0.03, Math.atan((I.touch ? 0.6 : 0.42) * e.s / l)) + l * 0.004 + (e.hid > 0 ? 0.35 : 0) + Ar.skip(w, e);
        if (er >= be) break; if (seen(px / d, py / d, pz / d, d)) { if (!legalNear(px, pz, w)) { be = er; best = [px / d, py / d, pz / d, e, d]; } break; }
      }
    }
    // 비둘기가 없으면 날아오는 도넛이나 바닥 불씨를 노린다
    if (!best) { let bd = Math.min(7, w.range); for (const o of [...H.rings, ...H.clouds]) { if (o.back || o.dead || o.col === 'pink' && !w.cone) continue; const q = o.m.position, r = o.hp === undefined || H.rings.includes(o), x = (r ? q.x : o.x) - eye.x, y = (r ? q.y : o.y + 0.7) - eye.y, z = (r ? q.z : o.z) - eye.z, l = Math.hypot(x, z) || 1, d = Math.hypot(x, y, z); if (d < bd && on(x, y, z, l, 0.985) && W.ray(eye.x, eye.y, eye.z, x / d, y / d, z / d, d).i < 0 && !legalNear(x, z, w)) { bd = d; best = [x / d, y / d, z / d, null, d]; } } }
    if (!best) { let bd = Math.min(6, w.range); for (const c of H.spits) { const x = c.x - eye.x, y = c.y + 0.05 - eye.y, z = c.z - eye.z, l = Math.hypot(x, z) || 1, d = Math.hypot(x, y, z); if (d < bd && on(x, y, z, l, l < 1.5 ? 0.8 : 0.95) && W.ray(eye.x, eye.y, eye.z, x / d, y / d, z / d, d - 0.12).i < 0 && !legalNear(x, z, w)) { bd = d; best = [x / d, y / d, z / d, null, d, true]; } } }
    return best;
  }
  // 자동 발사: 조준선에 비둘기나 날아오는 연기가 잠깐 머물면 쏜다. 부스 손님이 맞을 자리면 쏘지 않는다
  let autoT = 0, autoN = 0;
  function autoAim(w, a) {
    if (w.odd) { const q = Ar.auto(w, a); if (q !== undefined) return q; }
    const far = w.far || (w.cone ? 9 : w.id === 'pump' ? 15 : 25); let on = !!a && a[4] < far && (!w.can || !!a[3]) && (!a[5] || S.water > 35);   // 소화기는 아까우니 비둘기에게만(새 물총은 Ar.auto)
    const safe = on && !w.cone && a[3] && (w.n > 1 || w.spread * a[4] < a[3].r * 0.8), v = a || [fwd.x, fwd.y, fwd.z];
    if (aimW === 'no') { autoT = 0; return false; }
    if (!on && I.free && !w.can) for (const o of [...H.rings, ...H.butts, ...H.globs.filter(g => g.big)]) { if (o.back) continue; const q = o.m.position, x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z, d = Math.hypot(x, y, z) || 1; if (d < 7 && (x * fwd.x + y * fwd.y + z * fwd.z) / d > 0.985 && seen(x / d, y / d, z / d, d)) { on = true; break; } }
    if (!safe) for (const e of E) if (e.legal) { const x = e.x - eye.x, y = e.y + 1 - eye.y, z = e.z - eye.z, d = Math.hypot(x, y, z) || 1; if (d < w.range && (x * v[0] + y * v[1] + z * v[2]) / d > Math.cos((w.cone ? 0.12 : w.spread) + 0.6 / d) && W.ray(eye.x, eye.y, eye.z, x / d, y / d, z / d, d).i < 0) { autoT = 0; return false; } }
    return on;
  }
  function fire(w) {
    I.shot();
    cd = w.cd; lastFire = 0; pumpT = 0; if (w.can) S.ext = Math.max(0, S.ext - w.cost); else if (!w.odd) S.water = Math.max(0, S.water - w.cost);
    if (S.time > noiseT) { noiseT = S.time + 0.5; for (const e of E) if (!e.legal && !e.alert && !e.hide && e.wk === undefined && dist(e) < PR.wake[S.stage]) e.wk = 0.3 + R() * 0.9; } S.shots++; if (w.id === 'pump') { play('pump'); buzz(18); } else if (!w.odd) play(w.id, Gd.sp);
    rec.vz += w.kick[0] * 26; rec.vr += w.kick[1] * 26; rec.vp += w.kick[2] * 26; rec.roll += (R() - 0.5) * w.kick[1] * 0.16; shake = Math.max(shake, w.kick[2] * 6);
    const mz = w.side ? armsC.muzzle(guns[S.w]) : tmp2.copy(eye).addScaledVector(fwd, 0.9).addScaledVector(right, 0.02).addScaledVector(up, -0.24).clone();
    G.shared.dl.value[0].set(mz.x + fwd.x, mz.y, mz.z + fwd.z, 6); flashV = w.id === 'pump' ? 0.8 : 0.35;
    for (let i = 0; i < (w.id === 'pump' ? 9 : 2); i++) FX.p(mz.x, mz.y, mz.z, fwd.x * 5 + (R() - 0.5) * 3 + P.vx, fwd.y * 5 + (R() - 0.3) * 2.5, fwd.z * 5 + (R() - 0.5) * 3 + P.vz, 0.22, 0.022, 0.75, 0.96, 1);
    const lock = assist(w);
    // 머리는 일부러 겨눴을 때만 세게 친다. 앞을 그대로 보면 눈높이가 비둘기 머리에 닿아, 그냥 두면 모두 머리에 맞아 물총이 1.5배쯤 세진다. 그래서 눈높이 둘레는 머리로 안 보고(키가 작은 놈은 그 아래, 나머지는 그 위만 머리), '조준 좌우만'처럼 몸에 맞힌다
    const hit0 = I.free && trace(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z, rng(w)), he = hit0 && hit0.e, lv = he && eye.y - he.y, y0 = he && lv + fwd.y * hit0.t, top = !!he && (he.h * 0.9 < lv - 0.06 ? y0 > he.h * 0.84 && y0 < lv - 0.06 : y0 > Math.max(he.h * 0.76, lv + 0.06)), body = !!lock && (!he || lock[3] === he && !top);
    if (w.odd) return Ar.fire(w, mz, top && lock && lock[3] === he ? [fwd.x, fwd.y, fwd.z, he, lock[4]] : lock);
    let ax = fwd.x, ay = fwd.y, az = fwd.z; if (body) [ax, ay, az] = lock;
    if (w.cone) { const wide = Sw.on ? Sw.rule.can : w.cone;   // 구구 소굴에서는 방 한쪽을 통째로 쓸 만큼 넓게 퍼진다
      jet(mz, ax, ay, az, w.range); rollShoot(ax, ay, az, Math.min(w.range, jetL + 0.6), 0.95); G.gear.shoot(eye, ax, ay, az, Math.min(w.range, jetL), 0.8);
      for (const e of [...E]) { if (e.st === 'dead' || e.legal && lock && lock[3]) continue; const px = e.x - eye.x, py = e.y + e.h * 0.6 - eye.y, pz = e.z - eye.z, d = Math.hypot(px, py, pz); if (d > w.range || (Sw.on ? (px * ax + pz * az) / (Math.hypot(px, pz) * Math.hypot(ax, az) || 1) : (px * ax + py * ay + pz * az) / d) < Math.cos(e.legal ? 0.12 : wide) || W.ray(eye.x, eye.y, eye.z, px / d, py / d, pz / d, d).i >= 0) continue; hurt(e, w.dmg * (e.T.boss || e.T.mini ? w.weak : 1) * (1 - 0.45 * clamp((d - 5) / (w.range - 5), 0, 1)), px / d, 0, pz / d, w.knock, e.x - px / d * 0.3, e.y + e.h * 0.65, e.z - pz / d * 0.3, false); if (R() < 0.3) play('splat'); if (mode !== 'play') return; }
      H.cone(eye, tmp2.set(ax, ay, az), w.range, Math.cos(wide)); if (S.ext <= 0) dropCan(); return;
    }
    let slap = false, crit = false, splat = false; const got = new Map();
    for (let i = 0; i < w.n; i++) {
      const s = i ? w.spread : w.spread * 0.2, u = R() * 6.283, v = Math.sqrt(R()) * s; let dx = ax + (right.x * Math.cos(u) + up.x * Math.sin(u)) * v, dy = ay + (right.y * Math.cos(u) + up.y * Math.sin(u)) * v, dz = az + (right.z * Math.cos(u) + up.z * Math.sin(u)) * v; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const wall = W.ray(eye.x, eye.y, eye.z, dx, dy, dz, rng(w)), wt = wall.t, wi = wall.i, nx = wall.nx, ny = wall.ny, nz = wall.nz, h = trace(eye.x, eye.y, eye.z, dx, dy, dz, wt), t = h ? h.t : wt, x = eye.x + dx * t, y = eye.y + dy * t, z = eye.z + dz * t;
      if (w.lux) Gd.shot(mz, x, y, z); else FX.tracer(mz, tmp.set(x, y, z), w.thick);
      H.shoot(eye, dx, dy, dz, t, w.n > 1 ? 1 : 1.6); rollShoot(dx, dy, dz, wt + 0.6, w.n > 1 ? 0.62 : 0.85); G.gear.shoot(eye, dx, dy, dz, wt, w.n > 1 ? 0.3 : 1);
      if (h) { const g = got.get(h.e) || { n: 0, head: 0, x, y, z }; const hd = h.head && (!I.free || body || top); g.n++; if (hd) g.head++; got.set(h.e, g); slap = true; crit = crit || hd; }
      else if (wi >= 0) { FX.splash(x, y, z, nx, ny, nz, w.n > 1 ? 5 : 7, w.n > 1 ? 1 : 0.8); if (!W.solid[wi].glass && !W.solid[wi].hidden) FX.wet(x, y, z, nx, ny, nz, w.n > 1 ? 0.26 + R() * 0.24 : 0.28); splat = true; }
    }
    for (const [e, g] of got) if (!(e.legal && w.n > 1 && g.n < 4)) hurt(e, w.dmg * g.n, ax, ay, az, w.knock * (w.n > 1 ? 0.35 + 0.65 * g.n / w.n : 1), g.x, g.y, g.z, g.head * 2 > g.n);
    if (crit) play('crit'); else if (slap) play('slap'); if (splat && !slap) play('splat');
  }
  // 물이 바닥나면 총 끝에서 찔끔찔끔 떨어지기만 한다. 남은 몇 방울까지 새어 나와 통이 텅 빈다
  function dribble() {
    emptyT = 0.13; if (!WEAPONS.some((w, i) => can(i) && !single(w) && i !== S.w && S.water >= w.cost)) S.water = Math.max(0, S.water - 0.7);   // 다른 총으로는 아직 쏠 수 있는 물이면 흘려 버리지 않는다
    if (dryT <= 0) { play('empty'); buzz(25); } if (dryT % 3 === 0) play('drip'); dryT++; rec.vz += 0.25;
    G.tank.leak(guns[S.w], 3);
  }
  // 소화기: 물기둥(FX.jet)에 부풀어 오르는 물거품, 흩날리는 방울, 부딪힌 자리의 물보라를 얹는다
  const jetD = new V3(0, 0, -1), jetP = new V3(), jetAt = new V3(); let jetL = 6;
  function jet(m, ax, ay, az, range) {
    jetD.set(ax, ay, az); jetL = W.ray(eye.x, eye.y, eye.z, ax, ay, az, range).t;
    for (let i = 0; i < (Sw.on ? 8 : 5); i++) {
      const v = Math.sqrt(R()) * 0.22, u = R() * 6.283, a = Math.cos(u) * v * (Sw.on ? 2.8 : 1), b = Math.sin(u) * v * 0.7; let dx = ax + right.x * a + up.x * b, dy = ay + right.y * a + up.y * b, dz = az + right.z * a + up.z * b; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const h = W.ray(eye.x, eye.y, eye.z, dx, dy, dz, range), t = h.t, x = eye.x + dx * t, y = eye.y + dy * t, z = eye.z + dz * t;
      FX.foam(m.x, m.y, m.z, dx, dy, dz, t);
      if (h.i >= 0 && i % 2) { FX.splash(x, y, z, h.nx, h.ny, h.nz, 5, t < 4 ? 0.6 : 1.2); FX.spray(x, y, z, h.nx, h.ny, h.nz); if (!W.solid[h.i].glass && !W.solid[h.i].hidden) FX.wet(x, y, z, h.nx, h.ny, h.nz, 0.5 + R() * 0.5); }
    }
    for (let i = 0; i < 2; i++) FX.p(m.x, m.y, m.z, ax * 3 + (R() - 0.5) * 2, ay * 3 + (R() - 0.3) * 2, az * 3 + (R() - 0.5) * 2, 0.2, 0.1, 0.9, 0.98, 1, 0.4, 1, 0, 1.6);
  }
  // 다 쓴 일회용은 던져 버린다. 소화기는 쓰던 총으로, 새 물총은 기본 물총으로 돌아간다
  let cans = [];
  function dropCan(i = 2) {
    const w = WEAPONS[i]; S.owned[i] = false; S.left[i] = 0; S.w = nextW = w.can && can(preW) ? preW : baseGun(); swapT = 0.15; I.fire = false; autoT = 0; cd = 0.35; const a = new G.Actor(w.id); a.mesh.scale.setScalar(1.1); if (w.odd) rack(); a.mesh.position.copy(eye).addScaledVector(fwd, 0.7).addScaledVector(up, -0.3); scene.add(a.mesh); cans.push({ a, vx: right.x * 3.2 + fwd.x * 3, vy: 3.4, vz: right.z * 3.2 + fwd.z * 3, t: 0, n: 0 });
    play('throw'); toast(w.can ? '소화기를 다 뿜었다!' : '다 썼다! ' + (S.w === GAT ? '기관총' : S.w === 1 ? '연발 소총' : '기본 물총') + '으로', 'info', 1.4);
  }
  function stepCans(dt) {
    for (const c of cans) { const p = c.a.mesh.position; c.t += dt; c.vy -= 14 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.a.mesh.rotation.x += dt * 9 * (c.n ? 0.4 : 1); c.a.mesh.rotation.z += dt * 5 * (c.n ? 0.3 : 1); const f = W.floorAt(p.x, p.z, p.y + 0.6) + 0.12; if (p.y < f && c.vy < 0 && f > -5) { p.y = f; c.vy *= -0.4; c.vx *= 0.5; c.vz *= 0.5; if (c.n++ < 2) play('clang'); } G.lightAt(p.x, p.z, lit); c.a.u.lit.value.set(lit[0] + 0.25, lit[1] + 0.25, lit[2] + 0.25); if (c.t > 2.4) { c.a.free(); c.gone = true; } } cans = cans.filter(c => !c.gone);
    stepOdds(dt);
  }
  // 맵에서 줍는 일회용(새 물총 셋과 소화기)은 종류마다 따로 센다. 몇 초에 하나꼴인지는 단계마다 다르다(cast.js의 G.DROPS). 단계가 시작되고 곧 하나는 꼭 나오고, 한꺼번에 둘까지 놓인다
  const ODD = { max: 2, first: 7, gap: 5 }; let oddQ = [], oddT = 0, oddLast = null, drop = null;
  function dropReset(D) {
    drop = D; oddT = 0; oddLast = null; oddQ = D ? [3, 5, 4, 2].map(i => ({ i, t: 8 + D[i] * R() })) : []; const f = oddQ.filter(q => !S.owned[q.i]); if (f.length) f.reduce((a, b) => b.t < a.t ? b : a).t = ODD.first;
    bombT = D ? D.bomb * 0.4 : 1e9; spkT = D ? 5 + D.spk * R() : 1e9;
  }
  function stepOdds(dt) {
    if (les || tip || !drop) return; if (Rd.on) items = items.filter(i => Rd.inside(i.at[2]) || i.at[2] < P.z || (i.a.free(), oddQ.find(q => WEAPONS[q.i].id === i.kind).t = 0, false));   // 연기 벽이 지나간 것은 앞쪽에 다시 나온다
    oddT -= dt; const free = oddQ.filter(q => guns[q.i] && !S.owned[q.i] && !items.some(i => i.kind === WEAPONS[q.i].id)); for (const q of free) q.t -= dt;
    if (items.length >= ODD.max || oddT > 0 || !free.length) return; const n = free.reduce((a, b) => b.t < a.t ? b : a); if (n.t > 0) return;
    let q = null; for (let k = 0; k < 6; k++) { const t = freeSpot(oddLast); if (t && !items.some(o => Math.hypot(o.at[0] - t[0], o.at[2] - t[1]) < 2.5)) q = q && facingAt(q) >= facingAt(t) ? q : t; } if (!q) return void (oddT = 1);
    oddLast = q; oddT = ODD.gap; n.t = drop[n.i] * (0.7 + R() * 0.6); item(WEAPONS[n.i].id, [q[0], W.floorAt(...q), q[1]]); A.at(q[0], q[1], 'pick'); if (n.i === 2) tell('ext0', '빨간 소화기가 나타났다! 한 통이지만 아주 세다');
  }
  const oddLoad = () => Promise.all([Ar.load([3, 4, 5]), Ar.spkLoad().then(() => { spkOn = true; })]);   // 줍는 것들의 모양. 여러 번 불러도 한 번만 연다
  const facingAt = q => { const x = q[0] - P.x, z = q[1] - P.z; return (-Math.sin(P.yaw) * x - Math.cos(P.yaw) * z) / (Math.hypot(x, z) || 1); };   // 보고 있는 쪽이면 1
  let flashV = 0, hitKind = '';
  let mopC = MOP;   // 지금 휘두르는 법. 구구 소굴에서만 떼를 쓸어버리는 것으로 바뀐다(swarm.js)
  function swing() { mopC = Sw.on ? Sw.swing() : MOP; mopT = 0; mopHit = false; play('swing'); if (ungoo()) play('wipe'); if (!Sw.on) buzz(12); rec.vr += 1.2; }
  function mop() {
    mopHit = true; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), M = mopC; let n = 0;
    for (const e of [...E]) { if (e.legal || e.st === 'dead' || e.gone) continue; const px = e.x - P.x, pz = e.z - P.z, d = Math.hypot(px, pz) || 0.01, py = e.y + e.h * 0.5 - (P.y + 1); if (d - e.r > M.range || Math.abs(py) > 1.6 + e.h * 0.5 || (px * fx + pz * fz) / d < M.cos || W.ray(P.x, P.y + 1.2, P.z, px / d, 0, pz / d, d).i >= 0) continue; n++; hurt(e, M.dmg * (Sw.on && e.T.boss ? 0.45 : 1), px / d, 0, pz / d, M.knock, e.x - px / d * e.r, P.y + 1.2, e.z - pz / d * e.r, false, true); }
    H.wipe(P.x, P.y, P.z, fx, fz, M.range + 0.6); if (Sw.on) slowT = Math.max(slowT, Sw.hits(n)); const back = H.cone(eye, fwd, M.reach, M.spin ? -1 : 0.2, true); if (back) { if (!Sw.on) pop(tmp.copy(eye).addScaledVector(fwd, 2), '되받아치기!', true); play('bonk'); }
    if (rollNear(P.x, P.z, 1.5, 7, 0.5, fx, fz)) { play('bonk'); buzz(30); }
    if (n) { play('slap'); play('bonk'); buzz(40); shake = Math.max(shake, 0.4); slowT = Math.max(slowT, 0.05); } const sw = Sw.on ? 0 : 12; for (let i = 0; i < sw; i++) { const a = P.yaw + Math.PI + (i / (sw - 1) - 0.5) * 1.8; FX.p(P.x + Math.sin(a) * 1.6, P.y + 1.1 + R() * 0.3, P.z + Math.cos(a) * 1.6, Math.sin(a) * 4, 1 + R() * 2, Math.cos(a) * 4, 0.35, 0.05, 0.75, 0.93, 1); }
  }
  // can: 지금 쓸 수 있는 총
  // preW: 쓰던 총, baseW: 마지막으로 쓴 기본 물총
  let preW = 0, baseW = 0; const can = i => !!S.owned[i] && !!guns[i], baseGun = () => [baseW, GAT, 1].find(can) ?? 0, take = i => { if (!WEAPONS[S.w].can) preW = S.w; if (!single(WEAPONS[S.w])) baseW = S.w; nextW = i; swapT = 0; };
  G.setWeapon = i => { if (Gr.peeking() || !can(i) || i === S.w || swapT < 0.2) return; backW = -1; take(i); play('swap'); toast(WEAPONS[i].name, 'info', 0.9); rack(); };
  let backW = -1;   // 새 총을 막 주웠으면 첫 톡은 쓰던 총으로 돌아간다
  G.nextWeapon = (d = 1) => { if (Gr.peeking()) return; if (tip && nextW !== 1) return G.setWeapon(1); if (backW >= 0 && backW !== S.w && can(backW)) return G.setWeapon(backW); const n = WEAPONS.length; if (WEAPONS.filter((_, i) => can(i)).length < 2) return toast('아직 물총이 하나입니다', 'info', 1.6); let i = S.w; do i = (i + d + n) % n; while (!can(i)); G.setWeapon(i); };
  // 총이 셋보다 많으면 바꿀 때 가진 총을 잠깐 늘어놓는다. 톡 치면 바로 그 총으로 바뀐다
  // 단추는 한 번만 만들어 다시 쓴다. 다시 만들면 그 위에서 걷기 시작한 손가락의 신호가 끊겨, 손을 떼도 계속 걷는다
  let rackT = 0, rackL = ''; const rackB = [];
  function rack() {
    const L = WEAPONS.map((_, i) => i).filter(can), box = $('rack'); if (L.length < 3) { rackT = 0; show('rack', 'cls', ''); return; } rackT = I.touch ? 2.6 : 1.5; if (sayN > 0) sayN = 0.01;
    if (!rackB.length) { box.innerHTML = '<div></div><div></div>'; WEAPONS.forEach((_, i) => { const b = rackB[i] = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.dataset.w = i; b.innerHTML = '<i class="w' + i + '"></i><small>' + (i + 1) + '</small>'; }); }
    if (rackL !== (rackL = L.join())) { const h = Math.ceil(L.length / 2); L.forEach((i, k) => box.children[+(k >= h)].append(rackB[i])); rackB.forEach((b, i) => { b.style.display = L.includes(i) ? '' : 'none'; }); }
    rackB.forEach((b, i) => { b.className = i === nextW ? 'on' : ''; }); show('rack', 'cls', L.length > 5 ? 'on many' : 'on');
  }
  let buzT = 0, buzN = 0; const buzz = p => { const n = [].concat(p).reduce((a, b) => a + b), t = performance.now(); if (t < buzT && n < buzN) return; buzT = t + n; buzN = n; try { navigator.vibrate && I.touch && navigator.vibrate(p); } catch (e) { /* 진동 없는 기기 */ } };

  // ---------- 아이템 ----------
  function item(kind, at) { const a = new G.Actor(kind); if (Ar.is(kind)) Ar.dress(a, kind, false), beacon(a, at); a.mesh.position.set(...at); a.mesh.scale.setScalar(1.35); scene.add(a.mesh); items.push({ kind, a, at }); }
  // 충전식 물총은 맵에 나오지 않고 단계를 시작할 때 준다(2027-01-02 DY). 1단계는 기본 물총만, 2단계부터 연발 소총을 더 주고, 보너스 단계(special)에서 소총이 소나기 기관총으로 바뀐다
  const MAIN = i => { if (G.STAGES[i].snipe) return 1; const o = G.ORDER, k = o.indexOf(i), b = o.findIndex(q => G.STAGES[q].special); return b >= 0 && (k < 0 || k >= b) ? GAT : k ? 1 : 0; };   // 기본 물총 말고 이 단계에서 주는 총. 0이면 없다
  // 보너스 단계를 시작하고 잠깐 뒤, 들고 있던 소총이 기관총으로 바뀐다
  let upT = 0; function stepUp(dt) { if (upT > 0 && (upT -= dt) <= 0) { S.owned[1] = false; S.owned[GAT] = true; take(GAT); Gd.sp = 1; S.water = 100; play('gift'); flashV = 1; buzz([30, 30, 90]); toast('소총 업그레이드! ' + Gd.W.name, 'good', 3); } }
  // 새 물총은 빛기둥 아래 떠 있다
  let haloM = null; const haloG = [new THREE.RingGeometry(0.72, 0.95, 32).rotateX(-Math.PI / 2).translate(0, 0.05, 0), new THREE.CylinderGeometry(0.8, 0.8, 1, 24, 1, true).translate(0, 0.5, 0)];
  function beacon(a, at) {
    const g = new THREE.Group(), M = haloM ??= [0, 1].map(k => new THREE.ShaderMaterial({ uniforms: { time: G.shared.time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP,vN,vE; void main(){ vP=position; vN=normalMatrix*normal; vec4 e=modelViewMatrix*vec4(position,1.); vE=-e.xyz; gl_Position=projectionMatrix*e; }', fragmentShader: k ? 'varying vec3 vP,vN,vE; void main(){ float f=abs(dot(normalize(vN),normalize(vE))); gl_FragColor=vec4(vec3(1.,.84,.3)*f*f*pow(1.-vP.y,1.7)*.34,1.); }' : 'uniform float time; varying vec3 vP; void main(){ gl_FragColor=vec4(vec3(1.,.84,.3)*(.65+.35*sin(time*6.)),1.); }' }));   // 한 번 만들어 계속 쓴다(떨어질 때마다 새로 만들면 그때마다 멈칫한다)
    M.forEach((m, k) => { const o = new THREE.Mesh(haloG[k], m); if (k) o.scale.y = 3.4; o.renderOrder = 5; g.add(o); }); g.position.set(...at); scene.add(g); const f = a.free; a.glow = g; a.free = () => { g.removeFromParent(); f.call(a); };
  }
  const met = [];   // 이미 이름을 알려 준 새 물총
  function stepItems(dt) {
    for (const it of items) {
      if (it.gone) continue; it.a.step(dt); it.a.mesh.rotation.y += dt * 2; it.a.mesh.position.y = it.at[1] + 0.75 + Math.sin(S.time * 3) * 0.08; G.lightAt(it.at[0], it.at[2], lit); it.a.u.lit.value.set(lit[0] + 0.35, lit[1] + 0.35, lit[2] + 0.35); if (it.a.jug) { it.a.jug.light(lit); it.a.jug.set(1, 0, 0, 0, 0, dt); } if (it.a.kids) { Ar.light(it.a); it.a.glow.scale.setScalar(1 + Math.sin(S.time * 5) * 0.06); }
      if (Math.hypot(P.x - it.at[0], P.z - it.at[2]) < 1.1 && Math.abs(P.y - it.at[1]) < 1.4) {
        { const i = WEAPONS.findIndex(w => w.id === it.kind); if (!guns[i]) continue; if (single(WEAPONS[i])) { if (S.owned[i] && S.left[i] > 95) continue; S.left[i] = 100; } S.owned[i] = true; if (i !== S.w) take(i); if (WEAPONS[i].odd) { backW = preW; if (rackT > 0) rack(); if (met[i]) toast(WEAPONS[i].name + ' 획득!', 'good', 2); else card(WEAPONS[i].name, WEAPONS[i].line); met[i] = true; buzz([30, 30, 60]); } else if (!Sw.on || Sw.can++ < 1) toast(i === 2 ? '소화기 획득!' : WEAPONS[i].name + ' 획득!' + (I.touch && !les ? ' 총을 톡 누르면 바뀐다' : ''), 'good', I.touch ? 3.2 : 2); }
        play('pick'); it.a.free(); it.gone = true;
      }
    } items = items.filter(i => !i.gone);
  }

  // ---------- 소화전 ----------
  // 다가가면 물이 얼마 남았든 바로 가득 채워진다. 한 번 채워 준 소화전은 땅속으로 들어가고, 잠시 뒤 떨어진 다른 자리에 새로 솟는다
  let hyd = [], hydT = [], hydLast = null, hydTold = false, streamT = 0;
  function hydBuild(m) {
    m.hyd = m.HYDRANTS.map(at => {
      const a = new G.Actor('hydrant'), mat = G.fogMat(new THREE.MeshBasicMaterial({ map: G.TEX.hydrantpad })), pad = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8).rotateX(-Math.PI / 2), mat);
      a.mesh.position.set(...at); pad.position.set(at[0], at[1] + 0.025, at[2]); m.group.add(a.mesh, pad); props.push({ a, m: m.name, at: [at[0], at[2]], mat }); const h = { at, a, pad }; hydSet(h, false); return h;
    });
  }
  function hydSet(h, on) { h.on = on; h.s = +on; h.run = false; hydShow(h); }
  function hydShow(h) { h.a.mesh.visible = h.pad.visible = h.s > 0.02; h.a.mesh.scale.set(1, Math.max(0.02, h.s), 1); h.pad.scale.setScalar(Math.max(0.02, h.s)); }
  const hydD = h => Math.hypot(h.at[0] - P.x, h.at[2] - P.z), hydOff = () => { hydT = []; for (const h of hyd) hydSet(h, false); };
  function hydRise() {
    const free = hyd.filter(h => !h.on && Rd.inside(h.at[2])), off = free.length > 1 ? free.filter(h => h !== hydLast) : Rd.on ? free : [], ok = off.filter(h => hydD(h) > (Rd.on ? 5 : 10) && !hyd.some(o => o.on && Math.hypot(o.at[0] - h.at[0], o.at[2] - h.at[2]) < 9)), h = ok.length ? ok[R() * ok.length | 0] : off.sort((a, b) => hydD(b) - hydD(a))[0]; if (!h) { if (Rd.on) hydT.push(1); return; }
    h.on = true; h.run = false;
  }
  // 모자란 만큼 켠다: 늘 두 곳
  function hydFillUp() { for (let n = hyd.filter(h => h.on).length + hydT.length; n < 2; n++) hydRise(); }
  // 첫 단계는 현관에서 바로 보이는 첫 자리를 늘 켜고 시작한다
  function hydReset() { hyd = G.MAPS[G.MAP].hyd; hydOff(); hydLast = null; if (S.stage === G.ORDER[0]) hyd[0].on = true; hydFillUp(); for (const h of hyd) { h.s = +h.on; hydShow(h); } }
  // 오프닝이나 튜토리얼 뒤에는 조금 있다가 솟는다
  function hydStart() { hydReset(); for (const h of hyd) if (h.on) { h.s = -1.5; hydShow(h); } }
  function hydGone(h) { h.on = h.run = false; hydLast = h; hydT.push(REGEN); play('full'); FX.splash(h.at[0], h.at[1] + 0.5, h.at[2], 0, 1, 0, 12, 1); toast((single(WEAPONS[S.w]) ? '물총에 ' : '') + (hydTold ? '물 가득!' : '물 가득! 소화전이 옮겨 간다'), 'info', hydTold ? 0.9 : 2.2); hydTold = true; }
  // 소화전에서 총의 통으로 물줄기가 건너온다
  function stream(h, dt) {
    for (streamT += dt; streamT > 0; streamT -= 0.014) { const g = tmp.copy(eye).addScaledVector(fwd, 0.62).addScaledVector(up, single(WEAPONS[S.w]) ? -0.7 : -0.2), dx = P.x - h.at[0], dz = P.z - h.at[2], l = Math.hypot(dx, dz) || 1, x = h.at[0] + dx / l * 0.26, y = h.at[1] + 0.55, z = h.at[2] + dz / l * 0.26, T = 0.24 + 0.07 * l, j = () => (R() - 0.5) * 0.22, w = R() < 0.6; FX.p(x, y, z, (g.x - x) / T + j(), (g.y - y) / T + 4.5 * T + j(), (g.z - z) / T + j(), T, 0.05 + R() * 0.05, w ? 0.95 : 0.4, w ? 1 : 0.82, 1, 0.95, 0, 9); }
  }
  // 채우는 중이면 그 소화전
  function stepHyd(dt) {
    if (Rd.on && !X.on) for (const h of hyd) if (h.on && h.at[2] > Rd.wall) { h.on = h.run = false; hydT.push(0.4); }   // 연기에 먹힌 소화전은 앞쪽으로 옮겨 간다
    let fill = null; for (const h of hyd) {
      if (h.on) { h.run = hydD(h) < REACH && Math.abs(h.at[1] - P.y) < 1.2 && S.water < (h.run ? 100 : 97); if (h.run) { S.water = Math.min(100, S.water + FILL * dt); fill = h; if (S.water > 99.9) { S.water = 100; hydGone(h); } } }
      if (h.s !== +h.on) { const v = h.s; h.s = h.on ? Math.min(1, h.s + dt * 2.5) : Math.max(0, h.s - dt * 3); hydShow(h); if (v <= 0 && h.s > 0 && hydD(h) < 14) { play('wash'); FX.splash(h.at[0], h.at[1] + 0.3, h.at[2], 0, 1, 0, 14, 1); } }
    }
    for (let i = hydT.length; i--;) if ((hydT[i] -= dt) <= 0) { hydT.splice(i, 1); hydRise(); }
    if (fill) stream(fill, dt); return fill;
  }
  // 사람도 비둘기도 소화전을 뚫고 지나가지 않고 옆으로 미끄러진다
  function hydBump(o) {
    for (const h of hyd) if (h.on && h.s > 0.5) {
      const x = o.x - h.at[0], z = o.z - h.at[2], d = Math.hypot(x, z), r = o.r + 0.4; if (d > r || Math.abs(o.y - h.at[1]) > 1.5) continue;
      const nx = d > 0.01 ? x / d : 1, nz = d > 0.01 ? z / d : 0, v = o.vx * nx + o.vz * nz, w = (r - d) * 9; if (v < w) { o.vx += nx * (w - v); o.vz += nz * (w - v); }
    }
  }

  // ---------- 급행열차 ----------
  // 알림 5초 뒤 지나간다. 선로 위의 것은 튕겨 나가고, 승강장 끝에 선 비둘기는 바람에 담뱃불이 꺼진다
  let train = null, flowT = 0, found = false; const SPD = 32;
  // 열린 문 안으로 보이는 객차: 밝은 창, 손잡이, 의자, 기둥
  function cabin() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 152; const g = c.getContext('2d'), r = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
    r('#b9b7a4', 0, 0, 128, 152); r('#fff7d8', 0, 0, 128, 12); r('#8d8f88', 0, 12, 128, 4); r('#2b3440', 14, 44, 100, 42); r('#465466', 18, 48, 92, 34); r('#5b6b7e', 18, 48, 92, 8); r('#3f7a5c', 0, 100, 128, 22); r('#2f5d46', 0, 118, 128, 8); r('#6c6a60', 0, 126, 128, 26); r('#4f4d46', 0, 146, 128, 6);
    g.lineWidth = 3; g.strokeStyle = '#f3f1e6'; for (const x of [22, 50, 78, 106]) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x, 27); g.stroke(); g.beginPath(); g.arc(x, 33, 6, 0, 7); g.stroke(); } r('#dcdccf', 62, 12, 5, 134); r('#a5a598', 66, 12, 2, 134);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  }
  function trainBuild(m) {
    const T = m.TRAIN, g = new THREE.Group(), mat = (map, c = 0xffffff) => G.fogMat(new THREE.MeshBasicMaterial(map ? { map, color: c } : { color: c })), side = mat(G.TEX.train), dark = mat(null, 0x22262a), roof = mat(null, 0x8b9091), win = new THREE.MeshBasicMaterial({ color: 0xfff0b8 }), lamp = new THREE.MeshBasicMaterial({ color: 0xffffff }), box = (w, h, d, x, y, z, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), k); o.position.set(x, y, z); g.add(o); };
    for (let c = 0; c < 3; c++) { const x = -c * 18 - 9; box(17.6, 0.9, 2.5, x, 1.45, 0, side); box(17.6, 1, 2.44, x, 2.4, 0, dark); box(17.6, 0.5, 2.5, x, 3.12, 0, side); box(17.4, 0.12, 2.3, x, 3.42, 0, roof); box(17, 0.7, 2, x, 0.6, 0, dark); for (let i = 0; i < 7; i++) box(1.5, 0.75, 2.5, x - 7.2 + i * 2.4, 2.4, 0, win); }
    box(0.1, 1, 1.9, 0, 2.5, 0, dark); for (const z of [-0.8, 0.8]) box(0.12, 0.3, 0.4, 0.02, 1.4, z, lamp); const doors = new THREE.Group(); g.add(doors); const cab = new THREE.MeshBasicMaterial({ map: cabin() }); for (const d of Go.DOORS) for (const [w, h, y, z, k, x = 0] of [[2.9, 2.12, 2.03, 2.52, roof], [1.8, 2.05, 2.02, 2.56, dark], [1.64, 1.95, 2, 2.58, cab]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, z), k); o.position.set(d - 51 + x, y, 0); doors.add(o); } doors.visible = false; g.visible = false; g.position.z = T.z; m.group.add(g);
    train = { g, doors, t: 0, on: 0, x: 0, v: 0, stop: false };
  }
  function trainReset() { G.shared.dc.value[1].setScalar(0); W.gate(0, 0); if (!train) return; train.g.visible = train.doors.visible = train.stop = false; train.on = 0; train.t = G.TRAIN ? G.TRAIN.first : 1e9; $('rail').className = ''; }
  function stepTrain(dt) {
    const T = G.TRAIN, inT = (o, m = 0) => o.z > T.z0 - m && o.z < T.z1 + m && o.y < T.y - 0.05, body = o => inT(o, o.r) || o.y < 3.4 && o.z > T.z0 && o.z < 16.7; train.t -= dt;
    if (!train.on) { if (train.t < 0) { train.on = 1; train.t = train.stop ? 2.4 : 5; play('chime'); $('rail').className = 'on'; } return; }
    if (train.on === 1) {
      shake = Math.max(shake, (5 - train.t) * 0.03); if (R() < 0.5) FX.p(1.1 + R(), 0.5 + R() * 3, T.z + (R() - 0.5) * 3, 5 + R() * 6, R(), 0, 0.8, 0.12, 0.8, 0.75, 0.6, 0.35, 1, 0, 0.6); G.shared.dl.value[1].set(3, 2, T.z, 16); G.shared.dc.value[1].setScalar((1 - train.t / 5) ** 2 * 1.6);
      if (inT(P)) hint('선로에서 나오세요! 열차가 옵니다'); if (train.t < 0) { train.on = 2; train.x = 1; train.n = (train.n || 0) + 1; train.hit = false; train.g.visible = true; play(train.stop ? 'arrive' : 'express'); $('rail').className = ''; } return;
    }
    // 서 있는 열차: 문이 열려 있다. 건너편에 남은 사람은 열차를 지나 승강장으로 건너온다
    if (train.on === 3) { train.doors.visible = true; if (P.z < T.z0 + 0.3 && P.z > 12.9 && P.y < T.y - 0.1) { const d = Go.DOORS.reduce((a, b) => Math.abs(b - P.x) < Math.abs(a - P.x) ? b : a); Object.assign(P, { x: d, y: T.y + 0.05, z: T.edge + 0.6, vz: 3 }); play('swing'); } return; }
    // 지나가는 중: 앞머리 x, 꼬리 x - len. 서는 열차는 끝에서 멈춘다
    const v = train.on === 4 ? train.v = Math.min(SPD, train.v + 11 * dt) : train.stop ? Math.min(SPD, Math.sqrt(Math.max(0, 14 * (51 - train.x))) + 0.6) : SPD; train.doors.visible = false; if (train.on === 2 && train.stop && train.x + v * dt >= 51) { train.x = 51; train.on = 3; train.stop = false; train.g.position.x = 51; W.gate(1, 51); G.shared.dc.value[1].setScalar(0); return; } train.x += v * dt; const x = train.x, tail = x - T.len; train.g.position.x = x; W.gate(Math.max(1, tail), Math.min(51, x)); shake = Math.max(shake, 0.55 * v / SPD); G.shared.dl.value[1].set(Math.min(x + 3, 60), 2, T.z, 14); G.shared.dc.value[1].setScalar(x < 56 ? 1.6 : 0);
    {
      if (body(P) && P.x < x + 0.6 && P.x > tail) { if (!train.hit) { train.hit = true; H.on.hit(25, P.x - 3, P.z, true); toast('급행에 튕겨 나갔다! -25', 'bad', 2); } if (mode !== 'play') return; P.x = clamp(P.x, 2.6, 49.4); P.y = T.y + 0.05; P.z = T.edge + 0.1; P.vz = 7; P.vx = 4; P.vy = 4.5; shake = 1.4; play('bonk'); }
      for (const e of [...E]) if (e.st !== 'dead' && !e.gone && e.x < x + 0.6 && e.x > tail) {
        const on = body(e), near = !on && e.y < T.y + 0.8 && e.z < T.edge + 1.6 && e.z > T.z1 - 0.5 && e.gust !== train.n; if (!on && !near) continue; if (near) e.gust = train.n;
        if (on && (e.T.boss || e.T.mini)) { hurt(e, 200, 0, 0, 1, 8, e.x, e.y + 1, e.z, false, false, true); e.x = clamp(e.x, 2.8, 49.2); e.y = T.y + 0.05; e.z = T.edge + 0.5; e.vz = 6; } else if (on) { pop(tmp.set(e.x, e.y + e.h + 0.6, e.z), '급행 바람!', true); kill(e, 1, 0.6, 9, false, false, true); } else { e.vx += 5; e.vz += 6; daze(e, 1.6); hurt(e, 45, 0.6, 0, 0.8, 5, e.x, e.y + 1, e.z, false, false, true); }
      }
    }
    for (const r of H.rings) if (Math.abs(r.m.position.z - T.z) < 3.4) r.dead = true; for (let i = 0; i < 2; i++) FX.p(clamp(x - R() * 30, 2, 50), T.y + R() * 1.6, T.edge + R() * 1.6, 13, R() * 2, 2 + R() * 2, 0.4, 0.05, 0.9, 0.95, 1, 0.5, 1, 0, 0.5);
    if (tail > 51) { W.gate(0, 0); train.on = 0; train.t = Go.on ? 1e9 : T.every; train.g.visible = false; G.shared.dc.value[1].setScalar(0); }
  }

  // ---------- 바닥분수 ----------
  // 물이 보글거린 뒤 솟아 그 위의 비둘기를 적신다
  let fount = null, belts = [], balls = [], screenT = 0;
  function showBuild() {
    const c = G.MAPS.city, F = c.FOUNT, jet = new THREE.CylinderGeometry(0.05, 0.17, 1, 6, 1, true).translate(0, 0.5, 0), wm = G.fogMat(new THREE.MeshBasicMaterial({ color: 0xd6f4ff, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide })), jets = [];
    if (F) for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const m = new THREE.Mesh(jet, wm); m.position.set(F.x + i * 1.9, F.y, F.z + k * 1.9); m.visible = false; m.renderOrder = 4; c.group.add(m); jets.push(m); } fount = { jets, t: 0, on: 0, n: 0, tick: 0 };
    const [x, y, z, w, h] = c.SCREEN, s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), G.fogMat(new THREE.MeshBasicMaterial({ map: G.TEX.screen }))); s.position.set(x, y, z); c.group.add(s);
    const a = G.MAPS.alley, facet = new THREE.IcosahedronGeometry(0.3, 1); for (const at of a.BALLS) { const col = []; for (let i = 0; i < facet.attributes.position.count; i += 3) { const v = 0.35 + R() * 0.65, q = R() < 0.3 ? [1, 0.6, 0.9] : [v, v, v * 1.1]; col.push(...q, ...q, ...q); } const g = facet.clone(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.set(...at); a.group.add(m); balls.push(m); }
  }
  function showBuild2() {
    // 연기 바다
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), G.fogMat(new THREE.MeshBasicMaterial({ color: 0x8b907f, transparent: true, opacity: 0.93 }))); sea.position.set(26, -5, 20); G.MAPS.roof.group.add(sea);
    // 컨베이어와 그 위를 굴러가는 큰 담배
    const m = G.MAPS.plant, paper = G.fogMat(new THREE.MeshBasicMaterial({ color: 0xcfc6b4 })), filt = G.fogMat(new THREE.MeshBasicMaterial({ color: 0xb86a28 })), hot = new THREE.MeshBasicMaterial({ color: 0xff6a1f }), cy = (a, b) => new THREE.CylinderGeometry(0.15, 0.15, b - a, 8).translate(0, (a + b) / 2, 0).rotateX(Math.PI / 2), g1 = cy(-0.45, 0.8), g2 = cy(-0.85, -0.45), g3 = cy(0.8, 0.87);
    m.BELTS.forEach((b, i) => {
      const t = G.TEX.belt.clone(); t.needsUpdate = true; t.repeat.set((b.x1 - b.x0) / 2.4 * Math.sign(b.v), 1); const top = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0).rotateX(-Math.PI / 2), G.fogMat(new THREE.MeshBasicMaterial({ map: t, color: 0xb0a8a0 }))); top.position.set((b.x0 + b.x1) / 2, b.y + 0.012, (b.z0 + b.z1) / 2); m.group.add(top); const cigs = [];
      for (let k = 0; k < 9; k++) { const c = new THREE.Group(); c.add(new THREE.Mesh(g1, paper), new THREE.Mesh(g2, filt), new THREE.Mesh(g3, hot)); c.position.set(b.x0 + (k + 0.5) * (b.x1 - b.x0) / 9, b.y + 0.17, (b.z0 + b.z1) / 2); c.rotation.y = k * 0.7 % 0.5 - 0.25; m.group.add(c); cigs.push(c); } belts.push({ i, top, cigs, ...b });
    });
  }
  // ---------- 운동회 큰 공 (학교 뒤편) ----------
  // 물줄기, 대걸레, 몸으로 밀면 굴러가 비둘기를 쓰러뜨린다. 반장은 제 공을 꺼내 차 온다. 세 번째 공(노랑)이 반장 것
  const ROLL = { r: 1.1, drag: 0.42, max: 13, hit: 3, dmg: 15 }; let rolls = [], strikeN = 0, strikeT = 0; const rollX = new V3(), rollQ = new THREE.Quaternion();
  function rollBuild() {
    const m = G.MAPS.school, shade = new THREE.MeshBasicMaterial({ color: 0x1a0f0a, transparent: true, opacity: 0.32, depthWrite: false });
    for (const [x, z, c] of [...m.ROLLS, [0, 0, '#f2b52c']]) {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#f6f1e4' : c; g.fillRect(i * 16, 0, 16, 64); } g.fillStyle = c; g.fillRect(0, 0, 128, 7); g.fillRect(0, 57, 128, 7); g.fillStyle = 'rgba(60,30,10,.18)'; for (let i = 0; i < 60; i++) g.fillRect(R() * 128, R() * 64, 2 + R() * 4, 1 + R() * 2);
      const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; const o = new THREE.Mesh(new THREE.SphereGeometry(ROLL.r, 16, 10), G.fogMat(new THREE.MeshBasicMaterial({ map: t, color: 0xe6d2c4 }))), sh = new THREE.Mesh(new THREE.CircleGeometry(ROLL.r * 0.95, 14).rotateX(-Math.PI / 2), shade); o.rotation.set(R() * 3, R() * 3, 0); m.group.add(o, sh);
      rolls.push({ m: o, sh, c, at: x ? [x, z] : null, x, y: 0, z, vx: 0, vy: 0, vz: 0, r: 0.82, h: 2, ground: true, by: null, own: null, live: !!x });
    }
  }
  function rollReset() { strikeN = strikeT = 0; for (const b of rolls) { b.live = !!b.at; b.own = b.by = null; b.vx = b.vy = b.vz = 0; if (b.at) { [b.x, b.z] = b.at; b.y = W.floorAt(b.x, b.z); } b.m.visible = b.sh.visible = b.live; } }
  const rollPush = (b, dx, dz, v) => { b.vx += dx * v; b.vz += dz * v; const l = Math.hypot(b.vx, b.vz); if (l > ROLL.max) { b.vx *= ROLL.max / l; b.vz *= ROLL.max / l; } b.own = null; b.by = 'me'; };
  // 물줄기가 공에 닿으면 민다. 공은 단단해서 빗맞아도 물이 온 쪽의 반대로 구른다
  function rollShoot(dx, dy, dz, t, v) {
    if (!G.ROLLS) return; for (const b of rolls) { if (!b.live) continue; const px = b.x - eye.x, py = b.y + ROLL.r - eye.y, pz = b.z - eye.z, k = px * dx + py * dy + pz * dz; if (k < 0 || k - ROLL.r > t || px * px + py * py + pz * pz - k * k > ROLL.r * ROLL.r) continue; const l = Math.hypot(dx, dz) || 1; rollPush(b, dx / l, dz / l, v); const q = Math.max(0.5, k - ROLL.r); if (R() < 0.6) FX.splash(eye.x + dx * q, eye.y + dy * q, eye.z + dz * q, -dx, 0.3, -dz, 4, 0.8); }
  }
  function rollNear(x, z, range, v, cos = -2, fx = 0, fz = 0) { if (!G.ROLLS) return 0; let n = 0; for (const b of rolls) { if (!b.live) continue; const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 0.01; if (d - ROLL.r > range || (dx * fx + dz * fz) / d < cos) continue; rollPush(b, dx / d, dz / d, v); n++; } return n; }
  function rollKick(e, [lx, lz]) {
    const b = rolls[2], a = Math.atan2(P.x - e.x, P.z - e.z); if (!b) return; for (const s of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 3.1]) { const x = e.x + Math.sin(a + s) * (e.r + 1.2), z = e.z + Math.cos(a + s) * (e.r + 1.2), y = W.floorAt(x, z, e.y + 1); if (Math.abs(y - e.y) > 1.3 || W.overlap(x, y + 0.03, z, b.r, b.h) >= 0) continue; Object.assign(b, { x, y: y + 0.02, z, vy: 1.5, live: true, own: e, by: null, t: 0 }); const q = Math.atan2(lx - x, lz - z); b.vx = Math.sin(q) * 11; b.vz = Math.cos(q) * 11; b.m.visible = b.sh.visible = true; play('bonk'); playE(e, 'lunge'); shake = Math.max(shake, 0.4); for (let i = 0; i < 8; i++) FX.smoke(x, y + 0.2, z, 1.6, 0.5); tell('kick', '굴러오는 공을 물로 쏘면 되돌려보냅니다'); return; }
    H.ring(tmp.set(e.x, e.y + e.h * 0.8, e.z).clone(), a, 8, { dmg: 9, from: e, big: 1.7 });
  }
  function stepRolls(dt) {
    if (!G.ROLLS) return; if (strikeT > 0 && (strikeT -= dt) <= 0) strikeN = 0;
    for (const b of rolls) {
      if (!b.live) continue; b.vy -= GRAV * dt; const v0 = [b.vx, b.vz], y0 = b.y, x0 = b.x, z0 = b.z, fast = Math.hypot(b.vx, b.vz); W.move(b, dt);
      if (Math.abs(v0[0]) > 0.3 && b.vx === 0) { b.vx = -v0[0] * 0.55; if (fast > 3) play('land', clamp(1 - dist(b) / 30, 0.1, 0.8)); } if (Math.abs(v0[1]) > 0.3 && b.vz === 0) { b.vz = -v0[1] * 0.55; if (fast > 3) play('land', clamp(1 - dist(b) / 30, 0.1, 0.8)); }
      if (b.y < -3) { if (b.at) { [b.x, b.z] = b.at; b.y = W.floorAt(b.x, b.z); } else b.live = b.m.visible = b.sh.visible = false; b.vx = b.vy = b.vz = 0; continue; }
      if (b.y > y0 + 0.05 && b.y - y0 < 0.5) { b.vx *= 0.72; b.vz *= 0.72; } const k = Math.exp(-(b.own ? 0.12 : ROLL.drag) * dt); b.vx *= k; b.vz *= k; let v = Math.hypot(b.vx, b.vz); if (v < 0.12) b.vx = b.vz = v = 0; if (v < 3.2) b.own = null;
      // 계단 위에 얹혀 멈추지 않고 낮은 쪽으로 굴러 내려온다
      if (b.ground && b.y > 0.1) { const h = (x, z) => W.floorAt(x, z, b.y + 0.45), sx = h(b.x - 0.9, b.z) - h(b.x + 0.9, b.z), sz = h(b.x, b.z - 0.9) - h(b.x, b.z + 0.9); b.vx += clamp(sx, -0.8, 0.8) * 7 * dt; b.vz += clamp(sz, -0.8, 0.8) * 7 * dt; }
      // 서로 부딪치면 밀어낸다
      for (const o of rolls) if (o !== b && o.live) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || 0.01; if (d < ROLL.r * 2 && Math.abs(o.y - b.y) < 1.5) { const n = [dx / d, dz / d], c = (b.vx - o.vx) * n[0] + (b.vz - o.vz) * n[1]; if (c > 0) { b.vx -= n[0] * c * 0.9; b.vz -= n[1] * c * 0.9; o.vx += n[0] * c * 0.9; o.vz += n[1] * c * 0.9; o.by = b.by; } else if (c === 0) { o.vx += n[0] * 0.5; o.vz += n[1] * 0.5; } } }
      for (const e of [...E]) {
        if (e.legal || e.st === 'dead' || e.st === 'drop' || e.gone || e === b.own || Math.abs(e.y - b.y) > 1.6) continue; const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz) || 0.01; if (d > ROLL.r + e.r * 0.8) continue; const nx = dx / d, nz = dz / d, c = b.vx * nx + b.vz * nz;
        if (c > ROLL.hit && !(e.rollT > S.time)) { e.rollT = S.time + 0.9; e.hid = 0; const big = e.T.boss || e.T.mini; strikeN++; strikeT = 2.2; play('slam', clamp(1.2 - dist(b) / 30, 0.3, 1)); shake = Math.max(shake, 0.3); FX.feathers(e.x, e.y + 1, e.z, nx, nz, 12); if (b.by === 'me') { pop(tmp.set(e.x, e.y + e.h + 0.4, e.z), strikeN > 1 ? '스트라이크 x' + strikeN + '!' : '데굴!', true); if (strikeN === 3) toast('스트라이크! 세 마리를 한 번에', 'good', 1.6); } if (e.st !== 'zap') daze(e, big ? 1.4 : 1.8); hurt(e, c * ROLL.dmg * (big ? 1.2 : 1), nx, 0, nz, big ? 3 : 8, e.x - nx * e.r, e.y + 1, e.z - nz * e.r, false, false, true); if (mode !== 'play') return; const l = big ? 1.3 : 0.25; b.vx -= nx * c * l; b.vz -= nz * c * l; }
        else if (c <= ROLL.hit) { b.vx -= nx * 2 * dt; b.vz -= nz * 2 * dt; const q = (ROLL.r + e.r * 0.8 - d) * 0.5; if (W.overlap(e.x + nx * q, e.y + 0.03, e.z + nz * q, e.r, e.h) < 0) { e.x += nx * q; e.z += nz * q; } }
      }
      const dx = P.x - b.x, dz = P.z - b.z, d = Math.hypot(dx, dz) || 0.01;
      if (d < ROLL.r + 0.36 && Math.abs(P.y - b.y) < 1.7) { const nx = dx / d, nz = dz / d, c = b.vx * nx + b.vz * nz; if (b.own && c > 3.2) { H.on.hit(13, b.x, b.z, true); P.vx += nx * 7; P.vz += nz * 7; b.own = null; b.vx *= -0.35; b.vz *= -0.35; } else { const pv = -(P.vx * nx + P.vz * nz); if (pv > 0) rollPush(b, -nx, -nz, Math.max(0, pv * 1.15 + c) * Math.min(1, dt * 9)); if (c > 0) { b.vx -= nx * c * 1.2; b.vz -= nz * c * 1.2; } } const q = ROLL.r + 0.36 - d; if (W.overlap(P.x + nx * q, P.y + 0.03, P.z + nz * q, 0.34, 1.7) < 0) { P.x += nx * q; P.z += nz * q; } }
      const mv = Math.hypot(b.x - x0, b.z - z0); if (mv > 1e-4) { rollX.set((b.z - z0) / mv, 0, -(b.x - x0) / mv); b.m.quaternion.premultiply(rollQ.setFromAxisAngle(rollX, mv / ROLL.r)); if (v > 4 && R() < dt * 16) FX.smoke(b.x, b.y + 0.1, b.z, 0.9, 0.3); }
      b.m.position.set(b.x, b.y + ROLL.r, b.z); b.sh.position.set(b.x, W.floorAt(b.x, b.z, b.y + 0.4) + 0.03, b.z); if (d < 9 && b.at) tell('roll', '큰 공을 물로 굴려 비둘기를 쓰러뜨리세요');
    }
  }
  function showReset() { safe = [P.x, P.y, P.z]; fount.t = 9; fount.on = 0; for (const j of fount.jets) j.visible = false; if (G.ROLLS) rollReset(); G.gear.reset(G.STAGES[S.stage]); }
  // 옥상에서 떨어지면: 비둘기는 날아가 버리고, 나는 목숨이 깎이고 마지막으로 서 있던 곳에 돌아온다
  let safe = [0, 0, 0];
  function fell(e) {
    // 내가 밀지 않았는데 제풀에 떨어진 비둘기는 점수 없이 돌아온다
    if (!(S.time - e.ht < 3)) { [e.x, e.z] = e.home; e.y = W.floorAt(e.x, e.z) + 9; e.vx = e.vy = e.vz = 0; e.st = 'drop'; return; }
    e.y = -2; if (e.T.boss || e.T.mini) { const q = e.home; e.x = q[0]; e.z = q[1]; e.y = W.floorAt(q[0], q[1]) + 9; e.vx = e.vy = e.vz = 0; e.st = 'drop'; hurt(e, 160, 0, 0, 1, 0, e.x, e.y, e.z, false, false, true); toast(e.T.name + ' 추락! 푸드덕 돌아온다', 'good', 1.6); return; }
    const l = Math.hypot(e.vx, e.vz) || 1; pop(tmp.set(e.x, 1.6, e.z), '추락!', true); kill(e, e.vx / l, e.vz / l, 4, false, false, true); tell('fall', '옥상 끝의 비둘기는 물로 밀어 떨어뜨릴 수 있습니다');
  }
  const railP = { x: 0, z: 0 };
  function edgeP(dt) {
    // 다리 난간은 나만 막는다. 뛰어서 넘을 수는 있다
    for (const [ax, a, b, c0, c1] of G.RAILS) { const o = ax === 'x' ? 'z' : 'x', l = P[ax], c = P[o], p = railP[o], up = P.y - W.floorAt(ax === 'x' ? l : (c0 + c1) / 2, ax === 'x' ? (c0 + c1) / 2 : l); if (l > a && l < b && c > c0 - 0.3 && c < c1 + 0.3 && p > c0 && p < c1 && P.vy <= 0.5 && up > -0.3 && up < 0.5) { const lo = c0 + P.r + 0.02, hi = c1 - P.r - 0.02, m = 3 * dt, q = c < lo ? Math.min(lo, Math.max(c, p) + m) : c > hi ? Math.max(hi, Math.min(c, p) - m) : c; if (q !== c) { P[o] = q; P['v' + o] = 0; } } }
    railP.x = P.x; railP.z = P.z;
    if (P.ground) { let ok = true; for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (W.floorAt(P.x + a, P.z + b, P.y + 0.6) < -5) ok = false; if (ok) safe = [P.x, P.y, P.z]; }
    if (P.y > -4) return; [P.x, P.y, P.z] = safe; P.vx = P.vy = P.vz = 0; eyeY = P.y; S.air = Math.max(1, S.air - 10); S.combo = 0; shake = 1; faceDo('ouch'); play('cough'); buzz([60, 30, 60]); toast('연기 바다에 빠졌다! -10', 'bad', 1.8);
  }
  function stepShow(dt) {
    G.gear.step(dt);
    if (G.BELTS) {
      for (const b of belts) { b.top.material.map.offset.x -= Math.abs(b.v) * dt / 2.4; for (const c of b.cigs) { c.position.x += b.v * dt; if (c.position.x > b.x1) c.position.x -= b.x1 - b.x0; else if (c.position.x < b.x0) c.position.x += b.x1 - b.x0; } }
      const on = (o, h, k = 1) => { for (const b of G.BELTS) if (o.ground && o.z > b.z0 && o.z < b.z1 && o.x > b.x0 && o.x < b.x1 && Math.abs(o.y - b.y) < 0.12) { const x = o.x + b.v * k * dt; if (W.overlap(x, o.y + 0.02, o.z, o.r, h) < 0) o.x = x; return true; } }; if (on(P, 1.7)) tell('belt', '컨베이어 위에서는 흐르는 쪽으로 밀립니다'); for (const e of E) if (e.st !== 'dead' && e.st !== 'drop') on(e, e.h, 0.5);   // 비둘기는 반만 밀린다. 거슬러 걸어올 수 있게
    }
    if (G.SCREEN && (screenT += dt) > 3.5) { screenT = 0; G.TEX.screen.offset.x = G.TEX.screen.offset.x ? 0 : 0.5; }
    if (G.BALLS) for (const b of balls) b.rotation.y += dt * 1.4;
    if (G.FOUNT) {
      const F = G.FOUNT, inF = (o, m = 0) => Math.hypot(o.x - F.x, o.z - F.z) < F.r + m && o.y < F.y + 2.5; fount.t -= dt;
      if (fount.on === 0) { if (fount.t < 0) { fount.on = 1; fount.t = 1.8; if (dist(F) < 18) play('plop', 1.4); } }
      else if (fount.on === 1) { for (const j of fount.jets) if (R() < dt * 9) FX.p(j.position.x, F.y + 0.1, j.position.z, (R() - 0.5), 1.5 + R() * 2, (R() - 0.5), 0.5, 0.07, 0.8, 0.95, 1, 0.9, 0, 8); if (fount.t < 0) { fount.on = 2; fount.t = 4.2; fount.tick = 0; fount.n++; if (dist(F) < 24) play('fount'); if (dist(F) < 18) tell('fount', '바닥분수! 물이 솟을 때 위에 있는 비둘기는 흠뻑 젖습니다'); } }
      else {
        const k = Math.min(1, (4.2 - fount.t) * 3, fount.t * 2.5); fount.jets.forEach((j, i) => { j.visible = k > 0.02; j.scale.set(1, Math.max(0.02, k * (2.3 + Math.sin(S.time * 7 + i * 1.7) * 0.45)), 1); if (R() < dt * 14) FX.p(j.position.x, F.y + j.scale.y, j.position.z, (R() - 0.5) * 2.4, 1 + R(), (R() - 0.5) * 2.4, 0.9, 0.08, 0.82, 0.96, 1, 0.9, 0, 9); });
        if ((fount.tick -= dt) < 0) { fount.tick = 0.4; for (const e of [...E]) if (!e.legal && e.st !== 'dead' && e.st !== 'drop' && !e.gone && inF(e)) { if (e.fn !== fount.n) { e.fn = fount.n; pop(tmp.set(e.x, e.y + e.h + 0.4, e.z), '분수!', true); if (e.st !== 'zap') daze(e, 1.4); if (!e.T.boss) e.vy = 4.5; } const a = R() * 6.3; hurt(e, 20, Math.sin(a), 0, Math.cos(a), 1.5, e.x, e.y + 0.8, e.z, false); } for (const r of H.rings) { const q = r.m.position; if (Math.hypot(q.x - F.x, q.z - F.z) < F.r) r.dead = true; } }
        if (fount.t < 0) { fount.on = 0; fount.t = 11; for (const j of fount.jets) j.visible = false; }
      }
    }
  }

  // 새 단계의 장치(gear.js)에 빌려주는 것
  const gearC = { P, S, play, at: A.at, tell, toast, say: t => say(t, true), daze, hurt, shake: v => { shake = Math.max(shake, v); }, foes: () => E.filter(e => !e.legal && e.st !== 'dead' && e.st !== 'drop' && !e.gone), all: () => E, sees: (x, y, z, a, b, c) => { const dx = a - x, dy = b - y, dz = c - z, d = Math.hypot(dx, dy, dz) || 1; return W.ray(x, y, z, dx / d, dy / d, dz / d, d).i < 0; }, bonus: (e, t) => { pop(tmp.set(e.x, e.y + e.h + 0.4, e.z), t, true); }, wash: (x, z, r, a) => { for (const o of H.rings) { const q = o.m.position; if (a ? q.x > a[0] && q.x < a[2] && q.z > a[1] && q.z < a[3] : Math.hypot(q.x - x, q.z - z) < r) o.dead = true; } } };

  // ---------- 물폭탄 ----------
  // 맵에 하나씩 나타난다. 주우면 얼마 뒤 떨어진 다른 자리에 다시 생기고, 두 개까지 든다. 던지면 터지며 둘레를 모두 적신다
  const BOMB = { max: 2, r: 4.6, dmg: 170, v: 14 }; let bomb = null, bombT = 0, bombLast = null, bombG = null, flying = [], blasts = []; const bombMax = () => Sw.on ? Sw.rule.bombs : BOMB.max, bombR = () => Sw.on ? Sw.rule.blast : BOMB.r;   // 구구 소굴에서는 더 많이 들고, 더 크게 터진다
  function bombMesh() {
    if (!bombG) { const m = c => G.fogMat(new THREE.MeshBasicMaterial({ color: c })); bombG = [[new THREE.IcosahedronGeometry(0.27, 1), m(0x9a5cff)], [new THREE.SphereGeometry(0.085, 6, 5).translate(-0.1, 0.13, 0.2), m(0xf2e6ff)], [new THREE.ConeGeometry(0.1, 0.16, 7).translate(0, 0.31, 0), m(0x6a2fd0)]]; }
    const g = new THREE.Group(); for (const q of bombG) g.add(new THREE.Mesh(...q)); return g;
  }
  // 물건이 나타날 자리: 너무 가깝지도 멀지도 않은 곳. 지하철역에서는 열차가 서 있으면 못 건너가니 선로 이쪽에만 놓는다
  function freeSpot(last) { const all = Object.entries(G.ZONES).filter(([k]) => k !== 'booth').flatMap(([, v]) => v).filter(q => q !== last && !inB(q[0], q[1], 1) && Rd.inside(q[1]) && !(G.MAP === 'sub' && q[1] < G.TRAIN.edge)), D = q => Math.hypot(q[0] - P.x, q[1] - P.z), ok = all.filter(q => D(q) > 9 && D(q) < 26); return (ok.length ? ok : all)[R() * (ok.length || all.length) | 0]; }
  function bombRise(at) {
    if (!at && !(at = freeSpot(bombLast))) return void (bombT = 1);   // 나아가는 단계에서 연기 벽이 바짝 붙으면 놓을 자리가 없을 수 있다
    bombLast = at; const g = bombMesh(), ring = new THREE.Mesh(spkRG, bombRM), y = W.floorAt(at[0], at[1]); g.position.set(at[0], y + 0.8, at[1]); ring.position.set(at[0], y + 0.05, at[1]); scene.add(g, ring); bomb = { g, ring, x: at[0], y, z: at[1] };
  }
  function bombOff() { if (bomb) { bomb.g.removeFromParent(); bomb.ring.removeFromParent(); bomb = null; } }
  function bombReset() { bombOff(); for (const b of flying) b.g.removeFromParent(); for (const b of blasts) b.m.removeFromParent(); flying = []; blasts = []; bombLast = null; I.bomb = false; }
  // 던질 때 노리는 비둘기: 보는 쪽에서 가깝고 가운데에 있는 놈
  function aimFoe(sn, cs) {
    let best = null, bs = 1e9; for (const e of E) if (!e.legal && e.st !== 'dead' && !(den && dist(e) > sight())) { const x = e.x - P.x, z = e.z - P.z, d = Math.hypot(x, z) || 0.1, c = (x * sn + z * cs) / d; if (d > 18 || c < 0.86 || !W.sees(P.x, P.y + 1.5, P.z, e.x, e.y + e.h * 0.6, e.z)) continue; const k = d + (1 - c) * 60; if (k < bs) { bs = k; best = e; } } return best;
  }
  function throwBomb() {
    if (!S.bomb || mopT < 0.3 && !Sw.on) return; S.bomb--; const sn = -Math.sin(P.yaw), cs = -Math.cos(P.yaw), best = aimFoe(sn, cs);
    const tx = best ? best.x : P.x + sn * 9, tz = best ? best.z : P.z + cs * 9, ty = best ? best.y + 0.3 : P.y, x = P.x + sn * 0.5, y = P.y + 1.5, z = P.z + cs * 0.5, T = clamp(Math.hypot(tx - x, tz - z) / BOMB.v, 0.3, 1.3), g = bombMesh(); g.position.set(x, y, z); scene.add(g);
    flying.push({ g, x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: (ty - y) / T + 7 * T, t: 0 }); play('throw'); rec.vr += 0.9; buzz(20);
  }
  function blast(b) {
    b.g.removeFromParent(); b.dead = true; const { x, y, z } = b; play('bomb'); rollNear(x, z, bombR(), 9); if (den) den.blow = 3; shake = Math.max(shake, 0.9); buzz([50, 20, 90]); slowT = Math.max(slowT, 0.06);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); scene.add(m); blasts.push({ m, t: 0 }); FX.splash(x, y + 0.3, z, 0, 1, 0, 26, 2);
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, v = 4 + R() * 7; FX.p(x, y + 0.3, z, Math.sin(a) * v, 2 + R() * 6, Math.cos(a) * v, 0.6 + R() * 0.5, 0.09 + R() * 0.08, 0.7, 0.93, 1, 0.95, 0, 13); }
    let n = 0; for (const e of [...E]) { if (e.legal || e.st === 'dead' || e.gone) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz), h = e.y + e.h * 0.5 - y; if (d - e.r > bombR() || Math.abs(h) > 3.4 || !W.sees(x, y + 0.5, z, e.x, e.y + e.h * 0.6, e.z)) continue; n++; e.hid = 0; const l = d || 1; hurt(e, BOMB.dmg * (1 - 0.4 * Math.min(1, d / bombR())), dx / l, 0, dz / l, 10, e.x, e.y + e.h * 0.6, e.z, false); if (mode !== 'play') return; }
    const near = q => Math.hypot(q.x - x, q.z - z) < bombR() && Math.abs(q.y - y) < 3; for (const q of [...H.rings, ...H.butts, ...H.globs]) if (near(q.m.position)) { q.dead = true; } for (const c of H.clouds) if (near(c)) c.hp = 0; for (const c of H.spits) if (near(c)) c.hp = 0; if (Sw.on) slowT = Math.max(slowT, Sw.hits(n)); else if (n > 1) toast('물폭탄! ' + n + '마리 흠뻑', 'good', 1.4);
  }
  function stepBomb(dt) {
    if (I.bomb) { I.bomb = false; throwBomb(); } if (bomb && Rd.on && !Rd.inside(bomb.z) && bomb.z > P.z) { bombOff(); bombT = 0; }
    if (!bomb && !les && !tip && S.bomb < bombMax() && (bombT -= dt) <= 0) { bombRise(); if (bomb && S.time > 1) tell('bomb0', '보라색 물폭탄이 나타났다! 주우면 던질 수 있습니다'); }
    if (bomb) {
      bomb.g.rotation.y += dt * 2; bomb.g.position.y = bomb.y + 0.8 + Math.sin(S.time * 3) * 0.09; bomb.ring.scale.setScalar(1 + Math.sin(S.time * 4) * 0.12);
      if (S.bomb < bombMax() && Math.hypot(P.x - bomb.x, P.z - bomb.z) < 1.2 && Math.abs(P.y - bomb.y) < 1.4) { bombOff(); S.bomb = Math.min(bombMax(), S.bomb + 1); bombT = drop ? drop.bomb : 1e9; play('pick'); if (told.bomb) Sw.on || toast('물폭탄 ' + S.bomb + '개', 'good', 1.2); else { told.bomb = true; toast('물폭탄! ' + (I.touch ? '보라색 버튼을' : 'G를') + ' 누르면 던진다', 'good', 3.2); nudge('bomb'); } }
    }
    for (const b of flying) {
      b.t += dt; const n = Math.ceil(dt * 60) || 1; for (let i = 0; i < n && !b.dead; i++) { const q = dt / n; b.vy -= 14 * q; b.x += b.vx * q; b.y += b.vy * q; b.z += b.vz * q; if (W.overlap(b.x, b.y - 0.15, b.z, 0.12, 0.3) >= 0 || b.t > 0.1 && E.some(e => !e.legal && e.st !== 'dead' && Math.hypot(e.x - b.x, e.z - b.z) < e.r + 0.25 && b.y > e.y - 0.1 && b.y < e.y + e.h)) { b.x -= b.vx * q; b.y = b.y - b.vy * q; b.z -= b.vz * q; blast(b); } else if (b.y < -6 || b.t > 4) { b.dead = true; b.g.removeFromParent(); } }
      if (mode !== 'play') return; b.g.position.set(b.x, b.y, b.z); b.g.rotation.x += dt * 9; if (!b.dead && R() < 0.6) FX.p(b.x, b.y, b.z, 0, 0, 0, 0.3, 0.06, 0.75, 0.9, 1, 0.8, 0, 6);
    } flying = flying.filter(b => !b.dead);
    for (const b of blasts) { b.t += dt; const k = Math.min(1, b.t / 0.32); b.m.scale.setScalar(0.4 + (1 - (1 - k) ** 2) * bombR()); b.m.material.opacity = 0.55 * (1 - k); if (k >= 1) { b.m.removeFromParent(); b.m.geometry.dispose(); b.m.material.dispose(); b.dead = true; } } blasts = blasts.filter(b => !b.dead);
  }

  // ---------- 던지는 스프링클러 ----------
  // 물폭탄처럼 맵에 하나씩 나타나 줍고 던진다(2027-01-02 DY 요청). 먹자골목에서 처음 나오고 그 뒤 모든 단계에 나온다. 떨어진 뒤의 움직임은 arms.js
  const SPK = { max: 2 }; const bombRM = new THREE.MeshBasicMaterial({ color: 0xc9a2ff, transparent: true, opacity: 0.85, depthWrite: false }); let spk = null, spkOn = false, spkT = 0, spkLast = null; const spkRG = new THREE.RingGeometry(0.5, 0.68, 20).rotateX(-Math.PI / 2), spkRM = new THREE.MeshBasicMaterial({ color: 0x7be07a, transparent: true, opacity: 0.85, depthWrite: false });
  function spkRise(at) {
    if (!at && !(at = freeSpot(spkLast))) return void (spkT = 1);
    spkLast = at; const ring = new THREE.Mesh(spkRG, spkRM), y = W.floorAt(at[0], at[1]); ring.position.set(at[0], y + 0.05, at[1]); scene.add(ring); spk = { a: Ar.spkProp(), ring, x: at[0], y, z: at[1], t: 0 };
  }
  function spkOff() { if (spk) { spk.a.free(); spk.ring.removeFromParent(); spk = null; } }
  function spkReset() { spkOff(); spkLast = null; I.spk = false; }
  function throwSpk() { const sn = -Math.sin(P.yaw), cs = -Math.cos(P.yaw); if (!S.spk || mopT < 0.3 && !Sw.on || !Ar.cast(sn, cs, aimFoe(sn, cs))) return; S.spk--; rec.vr += 0.9; }
  function stepSpk(dt) {
    if (I.spk) { I.spk = false; throwSpk(); } if (spk && Rd.on && !Rd.inside(spk.z) && spk.z > P.z) { spkOff(); spkT = 0; }   // 연기 벽이 지나간 것은 앞쪽에 다시 나온다
    if (!spk && spkOn && !les && !tip && S.spk < SPK.max && (spkT -= dt) <= 0) { spkRise(); if (spk) tell('spk0', '초록색 스프링클러가 나타났다! 주우면 던질 수 있습니다'); } if (!spk) return;
    spk.t += dt; G.lightAt(spk.x, spk.z, lit); spk.a.set(spk.x, spk.y + 0.5 + Math.sin(S.time * 3) * 0.08, spk.z, spk.t * 4, lit); spk.ring.scale.setScalar(1 + Math.sin(S.time * 4) * 0.12);
    if (S.spk < SPK.max && Math.hypot(P.x - spk.x, P.z - spk.z) < 1.2 && Math.abs(P.y - spk.y) < 1.4) { spkOff(); S.spk++; spkT = drop ? drop.spk : 1e9; play('pick'); if (told.spk) toast('스프링클러 ' + S.spk + '개', 'good', 1.2); else { told.spk = true; toast('스프링클러! ' + (I.touch ? '초록색 버튼을' : 'R을') + ' 누르면 던진다', 'good', 3.2); nudge('spk'); } }
  }

  // ---------- 튜토리얼 ----------
  // 1단계를 시작할 때마다 여덟 걸음을 직접 해 본다: 걷기, 화면 돌리기, 톡 눌러 쏘기, 비둘기 맞추기, 일회용 물총 줍기, 물총 바꾸기, 물 채우기, 침 닦기. 앞의 넷은 오프닝에서 물총까지 걸어가 첫 담배를 끄는 것으로 대신하고, 오프닝을 건너뛰면 여기서 한다.
  // 휴대폰 게임이나 1인칭 게임을 안 해 본 사람도 알게: 어느 화면에 손가락을 대는지 먼저 비추고(#zone), 한 번에 한 가지만 가르치고, 겨누기를 배우기 전에는 물이 안 나간다(hush)
  // 해내면 바로 다음으로 넘어가고, 그동안은 목숨이 줄지 않고 비둘기도 덤비지 않는다.
  // 끝낸 사람에게도 늘 나온다. 한 번만 나오게 했더니 두 번째에는 안내 없는 오프닝이 나와 "튜토리얼이 예전 것으로 돌아갔다"로 보였다(2027-01-02 DY). 안 보려면 설정에서 끈다(OFF).
  // TV: 끝내 본 튜토리얼의 판. 이 판을 끝내거나 건너뛴 적이 있으면 오프닝의 '건너뛰기' 한 번으로 튜토리얼까지 넘어간다(knew). 크게 바뀌면 올린다
  const TV = 4, OFF = 9, lesson = () => opt.tut === true || !(opt.tv >= OFF), knew = () => opt.tv >= TV;
  const BUB = WEAPONS.findIndex(w => w.id === 'bubble');   // 줍기와 바꾸기에 쓰는 일회용. 충전식은 1단계에 기본 물총뿐이라(DY) 여기서는 일회용으로 배운다
  let les = null, gate = null;
  // 몸이 들어가고 바닥 높이가 같고 가운데서 걸어갈 수 있는 자리인가
  const fits = (c, x, z) => { const y = W.floorAt(...c); return Math.abs(W.floorAt(x, z) - y) < 0.02 && W.overlap(x, y + 0.05, z, 0.42, 1.8) < 0 && W.walkable(...c, x, z); };
  // 눈앞에서 가까운 순서로, 걸어갈 수 있고 둘레가 평평한 자리. 좁은 곳이면 더 가까이, 그래도 없으면 가장 가까운 빈터
  function front(ls) {
    const o = W.open(P.x, P.z), flat = (x, z, r) => { const c = [x, z]; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]]) if (!fits(c, x + a * r, z + b * r)) return false; return true; };
    for (const [r, l2] of [[1.5, ls], [0.8, [5, 4, 3, 2.5, 6, 7]]]) for (const l of l2) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = P.x - Math.sin(P.yaw + a) * l, z = P.z - Math.cos(P.yaw + a) * l; if (W.walkable(...o, x, z) && W.sees(P.x, P.y + 1.5, P.z, x, W.floorAt(x, z) + 1, z) && flat(x, z, r)) return [x, z]; }
    const D = q => Math.hypot(q[0] - P.x, q[1] - P.z); return Object.entries(G.ZONES).filter(([k]) => k !== 'booth').flatMap(([, v]) => v).filter(q => D(q) > 3 && flat(q[0], q[1], 0.8)).sort((p, q) => D(p) - D(q))[0] || [P.x, P.z];
  }
  // 간판(부딪히지 않는 상자)에 가려 얼굴이나 몸이 안 보이는 자리인가. W.sees는 부딪히는 것만 본다
  const veiled = (x, z) => { const o = [P.x, P.y + 1.58, P.z], y = W.floorAt(x, z); return [1, 1.55].some(h => { const d = [x - o[0], y + h - o[1], z - o[2]]; return G.BRUSHES.some(b => { if (!b.ghost || b.max[1] - b.min[1] < 0.4) return false; let n = 0, f = 1; for (let i = 0; i < 3; i++) { const v = d[i] || 1e-9, p = (b.min[i] - o[i]) / v, q = (b.max[i] - o[i]) / v; n = Math.max(n, Math.min(p, q)); f = Math.min(f, Math.max(p, q)); } return n <= f; }); }); };
  // 보는 쪽에서 a만큼 비켜난 자리. 막혔으면 조금씩 돌리고 당겨 찾고, 그래도 없으면 옆과 뒤를 본다
  const ahead = (l, a = 0) => { const y = W.floorAt(P.x, P.z); for (const B of [[0, 0.3, -0.3, 0.7, -0.7], [1.2, -1.2, 2, -2, 3.1]]) for (const k of [1, 0.75, 1.25, 0.5]) for (const b of B) { const x = P.x - Math.sin(P.yaw - a + b) * l * k, z = P.z - Math.cos(P.yaw - a + b) * l * k; if (Math.abs(W.floorAt(x, z) - y) < 0.4 && W.walkable(P.x, P.z, x, z) && fits([x, z], x, z) && W.sees(P.x, P.y + 1.5, P.z, x, W.floorAt(x, z) + 1, z) && !veiled(x, z)) return [x, z]; } return front([l, 5, 4, 3]); };
  const key = (...k) => k.map(v => '<kbd>' + v + '</kbd>').join(''), mouse = c => '<i class="ms ' + c + '"></i>', XH = '<i class="xh"></i>';
  // 지금 보는 쪽에서 오른쪽으로 몇 라디안 비켜 있나(왼쪽이면 음수)
  const turn = (x, z) => { const a = x - P.x, b = z - P.z, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw); return Math.atan2(a * cs - b * sn, -a * sn - b * cs); };
  // 고개를 돌려야 맞는 옆자리. s: 먼저 찾을 쪽(1 오른쪽, -1 왼쪽). e가 있으면 그 비둘기가 곧장 달려갈 수 있는 곳만
  const SIDE = () => cam.aspect < 1 ? 0.7 : 0.9;
  function aside(s, e) {
    const y = W.floorAt(P.x, P.z); for (const d of [s, -s]) for (const m of [1, 1.15, 0.85, 1.35, 1.6]) for (const l of [5.5, 4.5, 6.5, 3.5, 7.5]) { const a = P.yaw - d * SIDE() * m, x = P.x - Math.sin(a) * l, z = P.z - Math.cos(a) * l; if (Math.abs(W.floorAt(x, z) - y) < 0.4 && W.walkable(P.x, P.z, x, z) && fits([x, z], x, z) && W.sees(P.x, P.y + 1.5, P.z, x, W.floorAt(x, z) + 1, z) && (!e || W.walkable(e.x, e.z, x, z))) return [x, z]; } return null;
  }
  // 연습 비둘기가 옆으로 달아난다(오프닝에서는 정해 둔 자리로). 갈 곳이 없으면 그대로 있는다
  function flee(e, s) { if (!e || e.st === 'dead') return false; const q = les.op ? Op.way(e, s, turn) : [aside(s, e)]; if (!q[0]) return false; e.run = q; e.runT = 4; pop(tmp.set(e.x, e.y + e.h + 0.3, e.z), '!', true); playE(e, 'alert', 1.1 / e.s); return true; }
  // 다 왔거나 어디에 걸렸다. 안 보이는 곳에 걸렸으면 가려던 자리로 옮긴다
  function fled(e) { const q = e.run.at(-1); if (e.runT >= 0 || !W.sees(P.x, P.y + 1.5, P.z, e.x, e.y + 1, e.z)) { e.x = q[0]; e.z = q[1]; e.y = W.floorAt(...q); } e.vx = e.vz = 0; e.run = null; e.home = [e.x, e.z]; if (les && les.n > 1) e.coy = 0; }
  // 맞추고 있으면 계속 나간다는 것을 잠깐 본 뒤(0.9초), 반대쪽으로 한 번 달아나서 다시 화면을 돌려 맞춰 보게 한다(BAIT: 처음 숫자, COY: 달아나기 전에는 여기서 더 안 깎인다)
  const BAIT = 230, COY = 100;
  function aimStep() {
    const e = les.foe; S.water = Math.max(S.water, 60); if (!e || e.st === 'dead') return;
    if (!les.n && e.hp < BAIT) { les.n = 1; les.t1 = S.time; line(); } if (les.n === 1 && e.hp < COY + 20 && S.time - les.t1 > 0.9) { les.n = flee(e, -les.s) ? 2 : 3; if (les.n > 2) e.coy = 0; else line(); }
  }
  // d: 한 줄 설명. on: 시작할 때. ok: 해냈나. yes: 해냈을 때 '좋아요!' 대신 보여 줄 말
  const LES = [
    { id: 'move', t: () => (les.op ? '물총' : '빛') + '까지 걷기', d: () => I.touch ? '<em>왼쪽 화면</em>에 손가락을 대고 밀면 걸어갑니다' : key('W', 'A', 'S', 'D') + ' 를 누르면 걸어갑니다', on() { const q = ahead(7); les.go = [q[0], W.floorAt(...q), q[1]]; }, ok: () => atGo() },
    // 오른쪽 한 번, 왼쪽 한 번. 표시는 나를 따라다녀 걸어도 그 자리에 있다
    { id: 'look', t: '화면 돌리기', d: () => les.n ? '잘했어요! 이번에는 <em>반대쪽</em>' : I.touch ? '<em>오른쪽 화면</em>에 손가락을 대고 밀면 화면이 돌아갑니다' : mouse('mv') + ' 를 움직이면 화면이 돌아갑니다', on() { les.n = 0; les.y0 = P.yaw; }, ok: () => { const a = les.y0 + (les.n ? 0.8 : -1) * (cam.aspect < 1 ? 0.6 : 0.45); les.at = [P.x - Math.sin(a) * 4, eye.y - 1, P.z - Math.cos(a) * 4]; if (Math.abs(turn(les.at[0], les.at[2])) > 0.1) return false; if (les.n++) return true; line(); play('pick'); buzz(20); return false; } },
    // 물총은 톡 눌러도 나간다. 물총이 아직 준비 중일 때 누른 것도 기억했다가 쏴 준다(les.q), 처음 해 보는 사람은 길게 누르기도 하니 조금 길어도 톡으로 친다(I.easy). 비둘기에 맞추면 저절로 나가는 것은 그다음이라, 여기서는 저절로 안 나간다. 오프닝의 비둘기는 지나가다 맞아도 안 깎인다
    { id: 'tap', t: '물총 쏘기', d: () => les.n ? '한 번 더!' : !I.touch ? mouse('lb') + ' 를 클릭하면 물이 나갑니다' : I.auto ? '<em>오른쪽 화면</em>을 톡 누르면 물이 나갑니다' : '<em>발사 버튼</em>을 누르면 물이 나갑니다', on() { S.w = nextW = 0; les.n = les.q = 0; les.w = S.shots; }, ok: () => { const e = les.op && Op.foe(); if (e) e.coy = e.hp; S.water = Math.max(S.water, 60); const n = S.shots - les.w; if (n > les.n) { les.n = n; line(); } return n > 1; } },
    { id: 'aim', t: '비둘기 맞추기', d: () => les.n === 2 ? '도망갔다! 화면을 돌려 <em>다시 맞추세요</em>' : I.touch && I.auto ? les.n ? '맞추고 있으면 <em>계속</em> 나갑니다' : '화면을 돌려 가운데 ' + XH + ' 를 비둘기에 맞추면 <em>저절로 발사!</em>' : I.touch ? '가운데 ' + XH + ' 를 비둘기에 맞추고 <em>발사 버튼</em>' : mouse('mv') + ' 로 가운데 ' + XH + ' 를 비둘기에 맞추고 ' + mouse('lb') + ' 클릭', on() { S.w = nextW = 0; les.n = 0; les.mute = 0.8; les.s = les.op ? -1 : 1; les.foe = les.op ? Op.foe() : dummy(...(aside(1) || ahead(6, SIDE())), 'still', 0); les.foe.hp = BAIT; les.foe.coy = COY; }, ok: () => { aimStep(); return !left(); } },
    { id: 'gun', t: '새 물총 줍기', d: () => '빛나는 <em>' + WEAPONS[BUB].name + '</em>까지 걸어가세요', yes: [WEAPONS[BUB].name + '!', '일회용이라 다 쓰면 사라진다'], on() { items = items.filter(i => i.kind !== 'bubble' || (i.a.free(), false)); const q = ahead(5.5); les.at = [q[0], W.floorAt(...q), q[1]]; item('bubble', les.at); }, ok: () => S.owned[BUB] },
    { id: 'swap', t: '물총 바꾸기', d: () => les.n ? '한 번 더!' : I.touch ? '화면 아래 <em>무기 그림을 톡</em> 누르세요' : key('Q') + ' 또는 ' + mouse('wh') + ' 휠', on() { les.n = 0; les.w = nextW; }, ok: () => { S.left[BUB] = Math.max(S.left[BUB], 50); if (nextW !== les.w) { les.w = nextW; les.n++; line(); } return les.n > 1; } },
    // 가깝고, 곧장 걸어갈 수 있고, 고개를 덜 돌려도 보이는 소화전을 켠다. 총의 물통이 눈앞에서 바닥나고, 진짜로 물이 떨어졌을 때와 같은 알림(#gunMsg)이 뜬다
    { id: 'fill', t: '물 채우기', d: () => '기본 물총의 물이 떨어졌다! <em>소화전</em>으로', yes: ['물 가득!', '소화전은 다른 자리에 또 솟는다'], on() { if (S.w || nextW) { take(0); play('swap'); toast(WEAPONS[0].name, 'info', 0.9); } const q = h => hydD(h) + (W.walkable(P.x, P.z, h.at[0], h.at[2]) ? 0 : 30) + 3 * Math.acos(clamp((-Math.sin(P.yaw) * (h.at[0] - P.x) - Math.cos(P.yaw) * (h.at[2] - P.z)) / hydD(h), -1, 1)), h = hyd.filter(h => h.at[1] < 0.3 && hydD(h) > 5).sort((a, b) => q(a) - q(b))[0]; h.on = true; les.dry = false; hydTold = true; }, ok: dt => { if (les.dry) return S.water > 95; S.water = Math.max(0, S.water - dt * 140); les.dry = !S.water; return false; } },
    // 비둘기 한 마리가 얼굴에 침을 뱉는다. 대걸레를 휘두를 때까지 붙어 있다. 피했거나 쏘아 떨어뜨렸으면 그냥 붙인다
    { id: 'mop', t: '침 닦기', d: () => !les.n ? '비둘기가 침을 뱉는다!' : I.touch ? '<em>대걸레</em>를 눌러 얼굴의 침을 닦으세요' : mouse('rb') + ' 를 클릭해 <em>대걸레</em>로 닦으세요', yes: ['깨끗!', '바닥의 침도 물이나 대걸레로 닦는다'], on() { les.n = les.spat = 0; les.w = S.time; les.foe = dummy(...ahead(5.5, 0.25), 'still', 400); playE(les.foe, 'hawk', 1.5, 0.75); }, ok: () => {
      const e = les.foe, t = S.time - les.w; if (les.n) { for (const g of goos) g.t = Math.min(g.t, 1.5); return !goos.length; }
      if (!les.spat && t > 0.9 && e.st !== 'dead') { les.spat = 1; playE(e, 'ptui', 1.4); e.a.mouth(tmp); H.glob(tmp.clone(), P.x, P.z, { from: e, big: true, dmg: 1, time: 0.75 }); }
      if (!goos.length && t > 2.4) { play('goo'); goo(); } if (goos.length) { les.n = 1; line(); } return false; } },
  ];
  const [LOOK, TAP, AIM] = ['look', 'tap', 'aim'].map(k => LES.findIndex(l => l.id === k));
  const atGo = () => Math.hypot(P.x - les.go[0], P.z - les.go[2]) < 1.4, left = () => E.some(e => e.dummy && e.st !== 'dead');
  function dummy(x, z, kind, hp, up) { const e = spawn('plaza', 'n', !!up), y = W.floorAt(x, z); Object.assign(e, { x, z, y: y + (up || 0), home: [x, z], dummy: kind, hp, spT: 1e9, cool: 1e9, yaw: Math.atan2(P.x - x, P.z - z) }); return e; }
  const noFoe = () => { for (const e of E) if (!e.legal && !e.gone) { e.a.free(); e.gone = true; } E = E.filter(e => !e.gone); pend = []; };
  function gateMake() { if (gate) return; gate = new THREE.Group(); const m = o => new THREE.MeshBasicMaterial({ color: 0xffe14f, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); gate.add(new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 28).rotateX(-Math.PI / 2).translate(0, 0.05, 0), m(0.95)), new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 20, 1, true).translate(0, 1.7, 0), m(0.22))); gate.renderOrder = 5; scene.add(gate); }
  // from: 몇 번째 걸음부터. tale: 끝나고 진짜 비둘기가 올 때 할 말
  function startLearn(from = 0, tale = '') {
    noFoe(); hydOff(); fount.on = 0; fount.t = 1e9; for (const j of fount.jets) j.visible = false;
    gateMake(); les = { i: from - 1, wait: 0.5, go: null, tale, idle: 9, mute: 0, t0: performance.now() }; document.body.dataset.learn = 'ok';
  }
  const line = () => { $('learnS').innerHTML = LES[les.i].d(); };
  function panel(i) {
    const L = LES[les.i = i]; les.idle = L.id === 'gun' || L.id === 'fill' ? 0 : 9; document.body.dataset.learn = L.id; $('learn').className = ''; $('learnT').textContent = L.t.call ? L.t() : L.t; line(); $('learnD').innerHTML = LES.map((_, k) => '<i class="' + (k < i ? 'did' : k === i ? 'now' : '') + '"></i>').join('');
  }
  function cheer(mute) { const y = LES[les.i].yes || ['좋아요!']; document.body.dataset.learn = 'ok'; $('learn').className = y[1] ? 'ok more' : 'ok'; $('learnT').textContent = y[0]; $('learnS').textContent = y[1] || '-'; $('learnD').children[les.i].className = 'did'; les.go = les.at = null; gate.visible = false; if (mute) return; play('pick'); buzz(30); }
  function nextLes() {
    if (les.i + 1 >= LES.length) return endLearn();
    // 일회용 물총의 모양이 아직 안 열렸으면 조금 기다리고, 끝내 안 열리면 줍기와 바꾸기는 넘긴다
    if (LES[les.i + 1].id === 'gun' && !guns[BUB]) { if ((les.late = (les.late || 0) + 1) < 25) return void (les.wait = 0.2); les.i += 2; }
    les.go = les.at = null; LES[les.i + 1].on(); panel(les.i + 1);
    gate.visible = !!les.go; gate.children[1].visible = true; if (les.go) gate.position.set(...les.go);
  }
  // 톡 누를 자리에 손끝을 맞춘다. 단추 자리는 화면마다 다르므로 그 단추에서 잰다
  let handK = ''; function handTo(id) { const k = id + innerWidth + 'x' + innerHeight; if (k === handK) return; const r = $(id).getBoundingClientRect(); if (!r.width) return; handK = k; show('hand', '--hx', Math.round(r.left + r.width / 2) + 'px'); show('hand', '--hy', Math.round(r.top + r.height / 2 + (id === 'pad' ? 14 : 0)) + 'px'); }   // 화면 돌리기 글자는 안 가린다
  // 손 그림(#hand)과 손을 댈 자리(#zone): 어디를 어떻게 미는지 보여 주고, 따라 하는 동안에는 비켜 있는다. 걷는 걸음에서 한참 가만히 있으면 두 자리를 다 비춘다
  function handStep(raw) {
    const k = document.body.dataset.learn, go = Math.abs(I.f) + Math.abs(I.s) > 0.2, see = Math.abs(P.yaw - les.yaw) > 0.002 || Math.abs(P.pitch - les.pit) > 0.002; les.yaw = P.yaw; les.pit = P.pitch; les.mute -= raw; les.idle = (k === 'move' ? go : k === 'look' || k === 'aim' ? see : go || see) ? 0 : les.idle + raw;
    const q = k === 'look' ? les.at : k === 'aim' && les.foe && les.foe.st !== 'dead' ? [les.foe.x, 0, les.foe.z] : null, a = q ? turn(q[0], q[2]) : 0, on = I.touch && les.idle > 1.2, v = q && k === 'aim' && I.free ? Math.atan2(les.foe.y + les.foe.h * 0.6 - eye.y, Math.hypot(q[0] - P.x, q[2] - P.z)) - P.pitch : 0, side = Math.abs(a) > 0.1 ? a > 0 ? 'right' : 'left' : Math.abs(v) < 0.22 ? '' : v > 0 ? 'hi' : 'lo';   // 좌우는 맞는데 하늘이나 땅을 보고 있으면 위아래로 미는 손을 보여 준다
   
    const press = I.touch && (k === 'tap' ? I.auto ? 'pad' : 'fire' : k === 'mop' && les.n ? 'mop' : ''); if (press) handTo(press);
    show('hand', 'cls', press ? 'tap' : !on ? '' : k === 'move' ? 'up' : side); show('zone', 'cls', !on ? '' : k === 'move' ? 'l' : side || k === 'tap' && I.auto ? 'r' : (k === 'gun' || k === 'fill') && les.idle > 3 ? 'l r' : '');
  }
  // 오프닝의 네 장면(물총까지 걷기, 화면 돌리기, 쏴 보기, 첫 담배 끄기)이 첫 네 걸음이다. 제목이 터지기 전에 비켜 준다
  const OPAT = { gun: 0, look: 1, tap: 2, aim: 3, title: 4 };
  function openLearn(raw) {
    const k = OPAT[Op.at] ?? -1; if (k > les.to) { if (k) { if (les.i < k - 1) panel(k - 1); cheer(k < 2 || k > AIM); } les.to = k; les.wait = [0.25, 0.9, 0.9, 0.9, 0.45][k]; }
    if (les.wait > 0) { if ((les.wait -= raw) <= 0) { if (k > AIM) { $('learn').className = 'hidden'; delete document.body.dataset.learn; } else { if (k) LES[k].on(); panel(k); } } return; }
    if (k === LOOK && LES[k].ok()) Op.tap(); else if (k === TAP && LES[k].ok()) Op.aim(); else if (k === AIM) aimStep();
  }
  // 화면 돌리기를 배우는 동안과 쏘기 설명을 읽을 잠깐은 물이 안 나간다
  const hush = () => les && (les.op ? Op.bare() || les.teach && (les.i < TAP || les.mute > 0) : les.i === LOOK || les.i === AIM && les.mute > 0);
  function stepLearn(dt, raw) {
    S.air = 100; if (les.op) { if (les.teach) { openLearn(raw); handStep(raw); } return Op.step(dt, raw); }
    handStep(raw); gate.scale.setScalar(1 + Math.sin(S.time * 5) * 0.06); if (les.wait > 0) { if ((les.wait -= raw) <= 0) nextLes(); return; }
    if (LES[les.i].ok(dt)) { les.wait = LES[les.i].yes ? 1.7 : 0.8; cheer(); }
  }
  function learnOff() { les = null; if (gate) gate.visible = false; $('learn').className = 'hidden'; show('hand', 'cls', ''); show('zone', 'cls', ''); delete document.body.dataset.learn; }
  // 2단계에서 소총을 받는 순간, 물총 바꾸기를 한 번 해 보게 한다. 바꾸거나 한참 지나면 사라지고, 그동안은 아프지도 않고 비둘기도 덤비지 않는다. 한 번 해 봤으면(opt.sw) 처음부터 소총을 들고 시작한다
  let tip = null; const tipOff = () => { if (!tip) return; tip = null; $('learn').className = 'hidden'; delete document.body.dataset.learn; };
  function stepTip(dt) {
    if (!tip) return; S.air = Math.max(S.air, tip.air ??= S.air); Rd.t = Math.min(Rd.t, 2); for (const e of E) if (!e.legal) e.cool = Math.max(e.cool, 1.5);
    if (!tip.t) { document.body.dataset.learn = 'swap'; $('learn').className = ''; $('learnT').textContent = WEAPONS[1].name + '을 받았다!'; $('learnS').innerHTML = I.touch ? '화면 아래 <em>무기 그림을 톡</em> 누르면 바뀐다' : key('Q') + ' 또는 ' + mouse('wh') + ' 휠로 바꾼다'; $('learnD').innerHTML = ''; }
    tip.t += dt; if (tip.ok) return void ((tip.ok -= dt) <= 0 && tipOff());
    if (nextW === 1) { tip.ok = 1; document.body.dataset.learn = 'ok'; $('learn').className = 'ok'; $('learnT').textContent = '좋아요!'; play('pick'); buzz(30); opt.sw = true; keep(); } else if (tip.t > 10) tipOff();
  }
  let taught = false;
  function endLearn() {
    const tale = les.tale; learnOff(); for (const e of [...E]) if (e.dummy && e.st !== 'dead' && !e.gone) poof(e); noFoe();   // 침을 뱉은 비둘기는 날아가며 비켜 준다
    H.clear(); ungoo(true); if (lesson()) { opt.tut = false; opt.tv = TV; } keep(); taught = true;
    Object.assign(S, { air: 100, water: 100, time: 0, total: 0, killed: 0, shots: 0, hits: 0, combo: 0, spitN: 0, spitC: 0 }); quiet = 0; fount.on = 0; fount.t = 7; for (const j of fount.jets) j.visible = false; if (hydT.length || hyd.some(h => h.on)) hydFillUp(); else hydStart();
    bombReset(); dropReset(G.DROPS[FIRST]); wave(true); play('wave'); card('이제 진짜다!', '연기를 피해라. 깎인 숫자는 다시 차지 않는다'); if (tale) later(0.7, () => say(tale));
  }
  // 오프닝을 건너뛴 손가락이 한 번 더 닿아 튜토리얼까지 넘겨 버리지 않게 잠깐 막는다
  G.skipLearn = () => { if (Gr.peeking()) { if (G.playing) peekOff(); return; } if (tip && G.playing) { opt.sw = true; keep(); return tipOff(); } if (!les || !G.playing) return; if (les.op) Op.end(true); else if (performance.now() - les.t0 > 600) endLearn(); };

  // ---------- 떼가 몰려나오는 단계 ----------
  // 빌딩숲(open)은 길에 직장인이 쏟아지고, 구구 소굴(보너스 단계)은 좁은 방의 문에서 떼가 터져 나온다(누가 언제 나오는지는 swarm.js). 구구 소굴은 25마리마다 환풍기가 하나씩 돌아 연기가 뭉텅 빠진다
  let den = null; const fans = [], rays = [], SMOKE = [[0, 0.46], [24, 0.42], [25, 0.3], [49, 0.26], [50, 0.18], [74, 0.14], [75, 0.07], [99, 0.04], [100, 0]], fogA = new THREE.Color(), fogB = new THREE.Color(0xb9c9cc);
  function denBuild(m) {
    const bl = G.fogMat(new THREE.MeshBasicMaterial({ color: 0x15181c, side: THREE.DoubleSide })), rim = G.fogMat(new THREE.MeshBasicMaterial({ color: 0x3c4148 }));
    for (const [x, y, z, a] of m.FANS) { const g = new THREE.Group(), r = new THREE.Group(), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: 0x551111 })); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.09, 6, 20), rim), r); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.74).translate(0, 0.38, 0), bl); b.rotation.set(0, 0.5, i * Math.PI / 2, 'ZYX'); r.add(b); } lamp.position.set(0.95, 0.7, 0.05); g.add(lamp); g.position.set(x, y, z); g.rotation.y = a; g.scale.setScalar(1.05); m.group.add(g); fans.push({ r, lamp, x, y, z, v: 0, on: false, a }); }
    for (const [x, y, z] of m.RAYS) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1.2, 0.4, 0, 1.2, 0.4, 0, 0.4, -3.45, -7, 3.4, -3.45, -7, -1.2, -0.4, 0, 1.2, -0.4, 0, 0.4, -3.45, -5, 3.4, -3.45, -5], 3)); g.setIndex([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7]); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); q.position.set(x, y, z); q.rotation.y = Math.PI; q.renderOrder = 6; m.group.add(q); rays.push(q); }
  }
  function denStart(st) {
    den = { total: st.total, made: 0, killed: 0, smoke: SMOKE[0][1], vis: 9, fogD: st.dens, t: 0, blow: 0, suck: 0, fan: null, best: 0, end: false, boss: 0, puff: 0, open: !!st.open, green: 9 }; if (den.open) { den.smoke = 0; den.vis = 60; for (let i = 0; i < 9; i++) mob(true); $('den').classList.remove('hidden'); $('denM').textContent = '/' + den.total; return card(...st.card); } $('denM').textContent = '/' + den.total; fogA.set(st.fog); for (const f of fans) { f.on = false; f.v = 0; f.lamp.material.color.set(0x551111); } for (let i = 0; i < Sw.rule.first; i++) mob(true);
    $('den').classList.remove('hidden'); card(...st.card); denLook(0);
  }
  function mob(first, zone) {
    const M = G.STAGES[S.stage].mobs || ['d1', 'd2', 'd3', 'd4'], k = den.made / den.total, r = R(), type = typeof first === 'string' ? first : den.made > 5 && den.made % 14 === 13 ? M[3] : r < 0.14 + k * 0.08 ? M[2] : r < 0.5 ? M[1] : M[0], px = first === true ? G.START.x : P.x, pz = first === true ? G.START.z : P.z, far = G.ZONES[zone || 'den'].filter(q => { const d = Math.hypot(q[0] - px, q[1] - pz); return d > (first === true ? 5 : 7) && d < 24 && !E.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 1.3); });
    if (!far.length) return; den.made++; const q = far[R() * far.length | 0], e = spawn('den', type); const y = W.floorAt(q[0], q[1]); Object.assign(e, { x: q[0], z: q[1], y, home: q, alert: true, cool: 1 + R() * 3 });
    if (first !== true) { e.y = y + (den.open ? 9 : 2.3); e.st = 'drop'; if (!den.open) for (let i = 0; i < 5; i++) FX.smoke(e.x + R() - 0.5, 3.2, e.z + R() - 0.5, 2.4, 0.5); if (R() < 0.4) play('wings'); }
  }
  // 구구 소굴의 문에서 나오는 한 마리. 마지막 백 번째는 두목 몫으로 비워 둔다
  function mobAt(k, x, z) { if (!den || den.made >= den.total - 1) return null; den.made++; return Object.assign(spawn('den', k), { x, z, y: W.floorAt(x, z), home: [x, z], alert: true, see: true }); }
  // 대장: 빌딩숲은 70마리를 다 끄면, 구구 소굴은 80마리를 끄면 남은 떼와 함께 나온다. 쓰러뜨리면 끝난다
  function denBoss() {
    if (!den || mode !== 'play') return; const far = G.ZONES.den.filter(q => { const d = Math.hypot(q[0] - P.x, q[1] - P.z); return d > 8 && d < 20; }), q = (far.length ? far : G.ZONES.den)[R() * (far.length || G.ZONES.den.length) | 0], e = spawn('den', G.STAGES[S.stage].boss); Object.assign(e, { x: q[0], z: q[1], y: W.floorAt(q[0], q[1]) + (den.open ? 9 : 2.4), home: q, st: 'drop', alert: true, cool: 1.6 }); den.boss = 2; boss = e; $('den').classList.add('hidden'); if (!den.open) { den.puff = 0.3; for (let i = 0; i < 24; i++) FX.smoke(e.x + (R() - 0.5) * 2.4, 3.3, e.z + (R() - 0.5) * 2.4, 2.4, 0.6); play('bomb'); } show('bossN', 'text', e.T.name); card(e.T.name, e.T.line); play('wave'); shake = 1;
  }
  function denKill(e) {
    if (den.end) return; if (!den.open && e.T.boss) return denEnd(); if (den.open && den.boss) { if (!e || !e.T.boss) return; denEnd(); for (const o of E) if (o !== e && !o.legal && o.st !== 'dead') later(0.2 + R() * 0.8, () => { if (o.st !== 'dead' && !o.gone && den) kill(o, 0, 0, 3, false, false, true); }); return; }
    den.killed++; den.best = Math.max(den.best, S.combo); if (Sw.on) { Sw.kill(e); S.water = Math.min(100, S.water + Sw.rule.water); } if (!den.open && den.killed % 25 === 0 && den.killed < den.total) { const f = fans.find(o => !o.on); if (f) { f.on = true; den.fan = f; den.suck = 3; f.lamp.material.color.set(0x4dff7a); play('fan'); shake = Math.max(shake, 0.6); } }
    if (den.open ? den.killed >= den.total : !den.boss && den.killed >= Sw.rule.boss) { den.boss = 1; if (den.open) toast('…점심시간이 끝났나?', 'info', 1.6); later(den.open ? 2.6 : 0.5, denBoss); }
  }
  function denEnd() {
    den.end = true; if (den.open) return; $('den').classList.remove('hidden');   // 남은 수를 백까지 센다
    const f = fans.find(o => !o.on); if (f) { f.on = true; den.fan = f; den.suck = 3; f.lamp.material.color.set(0x4dff7a); } play('fan');
  }
  function denLook(dt) {
    let s = 0; for (let i = 1; i < SMOKE.length; i++) if (den.killed <= SMOKE[i][0]) { const [a, u] = SMOKE[i - 1], [b, v] = SMOKE[i]; s = lerp(u, v, (den.killed - a) / (b - a)); break; } den.puff = Math.max(0, den.puff - dt * 0.05); s = den.end ? 0 : s + den.puff; den.smoke += clamp(s - den.smoke, -0.16 * dt, 0.16 * dt); den.blow -= dt;
    const m = den.smoke, want = (0.01 + 0.37 * m ** 1.6) * (den.blow > 0 ? 0.4 : 1); den.fogD += (want - den.fogD) * (dt ? 1 - Math.exp(-2.5 * dt) : 1); den.vis = Math.min(30, 1.9 / den.fogD); G.shared.fogD.value = den.fogD; G.shared.fogM.value = 0.9 + 0.09 * m; G.shared.gain.value = lerp(1.3, 0.62, m); G.shared.fogC.value.copy(fogB).lerp(fogA, Math.min(1, m * 1.3)); for (const r of rays) r.material.opacity = (1 - m) ** 3 * 0.2;
  }
  function stepDen(dt) {
    const m = den.smoke; den.t -= dt; if (!den.open) { denLook(dt); Sw.step(dt, den); if (den.end && den.killed < den.total && den.t <= 0) { den.t = 0.03; den.killed++; } } else if (den.made < den.total && den.t <= 0 && illegal() < Math.min(PR.crowd[1], PR.crowd[0] + den.killed / 6)) { den.t = 0.8; mob(); }
    // 횡단보도에 초록불이 켜질 때마다 큰길에서 한 떼가 건너온다
    if (den.open && !den.boss && den.made < den.total && (den.green -= dt) < 0) { den.green = 13; play('chime'); toast('초록불! 떼로 건너온다', 'bad', 1.6); for (let i = 0; i < 6 && den.made < den.total && illegal() < PR.crowd[1] + 3; i++) mob(false, 'street'); }
    for (const f of fans) { f.v = lerp(f.v, f.on ? 16 : 0, 1 - Math.exp(-1.2 * dt)); f.r.rotation.z -= f.v * dt; }
    // 떠다니는 연기 덩어리, 환풍기로 빨려 가는 연기
    if (R() < m * 0.7) { const a = R() * 6.3, q = 2.5 + R() * 6; FX.p(P.x + Math.sin(a) * q, 0.4 + R() * 2.6, P.z + Math.cos(a) * q, R() - 0.5, 0.05, R() - 0.5, 3, 1.4, 0.62, 0.6, 0.56, 0.2, 1, 0, 0.5); }
    if ((den.suck -= dt) > 0) for (let i = 0; i < 3; i++) { if (R() > dt * 50) continue; const f = den.fan, x = f.x + (R() - 0.5) * 14, y = 0.3 + R() * 3.4, z = f.z + (R() - 0.5) * 14; if (x < 1.2 || z < 1.2 || x > G.SIZE[0] - 1.2 || z > G.SIZE[1] - 1.2) continue; FX.p(x, y, z, (f.x - x) * 1.5, (f.y - y) * 1.5, (f.z - z) * 1.5, 0.65, 0.7, 0.75, 0.74, 0.7, 0.45, 1, 0, -0.4); }
    show('denN', 'text', den.killed + ''); show('denF', 'width', (den.killed / den.total * 100).toFixed(0) + '%'); const c = Sw.on && den.boss ? 0 : S.combo; if (c > 1) { if (shown.combo !== c) { shown.combo = c; $('comboN').textContent = c; $('combo').className = ''; void $('combo').offsetWidth; $('combo').className = 'on' + (c >= 50 ? ' c3' : c >= 25 ? ' c2' : c >= 10 ? ' c1' : ''); $('comboT').textContent = c >= 50 ? '전설의 청소부!' : c >= 25 ? '무쌍!' : c >= 10 ? '싹쓸이!' : '콤보'; if (c === 10 || c === 25 || c === 50) play('pick'); } } else if (shown.combo !== 0) { shown.combo = 0; $('combo').className = ''; }
  }

  // ---------- 화면 글자 ----------
  let toastT = 0, hintLock = 0; const shown = {};
  function toast(t, c = 'info', d = 1.6) { d += 0.8; const e = $('toast'); e.textContent = t; e.className = 'on ' + c; toastT = d; hintLock = d; }
  const hint = t => { if (hintLock <= 0) { const e = $('toast'); if (e.textContent !== t) e.textContent = t; e.className = 'on info'; toastT = 0.3; } };
  const show = (id, p, v) => { if (shown[id + p] === v) return; shown[id + p] = v; p === 'text' ? $(id).textContent = v : p === 'cls' ? $(id).className = v : $(id).style.setProperty(p, v); };
  const pops = []; for (let i = 0; i < 8; i++) { const s = document.createElement('span'); s.className = 'pop'; $('pops').append(s); pops.push({ s, t: 9 }); } let popI = 0;
  function pop(v, text, hot) { const o = pops[popI = (popI + 1) % 8]; o.v = v.clone(); o.t = 0; o.s.textContent = text; o.s.classList.toggle('hot', hot === true || hot === 1); o.s.classList.toggle('no', hot === 'no'); }
  function faceDo(c) { const f = $('face'); f.classList.remove('nod', 'ouch'); void f.offsetWidth; f.classList.add(c); }
  G.toggleMap = v => { if (v === undefined && Gr.peeking()) return; $('map').classList.toggle('hidden', v === undefined ? undefined : !v); };
  const mc = $('map'), mx = mc.getContext('2d'), mapBg = document.createElement('canvas');
  const mapFit = (g, y = 0) => { if (G.MAP === 'town') return; if (G.ROAD) { const k = 156 / G.SIZE[0]; g.translate(0, y); return g.scale(k / 3, k / 3); } const k = Math.min(156 / G.SIZE[0], 120 / G.SIZE[1]); g.translate((156 - G.SIZE[0] * k) / 2, (120 - G.SIZE[1] * k) / 2); g.scale(k / 3, k / 3); };
  function mapInit() { mapBg.width = 156; mapBg.height = G.ROAD ? Math.ceil(156 / G.SIZE[0] * G.SIZE[1]) : 120; const g = mapBg.getContext('2d'), tw = G.MAP === 'town'; g.fillStyle = tw ? '#2b303b' : '#14161b'; g.fillRect(0, 0, 156, mapBg.height); mapFit(g); g.fillStyle = tw ? '#383a42' : '#3a332c'; g.fillRect(...(tw ? [6, 84, 144, 30] : [0, 0, G.SIZE[0] * 3, G.SIZE[1] * 3])); for (const b of G.BRUSHES) if (!b.ghost && !b.gate && !b.door && b.min[1] < (tw ? 2 : G.VOID ? 2.7 : 1.5) && b.max[1] > (tw ? 2.2 : 0.5) && (tw ? b.max[0] - b.min[0] > 0.9 : Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) > 0.7)) { g.fillStyle = G.VOID && b.tex === 'deck' ? '#b98d55' : b.max[1] < 3 ? '#565c6b' : '#8b93a6'; g.fillRect(b.min[0] * 3, b.min[2] * 3, (b.max[0] - b.min[0]) * 3, (b.max[2] - b.min[2]) * 3); } if (G.FOUNT) { g.fillStyle = '#2f8fc4'; g.beginPath(); g.arc(G.FOUNT.x * 3, G.FOUNT.z * 3, G.FOUNT.r * 3, 0, 7); g.fill(); } if (G.BOOTH) { const r = G.BOOTH.r; g.fillStyle = '#4fae6c'; g.fillRect(r[0] * 3, r[1] * 3, (r[2] - r[0]) * 3, (r[3] - r[1]) * 3); } }
  function drawMap() {
    const my = G.ROAD ? -clamp(P.z * 156 / G.SIZE[0] - 78, 0, mapBg.height - 120) : 0; mx.drawImage(mapBg, 0, my); mx.save(); mapFit(mx, my); const dot = (x, z, r, c) => { mx.fillStyle = c; mx.fillRect(x * 3 - r, z * 3 - r, r * 2, r * 2); };
    for (const c of H.spits) dot(c.x, c.z, 1.5, '#c4e874'); const low = S.water < LOW && (S.time * 4 & 1); for (const h of hyd) if (h.on) dot(h.at[0], h.at[2], low ? 4 : 2.6, '#35d6ff'); if (bomb) dot(bomb.x, bomb.z, 3.4, '#b98cff'); if (spk) dot(spk.x, spk.z, 3.4, '#7be07a'); if (G.ROLLS) for (const b of rolls) if (b.live) { mx.fillStyle = b.c; mx.beginPath(); mx.arc(b.x * 3, b.z * 3, 4.5, 0, 7); mx.fill(); } for (const i of items) dot(i.at[0], i.at[2], 2, i.kind === 'ext' ? '#ff4a3a' : i.a.kids && S.time * 4 & 1 ? '#fff' : '#ffe14f'); for (const e of E) if (!e.legal && e.st !== 'dead' && !e.hid && !e.hide) dot(e.x, e.z, e === boss ? 4 : 2, e === boss ? '#ff3b30' : '#ff7a2f');
    mx.save(); mx.translate(P.x * 3, P.z * 3); mx.rotate(-P.yaw); mx.fillStyle = 'rgba(255,255,255,.18)'; mx.beginPath(); mx.moveTo(0, 0); mx.lineTo(-22, -28); mx.lineTo(22, -28); mx.fill(); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -5); mx.lineTo(3.5, 4); mx.lineTo(-3.5, 4); mx.fill(); mx.restore(); mx.restore();
  }
  // 세계 좌표를 화면 %로. 화면 밖이면 가장자리 화살표용 방향을 준다
  function proj(x, y, z) { tmp.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const bz = tmp.z, bx = tmp.x; tmp.applyMatrix4(cam.projectionMatrix); return { x: (tmp.x + 1) * 50, y: (1 - tmp.y) * 50, on: bz < -0.1 && Math.abs(tmp.x) < 0.98 && Math.abs(tmp.y) < 1, mid: bz < -0.1 && Math.abs(tmp.x) < 0.98, right: bx > 0, d: Math.hypot(x - eye.x, z - eye.z) }; }   // mid: 위아래로 벗어났어도 앞쪽에 있다
  const marks = [];
  let bombM = null, spkM = null, newM = null; function hudInit() { spkM = document.createElement('div'); spkM.className = 'mark spk'; spkM.innerHTML = '<i></i><b></b>'; $('marks').append(spkM); bombM = document.createElement('div'); bombM.className = 'mark bomb'; bombM.innerHTML = '<i></i><b></b>'; $('marks').append(bombM); newM = document.createElement('div'); newM.className = 'mark newgun'; newM.innerHTML = '<i></i><b></b>'; $('marks').append(newM); for (let i = 0; i < Math.max(...Object.values(G.MAPS).map(m => m.HYDRANTS.length)); i++) { const d = document.createElement('div'); d.className = 'mark'; d.innerHTML = '<i></i><b></b>'; $('marks').append(d); marks.push(d); } }
  let swW = -1, noSee = 0;
  function hud(dt) {
    let near = null; const ps = hyd.map(({ on, at: h }) => { if (!on) return null; const p = proj(h[0], h[1] + 1.75, h[2]); if (!near || p.d < near.d) near = p; return p; }), low = S.water < LOW;
    ps.forEach((p, i) => { const m = marks[i], on = p && p.on && p.d > 2.2 && G.playing && !Sw.on; m.style.opacity = on ? (p === near ? 1 : low ? 0.75 : 0.45) : 0; if (on) { m.style.left = p.x + '%'; m.style.top = Math.max(9, p.y) + '%'; m.style.setProperty('--s', clamp(12 / p.d, 0.6, 1.25)); m.lastChild.textContent = p === near ? Math.round(p.d) + 'm' : ''; m.classList.toggle('low', low && p === near); } });
    for (const [m, q, o] of [[bombM, S.bomb < bombMax() && bomb, 1.55], [spkM, S.spk < SPK.max && spk, 1.75]]) { const p = q && proj(q.x, q.y + o, q.z), on = p && p.on && p.d > 2 && G.playing; m.style.opacity = on ? 0.9 : 0; if (on) { m.style.left = p.x + '%'; m.style.top = Math.max(9, p.y) + '%'; m.style.setProperty('--s', clamp(11 / p.d, 0.6, 1.1)); } }
    let ng = null, np = null; if (G.playing) for (const i of items) { if (!i.a.kids) continue; const k = WEAPONS.findIndex(w => w.id === i.kind), p = proj(i.at[0], i.at[1] + 1.9, i.at[2]); if (p.on && !(S.owned[k] && S.left[k] > 95) && (!np || p.d < np.d)) { ng = i; np = p; } } const no = np && np.d > 2; newM.style.opacity = no ? 1 : 0; if (no) { newM.style.left = np.x + '%'; newM.style.top = Math.max(12, np.y) + '%'; newM.style.setProperty('--s', clamp(9 / np.d, 0.7, 1.1)); const k = 'w' + WEAPONS.findIndex(w => w.id === ng.kind); if (newM.firstChild.className !== k) newM.firstChild.className = k; }
    if (nudgeT > 0 && (nudgeT -= dt) <= 0) delete document.body.dataset.nudge;
    if (rackT > 0 && (rackT -= dt) <= 0) show('rack', 'cls', ''); const pr = Ar.press(); show('press', 'cls', G.playing && WEAPONS[S.w].id === 'cooker' ? 'on' + (pr > 0.99 ? ' full' : '') : ''); show('press', '--p', (pr * 100).toFixed(0));
    show('bomb', 'cls', (S.bomb ? 'has' : '') + (Sw.on ? ' gauge' : '')); show('bombN', 'text', S.bomb + ''); show('spk', 'cls', S.spk ? 'has' : ''); show('spkN', 'text', S.spk + '');
    for (let i = ps.length; i < marks.length; i++) marks[i].style.opacity = 0;
    show('arrowW', 'cls', 'arrow water ' + (G.playing && low && near && !near.mid ? near.right ? 'r' : 'l' : 'hidden'));
    let seen = false, ne = null; for (const e of E) if (!e.legal && !e.hide && e.st !== 'dead') { const p = proj(e.x, e.y + 1, e.z); if (p.on && p.d < 26) seen = true; if (!ne || p.d < ne.d) ne = p; } noSee = seen ? 0 : noSee + dt;
    const go = les ? les.op ? Op.arrow() || les.at : les.go || les.at : home && !home.t ? home.at : Go.arrow() || Rd.goal(), gp = go ? proj(go[0], go[1] + 1, go[2]) : null; show('arrowG', 'cls', 'arrow goal ' + (G.playing && gp && !gp.mid ? gp.right ? 'r' : 'l' : 'hidden'));
    show('arrowT', 'cls', 'arrow target ' + (G.playing && ne && !ne.mid && !X.on && !(les && (les.i === LOOK || les.i === TAP || Op.at === 'look')) && (noSee > (les ? 0.6 : 2.5)) ? ne.right ? 'r' : 'l' : 'hidden'));
    let warn = null; for (const e of E) if ((e.st === 'wind' && e.plan !== 'spit' || e.st === 'lunge' || e.st === 'beam') && !facing(e)) warn = e; show('arrowA', 'cls', 'arrow attack ' + (G.playing && warn ? Math.cos(P.yaw) * (warn.x - P.x) - Math.sin(P.yaw) * (warn.z - P.z) > 0 ? 'r' : 'l' : 'hidden'));
    const lm = les && document.body.dataset.learn === 'look' && les.at ? proj(les.at[0], les.at[1] + 1, les.at[2]) : null; show('lookM', 'cls', lm && lm.on ? 'on' : ''); if (lm) { $('lookM').style.left = lm.x + '%'; $('lookM').style.top = lm.y + '%'; const x = lm.x * innerWidth / 100; show('lookM', '--dx', Math.round(clamp(x, 76, cam.aspect < 1 ? innerWidth - 76 : ($('pad').offsetLeft || innerWidth) - 72) - x) + 'px'); } show('autoM', 'cls', les && les.i === AIM && autoT > 0 && !hush() && I.touch && I.auto && G.playing ? 'on' : '');
    smearT = Math.max(0, smearT - dt * 1.1); show('smear', 'opacity', smearT.toFixed(2));
    // 총 위의 알림: 물이 바닥나면 소화전을 찾게 하고, 소화기를 들면 한 번 쓰고 버리는 것임을 잠깐 알린다
    const wp = WEAPONS[S.w]; if (canW !== S.w) { canW = S.w; canT = 0; document.body.classList.toggle('side', !!wp.side); } canT = single(wp) && swapT >= 0.14 && rackT <= 0 ? canT + dt : 0; const gm = mode !== 'play' || X.on ? '' : !Sw.on && !single(wp) && S.water < wp.cost && !filled ? 'dry' : canT > 0 && canT < 3.2 && !les && !(Sw.on && Sw.can > 1) ? 'can' : ''; show('gunMsg', 'cls', gm && 'on ' + gm); if (gm) { const t = gm === 'can' ? wp.can ? ['일회용 소화기!', '다 뿜으면 끝'] : ['일회용 ' + wp.tag + '!', '다 쓰면 끝'] : ['물 충전 필요!', hyd.some(h => h.on) ? '소화전을 찾아' : '소화전이 곧 다시 나온다']; if (gmT !== t.join()) { gmT = t.join(); $('gunMsg').firstChild.textContent = t[0]; $('gunMsg').lastChild.textContent = t[1]; } }
    const fi = S.air < 20 ? 4 : S.air < 40 ? 3 : S.air < 65 ? 2 : S.air < 88 ? 1 : 0; show('face', 'background-position', fi * 25 + '% 0');
    const lk = lockE && lockE.st !== 'dead' && !lockE.gone && G.playing ? proj(lockE.x, lockE.y + lockE.h * 0.62, lockE.z) : null, lo = lk && lk.on && Math.abs(lk.y - 50) > 7; show('lock', 'opacity', lo ? '1' : '0'); if (lo) { $('lock').style.left = lk.x + '%'; $('lock').style.top = lk.y + '%'; } show('fury', 'opacity', (S.air < 45 ? (45 - S.air) / 45 * (0.75 + 0.25 * Math.sin(S.time * (S.air < 20 ? 11 : 6))) : 0).toFixed(2));
    for (const o of pops) { o.t += dt; if (o.t < 1) { const p = proj(o.v.x, o.v.y + o.t * 0.9, o.v.z); o.s.style.opacity = p.on ? 1 - o.t * o.t : 0; o.s.style.left = p.x + '%'; o.s.style.top = p.y + '%'; } else if (o.s.style.opacity !== '0') o.s.style.opacity = 0; }
    show('air', 'text', Math.max(mode === 'play' ? 1 : 0, Math.ceil(S.air)) + ''); const ext = single(wp) && !filled; show('water', 'text', Math.ceil(ext ? wp.odd ? (S.left[S.w] - (wp.scrap || 0)) / wp.cost - 1e-4 : S.ext : S.water) + ''); show('waterL', 'text', ext ? wp.tag || wp.name : '물'); show('airM', 'cls', 'num' + (S.air < 25 ? ' danger' : S.air < 50 ? ' warn' : '')); show('waterM', 'cls', 'num' + (ext ? S.left[S.w] < 25 ? ' danger' : ' can' : low && !fillOn ? ' danger' : filled ? ' fill' : '')); const sw = swapT < 0.3 ? nextW : S.w; if (sw !== swW) { swW = sw; $('gunI').className = ''; void $('gunI').offsetWidth; $('gunI').className = 'w' + sw + ' turn'; } { const n = WEAPONS.some((_, i) => i && can(i)); $('swap').classList.toggle('hidden', !n); show('gunB', 'cls', n ? 'can' : ''); }
    if (boss) show('bossF', 'width', clamp(boss.hp / boss.T.hp * 100, 0, 100).toFixed(1) + '%');
    hitT -= dt; show('hit', 'cls', hitT > 0 ? 'on ' + hitKind : ''); show('haze', 'opacity', haze.toFixed(2)); hintLock -= dt; if (!tip) cardT -= dt; if (cardT <= 0) { show('card', 'cls', ''); if (boss) $('boss').classList.remove('hidden'); } else shown.cardcls = 'on'; toastT -= dt; if (toastT <= 0) $('toast').className = '';
    if (!(G.tick % 3) && !$('map').classList.contains('hidden')) drawMap();
  }

  // ---------- 매 프레임 ----------
  let handWas = false, lastA = null, stepD = 0, wasG = true, aimW = 'none', smooth = 0, lockE = null;
  function stepBirds(dt) { for (const b of birds) { b.t += dt; b.d += (R() - 0.5) * dt * 2; b.x += Math.sin(b.d) * 5 * dt; b.z += Math.cos(b.d) * 5 * dt; b.y += (2.5 + b.t * 3) * dt; b.a.step(dt); b.a.mesh.position.set(b.x, b.y, b.z); b.a.mesh.rotation.y = b.d; if (b.t > 3.4) { b.a.free(); b.gone = true; } } birds = birds.filter(b => !b.gone); }
  // 사무실을 시작하기 직전: 비상벨을 비춰 주는 동안(gear.js) 비둘기도 시간도 멈춰 있다. 숨은 비둘기는 눈길이 돌아올 때까지 감춘다
  function peek(raw) {
    I.poll(raw); I.dyaw = I.dpitch = 0; I.jump = I.melee = I.bomb = I.spk = false; X.air(0, 0); X.haze(P); view(0); for (const e of E) { if (e.hide && !(e.a.mesh.visible = Gr.peekBack())) continue; if (e.hide) e.a.play('idle'); draw(e, raw); } if (Gr.peekStep(raw, cam)) return peekOff();
    cam.updateMatrixWorld(); eye.copy(cam.position);
  }
  // 앞 판에서 뿜던 물줄기, 총구의 빛, 싸움 음악이 남아 있지 않게 하고 시작한다
  function peekOn() { FX.jet(false, eye, fwd, 5, 9); flashV = 0; lastFire = 9; A.heat = 0; A.boss = false; heatT = 0; Gr.peek(true); }
  function peekOff() { Gr.peek(false); for (const e of E) e.a.mesh.visible = true; view(0); swapT = 0.14; sayT = sayT && 1.8; toast(G.STAGES[S.stage].name, 'info', 1.6); }
  function update(dt, raw) {
    if (Gr.peeking()) return peek(raw); if (Sn.on) { lastFire += dt; swapT = 9; return Sn.update(dt, raw); }
    S.time += dt; S.total += raw; I.poll(raw); if (les && les.op) Op.input(); P.yaw += I.dyaw; if (I.free) P.pitch = clamp(P.pitch + I.dpitch, -1.35, 1.35); else { P.pitch *= Math.exp(-14 * raw); I.level = false; } if (I.level) { I.level = false; smooth = 1; } if (smooth > 0) { P.pitch *= 1 - Math.min(1, raw * 16); smooth -= raw * 5; if (I.dpitch) smooth = 0; } I.dyaw = I.dpitch = 0;
    // 이동: 바닥에서는 빨리 붙고 빨리 멈추고, 공중에서는 살짝만 조절
    const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), n = Math.max(1, Math.hypot(I.f, I.s)), tx = (-sn * I.f + cs * I.s) / n * SPEED * (stuck ? 0.45 : 1), tz = (-cs * I.f - sn * I.s) / n * SPEED * (stuck ? 0.45 : 1), moving = Math.hypot(tx, tz) > 0.3, k = P.ground ? (moving ? 13 : 11) : 2.4;
    P.vx += (tx - P.vx) * (1 - Math.exp(-k * dt)); P.vz += (tz - P.vz) * (1 - Math.exp(-k * dt)); P.vy -= GRAV * dt; if (I.jump) { I.jump = false; if (P.ground) { P.vy = JUMP * (stuck ? 0.75 : 1); P.ground = false; play('jump'); } }
    const vy0 = P.vy; if (Op.rail()) { P.vx = P.vy = P.vz = 0; P.ground = true; eyeY = P.y; } else { hydBump(P); W.move(P, dt); if (Sw.on) Sw.keep(P); } if (G.VOID) edgeP(dt); if (P.ground && !wasG && vy0 < -4) { rec.sy = -0.05; play('land'); } wasG = P.ground; eyeY = Math.abs(P.y - eyeY) > 1.5 ? P.y : lerp(eyeY, P.y, 1 - Math.exp(-18 * dt));
    const sp = Math.hypot(P.vx, P.vz); if (P.ground) { bob += sp * dt * 1.55; stepD += sp * dt; if (stepD > 2.5) { stepD = 0; play('step'); } }
    // 물 채우기
    const filling = filled = !!stepHyd(dt); fillOn = filling && S.water < 70; stillT = sp < 1.2 ? stillT + dt : 0; if (filling && (fillT -= dt) < 0) { fillT = 0.1; play('fill'); }
    for (const j of jobs) if ((j.t -= dt) <= 0) { j.done = true; j.fn(); } jobs = jobs.filter(j => !j.done);
    let room = pend.length ? CAP - illegal() : 0; for (const q of pend) if ((q.t -= dt) <= 0 && room-- > 0) { q.done = true; const e = spawn(q.z, q.k, true); e.alert = R() < 0.7; } pend = pend.filter(q => !q.done);
    heatT -= dt; if (heatT < 0) { heatT = 0.25; let n = 0; for (const e of E) if (e.alert && !e.legal && !e.dummy && e.st !== 'dead' && Math.hypot(e.x - P.x, e.z - P.z) < 22) n++; A.heat = n > 5 || S.air < 35 ? 3 : n > 2 ? 2 : n || les ? 1 : 0; A.boss = !!boss; }
    view(dt); // 총알이 나갈 방향을 먼저 정한다
    I.easy = !!les && les.i === TAP; if (hush()) { I.fire = false; autoT = 0; cd = 0.3; } const w = WEAPONS[S.w], hand = I.fire, edge = hand && !handWas; handWas = hand; autoT -= dt; if (autoT > 0 && I.touch && I.auto && (!single(w) || ammo(w) > 0)) I.fire = true; cd -= dt; if (les && les.i === TAP) { if (edge) les.q = 1; if (les.q && cd <= 0) { I.fire = true; les.q = 0; } } emptyT -= dt; mopT += dt; if (I.meleeOn) { if (w.can && swapT >= 0.3 && Sw.ahead()) I.fire = true; else I.melee = true; } if (I.melee) { I.melee = false; if (mopT > mopC.cd && swapT >= 0.3) swing(); } if (!mopHit && mopT >= MOP.hit) mop(); lastFire += dt; const p0 = pumpT; pumpT += dt; if (S.w === 0 && p0 < 0.26 && pumpT >= 0.26) { play('rack'); rec.vz -= 1.3; rec.vr -= 1.8; }
    if (swapT < 0.3) { const q = swapT; swapT += dt; if (q < 0.14 && swapT >= 0.14) S.w = nextW; }
    else if (I.fire && cd <= 0 && mopT > 0.34 && !(w.odd && Ar.wait(w, autoT > 0 && !hand, edge, lastA))) { if (single(w) ? ammo(w) > 0 : S.water >= w.cost * 0.9) fire(w); else if (!single(w) && emptyT <= 0) dribble(); }
    for (const i of ONE) if (S.owned[i] && !(S.left[i] > 0)) { if (i !== S.w) { S.owned[i] = false; if (rackT > 0) rack(); } else if (swapT >= 0.3 && lastFire > 0.45) dropCan(i); }   // 새 물총은 마지막 한 발이 나가는 것을 보고 버린다
    if (S.water > 20) dryT = 0;
    // 조준점 색과 감속
    lookT -= raw; if (lookT <= 0) { lookT = 0.06; const a = lastA = assist(w), h = a && !I.free ? null : trace(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z, W.ray(eye.x, eye.y, eye.z, fwd.x, fwd.y, fwd.z, rng(w)).t); aimW = h && !(den && h.t > sight()) ? (h.e.legal ? 'no' : 'yes') : a ? 'yes' : 'none'; lockE = a && a[3]; I.slow = aimW === 'yes' && !a?.[5] ? 0.62 : 1; if (I.touch && I.auto && !(les && les.i === TAP)) { autoN = autoAim(w, a) ? autoN + 1 : 0; if (autoN > 1) autoT = 0.14; else if (w.id === 'cooker') autoT = 0; } show('cross', 'cls', aimW); }
    if (G.FLOW && (flowT -= dt) < 0) { flowT = 0.3; W.flowTo(P.x, P.z); }
    flyIn(dt); for (const e of E) think(e, dt); E = E.filter(e => !e.gone);
    stepBirds(dt);
    H.step(dt); coughT -= dt; breathT -= dt; haze = Math.max(0, haze - dt * 0.9); if (mode !== 'play') return;
    Ar.step(dt); Gd.step(dt, S.w === GAT && I.fire && S.water >= Gd.W.cost * 0.9); if (mode !== 'play') return; stepItems(dt); stepCans(dt); stepSpit(dt); S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
    if (G.TRAIN) stepTrain(dt); stepShow(dt); stepRolls(dt); if (mode !== 'play') return; stepBomb(dt); if (mode !== 'play') return; stepSpk(dt); if (G.SECRET && !found && P.x > G.SECRET.x0 && P.x < G.SECRET.x1 && P.z > G.SECRET.z0 && P.z < G.SECRET.z1) { found = true; S.bomb = Math.max(S.bomb, bombMax()); play('pick'); toast('숨은 방 발견! 물폭탄 ' + S.bomb + '개', 'good', 2.4); }
    if (les) stepLearn(dt, raw); stepTip(dt); stepUp(dt); if (den) stepDen(dt); if (S.air <= 0 && !X.on) return finish('air');
    const st = G.STAGES[S.stage], last = st.waves.length - 1; if (les && !les.op) { X.air(dt, 1); X.haze(P); } if (!les) { X.air(dt, st.fin ? -1 : den ? den.boss ? 1 : 0.55 + 0.45 * den.killed / den.total : S.wave >= last ? 1 : 0.55 + 0.35 * S.wave / Math.max(1, last)); X.haze(P); if (!tip && sayT > 0 && (sayT -= dt) <= 0) say(st.say); } if (sayN > 0 && (sayN -= dt) <= 0) $('say').className = ''; if (Rd.on) Rd.step(dt, !!les); if (X.on) { S.air = Math.max(1, S.air); X.step(raw); return; } if (st.fin) return stepHome(dt); if (S.air <= 0) return finish('air');
    if (Go.on) return Go.step(dt);
    if (crowd) { /* 둘째 떼부터의 모양을 아직 받는 중이다 */ }
    else if (waveT > 0) { waveT -= dt; if (waveT <= 0 && illegal() + pend.length === 0) nextWave(); }
    // 몇 마리 안 남으면 쉴 틈 없이 다음 떼가 온다. 보스 앞에서만 한숨 돌린다
    else if (!den && !les && !G.ROAD && S.wave < last - 1 && S.time > waveAt + 6 && illegal() + pend.length <= PR.over[S.stage]) nextWave();
    // 처음 하는 사람에게 한 번씩 알려 준다
    if (S.stage === G.ORDER[0] && S.killed === 0 && !les && !taught && S.time > 1.8 && S.time < 5) hint('담배 문 비둘기를 쏘세요. 흡연부스 안은 안 됩니다');
    if (S.stage === G.ORDER[0] && S.time > 7) { if (S.water < LOW) tell('water', '물이 모자라면 소화전으로'); else if (E.some(e => !e.legal && e.st === 'smoke' && dist(e) < 2.6)) tell('mop0', '붙으면 대걸레로! ' + (I.touch ? '아래 대걸레 버튼' : '오른쪽 버튼이나 V'), 'mop'); }
  }
  function view(dt) {
    const sp = P.ground ? Math.min(1, Math.hypot(P.vx, P.vz) / SPEED) : 0; const sh = shake * shake * 0.05; shake = Math.max(0, shake - dt * 3.2);
    for (const [a, v, k, c] of [['z', 'vz', 210, 19], ['r', 'vr', 190, 17], ['p', 'vp', 170, 21]]) { const s = Math.min(dt, 0.033); rec[v] += (-rec[a] * k - rec[v] * c) * s; rec[a] += rec[v] * s; } rec.roll *= Math.exp(-9 * dt); rec.sy *= Math.exp(-9 * dt);
    cam.rotation.set(P.pitch + rec.p + Sn.kick + (R() - 0.5) * sh, P.yaw + (R() - 0.5) * sh, rec.roll + Sn.roll + (R() - 0.5) * sh - I.s * 0.012 * sp); cam.position.set(P.x, eyeY + EYE + Math.sin(bob * 2) * 0.028 * sp + rec.sy, P.z); cam.fov = Sn.on ? Sn.fov(baseFov) : baseFov + clamp(rec.z * 9, -2, 4); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    eye.copy(cam.position); fwd.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); up.crossVectors(right, fwd);
    const w = WEAPONS[S.w], g = guns[S.w], q = swapT < 0.3 ? 1 - Math.abs(swapT - 0.15) / 0.15 : 0, calm = lastFire < 0.4 ? 0.3 : 1; guns.forEach((o, i) => { if (o) o.mesh.visible = i === S.w && mode !== 'title' && !(les && les.op && Op.bare()); });
    const ps = w.tall && vc.aspect < 1 ? w.tall : w.pos; g.mesh.position.set(0.015 + (w.side ? ps[0] : 0) + Math.sin(bob) * 0.013 * sp * calm, ps[1] - 0.035 + Math.abs(Math.cos(bob)) * -0.013 * sp * calm - q * 0.35 + rec.sy * 0.6, ps[2] + rec.z * 0.62); g.mesh.rotation.set(rec.r * 0.5 - q * 0.8 + (w.tilt || 0), rec.roll + (w.yaw || 0), rec.roll * 2 + Math.sin(bob) * 0.012 * sp); if (w.hold) { const n = clamp((cam.aspect - 0.3) * 0.8, 0, 1); g.mesh.position.x += w.hold[0] * n; g.mesh.position.y += w.hold[1]; g.mesh.rotation.y += w.hold[2] * n; g.mesh.rotation.z += w.hold[3]; }   // 옆구리의 장식이 보이게 비껴 든다(총구는 그대로 가운데)
    const mt = mopT / (mopC.time || 0.42), on = mt < 1, mx0 = Sw.on ? Sw.dir : 1; mopA.mesh.visible = on; if (on) { const k = clamp((mt - (Sw.on ? 0.06 : 0.24)) / (Sw.on ? 0.55 : 0.42), 0, 1), e1 = 1 - (1 - k) ** 2, o = mt > 0.7 ? (mt - 0.7) / 0.3 : 0; g.mesh.position.y -= 0.28 * Math.sin(Math.min(1, mt * 1.15) * Math.PI); mopA.mesh.position.set(lerp(0.62, -0.42, e1), lerp(-0.12, -0.3, e1) - o * 0.6, -0.55 - Math.sin(e1 * Math.PI) * 0.25); mopA.mesh.rotation.set(lerp(0.75, 0.1, e1), lerp(-0.9, 1.15, e1) * mx0, lerp(-0.6, 0.7, e1) * mx0); mopA.mesh.position.x *= mx0; mopA.u.lit.value.copy(g.u.lit.value); }
    const jon = w.can && lastFire < 0.13 && mode === 'play'; if (jon) { g.mesh.position.x += (R() - 0.5) * 0.008; g.mesh.position.y += (R() - 0.5) * 0.008; } jetP.copy(eye).addScaledVector(fwd, 0.95).addScaledVector(up, -0.27).addScaledVector(right, 0.015); jetAt.copy(eye).addScaledVector(jetD, Math.max(2, jetL)).sub(jetP).normalize(); FX.jet(jon, jetP, jetAt, Math.max(0.6, jetL - 0.8), dt);
    if (g.jug) jugStep(g, dt); G.tank.leakStep(dt);
    G.lightAt(P.x, P.z, lit); g.u.sunK.value += (G.sunK - g.u.sunK.value) * Math.min(1, dt * 6); g.u.lit.value.set(lit[0] * 0.9 + 0.22, lit[1] * 0.9 + 0.22, lit[2] * 0.9 + 0.22); g.u.flash.value.set(0.6, 0.95, 1, flashV * 0.22); flashV = Math.max(0, flashV - dt * 7); G.shared.dc.value[0].set(0.35 * flashV, 0.9 * flashV, 1.2 * flashV); Ar.view(g, w, dt, lastFire); Gd.view(w.lux && g, dt);
  }
  // 통 속의 물: 남은 만큼 차 있고, 쏘거나 뛰거나 돌면 출렁인다
  const slo = { x: 0, vx: 0, z: 0, vz: 0, yaw: 0 };
  function jugStep(g, dt) {
    const s = Math.min(dt, 0.033), dy = clamp(Math.atan2(Math.sin(P.yaw - slo.yaw), Math.cos(P.yaw - slo.yaw)), -0.3, 0.3); slo.yaw = P.yaw; slo.vx += (-slo.x * 90 - slo.vx * 5) * s + dy * 5 + (I.s * 0.9 + Math.sin(bob) * 0.8) * s * 3; slo.vz += (-slo.z * 90 - slo.vz * 5) * s - rec.vz * s * 1.6 - I.f * s * 2; slo.x = clamp(slo.x + slo.vx * s, -0.5, 0.5); slo.z = clamp(slo.z + slo.vz * s, -0.5, 0.5);
    const od = WEAPONS[S.w].odd, lv = od ? S.left[S.w] : S.water, low = lv < LOW && !(filled && !od) && mode === 'play'; g.jug.set(lv / 100, filled && !od ? 1 : lastFire < 0.2 ? 0.45 : 0, low ? 0.55 + 0.45 * Math.sin(S.time * 9) : 0, slo.x, slo.z, dt); g.jug.light(g.u.lit.value.toArray());
  }
  let last = 0, fpsT = 0, fpsN = 0; G.tick = 0; G.fps = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; G.tick++; fpsT += raw; fpsN++; if (fpsT > 1) { G.fps = Math.round(fpsN / fpsT); fpsT = fpsN = 0; }
    if (mode === 'load' || dark) return; if (badShader) { badShader = false; W.fallback(); } let dt = raw; if (slowT > 0) { slowT -= raw; dt *= 0.12; }
    G.shared.time.value += dt;
    if (mode === 'play') update(dt, raw); else if (mode === 'fall') stepFall(raw); else if (mode === 'title' || mode === 'over') { S.time += dt; if (mode === 'over') { X.idle(raw); if (den && den.end && !den.open) denLook(raw); if (birds.length) stepBirds(dt); } const t = now / 1000 * 0.07, home = mode === 'title' && G.MAP === 'city'; cam.fov = baseFov; const [cx, cz, rx, rz, cy, lz] = G.CAM; cam.position.set(cx + Math.sin(t) * rx, cy, cz + Math.cos(t) * rz); cam.lookAt(cx, 1.6, lz); if (mode === 'over' && X.mk < 0) { P.yaw += raw * 0.09; cam.position.set(P.x, eyeY + EYE, P.z); cam.rotation.set(0.04, P.yaw, 0); } if (home) titleCam(dt, now); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); eye.copy(cam.position); if (Sn.on) Sn.idle(dt); for (const e of E) { if (e.st === 'dead') continue; if (e === star) e.puff = 1; else if (home && Math.hypot(e.x - 40, e.z - 14) < 6) { e.a.mesh.visible = false; continue; } e.puff -= dt; if (e.puff < 0) { e.puff = 0.35; e.a.mouth(tmp); FX.smoke(tmp.x, tmp.y, tmp.z, 0.8); } draw(e, dt); } }
    if (mode !== 'pause') { weird(); FX.step(dt); drawCigs(); hud(raw); }
    skyM.position.copy(cam.position); paint((mode === 'play' || mode === 'pause' || mode === 'fall') && !Gr.peeking() && !(Sn.on && Sn.scoped()));
  }
  function paint(gun) { if (G.gfx.on && G.gfx.render(vs, vc, gun)) return; rd.clear(); rd.render(scene, cam); if (gun) { rd.clearDepth(); rd.render(vs, vc); } }

  // ---------- 단계 ----------
  function clearAll() { Sn.off(); if (les) learnOff(); tipOff(); Gr.peek(false); Ar.clear(); Gd.clear(); FX.clear(); for (const e of E) e.a.free(); for (const b of birds) b.a.free(); H.clear(); for (const i of items) i.a.free(); E = []; birds = []; items = []; for (const c of cans) c.a.free(); cans = []; pend = []; jobs = []; boss = null; $('boss').classList.add('hidden'); }
  // CAP: 한꺼번에 나와 있는 수. 넘치는 녀석은 줄 서 있다가 자리가 나면 날아온다(폰이 버벅이지 않게)
  const CAP = 12;
  // 새 캐릭터는 혼자 먼저 나와 이름을 알리고, 조금 뒤 나머지가 온다
  function wave(air = S.wave > 0) {
    const L = G.STAGES[S.stage].waves[S.wave], kind = k => TYPES[k.replace('!', '')], n0 = L.some(q => q[1][0] === '!' || chief(kind(q[1]))); let i = 0, name = null, live = illegal(); waveAt = S.time; for (const [z, k] of L) {
      const T = kind(k), lead = k[0] === '!' || chief(T); if (!lead && (n0 || live >= CAP)) { pend.push({ z, k, t: (n0 ? 3.2 : 1) + i++ * 0.35 }); continue; } live++;
      const e = spawn(z, k.replace('!', ''), air); if (T.boss || T.mini) { boss = e; e.alert = true; show('bossN', 'text', T.name); } if (S.wave > 0) e.alert = lead || R() < 0.85; if (k[0] === '!') name = T;
    }
    if (S.wave > 0) play('wave'); if (boss && chief(boss.T)) card(boss.T.name, boss.T.line); else if (name) card(name.name, name.tip); else if (S.wave > 0) toast('비둘기 떼가 또 날아온다!', 'bad', 2.2);
  }
  // 주인공이 단계에 들어서며 하는 혼잣말
  let sayT = 0, sayN = 0; function say(t, calm) { $('sayT').textContent = t; $('say').className = 'on'; sayN = 4.4; if (calm) return; play('cough', 0.5); faceDo('ouch'); }
  let cardT = 0; function card(a, b) { show('cardN', 'text', a); show('cardT', 'text', b); show('card', 'cls', 'on'); cardT = 3.4; }
  function nextWave() { if (Go.on) { Go.off(); S.wave = G.STAGES[S.stage].waves.length - 2; } S.wave++; if (S.wave >= G.STAGES[S.stage].waves.length) return finish('clear'); wave(); }
  let waveAt = 0;
  // 마지막 단계 뒤: 맑아진 단지를 정문에서 우리 동 현관까지 걸어간다. 남은 숫자는 공장에서 가져온다
  let home = null;
  async function homecoming() {
    const i = G.STAGES.findIndex(s => s.fin), keep = [S.air, S.spitN, S.spitC], doors = [30, 0.12, 42.2]; await loadStage(i); [S.air, S.spitN, S.spitC] = keep;
    for (const q of items) q.a.free(); items = []; hydOff(); Object.assign(P, { x: 30, z: 7.6, y: 0, yaw: Math.PI }); eyeY = P.y; X.mk = -1; X.bow(P, 0.34); A.bright(true); home = { at: doors, t: 0, b: 0, all: 0 }; ready2(); toast('맑아진 집 앞', 'good', 2.4);
  }
  function stepHome(dt) {
    X.mk = -1; dropReset(null); if (!home) return; home.all += dt; if ((home.b -= dt) < 0 && birds.length < 12) { home.b = 0.5 + R() * 0.7; const a = P.yaw + Math.PI + (R() - 0.5) * 1.6, d = 6 + R() * 12, x = clamp(P.x + Math.sin(a) * d, 2, 50), z = clamp(P.z + Math.cos(a) * d, 2, 40); bird(x, W.floorAt(x, z) + 0.2, z, a + R() - 0.5); if (R() < 0.3) play('wings'); }
    if (home.t) { Op.homeStep(P, dt); if ((home.t += dt) > 5) { home = null; Op.homeEnd(); $('word').className = ''; Object.assign(P, { x: 30, z: 40.4, yaw: 0, pitch: 0 }); view(0); finish('clear'); } return; }
    if (Math.hypot(P.x - home.at[0], P.z - home.at[2]) < 2.2) { home.t = 0.01; Op.homeward(P); play('win'); say('다녀왔습니다!'); $('word').textContent = '집 도착!'; $('word').className = 'on'; for (let i = 0; i < 6; i++) { const x = 25 + R() * 10; bird(x, 0.3, 30 + R() * 4, R() * 6.3); } }
  }
  function setSky(k) { G.skyTop.material.color.set(G.SKY[k][0]); if (skyM.material.map) skyM.material.map.dispose(); const t = new THREE.CanvasTexture(G.skyCanvas(k)); t.magFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; t.colorSpace = THREE.NoColorSpace; skyM.material.map = t; skyM.material.needsUpdate = true; }
  // 구구 소굴은 쉴 틈이 없어서, 도중에 처음 나오는 것(소화기, 빛기둥, 물폭탄, 물줄기)을 불러오는 화면 뒤에서 한 번 그려 둔다. 안 그러면 처음 나오는 순간 멈칫한다
  function warm() {
    const off = [], x = P.x - Math.sin(P.yaw) * 3, z = P.z - Math.cos(P.yaw) * 3, at = [x, W.floorAt(x, z), z]; let it = null;
    try {
      item('ext', at); it = items.pop(); beacon(it.a, at); bombRise([x, z]); view(0); FX.jet(true, eye, fwd, 5, 1); for (const r of [scene, vs]) r.traverseVisible(o => { if (o.frustumCulled) { o.frustumCulled = false; off.push(o); } });
      paint(true);
    } catch (e) { G.shaderErrors.push('warm ' + e); }
    for (const o of off) o.frustumCulled = true; if (it) it.a.free(); bombOff(); FX.jet(false, eye, fwd, 5, 9);
  }
  // 첫 장면에 나올 것을 불러오는 화면 뒤에서 미리 그려 둔다. 안 그러면 단계가 열리는 순간 몇 초씩 굳는다. lift: 오프닝의 엘리베이터 칸까지
  const ride = new THREE.PerspectiveCamera(); let inkA = null; async function ink(lift, step) {
    try {
      let a = null; const x = P.x - Math.sin(P.yaw) * 4, z = P.z - Math.cos(P.yaw) * 4; FX.smoke(x, P.y + 1.4, z, 1); FX.splash(x, P.y + 1.2, z, 0, 0.3, 1, 8, 1); FX.step(0.001); const at = () => view(0); let list = [[scene, cam, false, at], [vs, vc, true, at]];
      if (lift) { G.gfx.veil(true); Op.show(true); a = inkA ||= new G.Actor('pigeon'); a.mesh.position.set(30, 0, 39); scene.add(a.mesh); list = [[scene, cam, false, () => { cam.position.set(30, EYE, 42.2); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); }], list[1]]; } await G.gfx.warm(list, step); view(0); paint(true); await G.gfx.settle(); if (lift) { Op.show(false); a.mesh.removeFromParent(); }   // 버리면 셰이더도 함께 버려져서 그대로 둔다
    } catch (e) { G.shaderErrors.push('ink ' + e); } FX.clear();
  }
  // 엘리베이터에 타고 있는 동안 바깥(1단계 지도)을 준비한다: 빛 굽기, 고운 그림, 흡연구역 사람, 셰이더. 그동안 바깥은 그리지 않는다. 다 되면 land가 비고 공동현관 문이 열린다
  let land = null, loadN = 0;
  function outside(i, st) {
    const n = loadN, here = () => n === loadN; G.gfx.busy = true; G.gfx.veil(true); ride.copy(cam); ride.rotation.set(0, P.yaw, 0); ride.position.set(P.x, P.y + EYE, P.z); ride.updateMatrixWorld();
    G.stageModels(i, null, true)?.then(() => here() && spawnLegal()) ?? spawnLegal(); const dress = Promise.race([G.gfx.dressed, G.gfx.wait()]);
    return land = (async () => { try { await Promise.all([W.bake(st, () => {}), dress]); propLight(); if (G.gfx.relight) G.gfx.relight(); G.gfx.veil(false); const w = G.gfx.warm([[scene, ride]]); G.gfx.veil(true); await w; await G.gfx.settle(); } catch (e) { G.shaderErrors.push('outside ' + e); } G.gfx.veil(false); G.gfx.busy = false; land = null; })();
  }
  function propLight() { for (const p of props) { if (p.m !== G.MAP) continue; G.lightAt(p.at[0], p.at[1], lit); p.a.u.lit.value.set(lit[0] + 0.1, lit[1] + 0.1, lit[2] + 0.1); if (p.a.u.sunK) p.a.u.sunK.value = G.sunK; if (p.mat) p.mat.color.setRGB(...lit.map(v => Math.min(1.2, v + 0.1))); } }
  // show: 첫 화면(2단계 앞 거리)이나 오프닝에 쓸 때. 1단계를 show로 열면 엘리베이터만 준비해서 바로 타고, 바깥은 outside가 이어서 한다
  async function loadStage(i, show) {
    mode = 'load'; if (land) { G.bar.open(G.STAGES[i].name + ' 준비 중'); await land; } loadN++; const lift = show && i === FIRST; S.stage = i; S.wave = 0; S.air = 100; S.bomb = Math.min(S.bomb, BOMB.max); const st = G.STAGES[i]; if (!dark) G.bar.open(st.name + ' 준비 중'); clearAll(); Go.off(); den = null; home = null; $('den').classList.add('hidden'); $('combo').className = ''; W.use(st.map || 'town'); mapInit(); A.room(st.air || st.map); if (!st.fin) A.bright(false); G.shared.gain.value = 1; G.shared.fogM.value = 0.9;
    // 막대: 캐릭터, 빛 굽기, 셰이더. 처음 여는 동안에는 그때까지 온 자리(G.files)에서 이어 간다
    const b0 = G.loaded ? 0 : G.files + 0.1, bar = (v, next = v + 0.1) => G.bar(b0 + (1 - b0) * v, b0 + (1 - b0) * Math.min(1, next)); bar(0, 0.3); if (G.gfx.want === undefined) G.gfx.start(opt.q);
    // 캐릭터 받기, 그림 받기, 빛 굽기를 한꺼번에 한다
    let pm = 0, pb = 0; const both = () => bar(pm * 0.3 + pb * 0.34), work = lift ? null : Promise.all([G.stageModels(i, p => { pm = p; both(); }, show), G.gfx.ready(st.map), W.bake(st, p => { pb = p; both(); }), st.snipe && G.openModels(Sn.models(st))]);
    for (const k of ONE) if (!(S.left[k] > 0)) S.owned[k] = false;   // 마지막 한 발을 쏘자마자 단계가 끝났으면 여기서 버린다
    // 줍는 것의 모양은 첫 단계에서만 기다리지 않고 뒤에서 연다(첫 시작이 늦어지지 않게). 다 열린 것부터 나온다
    if (!show) { await restGuns(); const all = st.snipe ? 0 : oddLoad(); if (i !== G.ORDER[0]) await all; { const m = MAIN(i), up = m === GAT && st.special && !S.owned[GAT]; S.owned[1] = m === 1 || up; S.owned[GAT] = m === GAT && !up; upT = up ? 0.6 : 0; if (m === GAT) await Gd.load(); } }
    await work; G.shared.fogC.value.set(st.fog); G.shared.fogD.value = st.dens; setSky(st.sky); X.reset(st); G.sky = skyM; G.gfx.enter(st);
    if (!st.open && !lift) spawnLegal(); S.time = 0; quiet = noiseT = smearT = 0; mopT = 9; mopHit = true; ungoo(true); spitG = 4; stuck = false; S.spitN = S.spitC = 0; flowT = 0; found = false; trainReset(); showReset(); Rd.reset(roadC); Sw.reset(st.den ? swarmC : null); bombReset(); spkReset(); dropReset(show ? null : G.DROPS[i]);
    if (st.snipe) { hydOff(); hyd = []; } else hydReset(); sayT = 0; $('say').className = ''; if (show) X.mk = 0; else { sayT = st.say ? 1.1 : 0; if (st.den) denStart(st); else if (st.goal) Go.start(goalC, st); else if (!st.snipe) wave(); } for (const o of decor) { o.visible = (st.strange || 0) >= o.userData.lv; o.position.y = G.VOID ? -6 : 0; }
    propLight();
    Object.assign(P, { x: G.START.x, y: G.START.y, z: G.START.z, yaw: G.START.yaw, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true }); eyeY = P.y; safe = [P.x, P.y, P.z]; if (!show && i === G.ORDER[1]) { if (opt.sw) S.w = 1; else { S.w = 0; tip = { t: 0, ok: 0 }; } } if (!can(S.w)) S.w = [GAT, 1].find(can) ?? 0; nextW = S.w; if (!WEAPONS[S.w].can) preW = S.w; else if (!preW || !can(preW)) preW = baseGun(); baseW = single(WEAPONS[S.w]) ? baseGun() : S.w; waveT = 0; S.water = 100; S.complaints = 0; S.combo = 0; haze = shake = 0;  if (!show && i === G.ORDER[1] && !tip) card(WEAPONS[1].name, (I.touch && I.auto ? '맞추고' : '누르고') + ' 있으면 잇달아 나간다'); if (st.snipe) Sn.start(snC, st); bar(0.66, 0.9); await ink(lift, p => bar(0.66 + p * 0.28, 0.98)); if (lift) outside(i, st); if (Sw.on) warm(); $('load').classList.add('hidden');
  }
  let ready = false, act = null, lockUntil = 0;
  let altF = null;
  function overlay(title, desc, go, fn, keys, alt) { altF = alt ? alt[1] : null; $('alt').textContent = alt ? alt[0] : ''; $('alt').classList.toggle('hidden', !alt); $('overlay').classList.remove('ko', 'ask'); $('overlay').classList.toggle('home', mode === 'title'); $('opts').classList.add('hidden'); cardT = 0; show('card', 'cls', ''); $('title').textContent = title; $('desc').innerHTML = desc; $('go').textContent = go; $('ol').classList.toggle('hidden', mode !== 'title'); $('ot').classList.toggle('hidden', mode !== 'title' || startAt !== FIRST); G.toggleMap(false); $('keys').classList.toggle('hidden', !keys); $('overlay').classList.remove('hidden'); act = fn; lockUntil = performance.now() + 700; document.body.classList.remove('play'); }
  G.home = () => mode === 'title' || dark === 1;   // 첫 화면에 있나(새로 올라온 게임으로 바꿔도 되는 때. index.html)
  G.go = () => { if (dark === 1 && !ready) { dark = 2; A.start(); I.lock(); return Op.call(); } if (!ready || !act || performance.now() < lockUntil) return; const f = act; act = null; A.start(); I.lock(); f(); };
  const goAlt = () => { if (!altF || !act || performance.now() < lockUntil) return; if (altF === quit || altF === ask) { act = null; return void altF(); } act = altF; G.go(); };   // 끝내러 갈 때는 마우스를 잡거나 전체 화면을 켜지 않는다
  function run() { $('overlay').classList.add('hidden'); document.body.classList.add('play'); I.reset(); I.dyaw = I.dpitch = 0; mode = 'play'; G.playing = true; A.pause(false); }
  function stop(m) { if (m !== 'pause') Gd.clear(); G.playing = false; I.reset(); mode = m; if (document.exitPointerLock) document.exitPointerLock(); }
  G.pause = () => { if (!G.playing) return; stop('pause'); A.pause(true); overlay('잠깐 멈춤', (G.STAGES[S.stage].special ? '보너스 스테이지<br>' : G.no(S.stage) ? G.no(S.stage) + '단계 ' : '') + G.STAGES[S.stage].name + '<br>' + (Sn.on ? Sn.stats() : stats()), '계속하기', run, !Sn.on, ['종료', ask]); };
  // 종료(DY 2027-01-02: 정지 버튼 옆에). 잘못 눌러도 안 끝나게 한 번 묻고, 화면 아무 데나 누르면 이어서 한다. PC는 마우스가 잡혀 있어 멈춤 화면의 종료로 나간다
  function ask() { overlay('게임을 끝낼까요?', '첫 화면으로 나갑니다. 지금까지 한 것은 남지 않습니다.', '계속하기', run, false, ['종료', quit]); $('overlay').classList.add('ask'); }
  G.exit = () => { if (!G.playing) return; stop('pause'); A.pause(true); ask(); };
  async function quit() { Op.quit(); Gd.clear(); crowd = null; away = false; fresh(); $('word').className = ''; await loadStage(0, true); A.pause(document.hidden); title(); }
  function title() { mode = 'title'; overlay('구구', '', '시작', begin1); }
  const fresh = () => Object.assign(S, { air: 100, water: 100, killed: 0, owned: bare(), w: 0, shots: 0, hits: 0, total: 0, bomb: 0, spk: 0, left: WEAPONS.map(() => 0) });
  const stats = got => '끈 담배 <b>' + S.killed + '개</b> · ' + Math.floor(S.total / 60) + '분 ' + Math.floor(S.total % 60) + '초' + (got ? '' : '<br>남은 비둘기 ' + (den ? den.total - den.killed : illegal() + pend.length) + ' · 민원 ' + S.complaints + '/' + MAXC + ' · 침 자국 ' + H.spits.length);
  // 0이 되면 콜록대다 뒤로 넘어간다. 다 넘어간 뒤에 결과를 보여 준다
  // 순서: 화면이 잿빛으로 물들며 '0'이 뜬다 -> 기침하며 외친다 -> 뒤로 넘어간다
  let fallT = 0; const fallC = [0, 0, 0, 0, 0], koCls = c => show('ko', 'cls', c);
  function stepFall(raw) {
    const t0 = fallT; fallT += raw; const on = t => t0 < t && fallT >= t, e = clamp((fallT - 1.45) / 0.75, 0, 1) ** 2, sh = fallT < 1.45 ? 0.012 + 0.03 * Math.max(0, 1 - Math.abs(fallT - 0.7) / 0.7) : 0;
    if (on(0.55)) { koCls('on yell'); buzz([200, 40, 200]); }
    cam.position.set(fallC[0] + Math.sin(fallC[3]) * fallC.back * e, fallC[1] - (EYE - 0.35) * e, fallC[2] + Math.cos(fallC[3]) * fallC.back * e);
    cam.rotation.set(fallC[4] + (1.25 - fallC[4]) * e + (R() - 0.5) * sh, fallC[3] + (R() - 0.5) * sh, 0.35 * e + (R() - 0.5) * sh); vc.position.y = 0.9 * e;
    if (e >= 1 && !fallC.land) { fallC.land = 1; play('land'); buzz([90, 40, 60]); } if (fallT > 3) { vc.position.y = 0; koCls(''); finish('air'); }
  }
  function finish(why) {
    if (Rd.on && mode === 'play' && why === 'clear') Rd.clear(); Sw.still();
    if (mode === 'play' && why === 'air') { stop('fall'); fallT = 0; fallC.splice(0, 5, P.x, cam.position.y, P.z, P.yaw, cam.rotation.x); fallC.land = 0; fallC.back = Math.max(0, Math.min(0.9, W.ray(P.x, cam.position.y, P.z, Math.sin(P.yaw), 0, Math.cos(P.yaw), 1.3).t - 0.35)); S.air = 0; show('fury', 'opacity', '1'); koCls('on'); play('fit'); buzz([60, 30, 160]); return; }
    if (mode !== 'play' && mode !== 'fall') return;
    if (Sn.on) { const lost = why === 'folk'; stop('over'); if (lost) play('lose'); return overlay(lost ? '게임 오버' : '올킬!', (lost ? '사람을 ' + Sn.MAXP + '번 맞혔습니다.<br>' : '') + Sn.result(), '한 번 더', restart(S.stage), false, ['첫 화면', quit]); }
    for (const e of E) e.zp = e.hid = 0;
    stop('over'); $('combo').className = $('say').className = ''; sayN = 0; if (why === 'clear') {
      const fin = G.STAGES[S.stage].fin, at = G.ORDER.indexOf(S.stage), n = fin ? undefined : G.ORDER[at + 1], all = S.spitN > 0 && S.spitC >= S.spitN, clean = '<br>남은 체력 <b>' + Math.ceil(S.air) + '</b>' + (den ? ' · 최고 연속 ' + den.best + '마리' + (Sw.on && Sw.best() > 1 ? ' · 한 번에 ' + Sw.best() + '마리' : '') : S.spitN ? ' · 침 자국 ' + S.spitN + '개 중 ' + S.spitC + '개 청소' + (all ? ' <b>반짝반짝!</b>' : '') : ''); ungoo(true); if (X.mk > -0.5) play('win'); if (n !== undefined) { const bonus = G.STAGES[n].special; if (Sw.on) S.bomb = BOMB.max; overlay('CLEAR!', (Sw.on ? award : bonus && !S.owned[GAT] ? upPic : '<b>' + G.STAGES[S.stage].name + '</b><br>') + stats(true) + clean + '<br>' + G.STORY.next[n], (bonus ? '보너스: ' : '다음: ') + G.STAGES[n].name, goNext(n)); } else { const t = stats(true); story(G.STORY.end, () => overlay('동네가 맑아졌다!', t + clean, '처음부터 다시', restart(FIRST))); }
    } else { ungoo(true); play('lose'); const s = S.stage; overlay(why === 'late' ? '막차를 놓쳤다' : why === 'air' ? '콜록대다 쓰러졌다' : '민원 폭주로 업무 정지', (why === 'air' ? '담배 연기를 너무 많이 마셨습니다. 숫자는 그 단계에서 다시 차지 않습니다. 연기 고리는 옆으로 피하고, 공격하려는 비둘기부터 끄세요.' : why === 'late' ? '다 끄지 않고 지나가도 됩니다. 환풍구를 밟으면 떠올라 비둘기 떼를 뛰어넘습니다.' : '흡연부스 안을 세 번 쐈습니다.') + '<br>' + stats(true), Sw.on ? '한 번 더 도전' : G.STAGES[s].name + ' 다시 도전', restart(s), false, Sw.on && ['다음 단계로', goNext(G.ORDER[G.ORDER.indexOf(s) + 1])]); if (why === 'air') $('overlay').classList.add('ko'); }
  }
  const goNext = n => async () => { away = false; await loadStage(n); ready2(); toast(G.STAGES[n].name, 'info', 2); };
  // 결과 화면에 크게 보여 주는 그림과 글: 보너스에서 바뀔 총, 보너스의 상
  const award = '<b class="got">물폭탄을 가득 채웠다!</b><br>', upPic = '<i class="prize"></i><b class="got">다음은 ' + Gd.W.name + '!</b><br>연발 소총이 업그레이드된다. 물은 <b>소화전</b>에서 채운다.<br>';
  // 그림과 글로 보여 주는 이야기 장면
  let pages = null, pageI = 0, pageEnd = null, pageT = 0;
  let pageTm = 0, heatT = 0;
  function story(list, done) { $('story').classList.toggle('fast', list[0].length > 2); mode = mode === 'play' ? 'over' : mode; pages = list; pageI = -1; pageEnd = done; $('overlay').classList.add('hidden'); $('story').classList.remove('hidden'); turnPage(); }
  function turnPage(skip) { if (!pages || performance.now() < pageT && !skip) return; pageT = performance.now() + 350; pageI++; clearTimeout(pageTm); if (pages[0][2] && pageI > 0 && skip !== 'auto') skip = true; if (skip === true || pageI >= pages.length) { pages = null; $('story').classList.add('hidden'); const f = pageEnd; pageEnd = null; return f(); } $('storyI').src = 'art/' + pages[pageI][0] + '.webp'; $('storyT').textContent = pages[pageI][1]; const im = $('storyI'); im.className = ''; void im.offsetWidth; im.className = 'in' + (pages[pageI][2] ? ' f' + pageI : ''); const q = pages[pageI]; $('storyT').className = ''; if (q[2]) { void $('storyT').offsetWidth; $('storyT').className = 'say'; if (q[3]) play(q[3]); if (q[4]) setTimeout(() => pages && play(q[4]), 450); pageTm = setTimeout(() => turnPage('auto'), q[2] * 1000); } }
  G.page = turnPage; G.inStory = () => !!pages;
  let startAt = G.ORDER[0]; const FIRST = G.ORDER[0], gear = s => { S.w = MAIN(s); };
  const restart = s => { const keep = S.owned.map((v, i) => !single(WEAPONS[i]) && v); return async () => { fresh(); if (s !== FIRST) { S.owned = keep; } gear(s); away = false; await loadStage(s); ready2(); }; };
  let away = false; G.leave = () => { if (G.playing) G.pause(); else { away = true; A.pause(true); } }; G.back = () => { if (!document.hidden) away = false; if (mode === 'title' || mode === 'over') A.pause(false); };
  const ready2 = () => { if (G.BELLS) peekOn(); run(); if (away || document.hidden) G.pause(); };

  // ---------- 설정 ----------
  const keep = () => { try { localStorage.setItem('gugu3', JSON.stringify(opt)); } catch (e) { /* 저장 못 해도 됨 */ } };
  function setup() {
    const L = { q: ['화질 낮음', '화질 보통', '화질 높음'], sens: { 0.7: '감도 느림', 1: '감도 보통', 1.5: '감도 빠름' } };
    const sync = () => { $('oq').textContent = L.q[opt.q]; $('os').textContent = L.sens[opt.sens] || '감도 보통'; $('oi').textContent = opt.free ? '조준 자유' : '조준 좌우만'; $('oa').textContent = '소리 ' + (opt.snd ? '켬' : '끔'); $('om').textContent = '음악 ' + (opt.mus ? '켬' : '끔'); $('ol').textContent = '시작 ' + G.no(startAt) + '단계'; $('ot').textContent = '튜토리얼 ' + (lesson() ? '켬' : '끔'); $('ot').classList.toggle('hidden', mode !== 'title' && mode !== 'load' || startAt !== FIRST); I.sens = opt.sens; I.free = !!opt.free; document.body.classList.toggle('free', I.free); I.auto = opt.auto !== false; $('of').textContent = '발사 ' + (I.auto ? '자동' : '수동'); document.body.classList.toggle('manual', !I.auto); document.querySelector('#keys .ph').textContent = '왼쪽은 걷기 · 오른쪽은 화면 돌리기 · ' + (I.auto ? '비둘기에 맞추면 저절로 발사 · 톡 치면 한 발' : '발사 버튼으로 발사') + ' · 아래 무기 그림을 톡 치면 무기 바꾸기'; A.on = opt.snd; document.body.classList.toggle('nosnd', !opt.snd); A.music = opt.mus; A.set(); resize(); keep(); if (les && document.body.dataset.learn && document.body.dataset.learn !== 'ok') line(); };
    const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); sync(); }); on('ol', () => { const o = G.ORDER.filter(i => !G.STAGES[i].special); startAt = o[(o.indexOf(startAt) + 1) % o.length]; });   // 보너스 단계는 첫 화면의 단추로 들어간다
    // 첫 화면의 '시작' 옆에 보너스 단계마다 그 이름을 단 단추를 하나씩 둔다. 순서표에 special 단계를 넣으면 저절로 생긴다. G.TRY는 아직 순서표에 없이 이 단추로만 들어가는 단계다
    $('go').after(...[...G.ORDER.filter(i => G.STAGES[i].special), ...G.TRY].map(i => { const b = document.createElement('button'); b.className = 'bon'; b.type = 'button'; b.textContent = G.STAGES[i].name; b.addEventListener('click', e => { e.stopPropagation(); if (mode !== 'title' || !act || performance.now() < lockUntil) return; act = () => begin1(i); G.go(); }); return b; }));
    on('ot', () => { if (lesson()) { opt.tut = false; opt.tv = OFF; } else { opt.tut = true; opt.sw = false; } }); $('learnX').addEventListener('click', () => { $('learnX').blur(); G.skipLearn(); }); on('oq', () => { opt.q = (opt.q + 1) % 3; G.gfx.start(opt.q); if (mode !== 'load') G.gfx.enter(G.STAGES[S.stage]); }); on('os', () => { opt.sens = { 0.7: 1, 1: 1.5, 1.5: 0.7 }[opt.sens] || 1; }); on('of', () => { opt.auto = opt.auto === false; }); on('oi', () => { opt.free = !opt.free; }); on('oa', () => { opt.snd = !opt.snd; }); on('om', () => { opt.mus = !opt.mus; }); sync();
    $('view').addEventListener('webglcontextlost', () => G.pause()); $('story').addEventListener('click', e => turnPage(e.target.id === 'skip')); let ox = 0, oy = 0; $('overlay').addEventListener('touchstart', e => { ox = e.changedTouches[0].clientX; oy = e.changedTouches[0].clientY; }, { passive: true }); $('overlay').addEventListener('click', e => { if (!e.target.closest('#opts, #setB, #alt, .bon')) G.go(); }); $('alt').addEventListener('click', e => { e.stopPropagation(); goAlt(); }); $('setB').addEventListener('click', e => { e.stopPropagation(); $('opts').classList.toggle('hidden'); }); $('mapB').addEventListener('click', () => G.toggleMap()); $('pause').addEventListener('click', G.pause); $('pause').addEventListener('touchend', e => { e.preventDefault(); G.pause(); }); $('exitB').addEventListener('click', G.exit); $('exitB').addEventListener('touchend', e => { e.preventDefault(); G.exit(); });
    $('overlay').addEventListener('touchend', e => { if (e.target.closest('#opts, #setB, #alt, .bon')) return; e.preventDefault(); const t = e.changedTouches[0]; if (Math.hypot(t.clientX - ox, t.clientY - oy) < 14) G.go(); }); addEventListener('resize', resize);
  }
  // 표지 화면: 금연 표지판 앞에서 한 마리가 버젓이 피우다가 물벼락을 맞는다
  let star = null, starT = 0; A.ear = () => [P.x, P.z, P.yaw];
  function dropStar() { if (star) { star.a.free(); star.gone = true; E = E.filter(e => e !== star); star = null; } for (const e of E) e.a.mesh.visible = true; }
  function titleCam(dt, now) {
    if (!star || !E.includes(star)) { star = spawn('plaza', 'n'); Object.assign(star, { x: 40.1, z: 13.3, y: W.floorAt(40.1, 13.3), dummy: 'still', yaw: 0.25 }); starT = 0; star.a.play('idle'); }
    const p0 = starT, q = Math.sin(now / 1700), e = star, hit = 5.2, tall = innerHeight > innerWidth; e.flash = Math.max(0, e.flash - dt * 9); e.wet = Math.max(0, e.wet - dt * 0.45); starT += dt; cam.fov = baseFov; cam.position.set(39.4 + q * 0.12, e.y + 1.5, 16.1); cam.lookAt(tall ? 40.1 : 38.6 + q * 0.05, e.y + (tall ? 0.75 : 1.42), 13.3);
    if (starT < hit && (starT * 3 | 0) !== (p0 * 3 | 0)) { e.a.mouth(tmp); FX.p(tmp.x, tmp.y, tmp.z, -0.25, 0.12, 0.9, 2.2, 0.12, 0.86, 0.86, 0.84, 0.4, 1, -0.05, 0.4); }
    if (starT > hit - 0.35 && starT < hit) for (let i = 0; i < 5; i++) FX.p(39.4 + R() * 0.1, e.y + 1.1, 15.7, (e.x - 39.4) * 5, 1.4 + R() * 0.6, -11, 0.24, 0.07, 0.75, 0.95, 1, 0.9);
    if (p0 < hit && starT >= hit) { e.a.play('hit', true); e.wet = 1; e.flash = 1; FX.splash(e.x, e.y + 1.35, e.z + 0.3, 0, 0.3, 1, 26, 1.3); FX.steam(e.x, e.y + 1.5, e.z + 0.2); }
    if (p0 < hit + 1.3 && starT >= hit + 1.3) e.a.play('idle'); if (starT > hit + 2.6) starT = 0;
  }
  // 시작: 1단계는 오프닝(js/open.js)부터, 뒤 단계는 바로 들어간다
  const begin1 = async (s = startAt) => {
    away = false; dark = 0; $('dark').className = 'ui hidden'; dropStar(); if (s !== FIRST) { fresh(); gear(s); await loadStage(s); ready2(); return toast(G.STAGES[s].name, 'info', 1.6); }
    fresh(); await loadStage(FIRST, true); openGo();
  };
  // 처음 온 사람에게는 검은 화면부터. 꼭 필요한 것만 받으면 바로 띄우고, 나머지는 그 뒤에서 준비한다(그동안 게임은 그리지 않는다)
  // 준비가 끝나기 전에 눌러도 된다: 소리를 켜고(눌러야 켜진다) 엘리베이터 층수를 보여 주다가 끝나면 바로 오프닝으로 간다. dark: 1 검은 화면, 2 먼저 눌렀다
  let dark = 0; G.hurry = () => dark !== 1; function black() { dark = 1; $('load').classList.add('hidden'); $('overlay').classList.add('hidden'); act = openGo; Op.black(); }
  // 소총과 소화기는 첫 화면 뒤에 받아 만든다
  const addGun = i => { const w = WEAPONS[i], a = guns[i] = new G.Actor(w.id, { view: true }); a.mesh.scale.setScalar(w.scale); a.mesh.frustumCulled = false; a.mesh.visible = false; vs.add(a.mesh); if (!w.can) a.jug = G.tank.onGun(a, w.id); };
  let crowd = null;   // 1단계에 나올 비둘기를 받는 중. 다 받기 전에는 둘째 떼를 안 부른다(모양이 안 열린 채 나오지 않게)
  let gunP = null; const restGuns = () => gunP ||= G.laterModels().then(() => { addGun(1); addGun(2); });
  function openGo() {
    dark = 0; const me = crowd = Promise.resolve(land).then(() => { oddLoad(); return Promise.race([G.stageModels(FIRST), new Promise(r => setTimeout(r, 15000))]); }).then(() => { if (crowd === me) crowd = null; });   // 오프닝을 보는 동안, 바깥 준비가 끝나면 뒤에서 연다
    fresh(); noFoe(); for (const q of items) q.a.free(); items = []; hydOff(); bombOff(); spkReset(); les = { i: -1, op: true, go: null, wait: 0, teach: lesson(), to: -1, idle: 9, mute: 0 }; Op.start(openC); eyeY = P.y; ready2();
  }
  $('dark').addEventListener('click', () => G.go());
  // 오프닝이 끝난 그 자리에서 1단계가 시작된다
  function stageGo(skip) {
    if (land) { mode = 'load'; G.playing = false; sayN = 0; $('say').className = ''; G.bar.open(G.STAGES[FIRST].name + ' 준비 중'); G.bar(0, 0.9); return void land.then(() => { $('load').classList.add('hidden'); ready2(); stageGo(skip); }); }   // 바깥이 준비되기 전에 오프닝을 건너뛰었다
    const from = les && les.to > 0 ? les.to : 0; opt.op = 3; keep(); learnOff(); noFoe(); H.clear(); fresh(); Object.assign(S, { time: 0, complaints: 0, combo: 0, wave: 0, spitN: 0, spitC: 0 }); quiet = noiseT = waveT = 0; eyeY = P.y; hydStart(); bombReset(); spkReset(); dropReset(G.DROPS[FIRST]); sayT = 0; $('say').className = ''; const more = '뭐야, 한 마리가 아니었어?';
    if (skip) I.reset(); if (lesson() && !(skip && knew())) return startLearn(from, skip ? G.STAGES[FIRST].say : more); if (skip) say(G.STAGES[FIRST].say); wave(true); play('wave'); if (!skip) later(0.7, () => say(more));
  }
  async function boot() {
    await Promise.all([document.fonts.load('700 38px Galmuri11', '금연구역구구').catch(() => {}).then(G.loadTextures), G.loadModels()]); G.bar(G.files + 0.04, G.files + 0.1); await new Promise(r => setTimeout(r));
    FX.init(scene); skyM = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 80, 24, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false })); skyM.geometry.translate(0, 27, 0); skyM.renderOrder = -10; const top = new THREE.Mesh(new THREE.CircleGeometry(92, 24).rotateX(Math.PI / 2).translate(0, 66, 0), new THREE.MeshBasicMaterial({ color: 0x5f93c4, side: THREE.DoubleSide, depthWrite: false })); skyM.add(top); G.skyTop = top; scene.add(skyM);
    WEAPONS.forEach((_, i) => { guns[i] = null; }); addGun(0); mopA = new G.Actor('mop', { view: true }); mopA.mesh.frustumCulled = false; mopA.mesh.visible = false; vs.add(mopA.mesh); G.tank.drops(vs); H.scene = scene; Ar.init(armsC); Gd.init(armsC);
    for (const name in G.MAPS) {
      const g = G.MAPS[name].group = new THREE.Group(); scene.add(g); W.use(name); W.build(g);
      for (const [k, at] of G.PROPS) { const a = new G.Actor(k); a.mesh.position.set(...at); a.mesh.frustumCulled = false; g.add(a.mesh); a.mesh.updateMatrixWorld(); props.push({ a, m: name, at: [at[0] - 1.6, at[2]] }); }
      hydBuild(G.MAPS[name]);
    }
    denBuild(G.MAPS.den); trainBuild(G.MAPS.sub); showBuild(); showBuild2(); rollBuild(); G.gear.build(gearC); W.use('town'); foliage(); strange(); cigI = new THREE.InstancedMesh(cigG, new THREE.MeshBasicMaterial({ color: 0xf4f1e6 }), 40); tipI = new THREE.InstancedMesh(tipG, new THREE.MeshBasicMaterial(), 40); cigI.frustumCulled = tipI.frustumCulled = false; scene.add(cigI, tipI); haloInit();
    const cold = opt.op !== 3, seen = () => { G.ok(); G.loaded = true; $('loadS').textContent = ''; $('retry').classList.add('hidden'); A.load(); }; hudInit(); setup(); if (cold) { G.bar(1); black(); seen(); await new Promise(r => setTimeout(r, 60)); } await loadStage(cold ? FIRST : 0, true); for (const im of ['st5', 'st6']) new Image().src = 'art/' + im + '.webp'; mode = 'title'; ready = true; lockUntil = 0; Promise.resolve(land).then(restGuns).then(G.restModels);
    if (cold) { if (dark === 2) { const f = act; act = null; f(); } return; } seen(); title(); lockUntil = 0;   // 처음 온 사람은 제목 대신 검은 화면에서 시작한다
  }
  // 나뭇잎 덩어리와 카페 파라솔
  function foliage() {
    const add = (g, tex, x, y, z) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: G.TEX[tex] }, lit: { value: new V3(1, 1, 1) }, ...G.shared }, vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vD; void main(){ vU=uv*3.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }', fragmentShader: `uniform sampler2D map; uniform vec3 lit; varying vec2 vU; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); gl_FragColor=vec4(fogged(texture2D(map,vU).rgb*(lit*(.72+.42*n.y)+dyn())),1.); }` })); m.position.set(x, y, z); M.group.add(m); props.push({ a: { u: m.material.uniforms }, m: M.name, at: [x, z] }); }; let M;
    for (const k in G.MAPS) { M = G.MAPS[k];
    for (const [x, z, y = z > 28 ? 0 : 0.6] of M.TREES) { for (const [dx, dy, dz, r] of [[0, 3.3, 0, 1.25], [0.75, 2.8, 0.35, 0.85], [-0.7, 2.9, -0.3, 0.9], [0.1, 4.2, 0.1, 0.8]]) { const g = new THREE.IcosahedronGeometry(r, 1); add(g, 'leaf', x + dx, y + dy, z + dz); M.group.children.at(-1).userData.leaf = true; } }
    (M.TABLES || []).forEach(([x, z, y = 1], i) => add(new THREE.ConeGeometry(1.35, 0.55, 8), i % 2 ? 'tarp' : 'red', x, y + 2.3, z)); }
  }
  // 이상한 세상: 건물 너머로 솟은 거대한 담배들
  function strange() {
    const mat = c => new THREE.ShaderMaterial({ uniforms: { col: { value: new V3(...c) }, ...G.shared }, vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z*.45; gl_Position=projectionMatrix*e; }', fragmentShader: `uniform vec3 col; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float b=step(.5,fract(vW.y*.23+sin(vW.x)*.05)); gl_FragColor=vec4(fogged(col*(.55+.3*n.x+.25*n.y)*(1.-.08*b)),1.); }` }), paper = mat([0.8, 0.78, 0.72]), filt = mat([0.75, 0.42, 0.16]), ash = mat([0.3, 0.29, 0.28]), hot = new THREE.MeshBasicMaterial({ color: 0xff6a1f });
    for (const [x, z, r, h, lean, lv] of [[8, -6, 2.2, 24, 0.12, 1], [45, -8, 2.8, 30, -0.1, 1], [-8, 24, 2.4, 27, 0.08, 1], [60, 30, 2.6, 26, -0.14, 1], [27, -12, 4, 40, 0.03, 2], [14, 50, 3, 34, 0.1, 2], [42, 52, 2.5, 28, -0.08, 2]]) {
      const g = new THREE.Group(), add = (m, a, b, k = 1) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * k, r * k, b - a, 10), m); c.position.y = (a + b) / 2; g.add(c); }; add(filt, 0, h * 0.3); add(paper, h * 0.3, h * 0.9); add(hot, h * 0.9, h * 0.94, 1.01); add(ash, h * 0.94, h, 0.9);
      g.position.set(x, 0, z); g.rotation.set(lean * 0.6, 0, lean); g.userData = { lv, top: new V3(x - Math.sin(lean) * h, h, z + Math.sin(lean * 0.6) * h), r }; g.visible = false; scene.add(g); decor.push(g);
    }
  }
  function weird() { if (!(G.tick & 3) && X.mk > -0.2) for (const o of decor) if (o.visible && R() < 0.35) { const t = o.userData.top; FX.p(t.x, t.y + o.position.y, t.z, 1 + R(), 2 + R(), R() - 0.5, 4, o.userData.r * 1.6, 0.45, 0.42, 0.4, 0.55, 1, 0, 1.6); } if (S.stage === 4 && mode === 'play' && R() < 0.35) FX.p(P.x + (R() - 0.5) * 22, P.y + R() * 5, P.z + (R() - 0.5) * 22, R() - 0.5, 0.7 + R(), R() - 0.5, 2.4, 0.05, 1, 0.45, 0.1, 0.9, 0, -0.1); }
  G.dbg = { S, P, loadStage, stageGo, homecoming, run, spawn, kill, fire, WEAPONS, item, finish, get mode() { return mode; }, get rings() { return H.rings; }, H, hurt, begin, swing, story, get pend() { return pend; }, get den() { return den; }, get les() { return les; }, get bomb() { return bomb; }, get spk() { return spk; }, spkRise, openGo, get flying() { return flying; }, bombRise, startLearn, get train() { return train; }, get show() { return { fount }; }, get hyd() { return hyd; }, guns, Ar, get items() { return items; }, tell: () => told, mob, denBoss, get boss() { return boss; }, get rolls() { return rolls; }, get dead() { return S.air <= 0; }, get ready() { return ready; }, nextWave, rd, cam, vc };
  requestAnimationFrame(t => { last = t; frame(t); });
  boot().catch(e => { if (!ready) { dark = 0; mode = 'load'; G.loaded = false; $('dark').className = 'ui hidden'; $('load').classList.remove('hidden'); } G.fail('불러오지 못했습니다'); console.error(e); });   // 검은 화면 뒤에서 준비하다 틀어져도 다시 시도가 나온다
})();
