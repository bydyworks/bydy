// 앞으로 나아가는 단계(지도에 G.ROAD가 있을 때). 길목마다 연기 장막이 막고, 그 길목의 비둘기를 거의 다 끄면 걷힌다.
// 뒤에서는 연기 벽이 밀려와서 오래 머물 수 없다. 역 입구를 막은 보스를 끄면 그 자리에서 단계가 끝난다(DY 결정 2027-01-02: 역까지 걸어가지 않는다)
// G.ROAD.clock(초)이 있으면 막차 시계 단계다. 길목 장막과 연기 벽이 없고, 다 끄지 않아도 지나갈 수 있다. 비둘기를 끄면 시간이 늘고, 역 앞 보스에 닿으면 시계가 멈춘다. 이 단계는 보스를 끈 뒤 입구로 내려가야 끝난다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, R = Math.random, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 연기 벽: 처음 기다리는 시간, 빠르기(m/초), 가장 멀리 뒤처지는 거리, 닫힌 장막 앞에 남겨 두는 자리, 그 안에서 1초에 깎이는 목숨, 장막이 걷히는 남은 마릿수
  const WALL = { wait: 7, v: 1, back: 24, room: 9, dps: 14 }, LEFT = 1;
  const TIME = { kill: 2, max: 75, late: 15, far: 24 };
  const X = G.road = { on: false, clock: 0, i: 0, wall: 999, open: [], t: 0 }; let c = null, D = null, veils = [], front = null, told = 0, hurtT = 0, killed = 0;

  const sheet = (w, h, col) => {
    const m = new T3.Mesh(new T3.PlaneGeometry(w, h).translate(0, h / 2, 0), new T3.ShaderMaterial({ uniforms: { a: { value: 1 }, s: { value: new T3.Vector2(w, h) }, col: { value: new T3.Color(...col) }, k: { value: R() * 9 }, ...G.shared }, transparent: true, depthWrite: false, side: T3.DoubleSide,
      vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vD; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }',
      fragmentShader: `varying vec2 vU; uniform float a,time,k; uniform vec2 s; uniform vec3 col; ${G.GLSL_FOG}
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
        void main(){ vec2 p=vU*s*.55+vec2(k,-time*.45); float q=n(p)*.55+n(p*2.1+vec2(time*.3,0.))*.3+n(p*4.3-vec2(time*.5,0.))*.15; float top=smoothstep(1.,.45,vU.y+(.5-q)*.7), low=.75+.25*smoothstep(0.,.2,vU.y); float ed=min(vU.x,1.-vU.x)*s.x+(q-.5)*1.1, ft=vU.y*s.y+(q-.5)*.5; float al=clamp(top*low*(.62+q*.75),0.,1.)*a*smoothstep(0.,.9,ed)*smoothstep(-.1,.3,ft); vec3 c=col*(.62+q*.62); gl_FragColor=vec4(fogged(c),al); }` }));
    m.renderOrder = 6; m.frustumCulled = false; return m;
  };
  X.reset = (ctx) => {
    for (const v of veils) for (const m of v.m) m.removeFromParent(); veils = []; if (front) front.removeFromParent(); front = null; $('road').classList.add('hidden'); X.on = !!G.ROAD; if (!X.on) return;
    c = ctx; D = G.ROAD; X.i = 0; X.t = 0; X.wall = G.START.z + 12; X.open = D.gates.map(() => false); told = 0; hurtT = 0;
    X.clock = D.clock || 0; killed = c.S.killed; const E = D.ends || ['집', '역']; $('roadA').textContent = E[0]; $('roadZ').textContent = E[1]; $('road').classList.toggle('clk', !!D.clock); $('road').classList.remove('late');
    veils = [...(D.clock ? [] : D.gates.map(([z, a, b]) => ({ z, a, b }))), { z: D.in[2] + 1.5, a: D.in[0] - 0.4, b: D.in[1] + 0.4 }].map(v => { v.k = 1; v.m = [0, 0.5].map(o => { const m = sheet(v.b - v.a + 1.4, 4.4, [0.86, 0.76, 0.6]); m.position.set((v.a + v.b) / 2, 0, v.z - o); G.scene.add(m); return m; }); return v; });
    front = new T3.Group(); if (D.clock) X.wall = 999; else for (const [o, h] of [[0, 6], [1.6, 7.5], [3.4, 9]]) { const m = sheet(G.SIZE[0], h, [0.6, 0.6, 0.57]); m.position.set(G.SIZE[0] / 2, 0, o); front.add(m); } G.scene.add(front); front.position.z = X.wall;
    $('road').classList.remove('hidden'); $('roadG').replaceChildren(...D.gates.map(([z]) => { const i = document.createElement('i'); i.style.left = pct(z) + '%'; return i; })); draw();
  };
  X.clear = () => { X.on = false; for (const v of veils) for (const m of v.m) m.visible = false; if (front) front.visible = false; $('road').classList.add('hidden'); };
  const pct = z => clamp((G.START.z - z) / (G.START.z - D.goal[2]) * 100, 0, 100);
  function draw() { $('roadS').style.width = (D.clock ? 0 : pct(X.wall)) + '%'; $('roadP').style.left = pct(c.P.z) + '%'; $('roadG').childNodes.forEach((n, i) => n.className = X.open[i] ? 'open' : ''); }
  // 지금 있는 길목의 범위 [앞 z, 뒤 z]. 소화전과 줍는 물건은 이 안에만 나온다
  X.span = () => [X.i < D.gates.length ? D.gates[X.i][0] + 1 : 3, Math.min(X.i ? D.gates[X.i - 1][0] : G.START.z + 3, X.wall) - 1]; X.inside = z => { if (!X.on) return true; const [a, b] = X.span(); return z > a && z < b; };
  // 다음에 갈 곳: 열린 길목. 막차 시계 단계는 보스 뒤의 역 입구도
  X.goal = () => { if (!X.on) return null; if (G.end.on) return D.clock ? D.goal : null; if (D.clock) return X.i < D.gates.length ? [22, 0, D.gates[X.i][0] - 1] : null; const k = D.gates[X.i]; return k && X.open[X.i] ? [(k[1] + k[2]) / 2, 0, k[0] - 1] : null; };
  // 보스를 끈 뒤 걸어서 내려가야 끝나는 단계인데 아직 안 내려갔나
  X.far = () => { if (!X.on || !D.clock) return false; const P = c.P; return !(P.x > D.in[0] && P.x < D.in[1] && P.z < D.in[2]); };
  // 막차 시계
  const say = () => { const s = Math.ceil(X.clock); $('roadZ').textContent = '막차 ' + (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
  function tick(dt, k, n, end) {
    const P = c.P, d = c.S.killed - killed; killed = c.S.killed;
    if (k && P.z < k[0]) { X.i++; X.t = 0; X.open[X.i - 1] = true; c.shed(P.z + TIME.far); c.next(D.names[X.i]); if (X.i === n) { $('road').classList.remove('late'); G.audio.play('chime'); c.toast('막차를 붙잡았다!', 'good', 2.4); $('roadZ').textContent = '막차 도착'; } }
    if (X.i < n && !end) {
      const t0 = X.clock; if (d > 0) X.clock = Math.min(TIME.max, X.clock + d * TIME.kill); X.clock = Math.max(0, X.clock - dt); say(); $('road').classList.toggle('late', X.clock < TIME.late);
      if (t0 > TIME.late && X.clock <= TIME.late) { G.audio.play('hurry'); c.toast('막차가 곧 떠난다! 달려라', 'bad', 2.2); } if (X.clock < TIME.late && Math.ceil(t0) !== Math.ceil(X.clock)) G.audio.play('tick'); if (X.t > 4 && told < 1) { told = 1; c.hint('비둘기를 끄면 시간이 +' + TIME.kill + '초'); }
      if (X.clock <= 0) return c.late();
    }
    const v = veils[0]; v.k = clamp(v.k + (end ? -1 : 1) * dt * 0.9, 0, 1); for (const m of v.m) { m.visible = v.k > 0.01; m.material.uniforms.a.value = v.k; } if (!end && P.x > v.a - 0.3 && P.x < v.b + 0.3 && P.z < v.z + 0.75 && P.z > v.z - 1.2 && P.y < 3) { P.z = v.z + 0.75; P.vz = Math.max(0, P.vz); if (P.vz < 0.1) c.hint('보스를 꺼야 들어갈 수 있다'); }
    draw(); $('road').classList.toggle('hidden', X.i >= n && !end && X.t > 3);
  }
  X.step = (dt, rest) => {
    if (!X.on) return; if (rest) { const v = veils[0]; if (c.P.z < v.z + 0.75) c.P.z = v.z + 0.75; return; }   // 연습하는 동안에는 연기 벽이 오지 않는다
    const P = c.P, n = D.gates.length, end = G.end.on; X.t += dt; const k = D.gates[X.i], left = c.left(); if (D.clock) return tick(dt, k, n, end);
    // 장막: 거의 다 끄면 걷히고, 지나가면 다음 길목이 시작된다
    if (k && !X.open[X.i] && X.t > 1.5 && left <= LEFT) { X.open[X.i] = true; G.audio.play('fan'); c.toast('길이 열렸다! 앞으로', 'good', 2); for (let i = 0; i < 26; i++) FX.smoke(k[1] + R() * (k[2] - k[1]), R() * 3, k[0] + R() - 0.5, 4, 0.4); }
    if (k && X.open[X.i] && P.z < k[0] - 1.6) { X.i++; X.t = 0; c.next(D.names[X.i]); }
    veils.forEach((v, i) => { const shut = i < n ? !X.open[i] : !end; v.k = clamp(v.k + (shut ? 1 : -1) * dt * 0.9, 0, 1); const near = i === X.i && i < n ? 0.72 + 0.28 * Math.min(1, left / 5) : 1; for (const m of v.m) { m.visible = v.k > 0.01; m.material.uniforms.a.value = v.k * near; }
      if (shut && P.x > v.a - 0.3 && P.x < v.b + 0.3 && P.z < v.z + 0.75 && P.z > v.z - 1.2) { P.z = v.z + 0.75; P.vz = Math.max(0, P.vz); if (P.vz < 0.1) c.hint(i < n ? '연기 장막! 비둘기를 꺼야 걷힌다' : '보스부터 꺼야 한다'); } });
    // 연기 벽
    if (end) { front.position.z += dt * 9; for (const m of front.children) m.material.uniforms.a.value = Math.max(0, m.material.uniforms.a.value - dt * 0.5); X.wall += dt * 9; }
    else {
      const stopAt = X.i < n ? (X.open[X.i] ? -99 : k[0] + WALL.room) : D.arena + 0.5; if (X.t > WALL.wait || X.i) X.wall = Math.max(Math.min(X.wall, stopAt > X.wall ? X.wall : stopAt), X.wall - WALL.v * dt); if (P.z + WALL.back < X.wall) X.wall = Math.max(P.z + WALL.back, stopAt); front.position.z = X.wall;
      for (const e of G.enemies()) if (e.z > X.wall && !e.alert && !e.legal) e.alert = true;   // 연기 속에 숨어 있지 못하게 쫓아 나온다
      const d = P.z - X.wall; if (d > 0) { c.breath(WALL.dps * dt); hurtT -= dt; if (hurtT < 0) { hurtT = 2.6; c.toast('연기에 먹혔다! 앞으로 달려라', 'bad', 1.6); } } else if (d > -5 && told < 1) { told = 1; c.toast('뒤에서 연기가 밀려온다!', 'bad', 2.2); }
      if (Math.abs(d) < 26) for (let i = 0; i < 2; i++) if (R() < dt * 30) FX.p(P.x + (R() - 0.5) * 18, R() * 2.6, X.wall + R() * 1.5, (R() - 0.5) * 0.5, 0.35, -1.5, 1.7, 1, 0.7, 0.7, 0.66, 0.4, 1, -0.05, 1.3);
      G.shared.fogD.value += clamp(d + 1, 0, 3) * 0.09;
    }
    draw(); $('road').classList.toggle('hidden', X.i >= n && !end);
  };
})();
