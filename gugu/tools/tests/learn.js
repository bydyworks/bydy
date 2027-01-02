// 튜토리얼: 진짜 손가락(또는 마우스와 글쇠)으로 처음부터 끝까지 해 본다. 사진은 out/learn_*.png
// node learn.js                  모두
// node learn.js L|R|P|K|S|H|W    하나만. DSF=2 사진 크게, TIER=4 화질 칸(0이 가장 고움, 5가 예전 화면)
// URL0=<주소>를 주면 그 주소를 연다(공개 주소를 처음 온 사람처럼 해 볼 때)
// L: 처음 온 사람이 오프닝부터(걷기에서 비둘기 맞추기까지는 오프닝에서). P, K: 오프닝을 건너뛰고 여덟 걸음 모두. S: 튜토리얼도 건너뛰기, 다시 열면 또 나오나, 설정에서 끄면 안 나오고 켜면 나오나
// R: 예전 판을 이미 끝낸 사람이 다시 열 때(세로). 처음 온 사람과 똑같이 여덟 걸음이 나와야 한다(2027-01-02 DY "다시 빠진거 같은데")
// H(세로 손가락, 발사 수동), W(PC): 문이 열리기 전부터 앞으로를 꾹 누른 채 오프닝을 지난다. 멈추지 않나, 발사 단추가 보이나, 제목 뒤에도 누르고 있던 것이 먹나
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const D = __dirname + '/out/'; fs.mkdirSync(D, { recursive: true });
const root = path.resolve(__dirname, '../..'), only = process.argv[2]; let bad = 0;
const chk = (n, v, ok) => { if (!ok) bad++; console.log(ok ? '통과' : '실패', n, JSON.stringify(v)); };
const ID = ['move', 'look', 'tap', 'aim', 'gun', 'swap', 'fill', 'mop'];
(async () => {
  const srv = require('http').createServer((q, a) => { const u = q.url.split('?')[0], f = root + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'application/octet-stream' }); a.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const URL0 = process.env.URL0 || 'http://127.0.0.1:' + srv.address().port + '/index.html';   // 파일로 열면 새로고침 때 저장분이 비워진다
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], proxy: process.env.URL0 && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  async function run(k, w, h, pc, opt) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !pc, isMobile: !pc, deviceScaleFactor: +process.env.DSF || 1 }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    p.on('pageerror', e => { bad++; console.log('ERR', k, e.stack.slice(0, 600)); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('C', k, m.text().slice(0, 300)); } });
    await p.addInitScript(o => { window.GUGU_TIER = o[1]; Element.prototype.requestFullscreen = undefined; Element.prototype.requestPointerLock = undefined; if (!localStorage.getItem('gugu3')) localStorage.setItem('gugu3', o[0]); }, [opt, +(process.env.TIER || 5)]);
    await p.goto(URL0); const ready = () => p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready, null, { timeout: 90000 }); await ready(); await p.waitForTimeout(700);
    const wait = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: D + 'learn_' + k + '_' + n + '.png' }), hit = q => pc ? p.click(q) : p.locator(q).tap();
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
    const st = () => p.evaluate(() => { const d = GUGU.dbg, P = d.P; return { learn: document.body.dataset.learn || '', op: GUGU.open.at, t: document.querySelector('#learnT').textContent, s: document.querySelector('#learnS').textContent, seen: !document.querySelector('#learn').classList.contains('hidden') && +getComputedStyle(document.querySelector('#learn')).opacity > 0.1, hand: document.querySelector('#hand').className, x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch, air: d.S.air, water: d.S.water, w: d.S.w, own: d.S.owned[1], foes: GUGU.enemies().filter(e => !e.legal && e.st !== 'dead').map(e => [e.x, e.z]), go: d.les && (d.les.go || d.les.at), hyd: d.hyd.filter(h => h.on).map(h => h.at), on: !!d.les }; });
    const till = async (f, s = 60) => { let v; for (let i = 0; i < s * 5; i++) { v = await st(); if (f(v)) return v; await wait(200); } return v; };
    // 오른쪽 화면을 밀어(또는 마우스를 움직여) 그쪽을 본다. 마우스를 가운데로 되돌리는 동안은 시선이 안 돌게 잠깐 멈춘다
    async function face(x, z, tol = 0.05, stop) {
      for (let i = 0; i < 24; i++) {
        const v = await st(); if (stop && stop(v)) return true; let q = (Math.atan2(v.x - x, v.z - z) - v.yaw) % 6.2832; if (q > 3.1416) q -= 6.2832; if (q < -3.1416) q += 6.2832; const up = pc ? v.pitch + 0.06 : 0; if (Math.abs(q) < tol && Math.abs(up) < 0.05) return true;
        const px = Math.max(-150, Math.min(150, -q / (pc ? 0.004 : 0.0085))), X = pc ? w / 2 : w * 0.72, Y = h * 0.45;
        if (pc) { await p.evaluate(() => { GUGU.playing = false; }); await p.mouse.move(X, Y); await p.evaluate(() => { GUGU.playing = true; }); await p.mouse.move(X + px, Y + Math.max(-150, Math.min(150, up / 0.004)), { steps: 3 }); }   // PC는 위아래도 맞춘다
        else { await touch('touchStart', [[1, X, Y]]); for (let k = 1; k <= 4; k++) { await wait(25); await touch('touchMove', [[1, X + px * k / 4, Y]]); } await touch('touchEnd', []); }
        await wait(130);
      } return false;
    }
    // 왼쪽 화면을 위로 밀어(또는 W를 눌러) 그곳까지 걷는다
    async function walk(x, z, near, done) {
      for (let i = 0; i < 30; i++) {
        const v = await st(), d = Math.hypot(v.x - x, v.z - z); if (done(v) || d < near) return true; await face(x, z, 0.12); const ms = Math.min(700, Math.max(60, (d - near) / 7 * 1000));
        if (pc) { await p.keyboard.down('w'); await wait(ms); await p.keyboard.up('w'); } else { const X = w * 0.14, Y = h * 0.68; await touch('touchStart', [[0, X, Y]]); await wait(20); await touch('touchMove', [[0, X, Y - 30]]); await wait(20); await touch('touchMove', [[0, X, Y - 56]]); await wait(ms); await touch('touchEnd', []); } await wait(150);
      } return false;
    }
    const shoot = async () => { for (let i = 0; i < 40; i++) { const v = await st(); if (v.learn !== 'aim' || !v.foes.length) return; await face(...v.foes[0], 0.03, v => v.learn !== 'aim'); if (i < 9) await shot('4_aim_' + i); if (pc) { await p.mouse.down(); await wait(500); await p.mouse.up(); } else await wait(700); } };
    const step = async (i, f) => { const v = await till(v => v.learn === ID[i]); await wait(500); const q = await st(); await shot(i + 1 + '_' + ID[i]); chk(k + ' ' + (i + 1) + '번째 걸음 ' + ID[i], [q.t, q.s, q.hand], v.learn === ID[i] && q.seen && (pc ? !q.hand : ['move', 'look', 'tap', 'aim'].includes(ID[i]) === !!q.hand)); await f(v); };
    const moveTo = id => async () => { const v = await till(v => v.go); await walk(v.go[0], v.go[2], 0.9, v => v.learn !== id); };
    // 표시가 두 번 나온다. 그동안 물은 안 나가야 한다
    const turnTo = async () => { const s0 = await p.evaluate(() => GUGU.dbg.S.shots); for (let i = 0; i < 2; i++) { const v = await till(v => v.go || v.learn !== 'look'); if (i) await shot('2_look2'); if (v.go) await face(v.go[0], v.go[2], 0.05, v => v.learn !== 'look'); await wait(400); } const v = await till(v => v.learn !== 'look'), s1 = await p.evaluate(() => GUGU.dbg.S.shots); chk(k + ' 화면 돌리기 동안 물은 안 나간다', [v.learn, s1 - s0], v.learn !== 'look' && s1 === s0); };
    // 오른쪽 화면을 톡 누르면(수동이면 발사 단추, PC는 마우스 왼쪽) 한 발씩 나간다. 그 전에는 저절로 안 나가고, 지나가던 비둘기가 맞아도 안 깎인다
    const mid = async q => { const r = await p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; }, q); return r; };
    const tapTo = async () => {
      const n = () => p.evaluate(() => [GUGU.dbg.S.shots, ...GUGU.enemies().filter(e => !e.legal).map(e => Math.round(e.hp))]), a = await n(); await wait(1200); const b = await n(), at = pc ? [w / 2, h / 2] : await mid(k === 'H' ? '#fire' : '#pad'), one = async () => { if (pc) { await p.mouse.move(...at); await p.mouse.down(); await wait(80); await p.mouse.up(); } else await Promise.all([touch('touchStart', [[3, ...at]]), touch('touchEnd', [])]); };   // 느린 시험 기계에서는 사이를 기다리면 길게 누른 것이 된다
      await one(); const c = await till(v => v.s === '한 번 더!' || v.learn !== 'tap', 5); await shot('3_tap1'); await one(); const d = await till(v => v.learn !== 'tap', 6), e = await n(); chk(k + ' 톡 누르면 물이 나간다(저절로는 안 나가고, 비둘기는 안 깎인다)', [a, b, c.s, d.learn, e], b[0] === a[0] && c.s === '한 번 더!' && d.learn !== 'tap' && e[0] - a[0] === 2 && e.slice(1).join() === a.slice(1).join());
    };
    if (k === 'H' || k === 'W') {
      const X = w * 0.14, Y = h * 0.68, down = async () => { if (pc) return p.keyboard.down('w'); await touch('touchStart', [[0, X, Y]]); await wait(20); await touch('touchMove', [[0, X, Y - 56]]); }, up = () => pc ? p.keyboard.up('w') : touch('touchEnd', []);
      await hit('#go'); await till(v => v.op === 'walk'); await down(); let v = await till(v => v.op === 'look'); await up(); v = await till(v => v.learn === 'look'); chk(k + ' 뛰어가 주워도 화면 돌리기가 나온다', [v.op, v.learn], v.learn === 'look'); await turnTo(); v = await till(v => v.learn === 'tap'); await wait(300); await shot('tap'); chk(k + ' 쏴 보기', [v.op, (await st()).s], v.op === 'tap' && v.learn === 'tap'); await tapTo(); v = await till(v => v.learn === 'aim'); await wait(300); await shot('aim'); const box = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, q), f = await box('#fire'), a = await box('#hand');
      chk(k + ' 뛰어가 주워도 쏘기 걸음이 나온다', [v.op, v.learn, v.seen], v.op === 'aim' && v.seen); if (!pc) chk(k + ' 수동이면 발사 단추가 보이고 손 그림에 안 가린다', [f, a], f && a && a[3] <= f[1]);
      for (let i = 0; i < 20 && (v = await st()).op === 'aim' && v.foes.length; i++) { await face(...v.foes[0], 0.03); if (pc) { await p.mouse.down(); await wait(400); await p.mouse.up(); } else { await touch('touchStart', [[2, (f[0] + f[2]) / 2, (f[1] + f[3]) / 2]]); await wait(400); await touch('touchEnd', []); } }
      await till(v => v.op === 'title'); await down(); v = await till(v => v.learn === 'gun'); await wait(1500); const e = await st(), f1 = await p.evaluate(() => GUGU.input.f); await up(); await wait(200); const f0 = await p.evaluate(() => GUGU.input.f); chk(k + ' 제목 뒤에도 누르고 있던 글쇠나 손가락이 먹고, 떼면 멈춘다', [f1, f0, [v.x, v.z, e.x, e.z].map(n => +n.toFixed(1)), e.learn], f1 > 0.5 && !f0); return c.close();
    }
    await shot('0'); if (k === 'L') { await hit('#dark'); } else { chk(k + ' 제목과 부제', await p.evaluate(() => ['#title', '#sub', '#copy'].map(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return [e.textContent, r.width > 20 && r.bottom <= innerHeight]; })), true); await hit('#go'); await till(v => v.op === 'lift'); await wait(700); if (k === 'R') ; else if (k === 'S') await p.evaluate(() => { const q = document.querySelector('#learnX'); q.click(); q.click(); }); else await hit('#learnX'); if (k !== 'R') await till(v => !v.op); }
    if (k === 'S') {
      let v = await st(); chk('S 두 번 연달아 누른 건너뛰기는 튜토리얼까지 넘기지 않는다', v.on, v.on); await till(v => v.learn === 'move'); await wait(300); await hit('#learnX'); await wait(1500); v = await st(); await shot('skip'); chk('S 건너뛰면 바로 1단계', [v.on, v.foes.length, v.hyd.length, v.learn], !v.on && v.foes.length === 4 && v.hyd.length === 2 && !v.learn); chk('S 보통으로 시작한 1단계에도 일회용과 스프링클러의 모양이 열리고, 하나가 곧 나온다', await p.waitForFunction(() => { const d = GUGU.dbg; d.S.air = 100; return [3, 4, 5].every(i => d.guns[i]) && d.items.length && d.items.map(i => i.kind).join(); }, null, { timeout: 90000 }).then(h => h.jsonValue(), () => ''), await p.evaluate(() => GUGU.dbg.items.length > 0 && !!GUGU.dbg.guns[3]));
      const again = async set => { await p.reload(); await ready(); await wait(700); await hit('#setB'); await wait(200); if (set) await hit('#ot'); else await shot('set'); const t = await p.textContent('#ot'); await hit('#go'); await till(v => v.op === 'gun'); return [t, (await till(v => v.seen, 6)).seen]; };
      let q = await again(); await hit('#learnX'); await wait(1200); v = await st(); chk('S 다시 와도 튜토리얼이 나오고, 이제는 건너뛰기 한 번에 1단계로 간다', [...q, v.on, v.foes.length], q[0] === '튜토리얼 켬' && q[1] && !v.on && v.foes.length === 4);
      q = await again(true); await hit('#learnX'); await wait(1200); v = await st(); chk('S 설정에서 끄면 안 나온다', [...q, v.on, v.foes.length], q[0] === '튜토리얼 끔' && !q[1] && !v.on && v.foes.length === 4);
      q = await again(true); chk('S 설정에서 켜면 다시 나온다', q, q[0] === '튜토리얼 켬' && q[1]); return c.close();
    }
    if (k === 'L' || k === 'R') {
      await till(v => v.op === 'gun'); await step(0, async () => { await walk(30.3, 34.6, 0.5, v => v.op !== 'gun'); }); const v = await till(v => v.learn === 'ok'); await shot('ok'); chk(k + ' 물총을 주우면 화면 돌리기가 먼저', v.op, v.op === 'look'); await step(1, turnTo); await till(v => v.op === 'tap'); await step(2, tapTo); await till(v => v.op === 'aim');
      await step(3, () => Promise.all([shoot(), (async () => { await p.waitForFunction(() => document.querySelector('#opT').className === 'on', null, { timeout: 90000 }); await wait(900); const q = await st(); await shot('title'); chk(k + ' 제목이 나올 때 튜토리얼 판은 비켜 있다', [q.seen, await p.textContent('#opT b')], !q.seen); })()]));
    } else { await step(0, moveTo('move')); await step(1, turnTo); await step(2, tapTo); await step(3, shoot); }
    await step(4, moveTo('gun')); await till(v => v.learn === 'ok'); await wait(300); await shot('5_ok'); if (!pc) { const q = await p.evaluate(() => { const R = e => document.querySelector(e).getBoundingClientRect(), a = R('#gunB'), e = document.elementFromPoint((a.left + a.right) / 2, (a.top + a.bottom) / 2); return [Math.round(a.width), Math.round(a.height), !!(e && e.closest('#gunB'))]; }); chk(k + ' 아래 무기 그림이 누를 만큼 크고 안 가렸다', q, q[0] >= 44 && q[1] >= 34 && q[2]); } await step(5, async () => { for (let i = 0; i < 2; i++) { if (pc) await p.keyboard.press('q'); else await hit('#gunB'); await wait(700); await shot('6_swap' + i); await wait(300); } });
    await step(6, async () => { await till(v => v.water < 1); await wait(500); await shot('7_dry'); chk(k + ' 물을 채울 때는 기본 물총을 들고 있다', (await st()).w, (await st()).w === 0); const v = await st(); await walk(v.hyd[0][0], v.hyd[0][2], 1.3, v => v.learn !== 'fill' || v.water > 60); await till(v => v.learn === 'ok'); await wait(200); await shot('7_ok'); });
    // 얼굴에 침이 붙고, 닦을 때까지 안 사라지고, 대걸레를 누르면 사라진다
    await step(7, async () => {
      const goo = () => p.evaluate(() => document.querySelectorAll('#goo canvas').length); await p.waitForFunction(() => document.querySelector('#goo canvas'), null, { timeout: 30000 }).catch(() => {}); await wait(900); const v = await st(), n = await goo(); await shot('8_goo'); await wait(7500); const n2 = await goo(), v2 = await st(); if (pc) await p.mouse.click(w / 2, h / 2, { button: 'right' }); else await hit('#mop'); const e = await till(v => v.learn === 'ok', 8); await wait(150); await shot('8_ok');
      chk(k + ' 침은 닦을 때까지 붙어 있고, 대걸레로 닦인다', [v.s, v.hand, n, n2, v2.learn, e.t, e.air], n > 0 && n2 > 0 && v2.learn === 'mop' && e.learn === 'ok' && /대걸레/.test(v.s) && (pc ? !v.hand : v.hand === 'tap') && e.air > 90);
    });
    const v = await till(v => !v.on); await wait(1300); await shot('9_real'); const s = await p.evaluate(() => { const d = GUGU.dbg; return { killed: d.S.killed, foes: GUGU.enemies().filter(e => !e.legal).length, air: d.S.air, rot: d.S.owned[1], goo: document.querySelectorAll('#goo canvas').length, bub: d.S.owned[5], say: document.querySelector('#sayT').textContent, save: JSON.parse(localStorage.gugu3), hyd: d.hyd.filter(h => h.on).length, mode: d.mode }; }); chk(k + ' 끝나면 진짜 비둘기가 온다', s, !v.on && s.foes === 4 && s.killed === 0 && !s.goo && s.air > 60 && !s.rot && s.bub && s.save.tv === 4 && s.save.tut === false && s.mode === 'play'); await c.close();
  }
  const ALL = { L: ['L', 832, 384, false, '{"q":1,"snd":false}'], R: ['R', 384, 832, false, '{"q":0,"snd":false,"tut":false,"tv":3,"op":3,"sw":true}'], P: ['P', 384, 750, false, '{"q":0,"snd":false,"tut":false,"op":3}'], K: ['K', 960, 540, true, '{"q":0,"snd":false,"op":3}'], S: ['S', 832, 384, false, '{"q":0,"snd":false,"tut":false,"op":3}'], H: ['H', 384, 750, false, '{"q":0,"snd":false,"op":3,"auto":false}'], W: ['W', 832, 468, true, '{"q":0,"snd":false,"op":3}'] };
  for (const two of [['L', 'S'], ['R', 'K'], ['P', 'W'], ['H']]) await Promise.all(two.filter(k => !only || only === k).map(k => run(...ALL[k]).catch(e => { bad++; console.log('멈춤', k, e.stack.slice(0, 500)); }))); await b.close(); srv.close(); console.log(bad ? '문제 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})();
