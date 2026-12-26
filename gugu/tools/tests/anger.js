// 분노: 가만히 있으면 안 차고, 연기를 맞으면 차고, 100이면 뒷목 잡고 쓰러진 뒤 결과가 나온다
const { chromium } = require('playwright'); const D=(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const run=async(k,w,h)=>{const p=await(await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true})).newPage();p.on('pageerror',e=>console.log(k,'ERR',e.stack.slice(0,500)));p.on('requestfailed',r=>console.log(k,'없는 파일',r.url().slice(-40)));
await p.addInitScript(()=>{Element.prototype.requestFullscreen=undefined;localStorage.setItem('gugu3','{"q":1,"snd":true,"tut":true}')});await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html');await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:90000});
const hud=()=>p.evaluate(()=>({분노:document.querySelector('#air').textContent,얼굴:getComputedStyle(document.querySelector('#face')).backgroundPositionX,붉은테:document.querySelector('#fury').style.opacity,상태:GUGU.dbg.mode}));
await p.evaluate(async()=>{const G=GUGU,D=G.dbg;D.S.air=100;await D.loadStage(0);D.run();D.pend.length=0;for(const e of G.enemies())if(!e.legal){e.x=1e3;e.gone=true;e.a.mesh.visible=false}});
await p.waitForTimeout(4000);console.log(k,'가만히 4초',JSON.stringify(await hud()));
for(const a of [0,20,45,70,90]){await p.evaluate(a=>{GUGU.dbg.S.air=100-a},a);await p.waitForTimeout(350);console.log(k,'분노',a,JSON.stringify(await hud()));await p.screenshot({path:D+'AN_'+k+a+'.png'})}
await p.evaluate(()=>{const D=GUGU.dbg;D.S.air=6;GUGU.haz.on.hit(9,D.P.x,D.P.z-3,true)});
for(const t of [250,650,1000]){await p.waitForTimeout(t);console.log(k,'쓰러지는 중',JSON.stringify(await hud()));await p.screenshot({path:D+'AN_'+k+'_f'+t+'.png'})}
await p.evaluate(()=>GUGU.pause());await p.waitForFunction(()=>GUGU.dbg.mode==='over',null,{timeout:15000});await p.waitForTimeout(500);console.log(k,'결과',await p.evaluate(()=>document.querySelector('#title').textContent+' | '+document.querySelector('#desc').textContent.slice(0,60)+' | '+document.querySelector('#overlay').className));await p.screenshot({path:D+'AN_'+k+'_over.png'});
await p.waitForTimeout(900);await p.click('#go');await p.waitForFunction(()=>GUGU.dbg.mode==='play',null,{timeout:20000}).catch(()=>console.log(k,'다시 시작 안 됨'));await p.waitForTimeout(400);console.log(k,'다시 도전',JSON.stringify(await hud()),await p.evaluate(()=>document.querySelector('#overlay').className));await p.close()};
await Promise.all([run('L',844,390),run('P',390,844)]);await b.close()})().catch(e=>{console.log(e);process.exit(1)});
