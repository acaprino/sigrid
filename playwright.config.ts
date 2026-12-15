// Browser scenarios against the production build of Sigrid's showcase.
import { defineConfig } from 'playwright/test'

const port = Number(process.env['SIGRID_TEST_PORT'] ?? 5182)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './test/browser',
  forbidOnly: true,
  workers: 2,
  use: {
    baseURL,
    channel: process.env['SIGRID_TEST_BROWSER'],
    viewport: { width: 1440, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run showcase:build && npm exec --no -- vite preview --config showcase/vite.config.mjs --port ${port} --strictPort`,
    url: baseURL,
    timeout: 120_000,
  },
})
