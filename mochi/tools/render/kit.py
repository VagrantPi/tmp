import bpy, numpy as np, math
from skimage import measure
from scipy.ndimage import gaussian_filter, map_coordinates
rng=np.random.default_rng(7)
# ---- 平滑雜訊場 ----
_N={}
def noise(P,f,seed=0):
    k=seed; 
    if k not in _N: _N[k]=gaussian_filter(np.random.default_rng(seed).normal(size=(48,48,48)),1.0,mode='wrap'); _N[k]/=_N[k].std()
    c=[(P[i]*f*2.2+7*i)%48 for i in range(3)]; return map_coordinates(_N[k],c,order=1,mode='grid-wrap')
def smin(a,b,k): h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def grid(lo,hi,n):
    lo,hi=np.array(lo,float),np.array(hi,float); st=(hi-lo).max()/n; ax=[np.arange(lo[i],hi[i]+st,st) for i in range(3)]
    return np.stack(np.meshgrid(*ax,indexing='ij')).astype(np.float32),lo,st
def mesh(name,F,lo,st,mat,smooth=True):
    v,f,_,_=measure.marching_cubes(F,0,spacing=(st,)*3); v=v+lo; m=bpy.data.meshes.new(name); m.from_pydata(v.tolist(),[],f.tolist()); m.update()
    if smooth: m.shade_smooth()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); m.materials.append(mat)
    if smooth: s=o.modifiers.new('s','SMOOTH'); s.iterations=4; s.factor=.5
    return o
def ell(P,c,r): 
    q=[(P[i]-c[i])/r[i] for i in range(3)]; k=np.sqrt(sum(x*x for x in q)); k2=np.sqrt(sum(((P[i]-c[i])/r[i]**2)**2 for i in range(3)))+1e-6; return k*(k-1)/k2
# ---- 材質 ----
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; return m,n,n.nodes['Principled BSDF']
def N(n,t,**k):
    x=n.nodes.new(t)
    for a,b in k.items():
        if a in x.inputs: x.inputs[a].default_value=b
        else: setattr(x,a,b)
    return x
def dough(powder=.5):
    m,n,b=mat('dough'); L=n.links.new; g=N(n,'ShaderNodeNewGeometry'); 
    b.inputs['Subsurface Weight'].default_value=1; b.inputs['Subsurface Radius'].default_value=(1.,.62,.42); b.inputs['Subsurface Scale'].default_value=.16
    b.inputs['IOR'].default_value=1.42
    big=N(n,'ShaderNodeTexNoise',Scale=3.2,Detail=6.,Roughness=.62); fine=N(n,'ShaderNodeTexNoise',Scale=62.,Detail=8.,Roughness=.7); L(g.outputs['Position'],big.inputs['Vector']); L(g.outputs['Position'],fine.inputs['Vector'])
    add=N(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); L(fine.outputs[0],add.inputs[0]); add.inputs[1].default_value=.55; L(big.outputs[0],add.inputs[2])
    r=N(n,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.86-.32*powder; r.color_ramp.elements[1].position=1.02-.28*powder; L(add.outputs[0],r.inputs[0])
    mc=N(n,'ShaderNodeMix',data_type='RGBA'); mc.inputs[6].default_value=(.86,.815,.74,1); mc.inputs[7].default_value=(.94,.925,.90,1); L(r.outputs[0],mc.inputs[0]); L(mc.outputs[2],b.inputs['Base Color'])
    mr=N(n,'ShaderNodeMapRange'); mr.inputs[3].default_value=.34; mr.inputs[4].default_value=.95; L(r.outputs[0],mr.inputs[0]); L(mr.outputs[0],b.inputs['Roughness'])
    bp=N(n,'ShaderNodeBump',Strength=.35,Distance=.012); hb=N(n,'ShaderNodeMath',operation='MULTIPLY'); L(fine.outputs[0],hb.inputs[0]); L(r.outputs[0],hb.inputs[1]); L(hb.outputs[0],bp.inputs['Height'])
    soft=N(n,'ShaderNodeTexNoise',Scale=9.,Detail=3.); L(g.outputs['Position'],soft.inputs['Vector']); b2=N(n,'ShaderNodeBump',Strength=.16,Distance=.05); L(soft.outputs[0],b2.inputs['Height']); L(bp.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],b.inputs['Normal'])
    return m
def simple(name,col,rough,sss=0,var=.25,scale=8.,coat=0):
    m,n,b=mat(name); L=n.links.new; i=N(n,'ShaderNodeObjectInfo'); t=N(n,'ShaderNodeTexNoise',Scale=scale,Detail=6.); g=N(n,'ShaderNodeNewGeometry'); L(g.outputs['Position'],t.inputs['Vector'])
    h=N(n,'ShaderNodeHueSaturation'); h.inputs['Color'].default_value=(*col,1); mr=N(n,'ShaderNodeMapRange'); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=1-var; mr.inputs[4].default_value=1+var; L(t.outputs[0],mr.inputs[0]); L(mr.outputs[0],h.inputs['Value']); L(h.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.04; b.inputs['Coat Weight'].default_value=coat; return m
# ---- 碎粒：把許多不規則小塊合成一個網格 ----
def crumbs(name,P,size,mt,flat=1.):
    base=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float); tri=np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]); k=len(P)
    j=1+rng.uniform(-.45,.45,(k,6,1)); q=rng.normal(size=(k,4)); q/=np.linalg.norm(q,axis=1,keepdims=True); w,x,y,z=q.T
    R=np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],1).reshape(k,3,3)
    s=rng.uniform(.6,1.4,(k,1,3)); v=np.einsum('kij,knj->kni',R,base[None]*j*s)*np.asarray(size).reshape(-1,1,1)+P[:,None]; f=(tri[None]+6*np.arange(k)[:,None,None]).reshape(-1,3)
    m=bpy.data.meshes.new(name); m.from_pydata(v.reshape(-1,3).tolist(),[],f.tolist()); m.materials.append(mt); m.shade_smooth(); m.update(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    
    if k<20000: b=o.modifiers.new('b','SUBSURF'); b.levels=b.render_levels=2 if k<1500 else 1
    return o
def on_surface(o,n,cond=lambda p,nn:np.ones(len(p),bool)):
    d=bpy.context.evaluated_depsgraph_get(); m=o.evaluated_get(d).to_mesh(); k=len(m.polygons); c=np.empty(k*3); m.polygons.foreach_get('center',c); nn=np.empty(k*3); m.polygons.foreach_get('normal',nn); a=np.empty(k); m.polygons.foreach_get('area',a); c=c.reshape(-1,3); nn=nn.reshape(-1,3)
    w=a*cond(c,nn); i=rng.choice(k,n,p=w/w.sum()); return c[i]+rng.normal(scale=np.sqrt(a.mean())*.5,size=(n,3)),nn[i]
def setup(w,h,spp,out):
    s=bpy.context.scene; s.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=d.type=='METAL'
    s.cycles.device='GPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.adaptive_threshold=.02; s.cycles.max_bounces=10; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.filepath=out; s.render.image_settings.file_format='PNG'; return s
def area(loc,to,size,power,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc; aim(o,to); return o
def aim(o,to):
    from mathutils import Vector; o.rotation_euler=(Vector(to)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
def cam(loc,to,lens,fstop):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.dof.use_dof=fstop>0; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; aim(o,to); c.dof.focus_distance=math.dist(loc,to); c.dof.aperture_fstop=fstop or 8; bpy.context.scene.camera=o; return o

def bun(P,c,r,e=2.7):
    # 大福的輪廓：頂部微塌、側面鼓、底部被自己的重量壓寬
    x,y,z=[P[i]-c[i] for i in range(3)]; h=z/r[2]; w=1+.10*np.clip(-h,-1,1)-.05*np.clip(h,0,1); rr=np.sqrt((x/r[0]/w)**2+(y/r[1]/w)**2); return ((rr**e+abs(h)**e)**(1/e)-1)*min(r)*.92
