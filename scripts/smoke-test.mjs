/**
 * smoke-test.mjs — 扩展端到端冒烟测试（无浏览器自动化框架，纯 CDP）
 *
 * 前置：Edge 已用调试端口启动并 --load-extension 加载本扩展目录，例如：
 *   msedge.exe --remote-debugging-port=9223 \
 *     --user-data-dir=<临时目录> \
 *     --load-extension=<本仓库根目录> \
 *     --disable-extensions-except=<本仓库根目录> --no-first-run about:blank
 *
 * 流程：
 *   1. 连接 CDP，打开 live.douyin.com（自动跳转到直播间）
 *   2. 收集页面 console，验证 content.js / bridge.js 注入且无报错
 *   3. 找到扩展 SW 得到扩展 ID，打开 chrome-extension://<id>/popup.html
 *   4. 等待数据积累后读取 popup DOM 的弹幕/礼物计数与连接状态
 *
 * 通过标准：
 *   - content.js 打出 "ready. room="；bridge 打出 "session store ready"
 *   - popup 状态为已连接且弹幕计数 > 0（证明 MAIN→bridge→SW→popup 全链路）
 */
const PORT = Number(process.env.CDP_PORT || 9223);
const LIVE_URL = process.env.LIVE_URL || 'https://live.douyin.com';
const WAIT_DATA_MS = Number(process.env.WAIT_DATA_MS || 30000);
const base = `http://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[smoke]', ...a);

async function jfetch(path) {
  const r = await fetch(base + path);
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  return r.json();
}

function openWs(url) {
  return new Promise((resolve, reject) => {
    const s = new WebSocket(url);
    s.onopen = () => resolve(s);
    s.onerror = () => reject(new Error(`无法连接 ${url}`));
  });
}

function makeCdp(ws) {
  let seq = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else {
      for (const fn of listeners) fn(msg);
    }
  };
  return {
    send(method, params = {}, sessionId) {
      const id = ++seq;
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    on(fn) { listeners.push(fn); },
  };
}

function argText(args) {
  return (args || [])
    .map((a) => (a.value !== undefined ? String(a.value) : (a.description || `<${a.type}>`)))
    .join(' ');
}

async function main() {
  // 1. 等待调试端口就绪
  let version;
  for (let i = 0; i < 20; i++) {
    try { version = await jfetch('/json/version'); break; } catch { await sleep(1000); }
  }
  if (!version) throw new Error('调试端口未就绪');
  log('browser =', version.Browser);

  const ws = await openWs(version.webSocketDebuggerUrl);
  const cdp = makeCdp(ws);

  // 2. 打开直播间页并收集 console / 异常
  const { targetId: liveId } = await cdp.send('Target.createTarget', { url: LIVE_URL });
  const { sessionId: liveSession } = await cdp.send('Target.attachToTarget', { targetId: liveId, flatten: true });
  await cdp.send('Runtime.enable', {}, liveSession);
  await cdp.send('Page.enable', {}, liveSession);

  const consoleLines = [];
  const exceptions = [];
  cdp.on((msg) => {
    if (msg.sessionId !== liveSession) return;
    if (msg.method === 'Runtime.consoleAPICalled') {
      consoleLines.push({ level: msg.params.type, text: argText(msg.params.args) });
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      exceptions.push((d.exception && (d.exception.description || d.exception.value)) || d.text);
    }
  });

  // 3. 等扩展 SW 出现（onInstalled 会拉起 background）→ 取扩展 ID
  let extId = null;
  for (let i = 0; i < 15 && !extId; i++) {
    const targets = await jfetch('/json/list');
    const sw = targets.find((t) => t.type === 'service_worker' && /^chrome-extension:\/\//.test(t.url));
    if (sw) extId = sw.url.match(/^chrome-extension:\/\/([^/]+)/)[1];
    else await sleep(1000);
  }
  if (!extId) throw new Error('未找到扩展 Service Worker（扩展未加载？）');
  log('extension id =', extId);

  // 等直播间页跳转/注入完成
  await sleep(8000);

  // 4. 打开 popup 页（作为普通标签页打开，popup.js 逻辑照常运行）
  const { targetId: popupId } =
    await cdp.send('Target.createTarget', { url: `chrome-extension://${extId}/popup.html` });
  const { sessionId: popupSession } = await cdp.send('Target.attachToTarget', { targetId: popupId, flatten: true });
  await cdp.send('Runtime.enable', {}, popupSession);
  const popupConsole = [];
  cdp.on((msg) => {
    if (msg.sessionId === popupSession && msg.method === 'Runtime.consoleAPICalled') {
      popupConsole.push({ level: msg.params.type, text: argText(msg.params.args) });
    }
  });

  // 5. 等数据积累后读取 popup DOM
  log(`等待 ${WAIT_DATA_MS / 1000}s 数据积累...`);
  await sleep(WAIT_DATA_MS);

  const { result } = await cdp.send('Runtime.evaluate', {
    expression: `JSON.stringify({
      statusText: document.querySelector('#statusText')?.textContent,
      statusDot: document.querySelector('#statusDot')?.className,
      version: document.querySelector('#extVersion')?.textContent,
      danmuCount: document.querySelector('#danmuCount')?.textContent,
      danmuShown: document.querySelector('#danmuShown')?.textContent,
      giftDiamond: document.querySelector('#giftTotalDiamond')?.textContent,
      giftCount: document.querySelector('#giftTotalCount')?.textContent,
      giftSenders: document.querySelector('#giftSenders')?.textContent,
      firstDanmu: document.querySelector('.danmu-item .danmu-body')?.textContent || null,
    })`,
    returnByValue: true,
  }, popupSession);
  const popup = JSON.parse(result.value);
  log('popup 状态:', popup);

  // 6. 汇总判定
  const captureLogs = consoleLines.filter((l) => l.text.includes('[DouyinCapture]'));
  log('--- content/bridge console ---');
  for (const l of captureLogs) log(`  [${l.level}] ${l.text.slice(0, 160)}`);
  if (popupConsole.length) {
    log('--- popup console ---');
    for (const l of popupConsole) log(`  [${l.level}] ${l.text.slice(0, 160)}`);
  }
  if (exceptions.length) {
    log('--- 页面异常 ---');
    for (const e of exceptions) log('  ', String(e).slice(0, 300));
  }

  const checks = {
    'content.js 注入 (ready. room=)': captureLogs.some((l) => l.text.includes('ready. room=')),
    '三组 hook 安装': ['XHR prototype hooked', 'WebSocket prototype hooked'].every((k) => captureLogs.some((l) => l.text.includes(k))),
    'bridge.js 注入': captureLogs.some((l) => l.text.includes('bridge session store ready')),
    'popup 版本正确': popup.version === 'v0.4.8',
    'popup 已连接 (绿灯)': /dot-live/.test(popup.statusDot || ''),
    '弹幕数据流入': Number((popup.danmuCount || '0').replace(/,/g, '')) > 0,
  };

  log('--- 检查项 ---');
  let pass = true;
  for (const [name, ok] of Object.entries(checks)) {
    log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`);
    if (!ok) pass = false;
  }
  log(pass ? '=> 冒烟测试通过' : '=> 冒烟测试失败');
  process.exit(pass ? 0 : 1);
}

main().catch((e) => { console.error('[smoke] FATAL:', e.message); process.exit(1); });
