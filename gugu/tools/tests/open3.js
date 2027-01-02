// 오프닝 속 튜토리얼 검사(빨리 감기): 물총을 어느 쪽에서 줍고 어디를 보며 걸어다녀도, 쏘기 걸음이 시작될 때 비둘기가 조준점 앞에 있지 않고, 제자리에서 화면만 돌려도 끝까지 되는지
// node open3.js [몇 판]
const { chromium } = require('playwright'), N = +process.argv[2] || 60;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async k => {
    const p = await b.newPage({ viewport: { width: k ? 200 : 400, height: k ? 400 : 200 } }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 500)));
    await p.addInitScript(() => { const real = requestAnimationFrame.bind(window); window.__man = false; window.requestAnimationFrame = f => { if (window.__man) { window.__f = f; return 1; } return real(t => { if (window.__man) window.__f = f; else f(t); }); }; localStorage.setItem('gugu3', '{"q":0,"snd":false,"tut":true,"op":3}'); });
    await p.goto('file://' + require('path').resolve(__dirname, '../..') + '/index.html'); await p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready, null, { timeout: 60000 });
    return p.evaluate(async ([k, N]) => {
      const G = GUGU, D = G.dbg, P = D.P, I = G.input, O = G.open, o = { 판: 0, 문제: [], 쏘기시작때: [], 달아남: 0, 쏘기걸린초: [] }; D.rd.render = () => {}; window.__man = true; let t = performance.now() + 1e5, drive = () => {}; await D.loadStage(G.ORDER[0]); D.run();
      I.touch = true; I.auto = true; I.poll = () => { I.f = I.s = 0; I.fire = false; drive(); }; let sd = k * 91 + 7; const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 16807) % 2147483647) / 2147483647);
      const ang = (x, z) => { const q = Math.atan2(P.x - x, P.z - z) - P.yaw; return Math.atan2(Math.sin(q), Math.cos(q)); }, look = (x, z, v) => { I.dyaw = Math.max(-v, Math.min(v, ang(x, z))); }, go = (s, f) => { for (let i = 0; i < s * 30; i++) { t += 33.4; const g = window.__f; window.__f = null; g(t); if (f()) return true; } return false; };
      while (o.판 < N / 2) {
        o.판++; const no = m => o.문제.push(o.판 + ' ' + m + ' (' + P.x.toFixed(1) + ',' + P.z.toFixed(1) + ' ' + P.yaw.toFixed(2) + ')'); drive = () => {}; JSON.parse(localStorage.gugu3).tut || (localStorage.gugu3 = '{}'); D.openGo(); if (D.les && !D.les.teach) D.les.teach = true; if (!go(12, () => O.at === 'gun')) { no('물총까지 못 감'); continue; }
        const off = R(-0.6, 0.6), side = R(-0.6, 0.6); drive = () => { look(30.3 + side, 34.6, 0.1); I.f = Math.abs(ang(30.3 + side, 34.6)) < 0.5 ? 1 : 0; }; if (!go(8, () => O.at !== 'gun')) { no('물총을 못 주움'); continue; }
        P.yaw += off; const wf = R() < 0.5 ? 0 : R(-1, 1), ws = R() < 0.5 ? 0 : R(-1, 1), v = R(0.02, 0.12), s0 = D.S.shots; drive = () => { const a = D.les && D.les.at; if (a) look(a[0], a[2], v); I.f = wf; I.s = ws; }; if (!go(15, () => O.at === 'tap')) { no('화면 돌리기 못 끝냄'); O.end(true); D.les && G.skipLearn(); continue; }
        // 쏴 보기: 저절로는 안 나가고, 톡 누르면 나가고, 비둘기를 보고 있어도 안 깎인다
        drive = () => { const e = O.foe(); if (e) look(e.x, e.z, 0.1); }; go(3, () => document.body.dataset.learn === 'tap'); go(1.5, () => false); if (D.S.shots !== s0) no('누르기 전에 나갔다'); { const e = O.foe(), h0 = e.hp; let n = 0; drive = () => { look(e.x, e.z, 0.1); I.fire = ++n % 10 === 0; }; if (!go(8, () => O.at === 'aim')) { no('쏴 보기 못 끝냄'); O.end(true); D.les && G.skipLearn(); continue; } if (e.hp !== h0) no('쏴 보다가 비둘기가 깎였다 ' + [h0, e.hp, e.coy, e.st]); } const s1 = D.S.shots;
        drive = () => {}; go(3, () => document.body.dataset.learn === 'aim'); go(0.8, () => false); const e = O.foe(), a0 = Math.abs(ang(e.x, e.z)); o.쏘기시작때.push(a0); if (D.S.shots !== s1) no('배우기도 전에 나갔다'); go(2, () => false); if (D.S.shots !== s1) no('가만히 있는데 저절로 나갔다 ' + a0.toFixed(2));
        let ran = false, n = 0; const vv = R(0.03, 0.12); drive = () => { n++; if (D.les && D.les.n === 2) ran = true; look(e.x, e.z, vv); }; if (!go(25, () => O.at === 'title')) { no('화면만 돌려서는 못 끔 비둘기 ' + [e.x, e.z].map(v => v.toFixed(1)) + ' ' + e.hp); } else { o.쏘기걸린초.push(n / 30); if (ran) o.달아남++; else no('안 달아남'); if (e.run) no('달아나는 중에 꺼짐'); } drive = () => {}; O.end(false); go(0.5, () => false);
        if (D.les) { D.les.t0 = 0; G.skipLearn(); } for (const e of G.enemies()) if (!e.legal) { e.a.free(); e.gone = true; } D.pend.length = 0; go(0.1, () => false);
      }
      for (const n of ['쏘기시작때', '쏘기걸린초']) { const L = o[n].sort((a, b) => a - b); o[n] = '가장 작게 ' + L[0]?.toFixed(2) + ', 보통 ' + L[L.length >> 1]?.toFixed(2) + ', 가장 크게 ' + L.at(-1)?.toFixed(2); } return o;
    }, [k, N]);
  };
  const r = await Promise.all([run(0), run(1)]); console.log(JSON.stringify(r, null, 1)); const bad = r.some(o => o.문제.length); console.log(bad ? '문제 있음' : '모두 통과'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
