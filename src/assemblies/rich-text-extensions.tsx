// TipTap and ProseMirror extensions for `RichTextEditor`: inline text styling (font family, font size, text colour,
// highlight), subscript/superscript, block alignment, indentation, full interactive ProseMirror tables (headers, row
// and column operations, dashed/alternate styles, cell alignment and colours, column resizing), resizable figures with
// captions, live search/replace decorations, and quiet placeholder text. Built directly on the pinned `@tiptap/react`
// and `@tiptap/pm` dependencies already in the package.
import * as React from 'react'
import {
  Extension,
  Mark,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  type Editor,
  type NodeViewProps,
} from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import {
  TableView,
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  columnResizing,
  deleteColumn,
  deleteRow,
  deleteTable,
  findTable,
  goToNextCell,
  isInTable,
  setCellAttr,
  tableEditing,
  toggleHeaderRow,
} from '@tiptap/pm/tables'
import { cn } from '../lib/utils'
import {
  isSafeEditorUrl,
  sanitizeDimension,
  type RichTextEditorAlign,
  type RichTextEditorImageDisplay,
  type RichTextEditorVerticalAlign,
} from './rich-text-model'

/** Inline text styling mark supporting font family, font size, foreground colour, and background highlight. */
export const EditorTextStyle = Mark.create({
  name: 'editorTextStyle',
  addAttributes() {
    return {
      fontFamily: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.fontFamily || null,
        // design-check-ignore-next-line font-family: user-selected document font from Sigrid's bundled FONTS catalog
        renderHTML: (attrs) => (attrs['fontFamily'] ? { style: `font-family: ${attrs['fontFamily']}` } : {}),
      },
      fontSize: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.fontSize || null,
        renderHTML: (attrs) => (attrs['fontSize'] ? { style: `font-size: ${attrs['fontSize']}` } : {}),
      },
      color: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.color || null,
        renderHTML: (attrs) => (attrs['color'] ? { style: `color: ${attrs['color']}` } : {}),
      },
      backgroundColor: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.backgroundColor || null,
        renderHTML: (attrs) => (attrs['backgroundColor'] ? { style: `background-color: ${attrs['backgroundColor']}` } : {}),
      },
    }
  },
  parseHTML() {
    return [
      {
        tag: 'span',
        getAttrs: (node) => {
          const el = node as HTMLElement
          const has = el.style.fontFamily || el.style.fontSize || el.style.color || el.style.backgroundColor
          return has ? {} : false
        },
      },
    ]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0]
  },
})

/** Whether the toolbar offers the tool of a mark, asked at each press: where it does not, the key is left to the app. */
type OfferedMark = { offered: () => boolean }

export const EditorSubscript = Mark.create<OfferedMark>({
  name: 'subscript',
  excludes: 'superscript',
  addOptions() {
    return { offered: () => true }
  },
  parseHTML() {
    return [{ tag: 'sub' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['sub', mergeAttributes(HTMLAttributes), 0]
  },
  addKeyboardShortcuts() {
    return {
      'Mod-=': () => this.options.offered() && this.editor.commands.toggleMark(this.name),
    }
  },
})

export const EditorSuperscript = Mark.create<OfferedMark>({
  name: 'superscript',
  excludes: 'subscript',
  addOptions() {
    return { offered: () => true }
  },
  parseHTML() {
    return [{ tag: 'sup' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['sup', mergeAttributes(HTMLAttributes), 0]
  },
  addKeyboardShortcuts() {
    return {
      'Mod-Shift-=': () => this.options.offered() && this.editor.commands.toggleMark(this.name),
    }
  },
})

const ALIGNABLE_TYPES = ['paragraph', 'heading', 'tableCell', 'tableHeader']

/** Global block and table-cell text alignment attribute (`left`, `center`, `right`, `justify`). */
export const EditorTextAlign = Extension.create({
  name: 'editorTextAlign',
  addGlobalAttributes() {
    return [
      {
        types: ALIGNABLE_TYPES,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (el) => {
              const align = (el as HTMLElement).style.textAlign
              return align === 'left' || align === 'center' || align === 'right' || align === 'justify' ? align : null
            },
            renderHTML: (attrs) => (attrs['textAlign'] ? { style: `text-align: ${attrs['textAlign']}` } : {}),
          },
        },
      },
    ]
  },
  addKeyboardShortcuts() {
    return {
      'Mod-l': () => applyTextAlign(this.editor, 'left'),
      'Mod-e': () => applyTextAlign(this.editor, 'center'),
      'Mod-r': () => applyTextAlign(this.editor, 'right'),
      'Mod-j': () => applyTextAlign(this.editor, 'justify'),
    }
  },
})

const INDENTABLE_TYPES = ['paragraph', 'heading', 'blockquote']
const MAX_INDENT = 6

/** Logical indentation extension: sinks/lifts list items inside lists and indents blocks outside lists. */
export const EditorIndent = Extension.create({
  name: 'editorIndent',
  addGlobalAttributes() {
    return [
      {
        types: INDENTABLE_TYPES,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => {
              const raw = Number((el as HTMLElement).getAttribute('data-indent'))
              return Number.isInteger(raw) && raw > 0 ? Math.min(raw, MAX_INDENT) : 0
            },
            renderHTML: (attrs) => {
              const level = Number(attrs['indent'] ?? 0)
              return level > 0 ? { 'data-indent': String(level) } : {}
            },
          },
        },
      },
    ]
  },
  addKeyboardShortcuts() {
    return {
      'Mod-]': () => adjustIndent(this.editor, 1),
      'Mod-[': () => adjustIndent(this.editor, -1),
    }
  },
})

export type EditorTableAttrs = {
  width: string | null
  height: string | null
  dashedBorders: boolean
  altRows: boolean
  resizable: boolean
  align: 'left' | 'center' | 'right'
}

function syncTableDomAttributes(node: ProseMirrorNode, table: HTMLTableElement) {
  const attrs = node.attrs as EditorTableAttrs
  if (attrs.dashedBorders) table.setAttribute('data-dashed', '')
  else table.removeAttribute('data-dashed')

  if (attrs.altRows) table.setAttribute('data-alt-rows', '')
  else table.removeAttribute('data-alt-rows')

  table.setAttribute('data-resizable', attrs.resizable === false ? 'false' : 'true')

  if (attrs.align && attrs.align !== 'left') table.setAttribute('data-align', attrs.align)
  else table.removeAttribute('data-align')

  const width = sanitizeDimension(attrs.width)
  if (width) {
    table.setAttribute('data-width', width)
    table.style.width = width
  } else {
    table.removeAttribute('data-width')
  }

  const height = sanitizeDimension(attrs.height)
  if (height) {
    table.setAttribute('data-height', height)
    table.style.height = height
  } else {
    table.removeAttribute('data-height')
    table.style.height = ''
  }
}

class SigridTableView extends TableView {
  constructor(node: ProseMirrorNode, defaultCellMinWidth: number) {
    super(node, defaultCellMinWidth)
    syncTableDomAttributes(node, this.table)
  }

  override update(node: ProseMirrorNode): boolean {
    const ok = super.update(node)
    if (ok) syncTableDomAttributes(node, this.table)
    return ok
  }
}

function createColumnResizingPlugin(): Plugin {
  const plugin = columnResizing({ View: SigridTableView })
  const handlers = plugin.props.handleDOMEvents
  if (!handlers) return plugin
  const origMove = handlers.mousemove
  const origLeave = handlers.mouseleave
  const origDown = handlers.mousedown
  const inFixedTable = (event: Event) =>
    Boolean((event.target as Element | null)?.closest?.('table[data-resizable="false"]'))

  if (origMove) {
    handlers.mousemove = function (view, event) {
      if (inFixedTable(event)) {
        origLeave?.call(this, view, event)
        return false
      }
      return origMove.call(this, view, event)
    }
  }
  if (origDown) {
    handlers.mousedown = function (view, event) {
      if (inFixedTable(event)) return false
      return origDown.call(this, view, event)
    }
  }
  return plugin
}

export const EditorTable = Node.create({
  name: 'table',
  group: 'block',
  content: 'tableRow+',
  isolating: true,
  extendNodeSchema(extension) {
    return extension.name === 'table' ? { tableRole: 'table' } : {}
  },
  addAttributes() {
    return {
      width: {
        default: null,
        parseHTML: (el) => sanitizeDimension((el as HTMLElement).getAttribute('data-width') ?? (el as HTMLElement).style.width),
        renderHTML: (attrs) => (attrs['width'] ? { 'data-width': attrs['width'], style: `width: ${attrs['width']}` } : {}),
      },
      height: {
        default: null,
        parseHTML: (el) => sanitizeDimension((el as HTMLElement).getAttribute('data-height') ?? (el as HTMLElement).style.height),
        renderHTML: (attrs) => (attrs['height'] ? { 'data-height': attrs['height'], style: `height: ${attrs['height']}` } : {}),
      },
      dashedBorders: {
        default: false,
        parseHTML: (el) => (el as HTMLElement).hasAttribute('data-dashed'),
        renderHTML: (attrs) => (attrs['dashedBorders'] ? { 'data-dashed': '' } : {}),
      },
      altRows: {
        default: false,
        parseHTML: (el) => (el as HTMLElement).hasAttribute('data-alt-rows'),
        renderHTML: (attrs) => (attrs['altRows'] ? { 'data-alt-rows': '' } : {}),
      },
      resizable: {
        default: true,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-resizable') !== 'false',
        renderHTML: (attrs) => ({ 'data-resizable': attrs['resizable'] === false ? 'false' : 'true' }),
      },
      align: {
        default: 'left',
        parseHTML: (el) => {
          const val = (el as HTMLElement).getAttribute('data-align')
          return val === 'center' || val === 'right' ? val : 'left'
        },
        renderHTML: (attrs) => (attrs['align'] && attrs['align'] !== 'left' ? { 'data-align': attrs['align'] } : {}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'table' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['table', mergeAttributes(HTMLAttributes), ['tbody', 0]]
  },
  addProseMirrorPlugins() {
    return [createColumnResizingPlugin(), tableEditing()]
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => (isInTable(this.editor.state) ? goToNextCell(1)(this.editor.state, this.editor.view.dispatch) : false),
      'Shift-Tab': () => (isInTable(this.editor.state) ? goToNextCell(-1)(this.editor.state, this.editor.view.dispatch) : false),
    }
  },
})

export const EditorTableRow = Node.create({
  name: 'tableRow',
  content: '(tableCell | tableHeader)+',
  extendNodeSchema(extension) {
    return extension.name === 'tableRow' ? { tableRole: 'row' } : {}
  },
  parseHTML() {
    return [{ tag: 'tr' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['tr', mergeAttributes(HTMLAttributes), 0]
  },
})

function cellAttributes() {
  return {
    colspan: {
      default: 1,
      parseHTML: (el: HTMLElement) => Math.max(1, Number(el.getAttribute('colspan') ?? 1) || 1),
      renderHTML: (attrs: Record<string, unknown>) => (Number(attrs['colspan'] ?? 1) > 1 ? { colspan: String(attrs['colspan']) } : {}),
    },
    rowspan: {
      default: 1,
      parseHTML: (el: HTMLElement) => Math.max(1, Number(el.getAttribute('rowspan') ?? 1) || 1),
      renderHTML: (attrs: Record<string, unknown>) => (Number(attrs['rowspan'] ?? 1) > 1 ? { rowspan: String(attrs['rowspan']) } : {}),
    },
    colwidth: {
      default: null,
      parseHTML: (el: HTMLElement) => {
        const raw = el.getAttribute('colwidth')
        if (!raw) return null
        const widths = raw.split(',').map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
        return widths.length > 0 ? widths : null
      },
      renderHTML: (attrs: Record<string, unknown>) => {
        const widths = attrs['colwidth'] as number[] | null | undefined
        return widths && widths.length > 0 ? { colwidth: widths.join(',') } : {}
      },
    },
    backgroundColor: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-bg-color') ?? (el.style.backgroundColor || null),
      renderHTML: (attrs: Record<string, unknown>) =>
        attrs['backgroundColor'] ? { 'data-bg-color': attrs['backgroundColor'], style: `background-color: ${attrs['backgroundColor']}` } : {},
    },
    textColor: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-text-color') ?? (el.style.color || null),
      renderHTML: (attrs: Record<string, unknown>) =>
        attrs['textColor'] ? { 'data-text-color': attrs['textColor'], style: `color: ${attrs['textColor']}` } : {},
    },
    verticalAlign: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-valign') ?? (el.style.verticalAlign || null),
      renderHTML: (attrs: Record<string, unknown>) =>
        attrs['verticalAlign'] ? { 'data-valign': attrs['verticalAlign'], style: `vertical-align: ${attrs['verticalAlign']}` } : {},
    },
  }
}

export const EditorTableCell = Node.create({
  name: 'tableCell',
  content: 'block+',
  isolating: true,
  extendNodeSchema(extension) {
    return extension.name === 'tableCell' ? { tableRole: 'cell' } : {}
  },
  addAttributes() {
    return cellAttributes()
  },
  parseHTML() {
    return [{ tag: 'td' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['td', mergeAttributes(HTMLAttributes), 0]
  },
})

export const EditorTableHeader = Node.create({
  name: 'tableHeader',
  content: 'block+',
  isolating: true,
  extendNodeSchema(extension) {
    return extension.name === 'tableHeader' ? { tableRole: 'header_cell' } : {}
  },
  addAttributes() {
    return cellAttributes()
  },
  parseHTML() {
    return [{ tag: 'th' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['th', mergeAttributes(HTMLAttributes), 0]
  },
})

export type EditorImageAttrs = {
  src: string
  alt: string
  title: string
  width: string | null
  height: string | null
  caption: string
  display: RichTextEditorImageDisplay
  align: 'left' | 'center' | 'right'
  resizable: boolean
}

function ImageNodeView({ node, selected, editor, updateAttributes }: NodeViewProps) {
  const attrs = node.attrs as EditorImageAttrs
  const imgRef = React.useRef<HTMLImageElement | null>(null)
  const dragCleanupRef = React.useRef<(() => void) | null>(null)
  const [draggingSize, setDraggingSize] = React.useState<{ width: number; height: number } | null>(null)

  React.useEffect(
    () => () => {
      dragCleanupRef.current?.()
    },
    [],
  )

  const startResize = (axis: 'both' | 'x' | 'y', signX: number, signY: number) => (event: React.PointerEvent<HTMLSpanElement>) => {
    if (!editor.isEditable || !attrs.resizable) return
    event.preventDefault()
    event.stopPropagation()
    const img = imgRef.current
    if (!img) return
    dragCleanupRef.current?.()
    const win = img.ownerDocument.defaultView ?? window
    const isRtl = win.getComputedStyle(img).direction === 'rtl'
    const dirSignX = isRtl ? -signX : signX
    const rect = img.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY
    const startW = Math.max(32, Math.round(rect.width))
    const startH = Math.max(24, Math.round(rect.height))
    const ratio = startW / startH
    let latestW = startW
    let latestH = startH

    const onMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startX) * dirSignX
      const dy = (moveEvent.clientY - startY) * signY
      if (axis === 'both') {
        latestW = Math.max(40, Math.min(1200, Math.round(startW + dx)))
        latestH = Math.max(32, Math.round(latestW / ratio))
      } else if (axis === 'x') {
        latestW = Math.max(40, Math.min(1200, Math.round(startW + dx)))
        latestH = startH
      } else {
        latestW = startW
        latestH = Math.max(32, Math.min(900, Math.round(startH + dy)))
      }
      setDraggingSize({ width: latestW, height: latestH })
    }

    const detach = () => {
      win.removeEventListener('pointermove', onMove)
      win.removeEventListener('pointerup', onUp)
      win.removeEventListener('pointercancel', onCancel)
      dragCleanupRef.current = null
    }

    const onUp = () => {
      detach()
      setDraggingSize(null)
      updateAttributes({ width: `${latestW}px`, height: `${latestH}px` })
    }

    const onCancel = () => {
      detach()
      setDraggingSize(null)
    }

    dragCleanupRef.current = detach
    win.addEventListener('pointermove', onMove)
    win.addEventListener('pointerup', onUp)
    win.addEventListener('pointercancel', onCancel)
  }

  const inlineMode = node.type.name === 'editorInlineImage' || attrs.display === 'inline'
  const width = draggingSize ? `${draggingSize.width}px` : attrs.width ?? undefined
  const height = draggingSize ? `${draggingSize.height}px` : attrs.height ?? undefined
  const showHandles = selected && editor.isEditable && attrs.resizable

  return (
    <NodeViewWrapper
      as={inlineMode ? 'span' : 'figure'}
      data-slot="rich-text-editor-image"
      data-display={inlineMode ? 'inline' : 'block'}
      data-align={attrs.align}
      data-selected={selected ? '' : undefined}
      className={cn(
        'group/img relative max-w-full align-bottom',
        inlineMode ? 'inline-block mx-1' : 'my-3 flex flex-col',
        !inlineMode && attrs.align === 'center' && 'items-center',
        !inlineMode && attrs.align === 'right' && 'items-end',
        !inlineMode && attrs.align === 'left' && 'items-start',
      )}
    >
      <span className={cn('relative inline-block max-w-full rounded-sm', selected && 'ring-2 ring-ring ring-offset-2 ring-offset-raised')}>
        <img
          ref={imgRef}
          src={attrs.src}
          alt={attrs.alt}
          title={attrs.title || undefined}
          draggable={false}
          style={{ width, height }}
          className="block max-w-full rounded-sm object-contain"
        />
        {showHandles ? (
          <>
            <span data-resize-handle="nw" onPointerDown={startResize('both', -1, -1)} className="absolute -start-1.5 -top-1.5 size-3 cursor-nwse-resize rtl:cursor-nesw-resize rounded-sm border border-raised bg-accent-mark" />
            <span data-resize-handle="ne" onPointerDown={startResize('both', 1, -1)} className="absolute -end-1.5 -top-1.5 size-3 cursor-nesw-resize rtl:cursor-nwse-resize rounded-sm border border-raised bg-accent-mark" />
            <span data-resize-handle="sw" onPointerDown={startResize('both', -1, 1)} className="absolute -start-1.5 -bottom-1.5 size-3 cursor-nesw-resize rtl:cursor-nwse-resize rounded-sm border border-raised bg-accent-mark" />
            <span data-resize-handle="se" onPointerDown={startResize('both', 1, 1)} className="absolute -end-1.5 -bottom-1.5 size-3 cursor-nwse-resize rtl:cursor-nesw-resize rounded-sm border border-raised bg-accent-mark" />
            <span data-resize-handle="e" onPointerDown={startResize('x', 1, 0)} className="absolute -end-1.5 top-1/2 size-2.5 -translate-y-1/2 cursor-ew-resize rounded-sm border border-raised bg-accent-mark" />
            <span data-resize-handle="s" onPointerDown={startResize('y', 0, 1)} className="absolute start-1/2 -bottom-1.5 size-2.5 -translate-x-1/2 cursor-ns-resize rounded-sm border border-raised bg-accent-mark" />
          </>
        ) : null}
      </span>
      {!inlineMode && attrs.caption ? (
        <figcaption className="mt-2 text-center text-xs text-ink-mute">{attrs.caption}</figcaption>
      ) : null}
    </NodeViewWrapper>
  )
}

function buildImageAttributes(defaultDisplay: RichTextEditorImageDisplay) {
  return {
    src: {
      default: '',
      parseHTML: (el: HTMLElement) => {
        const img = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img')
        const raw = img?.getAttribute('src') ?? ''
        return isSafeEditorUrl(raw, true) ? raw : ''
      },
    },
    alt: {
      default: '',
      parseHTML: (el: HTMLElement) => {
        const img = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img')
        return img?.getAttribute('alt') ?? ''
      },
    },
    title: {
      default: '',
      parseHTML: (el: HTMLElement) => {
        const img = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img')
        return img?.getAttribute('title') ?? ''
      },
    },
    width: {
      default: null,
      parseHTML: (el: HTMLElement) => {
        const img = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img')
        return sanitizeDimension(img?.getAttribute('width') ?? (img as HTMLElement | null)?.style.width)
      },
    },
    height: {
      default: null,
      parseHTML: (el: HTMLElement) => {
        const img = el.tagName.toLowerCase() === 'img' ? el : el.querySelector('img')
        return sanitizeDimension(img?.getAttribute('height') ?? (img as HTMLElement | null)?.style.height)
      },
    },
    caption: {
      default: '',
      parseHTML: (el: HTMLElement) => {
        const fig = el.tagName.toLowerCase() === 'figure' ? el : null
        return fig?.querySelector('figcaption')?.textContent ?? el.getAttribute('data-caption') ?? ''
      },
    },
    display: {
      default: defaultDisplay,
      parseHTML: (el: HTMLElement) => (el.getAttribute('data-display') === 'inline' ? 'inline' : defaultDisplay),
    },
    align: {
      default: 'center' as 'left' | 'center' | 'right',
      parseHTML: (el: HTMLElement) => {
        const a = el.getAttribute('data-align')
        return a === 'left' || a === 'right' ? a : 'center'
      },
    },
    resizable: {
      default: true,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-resizable') !== 'false',
    },
  }
}

function renderEditorImageHtml(HTMLAttributes: Record<string, unknown>, forceInline = false) {
  const attrs = HTMLAttributes as Record<string, string | boolean | null | undefined>
  const src = typeof attrs['src'] === 'string' ? attrs['src'] : ''
  const display = forceInline ? 'inline' : String(attrs['display'] ?? 'block')
  const imgAttrs: Record<string, string> = { src }
  if (attrs['alt']) imgAttrs['alt'] = String(attrs['alt'])
  if (attrs['title']) imgAttrs['title'] = String(attrs['title'])
  if (attrs['width']) imgAttrs['width'] = String(attrs['width']).replace(/px$/, '')
  if (attrs['height']) imgAttrs['height'] = String(attrs['height']).replace(/px$/, '')
  const styleParts = [attrs['width'] ? `width: ${attrs['width']}` : '', attrs['height'] ? `height: ${attrs['height']}` : ''].filter(Boolean)
  if (styleParts.length > 0) imgAttrs['style'] = styleParts.join('; ')
  if (attrs['align']) imgAttrs['data-align'] = String(attrs['align'])
  imgAttrs['data-display'] = display
  if (attrs['resizable'] === false) imgAttrs['data-resizable'] = 'false'

  const imgTag: ['img', Record<string, string>] = ['img', imgAttrs]
  if (!forceInline && attrs['caption']) {
    return [
      'figure',
      { 'data-align': String(attrs['align'] ?? 'center'), 'data-display': display, 'data-caption': String(attrs['caption']) },
      imgTag,
      ['figcaption', {}, String(attrs['caption'])],
    ] as const
  }
  return imgTag
}

/** Inline image node so `display="inline"` images sit directly inside paragraphs without breaking flow. */
export const EditorInlineImage = Node.create({
  name: 'editorInlineImage',
  group: 'inline',
  inline: true,
  atom: true,
  draggable: true,
  addAttributes() {
    return buildImageAttributes('inline')
  },
  parseHTML() {
    return [
      { tag: 'img[data-display="inline"]' },
      {
        tag: 'p > img[src]',
        getAttrs: (dom) => {
          const el = dom as HTMLElement
          if (el.getAttribute('data-display') === 'block') return false
          const parent = el.parentElement
          const hasSiblingInline = Boolean(
            parent &&
              Array.from(parent.childNodes).some((n) => n !== el && (n.nodeType !== 3 || (n.textContent ?? '').trim() !== '')),
          )
          return hasSiblingInline ? {} : false
        },
      },
    ]
  },
  renderHTML({ HTMLAttributes }) {
    return renderEditorImageHtml(HTMLAttributes, true)
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView)
  },
})

/** Block/figure image node supporting local upload/URL, captions, alignment, and live drag-resize handles. */
export const EditorImage = Node.create({
  name: 'editorImage',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return buildImageAttributes('block')
  },
  parseHTML() {
    return [
      { tag: 'figure[data-caption]' },
      { tag: 'figure', getAttrs: (node) => ((node as Element).querySelector('img') ? {} : false) },
      { tag: 'img[src]', getAttrs: (node) => ((node as Element).getAttribute('data-display') === 'inline' ? false : {}) },
    ]
  },
  renderHTML({ HTMLAttributes }) {
    return renderEditorImageHtml(HTMLAttributes, false)
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView)
  },
})

export function getActiveEditorImage(editor: Editor): { nodeName: 'editorImage' | 'editorInlineImage'; attrs: EditorImageAttrs } | null {
  if (editor.isActive('editorInlineImage')) {
    return { nodeName: 'editorInlineImage', attrs: { ...(editor.getAttributes('editorInlineImage') as EditorImageAttrs), display: 'inline' } }
  }
  if (editor.isActive('editorImage')) {
    return { nodeName: 'editorImage', attrs: editor.getAttributes('editorImage') as EditorImageAttrs }
  }
  return null
}

export type SearchMatch = { from: number; to: number }
export type SearchPluginState = {
  query: string
  caseSensitive: boolean
  activeIndex: number
  matches: readonly SearchMatch[]
}

export const EDITOR_SEARCH_KEY = new PluginKey<SearchPluginState>('sigridEditorSearch')

function collectMatches(doc: Editor['state']['doc'], query: string, caseSensitive: boolean): SearchMatch[] {
  if (!query) return []
  const needle = caseSensitive ? query : query.toLowerCase()
  const matches: SearchMatch[] = []
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return
    const hay = caseSensitive ? node.text : node.text.toLowerCase()
    let index = hay.indexOf(needle)
    while (index !== -1) {
      matches.push({ from: pos + index, to: pos + index + query.length })
      index = hay.indexOf(needle, index + Math.max(1, needle.length))
    }
  })
  return matches
}

/** Live find-and-replace match highlighter plugin using Sigrid highlight tokens. */
export const EditorSearch = Extension.create({
  name: 'editorSearch',
  addProseMirrorPlugins() {
    return [
      new Plugin<SearchPluginState>({
        key: EDITOR_SEARCH_KEY,
        state: {
          init: () => ({ query: '', caseSensitive: false, activeIndex: 0, matches: [] }),
          apply(tr, prev) {
            const meta = tr.getMeta(EDITOR_SEARCH_KEY) as Partial<SearchPluginState> | undefined
            const query = meta?.query !== undefined ? meta.query : prev.query
            const caseSensitive = meta?.caseSensitive !== undefined ? meta.caseSensitive : prev.caseSensitive
            if (!meta && !tr.docChanged) return prev
            const matches = collectMatches(tr.doc, query, caseSensitive)
            const requested = meta?.activeIndex !== undefined ? meta.activeIndex : prev.activeIndex
            const activeIndex = matches.length === 0 ? 0 : ((requested % matches.length) + matches.length) % matches.length
            return { query, caseSensitive, activeIndex, matches }
          },
        },
        props: {
          decorations(state) {
            const current = EDITOR_SEARCH_KEY.getState(state)
            if (!current || current.matches.length === 0) return DecorationSet.empty
            const decorations = current.matches.map((match, index) =>
              Decoration.inline(match.from, match.to, {
                'data-search-match': index === current.activeIndex ? 'active' : 'hit',
              }),
            )
            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})

/** Quiet empty-document placeholder decoration. */
export const EditorPlaceholder = Extension.create<{ text: string }>({
  name: 'editorPlaceholder',
  addOptions() {
    return { text: '' }
  },
  addProseMirrorPlugins() {
    const text = this.options.text
    return [
      new Plugin({
        props: {
          decorations: (state) => {
            if (!text || state.doc.childCount !== 1) return DecorationSet.empty
            const first = state.doc.firstChild
            if (!first || !first.isTextblock || first.content.size > 0) return DecorationSet.empty
            return DecorationSet.create(state.doc, [
              Decoration.node(0, first.nodeSize, { 'data-placeholder': text }),
            ])
          },
        },
      }),
    ]
  },
})

// ── Shared typed editor command helpers ──────────────────────────────────────────────────────────────────────────────

export function applyTextStyle(
  editor: Editor,
  attrs: Partial<{ fontFamily: string | null; fontSize: string | null; color: string | null; backgroundColor: string | null }>,
): boolean {
  const current = editor.getAttributes('editorTextStyle') as Record<string, string | null>
  const merged = {
    fontFamily: attrs.fontFamily !== undefined ? attrs.fontFamily : (current['fontFamily'] ?? null),
    fontSize: attrs.fontSize !== undefined ? attrs.fontSize : (current['fontSize'] ?? null),
    color: attrs.color !== undefined ? attrs.color : (current['color'] ?? null),
    backgroundColor: attrs.backgroundColor !== undefined ? attrs.backgroundColor : (current['backgroundColor'] ?? null),
  }
  const hasAny = Boolean(merged.fontFamily || merged.fontSize || merged.color || merged.backgroundColor)
  return hasAny
    ? editor.chain().focus().setMark('editorTextStyle', merged).run()
    : editor.chain().focus().unsetMark('editorTextStyle').run()
}

export function applyTextAlign(editor: Editor, align: RichTextEditorAlign): boolean {
  const { state, view } = editor
  const { from, to } = state.selection
  const tr = state.tr
  let changed = false
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (ALIGNABLE_TYPES.includes(node.type.name)) {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: align })
      changed = true
    }
  })
  if (changed) view.dispatch(tr)
  return changed
}

export function getActiveTextAlign(editor: Editor): RichTextEditorAlign {
  for (const type of ALIGNABLE_TYPES) {
    const val = editor.getAttributes(type)['textAlign'] as string | undefined
    if (val === 'center' || val === 'right' || val === 'justify' || val === 'left') return val
  }
  return 'left'
}

export function adjustIndent(editor: Editor, delta: 1 | -1): boolean {
  if (delta > 0 && editor.can().sinkListItem('listItem')) return editor.chain().focus().sinkListItem('listItem').run()
  if (delta < 0 && editor.can().liftListItem('listItem')) return editor.chain().focus().liftListItem('listItem').run()
  const { state, view } = editor
  const { from, to } = state.selection
  const tr = state.tr
  let changed = false
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (INDENTABLE_TYPES.includes(node.type.name)) {
      const current = Number(node.attrs['indent'] ?? 0)
      const next = Math.max(0, Math.min(MAX_INDENT, current + delta))
      if (next !== current) {
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next })
        changed = true
      }
    }
  })
  if (changed) view.dispatch(tr)
  return changed
}

export function transformSelectedTextCase(editor: Editor, mode: 'upper' | 'lower'): boolean {
  const { state, view } = editor
  const { from, to, empty } = state.selection
  if (empty) return false
  const tr = state.tr
  let changed = false
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText || !node.text) return
    const start = Math.max(pos, from)
    const end = Math.min(pos + node.text.length, to)
    if (start >= end) return
    const slice = node.text.slice(start - pos, end - pos)
    const next = mode === 'upper' ? slice.toLocaleUpperCase() : slice.toLocaleLowerCase()
    if (next !== slice) {
      tr.replaceWith(start, end, state.schema.text(next, node.marks))
      changed = true
    }
  })
  if (changed) view.dispatch(tr)
  return changed
}

export function clearSelectionFormatting(editor: Editor): boolean {
  editor.chain().focus().unsetAllMarks().clearNodes().run()
  const { state, view } = editor
  const { from, to } = state.selection
  const tr = state.tr
  let changed = false
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (ALIGNABLE_TYPES.includes(node.type.name) || INDENTABLE_TYPES.includes(node.type.name)) {
      if (node.attrs['textAlign'] || node.attrs['indent']) {
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: null, indent: 0 })
        changed = true
      }
    }
  })
  if (changed) view.dispatch(tr)
  return true
}

export type InsertTableOptions = {
  rows: number
  cols: number
  withHeaderRow: boolean
  width?: string | null | undefined
  height?: string | null | undefined
  dashedBorders?: boolean | undefined
  altRows?: boolean | undefined
  resizable?: boolean | undefined
}

export function insertEditorTable(editor: Editor, opts: InsertTableOptions): boolean {
  const rows = Math.max(1, Math.min(50, Math.round(opts.rows)))
  const cols = Math.max(1, Math.min(20, Math.round(opts.cols)))
  const { schema } = editor.state
  const tableType = schema.nodes['table']
  const rowType = schema.nodes['tableRow']
  const cellType = schema.nodes['tableCell']
  const headerType = schema.nodes['tableHeader']
  const paragraphType = schema.nodes['paragraph']
  if (!tableType || !rowType || !cellType || !headerType || !paragraphType) return false

  const rowNodes = Array.from({ length: rows }, (_, rowIndex) => {
    const type = rowIndex === 0 && opts.withHeaderRow ? headerType : cellType
    const cells = Array.from({ length: cols }, () => type.createAndFill(null, paragraphType.create())!)
    return rowType.create(null, cells)
  })

  const tableNode = tableType.create(
    {
      width: sanitizeDimension(opts.width),
      height: sanitizeDimension(opts.height),
      dashedBorders: opts.dashedBorders === true,
      altRows: opts.altRows === true,
      resizable: opts.resizable !== false,
      align: 'left',
    },
    rowNodes,
  )

  const tr = editor.state.tr.replaceSelectionWith(tableNode).scrollIntoView()
  editor.view.dispatch(tr)
  editor.commands.focus()
  return true
}

export function getActiveTable(editor: Editor): { pos: number; attrs: EditorTableAttrs; hasHeaderRow: boolean; rows: number; cols: number } | null {
  const found = findTable(editor.state.selection.$from)
  if (!found) return null
  const firstRow = found.node.firstChild
  const hasHeaderRow = Boolean(firstRow && firstRow.firstChild?.type.name === 'tableHeader')
  return {
    pos: found.pos,
    attrs: found.node.attrs as EditorTableAttrs,
    hasHeaderRow,
    rows: found.node.childCount,
    cols: firstRow ? firstRow.childCount : 0,
  }
}

export function updateActiveTable(editor: Editor, patch: Partial<EditorTableAttrs>): boolean {
  const found = findTable(editor.state.selection.$from)
  if (!found) return false
  const tr = editor.state.tr.setNodeMarkup(found.pos, undefined, { ...found.node.attrs, ...patch })
  editor.view.dispatch(tr)
  return true
}

export function runTableCommand(
  editor: Editor,
  command:
    | 'addRowBefore'
    | 'addRowAfter'
    | 'deleteRow'
    | 'addColumnBefore'
    | 'addColumnAfter'
    | 'deleteColumn'
    | 'toggleHeaderRow'
    | 'deleteTable',
): boolean {
  const map = {
    addRowBefore,
    addRowAfter,
    deleteRow,
    addColumnBefore,
    addColumnAfter,
    deleteColumn,
    toggleHeaderRow,
    deleteTable,
  } as const
  const ok = map[command](editor.state, editor.view.dispatch)
  editor.commands.focus()
  return ok
}

export function setTableCellAttribute(
  editor: Editor,
  name: 'backgroundColor' | 'textColor' | 'verticalAlign',
  value: string | RichTextEditorVerticalAlign | null,
): boolean {
  const ok = setCellAttr(name, value)(editor.state, editor.view.dispatch)
  editor.commands.focus()
  return ok
}

export function isEditorInTable(editor: Editor): boolean {
  return isInTable(editor.state)
}

export function setEditorSearch(editor: Editor, patch: Partial<Pick<SearchPluginState, 'query' | 'caseSensitive' | 'activeIndex'>>): void {
  editor.view.dispatch(editor.state.tr.setMeta(EDITOR_SEARCH_KEY, patch))
}

export function replaceActiveSearchMatch(editor: Editor, replacement: string): boolean {
  const search = EDITOR_SEARCH_KEY.getState(editor.state)
  if (!search || search.matches.length === 0) return false
  const match = search.matches[search.activeIndex]
  if (!match) return false
  const tr = editor.state.tr.insertText(replacement, match.from, match.to)
  editor.view.dispatch(tr)
  return true
}

export function replaceAllSearchMatches(editor: Editor, replacement: string): number {
  const search = EDITOR_SEARCH_KEY.getState(editor.state)
  if (!search || search.matches.length === 0) return 0
  const tr = editor.state.tr
  for (let i = search.matches.length - 1; i >= 0; i--) {
    const m = search.matches[i]!
    tr.insertText(replacement, m.from, m.to)
  }
  editor.view.dispatch(tr)
  return search.matches.length
}
