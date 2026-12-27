#!/usr/bin/env python3
"""推送前執行：依內容替程式、樣式、字型和圖案的網址加上版本號，瀏覽器才不會把新舊檔案混在一起用。"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
pages = [root / 'index.html', root / 'style.css', root / 'content.js', *sorted(root.glob('js/*.js'))]
clean = lambda s: re.sub(r'\?v=[0-9a-f]{8}', '', s)
h = hashlib.sha256()
for f in sorted([*pages, *root.glob('art/*'), *root.glob('fonts/*'), *root.glob('vendor/*')]):
    h.update(f.read_bytes() if f.suffix == '.woff2' else clean(f.read_text('utf-8')).encode())
v = h.hexdigest()[:8]
for f in pages:
    s, n = re.subn(r'''((?:from '\./|href="|src="|url\(|art: ')(?:js/|fonts/|vendor/|art/|content|style|cart|garments)[\w./-]*\.(?:js|css|woff2|svg))(?=['")])''', rf'\1?v={v}', clean(f.read_text('utf-8')))
    f.write_text(s, 'utf-8'); print(f.name, n)
print(v)
