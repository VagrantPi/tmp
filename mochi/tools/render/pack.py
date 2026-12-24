# 把算好的 PNG 壓成網站用的 WebP：python pack.py <來源資料夾> <輸出資料夾>
import sys,os,glob,re; import numpy as np; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
SRC,OUT=sys.argv[1],sys.argv[2]; INK=(90,23,40)   # 首屏影子的顏色，和文字同色
def hero(im):
    q=np.asarray(im.convert('RGBA')).astype(float).copy(); h,w=q.shape[:2]; solid=q[...,3]>=250
    q[solid,:3]=255*(np.clip(q[solid,:3]*(1.03,1.015,1.0)/255,0,1)**.86); soft=~solid; q[soft,:3]=np.maximum(q[soft,:3],INK); q[soft,3]*=.60
    x=np.minimum(np.arange(w),w-1-np.arange(w))/(w*.11); y=np.minimum(np.arange(h),h-1-np.arange(h))/(h*.10); f=np.clip(np.minimum(x[None],y[:,None]),0,1); f=f*f*(3-2*f); q[...,3]=np.where(solid,q[...,3],q[...,3]*f)
    return Image.fromarray(q.clip(0,255).astype('uint8'),'RGBA')
def one(p):
    shot,side,i=re.match(r'(\w+)-([dm])-(\d+)\.png',os.path.basename(p)).groups(); im=Image.open(p); d=f'{OUT}/{shot}' if shot=='tear' else f'{OUT}/{shot}-{side}'; os.makedirs(d,exist_ok=True)
    if shot=='tear': hero(im).save(f'{d}/{i}.webp',quality=80,alpha_quality=80,method=6)
    else:
        im=im.convert('RGB'); im=im.resize((810,1440),Image.LANCZOS) if side=='m' else im; im.save(f'{d}/{i}.webp',quality=76,method=6)
with ThreadPoolExecutor(4) as e: n=len(list(e.map(one,sorted(glob.glob(SRC+'/[a-z]*.png')))))
for d in sorted(os.listdir(OUT)): f=os.listdir(f'{OUT}/{d}'); print(d,len(f),'張',round(sum(os.path.getsize(f'{OUT}/{d}/{x}') for x in f)/1e6,1),'MB')
