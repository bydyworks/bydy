// 새로 올렸을 때 폰이 예전 파일과 새 파일을 섞어 쓰지 않나. 공개 주소처럼 10분 기억하라고 알리는 서버를 흉내 내어 본다
// node fresh.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..'); let bad = 0;
const chk = (n, v, ok) => { if (!ok) bad++; console.log(ok ? '통과' : '실패', n, JSON.stringify(v)); };
(async () => {
  let ver = 1, got = []; const T0 = Date.parse('2027-01-01T00:00:00Z'), type = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
  // ver: 몇 번째로 올린 게임인가. index.html과 game.js에 번호를 적어 준다
  const srv = require('http').createServer((q, a) => {
    const u = q.url.split('?')[0], f = root + (u === '/' ? '/index.html' : u), t = new Date(T0 + ver * 36e5).toUTCString(); got.push(q.method + ' ' + q.url);
    const h = { 'content-type': type[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=600', 'last-modified': t }; if (q.headers['if-modified-since'] === t) { a.writeHead(304, h); return a.end(); }
    fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, h); if (q.method === 'HEAD') return a.end(); if (!e && u === '/') d = Buffer.concat([d, Buffer.from('<script>window.V1=' + ver + '</script>')]); if (!e && u === '/js/game.js') d = Buffer.concat([d, Buffer.from('\nwindow.V2=' + ver + ';')]); a.end(d); });
  }).listen(0); await new Promise(r => srv.on('listening', r)); const at = host => 'http://' + host + ':' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP *.github.io 127.0.0.1'] });
  const c = await b.newContext({ viewport: { width: 416, height: 192 } }); await c.addInitScript(() => { window.GUGU_TIER = 5; localStorage.setItem('gugu3', '{"q":0,"snd":false,"tut":false,"op":3,"tv":9}'); });
  const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.stack.slice(0, 400)); });
  const ready = () => p.waitForFunction(() => window.GUGU && GUGU.dbg && GUGU.dbg.ready && window.V2, null, { timeout: 90000 }), v = () => p.evaluate(() => [window.V1, window.V2]), open = async u => { got = []; await p.goto(u); await ready(); await p.waitForTimeout(800); await ready(); return v(); };
  const pub = at('test.github.io'); let r = await open(pub), n = got.filter(u => /^GET .*game\.js/.test(u)); chk('처음 열기: 올린 때를 붙여 한 번만 받는다', [r, n], r.join() === '1,1' && n.length === 1 && /\?v=/.test(n[0]));
  r = await open(pub); chk('다시 열기: 기억한 것을 쓴다(다시 안 받는다)', [r, got.filter(u => /^GET .*\.js/.test(u)).length], r.join() === '1,1' && !got.some(u => /^GET .*game\.js/.test(u)));
  ver = 2; r = await open(pub); chk('새로 올린 직후(10분 안) 다시 열기: 둘 다 새것', r, r.join() === '2,2'); await p.waitForTimeout(1500); chk('새로고침은 한 번뿐', got.filter(u => u === 'GET /').length, got.filter(u => u === 'GET /').length <= 2);
  // 게임을 하는 중에는 안 바꾼다. 첫 화면으로 돌아왔을 때 바꾼다
  await p.click('#go'); await p.waitForFunction(() => GUGU.playing, null, { timeout: 60000 }); ver = 3; const see = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await see(); await p.waitForTimeout(1500); chk('하는 중에는 안 바뀐다', await v(), (await v()).join() === '2,2');
  await open(pub); ver = 4; await see(); await p.waitForFunction(() => window.V2 === 4, null, { timeout: 90000 }).catch(() => {}); chk('열어 둔 첫 화면으로 돌아오면 새것으로 바뀐다', await v(), (await v()).join() === '4,4');
  const q = at('127.0.0.1'); r = await open(q); chk('공개 주소가 아니면 아무것도 안 붙이고 묻지도 않는다', [r, got.filter(u => /\?|HEAD/.test(u))], !got.some(u => /\?|HEAD/.test(u)));
  await b.close(); srv.close(); console.log(bad ? '문제 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
