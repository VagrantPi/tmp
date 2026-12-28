/* 日期、房況、價錢、預約：只管資料，不碰畫面。客人頁和店家端共用，存在同一個瀏覽器。
   一筆預約 { no, by, pet, kind, owner, phone, size, count, room, unit, from, to, extra, note, care, vac, state, why, price, pays, log }
   pays 是每次收錢 { how, at, amt, pts, web }：pts 是用點數折掉的，退回記成負數，web 是客人在網站上付的；care 是要特別照顧的事，有寫才需要店家確認。
   by 是 web（客人訂）、tel（店家加）、demo（示範資料，每天重排）；unit 是第幾間；to 是離開那天，那一晚不算。
   客人填的姓名和電話不存；owner、phone 只有示範資料才有。 */
const DAY = 864e5, two = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const plus = (s, n) => new Date(utc(s) + n * DAY).toISOString().slice(0, 10);
export const nights = (a, b) => Math.round((utc(b) - utc(a)) / DAY);
export const each = (a, b) => Array.from({ length: Math.max(0, nights(a, b)) }, (_, i) => plus(a, i));
export const week = s => new Date(utc(s)).getUTCDay();
export const day = s => `${+s.slice(5, 7)}/${+s.slice(8)}（${'日一二三四五六'[week(s)]}）`;
/* 一個月的格子：前面補空格到星期日 */
export const month = ym => { const first = ym + '-01', a = Array(week(first)).fill(null); for (let d = first; d.startsWith(ym); d = plus(d, 1)) a.push(d); return a; };
export const nextMonth = (ym, k = 1) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + k; return `${Math.floor(t / 12)}-${two(t % 12 + 1)}`; };
/* 幾個月後的同一天；那個月沒有這天就用月底 */
export const monthsOn = (s, k) => { const ym = nextMonth(s.slice(0, 7), k), end = month(ym).at(-1), d = `${ym}-${s.slice(8)}`; return d > end ? end : d; };
const KEY = 'xiaoyuanzi', STATES = ['wait', 'ok', 'in', 'out', 'cancel', 'refuse'];
export const off = b => b.state === 'cancel' || b.state === 'refuse';
export const WAYS = { line: 'LINE Pay', jko: '街口支付', px: '全支付', cash: '現金', bank: '轉帳' };
const sum = (l, k) => l.reduce((s, p) => s + (p[k] || 0), 0);
/* 已經付了多少（含點數）、還差多少、付清了沒 */
export const got = b => sum(b.pays, 'amt') + sum(b.pays, 'pts');
export const due = b => b.price - got(b);
export const paid = b => b.pays.length > 0 && due(b) <= 0;
/* 退回 n 元：先退錢，再退點數，退回原本付的方式 */
function giveBack(b, n, at) { if (n <= 0) return; const amt = Math.min(n, sum(b.pays, 'amt')), pts = n - amt, p = b.pays.at(-1); b.pays.push({ how: p.how, at, amt: -amt, ...(pts ? { pts: -pts } : {}), ...(p.web ? { web: true } : {}) }); }

export class Stay {
  constructor(yard, store, today = iso(new Date()), seed = null) { this.base = structuredClone(yard); this.y = structuredClone(yard); this.store = store; this.today = today; this.seed = seed; this.read(); }
  /* 每次要改之前都先重讀，兩個分頁才不會互相蓋掉 */
  read() {
    let d = this.kept || {}; try { d = JSON.parse(this.store.getItem(KEY)) || d; } catch { /* 壞掉或不能存就用手上這份 */ }
    const Y = this.y, B = this.base, P = d.prices || {}, num = (v, w) => Number.isFinite(v) && v >= 0 ? v : w;
    for (const k in B.size) Y.size[k][2] = num(P[`size.${k}`], B.size[k][2]);
    for (const k in B.room) Y.room[k].add = num(P[`room.${k}`], B.room[k].add);
    for (const k in B.extra) Y.extra[k].price = num(P[`extra.${k}`], B.extra[k].price);
    Y.holiday.add = num(P.holiday, B.holiday.add);
    this.prices = P; this.shut = (Array.isArray(d.shut) ? d.shut : []).filter(x => x && x.from && x.to && x.from <= x.to); this.memo = d.memo || {}; this.seeded = d.seeded || '';
    const raw = (Array.isArray(d.list) ? d.list : []).filter(b => b && b.no && Y.room[b.room] && Y.size[b.size] && b.from && b.to && nights(b.from, b.to) > 0 && STATES.includes(b.state));
    /* 上一版只記 paid 一次收清，換成 pays */
    for (const b of raw) { if (!Array.isArray(b.pays)) b.pays = b.paid ? [{ how: b.paid.how, at: b.paid.at, amt: b.price }] : []; delete b.paid; b.care = (Array.isArray(b.care) ? b.care : []).filter(k => Y.care[k]); }
    this.list = raw.filter(b => b.unit >= 0); this.index();
    /* 上一版存的預約沒有房號，補一間給它 */
    for (const b of raw) if (!(b.unit >= 0)) { this.list.push({ ...b, by: 'web', unit: this.left(b.room, b.from, b.to)[0] ?? 0 }); this.index(); }
    const mark = this.today + '#2'; // 示範資料的格式改了就加一號，舊的才會重排
    if (this.seed && this.seeded !== mark) { this.list = this.list.filter(b => b.by !== 'demo'); this.index(); this.seeded = mark; this.list = [...this.seed(this), ...this.list]; this.save(); }
  }
  save() {
    this.index(); const d = this.kept = { list: this.list, prices: this.prices, shut: this.shut, memo: this.memo, seeded: this.seeded };
    try { this.store.setItem(KEY, JSON.stringify(d)); } catch { /* 無痕模式存不了也能用 */ }
  }
  index() { this.occ = new Map(); for (const b of this.list) if (!off(b)) for (const d of each(b.from, b.to)) this.occ.set(`${b.room}|${b.unit}|${d}`, b.no); }

  holiday(d) { return this.y.holiday.days.find(([a, b]) => d >= a && d <= b)?.[2] || ''; }
  closed(room, d) { return this.shut.some(x => (!x.room || x.room === room) && d >= x.from && d <= x.to); }
  units(room) { return Array.from({ length: this.y.room[room].n }, (_, i) => i); }
  /* 這一間那一晚空著嗎；skip 是改日期或換房時不算自己 */
  empty(room, u, d, skip) { const o = this.occ.get(`${room}|${u}|${d}`); return !o ? !this.closed(room, d) : o === skip; }
  /* 那一晚還剩幾間 */
  free(room, d, skip) { return this.units(room).filter(u => this.empty(room, u, d, skip)).length; }
  /* 整段都空著的有哪幾間：不會住到一半要換房 */
  left(room, from, to, skip) { const e = each(from, to); return e.length ? this.units(room).filter(u => e.every(d => this.empty(room, u, d, skip))) : []; }
  fits(size) { return Object.keys(this.y.room).filter(k => this.y.room[k].for.includes(size)); }
  open(room, from, to, skip) { return this.left(room, from, to, skip).length > 0; }
  rooms(size, from, to, skip) { return this.fits(size).filter(k => this.open(k, from, to, skip)); }
  any(size, d, skip) { return this.fits(size).some(k => this.free(k, d, skip) > 0); }
  /* 最遠可以訂到哪天：從今天算起幾個月，也就是一次最久能住多久 */
  last() { return monthsOn(this.today, this.y.months); }
  canIn(size, d, skip) { return d >= this.today && d < this.last() && this.any(size, d, skip); }
  /* 選好入住日後，最晚可以哪天離開：要有同一間房能連住 */
  until(size, from, skip) {
    const end = this.last(); let best = from;
    for (const r of this.fits(size)) for (const u of this.units(r)) { let t = from; while (t < end && this.empty(r, u, t, skip)) t = plus(t, 1); if (t > best) best = t; }
    return best;
  }
  /* 價錢明細 [名稱, 金額] 和總共 */
  price({ size, count = 1, room, from, to, extra = [] }) {
    const e = each(from, to), n = e.length, S = this.y.size[size], R = this.y.room[room], lines = []; let base = S[2] * n;
    lines.push([`${S[0]} ${n} 晚`, base]);
    if (R.add) { lines.push([`${R.name}加價`, R.add * n]); base += R.add * n; }
    if (count > 1) { const p = Math.round(S[2] * this.y.second) * n; lines.push([`第二隻（${this.y.second * 10} 折）`, p]); base += p; }
    if (n >= this.y.long.nights) lines.push([`住滿 ${this.y.long.nights} 晚，房價 ${this.y.long.off * 10} 折`, -Math.round(base * (1 - this.y.long.off))]);
    const hot = e.filter(d => this.holiday(d)).length; if (hot && this.y.holiday.add) lines.push([`連假加價 ${hot} 晚`, hot * this.y.holiday.add]);
    for (const k of Object.keys(this.y.extra)) if (extra.includes(k)) { const x = this.y.extra[k]; lines.push([x.name, x.per === 'night' ? x.price * n : x.price * (k === 'bath' ? count : 1)]); }
    return { nights: n, lines, total: lines.reduce((s, l) => s + l[1], 0) };
  }
  find(no) { return this.list.find(b => b.no === no); }
  /* 客人自己訂的，不含示範資料和店家加的 */
  get mine() { return this.list.filter(b => b.by === 'web'); }
  /* 送出預約；沒空房就回傳 null。付完就訂好，只有要特別照顧的才等店家確認。不收飼主姓名電話；pay 是 { how, pts } */
  add({ pet, size, count = 1, room, from, to, extra = [], note = '', care = [], vac = false, by = 'web', unit, pay }) {
    this.read(); if (!this.canIn(size, from) || to > this.last() || !this.y.room[room]?.for.includes(size)) return null;
    const l = this.left(room, from, to); if (!l.length) return null;
    const b = { no: 'Y' + (2001 + this.list.filter(b => b.by !== 'demo').length), by, pet, size, count, room, unit: l.includes(unit) ? unit : l[0], from, to, extra, note, care, vac, state: by === 'web' && care.length ? 'wait' : 'ok', pays: [] };
    b.price = this.price(b).total; if (pay) this.take(b, pay); this.list.push(b); this.save(); return b;
  }
  /* 改一筆：先重讀再改；fn 回傳 false 代表不能改 */
  edit(no, fn) { this.read(); const b = this.find(no); if (!b || fn(b) === false) return false; this.save(); return true; }
  /* 客人在網站上付清剩下的 */
  take(b, { how, pts = 0 }) { const n = due(b), p = Math.min(pts, n); b.pays.push({ how, at: this.today, amt: n - p, ...(p ? { pts: p } : {}), web: true }); }
  early(b) { return b.state === 'wait' || b.state === 'ok'; }
  /* 客人自己能不能改、能不能取消：入住前一天以前 */
  canEdit(b) { return this.early(b) && this.today < b.from; }
  /* 改日期要補多少（正數）或退多少（負數）；沒付過錢的是 0 */
  gap(b, from, to) { return b.pays.length ? this.price({ ...b, from, to }).total - got(b) : 0; }
  /* 客人改日期：重新算價錢，變貴要帶 pay 補差額，變便宜就退回 */
  move(no, from, to, pay) {
    return this.edit(no, b => {
      const l = this.left(b.room, from, to, no), n = this.gap(b, from, to); if (n > 0 && !pay) return false; if (!this.canEdit(b) || !this.canIn(b.size, from, no) || to > this.last() || !l.length) return false;
      Object.assign(b, { from, to, unit: l.includes(b.unit) ? b.unit : l[0] }); b.price = this.price(b).total; if (n > 0) this.take(b, pay); else giveBack(b, -n, this.today);
    });
  }
  cancel(no) { return this.edit(no, b => { if (!this.canEdit(b)) return false; b.state = 'cancel'; giveBack(b, got(b), this.today); }); }
  /* 下一步：待確認→已確認→住宿中→已結束 */
  next(no) { const f = ['wait', 'ok', 'in', 'out']; return this.edit(no, b => { const i = f.indexOf(b.state); if (i < 0 || i > 2) return false; b.state = f[i + 1]; }); }

  /* 以下是店家端用的 */
  /* 婉拒或取消：要有原因，付過的全額退回 */
  drop(no, why) { return this.edit(no, b => { if (!why || !this.early(b)) return false; b.state = b.state === 'wait' ? 'refuse' : 'cancel'; b.why = why; giveBack(b, got(b), this.today); }); }
  /* 換房或改日期：狀態不變；收過錢的不改價錢 */
  place(no, { room, unit, from, to }) {
    return this.edit(no, b => {
      const n = { room: room ?? b.room, from: from ?? b.from, to: to ?? b.to }; if (off(b) || b.state === 'out' || !this.y.room[n.room].for.includes(b.size)) return false;
      const l = this.left(n.room, n.from, n.to, no), u = unit ?? (n.room === b.room && l.includes(b.unit) ? b.unit : l[0]); if (!l.includes(u)) return false;
      Object.assign(b, n, { unit: u }); if (!b.pays.length) b.price = this.price(b).total;
    });
  }
  pay(no, how) { return this.edit(no, b => { if (off(b) || paid(b)) return false; b.pays.push({ how, at: this.today, amt: due(b) }); }); }
  write(no, log, d = this.today) { return this.edit(no, b => { if (b.state !== 'in') return false; (b.log ||= {})[d] = log; }); }
  /* 復原：放回改之前的樣子；房間已經被別人訂走就不行 */
  undo(old) {
    return this.edit(old.no, b => {
      if (!off(old) && each(old.from, old.to).some(d => { const o = this.occ.get(`${old.room}|${old.unit}|${d}`); return o && o !== old.no; })) return false;
      for (const k of Object.keys(b)) delete b[k]; Object.assign(b, structuredClone(old));
    });
  }
  close(x) { this.read(); this.shut.push({ id: String(Date.now()) + this.shut.length, ...x }); this.save(); }
  reopen(id) { this.read(); this.shut = this.shut.filter(x => x.id !== id); this.save(); }
  setPrice(p) { this.read(); this.prices = { ...this.prices, ...p }; this.save(); this.read(); }
  setMemo(k, v) { this.read(); if (v) this.memo[k] = v; else delete this.memo[k]; this.save(); }
  /* 全部回到剛開始的樣子 */
  reset() { this.list = []; this.prices = {}; this.shut = []; this.memo = {}; this.seeded = ''; this.save(); this.read(); }
}
