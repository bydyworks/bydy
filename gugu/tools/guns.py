# 새 물총 4종의 모델을 코드로 빚어 굽는다(유료 생성 없음): assets/m/cooker.js, tub.js, spring.js, bubble.js
# 쓰는 법: python3 -m venv v && v/bin/pip install bpy pillow numpy && v/bin/python tools/guns.py [이름...]
# 좌표는 게임 총과 같다: 앞이 -z, 위가 +y, 길이 약 0.72. 한 파일에 총과 따로 움직이는 부품(추, 오리, 스프링클러, 날개)을 함께 담는다
import bpy, bmesh, sys, os, json, math, tempfile
import numpy as np
from mathutils import Matrix, Vector, Euler
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from glb import pack
PI = math.pi; C = bpy.context; OUT = H + '/../assets/m/'
Y2Z = Matrix.Rotation(-PI / 2, 4, 'X')   # y축 도형을 z축으로 눕힐 때

# ---------- 재질: 칠한 금속과 플라스틱. 모서리는 닳고 틈은 어둡다 ----------
MATS = {
    'alu': ((.66, .68, .70), (.93, .94, .95), .5), 'steel': ((.34, .36, .39), (.72, .74, .76), .6), 'iron': ((.13, .14, .16), (.42, .44, .47), .7),
    'brass': ((.56, .38, .13), (.95, .78, .42), .6), 'copper': ((.55, .25, .13), (.93, .58, .40), .6), 'bake': ((.055, .05, .055), (.30, .27, .26), .35),
    'red': ((.62, .05, .045), (.90, .52, .46), .5), 'yellow': ((.95, .66, .05), (1, .90, .55), .25), 'orange': ((.93, .33, .05), (1, .68, .42), .3),
    'white': ((.82, .82, .78), (.45, .46, .46), .35), 'tile': ((.14, .42, .62), (.62, .80, .88), .3), 'wood': ((.36, .19, .09), (.66, .43, .25), .7),
    'green': ((.05, .33, .14), (.42, .66, .46), .5), 'hose': ((.10, .46, .16), (.38, .70, .38), .25), 'pink': ((.90, .22, .46), (1, .66, .78), .25),
    'mint': ((.30, .78, .68), (.78, .97, .92), .25), 'cream': ((.93, .86, .70), (1, .97, .88), .25), 'rubber': ((.06, .065, .075), (.22, .23, .25), .3),
    'black': ((.012, .012, .016), (.05, .05, .06), 0), 'eye': ((.95, .95, .95), (1, 1, 1), 0), 'face': ((.90, .88, .80), (.95, .94, .9), .2), 'soap': ((.96, .42, .66), (1, .80, .90), .1),
}
def mat(name, img):
    base, wear, dirt = MATS[name]; m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); N = lambda t, **k: (lambda o: [setattr(o, a, b) for a, b in k.items()] and o or o)(n.new(t))
    def math_(op, a, b=None, clamp=False):
        o = N('ShaderNodeMath', operation=op, use_clamp=clamp); l.new(a, o.inputs[0]) if hasattr(a, 'links') else setattr(o.inputs[0], 'default_value', a)
        if b is not None: l.new(b, o.inputs[1]) if hasattr(b, 'links') else setattr(o.inputs[1], 'default_value', b)
        return o.outputs[0]
    def mix(f, a, b, t='MIX'):
        o = N('ShaderNodeMix', data_type='RGBA', blend_type=t); i = [s for s in o.inputs if s.enabled]; l.new(f, i[0]) if hasattr(f, 'links') else setattr(i[0], 'default_value', f)
        for s, v in ((i[1], a), (i[2], b)): l.new(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', (*v, 1) if len(v) == 3 else v)
        return [s for s in o.outputs if s.enabled][0]
    co = N('ShaderNodeTexCoord').outputs['Object']
    def noise(sc, det=4, st=None):
        q = N('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = det
        if st: mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; l.new(co, mp.inputs[0]); l.new(mp.outputs[0], q.inputs['Vector'])
        else: l.new(co, q.inputs['Vector'])
        return q.outputs[0]
    # 모서리: 둥글린 법선과 본래 법선의 차이
    bv = N('ShaderNodeBevel', samples=6); bv.inputs['Radius'].default_value = .006; ge = N('ShaderNodeNewGeometry'); dt = N('ShaderNodeVectorMath', operation='DOT_PRODUCT'); l.new(bv.outputs[0], dt.inputs[0]); l.new(ge.outputs['Normal'], dt.inputs[1])
    edge = math_('MULTIPLY', math_('SUBTRACT', 1, dt.outputs['Value']), 10, True); brk = math_('MULTIPLY', math_('SUBTRACT', noise(42, 6), .34), 5, True); edge = math_('MULTIPLY', edge, math_('ADD', brk, .25, True), True)
    ao = N('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .06; occ = math_('POWER', ao.outputs['AO'], 1.9)
    col = mix(math_('MULTIPLY', math_('SUBTRACT', noise(9, 5), .42), 2.2, True), tuple(c * (1 - .34 * dirt) for c in base), tuple(min(1, c * (1 + .16)) for c in base))
    if name == 'wood': col = mix(math_('MULTIPLY', math_('SUBTRACT', noise(30, 3, (6, 6, .5)), .42), 3, True), col, tuple(c * .5 for c in base))
    if dirt: col = mix(math_('MULTIPLY', math_('SUBTRACT', noise(17, 7), .55), 4.2 * dirt, True), col, tuple(c * .34 + .02 for c in base)); col = mix(math_('MULTIPLY', math_('SUBTRACT', noise(60, 3, (1, 1, .12)), .58), 3.5 * dirt, True), col, tuple(c * .55 + .03 for c in base))   # 얼룩
    col = mix(edge, col, wear) if dirt or name in ('eye',) else col
    sp = N('ShaderNodeSeparateXYZ'); l.new(ge.outputs['Normal'], sp.inputs[0]); top = math_('ADD', math_('MULTIPLY', sp.outputs['Y'], .13), .90)   # 손으로 칠한 듯한 위쪽 빛
    sh = math_('MULTIPLY', math_('ADD', math_('MULTIPLY', occ, .80), .20), top); cr = N('ShaderNodeCombineColor'); [l.new(sh, s) for s in cr.inputs]; col = mix(1.0, col, cr.outputs[0], 'MULTIPLY')
    em = N('ShaderNodeEmission'); l.new(col, em.inputs[0]); o = N('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs[0]); t = N('ShaderNodeTexImage', image=img); n.active = t; t.select = True
    return m

# ---------- 도형 ----------
class Kit:
    def __init__(s): s.o = []
    def add(s, me, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=0, seg=1, smooth=True, sc=None):
        o = bpy.data.objects.new(m, me); C.scene.collection.objects.link(o); o['m'] = m; o.matrix_world = Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4() @ (Matrix.Diagonal((*sc, 1)) if sc else Matrix())
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
        for p in me.polygons: p.use_smooth = smooth
        s.o.append(o); return o
    def bm(s, fn):
        b = bmesh.new(); fn(b); me = bpy.data.meshes.new('g'); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return me
    def box(s, x, y, z, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=.005, seg=1): return s.add(s.bm(lambda b: bmesh.ops.create_cube(b, size=1, matrix=Matrix.Diagonal((x, y, z, 1)))), m, at, rot, bevel, seg)
    # 옆모습 [(반지름, 높이)]을 돌려 만든다. ax: 도는 축
    def lathe(s, pf, m, at=(0, 0, 0), rot=(0, 0, 0), n=18, ax='z', bevel=0, sc=None):
        def f(b):
            R = []
            for r, h in pf: R.append([b.verts.new((0, 0, h))] if r < 1e-5 else [b.verts.new((math.cos(2 * PI * i / n) * r, math.sin(2 * PI * i / n) * r, h)) for i in range(n)])
            for A, B in zip(R, R[1:]):
                for i in range(n):
                    k = (i + 1) % n; q = [A[i % len(A)], A[k % len(A)], B[k % len(B)], B[i % len(B)]]; q = [v for j, v in enumerate(q) if v not in q[:j]]
                    if len(q) > 2: b.faces.new(q)
            for E in (R[0], R[-1]):
                if len(E) > 1 and not (abs(pf[0][0] - pf[-1][0]) < 1e-6 and abs(pf[0][1] - pf[-1][1]) < 1e-6): b.faces.new(E)
            if ax == 'y': b.transform(Y2Z)
            if ax == 'x': b.transform(Matrix.Rotation(PI / 2, 4, 'Y'))
        return s.add(s.bm(f), m, at, rot, bevel, sc=sc)
    def cyl(s, r0, r1, z0, z1, m, at=(0, 0, 0), rot=(0, 0, 0), n=16, ax='z', bevel=.003): return s.lathe([(r0, z0), (r1, z1)], m, at, rot, n, ax, bevel)
    def ring(s, R, r, m, at=(0, 0, 0), rot=(0, 0, 0), n=20, k=8, ax='z', sc=None): return s.lathe([(R + math.cos(2 * PI * i / k) * r, math.sin(2 * PI * i / k) * r) for i in range(k + 1)], m, at, rot, n, ax, sc=sc)
    def ball(s, r, m, at=(0, 0, 0), sc=(1, 1, 1), rot=(0, 0, 0), n=14): k = max(6, n * 2 // 3); return s.lathe([(r * math.sin(PI * i / k), -r * math.cos(PI * i / k)) for i in range(k + 1)], m, at, rot, n, 'y', sc=sc)
    # 길을 따라가는 관
    def tube(s, P, r, m, n=8, res=5):
        P = [Vector(p) for p in P]; Q = []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
            for k in range(res): t = k / res; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        Q.append(P[-1])
        def f(b):
            up = Vector((0, 1, 0)); R = []
            for i, q in enumerate(Q):
                d = (Q[min(len(Q) - 1, i + 1)] - Q[max(0, i - 1)]).normalized(); x = d.cross(up); x = x.normalized() if x.length > .05 else Vector((1, 0, 0)); u = x.cross(d).normalized(); up = u; R.append([b.verts.new(q + (x * math.cos(2 * PI * k / n) + u * math.sin(2 * PI * k / n)) * r) for k in range(n)])
            for A, B in zip(R, R[1:]):
                for k in range(n): b.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
            b.faces.new(R[0]); b.faces.new(R[-1])
        return s.add(s.bm(f), m)
    # 옆모습 판: z-y 평면의 윤곽을 두께 w로
    def plate(s, pts, w, m, at=(0, 0, 0), bevel=.005, seg=1):
        def f(b):
            A = [b.verts.new((-w / 2, y, z)) for z, y in pts]; B = [b.verts.new((w / 2, y, z)) for z, y in pts]; b.faces.new(A); b.faces.new(B[::-1])
            for i in range(len(A)): k = (i + 1) % len(A); b.faces.new((A[i], A[k], B[k], B[i]))
        return s.add(s.bm(f), m, at, (0, 0, 0), bevel, seg)
    def bolts(s, pts, r, m, ax='y', h=.006):
        for p in pts: s.cyl(r, r * .8, 0, h, m, p, n=6, ax=ax, bevel=0)
    def grip(s, z, y, m, h=.105, tilt=.3, w=.034): s.plate([(-.022, 0), (.026, 0), (.026 + h * tilt, -h * .9), (.018 + h * tilt, -h), (-.018 + h * tilt, -h), (-.022 + h * tilt * .8, -h * .78)], w, m, (0, y, z), .008, 2)
    def trigger(s, z, y): s.ring(.026, .004, 'iron', (0, y - .018, z), (0, PI / 2, 0), 14, 6); s.plate([(-.004, 0), (.006, 0), (.002, -.02), (-.006, -.026)], .007, 'steel', (0, y, z), .0015)

# ---------- 압력솥 물대포: 어깨에 메는 바주카. 눕힌 솥에서 굵은 구리 포신이 뻗고, 뒤는 어깨 받침과 배기 나팔. 딸랑이는 추는 솥 위, 압력계는 나를 본다 ----------
GAUGE = ((-.098, .112, .070), (-.30, -.30, 0))   # 압력계 자리와 기울기. 바늘은 게임에서 돈다(js/arms.js의 NEEDLE과 같은 값)
def cooker():
    k = Kit(); k.lathe([(0, -.130), (.104, -.130), (.126, -.116), (.132, -.096), (.132, .018), (.141, .024), (.141, .038), (.131, .043), (.122, .060), (.092, .080), (.060, .090), (0, .090)], 'alu', n=32)
    k.ring(.137, .0085, 'bake', (0, 0, .029), n=32, k=6)                                                             # 고무 패킹
    for i in range(6): a = i * PI / 3 + .52; x, y = math.sin(a) * .142, math.cos(a) * .142; k.box(.034, .016, .050, 'steel', (x, y, .028), (0, 0, -a), .004); k.cyl(.0075, .0075, .050, .066, 'brass', (x * .965, y * .965, 0), n=6, bevel=0)   # 뚜껑 죔쇠
    k.cyl(.026, .020, 0, .030, 'steel', (0, .124, -.030), ax='y'); k.cyl(.0085, .0085, .028, .052, 'brass', (0, .124, -.030), ax='y', bevel=0)    # 증기 구멍(추는 따로 돈다)
    k.cyl(.013, .011, 0, .030, 'red', (.052, .112, -.075), (0, 0, -.42), n=10, ax='y'); k.cyl(.006, .006, .028, .042, 'steel', (.052, .112, -.075), (0, 0, -.42), n=8, ax='y', bevel=0)   # 안전 밸브
    # 포신: 구리관을 놋쇠 띠로 조였다
    k.cyl(.092, .118, -.175, -.122, 'steel', n=24); k.lathe([(.084, -.520), (.084, -.165)], 'copper', n=26)
    for z in (-.205, -.300, -.395): k.ring(.0855, .0095, 'brass', (0, 0, z), n=26, k=6)
    for z in (-.300, -.395): k.box(.030, .024, .022, 'brass', (.030, .088, z), (0, 0, -.33), .004); k.cyl(.0055, .0055, -.020, .020, 'steel', (.030, .092, z), (0, 0, -.33), 6, 'x', 0)
    k.lathe([(.084, -.480), (.091, -.500), (.096, -.545), (.110, -.590), (.128, -.620), (.134, -.634), (.134, -.646), (.124, -.650), (.110, -.634), (.092, -.598), (.079, -.545), (.075, -.470), (0, -.470)], 'brass', n=30); k.cyl(.0785, .0785, -.530, -.524, 'black', n=24, bevel=0)
    k.ring(.1315, .0065, 'copper', (0, 0, -.640), n=30, k=6)
    for i in range(10): a = i * PI / 5; k.ball(.0068, 'copper', (math.sin(a) * .0925, math.cos(a) * .0925, -.502), n=6)
    k.tube([(.108, -.060, -.085), (.140, -.060, -.16), (.128, -.036, -.25), (.084, -.016, -.290)], .0125, 'copper'); k.cyl(.019, .019, -.302, -.272, 'brass', (.088, -.016, 0), n=10)
    # 왼쪽 물통 받침(물통은 게임에서 단다)
    for z in (-.262, -.372): k.ring(.0405, .0045, 'iron', (-.122, .004, z), n=18, k=5); k.box(.030, .012, .010, 'iron', (-.092, .004, z), bevel=.002)
    k.tube([(-.122, .004, -.420), (-.124, .004, -.446), (-.108, .002, -.462), (-.082, 0, -.462)], .0105, 'copper', 8, 4)
    # 가늠쇠
    k.box(.008, .060, .012, 'iron', (-.050, .098, -.420), (0, 0, .50), .002); k.ring(.016, .0040, 'iron', (-.067, .129, -.420), n=16, k=5); k.ball(.0045, 'red', (-.067, .129, -.420), n=8)
    # 뒤: 어깨 위로 넘어가는 배기관, 주방 장갑 같은 빨간 어깨 받침
    k.cyl(.072, .058, .084, .116, 'steel', n=20); k.lathe([(.054, .100), (.054, .440)], 'iron', n=20)
    for z in (.150, .400): k.ring(.055, .008, 'brass', (0, 0, z), n=20, k=6)
    k.lathe([(.054, .425), (.064, .450), (.084, .490), (.090, .506), (.084, .510), (.066, .482), (.044, .450), (0, .450)], 'brass', n=24); k.cyl(.044, .044, .452, .456, 'black', n=16, bevel=0)
    k.box(.150, .060, .200, 'red', (0, -.082, .280), bevel=.026, seg=3); k.box(.156, .014, .204, 'cream', (0, -.070, .280), bevel=.006)
    for z in (.235, .335): k.ring(.060, .007, 'rubber', (0, -.006, z), n=18, k=5, sc=(1.05, 1.15, 1.6))
    # 압력계
    g, r = GAUGE; c = Euler(r).to_matrix(); k.cyl(.050, .050, -.014, .012, 'brass', g, r, 26); k.cyl(.043, .043, .012, .0135, 'face', g, r, 26, bevel=0); k.tube([(g[0] + .012, g[1] - .030, g[2] - .020), (g[0] + .020, g[1] - .040, .040), (-.066, .066, .010)], .0105, 'brass', 7, 3)
    for i in range(11):
        a = -2.2 + i * .44; p = c @ Vector((math.sin(a) * .034, math.cos(a) * .034, .0142)) + Vector(g); k.add(k.bm(lambda b: bmesh.ops.create_cube(b, size=1, matrix=Matrix.Diagonal((.0042 if i % 2 else .0062, .0085 if i % 2 else .013, .0012, 1)))), 'red' if i > 7 else 'black', p, (c @ Euler((0, 0, -a)).to_matrix()).to_euler())
    # 손잡이: 뒤는 나무 권총 손잡이, 앞은 솥의 검은 손잡이. 오른쪽에는 솥 귀
    k.box(.050, .030, .150, 'steel', (0, -.132, .000), bevel=.007); k.grip(.018, -.140, 'wood', .110, .32, .040); k.trigger(-.028, -.144)
    k.box(.046, .030, .060, 'steel', (0, -.092, -.250), bevel=.006); k.grip(-.250, -.098, 'bake', .112, -.18, .040)
    k.tube([(.126, .026, -.085), (.172, .030, -.080), (.180, .030, -.045), (.172, .030, -.012), (.126, .026, -.006)], .0135, 'bake', 8, 4)
    w = Kit(); w.lathe([(0, 0), (.027, 0), (.033, .008), (.033, .022), (.021, .030), (.015, .041), (.018, .049), (.014, .057), (0, .059)], 'iron', n=16, ax='y'); w.cyl(.0048, .0048, -.042, .042, 'brass', (0, .016, 0), ax='x', n=6, bevel=0); w.ball(.0098, 'red', (.043, .016, 0), n=8); w.ball(.0098, 'red', (-.043, .016, 0), n=8)
    return [('cooker', k, 448, .74), ('weight', w, 96, .74)]   # 화면을 크게 차지해 밝은 곳에서 하얗게 뜨지 않게 조금 어둡게 굽는다

# ---------- 오리 욕조총: 법랑 욕조에 태엽 오리가 타고 있다. 뒤쪽 빨간 손잡이를 튕기면 앞 미끄럼으로 튀어나간다 ----------
def tub():
    k = Kit(); n = 28
    def loop(b, rx, rz, y, zc=0, p=2.6): return [b.verts.new((math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * rx, y, zc + math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * rz)) for t in (2 * PI * i / n for i in range(n))]
    def shell(rs, cap0, cap1):
        def f(b):
            R = [loop(b, *q) for q in rs]
            for A, B in zip(R, R[1:]):
                for i in range(n): b.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
            if cap0: b.faces.new(R[0])
            if cap1: b.faces.new(R[-1])
        return f
    k.add(k.bm(shell([(.050, .130, -.072), (.066, .156, -.062), (.078, .172, -.030), (.084, .180, .012), (.094, .190, .018), (.097, .193, .025), (.093, .189, .031), (.082, .178, .028), (.076, .170, .010), (.066, .158, -.030), (.054, .140, -.046)], True, True)), 'white', (0, 0, .02))
    k.add(k.bm(shell([(.0795, .1745, -.030), (.0835, .1785, -.012), (.0850, .1800, .003), (.0830, .1780, .004)], False, False)), 'tile', (0, 0, .02))
    for sx in (-1, 1):
        for z in (-.085, .125): k.tube([(sx * .046, -.060, z), (sx * .066, -.078, z), (sx * .060, -.100, z), (sx * .074, -.112, z)], .0095, 'brass', 7, 4); k.ball(.013, 'brass', (sx * .076, -.113, z), n=8)
    # 앞: 미끄럼 주둥이(반원 홈) + 줄무늬 띠
    def chute(b):
        P = []
        for z, r, y in ((-.150, .056, .012), (-.215, .056, .010), (-.290, .058, .018), (-.345, .064, .036)):
            P.append([b.verts.new((math.sin(a) * (r + d), y - math.cos(a) * (r + d) + .008, z)) for d, rng_ in ((0, range(11)), (.009, range(10, -1, -1))) for a in (-1.45 + 2.9 * i / 10 for i in rng_)])
        for A, B in zip(P, P[1:]):
            for i in range(len(A)): q = (i + 1) % len(A); b.faces.new((A[i], A[q], B[q], B[i]))
        b.faces.new(P[0]); b.faces.new(P[-1])
    k.add(k.bm(chute), 'brass', bevel=0)
    for i, z in enumerate((-.196, -.244, -.292)): r = (.0645, .0650, .0675)[i]; y = (.020, .022, .027)[i]; k.lathe([(r + .001, -.011), (r + .006, -.009), (r + .006, .009), (r + .001, .011)], ('red', 'white', 'red')[i], (0, y, z), n=20); cut(k.o[-1], y + .006)
    # 뒤: 수도꼭지와 핀볼 손잡이
    k.cyl(.012, .012, 0, .052, 'brass', (0, .016, .196), ax='y', n=12); k.tube([(0, .064, .196), (0, .082, .190), (0, .086, .168), (0, .076, .150), (0, .066, .148)], .0095, 'brass', 8, 4)
    for sx, m in ((-1, 'red'), (1, 'tile')): k.cyl(.007, .007, 0, .034, 'brass', (sx * .040, .016, .200), ax='y', n=8, bevel=0); [k.cyl(.0055, .0055, -.019, .019, 'brass', (sx * .040, .052, .200), (0, a, 0), 7, 'x', 0) for a in (.3, 1.87)]; k.ball(.009, m, (sx * .040, .056, .200), n=8)
    k.cyl(.019, .019, .205, .232, 'steel', (0, -.018, 0)); k.cyl(.0075, .0075, .225, .300, 'steel', (0, -.018, 0), n=10, bevel=0)
    for i in range(6): k.ring(.0125, .0028, 'steel', (0, -.018, .238 + i * .0085), n=12, k=5)
    k.ball(.026, 'red', (0, -.018, .314), n=16); k.cyl(.013, .016, .284, .296, 'brass', (0, -.018, 0), n=12)
    k.box(.05, .03, .17, 'wood', (0, -.083, .03), bevel=.008, seg=2); k.grip(.085, -.088, 'wood', .062, .32, .036); k.trigger(.046, -.092)
    d = Kit(); d.ball(.050, 'yellow', (0, .046, .004), (.92, .80, 1.18), n=18); d.lathe([(0, 0), (.020, .006), (.016, .022), (0, .040)], 'yellow', (0, .066, .046), (.75, 0, 0), 10, 'y', sc=(1.2, 1, .7))   # 몸통과 꼬리
    d.ball(.034, 'yellow', (0, .102, -.030), (.98, 1, 1), n=16); d.lathe([(0, -.030), (.010, -.029), (.019, -.016), (.021, 0)], 'orange', (0, .098, -.056), n=12, sc=(1.15, .46, 1)); d.lathe([(0, -.022), (.010, -.020), (.016, 0)], 'orange', (0, .091, -.055), n=10, sc=(1.0, .42, 1))
    for s in (-1, 1): d.ball(.0085, 'eye', (s * .0225, .112, -.052), (.7, 1, .7), n=10); d.ball(.0055, 'black', (s * .0255, .112, -.0568), (.7, 1, .7), n=8); d.ball(.026, 'yellow', (s * .043, .050, .010), (.42, .72, 1.25), (.25, 0, 0), n=12); d.cyl(.005, .005, .004, .020, 'orange', (s * .019, 0, .002), ax='y', n=6, bevel=0); d.lathe([(0, 0), (.017, 0), (.014, .007), (0, .009)], 'orange', (s * .021, 0, -.008), n=8, ax='y', sc=(1, 1, 1.35))
    d.ring(.0035, .0035, 'brass', (0, .088, .022), n=8, k=5, ax='y'); d.cyl(.0035, .0035, .082, .108, 'brass', (0, 0, .022), ax='y', n=6, bevel=0); [d.ring(.0105, .0036, 'brass', (s * .0125, .117, .022), n=12, k=5) for s in (-1, 1)]
    return [('tub', k, 384), ('duck', d, 192)]
# 높이 y 위를 잘라 낸다
def cut(o, y):
    b = bmesh.new(); b.from_mesh(o.data); b.transform(o.matrix_world); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0), clear_outer=True); b.to_mesh(o.data); b.free(); o.matrix_world = Matrix()

# ---------- 스프링클러 말뚝총: 정원 호스를 감은 통, 긴 놋쇠관 끝에 스프링클러가 꽂혀 있다 ----------
def spring():
    k = Kit(); k.lathe([(.021, -.240), (.021, .130)], 'green', (0, .030, 0), n=16); k.cyl(.029, .029, -.262, -.205, 'brass', (0, .030, 0)); k.cyl(.029, .029, .02, .05, 'brass', (0, .030, 0)); k.ring(.027, .005, 'orange', (0, .030, -.18), k=6); k.ring(.027, .005, 'orange', (0, .030, -.12), k=6)
    k.plate([(-.06, .030), (.03, .040), (.100, .040), (.118, .020), (.112, -.028), (.02, -.034), (-.04, -.030)], .044, 'green', (0, .004, 0), .009, 2); k.cyl(.0235, .0215, .112, .150, 'brass', (0, .018, 0), n=14); k.lathe([(.017, .12), (.0185, .17), (.017, .225), (.018, .245)], 'wood', (0, .018, 0), n=12)   # 삽자루
    k.tube([(.013, .018, .236), (.040, .018, .256), (.050, .018, .290), (.046, .018, .318)], .0095, 'orange', 7, 4); k.tube([(-.013, .018, .236), (-.040, .018, .256), (-.050, .018, .290), (-.046, .018, .318)], .0095, 'orange', 7, 4); k.cyl(.0125, .0125, -.056, .056, 'wood', (0, .018, .318), ax='x', n=12); k.cyl(.019, .016, .226, .244, 'orange', (0, .018, 0), n=12)
    k.bolts([(.020, .030, .085), (.020, .0, .005), (.020, -.008, .13)], .007, 'brass', 'x'); k.bolts([(-.026, .030, .085), (-.026, .0, .005), (-.026, -.008, .13)], .007, 'brass', 'x')
    # 호스 통: 옆으로 누운 릴
    k.cyl(.030, .030, -.050, .050, 'iron', (0, -.066, -.045), ax='x', n=16); [k.lathe([(.020, 0), (.075, 0), (.075, .008), (.020, .008)], 'orange', (x, -.066, -.045), n=24, ax='x') for x in (-.060, .052)]
    for j in range(2):
        for i in range(5 - j): k.ring(.041 + j * .0165, .0098, 'hose', (-.0395 + i * .0198 + j * .0099, -.066, -.045), n=22, k=7, ax='x')
    for x in (-.064, .061):
        for i in range(3): a = i * 2.094 + .5; k.box(.005, .012, .050, 'iron', (x, -.066 + math.sin(a) * .045, -.045 + math.cos(a) * .045), (-a, 0, 0), .002)
    k.tube([(.061, -.066, -.045), (.076, -.064, -.040), (.082, -.036, -.01), (.070, -.006, .020), (.040, .020, .030), (.024, .030, .034)], .0095, 'hose', 8, 5); k.cyl(.007, .007, 0, .030, 'steel', (-.092, -.066, -.045), ax='x', n=8, bevel=0); k.box(.008, .044, .012, 'steel', (-.092, -.048, -.045), bevel=.002); k.ball(.011, 'red', (-.100, -.030, -.045), n=10)
    k.grip(.105, -.022, 'rubber', .088, .30, .034); k.trigger(.066, -.028)
    # 스프링클러: 세 발 받침, 놋쇠 머리, 튕기는 팔
    d = Kit(); d.cyl(.016, .020, .000, .030, 'green', ax='y', n=12); [d.tube([(0, .018, 0), (math.sin(a) * .045, .016, math.cos(a) * .045), (math.sin(a) * .088, .002, math.cos(a) * .088)], .0075, 'green', 6, 4) for a in (0, 2.094, 4.189)]; d.cyl(.012, .012, .028, .075, 'brass', ax='y', n=10); d.cyl(.019, .019, .034, .046, 'orange', ax='y', n=8)
    h = Kit(); h.lathe([(0, .0), (.017, .0), (.021, .008), (.021, .026), (.013, .034), (0, .036)], 'brass', n=14, ax='y'); h.cyl(.012, .009, .0, .058, 'brass', (0, .016, 0), (PI + .42, 0, 0), 12); h.cyl(.0125, .0125, .050, .064, 'copper', (0, .016, 0), (PI + .42, 0, 0), 10); h.cyl(.010, .008, .0, .040, 'brass', (0, .016, 0), (-.30, 0, 0), 10)
    h.tube([(0, .038, 0), (.004, .052, .010), (.010, .056, -.020), (.016, .052, -.052), (.010, .048, -.072)], .0052, 'steel', 6, 4); h.box(.024, .020, .007, 'steel', (.004, .048, -.074), (0, .4, 0), .002); [h.ring(.0085, .0020, 'steel', (0, .037 + i * .0045, 0), n=10, k=4, ax='y') for i in range(4)]
    return [('spring', k, 384), ('sprink', d, 128), ('sprinkh', h, 128)]

# ---------- 비눗방울총: 장난감 가게의 그 총. 뒤에는 작은 선풍기, 앞에는 도는 비눗방울 고리 ----------
def bubble():
    k = Kit(); k.lathe([(.046, .115), (.062, .100), (.068, .060), (.066, .0), (.056, -.060), (.044, -.120), (.040, -.190), (.048, -.204), (.048, -.222), (.030, -.226), (.026, -.200), (0, -.200)], 'pink', (0, .018, 0), n=24)
    k.ring(.0665, .006, 'cream', (0, .018, .030), n=24, k=6); k.ring(.0505, .006, 'cream', (0, .018, -.090), n=24, k=6)
    for s in (-1, 1): k.ball(.028, 'mint', (s * .056, .024, .0), (.35, 1, 1.5), n=12); k.plate([(0, 0), (.05, .030), (.10, .022), (.115, -.006), (.05, -.012)], .008, 'mint', (s * .066, .030, .02), .003)   # 날개 장식
    # 뒤: 선풍기 덮개
    k.lathe([(.058, .104), (.076, .112), (.080, .124), (.080, .150), (.074, .154), (.070, .148), (.070, .122), (0, .116)], 'cream', (0, .018, 0), n=24)
    for i in range(3): k.ring(.020 + i * .018, .0022, 'cream', (0, .018, .156), n=20, k=5)
    for i in range(8): a = i * PI / 4; k.cyl(.0022, .0022, .012, .074, 'cream', (0, .018, .155), (0, 0, a), 5, 'x', 0)
    k.cyl(.013, .011, .150, .164, 'mint', (0, .018, 0), n=12)
    # 비눗물 병, 손잡이
    k.lathe([(0, -.150), (.034, -.150), (.040, -.142), (.040, -.080), (.034, -.068), (.018, -.060), (.018, -.040)], 'soap', (0, .010, -.075), n=18, ax='y'); k.cyl(.022, .022, -.062, -.046, 'cream', (0, .010, -.075), ax='y', n=14); k.cyl(.0405, .0405, -.122, -.098, 'cream', (0, .010, -.075), ax='y', n=18, bevel=0)
    k.tube([(.018, -.046, -.075), (.040, -.050, -.11), (.046, -.022, -.155), (.030, .004, -.185)], .0065, 'mint', 7, 5); k.grip(.060, -.040, 'mint', .096, .34, .038); k.trigger(.022, -.040); k.ball(.012, 'mint', (0, .090, .030), (1, .6, 1.6), n=10); k.plate([(.0, 0), (.012, .018), (.050, .018), (.062, 0)], .012, 'cream', (0, .078, -.006), .003)
    w = Kit(); w.ring(.016, .006, 'mint', n=14, k=6); w.ball(.011, 'cream', n=10)
    for i in range(7): a = i * 2 * PI / 7; w.ring(.0235, .0048, 'mint', (math.cos(a) * .058, math.sin(a) * .058, 0), n=14, k=5); w.cyl(.004, .004, .016, .036, 'mint', (0, 0, 0), (0, 0, a), 5, 'x', 0)
    f = Kit(); f.cyl(.014, .014, -.008, .008, 'mint', n=10)
    for i in range(4): a = i * PI / 2; f.box(.050, .030, .004, 'mint', (math.cos(a) * .036, math.sin(a) * .036, 0), (.5, 0, 0) if 0 else (Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(.55, 3, 'X')).to_euler(), .004)
    return [('bubble', k, 384), ('wand', w, 96), ('fan', f, 96)]

# ---------- 굽기 ----------
def bake(name, kit, size, dim=1):
    img = bpy.data.images.new(name, size * 3 // 2, size * 3 // 2); mats = {}
    for o in kit.o:
        for m in o.modifiers[:]: pass
        me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); me.transform(o.matrix_world); o.modifiers.clear(); o.data = me; o.matrix_world = Matrix(); me.materials.clear(); k = o['m']; mats[k] = mats.get(k) or mat(k, img); me.materials.append(mats[k])
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in kit.o]; C.view_layer.objects.active = kit.o[0]; bpy.ops.object.join(); o = C.view_layer.objects.active; o.name = name
    for p in o.data.polygons: p.use_smooth = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004, scale_to_bounds=False); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    for q in C.scene.objects: q.hide_render = q is not o
    s = C.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 10; s.render.bake.margin = 5; bpy.ops.object.bake(type='EMIT'); o.hide_render = False
    px = np.array(img.pixels[:], dtype=np.float32).reshape(size * 3 // 2, size * 3 // 2, 4)[:, :, :3]; px = np.clip(px * dim, 0, 1); im = Image.fromarray((px * 255).astype(np.uint8))   # 아래가 v=0 그대로(게임은 flipY를 끈다)
    me = o.data; me.calc_loop_triangles(); uvl = me.uv_layers.active.data; V = []; U = []; I = []; seen = {}
    for t in me.loop_triangles:
        for li in t.loops:
            v = me.loops[li].vertex_index; u = uvl[li].uv; key = (v, round(u.x, 5), round(u.y, 5)); j = seen.get(key)
            if j is None: j = seen[key] = len(V); V.append(me.vertices[v].co[:]); U.append((u.x, u.y))
            I.append(j)
    V = np.array(V); d = pack(name, [V], np.array(U), np.array(I), im, {'still': [0, 1, 1, False]}, [[0, 0, float(V[:, 2].min())]], size, 160); print(name, 'v', len(V), 't', len(I) // 3, 'box', V.min(0).round(3), V.max(0).round(3), 'tex', len(d['tex'])); return d

if __name__ == '__main__':
    want = sys.argv[1:] or ['cooker', 'tub', 'spring', 'bubble']
    for g in want:
        bpy.ops.wm.read_factory_settings(use_empty=True); C = bpy.context; C.scene.world = bpy.data.worlds.new('w'); out = ''
        for name, *q in globals()[g](): out += '(window.GUGU_MODELS = window.GUGU_MODELS || {})["%s"] = %s;\n' % (name, json.dumps(bake(name, *q)))
        open(OUT + g + '.js', 'w').write(out); print(g, len(out) // 1024, 'KB')
