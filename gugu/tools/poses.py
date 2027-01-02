# 뒷골목 저격 단계의 비둘기와 일반 사람 굽기: python3 tools/poses.py [이름 ...]   (비둘기와 같은 옷을 입은 사람의 머리: suit shirt boss driver uncle student, 지나가는 사람: 1 3 4 7 10 12)
# 지금 있는 캐릭터(assets/m/*.js)는 움직임만 구워져 있고 뼈대가 없다. 동작의 뼈 회전은 tools/motion에 그대로 있으니
# 프레임마다의 점 위치에서 뼈 길이와 점마다의 무게를 거꾸로 풀고(recover), 그 뼈대에 새 자세를 입힌다: 기대기, 쪼그려 앉기, 전화하기.
# 옷은 그림에서 색만 바꿔 여러 벌을 만든다(skins). 결과는 assets/m/sn_<이름>.js(slim.py의 줄인 꼴)
import sys, os, json, re, io, base64, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from itertools import combinations
from PIL import Image, ImageDraw, ImageFont
from glb import *
import slim
MO = HERE + '/motion/'; AS = HERE + '/../assets/m/'
S = {f: GLB(MO + f + '.glb') for f in ['p342', 'pigeon', 'p16', 'p51', 'p178', 'p608']}; SM = {k: sampler(g, 0) for k, g in S.items()}
nm = lambda g: {n.get('name'): i for i, n in enumerate(g.j['nodes'])}
PA = {'Hips': None, 'Spine02': 'Hips', 'Spine01': 'Spine02', 'Spine': 'Spine01', 'neck': 'Spine', 'Head': 'neck'}
for s in ('Left', 'Right'): PA.update({s + 'Shoulder': 'Spine', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'Hand': s + 'ForeArm', s + 'UpLeg': 'Hips', s + 'Leg': s + 'UpLeg', s + 'Foot': s + 'Leg', s + 'ToeBase': s + 'Foot'})
BN = list(PA); I = {b: i for i, b in enumerate(BN)}; P = [-1 if PA[b] is None else I[PA[b]] for b in BN]; NB = len(BN)

# ---------- 줄인 모델(slim.py)을 다시 편다 ----------
def unslim(d):
    nv, nf, nu, K, ni = d['nv'], d['count'], d['nu'], d['k'], d['ni']; T = nf * 3; raw = zlib.decompress(base64.b64decode(d['z']), -15); N = len(raw) // 2; b = np.frombuffer(raw, np.uint8); q = b[:N].astype(np.int64) | b[N:].astype(np.int64) << 8; q = np.where(q & 1, -(q + 1 >> 1), q >> 1); at = [0]
    def take(n): at[0] += n; return q[at[0] - n:at[0]]
    def high(n):
        o = np.zeros(n, int); top = 0
        for i, v in enumerate(take(n)): o[i] = top - v; top += o[i] == top
        return o
    idx, rank = high(ni), high(nv); C = take(K * nu).reshape(K, nu).cumsum(1).T * d['tc']; V = take(K * T).reshape(K, 3, nf).cumsum(2).transpose(0, 2, 1).reshape(K, T) * np.array(d['sb'])[:, None]; mu = (take(T).reshape(3, nf).cumsum(1).T * 1e-4).reshape(-1); uv = take(nv * 2).reshape(2, nv).cumsum(1).T / d['ub']
    return dict(P=(C @ V + mu).reshape(nu, nf, 3)[rank].transpose(1, 0, 2), UV=uv, IX=idx.reshape(-1, 3), clips=d['clips'], mouths=np.array(d['mouths']), tex=d['tex'])
def load(name): return unslim(slim.read(AS + name + '.js')[0][1])

# ---------- 뼈 ----------
def q2m(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def grot(f, t):   # 뼈마다의 전체 회전
    o = SM[f][1](t); n = nm(S[f]); R = []
    for i, b in enumerate(BN): k = n[b]; L = q2m((o[k] if k in o else nodeTRS(S[f].j['nodes'][k]))[1]); R.append(L if P[i] < 0 else R[P[i]] @ L)
    return np.array(R)
def hips(f, t): return SM[f][1](t)[nm(S[f])['Hips']][0] * .01
def loop():
    g = S['pigeon']; m = mesh(g); dur, at = SM['pigeon']; z = pose(g, m, at(0)); z = z - z.mean(0); return min((np.abs((q := pose(g, m, at(t))) - q.mean(0) - z).mean(), t) for t in np.arange(.8, dur, 1 / 30))[1]
WL = loop()
# tools/cast.py와 같은 때에 찍은 프레임들
C = {'idle': ('p342', 20, 0, None, False), 'walk': ('pigeon', 14, 0, 1.0, False), 'run': ('p16', 8, 0, None, False), 'blow': ('p51', 8, .27, .5, True), 'hit': ('p178', 8, .08, .75, True), 'die': ('p608', 9, 0, .75, True)}; FRAC = {'blow', 'hit', 'die'}
CM = {'idle': ('p342', 12, 0, None, False), 'hit': ('p178', 4, .08, .75, True)}   # 사람(man1~16)은 서서 피우고 움찔하는 것뿐이다
def times(c, C=C): f, n, a, b, once = C[c]; dur = SM[f][0]; a = a * dur if c in FRAC else a; b = dur if b is None else b * dur if c in FRAC else b; b = min(WL if c == 'walk' else b, dur); return f, [a + (b - a) * i / (n - 1 if once else n) for i in range(n)]
n0 = nm(S['pigeon']); OFF0 = np.array([np.zeros(3) if P[i] < 0 else nodeTRS(S['pigeon'].j['nodes'][n0[b]])[0] * .01 for i, b in enumerate(BN)])
def fk(R, off, root):
    T = np.zeros(R.shape[:2] + (3,))
    for i in range(NB): T[:, i] = root if P[i] < 0 else T[:, P[i]] + np.einsum('fab,b->fa', R[:, P[i]], off[i])
    return T
KID = {b: [c for c in range(NB) if P[c] == b] for b in range(NB)}; END = {'Head': .24, 'LeftHand': .16, 'RightHand': .16, 'LeftToeBase': .08, 'RightToeBase': .08}
def far(X, T, R):   # 점마다 뼈 토막까지의 거리(제곱)
    O = np.zeros((len(X), NB))
    for b in range(NB):
        q = [T[c] for c in KID[b] if BN[b] not in ('Hips', 'Spine') or 'Spine' in BN[c] or BN[c] == 'neck'] or [T[b] + R[b] @ np.array([0, END.get(BN[b], .1), 0])]; u = q[0] - T[b]; k = np.clip((X - T[b]) @ u / max(u @ u, 1e-9), 0, 1); O[:, b] = ((X - T[b] - k[:, None] * u) ** 2).sum(1)
    return O
def recover(d, name, C=C, near0=0):
    R, X, H = [], [], []
    for c in C:
        f, T = times(c, C)
        for i, t in enumerate(T): R.append(grot(f, t)); X.append(d['P'][d['clips'][c][0] + i]); H.append(hips(f, t)[1])
    R, X, H = np.array(R), np.array(X), np.array(H); F, V = X.shape[:2]
    def fit(off, n):
        root = np.c_[np.zeros(F), H, np.zeros(F)]; last = 9
        for it in range(n):
            T = fk(R, off, root); Y = np.zeros((V, NB, 3)); E = np.zeros((V, NB))
            for b in range(NB): L = np.einsum('fba,fvb->fva', R[:, b], X - T[:, None, b]); Y[:, b] = L.mean(0); E[:, b] = ((L - L.mean(0)) ** 2).sum(2).mean(0)
            if near0: E0 = E; E = E + near0 * max(1, 10 - it) * far(X[0], T[0], R[0])   # 프레임이 적은 모델은 처음에 가까운 뼈부터 붙여 본다
            a = E.argmin(1); e = np.sqrt((E0 if near0 else E)[np.arange(V), a]); m = NB * 3 + F * 3; A = np.zeros((m, m)); B = np.zeros(m); ok = e < max(.012, np.percentile(e, 60))
            if it > 8 and last - e.mean() < 1e-6: break
            last = e.mean()
            for b in range(NB):
                v = np.where(ok & (a == b))[0]
                if len(v) < 4: continue
                M = np.zeros((F, 3, m)); c = b
                while P[c] >= 0: M[:, :, c * 3:c * 3 + 3] = np.einsum('fba,fbc->fac', R[:, b], R[:, P[c]]); c = P[c]
                for f in range(F): M[f, :, NB * 3 + f * 3:NB * 3 + f * 3 + 3] = R[f, b].T
                M = (M - M.mean(0)).reshape(-1, m); q = np.einsum('fba,fvb->fva', R[:, b], X[:, v]).mean(1); q = (q - q.mean(0)).reshape(-1); A += len(v) * M.T @ M; B += len(v) * M.T @ q
            reg = np.r_[np.tile([40., .5, 40.] if near0 else [.5] * 3, NB), np.full(F * 3, 1e-4)]; A[np.diag_indices(m)] += reg; B += reg * np.r_[off.reshape(-1), root.reshape(-1)]; x = np.linalg.solve(A, B); off = x[:NB * 3].reshape(NB, 3); root = x[NB * 3:].reshape(F, 3); off[0] = 0
        return last, off, T, Y, E
    k = min((fit(OFF0 * q, 18)[:2] for q in (1, .92, .84, .76, .68)), key=lambda q: q[0]); last, off, T, Y, E = fit(k[1], 60)
    near = {b: {b} | ({P[b]} if P[b] >= 0 else set()) | {c for c in range(NB) if P[c] == b} for b in range(NB)}; W = np.zeros((V, 4)); J = np.zeros((V, 4), int); YY = np.zeros((V, 4, 3)); res = np.zeros(V); lam = .25 * np.sqrt(F)
    for v in range(V):   # 무게: 가까운 뼈 셋 안에서 (w*y, w)를 함께 푼다
        b0 = E[v].argmin(); cand = [c for c in sorted(near[b0] | set(np.argsort(E[v])[:2]), key=lambda b: E[v, b])[:5] if c != b0]; best = None
        for cs in [(b0,)] + [(b0, c) for c in cand] + [(b0,) + q for q in combinations(cand[:4], 2)]:
            n = len(cs); M = np.zeros((F * 3 + 3 * n + 1, 4 * n)); q = np.zeros(len(M)); q[:F * 3] = X[:, v].reshape(-1); q[-1] = 300
            for i, b in enumerate(cs):
                M[:F * 3, i * 4:i * 4 + 3] = R[:, b].reshape(-1, 3); M[:F * 3, i * 4 + 3] = T[:, b].reshape(-1); M[-1, i * 4 + 3] = 300
                for a in range(3): M[F * 3 + i * 3 + a, i * 4 + a] = lam; M[F * 3 + i * 3 + a, i * 4 + 3] = -lam * Y[v, b, a]
            x = np.linalg.lstsq(M, q, rcond=None)[0]
            if (x[3::4] < -.02).any(): continue
            r = np.sqrt(((M[:F * 3] @ x - q[:F * 3]) ** 2).sum() / F)
            if best is None or r + .0009 * (n - 1) < best[0]: best = (r + .0009 * (n - 1), cs, x, r)
        _, cs, x, res[v] = best
        for i, b in enumerate(cs): J[v, i] = b; W[v, i] = x[i * 4 + 3]; YY[v, i] = x[i * 4:i * 4 + 3]
    print(name, '뼈대 되살리기 오차 보통 %.1fmm, 95%% %.1fmm' % (res.mean() * 1000, np.percentile(res, 95) * 1000), flush=True); fr = {}; i = 0
    for c in C: fr[c] = (R[i:i + C[c][1]], T[i:i + C[c][1]]); i += C[c][1]
    return dict(off=off, J=J, W=W, Y=YY, fr=fr, err=res.mean())
def given():   # 김 대리는 뼈대가 든 원본(tools/motion/pigeon.glb)이 있다. 줄이면서 바뀐 점 차례는 걷는 첫 모습으로 맞춘다
    d = load('pigeon'); g = S['pigeon']; m = mesh(g); rest = pose(g, m); s = 1.75 / rest[:, 1].max(); n = nm(g); sk = g.j['skins'][m[5]]; IB = g.acc(sk['inverseBindMatrices']).astype(float).reshape(-1, 4, 4).transpose(0, 2, 1); names = [g.j['nodes'][j]['name'] for j in sk['joints']]
    V = len(m[0]); J = np.zeros((V, 4), int); W = np.zeros((V, 4)); Y = np.zeros((V, 4, 3)); w = m[4] / m[4].sum(1, keepdims=True); H = np.c_[m[0], np.ones(V)]
    for v in range(V):
        for i in range(4):
            if w[v, i] == 0: continue
            k = names[m[3][v, i]]; y = IB[m[3][v, i]] @ H[v]
            if k not in I: y = trs(*nodeTRS(g.j['nodes'][n[k]])) @ y; k = 'Head'
            J[v, i] = I[k]; W[v, i] = w[v, i]; Y[v, i] = y[:3] * .01 * s * w[v, i]
    p = pose(g, m, SM['pigeon'][1](0)) * s; p[:, [0, 2]] -= p[:, [0, 2]].mean(0); q = d['P'][d['clips']['walk'][0]]; uv = m[1]; D = ((p[None] - p[None].mean(1) - (q - q.mean(0))[:, None]) ** 2).sum(2) + .2 * ((uv[None] - d['UV'][:, None]) ** 2).sum(2); o = D.argmin(1); print('suit 원본과 맞춘 오차 %.1fmm' % (np.sqrt(D.min(1)).mean() * 1000), flush=True)
    return d, dict(off=OFF0 * s, J=J[o], W=W[o], Y=Y[o], fr=None)

# ---------- 자세 ---------- 모델은 +z를 본다. 모델의 오른손은 -x
def rot(ax, a): ax = np.array(ax, float) / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(a, b): b = np.array(b, float) / np.linalg.norm(b); v = np.cross(a, b); return np.eye(3) if np.linalg.norm(v) < 1e-8 else rot(v, np.arctan2(np.linalg.norm(v), a @ b))
def under(b):
    def up(c):
        while c: yield c; c = PA[c]
    return [c for c in BN if b in up(c)]
SUB = {b: [I[c] for c in under(b)] for b in BN}; sin = lambda u: np.sin(u * 2 * np.pi)
class Pose:
    def __init__(s, u, f='p342', a=0, b=None): t = a + u * ((SM[f][0] if b is None else b) - a); s.R = grot(f, t); s.hip = np.array([0, hips(f, t)[1], 0.])
    def turn(s, b, ax, a): s.R[SUB[b]] = rot(ax, a) @ s.R[SUB[b]]
    def aim(s, b, d): s.R[SUB[b]] = between(s.R[I[b]] @ np.array([0, 1, 0.]), d) @ s.R[SUB[b]]   # 뼈는 저마다 +y로 뻗는다
    def spine(s, *k):   # 허리에서 머리까지의 기울기(앞이 +)
        for b, v in zip(('Spine02', 'Spine01', 'Spine', 'neck', 'Head'), k): s.aim(b, [0, 1, v])
    def hipx(s, a): s.R[0] = rot([1, 0, 0], a) @ s.R[0]
def idle(u): p = Pose(u); p.spine(-.02, .02, .05, .16, .04); return p
def lean(u):   # 등 뒤(-z) 벽에 기대어 한 발을 벽에 대고 선다
    p = Pose(u); b = sin(u) * .03; p.hipx(-.12); p.spine(-.26 + b, -.2 + b, -.08, .18, .02 + b)
    p.aim('LeftUpLeg', [.05, -1, .34]); p.aim('LeftLeg', [.02, -1, .2]); p.aim('LeftFoot', [.15, -.42, .9]); p.aim('LeftToeBase', [.12, -.02, 1])
    p.aim('RightUpLeg', [-.14, -1, .95]); p.aim('RightLeg', [.02, -1, -1.15]); p.aim('RightFoot', [-.05, -1, .22]); p.aim('RightToeBase', [-.05, -.9, .5])
    p.aim('LeftArm', [.34, -1, -.06]); p.aim('LeftForeArm', [-.2, -.72, .55]); p.aim('LeftHand', [-.5, -.75, .35]); p.turn('Spine01', [0, 1, 0], .16 * sin(u)); p.turn('Head', [0, 1, 0], .38 * sin(u + .15)); return p
def squat(u):   # 쪼그려 앉기: 발바닥은 바닥에, 팔은 무릎에
    p = Pose(u); b = sin(u) * .05; k = .5 + .5 * sin(u); p.hipx(.32); p.spine(.5 + b, .62 + b, .5, .3, .04)
    for s, q in (('Left', 1), ('Right', -1)): p.aim(s + 'UpLeg', [.42 * q, .3, 1]); p.aim(s + 'Leg', [-.06 * q, -1, -.52]); p.aim(s + 'Foot', [.3 * q, -.5, .9]); p.aim(s + 'ToeBase', [.3 * q, -.05, 1])
    p.aim('LeftArm', [.28, -.62, .95]); p.aim('LeftForeArm', [-.28, -.5, .9]); p.aim('LeftHand', [-.2, -1, .35]); p.aim('RightArm', [-.25, -.72, .8]); p.aim('RightForeArm', [.3, .3 + .45 * k, .8 - .35 * k]); p.aim('RightHand', [.45, .5, .3]); p.turn('Spine01', [0, 1, 0], .12 * sin(u + .3)); p.turn('Head', [0, 1, 0], .42 * sin(u + .4)); return p
def ring(p, b):   # 왼손의 전화를 귀에 댄다
    p.turn('Head', [0, 0, 1], -.16 + .03 * b); p.aim('LeftShoulder', [1, .28, .02]); p.aim('LeftArm', [.9, -.62, .5]); p.aim('LeftForeArm', [-.6, 1, 0]); p.aim('LeftHand', [-.45, 1, -.1]); return p
def phone(u):   # 왼손으로 전화하며 몸을 흔들고 두리번거린다
    p = Pose(u); b = sin(u); p.spine(-.05, .02, .06, .16, .04); p.turn('Spine02', [0, 0, 1], .07 * b); p.turn('Spine01', [0, 1, 0], .14 * sin(u + .2)); p.turn('Head', [0, 1, 0], .24 * sin(u * 2)); return ring(p, b)
def call(u): return ring(Pose(u, 'pigeon', 0, WL), sin(u))   # 전화하며 걷는다
# 지나가는 사람: 걷기, 코를 막고 걷기, 달아나기, 움찔하기
def walk(u): return Pose(u, 'pigeon', 0, WL)
def cover(u): p = walk(u); b = sin(u) * .03; p.spine(.02, .06, .1, .26, .12); p.aim('RightShoulder', [-1, .1, .25]); p.aim('RightArm', [-.34, -.62 + b, .72]); p.aim('RightForeArm', [.5, .78, .2]); p.aim('RightHand', [.9, .42, -.1]); return p
def run(u): return Pose(u, 'p16')
def flinch(u): return Pose(u, 'p178', .08 * SM['p178'][0], .75 * SM['p178'][0])
FOLK = {'walk': (walk, 14, None), 'cover': (cover, 14, None), 'run': (run, 8, 16), 'hit': (flinch, 8, 12)}
NEW = {'idle': (idle, 10, 1.6), 'lean': (lean, 8, 1.5), 'squat': (squat, 8, 1.7), 'phone': (phone, 8, 1.9), 'call': (call, 14, None)}   # None은 걷기와 같은 빠르기   # 자세: 프레임 수, 1초에 몇 장
def skin(r, p):
    T = np.zeros((NB, 3)); X = np.zeros((len(r['J']), 3))
    for i in range(NB): T[i] = p.hip if P[i] < 0 else T[P[i]] + p.R[P[i]] @ r['off'][i]
    for i in range(4): X += np.einsum('vab,vb->va', p.R[r['J'][:, i]], r['Y'][:, i]) + r['W'][:, i:i + 1] * T[r['J'][:, i]]
    return X, T

# ---------- 그림 ---------- 아래에 32칸 띠를 덧대 휴대폰과 가방 색을 둔다
BAR = 32
def texmap(im, d, r, X):   # 그림의 점마다: 3D 자리, 가장 센 뼈
    N = im.width; P3 = np.full((N, N, 3), np.nan); B = np.full((N, N), -1); dom = r['J'][np.arange(len(r['J'])), r['W'].argmax(1)]; UV = d['UV'] * N
    for t in d['IX']:
        a, b, c = UV[t]; lo = np.maximum(0, np.floor(np.minimum(np.minimum(a, b), c) - 1).astype(int)); hi = np.minimum(N - 1, np.ceil(np.maximum(np.maximum(a, b), c) + 1).astype(int)); D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if (hi < lo).any() or abs(D) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1) + .5, np.arange(lo[1], hi[1] + 1) + .5); l0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / D; l1 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / D; l = np.stack([l0, l1, 1 - l0 - l1]); m = (l > -.25).all(0); inn = (l >= -.02).all(0)
        s = (slice(lo[1], hi[1] + 1), slice(lo[0], hi[0] + 1)); w = m & (inn | (B[s] < 0)); P3[s][w] = np.einsum('kij,kc->ijc', l, X[t])[w]; B[s][w] = dom[t][l.argmax(0)][w]
    return P3, B
def hsv(a): return np.array(Image.fromarray(a.astype(np.uint8)).convert('HSV')).astype(float)
def paint(a, mask, rgb, k=1.0):   # 밝고 어두운 결은 두고 색만 바꾼다
    L = a @ [.3, .59, .11]; m = np.median(L[mask]) if mask.any() else 1; a[mask] = np.clip(np.array(rgb, float) * (1 + (L[mask][:, None] / max(m, 1) - 1) * k), 0, 255)
def word(t, w, h):
    f = ImageFont.truetype(HERE + '/Galmuri11-Bold.ttf', 44); im = Image.new('L', (400, 80)); ImageDraw.Draw(im).text((10, 10), t, 255, font=f); im = im.crop(im.getbbox()).resize((w, h), Image.LANCZOS); return np.array(im) > 110
hue = lambda H, a, b, s=40: (H[..., 0] >= a) & (H[..., 0] <= b) & (H[..., 1] > s)
ARM = [I[s + b] for s in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand', 'Shoulder')]; LEG = [I[s + b] for s in ('Left', 'Right') for b in ('UpLeg', 'Leg')] + [0]; HD = [I['Head'], I['neck']]
def jacket(a, H, P3, B, body, arm, trim, pants, cap, back):   # 과잠: 몸통과 소매 색이 다르고 단에 줄이 있다
    pink = hue(H, 225, 255, 60) | (H[..., 0] < 4) & (H[..., 1] > 90); sl = np.isin(B, [I[s + b] for s in ('Left', 'Right') for b in ('Arm', 'ForeArm')]); teal = hue(H, 105, 140, 60) & ~np.isin(B, HD)
    paint(a, pink & ~sl, body, .9); paint(a, pink & sl, arm, .8); paint(a, teal, body, .6); paint(a, teal & (np.nan_to_num((P3[..., 1] * 60) % 2.4) < .9), trim, .5)
    paint(a, hue(H, 18, 40, 20) & np.isin(B, LEG) & (H[..., 1] < 110), pants, 1.1); paint(a, hue(H, 24, 40, 150), cap, .9)
    x, y, z = np.nan_to_num(P3[..., 0], nan=9), np.nan_to_num(P3[..., 1]), np.nan_to_num(P3[..., 2]); tor = ~np.isin(B, HD + LEG)
    def put(t, x0, x1, y0, y1, face, c):
        w = word(t, 96, 48); m = tor & (face * z > .02) & (x > x0) & (x < x1) & (y > y0) & (y < y1); u = ((x - x0) / (x1 - x0) if face > 0 else (x1 - x) / (x1 - x0)); v = (y1 - y) / (y1 - y0); q = np.where(m); k = w[np.clip((v[q] * 48).astype(int), 0, 47), np.clip((u[q] * 96).astype(int), 0, 95)]; a[q[0][k], q[1][k]] = c
    put('G', .055, .135, 1.17, 1.27, 1, arm); put(back, -.115, .115, 1.2, 1.3, -1, arm)
def skins(k, im, d, r, X):
    a0 = np.array(im).astype(float); H = hsv(a0); P3, B = texmap(im, d, r, X); O = {}
    def add(n, f): a = a0.copy(); f(a); O[n] = a
    suit = (H[..., 1] < 45) & (H[..., 2] > 50) & (H[..., 2] < 140) & ~np.isin(B, HD)
    if k == 'suit': add('grey', lambda a: 0); add('navy', lambda a: paint(a, suit, (44, 54, 92), 1)); add('beige', lambda a: paint(a, suit, (150, 128, 96), .8))
    if k == 'shirt':
        red = hue(H, 245, 255, 120) | (H[..., 0] < 8) & (H[..., 1] > 170) & (H[..., 2] < 190); white = (H[..., 1] < 30) & (H[..., 2] > 150) & ~np.isin(B, HD)
        add('band', lambda a: 0)
        def blue(a): paint(a, red & np.isin(B, HD), (78, 90, 104), .5); paint(a, white, (150, 184, 226), .9); paint(a, red & ~np.isin(B, HD), (40, 52, 110), .8)
        add('blue', blue)
    if k == 'boss': add('brown', lambda a: 0); add('coal', lambda a: paint(a, hue(H, 8, 30, 50) & (H[..., 2] < 130) & ~np.isin(B, HD), (62, 64, 74), .9))
    if k == 'driver': add('tan', lambda a: 0); add('courier', lambda a: (paint(a, hue(H, 20, 34, 70) & (H[..., 2] > 90), (214, 84, 34), .9), paint(a, hue(H, 140, 165, 70), (52, 56, 66), .9)))
    if k == 'uncle': add('green', lambda a: 0)
    if k == 'student': add('navy', lambda a: jacket(a, H, P3, B, (30, 42, 88), (232, 224, 204), (226, 178, 60), (74, 96, 138), (38, 40, 48), 'GUGU')); add('wine', lambda a: jacket(a, H, P3, B, (112, 26, 40), (214, 214, 218), (240, 236, 226), (58, 60, 70), (200, 196, 186), 'GUGU'))
    out = {}
    for n, a in O.items():
        b = np.zeros((a.shape[0] + BAR, a.shape[1], 3)); b[:-BAR] = a; q = b[-BAR:]; q[:] = (40, 40, 44); q[:, 0:32] = (20, 22, 26); q[4:28, 36:60] = (190, 228, 255); q[:, 64:96] = (38, 46, 44); q[:, 96:128] = (52, 62, 58); q[6:9, 100:124] = (150, 150, 140); q[16:19, 100:124] = (150, 150, 140); q[:, 128:160] = (30, 36, 36)   # 휴대폰, 켜진 화면, 가방, 앞주머니, 끈
        f = io.BytesIO(); Image.fromarray(b.clip(0, 255).astype(np.uint8)).save(f, 'WEBP', quality=90, method=6); out[n] = 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
    return out

# ---------- 굽기 ----------
SRC = {'suit': 'pigeon', 'shirt': 'rush', 'boss': 'fat', 'driver': 'taxi', 'uncle': 'head', 'student': 'vape'}
KEEP = {'walk': 14, 'run': 8, 'hit': 8}
def above(IX, dom, X, r):   # 머리와 목의 면: 모두 머리에 붙었거나, 머리에 걸쳐 있으면서 목 축에 바짝 붙은 것
    h = np.isin(dom[IX], HD); q = X[np.isin(dom, HD)]; q = q[q[:, 1] < q[:, 1].min() + .06]; c = np.median(q[:, [0, 2]], 0); return h.all(1) | h.any(1) & (np.linalg.norm(X[IX][..., [0, 2]] - c, axis=2) < r).all(1)
def plume(IX, dom, X, UV, im):   # 머리에 걸친 면 가운데 깃털만: 색이 옷보다 깃털에 가까운 것. 옷깃은 남는다
    h = np.isin(dom[IX], HD); a = np.array(im).astype(float); n = len(a); k = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], float); k /= k.sum(1, keepdims=True); p = np.clip((np.einsum('sk,tkc->tsc', k, UV[IX]) * n).astype(int), 0, n - 1); c = a[p[..., 1], p[..., 0]]; f, w = h.all(1), ~h.any(1); o = above(IX, dom, X, .1)
    for t in np.where(h.any(1) & ~f)[0]: df, dw = [np.linalg.norm(c[q].reshape(-1, 1, 3) - c[t][None], axis=2).min(0).mean() for q in (f, w)]; o[t] |= df < dw
    return o
def cube(c, ux, uy, uz, cell):   # 모난 상자: 점 24개, 면 12개. cell은 띠에서의 칸(0~7)
    c, ux, uy, uz = [np.array(q, float) for q in (c, ux, uy, uz)]; V, U, F = [], [], []
    for a, b, n in ((ux, uy, uz), (uy, ux, -uz), (uy, uz, ux), (uz, uy, -ux), (uz, ux, uy), (ux, uz, -uy)):
        k = len(V); V += [c + n - a - b, c + n + a - b, c + n + a + b, c + n - a + b]; q = cell(n) if callable(cell) else cell; U += [[q + .1, .9], [q + .9, .9], [q + .9, .1], [q + .1, .1]]; F += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
    return np.array(V), np.array(U), np.array(F)
def bake(k):
    if k == 'suit': d, r = given()
    else: d = load(SRC[k]); r = min((recover(d, k, C, q) for q in (0, .1, .4)), key=lambda r: r['err'])
    im = Image.open(io.BytesIO(base64.b64decode(d['tex'].split(',')[1]))).convert('RGB'); N = im.width; X0 = d['P'][d['clips']['idle'][0]]; IX = d['IX']; dom = r['J'][np.arange(len(r['J'])), r['W'].argmax(1)]
    if k == 'student':   # 입에 문 파이프를 뗀다: 머리에서 떨어져 부리 앞으로 나온 조각
        par = list(range(len(X0)))
        def find(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        _, w = np.unique(X0.round(3), axis=0, return_inverse=True); rep = {}
        for i, g in enumerate(w.ravel()): par[find(i)] = find(rep.setdefault(g, i))
        for a, b, c in IX: par[find(a)] = find(b); par[find(b)] = find(c)
        g = np.array([find(i) for i in range(len(X0))]); bad = [q for q in np.unique(g) if X0[g == q][:, 2].max() > .3 and (g == q).sum() < 200]; print('  뗀 조각', [(int((g == q).sum()), X0[g == q].mean(0).round(2).tolist()) for q in bad]); IX = IX[~np.isin(g[IX[:, 0]], bad)]; dom = np.where(np.isin(g, bad), -1, dom)
    tip = int(np.linalg.norm(X0 - (d['mouths'][d['clips']['idle'][0]] + [0, .01, 0]), axis=1).argmin()); hv = np.where(dom == I['Head'])[0]; tip = tip if k != 'student' else int(hv[X0[hv][:, 2].argmax()]); hand = int(np.where(dom == I['LeftHand'])[0][0]); frames, clips, mouths, heads, pin = [], {}, [], [], []
    def push(X, T=None, R=None): X = X - [0, X[:, 1].min(), 0]; frames.append(X); mouths.append(X[tip] + [0, -.01, 0]); lo, hi = X[hv].min(0), X[hv].max(0); heads.append(np.r_[np.median(X[hv][:, 0]), (lo[1] + hi[1]) / 2, np.median(X[hv][:, 2])])
    for c, n in KEEP.items():
        s, m, fps, once = d['clips'][c]; st = [round(i * (m - 1) / (n - 1)) if once else round(i * m / n) for i in range(n)] if m > n else list(range(m)); clips[c] = [len(frames), len(st), fps * len(st) / m, once]
        for i in st: push(d['P'][s + i]); pin.append((r['fr'][c][0][i], r['fr'][c][1][i], d['P'][s + i][:, 1].min()) if r['fr'] else None)
    for c, (f, n, fps) in NEW.items():
        clips[c] = [len(frames), n, fps or clips['walk'][2], False]
        for i in range(n): p = f(i / n); X, T = skin(r, p); pin.append((p.R, T, X[:, 1].min())); push(X)
    # 전화할 때만 나타나는 휴대폰: 다른 동작에서는 손 안의 한 점으로 모인다
    extra = []; uv = [d['UV'] * [1, N / (N + BAR)]]; nv = len(X0); ph = [[] for _ in frames]; on = {clips[c][0] + i for c in ('phone', 'call') for i in range(clips[c][1])}
    for f in range(len(frames)):
        if f in on:
            R, T, dy = pin[f]; h = T[I['LeftHand']] - [0, dy, 0]; up = R[I['LeftHand']] @ np.array([0, 1, 0.]); nx = heads[f] - h; nx -= up * (nx @ up); nx /= np.linalg.norm(nx); V, U, Fx = cube(h + up * .085 + nx * .035, np.cross(up, nx) * .037, up * .078, nx * .006, lambda q: 1)
        else: V = np.repeat(frames[f][hand][None], 24, 0)
        ph[f] = V
    hm = plume(IX, dom, X0, d['UV'], im); fc = [IX[~hm], Fx + nv, IX[hm]]; cutAt = (len(fc[0]) + len(Fx)) * 3; nv += 24; uv.append(np.c_[U[:, 0] * 32 / N, (N + U[:, 1] * BAR) / (N + BAR)]); extra.append(ph); packAt = None   # 면의 차례: 몸, 비둘기 머리(cut부터), 가방(pack부터). 같은 옷을 입은 사람은 몸까지만 그리고 hd_<이름>.js의 사람 머리를 얹는다
    if k == 'student':   # 백팩: 등뼈에 붙어 다닌다
        packAt = sum(len(q) for q in fc) * 3; R, T, dy = (r['fr']['idle'][0][0], r['fr']['idle'][1][0], X0[:, 1].min()); b = I['Spine']; back = X0[(dom == b) | (dom == I['Spine01'])]; zb = np.percentile(back[:, 2], 4); cx = np.median(back[:, 0]); parts = [cube((cx, 1.14, zb - .055), (.132, 0, 0), (0, .175, .03), (0, -.014, .075), 2), cube((cx, 1.06, zb - .15), (.105, 0, 0), (0, .085, .014), (0, 0, .024), 3), cube((cx, 1.325, zb - .03), (.09, 0, 0), (0, .022, 0), (0, 0, .05), 2)]
        for s in (-1, 1): parts.append(cube((cx + s * .115, 1.235, .0 + (back[:, 2].max() + .02) * .5), (.022, 0, 0), (s * .005, .13, -.03), (0, .01, back[:, 2].max() * .5 + .02), 4))
        for V, U, Fx in parts:
            loc = (V - T[b]) @ R[b]; extra.append([(loc @ q[0][b].T + q[1][b] - [0, q[2], 0]) for q in pin]); fc.append(Fx + nv); nv += 24; uv.append(np.c_[U[:, 0] * 32 / N, (N + U[:, 1] * BAR) / (N + BAR)])
    F = np.stack([np.concatenate([x] + [e[f] for e in extra]) for f, x in enumerate(frames)]); sc = np.abs(F).max() / 32000; e = lambda a: base64.b64encode(a.tobytes()).decode(); sk = skins(k, im, d, r, X0); names = list(sk)
    D = dict(nv=F.shape[1], count=len(F), scale=float(sc), pos=e(np.round(F / sc).astype('<i2')), uv=e(np.round(np.concatenate(uv).clip(0, 1) * 65535).astype('<u2')), idx=e(np.concatenate(fc).reshape(-1).astype('<u2')), clips=clips, mouths=[[round(float(x), 4) for x in m] for m in mouths], tex=sk[names[0]])
    o, er = slim.slim(D); o['heads'] = [[round(float(x), 3) for x in h] for h in heads]; o['hr'] = round(float(np.percentile(np.linalg.norm(frames[clips['idle'][0]][hv] - heads[clips['idle'][0]], axis=1), 75)), 3); o['skins'] = {n: sk[n] for n in names[1:]}; o['skin0'] = names[0]
    o['cut'] = cutAt; o['hands'] = [[round(float(x), 3) for x in F[f][np.where(dom == I['LeftHand'])[0]].mean(0)] for f in range(len(F))]
    if packAt: o['pack'] = packAt
    t = '(window.GUGU_MODELS = window.GUGU_MODELS || {})["sn_%s"] = %s;\n' % (k, json.dumps(o, separators=(',', ':'))); open(AS + 'sn_' + k + '.js', 'w').write(t); print(k, '점', F.shape[1], '프레임', len(F), '머리 반지름', o['hr'], '옷', names, '오차 최대 %.1fmm' % (er.max() * 1000), len(t) // 1024, 'KB', flush=True); face(k, frames, clips, dom, IX, hm)
# 비둘기와 똑같은 옷을 입은 사람의 머리: 흡연부스 사람(man*.js)의 머리와 목만 떼어 비둘기의 목 자리에 얹는다. 동작과 프레임은 sn_<이름>과 같다. 결과는 assets/m/hd_<이름>.js
FACE = {'suit': ('man5', .01, -.03), 'shirt': ('man9', .04, -.01), 'boss': ('man13', .08, -.06), 'driver': ('man8', 0, 0), 'uncle': ('man2', -.01, -.05), 'student': ('man3', .09, -.06)}   # 누구 머리, 위로, 앞으로
PLUG = {'suit': .062}
def rigid(A, B):   # A를 B로 옮기는 회전과 이동
    a, b = A.mean(0), B.mean(0); u, _, v = np.linalg.svd((A - a).T @ (B - b)); R = (u @ np.diag([1, 1, np.linalg.det(u @ v)]) @ v).T; return R, b - R @ a
def face(k, frames, clips, dom, IX, hm):
    m, up, fw = FACE[k]; d, r = d_r(m); dm = r['J'][np.arange(len(r['J'])), r['W'].argmax(1)]; X = d['P'][0]; t = above(d['IX'], dm, X, .11); use = np.unique(d['IX'][t]); new = np.full(len(X), -1); new[use] = np.arange(len(use)); ix = new[d['IX'][t]]
    def base(P): q = P[P[:, 1] < P[:, 1].min() + .06]; return np.r_[np.median(q[:, 0]), P[:, 1].min(), np.median(q[:, 2])]   # 목 밑동
    A = frames[clips['idle'][0]]; H = np.where(dom == I['Head'])[0]; S = np.where(np.isin(dom, [I['Spine'], I['Spine01']]))[0]; V = X[use]; V = V - base(X[np.isin(dm, HD)]) + base(A[:len(dom)][np.isin(dom, HD)]) + [0, up, fw]; lo = V[:, 1].min(); w = np.clip((V[:, 1] - lo) / .1, 0, 1)[:, None]; w = w * w * (3 - 2 * w); tip = int(np.linalg.norm(X[use] - (d['mouths'][0] + [0, .01, 0]), axis=1).argmin()); G, mo, he = [], [], []; hd = np.where(np.isin(dm[use], [I['Head']]))[0]
    # 목 밑동에서 옷깃 속으로 내려가는 살: 깃털이 빠진 자리를 막는다
    im = Image.open(io.BytesIO(base64.b64decode(d['tex'].split(',')[1]))).convert('RGB'); N = im.width; UV = d['UV'][use]; px = np.array(im).astype(int)[(UV[:, 1] * N).astype(int).clip(0, N - 1), (UV[:, 0] * N).astype(int).clip(0, N - 1)]; ok = (px[:, 0] > px[:, 1] + 18) & (px[:, 1] > px[:, 2]) & (px[:, 0] > 120); c = int(np.where(ok)[0][V[ok][:, 1].argmin()]); b0, b1 = base(V), base(A[:len(dom)][np.isin(dom, HD)]); n0 = len(V); g = np.arange(10) * 2 * np.pi / 10; cs = np.c_[np.sin(g), np.zeros(10), np.cos(g)]
    q = A[:len(dom)][np.isin(dom, [I['LeftShoulder'], I['RightShoulder']])]; zc = (q[:, 2].min() + q[:, 2].max()) / 2; r1 = PLUG.get(k, .075); V = np.r_[V, b0 + [0, .05, -.005] + cs * .048, [b0[0], b1[1] + .0, (b0[2] + zc) / 2 - .01] + cs * r1, [b0[0], b1[1] - .07, zc - .01] + cs * r1 * .9]; w = np.r_[w, np.full((10, 1), .5), np.zeros((20, 1))]; UV = np.r_[UV, np.repeat(UV[c][None], 30, 0)]; ix = np.r_[ix, [[n0 + q * 10 + i, n0 + q * 10 + 10 + i, n0 + q * 10 + (i + 1) % 10] for q in (0, 1) for i in range(10)], [[n0 + q * 10 + (i + 1) % 10, n0 + q * 10 + 10 + i, n0 + q * 10 + 10 + (i + 1) % 10] for q in (0, 1) for i in range(10)]]
    for f in frames: (Rh, th), (Rs, ts) = rigid(A[H], f[H]), rigid(A[S], f[S]); q = w * (V @ Rh.T + th) + (1 - w) * (V @ Rs.T + ts); G.append(q); mo.append(q[tip]); a, b = q[hd].min(0), q[hd].max(0); he.append((a + b) / 2)
    M = Image.new('L', (N, N)); D = ImageDraw.Draw(M); [D.polygon([tuple(p) for p in d['UV'][q] * N], fill=255, outline=255) for q in d['IX'][t]]; from PIL import ImageFilter; M = np.array(M.filter(ImageFilter.MaxFilter(7))) > 0; a = np.array(im); a[~M] = np.median(a[M], axis=0); fb = io.BytesIO(); Image.fromarray(a).save(fb, 'WEBP', quality=88, method=6)   # 머리에 안 쓰는 그림은 한 색으로 지운다
    F = np.array(G); sc = np.abs(F).max() / 32000; e = lambda a: base64.b64encode(a.tobytes()).decode(); D = dict(nv=F.shape[1], count=len(F), scale=float(sc), pos=e(np.round(F / sc).astype('<i2')), uv=e(np.round(UV.clip(0, 1) * 65535).astype('<u2')), idx=e(ix.reshape(-1).astype('<u2')), clips=clips, mouths=[[round(float(x), 4) for x in q] for q in mo], tex='data:image/webp;base64,' + base64.b64encode(fb.getvalue()).decode())
    o, er = slim.slim(D); o['heads'] = [[round(float(x), 3) for x in q] for q in he]; o['hr'] = round(float(np.percentile(np.linalg.norm(G[clips['idle'][0]][hd] - he[clips['idle'][0]], axis=1), 75)), 3); t = '(window.GUGU_MODELS = window.GUGU_MODELS || {})["hd_%s"] = %s;\n' % (k, json.dumps(o, separators=(',', ':'))); open(AS + 'hd_' + k + '.js', 'w').write(t); print('  사람 머리', m, '점', F.shape[1], '머리 반지름', o['hr'], '그림', len(o['tex']) // 1024, '오차 최대 %.1fmm' % (er.max() * 1000), len(t) // 1024, 'KB', flush=True)
def d_r(m): d = load(m); return d, min((recover(d, m, CM, q) for q in (.4, 1.5)), key=lambda r: r['err'])
# 지나가는 사람: 흡연부스 사람(man*.js)은 서 있는 모습뿐이라 뼈대를 되살려 걷게 한다. 결과는 assets/m/wk_<번호>.js
WALK = [1, 3, 4, 7, 10, 12]
def folk(k):
    d, r = d_r('man%d' % k); frames, clips, mouths = [], {}, []; X0 = d['P'][0]; tip = int(np.linalg.norm(X0 - (d['mouths'][0] + [0, .01, 0]), axis=1).argmin())
    for c, (f, n, fps) in FOLK.items():
        once = c == 'hit'; clips[c] = [len(frames), n, fps or 12, once]
        for i in range(n): X, _ = skin(r, f(i / (n - 1 if once else n))); X = X - [X[:, 0].mean(), X[:, 1].min(), X[:, 2].mean()]; frames.append(X); mouths.append(X[tip])
    F = np.array(frames); sc = np.abs(F).max() / 32000; e = lambda a: base64.b64encode(a.tobytes()).decode(); D = dict(nv=F.shape[1], count=len(F), scale=float(sc), pos=e(np.round(F / sc).astype('<i2')), uv=e(np.round(d['UV'].clip(0, 1) * 65535).astype('<u2')), idx=e(d['IX'].reshape(-1).astype('<u2')), clips=clips, mouths=[[round(float(x), 4) for x in m] for m in mouths], tex=d['tex'])
    o, er = slim.slim(D); t = '(window.GUGU_MODELS = window.GUGU_MODELS || {})["wk_%d"] = %s;\n' % (k, json.dumps(o, separators=(',', ':'))); open(AS + 'wk_%d.js' % k, 'w').write(t); print('사람', k, '점', F.shape[1], '프레임', len(F), '오차 최대 %.1fmm' % (er.max() * 1000), len(t) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    K = sys.argv[1:] or [*SRC, *map(str, WALK)]
    for k in K: folk(int(k)) if k.isdigit() else bake(k)
