import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { optimizeCss } from '../bin/css-optimize.mjs'
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const run = (script, args) => execFileSync(process.execPath, [`${root}node_modules/${script}`, ...args], { cwd: root, stdio: 'inherit' })

rmSync(`${root}dist`, { recursive: true, force: true })
mkdirSync(`${root}dist/fonts`, { recursive: true })

// The packages the toolkit depends on (package.json `dependencies`) stay imports: the app's bundler resolves them once,
// shares them with the app, and keeps of each only what is used (their own `sideEffects` and one module per file), which
// a copy folded into Sigrid's shared chunks would not allow. xterm stays inside `./terminal`: its package is CommonJS for
// Node, where the entry is still loaded as it is (a server render, a test), and nothing else imports it.
const { dependencies } = JSON.parse(readFileSync(`${root}package.json`, 'utf8'))
const ownDependencies = Object.keys(dependencies).filter((name) => !name.startsWith('@xterm/')).flatMap((name) => [name, `${name}/*`])

// A library's own stylesheet that a part puts in the page by itself (xterm's): `import css from 'library/file.css?inline'`
// is the text of the file, as it is in Vite. The part brings it with its code, so the app imports no CSS for it.
const inlineCss = {
  name: 'inline-css',
  setup(b) {
    // Node's resolution, not esbuild's: the library itself is external, and its stylesheet is still read into the bundle.
    b.onResolve({ filter: /\.css\?inline$/ }, (args) => ({ path: createRequire(`${args.resolveDir}/`).resolve(args.path.replace(/\?inline$/, '')), namespace: 'css-text' }))
    b.onLoad({ filter: /.*/, namespace: 'css-text' }, (args) => ({ contents: readFileSync(args.path, 'utf8'), loader: 'text' }))
  },
}

// `shell/` sits outside `src/` and imports the toolkit through its public package specifiers so emitted `.d.ts` files
// carry `@acaprino/sigrid` imports; inside the build, resolve them directly to the source entries so chunks are shared.
const sigridSelf = {
  name: 'sigrid-self',
  setup(b) {
    b.onResolve({ filter: /^@acaprino\/sigrid(\/.*)?$/ }, (args) => {
      const sub = args.path.slice('@acaprino/sigrid'.length)
      if (!sub) return { path: `${root}src/index.ts` }
      if (sub === '/tauri') return { path: `${root}tauri/index.ts` }
      if (sub === '/shell') return { path: `${root}shell/index.ts` }
      return { path: `${root}src${sub}.ts` }
    })
  },
}

await build({
  plugins: [inlineCss, sigridSelf],
  // The main entry (the ground: themes, words, helpers), one for each level that draws (primitives, components, the
  // frame, assemblies), optional subpath entries (`table`, `virtual`, `reorder`, `widget-grid`, `avatar-picker`, `rich-text`,
  // `graph`, `terminal`, `dock`, `code`, `markdown`, `mermaid`, `geo-map`, `chart`), and the icon packs and their variants: what they share is in common chunks.
  // The Tauri entry's source is outside `src/` (the toolkit knows no shell): the entries are named, so each one is
  // `dist/<name>.js` wherever its source is.
  entryPoints: {
    ...Object.fromEntries(['index', 'primitives', 'components', 'layout', 'assemblies', 'table', 'virtual', 'reorder', 'widget-grid', 'avatar-picker', 'rich-text', 'graph', 'terminal', 'dock', 'code', 'markdown', 'mermaid', 'geo-map', 'shaders', 'chart', 'generative', 'generative/core', ...readdirSync(`${root}src`).filter(name => /^(?:icons|emojis)-.*\.ts$/.test(name)).map(name => name.slice(0, -3)), ...readdirSync(`${root}src/icon-variants`).filter(name => name.endsWith('.ts')).map(name => 'icon-variants/' + name.slice(0, -3))].map((entry) => [entry, `${root}src/${entry}.ts`])),
    // Let esbuild separate the canvas, the legend and their shared line styles.
    // Otherwise importing the legend retains dagre, which has no sideEffects declaration.
    'chunks/graph-canvas': `${root}src/assemblies/GraphCanvas.tsx`,
    // A JSON reader needs the notation without React Flow. The model alone needs neither layout engine.
    'chunks/diagram-markdown': `${root}src/assemblies/diagram-markdown.tsx`,
    'chunks/diagram-model': `${root}src/assemblies/diagram-model.ts`,
    'chunks/diagram': `${root}src/assemblies/Diagram.tsx`,
    'chunks/graph-legend': `${root}src/assemblies/GraphLegend.tsx`,
    'chunks/motion': `${root}src/motion.ts`,
    'chunks/dialog-parts': `${root}src/components/motion/dialog-parts.tsx`,
    tauri: `${root}tauri/index.ts`,
    shell: `${root}shell/index.ts`,
  },
  // `splitting`: Motion (src/internal/motion-impl.tsx) stays in a separate chunk, loaded only with animations on.
  outdir: `${root}dist`,
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  jsx: 'automatic',
  // esbuild writes "development" in place of `process.env.NODE_ENV` when it does not minify, and every app would then
  // run the checks made for the time an app is being written (one solid action, nested surfaces, the warnings). It
  // stays as it is written, so the app's bundler puts its own mode there.
  define: { 'process.env.NODE_ENV': 'process.env.NODE_ENV' },
  // `--maps`: sourcemaps beside the files, for `scripts/perf.mjs` to name the source of a byte. A release has none.
  sourcemap: process.argv.includes('--maps'),
  // Positions only: the text of the sources is in `src/`, which the package carries.
  sourcesContent: false,
  // Tauri's API is the app's (an optional peer): the Tauri entry imports it with `import()`, which stays as it is.
  // MapLibre is an optional peer like Mermaid: the map's entry imports it, and its worker with Vite's `?worker&url`, with
  // `import()`, and both stay for the app's bundler (its stylesheet, `?inline`, is read into the bundle by the plugin above).
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client', '@tauri-apps/api', '@tauri-apps/api/*', 'mermaid', 'maplibre-gl', 'maplibre-gl/*', 'shaders/*', ...ownDependencies],
  logLevel: 'warning',
})

// A direct re-export keeps the controls independent of the chunk shared by the
// lazy engine and the animated parts, including when a consumer uses esbuild.
writeFileSync(`${root}dist/motion.js`, `export * from './chunks/motion.js'
export { MotionDialogClose, MotionDialogDescription, MotionDialogHeader, MotionDialogTitle, MotionDialogTrigger } from './chunks/dialog-parts.js'
`)

// Check the compiled entries as a consumer would. Bundling from source alone can
// skip entire files and miss calls that survive flattening into the same module.
for (const [entry, name, engine] of [
  ['graph', 'DIAGRAM_TYPES', /@xyflow\/|@dagrejs\//],
  ['graph', 'validateDiagram', /@xyflow\/|@dagrejs\//],
  ['graph', 'diagramPlugin', /@xyflow\//],
  ['graph', 'GraphLegend', /@xyflow\/|@dagrejs\//],
  ['motion', 'MotionDialogClose', /(?:framer-motion|motion-dom)\//],
]) {
  const { metafile } = await build({
    stdin: { contents: `export { ${name} } from './dist/${entry}.js'`, resolveDir: root },
    external: ['react', 'react-dom'], format: 'esm', bundle: true, splitting: true,
    outdir: 'out', write: false, metafile: true, logOverride: { 'ignored-bare-import': 'silent' },
  })
  // Follow shared chunks as well. A lazy import can load its engine on demand.
  const initial = new Set([Object.values(metafile.outputs).find(file => file.entryPoint === '<stdin>')])
  for (const chunk of initial) {
    const retained = Object.keys(chunk.inputs).find(file => engine.test(file))
    if (retained) throw new Error(`Importing ${name} alone pulled in ${retained}`)
    for (const edge of chunk.imports) {
      if (!edge.external && edge.kind !== 'dynamic-import') initial.add(metafile.outputs[edge.path])
    }
  }
}

// What an app leaves out has to go with the import: a constant worked out at the top of a module, or only read there from
// a pack or a bank, would keep it whole. Each lives in a chunk shared with other code, so it is looked for by a text only
// it holds, first where it is used and then beside a part that has nothing to do with it.
for (const [what, text, entry, user, other] of [
  ['the Italian words', 'Suoni dell\'interfaccia', 'assemblies', 'ITALIAN_SOUND_SETTINGS_TEXT', 'useCommand'],
  ['the Italian words', 'Suoni dell\'interfaccia', 'assemblies', 'ITALIAN_SOUND_SETTINGS_TEXT', 'applyKeptScheme'],
  ['the sound bank', 'bandpass', 'assemblies', 'SoundSettings', 'useCommand'],
  ['the list of the theme variables', 'listThemeVariables', 'index', 'copyTheme', 'applyTheme'],
]) {
  const holds = async (name) => (await build({
    stdin: { contents: `export { ${name} } from './dist/${entry}.js'`, resolveDir: root },
    external: ['react', 'react-dom'], format: 'esm', bundle: true, write: false, logOverride: { 'ignored-bare-import': 'silent' },
  })).outputFiles[0].text.includes(text)
  if (!(await holds(user))) throw new Error(`"${text}" no longer finds ${what} in ${user}: correct this check`)
  if (await holds(other)) throw new Error(`Importing ${other} alone pulled in ${what}`)
}

// The stylesheet of the graph canvas, with React Flow's own layout rules inside it: one file for an app to import.
await build({ entryPoints: [`${root}src/styles/graph.css`], outfile: `${root}dist/graph.css`, bundle: true, minify: true, logLevel: 'warning' })

run('typescript/bin/tsc', ['-p', 'tsconfig.json'])
// The Tauri entry's declarations go to `dist/tauri/` (its own root, so they do not land on the toolkit's), and
// `dist/tauri.d.ts` is the door to them, beside `dist/tauri.js`.
run('typescript/bin/tsc', ['-p', 'tsconfig.tauri.json'])
writeFileSync(`${root}dist/tauri.d.ts`, "export * from './tauri/index'\n")
run('typescript/bin/tsc', ['-p', 'tsconfig.shell.build.json'])
writeFileSync(`${root}dist/shell.d.ts`, "export * from './shell/index'\n")
run('@tailwindcss/cli/dist/index.mjs', ['-i', 'src/styles/entry.css', '-o', 'dist/styles.css', '--minify'])
// Quicker for Chromium to match and without the colours Tailwind repeats for browsers it does not run in. Every part's
// rules stay: this file does not know the page it will style (an app's own build does, with `sigrid()`).
writeFileSync(`${root}dist/styles.css`, optimizeCss(readFileSync(`${root}dist/styles.css`, 'utf8')).css)

for (const f of readdirSync(`${root}src/styles/fonts`)) cpSync(`${root}src/styles/fonts/${f}`, `${root}dist/fonts/${f}`)
console.log('@acaprino/sigrid: dist/index.js and its entries (primitives, components, layout, assemblies, table, virtual, reorder, widget-grid, avatar-picker, rich-text, graph, terminal, dock, code, markdown, mermaid, geo-map, shaders, chart, motion, generative, generative/core, icons-*, emojis-*, icon-variants/*, tauri, shell), their .d.ts, dist/styles.css, dist/graph.css, dist/fonts/')
