# 녹음된 소리를 다듬어 assets/snd/*.js로 굽는다: python3 tools/sounds.py <소리 폴더> [fx mus amb extra]  (pip install numpy, ffmpeg 필요)
# <소리 폴더> 안: gen/(힉스필드로 만든 소리), cc0/(npm game-sound-effects의 public/sounds), mus1/ mus2/(npm @minicut/music-samples-1, -2의 package)
import base64,json,os,subprocess,sys,tempfile
import numpy as np
SR=32000; I=sys.argv[1].rstrip('/')+'/'; O=os.path.dirname(os.path.abspath(__file__))+'/../assets/snd/'; T=tempfile.mkdtemp()+'/'
def load(f,a=0,b=None,hp=0,lp=0):
    fl=','.join(x for x in [hp and f'highpass=f={hp}',lp and f'lowpass=f={lp}'] if x)
    r=subprocess.run(['ffmpeg','-v','error','-i',I+f,*(['-af',fl] if fl else []),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True); assert r.stdout,(f,r.stderr)
    x=np.frombuffer(r.stdout,np.float32).copy(); return x[int(a*SR):None if b is None else int(b*SR)]
def rms(x,w=.05):
    n=max(1,int(w*SR)); p=np.concatenate([[0],np.cumsum(x.astype(float)**2)]); return np.sqrt(np.maximum(p[n:]-p[:-n],0)/n) if len(x)>n else np.array([np.sqrt((x**2).mean())])
def trim(x,head=.06,tail=.012):
    m=abs(x).max(); k=np.flatnonzero(abs(x)>m*head); a=max(0,k[0]-int(.004*SR)); e=np.flatnonzero(abs(x)>m*tail)[-1]; return x[a:e+int(.02*SR)]
def fade(x,i=.002,o=.03):
    x=x.copy(); a,b=int(i*SR),min(len(x)//2,int(o*SR)); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b); return x
# 가장 큰 순간의 크기를 맞춘다(봉우리는 부드럽게 눌러 넘치지 않게)
def level(x,t=.26):
    x=x*(t/(rms(x).max()+1e-9)); return np.where(abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((abs(x)-.7)/.25)),x)
def mix(*L):
    o=np.zeros(max(len(x) for x,_ in L)); [o.__setitem__(slice(0,len(x)),o[:len(x)]+x*g) for x,g in L]; return o
def mp3(x,kb):
    open(T+'a.raw','wb').write(x.astype(np.float32).tobytes()); subprocess.check_call(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',T+'a.raw','-b:a',f'{kb}k','-map_metadata','-1','-write_xing','0',T+'a.mp3']); return open(T+'a.mp3','rb').read()
def save(name,d):
    s=json.dumps({k:[base64.b64encode(b).decode() if isinstance(b,bytes) else b for b in v] if isinstance(v,list) else v for k,v in d.items()}); open(O+name+'.js','w').write(f'(window.GUGU_SND = window.GUGU_SND || {{}}).{name} = {s};\n'); print(name,len(s)//1024,'KB')
G=lambda n,a=0,b=None,**k:trim(load('gen/'+n+'.wav',a,b,**k)); C=lambda n,a=0,b=None,**k:trim(load('cc0/'+n+'.mp3',a,b,**k)); im='impact-sounds/'; oga='opengameart/'; fs='freesound/'; rpg='rpg-audio/'
def fx():
    body=[G('pump_0',hp=60),G('pump_1',hp=60),G('pump_3',hp=60)]; wet=[G('splat_0'),G('splat_1'),G('splat_3')]
    F={
     'pump':[mix((level(b),.8),(level(w),.45),(level(r),.75),(level(G('bomb_1',0,.3)),.3)) for b,w,r in zip(body,wet,(C(oga+'splash-2'),C(oga+'splash-5'),C(oga+'splash-3',.35,1)))],
     'splat':[mix((level(G(g,0,.28)),.5),(level(r[:int(.28*SR)]),.8)) for g,r in zip(('splat_0','splat_1','splat_3'),(C(oga+'splash-1'),C(oga+'splash-2'),C(oga+'splash-5')))],
     'jet':[mix((level(load('gen/jet_1.wav',.5,3.3)),.7),(level(load('cc0/'+oga+'water_flow-3.mp3',1,3.8)),.7),(level(np.tile(load('cc0/'+oga+'spray-2.mp3',.4,1.8),2)),.25))],
     'slap':[G('slap_0',0,.28),G('slap_1',0,.28),mix((level(G('slap_2',0,.3)),.6),(level(C(oga+'slap-1')),.8))],'douse':[G('douse_0'),G('douse_2'),C(oga+'hiss-1')],'bomb':[G('bomb_0'),G('bomb_1')],
     'alert':[G('alert_0',.3),G('alert_1',.3),G('alert_3',0,.6)],'pain':[G(f'pain_{k}',0,.5) for k in (0,1,2)],'dead':[G('dead_0'),G('dead_1'),G('dead_3')],'coo':[G('coo_0',.3),G('coo_1')],
     'wings':[mix((level(G(g,0,.75)),.5),(level(C(oga+'wing_flap-1',.15,.95)),.7),(level(C(oga+'wing_flap-2')),.5)) for g in ('wings_0','wings_1','wings_2')],'cough':[G('cough_0'),G('cough_1'),G('cough_2')],'fit':[G('fit_1',0,3.9)],'hawk':[G('hawk_0',0,.85)],'ptui':[G('hawk_0',1.02)],
     'puff':[G('puff_0'),G('puff_1')],'zap':[G('zap_0'),G('zap_1')],'whistle':[G('whistle_0'),G('whistle_1')],'train':[load('gen/train_0.wav')],'yell':[G('yell_0'),G('yell_1')],
     'slam':[mix((level(G('slam_1',hp=45)),1),(level(C(oga+'ground_slam-2')),.7))],'punch':[C(im+f'impactPunch_medium_00{k}') for k in (0,2,4)],'wood':[C(im+f'impactWood_heavy_00{k}') for k in (0,2)],
     'metal':[C(im+f'impactMetal_medium_00{k}') for k in (0,2)],'latch':[C(oga+'reload-4'),C(oga+'reload-1')],'click':[C(rpg+'metalClick'),C(oga+'reload-3')],'lighter':[C(fs+'lighter-3',0,.35)],
     'breath':[C(oga+'breath-1')],'gasp':[C(fs+'gasp-1')],'snort':[C(fs+'pig-2')],'hiss':[C(oga+'hiss-2'),C(oga+'hiss-4')],'spray':[load('cc0/'+oga+'spray-2.mp3',.15)],
     'squish':[C(oga+f'squish-{k}') for k in (1,3,4)],'pop':[C(oga+'pop-1'),C(oga+'pop-4')],'plop':[C(oga+'splash-4')],'splash':[C(oga+'splash-2'),C(oga+'splash-5')],'flow':[load('cc0/'+oga+'water_flow-1.mp3',0,3.4)],
     'cloth':[C(rpg+'cloth1'),C(rpg+'cloth3')],'swing':[C(oga+'spray-1'),C(oga+'whoosh-4',0,.35)],'spark':[load('cc0/'+oga+'electric-1.mp3',0,1.9)],'motor':[load('cc0/'+fs+'generator-1.mp3',0,2.6)],
     'step':[C(im+f'footstep_concrete_00{k}') for k in range(5)],'land':[C(im+'impactSoft_heavy_000'),C(im+'impactSoft_heavy_002')],'coins':[C(rpg+'handleCoins2')],'ding':[C(oga+'bell-3')],'belt':[C(rpg+'beltHandle1')],'tick':[C(oga+'clock_tick-4')],'heart':[C(oga+'heartbeat-1',hp=30)],
    }
    save('fx',{k:[mp3(fade(level(x)),64) for x in v] for k,v in F.items()}); extra()
# 나중에 더한 소리: 실제 벽시계와 괘종시계가 째깍이는 녹음, 수정과 종(황금 물총). 이미 구운 fx.js에 cc0/만으로 더한다(gen/이 없어도 된다)
def extra():
    t=open(O+'fx.js').read(); D=json.loads(t[t.index('= {"')+2:t.rindex(';')]); A=load('cc0/'+oga+'clock_tick-2.mp3'); B=load('cc0/'+oga+'clock_tick-1.mp3'); cut=lambda x,a,d=.42:x[int(a*SR):int((a+d)*SR)]
    hit=lambda a,b:mix((level(cut(A,a)),.8),(level(cut(B,b)),.55))   # 초침의 또각에 나무통의 울림을 섞는다
    F={'ticka':[hit(.030,.012),hit(2.030,2.015)],'tocka':[hit(1.028,1.014),hit(3.027,3.021)],'crystal':[C('interface-sounds/glass_004'),C(oga+'bell-1')],'chimes':[C(oga+'chime-1')],'chimel':[C(oga+'chime-2')]}
    D.update({k:[base64.b64encode(mp3(fade(level(x)),64)).decode() for x in v] for k,v in F.items()}); save('fx',D)
# 실제 악기 녹음(VSCO-2-CE, CC0). 이름 끝 숫자는 그 녹음의 음높이(Hz)
def mus():
    S2='mus2/VSCO-2-CE/'; S1='mus1/VSCO-2-CE/'; f=lambda n:{'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}[n[:-1]]+12*(int(n[-1])+2); hz=lambda n:round(440*2**((f(n)-69)/12),2); D={}
    def put(k,n,p,d,o=.15,kb=56,t=.22): D.setdefault(k,[]).append([hz(n) if n else 0,base64.b64encode(mp3(fade(level(trim(load(p),.03)[:int(d*SR)],t),.003,o),kb)).decode()])
    for n in ('C1','E1','G1','B1','D2','F2','A2'):
        for r in (1,2): put('spic',n,S2+f'Strings/Cello Section/spic/spic_{n}_v2_RR{r}.wav',.6)
    for n in ('C1','G1','D2','A2'): put('cello',n,S2+f'Strings/Cello Section/susvib/susvib_{n}_v3_1.wav' if n not in('G1',) else S2+f'Strings/Cello Section/susvib/susvib_{n}_v1_1.wav',3.6,.5)
    for n in ('D3','A3','D5'): put('violin',n,S2+f'Strings/Violin Section/susVib/VlnEns_susVib_{n}_v1.wav',3.6,.5)
    for n in ('G1','D2','A2','C3'): put('horn',n,S1+f'Brass/F Horn/sus/MOHorn_sus_{n}_v3_1.wav',2.4,.3)
    for n in ('D#1','A#1','D2','F2'): put('trom',n,S1+f'Brass/Tenor Trombone/sus/tenortbn_sus_{n}_v3_1.wav',1.5,.2)
    for r in (1,2): put('timp','',S2+f'Percussion/Timpani/Timpani3_Hit_v3_rr{r}_Sum.wav',1.3,.4)
    for n in ('fff_1','ff_1','mp_1'): put('drum','',S2+f'VSCO 1 Percussion/drums/bass/bdrum_{n}.wav',.9,.3)
    for k in (1,2,4): put('tamb','','cc0/freesound/tambourine-%d.mp3'%k,.35,.05)
    for r in (1,2): put('wood','',f'mus1/VCSL/Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr{r}.wav',.25,.05)
    save('mus',D)
# 주변 소리: 뒤 2초를 앞 2초에 섞어 이음새 없이 돌게 한다. mp3 앞뒤의 빈틈을 피하려고 앞뒤를 0.2초씩 더 굽는다
def amb():
    # 실제 녹음을 앞에 두고 만든 소리로 빈 곳을 채운다: (만든 소리 몫, [(녹음, 몫), ...])
    REAL={'city':(.35,[(fs+'traffic-3',.9)]),'sub':(.6,[(oga+'crowd-1',.5)]),'alley':(.6,[(fs+'traffic-1',.6)]),'school':(.6,[(fs+'traffic-3',.25),(oga+'wind-4',.2)]),'roof':(.4,[(oga+'wind-4',.8),(fs+'traffic-3',.35)]),'plant':(1,[]),'den':(.7,[(oga+'crowd-1',.18)])}; nz=lambda x:x/np.sqrt((x**2).mean())
    for k in ('city','sub','alley','school','roof','plant','den'):
        x=load(f'gen/a{k}_0.wav',.4,13.6,hp=45 if k!='den' else 60); g,L=REAL[k]; x=nz(x)*g+sum((nz(np.resize(load('cc0/'+f+'.mp3',.4,13.6,hp=60),len(x)))*v for f,v in L),np.zeros(len(x))); n=2*SR; w=np.sqrt(np.linspace(0,1,n)); y=x[:-n].copy(); y[:n]=x[:n]*w+x[-n:]*w[::-1]; L=len(y); p=int(.2*SR); g=rms(np.concatenate([y[-SR//4:],y,y[:SR//4]]),.5)[:L]; y=y*np.minimum(1,1.25*np.median(g)/g); y=np.concatenate([y[-p:],y,y[:p]]); y*=.12/np.sqrt((y**2).mean()); y=np.tanh(y*1.1)/1.1
        save('amb_'+k,{'len':L/SR,'pad':.2,'d':[mp3(y,48)]})
for k in (sys.argv[2:] or ('fx','mus','amb')): globals()[k]()
