// Pure model helpers for `ResponseStream`: deterministic 3x3 agent pixel marks, streaming half-word buffering,
// bend-offset sectioning, fenced code-block parsing, single-pass bounded sliding word windows, completed-sentence
// extraction for screen readers, and duration/token metadata formatting. Zero React and zero DOM dependencies.

/** One state of a streamed agent answer. */
export type ResponseStreamStatus = 'streaming' | 'stopped' | 'failed' | 'done'

/** Whether a message sent mid-stream bends the current answer now or waits as the next turn. */
export type ResponseSteerKind = 'steer' | 'queued'

/** A message sent while an agent writes. */
export type ResponseSteer = {
  id: string
  text: string
  /** `'steer'` bends the current answer now; `'queued'` waits to become the next answer. */
  kind: ResponseSteerKind
}

/** A character offset in `text` where a steer changed the course of the answer. */
export type ResponseBend = {
  /** Character offset inside `text` where the steer took effect. */
  at: number
  /** What the answer was steered with, shown in the quiet divider and read by screen readers. */
  text?: string | undefined
}

/** The agent writing the answer. */
export type ResponseAgent = {
  /** Stable identifier hashed into the 3x3 pixel mark. */
  id: string
  /** Visible name shown in the header and announced in the article label. */
  name: string
  /** Optional tint from Sigrid's hue names (`blue`, `teal`, …) or `#rrggbb`, contrast-solved via `ownColorAttrs`. */
  color?: string | undefined
}

/** Summary numbers shown in the done footer. */
export type ResponseStreamMeta = {
  /** Output token count (`182 tokens`). */
  tokens?: number | undefined
  /** Elapsed generation time in milliseconds (`6.4s`). */
  ms?: number | undefined
}

/** Maximum number of newly arrived trailing words kept as animated spans in the DOM at once. */
export const RESPONSE_WORD_WINDOW = 48

/** Maximum trailing partial token length held back while streaming so unbroken URLs or CJK never stall. */
const MAX_HOLD_TOKEN = 32

/** Maximum number of steer/queued chips shown before folding the rest behind «+ n more». */
export const RESPONSE_CHIP_LIMIT = 3

/**
 * Deterministic 3x3 pixel mark derived from `id` (9 booleans, row-major).
 * Uses vertical mirror symmetry and guarantees 5..7 lit pixels so every agent id yields a crisp, balanced glyph.
 */
export function agentMarkCells(id: string): readonly boolean[] {
  const key = id.trim() || 'assistant'
  let hash = 2166136261
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  // Six independent bits: left/right mirrored columns (0, 2) and center column (1) across 3 rows.
  const bits = Array.from({ length: 6 }, (_, i) => ((hash >>> i) & 1) === 1)
  const expand = (b: readonly boolean[]): boolean[] => [
    b[0]!, b[1]!, b[0]!,
    b[2]!, b[3]!, b[2]!,
    b[4]!, b[5]!, b[4]!,
  ]
  let cells = expand(bits)
  let lit = cells.filter(Boolean).length
  // Keep every mark clearly populated (5..7 lit cells) and never blank or solid.
  const order = [3, 1, 5, 0, 2, 4]
  let cursor = (hash >>> 6) % order.length
  while (lit < 5) {
    const slot = order[cursor % order.length]!
    cursor += 1
    if (!bits[slot]) {
      bits[slot] = true
      cells = expand(bits)
      lit = cells.filter(Boolean).length
    }
  }
  while (lit > 7) {
    const slot = order[cursor % order.length]!
    cursor += 1
    if (bits[slot]) {
      bits[slot] = false
      cells = expand(bits)
      lit = cells.filter(Boolean).length
    }
  }
  return cells
}

// Single shared fence grammar used by both `isInsideOpenFence` and `parseSliceBlocks`.
const FENCE_OPEN = /^ {0,3}(`{3,})[ \t]*([^\s`]*)[^`]*$/
const FENCE_CLOSE = /^ {0,3}(`{3,})[ \t]*$/

function isClosingFence(line: string, openLength: number): boolean {
  const match = FENCE_CLOSE.exec(line)
  return match !== null && match[1]!.length >= openLength
}

/** True when the end of `text` sits inside an unclosed triple-or-more backtick code fence. */
export function isInsideOpenFence(text: string): boolean {
  let openLength = 0
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (openLength === 0) {
      const open = FENCE_OPEN.exec(line)
      if (open) openLength = open[1]!.length
    } else if (isClosingFence(line, openLength)) {
      openLength = 0
    }
  }
  return openLength > 0
}

/**
 * Visible text to render right now. While `status === 'streaming'`, a short trailing partial word outside an open
 * fenced code block waits until whitespace completes it so half-spelled tokens never flash; on `stopped`, `failed`
 * or `done` the complete `text` is revealed immediately.
 */
export function visibleStreamText(text: string, status: ResponseStreamStatus): string {
  if (status !== 'streaming' || text.length === 0) return text
  if (/\s$/.test(text)) return text
  if (isInsideOpenFence(text)) return text
  // Hold back a line that is still forming a backtick fence (` `` `).
  const lastNewline = text.lastIndexOf('\n')
  const tailLine = text.slice(lastNewline + 1)
  if (/^ {0,3}`+$/.test(tailLine)) return text.slice(0, lastNewline + 1)
  let split = text.length
  while (split > 0 && !/\s/.test(text[split - 1]!)) split -= 1
  const trailingLen = text.length - split
  if (trailingLen >= MAX_HOLD_TOKEN) return text
  return text.slice(0, split)
}

/** A word token inside a paragraph, keyed by its character offset in the full stream. */
export type StreamWordToken = {
  offset: number
  text: string
}

/** A parsed block inside one section of a streamed answer. */
export type StreamBlock =
  | { kind: 'p'; text: string; startOffset: number; endOffset: number; tokens: readonly StreamWordToken[] }
  | { kind: 'code'; lang: string; text: string; startOffset: number; endOffset: number }

/** One piece of a streamed answer: either a block of content or a steer bend divider. */
export type StreamItem =
  | { kind: 'block'; block: StreamBlock }
  | { kind: 'bend'; at: number; text?: string | undefined; key: string }

/** Splits paragraph text into word-plus-trailing-space tokens with exact stream offsets. */
export function tokenizeParagraphWords(text: string, startOffset: number): StreamWordToken[] {
  const tokens: StreamWordToken[] = []
  const re = /\S+\s*|\s+/g
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    tokens.push({ offset: startOffset + match.index, text: match[0] })
  }
  return tokens
}

/** Parse one text slice (starting at `baseOffset` in `visibleText`) into paragraphs and fenced code blocks. */
function parseSliceBlocks(slice: string, baseOffset: number): StreamBlock[] {
  const blocks: StreamBlock[] = []
  let pos = 0
  let pStart = -1
  let pLines: string[] = []
  let fence: { lang: string; openLength: number; startOffset: number; lines: string[] } | null = null

  const flushParagraph = (endOffset: number) => {
    if (pLines.length === 0) return
    const text = pLines.join('\n')
    if (text.trim() !== '') {
      blocks.push({
        kind: 'p',
        text,
        startOffset: pStart,
        endOffset,
        tokens: tokenizeParagraphWords(text, pStart),
      })
    }
    pLines = []
    pStart = -1
  }

  const flushFence = (endOffset: number) => {
    if (!fence) return
    blocks.push({ kind: 'code', lang: fence.lang, text: fence.lines.join('\n'), startOffset: fence.startOffset, endOffset })
    fence = null
  }

  while (pos < slice.length) {
    const nl = slice.indexOf('\n', pos)
    const lineEnd = nl === -1 ? slice.length : nl
    const rawLine = slice.slice(pos, lineEnd)
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    const lineStartOffset = baseOffset + pos
    const nextPos = nl === -1 ? slice.length : nl + 1

    if (fence) {
      if (isClosingFence(line, fence.openLength)) {
        flushFence(baseOffset + lineEnd)
      } else {
        fence.lines.push(line)
      }
      pos = nextPos
      continue
    }

    const openMatch = FENCE_OPEN.exec(line)
    if (openMatch) {
      flushParagraph(lineStartOffset)
      fence = { lang: openMatch[2] ?? '', openLength: openMatch[1]!.length, startOffset: lineStartOffset, lines: [] }
      pos = nextPos
      continue
    }

    if (line.trim() === '') {
      flushParagraph(lineStartOffset)
      pos = nextPos
      continue
    }

    if (pStart === -1) pStart = lineStartOffset
    pLines.push(line)
    pos = nextPos
  }

  flushFence(baseOffset + slice.length)
  flushParagraph(baseOffset + slice.length)
  return blocks
}

/**
 * Splits `visibleText` at each reached `bend` offset and parses every section into paragraphs and fenced code blocks,
 * preserving exact character offsets and pre-tokenizing paragraphs once so render stays single-pass.
 */
export function parseStreamItems(visibleText: string, bends?: readonly ResponseBend[] | undefined): StreamItem[] {
  const activeBends = (bends ?? [])
    .filter((bend) => Number.isFinite(bend.at) && bend.at >= 0 && bend.at <= visibleText.length)
    .map((bend, index) => ({ at: Math.floor(bend.at), text: bend.text, order: index }))
    .sort((a, b) => (a.at === b.at ? a.order - b.order : a.at - b.at))

  const items: StreamItem[] = []
  let cursor = 0
  let bendCount = 0

  for (const bend of activeBends) {
    if (bend.at > cursor) {
      const slice = visibleText.slice(cursor, bend.at)
      for (const block of parseSliceBlocks(slice, cursor)) {
        items.push({ kind: 'block', block })
      }
      cursor = bend.at
    }
    bendCount += 1
    items.push({ kind: 'bend', at: bend.at, text: bend.text, key: `bend-${bend.at}-${bendCount}` })
  }

  if (cursor < visibleText.length) {
    const slice = visibleText.slice(cursor)
    for (const block of parseSliceBlocks(slice, cursor)) {
      items.push({ kind: 'block', block })
    }
  }

  return items
}

/**
 * Computes the minimum global character offset that may render as animated word spans so the DOM holds at most
 * `windowSize` spans across all paragraphs and never animates text already present at `initialOffset`.
 */
export function computeWordWindowStart(items: readonly StreamItem[], initialOffset: number, windowSize = RESPONSE_WORD_WINDOW): number {
  const offsets: number[] = []
  for (const item of items) {
    if (item.kind !== 'block' || item.block.kind !== 'p') continue
    for (const token of item.block.tokens) {
      if (token.offset >= initialOffset && /\S/.test(token.text)) {
        offsets.push(token.offset)
      }
    }
  }
  if (offsets.length === 0) return Number.POSITIVE_INFINITY
  if (offsets.length <= windowSize) return Math.max(initialOffset, offsets[0]!)
  return Math.max(initialOffset, offsets[offsets.length - windowSize]!)
}

/**
 * Extracts completed prose sentences (excluding fenced code blocks, and flushing sections before any reached bend)
 * so screen readers hear whole sentences politely instead of word-by-word chatter.
 */
export function extractCompletedSentences(
  visibleText: string,
  includeTrailing = false,
  bends?: readonly ResponseBend[] | undefined,
): string[] {
  const items = parseStreamItems(visibleText, bends)
  const sentences: string[] = []
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!
    if (item.kind !== 'block' || item.block.kind !== 'p') continue
    const isLastItem = i === items.length - 1
    const clean = item.block.text.replace(/\s+/g, ' ').trim()
    if (!clean) continue
    const re = /[^.!?…]+[.!?…]+(?=\s|$)/g
    let lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = re.exec(clean)) !== null) {
      const piece = match[0].trim()
      if (piece) sentences.push(piece)
      lastIndex = re.lastIndex
    }
    const tail = clean.slice(lastIndex).trim()
    // Earlier paragraphs, or prose completed before a bend/code block, flush even without trailing punctuation.
    if (tail && (!isLastItem || includeTrailing)) {
      sentences.push(tail)
    }
  }
  return sentences
}

/** Formats generation elapsed time (`ms`) and token count (`tokens`) for the done footer. */
export function formatStreamMeta(
  meta: ResponseStreamMeta | undefined,
  formatTokens: (count: number) => string,
  locale?: string | undefined,
): string {
  if (!meta) return ''
  const parts: string[] = []
  if (typeof meta.ms === 'number' && Number.isFinite(meta.ms) && meta.ms >= 0) {
    const seconds = meta.ms / 1000
    const formatted =
      seconds < 10
        ? new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(seconds)
        : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(seconds)
    parts.push(`${formatted}s`)
  }
  if (typeof meta.tokens === 'number' && Number.isFinite(meta.tokens) && meta.tokens >= 0) {
    parts.push(formatTokens(Math.round(meta.tokens)))
  }
  return parts.join(' · ')
}
