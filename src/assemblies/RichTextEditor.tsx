// Full-featured WYSIWYG HTML and Markdown document editor (`@acaprino/sigrid/rich-text`). Inspired functionally by
// Smart UI React Editor (htmlelements.com/react/editor) and built natively on Sigrid's tokens, controls, icons, and
// TipTap/ProseMirror engine (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/pm/tables`) with zero extra packages.
// Supports rich text formatting, bundled font families and sizes, Sigrid colour swatches, case transforms, headings,
// alignments, lists, indentation, interactive tables with cell styling and column resizing, resizable captioned images,
// hyperlinks, docked Find & Replace, contextual inline toolbars, dynamic context menus, HTML/Markdown source and split
// views, fullscreen mode, HTML sanitization, configurable paste formats, auto-save drafts, character/word counts,
// printing, export, and AI selection review.
import * as React from 'react'
import { EditorContent, getMarkRange, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { NodeSelection, TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { Icon } from '../icons'
import { ensureStyle } from '../internal/look'
import { FIELD_HOVER_DATA, FIELD_SURFACE } from '../lib/field'
import { FOCUS_WITHIN_FIELD } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import {
  HyperlinkDialog,
  ImageDialog,
  SearchReplaceBar,
  TableDialog,
  type HyperlinkDialogValues,
  type ImageDialogValues,
  type TableDialogValues,
} from './rich-text-dialogs'
import {
  EDITOR_SEARCH_KEY,
  EditorImage,
  EditorIndent,
  EditorInlineImage,
  EditorPlaceholder,
  EditorSearch,
  EditorSubscript,
  EditorSuperscript,
  EditorTable,
  EditorTableCell,
  EditorTableHeader,
  EditorTableRow,
  EditorTextAlign,
  EditorTextStyle,
  clearSelectionFormatting,
  getActiveEditorImage,
  getActiveTable,
  insertEditorTable,
  isEditorInTable,
  replaceActiveSearchMatch,
  replaceAllSearchMatches,
  runTableCommand,
  setEditorSearch,
  transformSelectedTextCase,
  updateActiveTable,
  type EditorImageAttrs,
} from './rich-text-extensions'
import { editorHtml } from './rich-text-html'
import {
  DEFAULT_RICH_TEXT_TOOLBAR,
  countTextStats,
  escapeHtml,
  htmlToMarkdown,
  isSafeEditorUrl,
  markdownToHtml,
  sanitizeEditorHtml,
  type RichTextEditorContextMenuMode,
  type RichTextEditorExportFormat,
  type RichTextEditorMode,
  type RichTextEditorPasteFormat,
  type RichTextEditorToolbarItem,
  type RichTextEditorToolbarMode,
  type RichTextEditorToolbarViewMode,
  type RichTextEditorViewMode,
} from './rich-text-model'
import {
  EditorContextMenu,
  EditorInlineToolbar,
  EditorMainToolbar,
  type EditorContextMenuState,
  type EditorToolbarActions,
} from './rich-text-toolbars'
import { useSourcePaste } from './editor-paste'
import { useRichPaste } from './rich-text-paste'
import { SelectionReview } from './selection-review'
import richTextCss from './rich-text.css?inline'

const RICH_TEXT_STYLE_ID = 'sigrid-rich-text-look'

export type RichTextEditorHandle = {
  focus: () => void
  getHTML: () => string
  getMarkdown: () => string
  getText: () => string
  setContent: (content: string) => void
  clearContent: () => void
  insertHTML: (html: string) => void
  exportData: (format: RichTextEditorExportFormat) => string
  print: () => void
  expandToolbar: () => void
  collapseToolbar: () => void
  openSearch: (withReplace?: boolean) => void
  toggleFullscreen: () => void
}

export type RichTextEditorProps = {
  /** Controlled content: HTML when `editMode="html"` (default) or Markdown when `editMode="markdown"`. */
  value?: string | undefined
  /** Initial content when uncontrolled. */
  defaultValue?: string | undefined
  /** Called on every document edit with sanitized HTML or Markdown according to `editMode`. */
  onChange?: ((value: string) => void) | undefined
  /** Editing format (`html` default, or `markdown`). */
  editMode?: RichTextEditorMode | undefined
  /** Controlled visual/source/split view mode. */
  viewMode?: RichTextEditorViewMode | undefined
  /** Initial view mode when uncontrolled. Default `'visual'`. */
  defaultViewMode?: RichTextEditorViewMode | undefined
  onViewModeChange?: ((mode: RichTextEditorViewMode) => void) | undefined
  /**
   * Ordered toolbar items and `'\|'` separators. Defaults to the full Smart UI-aligned set. Subscript and superscript
   * also have keys (Ctrl+=, Ctrl+Shift+=), which work only where the toolbar offers the tool.
   */
  toolbarItems?: readonly RichTextEditorToolbarItem[] | undefined
  /** `'menu'` (default) or `'ribbon'` single-line strip. */
  toolbarMode?: RichTextEditorToolbarMode | undefined
  /** `'toggle'` (expandable secondary row, default), `'multiRow'`, or `'scroll'`. */
  toolbarViewMode?: RichTextEditorToolbarViewMode | undefined
  /** Whether the expandable secondary toolbar row starts open when `toolbarViewMode="toggle"`. Default `true`. */
  defaultToolbarExpanded?: boolean | undefined
  /** Keep the toolbar pinned at the top while scrolling long documents. */
  toolbarSticky?: boolean | undefined
  /** Hide the top toolbar completely. */
  hideToolbar?: boolean | undefined
  /** Hide the floating contextual inline toolbar on selection, links, images, and tables. */
  hideInlineToolbar?: boolean | undefined
  /** `'default'` (dynamic editor context menu) or `'browser'` (native browser menu). */
  contextMenu?: RichTextEditorContextMenuMode | undefined
  /** Sanitize incoming and exported HTML against active tags, `on*` handlers, and unsafe URLs. Default `true`. */
  sanitized?: boolean | undefined
  /** Fix the paste policy. Omit to let the person choose in the toolbar (initially keep formatting). */
  pasteFormat?: RichTextEditorPasteFormat | undefined
  /** Show live word and character counts in the editor footer. */
  showCharCount?: boolean | undefined
  /** Optional soft/hard character count budget shown in the footer when `showCharCount` is enabled. */
  maxCharCount?: number | null | undefined
  /** Disable the docked `Ctrl+F` search and replace bar. */
  disableSearchBar?: boolean | undefined
  /** Placeholder shown when the document is empty. */
  placeholder?: string | undefined
  /** Prevent editing while keeping selection, scrolling, and source preview readable. */
  readOnly?: boolean | undefined
  /** Disable the entire editor. */
  disabled?: boolean | undefined
  /** Enable browser spellcheck in the editable document. Default `true`. */
  spellCheck?: boolean | undefined
  /** Persist drafts automatically to `localStorage` under `autoSaveKey` (zero-loss ADHD continuity). */
  autoSave?: boolean | undefined
  /** Storage key used when `autoSave` is enabled. */
  autoSaveKey?: string | undefined
  /** Debounce interval in ms for auto-saving drafts. Default `600`. */
  autoSaveIntervalMs?: number | undefined
  /** Custom uploader for local image files chosen in the Image dialog; defaults to data URL embedding. */
  onUploadImage?: ((file: File) => string | Promise<string>) | undefined
  /** Called when the user triggers Export from the toolbar (in addition to triggering a file download when omitted). */
  onExport?: ((format: RichTextEditorExportFormat, content: string) => void) | undefined
  /** Optional AI-assisted inline selection review (`SelectionReview`). */
  suggestReplacement?: ((selected: string, signal: AbortSignal) => string | Promise<string>) | undefined
  /** Imperative ref exposing editor methods (`getHTML`, `getMarkdown`, `exportData`, `print`, `expandToolbar`, etc.). */
  ref?: React.Ref<RichTextEditorHandle> | undefined
  id?: string | undefined
  'aria-label'?: string | undefined
  'aria-describedby'?: string | undefined
  'aria-invalid'?: boolean | 'true' | 'false' | undefined
  required?: boolean | undefined
  className?: string | undefined
}

const REMEMBERED = 64
const SCHEMA_ATTR_OR_ACTIVE_TAG_RE =
  /\s(?:on[a-z]+|href|src|style|target)\s*=|<(?:script|style|iframe|object|embed|applet|form|input|button|textarea|select|option|link|meta|base|svg|math|template)\b/i

function toInternalHtml(value: string, editMode: RichTextEditorMode, sanitized: boolean): string {
  const html = editMode === 'markdown' ? markdownToHtml(value) : value
  return sanitized ? sanitizeEditorHtml(html) : html
}

function fromInternalHtml(html: string, editMode: RichTextEditorMode, sanitized: boolean, fromSchema = false): string {
  const clean =
    sanitized && (!fromSchema || editMode === 'markdown' || SCHEMA_ATTR_OR_ACTIVE_TAG_RE.test(html))
      ? sanitizeEditorHtml(html)
      : html
  return editMode === 'markdown' ? htmlToMarkdown(clean) : clean
}

const FooterStats = React.memo(function FooterStats({
  editor,
  maxCharCount,
  savedIndicator,
  saveError,
}: {
  editor: Editor
  maxCharCount: number | null | undefined
  savedIndicator: boolean
  saveError: boolean
}) {
  const words = useWords()
  const ed = words.richTextEditor
  const stats = useEditorState({
    editor,
    selector: ({ editor: now }) => countTextStats(now.getText()),
  })
  const over = Boolean(maxCharCount && stats.characters > maxCharCount)
  return (
    <div
      data-slot="rich-text-editor-footer"
      className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper-2 px-3 py-1 text-xs text-ink-mute tabular-nums"
    >
      <div className="flex items-center gap-3">
        <span>{ed.wordCount(stats.words)}</span>
        <span className={cn(over && 'font-medium text-destructive')}>
          {ed.charCount(stats.characters, maxCharCount)}
        </span>
      </div>
      {saveError ? (
        <span role="alert" className="inline-flex items-center gap-1 font-medium text-destructive">
          {words.saveStatus.failed}
        </span>
      ) : savedIndicator ? (
        <span role="status" aria-live="polite" className="inline-flex items-center gap-1 text-ink-soft">
          <Icon name="check" className="size-3.5" />
          {ed.saved}
        </span>
      ) : null}
    </div>
  )
})

function triggerDownload(filename: string, content: string, mime: string) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function RichTextEditor({
  value,
  defaultValue = '',
  onChange,
  editMode = 'html',
  viewMode: viewModeProp,
  defaultViewMode = 'visual',
  onViewModeChange,
  toolbarItems = DEFAULT_RICH_TEXT_TOOLBAR,
  toolbarMode = 'menu',
  toolbarViewMode = 'toggle',
  defaultToolbarExpanded = true,
  toolbarSticky = false,
  hideToolbar = false,
  hideInlineToolbar = false,
  contextMenu = 'default',
  sanitized = true,
  pasteFormat,
  showCharCount = false,
  maxCharCount = null,
  disableSearchBar = false,
  placeholder = '',
  readOnly = false,
  disabled = false,
  spellCheck = true,
  autoSave = false,
  autoSaveKey = 'sigrid-rich-text-draft',
  autoSaveIntervalMs = 600,
  onUploadImage,
  onExport,
  suggestReplacement,
  ref,
  id,
  required = false,
  className,
  ...aria
}: RichTextEditorProps) {
  const edWords = useWords().richTextEditor
  const editable = !disabled && !readOnly

  React.useLayoutEffect(() => {
    if (typeof document !== 'undefined') ensureStyle(document, RICH_TEXT_STYLE_ID, richTextCss)
  }, [])

  const initialExternal = React.useMemo(() => {
    if (value !== undefined) return value
    if (autoSave && typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(autoSaveKey)
        if (stored !== null) return stored
      } catch {
        // Storage may be unavailable in restricted contexts.
      }
    }
    return defaultValue
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [internalViewMode, setInternalViewMode] = React.useState<RichTextEditorViewMode>(defaultViewMode)
  const viewMode = viewModeProp ?? internalViewMode
  const setViewMode = React.useCallback(
    (next: RichTextEditorViewMode) => {
      if (viewModeProp === undefined) setInternalViewMode(next)
      onViewModeChange?.(next)
    },
    [viewModeProp, onViewModeChange],
  )

  const [toolbarExpanded, setToolbarExpanded] = React.useState(defaultToolbarExpanded)
  const handleToggleExpanded = React.useCallback(() => setToolbarExpanded((prev) => !prev), [])
  const [fullscreen, setFullscreen] = React.useState(false)
  const [sourceDraft, setSourceDraft] = React.useState(() => initialExternal)
  const sourceRef = React.useRef<HTMLTextAreaElement>(null)
  const [sourceFocused, setSourceFocused] = React.useState(false)
  const focusSource = React.useCallback(() => sourceRef.current?.focus(), [])
  const sourcePaste = useSourcePaste(editMode === 'markdown', editable && viewMode !== 'visual', focusSource)
  const [savedIndicator, setSavedIndicator] = React.useState(false)
  const [saveError, setSaveError] = React.useState(false)
  const [clipboardError, setClipboardError] = React.useState<string | null>(null)

  // Modal & popover states
  const [linkDialog, setLinkDialog] = React.useState<{ open: boolean; editing: boolean; initial: HyperlinkDialogValues }>({
    open: false,
    editing: false,
    initial: { href: '', text: '', title: '', target: '_blank' },
  })
  const [tableDialog, setTableDialog] = React.useState<{ open: boolean; editing: boolean; initial: TableDialogValues }>({
    open: false,
    editing: false,
    initial: { cols: 3, rows: 3, width: '', height: '', header: true, altRows: false, dashedBorders: false, resizable: true },
  })
  const [imageDialog, setImageDialog] = React.useState<{ open: boolean; editing: boolean; initial: ImageDialogValues }>({
    open: false,
    editing: false,
    initial: { src: '', width: '', height: '', alt: '', title: '', caption: '', display: 'block', align: 'center', resizable: true },
  })

  // Search & Replace state
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [showReplace, setShowReplace] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [replacement, setReplacement] = React.useState('')
  const [caseSensitive, setCaseSensitive] = React.useState(false)
  const searchInputRef = React.useRef<HTMLInputElement | null>(null)

  const [contextMenuState, setContextMenuState] = React.useState<EditorContextMenuState | null>(null)

  const canvasRef = React.useRef<HTMLDivElement | null>(null)
  const latestOnChange = React.useRef(onChange)
  const latestMode = React.useRef({ editMode, sanitized, viewMode })
  // The tools on offer, read when a key is pressed: an open editor does not take its extensions again.
  const latestTools = React.useRef(toolbarItems)
  React.useLayoutEffect(() => {
    latestOnChange.current = onChange
    latestMode.current = { editMode, sanitized, viewMode }
    latestTools.current = hideToolbar ? [] : toolbarItems
  }, [onChange, editMode, sanitized, viewMode, hideToolbar, toolbarItems])

  const sent = React.useRef<string[]>([])
  const prevEditModeRef = React.useRef<RichTextEditorMode>(editMode)
  const prevValueRef = React.useRef<string | undefined>(value)
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingSave = React.useRef<{ key: string; value: string } | null>(null)
  const [fieldLabel, setFieldLabel] = React.useState<{ control: string; label: string } | null>(null)

  const extensions = React.useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: {
          openOnClick: false,
          autolink: true,
          isAllowedUri: (href) => isSafeEditorUrl(href, false),
          HTMLAttributes: { rel: 'noopener noreferrer' },
        },
      }),
      EditorTextStyle,
      EditorSubscript.configure({ offered: () => latestTools.current.includes('subscript') }),
      EditorSuperscript.configure({ offered: () => latestTools.current.includes('superscript') }),
      EditorTextAlign,
      EditorIndent,
      EditorTable,
      EditorTableRow,
      EditorTableCell,
      EditorTableHeader,
      EditorInlineImage,
      EditorImage,
      EditorSearch,
      EditorPlaceholder.configure({ text: placeholder }),
    ],
    [placeholder],
  )

  const ariaLabel = aria['aria-label']
  const ariaDescribedBy = aria['aria-describedby']
  const ariaInvalid = aria['aria-invalid']
  const matchedLabelId = !ariaLabel && fieldLabel && fieldLabel.control === id ? fieldLabel.label : undefined

  const attributes = React.useMemo<Record<string, string>>(() => {
    const attrs: Record<string, string> = {
      role: 'textbox',
      'aria-multiline': 'true',
      spellcheck: String(spellCheck),
      class: 'px-4 py-3 text-sm pointer-coarse:text-base text-ink',
    }
    if (id) attrs['id'] = id
    if (ariaLabel !== undefined) attrs['aria-label'] = String(ariaLabel)
    else if (matchedLabelId) attrs['aria-labelledby'] = matchedLabelId
    else attrs['aria-label'] = edWords.label
    if (ariaDescribedBy !== undefined) attrs['aria-describedby'] = String(ariaDescribedBy)
    if (ariaInvalid !== undefined) attrs['aria-invalid'] = String(ariaInvalid)
    if (required) attrs['aria-required'] = 'true'
    if (disabled) attrs['aria-disabled'] = 'true'
    if (readOnly) attrs['aria-readonly'] = 'true'
    return attrs
  }, [id, spellCheck, ariaLabel, matchedLabelId, edWords.label, ariaDescribedBy, ariaInvalid, required, disabled, readOnly])

  const emitChange = React.useCallback(
    (externalValue: string, fromSource = false) => {
      sent.current.push(externalValue)
      if (sent.current.length > REMEMBERED) sent.current.shift()
      if (!fromSource && latestMode.current.viewMode !== 'visual') {
        setSourceDraft(externalValue)
      }
      latestOnChange.current?.(externalValue)
      if (autoSave && typeof window !== 'undefined') {
        if (saveTimer.current) clearTimeout(saveTimer.current)
        pendingSave.current = { key: autoSaveKey, value: externalValue }
        saveTimer.current = setTimeout(() => {
          pendingSave.current = null
          try {
            window.localStorage.setItem(autoSaveKey, externalValue)
            setSavedIndicator(true)
            setSaveError(false)
          } catch {
            setSavedIndicator(false)
            setSaveError(true)
          }
        }, autoSaveIntervalMs)
      }
    },
    [autoSave, autoSaveKey, autoSaveIntervalMs],
  )

  // A draft still waiting for its timer is written when the editor goes away or the page is hidden, never dropped.
  React.useEffect(() => {
    const flush = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = null
      const pending = pendingSave.current
      pendingSave.current = null
      if (!pending) return
      try {
        window.localStorage.setItem(pending.key, pending.value)
      } catch {
        // Storage full or refused: nothing left to tell on the way out.
      }
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  const initialContent = React.useMemo(
    () => toInternalHtml(initialExternal, editMode, sanitized),
    [], // eslint-disable-line react-hooks/exhaustive-deps -- initial document parsed once on mount
  )

  const editorProps = React.useMemo(() => ({ attributes }), [attributes])

  const editor = useEditor({
    extensions,
    editorProps,
    content: initialContent,
    immediatelyRender: false,
    editable,
    shouldRerenderOnTransaction: false,
    onUpdate: ({ editor: now }) => {
      const { editMode: mode, sanitized: safe, viewMode: vm } = latestMode.current
      if (!latestOnChange.current && !autoSave && vm === 'visual') return
      emitChange(fromInternalHtml(editorHtml(now, mode), mode, safe, true))
    },
  })
  const paste = useRichPaste(editor, editable && viewMode !== 'source', pasteFormat)

  // Keep live ProseMirror root DOM ARIA attributes synchronized across post-mount FormField label discovery & prop updates
  React.useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return
    const dom = editor.view.dom
    const managedKeys = [
      'id',
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-invalid',
      'aria-required',
      'aria-disabled',
      'aria-readonly',
      'spellcheck',
    ] as const
    for (const key of managedKeys) {
      const next = attributes[key]
      if (next !== undefined) dom.setAttribute(key, next)
      else dom.removeAttribute(key)
    }
  }, [editor, attributes])

  // Sync editable state & FormField label association
  React.useEffect(() => {
    if (!editor) return
    const ownerDoc = editor.view.dom.ownerDocument ?? document
    const label = id && ariaLabel === undefined ? ownerDoc.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`) : null
    if (label && id) {
      if (!label.id) label.id = `${id}-label`
      setFieldLabel((prev) => (prev && prev.control === id && prev.label === label.id ? prev : { control: id, label: label.id }))
    } else {
      setFieldLabel((prev) => (prev ? null : prev))
    }
    editor.setEditable(editable, false)
    if (!label) return
    const focus = () => editor.commands.focus()
    label.addEventListener('click', focus)
    return () => label.removeEventListener('click', focus)
  }, [editor, id, editable, ariaLabel])

  // Sync external controlled `value` and `editMode` transitions without corrupting content or polluting undo history
  React.useEffect(() => {
    if (!editor) return
    const modeChanged = prevEditModeRef.current !== editMode
    const valueChanged = prevValueRef.current !== value
    prevEditModeRef.current = editMode
    prevValueRef.current = value

    if (modeChanged && (!valueChanged || value === undefined)) {
      const converted = fromInternalHtml(editorHtml(editor, editMode), editMode, sanitized, true)
      sent.current.push(converted)
      if (sent.current.length > REMEMBERED) sent.current.shift()
      prevValueRef.current = converted
      if (latestMode.current.viewMode !== 'visual') setSourceDraft(converted)
      if (value !== undefined) latestOnChange.current?.(converted)
      return
    }

    if (value === undefined) return
    const at = sent.current.indexOf(value)
    if (at >= 0) {
      sent.current = sent.current.slice(at + 1)
      return
    }
    sent.current = []
    if (latestMode.current.viewMode !== 'visual') setSourceDraft(value)
    const nextHtml = toInternalHtml(value, editMode, sanitized)
    if (nextHtml !== editorHtml(editor, editMode)) {
      editor.chain().setMeta('addToHistory', false).setContent(nextHtml, { emitUpdate: false }).run()
    }
  }, [editor, value, editMode, sanitized])

  // Populate source textarea lazily only when source or split view is visible
  React.useEffect(() => {
    if (!editor || viewMode === 'visual') return
    setSourceDraft(fromInternalHtml(editorHtml(editor, editMode), editMode, sanitized, true))
  }, [editor, viewMode, editMode, sanitized])

  // Live search state snapshot
  const searchState = useEditorState({
    editor,
    selector: ({ editor: now }) => {
      if (!now) return { activeIndex: 0, total: 0 }
      const s = EDITOR_SEARCH_KEY.getState(now.state)
      return { activeIndex: s?.activeIndex ?? 0, total: s?.matches.length ?? 0 }
    },
  })

  const openSearch = React.useCallback(
    (withReplace = false) => {
      if (disableSearchBar) return
      setSearchOpen(true)
      if (withReplace && editable) setShowReplace(true)
      requestAnimationFrame(() => searchInputRef.current?.focus())
    },
    [disableSearchBar, editable],
  )

  const closeSearch = React.useCallback(() => {
    setSearchOpen(false)
    setSearchQuery('')
    if (editor) {
      setEditorSearch(editor, { query: '', activeIndex: 0 })
      editor.commands.focus()
    }
  }, [editor])

  const openLinkDialog = React.useCallback(() => {
    if (!editor) return
    const editing = editor.isActive('link')
    const attrs = editor.getAttributes('link') as { href?: string; title?: string; target?: string }
    const { from, to, $from } = editor.state.selection
    // Applying changes the whole link, so the dialog shows its words, also with only the caret in it.
    const link = editing ? getMarkRange($from, $from.doc.type.schema.marks.link!) : undefined
    const selectedText = editor.state.doc.textBetween(link?.from ?? from, link?.to ?? to, ' ')
    setLinkDialog({
      open: true,
      editing,
      initial: {
        href: attrs.href ?? '',
        text: selectedText,
        title: attrs.title ?? '',
        target: attrs.target ?? '_blank',
      },
    })
  }, [editor])

  const openTableDialog = React.useCallback(
    (editing: boolean) => {
      if (!editor) return
      const active = editing ? getActiveTable(editor) : null
      setTableDialog({
        open: true,
        editing: Boolean(active),
        initial: active
          ? {
              cols: active.cols,
              rows: active.rows,
              width: active.attrs.width ?? '',
              height: active.attrs.height ?? '',
              header: active.hasHeaderRow,
              altRows: active.attrs.altRows,
              dashedBorders: active.attrs.dashedBorders,
              resizable: active.attrs.resizable,
            }
          : { cols: 3, rows: 3, width: '', height: '', header: true, altRows: false, dashedBorders: false, resizable: true },
      })
    },
    [editor],
  )

  const openImageDialog = React.useCallback(
    (editing: boolean) => {
      if (!editor) return
      const active = editing ? getActiveEditorImage(editor)?.attrs ?? null : null
      setImageDialog({
        open: true,
        editing: Boolean(active),
        initial: active
          ? {
              src: active.src ?? '',
              width: active.width ?? '',
              height: active.height ?? '',
              alt: active.alt ?? '',
              title: active.title ?? '',
              caption: active.caption ?? '',
              display: active.display ?? 'block',
              align: active.align ?? 'center',
              resizable: active.resizable !== false,
            }
          : { src: '', width: '', height: '', alt: '', title: '', caption: '', display: 'block', align: 'center', resizable: true },
      })
    },
    [editor],
  )

  const getExportData = React.useCallback(
    (format: RichTextEditorExportFormat): string => {
      if (!editor) return ''
      const html = editorHtml(editor, format === 'markdown' ? 'markdown' : 'html')
      const rawHtml = sanitized ? sanitizeEditorHtml(html) : html
      if (format === 'html') return rawHtml
      if (format === 'markdown') return htmlToMarkdown(rawHtml)
      return editor.getText()
    },
    [editor, sanitized],
  )

  const exportDocument = React.useCallback(
    (format: RichTextEditorExportFormat) => {
      const content = getExportData(format)
      if (onExport) {
        onExport(format, content)
        return
      }
      const meta =
        format === 'html'
          ? { ext: 'html', mime: 'text/html;charset=utf-8' }
          : format === 'markdown'
            ? { ext: 'md', mime: 'text/markdown;charset=utf-8' }
            : { ext: 'txt', mime: 'text/plain;charset=utf-8' }
      triggerDownload(`document.${meta.ext}`, content, meta.mime)
    },
    [getExportData, onExport],
  )

  const printDocument = React.useCallback(() => {
    if (typeof window === 'undefined' || !editor) return
    const safeHtml = sanitizeEditorHtml(editorHtml(editor))
    const safeTitle = escapeHtml(edWords.label)
    const popup = window.open('', '_blank', 'width=800,height=600')
    if (!popup) return
    popup.opener = null
    const doc = popup.document
    doc.open()
    doc.write(
      `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data: blob:; style-src 'unsafe-inline'"><title>${safeTitle}</title><style>body{font-family:system-ui,sans-serif;padding:24px;line-height:1.5}table{border-collapse:collapse;width:100%}th,td{border:1px solid currentColor;padding:8px 12px}img{max-width:100%}</style></head><body>${safeHtml}</body></html>`,
    )
    doc.close()
    popup.addEventListener('afterprint', () => popup.close(), { once: true })
    popup.focus()
    popup.print()
  }, [editor, edWords.label])

  const toggleSourceMode = React.useCallback(() => {
    setViewMode(viewMode === 'source' ? 'visual' : 'source')
  }, [viewMode, setViewMode])

  const toggleSplitMode = React.useCallback(() => {
    setViewMode(viewMode === 'split' ? 'visual' : 'split')
  }, [viewMode, setViewMode])

  const toggleFullscreen = React.useCallback(() => {
    setFullscreen((prev) => !prev)
  }, [])

  const toolbarActions = React.useMemo<EditorToolbarActions>(
    () => ({
      openLinkDialog,
      openTableDialog,
      openImageDialog,
      openSearch,
      printDocument,
      exportDocument,
      toggleSourceMode,
      toggleSplitMode,
      toggleFullscreen,
    }),
    [openLinkDialog, openTableDialog, openImageDialog, openSearch, printDocument, exportDocument, toggleSourceMode, toggleSplitMode, toggleFullscreen],
  )

  React.useImperativeHandle(
    ref,
    () => ({
      focus: () => editor?.commands.focus(),
      getHTML: () => getExportData('html'),
      getMarkdown: () => getExportData('markdown'),
      getText: () => getExportData('text'),
      setContent: (next: string) => {
        if (!editor) return
        const html = toInternalHtml(next, editMode, sanitized)
        editor.chain().setMeta('addToHistory', false).setContent(html, { emitUpdate: false }).run()
        setSourceDraft(next)
      },
      clearContent: () => {
        editor?.chain().focus().clearContent().run()
      },
      insertHTML: (html: string) => {
        const clean = sanitized ? sanitizeEditorHtml(html) : html
        editor?.chain().focus().insertContent(clean).run()
      },
      exportData: getExportData,
      print: printDocument,
      expandToolbar: () => setToolbarExpanded(true),
      collapseToolbar: () => setToolbarExpanded(false),
      openSearch,
      toggleFullscreen,
    }),
    [editor, editMode, sanitized, getExportData, printDocument, openSearch, toggleFullscreen],
  )

  const handleSourceChange = (next: string) => {
    setSourceDraft(next)
    if (!editor || !editable) return
    const nextHtml = toInternalHtml(next, editMode, sanitized)
    editor.chain().setMeta('addToHistory', false).setContent(nextHtml, { emitUpdate: false }).run()
    emitChange(next, true)
  }

  const handleContainerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && fullscreen) {
      event.preventDefault()
      setFullscreen(false)
      return
    }
    const mod = event.ctrlKey || event.metaKey
    if (!mod || !editor) return
    const key = event.key.toLowerCase()
    if (key === 'f' && event.shiftKey) {
      event.preventDefault()
      toggleFullscreen()
    } else if (key === 'f' && !event.shiftKey && !disableSearchBar) {
      event.preventDefault()
      openSearch(false)
    } else if (key === 'h' && !event.shiftKey && !disableSearchBar && editable) {
      event.preventDefault()
      openSearch(true)
    } else if (key === 'h' && event.shiftKey) {
      event.preventDefault()
      toggleSourceMode()
    } else if (key === 'k' && editable) {
      event.preventDefault()
      openLinkDialog()
    } else if (key === 'i' && event.shiftKey && editable) {
      event.preventDefault()
      openImageDialog(false)
    } else if (key === 'e' && event.shiftKey && editable) {
      event.preventDefault()
      openTableDialog(false)
    } else if (key === 'r' && event.shiftKey && editable) {
      event.preventDefault()
      clearSelectionFormatting(editor)
    } else if (key === 'u' && event.shiftKey && editable) {
      event.preventDefault()
      transformSelectedTextCase(editor, 'upper')
    } else if (key === 'l' && event.shiftKey && editable) {
      event.preventDefault()
      transformSelectedTextCase(editor, 'lower')
    } else if (key === 'o' && event.shiftKey && editable) {
      event.preventDefault()
      editor.chain().focus().toggleOrderedList().run()
    } else if (key === 'o' && event.altKey && editable) {
      event.preventDefault()
      editor.chain().focus().toggleBulletList().run()
    }
  }

  const handleContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (contextMenu !== 'default' || !editable || !editor || viewMode === 'source') return
    const target = event.target as HTMLElement | null
    if (!target || !target.closest('.ProseMirror')) return
    event.preventDefault()
    const linkEl = target.closest('a')
    const imgWrapper = target.closest('[data-slot="rich-text-editor-image"], img')
    const cellEl = target.closest('td, th')

    // Align ProseMirror selection with the right-clicked target so actions never mutate a stale caret location.
    if (imgWrapper) {
      try {
        const rawPos = editor.view.posAtDOM(imgWrapper, 0)
        const doc = editor.state.doc
        const candidatePositions = [rawPos, rawPos - 1]
        for (const candidate of candidatePositions) {
          if (candidate >= 0 && candidate < doc.content.size) {
            const node = doc.nodeAt(candidate)
            if (node && (node.type.name === 'editorImage' || node.type.name === 'editorInlineImage')) {
              editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(doc, candidate)))
              break
            }
          }
        }
      } catch {
        // Keep current selection when DOM lookup falls outside document bounds.
      }
    } else {
      // A selection stays when the press is on it, on the empty room of the box or from the keyboard (both land on the box
      // itself). On other text the caret goes where the person pointed.
      const hit = editor.view.posAtCoords({ left: event.clientX, top: event.clientY })
      const { from, to, empty } = editor.state.selection
      if (hit && (empty || (target !== editor.view.dom && (hit.pos < from || hit.pos > to)))) {
        const resolved = editor.state.doc.resolve(Math.max(0, Math.min(editor.state.doc.content.size, hit.pos)))
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(resolved)))
      }
    }

    const kind: EditorContextMenuState['target'] = linkEl
      ? 'link'
      : imgWrapper || Boolean(getActiveEditorImage(editor))
        ? 'image'
        : cellEl || isEditorInTable(editor)
          ? 'table'
          : 'text'
    setContextMenuState({
      x: event.clientX,
      y: event.clientY,
      target: kind,
      linkHref: linkEl?.getAttribute('href') ?? (editor.isActive('link') ? (editor.getAttributes('link') as { href?: string }).href : undefined),
    })
  }

  const showVisual = viewMode === 'visual' || viewMode === 'split'
  const showSource = viewMode === 'source' || viewMode === 'split'

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- keyboard shortcut capture container wrapping interactive editor
    <div
      data-slot="rich-text-editor"
      data-mode={editMode}
      data-view={viewMode}
      data-fullscreen={fullscreen ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-invalid={aria['aria-invalid'] === true || aria['aria-invalid'] === 'true' ? '' : undefined}
      onKeyDown={handleContainerKeyDown}
      className={cn(
        'flex flex-col overflow-hidden',
        FIELD_SURFACE,
        FIELD_HOVER_DATA,
        'data-disabled:opacity-50',
        FOCUS_WITHIN_FIELD,
        fullscreen && 'fixed inset-0 z-50 rounded-none border-0 bg-paper',
        className,
      )}
    >
      {!hideToolbar && !disabled && editor ? (
        <EditorMainToolbar
          editor={editor}
          items={toolbarItems}
          pasteMenu={viewMode === 'source' || (viewMode === 'split' && sourceFocused) ? sourcePaste.menu : paste.menu}
          toolbarMode={toolbarMode}
          toolbarViewMode={toolbarViewMode}
          toolbarExpanded={toolbarExpanded}
          onToggleExpanded={handleToggleExpanded}
          toolbarSticky={toolbarSticky}
          viewMode={viewMode}
          fullscreen={fullscreen}
          disableSearchBar={disableSearchBar}
          actions={toolbarActions}
        />
      ) : null}

      {searchOpen && editor && !disableSearchBar ? (
        <SearchReplaceBar
          query={searchQuery}
          replacement={replacement}
          caseSensitive={caseSensitive}
          showReplace={showReplace}
          matchIndex={searchState?.activeIndex ?? 0}
          matchTotal={searchState?.total ?? 0}
          readOnly={!editable}
          inputRef={searchInputRef}
          onQueryChange={(next) => {
            setSearchQuery(next)
            setEditorSearch(editor, { query: next, activeIndex: 0 })
          }}
          onReplacementChange={setReplacement}
          onToggleCase={() => {
            const next = !caseSensitive
            setCaseSensitive(next)
            setEditorSearch(editor, { caseSensitive: next, activeIndex: 0 })
          }}
          onToggleReplace={() => setShowReplace((prev) => !prev)}
          onPrev={() => setEditorSearch(editor, { activeIndex: (searchState?.activeIndex ?? 0) - 1 })}
          onNext={() => setEditorSearch(editor, { activeIndex: (searchState?.activeIndex ?? 0) + 1 })}
          onReplace={() => replaceActiveSearchMatch(editor, replacement)}
          onReplaceAll={() => replaceAllSearchMatches(editor, replacement)}
          onClose={closeSearch}
        />
      ) : null}

      {clipboardError ? (
        <div
          data-slot="rich-text-editor-clipboard-alert"
          role="alert"
          className="flex items-center justify-between gap-2 border-b border-line bg-paper-2 px-3 py-2 text-xs text-ink-soft"
        >
          <span>{clipboardError}</span>
          <Button variant="ghost" size="icon-xs" aria-label={edWords.cancel} onClick={() => setClipboardError(null)}>
            <Icon name="close" />
          </Button>
        </div>
      ) : null}

      {paste.banner}
      {sourcePaste.banner}

      <div
        className={cn(
          'grid min-h-60 flex-1 overflow-hidden',
          viewMode === 'split' ? 'grid-cols-1 @[40rem]:grid-cols-2 divide-y @[40rem]:divide-x @[40rem]:divide-y-0 divide-line' : 'grid-cols-1',
        )}
      >
        {showVisual ? (
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- contextmenu delegation for ProseMirror editable canvas
          <div
            ref={canvasRef}
            data-slot="rich-text-editor-content"
            onContextMenu={handleContextMenu}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-held bg-raised"
          >
            <EditorContent editor={editor} onFocus={() => setSourceFocused(false)} onPasteCapture={paste.onPasteCapture} className="min-h-full" />
            {editor && editable && !hideInlineToolbar ? (
              <EditorInlineToolbar editor={editor} containerRef={canvasRef} actions={toolbarActions} />
            ) : null}
          </div>
        ) : null}

        {showSource ? (
          <textarea
            ref={sourceRef}
            data-slot="rich-text-editor-source"
            aria-label={editMode === 'markdown' ? edWords.markdownSourceLabel : edWords.sourceLabel}
            value={sourceDraft}
            readOnly={!editable}
            disabled={disabled}
            spellCheck={false}
            onFocus={() => setSourceFocused(true)}
            onPaste={(event) => {
              const area = event.currentTarget
              const { selectionStart, selectionEnd, value } = area
              sourcePaste.capture(event, (content) => {
                if (!area.isConnected || area.readOnly || area.value !== value) return
                area.setSelectionRange(selectionStart, selectionEnd)
                // Native insertion keeps the textarea's undo stack. Some embedded browsers only offer setRangeText.
                if (!area.ownerDocument.execCommand?.('insertText', false, content)) {
                  area.setRangeText(content, selectionStart, selectionEnd, 'end')
                  handleSourceChange(area.value)
                }
              })
            }}
            onChange={(e) => handleSourceChange(e.target.value)}
            className="min-h-60 w-full flex-1 resize-none bg-paper-2 p-4 font-mono text-xs leading-relaxed text-ink outline-none pointer-coarse:text-base"
          />
        ) : null}
      </div>

      {editor && editable && suggestReplacement && viewMode !== 'source' ? (
        <SelectionReview editor={editor} suggest={suggestReplacement} />
      ) : null}

      {(showCharCount || (autoSave && (savedIndicator || saveError))) && editor ? (
        <FooterStats
          editor={editor}
          maxCharCount={maxCharCount}
          savedIndicator={autoSave && savedIndicator}
          saveError={autoSave && saveError}
        />
      ) : null}

      {editor ? (
        <>
          <HyperlinkDialog
            open={linkDialog.open}
            editing={linkDialog.editing}
            initial={linkDialog.initial}
            onOpenChange={(open) => setLinkDialog((prev) => ({ ...prev, open }))}
            onSubmit={({ href, text, title, target }) => {
              const linkAttrs = {
                href,
                target: target || '_blank',
                rel: target === '_blank' ? 'noopener noreferrer' : null,
                ...(title ? { title } : {}),
              }
              if (linkDialog.editing) {
                const chain = editor.chain().focus().extendMarkRange('link')
                if (text && text !== linkDialog.initial.text) {
                  chain
                    .insertContent({
                      type: 'text',
                      text,
                      marks: [{ type: 'link', attrs: linkAttrs }],
                    })
                    .run()
                } else {
                  chain.setLink(linkAttrs).run()
                }
              } else if (editor.state.selection.empty || (text && text !== linkDialog.initial.text)) {
                editor
                  .chain()
                  .focus()
                  .insertContent({
                    type: 'text',
                    text,
                    marks: [{ type: 'link', attrs: linkAttrs }],
                  })
                  .run()
              } else {
                editor.chain().focus().setLink(linkAttrs).run()
              }
            }}
            onRemove={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
          />

          <TableDialog
            open={tableDialog.open}
            editing={tableDialog.editing}
            initial={tableDialog.initial}
            onOpenChange={(open) => setTableDialog((prev) => ({ ...prev, open }))}
            onSubmit={(vals) => {
              if (tableDialog.editing) {
                updateActiveTable(editor, {
                  width: vals.width || null,
                  height: vals.height || null,
                  altRows: vals.altRows,
                  dashedBorders: vals.dashedBorders,
                  resizable: vals.resizable,
                })
                const active = getActiveTable(editor)
                if (active && active.hasHeaderRow !== vals.header) {
                  runTableCommand(editor, 'toggleHeaderRow')
                }
              } else {
                insertEditorTable(editor, {
                  rows: vals.rows,
                  cols: vals.cols,
                  withHeaderRow: vals.header,
                  width: vals.width || null,
                  height: vals.height || null,
                  altRows: vals.altRows,
                  dashedBorders: vals.dashedBorders,
                  resizable: vals.resizable,
                })
              }
            }}
          />

          <ImageDialog
            open={imageDialog.open}
            editing={imageDialog.editing}
            initial={imageDialog.initial}
            onOpenChange={(open) => setImageDialog((prev) => ({ ...prev, open }))}
            onUploadImage={onUploadImage}
            onSubmit={(vals) => {
              const targetNode = vals.display === 'inline' ? 'editorInlineImage' : 'editorImage'
              const attrs: Partial<EditorImageAttrs> = {
                src: vals.src,
                width: vals.width || null,
                height: vals.height || null,
                alt: vals.alt,
                title: vals.title,
                caption: vals.display === 'inline' ? '' : vals.caption,
                display: vals.display,
                align: vals.align,
                resizable: vals.resizable,
              }
              const active = imageDialog.editing ? getActiveEditorImage(editor) : null
              if (active && active.nodeName === targetNode) {
                editor.chain().focus().updateAttributes(targetNode, attrs).run()
              } else {
                editor.chain().focus().insertContent({ type: targetNode, attrs }).run()
              }
            }}
          />

          <EditorContextMenu
            editor={editor}
            state={contextMenuState}
            onClose={() => setContextMenuState(null)}
            actions={toolbarActions}
            onPaste={paste.insert}
            onClipboardError={setClipboardError}
          />
        </>
      ) : null}
    </div>
  )
}

export { RichTextEditor }
