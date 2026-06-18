/**
 * background.js — Service Worker (v0.4.1)
 *
 * 纯中转层，不持有任何业务数据（数据在 bridge 跟随页面存活）。
 *
 * 职责：
 *   1) popup 打开 → 向 content tab 请求快照（getSnapshot）→ 回传给 popup
 *   2) bridge 实时增量（delta）→ 转发给在线的 popup port
 *
 * popup 关闭/重开不影响记录：bridge 始终在页面里存着。
 */
'use strict';

let popupPort = null;
let popupTabId = null;  // popup 关联的内容页 tabId

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'popup') return;
  popupPort = port;

  port.onMessage.addListener(async (req) => {
    // popup 告知它当前监听的内容页 tabId，用于定向请求快照
    if (req && req.cmd === 'subscribe' && typeof req.tabId === 'number') {
      popupTabId = req.tabId;
      // 立即向该 tab 的 bridge 拉一次快照
      try {
        const snap = await sendToTab(req.tabId, { cmd: 'getSnapshot' });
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

// bridge 的增量消息 → 转给在线 popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.source === 'douyin-live-capture' && msg.delta && popupPort) {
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
