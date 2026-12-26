import { SHOP } from '../content.js'; import { Cart } from './order.js'; import { Table } from './table.js';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
const cart = new Cart(SHOP, store), table = new Table($('.dishes'), calm);
const q = new URLSearchParams(location.search).get('table'); if (q !== null) cart.setTable(q);

/* 正字五筆，每筆都有一點手寫的歪 */
const ZHENG = ['M5 7.5C14 6 25 7 35 5.5', 'M20.5 7C19.5 15 20.5 24 20 34', 'M21 19.5C26 19 30 19.5 33 18', 'M9.5 17C10 23 9 29 10 34', 'M2.5 35.5C13 34 27 35 38 33.5'];
const row = i => `<li class="row${i.soldOut ? ' out' : ''}" data-id="${i.id}">
  <button type="button" class="add"${i.soldOut ? ' disabled' : ''} aria-label="${i.name}${i.size || ''}，${i.price} 元${i.soldOut ? '，今天賣完了' : '，加一份'}"></button>
  <span class="name">${i.name}${i.size ? `<small>${i.size}</small>` : ''}</span>
  ${i.spicy ? '<button type="button" class="hot" aria-pressed="false" aria-label="' + i.name + i.size + '加辣" disabled>辣<svg viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d="M31 7C18 1 4 11 5 24C6 38 24 43 34 34C44 25 39 9 25 6"/></svg></button>' : ''}
  <span class="price">${i.price}</span>
  <span class="tally">${i.soldOut ? '賣完了' : ''}</span>
  ${i.soldOut ? '' : `<button type="button" class="less" aria-label="${i.name}${i.size || ''}，擦掉一份" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12H19"/></svg></button>`}
</li>`;
$('.menu').innerHTML = SHOP.menu.map(g => `<section><h3>${g.group}</h3><ul>${g.items.map(row).join('')}</ul></section>`).join('');
$('#where').innerHTML = '<option value="0">外帶</option>' + Array.from({ length: SHOP.tables }, (_, i) => `<option value="${i + 1}">${i + 1} 號桌</option>`).join('');
$('#where').value = cart.table; $('#where').onchange = e => cart.setTable(e.target.value);

const pencil = $('.pencil'), slip = $('.slip'); let writing = null;
function rest() { // 筆停在下一個要畫的地方
  const t = $('.row .tally').getBoundingClientRect(), s = slip.getBoundingClientRect(); gsap.set(pencil, { x: t.left - s.left + 46, y: t.top - s.top + t.height * .55, autoAlpha: 1 });
}
function strokes(el, n) {
  const need = Math.ceil(n / 5); while (el.children.length > need) el.lastChild.remove();
  while (el.children.length < need) el.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 41 41" aria-hidden="true"></svg>');
  [...el.children].forEach((s, i) => { const k = Math.min(5, n - i * 5); while (s.children.length > k) s.lastChild.remove(); while (s.children.length < k) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ZHENG[s.children.length]); s.append(p); } });
  return el.lastChild?.lastChild;
}
function write(p) {
  writing?.progress(1); if (!p || calm) return;
  const L = p.getTotalLength(), m = p.ownerSVGElement, o = { t: 0 }; p.style.strokeDasharray = L + 1;
  gsap.killTweensOf(pencil); gsap.set(pencil, { autoAlpha: 1 });
  writing = gsap.to(o, { t: 1, duration: .24, ease: 'power1.inOut', onUpdate() {
    p.style.strokeDashoffset = (L + 1) * (1 - o.t); const a = p.getPointAtLength(L * o.t), b = m.getBoundingClientRect(), s = slip.getBoundingClientRect(), k = b.width / 41;
    gsap.set(pencil, { x: b.left - s.left + a.x * k, y: b.top - s.top + a.y * k });
  }, onComplete() { p.style.strokeDasharray = ''; writing = null; gsap.to(pencil, { x: '+=16', y: '-=8', duration: .3, ease: 'power2.out' }); gsap.to(pencil, { autoAlpha: 0, duration: .2, delay: .9 }); } });
}
function sync(li) {
  const id = li.dataset.id, n = cart.qty(id), last = strokes(li.querySelector('.tally'), n); li.classList.toggle('on', n > 0);
  li.querySelector('.less').disabled = !n; const h = li.querySelector('.hot'); if (h) { h.disabled = !n; h.setAttribute('aria-pressed', cart.spicy(id)); } return last;
}
function sum(say) {
  $('.total b').textContent = cart.total; $('.total span').textContent = cart.count ? `${cart.count} 份` : '還沒點'; $('.send').disabled = !cart.count; if (say) $('.say').textContent = say;
}
const label = i => i.name + (i.size || '');
$('.menu').addEventListener('click', e => {
  const b = e.target.closest('button'), li = b?.closest('.row'); if (!li) return; const id = li.dataset.id, i = cart.items.get(id); $('.note').textContent = '';
  if (b.className === 'add') {
    if (!cart.add(id)) { $('.note').textContent = `${label(i)}一次最多 ${SHOP.maxEach} 份，再多請直接跟櫃檯說。`; return; }
    write(sync(li)); table.add(i, cart.spicy(id));
  } else if (b.className === 'less') { writing?.progress(1); cart.remove(id); sync(li); table.remove(id); if (!cart.qty(id)) li.querySelector('.add').focus({ preventScroll: true }); }
  else { cart.toggleSpicy(id); sync(li); table.spice(id, cart.spicy(id)); }
  sum(`${label(i)} ${cart.qty(id)} 份${cart.spicy(id) ? '，加辣' : ''}。共 ${cart.total} 元`);
});
$('.send').onclick = () => { $('.note').textContent = '送單和叫號還在製作，先畫到這裡。'; };

document.querySelectorAll('.row:not(.out)').forEach(li => { sync(li); const id = li.dataset.id; for (let k = 0; k < cart.qty(id); k++) table.add(cart.items.get(id), cart.spicy(id), true); });
sum(); if (!cart.count) rest();
addEventListener('resize', () => { table.resize(); if (!cart.count) rest(); });
document.fonts?.ready.then(() => { if (!cart.count) rest(); });

/* 店名一筆一筆寫出來 */
if (!calm) {
  const P = [...document.querySelectorAll('.sign path')]; const tl = gsap.timeline();
  P.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L + 1, strokeDashoffset: L + 1 }); tl.to(p, { strokeDashoffset: 0, duration: .1 + L / 900, ease: 'power2.inOut' }, '>-.03'); });
}
document.documentElement.classList.add('ready');
window.__wh = { cart, table };
