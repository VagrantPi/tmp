import { SHOP } from '../content.js?v=941b5e71'; import { Cart, Orders } from './order.js?v=941b5e71'; import { Table } from './table.js?v=941b5e71'; import { createTill } from './pay.js?v=941b5e71'; import { Rail } from './rail.js?v=941b5e71'; import { ShopState } from './shopstate.js?v=941b5e71';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
const state = new ShopState(SHOP, store), cart = new Cart(SHOP, store, state), orders = new Orders(SHOP, store), table = new Table($('.dishes'), calm), rail = new Rail($('.plates'), calm);
const q = new URLSearchParams(location.search).get('table'); if (q !== null) cart.setTable(q);

/* 正字五筆，每筆都有一點手寫的歪 */
const ZHENG = ['M5 7.5C14 6 25 7 35 5.5', 'M20.5 7C19.5 15 20.5 24 20 34', 'M21 19.5C26 19 30 19.5 33 18', 'M9.5 17C10 23 9 29 10 34', 'M2.5 35.5C13 34 27 35 38 33.5'];
const photo = (i, big) => `photos/${i.id}${big ? '-l' : ''}.webp`;
const row = (i, n, out = state.out(i.id)) => `<li class="row${out ? ' out' : ''}" data-id="${i.id}">
  <button type="button" class="add"${out ? ' disabled' : ''} aria-label="${i.name}，${i.price} 元${out ? '，今天賣完了' : '，加一份'}"></button>
  <img class="photo" src="${photo(i)}" alt="" width="420" height="420" decoding="async"${n > 2 ? ' loading="lazy"' : ''}>
  <button type="button" class="zoom" aria-label="看${i.name}的大圖和說明"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13ZM15.5 15.5L21 21"/></svg></button>
  ${i.spicy ? '<button type="button" class="hot" aria-pressed="false" aria-label="' + i.name + '加辣" disabled>辣<svg viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d="M31 7C18 1 4 11 5 24C6 38 24 43 34 34C44 25 39 9 25 6"/></svg></button>' : ''}
  <span class="name">${i.name}</span><span class="price">${i.price} 元</span>
  <span class="tally">${out ? '今天賣完了' : ''}</span>
  ${out ? '' : `<button type="button" class="less" aria-label="${i.name}，擦掉一份" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12H19"/></svg></button>`}
</li>`;
let nth = 0; $('.menu').innerHTML = SHOP.menu.map(g => `<section><h3>${g.group}</h3><ul>${g.items.map(i => row(i, nth++)).join('')}</ul></section>`).join('');
$('#where').innerHTML = '<option value="0">外帶</option>' + Array.from({ length: SHOP.tables }, (_, i) => `<option value="${i + 1}">${i + 1} 號桌</option>`).join('');
$('#where').value = cart.table; $('#where').onchange = e => cart.setTable(e.target.value);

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
const till = createTill({ box: $('.till'), shop: SHOP, cart, orders, calm, check: () => shopSync(), placed(o) {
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

/* 叫號：店家按「做好了」，這裡就跳出號碼。看過的不會再跳，店家再叫一次才會 */
const title = document.title; let told = 0; try { told = +store?.getItem('dingbo.told') || 0; } catch { /* 同上 */ }
function news() {
  orders.load(); till.refresh();
  const o = orders.list.filter(o => !o.demo && o.from === 'qr' && o.state === 'ready' && o.called > told).sort((a, b) => a.called - b.called)[0];
  if (!o) return; document.title = `${o.no} 號好了｜丁伯牛肉麵`; if (!till.hailing(o)) return;
  told = o.called; try { store?.setItem('dingbo.told', told); } catch { /* 同上 */ } $('.say').textContent = `${o.no} 號，餐點好了`;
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
  seen = i; box.querySelector('.plate').innerHTML = `<img src="${photo(i, true)}" alt="${i.name}" width="900" height="900" style="background:url(${photo(i)}) center/contain no-repeat">`; box.querySelector('h2').textContent = i.name; box.querySelector('.about').textContent = i.note; box.querySelector('.cost').textContent = `${i.price} 元`;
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
document.documentElement.classList.add('ready');
window.__db = { cart, table, orders };
