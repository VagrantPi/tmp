# 建房間模型並匯出 glTF：python build_room.py <輸出.glb>   （需要 bpy）
# 座標用公尺，Z 朝上；窗在 +Y 那面牆。匯出後 three.js 裡是 Y 朝上、窗在 -Z。
import bpy, bmesh, math, sys, random
from mathutils import Vector, Matrix
random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True)
RX,RY,RZ=2.4,3.2,2.7           # 房間半寬、半深、高
WX,W0,W1=1.8,.25,2.45          # 窗：半寬、窗台高、窗頂高（js/room.js 的 WIN 要一致）
MAT={}
def mat(n,col,rough=.8,metal=0,two=False):
    if n not in MAT:
        m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; m.use_backface_culling=not two; MAT[n]=m
    return MAT[n]
def add(n,bm,m,smooth=True,bevel=0):
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.materials.append(m)
    for p in me.polygons: p.use_smooth=smooth
    o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'; o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def box(n,lo,hi,m,bevel=.006):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); lo,hi=Vector(lo),Vector(hi)
    for v in bm.verts: v.co=Vector(((v.co[i]+.5)*(hi[i]-lo[i])+lo[i]) for i in range(3))
    return add(n,bm,m,True,bevel)
def cyl(n,c,r,h,m,r2=None,seg=40,bevel=.004,cap=True):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=cap,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h); bmesh.ops.translate(bm,verts=bm.verts,vec=(c[0],c[1],c[2]+h/2)); return add(n,bm,m,True,bevel if cap else 0)
def quad(n,pts,m,uv=None):
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new(p) for p in pts])
    if uv: l=bm.loops.layers.uv.new('UVMap'); [lp.__getitem__(l).__setattr__('uv',u) for lp,u in zip(f.loops,uv)]
    return add(n,bm,m,False)
PL=mat('plaster',(.78,.775,.75),.92); ST=mat('steel',(.03,.032,.035),.45,.6); OAK=mat('oak',(.52,.36,.22),.55); DARK=mat('walnut',(.16,.10,.07),.5)
FAB=mat('fabric',(.34,.36,.35),.95); LIN=mat('linen',(.72,.69,.63),.95); CER=mat('ceramic',(.80,.78,.74),.3); LEAF=mat('leaf',(.10,.22,.10),.55,two=True); RUG=mat('rug',(.55,.50,.44),1.); BR=mat('brass',(.75,.56,.28),.35,1.); SH=mat('shade',(.90,.84,.72),.8,two=True); BOOK=[mat('book%d'%i,c,.8) for i,c in enumerate(((.55,.18,.12),(.13,.22,.32),(.78,.72,.58),(.20,.30,.22),(.10,.10,.11)))]

# ---- 殼：面朝內的單面牆，從外面看是透明的，俯視時不擋鏡頭 ----
quad('floor',[(-RX,-RY,0),(RX,-RY,0),(RX,RY,0),(-RX,RY,0)],mat('floor',(.6,.6,.6),.6),[(-RX,-RY),(RX,-RY),(RX,RY),(-RX,RY)])
quad('ceiling',[(-RX,-RY,RZ),(-RX,RY,RZ),(RX,RY,RZ),(RX,-RY,RZ)],PL)
quad('wall_back',[(-RX,-RY,0),(-RX,-RY,RZ),(RX,-RY,RZ),(RX,-RY,0)],PL)
quad('wall_left',[(-RX,RY,0),(-RX,RY,RZ),(-RX,-RY,RZ),(-RX,-RY,0)],PL)
quad('wall_right',[(RX,-RY,0),(RX,-RY,RZ),(RX,RY,RZ),(RX,RY,0)],PL)
for i,(a,b,c,d) in enumerate(((-RX,-WX,0,RZ),(WX,RX,0,RZ),(-WX,WX,0,W0),(-WX,WX,W1,RZ))): quad('wall_win%d'%i,[(b,RY,c),(b,RY,d),(a,RY,d),(a,RY,c)],PL)
D=.26   # 窗洞深度
quad('reveal_sill',[(-WX,RY,W0),(-WX,RY+D,W0),(WX,RY+D,W0),(WX,RY,W0)],PL); quad('reveal_top',[(-WX,RY,W1),(WX,RY,W1),(WX,RY+D,W1),(-WX,RY+D,W1)],PL)
quad('reveal_l',[(-WX,RY,W0),(-WX,RY,W1),(-WX,RY+D,W1),(-WX,RY+D,W0)],PL); quad('reveal_r',[(WX,RY,W0),(WX,RY+D,W0),(WX,RY+D,W1),(WX,RY,W1)],PL)
f=.045; y0,y1=RY+.10,RY+.15   # 鐵窗框：直料在 x=±0.6，橫料在 z=1.75
for n,lo,hi in (('l',(-WX,y0,W0),(-WX+f,y1,W1)),('r',(WX-f,y0,W0),(WX,y1,W1)),('b',(-WX,y0,W0),(WX,y1,W0+f)),('t',(-WX,y0,W1-f),(WX,y1,W1)),('m1',(-.6-f/2,y0,W0),(-.6+f/2,y1,W1)),('m2',(.6-f/2,y0,W0),(.6+f/2,y1,W1)),('h',(-WX,y0,1.75-f/2),(WX,y1,1.75+f/2))): box('frame_'+n,lo,hi,ST,.004)
for n,lo,hi in (('b',(-RX,-RY,0),(RX,-RY+.012,.09)),('l',(-RX,-RY,0),(-RX+.012,RY,.09)),('r',(RX-.012,-RY,0),(RX,RY,.09))): box('skirt_'+n,lo,hi,PL,.003)

# ---- 翻新後 ----
def A(n): return 'after_'+n
box(A('sofa_base'),(-2.34,-1.25,.10),(-1.42,.95,.30),FAB,.03); box(A('sofa_back'),(-2.34,-1.25,.30),(-2.12,.95,.80),FAB,.05)
for i in range(2): y=-1.2+i*1.08; box(A('sofa_seat%d'%i),(-2.12,y,.30),(-1.40,y+1.04,.46),FAB,.05); box(A('sofa_pad%d'%i),(-2.14,y+.04,.46),(-1.96,y+1.0,.84),FAB,.07)
box(A('sofa_arm0'),(-2.34,-1.43,.10),(-1.42,-1.25,.60),FAB,.05); box(A('sofa_arm1'),(-2.34,.95,.10),(-1.42,1.13,.60),FAB,.05)
box(A('pillow'),(-2.08,.45,.46),(-1.90,.90,.80),LIN,.08).rotation_euler=(0,-.25,0)
for i,(x,y) in enumerate(((-2.28,-1.37),(-1.48,-1.37),(-2.28,1.07),(-1.48,1.07))): cyl(A('sofa_leg%d'%i),(x,y,0),.022,.10,ST)
box(A('rug'),(-1.8,-.95,0),(-.05,.75,.012),RUG,.004)
cyl(A('table_top'),(-.82,-.22,.31),.40,.035,DARK,bevel=.008); cyl(A('table_stem'),(-.82,-.22,.02),.05,.29,DARK); cyl(A('table_foot'),(-.82,-.22,.012),.24,.02,DARK)
cyl(A('cup'),(-.70,-.34,.345),.042,.07,CER,.034); cyl(A('tray'),(-.92,-.12,.345),.13,.012,BR)
box(A('dine_top'),(.15,-2.62,.72),(1.85,-1.78,.76),OAK,.008)
for i,(x,y) in enumerate(((.24,-2.54),(1.76,-2.54),(.24,-1.86),(1.76,-1.86))): cyl(A('dine_leg%d'%i),(x,y,0),.028,.72,OAK,.018)
def chair(k,x,y,rot):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rot,4,'Z'); p=[box(A('chair%d_seat'%k),(-.21,-.21,.43),(.21,.21,.46),OAK,.012),box(A('chair%d_back'%k),(-.20,.185,.70),(.20,.21,.86),OAK,.01)]
    for i,(a,b,h) in enumerate(((-.18,-.18,.43),(.18,-.18,.43),(-.18,.195,.86),(.18,.195,.86))): p.append(cyl(A('chair%d_leg%d'%(k,i)),(a,b,0),.014,h,ST))
    for o in p: o.matrix_world=M@o.matrix_world
chair(0,.55,-1.55,0); chair(1,1.45,-1.55,.12); chair(2,.6,-2.88,math.pi); chair(3,1.45,-2.9,math.pi-.1)
cyl(A('vase'),(1.0,-2.2,.76),.055,.20,CER,.03); cyl(A('pendant_cord'),(1.0,-2.2,1.62),.004,RZ-1.62,ST,bevel=0); cyl('lamp_pendant',(1.0,-2.2,1.42),.26,.20,SH,.07,cap=False); cyl('bulb_pendant',(1.0,-2.2,1.47),.035,.05,CER)
# 層架
for z in (.02,.52,1.0,1.48,1.96): box(A('shelf_%d'%int(z*100)),(2.06,-.8,z),(2.39,1.35,z+.03),OAK,.004)
for i,y in enumerate((-.8,.26,1.32)): box(A('shelf_side%d'%i),(2.06,y,0),(2.39,y+.03,1.99),OAK,.004)
k=0
for z,y0,n in ((.55,-.72,7),(1.03,.34,5),(1.51,-.70,8),(1.03,-.3,3)):
    y=y0
    for i in range(n): w=random.uniform(.025,.05); h=random.uniform(.2,.3); box(A('book%d'%k),(2.14,y,z),(2.36,y+w,z+h),random.choice(BOOK),.002); y+=w+.002; k+=1
cyl(A('pot_s'),(2.22,.75,.55),.07,.12,CER,.05); cyl(A('bowl'),(2.22,-.15,1.51),.05,.06,BR,.11); box(A('boxes'),(2.12,.5,1.03),(2.34,.95,1.19),LIN,.006)
# 立燈
cyl(A('lamp_base'),(-1.95,-1.9,0),.15,.02,ST); cyl(A('lamp_pole'),(-1.95,-1.9,.02),.011,1.42,ST,bevel=0); cyl('lamp_floor',(-1.95,-1.9,1.36),.19,.26,SH,.13,cap=False); cyl('bulb_floor',(-1.95,-1.9,1.44),.035,.06,CER)
# 窗邊的植物：葉影會落在地板的光裡
cyl(A('pot'),(1.85,2.55,0),.17,.36,CER,.21,bevel=.006); cyl(A('soil'),(1.85,2.55,.33),.19,.01,DARK,bevel=0)
bm=bmesh.new()
for i in range(13):
    a=i*2.4+random.uniform(-.3,.3); L=random.uniform(.55,.95); lean=random.uniform(.25,.75); w=random.uniform(.09,.15); row=[]
    for j in range(8):
        t=j/7; r=math.sin(t*lean*1.9)*L; z=.36+L*t*math.cos(t*lean*1.2)*1.05; ww=w*math.sin(math.pi*min(1,t*1.04))**.7+.004; c=Vector((1.85+math.cos(a)*r,2.55+math.sin(a)*r,z)); s=Vector((-math.sin(a),math.cos(a),0))*ww
        row.append((bm.verts.new(c-s),bm.verts.new(c+Vector((0,0,-.02*ww/w))),bm.verts.new(c+s)))
    for j in range(7):
        for q in (0,1): bm.faces.new((row[j][q],row[j][q+1],row[j+1][q+1],row[j+1][q]))
add(A('plant'),bm,LEAF)
# ---- 翻新前：一道隔間牆把房間切成兩半，網頁上會溶解 ----
box('before_wall_a',(-RX,-.95,0),(.7,-.83,RZ),PL,0); box('before_wall_b',(1.6,-.95,0),(RX,-.83,RZ),PL,0); box('before_wall_c',(.7,-.95,2.05),(1.6,-.83,RZ),PL,0)
box('before_cabinet',(-2.39,-.8,0),(-1.85,.9,1.9),DARK,.004); box('before_tv',(-.6,-.80,.0),(.6,-.45,.5),DARK,.004)

for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',export_apply=True,export_yup=True,use_selection=False)
print('物件',len(bpy.data.objects),'面',sum(len(o.data.polygons) for o in bpy.data.objects))
