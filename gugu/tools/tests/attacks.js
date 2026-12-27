const { chromium } = require('playwright'); const D=(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:640,height:300}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log('C',m.text().slice(0,300)));
await p.addInitScript(()=>{Element.prototype.requestPointerLock=undefined;setInterval(()=>{for(const q of ['body[data-op]:not([data-op=title]) #learnX','#perk:not(.hidden) #perkL button']){const b=document.querySelector(q);if(b)b.click()}},200)&&localStorage.setItem('gugu3','{"q":0,"snd":false,"op":3}');const real=requestAnimationFrame.bind(window);window.__man=false;window.requestAnimationFrame=f=>{if(window.__man){window.__f=f;return 1}return real(t=>window.__man?(window.__f=f):f(t))}});
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html#town');await p.waitForFunction(()=>GUGU.dbg&&GUGU.dbg.ready,null,{timeout:90000});
const out=await p.evaluate(async()=>{const G=GUGU,D=G.dbg,S=D.S,P=D.P,H=D.H,I=G.input,o=[];D.rd.render=()=>{};window.__man=true;let t=performance.now()+1e5;const step=n=>{for(let i=0;i<n;i++){t+=1000/30;const f=__f;__f=null;f(t)}};
await new Promise(r=>setTimeout(r,60));I.poll=()=>{};
const set=async(type,d,st=1)=>{Object.assign(S,{air:100,water:100,owned:[true,true,true],w:0});await D.loadStage(st);D.run();for(const e of G.enemies())if(!e.legal){e.st='dead';e.t=9}D.pend.length=0;step(3);S.killed=0;Object.assign(P,{x:26,y:.6,z:25.5,yaw:0,pitch:0,vx:0,vz:0,vy:0});const e=D.spawn('plaza',type);Object.assign(e,{x:type==='x'?26-d*.3:26,z:25.5-d,y:.6,alert:true,see:true,cool:0,home:[26,25.5-d]});return e};
for(const type of Object.keys(G.TYPES)){const e=await set(type,type==='t'?7.5:7);let hits=0,a0=100,see={};for(let i=0;i<30*14;i++){step(1);see[e.st]=(see[e.st]||0)+1;if(S.air<a0-1)hits++;a0=S.air;if(!G.playing)break}o.push([type,'14초 가만히 있으면 공기',Math.round(S.air),'맞음',hits,JSON.stringify(see),'구름',H.clouds.length].join(' '))}
// 대걸레: 고리 되받기
{const e=await set('n',6);for(let i=0;i<90&&!H.rings.length;i++)step(1);let back=false;for(let i=0;i<60;i++){if(H.rings.length&&H.rings[0].m.position.distanceTo(D.cam.position)<2.6&&!back){I.melee=true;back=true}step(1);}o.push('되받아치기: 공기 '+Math.round(S.air)+' 상대 체력 '+Math.round(e.hp)+' '+e.st)}
// 돌진 쳐내기
{const e=await set('x',6);let m=false;for(let i=0;i<150;i++){if(e.st==='lunge'&&Math.hypot(e.x-P.x,e.z-P.z)<3.4&&!m){I.melee=true;m=true}step(1);if(m&&e.st==='daze')break}o.push('돌진 쳐내기: '+e.st+' 공기 '+Math.round(S.air)+' 체력 '+Math.round(e.hp))}
// 옆으로 피하기
{const e=await set('x',8);let h=0;for(let i=0;i<150;i++){I.s=e.st==='lunge'?1:0;step(1);if(e.st==='daze'){h=1;break}}I.s=0;o.push('돌진 피하기: '+(h?'빗나가 멍해짐':'?')+' 공기 '+Math.round(S.air))}
// 굴뚝 앞뒤
for(const back of[0,1]){const e=await set('c',5);e.yaw=back?Math.PI:0;const h=e.hp;D.hurt(e,99,0,0,-1,0,e.x,2,e.z,false);o.push('굴뚝 '+(back?'뒤':'앞')+' 한 발 피해 '+Math.round(h-e.hp))}
// 가까이서 끄면 폐가 회복된다
{const e=await set('b',4);S.air=40;I.fire=true;step(70);I.fire=false;step(60);o.push('가까이서 끈 뒤 목숨 40 -> '+Math.round(S.air)+' '+e.st)}
// 라이터
{const e=await set('l',8);const n=D.spawn('plaza','n');Object.assign(n,{x:29,z:19,y:.6,alert:false});let f=0;for(let i=0;i<240&&!f;i++){step(1);if(n.fired)f=i}o.push('라이터: '+(f?'동료 불붙음 '+(f/30).toFixed(1)+'초, 체력 '+n.hp:'실패 '+e.st))}
return o});console.log(out.join('\n'));await b.close()})().catch(e=>{console.log(e);process.exit(1)});
