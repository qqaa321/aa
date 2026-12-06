/* ============================================================
   Time Traveler — 展示資料（備援）
   資料庫尚未建表時，用這份資料讓網站可正常瀏覽。
   資料表建好並有商品後，網站會自動改用資料庫內容。
   ============================================================ */
(function (global) {
  'use strict';

  var CATS = [
    { id: 'c1', slug: 'account',  name: '帳號與驗證', description: '註冊代辦、身分驗證、帳號解鎖申訴', icon: 'shield',  sort_order: 1 },
    { id: 'c2', slug: 'ready',    name: '成品號',     description: '軟體帳號、遊戲起始號、換綁、會員開通', icon: 'box', sort_order: 2 },
    { id: 'c3', slug: 'purchase', name: '代購服務',   description: '海外平台、限定商品、需要當地付款的品項', icon: 'cart', sort_order: 3 },
    { id: 'c4', slug: 'web',      name: '網站建置',   description: '靜態形象頁、全棧電商站', icon: 'monitor', sort_order: 4 },
    { id: 'c5', slug: 'app',      name: 'App 製作',   description: 'iOS / Android 應用程式開發', icon: 'phone', sort_order: 5 },
    { id: 'c6', slug: 'growth',   name: '數據與流量', description: '粉絲成長、觀看次數、播放量', icon: 'chart', sort_order: 6 }
  ];

  var RAW = [
    ['account','TT-ACC-01','帳號註冊代辦','國外平台帳號代註冊，含驗證信處理',
     '協助你在指定平台完成帳號註冊。\n\n含：\n・資料填寫代辦\n・Email 驗證協助\n・手機簡訊驗證流程陪同\n・完成後交付帳密與備註\n\n交期：1–3 個工作日。',
     300,'式',true,1,['熱門','新手友善']],
    ['account','TT-ACC-02','身分 / 手機驗證協助','簡訊驗證、實名認證流程陪同處理',
     '針對需要簡訊或實名驗證的平台，提供流程陪同與問題排除。\n\n適用：需要當地門號、需要證件上傳的註冊流程。\n交期：當日～2 個工作日。',
     400,'式',false,2,['驗證']],
    ['account','TT-ACC-03','帳號解鎖 / 申訴','被鎖、被停權、需要撰寫申訴信',
     '帳號被停權或凍結時，協助撰寫申訴內容並追蹤回覆。\n\n含：\n・事件分析\n・申訴信撰寫（中／英文）\n・提交與追蹤\n\n注意：無法保證一定解鎖成功，未成功不收全額。',
     800,'式',false,3,['疑難']],

    ['ready','TT-RDY-01','軟體 / App 帳號','已註冊好的成品帳號，含帳密交付',
     '已註冊完成的成品帳號，即買即用。\n\n交付：帳號 + 密碼 + 備用信箱資訊。\n購買後由人工確認並發送，通常 30 分鐘內。',
     150,'組',true,1,['熱門','成品']],
    ['ready','TT-RDY-02','遊戲起始號 / 首抽號','指定遊戲與角色配置',
     '依你指定遊戲、伺服器、角色需求，挑選對應起始帳號。\n\n下單時請在備註寫明：\n・遊戲名稱\n・想要的角色或資源\n・伺服器',
     250,'組',true,2,['遊戲']],
    ['ready','TT-RDY-03','換綁服務','帳號換綁手機 / Email / 裝置',
     '協助把現有帳號綁定到你的手機或 Email。\n\n流程：\n・確認原綁定狀態\n・解綁與重新綁定\n・驗證完成交付',
     350,'式',false,3,['換綁']],
    ['ready','TT-RDY-04','會員 / 訂閱開通','協助開通平台會員、代付訂閱',
     '協助開通各平台會員或訂閱方案，含代付。\n\n適用：需要當地信用卡的方案。\n報價依方案實際費用調整，下單後會與你確認。',
     200,'式',false,4,['訂閱']],

    ['purchase','TT-BUY-01','代購服務','海外平台、限定商品、稀有品項',
     '協助購買需要當地付款方式或寄送的品項。\n\n費用：商品價 + 10% 服務費（不含國際運費）。\n流程：你提出需求 → 我報價 → 你確認 → 我下單 → 交付。',
     100,'件',true,1,['代購']],

    ['web','TT-WEB-01','靜態形象網站','形象頁 / 作品集 / 活動頁，含手機版',
     '單頁或多頁靜態網站，適合品牌形象、作品集、活動宣傳。\n\n含：\n・響應式設計（手機／平板／電腦）\n・SEO 基本設定\n・免費部署到 GitHub Pages\n・1 次免費修改\n\n交期：5–7 個工作日。',
     3000,'式',true,1,['熱門','建站']],
    ['web','TT-WEB-02','全棧網站 / 電商站','含資料庫、會員、訂單後台',
     '完整可收單的網站，含：\n・會員註冊登入\n・商品管理後台\n・訂單流程與通知\n・資料庫（Supabase）\n・部署與交接\n\n交期：10–14 個工作日。',
     12000,'式',true,2,['旗艦']],

    ['app','TT-APP-01','App 製作','iOS / Android 應用程式開發',
     '依需求開發原生或跨平台 App。\n\n含：\n・需求訪談與規格書\n・UI 設計\n・開發與測試\n・上架協助\n\n報價依功能複雜度調整，先做需求評估再定案。',
     25000,'式',false,1,['開發']],

    ['growth','TT-GRW-01','粉絲數成長','指定平台（IG / TikTok / YouTube）',
     '依指定平台與數量提供粉絲成長服務。\n\n下單備註請寫：\n・平台\n・目標數量\n・帳號連結\n\n交期：3–7 個工作日分批次進行。',
     500,'千',true,1,['流量']],
    ['growth','TT-GRW-02','觀看次數 / 播放量','影片、貼文、直播觀看數',
     '提升指定內容的觀看數據。\n\n適合：新影片衝初始流量、活動曝光。\n交期：1–3 個工作日。',
     300,'萬',false,2,['流量']]
  ];

  function catOf(slug) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].slug === slug) return CATS[i];
    return null;
  }

  var PRODUCTS = RAW.map(function (v, i) {
    var c = catOf(v[0]);
    return {
      id: 'demo-' + v[1],
      sku: v[1],
      name: v[2],
      subtitle: v[3],
      description: v[4],
      price: v[5],
      unit: v[6],
      delivery_type: 'manual',
      featured: v[7],
      published: true,
      sort_order: v[8],
      tags: v[9],
      category_id: c ? c.id : null,
      categories: c ? { slug: c.slug, name: c.name } : null
    };
  });

  var SETTINGS = {
    id: 1,
    brand_name: 'Time Traveler',
    tagline: '繁瑣的註冊、驗證與建置，交給懂流程的人處理 — 全程人工，交付前逐項檢查。',
    contact_line: '@898vpmwu',
    contact_email: '',
    payment_info: '人工對帳：下單後由專人確認金額與付款方式，確認付款後才開始處理。',
    announcement: ''
  };

  global.TT_DEMO = {
    isDemoId: function (id) { return String(id || '').indexOf('demo-') === 0; },
    categories: function () { return CATS.slice(); },
    products: function (opt) {
      opt = opt || {};
      var out = PRODUCTS.filter(function (p) {
        if (opt.category && (!p.categories || p.categories.slug !== opt.category)) return false;
        if (opt.featured && !p.featured) return false;
        return true;
      });
      if (opt.limit) out = out.slice(0, opt.limit);
      return out;
    },
    product: function (id) {
      for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
      return null;
    },
    settings: function () { return SETTINGS; }
  };
})(window);
