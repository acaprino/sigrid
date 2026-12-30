// Browser scenarios against the production build of Sigrid's showcase, in the two engines of Tauri's web views:
// Chromium (WebView2 on Windows, Android's WebView) and WebKit (macOS, iOS and Linux).
import { defineConfig } from 'playwright/test'

const port = Number(process.env['SIGRID_TEST_PORT'] ?? 5182)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './test/browser',
  forbidOnly: true,
  workers: 2,
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  // `--project=chromium` or `--project=webkit` runs one engine; without it every scenario runs in both.
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', channel: process.env['SIGRID_TEST_BROWSER'] } },
    // WebKit runs the same scenarios about a third slower: the long ones need more than the default 30 s.
    { name: 'webkit', use: { browserName: 'webkit' }, timeout: 60_000 },
  ],
  webServer: {
    // The isolated bench supplies its own ArtCraft transport. Only the live suite needs the external editor archives.
    command: `${process.env.SIGRID_ARTCRAFT_LIVE ? 'npm run showcase:build' : 'npm exec --no -- vite build --config showcase/vite.config.mjs'} && npm exec --no -- vite preview --config showcase/vite.config.mjs --port ${port} --strictPort`,
    url: baseURL,
    timeout: 120_000,
  },
})
