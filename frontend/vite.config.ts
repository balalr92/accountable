import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? '5173')

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: webPort,
    strictPort: true,
    open: !process.env.ACCOUNTABLE_NO_OPEN,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
