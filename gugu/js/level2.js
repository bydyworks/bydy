// 지도 둘: G.MAPS.city는 강남역 느낌의 빌딩숲, G.MAPS.alley는 먹자골목과 노래방. 짓는 법은 level.js와 같다
(() => {
  'use strict';
  const G = window.GUGU, W = 52, D = 40;
  const kit = () => {
    const B = [], box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [x0, y0, z0], max: [x1, y1, z1], tex, ...o }); };
    const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true });
    const bld = (x0, z0, x1, z1, h, tex, base, bh = 4) => { box(x0, 0, z0, x1, bh, z1, base); box(x0 - 0.1, bh, z0 - 0.1, x1 + 0.1, bh + 0.35, z1 + 0.1, 'concrete'); box(x0, bh + 0.35, z0, x1, h, z1, tex); box(x0 - 0.12, h, z0 - 0.12, x1 + 0.12, h + 0.5, z1 + 0.12, 'concrete'); };
    const tree = (x, y, z) => { box(x - 0.75, y, z - 0.75, x + 0.75, y + 0.45, z + 0.75, 'concrete'); box(x - 0.14, y + 0.45, z - 0.14, x + 0.14, y + 2.6, z + 0.14, 'bark'); };
    const lamp = (x, y, z) => { box(x - 0.08, y, z - 0.08, x + 0.08, 4.8, z + 0.08, 'metal'); box(x - 0.35, 4.8, z - 0.2, x + 0.35, 4.95, z + 0.2, 'metal', { ghost: true }); box(x - 0.28, 4.72, z - 0.15, x + 0.28, 4.8, z + 0.15, 'white', { glow: 'all', ghost: true }); };
    // 승용차. along이면 x 방향으로 선다
    const car = (x, y, z, tex, along) => {
      (G.CARS ||= []).push([x, y, z, tex, along]); const o = { car: true }, b = (a0, y0, c0, a1, y1, c1, t) => along ? box(x + c0, y0, z + a0, x + c1, y1, z + a1, t, o) : box(x + a0, y0, z + c0, x + a1, y1, z + c1, t, o);
      b(0, y + 0.25, 0, 1.8, y + 0.85, 4.2, tex); b(0.15, y + 0.85, 1, 1.65, y + 1.4, 3.3, 'dark'); b(0.1, y + 1.4, 1.1, 1.7, y + 1.47, 3.2, tex); for (const w of [0.5, 3]) for (const s of [-0.02, 1.52]) b(s, y, w, s + 0.3, y + 0.55, w + 0.65, 'dark');
    };
    const vend = (x, y, z, side) => { const s = side === 'left' || side === 'right'; box(x, y, z, x + (s ? 0.9 : 1), y + 1.9, z + (s ? 1 : 0.9), 'metal', { [side]: 'vend', glow: side }); };
    return { B, box, sgn, bld, tree, lamp, car, vend };
  };
  const lights = L => (x, y, z, r, c, k) => { if (k > 0.01) L.push({ x, y, z, r, c: c.map(v => v * k) }); };

  // ---------- 빌딩숲 ----------
  // 가운데 큰길, 북쪽에 뚫린 로비와 분수 광장과 높은 테라스, 남쪽에 쌈지공원과 기둥만 선 주차장
  {
  const { B, box, sgn, bld, tree, lamp, car, vend } = kit(), P = 0.2, T = 2.4;
  box(0, -1, 17, W, 0, 27, 'asphalt'); box(0, -1, 0, W, P, 17, 'paving'); box(0, -1, 27, W, P, D, 'paving');
  for (const [a, b] of [[16.7, 17.03], [26.97, 27.3]]) box(2, 0, a, 50, P + 0.012, b, 'kerb', { ghost: true });
  box(23, -1, 17.3, 29, 0.015, 26.7, 'cross', { ghost: true }); for (const [a, b] of [[15.6, 16.1], [27.9, 28.4]]) box(23, 0, a, 29, P + 0.014, b, 'tactile', { ghost: true });
  for (let x = 3; x < 49; x += 3.4) if (x < 20.5 || x > 29.5) box(x, 0, 21.9, x + 1.8, 0.013, 22.1, 'white', { ghost: true });
  // 둘러선 고층 빌딩
  bld(0, 0, 10, 2, 26, 'tower', 'marble'); bld(10, 0, 20, 2, 36, 'tower2', 'shutter'); bld(20, 0, 34, 2, 30, 'tower3', 'marble', 4.4); bld(34, 0, W, 2, 24, 'tower', 'marble', 6);
  bld(0, 2, 2, 17, 29, 'tower3', 'marble'); bld(0, 17, 2, 27, 38, 'tower', 'store'); bld(0, 27, 2, D, 22, 'tower2', 'marble');
  bld(50, 2, W, 15, 33, 'tower2', 'marble', 6); bld(50, 15, W, 27, 40, 'tower3', 'store'); bld(50, 27, W, D, 27, 'tower', 'marble');
  bld(2, 38, 19, D, 31, 'tower', 'store'); bld(19, 38, 50, D, 18, 'tower3', 'marble');
  // 로비가 뚫린 본사 빌딩
  box(5, -1, 6, 19, 0.5, 13.6, 'marble'); box(4.8, 4.5, 5.8, 19.2, 4.9, 13.8, 'white'); box(5, 4.9, 6, 19, 34, 13.6, 'tower'); box(4.85, 34, 5.85, 19.15, 34.5, 13.75, 'concrete');
  for (const x of [5, 11.65, 18.3]) for (const z of [6, 12.9]) box(x, 0.5, z, x + 0.7, 4.5, z + 0.7, 'marble');
  const gz = (a, b, z) => { box(a, 0.5, z, b, 3.6, z + 0.1, 'glass', { glass: true }); box(a, 3.6, z, b, 4.5, z + 0.1, 'white'); }, gx = (x, a, b) => { box(x, 0.5, a, x + 0.1, 3.6, b, 'glass', { glass: true }); box(x, 3.6, a, x + 0.1, 4.5, b, 'white'); };
  gz(5.7, 7.4, 13.4); gz(10, 11.65, 13.4); gz(12.35, 14, 13.4); gz(16.6, 18.3, 13.4); gz(5.7, 9, 6.1); gz(15, 18.3, 6.1); gx(5.1, 6.7, 12.9); gx(18.8, 6.7, 8.4); gx(18.8, 11.2, 12.9);
  box(10.4, 0.5, 9, 13.8, 1.55, 9.9, 'dark', { front: 'sign_office', glow: 'front', top: 'marble' }); for (const x of [6.4, 15.6]) { box(x, 0.5, 9, x + 0.9, 0.94, 11, 'red'); box(x, 0.94, 9, x + 0.25, 1.4, 11, 'red'); }
  for (const x of [8, 12, 16]) box(x - 0.8, 4.4, 9.6, x + 0.8, 4.5, 10, 'white', { glow: 'all', ghost: true }); sgn(9, 5.2, 13.6, 15, 6.7, 13.85, 'office', 'front'); vend(7.4, 0.5, 6.25, 'front');
  sgn(19, 1.9, 6.8, 19.12, 2.6, 8.3, 'nosmoke', 'right'); sgn(8.2, 2.1, 5.95, 10.6, 2.8, 6.02, 'nosmoke', 'back');
  // 바닥분수 광장과 큰 전광판
  box(22.9, P, 5.9, 30.1, P + 0.012, 13.1, 'dark', { ghost: true }); box(23.3, P, 6.3, 29.7, P + 0.022, 12.7, 'tile', { ghost: true }); G.FOUNT = { x: 26.5, y: P, z: 9.5, r: 3.4 };
  box(20.6, 5.4, 2, 33.4, 12.2, 2.35, 'dark', { ghost: true }); G.SCREEN = [27, 8.8, 2.38, 12.2, 6.2]; sgn(22, 2.2, 2, 25, 2.95, 2.1, 'nosmoke', 'front'); vend(28.4, P, 2, 'front'); vend(29.6, P, 2, 'front');
  G.TREES = [[21, 3.6, P], [31, 3.6, P], [21, 14.8, P], [31.4, 14.8, P], [3.6, 30.4, P], [12.8, 30.2, P], [13.4, 36, P]]; for (const [x, z, y] of G.TREES) tree(x, y, z);
  const seat = (x, z) => { box(x, P + 0.33, z, x + 2.6, P + 0.44, z + 0.55, 'deck'); for (const a of [0.2, 2.2]) box(x + a, P, z + 0.1, x + a + 0.2, P + 0.33, z + 0.45, 'metal'); }; seat(22.6, 14.6); seat(27.6, 14.6); seat(6.4, 30.2);
  // 넓은 계단으로 올라가는 테라스
  box(36, -1, 2, 50, T, 12, 'marble', { top: 'deck' }); for (let i = 0; i < 11; i++) { box(32.4 + i * 0.327, 0, 4.6, 36, P + 0.2 * (i + 1), 9.4, 'marble'); box(42, 0, 12, 47, P + 0.2 * (i + 1), 15.6 - i * 0.327, 'marble'); }
  const rail = (x0, z0, x1, z1) => { box(x0, T, z0, x1, T + 0.85, z1, 'glass', { glass: true }); box(x0 - 0.03, T + 0.85, z0 - 0.03, x1 + 0.03, T + 0.95, z1 + 0.03, 'metal'); }; rail(36, 2, 36.1, 4.6); rail(36, 9.4, 36.1, 12); rail(36.1, 11.9, 38.4, 12); rail(47, 11.9, 50, 12);
  G.TABLES = [[39, 4.4, T], [44, 4.2, T], [48, 9.6, T]]; for (const [x, z, y] of G.TABLES) { box(x - 0.45, y + 0.7, z - 0.45, x + 0.45, y + 0.76, z + 0.45, 'white'); box(x - 0.06, y, z - 0.06, x + 0.06, y + 2.2, z + 0.06, 'metal'); }
  sgn(37.4, 5.3, 2.3, 43.4, 6.8, 2.5, 'cafe', 'front'); sgn(44.6, 5.4, 2.3, 49, 6.6, 2.5, 'gimbap', 'front'); box(36.6, T, 2, 38.2, T + 1, 2.8, 'crate'); sgn(37.6, 1, 12, 41.4, 1.95, 12.1, 'nosmoke', 'front');
  // 쌈지공원의 흡연부스 (북쪽이 열려 있다)
  G.BOOTH = { x: 7, z: 35, y: P, r: [4, 32.8, 10, 37.6], open: 'n' }; box(4, P, 32.8, 10, P + 0.02, 37.6, 'dark', { ghost: true }); box(4, P, 37.45, 10, P + 2.7, 37.6, 'glass', { glass: true });
  for (const x of [4, 9.85]) { box(x, P, 33.2, x + 0.15, P + 2.7, 37.45, 'glass', { glass: true }); box(x - 0.02, P, 32.95, x + 0.18, P + 2.7, 33.2, 'metal'); } box(3.7, P + 2.7, 32.6, 10.3, P + 2.95, 37.9, 'metal', { ghost: true }); box(4.8, P + 2.95, 32.7, 9.2, P + 4.05, 32.9, 'dark', { back: 'sign_booth', glow: 'back', ghost: true });
  G.LEGAL = [[5.4, 35.6], [7, 36.3], [8.6, 35.2]];
  // 지하철역 출구
  box(16.4, P, 29, 18.6, P + 1.05, 34, 'concrete', { top: 'black' }); for (const x of [16.4, 18.5]) box(x, P + 1.05, 29, x + 0.1, P + 2.5, 34, 'glass', { glass: true }); box(16.2, P + 2.5, 28.6, 18.8, P + 2.7, 34.2, 'metal', { ghost: true }); box(16.4, P + 2.7, 28.7, 18.6, P + 3.3, 28.85, 'dark', { back: 'sign_sub', glow: 'back', ghost: true }); box(16.4, P + 2.7, 34, 18.6, P + 3.3, 34.1, 'dark', { front: 'sign_sub', glow: 'front', ghost: true });
  // 기둥만 선 1층 주차장. 엘리베이터실 옆면 광고판 뒤에 숨은 방
  box(22, 4.4, 30, 49, 5, 38, 'white'); box(22.2, 5, 30.2, 48.8, 32, 38, 'tower2'); for (const x of [22.2, 29.6, 48]) for (const z of [30.4, 35.4]) box(x, P, z, x + 0.8, 4.4, z + 0.8, 'marble'); for (const x of [36.4, 43]) box(x, P, 30.4, x + 0.8, 4.4, 31.2, 'marble');
  box(37.5, P, 33.2, 42.6, 4.4, 33.7, 'marble', { back: 'marble' }); box(42.1, P, 33.7, 42.6, 4.4, 38, 'marble'); box(37.5, P, 33.7, 38, 4.4, 35, 'marble'); box(37.5, P, 36.6, 38, 4.4, 38, 'marble'); box(37.5, P + 2.6, 35, 38, 4.4, 36.6, 'marble'); box(37.55, P, 35, 37.66, P + 2.6, 36.6, 'poster', { ghost: true, left: 'poster', glow: 'left' });
  for (const x of [38.4, 40.4]) box(x, P, 33.12, x + 1.4, P + 2.3, 33.2, 'metal', { ghost: true }); box(39.95, P + 1.2, 33.14, 40.25, P + 1.5, 33.2, 'red', { glow: 'back', ghost: true }); G.SECRET = { x0: 38, z0: 33.7, x1: 42, z1: 38 }; vend(38.4, P, 37.1, 'back'); box(41.1, P, 37, 42, P + 0.9, 38, 'crate');
  car(24.4, P, 33, 'white'); car(27.2, P, 33.2, 'red'); car(45, P, 33.2, 'dark'); sgn(24.6, 4.5, 29.8, 29.4, 5.7, 30, 'park', 'back'); sgn(38, 4.5, 29.8, 43.4, 5.8, 30, 'pc', 'back'); for (const x of [26, 33, 40, 46]) box(x - 1, 4.32, 32, x + 1, 4.4, 32.3, 'white', { glow: 'all', ghost: true });
  box(32.6, P, 37.1, 36.8, P + 0.44, 37.7, 'tarp'); sgn(22.1, 2.2, 31.6, 22.2, 2.9, 34.4, 'nosmoke', 'left');
  // 큰길: 버스와 택시, 정류장, 신호등
  box(33.5, 0.35, 23.7, 43, 3.05, 26.1, 'tarp', { front: 'bus', back: 'bus', left: 'dark', right: 'dark', top: 'white', car: true }); G.CARS.push([33.5, 0, 23.7, 'bus', true]); for (const x of [35, 40.6]) box(x, 0, 23.76, x + 1, 0.35, 26.04, 'dark', { car: true }); car(6.4, 0, 18.4, 'white', true); car(13, 0, 23.8, 'taxi', true); car(44, 0, 17.9, 'taxi', true);
  box(33, P + 2.5, 27.5, 39, P + 2.62, 29, 'metal', { ghost: true }); box(33, P, 28.8, 39, P + 2.5, 28.9, 'glass', { glass: true }); for (const x of [33, 38.9]) box(x, P, 27.6, x + 0.1, P + 2.5, 27.7, 'metal'); box(33.6, P + 0.33, 28.2, 38.4, P + 0.44, 28.65, 'metal'); box(34, P, 28.3, 34.2, P + 0.33, 28.6, 'metal'); box(37.8, P, 28.3, 38, P + 0.33, 28.6, 'metal');
  for (const [x, z, s] of [[22.3, 16.3, 1], [29.7, 27.5, -1]]) { box(x - 0.09, P, z - 0.09, x + 0.09, 5.2, z + 0.09, 'metal'); box(Math.min(x, x + s * 2.4), 4.9, z - 0.06, Math.max(x, x + s * 2.4), 5.02, z + 0.06, 'metal', { ghost: true }); box(x + s * 2.4 - 0.6, 4.6, z - 0.14, x + s * 2.4 + 0.6, 5, z + 0.14, 'dark', { ghost: true }); box(x + s * 2.4 - 0.5, 4.68, z - 0.17, x + s * 2.4 - 0.22, 4.92, z + 0.17, 'red', { glow: 'all', ghost: true }); }
  G.LAMPS = [[4, 16.1], [14, 16.1], [35, 16.1], [48.6, 16.1], [11, 27.8], [45, 27.8]]; for (const [x, z] of G.LAMPS) lamp(x, P, z);
  G.HYDRANTS = [[3.4, P, 4], [12, 0.5, 11.6], [33.4, P, 12.6], [48.4, T, 5.4], [23.4, 0, 25.4], [14.4, P, 32.6], [47, P, 29], [33.8, P, 35.6], [4.6, 0, 25.4], [40.6, 0, 20], [21, P, 9.4]];
  G.PROPS = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [26, 21, 13, 3.4, 5, 9]; G.FLOW = true; G.START = { x: 26, y: P, z: 28.8, yaw: 0 };
  G.SPOTS = { rotary: [46, T, 7.6], ext: [12, 0.5, 7.6], candy: [[3.4, P, 9], [48.6, P, 14], [40, P, 35.6], [31, P, 36.6]] };
  // 구역 이름은 동네와 같게: plaza 분수 광장, street 큰길, top 테라스, lot 기둥 주차장, deck 뒷골목, cafe 로비, alley 공원
  G.ZONES = {
    plaza: [[22, 6.4], [31, 7.4], [26, 14], [28.6, 4.6], [23.8, 4.4], [33.6, 11]], street: [[12.4, 20.6], [17.6, 22.6], [27, 21.6], [31.4, 19], [46, 22], [38, 20.6]], top: [[39, 7.6], [46.6, 5.2], [42, 9.6]],
    lot: [[25.6, 31.6], [32.6, 33.6], [35, 31.6], [45.8, 31.6], [31.4, 35]], deck: [[6.4, 4], [11.4, 3.7], [16.6, 4]], cafe: [[8.6, 11], [15, 11.6], [16.4, 7.8]], alley: [[12, 33.4], [10.6, 30.6]],
  };
  G.LIGHTS = s => { const L = [], add = lights(L); for (const [x, z] of G.LAMPS) add(x, 4.6, z, 11, [1, 0.74, 0.42], s.lamp * 1.25); for (const x of [8.6, 12, 15.6]) add(x, 4, 9.8, 8, [1, 0.94, 0.8], 0.62); for (const x of [26, 33, 40, 46]) add(x, 4, 32.4, 9, [0.9, 1, 0.95], 0.42); add(40, 2.4, 35.8, 5, [1, 0.8, 0.45], 0.9); add(27, 8, 5, 12, [0.4, 0.9, 1], 0.3 + s.neon * 0.5); add(7, 2.6, 34.6, 6, [0.55, 1, 0.65], 0.35); return L; };
  G.keepMap('city');
  }

  // ---------- 먹자골목과 노래방 ----------
  // 골목 두 줄을 사거리가 잇는다. 왼쪽 노래방은 방마다 앞뒤로 문이 있고, 오른쪽 고깃집은 앞뒤가 다 열려 있다
  {
  const { B, box, sgn, bld, lamp, vend } = kit(), F = 0.2, C = 3.9, T = 2.4;
  box(0, -1, 0, W, 0, D, 'asphalt'); box(24, -1, 2, 31, 0.014, 38, 'paving', { ghost: true }); for (const z of [4.6, 29.6]) box(2, 0, z - 1.3, 50, 0.012, z + 1.3, 'paving', { ghost: true });
  bld(0, 0, 13, 2, 9, 'brick', 'shutter', 3.4); bld(13, 0, 25, 2, 12, 'facade', 'store', 3.4); bld(25, 0, 38, 2, 8, 'brick', 'store', 3.4); bld(38, 0, W, 2, 11, 'facade', 'shutter', 3.4);
  bld(0, 2, 2, 20, 10, 'facade', 'shutter', 3.4); bld(0, 20, 2, D, 8, 'brick', 'store', 3.4); bld(50, 2, W, 22, 9, 'brick', 'shutter', 3.4); bld(50, 22, W, D, 12, 'facade', 'store', 3.4); bld(2, 38, 24, D, 9, 'facade', 'shutter', 3.4); bld(24, 38, 50, D, 11, 'brick', 'store', 5.4);
  // 벽을 세우되 문 자리를 비운다
  const wx = (z0, z1, a, b, holes, tex, y0 = F, y1 = C) => { let x = a; for (const [p, q] of [...holes, [b, b]]) { if (p > x) box(x, y0, z0, p, y1, z1, tex); if (q > p) box(p, 3.75, z0, q, y1, z1, tex); x = q; } }, wz = (x0, x1, a, b, holes, tex, y0 = F, y1 = C) => { let z = a; for (const [p, q] of [...holes, [b, b]]) { if (p > z) box(x0, y0, z, x1, y1, p, tex); if (q > p) box(x0, 3.75, p, x1, y1, q, tex); z = q; } };
  // 노래방
  box(4, -1, 13.4, 24, F, 26.6, 'carpet'); box(3.9, C, 13.3, 24.1, C + 0.3, 26.7, 'dark'); box(4, C + 0.3, 13.4, 24, 9.4, 26.6, 'facade'); box(3.85, 9.4, 13.25, 24.15, 9.9, 26.75, 'concrete');
  wx(13.4, 13.8, 4, 24, [[8.4, 11.4]], 'room'); wx(26.2, 26.6, 4, 24, [[15.8, 18.8]], 'room'); wz(4, 4.4, 13.8, 26.2, [], 'room'); wz(23.6, 24, 13.8, 26.2, [[18.6, 21.6]], 'room');
  wx(16.4, 16.7, 6.8, 21.2, [[8, 10.2], [12.9, 15.1], [17.8, 20]], 'room'); wx(23.3, 23.6, 6.8, 21.2, [[8, 10.2], [12.9, 15.1], [17.8, 20]], 'room'); for (const x of [6.8, 11.4, 16.3, 20.9]) box(x, F, 16.7, x + 0.3, C, 23.3, 'room');
  for (const [x, a, side] of [[7.1, 10.95, 'left'], [16.6, 20.45, 'left'], [11.7, 15.85, 'left']]) { box(x, F, 18.2, x + 0.7, F + 0.42, 21.8, 'red'); box(x, F + 0.42, 18.2, x + 0.2, F + 0.95, 21.8, 'red'); box(a + 0.33, 1.5, 19, a + 0.45, 2.9, 21.2, 'dark', { [side]: 'tv', glow: side, ghost: true }); box(a + 0.05, F, 19.5, a + 0.45, 1.1, 20.7, 'dark'); }
  G.BALLS = [[9.2, 3.35, 20], [14, 3.35, 20], [18.8, 3.35, 20]]; box(12.9, F, 19.2, 15.1, F + 0.16, 20.8, 'white', { glow: 'top' });
  for (const [x, z] of [[5.6, 15], [12, 15], [17.6, 15], [5.6, 25], [12.4, 25], [21.6, 25]]) box(x - 0.5, C - 0.08, z - 0.12, x + 0.5, C, z + 0.12, 'white', { glow: 'all', ghost: true }); box(4.4, F, 18.6, 5.1, F + 1.05, 21, 'dark', { right: 'sign_sing', glow: 'right' }); vend(22, F, 13.8, 'front');
  sgn(12.6, 4.6, 13.1, 21, 6.7, 13.4, 'sing', 'back'); sgn(8, 4.5, 26.6, 15, 6.25, 26.9, 'sing', 'front'); sgn(24, 4.4, 14.4, 24.25, 6, 18.6, 'sing', 'right'); for (const [a, b] of [[7.9, 8.4], [11.4, 11.9]]) box(a, 0, 13.3, b, 3.6, 13.42, 'room', { glow: 'back', ghost: true }); sgn(18.9, 2.2, 26.6, 21.4, 2.85, 26.7, 'nosmoke', 'front');
  // 고깃집
  box(31, -1, 13.4, 48, F, 26.6, 'deck'); box(30.9, C, 13.3, 48.1, C + 0.3, 26.7, 'dark'); box(31, C + 0.3, 13.4, 48, 8, 26.6, 'brick'); box(30.85, 8, 13.25, 48.15, 8.5, 26.75, 'concrete');
  for (const x of [31, 36.5, 42, 47.5]) for (const z of [13.4, 26.1]) box(x, F, z, x + 0.5, C, z + 0.5, 'bark'); wz(31, 31.3, 13.9, 26.1, [[18.4, 21.6]], 'brick'); wz(47.7, 48, 13.9, 26.1, [[18.4, 21.6]], 'brick'); for (const z of [13.5, 26.4]) { box(36.9, 3.1, z, 42.1, 3.5, z + 0.1, 'tent', { ghost: true }); box(31.4, 3.1, z, 36.6, 3.5, z + 0.1, 'tent', { ghost: true }); box(42.4, 3.1, z, 47.6, 3.5, z + 0.1, 'tent', { ghost: true }); }
  box(36.6, F, 19.1, 42.6, F + 1.05, 20.9, 'bark', { top: 'metal' }); box(38, F + 1.05, 19.7, 41.2, F + 1.9, 20.3, 'store'); sgn(37.6, 2.6, 19.9, 41.6, 3.5, 20.1, 'menu', 'front'); sgn(37.6, 2.6, 19.84, 41.6, 3.5, 19.9, 'menu', 'back');
  for (const x of [33.9, 39.6, 45]) for (const z of [16.3, 23.7]) { box(x - 0.6, F + 0.66, z - 0.6, x + 0.6, F + 0.76, z + 0.6, 'metal', { top: 'grill', glow: 'top' }); box(x - 0.15, F, z - 0.15, x + 0.15, F + 0.66, z + 0.15, 'dark'); box(x - 0.09, 1.95, z - 0.09, x + 0.09, C, z + 0.09, 'metal', { ghost: true }); box(x - 0.24, 1.85, z - 0.24, x + 0.24, 1.98, z + 0.24, 'metal', { ghost: true }); for (const s of [-1, 1]) box(x + s * 1.05 - 0.2, F, z - 0.2, x + s * 1.05 + 0.2, F + 0.42, z + 0.2, 'red'); }
  sgn(34.6, 4.5, 13.1, 44.4, 6.95, 13.4, 'grill', 'back'); sgn(35, 4.5, 26.6, 44, 6.75, 26.9, 'grill', 'front'); sgn(30.75, 4.4, 21, 31, 6, 25.8, 'hof', 'left'); vend(46.8, F, 14, 'left');
  // 포장마차 셋
  for (const x of [8, 17.6, 37]) {
    for (const [a, b] of [[0, 6.2], [4.9, 6.2], [0, 9.3], [4.9, 9.3]]) box(x + a, 0, b, x + a + 0.1, 2.5, b + 0.1, 'metal'); box(x - 0.2, 2.5, 6, x + 5.2, 2.95, 9.6, 'tent', { ghost: true }); box(x + 0.6, 2.95, 6.6, x + 4.4, 3.3, 9, 'tent', { ghost: true });
    box(x + 0.1, 0, 7.4, x + 4.9, 0.95, 8.3, 'tent', { top: 'metal' }); for (const a of [0, 4.9]) box(x + a, 0, 6.3, x + a + 0.1, 0.95, 9.3, 'tent'); for (const a of [1.2, 2.5, 3.8]) { box(x + a - 0.2, 0, 8.75, x + a + 0.2, 0.42, 9.1, 'tarp'); box(x + a - 0.1, 2.2, 7.8, x + a + 0.1, 2.42, 8, 'white', { glow: 'all', ghost: true }); } box(x + 1, 0.95, 7.5, x + 1.7, 1.2, 8.2, 'metal'); box(x + 3, 0.95, 7.6, x + 3.6, 1.35, 8.1, 'dark'); sgn(x + 0.9, 2.55, 9.6, x + 4.1, 3.2, 9.7, 'pocha', 'front'); sgn(x + 0.9, 2.55, 5.9, x + 4.1, 3.2, 6, 'pocha', 'back');
  }
  const table = (x, z) => { box(x - 0.45, 0.62, z - 0.45, x + 0.45, 0.7, z + 0.45, 'red'); box(x - 0.07, 0, z - 0.07, x + 0.07, 0.62, z + 0.07, 'white'); for (const s of [-1, 1]) box(x + s * 0.8 - 0.17, 0, z - 0.17, x + s * 0.8 + 0.17, 0.42, z + 0.17, 'tarp'); }; for (const [x, z] of [[5, 10.8], [15.2, 8], [33.6, 9.4], [45, 8], [10, 31.8], [22, 31.4]]) table(x, z);
  // 2층 옥외 호프: 양쪽 계단으로 오르고 가운데로 뛰어내린다
  box(34, -1, 33.6, 46, T, 38, 'store', { top: 'deck' }); for (let i = 0; i < 12; i++) { box(30.4 + i * 0.3, 0, 34, 34, 0.2 * (i + 1), 38, 'concrete'); box(46, 0, 34, 49.6 - i * 0.3, 0.2 * (i + 1), 38, 'concrete'); }
  for (const [a, b] of [[34, 37.4], [42.6, 46]]) { box(a, T, 33.6, b, T + 0.9, 33.7, 'metal'); box(a, T + 0.9, 33.55, b, T + 1, 33.75, 'deck'); } G.TABLES = [[36, 36.6, T], [44, 36.6, T]]; for (const [x, z, y] of G.TABLES) { box(x - 0.45, y + 0.7, z - 0.45, x + 0.45, y + 0.76, z + 0.45, 'white'); box(x - 0.06, y, z - 0.06, x + 0.06, y + 2.2, z + 0.06, 'metal'); }
  sgn(36, 4.6, 37.8, 44, 6.6, 38, 'hof', 'back'); sgn(37.6, 1, 33.5, 42.4, 2.1, 33.6, 'second', 'back');
  // 뽑기방 골목. 편의점 옆 광고판 뒤에 숨은 방
  box(8, 0, 33.6, 14.6, 7, 38, 'brick', { back: 'store' }); sgn(8.4, 3.5, 33.35, 14.2, 4.95, 33.6, 'store', 'back'); box(20.4, 0, 33.6, 22, 7, 38, 'brick'); box(14.6, 0, 33.6, 16.6, 7, 34, 'brick'); box(18.2, 0, 33.6, 20.4, 7, 34, 'brick'); box(16.6, 2.6, 33.6, 18.2, 7, 34, 'brick'); box(14.6, 3, 34, 20.4, 7, 38, 'brick'); box(16.6, 0, 33.62, 18.2, 2.6, 33.74, 'poster', { ghost: true, back: 'poster', glow: 'back' });
  G.SECRET = { x0: 14.6, z0: 34, x1: 20.4, z1: 38 }; for (const x of [14.8, 15.9, 18.5, 19.4]) box(x, 0, 37.1, x + 0.95, 1.9, 38, 'red', { back: 'claw', glow: 'back' }); for (const x of [2.4, 3.6, 4.8]) box(x, 0, 37, x + 1.05, 1.9, 38, 'red', { back: 'claw', glow: 'back' }); for (const [x, z, s] of [[7.1, 37.1, 0.7], [7.2, 36.3, 0.55], [2.1, 12.4, 0.7], [2.2, 24, 0.6], [49.1, 12, 0.7], [23.1, 37.2, 0.7]]) box(x, 0, z, x + s, s * 0.8, z + s, 'bag');
  // 골목 간판과 머리 위 전구 줄
  sgn(4, 3.9, 2, 10.6, 5.6, 2.25, 'chicken', 'front'); sgn(15, 3.9, 2, 23, 5.9, 2.25, 'second', 'front'); sgn(28, 3.9, 2, 36, 5.9, 2.25, 'hof', 'front'); sgn(41, 3.9, 2, 48, 5.6, 2.25, 'pc', 'front'); sgn(2, 3.9, 6, 2.25, 5.6, 12.4, 'gimbap', 'right'); sgn(49.75, 3.9, 6, 50, 5.5, 12, 'chicken', 'left'); sgn(2, 3.8, 28, 2.25, 5.4, 34, 'pc', 'right'); sgn(49.75, 3.8, 27.4, 50, 5.4, 33.2, 'second', 'left'); sgn(24.6, 5.8, 37.75, 30.4, 7.3, 38, 'grill', 'back');
  sgn(2, 2.2, 14, 2.12, 2.95, 17, 'nosmoke', 'right'); sgn(49.88, 2.2, 23, 50, 2.95, 26, 'nosmoke', 'left'); sgn(25.6, 2.2, 2, 28, 2.9, 2.1, 'nosmoke', 'front');
  G.LAMPS = []; for (const z of [4.4, 11.4, 30]) { box(2, 5.15, z - 0.015, 50, 5.18, z + 0.015, 'dark', { ghost: true }); for (let x = 3.6, i = 0; x < 50; x += 2.3, i++) box(x - 0.13, 4.86, z - 0.13, x + 0.13, 5.14, z + 0.13, i % 3 ? 'white' : 'red', { glow: 'all', ghost: true }); } for (const [x, z] of [[24.6, 12.6], [30.4, 27.4], [3, 27.6]]) { G.LAMPS.push([x, z]); lamp(x, 0, z); }
  G.MICS = [[14, F + 0.16, 20], [27.5, 0, 8.4], [40, T, 36.4]];
  for (const [x, y, z] of [[24.9, 0, 8], [29.4, 0, 8], [12.2, F, 22.3], [38, T, 37.2], [41.3, T, 37.2]]) box(x, y, z, x + 0.7, y + 1.15, z + 0.7, 'speaker');
  G.HYDRANTS = [[4.4, 0, 6], [32.4, 0, 5], [47.6, 0, 11.4], [22, F, 23.0], [5.6, F, 23], [33, F, 20], [49, 0, 17], [6, 0, 35], [28.4, 0, 33.6], [45, T, 35.2], [15.4, 0, 11.4], [25.4, 0, 24]];
  G.TREES = []; G.PROPS = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [27, 20, 11, 7, 4.6, 14]; G.FLOW = true; G.START = { x: 26.6, y: 0, z: 35.6, yaw: 0 }; G.smokeBooth(box, [46.2, 28.3, 50, 32.2], 0, 'w', ['p8', 'p9', 'p10'], [[49, 29.3], [48.9, 31.2], [47.2, 29.4]]);
  G.SPOTS = { rotary: [27.5, 0, 24], ext: [9, F, 22], candy: [[17.4, 0, 35.6], [3, 0, 18], [46.6, F, 24.8], [44.6, 0, 3.4], [41, T, 34.6]] };
  // 구역 이름은 동네와 같게: plaza 사거리, street 포장마차 골목, cafe 노래방, lot 고깃집, top 옥외 호프, deck 뒷골목, alley 옆길
  G.ZONES = {
    plaza: [[27.5, 15], [26, 21], [29.4, 11.4], [28, 28.4], [29.4, 24], [25.6, 12]], street: [[5.4, 4.6], [15.4, 11.4], [29, 4.4], [44, 4.6], [44.6, 11.4], [15.6, 4.4]], cafe: [[9.2, 18], [19, 22.4], [14, 17.6], [18.8, 17.8], [5.6, 17], [22.4, 17]],
    lot: [[33.4, 18.4], [36.8, 15], [44.6, 20], [42.4, 25], [36.8, 22.4]], top: [[38, 35.2], [42.6, 35.2], [45, 36.4]], deck: [[5.6, 30], [13, 29.2], [20, 29.8], [44, 30], [35, 30]], alley: [[3, 21], [49, 22]],
  };
  G.LIGHTS = s => {
    const L = [], add = lights(L), n = s.neon; for (const [x, z] of G.LAMPS) add(x, 4.6, z, 10, [1, 0.74, 0.42], s.lamp);
    for (const x of [6, 15, 24, 33, 42]) { add(x, 4.7, 4.4, 9, [1, 0.72, 0.4], 0.75); add(x + 2, 4.7, 11.4, 9, [1, 0.66, 0.36], 0.6); add(x + 1, 4.7, 30, 9, [1, 0.7, 0.42], 0.7); }
    for (const x of [10.5, 20.1, 39.5]) add(x, 2.1, 7.6, 5.5, [1, 0.62, 0.25], 1.3); add(17, 5, 12.4, 9, [0.2, 0.85, 1], n * 0.75); add(11.5, 4.8, 27.8, 8, [0.2, 0.85, 1], n * 0.7); add(25.4, 4.8, 16.5, 8, [0.25, 0.8, 1], n * 0.6); add(39.5, 5.2, 12, 10, [1, 0.3, 0.12], n * 0.8); add(39.5, 5, 28, 10, [1, 0.35, 0.12], n * 0.75); add(29.6, 5, 23.4, 8, [1, 0.6, 0.15], n * 0.6);
    add(7, 4.6, 3.6, 8, [1, 0.8, 0.2], n * 0.5); add(19, 4.8, 3.6, 9, [1, 0.25, 0.7], n * 0.6); add(45, 4.6, 3.6, 8, [1, 0.25, 0.65], n * 0.55); add(40, 5, 36.4, 9, [1, 0.6, 0.2], n * 0.6); add(27.4, 6, 36.4, 9, [1, 0.35, 0.15], n * 0.5); add(3.6, 4.6, 31, 8, [1, 0.3, 0.7], n * 0.5);
    add(9.2, 3.1, 20, 6, [1, 0.4, 0.8], 2); add(14, 3.1, 20, 6.5, [0.6, 0.6, 1], 2.2); add(18.8, 3.1, 20, 6, [0.35, 1, 0.8], 1.8); for (const x of [6, 12, 18, 22]) { add(x, 3.5, 15, 6, [1, 0.6, 0.85], 1.2); add(x, 3.5, 25, 6, [0.7, 0.65, 1], 1.2); } add(5.6, 3.4, 20, 5, [0.6, 0.6, 1], 0.7); add(22.4, 3.4, 20, 5, [1, 0.5, 0.8], 0.6);
    for (const x of [33.9, 39.6, 45]) for (const z of [16.3, 23.7]) add(x, 2.6, z, 7, [1, 0.7, 0.36], 1.7); for (const z of [15, 20, 25]) for (const x of [34, 45]) add(x, 3.5, z, 7, [1, 0.8, 0.55], 0.7); add(39.6, 3.5, 18, 8, [1, 0.8, 0.55], 1); add(39.6, 3.5, 22, 8, [1, 0.8, 0.55], 1); add(17.4, 2.5, 36, 5, [1, 0.6, 0.8], 1); add(5, 2, 35.4, 6, [1, 0.5, 0.7], 0.8); return L;
  };
  G.keepMap('alley');
  }
  G.kit = kit;
})();
