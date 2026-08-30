# zashboard 全面优化报告

> 日期: 2026-08-15
> 范围: 20 个子代理并行审查 + 高优先级落地修复

## 一、已落地修改

### 安全
| 文件 | 改动 |
|------|------|
| `src/helper/notification.ts` | 通知内容改用 `textContent`，修复 XSS |
| `src/helper/autoImportSettings.ts` | URL 协议白名单 + storage key 白名单 + 值序列化净化 |

### 状态管理 / 性能
| 文件 | 改动 |
|------|------|
| `src/store/overview.ts` | 历史序列改 `shallowRef` + 整体替换，降低每秒深层 Proxy 开销 |
| `src/store/smart.ts` | 嵌套 ref 改为整体替换，修复响应性失效 |

### 实时连接
| 文件 | 改动 |
|------|------|
| `src/api/clash.ts` | WebSocket 心跳、connected 状态、JSON.parse 容错 |
| `src/api/singbox/streams.ts` | 重连退避增加 jitter，避免惊群 |

### 构建 / 依赖
| 文件 | 改动 |
|------|------|
| `vite.config.ts` | manualChunks 细化、压缩、PWA runtimeCaching、analyze 模式（代理已改） |
| `package.json` | 移除冗余 `@eslint/plugin-kit`、`misans`；`lodash`→`lodash-es`；新增 test 脚本 |

### 国际化
| 文件 | 改动 |
|------|------|
| `zh.ts` / `zh-tw.ts` / `ru.ts` | 补全 folder_* 翻译并修正俄语质量问题 |

### 图表
| 文件 | 改动 |
|------|------|
| `src/composables/useEChart.ts` 等 | dirtyRect / sampling / lazyUpdate 等性能优化 |

### 文档
新增 `docs/`：architecture、api-layer、assembly-layer、getting-started、project-structure 等。

---

## 二、审查结论摘要（20 维度）

| # | 维度 | 评级 | 要点 |
|---|------|------|------|
| 1 | ESLint/Prettier | 良好 | 配置齐全，可继续收紧 no-explicit-any |
| 2 | TypeScript | 良好 | 类型基础扎实，可继续减少断言 |
| 3 | 性能/代码分割 | 已加强 | Vite chunks + 懒加载路由部分完成 |
| 4 | 测试 | 基建中 | 已引入 vitest，需补核心单测 |
| 5 | a11y | 良好 | 已有 SkipLink/focusTrap/ariaLive |
| 6 | i18n | 已修复 | folder_* 与俄语质量已补 |
| 7 | 样式 | 优秀 | 三层 token；可合并深色主题选择器 |
| 8 | 安全 | 已加固 | XSS + 远程设置导入 |
| 9 | 依赖 | 已清理 | 冗余包移除、lodash-es |
| 10 | Vite | 已优化 | gzip/brotli、analyze、warmup |
| 11 | Store | 已修 P0 | overview/smart |
| 12 | 路由 | 可改进 | 建议 scrollBehavior、404 页 |
| 13 | API 层 | 架构清晰 | 建议统一 client/重试/取消 |
| 14 | 组件复用 | 中等 | 提取 clipboard、合并表格逻辑 |
| 15 | 移动端 | 优秀 9/10 | Dock/手势/视口已成熟 |
| 16 | PWA | 已加强 | runtimeCaching + skipWaiting |
| 17 | ECharts | 已优化 | sampling/dirtyRect |
| 18 | WebSocket | 已加强 | 心跳 + 容错 + jitter |
| 19 | 架构 | 优秀 | api → assembly → store 分层清晰 |
| 20 | 文档 | 已补充 | docs/ 开发者文档 |

---

## 三、后续建议（未改代码）

### P1
1. `settings.ts` 合并 useStorage（需 localStorage 迁移）
2. 统一 API client（重试 / AbortController / 缓存）
3. 提取 `copyToClipboard` composable，合并表格重复逻辑
4. 路由：`scrollBehavior` + 专用 404 页
5. 为核心 helper/store 补 vitest 单测

### P2
1. 页面 `visibilitychange` 时暂停 WS 消费
2. 全局 `backendHealth` 连接指示
3. 样式：统一深色主题选择器 / 删除重复 ios 变量
4. 评估 axios → fetch（体积）

### 注意
- Clash WS 发送 `ping` 取决于后端是否识别；若后端无 pong 协议，心跳仅作连接保活探测，不影响业务消息解析（已忽略 `ping`/`pong` 文本）。
- 移除 `misans` 不影响 `FONT=misans` 构建（实际用 `subsetted-fonts`）。

---

## 四、验证命令

```bash
pnpm type-check
pnpm lint
pnpm test
pnpm build
pnpm build:analyze
```
