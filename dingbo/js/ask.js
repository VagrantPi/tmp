/* 收款與作廢的小視窗，桌況、點餐、廚房共用 */
import { bills } from './report.js?v=941b5e71'; import { net, HOWS } from './order.js?v=941b5e71';
export function createAsk(box, ctx) {
  let from = null; const open = html => { from = document.activeElement; box.innerHTML = html; if (!box.open) box.showModal(); box.querySelector('h2').focus(); };
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.no')) box.close(); });
  box.addEventListener('close', () => { if (from?.isConnected) from.focus({ preventScroll: true }); });
  /* 收錢：done(how) 回傳 false 代表沒收成 */
  function take(title, sum, done) {
    let how = 'cash', got = sum;
    open(`<h2 id="ask-h" tabindex="-1">${title}</h2><p class="due">${ctx.money(sum)} 元</p><div class="pick ways">${HOWS.map(h => `<button type="button" data-how="${h}" aria-pressed="${h === how}">${ctx.way(h)}</button>`).join('')}</div>
      <div class="cash"><p>客人給</p><div class="pick">${bills(sum).map((b, i) => `<button type="button" data-got="${b}" aria-pressed="${!i}">${i ? ctx.money(b) : '剛好'}</button>`).join('')}</div><label>其他金額 <input type="text" inputmode="numeric" maxlength="6" autocomplete="off"></label></div>
      <p class="back" role="status"></p><button type="button" class="yes">收到了</button><button type="button" class="no">先不收</button>`);
    const show = () => {
      box.querySelectorAll('[data-how]').forEach(b => b.setAttribute('aria-pressed', b.dataset.how === how)); box.querySelectorAll('[data-got]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.got === got && !box.querySelector('input').value)); box.querySelector('.cash').hidden = how !== 'cash';
      const short = how === 'cash' && !(got >= sum); box.querySelector('.back').innerHTML = how !== 'cash' ? '確認客人的手機畫面再按收到。' : short ? '還不夠。' : got === sum ? '不用找。' : `找 <b>${ctx.money(got - sum)}</b> 元`; box.querySelector('.yes').disabled = short;
    };
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.how) how = b.dataset.how; else if (b.dataset.got) { got = +b.dataset.got; box.querySelector('input').value = ''; } else if (b.matches('.yes')) { b.disabled = true; const change = how === 'cash' ? got - sum : 0; if (done(how) === false) { box.querySelector('.back').textContent = '這筆剛剛有變動，請關掉再看一次。'; return; } box.close(); ctx.changed(); ctx.say(`收了 ${sum} 元${change ? `，找 ${change} 元` : ''}`); return; } show(); };
    box.oninput = e => { const v = e.target.value.replace(/\D/g, ''); e.target.value = v; got = v ? +v : sum; show(); }; show();
  }
  return {
    take, collect(list, title) { take(title, list.reduce((n, o) => n + net(o), 0), how => ctx.orders.settle(list.map(o => o.key), how) !== null); },
    drop(o, after) {
      box.oninput = null; open(`<h2 id="ask-h" tabindex="-1">作廢 ${o.no} 號</h2><p>${ctx.where(o)}，${ctx.money(net(o))} 元。${o.paid ? `<b>已經收過了，要退 ${ctx.money(net(o))} 元給客人。</b>` : '還沒收錢，不用退。'}作廢後會留在報表裡，不能復原。</p><p>原因</p><div class="pick">${['點錯了', '客人不要了', '重複點單', '東西賣完了'].map(w => `<button type="button" data-why="${w}">${w}</button>`).join('')}</div><button type="button" class="no">不作廢</button>`);
      box.onclick = e => { const w = e.target.closest('[data-why]')?.dataset.why; if (!w) return; ctx.orders.void(o.key, w); box.close(); ctx.changed(); ctx.say(`${o.no} 號作廢了`); after?.(); };
    },
  };
}
