// Isolated bench for `@acaprino/sigrid/rich-text`: `RichTextField` (toolbar formatting, external `value` swap
// aborting `suggestReplacement` without adding an undo step, delayed-echo protection), `RichTextEditor` (typing,
// formatting, case transform, expandable secondary toolbar + imperative `expandToolbar`/`exportData` handle,
// Find & Replace, Hyperlink validation, Table grid popover, Source/Split/Fullscreen modes, `FormField`
// `aria-labelledby`, live `TableView` attributes, and controlled HTML <-> Markdown `editMode` switch), and
// `EmailComposer` (recipient validation, contacts autocomplete, Cc/Bcc toggle, subject, rich body, attachments, send).
import * as React from 'react'
import { Badge, Button, Cluster, Column, Heading, Icon, Separator, Text } from '../../src/primitives'
import { FormField } from '../../src/components'
import {
  EMAIL_EDITOR_TOOLBAR,
  EMPTY_EMAIL,
  EmailComposer,
  RichTextEditor,
  RichTextField,
  type EmailDraft,
  type RichTextEditorHandle,
  type RichTextEditorMode,
} from '../../src/rich-text'

const INITIAL_SPEC_HTML =
  '<h2>Product brief</h2><table data-alt-rows="" data-dashed="" data-resizable="false"><tbody><tr><th><p>Col</p></th><th><p>Owner</p></th></tr><tr><td><p>Val</p></td><td><p>Ada</p></td></tr></tbody></table>'

const MAIL_CONTACTS = ['ada@example.com', 'grace@example.com', 'alan@example.com'] as const
const MAIL_NAMES: Readonly<Record<string, string>> = {
  'ada@example.com': 'Ada Lovelace',
  'grace@example.com': 'Grace Hopper',
  'alan@example.com': 'Alan Turing',
}
const displayContact = (address: string) => MAIL_NAMES[address] ?? address

export default function RichTextBench() {
  // 1. RichTextField state (external value swap, abortable suggestion review, delayed echo protection)
  const [draftHtml, setDraftHtml] = React.useState('<p>Draft A</p>')
  const [fieldChanges, setFieldChanges] = React.useState(0)
  const [abortedCount, setAbortedCount] = React.useState(0)
  const [deferSync, setDeferSync] = React.useState(false)
  const [echoCount, setEchoCount] = React.useState(0)
  const echoQueueRef = React.useRef<string[]>([])
  const pendingResolveRef = React.useRef<((text: string) => void) | null>(null)

  const suggestReplacement = React.useCallback((_selected: string, signal: AbortSignal) => {
    return new Promise<string>((resolve) => {
      pendingResolveRef.current = resolve
      signal.addEventListener(
        'abort',
        () => {
          setAbortedCount((n) => n + 1)
        },
        { once: true },
      )
    })
  }, [])

  const handleFieldChange = (html: string) => {
    setFieldChanges((n) => n + 1)
    if (deferSync) {
      echoQueueRef.current.push(html)
      setEchoCount(echoQueueRef.current.length)
      return
    }
    setDraftHtml(html)
  }

  const toggleDeferSync = () => {
    const next = !deferSync
    setDeferSync(next)
    if (next) {
      echoQueueRef.current = []
      setEchoCount(0)
      setDraftHtml('<p>One</p>')
    }
  }

  const deliverFirstEcho = () => {
    const first = echoQueueRef.current[0]
    if (first !== undefined) setDraftHtml(first)
  }

  const resolvePendingSuggestion = () => {
    const finish = pendingResolveRef.current
    pendingResolveRef.current = null
    finish?.('Late edit to A')
  }

  // 2. Main RichTextEditor state + imperative handle
  const editorRef = React.useRef<RichTextEditorHandle>(null)
  const [docHtml, setDocHtml] = React.useState('')
  const [exportLog, setExportLog] = React.useState('none')
  const [handleMd, setHandleMd] = React.useState('')

  // 3. FormField + RichTextEditor controlled HTML <-> Markdown switch + live TableView attributes
  const [specDoc, setSpecDoc] = React.useState(INITIAL_SPEC_HTML)
  const [showNotes, setShowNotes] = React.useState(false)
  const [specMode, setSpecMode] = React.useState<RichTextEditorMode>('html')

  // 4. EmailComposer state (its `Send` button is the sole solid primary action on the page per R3)
  const [mailDraft, setMailDraft] = React.useState<EmailDraft>(EMPTY_EMAIL)
  const [mailAttachments, setMailAttachments] = React.useState<string[]>([])
  const [mailSentCount, setMailSentCount] = React.useState(0)
  const [lastSentSummary, setLastSentSummary] = React.useState('none')

  const attachSampleFile = () => {
    setMailAttachments((prev) => (prev.includes('budget.pdf') ? prev : [...prev, 'budget.pdf']))
  }

  const removeAttachment = (file: string) => {
    setMailAttachments((prev) => prev.filter((item) => item !== file))
  }

  const handleMailSend = (draft: EmailDraft) => {
    setMailSentCount((n) => n + 1)
    setLastSentSummary(
      `to:${draft.to.join(',')} cc:${draft.cc.join(',')} bcc:${draft.bcc.join(',')} subj:${draft.subject} files:${mailAttachments.length}`,
    )
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Rich text bench</Heading>
        <Text variant="muted" data-testid="rich-text-telemetry">
          fieldChanges:{fieldChanges} aborted:{abortedCount} deferred:{String(deferSync)} echoes:{echoCount}{' '}
          export:{exportLog} specMode:{specMode} mailSent:{mailSentCount} mailFiles:{mailAttachments.length}
        </Text>
      </Column>

      {/* 1. RichTextField: formatting toolbar, external value swap + aborted suggestion, delayed echo protection */}
      <Column as="section" gap="md" data-testid="rich-text-field-section" data-field-html={draftHtml}>
        <Heading level={2}>RichTextField</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setDraftHtml('<p>Draft B</p>')}>
            Open B
          </Button>
          <Button variant="outline" size="sm" onClick={resolvePendingSuggestion}>
            Resolve suggestion
          </Button>
          <Button variant="outline" size="sm" aria-pressed={deferSync} onClick={toggleDeferSync}>
            Defer sync
          </Button>
          <Button variant="outline" size="sm" onClick={deliverFirstEcho}>
            Deliver first echo
          </Button>
        </Cluster>
        <RichTextField
          aria-label="Draft notes"
          value={draftHtml}
          onChange={handleFieldChange}
          suggestReplacement={suggestReplacement}
        />
      </Column>

      <Separator decorative />

      {/* 2. RichTextEditor: typing, marks, case transform, secondary toolbar, find/replace, link, table, source/split/fullscreen */}
      <Column
        as="section"
        gap="md"
        data-testid="rich-text-editor-section"
        data-editor-html={docHtml}
        data-editor-md={handleMd}
      >
        <Heading level={2}>RichTextEditor</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => editorRef.current?.expandToolbar()}>
            Expand toolbar handle
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setHandleMd(editorRef.current?.exportData('markdown') ?? '')}
          >
            Read markdown handle
          </Button>
        </Cluster>
        <RichTextEditor
          ref={editorRef}
          aria-label="Document"
          value={docHtml}
          onChange={setDocHtml}
          showCharCount
          placeholder="Write a document…"
          onExport={(format, content) => setExportLog(`${format}:${content.length}`)}
        />
      </Column>

      <Separator decorative />

      {/* 2b. Autosave with a long interval: closing the editor before the timer must still write the draft. Its toolbar
          is a message's, without subscript and superscript. */}
      <Column as="section" gap="md" data-testid="rich-text-autosave-section">
        <Heading level={2}>Autosave on close</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={showNotes} onClick={() => setShowNotes((v) => !v)}>
            Toggle autosave notes
          </Button>
        </Cluster>
        {showNotes ? (
          <RichTextEditor aria-label="Autosave notes" toolbarItems={EMAIL_EDITOR_TOOLBAR} autoSave autoSaveKey="bench-autosave-notes" autoSaveIntervalMs={60_000} placeholder="Notes…" />
        ) : null}
      </Column>

      <Separator decorative />

      {/* 3. FormField aria-labelledby wiring + controlled HTML <-> Markdown editMode switch + live TableView attrs */}
      <Column
        as="section"
        gap="md"
        data-testid="rich-text-editor-form-section"
        data-spec-doc={specDoc}
        data-spec-mode={specMode}
      >
        <Heading level={2}>FormField and edit mode switch</Heading>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={specMode === 'markdown'}
            onClick={() => setSpecMode((mode) => (mode === 'html' ? 'markdown' : 'html'))}
          >
            Switch edit mode
          </Button>
        </Cluster>
        <FormField label="Article body" help="Switches between HTML and Markdown without escaping structure.">
          <RichTextEditor
            value={specDoc}
            onChange={setSpecDoc}
            editMode={specMode}
            toolbarViewMode="toggle"
            defaultToolbarExpanded={false}
          />
        </FormField>
      </Column>

      <Separator decorative />

      {/* 4. EmailComposer: recipient validation, contacts, Cc/Bcc toggle, subject, rich body, attachments & send */}
      <Column as="section" gap="md" data-testid="email-composer-section" data-mail-sent={lastSentSummary}>
        <Heading level={2}>EmailComposer</Heading>
        <EmailComposer
          value={mailDraft}
          onChange={setMailDraft}
          contacts={MAIL_CONTACTS}
          display={displayContact}
          onSend={handleMailSend}
          tools={
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Attach file" onClick={attachSampleFile}>
              <Icon name="attach" />
            </Button>
          }
          attachments={
            mailAttachments.length > 0 ? (
              <Cluster gap="sm" align="center" wrap>
                {mailAttachments.map((file) => (
                  <Cluster key={file} gap="xs" align="center">
                    <Badge variant="secondary">{file}</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove ${file}`}
                      onClick={() => removeAttachment(file)}
                    >
                      <Icon name="close" />
                    </Button>
                  </Cluster>
                ))}
              </Cluster>
            ) : null
          }
        />
      </Column>
    </Column>
  )
}
