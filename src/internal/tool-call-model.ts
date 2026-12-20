// Pure helpers for `ToolCallCard` and `ToolCallGroup`: duration formatting, JSON pretty-printing, and semantic
// tokenization so the component renders syntax-tinted JSON using Sigrid tokens with zero React dependencies here.

export type JsonTokenKind = 'plain' | 'key' | 'str' | 'num' | 'lit'

export type JsonToken = {
  readonly kind: JsonTokenKind
  readonly text: string
}

/** Wake at the next visible change, even after a late tick or a switch to coarser units. */
export function nextToolTick(ms: number): number {
  const step = ms < 60_000 ? 100 : ms < 3_600_000 ? 1000 : ms < 86_400_000 ? 60_000 : 3_600_000
  return step - ms % step
}

/** Format elapsed or final milliseconds cleanly: `420ms`, `2.4s`, `1m 05s`, `2h 12m`, `1d 4h`. */
export function formatToolDuration(ms: number, live = false, locale = 'en'): string {
  const safe = Math.max(0, Number.isFinite(ms) ? ms : 0)
  if (!live && safe < 1000) return `${Math.max(1, Math.round(safe))}ms`
  if (safe < 60_000) {
    const format = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    return `${format.format(Math.floor(safe / 100) / 10)}s`
  }
  const seconds = Math.floor(safe / 1000)
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
  const hours = Math.floor(seconds / 3600)
  if (hours < 24) return `${hours}h ${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}m`
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}

/** Convert any tool argument or result into displayable text, pretty-printing JSON strings and objects. */
export function formatToolPayload(value: unknown): { readonly text: string; readonly json: boolean } {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return { text: JSON.stringify(JSON.parse(trimmed), null, 2), json: true }
      } catch {
        // Plain text that happens to start with a brace or bracket.
      }
    }
    return { text: value, json: false }
  }
  try {
    const serialized = JSON.stringify(value, null, 2)
    return serialized === undefined ? { text: String(value), json: false } : { text: serialized, json: true }
  } catch {
    return { text: String(value), json: false }
  }
}

const JSON_TOKEN_RE = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

/** Split pretty-printed JSON into semantic spans (`key`, `str`, `num`, `lit`, `plain`). */
export function tokenizeJson(text: string): readonly JsonToken[] {
  const tokens: JsonToken[] = []
  const re = new RegExp(JSON_TOKEN_RE.source, 'g')
  let last = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) tokens.push({ kind: 'plain', text: text.slice(last, match.index) })
    if (match[1] && match[2]) {
      tokens.push({ kind: 'key', text: match[1] }, { kind: 'plain', text: match[2] })
    } else {
      const kind: JsonTokenKind = match[1] ? 'str' : /^[tfn]/.test(match[0]) ? 'lit' : 'num'
      tokens.push({ kind, text: match[0] })
    }
    last = match.index + match[0].length
  }
  if (last < text.length) tokens.push({ kind: 'plain', text: text.slice(last) })
  return tokens
}
