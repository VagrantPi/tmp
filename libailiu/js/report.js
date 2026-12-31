/* 報表和宜忌的計算，不碰畫面。成本是賣出當時記下來的，之後改價格也不會動到以前的帳。 */
import { due, iso, paid, pieces, plus } from './stall.js?v=4fdf87a2';
const sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
/* 一場的帳：sales 收入（折扣後）、cost 賣掉的成本、waste 試吃＋報廢＋對不上的成本、diff 錢盒多或少、gain 這場淨賺 */
export function tally(b, f) {
  const all = b.sales(f.id), L = all.filter(o => !o.void), rows = [...b.carried(f.id).values()], hours = {}, ways = {}, made = {};
  for (const o of L) { const h = new Date(o.at).getHours(); hours[h] = (hours[h] || 0) + due(o); for (const l of o.lines) made[l.sku] = (made[l.sku] || 0) + l.q * l.price; } for (const o of all) for (const [k, n] of Object.entries(paid(o))) ways[k] = (ways[k] || 0) + n;
  const gross = sum(L, o => due(o) + o.off), off = sum(L, o => o.off), cost = sum(rows, c => c.cost), waste = sum(rows, c => c.waste) || 0, diff = f.shut ? f.till - b.till(f) : 0, sales = gross - off;
  return { fair: f, gross, off, sales, cost, waste, fee: f.fee, diff, gain: sales - cost - waste - f.fee + diff, count: L.length, voids: all.length - L.length, q: sum(L, pieces), hours, ways, goods: rows.map(c => ({ ...c, amt: made[c.sku] || 0 })) };
}
/* 可以選的期間：[名稱, 從哪天, 到哪天] */
export function spans(today) {
  const first = `${today.slice(0, 7)}-01`, before = plus(first, -1); return { month: ['這個月', first, today], last: ['上個月', `${before.slice(0, 7)}-01`, before], long: ['最近 60 天', plus(today, -59), today] };
}
const add = (m, o) => { for (const [k, v] of Object.entries(o)) m[k] = (m[k] || 0) + v; return m; };
/* 一段期間：每一場加起來，再扣掉不在擺攤時丟掉的，和商品、原料盤點少掉的（home） */
export function period(b, from, to) {
  const T = b.s.fairs.filter(f => f.open && f.date >= from && f.date <= to).sort((a, z) => a.open - z.open).map(f => tally(b, f)), t = k => sum(T, x => x[k]), goods = new Map();
  const home = -sum(b.s.moves.filter(m => m.in === 'home' && (m.why === 'toss' || m.why === 'count') && iso(m.at) >= from && iso(m.at) <= to), m => m.amt) - sum(b.s.stock.filter(m => m.why === 'count' && iso(m.at) >= from && iso(m.at) <= to), m => m.amt) || 0;
  for (const x of T) for (const g of x.goods) { const y = goods.get(g.sku) || { sku: g.sku, q: 0, amt: 0, cost: 0, waste: 0, tossed: 0 }; y.q += g.sold; y.amt += g.amt; y.cost += g.cost; y.waste += g.waste; y.tossed += g.tossed; goods.set(g.sku, y); }
  return { fairs: T, gross: t('gross'), off: t('off'), sales: t('sales'), cost: t('cost'), waste: t('waste') + home, fee: t('fee'), diff: t('diff'), gain: t('gain') - home, count: t('count'), q: t('q'), hours: T.reduce((m, x) => add(m, x.hours), {}), ways: T.reduce((m, x) => add(m, x.ways), {}), goods: [...goods.values()].sort((a, z) => z.amt - a.amt), places: places(T) };
}
/* 哪個市集賺最多：看平均一場淨賺多少，還沒收攤的不算 */
export function places(T) {
  const m = new Map(); for (const x of T) if (x.fair.shut) { const p = m.get(x.fair.place) || { place: x.fair.place, n: 0, sales: 0, gain: 0 }; p.n++; p.sales += x.sales; p.gain += x.gain; m.set(p.place, p); }
  return [...m.values()].map(p => ({ ...p, each: Math.round(p.gain / p.n), avg: Math.round(p.sales / p.n) })).sort((a, z) => z.each - a.each);
}
const part = h => `${h < 12 ? '上午' : h === 12 ? '中午' : '下午'} ${h > 12 ? h - 12 : h}`;
export const clock = at => { const d = new Date(at); return `${part(d.getHours())}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const oclock = h => `${part(h)} 點`;
/* 日曆上的宜和忌，每一條都是從那場的帳算出來的：[一句話, 為什麼] */
export function almanac(b, t) {
  const name = id => b.good(id)?.name || '', yes = [], no = [];
  for (const g of t.goods.filter(g => g.out && t.fair.shut - g.out > 18e5).sort((a, z) => a.out - z.out).slice(0, 2)) yes.push([`多帶${name(g.sku)}`, `${clock(g.out)} 就賣完了`]);
  const best = Object.entries(t.hours).sort((a, z) => z[1] - a[1])[0]; if (best && yes.length < 3) yes.push([`顧好${oclock(+best[0])}`, `最忙，賣了 ${best[1].toLocaleString('en-US')} 元`]);
  for (const [g, left] of t.goods.map(g => [g, g.tossed + g.home]).filter(([g, n]) => n >= 4 && n / g.brought >= 0.3).sort((a, z) => z[1] / z[0].brought - a[1] / a[0].brought).slice(0, 2)) no.push([`帶太多${name(g.sku)}`, `帶 ${g.brought} 個，剩 ${left} 個`]);
  if (t.diff) no.push(['急著找錢', `錢盒${t.diff > 0 ? '多' : '少'}了 ${Math.abs(t.diff)} 元`]); const miss = t.goods.reduce((n, g) => n + Math.max(0, -g.miss), 0); if (miss && no.length < 3) no.push(['拿了忘記按', `少了 ${miss} 個對不上`]);
  return { yes, no };
}
/* 接下來每一場各要烤什麼：建議帶的，減掉家裡到那天還能賣的。前面的場次會先拿走，舊的先拿 */
export function ahead(b) {
  const took = {}; return b.s.fairs.filter(f => !f.open && f.date >= b.today).sort((a, z) => (a.date < z.date ? -1 : 1)).map(f => {
    const want = b.suggest(f.place), goods = b.goods.map(g => { const home = b.level(g.id).home.q - (took[g.id] || 0), have = Math.max(0, Math.min(home, b.fine(g.id, f.date))), w = want[g.id]; took[g.id] = (took[g.id] || 0) + Math.min(home, w); return { ...g, want: w, have, q: Math.max(0, w - have) }; });
    return { fair: f, goods, n: sum(goods, g => g.q), list: Object.fromEntries(goods.filter(g => g.q).map(g => [g.id, g.q])) };
  });
}
export const needs = (b, f) => ahead(b).find(x => x.fair === f).goods;
/* 烤這些，原料夠不夠：need 要用多少、lack 少多少、packs 要買幾包 */
export function supply(b, list = {}) { const R = b.recipe(list); return b.s.mats.map(m => { const have = b.jar(m.id).q, need = R[m.id]?.n || 0, lack = Math.max(0, need - have); return { ...m, have, need, lack, packs: Math.ceil(lack / m.pack) }; }); }

/* CSV：市集名稱這類自己打的字，開頭是 = + - @ 時前面加一撇，Excel 才不會當成公式執行 */
const text = v => { const s = String(v ?? ''); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; }, line = a => a.map(v => { const s = typeof v === 'number' ? String(v) : text(v); return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(',');
const file = l => `\uFEFF${l.map(line).join('\r\n')}\r\n`;
const hhmm = at => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/* 補收或退款用了別種方式的單子，兩種都寫出來 */
const way = o => { const p = Object.entries(paid(o)); return p.length > 1 ? p.map(([k, n]) => `${k} ${n}`).join('、') : p[0]?.[0] ?? o.how; };
export const salesCsv = (b, from, to) => file([['日期', '市集', '時間', '單號', '品名', '數量', '單價', '金額', '付款'], ...b.s.fairs.filter(f => f.open && f.date >= from && f.date <= to).sort((a, z) => a.open - z.open).flatMap(f => b.sales(f.id).filter(o => !o.void).flatMap(o => [...o.lines.map(l => [f.date, f.place, hhmm(o.at), o.no, b.good(l.sku)?.name, l.q, l.price, l.q * l.price, way(o)]), ...(o.off ? [[f.date, f.place, hhmm(o.at), o.no, `折扣：${o.why}`, '', '', -o.off, way(o)]] : [])]))]);
export const fairsCsv = (b, from, to) => file([['日期', '市集', '單數', '個數', '收入', '商品成本', '試吃報廢', '攤租', '錢盒差額', '淨賺'], ...period(b, from, to).fairs.map(t => [t.fair.date, t.fair.place, t.count, t.q, t.sales, t.cost, t.waste, t.fee, t.diff, t.gain])]);
