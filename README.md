# 揪團走

跟家人朋友一起出遊用的行程 App：排幾點到幾點、看附近吃的玩的、開 Google 地圖、分帳。

網址：https://ykhlll-oss.github.io/trip-together/

## 安裝到手機

- iPhone：用 Safari 打開網址，按分享鍵，選「加入主畫面」。
- Android：用 Chrome 打開網址，按選單，選「安裝應用程式」或「加到主畫面」。

行程與分帳只存在自己的手機。要給朋友看，請在 App 裡按分享，把連結傳給對方。

## 資料來源

- 地點：Overture Maps Foundation（2026-12-16 版）
- 精選景點座標與街道底圖：© OpenStreetMap 貢獻者（ODbL）
- 台灣景點與餐飲介紹：交通部觀光署，依政府資料開放授權條款第 1 版
- 截圖辨識：Tesseract.js（Apache 2.0）；簡轉繁：OpenCC（MIT、Apache 2.0）
- 天氣：Open-Meteo；匯率：Frankfurter

## 自己執行

這是純靜態網站，不需要建置：`python3 -m http.server 8123`
