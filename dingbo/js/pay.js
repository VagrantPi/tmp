/* 結帳與點單查詢。各家錢包畫面都是自繪的模擬畫面：不連線、不要求任何輸入。
   接真的金流時，把 wallet() 換成導向各家的結帳網址，回來後再呼叫 orders.place()。 */
export const PAYS = {
  line: { name: 'LINE Pay', point: 'LINE POINTS ', off: 12 },
  jko: { name: '街口支付', point: '街口幣', off: 15 },
  px: { name: '全支付', point: '全點', off: 20 },
  counter: { name: '到櫃檯結' },
};
const STATE = { cooking: '準備中', ready: '好了', done: '完成', void: '取消了' };
const $n = n => n.toLocaleString('en-US');
const place = t => t ? `${t} 號桌` : '外帶';
const when = at => { const d = new Date(at), z = n => String(n).padStart(2, '0'); return `${d.toDateString() === new Date().toDateString() ? '' : `${d.getMonth() + 1}/${d.getDate()} `}${z(d.getHours())}:${z(d.getMinutes())}`; };

export function createTill({ box, shop, cart, orders, calm, placed, check, guest }) {
  let step = '', pay = shop.pays[0], points = false, busy = false, order = null, hail = null, swap = null;
  const mine = () => orders.list.filter(o => !o.demo && o.from === 'qr' && guest.mine(o));
  const lines = list => `<ul class="lines">${list.map(l => `<li><span>${cart.items.get(l.id).name}${l.spicy ? '<em>加辣</em>' : ''}</span><span>${l.qty} 份</span><span>${$n(l.qty * l.price)}</span></li>`).join('')}</ul>`;
  const now = () => [...cart.lines].map(([id, l]) => ({ id, qty: l.qty, spicy: l.spicy, price: cart.items.get(id).price }));
  const off = () => points ? PAYS[pay].off : 0;
  const due = () => cart.total - off();
  const toggle = () => `<label class="pt"><span>${PAYS[pay].point}折抵<small>有 ${PAYS[pay].off} 點可以用</small></span><input type="checkbox" role="switch"${points ? ' checked' : ''}></label>`;

  const view = {
    review: () => `<div class="paper"><h2 tabindex="-1">確認點單</h2><p class="gone" role="alert"></p><p class="at">${place(cart.table)}</p>${lines(now())}
      <p class="sum"><span>共 ${cart.count} 份</span><b><small>NT$</small>${$n(cart.total)}</b></p>
      <fieldset><legend>怎麼結帳</legend>${shop.pays.map(k => `<label class="way ${k}"><input type="radio" name="way" value="${k}"${k === pay ? ' checked' : ''}><i aria-hidden="true"></i>${PAYS[k].name}</label>`).join('')}</fieldset>
      <button type="button" class="send" data-do="next">${pay === 'counter' ? '送出點單' : '去結帳'}</button><button type="button" class="shut" data-do="close">回去改點單</button></div>`,

    line: () => `<header><button type="button" data-do="back" aria-label="返回">‹</button><h2 tabindex="-1">LINE Pay</h2></header>
      <section class="card shop-row"><b class="face" aria-hidden="true">丁</b><p>丁伯牛肉麵<small>${place(cart.table)}，共 ${cart.count} 份</small></p></section>
      <section class="card"><p class="kv"><span>點單金額</span><span>NT$ ${$n(cart.total)}</span></p>${toggle()}<p class="kv big"><span>結帳金額</span><b>NT$ ${$n(due())}</b></p></section>
      <section class="card"><p class="kv"><span>結帳方式</span><span>示範錢包</span></p></section>
      <div class="go"><button type="button" class="ok" data-do="ok">確認 NT$ ${$n(due())}</button></div>`,

    jko: () => `<header><h2 tabindex="-1">街口支付</h2></header>
      <div class="mid"><b class="face" aria-hidden="true">丁</b><p>丁伯牛肉麵</p><small>結帳金額</small><p class="amt"><small>TWD</small>${$n(due())}</p></div>
      <div class="rows"><p class="kv"><span>點單</span><span>${place(cart.table)}，共 ${cart.count} 份</span></p><p class="kv"><span>點單金額</span><span>${$n(cart.total)} 元</span></p><p class="kv"><span>結帳方式</span><span>示範帳戶</span></p>${toggle()}</div>
      <div class="go"><button type="button" class="ok" data-do="ok">確認結帳</button><button type="button" class="no" data-do="back">取消</button></div>`,

    px: () => `<header><button type="button" data-do="back" aria-label="返回">✕</button><p>全支付</p></header>
      <div class="sheet"><h2 tabindex="-1">確認結帳資訊</h2><div class="rows"><p class="kv"><span>結帳方式</span><span>示範帳戶</span></p><p class="kv"><span>店家</span><span>丁伯牛肉麵</span></p><p class="kv"><span>點單</span><span>${place(cart.table)}，共 ${cart.count} 份</span></p><p class="kv"><span>點單金額</span><span>NT$ ${$n(cart.total)}</span></p>${toggle()}</div>
      <p class="kv big"><span>結帳金額</span><b>NT$ ${$n(due())}</b></p><div class="go"><button type="button" class="ok" data-do="ok">確認結帳</button></div></div>`,

    swap: () => `<div class="paper"><h2 tabindex="-1">你換到 ${swap.to} 號桌了嗎？</h2><p class="at">你在 ${swap.from} 號桌還有單子（${swap.nos.join('、')} 號）。</p>
      <button type="button" class="send" data-do="swap">對，單子一起移過去</button><button type="button" class="send alt" data-do="fresh">不是，我是新的客人</button><button type="button" class="shut" data-do="close">我還在 ${swap.from} 號桌</button></div>`,

    wait: () => `<div class="wait"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path pathLength="1" d="M24 41L36 53L57 29"/></svg><h2 tabindex="-1" role="status">處理中</h2><p>${PAYS[pay].name}</p></div>`,

    done: () => `<div class="paper"><h2 tabindex="-1">${order.pay === 'counter' ? '點單送出了' : '結帳完成'}</h2><p class="no"><b>${order.no}</b>號</p>
      <p class="at">${order.table ? `餐點會送到 ${order.table} 號桌。` : '外帶請到櫃檯報號碼。'}做好了會在這裡叫號。${order.pay === 'counter' ? '結帳時跟櫃檯說號碼就好。' : ''}</p>${detail(order)}
      <a class="peekin" href="kitchen.html">示範：到店家端叫這一號</a><button type="button" class="send" data-do="close">回到菜單</button><button type="button" class="shut" data-do="list">看我的點單</button></div>`,

    call: () => `<div class="paper hail"><h2 tabindex="-1">餐點好了</h2><p class="no"><b>${hail.no}</b>號</p><p class="at">${hail.table ? `正要送到 ${hail.table} 號桌。` : '請到櫃檯拿餐點。'}${!hail.paid ? `還沒結帳的話，跟櫃檯說 ${hail.no} 號。` : ''}</p>${lines(hail.items)}
      <button type="button" class="send" data-do="close">知道了</button><button type="button" class="shut" data-do="list">看我的點單</button></div>`,

    list: () => `<div class="paper"><h2 tabindex="-1">我的點單</h2>${mine().length ? `<div class="past">${mine().reverse().map((o, i) => `<details data-no="${o.key}"${i ? '' : ' open'}><summary><b>${o.no} 號</b><span class="st ${o.state}">${STATE[o.state]}</span><span>${when(o.at)}</span><span>${$n(o.total - o.off)} 元</span></summary><p class="at">${place(o.table)}${o.state === 'void' ? `。店家取消了這張單（${o.void?.why || '請問櫃檯'}）。` : ''}</p>${detail(o)}</details>`).join('')}</div><p class="hint">點單只存在這台裝置的瀏覽器裡。</p>` : '<p class="at">還沒送過點單。先去點一碗，送出後就會出現在這裡。</p>'}
      <button type="button" class="send" data-do="close">回到菜單</button></div>`,
  };
  const detail = o => `${lines(o.items)}${o.off ? `<p class="kv"><span>${PAYS[o.pay].point}折抵</span><span>−${o.off}</span></p>` : ''}<p class="sum"><span>${o.pay !== 'counter' ? PAYS[o.pay].name : o.paid ? '櫃檯結清了' : '到櫃檯結'}</span><b><small>NT$</small>${$n(o.total - o.off)}</b></p>`;

  const skin = () => PAYS[step] ? step : step === 'wait' ? pay : '';
  function go(s, quiet) {
    step = s; const k = skin();
    box.className = `till ${k ? `app ${k}` : ''} ${s === 'wait' ? 'waiting' : ''}`;
    box.innerHTML = (k ? `<p class="mock">模擬畫面，沒有連到${k === 'line' ? ' ' : ''}${PAYS[k].name}</p>` : '') + view[s]();
    if (!box.open) box.showModal();
    if (quiet) return;
    box.scrollTop = 0; box.querySelector('h2').focus({ preventScroll: true });
    if (!calm && s !== 'wait') gsap.from(box.querySelector('.sheet,.paper') || box.querySelectorAll('.card,.mid,.rows,.go'), { y: s === 'px' ? 260 : 22, duration: .36, ease: 'power3.out', clearProps: 'transform' });
    if (!calm && (s === 'done' || s === 'call')) gsap.from(box.querySelector('.no b'), { scale: 1.7, rotation: -7, duration: .4, delay: .1, ease: 'power4.in', clearProps: 'transform' });
  }
  const sleep = t => new Promise(r => setTimeout(r, t));
  async function confirm() {
    if (busy || !check()) return; busy = true;      // check：送出前再看一次有沒有賣完或暫停接單
    order = orders.place(cart, pay, { off: off(), ...guest.now() }); points = false;
    if (!order) { busy = false; box.close(); return; }
    placed(order);
    if (pay !== 'counter') {
      go('wait'); await sleep(1100);
      box.querySelector('.wait').classList.add('good'); box.querySelector('h2').textContent = '結帳完成'; await sleep(1000);
    }
    busy = false; go('done');
  }
  const back = () => { points = false; go('review'); };
  box.addEventListener('click', e => {
    if (e.target === box && !skin() && !busy) return box.close();
    const d = e.target.closest('[data-do]')?.dataset.do; if (!d || busy) return;
    if (d === 'swap' || d === 'fresh') { box.close(); swap.done(d === 'swap'); } else if (d === 'close') box.close(); else if (d === 'back') back(); else if (d === 'list') go('list');
    else if (d === 'ok') confirm(); else if (d === 'next') pay === 'counter' ? confirm() : go(pay);
  });
  box.addEventListener('change', e => {
    if (e.target.name === 'way') { pay = e.target.value; box.querySelector('[data-do=next]').textContent = pay === 'counter' ? '送出點單' : '去結帳'; }
    else if (e.target.type === 'checkbox') { points = e.target.checked; go(step, true); box.querySelector('[type=checkbox]').focus({ preventScroll: true }); }
  });
  box.addEventListener('cancel', e => { if (busy) e.preventDefault(); else if (skin()) { e.preventDefault(); back(); } });
  /* 店家那邊有變動：清單開著就跟著更新；叫號只在沒有正在結帳時跳出來 */
  function refresh() {
    if (step !== 'list' || !box.open) return; const open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.no)), top = box.scrollTop, at = document.activeElement?.closest?.('details')?.dataset.no;
    go('list', true); box.querySelectorAll('details').forEach(d => { d.open = open.has(d.dataset.no); }); box.scrollTop = top; (at ? box.querySelector(`[data-no="${at}"] summary`) : box.querySelector('h2'))?.focus({ preventScroll: true });
  }
  function hailing(o) { if (busy || (box.open && !['done', 'list', 'call'].includes(step)) || (box.open && step === 'call')) return false; hail = o; go('call'); return true; }
  /* 店家改了賣完或暫停：正在結帳就退回確認那一頁並說明，單子空了就關掉 */
  function changed(text) {
    if (!box.open || busy || !(step === 'review' || PAYS[step])) return; points = false;
    if (!cart.count) return box.close(); go('review'); box.querySelector('.gone').textContent = text;
  }
  return { refresh, hailing, changed, swap(s) { swap = s; go('swap'); }, checkout() { if (cart.count) { points = false; go('review'); } }, history() { go('list'); } };
}
