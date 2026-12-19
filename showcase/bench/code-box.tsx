// Isolated bench for `CodeBox`, `CodeView` (@acaprino/sigrid/code) and `MarkdownDocument` (@acaprino/sigrid/markdown):
// single-file line numbers/highlights/diff/wrap/copy, Italian multi-file tabs with controlled clamping, height-capped
// snippet expand/collapse, CodeMirror editable & read-only views with live theme sync, read-only Italian document
// outline/search/anchors, and editable MarkdownDocument Read/Edit/Split mode switching.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import { CodeBox, CodeView, type CodeBoxItem, type CodeViewHandle } from '../../src/code'
import { MarkdownDocument } from '../../src/markdown'

const SINGLE_SOURCE = "const greeting = 'hello'\n\nconst oldVal = 1\nconst nextVal = 2"

const MULTI_ITEMS: readonly CodeBoxItem[] = [
  { id: 'ts', label: 'app.ts', fileName: 'app.ts', code: 'export const x = 1', wrap: true },
  { id: 'patch', label: 'fix.diff', language: 'diff', code: '-old()\n+new()' },
]

const LONG_CODE = Array.from({ length: 16 }, (_, i) => `const n${i} = ${i}`).join('\n')

const SAMPLE_TS_DOC = [
  'export function formatTotal(amount: number, currency: string): string {',
  '  return `${currency} ${amount.toFixed(2)}`',
  '}',
  '',
  'const summary = formatTotal(42, "EUR")',
].join('\n')

const SAMPLE_MD_DOC = [
  '# Release note',
  '',
  'Long line explaining how CodeView preserves independent undo history and selection state per docId when switching files.',
].join('\n')

const READONLY_CODE = [
  'export const VERSION = "0.0.41"',
  'export function describe(name: string) { return `${name}@${VERSION}` }',
].join('\n')

const READONLY_MD_DOC = '## First\n\nAlpha and **alpha**.\n\n## Second\n\nalpha again, [a link](#first).'

const INITIAL_EDITABLE_MD = [
  '## Draft notes',
  '',
  'Editable **markdown** paragraph.',
  '',
  '## Next steps',
  '',
  'Switch between read, edit, and split modes.',
].join('\n')

export default function CodeBoxBench() {
  const [lastCopied, setLastCopied] = React.useState('')
  const [copyCount, setCopyCount] = React.useState(0)
  const [numbers, setNumbers] = React.useState(false)
  const [forceControlled, setForceControlled] = React.useState(false)

  // CodeView state
  const codeViewRef = React.useRef<CodeViewHandle>(null)
  const [activeDoc, setActiveDoc] = React.useState<'ts' | 'md'>('ts')
  const [tsCode, setTsCode] = React.useState(SAMPLE_TS_DOC)
  const [mdCode, setMdCode] = React.useState(SAMPLE_MD_DOC)
  const [showLineNumbers, setShowLineNumbers] = React.useState(true)
  const [codeWrap, setCodeWrap] = React.useState(false)

  // MarkdownDocument state
  const [readonlyLinks, setReadonlyLinks] = React.useState<readonly string[]>([])
  const [editableDoc, setEditableDoc] = React.useState(INITIAL_EDITABLE_MD)
  const [editableLinks, setEditableLinks] = React.useState<readonly string[]>([])

  const recordCopied = React.useCallback((value: string) => {
    setLastCopied(value.replace(/\n/g, '\\n'))
    setCopyCount((n) => n + 1)
  }, [])

  const editorFileName = activeDoc === 'ts' ? 'src/sample.ts' : 'docs/notes.md'
  const editorValue = activeDoc === 'ts' ? tsCode : mdCode
  const handleEditorChange = React.useCallback(
    (next: string) => {
      if (activeDoc === 'ts') setTsCode(next)
      else setMdCode(next)
    },
    [activeDoc],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Code box bench</Heading>
        <Text variant="muted" data-testid="code-box-telemetry">
          copied:{lastCopied || 'none'} copyCount:{copyCount} controlled:{String(forceControlled)} editorDoc:{activeDoc} editorLen:{editorValue.length} readonlyLinks:{readonlyLinks.length ? readonlyLinks.join(',') : 'none'} editableLen:{editableDoc.length} editableLinks:{editableLinks.length ? editableLinks.join(',') : 'none'}
        </Text>
      </Column>

      {/* 1. Single-file CodeBox: line numbers, startLine, highlight/removed/added lines, wrapToggle, copy. */}
      <Column gap="md" data-testid="codebox-single-section">
        <Heading level={2}>Single-file code box</Heading>
        <CodeBox
          fileName="src/greet.ts"
          code={SINGLE_SOURCE}
          lineNumbers
          startLine={10}
          highlightLines={[10]}
          removedLines={[12]}
          addedLines={[13]}
          wrapToggle
          onCopied={recordCopied}
        />
      </Column>

      <Separator decorative />

      {/* 2. Multi-file CodeBox localized in Italian with controlled clamping toggle. */}
      <Column gap="md" data-testid="codebox-multi-section">
        <Heading level={2}>Multi-file Italian code box</Heading>
        <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
          <CodeBox
            wrapToggle
            items={MULTI_ITEMS}
            activeTab={forceControlled ? 'removed-id' : undefined}
            wrap={forceControlled ? false : undefined}
            onCopied={recordCopied}
          />
        </WordsProvider>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={forceControlled}
            onClick={() => setForceControlled((v) => !v)}
          >
            Apply stale controlled props
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. Height-capped CodeBox (`maxHeight={160}`) with Show all / Show less. */}
      <Column gap="md" data-testid="codebox-capped-section">
        <Heading level={2}>Height-capped code box</Heading>
        <CodeBox fileName="long.ts" code={LONG_CODE} maxHeight={160} onCopied={recordCopied} lineNumbers={numbers}
          contextualActions actions={<Button variant="ghost" size="xs" aria-pressed={numbers} onClick={() => setNumbers(!numbers)}>Lines</Button>} />
      </Column>

      <Separator decorative />

      {/* 4. CodeView: real CodeMirror 6 editable + read-only views with line numbers, wrap, docId switching & theme sync. */}
      <Column gap="md" data-testid="codeview-section">
        <Heading level={2}>Code view</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showLineNumbers}
            onClick={() => setShowLineNumbers((v) => !v)}
          >
            Toggle line numbers
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={codeWrap}
            onClick={() => setCodeWrap((v) => !v)}
          >
            Toggle code wrap
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveDoc((prev) => (prev === 'ts' ? 'md' : 'ts'))}
          >
            Switch editor file
          </Button>
        </Cluster>
        <div data-testid="codeview-editable">
          <CodeView
            ref={codeViewRef}
            aria-label="Editable code view"
            fileName={editorFileName}
            docId={editorFileName}
            value={editorValue}
            onChange={handleEditorChange}
            lineNumbers={showLineNumbers}
            wrap={codeWrap}
          />
        </div>
        <div data-testid="codeview-readonly">
          <CodeView
            aria-label="Read-only code view"
            fileName="src/readonly.ts"
            value={READONLY_CODE}
            readOnly
          />
        </div>
      </Column>

      <Separator decorative />

      {/* 5. Read-only Italian MarkdownDocument (`Appunti`): outline, Ctrl+F search, stepping, empty result & internal anchor. */}
      <Column gap="md" data-testid="md-doc-readonly-section">
        <Heading level={2}>Read-only Italian markdown document</Heading>
        <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
          <MarkdownDocument
            aria-label="Appunti"
            value={READONLY_MD_DOC}
            onLink={(href) => setReadonlyLinks((prev) => [...prev, href])}
          />
        </WordsProvider>
      </Column>

      <Separator decorative />

      {/* 6. Editable MarkdownDocument toggling Read / Edit / Split modes cleanly. */}
      <Column gap="md" data-testid="md-doc-editable-section">
        <Heading level={2}>Editable markdown document</Heading>
        <MarkdownDocument
          aria-label="Release draft"
          docId="release-draft"
          value={editableDoc}
          onChange={setEditableDoc}
          onLink={(href) => setEditableLinks((prev) => [...prev, href])}
        />
      </Column>
    </Column>
  )
}
