/* ============================================================
   Time Traveler — 共用 UI（導覽、購物車抽屜、頁尾）
   ============================================================ */
(function () {
  'use strict';

  var ICON = {
    cart: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.3a2 2 0 0 0 2 1.7h8.2a2 2 0 0 0 2-1.6L21 7H6"/></svg>',
    user: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-4 3.4-6.6 7.5-6.6S19.5 16 19.5 20"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    arrow: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    check: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5.2 5.2L20 6.5"/></svg>'
  };

  var CAT_ICON = {
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.3-2.9 7.9-7 9.5-4.1-1.6-7-5.2-7-9.5V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    box: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l9-4 9 4v8l-9 4-9-4V8z"/><path d="M3 8l9 4 9-4M12 12v8"/></svg>',
    cart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.3a2 2 0 0 0 2 1.7h8.2a2 2 0 0 0 2-1.6L21 7H6"/></svg>',
    monitor: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="12.5" rx="1.6"/><path d="M8.5 20.5h7M12 16.5v4"/></svg>',
    phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M11 18.5h2"/></svg>',
    chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'
  };

  function catIcon(name) { return CAT_ICON[name] || CAT_ICON.box; }
  function icon(n) { return ICON[n] || ''; }

  /* ---------------- 導覽 ---------------- */
  function renderNav(active) {
    var el = document.getElementById('nav');
    if (!el) return;
    var u = window.TT ? TT.currentUser() : null;
    el.innerHTML =
      '<div class="nav-in">' +
        '<a class="brand" href="index.html"><b>Time Traveler</b><span>Studio</span></a>' +
        '<nav class="nav-links">' +
          '<a href="index.html#services">服務項目</a>' +
          '<a href="shop.html">全部商品</a>' +
          '<a href="index.html#flow">交易流程</a>' +
          '<a href="index.html#faq">常見問題</a>' +
        '</nav>' +
        '<div class="nav-right">' +
          '<a class="icon-btn" href="' + (u ? 'account.html' : 'login.html') + '" title="' + (u ? '我的帳號' : '登入') + '">' + icon('user') + '</a>' +
          '<button class="icon-btn" id="cartBtn" title="購物車" aria-label="購物車">' + icon('cart') +
            '<span class="cart-count" id="cartCount">0</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    document.getElementById('cartBtn').addEventListener('click', openDrawer);
    refreshCount();
  }

  function refreshCount() {
    var el = document.getElementById('cartCount');
    if (!el || !window.TT) return;
    var n = TT.cartCount();
    el.textContent = n;
    el.classList.toggle('on', n > 0);
  }

  /* ---------------- 購物車抽屜 ---------------- */
  var maskEl, drawerEl;

  function ensureDrawer() {
    if (drawerEl) return;
    maskEl = document.createElement('div');
    maskEl.className = 'drawer-mask';
    maskEl.addEventListener('click', closeDrawer);

    drawerEl = document.createElement('aside');
    drawerEl.className = 'drawer';
    drawerEl.innerHTML =
      '<div class="drawer-head">' +
        '<h3>購物車</h3>' +
        '<button class="icon-btn" id="drawerClose" aria-label="關閉">' + icon('close') + '</button>' +
      '</div>' +
      '<div class="drawer-body" id="drawerBody"></div>' +
      '<div class="drawer-foot" id="drawerFoot"></div>';

    document.body.appendChild(maskEl);
    document.body.appendChild(drawerEl);
    drawerEl.querySelector('#drawerClose').addEventListener('click', closeDrawer);

    drawerEl.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]');
      if (!t) return;
      var act = t.getAttribute('data-act');
      var key = t.getAttribute('data-key');
      if (act === 'plus') {
        var c = TT.cart();
        for (var i = 0; i < c.length; i++) if (c[i].key === key) { TT.updateQty(key, c[i].qty + 1); break; }
      } else if (act === 'minus') {
        var c2 = TT.cart();
        for (var j = 0; j < c2.length; j++) if (c2[j].key === key) { TT.updateQty(key, c2[j].qty - 1); break; }
      } else if (act === 'rm') {
        TT.removeLine(key);
      } else if (act === 'checkout') {
        closeDrawer();
        location.href = 'checkout.html';
      }
    });

    TT.onChange(renderDrawer);
  }

  function renderDrawer() {
    if (!drawerEl) return;
    var c = TT.cart();
    var body = drawerEl.querySelector('#drawerBody');
    var foot = drawerEl.querySelector('#drawerFoot');

    if (!c.length) {
      body.innerHTML = '<div class="empty"><div class="ic">' + icon('cart') + '</div>購物車是空的<br><span style="font-size:12px">去逛逛服務項目吧</span></div>';
      foot.innerHTML = '<a class="btn ghost wide" href="shop.html">瀏覽商品</a>';
      return;
    }

    body.innerHTML = c.map(function (x) {
      return '<div class="cart-line">' +
        '<div class="th">' + (x.image ? '<img src="' + TT.esc(x.image) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:9px">' : 'ITEM') + '</div>' +
        '<div class="bd">' +
          '<b>' + TT.esc(x.name) + '</b>' +
          (x.spec ? '<span>' + TT.esc(x.spec) + '</span>' : '<span>' + TT.esc(x.unit) + '</span>') +
          '<div class="qty">' +
            '<button data-act="minus" data-key="' + TT.esc(x.key) + '" aria-label="減少">−</button>' +
            '<span>' + x.qty + '</span>' +
            '<button data-act="plus" data-key="' + TT.esc(x.key) + '" aria-label="增加">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="pr">' +
          '<b>' + TT.money(x.price * x.qty) + '</b><br>' +
          '<button class="rm" data-act="rm" data-key="' + TT.esc(x.key) + '">移除</button>' +
        '</div>' +
      '</div>';
    }).join('');

    foot.innerHTML =
      '<div class="sum-row"><span>小計</span><span>' + TT.money(TT.cartTotal()) + '</span></div>' +
      '<div class="sum-row"><span>手續費</span><span>NT$ 0</span></div>' +
      '<div class="sum-row total"><span>合計</span><b>' + TT.money(TT.cartTotal()) + '</b></div>' +
      '<button class="btn wide" data-act="checkout">前往結帳 ' + icon('arrow') + '</button>';
  }

  function openDrawer() {
    ensureDrawer();
    renderDrawer();
    requestAnimationFrame(function () {
      maskEl.classList.add('on');
      drawerEl.classList.add('on');
    });
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (!drawerEl) return;
    maskEl.classList.remove('on');
    drawerEl.classList.remove('on');
    document.body.style.overflow = '';
  }

  /* ---------------- 頁尾 ---------------- */
  function renderFooter() {
    var el = document.getElementById('footer');
    if (!el) return;
    TT.getSettings().then(function (s) {
      s = s || {};
      el.innerHTML =
        '<div class="wrap">' +
          '<div class="foot-grid">' +
            '<div class="foot-brand">' +
              '<b>Time Traveler</b>' +
              '<p>' + TT.esc(s.tagline || '帳號代辦、成品號、代購、網站建置 — 全程人工協助，交付前逐項檢查。') + '</p>' +
            '</div>' +
            '<div class="foot-col">' +
              '<h5>服務</h5>' +
              '<a href="shop.html?cat=account">帳號與驗證</a>' +
              '<a href="shop.html?cat=ready">成品號</a>' +
              '<a href="shop.html?cat=web">網站建置</a>' +
              '<a href="shop.html?cat=growth">數據與流量</a>' +
            '</div>' +
            '<div class="foot-col">' +
              '<h5>聯絡</h5>' +
              (s.contact_line ? '<a href="https://line.me/R/ti/p/' + TT.esc(s.contact_line) + '" target="_blank" rel="noopener">LINE ' + TT.esc(s.contact_line) + '</a>' : '<a href="https://line.me/R/ti/p/@898vpmwu" target="_blank" rel="noopener">LINE 客服</a>') +
              (s.contact_email ? '<a href="mailto:' + TT.esc(s.contact_email) + '">' + TT.esc(s.contact_email) + '</a>' : '') +
              '<a href="index.html#contact">詢價表單</a>' +
            '</div>' +
          '</div>' +
          '<div class="foot-bot">' +
            '<span>© ' + new Date().getFullYear() + ' Time Traveler. All rights reserved.</span>' +
            '<span>本站為人工協助服務，交易前請詳閱服務說明</span>' +
          '</div>' +
        '</div>';
    }).catch(function () {
      el.innerHTML = '<div class="wrap"><div class="foot-bot"><span>© ' + new Date().getFullYear() + ' Time Traveler</span></div></div>';
    });
  }

  /* ---------------- 初始化 ---------------- */
  function init(active) {
    if (window.TT) TT.restoreSession();
    renderNav(active);
    renderFooter();
    if (window.TT) TT.onChange(refreshCount);
    // 頁面自訂的購物車按鈕
    document.querySelectorAll('[data-open-cart]').forEach(function (b) {
      b.addEventListener('click', openDrawer);
    });
  }

  window.UI = { init: init, icon: icon, catIcon: catIcon, openDrawer: openDrawer, closeDrawer: closeDrawer, refreshCount: refreshCount };
})();
