/* 櫃檯快速點餐，也用來改單。沒有照片和動畫，點一下就加一份。 */
import { Cart } from './order.js?v=c98bc9bc';
export function createCounter(root, ctx) {
  const { shop, orders, state } = ctx, cart = new Cart(shop, null, state); let edit = null, table = 0, party = null, tip = '';
  const price = id => edit?.items.find(l => l.id === id)?.price ?? cart.items.get(id).price, total = () => [...cart.lines].reduce((n, [id, l]) => n + l.qty * price(id), 0);
  root.innerHTML = `<section class="keys"><h2 tabindex="-1"></h2><div class="seats" role="group" aria-label="坐哪裡">${Array.from({ length: shop.tables + 1 }, (_, t) => `<button type="button" data-t="${t}">${t ? `${t} 號` : '外帶'}</button>`).join('')}</div><div class="group" role="group" aria-label="哪一組"></div>
    ${shop.menu.map(g => `<h3>${g.group}</h3><div class="grid">${g.items.map(i => `<button type="button" class="key" data-id="${i.id}"><span>${i.name}</span><small></small><b></b></button>`).join('')}</div>`).join('')}</section>
    <section class="pad" aria-label="這張單"><ul></ul><p class="sum"><span></span><b></b></p><div class="acts"></div><p class="tip" role="status"></p></section>`;
  const $ = s => root.querySelector(s);
  function draw() {
    if (edit) { const o = orders.find(edit.key); if (!o || o.paid || o.state === 'void') { reset(); tip = '這張單已經收款或作廢，不能再改。'; } }
    $('h2').textContent = edit ? `改 ${edit.no} 號` : '快速點餐'; root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === table));
    const P = table ? orders.parties(table).filter(p => !edit || p.orders.some(o => o.key !== edit.key)) : []; if (!P.some(p => p.party === party)) party = null; const stay = edit && table === edit.table;
    $('.group').hidden = !P.length || stay; $('.group').innerHTML = P.length && !stay ? `<span>${ctx.seat(table)}有人：</span><button type="button" data-p="" aria-pressed="${party === null}">新的一組</button>${P.map(p => `<button type="button" data-p="${p.party}" aria-pressed="${p.party === party}">加給${P.length > 1 ? ` ${p.mark} 組` : '原本這組'}</button>`).join('')}` : '';
    root.querySelectorAll('.key').forEach(b => { const id = b.dataset.id, out = state.out(id), n = cart.qty(id); b.disabled = out; b.querySelector('small').textContent = out ? '賣完了' : `${price(id)} 元`; b.querySelector('b').textContent = n || ''; b.setAttribute('aria-label', `${cart.items.get(id).name}，${out ? '賣完了' : `${price(id)} 元，加一份`}${n ? `，已有 ${n} 份` : ''}`); });
    $('ul').innerHTML = [...cart.lines].map(([id, l]) => { const i = cart.items.get(id); return `<li data-id="${id}"><span class="nm">${i.name}</span>${i.spicy ? `<button type="button" class="hot" aria-pressed="${l.spicy}" aria-label="${i.name}加辣">辣</button>` : ''}<button type="button" class="less" aria-label="${i.name}少一份">−</button><b>${l.qty}</b><button type="button" class="more" aria-label="${i.name}多一份"${state.out(id) ? ' disabled' : ''}>＋</button></li>`; }).join('') || '<li class="blank">點左邊的菜，就會寫在這裡。</li>';
    $('.sum span').textContent = `${ctx.seat(table)}，${cart.count} 份`; $('.sum b').textContent = `${ctx.money(total())} 元`; const no = cart.count ? '' : ' disabled';
    $('.acts').innerHTML = edit ? `<button type="button" class="main" data-do="save"${no}>存回去</button><button type="button" data-do="void">作廢這張</button><button type="button" data-do="reset">不改了</button>` : `<button type="button" class="main" data-do="later"${no}>送單，晚點收錢</button><button type="button" data-do="cash"${no}>送單，現在收錢</button><button type="button" data-do="reset"${no}>清空</button>`;
    $('.tip').textContent = tip;
  }
  function reset() { cart.lines.clear(); edit = null; table = 0; party = null; tip = ''; }
  function send(how) {
    const gone = cart.prune(); if (gone.length) { tip = `${gone.map(([id]) => ctx.name(id)).join('、')}剛剛賣完，拿掉了，請再確認一次。`; draw(); return false; }
    cart.table = table; const o = orders.place(cart, 'counter', { from: 'counter', party }); if (!o) return false; if (how) orders.settle([o.key], how); reset(); tip = `${o.no} 號，${ctx.where(o)}。已經送到廚房${how ? '，錢收了' : ''}。`; return true;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.closest('[data-id]')?.dataset.id, d = b.dataset.do, cls = b.className; if (!d) tip = '';
    if (b.dataset.t) { table = +b.dataset.t; party = null; } else if (b.dataset.p !== undefined) { party = b.dataset.p || null; draw(); root.querySelector(`[data-p="${party ?? ''}"]`)?.focus({ preventScroll: true }); return; }
    else if (b.matches('.key,.more')) { if (!cart.add(id)) tip = `一樣最多 ${shop.maxEach} 份。`; } else if (b.matches('.less')) cart.remove(id); else if (b.matches('.hot')) cart.toggleSpicy(id);
    else if (d === 'later') { if (send()) ctx.changed(); } else if (d === 'cash') { ctx.ask.take(`${ctx.seat(table)}，${cart.count} 份`, total(), how => send(how)); return; }
    else if (d === 'reset') { const was = edit; reset(); if (was) return ctx.go('cook'); }
    else if (d === 'void') { const o = orders.find(edit.key); return ctx.ask.drop(o, () => { reset(); ctx.go('cook'); }); }
    else if (d === 'save') { const o = orders.revise(edit.key, [...cart.lines].map(([id, l]) => ({ id, qty: l.qty, spicy: l.spicy }))); if (o) { if (table !== o.table) orders.move([o.key], table, party); reset(); ctx.changed(); ctx.go('cook'); ctx.say(`${o.no} 號改好了，共 ${o.total} 元`); return; } tip = '這張單剛剛有變動，沒有存進去。'; }
    draw(); if (!b.isConnected) (id && cls && root.querySelector(`.pad [data-id="${id}"] .${cls}:not(:disabled)`) || $('h2')).focus({ preventScroll: true });
  });
  return { draw, open(a) {
    if (a?.edit) { reset(); edit = structuredClone(orders.find(a.edit)); table = edit.table; for (const l of edit.items) cart.lines.set(l.id, { qty: l.qty, spicy: !!l.spicy }); }
    else if (a?.table !== undefined) { reset(); table = a.table; party = a.party ?? null; }
  } };
}
