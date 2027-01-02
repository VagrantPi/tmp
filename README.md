# 示範網站

入口：`index.html`，每個示範網站各放一個資料夾。

| 資料夾 | 內容 |
|---|---|
| `libailiu/` | 禮拜六出爐，市集甜點攤的結帳與進銷存，兩個頁面共用同一份資料（同一個瀏覽器內同步）：現場結帳端（`index.html`，給平板用：出攤帶貨、點照片結帳、優惠與打折、找零、模擬 LINE Pay 和街口支付、試吃、補貨、改單（加減品項、改優惠、改收款方式、整單取消，自動算要補收或退多少）、收攤對貨對錢）＋後台（`admin.html`：每場市集的帳、哪個市集最好賺、下一場要烤什麼、原料管理（照配方扣原料、採買清單、進貨、盤點）、商品與配方、做好的有幾個和哪些快過期、照片上傳、報表和 CSV 下載）；配色平常是巧克力，後台右上角可以換成莓果奶油或草莓牛奶，兩端一起變，顏色在 `style.css` 最上面（免費可商用照片，要標作者）。規則在 `js/stall.js`，算帳在 `js/report.js`，示範資料在 `js/seed.js`，兩端的畫面在 `js/pos.js` 和 `js/admin.js`；換店家先改 `content.js` 和 `photos/`；改過文字要用 `libailiu/tools/fonts.sh` 重做字型，推送前跑 `python3 libailiu/tools/version.py`，測試：`node --test libailiu/test/*.test.mjs` |
| `ade/` | 阿德浴室翻修，客製報價：135 種搭配即時換圖、估價明細、約丈量、報價同意與修改、施工進度、追加、報修（Blender 算圖）。估價在 `js/quote.js`，工程狀態在 `js/job.js`；換店家先改 `content.js`，浴室場景在 `tools/render/room.py`，算完用 `tools/pack.py` 壓圖；推送前跑 `python3 ade/tools/version.py`，測試：`node --test ade/test/*.mjs` |
| `xiaoyuanzi/` | 小院子寵物旅館，線上預約：月曆選日期、房況、連假加價與長住折扣、改期取消、聯絡簿，最久可訂三個月；模擬 LINE Pay、街口支付、全支付（`js/pay.js`），付完就訂好，要特別照顧的才由店家確認＋店家端（`admin.html`：今天來走、房間排程、預約與收款、客人、報表、價格與停收，同一個瀏覽器內同步）（免費可商用照片）。日期、房況與計價在 `js/stay.js`，換店家先改 `content.js` 和 `photos/`；推送前跑 `python3 xiaoyuanzi/tools/version.py`，測試：`node --test xiaoyuanzi/test/*.mjs` |
| `mochi/` | 咚咚糬，麻糬老店一頁式形象網站（GSAP、Blender 算圖的連續畫面） |
| `xiangkou/` | 巷口，自有品牌服飾店：分類、換色、庫存、購物袋、模擬結帳（超商／宅配、六種付款、折扣碼、發票）、訂單進度與退換（免費可商用照片、GSAP）。結帳在 `js/checkout.js`，接真的金流時從這裡換；換品牌先改 `content.js` 和 `photos/`，照片裁切與圖案合成在 `tools/photos.py`；推送前跑 `python3 xiangkou/tools/version.py`，測試：`node --test xiangkou/test/*.mjs` |
| `dingbo/` | 丁伯牛肉麵，小吃店形象頁＋菜單＋點餐＋模擬結帳＋店家端（`kitchen.html`：叫號、快速點餐、桌況收款、報表關帳、賣完開關、桌號 QR Code，同一個瀏覽器內同步）（免費可商用照片、GSAP）。換店家先改 `content.js`，換照片後跑 `python3 dingbo/tools/photos.py`，推送前跑 `python3 dingbo/tools/version.py`，測試：`node --test dingbo/test/*.mjs` |
| `polkadot97-booking/` | Polkadot97 Nail 預約系統的示範版（顧客預約頁＋店家後台，資料只存在瀏覽器）。這裡是建置產物，不要直接改；來源在另一個專案 `nail-booking`，用 `npm run build:mock` 產生後整個資料夾換掉。沒有列在首頁 |
| `polkadot97-bear/` | 圓點熊，把 Polka dot 97 Nail logo 裡的熊捏成 3D 的互動頁（Blender 建模、three.js）：拖著轉、戳一下會晃、頭跟著游標，點指甲油圓點換腮紅。熊和店名取自該店 logo，不是虛構店家。模型在 `tools/bear.py`（`blender -b --factory-startup -P polkadot97-bear/tools/bear.py -- <輸出資料夾>`，加 `--views` 會算四個角度），算完把 `bear.glb` 放回來、`bear.png` 轉成 `bear.webp`；指甲油顏色在 `js/main.js` 最上面；多用了 three.js 別的類別時跑 `polkadot97-bear/tools/vendor.sh`。沒有列在首頁 |

## 新增一個網站
1. 新增資料夾，裡面放 `index.html`，資源一律用相對路徑。
2. 封面圖放進 `covers/`（1440×900）。
3. 在根目錄 `index.html` 複製一段 `<li>`，改連結、封面、底色與說明。封面寫 `<img src="covers/名稱.webp" alt="…">` 就好。
4. 跑 `python3 tools/covers.py`（需要 pillow），產生封面小檔與模糊預覽。

純靜態、不需建置。除了 `polkadot97-bear/`，店家與內容皆為虛構。GSAP 依其[標準授權](https://gsap.com/standard-license)使用；QR Code 使用 [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT）；3D 使用 [three.js](https://github.com/mrdoob/three.js)（MIT）。
