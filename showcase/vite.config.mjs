// The toolkit's showcase: a page that renders most exported components in their variants, sizes and states, in light
// and dark and in several palettes (some are shown nowhere yet: KeyHints, CommandsProvider, FileDrop and the
// look-settings controls DensityChoice, BaseColorChoice, PaletteComboChoice, ThemeCatalogChoice, ChoiceCards and
// ChoiceGroup). Development only: `npm run showcase` serves it, `npm run showcase:build` writes `showcase/dist/`. It
// is not part of the package (`files` in package.json publishes dist, src, tauri, bin, agents, docs,
// tools/zero-slop-design and the files at the root, never showcase/) and it is not read by the package's own Tailwind
// build (`src/styles/entry.css` excludes this folder).
import { fileURLToPath } from 'node:url'
import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sigrid } from '../bin/css-optimize.mjs'
import { tagSource } from './canvas/antidraw/plugin-runtime/tag-source.mjs'

export default defineConfig({
  // Each HTML entry is a separate page. Unknown routes must not serve the showcase shell.
  appType: 'mpa',
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [
    // Dev server only: Sigrid Canvas tells an agent the file and line of the element a comment is on.
    tagSource({ root: fileURLToPath(new URL('..', import.meta.url)) }),
    react(),
    tailwind(),
    // The showcase is built as an app is: its browser tests then run on the stylesheet the plugin leaves. It shows
    // every icon pack, Dreamdiver among them where no provider is mounted.
    sigrid({ defaultIcons: true }),
  ],
  // The example apps written by hand (showcase/written) import the package as an app does: here its entries are the source.
  resolve: {
    alias: [
      // The code copied from Antidraw (showcase/canvas/antidraw) keeps its own import paths.
      { find: /^@\//, replacement: fileURLToPath(new URL('./canvas/antidraw/', import.meta.url)) },
      ...['primitives', 'components', 'layout', 'assemblies', 'reorder', 'widget-grid', 'shaders', 'chart', 'motion', 'generative/core', 'generative'].map((entry) => ({ find: `@acaprino/sigrid/${entry}`, replacement: fileURLToPath(new URL(`../src/${entry}.ts`, import.meta.url)) })),
      { find: /^@acaprino\/sigrid\/(icons-[\w-]+)$/, replacement: fileURLToPath(new URL('../src/$1.ts', import.meta.url)) },
      { find: '@acaprino/sigrid/tauri', replacement: fileURLToPath(new URL('../tauri/index.ts', import.meta.url)) },
      { find: '@acaprino/sigrid/shell', replacement: fileURLToPath(new URL('../shell/index.ts', import.meta.url)) },
      { find: /^@acaprino\/sigrid$/, replacement: fileURLToPath(new URL('../src/index.ts', import.meta.url)) },
    ],
  },
  // Found late, it would make the dev server bundle React a second time.
  optimizeDeps: { include: ['zustand'] },
  server: {
    port: 5180,
    host: '127.0.0.1',
    // Hot-reloaded source should never depend on the browser retaining an older response body.
    headers: { 'Cache-Control': 'no-store' },
  },
  preview: { port: 5181, host: '127.0.0.1' },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        desktop: fileURLToPath(new URL('./desktop.html', import.meta.url)),
        canvas: fileURLToPath(new URL('./canvas.html', import.meta.url)),
        settings: fileURLToPath(new URL('./settings.html', import.meta.url)),
        chromeLab: fileURLToPath(new URL('./chrome-lab.html', import.meta.url)),
        themeLab: fileURLToPath(new URL('./theme-lab.html', import.meta.url)),
        themeBench: fileURLToPath(new URL('./theme-bench.html', import.meta.url)),
        testBench: fileURLToPath(new URL('./test-bench.html', import.meta.url)),
        atlante: fileURLToPath(new URL('./atlante.html', import.meta.url)),
        progressStudy: fileURLToPath(new URL('./progress-study.html', import.meta.url)),
      },
    },
  },
})
