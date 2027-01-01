/* 首畫面的樣板。瀏覽器和 tools/build.mjs 都會用到，所以只產生文字，不碰畫面。 */
import { FINGER, nameOf, price, tipsOf } from './hand.js?v=4290fcad';
export const nt = n => `NT$${n == null ? '???' : n.toLocaleString('en-US')}`;
const TALL = [84, 94, 100, 95, 80], LONG = [68, 88, 100, 89, 60];       // 手機、電腦上五指的高度
export function createView(S, src) {                                     // src(id) 回圖的網址；沒給就只放簡圖
  const ALL = [...Object.keys(S.sets).flatMap(k => tipsOf(S, k)), ...Object.keys(S.plain)], todo = t => S.draft ? `<span class="todo">待確認${t ? `：${t}` : ''}</span>` : '';
  /* 一片甲：底下是一張小圖裡切出來的簡圖，清楚的載好就蓋上去；載不到也還看得出款式 */
  const nail = (id, lazy) => `<span class="nail${id === 'bear' ? ' bear' : ''}" style="--i:${ALL.indexOf(id)}">${src ? `<img src="${src(id)}" width="180" height="252" alt="" decoding="async"${lazy ? ' loading="lazy"' : ''}>` : ''}</span>`;
  const chip = (id, more = '') => `<button type="button" class="chip" data-id="${id}" aria-label="${nameOf(S, id)}${more && `，${more}`}">${nail(id)}<b>${nameOf(S, id).split('・').pop()}${more && `<br>${more}`}</b></button>`, five = ids => `<div class="five">${ids}</div>`;
  return {
    todo, nail,
    hands: h => [0, 5].map(a => `<div class="hand">${h.slice(a, a + 5).map((id, i) => `<button type="button" class="fg" data-at="${a + i}" style="--s:${TALL[a ? 4 - i : i]}%;--t:calc(${LONG[a ? 4 - i : i]}% - 10px)">${nail(id)}</button>`).join('')}</div>`).join(''),
    hint: (h, at) => `正在換：${FINGER[at]}（${nameOf(S, h[at])}）`,
    cost: h => { const p = price(S, h); return p.total || p.tbd ? `<b>${nt(p.total)} <small>參考價</small></b><span>${p.why}${p.bears ? `，含立體熊 ${p.bears} 指` : ''}</span> ${todo()}` : `<b>用 LINE 報價</b><span>${p.ask}${p.tip ? `。${p.tip}` : ''}</span>`; },
    tray: tab => {
      if (tab === 'p') return `<p class="hd">顏色是示意，實際可以再挑。</p>${five(Object.keys(S.plain).map(i => chip(i)).join(''))}`;
      const ids = tipsOf(S, tab); let out = '';
      for (let i = 0; i < ids.length; i += 5) { const set = ids[i] in S.price.rows, cost = S.price.rows[ids[i]]; out += `<div class="hd"><span>${set ? `整組 ${nt(cost)} ${todo()}` : ''}</span><button type="button" data-row="${ids[i]}">這排套用到兩手</button></div>${five(ids.slice(i, i + 5).map(x => chip(x)).join(''))}`; }
      return out + (S.sets[tab].priced ? five(chip('bear', `加 ${S.price.bear ?? '???'} 元`)) : '');
    },
    tabs: on => [...Object.entries(S.sets).map(([k, s]) => [k, s.name]), ['p', '單色貓眼']].map(([v, t]) => `<label><input type="radio" name="tab" value="${v}"${v === on ? ' checked' : ''}><span>${t}</span></label>`).join(''),
  };
}
