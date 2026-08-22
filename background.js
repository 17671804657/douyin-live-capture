/**
 * background.js — Service Worker (v0.4.6)
 *
 * 纯中转层，不持有任何业务数据（数据在 bridge 跟随页面存活）。
 *
 * 职责：
 *   1) popup 打开 → 向 content tab 请求快照（getSnapshot）→ 回传给 popup
 *   2) bridge 实时增量（delta）→ 转发给在线的 popup port
 *
 * 自愈机制：
 *   - subscribe 时 getSnapshot 失败（"Receiving end does not exist"）→ 当场补注入
 *     content scripts（proto_decoder+content @MAIN、bridge @ISOLATED）→ 立即重取快照。
 *     覆盖「扩展 reload 后存量 tab 的 bridge 被销毁但 Chrome 不自动重注入」的场景。
 *   - onInstalled 对存量 live tab 补注入（覆盖版本更新场景），复用 injectContentScripts。
 *
 * popup 关闭/重开不影响记录：bridge 始终在页面里存着。
 */
'use strict';

let popupPort = null;
let popupTabId = null;  // popup 关联的内容页 tabId

/** 向指定 tab 补注入 content scripts（幂等：bridge/content 内部守卫防重复执行） */
async function injectContentScripts(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['proto_decoder.js', 'content.js'],
    world: 'MAIN',
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['bridge.js'],
    world: 'ISOLATED',
  });
}

/** getSnapshot 失败且是"接收端不存在"时，当场补注入再重取快照 */
async function getSnapshotWithRecovery(tabId) {
  try {
    return await sendToTab(tabId, { cmd: 'getSnapshot' });
  } catch (e) {
    const msg = String(e && e.message || e);
    if (/Receiving end does not exist/i.test(msg)) {
      try {
        await injectContentScripts(tabId);
      } catch (e2) {
        // 注入失败不静默吞掉，输出到 SW console 便于诊断
        console.warn('[DouyinLiveCapture] injectContentScripts failed:', e2);
      }
      return await sendToTab(tabId, { cmd: 'getSnapshot' });
    }
    throw e;
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'popup') return;
  popupPort = port;

  port.onMessage.addListener(async (req) => {
    // popup 告知它当前监听的内容页 tabId，用于定向请求快照
    if (req && req.cmd === 'subscribe' && typeof req.tabId === 'number') {
      popupTabId = req.tabId;
      // 立即向该 tab 的 bridge 拉一次快照（失败自动补注入自愈）
      try {
        const snap = await getSnapshotWithRecovery(req.tabId);
        if (popupPort) popupPort.postMessage({ cmd: 'snapshot', snapshot: snap });
      } catch (e) {
        if (popupPort) popupPort.postMessage({ cmd: 'snapshot', error: String(e && e.message || e) });
      }
    }
  });

  port.onDisconnect.addListener(() => {
    if (popupPort === port) {
      popupPort = null;
      popupTabId = null;
    }
  });
});

// 扩展安装/更新时，对已打开的直播 tab 补注入（覆盖版本更新后存量 tab 无 bridge）
chrome.runtime.onInstalled.addListener(() => {
  chrome.tabs.query({ url: ['*://live.douyin.com/*', '*://www.douyin.com/*/live/*'] }, (tabs) => {
    for (const tab of tabs) {
      if (tab.id != null) {
        injectContentScripts(tab.id).catch((e) => {
          console.warn('[DouyinLiveCapture] onInstalled inject failed:', e);
        });
      }
    }
  });
});

// bridge 的增量消息 → 转给在线 popup
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.source === 'douyin-live-capture' && msg.delta && popupPort) {
    // 来源校验：只转发抖音直播域 tab 的 bridge 消息，防其它来源伪造 delta
    const url = (sender && sender.tab && sender.tab.url) || '';
    if (!/^https?:\/\/(live\.douyin\.com|www\.douyin\.com)\//.test(url)) {
      console.warn('[DouyinLiveCapture] dropped delta from unexpected sender:', url || '(no url)');
      return;
    }
    try {
      popupPort.postMessage({ cmd: 'delta', msg: msg.delta });
    } catch (e) { /* port 失效，忽略 */ }
  }
});

/** 向指定 tab 发送消息并等待 Promise 响应 */
function sendToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (resp) => {
      const err = chrome.runtime.lastError;
      if (err) reject(new Error(err.message));
      else resolve(resp);
    });
  });
}

console.log('[DouyinLiveCapture] Background service worker started (relay)');
