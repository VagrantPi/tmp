import { TINY } from './tiny.js?v=ab423960';
import { Cart } from './cart.js?v=ab423960';
const S = window.SHOP, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; } catch { box = { getItem: () => null, setItem() {} }; }
const cart = new Cart(S, box), money = n => 'NT$' + n.toLocaleString('en-US'), one = g => g.sizes.length === 1;
const V = new URL(import.meta.url).search;
const file = (g, i, w) => `photos/${g.colors[i][2]}${w ? `-${w}.avif` : '.webp'}${V}`, set = (g, i, ws) => ws.map(w => `${file(g, i, w)} ${w}w`).join(', '), blur = (g, i) => `url(data:image/webp;base64,${TINY[g.colors[i][2]] || ''})`;
/* 商品格最大只抓 800，1200 留給大圖；購物袋用 480。照片到之前先顯示模糊預覽 */
const CELL = [480, 800], pic = (g, i, sizes = '64px', ws = [480], extra = '') => `<picture><source type="image/avif" sizes="${sizes}" srcset="${set(g, i, ws)}"><img class="cloth" alt="" width="640" height="640" decoding="async" style="background-image:${blur(g, i)}" ${extra} src="${file(g, i)}"></picture>`;
const GRID = '(max-width:639px) 100vw, (max-width:1099px) 50vw, 25vw';

$('.goods').innerHTML = S.goods.map((g, k) => `<article class="good ${g.tone}" id="${g.id}" data-kind="${g.kind}">
  <button type="button" class="look" aria-label="看「${g.name}」的大圖和尺寸">${pic(g, 0, GRID, CELL, k ? k > (innerWidth < 640 ? 1 : 3) ? 'loading="lazy" fetchpriority="low"' : '' : 'fetchpriority="high"')}</button>
  <form class="buy" novalidate>
    <div class="top"><h2>${g.name}</h2><p class="price">${money(g.price)}</p></div>
    <div class="row"><fieldset class="colors"><legend class="sr">顏色</legend>${g.colors.map((c, i) => `<label><input type="radio" name="color" value="${i}" aria-label="${c[0]}"${i ? '' : ' checked'}><span style="--c:${c[1]}"></span></label>`).join('')}<b class="cname">${g.colors[0][0]}</b></fieldset><button type="button" class="chart" aria-label="${g.name}的尺寸表">${one(g) ? '看細節' : '尺寸表'}</button></div>
    ${one(g) ? `<input type="hidden" name="size" value="${g.sizes[0]}"><p class="one">${g.sizes[0]}</p>` : `<fieldset class="sizes"><legend class="sr">尺寸</legend>${g.sizes.map(z => `<label><input type="radio" name="size" value="${z}"><span>${z}</span></label>`).join('')}</fieldset>`}
    <button class="btn">放進購物袋</button>
    <p class="msg" role="status"></p>
  </form></article>`).join('');

for (const g of S.goods) {
  const el = $('#' + g.id), form = $('.buy', el), msg = $('.msg', el);
  const pick = () => { const d = new FormData(form); return { id: g.id, color: +d.get('color'), size: d.get('size') }; };
  /* 換色就換照片；手指或滑鼠碰到這一格時，先把其他顏色載好 */
  const im = $('.cloth', el); let now = 0;
  const show = i => { if (i === now) return; now = i; im.style.backgroundImage = blur(g, i); im.previousElementSibling.srcset = set(g, i, CELL); im.src = file(g, i); };
  if (g.colors.length > 1) for (const t of ['pointerenter', 'focusin']) el.addEventListener(t, () => g.colors.forEach((c, i) => { if (i) { const x = document.createElement('div'); x.innerHTML = pic(g, i, GRID, CELL); } }), { once: true });
  /* 更新哪些尺寸賣完了 */
  const paint = () => {
    const p = pick(), c = g.colors[p.color]; show(p.color); $('.cname', el).textContent = c[0];
    $$('.sizes input', el).forEach((r, i) => { r.disabled = !c[3][i]; if (r.disabled) r.checked = false; r.setAttribute('aria-label', g.sizes[i] + (r.disabled ? '，賣完了' : '')); });
  };
  const hint = () => { const p = pick(), n = p.size ? cart.stock(p) : 9; msg.textContent = n <= 3 ? `${one(g) ? '' : p.size + ' 號'}剩 ${n} 件` : ''; };
  paint(); hint();
  form.addEventListener('change', e => { form.classList.remove('miss'); if (e.target.name === 'color') paint(); hint(); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const p = pick();
    if (!p.size) { form.classList.add('miss'); msg.textContent = '先選一個尺寸'; $('.sizes input:not(:disabled)', form).focus(); return; }
    if (!cart.add(p)) { msg.textContent = `只剩 ${cart.cap(p)} 件，都在你的購物袋裡了`; return; }
    count(); msg.innerHTML = '放進去了。<button type="button" class="link">看購物袋</button>'; fly(el);
  });
  msg.addEventListener('click', e => { if (e.target.closest('.link')) openBag(); });
  for (const b of $$('.look, .chart', el)) b.addEventListener('click', () => openLook(g, pick().color));
}
/* 第一屏載完後，照順序把其餘照片先抓好，往下捲時就已經在了；開省流量的人不抓 */
addEventListener('load', async () => {
  if (navigator.connection?.saveData) return;
  for (const im of $$('.goods .cloth[loading=lazy]')) { im.loading = 'eager'; if (!im.complete) await new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 4000); }); }
});
const count = () => { $('.count').textContent = cart.pieces; };

/* 唯一的動畫：照片縮小飛進右上角的購物袋 */
function fly(el) {
  const G = !calm && window.gsap; if (!G) return;
  const a = $('.look', el), r = a.getBoundingClientRect(), t = $('.count').getBoundingClientRect(), c = document.createElement('div');
  c.className = 'fly'; c.innerHTML = a.innerHTML; c.setAttribute('aria-hidden', 'true'); const w = $('.cloth', a).getBoundingClientRect();
  Object.assign(c.style, { left: w.left + 'px', top: w.top + 'px', width: w.width + 'px', height: w.height + 'px' }); document.body.append(c);
  const dx = t.left + t.width / 2 - (w.left + w.width / 2), dy = t.top + t.height / 2 - (w.top + w.height / 2);
  G.timeline({ onComplete: () => c.remove() }).to(c, { x: dx, duration: .45, ease: 'power2.in' }, 0).to(c, { y: dy, scale: .08, duration: .45, ease: 'power1.in' }, 0).fromTo('.count', { scale: 1.5 }, { scale: 1, duration: .3, ease: 'back.out(3)', clearProps: 'transform', immediateRender: false }, .43);
}

/* 分類 */
$('.kinds').innerHTML = ['全部', ...S.kinds].map((k, i) => `<button type="button" aria-pressed="${!i}">${k}</button>`).join('');
$('.kinds').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.textContent;
  $$('.kinds button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.good').forEach(g => { g.hidden = k !== '全部' && g.dataset.kind !== k; }); scrollTo(0, 0);
});

/* 視窗：點外面、按 Esc 或關閉鈕都能關 */
const look = $('.lookbox'), bag = $('.bag'); let way = 'store', done = null;
for (const d of [look, bag]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('.close')) d.close(); });
function openLook(g, i) {
  look.className = 'lookbox ' + g.tone;
  $('.in', look).innerHTML = `<div class="big">${pic(g, i, '(max-width:639px) 100vw, 520px', [480, 800, 1200])}</div><div class="txt"><h2>${g.name}</h2><p>${g.say}</p><p>${g.cloth}${g.wash}</p>
    ${g.chart ? `<table><caption>${g.kind === '褲子' ? '單位公分' : '平放量，單位公分'}</caption><tr><th scope="col">尺寸</th>${g.chart.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr>${g.sizes.map(z => `<tr><th scope="row">${z}</th>${g.chart.rows[z].map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>` : ''}
    <button type="button" class="btn close">${one(g) ? '回去選顏色' : '回去選尺寸'}</button></div>`;
  look.showModal(); look.scrollTop = 0;
}

const row = (l, fixed) => { const g = cart.good(l.id), c = g.colors[l.color][0], t = `${c}${one(g) ? '' : `，${l.size} 號`}`; return `<li data-k="${l.id}|${l.color}|${l.size}"><span class="pic ${g.tone}">${pic(g, l.color)}</span><div><b>${g.name}</b><span>${t}${fixed ? `，${l.n} 件` : ''}</span></div>${fixed ? '' : `<div class="qty"><button type="button" data-d="-1" aria-label="${g.name}少一件">${l.n === 1 ? '刪除' : '−'}</button><b>${l.n}</b><button type="button" data-d="1" aria-label="${g.name}多一件"${l.n >= cart.cap(l) ? ' disabled' : ''}>＋</button></div>`}<span class="sum">${money(l.n * g.price)}</span></li>`; };
const lines = (sum, fee, name) => `<p class="line"><span>商品</span><span>${money(sum)}</span></p><p class="line"><span>${name}</span><span>${fee ? money(fee) : '免運'}</span></p><p class="total"><span>總共</span><b>${money(sum + fee)}</b></p>`;
function drawBag() {
  const past = cart.orders.filter(o => o !== done).slice().reverse(), sum = cart.sum(), gap = S.free - sum;
  $('.in', bag).innerHTML = (done ? `<h2 tabindex="-1">訂單成立了</h2><p class="no">${done.no}</p><ul>${done.items.map(l => row(l, 1)).join('')}</ul>${lines(cart.sum(done.items), done.fee, S.ship[done.way][0])}<p class="tiny">這是示範網站，不會真的出貨，也沒有任何交易。</p><button type="button" class="btn close">繼續逛</button>`
    : `<h2 tabindex="-1">購物袋</h2>` + (cart.items.length ? `<ul>${cart.items.map(l => row(l)).join('')}</ul>
      <fieldset class="ways"><legend>怎麼拿</legend>${Object.entries(S.ship).map(([k, [n, f]]) => `<label><input type="radio" name="way" value="${k}"${k === way ? ' checked' : ''}><span>${n}<small>${gap > 0 ? money(f) : '免運'}</small></span></label>`).join('')}</fieldset>
      <p class="gap">${gap > 0 ? `再買 ${money(gap)} 就免運` : '這單免運'}</p>${lines(sum, cart.fee(way), '運費')}<button type="button" class="btn send">送出訂單</button><p class="tiny">模擬流程，不用填資料，也沒有任何交易。</p>`
      : '<p>還是空的。選好顏色和尺寸，按「放進購物袋」就會出現在這裡。</p><button type="button" class="btn close">去逛逛</button>'))
    + (past.length ? `<h3>買過的</h3>${past.map(o => `<details><summary><b>${o.no}</b><span>${o.items.reduce((s, l) => s + l.n, 0)} 件，${money(cart.sum(o.items) + o.fee)}</span></summary><ul>${o.items.map(l => row(l, 1)).join('')}</ul></details>`).join('')}` : '');
}
function openBag() { done = null; drawBag(); if (!bag.open) bag.showModal(); bag.scrollTop = 0; }
$('.open').addEventListener('click', openBag);
$('.in', bag).addEventListener('change', e => { if (e.target.name === 'way') { way = e.target.value; drawBag(); $(`[name=way][value=${way}]`, bag).focus(); } });
$('.in', bag).addEventListener('click', e => {
  const q = e.target.closest('[data-d]');
  if (q) { const k = q.closest('li').dataset.k, [id, c, size] = k.split('|'), l = { id, color: +c, size }; cart.set(l, cart.n(l) + +q.dataset.d); count(); drawBag(); ($$('li', bag).find(x => x.dataset.k === k)?.querySelector(`[data-d="${q.dataset.d}"]:not(:disabled)`) || $('h2', bag)).focus(); }
  if (e.target.closest('.send')) { done = cart.send(way); count(); drawBag(); bag.scrollTop = 0; $('h2', bag).focus(); $$('.msg').forEach(m => { m.textContent = ''; }); }
});
addEventListener('storage', e => { if (e.key === 'xiangkou') { cart.read(); count(); if (bag.open && !done) drawBag(); } });
count();
