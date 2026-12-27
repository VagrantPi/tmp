/* 我的訂單：進度、取消、換尺寸、退貨。按「我的訂單」或結帳時才載入。 */
export const PAY = { line: 'LINE Pay', jko: '街口支付', px: '全支付', card: '信用卡', atm: 'ATM 轉帳', cash: '取貨時再給' };
const POINT = { line: 'LINE POINTS', jko: '街口幣', px: '全點' }, INV = { phone: '手機載具', give: '捐贈', firm: '公司統編' };
export const label = (o, s = o.state) => ({ wait: '等你轉帳', packing: '備貨中', sent: '已寄出', arrived: '到門市了', done: o.way === 'home' ? '送到了' : '拿到了', void: '已取消', back: '已退貨' })[s];
const day = (at, add) => { const d = new Date(at + add * 864e5); return `${d.getMonth() + 1}/${d.getDate()}（週${'日一二三四五六'[d.getDay()]}）`; };
export const eta = o => o.way === 'home' ? `大約 ${day(o.at, 2)}送到` : `大約 ${day(o.at, 3)}到門市，到了會有七天可以拿`;
export const atm = o => `<dl class="atm"><div><dt>銀行代碼</dt><dd>000（示範銀行）</dd></div><div><dt>帳號</dt><dd>0000 0000 ${o.no.slice(2)}</dd></div><div><dt>期限</dt><dd>${day(o.at, 2)}以前</dd></div></dl>`;
export const body = (o, { S, cart, money, row }) => `<ul>${o.items.map(l => row(l, 1)).join('')}</ul>
  <div class="sums"><p class="line"><span>商品</span><span>${money(cart.sum(o.items))}</span></p>${o.off ? `<p class="line"><span>折扣碼 ${o.code}</span><span>−${money(o.off)}</span></p>` : ''}${o.points ? `<p class="line"><span>${POINT[o.pay]}折抵</span><span>−${money(o.points)}</span></p>` : ''}<p class="line"><span>運費</span><span>${o.fee ? money(o.fee) : '免運'}</span></p><p class="total"><span>總共</span><b>${money(cart.total(o))}</b></p></div>
  <p class="meta">${S.ship[o.way][0]}${o.place ? `，${o.place}` : ''}${o.pay ? `<br>${PAY[o.pay]}，${o.paid ? '付好了' : '還沒付'}` : ''}${o.invoice ? `<br>發票：${INV[o.invoice]}` : ''}${o.track ? `<br>物流編號 ${o.track}` : ''}</p>`;

export function createOrders(box, ctx) {
  const { S, cart, changed } = ctx; let swapping = '';
  const prog = o => { const f = cart.flow(o), at = f.indexOf(o.state); return at < 0 ? '' : `<ol class="prog" style="--n:${f.length}">${f.map((s, i) => `<li class="${i <= at ? 'on' : ''}"${i === at ? ' aria-current="step"' : ''}>${label(o, s)}</li>`).join('')}</ol>`; };
  const swap = o => `<div class="swap"><p><b>要換成哪個尺寸？</b></p>${o.items.map((l, i) => { const g = cart.good(l.id); return `<p>${g.name}，現在是 ${l.size} 號</p><div class="chips">${g.sizes.filter(z => z !== l.size).map(z => `<button type="button" data-size="${i}|${z}"${cart.stock({ ...l, size: z }) < l.n ? ' disabled' : ''}>${z}</button>`).join('')}</div>`; }).join('')}<button type="button" class="link" data-do="noswap">先不換</button></div>`;
  const acts = o => {
    if (swapping === o.no) return swap(o); const f = cart.flow(o), a = [];
    if (o.state === 'wait') a.push('<button type="button" class="btn" data-do="next">示範：我轉好了</button>');
    else if (f.indexOf(o.state) >= 0 && o.state !== 'done') a.push(`<button type="button" class="btn" data-do="next">示範：往下一步，變成「${label(o, f[f.indexOf(o.state) + 1])}」</button>`);
    if (o.state === 'wait' || o.state === 'packing') a.push('<button type="button" class="link" data-do="cancel">取消這筆訂單</button>');
    if (o.state === 'done') a.push('<button type="button" class="link" data-do="swap">換尺寸</button><button type="button" class="link" data-do="back">退貨</button>');
    return a.length ? `<div class="acts">${a.join('')}</div>` : '';
  };
  const note = o => o.state === 'void' ? `<p class="meta">這筆取消了${o.paid ? '，款項會照原本的方式退回（示範）' : ''}。</p>` : o.state === 'back' ? '<p class="meta">退貨完成，款項會照原本的方式退回（示範）。</p>' : o.state === 'wait' ? atm(o) : o.state === 'packing' ? `<p class="meta">${o.swap ? '換尺寸的新衣服正在準備。' : eta(o) + '。'}</p>` : o.state === 'arrived' ? '<p class="meta">到門市報手機末三碼，帶證件就能拿。</p>' : '';
  function draw(open, focus) {
    const list = cart.orders.slice().reverse(), was = open || [...box.querySelectorAll('details[open]')].map(d => d.dataset.no), top = box.scrollTop;
    box.querySelector('.in').innerHTML = `<h2 tabindex="-1">我的訂單</h2>${list.length ? list.map(o => `<details data-no="${o.no}"${was.includes(o.no) ? ' open' : ''}><summary><b>${o.no}</b><span class="state ${o.state}">${label(o)}</span><span>${ctx.money(cart.total(o))}</span></summary>${prog(o)}${note(o)}${acts(o)}${body(o, ctx)}</details>`).join('') + '<p class="tiny">訂單只存在這台裝置的瀏覽器裡，都是示範，不會真的出貨。</p>' : '<p>還沒有訂單。買一件試試，結帳後就會出現在這裡。</p><button type="button" class="btn close">去逛逛</button>'}`;
    box.scrollTop = top; if (focus) (box.querySelector(`[data-no="${focus}"] .acts button, [data-no="${focus}"] .swap button:not(:disabled)`) || box.querySelector(`[data-no="${focus}"] summary`)).focus({ preventScroll: true });
  }
  box.querySelector('.in').addEventListener('click', e => {
    const b = e.target.closest('[data-do],[data-size]'); if (!b) return; const no = b.closest('details').dataset.no, d = b.dataset.do;
    if (b.dataset.size) { const [i, z] = b.dataset.size.split('|'); if (cart.swap(no, +i, z)) swapping = ''; }
    else if (d === 'next') cart.next(no); else if (d === 'cancel') cart.cancel(no); else if (d === 'back') cart.giveBack(no); else swapping = d === 'swap' ? no : '';
    changed(); draw(null, no);
  });
  return { open(no) { swapping = ''; draw([no || cart.orders.at(-1)?.no]); if (!box.open) box.showModal(); box.scrollTop = 0; box.querySelector('h2').focus(); }, sync() { if (box.open) draw(); } };
}
