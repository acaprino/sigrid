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
const classed = 'export const B = () => <div className="flex gap-2">B</div>\n'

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

  // `avoid-gradient`: decorative gradients fail everywhere; `--data-gradient` passes only inside data parts or data-slot CSS rules.
  write('sigrid-check.config.json', JSON.stringify({ rules: { 'own-class': 'off' } }))
  write('src/B.tsx', 'export const B = () => null\n')
  write('src/C.tsx', 'export const C = () => null\n')
  write('src/Progress.tsx', 'export const P = () => <div style={{ background: "var(--data-gradient)" }} />\n')
  write('src/data.css', '[data-slot="progress-range"] {\n  background: var(--data-gradient);\n}\n')
  expect(check().status).toBe(0)
  write('src/Card.tsx', 'export const Bad = () => <div style={{ background: "var(--data-gradient)" }} />\n')
  write('src/Hero.tsx', 'export const H = () => <div className="bg-gradient-to-r" />\n')
  write('src/bad.css', '.card {\n  background: var(--data-gradient);\n}\n')
  const gradRun = check()
  expect(gradRun.status).toBe(1)
  expect(gradRun.stdout).toMatch(/Card\.tsx:1:\d+ error avoid-gradient "--data-gradient"/)
  expect(gradRun.stdout).toMatch(/Hero\.tsx:1:\d+ error avoid-gradient/)
  expect(gradRun.stdout).toMatch(/bad\.css:2:\d+ error avoid-gradient "--data-gradient"/)
  expect(gradRun.stdout).not.toMatch(/Progress\.tsx/)
  expect(gradRun.stdout).not.toMatch(/data\.css/)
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
})

describe('inline-button-row', () => {
  test('finds full rows even with own-class off and keeps inline text, cells and padded actions', () => {
    write('src/Activity.jsx', [
      '<Button size="inline" variant="ghost" className="w-full py-1" aria-expanded={open}>Recent activity</Button>',
      '<Button onClick={() => toggle("a > b")}',
      '  className={"py-1 sm:w-full"}',
      "  size={'inline'}>Details</Button>",
      '<Button size="inline" style={{ inlineSize: "100%" }}>More</Button>',
      '<Button className="max-w-full" size="inline">Read</Button>',
      '<Button size="sm" className="w-full">Save</Button>',
      '<td><Button size="inline" variant="ghost">Copy</Button></td>',
      '<Button size="inline" title="w-full"><span className="w-full">Name</span></Button>',
      '{/* <Button size="inline" className="w-full">Example</Button> */}',
      '<ButtonGroup className="w-full" size="inline" />',
      '// design-check-ignore-next-line inline-button-row: third-party table supplies its own highlight',
      '<Button className="w-full" size="inline">Cell action</Button>',
    ].join('\n'))
    const run = check('--json')
    expect(run.status).toBe(1)
    const report = JSON.parse(run.stdout)
    expect(report.coverage.disabled).toContain('own-class')
    expect(report.findings).toMatchObject([1, 3, 5].map(line => ({ line, rule: 'inline-button-row', severity: 'error' })))

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'inline-button-row': 'off' } }))
    expect(check().status).toBe(0)
    write('sigrid-check.config.json', JSON.stringify({ rules: { 'inline-button-row': 'warning', 'command-with-onclick': 'off' } }))
    expect(JSON.parse(check('--json').stdout)).toMatchObject({ warnings: 3, errors: 0 })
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
})

describe('screen-first', () => {
  test('on by default: flags a lazy screen and a component that waits with nothing or a spinner; a region of skeletons and an excepted line pass', () => {
    write(
      'src/Clean.tsx',
      [
        "import { Loading, Skeleton } from '@acaprino/sigrid/primitives'",
        'export function Runs({ rows, open }) {',
        '  if (!open) return null',
        '  if (!rows) return <Loading label="Loading the runs"><Skeleton line /></Loading>',
        '  return <ul />',
        '}',
        '// design-check-ignore-next-line screen-first: the editor weighs 2 MB and opens on demand',
        "const Editor = lazy(() => import('./Editor'))",
        '',
      ].join('\n'),
    )
    expect(check().status).toBe(0)

    write(
      'src/Waits.tsx',
      [
        "const Home = lazy(() => import('./Home'))",
        "const Two = React.lazy(async () => import('./Two'))",
        'export function List({ data, isLoading }) {',
        '  if (!data) return null',
        '  if (isLoading) return <Spinner size="lg" />',
        '  return isLoading ? <Loading label="Loading" /> : <ul />',
        '}',
        '',
      ].join('\n'),
    )
    const run = check()
    expect(run.status).toBe(1)
    for (const line of [1, 2, 4, 5, 6]) expect(run.stdout).toMatch(new RegExp(`Waits\\.tsx:${line}:\\d+ error screen-first`))
    expect(run.stdout).toMatch(/5 errors/)

    write('sigrid-check.config.json', JSON.stringify({ rules: { 'screen-first': 'off' } }))
    expect(check().status).toBe(0)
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
