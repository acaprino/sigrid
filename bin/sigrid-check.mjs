#!/usr/bin/env node
// `sigrid-check`: checks the sources of an app against the rules of the design system (DESIGN.md, which comes with
// the package). It finds values written by hand where a token belongs: a colour as hex, `rgb()` or `oklch()`, a
// Tailwind palette class (`bg-red-500`), a size in square brackets off the scale (`p-[7px]`), a gradient, a
// `backdrop-blur`, an emoji, and in CSS a font family that is not the system's.
// It does NOT find: a named class off the toolkit's scale (`rounded-2xl`, `text-3xl`, `font-bold`), a number or a
// colour name in an inline style, an animation that loops, a border and a shadow on one element, or the rendered
// layout, contrast and states. Review these in the browser with `sigrid-look` and interaction tests.
//   sigrid-check              checks ./src
//   sigrid-check app/ui       checks that folder
//   sigrid-check --json       the findings as JSON, for a tool
// An app keeps its own choices in `sigrid-check.config.json` at the folder the command runs in, in the form of the
// toolkit's `design-check.config.json`: `root` (the folder checked, when none is named), `ignore`, `extensions`,
// `known`, and `rules`, which are laid over the toolkit's own, so a file that names no rule changes none.
// One rule is the app's to turn on: `own-class` ("rules": { "own-class": "error" }), for an app that writes no interface
// code of its own and lays out with the toolkit's layout parts. It finds a class written by hand (`className=`, `class=`,
// a `…ClassName` prop, `classList.add(`, `setAttribute('class'`) and a stylesheet of the app's own. It is off by
// default: the owner's decision of 2026-11-23, until the toolkit has every part such an app needs.
// Another rule is on by default (`error`): `command-with-onclick` flags `<Button>` tags that pair `command` or
// `onAction` with a parallel `onClick` handler (split-truth action wiring).
// `inline-button-row` catches a padding-free inline button stretched into a full-width row.
// `surface-nesting` (also `error` by default) flags `<Card variant="quiet">`, nested `<Card>` inside `<Card>`, and
// sunken `bg-paper-2` slabs inside `<Card>` (R4: keep one crisp raised surface, never invert elevation or stack boxes).
// `screen-first` (also `error` by default) flags what makes a change of place look like a web page loading (R15): a
// screen loaded with `React.lazy`, and a component that answers a pending load with nothing or with a spinner alone
// (`if (loading) return <Spinner />`, `if (!data) return null`). A screen draws its structure at once and puts
// `Loading` only where a value has not arrived; `sigrid-look` measures the change as drawn (`place-*`).
// A line that is right as it is says so above it: `// design-check-ignore-next-line color-value: the brand's own red`.
// Exit code: 0 clean, 1 findings, 2 a wrong argument, or a folder or a file that is not there.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const home = fileURLToPath(new URL('../', import.meta.url))
const USE = 'sigrid-check [FOLDER] [--json]\nChecks the sources in FOLDER (default: src, or `root` of ./sigrid-check.config.json) against the rules of @acaprino/sigrid (DESIGN.md).'
const RULES = { 'color-value': 'error', 'color-function': 'error', 'palette-class': 'error', 'dimension-value': 'error', 'font-family': 'error', 'avoid-gradient': 'error', 'avoid-blur': 'error', 'avoid-emoji': 'error', 'exception-reason': 'error', 'avoid-shadow': 'off' }
const OWN_CLASS = 'own-class'
const COMMAND_WITH_ONCLICK = 'command-with-onclick'
const INLINE_BUTTON_ROW = 'inline-button-row'
const SURFACE_NESTING = 'surface-nesting'
const SCREEN_FIRST = 'screen-first'
const stop = (message) => {
  console.error(`sigrid-check: ${message}`)
  process.exit(2)
}

// A reader that stops early (`sigrid-check | head`) is not an error: the exit code still says what was found.
process.stdout.on('error', () => {})

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(USE)
  process.exit(0)
}
const flags = args.filter((arg) => arg.startsWith('-'))
const folders = args.filter((arg) => !arg.startsWith('-'))
const unknown = flags.filter((flag) => flag !== '--json')
if (unknown.length > 0) stop(`unknown option ${unknown.join(' ')}\n${USE}`)
if (folders.length > 1) stop(`one folder at a time, not ${folders.length}: run it once for each`)

// The app's own choices, if it has any, with the toolkit's rules under them and the folder named over its `root`.
const ownPath = resolve('sigrid-check.config.json')
let own = {}
if (existsSync(ownPath)) {
  try {
    own = JSON.parse(readFileSync(ownPath, 'utf8'))
  } catch (error) {
    stop(`${ownPath} is not JSON: ${error.message}`)
  }
}
const root = resolve(folders[0] ?? (typeof own.root === 'string' ? resolve(dirname(ownPath), own.root) : 'src'))
if (!existsSync(root)) stop(`no folder ${root}`)
// Keep this command's rules out of the config sent to zero-slop-design.
const {
  [OWN_CLASS]: ownClass = 'off',
  [COMMAND_WITH_ONCLICK]: commandWithOnClick = 'error',
  [INLINE_BUTTON_ROW]: inlineButtonRow = 'error',
  [SURFACE_NESTING]: surfaceNesting = 'error',
  [SCREEN_FIRST]: screenFirst = 'error',
  ...ownRules
} = own.rules ?? {}
const disabled = []
for (const [rule, severity] of Object.entries({
  [OWN_CLASS]: ownClass,
  [COMMAND_WITH_ONCLICK]: commandWithOnClick,
  [INLINE_BUTTON_ROW]: inlineButtonRow,
  [SURFACE_NESTING]: surfaceNesting,
  [SCREEN_FIRST]: screenFirst,
})) {
  if (!['off', 'warning', 'error'].includes(severity)) stop(`the rule ${rule} is "off", "warning" or "error", not ${JSON.stringify(severity)}`)
  if (severity === 'off') disabled.push(rule)
}
const config = {
  extensions: ['.ts', '.tsx', '.js', '.jsx', '.css'],
  ...own,
  root,
  rules: { ...RULES, ...ownRules },
  ...(typeof own.known === 'string' ? { known: resolve(dirname(ownPath), own.known) } : {}),
}

const made = mkdtempSync(join(tmpdir(), 'sigrid-check-'))
let run
try {
  const file = join(made, 'config.json')
  writeFileSync(file, JSON.stringify(config))
  // The report lists every finding, the known ones too: room for a large one (the default is 1 MiB).
  run = spawnSync(process.execPath, [`${home}tools/zero-slop-design/zsd.mjs`, 'check-code', `${home}DESIGN.md`, '--config', file, '--strict', '--json'], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
} finally {
  rmSync(made, { recursive: true, force: true })
}
if (run.error) stop(`zero-slop-design did not run: ${run.error.message}`)
if (run.stderr) process.stderr.write(run.stderr)
let report = null
try {
  report = JSON.parse(run.stdout)
} catch {
  report = null
}
if (!report || !Array.isArray(report.findings)) {
  // Not a report (a file it could not read, a design it could not parse): what it said is the answer.
  process.stdout.write(run.stdout ?? '')
  process.exit(run.status || 2)
}

report.coverage.disabled = disabled
if (ownClass !== 'off') {
  const found = ownClassFindings(root, config, ownClass)
  report.findings.push(...found)
  report.errors += found.filter((f) => f.severity === 'error').length
  report.warnings += found.filter((f) => f.severity === 'warning').length
  report.coverage.checked.push(`classes and stylesheets of the app's own (${OWN_CLASS})`)
} else {
  report.coverage.notChecked.push('own-class is off. To check custom classes and stylesheets, set rules["own-class"] to "error" in sigrid-check.config.json.')
}
if (commandWithOnClick !== 'off' || inlineButtonRow !== 'off') {
  const found = buttonFindings(root, config)
  report.findings.push(...found)
  report.errors += found.filter((f) => f.severity === 'error').length
  report.warnings += found.filter((f) => f.severity === 'warning').length
  if (commandWithOnClick !== 'off') report.coverage.checked.push(`buttons pairing command or onAction with onClick (${COMMAND_WITH_ONCLICK})`)
  if (inlineButtonRow !== 'off') report.coverage.checked.push(`full-width inline buttons (${INLINE_BUTTON_ROW})`)
}
if (surfaceNesting !== 'off') {
  const found = surfaceNestingFindings(root, config, surfaceNesting)
  report.findings.push(...found)
  report.errors += found.filter((f) => f.severity === 'error').length
  report.warnings += found.filter((f) => f.severity === 'warning').length
  report.coverage.checked.push(`inverted or nested card surfaces (${SURFACE_NESTING})`)
}
if (screenFirst !== 'off') {
  const found = screenFirstFindings(root, config, screenFirst)
  report.findings.push(...found)
  report.errors += found.filter((f) => f.severity === 'error').length
  report.warnings += found.filter((f) => f.severity === 'warning').length
  report.coverage.checked.push(`screens loaded lazily or that wait for their data with nothing or a spinner (${SCREEN_FIRST})`)
}
if (config.rules['avoid-gradient'] !== 'off') {
  const found = dataGradientFindings(root, config, config.rules['avoid-gradient'])
  report.findings.push(...found)
  report.errors += found.filter((f) => f.severity === 'error').length
  report.warnings += found.filter((f) => f.severity === 'warning').length
}

// A bad root or overbroad ignore pattern must not produce a clean check.
if (report.files === 0) {
  const message = 'No eligible source files. Check the source folder, extensions and ignore patterns.'
  report.findings.push({ rule: 'no-source-files', severity: 'error', file: relative(process.cwd(), root) || '.', line: 1, column: 1, text: '', message })
  report.errors += 1
  report.coverage.checked = []
  report.coverage.notChecked.unshift(message)
}

if (flags.includes('--json')) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
else {
  // The form of zero-slop-design's own report, so a finding reads the same whichever rule found it.
  for (const f of report.findings) if (!f.known) process.stdout.write(`${f.file}:${f.line}:${f.column} ${f.severity} ${f.rule} ${JSON.stringify(f.text)}: ${f.message}\n`)
  process.stdout.write(`check-code: ${report.files} files, ${report.errors} errors, ${report.warnings} warnings, ${report.known} known\n`)
  for (const item of report.fixedKnown) process.stdout.write(`note: known defect no longer found: ${item.key}\n`)
  process.stdout.write(`Not checked: ${report.coverage.notChecked.join('; ')}\n`)
}
// Not `process.exit`: a long report written to a pipe is let out whole before the command ends.
process.exitCode = report.errors > 0 || report.warnings > 0 ? 1 : 0

/**
 * The classes and stylesheets an app wrote: a class given to an element or a component (`className=`, `class=`,
 * `titleClassName=`, `className:` in an object, `classList.add|toggle|replace(`, `setAttribute('class'`) in its sources,
 * and every stylesheet (`.css`, `.scss`, `.sass`, `.less`). The folders left out and the `ignore` globs are
 * zero-slop-design's (a copy of its walk: keep them in step when the tool is copied again). A line excepted with
 * `design-check-ignore(-next-line) own-class: <reason>` is passed over, and a stylesheet that holds that comment is too
 * (an exception with no reason is reported by zero-slop-design as `exception-reason`). The `known` list does not hold
 * this rule's findings.
 */
function walkSourceFiles(folder, settings, extensions) {
  const skip = new Set(['node_modules', '.git', '.next', '.nuxt', '.svelte-kit', '.turbo', '.vercel', 'dist', 'build', 'out', 'coverage', 'vendor', ...(settings.ignoreDirectories ?? [])])
  const ignored = (settings.ignore ?? []).map((glob) => new RegExp(`^${glob.split('**').map((part) => part.split('*').map((piece) => piece.replace(/[.+^${}()|[\]\\?]/g, '\\$&')).join('[^/]*')).join('.*')}$`))
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      const rel = relative(folder, path).split(sep).join('/')
      if (ignored.some((pattern) => pattern.test(rel))) continue
      if (entry.isDirectory()) {
        if (!skip.has(entry.name)) walk(path)
      } else if (entry.isFile() && extensions.has(extname(entry.name)) && statSync(path).size <= 1024 * 1024) files.push(rel)
    }
  }
  walk(folder)
  return files.sort()
}

function ownClassFindings(folder, settings, severity) {
  const STYLESHEET = new Set(['.css', '.scss', '.sass', '.less'])
  const files = walkSourceFiles(folder, settings, new Set([...settings.extensions, ...STYLESHEET]))
  // A class given by an attribute, a prop (`titleClassName`), an object key or a default (not `===`, not `data-class`),
  // by the class list, or by `setAttribute`.
  const CLASS = /(?<![\w$-])(?:class|className|[a-z]\w*ClassName)\s*(?:=(?!=)|\+=|:(?!:))|\bclassList\.(?:add|toggle|replace)\s*\(|\bsetAttribute\(\s*['"]class['"]/g
  const EXCEPTION = new RegExp(`design-check-ignore(-next-line)?\\s+${OWN_CLASS}\\s*:\\s*\\S`)
  const message = (what) => `${what}: an app that turned ${OWN_CLASS} on lays out with the toolkit's layout parts and writes no class or stylesheet of its own.`
  const out = []
  for (const file of files) {
    const text = readFileSync(join(folder, file), 'utf8')
    if (STYLESHEET.has(extname(file))) {
      if (!EXCEPTION.test(text)) out.push({ rule: OWN_CLASS, file, line: 1, column: 1, text: file, severity, message: message('A stylesheet of the app') })
      continue
    }
    const lines = text.split(/\r?\n/)
    lines.forEach((line, index) => {
      const above = index > 0 ? lines[index - 1].match(EXCEPTION) : null
      const here = line.match(EXCEPTION)
      if ((above && above[1]) || (here && !here[1])) return
      // The words of an exception (its reason may name a class) are not code.
      const code = line.replace(/design-check-ignore.*$/, '')
      for (const m of code.matchAll(CLASS)) out.push({ rule: OWN_CLASS, file, line: index + 1, column: m.index + 1, text: m[0].trim(), severity, message: message('A class written by the app') })
    })
  }
  return out
}

/**
 * Read each opening tag once. Check action wiring and explicit full-width inline buttons independently.
 * A reason on the opening line or the offending prop applies only to its named rule.
 */
function buttonFindings(folder, settings) {
  const JSX_EXT = new Set(['.tsx', '.jsx', '.js'].filter((ext) => settings.extensions.includes(ext)))
  const files = walkSourceFiles(folder, settings, JSX_EXT)
  const isExcepted = (lines, lineIndex, rule) => {
    const exception = new RegExp(`design-check-ignore(-next-line)?\\s+${rule}\\s*:\\s*\\S`)
    const above = lineIndex > 0 ? lines[lineIndex - 1].match(exception) : null
    const here = lines[lineIndex]?.match(exception) ?? null
    return Boolean((above && above[1]) || (here && !here[1]))
  }
  const lineStartsOf = (text) => {
    const starts = [0]
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1)
    return starts
  }
  const positionOf = (starts, offset) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= offset) lo = mid
      else hi = mid - 1
    }
    return { lineIndex: lo, line: lo + 1, column: offset - starts[lo] + 1 }
  }
  const skipQuoted = (text, start) => {
    const quote = text[start]
    let i = start + 1
    while (i < text.length) {
      if (text[i] === '\\') i += 2
      else if (text[i] === quote) return i + 1
      else i += 1
    }
    return i
  }
  const skipComment = (text, i) => {
    if (text[i] === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i + 2)
      return nl === -1 ? text.length : nl + 1
    }
    if (text[i] === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      return end === -1 ? text.length : end + 2
    }
    return i
  }
  const out = []
  for (const file of files) {
    const text = readFileSync(join(folder, file), 'utf8')
    if (!text.includes('<Button')) continue
    const lines = text.split(/\r?\n/)
    const starts = lineStartsOf(text)
    let i = 0
    while (i < text.length) {
      const afterComment = skipComment(text, i)
      if (afterComment !== i) {
        i = afterComment
        continue
      }
      if (text.startsWith('<Button', i) && /[\s/>]/.test(text[i + 7] ?? '')) {
        const tagStart = i
        i += 7
        let braceDepth = 0
        let paired = null
        let onClickOffset = -1
        let inline = false
        let fullWidthOffset = -1
        while (i < text.length) {
          const nextComment = skipComment(text, i)
          if (nextComment !== i) {
            i = nextComment
            continue
          }
          const ch = text[i]
          if (ch === '"' || ch === "'" || (braceDepth > 0 && ch === '`')) {
            i = skipQuoted(text, i)
            continue
          }
          if (ch === '{') {
            braceDepth += 1
            i += 1
            continue
          }
          if (ch === '}') {
            if (braceDepth > 0) braceDepth -= 1
            i += 1
            continue
          }
          if (braceDepth === 0) {
            if (ch === '>') {
              i += 1
              break
            }
            if (/\s/.test(text[i - 1] ?? '') && /[A-Za-z]/.test(ch)) {
              let end = i + 1
              while (end < text.length && /\w/.test(text[end])) end += 1
              const attr = text.slice(i, end)
              let eq = end
              while (eq < text.length && /\s/.test(text[eq])) eq += 1
              if (text[eq] === '=' && text[eq + 1] !== '=') {
                if (attr === 'command' || attr === 'onAction') paired ??= attr
                else if (attr === 'onClick') onClickOffset = i
                else if (attr === 'size' || attr === 'className') {
                  // Only compare literal JSX values. CSS, spreads and computed values belong to the page audit.
                  const raw = text.slice(eq + 1).trimStart()
                  const value = raw.match(/^(["'])(.*?)\1/s)?.[2] ?? raw.match(/^\{\s*(["'`])([^"'`]*?)\1\s*\}/)?.[2]
                  if (attr === 'size') inline = value === 'inline'
                  else if (value?.split(/\s+/).some(token => /^(?:[\w-]+:)*!?w-(?:full|\[100%\])!?$/.test(token))) {
                    fullWidthOffset = i
                  }
                } else if (attr === 'style' && /^\s*\{\s*\{[^{}]*?\b(?:width|inlineSize)\s*:\s*(['"])100%\1/.test(text.slice(eq + 1))) {
                  fullWidthOffset = i
                }
              }
              i = end
              continue
            }
          }
          i += 1
        }
        if (inlineButtonRow !== 'off' && inline && fullWidthOffset >= 0) {
          const open = positionOf(starts, tagStart)
          const width = positionOf(starts, fullWidthOffset)
          if (!isExcepted(lines, open.lineIndex, INLINE_BUTTON_ROW) && !isExcepted(lines, width.lineIndex, INLINE_BUTTON_ROW)) {
            out.push({
              rule: INLINE_BUTTON_ROW, file, line: width.line, column: width.column, severity: inlineButtonRow,
              text: 'Button size="inline" at full width',
              message: 'Inline buttons have no side padding. Use ItemRow for a list item, Disclosure for details, or a padded Button for a full-width action.',
            })
          }
        }
        if (commandWithOnClick !== 'off' && paired && onClickOffset >= 0) {
          const openPos = positionOf(starts, tagStart)
          const clickPos = positionOf(starts, onClickOffset)
          if (!isExcepted(lines, openPos.lineIndex, COMMAND_WITH_ONCLICK) && !isExcepted(lines, clickPos.lineIndex, COMMAND_WITH_ONCLICK)) {
            out.push({
              rule: COMMAND_WITH_ONCLICK,
              file,
              line: clickPos.line,
              column: clickPos.column,
              text: `${paired} + onClick`,
              severity: commandWithOnClick,
              message: `<Button> pairs \`${paired}\` with \`onClick\`: use \`${paired}\` alone so the interaction bridge, busy lock, keyboard pulse and undo stay single-sourced.`,
            })
          }
        }
        continue
      }
      i += 1
    }
  }
  return out
}

/**
 * Flags R4 surface-elevation mistakes in JSX: `<Card variant="quiet">` (grey sunken cards), `<Card>` nested inside
 * `<Card>`, and `bg-paper-2` sunken trays placed inside a raised `<Card>`.
 * Suppressed with `design-check-ignore(-next-line) surface-nesting: <reason>`.
 */
function surfaceNestingFindings(folder, settings, severity) {
  const JSX_EXT = new Set(['.tsx', '.jsx', '.js'].filter((ext) => settings.extensions.includes(ext)))
  const files = walkSourceFiles(folder, settings, JSX_EXT)
  const EXCEPTION = new RegExp(`design-check-ignore(-next-line)?\\s+${SURFACE_NESTING}\\s*:\\s*\\S`)
  const isExcepted = (lines, lineIndex) => {
    const above = lineIndex > 0 ? lines[lineIndex - 1].match(EXCEPTION) : null
    const here = lines[lineIndex]?.match(EXCEPTION) ?? null
    return Boolean((above && above[1]) || (here && !here[1]))
  }
  const lineStartsOf = (text) => {
    const starts = [0]
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1)
    return starts
  }
  const positionOf = (starts, offset) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= offset) lo = mid
      else hi = mid - 1
    }
    return { lineIndex: lo, line: lo + 1, column: offset - starts[lo] + 1 }
  }
  const skipQuoted = (text, start) => {
    const quote = text[start]
    let i = start + 1
    while (i < text.length) {
      if (text[i] === '\\') i += 2
      else if (text[i] === quote) return i + 1
      else i += 1
    }
    return i
  }
  const skipComment = (text, i) => {
    if (text[i] === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i + 2)
      return nl === -1 ? text.length : nl + 1
    }
    if (text[i] === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      return end === -1 ? text.length : end + 2
    }
    return i
  }
  const out = []
  for (const file of files) {
    const text = readFileSync(join(folder, file), 'utf8')
    if (!text.includes('<Card')) continue
    const lines = text.split(/\r?\n/)
    const starts = lineStartsOf(text)
    let cardDepth = 0
    let i = 0
    while (i < text.length) {
      const afterComment = skipComment(text, i)
      if (afterComment !== i) {
        i = afterComment
        continue
      }
      if (text.startsWith('</Card', i) && /[\s>]/.test(text[i + 6] ?? '')) {
        if (cardDepth > 0) cardDepth -= 1
        const close = text.indexOf('>', i + 6)
        i = close === -1 ? text.length : close + 1
        continue
      }
      if (text.startsWith('<Card', i) && /[\s/>]/.test(text[i + 5] ?? '')) {
        const tagStart = i
        i += 5
        let braceDepth = 0
        let selfClosing = false
        let quietOffset = -1
        while (i < text.length) {
          const nextComment = skipComment(text, i)
          if (nextComment !== i) {
            i = nextComment
            continue
          }
          const ch = text[i]
          if (ch === '"' || ch === "'" || (braceDepth > 0 && ch === '`')) {
            i = skipQuoted(text, i)
            continue
          }
          if (ch === '{') {
            braceDepth += 1
            i += 1
            continue
          }
          if (ch === '}') {
            if (braceDepth > 0) braceDepth -= 1
            i += 1
            continue
          }
          if (braceDepth === 0) {
            if (ch === '/' && text[i + 1] === '>') {
              selfClosing = true
              i += 2
              break
            }
            if (ch === '>') {
              i += 1
              break
            }
            if (/\s/.test(text[i - 1] ?? '') && text.startsWith('variant', i) && /[\s=]/.test(text[i + 7] ?? '')) {
              const tail = text.slice(i, i + 32)
              if (/^variant\s*=\s*(?:["']quiet["']|\{\s*["']quiet["']\s*\})/.test(tail)) quietOffset = i
            }
          }
          i += 1
        }
        const openPos = positionOf(starts, tagStart)
        if (quietOffset >= 0) {
          const quietPos = positionOf(starts, quietOffset)
          if (!isExcepted(lines, openPos.lineIndex) && !isExcepted(lines, quietPos.lineIndex)) {
            out.push({
              rule: SURFACE_NESTING,
              file,
              line: quietPos.line,
              column: quietPos.column,
              text: 'Card variant="quiet"',
              severity,
              message: '<Card variant="quiet"> creates a sunken grey box: Card is always a raised surface; separate groups with Column, Section or Separator instead (R4).',
            })
          }
        }
        if (cardDepth > 0 && !isExcepted(lines, openPos.lineIndex)) {
          out.push({
            rule: SURFACE_NESTING,
            file,
            line: openPos.line,
            column: openPos.column,
            text: '<Card> inside <Card>',
            severity,
            message: 'Nested <Card> inside another <Card>: keep one raised surface and separate regions with Column, Split or Separator (R4).',
          })
        }
        if (!selfClosing) cardDepth += 1
        continue
      }
      if (cardDepth > 0 && text.startsWith('<Metric', i) && /[\s/>]/.test(text[i + 7] ?? '')) {
        const tagStart = i
        i += 7
        let braceDepth = 0
        let quietOffset = -1
        while (i < text.length) {
          const nextComment = skipComment(text, i)
          if (nextComment !== i) {
            i = nextComment
            continue
          }
          const ch = text[i]
          if (ch === '"' || ch === "'" || (braceDepth > 0 && ch === '`')) {
            i = skipQuoted(text, i)
            continue
          }
          if (ch === '{') {
            braceDepth += 1
            i += 1
            continue
          }
          if (ch === '}') {
            if (braceDepth > 0) braceDepth -= 1
            i += 1
            continue
          }
          if (braceDepth === 0) {
            if (ch === '>') {
              i += 1
              break
            }
            if (/\s/.test(text[i - 1] ?? '') && text.startsWith('variant', i) && /[\s=]/.test(text[i + 7] ?? '')) {
              const tail = text.slice(i, i + 32)
              if (/^variant\s*=\s*(?:["']quiet["']|\{\s*["']quiet["']\s*\})/.test(tail)) quietOffset = i
            }
          }
          i += 1
        }
        if (quietOffset >= 0) {
          const openPos = positionOf(starts, tagStart)
          const quietPos = positionOf(starts, quietOffset)
          if (!isExcepted(lines, openPos.lineIndex) && !isExcepted(lines, quietPos.lineIndex)) {
            out.push({
              rule: SURFACE_NESTING,
              file,
              line: quietPos.line,
              column: quietPos.column,
              text: 'Metric variant="quiet" inside <Card>',
              severity,
              message: '<Metric variant="quiet"> inside a raised <Card> inverts surface elevation: keep KPI tiles outside Card or use a raised Metric directly on the page (R4).',
            })
          }
        }
        continue
      }
      if (cardDepth > 0 && text.startsWith('bg-paper-2', i) && !/[\w-]/.test(text[i - 1] ?? '') && !/[\w-]/.test(text[i + 10] ?? '')) {
        const pos = positionOf(starts, i)
        if (!isExcepted(lines, pos.lineIndex)) {
          out.push({
            rule: SURFACE_NESTING,
            file,
            line: pos.line,
            column: pos.column,
            text: 'bg-paper-2',
            severity,
            message: 'Sunken `bg-paper-2` inside a raised <Card> inverts surface elevation: keep the card surface clean and separate regions with space or Separator (R4).',
          })
        }
        i += 10
        continue
      }
      i += 1
    }
  }
  return out
}

/**
 * Flags `--data-gradient` outside data components (Progress, ProgressRing, Chart, Sparkline, Heatmap, Meter, Gauge)
 * and CSS rules targeting their slots: gradients are reserved for data marks (`kinetic` R2/Gradients) and never for
 * decorative cards, buttons or surfaces. Suppressed with `design-check-ignore(-next-line) avoid-gradient: <reason>`.
 */
function dataGradientFindings(folder, settings, severity) {
  const files = walkSourceFiles(folder, settings, new Set(settings.extensions))
  const DATA_FILE = /(?:^|\/)(?:progress|progress-ring|chart|sparkline|heatmap|meter|gauge)(?:\.[a-z]+)?$/i
  const DATA_SLOT = /\[data-slot="(?:progress-range|progress-ring-range|progress-segment|chart|sparkline|heatmap|meter|gauge)[^"]*"\]/
  const EXCEPTION = /design-check-ignore(-next-line)?\s+avoid-gradient\s*:\s*\S/
  const TOKEN = /--data-gradient\b/g
  const out = []
  for (const file of files) {
    if (DATA_FILE.test(file)) continue
    const text = readFileSync(join(folder, file), 'utf8')
    if (!text.includes('--data-gradient')) continue
    const isCss = extname(file) === '.css'
    const lines = text.split(/\r?\n/)
    let inDataRule = false
    lines.forEach((line, index) => {
      if (isCss && line.includes('{')) {
        inDataRule = DATA_SLOT.test(line) || (index > 0 && DATA_SLOT.test(lines[index - 1]))
      }
      const above = index > 0 ? lines[index - 1].match(EXCEPTION) : null
      const here = line.match(EXCEPTION)
      if (!((above && above[1]) || (here && !here[1])) && !(isCss && inDataRule)) {
        const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '')
        for (const m of code.matchAll(TOKEN)) {
          out.push({
            rule: 'avoid-gradient',
            file,
            line: index + 1,
            column: m.index + 1,
            text: '--data-gradient',
            severity,
            message: '`--data-gradient` is reserved for data parts (Progress, ProgressRing, Chart, Sparkline): never use gradients on cards, headers, buttons or surfaces.',
          })
        }
      }
      if (isCss && line.includes('}')) inDataRule = false
    })
  }
  return out
}

/**
 * What makes a change of place look like a web page loading (R15): `lazy(() => import(…))` (a screen whose code comes
 * after the tap), and a component that answers a pending load with nothing or with a spinner alone, by an early
 * `return` or a `return` that is only that choice. A condition counts when it names a load (`loading`, `pending`,
 * `fetching`, a `status` that is `'loading'`) or the absence of the data (`!data`, `!items`, `!rows`…). A `Loading` that
 * holds the `Skeleton` shapes of a region is the pattern, and is not reported; a `Loading` with no shapes is. A line excepted with
 * `design-check-ignore(-next-line) screen-first: <reason>` is passed over.
 */
function screenFirstFindings(folder, settings, severity) {
  const CODE = new Set(['.ts', '.tsx', '.js', '.jsx'].filter((ext) => settings.extensions.includes(ext)))
  const files = walkSourceFiles(folder, settings, CODE)
  const EXCEPTION = new RegExp(`design-check-ignore(-next-line)?\\s+${SCREEN_FIRST}\\s*:\\s*\\S`)
  const LAZY = /(?<![\w$.])(?:React\.)?lazy\s*\(\s*(?:async\s*)?\(\s*\)\s*=>\s*import\s*\(/g
  const WAITING = /\b(?:is)?(?:loading|pending|fetching)\b|\bstatus\s*===?\s*['"](?:loading|pending|idle)['"]|!\s*(?:\w+\.)?(?:data|items|rows|records|results|list|entries)\b/i
  // Nothing, a spinner, or a `Loading` with no shapes in it.
  const BLANK = String.raw`(?:null|<\s*Spinner\b[^>]*>|<\s*Loading\b[^>]*\/>)`
  const EARLY = new RegExp(String.raw`\bif\s*\(([^\n]*?)\)\s*\{?\s*return\s+\(?\s*${BLANK}`, 'g')
  const CHOICE = new RegExp(String.raw`\breturn\s+\(?\s*([^\n?]*?)\?\s*\(?\s*${BLANK}\s*\)?\s*:`, 'g')
  const out = []
  for (const file of files) {
    const text = readFileSync(join(folder, file), 'utf8')
    const lines = text.split(/\r?\n/)
    lines.forEach((line, index) => {
      const above = index > 0 ? lines[index - 1].match(EXCEPTION) : null
      const here = line.match(EXCEPTION)
      if ((above && above[1]) || (here && !here[1])) return
      for (const match of line.matchAll(LAZY)) {
        out.push({ rule: SCREEN_FIRST, file, line: index + 1, column: match.index + 1, text: match[0], severity, message: 'A part loaded with `lazy`: its code comes after the tap, so the place opens on an empty frame. Import the screen, and hold the screens in `Places`, which prepares each one before its first visit (R15).' })
      }
      for (const pattern of [EARLY, CHOICE]) {
        for (const match of line.matchAll(pattern)) {
          if (!WAITING.test(match[1])) continue
          out.push({ rule: SCREEN_FIRST, file, line: index + 1, column: match.index + 1, text: match[0].trim(), severity, message: 'The whole component waits for its data with nothing or a spinner: draw its structure at once (the head, the toolbar, the regions) and put a `Loading` of `Skeleton` shapes only where a value has not arrived, keeping what was there while it refreshes (R15).' })
        }
      }
    })
  }
  return out
}
