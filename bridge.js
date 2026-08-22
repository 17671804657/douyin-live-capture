/**
 * bridge.js v0.4.6 — ISOLATED world 桥接 + 会话存储池
 *
 * 双重职责：
 *   1) 接收 content.js (MAIN world) 的 postMessage，转发给 background
 *   2) 充当"会话存储池"：数据存在这里，跟随页面生命周期。
 *      popup 只是一个查看器——开关 popup 不影响记录，
 *      关闭/刷新网页才清空数据。
 *
 * 消息协议（双向）：
 *   content → bridge (postMessage) : { source, type, data, ts, token, ... }
 *       token 为 content 启动时生成的握手凭据，bridge 校验后才接收（防伪造）
 *   bridge → content (postMessage) : { source: '...:bridge', type: '__token_request__' }
 *   bridge  → bg      (sendMessage): 同上 + 持有快照
 *   bg      → bridge  (sendMessage): { cmd: 'snapshot' | 'subscribe' }
 *   bridge  → bg      (sendMessage): { cmd: 'data', snapshot, since } 或 { cmd: 'delta', msgs:[] }
 */
(() => {
  'use strict';

  // 幂等守卫 + 活性校验：
  // 扩展 reload + 页面不刷新时，ISOLATED world 的 globalThis 标记会残留，
  // 但旧 world 的 chrome API 已失效（绑定已销毁的旧扩展实例）。
  // 只查标记会导致 background 补注入被残留守卫拦截 → listener 永不注册 → 重试死循环。
  // 因此必须同时校验 chrome API 活性：残留但死 → 重跑；全新 → 重跑；活着重复注入 → 拦截。
  if (globalThis.__dyBridgeReady && isEnvAlive()) return;
  globalThis.__dyBridgeReady = true;

  function isEnvAlive() {
    try {
      return typeof chrome !== 'undefined' && !!chrome.runtime && !!chrome.runtime.id;
    } catch (e) {
      return false;
    }
  }

  const SNAPSHOT_CAP = 3000;   // 快照上限，防止内存无限增长（FIFO 丢旧）
  const SOURCE_TAG = 'douyin-live-capture';
  const PEER_TAG = 'douyin-live-capture:bridge';

  // content.js (MAIN world) 的握手 token：只接受携带正确 token 的消息，
  // 滤掉页面/其它脚本误发的同格式 postMessage（防伪造弹幕/礼物）。
  // 局限：MAIN world 与页面同环境，token 可被恶意页面观察——属纵深防御。
  let bridgeToken = null;

  // 消息类型白名单：与 content.js parseMessage 的输出类型一一对应
  const KNOWN_TYPES = new Set([
    '__room_switch__', '__token_announce__',
    'chat', 'gift', 'member', 'like', 'social', 'stats', 'control', 'fansclub', 'error',
  ]);

  // 当前直播间 ID：用于按直播间隔离会话存储。
  // 切换判定由 content.js（MAIN world，能读 location）在房间号真正变化时
  // 发送 __room_switch__ 信号驱动，本脚本不逐条比较 roomId——
  // SPA 中 pathname 可能抖动，逐条比较会误清空导致"连接上没弹幕"。
  let currentRoomId = null;

  // 会话存储：chat 与 gift 全量（受上限约束）
  const session = {
    danmu: [],     // {ts, nickname, uid, content, userLevel, fansLevel, fansClub, payGrade}
    gifts: [],     // 原始 gift 消息（含 ts）
    seq: 0,        // 自增序列号，供 popup 按序增量拉取
    startedAt: Date.now(),
  };

  /** 清空会话存储（切换到新直播间时调用） */
  function resetSession() {
    session.danmu = [];
    session.gifts = [];
    session.seq = 0;
    session.startedAt = Date.now();
  }

  // ========== 接收 content.js 的消息 ==========
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== SOURCE_TAG) return;

    // 结构校验：type 必须在白名单内，防同格式消息污染
    if (!KNOWN_TYPES.has(msg.type)) return;

    // 握手：content.js 启动/响应请求时 announce token
    if (msg.type === '__token_announce__') {
      if (typeof msg.token === 'string' && msg.token) bridgeToken = msg.token;
      return;
    }

    // token 校验：握手完成前丢弃数据消息（窗口仅毫秒级，请求/应答几乎即时）；
    // 握手完成后拒绝 token 不匹配的消息（可能为页面伪造/其它脚本误发）
    if (bridgeToken === null) return;
    if (msg.token !== bridgeToken) {
      console.warn('[DouyinCapture] bridge: dropped message with bad token, type =', msg.type);
      return;
    }

    // 房间切换信号：content.js 判定房间号真实变化后发送 → 清空上一直播间会话
    if (msg.type === '__room_switch__') {
      currentRoomId = msg.roomId || '';
      resetSession();
      // 切换信号也转发给 background（popup 侧据此清空本地内存）
      try {
        chrome.runtime.sendMessage({ source: SOURCE_TAG, delta: msg });
      } catch (e) {
        // Service Worker 可能未启动，忽略
      }
      return;
    }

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
      roomId: currentRoomId,
      danmu: session.danmu.slice(),
      gifts: session.gifts.slice(),
      seq: session.seq,
      startedAt: session.startedAt,
    });
    return false;  // 同步响应
  });

  // 主动索取 token：覆盖 content.js 先于本脚本执行、启动 announce 已丢失的场景
  // （background 补注入按 MAIN → ISOLATED 顺序，content 的首次 announce 会被错过）
  window.postMessage({ source: PEER_TAG, type: '__token_request__' }, '*');

  console.log('[DouyinCapture] bridge session store ready');
})();
