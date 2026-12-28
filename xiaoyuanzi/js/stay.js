/* 日期、房況、價錢、預約：只管資料，不碰畫面。存在同一個瀏覽器，店家端也用這一份。
   一筆預約 { no, pet, size, count, room, from, to, extra, note, state, price }；to 是離開那天，那一晚不算。
   飼主姓名和電話不存。 */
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
const KEY = 'xiaoyuanzi', OFF = ['cancel', 'refuse'], STATES = ['wait', 'ok', 'in', 'out', ...OFF];

export class Stay {
  constructor(yard, store, today = iso(new Date())) { this.y = yard; this.store = store; this.today = today; this.read(); }
  read() {
    let d = {}; try { d = JSON.parse(this.store.getItem(KEY)) || {}; } catch { /* 壞掉或不能存就當空的 */ }
    this.list = (Array.isArray(d.list) ? d.list : []).filter(b => b && b.no && this.y.room[b.room] && this.y.size[b.size] && nights(b.from, b.to) > 0 && STATES.includes(b.state));
  }
  save() { try { this.store.setItem(KEY, JSON.stringify({ list: this.list })); } catch { /* 無痕模式存不了也能用 */ } }
  /* 示範用的房況：同一天、同一種房永遠算出同樣的間數，週末和連假比較滿 */
  busy(room, d) {
    let h = 7; for (const c of room + d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const n = this.y.room[room].n, hot = this.holiday(d) ? .62 : [5, 6].includes(week(d)) ? .5 : .2, r = (h % 997) / 997;
    return Math.min(n, Math.floor(r * (n + 1) * (hot + .68)));
  }
  holiday(d) { return this.y.holiday.days.find(([a, b]) => d >= a && d <= b)?.[2] || ''; }
  /* 那一晚還剩幾間；skip 是改日期時不算自己 */
  free(room, d, skip) {
    const mine = this.list.filter(b => b.room === room && b.no !== skip && !OFF.includes(b.state) && d >= b.from && d < b.to).length;
    return Math.max(0, this.y.room[room].n - this.busy(room, d) - mine);
  }
  fits(size) { return Object.keys(this.y.room).filter(k => this.y.room[k].for.includes(size)); }
  /* 整段都有空才能住 */
  open(room, from, to, skip) { const e = each(from, to); return e.length > 0 && e.every(d => this.free(room, d, skip) > 0); }
  rooms(size, from, to, skip) { return this.fits(size).filter(k => this.open(k, from, to, skip)); }
  /* 這一晚有沒有任何房間可以給這個體型 */
  any(size, d, skip) { return this.fits(size).some(k => this.free(k, d, skip) > 0); }
  last() { return plus(this.today, this.y.ahead); }
  /* 可以選這天入住嗎 */
  canIn(size, d, skip) { return d >= this.today && d < this.last() && this.any(size, d, skip); }
  /* 選好入住日後，最晚可以哪天離開：要有同一間房能連住 */
  until(size, from, skip) { let to = from; for (let i = 1; i <= this.y.max; i++) { const t = plus(from, i); if (t > this.last() || !this.rooms(size, from, t, skip).length) break; to = t; } return to; }
  /* 價錢明細 [名稱, 金額] 和總共 */
  price({ size, count = 1, room, from, to, extra = [] }) {
    const e = each(from, to), n = e.length, S = this.y.size[size], R = this.y.room[room], lines = []; let base = S[2] * n;
    lines.push([`${S[0]} ${n} 晚`, base]);
    if (R.add) { lines.push([`${R.name}加價`, R.add * n]); base += R.add * n; }
    if (count > 1) { const p = Math.round(S[2] * this.y.second) * n; lines.push([`第二隻（${this.y.second * 10} 折）`, p]); base += p; }
    if (n >= this.y.long.nights) lines.push([`住滿 ${this.y.long.nights} 晚，房價 ${this.y.long.off * 10} 折`, -Math.round(base * (1 - this.y.long.off))]);
    const hot = e.filter(d => this.holiday(d)).length; if (hot) lines.push([`連假加價 ${hot} 晚`, hot * this.y.holiday.add]);
    for (const k of Object.keys(this.y.extra)) if (extra.includes(k)) { const x = this.y.extra[k]; lines.push([x.name, x.per === 'night' ? x.price * n : x.price * (k === 'bath' ? count : 1)]); }
    return { nights: n, lines, total: lines.reduce((s, l) => s + l[1], 0) };
  }
  find(no) { return this.list.find(b => b.no === no); }
  /* 送出預約；沒空房就回傳 null。不收飼主姓名電話 */
  add({ pet, size, count = 1, room, from, to, extra = [], note = '' }) {
    if (!this.canIn(size, from) || nights(from, to) > this.y.max || !this.y.room[room]?.for.includes(size) || !this.open(room, from, to)) return null;
    const b = { no: 'Y' + (2001 + this.list.length), pet, size, count, room, from, to, extra, note, state: 'wait' }; b.price = this.price(b).total;
    this.list = [...this.list, b]; this.save(); return b;
  }
  /* 改日期：還沒入住才行，重新算價錢，再等店家確認 */
  move(no, from, to) {
    const b = this.find(no); if (!b || !this.early(b) || !this.canIn(b.size, from, no) || !this.open(b.room, from, to, no)) return false;
    Object.assign(b, { from, to, state: 'wait' }); b.price = this.price(b).total; this.save(); return true;
  }
  early(b) { return ['wait', 'ok'].includes(b.state); }
  cancel(no) { const b = this.find(no); if (!b || !this.early(b)) return false; b.state = 'cancel'; this.save(); return true; }
  /* 下一步：待確認→已確認→住宿中→已結束 */
  next(no) { const b = this.find(no), f = ['wait', 'ok', 'in', 'out'], i = f.indexOf(b?.state); if (i < 0 || i > 2) return false; b.state = f[i + 1]; this.save(); return true; }
}
