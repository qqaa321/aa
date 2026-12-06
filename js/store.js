/* ============================================================
   Time Traveler — 資料層
   Supabase REST / RPC 封裝 + 購物車本地儲存
   ============================================================ */
(function (global) {
  'use strict';

  var CFG = {
    url: 'https://mddclulpbknmksilsqmt.supabase.co',
    key: 'sb_publishable_S3_jKgWGr1laGp7AH8somg_j6H5dKRp',
    notifyUrl: 'https://tt-notify.sowei3030.workers.dev',
    notifyKey: 'tt2026push', // 與 Worker 的 PUSH_KEY 一致
    lineId: '@898vpmwu'
  };

  var LS = { cart: 'tt_cart_v1', user: 'tt_user_v1', last: 'tt_last_order' };

  /* ---------------- 本地儲存 ---------------- */
  function read(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------------- HTTP ---------------- */
  function headers(extra) {
    var h = {
      'apikey': CFG.key,
      'Authorization': 'Bearer ' + (token() || CFG.key),
      'Content-Type': 'application/json'
    };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }

  var _token = null;
  function token() { return _token; }
  function setToken(t) { _token = t; }

  function api(path, opts) {
    opts = opts || {};
    return fetch(CFG.url + path, {
      method: opts.method || 'GET',
      headers: headers(opts.headers),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = t; }
        if (!r.ok) {
          var msg = (data && (data.message || data.msg || data.error_description)) ||
                    (data && data.error) || ('HTTP ' + r.status);
          var err = new Error(msg);
          err.status = r.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  /* ---------------- 認證 ---------------- */
  function signUp(email, password, name) {
    return api('/auth/v1/signup', {
      method: 'POST',
      body: { email: email, password: password, data: { display_name: name || '' } }
    }).then(function (d) {
      if (d && d.access_token) {
        saveUser(d);
        return { ok: true, needConfirm: false, user: d.user };
      }
      return { ok: true, needConfirm: true, user: d && d.user };
    });
  }

  function signIn(email, password) {
    return api('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email: email, password: password }
    }).then(function (d) {
      saveUser(d);
      return { ok: true, user: d.user };
    }).catch(function (e) {
      var map = {
        'Invalid login credentials': '電子郵件或密碼不正確',
        'Email not confirmed': '信箱還沒驗證，請先去收信點確認連結',
        'Invalid API key': 'Supabase 金鑰有誤，請檢查設定'
      };
      var m = map[e.message];
      if (!m && /rate limit|too many/i.test(e.message)) m = '嘗試次數過多，請稍等 1 分鐘';
      return { ok: false, message: m || e.message };
    });
  }

  function saveUser(d) {
    setToken(d.access_token);
    var u = {
      id: d.user.id,
      email: d.user.email,
      name: (d.user.user_metadata && d.user.user_metadata.display_name) || '',
      access: d.access_token,
      refresh: d.refresh_token,
      exp: Math.floor(Date.now() / 1000) + (d.expires_in || 3600)
    };
    write(LS.user, u);
  }

  function restoreSession() {
    var u = read(LS.user, null);
    if (!u) return null;
    if (u.exp && u.exp < Math.floor(Date.now() / 1000) + 60) {
      // 過期就 refresh
      if (u.refresh) {
        api('/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          body: { refresh_token: u.refresh }
        }).then(function (d) { saveUser(d); }).catch(function () { signOut(); });
        return u;
      }
      signOut();
      return null;
    }
    setToken(u.access);
    return u;
  }

  function currentUser() { return read(LS.user, null); }

  function signOut() {
    del(LS.user);
    _token = null;
  }

  function myOrders() {
    return api('/rest/v1/rpc/my_orders', { method: 'POST', body: {} });
  }

  /* ---------------- 商品 ----------------
     資料庫尚未建表時，自動退回 js/demo.js 的展示資料，
     讓網站不會出現空白或錯誤；資料表建好後自動改用真實資料。 */
  function demo() { return global.TT_DEMO || null; }

  function listCategories() {
    return api('/rest/v1/categories?select=*&order=sort_order.asc')
      .then(function (a) {
        if (a && a.length) return a;
        var d = demo();
        return d ? d.categories() : [];
      })
      .catch(function () {
        var d = demo();
        return d ? d.categories() : [];
      });
  }

  function listProducts(opt) {
    opt = opt || {};
    var q = '/rest/v1/products?select=*,categories(slug,name)&order=sort_order.asc,created_at.desc';
    if (opt.category) q += '&categories.slug=eq.' + encodeURIComponent(opt.category);
    if (opt.featured) q += '&featured=eq.true';
    if (opt.limit) q += '&limit=' + opt.limit;
    if (opt.published !== false) q += '&published=eq.true';
    return api(q)
      .then(function (a) {
        if (a && a.length) return a;
        var d = demo();
        return d ? d.products(opt) : [];
      })
      .catch(function () {
        var d = demo();
        return d ? d.products(opt) : [];
      });
  }

  function getProduct(id) {
    var d = demo();
    if (d && d.isDemoId(id)) return Promise.resolve(d.product(id));
    return api('/rest/v1/products?id=eq.' + encodeURIComponent(id) + '&select=*,categories(slug,name)&limit=1')
      .then(function (a) { return a && a[0] ? a[0] : null; })
      .catch(function () {
        return d ? d.product(id) : null;
      });
  }

  function getSettings() {
    return api('/rest/v1/app_settings?id=eq.1&select=*&limit=1')
      .then(function (a) { return a && a[0] ? a[0] : (demo() ? demo().settings() : {}); })
      .catch(function () { return demo() ? demo().settings() : {}; });
  }

  /* ---------------- 購物車 ---------------- */
  function cart() { return read(LS.cart, []); }
  function saveCart(c) { write(LS.cart, c); emit(); }

  function addToCart(p, qty, spec) {
    var c = cart();
    var key = p.id + '|' + (spec || '');
    var found = null;
    for (var i = 0; i < c.length; i++) { if (c[i].key === key) { found = c[i]; break; } }
    var n = Math.max(1, parseInt(qty || 1, 10));
    if (found) {
      found.qty += n;
    } else {
      c.push({
        key: key,
        id: p.id,
        name: p.name,
        price: Number(p.price),
        unit: p.unit || '件',
        qty: n,
        spec: spec || '',
        image: p.cover_url || ''
      });
    }
    saveCart(c);
    return cartCount();
  }

  function updateQty(key, qty) {
    var c = cart();
    var n = parseInt(qty, 10);
    if (!n || n < 1) { return removeLine(key); }
    for (var i = 0; i < c.length; i++) {
      if (c[i].key === key) { c[i].qty = n; break; }
    }
    saveCart(c);
  }

  function removeLine(key) {
    saveCart(cart().filter(function (x) { return x.key !== key; }));
  }

  function clearCart() { saveCart([]); }

  function cartCount() {
    return cart().reduce(function (s, x) { return s + x.qty; }, 0);
  }

  function cartTotal() {
    return cart().reduce(function (s, x) { return s + x.price * x.qty; }, 0);
  }

  /* ---------------- 下單 ---------------- */
  function placeOrder(form) {
    var items = cart().map(function (x) {
      return { product_id: x.id, qty: x.qty, spec: x.spec };
    });
    if (!items.length) return Promise.reject(new Error('購物車是空的'));

    return api('/rest/v1/rpc/place_order', {
      method: 'POST',
      body: {
        p_items: items,
        p_email: form.email,
        p_name: form.name || null,
        p_phone: form.phone || null,
        p_contact: form.contact || null,
        p_note: form.note || null,
        p_pay_method: form.pay || 'manual'
      }
    }).then(function (d) {
      // 記錄最後一筆訂單，給完成頁用
      write(LS.last, {
        order_no: d.order_no,
        total: d.total,
        items: cart(),
        email: form.email,
        at: Date.now()
      });
      clearCart();
      notify(d, form);
      return d;
    }).catch(function (e) {
      // 資料庫尚未建表：先用本地模式收單，資料不遺失
      if (e.status === 404 || /Could not find|does not exist|schema cache/i.test(String(e.message))) {
        var lines = cart();
        var total = 0;
        lines.forEach(function (x) { total += (Number(x.price) || 0) * x.qty; });
        var no = 'TT' + new Date().toISOString().slice(2, 10).replace(/-/g, '') +
                 String(Math.floor(Math.random() * 9000) + 1000);
        var rec = {
          order_no: no, total: total, items: lines,
          email: form.email, name: form.name || '', phone: form.phone || '',
          contact: form.contact || '', note: form.note || '', at: Date.now(), offline: true
        };
        write(LS.last, rec);
        var hist = read('tt_offline_orders', []);
        hist.unshift(rec);
        write('tt_offline_orders', hist.slice(0, 50));
        clearCart();
        notify(rec, form);
        return rec;
      }
      var map = {
        EMAIL_REQUIRED: '請填寫有效的電子郵件',
        EMPTY_CART: '購物車是空的',
        NO_VALID_ITEMS: '購物車裡沒有可購買的商品'
      };
      if (map[e.message]) throw new Error(map[e.message]);
      if (e.status === 404 && /place_order/.test(String(e.message))) {
        throw new Error('資料庫尚未建立（place_order 函式不存在），請先執行 SQL');
      }
      throw e;
    });
  }

  function lastOrder() { return read(LS.last, null); }

  /* ---------------- 通知 ---------------- */
  function notify(order, form) {
    if (!CFG.notifyUrl) return;
    var lines = (order.items || []).map(function (x) {
      return '・' + x.name + ' ×' + x.qty;
    }).join('\n');
    fetch(CFG.notifyUrl.replace(/\/$/, '') + '/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: CFG.notifyKey,
        type: 'order',
        order_no: order.order_no,
        total: order.total,
        name: form.name || '（未填）',
        email: form.email,
        phone: form.phone || '',
        contact: form.contact || '',
        note: form.note || '',
        items: lines
      })
    }).catch(function () { /* 通知失敗不影響下單 */ });
  }

  /* ---------------- 詢價 ---------------- */
  function submitInquiry(f) {
    return api('/rest/v1/rpc/submit_inquiry', {
      method: 'POST',
      body: {
        p_name: f.name || '',
        p_contact: f.contact,
        p_service: f.service || null,
        p_budget: f.budget || null,
        p_message: f.message || null
      }
    }).then(function (d) {
      if (CFG.notifyUrl) {
        fetch(CFG.notifyUrl.replace(/\/$/, '') + '/push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key: CFG.notifyKey, type: 'inquiry',
            name: f.name || '訪客', contact: f.contact,
            service: f.service, budget: f.budget, note: f.message
          })
        }).catch(function () {});
      }
      return d;
    });
  }

  /* ---------------- 事件 ---------------- */
  var subs = [];
  function onChange(fn) { subs.push(fn); }
  function emit() { subs.forEach(function (f) { try { f(cart()); } catch (e) {} }); }

  /* ---------------- 工具 ---------------- */
  function money(n) {
    var v = Number(n || 0);
    return 'NT$ ' + v.toLocaleString('zh-TW', { maximumFractionDigits: 0 });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function toast(msg, kind) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  /* ---------------- 匯出 ---------------- */
  global.TT = {
    CFG: CFG,
    // 認證
    signUp: signUp, signIn: signIn, signOut: signOut,
    currentUser: currentUser, restoreSession: restoreSession, myOrders: myOrders,
    // 資料
    listCategories: listCategories, listProducts: listProducts,
    getProduct: getProduct, getSettings: getSettings,
    // 購物車
    cart: cart, addToCart: addToCart, updateQty: updateQty,
    removeLine: removeLine, clearCart: clearCart,
    cartCount: cartCount, cartTotal: cartTotal,
    // 訂單
    placeOrder: placeOrder, lastOrder: lastOrder,
    submitInquiry: submitInquiry,
    // 事件
    onChange: onChange,
    // 工具
    money: money, esc: esc, qs: qs, toast: toast, api: api
  };

})(window);
