#!/usr/bin/env python3
"""把 Burst 原圖裁成正方形，輸出 photos/名稱-480、-800、-1200.avif 和給舊瀏覽器的 名稱.webp（640），
另外把每張縮成極小的模糊預覽寫進 js/tiny.js；圖案 T 恤另外把圖案合成到布料上。
用法：python3 tools/photos.py 原圖資料夾 圖案PNG資料夾　（需要 pillow、numpy）
原圖檔名是「代號.jpg」、寬 2400；圖案是 tools/art/ 的 SVG 轉成透明背景的 PNG（寬 1200）。畫面會被裁成 4:5，重點要留在中間八成。"""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
src, art, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(__file__).resolve().parent.parent / 'photos'
out.mkdir(exist_ok=True)
# 名稱: (原圖, 裁切左, 上, 邊長)；真人照都從下巴以下開始裁
WALL = (405, 0, 1600)
CROP = {'tee-gray': (62, *WALL), 'tee-green': (47, *WALL), 'tee-purple': (56, *WALL), 'tee-teal': (68, *WALL), 'tee-blue': (39, *WALL),
        'ringer-white': (98, 430, 0, 1600), 'ringer-red': (102, 400, 0, 1600), 'stripe': (417, 395, 0, 1600), 'hoodie': (53, 100, 1010, 2200),
        'shirt': (332, 60, 1376, 2220), 'shell': (362, 420, 0, 1600), 'coat': (108, 0, 400, 2400), 'wide': (444, 560, 520, 1840), 'jeans': (377, 370, 0, 1600)}
PRINT = {'ride-blue': ('ride', 39), 'ride-green': ('ride', 78), 'truck-gray': ('truck', 62), 'truck-green': ('truck', 47), 'owl-purple': ('owl', 81), 'owl-blue': ('owl', 54)}

# 近看：同一張原圖的特寫（左, 上, 邊長），輸出 名稱-z-800.avif 和 名稱-z.webp
ZOOM = {'tee': (820, 420, 760), 'print': (862, 530, 660), 'ringer-white': (1000, 90, 800), 'ringer-red': (1000, 120, 800), 'stripe': (820, 170, 760), 'hoodie': (700, 1230, 1200),
        'shirt': (900, 1480, 1200), 'shell': (980, 230, 850), 'coat': (1250, 700, 1100), 'wide': (1350, 720, 1000), 'jeans': (850, 150, 900)}
def close(im, name):
    x, y, s = ZOOM.get(name) or ZOOM['tee' if name.startswith('tee') else 'print']; z = im.crop((x, y, x + s, y + s)).resize((800, 800), Image.LANCZOS)
    z.save(out / f'{name}-z-800.avif', quality=42, speed=4); z.resize((640, 640), Image.LANCZOS).save(out / f'{name}-z.webp', quality=60, method=6)

TINY = {}
def save(im, name):
    hard = name in ('jeans', 'coat')                       # 布紋很細的照片特別佔空間，壓多一點
    for w, q in ((480, 44), (800, 42), (1200, 46)): im.resize((w, w), Image.LANCZOS).save(out / f'{name}-{w}.avif', quality=q - 10 * hard, speed=4)
    im.resize((640, 640), Image.LANCZOS).save(out / f'{name}.webp', quality=68 - 16 * hard, method=6)
    b = io.BytesIO(); im.resize((16, 16), Image.LANCZOS).save(b, 'WEBP', quality=40, method=6); TINY[name] = base64.b64encode(b.getvalue()).decode()

def cut(n, x, y, s): return Image.open(src / f'{n}.jpg').convert('RGB').crop((x, y, x + s, y + s))

def printed(kind, n, w=450, cx=1192, top=570):
    im = Image.open(src / f'{n}.jpg').convert('RGB'); a = Image.open(art / f'{kind}.png').convert('RGBA')
    h = round(w * a.height / a.width); a = np.asarray(a.resize((w, h), Image.LANCZOS)).astype(float)
    x = cx - w // 2; box = (x, top, x + w, top + h)
    rgb, al = a[..., :3], a[..., 3:] / 255
    if kind == 'ride': al = al * (rgb.min(2, keepdims=True) < 235)          # 白線改成鏤空，露出衣服
    base = np.asarray(im.crop(box)).astype(float); lum = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(.8)).crop(box)).astype(float)
    shade = np.clip(1 + (lum / lum.mean() - 1) * .75, .6, 1.3)[..., None]   # 布紋和皺褶的明暗
    ink = np.clip(rgb * .93 + 6, 0, 255) * shade
    al = np.asarray(Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))).astype(float)[..., None] / 255 * .95
    im.paste(Image.fromarray(np.clip(base * (1 - al) + ink * al, 0, 255).astype('uint8')), box[:2])
    close(im, f'{kind}-{next(c for c, v in PRINT.items() if v == (kind, n)).split("-")[1]}')
    return im.crop((WALL[0], WALL[1], WALL[0] + WALL[2], WALL[1] + WALL[2]))

for k, v in CROP.items(): save(cut(*v), k); close(Image.open(src / f'{v[0]}.jpg').convert('RGB'), k)
for k, v in PRINT.items(): save(printed(*v), k)
for n in (62, 47, 56, 68, 39, 78, 81, 54, 98, 102):   # 色票用：胸口的平均色
    c = np.asarray(Image.open(src / f'{n}.jpg').convert('RGB').crop((1000, 700, 1350, 1100))).reshape(-1, 3).mean(0); print(n, '#%02x%02x%02x' % tuple(int(v) for v in c))
(out.parent / 'js/tiny.js').write_text('/* 照片載好之前先顯示的模糊預覽，由 tools/photos.py 產生 */\nexport const TINY = ' + json.dumps(TINY, indent=0) + ';\n', 'utf-8')
