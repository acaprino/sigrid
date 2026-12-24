import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: [
      // The code copied from Antidraw keeps its own import paths.
      { find: /^@\//, replacement: fileURLToPath(new URL('./showcase/canvas/antidraw/', import.meta.url)) },
      ...['primitives', 'components', 'layout', 'assemblies', 'reorder', 'widget-grid', 'shaders', 'chart', 'motion', 'generative/core', 'generative'].map((entry) => ({
        find: `@acaprino/sigrid/${entry}`,
        replacement: fileURLToPath(new URL(`./src/${entry}.ts`, import.meta.url)),
      })),
      { find: /^@acaprino\/sigrid\/(icons-[\w-]+)$/, replacement: fileURLToPath(new URL('./src/$1.ts', import.meta.url)) },
      { find: '@acaprino/sigrid/tauri', replacement: fileURLToPath(new URL('./tauri/index.ts', import.meta.url)) },
      { find: '@acaprino/sigrid/shell', replacement: fileURLToPath(new URL('./shell/index.ts', import.meta.url)) },
      { find: /^@acaprino\/sigrid$/, replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
    ],
  },
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx', 'showcase/canvas/antidraw/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
    // Material Color Utilities imports its own files without the `.js` extension: Node's ESM loader refuses them, so
    // the tests let Vite transform it (the build bundles it with esbuild, which resolves them).
    server: { deps: { inline: ['@material/material-color-utilities'] } },
  },
})
