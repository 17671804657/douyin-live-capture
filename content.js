/**
 * content.js v0.4.6 — 抖音直播间数据捕获 (MAIN world)
 *
 * 注入页面劫持 WebSocket / XHR / fetch 连接，实时解析 protobuf 消息。
 * 支持弹幕、礼物、进出、点赞、关注、统计、控制消息、下播通知等。
 */
(() => {
  'use strict';

  // 幂等守卫：background 补注入（reload 后存量 tab）时避免重复 hook。
  // MAIN world 环境随页面存活，扩展 reload 后旧 hook 闭包仍有效，
  // 此处拦截补注入是安全的（各 hook 内亦有独立的包装守卫兜底）。
  if (window.__dyCaptureHooked) return;
  window.__dyCaptureHooked = true;

  const TAG = '[DouyinCapture]';
  const MSG_ID_PREFIX = Math.floor(Math.random() * 1e9);
  let msgSeq = 0;
  let liveEnded = false;

  // ========== proto 函数引用 ==========

  const decoders = {
    pushFrame:     typeof decodePushFrame     === 'function' ? decodePushFrame     : null,
    response:      typeof decodeResponse      === 'function' ? decodeResponse      : null,
    chatMessage:   typeof decodeChatMessage   === 'function' ? decodeChatMessage   : null,
    giftMessage:   typeof decodeGiftMessage   === 'function' ? decodeGiftMessage   : null,
    memberMessage: typeof decodeMemberMessage === 'function' ? decodeMemberMessage : null,
    likeMessage:   typeof decodeLikeMessage   === 'function' ? decodeLikeMessage   : null,
    socialMessage: typeof decodeSocialMessage === 'function' ? decodeSocialMessage : null,
    roomStats:     typeof decodeRoomStatsMessage === 'function' ? decodeRoomStatsMessage : null,
  };

  console.log(TAG, 'decoders:', Object.fromEntries(
    Object.entries(decoders).map(([k, v]) => [k, !!v])
  ));

  if (!decoders.pushFrame || !decoders.response) {
    console.error(TAG, 'FATAL: proto decoders missing, abort.');
    return;
  }

  // ========== 工具函数 ==========

  function nextMsgId() {
    msgSeq++;
    return `${MSG_ID_PREFIX}-${msgSeq}-${Date.now() % 100000}`;
  }

  function getRoomId() {
    const m = location.pathname.match(/\/(\d+)/);
    return m ? m[1] : '';
  }

  // 上次发送消息时的房间 ID：用于在房间号真正变化时发切换信号。
  // 注意：不能依赖 bridge 逐条比较 roomId（SPA 中 pathname 可能抖动导致误清空），
  // 必须由本脚本（能读 location 的 MAIN world）判定真实房间切换。
  let lastSentRoomId = '';

  /** GZIP 解压（浏览器原生 DecompressionStream） */
  async function gunzip(data) {
    try {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();
      writer.write(data);
      writer.close();
      const chunks = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const totalLen = chunks.reduce((s, c) => s + c.length, 0);
      const result = new Uint8Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        result.set(c, offset);
        offset += c.length;
      }
      return result;
    } catch (e) {
      console.error(TAG, 'gunzip error:', e);
      throw e;
    }
  }

  // ========== 用户数据提取 ==========

  /** 从解码后的 User 对象中提取扩展信息 */
  function extractUserExtras(user) {
    if (!user) return {};
    const payGrade = user.pay_grade || {};
    const fansClubData = (user.fans_club && user.fans_club.data) || {};
    return {
      uid:        user.id || 0,
      nickname:   user.nickname || '',
      userLevel:  payGrade.level || 0,           // 贵族等级 (pay_grade.level)
      payGrade:   payGrade.name || '',            // 贵族名称
      fansClub:   fansClubData.club_name || '',   // 粉丝牌名称
      fansLevel:  fansClubData.level || 0,        // 粉丝牌等级
      displayId:  user.display_id || '',
    };
  }

  // 跨通道去重缓存（gift 专用）：基于内容指纹 uid|giftId|combo。
  // 抖音同一礼物帧会从 WS 推送 + HTTP 长轮询各进一次，且两通道 msg_id 不可靠
  // （WS 是推送序号、HTTP 是重新打包的序号，不能作为去重键）。
  // 跨通道重复帧的 uid/giftId/combo 完全相同 → 指纹相同 → 滤掉；
  // 连击帧 combo 递增 → 指纹不同 → 不误滤。时间窗口防止长时间后巧合碰撞。
  const GIFT_DEDUP_CACHE = new Map(); // key -> 最后看到时间戳
  const GIFT_DEDUP_WINDOW_MS = 30000; // 30 秒窗口
  const GIFT_DEDUP_CAP = 5000;

  function isDuplicateGift(uid, giftId, combo) {
    if (!uid || !giftId) return false;
    const key = `${uid}|${giftId}|${combo}`;
    const now = Date.now();
    const last = GIFT_DEDUP_CACHE.get(key);
    if (last !== undefined && (now - last) < GIFT_DEDUP_WINDOW_MS) {
      return true; // 30 秒内同指纹已见过 → 跨通道重复
    }
    GIFT_DEDUP_CACHE.set(key, now);
    if (GIFT_DEDUP_CACHE.size > GIFT_DEDUP_CAP) {
      // 清理过期键，防无限增长
      for (const [k, t] of GIFT_DEDUP_CACHE) {
        if (now - t > GIFT_DEDUP_WINDOW_MS) GIFT_DEDUP_CACHE.delete(k);
      }
      // 仍超限则删最早一个
      if (GIFT_DEDUP_CACHE.size > GIFT_DEDUP_CAP) {
        const first = GIFT_DEDUP_CACHE.keys().next().value;
        GIFT_DEDUP_CACHE.delete(first);
      }
    }
    return false;
  }

  // 跨通道去重缓存（chat 专用）：基于内容指纹 uid|content。
  // 弹幕同礼物一样会从 WS 推送 + HTTP 长轮询各进一次（同帧 uid+内容相同），
  // 必须去重否则弹幕双倍显示。时间窗口防止用户短时间内重复发相同内容被误滤。
  const CHAT_DEDUP_CACHE = new Map(); // key -> 最后看到时间戳
  const CHAT_DEDUP_WINDOW_MS = 10000; // 10 秒窗口
  const CHAT_DEDUP_CAP = 5000;

  function isDuplicateChat(uid, content) {
    if (!uid || !content) return false;
    const key = `${uid}|${content}`;
    const now = Date.now();
    const last = CHAT_DEDUP_CACHE.get(key);
    if (last !== undefined && (now - last) < CHAT_DEDUP_WINDOW_MS) {
      return true; // 10 秒内同 uid 同内容已见过 → 跨通道重复
    }
    CHAT_DEDUP_CACHE.set(key, now);
    if (CHAT_DEDUP_CACHE.size > CHAT_DEDUP_CAP) {
      for (const [k, t] of CHAT_DEDUP_CACHE) {
        if (now - t > CHAT_DEDUP_WINDOW_MS) CHAT_DEDUP_CACHE.delete(k);
      }
      if (CHAT_DEDUP_CACHE.size > CHAT_DEDUP_CAP) {
        const first = CHAT_DEDUP_CACHE.keys().next().value;
        CHAT_DEDUP_CACHE.delete(first);
      }
    }
    return false;
  }

  /**
   * 解析单条 Message → 标准化输出
   * @returns {object|null} { type, data } 或 null（跳过不关注的消息）
   */
  function parseMessage(msg) {
    const method = msg.method;
    if (!method) return null;

    const result = { type: 'unknown', method, _id: nextMsgId() };

    try {
      switch (method) {

        // --- 弹幕 ---
        case 'WebcastChatMessage': {
          const chat = decoders.chatMessage(msg.payload);
          const userExtras = extractUserExtras(chat.user);
          // 跨通道去重：同 uid 同内容从 WS/HTTP 各进一次时只放行一次
          if (isDuplicateChat(userExtras.uid, chat.content || '')) return null;
          result.type = 'chat';
          result.data = {
            content: chat.content || '',
            ...userExtras,
          };
          break;
        }

        // --- 礼物 ---
        // 注意：proto_decoder.js 输出 snake_case（与 schema name 一致），
        // 不能用 camelCase 读取，否则字段全部取不到（曾导致钻石流水恒为 0）。
        // 钻石总额 = repeat_count × gift.diamond_count，由 popup 层计算，
        // GiftMessage 本身无"总钻石"字段。
        case 'WebcastGiftMessage': {
          const gift = decoders.giftMessage(msg.payload);
          const giftStruct = gift.gift || {};
          result.type = 'gift';
          result.data = {
            giftName:  giftStruct.name || `#${gift.gift_id || 0}`,
            giftId:    gift.gift_id || 0,
            count:     gift.repeat_count || 1,         // 本次连击内件数
            combo:     gift.combo_count || 0,          // 连击序号
            diamond:   giftStruct.diamond_count || 0,  // 单件钻石价
            fanTicket: gift.fan_ticket_count || 0,
            ...extractUserExtras(gift.user),
          };
          // 跨通道去重：同一礼物帧（uid+giftId+combo 相同）从 WS/HTTP 各进一次时只放行一次
          if (isDuplicateGift(result.data.uid, result.data.giftId, result.data.combo)) return null;
          break;
        }

        // --- 进出房间 ---
        case 'WebcastMemberMessage': {
          const member = decoders.memberMessage(msg.payload);
          result.type = 'member';
          result.data = {
            action: member.action === 1 ? 'enter' : member.action === 2 ? 'leave' : 'unknown',
            ...extractUserExtras(member.user),
          };
          break;
        }

        // --- 点赞 ---
        case 'WebcastLikeMessage': {
          const like = decoders.likeMessage(msg.payload);
          result.type = 'like';
          result.data = {
            count:    like.count || 0,
            total:    like.total || 0,
            nickname: (like.user && like.user.nickname) || '',
          };
          break;
        }

        // --- 关注 / 分享 ---
        case 'WebcastSocialMessage': {
          const social = decoders.socialMessage(msg.payload);
          result.type = 'social';
          const actionMap = { 1: 'follow', 2: 'share' };
          result.data = {
            action:   actionMap[social.action] || 'unknown',
            nickname: (social.user && social.user.nickname) || '',
            uid:      (social.user && social.user.id) || 0,
          };
          break;
        }

        // --- 房间统计 ---
        case 'WebcastRoomStatsMessage': {
          const stats = decoders.roomStats(msg.payload);
          result.type = 'stats';
          result.data = {
            displayShort: stats.display_short || '',
            displayLong:  stats.display_long || '',
            total:        stats.total || 0,
          };
          break;
        }

        // --- 控制消息（下播检测） ---
        case 'WebcastControlMessage': {
          // 控制消息 payload 是 ControlMessage proto
          // action=3 → 直播结束
          // 由于没有专用的 ControlMessage 解码器，用通用解码器
          const ctrl = typeof decodeProto === 'function'
            ? decodeProto(new Uint8Array(msg.payload), 0, msg.payload.length, {}, {}, 4)
            : {};
          result.type = 'control';
          result.data = { action: ctrl.action || 0 };
          if (ctrl.action === 3 && !liveEnded) {
            liveEnded = true;
            console.log(TAG, '‼ LIVE ENDED (action=3)');
          }
          break;
        }

        // --- 粉丝牌消息 ---
        case 'WebcastFansclubMessage': {
          result.type = 'fansclub';
          result.data = { raw_method: method };
          break;
        }

        default:
          // 未知消息类型，跳过
          return null;
      }
    } catch (e) {
      console.error(TAG, 'decode error:', method, e);
      result.error = e.message;
      result.type = 'error';
    }

    return result;
  }

  // ========== 数据发送（→ bridge） ==========

  // 通道握手 token：bridge 只接受携带本 token 的消息，用于滤掉页面/其它脚本
  // 误发的同格式 postMessage（防伪造弹幕/礼物数据）。
  // 局限：MAIN world 与页面脚本同环境，恶意页面理论上可监听 postMessage 窃取
  // token——本机制属纵深防御，不构成对恶意页面的密码学保障。
  const BRIDGE_TOKEN = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

  const BRIDGE_SOURCE = 'douyin-live-capture';
  const BRIDGE_PEER_TAG = 'douyin-live-capture:bridge';

  /** 统一发往 bridge 的出口：自动附带 source 与 token */
  function postToBridge(payload) {
    window.postMessage({ ...payload, source: BRIDGE_SOURCE, token: BRIDGE_TOKEN }, '*');
  }

  // 响应 bridge 的 token 请求：bridge 可能晚于本脚本注入（background 补注入场景），
  // 错过启动时的 announce，因此允许它随时主动索取。
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== BRIDGE_PEER_TAG || msg.type !== '__token_request__') return;
    postToBridge({ type: '__token_announce__' });
  });

  // 启动时主动 announce 一次（覆盖 bridge 已先就绪的场景）
  postToBridge({ type: '__token_announce__' });


  function sendToBridge(result) {
    if (!result || result.type === 'unknown') return;
    // 不再因 liveEnded 硬停发：下播后页面连接会自然断开，消息自然停止；
    // 硬停发会导致重连/补拉场景数据丢失。

    const roomId = getRoomId();
    // 房间切换信号：房间号非空且与上次不同 → 先发 __room_switch__ 让 bridge 清空旧会话。
    // 只有真实变化才发，避免 SPA 中 pathname 抖动造成反复清空。
    if (roomId && roomId !== lastSentRoomId) {
      lastSentRoomId = roomId;
      liveEnded = false; // 新房间 = 新直播会话，重置下播标记（否则换房后下播检测失效）
      postToBridge({
        roomId,
        type: '__room_switch__',
        ts: Date.now(),
      });
    } else if (!roomId) {
      // pathname 无房间号（如中间态）：不更新 lastSentRoomId，待恢复后再判定
    }

    postToBridge({
      roomId,
      type:    result.type,
      data:    result.data,
      _id:     result._id,
      ts:      Date.now(),
    });
  }

  // ========== PushFrame 处理（WebSocket 通道）==========

  async function handlePushFrame(data) {
    try {
      const frame = decoders.pushFrame(data);
      if (frame.payload_type !== 'msg') return; // 跳过 ack / heartbeat

      let payload = frame.payload;

      const needGzip = (frame.headers || []).some(
        h => h.key === 'compress_type' && h.value === 'gzip'
      );
      if (needGzip) {
        payload = await gunzip(payload);
      }

      const resp = decoders.response(payload);
      const messages = resp.messages || [];

      for (const msg of messages) {
        const result = parseMessage(msg);
        if (result) sendToBridge(result);
      }
    } catch (e) {
      console.error(TAG, 'pushFrame error:', e);
    }
  }

  // ========== Response 直接处理（XHR/fetch 长轮询通道）==========

  function handleResponseDirect(data) {
    try {
      const resp = decoders.response(data);
      const messages = resp.messages || [];

      for (const msg of messages) {
        const result = parseMessage(msg);
        if (result) sendToBridge(result);
      }
    } catch (e) {
      console.error(TAG, 'response error:', e);
    }
  }

  // ========== 双通道 Hook ==========

  /** Hook XHR — 原型链级拦截，覆盖所有已存在和未来的实例 */
  function hookXHR() {
    if (XMLHttpRequest.prototype.__douyinHooked) return;
    XMLHttpRequest.prototype.__douyinHooked = true;

    // 拦截 open → 记录 URL
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__douyin_url = url;
      return origOpen.apply(this, [method, url, ...rest]);
    };

    // 拦截 send —— 只对 webcast 弹幕请求介入，绝不影响登录/视频流等其它请求。
    // 关键：不再强制 xhr.responseType = 'arraybuffer'（曾导致页面登录态丢失、
    // 视频流黑屏——所有 XHR 被改成二进制，页面按 JSON/text 读全部失败）。
    // 这里仅"被动读取"：页面已用 ArrayBuffer/Blob 读的请求才处理，其余跳过。
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      const xhr = this;
      if (/webcast\/im\/(fetch|push)/.test(xhr.__douyin_url || '')) {
        xhr.addEventListener('load', function () {
          try {
            const resp = xhr.response;
            if (resp instanceof ArrayBuffer) {
              handleResponseDirect(new Uint8Array(resp));
            } else if (resp instanceof Blob) {
              resp.arrayBuffer()
                .then(buf => handleResponseDirect(new Uint8Array(buf)))
                .catch(() => {});
            }
            // resp 为 text/json 时不处理：无法可靠还原 protobuf，且不应干预页面
          } catch (e) { /* 忽略单条解析失败 */ }
        });
      }
      return origSend.apply(this, arguments);
    };

    console.log(TAG, 'XHR prototype hooked');
  }

  /** Hook fetch — 截获 webcast/im/fetch 响应 */
  function hookFetch() {
    // 幂等守卫：防 __dyCaptureHooked 失效重跑时对已包装的 fetch 二次包装
    if (typeof window.fetch === 'function' && window.fetch.__douyinHooked) return;
    const origFetch = window.fetch;
    window.fetch = function (...args) {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url);
      return origFetch.apply(this, args).then(async (resp) => {
        if (/webcast\/im\/(fetch|push)/.test(url || '')) {
          try {
            const clone = resp.clone();
            const buf = await clone.arrayBuffer();
            handleResponseDirect(new Uint8Array(buf));
          } catch (e) { /* 忽略 clone 失败 */ }
        }
        return resp;
      });
    };
    window.fetch.__douyinHooked = true;
  }

  /** Hook WebSocket — 原型链级别拦截，覆盖所有已存在和未来的实例 */
  function hookWebSocket() {
    if (WebSocket.prototype.__douyinHookedProto) return;
    WebSocket.prototype.__douyinHookedProto = true;

    // ===== 方案 A: 原型链 addEventListener（覆盖所有实例，包括已创建的）=====
    const origProtoAE = WebSocket.prototype.addEventListener;
    WebSocket.prototype.addEventListener = function (type, listener, options) {
      if (type === 'message') {
        const self = this;
        return origProtoAE.call(this, type, function (event) {
          // 先采集再调用页面回调：即使页面回调抛错采集也不丢，
          // 且异常自然抛出（与原生行为一致），不再吞掉页面自身的错误处理
          processWSEvent(event);
          return listener.call(self, event);
        }, options);
      }
      return origProtoAE.call(this, type, listener, options);
    };

    // ===== 方案 B: 原型链 onmessage 属性（拦截 getter/setter）=====
    const origDesc = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
    if (origDesc && origDesc.configurable !== false) {
      Object.defineProperty(WebSocket.prototype, 'onmessage', {
        get() {
          return this.__douyin_onmessage || null;
        },
        set(fn) {
          this.__douyin_onmessage = fn;
          if (fn && !this.__douyin_onmessageHooked) {
            this.__douyin_onmessageHooked = true;
            this.addEventListener('message', function (event) {
              processWSEvent(event);
              fn.call(this, event);
            });
          }
        },
        configurable: true,
        enumerable: true,
      });
    }

    function processWSEvent(event) {
      if (event.data instanceof ArrayBuffer) {
        handlePushFrame(new Uint8Array(event.data));
      } else if (event.data instanceof Blob) {
        event.data.arrayBuffer().then(buf => {
          handlePushFrame(new Uint8Array(buf));
        }).catch(() => {});
      }
    }

    console.log(TAG, 'WebSocket prototype hooked (catches ALL instances, past + future)');
  }

  // ========== 启动 ==========

  console.log(TAG, 'installing hooks...');

  hookXHR();
  hookFetch();
  hookWebSocket();

  const roomId = getRoomId();
  console.log(TAG, `ready. room=${roomId}, decoders=${Object.values(decoders).filter(Boolean).length}/${Object.keys(decoders).length}`);
  console.log(TAG, 'open browser console to see captured messages.');
})();
