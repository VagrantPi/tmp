// 把店名轉成輪廓點，讓首屏的字能被麻糬擠開。換店名時重跑：
//   npm i opentype.js@1.3.4 && node tools/make-title.mjs 粉圓體.ttf 店名
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { join } from 'node:path';
const opentype = createRequire(join(process.cwd(), 'x.js'))('opentype.js'), [, , file, name] = process.argv, STEP = 13;
const font = opentype.loadSync(file), k = 1000 / font.unitsPerEm;
const glyphs = [...name].map(ch => {
  const out = []; let c = null, x = 0, y = 0, sx = 0, sy = 0;
  const add = (px, py) => c.push(Math.round(px * k), Math.round(-py * k));
  const curve = (f, len) => { const n = Math.max(1, Math.ceil(len * k / STEP)); for (let i = 1; i <= n; i++) add(...f(i / n)); };
  const line = (a, b) => { const x0 = x, y0 = y; curve(t => [x0 + (a - x0) * t, y0 + (b - y0) * t], Math.hypot(a - x0, b - y0)); x = a; y = b; };
  const g = font.charToGlyph(ch); if (!g.index) throw new Error('字體沒有這個字：' + ch);
  for (const m of font.charToGlyph(ch).path.commands) {
    if (m.type === 'M') { out.push(c = []); x = sx = m.x; y = sy = m.y; add(x, y); }
    else if (m.type === 'L') line(m.x, m.y);
    else if (m.type === 'Q') { const x0 = x, y0 = y; curve(t => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * m.x1 + t * t * m.x, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * m.y1 + t * t * m.y], Math.hypot(m.x - x0, m.y - y0) * 1.15); x = m.x; y = m.y; }
    else if (m.type === 'Z') line(sx, sy);
  }
  const xs = out.flatMap(a => a.filter((_, i) => i % 2 === 0)), ys = out.flatMap(a => a.filter((_, i) => i % 2)), l = Math.min(...xs), t = Math.min(...ys);
  return { w: Math.max(...xs) - l, h: Math.max(...ys) - t, c: out.map(a => a.map((v, i) => v - (i % 2 ? t : l))) };
});
writeFileSync(new URL('../js/title-data.js', import.meta.url), `/* 由 tools/make-title.mjs 產生：「${name}」的輪廓 */\nwindow.TITLE=${JSON.stringify(glyphs)};\n`);
console.log(name, glyphs.map(g => [g.w, g.h, g.c.reduce((n, a) => n + a.length / 2, 0)]));
