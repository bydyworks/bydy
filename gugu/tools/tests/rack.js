// 그리기는 꺼 둔다(느린 화면에서는 톡 치는 시간이 0.5초를 넘어 안 눌린 것으로 친다).
// 총 그림 줄: 그림 위에서 걷기 시작하고 총이 바뀌거나 새 총을 주워도 손을 떼면 멈추는지, 그림이 다른 단추와 겹치지 않는지. node rack.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === undefined ? '' : JSON.stringify(x)); };
  for (const [w, h, notch] of [[832, 384], [640, 360], [915, 412], [780, 360], [844, 390, 47], [812, 375, 50], [384, 832], [360, 780]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(), k = w + 'x' + h + ' '; p.on('pageerror', e => ok(k + '오류 없음', false, e.stack.slice(0, 400)));
    await p.addInitScript(() => { Element.prototype.requestFullscreen = undefined; localStorage.setItem('gugu3', '{"q":1,"snd":false,"tut":false,"op":3,"tv":9,"sw":true}'); window.GUGU_TIER = 0; });
    await p.goto('file://' + path.resolve(__dirname, '../..') + '/index.html'); await p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready, null, { timeout: 120000 });
    await p.evaluate(async () => { await GUGU.gat.load(); await GUGU.dbg.loadStage(4); GUGU.dbg.run(); await new Promise(r => setTimeout(r, 200)); GUGU.dbg.rd.render = () => {}; if (GUGU.inStory()) document.querySelector('#skip').click(); }); await p.waitForTimeout(2500);
    if (notch) await p.evaluate(n => { const s = document.querySelector('#wrap').style; s.setProperty('--r', n + 'px'); s.setProperty('--b', '21px'); }, notch);
    const cd = await c.newCDPSession(p), T = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }), wait = ms => p.waitForTimeout(ms);
    const open = async (own, i) => { await p.evaluate(([own, i]) => { const G = GUGU, S = G.dbg.S; S.air = 100; S.owned = own.map(Boolean); S.bomb = S.spk = 2; S.left.fill(100); if (S.w === i) G.setWeapon(own.findIndex((v, k) => v && k !== i)); }, [own, i]); await wait(700); await p.evaluate(i => GUGU.setWeapon(i), i); await wait(80); };
    const rects = () => p.evaluate(() => { const r = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, id: e.id || e.dataset.w }; }, vis = e => e.offsetWidth > 0; return { g: [...document.querySelectorAll('#rack button')].filter(vis).map(r), o: ['swap', 'mop', 'fire', 'jump', 'bomb', 'spk', 'pause'].map(i => document.getElementById(i)).filter(e => e && vis(e)).map(r), on: document.querySelectorAll('#rack button.on').length, cls: document.querySelector('#rack').className }; });
    for (const [name, own, pick] of [['셋', [1, 1, 1, 0, 0, 0, 0], 3], ['넷', [1, 1, 0, 1, 1, 0, 0], 5], ['다섯', [1, 1, 0, 1, 1, 1, 0], -1], ['여섯', [1, 1, 0, 1, 1, 1, 1], -1], ['일곱', [1, 1, 1, 1, 1, 1, 1], -1]]) {
      await open(own, 1); const R = await rects(), n = own.filter(Boolean).length;
      ok(k + name + ': 가진 총만 보이고 하나만 켜짐', R.g.length === n && R.on === 1 && /^on/.test(R.cls), [R.g.map(g => g.id).join(), R.on, R.cls]);
      const hit = []; for (const g of R.g) for (const o of R.o) { const x = Math.min(g.r, o.r) - Math.max(g.l, o.l), y = Math.min(g.b, o.b) - Math.max(g.t, o.t); if (x > 0.5 && y > 0.5) hit.push([g.id, o.id, +x.toFixed(1), +y.toFixed(1)]); } ok(k + name + ': 다른 단추와 안 겹치고 화면 안에 있음', !hit.length && R.g.every(g => g.l >= 0 && g.r <= w), hit);
      // 손가락 하나는 그림 위에서 걷고, 그사이 총이 바뀐다
      for (const how of pick < 0 ? ['바꾸기'] : ['바꾸기', '줍기']) {
        await open(own, 1); const g = (await rects()).g.find(g => (g.l + g.r) / 2 < w * 0.44), x = (g.l + g.r) / 2, y = (g.t + g.b) / 2;
        await T('touchStart', [[x, y, 1]]); for (let i = 1; i <= 5; i++) { await T('touchMove', [[x, y - i * 9, 1]]); await wait(20); } await wait(200); const a = await p.evaluate(() => GUGU.input.touchF);
        await p.evaluate(([how, pick]) => { const G = GUGU, S = G.dbg.S; if (how === '줍기') S.owned[pick] = true; G.setWeapon(how === '줍기' ? pick : 0); }, [how, pick]); await wait(120);
        await T('touchMove', [[x, y + 50, 1]]); await wait(120); const m = await p.evaluate(() => GUGU.input.touchF); await T('touchEnd', []); await wait(120); const e = await p.evaluate(() => [GUGU.input.touchF, GUGU.dbg.S.w]);
        ok(k + name + ' ' + how + ': 계속 조종되고 손을 떼면 멈춤', a > 0.3 && m < -0.3 && e[0] === 0, [a, m, ...e].map(v => +v.toFixed(2)));
      }
      await open(own, 1); await wait(500); const q = (await rects()).g.find(g => g.id === '0'); await T('touchStart', [[(q.l + q.r) / 2, (q.t + q.b) / 2, 1]]); await wait(50); await T('touchEnd', []); await wait(400); ok(k + name + ': 톡 치면 그 총으로 바뀜', await p.evaluate(() => GUGU.dbg.S.w) === 0);
    }
    await c.close();
  }
  console.log(bad ? '실패 ' + bad : '모두 통과'); await b.close(); process.exit(bad ? 1 : 0);
})();
