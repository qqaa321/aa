# Time Traveler 網站

極簡白風格的服務電商站，賣虛擬服務：帳號代辦、成品號、代購、網站建置、App 製作、數據與流量。

## 技術架構

- **前端**：純 HTML + CSS + JS（GitHub Pages 免費託管）
- **資料庫 / 會員**：Supabase
- **後端 / 推播**：Cloudflare Worker
- **通知**：LINE Messaging API

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 首頁 |
| `shop.html` | 商品列表 |
| `product.html` | 商品詳情 |
| `checkout.html` | 結帳 |
| `done.html` | 完成頁 |
| `login.html` / `account.html` | 會員登入 / 帳號中心 |
| `admin.html` | 店長後台 |
| `css/style.css` | 樣式 |
| `js/store.js` / `js/ui.js` | 資料層與共用 UI |
| `sql_01_schema.sql` | 資料庫建表 |
| `sql_02_seed.sql` | 商品種子資料 |
| `03_make_owner.sql` | 設定店長帳號 |
| `setup.html` | 開站設定問卷 |
| `worker/` | Cloudflare Worker 原始碼 |

## 快速上線

1. 執行 `sql_01_schema.sql` 到 Supabase SQL Editor
2. 執行 `sql_02_seed.sql`
3. 在 Supabase Authentication 建立店長帳號（Auto Confirm）
4. 執行 `03_make_owner.sql`（記得改成你的 email）
5. 打開網站與後台測試

詳細步驟見 `維護手冊.md`。
