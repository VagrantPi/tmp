/* 報表與關帳 */
import { summary, drawer, csv, ymd } from './report.js?v=228dcb29'; import { sample } from './sample.js?v=228dcb29'; import { net, sameDay, HOWS } from './order.js?v=228dcb29';
export function createReport(root, ctx) {
  const { shop, orders, state, money } = ctx; let day = null, float = 3000, counted = '', mark = '';
  const days = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); return d.getTime(); }), label = (t, i) => i === 0 ? '今天' : i === 1 ? '昨天' : `${new Date(t).getMonth() + 1}/${new Date(t).getDate()}`;
  const part = (n, all) => all ? Math.round(n / all * 100) : 0;
  function draw(force) {
    const D = days(), any = t => orders.list.some(o => sameDay(o.at, t) || o.paid && sameDay(o.paid.at, t)); day ??= any(D[0]) || !any(D[1]) ? 0 : 1; const t = D[day], r = summary(orders.list, t), demo = orders.list.some(o => o.demo);
    const now = `${day}|${JSON.stringify(r)}|${demo}|${JSON.stringify(state.closes)}|${ymd(D[0])}`; if (now === mark && force !== true) return; mark = now;
    const used = r.hours.map((v, h) => v ? h : -1).filter(h => h >= 0), lo = Math.min(11, ...used), hi = Math.max(20, ...used), top = Math.max(1, ...r.hours), most = Math.max(1, ...r.dishes.map(d => d.qty)), closed = state.closes.find(c => c.day === ymd(t));
    root.innerHTML = `<div class="bar"><h2 tabindex="-1">${ymd(t).replaceAll('-', '/')} 報表</h2><div class="days" role="group" aria-label="看哪一天">${D.map((x, i) => `<button type="button" data-day="${i}" aria-pressed="${i === day}">${label(x, i)}</button>`).join('')}</div></div>
      ${r.demo ? '<p class="fake">這天含示範資料，不是真的營業數字。</p>' : ''}
      <dl class="top4"><div><dt>營業額</dt><dd>${money(r.sales)}<small>元</small></dd></div><div><dt>收款的單</dt><dd>${r.count}<small>張</small></dd></div><div><dt>平均一張</dt><dd>${money(r.avg)}<small>元</small></dd></div><div${r.owe ? ' class="owe"' : ''}><dt>還沒收</dt><dd>${money(r.owe)}<small>元，${r.oweCount} 張</small></dd></div></dl>
      ${r.count || r.voids.length || r.oweCount ? `<div class="cols"><section class="wide"><h3>每個時段收了多少</h3><ol class="hours">${r.hours.slice(lo, hi + 1).map((v, i) => `<li><span class="v">${v ? money(v) : ''}</span><i style="height:${v / top * 150}px"></i><span>${lo + i} 點</span></li>`).join('')}</ol></section>
      <section><h3>賣了什麼</h3><table class="dishes"><thead><tr><th>菜</th><th>份數</th><th>金額</th></tr></thead><tbody>${r.dishes.map(d => `<tr><th scope="row">${ctx.name(d.id)}<i style="width:${d.qty / most * 100}%"></i></th><td>${d.qty}</td><td>${money(d.sum)}</td></tr>`).join('')}</tbody><tfoot><tr><th>點數折抵 ${r.offCount} 張</th><td></td><td>${r.off ? '−' + money(r.off) : 0}</td></tr><tr><th>營業額</th><td></td><td>${money(r.sales)}</td></tr></tfoot></table></section>
      <section><h3>怎麼收的</h3><table><thead><tr><th>方式</th><th>張數</th><th>金額</th></tr></thead><tbody>${HOWS.map(h => `<tr><th scope="row">${ctx.way(h)}</th><td>${r.ways[h]?.n || 0}</td><td>${money(r.ways[h]?.sum || 0)}</td></tr>`).join('')}</tbody></table>
      <h3>怎麼點的</h3><table><thead><tr><th>來源</th><th>張數</th><th>金額</th></tr></thead><tbody>${[['qr', '客人掃碼'], ['counter', '櫃檯點']].map(([k, n]) => `<tr><th scope="row">${n}（${part(r.from[k].n, r.count)}%）</th><td>${r.from[k].n}</td><td>${money(r.from[k].sum)}</td></tr>`).join('')}</tbody></table>
      <h3>作廢 ${r.voids.length} 張</h3>${r.voids.length ? `<table><tbody>${r.voids.map(o => `<tr><th scope="row">${o.no} 號，${o.void?.why || ''}</th><td>${o.void?.back ? '有退' : '沒收過'}</td><td>${money(net(o))}</td></tr>`).join('')}</tbody></table>` : '<p>沒有作廢的單。</p>'}</section>
      <section class="shut"><h3>關帳</h3><div class="form"><label>開店時抽屜放了 <input type="text" inputmode="numeric" maxlength="7" name="float" value="${float}" autocomplete="off"> 元</label><p>現金收了 ${money(r.cash)} 元</p><label>現在點到 <input type="text" inputmode="numeric" maxlength="7" name="counted" value="${counted}" autocomplete="off"> 元</label></div><p class="diff" role="status"></p><button type="button" class="main" data-do="close">記下來</button>${closed ? `<p class="done">${ctx.clock(closed.at)} 關過帳：應該有 ${money(closed.want)} 元，點到 ${money(closed.counted)} 元，${closed.diff ? (closed.diff > 0 ? '多 ' : '少 ') + money(Math.abs(closed.diff)) + ' 元' : '剛好'}。再記一次會蓋掉。</p>` : ''}</section></div>` : '<p class="blank">這天還沒有帳。</p>'}
      <div class="acts"><button type="button" data-do="csv">下載 CSV（Excel 可開）</button><button type="button" data-do="print">列印</button><button type="button" data-do="${demo ? 'unmix' : 'mix'}">${demo ? '清掉示範資料' : '放一週的示範資料'}</button></div>`; tell();
  }
  const num = v => v === '' ? NaN : +v, cash = () => summary(orders.list, days()[day]).cash;
  function tell() { const p = root.querySelector('.diff'); if (!p) return; const d = drawer(num(String(float)), cash(), num(String(counted))), ok = Number.isFinite(d.diff); p.innerHTML = Number.isFinite(d.want) ? `應該有 <b>${money(d.want)}</b> 元${ok ? d.diff ? `，<b class="owe">${d.diff > 0 ? '多' : '少'} ${money(Math.abs(d.diff))} 元</b>` : '，<b>剛好</b>' : ''}` : ''; root.querySelector('[data-do=close]').disabled = !ok; }
  root.addEventListener('input', e => { const v = e.target.value.replace(/\D/g, ''); e.target.value = v; if (e.target.name === 'float') float = v; else counted = v; tell(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const t = days()[day], d = b.dataset.do;
    if (b.dataset.day) { day = +b.dataset.day; counted = ''; draw(true); root.querySelector(`[data-day="${day}"]`).focus({ preventScroll: true }); }
    else if (d === 'csv') { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([csv(orders.list, t, ctx.name, ctx.way)], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = `丁伯-${ymd(t)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); }
    else if (d === 'print') print();
    else if (d === 'close') { const c = drawer(+float, cash(), +counted); state.close({ day: ymd(t), at: Date.now(), float: +float, cash: cash(), counted: +counted, ...c }); draw(true); root.querySelector('h2').focus({ preventScroll: true }); ctx.say('關帳記下來了'); }
    else if (d === 'mix' || d === 'unmix') { if (d === 'mix') { const now = Date.now(); orders.load(); orders.mix(sample(shop, now, x => orders.next(x))); } else orders.unmix(); day = null; ctx.changed(); root.querySelector('h2').focus({ preventScroll: true }); }
  });
  return { draw, open() { day = null; mark = ''; } };
}
