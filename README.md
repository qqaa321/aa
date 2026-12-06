# Time Traveler — 開站設定表

這個 HTML 檔案是一份「引導式問卷」，把你的品牌、服務、憑證一次填完，
最後按一個鍵產出一段文字，直接貼給 AI 就能開始建網站。

## 檔案

- `setup.html` — 主問卷（直接用瀏覽器打開即可）
- `screenshots/` — 預覽圖（桌機 + 手機）

## 使用方式

1. 下載或用瀏覽器打開 `setup.html`
2. 依序填寫 7 段
3. 按底部「產生設定」或上方「預覽要貼給 AI 的內容」
4. 複製產生的文字，貼給幫你建站的 AI

## 憑證取得連結

| 憑證 | 連結 |
|---|---|
| GitHub Token | https://github.com/settings/tokens/new |
| Cloudflare Token | https://dash.cloudflare.com/profile/api-tokens |
| LINE Channel | https://developers.line.biz/console/ |

## 注意

- 資料會自動存在瀏覽器 localStorage，關閉分頁不會消失
- 憑證欄位使用 password 遮罩，避免被旁人看到
- 如果沒有取得 lineUid，可以在通知段落留空，AI 會教你怎麼拿
