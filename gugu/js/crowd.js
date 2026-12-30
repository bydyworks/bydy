// 스몸비 골목(지도에 G.CROWD가 있을 때, 특별 단계). 폰만 보고 걷는 사람들이 몸으로 막고, 그 사이에서 비둘기가 제자리를 맴돌며 연기를 뿜는다.
// 규칙: 1) 맑은 곳의 사람은 출구 쪽이나 내 쪽으로 걷고, 부딪치면 잠깐 막혔다가 비켜 간다  2) 연기에 든 사람은 콜록대며 한 줄로 뭉쳐 길을 완전히 막는다
//       3) 그 연기를 뿜던 비둘기를 끄면 연기가 걷히고 양옆으로 비켜서 길이 열린다  4) 물을 맞은 사람은 고개를 들고 잠깐 비켜 준다(벌점 없음)
// 사람은 비둘기나 흡연구역 손님(game.js의 E)과 따로 둔다. 같은 목록에 넣으면 민원, 자동 조준, 끈 담배 수가 꼬인다
(() => {
  'use strict';
  const G = window.GUGU, T3 = THREE, FX = G.fx, A = G.audio, R = Math.random, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = 6.2832;
  // lane 걷는 줄이 가운데에서 떨어진 거리, side 벽에 붙어 비켜선 자리, r 몸의 반지름, knot 연기에 뭉쳤을 때의 반지름과 좌우 자리, shove 맑은 곳에서 밀리는 빠르기(m/초), trio 나란히 걷는 셋이 밀리는 빠르기
  const MAN = { lane: 0.86, side: 1.0, r: 0.33, kr: 0.42, kx: 0.56, shove: 1.1, trio: 0.35, h: 1.46 };
  const TIME = { late: 15, dps: 7, tick: 0.4 }, NOON = 13 * 3600;
  const X = G.crowd = { on: false, reach: Infinity, clock: 0, men: [], knots: [], open: false }; let c = null, D = null, hurtT = 0, coughT = 0, told = {}, sT = 0, t = 0;

  // ---------- 사람 그림: 상자로 만든 임시 모습 ----------
  // 상자마다 [너비, 높이, 두께, x, y, z, 앞으로 숙임, 색 이름, 빛]. +z가 얼굴 쪽이다. 등 뒤에는 가방, 얼굴 앞에는 폰 불빛이 있어서 어느 쪽으로 걷는지 멀리서도 보인다
  const MAXM = 34, PARTS = [
    [0.15, 0.66, 0.17, 0.1, 0.33, 0, 0, 'pant', 0, 1], [0.15, 0.66, 0.17, -0.1, 0.33, 0, 0, 'pant', 0, -1], [0.44, 0.5, 0.25, 0, 0.88, 0.02, 0.2, 'coat', 0], [0.13, 0.36, 0.14, 0.27, 0.93, 0.07, -0.5, 'coat', 0], [0.13, 0.36, 0.14, -0.27, 0.93, 0.07, -0.5, 'coat', 0],
    [0.46, 0.1, 0.12, 0, 0.86, 0.26, 0, 'coat', 0], [0.27, 0.25, 0.26, 0, 1.25, 0.12, 0.5, 'skin', 0], [0.29, 0.13, 0.28, 0, 1.36, 0.06, 0.5, 'hair', 0], [0.07, 0.07, 0.1, 0, 1.19, 0.28, 0.5, 'nose', 0], [0.34, 0.4, 0.15, 0, 0.92, -0.2, 0.2, 'bag', 0],
    [0.1, 0.17, 0.02, 0, 0.98, 0.35, -0.5, 'phone', 0], [0.085, 0.15, 0.012, 0, 0.985, 0.334, -0.5, 'glow', 1], [0.23, 0.15, 0.012, 0, 1.225, 0.262, 0.5, 'glow', 0.62],
  ];
  const COATS = [[0.42, 0.43, 0.46], [0.3, 0.33, 0.4], [0.56, 0.55, 0.52], [0.36, 0.4, 0.38], [0.5, 0.44, 0.42]], BAGS = [[0.16, 0.17, 0.2], [0.45, 0.26, 0.14], [0.2, 0.3, 0.44], [0.5, 0.42, 0.2]], ONE = { pant: [0.2, 0.21, 0.25], skin: [0.5, 0.42, 0.36], hair: [0.12, 0.11, 0.11], nose: [0.95, 0.5, 0.52], phone: [0.05, 0.05, 0.06], glow: [0.66, 0.9, 1] };
  let mesh = null, ic = null, blob = null, sheets = null, sa = null, roof = null, gate = null; const m4 = new T3.Matrix4(), mP = new T3.Matrix4(), q4 = new T3.Quaternion(), eu = new T3.Euler(0, 0, 0, 'YXZ'), vp = new T3.Vector3(), vs = new T3.Vector3(), lit = [1, 1, 1];
  const inst = 'varying vec3 vW; varying float vD;', put = 'vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e;';
  const noise = () => { const n = 64, d = new Uint8Array(n * n * 4), lay = k => { const g = Float32Array.from({ length: k * k }, R), s = v => v * v * (3 - 2 * v); return (x, y) => { const a = x / n * k, b = y / n * k, i = a | 0, j = b | 0, u = s(a - i), v = s(b - j), q = (p, r) => g[(r % k) * k + p % k]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }, a = lay(4), b = lay(8), e = lay(16); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = (a(x, y) * 0.5 + b(x, y) * 0.32 + e(x, y) * 0.18) * 255; d.fill(v, (y * n + x) * 4, (y * n + x) * 4 + 4); } const tx = new T3.DataTexture(d, n, n); tx.wrapS = tx.wrapT = T3.RepeatWrapping; tx.magFilter = tx.minFilter = T3.LinearFilter; tx.needsUpdate = true; return tx; };
  const GAP = 3, NS = 24;   // 골목을 가로지르는 연기 막: 3m마다 한 장
  function build() {
    const box = new T3.BoxGeometry(1, 1, 1), n = MAXM * PARTS.length; ic = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4); box.setAttribute('ic', ic);
    mesh = new T3.InstancedMesh(box, new T3.ShaderMaterial({ uniforms: { ...G.shared }, vertexShader: `attribute vec4 ic; varying vec4 vC; ${inst} void main(){ vC=ic; ${put} }`, fragmentShader: `varying vec4 vC; ${G.GLSL_FOG} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float s=.66+.3*n.y+.14*n.z+.06*n.x; vec3 l=vC.rgb*s; gl_FragColor=vec4(mix(fogged(l+vC.rgb*dyn()),vC.rgb,vC.a),1.); }` }), n); mesh.frustumCulled = false; G.scene.add(mesh);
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
  // lane: 오른쪽으로 걷는다. 출구로 가는 사람(-1)은 내가 보기에 오른쪽, 내 쪽으로 오는 사람(1)은 왼쪽
  const laneOf = dir => dir < 0 ? 1 : -1;
  function man(z, dir, o = {}) { const ln = laneOf(dir), p = { x: D.c + ln * MAN.lane, z, dir, ln, v: dir < 0 ? 0.7 + R() * 0.25 : 0.85 + R() * 0.3, st: 'walk', t: 0, k: null, slot: null, side: ln, shy: 0, hit: 0, up: 0, ph: R() * TAU, wv: R() * TAU, yaw: dir < 0 ? Math.PI : 0, s: 0.95 + R() * 0.08, coat: COATS[R() * COATS.length | 0], bag: BAGS[R() * BAGS.length | 0], pack: R() < 0.75, sp: 0, trio: -1, wet: 0, cough: R() * 2, r: MAN.r, ...o }; X.men.push(p); return p; }
  X.reset = ctx => {
    c = ctx; X.on = !!G.CROWD; X.men = []; X.knots = []; X.open = false; X.reach = Infinity; if (X.on || mesh) { if (!mesh) build(); for (const o of all()) o.visible = X.on; } if (!X.on) return;
    D = G.CROWD; X.reach = D.reach; X.clock = D.clock; hurtT = coughT = sT = t = 0; told = {};
    X.knots = D.knots.map((k, i) => { const z = k.birds.map(b => G.ZONES[b][0][1]), a = Math.max(...k.rows) + 0.95, b = Math.min(...z) - 1.7, o = { i, at: k.birds.map(q => G.ZONES[q][0]), birds: [], n: k.birds.length, a, b, s: 1, live: true, done: false }; for (const r of k.rows) for (const s of [-1, 1]) man(r, s < 0 ? 1 : -1, { st: 'knot', k: o, slot: [D.c + s * MAN.kx, r + (R() - 0.5) * 0.2], x: D.c + s * MAN.kx, r: MAN.kr }); if (k.rows.length === 1) man(k.rows[0] - 0.55, 1, { st: 'knot', k: o, slot: [D.c, k.rows[0] - 0.55], x: D.c, r: MAN.kr }); return o; });   // 한 줄뿐이면 가운데 뒤에 한 명 더: 없으면 두 사람이 화면 밖에 서서 보이지 않는 벽처럼 느껴진다
    for (const [z, d] of D.walk) man(z, d); if (D.trio) for (let i = 0; i < 3; i++) man(D.trio + (i === 1 ? 0.12 : 0), -1, { x: D.c + (i - 1) * 0.88, trio: i, r: 0.4, v: 0.45, yaw: Math.PI });
    roof.scale.set(D.half * 2 + 0.1, 1, D.z0 - D.z1); roof.position.set(D.c, 3.05, (D.z0 + D.z1) / 2); gate.scale.set(D.half * 2.1, 5.2, 1); gate.position.set(D.c, 0, D.z1 - 0.4); for (let i = 0; i < NS; i++) sa.setY(i, R());
    const E = $('road'); E.classList.remove('hidden', 'late'); E.classList.add('clk'); $('roadA').textContent = '골목'; $('roadS').style.width = '0%'; $('roadG').replaceChildren(...X.knots.map(k => { const i = document.createElement('i'); i.style.left = pct(k.a) + '%'; return i; })); bar(); paint(0);
  };
  X.clear = () => { X.on = false; X.reach = Infinity; if (mesh) for (const o of all()) o.visible = false; $('road').classList.add('hidden'); };
  const pct = z => clamp((G.START.z - z) / (G.START.z - D.exit) * 100, 0, 100);
  X.stamp = () => { const s = NOON - Math.ceil(X.clock), h = Math.floor(s / 3600); return (h > 12 ? h - 12 : h) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function bar() { $('roadZ').textContent = X.stamp(); $('roadP').style.left = pct(c.P.z) + '%'; $('roadG').childNodes.forEach((n, i) => n.className = X.knots[i].done ? 'open' : ''); }
  X.goal = () => X.on && !G.end.on ? [D.c, 0, 3] : null;
  const live = z => X.knots.find(k => k.live && z < k.a && z > k.b);
  // 이 비둘기의 연기 뭉치
  const own = e => e.kn ||= X.knots.find(k => k.at.some(q => Math.hypot(q[0] - e.home[0], q[1] - e.home[1]) < 0.1));

  // ---------- 몸으로 막기 ----------
  const smoky = p => p.st === 'knot';
  const stay = p => { const w = D.half - p.r; if (p.z < D.z0 && p.z > D.z1) p.x = clamp(p.x, D.c - w, D.c + w); };
  // 둥근 몸 하나를 비켜 세운다. give는 이번 프레임에 그쪽이 밀려 줄 수 있는 거리. 부딪친 세기를 돌려준다
  function shove(o, r, give) {
    const P = c.P, dx = P.x - o.x, dz = P.z - o.z, m = P.r + r, d = Math.hypot(dx, dz) || 0.01; if (d >= m || P.y > 1.35) return -1; const nx = dx / d, nz = dz / d, g = Math.min(m - d, give), px = P.x, pz = P.z; if (g > 0) { o.x -= nx * g; o.z -= nz * g; }
    const q = m - d - g; P.x += nx * q; if (G.world.overlap(P.x, P.y + 0.05, P.z, P.r, P.h - 0.1) >= 0) P.x = px; P.z += nz * q; if (G.world.overlap(P.x, P.y + 0.05, P.z, P.r, P.h - 0.1) >= 0) P.z = pz; if (P.x === px && nx * q && P.vz * nz < 0) P.vz = 0;   // 벽에 낀 채로 느린 화면에서 조금씩 새어 나가지 않게
    const vn = P.vx * nx + P.vz * nz, over = vn + o.give; if (over < 0) { P.vx -= nx * over; P.vz -= nz * over; } return Math.max(0, -vn);
  }
  X.move = dt => {
    if (!X.on) return; const P = c.P; if (G.end.on) { if (P.z < 6) { P.z = 6; P.vz = Math.max(0, P.vz); } return; }   // 끝 장면: 문에 코를 박지 않게 마당에서 멈춘다
    // 벽을 타고 뛰다가 소화전 자리에 걸리면 밖으로 미끄러져 나온다. 옆으로 밀고 들어가면 숨을 수 있다
    const I = G.input, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), fx = Math.abs(-sn * I.f + cs * I.s), fz = Math.abs(cs * I.f + sn * I.s), ex = P.x - D.c; if (P.z < D.z0 && P.z > D.z1 && Math.abs(ex) > D.half - P.r + 0.01 && fz > 0.5 && fz > fx && Math.abs(P.vz) < 0.8) P.vx = -Math.sign(ex) * 5;
    for (let n = 0; n < 2; n++) for (const p of X.men) {
      if (Math.abs(p.z - P.z) > 1.2) continue; p.give = smoky(p) ? 0 : p.trio >= 0 ? MAN.trio : MAN.shove; const v = shove(p, p.r, p.give * dt / 2); if (v < 0) continue; stay(p);
      const fresh = c.S.time - (p.felt ?? -9) > 0.25; p.felt = c.S.time; if (!smoky(p) && p.trio < 0 && Math.abs(P.x - D.c) > 0.6) { p.side = -Math.sign(P.x - D.c); p.shy = 1.1; } else if (!smoky(p) && p.trio < 0 && p.st !== 'aside') { if (p.shy <= 0) p.side = Math.abs(p.x - P.x) > 0.12 ? Math.sign(p.x - P.x) : p.ln; p.shy = 1.1; } p.touch = c.S.time;
      if (fresh && v > 1.6 && c.S.time > p.hit) { p.hit = c.S.time + 0.9; X.bumps = (X.bumps || 0) + 1; c.shake(0.22); c.buzz(22); c.play('land'); p.up = Math.max(p.up, smoky(p) ? 0 : 0.5); c.pop(p, smoky(p) ? '콜록!' : p.trio >= 0 ? '…그래서 말이야' : '어이쿠', false); if (smoky(p)) tell('knot', '사람들이 연기에 뭉쳐서 안 비킨다. 비둘기를 꺼라'); else if (p.trio >= 0) tell('trio', '셋이 나란히 걸으면 안 비킨다. 물을 뿌려라'); else tell('bump', '폰 보느라 못 본다. 물을 뿌리면 비켜 준다'); }
    }
    for (const e of c.foes()) if (e.T.leash && Math.abs(e.z - P.z) < 1.4) { e.give = 0; shove(e, e.r + 0.05, 0); }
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
    p.wet = 1; if (smoky(p)) { if (c.S.time > p.hit) { p.hit = c.S.time + 1.2; c.pop(p, '콜록!', false); tell('knot', '사람들이 연기에 뭉쳐서 안 비킨다. 비둘기를 꺼라'); } return; }
    X.wets = (X.wets || 0) + 1; const L = p.trio >= 0 ? X.men.filter(o => o.trio >= 0) : [p]; for (const o of L) { if (o.st === 'aside' && o.t < 1.4) { o.t = Math.min(o.t, 0.3); continue; } const f = o.st !== 'aside'; o.side = o.trio === 0 ? -1 : o.trio > 0 ? 1 : Math.abs(o.x - D.c) > 0.2 ? Math.sign(o.x - D.c) : o.ln; o.tz = o.trio === 1 ? o.z - 1.05 : null; o.st = 'aside'; o.t = 0; o.for = o.trio >= 0 ? 3 : 2.4; o.trio = -1; o.r = MAN.r; if (f) c.pop(o, o === p ? '앗!' : '아이고', o === p); } if (L[0] === p || L.length > 1) c.play('pick');
  };
  X.sweep = (fx, fz, range) => { if (!X.on) return 0; let n = 0; const P = c.P; for (const p of X.men) { const x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z) || 0.01; if (d < range && (x * fx + z * fz) / d > 0.6) { n++; FX.splash(p.x, 1.1, p.z, -x / d, 0.4, -z / d, 5, 0.7); X.wet(p); } } return n; };
  // 겨눌 비둘기가 없을 때, 방금 몸으로 막은 사람을 겨눈다. 지나가는 사람에게 물을 낭비하지는 않는다. hand: 직접 쏠 때는 겨눈 사람이면 누구든
  X.target = (eye, hx, hz, hand) => { if (!X.on) return null; let best = null, bd = hand ? 5 : 3.4; for (const p of X.men) { if (smoky(p) || p.st === 'aside' || !hand && !(p.trio >= 0 && p.z < c.P.z) && !(c.S.time - (p.touch ?? -9) < 0.5)) continue; const x = p.x - eye.x, y = 1.15 - eye.y, z = p.z - eye.z, l = Math.hypot(x, z) || 0.01, d = Math.hypot(x, y, z); if (d < bd && (x * hx + z * hz) / l > (hand ? 0.97 : 0.8)) { bd = d; best = [x / d, y / d, z / d, null, d, true]; } } return best; };

  // ---------- 연기 ----------
  // 비둘기가 뿜을 때 입에서 내 쪽으로 뻗는 연기. 날아오는 고리와 함께 나간다
  X.blow = (e, a) => { e.a.mouth(vp); for (let i = 0; i < 12; i++) { const v = 2.5 + R() * 4.5, q = a + (R() - 0.5) * 0.22; FX.p(vp.x, vp.y, vp.z, Math.sin(q) * v, (R() - 0.6) * 0.5, Math.cos(q) * v, 1.1 + R() * 0.7, 0.16, 0.9, 0.89, 0.86, 0.5, 1, -0.03, 0.9, 1.1); } if (own(e)) own(e).s = Math.min(1.25, own(e).s + 0.25); };
  const puff = (z, sz, a, life) => FX.p(D.c + (R() - 0.5) * D.half * 1.7, 0.25 + R() * 2.5, z, (R() - 0.5) * 0.35, 0.05 + R() * 0.1, (R() - 0.5) * 0.5, life, sz, 0.8, 0.79, 0.76, a, 1, 0, 0.5);
  function smoke(dt) {
    const P = c.P, thick = clamp(G.end.mk + 0.6, 0, 1.6); for (let n = dt * 15 * thick; n > 0; n--) if (R() < n) puff(P.z + 1.5 - R() ** 1.4 * 14, 1.2 + R() * 0.9, 0.24, 3);
    for (const k of X.knots) { if (k.s < 0.05 || P.z < k.b - 5 || P.z > k.a + 17) continue; for (let n = dt * 13 * k.s; n > 0; n--) if (R() < n) puff(k.b + R() * (k.a - k.b), 0.9 + R() * 0.8, 0.3, 2.2); }
  }

  // ---------- 매 프레임 ----------
  function burst(k) {
    k.live = false; k.done = true; c.play('fan'); for (let i = 0; i < 26; i++) FX.p(D.c + (R() - 0.5) * D.half * 1.8, 0.3 + R() * 1.8, k.b + R() * (k.a - k.b), (R() - 0.5) * 0.6, 2.6 + R() * 2.4, (R() - 0.5) * 0.6, 0.9 + R() * 0.5, 0.9, 0.92, 0.92, 0.9, 0.4, 1, -0.4, 1.2, 0.6);
    let n = 0; for (const p of X.men) if (p.k === k) { p.k = null; p.st = 'aside'; p.t = -n * 0.05; p.for = 1.5 + R() * 0.5; p.side = p.ln; p.tz = null; p.r = MAN.r; if (n++ === 0) c.pop(p, '휴…', true); }
    if (X.knots.every(q => q.done)) { X.open = true; $('road').classList.remove('late'); c.play('chime'); c.toast('길이 열렸다! 출구로', 'good', 3); }
  }
  X.step = dt => {
    if (!X.on) return; const P = c.P, S = c.S, end = G.end.on; t += dt;
    // 비둘기가 다 꺼진 뭉치는 연기가 걷힌다
    for (const k of X.knots) k.birds.length = 0; for (const e of c.foes()) { const k = own(e); if (k) k.birds.push(e); }
    for (const k of X.knots) { if (k.live && !k.birds.length) burst(k); const want = k.live && !end ? 0.6 + 0.4 * k.birds.length / k.n : 0; k.s += clamp(want - k.s, -dt * (k.live ? 0.35 : 2.4), dt * 1.5); }
    for (const p of X.men) walk(p, dt, P); X.men = X.men.filter(p => p.z > 3.4 && p.z < 85); smoke(dt); paint(dt); if (end) { $('road').classList.add('hidden'); return; }
    // 연기 속에 있으면 숫자가 준다
    const k = live(P.z); if ((hurtT -= dt) < 0) { hurtT = TIME.tick; if (k && k.s > 0.3) { X.in = (X.in || 0) + TIME.tick; c.breath(TIME.dps * TIME.tick * Math.min(1, k.s)); } }
    if ((coughT -= dt) < 0) { coughT = 0.9 + R() * 1.3; const L = X.men.filter(p => smoky(p) && Math.abs(p.z - P.z) < 13); if (L.length) { const p = L[R() * L.length | 0]; p.cough = 0.5; A.at(p.x, p.z, 'cough', 0.55); } }
    if (P.z < D.exit) return c.out();
    if (!X.open) { const t0 = X.clock; X.clock = Math.max(0, X.clock - dt); $('road').classList.toggle('late', X.clock < TIME.late); if (t0 > TIME.late && X.clock <= TIME.late) { c.play('hurry'); c.toast('1시가 다 됐다! 서둘러', 'bad', 1.8); } if (X.clock < TIME.late && Math.ceil(t0) !== Math.ceil(X.clock)) c.play('tick'); if (X.clock <= 0) { bar(); return c.late(); } }
    bar();
  };
  // 사람 하나의 걸음
  function walk(p, dt, P) {
    p.wv += dt; p.t += dt; p.shy -= dt; p.wet = Math.max(0, p.wet - dt * 0.4); p.cough = p.cough > 0 && p.cough < 0.6 ? p.cough - dt : p.cough; let tx = D.c, vz = 0, look = 0; const x0 = p.x, z0 = p.z;
    if (p.st === 'knot') { tx = p.slot[0] + Math.sin(p.wv * 1.3) * 0.03; vz = clamp((p.slot[1] - p.z) * 3, -1, 1); }
    else if (p.st === 'aside') { tx = D.c + p.side * MAN.side; look = 1; if (p.tz !== null && p.tz !== undefined) vz = clamp((p.tz - p.z) * 5, -2.2, 2.2); if (p.t > p.for) { p.st = 'walk'; p.shy = 0.8; } }
    else {
      // 폰을 보느라 가운데로 슬금슬금 흘러나온다
      const drift = p.trio >= 0 ? 0 : 0.5 * Math.max(0, Math.sin(p.wv * 0.8)) ** 2; tx = p.trio >= 0 ? D.c + (p.trio - 1) * 0.88 : p.shy > 0 ? D.c + p.side * MAN.side : D.c + p.ln * (MAN.lane - drift); vz = p.dir * p.v; if (p.trio >= 0 && P.z - p.z > 13) vz = 0;
      // 앞이 연기거나 사람이면 멈춰 선다. 폰을 보느라 돌아가지 않는다
      for (const k of X.knots) if (k.live && (p.dir < 0 ? p.z > k.a - 0.1 && p.z + vz * 0.2 < k.a + 0.5 : p.z < k.b + 0.1 && p.z + vz * 0.2 > k.b - 0.5)) vz = 0;
      for (const o of X.men) if (o !== p && Math.abs(o.x - p.x) < 0.6 && (o.z - p.z) * p.dir > 0 && Math.abs(o.z - p.z) < 0.85) { vz = p.st === 'walk' && o.trio >= 0 && p.trio >= 0 ? vz : 0; break; }
    }
    const v = p.st === 'aside' ? 2.6 : p.st === 'knot' ? 1.4 : p.shy > 0 ? 1.5 : 0.7; let nx = p.x + clamp(tx - p.x, -v * dt, v * dt), nz = p.z + vz * dt; if (p.z < D.z1 + 0.6) nx = p.x + p.ln * dt * 0.8;
    // 내 몸을 뚫고 지나가지는 않는다. 맑은 곳에서 내 쪽으로 오다 닿으면 옆으로 비켜 간다
    const m = P.r + p.r, d0 = Math.hypot(p.x - P.x, p.z - P.z), d1 = Math.hypot(nx - P.x, nz - P.z); if (d1 < m && d1 < d0 && !G.end.on) { nz = p.z; if (Math.hypot(nx - P.x, nz - P.z) < Math.min(m, d0)) nx = p.x; if (p.st === 'walk') { p.touch = c.S.time; if (p.trio < 0 && p.shy <= 0) { p.side = Math.abs(p.x - P.x) > 0.1 ? Math.sign(p.x - P.x) : P.x > D.c ? -1 : 1; p.shy = 1.4; } } }
    p.x = nx; p.z = nz; stay(p); if (p.st !== 'knot') for (const o of X.men) if (o !== p && Math.abs(o.z - p.z) < 0.7) { const x = p.x - o.x, z = p.z - o.z, q = Math.hypot(x, z) || 0.01, w = (p.r + o.r) * 0.92; if (q < w) { const k = Math.min(w - q, dt * 1.2); p.x += x / q * k * 0.4; p.z += z / q * k; stay(p); } }
    p.up += clamp(look - p.up, -dt * 2, dt * 6); p.sp = Math.hypot(p.x - x0, p.z - z0) / (dt || 1); p.ph += p.sp * dt * 5.2;
  }
  // 상자를 세운다
  function paint(dt) {
    if (!mesh) return; let n = 0; const P = c.P, set = (i, col, k, em) => ic.setXYZW(i, col[0] * k[0], col[1] * k[1], col[2] * k[2], em), W1 = [1, 1, 1];
    X.men.forEach((p, i) => {
      if (i >= MAXM) return; G.lightAt(p.x, clamp(p.z, 1, 86), lit); const g = G.shared.gain.value, L = lit.map(v => (v * 1.05 + 0.16) * g * (1 - 0.25 * p.wet)), sw = Math.sin(p.ph) * Math.min(0.55, p.sp * 0.6), kn = smoky(p), hack = p.cough > 0 && p.cough < 0.6 ? Math.sin(p.cough * 25) * 0.12 : 0, lean = (kn ? 0.16 + hack : 0) - p.up * 0.18;
      eu.set(0, p.yaw + Math.sin(p.ph * 0.5) * 0.05, Math.sin(p.ph) * 0.02); q4.setFromEuler(eu); mP.compose(vp.set(p.x, Math.abs(Math.cos(p.ph)) * 0.02 * Math.min(1, p.sp), p.z), q4, vs.setScalar(p.s));
      for (const [w, h, d, x, y, z, rx, name, em, leg] of PARTS) {
        const head = y > 1.15, hide = name === 'bag' && !p.pack; let ry = rx, py = y, pz = z; if (leg) { ry = sw * leg; pz = Math.sin(-ry) * 0.33 * -1; } else { py += -lean * 0.1; pz += lean * (y - 0.6) * 0.9; ry += lean; } if (head) { ry -= p.up * 0.55; pz -= p.up * 0.03; py += p.up * 0.03; }
        eu.set(ry, 0, 0); q4.setFromEuler(eu); m4.compose(vp.set(x, py, pz), q4, hide ? vs.setScalar(0) : vs.set(w, h, d)).premultiply(mP); mesh.setMatrixAt(n, m4); const lamp = name === 'glow', face = lamp && head, k = face ? 1 - p.up * 0.9 : 1; set(n++, name === 'coat' ? p.coat : name === 'bag' ? p.bag : ONE[name], lamp ? [k, k, k] : L, lamp ? em * (0.35 + 0.65 * k) : 0);
      }
      m4.makeScale(1.05, 1, 0.95).setPosition(p.x, 0.022, p.z); blob.setMatrixAt(i, m4);
    });
    mesh.count = n; mesh.instanceMatrix.needsUpdate = ic.needsUpdate = true; blob.count = Math.min(MAXM, X.men.length); blob.instanceMatrix.needsUpdate = true;
    // 연기 막은 멀리 있는 것부터 그린다
    const mk = G.end.mk, base = clamp(0.3 + 0.34 * mk, 0, 0.75); for (let i = 0; i < NS; i++) { const z = D.z1 + 1 + i * GAP, k = X.knots.reduce((a, q) => Math.max(a, z < q.a + 1 && z > q.b - 0.5 ? q.s : 0), 0); const out = z > D.z0 - 1; const al = z > P.z + 6 || z < P.z - 30 ? 0 : Math.min(0.97, base * 1.05 + k * 0.4), v = al ? 1 : 0; m4.makeScale(v * (out ? 8 : D.half * 2 + 0.05), v * (out ? 5.4 : 3.9), 1).setPosition(D.c, 0, out ? z + 0.7 : z); sheets.setMatrixAt(i, m4); sa.setX(i, al); }
    sheets.instanceMatrix.needsUpdate = sa.needsUpdate = true; roof.material.uniforms.k.value = clamp(0.45 + 0.5 * mk, 0, 1); gate.material.uniforms.k.value = clamp((P.z - D.z1 - 5) / 12, 0, 1) * 0.85;
  }
  X.dots = f => { if (X.on) for (const p of X.men) f(p.x, p.z); };
})();
