# 구운 모델(assets/m/*.js)과 옛 벽 그림(assets/tex.js)을 눈에 안 띄게 작게 줄인다. 움직임은 오차 2mm 안쪽, 그림은 WebP.
# 모델을 새로 구운 뒤에 한 번 돌린다: python3 tools/slim.py [이름 ...]   이미 줄인 것은 건너뛴다. 푸는 쪽은 js/models.js의 slim()
# 움직임은 프레임마다 거의 같은 모양이 조금씩 섞인 것이라, 대표 움직임 몇십 개(V)와 점마다의 섞는 양(C)으로 나눠 적는다(SVD)
import base64, glob, io, json, os, re, sys, zlib
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)) + '/../assets/'
MAX, Q = 0.002, 88   # 허용 오차(m), 그림 품질
def zz(a): a = np.asarray(a).ravel().astype(np.int64); z = np.where(a >= 0, 2 * a, -2 * a - 1); assert z.max() < 65536, '값이 너무 크다'; return z.astype('<u2')
def deflate(b): c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); return c.compress(b) + c.flush()
def b64(s, t): return np.frombuffer(base64.b64decode(s), t)
def webp(url, q=Q):
    if 'image/webp' in url[:20]: return url
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))); f = io.BytesIO(); im.convert('RGBA' if 'transparency' in im.info or im.mode == 'RGBA' else 'RGB').save(f, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
def first(a):   # 처음 나오는 차례로 번호를 다시 매긴다 -> (새 번호, 차례대로 늘어놓은 옛 번호)
    u, f, inv = np.unique(a, return_index=True, return_inverse=True); o = np.argsort(f); r = np.empty_like(o); r[o] = np.arange(len(o)); return r[inv.ravel()], u[o]
def high(a):   # 여태 나온 가장 큰 번호에서 얼마나 거슬러 올라가나
    top = np.maximum.accumulate(np.r_[-1, a])[:-1] + 1; return top - a
def slim(d):
    nf, nv = d['count'], d['nv']; idx = b64(d['idx'], '<u2').astype(int); uv = b64(d['uv'], '<u2').reshape(nv, 2); raw = b64(d['pos'], '<i2').reshape(nf, nv, 3)
    idx, order = first(idx); uv = uv[order]; raw = raw[:, order]; nv = len(order)   # 쓰이지 않는 점은 빠진다
    T = raw.transpose(1, 0, 2).reshape(nv, -1); _, same = np.unique(T, axis=0, return_inverse=True); rank, _ = first(same.ravel()); nu = rank.max() + 1; X = np.empty((nu, nf * 3)); X[rank] = T * d['scale']
    if nf == 1: k, mu, sb = 3, np.zeros(3), np.ones(3); tc = float(np.ptp(X, axis=0).max() / 16000); C = np.round(X / tc); V = np.eye(3)
    else:
        mu = np.round(X.mean(0) / 1e-4) * 1e-4; u, s, vt = np.linalg.svd(X - mu, full_matrices=False)
        for tc in (0.003, 0.0025, 0.002, 0.0015, 0.001, 0.0007):   # 오차가 허용 안에 드는 가장 거친 눈금과 가장 적은 개수
            best = None; r = np.arange(len(s)); c = np.round(u * s / tc); sb = 0.00025 / np.maximum(np.abs(u * s).max(0), 1e-9); v = np.round(vt / sb[:, None]); v = np.clip(v, -16000, 16000)
            R = np.repeat(mu[None], nu, 0)
            for k in r:
                R += np.outer(c[:, k] * tc, v[k] * sb[k])
                if k % 4 == 3 or k == r[-1]:
                    if np.linalg.norm((R - X).reshape(nu, nf, 3), axis=2).max() < MAX: best = k + 1; break
            if best: break
        assert best, '오차를 못 맞췄다'
        k, C, V, sb = best, c[:, :best], v[:best], sb[:best]
    sb = [float('%.7g' % q) for q in sb]; tc = float('%.7g' % tc); E = np.linalg.norm((((C * tc) @ (V * np.array(sb)[:, None]) + mu) - X).reshape(nu, nf, 3), axis=2); assert E.max() < MAX * 1.01
    n = Image.open(io.BytesIO(base64.b64decode(d['tex'].split(',')[1]))).width; ub = 4096 if n <= 256 else 16384
    parts = [high(idx), high(rank), np.diff(C, axis=0, prepend=0).T, np.diff(V.reshape(k, nf, 3), axis=1, prepend=0).transpose(0, 2, 1), np.diff(np.round(mu / 1e-4).reshape(nf, 3), axis=0, prepend=0).T, np.diff(np.round(uv / 65535 * ub), axis=0, prepend=0).T]
    a = np.concatenate([zz(p) for p in parts]); z = deflate(a.view(np.uint8).reshape(-1, 2).T.tobytes())
    o = dict(v=2, nv=int(nv), count=nf, nu=int(nu), k=int(k), ni=len(idx), tc=tc, sb=sb, ub=ub, clips=d['clips'], mouths=d.get('mouths'), **({'mouth': d['mouth']} if 'mouth' in d else {}), tex=webp(d['tex']), z=base64.b64encode(z).decode()); return o, E
def read(p):
    s = open(p).read(); out = []
    for m in re.finditer(r'\["(\w+)"\] = ', s): out.append((m.group(1), json.JSONDecoder().raw_decode(s[m.end():])[0]))
    return out
if __name__ == '__main__':
    a = b = 0
    for p in sorted(glob.glob(HERE + 'm/*.js')):
        if sys.argv[1:] and os.path.basename(p)[:-3] not in sys.argv[1:]: continue
        t = ''; old = os.path.getsize(p); L = read(p)
        if all(d.get('v') == 2 for _, d in L): continue
        for n, d in L:
            o, e = (d, np.zeros(1)) if d.get('v') == 2 else slim(d); t += '(window.GUGU_MODELS = window.GUGU_MODELS || {})["%s"] = %s;\n' % (n, json.dumps(o, separators=(',', ':'))); print(n, '점', d['nv'], '->', o['nu'], '대표', o['k'], '눈금', o['tc'], '오차 최대 %.2fmm 보통 %.2fmm' % (e.max() * 1000, np.sqrt((e ** 2).mean()) * 1000), '그림', len(o['tex']) // 1024, 'KB 움직임', len(o['z']) // 1024, 'KB')
        open(p, 'w').write(t); a += old; b += len(t)
    if not sys.argv[1:]:
        p = HERE + 'tex.js'; s = open(p).read(); t = re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+', lambda m: webp(m.group(0), 92), s); a += len(s); b += len(t); open(p, 'w').write(t); print('벽 그림', len(s) // 1024, '->', len(t) // 1024, 'KB')
    print('모두', a // 1024, '->', b // 1024, 'KB')
