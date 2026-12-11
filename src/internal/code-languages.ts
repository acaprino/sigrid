// The languages a code view or code box knows, found by id, alias or file name and loaded the first time they are
// needed. Each CodeMirror language is behind a dynamic `import()`, so a screen that shows plain text loads none, one
// that shows Python loads only Python's grammar, and the bundle splits per language without pulling CodeMirror into
// the core entries (`test/layers.test.ts`).
import type { Extension } from '@codemirror/state'

/** The languages the toolkit ships grammars for. `typescript` and `javascript` share a package; `jsx` and `tsx` enable JSX tags. */
export type CodeLanguageId = 'css' | 'html' | 'javascript' | 'jsx' | 'typescript' | 'tsx' | 'json' | 'markdown' | 'python' | 'rust'

export interface CodeLanguage {
  readonly id: CodeLanguageId
  /** The name shown in a header or status line. */
  readonly label: string
  /** Prose wraps at the width of the view; code keeps its lines and scrolls. */
  readonly wraps: boolean
}

const LANGUAGES: Readonly<Record<CodeLanguageId, CodeLanguage>> = {
  css: { id: 'css', label: 'CSS', wraps: false },
  html: { id: 'html', label: 'HTML', wraps: false },
  javascript: { id: 'javascript', label: 'JavaScript', wraps: false },
  jsx: { id: 'jsx', label: 'JSX', wraps: false },
  typescript: { id: 'typescript', label: 'TypeScript', wraps: false },
  tsx: { id: 'tsx', label: 'TSX', wraps: false },
  json: { id: 'json', label: 'JSON', wraps: false },
  markdown: { id: 'markdown', label: 'Markdown', wraps: true },
  python: { id: 'python', label: 'Python', wraps: false },
  rust: { id: 'rust', label: 'Rust', wraps: false },
}

/** Common fenced-code and snippet aliases mapped to canonical language ids. */
const ALIASES: Readonly<Record<string, CodeLanguageId>> = {
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  py: 'python',
  pyw: 'python',
  pyi: 'python',
  rs: 'rust',
  md: 'markdown',
  mdx: 'markdown',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  vue: 'html',
  svelte: 'html',
  astro: 'html',
  scss: 'css',
  less: 'css',
  jsonc: 'json',
  json5: 'json',
}

/** File names (last path segment) mapped to the language they ask for. First match wins. */
const BY_NAME: readonly (readonly [RegExp, CodeLanguageId])[] = [
  [/\.tsx$/i, 'tsx'],
  [/\.(ts|mts|cts)$/i, 'typescript'],
  [/\.jsx$/i, 'jsx'],
  [/\.(js|mjs|cjs)$/i, 'javascript'],
  [/\.(json|jsonc|json5)$|^\.(eslintrc|prettierrc|babelrc)$/i, 'json'],
  [/\.rs$/i, 'rust'],
  [/\.(py|pyw|pyi)$/i, 'python'],
  [/\.(css|scss|less)$/i, 'css'],
  [/\.(html?|vue|svelte|astro|xml|svg)$/i, 'html'],
  [/\.(md|markdown|mdx)$/i, 'markdown'],
]

/** The language of a canonical language id, or null for a name that is not one. */
export function codeLanguageById(id: string): CodeLanguage | null {
  return Object.prototype.hasOwnProperty.call(LANGUAGES, id) ? LANGUAGES[id as CodeLanguageId] : null
}

/** The language a file name or path asks for (`src/main.rs` is Rust); null for plain text. */
export function codeLanguageOf(name: string): CodeLanguage | null {
  const file = name.split(/[\\/]/).pop() ?? name
  const found = BY_NAME.find(([pattern]) => pattern.test(file))
  return found ? LANGUAGES[found[1]] : null
}

/**
 * Resolves a canonical language id, short Markdown fence alias (`ts`, `js`, `py`, `rs`, `md`, `scss`, `xml`), or
 * file name/path (`src/App.tsx`) to its `CodeLanguage`, or `null` when unknown.
 */
export function resolveCodeLanguage(input: string | undefined): CodeLanguage | null {
  if (!input) return null
  const trimmed = input.trim()
  if (!trimmed) return null
  const lower = trimmed.toLowerCase()
  const exact = codeLanguageById(lower)
  if (exact) return exact
  if (Object.prototype.hasOwnProperty.call(ALIASES, lower)) return LANGUAGES[ALIASES[lower]!]
  return codeLanguageOf(trimmed)
}

/** True when a language label or file name denotes a unified diff (`diff`, `patch`, `changes.diff`). */
export function isDiffLanguage(input: string | undefined): boolean {
  if (!input) return false
  const lower = input.trim().toLowerCase()
  return lower === 'diff' || lower === 'patch' || /\.(diff|patch)$/.test(lower)
}

const loading = new Map<CodeLanguageId, Promise<Extension>>()

async function load(id: CodeLanguageId): Promise<Extension> {
  switch (id) {
    case 'css': return (await import('@codemirror/lang-css')).css()
    case 'html': return (await import('@codemirror/lang-html')).html()
    case 'javascript': return (await import('@codemirror/lang-javascript')).javascript()
    case 'jsx': return (await import('@codemirror/lang-javascript')).javascript({ jsx: true })
    case 'typescript': return (await import('@codemirror/lang-javascript')).javascript({ typescript: true })
    case 'tsx': return (await import('@codemirror/lang-javascript')).javascript({ typescript: true, jsx: true })
    case 'json': return (await import('@codemirror/lang-json')).json()
    case 'markdown': return (await import('@codemirror/lang-markdown')).markdown()
    case 'python': return (await import('@codemirror/lang-python')).python()
    case 'rust': return (await import('@codemirror/lang-rust')).rust()
  }
}

/**
 * The CodeMirror support of a language, loaded on first ask and kept: a second ask for the same language returns the
 * same promise. A language whose package fails to load is not kept, so the next ask tries again; the failure is the
 * caller's to meet (`CodeView` and `CodeBox` fall back to plain text).
 */
export function loadCodeLanguage(id: CodeLanguageId): Promise<Extension> {
  let pending = loading.get(id)
  if (!pending) {
    pending = load(id)
    loading.set(id, pending)
    pending.catch(() => loading.delete(id))
  }
  return pending
}
