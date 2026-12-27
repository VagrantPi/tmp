/* 換客戶時先改這裡：商品、價格、顏色、照片、庫存、尺寸表、運費、門市、折扣碼。pair 是大圖下面搭配的三件。
   照片放 photos/，正方形，重點留在中間八成；各種大小由 tools/photos.py 產生。
   第一件商品的照片另外寫在 index.html 的 preload，換掉時要一起改。
   colors：[名稱, 色票, 照片名稱, 各尺寸庫存]，庫存 0 就是賣完。tone 是照片下面那塊的底色（style.css）。 */
(function () {
  const S5 = ['S', 'M', 'L', 'XL', '2XL'];
  const chart = (cols, rows) => ({ cols, rows: Object.fromEntries(S5.map((z, i) => [z, rows[i]])) });
  const tops = chart(['肩寬', '胸寬', '衣長'], [[46, 51, 66], [49, 54, 69], [52, 57, 72], [55, 60, 75], [58, 64, 78]]);
  const slim = chart(['肩寬', '胸寬', '衣長'], [[37, 43, 58], [39, 46, 60], [41, 49, 62], [43, 52, 64], [46, 56, 66]]);
  const long = chart(['肩寬', '胸寬', '衣長', '袖長'], [[50, 55, 65, 57], [52, 58, 68, 59], [54, 61, 71, 61], [57, 64, 74, 63], [60, 68, 77, 64]]);
  const over = chart(['肩寬', '胸寬', '衣長', '袖長'], [[48, 57, 84, 58], [50, 60, 87, 60], [52, 63, 90, 62], [54, 66, 93, 63], [57, 70, 95, 64]]);
  const legs = chart(['腰圍', '褲長'], [[66, 96], [71, 98], [76, 100], [82, 102], [88, 103]]);
  const cotton = '230 克棉質，洗過不太會變形。', wash = '冷水機洗，翻面晾。';
  window.SHOP = {
    free: 2000, ship: { seven: ['7-ELEVEN 取貨', 60], fami: ['全家取貨', 60], home: ['宅配到府', 100] }, max: 10,
    codes: { XIANGKOU100: { off: 100, min: 1000, say: '滿 1,000 元折 100 元' }, FREESHIP: { free: true, say: '免運費' } },
    // 門市都是虛構的；接真的物流時換成 7-ELEVEN、全家的門市地圖
    area: {
      台北市: { 大同區: ['巷尾門市', '騎樓門市', '早市門市'], 大安區: ['榕樹門市', '轉角門市'] },
      新北市: { 板橋區: ['河堤門市', '天橋門市'], 永和區: ['豆漿門市', '彎彎門市'] },
      台中市: { 西區: ['綠園門市', '老屋門市'], 北屯區: ['晨跑門市', '大樹門市'] },
      台南市: { 中西區: ['廟口門市', '窄巷門市'], 東區: ['芒果門市', '後站門市'] },
      高雄市: { 鹽埕區: ['港邊門市', '渡船門市'], 左營區: ['蓮花門市', '月台門市'] },
    },
    // 結帳時先填好的假資料
    demo: { name: '王小巷', phone: '0900000000', mail: 'demo@example.com', addr: '示範路 1 號 2 樓' },
    kinds: ['上衣', '外套', '褲子'],
    goods: [
      { id: 'ride', pair: ['jeans', 'shell', 'hoodie'], kind: '上衣', name: '慢慢騎 T 恤', price: 780, tone: 'lilac', say: '後面的車按喇叭也一樣。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['藍', '#4f5e77', 'ride-blue', [6, 9, 2, 5, 3]], ['綠', '#5b8465', 'ride-green', [4, 3, 5, 0, 1]]] },
      { id: 'shell', pair: ['stripe', 'jeans', 'daily'], kind: '外套', name: '巷口風大外套', price: 2280, tone: 'orange', say: '倒個垃圾也會起風，套一件就好。', cloth: '薄尼龍，有帽子，胸前一個拉鍊口袋。', wash: '冷水手洗，不要烘。', sizes: S5, chart: long, colors: [['藍黑', 'linear-gradient(#1583cf 50%,#14182b 50%)', 'shell', [2, 4, 6, 3, 0]]] },
      { id: 'jeans', pair: ['shirt', 'stripe', 'coat'], kind: '褲子', name: '高腰牛仔褲', price: 1680, tone: 'green', say: '口袋夠深，手可以一直插著。', cloth: '厚磅丹寧，高腰。皮帶是搭配用的，不含在內。', wash: '第一次先單獨洗，會掉一點色。', sizes: S5, chart: legs, colors: [['水洗藍', '#3f6673', 'jeans', [3, 7, 8, 4, 2]]] },
      { id: 'shirt', pair: ['wide', 'jeans', 'coat'], kind: '上衣', name: '皺皺白襯衫', price: 1280, tone: 'pink', say: '要去收掛號，至少有領子。', cloth: '泡泡布，本來就皺，不用燙。', wash, sizes: S5, chart: tops, colors: [['白', '#f4f4f6', 'shirt', [4, 6, 3, 0, 2]]] },
      { id: 'daily', pair: ['wide', 'shell', 'jeans'], kind: '上衣', name: '天天穿 T 恤', price: 580, tone: 'pale', say: '一個顏色穿一天，禮拜六日再說。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['藍綠', '#388176', 'tee-teal', [8, 9, 9, 6, 4]], ['紫', '#67557d', 'tee-purple', [3, 4, 2, 1, 0]], ['藍', '#4f5e77', 'tee-blue', [5, 8, 7, 4, 2]], ['綠', '#617d60', 'tee-green', [2, 5, 3, 2, 1]], ['灰', '#5c6b69', 'tee-gray', [6, 7, 0, 3, 2]]] },
      { id: 'wide', pair: ['stripe', 'shirt', 'coat'], kind: '褲子', name: '綁帶寬褲', price: 1480, tone: 'green', say: '蹲下去撿零錢也不緊。', cloth: '垂墜的薄布，腰帶可以綁蝴蝶結。', wash, sizes: S5, chart: legs, colors: [['橄欖綠', '#6f6a54', 'wide', [2, 2, 5, 3, 1]]] },
      { id: 'ringer', pair: ['jeans', 'wide', 'shell'], kind: '上衣', name: '三色滾邊 T 恤', price: 780, tone: 'orange', say: '左手右手，顏色不一樣。', cloth: '棉質，胸前一個小口袋，領口和兩邊袖口各一個顏色。', wash, sizes: S5, chart: slim, colors: [['白', '#ffffff', 'ringer-white', [4, 7, 5, 3, 2]], ['紅', '#f41b2c', 'ringer-red', [2, 6, 4, 0, 1]]] },
      { id: 'truck', pair: ['jeans', 'hoodie', 'shell'], kind: '上衣', name: '等垃圾車 T 恤', price: 780, tone: 'lilac', say: '聽到音樂才出門就來不及了。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['灰', '#5c6b69', 'truck-gray', [5, 8, 6, 4, 2]], ['綠', '#617d60', 'truck-green', [3, 1, 4, 2, 0]]] },
      { id: 'coat', pair: ['hoodie', 'jeans', 'stripe'], kind: '外套', name: '長版外套', price: 2980, tone: 'green', say: '裡面穿睡衣也看不出來。', cloth: '厚織棉麻，寬鬆版型，有大口袋。', wash: '送洗，或冷水手洗後平放晾乾。', sizes: S5, chart: over, colors: [['米', '#cdb996', 'coat', [1, 3, 3, 2, 0]]] },
      { id: 'stripe', pair: ['wide', 'jeans', 'shell'], kind: '上衣', name: '條紋 T 恤', price: 680, tone: 'pink', say: '站在斑馬線上要小心。', cloth: '棉質，黑白橫條，圓領。', wash, sizes: S5, chart: slim, colors: [['黑白', 'repeating-linear-gradient(#111 0 5px,#fff 5px 10px)', 'stripe', [5, 6, 2, 4, 1]]] },
      { id: 'owl', pair: ['hoodie', 'wide', 'shell'], kind: '上衣', name: '還沒睡 T 恤', price: 780, tone: 'pale', say: '凌晨三點，茶葉蛋剛入味。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['紫', '#73597a', 'owl-purple', [4, 7, 5, 3, 2]], ['藍', '#43597c', 'owl-blue', [2, 2, 1, 1, 0]]] },
      { id: 'hoodie', pair: ['jeans', 'coat', 'owl'], kind: '上衣', name: '宵夜連帽衣', price: 1580, tone: 'orange', say: '晚上十點，頭髮沒洗也能出門。', cloth: '380 克刷毛棉，前面有大口袋。', wash, sizes: S5, chart: long, colors: [['淺灰', '#d3d3d8', 'hoodie', [2, 6, 4, 3, 1]]] },
    ],
  };
})();
