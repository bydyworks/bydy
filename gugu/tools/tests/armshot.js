// 새 물총 넷을 쓰는 모습을 찍는다. [SIZE=가로x세로] [PC=1] node armshot.js <3~6> [이름] -> out/arms_<이름>_*.png
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const D=__dirname+'/out/';fs.mkdirSync(D,{recursive:true});const SHOT=true,k=+process.argv[2],tag=process.argv[3]||k;
const [W,H]=(process.env.SIZE||'832x384').split('x').map(Number);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const c=await b.newContext({viewport:{width:W,height:H},hasTouch:!process.env.PC,isMobile:!process.env.PC,deviceScaleFactor:+process.env.DSF||1});const p=await c.newPage();let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x===undefined?'':JSON.stringify(x))};
p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,600))});p.on('console',m=>m.type()==='error'&&console.log('C',m.text().slice(0,500)));
await p.addInitScript(t=>{Element.prototype.requestPointerLock=undefined;Element.prototype.requestFullscreen=undefined;localStorage.setItem('gugu3','{"q":1,"snd":false,"tut":false,"op":3,"tv":9}');window.GUGU_TIER=+t},SHOT?2:0);
await p.goto('file://'+path.resolve(__dirname,'../..')+'/index.html');await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:120000});
await p.evaluate(async shot=>{const G=GUGU,D=G.dbg;let raf=null;window.requestAnimationFrame=f=>{raf=f;return 1};await new Promise(r=>setTimeout(r,300));let t=performance.now();const rr=D.rd.render;
 window.STEP=(n,ms=33,draw=1)=>{for(let i=0;i<n;i++){t+=ms;D.S.air=100;D.rd.render=draw&&shot&&i>=n-2?rr:()=>{};const f=raf;raf=null;f&&f(t)}D.rd.render=rr};
 window.GO=async s=>{await D.loadStage(s);D.run();await new Promise(r=>setTimeout(r,60));if(G.inStory())document.querySelector('#skip').click();STEP(60,33,0);if(D.dropping)D.P.y=Math.min(D.P.y,1);STEP(40,33,0)};
 window.EMPTY=()=>{D.S.spit=0;for(const e of G.enemies())if(!e.legal){e.st='dead';e.t=9}D.pend.length=0;G.arms.clear();STEP(2,33,0);D.S.water=100;D.S.rage=0;D.S.complaints=0};
 window.PUT=(type,x,z,o={})=>{const e=D.spawn(Object.keys(G.ZONES)[0],type);Object.assign(e,{x,z,y:G.world.floorAt(x,z),alert:true,cool:99,home:[x,z],hp:1e5},o);return e}},SHOT);

const ST={3:7,4:10,5:2,6:3},pic=async n=>p.screenshot({timeout:120000,path:D+'arms_'+tag+'_'+n+'.png'});
await p.evaluate(async([k,s])=>{const D=GUGU.dbg;D.S.owned=D.S.owned.map((_,i)=>!i||i===1&&s!==7);D.S.w=0;D.S.left=D.S.left.map(()=>0);await GO(s);STEP(2)},[k,ST[k]]);await pic('0item');
await p.evaluate(()=>{const D=GUGU.dbg,i=D.items.find(i=>GUGU.arms.is(i.kind)),P=D.P;window.X0=[P.x,P.z,P.yaw];P.x=i.at[0];P.z=i.at[2];STEP(3,33,0);P.x=X0[0];P.z=X0[1];STEP(26)});await pic('1get');
// 눈앞에 비둘기 셋
await p.evaluate(()=>{const D=GUGU.dbg,P=D.P,G=GUGU;EMPTY();const f=[-Math.sin(P.yaw),-Math.cos(P.yaw)],r=[-f[1],f[0]];window.at=(l,s)=>[P.x+f[0]*l+r[0]*s,P.z+f[1]*l+r[1]*s];GUGU.input.auto=false;window.ES=[[6,-1.2],[6.5,1.1],[8.5,.1]].map(([l,s])=>{const[x,z]=at(l,s),e=PUT("n",x,z,{hp:400,cool:99});e.yaw=P.yaw+Math.PI;return e});STEP(6)});
await p.addStyleTag({content:'#say,#card{display:none!important}'});const fire=(n,hold=1)=>p.evaluate(([n,hold])=>{GUGU.input.keys.KeyF=!!hold;STEP(n);GUGU.input.keys.KeyF=false},[n,hold]);
if(k===3){await p.evaluate(()=>STEP(56));await pic("2full");await fire(1);await pic('3shot');await p.evaluate(()=>STEP(3));await pic('4shot')}
if(k===4){await fire(5);await pic('2out');await p.evaluate(()=>{GUGU.input.keys.KeyF=true;STEP(26);GUGU.input.keys.KeyF=false});await pic('3walk');for(let i=0;i<3;i++){await p.evaluate(()=>STEP(7));await pic('4go'+i)}}
if(k===5){await fire(3);await pic('2out');await p.evaluate(()=>STEP(28));await pic('3on');await p.evaluate(()=>STEP(7));await pic('4on')}
if(k===6){await p.evaluate(()=>ES.forEach(e=>e.hp=130));await fire(8);await pic('2blow');await p.evaluate(()=>{const P=GUGU.dbg.P;GUGU.input.keys.KeyF=true;for(let i=0;i<150;i++){const e=ES.find(e=>e.st!=='bub'&&e.st!=='dead');if(!e)break;P.yaw=Math.atan2(-(e.x-P.x),-(e.z-P.z));STEP(1,33,0)}GUGU.input.keys.KeyF=false;P.yaw=X0[2];STEP(8)});await pic("3trap");console.log(await p.evaluate(()=>JSON.stringify(ES.map(e=>[e.st,e.soap,+e.t.toFixed(1)]))));await p.evaluate(()=>{GUGU.arms.pop(ES.find(e=>e.st==='bub'));STEP(6)});await pic('4pop')}
console.log(k,await p.evaluate(()=>JSON.stringify([ES.map(e=>[e.st,Math.round(e.hp)]),GUGU.shaderErrors&&GUGU.shaderErrors.length,GUGU.dbg.S.w])));await b.close()})();
