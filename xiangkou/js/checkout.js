/* 模擬結帳：怎麼拿 → 怎麼付 → 確認 → 各家的模擬畫面 → 完成。按「去結帳」才載入。
   不連線、不存收件資料。接真的金流時，把 app() 那幾個畫面換成導向各家的網址，回來後再呼叫 cart.send()。 */
import { PAY, atm, body, eta } from './orders.js?v=d5fdcc93';
const V = new URL(import.meta.url).search, css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../checkout.css' + V, import.meta.url);
const ready = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), sleep = t => new Promise(r => setTimeout(r, t));
const STEP = { way: '怎麼拿', pay: '怎麼付', sure: '確認' }, SAY = { line: '會打開 LINE Pay', jko: '會打開街口支付', px: '會打開全支付', card: 'Visa、Mastercard、JCB', atm: '兩天內轉好就可以', cash: '拿到衣服再給' };
const POINT = { line: ['LINE POINTS ', 12], jko: ['街口幣', 15], px: ['全點', 20] }, TIME = ['不指定', '上午', '下午', '晚上'];
const RULE = {
  name: [v => v.trim().length >= 2, '請填收件人的名字，至少兩個字'], phone: [v => /^09\d{8}$/.test(v.replace(/[-\s]/g, '')), '手機要 09 開頭，共 10 碼'], mail: [v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), 'Email 少了 @ 或後面的網址'], addr: [v => v.trim().length >= 4, '請填路名和門牌'],
  code8: [v => /^\/[0-9A-Z.+-]{7}$/.test(v.trim().toUpperCase()), '載具是「/」開頭，後面 7 碼'], firm: [v => /^\d{8}$/.test(v.trim()), '統編是 8 個數字'],
};

export function createCheckout(box, ctx) {
  const { S, cart, money, row, calm, changed, orders } = ctx, cities = Object.keys(S.area);
  const f = { ...S.demo, way: 'seven', city: cities[0], dist: Object.keys(S.area[cities[0]])[0], shop: '', time: TIME[0], pay: 'line', code: '', codeText: '', inv: 'phone', code8: '/DEMO123', firm: '00000000' };
  let step = 'way', points = false, busy = false, order = null, notice = '', guard = false;
  const shops = () => S.area[f.city][f.dist], bill = () => cart.bill({ way: f.way, code: f.code, points: points ? POINT[f.pay]?.[1] || 0 : 0 });
  const place = () => f.way === 'home' ? f.city + f.dist : `${f.city}${f.dist} ${f.shop}`, payName = k => k === 'cash' && f.way === 'home' ? '收到時再給' : PAY[k];

  const field = (k, name, more = '', tip = '') => `<div class="fld"><label for="f-${k}">${name}</label><input id="f-${k}" name="${k}" value="${esc(f[k])}" autocomplete="off" aria-describedby="e-${k}" ${more}><p class="err" id="e-${k}" role="alert"></p>${tip ? `<p class="tip">${tip}</p>` : ''}</div>`;
  const pick = (k, name, list) => `<div class="fld"><label for="f-${k}">${name}</label><select id="f-${k}" name="${k}">${list.map(v => `<option${v === f[k] ? ' selected' : ''}>${v}</option>`).join('')}</select></div>`;
  const radio = (k, v, name, small = '') => `<label><input type="radio" name="${k}" value="${v}"${f[k] === v ? ' checked' : ''}><span><b>${name}</b>${small ? `<small>${small}</small>` : ''}</span></label>`;
  const page = {
    way: () => `<fieldset class="opts three"><legend>怎麼拿</legend>${Object.keys(S.ship).map(k => { const n = cart.bill({ way: k, code: f.code }).fee; return radio('way', k, S.ship[k][0].replace(' 取貨', '<br>取貨'), n ? money(n) : '免運'); }).join('')}</fieldset>
      <div class="two">${pick('city', '縣市', cities)}${pick('dist', '區', Object.keys(S.area[f.city]))}</div>
      ${f.way === 'home' ? field('addr', '地址') + pick('time', '希望什麼時候送到', TIME) : `<fieldset class="opts"><legend>選門市</legend>${shops().map((n, i) => radio('shop', n, n, `${f.dist}，走路 ${3 + i * 4} 分鐘`)).join('')}</fieldset>`}
      <h3>收件人</h3><p class="tip">已經填好示範資料，請不要填真的。這些不會送出，也不會存下來。</p>${field('name', '姓名')}<div class="two">${field('phone', '手機', 'inputmode="tel"')}${field('mail', 'Email', 'inputmode="email"')}</div>`,
    pay: () => `<fieldset class="opts"><legend>怎麼付</legend>${Object.keys(PAY).map(k => radio('pay', k, `<i class="ic ${k}" aria-hidden="true"></i>${payName(k)}`, SAY[k])).join('')}</fieldset>
      <div class="fld"><label for="f-codeText">折扣碼</label><div class="codes"><input id="f-codeText" name="codeText" value="${esc(f.codeText)}" autocomplete="off" autocapitalize="characters" aria-describedby="e-codeText"><button type="button" data-do="code">套用</button></div><p class="err" id="e-codeText" role="alert"></p>
        ${f.code ? `<p class="good">已套用 ${f.code}，${S.codes[f.code].say} <button type="button" class="link" data-do="uncode">拿掉</button></p>` : `<p class="tip">示範用：${Object.entries(S.codes).map(([k, c]) => `<button type="button" class="link" data-code="${k}">${k}</button>（${c.say}）`).join('、')}</p>`}</div>
      <fieldset class="opts three"><legend>發票</legend>${radio('inv', 'phone', '手機載具')}${radio('inv', 'give', '捐贈')}${radio('inv', 'firm', '公司統編')}</fieldset>
      ${f.inv === 'phone' ? field('code8', '載具條碼', 'autocapitalize="characters"') : f.inv === 'firm' ? field('firm', '統一編號', 'inputmode="numeric"') : '<p class="tip">捐給示範基金會，不會寄紙本發票。</p>'}`,
    sure: () => { const part = (to, name, text) => `<section class="part"><h3>${name}</h3><p>${text}</p><button type="button" class="link" data-to="${to}" aria-label="修改${name}">修改</button></section>`; return part('way', '怎麼拿', `${S.ship[f.way][0]}<br>${f.way === 'home' ? `${place()}${esc(f.addr)}<br>時段：${f.time}` : place()}`) + part('way', '收件人', `${esc(f.name)}<br>${esc(f.phone)}<br>${esc(f.mail)}`) + part('pay', '怎麼付', payName(f.pay)) + part('pay', '發票', f.inv === 'phone' ? `手機載具 ${esc(f.code8)}` : f.inv === 'firm' ? `公司統編 ${esc(f.firm)}` : '捐贈'); },
  };
  const go1 = { way: '下一步，怎麼付', pay: '下一步，確認', sure: () => ['atm', 'cash'].includes(f.pay) ? '送出訂單' : f.pay === 'card' ? '用信用卡付' : `去${/^[A-Z]/.test(PAY[f.pay]) ? ' ' : ''}${PAY[f.pay]}` };
  const sums = b => `<p class="line"><span>商品</span><span>${money(b.sum)}</span></p>${b.off ? `<p class="line"><span>折扣碼</span><span>−${money(b.off)}</span></p>` : ''}<p class="line"><span>運費</span><span>${b.fee ? money(b.fee) : '免運'}</span></p><p class="total"><span>總共</span><b>${money(b.total)}</b></p>`;
  const frame = () => { const b = bill(), ks = Object.keys(STEP), at = ks.indexOf(step); return `<div class="co-top"><button type="button" data-do="back">‹ ${at ? '上一步' : '回去逛'}</button><ol>${ks.map((k, i) => `<li class="${i < at ? 'past' : ''}"${i === at ? ' aria-current="step"' : ''}>${STEP[k]}</li>`).join('')}</ol></div>
    <div class="co-grid"><details class="co-sum"${innerWidth > 899 ? ' open' : ''}><summary><span>${cart.pieces} 件</span><b>${money(b.total)}</b></summary><ul>${cart.items.map(l => row(l, 1)).join('')}</ul>${sums(b)}</details>
    <form class="co-main" novalidate><h2 tabindex="-1">${{ way: '衣服要送到哪裡？', pay: '要怎麼付？', sure: '最後看一次' }[step]}</h2>${notice ? `<p class="notice" role="status">${notice}</p>` : ''}${page[step]()}${step === 'sure' ? sums(b) : ''}<button class="btn">${typeof go1[step] === 'function' ? go1[step]() : go1[step]}</button>${step === 'sure' ? '<p class="tiny">示範網站，不會真的出貨，也沒有任何交易。</p>' : ''}</form></div>`; };

  /* 各家的模擬畫面 */
  const kv = (a, b) => `<p class="kv"><span>${a}</span><span>${b}</span></p>`, big = () => `<p class="kv big"><span>結帳金額</span><b>${money(bill().total)}</b></p>`;
  const face = '<b class="face" aria-hidden="true">巷</b>', pts = () => `<label class="pt"><span>${POINT[f.pay][0]}折抵<small>有 ${POINT[f.pay][1]} 點可以用</small></span><input type="checkbox" role="switch"${points ? ' checked' : ''}></label>`;
  const full = () => { const b = cart.bill({ way: f.way, code: f.code }); return money(b.total); };
  const app = {
    line: () => `<header><button type="button" data-do="back" aria-label="返回">‹</button><h2 tabindex="-1">LINE Pay</h2></header><section class="card shop-row">${face}<p>巷口<small>衣服 ${cart.pieces} 件</small></p></section><section class="card">${kv('訂單金額', full())}${pts()}${big()}</section><section class="card">${kv('付款方式', '示範錢包')}</section><div class="go"><button type="button" class="ok" data-do="ok">確認 ${money(bill().total)}</button></div>`,
    jko: () => `<header><h2 tabindex="-1">街口支付</h2></header><div class="mid">${face}<p>巷口</p><small>結帳金額</small><p class="amt"><small>TWD</small>${bill().total.toLocaleString('en-US')}</p></div><div class="rows">${kv('訂單', `衣服 ${cart.pieces} 件`)}${kv('訂單金額', full())}${kv('付款方式', '示範帳戶')}${pts()}</div><div class="go"><button type="button" class="ok" data-do="ok">確認結帳</button><button type="button" class="no" data-do="back">取消</button></div>`,
    px: () => `<header><button type="button" data-do="back" aria-label="返回">✕</button><p>全支付</p></header><div class="sheet"><h2 tabindex="-1">確認結帳資訊</h2><div class="rows">${kv('付款方式', '示範帳戶')}${kv('店家', '巷口')}${kv('訂單金額', full())}${pts()}</div>${big()}<div class="go"><button type="button" class="ok" data-do="ok">確認結帳</button></div></div>`,
    card: () => `<header><button type="button" data-do="back" aria-label="返回">‹</button><h2 tabindex="-1">信用卡</h2></header><div class="plastic"><span>示範卡</span><b>0000 0000 0000 0000</b><span>${esc(f.name)}</span><span>00/00</span></div><p class="say">卡號是固定的假資料，這裡不能輸入，也請不要告訴任何示範網站你的真卡號。</p><div class="rows">${kv('店家', '巷口')}${big()}</div><div class="go"><button type="button" class="ok" data-do="otp">用這張卡</button></div>`,
    otp: () => `<header><button type="button" data-do="back" aria-label="返回">‹</button><h2 tabindex="-1">銀行驗證</h2></header><div class="mid"><p>示範銀行傳了驗證碼到你的手機</p><p class="otp" aria-label="驗證碼 1 2 3 4 5 6，已經填好">${[1, 2, 3, 4, 5, 6].map(n => `<b aria-hidden="true">${n}</b>`).join('')}</p><small>示範用，已經填好了</small></div><div class="rows">${kv('店家', '巷口')}${big()}</div><div class="go"><button type="button" class="ok" data-do="ok">確認</button><button type="button" class="no" data-do="fail">示範：這次沒有成功</button></div>`,
    wait: () => `<div class="wait"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path pathLength="1" d="M24 41L36 53L57 29"/></svg><h2 tabindex="-1" role="status">處理中</h2><p>${PAY[f.pay]}</p></div>`,
  };
  const end = {
    fail: () => `<div class="co-end"><h2 tabindex="-1">這次沒有成功</h2><p>銀行沒有通過這次驗證。訂單還沒成立，衣服都還在購物袋裡。</p><button type="button" class="btn" data-do="retry">再試一次</button><button type="button" class="btn alt" data-to="pay">換一種方式付</button></div>`,
    done: () => `<div class="co-end"><h2 tabindex="-1">${order.state === 'wait' ? '訂單成立，等你轉帳' : '訂單成立了'}</h2><p class="no">${order.no}</p>${order.state === 'wait' ? atm(order) + '<button type="button" class="btn" data-do="paid">示範：我轉好了</button>' : `<p class="eta">${eta(order)}。</p>`}${body(order, ctx)}<button type="button" class="btn${order.state === 'wait' ? ' alt' : ''}" data-do="orders">看訂單進度</button><button type="button" class="btn alt" data-do="leave">繼續逛</button><p class="tiny">這是示範網站，不會真的出貨，也沒有任何交易。</p></div>`,
  };

  function draw(quiet) {
    if (!f.shop || !shops().includes(f.shop)) f.shop = shops()[0];
    const a = app[step], skin = a ? (step === 'wait' ? f.pay : step === 'otp' ? 'card' : step) : '';
    box.className = `co ${a ? `app ${skin}` : ''}`;
    box.innerHTML = a ? `<p class="mock">模擬畫面，沒有連到${f.pay === 'card' ? '任何銀行' : (/^[A-Z]/.test(PAY[f.pay]) ? ' ' : '') + PAY[f.pay]}</p>${a()}` : end[step] ? end[step]() : frame();
    if (quiet) return; box.scrollTop = 0; box.querySelector('h2').focus({ preventScroll: true });
    if (!calm && window.gsap && step !== 'wait') gsap.from(box.querySelector('.sheet,.co-main,.co-end') || box.querySelectorAll('.card,.mid,.rows,.go,.plastic'), { y: step === 'px' ? 240 : 14, duration: .3, ease: 'power3.out', clearProps: 'transform' });
  }
  const go = (s, say = '') => { step = s; notice = say; draw(); };
  /* 換選項時只重畫、不跳回頂端，焦點留在原本的欄位 */
  const keep = (k, v) => { const top = box.scrollTop; notice = ''; draw(true); box.scrollTop = top; const el = [...box.querySelectorAll(`[name="${k}"]`)].find(x => x.type !== 'radio' || x.value === v); el?.focus({ preventScroll: true }); };
  function check(keys) {
    let bad; for (const k of keys) { const el = box.querySelector(`[name="${k}"]`); if (!el) continue; const ok = RULE[k][0](f[k]); el.setAttribute('aria-invalid', !ok); box.querySelector(`#e-${k}`).textContent = ok ? '' : RULE[k][1]; if (!ok) bad ||= el; }
    bad?.focus(); return !bad;
  }
  function code(text) {
    f.codeText = text; const c = cart.coupon(text); if (c.error) { f.code = ''; keep('codeText'); box.querySelector('#e-codeText').textContent = c.error; return; }
    f.code = c.code; f.codeText = ''; keep('codeText');
  }
  async function confirm() {
    if (busy || !cart.items.length) return; busy = true; const paid = !['atm', 'cash'].includes(f.pay), b = bill();
    if (paid) { step = 'wait'; draw(); await sleep(1100); }
    order = cart.send({ way: f.way, place: place(), pay: f.pay, paid, code: f.code, points: b.points, invoice: f.inv }); points = false; f.code = '';
    if (!order) { busy = false; box.close(); return; }
    changed(); if (paid) { box.querySelector('.wait').classList.add('good'); box.querySelector('h2').textContent = '付好了'; await sleep(800); }
    busy = false; go('done');
  }
  const back = () => { points = false; if (step === 'way') box.close(); else if (step === 'pay') go('way'); else if (step === 'sure') go('pay'); else if (step === 'otp') go('card'); else if (step === 'fail') go('pay'); else go('pay', `${PAY[f.pay]}取消了，訂單還沒成立。`); };

  box.addEventListener('click', e => {
    const b = e.target.closest('[data-do],[data-to],[data-code]'); if (!b || busy) return; const d = b.dataset.do;
    if (b.dataset.to) go(b.dataset.to); else if (b.dataset.code) code(b.dataset.code); else if (d === 'back') back(); else if (d === 'leave') box.close(); else if (d === 'code') code(box.querySelector('[name=codeText]').value); else if (d === 'uncode') { f.code = ''; keep('codeText'); }
    else if (d === 'otp' || d === 'fail') go(d); else if (d === 'retry') go('card'); else if (d === 'ok') confirm(); else if (d === 'paid') { cart.next(order.no); changed(); draw(); } else if (d === 'orders') { const no = order.no; box.close(); orders(no); }
  });
  box.addEventListener('input', e => { const k = e.target.name; if (!(k in f) || e.target.type === 'radio' || e.target.tagName === 'SELECT') return; f[k] = e.target.value; if (e.target.getAttribute('aria-invalid') === 'true' && RULE[k]?.[0](f[k])) { e.target.removeAttribute('aria-invalid'); box.querySelector(`#e-${k}`).textContent = ''; } });
  box.addEventListener('change', e => {
    const t = e.target, k = t.name; if (t.type === 'checkbox') { points = t.checked; draw(true); box.querySelector('[type=checkbox]').focus({ preventScroll: true }); return; }
    if (t.type !== 'radio' && t.tagName !== 'SELECT') return; f[k] = t.value; if (k === 'city') { f.dist = Object.keys(S.area[f.city])[0]; } if (k === 'city' || k === 'dist') f.shop = ''; if (k !== 'time') keep(k, t.value);
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'codeText') { e.preventDefault(); code(e.target.value); } });
  box.addEventListener('submit', e => {
    e.preventDefault(); if (busy) return;
    if (step === 'way') { if (check(['addr', 'name', 'phone', 'mail'])) go('pay'); } else if (step === 'pay') { if (check(['code8', 'firm'])) go('sure'); } else if (['atm', 'cash'].includes(f.pay)) confirm(); else go(f.pay);
  });
  box.addEventListener('cancel', e => { if (busy) e.preventDefault(); else if (step !== 'way' && step !== 'done') { e.preventDefault(); back(); } });
  /* 手機的返回鍵：退一步，而不是離開網站 */
  const arm = () => { if (!guard) { history.pushState({ co: 1 }, ''); guard = true; } };
  addEventListener('popstate', () => { if (!guard) return; guard = false; if (!box.open) return; if (busy) arm(); else if (step === 'way' || step === 'done') box.close(); else { back(); arm(); } });
  box.addEventListener('close', () => { points = false; if (guard) { guard = false; history.back(); } });
  return {
    async open() { await ready; if (f.code && cart.coupon(f.code).error) f.code = ''; step = 'way'; notice = ''; draw(true); box.showModal(); arm(); draw(); },
    /* 別的分頁改了購物袋 */
    sync() { if (!box.open || busy || step === 'done') return; if (!cart.items.length) box.close(); else { if (f.code && cart.coupon(f.code).error) f.code = ''; if (!app[step]) draw(true); else go('sure', '購物袋剛剛有變動，請再看一次。'); } },
  };
}
