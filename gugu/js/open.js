// 오프닝: 검은 화면이 서서히 밝아지면 덜컹거리며 내려오는 구축 아파트 엘리베이터 안이다. 1층에서 내려 공동현관 문이 열리는 순간 담배 연기가 확 들어온다.
// 물총을 주워(튜토리얼이면 화면 돌리기를 먼저 배우고) 첫 담배를 끄면 음악과 함께 제목이 터지고 같은 자리에서 1단계가 이어진다. 튜토리얼(les)의 틀을 빌려 그동안은 물결, 다침, 상자 소리가 멈춘다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, A = G.audio, I = G.input, R = Math.random, $ = id => document.getElementById(id);
  const X = G.open = { at: '' }; let c = null, t = 0, room = null, cab = null, doors = [], gates = [], shown = '', dim = [], gun = null, foe = null, moved = 0, tm = [];
  const OUT = 37.4, LB = 41, EXIT = 38.4, CZ = 1.2, IN = 39.9, FOE = [29.2, 30.9], GUN = [30.3, 34.6], SPOT = [[23.5, 30.2], [30, 27.5], [35.2, 28.9]], MID = [28.5, 29.6];   // 엘리베이터 문, 공동현관, 칸 안 자리, 현관 앞에 서는 자리, 튜토리얼에서 비둘기가 달아나는 세 자리(현관 앞 어디에서든 보인다)와 거쳐 가는 곳
  const help = s => { if (c && c.teach()) s = ''; if ($('opH').textContent !== s) $('opH').textContent = s; $('opH').className = s ? 'on' : ''; };
  const go = s => { X.at = s; t = 0; document.body.dataset.op = s; };

  function build() {
    room = new T3.Group(); const flat = (col, o) => new T3.MeshBasicMaterial({ color: col, side: T3.DoubleSide, ...o }), box = (x0, y0, z0, x1, y1, z1, m, p = room) => { const b = new T3.Mesh(new T3.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.frustumCulled = false; p.add(b); return b; };
    const F = 'Galmuri11', pic = (w, h, f, o) => { const v = document.createElement('canvas'); v.width = Math.round(w * 220); v.height = Math.round(h * 220); const x = v.getContext('2d'); x.scale(220, 220); f(x, w, h); const q = new T3.CanvasTexture(v); q.colorSpace = T3.NoColorSpace; q.anisotropy = 4; return new T3.MeshBasicMaterial({ map: q, side: T3.DoubleSide, ...o }); };
    const face1 = (w, h, x, y, z, ry, m, p, rx = 0) => { const o = new T3.Mesh(new T3.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.frustumCulled = false; p.add(o); return o; };
    const rect = (x, k, a, b, w, h) => { x.fillStyle = k; x.fillRect(a, b, w, h); }, word = (x, k, s, a, b, t, al = 'center') => { x.save(); x.fillStyle = k; x.font = '700 ' + s * 100 + 'px ' + F; x.textAlign = al; x.textBaseline = 'middle'; x.translate(a, b); x.scale(0.01, 0.01); x.fillText(t, 0, 0); x.restore(); };
    const shade = (x, w, h) => { for (const [a, b, c, d, k] of [[0, 0, 0, h, 0.34], [0, 0, 0.7, 0, 0.3], [w, 0, w - 0.7, 0, 0.3], [0, h, 0, h - 0.5, 0.35]]) { const g = x.createLinearGradient(a, b, c, d); g.addColorStop(0, 'rgba(20,18,26,' + k + ')'); g.addColorStop(1, 'rgba(20,18,26,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } };
    const terrazzo = (x, w, h) => { rect(x, '#97917f', 0, 0, w, h); for (let i = 0; i < w * h * 170; i++) rect(x, ['#b5ae9a', '#6f6a5c', '#7d6a55', '#c8c2b0'][R() * 4 | 0], R() * w, R() * h, 0.03, 0.03); x.fillStyle = '#b79c5c'; for (let i = 0.95; i < w; i += 0.95) x.fillRect(i, 0, 0.018, h); for (let i = 0.95; i < h; i += 0.95) x.fillRect(0, i, w, 0.018); shade(x, w, h); };
    const ceil = (x, w, h) => { rect(x, '#b9b4a2', 0, 0, w, h); const g = x.createRadialGradient(w / 2, h / 2, 0.1, w / 2, h / 2, Math.max(w, h) * 0.6); g.addColorStop(0, '#fff3cf'); g.addColorStop(0.25, 'rgba(240,226,180,.6)'); g.addColorStop(1, 'rgba(60,58,52,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fffbe6'; x.beginPath(); x.arc(w / 2, h / 2, 0.2, 0, 7); x.fill(); };
    const hole = (a, w, q) => (x, W1, h1) => { x.clearRect(W1 / 2 + a - w / 2, h1 - q, w, q); };
    const LH = 2.55, cut = { alphaTest: 0.5 }, steelIn = (x, w, h) => { rect(x, '#8d949a', w / 2 - 0.58, h - 2.2, 1.16, 2.2); rect(x, '#5d646b', w / 2 - 0.5, h - 2.13, 1, 2.13); };
    // 엘리베이터 칸: 문은 z=0, 안쪽은 +z
    cab = new T3.Group(); cab.position.set(30, 0.02, LB); room.add(cab); const CW = 1.56, CD = 1.5, CH = 2.36, plate = (x, w, h) => { rect(x, '#a8aeb0', 0, 0, w, h); for (let i = 0; i < w * 60; i++) { x.globalAlpha = 0.1; rect(x, R() < 0.5 ? '#fff' : '#5b6266', R() * w, 0, 0.012, h); } x.globalAlpha = 1; };
    const side = m => (x, w, h) => { rect(x, '#8a6a48', 0, 0, w, h); for (let i = 0; i < 60; i++) { x.globalAlpha = 0.12; rect(x, R() < 0.5 ? '#5f4429' : '#b08c62', 0, R() * h, w, 0.015); } x.globalAlpha = 1; for (let i = 0.5; i < w; i += 0.5) rect(x, '#5c452c', i, 0, 0.012, h); rect(x, '#5c6064', 0, h - 0.18, w, 0.18); rect(x, '#cfd4d6', 0, h - 0.98, w, 0.06); rect(x, '#6b7074', 0, h - 0.92, w, 0.025); if (m) m(x, w, h); shade(x, w, h); };
    const front = pic(CW, CH, (x, w, h) => { plate(x, w, h); shade(x, w, h); rect(x, '#6d7478', w / 2 - 0.49, h - 2.09, 0.98, 2.09); hole(0, 0.9, 2.05)(x, w, h); rect(x, '#0b0c0f', w / 2 - 0.2, 0.05, 0.4, 0.2); rect(x, '#777e83', w / 2 + 0.5, h - 1.62, 0.25, 0.92); }, cut); face1(CW, CH, 0, CH / 2, 0.02, 0, front, cab);
    for (const s of [-1, 1]) face1(CD, CH, s * CW / 2, CH / 2, CD / 2 + 0.02, -s * Math.PI / 2, pic(CD, CH, side(s < 0 ? (x, w, h) => { rect(x, '#f4f1e4', w / 2 - 0.2, h - 1.75, 0.4, 0.54); rect(x, '#d63a30', w / 2 - 0.2, h - 1.75, 0.4, 0.13); word(x, '#fff', 0.085, w / 2, h - 1.68, '금연'); word(x, '#2a2c33', 0.06, w / 2, h - 1.5, '우리 단지는'); word(x, '#2a2c33', 0.06, w / 2, h - 1.4, '금연 아파트'); } : null)), cab);
    face1(CW, CH, 0, CH / 2, CD + 0.02, Math.PI, pic(CW, CH, side((x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#c9d6da'); g.addColorStop(0.5, '#8fa1a8'); g.addColorStop(1, '#bccace'); x.fillStyle = g; x.fillRect(0.14, 0.3, w - 0.28, 1); })), cab); face1(CW, CD, 0, 0.012, CD / 2 + 0.02, 0, pic(CW, CD, (x, w, h) => { rect(x, '#4a4640', 0, 0, w, h); for (let i = 0; i < 260; i++) rect(x, R() < 0.5 ? '#5d5850' : '#3a3732', R() * w, R() * h, 0.04, 0.04); shade(x, w, h); }), cab, -Math.PI / 2); face1(CW, CD, 0, CH, CD / 2 + 0.02, 0, pic(CW, CD, (x, w, h) => { rect(x, '#8f9496', 0, 0, w, h); rect(x, '#fffdf0', 0.25, 0.25, w - 0.5, h - 0.5); rect(x, '#d9d6c4', w / 2 - 0.02, 0.25, 0.04, h - 0.5); }), cab, Math.PI / 2);
    // 문 두 짝, 층수 표시, 단추판
    for (const s of [-1, 1]) { const m = pic(0.46, 2.07, (x, w, h) => { plate(x, w, h); rect(x, '#5d646b', s < 0 ? w - 0.012 : 0, 0, 0.012, h); if (s < 0) { rect(x, '#ffd23e', 0.1, 0.72, 0.28, 0.2); word(x, '#26231a', 0.07, 0.24, 0.78, '기대지'); word(x, '#26231a', 0.07, 0.24, 0.86, '마세요'); } }), d = face1(0.46, 2.07, s * 0.23, 1.035, -0.015, 0, m, cab); doors.push(d); }
    const num = document.createElement('canvas'); num.width = 80; num.height = 40; const nt = new T3.CanvasTexture(num); nt.colorSpace = T3.NoColorSpace; const nm = new T3.MeshBasicMaterial({ map: nt, side: T3.DoubleSide }); cab.userData.num = s => { if (s === shown) return; shown = s; const x = num.getContext('2d'); x.fillStyle = '#0b0c0f'; x.fillRect(0, 0, 80, 40); x.fillStyle = '#ff4a2c'; x.font = '700 30px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 40, 21); nt.needsUpdate = true; };
    face1(0.36, 0.18, 0, 2.21, 0.026, 0, nm, cab); face1(0.2, 0.1, 0.625, 1.55, 0.028, 0, nm, cab); face1(0.36, 0.18, 30, 2.32, LB - 0.062, Math.PI, nm, room); const hot = flat(0xffb347), off = flat(0xd9dcda); for (let i = 0; i < 8; i++) face1(0.07, 0.07, 0.575 + (i & 1) * 0.1, 1.02 + (i >> 1) * 0.12, 0.03, 0, i ? off : hot, cab);
    dim = []; cab.traverse(o => { if (o.material && o.material !== nm && o.material !== hot && !dim.includes(o.material)) dim.push(o.material); }); for (const m of dim) m.userData.c = m.color.clone();
    // 1층 현관: 우편함과 게시판을 지나 유리문이 열리면 단지다
    const A0 = 28.5, A1 = 31.5, BW = A1 - A0, BD = LB - EXIT, bz = (LB + EXIT) / 2; const tiles = more => (x, w, h) => { rect(x, '#c9bfa8', 0, 0, w, h); x.fillStyle = '#a99f89'; for (let i = 0; i < w; i += 0.3) x.fillRect(i, 0, 0.012, h); for (let i = 0; i < h; i += 0.3) x.fillRect(0, i, w, 0.012); if (more) more(x, w, h); shade(x, w, h); };
    face1(BW, LH, 30, LH / 2, LB - 0.05, Math.PI, pic(BW, LH, tiles((x, w, h) => { steelIn(x, w, h); hole(0, 0.9, 2.06)(x, w, h); }), cut), room);
    face1(BD, LH, A0, LH / 2, bz, Math.PI / 2, pic(BD, LH, tiles((x, w, h) => { rect(x, '#6f777c', w / 2 - 0.82, h - 1.75, 1.64, 0.98); for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const a = w / 2 - 0.78 + i * 0.265, b = h - 1.71 + k * 0.23; rect(x, '#aeb6ba', a, b, 0.24, 0.2); rect(x, '#3b4146', a + 0.04, b + 0.05, 0.16, 0.03); if ((i * 3 + k * 5) % 7 === 0) rect(x, '#f5f2e6', a + 0.05, b - 0.02, 0.13, 0.08); } })), room);
    face1(BD, LH, A1, LH / 2, bz, -Math.PI / 2, pic(BD, LH, tiles((x, w, h) => { rect(x, '#7a5a3a', w / 2 - 0.7, h - 1.85, 1.4, 1); rect(x, '#4f7a5c', w / 2 - 0.65, h - 1.8, 1.3, 0.9); rect(x, '#f6f3e8', w / 2 - 0.55, h - 1.7, 0.42, 0.56); rect(x, '#d63a30', w / 2 - 0.55, h - 1.7, 0.42, 0.14); word(x, '#fff', 0.09, w / 2 - 0.34, h - 1.63, '금연'); word(x, '#2a2c33', 0.07, w / 2 - 0.34, h - 1.42, '아파트'); rect(x, '#fff1b8', w / 2 + 0.02, h - 1.66, 0.3, 0.4); rect(x, '#dfe9ee', w / 2 + 0.36, h - 1.6, 0.22, 0.5); })), room);
    face1(BW, BD, 30, 0.02, bz, 0, pic(BW, BD, terrazzo), room, -Math.PI / 2); face1(BW, BD, 30, LH, bz, 0, pic(BW, BD, ceil), room, Math.PI / 2); const fm = flat(0x5a6167), gl = flat(0xbfe0e4, { transparent: true, opacity: 0.22, depthWrite: false }); for (const x of [A0, 28.98, 30.98, A1 - 0.06]) box(x, 0, EXIT, x + 0.06, LH, EXIT + 0.06, fm, room); box(A0, 2.2, EXIT, A1, 2.28, EXIT + 0.06, fm, room); box(A0, 2.28, EXIT + 0.02, A1, LH, EXIT + 0.03, gl, room); for (const x of [A0 + 0.06, 31.04]) box(x, 0, EXIT + 0.02, x + 0.42, 2.2, EXIT + 0.03, gl, room);
    // 공동현관 유리문 두 짝: 손때 묻은 유리 너머로 연기가 어른거린다
    for (const s of [-1, 1]) gates.push(face1(1, 2.19, 30 + s * 0.5, 1.1, EXIT + 0.09, 0, pic(1, 2.19, (x, w, h) => { rect(x, 'rgba(203,213,211,.76)', 0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.2)'; for (const a of [0.2, 0.42]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 0.12, 0); x.lineTo(a - 0.28, h); x.lineTo(a - 0.4, h); x.fill(); } for (const [a, b, d, e] of [[0, 0, w, 0.07], [0, h - 0.16, w, 0.16], [0, 0, 0.06, h], [w - 0.06, 0, 0.06, h]]) rect(x, '#5a6167', a, b, d, e); rect(x, '#c9ced2', s < 0 ? w - 0.17 : 0.11, 0.85, 0.05, 0.5); rect(x, '#f4f1e4', w / 2 - 0.17, 0.62, 0.34, 0.24); rect(x, '#d63a30', w / 2 - 0.17, 0.62, 0.34, 0.08); word(x, '#2a2c33', 0.085, w / 2, 0.79, s < 0 ? '금연' : '104동'); }, { transparent: true, depthWrite: false }), room));
    room.visible = false; G.scene.add(room);
  }
  // 엘리베이터 문과 공동현관 문이 열린 정도(0~1), 칸 안에 서기, 전등 밝기
  const slide = v => { doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.23 + 0.45 * v); d.visible = v < 0.98; }); }, gate = v => gates.forEach((d, i) => { d.position.x = 30 + (i ? 1 : -1) * (0.5 + 0.96 * v); });
  const stand = (P, z = LB + CZ) => { P.x = 30; P.z = z; P.yaw = P.pitch = 0; P.y = 0.02; };
  const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, lamp = v => { for (const m of dim) m.color.copy(m.userData.c).multiplyScalar(v); };
  // 끝 장면: 맑아진 1층에서 엘리베이터를 타고 집으로 올라간다. 문이 닫히며 거리가 가려진다
  let hb = -1; X.homeward = P => { if (!room) build(); hb = 0; room.visible = true; lamp(1); gate(1); slide(1); cab.userData.num('1'); Object.assign(P, { vx: 0, vy: 0, vz: 0, pitch: 0 }); stand(P); $('opW').style.opacity = 1; };
  X.homeStep = (P, dt) => { if (hb < 0) return; const h0 = hb; hb += dt; const on = v => h0 < v && hb >= v; stand(P); $('opW').style.opacity = Math.max(0, 1 - hb * 1.6); if (on(1.3)) A.play('ldoor'); slide(1 - ease((hb - 1.3) / 0.8)); if (on(2.2)) A.play('lift'); if (hb > 2.2) cab.userData.num('▲' + Math.min(5, 1 + ((hb - 2.2) / 0.32 | 0))); };
  X.shut = () => hb > 2.3;
  X.homeEnd = () => { hb = -1; if (room) room.visible = false; $('opW').style.opacity = 0; };
  // 정해진 길로만 움직이는 동안에는 몸의 충돌을 쓰지 않는다
  X.rail = () => hb >= 0 || /^(lift|walk|smoke)$/.test(X.at);

  // 처음 온 사람: 검은 화면. 한 번 눌러야 브라우저가 소리를 낼 수 있다
  X.black = () => { $('dark').className = 'ui'; };
  // 준비가 덜 됐을 때 누르면 엘리베이터가 내려오는 층수를 보여 준다
  X.call = () => { $('dark').className = 'ui call'; };
  // 셰이더를 미리 만들 때만 잠깐 보이게 한다(gfx.js의 warm)
  X.show = v => { if (!room) build(); room.visible = v; }; X.room = () => room;
  X.start = ctx => {
    c = ctx; if (!room) build(); $('dark').className = 'ui hidden'; A.hush(true); A.muffle(true); foe = null; moved = 0; gun = null;
    room.visible = true; slide(0); gate(0); lamp(0.8); cab.userData.num('▼5'); $('opW').style.opacity = 1; Object.assign(c.P, { vx: 0, vy: 0, vz: 0 }); stand(c.P); G.end.mk = -1; go('lift');
  };
  // 이 장면에서 할 수 있는 것만 남긴다: 엘리베이터에서 내릴 때까지는 저절로 움직이고, 총을 줍기 전에는 걷기와 둘러보기만
  X.input = () => {
    const s = X.at, walk = /^(gun|look|tap|aim)$/.test(s); moved += Math.abs(I.f) + Math.abs(I.s) > 0.2 && walk ? 1 : 0; if (!walk) { I.f = I.s = 0; } if (X.rail()) I.dyaw = I.dpitch = 0; if (s !== 'aim' && s !== 'tap') I.fire = false; I.jump = I.melee = I.bomb = I.spk = false;
    const P = c.P; if (walk) { const inn = room.visible, w = inn ? 0.72 : 6; P.x = Math.max(30 - w, Math.min(30 + w, P.x)); P.z = Math.max(33.4, Math.min(inn ? 40.6 : 37.8, P.z)); if (inn && P.z < EXIT - 0.4) room.visible = false; }
  };
  X.bare = () => !/^(look|tap|aim|title)$/.test(X.at);
  X.arrow = () => X.at === 'gun' && t > 1 ? [GUN[0], 0, GUN[1]] : null;
  // 튜토리얼이 쓰는 것: 첫 비둘기, 화면 돌리기가 끝나면 쏴 보기로, 그다음 비둘기 맞추기로. 조준점 바로 앞에 서 있으면 겨눌 틈 없이 맞으니 옆으로 비킨다
  X.foe = () => foe; X.way = (e, s, turn) => { const v = q => { const a = turn(...q); return Math.abs(Math.abs(a) - 0.9) + (a * s < 0 ? 0.3 : 0) + (Math.hypot(q[0] - e.x, q[1] - e.z) < 2 ? 9 : 0); }, q = [...SPOT].sort((a, b) => v(a) - v(b))[0]; return G.world.walkable(e.x, e.z, ...q) ? [q] : [MID, q]; };
  X.tap = () => { if (X.at === 'look') go('tap'); };
  X.aim = () => { if (X.at !== 'tap') return; go('aim'); if (c.near(foe)) c.flee(foe, -1); };
  X.step = (dt, raw) => {
    const E = G.end, P = c.P, t0 = t; t += dt; const on = v => t0 < v && t >= v, touch = I.touch; E.air(0, 0);
    if (X.at === 'lift') {
      // 검은 화면이 걷히며 덜컹덜컹 내려온다. 덜컹할 때마다 전등이 깜빡인다
      $('opW').style.opacity = 1 - ease(t / 1.7); if (on(0.05)) A.play('lift'); if (on(1.5)) c.say('아… 월요일이다.', 1.9);
      let j = 0; for (const [k, v] of [[0.7, 0.7], [1.55, 0.5], [2.3, 0.8], [3.15, 1]]) { if (on(k)) { A.play('clunk'); c.shake(0.35 * v); c.buzz(20); } if (t > k) j += Math.exp(-(t - k) * 7) * Math.sin((t - k) * 38) * v; }
      stand(P); if (t < 3.6) P.y += j * 0.05 + (t < 3.15 ? Math.sin(t * 47) * 0.004 : 0); cab.position.y = 0.02 + j * 0.012; cab.rotation.z = j * 0.006; lamp(Math.max(0.35, 1 - Math.abs(j) * 0.9 - (R() < 0.04 ? 0.25 : 0)));
      cab.userData.num(t > 3.15 ? '1' : '▼' + Math.max(1, 5 - Math.floor(t / 0.8)));
      if (on(2.6)) { foe = c.foe(FOE[0], FOE[1], 0); foe.a.play('idle'); } if (on(3.4)) A.play('ding2'); if (on(3.65)) A.play('ldoor'); slide(ease((t - 3.7) / 0.7));
      if (t > 4.2) { lamp(1); cab.position.y = 0.02; cab.rotation.z = 0; go('walk'); }
    } else if (X.at === 'walk') {
      // 내려서 공동현관으로 걸어간다. 유리문 밖에는 벌써 연기가 고여 있다. 바깥이 덜 준비됐으면 유리문 앞에서 조금 기다린다
      slide(ease((t + 0.5) / 0.7)); const k = ease(t / 1.35); stand(P, LB + CZ + (IN - LB - CZ) * k); P.y += Math.abs(Math.sin(k * 9)) * 0.03; if (on(0.35) || on(0.75) || on(1.1)) A.play('step'); E.mk = -1 + 1.6 * ease(t); E.haze(P);
      for (let i = 0; i < 2; i++) FX.p(28.8 + R() * 2.4, 0.2 + R() * 2, EXIT - 0.5 - R() * 0.8, (R() - 0.5) * 0.5, 0.2 + R() * 0.3, 0.1, 1.3, 0.5, 0.8, 0.79, 0.76, 0.42, 1, -0.02, 0.6);
      if (on(4) && !c.out()) c.say('문이 왜 이렇게 뻑뻑해…', 3);
      if (t > 1.5 && c.out()) { go('smoke'); A.play('gate'); A.muffle(false); foe.a.play(foe.a.m.clips.blow ? 'blow' : 'idle', true); }
    } else if (X.at === 'smoke') {
      // 문이 열리는 순간 연기가 확 밀려 들어와 화면을 덮는다
      gate(ease(t / 0.5)); stand(P, IN + 0.35 * ease((t - 0.45) / 0.4)); if (on(0.12)) { A.play('burst2'); c.playE(foe, 'puff'); }
      if (t > 0.08 && t < 1.4) for (let i = 0; i < 9; i++) { const w = Math.min(1, t * 2), g = 0.74 + R() * 0.1; FX.p(30 + (R() - 0.5) * 2 * w, 0.15 + R() * 2.1, EXIT - 0.35 + R() * 0.3, (R() - 0.5) * 1.6, 0.15 + (R() - 0.4) * 0.8, 4 + R() * 5, 0.9 + R() * 0.7, 0.6, g, g * 0.99, g * 0.95, 0.75, 1, -0.02, 1.5, 2.4); }
      E.mk = 0.6 + 0.9 * ease(t / 0.8); if (t > 0.3) c.haze(Math.min(1, (t - 0.3) * 3.5, 2.5 - t * 0.7)); if (on(0.55)) { c.cough(); c.shake(0.7); } if (on(0.75)) c.say('콜록! 콜록! 누가 아파트 입구에서 피워?', 2.6);
      if (t > 2.3) { gun = c.gun(GUN[0], GUN[1]); go('gun'); A.play('swap'); moved = 0; }
    } else if (X.at === 'gun') {
      E.haze(P); gun.step(dt); if (t > 0.9 && moved < 8) help(touch ? '◀ 왼쪽을 밀어 걷기' : 'W A S D로 걷기'); else help(''); if (Math.hypot(P.x - GUN[0], P.z - GUN[1]) < 1.15) { gun.free(); c.arm(); help(''); if (c.teach()) { go('look'); c.flee(foe, -1); } else go('aim'); c.say('그래, 이걸로 끄면 되겠군.', 2.2); }
    } else if (X.at === 'look' || X.at === 'tap') { E.haze(P);
    } else if (X.at === 'aim') {
      E.haze(P); if (t > 1.6) help(touch ? '오른쪽을 밀어 겨누면 물이 나간다' : '비둘기를 겨누고 클릭'); if (foe && foe.st === 'smoke' && on(3)) c.playE(foe, 'puff'); c.S.water = Math.max(c.S.water, 60);
    } else if (X.at === 'title') { E.haze(P); }
  };
  // 게임을 끝내고 첫 화면으로 나갈 때: 어느 장면에 있었든 흔적 없이 걷는다
  X.quit = () => { for (const k of tm) clearTimeout(k); tm = []; X.homeEnd(); if (!X.at) return; X.at = ''; delete document.body.dataset.op; help(''); $('opT').className = ''; if (gun) gun.free(); gun = foe = null; A.hush(false); A.muffle(false); };
  // 첫 담배가 꺼졌다
  X.killed = e => { if (e !== foe || X.at !== 'aim') return; go('title'); help(''); c.slow(1.5); tm = [setTimeout(slam, 620)]; };
  function slam() { if (X.at !== 'title') return; if (!G.playing) { tm = [setTimeout(slam, 300)]; return; } $('opT').className = 'on'; A.hush(false); A.kick(); A.play('slam'); c.shake(1.4); c.buzz([90, 40, 220]); tm = [setTimeout(end, 2300)]; }
  function end() { if (X.at !== 'title') return; if (!G.playing) { tm = [setTimeout(end, 300)]; return; } X.end(); }
  X.end = skip => { for (const k of tm) clearTimeout(k); tm = []; X.was = X.rail(); X.at = ''; delete document.body.dataset.op; help(''); $('opW').style.opacity = 0; $('dark').className = 'ui hidden'; if (room) room.visible = false; if (gun) gun.free(); gun = null; if (skip) { $('opT').className = ''; A.hush(false); A.muffle(false); if (c && (X.was || c.P.z > OUT)) Object.assign(c.P, { x: 30, y: 0, z: OUT, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0 }); } else { $('opT').className = 'off'; setTimeout(() => { $('opT').className = ''; }, 400); } G.end.mk = 1.5; if (c) c.done(skip); };
})();
