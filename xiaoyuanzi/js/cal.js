/* 選入住和離開日的月曆：預約和改日期共用。 */
import { day, month, nextMonth, nights, plus } from './stay.js?v=1862c71a';
export function calendar(el, stay, { size, from = '', to = '', skip, months = 1, change }) {
  let ym = (from || stay.today).slice(0, 7); const first = stay.today.slice(0, 7), last = () => nextMonth(stay.last().slice(0, 7), 1 - months);
  let end = '';
  const cell = d => {
    if (!d) return '<span></span>';
    const picking = from && !to, out = picking && d > from && d <= end, ok = out || stay.canIn(size, d, skip), past = d < stay.today, hot = stay.holiday(d);
    const full = !past && d < stay.last() && !stay.any(size, d, skip), on = d === from || d === to, mid = from && to && d > from && d < to;
    return `<button type="button" data-d="${d}" class="${on ? 'on' : mid ? 'mid' : ''}${d === from && to ? ' a' : ''}${d === to ? ' z' : ''}"${ok ? '' : ' disabled'}${on ? ' aria-pressed="true"' : ''} aria-label="${day(d)}${d === from ? '，入住' : d === to ? '，離開' : full ? out ? '，這天只能離開' : '，滿房' : ''}${hot ? `，${hot}` : ''}"><b>${+d.slice(8)}</b><small>${d === from ? '入住' : d === to ? '離開' : full && !out ? '滿' : hot && !past ? '+' + stay.y.holiday.add : ''}</small></button>`;
  };
  /* 能訂的月份全部列出來，不用一個月一個月翻 */
  const jump = () => { const a = []; for (let m = first; m <= stay.last().slice(0, 7); m = nextMonth(m)) a.push(m); return `<div class="jump" role="group" aria-label="直接看哪個月">${a.map(m => `<button type="button" data-ym="${m}" aria-pressed="${m === ym}">${+m.slice(5)} 月</button>`).join('')}</div>`; };
  function draw(focus) {
    end = from && !to ? stay.until(size, from, skip) : '';
    /* 只顯示一個月時，快到月底（或入住日在月底）就接著顯示下個月，才點得到離開日 */
    const edge = from && !to && from.startsWith(ym) ? from : ym === first ? stay.today : '', k = months === 1 && edge && month(ym).at(-1) < plus(edge, 9) && ym < last() ? 2 : months, ms = Array.from({ length: k }, (_, i) => nextMonth(ym, i));
    /* 整週都過去了就不顯示 */
    const cells = m => { const c = month(m); let i = 0; while (i + 7 <= c.length && c.slice(i, i + 7).every(d => !d || d < stay.today)) i += 7; return c.slice(i); };
    el.innerHTML = `${jump()}<div class="months${k > months ? ' stack' : ''}">${ms.map((m, i) => `<div class="mon"><div class="mh">${i ? '<span></span>' : `<button type="button" data-m="-1" aria-label="上個月"${ym <= first ? ' disabled' : ''}>‹</button>`}<h4 aria-live="polite">${+m.slice(0, 4)} 年 ${+m.slice(5)} 月</h4>${i < k - 1 ? '<span></span>' : `<button type="button" data-m="1" aria-label="下個月"${ym >= last() ? ' disabled' : ''}>›</button>`}</div><div class="wk" aria-hidden="true">${[...'日一二三四五六'].map(w => `<span>${w}</span>`).join('')}</div><div class="days">${cells(m).map(cell).join('')}</div></div>`).join('')}</div>
      <p class="say" role="status">${!from ? '先點入住那天' : !to ? `${day(from)} 入住，再點離開那天，最晚 ${day(end)}` : `${day(from)} 到 ${day(to)}，住 ${nights(from, to)} 晚`}</p>`;
    if (focus) (el.querySelector(focus) || el.querySelector('.days button:not(:disabled)'))?.focus({ preventScroll: true });
  }
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { ym = nextMonth(ym, +b.dataset.m); draw(`[data-m="${b.dataset.m}"]:not(:disabled)`); return; }
    if (b.dataset.ym) { ym = b.dataset.ym; draw(`[data-ym="${ym}"]`); return; }
    const d = b.dataset.d; if (!d) return;
    if (from && !to && d > from) to = d; else { from = d; to = ''; }
    draw(`[data-d="${d}"]`); change(from, to);
  };
  /* 方向鍵在日期之間移動 */
  el.onkeydown = e => {
    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], d = e.target.dataset?.d; if (!k || !d) return; e.preventDefault();
    for (let t = plus(d, k), i = 0; i < 60; i++, t = plus(t, Math.sign(k))) { const b = el.querySelector(`[data-d="${t}"]`); if (!b) break; if (!b.disabled) { b.focus(); break; } }
  };
  draw();
  return { size(z) { size = z; if (from && (!stay.canIn(size, from, skip) || (to && !stay.rooms(size, from, to, skip).length))) { from = to = ''; change('', ''); } draw(); }, get from() { return from; }, get to() { return to; }, clear() { from = to = ''; draw(); }, draw };
}
