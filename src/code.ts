// The `./code` entry of the package: `CodeView` (read-only or editable CodeMirror 6 view), `CodeBox` (read-only
// syntax-highlighted snippet box), `FileChangesReview` (multi-file unified diffs and progress) and the
// shared language registry and theme helpers. Kept separate from the core entries because it uses CodeMirror/Lezer: an
// app that displays no code never loads them.
export { CodeBox, type CodeBoxItem, type CodeBoxLanguage, type CodeBoxProps } from './components/CodeBox'
export { CodeView, type CodeViewHandle, type CodeViewProps } from './assemblies/CodeView'
export { FileChangesReview, type FileChange, type FileChangesReviewProps } from './assemblies/file-changes-review'
export {
  codeLanguageById,
  codeLanguageOf,
  isDiffLanguage,
  loadCodeLanguage,
  resolveCodeLanguage,
  type CodeLanguage,
  type CodeLanguageId,
} from './assemblies/code-languages'
export { codeColors, codeTheme, type CodeColors } from './assemblies/code-theme'
