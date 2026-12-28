"""浴室場景。單位公尺；x 向右、y 往裡、z 向上，鏡頭在 y<0 往裡看。
build(wall, floor, bath, basin, stage) 建一間；stage：done 完工、old 翻修前、strip 拆除後、pipe 水電、coat 防水、tile 貼好磚。"""
import bpy, math, random
from mathutils import Vector
W, D, H = 3.0, 2.2, 2.35      # 房間寬、深、高
ZX = 2.0                      # 洗澡區從這個 x 開始
C = bpy.context

# ---- 節點小工具 ----
def srgb(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def M(n, op, a, b=0., c=None):
    x = n.nodes.new('ShaderNodeMath'); x.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): x.inputs[i].default_value = v
        else: n.links.new(v, x.inputs[i])
    return x.outputs[0]
def mix(n, f, a, b):
    x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'
    for i, v in ((0, f), (6, a), (7, b)):
        if isinstance(v, (int, float, tuple)): x.inputs[i].default_value = v
        else: n.links.new(v, x.inputs[i])
    return x.outputs[2]
def plain(name, col, rough=.4, metal=0, coat=0, bump=0, scale=40):
    m, n, b = mat(name); b.inputs['Base Color'].default_value = srgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if bump:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6; p = n.nodes.new('ShaderNodeBump'); p.inputs['Strength'].default_value = bump; p.inputs['Distance'].default_value = .01
        g = n.nodes.new('ShaderNodeNewGeometry'); n.links.new(g.outputs['Position'], t.inputs['Vector']); n.links.new(t.outputs[0], p.inputs['Height']); n.links.new(p.outputs[0], b.inputs['Normal'])
    return m
def glow(name, col, power):
    m, n, b = mat(name); b.inputs['Emission Color'].default_value = srgb(col); b.inputs['Emission Strength'].default_value = power; return m
def glass(name, frost=0.):
    """玻璃：影子用透明處理，不然後面會全黑"""
    m, n, b = mat(name); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = frost; b.inputs['IOR'].default_value = 1.45; b.inputs['Base Color'].default_value = (.96, .985, .975, 1)
    lp = n.nodes.new('ShaderNodeLightPath'); tr = n.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.95, .975, .965, 1); mx = n.nodes.new('ShaderNodeMixShader')
    any_ = M(n, 'MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']); n.links.new(any_, mx.inputs[0]); n.links.new(b.outputs[0], mx.inputs[1]); n.links.new(tr.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], n.nodes['Material Output'].inputs[0]); return m

def tile(name, w, h, col, grout='#c9c7c1', gap=.003, shift=0., rough=.12, var=.05, kind='plain', col2=None, wave=.0, bevel=.0025):
    """磁磚：UV 以公尺計，算出每片的編號與離邊緣多遠，縫往下凹。shift 是隔排位移幾片。"""
    m, n, b = mat(name); L = n.links.new; uv = n.nodes.new('ShaderNodeUVMap'); s = n.nodes.new('ShaderNodeSeparateXYZ'); L(uv.outputs[0], s.inputs[0])
    v = M(n, 'DIVIDE', s.outputs[1], h); row = M(n, 'FLOOR', v); u = M(n, 'ADD', M(n, 'DIVIDE', s.outputs[0], w), M(n, 'MULTIPLY', row, shift)); colm = M(n, 'FLOOR', u)
    fu, fv = M(n, 'FRACT', u), M(n, 'FRACT', v)
    eu = M(n, 'MULTIPLY', M(n, 'MINIMUM', fu, M(n, 'SUBTRACT', 1., fu)), w); ev = M(n, 'MULTIPLY', M(n, 'MINIMUM', fv, M(n, 'SUBTRACT', 1., fv)), h); e = M(n, 'MINIMUM', eu, ev)
    r = n.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; L(e, r.inputs[0]); r.inputs[1].default_value = gap / 2; r.inputs[2].default_value = gap / 2 + bevel
    on = M(n, 'GREATER_THAN', e, gap / 2)
    ids = n.nodes.new('ShaderNodeCombineXYZ'); L(colm, ids.inputs[0]); L(row, ids.inputs[1]); wn = n.nodes.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; L(ids.outputs[0], wn.inputs['Vector'])
    base = srgb(col); vec = n.nodes.new('ShaderNodeVectorMath'); vec.operation = 'ADD'; L(uv.outputs[0], vec.inputs[0]); off = n.nodes.new('ShaderNodeVectorMath'); off.operation = 'SCALE'; L(wn.outputs['Color'], off.inputs[0]); off.inputs['Scale'].default_value = 9.; L(off.outputs[0], vec.inputs[1])
    def noise(scale, detail=6, stretch=None, dist=0.):
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Distortion'].default_value = dist; src = vec.outputs[0]
        if stretch: mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L(src, mp.inputs[0]); src = mp.outputs[0]
        L(src, t.inputs['Vector']); return t.outputs[0]
    def ramp(f, a, z): q = n.nodes.new('ShaderNodeMapRange'); L(f, q.inputs[0]); q.inputs[1].default_value = a; q.inputs[2].default_value = z; return q.outputs[0]
    if kind == 'stone': c = mix(n, ramp(noise(2.2, 9, None, .9), .35, .68), base, srgb(col2)); vein = ramp(M(n, 'ABSOLUTE', M(n, 'SUBTRACT', noise(1.5, 7, (1, 1.8, 1), 1.6), .5)), .012, 0.); c = mix(n, M(n, 'MULTIPLY', vein, .13), c, srgb('#f1efe9'))
    elif kind == 'wood': c = mix(n, ramp(noise(5, 8, (1.2, 16, 1), .5), .3, .72), base, srgb(col2))
    elif kind == 'terrazzo':
        c = base
        for sc, cc, th in ((34, col2, .20), (52, '#8f8a80', .17), (44, '#b98f6d', .15), (70, '#fbf8f0', .2)):
            vo = n.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = sc; vo.inputs['Randomness'].default_value = 1; L(vec.outputs[0], vo.inputs['Vector']); sp = n.nodes.new('ShaderNodeSeparateColor'); L(vo.outputs['Color'], sp.inputs[0])
            c = mix(n, M(n, 'MULTIPLY', M(n, 'LESS_THAN', vo.outputs['Distance'], M(n, 'MULTIPLY', sp.outputs[1], .42)), M(n, 'LESS_THAN', sp.outputs[0], th * 2)), c, srgb(cc))
    else: c = mix(n, ramp(noise(7, 4), .3, .7), base, tuple(x * .9 for x in base[:3]) + (1,))
    hs = n.nodes.new('ShaderNodeHueSaturation'); (L(c, hs.inputs['Color']) if not isinstance(c, tuple) else None)
    if isinstance(c, tuple): hs.inputs['Color'].default_value = c
    L(M(n, 'ADD', 1 - var, M(n, 'MULTIPLY', wn.outputs['Value'], var * 2)), hs.inputs['Value'])
    L(mix(n, on, srgb(grout), hs.outputs[0]), b.inputs['Base Color']); L(M(n, 'ADD', M(n, 'MULTIPLY', M(n, 'SUBTRACT', 1., on), .75 - rough), rough), b.inputs['Roughness'])
    ht = r.outputs[0]
    if wave: ht = M(n, 'ADD', ht, M(n, 'MULTIPLY', noise(9, 2), wave))   # 手工磚表面的起伏
    bp = n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = .0022; L(ht, bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal']); return m

WALL = {
    'square': lambda: tile('w', .2, .2, '#f2f1ec', '#b9bab4', .0035, rough=.08, wave=.25),
    'long': lambda: tile('w', .30, .10, '#e6d9c6', '#f3eee4', .003, shift=.5, rough=.14, var=.07, wave=.5),
    'stone': lambda: tile('w', 1.2, .6, '#b3b2ae', '#9d9c98', .002, rough=.3, var=.03, kind='stone', col2='#8f9090'),
    'green': lambda: tile('w', .075, .30, '#1f4a3c', '#8d9c92', .003, rough=.07, var=.22, wave=.9),
    'dots': lambda: tile('w', .6, .6, '#ebe5d9', '#d9d3c6', .002, rough=.28, var=.02, kind='terrazzo', col2='#5f6f66'),
}
FLOOR = {
    'grey': lambda: tile('f', .3, .3, '#9a9a96', '#85857f', .003, rough=.42, var=.05, kind='stone', col2='#80817e'),
    'wood': lambda: tile('f', .9, .15, '#b98a5c', '#8a6a49', .002, shift=.37, rough=.45, var=.12, kind='wood', col2='#8b6039'),
    'small': lambda: tile('f', .1, .1, '#34403c', '#a3a69f', .004, rough=.4, var=.16),
}

# ---- 形狀小工具 ----
def link(o, m=None):
    C.collection.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def quad(name, p, uv, m):
    me = bpy.data.meshes.new(name); me.from_pydata(p, [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='UVMap')
    for i, q in enumerate(uv): l.data[i].uv = q
    return link(bpy.data.objects.new(name, me), m)
def box(lo, hi, m, bev=.004, seg=3):
    (x0, y0, z0), (x1, y1, z1) = lo, hi; v = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; me = bpy.data.meshes.new('b'); me.from_pydata(v, [], f)
    l = me.uv_layers.new(name='UVMap')   # 每面用公尺攤平，磁磚才會對
    for p in me.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i]))
        for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; l.data[li].uv = (c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)
    o = link(bpy.data.objects.new('b', me), m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; me.shade_smooth(); o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o
def loft(rings, m, n=48, cap=(True, True), sub=1):
    """一圈一圈疊起來：每圈 (中心x, 中心y, z, 半寬, 半深, 方圓程度)；方圓程度 2 是橢圓，越大越方"""
    if sub:   # 頭尾多補一圈，磨圓時才不會縮掉
        def near(a, b): k = min(1, .008 / max(1e-6, abs(b[2] - a[2]))); return tuple(p + (q - p) * k for p, q in zip(a, b))
        def inn(a): return (*a[:3], a[3] * .93, a[4] * .93, a[5])
        rings = [inn(rings[0]), rings[0], near(rings[0], rings[1]), *rings[1:-1], near(rings[-1], rings[-2]), rings[-1], inn(rings[-1])]
    v, f = [], []
    for cx, cy, z, rx, ry, e in rings:
        for i in range(n): t = 2 * math.pi * i / n; c, s = math.cos(t), math.sin(t); v.append((cx + rx * math.copysign(abs(c) ** (2 / e), c), cy + ry * math.copysign(abs(s) ** (2 / e), s), z))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if cap[0]: f.append(tuple(range(n))[::-1])
    if cap[1]: f.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.shade_smooth(); o = link(bpy.data.objects.new('l', me), m)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def pipe(pts, r, m, fillet=.03, closed=False):
    """沿著折線的管子，轉角自動變圓"""
    P = [Vector(p) for p in pts]; out = []
    for i, p in enumerate(P):
        if 0 < i < len(P) - 1 and fillet:
            a, b = (P[i - 1] - p), (P[i + 1] - p); k = min(fillet, a.length * .49, b.length * .49); a, b = p + a.normalized() * k, p + b.normalized() * k
            out += [(1 - t) ** 2 * a + 2 * t * (1 - t) * p + t * t * b for t in [j / 8 for j in range(9)]]
        else: out.append(p)
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True; s = cu.splines.new('POLY'); s.points.add(len(out) - 1)
    for q, p in zip(s.points, out): q.co = (*p, 1)
    s.use_smooth = True; return link(bpy.data.objects.new('p', cu), m)
def disc(c, r, h, m, axis='z', bev=.003):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=c, vertices=64, rotation={'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0)}[axis]); o = C.object; o.data.materials.append(m); o.data.shade_smooth()
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
def ball(c, r, m, s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=c, segments=32, ring_count=16); o = C.object; o.scale = s; o.data.materials.append(m); o.data.shade_smooth(); return o
def area(loc, to, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = link(bpy.data.objects.new('a', l)); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; return o

# ---- 零件 ----
def shell(wall, floor, ceil, hole=True):
    """地板、三面牆、天花板。後牆留一扇窗。"""
    q = quad; q('floor', [(0, -2.6, 0), (W, -2.6, 0), (W, D, 0), (0, D, 0)], [(0, -2.6), (W, -2.6), (W, D), (0, D)], floor)
    q('left', [(0, -2.6, 0), (0, D, 0), (0, D, H), (0, -2.6, H)], [(-2.6 - D, 0), (0, 0), (0, H), (-2.6 - D, H)], wall)
    q('right', [(W, D, 0), (W, -2.6, 0), (W, -2.6, H), (W, D, H)], [(W, 0), (W + D + 2.6, 0), (W + D + 2.6, H), (W, H)], wall)
    a, b, c, d = 1.24, 1.84, 1.62, 2.12   # 窗
    for n, (x0, x1, z0, z1) in enumerate(((0, W, 0, c), (0, W, d, H), (0, a, c, d), (b, W, c, d))): q(f'back{n}', [(x0, D, z0), (x1, D, z0), (x1, D, z1), (x0, D, z1)], [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], wall)
    for x in (a, b): q('js', [(x, D, c), (x, D + .12, c), (x, D + .12, d), (x, D, d)], [(0, c), (.12, c), (.12, d), (0, d)], wall)
    for z in (c, d): q('jz', [(a, D, z), (b, D, z), (b, D + .12, z), (a, D + .12, z)], [(a, 0), (b, 0), (b, .12), (a, .12)], wall)
    fr = plain('frame', '#f4f4f1', .35); y = D + .09
    for lo, hi in (((a, y, c), (b, y + .04, c + .035)), ((a, y, d - .035), (b, y + .04, d)), ((a, y, c), (a + .035, y + .04, d)), ((b - .035, y, c), (b, y + .04, d)), (((a + b) / 2 - .018, y, c), ((a + b) / 2 + .018, y + .04, d))): box(lo, hi, fr, .003)
    q('sky', [(a - .1, D + .16, c - .1), (b + .1, D + .16, c - .1), (b + .1, D + .16, d + .1), (a - .1, D + .16, d + .1)], [(0, 0)] * 4, glow('sky', '#eef6fb', 3.2))
    q('ceil', [(0, -2.6, H), (0, D, H), (W, D, H), (W, -2.6, H)], [(0, 0)] * 4, ceil)

def front(wall):   # 鏡頭後面的牆和門：只有鏡子和亮面磚照得到
    q = quad('front', [(W, -2.6, 0), (0, -2.6, 0), (0, -2.6, H), (W, -2.6, H)], [(0, 0), (W, 0), (W, H), (0, H)], wall); box((.9, -2.6, 0), (1.75, -2.56, 2.05), plain('door', '#b99c78', .5), .004)

def toilet(x, m, old=False):
    y = D
    if old:   # 水箱分開的老馬桶
        loft([(x, y - .10, .38, .19, .085, 6), (x, y - .10, .74, .205, .09, 6)], m); loft([(x, y - .10, .745, .215, .098, 6), (x, y - .10, .775, .215, .098, 6)], m)
        loft([(x, y - .36, 0, .11, .2, 3), (x, y - .36, .1, .10, .19, 3), (x, y - .37, .25, .13, .22, 2.6), (x, y - .40, .37, .185, .27, 2.4), (x, y - .40, .39, .185, .27, 2.4)], m); loft([(x, y - .41, .395, .185, .255, 2.4), (x, y - .41, .43, .18, .25, 2.4)], m); return
    loft([(x, y - .33, 0, .165, .32, 5), (x, y - .33, .06, .165, .32, 5), (x, y - .34, .28, .175, .335, 4.2), (x, y - .345, .385, .185, .345, 3.6), (x, y - .345, .395, .185, .345, 3.6)], m)
    loft([(x, y - .37, .402, .185, .315, 3.2), (x, y - .37, .432, .185, .315, 3.2), (x, y - .37, .440, .17, .30, 3.2)], m)
    loft([(x, y - .085, .39, .185, .082, 7), (x, y - .085, .60, .185, .082, 7), (x, y - .085, .607, .175, .074, 7)], m)
    disc((x, y - .085, .612), .028, .01, METAL); disc((x + .06, y - .37, .442), .001, .001, METAL)

def tap(x, y, z, m, h=.19, reach=.13): pipe([(x, y, z), (x, y, z + h), (x, y - reach, z + h), (x, y - reach, z + h - .045)], .011, m, .05); disc((x, y, z + .004), .024, .01, m); pipe([(x + .0, y, z + h * .55), (x + .06, y, z + h * .62)], .006, m, 0)

def bowl(cx, cy, z, rx, ry, h, m, e=2.4, t=.012):
    loft([(cx, cy, z, rx * .62, ry * .62, e), (cx, cy, z + h * .35, rx * .88, ry * .88, e), (cx, cy, z + h, rx, ry, e), (cx, cy, z + h + .003, rx - t * .5, ry - t * .5, e), (cx, cy, z + h - .003, rx - t, ry - t, e), (cx, cy, z + h * .4, rx * .8, ry * .8, e), (cx, cy, z + h * .16, rx * .35, ry * .35, e)], m); disc((cx, cy, z + h * .19), .021, .006, METAL)

def basin(kind):
    x0, x1, y0 = .2, 1.1, D - .48; mx = (x0 + x1) / 2
    if kind == 'white':
        body = plain('cab', '#f3f2ee', .28); box((x0, y0, .36), (x1, D, .80), body, .004); dark = plain('gap', '#3b3d3c', .6)
        box((x0 + .012, y0 - .018, .372), (mx - .003, y0 + .002, .762), body, .003); box((mx + .003, y0 - .018, .372), (x1 - .012, y0 + .002, .762), body, .003); box((x0 + .012, y0 - .004, .762), (x1 - .012, y0 + .01, .795), dark, 0)
        slab((x0 - .005, y0 - .03, .80), (x1 + .005, D, .835), (mx, D - .25), (.29, .155), CERA); tap(mx, D - .065, .835, METAL)
    elif kind == 'wood':
        wood = tile('cabw', 3, 3, '#a87b50', '#a87b50', 0, rough=.42, var=0, kind='wood', col2='#7d5533'); box((x0, y0, .40), (x1, D, .74), wood, .004)
        box((x0 + .01, y0 - .018, .41), (x1 - .01, y0, .565), wood, .003); box((x0 + .01, y0 - .018, .573), (x1 - .01, y0, .73), wood, .003)
        for z in (.548, .713): box((mx - .16, y0 - .034, z), (mx + .16, y0 - .018, z + .008), BLACK, .002)
        box((x0 - .01, y0 - .025, .74), (x1 + .01, D, .765), plain('top', '#e9e6df', .25, bump=.02), .004); bowl(mx, D - .245, .765, .205, .165, .125, CERA, 2.1); tap(mx, D - .055, .765, BLACK, .25, .13)
    else:   # 壁掛：下面空的，輪椅也靠得近
        slab((mx - .31, D - .46, .74), (mx + .31, D, .84), (mx, D - .25), (.235, .15), CERA, .03); tap(mx, D - .065, .84, METAL, .15, .12)
        pipe([(mx, D - .25, .74), (mx, D - .25, .55), (mx, D - .02, .55)], .017, METAL, .07); pipe([(x1 + .02, D - .02, .92), (x1 + .02, D - .07, .92)], .008, METAL, 0)
        for s in (-1, 1): pipe([(mx + s * .36, D - .005, .80), (mx + s * .36, D - .50, .80), (mx + s * .36, D - .50, .66), (mx + s * .36, D - .005, .60)], .015, METAL, .05)
    # 鏡子、後面的燈、毛巾
    if kind == 'wood': r = .36; disc((mx, D - .025, 1.52), r, .02, MIRROR, 'y', .002); disc((mx, D - .013, 1.52), r + .012, .024, BLACK, 'y', .002)
    else: box((x0 + .03, D - .035, 1.12), (x1 - .03, D - .022, 1.92), MIRROR, .002); box((x0 + .055, D - .02, 1.145), (x1 - .055, D - .008, 1.895), glow('led', '#fff1dc', 7), 0)
    if kind != 'wall': bottle(x0 + .1, D - .1, .835 if kind == 'white' else .765, '#7c5a3a');

def slab(lo, hi, c, r, m, bev=.008):
    """中間挖一個洗手槽的檯面"""
    o = box(lo, hi, m, 0); k = loft([(c[0], c[1], hi[2] - .11, r[0] * .55, r[1] * .55, 3), (c[0], c[1], hi[2] - .10, r[0] * .8, r[1] * .8, 3.4), (c[0], c[1], hi[2] - .04, r[0] * .96, r[1] * .96, 4), (c[0], c[1], hi[2] + .02, r[0], r[1], 4)], m, sub=0); k.hide_render = True; k.hide_viewport = True
    lo2 = (lo[0] + .05, lo[1] + .05, hi[2] - .13); under = box(lo2, (hi[0] - .05, hi[1] - .02, hi[2] - .012), m, 0)
    for q in (o, under): b = q.modifiers.new('c', 'BOOLEAN'); b.object = k; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); o.data.shade_smooth(); o.modifiers.new('w', 'WEIGHTED_NORMAL'); under.data.shade_smooth(); under.modifiers.new('w', 'WEIGHTED_NORMAL'); disc((c[0], c[1], hi[2] - .108), .022, .008, METAL)

def bottle(x, y, z, col, h=.15): m = plain('bt' + col, col, .25, coat=.4); loft([(x, y, z, .03, .03, 2), (x, y, z + h * .75, .03, .03, 2), (x, y, z + h * .85, .012, .012, 2), (x, y, z + h, .012, .012, 2)], m, sub=0); pipe([(x, y, z + h), (x, y, z + h + .03), (x, y - .035, z + h + .03)], .004, BLACK, .008)

def shower(x, y=D, side=False):
    """淋浴柱：裝在後牆，頂噴加手持"""
    b = y - .05; pipe([(x, y, 1.05), (x, b, 1.05)], .012, METAL, 0); box((x - .13, b - .025, 1.03), (x + .13, b + .02, 1.075), METAL, .012); pipe([(x, b, 1.07), (x, b, 2.08), (x, b - .36, 2.08), (x, b - .36, 2.04)], .010, METAL, .05); disc((x, b - .36, 2.035), .115, .012, METAL)
    pipe([(x, b, 1.62), (x + .06, b - .03, 1.62)], .012, METAL, 0); pipe([(x + .06, b - .03, 1.52), (x + .06, b - .05, 1.68), (x + .06, b - .10, 1.70)], .011, METAL, .03); disc((x + .06, b - .10, 1.695), .045, .015, METAL)
    pipe([(x + .06, b - .03, 1.52), (x + .10, b - .04, 1.0), (x + .06, b - .04, .72), (x + .0, b - .03, .80), (x - .02, b, 1.03)], .006, METAL, .16)

def niche(x0, x1, z0, z1, m):   # 後牆的置物架
    box((x0, D - .11, z0), (x1, D, z0 + .02), m, .003); bottle(x0 + .07, D - .055, z0 + .02, '#e8e4da', .17); bottle(x0 + .15, D - .055, z0 + .02, '#2f5a4c', .14); bottle(x0 + .23, D - .05, z0 + .02, '#c98f5a', .11)

def bath(kind, floor, wall):
    if kind == 'glass':   # 淋浴拉門：有門檻、整面玻璃
        box((ZX, .55, 0), (ZX + .07, D, .07), wall, .004); g = glass('g'); box((ZX + .026, 1.32, .075), (ZX + .034, D, 1.98), g, .001); box((ZX + .044, .56, .075), (ZX + .052, 1.40, 1.96), g, .001); box((ZX + .02, .55, 1.975), (ZX + .06, D, 2.005), METAL, .004)
        box((ZX + .018, .535, .07), (ZX + .062, .555, 2.0), METAL, .003); pipe([(ZX + .044, .72, .9), (ZX + .0, .72, .9), (ZX + .0, .72, 1.25), (ZX + .044, .72, 1.25)], .008, METAL, .02); shower(2.52); niche(2.68, 2.98, 1.18, 1.4, METAL); quad('drain', [(2.45, 1.6, .002), (2.57, 1.6, .002), (2.57, 1.72, .002), (2.45, 1.72, .002)], [(0, 0)] * 4, METAL)
    elif kind == 'tub':
        x0, x1, y0, h = ZX + .02, W, .55, .56; cx, cy = (x0 + x1) / 2, (y0 + D) / 2; rx, ry = (x1 - x0) / 2, (D - y0) / 2
        o = box((x0, y0, 0), (x1, D, h), CERA, 0); k = loft([(cx, cy, .13, rx * .55, ry * .72, 4), (cx, cy, .15, rx * .66, ry * .80, 4.5), (cx, cy, .35, rx * .78, ry * .88, 5), (cx, cy, h + .02, rx * .86, ry * .925, 6)], CERA, sub=0, n=96); k.hide_render = k.hide_viewport = True
        b = o.modifiers.new('c', 'BOOLEAN'); b.object = k; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b = o.modifiers.new('b', 'BEVEL'); b.width = .018; b.segments = 5; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); o.data.shade_smooth(); o.modifiers.new('w', 'WEIGHTED_NORMAL')
        w = plain('water', '#cfe6e2', .02); wb = w.node_tree.nodes['Principled BSDF']; wb.inputs['Transmission Weight'].default_value = .85; wb.inputs['IOR'].default_value = 1.33; loft([(cx, cy, .40, rx * .80, ry * .89, 5), (cx, cy, .402, rx * .80, ry * .89, 5)], w, sub=0, n=96)
        g = glass('g'); box((x0 + .03, 1.38, h), (x0 + .038, D, 2.0), g, .001); box((x0 + .022, D - .02, h), (x0 + .046, D, 2.0), METAL, .002); shower(2.52); pipe([(2.52, D, .74), (2.52, D - .17, .74), (2.52, D - .17, .71)], .016, METAL, .03); niche(2.68, 2.98, 1.18, 1.4, METAL)
        towel((x0 - .012, .78, .30), (x0 + .20, 1.10, h + .008))
    else:   # 無門檻：長條排水、扶手、折疊椅、拉簾
        box((ZX + .02, .55, -.01), (ZX + .09, D, .004), METAL, .001); shower(2.42)
        for a, b_ in (((W, 1.95, .82), (W, 1.05, .82)), ((W, 1.95, .82), (W, 1.95, 1.45))): p = Vector((-.05, 0, 0)); a, b_ = Vector(a), Vector(b_); pipe([a, a + p, b_ + p, b_], .016, METAL, .03); [disc(q + Vector((-.004, 0, 0)), .034, .008, METAL, 'x') for q in (a, b_)]
        seat = plain('seat', '#f1efe9', .4); box((W - .40, 1.28, .44), (W - .02, 1.70, .47), seat, .012); [pipe([(W - .36, y, .44), (W - .02, y, .22)], .011, METAL, 0) for y in (1.33, 1.65)]
        pipe([(ZX + .05, D, 2.05), (ZX + .05, .52, 2.05)], .011, METAL, 0); curtain(ZX + .05, 1.62, D - .03, .06, 2.03); niche(2.66, 2.96, 1.18, 1.4, METAL)

def curtain(x, y0, y1, z0, z1):
    n = 160; v = []; f = []; m = plain('cloth', '#f4f1ea', .85, bump=.05, scale=300); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .15
    for i in range(n + 1): t = i / n; y = y0 + (y1 - y0) * t; k = math.sin(t * math.pi * 2 * 8); v += [(x + .035 * k + .008 * math.sin(t * 31), y, z0), (x + .024 * k, y, z1)]
    for i in range(n): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); me.shade_smooth(); o = link(bpy.data.objects.new('c', me), m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .002
def towel(lo, hi):   # 掛在缸邊的毛巾
    m = plain('towel', '#c4573a', .95, bump=.6, scale=220); x0, y0, z0 = lo; x1, y1, z1 = hi; pts = [(x0, z0), (x0, z1 - .01), (x0 + .012, z1 + .006), (x1 - .11, z1 + .006), (x1 - .095, z1 - .012), (x1 - .09, z1 - .06)]; v = []; f = []
    for x, z in pts: v += [(x, y0, z), (x, y1, z)]
    for i in range(len(pts) - 1): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); me.shade_smooth(); o = link(bpy.data.objects.new('t', me), m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .014; s.offset = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = .005; b.segments = 3

def extras(paper=True):
    x = 1.66; pipe([(1.78, D, .70), (1.78, D - .06, .70), (1.90, D - .06, .70)], .007, METAL, .01); disc((1.845, D - .06, .70), .05, .10, plain('paper', '#f7f5f0', .9), 'x', .004)
    for px, py in ((.65, 1.2), (1.5, 1.2), (2.5, 1.35)): disc((px, py, H - .004), .055, .012, plain('ring', '#ffffff', .4)); disc((px, py, H - .010), .042, .006, glow('lamp', '#fff0da', 14))

def build(wall='square', floor='grey', bath_='glass', basin_='white', stage='done'):
    global METAL, BLACK, CERA, MIRROR
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(3)
    METAL = plain('metal', '#d5d6d4', .16, 1); BLACK = plain('black', '#1d1f1f', .35, .4); CERA = plain('cera', '#f7f7f4', .06, coat=.6); MIRROR = plain('mirror', '#eef2f1', .01, 1); white = plain('ceil', '#f6f5f1', .85)
    if stage in ('done', 'tile'):
        w, f = WALL[wall](), FLOOR[floor](); shell(w, f, white)
        if stage == 'done': toilet(1.5, CERA); basin(basin_); bath(bath_, f, w); extras()
    elif stage == 'old':
        w = tile('w', .2, .25, '#d9c3b8', '#8d7a6c', .005, rough=.3, var=.12, wave=.3); f = tile('f', .1, .1, '#a07f72', '#5d4a42', .006, rough=.5, var=.25); shell(w, f, plain('ceil', '#d8d0bd', .9, bump=.3, scale=6)); beige = plain('old', '#e3cfae', .25, coat=.3); toilet(1.5, beige, True); mx = .65
        loft([(mx, D - .2, 0, .10, .09, 3), (mx, D - .2, .1, .07, .07, 3), (mx, D - .2, .62, .075, .08, 3)], beige); slab((mx - .27, D - .43, .66), (mx + .27, D, .80), (mx, D - .24), (.2, .13), beige, .04); CH = plain('oldm', '#a9a59b', .4, 1); tap(mx, D - .07, .80, CH, .1, .1)
        box((mx - .24, D - .02, 1.2), (mx + .24, D - .01, 1.75), MIRROR, .002); x0 = ZX + .1; o = box((x0, .7, 0), (W, D, .5), w, 0); cx, cy = (x0 + W) / 2, (D + .7) / 2; k = loft([(cx, cy, .1, .30, .58, 5), (cx, cy, .52, .36, .66, 6)], beige, sub=0); k.hide_render = k.hide_viewport = True; b = o.modifiers.new('c', 'BOOLEAN'); b.object = k; b.solver = 'EXACT'
        pipe([(2.5, D, .95), (2.5, D - .1, .95), (2.5, D - .12, .85)], .014, CH, .03); pipe([(2.5, D - .05, .95), (2.62, D - .06, .6), (2.7, D - .05, 1.5)], .007, CH, .2); disc((2.7, D - .08, 1.52), .035, .03, CH, 'y'); pipe([(x0, .7, 1.95), (x0, D, 1.95)], .012, CH, 0); curtain(x0, 1.7, D - .03, .35, 1.93)
        disc((1.4, .9, H - .03), .14, .05, glow('lamp', '#ffe3b0', 5))
    else:
        rough_ = plain('cement', '#9b9892', .95, bump=1., scale=9) if stage != 'coat' else plain('coat', '#4f8f86', .38, bump=.35, scale=16); fl = plain('cement2', '#86837d', .97, bump=1., scale=7) if stage != 'coat' else rough_; shell(rough_, fl, white)
        red, blue, grey = plain('hot', '#b8452f', .5), plain('cold', '#2f6ea8', .5), plain('pvc', '#c9cac6', .5)
        for x, z in ((.6, .55), (2.47, 1.05)) if stage != 'strip' else (): pipe([(x, D - .015, z), (x, D - .015, H)], .011, red, 0); pipe([(x + .1, D - .015, z), (x + .1, D - .015, H)], .011, blue, 0); [disc((x + k, D - .03, z), .018, .04, METAL, 'y') for k in (0, .1)]
        stage != 'strip' and pipe([(1.5, D - .015, .2), (1.12, D - .015, .2), (1.12, D - .015, H)], .011, blue, .03); disc((1.5, D - .33, .03), .055, .07, grey); disc((2.5, 1.6, .02), .045, .05, grey); disc((.65, D - .03, .5), .03, .06, grey, 'y')
        if stage == 'strip':
            rub = plain('rub', '#b9aea2', .9); [box((x, y, 0), (x + random.uniform(.05, .16), y + random.uniform(.05, .14), random.uniform(.015, .06)), rub, .004).rotation_euler.__setitem__(2, random.uniform(-.2, .2)) for x, y in [(random.uniform(1.9, 2.7), random.uniform(.6, 1.7)) for _ in range(26)]]
        if stage == 'coat': w = plain('water', '#a8d4cc', .02); w.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .9; box((0, -2.6, 0), (W, D, .035), w, 0)
    front(plain('paint', '#eceae4', .8))
    # 光：窗、天花板、鏡頭後方補光
    warm = (1, .955, .89); area((1.5, 1.0, H - .03), (1.5, 1.0, 0), (2.2, 1.6), 34, warm); area((1.3, -2.4, 1.9), (1.6, 1.6, .9), (2.6, 1.6), 38, (1, .985, .96)); area(((1.24 + 1.84) / 2, D + .05, 1.87), (1.45, .3, .2), (.55, .45), 16, (.86, .94, 1)); area((2.5, 1.4, H - .04), (2.5, 1.4, 0), (.5, .8), 9, warm)
    s = C.scene; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.93, .95, .96, 1); bg.inputs[1].default_value = .35

def shoot(out, w=1600, h=1280, spp=96):
    s = C.scene; c = bpy.data.cameras.new('c'); c.sensor_width = 36; c.lens = 28.5; o = link(bpy.data.objects.new('c', c)); o.location = (1.42, -2.05, 1.38); o.rotation_euler = (math.pi / 2, 0, math.radians(-1.5)); c.shift_y = -.085; c.clip_start = .01; s.camera = o
    s.render.engine = 'CYCLES'; p = C.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.adaptive_threshold = .02; s.cycles.max_bounces = 10; s.cycles.transparent_max_bounces = 12; s.cycles.sample_clamp_indirect = 6; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.seed = 1
    s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35; s.render.image_settings.file_format = 'PNG'; s.render.filepath = out; bpy.ops.render.render(write_still=True)
