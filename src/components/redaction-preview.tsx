// Replace matches before rendering or copying plain text. Adapted from Kokonut UI AI Redact (MIT, THIRD_PARTY.md).
import { useWords } from '../words'
import { Icon } from '../icons'
import { CopyButton } from './copy-button'

export type RedactionOptions = {
  /** Common email addresses and international phone numbers are enabled by default. */
  email?: boolean
  phone?: boolean
  /** Exact, case-sensitive strings such as a customer name or contract code. */
  terms?: readonly string[]
}
export type RedactionPreviewProps = RedactionOptions & { text: string }

/** Mask overlapping matches as a single unit. Equal matches get the same placeholder. */
export function redactText(text: string, { email = true, phone = true, terms = [] }: RedactionOptions = {}) {
  const ranges: { start: number; end: number }[] = []
  function find(pattern: RegExp) {
    for (const match of text.matchAll(pattern)) ranges.push({ start: match.index!, end: match.index! + match[0].length })
  }
  if (email) find(/(?<![\p{L}\p{N}_.'’+-])[\p{L}\p{N}_.'’+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu)
  // Dots may separate digit groups. A full stop followed by a space ends the phone number.
  if (phone) find(/\+\d(?:[\d ()-]|\.(?=\d)){5,}\d/g)
  for (const term of new Set(terms)) {
    if (!term.trim()) continue
    for (let start = text.indexOf(term); start >= 0; start = text.indexOf(term, start + 1)) {
      ranges.push({ start, end: start + term.length })
    }
  }
  const merged: typeof ranges = []
  for (const range of ranges.sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1]
    if (last && last.end > range.start) last.end = Math.max(last.end, range.end)
    else merged.push(range)
  }
  const replacements = new Map<string, string>()
  let output = ''
  let position = 0
  let serial = 0
  const reserved = new Set(text.match(/\[MASK_\d+\]/g))
  for (const { start, end } of merged) {
    const value = text.slice(start, end)
    let placeholder = replacements.get(value)
    if (!placeholder) {
      do { placeholder = '[MASK_' + (++serial) + ']' } while (reserved.has(placeholder))
      replacements.set(value, placeholder)
    }
    output += text.slice(position, start) + placeholder
    position = end
  }
  return { text: output + text.slice(position), count: merged.length }
}

export function RedactionPreview({ text, ...options }: RedactionPreviewProps) {
  const words = useWords().aiDocuments
  const result = redactText(text, options)
  return (
    <div data-slot="redaction-preview" className="flex min-w-0 flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="flex items-center gap-2 font-medium">
          <Icon name="lock" />{result.count ? words.masked + ' · ' + result.count : words.noMatches}
        </span>
        <CopyButton size="sm" value={result.text} showLabel disabled={!result.text} />
      </div>
      <p dir="auto" className="select-text whitespace-pre-wrap wrap-anywhere">{result.text}</p>
      <p className="text-2xs text-ink-soft">{words.maskHelp}</p>
    </div>
  )
}
