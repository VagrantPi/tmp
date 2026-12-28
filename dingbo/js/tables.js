/* 桌況：每張桌子可以有好幾組客人，各自點餐、收錢、移動、離開 */
import { net } from './order.js?v=c98bc9bc';
export function createTables(root, ctx) {
  const { shop, orders } = ctx; let at = 1, undo = null; root.innerHTML = '<section class="floor"><h2 tabindex="-1">桌況</h2><div class="desks"></div></section><section class="bill"></section>';
  const $ = s => root.querySelector(s), owe = L => L.filter(o => !o.paid), sum = L => L.reduce((n, o) => n + net(o), 0), left = L => L.filter(o => o.state === 'cooking').flatMap(o => o.items).filter(l => !l.ok).length;
  const STATE = { cooking: '在做', ready: '叫號中', done: '送到了' };
  const name = p => p.mark && orders.parties(at).length > 1 ? `${ctx.seat(at)} ${p.mark} 組` : at ? ctx.seat(at) : `${p.orders.map(o => o.no).join('、')} 號`;
  const slip = (o, many) => `<article data-key="${o.key}"><h4>${o.no} 號 <small>${ctx.today(o.at) ? '' : new Date(o.at).getMonth() + 1 + '/' + new Date(o.at).getDate() + ' '}${ctx.clock(o.at)}，${o.from === 'qr' ? '掃碼點' : '櫃檯點'}，${at || o.state !== 'done' ? STATE[o.state] : '拿走了'}</small></h4><ul>${o.items.map(l => `<li><span>${ctx.name(l.id)}${l.spicy ? '<em>加辣</em>' : ''}</span><span>${l.qty}</span><span>${ctx.money(l.qty * l.price)}</span></li>`).join('')}${o.off ? `<li><span>點數折抵</span><span></span><span>−${o.off}</span></li>` : ''}</ul><p class="${o.paid ? '' : 'owe'}">${o.paid ? `${ctx.way(o.paid.how)}${o.paid.how === 'line' ? ' ' : ''}收了 ${ctx.money(net(o))} 元` : `還沒收 ${ctx.money(net(o))} 元`}</p>
    <div class="small">${o.paid ? '' : '<button type="button" data-do="edit">改單</button>'}${many ? `${o.paid ? '' : '<button type="button" data-do="one">只收這張</button>'}<button type="button" data-do="move1">移動這張</button>` : ''}<button type="button" data-do="void">作廢</button></div></article>`;
  function draw() {
    const all = [...Array.from({ length: shop.tables }, (_, i) => i + 1), 0];
    $('.desks').innerHTML = all.map(t => {
      const P = orders.parties(t), L = P.flatMap(p => p.orders), due = sum(owe(L)), k = left(L), many = t && P.length > 1;
      return `<button type="button" class="seat${L.length ? ' busy' : ''}${due ? ' due' : ''}" data-t="${t}" aria-pressed="${t === at}"><strong>${t || '外帶'}${many ? ` <small>${P.length} 組</small>` : ''}</strong>${many ? `<span class="each">${P.map(p => { const d = sum(owe(p.orders)); return `<span${d ? ' class="d"' : ''}>${p.mark} ${d ? `還沒收 ${ctx.money(d)}` : '都收了'}</span>`; }).join('')}</span>` : `<span class="${due ? 'd' : ''}">${!L.length ? (t ? '空桌' : '沒有單') : due ? `還沒收 ${ctx.money(due)} 元` : '都收了'}</span>`}<span>${!L.length ? '' : k ? `廚房還有 ${k} 道` : '菜都好了'}</span></button>`;
    }).join('');
    const P = orders.parties(at), many = P.length > 1;
    $('.bill').innerHTML = `<h2 tabindex="-1">${ctx.seat(at)}${at && many ? `，${P.length} 組客人` : ''}</h2>${undo ? `<p class="moved"><span>${undo.text}</span><button type="button" data-do="undo">復原</button></p>` : ''}
      ${P.map(p => { const O = owe(p.orders), busy = p.orders.some(o => o.state === 'cooking'); return `<section class="party" data-party="${p.party}">${at && many ? `<h3>${p.mark} 組</h3>` : ''}${p.orders.map(o => slip(o, p.orders.length > 1)).join('')}<div class="acts">${O.length ? `<button type="button" class="main" data-do="all">${at && many ? `收 ${p.mark} 組` : '收款'} ${ctx.money(sum(O))} 元</button>` : at ? `<button type="button" class="main" data-do="clear"${busy ? ' disabled' : ''}>${busy ? '還有菜在做' : at && many ? `${p.mark} 組走了` : '客人走了，清桌'}</button>` : ''}${at ? '<button type="button" data-do="add">加點</button>' : ''}<button type="button" data-do="move">移動</button></div></section>`; }).join('') || `<p class="blank">${at ? '這桌現在沒有人。' : '現在沒有外帶的單。'}</p>`}
      <div class="acts more"><button type="button" data-do="new">${at && P.length ? '幫新的一組點餐' : '幫客人點餐'}</button>${at ? `<a href="./?table=${at}" target="_blank" rel="noopener">開 ${at} 號桌的掃碼點餐頁</a><a href="./?table=${at}&new" target="_blank" rel="noopener">示範共桌：用新客人開這桌</a>` : ''}</div>`;
  }
  function moved(list, title) {
    ctx.ask.move(list, title, (t, party) => { const was = orders.move(list.map(o => o.key), t, party); if (!was) return false; const o = orders.find(list[0].key); undo = { was, back: at, text: `${title}移到${t ? ' ' : ''}${ctx.where(o)}了。` }; at = t; ctx.changed(); ctx.say(undo.text); setTimeout(() => $('.bill h2').focus({ preventScroll: true })); });
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) { at = +b.dataset.t; undo = null; draw(); root.querySelector(`[data-t="${at}"]`).focus({ preventScroll: true }); if (matchMedia('(max-width:760px)').matches) $('.bill').scrollIntoView({ block: 'start' }); return; }
    const d = b.dataset.do, o = orders.find(b.closest('[data-key]')?.dataset.key), p = orders.parties(at).find(p => p.party === b.closest('[data-party]')?.dataset.party);
    if (d === 'undo') { const u = undo; undo = null; if (orders.undo(u.was)) { at = u.back; ctx.say('移回去了'); } else ctx.say('單子已經有變動，不能復原'); ctx.changed(); $('.bill h2').focus({ preventScroll: true }); return; }
    if (d === 'new') return ctx.go('order', { table: at }); if (!p) return draw();
    if (d === 'all') ctx.ask.collect(owe(p.orders), `${name(p)}${owe(p.orders).length > 1 ? `，${owe(p.orders).length} 張單` : ''}`); else if (d === 'one') ctx.ask.collect([o], `${o.no} 號`); else if (d === 'void') ctx.ask.drop(o); else if (d === 'edit') ctx.go('order', { edit: o.key }); else if (d === 'add') ctx.go('order', { table: at, party: p.party });
    else if (d === 'move') moved(p.orders, name(p)); else if (d === 'move1') moved([o], `${o.no} 號`);
    else if (d === 'clear') { const n = name(p); if (orders.leave(at, p.party)) { undo = null; ctx.changed(); ctx.say(`${n}離開了`); $('.bill h2').focus({ preventScroll: true }); } }
  });
  return { draw, open() { undo = null; } };
}
