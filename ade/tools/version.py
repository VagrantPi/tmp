#!/usr/bin/env python3
"""推送前執行：依內容替程式、樣式、字型和圖的網址加上版本號，瀏覽器才不會把新舊檔案混在一起用。
rooms/ 的圖由 js/main.js 接上同一個版本號；index.html 開頭那段預先載入也要一樣，才不會抓兩次。"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
pages = [root / 'index.html', root / 'style.css', root / 'content.js', *sorted(root.glob('js/*.js'))]
clean = lambda s: re.sub(r'\?v=[0-9a-f]{8}', '', s)
h = hashlib.sha256()
for f in sorted([*pages, *root.glob('rooms/*.avif'), *root.glob('fonts/*')]): h.update(f.read_bytes() if f.suffix in ('.woff2', '.avif') else clean(f.read_text('utf-8')).encode())
v = h.hexdigest()[:8]
for f in pages:
    s, n = re.subn(r'''((?:from '\.{1,2}/|import\('\./|href="|src="|url\()(?:js/|fonts/|rooms/)?[\w-]+\.(?:js|css|woff2|avif))(?=['")])''', rf'\1?v={v}', clean(f.read_text('utf-8')))
    if f.name == 'index.html': s, k = re.subn(r"-(800|1440)\.avif(?= )", rf'-\1.avif?v={v}', s); n += k
    f.write_text(s, 'utf-8'); print(f.name, n)
print(v)
