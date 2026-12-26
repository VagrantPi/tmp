/* 換客戶時先改這一份：店名文字、營業時間、桌數、菜單與價格。
   art 對應 js/dishes.js 的圖；soldOut: true 就不能點；spicy: true 會出現「辣」。 */
export const SHOP = {
  tables: 8,
  maxEach: 20,
  menu: [
    { group: '湯麵', items: [
      { id: 'mifen-s', name: '米粉湯', size: '小', price: 35, art: 'mifen', r: 82 },
      { id: 'mifen-l', name: '米粉湯', size: '大', price: 50, art: 'mifen', r: 100 },
      { id: 'noodle-s', name: '乾麵', size: '小', price: 45, art: 'noodle', r: 82, spicy: true },
      { id: 'noodle-l', name: '乾麵', size: '大', price: 60, art: 'noodle', r: 100, spicy: true },
    ] },
    { group: '黑白切', items: [
      { id: 'tofu', name: '油豆腐', price: 20, art: 'tofu', r: 72 },
      { id: 'cheek', name: '嘴邊肉', price: 60, art: 'cheek', r: 84 },
      { id: 'fenchang', name: '粉腸', price: 60, art: 'fenchang', r: 78 },
      { id: 'dachang', name: '大腸頭', price: 80, art: 'fenchang', r: 78, soldOut: true },
    ] },
    { group: '小菜和茶', items: [
      { id: 'greens', name: '燙青菜', price: 40, art: 'greens', r: 84 },
      { id: 'egg', name: '滷蛋', price: 15, art: 'egg', r: 52 },
      { id: 'kelp', name: '海帶', price: 25, art: 'kelp', r: 62 },
      { id: 'tea', name: '古早味紅茶', price: 25, art: 'tea', r: 50 },
    ] },
  ],
};
