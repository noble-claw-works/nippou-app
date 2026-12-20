import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  preview: {
    host: true,
    allowedHosts: ['.loca.lt'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/__tests__/setup.ts',
    // 日付計算のテストは日本時間を前提にする（CI が UTC でも結果を揃える）
    env: { TZ: 'Asia/Tokyo' },
    include: [
      'src/__tests__/**/*.test.ts',
      'src/__tests__/**/*.test.tsx',
      'src/features/**/__tests__/**/*.test.ts',
      'src/features/**/__tests__/**/*.test.tsx',
    ],
    exclude: ['e2e/**', 'node_modules/**'],
  },
})
