/**
 * Time Traveler — LINE 訂單通知 Worker
 *
 * 端點：
 *   GET  /           健康資訊
 *   GET  /health     健康檢查
 *   POST /push       網站下單 / 詢價後呼叫，推播到店長 LINE
 *   POST /webhook    LINE 官方回呼（加好友自動回 userId）
 *
 * 環境變數（Secrets）：
 *   LINE_TOKEN    LINE Channel access token
 *   LINE_SECRET   LINE Channel secret（驗證 webhook 簽章）
 *   OWNER_ID      接收通知的 LINE userId
 *   PUSH_KEY      網站呼叫 /push 用的密鑰
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS
    }
  });
}

/* ---------------- LINE API ---------------- */
async function linePush(env, to, messages) {
  const r = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${env.LINE_TOKEN}`
    },
    body: JSON.stringify({ to, messages })
  });
  const text = await r.text();
  return { ok: r.ok, status: r.status, body: text };
}

async function lineReply(env, replyToken, messages) {
  return fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${env.LINE_TOKEN}`
    },
    body: JSON.stringify({ replyToken, messages })
  });
}

/* ---------------- 簽章驗證 ---------------- */
async function verifySignature(secret, body, signature) {
  if (!signature) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const b64 = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return b64 === signature;
}

/* ---------------- 訊息組裝 ---------------- */
function money(n) {
  const v = Number(n || 0);
  return 'NT$ ' + v.toLocaleString('en-US');
}

function buildOrderMessage(d) {
  const lines = [];
  lines.push(`🛒 新訂單 ${d.order_no || ''}`);
  lines.push('');
  if (d.name) lines.push(`客戶　${d.name}`);
  if (d.email) lines.push(`Email　${d.email}`);
  if (d.phone) lines.push(`手機　${d.phone}`);
  if (d.contact) lines.push(`LINE　${d.contact}`);
  if (d.items) {
    lines.push('');
    lines.push('—— 項目 ——');
    lines.push(d.items);
  }
  lines.push('');
  if (d.total != null) lines.push(`合計　${money(d.total)}`);
  if (d.note) {
    lines.push('');
    lines.push('備註：' + d.note);
  }
  return lines.join('\n');
}

function buildInquiryMessage(d) {
  const lines = [];
  lines.push('💬 新詢價訊息');
  lines.push('');
  if (d.name) lines.push(`稱呼　${d.name}`);
  if (d.contact) lines.push(`聯絡　${d.contact}`);
  if (d.service) lines.push(`想問　${d.service}`);
  if (d.budget) lines.push(`預算　${d.budget}`);
  if (d.note) {
    lines.push('');
    lines.push('內容：');
    lines.push(d.note);
  }
  return lines.join('\n');
}

/* ---------------- 主處理 ---------------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    /* -- 健康檢查 -- */
    if (path === '/' || path === '/health') {
      return json({
        ok: true,
        service: 'time-traveler-notify',
        hasToken: !!env.LINE_TOKEN,
        hasOwner: !!env.OWNER_ID,
        time: new Date().toISOString()
      });
    }

    /* -- 推播 -- */
    if (path === '/push' && request.method === 'POST') {
      let d;
      try {
        d = await request.json();
      } catch (e) {
        return json({ ok: false, error: 'bad_json' }, 400);
      }

      if (!env.PUSH_KEY || d.key !== env.PUSH_KEY) {
        return json({ ok: false, error: 'unauthorized' }, 401);
      }

      const to = d.to || env.OWNER_ID;
      if (!to) return json({ ok: false, error: 'no_recipient' }, 400);
      if (!env.LINE_TOKEN) return json({ ok: false, error: 'no_token' }, 500);

      const text = d.type === 'inquiry'
        ? buildInquiryMessage(d)
        : buildOrderMessage(d);

      const r = await linePush(env, to, [{ type: 'text', text }]);
      return json({ ok: r.ok, status: r.status, body: r.body }, r.ok ? 200 : 502);
    }

    /* -- LINE webhook -- */
    if (path === '/webhook' && request.method === 'POST') {
      const body = await request.text();
      const sig = request.headers.get('x-line-signature');

      let valid = true;
      if (env.LINE_SECRET) {
        valid = await verifySignature(env.LINE_SECRET, body, sig);
      }
      if (!valid) return json({ ok: false, error: 'bad_signature' }, 403);

      let payload;
      try { payload = JSON.parse(body); } catch (e) { return json({ ok: true }); }

      const events = payload.events || [];
      for (const ev of events) {
        const uid = ev.source && ev.source.userId;

        if (ev.type === 'follow' && uid) {
          await lineReply(env, ev.replyToken, [{
            type: 'text',
            text: `你好，這裡是 Time Traveler 👋\n\n你的 LINE User ID：\n${uid}\n\n把上面這串貼給工作人員即可開通通知。`
          }]);
        }

        if (ev.type === 'message' && ev.message && ev.message.type === 'text' && uid) {
          const t = (ev.message.text || '').trim().toLowerCase();
          if (t === 'id' || t === 'myid' || t === '我的id') {
            await lineReply(env, ev.replyToken, [{
              type: 'text',
              text: `你的 LINE User ID：\n${uid}`
            }]);
          }
        }
      }

      return json({ ok: true });
    }

    return json({ ok: false, error: 'not_found' }, 404);
  }
};
