// 실제 update 루프로 규칙 점검. 비둘기 쪽을 바라보고 쏘는 자동 플레이어 포함
const { chromium } = require('playwright');
const only=process.argv[2];
const T={
 async fixes(p){return p.evaluate(async()=>{const {dbg,player:P,world:W}=GUGU,wait=ms=>new Promise(r=>setTimeout(r,ms)),o={},S=dbg.S;o.startCross=document.getElementById('cross').className;const park=k=>{for(const e of GUGU.enemies())if(!e.legal&&e!==k){e.x=47;e.z=33;e.y=0;e.hp=9999;e.mv=0;e.wt=99}};const shot=async()=>{GUGU.input.keys.KeyF=true;await wait(70);GUGU.input.keys.KeyF=false;await wait(120)};
  const e=GUGU.enemies().find(e=>!e.legal);park(e);const put=(x,z)=>{e.x=x;e.z=z;e.y=W.floorAt(x,z);e.hp=9999;e.mv=0;e.wt=99;e.st='smoke';e.vx=e.vz=0};
  put(19,24);Object.assign(P,{x:19,z:20,y:.6,yaw:0,pitch:0,vx:0,vz:0});S.water=100;await wait(120);await shot();o.behind=9999-e.hp;await wait(800);
  Object.assign(P,{x:26,z:22,yaw:Math.PI});park();await wait(120);await shot();o.boothBehind=S.complaints;await wait(800);
  GUGU.input.touch=true;put(26,9);const c=[];for(const y of [-.08,-.06,.06,.08]){Object.assign(P,{x:26,z:21,yaw:y});put(26,9);await wait(150);c.push(document.getElementById('cross').className);await shot();await wait(750)}o.throughBooth=[c,S.complaints];
  let lost=0;for(let i=0;i<6;i++){const d=dbg.spawn('lot','n',true);d.y=16;Object.assign(P,{x:40,z:11,y:.6,vx:0,vz:0});const D=Math.hypot(d.x-40,d.z-11);P.yaw=Math.atan2(-(d.x-40),-(d.z-11));P.pitch=Math.atan2(d.y-1.2,D);S.water=100;await shot();await wait(1500);if(!d.gone&&(d.y<-1||d.x<2||d.x>50||d.z<2||d.z>38))lost++}o.dropLost=lost;return o})},
 async aim(p){ // 거리별 수평 시선 명중, 위아래로 크게 벗어나면 빗나감, 부스 옆 보호
  return p.evaluate(async()=>{const {dbg,player:P,world:W}=GUGU,out={};const E=GUGU.enemies();const e=E.find(e=>!e.legal);for(const o of [...E])if(o!==e&&!o.legal){o.x=2.5;o.z=39;o.st='drop';o.y=900}
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   for(const [d,pi] of [[2,0],[6,0],[12,0],[20,0],[6,.6],[6,-.6]]){e.hp=9999;e.st='smoke';e.x=26;e.z=22;e.y=.6;e.vx=e.vz=0;e.mv=0;e.home=[26,22];e.alert=false;P.x=26;P.z=22+d;P.y=W.floorAt(P.x,P.z);P.vx=P.vz=0;P.yaw=0;P.pitch=pi;dbg.S.water=100;dbg.S.air=100;await wait(60);const h=e.hp;GUGU.input.keys.KeyF=true;await wait(60);GUGU.input.keys.KeyF=false;await wait(120);out[d+'m/'+pi]=Math.round(h-e.hp)||(e.st==='dead'?'dead':0);if(e.st==='dead')return out;await wait(800)}
   return out})},
 async booth(p){return p.evaluate(async()=>{const {dbg,player:P}=GUGU;const wait=ms=>new Promise(r=>setTimeout(r,ms));for(const e of GUGU.enemies())if(!e.legal){e.st='drop';e.y=900}
   P.x=26;P.z=22;P.y=.6;P.yaw=0;P.pitch=0;const o=[];for(let i=0;i<3;i++){GUGU.input.keys.KeyF=true;await wait(80);GUGU.input.keys.KeyF=false;await wait(1900);o.push(dbg.S.complaints)}return {complaints:o,mode:dbg.mode,title:document.getElementById('title').textContent}})},
 async air(p){return p.evaluate(async()=>{GUGU.dbg.S.air=.05;await new Promise(r=>setTimeout(r,500));return [GUGU.dbg.mode,document.getElementById('title').textContent]})},
 async hydrant(p){return p.evaluate(async()=>{const D=GUGU.dbg,P=GUGU.player,w=ms=>new Promise(r=>setTimeout(r,ms)),on=()=>D.hyd.filter(h=>h.on),at=h=>{Object.assign(P,{x:h.at[0]+1,z:h.at[2],y:h.at[1],vx:0,vz:0});D.S.air=100},o={};const W=GUGU.world,m0=GUGU.MAP;o.bad=[];for(const m of ['town','sub','den']){W.use(m);for(const h of GUGU.HYDRANTS){const y=W.floorAt(h[0],h[2]);if(Math.abs(y-h[1])>.03||W.overlap(h[0],y+.05,h[2],.5,1.7)>=0)o.bad.push([m,...h,y])}}W.use(m0);
o.on=on().length;let h=on()[0];D.S.water=85;at(h);await w(500);o.over70=[Math.round(D.S.water),h.on];D.S.water=20;at(h);for(let i=0;i<40&&h.on;i++){at(h);await w(100)}o.full=[Math.round(D.S.water),h.on,on().length];D.S.water=5;at(h);await w(600);o.again=Math.round(D.S.water);
h=on()[0];D.S.water=0;let g=0;for(let i=0;i<60&&h.on;i++){at(h);if(D.S.water>30){g+=D.S.water-10;D.S.water=10}await w(50)}o.camp=[Math.round(g+D.S.water),h.on];o.none=on().length;for(let i=0;i<150&&on().length<2;i++){D.S.air=100;await w(100)}o.back=on().map(q=>[q!==h,Math.round(Math.hypot(q.at[0]-P.x,q.at[2]-P.z))]);return o})},
 async move(p){return p.evaluate(async()=>{const {player:P,input:I,world:W}=GUGU;const wait=ms=>new Promise(r=>setTimeout(r,ms)),o={};P.x=39;P.z=11;P.y=.6;P.yaw=Math.PI;P.pitch=0;I.keys.KeyW=true;await wait(1100);o.stairs=[P.y.toFixed(2),P.z.toFixed(1)];I.keys.KeyW=false;await wait(300);
   P.x=26;P.z=33;P.y=0;P.yaw=0;I.keys.KeyW=true;await wait(1200);o.kerb=[P.y.toFixed(2),P.z.toFixed(1)];I.keys.KeyW=false;await wait(400);const y=P.y;I.jump=true;let m=0;for(let i=0;i<30;i++){await wait(16);m=Math.max(m,P.y-y)}o.jump=m.toFixed(2);
   // 무작위로 6초 뛰어다녀도 벽에 끼지 않는지
   let bad=0;for(let k=0;k<60;k++){P.yaw=Math.random()*6.3;I.keys.KeyW=true;I.jump=Math.random()<.3;await wait(100);if(W.overlap(P.x,P.y,P.z,P.r-.01,P.h-.02)>=0||P.y<-.1||P.x<2||P.x>50)bad++}o.stuck=bad;return o})},
 async bot(p){ // 3단계 끝까지 자동 플레이 (이동은 순간이동, 사격은 실제)
  return p.evaluate(async()=>{const {dbg,player:P,world:W,input:I}=GUGU;const wait=ms=>new Promise(r=>setTimeout(r,ms)),log=[];const t0=performance.now();dbg.S.owned=[true,true,true];let lastStage=-1;
   while(performance.now()-t0<85000){if(dbg.mode!=='play'){if(dbg.mode==='over'){log.push([dbg.S.stage,document.getElementById('title').textContent,Math.round(dbg.S.air),dbg.S.score,Math.round((performance.now()-t0)/1000)]);if(dbg.S.air<=0||dbg.S.stage===2)break;await wait(800);document.getElementById('go').click();document.getElementById('skip').click();await wait(300)}else await wait(100);continue}
    dbg.S.water=100;const e=GUGU.enemies().filter(e=>!e.legal&&e.st!=='dead'&&e.st!=='drop')[0];if(!e){I.keys.KeyF=false;await wait(50);continue}
    for(let a=0;a<12;a++){const x=e.x+Math.sin(a)*3.5,z=e.z+Math.cos(a)*3.5,y=W.floorAt(x,z,e.y+1);if(x>2.5&&x<49.5&&z>2.5&&z<37.5&&W.overlap(x,y,z,.34,1.7)<0&&W.sees(x,y+1.5,z,e.x,e.y+1.2,e.z)){P.x=x;P.z=z;P.y=y;P.vx=P.vz=P.vy=0;break}}
    GUGU.setWeapon(e.type==='boss'?1:0);I.keys.KeyF=true;for(let i=0;i<12&&e.st!=='dead'&&dbg.mode==='play';i++){const dx=e.x-P.x,dz=e.z-P.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(e.y+e.h*.65-P.y-1.58,Math.hypot(dx,dz));await wait(70)}}
   return log})},
};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 await Promise.all((only?[only]:Object.keys(T)).map(async k=>{const c=await b.newContext({viewport:{width:480,height:270}});const p=await c.newPage();p.on('pageerror',e=>console.log(k,'ERR',e.stack.slice(0,400)));await p.addInitScript(()=>{Element.prototype.requestPointerLock=undefined;localStorage.setItem('gugu3','{"q":0,"snd":true}')});
  await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html#town');await p.waitForFunction(()=>GUGU.dbg&&GUGU.dbg.ready,null,{timeout:60000});await p.click('#go');await p.evaluate(()=>document.getElementById('skip').click());await p.waitForTimeout(200);console.log(k,JSON.stringify(await T[k](p)));await c.close()}));await b.close()})();
