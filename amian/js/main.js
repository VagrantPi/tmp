/* 分頁、今天、共用的小零件和所有按鈕。規則都在 stock.js，這裡只負責畫面。 */
import { open, pieces } from './stock.js?v=37e6a8eb';
import { Desk } from './desk.js?v=37e6a8eb';
import { seed } from './seed.js?v=37e6a8eb';
import { views } from './views.js?v=37e6a8eb';
import { sheets } from './sheets.js?v=37e6a8eb';
import { clients } from './clients.js?v=37e6a8eb';
import { reports } from './reportview.js?v=37e6a8eb';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* 瀏覽器不給存的時候，就放在記憶體裡，關掉就沒了 */
let box; try { box = localStorage; box.getItem('x'); } catch { const m = new Map(); box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; }
const books = new Desk(window.SHOP, box, { seed }), { shop, skus } = books;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), money = n => `${n < 0 ? '−' : ''}NT$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const date = at => { const d = new Date(typeof at === 'string' ? `${at}T00:00` : at); return `${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）`; };
const today = () => new Date(books.now()).setHours(0, 0, 0, 0), eta = b => { const n = Math.round((new Date(`${b.eta}T00:00`) - today()) / 864e5); return n < 0 ? `晚了 ${-n} 天` : n === 0 ? '今天會到' : n === 1 ? '明天會到' : `${date(b.eta)}會到`; };
const cut = id => `<i class="cut f-${skus.get(id).cloth}" aria-hidden="true"></i>`, item = (id, tail = '') => `<span class="item">${cut(id)}<span>${skus.get(id).name}${tail}</span></span>`;
/* 一疊布品：一層就是一件。free 可以賣、held 已接單、coming 在路上；was 之後的那幾層是剛放上去的 */
const MOST = 22;
function pile(id, { free = 0, held = 0, coming = 0, was = Infinity }) {
  const all = [...Array(Math.max(0, free)).fill(''), ...Array(Math.max(0, held)).fill('held')].map((c, i) => i >= was ? `${c} new` : c).concat(Array(Math.max(0, coming)).fill('coming')), more = all.length - MOST;
  return `<span class="pile g-${skus.get(id).good} f-${skus.get(id).cloth}" aria-hidden="true">${all.slice(0, MOST).map((c, i) => `<i${c ? ` class="${c.trim()}"` : ''}${c.includes('new') ? ` style="--i:${i - was}"` : ''}></i>`).join('')}${more > 0 ? `<small>還有 ${more} 件</small>` : ''}</span>`;
}
/* 好幾張訂單加起來，每個貨號要拿幾件 */
const picks = list => { const m = new Map(), plan = books.share(); for (const o of list) for (const l of plan.get(o)?.lines || []) if (l.have) m.set(l.sku, (m.get(l.sku) || 0) + l.have); return [...m].sort((a, b) => b[1] - a[1]); };

/* 做完一件事，下面出現一句話；按錯可以復原，go 是接下來可以去的地方。視窗開著時寫在視窗裡，才不會蓋住按鈕 */
const toast = $('.toast'); let timer = 0;
function say(text, { back = false, go = null, bad = false } = {}) {
  const html = `<span>${text}</span>${go ? `<button type="button" data-do="${go[1]}">${go[0]}</button>` : ''}${back ? '<button type="button" data-do="undo">復原</button>' : ''}`, msg = $('.sheet[open] .msg'); if (msg) { msg.className = `msg${bad ? ' bad' : ''}`; msg.innerHTML = html; return; }
  toast.className = `toast${bad ? ' bad' : ''}`; toast.innerHTML = html; try { toast.hidePopover(); toast.showPopover(); } catch { toast.classList.add('show'); } clearTimeout(timer); timer = setTimeout(hush, bad ? 7000 : 10000);
}
const hush = () => { try { toast.hidePopover(); } catch { toast.classList.remove('show'); } };
/* 執行一個改動：不行就說原因，可以就關掉視窗、重畫、說結果 */
function act(r, text, more) { if (r.stop) { say(esc(r.stop), { bad: true }); draw(); return false; } sheet.close(); draw(); say(typeof text === 'function' ? text(r) : text, { back: true, ...more?.(r) }); return true; }

/* 一排切換的按鈕 */
const chips = (list, now, d) => `<div class="chips" role="group">${list.map(([k, t]) => `<button type="button" data-do="${d}:${k}" aria-pressed="${k === now}">${t}</button>`).join('')}</div>`;

const ctx = { $, $$, books, shop, skus, esc, money, date, eta, cut, item, pile, picks, say, act, hush, chips, draw: () => draw(), go: v => go(v) };
const sheet = ctx.sheet = sheets($('.sheet'), ctx), all = views(ctx), people = clients(ctx); ctx.shelf = all.shelf; ctx.kind = all.kind; Object.assign(all, people.V, reports(ctx)); Object.assign(sheet, people.S);

/* 今天：能出的先出，下面是卡住的、快沒的、會到的 */
all.today = el => {
  const plan = [...books.share()], yes = plan.filter(([, x]) => x.ready).map(([o]) => o), wait = plan.filter(([, x]) => !x.ready), low = books.suggest(), road = books.s.buys.filter(open), take = picks(yes), did = books.s.did, cash = books.bills().filter(b => b.late || b.back);
  const steps = [['take', 'intake', '匯入訂單'], ['ship', 'pick', '出貨'], ['place', 'view:buy', '向廠商補貨'], ['receive', road.length ? `receive:${road[0].no}` : 'view:buy', '到貨入庫']], n = steps.filter(([k]) => did[k]).length;
  const part = (h, list, none, f, more = '') => `<section><h2>${h}</h2>${list.length ? `<ul class="rows">${list.map(f).join('')}</ul>${more}` : `<p class="none">${none}</p>`}</section>`;
  el.innerHTML = `<div class="tour"><p>${n === 4 ? '走完一輪了。資料會留著，想重來就按最下面的「重設示範資料」。' : n ? '接著試試看' : '第一次來，照這四步走一輪'}</p><ol>${steps.map(([k, d, t]) => `<li${did[k] ? ' class="ok"' : ''}><button type="button" data-do="${d}">${t}${did[k] ? '<span class="sr">，做過了</span>' : ''}</button></li>`).join('')}</ol></div>
    <div class="head"><h1 tabindex="-1">${yes.length ? `今天有 ${yes.length} 張可以出貨` : '現在沒有可以出的訂單'}</h1>${yes.length ? `<button type="button" class="btn" data-do="pick">出貨 ${yes.length} 張</button>` : ''}</div>
    ${take.length ? `<p class="say">從櫃子拿這 ${take.reduce((a, [, q]) => a + q, 0)} 件：</p><ul class="shelf flow">${take.map(([id, q]) => `<li>${pile(id, { free: q })}<span class="board"></span><span class="tag"><b>${q}</b>${skus.get(id).name}</span></li>`).join('')}</ul>` : `<p class="say">${wait.length ? '剩下的都在等貨。' : '訂單都出完了。'}匯入新的訂單，或看看要補什麼貨。</p>`}
    <div class="cols">
    ${part('等貨的訂單', wait, '沒有訂單在等貨。', ([o, x]) => `<li><button type="button" class="who" data-do="order:${o.no}"><b>${esc(o.name)}</b><span>缺 ${x.lines.filter(l => l.need > l.have).map(l => `${skus.get(l.sku).name} ${l.need - l.have} 件`).join('、')}</span></button></li>`)}
    ${part('快沒貨', low.slice(0, 5), '庫存都在安全量以上。', k => `<li><button type="button" class="who" data-do="sku:${k.id}">${item(k.id)}<span${k.have <= 0 ? ' class="hot"' : ''}>${k.free < 0 ? `還欠 ${-k.free} 件` : `可賣 ${k.free} 件`}</span></button></li>`, `<button type="button" class="btn alt" data-do="view:buy">補貨，共 ${low.length} 項</button>`)}
    <div>${part('在路上的貨', road, '沒有在等廠商送貨。', b => `<li><button type="button" class="who" data-do="receive:${b.no}"><b>${shop.vendors[b.vendor].name}</b><span${b.eta <= new Date(today()).toLocaleDateString('sv') ? ' class="hot"' : ''}>${eta(b)}，${pieces(b) - b.lines.reduce((a, l) => a + l.got, 0)} 件</span></button></li>`)}
    ${part('該處理的錢', cash, '沒有逾期的帳，也沒有要退的錢。', b => `<li><button type="button" class="who" data-do="${b.back ? 'giveback' : 'pay'}:${b.o.no}"><b>${esc(b.o.name)}</b><span class="hot">${money(b.amt)}，${people.when(b)}</span></button></li>`)}</div></div>`;
};

/* 所有按鈕：data-do="動作:參數" */
const DO = {
  view: go, intake: () => sheet.intake(), pick: () => books.ready().length ? sheet.pick() : (go('orders'), say('現在沒有可以出的訂單，先匯入或補貨', { bad: true })), order: no => sheet.order(+no), sku: id => sheet.sku(id), receive: no => sheet.receive(+no),
  ship: no => { const o = books.order(+no); act(books.ship([+no]), `${esc(o.name)}的訂單出貨了`); },
  part: no => { const o = books.order(+no); act(books.ship([+no], true), r => `${esc(o.name)}先出 ${r.n} 件，剩下的繼續等`); },
  cancel: no => { const o = books.order(+no); act(books.cancel(+no), () => { const b = books.bill(books.order(+no)); return `${esc(o.name)}的訂單取消了，貨放回可賣${b?.back ? `，收過的 ${money(b.amt)} 要退` : ''}`; }, () => books.bill(books.order(+no))?.back ? { go: ['退款', `giveback:${no}`] } : {}); },
  undo: () => { const ok = books.undo(); sheet.close(); draw(); say(ok ? '復原了' : '後來又有別的變動，不能復原了', { bad: !ok }); }, close: () => sheet.close(),
  reset: () => sheet.sure(), wipe: () => { books.reset(); ctx.forget?.(); go('today'); say('回到一開始的示範資料了'); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do], nav a'); if (!b) return; if (b.matches('nav a')) { e.preventDefault(); go(b.hash.slice(1)); return; }
  const [d, ...rest] = b.dataset.do.split(':'), f = DO[d] || all[d] || sheet[d]; if (b.closest('.toast') && d !== 'undo') hush(); f?.(rest.join(':'), b);
  if (!b.isConnected && !$('.sheet').open) $('main section:not([hidden]) h1')?.focus({ preventScroll: true });
});

let view = 'today';
/* 內嵌在別的頁面時可能不能改網址，所以分頁不靠網址也能換 */
function go(v) { hush(); const moved = v !== view; view = v; try { if (location.hash.slice(1) !== v) history.pushState(null, '', `#${v}`); } catch { /* 不能改就算了 */ } sheet.close(); draw(); if (moved) { scrollTo(0, 0); $(`[data-view="${v}"] h1`)?.focus({ preventScroll: true }); } }
function draw() {
  if (!all[view] || !$(`[data-view="${view}"]`)) view = 'today'; const el = $(`[data-view="${view}"]`);
  $$('main > section').forEach(s => { s.hidden = s !== el; if (s !== el) s.replaceChildren(); }); $$('nav a').forEach(a => a.hash === `#${view}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); all[view](el);
}
const fromUrl = () => { view = location.hash.slice(1) || 'today'; sheet.close(); draw(); };
addEventListener('popstate', fromUrl); addEventListener('hashchange', fromUrl);
/* 另一個分頁改了資料，這裡跟著更新；正在打字就先不動 */
addEventListener('storage', e => { if (e.key && e.key !== 'amian') return; books.read(); if (!$('.sheet').open && !document.activeElement?.closest('main input, main select')) draw(); });
view = location.hash.slice(1) || 'today'; draw();
