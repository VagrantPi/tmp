/* 模擬行動支付：LINE Pay、街口支付、全支付的畫面。按「去 LINE Pay」才載入。
   不連線、不能輸入密碼或卡號。接真的金流時，把這一份換成導向各家的網址，回來後再成立預約。 */
import { WAYS } from './stay.js?v=64da60be';
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../pay.css' + new URL(import.meta.url).search, import.meta.url);
const ready = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css);
const sleep = t => new Promise(r => setTimeout(r, t));

export function createPay({ Y, money }) {
  const box = document.createElement('dialog'); box.setAttribute('aria-label', '模擬支付'); document.body.append(box);
  let o = null, points = false, step = '', end = null;
  const mine = () => Y.points[o.how], cut = () => points ? Math.min(mine()[1], o.total) : 0, rest = () => o.total - cut();
  const kv = (a, b) => `<p class="kv"><span>${a}</span><span>${b}</span></p>`, big = () => `<p class="kv big"><span>結帳金額</span><b>${money(rest())}</b></p>`;
  const face = '<b class="face" aria-hidden="true">院</b>', pts = () => `<label class="pt"><span>${mine()[0]}折抵<small>有 ${mine()[1]} 點可以用</small></span><input type="checkbox" role="switch"${points ? ' checked' : ''}></label>`;
  const X = t => `<button type="button" data-pay="back" aria-label="返回">${t}</button>`, go = (t, more = '') => `<div class="gopay"><button type="button" class="ok" data-pay="ok">${t}</button>${more}<button type="button" class="fail" data-pay="fail">示範：這次沒有成功</button></div>`;
  const app = {
    line: () => `<header>${X('‹')}<h2 tabindex="-1">LINE Pay</h2></header><section class="card shop">${face}<p>小院子寵物旅館<small>${o.item}</small></p></section><section class="card">${kv(o.name, money(o.total))}${pts()}${big()}</section><section class="card">${kv('付款方式', '示範錢包')}</section>${go(`確認 ${money(rest())}`)}`,
    jko: () => `<header><h2 tabindex="-1">街口支付</h2></header><div class="mid">${face}<p>小院子寵物旅館</p><small>結帳金額</small><p class="amt"><small>TWD</small>${rest().toLocaleString('en-US')}</p></div><div class="list">${kv('內容', o.item)}${kv(o.name, money(o.total))}${kv('付款方式', '示範帳戶')}${pts()}</div>${go('確認結帳', '<button type="button" class="no" data-pay="back">取消</button>')}`,
    px: () => `<header>${X('✕')}<p>全支付</p></header><div class="up"><h2 tabindex="-1">確認結帳資訊</h2>${kv('付款方式', '示範帳戶')}${kv('店家', '小院子寵物旅館')}${kv('內容', o.item)}${kv(o.name, money(o.total))}${pts()}${big()}${go('確認結帳')}</div>`,
  };
  function draw(focus) {
    box.className = 'wallet ' + o.how;
    box.innerHTML = `<p class="mock">模擬畫面，沒有連到${o.how === 'line' ? ' ' : ''}${WAYS[o.how]}</p>` + (step ? `<div class="wait${step === 'good' ? ' good' : ''}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path pathLength="1" d="M24 41L36 53L57 29"/></svg><h2 tabindex="-1" role="status">${step === 'good' ? '完成' : '處理中'}</h2><p>${WAYS[o.how]}</p></div>` : app[o.how]());
    if (focus) { box.scrollTop = 0; box.querySelector('h2').focus({ preventScroll: true }); }
  }
  function close(v) { const f = end; end = null; step = ''; if (box.open) box.close(); f?.(v); }
  box.addEventListener('change', e => { if (!e.target.matches('.pt input')) return; points = e.target.checked; draw(); box.querySelector('.pt input').focus(); });
  box.addEventListener('click', async e => {
    const d = e.target.closest('[data-pay]')?.dataset.pay; if (!d || step) return;
    if (d === 'back') close(null); else if (d === 'fail') close({ fail: true });
    else { step = 'wait'; draw(true); await sleep(900); const r = o.commit(cut()); if (r) { step = 'good'; draw(true); await sleep(650); } close({ ok: r }); }
  });
  /* 處理中不能關，免得以為沒成功又付一次 */
  box.addEventListener('cancel', e => { e.preventDefault(); if (!step) close(null); });
  return {
    get open() { return box.open; },
    back() { if (!step) close(null); },
    /* { how, name, item, total, commit(點數) }；回傳 null 是返回、{ fail } 是沒成功、{ ok } 是 commit 的結果 */
    async ask(x) { await ready; o = x; points = false; step = ''; draw(); box.showModal(); draw(true); return new Promise(r => { end = r; }); },
  };
}
