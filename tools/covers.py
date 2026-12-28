#!/usr/bin/env python3
"""入口封面：產生小檔與模糊預覽，並改寫根目錄 index.html。用法：python3 tools/covers.py（需要 pillow）
原圖是 covers/名稱.webp（1440×900，也給舊瀏覽器用）。index.html 只要寫 <img src="covers/名稱.webp" alt="…">，執行後會換成完整的 <picture>；換了封面再跑一次就好。"""
import base64, io, re
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent; page = root / 'index.html'; seen = []
SIZES = '(min-width:1860px) 34vw,(min-width:1240px) 50vw,(min-width:900px) 100vw,60vw'   # 手機螢幕很細，60vw 讓它抓 720 那張就好
def pic(m):
    name, alt = m['name'], m['alt']; im = Image.open(root / f'covers/{name}.webp').convert('RGB')
    for w in (720, 1080, 1440): im.resize((w, w * 5 // 8), Image.LANCZOS).save(root / f'covers/{name}-{w}.avif', quality=50, speed=3)
    b = io.BytesIO(); im.resize((16, 10), Image.LANCZOS).save(b, 'WEBP', quality=40); blur = base64.b64encode(b.getvalue()).decode()
    how = ' loading="lazy"' if len(seen) > 1 else ' fetchpriority="high"'; seen.append(name)   # 前兩張一打開就看得到，不能 lazy，否則會排在字型後面
    srcset = ','.join(f'covers/{name}-{w}.avif {w}w' for w in (720, 1080, 1440))
    return (f'<picture><source type="image/avif" srcset="{srcset}" sizes="{SIZES}">'
            f'<img src="covers/{name}.webp" width="1440" height="900" decoding="async"{how} style="background:url(data:image/webp;base64,{blur}) 50% 0/cover" alt="{alt}"></picture>')
html = page.read_text('utf-8')
html = re.sub(r'(?:<picture><source [^>]*>)?<img [^>]*?src="covers/(?P<name>[\w-]+)\.webp"[^>]*?alt="(?P<alt>[^"]*)"[^>]*>(?:</picture>)?', pic, html)
page.write_text(html, 'utf-8'); print(len(seen), '張', {p.name: p.stat().st_size // 1024 for p in sorted((root / 'covers').iterdir())})
