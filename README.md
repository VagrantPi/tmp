# 示範網站

入口：`index.html`，每個示範網站各放一個資料夾。

| 資料夾 | 內容 |
|---|---|
| `amian/` | 阿綿寢具，寢具行進銷存：匯入平台訂單（貼上、CSV 都可以，會認商品名稱、擋重複）、出貨扣庫存、缺貨補貨、到貨入庫、盤點、報價單（列印、轉訂單）、收款、退貨退款、毛利報表和 CSV 下載，資料只存在瀏覽器。帳在 `js/stock.js`（庫存與成本）和 `js/desk.js`（客戶、報價、收款、退貨），報表在 `js/report.js`，匯入在 `js/intake.js`，示範資料在 `js/seed.js`；換店家先改 `content.js`；改過文字要用 `amian/tools/fonts.sh` 重做字型，推送前跑 `python3 amian/tools/version.py`，測試：`node --test amian/test/*.test.mjs` |
| `ade/` | 阿德浴室翻修，客製報價：135 種搭配即時換圖、估價明細、約丈量、報價同意與修改、施工進度、追加、報修（Blender 算圖）。估價在 `js/quote.js`，工程狀態在 `js/job.js`；換店家先改 `content.js`，浴室場景在 `tools/render/room.py`，算完用 `tools/pack.py` 壓圖；推送前跑 `python3 ade/tools/version.py`，測試：`node --test ade/test/*.mjs` |
| `xiaoyuanzi/` | 小院子寵物旅館，線上預約：月曆選日期、房況、連假加價與長住折扣、改期取消、聯絡簿，最久可訂三個月；模擬 LINE Pay、街口支付、全支付（`js/pay.js`），付完就訂好，要特別照顧的才由店家確認＋店家端（`admin.html`：今天來走、房間排程、預約與收款、客人、報表、價格與停收，同一個瀏覽器內同步）（免費可商用照片）。日期、房況與計價在 `js/stay.js`，換店家先改 `content.js` 和 `photos/`；推送前跑 `python3 xiaoyuanzi/tools/version.py`，測試：`node --test xiaoyuanzi/test/*.mjs` |
| `mochi/` | 咚咚糬，麻糬老店一頁式形象網站（GSAP、Blender 算圖的連續畫面） |
| `xiangkou/` | 巷口，自有品牌服飾店：分類、換色、庫存、購物袋、模擬結帳（超商／宅配、六種付款、折扣碼、發票）、訂單進度與退換（免費可商用照片、GSAP）。結帳在 `js/checkout.js`，接真的金流時從這裡換；換品牌先改 `content.js` 和 `photos/`，照片裁切與圖案合成在 `tools/photos.py`；推送前跑 `python3 xiangkou/tools/version.py`，測試：`node --test xiangkou/test/*.mjs` |
| `dingbo/` | 丁伯牛肉麵，小吃店形象頁＋菜單＋點餐＋模擬結帳＋店家端（`kitchen.html`：叫號、快速點餐、桌況收款、報表關帳、賣完開關、桌號 QR Code，同一個瀏覽器內同步）（免費可商用照片、GSAP）。換店家先改 `content.js`，換照片後跑 `python3 dingbo/tools/photos.py`，推送前跑 `python3 dingbo/tools/version.py`，測試：`node --test dingbo/test/*.mjs` |

## 新增一個網站
1. 新增資料夾，裡面放 `index.html`，資源一律用相對路徑。
2. 封面圖放進 `covers/`（1440×900）。
3. 在根目錄 `index.html` 複製一段 `<li>`，改連結、封面、底色與說明。封面寫 `<img src="covers/名稱.webp" alt="…">` 就好。
4. 跑 `python3 tools/covers.py`（需要 pillow），產生封面小檔與模糊預覽。

純靜態、不需建置。店家與內容皆為虛構。GSAP 依其[標準授權](https://gsap.com/standard-license)使用；QR Code 使用 [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT）。
