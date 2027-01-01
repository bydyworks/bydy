// 스몸비 골목(지도에 G.CROWD가 있을 때, 특별 단계). 폰만 보고 걷는 사람들이 한 명씩 끊임없이 내 쪽으로 걸어와 몸으로 앞을 막고, 그 사이사이에 비둘기가 멈춰 서서 연기로 공격한다.
// 규칙: 1) 사람은 뭉치지 않는다. 사이를 두고 걸어오며 슬금슬금 내 앞으로 온다. 옆으로 비키면 지나가고, 부딪치면 모르고 밀고 오다가 뒤늦게 비켜 간다
//       2) 물을 맞은 사람은 고개를 들고 잠깐 비켜 준다(벌점 없음)  3) 비둘기는 제자리에 서서 뿜는다. 둘이 나란히 선 곳(gates)은 꺼야 지나간다  4) 끈 자리는 연기가 걷힌다
// 사람은 비둘기나 흡연구역 손님(game.js의 E)과 따로 둔다. 같은 목록에 넣으면 민원, 자동 조준, 끈 담배 수가 꼬인다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, A = G.audio, R = Math.random, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = 6.2832;
  // r 몸의 반지름, side 비켜선 자리(가운데에서), see 내 앞으로 다가오기 시작하는 거리, home 그 옆걸음 빠르기, push 부딪친 채 나를 미는 빠르기, hold 부딪친 것을 알아챌 때까지(초), gap 앞사람과의 사이
  const MAN = { r: 0.33, side: 1.0, see: 9, home: 0.65, push: 0.7, hold: 0.55, gap: 1.9, h: 1.45 }, W0 = 1.02;
  const TIME = { late: 10, dps: 5, tick: 0.4 };   // late: 이만큼 남으면 숫자가 빨갛게 뛰고 째깍 소리가 빨라진다
  const X = G.crowd = { on: false, reach: Infinity, clock: 0, men: [], posts: [], gates: [], left: 0, open: false }; let c = null, D = null, hurtT = 0, coughT = 0, told = {}, t = 0, px = 0, pz = 0, room0 = 4, flip = 1;

  // ---------- 사람 그림: 둥근 상자로 만든 임시 두더지 ----------
  // 조각마다 [너비, 높이, 두께, x, y, z, 앞으로 숙임, 색 이름, 둥글기(0 상자, 1 공), 폰 불빛을 받는 정도, 스스로 내는 빛, 붙은 곳]. +z가 얼굴 쪽. 'h'는 목(NECK)을 축으로 고개와 함께 돌고, 1과 -1은 다리다
  // 등 뒤에는 가방, 얼굴 앞에는 폰 불빛이 있어서 어느 쪽으로 걷는지 멀리서도 보인다
  const MAXM = 34, NECK = [1.12, 0.07], PARTS = [
    [0.17, 0.7, 0.19, 0.1, 0.35, 0, 0, 'pant', 0.35, 0, 0, 1], [0.17, 0.7, 0.19, -0.1, 0.35, 0, 0, 'pant', 0.35, 0, 0, -1], [0.14, 0.09, 0.26, 0.1, 0.045, 0.04, 0, 'shoe', 0.5, 0, 0, 1], [0.14, 0.09, 0.26, -0.1, 0.045, 0.04, 0, 'shoe', 0.5, 0, 0, -1],
    [0.5, 0.6, 0.33, 0, 0.88, 0.01, 0.18, 'coat', 0.55, 0, 0], [0.2, 0.2, 0.2, 0, 1.09, 0.08, 0.3, 'shirt', 0.5, 0.35, 0], [0.16, 0.42, 0.18, 0.27, 0.93, 0.05, -0.35, 'coat', 0.7, 0, 0], [0.16, 0.42, 0.18, -0.27, 0.93, 0.05, -0.35, 'coat', 0.7, 0, 0],
    [0.13, 0.13, 0.32, 0.19, 0.83, 0.22, -0.35, 'coat', 0.7, 0.2, 0], [0.13, 0.13, 0.32, -0.19, 0.83, 0.22, -0.35, 'coat', 0.7, 0.2, 0], [0.15, 0.1, 0.14, 0.09, 0.9, 0.36, -0.5, 'nose', 0.8, 0.5, 0], [0.15, 0.1, 0.14, -0.09, 0.9, 0.36, -0.5, 'nose', 0.8, 0.5, 0],
    [0.36, 0.42, 0.17, 0, 0.94, -0.21, 0.18, 'bag', 0.35, 0, 0], [0.11, 0.19, 0.022, 0, 0.99, 0.4, -0.5, 'phone', 0, 0, 0], [0.095, 0.165, 0.012, 0, 0.995, 0.386, -0.5, 'glow', 0, 0, 1],
    [0.34, 0.34, 0.37, 0, 0.16, 0.03, 0, 'fur', 0.85, 0.12, 0, 'h'], [0.2, 0.16, 0.27, 0, 0.1, 0.23, 0, 'snout', 0.85, 0.5, 0, 'h'], [0.1, 0.085, 0.085, 0, 0.12, 0.37, 0, 'nose', 1, 0.5, 0, 'h'], [0.045, 0.045, 0.03, 0.09, 0.19, 0.195, 0, 'eye', 1, 0, 0.8, 'h'], [0.045, 0.045, 0.03, -0.09, 0.19, 0.195, 0, 'eye', 1, 0, 0.8, 'h'],
    [0.05, 0.1, 0.06, 0.16, 0.12, 0.04, 0, 'bud', 0.7, 0.3, 0, 'h'], [0.05, 0.1, 0.06, -0.16, 0.12, 0.04, 0, 'bud', 0.7, 0.3, 0, 'h'],   // 이어폰: 소리도 못 듣는다
  ];
  const COATS = [[0.4, 0.42, 0.47], [0.24, 0.29, 0.4], [0.58, 0.54, 0.47], [0.34, 0.41, 0.37], [0.5, 0.4, 0.36]], BAGS = [[0.14, 0.15, 0.18], [0.45, 0.25, 0.12], [0.18, 0.3, 0.46], [0.5, 0.4, 0.16]], ONE = { pant: [0.17, 0.18, 0.22], shoe: [0.1, 0.08, 0.07], shirt: [0.75, 0.76, 0.78], fur: [0.27, 0.215, 0.2], snout: [0.44, 0.35, 0.32], nose: [0.92, 0.5, 0.5], phone: [0.05, 0.05, 0.06], glow: [0.66, 0.9, 1], eye: [0.7, 0.93, 1], bud: [0.85, 0.86, 0.88] };
  let mesh = null, ic = null, blob = null, sheets = null, sa = null, roof = null, gate = null; const m4 = new T3.Matrix4(), mP = new T3.Matrix4(), q4 = new T3.Quaternion(), eu = new T3.Euler(0, 0, 0, 'YXZ'), vp = new T3.Vector3(), vs = new T3.Vector3(), lit = [1, 1, 1];
  const inst = 'varying vec3 vW; varying float vD;', put = 'vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e;';
  const noise = () => { const n = 64, d = new Uint8Array(n * n * 4), lay = k => { const g = Float32Array.from({ length: k * k }, R), s = v => v * v * (3 - 2 * v); return (x, y) => { const a = x / n * k, b = y / n * k, i = a | 0, j = b | 0, u = s(a - i), v = s(b - j), q = (p, r) => g[(r % k) * k + p % k]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }, a = lay(4), b = lay(8), e = lay(16); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = (a(x, y) * 0.5 + b(x, y) * 0.32 + e(x, y) * 0.18) * 255; d.fill(v, (y * n + x) * 4, (y * n + x) * 4 + 4); } const tx = new T3.DataTexture(d, n, n); tx.wrapS = tx.wrapT = T3.RepeatWrapping; tx.magFilter = tx.minFilter = T3.LinearFilter; tx.needsUpdate = true; return tx; };
  const GAP = 3, NS = 24;   // 골목을 가로지르는 연기 막: 3m마다 한 장
  function build() {
    const box = new T3.BoxGeometry(1, 1, 1, 3, 3, 3), n = MAXM * PARTS.length; ic = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4); box.setAttribute('ic', ic); box.setAttribute('rd', new T3.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => PARTS[i % PARTS.length][8]), 1));
    mesh = new T3.InstancedMesh(box, new T3.ShaderMaterial({ uniforms: { ...G.shared }, vertexShader: `attribute vec4 ic; attribute float rd; varying vec4 vC; varying vec3 vN; ${inst} void main(){ vC=ic; vec3 q=normalize(position)*.5; mat3 m=mat3(instanceMatrix); vN=m*(normalize(mix(normal,q*2.,min(1.,rd*1.3)))/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))); ${put.replace('position', 'mix(position,q,rd)')} }`, fragmentShader: `varying vec4 vC; varying vec3 vN; ${G.GLSL_FOG} void main(){ vec3 n=normalize(vN); float s=.64+.32*n.y+.14*n.z+.06*n.x; vec3 l=vC.rgb*s; gl_FragColor=vec4(mix(fogged(l+vC.rgb*dyn()),vC.rgb,vC.a),1.); }` }), n); mesh.frustumCulled = false; G.scene.add(mesh);
    blob = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; void main(){ float r=1.-min(1.,length(vU)*2.); gl_FragColor=vec4(0.,0.,0.,r*r*.5); }' }), MAXM); blob.frustumCulled = false; blob.renderOrder = 1; G.scene.add(blob);
    // 연기 막: 가까이 가면 옅어져서 눈앞을 덮지 않는다
    const nz = noise(), smoke = (vert, body) => new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, uniforms: { nz: { value: nz }, k: { value: 1 }, ...G.shared }, vertexShader: vert, fragmentShader: `uniform sampler2D nz; uniform float k,time; varying vec2 vU; varying float vA; ${G.GLSL_FOG} ${body}` });
    const pg = new T3.PlaneGeometry(1, 1).translate(0, 0.5, 0); sa = new T3.InstancedBufferAttribute(new Float32Array(NS * 2), 2); pg.setAttribute('sa', sa);
    sheets = new T3.InstancedMesh(pg, smoke(`attribute vec2 sa; varying vec2 vU; varying float vA; varying float vS; ${inst} void main(){ vU=uv; vA=sa.x; vS=sa.y; ${put} }`, 'varying float vS; void main(){ vec2 p=vec2(vU.x*.5+vS,vU.y*.62-time*.05); float q=texture2D(nz,p).r*.6+texture2D(nz,p*2.3+vec2(time*.03,-time*.06)).r*.4; q=smoothstep(.3,.72,q); float al=vA*q*smoothstep(1.2,6.5,vD)*(1.-smoothstep(.7,1.,vU.y))*smoothstep(0.,.18,vU.y)*smoothstep(0.,.12,vU.x)*smoothstep(0.,.12,1.-vU.x); gl_FragColor=vec4(fogged(mix(fogC,vec3(.9,.89,.86),.45)*(.78+.3*q)),al); }'), NS); sheets.frustumCulled = false; sheets.renderOrder = 6; G.scene.add(sheets);
    // 머리 위에 고여 있는 연기
    roof = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), smoke('varying vec2 vU; varying float vA; varying vec3 vW; varying float vD; void main(){ vU=uv; vA=1.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }', 'void main(){ vec2 p=vW.xz*vec2(.12,.07)+vec2(time*.004,time*.012); float q=texture2D(nz,p).r*.6+texture2D(nz,p*2.6-vec2(time*.01,0.)).r*.4; gl_FragColor=vec4(fogged(mix(fogC,vec3(.86,.85,.82),.4)*(.75+.35*q)),k*smoothstep(.12,.6,q)*smoothstep(0.,.07,vU.y)*(1.-smoothstep(.93,1.,vU.y))); }')); roof.frustumCulled = false; roof.renderOrder = 5; G.scene.add(roof);
    // 출구의 볕: 연기 너머로도 보여서 어디로 가는지 알려 준다. 가까이 가면 진짜 마당이 드러난다
    gate = new T3.Mesh(new T3.PlaneGeometry(1, 1).translate(0, 0.5, 0), new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { k: { value: 1 }, time: G.shared.time }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float k,time; void main(){ float x=abs(vU.x-.5)*2., a=(1.-smoothstep(.35,1.,x))*(1.-smoothstep(.25,1.,vU.y))*(.9+.1*sin(time*1.7)); gl_FragColor=vec4(vec3(1.,.93,.74)*a*k,1.); }' })); gate.frustumCulled = false; gate.renderOrder = 4; G.scene.add(gate);
  }
  const all = () => [mesh, blob, sheets, roof, gate];

  // ---------- 준비 ----------
  // 모두 내 쪽(+z)으로 걷는다. 좁은 길에 마주 걷는 사람을 섞으면 비둘기 옆에서 서로 막고 줄줄이 멈춰 선다. lx 평소 걷는 줄(가운데에서)
  function man(z, lx, o = {}) { const p = { x: D.c + lx, z, lx, vx: 0, v: 1.2 + R() * 0.12, st: 'walk', t: 0, tx: null, tt: 0, side: Math.sign(lx) || 1, shy: 0, hit: 0, up: 0, ph: R() * TAU, wv: R() * TAU, s: 1.13 + R() * 0.08, coat: COATS[R() * COATS.length | 0], bag: BAGS[R() * BAGS.length | 0], pack: R() < 0.75, sp: 0, wet: 0, cough: R() * 2, r: MAN.r, by: null, bs: 1, ...o }; X.men.push(p); return p; }
  const lane = () => (flip = -flip) * (0.2 + R() * 0.65);
  X.reset = ctx => {
    c = ctx; X.on = !!G.CROWD; $('mapB').style.display = X.on ? 'none' : '';   // 외길이라 지도는 뺐다. 위쪽 막대가 대신한다
    X.men = []; X.posts = []; X.gates = []; X.open = false; X.reach = Infinity; if (X.on || mesh) { if (!mesh) build(); for (const o of all()) o.visible = X.on; } if (!X.on) return;
    D = G.CROWD; X.reach = D.reach; X.clock = D.clock; hurtT = coughT = t = 0; told = {}; px = D.c; pz = 99; room0 = 4;
    X.posts = D.posts.map(([x, z]) => ({ x, z, w: 0.7, s: 1, live: true, e: null, gate: null })); X.left = X.posts.length;
    for (const a of X.posts) for (const b of X.posts) if (a.x < b.x && a.z === b.z) { a.gate = b.gate = { z: a.z, ps: [a, b], done: false }; X.gates.push(a.gate); }
    for (let z = 74; z > D.z1 + 1; z -= 3.7 + R() * 1.5) { const l = lane(), b = X.posts.find(q => Math.abs(q.z - z) < 0.8), q = b ? b.z + 0.9 : z; man(q, l); }
    roof.scale.set(D.half * 2 + 0.1, 1, D.z0 - D.z1); roof.position.set(D.c, 3.05, (D.z0 + D.z1) / 2); gate.scale.set(D.half * 2.1, 5.2, 1); gate.position.set(D.c, 0, D.z1 - 0.4); for (let i = 0; i < NS; i++) sa.setY(i, R());
    const E = $('road'); E.classList.remove('hidden', 'late', 'clk'); $('roadA').textContent = '골목'; $('roadZ').innerHTML = c.S.owned[c.gold] ? '회사' : '<i class="goldI"></i>';   // 막대 끝에 상이 보인다
    $('clock').className = ''; tock = 0; $('roadS').style.width = '0%'; $('roadG').replaceChildren(...X.gates.map(k => { const i = document.createElement('i'); i.style.left = pct(k.z) + '%'; return i; })); bar(); paint(0);
  };
  X.clear = () => { $('clock').className = 'hidden'; X.on = false; X.reach = Infinity; if (mesh) for (const o of all()) o.visible = false; $('road').classList.add('hidden'); };
  const pct = z => clamp((G.START.z - z) / (G.START.z - D.exit) * 100, 0, 100);
  X.secs = () => Math.ceil(X.clock);
  // 왼쪽 위의 남은 시간. 1초마다 숫자가 한 번 튄다
  let tock = 0, shownS = -1; const face = () => { const s = X.secs(), n = $('clockN'); if (s === shownS) return; shownS = s; n.textContent = s; n.classList.remove('hop'); void n.offsetWidth; n.classList.add('hop'); };
  // 째깍째깍: 0.5초마다 째, 깍. 마지막 10초는 크게, 5초부터는 두 배로 빠르게
  function ticking() { const k = X.clock <= 5 ? 4 : 2, i = Math.ceil(X.clock * k); if (i === tock || X.clock <= 0) return; tock = i; c.play('clock', i & 1, X.clock < TIME.late ? 1.15 : 0.7); }
  function bar() { face(); $('roadP').style.left = pct(c.P.z) + '%'; $('roadG').childNodes.forEach((n, i) => n.className = X.gates[i].done ? 'open' : ''); }
  X.goal = () => X.on && !G.end.on ? [D.c, 0, 3] : null;
  // 이 비둘기가 선 자리
  const own = e => e.kn ||= X.posts.find(b => Math.hypot(b.x - e.home[0], b.z - e.home[1]) < 0.1);

  // ---------- 몸으로 막기 ----------
  const stay = p => { if (p.z < D.z0 && p.z > D.z1) p.x = clamp(p.x, D.c - W0, D.c + W0); };
  // 옆으로 비킬 쪽: 내가 치우쳐 있으면 반대쪽, 가운데면 그 사람이 있던 쪽
  const away = p => { const q = c.P.x - D.c; return Math.abs(q) > 0.3 ? -Math.sign(q) : Math.abs(p.x - c.P.x) > 0.1 ? Math.sign(p.x - c.P.x) : Math.sign(p.lx) || 1; };
  // 둥근 몸 하나를 비켜 세운다. give는 이번 프레임에 그쪽이 밀려 줄 수 있는 거리. 부딪친 세기를 돌려준다
  function shove(o, r, give) {
    const P = c.P, dx = P.x - o.x, dz = P.z - o.z, m = P.r + r, d = Math.hypot(dx, dz) || 0.01; if (d >= m || P.y > 1.35) return -1; const nx = dx / d, nz = dz / d, g = Math.min(m - d, give), px = P.x, pz = P.z; if (g > 0) { o.x -= nx * g; o.z -= nz * g; }
    const q = m - d - g; P.x += nx * q; if (G.world.overlap(P.x, P.y + 0.05, P.z, P.r, P.h - 0.1) >= 0) P.x = px; P.z += nz * q; if (G.world.overlap(P.x, P.y + 0.05, P.z, P.r, P.h - 0.1) >= 0) P.z = pz; if (P.x === px && nx * q && P.vz * nz < 0) P.vz = 0;   // 벽에 낀 채로 느린 화면에서 조금씩 새어 나가지 않게
    const vn = P.vx * nx + P.vz * nz, over = vn + o.give; if (over < 0) { P.vx -= nx * over; P.vz -= nz * over; } return Math.max(0, -vn);
  }
  const MUM = ['ㅋㅋㅋ', '…', '아 웃겨', '어 잠만'];
  X.move = dt => {
    if (!X.on) return; const P = c.P; if (G.end.on) { if (P.z < 6) { P.z = 6; P.vz = Math.max(0, P.vz); } return; }   // 끝 장면: 문에 코를 박지 않게 마당에서 멈춘다
    // 벽을 타고 뛰다가 소화전 자리에 걸리면 밖으로 미끄러져 나온다. 옆으로 밀고 들어가면 숨을 수 있다
    const I = G.input, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), fx = Math.abs(-sn * I.f + cs * I.s), fz = Math.abs(cs * I.f + sn * I.s), ex = P.x - D.c; if (P.z < D.z0 && P.z > D.z1 && Math.abs(ex) > D.half - P.r + 0.01 && fz > 0.5 && fz > fx && Math.abs(P.vz) < 0.8) P.vx = -Math.sign(ex) * 5;
    const still = c.foes().filter(e => e.T.still && Math.abs(e.z - P.z) < 1.4);
    for (let n = 0; n < 3; n++) { for (const e of still) { e.give = 0; const v = shove(e, own(e) && own(e).gate ? 0.46 : 0.39, 0); if (v > 1 && own(e) && own(e).gate) tell('gate', '둘이 나란히 길을 막았다. 꺼야 지나간다'); }
    for (const p of X.men) {
      if (Math.abs(p.z - P.z) > 1.2) continue; p.give = 0; const v = shove(p, p.r, 0); if (v < 0) continue;
      const S = c.S, fresh = S.time - (p.felt ?? -9) > 0.25; p.felt = p.touch = S.time;
      if (fresh && v > 1.6 && S.time > p.hit) { p.hit = S.time + 0.9; X.bumps = (X.bumps || 0) + 1; c.shake(0.24); c.buzz(24); c.play('land'); if (p.st === 'walk') c.pop(p, MUM[R() * MUM.length | 0], false); tell('bump', '폰 보느라 못 본다. 물을 뿌리면 비켜 준다'); }
    } }
    // 비둘기와 사람 사이에 끼면 사람이 물러난다. 얼굴이 화면 속으로 들어오지 않게
    for (const p of X.men) { const x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z); if (d < 0.62 && P.y < 1.3) { p.x += (d > 0.01 ? x / d : 0) * (0.62 - d); p.z += (d > 0.01 ? z / d : -1) * (0.62 - d); stay(p); } }
    for (const g of X.gates) if (pz >= g.z + 0.5 && pz < g.z + 2 && P.z < g.z + 0.5 && g.ps.every(b => b.live)) { P.z = g.z + 0.5; P.vz = Math.max(0, P.vz); } pz = P.z;   // 화면이 느려도 둘 사이를 뚫고 나가지 못한다
  };
  const tell = (k, s) => { if (told[k]) return; told[k] = true; c.toast(s, 'info', 2.4); };

  // ---------- 물 ----------
  // 물줄기가 처음 닿는 사람
  X.ray = (ox, oy, oz, dx, dy, dz, max) => {
    if (!X.on) return null; let best = null, bt = max; const h2 = dx * dx + dz * dz || 1e-9;
    for (const p of X.men) { const cx = p.x - ox, cz = p.z - oz, b = (cx * dx + cz * dz) / h2, r = p.r * 0.85, q = cx * cx + cz * cz - b * b * h2; if (b < 0 || q > r * r) continue; const s = Math.max(0, b - Math.sqrt((r * r - q) / h2)), y = oy + dy * s, y2 = oy + dy * b; if (Math.min(y, y2) > MAN.h * p.s || Math.max(y, y2) < 0 || s >= bt) continue; bt = s; best = p; }
    return best && { p: best, t: bt };
  };
  X.wet = p => {
    p.wet = 1; if (p.st === 'aside' && p.t < 1.4) { p.t = Math.min(p.t, 0.3); return; } X.wets = (X.wets || 0) + 1; const b = X.posts.find(q => q.live && !q.gate && Math.abs(q.x - D.c) > 0.2 && Math.abs(q.z - p.z) < 1.7);
    p.side = b ? Math.sign(b.x - D.c) : away(p); if (p.st !== 'aside') c.pop(p, '앗!', true); p.st = 'aside'; p.t = 0; p.for = 2.2; p.shy = 0; c.play('pick');   // 비둘기 옆이면 그 비둘기 쪽으로 붙어서 빈 쪽을 내준다
  };
  X.sweep = (fx, fz, range) => { if (!X.on) return 0; let n = 0; const P = c.P; for (const p of X.men) { const x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z) || 0.01; if (d < range && (x * fx + z * fz) / d > 0.6) { n++; FX.splash(p.x, 1.1, p.z, -x / d, 0.4, -z / d, 5, 0.7); X.wet(p); } } return n; };
  // 겨눌 비둘기가 없을 때, 방금 몸으로 막은 사람을 겨눈다. 지나가는 사람에게 물을 낭비하지는 않는다. hand: 직접 쏠 때는 겨눈 사람이면 누구든
  X.target = (eye, hx, hz, hand) => { if (!X.on) return null; let best = null, bd = hand ? 5 : 3.4; for (const p of X.men) { if (p.st === 'aside' || !hand && !(c.S.time - (p.touch ?? -9) < 0.5)) continue; const x = p.x - eye.x, y = 1.15 - eye.y, z = p.z - eye.z, l = Math.hypot(x, z) || 0.01, d = Math.hypot(x, y, z); if (d < bd && (x * hx + z * hz) / l > (hand ? 0.97 : 0.8)) { bd = d; best = [x / d, y / d, z / d, null, d, true]; } } return best; };

  // ---------- 연기 ----------
  // 비둘기가 뿜을 때 입에서 내 쪽으로 뻗는 연기. 날아오는 고리와 함께 나간다
  X.blow = (e, a) => { e.a.mouth(vp); for (let i = 0; i < 12; i++) { const v = 2.5 + R() * 4.5, q = a + (R() - 0.5) * 0.22; FX.p(vp.x, vp.y, vp.z, Math.sin(q) * v, (R() - 0.6) * 0.5, Math.cos(q) * v, 1.1 + R() * 0.7, 0.16, 0.9, 0.89, 0.86, 0.5, 1, -0.03, 0.9, 1.1); } if (own(e)) own(e).s = Math.min(1.4, own(e).s + 0.3); };
  const puff = (x, z, sz, a, life) => FX.p(x, 0.25 + R() * 2.5, z, (R() - 0.5) * 0.35, 0.05 + R() * 0.1, (R() - 0.5) * 0.5, life, sz, 0.8, 0.79, 0.76, a, 1, 0, 0.5);
  function smoke(dt) {
    const P = c.P, thick = clamp(G.end.mk + 0.6, 0, 1.6); for (let n = dt * 15 * thick; n > 0; n--) if (R() < n) puff(D.c + (R() - 0.5) * D.half * 1.7, P.z + 1.5 - R() ** 1.4 * 14, 1.2 + R() * 0.9, 0.24, 3);
    for (const b of X.posts) { if (b.s < 0.05 || P.z < b.z - 4 || P.z > b.z + 15) continue; for (let n = dt * 6 * b.s; n > 0; n--) if (R() < n) puff(b.x + (R() - 0.5) * 1.1, b.z + (R() - 0.4) * 1.6, 0.8 + R() * 0.7, 0.32, 2); }
  }

  // ---------- 매 프레임 ----------
  // 비둘기 하나를 껐다: 그 자리의 연기가 솟으며 걷힌다. 나란히 선 둘을 다 끄면 길이 뚫린다
  function out(b) {
    b.live = false; for (let i = 0; i < 12; i++) FX.p(b.x + (R() - 0.5) * 1.2, 0.3 + R() * 1.6, b.z + (R() - 0.5) * 1.4, (R() - 0.5) * 0.6, 2.6 + R() * 2.4, (R() - 0.5) * 0.6, 0.8 + R() * 0.4, 0.8, 0.92, 0.92, 0.9, 0.4, 1, -0.4, 1.2, 0.6);
    const g = b.gate; if (g && !g.done && g.ps.every(q => !q.live)) { g.done = true; c.play('fan'); }
    if (!G.end.on && !X.posts.some(q => q.live)) { X.open = true; $('clock').className = 'stop'; c.play('chime'); c.toast('다 껐다! 시계가 멈췄다', 'good', 3); }
  }
  X.step = dt => {
    if (!X.on) return; const P = c.P, S = c.S, end = G.end.on; t += dt; px += (P.x - px) * (1 - Math.exp(-3 * dt));
    for (const b of X.posts) b.e = null; for (const e of c.foes()) { const b = own(e); if (b) b.e = e; } X.left = 0;
    for (const b of X.posts) { if (b.live && !b.e) out(b); if (b.live) X.left++; const want = b.live && !end ? 1 : 0; b.s += clamp(want - b.s, -dt * (b.live ? 0.35 : 2.4), dt * 1.5); }
    // 회사 쪽에서 계속 걸어 나온다. 뒤로 지나간 사람은 사라진다
    if (!end && P.z > 21) { let z = 99; for (const p of X.men) z = Math.min(z, p.z); if (z > 5.6 + room0) { room0 = 3.7 + R() * 1.5; const l = lane(); man(5.6, l, { x: D.c + l + Math.sign(l) * 1.4 }); } }
    for (const p of X.men) walk(p, dt, P); X.men = X.men.filter(p => p.z > 3.4 && p.z < Math.min(85, P.z + 14)); smoke(dt); paint(dt); if (end) { $('road').classList.add('hidden'); $('clock').className = 'hidden'; return; }
    // 피우는 비둘기 곁에 있으면 숫자가 준다
    if ((hurtT -= dt) < 0) { hurtT = TIME.tick; let k = 0; for (const b of X.posts) if (b.live) k = Math.max(k, b.s * clamp((1.9 - Math.hypot(b.x - P.x, b.z - P.z)) * 1.4, 0, 1)); if (k > 0.05) { X.in = (X.in || 0) + TIME.tick; c.breath(TIME.dps * TIME.tick * Math.min(1, k)); } }
    if ((coughT -= dt) < 0) { coughT = 0.9 + R() * 1.3; const L = X.men.filter(p => p.by && Math.abs(p.z - P.z) < 12); if (L.length) { const p = L[R() * L.length | 0]; p.cough = 0.5; A.at(p.x, p.z, 'cough', 0.5); } }
    if (P.z < D.exit) return c.out();
    if (!X.open) { const t0 = X.clock; X.clock = Math.max(0, X.clock - dt); if (t0 > TIME.late && X.clock <= TIME.late) { $('clock').className = 'late'; c.buzz([40, 60, 40]); c.toast('서둘러!', 'bad', 1.5); } ticking(); if (X.clock <= 0) { bar(); return c.late(); } }
    bar();
  };
  // 비둘기를 비켜 지나갈 자리 [왼쪽 끝, 오른쪽 끝]. 둘이 나란히 섰으면 그 사이로 몸을 구겨 지나간다
  function room(p, far) {
    let lo = D.c - W0, hi = D.c + W0, b = null, bd = 9; for (const q of X.posts) if (q.live) { const d = q.z - p.z; if (d > -0.75 && d < far && d < bd) { bd = d; b = q; } } if (!b) { p.by = null; return [lo, hi]; }
    if (b.gate && b.gate.ps.every(q => q.live)) { p.by = b; p.bs = 0; return [D.c, D.c]; } if (p.by !== b || !p.bs) { p.by = b; const l = b.x - b.w >= lo, r = b.x + b.w <= hi; p.bs = l && r ? Math.sign(p.x - b.x) || 1 : l ? -1 : 1; } return p.bs < 0 ? [lo, b.x - b.w] : [b.x + b.w, hi];
  }
  // 사람 하나의 걸음
  function walk(p, dt, P) {
    p.wv += dt; p.t += dt; p.shy -= dt; p.wet = Math.max(0, p.wet - dt * 0.4); p.cough = p.cough > 0 && p.cough < 0.6 ? p.cough - dt : p.cough; const x0 = p.x, z0 = p.z, S = c.S, end = G.end.on; let vz = p.v, look = 0, tx = D.c + p.lx + Math.sin(p.wv * 0.7) * 0.18, sv = MAN.home;
    // 부딪친 채로 잠깐 지나면 그제야 알아채고 비켜 간다
    p.tt = S.time - (p.touch ?? -9) < 0.1 ? p.tt + dt : Math.max(0, p.tt - dt * 2); if (p.st === 'walk' && p.shy <= 0 && p.tt > MAN.hold) { p.shy = 1.3; p.side = away(p); p.up = Math.max(p.up, 0.6); c.pop(p, '어이쿠', false); }
    const [lo, hi] = room(p, p.st === 'aside' || p.shy > 0 ? 0.75 : 2.6), jam = lo > D.c - W0 || hi < D.c + W0;
    if (p.st === 'aside') { tx = D.c + p.side * MAN.side; look = 1; sv = 2.6; if (!jam) vz = 0; if (p.t > p.for) { p.st = 'walk'; p.shy = 0.8; } }
    else {
      const ahead = P.z - p.z; if (p.shy > 0) { tx = D.c + p.side * MAN.side; sv = 1.7; }
      // 폰을 보며 슬금슬금 내 앞으로 온다. 코앞에서는 방향을 바꾸지 않아서 옆으로 비키면 지나간다
      else if (!end && ahead > 0 && ahead < MAN.see) { if (ahead > 1.4 || p.tx === null) p.tx = tx + (px - tx) * clamp((MAN.see - ahead) / 3.5, 0, 1); tx = p.tx; } else p.tx = null;
      // 앞사람과 사이를 둔다. 물을 맞고 서 있는 사람은 비켜 지나간다
      for (const o of X.men) if (o !== p) {
        const d = o.z - p.z; if (d <= 0 || d > 2.4) continue; if (o.st === 'walk') { if (d < MAN.gap) vz = Math.min(vz, d < MAN.gap - 0.4 ? 0 : o.sp * 0.9); continue; }
        if (Math.abs(o.x - tx) < 0.7) { const q = p.x >= o.x ? 1 : -1, a = o.x + q * 0.7, b = o.x - q * 0.7; tx = a >= lo - 0.01 && a <= hi + 0.01 ? a : b >= lo - 0.01 && b <= hi + 0.01 ? b : tx; sv = 1; if (d < 0.75 && Math.abs(o.x - p.x) < 0.62) vz = 0; }
      }
    }
    tx = clamp(tx, lo, hi); if (jam && p.by.z > p.z && p.by.z - p.z < 0.85 && (p.x < lo - 0.12 || p.x > hi + 0.12)) vz = 0;   // 비둘기 옆 빈 쪽으로 먼저 옮기고 나서 지나간다
    if (jam) sv = Math.max(sv, 1.1); if (p.z < D.z1 + 0.5) sv = 1; let nx = p.x + clamp(tx - p.x, -sv * dt, sv * dt), nz = p.z + vz * dt;
    // 내 몸을 뚫고 지나가지는 않는다. 정면이면 모르고 그대로 밀고 온다
    const m = P.r + p.r, d0 = Math.hypot(p.x - P.x, p.z - P.z), d1 = Math.hypot(nx - P.x, nz - P.z); if (d1 < m && d1 < d0 && !end && P.y < 1.3) {
      p.touch = S.time; const q = MAN.push * dt, front = P.z > p.z && Math.abs(P.x - p.x) < (p.by ? 0.67 : 0.55) && p.st === 'walk', ok = (x, z) => Math.hypot(x - P.x, z - P.z) >= Math.min(m, d0) - 0.001;
      const free = (x, z) => G.world.overlap(x, P.y + 0.05, z, P.r, P.h - 0.1) < 0;
      if (front) { nz = p.z; if (P.ground && free(P.x, P.z + q)) { P.z += q; if (vz) nz += q; } if (!ok(nx, nz)) nx = p.x; }
      else if (vz && ok(p.x, nz)) nx = p.x;   // 옆구리가 닿았으면 앞으로라도 빠져나간다
      else { nz = p.z; if (!ok(nx, nz)) nx = p.x; if (jam && p.tt > 0.3) { const ux = (P.x - p.x) / d0 * q, uz = (P.z - p.z) / d0 * q; if (free(P.x + ux, P.z)) P.x += ux; const w = uz < 0 ? uz : Math.max(uz, q * 0.6); if (free(P.x, P.z + w)) P.z += w; } }   // 비둘기 옆 하나뿐인 틈에 내가 서 있으면 어깨로 밀고 간다
    }
    p.x = nx; p.z = nz; stay(p); for (const o of X.men) if (o !== p && Math.abs(o.z - p.z) < 0.7) { const x = p.x - o.x, z = p.z - o.z, q = Math.hypot(x, z) || 0.01, w = (p.r + o.r) * 0.9; if (q < w) { const k = Math.min(w - q, dt * 1.2); p.x += x / q * k * 0.6; p.z += z / q * k * 0.6; stay(p); } }
    p.up += clamp(look - p.up, -dt * 2, dt * 6); p.sp = Math.hypot(p.x - x0, p.z - z0) / (dt || 1); p.vx += ((p.x - x0) / (dt || 1) - p.vx) * (1 - Math.exp(-12 * dt)); p.ph += p.sp * dt * 5.2;
  }
  // 상자를 세운다
  function paint(dt) {
    if (!mesh) return; let n = 0, nb = 0; const P = c.P, set = (i, col, k, em) => ic.setXYZW(i, col[0] * k[0], col[1] * k[1], col[2] * k[2], em), G0 = [1, 1, 1];
    X.men.forEach(p => {
      if (nb >= MAXM || Math.abs(p.z - P.z) > 32) return; G.lightAt(p.x, clamp(p.z, 1, 86), lit); const g = G.shared.gain.value, L = lit.map(v => (v * 1.05 + 0.16) * g * (1 - 0.25 * p.wet)), sw = Math.sin(p.ph) * Math.min(0.55, p.sp * 0.6), kn = !!p.by, hack = p.cough > 0 && p.cough < 0.6 ? Math.sin(p.cough * 25) * 0.12 : 0, lean = (kn ? 0.16 + hack : 0) - p.up * 0.18, g2 = p.by && p.by.gate && p.by.gate.ps.every(q => q.live) ? clamp((0.75 - Math.abs(p.z - p.by.z)) / 0.35, 0, 1) * 0.36 : 0, near = clamp((1.7 - Math.hypot(p.x - P.x, p.z - P.z)) / 0.8, 0, 1) * 0.6;   // g2: 둘 사이로 몸을 구긴다, near: 코앞에서는 정수리만 보이지 않게 고개를 조금 든다
      eu.set(0, clamp(p.vx - clamp(p.vx, -0.7, 0.7), -1, 1) + Math.sin(p.ph * 0.5) * 0.05, Math.sin(p.ph) * 0.02); q4.setFromEuler(eu); mP.compose(vp.set(p.x, Math.abs(Math.cos(p.ph)) * 0.02 * Math.min(1, p.sp), p.z), q4, vs.set(p.s * (1 - g2), p.s, p.s));
      const bow = 0.52 - Math.max(p.up, near) * 0.6 + lean * (1 - near / 0.6), cb = Math.cos(bow), sb = Math.sin(bow), lamp = 1 - p.up * 0.85;
      for (const [w, h, d, x, y, z, rx, name, , gl, em, on] of PARTS) {
        let ry = rx, py = y, pz = z; if (on === 'h') { py = NECK[0] - lean * 0.12 + y * cb - z * sb; pz = NECK[1] + lean * 0.5 + y * sb + z * cb; ry = bow; } else if (on) { ry = sw * on; py = 0.7 - (0.7 - y) * Math.cos(ry) - z * Math.sin(ry) * 0.4; pz = -(0.7 - y) * Math.sin(ry) + z; } else { py -= lean * 0.1; pz += lean * (y - 0.6) * 0.9; ry += lean; }
        eu.set(ry, 0, 0); q4.setFromEuler(eu); m4.compose(vp.set(x, py, pz), q4, name === 'bag' && !p.pack ? vs.setScalar(0) : vs.set(w, h, d)).premultiply(mP); mesh.setMatrixAt(n, m4);
        const k = em ? em === 1 ? 1 : lamp : 0; if (em) set(n++, ONE[name], [k, k, k], em * (0.35 + 0.65 * k)); else { G0[0] = L[0] + gl * lamp * 0.55; G0[1] = L[1] + gl * lamp * 0.85; G0[2] = L[2] + gl * lamp; set(n++, name === 'coat' ? p.coat : name === 'bag' ? p.bag : ONE[name], G0, 0); }
      }
      m4.makeScale(1.05, 1, 0.95).setPosition(p.x, 0.022, p.z); blob.setMatrixAt(nb++, m4);
    });
    mesh.count = n; mesh.instanceMatrix.needsUpdate = ic.needsUpdate = true; blob.count = nb; blob.instanceMatrix.needsUpdate = true;
    // 연기 막은 멀리 있는 것부터 그린다
    const mk = G.end.mk, base = clamp(0.3 + 0.34 * mk, 0, 0.75); for (let i = 0; i < NS; i++) { const z = D.z1 + 1 + i * GAP, k = X.posts.reduce((a, b) => Math.max(a, Math.abs(z - b.z) < 2 ? Math.min(1, b.s) : 0), 0); const out = z > D.z0 - 1; const al = z > P.z + 6 || z < P.z - 30 ? 0 : Math.min(0.97, base * 1.05 + k * 0.4), v = al ? 1 : 0; m4.makeScale(v * (out ? 8 : D.half * 2 + 0.05), v * (out ? 5.4 : 3.9), 1).setPosition(D.c, 0, out ? z + 0.7 : z); sheets.setMatrixAt(i, m4); sa.setX(i, al); }
    sheets.instanceMatrix.needsUpdate = sa.needsUpdate = true; roof.material.uniforms.k.value = clamp(0.45 + 0.5 * mk, 0, 1); gate.material.uniforms.k.value = clamp((P.z - D.z1 - 5) / 12, 0, 1) * 0.85;
  }
  X.dots = f => { if (X.on) for (const p of X.men) f(p.x, p.z); };
})();
