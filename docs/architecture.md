# 架构概览

## 设计理念

zashboard 采用分层架构设计，遵循关注点分离原则，将代码划分为四个核心层次：

```
┌─────────────────────────────────────────────────────────┐
│                    Views / Components                    │
│                    (UI 展示层)                            │
├─────────────────────────────────────────────────────────┤
│                    Composables                           │
│                    (逻辑复用层)                           │
├─────────────────────────────────────────────────────────┤
│                    Assembly                              │
│                    (数据组装层)                           │
├─────────────────────────────────────────────────────────┤
│                    API / Store                           │
│                    (数据获取层)                           │
└─────────────────────────────────────────────────────────┘
```

## 核心架构原则

### 1. 单向数据流

```
API → Assembly → Composables → Components → User Action → Store → Assembly → ...
```

- **API 层**: 纯请求函数，不包含业务逻辑
- **Assembly 层**: 数据组装、转换、聚合，**是架构的核心**
- **Composables**: 封装可复用的业务逻辑
- **Components**: 仅负责 UI 渲染和用户交互

### 2. 后端抽象

zashboard 支持多种后端实现，通过抽象层屏蔽差异：

```
┌─────────────────────────────────────────────────────────┐
│                    Backend Types                         │
├──────────────┬──────────────┬──────────────┬────────────┤
│   mihomo     │  sing-box    │    honk      │  sing-box  │
│ (Clash API)  │ (Clash API)  │ (Clash API)  │ (gRPC API) │
└──────────────┴──────────────┴──────────────┴────────────┘
        │              │              │             │
        └──────────────┴──────────────┴─────────────┘
                           │
                    ┌──────┴──────┐
                    │   can()     │
                    │  能力查询    │
                    └─────────────┘
```

### 3. 能力系统

通过 `can()` 函数查询当前后端支持的功能：

```typescript
// assembly/backend.ts
export const can = (cap: Cap): boolean => {
  // hard caps: 由 channel 类型决定
  // soft caps: 由内核类型决定，可被 displayAllFeatures 覆盖
}
```

**能力分类**:
- **Hard Caps**: 由连接通道类型决定，不可覆盖
- **Soft Caps**: 由内核类型决定，可通过设置覆盖

## 模块职责

### API 层 (`src/api/`)

**职责**: 封装所有与后端的通信

**特点**:
- 纯函数，无状态
- 不包含业务逻辑
- 支持 Clash REST/WS 和 sing-box gRPC 两种协议

**关键文件**:
- `clash.ts`: Clash API 请求函数 (REST + WebSocket)
- `singbox/`: sing-box gRPC API 客户端
- `latency.ts`: 延迟测试 (图片加载法)
- `http.ts`: HTTP 拦截器 (错误处理、认证)

### Assembly 层 (`src/assembly/`)

**职责**: 数据组装、后端能力判断、状态聚合

**这是架构的核心层**，负责：
1. **后端能力判断** (`backend.ts`): 根据连接通道和内核类型判断功能支持
2. **数据组装** (`proxies/`, `connections/`, etc.): 将 API 响应转换为组件可用的数据结构
3. **状态管理**: 聚合多个数据源，提供统一的响应式状态

**关键文件**:
- `backend.ts`: 后端能力表和 `can()` 函数
- `version.ts`: 内核版本探测
- `proxies/`: 代理数据组装
- `connections/`: 连接数据组装

### Composables (`src/composables/`)

**职责**: 封装可复用的业务逻辑

**特点**:
- 使用 Vue 3 Composition API
- 可在多个组件间复用
- 处理副作用 (定时器、事件监听等)

**关键文件**:
- `useEChart.ts`: ECharts 封装，处理图表生命周期
- `proxySearch.ts`: 代理搜索逻辑
- `connections.ts`: 连接管理逻辑
- `keyboard.ts`: 键盘快捷键处理

### Store (`src/store/`)

**职责**: 全局状态管理和持久化

**特点**:
- 使用 `@vueuse/core` 的 `useStorage` 实现持久化
- 响应式状态，自动同步到 localStorage
- 支持旧数据迁移

**关键文件**:
- `settings.ts`: 用户设置 (主题、语言、显示选项等)
- `setup.ts`: 后端配置管理
- `connections.ts`: 连接状态

### Components (`src/components/`)

**职责**: UI 渲染和用户交互

**组织方式**: 按功能模块分组

**设计原则**:
- 单一职责
- 通过 props 和 events 通信
- 使用 composables 复用逻辑

## 数据流示例

### 代理页面数据流

```
1. API 请求
   fetchProxiesAPI() → HTTP GET /proxies

2. Assembly 组装
   assembly/proxies/index.ts
   ├── proxyMap: 代理名称到代理对象的映射
   ├── proxyGroupList: 代理组列表
   └── proxyProviderList: 代理提供者列表

3. Composable 处理
   composables/proxies.ts
   ├── renderProxyGroups: 过滤后的代理组列表
   ├── renderProxyProviders: 过滤后的提供者列表
   └── renderProxiesPageItems: 当前标签页的渲染项

4. Component 渲染
   views/ProxiesPage.vue
   └── components/proxies/ProxyGroup.vue
```

### 连接页面数据流

```
1. WebSocket 实时推送
   createClashWebSocket('connections') → WS /connections

2. Assembly 组装
   assembly/connections/index.ts
   ├── connections: 连接列表 (带速度计算)
   └── connectionFilter: 连接过滤逻辑

3. Composable 处理
   composables/connections.ts
   └── useConnections: 连接详情管理

4. Component 渲染
   views/ConnectionsPage.vue
   ├── ConnectionTable.vue (表格视图)
   └── ConnectionCardList.vue (卡片视图)
```

## 状态管理策略

### 持久化状态

使用 `@vueuse/core` 的 `useStorage` 自动持久化：

```typescript
// 自动同步到 localStorage
export const theme = useStorage('config/theme', 'light')
export const language = useStorage('config/language', 'en')
```

### 临时状态

使用 Vue 3 的 `ref` 和 `computed`：

```typescript
// 不持久化的临时状态
const isLoading = ref(false)
const filteredItems = computed(() => items.value.filter(...))
```

### 全局状态

跨组件共享的状态放在 `store/` 中：

```typescript
// store/setup.ts
export const activeBackend = computed(() =>
  backendList.value.find(b => b.uuid === activeUuid.value)
)
```

## 错误处理

### API 层错误

HTTP 拦截器统一处理：

```typescript
// api/http.ts
axios.interceptors.response.use(
  response => response,
  error => {
    // 统一错误处理
    showToast(error.message)
    return Promise.reject(error)
  }
)
```

### 组件错误

使用 Vue 的 `onErrorCaptured` 捕获子组件错误：

```typescript
onErrorCaptured((err) => {
  console.error('组件错误:', err)
  return false // 阻止错误向上传播
})
```

## 性能优化

### 代码分割

路由级别的懒加载：

```typescript
{
  path: 'connections',
  component: () => import('@/views/ConnectionsPage.vue')
}
```

### 虚拟滚动

使用 `@tanstack/vue-virtual` 实现大列表虚拟滚动：

```typescript
import { useVirtualizer } from '@tanstack/vue-virtual'
```

### 防抖处理

高频事件使用防抖：

```typescript
import { debounce } from 'lodash'

const handleScroll = debounce(() => {
  // 处理滚动
}, 100)
```

### 图表优化

ECharts 使用 Canvas 渲染器和增量更新：

```typescript
echarts.init(el, undefined, {
  renderer: 'canvas',
  useDirtyRect: true,
  useCoarsePointer: true,
})
```

## 扩展性设计

### 添加新的 API 端点

1. 在 `api/clash.ts` 或 `api/singbox/` 中添加请求函数
2. 在 `assembly/` 中添加数据组装逻辑
3. 在 `backend.ts` 中添加能力判断 (如果需要)

### 添加新的设置项

1. 在 `constant/` 中添加常量定义
2. 在 `store/settings.ts` 中添加持久化配置
3. 在 `components/settings/` 中添加设置 UI

### 添加新的页面

1. 在 `views/` 中创建页面组件
2. 在 `router/index.ts` 中添加路由配置
3. 在 `constant/` 中添加路由名称
4. 在 `helper/` 中添加渲染路由逻辑
