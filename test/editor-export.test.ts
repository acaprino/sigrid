// @vitest-environment node
// The app editor of the showcase (showcase/editor) exports an app as source. That source has to be an app: here it is
// type-checked against the toolkit as it is now, for every app the editor starts from and for one that holds every
// component of its catalogue in every setting that changes what is printed. A prop of a part that is renamed, or a
// part that goes, fails here, before someone exports an app that does not compile.
// The source is made of the toolkit's parts and nothing else (AGENTS.md, «One look for every app»): no class, no
// inline style and no HTML element of its own, in the apps it exports and in the examples written from it for agents
// (`agents/examples`, scripts/agents.mjs), which `sigrid-check` with `own-class` on passes.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import ts from 'typescript'
import { expect, test } from 'vitest'
import { CATALOG, KINDS, type FieldSpec, type Kind, type Region } from '../showcase/editor/catalog'
import { appSource, exportFiles, zip } from '../showcase/editor/codegen'
import { isEl, isExpr } from '../showcase/editor/ir'
import { planOf } from '../showcase/editor/plan'
import { behaviourOf, readDials } from '../showcase/editor/dials'
import { ENTRY_NAMES } from '../showcase/editor/entries'
import { STARTERS, make, readApp, screen, type AppModel, type Node } from '../showcase/editor/model'
import { root } from './helpers'

/** Every component once for each word of each of its choices, with every other field as it starts. */
function variants(kind: Kind): Node[] {
  const out = [make(kind)]
  if (kind === 'GenerativeSurface') out.push(
    make(kind, { routes: [] }),
    make(kind, { showEvent: true, routes: [
      { intent: 'batch.approve', action: 'say', said: 'Done' },
      { intent: "batch's review", action: 'go:other' },
    ] }),
  )
  if (kind === 'Disclosure') out.push(make(kind, { label: 'Delivery', summary: 'Reception', collapseBelow: 440 }))
  if (kind === 'Setting') out.push(make(kind, { detailsLabel: 'Delivery', detailsBody: 'Local time zone' }))
  if (kind === 'Choice') out.push(make(kind, { options: [{ label: 'Desk', tags: 'Dense, Square, Dense' }] }))
  for (const [field, spec] of Object.entries(CATALOG[kind].fields) as [string, FieldSpec][]) {
    if (spec.kind === 'choice' || spec.kind === 'select') for (const [value] of spec.options) out.push(make(kind, { [field]: value }))
    if (spec.kind === 'toggle') out.push(make(kind, { [field]: true }), make(kind, { [field]: false }))
    if (spec.kind === 'action') for (const action of ['go:other', 'menu', 'details', 'show', 'say', 'job', 'none']) out.push(make(kind, { [field]: action, said: 'Done "now" & <here>' }))
    if (spec.kind === 'icon') out.push(make(kind, { [field]: 'none' }), make(kind, { [field]: 'archive' }))
  }
  return out
}
const into = (region: Region) => KINDS.filter((kind) => (CATALOG[kind].into as readonly Region[]).includes(region)).flatMap(variants)
const show = (nodes: Node[]) => nodes.map((node, at) => ({ ...node, props: { ...node.props, show: (['always', 'narrow', 'wide'] as const)[at % 3] } }))

/** An app that holds every component in every region that takes it. */
function everything(): AppModel {
  const group = (region: Region) => into(region).map((node) => (node.type === 'NavGroup' ? { ...node, props: { ...node.props, label: 'Group', items: into('group') } } : node))
  const content = into('content').map((node) => ('items' in node.props ? { ...node, props: { ...node.props, items: [make('Button'), make('Field')] } } : node))
  return {
    ...STARTERS[0]!.make(),
    name: 'Every "part" & more',
    start: 'all-of-it',
    settings: { frame: 'sheet', top: 'bar', barSize: 'compact', sidebar: 'always', sidebarSearch: true, account: 'Anna Greco', tabs: 'wide', bottom: 'narrow', foot: 'always' },
    shared: { bar: show(group('bar')), tabs: group('tabs'), nav: group('sidebar'), foot: show(group('footer')), bottom: group('bottom') },
    screens: [
      screen('All of it', 'all', { statusOn: true, statusItems: show(into('status')), details: 'on', actionsOn: true, content: show(content), detailsItems: content.slice(0, 12).map((node) => make(node.type as Kind, { ...node.props })), actions: show(into('actions')) }),
      screen('Other', 'archive', { pad: 'none', width: 'full', content: [make('Empty')] }),
    ],
  }
}

/**
 * The same app with the one top row of the sheet frame: every part of the bar but the app and the menu button goes to
 * the tools at the row's end, and the tabs hold every part they take (the document tabs among the views and the
 * buttons), each always, or only where the frame is narrow or wide.
 */
function everythingUnified(): AppModel {
  const app = everything()
  return { ...app, name: 'Every part, one row', settings: { ...app.settings, top: 'unified' }, shared: { ...app.shared, tabs: show(app.shared.tabs) } }
}

/**
 * Type-checks sources as files of a folder inside the repository, with `@acaprino/sigrid` read from `src`. The paths
 * are written with forward slashes, as TypeScript asks for them on every system (on Windows `join` gives backslashes,
 * and a file kept under one spelling is not found under the other).
 */
function check(files: Record<string, string>): string[] {
  const slashes = (path: string) => path.replace(/\\/g, '/')
  const base = slashes(root)
  const dir = slashes(join(root, '.export-check'))
  const names = Object.keys(files).map((file) => `${dir}/${file}`)
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    noUnusedLocals: true,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    types: [],
    baseUrl: root,
    paths: {
      '@acaprino/sigrid': ['src/index.ts'],
      '@acaprino/sigrid/primitives': ['src/primitives.ts'],
      '@acaprino/sigrid/components': ['src/components.ts'],
      '@acaprino/sigrid/layout': ['src/layout.ts'],
      '@acaprino/sigrid/generative': ['src/generative.ts'],
      '@acaprino/sigrid/generative/core': ['src/generative/core.ts'],
      '@acaprino/sigrid/assemblies': ['src/assemblies.ts'],
      '@acaprino/sigrid/code': ['src/code.ts'],
      '@acaprino/sigrid/reorder': ['src/reorder.ts'],
      '@acaprino/sigrid/widget-grid': ['src/widget-grid.ts'],
      '@acaprino/sigrid/icons-*': ['src/icons-*.ts'],
      '@acaprino/sigrid/emojis-*': ['src/emojis-*.ts'],
      '@acaprino/sigrid/icon-variants/*': ['src/icon-variants/*.ts'],
      '@acaprino/sigrid/tauri': ['tauri/index.ts'],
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
  const program = ts.createProgram(names.filter((file) => /\.tsx?$/.test(file)), options, host)
  // The unused names of the toolkit's own files are not this test's business: only the exported sources are read for them.
  return ts
    .getPreEmitDiagnostics(program)
    .filter((d) => !d.file || slashes(d.file.fileName).startsWith(dir))
    .map((d) => `${d.file ? `${slashes(d.file.fileName).replace(base, '')}:${d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1} ` : ''}${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
}

/**
 * An app with nothing but a bar and one screen (no details, no sidebar, no actions), whose buttons still ask for
 * each of them, and whose words hold what could end a comment, a string or a tag.
 */
function bare(): AppModel {
  const nasty = 'A "b" \'c\' \\ {d} <e> ${f} */ &amp;\rg\u2028h'
  const actions = ['details', 'show', 'menu', 'say', 'job', 'go:nowhere', 'none']
  return {
    ...STARTERS.find((starter) => starter.id === 'blank')!.make(),
    name: `Line one\nexport const injected = 1 //\u2028export const again = 2 //`,
    settings: { frame: 'line', top: 'bar', barSize: 'default', sidebar: 'off', sidebarSearch: false, account: nasty, tabs: 'off', bottom: 'off', foot: 'off' },
    shared: { bar: actions.map((action) => make('BarButton', { label: nasty, action, said: nasty })), tabs: [], nav: [], foot: [], bottom: [] },
    screens: [screen('One', 'all', { statusOn: true, statusItems: [make('FootText', { text: nasty })], content: [make('Heading', { text: nasty }), make('Text', { text: nasty }), make('Button', { label: nasty, action: 'details' }), make('Segment', { options: [{ label: 'A' }, { label: 'A' }, { label: 'A 2' }] })] })],
  }
}

test('the source of every app the editor starts from, and of every component, type-checks against the toolkit', () => {
  const themedBase = STARTERS[0]!.make()
  const themedApp: AppModel = {
    ...themedBase,
    name: 'Ashfall Studio',
    look: {
      ...themedBase.look,
      themePreset: 'ashfall',
      dials: { harmony: 'analogous', tints: { card: 'frosted', titleBar: 'primary' }, monoFont: 'geist-mono', heading: { font: 'archivo', weight: 700, stretch: '80%' }, numeric: { font: 'archivo', stretch: '108%' }, display: { size: 'poster', weight: 800, tracking: 'tight' } },
      colors: 'own',
      accent: '#00857a',
      page: '#eef2f6',
      font: 'plex',
      shape: 'round',
    },
  }
  const manual: AppModel = { ...themedBase, look: { ...themedBase.look, themePreset: null, dials: { ...themedApp.look.dials, look: { elevation: 'flat', typeScale: 'expressive' } } } }
  const custom = readApp({ ...manual, look: { ...manual.look, iconPack: 'coolicons', iconVariant: 'round-filled' } })!
  const omakaseApp = readApp({
    ...themedApp,
    look: {
      ...themedApp.look,
      iconPack: 'omakase',
      iconVariant: 'sharp-16-two-tone',
      iconSettings: { strokeWidth: 1.75, cap: 'square', secondaryOpacity: 0.45, secondaryTone: 'accent' },
    },
  })!
  expect(readApp({ ...manual, look: { ...manual.look, iconPack: 'lucide', iconVariant: 'round-filled' } })!.look.iconVariant).toBe('')
  const apps: Record<string, AppModel> = { custom, 'omakase-themed': omakaseApp, manual, everything: everything(), 'everything-unified': everythingUnified(), bare: bare(), 'ashfall-themed': themedApp, ...Object.fromEntries(STARTERS.map((starter) => [starter.id, starter.make()])) }
  const files: Record<string, string> = {}
  for (const [id, app] of Object.entries(apps)) {
    const made = exportFiles(app, { version: '0.0.0' })
    for (const file of made) if (/^src\/.*\.tsx?$/.test(file.path)) files[`${id}/${file.path}`] = file.text.replace("import './app.css'\n", '')
  }
  expect(files['everything/src/App.tsx']).toContain("tags: ['Dense', 'Square']")
  expect(files['manual/src/main.tsx']).toContain("applyDisplayType(root, { size: 'poster', weight: 800, tracking: 'tight' })")
  expect(files['manual/src/main.tsx']).toContain("applyThemeRegionTints(root, { card: 'frosted', titleBar: 'primary' })")
  expect(files['custom/src/main.tsx']).toContain("import { COOLICONS } from '@acaprino/sigrid/icon-variants/coolicons-round-filled'")
  expect(files['custom/src/main.tsx']).toContain('<IconProvider pack={COOLICONS}>')
  expect(files['omakase-themed/src/main.tsx']).toContain("import { OMAKASE_ICONS } from '@acaprino/sigrid/icon-variants/omakase-sharp-16-two-tone'")
  expect(files['omakase-themed/src/main.tsx']).toContain('<IconProvider pack={OMAKASE_ICONS}>')
  expect(files['omakase-themed/src/main.tsx']).toContain("iconSettings: { strokeWidth: 1.75, cap: 'square', secondaryOpacity: 0.45, secondaryTone: 'accent' }")
  const themedMain = files['ashfall-themed/src/main.tsx']!
  expect(themedMain).toContain("extendTheme('ashfall'")
  expect(themedMain).toContain("font: 'plex'")
  expect(themedMain).toContain("monoFont: 'geist-mono'")
  expect(themedMain).toContain("harmony: 'analogous'")
  expect(themedMain).toContain("stretch: '80%'")
  expect(themedMain).toContain("stretch: '108%'")
  expect(themedMain).toContain("look: { shape: 'round', radii: undefined }")
  expect(themedMain).toContain("import { LUCIDE_ICONS } from '@acaprino/sigrid/icons-lucide'")
  expect(themedMain).toContain('<IconProvider pack={LUCIDE_ICONS}>')
  // The starter (agents/starter, what `sigrid-new` writes) is an app too: its sources are held to the same.
  const starter = join(root, 'agents', 'starter', 'src')
  for (const name of readdirSync(starter)) if (/\.tsx?$/.test(name)) files[`starter/src/${name}`] = readFileSync(join(starter, name), 'utf8').replace("import './app.css'\n", '')
  // `EDITOR_EXPORT_OUT=dir npm test` writes the sources, to read them.
  const out = process.env['EDITOR_EXPORT_OUT']
  if (out) for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(out, file, '..'), { recursive: true })
    writeFileSync(join(out, file), text)
  }
  expect(check(files)).toEqual([])
  // Keep showcase/editor/entries.ts synchronized with every runtime value exported by the core level barrels.
  const missingEntries: string[] = []
  const barrelEntries: readonly [string, string][] = [
    ['@acaprino/sigrid', 'src/index.ts'],
    ['@acaprino/sigrid/primitives', 'src/primitives.ts'],
    ['@acaprino/sigrid/components', 'src/components.ts'],
    ['@acaprino/sigrid/layout', 'src/layout.ts'],
    ['@acaprino/sigrid/assemblies', 'src/assemblies.ts'],
    ['@acaprino/sigrid/code', 'src/code.ts'],
    ['@acaprino/sigrid/generative', 'src/generative.ts'],
    ['@acaprino/sigrid/generative/core', 'src/generative/core.ts'],
  ]
  for (const [entry, relFile] of barrelEntries) {
    const listed = new Set(ENTRY_NAMES[entry] ?? [])
    const sf = ts.createSourceFile(relFile, readFileSync(join(root, relFile), 'utf8'), ts.ScriptTarget.Latest, false)
    for (const stmt of sf.statements) {
      if (ts.isExportDeclaration(stmt) && !stmt.isTypeOnly && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
        for (const el of stmt.exportClause.elements) {
          if (!el.isTypeOnly && !listed.has(el.name.text)) missingEntries.push(`${entry}:${el.name.text}`)
        }
      }
    }
  }
  expect(missingEntries).toEqual([])
}, 120_000)

test('generative surfaces migrate saved intents and route each allowed event in preview and export', () => {
  const code = 'root = Column([Button("Save","save"), form])\nform = Form([], intent="send")'
  const legacy = { type: 'GenerativeSurface', props: { code, action: 'say', said: 'Saved' } }
  const app = readApp({ ...bare(), screens: [screen('One', 'all', { content: [legacy] })] })!
  const props = app.screens[0]!.content[0]!.props
  expect(props['routes']).toEqual(['save', 'send'].map(intent => ({ intent, action: 'say', said: 'Saved', confirm: '' })))
  props['routes'] = [
    { intent: 'save', action: 'say', said: 'Saved' },
    { intent: 'send', action: 'say', said: 'Sent', confirm: 'Send it?' },
  ]
  const surface = planOf(app).screens[0]!.content[0]
  if (!isEl(surface) || !isExpr(surface.props['onAction'])) throw new Error('Missing generated handler')
  const notices: string[] = []
  const handle = surface.props['onAction'].run({ say: (text: string) => notices.push(text) }) as (event: { intent: string }) => void
  for (const intent of ['send', 'unmapped', 'save']) handle({ intent })
  expect(notices).toEqual(['Sent', 'Saved'])
  expect(surface.props['actions']).toMatchObject({ $json: { save: {}, send: { confirm: { title: 'Send it?' } } } })
  expect(appSource(app)).toContain("if (event.intent === 'send') return say('Sent')")
})

test('the editor keeps rail search, count indicators and optional details independent through export', () => {
  const app = STARTERS.find(starter => starter.id === 'mail')!.make()
  const enabled = { ...app, settings: { ...app.settings, sidebarSearch: true, sidebarRailSearch: true } }
  const overrides = { rowActions: 'visible', summaryWhen: 'closed' }
  const look = { ...app.look, themePreset: 'ashfall', dials: { look: overrides } }
  const restored = readApp(JSON.parse(JSON.stringify({ ...enabled, look })))!
  expect(restored.look.dials?.look).toEqual(overrides)
  expect(behaviourOf({ ...restored.look.dials, look: { ...restored.look.dials?.look, material: 'glass' } })).toEqual({ look: overrides })
  expect(behaviourOf(readDials({ look: { rowActions: 'inherit', summaryWhen: 'inherit' } }))).toBeUndefined()
  const main = exportFiles(restored, { version: '0.0.0' }).find(file => file.path === 'src/main.tsx')!.text
  expect(main).toContain("rowActions: 'visible'")
  expect(main).toContain("summaryWhen: 'closed'")
  const source = appSource(restored)
  expect(source).toContain('search="adaptive"')
  expect(source).toContain('railIndicator')
  expect(source).toContain('Only messages in the inbox trigger a notification.')
  const basic = appSource({ ...app, settings: { ...app.settings, sidebarSearch: true } })
  const report = (rowActions?: string, summaryWhen?: string) => {
    const example = screen('Report', 'file', { content: [
      make('List', { copyTitle: true, rowActions }),
      make('Disclosure', { label: 'Delivery', summary: 'Monday', summaryWhen, items: [make('Text')] }),
    ] })
    const model = { ...app, shared: { ...app.shared, nav: [
      make('NavGroup', { label: 'Reports', railMenu: true, hideCurrent: true, items: [make('NavItem')] }),
    ] }, screens: [example], start: example.id }
    return appSource(readApp(JSON.parse(JSON.stringify(model)))!)
  }
  const inherited = report()
  expect(inherited).toContain('<CopyButton')
  expect(inherited).toContain('currentLabel={false}')
  expect(inherited).toContain('summary="Monday"')
  expect(inherited).not.toMatch(/contextualActions|summaryWhen/)
  const pinned = report('visible', 'always')
  expect(pinned).toContain('contextualActions={false}')
  expect(pinned).toContain('summaryWhen="always"')
  const compact = report('contextual', 'closed')
  expect(compact).toMatch(/contextualActions[ >\n]/)
  expect(compact).toContain('summaryWhen="closed"')
  expect(basic).not.toContain('search="adaptive"')
  expect(basic).toMatch(/<Sidebar[^>]+ search[ >\n]/)
})

test('a name with a line break stays inside its comment, and what is not a yes is a no', () => {
  const source = appSource(bare())
  // The name is the first line, a comment, and no line of the source starts with what the name tried to add.
  expect(source.split(/\r?\n|\u2028|\u2029/)[0]).toMatch(/^\/\/ Line one export const injected/)
  expect(source).not.toMatch(/^export const (injected|again)/m)
  const hostile = { ...bare(), look: { ...bare().look, animated: 'false}><script/><X animated={true' as unknown as boolean } }
  const main = exportFiles(hostile, { version: '0.0.0' }).find((file) => file.path === 'src/main.tsx')!.text
  expect(main).toContain('<MotionProvider animated={false}>')
  expect(main).not.toContain('<script')
  // With the built-in default, the entry file needs no separate pack.
  expect(main).not.toMatch(/IconPack|pack=/)
})

test('data of any origin is made into an app that draws: a look, a region and an id are checked', () => {
  const read = readApp({
    name: 'x',
    look: { scheme: 'auto', density: null, tone: 'loud', shape: 7, font: 'comic', icons: 'none', accent: 'red', page: 'javascript:1', animated: 'yes', colors: 'all' },
    screens: [
      {
        name: 'One',
        content: [
          // Parts of a bar: with no toolbar around them the page would not draw.
          { type: 'BarButton', props: {} },
          { type: 'BarSearch', props: {} },
          { type: 'ViewTabs', props: {} },
          // A name every object has is not a component.
          { type: 'constructor', props: {} },
          { type: 'toString', props: {} },
          { type: 'Button', props: { id: 'same' } },
          { type: 'Button', props: { id: 'same' } },
          { type: 'Stack', props: { id: 'same', items: [{ type: 'BarButton', props: {} }, { type: 'Text', props: { id: 'same' } }] } },
        ],
      },
    ],
  })!
  const start = STARTERS[0]!.make().look
  expect(read.look).toEqual({ ...start, scheme: 'light', colors: 'own', tone: start.tone, shape: start.shape, font: start.font, accent: start.accent, page: null, animated: false, accentAuto: start.accentAuto, density: read.look.density })
  expect(read.look.density.id).toBe('normal')
  const content = read.screens[0]!.content
  expect(content.map((node) => node.type)).toEqual(['Button', 'Button', 'Stack'])
  const inside = content[2]!.props['items'] as Node[]
  expect(inside.map((node) => node.type)).toEqual(['Text'])
  const ids = [...content, ...inside].map((node) => node.props['id'])
  expect(new Set(ids).size).toBe(ids.length)
  // Migrate the preset and keep the custom accent. The preset supplies its own icons.
  const kept = readApp({ name: 'x', look: { themePreset: 'corallo', scheme: 'dark', accent: '#4452C4', icons: 'emoji', animated: true }, screens: [{ name: 'One' }] })!
  expect(kept.look).toMatchObject({ themePreset: 'andante', scheme: 'dark', accent: '#4452C4', animated: true })
  expect(exportFiles(kept, { version: '0.0.0' }).find((file) => file.path === 'src/main.tsx')?.text).toContain("extendTheme('andante'")
  expect(kept.look).not.toHaveProperty('icons')
})

function checkExportZip() {
  const files = exportFiles(STARTERS[0]!.make(), { version: '1.2.3' })
  const bytes = zip(files, 'tasks')
  const view = new DataView(bytes.buffer)
  // The end record: the count of the entries, twice.
  expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50)
  expect(view.getUint16(bytes.length - 12, true)).toBe(files.length)
  // The first entry: its name and its text follow the 30 bytes of its header.
  expect(view.getUint32(0, true)).toBe(0x04034b50)
  const name = new TextDecoder().decode(bytes.subarray(30, 30 + view.getUint16(26, true)))
  expect(name).toBe(`tasks/${files[0]!.path}`)
  const text = new TextDecoder().decode(bytes.subarray(30 + name.length, 30 + name.length + view.getUint32(18, true)))
  expect(text).toBe(files[0]!.text)
  expect(files.find((file) => file.path === 'package.json')!.text).toContain('/v1.2.3/acaprino-sigrid-1.2.3.tgz')
}

test('an exported project passes the check it comes with, and shares the starter\'s project files', () => {
  checkExportZip()
  const dir = mkdtempSync(join(tmpdir(), 'sigrid-export-'))
  try {
    const themedStarter = STARTERS[0]!.make()
    const checkTargets: { id: string; model: AppModel }[] = [
      ...STARTERS.map((starter) => ({ id: starter.id, model: starter.make() })),
      {
        id: 'ashfall-themed',
        model: {
          ...themedStarter,
          name: 'Ashfall Studio',
          look: { ...themedStarter.look, themePreset: 'ashfall', colors: 'own', accent: '#00857a', page: '#eef2f6', font: 'plex', shape: 'round' },
        },
      },
    ]
    for (const { id: targetId, model } of checkTargets) {
      const files = exportFiles(model, { version: '0.0.0' })
      for (const file of files) {
        mkdirSync(dirname(join(dir, targetId, file.path)), { recursive: true })
        writeFileSync(join(dir, targetId, file.path), file.text)
      }
      // As an app runs it, from its own folder: its `sigrid-check.config.json` forbids every class of its own.
      const run = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, '--json'], { cwd: join(dir, targetId), encoding: 'utf8' })
      expect(run.status, `${targetId}: ${run.stdout}${run.stderr}`).toBe(0)
      expect(JSON.parse(run.stdout).coverage.checked.join(' ')).toContain('own-class')
      const scripts = JSON.parse(files.find((file) => file.path === 'package.json')!.text).scripts
      expect(scripts).toMatchObject({ check: 'sigrid-check', look: 'sigrid-look', audit: 'sigrid-audit' })
      // One stylesheet, one build and one check for every app, whichever way it was started.
      for (const same of ['src/app.css', 'vite.config.ts', 'tsconfig.json', 'sigrid-check.config.json']) {
        expect(files.find((file) => file.path === same)?.text, same).toBe(readFileSync(join(root, 'agents', 'starter', same), 'utf8').replace(/\r\n/g, '\n'))
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 60_000)
