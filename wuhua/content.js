/* 換客戶時先改這一份：店名文字、營業時間、桌數、菜單與價格。
   art 對應 js/dishes.js 的圖；有真的照片就加 photo: 'photos/檔名.webp'（正方形、從正上方拍），會取代插圖。
   soldOut: true 就不能點；spicy: true 會出現「辣」。 */
export const SHOP = {
  tables: 8,
  maxEach: 20,
  menu: [
    { group: '湯麵', items: [
      { id: 'mifen-s', name: '米粉湯', size: '小', price: 35, art: 'mifen', r: 82, note: '粗米粉在大骨湯裡滾到軟，上面是油蔥酥和一塊油豆腐。' },
      { id: 'mifen-l', name: '米粉湯', size: '大', price: 50, art: 'mifen', r: 100, note: '粗米粉在大骨湯裡滾到軟，上面是油蔥酥和一塊油豆腐。' },
      { id: 'noodle-s', name: '乾麵', size: '小', price: 45, art: 'noodle', r: 82, spicy: true, note: '麵燙好拌肉燥和醬油膏，附兩片青菜。要辣就圈「辣」。' },
      { id: 'noodle-l', name: '乾麵', size: '大', price: 60, art: 'noodle', r: 100, spicy: true, note: '麵燙好拌肉燥和醬油膏，附兩片青菜。要辣就圈「辣」。' },
    ] },
    { group: '黑白切', items: [
      { id: 'tofu', name: '油豆腐', price: 20, art: 'tofu', r: 72, note: '在米粉湯鍋裡一起煮的，切開淋醬油膏。一盤四塊。' },
      { id: 'cheek', name: '嘴邊肉', price: 60, art: 'cheek', r: 84, note: '燙到剛好熟就切片，配薑絲。先吃一片不沾醬的。' },
      { id: 'fenchang', name: '粉腸', price: 60, art: 'fenchang', r: 78, note: '煮到軟，切小段，咬下去還有粉粉的內餡。' },
      { id: 'dachang', name: '大腸頭', price: 80, art: 'dachang', r: 78, soldOut: true, note: '滷過再切厚片，一天只有一鍋，賣完就沒了。' },
    ] },
    { group: '小菜和茶', items: [
      { id: 'greens', name: '燙青菜', price: 40, art: 'greens', r: 84, note: '當天早上買到什麼就燙什麼，淋蒜頭醬油。' },
      { id: 'egg', name: '滷蛋', price: 15, art: 'egg', r: 52, note: '前一晚就泡在滷汁裡。一份是一顆，切半。' },
      { id: 'kelp', name: '海帶', price: 25, art: 'kelp', r: 62, note: '滷到軟，切塊撒一點辣椒。' },
      { id: 'tea', name: '古早味紅茶', price: 25, art: 'tea', r: 50, note: '決明子和紅茶一起煮，已經有甜，加冰塊。' },
    ] },
  ],
};
