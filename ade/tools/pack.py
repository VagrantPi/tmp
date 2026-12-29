#!/usr/bin/env python3
"""把算好的 PNG 壓成網站用的圖：python3 tools/pack.py [PNG 資料夾]　（需要 pillow 11.3 以上）
每張出 1440、800 和 320 三種寬度的 AVIF，320 是網路慢時先墊著的簡圖；不給資料夾就只補 320。另外切出選項用的小圖。已經壓過而且比較新的會跳過。"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
src = Path(sys.argv[1]) if len(sys.argv) > 1 else None; out = Path(__file__).resolve().parent.parent / 'rooms'; out.mkdir(exist_ok=True)
def one(p):
    a, b = out / f'{p.stem}-1440.avif', out / f'{p.stem}-800.avif'
    if b.exists() and b.stat().st_mtime > p.stat().st_mtime: return
    m = Image.open(p).convert('RGB'); m.resize((1440, 1152), Image.LANCZOS).save(a, quality=62, speed=5); m.resize((800, 640), Image.LANCZOS).save(b, quality=60, speed=5)
def small(p):
    s = p.with_name(p.name.replace('-1440', '-320'))
    if not s.exists() or s.stat().st_mtime < p.stat().st_mtime: Image.open(p).convert('RGB').resize((320, 256), Image.LANCZOS).save(s, quality=45, speed=3)
P = [p for p in sorted(src.glob('*.png')) if '.part' not in p.name] if src else []
with ThreadPoolExecutor(3) as e: list(e.map(one, P)); list(e.map(small, sorted(out.glob('*-1440.avif'))))
if not src: sys.exit(f"320 簡圖 {len(list(out.glob('*-320.avif')))} 張，共 {sum(x.stat().st_size for x in out.glob('*-320.avif')) // 1024} KB")
def cut(n, x, y, w, h, size): f = src / f'{n}.png'; return Image.open(f).convert('RGB').crop((x, y, x + w, y + h)).resize(size, Image.LANCZOS) if f.exists() else Image.new('RGB', size, '#cfd8d3')
W = Image.new('RGB', (5 * 180, 180))
for i, k in enumerate(('square', 'long', 'stone', 'green', 'dots')): W.paste(cut(f'{k}-grey-glass-white', 606, 480, 180, 180, (180, 180)), (i * 180, 0))
W.save(out / 'chips-wall.avif', quality=58, speed=4)
C = Image.new('RGB', (3 * 300, 3 * 180))
for i, k in enumerate(('grey', 'wood', 'small')): C.paste(cut(f'square-{k}-glass-white', 240, 912, 400, 240, (300, 180)), (i * 300, 0))
for i, (k, x, y, w) in enumerate((('glass', 640, 330, 560), ('tub', 790, 600, 650), ('flat', 830, 400, 610))): C.paste(cut(f'stone-grey-{k}-white', x, y, w, w * 3 // 5, (300, 180)), (i * 300, 180))
for i, k in enumerate(('white', 'wood', 'wall')): C.paste(cut(f'stone-grey-glass-{k}', 225, 590, 430, 258, (300, 180)), (i * 300, 360))
C.save(out / 'chips.avif', quality=55, speed=4)
f = list(out.glob('*.avif')); print(len(P), '張原圖；', len(f), '個檔案', round(sum(x.stat().st_size for x in f) / 1e6, 1), 'MB；平均', *(f'{w}：{sum(x.stat().st_size for x in g) // max(1, len(g)) // 1024} KB' for w in (1440, 800, 320) for g in [list(out.glob(f'*-{w}.avif'))]))
