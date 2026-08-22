/**
 * popup.js v0.4.8 — 会话级实时分析面板
 *
 * 架构：通过 chrome.runtime.connect('popup') 与 background 建立 port，
 * 实时接收采集消息。全部数据保存在内存，popup 关闭即清空。
 *
 * 功能：
 *   - 弹幕流：实时显示 + 按等级屏蔽（仅隐藏显示，统计/导出仍含全量）
 *     智能自动滚动（上翻不打扰，浮标提示新消息）
 *   - 礼物流水：总览 / 分类 / 用户排行 / 时间趋势（大数紧凑格式）
 *   - CSV 导出（UTF-8 BOM 防 Excel 中文乱码）：
 *     弹幕视图导全量弹幕明细；分类/排行/趋势视图导全量礼物流水明细；
 *     总览视图无导出（按钮隐藏）
 *   - 暂停只冻结渲染，统计与导出继续基于全量数据
 *   - 连接状态机：黄灯（连接中/重试中）/ 绿灯 / 红灯，
 *     snapshot 失败退避重试（最多 8 次），delta 到达自愈恢复绿灯
 */
'use strict';

// ========== 全局状态 ==========

const STORAGE_KEY = 'filterRules';
const DANMU_DOM_LIMIT = 300;
const GIFT_TAB_REFRESH_INTERVAL = 2000;  // 礼物各表 2s 重渲染（避免逐条刷表）
const RETRY_MAX = 8;                     // 快照失败最大重试次数（~16.5s 窗口）
const RETRY_BASE_MS = 300;               // 重试退避基数：min(300*2^n, 3000)

// 屏蔽规则（仅作用于弹幕流的显示层）
let filterRules = { userLevelMin: 0, fansLevelMin: 0 };

// 内存数据：全量保存（含被屏蔽弹幕），统计与导出均基于全量
let danmuList = [];        // {ts, nickname, uid, content, userLevel, fansLevel, fansClub, payGrade}
let danmuHiddenCount = 0;  // 当前被屏蔽显示的条数（仅提示用）

let giftStats = {
  totalDiamond: 0,         // 累计钻石
  totalGiftCount: 0,       // 累计礼物件数（= sum repeat_count）
  giftSenders: new Set(),  // 送礼去重 uid 集合
  byGift: new Map(),       // giftName -> { giftId, count, diamond }
  byUser: new Map(),       // uid      -> { nickname, count, diamond }
  byMinute: new Map(),     // minuteTs -> { count, diamond }
};

// 礼物流水明细（逐笔）：分类/排行/趋势导出的数据源——
// 屏幕上展示的是聚合摘要，导出给的是全量明细（聚合可在 Excel 重算）。
let giftLog = [];

// UI 状态
let paused = false;
let activeTab = 'danmu';
let portAlive = false;

// 连接状态机：connected 为真实数据连接态；pending 表示连接中/重试中（黄灯）
let connected = false;
let retryTimer = null;        // 重试定时器
let retryAttempts = 0;        // 当前重试次数
let reconnectTimer = null;    // port 断开后的重连定时器
let connEpoch = 0;            // 连接代数，用于失效旧定时器/回调（防悬挂）

// 当前直播间 ID：用于识别直播间切换，切换时清空本地内存，
// 防止上一个直播间的弹幕/礼物混入当前直播间
let currentRoomId = '';

// 连击增量状态：key = `${uid}|${giftId}` → 上一帧 count（repeat_count）。
// 抖音对连击礼物按帧推送（combo 递增、repeat_count 累进 1,2,3...N），
// 每帧累加 count 会把连击 N 个统计成 1+2+...+N，必须只累加帧间差值。
let lastComboCount = new Map();

// 渲染节流
let danmuRenderPending = false;
let giftTableDirty = false;
let giftTableTimer = null;

// ========== DOM ==========

const $ = (s) => document.querySelector(s);

// ========== 工具函数 ==========

function esc(s) {
  if (s === null || s === undefined) return '';
  const el = document.createElement('span');
  el.textContent = String(s);
  // textContent→innerHTML 只转义 &<>，不转义引号；
  // 昵称含 " 时会逃逸 title="${nick}" 的属性边界，需补转义
  return el.innerHTML.replace(/"/g, '&quot;');
}

function p2(n) { return String(n).padStart(2, '0'); }

function fmtTime(ts) {
  const d = new Date(ts);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
}

function fmtMinute(ts) {
  const d = new Date(ts);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

function minuteKey(ts) {
  return Math.floor(ts / 60000) * 60000;
}

/** 整数加千分位 */
function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

/** 大数紧凑格式（stat-card 等窄容器用）：1.2万 / 3.5亿，完整值看 title */
function fmtNumCompact(n) {
  const v = Number(n || 0);
  if (v >= 1e8) return trimZero(v / 1e8) + '亿';
  if (v >= 1e4) return trimZero(v / 1e4) + '万';
  return fmtNum(v);
}

/** 保留 1 位小数并去掉尾零：12.0 → 12，12.34 → 12.3 */
function trimZero(v) {
  return (Math.round(v * 10) / 10).toString();
}

// ========== 屏蔽规则 ==========

async function loadFilterRules() {
  try {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    const saved = data[STORAGE_KEY];
    if (saved && typeof saved === 'object') {
      filterRules.userLevelMin = Number(saved.userLevelMin) || 0;
      filterRules.fansLevelMin = Number(saved.fansLevelMin) || 0;
    }
  } catch (e) {
    console.warn('[DouyinCapture] loadFilterRules failed:', e);
  }
  $('#filterUserLevel').value = filterRules.userLevelMin;
  $('#filterFansLevel').value = filterRules.fansLevelMin;
  updateFilterHint();
}

function saveFilterRules() {
  try {
    chrome.storage.local.set({ [STORAGE_KEY]: filterRules });
  } catch (e) {
    console.warn('[DouyinCapture] saveFilterRules failed:', e);
  }
}

function updateFilterHint() {
  const u = filterRules.userLevelMin;
  const f = filterRules.fansLevelMin;
  const hint = $('#filterHint');
  if (u === 0 && f === 0) {
    hint.textContent = '（未屏蔽）';
    hint.style.color = '#5e6a7e';
  } else {
    const parts = [];
    if (u > 0) parts.push(`贵族<${u}`);
    if (f > 0) parts.push(`粉丝牌<${f}`);
    hint.textContent = `已屏蔽：${parts.join(' / ')}`;
    hint.style.color = '#f5a623';
  }
}

/** 判断单条弹幕是否通过屏蔽规则（仅显示层） */
function passFilter(d) {
  if (filterRules.userLevelMin > 0 && (d.userLevel || 0) < filterRules.userLevelMin) return false;
  if (filterRules.fansLevelMin > 0 && (d.fansLevel || 0) < filterRules.fansLevelMin) return false;
  return true;
}

// ========== 消息接收 ==========

function handleMessage(envelope) {
  // envelope 来自 background port，可能是 snapshot 或 delta
  if (!envelope) return;

  if (envelope.cmd === 'snapshot') {
    // popup 打开（或重连）时收到历史快照：全量重建内存
    const snap = envelope.snapshot;
    if (envelope.error || !snap) {
      // 快照失败：可能是 bridge 尚未就绪（瞬时竞态）或 bridge 缺失（扩展 reload 后）
      // → 置 connected=false（保证 delta 能触发自愈），进入退避重试而非永久锁存
      connected = false;
      scheduleRetry(envelope.error || '无数据（请在直播间页面打开）');
      return;
    }
    clearRetry();
    // 快照自带当前房间 ID，直接以快照为准（bridge 已按 roomId 隔离）
    if (snap.roomId) currentRoomId = snap.roomId;
    resetData();
    for (const m of (snap.danmu || [])) applyChat(m);
    for (const m of (snap.gifts || [])) applyGift(m);
    setStatus(true, '已连接');
    connected = true;
    rebuildDanmuView();
    updateGiftOverview();
    renderGiftTables();
    return;
  }

  if (envelope.cmd === 'delta') {
    const msg = envelope.msg;
    if (!msg) return;
    // delta 自愈：数据已在流动说明链路通了（bridge 就绪/补注入成功），
    // 若此前连接失败则清除重试并恢复绿灯。
    // 自愈必须在 paused 检查之前执行：暂停只是冻结渲染，不改变连接状态。
    if (!connected) {
      clearRetry();
      setStatus(true, '已连接');
      connected = true;
    }
    // 直播间切换信号：content.js 判定房间号真实变化后发送 → 清空本地内存。
    // 不做逐条 roomId 比较（SPA 中 pathname 可能抖动导致误清空）。
    if (msg.type === '__room_switch__') {
      currentRoomId = msg.roomId || '';
      resetData();
      rebuildDanmuView();
      updateGiftOverview();
      renderGiftTables();
      return;
    }
    // 暂停只冻结渲染，不丢数据：统计/导出始终基于全量
    if (msg.type === 'chat') applyChat(msg);
    else if (msg.type === 'gift') applyGift(msg);
    return;
  }
}

/** 清空 popup 内存（用于快照重建） */
function resetData() {
  danmuList.length = 0;
  giftLog.length = 0;
  danmuHiddenCount = 0;
  giftStats.totalDiamond = 0;
  giftStats.totalGiftCount = 0;
  giftStats.giftSenders.clear();
  giftStats.byGift.clear();
  giftStats.byUser.clear();
  giftStats.byMinute.clear();
  danmuRenderedIndex = 0;
  lastComboCount.clear();  // 切换直播间后连击状态重置
}

function handleChat(msg) {
  applyChat(msg);
}

function applyChat(msg) {
  const d = msg.data || {};
  const record = {
    ts: msg.ts || Date.now(),
    nickname: d.nickname || '',
    uid: d.uid || 0,
    content: d.content || '',
    userLevel: d.userLevel || 0,
    fansLevel: d.fansLevel || 0,
    fansClub: d.fansClub || '',
    payGrade: d.payGrade || '',
  };
  danmuList.push(record);

  // 增量渲染（节流到 rAF，暂停时冻结）
  if (!paused) scheduleDanmuRender();
  updateDanmuCounters();
}

function handleGift(msg) {
  applyGift(msg);
}

function applyGift(msg) {
  const d = msg.data || {};
  const count = Number(d.count) || 1;
  const combo = Number(d.combo) || 0;
  const diamond = Number(d.diamond) || 0;
  const ts = msg.ts || Date.now();
  const uid = d.uid || 0;
  const nickname = d.nickname || '';
  const giftName = d.giftName || `#${d.giftId || 0}`;

  // 连击增量计算：抖音连击礼物按帧推送（combo 递增、repeat_count 累进 1,2,3...N），
  // 同一 uid+giftId 的连击只累加帧间差值，避免把连击 N 个统计成 1+2+...+N。
  // 判定逻辑：
  //   - combo === 1：新连击开始（或单发），增量 = count（全新连击的起点）
  //   - combo > 1 且上一帧存在：增量 = count - prevCount（累进差值）
  //   - 跨通道重复帧：内容指纹去重已在 content.js 处理，这里无需重复判断
  let inc = count;
  const comboKey = `${uid}|${d.giftId || 0}`;
  if (combo > 1) {
    const prevCount = lastComboCount.get(comboKey);
    if (prevCount !== undefined && count > prevCount) {
      inc = count - prevCount;
    }
  }
  lastComboCount.set(comboKey, count);

  const diamondTotal = inc * diamond;

  // 逐笔流水：连击帧按"当帧增量"记录（件数/钻石），同时保留帧原始字段便于核对
  giftLog.push({
    ts,
    nickname,
    uid,
    giftName,
    count,            // 帧内 repeat_count（连击累计件数）
    combo,            // 连击序号
    diamond,          // 单件钻石价
    incCount: inc,    // 本帧增量件数（连击差值）
    incDiamond: diamondTotal,  // 本帧增量钻石
  });

  // 总览
  giftStats.totalDiamond += diamondTotal;
  giftStats.totalGiftCount += inc;
  if (uid) giftStats.giftSenders.add(uid);

  // 按礼物
  let g = giftStats.byGift.get(giftName);
  if (!g) { g = { giftId: d.giftId || 0, count: 0, diamond: 0 }; giftStats.byGift.set(giftName, g); }
  g.count += inc;
  g.diamond += diamondTotal;

  // 按用户
  let u = giftStats.byUser.get(uid);
  if (!u) { u = { nickname, count: 0, diamond: 0 }; giftStats.byUser.set(uid, u); }
  u.count += inc;
  u.diamond += diamondTotal;
  if (nickname && !u.nickname) u.nickname = nickname;

  // 按分钟
  const mk = minuteKey(ts);
  let m = giftStats.byMinute.get(mk);
  if (!m) { m = { count: 0, diamond: 0 }; giftStats.byMinute.set(mk, m); }
  m.count += inc;
  m.diamond += diamondTotal;

  if (!paused) {
    updateGiftOverview();
    scheduleGiftTableRefresh();
  }
}

// ========== 弹幕渲染 ==========

function scheduleDanmuRender() {
  if (danmuRenderPending) return;
  danmuRenderPending = true;
  requestAnimationFrame(() => {
    danmuRenderPending = false;
    flushDanmuRender();
  });
}

// 增量渲染：每次只追加"尚未渲染过"的部分
let danmuRenderedIndex = 0;

// 未读新消息计数（用户上翻离开底部期间累计，回到底部后清零）
let pendingNewCount = 0;

/** 判断弹幕列表是否贴近底部（新消息到达时是否适合自动滚动） */
function isNearBottom() {
  const list = $('#danmuList');
  return list.scrollHeight - list.scrollTop - list.clientHeight < 60;
}

/** 更新"↓ 新消息"浮标 */
function updateJumpPill() {
  const pill = $('#jumpNew');
  if (!pill) return;
  if (pendingNewCount > 0) {
    pill.textContent = `↓ 新消息 ${fmtNum(pendingNewCount)}`;
    pill.classList.remove('hidden');
  } else {
    pill.classList.add('hidden');
  }
}

function flushDanmuRender() {
  if (paused) return; // 暂停冻结渲染（恢复时由 rebuildDanmuView 重建）
  const list = $('#danmuList');
  // 移除空状态占位
  if (danmuList.length > 0 && list.querySelector('.empty-state')) {
    list.innerHTML = '';
  }

  // 自动滚动只发生在"本来就在底部附近"时；用户上翻阅读历史则不打扰，
  // 改为浮标提示有新消息
  const stick = isNearBottom();

  const frag = document.createDocumentFragment();
  let appended = 0;
  let stagger = 0;  // 交错延迟：让批量弹幕逐条浮现而非同时闪现
  for (; danmuRenderedIndex < danmuList.length; danmuRenderedIndex++) {
    const d = danmuList[danmuRenderedIndex];
    if (!passFilter(d)) continue;  // 屏蔽：仅不入 DOM
    const el = renderDanmuItem(d);
    // 每条动画延迟递增（上限 540ms，避免快照/大流量时堆积过久）
    el.style.animationDelay = Math.min(stagger, 540) + 'ms';
    stagger += 60;
    frag.appendChild(el);
    appended++;
  }
  if (appended > 0) {
    list.appendChild(frag);
    while (list.children.length > DANMU_DOM_LIMIT) {
      list.firstChild.remove();
    }
    if (stick) {
      list.scrollTop = list.scrollHeight;
      pendingNewCount = 0;
    } else {
      pendingNewCount += appended;
    }
    updateJumpPill();
  }
}

function renderDanmuItem(d) {
  const div = document.createElement('div');
  div.className = 'danmu-item';

  let tagsHtml = '';
  if (d.userLevel) {
    tagsHtml += `<span class="danmu-tag tag-level">贵${esc(d.userLevel)}</span>`;
  }
  if (d.fansClub && d.fansLevel) {
    tagsHtml += `<span class="danmu-tag tag-fans">${esc(d.fansClub)}${esc(d.fansLevel)}</span>`;
  } else if (d.fansLevel) {
    tagsHtml += `<span class="danmu-tag tag-fans">Lv${esc(d.fansLevel)}</span>`;
  }

  const nick = esc(d.nickname || '匿名');
  div.innerHTML =
    `<div class="danmu-meta">` +
      `<span class="danmu-nick" title="${nick}">${nick}</span>` +
      (tagsHtml ? `<span class="danmu-tags">${tagsHtml}</span>` : '') +
      `<span class="danmu-time">${fmtTime(d.ts)}</span>` +
    `</div>` +
    `<div class="danmu-body">${esc(d.content)}</div>`;
  return div;
}

function updateDanmuCounters() {
  // 计算被屏蔽数（仅显示提示，遍历代价低时直接重算可见/隐藏）
  if (filterRules.userLevelMin === 0 && filterRules.fansLevelMin === 0) {
    danmuHiddenCount = 0;
  } else {
    let hidden = 0;
    for (const d of danmuList) if (!passFilter(d)) hidden++;
    danmuHiddenCount = hidden;
  }
  $('#danmuCount').textContent = fmtNum(danmuList.length);
  $('#danmuHidden').textContent = fmtNum(danmuHiddenCount);
  $('#danmuShown').textContent = fmtNum(danmuList.length - danmuHiddenCount);
}

/** 规则变化时重建弹幕列表显示（只重建最近 DANMU_DOM_LIMIT 条，避免大数据卡顿） */
function rebuildDanmuView() {
  const list = $('#danmuList');
  list.innerHTML = '';

  // 从最近 LIMIT 条开始渲染，避免历史数据全量重建 DOM
  const total = danmuList.length;
  const startIdx = Math.max(0, total - DANMU_DOM_LIMIT);

  const frag = document.createDocumentFragment();
  let appended = 0;
  for (let i = startIdx; i < total; i++) {
    const d = danmuList[i];
    if (!passFilter(d)) continue;  // 屏蔽：仅不入 DOM
    frag.appendChild(renderDanmuItem(d));
    appended++;
  }
  if (appended > 0) {
    list.appendChild(frag);
    list.scrollTop = list.scrollHeight;
  } else if (total > 0) {
    // 全部被屏蔽
    list.innerHTML = '<div class="empty-state"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg></div><div class="empty-text">当前屏蔽规则下无弹幕</div></div>';
  }
  // 游标指向"已渲染末尾"：flushDanmuRender 从 total 继续追加新消息，
  // 避免从 startIdx 重渲染导致同一批弹幕在 DOM 中重复出现（双倍显示）。
  danmuRenderedIndex = total;
  pendingNewCount = 0;
  updateJumpPill();
  updateDanmuCounters();
}

// ========== 礼物渲染 ==========

function updateGiftOverview() {
  // 大数用紧凑格式防溢出卡片，完整千分位数值放 title 悬浮查看
  const setCard = (id, v) => {
    const el = $(id);
    el.textContent = fmtNumCompact(v);
    el.title = fmtNum(v);
  };
  setCard('#giftTotalDiamond', giftStats.totalDiamond);
  setCard('#giftTotalCount', giftStats.totalGiftCount);
  setCard('#giftSenders', giftStats.giftSenders.size);

  // 总览区有数据时隐藏其 empty-state
  const overviewEmpty = $('#pane-giftOverview .empty-state');
  if (overviewEmpty) {
    overviewEmpty.style.display = giftStats.totalGiftCount > 0 ? 'none' : '';
  }
}

function scheduleGiftTableRefresh() {
  giftTableDirty = true;
  if (giftTableTimer) return;
  giftTableTimer = setTimeout(() => {
    giftTableTimer = null;
    if (giftTableDirty) {
      giftTableDirty = false;
      renderGiftTables();
    }
  }, GIFT_TAB_REFRESH_INTERVAL);
}

function renderGiftTables() {
  renderGiftByGift();
  renderGiftByUser();
  renderGiftByTime();
}

function renderGiftByGift() {
  const tbody = $('#giftByGiftBody');
  if (giftStats.byGift.size === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="4">暂无数据</td></tr>';
    return;
  }
  const totalDiamond = giftStats.totalDiamond || 1;  // 防除零
  const rows = [...giftStats.byGift.entries()]
    .sort((a, b) => b[1].diamond - a[1].diamond);
  tbody.innerHTML = rows.map(([name, g]) => {
    const pct = (g.diamond / totalDiamond * 100).toFixed(1);
    return `<tr>
      <td class="text">${esc(name)}</td>
      <td>${fmtNum(g.count)}</td>
      <td class="diamond">${fmtNum(g.diamond)}</td>
      <td>${pct}%</td>
    </tr>`;
  }).join('');
}

function renderGiftByUser() {
  const tbody = $('#giftByUserBody');
  if (giftStats.byUser.size === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="4">暂无数据</td></tr>';
    return;
  }
  const rows = [...giftStats.byUser.values()]
    .sort((a, b) => b.diamond - a.diamond);
  tbody.innerHTML = rows.map((u, i) => `<tr>
    <td>${i + 1}</td>
    <td class="text">${esc(u.nickname || '匿名')}</td>
    <td>${fmtNum(u.count)}</td>
    <td class="diamond">${fmtNum(u.diamond)}</td>
  </tr>`).join('');
}

function renderGiftByTime() {
  const tbody = $('#giftByTimeBody');
  if (giftStats.byMinute.size === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="3">暂无数据</td></tr>';
    return;
  }
  const rows = [...giftStats.byMinute.entries()]
    .sort((a, b) => a[0] - b[0]);
  tbody.innerHTML = rows.map(([mk, m]) => `<tr>
    <td class="text">${fmtMinute(mk)}</td>
    <td>${fmtNum(m.count)}</td>
    <td class="diamond">${fmtNum(m.diamond)}</td>
  </tr>`).join('');
}

// ========== CSV 导出 ==========

function csvCell(v) {
  const s = String(v === null || v === undefined ? '' : v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function toCsv(rows) {
  return '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
}

function downloadCsv(filename, rows) {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportDanmu() {
  const rows = [['时间', '昵称', 'UID', '贵族等级', '粉丝牌', '粉丝牌等级', '内容']];
  for (const d of danmuList) {
    rows.push([
      fmtTime(d.ts), d.nickname, d.uid, d.userLevel,
      d.fansClub, d.fansLevel, d.content,
    ]);
  }
  downloadCsv(`弹幕记录-${stamp()}.csv`, rows);
}

/** 礼物流水明细：逐笔全量导出（含连击帧与增量），聚合可据此在 Excel 重算 */
function exportGiftLog() {
  const rows = [['时间', '昵称', 'UID', '礼物名', '件数', '连击序号', '单件钻石', '增量件数', '增量钻石']];
  for (const g of giftLog) {
    rows.push([
      fmtTime(g.ts), g.nickname, g.uid, g.giftName,
      g.count, g.combo, g.diamond, g.incCount, g.incDiamond,
    ]);
  }
  downloadCsv(`礼物流水-${stamp()}.csv`, rows);
}

function stamp() {
  const d = new Date();
  return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}`;
}

// ========== 标签页切换 ==========

const TAB_LABEL = {
  danmu: '弹幕流',
  giftOverview: '礼物总览',
  giftByGift: '礼物分类',
  giftByUser: '用户排行',
  giftByTime: '时间趋势',
};

// Tab 顺序：驱动底部滑动指示器的平移量
const TAB_ORDER = ['danmu', 'giftOverview', 'giftByGift', 'giftByUser', 'giftByTime'];

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-pane').forEach(p => {
    p.classList.toggle('active', p.id === `pane-${tab}`);
  });
  $('#tabHint').textContent = `当前：${TAB_LABEL[tab]}`;

  // 滑动指示器平移到当前 tab（translateX 基于指示器自身宽度 = 单 tab 宽）
  const idx = TAB_ORDER.indexOf(tab);
  if (idx >= 0) $('.tab-indicator').style.transform = `translateX(${idx * 100}%)`;

  // 导出按钮按视图显隐/换说明（总览无导出；礼物视图导流水明细；弹幕导全量弹幕）
  const btnExport = $('#btnExport');
  if (tab === 'giftOverview') {
    btnExport.style.display = 'none';
  } else {
    btnExport.style.display = '';
    btnExport.title = (tab === 'danmu')
      ? '导出全部弹幕记录 CSV（含被屏蔽，非仅可见 300 条）'
      : '导出全部礼物流水明细 CSV（逐笔记录，非屏幕上的汇总表）';
  }

  // 切到礼物表时立即刷新一次
  if (tab !== 'danmu') renderGiftTables();
  // 切回弹幕流时若有未渲染增量则补渲
  if (tab === 'danmu') flushDanmuRender();
}

// ========== port 连接 ==========

let port = null;

/** 查找直播间标签页（每次重试重新查，切换直播间不打旧 tab） */
async function findLiveTabId() {
  try {
    const all = await chrome.tabs.query({});
    // 覆盖多种直播间 URL 形态：
    //   1) live.douyin.com/{房间号}              —— 独立直播域（刷新/直达后形态）
    //   2) www.douyin.com/{任意前缀}/live/{房间号} —— 主站 SPA 直播间
    //      前缀因入口而异：/root/live/（推荐页）、/follow/live/（关注页）等
    // 优先匹配带房间号的 URL；找不到时退而匹配域名级 live.douyin.com 页面，
    // 保证能连上 bridge 后由 delta 自愈。
    const isLiveUrl = (u) => /live\.douyin\.com\/\d+/.test(u)
      || /www\.douyin\.com\/[^/]+\/live\/\d+/.test(u);
    const live = all.find(t => t.url && isLiveUrl(t.url))
      || all.find(t => t.url && /live\.douyin\.com/.test(t.url))
      || all.find(t => t.url && /www\.douyin\.com\/[^/]+\/live/.test(t.url));
    return (live && live.id != null) ? live.id : null;
  } catch (e) {
    console.warn('[DouyinCapture] findLiveTabId failed:', e);
    return null;
  }
}

/** 清除重试定时器并重置计数 */
function clearRetry() {
  if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  retryAttempts = 0;
}

/** 退避重试：min(300*2^n, 3000)，上限 RETRY_MAX 次；每次重试重新查找直播 tab */
function scheduleRetry(reason) {
  const myEpoch = connEpoch;
  if (retryAttempts >= RETRY_MAX) {
    setStatus(false, '未连接（请确认直播间已开播）');
    connected = false;
    return;
  }
  retryAttempts++;
  const delay = Math.min(RETRY_BASE_MS * Math.pow(2, retryAttempts - 1), 3000);
  setStatus('pending', `重连中 ${retryAttempts}/${RETRY_MAX}${reason ? ' · ' + reason : ''}`);
  connected = false;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(async () => {
    // 回调校验代数与 port 活性，防旧回调悬挂
    if (myEpoch !== connEpoch || !portAlive) return;
    retryTimer = null;
    await doConnect();
  }, delay);
}

async function connectPort() {
  // 每次连接入口开启新代数，使旧定时器/回调全部失效
  connEpoch++;
  if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  retryAttempts = 0;

  // 建立 port（若已有则复用；SW 回收后 port 失效会自动重连）
  if (!port || !portAlive) {
    if (port) { try { port.disconnect(); } catch (e) {} port = null; }
    port = chrome.runtime.connect({ name: 'popup' });
    port.onMessage.addListener(handleMessage);
    port.onDisconnect.addListener(() => {
      portAlive = false;
      if (connected) setStatus(false, '重连中...');
      // SW 可能被回收，1.5s 后尝试整体重连（重新拉快照）
      reconnectTimer = setTimeout(connectPort, 1500);
    });
    portAlive = true;
  }

  await doConnect();
}

/** 订阅并等待快照：黄灯"连接中"，收到 snapshot 才转绿（由 handleMessage 决定）。
 *  找不到直播 tab 时也进入退避重试——首次进入直播间 URL 可能是中间态（SPA 跳转中），
 *  稍等片刻重新查找即可命中，避免直接红灯锁死。 */
async function doConnect() {
  const myEpoch = connEpoch;
  if (!portAlive || myEpoch !== connEpoch) return;

  const tabId = await findLiveTabId();
  if (myEpoch !== connEpoch || !portAlive) return;
  if (tabId == null) {
    // 没有直播 tab：进入重试（黄灯），最终仍无则红灯提示
    scheduleRetry('未找到直播间页面');
    return;
  }

  setStatus('pending', '连接中...');
  connected = false;
  try {
    port.postMessage({ cmd: 'subscribe', tabId });
  } catch (e) {
    // port 可能刚断开，交给 onDisconnect 的重连逻辑
    console.warn('[DouyinCapture] subscribe post failed:', e);
  }
}

function setStatus(state, text) {
  const dot = $('#statusDot');
  const txt = $('#statusText');
  const conn = $('.conn');
  const live = $('.live-pill');
  let key;
  if (state === true) {
    dot.className = 'dot dot-live';
    txt.textContent = text || '已连接';
    key = 'live';
  } else if (state === 'pending') {
    dot.className = 'dot dot-pending';
    txt.textContent = text || '连接中...';
    key = 'pending';
  } else {
    dot.className = 'dot dot-offline';
    txt.textContent = text || '未连接';
    key = 'offline';
  }
  // 胶囊整体随状态着色（此前写死绿色，红灯时仍是绿胶囊）
  conn.dataset.state = key;
  // 长文案（重试原因等）悬浮可看全文，不撑爆头部
  txt.title = txt.textContent;
  // LIVE 徽章只在真实连接时显示
  live.classList.toggle('hidden', key !== 'live');
}

// ========== 事件绑定 ==========

// 屏蔽规则（防抖：连续输入时只在停顿后重建一次，避免大量弹幕时卡顿）
let filterDebounce = null;
function onFilterChange() {
  clearTimeout(filterDebounce);
  filterDebounce = setTimeout(rebuildDanmuView, 200);
}

$('#filterUserLevel').addEventListener('input', (e) => {
  filterRules.userLevelMin = Math.max(0, Number(e.target.value) || 0);
  saveFilterRules();
  updateFilterHint();
  onFilterChange();
});

$('#filterFansLevel').addEventListener('input', (e) => {
  filterRules.fansLevelMin = Math.max(0, Number(e.target.value) || 0);
  saveFilterRules();
  updateFilterHint();
  onFilterChange();
});

// 标签页
document.querySelectorAll('.tab').forEach(t => {
  t.addEventListener('click', () => switchTab(t.dataset.tab));
});

// 暂停/恢复（只冻结渲染，后台继续记录）
$('#btnPause').addEventListener('click', () => {
  paused = !paused;
  const btn = $('#btnPause');
  btn.textContent = paused ? '已暂停' : '继续';
  btn.title = paused ? '恢复显示' : '暂停显示（后台继续记录）';
  btn.classList.toggle('paused', paused);
  if (!paused) {
    // 恢复时把暂停期间积累的数据一次性补上
    rebuildDanmuView();
    updateGiftOverview();
    renderGiftTables();
  }
});

// 弹幕列表滚动：回到接近底部时清掉"新消息"浮标
$('#danmuList').addEventListener('scroll', () => {
  if (isNearBottom() && pendingNewCount > 0) {
    pendingNewCount = 0;
    updateJumpPill();
  }
});

// "↓ 新消息"浮标：点击跳回底部
$('#jumpNew').addEventListener('click', () => {
  const list = $('#danmuList');
  list.scrollTop = list.scrollHeight;
  pendingNewCount = 0;
  updateJumpPill();
});

// 导出（弹幕视图 → 弹幕明细；礼物视图 → 流水明细；总览视图无导出，按钮已隐藏）
$('#btnExport').addEventListener('click', () => {
  if (activeTab === 'danmu') exportDanmu();
  else exportGiftLog();
});

// ========== 启动 ==========

// 显示扩展版本号（标题栏），便于确认加载版本
(function showVersion() {
  const el = document.getElementById('extVersion');
  if (!el) return;
  try {
    const v = chrome.runtime.getManifest().version;
    el.textContent = 'v' + v;
  } catch (e) {
    el.textContent = '';
  }
})();

(async function init() {
  await loadFilterRules();
  switchTab('danmu');
  connectPort();
})();
