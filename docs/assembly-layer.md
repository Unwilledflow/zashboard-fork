# Assembly 层文档

## 概述

Assembly 层是 zashboard 架构的核心，负责：

1. **后端能力判断**: 根据连接通道和内核类型判断功能支持
2. **数据组装**: 将 API 响应转换为组件可用的数据结构
3. **状态聚合**: 聚合多个数据源，提供统一的响应式状态

**重要**: 组件层和 Composables 层**禁止**直接导入 API 层，必须通过 Assembly 层访问。

## 目录结构

```
src/assembly/
├── backend.ts          # 后端能力表 (核心)
├── version.ts          # 内核版本探测
├── config/             # 配置组装
├── connections/        # 连接数据组装
├── logs/               # 日志数据组装
├── overview/           # 概览数据组装
├── proxies/            # 代理数据组装
├── rules/              # 规则数据组装
├── storage.ts          # 存储工具
├── tools.ts            # 工具函数
└── index.ts            # 公共入口
```

## 后端能力系统 (`backend.ts`)

### 核心概念

zashboard 支持多种后端组合，通过两个正交维度区分：

#### 1. Channel (连接通道)

用户配置的连接类型，决定使用哪种 API 协议：

```typescript
enum Channel {
  Clash = 'clash',      // Clash REST/WS API
  Singbox = 'singbox',  // sing-box gRPC API
}
```

#### 2. Core (内核品牌)

运行时探测的内核类型：

```typescript
enum Core {
  Mihomo = 'mihomo',
  Singbox = 'singbox',
  Honk = 'honk',
  Unknown = 'unknown',
}
```

### 四种 API 形态

两轴交叉出四种实际在用的 API 形态：

| Channel | Core | 说明 |
|---------|------|------|
| clash | mihomo | mihomo 的 Clash API |
| clash | singbox | sing-box 的 Clash 兼容 API |
| clash | honk | honk 的 Clash 兼容 API |
| singbox | singbox | sing-box 原生 gRPC API |

### 能力表

能力分为两类：

#### Hard Caps (硬能力)

由 Channel 类型决定，不可覆盖：

```typescript
const hard = computed(() => ({
  rules: clash,           // 规则管理
  dnsQuery: clash,        // DNS 查询
  dnsFlush: clash,        // DNS 缓存刷新
  fakeIPFlush: clash,     // FakeIP 缓存刷新
  coreActions: clash,     // 内核操作
  dashboardUpgrade: clash, // 面板升级

  tools: singbox,         // 工具页面
  goroutines: singbox,    // goroutine 监控
  startedAt: singbox,     // 启动时间
  usbip: singbox && apiVersion >= 2,  // USB/IP (需要 API v2)
  openvpn: singbox && apiVersion >= 3, // OpenVPN (需要 API v3)
}))
```

#### Soft Caps (软能力)

由 Core 类型决定，可通过 `displayAllFeatures` 设置覆盖：

```typescript
const soft = computed(() => ({
  // mihomo 专属
  coreUpgrade: mihomoOrForkCore,
  coreRestart: mihomoOrForkCore,
  reloadConfigs: mihomoOrForkCore,
  updateConfigs: mihomoOrForkCore,
  updateGeoDatabase: mihomoOrForkCore,
  syncSettings: mihomoOrForkCore,
  independentLatency: mihomoOrForkCore,
  coreUpdateCheck: mihomo,
  configPatch: mihomo,

  // sing-box 专属
  customGlobalNode: singbox,
  logTypeFilter: singbox,
  logConnectionDetail: singbox,
  disconnectOnModeChange: singbox,

  // 日志级别
  traceLogLevel: singbox || honk,
  extraLogLevels: singbox,
  silentLogLevel: mihomo || singbox,
}))
```

### 能力查询函数

```typescript
export const can = (cap: Cap): boolean => {
  if (!activeBackend.value) return false

  const hardCaps = hard.value
  if (cap in hardCaps) return hardCaps[cap as HardCap]

  return soft.value[cap as SoftCap]
}
```

**使用示例**:

```typescript
import { can } from '@/assembly/backend'

// 检查是否支持规则管理
if (can('rules')) {
  // 显示规则页面
}

// 检查是否支持内核升级
if (can('coreUpgrade')) {
  // 显示升级按钮
}
```

### displayAllFeatures 设置

当使用非 mihomo 内核 (sing-box/honk) 时，某些 mihomo 专属功能可能被 fork 版本支持。`displayAllFeatures` 设置允许强制显示这些功能：

```typescript
// 仅在非 mihomo Clash 核心时显示
export const showDisplayAllFeatures = computed(
  () => !!activeBackend.value && isNonMihomoClashCore.value
)
```

**注意**: sing-box gRPC 通道上此设置无效，因为那些端点使用不同的协议。

## 版本探测 (`version.ts`)

### 探测流程

1. 请求 `/version` 端点
2. 解析版本字符串
3. 识别内核类型
4. 设置 `core` 和 `apiVersion`

### 版本字符串格式

```
mihomo/v1.x.x
sing-box/v1.x.x
honk/v1.x.x
```

### 探测结果

```typescript
export const core = ref<Core>(Core.Unknown)
export const apiVersion = ref(0)
```

## 数据组装

### 代理数据 (`proxies/`)

**职责**: 组装代理组、代理节点、代理提供者数据

```typescript
// proxyMap: 代理名称到代理对象的映射
export const proxyMap = computed(() => {
  // 合并所有代理数据
})

// proxyGroupList: 代理组列表
export const proxyGroupList = computed(() => {
  // 过滤出代理组
})

// proxyProviderList: 代理提供者列表
export const proxyProviderList = computed(() => {
  // 提取提供者信息
})
```

### 连接数据 (`connections/`)

**职责**: 组装连接列表，计算连接速度

```typescript
// connections: 连接列表 (带速度计算)
export const connections = computed(() => {
  return rawConnections.value.map(conn => ({
    ...conn,
    downloadSpeed: calculateSpeed(conn.download),
    uploadSpeed: calculateSpeed(conn.upload),
  }))
})
```

### 日志数据 (`logs/`)

**职责**: 组装日志列表，支持类型过滤

```typescript
// logs: 日志列表
export const logs = computed(() => {
  return rawLogs.value.map(log => ({
    ...log,
    time: formatTime(log.time),
  }))
})
```

### 概览数据 (`overview/`)

**职责**: 组装概览页面的统计数据

```typescript
// trafficStats: 流量统计
export const trafficStats = computed(() => {
  // 聚合代理组流量
})

// connectionStats: 连接统计
export const connectionStats = computed(() => {
  // 聚合连接信息
})
```

### 规则数据 (`rules/`)

**职责**: 组装规则列表，支持禁用/启用

```typescript
// rules: 规则列表
export const rules = computed(() => {
  return rawRules.value.map(rule => ({
    ...rule,
    disabled: rule.disabled ?? false,
  }))
})
```

## 状态管理

### 响应式状态

使用 Vue 3 的 `ref` 和 `computed`：

```typescript
export const core = ref<Core>(Core.Unknown)
export const apiVersion = ref(0)

export const channel = computed<Channel>(() =>
  activeBackend.value?.type === 'singbox' ? Channel.Singbox : Channel.Clash
)
```

### 持久化状态

使用 `@vueuse/core` 的 `useStorage`：

```typescript
import { useStorage } from '@vueuse/core'

export const backendList = useStorage<Backend[]>('setup/api-list', [])
export const activeUuid = useStorage<string>('setup/active-uuid', '')
```

### 状态重置

后端切换时需要重置状态：

```typescript
export const resetCore = () => {
  core.value = Core.Unknown
  apiVersion.value = 0
}
```

## 数据流

```
API 层 (纯请求)
    ↓
Assembly 层 (数据组装)
    ↓
Composables 层 (逻辑处理)
    ↓
Components 层 (UI 渲染)
```

## 最佳实践

1. **不要直接导入 API 层**: 组件和 Composables 必须通过 Assembly 层访问数据
2. **能力查询使用 `can()`**: 不要硬编码功能判断
3. **状态重置**: 后端切换时重置相关状态
4. **数据转换**: 在 Assembly 层完成数据格式转换
5. **错误处理**: 在 Assembly 层统一处理错误
