import { SHOP } from '../content.js?v=c98bc9bc'; import { Cart, Orders } from './order.js?v=c98bc9bc'; import { PAYS } from './pay.js?v=c98bc9bc'; import { ShopState } from './shopstate.js?v=c98bc9bc';
import { createAsk } from './ask.js?v=c98bc9bc'; import { createCounter } from './counter.js?v=c98bc9bc'; import { createTables } from './tables.js?v=c98bc9bc'; import { createReport } from './reportview.js?v=c98bc9bc'; import { createSetup } from './setup.js?v=c98bc9bc';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
const orders = new Orders(SHOP, store), state = new ShopState(SHOP, store), LATE = 15;
const name = id => orders.items.get(id).name, seat = t => t ? `${t} 號桌` : '外帶', where = o => `${seat(o.table)}${o.mark && orders.open(o) && orders.parties(o.table).length > 1 ? ` ${o.mark} 組` : ''}`, count = o => o.items.reduce((n, l) => n + l.qty, 0);
const clock = at => { const d = new Date(at); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const today = at => new Date(at).toDateString() === new Date().toDateString();
function waited(at) { const m = Math.max(0, Math.floor((Date.now() - at) / 6e4)); if (!today(at)) return `<span class="late">${new Date(at).getMonth() + 1}/${new Date(at).getDate()} 的單</span>`; return m < 1 ? '<span>剛送來</span>' : `<span${m >= LATE ? ' class="late"' : ''}>等了 ${m} 分鐘</span>`; }
const way = h => h === 'cash' ? '現金' : PAYS[h].name;
const paid = o => !o.paid ? `<span class="owe">櫃檯收 ${o.total - o.off} 元</span>` : `<span>${way(o.paid.how)}${o.paid.how === 'line' ? ' ' : ''}${o.pay === 'counter' ? '已收' : '已結'}</span>`;

const slip = o => `<div class="head"><h3>${o.no}</h3><p class="where">${where(o)}<small>${o.from === 'qr' ? '掃碼點' : '櫃檯點'}</small></p></div><p class="wait"><span class="t">${waited(o.at)}</span>${paid(o)}</p>
  <ul>${o.items.map((l, i) => `<li><button type="button" class="dish" data-i="${i}" aria-pressed="${!!l.ok}"><span>${name(l.id)}${l.spicy ? '<em>加辣</em>' : ''}</span><span class="q">${l.qty}</span><svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path d="M1 13C18 8 34 14 52 10S84 12 99 8"/></svg></button></li>`).join('')}</ul>
  <button type="button" class="ok" aria-label="${o.no} 號做好了，叫號">做好了</button><button type="button" class="fix" aria-label="${o.no} 號${o.paid ? '作廢' : '改單'}">${o.paid ? '作廢' : '改單'}</button>`;
const num = o => `<div class="big">${o.no}</div><p><b>${where(o)}</b>，${count(o)} 份。${o.paid ? '' : `<span class="owe">收 ${o.total - o.off} 元</span>`}</p>
  <div class="acts"><button type="button" class="again" aria-label="${o.no} 號再叫一次">再叫一次</button><button type="button" class="go" aria-label="${o.no} 號${o.table ? '送到了' : '拿走了'}">${o.table ? '送到了' : '拿走了'}</button><button type="button" class="undo" aria-label="${o.no} 號還沒好，退回去做">還沒好，退回去</button></div>`;

/* 依單子留著同一張紙，只有真的變動才動它。改過內容或收了錢就換一張新的 */
const sig = o => `${o.key}|${where(o)}|${o.paid?.how || ''}|${o.items.map(l => l.id + l.qty + !!l.spicy).join()}`;
function lay(root, list, html, cls, enter, first) {
  const seen = new Set(list.map(sig));
  const keys = new Set(list.map(o => o.key));
  for (const n of [...root.children]) if (!seen.has(n.dataset.sig) && keys.has(n.dataset.key)) continue; else if (!seen.has(n.dataset.sig) && !n.inert) { n.inert = true; if (calm || first) n.remove(); else { const b = n.getBoundingClientRect(), p = root.getBoundingClientRect(); Object.assign(n.style, { position: 'absolute', width: b.width + 'px', left: b.left - p.left + 'px', top: b.top - p.top + 'px', zIndex: 2 }); root.style.position = 'relative'; gsap.to(n, { y: -60, opacity: 0, rotation: cls === 'slip' ? 5 : 0, duration: .28, ease: 'power2.in', onComplete: () => n.remove() }); } }
  let prev = null;
  for (const o of list) {
    let n = [...root.children].find(n => n.dataset.sig === sig(o) && !n.inert);
    if (!n) { n = document.createElement('article'); n.className = cls; n.dataset.no = o.no; n.dataset.key = o.key; n.dataset.sig = sig(o); n.innerHTML = html(o); const old = [...root.children].find(x => x.dataset.key === o.key); if (old) old.remove(); else if (!calm && !first) enter(n); }
    const want = prev ? prev.nextSibling : root.firstChild; if (want !== n) root.insertBefore(n, want); prev = n;
  }
}
function draw(first) {
  const L = orders.list, cook = L.filter(o => o.state === 'cooking'), ready = L.filter(o => o.state === 'ready').sort((a, b) => b.called - a.called), done = L.filter(o => o.state === 'done' && today(o.at)).reverse();
  lay($('.slips'), cook, slip, 'slip', n => gsap.from(n, { y: -90, rotation: -7, duration: .6, ease: 'back.out(1.6)', clearProps: 'transform' }), first);
  for (const o of cook) { const n = $(`.slips [data-key="${o.key}"]:not([inert])`); n.querySelector('.t').innerHTML = waited(o.at); n.querySelectorAll('.dish').forEach((b, i) => b.setAttribute('aria-pressed', !!o.items[i].ok)); }
  lay($('.nums'), ready, num, 'num', n => gsap.from(n.querySelector('.big'), { scale: 1.6, duration: .35, ease: 'power4.in', clearProps: 'transform' }), first);
  $('.cook h2 .n').textContent = cook.length; $('.call h2 .n').textContent = ready.length; $('.empty').hidden = cook.length > 0; $('.none').hidden = ready.length > 0; document.body.classList.toggle('has-call', ready.length > 0);
  $('.past').hidden = !done.length; $('.past .n').textContent = done.length; $('.past ul').innerHTML = done.map(o => `<li data-no="${o.no}" data-key="${o.key}"><b>${o.no} 號</b><span>${clock(o.at)}</span><span>${o.total - o.off} 元</span><button type="button" class="undo" aria-label="${o.no} 號放回叫號中">放回</button></li>`).join('');
  const t = L.filter(o => today(o.at) && o.state !== 'void'), got = L.filter(o => o.state !== 'void' && o.paid && today(o.paid.at)); $('.today').textContent = t.length ? `今天 ${t.length} 張單，收了 ${got.reduce((s, o) => s + o.total - o.off, 0).toLocaleString('en-US')} 元${state.paused ? '。暫停接單中' : ''}` : state.paused ? '暫停接單中' : '今天還沒有單';
  document.title = `${cook.length ? `(${cook.length}) ` : ''}店家端｜丁伯牛肉麵`;
}

/* 聲音：預設關，打開後新單會叮一聲、叫號會念出來 */
let voice = false, audio = null;
function ding() { if (!voice || !audio) return; [880, 1175].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .16; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .4); }); }
function speak(o) { if (!voice || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(`${[...String(o.no)].join(' ')} 號，餐點好了`); u.lang = 'zh-TW'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
$('.voice').onclick = e => { voice = !voice; e.currentTarget.setAttribute('aria-pressed', voice); e.currentTarget.textContent = `語音叫號：${voice ? '開' : '關'}`; if (voice) { const A = window.AudioContext || window.webkitAudioContext; if (A) { audio ||= new A(); audio.resume(); ding(); } } else window.speechSynthesis?.cancel(); };

document.addEventListener('click', e => {
  const b = e.target.closest('button'), n = b?.closest('.v-cook [data-key]'); if (!n) return; const no = +n.dataset.no, key = n.dataset.key; let o, text;
  if (b.matches('.fix')) { const x = orders.find(key); if (x?.paid) ask.drop(x); else if (x) go('order', { edit: key }); return; }
  if (b.matches('.dish')) { o = orders.strike(key, +b.dataset.i); if (o) text = `${name(o.items[b.dataset.i].id)}${o.items[b.dataset.i].ok ? '做好了' : '還沒做'}`; }
  else if (b.matches('.ok,.again')) { o = orders.call(key); if (o) { speak(o); text = `叫號 ${no} 號`; if (b.matches('.again') && !calm) gsap.fromTo(n.querySelector('.big'), { scale: 1.3 }, { scale: 1, duration: .4, ease: 'power3.out' }); } }
  else if (b.matches('.go')) { o = orders.finish(key); text = `${no} 號完成`; }
  else if (b.matches('.undo')) { o = orders.back(key); text = `${no} 號退回`; }
  const from = b.closest('section'); draw(); if (o) $('.say').textContent = text;
  if (!b.isConnected || b.closest('[inert]')) (from.querySelector('article:not([inert]) .ok, article:not([inert]) .go') || from.querySelector('h2')).focus({ preventScroll: true });
});
$('.try').onclick = () => {
  const now = Date.now(), put = (ago, table, pay, off, ...ids) => { const c = new Cart(SHOP, null); c.setTable(table); for (const id of ids) { if (id === '辣') c.toggleSpicy([...c.lines.keys()].at(-1)); else c.add(id); } orders.place(c, pay, { off, at: now - ago * 6e4, demo: true }); };
  put(17, 3, 'line', 0, 'hongshao', '辣', 'hongshao', 'qingcai', 'luwei'); put(6, 0, 'counter', 0, 'lurou', 'lurou', 'lurou', 'mitaimu'); put(0, 7, 'px', 20, 'banjin', 'pidan', 'congyou', 'congyou');
  sync(true); $('#h-cook').focus({ preventScroll: true });
};

/* 五個分頁共用的東西 */
const say = t => { $('.say').textContent = t; }, money = n => n.toLocaleString('en-US');
const ctx = { shop: SHOP, orders, state, name, where, seat, way, clock, money, say, go, today, changed: () => sync(true) };
const ask = ctx.ask = createAsk($('.ask'), ctx);
const views = { order: createCounter($('.v-order'), ctx), tables: createTables($('.v-tables'), ctx), report: createReport($('.v-report'), ctx), setup: createSetup($('.v-setup'), ctx) };
let view = '';
function show(args) {
  const v = views[location.hash.slice(1)] ? location.hash.slice(1) : 'cook', moved = v !== view; view = v;
  document.querySelectorAll('.view').forEach(n => { n.hidden = n.dataset.view !== v; }); document.querySelectorAll('.tabs a').forEach(a => { if (a.hash === '#' + v) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'center' }); } else a.removeAttribute('aria-current'); });
  views[v]?.open?.(args); draw(true); views[v]?.draw(); if (moved) scrollTo(0, 0);
}
function go(v, args) { if (location.hash !== '#' + v) history.pushState(null, '', '#' + v); show(args); $(`[data-view="${v}"] h2`)?.focus({ preventScroll: true }); }
addEventListener('hashchange', () => show()); addEventListener('popstate', () => show());

const known = new Set(orders.list.map(o => o.key));
function sync(quiet) {
  const fresh = orders.load().filter(o => !known.has(o.key)); fresh.forEach(o => known.add(o.key)); state.load(); draw(); views[view]?.draw();
  const o = fresh.filter(o => o.state === 'cooking').at(-1); if (o && quiet !== true) { ding(); say(`新的單，${o.no} 號`); }
}
new ResizeObserver(() => document.documentElement.style.setProperty('--top', $('.top').offsetHeight + 'px')).observe($('.top'));
show();
addEventListener('storage', e => { if (!e.key || e.key === 'dingbo.orders' || e.key === 'dingbo.shop') sync(); });
addEventListener('pageshow', e => { if (e.persisted) sync(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); setInterval(sync, 2e4);
window.__kt = { orders, state };
