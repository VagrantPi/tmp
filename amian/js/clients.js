/* 客戶頁，以及開單、報價單、收款、退貨的視窗。規則在 desk.js */
import { pieces, total } from './stock.js?v=37e6a8eb';
import { byShop, owed, paid, returned } from './desk.js?v=37e6a8eb';
export function clients(ctx) {
  const { $, $$, books, shop, skus, esc, money, date, item, say, act, sheet, chips } = ctx, V = {}, S = {}, box = $('.sheet');
  const bulk = l => l.reduce((n, x) => n + (Number(x.q) || 0), 0), num = v => v === '' ? NaN : Number(v), short = L => `${skus.get(L[0].sku).name}${L.length > 1 ? `等 ${L.length} 項` : ''}，${bulk(L)} 件`;
  const when = b => b.back ? '要退錢給客人' : b.late ? `晚了 ${b.late} 天` : `${date(b.due)}前要付`;
  const ways = `<label>怎麼付的<select data-how>${shop.ways.map(w => `<option>${w}</option>`).join('')}</select></label>`;
  const term = now => `<select data-f="days">${Object.entries(shop.terms).map(([d, t]) => `<option value="${d}"${+d === now ? ' selected' : ''}>${d === '0' ? t : `出貨後 ${t}`}</option>`).join('')}</select>`;

  /* 客戶頁：名單、該收的錢、報價單 */
  let tab = 'owe'; V.tab = k => { tab = k; ctx.draw(); $(`[data-do="tab:${k}"]`)?.focus(); };
  V.people = el => {
    const P = books.s.people.map(p => ({ p, ...books.about(p.id) })).sort((a, b) => b.last - a.last), B = books.bills(), Q = [...books.s.quotes].reverse().sort((a, b) => !!(a.won || a.lost) - !!(b.won || b.lost)), talk = Q.filter(q => !q.won && !q.lost), late = B.filter(b => b.late);
    const list = {
      owe: () => B.length ? `<p class="say">${B.some(b => !b.back) ? `還有 <b>${money(B.filter(b => !b.back).reduce((n, b) => n + b.amt, 0))}</b> 沒收` : '沒有要收的'}${late.length ? `，其中 <b class="hot">${money(late.reduce((n, b) => n + b.amt, 0))}</b> 已經逾期` : ''}。</p><ul class="rows orders">${B.map(b => `<li class="order"><button type="button" class="who" data-do="order:${b.o.no}"><b>${esc(b.o.name)}</b><span>訂單 ${b.o.no}，${b.o.done ? `${date(b.o.done)}出貨` : '已取消'}</span></button><div class="lines"><span>${short(b.o.lines)}</span><span class="${b.late || b.back ? 'hot' : 'hope'}">${when(b)}</span></div><div class="do"><span>${money(b.amt)}</span><button type="button" class="btn alt" data-do="${b.back ? 'giveback' : 'pay'}:${b.o.no}">${b.back ? '退款' : '收款'}</button></div></li>`).join('')}</ul>` : '<p class="none">錢都收齊了。電話、門市和報價的訂單，出貨後還沒收錢的會列在這裡。</p>',
      quote: () => Q.length ? `<ul class="rows orders">${Q.map(q => `<li class="order"><button type="button" class="who" data-do="quote:${q.no}"><b>${esc(books.person(q.who).name)}</b><span>報價單 ${q.no}，${date(q.at)}</span></button><div class="lines"><span>${short(q.lines)}</span><span class="${books.stale(q) ? 'hot' : 'hope'}">${mood(q)}</span></div><div class="do"><span>${money(total(q))}</span>${q.won || q.lost ? '' : `<button type="button" class="btn alt" data-do="win:${q.no}">成交</button>`}</div></li>`).join('')}</ul>` : '<p class="none">還沒有報價單。</p>',
      all: () => `<ul class="rows orders">${P.map(x => `<li class="order"><button type="button" class="who" data-do="person:${x.p.id}"><b>${esc(x.p.name)}</b><span>${esc(x.p.phone) || '沒留電話'}</span></button><div class="lines"><span>${x.count ? `買過 ${x.count} 次，共 ${money(x.bought)}` : '還沒買過'}</span><span class="hope">${x.p.days ? `出貨後 ${x.p.days} 天內付` : '當場收'}${x.count ? `，最近一次 ${date(x.last)}` : ''}</span></div><div class="do"><span${x.late ? ' class="hot"' : ''}>${x.owe > 0 ? `欠 ${money(x.owe)}` : x.owe < 0 ? `要退 ${money(-x.owe)}` : '沒有欠款'}</span></div></li>`).join('')}</ul>`,
    };
    el.innerHTML = `<div class="head"><h1 tabindex="-1">客戶</h1><div class="acts"><button type="button" class="btn alt" data-do="edit:">新增客戶</button><button type="button" class="btn" data-do="write:quote">新增報價單</button></div></div>
      ${chips([['owe', `該收的錢 ${B.length}`], ['quote', `報價單 ${talk.length}`], ['all', `客戶名單 ${P.length}`]], tab, 'tab')}${list[tab]()}`;
  };
  const mood = q => q.won ? `成交，變成訂單 ${q.won}` : q.lost ? '沒成交' : books.stale(q) ? `${date(q.until)}過期了` : `${date(q.until)}前有效`;

  /* 一位客戶 */
  S.person = id => {
    id = +id; const p = books.person(id), x = books.about(id), due = x.orders.filter(o => o.done && owed(o) > 0), Q = books.s.quotes.filter(q => q.who === id).reverse();
    sheet.show(esc(p.name), `<div class="facts cash"><dl><div><dt>買過</dt><dd>${x.count} 次</dd></div><div><dt>總共</dt><dd>${money(x.bought)}</dd></div><div><dt>還沒收</dt><dd${x.late ? ' class="hot"' : ''}>${money(Math.max(0, x.owe))}</dd></div></dl></div>
      <p>${esc(p.phone) || '沒留電話'}，${p.days ? `出貨後 ${p.days} 天內付` : '當場收'}。${x.late ? `<b class="hot">最久的一筆晚了 ${x.late} 天。</b>` : ''}</p>
      <h3>訂單</h3>${x.orders.length ? `<ul class="rows">${[...x.orders].reverse().slice(0, 12).map(o => { const b = books.bill(o); return `<li><button type="button" class="who two" data-do="order:${o.no}"><span><b>${date(o.at)}</b>${short(o.lines)}</span><span${b?.late || b?.back ? ' class="hot"' : ''}>${o.void ? '取消了' : !o.done ? '還沒出貨' : b ? b.back ? `要退 ${money(b.amt)}` : `欠 ${money(b.amt)}` : '收清了'}</span></button></li>`; }).join('')}</ul>` : '<p class="none">還沒有訂單。</p>'}
      ${Q.length ? `<h3>報價單</h3><ul class="rows">${Q.slice(0, 6).map(q => `<li><button type="button" class="who two" data-do="quote:${q.no}"><span><b>${date(q.at)}</b>${short(q.lines)}</span><span>${mood(q)}</span></button></li>`).join('')}</ul>` : ''}`,
      `<button type="button" class="btn alt" data-do="edit:${id}">改資料</button><button type="button" class="btn alt" data-do="write:quote,${id}">報價</button>${due.length ? `<button type="button" class="btn" data-do="pay:${due.map(o => o.no).join(',')}">收款</button>` : `<button type="button" class="btn" data-do="write:order,${id}">開訂單</button>`}`);
  };
  S.edit = id => { const p = books.person(+id) || { name: '', phone: '', days: 0 }; sheet.show(id ? '改客戶資料' : '新增客戶', `<div class="fields"><label>名稱<input type="text" maxlength="40" data-f="name" value="${esc(p.name)}"></label><label>電話<input type="text" inputmode="tel" maxlength="30" data-f="phone" value="${esc(p.phone)}"></label><label>付款${term(p.days)}</label></div>`, `<button type="button" class="btn" data-do="keep:${id}">存起來</button>`); $('[data-f=name]', box).focus(); };
  const form = () => Object.fromEntries($$('[data-f]', box).map(i => [i.dataset.f, i.dataset.f === 'days' ? +i.value : i.value]));
  S.keep = id => { const r = books.keep({ ...form(), id: +id || undefined }); if (r.stop) { say(esc(r.stop), { bad: true }); return; } ctx.draw(); S.person(r.id); say('存好了', { back: true }); };

  /* 開訂單和報價單共用一個視窗。d 是還沒存的內容 */
  let d = null;
  S.write = arg => { const [kind, who] = arg.split(','); d = { kind, who: +who || '', from: '電話', name: '', note: '', days: 14, lines: [], fresh: { name: '', phone: '', days: 0 } }; paper(); };
  S.rewrite = arg => { const [kind, no] = arg.split(','), o = kind === 'quote' ? books.quote(+no) : books.order(+no); d = { kind, no: +no, who: o.who || 0, name: o.name, from: o.from, note: o.note, days: 14, lines: o.lines.map(({ sku, q, price }) => ({ sku, q, price })), fresh: {} }; paper(); };
  const sums = () => { const L = d.lines.map(l => ({ ...l, q: Number(l.q) || 0, price: Number(l.price) || 0 })), g = books.gain(L); return `<b>${bulk(L)} 件，${money(g.get)}</b><span class="${g.gain < 0 ? 'hot' : ''}">${L.length ? `照現在的成本，毛利 ${money(g.gain)}（${Math.round(g.rate * 100)}%）` : ''}</span>`; };
  const hint = l => { const mine = d.no && d.kind === 'order' ? books.order(d.no).lines.filter(x => x.sku === l.sku).reduce((n, x) => n + x.q, 0) : 0, f = books.level(l.sku).free + mine, k = skus.get(l.sku); return `<span class="why${f < l.q ? ' hot' : ''}">可賣 ${Math.max(0, f)}${f < l.q ? '，不夠的要等貨' : ''}${Number(l.price) < books.level(l.sku).avg ? '，<b class="hot">低於成本</b>' : l.price !== k.price ? `，定價 ${money(k.price)}` : ''}</span>`; };
  const deal = () => { const n = bulk(d.lines), r = books.rate(n), done = d.lines.every(l => l.price === Math.round(skus.get(l.sku).price * r)), t = `${Math.round(r * 100) % 10 ? Math.round(r * 100) : r * 10} 折`; return r < 1 && !done ? `<span>滿 ${shop.bulk.find(([q]) => n >= q)[0]} 件可以打 ${t}</span><button type="button" class="btn alt" data-do="off">套用 ${t}</button>` : ''; };
  function paper(focus) {
    const quote = d.kind === 'quote', fixed = !!d.no, y = $('.body', box)?.scrollTop || 0, opts = `${quote ? '<option value="">選客戶</option>' : '<option value="0">散客，不記名單</option>'}${books.s.people.map(p => `<option value="${p.id}"${p.id === d.who ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="new"${d.who === 'new' ? ' selected' : ''}>新客戶</option>`;
    sheet.show(`${fixed ? '改' : '新增'}${quote ? '報價單' : '訂單'}${fixed ? ` ${d.no}` : ''}`, `<div data-noenter class="fields">${fixed ? `<p>${esc(d.name || books.person(d.who)?.name)}</p>` : `<label>客戶<select data-who>${opts}</select></label>${d.who === 'new' ? `<label>名稱<input type="text" maxlength="40" data-new="name" value="${esc(d.fresh.name)}"></label><label>電話<input type="text" inputmode="tel" maxlength="30" data-new="phone" value="${esc(d.fresh.phone)}"></label><label>付款${term(d.fresh.days).replace('data-f="days"', 'data-new="days"')}</label>` : !quote && !d.who ? `<label>姓名<input type="text" maxlength="40" placeholder="可以不寫" data-d="name" value="${esc(d.name)}"></label>` : ''}${quote ? '' : `<label>從哪來<select data-d="from">${['電話', '門市'].map(f => `<option${f === d.from ? ' selected' : ''}>${f}</option>`).join('')}</select></label>`}`}</div>
      ${d.lines.length ? `<ul class="need edit">${d.lines.map((l, i) => `<li data-i="${i}">${item(l.sku)}<span class="hint">${hint(l)}</span><label>件數<input type="number" inputmode="numeric" min="1" step="1" value="${l.q}" data-l="q"></label><label>單價<input type="number" inputmode="numeric" min="0" step="1" value="${l.price}" data-l="price"></label><button type="button" class="x" data-do="drop:${i}" aria-label="拿掉${skus.get(l.sku).name}">×</button></li>`).join('')}</ul>` : ''}
      <label class="add">${d.lines.length ? '再加一項' : '要買什麼'}<select data-more><option value="">選品項</option>${Object.entries(shop.goods).map(([g, G]) => `<optgroup label="${G.name}">${[...skus.values()].filter(k => k.good === g && !d.lines.some(l => l.sku === k.id)).map(k => `<option value="${k.id}">${k.name}，${money(k.price)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="deal">${deal()}</div><div class="fields">${quote ? `<label>幾天內有效<select data-d="days">${[7, 14, 30].map(n => `<option${n === d.days ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}<label class="long">備註<input type="text" maxlength="80" placeholder="可以不寫" data-d="note" value="${esc(d.note)}"></label></div>`,
      `<div class="sum">${sums()}</div><button type="button" class="btn" data-do="done">${fixed ? '存起來' : quote ? '產生報價單' : '建立訂單'}</button>`, true);
    $('.body', box).scrollTop = y; if (focus) $(focus, box)?.focus({ preventScroll: true });
    box.oninput = e => {
      const t = e.target, i = t.closest('[data-i]')?.dataset.i; if (t.dataset.new) d.fresh[t.dataset.new] = t.dataset.new === 'days' ? +t.value : t.value; if (t.dataset.d) d[t.dataset.d] = t.dataset.d === 'days' ? +t.value : t.value;
      if (t.dataset.l) { d.lines[i][t.dataset.l] = num(t.value); $('.hint', t.closest('li')).innerHTML = hint(d.lines[i]); $('.sum', box).innerHTML = sums(); $('.deal', box).innerHTML = deal(); }
    };
    box.onchange = e => { const t = e.target; if (t.matches('[data-who]')) { d.who = t.value === 'new' ? 'new' : t.value === '' ? '' : +t.value; paper(d.who === 'new' ? '[data-new=name]' : '[data-who]'); } if (t.matches('[data-more]') && t.value) { d.lines.push({ sku: t.value, q: 1, price: skus.get(t.value).price }); paper(`[data-i="${d.lines.length - 1}"] input`); $(`[data-i="${d.lines.length - 1}"]`, box).scrollIntoView({ block: 'nearest' }); $(`[data-i="${d.lines.length - 1}"] input`, box).select(); } };
  }
  S.drop = i => { d.lines.splice(+i, 1); paper('[data-more]'); };
  S.off = () => { const r = books.rate(bulk(d.lines)); for (const l of d.lines) l.price = Math.round(skus.get(l.sku).price * r); paper('[data-more]'); };
  S.done = () => {
    const x = { ...d, who: d.who === 'new' ? 0 : d.who || 0, ...(d.who === 'new' ? { fresh: d.fresh } : { fresh: null }) }, r = d.kind === 'quote' ? books.offer(x, d.no) : d.no ? books.amend(d.no, x) : books.sell(x); if (r.stop) { say(esc(r.stop), { bad: true }); return; }
    if (d.kind === 'quote') { tab = 'quote'; ctx.go('people'); S.quote(r.no); return; } const o = books.order(r.no), y = books.share().get(o); ctx.go('orders'); ctx.kind(y.ready ? 'yes' : 'wait'); say(`${esc(o.name)}的訂單${d.no ? '改好了' : '建好了'}，${y.ready ? '貨都有，可以出貨' : `還缺 ${y.lack} 件`}`, { back: true });
  };

  /* 報價單：上半是給客人看的，可以列印；毛利只有店家看得到 */
  S.quote = no => {
    const q = books.quote(+no), p = books.person(q.who), g = books.gain(q.lines), on = !q.won && !q.lost, full = at => { const t = new Date(typeof at === 'string' ? `${at}T00:00` : at); return `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()}`; };
    const text = [`${p.name} 您好，這是${shop.name}的報價（${full(q.at)}）：`, ...q.lines.map(l => `${skus.get(l.sku).name} ${l.q} 件，單價 ${money(l.price)}，小計 ${money(l.q * l.price)}`), `合計 ${pieces(q)} 件，${money(total(q))}`, ...(q.note ? [`備註：${q.note}`] : []), `有效到 ${full(q.until)}，有問題請打 ${shop.tel}。`].join('\n');
    sheet.show(`報價單 ${q.no}`, `<div class="paper"><h3>報價單</h3><p>${esc(p.name)} 您好</p><p class="right">${shop.name}，${shop.tel}<br>報價日期 ${full(q.at)}<br>有效到 ${full(q.until)}</p>
      <table><thead><tr><th>品項</th><th>件數</th><th>單價</th><th>小計</th></tr></thead><tbody>${q.lines.map(l => `<tr><td>${item(l.sku)}</td><td>${l.q}</td><td>${money(l.price)}</td><td>${money(l.q * l.price)}</td></tr>`).join('')}</tbody><tfoot><tr><td>合計</td><td>${pieces(q)}</td><td></td><td>${money(total(q))}</td></tr></tfoot></table>${q.note ? `<p>備註：${esc(q.note)}</p>` : ''}</div>
      <p class="inside">${mood(q)}。照現在的成本，毛利 ${money(g.gain)}（${Math.round(g.rate * 100)}%），這行不會印出來。</p><textarea class="sr" readonly tabindex="-1" aria-hidden="true">${esc(text)}</textarea>`,
      `<button type="button" class="btn alt" data-do="copy">複製文字</button><button type="button" class="btn alt" data-do="print">列印或存 PDF</button>${on ? `<button type="button" class="btn alt" data-do="rewrite:quote,${no}">改內容</button><button type="button" class="btn alt" data-do="lose:${no}">沒成交</button><button type="button" class="btn" data-do="win:${no}">成交，變成訂單</button>` : q.won ? `<button type="button" class="btn" data-do="order:${q.won}">看訂單 ${q.won}</button>` : ''}`, true);
  };
  S.print = () => print();
  S.win = no => act(books.win(+no), r => { const o = books.order(r.no), x = books.share().get(o); return `成交了，變成訂單 ${r.no}，${x.ready ? '貨都有，可以出貨' : `還缺 ${x.lack} 件`}`; }, r => ({ go: ['看訂單', `order:${r.no}`] })); S.lose = no => act(books.lose(+no), '記下來了，這張沒成交');

  /* 收款：可以一次收好幾張，從最早的開始沖 */
  S.pay = nos => {
    const L = String(nos).split(',').map(n => books.order(+n)).filter(o => owed(o) > 0), all = L.reduce((n, o) => n + owed(o), 0); if (!L.length) return;
    sheet.show(`收${esc(L[0].name)}的錢`, `<table><thead><tr><th>訂單</th><th>總額</th><th>收過</th><th>還沒收</th></tr></thead><tbody>${L.map(o => `<tr><td>${o.no}，${o.done ? `${date(o.done)}出貨` : '還沒出貨'}</td><td>${money(total(o) - returned(o))}</td><td>${money(paid(o))}</td><td>${money(owed(o))}</td></tr>`).join('')}</tbody></table><div class="fields"><label>這次收<input type="number" inputmode="numeric" min="1" max="${all}" step="1" value="${all}" data-amt></label>${ways}</div>${L.length > 1 ? '<p class="tiny">不夠付全部時，從最早出貨的開始沖。</p>' : ''}`, `<button type="button" class="btn" data-do="paid:${nos}">收下</button>`); $('[data-amt]', box).select();
  };
  S.paid = nos => act(books.collect(nos.split(',').map(Number), num($('[data-amt]', box).value), $('[data-how]', box).value), r => `收了 ${money(r.amt)}，${r.left ? `還差 ${money(r.left)}` : '收清了'}`);
  S.giveback = no => { const o = books.order(+no); sheet.show(`退款給${esc(o.name)}`, `<p>訂單 ${o.no} ${o.void ? '取消了' : '有退貨'}，多收的 <b>${money(-owed(o))}</b> 要退回去。</p><div class="fields">${ways.replace('怎麼付的', '怎麼退的')}</div>`, `<button type="button" class="btn" data-do="gave:${no}">退好了</button>`); };
  S.gave = no => act(books.refund(+no, $('[data-how]', box).value), r => `退了 ${money(r.amt)}`);

  /* 退貨：每一行填退幾件、還能不能賣 */
  S.back = no => {
    const o = books.order(+no), L = o.lines.map((l, i) => ({ ...l, i, left: l.out - (l.back || 0) })).filter(l => l.left);
    const list = () => $$('[data-r]', box).map(li => ({ i: +li.dataset.r, q: num($('input', li).value || '0'), ok: $('select', li).value === '1', why: $('[data-why]', box).value.trim() }));
    const btn = () => { const x = list(), n = bulk(x), e = $('[data-do^="takeback"]', box); e.disabled = !n; e.textContent = n ? `退 ${n} 件，${money(x.reduce((a, y) => a + (y.q || 0) * o.lines[y.i].price, 0))}` : '還沒填要退幾件'; };
    sheet.show(`${esc(o.name)}退貨`, `<p>${byShop(o) ? '退貨的金額會從帳上扣掉。錢已經收了的話，存好後會提醒你退款。' : '平台訂單的錢由平台退，這裡只處理貨和報表。'}</p><ul class="need">${L.map(l => `<li data-r="${l.i}">${item(l.sku)}<label>退<input type="number" inputmode="numeric" min="0" max="${l.left}" step="1" value="0"></label><span class="why">最多 ${l.left} 件</span><select aria-label="${skus.get(l.sku).name}還能不能賣"><option value="1">可以再賣，放回櫃上</option><option value="0">有瑕疵，不放回去</option></select></li>`).join('')}</ul><div class="fields"><label class="long">原因<input type="text" maxlength="40" placeholder="可以不寫" data-why></label></div>`, `<button type="button" class="btn" data-do="takeback:${no}"></button>`, true); btn(); box.oninput = btn; S.list = list;
  };
  S.takeback = no => act(books.takeBack(+no, S.list()), r => `退了 ${r.n} 件${r.freed.length ? `。${r.freed.map(n => esc(books.order(n).name)).join('、')}的訂單可以出貨了` : ''}${r.owed < 0 ? `，還要退 ${money(-r.owed)} 給客人` : ''}`, r => r.owed < 0 ? { go: ['退款', `giveback:${no}`] } : {});
  return { V, S, when };
}
