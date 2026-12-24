// Main toolbar, floating contextual inline toolbar, and dynamic right-click context menu for `RichTextEditor`.
// Uses Sigrid's `Toolbar`, `ToolbarButton`, `DropdownMenu`, `Popover`, and pack-aware icons throughout so every button,
// separator, menu row, and pressed state obeys R1–R15.
import * as React from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import { Icon } from '../icons'
import { ChevronDown, TextAlignLeft } from '../internal/chrome-glyphs'
import { cn } from '../lib/utils'
import { buttonVariants } from '../primitives/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../primitives/dropdown-menu'
import { Tooltip } from '../primitives/tooltip'
import { Toolbar, ToolbarButton, ToolbarSeparator, useToolbarRoving } from '../layout/toolbar'
import { useWords } from '../words'
import { ColorSwatchPopover, TableGridPopover } from './rich-text-dialogs'
import {
  adjustIndent,
  applyTextAlign,
  applyTextStyle,
  clearSelectionFormatting,
  getActiveEditorImage,
  getActiveTable,
  getActiveTextAlign,
  insertEditorTable,
  isEditorInTable,
  runTableCommand,
  setTableCellAttribute,
  transformSelectedTextCase,
  updateActiveTable,
} from './rich-text-extensions'
import {
  DEFAULT_SECONDARY_TOOLBAR,
  EDITOR_FONT_OPTIONS,
  EDITOR_FONT_SIZES,
  SOURCE_ENABLED_ITEMS,
  isSafeEditorUrl,
  type RichTextEditorAlign,
  type RichTextEditorExportFormat,
  type RichTextEditorToolbarItem,
  type RichTextEditorToolbarMode,
  type RichTextEditorToolbarViewMode,
  type RichTextEditorVerticalAlign,
  type RichTextEditorViewMode,
} from './rich-text-model'

const SECONDARY_SET = new Set<RichTextEditorToolbarItem>(
  DEFAULT_SECONDARY_TOOLBAR.filter((item) => item !== '|'),
)

function ToolbarMenuButton({
  label,
  disabled = false,
  align = 'start',
  triggerClassName,
  triggerChildren,
  children,
}: {
  label: string
  disabled?: boolean | undefined
  align?: 'start' | 'end' | undefined
  triggerClassName?: string | undefined
  triggerChildren: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <DropdownMenu
      open={disabled ? false : open}
      onOpenChange={(next) => {
        if (!disabled) setOpen(next)
      }}
    >
      <Tooltip label={label}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            data-slot="button"
            data-toolbar-nav=""
            data-disabled={disabled ? '' : undefined}
            aria-label={label}
            aria-disabled={disabled ? true : undefined}
            tabIndex={-1}
            onClick={disabled ? (e) => e.preventDefault() : undefined}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'xs' }),
              'data-disabled:pointer-events-none data-disabled:opacity-50',
              triggerClassName,
            )}
          >
            {triggerChildren}
          </button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align={align}>{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

export type EditorToolbarActions = {
  openLinkDialog: () => void
  openTableDialog: (editing: boolean) => void
  openImageDialog: (editing: boolean) => void
  openSearch: (withReplace?: boolean) => void
  printDocument: () => void
  exportDocument: (format: RichTextEditorExportFormat) => void
  toggleSourceMode: () => void
  toggleSplitMode: () => void
  toggleFullscreen: () => void
}

export type EditorMainToolbarProps = {
  editor: Editor
  items: readonly RichTextEditorToolbarItem[]
  pasteMenu: React.ReactNode
  toolbarMode: RichTextEditorToolbarMode
  toolbarViewMode: RichTextEditorToolbarViewMode
  toolbarExpanded: boolean
  onToggleExpanded: () => void
  toolbarSticky: boolean
  viewMode: RichTextEditorViewMode
  fullscreen: boolean
  disableSearchBar: boolean
  actions: EditorToolbarActions
}

function splitToolbarRows(items: readonly RichTextEditorToolbarItem[]): {
  primary: RichTextEditorToolbarItem[]
  secondary: RichTextEditorToolbarItem[]
} {
  const primary: RichTextEditorToolbarItem[] = []
  const secondary: RichTextEditorToolbarItem[] = []
  let inSecondary = false
  for (const item of items) {
    if (item !== '|' && SECONDARY_SET.has(item)) {
      inSecondary = true
    }
    if (inSecondary) secondary.push(item)
    else primary.push(item)
  }
  const trim = (list: RichTextEditorToolbarItem[]) => {
    const out = [...list]
    while (out[0] === '|') out.shift()
    while (out[out.length - 1] === '|') out.pop()
    return out
  }
  return { primary: trim(primary), secondary: trim(secondary) }
}

/** Primary and optional expandable secondary toolbar for `RichTextEditor`. */
export const EditorMainToolbar = React.memo(function EditorMainToolbar({
  editor,
  items,
  pasteMenu,
  toolbarMode,
  toolbarViewMode,
  toolbarExpanded,
  onToggleExpanded,
  toolbarSticky,
  viewMode,
  fullscreen,
  disableSearchBar,
  actions,
}: EditorMainToolbarProps) {
  const words = useWords()
  const rt = words.richText
  const ed = words.richTextEditor

  const state = useEditorState({
    editor,
    selector: ({ editor: now }) => {
      const style = now.getAttributes('editorTextStyle') as Record<string, string | null>
      let blockFormat = 'p'
      if (now.isActive('codeBlock')) blockFormat = 'pre'
      else if (now.isActive('blockquote')) blockFormat = 'blockquote'
      else {
        for (const level of [1, 2, 3, 4, 5, 6] as const) {
          if (now.isActive('heading', { level })) {
            blockFormat = `h${level}`
            break
          }
        }
      }
      return {
        bold: now.isActive('bold'),
        italic: now.isActive('italic'),
        underline: now.isActive('underline'),
        strike: now.isActive('strike'),
        subscript: now.isActive('subscript'),
        superscript: now.isActive('superscript'),
        bulletList: now.isActive('bulletList'),
        orderedList: now.isActive('orderedList'),
        link: now.isActive('link'),
        blockFormat,
        align: getActiveTextAlign(now),
        fontFamily: style['fontFamily'] ?? '',
        fontSize: style['fontSize'] ?? '',
        color: style['color'] ?? null,
        backgroundColor: style['backgroundColor'] ?? null,
        canUndo: now.can().undo(),
        canRedo: now.can().redo(),
        hasSelection: !now.state.selection.empty,
      }
    },
  })

  const sourceOnly = viewMode === 'source'
  const isItemDisabled = (item: RichTextEditorToolbarItem) => sourceOnly && !SOURCE_ENABLED_ITEMS.has(item)

  const formatLabels: Record<string, string> = {
    p: ed.paragraph,
    pre: ed.codeBlock,
    blockquote: rt.quote,
    h1: ed.heading1,
    h2: ed.heading2,
    h3: ed.heading3,
    h4: ed.heading4,
    h5: ed.heading5,
    h6: ed.heading6,
  }

  const applyFormat = (fmt: string) => {
    const chain = editor.chain().focus()
    if (fmt === 'p') chain.setParagraph().run()
    else if (fmt === 'pre') chain.toggleCodeBlock().run()
    else if (fmt === 'blockquote') chain.toggleBlockquote().run()
    else if (fmt.startsWith('h')) {
      const level = Number(fmt.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6
      chain.setHeading({ level }).run()
    }
  }

  const activeFont = EDITOR_FONT_OPTIONS.find((f) => state.fontFamily && state.fontFamily.toLowerCase().includes(f.label.toLowerCase()))
  const activeSizeLabel = state.fontSize ? state.fontSize.replace(/px$/i, '') : ed.defaultSize

  const renderItem = (item: RichTextEditorToolbarItem, key: string): React.ReactNode => {
    if (item === '|') return <ToolbarSeparator key={key} />
    if (item === 'find' && disableSearchBar) return null
    const disabled = isItemDisabled(item)

    switch (item) {
      case 'pasteFormat':
        return <React.Fragment key={key}>{pasteMenu ?? <ToolbarButton absent label={ed.pasteFormat} icon={<Icon name="clipboardList" />} />}</React.Fragment>
      case 'bold':
        return <ToolbarButton key={key} label={rt.bold} shortcut="Ctrl+B" icon={<Icon name="bold" />} pressed={state.bold} disabled={disabled} onClick={() => editor.chain().focus().toggleBold().run()} />
      case 'italic':
        return <ToolbarButton key={key} label={rt.italic} shortcut="Ctrl+I" icon={<Icon name="italic" />} pressed={state.italic} disabled={disabled} onClick={() => editor.chain().focus().toggleItalic().run()} />
      case 'underline':
        return <ToolbarButton key={key} label={rt.underline} shortcut="Ctrl+U" icon={<Icon name="underline" />} pressed={state.underline} disabled={disabled} onClick={() => editor.chain().focus().toggleUnderline().run()} />
      case 'strikethrough':
        return (
          <ToolbarButton
            key={key}
            label={ed.strikethrough}
            shortcut="Ctrl+Shift+S"
            icon={<span aria-hidden="true" className="text-sm font-semibold leading-none line-through">S</span>}
            pressed={state.strike}
            disabled={disabled}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          />
        )
      case 'fontName':
        return (
          <ToolbarMenuButton
            key={key}
            label={ed.fontName}
            disabled={disabled}
            triggerClassName="w-28 justify-between gap-1 px-2 text-xs font-normal"
            triggerChildren={
              <>
                <span className="truncate">{activeFont?.label ?? ed.defaultFont}</span>
                <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-ink-mute" />
              </>
            }
          >
            <DropdownMenuRadioGroup
              value={activeFont?.id ?? ''}
              onValueChange={(val) => {
                const chosen = EDITOR_FONT_OPTIONS.find((f) => f.id === val)
                applyTextStyle(editor, { fontFamily: chosen ? chosen.stack : null })
              }}
            >
              <DropdownMenuRadioItem value="">{ed.defaultFont}</DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {EDITOR_FONT_OPTIONS.map((font) => (
                <DropdownMenuRadioItem key={font.id} value={font.id}>
                  {font.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ToolbarMenuButton>
        )
      case 'fontSize':
        return (
          <ToolbarMenuButton
            key={key}
            label={ed.fontSize}
            disabled={disabled}
            triggerClassName="w-25 justify-between gap-1 px-2 text-xs font-normal tabular-nums"
            triggerChildren={
              <>
                <span className="truncate">{activeSizeLabel}</span>
                <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-ink-mute" />
              </>
            }
          >
            <DropdownMenuRadioGroup
              value={state.fontSize}
              onValueChange={(val) => applyTextStyle(editor, { fontSize: val || null })}
            >
              <DropdownMenuRadioItem value="">{ed.defaultSize}</DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {EDITOR_FONT_SIZES.map((sz) => (
                <DropdownMenuRadioItem key={sz} value={`${sz}px`}>
                  {sz} px
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ToolbarMenuButton>
        )
      case 'fontColor':
        return (
          <ColorSwatchPopover
            key={key}
            label={ed.fontColor}
            icon={<Icon name="font" />}
            value={state.color}
            disabled={disabled}
            onSelect={(hex) => applyTextStyle(editor, { color: hex })}
          />
        )
      case 'backgroundColor':
        return (
          <ColorSwatchPopover
            key={key}
            label={ed.backgroundColor}
            icon={<Icon name="paintbrush" />}
            value={state.backgroundColor}
            disabled={disabled}
            onSelect={(hex) => applyTextStyle(editor, { backgroundColor: hex })}
          />
        )
      case 'lowerCase':
        return (
          <ToolbarButton
            key={key}
            label={ed.lowerCase}
            shortcut="Ctrl+Shift+L"
            icon={<span aria-hidden="true" className="text-2xs font-medium leading-none">aa</span>}
            disabled={disabled || !state.hasSelection}
            onClick={() => transformSelectedTextCase(editor, 'lower')}
          />
        )
      case 'upperCase':
        return (
          <ToolbarButton
            key={key}
            label={ed.upperCase}
            shortcut="Ctrl+Shift+U"
            icon={<span aria-hidden="true" className="text-2xs font-medium leading-none">AA</span>}
            disabled={disabled || !state.hasSelection}
            onClick={() => transformSelectedTextCase(editor, 'upper')}
          />
        )
      case 'formats':
        return (
          <ToolbarMenuButton
            key={key}
            label={ed.formats}
            disabled={disabled}
            triggerClassName="w-28 justify-between gap-1 px-2 text-xs font-normal"
            triggerChildren={
              <>
                <span className="truncate">{formatLabels[state.blockFormat] ?? ed.paragraph}</span>
                <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-ink-mute" />
              </>
            }
          >
            <DropdownMenuRadioGroup value={state.blockFormat} onValueChange={applyFormat}>
              <DropdownMenuRadioItem value="p">{ed.paragraph}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="pre">{ed.codeBlock}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="blockquote">{rt.quote}</DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              <DropdownMenuRadioItem value="h1">{ed.heading1}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="h2">{ed.heading2}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="h3">{ed.heading3}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="h4">{ed.heading4}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="h5">{ed.heading5}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="h6">{ed.heading6}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </ToolbarMenuButton>
        )
      case 'alignment':
        return (
          <ToolbarMenuButton
            key={key}
            label={ed.alignment}
            disabled={disabled}
            triggerClassName="gap-1 px-2"
            triggerChildren={
              <>
                <TextAlignLeft aria-hidden="true" className="size-4" />
                <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
              </>
            }
          >
            <DropdownMenuRadioGroup
              value={state.align}
              onValueChange={(val) => applyTextAlign(editor, val as RichTextEditorAlign)}
            >
              <DropdownMenuRadioItem value="left">{ed.alignLeft}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="center">{ed.alignCenter}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="right">{ed.alignRight}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="justify">{ed.alignJustify}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </ToolbarMenuButton>
        )
      case 'orderedList':
        return <ToolbarButton key={key} label={rt.orderedList} shortcut="Ctrl+Shift+O" icon={<Icon name="listOrdered" />} pressed={state.orderedList} disabled={disabled} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
      case 'unorderedList':
        return <ToolbarButton key={key} label={rt.bulletList} shortcut="Ctrl+Alt+O" icon={<Icon name="bulletList" />} pressed={state.bulletList} disabled={disabled} onClick={() => editor.chain().focus().toggleBulletList().run()} />
      case 'outdent':
        return <ToolbarButton key={key} label={ed.outdent} shortcut="Ctrl+[" icon={<Icon name="moveLeft" />} disabled={disabled} onClick={() => adjustIndent(editor, -1)} />
      case 'indent':
        return <ToolbarButton key={key} label={ed.indent} shortcut="Ctrl+]" icon={<Icon name="moveRight" />} disabled={disabled} onClick={() => adjustIndent(editor, 1)} />
      case 'hyperlink':
        return <ToolbarButton key={key} label={ed.hyperlink} shortcut="Ctrl+K" icon={<Icon name="link" />} pressed={state.link} disabled={disabled} onClick={actions.openLinkDialog} />
      case 'table':
        return (
          <TableGridPopover
            key={key}
            disabled={disabled}
            onInsert={(rows, cols) => insertEditorTable(editor, { rows, cols, withHeaderRow: true })}
            onOpenCustom={() => actions.openTableDialog(false)}
          />
        )
      case 'image':
        return <ToolbarButton key={key} label={ed.image} shortcut="Ctrl+Shift+I" icon={<Icon name="image" />} disabled={disabled} onClick={() => actions.openImageDialog(false)} />
      case 'clearFormat':
        return <ToolbarButton key={key} label={ed.clearFormat} shortcut="Ctrl+Shift+R" icon={<Icon name="clearFilter" />} disabled={disabled} onClick={() => clearSelectionFormatting(editor)} />
      case 'find':
        return <ToolbarButton key={key} label={ed.find} shortcut="Ctrl+F" icon={<Icon name="search" />} disabled={disabled} onClick={() => actions.openSearch(false)} />
      case 'print':
        return <ToolbarButton key={key} label={ed.print} icon={<Icon name="print" />} disabled={disabled} onClick={actions.printDocument} />
      case 'sourceCode':
        return <ToolbarButton key={key} label={ed.sourceCode} shortcut="Ctrl+Shift+H" icon={<Icon name="code" />} pressed={viewMode === 'source'} onClick={actions.toggleSourceMode} />
      case 'splitMode':
        return <ToolbarButton key={key} label={ed.splitMode} icon={<Icon name="split" />} pressed={viewMode === 'split'} onClick={actions.toggleSplitMode} />
      case 'fullscreen':
        return (
          <ToolbarButton
            key={key}
            label={fullscreen ? ed.exitFullscreen : ed.fullscreen}
            shortcut="Ctrl+Shift+F"
            icon={<Icon name={fullscreen ? 'windowRestore' : 'windowMaximize'} />}
            pressed={fullscreen}
            onClick={actions.toggleFullscreen}
          />
        )
      case 'undo':
        return <ToolbarButton key={key} label={rt.undo} shortcut="Ctrl+Z" icon={<Icon name="undo" />} disabled={disabled || !state.canUndo} onClick={() => editor.chain().focus().undo().run()} />
      case 'redo':
        return <ToolbarButton key={key} label={rt.redo} shortcut="Ctrl+Y" icon={<Icon name="redo" />} disabled={disabled || !state.canRedo} onClick={() => editor.chain().focus().redo().run()} />
      case 'subscript':
        return (
          <ToolbarButton
            key={key}
            label={ed.subscript}
            shortcut="Ctrl+="
            icon={<span aria-hidden="true" className="text-2xs font-medium leading-none">x₂</span>}
            pressed={state.subscript}
            disabled={disabled}
            onClick={() => editor.chain().focus().toggleMark('subscript').run()}
          />
        )
      case 'superscript':
        return (
          <ToolbarButton
            key={key}
            label={ed.superscript}
            shortcut="Ctrl+Shift+="
            icon={<span aria-hidden="true" className="text-2xs font-medium leading-none">x²</span>}
            pressed={state.superscript}
            disabled={disabled}
            onClick={() => editor.chain().focus().toggleMark('superscript').run()}
          />
        )
      case 'horizontalRule':
        return <ToolbarButton key={key} label={ed.horizontalRule} icon={<Icon name="minus" />} disabled={disabled} onClick={() => editor.chain().focus().setHorizontalRule().run()} />
      case 'delete':
        return <ToolbarButton key={key} label={ed.delete} icon={<Icon name="delete" />} disabled={disabled} onClick={() => editor.chain().focus().deleteSelection().run()} />
      case 'export':
        return (
          <ToolbarMenuButton
            key={key}
            label={ed.export}
            align="end"
            triggerClassName="gap-1 px-2"
            triggerChildren={
              <>
                <Icon name="download" />
                <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
              </>
            }
          >
            <DropdownMenuItem onSelect={() => actions.exportDocument('html')}>
              <Icon name="code" />
              {ed.exportHtml}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.exportDocument('markdown')}>
              <Icon name="fileText" />
              {ed.exportMarkdown}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.exportDocument('text')}>
              <Icon name="file" />
              {ed.exportText}
            </DropdownMenuItem>
          </ToolbarMenuButton>
        )
    }
  }

  const singleRow = toolbarMode === 'ribbon' || toolbarViewMode === 'scroll'
  const toggleMode = !singleRow && toolbarViewMode === 'toggle'
  const { primary, secondary } = React.useMemo(
    () => (toggleMode ? splitToolbarRows(items) : { primary: [...items], secondary: [] }),
    [items, toggleMode],
  )

  return (
    <div
      data-slot="rich-text-editor-toolbar"
      data-mode={toolbarMode}
      data-view={toolbarViewMode}
      className={cn(
        'flex shrink-0 flex-col border-b border-line bg-raised',
        toolbarSticky && 'sticky top-0 z-10',
      )}
    >
      <div className={cn('flex items-center gap-1 px-2 py-1', singleRow && 'overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden')}>
        <Toolbar aria-label={rt.toolbar} size="sm" wrap={!singleRow} className={cn(singleRow && 'flex-nowrap')}>
          {primary.map((item, idx) => renderItem(item, `p-${idx}-${item}`))}
        </Toolbar>
        {toggleMode && secondary.length > 0 ? (
          <ToolbarButton
            label={toolbarExpanded ? ed.collapseToolbar : ed.expandToolbar}
            icon={<Icon name={toolbarExpanded ? 'chevronUp' : 'chevronDown'} />}
            pressed={toolbarExpanded}
            aria-expanded={toolbarExpanded}
            onClick={onToggleExpanded}
          />
        ) : null}
      </div>
      {toggleMode && toolbarExpanded && secondary.length > 0 ? (
        <div data-slot="rich-text-editor-toolbar-secondary" className="flex items-center border-t border-(--line-subtle) px-2 py-1">
          <Toolbar aria-label={ed.secondaryToolbar} size="sm" wrap>
            {secondary.map((item, idx) => renderItem(item, `s-${idx}-${item}`))}
          </Toolbar>
        </div>
      ) : null}
    </div>
  )
})

export type EditorInlineToolbarProps = {
  editor: Editor
  containerRef: React.RefObject<HTMLDivElement | null>
  actions: EditorToolbarActions
}

/** Contextual floating toolbar rendered calmly beside active text selections, links, images, and table cells. */
export const EditorInlineToolbar = React.memo(function EditorInlineToolbar({
  editor,
  containerRef,
  actions,
}: EditorInlineToolbarProps) {
  const words = useWords()
  const rt = words.richText
  const ed = words.richTextEditor

  const ctx = useEditorState({
    editor,
    selector: ({ editor: now }) => {
      if (!now.isEditable) return { kind: 'none' as const }
      const inTable = isEditorInTable(now)
      const activeImage = getActiveEditorImage(now)
      const isLink = now.isActive('link')
      const hasRange = !now.state.selection.empty
      const { from, to } = now.state.selection
      if (activeImage) {
        return { kind: 'image' as const, from, to, nodeName: activeImage.nodeName, attrs: activeImage.attrs }
      }
      if (isLink) {
        const linkAttrs = now.getAttributes('link') as { href?: string }
        return { kind: 'link' as const, from, to, href: linkAttrs.href ?? '' }
      }
      if (inTable) {
        const table = getActiveTable(now)
        const cellAttrs = (now.getAttributes('tableCell') || now.getAttributes('tableHeader')) as Record<string, string | null>
        return {
          kind: 'table' as const,
          from,
          to,
          hasHeaderRow: table?.hasHeaderRow ?? false,
          dashedBorders: table?.attrs.dashedBorders ?? false,
          altRows: table?.attrs.altRows ?? false,
          cellBg: cellAttrs['backgroundColor'] ?? null,
          cellColor: cellAttrs['textColor'] ?? null,
          valign: (cellAttrs['verticalAlign'] as RichTextEditorVerticalAlign | null) ?? 'top',
        }
      }
      if (hasRange) {
        const style = now.getAttributes('editorTextStyle') as Record<string, string | null>
        return {
          kind: 'text' as const,
          from,
          to,
          bold: now.isActive('bold'),
          italic: now.isActive('italic'),
          underline: now.isActive('underline'),
          strike: now.isActive('strike'),
          color: style['color'] ?? null,
          backgroundColor: style['backgroundColor'] ?? null,
        }
      }
      return { kind: 'none' as const }
    },
  })

  const barRef = React.useRef<HTMLDivElement | null>(null)
  const roving = useToolbarRoving(barRef)
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null)

  const updatePosition = React.useCallback(() => {
    if (ctx.kind === 'none') {
      setPos(null)
      return
    }
    const container = containerRef.current
    if (!container) return
    try {
      const start = editor.view.coordsAtPos(ctx.from)
      const end = editor.view.coordsAtPos(ctx.to)
      const host = container.getBoundingClientRect()
      if (host.width === 0) return
      const barWidth = barRef.current?.offsetWidth ?? 180
      const half = Math.min(barWidth / 2, Math.max(12, host.width / 2 - 8))
      const midX = (start.left + end.right) / 2 - host.left
      const clampedLeft = Math.max(half + 8, Math.min(host.width - half - 8, midX))
      // Above the selection; under it where there is no room above (the first line), so that it never hides the words it
      // acts on; over it only when neither side has room.
      const above = start.top - host.top - 44
      const below = end.bottom - host.top + 8
      const top = container.scrollTop + (above >= 6 ? above : below + 36 <= host.height ? below : 6)
      setPos((prev) => (prev && prev.top === top && prev.left === clampedLeft ? prev : { top, left: clampedLeft }))
    } catch {
      setPos(null)
    }
  }, [ctx, editor, containerRef])

  React.useLayoutEffect(() => {
    updatePosition()
    if (ctx.kind === 'none') return
    const container = containerRef.current
    if (!container) return
    const win = container.ownerDocument.defaultView ?? window
    container.addEventListener('scroll', updatePosition, { passive: true })
    win.addEventListener('resize', updatePosition, { passive: true })
    return () => {
      container.removeEventListener('scroll', updatePosition)
      win.removeEventListener('resize', updatePosition)
    }
  }, [ctx.kind, containerRef, updatePosition])

  if (ctx.kind === 'none' || !pos) return null

  return (
    <div
      ref={barRef}
      data-slot="rich-text-editor-inline-toolbar"
      role="toolbar"
      aria-orientation="horizontal"
      aria-label={ed.inlineToolbar}
      {...roving}
      onMouseDown={(e) => {
        // Keep text selection alive when clicking formatting controls.
        const target = e.target as HTMLElement
        if (!target.closest('input, textarea')) e.preventDefault()
      }}
      style={{ top: pos.top, left: pos.left }}
      className="absolute z-20 flex max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center gap-0.5 rounded-lg bg-popover p-1 shadow-md"
    >
      {ctx.kind === 'link' ? (
        <>
          {ctx.href && isSafeEditorUrl(ctx.href, false) ? (
            <ToolbarButton
              label={ed.openLink}
              icon={<Icon name="external" />}
              onClick={() => window.open(ctx.href, '_blank', 'noopener,noreferrer')}
            />
          ) : null}
          <ToolbarButton label={ed.editLink} icon={<Icon name="link" />} onClick={actions.openLinkDialog} />
          <ToolbarButton
            label={ed.removeLink}
            icon={<Icon name="delete" />}
            onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
          />
        </>
      ) : null}

      {ctx.kind === 'image' ? (
        <>
          <ToolbarButton label={ed.imageProperties} icon={<Icon name="image" />} onClick={() => actions.openImageDialog(true)} />
          {ctx.nodeName === 'editorImage' ? (
            <>
              <DropdownMenu>
                <Tooltip label={ed.alignment}>
                  <DropdownMenuTrigger asChild>
                    <button type="button" data-slot="button" data-toolbar-nav="" tabIndex={-1} aria-label={ed.alignment} className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'gap-1 px-2')}>
                      <TextAlignLeft aria-hidden="true" className="size-4" />
                      <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
                    </button>
                  </DropdownMenuTrigger>
                </Tooltip>
                <DropdownMenuContent align="start">
                  <DropdownMenuRadioGroup
                    value={ctx.attrs.align ?? 'center'}
                    onValueChange={(val) => editor.chain().focus().updateAttributes('editorImage', { align: val }).run()}
                  >
                    <DropdownMenuRadioItem value="left">{ed.alignLeft}</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="center">{ed.alignCenter}</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="right">{ed.alignRight}</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <ToolbarButton
                label={ed.toggleCaption}
                icon={<Icon name="fileText" />}
                pressed={Boolean(ctx.attrs.caption)}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes('editorImage', { caption: ctx.attrs.caption ? '' : ctx.attrs.alt || ed.imageCaption })
                    .run()
                }
              />
            </>
          ) : null}
          <ToolbarButton
            label={ed.deleteImage}
            icon={<Icon name="delete" />}
            onClick={() => editor.chain().focus().deleteSelection().run()}
          />
        </>
      ) : null}

      {ctx.kind === 'table' ? (
        <>
          <ToolbarButton label={ed.tableProperties} icon={<Icon name="sliders" />} onClick={() => actions.openTableDialog(true)} />
          <ToolbarButton
            label={ed.tableHeader}
            icon={<Icon name="layout" />}
            pressed={ctx.hasHeaderRow}
            onClick={() => runTableCommand(editor, 'toggleHeaderRow')}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" data-slot="button" data-toolbar-nav="" tabIndex={-1} className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'gap-1 px-2 text-xs')}>
                {ed.tableRowsMenu}
                <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addRowBefore')}>{ed.insertRowBefore}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addRowAfter')}>{ed.insertRowAfter}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => runTableCommand(editor, 'deleteRow')}>{ed.deleteRow}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" data-slot="button" data-toolbar-nav="" tabIndex={-1} className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'gap-1 px-2 text-xs')}>
                {ed.tableColumnsMenu}
                <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addColumnBefore')}>{ed.insertColumnLeft}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addColumnAfter')}>{ed.insertColumnRight}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => runTableCommand(editor, 'deleteColumn')}>{ed.deleteColumn}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ColorSwatchPopover
            label={ed.cellBackground}
            icon={<Icon name="paintbrush" />}
            value={ctx.cellBg}
            preserveFocus
            onSelect={(hex) => setTableCellAttribute(editor, 'backgroundColor', hex)}
          />
          <ColorSwatchPopover
            label={ed.cellTextColor}
            icon={<Icon name="font" />}
            value={ctx.cellColor}
            preserveFocus
            onSelect={(hex) => setTableCellAttribute(editor, 'textColor', hex)}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" data-slot="button" data-toolbar-nav="" tabIndex={-1} className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'gap-1 px-2 text-xs')}>
                {ed.tableStyleMenu}
                <ChevronDown aria-hidden="true" className="size-3 text-ink-mute" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuCheckboxItem
                checked={ctx.dashedBorders}
                onCheckedChange={(checked) => updateActiveTable(editor, { dashedBorders: checked })}
              >
                {ed.tableDashedBorders}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={ctx.altRows}
                onCheckedChange={(checked) => updateActiveTable(editor, { altRows: checked })}
              >
                {ed.tableAltRows}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={ctx.valign}
                onValueChange={(val) => setTableCellAttribute(editor, 'verticalAlign', val as RichTextEditorVerticalAlign)}
              >
                <DropdownMenuRadioItem value="top">{ed.valignTop}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="middle">{ed.valignMiddle}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="bottom">{ed.valignBottom}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <ToolbarButton label={ed.deleteTable} icon={<Icon name="delete" />} onClick={() => runTableCommand(editor, 'deleteTable')} />
        </>
      ) : null}

      {ctx.kind === 'text' ? (
        <>
          <ToolbarButton label={rt.bold} icon={<Icon name="bold" />} pressed={ctx.bold} onClick={() => editor.chain().focus().toggleBold().run()} />
          <ToolbarButton label={rt.italic} icon={<Icon name="italic" />} pressed={ctx.italic} onClick={() => editor.chain().focus().toggleItalic().run()} />
          <ToolbarButton label={rt.underline} icon={<Icon name="underline" />} pressed={ctx.underline} onClick={() => editor.chain().focus().toggleUnderline().run()} />
          <ToolbarButton
            label={ed.strikethrough}
            icon={<span aria-hidden="true" className="text-sm font-semibold leading-none line-through">S</span>}
            pressed={ctx.strike}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          />
          <ToolbarSeparator />
          <ColorSwatchPopover
            label={ed.fontColor}
            icon={<Icon name="font" />}
            value={ctx.color}
            preserveFocus
            onSelect={(hex) => applyTextStyle(editor, { color: hex })}
          />
          <ColorSwatchPopover
            label={ed.backgroundColor}
            icon={<Icon name="paintbrush" />}
            value={ctx.backgroundColor}
            preserveFocus
            onSelect={(hex) => applyTextStyle(editor, { backgroundColor: hex })}
          />
          <ToolbarButton label={ed.hyperlink} icon={<Icon name="link" />} onClick={actions.openLinkDialog} />
          <ToolbarButton label={ed.clearFormat} icon={<Icon name="clearFilter" />} onClick={() => clearSelectionFormatting(editor)} />
        </>
      ) : null}
    </div>
  )
})

export type EditorContextMenuState = {
  x: number
  y: number
  target: 'text' | 'link' | 'image' | 'table'
  linkHref?: string | undefined
}

export type EditorContextMenuProps = {
  editor: Editor
  state: EditorContextMenuState | null
  onClose: () => void
  actions: EditorToolbarActions
  onPaste: (content: { html: string; text: string }) => void
  onClipboardError?: ((message: string) => void) | undefined
}

function pointAnchor(x: number, y: number) {
  return {
    getBoundingClientRect: () => ({ x, y, width: 0, height: 0, top: y, left: x, right: x, bottom: y, toJSON: () => ({}) }),
  }
}

/** Dynamic right-click context menu adapting to plain text, hyperlinks, images, and table cells. */
export function EditorContextMenu({ editor, state, onClose, actions, onPaste, onClipboardError }: EditorContextMenuProps) {
  const ed = useWords().richTextEditor
  const anchorX = state?.x
  const anchorY = state?.y
  const anchor = React.useMemo(
    () => (anchorX !== undefined && anchorY !== undefined ? pointAnchor(anchorX, anchorY) : undefined),
    [anchorX, anchorY],
  )

  const copySelection = async (cut: boolean) => {
    const { from, to } = editor.state.selection
    if (from === to) return
    const text = editor.state.doc.textBetween(from, to, '\n')
    if (!text) return
    if (!navigator.clipboard?.writeText) {
      onClipboardError?.(ed.clipboardUnavailable)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      if (cut && editor.isEditable) {
        editor.chain().focus().deleteSelection().run()
      }
    } catch {
      onClipboardError?.(ed.clipboardUnavailable)
    }
  }

  const pasteClipboard = async () => {
    const { doc, selection } = editor.state
    try {
      const clipboard = navigator.clipboard
      const item = clipboard?.read ? (await clipboard.read())[0] : undefined
      const read = async (type: string) => item?.types.includes(type) ? (await item.getType(type)).text() : ''
      const [html, text] = item ? await Promise.all([read('text/html'), read('text/plain')]) : ['', await clipboard.readText()]
      if (editor.isDestroyed || !editor.isEditable || editor.state.doc !== doc || !editor.state.selection.eq(selection)) return
      if (!editor.view.dom.isConnected || editor.view.dom.closest('[hidden], [inert]')) return
      if (html || text) onPaste({ html, text })
      else onClipboardError?.(ed.clipboardUnavailable)
    } catch {
      onClipboardError?.(ed.clipboardUnavailable)
    }
  }

  return (
    <DropdownMenu
      open={state !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {state ? (
        <DropdownMenuContent anchor={anchor} side="bottom" align="start" sideOffset={0} aria-label={ed.inlineToolbar}>
          {state.target === 'link' ? (
            <>
              {state.linkHref && isSafeEditorUrl(state.linkHref, false) ? (
                <DropdownMenuItem onSelect={() => window.open(state.linkHref, '_blank', 'noopener,noreferrer')}>
                  <Icon name="external" />
                  {ed.openLink}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={actions.openLinkDialog}>
                <Icon name="link" />
                {ed.editLink}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
              >
                <Icon name="delete" />
                {ed.removeLink}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => editor.chain().focus().selectAll().run()}>
                <Icon name="all" />
                {ed.selectAll}
              </DropdownMenuItem>
            </>
          ) : state.target === 'image' ? (
            <>
              <DropdownMenuItem onSelect={() => actions.openImageDialog(true)}>
                <Icon name="image" />
                {ed.imageProperties}
              </DropdownMenuItem>
              {getActiveEditorImage(editor)?.nodeName !== 'editorInlineImage' ? (
                <DropdownMenuItem
                  onSelect={() => {
                    const active = getActiveEditorImage(editor)
                    if (!active || active.nodeName === 'editorInlineImage') return
                    editor
                      .chain()
                      .focus()
                      .updateAttributes('editorImage', {
                        caption: active.attrs.caption ? '' : active.attrs.alt || ed.imageCaption,
                      })
                      .run()
                  }}
                >
                  <Icon name="fileText" />
                  {ed.toggleCaption}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => editor.chain().focus().deleteSelection().run()}>
                <Icon name="delete" />
                {ed.deleteImage}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().selectAll().run()}>
                <Icon name="all" />
                {ed.selectAll}
              </DropdownMenuItem>
            </>
          ) : state.target === 'table' ? (
            <>
              <DropdownMenuItem onSelect={() => actions.openTableDialog(true)}>
                <Icon name="sliders" />
                {ed.tableProperties}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addRowBefore')}>
                <Icon name="plus" />
                {ed.insertRowBefore}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addRowAfter')}>
                <Icon name="plus" />
                {ed.insertRowAfter}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addColumnBefore')}>
                <Icon name="plus" />
                {ed.insertColumnLeft}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => runTableCommand(editor, 'addColumnAfter')}>
                <Icon name="plus" />
                {ed.insertColumnRight}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => runTableCommand(editor, 'deleteRow')}>
                <Icon name="delete" />
                {ed.deleteRow}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => runTableCommand(editor, 'deleteColumn')}>
                <Icon name="delete" />
                {ed.deleteColumn}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => runTableCommand(editor, 'deleteTable')}>
                <Icon name="delete" />
                {ed.deleteTable}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => editor.chain().focus().selectAll().run()}>
                <Icon name="all" />
                {ed.selectAll}
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => void copySelection(false)}>
                <Icon name="copy" />
                {ed.copy}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void copySelection(true)}>
                <Icon name="scissors" />
                {ed.cut}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void pasteClipboard()}>
                <Icon name="clipboardList" />
                {ed.paste}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => clearSelectionFormatting(editor)}>
                <Icon name="clearFilter" />
                {ed.clearFormat}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().selectAll().run()}>
                <Icon name="all" />
                {ed.selectAll}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      ) : null}
    </DropdownMenu>
  )
}
