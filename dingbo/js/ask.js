/* 收款與作廢的小視窗，桌況、點餐、廚房共用 */
import { bills } from './report.js?v=228dcb29'; import { net, HOWS } from './order.js?v=228dcb29';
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
    /* 移動：先選桌子，那桌有人再選要自己一組還是併進去。done(桌, 組或 null) 回傳 false 代表沒移成 */
    move(list, title, done) {
      const cur = list[0].table, inside = o => list.some(x => x.key === o.key), groups = t => ctx.orders.parties(t).filter(p => p.orders.some(o => !inside(o))), split = ctx.orders.parties(cur).some(p => p.orders.some(inside) && p.orders.some(o => !inside(o)));
      let t = null, to = null; box.oninput = null; const can = n => n !== cur || (cur && (groups(cur).length > 0 || split)), label = p => `${p.mark} 組，${p.orders.map(o => o.no).join('、')} 號`;
      open(`<h2 id="ask-h" tabindex="-1">${title}要移到哪裡？</h2><div class="spots">${[...Array.from({ length: ctx.shop.tables }, (_, i) => i + 1), 0].map(n => `<button type="button" data-spot="${n}"${can(n) ? '' : ' disabled'}><b>${n || '外帶'}</b><span>${n === cur ? '現在這裡' : !n ? '' : groups(n).length ? `${groups(n).length} 組` : '空桌'}</span></button>`).join('')}</div><div class="join"></div><button type="button" class="yes" disabled>移過去</button><button type="button" class="no">不移了</button>`);
      const show = () => {
        box.querySelectorAll('[data-spot]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.spot === t)); const G = t ? groups(t) : [], own = t !== cur || split;
        box.querySelector('.join').innerHTML = t !== null && G.length ? `<p>${ctx.seat(t)}有人，要怎麼坐？</p><div class="pick">${own ? `<button type="button" data-join="" aria-pressed="${to === ''}">自己一組</button>` : ''}${G.map(p => `<button type="button" data-join="${p.party}" aria-pressed="${to === p.party}">併進 ${label(p)}</button>`).join('')}</div>` : ''; box.querySelector('.yes').disabled = t === null || to === null;
      };
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.spot) { t = +b.dataset.spot; to = t !== cur || split ? '' : null; show(); } else if (b.dataset.join !== undefined) { to = b.dataset.join; show(); box.querySelector(`[data-join="${to}"]`)?.focus(); } else if (b.matches('.yes')) { if (done(t, to || null) === false) { box.querySelector('.join').innerHTML = '<p role="alert"><b>剛剛有變動，請關掉再看一次。</b></p>'; return; } box.close(); } };
    },
    drop(o, after) {
      box.oninput = null; open(`<h2 id="ask-h" tabindex="-1">作廢 ${o.no} 號</h2><p>${ctx.where(o)}，${ctx.money(net(o))} 元。${o.paid ? `<b>已經收過了，要退 ${ctx.money(net(o))} 元給客人。</b>` : '還沒收錢，不用退。'}作廢後會留在報表裡，不能復原。</p><p>原因</p><div class="pick">${['點錯了', '客人不要了', '重複點單', '東西賣完了'].map(w => `<button type="button" data-why="${w}">${w}</button>`).join('')}</div><button type="button" class="no">不作廢</button>`);
      box.onclick = e => { const w = e.target.closest('[data-why]')?.dataset.why; if (!w) return; ctx.orders.void(o.key, w); box.close(); ctx.changed(); ctx.say(`${o.no} 號作廢了`); after?.(); };
    },
  };
}
