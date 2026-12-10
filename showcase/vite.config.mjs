// The toolkit's showcase: a page that renders most exported components in their variants, sizes and states, in light
// and dark and in several palettes (some are shown nowhere yet: KeyHints, CommandsProvider, FileDrop and the
// look-settings controls DensityChoice, BaseColorChoice, PaletteComboChoice, ThemeCatalogChoice, ChoiceCards and
// ChoiceGroup). Development only: `npm run showcase` serves it, `npm run showcase:build` writes `showcase/dist/`. It
// is not part of the package (`files` in package.json publishes dist, src, tauri, bin, agents, docs,
// tools/zero-slop-design and the files at the root, never showcase/) and it is not read by the package's own Tailwind
// build (`src/styles/entry.css` excludes this folder).
import { existsSync, readFile } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function serveLocalSoundSamples(server) {
  const prefix = '/__sigrid/sounds'
  const cues = ['commit', 'toggle', 'delete', 'reject', 'undo', 'detent', 'cue']
  const ambients = ['neotokyo', 'desk', 'corporate', 'warm', 'focus', 'editorial', 'kinetic']
  const sets = new Map([
    ['', {
      files: new Map(cues.map((cue) => [`/${cue}.wav`, fileURLToPath(new URL(`../sounds/starter/${cue}.wav`, import.meta.url))])),
      urls: Object.fromEntries(cues.map((cue) => [cue, `${prefix}/${cue}.wav`])),
    }],
    ...ambients.map((ambient) => [`/ambients/${ambient}`, {
      files: new Map(cues.map((cue) => [`/ambients/${ambient}/${cue}.wav`, fileURLToPath(new URL(`../sounds/ambients/${ambient}/${cue}.wav`, import.meta.url))])),
      urls: Object.fromEntries(cues.map((cue) => [cue, `${prefix}/ambients/${ambient}/${cue}.wav`])),
    }]),
  ])
  const allWavFiles = new Map([...sets.values()].flatMap((set) => [...set.files.entries()]))
  const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
  server.middlewares.use(prefix, (request, response, next) => {
    if (request.method !== 'GET' || !loopback.has(request.socket.remoteAddress)) return next()
    const route = request.url?.split('?')[0] ?? ''
    if (route.endsWith('/manifest.json')) {
      const base = route.slice(0, -'/manifest.json'.length)
      const set = sets.get(base)
      if (!set || ![...set.files.values()].every(existsSync)) {
        response.statusCode = 404
        response.end()
        return
      }
      response.setHeader('Content-Type', 'application/json')
      response.setHeader('Cache-Control', 'no-store')
      response.end(JSON.stringify(set.urls))
      return
    }
    const file = allWavFiles.get(route)
    if (!file) return next()
    readFile(file, (error, bytes) => {
      if (error) {
        response.statusCode = 404
        response.end()
        return
      }
      response.setHeader('Content-Type', 'audio/wav')
      response.setHeader('Cache-Control', 'no-store')
      response.end(bytes)
    })
  })
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [
    react(),
    tailwind(),
    { name: 'sigrid-local-sound-samples', configureServer: serveLocalSoundSamples, configurePreviewServer: serveLocalSoundSamples },
  ],
  // The example apps written by hand (showcase/written) import the package as an app does: here its entries are the source.
  resolve: {
    alias: [
      ...['primitives', 'components', 'layout', 'assemblies', 'reorder', 'widget-grid', 'sounds', 'sounds-neotokyo', 'sounds-desk', 'sounds-corporate', 'sounds-warm', 'sounds-focus', 'sounds-editorial', 'sounds-kinetic', 'sounds-starter'].map((entry) => ({ find: `@acaprino/sigrid/${entry}`, replacement: fileURLToPath(new URL(`../src/${entry}.ts`, import.meta.url)) })),
      { find: '@acaprino/sigrid/tauri', replacement: fileURLToPath(new URL('../tauri/index.ts', import.meta.url)) },
      { find: /^@acaprino\/sigrid$/, replacement: fileURLToPath(new URL('../src/index.ts', import.meta.url)) },
    ],
  },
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
        builder: fileURLToPath(new URL('./builder.html', import.meta.url)),
        run: fileURLToPath(new URL('./run.html', import.meta.url)),
        settings: fileURLToPath(new URL('./settings.html', import.meta.url)),
        chromeLab: fileURLToPath(new URL('./chrome-lab.html', import.meta.url)),
        directionLab: fileURLToPath(new URL('./direction-lab.html', import.meta.url)),
        progressStudy: fileURLToPath(new URL('./progress-study.html', import.meta.url)),
      },
    },
  },
})
