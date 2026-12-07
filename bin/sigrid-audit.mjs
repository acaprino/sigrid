#!/usr/bin/env node
// `sigrid-audit`: unified adherence verifier for @acaprino/sigrid apps.
// Runs four verification pillars in one command:
//   1. Source tokens & surface/command hygiene (`sigrid-check`)
//   2. OKLCH colour/theme adherence (single-seed `colorTheme`/`paletteTheme` contrast in light & dark via `tokensFor`,
//      no direct `--color-*` overrides, no hand-drawn scheme switches, no external icon libraries)
//   3. Scale, layout & architecture rules (`scale-class`, `viewport-height`, `physical-side`, `dom-slot-query`, `guard-escape`)
//   4. ADHD-first flow principles (`discard-modal`, `shame-red-overdue`, `raw-loop-spinner`, `choice-overload`)
// Plus optional runtime browser audit via `sigrid-look` when `--url` or `--serve` is supplied (or `--look` with
// `sigrid-look.config.json`).
//   sigrid-audit [FOLDER] [--url URL ...] [--serve CMD] [--width 390,1440] [--scheme light,dark] [--look] [--json]
// Supports `design-check-ignore(-next-line) <rule>: <reason>` inline exceptions, matching `sigrid-check`.
// Exit code: 0 clean, 1 findings, 2 wrong arguments or missing folder/tool.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const home = fileURLToPath(new URL('../', import.meta.url))
const USE = [
  'sigrid-audit [FOLDER] [--url URL ...] [--serve COMMAND] [--width 390,1440] [--scheme light,dark] [--look] [--json]',
  'Verifies an app in FOLDER (default: src, or `root` of ./sigrid-check.config.json) against Sigrid design,',
  'OKLCH colour/theme, scale/layout, and ADHD-first flow principles.',
].join('\n')

const stop = (message) => {
  console.error(`sigrid-audit: ${message}`)
  process.exit(2)
}

process.stdout.on('error', () => {})

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(USE)
  process.exit(0)
}

const VALUED = new Set(['--url', '--serve', '--width', '--scheme', '--wait', '--browser'])
const urls = []
const lookFlags = []
let json = false
let runLook = false
const folders = []

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i]
  if (arg === '--json') json = true
  else if (arg === '--look') runLook = true
  else if (VALUED.has(arg)) {
    const val = args[i + 1]
    if (val === undefined) stop(`${arg} needs a value\n${USE}`)
    i += 1
    if (arg === '--url') {
      urls.push(val)
      runLook = true
    } else {
      lookFlags.push(arg, val)
      if (arg === '--serve') runLook = true
    }
  } else if (arg.startsWith('-')) stop(`unknown option ${arg}\n${USE}`)
  else folders.push(arg)
}

if (folders.length > 1) stop(`one folder at a time, not ${folders.length}: run it once for each`)

const ownCheckPath = resolve('sigrid-check.config.json')
let ownCheck = {}
if (existsSync(ownCheckPath)) {
  try {
    ownCheck = JSON.parse(readFileSync(ownCheckPath, 'utf8'))
  } catch (error) {
    stop(`${ownCheckPath} is not JSON: ${error.message}`)
  }
}

const root = resolve(folders[0] ?? (typeof ownCheck.root === 'string' ? resolve(dirname(ownCheckPath), ownCheck.root) : 'src'))
if (!existsSync(root)) stop(`no folder ${root}`)

const auditRuleOverrides = ownCheck.auditRules ?? {}
const severityOf = (rule, fallback = 'error') => {
  const chosen = auditRuleOverrides[rule] ?? fallback
  if (!['off', 'warning', 'error'].includes(chosen)) {
    stop(`the rule ${rule} is "off", "warning" or "error", not ${JSON.stringify(chosen)}`)
  }
  return chosen
}

const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.scss'])
const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx'])
const STYLE_EXTENSIONS = new Set(['.css', '.scss'])

function walkFiles(folder, settings) {
  const skip = new Set([
    'node_modules', '.git', '.next', '.nuxt', '.svelte-kit', '.turbo', '.vercel',
    'dist', 'build', 'out', 'coverage', 'vendor', ...(settings.ignoreDirectories ?? []),
  ])
  const ignored = (settings.ignore ?? []).map(
    (glob) =>
      new RegExp(
        `^${glob
          .split('**')
          .map((part) => part.split('*').map((p) => p.replace(/[.+^${}()|[\]\\?]/g, '\\$&')).join('[^/]*'))
          .join('.*')}$`,
      ),
  )
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      const rel = relative(folder, full).split(sep).join('/')
      if (ignored.some((re) => re.test(rel))) continue
      if (entry.isDirectory()) {
        if (!skip.has(entry.name)) walk(full)
      } else if (entry.isFile() && EXTENSIONS.has(extname(entry.name)) && statSync(full).size <= 1024 * 1024) {
        files.push(rel)
      }
    }
  }
  walk(folder)
  return files.sort()
}

function lineOffsets(text) {
  const starts = [0]
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1)
  }
  return starts
}

function positionOf(starts, index) {
  let lo = 0
  let hi = starts.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (starts[mid] <= index) lo = mid + 1
    else hi = mid - 1
  }
  const line = hi + 1
  return { line, column: index - starts[hi] + 1 }
}

/** Blank out single-line, block and JSX comments while preserving line/column coordinates. */
function maskComments(text) {
  const chars = [...text]
  let i = 0
  let quote = ''
  while (i < chars.length) {
    const ch = chars[i]
    const next = chars[i + 1]
    if (quote) {
      if (ch === '\\' && i + 1 < chars.length) {
        i += 2
        continue
      }
      if (ch === quote) quote = ''
      i += 1
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch
      i += 1
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < chars.length && chars[i] !== '\n') {
        chars[i] = ' '
        i += 1
      }
      continue
    }
    if (ch === '/' && next === '*') {
      chars[i] = ' '
      chars[i + 1] = ' '
      i += 2
      while (i < chars.length && !(chars[i] === '*' && chars[i + 1] === '/')) {
        if (chars[i] !== '\n') chars[i] = ' '
        i += 1
      }
      if (i + 1 < chars.length) {
        chars[i] = ' '
        chars[i + 1] = ' '
        i += 2
      }
      continue
    }
    i += 1
  }
  return chars.join('')
}

function hasIgnoreComment(lines, lineNumber, rule) {
  const pattern = new RegExp(`design-check-ignore(?:-next-line)?\\s+${rule}\\s*:\\s*\\S`)
  const sameLine = lines[lineNumber - 1] ?? ''
  const prevLine = lineNumber > 1 ? (lines[lineNumber - 2] ?? '') : ''
  return pattern.test(sameLine) || new RegExp(`design-check-ignore-next-line\\s+${rule}\\s*:\\s*\\S`).test(prevLine)
}

/* ———— Pillar 1: sigrid-check ———— */

const checkArgs = [`${home}bin/sigrid-check.mjs`, root, '--json']
const checkRun = spawnSync(process.execPath, checkArgs, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 })
if (checkRun.error) stop(`sigrid-check did not run: ${checkRun.error.message}`)
let checkReport = null
try {
  checkReport = JSON.parse(checkRun.stdout)
} catch {
  stop(`sigrid-check returned unexpected output:\n${checkRun.stderr || checkRun.stdout}`)
}

const findings = []
const addFinding = (pillar, rule, severity, file, line, column, text, message, lines) => {
  if (severity === 'off') return
  if (lines && hasIgnoreComment(lines, line, rule)) return
  findings.push({ pillar, rule, severity, file, line, column, text, message })
}

for (const f of checkReport.findings ?? []) {
  if (f.known) continue
  findings.push({
    pillar: 'tokens',
    rule: f.rule,
    severity: f.severity,
    file: f.file,
    line: f.line,
    column: f.column,
    text: f.text,
    message: f.message,
  })
}

/* ———— Load Sigrid OKLCH engine for real theme contrast verification ———— */

let sigridEngine = null
const distEntry = join(home, 'dist', 'index.js')
if (existsSync(distEntry)) {
  try {
    sigridEngine = await import(pathToFileURL(distEntry).href)
  } catch {
    sigridEngine = null
  }
} else if (existsSync(join(home, 'src', 'color-theme.ts'))) {
  // Unbuilt source checkout (e.g. CI running `npm test` before `npm run build`): bundle the pure-TS OKLCH engine in memory.
  try {
    const { build } = await import('esbuild')
    const bundled = await build({
      stdin: {
        contents: [
          "export { DEFAULT_COLOR_HARMONY, colorTheme, isColorHarmony } from './src/color-theme'",
          "export { PALETTE_COMBOS, paletteTheme } from './src/palette'",
          "export { isSidebarKind } from './src/theme-catalog'",
          "export { contrast, tokensFor } from './src/theme-engine'",
        ].join('\n'),
        resolveDir: home,
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    })
    const code = bundled.outputFiles[0]?.text
    if (code) {
      sigridEngine = await import(`data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`)
    }
  } catch {
    sigridEngine = null
  }
}

/* ———— Pillars 2, 3, 4: Static adherence checks across source files ———— */

const files = walkFiles(root, ownCheck)
const themesChecked = []

const EXTERNAL_ICON_RE = /from\s+['"](?:lucide-react|@tabler\/icons-react|@phosphor-icons\/react|@heroicons\/react(?:\/[^'"]+)?|react-icons(?:\/[^'"]+)?|@remixicon\/react|@hugeicons\/react)['"]/g
const TOKEN_OVERRIDE_RE = /--color-(?:paper|paper-2|raised|overlay|popover|sidebar-paper|ink|ink-soft|ink-mute|line|input|ring|primary|primary-foreground|accent|accent-soft|accent-mark|accent-hover|accent-active|selected|selected-ink|spot|spot-soft|spot-ink|harmony-[1-4]|destructive|success|warning|info)\s*:/g
const SCALE_CLASS_RE = /\b(?:rounded-(?:xl|2xl|3xl)|text-(?:[3-9]xl)|font-(?:bold|extrabold|black|serif)|shadow-(?:xl|2xl)|blur-(?:xs|sm|md|lg|xl|2xl|3xl)|animate-(?:bounce|ping|pulse|spin))\b/g
const VIEWPORT_HEIGHT_RE = /\b(?:min-)?h-(?:screen|dvh|svh|lvh)\b|\b100(?:d|s|l)?vh\b|env\(\s*safe-area-inset-bottom\s*\)/g
const PHYSICAL_SIDE_RE = /\b(?:pl|pr|ml|mr|left|right)-(?:0|px|auto|full|\[[^\]]+\]|\d+(?:\.\d+)?(?:\/\d+)?)\b|\b(?:border-l|border-r)-(?:0|2|4|8|line|input|accent)\b|\b(?:rounded-l|rounded-r)-(?:none|xs|sm|md|lg|xl|full)\b|\btext-(?:left|right)\b/g
const DOM_SLOT_QUERY_RE = /querySelector(?:All)?\s*\(\s*['"`][^'"`]*(?:\[data-slot=|\[role=["']treeitem["'])/g
const GUARD_ESCAPE_RE = /\bdata-(?:primary-free|surface-free)\b/g
const SCHEME_SWITCH_RE = /<(?:Switch|Button|ToggleGroup)[^>]{0,220}(?:dark\s*mode|light\s*mode|toggle\s*(?:theme|scheme)|setScheme\s*\()/gi
const DISCARD_MODAL_RE = /\bwindow\.confirm\s*\(|(?:discard\s+(?:unsaved\s+)?changes|unsaved\s+changes\s+will\s+be\s+lost)/gi
const SHAME_RED_RE = /<(?:Badge|Note|Text|Button)[^>]{0,180}(?:tone=["']danger["']|variant=["']destructive["'])[^>]{0,180}>[^<]{0,60}\b(?:overdue|late|missed|behind|backlog)\b/gi
const COLOR_THEME_RE = /\bcolorTheme\s*\(\s*\{([\s\S]{0,600}?)\}\s*\)/g
const PALETTE_THEME_RE = /\bpaletteTheme\s*\(\s*\{([\s\S]{0,300}?)\}\s*\)/g
const CHOICE_CONTAINER_RE = /<(ToggleGroup|BottomTabs|ToolbarTabs)\b[^>]*>([\s\S]{0,4000}?)<\/\1>/g
const CHOICE_ITEM_RE = {
  ToggleGroup: /<ToggleGroupItem\b/g,
  BottomTabs: /<BottomTab\b/g,
  ToolbarTabs: /<ToolbarTab\b/g,
}

for (const rel of files) {
  const full = join(root, rel)
  const raw = readFileSync(full, 'utf8')
  const masked = maskComments(raw)
  const lines = raw.split(/\r?\n/)
  const starts = lineOffsets(raw)
  const ext = extname(rel)

  const scan = (pillar, rule, re, message, defaultSeverity = 'error', source = masked) => {
    const severity = severityOf(rule, defaultSeverity)
    if (severity === 'off') return
    re.lastIndex = 0
    let match
    while ((match = re.exec(source)) !== null) {
      const { line, column } = positionOf(starts, match.index)
      addFinding(pillar, rule, severity, rel, line, column, match[0].trim().slice(0, 80), message, lines)
    }
  }

  // Pillar 2: OKLCH theme & colour system adherence
  scan(
    'theme-color',
    'token-override',
    TOKEN_OVERRIDE_RE,
    'Never override Sigrid `--color-*` tokens directly; configure colours once via `colorTheme` / `paletteTheme` and `applyTheme`.',
  )

  if (CODE_EXTENSIONS.has(ext)) {
    scan(
      'theme-color',
      'external-icons',
      EXTERNAL_ICON_RE,
      'Do not import external icon libraries; use `<Icon name="..." />` from `@acaprino/sigrid/primitives` and choose an official pack at the root via `IconProvider`.',
    )
    scan(
      'theme-color',
      'scheme-switch',
      SCHEME_SWITCH_RE,
      'Do not draw an in-UI light/dark switch; wire `applyKeptScheme` in the entry file and `useSchemeCommands` inside `CommandsProvider`.',
      'warning',
    )

    // Verify `colorTheme(...)` and `paletteTheme(...)` seeds with Sigrid's live OKLCH engine in Light & Dark
    const seedSeverity = severityOf('theme-seed-contrast', 'error')
    if (seedSeverity !== 'off') {
      COLOR_THEME_RE.lastIndex = 0
      let m
      while ((m = COLOR_THEME_RE.exec(masked)) !== null) {
        const body = m[1]
        const colorMatch = /\bcolor\s*:\s*['"]([^'"]+)['"]/.exec(body)
        if (!colorMatch) continue
        const seed = colorMatch[1]
        const { line, column } = positionOf(starts, m.index)
        if (!/^#[0-9a-fA-F]{6}$/.test(seed)) {
          addFinding(
            'theme-color',
            'theme-seed-contrast',
            seedSeverity,
            rel,
            line,
            column,
            seed,
            'Seed passed to `colorTheme({ color })` must be a 6-digit `#rrggbb` hex colour.',
            lines,
          )
          continue
        }
        const harmonyMatch = /\bharmony\s*:\s*['"]([^'"]+)['"]/.exec(body)
        const sidebarMatch = /\bsidebar\s*:\s*['"]([^'"]+)['"]/.exec(body)
        const spotHexMatch = /\bspot\s*:\s*['"]([^'"]+)['"]/.exec(body)
        const spotNull = /\bspot\s*:\s*null\b/.test(body)
        const harmony = harmonyMatch?.[1]
        const sidebar = sidebarMatch?.[1]
        const spot = spotNull ? null : spotHexMatch?.[1]
        if (sigridEngine) {
          if (harmony && !sigridEngine.isColorHarmony(harmony)) {
            addFinding(
              'theme-color',
              'theme-seed-contrast',
              seedSeverity,
              rel,
              line,
              column,
              harmony,
              `Unknown harmony "${harmony}" in colorTheme; use monochromatic, complementary, analogous, or tetradic.`,
              lines,
            )
            continue
          }
          const def = sigridEngine.colorTheme({
            id: 'audit',
            label: 'Audit',
            color: seed,
            ...(harmony ? { harmony } : {}),
            ...(sidebar && sigridEngine.isSidebarKind(sidebar) ? { sidebar } : {}),
            ...(spot !== undefined ? { spot } : {}),
          })
          const light = sigridEngine.tokensFor(def, 'light')
          const dark = sigridEngine.tokensFor(def, 'dark')
          const summary = {
            kind: 'colorTheme',
            file: rel,
            line,
            seed: seed.toLowerCase(),
            harmony: harmony ?? sigridEngine.DEFAULT_COLOR_HARMONY,
            light: {
              primaryRatio: Number(sigridEngine.contrast(light.colors['primary-foreground'], light.colors.primary).toFixed(2)),
              accentRatio: Number(sigridEngine.contrast(light.colors.accent, light.colors.paper).toFixed(2)),
              moved: light.corrected,
            },
            dark: {
              primaryRatio: Number(sigridEngine.contrast(dark.colors['primary-foreground'], dark.colors.primary).toFixed(2)),
              accentRatio: Number(sigridEngine.contrast(dark.colors.accent, dark.colors.paper).toFixed(2)),
              moved: dark.corrected,
            },
          }
          themesChecked.push(summary)
        }
      }

      PALETTE_THEME_RE.lastIndex = 0
      while ((m = PALETTE_THEME_RE.exec(masked)) !== null) {
        const body = m[1]
        const seedMatch = /\bseed\s*:\s*['"]([^'"]+)['"]/.exec(body)
        const comboMatch = /\bcombo\s*:\s*['"]([^'"]+)['"]/.exec(body)
        if (!seedMatch) continue
        const seed = seedMatch[1]
        const combo = comboMatch?.[1] ?? 'clean'
        const { line, column } = positionOf(starts, m.index)
        if (!/^#[0-9a-fA-F]{6}$/.test(seed)) {
          addFinding(
            'theme-color',
            'theme-seed-contrast',
            seedSeverity,
            rel,
            line,
            column,
            seed,
            'Seed passed to `paletteTheme({ seed })` must be a 6-digit `#rrggbb` hex colour.',
            lines,
          )
          continue
        }
        if (sigridEngine) {
          if (!sigridEngine.PALETTE_COMBOS.includes(combo)) {
            addFinding(
              'theme-color',
              'theme-seed-contrast',
              seedSeverity,
              rel,
              line,
              column,
              combo,
              `Unknown paletteTheme combo "${combo}"; expected clean, bold, or soft.`,
              lines,
            )
            continue
          }
          const def = sigridEngine.paletteTheme({ seed, combo })
          const light = sigridEngine.tokensFor(def, 'light')
          const dark = sigridEngine.tokensFor(def, 'dark')
          themesChecked.push({
            kind: 'paletteTheme',
            file: rel,
            line,
            seed: seed.toLowerCase(),
            combo,
            light: {
              primaryRatio: Number(sigridEngine.contrast(light.colors['primary-foreground'], light.colors.primary).toFixed(2)),
              accentRatio: Number(sigridEngine.contrast(light.colors.accent, light.colors.paper).toFixed(2)),
              moved: light.corrected,
            },
            dark: {
              primaryRatio: Number(sigridEngine.contrast(dark.colors['primary-foreground'], dark.colors.primary).toFixed(2)),
              accentRatio: Number(sigridEngine.contrast(dark.colors.accent, dark.colors.paper).toFixed(2)),
              moved: dark.corrected,
            },
          })
        }
      }
    }

    // Pillar 3: Scale, layout & architecture adherence
    scan(
      'layout-scale',
      'scale-class',
      SCALE_CLASS_RE,
      'Named class leaves Sigrid’s scale (R7/R8): use Sigrid radii (`sm|md|lg`), type sizes (`2xs..2xl`), weights (`400|500|600`), no blur or looping `animate-*`.',
    )
    scan(
      'layout-scale',
      'viewport-height',
      VIEWPORT_HEIGHT_RE,
      'Do not hardcode viewport height (`100vh`/`h-screen`/`h-dvh`) or live `env(safe-area-inset-bottom)`: `AppShell`, `Page fit` and `--safe-area-max-inset-bottom` own host height.',
    )
    scan(
      'layout-scale',
      'physical-side',
      PHYSICAL_SIDE_RE,
      'Use logical directional sides (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`, `text-start`, `border-s`) so RTL layouts mirror automatically.',
    )
    scan(
      'layout-scale',
      'dom-slot-query',
      DOM_SLOT_QUERY_RE,
      'Do not query Sigrid internals (`[data-slot=…]`, `[role="treeitem"]`): use `focusContent()`, `focusCurrent()` or `focusInvalid()`.',
    )
    scan(
      'layout-scale',
      'guard-escape',
      GUARD_ESCAPE_RE,
      '`data-primary-free` and `data-surface-free` belong only to toolkit galleries, never to silence R3/R4 in an app.',
    )

    // Pillar 4: ADHD-first flow principles
    scan(
      'adhd-flows',
      'discard-modal',
      DISCARD_MODAL_RE,
      'ADHD Continuity & resume: avoid blocking discard modals or `window.confirm()`; auto-save drafts and offer non-blocking Undo (R12).',
      'warning',
    )
    scan(
      'adhd-flows',
      'shame-red-overdue',
      SHAME_RED_RE,
      'ADHD Shame-free flows: keep overdue/backlog items out of destructive red (`tone="danger"` / `variant="destructive"`); use neutral or `spot` instead.',
    )

    const choiceSeverity = severityOf('choice-overload', 'warning')
    if (choiceSeverity !== 'off') {
      CHOICE_CONTAINER_RE.lastIndex = 0
      let cm
      while ((cm = CHOICE_CONTAINER_RE.exec(masked)) !== null) {
        const tag = cm[1]
        const inner = cm[2]
        const itemRe = CHOICE_ITEM_RE[tag]
        const matches = inner.match(itemRe)
        if (matches && matches.length > 5) {
          const { line, column } = positionOf(starts, cm.index)
          addFinding(
            'adhd-flows',
            'choice-overload',
            choiceSeverity,
            rel,
            line,
            column,
            `<${tag}> (${matches.length} items)`,
            `ADHD Capture-first & focus: cap visible primary choices in <${tag}> to 5 (found ${matches.length}); group or move extras into a menu/overflow.`,
            lines,
          )
        }
      }
    }
  } else if (STYLE_EXTENSIONS.has(ext)) {
    scan(
      'layout-scale',
      'viewport-height',
      VIEWPORT_HEIGHT_RE,
      'Do not hardcode `100vh`/`100dvh` or live `env(safe-area-inset-bottom)` in stylesheets; use `AppShell` and `--safe-area-max-inset-bottom`.',
    )
  }
}

/* ———— Optional Pillar 5: Runtime browser audit via `sigrid-look` ———— */

let lookReport = null
let lookSkippedReason = null
const hasLookConfig = existsSync(resolve('sigrid-look.config.json'))
if (runLook) {
  const lookArgs = [`${home}bin/sigrid-look.mjs`, ...urls, ...lookFlags, '--json']
  const lookRun = spawnSync(process.execPath, lookArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (lookRun.error) stop(`sigrid-look did not run: ${lookRun.error.message}`)
  if (lookRun.status === 2) {
    lookSkippedReason = (lookRun.stderr || lookRun.stdout || 'sigrid-look exited with code 2').trim()
  } else {
    try {
      lookReport = JSON.parse(lookRun.stdout)
      for (const f of lookReport.findings ?? []) {
        if (f.known) continue
        findings.push({
          pillar: 'browser-look',
          rule: f.rule,
          severity: f.severity ?? 'error',
          file: f.page ?? 'browser',
          line: 1,
          column: 1,
          text: f.text ?? '',
          message: `${f.where ? `${f.where}: ` : ''}${f.message}`,
        })
      }
    } catch {
      lookSkippedReason = `sigrid-look returned unexpected output`
    }
  }
} else {
  lookSkippedReason = 'pass --url <URL> (or --look with sigrid-look.config.json) to include computed browser checks'
}

const errors = findings.filter((f) => f.severity === 'error').length
const warnings = findings.filter((f) => f.severity === 'warning').length

const PILLARS = ['tokens', 'theme-color', 'layout-scale', 'adhd-flows', 'browser-look']
const scorecard = Object.fromEntries(
  PILLARS.map((pillar) => {
    if (pillar === 'browser-look' && !lookReport) {
      return [pillar, { status: 'skipped', errors: 0, warnings: 0, note: lookSkippedReason }]
    }
    const items = findings.filter((f) => f.pillar === pillar)
    const e = items.filter((f) => f.severity === 'error').length
    const w = items.filter((f) => f.severity === 'warning').length
    return [pillar, { status: e > 0 ? 'fail' : w > 0 ? 'warn' : 'pass', errors: e, warnings: w }]
  }),
)

const manualChecks = [
  'Visual hierarchy: one protagonist per screen and calm neutral ground (R1, R2)',
  'Reference continuity across view transitions and phone detail stacks',
  'ADHD continuity: auto-saved drafts, return anchors, and visible prior wizard choices',
  'ADHD time & focus: human time anchors, 300 ms loading delay, post-gesture validation, and focus shield',
  'Unified sensory profile: MotionChoice, SoundSettings and colour Tone wired without hand-played sounds',
]

const report = {
  root: relative(process.cwd(), root) || '.',
  files: files.length,
  passed: errors === 0 && warnings === 0,
  errors,
  warnings,
  scorecard,
  themesChecked,
  findings,
  manualChecks,
}

if (json) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
} else {
  for (const f of findings) {
    process.stdout.write(`${f.file}:${f.line}:${f.column} ${f.severity} [${f.pillar}] ${f.rule} ${JSON.stringify(f.text)}: ${f.message}\n`)
  }
  if (themesChecked.length > 0) {
    process.stdout.write('\nVerified OKLCH theme seeds:\n')
    for (const t of themesChecked) {
      const mode = t.kind === 'colorTheme' ? `harmony=${t.harmony}` : `combo=${t.combo}`
      process.stdout.write(
        `  ${t.file}:${t.line} ${t.kind} ${t.seed} (${mode}) — light primary ${t.light.primaryRatio}:1 / accent ${t.light.accentRatio}:1; dark primary ${t.dark.primaryRatio}:1 / accent ${t.dark.accentRatio}:1\n`,
      )
    }
  }
  process.stdout.write('\nSigrid adherence scorecard:\n')
  for (const pillar of PILLARS) {
    const row = scorecard[pillar]
    const extra = row.note ? ` (${row.note})` : ` (${row.errors} errors, ${row.warnings} warnings)`
    process.stdout.write(`  ${pillar.padEnd(14)} ${row.status.toUpperCase()}${extra}\n`)
  }
  process.stdout.write(`\nsigrid-audit: ${files.length} files, ${errors} errors, ${warnings} warnings\n`)
  process.stdout.write(`Manual review remaining: ${manualChecks.join('; ')}\n`)
}

process.exitCode = errors > 0 || warnings > 0 ? 1 : 0
