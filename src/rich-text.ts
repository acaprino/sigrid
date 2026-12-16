// The `./rich-text` entry of the package: `RichTextField` for compact form text, `RichTextEditor` for full WYSIWYG
// HTML and Markdown document editing (tables, images, links, find & replace, source/split/fullscreen views), and
// `EmailComposer` built on `RichTextField`. Apart from `./assemblies` because it brings TipTap and ProseMirror: an app
// that writes no formatted text does not load it.
export { RichTextField, type RichTextFieldProps } from './assemblies/RichTextField'
export { RichTextEditor, type RichTextEditorHandle, type RichTextEditorProps } from './assemblies/RichTextEditor'
export {
  DEFAULT_PRIMARY_TOOLBAR,
  DEFAULT_RICH_TEXT_TOOLBAR,
  DEFAULT_SECONDARY_TOOLBAR,
  EMAIL_EDITOR_TOOLBAR,
  EDITOR_FONT_OPTIONS,
  EDITOR_FONT_SIZES,
  cleanPastedHtml,
  countTextStats,
  htmlToMarkdown,
  isSafeEditorUrl,
  markdownToHtml,
  normalizeEditorUrl,
  sanitizeEditorHtml,
  type RichTextEditorAlign,
  type RichTextEditorContextMenuMode,
  type RichTextEditorExportFormat,
  type RichTextEditorImageDisplay,
  type RichTextEditorMode,
  type RichTextEditorPasteFormat,
  type RichTextEditorToolbarItem,
  type RichTextEditorToolbarMode,
  type RichTextEditorToolbarViewMode,
  type RichTextEditorVerticalAlign,
  type RichTextEditorViewMode,
} from './assemblies/rich-text-model'
export { EMPTY_EMAIL, EmailComposer, emailProblem, isEmailAddress, type EmailComposerProps, type EmailDraft } from './assemblies/EmailComposer'
