import { Fragment, createContext, useContext, useState, type ReactNode } from 'react'
import { Icon } from '../icons'
import { FOCUS_RING } from '../lib/focus'
import { useWords } from '../words'

// A small Markdown of our own, for a title and the notes under it. No dependencies and no `innerHTML`: the text becomes
// React elements, so a `<script>` written in a note stays text. Links are not opened from here (the app that uses the
// package does it): they are shown underlined, with the address as a hint. Where the app says how a link is followed
// (`MarkdownLinkContext`, `MarkdownBlocks onLink`) a link is a real anchor that hands its address to the app.
//
// Inline (title and notes): **bold** or __bold__, *italic* or _italic_, ~~strikethrough~~, `code`, [text](url) and
// ![words for the image](address "caption"). The address of a link is http(s), mailto, or a place of the same set of
// documents: «#anchor», «/path», «./page.md», «../page.md», «page.md». Any other scheme («javascript:») leaves the
// marks as text. The address of an image is kept as written: what it is drawn from is decided where it is drawn
// (`MarkdownImageContext`, the app's resolver for an image it keeps, such as one uploaded), and only from the web, an
// image in the text itself (`data:image/…`), a file the page holds (`blob:`) or a path of the same documents.
// In blocks (notes only): lines starting with «- », «* », «+ » or «1. » (lists; indented by two spaces or more under an
// item, a list of that item; an indented line goes on with the item; the first number is where the count starts), «- [ ] »
// and «- [x] » (checkboxes, read-only), «# » (heading), «> » (quote, holding blocks of its own), «> [!NOTE]» and the
// other kinds of GitHub (`TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, and the names other editors give them: a callout,
// its own words after the mark as its title), a fenced block of code («```lang» to «```», or «~~~»; unclosed it runs to
// the end, so a text still arriving shows as code from its first line), a table («| a | b |» over «| --- | :-: |», then
// its rows; a colon in the second line sets the side of a column); an empty line separates paragraphs. A «\*» stays an asterisk.
// The parser is here; `MarkdownBlocks` (`src/components/markdown-blocks.tsx`) draws the blocks.

type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'strong' | 'em' | 'del'; children: Inline[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; children: Inline[]; href: string }
  | { kind: 'image'; alt: string; src: string; title?: string }

const PAIRS: { open: string; kind: 'strong' | 'em' | 'del' }[] = [
  { open: '**', kind: 'strong' },
  { open: '__', kind: 'strong' },
  { open: '~~', kind: 'del' },
  { open: '*', kind: 'em' },
  { open: '_', kind: 'em' },
]

/** An address a link may carry: the web, a mail, or a place of the same documents (an anchor, a path, a file). Never another scheme. */
const WEB_HREF = /^(https?:\/\/|mailto:)\S+$/i
// «//host» and «/\host» are another site (a browser reads a backslash as a slash), never a path of the same documents.
const LOCAL_HREF = /^(#\S+|\/(?![\/\\])\S*|\.{1,2}\/\S*|[\w-]+(\/[\w.-]+)*\.[a-z0-9]+(#\S*)?)$/i
const isLinkHref = (href: string) => WEB_HREF.test(href) || (LOCAL_HREF.test(href) && !/^[a-z][a-z0-9+.-]*:/i.test(href))

const isWordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c)

/** Where the bracket opened at `from` closes, past escaped ones, code and the brackets inside it; -1 when it does not. */
function closing(src: string, from: number, open: string, close: string): number {
  let depth = 0
  for (let j = from; j < src.length; j++) {
    const ch = src[j]
    if (ch === '\\') j++
    else if (ch === '`' && open === '[') {
      const end = src.indexOf('`', j + 1)
      if (end > j) j = end
    } else if (ch === open) depth++
    else if (ch === close && --depth === 0) return j
  }
  return -1
}

/** What a link or an image points at, as written between its parentheses: the address (in «<…>» when it holds spaces) and a title in quotes. */
function targetOf(raw: string): { url: string; title?: string } | null {
  const m = raw.trim().match(/^(?:<([^<>]*)>|(\S+))(?:\s+(?:"([^"]*)"|'([^']*)'))?$/)
  if (!m) return null
  const title = m[3] ?? m[4]
  return { url: (m[1] ?? m[2]!).trim(), ...(title ? { title } : {}) }
}

/** The inline text as a tree: missing closings leave the marks as text, never an error. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = []
  let text = ''
  const flush = () => {
    if (text) out.push({ kind: 'text', text })
    text = ''
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]!
    if (c === '\\' && i + 1 < src.length && /[\\`*_~[\]()#>!+-]/.test(src[i + 1]!)) {
      text += src[i + 1]
      i += 2
      continue
    }
    if (c === '`') {
      const end = src.indexOf('`', i + 1)
      if (end > i + 1) {
        flush()
        out.push({ kind: 'code', text: src.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    if (c === '[' || (c === '!' && src[i + 1] === '[')) {
      const image = c === '!'
      const start = image ? i + 1 : i
      const close = closing(src, start, '[', ']')
      const end = close > 0 && src[close + 1] === '(' ? closing(src, close + 1, '(', ')') : -1
      const target = end > close + 2 ? targetOf(src.slice(close + 2, end)) : null
      if (target && image) {
        flush()
        out.push({ kind: 'image', alt: plainOf(parseInline(src.slice(start + 1, close))), src: target.url, ...(target.title ? { title: target.title } : {}) })
        i = end + 1
        continue
      }
      if (target && close > start + 1 && isLinkHref(target.url)) {
        flush()
        out.push({ kind: 'link', href: target.url, children: parseInline(src.slice(start + 1, close)) })
        i = end + 1
        continue
      }
    }
    const pair = PAIRS.find((p) => src.startsWith(p.open, i))
    if (pair) {
      const { open } = pair
      const after = src[i + open.length]
      // It opens only before a non-blank character; «_» inside a word (file_name) does not open.
      const canOpen = after !== undefined && after !== ' ' && !(open[0] === '_' && isWordChar(src[i - 1]))
      if (canOpen) {
        let end = src.indexOf(open, i + open.length + 1)
        // `*a**` does not close the italic with the first asterisk of the bold
        while (end > 0 && open.length === 1 && src[end + 1] === open) end = src.indexOf(open, end + 2)
        const valid = end > 0 && src[end - 1] !== ' ' && !(open[0] === '_' && isWordChar(src[end + open.length]))
        if (valid) {
          flush()
          out.push({ kind: pair.kind, children: parseInline(src.slice(i + open.length, end)) })
          i = end + open.length
          continue
        }
      }
    }
    text += c
    i++
  }
  flush()
  return out
}

function plainOf(nodes: Inline[]): string {
  return nodes.map((n) => (n.kind === 'text' || n.kind === 'code' ? n.text : n.kind === 'image' ? n.alt : plainOf(n.children))).join('')
}

/**
 * The text without the inline marks: for accessible names, suggestions and wherever the plain title is needed. Like
 * `InlineMarkdown` it does not touch the block marks: «1. Call» stays «1. Call».
 */
export function plainText(src: string): string {
  return src
    .split('\n')
    .map((line) => plainOf(parseInline(line)))
    .join('\n')
}

/** True if the text has at least one mark the reader transforms: without one, it is shown as it is. */
export function hasMarkdown(src: string): boolean {
  return plainText(src) !== src
}

/**
 * How a link is followed: the app's, given the address as written. Absent (the default), a link is shown and not
 * followed. `MarkdownBlocks onLink` sets it for a text.
 */
export const MarkdownLinkContext = createContext<((href: string) => void) | null>(null)

const LINK = 'underline decoration-ink-mute underline-offset-2'

/** A link: shown with its address as a hint, or an anchor that hands the address to the app when it follows links. */
function MarkdownLink({ href, children }: { href: string; children: ReactNode }) {
  const follow = useContext(MarkdownLinkContext)
  if (!follow) return <span data-slot="md-link" title={href} className={LINK}>{children}</span>
  return (
    <a
      data-slot="md-link"
      href={href}
      className={`${LINK} rounded-sm hover:decoration-ink active:text-ink-soft ${FOCUS_RING}`}
      onClick={(event) => {
        // With a modifier the browser does what it does with every link (another tab, a download).
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        follow(href)
      }}
    >
      {children}
    </a>
  )
}

/**
 * Where an image is drawn from: the app's, given the address as written («attachments/plan.png», «upload:42»), returns
 * the address to draw it from (an object URL of a file it keeps, its server's address) or nothing to leave it out.
 * Absent (the default), an image is drawn from its address as written. `MarkdownBlocks resolveImage` sets it for a text.
 */
export const MarkdownImageContext = createContext<((src: string) => string | null | undefined) | null>(null)

/** What an image may be drawn from: the web, an image in the text itself, a file the page holds, a path of the same documents. */
const IMAGE_URL = /^(https?:\/\/\S+|blob:\S+|data:image\/[a-z0-9.+-]+[;,]\S*)$/i
const isImageUrl = (url: string) => IMAGE_URL.test(url) || (LOCAL_HREF.test(url) && !/^[a-z][a-z0-9+.-]*:/i.test(url))

/**
 * An image of the text: drawn lazily, as wide as its place at most, with its words for screen readers. One that may not
 * be drawn (another scheme, an address the app's resolver leaves out) or that does not load is its words beside the
 * mark of an image, never a broken picture.
 */
export function MarkdownImage({ alt, src, title, block = false }: { alt: string; src: string; title?: string | undefined; block?: boolean | undefined }) {
  const resolve = useContext(MarkdownImageContext)
  const words = useWords().markdown
  const [failed, setFailed] = useState<string | null>(null)
  const given = resolve ? resolve(src) : src
  const url = typeof given === 'string' && isImageUrl(given.trim()) ? given.trim() : null
  if (!url || failed === url)
    return (
      <span data-slot="md-image-missing" title={src} className="inline-flex max-w-full items-center gap-1 rounded-sm bg-paper-2 px-1 align-middle text-ink-mute">
        <Icon name="image" />
        <span className="min-w-0 break-words">
          <span className="sr-only">{words.imageMissing}: </span>
          {alt || src}
        </span>
      </span>
    )
  return (
    <img
      data-slot="md-image"
      src={url}
      alt={alt}
      {...(title ? { title } : {})}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(url)}
      className={block ? 'block h-auto max-w-full rounded-md outline-1 -outline-offset-1 outline-(--image-outline)' : 'inline h-auto max-w-full align-middle'}
    />
  )
}

/** The image a line holds alone (a paragraph that is only an image is drawn as a figure), or null. */
export function soleImage(line: string): { alt: string; src: string; title?: string } | null {
  const nodes = parseInline(line.trim())
  const only = nodes.length === 1 ? nodes[0]! : null
  return only?.kind === 'image' ? only : null
}

function renderInline(nodes: Inline[], key = ''): ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`
    switch (n.kind) {
      case 'text':
        return <Fragment key={k}>{n.text}</Fragment>
      case 'strong':
        return <strong key={k} className="font-semibold">{renderInline(n.children, k + '.')}</strong>
      case 'em':
        return <em key={k}>{renderInline(n.children, k + '.')}</em>
      case 'del':
        return <del key={k}>{renderInline(n.children, k + '.')}</del>
      case 'code':
        return <code key={k} className="rounded-sm bg-paper-2 px-1 font-mono text-xs">{n.text}</code>
      case 'link':
        return <MarkdownLink key={k} href={n.href}>{renderInline(n.children, k + '.')}</MarkdownLink>
      case 'image':
        return <MarkdownImage key={k} alt={n.alt} src={n.src} title={n.title} />
    }
  })
}

/** An inline line (the title): bold, italic, strikethrough, code, link. No blocks. */
export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderInline(parseInline(text))}</>
}

/** The words of a heading as an anchor: lowered, the marks and accents dropped, joined with hyphens; never empty. */
function slugOf(text: string): string {
  return (
    plainOf(parseInline(text))
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

/** The anchor of each heading of `blocks`, in order: the slug of its words, and `-2`, `-3`… where one repeats. */
export function headingAnchors(blocks: MarkdownBlock[]): string[] {
  const taken = new Map<string, number>()
  const anchors: string[] = []
  for (const b of blocks) {
    if (b.kind !== 'h') continue
    const slug = slugOf(b.text)
    const seen = taken.get(slug) ?? 0
    taken.set(slug, seen + 1)
    anchors.push(seen === 0 ? slug : `${slug}-${seen + 1}`)
  }
  return anchors
}

/**
 * The headings of a Markdown text, each with the anchor it takes in an article (`MarkdownBlocks variant="article"`):
 * what an `OnThisPage` is given, from the same source.
 */
export function markdownHeadings(src: string): { id: string; text: string; level: 1 | 2 | 3 | 4 | 5 | 6 }[] {
  const blocks = parseBlocks(src)
  const anchors = headingAnchors(blocks)
  let at = 0
  const out: { id: string; text: string; level: 1 | 2 | 3 | 4 | 5 | 6 }[] = []
  for (const b of blocks) {
    if (b.kind !== 'h') continue
    out.push({ id: anchors[at]!, text: plainOf(parseInline(b.text)), level: b.level })
    at += 1
  }
  return out
}

/**
 * A plugin for a text of Markdown: a kind of fenced block that is drawn instead of shown as code («```mermaid» as a
 * diagram, «```math» as a formula, a chart from its data). `MarkdownBlocks plugins` and `MarkdownDocument plugins`
 * take a list; the first one that names the fence's language draws it.
 */
export type MarkdownPlugin = {
  /** The languages of the fences it draws, as written after the fence («mermaid»); case is ignored. */
  readonly languages: readonly string[]
  /**
   * Draws the block. `code` is the text between the fences and `lang` the language as written; `source` is the block
   * as the toolkit shows code (the box with its `CopyButton`), for a plugin that cannot draw this text (a diagram
   * still being typed) or that shows the source beside its drawing. `open` is true while the closing fence has not
   * arrived yet (for example in a streaming assistant message).
   */
  readonly render: (block: { code: string; lang: string; source: ReactNode; open?: boolean | undefined; streaming?: boolean | undefined }) => ReactNode
}

/** The kinds of a callout («> [!NOTE]»), as GitHub names them. */
export type MarkdownCalloutKind = 'note' | 'tip' | 'important' | 'warning' | 'caution'

/** The name after «[!» as GitHub and the editors of notes write it, and the kind it is. */
const CALLOUT_KINDS: Readonly<Record<string, MarkdownCalloutKind>> = {
  note: 'note', info: 'note', abstract: 'note', summary: 'note', tldr: 'note', todo: 'note', question: 'note', example: 'note', quote: 'note',
  tip: 'tip', hint: 'tip', success: 'tip', check: 'tip', done: 'tip',
  important: 'important',
  warning: 'warning', attention: 'warning',
  caution: 'caution', danger: 'caution', error: 'caution', bug: 'caution', failure: 'caution', fail: 'caution', missing: 'caution',
}

/** The first line of a callout: «[!KIND]», a «+» or «-» (folding, in other editors) and its own title. */
const CALLOUT = /^\[!([a-z]+)\][+-]?(?:\s+(.*))?$/i

/** An item of a list: its text (an indented line under it goes on with it, after a line break), its box, its own lists. */
export type MarkdownListItem = { text: string; check?: boolean; lists?: MarkdownList[] }
/** A list: how far its items are indented (the item under another one is a list of that item) and the number it starts at. */
export type MarkdownList = { kind: 'ul' | 'ol'; items: MarkdownListItem[]; indent: number; start?: number }

export type MarkdownBlock =
  | { kind: 'p'; lines: string[] }
  | { kind: 'code'; lang: string; text: string; open?: boolean | undefined }
  | { kind: 'h'; text: string; level: 1 | 2 | 3 | 4 | 5 | 6 }
  | { kind: 'hr' }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'callout'; type: MarkdownCalloutKind; title: string; lines: string[] }
  | MarkdownList
  | { kind: 'table'; head: string[]; align: ('start' | 'center' | 'end' | null)[]; rows: string[][] }

/** How far a line is indented, a tab counting four spaces. */
function indentOf(line: string): number {
  let width = 0
  for (const ch of line) {
    if (ch === ' ') width += 1
    else if (ch === '\t') width += 4 - (width % 4)
    else break
  }
  return width
}

/** An item of a list: its marker («-», «*», «+», or a number and «.» or «)»), its box if any, its text. */
const LIST_ITEM = /^\s*(?:([-*+])|(\d{1,9})[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/

/** The second line of a table: a run of hyphens for each column, a colon at an end for its side. */
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

/** What opens another block: a line that starts one ends a table even when it holds a «|». */
const TABLE_BREAK = /^\s*(#{1,6}\s|>|[-*+]\s|\d+[.)]\s|([-*_])\s*(?:\2\s*){2,}$)/

/** The cells of a table's line: split at each «|» that is not escaped, the bars at the two ends dropped. */
function tableCells(line: string): string[] {
  const cells = line.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1').split(/(?<!\\)\|/)
  return cells.map((cell) => cell.trim().replace(/\\\|/g, '|'))
}

/** The opening of a fenced block: three or more backticks or tildes, then the language (its first word) if any. */
const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/

const isList = (b: MarkdownBlock | undefined): b is MarkdownList => b?.kind === 'ul' || b?.kind === 'ol'

/** The list the last item of `list` goes on in: its own last list, and so on down. */
function chainOf(list: MarkdownList): MarkdownList[] {
  const chain = [list]
  for (;;) {
    const items = chain[chain.length - 1]!.items
    const lists = items[items.length - 1]?.lists
    if (!lists?.length) return chain
    chain.push(lists[lists.length - 1]!)
  }
}
const innermost = (list: MarkdownList) => {
  const chain = chainOf(list)
  return chain[chain.length - 1]!
}

/** Puts an item where its indent places it: in the list open at its depth, a new list under the item above, or a new list. */
function addItem(blocks: MarkdownBlock[], m: RegExpMatchArray, indent: number) {
  const kind = m[1] ? 'ul' : 'ol'
  const item: MarkdownListItem = m[3] === undefined ? { text: m[4]! } : { text: m[4]!, check: m[3] !== ' ' }
  const fresh = (): MarkdownList => ({ kind, items: [item], indent, ...(kind === 'ol' && m[2] !== '1' ? { start: Number(m[2]) } : {}) })
  const root = blocks[blocks.length - 1]
  if (!isList(root)) {
    blocks.push(fresh())
    return
  }
  const chain = chainOf(root)
  // The lists deeper than this item are done.
  while (chain.length > 1 && chain[chain.length - 1]!.indent > indent) chain.pop()
  const open = chain[chain.length - 1]!
  if (indent >= open.indent + 2) {
    // Under the last item of the open list: a list of that item.
    const above = open.items[open.items.length - 1]!
    ;(above.lists ??= []).push(fresh())
  } else if (open.kind === kind) open.items.push(item)
  else if (chain.length === 1) blocks.push(fresh())
  else {
    // Another kind of list at the same depth, under the same item: a list of its own beside the first.
    const parent = chain[chain.length - 2]!
    parent.items[parent.items.length - 1]!.lists!.push(fresh())
  }
}

export function parseBlocks(src: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  const last = () => blocks[blocks.length - 1]
  // The fence that is open: its text so far, what closes it and how far its lines are indented.
  let fence: { lang: string; lines: string[]; mark: string; indent: number } | null = null
  const close = (closed: boolean) => {
    if (fence) {
      blocks.push({
        kind: 'code',
        lang: fence.lang,
        text: fence.lines.join('\n'),
        ...(closed ? {} : { open: true }),
      })
    }
    fence = null
  }
  for (const raw of src.replace(/\r\n?/g, '\n').split('\n')) {
    if (fence) {
      // A closing line is the same mark, at least as long, and nothing else.
      const end = raw.trim()
      if (end.length >= fence.mark.length && end === fence.mark[0]!.repeat(end.length)) close(true)
      else fence.lines.push(raw.replace(new RegExp(`^ {0,${fence.indent}}`), ''))
      continue
    }
    const open = FENCE.exec(raw)
    if (open) {
      fence = { lang: open[3]!, lines: [], mark: open[2]!, indent: open[1]!.length }
      continue
    }
    const line = raw.trimEnd()
    if (!line.trim()) {
      blocks.push({ kind: 'p', lines: [] })
      continue
    }
    let m: RegExpMatchArray | null
    const before = last()
    // A table runs to an empty line or the start of another block (a heading, a quote, a list, a rule).
    if (before?.kind === 'table' && line.includes('|') && !TABLE_BREAK.test(line)) {
      // A row has as many cells as the head: the missing ones are empty, the extra ones dropped.
      const cells = tableCells(line)
      before.rows.push(before.head.map((_, at) => cells[at] ?? ''))
      continue
    }
    if (before?.kind === 'p' && before.lines.length === 1 && before.lines[0]!.includes('|') && line.includes('|') && TABLE_RULE.test(line)) {
      const head = tableCells(before.lines[0]!)
      const rule = tableCells(line)
      if (head.length === rule.length) {
        const align = rule.map((cell) => (cell.startsWith(':') && cell.endsWith(':') ? 'center' : cell.endsWith(':') ? 'end' : cell.startsWith(':') ? 'start' : null))
        blocks[blocks.length - 1] = { kind: 'table', head, align, rows: [] }
        continue
      }
    }
    const item = /^\s*([-*_])\s*(?:\1\s*){2,}$/.test(line) ? null : line.match(LIST_ITEM)
    if ((m = line.match(/^\s*(#{1,6})\s+(.*)$/))) blocks.push({ kind: 'h', text: m[2]!, level: m[1]!.length as 1 | 2 | 3 | 4 | 5 | 6 })
    else if (!item && /^\s*([-*_])\s*(?:\1\s*){2,}$/.test(line)) blocks.push({ kind: 'hr' })
    else if ((m = line.match(/^\s*>\s?(.*)$/))) {
      const b = last()
      const callout = b?.kind === 'quote' || b?.kind === 'callout' ? null : m[1]!.trim().match(CALLOUT)
      const type = callout ? CALLOUT_KINDS[callout[1]!.toLowerCase()] : undefined
      if (b?.kind === 'quote' || b?.kind === 'callout') b.lines.push(m[1]!)
      else if (callout && type) blocks.push({ kind: 'callout', type, title: callout[2]?.trim() ?? '', lines: [] })
      else blocks.push({ kind: 'quote', lines: [m[1]!] })
    } else if (item) {
      // An empty line between two items keeps them in one list.
      if (before?.kind === 'p' && before.lines.length === 0 && isList(blocks[blocks.length - 2])) blocks.pop()
      addItem(blocks, item, indentOf(raw))
    } else if (indentOf(raw) >= 2 && isList(before)) {
      // An indented line under an item goes on with it.
      const items = innermost(before).items
      items[items.length - 1]!.text += `\n${line.trim()}`
    } else {
      const b = last()
      if (b?.kind === 'p' && b.lines.length > 0) b.lines.push(line)
      else blocks.push({ kind: 'p', lines: [line] })
    }
  }
  // A fence still open at the end runs to the end.
  close(false)
  return blocks.filter((b) => b.kind !== 'p' || b.lines.length > 0)
}
