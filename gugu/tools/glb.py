import json,struct,io,base64,sys
import numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class GLB:
    def __init__(s,p):
        b=open(p,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; s.j=json.loads(b[20:20+n]); s.b=b[20+n+8:]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); sz=np.dtype(t).itemsize*c
        if st and st!=sz: r=np.stack([np.frombuffer(s.b,t,c,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c)
        if a.get('normalized'): r=r/np.iinfo(t).max
        return r
    def img(s,i):
        v=s.j['bufferViews'][s.j['images'][i]['bufferView']]; o=v.get('byteOffset',0); return Image.open(io.BytesIO(s.b[o:o+v['byteLength']])).convert('RGB')
def trs(t,q,sc):
    x,y,z,w=q; R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M=np.eye(4); M[:3,:3]=R*np.array(sc); M[:3,3]=t; return M
def nodeTRS(n):
    return [np.array(n.get('translation',[0,0,0]),float),np.array(n.get('rotation',[0,0,0,1]),float),np.array(n.get('scale',[1,1,1]),float)]
def world(g,over={}):
    N=g.j['nodes']; W=[None]*len(N)
    def rec(i,P):
        n=N[i]; L=np.array(n['matrix'],float).reshape(4,4).T if 'matrix' in n else trs(*(over.get(i) or nodeTRS(n))); W[i]=P@L
        for c in n.get('children',[]): rec(c,W[i])
    for r in g.j['scenes'][g.j.get('scene',0)]['nodes']: rec(r,np.eye(4))
    return W
def mesh(g):
    """(정점, uv, 면, 관절, 무게, 스킨, 노드번호) 하나로 합침"""
    P=[];U=[];I=[];J=[];Wt=[];sk=None;nd=None;o=0
    for ni,n in enumerate(g.j['nodes']):
        if 'mesh' not in n: continue
        nd=ni
        if 'skin' in n: sk=n['skin']
        for p in g.j['meshes'][n['mesh']]['primitives']:
            a=p['attributes']; v=g.acc(a['POSITION']).astype(float); P.append(v); U.append(g.acc(a['TEXCOORD_0']).astype(float)); I.append(g.acc(p['indices']).reshape(-1).astype(int)+o); o+=len(v)
            if 'JOINTS_0' in a: J.append(g.acc(a['JOINTS_0']).astype(int)); Wt.append(g.acc(a['WEIGHTS_0']).astype(float))
    return np.concatenate(P),np.concatenate(U),np.concatenate(I),np.concatenate(J) if J else None,np.concatenate(Wt) if Wt else None,sk,nd
def pose(g,m,over={}):
    P,_,_,J,Wt,sk,nd=m; W=world(g,over); H=np.c_[P,np.ones(len(P))]
    if sk is None: return (H@W[nd].T)[:,:3]
    s=g.j['skins'][sk]; IB=g.acc(s['inverseBindMatrices']).astype(float).reshape(-1,4,4).transpose(0,2,1); M=np.stack([W[j]@IB[k] for k,j in enumerate(s['joints'])]); T=np.einsum('vk,vkab->vab',Wt/Wt.sum(1,keepdims=True),M[J]); return np.einsum('vab,vb->va',T,H)[:,:3]
def sampler(g,an):
    A=g.j['animations'][an]; ch=[]
    for c in A['channels']:
        s=A['samplers'][c['sampler']]; ch.append((c['target']['node'],c['target']['path'],g.acc(s['input']).reshape(-1).astype(float),g.acc(s['output']).astype(float),s.get('interpolation','LINEAR')))
    dur=max(c[2][-1] for c in ch)
    def at(t):
        o={}
        for n,p,T,V,m in ch:
            if p=='weights': continue
            r=o.setdefault(n,nodeTRS(g.j['nodes'][n])); i=max(0,min(len(T)-1,np.searchsorted(T,t,'right')-1)); k=min(len(T)-1,i+1); f=0 if k==i else min(1,max(0,(t-T[i])/(T[k]-T[i]))); a,b=V[i],V[k]
            if p=='rotation':
                if a@b<0: b=-b
                q=a*(1-f)+b*f; r[1]=q/np.linalg.norm(q)
            else: r[0 if p=='translation' else 2]=a*(1-f)+b*f
        return o
    return dur,at
def pack(name,frames,uv,idx,img,clips,mouths,size=256,colors=128):
    F=np.stack(frames); sc=np.abs(F).max()/32000; q=np.round(F/sc).astype('<i2'); f=io.BytesIO(); img.resize((size,size),Image.LANCZOS).quantize(colors,dither=0).save(f,'PNG',optimize=True); e=lambda a:base64.b64encode(a.tobytes()).decode()
    return dict(nv=F.shape[1],count=len(F),scale=float(sc),pos=e(q),uv=e(np.round(np.clip(uv,0,1)*65535).astype('<u2')),idx=e(idx.astype('<u2')),clips=clips,mouths=[[round(float(x),4) for x in m] for m in mouths],tex='data:image/png;base64,'+base64.b64encode(f.getvalue()).decode())
