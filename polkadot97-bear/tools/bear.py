"""把 logo 裡的熊捏成 3D，輸出 bear.glb（網頁用）和 bear.png（網頁打不開 3D 時的靜態圖，之後轉成 bear.webp）。
用法：blender -b --factory-startup -P polkadot97-bear/tools/bear.py -- <輸出資料夾> [--views]
輪廓是照原圖量的：100 像素 = 1 單位，x = (像素x-407)/100，z = (566-像素y)/100，正面朝 -Y。"""
import bpy, math, sys
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]
bpy.ops.wm.read_factory_settings(use_empty=True); col = bpy.context.scene.collection

def mat(name, hexa, rough=.62):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    lin = [((c / 255 + .055) / 1.055) ** 2.4 for c in bytes.fromhex(hexa)]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = rough; return m
FUR, GREY, CHEEK, DARK, LINE = mat('Fur', 'E8DAC0'), mat('Grey', 'B3A48F'), mat('Cheek', 'DF9E9D'), mat('Dark', '66543F', .3), mat('Line', 'A99A84')

def obj(name, verts, faces, m, origin=(0, 0, 0)):
    o = Vector(origin); me = bpy.data.meshes.new(name); me.from_pydata([Vector(v) - o for v in verts], [], faces); me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ob = bpy.data.objects.new(name, me); ob.location = o; col.objects.link(ob); return ob

def loft(name, prof, depth, n, seg=96):
    """一圈一圈疊起來：prof 是 (z, 半寬)，depth 是前後／左右的比例，n 是截面有多方。"""
    vs, fs = [], []
    for z, w in prof:
        for i in range(seg):
            a = math.tau * i / seg; c, s = math.cos(a), math.sin(a); k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); vs.append((w * k * c, w * depth * k * s, z))
    for j in range(len(prof) - 1):
        for i in range(seg): a, b = j * seg + i, j * seg + (i + 1) % seg; fs.append((a, b, b + seg, a + seg))
    fs += [tuple(reversed(range(seg))), tuple(range(len(vs) - seg, len(vs)))]; return obj(name, vs, fs, FUR)

def ball(c, r, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=c, rotation=rot); o = bpy.context.object; o.scale = r; return o

def knead(name, parts, origin, voxel, smooth, faces):
    """把幾塊揉成一塊，抹平接縫，再留一點點手捏的起伏。"""
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    o = bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply()
    for t, kw in (('REMESH', dict(mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)), ('SMOOTH', dict(factor=.5, iterations=smooth))):
        md = o.modifiers.new(t, t); [setattr(md, k, v) for k, v in kw.items()]; bpy.ops.object.modifier_apply(modifier=md.name)
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, faces / (len(o.data.polygons) * 2)); bpy.ops.object.modifier_apply(modifier='d')
    for v in o.data.vertices: v.co += v.normal * (.008 * noise.noise(v.co * 1.7) + .003 * noise.noise(v.co * 5))
    o.data.materials.clear(); o.data.materials.append(FUR); o.name = o.data.name = name
    tree = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    off = Vector(origin)
    for v in o.data.vertices: v.co -= off
    o.location = off; return o, tree

def curve(pts, steps=7):
    """Catmull-Rom，把量到的點連順。"""
    p = [pts[0], *pts, pts[-1]]; r = []
    for i in range(1, len(p) - 2):
        for k in range(steps):
            t = k / steps; r.append(tuple(.5 * (2 * p[i][d] + (p[i + 1][d] - p[i - 1][d]) * t + (2 * p[i - 1][d] - 5 * p[i][d] + 4 * p[i + 1][d] - p[i + 2][d]) * t * t + (3 * p[i][d] - p[i - 1][d] - 3 * p[i + 1][d] + p[i + 2][d]) * t ** 3) for d in (0, 1)))
    return [*r, pts[-1]]

def patch(name, tree, m, c, yaw, rx, rz, h, edge, origin=None, rings=12, seg=56, soft=4):
    """貼一塊薄片：從 yaw 那個方向照過去，落在表面哪裡就貼哪裡，邊緣壓進去、中間微微鼓起。"""
    d = Vector((math.sin(yaw), -math.cos(yaw), 0)); side = Vector((math.cos(yaw), math.sin(yaw), 0)); vs = []
    def put(r, a):
        k = edge(a); p = Vector((0, 0, c[1])) + side * (c[0] + rx * r * k * math.cos(a)) + Vector((0, 0, rz * r * k * math.sin(a))) + d * 5
        hit, nor, *_ = tree.ray_cast(p, -d); assert hit, (name, r, a)
        return hit + (nor.lerp(d, .35)).normalized() * (h * (1 - r ** soft) ** .5 - .012)
    vs.append(put(0, 0)); vs += [put(j / rings, math.tau * i / seg) for j in range(1, rings + 1) for i in range(seg)]
    fs = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    for j in range(rings - 1):
        for i in range(seg): a, b = 1 + j * seg + i, 1 + j * seg + (i + 1) % seg; fs.append((a, a + seg, b + seg, b))
    return obj(name, vs, fs, m, vs[0] if origin is None else origin)

def rope(name, tree, m, pts, r, lift=0, seg=10):
    """沿著表面放一條細泥條；r 可以從頭到尾變粗細。"""
    hits = [tree.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))[0] + Vector((0, -lift, 0)) for x, z in pts]; vs, fs = [], []
    for i, p in enumerate(hits):
        t = (hits[min(i + 1, len(hits) - 1)] - hits[max(i - 1, 0)]).normalized(); u = t.cross(Vector((0, 1, 0))).normalized(); w = t.cross(u)
        q = i / (len(hits) - 1); rr = r(q) * max(.05, 1 - (2 * q - 1) ** 8) ** .5
        vs += [p + (u * math.cos(a) + w * math.sin(a)) * rr for a in (math.tau * k / seg for k in range(seg))]
    for i in range(len(hits) - 1):
        for k in range(seg): a, b = i * seg + k, i * seg + (k + 1) % seg; fs.append((a, b, b + seg, a + seg))
    fs += [tuple(reversed(range(seg))), tuple(range(len(vs) - seg, len(vs)))]; o = obj(name, vs, fs, m, hits[len(hits) // 2]); return o

se = lambda n, n2=None: (lambda a: (abs(math.cos(a)) ** (e := n if math.sin(a) >= 0 else n2 or n) + abs(math.sin(a)) ** e) ** (-1 / e))

# 頭：半寬照原圖每 12 像素量一次，兩邊取平均
NECK = (0, 0, 1.36)
head = loft('h', curve([(1.19, .12), (1.21, .5), (1.27, .8), (1.38, .97), (1.5, 1.11), (1.62, 1.215), (1.74, 1.305), (1.86, 1.36), (1.98, 1.39), (2.1, 1.40), (2.22, 1.395), (2.34, 1.385), (2.46, 1.35), (2.58, 1.305), (2.7, 1.26), (2.82, 1.2), (2.94, 1.11), (3.06, 1.02), (3.2, .9), (3.34, .74), (3.42, .58), (3.47, .36), (3.485, .1)]), .86, 2.15)
head, htree = knead('Head', [head, ball((-.90, .02, 3.33), (.285, .2, .285)), ball((.72, .02, 3.33), (.295, .2, .295))], NECK, .036, 6, 8000)
# 身體：上窄下寬，底部切平；兩隻手是貼著身體的泥條
body = loft('b', curve([(0, .78), (.008, .92), (.05, 1.0), (.14, 1.035), (.3, 1.03), (.54, 1.01), (.78, .985), (1.02, .95), (1.26, .9), (1.42, .8), (1.52, .5), (1.56, .1)]), .8, 2.3)
arms = []
for s in (-1, 1):
    arms.append(loft('a', curve([(.03, .06), (.05, .15), (.12, .19), (.3, .2), (.6, .19), (.9, .16), (1.1, .11), (1.2, .03)]), 1.5, 2)); o = arms[-1]
    for v in o.data.vertices: v.co.x += s * (.935 - .17 * (v.co.z / 1.1) ** 1.7); v.co.y -= .2
body, btree = knead('Body', [body, *arms], (0, 0, 0), .036, 5, 6500)

kids = [patch('Muzzle', htree, GREY, (-.07, 2.145), 0, .46, .41, .2, lambda a: se(2.4)(a) * (1 - .07 * math.sin(a)), NECK, rings=16, soft=2.4),
        patch('CheekL', htree, CHEEK, (-.26, 2.03), -math.radians(54), .5, .4, .035, se(2.15)), patch('CheekR', htree, CHEEK, (.26, 2.12), math.radians(54), .5, .4, .035, se(2.15)),
        patch('EyeL', htree, DARK, (-.72, 2.56), 0, .085, .085, .05, se(2), rings=6, seg=28), patch('EyeR', htree, DARK, (.53, 2.585), 0, .085, .085, .05, se(2), rings=6, seg=28)]
mz = BVHTree.FromPolygons([v.co + Vector(NECK) for v in kids[0].data.vertices], [p.vertices[:] for p in kids[0].data.polygons])
up = lambda x, z: min((h for h in (t.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))[0] for t in (htree, mz)) if h), key=lambda h: h.y)
nose = ball(up(-.09, 2.47) + Vector((0, .01, .07)), (.098, .08, .088)); nose.name = nose.data.name = 'Nose'; nose.data.materials.append(DARK); nose.data.polygons.foreach_set('use_smooth', [True] * len(nose.data.polygons)); kids.append(nose)
kids.append(rope('Drip', mz, DARK, [(-.085 + .03 * t, 2.46 - .25 * t) for t in (i / 12 for i in range(13))], lambda q: .03 + .014 * math.sin(math.pi * min(1, q * 1.1))))
for k in kids: k.parent = head; k.location -= head.location
def arch(a, low=.69):   # 上半是圓拱，下半切平在身體底邊
    c, s = abs(math.cos(a)), math.sin(a); return (c ** 2 + s ** 2) ** -.5 if s >= 0 else (c ** 7 + (-s / low) ** 7) ** (-1 / 7)
belly = patch('Belly', btree, GREY, (.02, .42), 0, .51, .52, .04, arch, (0, 0, 0), rings=16)
bt = BVHTree.FromPolygons([v.co.copy() for v in belly.data.vertices], [p.vertices[:] for p in belly.data.polygons]); T = [i / 8 * 2 - 1 for i in range(9)]
bk = [belly, rope('NavelA', bt, DARK, [(.04 + .075 * t, .18 + .07 * t) for t in T], lambda q: .021), rope('NavelB', bt, DARK, [(.04 + .075 * t, .18 - .07 * t) for t in T], lambda q: .021)]
for s, n in ((-1, 'ArmL'), (1, 'ArmR')): bk.append(rope(n, btree, LINE, [(s * (.83 - .07 * t ** 1.6) , .07 + .84 * t) for t in (i / 24 for i in range(25))], lambda q: .022))
for k in bk: k.parent = body
root = bpy.data.objects.new('Bear', None); col.objects.link(root); head.parent = body.parent = root

bpy.ops.export_scene.gltf(filepath=f'{out}/bear.glb', export_format='GLB', export_yup=True, export_texcoords=False, export_animations=False)
print('面數', sum(len(o.data.polygons) for o in col.all_objects if o.type == 'MESH'))

# 算圖：--views 是正面（正交，拿去跟原圖比）、斜前、側、後，不加就只算靜態圖
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12 if '--views' in args else 64; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
def sun(rot, e, a): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = a; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(x) for x in rot]; col.objects.link(o)
sun((48, 0, -38), 1.7, .5)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(cam); sc.camera = cam
def shot(name, az, el=0, ortho=False, size=(465, 585)):
    sc.render.resolution_x, sc.render.resolution_y = size; cam.data.type = 'ORTHO' if ortho else 'PERSP'; cam.data.lens = 60; cam.data.sensor_fit = 'VERTICAL'; cam.data.ortho_scale = 3.9
    a, e = math.radians(az), math.radians(el); t = Vector((0, 0, 1.81)); cam.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * 11.4
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
if '--views' in args: [shot(*v) for v in (('front', 0, 0, True), ('v35', 35, 8), ('v90', 90, 4), ('v180', 180, 8))]
else: shot('bear', 0, 5, size=(1400, 1400))
