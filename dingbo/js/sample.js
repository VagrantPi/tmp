/* 示範資料：最近七天的假點單，同一天每次產生都一樣。只產生到 now 為止。 */
const WHY = ['點錯了', '客人不要了', '重複點單'];
const LIKE = { hongshao: 10, banjin: 6, qingdun: 3, ganmian: 5, mitaimu: 3, lurou: 9, qingcai: 7, pidan: 4, huanggua: 4, luwei: 5, niudu: 2, congyou: 4 };
function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function sample(shop, now = Date.now(), first = () => 101) {
  const items = shop.menu.flatMap(g => g.items), mains = shop.menu[0].items, sides = shop.menu.slice(1).flatMap(g => g.items), out = [];
  const pick = (L, r) => { let n = r() * L.reduce((s, i) => s + (LIKE[i.id] || 3), 0); for (const i of L) if ((n -= LIKE[i.id] || 3) < 0) return i; return L[0]; };
  for (let back = 6; back >= 0; back--) {
    const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - back); const r = dice(d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate()), weekend = [0, 6].includes(d.getDay());
    const n = Math.round((weekend ? 62 : 46) + r() * 12), at = (h, m) => new Date(d).setHours(0, h * 60 + m, 0, 0), T = [];
    for (let i = 0; i < n; i++) { const noon = r() < .56, bell = (r() + r()) / 2; T.push(Math.round((noon ? at(11, 0) + bell * 210 * 6e4 : at(17, 0) + bell * 210 * 6e4) + r() * 59e3)); }
    T.sort((a, b) => a - b); const sat = []; let no = first(d.getTime());
    for (const t of T) {
      const lines = new Map(), people = 1 + Math.floor(r() * r() * 5), add = (i, q = 1) => { const l = lines.get(i.id); if (l) l.qty += q; else lines.set(i.id, { id: i.id, qty: q, spicy: !!i.spicy && r() < .3, price: i.price }); };
      for (let i = 0; i < people; i++) add(pick(mains, r)); for (let i = 0; i < people; i++) if (r() < .6) add(pick(sides, r));
      const L = [...lines.values()], total = L.reduce((s, l) => s + l.qty * l.price, 0), qr = r() < .58, table = r() < .3 ? 0 : 1 + Math.floor(r() * shop.tables), w = r(), pay = !qr || w < .34 ? 'counter' : w < .68 ? 'line' : w < .86 ? 'jko' : 'px';
      const off = pay !== 'counter' && r() < .25 ? { line: 12, jko: 15, px: 20 }[pay] : 0, eat = (18 + r() * 25) * 6e4, bad = r() < .025, why = WHY[Math.floor(r() * 3)], cook = (6 + r() * 9) * 6e4, late = r();
      const mark = table ? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !sat.some(s => s.table === table && s.end > t && s.mark === c)) : ''; if (table) sat.push({ table, end: t + eat, mark });      // 尖峰時同一桌會有好幾組
      if (t > now) continue;
      const o = { no: no++, at: t, table, pay, off, total, items: L, from: qr ? 'qr' : 'counter', called: 0, demo: true, state: 'cooking', paid: pay === 'counter' ? null : { at: t, how: pay }, left: false, party: `s${t}-${no}`, mark }, age = now - t;
      if (bad) { if (age > 2e5) { o.state = 'void'; o.void = { at: t + 18e4, why, back: o.paid ? total - off : 0 }; } }
      else { if (age > cook) { o.state = 'done'; o.called = Math.round(t + cook); } if (age > eat) { o.left = true; if (!o.paid) o.paid = { at: Math.round(t + eat), how: late < .86 ? 'cash' : 'line' }; } else if (!qr && !table) o.paid ||= { at: t, how: 'cash' }; }
      out.push(o);
    }
  }
  return out;
}
