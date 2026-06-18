/**
 * content.js v0.3.0 — 抖音直播间数据捕获 (MAIN world)
 *
 * 注入页面以劫持 WebSocket 和 XHR/fetch 连接，实时解析 protobuf 消息。
 * 支持弹幕、礼物、进出、点赞、关注、房间统计、控制消息（下播）等。
 */
(() => {
  'use strict';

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

  // ========== 消息解析 ==========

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
          result.type = 'chat';
          result.data = {
            content: chat.content || '',
            ...extractUserExtras(chat.user),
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

  function sendToBridge(result) {
    if (!result || result.type === 'unknown') return;
    // 不再因 liveEnded 硬停发：下播后页面连接会自然断开，消息自然停止；
    // 硬停发会导致重连/补拉场景数据丢失。

    const roomId = getRoomId();
    window.postMessage({
      source: 'douyin-live-capture',
      roomId,
      type:    result.type,
      data:    result.data,
      _id:     result._id,
      ts:      Date.now(),
    }, '*');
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
          try { listener.call(self, event); } catch (e) {}
          processWSEvent(event);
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
              try { fn.call(this, event); } catch (e) {}
              processWSEvent(event);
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
