/* 換客戶時先改這裡：價格、房型、連假、住客、聯絡簿、文案都在這一份。照片放 photos/，由 tools/photos.py 產生。
   日期一律寫 'YYYY-MM-DD'。住客的 d 是「今天往前幾天入住、往後幾天離開」，示範站才不會過期。 */
window.YARD = {
  // 體型：[名稱, 說明, 每晚價格]
  size: { cat: ['貓', '不分體型', 600], s: ['小型犬', '10 公斤以下', 700], m: ['中型犬', '10 到 20 公斤', 900], l: ['大型犬', '20 公斤以上', 1200] },
  // 房型：for 哪些可以住、n 幾間、add 每晚加多少
  room: {
    cat: { name: '貓咪房', say: '獨立三層，窗戶看得到院子', for: ['cat'], n: 4, add: 0 },
    std: { name: '一般房', say: '自己的床，早晚各放風一次', for: ['s', 'm'], n: 5, add: 0 },
    big: { name: '大房間', say: '大狗也能躺平，兩隻一起住也可以', for: ['s', 'm', 'l'], n: 3, add: 200 },
    yard: { name: '院子房', say: '打開門就是院子，只有兩間', for: ['s', 'm', 'l'], n: 2, add: 400 },
  },
  // 加購：per 是每晚算或只算一次
  extra: { walk: { name: '每天多散步一次', price: 150, per: 'night' }, bath: { name: '離開前洗澡', price: 500, per: 'stay' }, ride: { name: '市區接送來回', price: 400, per: 'stay' } },
  second: 0.8, // 同房第二隻的房價打幾折
  long: { nights: 7, off: 0.9 }, // 住滿幾晚，房價打幾折
  // 連假每晚加價
  holiday: { add: 200, days: [['2026-12-31', '2027-01-02', '元旦連假'], ['2027-02-04', '2027-02-10', '春節'], ['2027-02-27', '2027-02-28', '228 連假'], ['2027-04-03', '2027-04-05', '清明連假'], ['2027-06-09', '2027-06-09', '端午節'], ['2027-09-15', '2027-09-15', '中秋節']] },
  months: 3, // 從今天起最遠可以訂到幾個月後，一次最久也是住這麼久
  // 要特別照顧的事：客人有選，店家才需要先看過再決定收不收
  care: { med: '要餵藥', shy: '很怕生', touch: '不喜歡被碰', first: '第一次外宿' },
  // 店家不能收的原因，客人看得到
  why: ['那幾天人手不夠', '這種狀況我們照顧不來', '疫苗過期了', '其他原因'],
  // 模擬支付可以折抵的點數：[名稱, 有幾點]
  points: { line: ['LINE POINTS ', 12], jko: ['街口幣', 15], px: ['全點', 20] },
  demo: { owner: '王小明', phone: '0900000000', pet: '豆漿', note: '怕打雷，睡覺要有小毯子' },
};
/* 今天住在這裡的：img 是 photos/ 裡去背照片的名稱，h 是在畫面上的高度比例，d 是 [幾天前入住, 幾天後離開] */
window.YARD.guests = [
  { name: '麻吉', kind: '狼犬，5 個月', img: 'shepherd', h: .92, d: [0, 5], eat: '吃完還想要', walk: 4, play: '學會了「坐下等」', word: '第一天來，先帶牠把院子走一圈，現在已經睡著了。' },
  { name: '奶茶', kind: '查理斯王，3 歲', img: 'cavalier', h: .78, d: [1, 3], eat: '早餐剩兩口', walk: 2, play: '在樹下曬太陽', word: '早上有點想家，摸摸肚子就好了，中午開始會自己找人玩。' },
  { name: '阿虎', kind: '拳師犬，4 歲', img: 'boxer', h: 1, d: [2, 1], eat: '兩餐都吃光', walk: 3, play: '跟麻吉搶同一條繩子', word: '一直張嘴笑，水喝很多，下午幫牠多補了一碗。' },
  { name: '小虎斑', kind: '美國短毛貓，6 個月', img: 'cat', h: .66, d: [3, 4], eat: '罐頭吃光，乾乾剩一半', walk: 0, play: '看窗外的鳥看了一下午', word: '住三樓的窗邊，今天第一次自己跳下來找我們。' },
  { name: '捲捲', kind: '貴賓，2 歲', img: 'poodle', h: .84, d: [4, 2], eat: '兩餐都吃光', walk: 3, play: '追泡泡追了二十分鐘', word: '毛有梳過，耳朵也看了，乾乾淨淨。' },
];
/* 聯絡簿：每天幾張照片，day 是幾天前；cat 是貓的照片，店家寫貓的聯絡簿時才會列出來 */
window.YARD.album = [
  { day: 0, img: 'french', time: '早上九點', say: '黑皮第一個衝出來，先跟每個人打招呼。' },
  { day: 0, img: 'kitten', cat: true, time: '下午兩點', say: '小貓也出來曬太陽，坐在花裡不肯走。' },
  { day: 0, img: 'nap', time: '下午四點', say: '玩累了，叫都叫不醒。' },
  { day: 1, img: 'disc', time: '早上十點', say: '饅頭接到飛盤，十次有八次。' },
  { day: 1, img: 'three', time: '下午三點', say: '三隻排好拍照，只排了五秒。' },
  { day: 1, img: 'catnap', cat: true, time: '晚上七點', say: '晚餐吃完，馬上找到最軟的那張毯子。' },
  { day: 2, img: 'rest', time: '早上十一點', say: '下雨天，大家都在走廊看雨。' },
  { day: 2, img: 'sun', cat: true, time: '下午兩點', say: '雨停了，牠是第一個出來的。' },
  { day: 2, img: 'bed', time: '晚上九點', say: '兩隻本來各睡各的，半夜又睡在一起。' },
];
window.YARD.credit = [ // [說明, 網址]
  ['狼犬', 'https://www.shopify.com/stock-photos/photos/dog-sits-on-green-grass-and-looks-at-the-camera'], ['查理斯王', 'https://www.shopify.com/stock-photos/photos/cavalier-king-charles-dog'], ['拳師犬', 'https://www.shopify.com/stock-photos/photos/boxer-dog'], ['貴賓', 'https://www.shopify.com/stock-photos/photos/brown-puppy-looks-to-the-camera'],
  ['法鬥', 'https://www.shopify.com/stock-photos/photos/french-bulldog-on-grass'], ['睡著的狗', 'https://www.shopify.com/stock-photos/photos/close-up-of-a-sleeping-dog-on-white-floor'], ['咬飛盤的狗', 'https://www.shopify.com/stock-photos/photos/dog-fetching-disc'], ['三隻狗', 'https://www.shopify.com/stock-photos/photos/brown-white-dogs'], ['趴著的狗', 'https://www.shopify.com/stock-photos/photos/dog-resting-its-head-on-the-ground'],
  ['短毛貓（CC0）', 'https://www.rawpixel.com/image/5915571/image-public-domain-cat-cute'], ['花裡的小貓（CC0）', 'https://www.rawpixel.com/image/3337897/free-photo-image-cat-abyssinian-animal'], ['毯子上的貓（CC0）', 'https://www.rawpixel.com/image/3286561/free-photo-image-cat-blanket-public-domain'], ['曬太陽的貓（CC0）', 'https://www.rawpixel.com/image/5908451/photo-image-public-domain-cat-cute'], ['一起睡的狗（CC0）', 'https://www.rawpixel.com/image/5937050/free-public-domain-cc0-photo'],
];
window.YARD.faq = [
  ['最久可以住多久？', '最多三個月。從今天起三個月內的日子都可以訂，想住更久，請打電話跟我們討論。'],
  ['第一次來要準備什麼？', '一年內的疫苗證明、平常吃的飼料，還有一件有你味道的衣服或小毯子。'],
  ['幾點可以送來、幾點要接走？', '早上十點到晚上七點都可以。離開那天晚上七點前接走，不多收錢。'],
  ['牠怕生、會吠，可以住嗎？', '可以。第一次來建議先住一晚試試，我們會先讓牠自己待著，再慢慢認識其他狗。'],
  ['晚上有人在嗎？', '有，每天晚上都有一個人睡在店裡，院子和房間都有監視器。'],
  ['需要吃藥怎麼辦？', '把藥分好、寫上時間，預約時選「要餵藥」，照時間餵，不另外收錢。'],
  ['什麼時候付錢？', '預約時用 LINE Pay、街口支付或全支付一次付清，付完就訂好了。牠需要特別照顧的話，店家會先看過，不能收就全額退回。'],
  ['臨時要取消或改日期呢？', '入住前一天以前都可以。取消會全額退回；改日期只補差額，變便宜就退回。入住當天請打電話。'],
];
