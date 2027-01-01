// 새 물총 넷: 나오는 자리, 줍기, 힘과 물 쓰는 양, 규칙. node arms.js [shots] -> out/arms_*.png
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const D=__dirname+'/out/';fs.mkdirSync(D,{recursive:true});const SHOT=process.argv[2]==='shots',only=process.argv[3];
const [W,H]=(process.env.SIZE||'832x384').split('x').map(Number);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const c=await b.newContext({viewport:{width:W,height:H},hasTouch:!process.env.PC,isMobile:!process.env.PC,deviceScaleFactor:+process.env.DSF||1});const p=await c.newPage();let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x===undefined?'':JSON.stringify(x))};
p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,600))});p.on('console',m=>m.type()==='error'&&console.log('C',m.text().slice(0,500)));
await p.addInitScript(t=>{Element.prototype.requestPointerLock=undefined;Element.prototype.requestFullscreen=undefined;localStorage.setItem('gugu3','{"q":1,"snd":false,"tut":false,"op":3}');window.GUGU_TIER=+t},SHOT?2:0);
await p.goto('file://'+path.resolve(__dirname,'../..')+'/index.html');await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:120000});
await p.evaluate(async shot=>{const G=GUGU,D=G.dbg;let raf=null;window.requestAnimationFrame=f=>{raf=f;return 1};await new Promise(r=>setTimeout(r,300));let t=performance.now();const rr=D.rd.render;
 window.STEP=(n,ms=33,draw=1)=>{for(let i=0;i<n;i++){t+=ms;D.S.air=100;D.rd.render=draw&&shot&&i>=n-2?rr:()=>{};const f=raf;raf=null;f&&f(t)}D.rd.render=rr};
 window.GO=async s=>{await D.loadStage(s);D.run();await new Promise(r=>setTimeout(r,60));if(G.inStory())document.querySelector('#skip').click();STEP(60,33,0);if(D.dropping)D.P.y=Math.min(D.P.y,1);STEP(40,33,0)};
 window.EMPTY=()=>{for(const e of G.enemies())if(!e.legal){e.st='dead';e.t=9}D.pend.length=0;G.arms.clear();STEP(2,33,0);D.S.water=100;D.S.rage=0;D.S.complaints=0};
 window.PUT=(type,x,z,o={})=>{const e=D.spawn(Object.keys(G.ZONES)[0],type);Object.assign(e,{x,z,y:G.world.floorAt(x,z),alert:true,cool:99,home:[x,z],hp:1e5},o);return e}},SHOT);
// 1. 어느 단계에 무엇이 놓이나, 앞에서 얻은 것은 들고 있나
if(!only){const order=await p.evaluate(()=>GUGU.ORDER);const seen=[];
for(const s of order){const r=await p.evaluate(async s=>{await GO(s);const D=GUGU.dbg,A=GUGU.arms,it=D.items.filter(i=>A.is(i.kind)),P=D.P;return{s,name:GUGU.STAGES[s].name,item:it.map(i=>i.kind),d:it.map(i=>+Math.hypot(i.at[0]-P.x,i.at[2]-P.z).toFixed(1)),ang:it.map(i=>+(Math.acos(Math.max(-1,Math.min(1,(-(i.at[0]-P.x)*Math.sin(P.yaw)-(i.at[2]-P.z)*Math.cos(P.yaw))/Math.hypot(i.at[0]-P.x,i.at[2]-P.z))))*57.3).toFixed(0)),own:D.S.owned.map((v,i)=>v?i:'').join('')}},s);seen.push(r);console.log(JSON.stringify(r))}
ok('새 물총 넷이 차례로 놓인다',seen.flatMap(r=>r.item).join()==='cooker,tub,spring,bubble');ok('앞에서 얻은 총은 다음 단계에서 이미 들고 있다',seen[seen.length-1].own.includes('3456')||seen[seen.length-2].own.includes('3456'));
// 2. 줍기
const pk=await p.evaluate(async()=>{const D=GUGU.dbg;D.S.owned=D.S.owned.map((_,i)=>!i);D.S.w=0;await GO(7);const i=D.items.find(i=>GUGU.arms.is(i.kind));D.P.x=i.at[0];D.P.z=i.at[2];STEP(30,33,0);return{w:D.S.w,own:D.S.owned[3],left:D.items.some(i=>GUGU.arms.is(i.kind)),card:document.querySelector('#card').textContent}});ok('주우면 바로 손에 든다',pk.w===3&&pk.own&&!pk.left,pk);
}
// 3. 힘과 물
const DPS=async(k,name,list,sec,o={})=>p.evaluate(async([k,list,sec,o])=>{const D=GUGU.dbg,S=D.S,P=D.P;EMPTY();S.owned=S.owned.map(()=>true);await GUGU.arms.load([3,4,5,6]);S.w=k;const G=GUGU;const X=o.x??26,Z=o.z??25;Object.assign(P,{x:X,y:G.world.floorAt(X,Z),z:Z,yaw:0,pitch:0,vx:0,vz:0});GUGU.input.keys.KeyF=false;const es=list.map(([t,x,z,q])=>PUT(t,X+x,Z-z,q)),h0=es.map(e=>e.hp);STEP(4,33,0);GUGU.input.keys.KeyF=true;let w0=S.water,used=0,n=Math.round(sec*30),trap=0;for(let i=0;i<n;i++){const b=S.water;P.x=X;P.z=Z;P.vx=P.vz=0;P.yaw=0;es.forEach((e,j)=>{if(e.st!=='bub'&&!o.free){e.x=X+list[j][1];e.z=Z-list[j][2]}if(e.st==='bub'&&e.t<.05)trap++});STEP(1,33,0);used+=Math.max(0,b-S.water);S.water=100;GUGU.input.keys.KeyF=true}GUGU.input.keys.KeyF=false;return{dmg:es.map((e,i)=>Math.round(h0[i]-e.hp)),dps:+(es.reduce((s,e,i)=>s+h0[i]-e.hp,0)/sec).toFixed(1),water:+(used/sec).toFixed(1),shots:S.shots,trap}},[k,list,sec,o]).then(r=>{console.log('힘',name,JSON.stringify(r),'물 1에',(r.dps/Math.max(.1,r.water)).toFixed(1));return r});
await p.evaluate(()=>GO(0));
for(const [k,n] of [[0,'펌프'],[1,'연사'],[3,'압력솥'],[4,'오리'],[5,'스프링클러'],[6,'비눗방울']]){if(only&&!only.includes(k))continue;await DPS(k,n+' 하나',[['n',0,5.5]],12);await DPS(k,n+' 셋 몰림',[['n',-.9,5.5],['n',.9,5.8],['n',0,7]],12)}
console.log(bad?'실패 '+bad:'모두 통과');await b.close()})();
