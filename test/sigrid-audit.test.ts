// @vitest-environment node
// `sigrid-audit`: unified adherence verifier combining `sigrid-check`, OKLCH seed contrast verification,
// scale/layout/RTL checks, and ADHD-first flow heuristics.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { root } from './helpers'

let app = ''
beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), 'sigrid-audit-'))
  mkdirSync(join(app, 'src'))
})
afterEach(() => rmSync(app, { recursive: true, force: true }))

const audit = (cwd: string, ...args: string[]) =>
  spawnSync(process.execPath, [`${root}bin/sigrid-audit.mjs`, ...args], { cwd, encoding: 'utf8' })

describe('sigrid-audit', () => {
  test('reports skipped class checks separately from the full-width button violation', () => {
    writeFileSync(join(app, 'src', 'Activity.tsx'), '<Button size="inline" className="w-full py-1">History</Button>')
    const run = audit(app, '--json')
    expect(run.status).toBe(1)
    expect(JSON.parse(run.stdout)).toMatchObject({
      source: { coverage: { disabled: ['own-class'] } },
      findings: [{ pillar: 'tokens', rule: 'inline-button-row', file: 'Activity.tsx' }],
    })
    writeFileSync(join(app, 'src', 'Activity.tsx'), '<ItemRow title="History" onClick={open} />')
    const clean = audit(app)
    expect(clean.status).toBe(0)
    expect(clean.stdout).toContain('Source rules off: own-class')
    expect(clean.stdout).toContain('keyboard focus')
  })

  test('distinguishes verified starter sources, an empty root and an unavailable requested browser check', () => {
    const empty = audit(app, '--json')
    expect(empty.status).toBe(1)
    expect(JSON.parse(empty.stdout)).toMatchObject({
      passed: false, files: 0, findings: [{ rule: 'no-source-files' }],
      scorecard: { tokens: { status: 'fail' }, 'layout-scale': { status: 'skipped' } },
    })
    writeFileSync(join(app, 'src', 'data.ts'), 'export const name = "Test"')
    const unavailable = audit(app, '--look', '--json')
    expect(unavailable.status).toBe(2)
    expect(JSON.parse(unavailable.stdout)).toMatchObject({
      passed: false, browser: null,
      scorecard: { 'browser-look': { status: 'skipped', note: expect.stringContaining('no page') } },
    })

    // --no-serve makes the configured start command irrelevant even if it is malformed.
    writeFileSync(join(app, 'sigrid-look.config.json'), JSON.stringify({
      pages: ['http://127.0.0.1:9/'], serve: ['npm', 'run', 'dev'], rules: { invalid: 'error' },
    }))
    const safe = audit(app, '--look', '--no-serve', '--json')
    expect(safe.status).toBe(2)
    expect(JSON.parse(safe.stdout).scorecard['browser-look'].note).toContain('no rule "invalid"')

    const starterDir = join(root, 'agents', 'starter')
    const run = audit(starterDir, '--json')
    expect(run.status, `${run.stdout}${run.stderr}`).toBe(0)
    const report = JSON.parse(run.stdout)
    expect(report.passed).toBe(true)
    expect(report.errors).toBe(0)
    expect(report.warnings).toBe(0)
    expect(report.scorecard['browser-look'].status).toBe('skipped')
    expect(report.browser).toBeNull()
    expect(report.source.coverage.checked).toContainEqual(expect.stringContaining('own-class'))
    expect(report.source.coverage.disabled).toEqual([])
    expect(report.scorecard.tokens.status).toBe('pass')
    expect(report.scorecard['theme-color'].status).toBe('pass')
    expect(report.scorecard['layout-scale'].status).toBe('pass')
    expect(report.scorecard['adhd-flows'].status).toBe('pass')
    expect(report.themesChecked.length).toBeGreaterThanOrEqual(1)
    expect(report.themesChecked[0].light.primaryRatio).toBeGreaterThanOrEqual(3)
    expect(report.themesChecked[0].dark.primaryRatio).toBeGreaterThanOrEqual(3)
  })

  test('detects violations across theme/OKLCH, scale/RTL, and ADHD pillars and respects design-check-ignore', () => {
    writeFileSync(
      join(app, 'src', 'look.ts'),
      [
        "import { colorPalette } from '@acaprino/sigrid'",
        '// design-check-ignore-next-line color-value: brand seed colour',
        "export const theme = colorPalette({ id: 'bad', label: 'Bad', color: '#00857a', harmony: 'broken' })",
        '',
      ].join('\n'),
    )
    writeFileSync(
      join(app, 'src', 'bad.css'),
      ':root { --color-primary: var(--other); height: 100vh; }\n',
    )
    writeFileSync(
      join(app, 'src', 'Screen.tsx'),
      [
        "import { Home } from 'lucide-react'",
        "import { Badge, Button, ToggleGroup, ToggleGroupItem } from '@acaprino/sigrid/primitives'",
        'export function Screen() {',
        '  const ask = () => window.confirm("Discard changes?")',
        '  const node = document.querySelector(\'[data-slot="button"]\')',
        '  return (',
        '    <div className="h-screen pl-4 rounded-2xl font-bold" data-primary-free="">',
        '      <Home />',
        '      <Badge tone="danger">3 overdue</Badge>',
        '      <Button onClick={ask}>{String(Boolean(node))}</Button>',
        '      <ToggleGroup value="1">',
        '        <ToggleGroupItem value="1">1</ToggleGroupItem>',
        '        <ToggleGroupItem value="2">2</ToggleGroupItem>',
        '        <ToggleGroupItem value="3">3</ToggleGroupItem>',
        '        <ToggleGroupItem value="4">4</ToggleGroupItem>',
        '        <ToggleGroupItem value="5">5</ToggleGroupItem>',
        '        <ToggleGroupItem value="6">6</ToggleGroupItem>',
        '      </ToggleGroup>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const run = audit(app, '--json')
    expect(run.status).toBe(1)
    const report = JSON.parse(run.stdout)
    const rules = new Set(report.findings.map((f: { rule: string }) => f.rule))
    expect(rules).toContain('theme-seed-contrast')
    expect(rules).toContain('token-override')
    expect(rules).toContain('external-icons')
    expect(rules).toContain('scale-class')
    expect(rules).toContain('viewport-height')
    expect(rules).toContain('physical-side')
    expect(rules).toContain('dom-slot-query')
    expect(rules).toContain('guard-escape')
    expect(rules).toContain('discard-modal')
    expect(rules).toContain('shame-red-overdue')
    expect(rules).toContain('choice-overload')

    // Inline ignore with reason suppresses a deliberate exception cleanly.
    writeFileSync(
      join(app, 'src', 'Screen.tsx'),
      [
        "import { Badge } from '@acaprino/sigrid/primitives'",
        'export const Screen = () => (',
        '  // design-check-ignore-next-line shame-red-overdue: quoting a literal status message from an external API',
        '  <Badge tone="danger">overdue</Badge>',
        ')',
        '',
      ].join('\n'),
    )
    writeFileSync(join(app, 'src', 'look.ts'), 'export const ok = true\n')
    writeFileSync(join(app, 'src', 'bad.css'), '/* empty */\n')
    const after = audit(app, '--json')
    expect(after.status, after.stdout).toBe(0)
  })

  test('validates extendTheme, defineTheme, and paletteDef calls including combined palette+color overrides', () => {
    writeFileSync(
      join(app, 'src', 'look.ts'),
      [
        "import { defineTheme, extendTheme, paletteDef } from '@acaprino/sigrid'",
        "export const first = extendTheme('ashfall', {",
        "  id: 'nested',",
        "  color: '#bad',",
        '})',
        'export const second = defineTheme({',
        "  id: 'custom',",
        "  look: { harmony: 'broken', radii: { md: 6 } },",
        "  color: '#00857a',",
        '})',
        "export const third = paletteDef('unknown-palette')",
        "export const fourth = paletteDef('redline', { harmony: 'nope' })",
        "export const fifth = extendTheme('dreamdiver', { palette: 'bad-pal', color: '#00857a' })",
        "export const validPal = paletteDef('cosmic-latte', { harmony: 'complementary' })",
        '',
      ].join('\n'),
    )
    const run = audit(app, '--json')
    expect(run.status).toBe(1)
    const report = JSON.parse(run.stdout)
    const seedFindings = report.findings.filter((f: { rule: string }) => f.rule === 'theme-seed-contrast')
    expect(seedFindings).toHaveLength(5)
    expect(seedFindings.map((f: { text: string }) => f.text)).toEqual([
      '#bad',
      'bad-pal',
      'broken',
      'unknown-palette',
      'nope',
    ])
    expect(report.themesChecked.some((t: { kind: string; palette?: string }) => t.kind === 'paletteDef' && t.palette === 'cosmic-latte')).toBe(true)
  })

  test('sigrid-colors rejects invalid --base hex and unknown flags with exit code 2', () => {
    const badBase = spawnSync(process.execPath, [`${root}bin/sigrid-colors.mjs`, '--base', 'not-a-hex'], { encoding: 'utf8' })
    expect(badBase.status).toBe(2)
    expect(badBase.stderr).toContain('invalid --base')

    const badFlag = spawnSync(process.execPath, [`${root}bin/sigrid-colors.mjs`, '#00857a', '--harmny', 'tetradic'], { encoding: 'utf8' })
    expect(badFlag.status).toBe(2)
    expect(badFlag.stderr).toContain('unknown option')
  })
})
