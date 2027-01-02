// 불러오기: 느린 인터넷, 파일 실패, 멈춘 파일, 3D를 못 켜는 기기에서도 '불러오는 중'에 갇히지 않는다
// node loading.js [이름 일부]   하나만: 보통, 느린, 캐릭터, 엔진, 3D, 멈춤
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'../..'),OUT=__dirname+'/out/';fs.mkdirSync(OUT,{recursive:true});
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};let sent=0;const only=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}sent+=d.length;r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(d)})});
const state=p=>p.evaluate(()=>({준비:!!(window.GUGU&&GUGU.loaded),화면:document.getElementById('load').classList.contains('hidden')?'첫 화면':document.getElementById('loadT').textContent,단추:!document.getElementById('retry').classList.contains('hidden')}));
srv.listen(0,async()=>{const url='http://localhost:'+srv.address().port+'/';const run=async(n,args,fn,ms,after)=>{if(only&&!n.includes(only))return;const b=await chromium.launch({args}),p=await b.newPage({viewport:{width:832,height:384}});await p.addInitScript(()=>setInterval(()=>{for(const q of ['body[data-op]:not([data-op=title]) #learnX']){const b=document.querySelector(q);if(b)b.click()}},200)&&localStorage.setItem('gugu3','{"q":0,"snd":false,"tut":false,"op":3,"tv":9,"sw":true}'));if(fn)await fn(p);sent=0;const t=Date.now();await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.GUGU&&document.getElementById('retry')&&(GUGU.loaded||!document.getElementById('retry').classList.contains('hidden')),null,{timeout:ms}).catch(()=>{});console.log(n,((Date.now()-t)/1000).toFixed(1)+'초',(sent/1e6).toFixed(1)+'MB',JSON.stringify(await state(p)));await p.screenshot({path:OUT+'load_'+n.replace(/ /g,'')+'.png'});if(after)await after(p);await b.close()};
const block=g=>p=>p.route(g,r=>r.abort()),stage=async p=>{await p.waitForFunction(()=>GUGU.loaded,null,{timeout:120000});console.log('   2단계:',JSON.stringify(await p.evaluate(async()=>{await GUGU.dbg.loadStage(1);const m={};for(const e of GUGU.enemies())m[e.T.model]=e.a.m.sub?'대신':'정상';return m})))};
await run('보통',GL,null,60000,stage);
await run('느린 폰 4Mbps',GL,async p=>{const c=await p.context().newCDPSession(p);await c.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:5e5,uploadThroughput:1e5})},90000);
await run('캐릭터 파일 모두 실패',GL,block('**/assets/m/*.js'),60000,stage);
await run('엔진 파일 실패',GL,block('**/three.min.js'),30000);
await run('3D 못 켬',['--disable-gpu','--disable-3d-apis'],null,30000);
await run('파일이 멈춤',GL,p=>p.route('**/assets/m/pigeon.js',()=>{}),30000,stage);
srv.close()});
