/* 把客人選的內容排成一段文字，帶進 LINE。LINE 只會填在輸入框，要客人自己按傳送；圖片不能由網站代放。 */
import { FINGER, price, short, write } from './hand.js?v=eff60f45';
export const chat = (S, text) => `https://line.me/R/oaMessage/${encodeURIComponent(S.line)}/?${encodeURIComponent(text)}`;
export const friend = S => `https://line.me/R/ti/p/${encodeURIComponent(S.line)}`;
export const nt = n => `NT$${n.toLocaleString('en-US')}`;
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim(), rows = a => a.filter(Boolean).join('\n'), day = d => { const [, m, n] = d.split('-').map(Number); return `${m}/${n}（${'日一二三四五六'[new Date(d + 'T12:00').getDay()]}）`; };
const link = (url, h) => `${url.split(/[?#]/)[0]}?h=${write(h)}`;
export const handText = (S, h) => rows([0, 5].map(a => h.slice(a, a + 5).map((id, i) => `${FINGER[a + i].slice(2)} ${short(S, id)}`).join('、')).map((t, i) => `${i ? '右手' : '左手'}：${t}`));
export const quoteText = (S, h) => { const p = price(S, h); return p.total ? `網站參考價：${nt(p.total)}（${p.why}${p.bears ? `，含立體熊 ${p.bears} 指` : ''}，不含卸甲）` : `價錢想請你報價（${p.ask || p.why}${p.tbd && p.bears ? `，含立體熊 ${p.bears} 指` : ''}）`; };

export const asHand = (S, h, url) => rows(['你好，我在網站配了一手：', handText(S, h), quoteText(S, h), !S.open && '等開放預約後想做這組。', `看樣子：${link(url, h)}`]);
export const asNotice = S => `你好，桃園開放預約時請通知我，謝謝！`;
export const asBook = (S, f, h, url) => rows(['你好，我想預約：', ...f.times.filter(t => t.date).map((t, i) => `第 ${i + 1} 順位：${day(t.date)}${t.part}`), `卸甲：${f.off === 'yes' ? '要' : '不用'}`, ...(f.style === 'hand' ? ['款式：網站上配好的這手', handText(S, h), quoteText(S, h), `看樣子：${link(url, h)}`] : [f.style === 'own' ? '款式：我自己帶圖，等一下傳給你' : '款式：想先討論']), clean(f.note) && `備註：${clean(f.note)}`]);
export const asAsk = (S, f) => rows(['你好，我想詢問客製款式：', f.work && `參考作品：${f.work}`, `主題：${f.theme}`, `想畫：${f.count}`, `指甲長度：${f.length}`, f.date && `希望日期：${day(f.date)}`, clean(f.note) && `說明：${clean(f.note)}`, '參考圖我等一下直接傳在這裡。']);

/* 穿戴甲：價錢、運費有一個還沒定，就不算總價 */
export const orderSum = (S, f) => { const it = S.press.items.find(i => i.id === f.item), fee = S.press.ship[f.ship][1]; return { price: it.price, fee, total: it.price == null || fee == null ? null : it.price + fee }; };
export const sizeText = f => f.fit === 'mm' ? `左手（小指到拇指）${f.mm.slice(0, 5).join('、')}；右手（拇指到小指）${f.mm.slice(5).join('、')}，單位 mm` : f.fit;
export const asOrder = (S, f, h, url) => { const it = S.press.items.find(i => i.id === f.item), s = orderSum(S, f); return rows(['你好，我想訂穿戴甲：', `款式：${it.name}`, handText(S, h), `看樣子：${link(url, h)}`, `尺寸：${sizeText(f)}`, `長度：${f.length}`, `寄送：${S.press.ship[f.ship][0]}`, `收件人：${clean(f.name)}`, `手機：${clean(f.phone)}`, `${f.ship === 'store' ? '門市' : '地址'}：${clean(f.place)}`, s.total == null ? '價錢和運費請你確認後告訴我。' : `總共：${nt(s.total)}（含運費 ${nt(s.fee)}）`, clean(f.note) && `備註：${clean(f.note)}`]); };

/* 欄位檢查：回傳錯誤說明，沒錯回空字串 */
export const CHECK = {
  name: v => clean(v).length > 1 ? '' : '請填收件人的名字，至少兩個字',
  phone: v => /^09\d{8}$/.test(String(v).replace(/[-\s]/g, '')) ? '' : '手機要 09 開頭，共 10 碼',
  store: v => clean(v).length > 2 ? '' : '請填超商品牌和門市名稱', home: v => clean(v).length > 7 ? '' : '請填完整地址',
  mm: v => v.every(x => +x >= 5 && +x <= 25) ? '' : '十指都要填，寬度通常在 5 到 25 mm 之間',
  times: (t, today) => { const d = t.filter(x => x.date); return !t[0].date ? '至少選一個日期' : d.some(x => x.date <= today) ? '請選明天以後的日期' : new Set(d.map(x => x.date + x.part)).size < d.length ? '有兩個時間一樣，換一個吧' : ''; },
};
