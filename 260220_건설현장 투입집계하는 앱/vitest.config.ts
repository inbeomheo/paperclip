import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./lib/test-setup.ts'],
    globals: true,
    // worktree 경로(다른 프로젝트 파일 포함)는 제외
    include: ['./__tests__/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'worktree'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
