/* 換客戶時先改這裡：款式、價格、已預購件數、尺寸、底色。
   art 是圖案檔；tone 對應 style.css 的底色；had 是開站時已經有的件數。 */
window.SHOP = {
  need: 30,
  sizes: ['S', 'M', 'L', 'XL', '2XL'],
  chart: { S: [49, 67], M: [52, 70], L: [55, 73], XL: [58, 76], '2XL': [62, 79] },   // 平放胸寬、衣長（公分）
  cloth: '260 克純棉，白色，落肩寬版。三色水性墨手工網版印，每件的位置會差一點點。',
  tees: [
    { id: 'ride', name: '慢慢騎', price: 780, had: 21, tone: 'lilac', art: 'art/ride.svg?v=0a476e74', alt: '戴安全帽的黑狗騎著機車', say: '後面的車按喇叭也一樣。' },
    { id: 'truck', name: '等垃圾車', price: 780, had: 27, tone: 'orange', art: 'art/truck.svg?v=0a476e74', alt: '一隻貓提著兩袋垃圾站在路邊', say: '聽到音樂才出門就來不及了。' },
    { id: 'owl', name: '還沒睡', price: 780, had: 12, tone: 'pale', art: 'art/owl.svg?v=0a476e74', alt: '貓頭鷹半夜坐在店裡抱著一顆茶葉蛋', say: '凌晨三點，茶葉蛋剛入味。' },
    { id: 'bath', name: '下班了', price: 780, had: 29, tone: 'green', art: 'art/bath.svg?v=0a476e74', alt: '水牛頭上頂著毛巾泡在水桶裡', say: '今天的田明天再耕。' },
  ],
};
