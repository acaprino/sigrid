#!/usr/bin/env node
// `sigrid-look`: looks at the pages of an app as a browser draws them, against the rules of the design system
// (DESIGN.md). `sigrid-check` reads the sources and sees only values written by hand; this opens each page at the
// width of a phone and of a computer, in light and in dark, and measures what was computed: the sizes and weights of
// the text, the spaces, the corners, a value in a style attribute, the contrast of the text on what is behind it,
// the room a finger has, a part that leaves the window, and what the toolkit counts by itself in a page that is not
// a production build (two solid buttons in a region, a card inside a card). The measures are bin/page-audit.mjs.
// It does NOT see: a screen behind an interaction (run `auditPage` from a Playwright test of the app for that), the
// states of a control, the accent where it does not belong, the hierarchy of the screen. Those are still looked at.
//   sigrid-look http://localhost:5173/                 that page, at 390px and 1440px, in light and in dark
//   sigrid-look URL URL --width 390 --scheme dark      several pages, the views named
//   sigrid-look --wait '[data-slot="app-shell"]'       waits for that part before it measures
//   sigrid-look --json                                 the findings as JSON, for a tool
// It needs Playwright in the app (`npm i -D playwright`, then `npx playwright install chromium`) and the app running;
// it starts neither. `--browser chrome` (or SIGRID_LOOK_BROWSER) takes a browser of the machine by its channel, or by
// the path of its program.
// An app keeps its own choices in `sigrid-look.config.json` at the folder the command runs in: `pages` (the URLs, when
// none is named), `widths`, `schemes`, `wait`, `rules` ({ "contrast": "off" | "warning" | "error" }) and `ignore`, a
// list of { "selector", "rule" (none: every rule), "reason" } for what is not the app's to mend (a map, a chart of a
// third party). An entry without its reason is refused.
// Exit code: 0 clean, 1 findings, 2 a wrong argument, no Playwright, no browser, or a page that does not answer.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { RULES, auditPage } from './page-audit.mjs'

const USE = `sigrid-look [URL ...] [--width 390,1440] [--scheme light,dark] [--wait SELECTOR] [--browser CHANNEL|PATH] [--json]
Looks at each page as drawn, against the rules of @acaprino/sigrid (DESIGN.md). The app must be running.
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
const VALUED = new Set(['--width', '--scheme', '--wait', '--browser'])
const given = {}
const urls = []
let json = false
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i]
  if (arg === '--json') json = true
  else if (VALUED.has(arg)) {
    if (args[i + 1] === undefined) stop(`${arg} needs a value\n${USE}`)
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
const rules = { ...Object.fromEntries(Object.keys(RULES).map((rule) => [rule, 'error'])), ...(own.rules ?? {}) }
for (const [rule, severity] of Object.entries(rules)) {
  if (!(rule in RULES)) stop(`no rule ${JSON.stringify(rule)}: the rules are ${Object.keys(RULES).join(', ')}`)
  if (!SEVERITIES.includes(severity)) stop(`the rule ${rule} is "off", "warning" or "error", not ${JSON.stringify(severity)}`)
}
const ignore = own.ignore ?? []
if (!Array.isArray(ignore)) stop('`ignore` is a list of { "selector", "rule", "reason" }')
for (const entry of ignore) {
  if (!entry || typeof entry.selector !== 'string' || entry.selector.trim() === '') stop(`an entry of \`ignore\` names a selector: ${JSON.stringify(entry)}`)
  if (entry.rule !== undefined && !(entry.rule in RULES)) stop(`an entry of \`ignore\` names no rule ${JSON.stringify(entry.rule)}`)
  if (typeof entry.reason !== 'string' || entry.reason.trim() === '') stop(`an entry of \`ignore\` says why: ${JSON.stringify(entry.selector)} has no reason`)
}

// Playwright is the app's own (the toolkit does not bring a browser to every app that depends on it); in the
// toolkit's repository it is the toolkit's.
async function playwright() {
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
  return stop('Playwright is not installed in this project: `npm i -D playwright`, then `npx playwright install chromium`')
}
const chromium = await playwright()
const wanted = given['--browser'] ?? process.env['SIGRID_LOOK_BROWSER']
let browser
try {
  browser = await chromium.launch(wanted ? (/[\\/]/.test(wanted) ? { executablePath: wanted } : { channel: wanted }) : {})
} catch (error) {
  stop(`no browser to look with: ${String(error.message).split('\n')[0]}\nInstall Playwright's (\`npx playwright install chromium\`) or name one of the machine: --browser chrome`)
}

const PHONE = 600
const views = []
const found = new Map()
const notChecked = new Set()
try {
  for (const url of pages) {
    for (const width of widths) {
      for (const scheme of schemes) {
        // As narrow as a phone is a phone: a finger, and the sizes the toolkit gives a coarse pointer.
        const touch = width < PHONE
        const context = await browser.newContext({ viewport: { width, height: touch ? 844 : 900 }, hasTouch: touch, isMobile: touch, colorScheme: scheme, reducedMotion: 'reduce' })
        try {
          const page = await context.newPage()
          try {
            await page.goto(url, { waitUntil: 'load', timeout: 30_000 })
          } catch (error) {
            stop(`${url} does not answer: ${String(error.message).split('\n')[0]}\nThe app must be running: this command starts nothing.`)
          }
          // A dev server keeps a connection open: wait for quiet, but not for ever.
          await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {})
          if (wait) {
            try {
              await page.waitForSelector(wait, { state: 'visible', timeout: 15_000 })
            } catch {
              stop(`${url} never showed ${JSON.stringify(wait)} (--wait) at ${width}px, ${scheme}`)
            }
          }
          await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))))
          const report = await page.evaluate(auditPage, { rules, ignore, touch })
          const view = `${width}px ${scheme}`
          views.push({ page: url, width, scheme, touch, elements: report.elements })
          for (const note of report.notChecked) notChecked.add(note)
          for (const finding of report.findings) {
            const key = `${url}|${finding.rule}|${finding.where}|${finding.text}`
            const kept = found.get(key) ?? { ...finding, severity: rules[finding.rule], page: url, views: [] }
            kept.views.push(view)
            found.set(key, kept)
          }
        } finally {
          await context.close()
        }
      }
    }
  }
} finally {
  await browser.close()
}

// Seen in a view as narrow as a phone, `target-size` was measured: the note of the wider views does not hold.
if (views.some((view) => view.touch)) for (const note of notChecked) if (note.includes('target-size')) notChecked.delete(note)
const order = Object.keys(RULES)
const findings = [...found.values()].sort((a, b) => pages.indexOf(a.page) - pages.indexOf(b.page) || order.indexOf(a.rule) - order.indexOf(b.rule) || a.where.localeCompare(b.where))
const counted = findings.filter((f) => !f.known)
const report = {
  pages: pages.length,
  views,
  findings,
  errors: counted.filter((f) => f.severity === 'error').length,
  warnings: counted.filter((f) => f.severity === 'warning').length,
  known: findings.length - counted.length,
  coverage: { checked: order.filter((rule) => rules[rule] !== 'off').map((rule) => `${RULES[rule]} (${rule})`), notChecked: [...notChecked] },
}

if (json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
else {
  // The form of `sigrid-check`'s report, with the page and the part in the place of the file and the line.
  for (const f of counted) process.stdout.write(`${f.page} ${f.severity} ${f.rule} ${JSON.stringify(f.text)} at ${f.where} (${f.views.join('; ')}): ${f.message}\n`)
  process.stdout.write(`look: ${report.pages} pages, ${views.length} views, ${report.errors} errors, ${report.warnings} warnings, ${report.known} known\n`)
  process.stdout.write(`Not checked: ${report.coverage.notChecked.join('; ')}\n`)
}
// Not `process.exit`: a long report written to a pipe is let out whole before the command ends.
process.exitCode = report.errors > 0 || report.warnings > 0 ? 1 : 0
