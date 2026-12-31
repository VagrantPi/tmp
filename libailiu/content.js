/* 換店家時先改這裡：店名、原料、商品和配方、優惠、收款方式、常去的市集、照片來源都在這一份。
   商品的名稱、價格、配方和原料之後可以在後台改，這裡是一開始的樣子。
   照片放在 photos/商品代號.webp，正方形。 */
window.SHOP = {
  name: '禮拜六出爐',
  units: ['g', 'ml', '顆', '個'],
  // 原料。unit 是用量的單位，pack 一包有多少，by 怎麼算一包，price 一包多少錢，full 罐子裝滿是多少，color 罐子裡的顏色
  mats: [
    { id: 'flour', name: '麵粉', unit: 'g', pack: 1000, by: '包', price: 58, full: 4000, color: '#f0dcb8' },
    { id: 'butter', name: '奶油', unit: 'g', pack: 454, by: '條', price: 320, full: 2400, color: '#ffd95e' },
    { id: 'egg', name: '雞蛋', unit: '顆', pack: 10, by: '盒', price: 95, full: 50, color: '#e9b48a' },
    { id: 'sugar', name: '砂糖', unit: 'g', pack: 1000, by: '包', price: 45, full: 3500, color: '#e9e2da' },
    { id: 'choco', name: '巧克力', unit: 'g', pack: 1000, by: '包', price: 620, full: 1600, color: '#5a2b1b' },
    { id: 'cheese', name: '奶油乳酪', unit: 'g', pack: 1000, by: '盒', price: 420, full: 2000, color: '#fff0c2' },
    { id: 'cream', name: '鮮奶油', unit: 'ml', pack: 500, by: '瓶', price: 150, full: 1200, color: '#f7e6cf' },
    { id: 'milk', name: '牛奶', unit: 'ml', pack: 930, by: '瓶', price: 95, full: 1400, color: '#dfe9ef' },
    { id: 'almond', name: '杏仁粉', unit: 'g', pack: 500, by: '包', price: 390, full: 800, color: '#e6c795' },
    { id: 'lemon', name: '檸檬', unit: '顆', pack: 6, by: '袋', price: 72, full: 20, color: '#f4d92f' },
    { id: 'berry', name: '莓果', unit: 'g', pack: 500, by: '包', price: 170, full: 700, color: '#c4304c' },
    { id: 'box', name: '包裝盒', unit: '個', pack: 100, by: '疊', price: 600, full: 300, color: '#e8d3b8' },
  ],
  // price 售價、days 從烤好那天算起可以賣幾天（1 是只能當天賣）、pack 還沒有銷售紀錄時建議帶幾個
  // batch 一次做幾個、uses 做一次用多少原料；成本從這裡算。沒有配方的商品改填 cost，一個多少錢
  goods: [
    { id: 'cinnamon', name: '肉桂捲', price: 120, days: 2, pack: 16, batch: 8, uses: { flour: 500, butter: 170, egg: 2, sugar: 180, milk: 240, cheese: 150, box: 8 } },
    { id: 'lemontart', name: '檸檬塔', price: 130, days: 2, pack: 12, batch: 8, uses: { flour: 220, butter: 240, egg: 6, sugar: 220, almond: 40, lemon: 4, box: 8 } },
    { id: 'basque', name: '巴斯克蛋糕', price: 140, days: 4, pack: 10, batch: 8, uses: { cheese: 600, cream: 300, egg: 4, sugar: 150, flour: 15, box: 8 } },
    { id: 'brownie', name: '布朗尼', price: 90, days: 5, pack: 18, batch: 12, uses: { choco: 240, butter: 160, egg: 4, sugar: 220, flour: 110, box: 12 } },
    { id: 'scone', name: '司康', price: 70, days: 2, pack: 20, batch: 10, uses: { flour: 450, butter: 120, egg: 1, sugar: 60, milk: 150, cream: 80, box: 10 } },
    { id: 'madeleine', name: '瑪德蓮', price: 60, days: 5, pack: 24, batch: 16, uses: { flour: 180, butter: 180, egg: 4, sugar: 150, lemon: 1, box: 16 } },
    { id: 'cookie', name: '巧克力餅乾', price: 60, days: 14, pack: 30, batch: 20, uses: { flour: 340, butter: 200, egg: 2, sugar: 230, choco: 180, box: 20 } },
    { id: 'macaron', name: '莓果馬卡龍', price: 60, days: 7, pack: 30, batch: 18, uses: { almond: 150, sugar: 280, egg: 3, butter: 110, berry: 90, box: 18 } },
    { id: 'pound', name: '檸檬磅蛋糕', price: 80, days: 7, pack: 14, batch: 10, uses: { flour: 240, butter: 220, egg: 4, sugar: 220, lemon: 2, box: 10 } },
  ],
  // 可以選的配色，第一個是平常用的：代號、名字、選的時候放哪個商品的照片。顏色在 style.css 最上面
  themes: [['cocoa', '巧克力', 'brownie'], ['berry', '莓果奶油', 'macaron'], ['milk', '草莓牛奶', 'cinnamon']],
  // 結帳時自動算的優惠：這幾樣任選 n 個，折 off 元；買兩倍就折兩次
  deal: { name: '小點任選 6 個折 50', of: ['madeleine', 'cookie', 'macaron'], n: 6, off: 50 },
  ways: ['現金', 'LINE Pay', '街口支付'],
  float: 2000,   // 平常帶多少零錢出門
  low: 4,        // 攤位上剩幾個以內要提醒
  // 常去的市集。fee 是一天的攤租，days 是通常星期幾去（0 是星期日）
  places: [
    { name: '林蔭道市集', fee: 1200, days: [6] },
    { name: '舊倉庫市集', fee: 1500, days: [0] },
    { name: '午休快閃攤', fee: 500, days: [1, 2, 3, 4, 5] },
  ],
  // 照片都裁成正方形；換照片時記得一起改
  credits: [
    ['肉桂捲', 'donaldglen', 'CC BY 2.0', 'https://www.flickr.com/photos/98562442@N00/459259199'],
    ['檸檬塔', 'claralieu', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Bread_Fairy-_Lemon_Tarts_04.jpg'],
    ['巴斯克蛋糕', 'sarahstierch', 'CC BY 2.0', 'https://www.flickr.com/photos/7633518@N08/52309764559'],
    ['布朗尼', 'ella.o', 'CC BY 2.0', 'https://www.flickr.com/photos/155807330@N05/43110731564'],
    ['司康', 'fred_v', 'CC BY 2.0', 'https://www.flickr.com/photos/8514720@N04/6862029495'],
    ['瑪德蓮', 'ultrakml', 'CC BY 2.0', 'https://www.flickr.com/photos/34948727@N00/15226193054'],
    ['巧克力餅乾', 'grongar', 'CC BY 2.0', 'https://www.flickr.com/photos/70757891@N00/7133349441'],
    ['莓果馬卡龍', 'Prayitno', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Baby_Macaroons_(18588109581).jpg'],
    ['檸檬磅蛋糕', 'MOs810', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Babka_pozna%C5%84ska.jpg'],
  ],
  licenses: { 'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/' },
};
