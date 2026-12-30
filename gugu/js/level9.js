// 스몸비 골목(G.MAPS.lane, 특별 단계). 건물과 건물 사이 너비 2.7m, 길이 67m의 외길. 들머리 → 뒷문 골목 → 회사 앞 볕 드는 마당(출구).
// 너비는 2.8m를 넘기지 않는다: 넓으면 나란히 선 비둘기 사이로도 지나가진다. 사람과 연기, 시계는 crowd.js가 G.CROWD를 읽어 굴린다. 짓는 법은 level.js와 같다
(() => {
  'use strict';
  const G = window.GUGU, W = 20, D = 88, C = 10, H = 1.35, B = [], g = { ghost: true };
  const box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [Math.min(x0, x1), y0, z0], max: [Math.max(x0, x1), y1, z1], tex, ...o }); };
  const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true }), lit = (x0, y0, z0, x1, y1, z1, t = 'white') => box(x0, y0, z0, x1, y1, z1, t, { glow: 'all', ghost: true });
  // s: 1 오른쪽 벽, -1 왼쪽 벽. at(s, d)는 벽에서 골목 안쪽으로 d만큼 나온 자리
  const at = (s, d) => C + s * (H - d), far = s => s > 0 ? W : 0;
  // 소화전이 들어앉은 벽감: 연기 고리를 피해 들어갈 수도 있다 [쪽, z0, z1]
  const NOOK = [[1, 55.4, 57], [-1, 43.2, 44.8], [-1, 31.8, 33.4], [1, 22, 23.6]], DEEP = 0.85;
  box(0, -1, 0, W, 0, D, 'asphalt'); box(C - 0.16, 0, 10, C + 0.16, 0.012, 77, 'metal', g); for (const s of [1, -1]) box(at(s, 0), 0, 10, at(s, 0.34), 0.014, 77, 'paving', g);
  // 양쪽 건물: 구간마다 벽과 높이가 다르다
  const wall = (s, z0, z1, h, tex, base) => {
    let z = z0; const put = (a, b, d) => { if (b > a) { box(at(s, -d), 0, a, far(s), 3.4, b, base); } };
    for (const [q, a, b] of NOOK) if (q === s && a >= z0 && b <= z1) { put(z, a, 0); put(a, b, DEEP); box(at(s, 0), 2.35, a, far(s), 3.4, b, base); lit(at(s, -DEEP), 2.25, a + 0.4, at(s, -DEEP + 0.5), 2.33, b - 0.4); z = b; } put(z, z1, 0);
    box(at(s, 0), 3.4, z0, far(s), h, z1, tex); box(at(s, 0.1), 3.4, z0, at(s, 0), 3.56, z1, 'concrete', g); box(at(s, 0.16), h, z0, far(s), h + 0.4, z1, 'concrete');
  };
  [[64, 77, 11, 'brick', 'concrete'], [48, 64, 15, 'facade', 'tile'], [34, 48, 12, 'brick', 'brick'], [21, 34, 17, 'facade', 'concrete'], [10, 21, 13, 'brick', 'marble']].forEach(q => wall(1, ...q));
  [[68, 77, 14, 'facade', 'tile'], [52, 68, 10, 'brick', 'brick'], [39, 52, 16, 'facade', 'concrete'], [24, 39, 11, 'brick', 'tile'], [10, 24, 15, 'facade', 'concrete']].forEach(q => wall(-1, ...q));
  // 뒷문, 셔터, 환풍구, 실외기, 배관. 머리에 걸리지 않게 낮은 것은 벽에 붙이고 나머지는 2.4m 위로만 내민다
  for (const [s, z, t] of [[1, 73, 'metal'], [-1, 70.4, 'shutter'], [1, 61.4, 'metal'], [-1, 58, 'metal'], [1, 50.4, 'shutter'], [-1, 48, 'metal'], [1, 39.6, 'metal'], [-1, 36, 'shutter'], [1, 28, 'metal'], [-1, 21, 'metal'], [1, 15, 'shutter']]) { const w = t === 'shutter' ? 1.3 : 0.55; box(at(s, 0), 0, z - w, at(s, 0.04), 2.15, z + w, t, g); box(at(s, 0), 2.15, z - w - 0.1, at(s, 0.3), 2.24, z + w + 0.1, 'concrete', g); if (t === 'metal') lit(at(s, 0), 2.42, z - 0.14, at(s, 0.14), 2.56, z + 0.14); }
  for (const [s, z, y] of [[-1, 74.6, 2.7], [1, 69.4, 2.6], [1, 68.2, 3.7], [-1, 64, 2.6], [-1, 62.6, 2.6], [1, 58.8, 2.9], [-1, 54.4, 2.6], [1, 52.4, 3.8], [-1, 50, 3.7], [1, 46.6, 2.6], [1, 45.2, 2.6], [-1, 41.4, 2.7], [-1, 38, 3.8], [1, 36.4, 2.6], [1, 32.2, 2.6], [1, 30.8, 2.6], [1, 25, 2.8], [-1, 18, 2.6], [1, 18.6, 3.8], [1, 12.4, 2.6]]) { box(at(s, 0), y, z - 0.42, at(s, 0.36), y + 0.62, z + 0.42, 'metal', g); box(at(s, 0.36), y + 0.08, z - 0.3, at(s, 0.38), y + 0.54, z + 0.3, 'dark', g); }
  for (const [s, z] of [[1, 76], [-1, 67.6], [1, 63.8], [-1, 52.2], [1, 48.2], [-1, 39.2], [1, 34.2], [-1, 24.2], [1, 21.2], [-1, 11]]) { box(at(s, 0), 0, z - 0.06, at(s, 0.12), 10, z + 0.06, 'metal', g); box(at(s, 0), 3, z - 0.1, at(s, 0.16), 3.1, z + 0.1, 'dark', g); }
  for (const [z, y] of [[71, 4.6], [60, 5.2], [47, 4.4], [37.4, 5], [27, 4.7], [16, 5.1]]) { box(at(-1, 0), y, z - 0.012, at(1, 0), y + 0.025, z + 0.012, 'black', g); box(at(-1, 0), y + 0.3, z + 0.4, at(1, 0), y + 0.32, z + 0.42, 'black', g); }
  // 금연구역이라고 적힌 바로 앞에서 피운다
  for (const [s, z] of [[1, 65.6], [-1, 56], [1, 42.6], [1, 34.6], [-1, 22.7]]) box(at(s, 0), 1.5, z - 0.8, at(s, 0.05), 1.95, z + 0.8, 'dark', { [s > 0 ? 'left' : 'right']: 'sign_nosmoke', ghost: true });
  for (const [s, z, k] of [[-1, 72.6, 'hof'], [1, 54, 'pc'], [-1, 46.4, 'sing'], [1, 30, 'gimbap'], [-1, 14.6, 'cafe']]) box(at(s, 0), 3.75, z - 0.09, at(s, 0.95), 4.35, z + 0.09, 'dark', { front: 'sign_' + k, back: 'sign_' + k, glow: 'front back', ghost: true });
  // 들머리: 골목 밖 작은 길
  box(0, 0, 77, 6, 9, D, 'brick'); box(14, 0, 77, W, 12, D, 'facade'); box(6, 0, 86, 14, 8, D, 'brick', { back: 'store' }); sgn(7.4, 3.6, 85.9, 12.6, 5, 86, 'gimbap', 'back');
  // 출구: 볕이 드는 회사 앞마당
  box(0, 0, 0, W, 0.012, 10, 'paving', g); box(0, 0, 0, W, 16, 2, 'tower', { front: 'tower' }); box(6.6, 0, 2, 13.4, 3.4, 2.3, 'marble'); box(7.6, 0, 2.3, 12.4, 2.9, 2.36, 'glass', g); for (const x of [7.6, 9.95, 12.3]) box(x, 0, 2.36, x + 0.1, 2.9, 2.42, 'dark', g); box(7.6, 2.8, 2.36, 12.4, 2.95, 2.42, 'dark', g); sgn(7.4, 3.5, 2, 12.6, 4.9, 2.2, 'office', 'front'); box(0, 0, 2, 1, 7, 10, 'brick'); box(W - 1, 0, 2, W, 7, 10, 'brick');
  for (const x of [3, 15.4]) { box(x, 0, 4, x + 1.6, 0.5, 6.4, 'marble'); box(x + 0.15, 0.5, 4.15, x + 1.45, 1, 6.25, 'leaf', g); }
  for (const q of [[-1, 0, 0, D], [W, 0, W + 1, D], [0, -1, W, 0], [0, D, W, D + 1]]) box(q[0], -1, q[1], q[2], 14, q[3], 'concrete', { nodraw: true });

  G.TREES = []; G.PROPS = []; G.TABLES = []; G.LAMPS = []; G.LEGAL = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [C, 44, 0.5, 14, 2.6, 6]; G.FLOW = true; G.START = { x: C, y: 0, z: 80.4, yaw: 0 };
  G.SPOTS = { rotary: [C, 0, 77.6], ext: null, candy: [] };
  G.HYDRANTS = NOOK.map(([s, a, b]) => [at(s, -0.42), 0, (a + b) / 2]);
  // 비둘기가 멈춰 서서 피우는 자리 [가운데에서 옆으로, z, 종류(1 보통, 2 뚱뚱)]. 뚱뚱한 둘이 나란히 선 곳은 길목(gate): 하나라도 꺼야 지나간다. 길목은 소화전을 지난 뒤에 둔다: 물이 떨어져도 되돌아갈 곳이 가깝다. 물결(cast.js)이 p1부터 이름으로 부른다
  const POST = [[-0.5, 70.6, 1], [0.55, 67, 1], [-0.76, 63, 2], [0.76, 63, 2], [0, 59.2, 1], [-0.6, 54, 1], [-0.76, 50.6, 2], [0.76, 50.6, 2], [0.6, 47, 1], [-0.55, 41.8, 1], [0, 38.8, 1], [0.6, 35.2, 1], [-0.76, 30.2, 2], [0.76, 30.2, 2], [-0.6, 27, 1], [0.1, 24.2, 1], [-0.76, 20.2, 2], [0.76, 20.2, 2], [-0.5, 16.8, 1], [-0.76, 13.2, 2], [0.76, 13.2, 2]];
  G.ZONES = {}; POST.forEach(([x, z], i) => { G.ZONES['p' + (i + 1)] = [[C + x, z]]; });   // 종류는 cast.js의 물결과 맞춘다
  // slow: 출구 쪽으로 천천히 걷는 사람이 서 있는 z. 내 쪽으로 오는 사람은 crowd.js가 계속 내보낸다
  G.CROWD = { c: C, half: H, z0: 77, z1: 10, exit: 9.2, clock: 45, reach: 13, posts: POST.map(([x, z]) => [C + x, z]), slow: [57, 40, 25.6] };
  G.LIGHTS = s => { const L = [], add = (x, y, z, r, c, k) => { if (k > 0.01) L.push({ x, y, z, r, c: c.map(v => v * k) }); }; for (const [q, a, b] of NOOK) add(at(q, -0.3), 2.1, (a + b) / 2, 4.5, [0.8, 0.94, 1], 0.8 * s.lamp); for (const [x, z] of [[10.9, 73], [10.9, 61.4], [9.1, 58], [9.1, 48], [10.9, 39.6], [10.9, 28], [9.1, 21]]) add(x, 2.4, z, 5, [1, 0.8, 0.5], 0.7 * s.lamp);
    for (const [x, z, c] of [[9.4, 72.6, [1, 0.6, 0.2]], [10.6, 54, [1, 0.3, 0.65]], [9.4, 46.4, [0.3, 0.85, 1]], [10.6, 30, [1, 0.75, 0.3]], [9.4, 14.6, [1, 0.85, 0.6]]]) add(x, 4, z, 6, c, s.neon * 0.6); return L; };
  G.keepMap('lane');
})();
