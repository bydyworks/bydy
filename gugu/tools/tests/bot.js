
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=require('path').resolve(__dirname,'../..');const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}const m={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':m});r.end(d)})}).listen(+process.env.PORT);
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:640,height:300}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{const real=window.requestAnimationFrame.bind(window);window.__man=false;window.requestAnimationFrame=f=>{if(window.__man){window.__f=f;return 1}return real(t=>{if(window.__man){window.__f=f}else f(t)})}});
await p.goto('http://localhost:'+process.env.PORT+'/');await p.waitForFunction(()=>window.GUGU&&GUGU.dbg&&GUGU.dbg.ready,null,{timeout:180000});
await p.evaluate(()=>{const G=GUGU,D=G.dbg,W=G.world;D.rd.render=()=>{};window.__man=true;window.__t=performance.now()+1e5;
 // grid
 const N=0.5,H=[];let GW=104,GH=80;const mk=()=>{H.length=0;GW=2*Math.max(52,G.SIZE[0]);GH=2*Math.max(40,G.SIZE[1]);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=(i+.5)*N,z=(j+.5)*N;let y=W.floorAt(x,z);H.push(y>-5&&W.overlap(x,y+0.47,z,0.36,1.25)<0&&!(G.BOOTH&&(r=>x>r[0]-.6&&x<r[2]+.6&&z>r[1]-.6&&z<r[3]+.6)(G.BOOTH.r))?y:null)}};mk();
 window.__path=(sx,sz,gx,gz)=>{const id=(x,z)=>Math.min(GH-1,Math.max(0,z/N|0))*GW+Math.min(GW-1,Math.max(0,x/N|0));const g=id(gx,gz),s=id(sx,sz),dist=new Int32Array(GW*GH).fill(-1);dist[g]=0;const Q=[g];
  for(let h=0;h<Q.length&&h<40000;h++){const c=Q[h],ci=c%GW,cj=c/GW|0;for(const[a,b2]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=ci+a,j=cj+b2;if(i<0||j<0||i>=GW||j>=GH)continue;const n=j*GW+i;if(dist[n]>=0||H[n]===null)continue;if((H[c]??H[n])-H[n]>0.45)continue;dist[n]=dist[c]+1;Q.push(n)}}
  let c=s;if(dist[c]<0){let bd=1e9;for(let a=-3;a<=3;a++)for(let b2=-3;b2<=3;b2++){const n=c+a+b2*GW;if(n>=0&&n<GW*GH&&dist[n]>=0&&H[n]-D.P.y<.5&&a*a+b2*b2<bd){bd=a*a+b2*b2;c=n}}if(bd===1e9)return null}
  for(let k=0;k<3;k++){let nb=c;for(const n of[c+1,c-1,c+GW,c-GW])if(n>=0&&n<GW*GH&&dist[n]>=0&&dist[n]<dist[nb])nb=n;c=nb}return[(c%GW+.5)*N,((c/GW|0)+.5)*N]};
 window.sim=async(o)=>{const S=D.S,P=D.P,I=G.input;Object.assign(S,{air:100,water:100,score:0,killed:0,owned:[true,o.w===1,o.w===2],w:o.w||0,shots:0,hits:0,total:0});await D.loadStage(o.stage);mk();D.run();
  const poll=I.poll,ram0=window.__ram||0,dr0=window.__dr||0;I.poll=()=>{};const DT=1/30,seen=new Set(),T0={},kills={},blowsBy={};let r={mop:0,rings:0,vol:0,hits:0,ringAir:0,drain:0,t:0,see0:0,see1:0,see2:0,see3:0,firstVol:null,firstHit:null,minAir:100,flying:0},pa=100,first=new Map(),st=new Map(),delay=0,cur=null,side=1,sideT=0,stage=o.stage,dt2=0,wavet=[],pw=0,wp=null,wpT=0,lh=0,noh=0,lt=0,lx=0,lz=0,un=0,ua=0;
  while(G.playing&&r.t<o.max){if(o.tr){(r.tr??=[]).push([P.x,P.y,P.z,S.water,dt2,un,G.road.wall].map(v=>+(+v).toFixed(1)).join())}(r.last??=[]).push([P.x,P.y,P.z,P.vx,P.vy,P.vz,+P.ground,S.air].map(v=>+(+v).toFixed(2)).join());if(r.last.length>8)r.last.shift();if(G.ROAD&&P.y<-1&&P.z>13){r.fell=r.last.join(' | ');break}const E=G.enemies().filter(e=>!e.legal&&e.st!=='dead');const ex=P.x,ez=P.z,dd=e=>Math.hypot(e.x-ex,e.z-ez);
   I.f=I.s=0;I.fire=false;I.dyaw=I.dpitch=0;
   const vis=E.filter(e=>dd(e)<Math.min(D.den?Math.max(13,D.den.vis):99,o.w===2?7.5:16)&&W.sees(P.x,P.y+1.58,P.z,e.x,e.y+1.2*e.T.s,e.z)).sort((a,b)=>dd(a)-dd(b));
   if(!o.idle){let tg=vis[0];if(tg!==cur){cur=tg;delay=o.dl||0.35}delay-=DT;
    let goal=null;const w=D.WEAPONS[S.w];if(S.water<12&&!w.can)dt2=1;if(S.water>95||G.end.on)dt2=0;
    if(dt2){let h=G.dbg.hyd.filter(h=>h.on).map(h=>h.at).sort((a,b)=>Math.hypot(a[0]-ex,a[2]-ez)-Math.hypot(b[0]-ex,b[2]-ez))[0];if(h&&Math.hypot(h[0]-ex,h[2]-ez)>1.5)goal=[h[0],h[2]];else if(!h&&G.road.goal()){const q=G.road.goal();goal=[q[0],q[2]-1]}}
    else if(!tg||(dd(tg)>(w.can?6:o.stop))){const n=tg||E.slice().sort((a,b)=>dd(a)-dd(b))[0];if(n)goal=[n.x,n.z]}
    const rg=G.road.goal(),rw=G.road.on&&ez>G.road.wall-4;if(rg&&(!tg||rw||dd(tg)>8)&&!dt2)goal=[rg[0],rg[2]-(G.end.on?0:1)];else if(rw&&!tg&&!dt2)goal=[ex,ez-6];const hs=S.hits;if(hs!==lh){lh=hs;noh=0}else if(tg&&!dt2)noh+=DT;else noh=0;if(tg&&!goal&&noh>2.5){goal=[tg.x,tg.z];if(noh>6)noh=0}
    lt+=DT;if(lt>1){if(goal&&Math.hypot(ex-lx,ez-lz)<0.6){un=0.8;ua=Math.random()*6.28;I.jump=true}lt=0;lx=ex;lz=ez}un-=DT;
    let mvx=0,mvz=0;if(un>0){mvx=Math.sin(ua);mvz=Math.cos(ua)}else if(goal){wpT-=DT;if(!wp||wpT<0){wpT=0.12;wp=__path(ex,ez,goal[0],goal[1])}if(wp){const l=Math.hypot(wp[0]-ex,wp[1]-ez)||1;mvx=(wp[0]-ex)/l;mvz=(wp[1]-ez)/l}}else{wp=null;if(o.strafe&&!dt2){sideT-=DT;if(sideT<0){sideT=0.6+Math.random()*0.8;side=-side}mvx=Math.cos(P.yaw)*side;mvz=-Math.sin(P.yaw)*side}}
    let ty,tp=0;if(tg&&!(dt2&&0)){const y=tg.y+tg.h*0.62;ty=Math.atan2(-(tg.x-ex),-(tg.z-ez));tp=Math.atan2(y-(P.y+1.58),dd(tg))}else if(mvx||mvz)ty=Math.atan2(-mvx,-mvz);
    if(ty!==undefined){let q=(ty-P.yaw)%6.2832;if(q>3.1416)q-=6.2832;if(q<-3.1416)q+=6.2832;const mx=o.turn*DT;I.dyaw=Math.max(-mx,Math.min(mx,q*0.35));I.dpitch=Math.max(-mx,Math.min(mx,(tp-P.pitch)*0.35));if(tg&&delay<0&&Math.abs(q)<0.09&&(w.can?dd(tg)<w.range-1:S.water>=w.cost))I.fire=document.getElementById('cross').className!=='no'}
    const sn=Math.sin(P.yaw),cs=Math.cos(P.yaw);I.f=(-sn*mvx-cs*mvz)*o.sp;I.s=(cs*mvx-sn*mvz)*o.sp;
   }
   if(vis[0]&&dd(vis[0])<2.6&&Math.random()<(o.slow?.05:.5)){I.melee=true;r.mop++}
   const can=E.filter(e=>e.alert&&e.see&&dd(e)<20).length;r['see'+Math.min(3,can)]+=DT;if(D.rings.length)r.flying+=DT;
   const hp=new Map(E.map(e=>[e,e.hp]));const air=S.air,kl=S.killed;let nW=S.wave;
   for(const e of E)if(e.st==='blow'&&e.shot&&!e.cnt){}
   __t+=DT*1000;const f=__f;__f=null;f(__t);r.t+=DT;
   let nr=0;for(const q of D.rings)if(!seen.has(q)){seen.add(q);nr++}if(nr){r.rings+=nr;r.vol++;r.firstVol??=+r.t.toFixed(1)}
   for(const [e,h] of hp){if(e.hp<h&&!first.has(e))first.set(e,r.t);if(e.st==='dead'&&!e.kk){e.kk=1;(kills[e.type]??=[]).push(r.t-first.get(e))}}
   const dA=air-S.air;const gain=S.killed-kl;if(gain===0){if(dA>5){r.hits++;r.ringAir+=dA;r.firstHit??=+r.t.toFixed(1)}else if(dA>0)r.drain+=dA}
   if(o.imm)S.air=100;r.minAir=Math.min(r.minAir,S.air);
  }
  I.poll=poll;r.end=G.playing?'timeout':(S.air<=0?'air0':S.complaints>=3?'compl':'clear');r.killed=S.killed;r.ram=(window.__ram||0)-ram0;r.dr=(window.__dr||0)-dr0;r.left=G.enemies().filter(e=>!e.legal&&e.st!=='dead').map(e=>e.type+Math.round(e.x)+','+Math.round(e.z)).join(' ');r.air=S.air;r.pos=[P.x,P.y,P.z,G.road.wall].map(v=>+v.toFixed(1)).join();r.compl=S.complaints;r.kt={};for(const k in kills)r.kt[k]=kills[k];return r}});
 const runs=[];const Q=+process.env.ST;for(const [n,o] of [['stand',{}],['strafe',{strafe:true}]])runs.push([n+' s'+(Q+1),{tr:!!process.env.TR,max:300,imm:!process.env.REAL,...(process.env.SLOW?{dl:1.1,sp:.6,turn:1.5,slow:1}:{dl:.6,sp:.75,turn:2.2}),stop:9,stage:Q,w:Q>1&&!o.strafe?1:0,...o},+process.env.K||3]);
 for(let [n,o,k] of runs){const A=[];for(let i=0;i<k;i++)A.push(await p.evaluate(o=>sim(o),o));const all=A.slice();if(!o.idle&&A.some(a=>a.end==='clear')){const c=A.filter(a=>a.end==='clear');A.length=0;A.push(...c)}k=A.length;const m=f=>(A.reduce((s,a)=>s+(f(a)||0),0)/k);const kt={};for(const a of A)for(const t in a.kt)(kt[t]??=[]).push(...a.kt[t]);
 for(const a of all)if(a.fell)console.log('떨어짐',a.fell);if(process.env.TR)for(const a of all)if(a.end!=='clear')console.log('TR',a.end,a.tr.slice(-900).filter((v,i)=>i%20===0).join(' | '));console.log(n,JSON.stringify({ram:m(a=>a.ram).toFixed(1),dr:m(a=>a.dr).toFixed(1),ends:all.map(a=>a.end).join(),t:m(a=>a.t).toFixed(0),kills:m(a=>a.killed).toFixed(1),volPerMin:(m(a=>a.vol)/m(a=>a.t)*60).toFixed(1),ringPerMin:(m(a=>a.rings)/m(a=>a.t)*60).toFixed(1),hits:m(a=>a.hits).toFixed(1),hitPerMin:(m(a=>a.hits)/m(a=>a.t)*60).toFixed(2),ringAir:m(a=>a.ringAir).toFixed(1),pal:all.map(a=>a.minAir|0).join(),drain:m(a=>a.drain).toFixed(1),minAir:m(a=>a.minAir).toFixed(0),endAir:m(a=>a.air).toFixed(0),pct_can0123:[0,1,2,3].map(i=>(m(a=>a['see'+i])/m(a=>a.t)*100).toFixed(0)).join('/'),firstVol:A.map(a=>a.firstVol).join(),firstHit:A.map(a=>a.firstHit).join(),kt:Object.fromEntries(Object.entries(kt).map(([t,v])=>[t,(v.sort((a,b)=>a-b)[v.length>>1]).toFixed(2)+' n'+v.length])),left:A[0].left,pos:all.map(a=>a.pos).join(' | ')}))}
await b.close();srv.close()})().catch(e=>{console.log(e);process.exit(1)});
