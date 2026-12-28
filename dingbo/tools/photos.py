#!/usr/bin/env python3
"""由 photos/名稱-l.webp（900×900 去背大圖）產生 名稱.avif（480，菜單和桌面）、名稱-l.avif（看大圖）和 js/tiny.js（模糊預覽）。
用法：python3 dingbo/tools/photos.py（需要 pillow）。換照片後執行一次；沒跑也看得到照片，只是檔案比較大。"""
import base64, io, json
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent; T = {}
for f in sorted((root / 'photos').glob('*-l.webp')):
    k = f.stem[:-2]; m = Image.open(f).convert('RGBA')
    m.save(root / f'photos/{k}-l.avif', quality=55, speed=3)
    m.convert('RGBa').resize((480, 480), Image.LANCZOS).convert('RGBA').save(root / f'photos/{k}.avif', quality=50, speed=3)
    b = io.BytesIO(); m.convert('RGBa').resize((16, 16), Image.LANCZOS).convert('RGBA').save(b, 'WEBP', quality=40); T[k] = base64.b64encode(b.getvalue()).decode()
(root / 'js/tiny.js').write_text('/* 照片的模糊預覽，由 tools/photos.py 產生 */\nexport const TINY = ' + json.dumps(T, indent=0) + ';\n', 'utf-8')
print({p.name: p.stat().st_size // 1024 for p in sorted((root / 'photos').iterdir())}, (root / 'js/tiny.js').stat().st_size)
