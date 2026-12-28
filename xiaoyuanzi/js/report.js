/* 本月報表和客人名單：只管計算 */
import { WAYS, due, each, nextMonth, off } from './stay.js?v=64da60be';
/* took 是這個月收到的錢，back 是退回的，都看那一天；got 是兩個相減。點數折掉的不算；owe 是已經接走還沒收的；晚數算到這個月底，不含等確認的 */
export function report(stay, ym) {
  const Y = stay.y, first = ym + '-01', end = nextMonth(ym) + '-01', days = each(first, end), all = Object.values(Y.room).reduce((s, r) => s + r.n, 0);
  const real = stay.list.filter(b => !off(b) && b.state !== 'wait'), rows = stay.list.flatMap(b => b.pays.filter(x => x.at.startsWith(ym)).map(x => ({ b, ...x }))).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0), here = real.filter(b => b.from < end && b.to > first), into = b => each(b.from < first ? first : b.from, b.to > end ? end : b.to);
  const daily = Object.fromEntries(days.map(d => [d, 0])), room = Object.fromEntries(Object.keys(Y.room).map(k => [k, 0])); for (const b of here) for (const d of into(b)) { daily[d]++; room[b.room]++; }
  const n = Object.values(daily).reduce((a, b) => a + b, 0), sum = l => l.reduce((s, x) => s + x.amt, 0), took = sum(rows.filter(x => x.amt > 0)), back = -sum(rows.filter(x => x.amt < 0)), owing = real.filter(b => b.state === 'out' && due(b) > 0 && b.to.startsWith(ym)), begin = here.filter(b => b.from.startsWith(ym));
  return { ym, all, days, daily, room, nights: n, full: n / (all * days.length), got: took - back, took, back, rows, owe: owing.reduce((s, b) => s + due(b), 0), owing, ways: Object.keys(WAYS).map(k => [k, sum(rows.filter(x => x.how === k && x.amt > 0))]), stays: begin.length, extra: Object.keys(Y.extra).map(k => [k, begin.filter(b => b.extra.includes(k)).length]), cancel: stay.list.filter(b => off(b) && b.from.startsWith(ym)).length };
}
export const csv = (stay, r) => '\ufeff' + [['編號', '寵物', '房間', '入住', '離開', '日期', '方式', '金額'], ...r.rows.map(({ b, at, how, amt }) => [b.no, b.pet, `${stay.y.room[b.room].name} ${b.unit + 1}`, b.from, b.to, at, `${WAYS[how]}${amt < 0 ? '退回' : ''}`, amt]), ['', '', '', '', '', '', '合計', r.got]].map(l => l.map(c => { const t = String(c); return `"${(typeof c === 'string' && /^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; }).join(',')).join('\r\n');
/* 同一位飼主的同一隻算一位；客人自己訂的沒有存飼主，用寵物名字分 */
export function people(stay) {
  const m = new Map(); for (const b of stay.list) { const key = `${b.owner || b.by}|${b.pet}`; if (!m.has(key)) m.set(key, { key, pet: b.pet, kind: b.kind || stay.y.size[b.size][0], owner: b.owner || (b.by === 'web' ? '網站預約的客人' : '電話預約的客人'), phone: b.phone || '', list: [] }); m.get(key).list.push(b); }
  return [...m.values()].map(p => { const live = p.list.filter(b => !off(b)).sort((a, b) => a.from < b.from ? -1 : 1); return { ...p, times: live.filter(b => b.state === 'out' || b.state === 'in').length, spent: p.list.flatMap(b => b.pays).reduce((s, x) => s + x.amt, 0), here: live.find(b => b.state === 'in'), next: live.find(b => stay.early(b)), last: live.filter(b => b.state === 'out').at(-1), note: live.map(b => b.note).filter(Boolean).at(-1) || '' }; }).sort((a, b) => !!b.here - !!a.here || b.times - a.times);
}
