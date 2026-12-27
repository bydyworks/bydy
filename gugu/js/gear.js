// 새 단계의 장치: 뺑뺑이(우리 아파트 단지)
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, R = Math.random, V = (x, y, z) => new T3.Vector3(x, y, z);
  const X = G.gear = {}; let c = null, spin = null;
  // 장치에 쓰는 재질: 해와 하늘빛만 받는 단순한 색
  const sunD = { value: V(0, 1, 0) }, sunC = { value: V(1, 1, 1) }, ambC = { value: V(0.5, 0.5, 0.5) };
  const mat = (col, gl = 0) => new T3.ShaderMaterial({ side: T3.DoubleSide, uniforms: { col: { value: V(...col) }, gl: { value: gl }, sunD, sunC, ambC, ...G.shared }, vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: `uniform vec3 col,sunD,sunC,ambC; uniform float gl; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); vec3 v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float s=max(dot(n,sunD),0.); vec3 c=col*(ambC*(.8+.3*n.y)+sunC*s*.8+dyn()*.6)+pow(max(dot(n,normalize(v+sunD)),0.),50.)*sunC*.4; gl_FragColor=vec4(fogged(mix(c,col,gl)),1.); }` });
  X.mat = mat;
  X.build = ctx => {
    c = ctx; const m = G.MAPS.home, [x, y, z, r] = m.SPIN, o = new T3.Group(), add = (q, t, px = 0, py = 0, pz = 0) => { const k = new T3.Mesh(q, t); k.position.set(px, py, pz); o.add(k); return k; };
    const red = mat([0.85, 0.16, 0.12]), yel = mat([0.98, 0.76, 0.14]), blu = mat([0.12, 0.42, 0.8]), st = mat([0.72, 0.75, 0.78]);
    add(new T3.CylinderGeometry(r, r * 0.94, 0.14, 32), red, 0, 0.36); add(new T3.CylinderGeometry(r * 0.86, r * 0.86, 0.03, 32), yel, 0, 0.44); add(new T3.CylinderGeometry(0.5, 0.7, 0.3, 16), blu, 0, 0.15); add(new T3.CylinderGeometry(0.09, 0.09, 1.1, 10), st, 0, 0.95); add(new T3.SphereGeometry(0.17, 12, 8), yel, 0, 1.55);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, q = new T3.CylinderGeometry(0.035, 0.035, 0.85, 6), b = add(q, st, Math.cos(a) * r * 0.86, 0.85, Math.sin(a) * r * 0.86); b.name = 'p'; const h = add(new T3.CylinderGeometry(0.035, 0.035, r * 0.86, 6).rotateZ(Math.PI / 2).translate(r * 0.43, 0, 0), i & 1 ? yel : blu, 0, 1.27); h.rotation.y = -a; }
    o.position.set(x, y, z); m.group.add(o); spin = { o, x, y, z, r, v: 0, n: 0, wet: 0 };
  };
  X.reset = st => { const l = Math.hypot(...st.dir); sunD.value.set(...st.dir).divideScalar(l); sunC.value.set(...st.sun); ambC.value.set(...st.amb); if (spin) { spin.v = 0; spin.wet = 0; } };
  // 물줄기가 장치에 닿았나. t: 벽까지의 거리, k: 물의 세기
  X.shoot = (e, dx, dy, dz, t, k) => {
    if (G.SPIN && spin) { const q = spin, px = q.x - e.x, py = q.y + 0.7 - e.y, pz = q.z - e.z, s = px * dx + py * dy + pz * dz; if (s > 0 && s - q.r < t + 1.4) { const mx = px - dx * s, my = py - dy * s, mz = pz - dz * s; if (Math.hypot(mx, mz) < q.r + 0.1 && Math.abs(my) < 0.95) { if (q.v < 1) { q.n++; c.play('plop', 1.2); } q.v = Math.min(15, q.v + 1.35 * k); q.wet = Math.min(1, q.wet + 0.16 * k); if (R() < 0.5) FX.splash(e.x + dx * (s - q.r * 0.8), e.y + dy * s, e.z + dz * (s - q.r * 0.8), -dx, 0.4, -dz, 4, 0.8); } } }
  };
  const REACH = 6.2;
  X.step = dt => {
    if (G.SPIN && spin) {
      const q = spin, P = c.P; q.v = Math.max(0, q.v - dt * (0.5 + q.v * 0.16)); q.o.rotation.y += q.v * dt; q.wet = q.v > 4 ? q.wet : Math.max(0, q.wet - dt * 0.5);
      if (Math.hypot(P.x - q.x, P.z - q.z) < 8) c.tell('spin', '뺑뺑이를 물로 쏘면 돌면서 물을 뿌립니다');
      if (q.v < 5 || q.wet < 0.3) return; const f = Math.min(1, (q.v - 4) / 6);
      for (let i = 0; i < 6; i++) if (R() < dt * 46 * f) { const a = q.o.rotation.y * -1 + i * Math.PI / 3, s = 5.5 + R() * 3.5 * f; FX.p(q.x + Math.cos(a) * q.r, q.y + 1 + R() * 0.3, q.z + Math.sin(a) * q.r, Math.cos(a - 1) * s, 1.8 + R() * 1.6, Math.sin(a - 1) * s, 1, 0.07, 0.8, 0.95, 1, 0.9, 0, 8); if (R() < 0.12) FX.wet(q.x + Math.cos(a) * (2 + R() * 4), 0.3, q.z + Math.sin(a) * (2 + R() * 4), 0, 1, 0, 0.35); }
      if ((q.tk = (q.tk || 0) - dt) < 0) { q.tk = 0.3; c.play('swish', 0.7); const w = 2.6 + (REACH - 2.6) * f; for (const e of c.foes()) { const x = e.x - q.x, z = e.z - q.z, d = Math.hypot(x, z) || 1; if (d > w || !c.sees(q.x, q.y + 1.3, q.z, e.x, e.y + e.h * 0.6, e.z)) continue; if (e.sp !== q.n) { e.sp = q.n; c.bonus(e, '뺑뺑이! +50', 50); } c.hurt(e, 17, x / d, 0, z / d, 1.4, e.x, e.y + 0.9, e.z, false); } c.wash(q.x, q.z, w); }
    }
  };
})();
