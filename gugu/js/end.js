// 단계의 끝: 보스가 꺼진 자리에서 물결이 퍼지며 남은 담배가 차례로 꺼지고, 연기가 걷히고, 해가 들고, 음악이 밝아진다.
// 그동안에도 둘러볼 수 있고 다치지 않는다. 다 끝나면 done()을 부른다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, R = Math.random, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // DAY: 끝나면 하늘까지 바뀌는 단계. IN: 지붕이 있어 하늘이 안 보이는 단계
  const DAY = { roof: 'day', plant: 'day', road: 'day' }, IN = { sub: 1, den: 1, office: 1 }, GREY = new T3.Color(), CLEAR = new T3.Color();
  const X = G.end = { on: false, t: 0, mk: 0 }; let from = null, bow = null, st = null, day = false, fog0 = new T3.Color();

  // 탁한 정도 mk: 물결이 갈수록 0에서 1(보스)로, 끝나면 -1(맑음)로 간다. 너구리굴은 제 안개를 따로 쓴다
  X.reset = s => { st = s; X.on = false; X.mk = 1.5; day = false; from = null; fog0.set(s.fog); if (bow) bow.visible = false; $('sun').className = ''; $('word').className = ''; G.audio.bright(false); };
  X.air = (dt, want) => {
    if (!st) return; if (X.on) want = -1; X.mk += clamp(want - X.mk, -dt * (X.on ? 0.75 : 0.13), dt * 0.12); if (st.den && !st.open) return;
    const m = X.mk, k = Math.max(0, m), c = Math.max(0, -m), S = G.shared, l = (fog0.r + fog0.g + fog0.b) / 3, g = Math.max(0.07, l); S.fogD.value = st.dens * (1 - 0.8 * c) + Math.max(0.012, 0.03 - st.dens * 0.5) * k; S.gain.value = (1 - 0.12 * k) * (1 + (day ? 0.32 : 0.2) * c);
    S.fogC.value.copy(day ? CLEAR.set(0xb7d3e4) : fog0).lerp(GREY.setRGB(g * 1.02, g, g * 0.92), 0.7 * Math.min(1, k));
  };
  // 거리에 떠다니는 담배 연기. 단계에 막 들어섰을 때 가장 짙다
  X.haze = P => { if (X.mk < 0.1 || R() > X.mk * 0.3) return; const a = R() * 6.283, q = 3 + R() * 9, x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q, y = G.world.floorAt(x, z); if (y < -3) return; FX.p(x, y + 0.3 + R() * 2.2, z, R() - 0.5, 0.06, R() - 0.5, 3.4, 1.5, 0.74, 0.73, 0.7, 0.13 + 0.06 * X.mk, 1, 0, 0.55); };
  X.start = (c, e) => {
    if (X.on) return; X.on = true; X.t = 0; X.c = c; from = [e.x, e.y, e.z]; X.long = c.last; X.sky = X.birds = X.said = false; if (!G.crowd.on) X.mk = Math.max(X.mk, 0.6);
    for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283, v = 7 + R() * 7; FX.p(e.x, e.y + 0.5 + R(), e.z, Math.sin(a) * v, 1.5 + R() * 4, Math.cos(a) * v, 0.9 + R() * 0.5, 0.05 + R() * 0.07, 0.75, 0.95, 1, 0.95, 0, 9); } G.audio.play('bomb');
  };
  const RIM = 11;   // 물결이 퍼지는 빠르기(m/초)
  X.step = raw => {
    if (!X.on) return; const c = X.c, P = c.P, t0 = X.t; X.t += raw; const t = X.t, on = v => t0 < v && t >= v, r = Math.max(0, t - 0.5) * RIM;
    // 바닥을 훑고 나가는 물결과 밀려나는 연기
    if (t > 0.5 && r < 34) for (let i = 0; i < 7; i++) {
      const a = R() * 6.283, sx = Math.sin(a), sz = Math.cos(a), x = from[0] + sx * r, z = from[2] + sz * r; if (x < 1 || z < 1 || x > G.SIZE[0] - 1 || z > G.SIZE[1] - 1) continue; const y = G.world.floorAt(x, z, from[1] + 2); if (y < -3) continue;
      if (i < 5) FX.p(x, y + 0.1, z, sx * 5, 2 + R() * 2.5, sz * 5, 0.5, 0.06 + R() * 0.06, 0.8, 0.96, 1, 0.9, 0, 11); else FX.p(x, y + 0.6 + R() * 1.6, z, sx * 9, 0.8, sz * 9, 1.1, 0.7, 0.86, 0.86, 0.84, 0.3, 1, -0.3, 1.6);
    }
    for (const e of c.foes()) if (Math.hypot(e.x - from[0], e.z - from[2]) < r || t > 2.6) c.douse(e, from);
    if (on(1.1)) { $('sun').className = IN[st.map] ? 'on in' : 'on'; if (DAY[st.map]) { day = true; c.sky(DAY[st.map]); } G.audio.play('win'); G.audio.bright(true); if (!IN[st.map]) rainbow(P); }
    if (on(1.5)) { $('word').textContent = 'CLEAR!'; $('word').className = 'on'; }
    if (bow && bow.visible) bow.material.uniforms.a.value = clamp((t - 1.6) / 1.6, 0, 1);
    if (t > 1.4 && (t * 4 | 0) !== (t0 * 4 | 0) && t < (X.long ? 6 : 3.4)) { const a = P.yaw + Math.PI + (R() - 0.5) * 1.5, d = 7 + R() * 9; c.bird(P.x + Math.sin(a) * d, P.y + (IN[st.map] ? 0.4 : 0.5 + R() * 3), P.z + Math.cos(a) * d, a); if (R() < 0.4) G.audio.play('wings'); }
    if (day) for (const o of c.decor) if (o.visible) o.position.y -= raw * 7;   // 거대한 담배들이 가라앉는다
    if (t > (X.long ? 7 : 4.8) && !c.foes().length) { $('word').className = ''; if (c.hold()) return; const f = c.done; X.c = null; X.on = false; X.mk = Math.min(X.mk, -0.9); f(); }
  };
  // 결과 화면 뒤: 서 있던 자리에서 맑아진 거리를 천천히 둘러본다
  X.idle = raw => { if (X.mk < 0) { X.on = true; X.air(raw, -1); X.on = false; } };
  // 뿌린 물에 뜨는 무지개: 보고 있는 쪽 하늘에 건다. 건물 뒤로는 가려진다
  X.bow = (P, a) => { rainbow(P); bow.material.uniforms.a.value = a; };
  function rainbow(P) {
    if (!bow) {
      bow = new T3.Mesh(new T3.RingGeometry(34, 41, 64, 1, 0, Math.PI), new T3.ShaderMaterial({ uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec3 vP; uniform float a; void main(){ float k=(length(vP.xy)-34.)/7.; vec3 c=clamp(abs(mod(k*-.78+.78+vec3(0.,4.,2.)/6.,1.)*6.-3.)-1.,0.,1.); float e=smoothstep(0.,.18,k)*smoothstep(1.,.82,k), g=smoothstep(3.,16.,vP.y); gl_FragColor=vec4(c,e*g*a*.42); }' }));
      bow.frustumCulled = false; bow.renderOrder = -5; G.scene.add(bow);
    }
    bow.visible = true; bow.material.uniforms.a.value = 0; const a = P.yaw; bow.position.set(P.x - Math.sin(a) * 66, -6, P.z - Math.cos(a) * 66); bow.rotation.y = a;
  }
})();
