// 날아오고 남는 것들: 연기 고리, 던진 꽁초, 바닥 구름과 연기 벽, 과열 광선, 침과 침 자국, 맑은 공기 방울
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, W = G.world, R = Math.random, V3 = THREE.Vector3, H = G.haz = { rings: [], butts: [], clouds: [], beams: [], globs: [], spits: [], bubbles: [] };
  // 뭉게뭉게한 연기 고리: 울퉁불퉁한 도넛 + 얼룩진 반투명 무늬
  const puffT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d'), n = Array.from({ length: 128 }, Math.random); for (let j = 0; j < 16; j++) for (let i = 0; i < 64; i++) { const v = n[(i >> 2) % 16 + (j >> 2) * 16] * 0.6 + n[(i >> 1) % 32 + (j >> 2) * 32 & 127] * 0.4, l = 150 + (j > 3 && j < 11 ? 70 : 20) + v * 35 | 0; x.fillStyle = `rgba(${l},${l},${l},${v > 0.62 ? 0.62 : v > 0.3 ? 0.86 : 1})`; x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ringG = new THREE.TorusGeometry(0.24, 0.085, 6, 16); { const q = ringG.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), a = Math.atan2(y, x), l = Math.hypot(x, y), k = 1 + 0.32 * Math.sin(a * 5) * Math.cos(a * 3), m = (0.24 + (l - 0.24) * k) / l; q.setXYZ(i, x * m, y * m, q.getZ(i) * k); } }
  const basic = (c, o) => new THREE.MeshBasicMaterial({ map: puffT, color: c, transparent: true, opacity: o, depthWrite: o > 0.7, side: THREE.DoubleSide });
  const ringM = basic(0xdcdcd2, 0.8), hotM = basic(0xffa05a, 0.9), backM = basic(0x7deaff, 0.95), circG = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const markM = basic(0xff7a1f, 0.95), buttG = new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), buttM = basic(0xf4f1e6, 1), emberG = new THREE.SphereGeometry(0.1, 6, 5), emberM = basic(0xff5a14, 1), bubG = new THREE.IcosahedronGeometry(0.17, 1), bubM = basic(0x8fe9ff, 0.75);
  const COL = { pink: [1, 0.76, 0.93], ash: [0.62, 0.6, 0.56], fire: [1, 0.5, 0.2] }, tmp = new V3(); const ground = {}; for (const k in COL) ground[k] = basic(new THREE.Color(...COL[k]), 0.3);
  // 침 자국: 연두색 만화 얼룩 세 가지
  const spitT = [0, 1, 2].map(() => {
    const c = document.createElement('canvas'), n = 40; c.width = c.height = n; const x = c.getContext('2d'), k = Array.from({ length: 7 }, () => R() * 0.32), o = R() * 6; const rad = a => { const q = ((a + o) / 6.2832 * 7 % 7 + 7) % 7, i = q | 0, f = q - i; return 0.62 + (k[i] * (1 - f) + k[(i + 1) % 7] * f) * (0.6 + 0.4 * Math.sin(a * 3)); };
    const dots = Array.from({ length: 5 }, () => [R() * 6.28, 0.82 + R() * 0.12, 0.05 + R() * 0.06]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, r = Math.hypot(u, v), e = rad(Math.atan2(v, u)) - r, d = dots.some(([a, q, s]) => Math.hypot(u - Math.cos(a) * q, v - Math.sin(a) * q) < s); if (e < 0 && !d) continue; const hi = Math.hypot(u + 0.2, v + 0.22) < 0.13 || Math.hypot(u - 0.18, v + 0.05) < 0.06; x.fillStyle = hi ? '#fbfff0' : e < 0.09 || d ? 'rgba(126,164,62,.95)' : e < 0.2 ? 'rgba(178,212,92,.92)' : 'rgba(206,232,134,.88)'; x.fillRect(i, j, 1, 1); }
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const spitM = spitT.map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), flatG = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), globG = new THREE.IcosahedronGeometry(0.1, 1), globM = basic(0xc4e874, 1), aimM = basic(0xa8e03a, 0.9);
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); H.scene.add(o); return o; };
  H.clear = keep => { for (const k of ['rings', 'butts', 'clouds', 'beams', 'globs', 'spits', 'bubbles']) { if (keep && (k === 'bubbles' || k === 'spits')) continue; for (const o of H[k]) { o.gone = true; o.m.removeFromParent(); o.mk && o.mk.removeFromParent(); } H[k] = []; } };
  // 고리: 각도 a로 n개 중 하나
  H.ring = (from, a, sp, o = {}) => { const P = G.player, dist = Math.hypot(P.x - from.x, P.z - from.z) || 1; H.rings.push({ m: mesh(ringG, o.hot ? hotM : ringM, from.x, from.y, from.z), dx: Math.sin(a) * sp, dy: o.flat ? 0 : (P.y + 1.25 - from.y) / dist * sp, dz: Math.cos(a) * sp, t: 0, big: o.big || 1, dmg: o.dmg, from: o.from }); if (G.CROWD) H.rings[H.rings.length - 1].m.renderOrder = 8.5; };   // 스몸비 골목은 연기 막이 겹쳐 있어서 고리를 그 위에 그려야 보인다
  H.butt = (from, tx, tz, o = {}) => {
    const T = o.time || 1.05, ty = W.floorAt(tx, tz, G.player.y + 2); const m = mesh(buttG, buttM, from.x, from.y, from.z); const e = new THREE.Mesh(emberG, emberM); e.position.y = 0.24; m.add(e);
    const mk = mesh(circG, markM, tx, ty + 0.06, tz); mk.scale.setScalar(1.35); H.butts.push({ m, mk, t: 0, T, x: from.x, y: from.y, z: from.z, vx: (tx - from.x) / T, vz: (tz - from.z) / T, vy: (ty - from.y) / T + 0.5 * 11 * T, dmg: o.dmg || 8, tx, ty, tz, from: o.from });
  };
  H.cloud = (x, z, o) => { const y = o.y ?? W.floorAt(x, z, G.player.y + 1.5); const m = mesh(discG, ground[o.col], x, y + 0.05, z); m.scale.setScalar(o.r); H.clouds.push({ m, x, y, z, r: o.r, t: 0, life: o.life, dps: o.dps, col: o.col, hp: o.hp || 14, dx: o.dx || 0, dz: o.dz || 0, arm: o.arm ?? 0.5, tall: o.tall || 1.5, tick: 0 }); };
  // 과열 광선: 무릎 높이로 바닥을 훑는다. arm초 동안 가는 예고선이 보이고, 그 뒤 a0에서 a1까지 돈다
  const beamG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), beamM = new THREE.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity: 0.55, depthWrite: false }), coreM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
  H.BEAM = 0.45;
  H.beam = (e, a0, a1, o) => { const m = mesh(beamG, beamM, e.x, e.y + H.BEAM, e.z), c = new THREE.Mesh(beamG, coreM); c.scale.set(0.4, 0.4, 1); m.add(c); const b = { m, from: e, a0, a1, a: a0, t: 0, arm: o.arm, T: o.T, legs: o.legs || 1, dmg: o.dmg, tick: 0, len: 1 }; H.beams.push(b); return b; };
  // 침: big이면 가래 반장의 한 방. 떨어진 자리에 끈적한 자국이 남는다
  H.glob = (from, tx, tz, o = {}) => {
    const T = o.time || 0.6, ty = W.floorAt(tx, tz, o.big ? G.player.y + 0.9 : from.y + 0.4), m = mesh(globG, globM, from.x, from.y, from.z); const sz = o.sz || (o.big ? 2.7 : 0.8); m.scale.setScalar(sz); let mk = null; if (o.big) { mk = mesh(circG, aimM, tx, ty + 0.07, tz); mk.scale.setScalar(1.2); }
    H.globs.push({ m, mk, sz, r: o.r || (o.big ? 1.15 : 0.72), t: 0, T, x: from.x, y: from.y, z: from.z, vx: (tx - from.x) / T, vz: (tz - from.z) / T, vy: (ty - from.y) / T + 0.5 * 11 * T, big: o.big, dmg: o.dmg || 0, tx, ty, tz, from: o.from });
  };
  H.spit = (x, y, z, r) => { const m = mesh(flatG, spitM[R() * 3 | 0], x, y + 0.03, z); m.rotation.y = R() * 6.3; m.renderOrder = 3; H.spits.push({ m, x, y, z, r, t: 0, hp: 3 }); H.on.made(); };
  // 대걸레로 앞바닥 닦기
  H.wipe = (x, y, z, fx, fz, range) => { for (const c of H.spits) { const a = c.x - x, b = c.z - z, d = Math.hypot(a, b); if (c.hp > 0 && Math.abs(c.y - y) < 1 && d < range + c.r * 0.6 && (d < c.r + 0.3 || (a * fx + b * fz) / d > 0.3)) c.hp = 0; } };
  H.bubble = (x, y, z, val) => { H.bubbles.push({ m: mesh(bubG, bubM, x, y, z), val, t: 0, vx: (R() - 0.5) * 3, vz: (R() - 0.5) * 3 }); };
  const near = (e, p, r) => e.st !== 'dead' && !e.legal && Math.hypot(e.x - p.x, e.z - p.z) < e.r + r && p.y > e.y - 0.2 && p.y < e.y + e.h + 0.3;
  // 물줄기가 지나간 자리: 고리와 꽁초는 꺼지고 구름은 옅어진다
  H.shoot = (e, dx, dy, dz, t, n) => {
    const hit = (q, r) => { const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, b = x * dx + y * dy + z * dz; return b > 0 && b < t && x * x + y * y + z * z - b * b < r * r; };
    for (const r of H.rings) if (!r.back && hit(r.m.position, 0.55 * r.big)) r.dead = true; for (const b of H.butts) if (!b.back && hit(b.m.position, 0.55)) { b.dead = true; H.on.shot(b.m.position); }
    for (const c of H.clouds) if (hit(tmp.set(c.x, c.y + 0.7, c.z), c.r * 0.8)) c.hp -= n;
    for (const g of H.globs) if (!g.back && hit(g.m.position, g.big ? 0.6 : 0.35)) { g.dead = true; FX.splash(g.x, g.y, g.z, 0, 1, 0, 8, 1); if (g.big) H.on.shot(g.m.position); }
    t += 0.7; for (const c of H.spits) if (hit(tmp.set(c.x, c.y + 0.06, c.z), c.r * 0.75)) c.hp -= n;
  };
  // 부채꼴(소화기). back이면 대걸레: 고리와 꽁초를 되받아친다
  H.cone = (e, f, range, cos, back) => {
    let n = 0; const inside = (p, k = 0) => { tmp.copy(p).sub(e); const d = tmp.length(); return d < range + k && (d < 0.8 || tmp.dot(f) / d > cos); };
    for (const r of H.rings) if (!r.back && inside(r.m.position)) { if (back) { r.n = n++; r.back = true; r.t = 0; r.m.material = backM; let a = Math.atan2(f.x, f.z), be = 0.6; for (const o of G.enemies()) if (!o.legal && o.st !== 'dead') { const q = Math.atan2(o.x - r.m.position.x, o.z - r.m.position.z), k = Math.abs(((q - a + 9.42) % 6.283) - 3.1416); if (k < be) { be = k; r.aim = o; } } const s = 15, dy = r.aim ? (r.aim.y + r.aim.h * 0.65 - r.m.position.y) / (Math.hypot(r.aim.x - e.x, r.aim.z - e.z) || 1) : f.y; if (r.aim) a = Math.atan2(r.aim.x - r.m.position.x, r.aim.z - r.m.position.z); r.dx = Math.sin(a) * s; r.dz = Math.cos(a) * s; r.dy = dy * s; } else r.dead = true; }
    for (const b of H.butts) if (inside(b.m.position)) { b.dead = true; n++; H.on.shot(b.m.position); }
    for (const c of H.clouds) if (inside(tmp.set(c.x, c.y + 0.7, c.z).clone(), c.r)) c.hp -= back ? 5 : 2.5;
    for (const g of H.globs) if (!g.back && inside(g.m.position, 0.3)) { const o = g.from; if (!back || !g.big || !o || o.st === 'dead') { g.dead = true; FX.splash(g.x, g.y, g.z, 0, 1, 0, 6, 1); continue; } n++; const T = Math.max(0.3, Math.hypot(o.x - g.x, o.z - g.z) / 17); g.back = true; g.t = 0; g.T = 9; g.vx = (o.x - g.x) / T; g.vz = (o.z - g.z) / T; g.vy = (o.y + o.h * 0.75 - g.y) / T + 0.5 * 11 * T; if (g.mk) { g.mk.removeFromParent(); g.mk = null; } g.m.material = backM; }
    if (!back) for (const c of H.spits) if (inside(tmp.set(c.x, c.y + 0.1, c.z).clone(), c.r)) c.hp -= 1.5;
    return n;
  };
  // 벽이나 유리가 사이에 있으면 닿지 않는다
  const open = p => { const x = G.player.x - p.x, z = G.player.z - p.z, d = Math.hypot(x, z); return d < 0.05 || W.ray(p.x, p.y, p.z, x / d, 0, z / d, d).i < 0; };
  // 이번 프레임에 지나온 길이 벽이나 얇은 유리를 뚫었나
  const cut = (p, vx, vy, vz, dt) => { const v = Math.hypot(vx, vy, vz) || 1, l = v * dt + 0.05; return W.ray(p.x - vx * dt, p.y - vy * dt, p.z - vz * dt, vx / v, vy / v, vz / v, l).i >= 0 || W.overlap(p.x, p.y, p.z, 0.05, 0.05) >= 0; };
  H.on = { hit() {}, foe() {}, shot() {}, breath() {}, goo() {}, gooFoe() {}, made() {}, clean() {}, burn() {} };
  H.step = dt => {
    const P = G.player;
    for (const r of H.rings) {
      if (r.gone) continue; r.t += dt; const p = r.m.position; p.x += r.dx * dt; p.y += r.dy * dt; p.z += r.dz * dt; r.m.scale.setScalar(r.big * (0.7 + r.t * 0.35)); r.m.lookAt(p.x + r.dx, p.y + r.dy, p.z + r.dz); if (R() < 0.3) FX.smoke(p.x, p.y, p.z, 0.6, 0.25);
      if (cut(p, r.dx, r.dy, r.dz, dt)) r.dead = true;
      else if (r.back) { for (const e of G.enemies()) if (near(e, p, 0.45)) { r.dead = true; H.on.foe(e, r); break; } }
      else if (Math.hypot(p.x - P.x, p.z - P.z) < 0.55 * r.big && p.y > P.y - 0.2 && p.y < P.y + 2 && open(p)) { r.dead = true; H.on.hit(r.dmg, p.x - r.dx, p.z - r.dz); }
      if (r.t > 5) r.dead = true;
      if (r.dead) for (let i = 0; i < 6; i++) FX.smoke(p.x, p.y, p.z, 1.2, 0.4);
    }
    for (const b of H.butts) {
      b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += dt * 11; b.m.rotation.z += dt * 5; FX.p(b.x, b.y, b.z, 0, 0.3, 0, 0.5, 0.09, 1, 0.6, 0.2, 0.8, 1, 0, 0.2); b.mk.scale.setScalar(1.35 * (0.75 + 0.25 * Math.sin(b.t * 18)));
      const v = Math.hypot(b.vx, b.vz) || 1, side = W.ray(b.x - b.vx * dt, b.y, b.z - b.vz * dt, b.vx / v, 0, b.vz / v, v * dt).i >= 0;
      if (b.t > 0.15 && (b.T - b.t > 0.14 ? cut(b, b.vx, b.vy, b.vz, dt) : side && b.y > b.ty + 0.25)) { b.dead = true; FX.spark(b.x, b.y, b.z, 8); FX.smoke(b.x, b.y, b.z, 1, 0.4); }
      else if (b.t >= b.T) { b.dead = true; FX.spark(b.tx, b.ty + 0.2, b.tz, 12); for (let i = 0; i < 6; i++) FX.smoke(b.tx, b.ty + 0.2, b.tz, 1.8, 0.5); if (Math.hypot(P.x - b.tx, P.z - b.tz) < 1.35 && Math.abs(P.y - b.ty) < 1.4 && open({ x: b.tx, y: b.ty + 0.6, z: b.tz })) H.on.hit(b.dmg, b.tx - b.vx, b.tz - b.vz); H.cloud(b.tx, b.tz, { y: b.ty, r: 1, life: 3.2, dps: 4, col: 'fire', hp: 5, arm: 0.6 }); }
    }
    for (const g of H.globs) {
      if (g.dead) continue; g.t += dt; g.vy -= 11 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.m.position.set(g.x, g.y, g.z); const s = g.sz * (1 + 0.18 * Math.sin(g.t * 30)); g.m.scale.set(s, s * 0.85, s); if (g.big || R() < 0.5) FX.p(g.x, g.y, g.z, 0, 0, 0, 0.35, g.big ? 0.1 : 0.05, 0.78, 0.92, 0.45, 0.9, 0, 6); if (g.mk) g.mk.scale.setScalar(1.2 * Math.min(1, g.sz / 2.7 + 0.1) * (0.75 + 0.25 * Math.sin(g.t * 18)));
      const plop = n => { g.dead = true; for (let i = 0; i < n; i++) FX.p(g.x, g.y + 0.05, g.z, (R() - 0.5) * 4, 1 + R() * 2, (R() - 0.5) * 4, 0.4, 0.07, 0.78, 0.92, 0.45, 1); };
      if (g.back) { for (const e of G.enemies()) if (near(e, g.m.position, 0.5)) { plop(16); H.on.gooFoe(e, g); break; } if (!g.dead && (g.t > 3 || g.t > 0.05 && cut(g, g.vx, g.vy, g.vz, dt))) plop(8); continue; }
      if (g.big && Math.hypot(g.x - P.x, g.z - P.z) < 0.6 && g.y > P.y && g.y < P.y + 1.95 && open(g)) { plop(12); H.on.goo(g.dmg, g.x - g.vx, g.z - g.vz); }
      else if (g.t > 0.1 && g.T - g.t > 0.1 && cut(g, g.vx, g.vy, g.vz, dt)) plop(6);
      else if (g.t >= g.T) { g.x = g.tx; g.y = g.ty; g.z = g.tz; plop(g.big ? 14 : 5); if (g.big && Math.hypot(P.x - g.tx, P.z - g.tz) < Math.min(1.15, g.r + 0.25) && Math.abs(P.y - g.ty) < 1 && open({ x: g.tx, y: g.ty + 0.6, z: g.tz })) H.on.goo(g.dmg, g.x - g.vx, g.z - g.vz); if (g.ty > -5 && (g.sz > 2 || H.spits.length < 12) && W.overlap(g.tx, g.ty + 0.05, g.tz, 0.05, 0.3) < 0) H.spit(g.tx, g.ty, g.tz, g.r); }
    }
    for (const c of H.spits) { c.t += dt; const k = Math.min(1, 0.4 + c.t * 5) * (c.hp < 3 ? 0.8 : 1) * c.r; c.m.scale.set(k, 1, k); if (c.hp <= 0) { c.dead = true; FX.splash(c.x, c.y + 0.1, c.z, 0, 1, 0, 8, 0.9); H.on.clean(c); } }
    for (const c of H.clouds) {
      c.t += dt; c.x += c.dx * dt; c.z += c.dz * dt; const k = Math.min(1, c.t / 0.5, (c.life - c.t) * 2); c.m.position.set(c.x, c.y + 0.05, c.z); c.m.scale.setScalar(Math.max(0.01, c.r * k)); const [r, g, b] = COL[c.col];
      for (let q = c.r * 16 * dt * k; q > 0; q--) if (R() < q) { const a = R() * 6.3, d = Math.sqrt(R()) * c.r; FX.p(c.x + Math.cos(a) * d, c.y + 0.1 + R() * c.tall * 0.6, c.z + Math.sin(a) * d, c.dx, 0.35, c.dz, 1.1, 0.55, r, g, b, 0.5, 1, 0, 0.5); }
      if (c.dx || c.dz) { if (W.overlap(c.x, c.y + 0.6, c.z, 0.1, 0.4) >= 0) c.dead = true; }
      if (c.t > c.arm && Math.hypot(P.x - c.x, P.z - c.z) < c.r * 0.92 && Math.abs(P.y - c.y) < 1.5) { c.tick -= dt; if (c.tick <= 0) { c.tick = 0.4; H.on.breath(c.dps * 0.4); } }
      if (c.t > c.life || c.hp <= 0) { c.dead = true; if (c.hp <= 0) FX.steam(c.x, c.y + 0.5, c.z); }
    }
    for (const b of H.beams) {
      const e = b.from; b.t += dt; if (e.st !== 'wind' && e.st !== 'beam' || e.gone) { b.dead = true; continue; }
      const on = b.t > b.arm, q = Math.min(1, (b.t - b.arm) / b.T) * b.legs, i = Math.min(b.legs - 1, Math.floor(q)), k = q - i; b.a = on ? i % 2 ? b.a1 + (b.a0 - b.a1) * k : b.a0 + (b.a1 - b.a0) * k : b.a0;
      const dx = Math.sin(b.a), dz = Math.cos(b.a), sx = e.x + dx * e.r * 1.2, sz = e.z + dz * e.r * 1.2, y = e.y + H.BEAM; const o = e.r * 1.2, floor = W.floorAt(P.x, P.z, P.y + 0.3); b.len = Math.max(0.01, Math.min(24, W.ray(e.x, y, e.z, dx, 0, dz, 24 + o).t - o));
      const w = on ? 0.24 + 0.05 * Math.sin(b.t * 50) : 0.02 + 0.025 * (Math.sin(b.t * (14 + b.t * 16)) > 0 ? 1 : 0); b.m.position.set(sx, y, sz); b.m.rotation.y = b.a; b.m.scale.set(w, w, b.len);
      if (!on) continue; for (let n = 0; n < 5; n++) { const l = R() * b.len; FX.vapor(sx + dx * l, y + 0.1, sz + dz * l, 1.1, 0.3); } FX.spark(sx + dx * b.len, y, sz + dz * b.len, 1);
      b.tick -= dt; const px = P.x - sx, pz = P.z - sz, l = px * dx + pz * dz, off = Math.abs(px * dz - pz * dx), lift = P.y - Math.min(y - H.BEAM, Math.max(floor, y - H.BEAM - 0.7));
      if (b.tick <= 0 && b.len > 0.05 && l > -0.3 && l < b.len + 0.2 && off < 0.42 && lift < 0.42 && lift > -1.4) { b.tick = 0.7; H.on.hit(b.dmg, e.x, e.z, true); H.on.burn(); }
      if (b.t > b.arm + b.T) b.dead = true;
    }
    for (const b of H.bubbles) {
      b.t += dt; const p = b.m.position; if (b.t < 0.45) { p.x += b.vx * dt; p.z += b.vz * dt; p.y += 1.4 * dt; } else { tmp.set(P.x, P.y + 1.1, P.z).sub(p); const d = tmp.length(); p.addScaledVector(tmp, Math.min(1, (7 + b.t * 7) * dt / d)); if (d < 0.6) { b.dead = true; H.on.air(b.val); } } b.m.scale.setScalar(1 + Math.sin(b.t * 14) * 0.12);
    }
    for (const k of ['rings', 'butts', 'clouds', 'beams', 'globs', 'spits', 'bubbles']) { for (const o of H[k]) if (o.dead) { o.m.removeFromParent(); o.mk && o.mk.removeFromParent(); } H[k] = H[k].filter(o => !o.dead); }
  };
})();
