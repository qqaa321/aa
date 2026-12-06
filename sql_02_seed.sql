-- ============================================================
-- Time Traveler — 第二批：商品種子資料 + 店長設定
-- 前提：已執行 01_schema.sql
-- ⚠️ 手機版：貼上新的 SQL 前，先清空輸入框
-- ============================================================

-- ------------------------------------------------------------
-- A. 商品種子（價格可直接在後台改）
-- ------------------------------------------------------------
insert into public.products
  (category_id, sku, name, subtitle, description, price, unit, delivery_type, featured, published, sort_order, tags)
select c.id, v.sku, v.name, v.subtitle, v.description, v.price, v.unit, v.delivery, v.featured, true, v.sort_order, v.tags::jsonb
from (values
  -- 帳號與驗證
  ('account','TT-ACC-01','帳號註冊代辦',
   '國外平台帳號代註冊，含驗證信處理',
   E'協助你在指定平台完成帳號註冊。\n\n含：\n・資料填寫代辦\n・Email 驗證協助\n・手機簡訊驗證流程陪同\n・完成後交付帳密與備註\n\n交期：1–3 個工作日。',
   300,'式','manual',true,1,'["熱門","新手友善"]'),
  ('account','TT-ACC-02','身分 / 手機驗證協助',
   '簡訊驗證、實名認證流程陪同處理',
   E'針對需要簡訊或實名驗證的平台，提供流程陪同與問題排除。\n\n適用：需要當地門號、需要證件上傳的註冊流程。\n交期：當日～2 個工作日。',
   400,'式','manual',false,2,'["驗證"]'),
  ('account','TT-ACC-03','帳號解鎖 / 申訴',
   '被鎖、被停權、需要撰寫申訴信',
   E'帳號被停權或凍結時，協助撰寫申訴內容並追蹤回覆。\n\n含：\n・事件分析\n・申訴信撰寫（中／英文）\n・提交與追蹤\n\n注意：無法保證一定解鎖成功，未成功不收全額。',
   800,'式','manual',false,3,'["疑難"]'),

  -- 成品號
  ('ready','TT-RDY-01','軟體 / App 帳號',
   '已註冊好的成品帳號，含帳密交付',
   E'已註冊完成的成品帳號，即買即用。\n\n交付：帳號 + 密碼 + 備用信箱資訊。\n購買後由人工確認並發送，通常 30 分鐘內。',
   150,'組','manual',true,1,'["熱門","成品"]'),
  ('ready','TT-RDY-02','遊戲起始號 / 首抽號',
   '指定遊戲與角色配置',
   E'依你指定遊戲、伺服器、角色需求，挑選對應起始帳號。\n\n下單時請在備註寫明：\n・遊戲名稱\n・想要的角色或資源\n・伺服器',
   250,'組','manual',true,2,'["遊戲"]'),
  ('ready','TT-RDY-03','換綁服務',
   '帳號換綁手機 / Email / 裝置',
   E'協助把現有帳號綁定到你的手機或 Email。\n\n流程：\n・確認原綁定狀態\n・解綁與重新綁定\n・驗證完成交付',
   350,'式','manual',false,3,'["換綁"]'),
  ('ready','TT-RDY-04','會員 / 訂閱開通',
   '協助開通平台會員、代付訂閱',
   E'協助開通各平台會員或訂閱方案，含代付。\n\n適用：需要當地信用卡的方案。\n報價依方案實際費用調整，下單後會與你確認。',
   200,'式','manual',false,4,'["訂閱"]'),

  -- 代購
  ('purchase','TT-BUY-01','代購服務',
   '海外平台、限定商品、稀有品項',
   E'協助購買需要當地付款方式或寄送的品項。\n\n費用：商品價 + 10% 服務費（不含國際運費）。\n流程：你提出需求 → 我報價 → 你確認 → 我下單 → 交付。',
   100,'件','manual',true,1,'["代購"]'),

  -- 網站建置
  ('web','TT-WEB-01','靜態形象網站',
   '形象頁 / 作品集 / 活動頁，含手機版',
   E'單頁或多頁靜態網站，適合品牌形象、作品集、活動宣傳。\n\n含：\n・響應式設計（手機／平板／電腦）\n・SEO 基本設定\n・免費部署到 GitHub Pages\n・1 次免費修改\n\n交期：5–7 個工作日。',
   3000,'式','manual',true,1,'["熱門","建站"]'),
  ('web','TT-WEB-02','全棧網站 / 電商站',
   '含資料庫、會員、訂單後台',
   E'完整可收單的網站，含：\n・會員註冊登入\n・商品管理後台\n・訂單流程與通知\n・資料庫（Supabase）\n・部署與交接\n\n交期：10–14 個工作日。',
   12000,'式','manual',true,2,'["旗艦"]'),

  -- App
  ('app','TT-APP-01','App 製作',
   'iOS / Android 應用程式開發',
   E'依需求開發原生或跨平台 App。\n\n含：\n・需求訪談與規格書\n・UI 設計\n・開發與測試\n・上架協助\n\n報價依功能複雜度調整，先做需求評估再定案。',
   25000,'式','manual',false,1,'["開發"]'),

  -- 數據與流量
  ('growth','TT-GRW-01','粉絲數成長',
   '指定平台（IG / TikTok / YouTube）',
   E'依指定平台與數量提供粉絲成長服務。\n\n下單備註請寫：\n・平台\n・目標數量\n・帳號連結\n\n交期：3–7 個工作日分批次進行。',
   500,'千','manual',true,1,'["流量"]'),
  ('growth','TT-GRW-02','觀看次數 / 播放量',
   '影片、貼文、直播觀看數',
   E'提升指定內容的觀看數據。\n\n適合：新影片衝初始流量、活動曝光。\n交期：1–3 個工作日。',
   300,'萬','manual',false,2,'["流量"]')
) as v(cat_slug, sku, name, subtitle, description, price, unit, delivery, featured, sort_order, tags)
join public.categories c on c.slug = v.cat_slug
on conflict (sku) do nothing;

-- ------------------------------------------------------------
-- B. 把第一個建立的帳號設為店長（只執行一次）
--    如果之後建了新的，請改用下面的 C 段
-- ------------------------------------------------------------
update public.profiles p
set is_owner = true
where p.id = (
  select id from auth.users order by created_at asc limit 1
);

update public.app_settings
set owner_user_id = (select id from auth.users order by created_at asc limit 1)
where id = 1;

-- 驗證：應該回傳 1 列，is_owner = true
select u.id, u.email, p.is_owner
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at asc;

-- ============================================================
-- C. 如果店長不是第一個帳號，用這段指定（把 email 改成你的）
-- ------------------------------------------------------------
-- update public.profiles set is_owner = true
-- where id = (select id from auth.users where email = 'your@email.com');
--
-- update public.app_settings set owner_user_id =
--   (select id from auth.users where email = 'your@email.com') where id = 1;
