/* 網站上所有會變的東西都在這裡：開關、價錢、款式、作品、文字。改完存檔就好，不用動其他檔案。 */
export const SHOP = {
  draft: true,      // true：顯示「預覽版」提醒和還沒確認的註記。全部確認好再改成 false
  open: false,      // true：開放預約；false：暫停預約（現在搬家中）
  name: 'Polkadot97 Nail', line: '@127cpygk', ig: 'polkadot97_nail',
  status: '搬家回桃園中，暫時不開放預約',
  place: '',        // 待確認：開放後的地點，例如「桃園區，近某某站」。空白就不顯示
  hours: ['上午', '下午', '晚上'],                    // 待確認：可以約的時段

  /* 甲片系列。priced 是「任選」價目適用的系列：目前貼文只寫給海灘款 */
  sets: {
    a: { name: '海灘', priced: true, tips: ['藍玫瑰金邊', '海浪', '星砂', '藍玫瑰', '潮汐', '晚霞', '金框', '貝殼光', '金石', '細沙', '小白菊', '銀星星', '小花', '碎貝金線', '白貝'] },
    b: { name: '花花', priced: false, tips: ['紅底花', '星星泡泡', '粉線條', '紅花二', '滿版星星', '灰紫花', '奶茶亮片', '灰花', '灰紫大花', '奶茶雲', '紅花束', '小白花', '玫瑰泡泡', '白花二', '玫瑰光'] },
    c: { name: '小熊', priced: false, tips: ['小熊愛心', '格紋', '蝴蝶結熊熊', '小熊花花', '格紋二'] },
  },
  plain: { p1: '牛奶白', p2: '奶茶', p3: '豆沙粉', p4: '霧藍', p5: '霧綠', p6: '磚紅', e1: '粉貓眼', e2: '藍貓眼', e3: '紫貓眼', e4: '奶茶貓眼' },
  bear: '立體熊熊',

  /* 價目。null 會顯示「???」，填數字就會自動算。pick 有任何一個數字，才會開始顯示價錢 */
  price: {
    pick: { 5: null, 6: null, 10: null },             // 海灘款手繪幾指：價錢，其餘手指是單色或貓眼
    same: null,                                       // 挑 5 款，兩手一樣
    bear: null,                                       // 立體熊每一指另加
    rows: { b1: null, b6: null, b11: null },          // 整組：從哪一片開始的 5 片
  },
  first: 'p4-a2-a4-a3-p1-p1-a12-bear-p4-a9',          // 一打開先配好的樣子：左手小指到拇指、右手拇指到小指

  before: [
    ['包含', '基本保養、建構增厚'], ['不包含', '卸甲。有舊的凝膠請先說一聲'],
    ['要多久', '大約 2.5 到 3 小時'], ['可以改嗎', '顏色和細節都能討論。海灘款的色調固定，只能微調'],
  ],

  works: [
    { id: 'DWmFPYdESgq', kind: 'tip', name: '海灘', say: '海浪、星砂、貝殼，15 片自由搭。', hand: 1 },
    { id: 'DWX0XEhEQc7', kind: 'fan', name: '跟娃娃一起拍', say: '朋友自己畫的設計圖，還帶了娃娃來。' },
    { id: 'DV8BDe_EdmV', kind: 'cat', name: '櫻花貓眼', say: '粉色貓眼，幾指畫上櫻花。' },
    { id: 'DWZM29Rkc2i', kind: 'tip', name: '色鉛筆小熊', say: '像用色鉛筆畫的，也能畫別的動物。', hand: 1 },
    { id: 'DZaNsRGkuhT', kind: 'cat', name: '藍綠漸層', say: '朋友指定的款式，拇指是手繪。' },
    { id: 'DV8BxzUETzn', kind: 'draw', name: '生日派對', say: '客人帶了很多圖案，調過色調就很和諧。' },
    { id: 'DVaX0hLkaF5', kind: 'tip', name: '花花三款', say: '紅底大花、灰紫花、小白花。', hand: 1 },
    { id: 'DWX15OeEWKe', kind: 'fan', name: '帶去音樂祭', say: '朋友自己畫設計圖，衣服也有搭配。' },
    { id: 'DV8BKI6kWAH', kind: 'cat', name: '紫色蝴蝶結', say: '深紫貓眼，配白色線條蝴蝶結。' },
    { id: 'DVGiciLkTZ9', kind: 'draw', name: '超短短甲', say: '客人帶圖來，再一起修改。' },
    { id: 'DWX0k25Ed0b', kind: 'cat', name: '粉色貓眼', say: '粉色貓眼，加線條和亮片。' },
    { id: 'DV8ApVvEUY5', kind: 'fan', name: '動漫手繪', say: '朋友委託，連草圖都畫好了。' },
  ],
  kinds: { all: '全部', draw: '手繪', fan: '動漫追星', cat: '貓眼漸層', tip: '甲片款' },
  themes: ['動漫、追星', '寵物', '生日、節日', '花草', '其他'],
  lengths: ['短', '中', '長'],

  /* 穿戴甲。price、fee 是 null 就顯示「???」，填數字就會自動算總價 */
  press: {
    items: [
      { id: 'mine', name: '剛剛配的那一手', price: null },
      { id: 'sea', name: '海灘', hand: 'a5-a3-a4-a2-a1-a1-a2-a4-a3-a5', price: null },
      { id: 'bear', name: '色鉛筆小熊', hand: 'c5-c4-c3-c2-c1-c1-c2-c3-c4-c5', price: null },
      { id: 'flower', name: '小白花', hand: 'b15-b14-b13-b12-b11-b11-b12-b13-b14-b15', price: null },
    ],
    ship: { store: ['超商取貨', null], home: ['宅配到府', null] },
    days: null, sizes: ['S', 'M', 'L'],
  },
};
