/* 工程：約丈量、報價、施工、追加、報修。只管資料，存在同一個瀏覽器，店家端也用這一份。
   一筆 { no, sel, visit:[日期,'am'|'pm'], state, lines, step, start, adds:[{id,name,price,ok}], fixes:[{id,name,ok}], want }
   state：visit 等丈量 → quote 看報價（⇄ redo 店家修改）→ work 施工中 → done 完工 → care 保固中；cancel 取消了。
   姓名、電話、地址不存。 */
import { clean, quote, sum } from './quote.js?v=aa551e06';
const DAY = 864e5, two = n => String(n).padStart(2, '0'), KEY = 'ade';
export const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const plus = (s, n) => new Date(utc(s) + n * DAY).toISOString().slice(0, 10);
export const week = s => new Date(utc(s)).getUTCDay();
export const day = s => `${+s.slice(5, 7)}/${+s.slice(8)}（${'日一二三四五六'[week(s)]}）`;
/* 往後幾個工作天，週末不算 */
export const workday = (s, n) => { let d = s; while (n > 0 || [0, 6].includes(week(d))) { d = plus(d, 1); if (![0, 6].includes(week(d))) n--; } return d; };
const STATES = ['visit', 'quote', 'redo', 'work', 'done', 'care', 'cancel'], isDay = d => /^\d{4}-\d\d-\d\d$/.test(d);
const good = b => b && typeof b.no === 'string' && STATES.includes(b.state) && b.sel && Array.isArray(b.visit) && isDay(b.visit[0]) && ['lines', 'adds', 'fixes'].every(k => Array.isArray(b[k])) && Number.isInteger(b.step) && (!b.start || isDay(b.start)) && b.lines.every(l => Array.isArray(l) && Number.isFinite(l[1]));

export class Jobs {
  constructor(shop, store, today = iso(new Date())) { this.S = shop; this.store = store; this.today = today; this.read(); }
  read() {
    let d = null; try { d = JSON.parse(this.store.getItem(KEY)); } catch { /* 壞掉或不能存就當空的 */ }
    this.list = (Array.isArray(d?.list) ? d.list : []).filter(good).map(b => ({ ...b, sel: clean(this.S, b.sel) }));
  }
  save() { try { this.store.setItem(KEY, JSON.stringify({ list: this.list })); } catch { /* 無痕模式存不了也能用 */ } }
  find(no) { return this.list.find(b => b.no === no); }
  /* 丈量時段：週日休息；有些時段固定顯示約滿，看起來才像真的 */
  open(d, h) {
    if (d <= this.today || d > plus(this.today, this.S.ahead) || !week(d) || !['am', 'pm'].includes(h)) return false;
    let n = 7; for (const c of d + h) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return n % 10 > 2 && !this.list.some(b => b.state === 'visit' && b.visit[0] === d && b.visit[1] === h);
  }
  days() { return Array.from({ length: this.S.ahead }, (_, i) => plus(this.today, i + 1)).filter(week); }
  add(sel, d, h) {
    if (!this.open(d, h)) return null; const top = Math.max(1000, ...this.list.map(b => +b.no.slice(1) || 0));
    const b = { no: 'A' + (top + 1), sel: clean(this.S, sel), visit: [d, h], state: 'visit', lines: [], step: 0, start: '', adds: [], fixes: [], want: '' }; this.list = [...this.list, b]; this.save(); return b;
  }
  /* 只有在對的狀態才能做；做了就存 */
  on(no, states, fn) { const b = this.find(no); if (!b || ![states].flat().includes(b.state) || fn(b) === false) return false; this.save(); return true; }
  total(b) { return sum(b.lines) + b.adds.filter(a => a.ok).reduce((n, a) => n + a.price, 0); }
  waiting(b) { return b.adds.find(a => a.ok === null); }
  /* 各期款項：最後一期補足零頭，加起來一定等於總價 */
  pays(b) { const t = this.total(b), a = this.S.pays.map(([n, r]) => [n, Math.round(t * r / 100) * 100]); a.at(-1)[1] = t - sum(a.slice(0, -1)); return a; }
  /* 每一段工程從哪天開始、哪天做完 */
  plan(b) { let d = workday(b.start, 0); return this.S.steps.map(([k, name, n]) => { const from = d, to = workday(d, n - 1); d = workday(to, 1); return { k, name, from, to }; }); }

  // 店家做的事
  send(no, lines) { return this.on(no, ['visit', 'redo'], b => { b.lines = lines || quote(this.S, b.sel).lines; b.state = 'quote'; b.want = ''; }); }
  extra(no, name, price) { return this.on(no, 'work', b => { if (this.waiting(b) || !name || !(price > 0)) return false; b.adds.push({ id: b.adds.length + 1, name, price, ok: null }); }); }
  /* 往下一段；追加還沒回覆就停著等 */
  step(no) { return this.on(no, 'work', b => { if (this.waiting(b)) return false; if (b.step < this.S.steps.length - 1) b.step++; else b.state = 'done'; }); }
  fixed(no, id) { return this.on(no, 'care', b => { const f = b.fixes.find(x => x.id === id && !x.ok); if (!f) return false; f.ok = true; }); }
  // 客人做的事
  agree(no) { return this.on(no, 'quote', b => { b.state = 'work'; b.step = 0; b.start = workday(plus(this.today, this.S.wait), 0); }); }
  redo(no, want) { return this.on(no, 'quote', b => { if (!['price', 'tile'].includes(want)) return false; b.state = 'redo'; b.want = want; }); }
  answer(no, id, ok) { return this.on(no, 'work', b => { const a = b.adds.find(x => x.id === id && x.ok === null); if (!a) return false; a.ok = !!ok; }); }
  accept(no) { return this.on(no, 'done', b => { b.state = 'care'; }); }
  report(no, name) { return this.on(no, 'care', b => { if (!this.S.fixes.includes(name) || b.fixes.some(f => f.name === name && !f.ok)) return false; b.fixes.push({ id: b.fixes.length + 1, name, ok: false }); }); }
  cancel(no) { return this.on(no, ['visit', 'quote', 'redo'], b => { b.state = 'cancel'; }); }

  /* 示範：替店家往下一步。回傳做不做得到 */
  demo(no) {
    const b = this.find(no); if (!b) return false;
    if (b.state === 'visit') return this.send(no);
    if (b.state === 'redo') {
      if (b.want === 'tile') { b.sel = { ...b.sel, wall: 'square' }; return this.send(no); }
      return this.send(no, [...b.lines.filter(l => l[0] !== '老闆折讓'), ['老闆折讓', -3000]]);
    }
    if (b.state === 'work' && this.S.steps[b.step][0] === 'pipe' && !b.adds.length) return this.extra(no, ...this.S.adds[b.sel.pipe ? 'pipe' : 'no']);
    if (b.state === 'work') return this.step(no);
    if (b.state === 'care') { const f = b.fixes.find(x => !x.ok); return f ? this.fixed(no, f.id) : false; }
    return false;
  }
}
