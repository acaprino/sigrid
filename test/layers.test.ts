// @vitest-environment node
// The layers of the source, read from the imports of every file. Below everything, `src/lib` and `src/internal`
// (helpers: classes, focus, motion, overlays, the portal container) import nothing that draws. Then the levels, each
// a folder and an entry of the package, each on the ones before it: the primitives (`src/primitives`), the components
// (`src/components`), the frame of an app (`src/layout`) and the assemblies (`src/assemblies`). A level never imports
// from one after it. And the entries of the levels stay light: what they reach by static imports takes nothing of the
// libraries that have entries of their own (the table, the long list, the order by hand, the rich text, the graph, the
// terminal, the dock, the code view, the map), of the packed figures of `BodyProgress`, or
// of Motion, which loads only when an app turns animations on.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { describe, expect, test } from 'vitest'
import { root, walk } from './helpers'

const src = join(root, 'src')

const rel = (file: string) => relative(root, file).replaceAll('\\', '/')

type Import = { specifier: string; typeOnly: boolean }

/** The `import … from` and `export … from` of a file (a dynamic `import()` is not among them: it loads later). */
function importsOf(file: string): Import[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, false)
  const found: Import[] = []
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      found.push({ specifier: statement.moduleSpecifier.text, typeOnly: statement.importClause?.isTypeOnly ?? false })
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) {
      found.push({ specifier: statement.moduleSpecifier.text, typeOnly: statement.isTypeOnly })
    }
  }
  return found
}

/** The file a relative specifier names, or null for a package. */
function target(from: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null
  const base = resolve(dirname(from), specifier.replace(/\?inline$/, ''))
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  throw new Error(`${rel(from)}: cannot resolve ${specifier}`)
}

const sources = walk(src).filter((file) => /\.tsx?$/.test(file))
const under = (dir: string) => (file: string) => rel(file).startsWith(`src/${dir}/`)

/** The levels that draw, in their order: a folder of `src` and an entry of the package each. */
const LEVELS = ['primitives', 'components', 'layout', 'assemblies'] as const
/** Optional subpath entries mapped to the level folder they re-export from. */
const SUBPATH_LEVELS: Readonly<Record<string, (typeof LEVELS)[number]>> = {
  table: 'assemblies',
  virtual: 'components',
  reorder: 'components',
  'widget-grid': 'assemblies',
  'avatar-picker': 'assemblies',
  'rich-text': 'assemblies',
  graph: 'assemblies',
  terminal: 'assemblies',
  dock: 'assemblies',
  code: 'assemblies',
  markdown: 'assemblies',
  mermaid: 'components',
  'geo-map': 'components',
  'body-progress': 'components',
  shaders: 'components',
  chart: 'components',
  motion: 'components',
  generative: 'assemblies',
}
// These optional entries also expose one independently usable component.
const SHARED_COMPONENTS: Readonly<Record<string, string>> = {
  'avatar-picker': './components/generated-avatar',
  code: './components/CodeBox',
  terminal: './components/OverviewStrip',
}
const NON_GROUND_ROOTS = new Set([...LEVELS, ...Object.keys(SUBPATH_LEVELS)].map((name) => `src/${name}.ts`))
const isGroundRoot = (file: string) => /^src\/[^/]+\.tsx?$/.test(rel(file)) && !NON_GROUND_ROOTS.has(rel(file))

describe('the layers of the source', () => {
  test('no helper or drawing layer imports a higher layer', () => {
    // Report all forbidden edges together in a single traversal of the import graph.
    const rank = (file: string) => LEVELS.findIndex(level => under(level)(file))
    const wrong: string[] = []
    for (const file of sources) {
      const level = rank(file)
      if (level < 0 && !under('lib')(file) && !under('internal')(file) && !isGroundRoot(file)) continue
      for (const { specifier } of importsOf(file)) {
        const imported = target(file, specifier)
        if (imported && (rank(imported) > level || under('compat')(imported))) wrong.push(`${rel(file)} → ${rel(imported)}`)
      }
    }
    expect(wrong).toEqual([])
  })

  test('entries export from their declared levels and only forward their own compatibility exports', () => {
    const wrong: string[] = []
    const expected: readonly (readonly [string, string | undefined])[] = [
      ['index', undefined],
      ...LEVELS.map((level) => [level, level] as const),
      ...Object.entries(SUBPATH_LEVELS),
    ]
    for (const [entry, ownLevel] of expected) {
      const file = join(src, `${entry}.ts`)
      for (const { specifier } of importsOf(file)) {
        const imported = target(file, specifier)
        const level = imported === null ? undefined : LEVELS.find((name) => under(name)(imported))
        // The icons and the Markdown parts are files of the ground that a level's entry hands out.
        const expectedLevel = specifier === SHARED_COMPONENTS[entry] ? 'components' : ownLevel
        if (level !== undefined && level !== expectedLevel) wrong.push(`${entry} → ${rel(imported!)}`)
        if (imported && under('compat')(imported) && specifier !== `./compat/${entry}`) wrong.push(`${entry} → ${specifier}`)
      }
    }
    expect(wrong).toEqual([])
  })

  test('the generative language has no runtime dependencies outside TypeScript source', () => {
    const seen = new Set<string>()
    const queue = [join(src, 'generative/core.ts')]
    while (queue.length) {
      const file = queue.pop()!
      if (seen.has(file)) continue
      seen.add(file)
      for (const { specifier, typeOnly } of importsOf(file)) {
        if (typeOnly) continue
        const imported = target(file, specifier)
        expect(imported, `${rel(file)} → ${specifier}`).toMatch(/\.ts$/)
        if (imported) queue.push(imported)
      }
    }
  })

  test('the map engine is loaded by one file only, with `import()`, and reached from no entry but `./geo-map`', () => {
    const engine = join(src, 'components/geo-map-engine.ts')
    const wrong: string[] = []
    for (const file of sources) {
      for (const { specifier, typeOnly } of importsOf(file)) {
        if (/^maplibre-gl($|\/)/.test(specifier) && !typeOnly) wrong.push(`${rel(file)} → ${specifier}`)
        const imported = target(file, specifier)
        if (imported === engine && !['src/components/GeoMap.tsx'].includes(rel(file))) wrong.push(`${rel(file)} → ${rel(engine)}`)
      }
    }
    // The engine file loads MapLibre, its worker and its stylesheet with dynamic imports, which `importsOf` leaves out.
    const text = readFileSync(engine, 'utf8')
    expect(text).toMatch(/import\('maplibre-gl'\)/)
    expect(text).toMatch(/import\('maplibre-gl\/dist\/maplibre-gl-worker\.mjs\?worker&url'\)/)
    expect(text).not.toMatch(/blob:|new Function|eval\(/)
    expect(wrong).toEqual([])
  })

  test('the packed figures of a body are loaded one at a time with `import()` by one file, and only `./body-progress` reaches it', () => {
    const FIGURE = /^src\/components\/body-figures\/(?!outlines\.ts$)/
    const engine = 'src/components/body-progress-engine.ts'
    const PART = ['src/body-progress.ts', 'src/components/body-progress.tsx', 'src/components/body-progress-scene.ts', engine]
    const wrong: string[] = []
    for (const file of sources) {
      const from = rel(file)
      if (from !== engine && /import\(\s*['"`][^'"`]*body-figures\//.test(readFileSync(file, 'utf8'))) wrong.push(`${from} → import() of a figure`)
      for (const { specifier, typeOnly } of importsOf(file)) {
        const imported = target(file, specifier)
        if (!imported || typeOnly) continue
        if (FIGURE.test(rel(imported))) wrong.push(`${from} → ${rel(imported)}`)
        // The outlines (about 17 kB) and the drawing stay in the entry too: no other file of the toolkit takes them.
        if (/^src\/components\/body-(?:progress|figures\/)/.test(rel(imported)) && !PART.includes(from)) wrong.push(`${from} → ${rel(imported)}`)
      }
    }
    expect(wrong).toEqual([])
    const packed = sources.map(rel).filter((file) => FIGURE.test(file)).map((file) => file.replace(/^src\/components\/body-figures\/|\.ts$/g, ''))
    const loaded = [...readFileSync(join(root, engine), 'utf8').matchAll(/import\('\.\/body-figures\/([\w-]+)'\)/g)].map(([, name]) => name)
    expect(packed.length).toBeGreaterThan(0)
    expect(loaded.sort()).toEqual(packed.sort())
  })

  test('the main entry and the entries of the levels reach none of the heavy libraries or optional icon packs by a static import', () => {
    const HEAVY = /^(@tanstack\/|@dnd-kit\/|@tiptap\/|@xyflow\/|@dagrejs\/|@xterm\/|dockview($|-|\/)|@codemirror\/|@lezer\/|recharts($|\/)|shaders($|\/)|motion($|\/)|maplibre-gl($|\/))/
    const OPTIONAL_PACKS = /(?:^|\/)src\/(?:icons-(?!dreamdiver\.)[\w-]+\.ts|emojis-[\w-]+\.ts|icon-variants\/|internal\/(?:(?!DreamdiverIcons\/)\w+Icons\/|emoji-packs\/))/
    const seen = new Set<string>()
    const found: string[] = []
    const queue = ['index', ...LEVELS, 'generative'].map((entry) => join(src, `${entry}.ts`))
    while (queue.length) {
      const file = queue.pop()!
      if (seen.has(file)) continue
      seen.add(file)
      for (const { specifier, typeOnly } of importsOf(file)) {
        if (typeOnly) continue
        const imported = target(file, specifier)
        if (imported) {
          if (OPTIONAL_PACKS.test(rel(imported))) found.push(`${rel(file)} → ${rel(imported)}`)
          queue.push(imported)
        } else if (HEAVY.test(specifier)) found.push(`${rel(file)} → ${specifier}`)
      }
    }
    // Every icon pack is self-contained (no cross-pack fallback): no pack imports another pack's directory.
    const PACK_DIRS = ['DreamdiverIcons', 'CooliconsIcons', 'KeylineIcons', 'TDesignIcons', 'SiemensIxIcons', 'IconautIcons', 'FluentIcons', 'MingCuteIcons', 'LucideIcons', 'TablerIcons', 'PhosphorIcons', 'HugeiconsIcons', 'RemixIcons', 'CarbonIcons']
    for (const dir of PACK_DIRS) {
      const own = join(src, 'internal', dir, 'index.tsx')
      for (const { specifier, typeOnly } of importsOf(own)) {
        if (typeOnly) continue
        const imported = target(own, specifier)
        if (imported && PACK_DIRS.some((other) => other !== dir && rel(imported).startsWith(`src/internal/${other}/`))) {
          found.push(`${rel(own)} → ${rel(imported)}`)
        }
      }
    }
    // The walk did go through the toolkit, not just the entries.
    expect(seen.size).toBeGreaterThan(50)
    expect(found).toEqual([])
  })
})
