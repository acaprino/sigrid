#!/usr/bin/env node
// The colours that go with a colour, by the toolkit's own colorimetry: for an app's one colour, the four colour-wheel
// harmonies (`monochromatic`, `complementary`, `analogous`, `tetradic`), and what each token becomes once the engine
// has held its contrast, in light and in dark across tones (`calm`, `balanced`, `vivid`). Reads dist/ and writes nothing.
//   npm exec --no -- sigrid-colors '#00857a'                              default harmony and theme tokens
//   npm exec --no -- sigrid-colors '#00857a' --harmony tetradic           choose one of the 4 wheel harmonies
//   npm exec --no -- sigrid-colors '#00857a' --tone vivid                 preview under calm | balanced | vivid
//   npm exec --no -- sigrid-colors '#00857a' '#ff8a00'                    use a custom spot colour
//   npm exec --no -- sigrid-colors --base '#e8f0ff'                       accents that go with a base page colour
//   --json                                                        machine-readable output

import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const usage = "usage: sigrid-colors '#rrggbb' ['#rrggbb' spot] [--harmony monochromatic|complementary|analogous|tetradic] [--tone calm|balanced|vivid] | --base '#rrggbb' [--json]"
const stop = (message) => {
  console.error(`sigrid-colors: ${message}`)
  process.exit(2)
}
if (args.includes('--help') || args.includes('-h')) {
  console.log(usage)
  process.exit(0)
}

let json = false
let base
let harmonyArg
let toneArg
const colors = []
const VALUED = new Set(['--base', '--harmony', '--tone'])
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i]
  if (arg === '--json') {
    json = true
  } else if (VALUED.has(arg)) {
    const value = args[i + 1]
    if (value === undefined) stop(`${arg} needs a value\n${usage}`)
    i += 1
    if (arg === '--base') base = value
    else if (arg === '--harmony') harmonyArg = value
    else if (arg === '--tone') toneArg = value
  } else if (arg.startsWith('-')) {
    stop(`unknown option "${arg}"\n${usage}`)
  } else if (/^#[0-9a-fA-F]{6}$/.test(arg)) {
    colors.push(arg)
  } else {
    stop(`invalid colour "${arg}": expected #rrggbb\n${usage}`)
  }
}

if (base !== undefined && !/^#[0-9a-fA-F]{6}$/.test(base)) {
  stop(`invalid --base colour "${base}": expected #rrggbb`)
}
if (!base && colors.length === 0) {
  console.error(usage)
  process.exit(2)
}

const distUrl = new URL('../dist/index.js', import.meta.url)
if (!existsSync(fileURLToPath(distUrl))) {
  stop('dist/index.js not found — run `npm run build` first.')
}
let ui
try {
  ui = await import(distUrl.href)
} catch (err) {
  stop(`failed to load dist/index.js: ${err instanceof Error ? err.message : String(err)}`)
}
if (harmonyArg && !ui.isColorHarmony(harmonyArg)) {
  console.error(`unknown harmony "${harmonyArg}". expected: ${ui.COLOR_HARMONIES.join(', ')}`)
  process.exit(2)
}
if (toneArg && !ui.TONE_PRESETS.includes(toneArg)) {
  console.error(`unknown tone "${toneArg}". expected: ${ui.TONE_PRESETS.join(', ')}`)
  process.exit(2)
}

const harmony = harmonyArg ?? ui.DEFAULT_COLOR_HARMONY
const tonePreset = toneArg ?? 'balanced'
const tone = ui.presetTone(tonePreset)
const TOKENS = [
  'primary', 'primary-foreground', 'accent', 'accent-soft', 'accent-mark',
  'selected', 'selected-ink', 'spot', 'spot-foreground', 'spot-soft', 'spot-ink',
  'harmony-1', 'harmony-2', 'harmony-3', 'harmony-4',
  'paper', 'sidebar-paper', 'raised', 'ink',
]
const tokens = (theme) => Object.fromEntries(['light', 'dark'].map((scheme) => {
  const t = ui.tokensFor(theme, scheme, tone)
  return [scheme, { ...Object.fromEntries(TOKENS.map((k) => [k, t.colors[k]])), harmony: t.attributes['data-harmony'], moved: t.corrected }]
}))

const out = {}
if (base) out.accents = ui.accentSuggestions(base).map((a) => ({ color: a.color, harmony: a.harmony, recommended: a.recommended }))
if (colors.length > 0) {
  const [color, own] = colors
  out.color = color
  out.harmony = harmony
  out.tone = tonePreset
  out.harmonies = Object.fromEntries(ui.COLOR_HARMONIES.map((h) => [h, ui.harmonyColors(color, h)]))
  out.theme = tokens(ui.colorPalette({ id: 'yours', label: 'Yours', color, harmony, ...(own ? { spot: own } : {}) }))
  if (own) out.spot = own
}

if (json) console.log(JSON.stringify(out, null, 1))
else {
  if (out.accents) {
    console.log(`Accents that go with the base ${base}:`)
    for (const a of out.accents) console.log(`  ${a.color}  ${a.harmony}${a.recommended ? '  (recommended)' : ''}`)
  }
  if (out.color) {
    console.log(`Harmonies for ${out.color} (active: ${out.harmony}, tone: ${out.tone}):`)
    for (const h of ui.COLOR_HARMONIES) console.log(`  ${h.padEnd(14)} ${out.harmonies[h].join('  ')}`)
    for (const scheme of ['light', 'dark']) {
      const t = out.theme[scheme]
      console.log(`\n${scheme} (${t.harmony}${out.spot ? `, custom spot ${out.spot}` : ''}):`)
      for (const k of TOKENS) console.log(`  ${k.padEnd(18)} ${t[k]}`)
      console.log(`  moved to hold the contrast: ${t.moved.length ? t.moved.join(', ') : 'nothing'}`)
    }
  }
}
