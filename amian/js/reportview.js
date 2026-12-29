/* 報表頁。數字都從 report.js 來 */
import { billsCsv, report, salesCsv, slow, spans, stockCsv, worth } from './report.js?v=37e6a8eb';
export function reports(ctx) {
  const { $, $$, books, skus, esc, money, date, item, chips, say } = ctx, V = {}; let span = 'month';
  V.span = k => { span = k; ctx.draw(); $(`[data-do="span:${k}"]`)?.focus(); };
  const when = d => date(d), pct = r => `${(r * 100).toFixed(1)}%`;
  /* 座標軸的最大值取整，才好讀 */
  const top = n => { const p = 10 ** Math.floor(Math.log10(n || 1)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= n) || 1000; };
  V.report = el => {
    const [name, from, to] = spans(books.today())[span], r = report(books, from, to), B = books.bills().filter(b => !b.back), late = B.filter(b => b.late), S = slow(books), max = top(Math.max(...r.days.map(d => d.amt))), best = r.goods.filter(g => g.amt > 0).slice(0, 8), n = r.days.length, step = n > 35 ? 10 : n > 14 ? 5 : 1;
    const bar = (label, amt, all, tail, d) => `<li><${d ? `button type="button" data-do="${d}"` : 'div'} class="rank"><span class="label">${label}</span><span class="track"><i style="width:${Math.max(0, amt / all * 100).toFixed(1)}%"></i></span><span class="val">${tail}</span></${d ? 'button' : 'div'}></li>`;
    el.innerHTML = `<div class="head"><h1 tabindex="-1">報表</h1><p>${date(from)}到 ${date(to)}</p></div>${chips(Object.entries(spans(books.today())).map(([k, [t]]) => [k, t]), span, 'span')}
      <div class="books"><table class="profit"><caption>${name}賺多少</caption><tbody>
        <tr><th scope="row">出貨金額<small>${r.count} 張訂單，${r.pieces} 件</small></th><td>${money(r.sales)}</td></tr>
        <tr><th scope="row">扣掉退貨<small>${r.backs} 件</small></th><td>${money(-r.off)}</td></tr>
        <tr><th scope="row">扣掉貨的成本<small>照出貨當時的進價</small></th><td>${money(-r.cost)}</td></tr></tbody>
        <tfoot><tr><th scope="row">毛利<small>毛利率 ${pct(r.rate)}</small></th><td>${money(r.gain)}</td></tr></tfoot></table>
        <div class="now"><p>還沒收的錢<b>${money(B.reduce((a, b) => a + b.amt, 0))}</b>${late.length ? `<span class="hot">逾期 ${money(late.reduce((a, b) => a + b.amt, 0))}</span>` : ''}</p><p>櫃上的貨值<b>${money(worth(books))}</b></p><p class="tiny">毛利還沒扣平台抽成、運費和人事。</p></div></div>
      <section class="block"><h2>每天出貨金額</h2>${r.sales ? `<div class="chart" style="--n:${n}"><span class="grid" style="bottom:100%">${max.toLocaleString()}</span><span class="grid" style="bottom:50%">${(max / 2).toLocaleString()}</span><div class="bars">${r.days.map((d, i) => `<button type="button" data-tip="${i}" aria-label="${when(d.d)}，${money(d.amt)}，${d.q} 件"><i style="height:${(d.amt / max * 100).toFixed(2)}%"></i></button>`).join('')}</div><div class="tip" hidden></div></div><div class="axis" style="--n:${n}" aria-hidden="true">${r.days.map((d, i) => `<span>${i % step === 0 && (n - i >= step * 0.6 || step === 1) ? `${+d.d.slice(5, 7)}/${+d.d.slice(8)}` : ''}</span>`).join('')}</div>
        <details><summary>看每天的數字</summary><table><thead><tr><th>日期</th><th>件數</th><th>金額</th></tr></thead><tbody>${r.days.filter(d => d.q).reverse().map(d => `<tr><td>${when(d.d)}</td><td>${d.q}</td><td>${money(d.amt)}</td></tr>`).join('')}</tbody></table></details>` : '<p class="none">這段時間還沒出過貨。</p>'}</section>
      <div class="cols wide">
        <section><h2>賣最多的</h2>${best.length ? `<ul class="ranks">${best.map(g => bar(item(g.k), g.amt, best[0].amt, `${money(g.amt)}<small>${g.q} 件，毛利 ${pct((g.amt - g.cost) / g.amt)}</small>`, `sku:${g.k}`)).join('')}</ul>` : '<p class="none">還沒有。</p>'}</section>
        <section><h2>訂單從哪來</h2><ul class="ranks">${r.from.map(f => bar(esc(f.k), f.amt, r.net || 1, `${money(f.amt)}<small>占 ${pct(f.amt / (r.net || 1))}</small>`)).join('') || '<li class="none">還沒有。</li>'}</ul>
          <h2>買最多的熟客</h2><ul class="ranks">${r.people.filter(p => p.amt > 0).slice(0, 5).map((p, _, a) => bar(esc(books.person(p.k).name), p.amt, a[0].amt, `${money(p.amt)}<small>${p.q} 件</small>`, `person:${p.k}`)).join('') || '<li class="none">這段時間沒有熟客買。</li>'}</ul></section>
        <section><h2>賣得慢的</h2>${S.length ? `<p class="say">照最近 30 天的速度，要 4 個月以上才賣得完。可以考慮打折或先別進。</p><ul class="rows">${S.slice(0, 8).map(k => `<li><button type="button" class="who" data-do="sku:${k.id}">${item(k.id)}<span>${k.months === Infinity ? '30 天沒賣出' : `還要 ${Math.round(k.months)} 個月`}，壓 ${money(k.amt)}</span></button></li>`).join('')}</ul>` : '<p class="none">沒有賣得特別慢的。</p>'}</section>
        <section><h2>下載</h2><p class="say">都是 CSV，用 Excel 直接打開就能看。</p><div class="ways"><button type="button" class="btn alt" data-do="save:sales">${name}的銷售明細</button><button type="button" class="btn alt" data-do="save:stock">現在的庫存表</button><button type="button" class="btn alt" data-do="save:bills">還沒收的款項</button></div></section>
      </div>`;
    /* 滑過、點到或用鍵盤移到哪一天，就說那天的數字 */
    const tip = $('.tip', el), show = e => { const b = e.target.closest?.('[data-tip]'); if (!tip) return; if (!b) { tip.hidden = true; return; } const d = r.days[b.dataset.tip], x = (Number(b.dataset.tip) + .5) / n; tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: money(d.amt) }), `${when(d.d)}，${d.q} 件`); tip.hidden = false; tip.style.left = `calc(60px + (100% - 60px) * ${x})`; tip.style.translate = `${-x * 100}% 0`; };
    const c = $('.chart', el); if (c) { c.onpointermove = c.onpointerdown = show; c.addEventListener('focusin', show); c.onpointerleave = () => { tip.hidden = true; }; c.addEventListener('focusout', () => { tip.hidden = true; }); c.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); $$('[data-tip]', c)[$$('[data-tip]', c).indexOf(document.activeElement) + k]?.focus(); } }; $$('[data-tip]', c).forEach((b, i) => { b.tabIndex = i === n - 1 ? 0 : -1; }); }
  };
  V.save = k => {
    const [name, from, to] = spans(books.today())[span], day = books.today(), [text, file] = { sales: () => [salesCsv(books, from, to), `銷售明細_${from}_${to}`], stock: () => [stockCsv(books), `庫存表_${day}`], bills: () => [billsCsv(books), `還沒收的款項_${day}`] }[k]();
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), a = Object.assign(document.createElement('a'), { href: url, download: `${file}.csv` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); say('開始下載，檔案用 Excel 打開就能看');
  };
  return V;
}
