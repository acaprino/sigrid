// A compact summary of the number and kinds of attachments on a row.
import { kindIcon, type AttachmentKind } from '../internal/kinds'
import { Icon } from '../icons'
import { useWords } from '../words'

export type AttachmentSummary = { kinds: AttachmentKind[]; count: number }

/** The summary `{ kinds, count }`, or the attachments themselves (`AttachmentView[]`): the `kind` of each is enough. */
export type AttachmentMarksInput = AttachmentSummary | readonly { kind: AttachmentKind }[]

export function summarize(input: AttachmentMarksInput): AttachmentSummary {
  if ('count' in input && !Array.isArray(input)) return input as AttachmentSummary
  const list = input as readonly { kind: AttachmentKind }[]
  return { kinds: list.map((a) => a.kind), count: list.length }
}

/** Show the total beside a single icon. Mixed attachment kinds use a paperclip. Hide the indicator at zero. */
export function AttachmentMarks(props: AttachmentSummary | { attachments: AttachmentMarksInput }) {
  const words = useWords()
  const { kinds, count } = 'attachments' in props ? summarize(props.attachments) : props
  if (count <= 0) return null
  const unique = Array.from(new Set(kinds))
  return (
    // `role="img"`: an `aria-label` on a `<span>` without a role is not exposed to assistive technology.
    <span role="img" aria-label={words.attachments.count(count)} className="inline-flex items-center gap-1 text-ink-mute">
      {/* One kind only: its mark; several kinds: the paperclip (sketch `lista-attivita.html`), not a row of icons. */}
      <AttachmentIcon kind={unique.length === 1 ? unique[0] : undefined} />
      <span className="text-xs tabular-nums">{count}</span>
    </span>
  )
}

function AttachmentIcon({ kind }: { kind: AttachmentKind | undefined }) {
  if (kind === undefined) return <Icon name="attach" className="size-3.5" />
  const Glyph = kindIcon(kind)
  return <Glyph aria-hidden="true" className="size-3.5" />
}
