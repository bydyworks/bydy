// 올리기 전에는 SITE=<구운 사이트 폴더>를 주면 그 파일을 공개 주소인 것처럼 연다.
// 공개 주소를 로그인도 저장도 없는 새 브라우저로 열어 1단계에서 한 마리 끌 때까지. node live.js <주소> <이름> <가로x세로> [pc]  사진 out/live_*.png
const {chromium}=require('playwright'),D=(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/');const [,,url,name,size,pc]=process.argv,[W,H]=size.split('x').map(Number);let bad=0;const chk=(n,v,ok)=>{if(!ok)bad++;console.log(name,ok?'통과':'실패',n,JSON.stringify(v))};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],proxy:/^https/.test(url)&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
const c=await b.newContext({viewport:{width:W,height:H},hasTouch:!pc,isMobile:!pc,deviceScaleFactor:1}),p=await c.newPage();if(process.env.SITE){const u=new URL(url);await c.route(u.origin+'/**',r=>{let f=decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/bydy/,'');if(f.endsWith('/'))f+='index.html';f=require('path').join(process.env.SITE,f);return require('fs').existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:''})})}let n=0,by=0,first=0;const errs=[];
p.on('pageerror',e=>errs.push('ERR '+e.message));p.on('console',m=>m.type()==='error'&&errs.push('C '+m.text().slice(0,200)));p.on('requestfailed',r=>errs.push('FAIL '+r.url()));
p.on('response',async r=>{n++;if(r.status()>=400)errs.push(r.status()+' '+r.url());by+=+(r.headers()['content-length']||0)});
const t0=Date.now();const r=await p.goto(url,{timeout:60000});chk('주소',[r.status(),p.url()],r.status()===200);
await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:120000});first=by;chk('첫 화면까지',{초:(Date.now()-t0)/1000|0,MB:+(first/1e6).toFixed(1),파일:n},true);
const v0=await p.evaluate(()=>[getComputedStyle(document.querySelector('#dark')).display,innerWidth,innerHeight]);chk('처음 온 사람: 검은 화면',v0,v0[0]==='grid');
// 보너스 단계(구구 소굴)는 사무실 다음에 나오고, 첫 화면에 그 이름을 단 단추가 있어야 한다. 위아래 시선은 처음부터 켜져 있어야 한다
const t0v=await p.evaluate(()=>{const o=GUGU.ORDER.map(k=>GUGU.STAGES[k].name);return[GUGU.PUB,[...document.querySelectorAll('#acts .bon')].map(e=>e.textContent).join(),/스몸비/.test(document.documentElement.innerHTML),o,GUGU.input.free,!!document.querySelector('#exitB')]});chk('보너스 단계와 그 단추가 있다. 위아래 시선과 종료 단추',t0v,t0v[4]&&t0v[5]&&t0v[0]&&/^구구 소굴(,뒷골목 저격)?$/.test(t0v[1])&&!t0v[2]&&t0v[3].length===10&&t0v[3][4]==='구구 소굴');
const hit=q=>pc?p.click(q,{timeout:60000}):p.locator(q).tap({timeout:60000});await hit('#dark');await p.waitForFunction(()=>GUGU.open.at==='lift',null,{timeout:60000});await p.waitForTimeout(1500);
const fs=await p.evaluate(()=>[!!document.fullscreenElement,!!document.pointerLockElement,innerWidth,innerHeight]);chk(pc?'마우스 잡힘':'전체 화면',fs,pc?fs[1]:fs[0]);
await p.screenshot({path:D+'live_'+name+'_1.png',timeout:90000});const skip=()=>pc?p.keyboard.press('KeyN'):hit('#learnX');await skip();
// 오프닝을 건너뛰면 튜토리얼이 나오고, 한 번 더 건너뛰면 1단계
await p.waitForFunction(()=>document.body.dataset.learn==='move',null,{timeout:90000}).catch(()=>{});await p.waitForTimeout(900);const tu=await p.evaluate(()=>[document.body.dataset.learn,document.querySelector('#learnT').textContent,...['#sub','#copy'].map(q=>document.querySelector(q).textContent)]);chk('튜토리얼, 부제목, 저작권 줄',tu,tu[0]==='move'&&tu[2]==='흡연은 존중, 길빵은 처단!'&&tu[3]==='© 2026 eed');await p.screenshot({path:D+'live_'+name+'_t.png',timeout:90000});await skip();
await p.waitForFunction(()=>GUGU.dbg.mode==='play'&&!GUGU.dbg.les&&GUGU.playing,null,{timeout:90000});await p.waitForTimeout(2500);
let v=await p.evaluate(()=>[GUGU.dbg.S.stage,GUGU.enemies().filter(e=>!e.legal).length,GUGU.dbg.S.air]);chk('1단계 시작',v,v[0]===8&&v[1]===4);await p.screenshot({path:D+'live_'+name+'_2.png',timeout:90000});
// 가까운 비둘기 앞에 서서 실제 입력으로 쏴 본다
const k0=await p.evaluate(()=>GUGU.dbg.S.killed);await p.evaluate(()=>{const P=GUGU.dbg.P,e=GUGU.enemies().filter(e=>!e.legal&&e.st!=='dead')[0];window.A=setInterval(()=>{const t=GUGU.enemies().filter(e=>!e.legal&&e.st!=='dead').sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];if(t){P.x=t.x+Math.sin(t.yaw)*3;P.z=t.z+Math.cos(t.yaw)*3;P.yaw=Math.atan2(P.x-t.x,P.z-t.z)}},30)});
if(pc)await p.mouse.down();await p.waitForFunction(k=>GUGU.dbg.S.killed>k,k0,{timeout:60000}).catch(()=>{});if(pc)await p.mouse.up();v=await p.evaluate(()=>{clearInterval(A);return[GUGU.dbg.S.killed,GUGU.dbg.S.shots]});chk('물총으로 끄기',v,v[0]>k0);
await p.waitForLoadState('networkidle',{timeout:60000}).catch(()=>{});chk('뒤에서 마저 받은 뒤 합계',{MB:+(by/1e6).toFixed(1),파일:n},true);chk('오류',errs,!errs.length);
v=await p.evaluate(()=>Object.keys(localStorage));chk('저장',v,v.includes('gugu3'));await b.close();console.log(name,bad?'문제 '+bad:'모두 통과')})().catch(e=>{console.log(name,e.message.slice(0,600));process.exit(1)});
