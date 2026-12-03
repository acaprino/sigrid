// @vitest-environment node
// `sigrid-check`'s own rule, `own-class`: off by default; turned on by an app that writes no interface code of its own,
// it reports every class written by hand and every stylesheet of the app, with its place, and passes over a line
// excepted with its reason. The rules of zero-slop-design keep working beside it (test/agents.test.ts).
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { root } from './helpers'

let app = ''
beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), 'sigrid-own-class-'))
  mkdirSync(join(app, 'src'))
})
afterEach(() => rmSync(app, { recursive: true, force: true }))
const check = (...args: string[]) => spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, ...args], { cwd: app, encoding: 'utf8' })
const write = (file: string, text: string) => writeFileSync(join(app, file), text)
const on = (severity = 'error') => write('sigrid-check.config.json', JSON.stringify({ rules: { 'own-class': severity } }))

// An app laid out with the toolkit's parts, and one that writes a class, an HTML class and a stylesheet.
const clean = "import { Column, Text } from '@acaprino/sigrid/primitives'\nexport const A = () => <Column gap=\"sm\"><Text variant=\"muted\">Fine</Text></Column>\n"
const classed = 'export const B = () => <div className="flex gap-2">B</div>\n'

test('off by default: an app with classes and a stylesheet passes, as it did', () => {
  write('src/B.tsx', classed)
  write('src/b.css', '.b { gap: var(--spacing); }\n')
  const run = check()
  expect(run.stdout).not.toMatch(/own-class/)
  expect(run.status).toBe(0)
})

test('turned on, a class written by hand and a stylesheet of the app are findings with their place; the parts are not', () => {
  on()
  write('src/A.tsx', clean)
  write('src/B.tsx', classed)
  write('src/page.ts', "export const page = (el: HTMLElement) => { el.classList.add('open'); return '<p class=\"x\">p</p>' }\n")
  write('src/b.css', '.b { gap: var(--spacing); }\n')
  const run = check()
  expect(run.status).toBe(1)
  expect(run.stdout).toMatch(/B\.tsx:1:\d+ error own-class "className="/)
  expect(run.stdout).toMatch(/page\.ts:1:\d+ error own-class "classList\.add\("/)
  expect(run.stdout).toMatch(/page\.ts:1:\d+ error own-class "class="/)
  expect(run.stdout).toMatch(/b\.css:1:1 error own-class/)
  expect(run.stdout).not.toMatch(/A\.tsx/)
  expect(run.stdout).toMatch(/4 errors/)
})

test('with a reason a line is excepted, above it or on it; without one it is not', () => {
  on()
  write('src/B.tsx', `// design-check-ignore-next-line own-class: the canvas of a third-party chart asks for its class\n${classed}`)
  write('src/C.tsx', 'export const C = () => <div className="x">C</div> // design-check-ignore own-class: a third-party widget\n')
  expect(check().status).toBe(0)
  write('src/B.tsx', `// design-check-ignore-next-line own-class\n${classed}`)
  const run = check()
  expect(run.status).toBe(1)
  // Both: the exception without its reason, and the class it did not except.
  expect(run.stdout).toMatch(/exception-reason/)
  expect(run.stdout).toMatch(/B\.tsx:2:\d+ error own-class/)
})

test('a class given by a prop, an object or setAttribute is found; a comparison, a data attribute and the words of an exception are not', () => {
  on()
  write(
    'src/D.tsx',
    [
      'export const D = () => <Empty title="t" titleClassName="x" />',
      "export const props = { className: 'x' }",
      "export const set = (el: Element) => el.setAttribute('class', 'x')",
      "export const same = (el: Element) => el.className === 'x'",
      'export const E = () => <div data-class="x">E</div>',
      '// design-check-ignore-next-line own-class: the widget sets className= on its own root',
      'export const F = () => <Widget className="w" />',
      '',
    ].join('\n'),
  )
  const run = check()
  expect(run.stdout).toMatch(/D\.tsx:1:\d+ error own-class "titleClassName="/)
  expect(run.stdout).toMatch(/D\.tsx:2:\d+ error own-class "className:"/)
  expect(run.stdout).toMatch(/D\.tsx:3:\d+ error own-class/)
  expect(run.stdout).not.toMatch(/D\.tsx:[4-7]:/)
  expect(run.stdout).toMatch(/3 errors/)
})

test('every stylesheet is found, a .scss too; one that says why it stays is passed over', () => {
  on()
  write('src/a.scss', '.a { gap: var(--spacing); }\n')
  write('src/entry.css', '/* design-check-ignore own-class: the entry of the fonts, kept by the host */\n@import "x.css";\n')
  const run = check()
  expect(run.stdout).toMatch(/a\.scss:1:1 error own-class/)
  expect(run.stdout).not.toMatch(/entry\.css/)
})

test('as a warning it still fails the run, and the JSON report counts it', () => {
  on('warning')
  write('src/B.tsx', classed)
  const run = check('--json')
  expect(run.status).toBe(1)
  const report = JSON.parse(run.stdout) as { warnings: number; findings: { rule: string; severity: string; file: string }[]; coverage: { checked: string[] } }
  expect(report.warnings).toBe(1)
  expect(report.findings).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'own-class', severity: 'warning', file: 'B.tsx' })]))
  expect(report.coverage.checked.some((line) => line.includes('own-class'))).toBe(true)
})

test('a severity it does not know is refused before anything is checked', () => {
  on('loud')
  const run = check()
  expect(run.status).toBe(2)
  expect(run.stderr).toMatch(/own-class/)
})

describe('command-with-onclick', () => {
  test('on by default: flags Button pairing command or onAction with onClick (single-line and multi-line) and ignores clean or commented buttons', () => {
    write(
      'src/Clean.tsx',
      [
        "import { Button } from '@acaprino/sigrid/primitives'",
        'export const Clean = () => (',
        '  <div>',
        '    <Button command="item.archive">Archive</Button>',
        '    <Button onAction={() => {}}>Save</Button>',
        '    <Button onClick={() => {}}>Plain</Button>',
        '    {/* <Button command="x" onClick={() => {}} /> */}',
        '    // <Button command="y" onClick={() => {}} />',
        '    <ButtonGroup command="z" onClick={() => {}} />',
        '  </div>',
        ')',
        '',
      ].join('\n'),
    )
    expect(check().status).toBe(0)

    write(
      'src/Split.tsx',
      [
        "import { Button } from '@acaprino/sigrid/primitives'",
        'export const Split = () => (',
        '  <div>',
        "    <p>Don't lose sight of the tag after an apostrophe</p>",
        '    <Button command="item.archive" onClick={() => {}}>Archive</Button>',
        '    <Button',
        '      variant="destructive"',
        '      onAction={() => {}}',
        '      onClick={() => console.warn("a > b")}',
        '    >',
        '      Delete',
        '    </Button>',
        '  </div>',
        ')',
        '',
      ].join('\n'),
    )
    const run = check()
    expect(run.status).toBe(1)
    expect(run.stdout).toMatch(/Split\.tsx:5:\d+ error command-with-onclick "command \+ onClick"/)
    expect(run.stdout).toMatch(/Split\.tsx:9:\d+ error command-with-onclick "onAction \+ onClick"/)
    expect(run.stdout).not.toMatch(/Clean\.tsx/)
    expect(run.stdout).toMatch(/2 errors/)
  })

  test('respects design-check-ignore with a reason on the Button or onClick line, and rejects one without a reason', () => {
    write(
      'src/Excepted.tsx',
      [
        "import { Button } from '@acaprino/sigrid/primitives'",
        'export const Excepted = () => (',
        '  <div>',
        '    {/* design-check-ignore-next-line command-with-onclick: temporary telemetry bridge */}',
        '    <Button command="item.archive" onClick={() => {}}>Archive</Button>',
        '    <Button',
        '      onAction={() => {}}',
        '      // design-check-ignore-next-line command-with-onclick: tracks funnel before action',
        '      onClick={() => {}}',
        '    >Save</Button>',
        '  </div>',
        ')',
        '',
      ].join('\n'),
    )
    expect(check().status).toBe(0)

    write(
      'src/MissingReason.tsx',
      [
        '// design-check-ignore-next-line command-with-onclick',
        'export const X = () => <Button command="item.archive" onClick={() => {}}>Archive</Button>',
        '',
      ].join('\n'),
    )
    const run = check()
    expect(run.status).toBe(1)
    expect(run.stdout).toMatch(/exception-reason/)
    expect(run.stdout).toMatch(/MissingReason\.tsx:2:\d+ error command-with-onclick/)
  })

  test('can be turned off, lowered to warning, or rejected on unknown severity via sigrid-check.config.json', () => {
    write('src/Split.tsx', 'export const S = () => <Button command="a" onClick={() => {}}>A</Button>\n')

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'command-with-onclick': 'off' } }))
    expect(check().status).toBe(0)

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'command-with-onclick': 'warning' } }))
    const warn = check('--json')
    expect(warn.status).toBe(1)
    const report = JSON.parse(warn.stdout) as { warnings: number; findings: { rule: string; severity: string }[]; coverage: { checked: string[] } }
    expect(report.warnings).toBe(1)
    expect(report.findings).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'command-with-onclick', severity: 'warning' })]))
    expect(report.coverage.checked.some((line) => line.includes('command-with-onclick'))).toBe(true)

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'command-with-onclick': 'loud' } }))
    const bad = check()
    expect(bad.status).toBe(2)
    expect(bad.stderr).toMatch(/command-with-onclick/)
  })
})

describe('surface-nesting', () => {
  test('on by default: flags Card variant="quiet", nested Card inside Card, and bg-paper-2 inside Card; allows clean Card and bg-paper-2 outside Card', () => {
    write(
      'src/Clean.tsx',
      [
        "import { Card, Column, Text } from '@acaprino/sigrid/primitives'",
        'export const Clean = () => (',
        '  <div className="bg-paper-2">',
        '    <Card pad="lg"><Column><Text>Crisp surface</Text></Column></Card>',
        '    {/* <Card variant="quiet">ignored comment</Card> */}',
        '  </div>',
        ')',
        '',
      ].join('\n'),
    )
    expect(check().status).toBe(0)

    write(
      'src/BadSurfaces.tsx',
      [
        "import { Card } from '@acaprino/sigrid/primitives'",
        "import { Metric } from '@acaprino/sigrid/components'",
        'export const Bad = () => (',
        '  <div>',
        '    <Card variant="quiet">Grey box</Card>',
        '    <Card>',
        '      <div className="rounded-md bg-paper-2 p-4">Inverted slab</div>',
        '      <Metric label="Latency" value="12 ms" variant="quiet" />',
        '      <Card pad="sm">Stacked card</Card>',
        '    </Card>',
        '  </div>',
        ')',
        '',
      ].join('\n'),
    )
    const run = check()
    expect(run.status).toBe(1)
    expect(run.stdout).toMatch(/BadSurfaces\.tsx:5:\d+ error surface-nesting "Card variant=\\"quiet\\""/)
    expect(run.stdout).toMatch(/BadSurfaces\.tsx:7:\d+ error surface-nesting "bg-paper-2"/)
    expect(run.stdout).toMatch(/BadSurfaces\.tsx:8:\d+ error surface-nesting "Metric variant=\\"quiet\\" inside <Card>"/)
    expect(run.stdout).toMatch(/BadSurfaces\.tsx:9:\d+ error surface-nesting "<Card> inside <Card>"/)
    expect(run.stdout).toMatch(/4 errors/)
  })

  test('respects design-check-ignore with a reason and can be configured via sigrid-check.config.json', () => {
    write(
      'src/Excepted.tsx',
      [
        "import { Card } from '@acaprino/sigrid/primitives'",
        'export const Excepted = () => (',
        '  <Card>',
        '    {/* design-check-ignore-next-line surface-nesting: deliberate comparison sample */}',
        '    <div className="bg-paper-2">Sample</div>',
        '  </Card>',
        ')',
        '',
      ].join('\n'),
    )
    expect(check().status).toBe(0)

    write('src/Bad.tsx', 'export const B = () => <Card><Card>Nested</Card></Card>\n')
    write('sigrid-check.config.json', JSON.stringify({ rules: { 'surface-nesting': 'off' } }))
    expect(check().status).toBe(0)

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'surface-nesting': 'warning' } }))
    const warn = check('--json')
    expect(warn.status).toBe(1)
    const report = JSON.parse(warn.stdout) as { warnings: number; findings: { rule: string; severity: string }[] }
    expect(report.warnings).toBe(1)
    expect(report.findings).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'surface-nesting', severity: 'warning' })]))
  })
})

describe('SigridCommands and SigridCues module augmentation', () => {
  function typecheckVirtual(files: Record<string, string>): string[] {
    const slashes = (path: string) => path.replace(/\\/g, '/')
    const dir = slashes(join(root, '.augment-check'))
    const names = Object.keys(files).map((file) => `${dir}/${file}`)
    const options: ts.CompilerOptions = {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
      types: [],
      baseUrl: root,
      paths: {
        '@acaprino/sigrid': ['src/index.ts'],
        '@acaprino/sigrid/primitives': ['src/primitives.ts'],
        '@acaprino/sigrid/assemblies': ['src/assemblies.ts'],
      },
    }
    const host = ts.createCompilerHost(options)
    const read = host.readFile.bind(host)
    const exists = host.fileExists.bind(host)
    const virtual = new Map(Object.entries(files).map(([file, text]) => [`${dir}/${file}`, text]))
    host.readFile = (file) => virtual.get(slashes(file)) ?? read(file)
    host.fileExists = (file) => virtual.has(slashes(file)) || exists(file)
    const folder = host.directoryExists?.bind(host)
    host.directoryExists = (path) => slashes(path).startsWith(dir) || (folder ? folder(path) : true)
    const program = ts.createProgram(names, options, host)
    return ts
      .getPreEmitDiagnostics(program)
      .filter((d) => !d.file || slashes(d.file.fileName).startsWith(dir))
      .map((d) => `${d.file ? `${slashes(d.file.fileName).replace(`${dir}/`, '')}:${d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1} ` : ''}TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
  }

  test('accepts any string when unaugmented, and enforces augmented keys (plus built-in sigrid.* ids) while rejecting typos', () => {
    const unaugmented = typecheckVirtual({
      'app.tsx': [
        "import { useInteraction, useInteractionCue } from '@acaprino/sigrid'",
        "import { Button, Count } from '@acaprino/sigrid/primitives'",
        "import { KeyHints, PALETTE_COMMAND, useCommand } from '@acaprino/sigrid/assemblies'",
        'export function App() {',
        "  const { cue } = useInteraction()",
        "  useInteractionCue('any-cue', () => {})",
        "  useCommand({ id: 'anything.goes', cue: 'any-cue', label: 'Go', run: () => cue('any-cue') })",
        '  return (<><Button command="anything.goes" cue="any-cue" /><Count value={1} cue="any-cue" /><KeyHints ids={[PALETTE_COMMAND, "anything.goes"]} /></>)',
        '}',
      ].join('\n'),
    })
    expect(unaugmented).toEqual([])

    const augmented = typecheckVirtual({
      'sigrid.d.ts': [
        "declare module '@acaprino/sigrid' {",
        '  interface SigridCommands {',
        "    'item.archive': true",
        '  }',
        '  interface SigridCues {',
        "    'archive-count': true",
        '  }',
        '}',
        'export {}',
      ].join('\n'),
      'valid.tsx': [
        "import { useInteraction, useInteractionCue } from '@acaprino/sigrid'",
        "import { Button, Count } from '@acaprino/sigrid/primitives'",
        "import { KeyHints, PALETTE_COMMAND, UNDO_COMMAND, useCommand } from '@acaprino/sigrid/assemblies'",
        'export function Valid() {',
        '  const { cue } = useInteraction()',
        "  useInteractionCue('archive-count', () => {})",
        "  useCommand({ id: 'item.archive', cue: 'archive-count', label: 'Archive', run: () => cue('archive-count') })",
        '  return (<><Button command="item.archive" cue="archive-count" /><Count value={1} cue="archive-count" /><KeyHints ids={[PALETTE_COMMAND, UNDO_COMMAND, "item.archive"]} /></>)',
        '}',
      ].join('\n'),
      'invalid.tsx': [
        "import { useInteraction, useInteractionCue } from '@acaprino/sigrid'",
        "import { Button, Count } from '@acaprino/sigrid/primitives'",
        "import { useCommand } from '@acaprino/sigrid/assemblies'",
        'export function Invalid() {',
        '  const { cue } = useInteraction()',
        "  useInteractionCue('wrong-cue', () => {})",
        "  useCommand({ id: 'item.typo', cue: 'wrong-cue', label: 'Bad', run: () => cue('wrong-cue') })",
        '  return (<><Button command="item.typo" /><Count value={1} cue="wrong-cue" /></>)',
        '}',
      ].join('\n'),
    })
    expect(augmented.filter((line) => line.startsWith('valid.tsx:'))).toEqual([])
    const invalidErrors = augmented.filter((line) => line.startsWith('invalid.tsx:'))
    expect(invalidErrors.length).toBeGreaterThanOrEqual(5)
    expect(invalidErrors.some((line) => line.includes('item.typo'))).toBe(true)
    expect(invalidErrors.some((line) => line.includes('wrong-cue'))).toBe(true)
  }, 60_000)
})
