// 단계마다 다른 할 일. STAGES[].goal이 있으면 물결 대신 이 규칙으로 흐르고, 끝나면 마지막 물결(보스)로 넘어간다
// train(지하철역): 도착하면 개찰구 앞과 승강장에서 이미 피우고 있다. 그다음 열차마다 비둘기가 쏟아져 내린다. 열차가 떠나기 전에 승강장의 담배를 모두 끈다
// seek(사무실): 숨어서 피우는 비둘기를 연기와 기침 소리로 찾는다. 화재경보가 다 차면 모두 뛰쳐나온다
(() => {
  'use strict';
  const G = window.GUGU, FX = G.fx, R = Math.random, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = G.goal = { on: null }; let c = null, st = null, t = 0, cue = null, seen = {};
  const hud = (a, f, b, hot) => { $('goal').className = X.on + (hot ? ' hot' : ''); $('goalA').textContent = a; $('goalF').style.width = clamp(f, 0, 1) * 100 + '%'; $('goalB').textContent = b; };
  X.off = () => { X.on = null; cue = null; $('goal').className = 'hidden'; };
  X.start = (ctx, stage) => { c = ctx; st = stage; X.on = st.goal; cue = null; seen = {}; (X.on === 'train' ? trainStart : seekStart)(); };
  X.step = dt => { if (X.on === 'train') trainStep(dt); else if (X.on === 'seek') seekStep(dt); };
  X.arrow = () => cue && cue.t > 0 ? cue.at : null;
  X.hurry = s => { t = Math.min(t, s); g = Math.max(g, FULL - s); };   // 검사용: 남은 시간을 줄인다
  const boss = () => { X.off(); c.boss(); };
  // '!종류'는 처음 나올 때 이름을 알린다
  const make = k => { const id = k.replace('!', ''), T = G.TYPES[id]; if (k[0] === '!' && !seen[id]) { seen[id] = 1; c.card(T.name, T.tip); } return id; };

  // ---------- 열차 ----------
  // HALL: 첫 열차 전에 와 있는 비둘기 [x, z, 종류]. 기둥과 개찰구에 몸이 닿지 않는 자리여야 한다(닿으면 끼었다가 천장으로 튄다)
  const STAY = [46, 50, 54], GAP = 2.6, DOORS = [12, 21, 30, 39], HALL = [[24.5, 30.2, 'n'], [30.4, 30.9, 'n'], [20, 30.9, 'r'], [32, 21, 'n'], [22.2, 22.6, 'n'], [15, 21, 'n']]; let n = 0, phase = '', queue = [], qt = 0, lost = 0, k = 0;
  X.DOORS = DOORS;
  const riders = () => c.all().filter(e => e.ride && e.st !== 'dead' && !e.gone);
  function trainStart() {
    n = 0; lost = 0; queue = []; phase = 'wait'; t = 10; c.train.hold();
    // 먼저 와 있던 비둘기들. 잠깐 피우다가 하나씩 알아챈다(nt가 0.6이 되면)
    HALL.forEach(([x, z, id], i) => Object.assign(c.spawn('plaza', id), { x, z, y: G.world.floorAt(x, z), home: [x, z], yaw: R() * 6.3, nt: -0.9 - i * 0.6, ride: true }));
    hud('열차 ' + (n + 1) + '/' + st.trains.length, 0, '');
  }
  function out() {
    const id = make(queue.shift()), x = DOORS[k++ % 4] + (R() - 0.5) * 0.8, e = c.spawn('plaza', id), y = G.TRAIN.y; Object.assign(e, { x, z: G.TRAIN.edge + 0.35, y: y + 0.02, home: [clamp(x + (R() - 0.5) * 8, 9, 43), 21 + R() * 4], vz: 6, vx: (R() - 0.5) * 3, yaw: 0, alert: true, cool: 1 + R() * 1.6, ride: true }); e.a.mesh.position.set(x, y, e.z);
    for (let i = 0; i < 4; i++) FX.smoke(x + R() - 0.5, y + 1 + R(), e.z, 2, 0.45); c.playE(e, 'wings');
  }
  function trainStep(dt) {
    t -= dt; const N = st.trains.length, left = riders().length + queue.length;
    if (phase === 'wait') { if (!n && left < 3) t = Math.min(t, 1.2); if (t < 0) { phase = 'come'; c.train.call(); c.toast(n ? '다음 열차가 들어온다!' : '열차가 들어온다!', 'bad', 1.8); } }
    else if (phase === 'come') { if (c.train.stopped()) { phase = 'stop'; t = STAY[n]; queue = st.trains[n].split(' '); qt = 0.5; k = R() * 4 | 0; c.wave(n); c.play('chime'); if (!n) c.toast('떠나기 전에 모두 꺼라!', 'bad', 2.6); } }
    else if (phase === 'stop') {
      if (queue.length && (qt -= dt) < 0 && c.count() < 12) { qt = 0.32; out(); }
      const s = Math.max(0, Math.ceil(t)); hud('출발 ' + (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'), t / STAY[n], '담배 ' + left, t < 10); if (t < 10 && Math.ceil(t + dt) !== Math.ceil(t) && t > 0) c.play('tick'); if (t < 10 && t + dt >= 10) { c.play('hurry'); c.toast('곧 출발! ' + left + '마리 남았다', 'bad', 1.8); }
      if (!left && !X.miss) { c.S.water = 100; c.play('full'); c.toast('정시 청소! 물 가득', 'good', 2.4); return leave(); }
      // 떠나기 직전에는 문으로 뛰어가 타 버린다
      if (t < 3.6) for (const e of riders()) { if (!e.board) { e.board = DOORS.reduce((a, d) => Math.abs(d - e.x) < Math.abs(a - e.x) ? d : a, 99); e.hid = 0; } if (Math.abs(e.z - G.TRAIN.edge) < 1 && Math.abs(e.x - e.board) < 1) gone(e); }
      if (t <= 0 || !left) { for (const e of riders()) gone(e); lost += k = X.miss; X.miss = 0; if (k) { const d = Math.min(12, k * 2); c.S.air = Math.max(1, c.S.air - d); c.cough(); c.toast(k + '마리를 놓쳤다! -' + d, 'bad', 2.6); } leave(); }
    } else if (phase === 'go' && c.train.away()) { if (++n < N) { phase = 'wait'; t = GAP; } else { const back = Math.min(5, lost); boss(); for (let i = 0; i < back; i++) c.later('street', i & 1 ? 'n' : 'r', 5 + i * 0.7); if (back) c.toast('놓친 비둘기들이 되돌아온다!', 'bad', 2.4); } }
  }
  X.miss = 0;
  function gone(e) { X.miss++; c.play('swing'); FX.feathers(e.x, e.y + 1, e.z, 0, -1, 6); c.free(e); }
  function leave() { phase = 'go'; queue = []; hud('열차 ' + Math.min(n + 2, st.trains.length) + '/' + st.trains.length, 0, ''); c.train.go(); }
  // 열차를 타러 뛰는 중이면 갈 곳을 준다
  X.board = e => X.on === 'train' && e.board ? [e.board, G.TRAIN.edge + 0.4] : null;

  // ---------- 숨바꼭질 ----------
  const FULL = 100, RATE = 0.45, FIND = 15; let g = 0, idle = 0, mates = [], alarmed = false, found = 0, total = 0;
  const hiders = () => c.all().filter(e => e.hide && e.st !== 'dead' && !e.gone);
  function seekStart() {
    g = 0; idle = 0; alarmed = false; found = 0; mates = st.mates.split(' '); const spots = [...G.HIDES].sort(() => R() - 0.5), who = st.hide.split(' '); total = who.length;
    who.forEach((id, i) => { const [x, z] = spots[i], e = c.spawn('plaza', id); Object.assign(e, { x, z, y: G.world.floorAt(x, z), home: [x, z], hide: true, yaw: R() * 6.3, ck: 2 + R() * 6, pf: R() }); e.h0 = e.h; e.sy = e.a.mesh.scale.y; e.h *= 0.68; e.a.mesh.scale.y *= 0.68; });
    t = 1.6; hud('화재경보', 0, '숨은 비둘기 ' + total);
  }
  // 숨어 있는 동안: 가만히 피우기만 한다. 연기 기둥이 칸막이 너머로 솟고, 가끔 기침하거나 라이터를 켠다
  X.hiding = (e, dt, d, see) => {
    e.a.play('idle'); if ((e.pf -= dt) < 0) { e.pf = 0.16; FX.p(e.x + (R() - 0.5) * 0.2, e.y + e.h * 0.95, e.z + (R() - 0.5) * 0.2, (R() - 0.5) * 0.12, 1.3, (R() - 0.5) * 0.12, 3.4, 0.3, 0.4, 0.43, 0.5, 0.8, 1, -0.02, 0.38); }
    if ((e.ck -= dt) < 0) { e.ck = 5 + R() * 5; c.playE(e, R() < 0.6 ? 'cough' : 'flick'); }
    const P = c.P, l = Math.hypot(e.x - P.x, e.z - P.z) || 1, f = (-Math.sin(P.yaw) * (e.x - P.x) - Math.cos(P.yaw) * (e.z - P.z)) / l; e.sn = d < 7.5 && (f > 0.8 || d < 1.6) && see(e.y + e.h * 0.8) ? (e.sn || 0) + dt : 0; if (e.sn > 0.12) X.find(e);
  };
  X.find = (e, quiet) => {
    if (!e.hide) return; e.hide = false; e.h = e.h0; e.a.mesh.scale.y = e.sy; e.alert = true; e.cool = 0.9 + R() * 0.6; e.vy = 3; for (let i = 0; i < 6; i++) FX.smoke(e.x + R() - 0.5, e.y + 0.6 + R(), e.z + R() - 0.5, 1.6, 0.5);
    if (quiet) return; found++; idle = 0; cue = null; g = Math.max(0, g - FIND); c.playE(e, 'alert'); c.pop(e, '들켰다!'); const T = G.TYPES[e.type]; if (T.tip && !seen[e.type]) { seen[e.type] = 1; c.card(T.name, T.tip); }
    for (let i = 0; i < 2 && mates.length; i++) c.later(['plaza', 'street', 'lot', 'cafe'][R() * 4 | 0], mates.shift(), 1.2 + i * 0.6); const n = hiders().length; if (n) c.toast(found === 1 ? n + '마리 더 숨어 있다' : n + '마리 남았다', 'info', 1.8); else c.toast('전부 찾아냈다!', 'good', 2);
  };
  function seekStep(dt) {
    const H = hiders(), n = H.length; if (t > 0) { t -= dt; if (t <= 0) c.toast('연기가 솟는 곳을 찾아라!', 'info', 2.6); } if (cue) cue.t -= dt;
    if (n && !alarmed) {
      g += n * RATE * dt; const was = g - n * RATE * dt; if (was < 75 && g >= 75) { c.play('hurry'); c.toast('화재경보가 곧 울린다!', 'bad', 2); }
      if (g >= FULL) { alarmed = true; g = FULL; c.play('bell'); c.shake(0.8); c.toast('화재경보! 모두 뛰쳐나온다', 'bad', 3); c.S.air = Math.max(1, c.S.air - 10); c.cough(); for (const e of H) X.find(e, true); }
      // 한참 못 찾으면 가장 가까운 놈이 크게 기침해 자리를 알린다
      if (c.count() - n < 3) idle += dt; if (idle > 11) { idle = 3; const e = H.sort((a, b) => Math.hypot(a.x - c.P.x, a.z - c.P.z) - Math.hypot(b.x - c.P.x, b.z - c.P.z))[0]; cue = { at: [e.x, e.y, e.z], t: 4.5 }; c.play('cough'); c.pop(e, '콜록!'); }
    }
    hud('화재경보', g / FULL, n ? '숨은 비둘기 ' + n : '담배 ' + c.count(), g > 75 && !!n);
    if (!n && c.count() + c.pend() <= 1) { if (!alarmed) { c.toast('경보 전에 다 찾았다!', 'good', 2.6); } boss(); }
  }
})();
