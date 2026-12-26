// 흡연부스 사람들: 네 사람 얼굴과, 부스 안 모습, 쏘면 민원
const { chromium } = require('playwright'); const D=(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1000,height:520}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.addInitScript(()=>{Element.prototype.requestPointerLock=undefined;localStorage.setItem('gugu3','{"q":2,"snd":false,"tut":true}')});await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html');await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:90000});
console.log(await p.evaluate(async()=>{const G=GUGU,D=G.dbg,seen={};for(let i=0;i<6;i++){D.S.air=100;await D.loadStage(0);const t=G.enemies().filter(e=>e.legal).map(e=>e.type);if(new Set(t).size!==t.length)return '같은 사람이 겹침 '+t;t.forEach(k=>seen[k]=(seen[k]||0)+1)}return '나온 사람 '+JSON.stringify(seen)}));
await p.evaluate(()=>{const G=GUGU,D=G.dbg;D.run();D.pend.length=0;for(const e of G.enemies())if(!e.legal){e.x=1e3;e.gone=true;e.a.mesh.visible=false}Object.assign(D.P,{x:7,z:32.6,yaw:Math.PI,pitch:.02,vx:0,vz:0});document.querySelector('#bar').style.display='none'});
await p.waitForTimeout(900);await p.screenshot({path:D+'BO_booth.png'});
await p.evaluate(()=>{const G=GUGU,D=G.dbg;for(const e of G.enemies())if(e.legal)e.x=1e3;window.L=['p1','p2','p3','p4'].map((t,i)=>{const e=D.spawn('plaza',t);e.legal=true;e.calmT=0;e.x=7.9-i*.75;e.z=34.4;e.y=D.P.y;e.yaw=Math.PI-.12+i*.08;return e});D.P.z=32.9});
await p.waitForTimeout(700);await p.screenshot({path:D+'BO_faces.png'});await p.waitForTimeout(1500);await p.screenshot({path:D+'BO_faces2.png'});
console.log(await p.evaluate(()=>{const D=GUGU.dbg,c=D.S.complaints,e=L[1];D.hurt?D.hurt(e,10,0,0,1,1,e.x,e.y+1,e.z,false):0;return '민원 '+c+' -> '+D.S.complaints+' 동작 '+e.a.clip+' '+document.querySelector('#toast').textContent}));
await b.close()})().catch(e=>{console.log(e);process.exit(1)});
