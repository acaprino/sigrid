// Pure document model, HTML sanitizer, paste cleaner, bidirectional Markdown converter, and toolbar configuration for
// `RichTextEditor`. Keeps security hygiene (URL validation, attribute/style allow-listing) and format conversions
// testable without mounting ProseMirror.
import { BUNDLED_FONT_IDS, FONTS } from '../theme-catalog'

export type RichTextEditorMode = 'html' | 'markdown'
export type RichTextEditorViewMode = 'visual' | 'source' | 'split'
export type RichTextEditorToolbarMode = 'menu' | 'ribbon'
export type RichTextEditorToolbarViewMode = 'toggle' | 'scroll' | 'multiRow'
export type RichTextEditorPasteFormat = 'keepFormat' | 'plainText' | 'cleanFormat' | 'prompt'
export type RichTextEditorContextMenuMode = 'default' | 'browser'
export type RichTextEditorExportFormat = 'html' | 'markdown' | 'text'
export type RichTextEditorAlign = 'left' | 'center' | 'right' | 'justify'
export type RichTextEditorVerticalAlign = 'top' | 'middle' | 'bottom'
export type RichTextEditorImageDisplay = 'inline' | 'block'

export type RichTextEditorToolbarItem =
  | 'pasteFormat'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'fontName'
  | 'fontSize'
  | 'fontColor'
  | 'backgroundColor'
  | 'lowerCase'
  | 'upperCase'
  | 'formats'
  | 'alignment'
  | 'orderedList'
  | 'unorderedList'
  | 'outdent'
  | 'indent'
  | 'hyperlink'
  | 'table'
  | 'image'
  | 'clearFormat'
  | 'find'
  | 'print'
  | 'sourceCode'
  | 'splitMode'
  | 'fullscreen'
  | 'undo'
  | 'redo'
  | 'subscript'
  | 'superscript'
  | 'horizontalRule'
  | 'delete'
  | 'export'
  | '|'

/** Compact WYSIWYG tools for a message body. Use the multi-row layout so they wrap on narrow screens. */
export const EMAIL_EDITOR_TOOLBAR: readonly RichTextEditorToolbarItem[] = [
  'bold', 'italic', 'underline', '|', 'unorderedList', 'orderedList', 'formats',
  '|', 'hyperlink', 'clearFormat', 'pasteFormat', '|', 'undo', 'redo',
]

/** Primary toolbar row items (visible when `toolbarViewMode="toggle"` is collapsed). */
export const DEFAULT_PRIMARY_TOOLBAR: readonly RichTextEditorToolbarItem[] = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'pasteFormat',
  'fontName',
  'fontSize',
  'fontColor',
  'backgroundColor',
  'lowerCase',
  'upperCase',
  '|',
  'formats',
  'alignment',
  'orderedList',
  'unorderedList',
  'outdent',
  'indent',
  '|',
  'hyperlink',
  'table',
  'image',
  '|',
  'clearFormat',
  'find',
  'print',
] as const

/** Secondary toolbar row items (revealed by the expand toggle in `toolbarViewMode="toggle"`). */
export const DEFAULT_SECONDARY_TOOLBAR: readonly RichTextEditorToolbarItem[] = [
  'sourceCode',
  'splitMode',
  'fullscreen',
  '|',
  'undo',
  'redo',
  '|',
  'subscript',
  'superscript',
  'horizontalRule',
  'delete',
  '|',
  'export',
] as const

/** Default full toolbar layout combining primary and secondary editor actions. */
export const DEFAULT_RICH_TEXT_TOOLBAR: readonly RichTextEditorToolbarItem[] = [
  ...DEFAULT_PRIMARY_TOOLBAR,
  ...DEFAULT_SECONDARY_TOOLBAR,
] as const

/** Toolbar items that remain enabled while inspecting raw source code. */
export const SOURCE_ENABLED_ITEMS = new Set<RichTextEditorToolbarItem>([
  'pasteFormat',
  'print',
  'sourceCode',
  'splitMode',
  'fullscreen',
  'export',
])

/** Document font sizes available in the editor size picker (px). */
export const EDITOR_FONT_SIZES = [8, 10, 12, 14, 16, 18, 24, 36] as const

/** Document font families backed by Sigrid's bundled OFL font definitions. */
export const EDITOR_FONT_OPTIONS: readonly { readonly id: string; readonly label: string; readonly stack: string }[] = BUNDLED_FONT_IDS.map((id) => {
  const found = FONTS.find((font) => font.id === id)
  return found ?? FONTS[0]
})

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i
const SAFE_CSS_COLOR_RE = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|oklch)\([^();{}]+\)|var\(--[a-z0-9-]+\)|[a-z]{3,20})$/i
const SAFE_CSS_LENGTH_RE = /^(auto|\d{1,4}(\.\d{1,2})?(px|%|em|rem))$/i
const SAFE_CSS_FONT_SIZE_RE = /^\d{1,3}(\.\d{1,2})?(px|pt|em|rem)$/i
const SAFE_CSS_FONT_FAMILY_RE = /^[a-z0-9\s,"'-]+$/i
const SAFE_ALIGN_VALUES = new Set(['left', 'center', 'right', 'justify', 'start', 'end'])
const SAFE_VALIGN_VALUES = new Set(['top', 'middle', 'bottom'])

function isSafeRelativeUrl(value: string): boolean {
  if (value.startsWith('//') || value.startsWith('/\\')) return false
  return value.startsWith('/') || value.startsWith('./') || value.startsWith('../') || value.startsWith('#')
}

/** True when `url` uses a safe scheme (`http:`, `https:`, `mailto:`, `tel:`, relative path, or raster image data/blob URL when allowed). */
export function isSafeEditorUrl(raw: string, allowImageData = false): boolean {
  const value = raw.trim()
  if (!value || /[\u0000-\u001F\u007F]/.test(value)) return false
  if (value.startsWith('//') || value.startsWith('/\\')) return false
  if (isSafeRelativeUrl(value)) return true
  if (allowImageData && (SAFE_DATA_IMAGE_RE.test(value) || value.startsWith('blob:'))) return true
  try {
    const parsed = new URL(value, 'https://example.invalid')
    return SAFE_URL_PROTOCOLS.has(parsed.protocol)
  } catch {
    return false
  }
}

/** Normalizes a user-typed link URL, prepending `https://` for bare domain names while rejecting unsafe schemes. */
export function normalizeEditorUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return isSafeEditorUrl(trimmed, false) ? trimmed : null
  }
  if (isSafeRelativeUrl(trimmed)) {
    return trimmed
  }
  const candidate = `https://${trimmed}`
  return isSafeEditorUrl(candidate, false) ? candidate : null
}

/** Sanitizes a CSS dimension string (`auto`, `480`, `480px`, `100%`) or returns `null` when empty/invalid. */
export function sanitizeDimension(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed || trimmed === 'auto') return null
  if (/^\d{1,4}$/.test(trimmed)) return `${trimmed}px`
  return SAFE_CSS_LENGTH_RE.test(trimmed) ? trimmed : null
}

/** Filters an inline CSS `style` string to safe typographic and layout declarations. */
export function sanitizeInlineStyle(raw: string): string {
  const safe: string[] = []
  for (const part of raw.split(';')) {
    const colon = part.indexOf(':')
    if (colon <= 0) continue
    const prop = part.slice(0, colon).trim().toLowerCase()
    const val = part.slice(colon + 1).trim()
    if (!val || /url\s*\(|expression\s*\(|@import|behavior\s*:/i.test(val)) continue
    if ((prop === 'color' || prop === 'background-color') && SAFE_CSS_COLOR_RE.test(val)) safe.push(`${prop}: ${val}`)
    else if (prop === 'font-size' && SAFE_CSS_FONT_SIZE_RE.test(val)) safe.push(`${prop}: ${val}`)
    else if (prop === 'font-family' && SAFE_CSS_FONT_FAMILY_RE.test(val)) safe.push(`${prop}: ${val}`)
    else if (prop === 'text-align' && SAFE_ALIGN_VALUES.has(val.toLowerCase())) safe.push(`${prop}: ${val.toLowerCase()}`)
    else if (prop === 'vertical-align' && SAFE_VALIGN_VALUES.has(val.toLowerCase())) safe.push(`${prop}: ${val.toLowerCase()}`)
    else if ((prop === 'width' || prop === 'height' || prop === 'padding-inline-start') && SAFE_CSS_LENGTH_RE.test(val)) safe.push(`${prop}: ${val}`)
  }
  return safe.join('; ')
}

const FORBIDDEN_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'link',
  'meta',
  'base',
  'svg',
  'math',
  'template',
])

const ALLOWED_ATTRS = new Set([
  'href',
  'target',
  'rel',
  'title',
  'src',
  'alt',
  'width',
  'height',
  'colspan',
  'rowspan',
  'colwidth',
  'style',
  'data-indent',
  'data-dashed',
  'data-alt-rows',
  'data-resizable',
  'data-align',
  'data-display',
  'data-caption',
  'data-width',
  'data-height',
  'data-bg-color',
  'data-text-color',
  'data-valign',
])

const ALLOWED_SSR_TAGS = new Set([
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'sub',
  'sup',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'colgroup',
  'col',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'span',
  'div',
])

const VOID_SSR_TAGS = new Set(['br', 'hr', 'img', 'col'])

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16) || 0))
    .replace(/&#([0-9]+);?/g, (_m, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10) || 0))
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, '\u00a0')
    .replace(/&amp;/gi, '&')
}

/** Strict allow-list HTML tokenizer used when `DOMParser` is unavailable (Node/SSR/RSC). */
export function sanitizeHtmlWithoutDom(html: string): string {
  const stripped = html
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, '')
    .replace(/<(iframe|object|applet|svg|math|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  let out = ''
  let cursor = 0
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)((?:[\s/][^>]*)?)>/g
  let match: RegExpExecArray | null
  while ((match = tagRe.exec(stripped)) !== null) {
    out += escapeHtml(decodeHtmlEntities(stripped.slice(cursor, match.index)))
    cursor = match.index + match[0].length
    const full = match[0]
    const tag = match[1]!.toLowerCase()
    if (!ALLOWED_SSR_TAGS.has(tag)) continue
    if (full.startsWith('</')) {
      if (!VOID_SSR_TAGS.has(tag)) out += `</${tag}>`
      continue
    }
    const rawAttrs = match[2] ?? ''
    const keptAttrs: [string, string][] = []
    let hasTargetBlank = false
    const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
    let attrMatch: RegExpExecArray | null
    while ((attrMatch = attrRe.exec(rawAttrs)) !== null) {
      const name = attrMatch[1]!.toLowerCase()
      if (name.startsWith('on') || !ALLOWED_ATTRS.has(name) || name === 'rel') continue
      const rawVal = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? ''
      const decoded = decodeHtmlEntities(rawVal)
      if (name === 'href') {
        if (!isSafeEditorUrl(decoded, false)) continue
        keptAttrs.push([name, decoded.trim()])
      } else if (name === 'src') {
        if (!isSafeEditorUrl(decoded, true)) continue
        keptAttrs.push([name, decoded.trim()])
      } else if (name === 'style') {
        const clean = sanitizeInlineStyle(decoded)
        if (clean) keptAttrs.push(['style', clean])
      } else {
        if (tag === 'a' && name === 'target' && decoded === '_blank') hasTargetBlank = true
        keptAttrs.push([name, decoded])
      }
    }
    if (tag === 'a' && hasTargetBlank) {
      keptAttrs.push(['rel', 'noopener noreferrer'])
    }
    const serialized = keptAttrs.map(([k, v]) => ` ${k}="${escapeHtml(v)}"`).join('')
    out += `<${tag}${serialized}>`
  }
  out += escapeHtml(decodeHtmlEntities(stripped.slice(cursor)))
  return out
}

/** Sanitizes HTML against XSS: drops active/embedded tags, strips `on*` handlers, and enforces safe URLs and inline styles. */
export function sanitizeEditorHtml(html: string): string {
  if (!html) return ''
  if (typeof DOMParser === 'undefined') {
    return sanitizeHtmlWithoutDom(html)
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const walk = (parent: ParentNode) => {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType !== 1) continue
      const el = node as Element
      const tag = el.tagName.toLowerCase()
      if (FORBIDDEN_TAGS.has(tag)) {
        el.remove()
        continue
      }
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase()
        if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
          el.removeAttribute(attr.name)
          continue
        }
        if (name === 'href') {
          if (!isSafeEditorUrl(attr.value, false)) el.removeAttribute(attr.name)
        } else if (name === 'src') {
          if (!isSafeEditorUrl(attr.value, true)) el.removeAttribute(attr.name)
        } else if (name === 'style') {
          const clean = sanitizeInlineStyle(attr.value)
          if (clean) el.setAttribute('style', clean)
          else el.removeAttribute('style')
        }
      }
      if (tag === 'a' && el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer')
      }
      walk(el)
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}

const CLEAN_KEEP_TAGS = new Set([
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'sub',
  'sup',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
])

/** Strips visual presentation styles while retaining structural semantics (headings, lists, links, tables, emphasis). */
export function cleanPastedHtml(html: string): string {
  const sanitized = sanitizeEditorHtml(html)
  if (typeof DOMParser === 'undefined') return sanitized.replace(/\sstyle="[^"]*"/gi, '')
  const doc = new DOMParser().parseFromString(sanitized, 'text/html')
  const cleanNode = (parent: ParentNode) => {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType !== 1) continue
      const el = child as Element
      const tag = el.tagName.toLowerCase()
      cleanNode(el)
      if (!CLEAN_KEEP_TAGS.has(tag)) {
        const frag = doc.createDocumentFragment()
        while (el.firstChild) frag.appendChild(el.firstChild)
        el.replaceWith(frag)
        continue
      }
      el.removeAttribute('style')
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.startsWith('data-')) el.removeAttribute(attr.name)
      }
    }
  }
  cleanNode(doc.body)
  return doc.body.innerHTML
}

/** Escapes HTML text entities safely. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Converts editor HTML to clean GFM-compatible Markdown. */
export function htmlToMarkdown(html: string): string {
  const clean = sanitizeEditorHtml(html)
  if (!clean.trim()) return ''
  if (typeof DOMParser === 'undefined') {
    return clean.replace(/<[^>]+>/g, '').trim()
  }
  const doc = new DOMParser().parseFromString(clean, 'text/html')

  const inline = (node: Node): string => {
    if (node.nodeType === 3) return node.textContent ?? ''
    if (node.nodeType !== 1) return ''
    const el = node as Element
    const tag = el.tagName.toLowerCase()
    const inner = () => Array.from(el.childNodes).map(inline).join('')
    if (tag === 'br') return '  \n'
    if (tag === 'strong' || tag === 'b') {
      const text = inner()
      return text ? `**${text}**` : ''
    }
    if (tag === 'em' || tag === 'i') {
      const text = inner()
      return text ? `*${text}*` : ''
    }
    if (tag === 's' || tag === 'del' || tag === 'strike') {
      const text = inner()
      return text ? `~~${text}~~` : ''
    }
    if (tag === 'u') {
      const text = inner()
      return text ? `<u>${text}</u>` : ''
    }
    if (tag === 'sub') {
      const text = inner()
      return text ? `<sub>${text}</sub>` : ''
    }
    if (tag === 'sup') {
      const text = inner()
      return text ? `<sup>${text}</sup>` : ''
    }
    if (tag === 'code') {
      const text = el.textContent ?? ''
      return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``
    }
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? ''
      const title = el.getAttribute('title')
      const text = inner() || href
      if (!href) return text
      return `[${text}](${href}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})`
    }
    if (tag === 'img') {
      const src = el.getAttribute('src') ?? ''
      const alt = el.getAttribute('alt') ?? ''
      const title = el.getAttribute('title')
      return src ? `![${alt}](${src}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})` : ''
    }
    return inner()
  }

  // Browsers often copy a selection as adjacent inline nodes without their enclosing paragraph.
  const blocks = (parent: Element, depth: number) => {
    const parts: string[] = []
    let line = ''
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === 3 || /^(A|B|BR|CODE|DEL|EM|I|IMG|S|SPAN|STRIKE|STRONG|SUB|SUP|U)$/.test(child.nodeName)) {
        line += inline(child)
      } else if (child.nodeType === 1) {
        parts.push(line.trim(), block(child, depth))
        line = ''
      }
    }
    return [...parts, line.trim()].filter(Boolean).join('\n\n')
  }

  const block = (node: Node, depth = 0): string => {
    if (node.nodeType === 3) return (node.textContent ?? '').trim()
    if (node.nodeType !== 1) return ''
    const el = node as Element
    const tag = el.tagName.toLowerCase()
    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1])
      return `${'#'.repeat(level)} ${Array.from(el.childNodes).map(inline).join('').trim()}`
    }
    if (tag === 'p') return Array.from(el.childNodes).map(inline).join('').trim()
    if (tag === 'hr') return '---'
    if (tag === 'pre') {
      const code = el.textContent ?? ''
      return `\`\`\`\n${code.replace(/\n$/, '')}\n\`\`\``
    }
    if (tag === 'blockquote') {
      const inner = blocks(el, depth)
      return inner.split('\n').map((line) => `> ${line}`).join('\n')
    }
    if (tag === 'ul' || tag === 'ol') {
      const pad = '  '.repeat(depth)
      let index = 1
      return Array.from(el.children)
        .filter((c) => c.tagName.toLowerCase() === 'li')
        .map((li) => {
          const prefix = tag === 'ol' ? `${index++}. ` : '- '
          const parts: string[] = []
          const sublists: string[] = []
          for (const child of Array.from(li.childNodes)) {
            if (child.nodeType === 1 && ((child as Element).tagName.toLowerCase() === 'ul' || (child as Element).tagName.toLowerCase() === 'ol')) {
              sublists.push(block(child, depth + 1))
            } else {
              const text = child.nodeType === 1 && (child as Element).tagName.toLowerCase() === 'p'
                ? Array.from(child.childNodes).map(inline).join('').trim()
                : inline(child)
              if (text.trim()) parts.push(text.trim())
            }
          }
          const line = `${pad}${prefix}${parts.join(' ')}`
          return sublists.length > 0 ? `${line}\n${sublists.join('\n')}` : line
        })
        .join('\n')
    }
    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.children)
          .filter((c) => c.tagName.toLowerCase() === 'th' || c.tagName.toLowerCase() === 'td')
          .map((cell) => Array.from(cell.childNodes).map(inline).join('').trim().replace(/\|/g, '\\|').replace(/\s+/g, ' ')),
      )
      if (rows.length === 0) return ''
      const cols = Math.max(...rows.map((r) => r.length), 1)
      const padRow = (cells: string[]) => `| ${Array.from({ length: cols }, (_, i) => cells[i] ?? '').join(' | ')} |`
      const header = padRow(rows[0]!)
      const divider = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`
      const body = rows.slice(1).map(padRow)
      return [header, divider, ...body].join('\n')
    }
    if (tag === 'figure') {
      const img = el.querySelector('img')
      if (!img) return ''
      const imgMd = inline(img)
      const cap = (el.querySelector('figcaption')?.textContent ?? el.getAttribute('data-caption') ?? '').trim()
      return cap ? `${imgMd}\n*${cap}*` : imgMd
    }
    if (tag === 'img') return inline(el)
    return blocks(el, depth)
  }

  return blocks(doc.body, 0).trim()
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text)
  // Preserve inline code before formatting emphasis/links/safe inline HTML tags.
  const codes: string[] = []
  out = out.replace(/`([^`]+)`/g, (_m, code: string) => {
    const slot = codes.length
    codes.push(`<code>${code}</code>`)
    return `\u0000CODE${slot}\u0000`
  })
  // Restore round-tripped safe inline formatting tags (<u>, <sub>, <sup>) outside code spans.
  out = out.replace(/&lt;(u|sub|sup)&gt;([\s\S]*?)&lt;\/\1&gt;/gi, (_m, tag: string, inner: string) => {
    const lower = tag.toLowerCase()
    return `<${lower}>${inner}</${lower}>`
  })
  // Images
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_m, alt: string, src: string, title?: string) => {
    if (!isSafeEditorUrl(src, true)) return alt
    return `<img src="${src}" alt="${alt}"${title ? ` title="${title}"` : ''}>`
  })
  // Links
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_m, label: string, href: string, title?: string) => {
    if (!isSafeEditorUrl(href, false)) return label
    return `<a href="${href}"${title ? ` title="${title}"` : ''}>${label}</a>`
  })
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/~~([^~]+)~~/g, '<s>$1</s>')
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>')
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, index: string) => codes[Number(index)] ?? '')
  return out
}

const LIST_LINE_RE = /^(\s*)([-*+]|\d+\.)\s+(.*)$/

function parseMarkdownList(lines: readonly string[], startIndex: number): { html: string; nextIndex: number } {
  const first = lines[startIndex]!.match(LIST_LINE_RE)!
  const baseIndent = first[1]!.length
  const ordered = /\d+\./.test(first[2]!)
  const tag = ordered ? 'ol' : 'ul'
  const items: string[] = []
  let i = startIndex

  while (i < lines.length) {
    const match = lines[i]!.match(LIST_LINE_RE)
    if (!match) break
    const indent = match[1]!.length
    if (indent < baseIndent) break
    const itemOrdered = /\d+\./.test(match[2]!)
    if (indent === baseIndent && itemOrdered !== ordered) break

    if (indent > baseIndent) {
      const sub = parseMarkdownList(lines, i)
      if (items.length > 0) {
        items[items.length - 1] = items[items.length - 1]!.replace(/<\/li>$/, `${sub.html}</li>`)
      } else {
        items.push(`<li><p></p>${sub.html}</li>`)
      }
      i = sub.nextIndex
      continue
    }

    let itemHtml = `<li><p>${renderInlineMarkdown(match[3]!)}</p>`
    i++
    while (i < lines.length) {
      const nextMatch = lines[i]!.match(LIST_LINE_RE)
      if (!nextMatch || nextMatch[1]!.length <= baseIndent) break
      const sub = parseMarkdownList(lines, i)
      itemHtml += sub.html
      i = sub.nextIndex
    }
    itemHtml += '</li>'
    items.push(itemHtml)
  }

  return { html: `<${tag}>${items.join('')}</${tag}>`, nextIndex: i }
}

/** Converts GFM-style Markdown into sanitized editor HTML. */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]!
    if (!line.trim()) {
      i++
      continue
    }
    // Fenced code block
    if (/^```/.test(line.trim())) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i]!.trim())) {
        codeLines.push(lines[i]!)
        i++
      }
      if (i < lines.length) i++
      out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      continue
    }
    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      out.push('<hr>')
      i++
      continue
    }
    // Heading
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      const level = heading[1]!.length
      out.push(`<h${level}>${renderInlineMarkdown(heading[2]!.trim())}</h${level}>`)
      i++
      continue
    }
    // GFM Table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1]!)) {
      const splitCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim())
      const headers = splitCells(line)
      i += 2
      const bodyRows: string[][] = []
      while (i < lines.length && lines[i]!.includes('|') && lines[i]!.trim() !== '') {
        bodyRows.push(splitCells(lines[i]!))
        i++
      }
      const headHtml = `<tr>${headers.map((cell) => `<th><p>${renderInlineMarkdown(cell)}</p></th>`).join('')}</tr>`
      const bodyHtml = bodyRows.map((row) => `<tr>${headers.map((_, col) => `<td><p>${renderInlineMarkdown(row[col] ?? '')}</p></td>`).join('')}</tr>`).join('')
      out.push(`<table><tbody>${headHtml}${bodyHtml}</tbody></table>`)
      continue
    }
    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i]!)) {
        quoteLines.push(lines[i]!.replace(/^>\s?/, ''))
        i++
      }
      out.push(`<blockquote>${markdownToHtml(quoteLines.join('\n'))}</blockquote>`)
      continue
    }
    // Nested or flat unordered/ordered lists
    if (LIST_LINE_RE.test(line)) {
      const parsed = parseMarkdownList(lines, i)
      out.push(parsed.html)
      i = parsed.nextIndex
      continue
    }
    // Standalone block image with optional italic caption line right underneath
    const blockImage = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/)
    if (blockImage) {
      const [, rawAlt = '', rawSrc = '', rawTitle] = blockImage
      i++
      let caption = ''
      if (i < lines.length && /^\*([^*]+)\*$/.test(lines[i]!.trim())) {
        caption = lines[i]!.trim().slice(1, -1).trim()
        i++
      }
      if (isSafeEditorUrl(rawSrc, true)) {
        const imgTag = `<img src="${escapeHtml(rawSrc)}" alt="${escapeHtml(rawAlt)}"${rawTitle ? ` title="${escapeHtml(rawTitle)}"` : ''}>`
        if (caption) {
          const safeCap = escapeHtml(caption)
          out.push(`<figure data-caption="${safeCap}">${imgTag}<figcaption>${safeCap}</figcaption></figure>`)
        } else {
          out.push(imgTag)
        }
      } else if (rawAlt) {
        out.push(`<p>${escapeHtml(rawAlt)}</p>`)
      }
      continue
    }
    // Paragraph
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      !/^(#{1,6}\s|```|>\s?|[-*+]\s|\d+\.\s|-{3,}$|\*{3,}$)/.test(lines[i]!.trim()) &&
      !/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/.test(lines[i]!.trim())
    ) {
      para.push(lines[i]!)
      i++
    }
    out.push(`<p>${renderInlineMarkdown(para.join(' '))}</p>`)
  }

  return sanitizeEditorHtml(out.join(''))
}

/** Counts words and characters from plain document text. */
export function countTextStats(text: string): { characters: number; words: number } {
  const trimmed = text.trim()
  return {
    characters: text.length,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
  }
}
