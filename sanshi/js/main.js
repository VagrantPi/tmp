import { Cart } from './cart.js?v=0a476e74';
const S = window.SHOP, $ = (s, r = document) => r.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; } catch { box = { getItem: () => null, setItem() {} }; }
const cart = new Cart(S, box), money = n => 'NT$' + n.toLocaleString('en-US'), g = () => !calm && window.gsap;
const shirt = t => `<span class="shirt"><svg viewBox="0 40 1000 950" aria-hidden="true"><path class="body" d="M345 60C405 122 595 122 655 60L790 104C832 120 852 142 872 180L985 400L835 476L772 362V985H228V362L165 476L15 400L128 180C148 142 168 120 210 104Z"/><path class="seam" d="M322 68C392 154 608 154 678 68M228 362V270M772 362V270"/></svg><img src="${t.art}" width="600" height="780" alt="${t.alt}"></span>`;

$('.tees').innerHTML = S.tees.map(t => `<article class="tee ${t.tone}" id="${t.id}">
  <button type="button" class="look" aria-label="放大看「${t.name}」和尺寸表">${shirt(t)}</button>
  <form class="buy" novalidate>
    <div class="top"><h2>${t.name}</h2><p class="price">${money(t.price)}</p></div>
    <div class="grid" aria-hidden="true">${'<i></i>'.repeat(S.need)}</div>
    <div class="row"><p class="left"></p><button type="button" class="chart" aria-label="${t.name}的尺寸表">尺寸表</button></div>
    <fieldset><legend class="sr">${t.name}的尺寸</legend>${S.sizes.map(z => `<label><input type="radio" name="size" value="${z}"><span>${z}</span></label>`).join('')}</fieldset>
    <button class="btn">預購</button>
    <p class="msg" role="status"></p>
  </form></article>`).join('');

function draw() {
  for (const t of S.tees) {
    const el = $('#' + t.id), mine = cart.mine(t.id), left = cart.left(t.id), n = cart.count(t.id);
    el.querySelectorAll('.grid i').forEach((c, i) => { const z = mine[i - t.had]; c.className = i < t.had ? 'on' : z ? 'me' : ''; c.textContent = z && i >= t.had ? z : ''; });
    $('.left', el).textContent = left ? `已有 ${n} 件，再 ${left} 件就開印` : `已有 ${n} 件，確定開印`;
    el.classList.toggle('full', !left);
  }
  $('.count').textContent = cart.pieces;
}

for (const t of S.tees) {
  const el = $('#' + t.id), form = $('.buy', el), msg = $('.msg', el);
  form.addEventListener('change', () => { msg.textContent = ''; form.classList.remove('miss'); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const z = new FormData(form).get('size');
    if (!z) { form.classList.add('miss'); msg.textContent = '先選一個尺寸'; $('input', form).focus(); return; }
    const was = cart.left(t.id), had = cart.n(t.id, z);
    if (cart.add(t.id, z) === had) { msg.textContent = '同一個尺寸最多 10 件'; return; }
    draw(); msg.innerHTML = `${z} 號加進去了。<button type="button" class="link">看我的預購</button>`; stamp(el, cart.count(t.id) - 1, was === 1);
  });
  msg.addEventListener('click', e => { if (e.target.closest('.link')) openBag(); });
  for (const b of el.querySelectorAll('.look, .chart')) b.addEventListener('click', () => openLook(t));
}

/* 唯一的動畫：你的尺寸蓋進下一格；湊滿 30 件時整排跟著跳一下 */
function stamp(el, i, filled) {
  const G = g(), c = el.querySelectorAll('.grid i'); if (!G) return;
  G.fromTo('.count', { scale: 1.5 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
  if (c[i]) G.fromTo(c[i], { scale: 3.4, rotation: -14, zIndex: 2 }, { scale: 1, rotation: 0, duration: .34, ease: 'power4.in', clearProps: 'all' });
  if (filled) G.to(c, { y: -7, duration: .13, yoyo: true, repeat: 1, ease: 'power1.out', delay: .36, stagger: .012, clearProps: 'transform' });
}

/* 視窗：點外面、按 Esc 或關閉鈕都能關 */
const look = $('.lookbox'), bag = $('.bag');
for (const d of [look, bag]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('.close')) d.close(); });
function openLook(t) {
  look.className = 'lookbox ' + t.tone;
  $('.in', look).innerHTML = `<img src="${t.art}" width="600" height="780" alt="${t.alt}"><div class="txt"><h2>${t.name}</h2><p>${t.say}</p><p>${S.cloth}</p>
    <table><caption>平放量，單位公分</caption><tr><th scope="col">尺寸</th><th scope="col">胸寬</th><th scope="col">衣長</th></tr>${S.sizes.map(z => `<tr><th scope="row">${z}</th><td>${S.chart[z][0]}</td><td>${S.chart[z][1]}</td></tr>`).join('')}</table>
    <button type="button" class="btn close">回去選尺寸</button></div>`;
  look.showModal(); look.scrollTop = 0;
}

const row = (l, fixed) => { const t = cart.tee(l.id); return `<li data-id="${l.id}" data-size="${l.size}"><span class="pic ${t.tone}"><img src="${t.art}" width="60" height="78" alt=""></span><div><b>${t.name}</b><span>${l.size} 號${fixed ? `，${l.n} 件` : ''}</span></div>${fixed ? '' : `<div class="qty"><button type="button" data-d="-1" aria-label="${t.name} ${l.size} 號少一件">${l.n === 1 ? '刪除' : '−'}</button><b>${l.n}</b><button type="button" data-d="1" aria-label="${t.name} ${l.size} 號多一件"${l.n >= 10 ? ' disabled' : ''}>＋</button></div>`}<span class="sum">${money(l.n * t.price)}</span></li>`; };
function drawBag(done) {
  const past = cart.orders.filter(o => o !== done).slice().reverse();
  $('.in', bag).innerHTML = (done ? `<h2 tabindex="-1">預購送出了</h2><p class="no">${done.no}</p><ul>${done.items.map(l => row(l, 1)).join('')}</ul><p>每一款滿 ${S.need} 件才會開印。這是示範網站，不會真的收單，也沒有任何交易。</p><button type="button" class="btn close">繼續逛</button>`
    : `<h2 tabindex="-1">我的預購</h2>` + (cart.items.length ? `<ul>${cart.items.map(l => row(l)).join('')}</ul><p class="total"><span>共 ${cart.pieces} 件</span><b>${money(cart.total)}</b></p><button type="button" class="btn send">送出預購</button><p class="tiny">模擬流程，不用填資料，也沒有任何交易。</p>` : `<p>還沒有東西。選一件衣服和尺寸，按「預購」就會出現在這裡。</p><button type="button" class="btn close">去選衣服</button>`))
    + (past.length ? `<h3>送出過的</h3>${past.map(o => `<details><summary><b>${o.no}</b><span>${o.items.reduce((s, l) => s + l.n, 0)} 件，${money(Cart.sum(o.items, S))}</span></summary><ul>${o.items.map(l => row(l, 1)).join('')}</ul></details>`).join('')}` : '');
}
function openBag() { drawBag(); if (!bag.open) bag.showModal(); bag.scrollTop = 0; const G = g(); if (G) G.from(bag, { x: 60, duration: .25, ease: 'power3.out', clearProps: 'transform' }); }
$('.open').addEventListener('click', openBag);
$('.in', bag).addEventListener('click', e => {
  const q = e.target.closest('[data-d]');
  if (q) { const { id, size } = q.closest('li').dataset, d = +q.dataset.d; cart.set(id, size, cart.n(id, size) + d); draw(); drawBag(); ($(`li[data-id="${id}"][data-size="${size}"] [data-d="${d}"]:not(:disabled)`, bag) || $('h2', bag)).focus(); }
  if (e.target.closest('.send')) { const o = cart.send(); draw(); drawBag(o); bag.scrollTop = 0; $('h2', bag).focus(); document.querySelectorAll('.msg').forEach(m => { m.textContent = ''; }); }
});
addEventListener('storage', e => { if (e.key === 'sanshi') { cart.read(); draw(); if (bag.open) drawBag(); } });
draw();
