/* 訂單、庫存、進貨三頁 */
import { open, pieces, total } from './stock.js?v=37e6a8eb';
export function views(ctx) {
  const { $, $$, books, shop, skus, esc, money, date, eta, item, pile, say, chips } = ctx, V = {};

  /* 訂單 */
  let kind = 'yes', much = 20, find = '';
  V.kind = k => { kind = k; much = 20; find = ''; ctx.draw(); $(`[data-do="kind:${k}"]`)?.focus(); }; V.more = () => { much += 30; ctx.draw(); };
  V.orders = el => {
    const plan = books.share(), L = books.s.orders, set = { yes: L.filter(o => plan.get(o)?.ready), wait: L.filter(o => plan.get(o)?.ready === false), done: L.filter(o => o.done).sort((a, b) => b.done - a.done), void: L.filter(o => o.void).reverse() }, hit = o => !find || [o.name, o.ref, o.no, o.from, ...o.lines.map(l => `${skus.get(l.sku).name} ${l.sku}`)].join(' ').toLowerCase().includes(find.toLowerCase());
    const none = { yes: '沒有可以出的訂單。匯入新的，或到「等貨」看看缺什麼。', wait: '沒有訂單在等貨。', done: '還沒有出過貨。', void: '沒有取消的訂單。' }[kind];
    /* 缺的東西什麼時候會來 */
    const hope = o => { const id = plan.get(o).lines.find(x => x.need > x.have).sku, b = books.s.buys.find(b => open(b) && b.lines.some(x => x.sku === id && x.q > x.got)); return b ? [`${shop.vendors[b.vendor].name}${eta(b)}`, `receive:${b.no}`, '到貨入庫'] : ['還沒向廠商叫貨', 'view:buy', '去補貨']; };
    /* 錢的狀況和有沒有退過 */
    const note = o => { const b = books.bill(o), t = [o.backs && '有退貨', b && !b.wait && (b.back ? '要退款' : `還沒收 ${b.amt === total(o) ? '' : money(b.amt)}`), b?.wait && o.pays?.length && '收過訂金'].filter(Boolean).join('，'); return t ? `<small${b?.late || b?.back ? ' class="hot"' : ''}>${t}</small>` : ''; };
    const row = o => {
      const x = plan.get(o), h = kind === 'wait' && hope(o);
      return `<li class="order"><button type="button" class="who" data-do="order:${o.no}"><b>${esc(o.name)}</b><span>${date(o.at)}，${esc(o.from)}${o.ref ? ` ${esc(o.ref)}` : ''}</span>${o.note ? `<span>備註：${esc(o.note)}</span>` : ''}</button>
        <ul class="lines">${o.lines.map((l, i) => { const p = x?.lines[i], lack = p ? p.need - p.have : 0; return `<li>${item(l.sku, `<b>${l.q} 件</b>`)}${lack ? `<em>缺 ${lack}</em>` : ''}${l.out && !o.done ? `<small>已出 ${l.out}</small>` : ''}</li>`; }).join('')}${h ? `<li class="hope">${h[0]}</li>` : ''}</ul>
        <div class="do"><span>${money(total(o))}${note(o)}</span>${kind === 'yes' ? `<button type="button" class="btn alt" data-do="ship:${o.no}">出貨</button>` : h ? `<button type="button" class="btn alt" data-do="${h[1]}">${h[2]}</button>` : ''}</div></li>`;
    };
    const list = () => { const l = set[kind].filter(hit); return l.length ? `<ul class="rows orders">${l.slice(0, much).map(row).join('')}</ul>${l.length > much ? '<button type="button" class="btn alt" data-do="more">再看 30 張</button>' : ''}` : `<p class="none">${find ? '找不到符合的訂單。' : none}</p>`; };
    el.innerHTML = `<div class="head"><h1 tabindex="-1">訂單</h1><div class="acts"><button type="button" class="btn alt" data-do="write:order">新增訂單</button>${set.yes.length ? `<button type="button" class="btn" data-do="pick">出貨 ${set.yes.length} 張</button>` : ''}</div></div>
      ${chips([['yes', `可以出貨 ${set.yes.length}`], ['wait', `等貨 ${set.wait.length}`], ['done', `出貨了 ${set.done.length}`], ...(set.void.length || kind === 'void' ? [['void', `取消 ${set.void.length}`]] : [])], kind, 'kind')}
      ${kind === 'done' ? `<label class="find">找訂單<input type="search" placeholder="姓名、訂單編號或品項" value="${esc(find)}"></label>` : ''}<div class="list">${list()}</div>`;
    el.oninput = e => { if (!e.target.matches('[type=search]')) return; find = e.target.value.trim(); much = 20; $('.list', el).innerHTML = list(); };
  };

  /* 庫存：一層板是一個尺寸，一疊是一個花色。seen 記得上次看到幾件，新放上去的會落下來 */
  let goods = Object.keys(shop.goods)[0]; const seen = new Map(); for (const id of skus.keys()) seen.set(id, books.level(id).on); ctx.forget = () => { for (const id of skus.keys()) seen.set(id, books.level(id).on); };
  V.goods = k => { goods = k; ctx.draw(); $(`[data-do="goods:${k}"]`)?.focus(); }; V.shelf = id => { goods = skus.get(id).good; ctx.go('stock'); };
  V.stock = el => {
    const G = shop.goods[goods], ids = [...skus.values()].filter(k => k.good === goods), worth = [...skus.keys()].reduce((n, id) => n + books.level(id).amt, 0), lowIn = g => [...skus.values()].filter(k => k.good === g && books.level(k.id).free < k.low).length;
    /* 只有一種花色的，尺寸就並排放同一層 */
    const rows = G.cloth.length > 1 ? (G.sizes.length ? G.sizes : ['']).map(z => [shop.sizes[z], ids.filter(k => k.size === z)]) : [['', ids]];
    const stand = k => { const x = books.level(k.id), was = seen.get(k.id); seen.set(k.id, x.on); const low = x.free < k.low, label = G.cloth.length > 1 ? shop.cloth[k.cloth] : shop.sizes[k.size]; return `<li><button type="button" data-do="sku:${k.id}" aria-label="${k.name}，可賣 ${Math.max(0, x.free)} 件${x.free < 0 ? `，還欠 ${-x.free} 件` : ''}，已接單 ${x.held} 件，在路上 ${x.coming} 件">${pile(k.id, { free: x.free, held: Math.min(x.on, x.held), coming: x.coming, was: x.on > was ? was : Infinity })}<span class="board"></span><span class="tag${low ? ' low' : ''}"><b>${x.free < 0 ? `欠 ${-x.free}` : x.free}</b>${label}</span></button></li>`; };
    el.innerHTML = `<div class="head"><h1 tabindex="-1">庫存</h1><p>全部庫存的成本 <b>${money(worth)}</b></p></div>
      ${chips(Object.entries(shop.goods).map(([k, g]) => [k, `${g.name}${lowIn(k) ? `<i class="dot" title="有 ${lowIn(k)} 項快沒貨"></i><span class="sr">，${lowIn(k)} 項快沒貨</span>` : ''}`]), goods, 'goods')}
      <div class="closet">${rows.map(([t, l]) => `${t ? `<h2>${t}</h2>` : ''}<ul class="shelf" style="--n:${l.length}">${l.map(stand).join('')}</ul>`).join('')}</div>
      <ul class="legend f-SE"><li><i></i>可以賣，牌子上的數字</li><li><i class="held"></i>已接單，還沒出</li><li><i class="coming"></i>廠商在路上</li><li><b class="low">紅色</b>低於安全量</li></ul><p class="tiny">一層就是一件。點一疊看每次進出，也可以盤點。</p>`;
  };

  /* 進貨：建議量可以改，改過的記在 edit；extra 是自己加的 */
  const edit = new Map(), extra = new Set(); const val = k => edit.get(k.id) || { q: k.q || 0, cost: k.cost };
  const listOf = v => { const l = books.suggest().filter(k => k.vendor === v), has = new Set(l.map(k => k.id)); return [...l, ...[...extra].filter(id => skus.get(id).vendor === v && !has.has(id)).map(id => ({ ...skus.get(id), ...books.level(id), q: shop.vendors[v].pack }))]; };
  const sums = v => { const L = listOf(v).map(val).filter(x => x.q); return { n: L.reduce((a, x) => a + (x.q || 0), 0), cash: L.reduce((a, x) => a + (x.q || 0) * (x.cost || 0), 0) }; };
  const label = v => { const s = sums(v); return s.n ? `向${shop.vendors[v].name}下單，${s.n} 件 ${money(s.cash)}` : '還沒選要進什麼貨'; };
  V.want = id => { extra.add(id); ctx.go('buy'); $(`[data-buy="${id}"] input`)?.focus(); };
  V.place = v => {
    const r = books.place(v, listOf(v).map(k => ({ sku: k.id, ...val(k) }))); if (r.stop) { say(esc(r.stop), { bad: true }); return; }
    for (const id of [...edit.keys(), ...extra]) if (skus.get(id).vendor === v) { edit.delete(id); extra.delete(id); } ctx.draw(); ctx.sheet.placed(r.no);
  };
  V.buy = el => {
    const road = books.s.buys.filter(open), past = books.s.buys.filter(b => !open(b)).slice(-5).reverse(), left = b => b.lines.reduce((n, l) => n + l.q - l.got, 0);
    const why = k => `${k.free < 0 ? `還欠 ${-k.free}` : `可賣 ${k.free}`}${k.coming ? `，路上 ${k.coming}` : ''}，30 天賣 ${k.sold}`;
    el.innerHTML = `<div class="head"><h1 tabindex="-1">進貨</h1></div>
      <section class="block"><h2>在路上</h2>${road.length ? `<ul class="rows">${road.map(b => `<li class="order"><div class="who"><b>${shop.vendors[b.vendor].name}</b><span>進貨單 ${b.no}，${date(b.at)}下單</span><span class="${eta(b).includes('今天') || eta(b).includes('晚') ? 'hot' : ''}">${eta(b)}</span></div><ul class="lines">${b.lines.map(l => `<li>${item(l.sku, `<b>${l.q - l.got} 件</b>`)}${l.got ? `<small>已到 ${l.got}</small>` : ''}</li>`).join('')}</ul><div class="do"><button type="button" class="btn" data-do="receive:${b.no}">到貨入庫</button></div></li>`).join('')}</ul>` : '<p class="none">沒有在等廠商送貨。</p>'}</section>
      <section class="block"><h2>建議補貨</h2><p class="say">可賣加上在路上的低於安全量，就會列在這裡。件數補到夠賣一個月，再湊成整箱；不想進的填 0。</p>
      ${Object.entries(shop.vendors).map(([v, o]) => { const l = listOf(v); return `<div class="vendor" data-vendor="${v}"><h3>${o.name}<small>${o.days} 天到貨，一箱 ${o.pack} 件</small></h3>
        ${l.length ? `<ul class="need">${l.map(k => { const x = val(k); return `<li data-buy="${k.id}">${item(k.id)}<span class="why${k.free < 0 ? ' hot' : ''}">${why(k)}</span><label>件數<input type="number" inputmode="numeric" min="0" step="1" value="${x.q}" data-k="q"></label><label>進價<input type="number" inputmode="numeric" min="0" step="1" value="${x.cost}" data-k="cost"></label></li>`; }).join('')}</ul>` : '<p class="none">這家的貨都夠。</p>'}
        <div class="foot"><label class="add">加別的品項<select data-add><option value="">選品項</option>${[...skus.values()].filter(k => k.vendor === v && !l.some(x => x.id === k.id)).map(k => `<option value="${k.id}">${k.name}（可賣 ${books.level(k.id).free}）</option>`).join('')}</select></label><button type="button" class="btn" data-do="place:${v}"${sums(v).n ? '' : ' disabled'}>${label(v)}</button></div></div>`; }).join('')}</section>
      ${past.length ? `<section class="block"><h2>最近結束的</h2><ul class="rows">${past.map(b => `<li class="order"><div class="who"><b>${shop.vendors[b.vendor].name}</b><span>進貨單 ${b.no}，${date(b.done || b.shut)}${b.done ? '到齊' : `結束，少 ${left(b)} 件`}</span></div><div class="do"><span>${pieces(b) - left(b)} 件，${money(b.lines.reduce((n, l) => n + l.got * l.cost, 0))}</span></div></li>`).join('')}</ul></section>` : ''}`;
    el.oninput = e => { const i = e.target.closest('[data-k]'); if (!i) return; const id = i.closest('[data-buy]').dataset.buy, k = listOf(skus.get(id).vendor).find(k => k.id === id); edit.set(id, { ...val(k), [i.dataset.k]: i.value === '' ? 0 : Number(i.value) }); const b = $(`[data-do="place:${k.vendor}"]`, el); b.textContent = label(k.vendor); b.disabled = !sums(k.vendor).n; };
    el.onchange = e => { const s = e.target.closest('[data-add]'); if (s?.value) { const id = s.value; extra.add(id); ctx.draw(); $(`[data-buy="${id}"] input`)?.focus(); } };
  };
  return V;
}
