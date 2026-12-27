import { TINY } from './tiny.js?v=d5fdcc93';
import { Cart } from './cart.js?v=d5fdcc93';
const S = window.SHOP, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; } catch { box = { getItem: () => null, setItem() {} }; }
const cart = new Cart(S, box), money = n => 'NT$' + n.toLocaleString('en-US'), one = g => g.sizes.length === 1;
const V = new URL(import.meta.url).search;
const file = (g, i, w) => `photos/${g.colors[i][2]}${w ? `-${w}.avif` : '.webp'}${V}`, set = (g, i, ws) => ws.map(w => `${file(g, i, w)} ${w}w`).join(', '), blur = (g, i) => `url(data:image/webp;base64,${TINY[g.colors[i][2]] || ''})`;
/* 商品格最大只抓 800，1200 留給大圖；購物袋用 480。照片到之前先顯示模糊預覽 */
const CELL = [480, 800], pic = (g, i, sizes = '64px', ws = [480], extra = '') => `<picture><source type="image/avif" sizes="${sizes}" srcset="${set(g, i, ws)}"><img class="cloth" alt="" width="640" height="640" decoding="async" style="background-image:${blur(g, i)}" ${extra} src="${file(g, i)}"></picture>`;
const GRID = '(max-width:639px) 100vw, (max-width:1099px) 50vw, 25vw';

const near = (g, i) => { const n = `photos/${g.colors[i][2]}-z`; return `<picture><source type="image/avif" srcset="${n}-800.avif${V}"><img class="cloth" alt="" width="800" height="800" decoding="async" style="background-image:${blur(g, i)}" src="${n}.webp${V}"></picture>`; };

/* 顏色、尺寸、放進購物袋：商品格和大圖視窗共用。big 是大圖視窗，多了數量 */
const fields = (g, at = 0, big) => `<form class="buy" novalidate>
    ${big ? '' : `<div class="top"><h2>${g.name}</h2><p class="price">${money(g.price)}</p></div>`}
    <div class="row"><fieldset class="colors"><legend class="sr">顏色</legend>${g.colors.map((c, i) => `<label><input type="radio" name="color" value="${i}" aria-label="${c[0]}"${i === at ? ' checked' : ''}><span style="--c:${c[1]}"></span></label>`).join('')}<b class="cname"></b></fieldset>${big ? '' : `<button type="button" class="chart" aria-label="${g.name}的尺寸表">${one(g) ? '看細節' : '尺寸表'}</button>`}</div>
    ${one(g) ? `<input type="hidden" name="size" value="${g.sizes[0]}"><p class="one">${g.sizes[0]}</p>` : `<fieldset class="sizes"><legend class="sr">尺寸</legend>${g.sizes.map(z => `<label><input type="radio" name="size" value="${z}"><span>${z}</span></label>`).join('')}</fieldset>`}
    ${big ? '<div class="qty"><span>數量</span><button type="button" data-n="-1" aria-label="少一件">−</button><b role="status">1</b><button type="button" data-n="1" aria-label="多一件">＋</button></div>' : ''}
    <button class="btn">放進購物袋</button>
    <p class="msg" role="status"></p>
  </form>`;
function wire(el, g, { show, added, size }) {
  const form = $('.buy', el), msg = $('.msg', el), num = $('.qty b', form); let k = 1;
  const pick = () => { const d = new FormData(form); return { id: g.id, color: +d.get('color'), size: d.get('size') }; };
  /* 更新照片、哪些尺寸賣完了、剩幾件 */
  const paint = () => {
    const c = pick().color, gone = g.sizes.map(z => !cart.stock({ id: g.id, color: c, size: z })), none = gone.every(Boolean); show(c); $('.cname', form).textContent = g.colors[c][0];
    $$('.sizes input', form).forEach((r, i) => { r.disabled = gone[i]; if (gone[i]) r.checked = false; r.setAttribute('aria-label', g.sizes[i] + (gone[i] ? '，賣完了' : '')); });
    const p = pick(), n = p.size ? cart.stock(p) : 9; $('.btn', form).disabled = none;
    if (num) { k = Math.max(1, Math.min(k, p.size ? cart.cap(p) : S.max)); num.textContent = k; $('[data-n="-1"]', form).disabled = k === 1; $('[data-n="1"]', form).disabled = k >= (p.size ? cart.cap(p) : S.max); }
    msg.textContent = none ? '這個顏色賣完了' : n <= 3 ? `${one(g) ? '' : p.size + ' 號'}剩 ${n} 件` : '';
  };
  if (size) { const r = $$('.sizes input', form).find(x => x.value === size); if (r) r.checked = true; }
  paint();
  form.addEventListener('change', () => { form.classList.remove('miss'); paint(); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const p = pick();
    if (!p.size) { form.classList.add('miss'); msg.textContent = '先選一個尺寸'; $('.sizes input:not(:disabled)', form)?.focus(); return; }
    const n = cart.add(p, k); if (!n) { msg.textContent = `只剩 ${cart.cap(p)} 件，都在你的購物袋裡了`; return; }
    count(); msg.innerHTML = `${n < k ? `只剩 ${n} 件，都放進去了。` : n > 1 ? `${n} 件放進去了。` : '放進去了。'}<button type="button" class="link">看購物袋</button>`; added?.();
  });
  form.addEventListener('click', e => { const q = e.target.closest('[data-n]'); if (q) { k += +q.dataset.n; paint(); } if (e.target.closest('.msg .link')) { look.close(); openBag(); } });
  return { paint, pick };
}

$('.goods').innerHTML = S.goods.map((g, k) => `<article class="good ${g.tone}" id="${g.id}" data-kind="${g.kind}">
  <button type="button" class="look" aria-label="看「${g.name}」的大圖和細節">${pic(g, 0, GRID, CELL, k ? k > (innerWidth < 640 ? 1 : 3) ? 'loading="lazy" fetchpriority="low"' : '' : 'fetchpriority="high"')}</button>
  ${fields(g)}</article>`).join('');
const look = $('.lookbox'), bag = $('.bag'), mine = $('.mine'), paints = []; let lookPaint = null;
for (const g of S.goods) {
  /* 換色就換照片；手指或滑鼠碰到這一格時，先把其他顏色載好 */
  const el = $('#' + g.id), im = $('.cloth', el); let now = 0;
  const show = i => { if (i === now) return; now = i; im.style.backgroundImage = blur(g, i); im.previousElementSibling.srcset = set(g, i, CELL); im.src = file(g, i); };
  if (g.colors.length > 1) for (const t of ['pointerenter', 'focusin']) el.addEventListener(t, () => g.colors.forEach((c, i) => { if (i) { const x = document.createElement('div'); x.innerHTML = pic(g, i, GRID, CELL); } }), { once: true });
  const w = wire(el, g, { show, added: () => fly(el) }); paints.push(w.paint);
  for (const b of $$('.look, .chart', el)) b.addEventListener('click', () => { const p = w.pick(); openLook(g, p.color, p.size, b.classList.contains('chart')); });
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
$('.kinds').innerHTML = ['全部', ...S.kinds].map((k, i) => `<button type="button" aria-pressed="${!i}">${k}</button>`).join('') + '<button type="button" class="my">我的訂單</button>';
$('.kinds').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.className === 'my') { openOrders(); return; } const k = b.textContent;
  $$('.kinds [aria-pressed]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.good').forEach(g => { g.hidden = k !== '全部' && g.dataset.kind !== k; }); scrollTo(0, 0);
});

/* 視窗：點外面、按 Esc 或關閉鈕都能關 */
for (const d of [look, bag, mine]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('.close')) d.close(); });
function openLook(g, at, size, chart) {
  look.className = 'lookbox ' + g.tone; let zoom = false, now = -1;
  $('.in', look).innerHTML = `<div class="big"><div class="shot"></div><div class="views" role="group" aria-label="照片"><button type="button" aria-pressed="true">正面</button><button type="button" aria-pressed="false">近看</button></div></div>
    <div class="txt"><h2 tabindex="-1">${g.name}</h2><p class="price">${money(g.price)}</p><p>${g.say}</p>${fields(g, at, 1)}
    ${g.chart ? `<table><caption tabindex="-1">尺寸表（${g.kind === '褲子' ? '' : '平放量，'}公分）</caption><tr><th scope="col">尺寸</th>${g.chart.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr>${g.sizes.map(z => `<tr><th scope="row">${z}</th>${g.chart.rows[z].map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>` : ''}
    <details><summary>布料和清洗</summary><p>${g.cloth}${g.wash}</p></details>
    <details><summary>運送</summary><p>${Object.values(S.ship).map(([n, f]) => `${n} ${f} 元`).join('、')}，滿 ${S.free.toLocaleString('en-US')} 元免運。大約兩三天會到。</p></details>
    <details><summary>退換貨</summary><p>收到七天內，吊牌還在就能換尺寸或退貨。到「我的訂單」就能申請。</p></details></div>
    <section class="pair"><h3>可以一起穿</h3><div>${g.pair.map(id => { const o = cart.good(id); return `<button type="button" data-id="${id}"><span class="pic">${pic(o, 0, '(max-width:639px) 33vw, 300px', CELL)}</span><b>${o.name}</b><span>${money(o.price)}</span></button>`; }).join('')}</div></section>`;
  const shot = $('.shot', look), draw = () => { shot.innerHTML = zoom ? near(g, now) : pic(g, now, '(max-width:639px) 100vw, 520px', [480, 800, 1200]); };
  const w = wire(look, g, { size, show: i => { if (i === now) return; now = i; draw(); } }); lookPaint = w.paint;
  $('.views', look).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; zoom = b.textContent === '近看'; $$('.views button', look).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('.pair', look).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) openLook(cart.good(b.dataset.id), 0); });
  if (!look.open) look.showModal(); look.scrollTop = 0; $('h2', look).focus({ preventScroll: true });
  if (chart && g.chart) { const c = $('caption', look); c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); }
}

const row = (l, fixed) => { const g = cart.good(l.id), c = g.colors[l.color][0], t = `${c}${one(g) ? '' : `，${l.size} 號`}`; return `<li data-k="${l.id}|${l.color}|${l.size}"><span class="pic ${g.tone}">${pic(g, l.color)}</span><div><b>${g.name}</b><span>${t}${fixed ? `，${l.n} 件` : ''}</span></div>${fixed ? '' : `<div class="qty"><button type="button" data-d="-1" aria-label="${g.name}少一件">${l.n === 1 ? '刪除' : '−'}</button><b>${l.n}</b><button type="button" data-d="1" aria-label="${g.name}多一件"${l.n >= cart.cap(l) ? ' disabled' : ''}>＋</button></div>`}<span class="sum">${money(l.n * g.price)}</span></li>`; };
function drawBag() {
  const sum = cart.sum(), gap = S.free - sum, low = Math.min(...Object.values(S.ship).map(w => w[1]));
  $('.in', bag).innerHTML = '<h2 tabindex="-1">購物袋</h2>' + (cart.items.length ? `<ul>${cart.items.map(l => row(l)).join('')}</ul>
      <p class="gap">${gap > 0 ? `再買 ${money(gap)} 就免運` : '這單免運'}</p><p class="total"><span>商品</span><b>${money(sum)}</b></p>${gap > 0 ? `<p>運費 ${low} 元起，下一步選怎麼拿。</p>` : ''}<button type="button" class="btn send">去結帳</button><p class="tiny">模擬結帳，沒有任何交易。</p>`
      : '<p>還是空的。選好顏色和尺寸，按「放進購物袋」就會出現在這裡。</p><button type="button" class="btn close">去逛逛</button>');
}
function openBag() { drawBag(); if (!bag.open) bag.showModal(); bag.scrollTop = 0; if (cart.items.length) pay().catch(() => {}); }
$('.open').addEventListener('click', openBag);
$('.in', bag).addEventListener('click', async e => {
  const q = e.target.closest('[data-d]');
  if (q) { const k = q.closest('li').dataset.k, [id, c, size] = k.split('|'), l = { id, color: +c, size }; cart.set(l, cart.n(l) + +q.dataset.d); count(); drawBag(); ($$('li', bag).find(x => x.dataset.k === k)?.querySelector(`[data-d="${q.dataset.d}"]:not(:disabled)`) || $('h2', bag)).focus(); }
  const go = e.target.closest('.send'); if (!go || go.disabled) return;
  go.disabled = true; try { const c = await pay(); bag.close(); await c.open(); } catch { go.disabled = false; $('.tiny', bag).textContent = '結帳頁沒有載入成功，請檢查網路，再按一次。'; }
});

/* 訂單或庫存變了：每一格都重畫 */
const changed = () => { count(); paints.forEach(f => f()); if (look.open) lookPaint?.(); if (bag.open) drawBag(); };
/* 結帳和我的訂單：用到才載入；載入失敗下次再試 */
const ctx = { S, cart, money, row, calm, changed, orders: no => openOrders(no) }; let P = null, O = null, coNow = null, orNow = null;
const pay = () => P ||= import('./checkout.js?v=d5fdcc93').then(m => coNow = m.createCheckout($('.co'), ctx)).catch(e => { P = null; throw e; });
const list = () => O ||= import('./orders.js?v=d5fdcc93').then(m => orNow = m.createOrders(mine, ctx)).catch(e => { O = null; throw e; });
async function openOrders(no) { try { (await list()).open(no); } catch { $('.kinds .my').textContent = '沒載入，再按一次'; } }
addEventListener('storage', e => { if (e.key === 'xiangkou') { cart.read(); changed(); coNow?.sync(); orNow?.sync(); } });
count();
