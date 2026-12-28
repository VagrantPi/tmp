/* 店家端的房間、預約、客人、報表、設定 */
import { WAYS, day, due, each, nextMonth, nights, paid, plus, week } from './stay.js?v=64da60be';
import { csv, people, report } from './report.js?v=64da60be';
export function views(ctx) {
  const { $, $$, stay, Y, STATE, esc, money, where, span, what, badge, cash, care, say, sheet, off } = ctx, V = {}, wide = matchMedia('(min-width:900px)');
  wide.addEventListener('change', () => ctx.draw());

  /* 房間：一間一列、一天一格，入住和離開各佔半格，同一天有人走有人來也看得清楚 */
  let start = plus(stay.today, -1);
  V.rooms = el => {
    const n = wide.matches ? 14 : 7, end = plus(start, n), days = each(start, end), rows = Object.keys(Y.room).flatMap(k => stay.units(k).map(u => [k, u])), L = stay.list.filter(b => !off(b) && b.from < end && b.to >= start);
    const bar = b => { const a = nights(start, b.from) * 2 + 2, z = nights(start, b.to) * 2 + 2, s = Math.max(1, a), e = Math.min(n * 2 + 1, z); return e > s ? `<button type="button" class="stay ${b.state}${a < 1 ? ' cutl' : ''}${z > n * 2 + 1 ? ' cutr' : ''}" style="grid-column:${s}/${e}" data-no="${b.no}" data-open aria-label="${esc(b.pet)}，${where(b)}，${span(b)}，${STATE[b.state]}">${esc(b.pet)}</button>` : ''; };
    el.innerHTML = `<h1 tabindex="-1">房間</h1><div class="tools"><button type="button" class="btn small alt" data-move="-${n}" aria-label="往前 ${n} 天">‹</button><button type="button" class="btn small alt" data-move="0">回到今天</button><button type="button" class="btn small alt" data-move="${n}" aria-label="往後 ${n} 天">›</button><p>${day(start)} 到 ${day(plus(end, -1))}</p></div>
      <div class="plan" style="--n:${n}"><div class="tr th"><span></span><div class="line">${days.map(d => `<span class="${d === stay.today ? 'now' : ''}${stay.holiday(d) ? ' hol' : ''}"><small>${'日一二三四五六'[week(d)]}</small><b>${+d.slice(8)}</b></span>`).join('')}</div></div>
      ${rows.map(([k, u]) => `<div class="tr${u ? '' : ' first'}"><b>${wide.matches ? Y.room[k].name : Y.room[k].name.slice(0, 2)} ${u + 1}</b><div class="line">${days.map((d, i) => { const shut = stay.closed(k, d), ok = d >= stay.today && d < stay.last() && stay.empty(k, u, d); return `<button type="button" tabindex="-1" class="slot${shut ? ' shut' : ''}${d === stay.today ? ' now' : ''}" style="grid-column:${i * 2 + 1}/span 2"${ok ? ` data-new="${k}|${u}|${d}" aria-label="${Y.room[k].name} ${u + 1}，${day(d)}，新增預約"` : ' disabled'}></button>`; }).join('')}${L.filter(b => b.room === k && b.unit === u).map(bar).join('')}</div></div>`).join('')}</div>
      <ul class="legend">${[['wait', '等你確認'], ['ok', '訂好了'], ['in', '住宿中'], ['out', '回家了'], ['shut', '停收']].map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join('')}</ul><p class="tiny">點名字看內容、換房間；點空格新增預約。</p>`;
    el.onclick = e => { const m = e.target.closest('[data-move]'), s = e.target.closest('[data-new]'); if (m) { const k = +m.dataset.move; start = k ? plus(start, k) : plus(stay.today, -1); ctx.draw(); $(`[data-move="${m.dataset.move}"]`, el)?.focus({ preventScroll: true }); } else if (s) { const [room, unit, from] = s.dataset.new.split('|'); sheet.create({ room, unit: +unit, from }); } };
  };

  /* 預約與費用 */
  const KIND = { next: ['接下來', b => stay.early(b) || b.state === 'in'], wait: ['等你確認', b => b.state === 'wait'], owe: ['還沒收', b => !off(b) && due(b) > 0 && ['in', 'out'].includes(b.state)], paid: ['付清了', b => !off(b) && paid(b)], off: ['取消和婉拒', b => off(b)] };
  let kind = 'next', much = 20;
  V.books = el => {
    const back = kind === 'paid' || kind === 'off', l = stay.list.filter(KIND[kind][1]).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0) * (back ? -1 : 1));
    el.innerHTML = `<h1 tabindex="-1">預約</h1><div class="chips big" role="group" aria-label="看哪些">${Object.entries(KIND).map(([k, [t, f]]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${t} ${stay.list.filter(f).length}</button>`).join('')}</div>${kind === 'owe' && l.length ? `<p class="sumup">總共還有 <b>${money(l.reduce((s, b) => s + due(b), 0))}</b> 沒收。</p>` : ''}
      ${l.length ? `<ul class="rows list">${l.slice(0, much).map(b => `<li data-no="${b.no}"><button type="button" class="who" data-open><b>${esc(b.pet)}</b><span>${span(b)}</span><span>${where(b)}</span>${kind === 'wait' ? care(b) : ''}</button><div class="do">${badge(b)}<b class="amt">${money(b.price)}<small>${cash(b)}</small></b></div></li>`).join('')}</ul>${l.length > much ? `<button type="button" class="btn small alt" data-more>再看 20 筆，還有 ${l.length - much} 筆</button>` : ''}` : '<p class="none">這裡目前沒有預約。</p>'}`;
    el.onclick = e => { const k = e.target.closest('[data-kind]'); if (k) { kind = k.dataset.kind; much = 20; ctx.draw(); $(`[data-kind=${kind}]`, el).focus({ preventScroll: true }); } else if (e.target.closest('[data-more]')) { much += 20; ctx.draw(); $$('[data-open]', el)[much - 20]?.focus({ preventScroll: true }); } };
  };

  /* 客人與寵物 */
  let find = '', openKey = '';
  V.people = el => {
    const list = () => {
      const q = find.trim().toLowerCase(), l = people(stay).filter(p => !q || `${p.pet}${p.owner}${p.phone}${p.kind}`.toLowerCase().includes(q));
      $('.out', el).innerHTML = l.length ? l.map(p => `<details class="person" data-key="${esc(p.key)}"${p.key === openKey ? ' open' : ''}><summary><b>${esc(p.pet)}</b><span>${esc(p.kind)}</span><span>${esc(p.owner)}</span><span class="r">${p.here ? '<i class="state in">住宿中</i>' : p.times ? `來過 ${p.times} 次` : p.next ? '第一次來' : '沒來過'}</span></summary><div><dl class="facts">${p.phone ? `<div><dt>電話</dt><dd>${esc(p.phone)}</dd></div>` : ''}<div><dt>花過</dt><dd>${money(p.spent)}</dd></div>${p.last ? `<div><dt>上次來</dt><dd>${span(p.last)}</dd></div>` : ''}${p.next ? `<div><dt>下次來</dt><dd>${span(p.next)}</dd></div>` : ''}${p.note ? `<div><dt>預約備註</dt><dd>${esc(p.note)}</dd></div>` : ''}</dl><div class="fld"><label>店家自己記的（客人看不到）<input data-memo maxlength="80" autocomplete="off" value="${esc(stay.memo[p.key] || '')}" placeholder="例如：會咬拖鞋"></label></div></div></details>`).join('') : '<p class="none">找不到，換個名字試試。</p>';
    };
    if (!$('.out', el)) {
      el.innerHTML = '<h1 tabindex="-1">客人</h1><div class="fld find"><label for="q">找寵物、飼主或電話</label><input id="q" type="search" autocomplete="off"></div><div class="out"></div>';
      $('#q', el).oninput = e => { find = e.target.value; list(); }; el.addEventListener('toggle', e => { if (e.target.open) openKey = e.target.dataset.key; else if (openKey === e.target.dataset.key) openKey = ''; }, true);
      el.addEventListener('change', e => { if (!e.target.matches('[data-memo]')) return; stay.setMemo(e.target.closest('[data-key]').dataset.key, e.target.value.trim()); say('記好了'); });
    }
    list();
  };

  /* 報表 */
  let ym = stay.today.slice(0, 7);
  V.report = el => {
    const r = report(stay, ym), now = stay.today.slice(0, 7), max = r.all, big = Math.max(1, ...r.ways.map(w => w[1])), M = m => `${+m.slice(0, 4)} 年 ${+m.slice(5)} 月`;
    const bars = (l, m, f) => `<ul class="hb">${l.map(([t, v]) => `<li><span>${t}</span><i style="--w:${m ? v / m * 100 : 0}%"></i><b>${f(v)}</b></li>`).join('')}</ul>`;
    el.innerHTML = `<h1 tabindex="-1">報表</h1><div class="tools"><button type="button" class="btn small alt" data-m="-1" aria-label="上個月"${ym <= nextMonth(now, -1) ? ' disabled' : ''}>‹</button><p><b>${M(ym)}</b></p><button type="button" class="btn small alt" data-m="1" aria-label="下個月"${ym >= nextMonth(now, 2) ? ' disabled' : ''}>›</button><button type="button" class="btn small" data-csv${r.rows.length ? '' : ' disabled'}>下載收款明細</button></div>
      <p class="huge">${money(r.got)}<small>這個月實收：收了 ${money(r.took)}${r.back ? `，退回 ${money(r.back)}` : ''}</small></p>
      <dl class="nums"><div><dt>住了幾晚</dt><dd>${r.nights}</dd></div><div><dt>房間住滿幾成</dt><dd>${Math.round(r.full * 100)}%</dd></div><div><dt>接走還沒收</dt><dd>${money(r.owe)}</dd></div><div><dt>取消和婉拒</dt><dd>${r.cancel} 筆</dd></div></dl>
      <section class="part"><h2>每天住了幾間</h2><p class="tip" role="status">全部 ${max} 間。點一天看數字。</p><div class="days31" role="group" aria-label="每天住了幾間">${r.days.map(d => `<button type="button" data-d="${d}" aria-label="${day(d)}，${r.daily[d]} 間"><i style="--h:${r.daily[d] / max * 100}%"></i><small>${+d.slice(8) % 5 === 0 || d.endsWith('01') ? +d.slice(8) : ''}</small></button>`).join('')}</div></section>
      <div class="cols"><section class="part"><h2>怎麼收的</h2>${bars(r.ways.map(([k, v]) => [WAYS[k], v]), big, money)}</section><section class="part"><h2>哪種房住得多</h2>${bars(Object.entries(r.room).map(([k, v]) => [Y.room[k].name, v / (Y.room[k].n * r.days.length) * 100]), 100, v => Math.round(v) + '%')}</section><section class="part"><h2>加購</h2>${bars(r.extra.map(([k, v]) => [Y.extra[k].name, v]), Math.max(1, ...r.extra.map(x => x[1])), v => v + ' 次')}</section></div>
      <p class="tiny">住了幾晚包含訂好、還沒來的，不含等確認的。錢看收或退的那天算，客人用點數折掉的不算在內。「怎麼收的」是退回之前的金額。</p>`;
    const tip = e => { const d = e.target.closest('[data-d]')?.dataset.d; if (d) $('.tip', el).textContent = `${day(d)}住了 ${r.daily[d]} 間，全部 ${max} 間。`; };
    $('.days31', el).onpointerover = tip; $('.days31', el).onfocusin = tip; $('.days31', el).addEventListener('focusin', tip);
    el.onclick = e => { tip(e); const m = e.target.closest('[data-m]'); if (m) { ym = nextMonth(ym, +m.dataset.m); ctx.draw(); $(`[data-m="${m.dataset.m}"]:not(:disabled)`, el)?.focus({ preventScroll: true }); } else if (e.target.closest('[data-csv]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(stay, r)], { type: 'text/csv' })); a.download = `小院子收款-${ym}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } };
  };

  /* 設定：價格和停收，客人頁馬上跟著變 */
  V.set = el => {
    const f = (k, n, v, u) => `<div class="fld price1"><label for="p-${k}">${n}</label><span><input id="p-${k}" name="${k}" inputmode="numeric" maxlength="5" autocomplete="off" value="${v}">${u}</span></div>`, t = stay.today;
    el.innerHTML = `<h1 tabindex="-1">設定</h1><div class="cols"><section class="part"><h2>價格</h2><p>改好按儲存，客人那邊馬上換。已經訂好的照原價。</p><form class="pf" novalidate>${Object.entries(Y.size).map(([k, s]) => f(`size.${k}`, `${s[0]}（${s[1]}）`, s[2], '元／晚')).join('')}${Object.entries(Y.room).filter(([k]) => k !== 'cat' && k !== 'std').map(([k, r]) => f(`room.${k}`, `${r.name}加價`, r.add, '元／晚')).join('')}${Object.entries(Y.extra).map(([k, x]) => f(`extra.${k}`, x.name, x.price, x.per === 'night' ? '元／晚' : '元')).join('')}${f('holiday', '連假加價', Y.holiday.add, '元／晚')}<p class="err" role="alert"></p><button class="btn small">儲存價格</button></form></section>
      <section class="part"><h2>停收</h2><p>公休或整修時用。停收的日子，客人不能訂；已經訂好的不受影響。</p><form class="sf" novalidate><div class="fld"><label for="s-room">哪種房</label><select id="s-room" name="room"><option value="">全部</option>${Object.entries(Y.room).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('')}</select></div><div class="two"><div class="fld"><label for="s-a">從哪天</label><input id="s-a" name="a" type="date" min="${t}" max="${stay.last()}" value="${plus(t, 7)}"></div><div class="fld"><label for="s-z">到哪天</label><input id="s-z" name="z" type="date" min="${t}" max="${stay.last()}" value="${plus(t, 7)}"></div></div><p class="err" role="alert"></p><button class="btn small">這幾天停收</button></form>
        ${stay.shut.length ? `<ul class="rows">${stay.shut.map(x => `<li><p class="who"><b>${x.room ? Y.room[x.room].name : '全部'}</b><span>${day(x.from)}${x.to > x.from ? ` 到 ${day(x.to)}` : ''}</span></p><div class="do"><button type="button" class="btn small alt" data-reopen="${esc(x.id)}">恢復收客</button></div></li>`).join('')}</ul>` : '<p class="none">現在沒有停收的日子。</p>'}
        <h2 class="gap">示範資料</h2><p>回到剛開始的樣子，你加的預約、改的價格和停收都會清空。</p><button type="button" class="btn small alt" data-reset>重新開始</button></section></div>`;
    $('.pf', el).onsubmit = e => { e.preventDefault(); const p = {}, bad = $$('input', e.target).find(i => { const v = i.value.trim(); if (!/^\d{1,5}$/.test(v)) return true; p[i.name] = +v; }); $$('input', e.target).forEach(i => i.toggleAttribute('aria-invalid', false)); if (bad) { bad.setAttribute('aria-invalid', true); $('.err', e.target).textContent = '價格只能填數字'; bad.focus(); return; } stay.setPrice(p); say('價格改好了，客人頁已經換成新的'); ctx.draw(); };
    $('.sf', el).onsubmit = e => { e.preventDefault(); const { room, a, z } = e.target, bad = !a.value || !z.value ? '選好開始和結束的日子' : a.value > z.value ? '結束的日子要在開始之後' : ''; if (bad) { $('.err', e.target).textContent = bad; return; } const hit = stay.list.filter(b => !off(b) && b.state !== 'out' && (!room.value || b.room === room.value) && b.from <= z.value && b.to > a.value).length; stay.close({ room: room.value, from: a.value, to: z.value }); say(`停收設好了${hit ? `。那幾天已經有 ${hit} 筆預約，記得聯絡` : ''}`); ctx.draw(); };
    el.onclick = e => { const r = e.target.closest('[data-reopen]'), z = e.target.closest('[data-reset]'); if (r) { stay.reopen(r.dataset.reopen); say('恢復收客了'); ctx.draw(); } else if (z) { if (z.dataset.sure) { stay.reset(); say('回到剛開始的樣子了'); ctx.draw(); } else { z.dataset.sure = 1; z.textContent = '確定要清空，再按一次'; } } };
  };
  return V;
}
