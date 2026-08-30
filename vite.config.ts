import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { execSync } from 'child_process'
import { fileURLToPath, URL } from 'node:url'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'
import { compression } from 'vite-plugin-compression2'
import { VitePWA } from 'vite-plugin-pwa'
import { version } from './package.json'

const getGitCommitId = (): string => {
  try {
    const commitMessage = execSync('git log -1 --pretty=%B', { encoding: 'utf8' }).trim()

    if (commitMessage.includes('chore(main): release')) {
      return ''
    }

    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
  } catch (error) {
    console.warn('无法获取git commit ID:', error)
    return ''
  }
}

// Selects which fonts get bundled. One of:
//   all (default) | cdn | firasans | misans | pingfang | sarasa | none
// See src/assets/load-fonts.ts for what each value loads.
const font = process.env.FONT || 'all'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isAnalyze = mode === 'analyze'
  const isProduction = mode === 'production'

  return {
    define: {
      __APP_VERSION__: JSON.stringify(version),
      __COMMIT_ID__: JSON.stringify(getGitCommitId()),
      __FONT__: JSON.stringify(font),
      __DEV__: JSON.stringify(mode === 'development'),
    },
    base: './',
    plugins: [
      vue(),
      vueJsx(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'favicon-dark.svg'],
        workbox: {
          // The globe is lazy-loaded, but its local textures and bundled attribution must
          // remain available after the first PWA install/update for offline cache reuse.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webp,jpg,md}'],
          // The bundle is above Workbox's 2 MiB default because sing-box native
          // API support and the Tools page are always bundled.
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          // 跳过等待，立即激活新版本
          skipWaiting: true,
          clientsClaim: true,
          // 运行时缓存策略: CDN 字体长期缓存
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/unpkg\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'cdn-font-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
              },
            },
          ],
          // 清理旧缓存
          cleanupOutdatedCaches: true,
        },
        manifest: {
          name: 'zashboard',
          short_name: 'zashboard',
          description: 'a dashboard using clash api',
          theme_color: '#000000',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
      // 生产环境: Gzip + Brotli 预压缩
      isProduction &&
        compression({
          algorithm: 'gzip',
          exclude: [/\.(br|gz)$/, /\.(map)$/, /\.(asset)$/],
        }),
      isProduction &&
        compression({
          algorithm: 'brotliCompress',
          exclude: [/\.(br|gz)$/, /\.(map)$/, /\.(asset)$/],
        }),
      // 构建分析 (mode=analyze)
      isAnalyze &&
        visualizer({
          open: true,
          filename: 'dist/stats.html',
          gzipSize: true,
          brotliSize: true,
        }),
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        // mmdb-lib imports Node's `net`; back it with a tiny browser shim.
        net: fileURLToPath(new URL('./src/helper/netShim.ts', import.meta.url)),
        // Redirect lodash CJS imports to lodash-es for tree-shaking.
        lodash: 'lodash-es',
      },
    },
    // CSS 配置
    css: {
      // 开发环境 sourcemap，生产环境不生成（减少体积）
      devSourcemap: mode === 'development',
      modules: {
        // CSS Modules 命名规范
        localsConvention: 'camelCaseOnly',
      },
    },
    // 开发服务器配置
    server: {
      // 开发环境监听文件变化
      watch: {
        ignored: ['**/node_modules/**', '**/dist/**', '**/.git/**'],
      },
      // HMR 优化
      hmr: {
        // 使用 WebSocket 而不是 SSE（更稳定）
        protocol: 'ws',
        // 限制 HMR 更新范围
        overlay: true,
      },
      // 预构建优化
      warmup: {
        clientFiles: ['./src/main.ts', './src/App.vue', './src/router/**', './src/store/**'],
      },
    },
    build: {
      // 压缩器配置 (Vite 8 使用 Rolldown 内置)
      // Rolldown 内置了 esbuild minify，无需额外配置
      // 如需更深度压缩可切换到 terser (较慢但更小)
      minify: 'esbuild',
      // CSS 压缩
      cssMinify: 'esbuild',
      // 启用 CSS 代码分割
      cssCodeSplit: true,
      // 生产环境不生成 sourcemap，减小发布包体积
      sourcemap: isProduction || isAnalyze ? false : true,
      // 代码分割策略
      rollupOptions: {
        output: {
          // 资源文件命名规则 (带内容哈希，利于缓存)
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
          // 手动 chunk 分割策略
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return

            // ---- 核心框架 ----
            if (id.includes('/vue/') || id.includes('/@vue/')) return 'vue-core'
            if (id.includes('/vue-router/')) return 'vue-router'
            if (id.includes('/vue-i18n/')) return 'vue-i18n'

            // ---- 图表 & 3D ----
            if (id.includes('/echarts/') || id.includes('/zrender/')) return 'echarts'
            if (id.includes('/three/') || id.includes('@types/three')) return 'three'

            // ---- 表格 & 虚拟滚动 ----
            if (id.includes('@tanstack/vue-table') || id.includes('@tanstack/vue-virtual'))
              return 'tanstack'

            // ---- 工具库 ----
            if (id.includes('/lodash/') || id.includes('lodash-es')) return 'lodash'
            if (id.includes('/dayjs/')) return 'dayjs'

            // ---- 终端 ----
            if (id.includes('/@xterm/') || id.includes('/xterm/')) return 'xterm'

            // ---- 网络 & 序列化 ----
            if (id.includes('/axios/')) return 'axios'
            if (id.includes('/@bufbuild/') || id.includes('/@connectrpc/')) return 'protobuf'

            // ---- UI 组件 ----
            if (id.includes('/vue-json-pretty/')) return 'vue-json-pretty'
            if (id.includes('/tippy.js/') || id.includes('/dompurify/')) return 'tooltip'
            if (id.includes('@heroicons/vue')) return 'heroicons'

            // ---- 重力球 (Three.js globe) ----
            if (id.includes('/countup.js/')) return 'countup'

            // ---- 拖拽 ----
            if (id.includes('/vuedraggable/') || id.includes('/sortablejs/')) return 'drag'
          },
        },
      },
      // 提升 chunk 警告阈值
      chunkSizeWarningLimit: 700,
      // 目标浏览器
      target: 'es2020',
      // 打包体积超过此值时报警告 (bytes)
      reportCompressedSize: true,
    },
    // 预览服务器配置 (vite preview)
    preview: {
      port: 4173,
      host: true,
    },
  }
})
