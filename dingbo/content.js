/* 換客戶時先改這一份：桌數、菜單、價格與照片。
   photo：photos/ 裡的檔名。放 檔名.webp（420×420）和 檔名-l.webp（900×900），去背、從上方拍，再跑 python3 tools/photos.py 產生更小的 AVIF。
   soldOut: true 是每天一開始就賣完（店家端可以隨時切換，隔天回到這裡的設定）；spicy: true 會出現「辣」；r 是上桌時的大小。 */
export const SHOP = {
  tables: 8,
  maxEach: 20,
  pays: ['line', 'jko', 'px', 'counter'],   // 結帳方式與順序，不收的刪掉就好
  menu: [
    { group: '麵和飯', items: [
      { id: 'hongshao', name: '紅燒牛肉麵', price: 160, r: 104, spicy: true, note: '帶筋的牛腱切大塊，和酸菜一起上。湯是醬油底，不加番茄。' },
      { id: 'banjin', name: '半筋半肉麵', price: 180, r: 104, spicy: true, note: '一半牛筋一半牛肉。牛筋另外滷，軟了才下鍋。' },
      { id: 'qingdun', name: '青菜牛肉麵', price: 170, r: 100, note: '湯頭清一點，加紅蘿蔔和一整棵青江菜。用寬麵。' },
      { id: 'ganmian', name: '肉燥乾麵', price: 60, r: 94, spicy: true, note: '肉燥蓋在麵上，底下有豆芽。上桌先拌開再吃。' },
      { id: 'mitaimu', name: '丸子米苔目', price: 70, r: 96, note: '魚丸、豬肉丸和米苔目煮清湯，不想吃重口味就點這碗。' },
      { id: 'lurou', name: '滷肉飯', price: 45, r: 92, note: '五花肉切丁不用絞的，肥的瘦的都吃得到。' },
    ] },
    { group: '小菜', items: [
      { id: 'qingcai', name: '燙青菜', price: 40, r: 80, note: '當天早上買到什麼就燙什麼。' },
      { id: 'pidan', name: '皮蛋豆腐', price: 50, r: 80, note: '嫩豆腐配皮蛋，淋醬油膏，撒蔥花和花生。' },
      { id: 'huanggua', name: '涼拌小黃瓜', price: 40, r: 74, note: '拍碎了醃，蒜頭很多，有一點辣油。' },
      { id: 'luwei', name: '滷味拼盤', price: 70, r: 88, note: '滷蛋和滷味切一盤，上面全是蔥花。' },
      { id: 'niudu', name: '滷牛肚', price: 90, r: 86, soldOut: true, note: '一天只滷一鍋，賣完就沒了。' },
      { id: 'congyou', name: '蔥油餅', price: 45, r: 86, note: '現煎，兩片。要等五分鐘。' },
    ] },
  ],
  /* 照片來源。CC BY 的照片一定要留作者和授權連結；換成自己的照片後可以整段刪掉。 */
  credits: [
    ['紅燒牛肉麵', 'Benoît Prieur', 'CC0', 'https://commons.wikimedia.org/wiki/File:Beef_noodle_soup_Pine_and_Crane_DTLA_(July_2022).jpg'],
    ['半筋半肉麵', 'Andy Li', 'CC0', 'https://commons.wikimedia.org/wiki/File:%E5%8D%8A%E7%AD%8B%E5%8D%8A%E8%82%89%E9%BA%B5.jpg'],
    ['青菜牛肉麵', 'Andy Li', 'CC0', 'https://commons.wikimedia.org/wiki/File:%E7%B4%85%E7%87%92%E7%89%9B%E8%82%89%E9%BA%B5_-_%E6%9B%BE%E8%92%99%E7%89%9B%E8%81%B7%E4%BA%BA%E9%BA%B5%E8%88%96.jpg'],
    ['肉燥乾麵', 'Blowing Puffer Fish', 'CC BY 2.0', 'https://www.flickr.com/photos/83128028@N00/20026233176'],
    ['丸子米苔目', 'Choo Yut Shing', '公有領域', 'https://commons.wikimedia.org/wiki/File:Loh_Shi_Fun_Soup.jpg'],
    ['滷肉飯', 'kawanet', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Cubed_Pork_with_Rice.jpg'],
    ['燙青菜', 'Blowing Puffer Fish', 'CC BY 2.0', 'https://www.flickr.com/photos/83128028@N00/35446245655'],
    ['皮蛋豆腐', 'Cassiopeia sweet', '公有領域', 'https://commons.wikimedia.org/wiki/File:Pidan_Doufu_at_Tukuyomi_Akihabara_20250514.jpg'],
    ['涼拌小黃瓜', 'Benoît Prieur', 'CC0', 'https://commons.wikimedia.org/wiki/File:Pine_and_Crane_DTLA_-_smashed_cucumber_salad.jpg'],
    ['滷味拼盤', 'Blowing Puffer Fish', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8D%97_Tainan_-_%E9%98%BF%E9%BE%8D%E6%84%8F%E9%BA%B5_(6986196974).jpg'],
    ['滷牛肚', 'Ounfs Robmmy 238', 'CC0', 'https://commons.wikimedia.org/wiki/File:TW_%E5%8F%B0%E6%B9%BE_Taiwan_%E5%8F%B0%E5%8C%97_Taipei_shop_%E6%9E%97%E4%B8%9C%E8%8A%B3%E7%89%9B%E8%82%89%E9%BA%B5_Lin_Dong_Fang_Beef_Noodles_March_2024_R12S_23.jpg'],
    ['蔥油餅', 'Infrogmation of New Orleans', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Plate_of_scallion_pancakes.jpg'],
  ],
};
