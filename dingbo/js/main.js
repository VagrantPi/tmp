import { SHOP } from '../content.js?v=c98bc9bc'; import { Cart, Orders, sameDay } from './order.js?v=c98bc9bc'; import { Table } from './table.js?v=c98bc9bc'; import { createTill } from './pay.js?v=c98bc9bc'; import { photo, src, toWebp, tiny } from './photo.js?v=c98bc9bc'; import { Rail } from './rail.js?v=c98bc9bc'; import { ShopState } from './shopstate.js?v=c98bc9bc';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
/* 這支手機是誰。示範共桌時用 ?new 開的分頁算另一位客人，單子和購物車跟原本的分開 */
const url = new URL(location.href), tab = (() => { try { return sessionStorage; } catch { return null; } })(), rand = () => Math.random().toString(36).slice(2, 10); let extra = tab?.getItem('dingbo.new') || '';
if (url.searchParams.has('new')) { extra = rand(); tab?.setItem('dingbo.new', extra); url.searchParams.delete('new'); history.replaceState(null, '', url); }
const own = extra ? { getItem: k => store?.getItem(`${k}.${extra}`) ?? null, setItem: (k, v) => store?.setItem(`${k}.${extra}`, v) } : store;
let me = extra || own?.getItem('dingbo.me') || ''; if (!me) { me = rand(); try { own?.setItem('dingbo.me', me); } catch { /* 同上 */ } }
const keep = (k, v) => { try { own?.setItem(k, v); } catch { /* 同上 */ } }, mine = o => o.who ? o.who === me : !extra;
const state = new ShopState(SHOP, store), cart = new Cart(SHOP, own, state), orders = new Orders(SHOP, store), table = new Table($('.dishes'), calm), rail = new Rail($('.plates'), calm);
/* 這支手機還沒結束的內用單。說過「我是新的客人」的話，之前的不算 */
let fresh = +(own?.getItem('dingbo.fresh') || 0), lastMove = +(own?.getItem('dingbo.moved') || 0);
const sitting = () => orders.list.filter(o => !o.demo && o.from === 'qr' && mine(o) && o.at >= fresh && sameDay(o.at, Date.now()) && orders.open(o)), here = () => sitting().filter(o => o.table).at(-1);
const q = url.searchParams.get('table'), was = here(); let ask = 0;
if (was && q !== null && +q !== was.table && !(was.moved?.by === 'shop' && was.first === +q) && cart.setTable(q)) ask = +q; else if (q !== null && !was) cart.setTable(q); if (was) cart.setTable(was.table);

/* 正字五筆，每筆都有一點手寫的歪 */
const ZHENG = ['M5 7.5C14 6 25 7 35 5.5', 'M20.5 7C19.5 15 20.5 24 20 34', 'M21 19.5C26 19 30 19.5 33 18', 'M9.5 17C10 23 9 29 10 34', 'M2.5 35.5C13 34 27 35 38 33.5'];
const row = (i, n, out = state.out(i.id)) => `<li class="row${out ? ' out' : ''}" data-id="${i.id}">
  <button type="button" class="add"${out ? ' disabled' : ''} aria-label="${i.name}，${i.price} 元${out ? '，今天賣完了' : '，加一份'}"></button>
  <img class="photo" ${n > 3 ? 'loading="lazy"' : 'fetchpriority="high"'} src="${src(i.id)}" alt="" width="480" height="480" decoding="async" style="background-image:${tiny(i.id)}">
  <button type="button" class="zoom" aria-label="看${i.name}的大圖和說明"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13ZM15.5 15.5L21 21"/></svg></button>
  ${i.spicy ? '<button type="button" class="hot" aria-pressed="false" aria-label="' + i.name + '加辣" disabled>辣<svg viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d="M31 7C18 1 4 11 5 24C6 38 24 43 34 34C44 25 39 9 25 6"/></svg></button>' : ''}
  <span class="name">${i.name}</span><span class="price">${i.price} 元</span>
  <span class="tally">${out ? '今天賣完了' : ''}</span>
  ${out ? '' : `<button type="button" class="less" aria-label="${i.name}，擦掉一份" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12H19"/></svg></button>`}
</li>`;
/* 照片到了就拿掉模糊預覽，不然會從去背的邊緣透出來 */
const menu = $('.menu'), got = e => { if (e.target.matches('.photo')) e.target.style.backgroundImage = 'none'; };
menu.addEventListener('load', got, true); menu.addEventListener('error', e => { if (e.target.matches('.photo') && /\.avif$/.test(e.target.src)) toWebp(e.target); }, true);
let nth = 0; $('.menu').innerHTML = SHOP.menu.map(g => `<section><h3>${g.group}</h3><ul>${g.items.map(i => row(i, nth++)).join('')}</ul></section>`).join('');
$('#where').innerHTML = '<option value="0">外帶</option>' + Array.from({ length: SHOP.tables }, (_, i) => `<option value="${i + 1}">${i + 1} 號桌</option>`).join('');
$('#where').value = cart.table; $('#where').onchange = e => { const t = +e.target.value, o = here(); if (o && t && t !== o.table) { e.target.value = cart.table; swap(o, t); } else cart.setTable(t); };

let writing = null;
function strokes(el, n) {
  const need = Math.ceil(n / 5); while (el.children.length > need) el.lastChild.remove();
  while (el.children.length < need) el.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 41 41" aria-hidden="true"></svg>');
  [...el.children].forEach((s, i) => { const k = Math.min(5, n - i * 5); while (s.children.length > k) s.lastChild.remove(); while (s.children.length < k) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ZHENG[s.children.length]); s.append(p); } });
  return el.lastChild?.lastChild;
}
function write(p) {
  writing?.progress(1); if (!p || calm) return;
  const L = p.getTotalLength(); p.style.strokeDasharray = L + 1;
  writing = gsap.fromTo(p, { strokeDashoffset: L + 1 }, { strokeDashoffset: 0, duration: .24, ease: 'power1.inOut', onComplete() { p.style.strokeDasharray = p.style.strokeDashoffset = ''; writing = null; } });
}
function sync(li) {
  const id = li.dataset.id, n = cart.qty(id), last = strokes(li.querySelector('.tally'), n); li.classList.toggle('on', n > 0);
  li.querySelector('.less').disabled = !n; const h = li.querySelector('.hot'); if (h) { h.disabled = !n; h.setAttribute('aria-pressed', cart.spicy(id)); } return last;
}
function sum(say) {
  $('.edge').disabled = !cart.count; $('.edge').setAttribute('aria-label', cart.count ? `看整張桌子，共 ${cart.count} 份` : '桌上還沒有菜');
  $('.total b').textContent = cart.total; $('.total span').textContent = cart.count ? `${cart.count} 份` : '還沒點'; $('.slip .send').disabled = !cart.count || state.paused; if (say) $('.say').textContent = say;
}
$('.menu').addEventListener('click', e => {
  const b = e.target.closest('button'), li = b?.closest('.row'); if (!li) return; const id = li.dataset.id, i = cart.items.get(id); $('.note').textContent = '';
  if (b.className === 'zoom') return look(i);
  if (b.className === 'add') {
    if (!cart.add(id)) { $('.note').textContent = `${i.name}一次最多 ${SHOP.maxEach} 份，再多請直接跟櫃檯說。`; return; }
    write(sync(li)); table.add(i); rail.add(i);
  } else if (b.className === 'less') { writing?.progress(1); cart.remove(id); sync(li); table.remove(id); rail.remove(id); if (!cart.qty(id)) li.querySelector('.add').focus({ preventScroll: true }); }
  else { cart.toggleSpicy(id); sync(li); }
  sum(`${i.name} ${cart.qty(id)} 份${cart.spicy(id) ? '，加辣' : ''}。共 ${cart.total} 元`);
});

/* 結帳與查詢 */
const till = createTill({ box: $('.till'), shop: SHOP, cart, orders, calm, check: () => shopSync(), guest: { mine, now: () => ({ who: me, party: here()?.table === cart.table ? here().party : null }) }, placed(o) {
  writing?.progress(1); for (const l of o.items) { for (let k = 0; k < l.qty; k++) { table.remove(l.id); rail.remove(l.id); } sync(document.querySelector(`[data-id="${l.id}"]`)); }
  sum(`點單送出，${o.no} 號`);
} });
$('.slip .send').onclick = () => { if (shopSync()) till.checkout(); };
$('.till').addEventListener('close', () => { news(); if ($('.till').open) return; if (!cart.count) $(bar.classList.contains('show') ? '.bar .mine' : '.slip .mine').focus({ preventScroll: true }); });
document.querySelectorAll('.mine').forEach(b => { b.onclick = () => { orders.load(); till.history(); }; });

/* 店家改了賣完或暫停接單：菜單跟著變，單子上賣完的拿掉。回傳現在能不能照原樣送出 */
function shopSync() {
  state.load(); const gone = cart.prune();
  for (const [id, n] of gone) for (let k = 0; k < n; k++) { table.remove(id); rail.remove(id); }
  if (gone.length) writing?.progress(1);
  document.querySelectorAll('.menu .row').forEach(li => { const i = cart.items.get(li.dataset.id), out = state.out(i.id); if (out === li.classList.contains('out')) return; const t = document.createElement('template'); t.innerHTML = row(i, 0); const n = t.content.firstChild; li.replaceWith(n); if (!out) sync(n); });
  const text = state.paused ? '店家暫停接單中，要點餐請跟櫃檯說。' : gone.length ? `${gone.map(([id]) => cart.items.get(id).name).join('、')}剛剛賣完，已經從單子上拿掉。` : '';
  sum(); if (text || halted) $('.note').textContent = text; halted = state.paused;
  if (text) till.changed(text); if (seen && $('.look').open) take(); return !text;
}
let halted = false, seen = null;
/* 換桌：店家移的就跟著換；自己掃了別桌的 QR Code 就問一下 */
function sit(t, text) { cart.setTable(t); $('#where').value = t; if (text) { $('.note').textContent = text; $('.say').textContent = text; } }
function follow() { const o = sitting().filter(o => (o.moved?.at || 0) > lastMove).sort((a, b) => a.moved.at - b.moved.at).at(-1); if (!o) return; lastMove = o.moved.at; keep('dingbo.moved', lastMove); if (o.moved.by === 'shop') { const text = o.table === cart.table ? '' : o.table ? `店家幫你換到 ${o.table} 號桌。` : '店家把你的單改成外帶了。'; sit(o.table, text); if (text) till.changed(text); } }
function swap(o, to) {
  const group = orders.parties(o.table).find(p => p.party === o.party).orders;
  till.swap({ from: o.table, to, nos: group.map(o => o.no), done(yes) {
    if (yes) { const now = orders.find(o.key), g = now && orders.parties(now.table).find(p => p.party === now.party)?.orders; if (!g || !orders.move(g.map(x => x.key), to, null, 'guest')) return sit(cart.table, '單子剛剛有變動，請跟櫃檯說要換桌。'); follow(); sit(to, `單子跟著你移到 ${to} 號桌了。`); }
    else { fresh = Date.now(); keep('dingbo.fresh', fresh); sit(to, `從 ${to} 號桌重新開始點。`); }
  } });
}

/* 叫號：店家按「做好了」，這裡就跳出號碼。看過的不會再跳，店家再叫一次才會 */
const title = document.title; let told = +(own?.getItem('dingbo.told') || 0);
function news() {
  orders.load(); follow(); till.refresh();
  const o = orders.list.filter(o => !o.demo && o.from === 'qr' && mine(o) && o.state === 'ready' && o.called > told).sort((a, b) => a.called - b.called)[0];
  if (!o) return; document.title = `${o.no} 號好了｜丁伯牛肉麵`; if (!till.hailing(o)) return;
  told = o.called; keep('dingbo.told', told); $('.say').textContent = `${o.no} 號，餐點好了`;
}
$('.till').addEventListener('close', () => { document.title = title; });
addEventListener('storage', e => { if (!e.key || e.key === 'dingbo.orders') news(); if (!e.key || e.key === 'dingbo.shop') shopSync(); });
addEventListener('pageshow', () => { shopSync(); news(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { shopSync(); news(); } });

/* 手機往下捲：桌子收成頂端一條桌邊，每一盤都在；點一下把整張桌子拉下來看 */
const bar = $('.bar'), desk = $('.desk'), shop = $('.shop'), edge = $('.edge'); let peeking = false, from = 0;
new IntersectionObserver(([e]) => { if (peeking) return; const on = !e.isIntersecting; bar.classList.toggle('show', on); bar.inert = !on; }, { rootMargin: '-64px 0px 0px' }).observe(desk);
function peek(on, focus) {
  if (on === peeking) return; peeking = on; edge.setAttribute('aria-expanded', on); gsap.killTweensOf(desk);
  if (on) {
    from = scrollY; shop.style.setProperty('--dh', desk.offsetHeight + 'px'); shop.classList.add('peek'); $('.fold').focus({ preventScroll: true });
    if (!calm) gsap.fromTo(desk, { yPercent: -104 }, { yPercent: 0, duration: .42, ease: 'power3.out' });
  } else {
    const end = () => { shop.classList.remove('peek'); gsap.set(desk, { clearProps: 'transform' }); }; if (focus) edge.focus({ preventScroll: true });
    if (calm) end(); else gsap.to(desk, { yPercent: -104, duration: .26, ease: 'power2.in', onComplete: end });
  }
}
edge.onclick = () => peek(true);
desk.addEventListener('click', () => peek(false, true));
addEventListener('keydown', e => { if (e.key === 'Escape') peek(false, true); });
addEventListener('scroll', () => { if (peeking && Math.abs(scrollY - from) > 24) peek(false, true); }, { passive: true });

document.querySelectorAll('.row:not(.out)').forEach(li => { sync(li); const id = li.dataset.id; for (let k = 0; k < cart.qty(id); k++) { table.add(cart.items.get(id), true); rail.add(cart.items.get(id), true); } });
sum();
addEventListener('resize', () => { peek(false); table.resize(); rail.lay(true); });

/* 看大圖 */
const box = $('.look'); function take() { const b = box.querySelector('.take'), out = state.out(seen.id); b.disabled = out; b.textContent = out ? '今天賣完了' : '加一份'; }
function look(i) {
  seen = i; const big = photo(i.id, { big: true, alt: i.name }); big.style.background = `url(${src(i.id)}) center/contain no-repeat`; box.querySelector('.plate').replaceChildren(big); box.querySelector('h2').textContent = i.name; box.querySelector('.about').textContent = i.note; box.querySelector('.cost').textContent = `${i.price} 元`;
  take(); box.showModal();
  if (!calm) gsap.fromTo(box.querySelector('.plate').firstChild, { rotation: -14, scale: .86 }, { rotation: 0, scale: 1, duration: .5, ease: 'power3.out' });
}
box.addEventListener('click', e => { if (e.target === box || e.target.closest('.shut')) box.close(); });
box.querySelector('.take').onclick = () => { box.close(); document.querySelector(`[data-id="${seen.id}"] .add`).click(); };

$('.credits ul').innerHTML = SHOP.credits.map(([n, by, lic, url]) => `<li>${n}：<a href="${url}" target="_blank" rel="noopener">${by}</a>，${lic === 'CC BY 2.0' ? '<a href="https://creativecommons.org/licenses/by/2.0/deed.zh-hant" target="_blank" rel="noopener">CC BY 2.0</a>' : lic}</li>`).join('');

/* 店名一筆一筆寫出來 */
if (!calm) {
  const P = [...document.querySelectorAll('.sign path')]; const tl = gsap.timeline();
  P.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L + 1, strokeDashoffset: L + 1 }); tl.to(p, { strokeDashoffset: 0, duration: .1 + L / 900, ease: 'power2.inOut' }, '>-.03'); });
}
document.documentElement.classList.add('ready'); if (ask) swap(was, ask);
window.__db = { cart, table, orders };
