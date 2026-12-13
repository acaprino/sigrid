// The `./markdown` entry of the package: `MarkdownDocument`, a Markdown document that is read with its index, searched
// and edited as source (the drawn text of `MarkdownBlocks`, the editor of `CodeView`, one search for both). Kept
// separate from `/assemblies` because the editor is CodeMirror's: an app that only shows Markdown takes
// `MarkdownBlocks` from `/components` and never loads it.
export { MarkdownDocument, type MarkdownDocumentHandle, type MarkdownDocumentMode, type MarkdownDocumentProps } from './assemblies/MarkdownDocument'
