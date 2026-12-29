/* 跳出來的視窗：匯入訂單、拿貨出貨、看訂單、看一個品項、到貨入庫、下好的進貨單 */
import { open, pieces, total } from './stock.js?v=37e6a8eb';
import { byShop, owed, paid } from './desk.js?v=37e6a8eb';
import { decode, read, sample, settle } from './intake.js?v=37e6a8eb';
export function sheets(box, ctx) {
  const { $, $$, books, shop, skus, esc, money, date, item, picks, say, act, hush } = ctx, S = {};
  const show = S.show = (title, body, foot = '', wide = false) => { box.className = `sheet${wide ? ' wide' : ''}`; box.innerHTML = `<form method="dialog"><header><h2 id="sheet-title" tabindex="-1">${title}</h2><button type="button" class="x" data-do="close" aria-label="關閉">×</button></header><div class="body">${body}</div><div class="msg" role="status"></div>${foot ? `<footer>${foot}</footer>` : ''}</form>`; box.oninput = box.onchange = null; hush(); if (!box.open) box.showModal(); $('#sheet-title').focus({ preventScroll: true }); };
  box.addEventListener('submit', e => { e.preventDefault(); if (!$('[data-noenter]', box)) $('footer .btn:not(.alt)', box)?.click(); }); box.addEventListener('click', e => { if (e.target === box) S.close(); });
  S.close = () => { if (box.open) box.close(); }; box.addEventListener('close', () => { if (!box.open) box.replaceChildren(); });

  S.sure = () => show('重設示範資料', '<p>你匯入和改過的都會清掉，回到一開始的樣子。這一步不能復原。</p>', '<button type="button" class="btn alt" data-do="close">不要</button><button type="button" class="btn" data-do="wipe">重設</button>');

  /* 匯入訂單：貼上或選檔 → 看過再收 */
  let got = null; const okay = o => !o.dup && !o.bad.length && o.lines.length && o.lines.every(l => l.sku);
  S.intake = () => {
    got = null; show('匯入訂單', `<p>從平台後台匯出訂單，在 Excel 裡全選、複製，貼到這裡。只在你的瀏覽器裡讀，不會上傳。</p><textarea aria-label="貼上訂單" rows="7" placeholder="訂單編號　收件人　商品名稱　規格　貨號　數量　單價"></textarea><p class="err" role="alert"></p>
      <div class="ways"><button type="button" class="btn" data-do="demo">貼上示範訂單</button><label class="btn alt file">選 CSV 檔<input type="file" accept=".csv,.tsv,.txt,.xlsx,.xls"></label></div>`, '', true);
    box.oninput = e => { if (e.target.matches('textarea')) parse(e.target.value); };
    box.onchange = async e => { const f = e.target.files?.[0]; if (!f) return; const t = decode(await f.arrayBuffer()); if (t == null) fail('這是 Excel 檔。請在 Excel 另存成 CSV，或直接複製內容貼上來。'); else parse(t); e.target.value = ''; };
  };
  const fail = t => { const p = $('.err', box); if (p) p.textContent = t; };
  function parse(text) {
    if (!text.trim()) { fail(''); return; } const r = read(text, books);
    if (r.lost.length) fail(`第一列要是欄位名稱，現在找不到：${r.lost.join('、')}。`); else if (!r.orders.length) fail('只有欄位名稱，沒有訂單。'); else { got = r.orders; preview(); }
  }
  S.demo = () => parse(sample(books));
  function preview() {
    const yes = got.filter(okay), ask = got.filter(o => !o.dup && !o.bad.length && !okay(o)), bad = got.filter(o => !o.dup && o.bad.length), dup = got.filter(o => o.dup), plan = books.share(yes.map(o => settle(o, books))), lack = new Map([...plan].filter(([o]) => !o.no).map(([o, x]) => [o.ref, x.lack]));
    const all = [...skus.values()], opts = now => `<option value="">選品項</option>${Object.entries(shop.goods).map(([g, G]) => `<optgroup label="${G.name}">${all.filter(k => k.good === g).map(k => `<option value="${k.id}"${k.id === now ? ' selected' : ''}>${k.name}</option>`).join('')}</optgroup>`).join('')}`;
    const line = (l, i, j) => l.asked ? `<li class="ask"><span>平台上寫「${esc(l.raw)}」，${l.q} 件</span><select data-pick="${i}|${j}" aria-label="${esc(l.raw)}是哪個品項">${opts(l.sku)}</select></li>` : `<li>${item(l.sku, `<b>${l.q} 件</b>`)}</li>`;
    const state = o => o.dup ? '以前匯過，會略過' : o.bad.length ? '<em>有看不懂的，不會匯入</em>' : !okay(o) ? '<em>先選品項</em>' : lack.get(o.ref) ? `<em>缺 ${lack.get(o.ref)} 件，會先等貨</em>` : '有貨';
    const row = o => { const i = got.indexOf(o); return `<li class="order${o.dup ? ' off' : ''}"><div class="who"><b>${esc(o.name)}</b><span>${esc(o.ref) || '沒有編號'}</span></div><ul class="lines">${o.bad.map(t => `<li class="hope">${esc(t)}</li>`).join('')}${o.lines.map((l, j) => o.dup && !l.sku ? `<li>${esc(l.raw)}</li>` : line(l, i, j)).join('')}</ul><div class="do"><span>${state(o)}</span></div></li>`; };
    const asked = got.filter(o => !o.dup && !o.bad.length && o.lines.some(l => l.asked)), rest = yes.filter(o => !asked.includes(o)), skip = ask.length + bad.length;
    show('匯入訂單', `<p>讀到 ${got.length} 張：${[yes.length && `${yes.length} 張可以匯入`, ask.length && `${ask.length} 張要先選品項`, bad.length && `${bad.length} 張看不懂`, dup.length && `${dup.length} 張以前匯過`].filter(Boolean).join('，')}。${asked.length ? '選過一次，下次同樣的名稱會自動認得。' : ''}</p><ul class="rows orders">${[...bad, ...asked, ...rest, ...dup].map(row).join('')}</ul>`,
      `<button type="button" class="btn alt" data-do="intake">換一份</button><button type="button" class="btn" data-do="take"${yes.length ? '' : ' disabled'}>匯入 ${yes.length} 張</button>${skip && yes.length ? `<small>另外 ${skip} 張先跳過</small>` : ''}`, true);
    box.onchange = e => { const s = e.target.closest('[data-pick]'); if (!s) return; const [i, j] = s.dataset.pick.split('|').map(Number), l = got[i].lines[j], y = $('.body', box).scrollTop; for (const o of got) for (const x of o.lines) if (x.asked && x.raw === l.raw) x.sku = s.value || null; preview(); $('.body', box).scrollTop = y; $(`[data-pick="${i}|${j}"]`, box)?.focus({ preventScroll: true }); };
  }
  S.take = () => {
    const yes = got.filter(okay), learn = {}; for (const o of yes) for (const l of o.lines) if (l.asked) learn[l.raw] = l.sku;
    const r = books.take(yes.map(o => settle(o, books)), learn); if (r.stop) { say(esc(r.stop), { bad: true }); return; } S.close(); ctx.go('orders'); const plan = books.share(), wait = r.nos.filter(no => !plan.get(books.order(no)).ready).length;
    say(`匯入 ${r.nos.length} 張訂單${wait ? `，其中 ${wait} 張要等貨` : '，都有貨'}`, { back: true });
  };

  /* 出貨：先列要從櫃子拿什麼，拿好再按出貨 */
  S.pick = () => {
    const l = books.ready(), p = picks(l), n = p.reduce((a, [, q]) => a + q, 0);
    show(`出貨 ${l.length} 張`, `<p>從櫃子拿這 ${n} 件，拿到就打勾。</p><ul class="check">${p.map(([id, q]) => `<li><label><input type="checkbox">${item(id)}<b>${q} 件</b></label></li>`).join('')}</ul><p class="tiny">出給 ${l.map(o => esc(o.name)).join('、')}</p>`, `<button type="button" class="btn alt" data-do="close">先不要</button><button type="button" class="btn" data-do="shipall:${l.map(o => o.no).join(',')}">都拿好了，出貨</button>`);
  };
  S.shipall = nos => { nos = nos.split(',').map(Number); act(books.ship(nos), r => `${nos.length} 張出貨了，庫存少 ${r.n} 件`, () => books.suggest().length ? { go: ['看要補什麼', 'view:buy'] } : {}); };

  /* 訂單的錢：從哪張報價來、收過什麼、退過什麼 */
  const money3 = o => { const b = books.bill(o), L = [...(o.pays || []).map(p => [p.at, p.amt < 0 ? `退款，${p.how}` : `收款，${p.how}`, money(p.amt)]), ...(o.backs || []).map(r => [r.at, `退貨 ${skus.get(o.lines[r.i].sku).name} ${r.q} 件${r.ok ? '' : '，有瑕疵沒放回櫃上'}${r.why ? `，${esc(r.why)}` : ''}`, money(-r.amt)])].sort((x, y) => x[0] - y[0]);
    return `${o.quote ? `<p>從報價單 ${o.quote} 成交。<button type="button" class="link" data-do="quote:${o.quote}">看報價單</button></p>` : ''}${L.length ? `<h3>收款和退貨</h3><table class="trail"><tbody>${L.map(r => `<tr><td>${date(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>` : ''}<p>${!byShop(o) ? '平台訂單由平台收錢。' : b ? b.back ? `<b class="hot">多收了 ${money(b.amt)}，要退給客人。</b>` : `${paid(o) ? `收過 ${money(paid(o))}，` : ''}還沒收 <b${b.late ? ' class="hot"' : ''}>${money(b.amt)}</b>${b.wait ? '，出貨後才算欠款' : b.late ? `，晚了 ${b.late} 天` : `，${date(b.due)}前要付`}。` : o.void ? '' : '錢收清了。'}</p>`; };
  S.order = no => {
    no = +no;
    const o = books.order(no), x = books.share().get(o), out = o.lines.some(l => l.out);
    show(`${esc(o.name)}的訂單`, `<p>${date(o.at)}，${esc(o.from)}${o.ref ? `，編號 ${esc(o.ref)}` : ''}${o.done ? `，${date(o.done)}出貨` : o.void ? '，取消了' : ''}</p>${o.note ? `<p>備註：${esc(o.note)}</p>` : ''}
      <table><thead><tr><th>品項</th><th>件數</th><th>單價</th><th>小計</th></tr></thead><tbody>${o.lines.map((l, i) => { const p = x?.lines[i]; return `<tr><td>${item(l.sku)}${p && p.need > p.have ? `<em>缺 ${p.need - p.have} 件</em>` : ''}${l.out && !o.done ? `<small>已出 ${l.out} 件</small>` : ''}${l.back ? `<small>退了 ${l.back} 件</small>` : ''}</td><td>${l.q}</td><td>${money(l.price)}</td><td>${money(l.q * l.price)}</td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="3">合計</td><td>${money(total(o))}</td></tr></tfoot></table>${money3(o)}`,
      !open(o) ? `${o.lines.some(l => l.out > (l.back || 0)) ? `<button type="button" class="btn alt" data-do="back:${no}">退貨</button>` : ''}${owed(o) > 0 ? `<button type="button" class="btn" data-do="pay:${no}">收款</button>` : owed(o) < 0 ? `<button type="button" class="btn" data-do="giveback:${no}">退款</button>` : ''}` : `${books.can(o) ? `<button type="button" class="btn alt" data-do="rewrite:order,${no}">改內容</button>` : ''}${owed(o) > 0 ? `<button type="button" class="btn alt" data-do="pay:${no}">先收錢</button>` : ''}${out ? '' : `<button type="button" class="btn alt" data-do="cancel:${no}">取消訂單</button>`}${x.ready ? `<button type="button" class="btn" data-do="ship:${no}">出貨</button>` : x.lines.some(l => l.have) ? `<button type="button" class="btn" data-do="part:${no}">先出有的 ${x.lines.reduce((n, l) => n + l.have, 0)} 件</button>` : '<button type="button" class="btn" data-do="view:buy">去補貨</button>'}`);
  };

  /* 一個品項：現在幾件、每次進出、盤點 */
  const WHY = { open: '期初', in: '進貨', out: '出貨', back: '退貨', count: '盤點' };
  S.sku = id => {
    const k = skus.get(id), x = books.level(id), t = books.trail(id), about = m => m.why === 'out' || m.why === 'back' ? esc(books.order(m.ref)?.name) : m.why === 'in' ? shop.vendors[k.vendor].name : esc(m.ref);
    show(k.name, `<div class="facts f-${k.cloth}"><i class="cut" aria-hidden="true"></i><dl><div><dt>櫃上</dt><dd>${x.on}</dd></div><div><dt>已接單</dt><dd>${x.held}</dd></div><div><dt>可賣</dt><dd${x.free < k.low ? ' class="hot"' : ''}>${x.free < 0 ? `欠 ${-x.free}` : x.free}</dd></div><div><dt>在路上</dt><dd>${x.coming}</dd></div></dl></div>
      <p>貨號 ${id}，售價 ${money(k.price)}，平均成本 ${money(x.avg)}。低於 ${k.low} 件會提醒補貨。</p>
      <div class="count"><label>實際數到<input type="number" inputmode="numeric" min="0" step="1" value="${x.on}" data-real></label><label>原因<input type="text" maxlength="30" placeholder="可以不寫" data-note></label><button type="button" class="btn alt" data-do="recount:${id}">盤點更正</button></div>
      <h3>每次進出</h3><table class="trail"><thead><tr><th>日期</th><th>原因</th><th>進出</th><th>剩下</th></tr></thead><tbody>${t.slice(0, 40).map(m => `<tr><td>${date(m.at)}</td><td>${WHY[m.why]}${about(m) ? `，${about(m)}` : ''}</td><td class="${m.q > 0 ? 'plus' : ''}">${m.q > 0 ? '+' : '−'}${Math.abs(m.q)}</td><td>${m.on}</td></tr>`).join('')}</tbody></table>${t.length > 40 ? `<p class="tiny">更早還有 ${t.length - 40} 筆</p>` : ''}`,
      `<button type="button" class="btn" data-do="want:${id}">補這個</button>`);
  };
  S.recount = id => { const v = $('[data-real]', box).value, r = books.count(id, v === '' ? NaN : Number(v), $('[data-note]', box).value.trim()); if (r.stop) { say(esc(r.stop), { bad: true }); return; } ctx.draw(); S.sku(id); say(`比系統${r.d > 0 ? '多' : '少'} ${Math.abs(r.d)} 件，記下來了`, { back: true }); };

  /* 到貨：預設全到，少的改數字 */
  S.receive = no => {
    const b = books.buy(no); if (!b || !open(b)) { ctx.go('buy'); return; } const l = b.lines.filter(x => x.q > x.got), some = b.lines.some(x => x.got);
    const sum = () => $$('[data-got]', box).reduce((n, i) => n + (Number(i.value) || 0), 0), btn = () => { const n = sum(), e = $('[data-do^="arrive"]', box); e.textContent = n ? `入庫 ${n} 件` : '還沒填件數'; e.disabled = !n; };
    show(`${shop.vendors[b.vendor].name}到貨`, `<p>進貨單 ${no}。照實際收到的件數填，少的之後再補。</p><ul class="need">${l.map(x => `<li>${item(x.sku)}<span class="why">還差 ${x.q - x.got} 件，進價 ${money(x.cost)}${Math.round(books.level(x.sku).avg) !== x.cost && books.level(x.sku).on ? `，現在平均 ${money(books.level(x.sku).avg)}` : ''}</span><label>收到<input type="number" inputmode="numeric" min="0" max="${x.q - x.got}" step="1" value="${x.q - x.got}" data-got="${x.sku}"></label></li>`).join('')}</ul>`,
      `<button type="button" class="btn alt" data-do="shut:${no}">${some ? '剩下的不等了' : '取消這張進貨單'}</button><button type="button" class="btn" data-do="arrive:${no}"></button>`); btn(); box.oninput = btn;
  };
  S.arrive = no => {
    const got = Object.fromEntries($$('[data-got]', box).map(i => [i.dataset.got, Number(i.value)])), id = Object.keys(got).find(k => got[k]), r = books.receive(+no, got); if (r.stop) { say(esc(r.stop), { bad: true }); return; } S.close();
    ctx.shelf(id); say(`入庫 ${r.n} 件${r.left ? `，還差 ${r.left} 件` : ''}${r.freed.length ? `。${r.freed.map(n => esc(books.order(n).name)).join('、')}的訂單可以出貨了` : ''}`, { back: true, go: r.freed.length ? ['去出貨', 'view:orders'] : null });
  };
  S.shut = no => act(books.shut(+no), '這張進貨單結束了');

  /* 下好單，給一段可以直接貼給廠商的文字 */
  S.placed = no => {
    const b = books.buy(no), V = shop.vendors[b.vendor], text = `${V.name}您好，${shop.name}要訂貨：\n${b.lines.map(l => `${skus.get(l.sku).name} ${l.q} 件`).join('\n')}\n共 ${pieces(b)} 件，麻煩 ${date(b.eta)}前送到，謝謝。`;
    show('進貨單下好了', `<p>這段可以直接貼給廠商。貨到了再來按「到貨入庫」，庫存才會增加。</p><textarea readonly rows="${b.lines.length + 3}" aria-label="給廠商的訊息">${text}</textarea>`, `<button type="button" class="btn alt" data-do="copy">複製文字</button><button type="button" class="btn" data-do="close">好</button>`);
  };
  S.copy = async (_, b) => { const t = $('textarea', box); t.select(); try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand?.('copy'); } b.textContent = '複製好了'; };
  return S;
}
