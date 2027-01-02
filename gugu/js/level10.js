// 뒷골목 저격(G.MAPS.back, 보너스 단계). 강남역 옆 빌딩들 뒤편의 좁은 길 하나(폭 5.2m, 길이 40m)를 2층 옥상에서 길게 내려다본다.
// 나는 남쪽 끝 옥상(z 52~)에 서서 움직이지 않는다. 북쪽 끝은 환한 큰길과 강남역 입구. 비둘기 자리는 아래의 G.NEST에 적는다(js/snipe.js가 읽는다). 짓는 법은 level.js와 같다
(() => {
  'use strict';
  const G = window.GUGU, W = 28, D = 64, X0 = 11.4, X1 = 16.6, Z0 = 12, Z1 = 52, ROOF = 6.4, { B, box, sgn } = G.kit(), g = { ghost: true };
  box(0, -1, 0, W, 0, Z0 + 1, 'asphalt'); box(0, -1, Z0 + 1, W, 0, D, 'asphalt');
  // ---------- 양쪽 빌딩의 뒷면: 쓰인 재료와 높이가 저마다 다르고, 조금씩 들쭉날쭉하다 ----------
  const wall = (x0, z0, x1, z1, h, tex, base, bh = 3.2) => { box(x0, 0, z0, x1, bh, z1, base); box(x0, bh, z0, x1, h, z1, tex); box(x0 - 0.1, h, z0 - 0.1, x1 + 0.1, h + 0.5, z1 + 0.1, 'concrete'); };
  wall(0, 42, X0, D, 19, 'apt', 'tile'); wall(0, 29, X0 - 0.5, 42, 24, 'brick', 'brick'); wall(0, 20, X0, 29, 17, 'facade', 'tile'); wall(0, Z0, X0 - 0.3, 20, 21, 'tower2', 'concrete');
  wall(X1, 44, W, D, 22, 'brick', 'concrete'); wall(X1 + 0.9, 33.4, W, 38.4, 20, 'apt', 'brick'); wall(X1, 38.4, W, 44, 20, 'apt', 'tile'); wall(X1, 25, W, 33.4, 20, 'apt', 'tile'); wall(X1 + 0.3, Z0, W, 25, 26, 'facade', 'brick');
  // 내가 선 옥상
  box(X0, 0, Z1, X1, ROOF, D, 'brick', { top: 'roof' }); box(X0, ROOF, Z1, X1, ROOF + 0.34, Z1 + 0.22, 'concrete'); box(X0, 0, Z1 - 0.06, X1, 3, Z1, 'shutter', g);

  // ---------- 북쪽 끝: 환한 큰길 건너 가게들과 강남역 입구 ----------
  box(0, 0, 0, W, 4, 1.2, 'store'); box(0, 4, 0, W, 16, 1.2, 'tower3'); box(2, 0, 3.4, W - 2, 0.012, 3.7, 'white', g); for (let x = 3; x < 26; x += 3) box(x, 0, 7, x + 1.6, 0.012, 7.2, 'white', g);
  sgn(12.1, 4.3, 1.2, 15.9, 5.25, 1.3, 'gangnam', 'front'); sgn(8.2, 5.4, 1.2, 11.9, 6.3, 1.3, 'sing', 'front'); sgn(16.2, 5.6, 1.2, 19.8, 6.5, 1.3, 'pc', 'front'); sgn(12.5, 6.3, 1.2, 15.7, 7.1, 1.3, 'cafe', 'front');
  box(12.3, 0, 1.3, 15.7, 2.9, 1.5, 'metal'); box(12.5, 0.1, 1.5, 15.5, 2.8, 1.54, 'white', { glow: 'front', ghost: true }); box(12.1, 2.9, 1.2, 15.9, 3.1, 3, 'metal', g); for (const x of [12.2, 15.7]) box(x, 0, 2.8, x + 0.1, 2.9, 2.9, 'metal', g);

  // ---------- 뒷문과 등 ----------
  const L = -1, R = 1, face = (s, x) => s < 0 ? [x, x + 0.07] : [x - 0.07, x], DOORS = [[L, X0, 44.6, 1], [L, X0 - 0.5, 35.4], [L, X0, 24.2, 1], [L, X0 - 0.3, 14.4], [R, X1, 40.2, 1], [R, X1, 28.6, 1], [R, X1 + 0.3, 19.4]];   // 끝의 1은 차양 없음: 그 뒤의 비둘기를 가린다
  for (const [s, x, z, bare] of DOORS) { const [a, b] = face(s, x), [c, d] = s < 0 ? [x, x + 0.7] : [x - 0.7, x]; box(a, 0, z - 0.55, b, 2.15, z + 0.55, 'steel', g); box(a, 2.15, z - 0.65, b + (s < 0 ? 0.03 : 0), 2.25, z + 0.65, 'dark', g); box(s < 0 ? x : x - 0.16, 2.42, z - 0.28, s < 0 ? x + 0.16 : x, 2.6, z + 0.28, 'white', { glow: 'all', ghost: true }); if (!bare) box(c, 2.72, z - 0.8, d, 2.8, z + 0.8, 'metal', g); box(c, 0, z - 0.6, d, 0.1, z + 0.6, 'concrete', g); }
  // 벽에 매단 나트륨등
  const LAMP = [[L, X0, 48.4], [R, X1, 46], [R, X1 + 0.9, 36], [L, X0 - 0.5, 31.4], [R, X1, 25.6], [L, X0, 20.6], [R, X1 + 0.3, 15.2]];
  for (const [s, x, z] of LAMP) { const q = k => s < 0 ? x + k : x - k, lo = (a, b) => [Math.min(q(a), q(b)), Math.max(q(a), q(b))]; let [a, b] = lo(0, 1); box(a, 5.1, z - 0.04, b, 5.18, z + 0.04, 'metal', g); [a, b] = lo(0.72, 1.16); box(a, 4.94, z - 0.17, b, 5.1, z + 0.17, 'metal', g); [a, b] = lo(0.78, 1.1); box(a, 4.86, z - 0.12, b, 4.94, z + 0.12, 'white', { glow: 'all', ghost: true }); }

  // ---------- 금연 안내: 벽에 붙은 것, 튀어나온 것, 현수막, 바닥의 큰 글씨 ----------
  // 튀어나온 것과 현수막은 옥상에서 비둘기를 보는 눈길보다 위에 단다
  const out = (s, x, z, y, key, w = 1.5, h = 0.5) => { const a = s < 0 ? x : x - w, b = s < 0 ? x + w : x; box(a - 0.03, y - 0.03, z - 0.05, b + 0.03, y + h + 0.03, z, 'metal', g); sgn(a, y, z, b, y + h, z + 0.04, key, 'front'); };
  out(L, X0, 46.6, 6.2, 'nosmoke'); out(R, X1, 42.6, 5.7, 'ns2', 1.6); out(L, X0 - 0.5, 38.4, 5.3, 'ns3', 1.7); out(R, X1, 31.8, 4.5, 'nosmoke', 1.5); out(L, X0, 27.6, 3.9, 'ns4', 1.5); out(R, X1 + 0.3, 22.2, 3.3, 'ns2', 1.5); out(L, X0 - 0.3, 17.6, 3, 'nosmoke', 1.5);
  box(X0 - 0.5, 6.31, 33.97, X1 + 0.9, 6.35, 34.0, 'dark', g); box(X0 - 0.5, 5.21, 33.97, X1 + 0.9, 5.25, 34, 'dark', g); sgn(12, 5.25, 33.96, 16, 6.3, 34.02, 'ns1', 'front');
  const flat = (s, x, z, y, key, w = 1.8, h = 0.46) => { const [a, b] = s < 0 ? [x, x + 0.04] : [x - 0.04, x]; sgn(a, y, z - w / 2, b, y + h, z + w / 2, key, s < 0 ? 'right' : 'left'); };
  flat(L, X0, 42.9, 1.7, 'nosmoke'); flat(R, X1, 45, 2.3, 'ns1', 2.6, 0.66); flat(L, X0 - 0.5, 33.6, 1.9, 'ns3', 2, 0.5); flat(R, X1 + 0.9, 35.9, 2, 'nosmoke', 2.6, 0.66); flat(R, X1, 31, 1.9, 'ns4', 2, 0.5); flat(L, X0, 22.3, 2, 'nosmoke', 2, 0.5); flat(R, X1 + 0.3, 21.8, 2, 'ns2', 2, 0.5); flat(L, X0 - 0.3, 16.4, 2, 'ns1', 2, 0.5);
  box(12, 0, 38.2, 16, 0.014, 46.4, 'asphalt', { top: 'sign_floor', ghost: true }); box(12.2, 0, 19.4, 15.8, 0.014, 27.6, 'asphalt', { top: 'sign_floor', ghost: true });

  // ---------- 벽에 달린 것과 길가의 것들. 비둘기 자리와 눈길은 비운다 ----------
  const ac = (s, x, y, z) => { const [a, b] = s < 0 ? [x, x + 0.42] : [x - 0.42, x]; box(a, y, z - 0.45, b, y + 0.72, z + 0.45, 'metal', g); const e = s < 0 ? b : a - 0.02; box(e, y + 0.08, z - 0.3, e + 0.02, y + 0.64, z + 0.26, 'dark', g); box(a, y - 0.06, z - 0.5, b, y, z + 0.5, 'dark', g); };
  for (const [s, x, y, z] of [[L, X0, 3.5, 49.6], [L, X0, 3.5, 47.4], [L, X0 - 0.5, 3.4, 40.4], [L, X0 - 0.5, 3.4, 37.2], [L, X0 - 0.5, 4.5, 40.4], [L, X0, 3.2, 26], [L, X0, 3.2, 22], [L, X0 - 0.3, 3.3, 15.4], [R, X1, 3.4, 48.6], [R, X1, 3.4, 47.2], [R, X1, 3.4, 41.6], [R, X1, 3.2, 30], [R, X1, 3.2, 27], [R, X1 + 0.3, 3.2, 23.6], [R, X1 + 0.3, 3.2, 17]]) ac(s, x, y, z);
  const pipe = (s, x, z, h = 12) => { const [a, b] = s < 0 ? [x, x + 0.12] : [x - 0.12, x]; box(a, 0, z, b, h, z + 0.12, 'metal', g); for (let y = 1.2; y < h; y += 2.4) box(a - 0.01, y, z - 0.03, b + 0.02, y + 0.08, z + 0.15, 'dark', g); };
  pipe(L, X0, 42.1); pipe(L, X0 - 0.5, 29.1); pipe(L, X0, 20.1); pipe(R, X1, 44.1); pipe(R, X1, 33.1); pipe(R, X1, 25.2); pipe(R, X1 + 0.3, 13);
  for (const [z, y] of [[43.2, 6.9], [32.6, 7.2], [24, 7.4]]) { box(X0 - 0.5, y, z, X1 + 0.9, y + 0.03, z + 0.03, 'black', g); box(X0 - 0.5, y + 0.35, z + 0.4, X1 + 0.9, y + 0.38, z + 0.43, 'black', g); }
  const bin = (x, z, t) => { box(x, 0.08, z, x + 0.78, 1.0, z + 1.1, t); box(x - 0.03, 1.0, z - 0.03, x + 0.81, 1.08, z + 1.13, 'dark'); }; bin(X0 + 0.05, 47.6, 'leaf'); bin(X1 - 0.85, 26.2, 'taxi'); bin(X0 + 0.05, 21, 'leaf'); bin(X1 - 0.85, 42.1, 'leaf');
  for (const [x, z, s] of [[X1 - 0.75, 49.6, 0.7], [X1 - 0.7, 48.8, 0.55], [X0, 31.9, 0.6], [X0 - 0.2, 32.6, 0.45], [X1 - 0.5, 24.2, 0.6]]) box(x, 0, z, x + s, s * 0.85, z + s, 'carton');
  for (const [x, z, s] of [[X0 + 0.1, 49.2, 0.7], [X0 + 0.2, 50, 0.55], [X1 - 0.5, 32.2, 0.5], [X1 - 0.3, 18, 0.55], [X0 - 0.2, 13, 0.6]]) box(x, 0, z, x + s, s * 0.8, z + s, 'bag');
  for (const [x, z, n] of [[X0 + 0.02, 29.6, 3], [X1 - 0.5, 46.6, 4]]) for (let i = 0; i < n; i++) box(x, i * 0.27, z, x + 0.46, i * 0.27 + 0.25, z + 0.36, i & 1 ? 'red' : 'taxi', i ? g : {});   // 병 상자
  for (const [x, z] of [[15.9, 39.6], [X0 + 0.06, 25.3], [16.2, 20.6]]) { box(x, 0, z, x + 0.3, 0.66, z + 0.3, 'dark', g); box(x + 0.03, 0.66, z + 0.03, x + 0.27, 0.7, z + 0.27, 'sand', g); for (const [a, b] of [[0.08, 0.1], [0.17, 0.06], [0.14, 0.18]]) box(x + a, 0.7, z + b, x + a + 0.018, 0.75, z + b + 0.018, 'white', g); }   // 꽁초가 꽂힌 재떨이
  for (const [x, z] of [[12.6, 45], [14.9, 43.1], [13.3, 36.7], [14.2, 31], [15.4, 29.9], [12.9, 23.4], [14.7, 22.1], [13.8, 18]]) for (let i = 0; i < 4; i++) { const a = x + (i * 37 % 10) * 0.05, b = z + (i * 53 % 10) * 0.05; box(a, 0, b, a + 0.07, 0.012, b + 0.018, 'white', g); }   // 꽁초

  G.TREES = []; G.LAMPS = []; G.PROPS = []; G.TABLES = []; G.LEGAL = []; G.CARS = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [14, 46.5, 1, 2.6, 7.9, 24]; G.FLOW = true; G.START = { x: 14, y: ROOF, z: 52.62, yaw: 0 }; G.HYDRANTS = []; G.SPOTS = { ext: null, candy: [] }; G.ZONES = { back: [[14, 30]] };
  // 비둘기 자리 [자세, 누구, 옷, x, z, 보는 쪽(0이면 나를 본다, 도), 걷는 쪽은 저쪽 끝 z와 빠르기]. 벽에 기댄 비둘기는 벽에 등을 댄다
  const lw = z => z > 42 ? X0 : z > 29 ? X0 - 0.5 : z > 20 ? X0 : X0 - 0.3, rw = z => z > 38.4 ? X1 : z > 33.4 ? X1 + 0.9 : z > 25 ? X1 : X1 + 0.3, lean = (who, skin, s, z, turn = 0) => ['lean', who, skin, s < 0 ? lw(z) + 0.36 : rw(z) - 0.36, z, s < 0 ? 90 - turn : -90 + turn];
  G.NEST = [
    lean('suit', 'grey', L, 43.3, 22), lean('student', 'navy', R, 39, 25), lean('shirt', 'blue', L, 36.6, 30), lean('boss', 'coal', R, 31.9, 15), lean('suit', 'beige', L, 28.2, 20), lean('driver', 'courier', R, 23.2, 20), lean('student', 'wine', L, 16.9, 25), lean('suit', 'navy', R, 16.6, 30),
    ['squat', 'student', 'wine', 16.45, 37.1, -60], ['squat', 'shirt', 'band', 16.6, 36.0, -80], ['squat', 'suit', 'navy', 16.5, 34.9, -50], ['squat', 'driver', 'tan', 11.9, 26.3, 70], ['squat', 'uncle', 'green', 12, 25.1, 50], ['squat', 'boss', 'brown', 16.1, 20.2, -60],
    ['phone', 'boss', 'brown', 13.1, 33.6, 25], ['phone', 'suit', 'beige', 14.9, 29.2, -35], ['phone', 'student', 'navy', 12.9, 21.6, 40], ['phone', 'shirt', 'blue', 14.6, 15, -20],
    ['walk', 'suit', 'navy', 13.6, 40, 0, 34.6, 0.95], ['walk', 'uncle', 'green', 14.9, 34.4, 0, 30, 0.8], ['walk', 'shirt', 'band', 13.5, 30.6, 0, 23, 1.15], ['walk', 'suit', 'grey', 14.7, 26.4, 0, 18.4, 1.05], ['walk', 'driver', 'courier', 13.7, 20, 0, 13.6, 1.2], ['walk', 'student', 'wine', 14.3, 37.6, 0, 31.4, 1],
  ];
  // 일반 사람이 서는 자리 [자세, x, z, 보는 쪽(도)]: 비둘기 틈에 섞여 같은 자세로 기대고, 앉고, 전화하고, 커피를 마신다(js/snipe.js)
  const folk = (s, z, turn) => { const q = lean('', '', s, z, turn); return ['lean', q[3], z, q[5]]; };
  G.STAND = [folk(L, 45.2, 25), folk(L, 38.7, 25), folk(R, 29.9, 20), folk(L, 23.5, 25), folk(L, 14.9, 20), folk(R, 45.4, 30), ['squat', 16.5, 33.9, -60], ['squat', 16.2, 21.6, -70], ['idle', 15.5, 36.3, 75], ['idle', 12.9, 27, -130], ['idle', 14.9, 41.3, 20], ['idle', 13.5, 18.3, -30], ['phone', 13.5, 31.7, -20], ['phone', 15.1, 24.7, 30], ['phone', 15.4, 18.6, -35]];
  G.LIGHTS = s => { const A = [], add = (x, y, z, r, c, k) => A.push({ x, y, z, r, c: c.map(v => v * k) }); for (const [q, x, z] of LAMP) add(x - q * 1, 4.6, z, 10, [1, 0.62, 0.28], s.lamp); for (const [q, x, z] of DOORS) add(x - q * 0.5, 2.3, z, 5.5, [0.78, 0.95, 1], s.lamp * 0.75); add(14, 4, 4, 15, [0.75, 0.85, 1], s.neon * 1.1); add(10, 5.6, 3, 9, [0.4, 0.9, 1], s.neon * 0.5); add(18, 5.8, 3, 9, [1, 0.3, 0.7], s.neon * 0.5); add(14, 9, 54, 8, [0.5, 0.55, 0.8], 0.35); return A; };
  G.keepMap('back');
})();
