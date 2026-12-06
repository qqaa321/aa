# 任务：在绿界 ECPay 产生「ATM 虚拟账号」缴费信息

## 我给你的输入
我只会给你一个数字，例如「50」。
这个数字代表**数量**，也代表**订单金额**（该页面商品单价 1 元，输入 N，金额就是 NT$ N）。

如果我没给数字，先问我一句「数量是多少？」，等我回答再开始。不要自己假设。

---

## 每次执行前，先决定「收件人数据」

### 1. 邮箱：三组轮替（不要在页面随机乱挑，按顺序第 1 → 2 → 3 → 1 循环）

固定使用这三组，**按顺序轮替**，每次执行只用一个：

| 序 | 邮箱 |
|---|---|
| 1 | `314greens@gmail.com` |
| 2 | `fitmumrub@boxfi.uk` |
| 3 | `BrunoRutledgeyaj@gmx.com` |

- 当前序号存在本地文件 `.ecpay_mail_idx`（与脚本同目录），内容是 `0`～`2`。
- 每次执行：读取该文件 → 取第 `idx` 组 → 跑完后把 `idx = (idx + 1) % 3` 写回。
- 文件不存在时视为 `0`（用第 1 组）。
- 这个机制保证三组**轮流使用**，不会连续两次用同一组，也不会漏掉某一组。
- ❌ **不要再使用** 旧的 `yjiokn@gmail.com`。

### 2. 姓名：自动随机生成，繁体中文，先姓后名

从下表随机取「姓」+「名」组合。名字用 2 字，符合台湾常见命名习惯。

**姓（随机取一个）**
```
陳 林 黃 張 李 王 吳 劉 蔡 楊 許 鄭 謝 洪 邱 曾 廖 賴 徐 周 葉 蘇 莊 江 呂 何 蕭 羅 高 潘
```

**名（随机取两个字，可重复使用同一字库）**
```
雅婷 志明 佳穎 子軒 品睿 書維 佩珊 建宏 美玲 俊傑 淑芬 柏翰 怡君 冠宇 靜怡 家豪 詩涵 育誠
郁庭 承翰 巧薇 孟哲 語彤 仲恩 若晴 柏廷 心妍 定緯 采璇 立群 又瑄 韋志 曉彤 博文 妍希 哲宇
```

生成规则：
- 格式固定为 `姓 + 名`，例如 `陳雅婷`、`林柏翰`
- 每次执行重新生成一次，同一笔订单内不再变动
- 不要用「吳小安」「測試」「Test」这类一看就是假的字

### 3. 手机：09 开头，共 10 码

- 格式：`09` + 8 位数字，总计 10 码
- 第二位（09 后面的第三码）避开 `0`、`1`，避免明显无效号段，建议范围 `2`～`9`
- 示例：`0928374615`、`0983627149`
- 每次执行重新生成一次

---

## 你要做的事
用你的浏览器操作工具（Playwright / 浏览器 MCP / computer use，任一皆可）打开
`https://a.ecpay.tw/dmb2`，把下列流程一步步走完。每一步都要**等元素出现再操作**，不要凭固定秒数硬等。

### Step 1 商品页
- 目标元素：`input.input-num`（数量输入框）
- 用「原生 setter + 派发 input 事件」的方式赋值，避免 Vue 双向绑定没吃到：
  ```js
  const el = document.querySelector('input.input-num');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(el, '50');                       // 换成我给的数字
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  ```
- 确认页面合计金额已变成 NT$ <我的数字>
  （实际文案是「共 N 個商品 合計： NT. N 元」，用正则 `/合計[：:]\s*NT\.?\s*(\d+)/` 核对）
- 点「下一页」：`a.CM-btn.btn-fill`（该页通常是唯一的 btn-fill）
- 等待 URL 跳到 `form.cashier.ecpay.com.tw` 或 `cart.cashier.ecpay.com.tw`

> 注意：`https://a.ecpay.tw/dmb2` 会 302 到 `form.cashier.ecpay.com.tw/dmb2/<token>`，这是正常的，不要当成错误。

### Step 2 付款页（订购买受人信息）
用 placeholder 定位填三个栏位，值来自上面「每次执行前」生成的结果：
- 姓名：`input[placeholder="輸入訂購人姓名"]` → 随机中文姓名（如 `陳雅婷`）
- 手机：`input[placeholder="輸入訂購人手機號碼"]` → 随机 09 开头 10 码
- Email：`input[placeholder="輸入訂購人信箱"]` → 轮替选中的邮箱

然后：
1. 点付款方式 **「ATM虚拟账号」**：`a.CM-btn:has-text("ATM虛擬帳號")`
2. 勾选告知事项 — **关键**：不要点外层 `div.CM-checkbox`（它的 class 永远不变，没法判断状态）。要点里面真正的 checkbox 的 label：
   ```js
   const cb = document.querySelector('input[name="declaration"]');
   if (cb && !cb.checked) cb.closest('label')?.click() || cb.click();
   ```
   确认 `document.querySelector('input[name="declaration"]').checked === true` 才继续。
3. 点「确认付款」— **关键**：页面上有多颗 `a.CM-btn.btn-fill`（含「云端发票」等），**必须遍历筛选 innerText 含「確認付款」的那一颗**，不能直接取第一个：
   ```js
   [...document.querySelectorAll('a.CM-btn.btn-fill')]
     .find(e => (e.innerText||'').replace(/\s/g,'').includes('確認付款'))
     ?.click();
   ```
- 等待跳转到 `payment.ecpay.com.tw`，且出现 `#ATMPaySubmit`

### Step 3 ATM 页
- 银行下拉选单：`select`，选 **「其他金融機構」**
  （用 label 文字匹配，不要靠固定 index。找不到就用 index 3。）

  > 实测选项结构：`[{v:'',t:'請選擇銀行'}, {v:'10002@17@ATM_PANHSIN',t:'板信銀行'}, {v:'10002@5@ATM_BOT',t:'台灣銀行'}, {v:'10002@17@ATM_PANHSIN',t:'其他金融機構'}, ...]`
  > 注意「其他金融機構」的值跟「板信銀行」一模一样，所以**一定要用文字匹配**，不能用 value 匹配。

- **关键陷阱**：选完之后会弹出一个「跨行手续费 15 元」的提示 modal，**它会盖住按钮导致点击看似失败 / timeout**。
  必须先把 modal 关掉：点 `#btnClose`（在 `div.simplert` 里面），等 modal 消失。
  关完再确认一次 `#btnClose` 是否仍可见，若仍可见再点一次。
- 点「取得缴费账号」：`#ATMPaySubmit`
- 等待结果页出现「缴費帳號」「繳費銀行」文字

### Step 4 抓取结果
结果页会跳到 `cart.cashier.ecpay.com.tw/form/payment/ecpay/callback/return`，页面文字结构如下：

```
交易待付款
訂單編號：
11458252
訂單金額：
NT$ 60
繳費帳號：
9900142681534152
繳費銀行：
118 板信商業銀行
繳費期限：
2026/12/07
```

从整页文字用正则抓三项（**用繁体关键字**，简体关键字会抓不到）：

```js
const t = document.body.innerText;
const amount = (t.match(/訂單金額[：:]\s*(NT\$\s*\d+)/) || [])[1] || '';
const acct   = (t.match(/繳費帳號[：:]\s*(\d{10,20})/) || [])[1] || '';
const bank   = (t.match(/繳費銀行[：:]\s*([^\n]+)/)  || [])[1] || '';
```

如果正则抓不到，退回用 `div.info-box` 逐项取，仍失败才算异常。
另外顺便抓 `訂單編號`（8 位数字）用于回报，但不列入最终输出。

---

## 输出格式
**只回我下面三行，不要其他说明、不要过程汇报、不要 markdown 表格：**

```
订单金额：
NT$ <数字>

缴费账号：
<账号>

缴费银行：
<银行>
```

规则：
- 数字保留原样，不要加千分位
- 缴費帳號是 16 位数字，原样输出，不要截断、不要加空格
- 缴費銀行原样输出（含银行代码，如 `118 板信商業銀行`）
- 三项任一抓不到，就只回「抓取失败：<哪一项>，当时 URL：<url>」，不要瞎编数字

## 注意事项
- 这是真实下单，每跑一次会生成一笔真实订单记录，不要重复跑。
- 「其他金融机构」实际转账会被收跨行手续费 15 元，这个不用特别提醒我。
- 如果任一步骤找不到元素，**先等最多 10 秒重试一次**（SPA 渲染慢），还不行就告诉我卡在哪一步、当时 URL 是什么、页面上有哪些按钮文字。不要自己瞎猜改选择器。
- 移动端/headless 环境要注意：`--no-sandbox`、`--disable-dev-shm-usage`，并设置 viewport 约 420x900、`locale='zh-TW'`、iPhone UA，更贴近真实行动版页面。
- 语言环境务必是 `zh-TW`，否则绿界可能回英文或简体页面，关键字会抓不到。
- 剪贴板可选：如果环境支持 `navigator.clipboard` 且有 HTTPS 上下文，把上面三行写进剪贴板；不支持就跳过，不要报错中断流程。
