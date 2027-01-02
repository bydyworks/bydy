# 뒷골목 저격의 소리를 assets/snd/snipe.js로 굽는다: python3 tools/snipe_snd.py [들어 볼 폴더]  (pip install numpy scipy, ffmpeg 필요)
# 새로 받은 소리는 없다. 게임에 이미 있는 녹음(assets/snd/fx.js, mus.js)을 자르고 겹쳐서 만든다. 골목의 되울림만 계산으로 만든 것이다
import base64,json,os,subprocess,sys
import numpy as np
from fractions import Fraction
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
SR=44100; O=os.path.dirname(os.path.abspath(__file__))+'/../assets/snd/'; rng=np.random.default_rng(7); S=lambda s:int(round(s*SR)); CL={}
def ff(a,x=None): return subprocess.run(['ffmpeg','-v','error',*a],input=x,capture_output=True,check=True).stdout
def bank(f): t=open(O+f+'.js').read(); return json.loads(t[t.index('= {"')+2:t.rindex(';')])
def clips():
    for f in ('fx','mus'):
        for k,v in bank(f).items():
            for i,b in enumerate(v):
                hz=''
                if isinstance(b,list): hz='_%g'%b[0] if b[0] else ''; b=b[1]
                CL[f'{f}_{k}{hz}_{i}']=b
def src(n,a=0,b=None):
    if isinstance(CL[n],str): CL[n]=np.frombuffer(ff(['-f','mp3','-i','-','-ac','1','-ar',str(SR),'-f','f32le','-'],base64.b64decode(CL[n])),np.float32).astype(float)
    return CL[n][S(a):None if b is None else S(b)].copy()
def cut(x,th=.08,pre=.0008): return x[max(0,np.flatnonzero(abs(x)>abs(x).max()*th)[0]-S(pre)):]
def pitch(x,r): f=Fraction(1/r).limit_denominator(400); return resample_poly(x,f.numerator,f.denominator) if r!=1 else x
def filt(x,hp=0,lp=0,o=2):
    if hp: x=sosfilt(butter(o,hp,'high',fs=SR,output='sos'),x)
    if lp: x=sosfilt(butter(o,lp,'low',fs=SR,output='sos'),x)
    return x
def bell(x,f,g,q=1.):
    A=10**(g/40); w=2*np.pi*f/SR; a=np.sin(w)/(2*q); c=np.cos(w); a0=1+a/A
    return sosfilt(np.array([[(1+a*A)/a0,-2*c/a0,(1-a*A)/a0,1,-2*c/a0,(1-a/A)/a0]]),x)
def env(x,i=.0005,hold=None,dec=None,o=.02):   # 짧게 켜고, hold 뒤로 dec초에 -60dB
    x=x.copy(); a=max(1,S(i)); x[:a]*=np.linspace(0,1,a)
    if hold is not None: t=np.arange(len(x))/SR; x*=np.where(t>hold,10**(-3*(t-hold)/dec),1); x=x[:min(len(x),S(hold+dec*1.1))]
    b=min(len(x)//2,S(o)); x[-b:]*=np.linspace(1,0,b); return x
pk=lambda x,d: x*(10**(d/20)/abs(x).max())
def add(*L):
    o=np.zeros(max(S(d)+len(x) for x,d in L))
    for x,d in L: o[S(d):S(d)+len(x)]+=x
    return o
def soft(x,d=-6): t=10**(d/20); m=abs(x); return np.where(m>t,np.sign(x)*(t+(1-t)*np.tanh((m-t)/(1-t))),x)
def room(rt=.5,n=.8):   # 벽 사이 3.5m의 첫 되울림 몇 개와 0.5초 꼬리
    L=[]
    for c in range(2):
        t=np.arange(S(n))/SR; z=filt(rng.standard_normal(len(t))*10**(-3*t/rt),220,4200,1)*np.clip((t-.012)/.02,0,1); z/=np.sqrt((z**2).sum())
        for k,(d,g) in enumerate(((.0103,.5),(.0137,.42),(.0206,.33),(.0272,.27),(.0411,.2))): z[S(d+(.0011*c if k%2 else 0))]+=g*(-1)**(k+c*(k%2))*.5
        L.append(z/np.sqrt((z**2).sum()))
    return L
IR=room()
def wide(x,send,n): return np.array([(np.r_[x,np.zeros(S(n))]+np.r_[fftconvolve(x,h)*send,np.zeros(S(n))][:len(x)+S(n)])[:S(n)] for h in IR])   # 되울림을 입혀 양쪽으로 벌린다
tail=lambda x,o: np.array([env(c,.0002,o=o) for c in x])
# ---------- 조각 ----------
def shot():   # 푸슉: 낮고 둥근 숨 + 어깨로 오는 반동 + 쇠 딸깍 + 물줄기
    puh=env(filt(pitch(cut(src('fx_breath_0'),.25),.80),160,2400),.0012,.035,.20); thud=env(filt(cut(src('fx_punch_0')),60,800),.0004,.035,.2); bang=env(filt(pitch(cut(src('fx_bomb_0'),.2),1.7),90,2600),.0005,.02,.16)
    clk=env(filt(cut(src('fx_click_1',.07)),1500,6500),.0003,.006,.05); w=env(filt(cut(src('fx_splash_0'),.2),1100,7000),.012,.06,.26); sp=env(filt(src('fx_swing_0',.15,.34),1500,8000),.02,.05,.24)
    return soft(add((pk(puh,-4),0),(pk(thud,-5),0),(pk(bang,-8),.002),(pk(clk,-13),0),(pk(w,-5),.04),(pk(sp,-7),.044)),-5)
def bolt(): a=env(filt(pitch(cut(src('fx_latch_0'),.15),1.12),350,9000),.0005,.05,.3); b=env(filt(pitch(cut(src('fx_latch_1'),.15),1.25),450,9000),.0005,.03,.22); return soft(add((pk(a[:S(.22)],-4),0),(pk(b,-2),.125)),-5)
def hit():   # 딱: 나무토막 + 시멘트 + 쇠 끝소리 + 물 튀김. 가슴에 오는 낮은 쿵을 살짝 받친다
    wd=env(src('mus_wood_1',.0468),.0004,.03,.3); w2=env(src('mus_wood_0',.0470),.0004,.02,.25); st=env(pitch(cut(src('fx_step_0')),1.35),.0002,.015,.1); tk=env(filt(cut(src('fx_tick_0',.055),.3),1800,9000),.0002,.006,.06)
    w=env(filt(cut(src('fx_splash_1',.140),.3),1300,11000),.001,.04,.40); lo=env(pitch(cut(src('fx_wood_0')),1.9),.0003,.02,.12); pu=env(filt(cut(src('fx_punch_1'),.3),45,420),.0004,.03,.2)
    return soft(pk(add((pk(wd,-1.5),0),(pk(w2,-8),.0006),(pk(st,-7),0),(pk(tk,-6),0),(pk(lo,-10),0),(pk(pu,-9),.001),(pk(w,-8),.007)),5),-7)
def hiss(p=.86,d=.40): return env(bell(filt(pitch(src('fx_hiss_0',.072),p),1100,11000),3300,3),.003,.03,d*1.7)
def fly(k,p=1.,n=1.45):   # 푸드덕: 두 번 이어 날며 점점 멀어진다
    a=filt(pitch(cut(src(f'fx_wings_{k%3}')),p),150,0)[:S(.60)]; b=filt(pitch(src(f'fx_wings_{(k+1)%3}',.20,.64),p*1.06),150,0); a=env(soft(pk(a,0),-7),.001,o=.04); b=env(soft(pk(b,0),-7),.015,o=.06)
    x=add((a,0),(b,.56),(b[:S(.40)],.98))[:S(n)]; t=np.arange(len(x))/SR; far=np.clip(t/1.35,0,1); x=(x*(1-far)+filt(x,0,1900,1)*far)*10**(-17*far/20); return env(x,.001,o=.12)
def coo(k,p): x=src('fx_coo_1',.2,1.0) if k else src('fx_coo_0',.04,.75); return env(filt(pitch(x,p),260,4000),.03,o=.18)
def body(k): a=env(filt(pitch(cut(src(f'fx_slap_{k}'),.2),.72),70,2600),.0005,.04,.25); b=env(filt(pitch(cut(src(f'fx_squish_{k}'),.15),.85),80,3000),.002,.06,.35); c=env(filt(cut(src(f'fx_splat_{k}'),.2),200,3500),.001,.05,.3); return soft(add((pk(a,-4),0),(pk(b,-6),.012),(pk(c,-5),.004)),-6)   # 철퍽: 둔하고 젖은 소리
def miss(k): a=env(filt(cut(src(f'fx_splash_{k}'),.2),500,7000),.001,.05,.4); b=env(filt(pitch(cut(src(f'fx_step_{k+1}')),.9),120,3000),.0005,.02,.1); return soft(add((pk(a,-4),0),(pk(b,-6),0)),-6)
def scope(up): a=env(filt(cut(src('fx_click_0'),.1),700,9000),.0004,.02,.14); b=env(filt(pitch(src('fx_belt_0'),1.5 if up else 1.2),900,8000),.004,.03,.16); return add((pk(b,-8),0),(pk(a,-3),.05 if up else .03))
def note(n,hz,d,o): x=pitch(cut(src(n),.05,.004),hz/float(n.split('_')[2])); return env(x[:S(d)],.006,o=o)
def allkill(root=169.0):   # 올킬: 금관과 팀파니의 짧은 팡파르 위로 떼가 한꺼번에 날아오른다. 높이는 머리 소리의 음에 맞췄다
    N=3.1; o=np.zeros((2,S(N))); T='mus_trom_174.61_3'; H3='mus_horn_261.63_3'; H2='mus_horn_220_2'; V='mus_violin_293.66_0'; r=np.random.default_rng(3)
    def put(x,t,pan=0.,send=.34):
        p=(pan+1)*np.pi/4
        for c,g in ((0,np.cos(p)*2**.5),(1,np.sin(p)*2**.5)): w=x*g; y=np.r_[w,np.zeros(S(.8))]+np.r_[fftconvolve(x,IR[c])*send,0][:len(x)+S(.8)]; i=S(t); m=min(len(y),S(N)-i); o[c,i:i+m]+=y[:m]
    for hz,n,g in ((root*.75,T,-7),(root*1.5,H3,-10)): put(pk(note(n,hz,.17,.05),g),0)
    for hz,n,g,p in ((root,T,-6,-.15),(root*1.25,H2,-9,.2),(root*1.5,H3,-9,-.25),(root*2,V,-13,.3)): put(pk(note(n,hz,1.5,.9),g),.19,p)
    put(pk(env(cut(src('mus_timp_0'),.15),.0005,o=.3),-6),.19); put(pk(env(filt(cut(src('mus_drum_0'),.15),45),.0005,.12,.7),-7),.19); put(pk(env(pitch(cut(src('fx_ding_0'),.1),root*12/2089.),.0003,.1,1.6),-13),.19)
    for j in range(8): put(pk(fly(j,.92+.04*(j%5)),-9-(j%3)),.16+j*.09+r.uniform(0,.03),r.uniform(-.8,.8))
    return tail(soft(o*.82,-5),.5)
def main(out=None):
    clips(); F={   # [소리, 크기(dB), kbps]. 둘로 나뉜 것은 양쪽, 나머지는 한쪽(게임에서 좌우로 가른다)
     'shot':[(tail(wide(shot(),.42,.95),.3),-5,96)],'bolt':[(bolt(),-15,64)],'hit':[(tail(wide(hit(),.24,.9),.3),-1.5,112)],'hiss':[(hiss(),-11,64)],'wings':[(fly(k,1+.04*k),-8,64) for k in range(3)],'coo':[(coo(1,1.12),-15,56),(coo(0,1.2),-15,56)],
     'body':[(body(k),-5,64) for k in (0,1)],'miss':[(miss(k),-8,64) for k in (0,1)],'in':[(scope(1),-13,64)],'out':[(scope(0),-15,64)],'all':[(allkill(),-2.5,112)]}
    D={}
    for k,v in F.items():
        D[k]=[]
        for i,(x,d,kb) in enumerate(v):
            x=np.atleast_2d(x); x=pk(x,d); n=len(x); b=ff(['-f','f32le','-ar',str(SR),'-ac',str(n),'-i','-','-c:a','libmp3lame','-b:a',f'{kb}k','-map_metadata','-1','-write_xing','0','-f','mp3','-'],x.T.astype(np.float32).tobytes()); D[k].append(base64.b64encode(b).decode()); print(k,i,n,'ch',round(x.shape[1]/SR,2),'s',len(b)//1000,'KB')
            if out: os.makedirs(out,exist_ok=True); open(f'{out}/{k}_{i}.mp3','wb').write(b)
    s=json.dumps(D); open(O+'snipe.js','w').write(f'(window.GUGU_SND = window.GUGU_SND || {{}}).snipe = {s};\n'); print('snipe.js',len(s)//1000,'KB')
if __name__=='__main__': main(*sys.argv[1:2])
