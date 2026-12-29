/* 報表的計算，不碰畫面。出貨那天才算營業額；成本是出貨當時記下來的，進價變了也不會動到以前的毛利。 */
import { iso } from './stock.js?v=37e6a8eb';
import { byShop } from './desk.js?v=37e6a8eb';
const sum = (l, k) => l.reduce((n, x) => n + x[k], 0), day = s => new Date(`${s}T12:00`);
export const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(+d); };
/* 可以選的期間：[名稱, 從哪天, 到哪天] */
export function spans(today) {
  const first = `${today.slice(0, 7)}-01`, before = plus(first, -1); return { month: ['這個月', first, today], last: ['上個月', `${before.slice(0, 7)}-01`, before], long: ['最近 60 天', plus(today, -59), today] };
}
/* 期間內每一筆出貨和退貨；退貨是負的。有瑕疵沒放回櫃上的，成本不扣回來 */
export function rows(desk, from, to) {
  const inside = at => { const d = iso(at); return d >= from && d <= to; }, order = new Map(desk.s.orders.map(o => [o.no, o])), out = [];
  for (const m of desk.s.moves) if (m.why === 'out' && inside(m.at)) { const o = order.get(m.ref); out.push({ at: m.at, o, sku: m.sku, price: o.lines[m.i].price, q: -m.q, amt: -m.q * o.lines[m.i].price, cost: -m.amt, back: false }); }
  for (const o of desk.s.orders) for (const b of o.backs || []) if (inside(b.at)) out.push({ at: b.at, o, sku: o.lines[b.i].sku, price: o.lines[b.i].price, q: -b.q, amt: -b.amt, cost: b.ok ? -b.cost : 0, back: true, why: b.why });
  return out.sort((a, b) => a.at - b.at);
}
const group = (L, key) => { const m = new Map(); for (const r of L) { const k = key(r); if (k == null) continue; const x = m.get(k) || { k, q: 0, amt: 0, cost: 0 }; x.q += r.q; x.amt += r.amt; x.cost += r.cost; m.set(k, x); } return [...m.values()].sort((a, b) => b.amt - a.amt); };
export function report(desk, from, to) {
  const L = rows(desk, from, to), out = L.filter(r => !r.back), back = L.filter(r => r.back), sales = sum(out, 'amt'), off = -sum(back, 'amt') || 0, cost = sum(L, 'cost'), net = sales - off, gain = net - cost;
  const days = []; for (let d = from; d <= to; d = plus(d, 1)) days.push({ d, amt: 0, q: 0 }); const at = new Map(days.map(x => [x.d, x])); for (const r of out) { const x = at.get(iso(r.at)); x.amt += r.amt; x.q += r.q; }
  return { sales, off, cost, net, gain, rate: net ? gain / net : 0, count: new Set(out.map(r => r.o.no)).size, pieces: sum(out, 'q'), backs: -sum(back, 'q') || 0, days, goods: group(L, r => r.sku), from: group(L, r => r.o.from), people: group(L, r => r.o.who),
    got: desk.s.orders.filter(byShop).flatMap(o => o.pays || []).filter(p => { const d = iso(p.at); return d >= from && d <= to; }).reduce((n, p) => n + p.amt, 0) };
}
/* 賣得慢的：照最近 30 天的速度，要 4 個月以上才賣得完 */
export function slow(desk) { return [...desk.skus.values()].map(k => ({ ...k, ...desk.level(k.id) })).filter(k => k.on > 0).map(k => ({ ...k, months: k.sold > 0 ? k.on / k.sold : Infinity })).filter(k => k.months >= 4).sort((a, b) => b.amt - a.amt); }
export const worth = desk => [...desk.skus.keys()].reduce((n, id) => n + desk.level(id).amt, 0);

/* CSV：姓名這類別人打的字，開頭是 = + - @ 時前面加一撇，Excel 才不會當成公式執行 */
const text = v => { const s = String(v ?? ''); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; }, line = a => a.map(v => { const s = typeof v === 'number' ? String(v) : text(v); return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(',');
const file = l => `\uFEFF${l.map(line).join('\r\n')}\r\n`;
export const salesCsv = (desk, from, to) => file([['日期', '種類', '訂單', '平台編號', '客戶', '來源', '貨號', '品名', '件數', '單價', '金額', '成本', '毛利', '備註'], ...rows(desk, from, to).map(r => [iso(r.at), r.back ? '退貨' : '出貨', r.o.no, r.o.ref, r.o.name, r.o.from, r.sku, desk.skus.get(r.sku).name, r.q, r.price, r.amt, r.cost, r.amt - r.cost, r.why || ''])]);
export const stockCsv = desk => file([['貨號', '品名', '櫃上', '已接單', '可賣', '在路上', '安全量', '平均成本', '庫存金額', '30 天賣出'], ...[...desk.skus.values()].map(k => { const x = desk.level(k.id); return [k.id, k.name, x.on, x.held, x.free, x.coming, k.low, Math.round(x.avg), x.amt, x.sold]; })]);
export const billsCsv = desk => file([['客戶', '訂單', '出貨日', '應付日', '晚幾天', '還沒收'], ...desk.bills().filter(b => !b.back).map(b => [b.o.name, b.o.no, iso(b.o.done), b.due, b.late, b.amt])]);
