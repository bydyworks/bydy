// 지도 둘: G.MAPS.roof는 연기 바다 위의 아파트 옥상들(건물 사이는 낭떠러지), G.MAPS.plant는 거대한 담배 공장(컨베이어). 짓는 법은 level.js와 같다
(() => {
  'use strict';
  const G = window.GUGU, W = 52, D = 40;
  const lights = L => (x, y, z, r, c, k) => { if (k > 0.01) L.push({ x, y, z, r, c: c.map(v => v * k) }); };

  // ---------- 아파트 옥상 ----------
  // 높이가 다른 옥상 여섯을 널빤지 다리 여덟 개가 고리로 잇는다. VOID가 켜지면 바닥이 없는 곳은 -9로 친다
  {
  const { B, box, sgn } = G.kit(), Y = -16, A = 1, S = 1.6, C = 2.2, N = 1.4, E = 2.6, F = 1;
  const roof = (x0, z0, x1, z1, y) => box(x0, Y, z0, x1, y, z1, 'apt', { top: 'roof' });
  // 난간: 바깥쪽은 높고, 건물 사이는 발목 높이라 밀리면 넘어간다. holes는 다리가 놓인 자리
  const edge = (ax, at, a, b, y, holes, hi) => { let p = a; const t = hi ? 'white' : 'concrete', h = hi ? 1.1 : 0.26; for (const [q, r] of [...holes, [b, b]]) { if (q > p) ax === 'x' ? box(at, y, p, at + 0.25, y + h, q, t) : box(p, y, at, q, y + h, at + 0.25, t); p = r; } };
  G.RAILS = []; const span = (ax, a, b, c0, c1, tops) => { G.RAILS.push([ax, a, b, c0, c1]); const l = (b - a) / tops.length; tops.forEach((y, i) => { const p = a + i * l, q = p + l; ax === 'x' ? box(p, y - 0.14, c0, q, y, c1, 'deck') : box(c0, y - 0.14, p, c1, y, q, 'deck'); for (const c of [c0, c1 - 0.05]) { const o = { ghost: true }; ax === 'x' ? box(p, y + 0.85, c, q, y + 0.9, c + 0.05, 'taxi', o) : box(c, y + 0.85, p, c + 0.05, y + 0.9, q, 'taxi', o); ax === 'x' ? box(p, y, c, p + 0.06, y + 0.9, c + 0.05, 'metal', o) : box(c, y, p, c + 0.05, y + 0.9, p + 0.06, 'metal', o); } }); };
  roof(4, 26, 18, 37, A); edge('x', 4, 26, 37, A, [], 1); edge('z', 36.75, 4.25, 18, A, [], 1); edge('z', 26, 4.25, 18, A, [[7, 9.4]]); edge('x', 17.75, 26.25, 36.75, A, [[30, 32.4]]);
  roof(24, 27, 47, 37, S); edge('z', 36.75, 24, 47, S, [], 1); edge('x', 46.75, 27, 36.75, S, [], 1); edge('z', 27, 24, 46.75, S, [[27, 29.6], [42, 44.4]]); edge('x', 24, 27.25, 36.75, S, [[30, 32.4]]);
  roof(17, 13, 35, 23, C); edge('x', 17, 13, 23, C, [[15, 17.4]]); edge('x', 34.75, 13, 23, C, [[17, 19.4]]); edge('z', 13, 17.25, 34.75, C, [[24, 26.4]]); edge('z', 22.75, 17.25, 34.75, C, [[27, 29.6]]);
  roof(3, 4, 14, 20, N); edge('x', 3, 4, 20, N, [], 1); edge('z', 4, 3.25, 14, N, [], 1); edge('x', 13.75, 4.25, 20, N, [[5.5, 7.8], [15, 17.4]]); edge('z', 19.75, 3.25, 13.75, N, [[7, 9.4]]);
  roof(39, 6, 49, 22, E); edge('x', 48.75, 6, 22, E, [], 1); edge('z', 6, 39, 48.75, E, [], 1); edge('x', 39, 6.25, 22, E, [[6.5, 8.8], [17, 19.4]]); edge('z', 21.75, 39.25, 48.75, E, [[42, 44.4]]);
  roof(18, 3, 34, 9.5, F); edge('z', 3, 18, 34, F, [], 1); edge('x', 18, 3.25, 9.5, F, [[5.5, 7.8]]); edge('x', 33.75, 3.25, 9.5, F, [[6.5, 8.8]]); edge('z', 9.25, 18.25, 33.75, F, [[24, 26.4]]);
  span('x', 18, 24, 30, 32.4, [1.2, 1.4, 1.6]); span('z', 20, 26, 7, 9.4, [1.4, 1.2, 1]); span('x', 14, 17, 15, 17.4, [1.7, 2]); span('z', 23, 27, 27, 29.6, [2, 1.8]);
  span('z', 9.5, 13, 24, 26.4, [1.4, 1.8]); span('x', 35, 39, 17, 19.4, [2.3, 2.5]); span('x', 14, 18, 5.5, 7.8, [1.3, 1.1]); span('x', 34, 39, 6.5, 8.8, [1.4, 1.8, 2.2, 2.5]); span('z', 22, 27, 42, 44.4, [2.4, 2.1, 1.8]);
  // 옥탑방과 물탱크
  const hut = (x0, z0, x1, z1, y, side, tex = 'brick') => { box(x0, y, z0, x1, y + 2.6, z1, tex); box(x0 - 0.25, y + 2.6, z0 - 0.25, x1 + 0.25, y + 2.8, z1 + 0.25, 'concrete'); if (side) { const m = (z0 + z1) / 2, r = side === 'right'; box(r ? x1 : x0 - 0.05, y, m - 0.5, r ? x1 + 0.05 : x0, y + 2, m + 0.5, 'shutter', { ghost: true }); box(r ? x1 : x0 - 0.08, y + 2.1, m - 0.2, r ? x1 + 0.08 : x0, y + 2.25, m + 0.2, 'white', { glow: 'all', ghost: true }); } }, tank = (x, y, z, tex = 'tarp') => { for (const a of [0.1, 1.5]) for (const b of [0.1, 1.5]) box(x + a, y, z + b, x + a + 0.12, y + 0.6, z + b + 0.12, 'metal'); box(x, y + 0.6, z, x + 1.7, y + 2.2, z + 1.7, tex); box(x + 0.25, y + 2.2, z + 0.25, x + 1.45, y + 2.4, z + 1.45, tex); };
  hut(5, 30.4, 9, 34.4, A, 'right'); tank(6, A + 2.8, 31.4); hut(36, 33, 41, 36.7, S, 'left'); tank(38.4, S + 2.8, 34, 'taxi'); hut(24.4, 16.6, 28.4, 19.6, C, 'right', 'white'); tank(25.4, C + 2.8, 17.2); hut(44.8, 10, 48.7, 14, E, 'left');
  sgn(24.6, C + 1.4, 19.6, 28.2, C + 2.4, 19.7, 'roof', 'front'); sgn(24.6, C + 1.4, 16.5, 28.2, C + 2.4, 16.6, 'nosmoke', 'back'); sgn(9, A + 2.05, 30.6, 9.06, A + 2.5, 31.7, 'nosmoke', 'right'); sgn(44.7, E + 1.6, 13, 44.8, E + 2, 13.9, 'nosmoke', 'left'); sgn(36.4, S + 1.5, 32.9, 40.6, S + 2.4, 33, 'pocha', 'back');
  // 숨은 옥탑방: 동쪽 벽 포스터가 문이다
  for (const [a, b, c, d] of [[3.25, 8, 8.4, 8.3], [3.25, 12.4, 8.4, 12.7], [8.1, 8.3, 8.4, 9.4], [8.1, 11.2, 8.4, 12.4]]) box(a, N, b, c, N + 2.6, d, 'brick'); box(8.1, N + 2.3, 9.4, 8.4, N + 2.6, 11.2, 'brick'); box(3, N + 2.6, 7.8, 8.6, N + 2.8, 12.9, 'concrete'); box(8.26, N, 9.4, 8.38, N + 2.3, 11.2, 'poster', { ghost: true, right: 'poster' }); G.SECRET = { x0: 3.2, z0: 8.3, x1: 8.1, z1: 12.4 }; box(3.3, N, 8.4, 4.2, N + 0.42, 10.4, 'red'); box(3.3, N, 11.3, 4.2, N + 1.9, 12.3, 'metal', { right: 'vend', glow: 'right' });
  // 빨래, 평상, 장독, 텃밭, 실외기
  const wash = (x, y, z, l, cols) => { for (const a of [0, l]) { box(x + a - 0.05, y, z - 0.05, x + a + 0.05, y + 2, z + 0.05, 'metal'); box(x + a - 0.05, y + 1.95, z - 0.5, x + a + 0.05, y + 2, z + 0.5, 'metal', { ghost: true }); } box(x, y + 1.93, z - 0.01, x + l, y + 1.95, z + 0.01, 'dark', { ghost: true }); cols.forEach((c, i) => box(x + 0.3 + i * 1.15, y + (i & 1 ? 0.95 : 0.7), z - 0.02, x + 1.3 + i * 1.15, y + 1.93, z + 0.02, c, { ghost: true })); };
  wash(9.4, A, 36.2, 4.6, ['white', 'red', 'taxi', 'white']); wash(29.4, S, 30.6, 5.6, ['tarp', 'white', 'red', 'white']); wash(20.6, F, 5.2, 5, ['white', 'tarp', 'white', 'red']); wash(40.4, E, 15.8, 3.6, ['red', 'white', 'tarp']); wash(5, N, 15, 3.6, ['white', 'taxi', 'white']);
  const flat = (x, y, z) => { box(x, y + 0.3, z, x + 2.3, y + 0.4, z + 1.7, 'deck'); for (const a of [0.1, 2]) for (const b of [0.1, 1.4]) box(x + a, y, z + b, x + a + 0.2, y + 0.3, z + b + 0.2, 'bark'); }; flat(11.6, A, 28.4); flat(26.4, S, 33.2); flat(29.6, C, 14.4); flat(10.4, N, 8.8); flat(29.2, F, 5.4);
  for (const [x, y, z, s] of [[17, A, 26.6, 0.6], [16.3, A, 26.5, 0.5], [45.8, S, 35.8, 0.7], [45, S, 36, 0.6], [45.9, S, 35, 0.55], [18.6, F, 8.4, 0.6], [19.3, F, 8.5, 0.5], [18.5, C, 21.6, 0.7], [19.3, C, 21.8, 0.6], [4, N, 5, 0.7], [4.8, N, 4.8, 0.6]]) { box(x, y, z, x + s, y + s * 1.1, z + s, 'bark'); box(x - 0.04, y + s * 1.1, z - 0.04, x + s + 0.04, y + s * 1.1 + 0.08, z + s + 0.04, 'dark'); }
  const farm = (x, y, z, w, d) => { box(x, y, z, x + w, y + 0.36, z + d, 'crate'); box(x + 0.06, y + 0.36, z + 0.06, x + w - 0.06, y + 0.72, z + d - 0.06, 'leaf', { ghost: true }); }; farm(33, S, 34.9, 2.4, 1); farm(42.6, S, 35.6, 1.9, 1); farm(31, C, 20.6, 2.6, 1); farm(46, E, 7, 2.4, 1); farm(4, N, 18.2, 2.4, 1); farm(27, F, 3.6, 2.4, 0.9);
  for (const [x, y, z] of [[21.5, C, 13.9], [22.6, C, 13.9], [32.4, C, 17.6], [42, E, 6.6], [12.4, N, 11.6], [24.8, S, 35.4], [33.6, S, 27.8]]) box(x, y, z, x + 0.95, y + 0.85, z + 0.5, 'metal'); for (const [x, y, z] of [[4.6, A, 36.3], [46.4, S, 27.6], [34.4, C, 13.4], [48.4, E, 21.4], [3.6, N, 4.4], [18.6, F, 3.6]]) { box(x - 0.03, y, z - 0.03, x + 0.03, y + 4.6, z + 0.03, 'metal', { ghost: true }); for (const a of [3.4, 3.9, 4.4]) box(x - 0.6, y + a, z - 0.02, x + 0.6, y + a + 0.03, z + 0.02, 'metal', { ghost: true }); box(x - 0.07, y + 4.6, z - 0.07, x + 0.07, y + 4.75, z + 0.07, 'red', { glow: 'all', ghost: true }); }
  // 둘레의 더 높은 동들
  for (const [x0, z0, x1, z1, h] of [[-16, -12, -5, 4, 13], [-15, 12, -4, 24, 18], [-14, 32, -5, 48, 10], [4, -20, 17, -7, 16], [22, -22, 36, -9, 22], [41, -18, 54, -6, 12], [58, -4, 70, 10, 19], [57, 17, 68, 30, 14], [58, 36, 70, 50, 20], [8, 46, 21, 58, 15], [28, 47, 43, 58, 19]]) { box(x0, Y, z0, x1, h, z1, 'apt'); box(x0 + 2, h, z0 + 2, x1 - 2, h + 2.4, z1 - 2, 'concrete'); }
  G.VOID = true; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [26, 20, 14, 9, 7, 16]; G.FLOW = true; G.START = { x: 14.4, y: A, z: 35.2, yaw: -0.35 }; G.LEGAL = []; G.PROPS = []; G.TREES = []; G.TABLES = [];
  G.SPOTS = { rotary: [30.4, S, 28.6], ext: [41, E, 9.6], candy: [[5.6, N, 11.4], [16.4, A, 28.8], [47.6, E, 20.6], [22.6, F, 8], [44.6, S, 33.4]] };
  G.HYDRANTS = [[16.4, A, 35.4], [10.6, A, 27.4], [25.4, S, 34], [45.2, S, 29], [18.8, C, 14.4], [23, C, 21.6], [12.4, N, 18.4], [12.2, N, 13.6], [19.8, F, 7.2], [32.4, F, 4.6], [47.4, E, 16.6], [40.6, E, 20.4]];
  // 구역 이름은 동네와 같게: plaza 가운데 동, street 남동, cafe 북서, lot 북동, top 북쪽, deck·alley 시작한 동
  G.ZONES = {
    plaza: [[20.4, 16], [31, 17], [21, 20.6], [29.6, 21], [22.4, 18]], street: [[26, 29], [34.6, 32], [39.6, 30], [43.6, 33.6], [31.6, 34]], cafe: [[10.6, 6.4], [11.4, 12.6], [10, 17.4], [6.4, 17]], lot: [[41.4, 12], [42.6, 18.6], [46.6, 19]], top: [[20.4, 6.6], [28, 7.4], [32, 7.6]], deck: [[15.6, 30], [10.6, 30.6], [5.6, 28.6]], alley: [[11, 35.4]],
  };
  G.LIGHTS = s => { const L = [], add = lights(L), n = s.lamp; add(10.4, A + 2, 32.4, 9, [1, 0.7, 0.4], n); add(35, S + 2, 34.8, 9, [1, 0.7, 0.4], n); add(29.6, C + 2, 18.1, 9, [1, 0.75, 0.45], n * 1.2); add(26.4, C + 2, 21, 8, [0.4, 0.9, 1], n); add(43.8, E + 2, 12, 9, [1, 0.7, 0.4], n); add(5.6, N + 1.9, 10.4, 6, [1, 0.6, 0.4], n * 1.3); for (const [x, z] of [[25, 6], [10, 10]]) add(x, 3.6, z, 9, [1, 0.8, 0.5], n * 0.7); return L; };
  G.keepMap('roof');
  }

  // ---------- 담배 공장 ----------
  // 한가운데 큰 가마를 빙 도는 넓은 홀. 앞뒤로 컨베이어가 반대로 흐르고, 남북에 높은 난간길이 있다
  {
  const { B, box, sgn } = G.kit(), H = 9, T = 2.4;
  box(0, -1, 0, W, 0, D, 'plate'); for (const [a, b, c, d] of [[0, 0, W, 2], [0, 38, W, D], [0, 2, 2, 38], [50, 2, W, 38]]) { box(a, 0, b, c, 1.3, d, 'hazard'); box(a, 1.3, b, c, H, d, 'steel'); }
  // 지붕은 뼈대만 남아 붉은 하늘이 보인다
  for (const x of [8, 17, 35, 44]) { box(x - 0.2, H - 0.6, 2, x + 0.2, H, 38, 'metal', { ghost: true }); } for (const z of [13, 27]) box(2, H - 0.2, z - 0.2, 50, H + 0.2, z + 0.2, 'metal', { ghost: true });
  // 가마와 굴뚝
  for (const [a, b, c, d, h, t] of [[22, 17.4, 30, 22.6, 5.4, 'furnace'], [23.4, 16, 28.6, 24, 5.4, 'furnace'], [22.6, 16.6, 29.4, 23.4, 6.4, 'steel'], [24, 18, 28, 22, 19, 'chimney']]) box(a, 0, b, c, h, d, t); box(23.6, 18.9, 17.6, 28.4, 19.6, 22.4, 'red', { glow: 'all', ghost: true });
  for (const [x0, z0, x1, z1, s] of [[24.6, 15.9, 27.4, 16, 'back'], [24.6, 24, 27.4, 24.1, 'front'], [21.9, 18.7, 22, 21.3, 'left'], [30, 18.7, 30.1, 21.3, 'right']]) box(x0, 0.7, z0, x1, 2.7, z1, 'dark', { [s]: 'ember', glow: s, ghost: true }); sgn(23.8, 3.5, 24, 28.2, 4.7, 24.12, 'plant', 'front'); sgn(23.8, 3.5, 15.88, 28.2, 4.7, 16, 'plant', 'back');
  for (const [z, y] of [[19, 5.6], [21, 6.1]]) { box(2, y, z - 0.25, 22.6, y + 0.5, z + 0.25, 'metal', { ghost: true }); box(29.4, y, z - 0.25, 50, y + 0.5, z + 0.25, 'metal', { ghost: true }); }
  // 남북의 높은 길. 양 끝이 계단이고 가운데로 뛰어내린다
  for (const [a, b, e] of [[2, 6.6, 6.5], [33.4, 38, 33.4]]) {
    box(10, 0, a, 42, T, b, 'steel', { top: 'plate' }); for (let i = 0; i < 12; i++) { box(6.4 + i * 0.3, 0, a, 10, 0.2 * (i + 1), b, 'plate'); box(42, 0, a, 45.6 - i * 0.3, 0.2 * (i + 1), b, 'plate'); }
    for (const [p, q] of [[10, 16], [19.5, 23.5], [28.5, 32.5], [36, 42]]) { box(p, T + 0.8, e, q, T + 0.9, e + 0.1, 'taxi'); box(p, T + 0.35, e + 0.03, q, T + 0.42, e + 0.07, 'taxi', { ghost: true }); for (let x = p; x <= q; x += (q - p) / 2) box(Math.min(x, q - 0.08), T, e, Math.min(x, q - 0.08) + 0.08, T + 0.8, e + 0.1, 'taxi'); }
  }
  // 컨베이어: 위에 선 것을 v m/s로 나른다 (game.js stepShow)
  G.BELTS = [{ x0: 6, x1: 46, z0: 9, z1: 11.4, y: 0.35, v: 2.6 }, { x0: 6, x1: 46, z0: 28.6, z1: 31, y: 0.35, v: -2.6 }];
  for (const b of G.BELTS) { box(b.x0, 0, b.z0, b.x1, b.y, b.z1, 'dark'); for (const z of [b.z0, b.z1 - 0.12]) box(b.x0, b.y, z, b.x1, b.y + 0.05, z + 0.12, 'taxi', { ghost: true }); for (const [p, q, s] of [[3.4, 6, 'right'], [46, 48.6, 'left']]) { box(p, 0, b.z0 - 0.3, q, 2.6, b.z1 + 0.3, 'machine', { [s]: 'machine' }); box(s === 'right' ? q : p - 0.04, b.y, b.z0 + 0.2, s === 'right' ? q + 0.04 : p, 1.5, b.z1 - 0.2, 'black', { ghost: true }); box(p + 0.8, 2.6, b.z0 + 0.5, p + 1.4, H - 1, b.z0 + 1.1, 'metal', { ghost: true }); } }
  // 서쪽 잎담배 더미, 동쪽 포장 상자와 기계
  for (const [x, z, w, d, h] of [[5, 14, 3, 2.6, 2.2], [8, 14, 1.4, 1.4, 1.1], [10, 18.6, 2, 3, 1.3], [4, 22.6, 2.6, 3.4, 2.4], [6.6, 24.6, 1.4, 1.4, 1.2], [13.6, 23.6, 1.5, 1.5, 1.2]]) box(x, 0, z, x + w, h, z + d, 'bale');
  for (const [x, z, w, d, h] of [[44, 14, 3, 2.4, 2.4], [42.6, 14, 1.4, 1.4, 1.2], [40, 18.4, 1.8, 3.2, 1.3], [45.6, 23, 2.8, 3, 2.4], [44.2, 24.6, 1.4, 1.4, 1.2], [37, 23.4, 1.5, 1.5, 1.2]]) box(x, 0, z, x + w, h, z + d, 'carton');
  for (const x of [14, 37.2]) for (const z of [13.4, 26]) { box(x, 0, z, x + 0.8, H, z + 0.8, 'hazard'); }
  for (const [x, z] of [[17.6, 2.3], [32.4, 2.3], [17.6, 37], [32.4, 37]]) { box(x, T, z, x + 2, T + 1.5, z + 0.7, 'machine'); }
  // 북서쪽 구석의 숨은 관리실
  box(6, 0, 2, 6.4, 3, 6.9, 'steel'); box(2, 0, 6.5, 3.2, 3, 6.9, 'steel'); box(4.8, 0, 6.5, 6, 3, 6.9, 'steel'); box(3.2, 2.4, 6.5, 4.8, 3, 6.9, 'steel'); box(2, 3, 2, 6.4, 3.3, 6.9, 'metal'); box(3.2, 0, 6.72, 4.8, 2.4, 6.86, 'poster', { ghost: true, front: 'poster', glow: 'front' }); G.SECRET = { x0: 2, z0: 2, x1: 6, z1: 6.5 }; box(2, 0, 2, 5, 0.9, 2.8, 'machine', { top: 'metal' }); box(2.3, 1.3, 2, 4.7, 2.5, 2.08, 'dark', { front: 'tv', glow: 'front', ghost: true });
  sgn(12, 5.2, 2, 20, 6.8, 2.2, 'plant', 'front'); sgn(32, 5.2, 2, 40, 6.8, 2.2, 'plant', 'front'); sgn(12, 5.2, 37.8, 20, 6.8, 38, 'plant', 'back'); sgn(32, 5.2, 37.8, 40, 6.8, 38, 'plant', 'back'); sgn(2, 3.4, 17.5, 2.15, 4.6, 22.5, 'nosmoke', 'right'); sgn(49.85, 3.4, 17.5, 50, 4.6, 22.5, 'nosmoke', 'left'); for (const x of [14, 37.2]) for (const z of [13.4, 26]) box(x - 0.03, 2, z - 0.03, x + 0.83, 2.5, z + 0.83, 'dark', { front: 'sign_nosmoke', back: 'sign_nosmoke', left: 'sign_nosmoke', right: 'sign_nosmoke', ghost: true });
  G.LAMPS = []; for (const x of [8, 17, 35, 44]) for (const z of [8, 20, 32]) { G.LAMPS.push([x, z]); box(x - 0.4, 6.6, z - 0.4, x + 0.4, 6.75, z + 0.4, 'white', { glow: 'all', ghost: true }); box(x - 0.03, 6.75, z - 0.03, x + 0.03, H - 0.6, z + 0.03, 'dark', { ghost: true }); }
  G.PROPS = []; G.TREES = []; G.TABLES = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [26, 20, 17, 13, 5.4, 20]; G.FLOW = true; G.START = { x: 26, y: T, z: 36.4, yaw: 0 }; G.LEGAL = [];
  G.SPOTS = { rotary: [26, 0, 26.6], ext: [26, 0, 13.4], candy: [[3, 0, 5.4], [3, 0, 20], [49, 0, 20], [13, T, 36], [39, T, 4]] };
  G.HYDRANTS = [[12, 0, 15.4], [4, 0, 27.4], [48.4, 0, 27.6], [40.6, 0, 26.6], [33, 0, 13], [19, 0, 26.6], [48.6, 0, 6], [21.6, T, 3.4], [30.4, T, 36.6], [39, 0, 15.6], [12.4, 0, 27], [14, T, 4.4]];
  // 구역 이름은 동네와 같게: plaza 가마 둘레, street 컨베이어 곁, top 북쪽 난간길, deck 남쪽 난간길, cafe 잎담배 창고, lot 포장장
  G.ZONES = {
    plaza: [[26, 26.8], [18.6, 20], [33.6, 20], [20.4, 14.2], [31.6, 14.2], [32, 26]], street: [[10, 26.8], [18, 32.2], [34, 32.2], [42.6, 27.2], [22, 7.8]], top: [[16, 5], [26, 5], [36, 5]], deck: [[14, 35], [38, 35]], cafe: [[8.6, 21.6], [3.2, 18], [12.6, 13]], lot: [[43.4, 19.6], [48, 18], [35.6, 16.6]], alley: [[48.6, 33]],
  };
  G.LIGHTS = s => { const L = [], add = lights(L); for (const [x, z] of G.LAMPS) add(x, 6.4, z, 11, [1, 0.72, 0.42], 1.05); for (const [x, z] of [[26, 14.6], [26, 25.4], [20.6, 20], [31.4, 20]]) add(x, 1.9, z, 10, [1, 0.42, 0.1], 1.7); add(4, 2.4, 4.6, 5, [0.6, 0.6, 1], 1.2); for (const x of [16, 36]) { add(x, 6, 3.6, 9, [1, 0.5, 0.25], 0.8); add(x, 6, 36.4, 9, [1, 0.5, 0.25], 0.8); } return L; };
  G.keepMap('plant');
  }
  G.useKeys('town');
})();
