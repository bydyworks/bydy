// 출연진 줄세우기 + 표정(동작)별
const { chromium } = require('playwright'); const D=(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1500,height:560}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log('C',m.text().slice(0,300)));
await p.addInitScript(()=>{Element.prototype.requestPointerLock=undefined;setInterval(()=>{for(const q of ['body[data-op]:not([data-op=title]) #learnX']){const b=document.querySelector(q);if(b)b.click()}},200)&&localStorage.setItem('gugu3','{"q":2,"snd":false,"op":3,"tv":9,"sw":true}')});await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html');await p.waitForFunction(()=>GUGU.dbg&&GUGU.dbg.ready,null,{timeout:90000});
await p.screenshot({path:D+'C0.png'});await p.click('#go');await p.waitForTimeout(700);await p.screenshot({path:D+'C1.png'});await p.evaluate(()=>GUGU.inStory()&&document.querySelector('#skip').click());await p.waitForTimeout(300);
await p.evaluate(()=>GUGU.allModels());await p.evaluate(()=>{const G=GUGU,D=G.dbg;for(const e of G.enemies())if(!e.legal){e.x=1e3;e.a.mesh.visible=false}
 const T=Object.keys(G.TYPES).slice(0,11);window.L=T.map((t,i)=>{const e=D.spawn('plaza',t);return e});Object.assign(G.player,{x:26,z:36.5,y:0,yaw:0,pitch:.06});});
await p.evaluate(()=>{L.forEach((e,i)=>{e.legal=true;e.calmT=1e9;e.x=26+[-9.4,-7.9,-6.3,-4.4,-2.6,-1,.3,1.6,3.3,5.6,9][i];e.z=30.4;e.y=0;e.yaw=.35});document.querySelector('#bar').style.display='none'});
for(const c of ['idle','walk','blow','charge','throw','slam']){await p.evaluate(c=>{L.forEach(e=>{const n=e.a.m.clips[c]?c:'walk';e.a.play(n,true);e.a.step(e.a.m.clips[n][3]?.42:.2)})},c);await p.waitForTimeout(60);await p.screenshot({path:D+'CA_'+c+'.png',clip:{x:0,y:120,width:1500,height:360}})}
await b.close()})();
