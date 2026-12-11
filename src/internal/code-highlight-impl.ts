// The lazy Lezer syntax-highlighting chunk, loaded only when a `CodeBox` or fenced `MarkdownBlocks` code block asks
// for a supported language (`src/internal/code-highlight.ts`). Maps Lezer tags to Sigrid's semantic token kinds using
// the same grouping as `src/assemblies/code-theme.ts` so `CodeView`, `CodeBox`, and `MarkdownBlocks` share one palette.
import { highlightCode, tagHighlighter, tags as t } from '@lezer/highlight'
import { loadCodeLanguage, type CodeLanguageId } from './code-languages'
import type { HighlightedLine, HighlightedSpan } from './code-highlight'

type LezerTree = Parameters<typeof highlightCode>[1]

type LanguageSupportLike = {
  readonly language: {
    readonly parser: {
      parse(input: string): LezerTree
    }
  }
}

/** Structural guard so dual-package copies of `@codemirror/language` never silently fail an `instanceof` check. */
function isLanguageSupport(ext: unknown): ext is LanguageSupportLike {
  if (typeof ext !== 'object' || ext === null || !('language' in ext)) return false
  const lang = (ext as { language?: unknown }).language
  if (typeof lang !== 'object' || lang === null || !('parser' in lang)) return false
  const parser = (lang as { parser?: unknown }).parser
  return typeof parser === 'object' && parser !== null && typeof (parser as { parse?: unknown }).parse === 'function'
}

const SIGRID_HIGHLIGHTER = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.modifier, t.definitionKeyword, t.moduleKeyword], class: 'keyword' },
  { tag: [t.string, t.special(t.string), t.regexp, t.character], class: 'string' },
  { tag: [t.number, t.bool, t.null, t.atom, t.unit], class: 'number' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], class: 'comment' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], class: 'function' },
  { tag: [t.typeName, t.className, t.namespace, t.definition(t.typeName)], class: 'type' },
  { tag: [t.propertyName, t.attributeName], class: 'property' },
  { tag: [t.tagName, t.angleBracket], class: 'tag' },
  { tag: [t.macroName, t.annotation, t.meta, t.processingInstruction], class: 'meta' },
  { tag: [t.punctuation, t.separator, t.bracket, t.operator], class: 'punctuation' },
  { tag: [t.heading, t.strong], class: 'strong' },
  { tag: t.emphasis, class: 'emphasis' },
  { tag: [t.link, t.url], class: 'link' },
  { tag: [t.inserted], class: 'inserted' },
  { tag: [t.deleted], class: 'deleted' },
  { tag: t.invalid, class: 'invalid' },
])

const loadedSupports = new Map<CodeLanguageId, LanguageSupportLike>()

function renderWithSupport(code: string, support: LanguageSupportLike): readonly HighlightedLine[] {
  const tree = support.language.parser.parse(code)
  const lines: HighlightedSpan[][] = [[]]
  let current = lines[0]!
  highlightCode(
    code,
    tree,
    SIGRID_HIGHLIGHTER,
    (text, classes) => {
      if (!text) return
      const prev = current[current.length - 1]
      if (prev && prev.kind === classes) {
        current[current.length - 1] = { kind: classes, text: prev.text + text }
      } else {
        current.push({ kind: classes, text })
      }
    },
    () => {
      current = []
      lines.push(current)
    },
  )
  return lines
}

/** Highlights `code` synchronously if the Lezer grammar for `language` is already loaded in memory; otherwise `null`. */
export function highlightSync(code: string, language: CodeLanguageId): readonly HighlightedLine[] | null {
  const support = loadedSupports.get(language)
  return support ? renderWithSupport(code, support) : null
}

/** Loads the Lezer grammar for `language` (cached after first load) and returns tokenized lines. */
export async function highlightAsync(code: string, language: CodeLanguageId): Promise<readonly HighlightedLine[]> {
  const cached = loadedSupports.get(language)
  if (cached) return renderWithSupport(code, cached)
  const ext = await loadCodeLanguage(language)
  if (!isLanguageSupport(ext)) {
    throw new TypeError(`Sigrid: loaded extension for "${language}" does not expose a Lezer language parser.`)
  }
  loadedSupports.set(language, ext)
  return renderWithSupport(code, ext)
}
