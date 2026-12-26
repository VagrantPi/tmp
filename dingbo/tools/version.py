#!/usr/bin/env python3
"""推送前執行：依內容替程式、樣式和字型的網址加上版本號，瀏覽器才不會把新舊檔案混在一起用。"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
pages = [root / 'index.html', root / 'kitchen.html', root / 'style.css', root / 'kitchen.css', root / 'js/main.js', root / 'js/kitchen.js']
clean = lambda s: re.sub(r'\?v=[0-9a-f]{8}', '', s)
h = hashlib.sha256()
for f in sorted([*pages, root / 'content.js', *root.glob('js/*.js'), *root.glob('fonts/*'), *root.glob('vendor/*')]):
    h.update(clean(f.read_text('utf-8')).encode() if f.suffix != '.woff2' else f.read_bytes())
v = h.hexdigest()[:8]
for f in pages:
    s = clean(f.read_text('utf-8'))
    pat = r"(from '[^']+\.js)(?=')" if f.suffix == '.js' else r'((?:href="|src="|url\()(?:js/|fonts/|vendor/|content|style|kitchen)[\w./-]*\.(?:js|css|woff2))(?=[")])'
    s, n = re.subn(pat, rf'\1?v={v}', s); f.write_text(s, 'utf-8'); print(f.name, n)
print(v)
