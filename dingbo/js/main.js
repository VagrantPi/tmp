import { SHOP } from '../content.js?v=e0d3ce40'; import { Cart, Orders } from './order.js?v=e0d3ce40'; import { Table } from './table.js?v=e0d3ce40'; import { createTill } from './pay.js?v=e0d3ce40';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
const cart = new Cart(SHOP, store), orders = new Orders(SHOP, store), table = new Table($('.dishes'), calm);
const q = new URLSearchParams(location.search).get('table'); if (q !== null) cart.setTable(q);

/* 正字五筆，每筆都有一點手寫的歪 */
const ZHENG = ['M5 7.5C14 6 25 7 35 5.5', 'M20.5 7C19.5 15 20.5 24 20 34', 'M21 19.5C26 19 30 19.5 33 18', 'M9.5 17C10 23 9 29 10 34', 'M2.5 35.5C13 34 27 35 38 33.5'];
const photo = (i, big) => `photos/${i.id}${big ? '-l' : ''}.webp`;
const row = (i, n) => `<li class="row${i.soldOut ? ' out' : ''}" data-id="${i.id}">
  <button type="button" class="add"${i.soldOut ? ' disabled' : ''} aria-label="${i.name}，${i.price} 元${i.soldOut ? '，今天賣完了' : '，加一份'}"></button>
  <img class="photo" src="${photo(i)}" alt="" width="420" height="420" decoding="async"${n > 2 ? ' loading="lazy"' : ''}>
  <button type="button" class="zoom" aria-label="看${i.name}的大圖和說明"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13ZM15.5 15.5L21 21"/></svg></button>
  ${i.spicy ? '<button type="button" class="hot" aria-pressed="false" aria-label="' + i.name + '加辣" disabled>辣<svg viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d="M31 7C18 1 4 11 5 24C6 38 24 43 34 34C44 25 39 9 25 6"/></svg></button>' : ''}
  <span class="name">${i.name}</span><span class="price">${i.price} 元</span>
  <span class="tally">${i.soldOut ? '今天賣完了' : ''}</span>
  ${i.soldOut ? '' : `<button type="button" class="less" aria-label="${i.name}，擦掉一份" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12H19"/></svg></button>`}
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
  $('.total b').textContent = cart.total; $('.total span').textContent = cart.count ? `${cart.count} 份` : '還沒點'; $('.slip .send').disabled = !cart.count; if (say) $('.say').textContent = say;
}
$('.menu').addEventListener('click', e => {
  const b = e.target.closest('button'), li = b?.closest('.row'); if (!li) return; const id = li.dataset.id, i = cart.items.get(id); $('.note').textContent = '';
  if (b.className === 'zoom') return look(i);
  if (b.className === 'add') {
    if (!cart.add(id)) { $('.note').textContent = `${i.name}一次最多 ${SHOP.maxEach} 份，再多請直接跟櫃檯說。`; return; }
    write(sync(li)); table.add(i); latest(i);
  } else if (b.className === 'less') { writing?.progress(1); cart.remove(id); sync(li); table.remove(id); if (!cart.qty(id)) li.querySelector('.add').focus({ preventScroll: true }); }
  else { cart.toggleSpicy(id); sync(li); }
  sum(`${i.name} ${cart.qty(id)} 份${cart.spicy(id) ? '，加辣' : ''}。共 ${cart.total} 元`);
});

/* 結帳與查詢 */
const till = createTill({ box: $('.till'), shop: SHOP, cart, orders, calm, placed(o) {
  writing?.progress(1); for (const l of o.items) { for (let k = 0; k < l.qty; k++) table.remove(l.id); sync(document.querySelector(`[data-id="${l.id}"]`)); }
  $('.last').replaceChildren(); sum(`點單送出，${o.no} 號`);
} });
$('.slip .send').onclick = () => till.checkout();
$('.till').addEventListener('close', () => { if (!cart.count) $(bar.classList.contains('show') ? '.bar .mine' : '.slip .mine').focus({ preventScroll: true }); });
document.querySelectorAll('.mine').forEach(b => { b.onclick = () => till.history(); });

/* 手機往下捲：大店名捲走，換成一條細的，最近點的菜會跳進來 */
const bar = $('.bar');
new IntersectionObserver(([e]) => { const on = !e.isIntersecting; bar.classList.toggle('show', on); bar.inert = !on; }, { rootMargin: '-56px 0px 0px' }).observe($('.desk'));
function latest(i) {
  const box = $('.last'); box.insertAdjacentHTML('beforeend', `<img src="${photo(i)}" alt="" width="44" height="44">`); while (box.children.length > 3) box.firstChild.remove();
  if (!calm) gsap.from(box.lastChild, { y: 34, rotation: -40, duration: .35, ease: 'back.out(1.8)' });
}

document.querySelectorAll('.row:not(.out)').forEach(li => { sync(li); const id = li.dataset.id; for (let k = 0; k < cart.qty(id); k++) table.add(cart.items.get(id), true); });
sum();
addEventListener('resize', () => { table.resize(); });

/* 看大圖 */
const box = $('.look'); let seen = null;
function look(i) {
  seen = i; box.querySelector('.plate').innerHTML = `<img src="${photo(i, true)}" alt="${i.name}" width="900" height="900" style="background:url(${photo(i)}) center/contain no-repeat">`; box.querySelector('h2').textContent = i.name; box.querySelector('.about').textContent = i.note; box.querySelector('.cost').textContent = `${i.price} 元`;
  const b = box.querySelector('.take'); b.disabled = !!i.soldOut; b.textContent = i.soldOut ? '今天賣完了' : '加一份'; box.showModal();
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
