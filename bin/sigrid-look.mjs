#!/usr/bin/env node
// `sigrid-look`: looks at the pages of an app as a browser draws them, against the rules of the design system
// (DESIGN.md). `sigrid-check` reads the sources and sees only values written by hand; this opens each page at the
// width of a phone and of a computer, in light and in dark, and measures what was computed: the sizes and weights of
// the text, the spaces, the corners, a value in a style attribute, the contrast of the text on what is behind it,
// text cut by its box or spilling out of its control, the room a finger has, two controls drawn over each other, a
// part that leaves the window, content cut by a box that hides what overflows it, and what the toolkit counts by
// itself in a page that is not a production build (two solid buttons in a region, a card inside a card). The
// measures are bin/page-audit.mjs.
// At each width it also moves between the places of the app (the navigation that marks the current one with
// `aria-current="page"`) and measures each change (R15, `auditPlaces`): an empty frame or a new document, a structure
// that arrives after 100ms, a shift when the data land, a place seen before that is built again or loses its scroll.
// It does NOT see: a screen behind an interaction (run `auditPage` from a Playwright test of the app for that), the
// states of a control, the accent where it does not belong, the hierarchy of the screen. Those are still looked at.
//   sigrid-look http://localhost:5173/                 that page, at 390px and 1440px, in light and in dark
//   sigrid-look URL URL --width 390 --scheme dark      several pages, the views named
//   sigrid-look --wait '[data-slot="app-shell"]'       waits for that part before it measures
//   sigrid-look --serve 'npm run dev'                   starts the app with that command, and stops it at the end
//   sigrid-look --json                                 the findings as JSON, for a tool
// It needs the app running: it starts it itself only with `--serve` (or `serve` in the config), where the first page
// does not answer yet, and stops what it started. The browser is Playwright's own where the project has it, or else the
// Chrome or the Edge of the machine; `--browser` (or SIGRID_LOOK_BROWSER) names another by its channel or by the path
// of its program. Only a machine with none of them is asked to install one (`npx playwright-core install chromium`).
// An app keeps its own choices in `sigrid-look.config.json` at the folder the command runs in: `pages` (the URLs, when
// none is named), `serve`, `widths`, `schemes`, `wait`, `rules` ({ "contrast": "off" | "warning" | "error" }) and `ignore`, a
// list of { "selector", "rule" (none: every rule), "reason" } for what is not the app's to mend (a map, a chart of a
// third party). An entry without its reason is refused.
// Exit code: 0 clean, 1 findings (including HTTP errors and empty views), 2 invalid setup or unavailable browser/server.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { RULES, auditPage, auditPlaces } from './page-audit.mjs'

const USE = `sigrid-look [URL ...] [--serve COMMAND | --no-serve] [--width 390,1440] [--scheme light,dark] [--wait SELECTOR] [--browser CHANNEL|PATH] [--json]
Looks at each page as drawn, against the rules of @acaprino/sigrid (DESIGN.md). The app must be running, or
--serve names the command that starts it. --no-serve disables the configured start command.
With no URL it takes \`pages\` of ./sigrid-look.config.json.`
const SEVERITIES = ['off', 'warning', 'error']
const stop = (message) => {
  console.error(`sigrid-look: ${message}`)
  process.exit(2)
}

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(USE)
  process.exit(0)
}
const VALUED = new Set(['--width', '--scheme', '--wait', '--browser', '--serve'])
const given = {}
const urls = []
let json = false
let noServe = false
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i]
  if (arg === '--json') json = true
  else if (arg === '--no-serve') noServe = true
  else if (VALUED.has(arg)) {
    if (!args[i + 1] || args[i + 1].startsWith('--')) stop(`${arg} needs a value\n${USE}`)
    given[arg] = args[(i += 1)]
  } else if (arg.startsWith('-')) stop(`unknown option ${arg}\n${USE}`)
  else urls.push(arg)
}

// The app's own choices, if it has any.
const ownPath = resolve('sigrid-look.config.json')
let own = {}
if (existsSync(ownPath)) {
  try {
    own = JSON.parse(readFileSync(ownPath, 'utf8'))
  } catch (error) {
    stop(`${ownPath} is not JSON: ${error.message}`)
  }
}
const pages = urls.length > 0 ? urls : Array.isArray(own.pages) ? own.pages : []
if (pages.length === 0) stop(`no page to look at: name a URL, or list \`pages\` in sigrid-look.config.json\n${USE}`)
for (const page of pages) {
  if (typeof page !== 'string' || !URL.canParse(page) || !/^(https?|file):$/.test(new URL(page).protocol)) stop(`not a URL: ${JSON.stringify(page)} (http://localhost:5173/ is one)`)
}
const widths = (given['--width'] ? given['--width'].split(',') : (own.widths ?? [390, 1440])).map(Number)
if (widths.length === 0 || widths.some((w) => !Number.isInteger(w) || w < 240 || w > 7680)) stop('a width is a whole number of pixels from 240 to 7680, as in --width 390,1440')
const schemes = given['--scheme'] ? given['--scheme'].split(',') : (own.schemes ?? ['light', 'dark'])
if (schemes.length === 0 || schemes.some((s) => s !== 'light' && s !== 'dark')) stop('a scheme is light or dark, as in --scheme light,dark')
const wait = given['--wait'] ?? own.wait
if (noServe && given['--serve'] !== undefined) stop('choose --serve or --no-serve')
const serve = noServe ? undefined : given['--serve'] ?? own.serve
if (serve !== undefined && (typeof serve !== 'string' || serve.trim() === '')) stop('`serve` is the command that starts the app, as in --serve "npm run dev"')
const rules = { ...Object.fromEntries(Object.keys(RULES).map((rule) => [rule, 'error'])), ...(own.rules ?? {}) }
for (const [rule, severity] of Object.entries(rules)) {
  if (!(rule in RULES)) stop(`no rule ${JSON.stringify(rule)}: the rules are ${Object.keys(RULES).join(', ')}`)
  if (!SEVERITIES.includes(severity)) stop(`the rule ${rule} is "off", "warning" or "error", not ${JSON.stringify(severity)}`)
}
if (Object.values(rules).every((severity) => severity === 'off')) stop('no browser rules enabled')
const ignore = own.ignore ?? []
if (!Array.isArray(ignore)) stop('`ignore` is a list of { "selector", "rule", "reason" }')
for (const entry of ignore) {
  if (!entry || typeof entry.selector !== 'string' || entry.selector.trim() === '') stop(`an entry of \`ignore\` names a selector: ${JSON.stringify(entry)}`)
  if (entry.rule !== undefined && !(entry.rule in RULES)) stop(`an entry of \`ignore\` names no rule ${JSON.stringify(entry.rule)}`)
  if (typeof entry.reason !== 'string' || entry.reason.trim() === '') stop(`an entry of \`ignore\` says why: ${JSON.stringify(entry.selector)} has no reason`)
}

// The driver (playwright-core) comes with the toolkit and brings no browser. The app's own Playwright is taken first
// where it has one, since its browser is then already on the machine.
async function driver() {
  for (const from of [join(process.cwd(), 'package.json'), import.meta.url]) {
    for (const name of ['playwright', 'playwright-core']) {
      try {
        const found = await import(pathToFileURL(createRequire(from).resolve(name)).href)
        const chromium = found.chromium ?? found.default?.chromium
        if (chromium) return chromium
      } catch {
        // Not here: the next place.
      }
    }
  }
  return stop('the toolkit was installed without its dependencies (playwright-core is missing): install the app again')
}
const chromium = await driver()
const wanted = given['--browser'] ?? process.env['SIGRID_LOOK_BROWSER']
// The browser named; with none, Playwright's own if it was ever installed here, then the Chrome or the Edge of the
// machine, so that the command asks for nothing where a person already browses.
const choices = wanted ? [/[\\/]/.test(wanted) ? { executablePath: wanted } : { channel: wanted }] : [{}, { channel: 'chrome' }, { channel: 'msedge' }, { channel: 'chromium' }]
let browser
let refusal = ''
for (const choice of choices) {
  try {
    browser = await chromium.launch(choice)
    break
  } catch (error) {
    refusal ||= String(error.message).split('\n')[0]
  }
}
if (!browser) stop(wanted ? `no browser ${JSON.stringify(wanted)}: ${refusal}` : 'no browser on this machine: neither Chrome nor Edge was found, and Playwright\'s own is not installed.\nInstall one with `npx playwright-core install chromium`, or name a browser by the path of its program: --browser /path/to/chrome')

// The app, started here where `serve` names its command and the first page does not answer yet. What is started is
// stopped when the command ends, however it ends; an app that was already running is left running.
const answers = async (url) => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2_000) })
    return true
  } catch {
    return false
  }
}
let stopApp = () => {}
if (serve && /^https?:/.test(pages[0]) && !(await answers(pages[0]))) {
  const windows = process.platform === 'win32'
  const app = spawn(serve, { shell: true, detached: !windows, stdio: ['ignore', 'pipe', 'pipe'] })
  let said = ''
  let ended = null
  const hear = (chunk) => (said = (said + chunk).slice(-2_000))
  app.stdout.on('data', hear)
  app.stderr.on('data', hear)
  app.on('exit', (code) => (ended = code ?? 1))
  stopApp = () => {
    if (ended !== null) return
    // The command and what it started (a shell, npm, the server): the whole group, or the tree on Windows.
    try {
      if (windows) spawnSync('taskkill', ['/pid', String(app.pid), '/T', '/F'])
      else process.kill(-app.pid, 'SIGTERM')
    } catch {
      // Already gone.
    }
  }
  process.on('exit', stopApp)
  const until = Date.now() + 90_000
  while (!(await answers(pages[0]))) {
    if (ended !== null) stop(`the command of \`serve\` ended (code ${ended}) before ${pages[0]} answered: ${JSON.stringify(serve)}\n${said.trim()}`)
    if (Date.now() > until) stop(`${pages[0]} did not answer within 90 seconds of ${JSON.stringify(serve)} (serve)\n${said.trim()}`)
    await new Promise((done) => setTimeout(done, 250))
  }
}

const PHONE = 600
const views = []
const found = new Map()
const notChecked = new Set()
const checked = new Set()
let incomplete = false

function record(url, view, finding) {
  const key = JSON.stringify([url, finding.rule, finding.where, finding.text, Boolean(finding.known)])
  const kept = found.get(key) ?? { ...finding, severity: rules[finding.rule] ?? 'error', page: url, views: [] }
  kept.views.push(view)
  found.set(key, kept)
}

try {
  for (const url of pages) {
    for (const width of widths) {
      for (const scheme of schemes) {
        // As narrow as a phone is a phone: a finger, and the sizes the toolkit gives a coarse pointer.
        const touch = width < PHONE
        const context = await browser.newContext({ viewport: { width, height: touch ? 844 : 900 }, hasTouch: touch, isMobile: touch, colorScheme: scheme, reducedMotion: 'reduce' })
        try {
          const page = await context.newPage()
          const view = `${width}px ${scheme}`
          const measured = { page: url, width, scheme, touch, elements: 0, checked: [] }
          views.push(measured)
          const rejectView = (rule, reason) => {
            measured.error = reason
            notChecked.add(`${url} (${view}): ${reason}`)
            record(url, view, { rule, where: 'document', text: reason, message: 'No usable page. Check the URL, app and readiness selector.' })
          }
          let response
          try {
            response = await page.goto(url, { waitUntil: 'load', timeout: 30_000 })
          } catch (error) {
            incomplete = true
            rejectView('page-load', String(error.message).split('\n')[0])
            continue
          }
          // Playwright resolves goto() even on a 404 or 500. Check it before waiting for a selector.
          if (response) measured.httpStatus = response.status()
          if (response && !response.ok()) {
            rejectView('http-status', `HTTP ${response.status()}`)
            continue
          }
          // A dev server keeps a connection open: wait for quiet, but not for ever.
          await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {})
          if (wait) {
            try {
              await page.waitForSelector(wait, { state: 'visible', timeout: 15_000 })
            } catch {
              incomplete = true
              rejectView('page-ready', `Timed out waiting for ${JSON.stringify(wait)}`)
              continue
            }
          }
          await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))))
          const report = await page.evaluate(auditPage, { rules, ignore, touch })
          measured.elements = report.elements
          if (report.elements === 0 || !report.checked.length) {
            rejectView('empty-page', report.elements === 0 ? 'No visible elements to measure.' : 'No applicable browser rules.')
            continue
          }
          measured.checked = report.checked
          if (report.theme) measured.theme = report.theme
          for (const rule of report.checked) checked.add(rule)
          for (const note of report.notChecked) notChecked.add(note)
          for (const finding of report.findings) record(url, view, finding)
          // The change of place (R15), once for each width: the scheme does not change how a place is drawn.
          if (scheme === schemes[0] && ['place-blank', 'place-late', 'place-shift', 'place-kept'].some((rule) => rules[rule] !== 'off')) {
            const moves = await page.evaluate(auditPlaces, { rules })
            for (const rule of moves.checked) {
              checked.add(rule)
              if (!measured.checked.includes(rule)) measured.checked.push(rule)
            }
            for (const note of moves.notChecked) notChecked.add(`${note} (${url}, ${width}px)`)
            for (const finding of moves.findings) record(url, view, finding)
          }
        } finally {
          await context.close()
        }
      }
    }
  }
} finally {
  await browser.close()
  stopApp()
}

// Seen in a view as narrow as a phone, `target-size` was measured: the note of the wider views does not hold.
if (checked.has('target-size')) for (const note of notChecked) if (note.startsWith('the room a finger has (target-size)')) notChecked.delete(note)
const order = Object.keys(RULES)
const findings = [...found.values()].sort((a, b) => pages.indexOf(a.page) - pages.indexOf(b.page) || order.indexOf(a.rule) - order.indexOf(b.rule) || a.where.localeCompare(b.where))
const counted = findings.filter((f) => !f.known)
const report = {
  pages: pages.length,
  incomplete,
  views,
  findings,
  errors: counted.filter((f) => f.severity === 'error').length,
  warnings: counted.filter((f) => f.severity === 'warning').length,
  known: findings.length - counted.length,
  coverage: {
    checked: order.filter((rule) => checked.has(rule)).map((rule) => `${RULES[rule]} (${rule})`),
    disabled: order.filter((rule) => rules[rule] === 'off'),
    notChecked: [...notChecked],
  },
}

if (json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
else {
  // The form of `sigrid-check`'s report, with the page and the part in the place of the file and the line.
  for (const f of counted) process.stdout.write(`${f.page} ${f.severity} ${f.rule} ${JSON.stringify(f.text)} at ${f.where} (${f.views.join('; ')}): ${f.message}\n`)
  process.stdout.write(`look: ${report.pages} pages, ${views.length} views, ${report.errors} errors, ${report.warnings} warnings, ${report.known} known\n`)
  process.stdout.write(`Not checked: ${report.coverage.notChecked.join('; ')}\n`)
}
// Not `process.exit`: a long report written to a pipe is let out whole before the command ends.
process.exitCode = incomplete ? 2 : report.errors > 0 || report.warnings > 0 ? 1 : 0
