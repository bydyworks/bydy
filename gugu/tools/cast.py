# 새 악당 굽기: python3 tools/cast.py <GLB 폴더> <이름> ...   예) python3 tools/cast.py ~/glb volt
# 폴더의 <이름>.glb를 읽어 assets/m/<이름>.js로 굽는다. 동작은 tools/motion의 뼈대 애니메이션을 옮겨 쓴다.
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from glb import *
MO=HERE+'/motion/'; D=(sys.argv[1] if len(sys.argv)>1 else '.')+'/'; KEYS=[k for k in sys.argv[2:] if k!='peek']
S={f:GLB(MO+f+'.glb') for f in ['p342','pigeon','p16','p51','p178','p608','p512','p398','p127']}; SM={k:sampler(g,0) for k,g in S.items()}
nm=lambda g:{n.get('name'):i for i,n in enumerate(g.j['nodes'])}
def hand(f):  # 오른손이 가장 빠른 순간
    g=S[f]; dur,at=SM[f]; n=nm(g)['RightHand']; T=np.arange(0,dur,1/30); P=np.array([world(g,at(t))[n][:3,3] for t in T]); v=np.linalg.norm(np.diff(P,axis=0),axis=1); return T[v[2:-2].argmax()+2],dur,P,T
if __name__=='__main__' and 'peek' in sys.argv:
    for f in ['p398','p127','p51']:
        t,d,P,T=hand(f); print(f,'peak',round(t,2),'of',round(d,2)); print([ (round(float(T[i]),1),P[i].round(2).tolist()) for i in range(0,len(T),9)])
    sys.exit()
# 이름: 원본, 재생 fps, 장수, 시작초, 끝초, 한 번만
tt=hand('p398')[0]; ts=hand('p127')[0]
C={'idle':('p342',2.2,20,0,None,False),'walk':('pigeon',12,14,0,1.0,False),'run':('p16',16,8,0,None,False),'blow':('p51',9.5,8,.27,.5,True),'hit':('p178',12,8,.08,.75,True),'die':('p608',12,9,0,.75,True),
   'charge':('p512',15,8,0,None,False),'throw':('p398',12,9,tt-.42,tt+.3,True),'slam':('p127',12,11,ts-.55,ts+.4,True)}
FRAC={'blow','hit','die'}
MOUTH={'man2':.72,'man3':.8}   # 입 높이 보정(사람만)
BEAK={'gang':.815,'chief':.86,'tan':.855,'guard':.872,'head':.862,'plumb':.853,'cabbie':.862}   # 앞머리나 모자챙이 부리보다 튀어나온 악당: 입 높이(키에 대한 비율)
def loop(f):
    g=S[f]; m=mesh(g); dur,at=SM[f]; z=pose(g,m,at(0)); z=z-z.mean(0); return min((np.abs((q:=pose(g,m,at(t)))-q.mean(0)-z).mean(),t) for t in np.arange(.8,dur,1/30))[1]
WL=loop('pigeon')
def cast(k,extra,size=256):
    g=GLB(D+k+'.glb'); m=mesh(g); N=nm(g); rest=pose(g,m); h=rest[:,1].max(); face=rest[(rest[:,1]>h*.72)]
    W=world(g); hd=W[N['Head']][:3,3]; idx=np.where((rest[:,1]>hd[1]-.02*h)&(np.abs(rest[:,0]-hd[0])<.09*h))[0]
    if k.startswith('man'): y0=hd[1]+.055*h*MOUTH.get(k,1); idx=idx[np.abs(rest[idx,1]-y0)<.014*h]   # 사람은 코가 아니라 입
    if k in BEAK: idx=np.where((np.abs(rest[:,1]/h-BEAK[k])<.014)&(np.abs(rest[:,0]-hd[0])<.05*h))[0]
    tip=idx[rest[idx,2].argmax()]
    frames=[];clips={};mouths=[]; js=g.j['skins'][m[5]]['joints']; names={g.j['nodes'][j]['name'] for j in js}
    hip=nodeTRS(g.j['nodes'][N['Hips']])[0]
    man=k.startswith('man')   # 흡연부스 사람은 서서 피우고 움찔하기만 한다
    for name in (['idle','hit'] if man else ['idle','walk','run','blow','hit','die']+extra):
        f,fps,n,a,b,once=C[name]; fps,n=(fps*.6,n*3//5) if man else (fps,n); s=S[f]; dur,at=SM[f]; sn=nm(s); hb=nodeTRS(S['pigeon'].j['nodes'][nm(S['pigeon'])['Hips']])[0]
        a=a*dur if name in FRAC else a; b=dur if b is None else b*dur if name in FRAC else b; b=WL if name=='walk' else b; b=min(b,dur); clips[name]=[len(frames),n,fps,once]
        for i in range(n):
            o=at(a+(b-a)*i/(n-1 if once else n)); ov={}
            for q in names:
                if sn.get(q) in o:
                    own=nodeTRS(g.j['nodes'][N[q]]); src=o[sn[q]]; t=own[0].copy()
                    if q=='Hips': t=src[0]*(hip[1]/hb[1] if abs(hb[1])>1e-6 else 1)
                    ov[N[q]]=[t,src[1],own[2]]
            p=pose(g,m,ov); c=p[:,[0,2]].mean(0); p[:,0]-=c[0]; p[:,2]-=c[1]; p*=1.75/h
            if name in('die','slam','throw','idle','blow','hit'): p[:,1]-=p[:,1].min()
            frames.append(p); mouths.append(p[tip]+[0,-.01,0])
    print(k,'nv',len(m[0]),'frames',len(frames),'beak',rest[tip].round(2)); return pack(k,frames,m[1],m[2],g.img(0),clips,mouths,size,160)
O={}; EX={**{k:['charge','slam','throw'] for k in ('gang','chief','tan','guard','head','plumb','cabbie')},'rush':['charge'],'taxi':['throw'],'boss':['charge','slam','throw'],'king':['charge','slam','throw'],'chim':['slam']}
for k in KEYS: O[k]=cast(k,EX.get(k,[]))
for k,v in O.items(): open(HERE+'/../assets/m/'+k+'.js','w').write('(window.GUGU_MODELS = window.GUGU_MODELS || {})["'+k+'"] = '+json.dumps(v)+';\n')
print({k:len(json.dumps(v))//1024 for k,v in O.items()},'KB')
