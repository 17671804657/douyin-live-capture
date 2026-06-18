/**
 * bridge.js v0.4.1 — ISOLATED world 桥接 + 会话存储池
 *
 * 双重职责：
 *   1) 接收 content.js (MAIN world) 的 postMessage，转发给 background
 *   2) 充当"会话存储池"：数据存在这里，跟随页面生命周期。
 *      popup 只是一个查看器——开关 popup 不影响记录，
 *      关闭/刷新网页才清空数据。
 *
 * 消息协议（双向）：
 *   content → bridge (postMessage) : { source, type, data, ts, ... }
 *   bridge  → bg      (sendMessage): 同上 + 持有快照
 *   bg      → bridge  (sendMessage): { cmd: 'snapshot' | 'subscribe' }
 *   bridge  → bg      (sendMessage): { cmd: 'data', snapshot, since } 或 { cmd: 'delta', msgs:[] }
 */
(() => {
  'use strict';

  const SNAPSHOT_CAP = 3000;   // 快照上限，防止内存无限增长（FIFO 丢旧）
  const SOURCE_TAG = 'douyin-live-capture';

  // 会话存储：chat 与 gift 全量（受上限约束）
  const session = {
    danmu: [],     // {ts, nickname, uid, content, userLevel, fansLevel, fansClub, payGrade}
    gifts: [],     // 原始 gift 消息（含 ts）
    seq: 0,        // 自增序列号，供 popup 按序增量拉取
    startedAt: Date.now(),
  };

  // ========== 接收 content.js 的消息 ==========
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== SOURCE_TAG) return;

    // 只存我们关心的类型
    if (msg.type === 'chat') {
      session.danmu.push(msg);
      if (session.danmu.length > SNAPSHOT_CAP) {
        session.danmu.splice(0, session.danmu.length - SNAPSHOT_CAP);
      }
      session.seq++;
    } else if (msg.type === 'gift') {
      session.gifts.push(msg);
      if (session.gifts.length > SNAPSHOT_CAP) {
        session.gifts.splice(0, session.gifts.length - SNAPSHOT_CAP);
      }
      session.seq++;
    } else {
      // 其它类型不存，但仍转给 background（用于状态指示等）
      session.seq++;
    }

    // 实时转发给 background（增量）
    try {
      chrome.runtime.sendMessage({ source: SOURCE_TAG, delta: msg });
    } catch (e) {
      // Service Worker 可能未启动，忽略
    }
  });

  // ========== 响应 background / popup 的拉取请求 ==========
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.cmd !== 'getSnapshot') return;
    // 返回当前全量快照（深拷贝，避免 popup 修改污染）
    sendResponse({
      source: SOURCE_TAG,
      cmd: 'snapshot',
      danmu: session.danmu.slice(),
      gifts: session.gifts.slice(),
      seq: session.seq,
      startedAt: session.startedAt,
    });
    return false;  // 同步响应
  });

  console.log('[DouyinCapture] bridge session store ready');
})();
