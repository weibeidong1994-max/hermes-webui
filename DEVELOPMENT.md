# Hermes Agent WebUI 开发文档

## 一、项目概述

Hermes Agent WebUI 是基于 Lit 3 的单页应用，通过浏览器与 Hermes Agent 进行对话、会话管理和配置操作。

| 层级 | 技术 | 用途 |
|------|------|------|
| 前端框架 | Lit 3.2 | Web Components + Shadow DOM 样式隔离 |
| 构建工具 | Vite 5.4 | 开发服务器 (HMR)、生产构建 |
| 语言 | TypeScript 5.6 | 类型安全 |
| Markdown | marked 14.0 | 消息内容渲染 |
| 代码高亮 | highlight.js 11.10 | 代码块语法高亮 |
| 后端 | aiohttp | Hermes Agent 已有的 HTTP 服务器 |
| API 格式 | OpenAI 兼容 | Chat Completions + Streaming SSE |

## 二、目录结构

```
webui/
├── index.html              # HTML 入口（含主题闪烁防护的内联 CSS）
├── package.json
├── vite.config.ts          # base: '/ui/'，dev 代理 → localhost:8642
├── tsconfig.json
├── DEVELOPMENT.md          # 本文档
├── public/
│   └── favicon.svg
└── src/
    ├── main.ts             # 入口：导入 theme.css + 所有组件
    ├── app.ts              # 主组件 <hermes-app>，左右分栏布局 + 主题切换
    ├── styles/
    │   ├── theme.css       # ★ 全局主题变量（:root），唯一变量定义处
    │   └── shared.ts       # 仅 box-sizing 重置，不含任何变量
    ├── components/
    │   ├── chat-view.ts    # 聊天视图：消息列表 + 流式响应 + 欢迎页
    │   ├── session-list.ts # 侧边栏会话列表：搜索 + 新建会话
    │   ├── message-item.ts # 单条消息：Markdown 渲染 + 代码高亮
    │   ├── input-box.ts    # 消息输入框：自动高度 + Enter 发送
    │   ├── config-nav.ts   # 设置页侧边导航
    │   └── config-panel.ts # 设置页表单：Model/Agent/Terminal/Platforms
    └── services/
        ├── api.ts          # API 客户端：SSE 流式、会话 CRUD、配置读写
        └── types.ts        # TypeScript 类型定义
```

## 三、架构设计

### 3.1 组件层级

```
<hermes-app>                          # 根组件，管理路由状态
├── <aside class="sidebar">
│   ├── .sidebar-header (logo + 折叠按钮)
│   ├── .sidebar-nav (Chat / Settings 切换)
│   ├── <session-list>                # Chat 模式
│   └── <config-nav>                  # Settings 模式
└── <main class="main">
    ├── .main-header (标题 + 主题切换)
    ├── <chat-view>                   # Chat 模式
    │   ├── <message-item> × N        # 历史消息
    │   ├── .tool-progress            # 工具进度（流式时显示）
    │   ├── <message-item>            # 流式中的助手消息
    │   └── <input-box>               # 输入框
    └── <config-panel>                # Settings 模式
```

### 3.2 主题系统

**核心原则**：所有 CSS 变量只在 `theme.css` 的 `:root` 中定义一次，通过 CSS 继承自动穿透 Shadow DOM。

```
:root { --bg: #08090d; ... }           ← theme.css 定义
  └── <html> 继承
      └── <body> 继承
          └── <hermes-app> 继承        ← Shadow DOM 边界
              └── var(--bg) 生效 ✓
                  └── <chat-view> 继承  ← Shadow DOM 边界
                      └── var(--bg) 生效 ✓
```

切换主题只需一行：
```typescript
document.documentElement.setAttribute('data-theme', 'light');
```
无需向子组件传递 theme 属性，无需在每个组件的 `:host` 中重复定义变量。

**注意事项**：
- `shared.ts` 只含 `box-sizing: border-box`，**不要**在里面添加 CSS 变量
- 新增组件只需 `import { sharedStyles } from '../styles/shared'`，变量自动可用
- 如需新变量，只在 `theme.css` 的 `:root` 和 `:root[data-theme="light"]` 中添加
- 组件 CSS 中不要使用硬编码颜色值（如 `#0d0f15`），始终用 `var(--xxx)`

### 3.3 事件通信

组件间通过 CustomEvent 通信（`bubbles: true, composed: true` 穿透 Shadow DOM）：

| 事件名 | 发射者 | 监听者 | 数据 |
|--------|--------|--------|------|
| `select` | session-list | app | `{ session: Session }` |
| `new-chat` | session-list | app | — |
| `send` | input-box | chat-view | `{ message: string }` |
| `session-updated` | chat-view | app | — |
| `new-session-created` | chat-view | app | — |
| `select` | config-nav | app | `{ section: ConfigSection }` |

### 3.4 数据流

```
用户输入 → input-box (send event)
         → chat-view.handleSend()
           → api.streamChat() (SSE 流)
           → 逐 chunk 更新 streamingContent
           → 完成后追加 assistant message
           → 触发 session-updated / new-session-created
         → app.handleNewSessionCreated()
           → api.listSessions() 刷新会话列表
```

## 四、后端 API

后端路由在 `gateway/platforms/api_server.py` 中定义：

| 路由 | 方法 | 功能 |
|------|------|------|
| `/ui/` | GET | WebUI 入口 |
| `/ui/{path:.*}` | GET | 静态文件 (SPA fallback) |
| `/api/sessions` | GET | 会话列表 |
| `/api/sessions/{id}` | GET | 单个会话 |
| `/api/sessions/{id}` | DELETE | 删除会话 |
| `/api/sessions/{id}/messages` | GET | 会话消息 |
| `/api/config` | GET | 获取配置 |
| `/api/config` | PATCH | 更新配置 |
| `/v1/chat/completions` | POST | Chat (SSE 流式) |

## 五、启动方式

```bash
# 1. 构建 WebUI
cd webui && npm run build

# 2. 启动 Hermes Gateway
hermes gateway start

# 3. 访问
open http://127.0.0.1:8642/ui/

# 开发模式（热更新，代理 API 到 8642）
cd webui && npm run dev
# → http://localhost:3000/ui/
```

## 六、已知局限与后续方向

1. **API 只返回简化消息** — `/api/sessions/{id}/messages` 过滤掉了 tool calls、reasoning、token 用量。如需展示完整执行过程，需扩展 API。
2. **highlight.js 全量打包** — 约 1MB，可用动态 import 或只注册常用语言来缩减。
3. **无会话删除 UI** — API 已支持 DELETE，前端尚未添加删除按钮。
4. **无断线重连** — SSE 中断后无自动重试机制。
5. **主题切换不持久到组件** — 当前通过 `:root` 属性切换，如果动态添加新组件需要确保 `:root` 上的 `data-theme` 已设置。

## 七、开发历史

### v1.0.0 — 初始版本
- 基于 Lit 的左右分栏布局
- 聊天、会话管理、配置管理
- SSE 流式响应
- Markdown + 代码高亮

### v1.1.0 — 代码优化 + 视觉刷新
- **消除 CSS 变量重复**：从每个组件 `:host` 重复 ~30 个变量 → 统一在 `theme.css :root` 定义，利用 CSS 继承穿透 Shadow DOM
- **修复 SSE 解析 Bug**：`api.ts` 中工具进度事件的行索引查找可能匹配错误行，改为正确的游标推进方式
- **修复配置面板浅拷贝 Bug**：`updateConfig()` 使用展开运算符只做了浅拷贝，嵌套对象仍被直接修改，改为 `JSON.parse(JSON.stringify())` 深拷贝
- **修复主题切换**：`lightThemeStyles` 只在 `app.ts` 导入，6 个子组件缺少浅色变量；改为全局 `:root` 方案，一行切换生效
- **消除欢迎页重复**：chat-view 中欢迎页 HTML 重复约 60 行，提取为 `renderWelcomeScreen()` 方法
- **视觉刷新**：更深色调、闪电 logo (SVG)、浮动动画欢迎页、消息进入动画、代码块语言标签、渐变按钮、更精致的输入框焦点态
