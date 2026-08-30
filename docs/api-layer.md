# API 层文档

## 概述

API 层封装了所有与后端代理服务的通信，支持两种主要协议：

1. **Clash REST/WS API**: 用于 mihomo、sing-box (Clash 兼容模式)、honk
2. **sing-box gRPC API**: sing-box 原生协议

## 目录结构

```
src/api/
├── clash.ts              # Clash REST/WS API 请求函数
├── geoip.ts              # GeoIP 数据库查询
├── http.ts               # HTTP 拦截器配置
├── index.ts              # 公共入口
├── latency.ts            # 延迟测试
└── singbox/              # sing-box gRPC API
    ├── client.ts         # gRPC 客户端
    ├── serverStream.ts   # 服务器流
    ├── streams.ts        # 流管理
    ├── subscriptions.ts  # 订阅管理
    └── websocket.ts      # WebSocket 连接
```

## Clash API (`clash.ts`)

### 通用端点

所有 Clash 兼容后端 (mihomo/sing-box/honk) 都支持的端点。

#### 代理相关

```typescript
// 获取所有代理
fetchProxiesAPI(): Promise<{ proxies: Record<string, Proxy> }>

// 选择代理节点
selectProxyAPI(proxyGroup: string, name: string): Promise<void>

// 删除固定代理
deleteFixedProxyAPI(proxyGroup: string): Promise<void>

// 获取代理延迟
fetchProxyLatencyAPI(
  proxyName: string,
  url: string,
  timeout: number
): Promise<{ delay: number }>

// 获取代理组延迟
fetchProxyGroupLatencyAPI(
  proxyName: string,
  url: string,
  timeout: number
): Promise<Record<string, number>>

// 获取代理提供者
fetchProxyProviderAPI(): Promise<{ providers: Record<string, ProxyProvider> }>

// 更新代理提供者
updateProxyProviderAPI(name: string): Promise<void>

// 代理提供者健康检查
proxyProviderHealthCheckAPI(name: string): Promise<Record<string, number>>

// 代理提供者节点延迟
fetchProxyProviderLatencyAPI(
  providerName: string,
  proxyName: string,
  url: string,
  timeout: number
): Promise<{ delay: number }>
```

#### 规则相关

```typescript
// 获取所有规则
fetchRulesAPI(): Promise<{ rules: Rule[] }>

// 获取规则提供者
fetchRuleProvidersAPI(): Promise<{ providers: Record<string, RuleProvider> }>

// 更新规则提供者
updateRuleProviderAPI(name: string): Promise<void>
```

#### 连接相关

```typescript
// 断开指定连接
disconnectClashByIdAPI(id: string): Promise<void>

// 断开所有连接
disconnectAllClashAPI(): Promise<void>
```

#### 配置相关

```typescript
// 获取配置
getConfigsAPI(): Promise<Config>

// 更新配置
patchConfigsAPI(configs: Record<string, any>): Promise<void>
```

#### 缓存相关

```typescript
// 刷新 FakeIP 缓存
flushFakeIPAPI(): Promise<void>

// 刷新 DNS 缓存
flushDNSCacheAPI(): Promise<void>

// DNS 查询
queryDNSAPI(params: { name: string; type: string }): Promise<DNSQuery>
```

#### 面板相关

```typescript
// 升级面板 UI
upgradeUIAPI(): Promise<void>
```

### WebSocket 连接

```typescript
// 创建 WebSocket 连接
createClashWebSocket<T>(
  url: string,
  searchParams?: Record<string, string>
): { data: Ref<T>, close: () => void }
```

**支持的 WebSocket 端点**:
- `connections`: 实时连接数据
- `logs`: 实时日志数据

### 内核版本探测

```typescript
// 探测 Clash 通道可用性
probeClashChannel(backend: Backend, timeout: number): Promise<boolean>
```

### mihomo 专属端点

仅 mihomo (含 smart 分支) 支持的扩展端点。

```typescript
// 内核升级
upgradeCoreAPI(): Promise<void>

// 重启内核
restartCoreAPI(): Promise<void>

// 重载配置
reloadConfigsAPI(): Promise<void>

// 更新配置
updateConfigsAPI(): Promise<void>

// 更新 Geo 数据库
updateGeoDatabaseAPI(type: string): Promise<void>

// 同步设置
syncSettingsAPI(settings: Record<string, any>): Promise<void>

// 获取节点排名 (smart)
fetchNodeRankAPI(): Promise<{ ranks: NodeRank[] }>
```

### sing-box Clash 兼容 API 专属端点

仅 sing-box Clash 兼容 API 支持的端点。

```typescript
// 获取 goroutines 信息
fetchGoroutinesAPI(): Promise<string>

// 获取启动时间
fetchStartedAtAPI(): Promise<{ started_at: string }>
```

## sing-box gRPC API (`singbox/`)

### 客户端 (`client.ts`)

```typescript
// 探测 sing-box 通道可用性
probeSingboxChannel(backend: Backend, timeout: number): Promise<boolean>
```

### 服务流 (`serverStream.ts`)

实时数据流订阅：
- 连接数据流
- 日志数据流
- 流量数据流

### 订阅管理 (`subscriptions.ts`)

管理 gRPC 流的订阅和取消订阅。

## 延迟测试 (`latency.ts`)

使用图片加载法测试网络延迟：

```typescript
// Cloudflare 延迟
getCloudflareLatencyAPI(signal?: AbortSignal): Promise<number>

// YouTube 延迟
getYouTubeLatencyAPI(signal?: AbortSignal): Promise<number>

// GitHub 延迟
getGithubLatencyAPI(signal?: AbortSignal): Promise<number>

// 百度延迟
getBaiduLatencyAPI(signal?: AbortSignal): Promise<number>
```

**原理**:
1. 创建隐藏的 `<img>` 元素
2. 设置图片 URL (带时间戳避免缓存)
3. 测量 `onload` 时间差
4. 清理 DOM 元素

## HTTP 拦截器 (`http.ts`)

### 请求拦截器

- 自动添加认证头
- 请求日志记录

### 响应拦截器

- 统一错误处理
- 401 自动跳转登录
- 网络错误提示

## GeoIP 查询 (`geoip.ts`)

支持本地 GeoIP 数据库查询：

```typescript
// 查询 IP 地理位置
lookupGeoIP(ip: string): Promise<GeoIPResult>

// 查询 ASN 信息
lookupASN(ip: string): Promise<ASNResult>
```

**支持的数据库格式**:
- MaxMind GeoIP2
- mmdb 格式

## 类型定义

### Backend

```typescript
type BackendType = 'clash' | 'singbox'

type Backend = {
  type: BackendType
  protocol: string
  host: string
  port: string
  secondaryPath: string  // 仅 clash
  password: string       // 通用: Clash secret / sing-box gRPC Bearer token
  uuid: string
  label?: string
  disableUpgradeCore?: boolean  // 仅 clash
  disableTunMode?: boolean      // 仅 clash
}
```

### Proxy

```typescript
type Proxy = {
  name: string
  type: string
  history: History
  extra: Record<string, { alive: boolean; history: History }>
  all?: string[]
  udp?: boolean
  xudp?: boolean
  now: string
  fixed?: string
  icon: string
  hidden?: boolean
  selectable?: boolean
  testUrl?: string
  'dialer-proxy'?: string
  'provider-name'?: string
}
```

### Connection

```typescript
type Connection = {
  id: string
  download: number
  upload: number
  chains: string[]
  rule: string
  rulePayload: string
  start: string | number
  metadata: {
    destinationIP: string
    destinationPort: string
    host: string
    network: string
    process: string
    // ... 更多元数据
  }
  downloadSpeed: number
  uploadSpeed: number
}
```

## 错误处理

### API 错误

```typescript
try {
  const response = await fetchProxiesAPI()
} catch (error) {
  if (axios.isAxiosError(error)) {
    // HTTP 错误
    console.error('API 错误:', error.response?.status)
  } else {
    // 网络错误
    console.error('网络错误:', error)
  }
}
```

### WebSocket 错误

使用 `reconnectingwebsocket` 自动重连：

```typescript
const ws = new ReconnectingWebSocket(url)
ws.onclose = () => {
  // 自动重连
}
ws.onerror = (error) => {
  console.error('WebSocket 错误:', error)
}
```

## 最佳实践

1. **错误处理**: 始终捕获 API 错误并提供用户反馈
2. **超时设置**: 为长时间操作设置合理的超时时间
3. **取消操作**: 使用 `AbortController` 支持请求取消
4. **防抖处理**: 高频请求使用防抖避免过度请求
5. **缓存策略**: 适当使用缓存减少不必要的请求
