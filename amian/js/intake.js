/* 讀平台匯出的訂單：從 Excel 貼上的文字或 CSV 檔，認出欄位和品項。只負責讀，要不要收由 stock.js 決定。 */
import { iso } from './stock.js?v=37e6a8eb';
const plain = s => String(s ?? '').normalize('NFKC').trim(), key = s => plain(s).toLowerCase().replace(/\s+/g, '');

/* 文字切成一格一格；引號裡可以有逗號和換行。n 是原本第幾列 */
export function table(text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const head = text.split('\n').find(l => l.trim()) || '', sep = head.includes('\t') ? '\t' : ',';
  const rows = []; let row = [], cell = '', quote = false, line = 1, at = 1;
  const end = () => { row.push(cell); cell = ''; }, next = () => { end(); if (row.some(c => c.trim())) rows.push({ n: at, cells: row }); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]; if (c === '\n') line++;
    if (quote) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quote = false; }
    else if (c === '"' && !cell) quote = true; else if (c === sep) end(); else if (c === '\n') { next(); at = line; } else cell += c;
  }
  next(); return rows;
}
/* 檔案內容轉文字：台灣的 Excel 存 CSV 常常是 Big5 */
export function decode(buf) {
  const b = new Uint8Array(buf); if (b[0] === 0x50 && b[1] === 0x4b) return null; // xlsx
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('big5').decode(b); }
}
const number = s => { const t = plain(s).replace(/^(NT)?\$/i, '').replace(/[,\s]|元|件/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN; };
/* 日期沒寫或看不懂就用現在；民國年也可以 */
function when(s, now) {
  const m = plain(s).match(/^(\d{2,4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T\s]+(\d{1,2}):(\d{2}))?/); if (!m) return now;
  const y = +m[1] < 1000 ? +m[1] + 1911 : +m[1], d = new Date(y, m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); return d.getMonth() === m[2] - 1 && +d <= now ? +d : now;
}
/* 從商品名稱和規格認貨號；認不出來回傳 null，不亂猜 */
export function guess(shop, skus, text) {
  const t = key(text), g = shop.match.find(k => shop.goods[k].words.some(w => t.includes(w))); if (!g) return null;
  const G = shop.goods[g], find = (list, names) => list.filter(k => t.includes(names[k]));
  let z = find(G.sizes, shop.sizes); if (z.includes('Q')) z = ['Q']; // 「雙人加大」是加大
  const c = G.cloth.length > 1 ? find(G.cloth, shop.cloth) : G.cloth; if (c.length !== 1 || (G.sizes.length && z.length !== 1)) return null;
  const id = [g, z[0], c[0]].filter(Boolean).join('-'); return skus.has(id) ? id : null;
}

const NEED = { ref: '訂單編號', q: '數量' };
/* 回傳 { orders, lost }；lost 是缺了哪些欄位。
   每張訂單的 lines 帶 raw（平台上的名稱）和 sku（認不出來是 null），bad 是看不懂的地方，dup 是以前匯過的那張 */
export function read(text, books) {
  const { shop } = books, rows = table(text), now = books.now(); if (!rows.length) return { orders: [], lost: [] };
  const heads = rows[0].cells.map(key), col = {}, used = new Set();
  for (const hit of [(h, w) => h === key(w), (h, w) => h.includes(key(w))]) for (const [k, words] of Object.entries(shop.columns)) {
    if (col[k] != null) continue; const i = words.map(w => heads.findIndex((h, i) => !used.has(i) && hit(h, w))).find(i => i >= 0); if (i != null) { col[k] = i; used.add(i); }
  }
  const lost = Object.keys(NEED).filter(k => col[k] == null).map(k => NEED[k]); if (col.item == null && col.code == null) lost.push('商品名稱或貨號'); if (lost.length) return { orders: [], lost };
  const by = new Map();
  for (const { n, cells } of rows.slice(1)) {
    const at = k => col[k] == null ? '' : plain(cells[col[k]]), ref = at('ref'), o = by.get(ref) || { ref, from: '平台', at: when(at('at'), now), name: at('name') || '沒寫姓名', note: at('note'), lines: [], bad: [] }; by.set(ref, o);
    if (!ref) o.bad.push(`第 ${n} 列沒有訂單編號`); else if (/^\d(\.\d+)?E\+\d+$/i.test(ref)) o.bad.push(`第 ${n} 列的訂單編號被 Excel 變成 ${ref}，請把那一欄改成文字再匯出`);
    const q = number(at('q')); if (!Number.isInteger(q) || q < 1 || q > 9999) { o.bad.push(`第 ${n} 列的數量「${at('q')}」看不懂`); continue; }
    const raw = [at('item'), at('spec')].filter(Boolean).join('｜') || at('code'), code = at('code').toUpperCase(), sku = books.skus.has(code) ? code : books.skus.has(books.s.map[raw]) ? books.s.map[raw] : guess(shop, books.skus, `${at('item')} ${at('spec')}`);
    const p = number(at('price')); if (at('price') && !(p >= 0)) { o.bad.push(`第 ${n} 列的單價「${at('price')}」看不懂`); continue; }
    o.lines.push({ raw, sku, q, price: at('price') ? Math.round(p) : null, asked: !sku });
  }
  const orders = [...by.values()]; for (const o of orders) o.dup = books.has(o.ref); return { orders, lost };
}
/* 選好品項後，同一張訂單裡一樣的合併，沒寫單價的用定價 */
export function settle(o, books) {
  const L = []; for (const l of o.lines) { const price = l.price ?? books.skus.get(l.sku).price, same = L.find(x => x.sku === l.sku && x.price === price); if (same) same.q += l.q; else L.push({ sku: l.sku, q: l.q, price }); }
  return { ref: o.ref, from: o.from, at: o.at, name: o.name, note: o.note, lines: L };
}

/* 示範用的平台匯出檔，每次給還沒匯過的下一批。刻意放一張匯過的、一個平台上亂取的名字、一筆沒有貨號的 */
const ODD = '媽媽指定款 紅花床組\t雙人';
const BATCH = [
  [['高小姐', 'BD-D-GI*1'], ['羅先生', 'BD-Q-ST*1', 'PC-ST*2'], ['潘小姐', '=阿綿純棉床包組\t大紅牡丹／雙人*1'], ['簡太太', `=${ODD}*1`], ['方先生', 'BD-D-SE*1', 'QL-D-SE*1'], ['孫小姐', 'PD-D-CO*1', 'PL-M-CO*1']],
  [['游小姐', `=${ODD}*1`], ['詹先生', 'BD-S-DO*2'], ['范小姐', 'DV-S-CO*1', 'PC-HA*2'], ['石太太', '=阿綿床包式保潔墊\t雙人加大*1'], ['姚先生', 'BD-D-HA*1']],
  [['連小姐', 'PL-H-CO*2'], ['田先生', 'BD-Q-SE*1', 'QL-S-GI*1'], ['龔小姐', 'BD-D-ST*1'], ['溫太太', '=阿綿床包組含枕套\t水玉點點／加大*1']],
];
export function sample(books) {
  const { skus, shop } = books, day = iso(books.now()), stamp = day.slice(2).replaceAll('-', ''), ref = (b, i) => `${stamp}${b + 1}${String(i * 37 + 104)}`;
  let b = 0; while (BATCH[b % 3].every((_, i) => books.has(ref(b, i)))) b++;
  const out = ['訂單編號\t訂單日期\t收件人\t商品名稱\t規格\t貨號\t數量\t單價'];
  const old = books.s.orders.filter(o => o.from === '平台' && !o.void).at(-1);
  const line = (r, name, text, day = iso(books.now())) => { const [what, q] = text.split('*'); if (what[0] === '=') { out.push(`${r}\t${day}\t${name}\t${what.slice(1)}\t\t${q}\t`); return; } const k = skus.get(what); out.push(`${r}\t${day}\t${name}\t阿綿${shop.goods[k.good].name}\t${[shop.cloth[k.cloth], shop.sizes[k.size]].filter(Boolean).join('／')}\t${what}\t${q}\t${k.price}`); };
  if (old) for (const l of old.lines) line(old.ref, old.name, `${l.sku}*${l.q}`, iso(old.at));
  BATCH[b % 3].forEach(([name, ...items], i) => items.forEach(x => line(ref(b, i), name, x)));
  return out.join('\n');
}
