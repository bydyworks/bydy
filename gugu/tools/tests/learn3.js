// 튜토리얼 자리 검사(빨리 감기): 단지 곳곳에서, 여러 방향을 보고 시작해도 여덟 걸음이 모두 갈 수 있는 곳에 놓이고 끝까지 되는지. 로봇은 걷고 겨누기만 하고, 6초가 지나도 안 맞으면 다가간다
// node learn3.js [몇 곳]
const { chromium } = require('playwright'), N = +process.argv[2] || 60;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async k => {
    const p = await b.newPage({ viewport: { width: k ? 200 : 400, height: k ? 400 : 200 } }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 500)));
    await p.addInitScript(() => { const real = requestAnimationFrame.bind(window); window.__man = false; window.requestAnimationFrame = f => { if (window.__man) { window.__f = f; return 1; } return real(t => { if (window.__man) window.__f = f; else f(t); }); }; localStorage.setItem('gugu3', '{"q":0,"snd":false,"tut":false,"op":3,"tv":9,"sw":true}'); });
    await p.goto('file://' + require('path').resolve(__dirname, '../..') + '/index.html'); await p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready, null, { timeout: 60000 });
    return p.evaluate(async ([k, N]) => {
      const G = GUGU, D = G.dbg, W = G.world, P = D.P, I = G.input, o = { 곳: 0, 못끝냄: [], 걸린초: {}, 뒤쪽: {}, 길없음: {} }; D.rd.render = () => {}; window.__man = true; let t = performance.now() + 1e5, drive = null, tap = false, mop = false;
      I.touch = true; I.auto = true;
      I.poll = () => { I.f = I.s = 0; I.fire = tap; I.melee = mop; tap = mop = false; if (!drive) return; const [gx, gz, walk] = drive; let to = [gx, gz]; if (walk && !W.walkable(P.x, P.z, gx, gz)) { W.flowTo(gx, gz); /* 벽에 붙으면 벽 속 빈칸으로 잡힐 때가 있어 둘레에서도 찾는다 */ for (const [a, b] of [[0, 0], [0, 0.7], [0, -0.7], [0.7, 0], [-0.7, 0]]) { const n = W.flowNext(P.x + a, P.z + b); if (n) { to = a || b ? [P.x + a * 2, P.z + b * 2] : n; break; } } } let q = (Math.atan2(P.x - to[0], P.z - to[1]) - P.yaw) % 6.2832; if (q > 3.1416) q -= 6.2832; if (q < -3.1416) q += 6.2832; I.dyaw = Math.max(-0.1, Math.min(0.1, q)); I.f = walk && Math.abs(q) < 0.6 ? Math.min(1, Math.hypot(gx - P.x, gz - P.z)) : 0; };
      const go = (s, f) => { for (let i = 0; i < s * 30; i++) { t += 33.4; const g = window.__f; window.__f = null; g(t); if (f && f()) return true; } return false; };
      /* 흡연부스 안은 뺀다 */ let sd = k * 77 + 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; await D.loadStage(G.ORDER[0]); D.run();
      const spots = k ? [] : [[30, 37.4, 0], [30.3, 34.6, 0.2], [30, 36, 3.1]]; while (spots.length < N / 2) { const x = 1 + R() * 58, z = 3 + R() * 37, y = W.floorAt(x, z); if (y > -1 && y < 0.3 && !(x < 7.6 && z < 7.4) && W.overlap(x, y + 0.05, z, 0.34, 1.7) < 0) { W.flowTo(30, 29); if (W.flowNext(x, z)) spots.push([x, z, R() * 6.28]); } }
      const ID = ['move', 'look', 'tap', 'aim', 'gun', 'swap', 'fill', 'mop'], id = () => document.body.dataset.learn, foe = () => G.enemies().find(e => e.dummy && e.st !== 'dead');
      for (const s of spots) {
        o.곳++; Object.assign(P, { x: s[0], z: s[1], y: W.floorAt(s[0], s[1]), yaw: s[2], vx: 0, vy: 0, vz: 0 }); D.S.owned[5] = false; D.S.w = 0; D.startLearn(); drive = null; tap = mop = false; let why = '';
        for (const k of ID) {
          if (!go(4, () => id() === k)) { why = k + ' 시작 안 함'; break; }
          if (k === 'aim') { const e = foe(), a = Math.atan2(P.x - e.x, P.z - e.z) - P.yaw, q = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); o.옆으로 = Math.min(o.옆으로 ?? 9, +q.toFixed(2)); }
          const at = k === 'fill' ? D.hyd.find(h => h.on).at : /^(aim|look|tap|swap|mop)$/.test(k) ? null : D.les.go || D.les.at; if (at) { const a = Math.atan2(P.x - at[0], P.z - at[2]) - P.yaw; if (Math.cos(a) < 0) o.뒤쪽[k] = (o.뒤쪽[k] || 0) + 1; if (!W.walkable(P.x, P.z, at[0], at[2])) o.길없음[k] = (o.길없음[k] || 0) + 1; }
          let n = 0, sw = 0; const s0 = D.S.shots; let goo = 0; const ok = go(25, () => { n++; if (k === 'aim') { const e = foe(); drive = e ? [e.x, e.z, n > 180 && Math.hypot(e.x - P.x, e.z - P.z) > 3 ? 1 : 0] : null; } else if (k === 'tap') { drive = null; if (n < 30 && D.S.shots !== s0) o.못끝냄.push('누르기 전에 물이 나감'); tap = n >= 30 && n % 12 === 0; } else if (k === 'mop') { drive = null; if (document.querySelector('#goo canvas:not(.off)')) goo++; mop = goo > 250; } else if (k === 'look') { const a = D.les && D.les.at; drive = a ? [a[0], a[2], 0] : null; if (D.les && D.les.i === 1 && I.fire) o.못끝냄.push('화면 돌리기에서 물이 나감'); } else if (k === 'swap') { drive = null; if (n % 20 === 0) G.nextWeapon(); } else drive = [at[0] + (k === 'fill' ? 0.9 : 0), at[2], 1]; return id() !== k; });
          drive = null; (o.걸린초[k] = o.걸린초[k] || []).push(n / 30); if (!ok) { const e = foe(); why = k + ' 못 함' + (e ? ' 비둘기 ' + [e.x, e.y, e.z].map(v => v.toFixed(1)) + ' 물 ' + D.S.water.toFixed(0) + ' 보임 ' + W.sees(P.x, P.y + 1.5, P.z, e.x, e.y + 1, e.z) + ' 걸어감 ' + W.walkable(P.x, P.z, e.x, e.z) : at ? ' 목표 ' + at.map(v => v.toFixed(1)) : ''); break; }
        }
        if (!why && document.querySelector('#goo canvas:not(.off)')) why = '침이 남음'; if (!why && !go(4, () => !D.les)) why = '안 끝남'; if (!why) { go(0.3); const n = G.enemies().filter(e => !e.legal).length; if (n !== 4 || D.S.killed) why = '끝난 뒤 비둘기 ' + n; }
        if (why) o.못끝냄.push(s.map(v => +v.toFixed(1)).join(',') + ' ' + why + ' (' + P.x.toFixed(1) + ',' + P.z.toFixed(1) + ')'); if (D.les) { D.les.t0 = 0; G.skipLearn(); } for (const e of G.enemies()) if (!e.legal) { e.a.free(); e.gone = true; } D.pend.length = 0; go(0.1);
      }
      for (const k in o.걸린초) { const L = o.걸린초[k].sort((a, b) => a - b); o.걸린초[k] = '보통 ' + L[L.length >> 1].toFixed(1) + ', 가장 길게 ' + L.at(-1).toFixed(1); } return o;
    }, [k, N]);
  };
  const r = await Promise.all([run(0), run(1)]); console.log(JSON.stringify(r, null, 1)); const bad = r.some(o => o.못끝냄.length); console.log(bad ? '문제 있음' : '모두 통과'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
