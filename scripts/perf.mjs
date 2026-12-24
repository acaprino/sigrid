// The measurements a performance change to Sigrid is judged by (maintainers/performance.md says how to read them):
// `node scripts/perf.mjs <command>`, from the repository.
//   app <dir> [--sigrid <checkout>]            a starter app, built, on a checkout of Sigrid (this one by default)
//   weight <dir> [--top 25]                    the bytes of that app's bundle: by file, by package and by source file
//   load <url> [--runs 9] [--cpu 4] [--app <dir>]  medians of a cold load, and each restyle of the whole page with what forced it
//     Read once the app has drawn and settled. Reports before 2026-12-24 stopped 600 ms after the load event, often before
//     the first paint: their numbers do not compare with these.
//   recalc <url> [--browser firefox] [--top 20]    what one restyle of the whole page costs and, in Chromium, the selectors it goes to
//   same <urlA> <urlB> [--browser firefox] [--width 1440]  every computed property of every element, one page against the other
//   tokens [--sigrid <checkout>]               one hash of every token of every theme: it changes when a colour does
// Build the checkout with `node scripts/build.mjs --maps` first, so that `weight` and `load` name Sigrid's source files.
// Chromium unless `--browser firefox`. Serve an app with `npx vite preview --port <n>` from its folder.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { brotliCompressSync, gzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('..', import.meta.url))
const [command, ...rest] = process.argv.slice(2)
const flags = {}
const args = []
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) flags[rest[i].slice(2)] = rest[++i]
  else args.push(rest[i])
}
const kb = (n) => (n / 1024).toFixed(1).padStart(8)
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

// --- sourcemaps: enough of them to say which source file a byte or a stack frame comes from. ---

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
/** A map's `mappings` as, for each generated line, its segments `[column, source, line, column]` (or `[column]`). */
function decodeMappings(mappings) {
  let source = 0
  let line = 0
  let column = 0
  return mappings.split(';').map((text) => {
    const segments = []
    let generated = 0
    for (const segment of text.split(',')) {
      if (!segment) continue
      const fields = []
      let shift = 0
      let value = 0
      for (const char of segment) {
        const digit = BASE64.indexOf(char)
        value |= (digit & 31) << shift
        if (digit & 32) shift += 5
        else {
          fields.push(value & 1 ? -(value >>> 1) : value >>> 1)
          value = 0
          shift = 0
        }
      }
      generated += fields[0]
      if (fields.length < 4) segments.push([generated])
      else segments.push([generated, (source += fields[1]), (line += fields[2]), (column += fields[3])])
    }
    return segments
  })
}

const maps = new Map()
/** The sourcemap beside a file, read once; null when it has none. */
function mapOf(file) {
  if (!maps.has(file)) {
    const map = existsSync(`${file}.map`) ? JSON.parse(readFileSync(`${file}.map`, 'utf8')) : null
    maps.set(file, map && { sources: map.sources.map((source) => resolve(dirname(file), source)), lines: decodeMappings(map.mappings) })
  }
  return maps.get(file)
}

/** Where a position of a built file was written: through the app's map, then through Sigrid's own (`dist` to `src`). */
function origin(file, line, column) {
  let at = { file, line, column }
  for (let hops = 0; hops < 2; hops++) {
    const real = existsSync(at.file) ? realpathSync(at.file) : at.file
    const map = mapOf(real)
    const segment = map?.lines[at.line]?.findLast((entry) => entry.length === 4 && entry[0] <= at.column)
    if (!segment) break
    at = { file: map.sources[segment[1]], line: segment[2], column: segment[3] }
  }
  return at
}

/** A path as a reader names it: `npm:<package>/…` for a dependency, `sigrid/…` for a file of the checkout. */
const short = (file) => (/\/node_modules\/(?!@acaprino\/sigrid\/)/.test(file) ? file.replace(/.*\/node_modules\//, 'npm:') : file.replace(/^.*?\/(?=(?:src|dist|agents|bin|tauri)\/)/, 'sigrid/'))

// --- the commands ---

const SETTLE_MS = 1500
/**
 * Waits for a page's first paint and for what follows it: the time of that paint (null when none came) and the elements
 * the page had then. Observed, not polled: a poll would be counted in the page's script time.
 */
async function drawn(page) {
  const first = await page.evaluate(() => new Promise((resolve) => {
    const seen = (paint) => resolve({ paint, elements: document.querySelectorAll('*').length })
    const giveUp = setTimeout(() => seen(null), 30_000)
    new PerformanceObserver((list) => {
      const [entry] = list.getEntriesByName('first-contentful-paint')
      if (!entry) return
      clearTimeout(giveUp)
      seen(entry.startTime)
    }).observe({ type: 'paint', buffered: true })
  }))
  await page.waitForTimeout(SETTLE_MS)
  return first
}

async function browser() {
  const { chromium, firefox } = await import('playwright')
  return (flags.browser === 'firefox' ? firefox : chromium).launch()
}

const commands = {
  app() {
    const dir = resolve(args[0] ?? '')
    const sigrid = resolve(flags.sigrid ?? root)
    if (!args[0]) throw new Error('app: name the folder to write the app in')
    // Only a folder this command made is written over, and in place: a preview server running in it goes on serving.
    const made = existsSync(`${dir}/.sigrid-perf`) && readFileSync(`${dir}/.sigrid-perf`, 'utf8').trim()
    if (existsSync(dir) && readdirSync(dir).length > 0 && made !== sigrid) throw new Error(`app: ${dir} is not empty and was not made by this command for ${sigrid}`)
    // The checkout's own starter: the one before a change has no part of the change in its build.
    cpSync(`${sigrid}/agents/starter`, dir, { recursive: true })
    // As `sigrid-new` writes it: without it Tailwind reads the last build in `dist` for class names, and the stylesheet grows.
    cpSync(`${dir}/gitignore`, `${dir}/.gitignore`)
    if (!made) {
      writeFileSync(`${dir}/.sigrid-perf`, `${sigrid}\n`)
      mkdirSync(`${dir}/node_modules/@acaprino`, { recursive: true })
      symlinkSync(sigrid, `${dir}/node_modules/@acaprino/sigrid`, 'dir')
      // The starter's own dependencies are the checkout's: nothing is installed.
      for (const name of ['@tailwindcss', '@types', '@vitejs', 'react', 'react-dom', 'scheduler', 'tailwindcss', 'typescript', 'vite']) symlinkSync(`${sigrid}/node_modules/${name}`, `${dir}/node_modules/${name}`, 'dir')
    }
    execFileSync(process.execPath, [`${sigrid}/node_modules/vite/bin/vite.js`, 'build', '--sourcemap', '--logLevel', 'warn'], { cwd: dir, stdio: 'inherit' })
    console.log(`built ${dir}/dist on ${sigrid}`)
  },

  weight() {
    const assets = `${resolve(args[0] ?? '')}/dist/assets`
    const bySource = new Map()
    const total = { min: 0, gz: 0, br: 0 }
    for (const name of readdirSync(assets).sort()) {
      if (!/\.(js|css)$/.test(name)) continue
      const file = `${assets}/${name}`
      const bytes = readFileSync(file)
      const sizes = { min: bytes.length, gz: gzipSync(bytes).length, br: brotliCompressSync(bytes).length }
      console.log(`${kb(sizes.min)} min ${kb(sizes.gz)} gz ${kb(sizes.br)} br  ${name}`)
      if (!name.endsWith('.js')) continue
      for (const key in total) total[key] += sizes[key]
      const map = mapOf(file)
      if (!map) continue
      const chunk = name.replace(/-[\w-]{8}\.js$/, '')
      bytes.toString('utf8').split('\n').forEach((text, line) => {
        const segments = map.lines[line] ?? []
        segments.forEach((segment, index) => {
          if (segment.length < 4) return
          const end = index + 1 < segments.length ? segments[index + 1][0] : text.length
          // The segment is the first hop; `origin` then goes from Sigrid's `dist` to its `src`.
          const key = `${chunk} | ${short(origin(map.sources[segment[1]], segment[2], segment[3]).file)}`
          bySource.set(key, (bySource.get(key) ?? 0) + end - segment[0])
        })
      })
    }
    console.log(`${kb(total.min)} min ${kb(total.gz)} gz ${kb(total.br)} br  all JavaScript`)
    const byPackage = new Map()
    for (const [key, bytes] of bySource) {
      const [chunk, source] = key.split(' | ')
      const group = `${chunk} | ${source.replace(/^(npm:(?:@[^/]+\/)?[^/]+).*/, '$1').replace(/^(sigrid\/(?:dist\/chunks|dist|src\/[^/]+)).*/, '$1')}`
      byPackage.set(group, (byPackage.get(group) ?? 0) + bytes)
    }
    const top = Number(flags.top ?? 25)
    const list = (title, entries) => {
      console.log(`--- ${title} (KB minified)`)
      for (const [key, bytes] of [...entries].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(kb(bytes), key)
    }
    list('by package', byPackage)
    list('by source file', bySource)
  },

  async load() {
    const url = args[0]
    const runs = Number(flags.runs ?? 9)
    const cpu = Number(flags.cpu ?? 4)
    const launched = await browser()
    const open = async () => {
      const context = await launched.newContext({ viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
      return { context, page, cdp }
    }
    const rows = []
    for (let run = 0; run < runs; run++) {
      const { context, page, cdp } = await open()
      await cdp.send('Performance.enable')
      await page.goto(url, { waitUntil: 'load' })
      const { paint } = await drawn(page)
      const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((metric) => [metric.name, metric.value]))
      rows.push({ script: metrics.ScriptDuration * 1000, style: metrics.RecalcStyleDuration * 1000, layout: metrics.LayoutDuration * 1000, task: metrics.TaskDuration * 1000, paint, heapMB: metrics.JSHeapUsedSize / 1048576 })
      await context.close()
    }
    console.log(`medians of ${runs} loads, CPU ${cpu}x slower (ms): ${Object.keys(rows[0]).map((key) => `${key} ${rows.some((row) => row[key] === null) ? 'not painted' : median(rows.map((row) => row[key])).toFixed(1)}`).join(' | ')}`)
    // One more load with stacks on, to name what forced each restyle. Its own timings are inflated: read the count and the names.
    const { context, page, cdp } = await open()
    const events = []
    cdp.on('Tracing.dataCollected', (event) => events.push(...event.value))
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] } })
    await page.goto(url, { waitUntil: 'load' })
    // What a restyle is compared with: the page as it was first drawn, smaller than the settled one.
    const { elements } = await drawn(page)
    const settled = await page.evaluate(() => document.querySelectorAll('*').length)
    const done = new Promise((finish) => cdp.once('Tracing.tracingComplete', finish))
    await cdp.send('Tracing.end')
    await done
    await context.close()
    await launched.close()
    const assets = flags.app && `${resolve(flags.app)}/dist/assets`
    const frame = (call) => {
      const name = basename(String(call.url).split('?')[0])
      if (!assets || !existsSync(`${assets}/${name}`)) return `${call.functionName || '(anonymous)'} ${name}:${call.lineNumber}`
      const at = origin(`${assets}/${name}`, call.lineNumber - 1, call.columnNumber - 1)
      return `${short(at.file)}:${at.line + 1}`
    }
    const whole = events.filter((event) => event.name === 'UpdateLayoutTree' && event.ph === 'X' && event.args?.elementCount >= elements / 2).sort((a, b) => a.ts - b.ts)
    console.log(`restyles of the whole page (${elements} elements at the first paint, ${settled} settled): ${whole.length}`)
    for (const event of whole) console.log(`  ${event.args.elementCount} elements, forced by ${(event.args.beginData?.stackTrace ?? []).slice(0, 3).map(frame).join(' < ') || 'the frame (not forced)'}`)
  },

  async recalc() {
    const launched = await browser()
    const context = await launched.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto(args[0], { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    // A custom property written on the root makes every element's style stale, as a theme or a root variable does.
    // Timed in batches inside the page: Firefox rounds its clock to a millisecond.
    const restyle = (times = 1) =>
      page.evaluate((count) => {
        const before = performance.now()
        for (let run = 0; run < count; run++) {
          document.documentElement.style.setProperty('--perf-probe', String(run + Math.random()))
          void getComputedStyle(document.body).color
        }
        return (performance.now() - before) / count
      }, times)
    const times = []
    for (let batch = 0; batch < 7; batch++) times.push(await restyle(20))
    const { elements, rules } = await page.evaluate(() => {
      let count = 0
      const walk = (list) => {
        for (const rule of list) rule instanceof CSSStyleRule ? count++ : rule.cssRules && walk(rule.cssRules)
      }
      for (const sheet of document.styleSheets) walk(sheet.cssRules)
      return { elements: document.querySelectorAll('*').length, rules: count }
    })
    console.log(`${flags.browser ?? 'chromium'}: ${elements} elements, ${rules} style rules, restyle of the whole page ${median(times).toFixed(2)} ms (median of 7 batches of 20, least ${Math.min(...times).toFixed(2)})`)
    if (flags.browser !== 'firefox') {
      const cdp = await context.newCDPSession(page)
      const events = []
      cdp.on('Tracing.dataCollected', (event) => events.push(...event.value))
      await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-blink.debug'] } })
      await restyle()
      const done = new Promise((finish) => cdp.once('Tracing.tracingComplete', finish))
      await cdp.send('Tracing.end')
      await done
      const bySelector = new Map()
      for (const timing of events.filter((event) => event.name === 'SelectorStats').flatMap((event) => event.args.selector_stats?.selector_timings ?? [])) {
        const entry = bySelector.get(timing.selector) ?? { us: 0, attempts: 0, matches: 0 }
        entry.us += timing['elapsed (us)']
        entry.attempts += timing.match_attempts
        entry.matches += timing.match_count
        bySelector.set(timing.selector, entry)
      }
      const all = [...bySelector].sort((a, b) => b[1].us - a[1].us)
      const sum = (list) => list.reduce((total, [, entry]) => total + entry.us, 0)
      const everywhere = all.filter(([, entry]) => entry.attempts >= elements * 0.9)
      // Traced time is several times the real one: read the shares and the attempts.
      console.log(`selectors tried: ${all.length}, attempts ${all.reduce((total, [, entry]) => total + entry.attempts, 0)}; tried on nine elements in ten: ${everywhere.length}, ${((100 * sum(everywhere)) / sum(all)).toFixed(0)}% of the matching time`)
      for (const [selector, entry] of all.slice(0, Number(flags.top ?? 20))) console.log(`${String(entry.attempts).padStart(7)} tried ${String(entry.matches).padStart(5)} matched  ${selector.slice(0, 160)}`)
    }
    await launched.close()
  },

  async same() {
    const launched = await browser()
    const snapshot = async (url, colorScheme) => {
      const context = await launched.newContext({ viewport: { width: Number(flags.width ?? 1440), height: 900 }, colorScheme, reducedMotion: 'reduce' })
      const page = await context.newPage()
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForTimeout(2500)
      const boxes = await page.evaluate(() => {
        const out = []
        // A bundler may preload an extra chunk. Its link has no box and would
        // otherwise shift every body element by one in the comparison.
        document.querySelectorAll(':not(head link[rel="modulepreload"])').forEach((element, index) => {
          for (const pseudo of [null, '::before', '::after', '::marker']) {
            const style = getComputedStyle(element, pseudo)
            if (pseudo && pseudo !== '::marker' && style.content === 'none') continue
            if (pseudo === '::marker' && getComputedStyle(element).display !== 'list-item') continue
            const values = {}
            for (let at = 0; at < style.length; at++) values[style[at]] = style.getPropertyValue(style[at])
            out.push([`${index} ${element.tagName.toLowerCase()}${element.dataset.slot ? `[${element.dataset.slot}]` : ''}${pseudo ?? ''}`, values])
          }
        })
        return out
      })
      await context.close()
      return boxes
    }
    let differences = 0
    for (const scheme of ['light', 'dark']) {
      const a = await snapshot(args[0], scheme)
      const b = await snapshot(args[1], scheme)
      // By property: one line says how many boxes differ in it, with the first as the example.
      const found = new Map()
      if (a.length !== b.length) found.set('boxes', { count: 1, first: `${a.length} against ${b.length}` })
      for (let at = 0; at < Math.min(a.length, b.length); at++) {
        if (a[at][0] !== b[at][0]) {
          found.set('order', { count: 1, first: `${a[at][0]} against ${b[at][0]}` })
          break
        }
        for (const property in a[at][1]) {
          if (a[at][1][property] === b[at][1][property]) continue
          const entry = found.get(property) ?? { count: 0, first: `${a[at][0]}: ${a[at][1][property].slice(0, 60)} -> ${String(b[at][1][property]).slice(0, 60)}` }
          entry.count++
          found.set(property, entry)
        }
      }
      differences += found.size
      console.log(`${flags.browser ?? 'chromium'} ${scheme}: ${a.length} boxes, ${found.size} properties differ`)
      for (const [property, entry] of found) console.log(`  ${property} on ${entry.count}: ${entry.first}`)
    }
    await launched.close()
    if (differences) process.exitCode = 1
  },

  async tokens() {
    const sigrid = await import(pathToFileURL(`${resolve(flags.sigrid ?? root)}/dist/index.js`).href)
    const seeds = ['#3f6dd7', '#00857a', '#d7263d', '#f2a900', '#101010', '#fafafa', '#7c3aed', '#0ea5e9', '#84cc16', '#ff00ff']
    const out = []
    for (const id of sigrid.THEME_PRESET_IDS) {
      for (const scheme of ['light', 'dark']) {
        for (const preset of [null, ...sigrid.TONE_PRESETS]) {
          const tone = preset === null ? null : sigrid.presetTone(preset)
          out.push([id, scheme, preset, sigrid.tokensFor(sigrid.themeSpec(id), scheme, tone)])
        }
        for (const color of seeds) {
          out.push([id, scheme, color, sigrid.tokensFor(sigrid.themeSpec({ theme: sigrid.extendTheme(id, { id: 'x', label: 'x', color }) }), scheme)])
          out.push([id, scheme, `own ${color}`, sigrid.themeTokens(sigrid.themeSpec(id), scheme, color)])
        }
      }
    }
    for (const a of seeds) for (const b of seeds) out.push([a, b, sigrid.contrast(a, b), sigrid.apca(a, b), sigrid.luminance(a)])
    for (let L = 0; L <= 1.0001; L += 0.05) for (let C = 0; C <= 0.4; C += 0.04) for (let h = 0; h < 360; h += 17) out.push([sigrid.toHex({ L, C, h }), sigrid.fit({ L, C, h })])
    for (const color of seeds) out.push([color, sigrid.colorPalette({ id: 'seed', label: 'Seed', color })])
    console.log(`${sigrid.THEME_PRESET_IDS.length} themes, ${out.length} entries, hash ${createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 16)}`)
  },
}

if (!commands[command]) {
  console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n').replaceAll('// ', ''))
  process.exit(command ? 1 : 0)
}
await commands[command]()
