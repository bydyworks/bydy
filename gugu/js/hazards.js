// 날아오고 남는 것들: 연기 고리, 던진 꽁초, 바닥 구름과 연기 벽, 맑은 공기 방울
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, W = G.world, R = Math.random, V3 = THREE.Vector3, H = G.haz = { rings: [], butts: [], clouds: [], bubbles: [] };
  // 뭉게뭉게한 연기 고리: 울퉁불퉁한 도넛 + 얼룩진 반투명 무늬
  const puffT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d'), n = Array.from({ length: 128 }, Math.random); for (let j = 0; j < 16; j++) for (let i = 0; i < 64; i++) { const v = n[(i >> 2) % 16 + (j >> 2) * 16] * 0.6 + n[(i >> 1) % 32 + (j >> 2) * 32 & 127] * 0.4, l = 150 + (j > 3 && j < 11 ? 70 : 20) + v * 35 | 0; x.fillStyle = `rgba(${l},${l},${l},${v > 0.62 ? 0.62 : v > 0.3 ? 0.86 : 1})`; x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ringG = new THREE.TorusGeometry(0.24, 0.085, 6, 16); { const q = ringG.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), a = Math.atan2(y, x), l = Math.hypot(x, y), k = 1 + 0.32 * Math.sin(a * 5) * Math.cos(a * 3), m = (0.24 + (l - 0.24) * k) / l; q.setXYZ(i, x * m, y * m, q.getZ(i) * k); } }
  const basic = (c, o) => new THREE.MeshBasicMaterial({ map: puffT, color: c, transparent: true, opacity: o, depthWrite: o > 0.7, side: THREE.DoubleSide });
  const ringM = basic(0xdcdcd2, 0.8), hotM = basic(0xffa05a, 0.9), backM = basic(0x7deaff, 0.95), circG = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const markM = basic(0xff7a1f, 0.95), buttG = new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), buttM = basic(0xf4f1e6, 1), emberG = new THREE.SphereGeometry(0.1, 6, 5), emberM = basic(0xff5a14, 1), bubG = new THREE.IcosahedronGeometry(0.17, 1), bubM = basic(0x8fe9ff, 0.75);
  const COL = { pink: [1, 0.58, 0.82], ash: [0.62, 0.6, 0.56], fire: [1, 0.5, 0.2] }, tmp = new V3(); const ground = {}; for (const k in COL) ground[k] = basic(new THREE.Color(...COL[k]), 0.3);
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); H.scene.add(o); return o; };
  H.clear = keep => { for (const k of ['rings', 'butts', 'clouds', 'bubbles']) { if (keep && k === 'bubbles') continue; for (const o of H[k]) { o.gone = true; o.m.removeFromParent(); o.mk && o.mk.removeFromParent(); } H[k] = []; } };
  // 고리: 각도 a로 n개 중 하나
  H.ring = (from, a, sp, o = {}) => { const P = G.player, dist = Math.hypot(P.x - from.x, P.z - from.z) || 1; H.rings.push({ m: mesh(ringG, o.hot ? hotM : ringM, from.x, from.y, from.z), dx: Math.sin(a) * sp, dy: o.flat ? 0 : (P.y + 1.25 - from.y) / dist * sp, dz: Math.cos(a) * sp, t: 0, big: o.big || 1, dmg: o.dmg, from: o.from }); };
  H.butt = (from, tx, tz, o = {}) => {
    const T = o.time || 1.05, ty = W.floorAt(tx, tz, G.player.y + 2); const m = mesh(buttG, buttM, from.x, from.y, from.z); const e = new THREE.Mesh(emberG, emberM); e.position.y = 0.24; m.add(e);
    const mk = mesh(circG, markM, tx, ty + 0.06, tz); mk.scale.setScalar(1.35); H.butts.push({ m, mk, t: 0, T, x: from.x, y: from.y, z: from.z, vx: (tx - from.x) / T, vz: (tz - from.z) / T, vy: (ty - from.y) / T + 0.5 * 11 * T, dmg: o.dmg || 8, tx, ty, tz, from: o.from });
  };
  H.cloud = (x, z, o) => { const y = o.y ?? W.floorAt(x, z, G.player.y + 1.5); const m = mesh(discG, ground[o.col], x, y + 0.05, z); m.scale.setScalar(o.r); H.clouds.push({ m, x, y, z, r: o.r, t: 0, life: o.life, dps: o.dps, col: o.col, hp: o.hp || 14, dx: o.dx || 0, dz: o.dz || 0, arm: o.arm ?? 0.5, tall: o.tall || 1.5, tick: 0 }); };
  H.bubble = (x, y, z, val) => { H.bubbles.push({ m: mesh(bubG, bubM, x, y, z), val, t: 0, vx: (R() - 0.5) * 3, vz: (R() - 0.5) * 3 }); };
  const near = (e, p, r) => e.st !== 'dead' && !e.legal && Math.hypot(e.x - p.x, e.z - p.z) < e.r + r && p.y > e.y - 0.2 && p.y < e.y + e.h + 0.3;
  // 물줄기가 지나간 자리: 고리와 꽁초는 꺼지고 구름은 옅어진다
  H.shoot = (e, dx, dy, dz, t, n) => {
    const hit = (q, r) => { const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, b = x * dx + y * dy + z * dz; return b > 0 && b < t && x * x + y * y + z * z - b * b < r * r; };
    for (const r of H.rings) if (!r.back && hit(r.m.position, 0.55 * r.big)) r.dead = true; for (const b of H.butts) if (!b.back && hit(b.m.position, 0.55)) { b.dead = true; H.on.shot(b.m.position); }
    for (const c of H.clouds) if (hit(tmp.set(c.x, c.y + 0.7, c.z), c.r * 0.8)) c.hp -= n;
  };
  // 부채꼴(소화기). back이면 대걸레: 고리와 꽁초를 되받아친다
  H.cone = (e, f, range, cos, back) => {
    let n = 0; const inside = (p, k = 0) => { tmp.copy(p).sub(e); const d = tmp.length(); return d < range + k && (d < 0.8 || tmp.dot(f) / d > cos); };
    for (const r of H.rings) if (!r.back && inside(r.m.position)) { if (back) { r.n = n++; r.back = true; r.t = 0; r.m.material = backM; let a = Math.atan2(f.x, f.z), be = 0.6; for (const o of G.enemies()) if (!o.legal && o.st !== 'dead') { const q = Math.atan2(o.x - r.m.position.x, o.z - r.m.position.z), k = Math.abs(((q - a + 9.42) % 6.283) - 3.1416); if (k < be) { be = k; r.aim = o; } } const s = 15, dy = r.aim ? (r.aim.y + r.aim.h * 0.65 - r.m.position.y) / (Math.hypot(r.aim.x - e.x, r.aim.z - e.z) || 1) : f.y; if (r.aim) a = Math.atan2(r.aim.x - r.m.position.x, r.aim.z - r.m.position.z); r.dx = Math.sin(a) * s; r.dz = Math.cos(a) * s; r.dy = dy * s; } else r.dead = true; }
    for (const b of H.butts) if (inside(b.m.position)) { b.dead = true; n++; H.on.shot(b.m.position); }
    for (const c of H.clouds) if (inside(tmp.set(c.x, c.y + 0.7, c.z).clone(), c.r)) c.hp -= back ? 5 : 2.5;
    return n;
  };
  // 벽이나 유리가 사이에 있으면 닿지 않는다
  const open = p => { const x = G.player.x - p.x, z = G.player.z - p.z, d = Math.hypot(x, z); return d < 0.05 || W.ray(p.x, p.y, p.z, x / d, 0, z / d, d).i < 0; };
  // 이번 프레임에 지나온 길이 벽이나 얇은 유리를 뚫었나
  const cut = (p, vx, vy, vz, dt) => { const v = Math.hypot(vx, vy, vz) || 1, l = v * dt + 0.05; return W.ray(p.x - vx * dt, p.y - vy * dt, p.z - vz * dt, vx / v, vy / v, vz / v, l).i >= 0 || W.overlap(p.x, p.y, p.z, 0.05, 0.05) >= 0; };
  H.on = { hit() {}, foe() {}, shot() {}, breath() {} };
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
    for (const c of H.clouds) {
      c.t += dt; c.x += c.dx * dt; c.z += c.dz * dt; const k = Math.min(1, c.t / 0.5, (c.life - c.t) * 2); c.m.position.set(c.x, c.y + 0.05, c.z); c.m.scale.setScalar(Math.max(0.01, c.r * k)); const [r, g, b] = COL[c.col];
      for (let q = c.r * 16 * dt * k; q > 0; q--) if (R() < q) { const a = R() * 6.3, d = Math.sqrt(R()) * c.r; FX.p(c.x + Math.cos(a) * d, c.y + 0.1 + R() * c.tall * 0.6, c.z + Math.sin(a) * d, c.dx, 0.35, c.dz, 1.1, 0.55, r, g, b, 0.5, 1, 0, 0.5); }
      if (c.dx || c.dz) { if (W.overlap(c.x, c.y + 0.6, c.z, 0.1, 0.4) >= 0) c.dead = true; }
      if (c.t > c.arm && Math.hypot(P.x - c.x, P.z - c.z) < c.r * 0.92 && Math.abs(P.y - c.y) < 1.5) { c.tick -= dt; if (c.tick <= 0) { c.tick = 0.4; H.on.breath(c.dps * 0.4); } }
      if (c.t > c.life || c.hp <= 0) { c.dead = true; if (c.hp <= 0) FX.steam(c.x, c.y + 0.5, c.z); }
    }
    for (const b of H.bubbles) {
      b.t += dt; const p = b.m.position; if (b.t < 0.45) { p.x += b.vx * dt; p.z += b.vz * dt; p.y += 1.4 * dt; } else { tmp.set(P.x, P.y + 1.1, P.z).sub(p); const d = tmp.length(); p.addScaledVector(tmp, Math.min(1, (7 + b.t * 7) * dt / d)); if (d < 0.6) { b.dead = true; H.on.air(b.val); } } b.m.scale.setScalar(1 + Math.sin(b.t * 14) * 0.12);
    }
    for (const k of ['rings', 'butts', 'clouds', 'bubbles']) { for (const o of H[k]) if (o.dead) { o.m.removeFromParent(); o.mk && o.mk.removeFromParent(); } H[k] = H[k].filter(o => !o.dead); }
  };
})();
