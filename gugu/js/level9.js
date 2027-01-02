// 구구 소굴(G.MAPS.den, 보너스 단계). 담배 연기로 꽉 찬 좁은 반지하 사무실: 안쪽이 24 x 16m뿐인 방 하나, 네 벽 가운데의 문 넷.
// 문 뒤에는 짧은 복도가 있고 비둘기 떼가 거기서 쏟아져 나온다(swarm.js가 G.SWARM을 읽어 굴린다). 문은 door: 번호가 붙은 안 보이는 상자가 막고, 열리면 사라진다. 짓는 법은 level.js와 같다
(() => {
  'use strict';
  const G = window.GUGU, W = 32, D = 24, X0 = 4, X1 = 28, Z0 = 4, Z1 = 20, CX = 16, CZ = 12, C = 3.5, H = 1.3, TALL = 2.45, B = [], g = { ghost: true };
  const box = (x0, y0, z0, x1, y1, z1, tex, o = {}) => { B.push({ min: [x0, y0, z0], max: [x1, y1, z1], tex, ...o }); };
  const sgn = (x0, y0, z0, x1, y1, z1, key, side) => box(x0, y0, z0, x1, y1, z1, 'dark', { [side]: 'sign_' + key, glow: side, ghost: true }), lit = (x0, y0, z0, x1, y1, z1, t = 'white') => box(x0, y0, z0, x1, y1, z1, t, { glow: 'all', ghost: true });
  box(0, -1, 0, W, 0, D, 'deck'); box(0, C, 0, W, C + 0.5, D, 'ceil', { bottom: 'ceil' });
  // ---------- 벽과 네 문. 벽 아래는 나무 판, 위는 누렇게 전 벽 ----------
  const wall = (x0, z0, x1, z1) => { box(x0, 0, z0, x1, 1.05, z1, 'oak'); box(x0, 1.05, z0, x1, C, z1, 'concrete'); };
  wall(0, 0, CX - H, Z0); wall(CX + H, 0, W, Z0); wall(0, Z1, CX - H, D); wall(CX + H, Z1, W, D); wall(0, Z0, X0, CZ - H); wall(0, CZ + H, X0, Z1); wall(X1, Z0, W, CZ - H); wall(X1, CZ + H, W, Z1);
  box(CX - H, TALL, 0, CX + H, C, Z0, 'concrete'); box(CX - H, TALL, Z1, CX + H, C, D, 'concrete'); box(0, TALL, CZ - H, X0, C, CZ + H, 'concrete'); box(X1, TALL, CZ - H, W, C, CZ + H, 'concrete');
  box(CX - H, 0, 0, CX + H, TALL, 0.9, 'dark'); box(CX - H, 0, D - 0.9, CX + H, TALL, D, 'dark'); box(0, 0, CZ - H, 0.9, TALL, CZ + H, 'dark'); box(W - 0.9, 0, CZ - H, W, TALL, CZ + H, 'dark');
  // 문틀
  for (const s of [-1, 1]) { const a = CX + s * (H + 0.06), b = CZ + s * (H + 0.06); for (const [z, k] of [[Z0, 1], [Z1, -1]]) box(a - 0.09, 0, Math.min(z, z + k * 0.08), a + 0.09, TALL + 0.12, Math.max(z, z + k * 0.08), 'dark', g); for (const [x, k] of [[X0, 1], [X1, -1]]) box(Math.min(x, x + k * 0.08), 0, b - 0.09, Math.max(x, x + k * 0.08), TALL + 0.12, b + 0.09, 'dark', g); }
  box(CX - H - 0.15, TALL, Z0, CX + H + 0.15, TALL + 0.12, Z0 + 0.08, 'dark', g); box(CX - H - 0.15, TALL, Z1 - 0.08, CX + H + 0.15, TALL + 0.12, Z1, 'dark', g); box(X0, TALL, CZ - H - 0.15, X0 + 0.08, TALL + 0.12, CZ + H + 0.15, 'dark', g); box(X1 - 0.08, TALL, CZ - H - 0.15, X1, TALL + 0.12, CZ + H + 0.15, 'dark', g);
  // 닫힌 문의 몸(안 보인다)
  const body = (k, x0, z0, x1, z1) => box(x0, 0, z0, x1, TALL, z1, 'dark', { hidden: true, door: k });
  body(1, CX - H, Z0 - 0.16, CX + H, Z0 - 0.02); body(2, X0 - 0.16, CZ - H, X0 - 0.02, CZ + H); body(3, X1 + 0.02, CZ - H, X1 + 0.16, CZ + H); body(4, CX - H, Z1 + 0.02, CX + H, Z1 + 0.16);

  // ---------- 책상 섬 넷: 가운데 십자 길만 남긴다 ----------
  // 서랍 책상 둘이 마주 보고, 위에는 배불뚝이 모니터와 서류 더미, 넘치는 재떨이
  const desk = (x, z) => {
    const w = 4; box(x, 0, z - 0.9, x + w, 0.76, z + 0.9, 'oak', { nodraw: true }); box(x - 0.04, 0.7, z - 0.94, x + w + 0.04, 0.76, z + 0.94, 'oak', g); box(x, 0.02, z - 0.05, x + w, 0.7, z + 0.05, 'tarp', g); for (const q of [0, w / 2 - 0.25, w - 0.5]) box(x + q, 0, z - 0.86, x + q + 0.5, 0.7, z + 0.86, 'metal', g);
    for (const [i, s] of [[0, -1], [1, -1], [0, 1], [1, 1]]) {
      const a = x + 0.75 + i * 2, m = (p, q) => [Math.min(z + s * p, z + s * q), Math.max(z + s * p, z + s * q)], side = s > 0 ? 'front' : 'back'; let [p, q] = m(0.08, 0.5); if ((i * 2 + s + x + z | 0) % 3) { box(a, 0.8, p, a + 0.52, 1.2, q, 'white', { ghost: true, [side]: 'mon', glow: side }); box(a + 0.14, 0.76, p + 0.08, a + 0.38, 0.8, q - 0.08, 'dark', g); } else for (let k = 0; k < 4; k++) box(a + (k & 1) * 0.04, 0.76 + k * 0.1, p + 0.04, a + 0.44 + (k & 1) * 0.04, 0.86 + k * 0.1, q - 0.02, k & 1 ? 'white' : 'carton', g);
      [p, q] = m(0.56, 0.74); box(a + 0.02, 0.76, p, a + 0.5, 0.79, q, 'dark', g); [p, q] = m(0.5, 0.68); box(a + 0.68, 0.76, p, a + 0.86, 0.82, q, 'glass', g); box(a + 0.73, 0.8, p + 0.05, a + 0.81, 0.87, q - 0.05, 'white', g);
      const [c, d] = m(1.12, 1.6), [r, t] = m(1.54, 1.62); box(a, 0.42, c, a + 0.54, 0.5, d, 'dark', g); box(a, 0.5, r, a + 0.54, 1.02, t, 'dark', g); box(a + 0.23, 0, (c + d) / 2 - 0.04, a + 0.31, 0.42, (c + d) / 2 + 0.04, 'metal', g);
    }
  };
  for (const x of [7.4, 20.6]) for (const z of [7.7, 16.3]) desk(x, z);

  // ---------- 벽에 붙은 것들: 가운데 길과 문 앞은 비운다 ----------
  const cab = (x, z, o) => { box(x, 0, z, x + 0.9, 1.9, z + 0.5, 'metal'); for (const y of [0.1, 0.7, 1.3]) { const a = o > 0 ? z + 0.5 : z - 0.02; box(x + 0.06, y, a, x + 0.84, y + 0.52, a + 0.02, 'steel', g); box(x + 0.36, y + 0.34, a - 0.01, x + 0.54, y + 0.4, a + 0.03, 'dark', g); } };
  for (const x of [11.4, 12.4, 19.8]) cab(x, Z0, 1); for (const x of [9.2, 10.2, 21]) cab(x, Z1 - 0.5, -1);
  box(4, 0, 19, 8.4, 0.42, 20, 'red'); box(4, 0.42, 19.72, 8.4, 0.95, 20, 'red'); box(23.4, 0, 19, 27.8, 0.42, 20, 'red'); box(23.4, 0.42, 19.72, 27.8, 0.95, 20, 'red');
  box(4, 0, 4, 5, 1.95, 4.9, 'metal', { right: 'vend', front: 'vend', glow: 'front' }); box(27, 0, 4, 28, 0.9, 5, 'carton'); box(27.1, 0.9, 4, 27.9, 1.6, 4.8, 'carton'); box(26, 0, 4, 26.9, 0.7, 4.8, 'carton');
  box(X1 - 0.5, 0, 16.6, X1, 2, 19, 'oak'); for (const y of [0.3, 0.9, 1.5]) for (let i = 0; i < 6; i++) box(X1 - 0.54, y, 16.75 + i * 0.37, X1 - 0.5, y + 0.36, 17.02 + i * 0.37, ['red', 'tarp', 'taxi', 'white', 'leaf'][(i * 3 + y * 10 | 0) % 5], g);
  box(X0, 0, 16.4, X0 + 0.5, 1.2, 17.2, 'white'); box(X0 + 0.06, 1.2, 16.55, X0 + 0.44, 1.65, 17.05, 'glass', g);   // 정수기
  // 간판, 금연 딱지, 게시판, 시계
  sgn(13.1, 2.62, Z0, 18.9, 3.42, Z0 + 0.12, 'den', 'front'); for (const [x, z] of [[7.2, Z0], [22.8, Z0]]) sgn(x, 1.55, z, x + 1.9, 2.1, z + 0.04, 'nosmoke', 'front'); sgn(X0, 1.6, 6.6, X0 + 0.04, 2.15, 8.5, 'nosmoke', 'right'); sgn(X1 - 0.04, 1.6, 6.6, X1, 2.15, 8.5, 'nosmoke', 'left'); sgn(18.4, 1.5, Z1 - 0.04, 20.4, 2.05, Z1, 'nosmoke', 'back');
  box(X0, 1.2, 14.2, X0 + 0.05, 2.3, 16, 'carton', g); for (const [z, y] of [[14.4, 1.7], [15, 1.35], [15.4, 1.85]]) box(X0 + 0.05, y, z, X0 + 0.06, y + 0.34, z + 0.36, 'white', g);
  // 바닥에 흩어진 서류
  for (const [x, z] of [[13.2, 9.6], [18.4, 14.4], [15, 6.2], [12.6, 15.2], [19.2, 8.4], [16.8, 17.6], [6, 12.4], [25.4, 11.4]]) box(x, 0, z, x + 0.3, 0.012, z + 0.42, 'white', g);
  // 높은 창: 연기가 걷히면 햇빛이 든다
  const WIN = [5.6, 9, 20.9, 24.2]; for (const x of WIN) { box(x, 2.5, Z0, x + 2.1, 3.25, Z0 + 0.05, 'white', { glow: 'front', ghost: true }); for (const y of [2.47, 3.25]) box(x - 0.06, y, Z0, x + 2.16, y + 0.06, Z0 + 0.1, 'dark', g); for (const q of [0.66, 1.38]) box(x + q, 2.5, Z0, x + q + 0.05, 3.25, Z0 + 0.09, 'dark', g); }
  // 천장등: 두 줄, 하나는 나갔다
  const LAMP = [[8.4, 9.6], [16, 8], [23.6, 9.6], [8.4, 15], [16, 16], [23.6, 15]]; LAMP.forEach(([x, z], i) => { box(x - 1.2, C - 0.1, z - 0.2, x + 1.2, C - 0.03, z + 0.2, 'metal', g); (i === 3 ? box : lit)(x - 1.1, C - 0.14, z - 0.12, x + 1.1, C - 0.1, z + 0.12, i === 3 ? 'dark' : 'white', g); });

  G.TABLES = []; G.PROPS = []; G.TREES = []; G.LAMPS = []; G.CARS = []; G.LEGAL = []; G.BRUSHES = B; G.SIZE = [W, D]; G.CAM = [CX, CZ, 6.4, 4.4, 2.3, CZ]; G.FLOW = true; G.START = { x: CX, y: 0, z: 17.4, yaw: 0 };
  G.RAYS = WIN.map(x => [x + 1.05, 2.9, Z0 + 0.1]); G.FANS = [[11.9, 2.72, Z0 + 0.06, 0], [X1 - 0.06, 2.6, 15.2, -Math.PI / 2], [X0 + 0.06, 2.6, 9.2, Math.PI / 2], [20.4, 2.72, Z1 - 0.06, Math.PI]];
  G.HYDRANTS = [[4.9, 0, 9.4], [27.1, 0, 9.6], [4.9, 0, 15], [27.1, 0, 14.6], [13.9, 0, 5], [18.6, 0, 5], [12.6, 0, 19], [19.4, 0, 19]];
  G.SPOTS = { ext: null, candy: [] };   // 소화기와 물폭탄은 꺼진 비둘기 자리에 떨어진다(swarm.js)
  const clear = (x, z) => !B.some(b => !b.ghost && !b.door && b.max[1] > 0.1 && b.min[1] < 1.8 && x + 0.6 > b.min[0] && x - 0.6 < b.max[0] && z + 0.6 > b.min[2] && z - 0.6 < b.max[2]), den = []; for (let x = 5; x <= 27; x += 2.2) for (let z = 5; z <= 19; z += 1.75) if (clear(x, z)) den.push([x, z]);
  G.ZONES = { den };
  // 문마다: 번호, 문 앞 자리, 안쪽을 보는 쪽(dx, dz), 복도 안에서 나오는 자리들
  const door = (k, x, z, dx, dz) => ({ k, x, z, dx, dz, w: H, h: TALL, from: [0.9, 1.9].flatMap(q => [-0.7, 0, 0.7].map(s => [x - dx * (q + 0.3) + dz * s, z - dz * (q + 0.3) + dx * s])) });
  G.SWARM = { in: [X0, Z0, X1, Z1], doors: [door(1, CX, Z0, 0, 1), door(2, X0, CZ, 1, 0), door(3, X1, CZ, -1, 0), door(4, CX, Z1, 0, -1)] };
  G.LIGHTS = s => { const L = [], add = (x, y, z, r, c, k) => L.push({ x, y, z, r, c: c.map(v => v * k) }); LAMP.forEach(([x, z], i) => i === 3 || add(x, C - 0.5, z, 9, [1, 0.9, 0.68], 0.9)); add(CX, 2.9, 5, 7, [1, 0.5, 0.2], 0.9); add(4.6, 1.6, 5.6, 5, [0.9, 0.5, 0.4], 0.6); for (const [x, y, z] of G.RAYS) add(x, y - 0.3, z + 0.7, 8, [0.85, 0.95, 1], 0.55); for (const q of G.SWARM.doors) add(q.x - q.dx * 1.6, 1.9, q.z - q.dz * 1.6, 5, [1, 0.45, 0.18], 1); return L; };
  G.keepMap('den');
})();
