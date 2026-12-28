#!/usr/bin/env python3
"""推送前執行：依內容替程式、樣式和字型的網址加上版本號，瀏覽器才不會把新舊檔案混在一起用。
照片的網址由 js/main.js 接上同一個版本號。"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
pages = [root / 'index.html', root / 'admin.html', root / 'style.css', root / 'admin.css', root / 'pay.css', root / 'content.js', *sorted(root.glob('js/*.js'))]
clean = lambda s: re.sub(r'\?v=[0-9a-f]{8}', '', s)
h = hashlib.sha256()
for f in sorted([*pages, *root.glob('photos/*'), *root.glob('fonts/*'), *root.glob('vendor/*')]):
    h.update(f.read_bytes() if f.suffix in ('.woff2', '.webp', '.avif') else clean(f.read_text('utf-8')).encode())
v = h.hexdigest()[:8]
for f in pages:
    s, n = re.subn(r'''((?:from '\./|import\('\./|href="|src="|url\()(?:js/|fonts/|vendor/|content|style|admin|adsheet|adviews|stay|seed|report|cal|tiny|book|pay)[\w./-]*\.(?:js|css|woff2))(?=['")])''', rf'\1?v={v}', clean(f.read_text('utf-8')))
    s = re.sub(r'(photos/[\w-]+\.avif)(?=[ "])', rf'\1?v={v}', s)
    f.write_text(s, 'utf-8'); print(f.name, n)
print(v)
