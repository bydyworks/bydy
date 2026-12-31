// 물이 보이는 것들: 길가의 급수대(거꾸로 꽂은 큰 물통)와 총에 달린 투명 물통. 둘은 같은 모양이라 총의 통을 저기서 채운다는 것이 한눈에 이어진다
// 물은 불투명한 덩어리를 수면(pl)에서 잘라 그리고, 잘린 안쪽 면을 밝게 칠해 찰랑이는 수면으로 보인다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = G.tank = {};
  // 거꾸로 선 물통의 옆모습 [반지름, 높이]. 주둥이가 아래(0), 바닥이 위(1). 반지름 1 = 몸통
  const SIDE = [[0.26, 0], [0.26, 0.1], [0.34, 0.13], [0.72, 0.2], [0.95, 0.27], [1, 0.33], [1, 0.45], [0.93, 0.475], [0.93, 0.5], [1, 0.525], [1, 0.67], [0.93, 0.695], [0.93, 0.72], [1, 0.745], [1, 0.92], [0.95, 0.965], [0.8, 0.99], [0.55, 0.985], [0, 0.975]];
  const jug = (r, h, n = 24, k = 1) => new T3.LatheGeometry(SIDE.map(([a, b]) => new T3.Vector2(Math.max(0.0001, a * r * k), (0.5 + (b - 0.5) * (1 - (1 - k) * 0.6)) * h)), n);
  // 여러 도형을 한 덩어리로 [도형, 색, 스스로 빛나는 정도]
  function merge(list) {
    const p = [], n = [], c = []; for (const [g0, col, gl = 0] of list) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(...col, gl); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('col', new T3.Float32BufferAttribute(c, 4)); return g;
  }
  const VS = 'attribute vec4 col; varying vec4 vC; varying vec3 vW,vN,vP; varying float vD; void main(){ vC=col; vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }';
  // 안개 속에서도 물통은 덜 흐려진다. 총에 달린 것(view)은 안개를 받지 않는다
  const out = view => view ? 'c' : 'mix(fogged(c),c,.35)';
  const solid = view => new T3.ShaderMaterial({ uniforms: { lit: { value: V(1, 1, 1) }, ...G.shared }, vertexShader: VS, fragmentShader: `uniform vec3 lit; varying vec4 vC; varying vec3 vN,vP; ${G.GLSL_FOG}
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float s=.62+.3*n.y+.24*dot(n,normalize(vec3(.6,.2,.7))); vec3 c=vC.rgb*(lit*s+dyn()*.8)+pow(max(dot(n,normalize(v+vec3(.3,1.,.4))),0.),40.)*.25; c=mix(c,vC.rgb,vC.a); gl_FragColor=vec4(${view ? 'c' : 'fogged(c)'},1.); }` });
  // pl: 수면(위쪽 방향 xyz, 높이 w). go: 물이 드나드는 정도(거품)
  const water = view => new T3.ShaderMaterial({ side: T3.DoubleSide, uniforms: { lit: { value: V(1, 1, 1) }, pl: { value: new T3.Vector4(0, 1, 0, 0) }, go: { value: 0 }, sz: { value: 1 }, ...G.shared }, vertexShader: VS, fragmentShader: `uniform vec3 lit; uniform vec4 pl; uniform float go,time,sz; varying vec3 vN,vP; ${G.GLSL_FOG}
    float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
    void main(){ vec3 v=normalize(cameraPosition-vW); float a=atan(vP.z,vP.x), h=dot(vW,pl.xyz)-pl.w; h+=sin(a*2.+time*3.1)*.006*sz+go*sin(a*3.-time*9.)*.012*sz; if(h>0.) discard;
      vec3 c; if(gl_FrontFacing){ vec3 n=normalize(vN); float f=1.-max(dot(n,v),0.); c=mix(vec3(.05,.45,.95),vec3(.16,.72,1.),clamp(1.+h/(sz*.5),0.,1.)); c+=vec3(.3,.35,.25)*pow(max(dot(n,normalize(v+vec3(-.5,.9,.2))),0.),14.); c=mix(c,vec3(.02,.3,.8),f*f*.55); c+=smoothstep(.03*sz,.0,-h)*vec3(.45,.35,.15);
        vec2 q=vec2(a*3.2,(vP.y/sz*9.-time*(1.2+go*5.))); vec2 i=floor(q), d=fract(q)-.5; float r=hs(i); d.x+=(r-.5)*.5; c+=step(1.-(.1+go*.5),fract(r*7.3))*smoothstep(.2,.1,length(d))*vec3(.45,.5,.4); }
      else c=vec3(.62,.93,1.)+.08*sin(vP.x/sz*40.+time*4.);
      c*=mix(vec3(1.),clamp(lit*.8+.25,.6,1.15),.6); gl_FragColor=vec4(${out(view)},1.); }` });
  // 통: 가장자리만 보이는 투명한 플라스틱. warn이 오르면 테두리가 빨갛게 깜빡인다
  const shell = view => new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lit: { value: V(1, 1, 1) }, warn: { value: 0 }, ...G.shared }, vertexShader: VS, fragmentShader: `uniform vec3 lit; uniform float warn; varying vec3 vN,vP; ${G.GLSL_FOG}
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float f=1.-abs(dot(n,v)), r=pow(f,2.2); vec3 c=mix(vec3(.5,.8,1.),vec3(.85,.96,1.),r); float g=pow(max(dot(n,normalize(v+vec3(-.9,.8,.1))),0.),60.)+.6*pow(max(dot(n,normalize(v+vec3(1.1,.3,.2))),0.),90.); c=mix(c,vec3(1.,.22,.12),warn*.85); c*=clamp(lit*.7+.35,.6,1.1); c+=g*.7;
      float a=clamp(.16+warn*.2+r*.72+g*.9,0.,.94); gl_FragColor=vec4(${out(view)},a); }` });

  // ---------- 급수대 ----------
  const W = [0.93, 0.95, 0.97], B = [0.07, 0.36, 0.82], N = [0.05, 0.2, 0.5], ST = [0.62, 0.66, 0.7], C = [0.12, 0.62, 1]; X.Y0 = 0.7; X.TALL = 0.95; const R = 0.29;
  const drop = s => { const q = new T3.Shape(); q.moveTo(0, 0.62 * s); q.bezierCurveTo(0.1 * s, 0.32 * s, 0.36 * s, 0.12 * s, 0.36 * s, -0.14 * s); q.absarc(0, -0.14 * s, 0.36 * s, 0, -Math.PI, true); q.bezierCurveTo(-0.36 * s, 0.12 * s, -0.1 * s, 0.32 * s, 0, 0.62 * s); return new T3.ShapeGeometry(q, 8); };
  let geo = null;
  function parts() {
    const cy = (a, b, h, y, n = 20) => new T3.CylinderGeometry(a, b, h, n).translate(0, y, 0), L = [[cy(0.37, 0.4, 0.07, 0.035), N], [cy(0.27, 0.31, 0.5, 0.32), W], [cy(0.285, 0.285, 0.07, 0.565), B], [cy(0.24, 0.27, 0.08, 0.64), W], [cy(0.13, 0.2, 0.12, 0.73), B]];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; L.push([drop(0.28).translate(0, 0.3, 0.313).rotateY(a), C, 0.75], [new T3.CircleGeometry(0.022, 10).scale(0.75, 1.3, 1).translate(-0.042, 0.262, 0.317).rotateY(a), [0.9, 1, 1], 0.8]); const k = a + Math.PI / 4; L.push([new T3.CylinderGeometry(0.022, 0.022, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0.5, 0.33).rotateY(k), ST], [new T3.CylinderGeometry(0.018, 0.022, 0.08, 8).translate(0, 0.47, 0.375).rotateY(k), ST], [new T3.BoxGeometry(0.09, 0.02, 0.03).translate(0, 0.535, 0.36).rotateY(k), C]); }
    geo = { base: merge(L), out: jug(R, X.TALL), in: jug(R, X.TALL, 24, 0.93) };
  }
  // 급수대 하나. set(남은 물 0~1, 흐르는 정도), light(밝기)
  X.stand = (at, k = 1) => {
    if (!geo) parts(); const o = new T3.Group(), wm = water(false), sm = shell(false), bm = solid(), w = new T3.Mesh(geo.in, wm), s = new T3.Mesh(geo.out, sm); w.position.y = s.position.y = X.Y0; s.renderOrder = 3; o.add(new T3.Mesh(geo.base, bm), w, s); o.position.set(...at);
    const q = { o, lv: 1, go: 0, set(lv, go, dt = 1) { q.lv += (lv - q.lv) * Math.min(1, dt * 14); q.go += (go - q.go) * Math.min(1, dt * 8); const sy = o.scale.y; w.visible = q.lv > 0.01; wm.uniforms.sz.value = 0.6 * sy; wm.uniforms.go.value = q.go; wm.uniforms.pl.value.w = at[1] + sy * (X.Y0 + X.TALL * (0.06 + 0.89 * q.lv)); }, light(l) { for (const m of [wm, sm, bm]) m.uniforms.lit.value.set(l[0] + 0.1, l[1] + 0.1, l[2] + 0.1); } };
    return q;
  };

  // ---------- 총에 달린 물통 ----------
  // 반지름, 길이, 자리, 기울기(총 기준). view가 false면 길에 놓인 총이다. 왼쪽으로 기울여 조준점 아래를 비워 둔다. cut: 구운 모델에서 뗄 자리. neck: 통과 총을 잇는 파란 목의 길이
  X.GUN = { pump: { r: 0.046, h: 0.157, at: [-0.011, 0.066, 0.05], rot: [0, 0, 0.46], cut: [-0.06, 0.045, -0.02, 0.06, 0.2, 0.2], neck: 0.034 }, rotary: { r: 0.046, h: 0.157, at: [-0.028, 0.088, 0.05], rot: [0, 0, 0.46] } };
  X.onGun = (a, id, view = true) => {
    const c = X.GUN[id], o = new T3.Group(), wm = water(view), sm = shell(view), w = new T3.Mesh(jug(c.r, c.h, 24, 0.9), wm), s = new T3.Mesh(jug(c.r, c.h, 24), sm); w.frustumCulled = s.frustumCulled = false; s.renderOrder = 3; o.add(w, s); o.position.set(...c.at); o.rotation.set(...c.rot); a.mesh.add(o); a.tip = tip(a.m.frames[0]); if (c.cut) strip(a, c.cut);
    const nm = c.neck && solid(view); if (nm) o.add(new T3.Mesh(merge([[new T3.CylinderGeometry(0.0125, 0.0145, c.neck + 0.014, 14).translate(0, 0.007 - c.neck / 2, 0), B]]), nm));
    const up = V(0, 1, 0), ax = V(0, 1, 0), m = V(0, 0, 0), q = { o, lv: 1, go: 0, wm, sm, light(l) { wm.uniforms.lit.value.set(...l); sm.uniforms.lit.value.set(...l); if (nm) nm.uniforms.lit.value.set(...l); }, set(lv, go, warn, sx, sz, dt) {
      q.lv += (lv - q.lv) * Math.min(1, dt * 12); q.go += (go - q.go) * Math.min(1, dt * 9); o.updateWorldMatrix(true, false); const k = a.mesh.scale.y; up.set(sx, 1, sz).normalize(); ax.set(0, 1, 0).transformDirection(o.matrixWorld); m.set(0, c.h * 0.56, 0).applyMatrix4(o.matrixWorld);
      const d = Math.abs(ax.dot(up)), e = (d * c.h * 0.4 + Math.sqrt(Math.max(0, 1 - d * d)) * c.r * 0.9) * k; w.visible = q.lv > 0.012; wm.uniforms.pl.value.set(up.x, up.y, up.z, m.dot(up) + (q.lv * 2 - 1) * e); wm.uniforms.sz.value = c.h * k; wm.uniforms.go.value = q.go; sm.uniforms.warn.value = warn; } };
    return q;
  };
  // 바닥난 총 끝에서 떨어지는 방울. 총과 같은 화면에 그려 총 몸통에 가리지 않고, 살짝 솟았다가 양옆으로 떨어진다
  let drops = [], dn = 0;
  X.drops = scene => { const g = merge([[new T3.SphereGeometry(1, 12, 9), C]]), m = new T3.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec4 vC; varying vec3 vW,vN,vP; varying float vD; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float f=1.-max(dot(n,v),0.); vec3 c=mix(vec3(.2,.7,1.),vec3(.04,.4,.9),smoothstep(.3,.75,f)); c=mix(c,vec3(.72,.95,1.),smoothstep(.78,1.,f)); c+=smoothstep(.9,.96,dot(n,normalize(v+vec3(-.6,.8,.1)))); gl_FragColor=vec4(c,1.); }' }); drops = Array.from({ length: 20 }, () => { const o = new T3.Mesh(g, m), q = { o, t: 0, vx: 0, vy: 0, vz: 0 }; o.visible = false; o.frustumCulled = false; scene.add(o); return q; }); };
  X.leak = (a, n = 2) => { for (; n--;) { const q = drops[dn++ % drops.length], r = Math.random, s = dn % 2 ? 1 : -1; q.t = 0.5; q.r = 0.006 + r() * 0.006; a.mesh.updateMatrixWorld(); a.mesh.localToWorld(q.o.position.copy(a.tip)); q.vx = s * (0.12 + r() * 0.35); q.vy = 0.45 + r() * 0.5; q.vz = -r() * 0.3; q.o.visible = true; } };
  X.leaking = () => drops.filter(q => q.t > 0);
  X.leakStep = dt => { for (const q of drops) if (q.t > 0) { q.t -= dt; q.vy -= 4.5 * dt; const p = q.o.position; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; const k = 1 + Math.min(0.9, Math.abs(q.vy) * 0.6); q.o.scale.set(q.r / Math.sqrt(k), q.r * k, q.r / Math.sqrt(k)); q.o.rotation.z = Math.atan2(-q.vx, Math.abs(q.vy) + 0.2) * Math.sign(q.vy); q.o.visible = q.t > 0; } };
  // 총 끝: 가장 앞쪽 점들의 가운데
  function tip(p) { let z = 9, n = 0; const t = V(0, 0, 0); for (let i = 2; i < p.length; i += 3) z = Math.min(z, p[i]); for (let i = 0; i < p.length; i += 3) if (p[i + 2] < z + 0.03) { t.x += p[i]; t.y += p[i + 1]; n++; } return t.set(t.x / n, t.y / n, z); }
  // 구운 총 모델에 붙어 있던 불투명한 통을 뗀다(상자 안의 면)
  function strip(a, [x0, y0, z0, x1, y1, z1]) { const m = a.m, p = m.frames[0], ix = m.idx, k = []; const inn = i => p[i * 3] > x0 && p[i * 3] < x1 && p[i * 3 + 1] > y0 && p[i * 3 + 1] < y1 && p[i * 3 + 2] > z0 && p[i * 3 + 2] < z1; for (let i = 0; i < ix.length; i += 3) if (!(inn(ix[i]) && inn(ix[i + 1]) && inn(ix[i + 2]))) k.push(ix[i], ix[i + 1], ix[i + 2]); a.mesh.geometry.setIndex(k); }
})();
