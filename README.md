# douyin-live-capture

> 抖音直播间实时数据捕获浏览器扩展 · v0.4.5

---

## 一、项目概述

### 1.1 项目目标

为数据分析人员、运营团队及开发者提供**零配置、零签名**的抖音直播间实时数据采集能力。安装扩展后，打开直播间即自动捕获弹幕、礼物等互动数据，数据在浏览器会话内存中实时流转，并通过弹出面板进行实时查看与 CSV 导出。

### 1.2 核心指标

| 指标 | 当前状态 |
|------|---------|
| 消息解析类型 | 8 种（弹幕/礼物/进出/点赞/关注/统计/控制/粉丝牌） |
| 会话存储类型 | 2 种（弹幕 + 礼物，各上限 3000 条 FIFO） |
| 外部依赖 | 0 |
| 数据存储方式 | 页面会话内存（非 IndexedDB） |
| 安装步骤 | 3 步加载即用 |

### 1.3 适用场景

- 直播间弹幕实时观察与记录
- 主播礼物收入统计与排行
- 直播间互动数据分析（弹幕量、礼物流水）
- 运营复盘（CSV 导出后续处理）

---

## 二、快速使用

### 2.1 安装

1. 打开 `edge://extensions/`（Chrome 使用 `chrome://extensions/`）
2. 开启右上角「开发人员模式」
3. 点击「加载解压缩的扩展」，选择 `douyin-live-capture` 目录
4. 确认扩展图标出现在浏览器工具栏

### 2.2 开始采集

1. 在浏览器中登录 [抖音直播](https://live.douyin.com/)
2. 打开任意正在直播的直播间页面（URL 格式：`live.douyin.com/{房间号}`）
3. 扩展自动开始采集，无需任何额外操作

### 2.3 查看数据

1. 点击工具栏的扩展图标，打开弹出面板
2. 面板自动连接当前直播间页面，实时显示采集数据
3. 面板包含 5 个标签页：

| 标签页 | 内容 |
|--------|------|
| 弹幕流 | 实时弹幕列表，含昵称、贵族等级、粉丝牌、内容、时间 |
| 礼物总览 | 钻石总额、礼物件数、送礼人数 |
| 礼物分类 | 按礼物名统计件数、钻石、占比 |
| 用户排行 | 按送礼用户统计件数、钻石，降序排列 |
| 时间趋势 | 按分钟统计礼物件数与钻石 |

### 2.4 导出数据

- 点击工具栏「📥 导出 CSV」按钮
- 导出内容随当前标签页变化：弹幕流导出弹幕记录，礼物标签页导出对应礼物报表
- CSV 文件带 UTF-8 BOM，可直接用 Excel 打开无乱码

### 2.5 屏蔽规则

- 在面板顶部「屏蔽显示」区域设置贵族等级 / 粉丝牌等级下限
- 低于阈值的弹幕在列表中隐藏（统计和导出仍包含全量数据）
- 规则自动保存到 `chrome.storage.local`，下次打开面板自动恢复

### 2.6 注意事项

- **必须先登录抖音**，未登录状态下无法捕获数据
- **必须进入正在直播的房间**，未开播的页面无数据
- 数据存储在页面会话内存中：**关闭/刷新直播页会清空数据**，开关弹出面板不影响
- 弹出面板需在直播页打开的状态下使用，面板会自动查找直播间标签页并连接

---

## 三、交付物清单

### 3.1 浏览器扩展

| 文件 | 职责 | 行数 |
|------|------|------|
| `manifest.json` | MV3 扩展配置清单 | 34 行 |
| `content.js` | MAIN world 注入 · WebSocket/XHR/Fetch 劫持 · 消息解析 | 413 行 |
| `bridge.js` | ISOLATED world 桥接 · 会话存储池 | 78 行 |
| `background.js` | Service Worker · 纯中转层（popup ↔ bridge） | 63 行 |
| `proto_decoder.js` | Protobuf 零依赖解码器（自动生成） | ~2700 行 |
| `popup.html` | 可视化面板结构 | 138 行 |
| `popup.css` | 面板样式（深色主题） | 391 行 |
| `popup.js` | 面板逻辑 · 实时接收 · 渲染 · 统计 · CSV 导出 | 619 行 |
| `icons/icon.svg` | 扩展图标 | — |

### 3.2 文档

| 文件 | 面向角色 |
|------|---------|
| `README.md`（本文件） | 项目成员、技术评审 |
| `OPTIMIZATION.md` | 开发者（优化计划与已知问题） |

---

## 四、系统架构

### 4.1 架构概览

```
┌──────────────────────────────────────────────────────────────┐
│                        数据采集层                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  content.js (MAIN world)                                │ │
│  │  ├─ WebSocket Hook  ─── 原型链劫持 addEventListener     │ │
│  │  │                      + onmessage setter              │ │
│  │  ├─ XHR Hook       ─── 原型链劫持 open/send             │ │
│  │  ├─ Fetch Hook     ─── 劫持 window.fetch                │ │
│  │  └─ Proto Parser   ─── 8 类消息解码 + 标准化输出          │ │
│  └──────────────────────┬──────────────────────────────────┘ │
│                         │ window.postMessage                  │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  bridge.js (ISOLATED world)                             │ │
│  │  ├─ 会话存储池  ─── 弹幕/礼物各 3000 条上限 (FIFO)        │ │
│  │  └─ 实时增量转发 ─── chrome.runtime.sendMessage          │ │
│  └──────────────────────┬──────────────────────────────────┘ │
└─────────────────────────┼────────────────────────────────────┘
                          │
┌─────────────────────────┼────────────────────────────────────┐
│                        中转层                                  │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  background.js (Service Worker)                         │ │
│  │  ├─ popup 连接时 → 向 bridge 拉取快照 → 回传 popup       │ │
│  │  └─ bridge 增量消息 → 转发给在线的 popup port            │ │
│  └──────────────────────┬──────────────────────────────────┘ │
└─────────────────────────┼────────────────────────────────────┘
                          │ chrome.runtime.connect (port)
┌─────────────────────────┼────────────────────────────────────┐
│                        数据展示层                              │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  popup.js + popup.html + popup.css                      │ │
│  │  ├─ port 实时接收   ─── snapshot（全量）+ delta（增量）   │ │
│  │  ├─ 弹幕流渲染      ─── rAF 节流，DOM 上限 300 节点       │ │
│  │  ├─ 礼物统计        ─── 总览/分类/用户排行/时间趋势       │ │
│  │  ├─ 屏蔽规则        ─── 贵族等级 + 粉丝牌等级             │ │
│  │  └─ CSV 导出        ─── 按当前标签页分发                 │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 4.2 数据通道

项目同时劫持三条传输通道，确保覆盖不同页面版本：

| 通道 | 协议 | URL 模式 | 传输格式 | 说明 |
|------|------|---------|---------|------|
| WebSocket | WSS | `webcast5-ws-*-lf.douyin.com` | PushFrame → gzip → Response | 主通道，实时推送 |
| XHR | HTTPS | `GET /webcast/im/fetch/` | Response (protobuf) | 辅助通道，被动读取 |
| Fetch | HTTPS | `GET /webcast/im/fetch/` | Response (protobuf) | 辅助通道，clone 响应 |

> WebSocket 为主通道（低延迟实时推送），XHR/Fetch 为辅助通道。三条通道独立劫持，仅处理 `webcast/im/` 路径的请求，不影响页面其他请求（登录、视频流等）。

### 4.3 数据生命周期

```
采集流程:
  content.js 解析消息 → postMessage → bridge.js
                                        ├─ chat/gift 存入会话内存（FIFO 3000 条）
                                        └─ chrome.runtime.sendMessage(delta) → background
                                                                                ↓
                                                                         popup port（在线时转发）
                                                                                ↓
                                                                         popup.js 实时渲染

popup 打开/重连:
  popup → background(subscribe, tabId) → bridge(getSnapshot) → 返回全量快照
                                                                      ↓
                                                              popup 重建内存 + 后续接收 delta
```

**关键特性**：
- popup 关闭/重开不丢数据（数据在 bridge 跟随页面存活）
- 直播页刷新/关闭会清空数据（会话内存模式）
- Service Worker 被回收后，popup 会自动重连并重新拉取快照

### 4.4 安全域隔离机制

Chrome MV3 的 `content_scripts` 支持两种注入模式：

```
┌─────────────────────────────────────────┐
│              页面 JS 上下文                │
│  ┌───────────────────────────────────┐  │
│  │ world: "MAIN"                     │  │
│  │ · 与页面共享 window 对象            │  │
│  │ · 可访问页面 WebSocket 实例         │  │
│  │ · 无 chrome.runtime API           │  │
│  │                                   │  │
│  │ content.js + proto_decoder.js     │  │
│  │           ↓ postMessage            │  │
│  └───────────│───────────────────────┘  │
│              │                          │
│  ┌───────────│───────────────────────┐  │
│  │ world: "ISOLATED" (默认)          │  │
│  │ · 独立的 JS 执行环境               │  │
│  │ · 无法访问页面变量                 │  │
│  │ · 可用 chrome.runtime API         │  │
│  │                                   │  │
│  │ bridge.js                         │  │
│  │           ↓ chrome.runtime.send   │  │
│  └───────────│───────────────────────┘  │
└──────────────│──────────────────────────┘
               ↓
        Service Worker (background.js)
               ↓
        popup.js (扩展弹出面板)
```

### 4.5 技术选型：为什么是浏览器扩展

| 方案 | 签名复杂度 | 登录态管理 | 设备指纹 | 风控风险 |
|------|----------|----------|---------|---------|
| 独立客户端（如 douyinLive） | 需自研签名引擎 | 需手动配置 Cookie | 需模拟 | 高 |
| **浏览器扩展（本项目）** | **无需签名** | **自动继承** | **真实浏览器** | **低** |

浏览器页面本身已持有抖音服务器认可的完整鉴权信息，直接劫持页面内的现成连接即可获取数据。

---

## 五、数据协议

### 5.1 消息解析类型

content.js 支持解析以下 8 种消息类型：

| type | 对应 Proto 方法 | 触发场景 | 关键字段 |
|------|----------------|---------|---------|
| `chat` | WebcastChatMessage | 用户发送弹幕 | content, nickname, uid, userLevel, fansClub, fansLevel, payGrade |
| `gift` | WebcastGiftMessage | 用户赠送礼物 | giftName, giftId, count, combo, diamond, fanTicket |
| `member` | WebcastMemberMessage | 用户进入/离开 | nickname, uid, action(enter/leave) |
| `like` | WebcastLikeMessage | 用户点赞 | count, total, nickname |
| `social` | WebcastSocialMessage | 关注/分享 | nickname, uid, action(follow/share) |
| `stats` | WebcastRoomStatsMessage | 房间统计更新 | displayShort, displayLong, total |
| `control` | WebcastControlMessage | 服务端控制指令 | action（3=下播） |
| `fansclub` | WebcastFansclubMessage | 粉丝牌变更 | raw_method |

> **注意**：当前 bridge.js 会话存储池仅持久保存 `chat` 和 `gift` 两种类型。其他类型（member/like/social/stats/control/fansclub）会实时转发给 background，但 popup.js 目前仅处理 chat 和 gift。

### 5.2 标准化消息格式

content.js 解析后通过 postMessage 发送给 bridge 的消息结构：

```typescript
interface CaptureMessage {
  source:  'douyin-live-capture';
  roomId:  string;       // 直播间 ID（从 URL 路径提取）
  type:    string;       // chat | gift | member | like | social | stats | control | fansclub
  data:    object;       // 业务数据（按 type 变化）
  _id:     string;       // 本地去重 ID（格式: "随机前缀-序号-时间戳"）
  ts:      number;       // 采集时间（Unix 毫秒）
}
```

### 5.3 用户信息字段映射

| 业务含义 | 字段路径 | Proto 链 |
|---------|---------|---------|
| 用户 ID | `User.id` | field 1 |
| 昵称 | `User.nickname` | field 3 |
| 贵族等级 | `User.pay_grade.level` | field 23 → PayGrade → field 6 |
| 贵族名称 | `User.pay_grade.name` | field 23 → PayGrade → field 3 |
| 粉丝牌名称 | `User.fans_club.data.club_name` | field 24 → FansClub → field 1 → FansClubData → field 1 |
| 粉丝牌等级 | `User.fans_club.data.level` | field 24 → FansClub → field 1 → FansClubData → field 2 |

### 5.4 礼物数据说明

```typescript
// content.js 输出的 gift 消息 data 字段
interface GiftData {
  giftName:  string;   // 礼物名称（无名称时显示 #giftId）
  giftId:    number;   // 礼物 ID
  count:     number;   // 本次连击内件数 (repeat_count)
  combo:     number;   // 连击序号 (combo_count)
  diamond:   number;   // 单件钻石价 (gift.diamond_count)
  fanTicket: number;   // 粉丝票数量
  // ...用户信息字段
}
```

> **钻石总额计算**：由 popup.js 层计算，`钻石总额 = count × diamond`。注意：连击场景下同一礼物可能推送多帧（repeat_count 递增），当前统计口径为每帧累加，可能存在连击高估问题（详见 OPTIMIZATION.md P1-2）。

---

## 六、Protobuf 解码子系统

### 6.1 设计原则

| 原则 | 说明 |
|------|------|
| 零外部依赖 | 不使用 protobufjs，手写 wire-type 解码器 |
| 代码生成 | Python 脚本从 pb2 模块自动生成 JS 代码 |
| 容错设计 | 未知字段自动跳过，解码失败不影响其他消息 |
| snake_case | 解码器输出字段名与 Proto schema 一致（非 camelCase） |

### 6.2 已注册的 Proto Schema

```
传输层:   PushFrame, Response, Message, PushHeader
业务层:   ChatMessage, GiftMessage, MemberMessage, LikeMessage,
          SocialMessage, RoomStatsMessage
数据层:   User, GiftStruct, PayGrade, FansClub, FansClubData
```

### 6.3 解码流程

```
proto_py/new_douyin_pb2.py (Python protobuf 编译产物)
        │
        ↓ 读取消息描述符
proto2js.py (生成器脚本，不在扩展包内)
        │
        ↓
proto_decoder.js (JS 解码器，约 2700 行)
        ├─ PROTO_SCHEMAS  ← 字段映射表
        ├─ decodeProto()  ← 通用 wire-type 递归解码器
        └─ decodeXxx()    ← 各类型专用解码快捷函数
```

### 6.4 Wire-Type 解码核心

Protobuf 二进制编码 = Tag + Length + Value 三元组序列：

```
tag 结构:
  bits: [field_number (高位)] [wire_type (低 3 位)]
    wire_type 0 → Varint (int32/64, uint32/64, bool, enum)
    wire_type 2 → Length-delimited (string, bytes, nested message)
```

解码器循环读取 tag → 查 schema → 按 wire_type 解码 → 递归处理嵌套消息 → 跳过未知字段。

---

## 七、可视化面板

### 7.1 功能清单

| 功能 | 实现方式 | 说明 |
|------|---------|------|
| 实时弹幕流 | port delta + rAF 节流渲染 | DOM 上限 300 节点，超出移除最早节点 |
| 弹幕统计 | 弹幕总数 / 显示数 / 屏蔽数 | 实时计算 |
| 礼物总览 | 钻石总额 / 礼物件数 / 送礼人数 | 内存实时累加 |
| 礼物分类 | 按礼物名聚合 | 2s 节流重渲染 |
| 用户排行 | 按送礼用户聚合 | 降序排列 |
| 时间趋势 | 按分钟聚合 | 时间正序 |
| 屏蔽规则 | 贵族等级 + 粉丝牌等级阈值 | 仅隐藏显示，统计/导出含全量 |
| 暂停恢复 | 布尔标志位 | 冻结增量接收 |
| CSV 导出 | Blob + `<a download>` | 按当前标签页分发，UTF-8 BOM |
| 状态指示 | 🟢绿点脉冲 / ⚫灰点 | 对应：已连接 / 未连接 |
| 自动重连 | port 断开 1.5s 后重连 | 重新拉取快照 |

### 7.2 弹幕卡片渲染

```
[昵称] [贵X] [粉丝牌LvX] 弹幕内容              20:30:15
```

- 昵称：最大宽度 90px，超出省略
- 贵族等级标签：黄底
- 粉丝牌标签：蓝底
- 内容：自动换行
- 时间：右对齐

### 7.3 CSV 导出格式

| 标签页 | 导出文件 | 表头 |
|--------|---------|------|
| 弹幕流 | 弹幕记录-{时间戳}.csv | 时间, 昵称, UID, 贵族等级, 粉丝牌, 粉丝牌等级, 内容 |
| 礼物总览 | 礼物总览-{时间戳}.csv | 指标, 数值 |
| 礼物分类 | 礼物分类-{时间戳}.csv | 礼物名, 件数, 钻石, 占比% |
| 用户排行 | 送礼排行-{时间戳}.csv | 排名, 昵称, UID, 件数, 钻石 |
| 时间趋势 | 礼物趋势-{时间戳}.csv | 时间, 件数, 钻石 |

---

## 八、风险与已知限制

### 8.1 已知限制

| 限制 | 影响 | 缓解措施 |
|------|------|---------|
| 会话内存存储 | 刷新/关闭直播页会清空数据 | 及时导出 CSV |
| 仅存储 chat/gift | 其他类型消息不持久保存 | 后续版本可扩展 |
| 连击礼物统计口径 | 连击场景可能高估件数与钻石 | 详见 OPTIMIZATION.md P1-2 |
| 需要登录态 | 未登录抖音无法捕获 | 先登录再打开直播间 |
| `pay_grade.name` 在 XHR 中为空 | 贵族名称偶尔缺失 | WebSocket 通道可补全 |
| Service Worker 生命周期 | 长时间不活动可能被回收 | popup 自动重连并拉取快照 |
| 无跨通道去重 | WS 与 HTTP 可能捕获重复消息 | 详见 OPTIMIZATION.md P1-1 |

### 8.2 架构决策

| 编号 | 决策 | 理由 |
|------|------|------|
| AD-01 | 采用浏览器扩展 | 零签名，低风控，自动继承登录态 |
| AD-02 | MAIN world 注入 | 必须共享页面作用域才能劫持 WebSocket |
| AD-03 | 手写 Proto 解码器 | 避免外部依赖体积，完全可控 |
| AD-04 | 三通道独立劫持 | 覆盖不同页面版本的传输方式 |
| AD-05 | 会话内存存储（非 IndexedDB） | 实现简单，性能开销小，适合实时看板场景 |
| AD-06 | bridge 作为存储层 | 数据跟随页面生命周期，popup 开关不影响 |
| AD-07 | background 纯中转 | MV3 Service Worker 不适合持有业务数据 |

### 8.3 后续规划

详见 `OPTIMIZATION.md`，主要方向：

| 优先级 | 事项 |
|--------|------|
| P0 | WebSocket Hook 正确性与反检测收敛 |
| P1 | 跨通道消息去重 + 礼物连击统计口径修正 |
| P2 | 会话数据模型增量化 + 是否恢复 IndexedDB 决策 |
| P3 | 热路径性能优化（弹幕计数增量化、礼物表按需渲染） |
| P4 | 产品体验（房间信息展示、下播 UI 响应） |

---

## 九、功能验证

| 验证项 | 操作 | 预期结果 |
|--------|------|---------|
| 扩展加载 | 加载解压扩展 | 图标出现在工具栏 |
| 弹幕捕获 | 打开直播间，等待弹幕 | 面板弹幕流实时显示，含昵称+等级+内容 |
| 礼物捕获 | 等待或触发礼物 | 礼物总览钻石数增长，分类表出现记录 |
| 统计更新 | 持续观察 | 弹幕数/礼物数持续增长 |
| 导出 | 点击「导出 CSV」 | 下载对应格式 CSV 文件 |
| 屏蔽 | 设置等级阈值 | 弹幕列表隐藏低等级，统计不变 |
| 暂停 | 点击「暂停」 | 消息停止更新，再点击恢复 |
| 重连 | 关闭面板再打开 | 自动连接，数据恢复（不丢失） |

---

## 十、故障排查

| 症状 | 可能原因 | 解决 |
|------|---------|------|
| 面板显示「未找到直播间页面」 | 没有打开直播页 | 打开 `live.douyin.com/{房间号}` |
| 面板显示「未连接」 | 直播页未登录或未开播 | 登录抖音，确认直播画面正常 |
| 面板无消息 | Service Worker 未启动 | 刷新直播间页面后重开面板 |
| 面板无消息 | content.js 未注入 | 检查扩展是否完整安装，查看页面控制台 `[DouyinCapture]` 日志 |
| 导出 CSV 为空 | 当前无数据 | 确认面板有数据后再导出 |
| 面板频繁断连 | Service Worker 被回收 | 属正常现象，面板会自动重连 |

---

## 十一、项目里程碑

| 版本 | 日期 | 核心交付 |
|------|------|---------|
| v0.1.0 | 2026-06 | 最小可行产品：WS Hook + 弹幕/礼物解析 |
| v0.2.0 | 2026-06 | 字段修正：pay_grade.level / fans_club.data；Proto Schema 扩展 |
| v0.3.0 | 2026-06 | 架构重构：三通道劫持 · 控制消息 · 统计面板 |
| v0.3.1 | 2026-06 | Hook 方案改为原型链修改；会话内存架构；CSV 导出 |
| v0.4.0 | 2026-08 | 跨通道消息去重；varint 64 位精度修复 |
| v0.4.1 | 2026-08 | 礼物连击增量统计修正；跨通道指纹去重 |
| v0.4.4 | 2026-08 | 弹幕渲染游标修复（消除双倍显示）；popup 版本号显示 |
| v0.4.5 | 2026-08 | popup UI 重构：深色极简风（Vercel 式）· 底部 Tab Bar 单导航 · SVG 图标 · 两行弹幕布局 |

---

## 十二、参考项目

- [jwwsjlm/douyinLive](https://github.com/jwwsjlm/douyinLive) — Go 独立客户端，自研签名引擎
- [ihmily/DouyinLiveRecorder](https://github.com/ihmily/DouyinLiveRecorder) — Python 录制器，含签名逻辑参考

本项目与 douyinLive 是同目标不同路线：他们解决"无浏览器如何连接抖音"，本项目解决"有浏览器时如何更简单地采集数据"。
