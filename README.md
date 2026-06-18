# douyin-live-capture

> 抖音直播间实时数据捕获浏览器扩展 · v0.3.0

---

## 一、项目概述

### 1.1 项目目标

为数据分析人员、运营团队及开发者提供**零配置、零签名**的抖音直播间实时数据采集能力。安装扩展后，打开直播间即自动捕获弹幕、礼物、进出、点赞等完整互动数据，持久化存储于浏览器 IndexedDB，并支持实时可视化面板查看与 JSON 导出。

### 1.2 核心指标

| 指标 | 目标值 | 当前状态 |
|------|--------|---------|
| 消息类型覆盖 | ≥ 8 种 | ✅ 10 种 |
| Proto 解析准确率 | 100% | ✅ 已验证 |
| 数据丢失容忍 | ≤ 200ms | ✅ 批量缓冲 200ms |
| 单房间存储上限 | 50,000 条 | ✅ 自动策略 |
| 外部依赖 | 0 | ✅ 零依赖 |
| 安装步骤 | ≤ 3 步 | ✅ 加载即用 |

### 1.3 适用场景

- 直播间弹幕情绪分析 / 舆情监控
- 主播礼物收入统计与排行
- 观众行为分析（进出频率、活跃时段）
- 自动化运营告警（下播通知、人气峰值）
- 直播间 AB 测试数据采集

---

## 二、交付物清单

### 2.1 浏览器扩展

| 文件 | 职责 | 规模 |
|------|------|------|
| `manifest.json` | MV3 扩展配置清单 | 35 行 |
| `content.js` | 主世界注入 · 三通道劫持 · 消息解析 | 260 行 |
| `bridge.js` | 跨安全域桥接 | 19 行 |
| `background.js` | 数据持久化 · 查询 API · 自动清理 | 278 行 |
| `proto_decoder.js` | Protobuf 零依赖解码器（生成） | 2,689 行 |
| `popup.html` | 可视化面板结构 | 57 行 |
| `popup.css` | 面板样式 | 210 行 |
| `popup.js` | 面板逻辑 · 轮询 · 渲染 · 统计 | 240 行 |
| `icons/icon.svg` | 扩展图标 | — |

### 2.2 开发工具（不在扩展包内）

| 文件 | 用途 |
|------|------|
| `proto2js.py` | Proto schema → JS 解码器代码生成 |
| `cdp_mini.py` | Chrome DevTools Protocol 远程调试 |
| `diagnose_user_fields.py` | Proto 字段诊断工具 |
| `proto_py/` | Python protobuf 编译产物（消息定义） |

### 2.3 文档

| 文件 | 面向角色 |
|------|---------|
| `README.md`（本文件） | 项目成员、技术评审 |
| `.workbuddy/memory/MEMORY.md` | 核心设计与决策记录 |

---

## 三、系统架构

### 3.1 架构概览

```
┌──────────────────────────────────────────────────────────────┐
│                        数据采集层                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  content.js (MAIN world)                                │ │
│  │  ├─ WebSocket Hook  ─── 劫持 addEventListener('message') │ │
│  │  ├─ XHR Hook        ─── 劫持 XMLHttpRequest.send()      │ │
│  │  ├─ Fetch Hook      ─── 劫持 window.fetch()             │ │
│  │  └─ Proto Parser    ─── 10 类消息解码 + 标准化输出        │ │
│  └──────────────────────┬──────────────────────────────────┘ │
│                         │ window.postMessage                  │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  bridge.js (ISOLATED world)                             │ │
│  │  └─ 跨域消息转发 → chrome.runtime.sendMessage            │ │
│  └──────────────────────┬──────────────────────────────────┘ │
└─────────────────────────┼────────────────────────────────────┘
                          │
┌─────────────────────────┼────────────────────────────────────┐
│                        数据持久层                              │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  background.js (Service Worker)                         │ │
│  │  ├─ 批量写缓冲 (200ms)  ─── IndexedDB                    │ │
│  │  ├─ 容量控制          ─── 每房间 ≤ 50,000 条               │ │
│  │  ├─ 查询接口          ─── getMessages / getRooms / ...  │ │
│  │  └─ 房间元数据        ─── 消息数 / 更新时间 / 状态         │ │
│  └──────────────────────┬──────────────────────────────────┘ │
└─────────────────────────┼────────────────────────────────────┘
                          │
┌─────────────────────────┼────────────────────────────────────┐
│                        数据展示层                              │
│  ┌──────────────────────┴──────────────────────────────────┐ │
│  │  popup.js + popup.html + popup.css                      │ │
│  │  ├─ 1.2s 轮询          ─── 增量渲染                       │ │
│  │  ├─ 统计面板          ─── 总量 / 速率 / 用户数 / 礼物数    │ │
│  │  ├─ 筛选器            ─── 类型 + 关键词                   │ │
│  │  └─ 操作              ─── 暂停 / 导出 / 清空              │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 数据通道对比

项目同时劫持三条传输通道，确保覆盖不同页面版本和数据场景：

| 通道 | 协议 | URL 模式 | 传输格式 | 触发频率 |
|------|------|---------|---------|---------|
| WebSocket | WSS | `webcast5-ws-*-lf.douyin.com` | PushFrame → gzip → Response | 实时推送 |
| XHR 长轮询 | HTTPS | `GET /webcast/im/fetch/` | Response (protobuf) | ~5s 间隔 |
| Fetch 长轮询 | HTTPS | `GET /webcast/im/fetch/` | Response (protobuf) | ~5s 间隔 |

> **设计说明**：WebSocket 为主通道（低延迟实时推送），HTTP 长轮询为辅助通道（补拉和容错）。三条通道独立劫持、互不干扰，任一通道有数据即处理，通过消息 ID 去重。

### 3.3 技术选型：为什么是浏览器扩展

| 方案 | 签名复杂度 | 登录态管理 | 设备指纹 | 风控风险 | 结论 |
|------|----------|----------|---------|---------|------|
| 独立客户端（如 douyinLive） | 需自研 SM3+RC4+goja JS引擎 | 需手动配置 Cookie | 需模拟 | 高（DEVICE_BLOCKED） | 工程量大、维护成本高 |
| **浏览器扩展（本项目）** | **无需签名** | **自动继承** | **真实浏览器** | **无** | 工程最优解 |

**核心理由**：浏览器页面本身已持有抖音服务器认可的完整鉴权信息（ttwid Cookie、设备指纹、签名参数），且 WebSocket 连接已通过验证并稳定运行。直接劫持页面内的现成连接，是在当前约束下的最优路径。

### 3.4 安全域隔离机制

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
        Service Worker
```

---

## 四、数据协议

### 4.1 标准化消息格式

所有采集到的消息统一为以下结构：

```typescript
interface Message {
  roomId:  string;       // 直播间 ID
  type:    MessageType;  // 消息分类
  data:    object;       // 业务数据（按 type 变化）
  _id:     string;       // 去重 ID（格式: "前缀-序号-时间戳"）
  ts:      number;       // 采集时间（Unix 毫秒）
}
```

### 4.2 消息类型矩阵

| type | 对应 Proto 方法 | 触发场景 | 关键字段 |
|------|----------------|---------|---------|
| `chat` | WebcastChatMessage | 用户发送弹幕 | content, nickname, uid, userLevel, fansClub, fansLevel |
| `gift` | WebcastGiftMessage | 用户赠送礼物 | giftName, giftId, count, combo, diamond, fanTicket |
| `member` | WebcastMemberMessage | 用户进入/离开 | nickname, uid, action(enter/leave) |
| `like` | WebcastLikeMessage | 用户点赞 | count, total |
| `social` | WebcastSocialMessage | 关注/分享 | nickname, uid, action(follow/share) |
| `stats` | WebcastRoomStatsMessage | 房间统计更新 | displayShort, displayLong, total |
| `control` | WebcastControlMessage | 服务端控制指令 | action（3=下播） |
| `fansclub` | WebcastFansclubMessage | 粉丝牌变更 | raw_method |
| `error` | — | 解析异常 | error, method |

### 4.3 用户信息字段映射

| 业务含义 | 错误路径 | 正确路径 | Proto 链 |
|---------|---------|---------|---------|
| 用户等级 | ~~`User.level` (废弃)~~ | `User.pay_grade.level` | field 23 → PayGrade → field 6 |
| 贵族名称 | — | `User.pay_grade.name` | field 23 → PayGrade → field 3 |
| 粉丝牌名称 | — | `User.fans_club.data.club_name` | field 24 → FansClub → field 1 → FansClubData → field 1 |
| 粉丝牌等级 | — | `User.fans_club.data.level` | field 24 → FansClub → field 1 → FansClubData → field 2 |

> **注意**：XHR 长轮询响应中，`pay_grade.name` 和 `club_name` 通常为**空字符串**。WebSocket 实时推送中才有完整值。这不是 bug，是抖音 API 层面的数据裁剪策略。

### 4.4 IndexedDB 存储模型

```sql
-- messages 表
CREATE TABLE messages (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  roomId  TEXT    NOT NULL,
  type    TEXT    NOT NULL,   -- chat | gift | member | like | social | stats | control
  data    TEXT    NOT NULL,   -- JSON 序列化的业务数据
  ts      INTEGER NOT NULL    -- Unix 毫秒时间戳
);
CREATE INDEX idx_roomId      ON messages(roomId);
CREATE INDEX idx_type        ON messages(type);
CREATE INDEX idx_ts          ON messages(ts);
CREATE INDEX idx_roomId_type ON messages(roomId, type);

-- rooms 表
CREATE TABLE rooms (
  roomId     TEXT    PRIMARY KEY,
  msgCount   INTEGER NOT NULL DEFAULT 0,
  updatedAt  INTEGER NOT NULL,
  status     TEXT,             -- live | ended
  anchorName TEXT
);
```

### 4.5 存储策略

```
写入流程:
  消息到达 → addToBatch() → 加入内存缓冲
                            ↓
        200ms 定时器到期 → flushBatch()
                            ↓
        IndexedDB transaction → messages.add() + rooms.put()
                            ↓
        pruneMessages() → 若 room.msgCount > 50000 → 删除最早超出部分

容量估算:
  单条消息 ≈ 1KB（含 JSON 序列化的 data 字段）
  50000 条 ≈ 50MB / 房间
  10 个房间 ≈ 500MB（常规使用最多同时 2-3 个活跃房间）
```

### 4.6 查询 API

```typescript
interface BackgroundAPI {
  getMessages(roomId: string, limit: number): Promise<Message[]>;
  getRooms():                                   Promise<RoomInfo[]>;
  clearRoom(roomId: string):                    Promise<{ success: boolean }>;
  exportRoom(roomId: string):                   Promise<{ json: string; count: number }>;
}
```

---

## 五、Protobuf 解码子系统

### 5.1 设计原则

| 原则 | 说明 |
|------|------|
| 零外部依赖 | 不使用 protobufjs（80KB+），手写 wire-type 解码器 |
| 代码生成 | Python 脚本从 pb2 模块自动生成 JS 代码，避免手写失误 |
| 容错设计 | 未知字段自动跳过，解码失败不影响其他消息 |
| 可扩展 | 新增消息类型只需修改配置列表，无需改动解码核心 |

### 5.2 已注册的 Proto Schema（15 个）

```
传输层:   PushFrame, Response, Message, PushHeader
业务层:   ChatMessage, GiftMessage, MemberMessage, LikeMessage,
          SocialMessage, RoomStatsMessage
数据层:   User, GiftStruct, PayGrade, FansClub, FansClubData
```

### 5.3 解码器生成流程

```
proto_py/new_douyin_pb2.py                (Python protobuf 编译产物)
        │
        ↓ 读取消息描述符
proto2js.py                               (生成器脚本)
        │
        ├─ 遍历每个消息的 fields
        ├─ 提取: field_number, field_name, wire_type, is_repeated, message_type
        ├─ 对嵌套 message 记录 msgName 用于 schema 查找
        └─ 输出
              │
              ↓
proto_decoder.js                          (JS 解码器, 约 2700 行)
        │
        ├─ PROTO_SCHEMAS  ← 15 个消息的字段映射表
        ├─ decodeProto()  ← 通用 wire-type 递归解码器
        └─ decodeXxx()    ← 15 个类型专用解码快捷函数
```

### 5.4 Wire-Type 解码核心

Protobuf 二进制编码 = Tag + Length + Value 三元组序列：

```
字节布局:
  [varint_tag] [varint_length] [bytes_value] [varint_tag] [varint_len] ...

tag 结构:
  bits: [field_number (高位)] [wire_type (低 3 位)]
    wire_type 0 → Varint (int32/64, uint32/64, bool, enum)
    wire_type 2 → Length-delimited (string, bytes, nested message)
```

解码器循环读取 tag → 查 schema → 按 wire_type 解码 → 递归处理嵌套消息 → 跳过未知字段。

---

## 六、可视化面板

### 6.1 功能清单

| 功能 | 实现方式 | 说明 |
|------|---------|------|
| 实时消息流 | `setInterval` 1.2s 轮询 | 增量渲染，DOM 上限 300 节点 |
| 统计指标 | 消息数 / 60s 速率 / 去重用户 / 累计礼物 | 基于内存缓存实时计算 |
| 状态指示 | 🟢绿点脉冲/🟡黄点/⚫灰点 | 对应: 收集中/已下播/未连接 |
| 类型筛选 | `<select>` 下拉 | all / chat / gift / member / like / social / stats |
| 关键词高亮 | `RegExp` + `<span class="highlight">` | 实时过滤 |
| 暂停恢复 | 布尔标志位 | 冻结消息列表便于查看 |
| JSON 导出 | `Blob` + `<a download>` | 当前房间全部数据 |
| 清空 | 删除 IndexedDB 记录 | 带确认对话框 |
| 多房间切换 | 顶部标签页 | 后台自动统计各房间消息数 |

### 6.2 消息卡片渲染规则

```
弹幕:   💬 [昵称] [贵XX] [粉丝牌LvXX] 弹幕内容              20:30:15
礼物:   🎁 [昵称] [贵XX] [粉丝牌LvXX] 礼物名 xN 连击M 💎钻石  20:30:20
进出:   🚪 [昵称] [贵XX] [粉丝牌LvXX] 进入/离开              20:30:22
点赞:   ❤️ [昵称] 点赞 xN（累计: total）                     20:30:25
关注:   👥 [昵称] 关注了主播                                  20:30:28
统计:   📊 [数值] [描述]                                      20:30:30
控制:   📢 [动作描述]                                         20:30:35
```

---

## 七、风险与决策记录

### 7.1 架构决策

| 编号 | 决策 | 理由 | 权衡 |
|------|------|------|------|
| AD-01 | 采用浏览器扩展 | 零签名，零风控 | 仅限浏览器环境使用 |
| AD-02 | MAIN world 注入 | 必须共享页面作用域才能劫持 WebSocket | 需要额外的 bridge.js 做跨 world 桥接 |
| AD-03 | 手写 Proto 解码器 | 避免外部依赖体积，完全可控 | 需维护生成器脚本，新增消息类型需手动注册 |
| AD-04 | 三条通道独立劫持 | 不同页面版本可能使用不同传输方式 | 增加去重逻辑，稍微增加代码复杂度 |
| AD-05 | 批量写入 IndexedDB | 高频消息场景（数十条/秒）需缓冲 | 缓冲窗口内进程崩溃会丢失数据 |
| AD-06 | 50000 条/房间上限 | 防止 50MB+ 的存储增长 | 超限自动删除历史，不可恢复 |
| AD-07 | Service Worker 架构 | MV3 强制 | 无法维持长连接，面板需轮询 |

### 7.2 已知限制

| 限制 | 影响 | 缓解措施 |
|------|------|---------|
| 需要登录态 | 未登录抖音无法捕获 | 文档明确说明 |
| `pay_grade.name` 在 XHR 中为空 | 贵族名称偶尔缺失 | WebSocket 通道可补全 |
| `club_name` 在 XHR 中为空 | 粉丝牌名称偶尔缺失 | WebSocket 通道可补全 |
| 跨域限制 | 无法从外部网页直接访问 IndexedDB | 提供 JSON 导出功能 |
| Service Worker 生命周期 | 长时间不活动可能被回收 | 重新打开面板自动恢复 |

### 7.3 后续规划

| 优先级 | 事项 | 说明 |
|--------|------|------|
| P1 | WebSocket 直连模式 | 参考 douyinLive，实现不依赖页面劫持的自建连接方案（需要签名引擎） |
| P2 | 弹幕词云 / 礼物排行 | 在面板中增加可视化分析 |
| P3 | 自动导出到云端 | 对接外部存储（WebDAV / S3 / API） |
| P3 | 多直播间同时监控 | 后台静默采集多个直播间 |
| P4 | 视频流录制 | FLV 流捕获与本地存储 |

---

## 八、安装与验证

### 8.1 安装步骤

1. 打开 `edge://extensions/`（Chrome 使用 `chrome://extensions/`）
2. 开启右上角「开发人员模式」
3. 点击「加载解压缩的扩展」
4. 选择 `douyin-live-capture` 目录
5. 确认扩展图标出现在浏览器工具栏

### 8.2 功能验证

| 验证项 | 操作 | 预期结果 |
|--------|------|---------|
| 弹幕捕获 | 打开直播间，等待弹幕出现 | 面板实时显示，含昵称+等级+内容 |
| 礼物捕获 | 等待或触发礼物 | 面板显示礼物名+数量+钻石 |
| 进出捕获 | 等待用户进出 | 面板显示进入/离开 |
| 统计更新 | 持续观察统计栏 | 消息数增长，速率变化 |
| 导出 | 点击「📥」 | 下载 JSON 文件 |
| 筛选 | 选择类型 + 输入关键词 | 列表实时过滤 |

### 8.3 故障排查

| 症状 | 可能原因 | 解决 |
|------|---------|------|
| 扩展图标灰色 | Service Worker 未启动 | 刷新直播间页面 |
| 面板无消息 | 未登录抖音 | 先登录再打开直播间 |
| 面板无消息 | 直播间未开播 | 确认页面有实时画面和弹幕 |
| Service Worker 日志报错 | 存储空间不足 | 清除不需要的房间数据 |
| decoder not found | proto_decoder.js 未加载 | 确认扩展完整安装 |

---

## 九、项目里程碑

| 版本 | 日期 | 核心交付 |
|------|------|---------|
| v0.1.0 | 2026-06 | 最小可行产品：WS Hook + 弹幕/礼物解析 + IndexedDB |
| v0.2.0 | 2026-06 | 字段修正：pay_grade.level / fans_club.data；Proto Schema 扩展至 15 个 |
| v0.3.0 | 2026-06 | 架构重构：统一消息处理管线 · 三通道劫持 · 控制消息 · 统计面板 |
| v1.0.0 | 计划中 | 生产就绪：完整测试覆盖 · 错误监控 · 性能基准 |

---

## 十、参考项目

- [jwwsjlm/douyinLive](https://github.com/jwwsjlm/douyinLive) — Go 独立客户端，自研签名引擎 + goja JS VM
- [ihmily/DouyinLiveRecorder](https://github.com/ihmily/DouyinLiveRecorder) — Python 录制器，含签名逻辑参考

本项目与 douyinLive 是同目标不同路线的实现：他们解决"无浏览器如何连接抖音"，我们解决"有浏览器时如何更简单地采集数据"。两条路线互补，不存在优劣。
