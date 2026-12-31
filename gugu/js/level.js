// 지도. G.MAPS.town은 우리 동네, G.MAPS.sub은 지하철역, G.MAPS.den은 너구리굴. 빌딩숲과 먹자골목은 level2.js, 옥상과 공장은 level3.js. 단위는 미터, 상자(brush) [x0,y0,z0, x1,y1,z1]로 짓는다.
// 가운데 광장과 흡연부스, 왼쪽 위 카페 데크, 왼쪽 골목, 오른쪽 주차장과 2층 데크, 아래쪽 큰길.
(() => {
  'use strict';
  const G = window.GUGU; G.MAPS = {};
  // 이 이름들은 지금 지도의 것으로 바뀐다 (world.js의 use)
  // 흡연구역: 유리 칸막이와 지붕, 초록 간판. r [x0,z0,x1,z1], open은 트인 쪽(n s e w), who는 그 안의 사람들(cast.js), at은 서 있는 자리
  G.smokeBooth = (box, r, y, open, who, at) => {
    const [a, b, c, d] = r, h = 2.3, X = (a + c) / 2, Z = (b + d) / 2, wall = { n: [a, b, c, b + 0.12], s: [a, d - 0.12, c, d], w: [a, b, a + 0.12, d], e: [c - 0.12, b, c, d] };
    box(a, y, b, c, y + 0.02, d, 'dark', { ghost: true }); for (const k in wall) if (k !== open) { const [p, q, m, n] = wall[k]; box(p, y, q, m, y + h, n, 'glass', { glass: true }); }
    for (const [x, z] of [[a, b], [c - 0.16, b], [a, d - 0.16], [c - 0.16, d - 0.16]]) box(x, y, z, x + 0.16, y + h, z + 0.16, 'metal'); box(a - 0.15, y + h, b - 0.15, c + 0.15, y + h + 0.18, d + 0.15, 'metal', { ghost: true });
    const t = y + h + 0.18, side = { n: 'back', s: 'front', w: 'left', e: 'right' }[open], o = { [side]: 'sign_booth', glow: side, ghost: true }, l = 1.5; if (open === 'w') box(a - 0.1, t, Z - l, a, t + 0.75, Z + l, 'dark', o); else if (open === 'e') box(c, t, Z - l, c + 0.1, t + 0.75, Z + l, 'dark', o); else box(X - l, t, open === 'n' ? b - 0.1 : d, X + l, t + 0.75, open === 'n' ? b : d + 0.1, 'dark', o);
    box(X - 0.16, y, Z - 0.16, X + 0.16, y + 0.75, Z + 0.16, 'metal', { top: 'black' }); G.BOOTH = { x: X, z: Z, y, r, open, who }; G.LEGAL = at;
  };
  const KEYS = ['SIZE', 'CAM', 'PROPS', 'TREES', 'TABLES', 'LAMPS', 'POLES', 'HYDRANTS', 'STAY', 'BRUSHES', 'BOOTH', 'START', 'LEGAL', 'SPOTS', 'ZONES', 'LIGHTS', 'FANS', 'RAYS', 'FLOW', 'TRAIN', 'SECRET', 'FOUNT', 'MICS', 'SCREEN', 'BALLS', 'VOID', 'BELTS', 'RAILS', 'ROLLS', 'CARS', 'ROAD', 'SPIN', 'VENTS', 'BELLS', 'HIDES', 'CROWD'], keep = name => { const m = G.MAPS[name] = { name }; for (const k of KEYS) { m[k] = G[k]; G[k] = undefined; } };
  {
  const B = [];                                       // 상자
  const box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [x0, y0, z0], max: [x1, y1, z1], tex, ...o }); };
  const P = 0.6;                                      // 광장 높이 (길보다 60cm 위)

  // 바닥
  box(0, -1, 28, 52, 0, 40, 'asphalt');
  box(0, -1, 0, 52, P, 27.2, 'paving');
  box(2, -1, 27.2, 50, 0.4, 27.6, 'tactile');
  box(2, -1, 27.6, 50, 0.2, 28, 'kerb');
  box(23, -1, 28.4, 29, 0.015, 37.6, 'cross', { top: 'cross', ghost: true });
  box(2, -1, 37.4, 50, 0.15, 38, 'kerb');

  // 바깥 건물 (높이를 다르게)
  const bld = (x0, z0, x1, z1, h, tex, base) => {     // base: 1층 벽
    if (base) { box(x0, 0, z0, x1, P + 3.2, z1, base); box(x0 - 0.12, P + 3.2, z0 - 0.12, x1 + 0.12, P + 3.5, z1 + 0.12, 'concrete'); box(x0, P + 3.5, z0, x1, h, z1, tex); }
    else box(x0, 0, z0, x1, h, z1, tex);
    box(x0 - 0.15, h, z0 - 0.15, x1 + 0.15, h + 0.5, z1 + 0.15, 'concrete');
  };
  bld(0, 0, 14, 2, 9, 'facade', 'store'); bld(14, 0, 37, 2, 13, 'facade', 'shutter'); bld(37, 0, 52, 2, 8, 'brick');
  bld(0, 2, 2, 14, 10, 'brick'); bld(0, 14, 2, 28, 12, 'facade', 'shutter'); bld(0, 28, 2, 40, 9, 'brick');
  bld(50, 2, 52, 16, 11, 'facade', 'concrete'); bld(50, 16, 52, 40, 8, 'brick', 'shutter');
  bld(2, 38, 20, 40, 10, 'facade', 'store'); bld(20, 38, 30, 40, 14, 'facade', 'shutter'); bld(30, 38, 50, 40, 9, 'brick', 'store');
  // 안쪽 건물
  bld(14, 2, 16, 6, 6, 'brick'); bld(36, 2, 38, 6, 7, 'brick');
  bld(8, 14, 14, 21, 11, 'facade', 'shutter'); bld(8, 21, 14, 27.2, 8, 'brick', 'store');

  // 카페 데크 (광장보다 40cm 위)
  box(2, 0, 2, 13.6, P + 0.4, 10.8, 'deck'); box(2, 0, 10.8, 14, P + 0.2, 11.2, 'deck'); box(13.6, 0, 6, 14, P + 0.2, 10.8, 'deck');
  for (const [a, b] of [[2, 4.6], [9.4, 13.4]]) { box(a, P + 0.4, 10.5, b, P + 1.25, 10.65, 'deck'); }
  // 2층 데크 (주차장 쪽 계단으로 올라간다)
  const T = P + 2;
  box(36, 0, 16, 42, T, 28, 'concrete', { top: 'deck' });
  box(36.2, P, 27.98, 41.8, P + 1.6, 28.04, 'shutter', { ghost: true }); 
  for (let i = 0; i < 10; i++) box(37.4, 0, 12.5 + i * 0.35, 40.6, P + 0.2 * (i + 1), 16, 'concrete');
  box(36, T, 16, 36.15, T + 0.9, 20, 'metal'); box(36, T, 23, 36.15, T + 0.9, 28, 'metal');   // 가운데가 열려 뛰어내릴 수 있다
  box(41.85, T, 16, 42, T + 0.9, 28, 'metal'); box(36, T, 27.85, 39, T + 0.9, 28, 'metal');

  // 흡연부스 (남쪽이 열려 있다)
  box(22, P, 12, 30, P + 0.02, 17, 'dark', { ghost: true });
  box(22, P, 12, 30, P + 2.7, 12.15, 'glass', { glass: true });
  box(22, P, 12.15, 22.15, P + 2.7, 16.6, 'glass', { glass: true }); box(29.85, P, 12.15, 30, P + 2.7, 16.6, 'glass', { glass: true });
  box(21.7, P + 2.7, 11.7, 30.3, P + 2.95, 17, 'metal');
  for (const x of [22, 29.8]) box(x, P, 16.5, x + 0.2, P + 2.7, 16.7, 'metal');
  box(23.6, P + 2.95, 16.7, 28.4, P + 4.1, 16.9, 'dark', { front: 'sign_booth', glow: 'front' });

  // 간판
  const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true });
  sgn(4, 4.3, 2, 11, 6, 2.25, 'store', 'front'); sgn(18, 4.4, 2, 25, 6.1, 2.25, 'pc', 'front'); sgn(27, 7, 2, 34, 8.7, 2.25, 'office', 'front');
  sgn(40, 4.2, 2, 47, 5.9, 2.25, 'park', 'front'); sgn(14, 4.4, 15, 14.25, 6, 20.6, 'sing', 'right'); sgn(8.4, 4.4, 27.2, 13.6, 5.7, 27.45, 'gimbap', 'front');
  sgn(4, 4.3, 37.75, 11, 6, 38, 'cafe', 'back'); sgn(21.5, 4.4, 37.75, 28.5, 6.1, 38, 'hof', 'back'); sgn(34, 4.3, 37.75, 41, 6, 38, 'pc', 'back');
  sgn(16, 2.2, 3.1, 16.12, 2.95, 5.1, 'nosmoke', 'right'); sgn(35.88, 2.2, 3.1, 36, 2.95, 5.1, 'nosmoke', 'left'); sgn(17.5, 2.2, 2, 20.5, 2.95, 2.1, 'nosmoke', 'front');
  sgn(14, 2.3, 22.4, 14.12, 3.05, 25.4, 'nosmoke', 'right'); sgn(2, 2.3, 18, 2.12, 3.05, 21, 'nosmoke', 'right'); sgn(49.88, 2.3, 20, 50, 3.05, 23, 'nosmoke', 'left');
  sgn(35.9, 1.5, 21.8, 36, 2.25, 24.8, 'nosmoke', 'left');

  // 트럭
  G.PROPS = [];
  const truck = (x, z) => {                           // 보이는 건 3D 모델, 부딪히는 건 상자
    box(x, P, z, x + 2.1, P + 2.2, z + 1.7, 'dark', { nodraw: true }); box(x, P, z + 1.7, x + 2.1, P + 2.5, z + 5.2, 'dark', { nodraw: true });
    G.PROPS.push(['truck', [x + 1.05, P, z + 2.6]]);
  };
  truck(45.4, 5); 
  const car = (x, z, tex) => {
    box(x, P + 0.25, z, x + 1.8, P + 0.85, z + 4.2, tex); box(x + 0.15, P + 0.85, z + 1, x + 1.65, P + 1.4, z + 3.3, 'dark'); box(x + 0.1, P + 1.4, z + 1.1, x + 1.7, P + 1.47, z + 3.2, tex);
    for (const w of [0.5, 3]) for (const s of [0, 1.5]) box(x + s, P, z + w, x + s + 0.3, P + 0.55, z + w + 0.65, 'dark');
  };
  car(47, 19.5, 'red'); car(42.6, 4.6, 'white');
  const crate = (x, y, z, s) => box(x, y, z, x + s, y + s, z + s, 'crate');
  crate(43, P, 24.4, 0.8); crate(43.9, P, 24.4, 0.8); crate(43.4, P + 0.8, 24.5, 0.8); crate(42, P, 23.2, 0.8); crate(16.4, 0, 36.2, 0.85); crate(17.3, 0, 36.2, 0.85);

  // 자판기, 벤치, 화분, 버스정류장
  box(16.2, P, 6.4, 17.1, P + 1.9, 7.4, 'metal', { right: 'vend', glow: 'right' });
  box(31, P, 2, 32, P + 1.9, 2.9, 'metal', { front: 'vend', glow: 'front' });
  for (const [x, z] of [[18, 21], [31.6, 21]]) { box(x, P + 0.38, z, x + 2.4, P + 0.48, z + 0.55, 'deck'); box(x + 0.15, P, z + 0.1, x + 0.3, P + 0.38, z + 0.45, 'metal'); box(x + 2.1, P, z + 0.1, x + 2.25, P + 0.38, z + 0.45, 'metal'); }
  G.TREES = [[18.5, 8.8], [33.5, 8.8], [18.4, 25.2], [33.6, 25.2], [6, 36.2], [46, 36.2]];
  for (const [x, z] of G.TREES) { const y = z > 28 ? 0 : P; box(x - 0.75, y, z - 0.75, x + 0.75, y + 0.45, z + 0.75, 'concrete'); box(x - 0.14, y + 0.45, z - 0.14, x + 0.14, y + 2.6, z + 0.14, 'bark'); }
  box(9, 2.5, 35.6, 13.6, 2.62, 37.3, 'metal'); box(9, 0, 37.1, 13.6, 2.5, 37.2, 'glass', { glass: true });
  for (const x of [9, 13.5]) box(x, 0, 35.7, x + 0.1, 2.5, 35.8, 'metal'); box(9.6, 0.4, 36.5, 13, 0.5, 36.95, 'metal'); box(9.8, 0, 36.6, 9.95, 0.4, 36.85, 'metal'); box(12.7, 0, 36.6, 12.85, 0.4, 36.85, 'metal');
  // 카페 탁자
  G.TABLES = [[4.6, 4.4], [9.6, 4.2], [6.6, 8]];
  for (const [x, z] of G.TABLES) { box(x - 0.45, P + 1.1, z - 0.45, x + 0.45, P + 1.16, z + 0.45, 'white'); box(x - 0.06, P + 0.4, z - 0.06, x + 0.06, P + 2.6, z + 0.06, 'metal'); }
  // 골목 쓰레기봉투, 실외기
  for (const [x, z, s] of [[7.2, 17, 0.7], [7.3, 17.8, 0.55], [6.5, 17.3, 0.5], [2.1, 24.2, 0.7], [2.2, 23.5, 0.5]]) box(x, P, z, x + s, P + s * 0.8, z + s, 'bag');
  for (const [y, z] of [[P + 2.6, 16], [P + 2.6, 19]]) box(7.3, y, z, 8, y + 0.8, z + 1, 'metal');

  // 가로등과 전봇대
  G.LAMPS = [[16.6, 27.4], [35.4, 27.4], [8, 28.9], [44, 28.9], [20, 3.4], [32, 5.6]];
  for (const [x, z] of G.LAMPS) { const y = z < 27.6 ? P : 0; box(x - 0.08, y, z - 0.08, x + 0.08, 4.8, z + 0.08, 'metal'); box(x - 0.35, 4.8, z - 0.2, x + 0.35, 4.95, z + 0.2, 'metal'); box(x - 0.28, 4.72, z - 0.15, x + 0.28, 4.8, z + 0.15, 'white', { glow: 'all', ghost: true }); }
  G.POLES = [[7.4, 27.5], [21.6, 27.5], [42.6, 28.7]];
  for (const [x, z] of G.POLES) { box(x - 0.14, 0, z - 0.14, x + 0.14, 8.4, z + 0.14, 'concrete'); box(x - 0.9, 7.6, z - 0.06, x + 0.9, 7.75, z + 0.06, 'metal'); }

  // 급수대가 솟을 수 있는 자리. 한 번에 두 곳만 켜지고, 다 쓰면 다른 자리로 옮겨 간다 (game.js stepHyd)
  G.HYDRANTS = [[17.2, P, 18.8], [3, P, 12.4], [48.9, P, 12.5], [47.6, 0, 35.2], [27, 0, 36.8], [16.5, P, 4.5], [34, P, 7.5], [39, T, 18.5], [13, 0, 31.5]];

  G.BRUSHES = B; G.SIZE = [52, 40]; G.CAM = [26, 22, 13, 10, 6.2, 17];
  G.BOOTH = { x: 26, z: 15, y: P, r: [22, 12, 30, 17], open: 's' };
  G.START = { x: 26, y: 0, z: 35, yaw: 0.32 };
  G.LEGAL = [[24, 14.2], [26, 13.6], [28, 14.4]];
  // 무기와 목캔디가 놓이는 자리
  G.SPOTS = { rotary: [39, T, 22], ext: [7.6, P + 0.4, 6.2], candy: [[5, P, 20], [46, P, 14.6], [39, T, 25.6], [14, 0, 33]] };
  // 비둘기 자리 (구역별)
  G.ZONES = {
    plaza: [[24.4, 24], [29, 22.4], [21, 9.4], [31, 10], [26, 20], [33, 17], [20, 14]],
    cafe: [[5.6, 6.2], [8.4, 3.4], [11, 7], [4, 9]], alley: [[5, 16], [4, 22], [5.6, 26]],
    lot: [[40.6, 8], [44, 11], [48.4, 9], [40, 4], [46, 17.2]], deck: [[38.6, 18.6], [39.6, 25]],
    street: [[12, 31], [20, 34], [34, 31], [41, 34.5], [30, 35.4], [6, 32], [46, 31]], top: [[20, 5], [26, 6], [32, 7.6]],
  };
  G.LIGHTS = s => {
    const L = [], add = (x, y, z, r, c, k) => k > 0.01 && L.push({ x, y, z, r, c: c.map(v => v * k) });
    for (const [x, z] of G.LAMPS) add(x, 4.6, z, 11, [1, 0.74, 0.42], s.lamp * 1.25);
    add(26, 2.6, 14.4, 7, [0.55, 1, 0.65], s.neon * 0.6 + 0.2); add(26, 4, 18.6, 8, [0.3, 1, 0.5], s.neon * 0.8);
    add(21.5, 5, 3.6, 9, [1, 0.22, 0.62], s.neon); add(30.5, 7.6, 3.8, 9, [0.6, 0.7, 1], s.neon * 0.7); add(7.5, 4.6, 3.6, 9, [1, 0.92, 0.5], s.neon);
    add(15.4, 4.6, 17.8, 9, [0.2, 0.85, 1], s.neon); add(11, 4.4, 28.6, 7, [1, 0.45, 0.2], s.neon); add(43.5, 4.6, 3.6, 9, [0.35, 0.55, 1], s.neon);
    add(7.5, 4.6, 36.4, 8, [1, 0.8, 0.5], s.neon); add(25, 4.8, 36.4, 9, [1, 0.55, 0.15], s.neon); add(37.5, 4.6, 36.4, 9, [1, 0.22, 0.62], s.neon);
    add(3.4, 4, 21, 7, [1, 0.5, 0.25], s.lamp); add(39, 4.6, 22, 8, [1, 0.8, 0.55], s.lamp); add(46, 4, 20, 8, [0.6, 0.8, 1], s.lamp * 0.8);
    return L;
  };
  keep('town');
  }

  // 지하철역: 남쪽이 높은 대합실, 계단을 내려가면 승강장. 선로 둘 가운데 하나에는 급행이 지나간다
  {
  const B = [], box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [x0, y0, z0], max: [x1, y1, z1], tex, ...o }); }, W = 52, D = 40, C = 6, F = 1, H = 2.4;
  const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true });
  // 바닥: 선로 0, 승강장 1, 대합실 2.4. 양 끝에 선로로 내려가는 계단 자리를 비워 둔다
  box(0, -1, 9.5, W, 0, 17, 'ballast');
  for (const [a, b] of [[2, 4], [8, 44], [48, 50]]) { box(a, -1, 17, b, F, 19, 'floor'); box(a, -1, 7.5, b, F, 9.5, 'floor'); }
  box(2, -1, 19, 50, F, 29, 'floor'); box(2, -1, 4, 50, F, 7.5, 'floor'); box(2, -1, 29, 50, H, 38, 'floor');
  for (const x of [4, 44]) for (let i = 0; i < 5; i++) { box(x, -1, 17 + i * 0.4, x + 4, 0.2 * (i + 1), 19, 'concrete'); box(x, -1, 7.5, x + 4, 0.2 * (i + 1), 9.5 - i * 0.4, 'concrete'); }
  for (const [a, b] of [[8, 44]]) { box(a, F, 17.35, b, F + 0.015, 17.75, 'tactile', { ghost: true }); box(a, F, 8.75, b, F + 0.015, 9.15, 'tactile', { ghost: true }); }
  for (const z of [10.4, 12, 14.7, 16.2]) box(1, 0, z, 51, 0.12, z + 0.1, 'metal', { ghost: true });
  // 바깥 벽과 천장
  box(0, 0, 38, W, C, D, 'tile'); box(0, 0, 0, 2, C, 9.5, 'tile'); box(0, 0, 17, 2, C, 38, 'tile'); box(50, 0, 0, W, C, 9.5, 'tile'); box(50, 0, 17, W, C, 38, 'tile');
  for (const a of [0, 50]) { box(a, 4.4, 9.5, a + 2, C, 17, 'concrete'); box(a ? 51 : 0, 0, 9.5, a ? W : 1, 4.4, 17, 'black'); }
  box(0, C, 0, W, C + 0.4, D, 'concrete');
  // 북쪽 벽: 가운데 가짜 광고판 뒤에 숨은 방
  box(2, 0, 0, 30, C, 4, 'tile'); box(37, 0, 0, 50, C, 4, 'tile'); box(30, 0, 0, 37, C, 1, 'brick'); box(30, F + 2.5, 1, 37, C, 4, 'tile'); box(30, 0, 3.8, 32.6, C, 4, 'tile'); box(34.4, 0, 3.8, 37, C, 4, 'tile'); box(30, -1, 1, 37, F, 4, 'concrete');
  box(32.6, F, 3.86, 34.4, F + 2.5, 3.98, 'poster', { ghost: true, front: 'poster' });
  for (const x of [6, 13, 20, 41, 46.6]) box(x, F + 0.2, 4, x + 1.8, F + 2.5, 4.06, 'poster', { glow: 'front', ghost: true });
  box(30.2, F, 1.1, 31.2, F + 1.9, 2, 'metal', { front: 'vend', glow: 'front' }); box(35.6, F, 1.1, 36.8, F + 0.9, 2, 'crate'); box(35.9, F + 0.9, 1.2, 36.7, F + 1.6, 1.9, 'crate');
  G.SECRET = { x0: 30, z0: 1, x1: 37, z1: 3.7 };
  // 대합실에서 승강장으로: 넓은 계단 둘, 가운데는 뛰어내리는 자리
  for (const x of [7, 37]) for (let i = 0; i < 7; i++) box(x, F, 26.2 + i * 0.4, x + 8, F + 0.2 * (i + 1), 29, 'concrete');
  for (const [a, b] of [[2, 7], [15, 21], [31, 37], [45, 50]]) { box(a, H, 29, b, H + 0.15, 29.15, 'metal'); box(a, H + 0.15, 29.02, b, H + 0.95, 29.1, 'glass', { glass: true }); box(a, H + 0.95, 29, b, H + 1.05, 29.15, 'metal'); }
  // 개찰구
  for (let i = 0; i < 17; i++) { const x = 11.4 + i * 1.75; box(x, H, 32.6, x + 0.4, H + 1, 34.1, 'white', { front: 'gate', back: 'gate', top: 'metal' }); }
  for (const [a, b] of [[2, 8.6], [43.4, 50]]) { box(a, H, 33.2, b, H + 1.05, 33.35, 'glass', { glass: true }); box(a, H + 1.05, 33.15, b, H + 1.12, 33.4, 'metal'); }
  box(11.4, H + 2.55, 33.1, 39.8, H + 3.15, 33.5, 'dark'); for (const x of [16, 24.4, 32.8]) { sgn(x, H + 2.5, 33.5, x + 2.6, H + 3.15, 33.56, 'plat', 'front'); sgn(x, H + 2.5, 33.04, x + 2.6, H + 3.15, 33.1, 'exit', 'back'); }
  // 기둥, 의자, 자판기, 매점
  for (const x of [11, 20.4, 31, 40.4]) { box(x, F, 21.6, x + 0.8, C, 22.4, 'tile'); box(x - 0.06, F, 21.54, x + 0.86, F + 0.35, 22.46, 'dark'); box(x - 0.05, F + 1.7, 21.55, x + 0.85, F + 2.2, 22.45, 'dark', { front: 'sign_nosmoke', back: 'sign_nosmoke', left: 'sign_nosmoke', right: 'sign_nosmoke' }); }
  for (const x of [15.6, 35.6]) box(x, H, 35.4, x + 0.8, C, 36.2, 'tile');
  const seat = (x, y, z) => { box(x, y + 0.33, z, x + 2.8, y + 0.45, z + 0.55, 'tarp'); for (const a of [0.2, 2.4]) box(x + a, y, z + 0.1, x + a + 0.2, y + 0.33, z + 0.45, 'metal'); };
  for (const x of [15, 34.4]) seat(x, F, 23.6); for (const x of [10, 24.5, 38]) seat(x, F, 4.2); seat(24.6, F, 27.6);
  box(17.8, F, 28.1, 18.8, F + 1.9, 29, 'metal', { back: 'vend', glow: 'back' }); box(33, F, 28.1, 34, F + 1.9, 29, 'metal', { back: 'vend', glow: 'back' });
  box(2, H, 34.6, 5.4, H + 2.7, 38, 'store', { top: 'metal' }); sgn(2.2, H + 2.7, 34.5, 5.6, H + 3.5, 38, 'store', 'right'); for (const x of [44, 45.4, 46.8]) box(x, H, 37.1, x + 1.1, H + 1.9, 38, 'metal', { back: 'vend', glow: 'back' });
  sgn(22, H + 2, 37.9, 30, H + 3.4, 38, 'sub', 'back'); for (const x of [14.4, 33.6]) { box(x, C - 1.3, 19.9, x + 4, C - 0.5, 20.1, 'dark', { front: 'sign_sub', back: 'sign_sub', glow: 'front', ghost: true }); for (const a of [0.5, 3.4]) box(x + a, C - 0.5, 19.96, x + a + 0.06, C, 20.04, 'metal', { ghost: true }); }
  // 멈춘 열차: 문이 양쪽으로 열려 북쪽 승강장과 선로를 잇는다
  { const a = 12, b = 40, z0 = 9.72, z1 = 13, doors = [16, 25, 34], y = F; box(a, 0.3, z0, b, y, z1, 'dark'); box(a, y + 2.4, z0, b, y + 2.62, z1, 'white', { bottom: 'white' }); for (const x of [a, b - 0.12]) box(x, y, z0, x + 0.12, y + 2.4, z1, 'train');
    let x = a; for (const d of [...doors, b]) { for (const [p, q] of [[z0, z0 + 0.12], [z1 - 0.12, z1]]) { box(x, y, p, d, y + 0.95, q, 'train'); box(x, y + 0.95, p, d, y + 1.85, q, 'glass', { glass: true }); box(x, y + 1.85, p, d, y + 2.4, q, 'white'); } if (d - x > 3) for (const z of [z0 + 0.12, z1 - 0.57]) box(x + 0.3, y, z, d - 0.3, y + 0.44, z + 0.45, 'red'); x = d + 2; }
    for (const d of doors) for (const p of [z0, z1 - 0.12]) box(d, y + 2.1, p, d + 2, y + 2.4, p + 0.12, 'white'); for (let q = 14; q < 40; q += 4.5) box(q, y + 2.34, 11.2, q + 1.8, y + 2.4, 11.5, 'white', { glow: 'all', ghost: true }); for (const q of [18.6, 24.4, 27.6, 33.4]) box(q, y, 11.34, q + 0.05, y + 2.4, 11.39, 'metal', { ghost: true });
    for (let i = 0; i < 4; i++) box(22.6 + i * 0.6, 0, 13, 27, 0.2 * (i + 1), 13.9, 'crate'); }
  // 급행이 지나는 동안 시선과 물줄기를 막는 자리 (world.js gate)
  box(1, 0, 14.15, 51, 3.5, 16.75, 'dark', { hidden: true, gate: true }); G.TRAIN = { z: 15.45, z0: 13.95, z1: 16.95, edge: 17.6, y: F, len: 54, every: 24, first: 14 };
  G.LAMPS = []; for (const x of [7, 17, 26, 35, 45]) for (const [y, z] of [[C - 0.4, 24.4], [C - 0.4, 6.4], [C - 0.3, 31.4], [C - 0.3, 35.8]]) { G.LAMPS.push([x, y, z]); box(x - 1.4, y, z - 0.12, x + 1.4, y + 0.1, z + 0.12, 'white', { glow: 'all', ghost: true }); }
  G.HYDRANTS = [[3, F, 21.6], [49, F, 21.6], [29, F, 5.4], [41.8, H, 36.9], [10, H, 36.9], [9, F, 25], [20.6, F, 26], [40, F, 7], [8, F, 7], [33, H, 31]];
  G.PROPS = []; G.TREES = []; G.TABLES = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [26, 22, 12, 5, 4.4, 13]; G.FLOW = true;
  G.START = { x: 26, y: H, z: 36.4, yaw: 0 }; G.smokeBooth(box, [2, 29.3, 6.2, 33.1], H, 'e', ['p5', 'p6', 'p7'], [[3, 30.3], [3.2, 32.1], [5.2, 30.5]]); G.SPOTS = { rotary: [26, F, 24.6], ext: [30, F, 11.4], candy: [[48, H, 31], [48, F, 25], [33.5, F, 2.4], [47, F, 5.4]] };
  // 구역 이름은 동네와 같게 둔다 (파도 구성을 그대로 쓰려고): plaza 승강장, street 대합실, cafe·lot 건너편, top 열차 안, alley 선로
  G.ZONES = {
    plaza: [[24, 23.4], [29, 20.6], [18, 20.4], [34, 20.6], [26, 19.4], [13.4, 24.4], [42.6, 20.4]], street: [[13, 30.6], [20, 31], [32, 30.8], [41, 31], [26, 30.4], [8, 31.4]],
    cafe: [[9, 7], [14, 6.4], [19, 7], [22.4, 6]], lot: [[31, 7], [36, 6.2], [42, 7], [47, 6.4]], deck: [[5, 24.6], [47, 24]], top: [[21, 11.4], [30, 11.4], [37, 11.4]], alley: [[6, 12], [9.6, 15], [46, 12]],
  };
  G.LIGHTS = s => { const L = [], add = (x, y, z, r, c, k) => L.push({ x, y, z, r, c: c.map(v => v * k) }); G.LAMPS.forEach(([x, y, z], i) => add(x, y - 0.3, z, 10, i % 7 === 3 ? [1, 0.7, 0.45] : [0.86, 1, 0.98], 0.95)); for (const x of [15, 24, 33]) add(x, 3.1, 11.35, 7, [1, 0.95, 0.8], 0.8); add(33.5, 3, 2.4, 5, [1, 0.75, 0.35], 1); add(4, 4, 13, 8, [1, 0.3, 0.2], 0.7); add(48, 4, 13, 8, [1, 0.3, 0.2], 0.7); add(26, 4.6, 36.6, 8, [0.5, 0.8, 1], 0.6); return L; };
  keep('sub');
  }

  // 너구리굴: 연기로 꽉 찬 지하 당구장. 넓은 방 하나에 기둥 여덟 개와 당구대 두 대
  {
  const B = [], box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [x0, y0, z0], max: [x1, y1, z1], tex, ...o }); }, C = 4.3, W = 38, D = 30;
  box(0, -1, 0, W, 0, D, 'deck'); box(0, C, 0, W, C + 0.5, D, 'concrete');
  for (const [a, b, c, d] of [[0, 0, W, 1], [0, D - 1, W, D], [0, 1, 1, D - 1], [W - 1, 1, W, D - 1]]) { box(a, 0, b, c, 1.1, d, 'shutter'); box(a, 1.1, b, c, C, d, 'brick'); }
  for (const x of [8, 15, 23, 30]) for (const z of [8.6, 21.4]) { box(x - 0.4, 0, z - 0.4, x + 0.4, C, z + 0.4, 'concrete'); box(x - 0.46, 0, z - 0.46, x + 0.46, 0.5, z + 0.46, 'dark'); box(x - 0.45, 2.2, z - 0.45, x + 0.45, 2.75, z + 0.45, 'dark', { front: 'sign_nosmoke', back: 'sign_nosmoke', left: 'sign_nosmoke', right: 'sign_nosmoke' }); }
  G.TABLES = [];
  for (const x of [14.2, 23.8]) { box(x - 1.35, 0.62, 14.2, x + 1.35, 0.86, 15.8, 'bark'); box(x - 1.22, 0.86, 14.33, x + 1.22, 0.88, 15.67, 'leaf', { ghost: true }); for (const a of [-1.2, 1]) for (const b of [14.3, 15.5]) box(x + a, 0, b, x + a + 0.2, 0.62, b + 0.2, 'bark'); box(x - 0.9, 3.05, 14.8, x + 0.9, 3.2, 15.2, 'white', { glow: 'all', ghost: true }); box(x - 1, 3.2, 14.7, x + 1, 3.32, 15.3, 'dark', { ghost: true }); box(x - 0.03, 3.32, 14.97, x + 0.03, C, 15.03, 'dark', { ghost: true }); }
  // 벽 쪽 소파와 자판기, 상자 더미
  for (const [x, z, l] of [[4, 1, 5], [27, 1, 5], [4, 28.1, 5], [28, 28.1, 5]]) { box(x, 0, z, x + l, 0.42, z + 0.9, 'red'); box(x, 0.42, z < 9 ? z : z + 0.65, x + l, 0.95, z < 9 ? z + 0.25 : z + 0.9, 'red'); }
  box(1, 0, 6, 1.9, 1.95, 7, 'metal', { right: 'vend', glow: 'right' }); box(36.1, 0, 22, 37, 1.95, 23, 'metal', { left: 'vend', glow: 'left' }); box(1, 0, 23.4, 1.9, 0.9, 24.3, 'crate'); box(1, 0.9, 23.5, 1.8, 1.7, 24.3, 'crate'); box(1.9, 0, 23.6, 2.7, 0.8, 24.4, 'crate'); box(35.9, 0, 5, 37, 1.1, 6.1, 'crate');
  // 내려온 계단
  for (let i = 0; i < 6; i++) box(17.2, 0, 28.9 - i * 0.02 - 0.35 * (5 - i) + 0, 20.8, 0.22 * (i + 1), 29, 'concrete');
  const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true });
  sgn(15.5, 2.5, 1, 22.5, 4, 1.15, 'den', 'front'); sgn(1, 2.3, 9.4, 1.15, 3.9, 13, 'hof', 'right'); sgn(36.85, 2.3, 16.8, 37, 3.9, 20.4, 'pc', 'left'); sgn(17, 2.9, 28.85, 21, 3.9, 29, 'nosmoke', 'back');
  // 높은 창문: 연기가 걷히면 햇빛이 든다
  for (const x of [3.4, 11.2, 24.2, 32]) box(x, 3.05, 1, x + 2.6, 3.95, 1.06, 'white', { glow: 'front', ghost: true });
  G.RAYS = [4.7, 12.5, 25.5, 33.3].map(x => [x, 3.5, 1.1]);
  G.FANS = [[8, 3, 1.05, 0], [30, 3, 1.05, 0], [1.05, 3, 17.6, Math.PI / 2], [36.95, 3, 11.6, -Math.PI / 2]];
  G.HYDRANTS = [[2.4, 0, 14.9], [35.6, 0, 15], [19, 0, 3], [12, 0, 24], [27, 0, 11.6], [32.6, 0, 19], [6, 0, 19]];
  G.PROPS = []; G.TREES = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [19, 15, 9, 6, 2.6, 15];
  G.START = { x: 19, y: 0, z: 25.6, yaw: 0 }; G.LEGAL = []; G.SPOTS = { rotary: [19, 0, 11.6], ext: [9.5, 0, 15], candy: [[4, 0, 4], [34, 0, 4], [4, 0, 26], [34, 0, 26]] };
  const den = []; for (let x = 4; x < 36; x += 3) for (let z = 4; z < 27; z += 3.2) if (!B.some(b => !b.ghost && b.max[1] > 0.1 && b.min[1] < 1.8 && x + 0.6 > b.min[0] && x - 0.6 < b.max[0] && z + 0.6 > b.min[2] && z - 0.6 < b.max[2])) den.push([x, z]);
  G.ZONES = { den };
  G.LIGHTS = s => { const L = [], add = (x, y, z, r, c, k) => L.push({ x, y, z, r, c: c.map(v => v * k) }); for (const x of [14.2, 23.8]) add(x, 2.9, 15, 13, [1, 0.86, 0.6], 1.5); add(19, 3.2, 2, 11, [1, 0.5, 0.2], 1.1); add(2, 3, 11.2, 10, [1, 0.6, 0.25], 1); add(36, 3, 18.6, 10, [1, 0.3, 0.65], 1); for (const [x, y, z] of G.RAYS) add(x, y, z + 0.6, 12, [0.85, 0.95, 1], 0.8); add(19, 3, 27.6, 8, [1, 0.4, 0.3], 0.5); return L; };
  keep('den');
  }
  G.useKeys = name => { for (const k of KEYS) G[k] = G.MAPS[name][k]; }; G.keepMap = keep;
})();
