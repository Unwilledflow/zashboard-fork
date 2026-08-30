# 安装与运行

## 环境要求

- **Node.js**: >= 18.0.0
- **pnpm**: >= 8.0.0 (推荐使用项目指定版本)
- **操作系统**: Windows/macOS/Linux

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/Zephyruso/zashboard.git
cd zashboard
```

### 2. 安装依赖

```bash
# 使用 pnpm (推荐)
pnpm install

# 或使用 npm
npm install
```

### 3. 启动开发服务器

```bash
pnpm dev
```

开发服务器默认运行在 `http://localhost:5173/`

### 4. 配置后端连接

首次访问时，需要配置代理后端连接：

1. 在 Setup 页面输入后端信息
2. 支持 Clash API 和 sing-box API 两种类型
3. 填写主机、端口、密码等信息
4. 点击测试连接验证配置

## 构建生产版本

### 标准构建

```bash
pnpm build
```

构建产物输出到 `dist/` 目录。

### 字体变体构建

zashboard 支持多种字体配置，以减小打包体积：

```bash
# 无字体版本 (约 1.44 MB)
pnpm build:no-fonts

# CDN 字体版本 (约 1.44 MB)
pnpm build:cdn-fonts

# 仅 FiraSans 字体 (约 1.67 MB)
pnpm build:firasans-only

# 仅 MiSans 字体 (约 3.54 MB)
pnpm build:misans-only

# 仅 PingFang 字体 (约 3.25 MB)
pnpm build:pingfang-only

# 仅 Sarasa 字体 (约 3.67 MB)
pnpm build:sarasa-only
```

### 预览构建产物

```bash
pnpm preview
```

## Docker 部署

### 使用预构建镜像

```bash
docker run -d -p 80:80 ghcr.io/zephyruso/zashboard:latest
```

### 从源码构建

```bash
docker build -t zashboard .
docker run -d -p 80:80 zashboard
```

## 环境变量

开发模式下可通过 `.env` 文件配置环境变量：

```bash
# 开发服务器端口
VITE_PORT=5173

# API 代理配置
VITE_API_PROXY=http://localhost:9090
```

## IDE 配置

### VS Code

推荐安装以下扩展：

- [Vue - Official](https://marketplace.visualstudio.com/items?itemName=Vue.volar)
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

项目已配置 `.vscode/settings.json`，自动启用格式化和 lint。

### WebStorm

WebStorm 内置 Vue 和 TypeScript 支持，无需额外配置。

## 常见问题

### 依赖安装失败

```bash
# 清除缓存
rm -rf node_modules
rm pnpm-lock.yaml
pnpm install
```

### 开发服务器启动失败

检查端口是否被占用：

```bash
# Windows
netstat -ano | findstr :5173

# macOS/Linux
lsof -i :5173
```

### TypeScript 类型错误

```bash
pnpm type-check
```

如果类型错误来自依赖包，尝试：

```bash
rm -rf node_modules/.cache
pnpm install
```
