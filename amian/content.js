/* 換客戶時先改這裡：品項、尺寸、花色、進貨價、廠商、平台匯出檔的欄位名稱都在這一份。
   貨號由「品項-尺寸-花色」組成，例如 BD-D-PE 是雙人的大紅牡丹床包組；沒有尺寸的就是 PC-PE。
   花色的圖樣畫在 style.css 的 .f-名稱。 */
window.SHOP = {
  name: '阿綿寢具', tel: '0900-000-100',
  sizes: { S: '單人', D: '雙人', Q: '加大', L: '低枕', M: '中枕', H: '高枕' },
  cloth: { PE: '大紅牡丹', SE: '青海波', GI: '綠格子', ST: '芥黃條紋', DO: '水玉點點', HA: '霧灰素面', CO: '純白' },
  // price 售價、cost 進價、low 低於幾件要補；依尺寸不同就寫成一組。words 是平台商品名稱裡會出現的字
  goods: {
    BD: { name: '床包組', words: ['床包'], sizes: ['S', 'D', 'Q'], cloth: ['PE', 'SE', 'GI', 'ST', 'DO', 'HA'], price: { S: 1280, D: 1580, Q: 1780 }, cost: { S: 620, D: 760, Q: 860 }, low: { S: 3, D: 5, Q: 4 }, from: 'loom' },
    QL: { name: '涼被', words: ['涼被'], sizes: ['S', 'D'], cloth: ['PE', 'SE', 'GI', 'HA'], price: { S: 890, D: 1190 }, cost: { S: 410, D: 560 }, low: { S: 3, D: 3 }, from: 'loom' },
    PC: { name: '枕套', words: ['枕套', '枕頭套'], sizes: [], cloth: ['PE', 'SE', 'GI', 'ST', 'DO', 'HA'], price: 320, cost: 130, low: 5, from: 'loom' },
    DV: { name: '冬被', words: ['冬被', '羽絲絨被'], sizes: ['S', 'D'], cloth: ['CO'], price: { S: 2280, D: 2880 }, cost: { S: 1080, D: 1380 }, low: { S: 3, D: 4 }, from: 'fill' },
    PD: { name: '保潔墊', words: ['保潔墊'], sizes: ['S', 'D', 'Q'], cloth: ['CO'], price: { S: 590, D: 790, Q: 890 }, cost: { S: 240, D: 330, Q: 380 }, low: { S: 3, D: 4, Q: 3 }, from: 'fill' },
    PL: { name: '乳膠枕', words: ['乳膠枕'], sizes: ['L', 'M', 'H'], cloth: ['CO'], price: 1380, cost: 640, low: 4, from: 'fill' },
  },
  // 商品名稱同時出現兩種品項時，先認前面的：「床包式保潔墊」是保潔墊，「床包組含枕套」是床包組
  match: ['PD', 'BD', 'QL', 'DV', 'PL', 'PC'],
  // days 下單後幾天到、pack 一箱幾件
  vendors: { loom: { name: '阿春織布廠', days: 5, pack: 6 }, fill: { name: '松柏被胎行', days: 3, pack: 4 } },
  // 報價和訂單買幾件以上打幾折，多的放前面；ways 是怎麼付錢；terms 是出貨後幾天內付
  bulk: [[30, 0.8], [10, 0.9]], ways: ['現金', '轉帳', '支票'], terms: { 0: '當場收', 14: '14 天內', 30: '30 天內' },
  // 平台匯出檔的欄位：左邊是系統用的名字，右邊是各平台可能的寫法
  columns: {
    ref: ['訂單編號', '訂單號碼', '訂單序號', '單號'], at: ['訂單日期', '訂單成立日期', '下單時間', '下單日期', '日期'], name: ['收件人', '收件人姓名', '收件者', '買家', '姓名', '客戶'],
    code: ['貨號', '商品貨號', '商品編號', '商品選項貨號', 'sku'], item: ['商品名稱', '品名', '商品'], spec: ['規格', '商品規格', '商品選項', '選項', '款式'],
    q: ['數量', '件數'], price: ['單價', '售價', '活動價', '價格'], note: ['備註', '買家備註', '留言'],
  },
};
