// 물방울, 연기, 깃털, 물줄기, 젖은 자국, 연기 고리
(() => {
  'use strict';
  const G = window.GUGU, R = Math.random, MAX = 1400, T3 = THREE;
  let pts, cur = 0; const P = [];
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), sz = new Float32Array(MAX * 2);
  const FX = G.fx = { tracers: [], decals: [] };
  let trM, dcM, ringM; const m4 = new T3.Matrix4(), q = new T3.Quaternion(), v = new T3.Vector3(), w = new T3.Vector3(), one = new T3.Vector3(1, 1, 1), Z = new T3.Vector3(0, 0, 1), zero = new T3.Matrix4().makeScale(0, 0, 0), cA = new T3.Color();
  FX.init = scene => {
    for (let i = 0; i < MAX; i++) P.push({ life: 0 });
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setAttribute('col', new T3.BufferAttribute(col, 4)); g.setAttribute('sz', new T3.BufferAttribute(sz, 2)); g.boundingSphere = new T3.Sphere(new T3.Vector3(26, 2, 20), 99);
    FX.uH = { value: 400 };
    pts = new T3.Points(g, new T3.ShaderMaterial({
      uniforms: { hh: FX.uH, ...G.shared }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 col; attribute vec2 sz; uniform float hh; varying vec4 vC; varying float vS; varying vec3 vW; varying float vD; void main(){ vC=col; vS=sz.y; vW=position; vec4 e=viewMatrix*vec4(position,1.); vD=-e.z; gl_Position=projectionMatrix*e; gl_PointSize=clamp(sz.x*projectionMatrix[1][1]*hh*.5/max(.1,-e.z),1.,170.); }`,
      fragmentShader: `varying vec4 vC; varying float vS; ${G.GLSL_FOG} void main(){ vec2 p=floor(gl_PointCoord*9.)/8.-.5; float r=length(p), a=vC.a; if(vS>1.5){ if(abs(p.x+p.y*.4)>.18||abs(p.y)>.5) discard; } else if(vS>.5){ if(r>.5) discard; a*=1.-r*1.3; } else if(r>.56) discard; gl_FragColor=vec4(fogged(vC.rgb),a); }`,
    }));
    pts.renderOrder = 8; scene.add(pts);
    trM = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.85 }), 80); trM.frustumCulled = false; trM.renderOrder = 7; scene.add(trM);
    for (let i = 0; i < 80; i++) { FX.tracers.push({ life: 0 }); trM.setMatrixAt(i, zero); }
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) { const a = R() * 7, r = R() ** 0.7 * 14; x.fillRect(16 + Math.cos(a) * r | 0, 16 + Math.sin(a) * r | 0, 3, 3); }
    const dt = new T3.CanvasTexture(c); dt.magFilter = T3.NearestFilter;
    dcM = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1), G.fogMat(new T3.MeshBasicMaterial({ color: 0x0a141c, map: dt, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), 90); dcM.frustumCulled = false; dcM.renderOrder = 2; scene.add(dcM);
    for (let i = 0; i < 90; i++) { FX.decals.push({ life: 0 }); dcM.setMatrixAt(i, zero); }
  };
  // kind: 0 네모 방울, 1 부드러운 연기, 2 깃털
  FX.p = (x, y, z, vx, vy, vz, life, size, r, g, b, a = 1, kind = 0, grav = 12, grow = 0, drag = 0) => {
    const o = P[cur = (cur + 1) % MAX]; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.life = o.max = life; o.size = size; o.r = r; o.g = g; o.b = b; o.a = a; o.kind = kind; o.grav = grav; o.grow = grow; o.drag = drag;
  };
  const j = k => (R() - 0.5) * 2 * k;
  FX.splash = (x, y, z, nx, ny, nz, n, power = 1) => {
    for (let i = 0; i < n; i++) { const s = (1.5 + R() * 3.5) * power, w = R() < 0.35; FX.p(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, nx * s * 0.7 + j(2.2 * power), ny * s * 0.7 + R() * 2.6 * power + j(0.8), nz * s * 0.7 + j(2.2 * power), 0.3 + R() * 0.4, 0.04 + R() * 0.08 * power, w ? 0.92 : 0.42, w ? 0.99 : 0.85, 1, 0.95); }
    FX.p(x + nx * 0.1, y + ny * 0.1, z + nz * 0.1, 0, 0.4, 0, 0.22, 0.5 * power, 0.8, 0.96, 1, 0.5, 1, 0, 3 * power);
  };
  FX.smoke = (x, y, z, s = 1, a = 0.42) => FX.p(x, y, z, j(0.08), 0.38 + R() * 0.2, j(0.08), 1.8 + R(), 0.1 * s, 0.86, 0.86, 0.84, a, 1, -0.05, 0.28 * s);
  // 전자담배 수증기: 푸르스름하고 가볍다. 크게 피었다가 금방 사라진다
  FX.vapor = (x, y, z, s = 1, a = 0.36) => FX.p(x, y, z, j(0.2), 0.75 + R() * 0.4, j(0.2), 0.8 + R() * 0.5, 0.12 * s, 0.82, 0.95, 1, a, 1, -0.5, 0.75 * s, 0.6);
  // 전기: 두 점을 잇는 들쭉날쭉한 파란 번개
  FX.arc = (ax, ay, az, bx, by, bz, w = 0.16, life = 0.09) => {
    const n = Math.max(6, Math.min(26, Math.hypot(bx - ax, by - ay, bz - az) * 9 | 0)); let ox = 0, oy = 0, oz = 0;
    for (let i = 0; i <= n; i++) { const t = i / n, e = Math.min(1, t * 4, (1 - t) * 4); ox += j(w * 0.6); oy += j(w * 0.6); oz += j(w * 0.6); if (R() < 0.3) { ox *= 0.3; oy *= 0.3; oz *= 0.3; } const h = R() < 0.4; FX.p(ax + (bx - ax) * t + ox * e, ay + (by - ay) * t + oy * e, az + (bz - az) * t + oz * e, 0, 0, 0, life, h ? 0.055 : 0.035, h ? 0.95 : 0.35, h ? 1 : 0.75, 1, 1, 0, 0); }
  };
  FX.steam = (x, y, z) => { for (let i = 0; i < 5; i++) FX.p(x + j(0.1), y, z + j(0.1), j(0.5), 1.4 + R() * 1.4, j(0.5), 0.4 + R() * 0.4, 0.1, 1, 1, 1, 0.26, 1, -0.6, 0.35); };
  // 처치 순간: 번쩍임 + 맞은 반대편으로 터져 나가는 물보라
  FX.burst = (x, y, z, dx, dz) => { FX.p(x, y, z, 0, 0, 0, 0.07, 0.34, 1, 1, 1, 0.9); for (let i = 0; i < 26; i++) { const s = 4 + R() * 7; FX.p(x, y + j(0.3), z, dx * s + j(4), 1 + R() * 3.5, dz * s + j(4), 0.35 + R() * 0.35, 0.02 + R() * 0.045, 0.72, 0.95, 1, 0.9, 0, 11); } };
  FX.feathers = (x, y, z, dx, dz, n) => {
    for (let i = 0; i < n; i++) { const g = 0.45 + R() * 0.5, k = R() < 0.2; FX.p(x + j(0.25), y + j(0.4), z + j(0.25), dx * R() * 3 + j(3.2), 1 + R() * 4, dz * R() * 3 + j(3.2), 1.2 + R() * 1.6, 0.13 + R() * 0.12, k ? 0.35 : g, k ? 0.6 : g, k ? 0.5 : g * 1.06, 1, 2, 2.6, 0, 2.6); }
    for (let i = 0; i < 10; i++) FX.p(x + j(0.3), y + j(0.5), z + j(0.3), j(2.4), j(1.5) + 0.8, j(2.4), 0.35 + R() * 0.35, 0.5, 0.92, 0.95, 0.97, 0.7, 1, 0, 1.6, 2);
  };
  FX.spark = (x, y, z, n = 8) => { for (let i = 0; i < n; i++) FX.p(x, y, z, j(3), 1 + R() * 3, j(3), 0.25 + R() * 0.35, 0.05, 1, 0.55 + R() * 0.3, 0.1, 1, 0, 9); };
  FX.powder = (x, y, z, dx, dy, dz) => { const s = 9 + R() * 5; FX.p(x, y, z, dx * s + j(1.4), dy * s + j(1.2), dz * s + j(1.4), 0.5 + R() * 0.25, 0.12, 0.97, 0.98, 1, 0.3, 1, -0.4, 1.5, 2.4); };
  FX.tracer = (a, b, thick, speed = 60) => { const t = FX.tracers.find(o => o.life <= 0) || FX.tracers[0]; t.ax = a.x; t.ay = a.y; t.az = a.z; t.dx = b.x - a.x; t.dy = b.y - a.y; t.dz = b.z - a.z; t.len = Math.hypot(t.dx, t.dy, t.dz) || 0.01; t.s = -0.5 * R(); t.speed = speed; t.life = 1; t.thick = thick; t.tail = 0.9 + R() * 0.9; };
  let dc = 0;
  FX.wet = (x, y, z, nx, ny, nz, s) => { const i = dc = (dc + 1) % 90; FX.decals[i] = { life: 7, x: x + nx * 0.02, y: y + ny * 0.02, z: z + nz * 0.02, n: new T3.Vector3(nx, ny, nz), s, rot: R() * 6.3 }; };
  // 지도가 바뀌면 남은 자국과 물방울을 지운다 (0으로 두면 마지막 모습이 남으므로 다음 step이 지우게 한다)
  FX.clear = () => { for (const o of P) if (o.life > 0) o.life = 1e-6; for (const d of FX.decals) if (d.life > 0) d.life = 1e-6; for (const t of FX.tracers) if (t.life > 0) t.s = 1e9; };
  FX.step = dt => {
    for (let i = 0; i < MAX; i++) {
      const o = P[i]; let a = 0;
      if (o.life > 0) {
        o.life -= dt; const d = Math.max(0, 1 - o.drag * dt); o.vx *= d; o.vz *= d; if (o.kind) o.vy *= d; o.vy -= o.grav * dt;
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.kind === 2) o.x += Math.sin(o.life * 9 + i) * dt * 0.5;
        const k = o.life / o.max; a = o.a * (o.kind === 1 ? k : Math.min(1, k * 3)); pos[i * 3] = o.x; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z; sz[i * 2] = o.size + (o.max - o.life) * o.grow; sz[i * 2 + 1] = o.kind; col[i * 4] = o.r; col[i * 4 + 1] = o.g; col[i * 4 + 2] = o.b;
        if (o.life <= 0) a = 0;
      }
      if (!a) pos[i * 3 + 1] = -50; col[i * 4 + 3] = a;
    }
    for (const k of ['position', 'col', 'sz']) pts.geometry.attributes[k].needsUpdate = true;
    FX.tracers.forEach((t, i) => {
      if (t.life <= 0) return; t.s += t.speed * dt; const head = Math.min(t.len, t.s), tail = Math.max(0, t.s - t.tail);
      if (tail >= t.len) { t.life = 0; trM.setMatrixAt(i, zero); return; }
      if (head <= 0) { trM.setMatrixAt(i, zero); return; }
      const m = (head + tail) / 2 / t.len; v.set(t.dx, t.dy, t.dz).normalize(); q.setFromUnitVectors(Z, v); m4.compose(w.set(t.ax + t.dx * m, t.ay + t.dy * m, t.az + t.dz * m), q, one.set(t.thick, t.thick, Math.max(0.05, head - tail))); trM.setMatrixAt(i, m4);
    });
    trM.instanceMatrix.needsUpdate = true;
    FX.decals.forEach((d, i) => { if (d.life <= 0) return; d.life -= dt; if (d.life <= 0) { dcM.setMatrixAt(i, zero); return; } q.setFromUnitVectors(Z, d.n); const s = d.s * Math.min(1, d.life / 2, (7 - d.life) * 8 + 0.4); m4.compose(w.set(d.x, d.y, d.z), q, one.set(s, s, 1)); m4.multiply(new T3.Matrix4().makeRotationZ(d.rot)); dcM.setMatrixAt(i, m4); });
    dcM.instanceMatrix.needsUpdate = true;
  };
})();
