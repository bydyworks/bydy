// 상자로 된 세계: 충돌, 광선, 빛 굽기(라이트맵), 그리기용 메시
(() => {
  'use strict';
  const G = window.GUGU;
  // 지금 쓰는 지도. compile이 만든 묶음을 use가 바꿔 끼운다
  let solid, N, A, ON, OA, CG, faces, AH, lmData, lmTex, grid, sunG; const LUX = 0.5, AW = 1024; let GW = 52, GH = 40;
  // 면 6개: 축, 방향, 이름
  const FACES = [[0, 1, 'right'], [0, -1, 'left'], [1, 1, 'top'], [2, 1, 'front'], [2, -1, 'back'], [1, -1, 'bottom']];
  function compile(B, SX, SZ) {
  const solid = B.filter(b => !b.ghost), N = solid.length;
  const A = new Float32Array(N * 6);
  solid.forEach((b, i) => { A.set(b.min, i * 6); A.set(b.max, i * 6 + 3); });
  const occ = solid.filter(b => !b.glass && !b.hidden), ON = occ.length, OA = new Float32Array(ON * 6);
  occ.forEach((b, i) => { OA.set(b.min, i * 6); OA.set(b.max, i * 6 + 3); });
  const faces = [];
  let ax = 0, ay = 0, rowH = 0;
  for (const b of B) {
    if (b.hidden || b.nodraw) continue;
    for (const [axis, dir, name] of FACES) {
      const at = dir > 0 ? b.max[axis] : b.min[axis];
      if (name === 'bottom' && at <= 0.61) continue;
      if (axis === 0 && ((dir > 0 && at >= SX) || (dir < 0 && at <= 0)) || axis === 2 && ((dir > 0 && at >= SZ) || (dir < 0 && at <= 0))) continue;
      const ua = axis === 0 ? 2 : 0, va = axis === 1 ? 2 : 1;
      const w = b.max[ua] - b.min[ua], h = b.max[va] - b.min[va];
      const lw = Math.min(110, Math.max(2, Math.round(w / LUX) + 1)), lh = Math.min(110, Math.max(2, Math.round(h / LUX) + 1));
      if (ax + lw + 1 > AW) { ax = 0; ay += rowH + 1; rowH = 0; }
      const f = { b, axis, dir, at, ua, va, w, h, lw, lh, lx: ax, ly: ay, tex: b[name] || (name === 'front' && b.sideTex) || b.tex, glow: b.glow === 'all' || b.glow === name };
      ax += lw + 1; rowH = Math.max(rowH, lh); faces.push(f);
    }
  }
  const AH = THREE.MathUtils.ceilPowerOfTwo(ay + rowH + 1);
  const lmData = new Uint8Array(AW * AH * 4), lmTex = new THREE.DataTexture(lmData, AW, AH);
  lmTex.magFilter = lmTex.minFilter = THREE.LinearFilter; lmTex.colorSpace = THREE.NoColorSpace;

  return { solid, N, A, ON, OA, CG: cells(OA, ON), faces, AH, lmData, lmTex, GW: Math.max(52, SX), GH: Math.max(40, SZ), grid: new Float32Array(Math.max(52, SX) * Math.max(40, SZ) * 3), sunG: new Float32Array(Math.max(52, SX) * Math.max(40, SZ)) };
  }

  // 지나가는 급행이 시선과 물줄기를 막는 구간 [x0, x1]. 몸이 닿는 것은 game.js stepTrain이 따로 처리한다
  let gi = -1, g0 = 0, g1 = 0; function gate(x0, x1) { g0 = x0; g1 = x1; } const gateY = (a, b) => { A[gi * 6 + 1] = a; A[gi * 6 + 4] = b; };
  // 여닫는 문(door: 번호가 붙은 안 보이는 상자). 닫히면 몸도 물줄기도 막고, 열리면 땅 밑으로 치워 둔다. 길찾기는 늘 열린 것으로 친다
  let doors = []; function door(k, shut) { for (const i of doors) if (solid[i].door === k) { A[i * 6 + 1] = shut ? solid[i].min[1] : -99; A[i * 6 + 4] = shut ? solid[i].max[1] : -98; } }

  // 발밑이 (x,y,z)인 기둥(반지름 r, 키 h)이 겹치는 상자
  function overlap(x, y, z, r, h) {
    for (let i = 0, k = 0; i < N; i++, k += 6)
      if (x + r > A[k] && x - r < A[k + 3] && z + r > A[k + 2] && z - r < A[k + 5] && y + h > A[k + 1] && y < A[k + 4] - 0.001) return i;
    return -1;
  }
  const STEP = 0.46;
  // 벽에서는 미끄러지고 낮은 턱은 올라간다. e: {x,y,z,vx,vy,vz,ground,r,h}
  function move(e, dt) {
    let hitWall = false;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vz), Math.abs(e.vy)) * dt / 0.25)), d = dt / n;
    for (let s = 0; s < n; s++) {
      for (const ax of ['x', 'z']) {
        const v = ax === 'x' ? e.vx : e.vz; if (!v) continue;
        const old = e[ax]; e[ax] += v * d;
        const i = overlap(e.x, e.y, e.z, e.r, e.h);
        if (i < 0) continue;
        const top = A[i * 6 + 4], up = top - e.y;
        if (up <= STEP && e.vy <= 0.5 && overlap(e.x, top, e.z, e.r, e.h) < 0) { e.y = top; continue; }
        e[ax] = old; if (ax === 'x') e.vx = 0; else e.vz = 0; hitWall = true;
      }
      e.y += e.vy * d; e.ground = false;
      const i = overlap(e.x, e.y, e.z, e.r, e.h);
      if (i >= 0) {
        if (e.vy <= 0) { e.y = A[i * 6 + 4]; e.ground = true; } else e.y = A[i * 6 + 1] - e.h - 0.001;
        e.vy = 0;
      }
    }
    return hitWall;
  }
  const hit = { t: 0, nx: 0, ny: 0, nz: 0, i: -1 };
  function ray(ox, oy, oz, dx, dy, dz, max) {
    hit.t = max; hit.i = -1; const shut = gi >= 0 && g1 > g0; if (shut) { A[gi * 6] = g0; A[gi * 6 + 3] = g1; gateY(solid[gi].min[1], solid[gi].max[1]); }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (let i = 0, k = 0; i < N; i++, k += 6) {
      const x0 = (A[k] - ox) * ix, x1 = (A[k + 3] - ox) * ix, y0 = (A[k + 1] - oy) * iy, y1 = (A[k + 4] - oy) * iy, z0 = (A[k + 2] - oz) * iz, z1 = (A[k + 5] - oz) * iz;
      const ax = Math.min(x0, x1), ay = Math.min(y0, y1), az = Math.min(z0, z1);
      const near = Math.max(ax, ay, az), far = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
      if (near > far || near < 0 || near >= hit.t) continue;
      hit.t = near; hit.i = i; hit.nx = hit.ny = hit.nz = 0;
      if (near === ax) hit.nx = -Math.sign(dx); else if (near === ay) hit.ny = -Math.sign(dy); else hit.nz = -Math.sign(dz);
    }
    if (shut) gateY(-99, -98);
    return hit;
  }
  const sees = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return !blockedRay(ax, ay, az, dx / d, dy / d, dz / d, d); };
  // 빛을 구울 때 몇십만 번 부르므로, 2m 칸마다 걸리는 상자만 적어 두고 광선이 지나는 칸만 본다. 넓은 상자(wide)는 칸에 안 적고 늘 본다
  const CS = 2, slab = (k, ox, oy, oz, ix, iy, iz, max) => {
    let a = (OA[k] - ox) * ix, b = (OA[k + 3] - ox) * ix, t; if (a > b) { t = a; a = b; b = t; }
    let c = (OA[k + 1] - oy) * iy, d = (OA[k + 4] - oy) * iy; if (c > d) { t = c; c = d; d = t; }
    if (c > a) a = c; if (d < b) b = d; if (a > b) return false;
    c = (OA[k + 2] - oz) * iz; d = (OA[k + 5] - oz) * iz; if (c > d) { t = c; c = d; d = t; }
    if (c > a) a = c; if (d < b) b = d;
    return a <= b && b > 0.001 && a < max;
  };
  function cells(OA, ON) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, top = -1e9; for (let k = 0; k < ON * 6; k += 6) { x0 = Math.min(x0, OA[k]); x1 = Math.max(x1, OA[k + 3]); z0 = Math.min(z0, OA[k + 2]); z1 = Math.max(z1, OA[k + 5]); }
    x0 -= 0.01; z0 -= 0.01; const nx = Math.max(1, Math.floor((x1 - x0) / CS) + 1), nz = Math.max(1, Math.floor((z1 - z0) / CS) + 1), at = Array.from({ length: nx * nz }, () => []), wide = [];
    for (let k = 0; k < ON * 6; k += 6) { const a = Math.floor((OA[k] - x0) / CS), b = Math.floor((OA[k + 3] - x0) / CS), c = Math.floor((OA[k + 2] - z0) / CS), d = Math.floor((OA[k + 5] - z0) / CS); if ((b - a + 1) * (d - c + 1) > nx * nz / 5) { wide.push(k); continue; } top = Math.max(top, OA[k + 4]); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) at[j * nx + i].push(k); }
    return { x0, z0, x1: x0 + nx * CS, z1: z0 + nz * CS, nx, nz, at, wide, top, seen: new Uint32Array(ON), n: 0 };
  }
  function blockedRay(ox, oy, oz, dx, dy, dz, max) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), q = CG, { at, wide, seen, nx, nz } = q;
    for (let i = 0; i < wide.length; i++) if (slab(wide[i], ox, oy, oz, ix, iy, iz, max)) return true;
    // 칸이 있는 네모 안을 지나는 구간만. 가장 높은 상자 위로 올라가면 더 볼 것이 없다
    let s = 0, e = Math.max(0, max); { let a = (q.x0 - ox) * ix, b = (q.x1 - ox) * ix; if (a > b) { const t = a; a = b; b = t; } if (a > s) s = a; if (b < e) e = b; a = (q.z0 - oz) * iz; b = (q.z1 - oz) * iz; if (a > b) { const t = a; a = b; b = t; } if (a > s) s = a; if (b < e) e = b; if (dy > 1e-6) { b = (q.top + 0.01 - oy) * iy; if (b < e) e = b; } } if (s > e) return false;
    const m = q.n = q.n > 4e9 ? (seen.fill(0), 1) : q.n + 1, clampI = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : v;
    let i = clampI(Math.floor((ox + dx * s - q.x0) / CS), nx), j = clampI(Math.floor((oz + dz * s - q.z0) / CS), nz); const si = ix > 0 ? 1 : -1, sj = iz > 0 ? 1 : -1, di = Math.abs(CS * ix), dj = Math.abs(CS * iz);
    let ti = (q.x0 + (i + (ix > 0 ? 1 : 0)) * CS - ox) * ix, tj = (q.z0 + (j + (iz > 0 ? 1 : 0)) * CS - oz) * iz;
    for (;;) {
      const L = at[j * nx + i]; for (let n = 0; n < L.length; n++) { const k = L[n], b = k / 6; if (seen[b] === m) continue; seen[b] = m; if (slab(k, ox, oy, oz, ix, iy, iz, max)) return true; }
      if (ti < tj) { if (ti > e) return false; i += si; if (i < 0 || i >= nx) return false; ti += di; } else { if (tj > e) return false; j += sj; if (j < 0 || j >= nz) return false; tj += dj; }
    }
  }
  // ---------- 길찾기 ----------
  // 반 미터 칸마다 바닥 높이를 재 두고, 목표에서 거꾸로 번져 나간 거리로 어느 지도에서나 길을 찾는다
  const FN = 0.5; let FW = 104, FH = 80, flow = null;
  const cell = (x, z) => Math.min(FH - 1, Math.max(0, z / FN | 0)) * FW + Math.min(FW - 1, Math.max(0, x / FN | 0));
  function flowInit() {
    const H = new Float32Array(FW * FH).fill(-9), w = Math.min(FW, G.SIZE[0] / FN), h = Math.min(FH, G.SIZE[1] / FN), R = G.BOOTH && G.BOOTH.r;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i + 0.5) * FN, z = (j + 0.5) * FN, y = floorAt(x, z); if (overlap(x, y + 0.47, z, 0.36, 1.2) < 0 && !(R && x > R[0] - 0.4 && x < R[2] + 0.4 && z > R[1] - 0.4 && z < R[3] + 0.4)) H[j * FW + i] = y; }
    // 낭떠러지 곁은 길로 치지 않는다: 다리와 옥상의 안쪽으로만 다닌다
    if (G.VOID) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 8; k++) if (floorAt((i + 0.5) * FN + Math.cos(k * 0.785) * 0.6, (j + 0.5) * FN + Math.sin(k * 0.785) * 0.6) < -5) { H[j * FW + i] = -9; break; }
    flow = { H, D: new Int16Array(FW * FH), Q: new Int32Array(FW * FH), c: -1 };
  }
  const steps = (a, b) => flow.H[a] > -5 && flow.H[b] > -5 && flow.H[b] - flow.H[a] < STEP && flow.H[a] - flow.H[b] < 2.7;
  function near(c) { if (flow.H[c] > -5) return c; let b = -1, bd = 99; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const n = c + j * FW + i, d = i * i + j * j; if (n >= 0 && n < FW * FH && flow.H[n] > -5 && d < bd) { bd = d; b = n; } } return b; }
  // F: 나에게 오는 길 말고 따로 찾는 길(W.field로 만든다). 목표마다 하나씩 둔다
  const field = () => ({ D: new Int16Array(FW * FH), Q: new Int32Array(FW * FH), c: -1 });
  function flowTo(x, z, F) {
    if (!flow) flowInit(); F = F || flow; const r = G.BOOTH && G.BOOTH.r; if (r && x > r[0] - 0.4 && x < r[2] + 0.4 && z > r[1] - 0.4 && z < r[3] + 0.4) { const o = G.BOOTH.open; if (o === 'e' || o === 'w') { z = Math.min(r[3] - 1, Math.max(r[1] + 1, z)); x = o === 'e' ? r[2] + 0.8 : r[0] - 0.8; } else { x = Math.min(r[2] - 1, Math.max(r[0] + 1, x)); z = o === 's' ? r[3] + 0.8 : r[1] - 0.8; } }   // 부스 안에 있으면 열린 쪽 앞으로 모인다
    const c = near(cell(x, z)); if (c < 0 || c === F.c) return; F.c = c; const { D, Q } = F; D.fill(-1); D[c] = 0; Q[0] = c;
    let n = 1, a = 0; const spread = () => { for (; a < n; a++) { const q = Q[a], i = q % FW; for (const [m, ok] of [[q + 1, i < FW - 1], [q - 1, i > 0], [q + FW, q < FW * (FH - 1)], [q - FW, q >= FW]]) if (ok && D[m] < 0 && steps(m, q)) { D[m] = D[q] + 1; Q[n++] = m; } } }; spread();
    if (n < 24) { for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const m = c + j * FW + i; if (m >= 0 && m < FW * FH && Math.abs(m % FW - c % FW) < 5 && flow.H[m] > -5 && D[m] < 0) { D[m] = 1 + Math.abs(i) + Math.abs(j); Q[n++] = m; } } spread(); }   // 항아리처럼 외딴 곳에 올라서면 그 둘레로 모인다
  }
  // 두 점 사이를 똑바로 걸어갈 수 있나
  function walkable(ax, az, bx, bz) { if (!flow) flowInit(); const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.3); let c = cell(ax, az); for (let i = 1; i <= n; i++) { const m = cell(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (m !== c) { if (!steps(c, m)) return false; c = m; } } return true; }
  // 목표 쪽으로 몇 칸 앞을 돌려준다. 길이 없으면 null
  function flowNext(x, z, look = 7, F = flow) {
    if (!flow) return null; const { D } = F; let c = near(cell(x, z)), b = null; if (c < 0 || D[c] < 0) return null;
    for (let k = 0; k < look && D[c] > 0; k++) { let m = c; for (const n of [c + 1, c - 1, c + FW, c - FW]) if (n >= 0 && n < FW * FH && D[n] >= 0 && D[n] < D[m] && steps(c, n)) m = n; if (m === c) break; c = m; const p = [(c % FW + 0.5) * FN, ((c / FW | 0) + 0.5) * FN]; if (k > 0 && !walkable(x, z, p[0], p[1])) break; b = p; }
    return b;
  }
  function floorAt(x, z, y = 2.9) { let t = G.VOID ? -9 : 0; for (let i = 0, k = 0; i < N; i++, k += 6) if (x >= A[k] && x <= A[k + 3] && z >= A[k + 2] && z <= A[k + 5] && A[k + 4] <= y && A[k + 4] > t) t = A[k + 4]; return t; }

  // ---------- 빛 ----------
  function light(st, lights, x, y, z, nx, ny, nz, out) {
    let ao = 1;
    if (ny !== undefined) {                             // 구석이 어두워지도록 짧은 광선 4개
      const tx = ny ? 1 : nz, tz = ny ? 0 : -nx; let c = 0;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.6, s = Math.cos(a), t = Math.sin(a);
        let dx = nx * 0.8 + tx * s, dy = ny * 0.8 + (ny ? 0 : t), dz = nz * 0.8 + tz * s + (ny ? t : 0); const l = Math.hypot(dx, dy, dz);
        if (blockedRay(x, y, z, dx / l, dy / l, dz / l, 1.5)) c++;
      }
      ao = 1 - c * 0.17;
    }
    let k0 = 0, r = st.amb[0] * ao, g = st.amb[1] * ao, b = st.amb[2] * ao;
    const [sx, sy, sz] = st.d, nl = ny === undefined ? 0.75 : nx * sx + ny * sy + nz * sz;
    if (nl > 0 && !blockedRay(x, y, z, sx, sy, sz, 90)) { k0 = nl; r += st.sun[0] * nl; g += st.sun[1] * nl; b += st.sun[2] * nl; }
    for (const L of lights) {
      const dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > L.r * L.r) continue;
      const d = Math.sqrt(d2) || 0.01, q = ny === undefined ? 0.7 : (nx * dx + ny * dy + nz * dz) / d;
      if (q <= 0 || blockedRay(x, y, z, dx / d, dy / d, dz / d, d - 0.3)) continue;
      const k = (1 - d / L.r) ** 1.6 * (0.35 + 0.65 * q); r += L.c[0] * k; g += L.c[1] * k; b += L.c[2] * k;
    }
    out[0] = r; out[1] = g; out[2] = b; out[3] = k0;
  }

  // 움직이는 사람·무기용 밝기 (1m 격자)
  G.lightAt = (x, z, out) => { let i = Math.min(GH - 1, Math.max(0, z | 0)) * GW + Math.min(GW - 1, Math.max(0, x | 0)); G.sunK = sunG[i]; i *= 3; out[0] = grid[i]; out[1] = grid[i + 1]; out[2] = grid[i + 2]; return out; };

  // 조각내어 굽는다 (진행률을 보여 주려고)
  async function bake(stage, progress) {
    const l = Math.hypot(...stage.dir), st = { ...stage, d: stage.dir.map(v => v / l) }, lights = G.LIGHTS(stage), c = [0, 0, 0, 0], p = [0, 0, 0], n = [0, 0, 0];
    let t0 = performance.now();
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi]; n[0] = n[1] = n[2] = 0; n[f.axis] = f.dir;
      for (let j = 0; j < f.lh; j++) for (let i = 0; i < f.lw; i++) {
        if (f.glow) { c[0] = c[1] = c[2] = 1.05 + 0.35 * stage.neon; c[3] = 0; }
        else {
          p[f.axis] = f.at + f.dir * 0.03;
          p[f.ua] = f.b.min[f.ua] + Math.min(f.w - 0.04, Math.max(0.04, f.w * i / (f.lw - 1)));
          p[f.va] = f.b.min[f.va] + Math.min(f.h - 0.04, Math.max(0.04, f.h * j / (f.lh - 1)));
          light(st, lights, p[0], p[1], p[2], n[0], n[1], n[2], c);
        }
        const k = ((f.ly + j) * AW + f.lx + i) * 4;
        for (let q = 0; q < 3; q++) lmData[k + q] = Math.min(255, c[q] * 127); lmData[k + 3] = c[3] * 255;   // 마지막 칸은 햇빛이 닿는 정도. gfx.js가 햇빛만 떼어 내 고운 그림자로 바꾼다
      }
      if (performance.now() - t0 > (G.playing ? 9 : 40)) { progress(fi / faces.length * 0.9); await new Promise(r => setTimeout(r)); t0 = performance.now(); }
    }
    for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) { const fy = Math.max(0, floorAt(x + 0.5, z + 0.5)); light(st, lights, x + 0.5, fy + 1.1, z + 0.5, undefined, undefined, undefined, c); grid[(z * GW + x) * 3] = c[0]; grid[(z * GW + x) * 3 + 1] = c[1]; grid[(z * GW + x) * 3 + 2] = c[2]; sunG[z * GW + x] = c[3] > 0 ? 1 : 0; }
    lmTex.needsUpdate = true; progress(1);
  }

  // ---------- 그리기 ----------
  // 모든 재질이 함께 쓰는 값: 안개와 순간 불빛 2개
  const shared = G.shared = { fogC: { value: new THREE.Color() }, fogD: { value: 0.01 }, fogM: { value: 0.9 }, gain: { value: 1 }, dl: { value: [new THREE.Vector4(0, -99, 0, 1), new THREE.Vector4(0, -99, 0, 1)] }, dc: { value: [new THREE.Vector3(), new THREE.Vector3()] }, time: { value: 0 } };
  G.GLSL_FOG = `uniform vec3 fogC; uniform float fogD,fogM; uniform vec4 dl[2]; uniform vec3 dc[2]; varying vec3 vW; varying float vD;
    vec3 dyn(){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ float k=max(0.,1.-distance(vW,dl[i].xyz)/dl[i].w); s+=dc[i]*k*k; } return s; }
    vec3 fogged(vec3 c){ float f=1.-exp(-vD*fogD); return mix(c,fogC,clamp(f,0.,fogM)); }`;
  // 기본 재질에도 같은 안개를 입힌다
  G.fogMat = m => { m.onBeforeCompile = s => { for (const k of ['fogC', 'fogD', 'fogM']) s.uniforms[k] = shared[k];
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vD; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\n vD=-mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 fogC; uniform float fogD,fogM; varying float vD; void main() {').replace('#include <dithering_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,clamp(1.-exp(-vD*fogD),0.,fogM));'); }; return m; };
  // 맵 셰이더를 못 받아들이는 그래픽칩이면 기본 재질로 바꿔서라도 그린다
  let worldMeshes = [];
  function fallback() {
    for (const k in G.MAPS) G.MAPS[k].c.lmTex.channel = 1;
    for (const o of worldMeshes) { const lmTex = o.userData.lm; const m = o.material; if (!m.isShaderMaterial) continue; o.material = new THREE.MeshBasicMaterial({ map: m.uniforms.map.value, lightMap: lmTex, lightMapIntensity: 2 * Math.PI, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side }); m.dispose(); }
  }
  function build(scene) {
    const groups = {};
    for (const f of faces) (groups[f.tex + (f.b.glass ? '|g' : f.b.car ? '|c' : '')] ||= []).push(f);
    for (const key in groups) {
      const pos = [], uv = [], uv2 = [], idx = [], nor = [], glo = [], tex = key.split('|')[0], size = G.TEXSIZE[tex];
      for (const f of groups[key]) {
        const v0 = pos.length / 3, b = f.b;
        for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const p = [0, 0, 0]; p[f.axis] = f.at; p[f.ua] = b.min[f.ua] + f.w * s; p[f.va] = b.min[f.va] + f.h * t; pos.push(...p); glo.push(f.glow ? 1 : 0); nor.push(f.axis === 0 ? f.dir : 0, f.axis === 1 ? f.dir : 0, f.axis === 2 ? f.dir : 0);
          const mir = (f.axis === 0 && f.dir > 0) || (f.axis === 2 && f.dir < 0);       // 글자가 뒤집히지 않게
          if (size) { const u = p[f.ua] / size; uv.push(mir ? -u : u, (f.axis === 1 ? -p[f.va] : p[f.va] - (tex === 'store' || tex === 'shutter' ? 0.6 : 0)) / size); }
          else uv.push(mir ? 1 - s : s, f.axis === 1 ? 1 - t : t);
          uv2.push((f.lx + 0.5 + s * (f.lw - 1)) / AW, (f.ly + 0.5 + t * (f.lh - 1)) / AH);
        }
        const flip = (f.axis === 0) === (f.dir > 0) ; const flip2 = f.axis === 1 ? f.dir > 0 : flip;
        idx.push(...(flip2 ? [v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2] : [v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3]));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); { const a = new THREE.Float32BufferAttribute(uv2, 2); g.setAttribute('aLight', a); g.setAttribute('uv1', a); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(glo, 1)); } g.setIndex(idx);
      const glass = key.endsWith('|g');
      const m = new THREE.ShaderMaterial({
        uniforms: { map: { value: G.TEX[tex] }, lightTex: { value: lmTex }, ...shared }, transparent: glass, depthWrite: !glass, side: glass ? THREE.DoubleSide : THREE.FrontSide,
        vertexShader: `attribute vec2 aLight; varying vec2 vU; varying vec2 vL; varying vec3 vW; varying float vD; void main(){ vU=uv; vL=aLight; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`,
        fragmentShader: `uniform sampler2D map; uniform sampler2D lightTex; uniform float gain; varying vec2 vU; varying vec2 vL; ${G.GLSL_FOG} void main(){ vec4 t=texture2D(map,vU); vec3 l=texture2D(lightTex,vL).rgb*2.*gain; gl_FragColor=vec4(fogged(t.rgb*(l+dyn())),${glass ? 't.a' : '1.'}); }`,
      });
      const mesh = new THREE.Mesh(g, m); mesh.userData.lm = lmTex; mesh.userData.tex = tex; mesh.userData.glass = glass; mesh.userData.car = key.endsWith('|c'); worldMeshes.push(mesh); mesh.renderOrder = glass ? 5 : 0; scene.add(mesh);
    }
  }
  // 지도 바꾸기: 충돌, 빛, 자리표가 한꺼번에 바뀐다
  function use(name) {
    const m = G.MAPS[name]; m.c ||= compile(m.BRUSHES, ...m.SIZE); ({ solid, N, A, ON, OA, CG, faces, AH, lmData, lmTex, grid, sunG, GW, GH } = m.c); FW = GW * 2; FH = GH * 2; G.useKeys(name); G.MAP = name; gi = solid.findIndex(b => b.gate); gate(0, 0); if (gi >= 0) gateY(-99, -98); doors = solid.map((b, i) => b.door ? i : -1).filter(i => i >= 0); for (const i of doors) door(solid[i].door, false); flow = null; if (doors.length) flowInit();
    for (const k in G.MAPS) if (G.MAPS[k].group) G.MAPS[k].group.visible = k === name; Object.assign(G.world, { solid, faces: faces.length, atlas: [AW, AH] });
  }
  G.world = { overlap, move, ray, sees, floorAt, bake, build, fallback, use, gate, door, flowTo, flowNext, field, walkable, open: (x, z) => { if (!flow) flowInit(); const c = near(cell(x, z)); return c < 0 ? [x, z] : [(c % FW + 0.5) * FN, ((c / FW | 0) + 0.5) * FN]; }, get flow() { if (!flow) flowInit(); return flow; } }; use('town');
})();
