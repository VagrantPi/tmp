/* 換客戶時先改這裡：商品、價格、顏色、庫存、尺寸表、運費。
   type 對應 js/garments.js 的圖形；tone 是那一格的底色（style.css）。
   colors：[名稱, 布料色, 車線色, 配色, 各尺寸庫存]，庫存 0 就是賣完。 */
(function () {
  const W = '#ffffff', G = '#07432C', O = '#FF4B1F', V = '#B9A5FF', Y = '#FFD84D', K = '#FFB7D5';
  const S5 = ['S', 'M', 'L', 'XL', '2XL'], ONE = ['單一尺寸'];
  const tops = { cols: ['胸寬', '衣長'], rows: { S: [51, 66], M: [54, 69], L: [57, 72], XL: [60, 75], '2XL': [64, 78] } };
  const long = { cols: ['胸寬', '衣長', '袖長'], rows: { S: [55, 65, 57], M: [58, 68, 59], L: [61, 71, 61], XL: [64, 74, 63], '2XL': [68, 77, 64] } };
  const legs = { cols: ['腰圍', '褲長'], rows: { S: [70, 98], M: [75, 100], L: [80, 102], XL: [86, 104], '2XL': [92, 105] } };
  const knee = { cols: ['腰圍', '褲長'], rows: { S: [68, 46], M: [73, 48], L: [78, 50], XL: [84, 52], '2XL': [90, 53] } };
  const cotton = '230 克純棉，洗過不太會變形。', wash = '冷水機洗，翻面晾。';
  window.SHOP = {
    free: 2000, ship: { store: ['超商取貨', 60], home: ['宅配到府', 100] }, max: 10,
    kinds: ['上衣', '褲子', '外套', '配件'],
    goods: [
      { id: 'ride', kind: '上衣', type: 'tee', name: '慢慢騎 T 恤', price: 780, tone: 'lilac', art: 'art/ride.svg?v=2bd8ef9e', say: '後面的車按喇叭也一樣。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['白', W, V, O, [6, 9, 2, 5, 3]], ['奶油黃', Y, G, G, [4, 3, 5, 0, 1]]] },
      { id: 'coach', kind: '外套', type: 'jacket', name: '教練外套', price: 2280, tone: 'orange', say: '巷口風大，套一件就好。', cloth: '尼龍平織，擋風、防小雨，內裡是網布。', wash: '冷水手洗，不要烘。', sizes: S5, chart: long, colors: [['墨綠', G, V, V, [2, 4, 6, 3, 0]], ['淡紫', V, G, G, [1, 3, 3, 2, 2]]] },
      { id: 'wide', kind: '褲子', type: 'pants', name: '寬版長褲', price: 1480, tone: 'pink', say: '蹲下去撿零錢也不緊。', cloth: '棉質斜紋布，褲管寬、腰後有鬆緊。', wash, sizes: S5, chart: legs, colors: [['墨綠', G, K, G, [3, 7, 8, 4, 2]], ['白', W, G, W, [2, 2, 0, 3, 1]]] },
      { id: 'cap', kind: '配件', type: 'cap', name: '巷口帽', price: 680, tone: 'green', say: '沒洗頭的日子。', cloth: '純棉斜紋布，頭圍 55 到 61 公分，後面可以調。', wash: '用手搓一搓，陰乾。', sizes: ONE, colors: [['橘紅', O, W, W, [9]], ['淡紫', V, G, O, [2]]] },
      { id: 'shirt', kind: '上衣', type: 'shirt', name: '短袖襯衫', price: 1280, tone: 'pale', say: '要去收掛號，至少有領子。', cloth: '棉麻混紡，不用燙。', wash, sizes: S5, chart: tops, colors: [['橘紅', O, W, O, [2, 5, 5, 3, 1]], ['白', W, G, W, [4, 6, 3, 0, 2]]] },
      { id: 'truck', kind: '上衣', type: 'tee', name: '等垃圾車 T 恤', price: 780, tone: 'green', art: 'art/truck.svg?v=2bd8ef9e', say: '聽到音樂才出門就來不及了。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['白', W, G, O, [5, 8, 6, 4, 2]], ['粉紅', K, G, O, [3, 1, 4, 2, 0]]] },
      { id: 'shorts', kind: '褲子', type: 'shorts', name: '抽繩短褲', price: 980, tone: 'lilac', say: '家裡到便利商店的距離。', cloth: '純棉毛圈布，兩側有深口袋。', wash, sizes: S5, chart: knee, colors: [['橘紅', O, W, O, [3, 5, 6, 2, 2]], ['墨綠', G, V, G, [0, 4, 5, 3, 1]]] },
      { id: 'sweat', kind: '上衣', type: 'sweat', name: '巷口大學 T', price: 1380, tone: 'orange', say: '晚上十點，出去買個宵夜。', cloth: '380 克刷毛棉，領口和袖口是羅紋。', wash, sizes: S5, chart: long, colors: [['淡紫', V, G, G, [2, 6, 4, 3, 1]], ['白', W, V, G, [3, 3, 2, 0, 0]]] },
      { id: 'owl', kind: '上衣', type: 'tee', name: '還沒睡 T 恤', price: 780, tone: 'pink', art: 'art/owl.svg?v=2bd8ef9e', say: '凌晨三點，茶葉蛋剛入味。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['白', W, K, O, [4, 7, 5, 3, 2]], ['奶油黃', Y, G, O, [2, 2, 1, 1, 0]]] },
      { id: 'tote', kind: '配件', type: 'tote', name: '巷口袋', price: 480, tone: 'green', say: '裝得下兩顆高麗菜。', cloth: '12 安帆布，寬 38、高 40 公分。', wash: '冷水手洗，會微微縮水。', sizes: ONE, colors: [['白', W, G, O, [12]], ['奶油黃', Y, G, G, [3]]] },
      { id: 'bath', kind: '上衣', type: 'tee', name: '下班了 T 恤', price: 780, tone: 'pale', art: 'art/bath.svg?v=2bd8ef9e', say: '今天的田明天再耕。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['白', W, V, O, [6, 5, 2, 4, 1]]] },
      { id: 'pocket', kind: '上衣', type: 'pocket', name: '口袋 T 恤', price: 680, tone: 'lilac', say: '放得下一張發票。', cloth: cotton, wash, sizes: S5, chart: tops, colors: [['白', W, G, W, [8, 9, 9, 6, 4]], ['墨綠', G, V, G, [3, 4, 2, 1, 0]], ['奶油黃', Y, G, Y, [2, 5, 3, 2, 1]]] },
    ],
  };
})();
