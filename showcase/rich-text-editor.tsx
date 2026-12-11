// Live showcase page for `RichTextEditor` (`@acaprino/sigrid/rich-text`), demonstrating full WYSIWYG HTML and
// Markdown document editing, interactive tables, resizable figures, links, find & replace, contextual inline toolbars,
// context menus, source/split/fullscreen views, paste modes, word/character counting, and safe HTML sanitization.
import * as React from 'react'
import { Checkbox, Cluster, Column, Select, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Disclosure, Note } from '../src/components'
import {
  RichTextEditor,
  type RichTextEditorMode,
  type RichTextEditorPasteFormat,
  type RichTextEditorToolbarMode,
  type RichTextEditorToolbarViewMode,
} from '../src/rich-text'
import { Code, Row, Section } from './parts'

const INITIAL_HTML = `<h2>Product brief</h2>
<p><strong>Sigrid RichTextEditor</strong> brings full WYSIWYG HTML and Markdown authoring into <a href="https://github.com/acaprino/sigrid" target="_blank" rel="noopener noreferrer">Sigrid UI</a> using neutral surfaces, calm selection tint, and pack-aware icons.</p>
<h3>Release milestones</h3>
<table data-alt-rows="">
  <tbody>
    <tr>
      <th><p>Milestone</p></th>
      <th><p>Owner</p></th>
      <th><p>Status</p></th>
      <th><p>Notes</p></th>
    </tr>
    <tr>
      <td><p>Design audit</p></td>
      <td><p>Ada Lovelace</p></td>
      <td><p>Done</p></td>
      <td><p>Passed light &amp; dark checks</p></td>
    </tr>
    <tr>
      <td><p>Table controls</p></td>
      <td><p>Grace Hopper</p></td>
      <td><p>In review</p></td>
      <td><p>Column resize &amp; cell colours</p></td>
    </tr>
    <tr>
      <td><p>Markdown export</p></td>
      <td><p>Alan Turing</p></td>
      <td><p>Ready</p></td>
      <td><p>Round-trip GFM tables</p></td>
    </tr>
  </tbody>
</table>
<figure data-align="center" data-display="block" data-caption="Click the image to resize or edit properties">
  <img src="photos/azores.jpg" alt="Coastal ridge in the Azores" width="320" data-align="center" data-display="block" style="width: 320px" />
  <figcaption>Click the image to resize or edit properties</figcaption>
</figure>
<blockquote><p>Right-click text, links, images, or table cells for contextual actions, or press Ctrl+F to find and replace.</p></blockquote>`

const INITIAL_MARKDOWN = `# Release notes

**Markdown mode** edits visually while keeping *GFM-compatible* Markdown synchronized in real time.

- Toggle **Source code** or **Split editor** from the second toolbar row
- Edit headings, lists, quotes, links, and tables

| Package | Entry | Status |
| --- | --- | --- |
| Core | \`@acaprino/sigrid\` | Stable |
| Editor | \`@acaprino/sigrid/rich-text\` | Ready |`

export function RichTextEditors() {
  const [doc, setDoc] = React.useState(INITIAL_HTML)
  const [editMode, setEditMode] = React.useState<RichTextEditorMode>('html')
  const [toolbarLayout, setToolbarLayout] = React.useState<'toggle' | 'multiRow' | 'ribbon'>('toggle')
  const [pasteFormat, setPasteFormat] = React.useState<RichTextEditorPasteFormat>('keepFormat')
  const [showCharCount, setShowCharCount] = React.useState(true)
  const [lastExport, setLastExport] = React.useState<{ format: string; content: string } | null>(null)
  const [markdownDoc, setMarkdownDoc] = React.useState(INITIAL_MARKDOWN)

  const toolbarMode: RichTextEditorToolbarMode = toolbarLayout === 'ribbon' ? 'ribbon' : 'menu'
  const toolbarViewMode: RichTextEditorToolbarViewMode = toolbarLayout === 'ribbon' ? 'scroll' : toolbarLayout

  return (
    <Section
      id="rich-text-editor"
      title="RichTextEditor"
      note={
        <>
          Full-featured WYSIWYG HTML and Markdown document editor from <Code>@acaprino/sigrid/rich-text</Code>: bundled
          font families and sizes, Sigrid colour swatches, case transforms, headings, alignments, lists, indentation,
          interactive tables with cell styling and column resizing, resizable captioned images, hyperlinks, Find &amp;
          Replace (<Code>Ctrl+F</Code>), contextual inline toolbars, dynamic context menus, source/split/fullscreen
          modes, paste formats, word/character count, and HTML sanitization.
        </>
      }
    >
      <Row label="controls">
        <Cluster gap="md" align="center">
          <ToggleGroup
            aria-label="Edit mode"
            value={editMode}
            onValueChange={(val) => {
              if (val === 'html' || val === 'markdown') setEditMode(val)
            }}
          >
            <ToggleGroupItem value="html">HTML</ToggleGroupItem>
            <ToggleGroupItem value="markdown">Markdown</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup
            aria-label="Toolbar layout"
            value={toolbarLayout}
            onValueChange={(val) => {
              if (val === 'toggle' || val === 'multiRow' || val === 'ribbon') setToolbarLayout(val)
            }}
          >
            <ToggleGroupItem value="toggle">Toggle bar</ToggleGroupItem>
            <ToggleGroupItem value="multiRow">Multi-row</ToggleGroupItem>
            <ToggleGroupItem value="ribbon">Ribbon</ToggleGroupItem>
          </ToggleGroup>
          <Select
            aria-label="Paste format"
            size="sm"
            value={pasteFormat}
            onValueChange={(val) => setPasteFormat(val as RichTextEditorPasteFormat)}
            options={[
              { value: 'keepFormat', label: 'Paste: Keep format' },
              { value: 'cleanFormat', label: 'Paste: Clean format' },
              { value: 'plainText', label: 'Paste: Plain text' },
              { value: 'prompt', label: 'Paste: Prompt' },
            ]}
          />
          <Checkbox
            checked={showCharCount}
            onCheckedChange={(v) => setShowCharCount(v === true)}
            label="Character counter"
          />
        </Cluster>
      </Row>

      <Row label="document editor">
        <div className="w-full max-w-4xl">
          <Column gap="sm">
            <div data-sample="rich-text-editor">
              <RichTextEditor
                aria-label="Document editor"
                value={doc}
                onChange={setDoc}
                editMode={editMode}
                toolbarMode={toolbarMode}
                toolbarViewMode={toolbarViewMode}
                pasteFormat={pasteFormat}
                showCharCount={showCharCount}
                maxCharCount={2000}
                placeholder="Write a structured document…"
                onExport={(format, content) => setLastExport({ format, content })}
                suggestReplacement={(selected) => {
                  const trimmed = selected.trim().replace(/\s+/g, ' ')
                  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
                }}
              />
            </div>
            {lastExport ? (
              <Note tone="info" title={`Exported ${lastExport.format.toUpperCase()} (${lastExport.content.length} chars)`}>
                Output captured by <Code>onExport</Code>. Open the sanitized output disclosure below to inspect it.
              </Note>
            ) : null}
            <Disclosure label="Sanitized output">
              <pre
                data-sample="rich-text-editor-value"
                className="mt-2 max-h-48 overflow-auto rounded-md bg-paper-2 p-3 font-mono text-xs break-all whitespace-pre-wrap text-ink-soft"
              >
                {lastExport ? lastExport.content : doc}
              </pre>
            </Disclosure>
          </Column>
        </div>
      </Row>

      <Row label="markdown split view">
        <div data-sample="rich-text-editor-markdown" className="w-full max-w-4xl">
          <RichTextEditor
            aria-label="Markdown split editor"
            value={markdownDoc}
            onChange={setMarkdownDoc}
            editMode="markdown"
            defaultViewMode="split"
            toolbarViewMode="scroll"
            showCharCount
          />
        </div>
      </Row>
    </Section>
  )
}
