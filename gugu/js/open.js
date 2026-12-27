// 오프닝: 알람을 끄고, 현관문을 열고, 맑은 공기를 마시다가 담배 연기를 뒤집어쓰고, 물총을 주워 첫 담배를 끈다.
// 그 순간 음악과 함께 제목이 터지고 같은 자리에서 1단계가 이어진다. 연습(les)의 틀을 빌려 그동안은 물결, 다침, 상자 소리가 멈춘다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, A = G.audio, I = G.input, R = Math.random, $ = id => document.getElementById(id);
  const X = G.open = { at: '' }; let c = null, t = 0, room = null, crack = null, leaf = null, ring = null, gun = null, foe = null, moved = 0, ph = 0, tm = [];
  const IN = 40.9, DOOR = 39.2, OUT = 37.4, FOE = [29.2, 30.9], GUN = [30.3, 34.6];
  const help = s => { if ($('opH').textContent !== s) $('opH').textContent = s; $('opH').className = s ? 'on' : ''; };
  const go = s => { X.at = s; t = 0; document.body.dataset.op = s; };

  function build() {
    room = new T3.Group(); const flat = (col, o) => new T3.MeshBasicMaterial({ color: col, side: T3.DoubleSide, ...o }), box = (x0, y0, z0, x1, y1, z1, m, p = room) => { const b = new T3.Mesh(new T3.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.frustumCulled = false; p.add(b); return b; };
    const wall = flat(0x191b26), L = 28.7, Q = 31.3, H = 2.55, a = 29.5, b = 30.5, h = 2.12;
    box(L, 0, DOOR - 0.12, a, H, DOOR, wall); box(b, 0, DOOR - 0.12, Q, H, DOOR, wall); box(a, h, DOOR - 0.12, b, H, DOOR, wall); for (const x of [L - 0.1, Q]) box(x, 0, DOOR - 0.12, x + 0.1, H, 42.4, flat(0x12141c)); box(L, H, DOOR - 0.12, Q, H + 0.1, 42.4, flat(0x0b0c12)); box(L, 0.001, DOOR - 0.12, Q, 0.02, 42.4, flat(0x1d1a18)); box(L, 0, 42.3, Q, H, 42.4, flat(0x0b0c12));
    box(L, 0, 39.5, L + 0.42, 1.05, 41, flat(0x262029)); box(L, 1.05, 39.48, L + 0.45, 1.09, 41.02, flat(0x39303a)); for (const z of [39.97, 40.47]) box(L + 0.42, 0.06, z, L + 0.425, 1, z + 0.02, flat(0x0f0c10)); for (const x of [30.75, 30.95]) box(x, 0.02, 39.45, x + 0.13, 0.12, 39.8, flat(0x46505c));   // 신발장과 신발
    // 문틀과 문짝
    const fr = flat(0x2c313c); box(a - 0.06, 0, DOOR - 0.02, a, h + 0.06, DOOR + 0.03, fr); box(b, 0, DOOR - 0.02, b + 0.06, h + 0.06, DOOR + 0.03, fr); box(a, h, DOOR - 0.02, b, h + 0.06, DOOR + 0.03, fr);
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 424; const g = cv.getContext('2d'), k = g.createLinearGradient(0, 0, 200, 424); k.addColorStop(0, '#39444f'); k.addColorStop(1, '#262d36'); g.fillStyle = k; g.fillRect(0, 0, 200, 424); for (const [x, y, w, q] of [[20, 24, 160, 150], [20, 250, 160, 150]]) { g.strokeStyle = '#1b2028'; g.lineWidth = 5; g.strokeRect(x, y, w, q); g.strokeStyle = '#4c5966'; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, w - 10, q - 10); }
    g.fillStyle = '#0c0e12'; g.beginPath(); g.arc(100, 92, 7, 0, 7); g.fill(); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(100, 92, 3.5, 0, 7); g.fill(); g.save(); g.translate(100, 136); g.rotate(-0.05); g.fillStyle = '#d9bd4a'; g.fillRect(-36, -22, 74, 44); g.fillStyle = '#3a2b12'; g.font = '700 16px Galmuri11'; g.textAlign = 'center'; g.fillText('지각 금지!', 1, 6); g.restore();
    const tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.NoColorSpace; leaf = new T3.Group(); leaf.position.set(a, 0, DOOR - 0.05); const lf = flat(0x2a313b), door = box(0.012, 0.02, -0.03, 0.985, h - 0.012, 0.02, lf, leaf), face = new T3.Mesh(new T3.PlaneGeometry(0.973, h - 0.032), new T3.MeshBasicMaterial({ map: tx })); face.position.set(0.4985, (h + 0.008) / 2, 0.022); leaf.add(face); door.renderOrder = 1;
    box(0.83, 0.98, 0.02, 0.93, 1.3, 0.055, flat(0x0c0e13), leaf); for (let i = 0; i < 6; i++) box(0.85 + (i % 2) * 0.035, 1.17 + (i / 2 | 0) * 0.035, 0.055, 0.87 + (i % 2) * 0.035, 1.19 + (i / 2 | 0) * 0.035, 0.058, flat(0x67d3ff), leaf); box(0.86, 1.03, 0.05, 0.89, 1.06, 0.1, flat(0x9aa4b0), leaf); box(0.72, 1.03, 0.09, 0.9, 1.06, 0.115, flat(0xc2ccd6), leaf);
    ring = new T3.Mesh(new T3.RingGeometry(0.15, 0.18, 32), flat(0xffe14f, { transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); ring.position.set(0.8, 1.045, 0.14); leaf.add(ring); room.add(leaf);
    // 문틈으로 새어 드는 아침 햇빛
    crack = new T3.Group(); room.add(crack); const sun = flat(0xfff0c4), Z = DOOR - 0.022; box(b - 0.016, 0, Z, b + 0.002, h, Z + 0.004, sun, crack); box(a, h - 0.014, Z, b, h + 0.002, Z + 0.004, sun, crack); box(a, 0, Z, b, 0.022, Z + 0.004, sun, crack);
    const s2 = document.createElement('canvas'); s2.width = 64; s2.height = 4; const q = s2.getContext('2d'), m = q.createLinearGradient(0, 0, 64, 0); m.addColorStop(0, 'rgb(150,118,62)'); m.addColorStop(0.25, 'rgb(56,42,22)'); m.addColorStop(1, 'rgb(0,0,0)'); q.fillStyle = m; q.fillRect(0, 0, 64, 4); const t2 = new T3.CanvasTexture(s2); t2.colorSpace = T3.NoColorSpace; const glow = new T3.MeshBasicMaterial({ map: t2, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending });
    const lay = (w, d, x, y, z, ry, rz, fl) => { const o = new T3.Mesh(new T3.PlaneGeometry(w, d), glow); o.position.set(x, y, z); if (fl) { o.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); } else o.rotation.set(0, ry, rz); o.renderOrder = 3; o.frustumCulled = false; crack.add(o); }; lay(0.6, h, b + 0.3, h / 2, DOOR + 0.035, 0, 0); lay(0.35, h, b - 0.19, h / 2, DOOR + 0.004, Math.PI, 0); lay(0.45, 1, 30, h + 0.225, DOOR + 0.035, 0, Math.PI / 2); lay(1.3, 1.1, 30, 0.03, DOOR + 0.68, 0, 0, true);
    room.visible = false; G.scene.add(room);
  }

  // 알람 화면. again: 전에 본 사람에게는 건너뛰기를 보여 준다
  let beep = 0; X.alarm = again => { $('alarm').className = 'ui'; $('alarmX').classList.toggle('hidden', !again); clearInterval(beep); beep = setInterval(() => { if ($('alarm').className !== 'ui') return clearInterval(beep); A.play('alarm'); }, 1000); A.play('alarm'); };
  X.start = ctx => {
    c = ctx; if (!room) build(); clearInterval(beep); $('alarm').className = 'ui out'; setTimeout(() => $('alarm').classList.add('hidden'), 700); A.play('click'); A.hush(true); A.muffle(true); foe = null; moved = 0; gun = null;
    room.visible = crack.visible = ring.visible = true; leaf.rotation.y = 0; Object.assign(c.P, { x: 30, z: IN, y: 0, yaw: 0, pitch: 0 }); G.end.mk = -1; go('door');
  };
  X.touch = () => { if (X.at === 'door' && t > 0.5) { go('open'); help(''); A.play('door'); A.muffle(false); } };
  const tap = e => { if (G.playing && X.at === 'door' && !(e.target.closest && e.target.closest('.ui'))) X.touch(); }; $('wrap').addEventListener('touchstart', tap, { passive: true }); addEventListener('mousedown', tap); addEventListener('keydown', e => { if (G.playing && /^(Space|Enter|KeyW|KeyE|KeyF|ArrowUp)$/.test(e.code)) tap(e); });
  // 이 장면에서 할 수 있는 것만 남긴다: 문 앞에서는 못 움직이고, 총을 줍기 전에는 걷기와 둘러보기만
  X.input = () => {
    const s = X.at, walk = s === 'gun' || s === 'aim'; moved += Math.abs(I.f) + Math.abs(I.s) > 0.2 && walk ? 1 : 0; if (!walk) { I.f = I.s = 0; } if (s === 'door' || s === 'open') { I.dyaw = I.dpitch = 0; if (s === 'open' && t > 0.75) I.f = 0.42; } if (s !== 'aim') I.fire = false; I.jump = I.melee = I.bomb = false;
    const P = c.P; if (walk) { P.x = Math.max(24, Math.min(36, P.x)); P.z = Math.max(33.4, Math.min(40.6, P.z)); }
  };
  X.bare = () => X.at !== 'aim' && X.at !== 'title';
  X.arrow = () => X.at === 'gun' && t > 1 ? [GUN[0], 0, GUN[1]] : X.at === 'aim' && foe ? [foe.x, foe.y, foe.z] : null;
  X.step = (dt, raw) => {
    const E = G.end, P = c.P, t0 = t; t += dt; const on = v => t0 < v && t >= v, touch = I.touch; E.air(0, 0); if (ring) { ring.scale.setScalar(1 + Math.sin(ph += raw * 6) * 0.16); ring.material.opacity = 0.65 + Math.sin(ph) * 0.3; }
    if (X.at === 'door') { if (on(1.4)) help(touch ? '톡 눌러 문 열기' : '클릭해서 문 열기'); if (on(0.7)) c.say('다녀오겠습니다…', 2.4); }
    else if (X.at === 'open') {
      leaf.rotation.y = Math.min(1, t / 0.85) ** 0.6 * 1.75; ring.visible = crack.visible = false; $('opW').style.opacity = Math.max(0, t < 0.3 ? t * 1.3 : 0.39 - (t - 0.3) * 0.5); if (on(0.3)) A.play('wings');
      if (P.z < DOOR - 0.6 && room.visible) room.visible = false; if (P.z <= OUT || t > 3) { go('air'); room.visible = false; $('opW').style.opacity = 0; c.say('하… 아침 공기 좋다!', 2.4); A.play('breath'); for (let i = 0; i < 4; i++) c.bird(26 + R() * 8, 0.4, 24 + R() * 6, Math.PI + R() - 0.5); }
    } else if (X.at === 'air') {
      if (on(1.5)) { foe = c.foe(FOE[0], FOE[1], 7); A.play('wings'); } if (foe && foe.st !== 'drop' && !foe.lit) { foe.lit = t; c.playE(foe, 'flick'); FX.spark(foe.x, foe.y + 1.5, foe.z + 0.3, 8); }
      if (foe && foe.lit && t > foe.lit + 0.75) { go('smoke'); foe.a.play(foe.a.m.clips.blow ? 'blow' : 'idle', true); c.playE(foe, 'puff'); }
    } else if (X.at === 'smoke') {
      // 뿜은 연기가 밀려와 화면을 덮는다
      if (t < 1.7) { foe.a.mouth(mouth); for (let i = 0; i < 3; i++) { const k = R() * 0.5; FX.p(mouth.x + (R() - 0.5) * 0.3, mouth.y + (R() - 0.5) * 0.3, mouth.z, (P.x - mouth.x) * (0.75 + k) + (R() - 0.5) * 1.6, 0.25 + (R() - 0.5) * 0.7, (P.z - mouth.z) * (0.75 + k), 1.7, 0.35, 0.8, 0.79, 0.76, 0.5, 1, -0.02, 1.5); } }
      E.mk = -1 + 2.5 * Math.max(0, Math.min(1, (t - 0.35) / 1.1)); if (t > 1) c.haze(0.9 * Math.min(1, 2.6 - t * 0.5)); if (on(1.05)) { c.cough(); c.say('콜록! 콜록! 누가 아침부터…', 2.6); } if (t > 2.3) { gun = c.gun(GUN[0], GUN[1]); go('gun'); A.play('swap'); moved = 0; }
    } else if (X.at === 'gun') {
      E.haze(P); gun.step(dt); if (t > 0.9 && moved < 8) help(touch ? '◀ 왼쪽을 밀어 걷기' : 'W A S D로 걷기'); else help(''); if (Math.hypot(P.x - GUN[0], P.z - GUN[1]) < 1.15) { gun.free(); c.arm(); help(''); go('aim'); c.say('그래, 이걸로 끄면 되겠군.', 2.2); }
    } else if (X.at === 'aim') {
      E.haze(P); if (t > 1.6) help(touch ? '오른쪽을 밀어 겨누면 물이 나간다' : '비둘기를 겨누고 클릭'); if (foe && foe.st === 'smoke' && on(3)) c.playE(foe, 'puff'); c.S.water = Math.max(c.S.water, 60);
    } else if (X.at === 'title') { E.haze(P); }
  };
  const mouth = new T3.Vector3();
  // 첫 담배가 꺼졌다
  X.killed = e => { if (e !== foe || X.at !== 'aim') return; go('title'); help(''); c.slow(1.5); tm = [setTimeout(slam, 620)]; };
  function slam() { if (X.at !== 'title') return; if (!G.playing) { tm = [setTimeout(slam, 300)]; return; } $('opT').className = 'on'; A.hush(false); A.kick(); A.play('slam'); c.shake(1.4); c.buzz([90, 40, 220]); tm = [setTimeout(end, 2300)]; }
  function end() { if (X.at !== 'title') return; if (!G.playing) { tm = [setTimeout(end, 300)]; return; } X.end(); }
  X.end = skip => { for (const k of tm) clearTimeout(k); tm = []; clearInterval(beep); X.at = ''; delete document.body.dataset.op; help(''); $('opW').style.opacity = 0; $('alarm').className = 'ui hidden'; if (room) room.visible = false; if (gun) gun.free(); gun = null; if (skip) { $('opT').className = ''; A.hush(false); A.muffle(false); if (c && c.P.z > OUT) c.P.z = OUT; } else { $('opT').className = 'off'; setTimeout(() => { $('opT').className = ''; }, 400); } G.end.mk = 1.5; if (c) c.done(skip); };
})();
