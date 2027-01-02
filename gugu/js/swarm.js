// 구구 소굴 떼(보너스 단계): 좁은 방에서 대걸레로 백 마리를 쓸어버린다. 방과 문은 level9.js의 G.SWARM, 세는 것과 연기는 game.js의 "구구 소굴"
// 재미는 셋이다. 대걸레를 누르고 있으면 계속 휘둘러 둘레를 한꺼번에 쓸고(네 번째는 한 바퀴), 날아간 놈이 뒤엣놈을 쓰러뜨리고(볼링), 많이 끌수록 물폭탄이 찬다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, W = G.world, R = Math.random, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), $ = id => document.getElementById(id);
  // 이 방의 대걸레. cos: 얼마나 옆까지 닿나(-1은 한 바퀴), cd: 다음에 휘두르기까지, time: 화면에서 휘두르는 시간
  const MOP = { dmg: 125, range: 3, cos: -0.15, knock: 12, hit: 0.09, cd: 0.36, time: 0.34, reach: 1.8 }, SPIN = { dmg: 190, range: 3.8, cos: -1, knock: 15, hit: 0.1, cd: 0.52, time: 0.44, reach: 1.8, spin: true };
  // OPEN: 몇 마리를 끄면 몇 번째 문이 터지나. boss: 두목이 나오는 때. cap: 한꺼번에 나와 있는 수(처음, 가장 많을 때). gap: 나오는 사이(초). pow: 물폭탄 하나가 차는 수. water: 하나 끌 때마다 총에 차는 물(이 방에서는 소화전을 찾으러 가지 않는다), drop: 몇 마리 끌 때마다 소화기나 물폭탄이 떨어지나. bombs: 이 방에서 들 수 있는 물폭탄 수, blast: 터지는 반지름, can: 소화기가 퍼지는 각도(반쪽)
  const RULE = { first: 14, open: [0, 20, 40, 58], boss: 88, cap: [25, 30], gap: 0.14, rush: 0.07, pow: 16, bowl: 20, water: 4, drop: 7, bombs: 4, blast: 5.8, can: 0.72 };
  const X = G.swarm = { on: false, rule: RULE, n: 0, bowls: 0, swings: 0, pow: 0 }; let c = null, D = null, doors = [], arc = null, t = 0, lastSwing = 9, gz = '', told = false, best = 0, tip = 0, held = 0;

  // ---------- 문 ----------
  function paintDoor() {
    const v = document.createElement('canvas'); v.width = 32; v.height = 64; const x = v.getContext('2d'); x.fillStyle = '#5b3c22'; x.fillRect(0, 0, 32, 64); for (let i = 0; i < 90; i++) { x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,200,140,.07)'; x.fillRect(R() * 32 | 0, R() * 64 | 0, 1, 3 + R() * 9); }
    x.fillStyle = '#38220f'; x.fillRect(0, 0, 32, 2); x.fillRect(0, 62, 32, 2); x.fillRect(0, 0, 2, 64); x.fillRect(30, 0, 2, 64); x.fillRect(5, 38, 22, 20); x.fillStyle = '#4b301a'; x.fillRect(7, 40, 18, 16); x.fillStyle = '#22140a'; x.fillRect(5, 7, 22, 26);
    const q = x.createLinearGradient(0, 8, 0, 32); q.addColorStop(0, '#ffb257'); q.addColorStop(1, '#a04a14'); x.fillStyle = q; x.fillRect(7, 9, 18, 22); x.fillStyle = 'rgba(40,18,6,.55)'; for (let i = 0; i < 3; i++) x.fillRect(9 + i * 5, 16 + (i * 5) % 4, 4, 15); x.fillStyle = '#e8d8a0'; x.fillRect(26, 34, 3, 5);
    const k = new T3.CanvasTexture(v); k.magFilter = T3.NearestFilter; k.colorSpace = T3.NoColorSpace; return k;
  }
  function build() {
    const m = G.MAPS.den, map = paintDoor(), face = G.fogMat(new T3.MeshBasicMaterial({ map })), edge = G.fogMat(new T3.MeshBasicMaterial({ color: 0x38220f }));
    doors = m.SWARM.doors.map(q => {
      const g = new T3.Group(); g.position.set(q.x - q.dx * 0.09, 0, q.z - q.dz * 0.09); g.rotation.y = Math.atan2(q.dx, q.dz);
      const leaf = [-1, 1].map(s => { const p = new T3.Group(), o = new T3.Mesh(new T3.BoxGeometry(q.w, q.h, 0.08), [edge, edge, edge, edge, face, face]); o.position.set(-s * q.w / 2, q.h / 2, 0); if (s > 0) o.scale.x = -1; p.position.x = s * q.w; p.add(o); g.add(p); return p; });
      m.group.add(g); return { ...q, g, leaf, st: 'shut', t: 0, a: 0, v: 0, out: 0 };
    });
  }
  const set = d => { d.leaf[0].rotation.y = -d.a; d.leaf[1].rotation.y = d.a; };
  const loud = (d, ...a) => { G.audio.must = true; G.audio.at(d.x, d.z, ...a); G.audio.must = false; };   // 문소리는 떼가 온다는 신호라 꼭 들려야 한다
  const dust = (d, n, v) => { for (let i = 0; i < n; i++) { const s = (R() * 2 - 1) * d.w, y = R() * d.h; FX.p(d.x + d.dz * s, y, d.z + d.dx * s, d.dx * v * R() + (R() - 0.5) * 2, 0.3 + R(), d.dz * v * R() + (R() - 0.5) * 2, 0.9 + R() * 0.7, 0.5 + R() * 0.5, 0.78, 0.74, 0.68, 0.5, 1, 0, 1.2); } };
  function stepDoor(d, dt) {
    if (d.st === 'knock') {
      const n0 = d.t / 0.3 | 0; d.t += dt; if ((d.t / 0.3 | 0) !== n0 || d.t === dt) { loud(d, 'bonk', 1.1); dust(d, 4, 1.5); c.shake(0.25); } const k = Math.sin(d.t * 46) * 0.05 * Math.exp(-((d.t % 0.3) * 9)); d.a = Math.abs(k); d.g.position.y = 0; set(d);
      if (d.t > 0.95) { d.st = 'open'; d.t = 0; d.v = 26; d.out = d.n; W.door(d.k, false); loud(d, 'burst2', 1.2); loud(d, 'clang', 0.8); dust(d, 26, 9); c.shake(0.85); c.buzz([50, 20, 70]); c.pop(d.x + d.dx * 0.4, 2, d.z + d.dz * 0.4, '쾅!'); }
    } else if (d.st === 'open') { d.t += dt; const s = Math.min(dt, 0.033); d.v += (-(d.a - 2.86) * 90 - d.v * 9) * s; d.a = Math.max(0, d.a + d.v * s); if (d.a > 2.98) { d.a = 2.98; d.v *= -0.35; } set(d); }
  }
  function knock(i, n) { const d = doors[i]; if (!d || d.st !== 'shut') return; d.st = 'knock'; d.t = 0; d.n = n; }

  // ---------- 대걸레가 지나간 자리에 도는 물살 ----------
  function sheet() {
    // 안쪽 물살, 바깥 물살, 그 끝에서 위로 말려 오르는 물결: 세 줄을 이어 붙인 부채꼴
    const RING = [[0.42, 0, 0], [1, 0, 0.6], [1.1, 0.2, 1]], mk = half => { const N = 44, p = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = -half + 2 * half * i / N; for (const [r, y, v] of RING) { p.push(Math.sin(a) * r, y, -Math.cos(a) * r); uv.push(i / N, v); } } for (let i = 0; i < N; i++) for (const q of [0, 1]) { const k = i * 3 + q; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
    const mat = new T3.ShaderMaterial({ uniforms: { k: { value: 0 }, f: { value: 0 } }, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: 'varying vec2 vU; uniform float f; void main(){ vU=uv; vec3 p=position; p.y+=sin(uv.x*17.+f*26.)*.02*uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'varying vec2 vU; uniform float k,f; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1.,0.)),q.x),mix(h(i+vec2(0.,1.)),h(i+1.),q.x),q.y); } void main(){ float d=k*1.55-vU.x; float b=smoothstep(0.,.03,d)*(1.-smoothstep(.16,.72,d)); float s=n(vec2(vU.x*26.-f*9.,vU.y*7.+f*5.))*.6+n(vec2(vU.x*60.-f*16.,vU.y*15.))*.4; float e=smoothstep(0.,.45,vU.y); float top=1.-smoothstep(.72,1.,vU.y+(.5-s)*.35); float rim=smoothstep(.5,.66,vU.y)*(1.-smoothstep(.74,.95,vU.y)), lead=1.-smoothstep(0.,.16,d); float a=b*e*top*(.35+.7*smoothstep(.3,.7,s)+.5*rim+.5*lead)*(1.-k*k*.8); if(a<.02) discard; vec3 c=mix(vec3(.16,.6,.98),vec3(.62,.92,1.),smoothstep(.3,.75,s)); c=mix(c,vec3(1.),clamp(rim*.75*s*1.5+lead*.6,0.,.95)); gl_FragColor=vec4(c,min(a,.95)); }' });
    arc = new T3.Group(); arc.half = [Math.acos(MOP.cos) * 0.98, Math.PI]; arc.m = arc.half.map(h => { const o = new T3.Mesh(mk(h), mat); o.frustumCulled = false; o.renderOrder = 7; arc.add(o); return o; }); arc.mat = mat; arc.visible = false; G.scene.add(arc);
  }
  function stepArc(dt) {
    if (!arc || !arc.visible) return; arc.t += dt; const k = arc.t / (arc.spin ? 0.42 : 0.32); if (k >= 1) { arc.visible = false; return; } const P = c.P, h = arc.half[+arc.spin], a = arc.yaw + arc.dir * (-h + 2 * h * Math.min(1, k * 1.25)), r = arc.r; arc.position.set(P.x, P.y + 1.02, P.z); arc.mat.uniforms.k.value = k; arc.mat.uniforms.f.value = arc.t;
    for (arc.n = Math.min(4, (arc.n || 0) + dt * 110); arc.n >= 1; arc.n--) { const q = r * (0.6 + R() * 0.45); FX.p(P.x - Math.sin(a) * q, P.y + 0.9 + R() * 0.4, P.z - Math.cos(a) * q, -Math.sin(a) * 5 + (R() - 0.5) * 3, 1.5 + R() * 2.5, -Math.cos(a) * 5 + (R() - 0.5) * 3, 0.4, 0.045 + R() * 0.05, 0.75, 0.94, 1, 0.95, 0, 11); }
  }
  // 한 번 휘두를 때마다 좌우가 바뀌고, 이어서 네 번째는 한 바퀴 돈다
  X.swing = () => {
    X.n = lastSwing < 0.75 ? X.n + 1 : 0; lastSwing = 0; X.swings++; const spin = X.n % 4 === 3, m = X.mopC = spin ? SPIN : MOP, dir = X.n & 1 ? -1 : 1; X.dir = dir; if (!arc) sheet(); arc.visible = true; arc.t = 0; arc.spin = spin; arc.dir = dir; arc.yaw = c.P.yaw; arc.r = m.range; arc.m[0].visible = !spin; arc.m[1].visible = spin; arc.rotation.set(0, c.P.yaw, 0); arc.scale.set(m.range * -dir, 1, m.range); arc.m.forEach(o => { o.rotation.z = 0.2; }); return m;
  };
  // 한 번에 여럿을 쓸었을 때
  // 돌려주는 값은 잠깐 느려지는 시간(초): 많이 쓸수록 날아가는 모습이 오래 보인다
  X.hits = n => { best = Math.max(best, n); if (n > 3) c.cheer(n + '마리!'); return n > 5 ? 0.2 : n > 2 ? 0.1 : 0; };

  // ---------- 날아가고, 뒤엣놈을 쓰러뜨리고 ----------
  // 꺼진 놈은 멀리 날아간다. 대걸레에 맞으면 더 세게
  X.fly = (e, dx, dz, k, mop) => { const f = e.T.boss ? 6 : clamp(k * (mop ? 0.8 : 1.1), 6, 10) * (0.8 + R() * 0.4), a = Math.atan2(dx, dz) + (R() - 0.5) * 0.5; e.vx = Math.sin(a) * f; e.vz = Math.cos(a) * f; e.vy = e.T.boss ? 4 : 4.2 + R() * 2.4; e.bn = 0; e.bg = e.bg || 0; e.spin = (R() < 0.5 ? -1 : 1) * (7 + R() * 8); };
  X.bowl = e => {
    if (e.t > 0.45 || e.bn > 1 || e.bg > 1) return; const v = Math.hypot(e.vx, e.vz); if (v < 4.5) return;
    for (const o of c.foes()) { const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz); if (d > e.r + o.r + 0.4 || Math.abs(o.y - e.y) > 1.5 || o.T.boss || o.st === 'drop') continue; e.bn++; o.bg = e.bg + 1; X.bowls++; c.hurt(o, RULE.bowl, e.vx / v, 0, e.vz / v, 8, o.x, o.y + 1, o.z, false, false, true); e.vx *= 0.75; e.vz *= 0.75; G.audio.at(o.x, o.z, 'bonk', 0.7); if (o.st !== 'dead') { o.st = 'hit'; o.t = 0; o.stun = 0.45; } if (e.bn > 1) return; }
  };
  // 많이 끌수록 물폭탄이 찬다. 그리고 꺼진 자리에 소화기와 물폭탄이 번갈아 떨어진다(2027-01-02 DY: "소화기랑 물폭탄 자주 나오게, 싹쓸이하는 쾌감")
  X.kill = e => { X.pow = Math.min(1, X.pow + 1 / RULE.pow); fillPow(); if (++X.due >= RULE.drop && e && !e.T.boss) drop(e); };
  function drop(e) {
    const P = c.P, ext = !c.S.owned[2] || c.S.left[2] < 70, far = q => !q || Math.hypot(q[0] - P.x, q[1] - P.z) > 5, E = c.ext(), B = c.bomb(), ok = { ext: ext && far(E && [E.at[0], E.at[2]]), bomb: c.S.bomb < RULE.bombs && far(B && [B.x, B.z]) }, k = ok[X.turnD] ? X.turnD : ok.ext ? 'ext' : ok.bomb ? 'bomb' : ''; if (!k) return;
    const [x0, z0, x1, z1] = D.in; for (const q of [1, 0.8, 0.6, 0.4, 0.2, 0]) { const x = clamp(P.x + (e.x - P.x) * q, x0 + 0.8, x1 - 0.8), z = clamp(P.z + (e.z - P.z) * q, z0 + 0.8, z1 - 0.8); if (W.floorAt(x, z) > 0.1 || W.overlap(x, 0.05, z, 0.45, 1.2) >= 0) continue; X.due = 0; X.turnD = k === 'ext' ? 'bomb' : 'ext'; X.drops++; return c.drop(k, x, z); }
  }
  function fillPow() { if (X.pow < 0.999 || c.S.bomb >= RULE.bombs) return; X.pow = 0; c.S.bomb++; G.audio.play('pick'); c.toast(told ? '물폭탄!' : '물폭탄이 찼다! ' + (G.input.touch ? '보라색 버튼' : 'G'), 'good', told ? 1 : 2.6); if (!told) c.nudge('bomb'); told = true; }

  // ---------- 떼 ----------
  X.reset = (ctx) => {
    c = ctx; D = G.SWARM; X.on = !!D; G.input.mash = X.on; if (arc) arc.visible = false; if (!X.on) { X.mopC = null; return; } if (!doors.length) build(); X.mopC = MOP; X.n = X.bowls = X.swings = X.pow = X.drops = X.can = 0; X.due = RULE.drop - 12; X.turnD = 'ext'; if (c.S.owned[2]) c.S.left[2] = Math.min(c.S.left[2], 69);   // 가득 찬 소화기를 들고 들어와도 여기서 새로 떨어지게
    t = 0; lastSwing = 9; best = tip = held = 0; gz = ''; told = false;
    for (const d of doors) { d.st = 'shut'; d.t = d.a = d.v = d.out = 0; set(d); W.door(d.k, true); } X.next = 0; X.cool = 0; X.turn = 0;
  };
  X.best = () => best;
  X.still = () => { if (arc) arc.visible = false; };   // 단계가 끝나면 허공에 물살이 멈춰 있지 않게
  // 소화기를 들었으면 대걸레를 누르고 있어도 소화기가 나간다: 앞쪽 가까이에 떼가 있을 때만(없으면 대걸레)
  X.ahead = () => { if (!X.on) return false; const P = c.P, sn = -Math.sin(P.yaw), cs = -Math.cos(P.yaw); return c.foes().some(e => { const x = e.x - P.x, z = e.z - P.z, d = Math.hypot(x, z); return d < 10.5 && (x * sn + z * cs) / (d || 1) > Math.cos(RULE.can); }); };
  // 방 안쪽을 벗어나지 않는다(열린 문 뒤의 복도로는 못 들어간다)
  X.keep = P => { const [a, b, x, z] = D.in, r = P.r + 0.02; if (P.x < a + r) { P.x = a + r; P.vx = Math.max(0, P.vx); } else if (P.x > x - r) { P.x = x - r; P.vx = Math.min(0, P.vx); } if (P.z < b + r) { P.z = b + r; P.vz = Math.max(0, P.vz); } else if (P.z > z - r) { P.z = z - r; P.vz = Math.min(0, P.vz); } };
  // 누구를 내보낼까: 둘에 하나는 걸어오고 하나는 뛰어온다. 가끔 멀리서 꽁초를 던지는 놈과 덩치
  function who(den) { const n = den.made, live = k => c.foes().filter(e => e.type === k).length; if (n > 8 && n % 12 === 11 && live('d4') < 3) return 'd4'; if (n > 14 && n % 6 === 4 && live('d3') < 2 + (den.killed > 50)) return 'd3'; return R() < 0.5 ? 'd2' : 'd1'; }
  function out(d, den) { const q = d.from[(X.turn++) % d.from.length], e = c.mob(who(den), q[0], q[1]); if (!e) return; const v = 5 + R() * 2; e.vx = d.dx * v; e.vz = d.dz * v; e.yaw = Math.atan2(d.dx, d.dz); e.cool = 0.9 + R() * 1.8; if (R() < 0.3) G.audio.at(q[0], q[1], 'wings', 0.7); }
  X.step = (dt, den) => {
    t += dt; lastSwing += dt; stepArc(dt); for (const d of doors) stepDoor(d, dt); if (den.end) return;
    // 대걸레를 누르고 있지 않으면 알려 준다(두 번까지)
    held = G.input.meleeOn ? held + dt : 0; if (held > 0.6) tip = 9;
    if (tip < 2 && !held && t > 3.6 + tip * 9) { tip++; c.toast(G.input.touch ? '대걸레를 꾹 누르고 있어라!' : '오른쪽 버튼을 꾹 누르고 있어라!', 'good', 2.6); c.nudge('mop'); }
    // 문이 차례로 터진다: 앞, 왼쪽, 오른쪽, 등 뒤
    if (X.next < RULE.open.length && den.killed >= RULE.open[X.next] && t > 1.5) { knock(X.next, 15); X.next++; }
    const top = den.total - 1, live = c.foes().length, cap = RULE.cap[0] + (RULE.cap[1] - RULE.cap[0]) * Math.min(1, den.killed / 60), P = c.P; X.cool -= dt;
    if (den.made < top && X.cool <= 0) {
      const burst = doors.find(d => d.out > 0), near = d => Math.hypot(d.x - P.x, d.z - P.z) < 2.4; if (burst) { burst.out--; X.cool = RULE.rush; if (live < cap + 4) out(burst, den); }
      else if (live < cap) { const O = doors.filter(d => d.st === 'open'), N = O.filter(d => !near(d)), L = N.length ? N : O; X.cool = live < cap * 0.5 ? RULE.rush : RULE.gap; if (L.length) { const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), ah = d => ((P.x - d.x) * sn + (P.z - d.z) * cs) / (Math.hypot(d.x - P.x, d.z - P.z) || 1); out(R() < 0.6 ? L.reduce((a, b) => ah(b) > ah(a) ? b : a) : L[R() * L.length | 0], den); } }   // 열에 여섯은 보고 있는 쪽 문에서 나온다
    }
    fillPow(); const g = Math.round(X.pow * 100) + '%'; if (g !== gz) { gz = g; $('bomb').style.setProperty('--g', g); }
  };
})();
