/* 報表的計算，不碰畫面。營業額＝當天收到的錢（點單金額扣掉折抵），作廢的不算。 */
import { net, sameDay } from './order.js?v=941b5e71';
export function summary(orders, day) {
  const paid = orders.filter(o => o.state !== 'void' && o.paid && sameDay(o.paid.at, day)), owe = orders.filter(o => o.state !== 'void' && !o.paid && sameDay(o.at, day)), voids = orders.filter(o => o.state === 'void' && sameDay(o.void?.at ?? o.at, day));
  const sum = (L, f) => L.reduce((n, o) => n + f(o), 0), hours = Array(24).fill(0), dish = new Map(), ways = {}, from = { qr: { n: 0, sum: 0 }, counter: { n: 0, sum: 0 } };
  for (const o of paid) {
    hours[new Date(o.paid.at).getHours()] += net(o); (ways[o.paid.how] ||= { n: 0, sum: 0 }); ways[o.paid.how].n++; ways[o.paid.how].sum += net(o); from[o.from].n++; from[o.from].sum += net(o);
    for (const l of o.items) { const d = dish.get(l.id) || { id: l.id, qty: 0, sum: 0 }; d.qty += l.qty; d.sum += l.qty * l.price; dish.set(l.id, d); }
  }
  const sales = sum(paid, net);
  return { sales, count: paid.length, avg: paid.length ? Math.round(sales / paid.length) : 0, gross: sum(paid, o => o.total), off: sum(paid, o => o.off), offCount: paid.filter(o => o.off).length, owe: sum(owe, net), oweCount: owe.length, voids, voidSum: sum(voids, net), hours, dishes: [...dish.values()].sort((a, b) => b.qty - a.qty || b.sum - a.sum), ways, from, cash: ways.cash?.sum || 0, demo: [...paid, ...owe, ...voids].some(o => o.demo) };
}
/* 關帳：抽屜應該有多少、差多少 */
export const drawer = (float, cash, counted) => ({ want: float + cash, diff: counted - float - cash });
/* 找零：常見的拿法 */
export const bills = sum => [...new Set([sum, ...[100, 500, 1000].map(b => Math.ceil(sum / b) * b)])].sort((a, b) => a - b);
const p2 = n => String(n).padStart(2, '0');
export const ymd = at => { const d = new Date(at); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const hm = at => { const d = new Date(at); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export function csv(orders, day, name, way) {
  const cell = v => /[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v;
  const L = orders.filter(o => sameDay(o.state === 'void' ? o.void?.at ?? o.at : o.paid?.at ?? o.at, day));
  const rows = L.map(o => [ymd(o.at), hm(o.at), o.no, o.from === 'qr' ? '掃碼' : '櫃檯', o.table ? `${o.table} 號桌` : '外帶', o.items.map(l => `${name(l.id)}${l.spicy ? '（辣）' : ''}×${l.qty}`).join('、'), o.total, o.off, o.state !== 'void' && o.paid ? net(o) : 0, o.paid ? way(o.paid.how) : '', o.state === 'void' ? '作廢' : o.paid ? '已收' : '還沒收', o.void?.why || '', o.demo ? '示範' : '']);
  return '\ufeff' + [['日期', '時間', '號碼', '來源', '桌號', '品項', '點單金額', '折抵', '實收', '收款方式', '狀態', '作廢原因', '備註'], ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
