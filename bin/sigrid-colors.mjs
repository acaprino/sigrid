#!/usr/bin/env node
// The colours that go with a colour, by the toolkit's own colorimetry: for an app's one colour, the accents and the
// spot colours the engine proposes, and what each token becomes once the engine has held its contrast, in light and
// in dark. It reads the built package (dist/) and writes nothing.
//   npx --no sigrid-colors '#00857a'            the spot colours for this theme colour, and the theme's tokens
//   npx --no sigrid-colors '#00857a' '#ff8a00'  the same with a spot colour of your own, as the engine would draw it
//   npx --no sigrid-colors --base '#e8f0ff'     the accents that go with a base (the colour of the page)
//   --json                                      for a tool
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const json = args.includes('--json')
const baseAt = args.indexOf('--base')
const base = baseAt >= 0 ? args[baseAt + 1] : undefined
const colors = args.filter((a, i) => /^#[0-9a-fA-F]{6}$/.test(a) && (baseAt < 0 || i !== baseAt + 1))
const usage = "usage: sigrid-colors '#rrggbb' ['#rrggbb' spot] | --base '#rrggbb'   [--json]"
if (!base && colors.length === 0) {
  console.error(usage)
  process.exit(2)
}

const ui = await import(fileURLToPath(new URL('../dist/index.js', import.meta.url)))
const TOKENS = ['primary', 'primary-foreground', 'accent', 'accent-soft', 'selected', 'selected-ink', 'spot', 'spot-foreground', 'spot-soft', 'spot-ink', 'paper', 'sidebar-paper', 'raised', 'ink']
const AS_CHOSEN = { intensity: 'theme', light: 'theme' }
const tokens = (theme) => Object.fromEntries(['light', 'dark'].map((scheme) => {
  const t = ui.tokensFor(theme, scheme, AS_CHOSEN)
  return [scheme, { ...Object.fromEntries(TOKENS.map((k) => [k, t.colors[k]])), moved: t.corrected }]
}))

const out = {}
if (base) out.accents = ui.accentSuggestions(base).map((a) => ({ color: a.color, harmony: a.harmony, recommended: a.recommended }))
if (colors.length > 0) {
  const [color, own] = colors
  out.color = color
  out.spots = ui.spotSuggestions(color)
  out.theme = tokens(ui.colorTheme({ id: 'yours', label: 'Yours', color, ...(own ? { spot: own } : {}) }))
  if (own) out.spot = own
}

if (json) console.log(JSON.stringify(out, null, 1))
else {
  if (out.accents) {
    console.log(`Accents that go with the base ${base}:`)
    for (const a of out.accents) console.log(`  ${a.color}  ${a.harmony}${a.recommended ? '  (recommended)' : ''}`)
  }
  if (out.color) {
    console.log(`Spot colours that go with ${out.color}:  quiet ${out.spots.quiet}   balanced ${out.spots.balanced} (taken when none is named)   loud ${out.spots.loud}`)
    for (const scheme of ['light', 'dark']) {
      const t = out.theme[scheme]
      console.log(`\n${scheme}${out.spot ? `, with your spot ${out.spot}` : ''}:`)
      for (const k of TOKENS) console.log(`  ${k.padEnd(18)} ${t[k]}`)
      console.log(`  moved to hold the contrast: ${t.moved.length ? t.moved.join(', ') : 'nothing'}`)
    }
  }
}
