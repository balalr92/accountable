import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TEST_DAY } from './testDay'

const root = join(__dirname, '..')
const API_PORT = 8010
const WEB_PORT = 5180
// The test database lives outside the repo, so OneDrive never touches it (K5).
const database = join(tmpdir(), 'accountable-e2e', 'e2e.db')

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  snapshotPathTemplate: '{testDir}/{testFileName}-snapshots/{arg}{ext}',
  // The light-mode baseline reads the fresh seed, so it runs first in its own project, before any test edits data.
  projects: [
    { name: 'light-baseline', testMatch: 'light-unchanged.spec.ts' },
    {
      name: 'app',
      testIgnore: 'light-unchanged.spec.ts',
      dependencies: ['light-baseline'],
    },
  ],
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: join(root, 'playwright-report') }]] : [['list']],
  outputDir: join(root, 'test-results'),
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    actionTimeout: 10_000,
  },
  webServer: [
    {
      // Resets the test database to the sample data, then starts the API on it, so each run starts fresh.
      command: `uv run python -m accountable.seed --today ${TEST_DAY} && uv run uvicorn accountable.main:app --host 127.0.0.1 --port ${API_PORT}`,
      cwd: root,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: database },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run dev --workspace frontend',
      cwd: root,
      url: `http://localhost:${WEB_PORT}`,
      env: {
        ACCOUNTABLE_API_PORT: String(API_PORT),
        ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
        ACCOUNTABLE_NO_OPEN: '1',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
