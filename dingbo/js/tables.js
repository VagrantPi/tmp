/* 桌況：哪桌有人、還有多少沒收、廚房還有幾道 */
import { net } from './order.js?v=40d9a4cf';
export function createTables(root, ctx) {
  const { shop, orders } = ctx; let at = 1; root.innerHTML = '<section class="floor"><h2 tabindex="-1">桌況</h2><div class="desks"></div></section><section class="bill" aria-live="off"></section>';
  const $ = s => root.querySelector(s), owe = L => L.filter(o => !o.paid), sum = L => L.reduce((n, o) => n + net(o), 0), left = L => L.filter(o => o.state === 'cooking').flatMap(o => o.items).filter(l => !l.ok).length;
  const STATE = { cooking: '在做', ready: '叫號中', done: '送到了' }, label = t => t ? `${t} 號桌` : '外帶';
  function draw() {
    const all = [...Array.from({ length: shop.tables }, (_, i) => i + 1), 0];
    $('.desks').innerHTML = all.map(t => { const L = orders.at(t), due = sum(owe(L)), k = left(L); return `<button type="button" class="seat${L.length ? ' busy' : ''}${due ? ' due' : ''}" data-t="${t}" aria-pressed="${t === at}"><strong>${t || '外帶'}</strong><span>${!L.length ? (t ? '空桌' : '沒有單') : due ? `還沒收 ${ctx.money(due)} 元` : '都收了'}</span><span>${!L.length ? '' : k ? `廚房還有 ${k} 道` : '菜都好了'}</span></button>`; }).join('');
    const L = orders.at(at), O = owe(L);
    $('.bill').innerHTML = `<h2 tabindex="-1">${label(at)}</h2>${L.length ? L.map(o => `<article data-key="${o.key}"><h3>${o.no} 號 <small>${ctx.today(o.at) ? '' : new Date(o.at).getMonth() + 1 + '/' + new Date(o.at).getDate() + ' '}${ctx.clock(o.at)}，${o.from === 'qr' ? '掃碼點' : '櫃檯點'}，${at || o.state !== 'done' ? STATE[o.state] : '拿走了'}</small></h3><ul>${o.items.map(l => `<li><span>${ctx.name(l.id)}${l.spicy ? '<em>加辣</em>' : ''}</span><span>${l.qty}</span><span>${ctx.money(l.qty * l.price)}</span></li>`).join('')}${o.off ? `<li><span>點數折抵</span><span></span><span>−${o.off}</span></li>` : ''}</ul><p class="${o.paid ? '' : 'owe'}">${o.paid ? `${ctx.way(o.paid.how)}${o.paid.how === 'line' ? ' ' : ''}收了 ${ctx.money(net(o))} 元` : `還沒收 ${ctx.money(net(o))} 元`}</p><div class="small">${o.paid ? '' : `<button type="button" data-do="edit">改單</button>${O.length > 1 ? '<button type="button" data-do="one">只收這張</button>' : ''}`}<button type="button" data-do="void">作廢</button></div></article>`).join('') : `<p class="blank">${at ? '這桌現在沒有人。' : '現在沒有外帶的單。'}</p>`}
      <div class="acts">${O.length ? `<button type="button" class="main" data-do="all">收款 ${ctx.money(sum(O))} 元</button>` : ''}${at && L.length && !O.length ? `<button type="button" class="main" data-do="clear"${L.some(o => o.state === 'cooking') ? ' disabled' : ''}>${L.some(o => o.state === 'cooking') ? '還有菜在做，不能清桌' : '客人走了，清桌'}</button>` : ''}<button type="button" data-do="add">${L.length ? '加點' : '幫客人點餐'}</button>${at ? `<a href="./?table=${at}" target="_blank" rel="noopener">開 ${at} 號桌的掃碼點餐頁</a>` : ''}</div>`;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) { at = +b.dataset.t; draw(); root.querySelector(`[data-t="${at}"]`).focus({ preventScroll: true }); if (matchMedia('(max-width:760px)').matches) $('.bill').scrollIntoView({ block: 'start' }); return; }
    const d = b.dataset.do, o = orders.find(b.closest('[data-key]')?.dataset.key), L = owe(orders.at(at));
    if (d === 'all') ctx.ask.collect(L, `${label(at)}${L.length > 1 ? `，${L.length} 張單一起` : ''}`); else if (d === 'one') ctx.ask.collect([o], `${o.no} 號`); else if (d === 'void') ctx.ask.drop(o); else if (d === 'edit') ctx.go('order', { edit: o.key }); else if (d === 'add') ctx.go('order', { table: at });
    else if (d === 'clear' && orders.clearTable(at)) { ctx.changed(); ctx.say(`${at} 號桌清好了`); $('.bill h2').focus({ preventScroll: true }); }
  });
  return { draw };
}
