# 项目结构

## 目录概览

```
zashboard/
├── src/                          # 源代码目录
│   ├── api/                      # API 请求层
│   ├── assembly/                 # 数据组装层
│   ├── assets/                   # 静态资源
│   ├── components/               # Vue 组件
│   ├── composables/              # 组合式函数
│   ├── config/                   # 配置文件
│   ├── constant/                 # 常量定义
│   ├── gen/                      # 生成的代码 (protobuf)
│   ├── helper/                   # 工具函数
│   ├── i18n/                     # 国际化
│   ├── observability/            # 可观测性
│   ├── router/                   # 路由配置
│   ├── store/                    # 状态管理
│   ├── types/                    # TypeScript 类型
│   ├── views/                    # 页面组件
│   ├── App.vue                   # 根组件
│   └── main.ts                   # 入口文件
├── public/                       # 公共静态资源
├── scripts/                      # 构建和验证脚本
├── vendor/                       # 第三方库
├── docs/                         # 开发者文档
├── .github/                      # GitHub Actions
├── .husky/                       # Git hooks
└── 配置文件
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tailwind.config.ts
    └── eslint.config.js
```

## 核心目录详解

### src/api/ - API 请求层

封装与后端通信的所有 HTTP/WebSocket/gRPC 请求。

```
api/
├── clash.ts          # Clash REST/WS API 请求函数
├── geoip.ts          # GeoIP 数据库查询
├── http.ts           # HTTP 拦截器配置
├── index.ts          # API 层公共入口
├── latency.ts        # 延迟测试 (Cloudflare/YouTube/GitHub/Baidu)
└── singbox/          # sing-box gRPC API
    ├── client.ts     # gRPC 客户端
    ├── serverStream.ts
    ├── streams.ts
    ├── subscriptions.ts
    └── websocket.ts
```

### src/assembly/ - 数据组装层

负责数据组装、后端能力判断、状态聚合。**这是架构的核心层**。

```
assembly/
├── backend.ts        # 后端能力表 (can() 函数)
├── config/           # 配置组装
├── connections/      # 连接数据组装
├── logs/             # 日志数据组装
├── overview/         # 概览数据组装
├── proxies/          # 代理数据组装
├── rules/            # 规则数据组装
├── storage.ts        # 存储工具
├── tools.ts          # 工具函数
└── version.ts        # 版本探测
```

### src/components/ - Vue 组件

按功能模块组织的 Vue 3 组件。

```
components/
├── charts/           # 图表组件
├── common/           # 通用组件
├── connections/      # 连接管理组件
├── controls/         # 控制栏组件
├── logs/             # 日志组件
├── overview/         # 概览组件
├── proxies/          # 代理组件
├── rules/            # 规则组件
├── settings/         # 设置组件
├── sidebar/          # 侧边栏组件
└── tools/            # 工具组件
```

### src/composables/ - 组合式函数

可复用的 Vue 3 组合式 API 逻辑。

```
composables/
├── bouncein.ts       # 弹入动画
├── connections.ts    # 连接管理逻辑
├── dialog.ts         # 对话框管理
├── keyboard.ts       # 键盘快捷键
├── overview.ts       # 概览页面逻辑
├── paddingViews.ts   # 页面内边距
├── proxies.ts        # 代理页面逻辑
├── proxiesScroll.ts  # 代理页面滚动
├── proxyGroupChain.ts # 代理组链
├── proxySearch.ts    # 代理搜索
├── renderProxies.ts  # 代理渲染
├── rules.ts          # 规则逻辑
├── settings.ts       # 设置逻辑
├── swipe.ts          # 滑动手势
├── tailscaleSSH.ts   # Tailscale SSH
├── terminalConfig.ts # 终端配置
├── terminalKeys.ts   # 终端按键
├── terminalThemes.ts # 终端主题
├── usbipProvider.ts  # USB/IP
├── useCtrlsBar.ts    # 控制栏
├── useEChart.ts      # ECharts 封装
├── useIOSGestures.ts # iOS 手势
├── useKeyboardInset.ts # 键盘弹出
└── useViewportHeight.ts # 视口高度
```

### src/store/ - 状态管理

使用 Vue 3 响应式系统和 `@vueuse/core` 的持久化存储。

```
store/
├── connections.ts    # 连接状态
├── connHistory.ts    # 连接历史
├── logs.ts           # 日志状态
├── overview.ts       # 概览状态
├── proxyFolders.ts   # 代理文件夹
├── settings.ts       # 用户设置
├── setup.ts          # 后端配置
└── smart.ts          # 智能模式
```

### src/views/ - 页面组件

路由级别的页面组件。

```
views/
├── ConnectionsPage.vue   # 连接管理页
├── HomePage.vue          # 首页 (布局容器)
├── LogsPage.vue          # 日志页
├── OverviewPage.vue      # 概览页
├── ProxiesPage.vue       # 代理页
├── RulesPage.vue         # 规则页
├── SettingsPage.vue      # 设置页
├── SetupPage.vue         # 初始化配置页
└── ToolsPage.vue         # 工具页
```

### src/types/ - TypeScript 类型

全局类型定义。

```
types/
├── global.d.ts       # 全局类型声明
├── index.d.ts        # 主要类型定义
└── tanstack-table.d.ts # TanStack Table 类型扩展
```

### src/i18n/ - 国际化

多语言支持 (中文、英文、俄文、繁体中文)。

```
i18n/
├── index.ts          # i18n 配置
├── en.ts             # 英文
├── ru.ts             # 俄文
├── zh.ts             # 中文简体
└── zh-tw.ts          # 中文繁体
```

## 文件命名约定

### Vue 组件
- **PascalCase**: `ProxyGroup.vue`, `ConnectionCard.tsx`
- **组合组件**: `ProxyGroupHeader.vue`, `ProxyGroupPanel.vue`

### TypeScript 文件
- **camelCase**: `useEChart.ts`, `proxySearch.ts`
- **类型文件**: `index.d.ts`

### 常量文件
- **UPPER_SNAKE_CASE**: `PROXY_TAB_TYPE`, `CONNECTION_DISPLAY_STYLE`

## 配置文件说明

| 文件 | 用途 |
|------|------|
| `vite.config.ts` | Vite 构建配置 |
| `tsconfig.json` | TypeScript 配置 |
| `tailwind.config.ts` | Tailwind CSS 配置 |
| `eslint.config.js` | ESLint 配置 |
| `.prettierrc.json` | Prettier 配置 |
| `.editorconfig` | 编辑器配置 |
| `buf.gen.yaml` | Protobuf 代码生成配置 |
