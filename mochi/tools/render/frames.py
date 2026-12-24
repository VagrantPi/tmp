# 算「連續畫面」：python frames.py <tear|soak|steam|pound|wrap|powder> <輸出資料夾> <寬> <取樣> <all 或 0,10,31> [d|m|dm]
# 已存在的畫面會跳過，所以中斷後重跑同一行指令就會接續。
import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); T=time.time(); from kit import *
from mathutils import Euler,Matrix
shot,OUT,W,spp,WANT=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True); s=setup(W,int(W*.625),spp,'')
def obj(n,m): o=bpy.data.objects.new(n,m); bpy.context.collection.objects.link(o); return o
def put(o,p): bpy.context.view_layer.update(); M=np.array(o.matrix_world); return p@M[:3,:3].T+M[:3,3]
def skin(P,sd,r=(1.02,.98,.56),wr=1.):
    P0=P; P=np.stack([P[0],P[1],np.where(P[2]<.47,.47+(P[2]-.47)*.74,P[2])]); F=bun(P,(0,0,.47),(r[0]*1.04,r[1]*1.04,r[2]*.98),2.35); P=P0; F=smax(F,-(P[2]-.0),.09); a=np.arctan2(P[1],P[0]); low=np.clip(1-P[2]/.55,0,1); up=np.clip(P[2]/.8,0,1)
    A=np.stack([np.cos(a)*1.4,np.sin(a)*1.4,P[2]*.12]); rid=lambda f,k:np.exp(-(noise(A,f,sd+k)/.22)**2)   # 收口時擠出來的直向細褶
    return F+noise(P,.16,sd)*.045+noise(P,.45,sd+1)*.024+noise(P,1.5,sd+2)*.0045+wr*(low*(rid(.8,3)*.016+rid(1.7,4)*.010)+up*np.exp(-(noise(P,.30,sd+5)/.13)**2)*.024)
def lathe(n,prof,mt,seg=128,z=0):
    v=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),h+z) for r,h in prof for i in range(seg)]; k=len(prof)
    f=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(k-1) for i in range(seg)]; m=bpy.data.meshes.new(n); m.from_pydata(v,[],f); m.materials.append(mt); m.shade_smooth(); o=obj(n,m); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=.6; return o
def wood(name,a,b_,axis=2,ring=5.,rough=.55,stretch=9.):
    m,n,b=mat(name); L=n.links.new; c=N(n,'ShaderNodeTexCoord'); mp=N(n,'ShaderNodeMapping'); sc=[1,1,1]; sc[axis]=1/stretch; mp.inputs['Scale'].default_value=sc; L(c.outputs['Object'],mp.inputs[0])
    d=N(n,'ShaderNodeTexNoise',Scale=2.2,Detail=5.); L(mp.outputs[0],d.inputs['Vector']); w=N(n,'ShaderNodeTexNoise',Scale=ring*5,Detail=10.,Roughness=.72,Distortion=.6); L(mp.outputs[0],w.inputs['Vector'])
    x=N(n,'ShaderNodeMath',operation='MULTIPLY_ADD'); L(d.outputs[0],x.inputs[0]); x.inputs[1].default_value=.7; q=N(n,'ShaderNodeMath',operation='MULTIPLY'); L(w.outputs[0],q.inputs[0]); q.inputs[1].default_value=.6; L(q.outputs[0],x.inputs[2])
    r=N(n,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.42; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].position=.86; r.color_ramp.elements[1].color=(*b_,1); L(x.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    u=N(n,'ShaderNodeBump',Strength=.35,Distance=.02); L(w.outputs[0],u.inputs['Height']); L(u.outputs[0],b.inputs['Normal']); return m
def ricemat(wet):
    m,n,b=mat('rice'); L=n.links.new; i=N(n,'ShaderNodeObjectInfo'); r=N(n,'ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.70,.66,.56,1); r.color_ramp.elements[1].color=(.93,.915,.87,1); L(i.outputs['Random'],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value=1; b.inputs['Subsurface Radius'].default_value=(1,.8,.6); b.inputs['Subsurface Scale'].default_value=.07; b.inputs['Roughness'].default_value=.22 if wet else .4; b.inputs['Coat Weight'].default_value=.35*wet; b.inputs['Coat Roughness'].default_value=.1; return m
def rice(P_,mt,L_=.088,fat=.50,pitch=.45):
    me=[]
    for k in range(6):
        seg,rg=14,9; v=[];
        for j in range(rg+1):
            t=math.pi*j/rg; 
            for i in range(seg):
                a=2*math.pi*i/seg; x=-math.cos(t); rr=math.sin(t)**.85*fat*(1+.10*x*(1 if k%2 else -1)); v.append((x*L_,rr*math.cos(a)*L_*(1.05+.04*k),rr*math.sin(a)*L_*.86+(.05*L_*x*x)))
        f=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(rg) for i in range(seg)]; m=bpy.data.meshes.new('g'); m.from_pydata(v,[],f); m.materials.append(mt); m.shade_smooth(); me.append(m)
    for p in P_:
        o=obj('r',me[rng.integers(6)]); o.location=p[:3]; o.rotation_euler=(rng.uniform(0,6.28),rng.normal(0,pitch),rng.uniform(0,6.28)); o.scale=(rng.uniform(.86,1.12),)*3
def scatter(R,gap,h,layers,step):
    out=[]
    for k in range(layers):
        pts={}; n=int(5*R*R*3.14/gap/gap); q=rng.uniform(-R,R,(n,2)); q=q[np.hypot(*q.T)<R]
        for x,y in q:
            c=(int(x//gap),int(y//gap))
            if all(math.hypot(x-a,y-b)>gap for i in(-1,0,1) for j in(-1,0,1) for a,b in pts.get((c[0]+i,c[1]+j),())): pts.setdefault(c,[]).append((x,y)); out.append((x,y,h(x,y)-k*step+rng.normal(0,.018)))
    return out
def stage(col,rough=.85):
    m,n,b=mat('paper'); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; t=N(n,'ShaderNodeTexNoise',Scale=90.,Detail=8.); u=N(n,'ShaderNodeBump',Strength=.10,Distance=.01); n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal'])
    ys=[-14]+[6+3*math.sin(i/12*math.pi/2) for i in range(13)]+[9.2]; zs=[0]+[3-3*math.cos(i/12*math.pi/2) for i in range(13)]+[18]; v=[(sx,yy,zz) for yy,zz in zip(ys,zs) for sx in (-24,24)]; mm=bpy.data.meshes.new('bg'); mm.from_pydata(v,[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(ys)-1)]); mm.materials.append(m); mm.shade_smooth(); return obj('bg',mm)
def lit(k=1.,amb=.16,tint=(1,.92,.90),wash=900):
    area((-5.4,1.2,4.8),(0,0,.3),(2.3,2.8),1080*k,(1,.955,.89)); area((-2,-7,11),(1,9,2.5),(7,7),wash,(1,.98,.96)); area((4.6,-2.8,2.4),(0,0,.4),(3,3),32*k,tint); w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*tint,1); b.inputs[1].default_value=amb
def view(loc,to,lens,f,shift=-.14): cam(loc,to,lens,f).data.shift_x=shift
PN=lambda:simple('peanut',(.46,.255,.10),.5,.3,.45,14.,.15); NUT=lambda:simple('nut',(.68,.47,.25),.42,.35,.30,26.,.10); PDK=lambda:simple('pd',(.24,.105,.035),.45,.2,.4,20.,.3); PW=lambda:simple('powder',(.93,.91,.87),.95,.3,.05)
def dusting(o,n,mt,sz=.0042,cond=lambda c,q:np.clip(q[:,2]+.35,0,1)): p,_=on_surface(o,n,cond); return crumbs('d',put(o,p),rng.lognormal(math.log(sz),.5,n),mt)
def floor_dust(cx,cy,n,mt,r0,sp,sz=.0045): a=rng.uniform(0,6.28,n); r=r0+np.abs(rng.normal(0,sp,n)); crumbs('fd',np.stack([cx+r*np.cos(a),cy+r*np.sin(a),np.full(n,.003)],1),rng.lognormal(math.log(sz),.55,n),mt)
B3=((-1.35,-1.35,-.04),(1.35,1.35,1.3))


import os
WHICH=sys.argv[6] if len(sys.argv)>6 else 'dm'
COUNT=dict(tear=30,soak=32,steam=32,pound=24,wrap=36,powder=36)[shot]
s.render.use_persistent_data=True; s.cycles.seed=3
CAMS={}
def views(loc,to,lens,f,shift,mlens=None,mx=0,my=-.2,mloc=None):
    view(loc,to,lens,f,shift); CAMS['d']=(s.camera,W,int(W*.625))
    if mlens: view(mloc or loc,to,mlens,f,mx); s.camera.data.shift_y=my; CAMS['m']=(s.camera,int(W*.5625),W)
class Bits:
    """位置固定的碎粒：每一格只搬動或隱藏，不重新產生，捲動時才不會閃"""
    tri=np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]])
    def __init__(b,size,mt):
        k=len(size); base=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float); q=rng.normal(size=(k,4)); q/=np.linalg.norm(q,axis=1,keepdims=True); w,x,y,z=q.T
        M=np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],1).reshape(k,3,3)
        b.v=np.einsum('kij,knj->kni',M,base[None]*(1+rng.uniform(-.45,.45,(k,6,1)))*rng.uniform(.6,1.4,(k,1,3)))*np.asarray(size).reshape(-1,1,1); b.mt=mt; b.o=None
    def show(b,P,keep=None,sub=0):
        kill(b.o); keep=np.ones(len(P),bool) if keep is None else keep; v=(b.v[keep]+P[keep][:,None]).reshape(-1,3).astype(np.float32); k=int(keep.sum())
        if not k: b.o=None; return
        f=(b.tri[None]+6*np.arange(k)[:,None,None]).reshape(-1).astype(np.int32); m=bpy.data.meshes.new('b'); m.vertices.add(len(v)); m.vertices.foreach_set('co',v.ravel()); m.loops.add(len(f)); m.loops.foreach_set('vertex_index',f); m.polygons.add(len(f)//3); m.polygons.foreach_set('loop_start',np.arange(0,len(f),3,dtype=np.int32)); m.update(calc_edges=True); m.materials.append(b.mt); m.shade_smooth(); b.o=obj('b',m)
        if sub: q=b.o.modifiers.new('b','SUBSURF'); q.levels=q.render_levels=sub
def kill(o):
    if o is not None: m=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
ease=lambda t:t*t*(3-2*t)
sizes=lambda n,sz,sp=.5:rng.lognormal(math.log(sz),sp,n)
live={}
def swap(k,o): kill(live.get(k)); live[k]=o

if shot=='tear':   # 首屏同一顆麻糬，t=0 完整、t=1 拉開；透明底
    fl=stage((.80,.40,.44)); fl.is_shadow_catcher=True; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
    G3=grid((-2.1,-1.3,-.04),(2.1,1.3,1.25),330); D=dough(.62); PNm,NUm,PDm=PN(),NUT(),PDK()
    ropes=[(rng.uniform(.12,2.2),rng.uniform(.88,1.),rng.uniform(.9,1.02),rng.uniform(.010,.034),rng.uniform(.05,.22)) for _ in range(15)]
    P,lo,st=grid(*B3,230); o0=mesh('m0',skin(P,1),lo,st,D); dp,_=on_surface(o0,15000,lambda c,q:np.clip(q[:,2]+.35,0,1)); kill(o0); dust=Bits(sizes(15000,.0042),PW())
    k=900000; vp=np.stack([rng.uniform(-.75,.95,k),rng.uniform(-.92,.92,k),rng.uniform(.08,.96,k)],1); inn=lambda X,y,z:ell((X,y,z),(0,0,.52),(.84,.80,.37))
    ok=inn(np.maximum(vp[:,0],0),vp[:,1],vp[:,2])<-.02; vp=vp[ok]; k=len(vp); vs=rng.choice([-1,1],k); cls=rng.choice(5,k,p=[.62,.075,.065,.008,.232]); VB=[Bits(sizes(int((cls==i).sum()),z,.32),mt) for i,(z,mt) in enumerate(((.012,PNm),(.030,NUm),(.021,PDm),(.052,NUm),(.011,NUm)))]
    vE=np.stack([vs*3.,vp[:,1],vp[:,2]])[:,:,None]; vn=(noise(vE,.55,11)*.09+noise(vE,1.4,12)*.03)[:,0]
    k=150; tp=np.stack([rng.normal(0,.34,k),rng.normal(-.35,.5,k),np.full(k,.014)],1); tb=Bits(sizes(k,.021),NUm); floor_dust(0,0,5000,PW(),.98,.30)
    lit(1.15,.34,(1,.92,.90),500); views((.1,-7.4,3.3),(0,0,.42),58,2.4,0)
    def frame(t):
        w=t; g0=.62*w; sl=.50*min(1,w*1.5); on=min(1,w*7); P,lo,st=G3; x,y,z=P; ax=np.abs(x); sx=np.where(x<0,-1,1); E=np.stack([sx*3.,y,z]); gy=g0-sl*y-.02*on
        X=sx*np.maximum(ax-g0,0); Q=np.stack([X,y,z]); body=skin(Q,1); F=body
        if w>0:
            inner=inn(X,y,z)+noise(P,.9,7)*.03; cut=ax-gy-on*(noise(E,.55,11)*.09+noise(E,1.4,12)*.03)+.35*(1-on); lip=.16*on*np.clip(1-np.abs(body+.09)/.14,0,1); shell=smax(smax(body,-(cut+lip),.05),-inner,.04); F=shell; q=np.clip(ax/np.maximum(gy+.06,.12),0,1); fat=1+2.6*(1-w)**2; dw=np.clip(ax-gy+.03,0,1)
            for a,ry,rz,th,sag in ropes:
                yy=.95*math.cos(a)*ry; zz=.42+.42*math.sin(a)*rz; F=smin(F,np.maximum(np.hypot(y-yy*(.86+.14*q**2),z-zz+sag*w*(1-q*q))-(th*fat+.12*q**5)+dw*1.4,ax-gy-.2)*.7,.07)
            web=np.maximum(abs(z-(.90-.20*w*(1-q*q)+.05*noise(P,.5,21)))-(.012*fat+.05*q**3)+dw*.9,np.maximum(abs(y+.05+.2*noise(P,.3,22))-(.14+.34*q**2)*fat,ax-gy-.2)); F=smin(F,web*.7,.06)
            F=smin(F,body+.035+dw*.5+(1-on)*0,.02) if w<.02 else F
            F=smax(F,-(z-.004),.03); swap('f',mesh('f',smax(inner+.015,-(cut-.03),.04),lo,st,PNm))
            wx=vs*(g0+vp[:,0]); c=np.abs(wx)-(g0-sl*vp[:,1]-.02*on)+.35*(1-on)-on*vn; face=(c>.0)&(c<.07)&(vs*wx>.01)
            for i,b in enumerate(VB): j=cls==i; b.show(np.stack([wx[j],vp[j,1],vp[j,2]],1),face[j])
            tb.show(tp,np.linalg.norm(tp[:,:2]/[1,1.4],axis=1)<w*1.1-.1)
        else:
            swap('f',None); [b.show(np.zeros((len(b.v),3)),np.zeros(len(b.v),bool)) for b in VB+[tb]]
        swap('m',mesh('m',F,lo,st,D)); sd=np.where(dp[:,0]<0,-1,1); wx=dp[:,0]+sd*g0; dust.show(np.stack([wx,dp[:,1],dp[:,2]],1),(np.abs(wx)-(g0-sl*dp[:,1])>.12*on) if w>0 else None)
elif shot=='soak':  # 水位升起、淹過米，漣漪往外走
    stage((.50,.63,.62)); cer=simple('cer',(.10,.23,.23),.16,0,.12,3.,.6)
    lathe('bowl',[(.0,.0),(1.2,.0),(1.3,.10),(2.35,.75),(2.75,1.42),(2.86,1.46),(2.90,1.38),(2.52,.66),(1.35,.02)][::1] and [(0,.16),(1.15,.17),(2.2,.72),(2.66,1.44),(2.76,1.50),(2.85,1.43),(2.42,.62),(1.45,.0),(0,.0)],cer)
    h=lambda x,y:.74+.10*math.exp(-(x*x+y*y)/2)-.05*math.sin(x*1.3+1)*math.cos(y*1.7); rice(scatter(2.18,.125,h,4,.085),ricemat(0))

    wm,nt,b=mat('water'); b.inputs['Base Color'].default_value=(.93,.98,.97,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.33; b.inputs['Roughness'].default_value=.0
    L=nt.links.new; tr=N(nt,'ShaderNodeBsdfTransparent'); lp=N(nt,'ShaderNodeLightPath'); mx=N(nt,'ShaderNodeMixShader'); L(lp.outputs['Is Shadow Ray'],mx.inputs[0]); L(b.outputs[0],mx.inputs[1]); L(tr.outputs[0],mx.inputs[2]); L(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
    rice([(-3.3+rng.normal(0,.5),-1.6+rng.normal(0,.3),.045) for _ in range(16)],ricemat(0),pitch=.05); lit(1.1,.22,(.93,1,1)); bl=area((-1.2,5.4,4.6),(0,0,1.2),(2.6,1.3),260,(1,1,1)); bl.visible_camera=False
    views((.2,-9.6,6.6),(0,0,.85),50,2.8,-.235,40,.0,-.17)
    def frame(t):
        lv=.66+.62*ease(min(1,t*1.25)); Rw=float(np.interp(lv,[.17,.72,1.44],[1.17,2.22,2.68]))+.01; nr,na=130,200; v=[(0,0,lv)]; amp=.030*(1.25-.5*t); rr=np.linspace(0,Rw,nr)[1:]; an=np.linspace(0,2*math.pi,na,endpoint=False); X=rr[:,None]*np.cos(an); Y=rr[:,None]*np.sin(an); d=np.hypot(X-.5,Y+.6)
        Z=lv+amp*np.sin(d*9-t*15)*np.exp(-d*.6)+.006*np.sin(X*3+Y*2+t*5); v+=np.stack([X,Y,Z],-1).reshape(-1,3).tolist(); f=[(0,1+j,1+(j+1)%na) for j in range(na)]+[(1+i*na+j,1+(i+1)*na+j,1+(i+1)*na+(j+1)%na,1+i*na+(j+1)%na) for i in range(nr-2) for j in range(na)]
        me=bpy.data.meshes.new('w'); me.from_pydata(v,[],f); me.materials.append(wm); me.shade_smooth(); swap('w',obj('w',me))
elif shot=='steam':  # 蒸氣慢慢冒出來、往上飄
    stage((.80,.40,.44)); w=wood('w',(.36,.19,.085),(.72,.50,.28),2,4.,.6); w2=wood('w2',(.23,.12,.05),(.50,.31,.15),2,5.,.6)
    lathe('tub',[(0,.0),(2.35,.0),(2.42,1.55),(2.20,1.60),(2.16,.3),(0,.3)],w)
    for z in (.30,1.12): lathe('hoop',[(2.40,z),(2.50,z),(2.50,z+.16),(2.41,z+.16)],w2)
    h=lambda x,y:1.36+.52*max(0,1-(x*x+y*y)/4.4)**.8+.05*math.sin(x*2.1)*math.cos(y*2.6); rice(scatter(2.12,.128,h,4,.08),ricemat(1),.092,.56,.6)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.2,3.5)); q=bpy.context.object; q.scale=(4.6,3.6,4.0); m=bpy.data.materials.new('st'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); L=n.links.new; vo=N(n,'ShaderNodeVolumePrincipled',Anisotropy=.35); vo.inputs['Color'].default_value=(1,1,1,1)
    c=N(n,'ShaderNodeTexCoord'); mp=N(n,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.42); L(c.outputs['Object'],mp.inputs[0]); t=N(n,'ShaderNodeTexNoise',Scale=2.3,Detail=5.,Roughness=.55,Distortion=1.4); L(mp.outputs[0],t.inputs['Vector'])
    r=N(n,'ShaderNodeMapRange'); r.inputs[1].default_value=.50; r.inputs[2].default_value=.80; r.inputs[4].default_value=1.; L(t.outputs[0],r.inputs[0]); sp=N(n,'ShaderNodeSeparateXYZ'); L(c.outputs['Object'],sp.inputs[0])
    fz=N(n,'ShaderNodeMapRange'); fz.inputs[1].default_value=.48; fz.inputs[2].default_value=-.40; L(sp.outputs[2],fz.inputs[0]); ln=N(n,'ShaderNodeVectorMath',operation='LENGTH'); fl=N(n,'ShaderNodeVectorMath',operation='MULTIPLY'); fl.inputs[1].default_value=(1,1,0); L(c.outputs['Object'],fl.inputs[0]); L(fl.outputs[0],ln.inputs[0]); fr=N(n,'ShaderNodeMapRange'); fr.inputs[1].default_value=.46; fr.inputs[2].default_value=.15; L(ln.outputs['Value'],fr.inputs[0])
    a=N(n,'ShaderNodeMath',operation='MULTIPLY'); L(r.outputs[0],a.inputs[0]); L(fz.outputs[0],a.inputs[1]); d=N(n,'ShaderNodeMath',operation='MULTIPLY'); L(a.outputs[0],d.inputs[0]); L(fr.outputs[0],d.inputs[1]); e=N(n,'ShaderNodeMath',operation='MULTIPLY'); L(d.outputs[0],e.inputs[0]); e.inputs[1].default_value=3.4; L(e.outputs[0],vo.inputs['Density']); L(vo.outputs[0],N(n,'ShaderNodeOutputMaterial').inputs['Volume']); q.data.materials.append(m); s.cycles.volume_bounces=1

    t.noise_dimensions='4D'; lit(1.15,.16); views((.2,-10.9,5.4),(0,0,1.95),52,2.8,-.185,40,.0,-.13)
    def frame(k): mp.inputs['Location'].default_value=(0,0,-.55*k); t.inputs['W'].default_value=.5*k; e.inputs[1].default_value=3.8*ease(min(1,.12+k*1.5))
elif shot=='pound':  # t=0 壓到底，t=1 提到最高；網頁來回播放就是搗一下
    stage((.115,.014,.026),.7); w=wood('w',(.13,.062,.028),(.42,.235,.115),2,3.,.55); w2=wood('w2',(.40,.22,.10),(.74,.52,.30),2,4.,.5)
    lathe('mortar',[(0,.0),(1.9,.0),(2.35,.55),(2.62,1.55),(2.55,1.66),(2.22,1.64),(1.95,.98),(1.2,.55),(0,.45)],w)
    from scipy.interpolate import PchipInterpolator as PI; pf=np.array([(0,1.98),(.34,1.99),(.47,2.04),(.54,2.16),(.57,2.4),(.58,3.3),(.56,3.5),(.50,3.72),(.42,3.92),(.36,4.12),(.33,4.4),(.32,9)]); u=np.r_[0,np.cumsum(np.hypot(*np.diff(pf,axis=0).T))]; uu=np.unique(np.r_[np.linspace(0,u[-2],90),u[-1]]); lathe('pestle',list(zip(PI(u,pf[:,0])(uu),PI(u,pf[:,1])(uu))),w2)

    pes=bpy.data.objects[bpy.data.objects.find('pestle')]; G3=grid((-2.3,-2.3,.45),(2.3,2.3,2.75),200); D=dough(.0); b=D.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.45; b.inputs['Coat Roughness'].default_value=.16
    lit(1.25,.12,(1,.85,.82),700); views((.2,-10.2,5.4),(0,0,1.75),48,3.2,-.225,37,.0,-.13)
    def frame(k):
        zb=1.12+1.33*k; pes.location.z=zb-1.98; up=float(np.clip((zb-1.40)/.5,0,1)); P,lo,st=G3; x,y,z=P; r=np.hypot(x,y); bowl=r-(1.25+1.05*np.clip((z-.5)/1.1,0,1)**.55); pr=float(np.clip((1.62-zb)/.5,0,1))
        top=z-(1.28+.16*np.cos(r*1.6)*(1-pr)+pr*(.20*np.exp(-((r-.92)/.34)**2)-.20*np.exp(-(r/.62)**4))+noise(P,.20,3)*.13+noise(P,.50,4)*.05-np.exp(-(noise(P,.26,9)/.16)**2)*.07); F=smax(top,bowl,.25)
        if up>0:
            hi=zb+.08; tt=np.clip((z-1.2)/(hi-1.2),0,1); st_=max(0,(zb-1.98)/.47); sec=abs(z-(1.16+hi)/2)-(hi-1.16)/2; neck=r-(.50-(.21+.13*st_)*(4*tt*(1-tt))**.8+.35*(1-tt)**3)+noise(P,.7,6)*.03; F=smin(F,smax(neck,sec,.05)*.8,.10+.28*up)
            for a,l in ((.6,.30),(2.4,.25),(3.9,.33),(5.2,.27)):
                cx,cy=np.cos(a)*(.40+.35*(1-tt)),np.sin(a)*(.40+.35*(1-tt)); F=smin(F,np.maximum(np.hypot(x-cx,y-cy)-((.022-.008*st_)*up+.10*(2*tt-1)**4*up),sec),.10)
        swap('d',mesh('d',F+noise(P,1.6,8)*.004,lo,st,D))
elif shot=='wrap':  # 米皮由下往上包，最後收口
    stage((.60,.31,.075)); G3=grid((-1.35,-1.35,-.03),(1.35,1.35,1.85),230); D=dough(.62); PNm=PN(); NUm=NUT()
    P,lo,st=grid((-.9,-.9,.1),(.9,.9,1.6),150); G=ell(P,(0,0,.84),(.68,.66,.58))+noise(P,.9,7)*.025+noise(P,2.4,8)*.013; g=mesh('f',G,lo,st,PNm)
    for k,sz,mt in ((9000,.013,PNm),(800,.034,NUm),(700,.024,PDK()),(110,.055,NUm),(2500,.012,NUm)): p,_=on_surface(g,k); crumbs('c',p,sizes(k,sz,.32),mt)
    floor_dust(0,0,14000,PW(),.80,.62); k=70; crumbs('t',np.stack([rng.normal(.6,.9,k),rng.normal(-1.9,.35,k),np.full(k,.015)],1),sizes(k,.022),NUm); lit(1.05,.17,(1,.94,.84)); views((.2,-8.0,4.9),(0,0,.66),62,2.6,-.185,70,.0,-.16)
    ang=rng.uniform(0,6.28,9000); hz=rng.uniform(.05,1.5,9000); dust=Bits(sizes(9000,.0044),PW())
    def frame(k):
        P,lo,st=G3; x,y,z=P; r=np.hypot(x,y); a=np.arctan2(y,x); A=np.stack([np.cos(a)*1.1,np.sin(a)*1.1,z*.15]); open_=1-k; soft=noise(A,.45,3)*.15*(1-k*.6)+noise(A,1.1,4)*.035
        rim=.42+1.42*k**1.15+.22*y*(1-k*.7)+soft; near=np.clip(1-(rim-z)/.55,0,1); fl=1+(.30*open_**1.3+.02)*near**2*(1+.5*noise(A,.7,6)); Q=np.stack([x/fl,y/fl,z]); D0=ell(Q,(0,0,.84),(.79,.77,.71))+noise(P,.35,2)*.018
        th=.095-.030*near; F=abs(D0-.03)-th; F=smax(F,(z-rim)*.8,.15); base=smax(ell(P,(0,0,.24+.12*k),(.90,.88,.36+.30*k)),-z,.05); F=smin(F,smax(base,-(D0+.02),.05),.30+.25*k)
        F=F+noise(P,.45,4)*.014+np.exp(-(noise(A,.9,5)/.2)**2)*np.clip(z-.3,0,1)*.05; F=smax(F,-(z-.005),.03); swap('s',mesh('s',F,lo,st,D))
        o=live['s']; m=o.data; c=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',c); c=c.reshape(-1,3); from scipy.spatial import cKDTree
        tr=np.stack([np.cos(ang)*1.3,np.sin(ang)*1.3,hz],1); d,i=cKDTree(c).query(tr); dust.show(c[i],np.abs(c[i][:,2]-hz)<.25)
elif shot=='powder':  # 花生粉落下，慢慢把麻糬裹滿
    stage((.80,.79,.77)); w=wood('w',(.30,.16,.07),(.62,.41,.22),0,4.,.55); lathe('tray',[(0,.0),(2.5,.0),(2.62,.30),(2.50,.32),(2.40,.12),(0,.12)],w); KN=simple('kin',(.60,.385,.17),.95,.2,.22,30.); K2=simple('k2',(.42,.24,.09),.8,.2,.3,30.)
    P,lo,st=grid((-2.45,-2.45,.05),(2.45,2.45,.62),240); x,y,z=P; r=np.hypot(x,y); hh=.22+.16*np.exp(-((r-1.25)/.42)**2)+noise(P*np.array([1,1,0])[:,None,None,None],.35,2)*.045+noise(P*np.array([1,1,0])[:,None,None,None],1.2,3)*.018; H=mesh('heap',smax(z-hh*np.clip((2.42-r)/.5,0,1)**.5-.02,r-2.36,.05),lo,st,KN)
    p,_=on_surface(H,60000,lambda c,q:np.clip(q[:,2],0,1)*(c[:,2]>.13)); crumbs('h1',p,rng.lognormal(math.log(.0085),.5,60000),KN); crumbs('h2',p[:5000]+.004,rng.lognormal(math.log(.013),.45,5000),K2)
    P,lo,st=grid(*B3,230); o=mesh('m',skin(P,1),lo,st,dough(.5)); o.location=(0,0,.17); o.rotation_euler[2]=.5

    n1=170000; p,q=on_surface(o,n1); p=put(o,p); rank=np.clip((noise(p.T[:,:,None],.42,9)[:,0]*.30-(p[:,2]-.17-.80)*1.6+.25)*2.2,-3,9); thr=rng.uniform(0,1,n1); kb=Bits(np.where(rng.random(n1)<.93,sizes(n1,.0085,.45),sizes(n1,.013,.45)),KN)
    k=3600; fx=rng.normal(0,1,k); fy=rng.normal(0,.3,k); fz=rng.uniform(0,3.6,k); sp=rng.uniform(.85,1.2,k); fb=Bits(sizes(k,.0095),KN); lit(.86,.22,(1,.98,.95)); views((.2,-9.4,4.7),(0,0,.75),52,2.8,-.225,42,.0,-.15)
    def frame(t):
        kb.show(p,(rank-.55+3.0*ease(t)>thr)); z=1.1+(fz-t*7.*sp)%3.6; on=fz/3.6<min(1,t*5+.25)*min(1,(1.04-t)*6); fb.show(np.stack([fx*(.30+.06*z),fy,z],1),on)
print(shot,'建模',round(time.time()-T,1),flush=True); os.makedirs(OUT,exist_ok=True)
for i in (range(COUNT) if WANT=='all' else [int(a) for a in WANT.split(',')]):
    todo=[k for k in CAMS if k in WHICH and not os.path.exists(f'{OUT}/{shot}-{k}-{i:03d}.png')]
    if not todo: continue
    T=time.time(); frame(i/(COUNT-1)); a=time.time()-T
    for k in todo:
        s.camera,s.render.resolution_x,s.render.resolution_y=CAMS[k]; s.render.filepath=f'{OUT}/.{shot}-{k}-{i:03d}.png'; bpy.ops.render.render(write_still=True); os.replace(s.render.filepath,f'{OUT}/{shot}-{k}-{i:03d}.png')
    print(shot,i,'建模',round(a,1),'共',round(time.time()-T,1),flush=True)
