# 황금 물총의 모델을 코드로 빚어 굽는다(유료 생성 없음): assets/m/gold.js. 도형과 굽기는 guns.py의 것을 함께 쓴다
# 쓰는 법: v/bin/python tools/goldgun.py   (v 만드는 법은 guns.py 첫머리)
# 앞이 -z, 위가 +y, 길이 약 0.76. 금은 실제 반사 대신 법선에 따라 밝기를 접은 띠를 구워 번쩍이는 것처럼 보이게 한다
import bpy, bmesh, sys, os, json, math
from mathutils import Matrix, Vector, Euler
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import guns as g
PI = math.pi; plain = g.mat

# ---------- 재질: 금, 새긴 금, 감청 법랑, 자개, 보석 ----------
RAMP = {   # 법선이 아래(0)에서 위(1)를 볼 때의 색
    'gold': [(0, (.17, .065, .01)), (.22, (.46, .20, .02)), (.40, (.80, .46, .05)), (.50, (.94, .66, .12)), (.575, (1, .90, .52)), (.64, (.97, .68, .14)), (.80, (.86, .48, .05)), (.93, (.97, .70, .18)), (1, (1, .82, .34))],
    'engr': [(0, (.14, .055, .008)), (.30, (.42, .20, .02)), (.55, (.74, .44, .05)), (.75, (.90, .58, .11)), (1, (.98, .74, .25))],
    'enamel': [(0, (.006, .010, .06)), (.35, (.012, .03, .19)), (.60, (.02, .065, .36)), (.80, (.04, .13, .56)), (.90, (.30, .48, .92)), (.94, (.05, .15, .60)), (1, (.09, .24, .74))],
    'pearl': [(0, (.42, .36, .46)), (.30, (.66, .62, .74)), (.45, (.82, .76, .72)), (.58, (.78, .84, .84)), (.72, (.95, .90, .86)), (1, (1, .99, .96))],
    'ruby': [(0, (.16, .0, .02)), (.40, (.55, .01, .05)), (.62, (.92, .05, .12)), (.72, (1, .55, .58)), (.80, (.95, .08, .16)), (1, (1, .32, .36))],
    'diam': [(0, (.34, .50, .66)), (.35, (.68, .84, .95)), (.55, (.96, 1, 1)), (.70, (.62, .82, .96)), (1, (1, 1, 1))],
}
def mat(name, img):
    if name not in RAMP: return plain(name, img)
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    def N(t, **k): o = n.new(t); [setattr(o, a, b) for a, b in k.items()]; return o
    def M(op, a, b=0, clamp=False):
        o = N('ShaderNodeMath', operation=op, use_clamp=clamp)
        for s, v in ((o.inputs[0], a), (o.inputs[1], b)): l.new(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', v)
        return o.outputs[0]
    ge = N('ShaderNodeNewGeometry'); bv = N('ShaderNodeBevel', samples=6); bv.inputs['Radius'].default_value = .0035; sp = N('ShaderNodeSeparateXYZ'); l.new(bv.outputs[0], sp.inputs[0]); x, y, z = sp.outputs
    co = N('ShaderNodeTexCoord').outputs['Object']; ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 26; ns.inputs['Detail'].default_value = 3; l.new(co, ns.inputs['Vector'])
    jewel = name in ('ruby', 'diam')
    if jewel: l.new(ge.outputs['Normal'], sp.inputs[0])   # 보석은 깎은 면마다 한 색
    v = M('ADD', M('MULTIPLY', y, .44), .5); v = M('ADD', v, M('MULTIPLY', z, .09)); v = M('ADD', v, M('MULTIPLY', x, .14), True) if jewel else M('ADD', v, M('MULTIPLY', M('SUBTRACT', ns.outputs[0], .5), .22 if name in ('gold', 'engr') else .10), True)
    if name == 'pearl': w = N('ShaderNodeTexWave', wave_type='BANDS'); w.inputs['Scale'].default_value = 16; w.inputs['Distortion'].default_value = 9; l.new(co, w.inputs['Vector']); v = M('ADD', v, M('MULTIPLY', M('SUBTRACT', w.outputs[1], .5), .20), True)
    cr = N('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    while len(e) > 1: e.remove(e[0])
    for i, (p, c) in enumerate(RAMP[name]): q = e[0] if i == 0 else e.new(p); q.position = p; q.color = (*c, 1)
    l.new(v, cr.inputs[0]); col = cr.outputs[0]
    def mul(a, f): o = N('ShaderNodeVectorMath', operation='SCALE'); l.new(a, o.inputs[0]); l.new(f, o.inputs['Scale']) if hasattr(f, 'links') else setattr(o.inputs['Scale'], 'default_value', f); return o.outputs[0]
    if name == 'engr':   # 새긴 덩굴무늬
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 1); l.new(co, mp.inputs[0]); w = N('ShaderNodeTexWave', wave_type='RINGS', rings_direction='SPHERICAL'); w.inputs['Scale'].default_value = 30; w.inputs['Distortion'].default_value = 5; w.inputs['Detail'].default_value = 1; w.inputs['Detail Scale'].default_value = 2.5; l.new(mp.outputs[0], w.inputs['Vector'])
        col = mul(col, M('ADD', .38, M('MULTIPLY', M('SMOOTH_MIN', w.outputs[1], .5), 1.35)))
    if name == 'enamel':   # 법랑 밑에 비치는 햇살 무늬(기요셰)
        w = N('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL'); w.inputs['Scale'].default_value = 42; w.inputs['Distortion'].default_value = 1.2; l.new(co, w.inputs['Vector']); col = mul(col, M('ADD', .80, M('MULTIPLY', w.outputs[1], .42)))
    if jewel: em = N('ShaderNodeEmission'); l.new(col, em.inputs[0]); o = N('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs[0]); t = N('ShaderNodeTexImage', image=img); n.active = t; t.select = True; return m
    ao = N('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .035; f = M('ADD', .22, M('MULTIPLY', M('POWER', ao.outputs['AO'], 1.4), .80)); cc = N('ShaderNodeCombineXYZ'); [l.new(M('POWER', f, q), cc.inputs[i]) for i, q in enumerate((.72, 1.0, 1.25))]; vm = N('ShaderNodeVectorMath', operation='MULTIPLY'); l.new(col, vm.inputs[0]); l.new(cc.outputs[0], vm.inputs[1]); col = vm.outputs[0]   # 그늘은 따뜻한 갈색으로
    em = N('ShaderNodeEmission'); l.new(col, em.inputs[0]); o = N('ShaderNodeOutputMaterial'); l.new(em.outputs[0], o.inputs[0]); t = N('ShaderNodeTexImage', image=img); n.active = t; t.select = True; return m
g.mat = mat

# ---------- 도형 ----------
# 왕관: 뾰족 봉우리가 앞으로 벌어진 테
def crown(k, r0, r1, z0, h, n, m, at=(0, 0, 0), t=.005, base=.014):
    def f(b):
        S = n * 6; R = []
        for i in range(S):
            a = 2 * PI * i / S; u = abs((i % 6) / 3 - 1); p = base + (h - base) * u ** 1.5; q = p / h; ro = r0 + (r1 - r0) * q ** 1.4; c, s = math.cos(a + PI / 2), math.sin(a + PI / 2)
            R.append([b.verts.new((c * r0, s * r0, z0)), b.verts.new((c * (r0 + (r1 - r0) * .05), s * (r0 + (r1 - r0) * .05), z0 - base * .8)), b.verts.new((c * ro, s * ro, z0 - p)), b.verts.new((c * (ro - t), s * (ro - t), z0 - p)), b.verts.new((c * (r0 - t), s * (r0 - t), z0))])
        for A, B in zip(R, R[1:] + R[:1]):
            for j in range(5): q = (j + 1) % 5; b.faces.new((A[j], A[q], B[q], B[j]))
    k.add(k.bm(f), m, at, bevel=0)
    return [(at[0] + math.cos(a + PI / 2) * (r1 - t / 2), at[1] + math.sin(a + PI / 2) * (r1 - t / 2), z0 - h) for a in (2 * PI * (i * 6) / (n * 6) for i in range(n))]
# 깎은 보석: 납작한 면 그대로
def gem(k, r, m, at, rot=(0, 0, 0), n=8, h=.6, sc=None): o = k.lathe([(r * .55, r * h), (r * .82, r * h * .62), (r, 0), (r * .96, -r * .12)], m, at, rot, n, 'z', sc=sc); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; return o
def helix(k, r, z0, z1, turns, ph, w, m, y=0, n=5): N = int(turns * 9); k.tube([(math.cos(ph + 2 * PI * turns * i / N) * r, y + math.sin(ph + 2 * PI * turns * i / N) * r, z0 + (z1 - z0) * i / N) for i in range(N + 1)], w, m, n, 2)
# 소용돌이 덩굴(로카유): 몸통 옆면에 붙는다
def scroll(k, x, y, z, r, d, a0, w, m='gold', turns=1.35, tail=None):
    P = [(x, y + math.sin(a0 + d * 2 * PI * turns * i / 11) * r * (1 - .80 * i / 11), z + math.cos(a0 + d * 2 * PI * turns * i / 11) * r * (1 - .80 * i / 11)) for i in range(12)]; k.tube((([(x, *q) for q in tail] if tail else []) + P), w, m, 5, 2); k.ball(w * 1.75, m, P[-1], n=6)
# 깃털 한 장: 길이 l, 너비 w의 납작한 잎
def feather(k, l, w, m, at, rot, t=.006): k.plate([(0, -w * .25), (l * .25, -w * .5), (l * .72, -w * .46), (l, -w * .05), (l * .90, w * .30), (l * .60, w * .5), (l * .20, w * .42), (0, w * .2)], t, m, at, .0018).rotation_euler = Euler(rot)

# ---------- 황금 물총: 왕관 총구, 금줄을 감은 감청 법랑 총열, 그 위에 날개를 편 황금 비둘기, 수정 물통 받침, 자개 손잡이, 개머리에 루비 ----------
def gold():
    k = g.Kit(); Y = .020
    # 총열
    k.lathe([(.0225, -.300), (.0225, -.070)], 'enamel', (0, Y, 0), n=20); [helix(k, .0235, -.085, -.285, 2.5, p, .0042, 'gold', Y) for p in (0, PI)]
    k.lathe([(.024, -.055), (.033, -.060), (.036, -.072), (.030, -.086), (.0235, -.092)], 'gold', (0, Y, 0), n=20); k.lathe([(.0235, -.180), (.029, -.184), (.029, -.194), (.0235, -.198)], 'gold', (0, Y, 0), n=20)
    # 왕관 총구: 금테, 루비 띠, 진주 달린 봉우리
    k.lathe([(.0235, -.272), (.031, -.280), (.034, -.292), (.030, -.302), (.036, -.308), (.040, -.316), (.040, -.334), (.036, -.338), (.022, -.338), (.018, -.320), (0, -.318)], 'gold', (0, Y, 0), n=24)
    for i in range(8): a = 2 * PI * i / 8 + PI / 8; gem(k, .0072, 'ruby' if i % 2 else 'diam', (math.cos(a) * .0395, Y + math.sin(a) * .0395, -.325), (0, PI / 2, a) if 0 else (Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(PI / 2, 3, 'Y')).to_euler(), 6)
    for p in crown(k, .039, .060, -.332, .058, 8, 'gold', (0, Y, 0)): k.ball(.0078, 'pearl', p, n=8)
    # 아래 총열(펌프): 새긴 금관과 법랑 손잡이
    k.lathe([(.0, -.262), (.008, -.260), (.012, -.250), (.009, -.240), (.0125, -.236), (.0125, -.05)], 'gold', (0, -.022, 0), n=14); k.lathe([(.013, -.196), (.020, -.190), (.0215, -.150), (.020, -.112), (.013, -.106)], 'enamel', (0, -.022, 0), n=16)
    for z in (-.196, -.151, -.106): k.ring(.0185 if z != -.151 else .0215, .0042, 'gold', (0, -.022, z), n=16, k=6)
    # 몸통: 법랑 판에 금테를 두르고 덩굴을 새긴다
    body = [(-.070, .034), (-.030, .044), (.050, .046), (.105, .036), (.128, .012), (.120, -.022), (.060, -.040), (.0, -.042), (-.050, -.034), (-.074, -.010)]
    k.plate([(z + (z - .025) * .05, y * 1.13) for z, y in body], .040, 'gold', (0, .004, 0), .008, 2); k.plate([(z * .97, y * .90) for z, y in body], .056, 'enamel', (0, .004, 0), .009, 2)
    for s in (-1, 1):
        x = s * .0285; scroll(k, x, .010, -.030, .024, s * 0 + 1, .4, .0034); scroll(k, x, .014, .080, .024, -1, 2.6, .0034); scroll(k, x, -.016, .020, .016, 1, -2.2, .0030)
        k.ring(.0175, .0042, 'gold', (x, .012, .026), (0, PI / 2, 0), 16, 6); gem(k, .0155, 'ruby', (x, .012, .026), (0, s * PI / 2, 0), 8, .62); [k.ball(.0036, 'pearl', (x * 1.06, .012 + math.sin(a) * .0235, .026 + math.cos(a) * .0235), n=6) for a in (i * PI / 4 for i in range(8))]
    # 수정 물통을 얹는 받침(물통은 water.js가 얹는다): 앞뒤 금테와 받침 기둥
    for z, r in ((-.055, .0405), (.072, .0405)): k.ring(r, .0052, 'gold', (0, .098, z), n=24, k=7); k.lathe([(.013, 0), (.008, .010), (.012, .020)], 'gold', (0, .040, z), n=10, ax='y')
    k.lathe([(.012, -.088), (.017, -.084), (.020, -.074), (.017, -.066), (.026, -.060)], 'gold', (0, .098, 0), n=16); k.ball(.0105, 'gold', (0, .098, -.094), n=10)
    for p in crown(k, .0405, .046, .0, .026, 8, 'gold', (0, 0, 0), .004, .008): pass
    o = k.o[-1]; o.matrix_world = Matrix.Translation((0, .098, .076)) @ Matrix.Rotation(PI, 4, 'Y')   # 물통 뒤쪽(나를 보는 쪽)의 작은 왕관
    # 개머리: 부드럽게 휘는 소총 자루. 끝에 루비가 나를 본다
    st = [(.100, .026), (.150, .022), (.200, .010), (.262, .004), (.325, .010), (.338, -.020), (.340, -.070), (.330, -.096), (.285, -.082), (.220, -.052), (.160, -.030), (.110, -.024)]
    k.plate([(z + .002, (y + .035) * 1.10 - .035) for z, y in st], .034, 'gold', (0, .004, 0), .010, 2); k.plate([(z * .985 + .002, (y + .035) * .88 - .035) for z, y in st], .046, 'enamel', (0, .004, 0), .013, 2)
    for s in (-1, 1): scroll(k, s * .0235, -.030, .290, .028, -1, 1.9, .0036, tail=[(.000, .150), (-.004, .190), (-.002, .235)]); k.ball(.006, 'pearl', (s * .0245, .004, .175), n=8)
    k.lathe([(0, .330), (.030, .330), (.036, .338), (.036, .350), (.030, .356), (.026, .354), (0, .353)], 'gold', (0, -.040, 0), n=22, sc=(.86, 1.42, 1)); gem(k, .0215, 'ruby', (0, -.040, .356), (0, 0, PI / 8), 8, .55, (.86, 1.25, 1))
    for i in range(12): a = 2 * PI * i / 12; gem(k, .0052, 'diam', (math.sin(a) * .0262, -.040 + math.cos(a) * .0420, .355), (0, 0, 0), 5, .7)
    # 손잡이와 방아쇠울
    k.grip(.083, -.030, 'pearl', .100, .30, .036); k.plate([(.0, 0), (.040, 0), (.044, -.012), (.0, -.012)], .041, 'gold', (0, -.026, .068), .004); [k.ball(.0052, 'gold', (s * .0185, -.055 - i * .022, .094 + i * .0066), (.5, 1, 1), n=8) for i in range(3) for s in (-1, 1)]; k.plate([(-.026, 0), (.030, .004), (.034, -.012), (-.022, -.016)], .041, 'gold', (0, -.122, .108), .004)
    k.tube([(0, -.034, .066), (0, -.064, .060), (0, -.078, .034), (0, -.066, .008), (0, -.036, .002)], .0048, 'gold', 6, 4); k.plate([(-.004, 0), (.006, 0), (.002, -.022), (-.006, -.028)], .008, 'gold', (0, -.036, .040), .0015)
    # 총열 위의 황금 비둘기: 고급 차의 앞머리 장식처럼 날개를 젖히고 앞을 본다
    B = (0, .062, -.222); at = lambda x, y, z: (B[0] + x, B[1] + y, B[2] + z); k.lathe([(.015, -.022), (.010, -.014), (.008, -.006)], 'gold', B, n=12, ax='y')
    k.ball(.0165, 'gold', at(0, .010, .004), (.86, .80, 1.55), (-.30, 0, 0), 12); k.ball(.0112, 'gold', at(0, .031, -.022), n=12); k.tube([at(0, .012, -.012), at(0, .024, -.020), at(0, .032, -.022)], .0095, 'gold', 8, 3)
    k.lathe([(0, -.014), (.003, -.010), (.0045, 0)], 'gold', at(0, .029, -.031), (.25, 0, 0), 8); [k.ball(.0024, 'ruby', at(s * .0098, .034, -.026), n=6) for s in (-1, 1)]
    for i in (-1, 0, 1): feather(k, .040, .014, 'gold', at(0, .004, .020), (-.10, i * .34, 0), .004)
    for s in (-1, 1):
        for i in range(5): feather(k, .088 - i * .012, .015, 'gold', at(s * .010, .016 - i * .0026, -.004 + i * .002), (-.62 + i * .17, s * (.42 + i * .07), 0), .004)
        for i in range(3): feather(k, .040 - i * .005, .013, 'engr', at(s * .012, .017 - i * .004, -.006), (-.50 + i * .2, s * (.50 + i * .07), 0), .007)
    return [('gold', k, 512)]

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); g.C = bpy.context; g.C.scene.world = bpy.data.worlds.new('w'); out = ''
    for name, kit, size in gold(): out += '(window.GUGU_MODELS = window.GUGU_MODELS || {})["%s"] = %s;\n' % (name, json.dumps(g.bake(name, kit, size)))
    open(g.OUT + 'gold.js', 'w').write(out); print('gold', len(out) // 1024, 'KB')
