/* 後台：市集、庫存、商品、報表。規則在 stall.js，算帳在 report.js。 */
import { iso, plus } from './stall.js?v=a0fb8ce1';
import { almanac, fairsCsv, needs, oclock, period, salesCsv, spans, tally } from './report.js?v=a0fb8ce1';
import { $, $$, advice, books, chips, date, dow, esc, grand, leaf, money, patch, photo, say, sheet, shop, step, week, wire } from './ui.js?v=a0fb8ce1';
const still = matchMedia('(prefers-reduced-motion:reduce)'), sum = (l, f) => l.reduce((n, x) => n + f(x), 0), pct = r => `${(r * 100).toFixed(1)}%`;
const row = (k, n, small = '', f = money) => `<tr><th scope="row">${k}${small ? `<small>${small}</small>` : ''}</th><td>${f(n)}</td></tr>`;
let view = 'fairs', pick = null, span = 'month', form = {}, oven = null; const V = {};

/* 市集：一疊日曆，一張是一場，往後翻就把上面那張撕掉 */
const all = () => books.s.fairs.filter(f => f.open || f.date >= books.today).sort((a, z) => a.date < z.date ? -1 : a.date > z.date ? 1 : (a.open || Infinity) - (z.open || Infinity) || 0);
const upcoming = () => all().find(f => !f.open), first = () => (books.live || all().find(f => f.date === books.today && !f.open) || all().filter(f => f.shut && f.date === books.today).at(-1) || upcoming() || all().at(-1))?.id;
const state = f => f.shut ? 'done' : f.open ? 'live' : 'plan', tag = f => state(f) === 'live' ? '擺攤中' : f.date === books.today ? '今天' : '還沒到';
const before = f => { const last = books.s.fairs.filter(x => x.shut && x.place === f.place && x.date < f.date).at(-1); return last ? `<p class="from">上次去是 ${date(last.date)}</p>${advice(almanac(books, tally(books, last)))}` : '<p class="from">第一次去這裡</p>'; };
const page = f => leaf(f.date, `<p class="at">${esc(f.place)}</p>${f.shut ? advice(almanac(books, tally(books, f))) : f.open ? '<p class="stamp">擺攤中</p>' : before(f)}`, 'article', ` data-key="${f.id}"`);
const ranks = (L, val, text) => { const top = Math.max(1, ...L.map(val)); return `<ul class="ranks">${L.map(x => { const [a, b, img = ''] = text(x); return `<li${img ? ' class="pic"' : ''}>${img}<span class="label">${a}</span><span class="track"><i style="width:${Math.max(0, val(x) / top * 100).toFixed(1)}%"></i></span><span class="val">${b}</span></li>`; }).join('')}</ul>`; };
V.fairs = el => {
  const L = all(); if (!L.some(f => f.id === pick)) pick = first(); const i = L.findIndex(f => f.id === pick), f = L[i], P = period(books, plus(books.today, -59), books.today).places, best = P[0];
  patch(el, `<div class="wall"><div class="pad"><div class="pile" aria-hidden="true"></div>${f ? page(f) : '<div class="leaf"><p class="from">還沒有排場次</p></div>'}
      <div class="flip"><button type="button" class="btn alt" data-do="prev" ${i > 0 ? '' : 'disabled'}>前一場</button><button type="button" class="btn alt" data-do="tear" ${i < L.length - 1 ? '' : 'disabled'}>撕下，看下一場</button></div></div>
      <div class="about">${f ? about(f) : '<h1 tabindex="-1">排第一場</h1>'}</div></div>
    <section class="block"><div class="head"><h2>所有場次</h2><button type="button" class="btn" data-do="plan">排一場</button></div><ul class="strip">${L.map(x => { const t = x.shut ? tally(books, x) : null; return `<li><button type="button" class="tab d${dow(x.date)}" data-do="look:${x.id}" aria-pressed="${x.id === pick}" aria-label="${date(x.date)}${esc(x.place)}，${t ? `賺 ${money(t.gain)}` : tag(x)}"><span class="ym">${+x.date.slice(5, 7)} 月</span><span class="n">${+x.date.slice(8)}</span><span class="d">${week(x.date).slice(-1)}</span><span class="g">${t ? money(t.gain) : tag(x)}</span></button></li>`; }).join('')}</ul></section>
    <section class="block"><h2>${best ? `${esc(best.place)}最好賺，平均一場 ${money(best.each)}` : '還沒有收攤過的場次'}</h2><p class="say">最近 60 天，每場扣掉材料、報廢和攤租之後平均剩多少。</p>${ranks(P, p => p.each, p => [`${esc(p.place)}<small>去了 ${p.n} 次</small>`, `${money(p.each)}<small>平均收入 ${money(p.avg)}</small>`])}</section>`);
};
function about(f) {
  const s = state(f), title = `<h1 tabindex="-1">${esc(f.place)}</h1><p class="when">${date(f.date)}，攤租 ${money(f.fee)}</p>`;
  if (s === 'plan') {
    const N = needs(books, f), bake = N.filter(g => g.q), near = upcoming()?.id === f.id, n = sum(bake, g => g.q); return `${title}<h2>${bake.length ? `還要烤 ${n} 個` : '要帶的都烤好了'}</h2><p class="say">照上次在這裡的銷售算出要帶幾個，減掉家裡到那天還能賣的。${bake.length && !near ? '前面還有場次，賣完這個數字會再變。' : ''}</p>
      <ul class="bake">${N.map(g => `<li${g.q ? '' : ' class="have"'}>${photo(g.id)}<b>${esc(g.name)}</b><span>帶 ${g.want}，家裡 ${g.have}</span><strong>${g.q ? `烤 ${g.q}` : '夠了'}</strong></li>`).join('')}</ul>
      <div class="acts">${bake.length && near ? `<button type="button" class="btn" data-do="baked:${f.id}">烤好了，記進庫存</button>` : ''}${f.date === books.today && !books.live ? '<a class="btn alt" href="./">去出攤</a>' : ''}<button type="button" class="link" data-do="drop:${f.id}">取消這一場</button></div>`;
  }
  const t = tally(books, f); if (s === 'live') {
    const low = t.goods.map(g => [books.good(g.sku), books.level(g.sku).stall.q]).filter(([, q]) => q <= shop.low); return `${title}<p class="now"><span>目前賣了</span><b data-key="${t.sales}">${grand(t.sales)}</b><span>${t.count} 單，${t.q} 個，攤位還有 ${sum(t.goods, g => books.level(g.sku).stall.q)} 個</span></p>${low.length ? `<p class="lows">快沒了：${low.map(([g, q]) => `<mark>${esc(g.name)} ${q}</mark>`).join(' ')}</p>` : ''}${table(t, true)}<div class="acts"><a class="btn alt" href="./">到結帳端</a></div><p class="say">結帳端每結一單，這裡會跟著變。</p>`;
  }
  return `${title}<table class="profit"><tbody>${row('收入', t.sales, `${t.count} 單，${t.q} 個${t.off ? `，已扣折扣 ${money(t.off)}` : ''}`)}${row('賣掉的材料成本', -t.cost)}${row('試吃、報廢和對不上的', -t.waste)}${row('攤租', -t.fee)}${t.diff ? row('錢盒差額', t.diff, t.diff < 0 ? '比帳上少' : '比帳上多') : ''}</tbody><tfoot>${row('這場賺', t.gain, '還沒扣自己的工錢和手續費', grand)}</tfoot></table><details><summary>每樣賣了幾個</summary>${table(t)}</details>`;
}
const table = (t, live) => `<div class="scroll"><table class="list"><thead><tr><th>商品</th><th>帶</th><th>賣</th><th>${live ? '剩' : '報廢'}</th>${live ? '' : '<th>帶回</th>'}<th>收入</th></tr></thead><tbody>${[...t.goods].sort((a, z) => z.amt - a.amt).map(g => `<tr><td>${esc(books.good(g.sku).name)}</td><td>${g.brought}</td><td>${g.sold}</td><td>${live ? books.level(g.sku).stall.q : g.tossed}</td>${live ? '' : `<td>${g.home}</td>`}<td>${money(g.amt)}</td></tr>`).join('')}</tbody></table></div>`;
/* 撕日曆：把現在這張複製一份蓋在上面，再讓它掉下去；往回翻就是貼回來 */
function flip(to) {
  const L = all(), i = L.findIndex(f => f.id === pick), j = L.findIndex(f => f.id === to); if (i === j || j < 0) return; const ghost = $('.pad .leaf').cloneNode(true); $$('.pad .ghost').forEach(x => x.remove()); pick = to; draw(); if (still.matches) return;
  if (j > i) { ghost.classList.add('ghost'); ghost.setAttribute('aria-hidden', 'true'); $('.pad').append(ghost); ghost.animate([{ transform: 'none' }, { transform: 'perspective(900px) rotateX(-22deg) rotate(-2deg)', offset: .3 }, { transform: 'perspective(900px) translate(8%,115%) rotateX(-8deg) rotate(13deg)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.5,0,.8,.5)' }).onfinish = () => ghost.remove(); }
  else $('.pad .leaf').animate([{ transform: 'perspective(900px) translate(8%,70%) rotate(11deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' });
}
const turn = d => { const L = all(), f = L[L.findIndex(f => f.id === pick) + d]; if (f) flip(f.id); };

/* 庫存 */
V.stock = el => {
  const G = books.s.goods.filter(g => !g.hide || books.level(g.id).home.q), next = books.after(books.today), stale = sum(G, g => books.stale(g.id)), n = sum(G, g => books.level(g.id).home.q), worth = sum(G, g => books.level(g.id).home.amt + books.level(g.id).stall.amt);
  patch(el, `<div class="head"><div><h1 tabindex="-1">${books.live ? `家裡 ${n} 個，攤位 ${sum(G, g => books.level(g.id).stall.q)} 個` : `家裡有 ${n} 個`}</h1><p>全部的材料成本 ${money(worth)}。點照片可以盤點、報廢，看每一筆進出。</p></div><button type="button" class="btn" data-do="bake">烤好入庫</button></div>
    ${stale ? `<div class="warn"><p><mark>${stale} 個過期了</mark>${G.filter(g => books.stale(g.id)).map(g => `${esc(g.name)} ${books.stale(g.id)}`).join('、')}</p><button type="button" class="btn alt" data-do="stale">全部報廢</button></div>` : ''}
    <ul class="goods">${G.map(g => { const x = books.level(g.id), old = books.stale(g.id), on = x.home.q + x.stall.q, soon = on - old - books.fine(g.id, next); return `<li><button type="button" class="good${on ? '' : ' gone'}" data-do="item:${g.id}">${photo(g.id)}<span class="txt"><b>${esc(g.name)}</b><span>家裡 <strong>${x.home.q}</strong>${books.live ? `，攤位 <strong>${x.stall.q}</strong>` : ''}</span>${old ? `<mark>過期 ${old}</mark>` : soon > 0 ? `<span class="soft">${soon} 個放不到 ${date(next).split('（')[0]}</span>` : ''}</span></button></li>`; }).join('')}</ul>`);
};
const WHY = { open: '一開始就有', bake: '烤好', sell: '賣出', try: '試吃', toss: '報廢', count: '盤點', miss: '收攤對不上' };
/* 同一場賣掉的合成一行，取消的抵掉 */
const trail = id => { const out = []; for (const m of books.trail(id)) { const why = m.why === 'void' ? 'sell' : m.why, x = out.at(-1); if (why === 'sell' && x?.why === 'sell' && x.fair === m.fair) x.q += m.q; else out.push({ ...m, why }); if (out.length > 30) break; } return out.filter(m => m.q).slice(0, 30); };
const item = id => { const x = books.level(id), B = books.batches(id); return `<div class="face">${photo(id)}<div><p><b class="big">${x.home.q}</b> 個在家裡${x.stall.q ? `，${x.stall.q} 個在攤位` : ''}</p>${B.length ? `<ul>${B.map(b => `<li>${date(b.day)}烤的 ${b.q} 個，${b.last < books.today ? '<mark>過期了</mark>' : `可以賣到 ${date(b.last)}`}</li>`).join('')}</ul>` : '<p class="none">現在沒有存貨。</p>'}</div></div>
  <form class="row" data-form="count:${id}"><label>數一數，家裡實際有幾個<input type="text" name="n" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${x.home.q}"></label><button class="btn alt">盤點</button></form><form class="row" data-form="toss:${id}"><label>要丟掉幾個<input type="text" name="n" inputmode="numeric" maxlength="4" autocomplete="off"></label><button class="btn alt">報廢</button></form>
  <h3>最近的進出</h3><ul class="trail">${trail(id).map(m => { const f = m.fair && books.fair(m.fair); return `<li><span>${date(iso(m.at))}</span><b>${m.why === 'move' ? (m.q < 0 ? '帶去攤位' : '帶回家') : WHY[m.why]}</b><span>${f ? esc(f.place) : ''}</span><strong>${m.why === 'move' ? Math.abs(m.q) : `${m.q > 0 ? '+' : '−'}${Math.abs(m.q)}`}</strong></li>`; }).join('')}</ul>`; };

/* 商品 */
V.goods = el => {
  const on = books.goods, off = books.s.goods.filter(g => g.hide), card = g => `<li><button type="button" class="good${g.hide ? ' gone' : ''}" data-do="edit:${g.id}">${photo(g.id)}<span class="txt"><b>${esc(g.name)}</b><span>${money(g.price)}</span><span class="soft">一個賺 ${money(g.price - g.cost)}</span></span></button></li>`;
  patch(el, `<div class="head"><div><h1 tabindex="-1">賣 ${on.length} 樣東西</h1><p>改了價格，結帳端馬上跟著變。以前賣掉的照當時的價格算。</p></div><button type="button" class="btn" data-do="edit">新增商品</button></div><ul class="goods">${on.map(card).join('')}</ul>${off.length ? `<h2>下架的</h2><ul class="goods">${off.map(card).join('')}</ul>` : ''}`);
};
const field = (k, t, v, tail = '') => `<label class="field">${t}<input type="text" name="${k}" value="${esc(v ?? '')}" autocomplete="off" ${k === 'name' ? 'maxlength="12"' : 'inputmode="numeric" maxlength="5"'}>${tail ? `<small>${tail}</small>` : ''}</label>`;
const editor = id => { const g = books.good(id) || {}, src = form.img || g.img || (g.id ? `photos/${g.id}.webp` : ''); return `<form data-form="keep:${id || ''}"><div class="face"><label class="shot">${src ? `<img src="${esc(src)}" alt="">` : '<span>放一張照片</span>'}<input type="file" accept="image/*" class="sr" data-photo><em>${src ? '換照片' : '選照片'}</em></label><div>${field('name', '商品名稱', g.name)}${field('price', '賣多少', g.price)}</div></div><div class="two">${field('cost', '一個的成本', g.cost, '材料加包裝')}${field('days', '可以賣幾天', g.days, '烤好那天算第 1 天')}</div><p class="say">照片會自動裁成正方形，只存在這個瀏覽器。</p><div class="acts"><button class="btn">${g.id ? '存起來' : '加進商品'}</button>${g.id ? `<button type="button" class="link" data-do="${g.hide ? 'show' : 'hide'}:${id}">${g.hide ? '重新上架' : '下架'}</button>` : ''}</div></form>`; };
/* 選了照片：從中間裁成正方形，縮到 640，轉成小檔再存 */
async function square(file) {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height), n = Math.min(640, s), c = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, n, n); bmp.close(); const web = c.toDataURL('image/webp', .75); return web.startsWith('data:image/webp') ? web : c.toDataURL('image/jpeg', .78);
}

/* 報表 */
const nice = n => { const p = 10 ** Math.floor(Math.log10(n || 1)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= n) || 1000; }; let shown = null;
V.report = el => {
  const [name, from, to] = spans(books.today)[span], P = shown = period(books, from, to), n = P.fairs.length, max = nice(Math.max(1, ...P.fairs.map(t => t.sales))), H = Object.entries(P.hours).map(([h, v]) => [+h, v]).sort((a, z) => a[0] - z[0]), rush = [...H].sort((a, z) => z[1] - a[1])[0], ways = Object.entries(P.ways).sort((a, z) => z[1] - a[1]), none = '<p class="none">這段時間沒有賣東西。</p>';
  patch(el, `<div class="head"><div><h1 tabindex="-1">${name}${P.gain < 0 ? `賠 ${money(-P.gain)}` : `賺 ${money(P.gain)}`}</h1><p>${date(from)}到 ${date(to)}，擺了 ${n} 場。</p></div>${chips(Object.entries(spans(books.today)).map(([k, [t]]) => [k, t]), span, 'span')}</div>
    <div class="cols"><section class="card"><table class="profit"><caption>錢怎麼來、怎麼去</caption><tbody>${row('收入', P.sales, `${P.count} 單，${P.q} 個${P.off ? `，已扣折扣 ${money(P.off)}` : ''}`)}${row('賣掉的材料成本', -P.cost)}${row('試吃、報廢和對不上的', -P.waste, P.sales ? `收入的 ${pct(P.waste / P.sales)}` : '')}${row('攤租', -P.fee)}${P.diff ? row('錢盒差額', P.diff) : ''}</tbody><tfoot>${row('賺', P.gain, '還沒扣自己的工錢和手續費', grand)}</tfoot></table></section>
      <section class="card"><h2>每場收入</h2>${n ? `<div class="chart" style="--n:${n}"><span class="grid" style="bottom:100%">${max.toLocaleString()}</span><span class="grid" style="bottom:50%">${(max / 2).toLocaleString()}</span><div class="bars">${P.fairs.map((t, i) => `<button type="button" data-tip="${i}" data-do="look:${t.fair.id}" tabindex="${i === n - 1 ? 0 : -1}" aria-label="${date(t.fair.date)}${esc(t.fair.place)}，收入 ${money(t.sales)}，賺 ${money(t.gain)}"><i style="height:${(t.sales / max * 100).toFixed(2)}%"></i></button>`).join('')}</div><div class="tip" hidden></div></div><div class="axis" style="--n:${n}" aria-hidden="true">${P.fairs.map((t, i) => `<span>${n < 11 || i % 3 === 0 ? `${+t.fair.date.slice(5, 7)}/${+t.fair.date.slice(8)}` : ''}</span>`).join('')}</div>
        <details><summary>看每場的數字</summary><div class="scroll"><table class="list"><thead><tr><th>場次</th><th>收入</th><th>賺</th></tr></thead><tbody>${[...P.fairs].reverse().map(t => `<tr><td>${date(t.fair.date)}${esc(t.fair.place)}</td><td>${money(t.sales)}</td><td>${money(t.gain)}</td></tr>`).join('')}</tbody></table></div></details>` : none}</section>
      <section class="card"><h2>賣最多的</h2>${P.sales ? ranks(P.goods.filter(g => g.q).slice(0, 9), g => g.amt, g => [esc(books.good(g.sku).name), `${money(g.amt)}<small>${g.q} 個${g.tossed ? `，報廢 ${g.tossed}` : ''}</small>`, photo(g.sku)]) : none}</section>
      <section class="card"><h2>${rush ? `${oclock(rush[0])}最忙` : '什麼時候最忙'}</h2>${H.length ? ranks(H, x => x[1], x => [oclock(x[0]), money(x[1])]) : none}${ways.length ? `<h2>怎麼付錢</h2>${ranks(ways, x => x[1], x => [x[0], `${money(x[1])}<small>占 ${pct(x[1] / (P.sales || 1))}</small>`])}` : ''}</section></div>
    <section class="block"><h2>下載</h2><p class="say">CSV 檔，用 Excel 打開就能看。</p><div class="acts"><button type="button" class="btn alt" data-do="save:fairs">${name}每一場的帳</button><button type="button" class="btn alt" data-do="save:sales">${name}每一單的明細</button></div></section>`);
};
/* 圖表：滑過、點到或用鍵盤移到哪一場，就說那場的數字；按下去看那一場 */
const tip = e => { const c = $('.chart'); if (!c || !shown) return; const el = $('.tip', c), b = e.target.closest?.('[data-tip]'), t = b && shown.fairs[b.dataset.tip]; if (!t) { el.hidden = true; return; } const x = (+b.dataset.tip + .5) / shown.fairs.length; el.innerHTML = `<b>${money(t.sales)}</b>${date(t.fair.date)}${esc(t.fair.place)}<br>賺 ${money(t.gain)}`; el.hidden = false; el.style.left = `calc(56px + (100% - 56px) * ${x})`; el.style.translate = `${-x * 100}% 0`; };
document.addEventListener('pointerover', tip); document.addEventListener('focusin', tip);
document.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key], b = e.target.closest?.('[data-tip]'); if (k && b) { e.preventDefault(); const B = $$('[data-tip]'); B[B.indexOf(b) + k]?.focus(); } });
function save(k) {
  const [, from, to] = spans(books.today)[span], url = URL.createObjectURL(new Blob([k === 'fairs' ? fairsCsv(books, from, to) : salesCsv(books, from, to)], { type: 'text/csv;charset=utf-8' })), a = Object.assign(document.createElement('a'), { href: url, download: `${k === 'fairs' ? '每場的帳' : '每單明細'}_${from}_${to}.csv` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); say('開始下載，檔案用 Excel 打開就能看');
}

/* 執行一個改動：不行就說原因，可以就關掉視窗、重畫、說結果 */
const act = (r, text) => { if (r.stop) { say(esc(r.stop), { bad: true }); return false; } sheet.close(); draw(); say(typeof text === 'function' ? text(r) : text, { back: true }); return true; };
const baking = start => { oven = { ...start }; sheet.show('烤好了幾個？', () => { const n = sum(Object.values(oven), q => q); return `<p class="lead">記進家裡的庫存，成本照商品設定的算。</p><ul class="rows">${books.goods.map(g => `<li>${photo(g.id)}<p><b>${esc(g.name)}</b><span>家裡 ${books.level(g.id).home.q}</span></p>${step(g.id, oven[g.id] || 0, esc(g.name))}</li>`).join('')}</ul><div class="acts stick"><button type="button" class="btn go" data-do="stocked" ${n ? '' : 'disabled'}>入庫 ${n} 個</button></div>`; }); };
const spots = () => { const m = new Map(shop.places.map(p => [p.name, p.fee])); for (const f of books.s.fairs) m.set(f.place, f.fee); return m; };
const DO = {
  forget: () => { pick = null; }, prev: () => turn(-1), tear: () => turn(1),
  look: id => { if (view !== 'fairs') { pick = +id; go('fairs'); return; } flip(+id); $('.wall').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); },
  baked: id => baking(Object.fromEntries(needs(books, books.fair(+id)).filter(g => g.q).map(g => [g.id, g.q]))), bake: () => baking({}), stocked: () => act(books.bake(oven), r => `入庫 ${r.n} 個`), stale: () => act(books.tossStale(), r => `報廢 ${r.n} 個`),
  drop: id => { const f = books.fair(+id); act(books.drop(+id), `${date(f.date)}${esc(f.place)}取消了`); },
  plan: () => { let d = books.today; while (books.s.fairs.some(f => f.date === d)) d = plus(d, 1); sheet.show('排一場', () => `<form data-form="plan"><label class="field">哪一天<input type="date" name="date" value="${d}" min="${books.today}" required></label><p>去哪裡</p>${chips([...spots()].slice(0, 6).map(([k]) => [k, esc(k)]), '', 'spot')}<label class="field gap">或填新的市集<input type="text" name="place" maxlength="20" autocomplete="off"></label>${field('fee', '一天的攤租', '')}<button class="btn go">排進日曆</button></form>`); },
  spot: (k, b) => { $$('[data-do^="spot:"]').forEach(x => x.setAttribute('aria-pressed', x === b)); const f = b.form; f.place.value = k; f.fee.value = spots().get(k); },
  item: id => sheet.show(esc(books.good(id).name), () => item(id)), edit: id => { form = {}; sheet.show(id ? esc(books.good(id).name) : '新增商品', () => editor(id)); },
  hide: id => act(books.hide(id), `${esc(books.good(id).name)}下架了，結帳端不會再出現`), show: id => act(books.hide(id, false), `${esc(books.good(id).name)}上架了`),
  span: k => { span = k; draw(); }, save,
};
const draw = () => { $$('main>section').forEach(s => { s.hidden = s.dataset.view !== view; if (s.hidden) s.replaceChildren(); }); $$('.top nav a').forEach(a => a.hash === `#${view}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); V[view]($(`[data-view=${view}]`)); };
/* 選到的那張日曆捲進畫面 */
const center = () => { const s = $('.strip'), b = $('.tab[aria-pressed=true]'); if (s && b) s.scrollLeft = b.offsetLeft - s.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2; };
/* 內嵌在別的頁面時可能不能改網址，所以分頁不靠網址也能換 */
function go(v) { const moved = v !== view; view = V[v] ? v : 'fairs'; try { if (location.hash.slice(1) !== view) history.pushState(null, '', `#${view}`); } catch { /* 不能改就算了 */ } sheet.close(); draw(); if (moved) { center(); scrollTo(0, 0); $(`[data-view=${view}] h1`)?.focus({ preventScroll: true }); } }
wire(DO, draw, (id, d, to) => { if (oven && sheet.open) { oven[id] = Math.min(999, Math.max(0, to ?? (oven[id] || 0) + d)); sheet.draw(); } });
document.addEventListener('click', e => { const a = e.target.closest('.top nav a'); if (a) { e.preventDefault(); go(a.hash.slice(1)); } });
const fromUrl = () => { view = V[location.hash.slice(1)] ? location.hash.slice(1) : 'fairs'; sheet.close(); draw(); center(); }; addEventListener('popstate', fromUrl); addEventListener('hashchange', fromUrl);
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); const [k, id] = f.dataset.form.split(':'), int = n => { const v = f.elements[n].value.trim().replaceAll(',', ''); return /^\d+$/.test(v) ? +v : NaN; };
  if (k === 'count') act(books.count(id, int('n')), r => `盤點好了，${r.d > 0 ? '多' : '少'} ${Math.abs(r.d)} 個`); else if (k === 'toss') act(books.toss(id, int('n')), r => `報廢 ${r.n} 個`);
  else if (k === 'plan') { const r = books.plan({ date: f.elements.date.value, place: f.elements.place.value, fee: f.elements.fee.value.trim() === '' ? 0 : int('fee') }); if (!r.stop) pick = r.id; if (act(r, () => `${date(books.fair(r.id).date)}排好了`)) { center(); scrollTo(0, 0); } }
  else if (k === 'keep') act(books.keep({ id: id || undefined, name: f.elements.name.value, price: int('price'), cost: int('cost'), days: int('days'), img: form.img }), id ? '存好了' : '加好了，結帳端也看得到');
});
document.addEventListener('change', async e => { const i = e.target.closest('[data-photo]'); if (!i?.files[0]) return; $('.shot em').textContent = '讀取中…'; try { form.img = await square(i.files[0]); const s = $('.shot'), im = $('img', s) || Object.assign(document.createElement('img'), { alt: '' }); im.src = form.img; $('span', s)?.replaceWith(im); $('em', s).textContent = '換照片'; } catch { $('.shot em').textContent = '選照片'; say('這個檔案打不開，換一張 JPG 或 PNG 試試', { bad: true }); } });
fromUrl();
