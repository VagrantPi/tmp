/* 店家端：分頁、今天要做的事、每一筆預約的視窗。資料和客人頁共用 stay.js。 */
import { Stay, WAYS, day, due, nights, off, paid } from './stay.js?v=64da60be';
import { seed } from './seed.js?v=64da60be';
import { sheets } from './adsheet.js?v=64da60be';
import { views } from './adviews.js?v=64da60be';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let box; try { box = localStorage; box.getItem('x'); } catch { box = { getItem: () => null, setItem() {} }; }
const stay = new Stay(window.YARD, box, undefined, seed), Y = stay.y, V = new URL(import.meta.url).search;
export const STATE = { wait: '等你確認', ok: '訂好了', in: '住宿中', out: '回家了', cancel: '取消了', refuse: '婉拒了' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(n).toLocaleString('en-US');
const where = b => `${Y.room[b.room].name} ${b.unit + 1}`, span = b => `${day(b.from)} 到 ${day(b.to)}，${nights(b.from, b.to)} 晚`, what = b => `${b.kind && b.kind !== '示範' ? esc(b.kind) : Y.size[b.size][0]}${b.count > 1 ? '，兩隻' : ''}`;
const badge = b => `<span class="state ${b.state}">${STATE[b.state]}</span>`, from = b => b.by === 'web' || b.pays[0]?.web ? '網站' : b.by === 'tel' ? '電話' : '';
/* 錢的狀況，一句話 */
const cash = b => { const p = b.pays.at(-1); return off(b) ? p ? `退回 ${WAYS[p.how]} 了` : '不用收' : !paid(b) ? '還沒收' : b.pays[0].web ? `線上付清，${WAYS[p.how]}` : `收過了，${WAYS[p.how]}`; };
/* 為什麼要店家看：客人選了要特別照顧的 */
const care = b => b.care.length ? `<em class="ask">${b.state === 'wait' ? '要看一下：' : ''}${b.care.map(k => Y.care[k]).join('、')}</em>` : b.state === 'wait' ? '<em class="ask">以前的預約，還沒付錢</em>' : '';

/* 做完一件事：下面出現一句話，按錯可以復原 */
const toast = $('.toast'); let old = null, timer = 0;
function say(text, back) { old = back || null; toast.innerHTML = `<span>${text}</span>${back ? '<button type="button" class="undo">復原</button>' : ''}`; toast.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('show'), 9000); }
toast.onclick = e => { if (!e.target.closest('.undo') || !old) return; const b = old; say(stay.undo(b) ? `${esc(b.pet)}回到剛才的樣子` : '房間已經排給別人，沒辦法復原'); draw(); };
/* 改一筆預約；fn 回傳 false 代表沒改成 */
function act(no, fn, text) { stay.read(); const b = structuredClone(stay.find(no)); if (!b || fn() === false) { say('這筆剛剛有變動，請再看一次'); draw(); return false; } say(text, b); draw(); return true; }

const ctx = { $, $$, stay, Y, V, STATE, esc, money, where, span, what, badge, from, cash, care, say, act, off, draw: () => draw() };
const sheet = ctx.sheet = sheets($('.sheet'), ctx), all = views(ctx);

/* 今天 */
const row = (b, more, btn) => `<li data-no="${b.no}"><button type="button" class="who" data-open><b>${esc(b.pet)}</b><span>${what(b)}，${where(b)}</span>${more ? `<span>${more}</span>` : ''}</button><div class="do">${btn}</div></li>`;
const B = (d, t, alt) => `<button type="button" class="btn small${alt ? ' alt' : ''}" data-act="${d}">${t}</button>`;
all.today = el => {
  const t = stay.today, L = stay.list, by = f => L.filter(f).sort((a, b) => a.from < b.from ? -1 : 1), here = by(b => b.state === 'in');
  const wait = by(b => b.state === 'wait'), come = by(b => b.state === 'ok' && b.from <= t), leave = here.filter(b => b.to <= t), book = here.filter(b => !b.log?.[t]), owe = by(b => b.state === 'out' && due(b) > 0), empty = Object.keys(Y.room).reduce((n, k) => n + stay.free(k, t), 0);
  const part = (h, l, none, f, cls = '') => `<section class="part ${cls}"><h2>${h}<b>${l.length}</b></h2>${l.length ? `<ul class="rows">${l.map(f).join('')}</ul>` : `<p class="none">${none}</p>`}</section>`;
  el.innerHTML = `<h1 tabindex="-1">${day(t)}</h1><p class="sumup">現在住了 <b>${here.reduce((n, b) => n + b.count, 0)}</b> 隻，今晚還有 <b>${empty}</b> 間空房。</p><div class="cols">
    ${part('等你確認', wait, '沒有要你看的。牠有特別要照顧的地方，才會出現在這裡；其他的付完就訂好了。', b => row(b, `${span(b)}</span><span>${money(b.price)}，${cash(b)}</span>${care(b)}${b.note ? `<span>備註：${esc(b.note)}` : '<span>'}`, B('ok', '可以，收') + B('refuse', '婉拒', 1)), 'hot')}
    ${part('今天來', come, '今天沒有要來的。', b => row(b, `${b.from < t ? `原本 ${day(b.from)} 要來，` : ''}住到 ${day(b.to)}${b.vac ? '，看疫苗證明' : ''}</span>${care(b)}<span>${b.note ? `備註：${esc(b.note)}` : ''}`, B('in', '到了')))}
    ${part('今天走', leave, '今天沒有要回家的。', b => row(b, `${b.extra.includes('bath') ? '走之前要洗澡，' : ''}${paid(b) ? cash(b) : `要收 ${money(due(b))}`}`, B('out', '接走了')))}
    ${part('聯絡簿還沒寫', book, '今天的都寫好了。', b => row(b, `住到 ${day(b.to)}`, B('log', '寫聯絡簿')))}
    ${owe.length ? part('錢還沒收', owe, '', b => row(b, `${day(b.to)} 回家，${money(due(b))}`, B('pay', '收錢'))) : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act], [data-open], .plus'); if (!b || b.closest('dialog')) return; if (b.matches('.plus')) { sheet.create({}); return; }
  const no = b.closest('[data-no]')?.dataset.no, x = stay.find(no), d = b.dataset.act; if (!x) return; const pet = esc(x.pet);
  if (!d) sheet.open(no); else if (d === 'ok') act(no, () => stay.next(no), `${pet}的預約收下了`); else if (d === 'refuse') sheet.drop(no); else if (d === 'in') act(no, () => stay.next(no), `${pet}住進${where(x)}`);
  else if (d === 'out') paid(x) ? act(no, () => stay.next(no), `${pet}回家了`) : sheet.pay(no, true); else if (d === 'pay') sheet.pay(no); else if (d === 'log') sheet.log(no);
  if (!b.isConnected && !$('.sheet').open) $('main section:not([hidden]) h1')?.focus({ preventScroll: true });
});

let view = '';
function draw() {
  const v = all[location.hash.slice(1)] ? location.hash.slice(1) : 'today', el = $(`main > [data-view="${v}"]`), moved = v !== view; view = v;
  $$('main > section').forEach(s => { s.hidden = s !== el; }); $$('.menu a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  all[v](el); const n = stay.list.filter(b => b.state === 'wait').length; $('.menu a').dataset.n = n || ''; document.title = `${n ? `(${n}) ` : ''}店家端｜小院子寵物旅館`; if (moved) scrollTo(0, 0);
}
const known = new Set(stay.list.map(b => b.no));
function sync() { stay.read(); const fresh = stay.list.filter(b => !known.has(b.no)); fresh.forEach(b => known.add(b.no)); if (!$(`main > section:not([hidden])`)?.contains(document.activeElement?.closest('input, textarea'))) draw(); sheet.sync(); const w = fresh.filter(b => b.by === 'web').at(-1); if (w) say(`網站有新的預約：${esc(w.pet)}，${day(w.from)} 入住${w.state === 'wait' ? '，要你看一下' : ''}`); }
addEventListener('hashchange', draw); addEventListener('storage', e => { if (!e.key || e.key === 'xiaoyuanzi') sync(); }); addEventListener('pageshow', e => { if (e.persisted) sync(); });
draw();
