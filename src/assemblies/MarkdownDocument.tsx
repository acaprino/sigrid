// A Markdown document that is read, searched and edited in one place: a page of a handbook, a note kept as a file, the
// README of a project. It puts together what the toolkit already has: the drawn text is `MarkdownBlocks
// variant="article"` on a `ReadingLayout` with its index (`OnThisPage`, from the same headings), the source is a
// `CodeView` in Markdown, and the bar over them is a `Toolbar`. It has its own entry of the package (`./markdown`)
// because the editor is CodeMirror's: an app that only shows Markdown takes `MarkdownBlocks` and loads none of it.
// - The text is the app's: `value` in, `onChange` out at every change the person makes. With no `onChange` the
//   document is only read: no views to choose, no editor.
// - Three views: `read` (the drawn text), `edit` (the source, with a bar of marks over it) and `split` (the source
//   and the drawn text side by side, offered where there is room for both: in a narrow place it is the editor alone).
// - One search for all of them, in the bar: it finds the text as it is read in `read` (a match may run through a bold
//   word or a link) and in the source wherever the editor is shown. What is found is painted in the colours of every
//   search of the toolkit, counted («2 of 6», read out), and stepped through with Enter and Shift+Enter or the two
//   arrows; at the last match it goes back to the first. Ctrl F (⌘F) inside the document goes to the field, Esc
//   empties and closes it.
// - The marks of the editor write Markdown around the selection or before its lines, and take it away when it is
//   already there: bold (Ctrl B), italic (Ctrl I), code, link (Ctrl K), the three lists and the quote.
// - `onLink` says how a link is followed, as on `MarkdownBlocks`; a link to a heading of the document («#install»)
//   goes there by itself. Without it links are shown and not followed.
// - `plugins` draw fenced blocks of their language in the drawn text (`mermaidPlugin`, the app's own), as on
//   `MarkdownBlocks`; the source keeps them as the text they are.
// - Images: `resolveImage` says where an image the app keeps is drawn from, as on `MarkdownBlocks`. With
//   `onUploadImage` (the same as `RichTextEditor`'s) an image pasted in the editor, dropped on it or chosen with the
//   Image tool of its bar is handed to the app, which keeps it and gives its address: the editor writes
//   «![name](address)» where the image was put. A promise rejected writes nothing (the app says why).
// - `fill` makes it as tall as the region that holds it (a pane, the body of a `Page fit`): the bar stays and the
//   text scrolls under it. Absent, it is as tall as its text and the bar stays in sight while the page scrolls.
import * as React from 'react'
import { EditorSelection, Prec, StateEffect, StateField, type ChangeSpec, type Extension } from '@codemirror/state'
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view'
import { Icon } from '../icons'
import { ChevronDown, ChevronUp } from '../internal/chrome-glyphs'
import { ensureStyle } from '../internal/look'
import { markdownHeadings, type MarkdownPlugin } from '../internal/markdown'
import { findInText, findTextRanges, paintFound } from '../internal/text-find'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import type { FontId } from '../theme-catalog'
import { fontById, MONO_FONT_VARIABLE } from '../themes'
import { useWords } from '../words'
import { MarkdownBlocks } from '../components/markdown-blocks'
import { OnThisPage, type OnThisPageItem } from '../components/on-this-page'
import { ReadingLayout } from '../layout/reading-layout'
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSearch, ToolbarSeparator, ToolbarSpacer } from '../layout/toolbar'
import { CodeView, type CodeViewHandle } from './CodeView'
import { useSourcePaste } from './editor-paste'
import markdownSourceCss from './markdown-source.css?inline'

const MARKDOWN_SOURCE_STYLE_ID = 'sigrid-markdown-source-look'

/** How the document is shown: the drawn text, the source, or both side by side. */
export type MarkdownDocumentMode = 'read' | 'edit' | 'split'

/** What the app can do to the document, through its `ref`. */
export type MarkdownDocumentHandle = {
  /** Opens the search and gives its field the keyboard (the app's own key for «Find»). */
  focusSearch(): void
  /** Gives the keyboard to the editor, where it is shown. */
  focus(): void
}

export type MarkdownDocumentProps = {
  ref?: React.Ref<MarkdownDocumentHandle> | undefined
  /** The Markdown source. */
  value: string
  /** The source changed by what the person did. Absent: the document is only read. */
  onChange?: ((value: string) => void) | undefined
  /** The view, when the app decides it. Absent: the document keeps it, from `defaultMode`. */
  mode?: MarkdownDocumentMode | undefined
  /** The view it opens in: `read` by default. */
  defaultMode?: MarkdownDocumentMode | undefined
  onModeChange?: ((mode: MarkdownDocumentMode) => void) | undefined
  /** The name of the document for screen readers («Release notes»). Default: the toolkit's word («Document»). */
  'aria-label'?: string | undefined
  /** Which document this is: the editor keeps the undo steps and the selection of each one (`CodeView docId`), across the views. */
  docId?: string | undefined
  /** The index of the sections beside the drawn text (`OnThisPage`), where the document has at least two. On by default. */
  outline?: boolean | undefined
  /** Text size in both panes: `md` (default) or `lg`. */
  size?: 'md' | 'lg' | undefined
  /** Body font for the rendered Markdown. Defaults to the inherited face. */
  font?: FontId | undefined
  /** Font for the Markdown source. Defaults to the theme's monospace face. */
  sourceFont?: FontId | undefined
  /** Follows a link, given its address as written. A link to a heading of this document is followed here. */
  onLink?: ((href: string) => void) | undefined
  /** What draws a fenced block of its language in place of the code box (`MarkdownBlocks plugins`). A constant: the same list at every render. */
  plugins?: readonly MarkdownPlugin[] | undefined
  /** Where an image is drawn from, given its address as written (`MarkdownBlocks resolveImage`): an image the app keeps, such as one uploaded. */
  resolveImage?: ((src: string) => string | null | undefined) | undefined
  /**
   * Keeps an image the person puts in the text (pasted, dropped on the editor, chosen with the Image tool) and gives
   * the address it is written with, as `RichTextEditor`'s: «![name](address)» goes where the image was put. Rejected,
   * nothing is written. Absent: no Image tool, and an image pasted or dropped is not taken.
   */
  onUploadImage?: ((file: File) => string | Promise<string>) | undefined
  /** More tools for the bar, after the views (`ToolbarButton`s: save, export, a `SaveStatus`). */
  tools?: React.ReactNode
  /** As tall as the region that holds it: the bar stays and the text scrolls under it. */
  fill?: boolean | undefined
  className?: string | undefined
}

/** The width, in px, from which the source and the drawn text stand side by side. */
const SPLIT_FROM = 720

// ── The search in the source: the matches as marks of the editor, in the colours `code-theme.ts` gives a search. ──

type Found = { readonly matches: readonly { from: number; to: number }[]; readonly current: number }
const setFound = StateEffect.define<Found>()
const HIT = Decoration.mark({ class: 'cm-searchMatch' })
const HIT_CURRENT = Decoration.mark({ class: 'cm-searchMatch cm-searchMatch-selected' })
/** The marks of what was found, over a text `end` characters long: a match past the end is of a text the editor no longer holds. */
const marksOf = ({ matches, current }: Found, end: number): DecorationSet =>
  Decoration.set(matches.flatMap(({ from, to }, at) => (to <= end ? [(at === current ? HIT_CURRENT : HIT).range(from, to)] : [])))

/** The editor's part that holds the marks: a state made anew (another document, the editor made again) starts from what `latest` holds. */
const foundField = (latest: () => Found) =>
  StateField.define<DecorationSet>({
    create: (state) => marksOf(latest(), state.doc.length),
    update(marks, tr) {
      let next = marks.map(tr.changes)
      for (const effect of tr.effects) if (effect.is(setFound)) next = marksOf(effect.value, tr.newDoc.length)
      return next
    },
    provide: (field) => EditorView.decorations.from(field),
  })

// ── The marks: Markdown written around the selection or before its lines, taken away when it is already there. ──

/** How many of `char` stand in a row before (`step` -1) or after (`step` 1) `pos`, up to three. */
function runOf(view: EditorView, pos: number, step: 1 | -1, char: string): number {
  let count = 0
  while (count < 3) {
    const at = step === 1 ? pos + count : pos - count - 1
    if (at < 0 || at >= view.state.doc.length || view.state.sliceDoc(at, at + 1) !== char) break
    count += 1
  }
  return count
}

/** Puts `mark` on both sides of each selection, or takes it away when it is there; an empty selection gets `empty` between the marks, selected. */
function toggleMark(view: EditorView, mark: string, empty = ''): boolean {
  const star = mark[0] === '*'
  view.dispatch(
    view.state.changeByRange((range) => {
      const size = mark.length
      // Bold is two asterisks and italic one: a run of three holds both, a run of two only the bold.
      const run = star ? Math.min(runOf(view, range.from, -1, '*'), runOf(view, range.to, 1, '*')) : 0
      const around = star ? (size === 2 ? run >= 2 : run % 2 === 1) : view.state.sliceDoc(range.from - size, range.from) === mark && view.state.sliceDoc(range.to, range.to + size) === mark
      if (around) {
        return { changes: [{ from: range.from - size, to: range.from }, { from: range.to, to: range.to + size }], range: EditorSelection.range(range.from - size, range.to - size) }
      }
      // The selection may hold the marks themselves («*word*» selected whole): they are taken away from inside it.
      const long = range.to - range.from > 2 * size
      const inner = star && long ? Math.min(runOf(view, range.from, 1, '*'), runOf(view, range.to, -1, '*')) : 0
      const within = star ? (size === 2 ? inner >= 2 : inner % 2 === 1) : long && view.state.sliceDoc(range.from, range.from + size) === mark && view.state.sliceDoc(range.to - size, range.to) === mark
      if (within) {
        return { changes: [{ from: range.from, to: range.from + size }, { from: range.to - size, to: range.to }], range: EditorSelection.range(range.from, range.to - 2 * size) }
      }
      const insert = range.empty ? empty : ''
      return {
        changes: [{ from: range.from, insert: mark + insert }, { from: range.to, insert: mark }],
        range: EditorSelection.range(range.from + size, range.to + size + insert.length),
      }
    }),
    { userEvent: 'input', scrollIntoView: true },
  )
  view.focus()
  return true
}

/** Writes the selection as a link, its address selected so the next keys type it. */
/** The kinds of image the editor takes, as `RichTextEditor`'s dialog does. */
const IMAGE_TYPES = 'image/png,image/jpeg,image/gif,image/webp,image/avif'
const isImageFile = (file: File) => IMAGE_TYPES.split(',').includes(file.type)

/** The places where images are being kept by the app, carried through the edits made meanwhile. */
const addPlace = StateEffect.define<{ id: number; pos: number }>()
const dropPlace = StateEffect.define<number>()
const imagePlaces = StateField.define<readonly { id: number; pos: number }[]>({
  create: () => [],
  update(places, tr) {
    let next = tr.docChanged ? places.map((place) => ({ id: place.id, pos: tr.changes.mapPos(place.pos, 1) })) : places
    for (const effect of tr.effects) {
      if (effect.is(addPlace)) next = [...next, effect.value]
      else if (effect.is(dropPlace)) next = next.filter((place) => place.id !== effect.value)
    }
    return next
  },
})
let placeIds = 0

/**
 * Hands each image to the app and writes «![name](address)» for those it kept, where they were put (`at`, carried
 * through the edits made while the app kept them). The name is the file's without its extension; an address with a
 * space or a parenthesis is written in «<…>». The editor showing another document by then writes nothing.
 */
function putImages(view: EditorView, files: readonly File[], at: number, upload: (file: File) => string | Promise<string>) {
  const id = (placeIds += 1)
  view.dispatch({ effects: addPlace.of({ id, pos: at }) })
  void Promise.allSettled(files.map((file) => Promise.resolve().then(() => upload(file)))).then((results) => {
    if (!view.dom.isConnected) return
    const place = view.state.field(imagePlaces, false)?.find((each) => each.id === id)
    if (!place) return
    const written = results.flatMap((result, n) => {
      if (result.status !== 'fulfilled' || typeof result.value !== 'string' || !result.value.trim()) return []
      const name = files[n]!.name.replace(/\.[^.]+$/, '').replace(/[[\]\\]/g, '')
      const address = result.value.trim()
      return [`![${name}](${/[\s()<>]/.test(address) ? `<${address.replace(/[<>]/g, encodeURIComponent)}>` : address})`]
    })
    const insert = written.join('\n')
    view.dispatch(
      insert
        ? { changes: { from: place.pos, insert }, selection: { anchor: place.pos + insert.length }, effects: dropPlace.of(id), userEvent: 'input', scrollIntoView: true }
        : { effects: dropPlace.of(id) },
    )
  })
}

/** The images among files pasted or dropped. */
const imagesIn = (data: DataTransfer | null) => [...(data?.files ?? [])].filter(isImageFile)

function insertLink(view: EditorView, text: string): boolean {
  view.dispatch(
    view.state.changeByRange((range) => {
      const words = range.empty ? text : view.state.sliceDoc(range.from, range.to)
      const start = range.from + words.length + 3
      return { changes: { from: range.from, to: range.to, insert: `[${words}](url)` }, range: EditorSelection.range(start, start + 3) }
    }),
    { userEvent: 'input', scrollIntoView: true },
  )
  view.focus()
  return true
}

type LineKind = 'bullet' | 'ordered' | 'check' | 'quote'
/** What opens an item of a list, after its indent: a checkbox, a bullet or a number. */
const LIST = /^(\s*)(?:([-*]\s+\[[ xX]\]\s+)|([-*]\s+)|(\d+[.)]\s+))/
const QUOTE = /^(\s*)>\s?/

/** Makes the lines of the selection items of a list (or a quote), and plain lines again when they all already are. */
function toggleLines(view: EditorView, kind: LineKind): boolean {
  const { state } = view
  const lines = new Map<number, { from: number; text: string }>()
  for (const range of state.selection.ranges) {
    for (let at = state.doc.lineAt(range.from).number; at <= state.doc.lineAt(range.to).number; at += 1) {
      const line = state.doc.line(at)
      lines.set(at, { from: line.from, text: line.text })
    }
  }
  // An empty line between the others is left alone, unless it is all there is.
  const all = [...lines.values()]
  const written = all.filter((line) => line.text.trim() !== '')
  const target = written.length > 0 ? written : all
  const kindOf = (text: string): LineKind | null => {
    const m = LIST.exec(text)
    return m ? (m[2] ? 'check' : m[3] ? 'bullet' : 'ordered') : null
  }
  const has = (text: string) => (kind === 'quote' ? QUOTE.test(text) : kindOf(text) === kind)
  const remove = target.every((line) => has(line.text))
  const changes: ChangeSpec[] = []
  let number = 1
  for (const { from, text } of target) {
    const open = (kind === 'quote' ? QUOTE : LIST).exec(text)
    const indent = open?.[1]?.length ?? /^\s*/.exec(text)![0].length
    const taken = open ? open[0].length - indent : 0
    const insert = remove ? '' : kind === 'quote' ? '> ' : kind === 'bullet' ? '- ' : kind === 'check' ? '- [ ] ' : `${number++}. `
    changes.push({ from: from + indent, to: from + indent + taken, insert })
  }
  view.dispatch({ changes, userEvent: 'input', scrollIntoView: true })
  view.focus()
  return true
}

/** The sections the index names: the two levels under the title (a single `#` is the name of the page, not a section). */
function outlineOf(text: string): OnThisPageItem[] {
  const heads = markdownHeadings(text)
  const titles = heads.filter((h) => h.level === 1)
  const sections = titles.length === 1 ? heads.filter((h) => h.level > 1) : heads
  if (sections.length === 0) return []
  const top = Math.min(...sections.map((h) => h.level))
  return sections.filter((h) => h.level <= top + 1).map((h) => ({ id: h.id, title: h.text, level: h.level === top ? 2 : 3 }))
}

/** A Markdown document: read with its index, searched, and edited as source with a bar of marks. */
function MarkdownDocument({ ref, value, onChange, mode: asked, defaultMode = 'read', onModeChange, 'aria-label': ariaLabel, docId, outline = true, size = 'md', font, sourceFont, onLink, plugins, resolveImage, onUploadImage, tools, fill = false, className }: MarkdownDocumentProps) {
  const words = useWords().markdownDocument
  const root = React.useRef<HTMLElement>(null)
  React.useLayoutEffect(() => {
    const doc = root.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
    if (doc) ensureStyle(doc, MARKDOWN_SOURCE_STYLE_ID, markdownSourceCss)
  }, [])
  const text = React.useRef<HTMLDivElement>(null)
  const editor = React.useRef<CodeViewHandle>(null)
  const canEdit = onChange !== undefined

  // The view: the app's or the document's own; `split` only where both fit.
  const [own, setOwn] = React.useState<MarkdownDocumentMode>(defaultMode)
  const [wide, setWide] = React.useState(false)
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const read = (width: number) => {
      if (width > 0) setWide(width >= SPLIT_FROM)
    }
    read(el.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) read(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const chosen = canEdit ? (asked ?? own) : 'read'
  const shown: MarkdownDocumentMode = chosen === 'split' && !wide ? 'edit' : chosen
  const focusSource = React.useCallback(() => editor.current?.view?.focus(), [])
  const paste = useSourcePaste(true, shown !== 'read', focusSource, docId)
  const choose = (next: MarkdownDocumentMode) => {
    if (asked === undefined) setOwn(next)
    onModeChange?.(next)
  }

  // The search: one text, found in the drawn text (`read`) or in the source (where the editor is).
  const [query, setQuery] = React.useState('')
  const [searching, setSearching] = React.useState(false)
  const [at, setAt] = React.useState(0)
  const [inText, setInText] = React.useState(0)
  /** Counts each new look at the drawn text, so what is painted follows a text drawn again with as many matches. */
  const [looked, setLooked] = React.useState(0)
  const [focusAsked, setFocusAsked] = React.useState(0)
  const ranges = React.useRef<Range[]>([])
  /**
   * The match is brought into view after the person moved to it (a new text, a step, another view), not when the page
   * changes under it: each move has a number, and a move is answered once, by the render that holds it (an effect of
   * an earlier render, run late, does not take it).
   */
  const [moves, setMoves] = React.useState(0)
  const move = `${moves}:${shown}`
  const reached = React.useRef(move)
  const inSource = shown !== 'read'
  const matches = React.useMemo(() => (inSource ? findInText(value, query.trim() ? query : '') : []), [inSource, value, query])
  const total = inSource ? matches.length : inText
  const current = total === 0 ? 0 : ((at % total) + total) % total

  const search = (next: string) => {
    setMoves((n) => n + 1)
    setAt(0)
    setQuery(next)
  }
  const step = (by: 1 | -1) => {
    if (total === 0) return
    setMoves((n) => n + 1)
    setAt((current + by + total) % total)
  }
  const focusSearch = React.useCallback(() => {
    setSearching(true)
    setFocusAsked((n) => n + 1)
  }, [])
  React.useEffect(() => {
    if (focusAsked === 0) return
    const field = root.current?.querySelector<HTMLInputElement>('[data-slot="markdown-document-bar"] input[type="search"]')
    field?.focus()
    field?.select()
  }, [focusAsked])

  React.useImperativeHandle(ref, (): MarkdownDocumentHandle => ({ focusSearch, focus: () => editor.current?.focus() }), [focusSearch])

  // The drawn text is searched when the words change and whenever it is drawn again (a block of code that took its
  // colours, an edit): the ranges are over its nodes as they are now.
  React.useEffect(() => {
    const el = text.current
    if (!el || inSource || !query.trim()) {
      ranges.current = []
      setInText(0)
      return
    }
    const page = el.ownerDocument
    const view = page.defaultView
    let frame = 0
    const seek = () => {
      frame = 0
      ranges.current = findTextRanges(el, query)
      setInText(ranges.current.length)
      setLooked((n) => n + 1)
    }
    seek()
    const observer = new MutationObserver(() => {
      if (frame === 0 && view) frame = view.requestAnimationFrame(seek)
    })
    observer.observe(el, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      if (frame !== 0) view?.cancelAnimationFrame(frame)
    }
  }, [inSource, query])

  // What was found in the drawn text, painted over its own nodes; the match the search stands on is brought into view.
  const owner = React.useRef({}).current
  React.useEffect(() => {
    const page = root.current?.ownerDocument
    if (!page) return
    const found = inSource ? [] : ranges.current
    const here = found[current] ?? null
    paintFound(page, owner, { ranges: found, current: here })
    if (here && reached.current !== move) {
      reached.current = move
      const el = here.startContainer.parentElement
      el?.scrollIntoView?.({ block: 'center', inline: 'nearest' })
    }
  }, [inSource, current, looked, inText, owner, move])
  React.useEffect(() => {
    const page = root.current?.ownerDocument
    return () => {
      if (page) paintFound(page, owner, null)
    }
  }, [owner])

  // What was found in the source, as marks of the editor.
  const found = React.useRef<Found>({ matches: [], current: 0 })
  React.useEffect(() => {
    found.current = { matches, current }
    const view = editor.current?.view
    if (!view || !inSource) return
    const here = matches[current]
    const scroll = here && reached.current !== move && here.to <= view.state.doc.length
    if (scroll) reached.current = move
    view.dispatch({ effects: [setFound.of({ matches, current }), ...(scroll ? [EditorView.scrollIntoView(here.from, { y: 'center' })] : [])] })
  }, [inSource, matches, current, docId, move])

  // The images the person puts in the text go to the app (the latest `onUploadImage`, read when one is put).
  const upload = React.useRef(onUploadImage)
  upload.current = onUploadImage
  const takesImages = onUploadImage !== undefined
  const picker = React.useRef<HTMLInputElement>(null)

  // The editor's own keys: the search of the document in place of CodeMirror's panel, and the marks.
  const linkText = words.linkText
  const extensions = React.useMemo<readonly Extension[]>(
    () => [
      foundField(() => found.current),
      ...(takesImages
        ? [
            imagePlaces,
            EditorView.domEventHandlers({
              paste: (event, view) => {
                const files = imagesIn(event.clipboardData)
                if (files.length === 0 || !upload.current) return false
                event.preventDefault()
                putImages(view, files, view.state.selection.main.head, upload.current)
                return true
              },
              drop: (event, view) => {
                const files = imagesIn(event.dataTransfer)
                if (files.length === 0 || !upload.current) return false
                event.preventDefault()
                putImages(view, files, view.posAtCoords({ x: event.clientX, y: event.clientY }) ?? view.state.selection.main.head, upload.current)
                return true
              },
            }),
          ]
        : []),
      Prec.highest(
        keymap.of([
          { key: 'Mod-f', run: () => (focusSearch(), true) },
          // CodeMirror's «find next» keys would open its own panel: they go to the document's search too.
          { key: 'Mod-g', run: () => (focusSearch(), true), shift: () => (focusSearch(), true) },
          { key: 'F3', run: () => (focusSearch(), true), shift: () => (focusSearch(), true) },
          { key: 'Mod-b', run: (view) => toggleMark(view, '**') },
          { key: 'Mod-i', run: (view) => toggleMark(view, '*') },
          { key: 'Mod-k', run: (view) => insertLink(view, linkText) },
        ]),
      ),
    ],
    [focusSearch, linkText, takesImages],
  )
  const withEditor = (run: (view: EditorView) => void) => () => {
    const view = editor.current?.view
    if (view) run(view)
  }

  // A link to a heading of this document goes there; any other is the app's.
  const follow = onLink
    ? (href: string) => {
        if (href.startsWith('#')) {
          let id = href.slice(1)
          try {
            id = decodeURIComponent(id)
          } catch {
            // An address that is not encoded is taken as written.
          }
          const target = root.current?.ownerDocument.getElementById(id)
          if (target && text.current?.contains(target)) {
            target.scrollIntoView?.({ block: 'start' })
            return
          }
        }
        onLink(href)
      }
    : undefined

  const sections = React.useMemo(() => (outline ? outlineOf(value) : []), [outline, value])
  const label = ariaLabel ?? words.label
  // Under a bar that stays in sight a heading lands clear of it.
  const drawn = (
    <div ref={text} style={font ? { fontFamily: fontById(font).stack } : undefined}>
      <MarkdownBlocks variant="article" size={size} text={value} onLink={follow} plugins={plugins} resolveImage={resolveImage} className={fill ? undefined : '[&_:is(h1,h2,h3,h4,h5,h6)]:scroll-mt-16'} />
    </div>
  )
  const source = (
    <div
      data-slot="markdown-document-source"
      onPasteCapture={(event) => {
        const view = editor.current?.view
        if (!view || !view.contentDOM.contains(event.target as Node)) return
        const { doc, selection } = view.state
        paste.capture(event, (content) => {
          if (editor.current?.view !== view || view.state.doc !== doc || !view.state.selection.eq(selection)) return
          view.dispatch({ ...view.state.replaceSelection(content), userEvent: 'input.paste', scrollIntoView: true })
        })
      }}
      data-size={size}
      style={sourceFont ? { [MONO_FONT_VARIABLE]: fontById(sourceFont).stack } as React.CSSProperties : undefined}
      className={cn('flex min-w-0 flex-col', fill && 'min-h-0 flex-1')}
    >
      <div className="border-b border-line px-(--pad-sm) py-1">
        <Toolbar aria-label={words.format} size="sm">
          <ToolbarButton label={words.bold} shortcut="Ctrl+B" icon={<Icon name="bold" />} onClick={withEditor((view) => toggleMark(view, '**'))} />
          <ToolbarButton label={words.italic} shortcut="Ctrl+I" icon={<Icon name="italic" />} onClick={withEditor((view) => toggleMark(view, '*'))} />
          <ToolbarButton label={words.code} icon={<Icon name="code" />} onClick={withEditor((view) => toggleMark(view, '`'))} />
          <ToolbarButton label={words.link} shortcut="Ctrl+K" icon={<Icon name="link" />} onClick={withEditor((view) => insertLink(view, linkText))} />
          {paste.menu}
          <ToolbarSeparator />
          <ToolbarButton label={words.bulletList} icon={<Icon name="bulletList" />} onClick={withEditor((view) => toggleLines(view, 'bullet'))} />
          <ToolbarButton label={words.numberedList} icon={<Icon name="listOrdered" />} onClick={withEditor((view) => toggleLines(view, 'ordered'))} />
          <ToolbarButton label={words.checklist} icon={<Icon name="tasks" />} onClick={withEditor((view) => toggleLines(view, 'check'))} />
          <ToolbarButton label={words.quote} icon={<Icon name="quote" />} onClick={withEditor((view) => toggleLines(view, 'quote'))} />
          {takesImages ? (
            <>
              <ToolbarSeparator />
              <ToolbarButton label={words.image} icon={<Icon name="image" />} onClick={() => picker.current?.click()} />
            </>
          ) : null}
        </Toolbar>
        {takesImages ? (
          <input
            ref={picker}
            type="file"
            accept={IMAGE_TYPES}
            multiple
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(event) => {
              const files = [...(event.currentTarget.files ?? [])].filter(isImageFile)
              event.currentTarget.value = ''
              const view = editor.current?.view
              if (view && files.length > 0 && upload.current) {
                putImages(view, files, view.state.selection.main.head, upload.current)
                view.focus()
              }
            }}
          />
        ) : null}
      </div>
      {paste.banner}
      <CodeView ref={editor} value={value} onChange={onChange} language="markdown" docId={docId} lineNumbers={false} wrap fill={fill} extensions={extensions} aria-label={words.source} />
    </div>
  )

  return (
    <section
      ref={root}
      data-slot="markdown-document"
      data-mode={shown}
      data-fill={fill || undefined}
      aria-label={label}
      className={cn('flex min-w-0 flex-col bg-paper text-ink', fill && 'h-full min-h-0 w-full flex-1', className)}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return
        // The document's own field: a search the app put among its `tools` keeps its Enter.
        const field = event.target instanceof HTMLInputElement && event.target.type === 'search' && event.target.closest('[data-slot="markdown-document-find"]') !== null
        if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
          event.preventDefault()
          focusSearch()
        } else if (field && event.key === 'Enter') {
          event.preventDefault()
          step(event.shiftKey ? -1 : 1)
        }
      }}
    >
      <div data-slot="markdown-document-bar" className={cn('z-10 border-b border-line bg-paper px-(--pad-sm) py-1', !fill && 'sticky top-0')}>
        <Toolbar aria-label={words.tools} wrap>
          {canEdit ? (
            <ToolbarGroup aria-label={words.view}>
              <ToolbarButton label={words.read} keepWord pressed={chosen === 'read'} onClick={() => choose('read')}>{words.read}</ToolbarButton>
              <ToolbarButton label={words.edit} keepWord pressed={chosen === 'edit' || (chosen === 'split' && !wide)} onClick={() => choose('edit')}>{words.edit}</ToolbarButton>
              {wide ? <ToolbarButton label={words.split} keepWord pressed={chosen === 'split'} onClick={() => choose('split')}>{words.split}</ToolbarButton> : null}
            </ToolbarGroup>
          ) : null}
          {tools}
          <ToolbarSpacer />
          {/* The field and what it found go to the next row together where the bar is short of room. */}
          <div data-slot="markdown-document-find" className="flex min-w-0 items-center gap-1">
            <ToolbarSearch label={words.find} value={query} onValueChange={search} open={searching} onOpenChange={setSearching} closed="field" shortcut="Ctrl F" className="w-40 @md/toolbar:w-64" />
            {query.trim() ? (
              <>
                <span data-slot="markdown-document-count" aria-live="polite" aria-atomic="true" className="px-1 text-sm font-medium whitespace-nowrap text-ink tabular-nums">
                  {total === 0 ? words.none : words.count(current + 1, total)}
                </span>
                <ToolbarButton label={words.previous} shortcut="Shift+Enter" icon={<ChevronUp aria-hidden="true" className="size-4" />} disabled={total === 0} onClick={() => step(-1)} />
                <ToolbarButton label={words.next} shortcut="Enter" icon={<ChevronDown aria-hidden="true" className="size-4" />} disabled={total === 0} onClick={() => step(1)} />
              </>
            ) : null}
          </div>
        </Toolbar>
      </div>
      {/*
        The editor stays in the same place of the tree in every view, hidden while the document is read: going from one
        view to another (or the place growing narrow under `split`) keeps its undo steps, its selection and its keys.
      */}
      {canEdit ? (
        <div
          data-slot={shown === 'split' ? 'markdown-document-split' : 'markdown-document-edit'}
          hidden={shown === 'read'}
          className={cn(shown === 'split' ? 'grid min-w-0 grid-cols-2 divide-x divide-line' : 'flex min-w-0 flex-col', fill && 'min-h-0 flex-1')}
        >
          {source}
          {shown === 'split' ? (
            <div data-slot="markdown-document-text" role="group" aria-label={words.preview} {...(fill ? { tabIndex: 0 } : {})} className={cn('min-w-0 p-6', fill && 'min-h-0 overflow-y-auto overscroll-contain', fill && FOCUS_RING_INSET)}>
              {drawn}
            </div>
          ) : null}
        </div>
      ) : null}
      {shown === 'read' ? (
        <div data-slot="markdown-document-text" {...(fill ? { tabIndex: 0, role: 'group', 'aria-label': label } : {})} className={cn(fill && 'min-h-0 flex-1 overflow-y-auto overscroll-contain', fill && FOCUS_RING_INSET)}>
          <ReadingLayout index={sections.length > 1 ? <OnThisPage items={sections} /> : undefined}>
            {drawn}
          </ReadingLayout>
        </div>
      ) : null}
    </section>
  )
}

export { MarkdownDocument }
