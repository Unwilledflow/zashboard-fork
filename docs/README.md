# zashboard 开发者文档

zashboard 是一个基于 Vue 3 + TypeScript + Vite 的现代代理面板，支持 Clash API (mihomo/sing-box/honk) 和 sing-box 原生 API (gRPC)。

## 文档导航

### 快速开始
- [安装与运行](./getting-started.md) - 环境配置、依赖安装、开发服务器启动
- [项目结构](./project-structure.md) - 目录结构、文件组织、命名约定

### 架构指南
- [架构概览](./architecture.md) - 整体架构设计、数据流、模块职责
- [API 层文档](./api-layer.md) - Clash API 和 sing-box API 的封装与抽象
- [Assembly 层文档](./assembly-layer.md) - 数据组装、后端能力表、状态管理
- [Store 层文档](./store-layer.md) - 响应式状态管理、持久化配置

### 组件开发
- [组件文档](./components.md) - 核心组件、组件通信、组件设计模式
- [Composables 文档](./composables.md) - 可复用逻辑、组合式 API 最佳实践

### 功能模块
- [代理页面](./proxies.md) - 代理组、代理节点、延迟测试、文件夹管理
- [连接管理](./connections.md) - 连接列表、详情、表格与卡片视图
- [设置系统](./settings.md) - 配置项、主题、国际化、存储管理
- [工具页面](./tools.md) - Tailscale SSH、USB/IP、OpenVPN、终端模拟器

### 技术栈
- [技术栈说明](./tech-stack.md) - 核心依赖、构建工具、开发工具

### 开发规范
- [贡献指南](./CONTRIBUTING.md) - 开发流程、代码规范、PR 规范
- [代码注释规范](./code-comments.md) - 注释风格、JSDoc、类型注释
- [测试指南](./testing.md) - 测试策略、验证脚本、CI/CD

## 核心特性

### 多后端支持
- **Clash API**: 支持 mihomo、sing-box (Clash 兼容模式)、honk
- **sing-box API**: 原生 gRPC 协议，支持 USB/IP、OpenVPN、goroutine 监控

### 响应式设计
- 桌面端双栏/单栏布局
- 移动端浮动胶囊导航栏
- PWA 支持，可添加到主屏幕

### 高级功能
- 实时流量图表 (ECharts)
- 全球网络路由可视化 (Three.js 地球)
- 连接拓扑图
- GeoIP 数据库解析
- 智能分组排序
- 键盘快捷键

## 开发环境要求

- Node.js >= 18
- pnpm >= 8
- TypeScript >= 5.0

## 常用命令

```bash
# 开发
pnpm dev              # 启动开发服务器
pnpm build            # 构建生产版本
pnpm lint             # ESLint 检查
pnpm type-check       # TypeScript 类型检查
pnpm format           # Prettier 格式化

# 构建变体
pnpm build:no-fonts           # 无字体版本
pnpm build:cdn-fonts          # CDN 字体版本
pnpm build:firasans-only      # 仅 FiraSans 字体
pnpm build:misans-only        # 仅 MiSans 字体
pnpm build:pingfang-only      # 仅 PingFang 字体
pnpm build:sarasa-only        # 仅 Sarasa 字体

# 验证
pnpm verify:dist-package      # 验证构建产物
pnpm verify:mobile-dock       # 验证移动端导航栏
pnpm verify:scroll-smoothness # 验证滚动平滑性
```

## 快速链接

- [GitHub 仓库](https://github.com/Zephyruso/zashboard)
- [在线演示](http://board.zash.run.place)
- [问题反馈](https://github.com/Zephyruso/zashboard/issues)
