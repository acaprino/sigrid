// The languages a code view or code box knows, re-exported from the shared ground module (`src/internal/code-languages.ts`)
// so `@acaprino/sigrid/code`, `CodeView`, `CodeBox`, and `MarkdownBlocks` share one registry and one lazy grammar cache.
export {
  codeLanguageById,
  codeLanguageOf,
  isDiffLanguage,
  loadCodeLanguage,
  resolveCodeLanguage,
  type CodeLanguage,
  type CodeLanguageId,
} from '../internal/code-languages'
