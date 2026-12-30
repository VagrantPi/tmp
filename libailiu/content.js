/* 換店家時先改這裡：店名、商品、優惠、收款方式、常去的市集、照片來源都在這一份。
   商品的名稱、價格、成本之後可以在後台改，這裡是一開始的樣子。
   照片放在 photos/商品代號.webp，正方形。 */
window.SHOP = {
  name: '禮拜六出爐',
  // price 售價、cost 一個的材料和包裝成本、days 從烤好那天算起可以賣幾天（1 是只能當天賣）、pack 還沒有銷售紀錄時建議帶幾個
  goods: [
    { id: 'cinnamon', name: '肉桂捲', price: 120, cost: 38, days: 2, pack: 16 },
    { id: 'lemontart', name: '檸檬塔', price: 130, cost: 46, days: 2, pack: 12 },
    { id: 'basque', name: '巴斯克蛋糕', price: 140, cost: 52, days: 4, pack: 10 },
    { id: 'brownie', name: '布朗尼', price: 90, cost: 30, days: 5, pack: 18 },
    { id: 'scone', name: '司康', price: 70, cost: 20, days: 2, pack: 20 },
    { id: 'madeleine', name: '瑪德蓮', price: 60, cost: 16, days: 5, pack: 24 },
    { id: 'cookie', name: '巧克力餅乾', price: 60, cost: 17, days: 14, pack: 30 },
    { id: 'macaron', name: '莓果馬卡龍', price: 60, cost: 22, days: 7, pack: 30 },
    { id: 'pound', name: '檸檬磅蛋糕', price: 80, cost: 24, days: 7, pack: 14 },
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
