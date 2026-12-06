#!/usr/bin/env node
/**
 * Time Traveler — Telegram → 綠界 ATM 帳號 產生器
 *
 * 用法：
 *   1. 複製 .env.example 為 .env，填入 TG_TOKEN
 *   2. npm install
 *   3. node bot.js
 *   4. 在 Telegram 對 Bot 打「60」→ 回你三行
 *
 * 環境變數：
 *   TG_TOKEN    Telegram Bot token（@BotFather 取得）
 *   TG_ALLOW    （選填）只允許這個 chat_id 使用，避免陌生人亂跑
 *   MAIL_STATE  （選填）信箱輪替狀態檔路徑，預設 .ecpay_mail_idx
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

/* ---------- .env 讀取（不裝 dotenv） ---------- */
(function loadEnv() {
  const p = path.join(__dirname, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    if (!process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
})();

const TG_TOKEN = process.env.TG_TOKEN || '';
const TG_ALLOW = (process.env.TG_ALLOW || '').trim();
const MAIL_STATE = process.env.MAIL_STATE || path.join(__dirname, '.ecpay_mail_idx');

if (!TG_TOKEN) {
  console.error('缺少 TG_TOKEN，請在 .env 設定');
  process.exit(1);
}

/* ---------- 三組信箱，輪替 ---------- */
const MAILS = [
  '314greens@gmail.com',
  'fitmumrub@boxfi.uk',
  'BrunoRutledgeyaj@gmx.com'
];

function nextMail() {
  let idx = 0;
  try {
    if (fs.existsSync(MAIL_STATE)) {
      const n = parseInt(fs.readFileSync(MAIL_STATE, 'utf8').trim(), 10);
      if (!isNaN(n) && n >= 0 && n < MAILS.length) idx = n;
    }
  } catch (_) {}
  const mail = MAILS[idx];
  try {
    fs.writeFileSync(MAIL_STATE, String((idx + 1) % MAILS.length), 'utf8');
  } catch (e) {
    console.error('寫入信箱狀態失敗：', e.message);
  }
  return { mail, index: idx };
}

/* ---------- 隨機中文姓名（先姓後名，2 字名） ---------- */
const SURNAMES = '陳林黃張李王吳劉蔡楊許鄭謝洪邱曾廖賴徐周葉蘇莊江呂何蕭羅高潘'.split('');
const GIVEN = [
  '雅婷','志明','佳穎','子軒','品睿','書維','佩珊','建宏','美玲','俊傑','淑芬','柏翰',
  '怡君','冠宇','靜怡','家豪','詩涵','育誠','郁庭','承翰','巧薇','孟哲','語彤','仲恩',
  '若晴','柏廷','心妍','定緯','采璇','立群','又瑄','韋志','曉彤','博文','妍希','哲宇'
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function randomName() {
  return pick(SURNAMES) + pick(GIVEN);
}

/* ---------- 隨機手機：09 開頭共 10 碼 ---------- */
function randomPhone() {
  const third = String(2 + Math.floor(Math.random() * 8)); // 2~9
  let rest = '';
  for (let i = 0; i < 7; i++) rest += Math.floor(Math.random() * 10);
  return '09' + third + rest;
}

/* ---------- 呼叫綠界（Playwright） ---------- */
async function runEcpay(qty) {
  const { chromium } = require('playwright');

  const buyer = {
    name: randomName(),
    phone: randomPhone(),
    mail: nextMail()
  };
  console.log(`[ecpay] qty=${qty} name=${buyer.name} phone=${buyer.phone} mail=${buyer.mail.mail} (#${buyer.mail.index + 1})`);

  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const ctx = await browser.newContext({
    viewport: { width: 420, height: 900 },
    locale: 'zh-TW',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);

  try {
    /* Step 1 */
    await page.goto('https://a.ecpay.tw/dmb2', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('input.input-num', { timeout: 20000 });

    await page.evaluate((q) => {
      const el = document.querySelector('input.input-num');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, String(q));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
    }, qty);
    await page.waitForTimeout(1500);

    const bodyText = await page.innerText('body');
    const total = bodyText.match(/合計[：:]\s*NT\.?\s*(\d+)/);
    if (!total || Number(total[1]) !== Number(qty)) {
      throw new Error(`金額未套用，頁面顯示：${total ? total[1] : '抓不到'}，應為 ${qty}`);
    }

    await page.click('a.CM-btn.btn-fill', { timeout: 15000 });
    await page.waitForURL(/cashier\.ecpay\.com\.tw/, { timeout: 30000 });
    await page.waitForTimeout(2500);

    /* Step 2 */
    await page.waitForSelector('input[placeholder="輸入訂購人姓名"]', { timeout: 20000 });
    await page.fill('input[placeholder="輸入訂購人姓名"]', buyer.name);
    await page.fill('input[placeholder="輸入訂購人手機號碼"]', buyer.phone);
    await page.fill('input[placeholder="輸入訂購人信箱"]', buyer.mail.mail);
    await page.waitForTimeout(600);

    await page.click('a.CM-btn:has-text("ATM虛擬帳號")', { timeout: 15000 });
    await page.waitForTimeout(1200);

    const declared = await page.evaluate(() => {
      const cb = document.querySelector('input[name="declaration"]');
      if (!cb) return 'no-cb';
      if (!cb.checked) {
        const lbl = cb.closest('label');
        if (lbl) lbl.click(); else cb.click();
      }
      return document.querySelector('input[name="declaration"]').checked;
    });
    if (declared !== true) throw new Error('告知事項未勾選成功');
    await page.waitForTimeout(500);

    const clicked = await page.evaluate(() => {
      const t = [...document.querySelectorAll('a.CM-btn.btn-fill')]
        .find((e) => (e.innerText || '').replace(/\s/g, '').includes('確認付款'));
      if (t) { t.click(); return true; }
      return false;
    });
    if (!clicked) throw new Error('找不到「確認付款」按鈕');

    await page.waitForURL(/payment\.ecpay\.com\.tw/, { timeout: 35000 });
    await page.waitForTimeout(2500);

    /* Step 3 */
    await page.waitForSelector('#ATMPaySubmit', { timeout: 20000 });
    const bankOk = await page.evaluate(() => {
      const sel = document.querySelector('select');
      if (!sel) return false;
      const opt = [...sel.options].find((o) => o.textContent.trim().includes('其他金融機構'));
      if (opt) {
        sel.value = opt.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      return false;
    });
    if (!bankOk) throw new Error('找不到「其他金融機構」選項');
    await page.waitForTimeout(1800);

    // 關閉跨行手續費 modal
    for (let i = 0; i < 3; i++) {
      const closed = await page.evaluate(() => {
        const btn = document.querySelector('#btnClose');
        if (btn && btn.offsetParent !== null) { btn.click(); return true; }
        return false;
      });
      if (closed) await page.waitForTimeout(900);
      else break;
    }

    await page.waitForSelector('#ATMPaySubmit', { timeout: 12000 });
    await page.click('#ATMPaySubmit', { timeout: 15000 });
    await page.waitForTimeout(6000);

    /* Step 4 */
    const text = await page.innerText('body');
    const amount = (text.match(/訂單金額[：:]\s*(NT\$\s*\d+)/) || [])[1] || '';
    const acct = (text.match(/繳費帳號[：:]\s*(\d{10,20})/) || [])[1] || '';
    const bank = (text.match(/繳費銀行[：:]\s*([^\n]+)/) || [])[1] || '';
    const orderNo = (text.match(/訂單編號[：:]\s*(\d{6,20})/) || [])[1] || '';

    if (!amount || !acct || !bank) {
      throw new Error(`抓取失敗：金額=${amount || '空'} 帳號=${acct || '空'} 銀行=${bank || '空'}｜URL=${page.url()}`);
    }

    return { amount: amount.replace(/\s+/g, ' ').trim(), acct: acct.trim(), bank: bank.trim(), orderNo, buyer };
  } finally {
    await browser.close();
  }
}

/* ---------- Telegram 收發 ---------- */
function tg(method, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: `/bot${TG_TOKEN}/${method}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
      timeout: 30000
    }, (res) => {
      let buf = '';
      res.on('data', (c) => (buf += c));
      res.on('end', () => {
        try {
          const j = JSON.parse(buf);
          if (!j.ok) reject(new Error(j.description || buf.slice(0, 200)));
          else resolve(j.result);
        } catch (e) { reject(new Error(buf.slice(0, 200))); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('telegram timeout')));
    req.write(data);
    req.end();
  });
}

const send = (chatId, text) => tg('sendMessage', {
  chat_id: chatId,
  text,
  disable_web_page_preview: true
});

let busy = false;
let offset = 0;

async function poll() {
  try {
    const updates = await tg('getUpdates', { offset, timeout: 30, allowed_updates: ['message'] });
    for (const u of updates) {
      offset = u.update_id + 1;
      const msg = u.message;
      if (!msg || !msg.text) continue;
      const chatId = msg.chat.id;
      const text = msg.text.trim();

      if (TG_ALLOW && String(chatId) !== TG_ALLOW) {
        await send(chatId, `此 Bot 未開放使用。\n你的 chat_id：${chatId}`);
        continue;
      }

      if (text === '/start' || text === '/help') {
        await send(chatId, `綠界 ATM 帳號產生器\n\n直接輸入數量，例如：\n60\n\n會回你三行：訂單金額 / 繳費帳號 / 繳費銀行。\n（每跑一次 = 一筆真實訂單，請勿重複跑）\n\n你的 chat_id：${chatId}`);
        continue;
      }

      const qty = parseInt(text, 10);
      if (!Number.isFinite(qty) || qty <= 0 || qty > 30000) {
        await send(chatId, '請輸入 1～30000 的數字（數量＝金額）。');
        continue;
      }

      if (busy) {
        await send(chatId, '上一次還在跑，請稍等。');
        continue;
      }

      busy = true;
      await send(chatId, `開始產生 NT$ ${qty} 的 ATM 帳號，約需 30～60 秒…`);
      try {
        const r = await runEcpay(qty);
        await send(chatId, `订单金额：\n${r.amount}\n\n缴费账号：\n${r.acct}\n\n缴费银行：\n${r.bank}`);
        if (r.orderNo) console.log(`[ok] 訂單 ${r.orderNo}｜${r.amount}｜${r.acct}｜${r.bank}`);
      } catch (e) {
        console.error('[fail]', e.message);
        await send(chatId, `產生失敗：${e.message}`);
      } finally {
        busy = false;
      }
    }
  } catch (e) {
    if (!/409|timeout|socket hang up/i.test(String(e.message))) {
      console.error('[poll]', e.message);
    }
  } finally {
    setTimeout(poll, 1200);
  }
}

(async () => {
  try {
    const me = await tg('getMe', {});
    console.log(`Bot 已上線：@${me.username}`);
  } catch (e) {
    console.error('Bot token 無效：', e.message);
    process.exit(1);
  }
  console.log('等待訊息中…（在 Telegram 對 Bot 打「/start」或直接打數量）');
  poll();
})();
