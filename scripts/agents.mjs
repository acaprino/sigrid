// What an agent that builds an app with the toolkit reads, written from the code so it cannot fall behind it:
// - `agents/catalog.json`: every source file of each entry of the package, what its head comment says, the components
//   it exports and, for each, the props the toolkit itself declares, with their comments. The props a component only
//   passes on (those of a `<button>`, of an Ark or Base UI part) are not listed: `passesOn` says there are some.
//   The object types a prop is made of (a column of the table, a notice, an option) are listed too, with their fields.
// - `agents/discovery.json`: the showcase search index. `agents/diagrams.md`: the same JSON examples as the live demo.
// - `agents/examples/*.tsx`: the React apps maintained in showcase/written.
// `node scripts/agents.mjs` writes them; with `--check` it leaves `agents/` as it is and fails if a file is not what
// it would write (test/agents.test.ts runs it so). Run it after a change to a component's props or comments.
import { build } from 'esbuild'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

// With `/` on every system: the compiler names files so, and the paths written in the catalogue are the same everywhere.
const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/')
const iconPacks = JSON.parse(readFileSync(`${root}showcase/icon-packs.json`, 'utf8'))
const check = process.argv.includes('--check')

/** The entries of the package, as an app imports them, and the file each one starts from. */
const ENTRIES = [
  ['@acaprino/sigrid', 'src/index.ts'],
  ['@acaprino/sigrid/primitives', 'src/primitives.ts'],
  ['@acaprino/sigrid/components', 'src/components.ts'],
  ['@acaprino/sigrid/layout', 'src/layout.ts'],
  ['@acaprino/sigrid/assemblies', 'src/assemblies.ts'],
  ['@acaprino/sigrid/table', 'src/table.ts'],
  ['@acaprino/sigrid/virtual', 'src/virtual.ts'],
  ['@acaprino/sigrid/reorder', 'src/reorder.ts'],
  ['@acaprino/sigrid/widget-grid', 'src/widget-grid.ts'],
  ['@acaprino/sigrid/avatar-picker', 'src/avatar-picker.ts'],
  ['@acaprino/sigrid/rich-text', 'src/rich-text.ts'],
  ['@acaprino/sigrid/graph', 'src/graph.ts'],
  ['@acaprino/sigrid/terminal', 'src/terminal.ts'],
  ['@acaprino/sigrid/dock', 'src/dock.ts'],
  ['@acaprino/sigrid/code', 'src/code.ts'],
  ['@acaprino/sigrid/markdown', 'src/markdown.ts'],
  ['@acaprino/sigrid/mermaid', 'src/mermaid.ts'],
  ['@acaprino/sigrid/geo-map', 'src/geo-map.ts'],
  ['@acaprino/sigrid/shaders', 'src/shaders.ts'],
  ['@acaprino/sigrid/chart', 'src/chart.ts'],
  ['@acaprino/sigrid/motion', 'src/motion.ts'],
  ['@acaprino/sigrid/generative/core', 'src/generative/core.ts'],
  ['@acaprino/sigrid/generative', 'src/generative.ts'],
  ...Object.keys(iconPacks).map(id => [`@acaprino/sigrid/icons-${id}`, `src/icons-${id}.ts`]),
  ...readdirSync(`${root}src`).filter(name => /^emojis-.*\.ts$/.test(name)).sort().map(file => [
    `@acaprino/sigrid/${file.slice(0, -3)}`, `src/${file}`,
  ]),
  ...readdirSync(`${root}src/icon-variants`).filter(name => name.endsWith('.ts')).sort().map(file => [
    `@acaprino/sigrid/icon-variants/${file.slice(0, -3)}`, `src/icon-variants/${file}`,
  ]),
  // Its source is outside `src/`: the toolkit knows no shell (test/no-shell.test.ts).
  ['@acaprino/sigrid/tauri', 'tauri/index.ts'],
  ['@acaprino/sigrid/shell', 'shell/index.ts'],
  // The browser audit ships as JavaScript with a public TypeScript declaration alongside it.
  ['@acaprino/sigrid/page-audit', 'bin/page-audit.d.mts'],
  // The Vite plugin for an app's stylesheet, JavaScript with its declaration beside it.
  ['@acaprino/sigrid/vite', 'bin/css-optimize.d.mts'],
]

const config = ts.readConfigFile(`${root}tsconfig.json`, ts.sys.readFile)
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
const program = ts.createProgram(ENTRIES.map(([, file]) => `${root}${file}`), {
  ...options,
  baseUrl: root,
  paths: {
    '@acaprino/sigrid': ['src/index.ts'],
    '@acaprino/sigrid/tauri': ['tauri/index.ts'],
    '@acaprino/sigrid/shell': ['shell/index.ts'],
    '@acaprino/sigrid/*': ['src/*.ts'],
  },
  noEmit: true,
})
const checker = program.getTypeChecker()

const own = (file) => file.startsWith(root) && !file.includes('/node_modules/')
const short = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const say = (parts) => ts.displayPartsToString(parts).replace(/\s+/g, ' ').trim()

/**
 * The comment at the head of a file, as one text: what the file is, in the words of who wrote it. It is the first
 * comment of the file, `//` lines or a block, before the imports or right after them.
 */
function headComment(source) {
  // The positions are the compiler's, in the text as read: line ends are made `\n` only in what is taken from it, so a
  // checkout with CRLF (Windows) writes the same catalogue as one with LF.
  const text = source.text
  const first = source.statements.find((statement) => !ts.isImportDeclaration(statement))
  for (const at of [0, first ? first.getFullStart() : -1]) {
    if (at < 0) continue
    const ranges = ts.getLeadingCommentRanges(text, at) ?? []
    // Lines of `//` that follow one another are one comment; a block is one by itself.
    const lines = []
    for (const range of ranges) {
      const piece = text.slice(range.pos, range.end).replace(/\r\n/g, '\n')
      if (range.kind === ts.SyntaxKind.SingleLineCommentTrivia) lines.push(piece.replace(/^\/\/ ?/, ''))
      else if (lines.length === 0) return piece.replace(/^\/\*+\s?|\s*\*+\/$/g, '').split('\n').map((line) => line.replace(/^\s*\* ?/, '')).join('\n').trim()
      else break
    }
    // A comment right above a declaration is that declaration's, not the file's, unless it is the only one there is.
    if (lines.length > 0) return lines.join('\n').trim()
  }
  return ''
}

const PRIMITIVE_FLAGS =
  ts.TypeFlags.StringLike |
  ts.TypeFlags.NumberLike |
  ts.TypeFlags.BooleanLike |
  ts.TypeFlags.BigIntLike |
  ts.TypeFlags.ESSymbolLike |
  ts.TypeFlags.Void |
  ts.TypeFlags.Undefined |
  ts.TypeFlags.Null |
  ts.TypeFlags.Never

const rawTypeText = (type, at) =>
  checker.typeToString(
    type,
    at,
    ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
  ).replace(/ \| undefined$/, '')

/** Split a TypeScript union string on top-level ` | ` (ignoring nested parens, braces, brackets, generics and quotes). */
function splitUnion(text) {
  const parts = []
  let depth = 0
  let quote = ''
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '(' || ch === '{' || ch === '[' || ch === '<') {
      depth += 1
    } else if (ch === ')' || ch === '}' || ch === ']' || ch === '>') {
      if (ch === '>' && i > 0 && text[i - 1] === '=') continue
      depth = Math.max(0, depth - 1)
    } else if (depth === 0 && ch === '=' && text[i + 1] === '>') {
      return { arrow: true, parts: [text] }
    } else if (depth === 0 && ch === '|' && text[i - 1] === ' ' && text[i + 1] === ' ') {
      parts.push(text.slice(start, i - 1))
      start = i + 2
      i += 1
    }
  }
  parts.push(text.slice(start))
  return { arrow: false, parts }
}

function mergeTypes(rawTypes) {
  if (rawTypes.length === 1) return short(rawTypes[0], 200)
  const seen = new Set()
  const members = []
  for (const raw of rawTypes) {
    const { arrow, parts } = splitUnion(raw)
    for (const part of parts) {
      if (!part || seen.has(part)) continue
      seen.add(part)
      members.push({ text: part, arrow })
    }
  }
  const joined = members
    .map(({ text, arrow }) => (members.length > 1 && arrow ? `(${text})` : text))
    .join(' | ')
  return short(joined, 200)
}

function hasObjectType(type, seen = new Set()) {
  if (seen.has(type)) return false
  seen.add(type)
  if (type.flags & ts.TypeFlags.Object) return true
  if (type.isIntersection()) {
    if (type.types.some((part) => part.flags & PRIMITIVE_FLAGS)) return false
    return type.types.some((part) => hasObjectType(part, seen))
  }
  if (type.isUnion()) return type.types.some((arm) => hasObjectType(arm, seen))
  return false
}

const hasUnionPart = (type) =>
  type.isIntersection() && type.types.some((part) => part.isUnion() || hasUnionPart(part))

/**
 * Expand a type into its union branches, distributing any un-distributed intersection over union constituents
 * (`A & (B | C)` -> `[[A, B], [A, C]]`). Plain intersections without union constituents stay intact (`[[A & B]]`)
 * so TypeScript resolves intersected property types and requiredness directly.
 */
function objectBranches(type, depth = 0) {
  if (depth > 8) return [[type]]
  if (type.isUnion()) {
    return type.types.flatMap((arm) => objectBranches(arm, depth + 1))
  }
  if (type.isIntersection()) {
    if (type.types.some((part) => part.flags & PRIMITIVE_FLAGS)) return []
    if (!hasUnionPart(type)) return [[type]]
    let branches = [[]]
    for (const part of type.types) {
      const partBranches = objectBranches(part, depth + 1)
      if (partBranches.length === 0) return []
      if (branches.length * partBranches.length > 64) return [[type]]
      const next = []
      for (const left of branches) {
        for (const right of partBranches) next.push([...left, ...right])
      }
      branches = next
    }
    return branches
  }
  return [[type]]
}

/** The fields of an object type that the toolkit declares, with their comments; and whether it has others, from a library or the browser. */
function fieldsOf(type, at) {
  const needsPart = (part, name) => {
    const field = checker.getPropertyOfType(checker.getApparentType(part), name)
    return field !== undefined && !(field.flags & ts.SymbolFlags.Optional)
  }
  // In a branch made of intersected constituents (`[A, B]`), a field is needed if any constituent needs it.
  const branchNeeds = (branch, name) => branch.some((part) => needsPart(part, name))
  // Each branch of a union has its own fields (`AttachmentMarks`, `ChatPart`, `RequestField`).
  const branches = objectBranches(type)
  const listed = new Map()
  let passesOn = false
  for (const branch of branches) {
    for (const part of branch) {
      for (const prop of checker.getPropertiesOfType(checker.getApparentType(part))) {
        const declared = prop.valueDeclaration ?? prop.declarations?.[0]
        if (!declared || !own(declared.getSourceFile().fileName)) {
          passesOn = true
          continue
        }
        const kind = checker.getTypeOfSymbolAtLocation(prop, at)
        // A side that only shuts a field out (`parts?: undefined`) leaves it to the side that has it.
        if (branches.length > 1 && kind.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Never)) continue
        const raw = rawTypeText(kind, at)
        const text = say(prop.getDocumentationComment(checker))
        const existing = listed.get(prop.name)
        if (existing) {
          if (!existing.rawSet.has(raw)) {
            existing.rawSet.add(raw)
            existing.rawTypes.push(raw)
          }
          if (!existing.doc && text) existing.doc = text
          continue
        }
        listed.set(prop.name, {
          name: prop.name,
          rawTypes: [raw],
          rawSet: new Set([raw]),
          // In a union a field is needed only when every branch needs it.
          required: branches.every((other) => branchNeeds(other, prop.name)),
          doc: text,
        })
      }
    }
  }
  return {
    fields: [...listed.values()].map(({ name, rawTypes, required, doc }) => ({
      name,
      type: mergeTypes(rawTypes),
      ...(required ? { required: true } : {}),
      ...(doc ? { doc } : {}),
    })),
    passesOn,
  }
}

/**
 * A component is a value with a capital and then a small letter (not a CONSTANT) that can be called with props, or
 * an object React draws (`memo`, `forwardRef`). A context is neither: it is listed among the other names.
 */
function propsOf(symbol) {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
  if (!declaration || !/^[A-Z][a-z]/.test(symbol.name)) return null
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)
  const exotic = type.getProperty('$$typeof') !== undefined
  if (exotic && type.getProperty('Provider') && type.getProperty('Consumer')) return null
  let signature = type.getCallSignatures()[0]
  // `React.memo` and `forwardRef` give an object: its props are those of the type it was made with.
  if (!signature && exotic) signature = checker.getTypeArguments(type)[0]?.getCallSignatures()[0]
  if (!signature && !exotic) return null
  // What a component gives back is something React draws: a function that gives a string or a number is a helper.
  if (signature && !exotic && !/Element|ReactNode|ReactPortal|\bnull\b/.test(checker.typeToString(signature.getReturnType()))) return null
  const first = signature?.getParameters()[0]
  if (!first) return { props: [], passesOn: false }
  const found = fieldsOf(checker.getTypeOfSymbolAtLocation(first, declaration), declaration)
  return { props: found.fields, passesOn: found.passesOn }
}

/**
 * A function or a hook an app calls (`applyKeptScheme`, `colorPalette`, `useKeptSound`): how it is called. What sets the
 * look of an app (its colours, its type, its density, its motion, its sounds) is functions, not components, so an
 * agent that looks a name up finds them here with their comment, as it finds a component with its props.
 */
function callOf(symbol) {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
  if (!declaration || !/^[a-z]/.test(symbol.name)) return null
  const signature = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()[0]
  if (!signature) return null
  return short(checker.signatureToString(signature, declaration, ts.TypeFormatFlags.WriteArrowStyleSignature | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope).replace(/\s+/g, ' '), 320)
}

/** An object type an app writes values of (a column, a notice, an option): its fields. Not a union of words, not a function. */
function typeOf(symbol) {
  const declaration = symbol.declarations?.[0]
  if (!declaration || !(ts.isTypeAliasDeclaration(declaration) || ts.isInterfaceDeclaration(declaration))) return null
  const type = checker.getDeclaredTypeOfSymbol(symbol)
  if (type.getCallSignatures().length > 0) return null
  if (!hasObjectType(type)) return null
  const { fields } = fieldsOf(type, declaration)
  const parameters = (declaration.typeParameters ?? []).map((parameter) => parameter.getText())
  return fields.length > 0 ? { fields, ...(parameters.length > 0 ? { parameters } : {}) } : null
}

function catalog() {
  const entries = []
  for (const [name, file] of ENTRIES) {
    const source = program.getSourceFile(`${root}${file}`)
    const files = new Map()
    const libraries = []
    // Keep the compact lists of names, but distinguish type-only imports even for a re-exported class.
    const typeOnly = []
    for (const exported of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
      // Migration aliases stay usable but must never become the suggested import.
      if (exported.declarations?.some(decl => decl.getSourceFile().fileName.startsWith(`${root}src/compat/`))) continue
      const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
      const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
      if (!declaration) continue
      const from = declaration.getSourceFile()
      const isTypeOnly = !(symbol.flags & ts.SymbolFlags.Value) || exported.declarations?.some(ts.isTypeOnlyExportDeclaration)
      // A part of a library the toolkit hands on as it is (the headless `Field`, `Collapsible`): named, not described.
      if (!own(from.fileName)) {
        libraries.push(exported.name)
        if (isTypeOnly) typeOnly.push(exported.name)
        continue
      }
      const path = from.fileName.slice(root.length)
      if (!files.has(path)) files.set(path, { file: path, about: headComment(from), components: [], functions: [], types: [], also: [] })
      const found = symbol.flags & ts.SymbolFlags.Value ? propsOf(symbol) : null
      const shape = found ? null : typeOf(symbol)
      const doc = say(symbol.getDocumentationComment(checker))
      // The name an app imports, which is not always the one in the file (`Dialog as DialogRoot`).
      if (found) files.get(path).components.push({ name: exported.name, ...(doc ? { doc } : {}), ...(found.props.length > 0 ? { props: found.props } : {}), ...(found.passesOn ? { passesOn: true } : {}) })
      // The props of a component have a type of their own (`ButtonProps`): they are already under the component.
      else if (shape && !/Props$/.test(exported.name)) files.get(path).types.push({ name: exported.name, ...(shape.parameters ? { parameters: shape.parameters } : {}), ...(doc ? { doc } : {}), fields: shape.fields })
      else {
        const call = symbol.flags & ts.SymbolFlags.Value ? callOf(symbol) : null
        if (call) files.get(path).functions.push({ name: exported.name, call, ...(doc ? { doc } : {}) })
        else {
          const file = files.get(path)
          file.also.push(exported.name)
          if (doc) {
            file.alsoDocs ??= {}
            file.alsoDocs[exported.name] = doc
          }
          if (isTypeOnly) typeOnly.push(exported.name)
        }
      }
    }
    const list = [...files.values()].sort((a, b) => a.file.localeCompare(b.file, 'en'))
    for (const item of list) {
      item.components.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      item.functions.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      item.types.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      item.also.sort((a, b) => a.localeCompare(b, 'en'))
      if (item.functions.length === 0) delete item.functions
      if (item.types.length === 0) delete item.types
      if (item.also.length === 0) delete item.also
      if (item.components.length === 0) delete item.components
    }
    entries.push({
      import: name,
      files: list,
      ...(libraries.length > 0 ? { fromLibraries: libraries.sort((a, b) => a.localeCompare(b, 'en')) } : {}),
      ...(typeOnly.length > 0 ? { typeOnly: typeOnly.sort((a, b) => a.localeCompare(b, 'en')) } : {}),
    })
  }
  const { categories, categoryMeta } = iconCategoryData()
  return {
    about: 'The components and the functions of @acaprino/sigrid, written from its source by scripts/agents.mjs. Each entry is a level of the package (the main entry holds what does not draw; then `/primitives`, `/components`, `/layout`, `/assemblies`, and optional features with their own entries): a name is imported from the entry it is listed under. `about` is the comment at the head of a file, `doc` the comment on a component. `props` are the props the toolkit declares; `passesOn` says the component also takes the props of the element or the part it draws. `functions` are the functions and the hooks an app calls (what sets its colours, its type, its density, its motion and its sounds is among them), each with how it is called (`call`) and its comment. `types` are the object types those props and arguments are made of (a column, a notice, an option), with their fields. `also` lists the other exported names. `alsoDocs` provides comments for documented constants and type aliases. `fromLibraries` lists library re-exports. Among `also` and `fromLibraries`, use `import type` for the names in `typeOnly`. `icons` are the names `Icon` draws, all of them; `iconCategories` and `iconCategoryMeta` group them into theme areas; `iconPacks` lists the official icon packs and their entries. A type that ends in … was cut for length: read it whole in the file named. `sigrid-catalog NAME` (bin/sigrid-catalog.mjs) looks a name up here.',
    rules: 'DESIGN.md',
    icons: iconNames(),
    iconPacks: Object.entries(iconPacks).map(([id, { label, symbol, style, variants, corners, grids = [], grid, sizes, someSizes, stroke }]) => {
      const settings = [
        ...(style.startsWith('stroke') ? ['strokeWidth', 'cap', 'join'] : []),
        ...(variants.some(v => ['two-tone', 'duotone', 'duocolor', 'bulk'].includes(v)) ? ['secondaryOpacity', 'secondaryTone'] : []),
      ]
      return {
        id, label, import: id === 'dreamdiver' ? '@acaprino/sigrid' : `@acaprino/sigrid/icons-${id}`,
        export: symbol, style, variants, corners,
        ...(grids.length ? { grids } : {}),
        grid, ...(sizes ? { sizes } : {}), ...(someSizes ? { someSizes } : {}),
        ...(stroke ? { stroke } : {}),
        ...(settings.length ? { settings } : {}),
        ...(id === 'dreamdiver' && { default: true }),
      }
    }),
    iconCategories: categories,
    iconCategoryMeta: categoryMeta,
    entries,
  }
}

/** The names `Icon` draws (`ICON_NAMES`, src/icons.tsx): a prop's type is cut for length, and this one is asked for whole. */
function iconNames() {
  const source = readFileSync(`${root}src/icons.tsx`, 'utf8')
  const list = /export const ICON_NAMES = \[([\s\S]*?)\] as const/.exec(source)
  if (!list) throw new Error('scripts/agents.mjs: ICON_NAMES is no longer a list written in src/icons.tsx')
  return [...list[1].matchAll(/'([^']+)'/g)].map((match) => match[1])
}

/** Theme areas and per-icon area assignments read from `src/icon-categories.ts` via the TypeScript AST. */
function iconCategoryData() {
  const source = ts.createSourceFile('icon-categories.ts', readFileSync(`${root}src/icon-categories.ts`, 'utf8'), ts.ScriptTarget.Latest, true)
  const readLiteral = (node) => {
    if (ts.isStringLiteral(node)) return node.text
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(readLiteral)
    if (ts.isObjectLiteralExpression(node)) {
      const obj = {}
      for (const prop of node.properties) {
        if (!ts.isPropertyAssignment(prop)) continue
        const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : null
        if (key !== null) obj[key] = readLiteral(prop.initializer)
      }
      return obj
    }
    return null
  }
  let categories = null
  let categoryMeta = null
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const decl of statement.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.initializer) continue
      if (decl.name.text === 'ICON_CATEGORY_OF') categories = readLiteral(decl.initializer)
      if (decl.name.text === 'ICON_CATEGORY_META') categoryMeta = readLiteral(decl.initializer)
    }
  }
  if (!categories || !categoryMeta) throw new Error('scripts/agents.mjs: could not read ICON_CATEGORY_OF / ICON_CATEGORY_META from src/icon-categories.ts')
  return { categories, categoryMeta }
}

async function discoveryIndex() {
  const out = `${root}node_modules/.cache/sigrid-agents/`
  mkdirSync(out, { recursive: true })
  await build({
    entryPoints: { discovery: `${root}scripts/agents-discovery.ts` },
    outdir: out,
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    outExtension: { '.js': '.mjs' },
    logLevel: 'silent',
  })
  const { searchEntries, diagramExamples } = await import(`${pathToFileURL(`${out}discovery.mjs`).href}?${Date.now()}`)
  return [
    { path: 'agents/discovery.json', text: '[\n' + searchEntries.map(entry => JSON.stringify(entry)).join(',\n') + '\n]\n' },
    { path: 'agents/diagrams.md', text: diagramExamples },
  ]
}

// Keep examples directly usable as an App.tsx, with a pointer to the source file.
function written() {
  const dir = `${root}showcase/written/`
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => name.endsWith('.tsx')).sort().map((name) => {
    const [about, ...rest] = readFileSync(`${dir}${name}`, 'utf8').replace(/\r\n/g, '\n').split('\n')
    return {
      path: `agents/examples/${name}`,
      text: `${about}\n// A whole app in the toolkit's frame, written by hand (showcase/written/${name}) and run in the showcase. It is \`src/App.tsx\`\n// of a project; where it runs and its window come from \`@acaprino/sigrid/tauri\`.\n${rest.join('\n')}`,
    }
  })
}

const files = [{ path: 'agents/catalog.json', text: `${JSON.stringify(catalog(), null, 1)}\n` }, ...await discoveryIndex(), ...written()]
const stale = files.filter((file) => !existsSync(`${root}${file.path}`) || readFileSync(`${root}${file.path}`, 'utf8').replace(/\r\n/g, '\n') !== file.text)
const kept = new Set(files.map((file) => file.path))
const gone = existsSync(`${root}agents/examples`) ? readdirSync(`${root}agents/examples`).map((name) => `agents/examples/${name}`).filter((path) => !kept.has(path)) : []

if (check) {
  if (stale.length + gone.length > 0) {
    console.error(`Not what scripts/agents.mjs would write: ${[...stale.map((file) => file.path), ...gone].join(', ')}. Run \`npm run agents\`.`)
    process.exit(1)
  }
} else {
  mkdirSync(`${root}agents/examples`, { recursive: true })
  for (const file of stale) writeFileSync(`${root}${file.path}`, file.text)
  for (const path of gone) rmSync(`${root}${path}`)
  console.log(`agents: ${files.length} files, ${stale.length} written, ${gone.length} removed`)
}
