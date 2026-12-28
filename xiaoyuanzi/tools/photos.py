#!/usr/bin/env python3
"""產生 photos/ 的照片和 js/tiny.js。用法：python3 tools/photos.py 原圖資料夾 去背PNG資料夾　（需要 pillow、numpy）
去背：swiftc -O tools/cut.swift -o cut && ./cut 去背資料夾 原圖…（macOS 內建功能，不用下載模型）。
住客：名稱-360／-720.avif（高度）和 .webp；聯絡簿：4:3 的 名稱-480／-900.avif 和 .webp。"""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
src, cut = Path(sys.argv[1]), Path(sys.argv[2]); root = Path(__file__).resolve().parent.parent; out = root / 'photos'; out.mkdir(exist_ok=True); T = {}
# 住客：(去背檔, 只留上面多少)，下半身會被矮牆擋住
CREW = {'boxer': ('boxer-dog', 1), 'cavalier': ('cavalier-king-charles-dog', .86), 'poodle': ('brown-puppy-looks-to-the-camera', .8), 'shepherd': ('dog-sits-on-green-grass-and-looks-at-the-camera', .8), 'cat': ('c-short', .84)}
for k, (f, keep) in CREW.items():
    m = Image.open(cut / f'{f}.png').convert('RGBA'); a = m.getchannel('A').point(lambda v: 255 if v > 250 else 0 if v < 8 else v)
    n = max(1, round(m.height / 700)); a = a.filter(ImageFilter.MinFilter(2 * n + 1)).filter(ImageFilter.GaussianBlur(n * .6)); m.putalpha(a)   # 往內縮一點，去掉原本背景的邊
    m = m.crop(m.getchannel('A').getbbox()); m = m.crop((0, 0, m.width, round(m.height * keep)))
    for h in (720, 360):
        z = m.resize((round(m.width * h / m.height), h), Image.LANCZOS); z.save(out / f'{k}-{h}.avif', quality=52, speed=4)
    z.save(out / f'{k}.webp', quality=74, method=6); T[k] = [z.width, z.height]
# 聯絡簿：(原圖, 橫向重心, 縱向重心)
PIC = {'disc': ('dog-fetching-disc', .42, .5), 'rest': ('dog-resting-its-head-on-the-ground', .4, .5), 'three': ('brown-white-dogs', .5, .5), 'nap': ('close-up-of-a-sleeping-dog-on-white-floor', .5, .5), 'french': ('french-bulldog-on-grass', .5, .5),
       'kitten': ('c-grass', .5, .5), 'catnap': ('c-sleep', .5, .5), 'sun': ('c-sun', .4, .5), 'bed': ('d-bed', .5, .5)}
for k, (f, cx, cy) in PIC.items():
    m = Image.open(src / f'{f}.jpg').convert('RGB'); w = min(m.width, m.height * 4 / 3); h = w * 3 / 4; x, y = (m.width - w) * cx, (m.height - h) * cy; m = m.crop((round(x), round(y), round(x + w), round(y + h)))
    for v in (900, 480): m.resize((v, v * 3 // 4), Image.LANCZOS).save(out / f'{k}-{v}.avif', quality=46, speed=4)
    m.resize((640, 480), Image.LANCZOS).save(out / f'{k}.webp', quality=66, method=6); b = io.BytesIO(); m.resize((16, 12), Image.LANCZOS).save(b, 'WEBP', quality=40); T[k] = base64.b64encode(b.getvalue()).decode()
(root / 'js/tiny.js').write_text('/* 照片的尺寸和模糊預覽，由 tools/photos.py 產生 */\nexport const TINY = ' + json.dumps(T, indent=0) + ';\n', 'utf-8')
print({p.name: p.stat().st_size // 1024 for p in sorted(out.glob('*.avif'))})
