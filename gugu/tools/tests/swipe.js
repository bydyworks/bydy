// 시선: 사람 손가락처럼(빨라졌다 느려지게) 한 번 밀어 몇 도 도는지 잰다. 부드러운 화면과 멈칫하는 화면 둘 다. node swipe.js
// 2027-01-02 DY "우측 시선 이동하는게 전보다 얼마 안가 전엔 한번에 화면 전체를 훑었는데": 화면이 멈칫하면 180픽셀에 129도 돌 것이 78도만 돌았다
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'); const root = path.resolve(__dirname, '../..'); let bad = 0;
const chk = (n, v, ok) => { if (!ok) bad++; console.log(ok ? '통과' : '실패', n, JSON.stringify(v)); };
(async () => {
  const srv = http.createServer((q, a) => { const u = q.url.split('?')[0], f = root + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'application/octet-stream' }); a.end(d); }); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [W, H] of [[832, 384], [384, 832]]) {
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }), p = await c.newPage(), cdp = await c.newCDPSession(p); p.on('pageerror', e => { bad++; console.log('ERR', e.stack.slice(0, 400)); });
    await p.addInitScript(() => { window.GUGU_TIER = 5; Element.prototype.requestFullscreen = undefined; localStorage.setItem('gugu3', '{"q":0,"snd":false,"op":3,"tv":9,"tut":false,"sw":true}'); }); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready, null, { timeout: 120000 });
    // 그림을 아주 작게 그려 화면을 부드럽게 한다. STALL: 한 장면마다 일부러 멈칫하는 시간
    await p.evaluate(async () => { const d = GUGU.dbg; await d.loadStage(GUGU.ORDER[1]); d.run(); d.rd.setPixelRatio(0.12); GUGU.gfx.on = false; window.STALL = 0; const f = () => { const t = performance.now(); while (performance.now() - t < STALL); requestAnimationFrame(f); }; f(); }); await p.waitForTimeout(1500);
    const wide = 2 * Math.atan(Math.tan(await p.evaluate(() => GUGU.dbg.cam.fov * Math.PI / 360)) * W / H) * 57.3;   // 화면 하나의 너비(도)
    const swipe = async (dx, dy, ms) => { const got = []; for (let i = 0; i < 5; i++) {
      await p.evaluate(() => { for (const e of GUGU.enemies()) { e.cool = e.spT = 1e9; if (!e.legal) { e.x = 2; e.z = 2; } } GUGU.dbg.S.air = 100; const P = GUGU.dbg.P; P.pitch = P.yaw = 0; }); await p.waitForTimeout(150); const x = W * 0.72 - dx / 2, y = H * 0.42 - dy / 2, t0 = Date.now(), js = []; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', timestamp: t0 / 1000, touchPoints: [{ x, y }] });
      for (;;) { const k = Math.min(1, (Date.now() - t0) / ms), s = k * k * (3 - 2 * k); js.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', timestamp: Date.now() / 1000, touchPoints: [{ x: x + dx * s, y: y + dy * s }] })); if (k >= 1) break; await new Promise(r => setTimeout(r, 8)); } await Promise.all(js); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300);
      got.push(await p.evaluate(() => [GUGU.dbg.P.yaw * -57.3, GUGU.dbg.P.pitch * -57.3])); } const mid = k => got.map(q => q[k]).sort((a, b) => a - b)[2]; return [Math.round(mid(0)), Math.round(mid(1))]; };
    const D = Math.min(180, W * 0.45);
    for (const stall of [0, 120]) { await p.evaluate(v => { window.STALL = v; }, stall); const n = W + 'x' + H + (stall ? ' 멈칫하는 화면' : ' 부드러운 화면'); let q = await swipe(D, 0, 180); chk(n + ' 빨리 한 번 밀면 화면 하나 넘게 돈다', [...q, '화면 ' + Math.round(wide)], q[0] > wide && q[0] > 110); q = await swipe(D, 0, 350); chk(n + ' 보통 빠르기로 밀어도 화면 하나 넘게 돈다', q, q[0] > wide && q[0] > 90);
      q = await swipe(D, D / 3, 200); chk(n + ' 엄지로 비스듬히 훑어도 하늘이나 땅으로 안 샌다', q, q[0] > wide && Math.abs(q[1]) < 16); q = await swipe(0, 130, 180); chk(n + ' 위아래로도 한 번에 크게 움직인다', q, q[1] > 55 && Math.abs(q[0]) < 3); q = await swipe(D * 0.6, D * 0.6, 250); chk(n + ' 비스듬히 밀면 위아래도 함께 간다', q, q[0] > 40 && q[1] > 30);
      if (!stall) { q = await swipe(40, 0, 500); chk(n + ' 천천히 밀면 조금만 돈다(겨누기)', q, q[0] > 12 && q[0] < 20); } }
    await c.close();
  }
  await b.close(); srv.close(); console.log(bad ? '문제 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('멈춤', e.stack); process.exit(1); });
