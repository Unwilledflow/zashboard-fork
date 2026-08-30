import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      net: fileURLToPath(new URL('./src/helper/netShim.ts', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: [
        'src/helper/**/*.ts',
        'src/store/**/*.ts',
        'src/composables/**/*.ts',
        'src/api/**/*.ts',
      ],
      exclude: ['src/helper/netShim.ts', 'src/api/http.ts', '**/*.d.ts', '**/*.vue'],
      thresholds: {
        statements: 30,
        branches: 30,
        functions: 30,
        lines: 30,
      },
    },
    setupFiles: ['./src/__tests__/setup.ts'],
  },
})
