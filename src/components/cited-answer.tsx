// Passages by stable id. Choose the context, cite a passage inline or read the supporting excerpts together.
// Adapted from Kokonut UI AI Inline Citations and AI Sources (MIT, see THIRD_PARTY.md).
import { useWords } from '../words'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { Disclosure } from './disclosure'
import { HoverCard } from './hover-card'

export type DocumentSource = {
  id: string
  title: string
  /** A page, heading or other locator supplied by the app. */
  location?: string
  text: string
}
export type AnswerPart = { text: string; cite?: readonly string[] }
type OpenSource = { onOpenSource?: (source: DocumentSource) => void }
export type SourceExcerptProps = OpenSource & { source: DocumentSource }
export type CitationProps = SourceExcerptProps & { number?: number }
export type SourceListProps = OpenSource & { sources: readonly DocumentSource[]; defaultOpen?: boolean }
export type CitedAnswerProps = OpenSource & { sources: readonly DocumentSource[]; parts: readonly AnswerPart[] }
export type ContextPickerProps = {
  sources: readonly DocumentSource[]
  value: readonly string[]
  onValueChange: (ids: string[]) => void
  disabled?: boolean
}

function SourceName({ source }: { source: DocumentSource }) {
  return (
    <span className="min-w-0 wrap-anywhere">
      <bdi className="font-medium">{source.title}</bdi>
      {source.location && <span className="text-ink-soft"> · <bdi>{source.location}</bdi></span>}
    </span>
  )
}

export function distinctDocumentIds(items: readonly { id: string }[]) {
  return items.every(item => item.id.trim()) && new Set(items.map(item => item.id)).size === items.length
}

export function ContextPicker({ sources, value, onValueChange, disabled }: ContextPickerProps) {
  const words = useWords().aiDocuments
  if (!distinctDocumentIds(sources)) return <p role="alert" className="text-sm text-destructive">{words.unique}</p>
  const picked = new Set(value)
  return (
    <fieldset data-slot="context-picker" className="min-w-0 text-sm" disabled={disabled}>
      <legend className="mb-2 font-medium">{words.sources}</legend>
      <div className="flex flex-col items-start gap-2">
        {sources.map(source => (
          <Checkbox key={source.id} checked={picked.has(source.id)} disabled={disabled}
            label={<SourceName source={source} />} className="max-w-full"
            onCheckedChange={checked => {
              const next = new Set(value)
              if (checked === true) next.add(source.id)
              else next.delete(source.id)
              onValueChange(sources.filter(item => next.has(item.id)).map(item => item.id))
            }} />
        ))}
        {!sources.length && <span className="text-ink-soft">{words.empty}</span>}
      </div>
    </fieldset>
  )
}

export function SourceExcerpt({ source, onOpenSource }: SourceExcerptProps) {
  const words = useWords().aiDocuments
  return (
    <figure data-slot="source-excerpt" className="flex min-w-0 flex-col items-start gap-2 text-sm wrap-anywhere">
      <figcaption className="flex max-w-full items-center gap-2">
        <Icon name="fileText" className="shrink-0 text-ink-soft" /><SourceName source={source} />
      </figcaption>
      <blockquote dir="auto" className="max-w-full border-s-2 border-line ps-3 whitespace-pre-wrap text-ink-soft">{source.text}</blockquote>
      {onOpenSource && <Button variant="outline" size="sm" onClick={() => onOpenSource(source)}>{words.open}</Button>}
    </figure>
  )
}

export function Citation({ source, number, onOpenSource }: CitationProps) {
  const words = useWords().aiDocuments
  const name = [number === undefined ? words.open : words.citation, number, source.title, source.location].filter(Boolean).join(' · ')
  return (
    <HoverCard label={name} side="top" align="center" trigger={
      <Button variant="secondary" size="xs" className="mx-1 align-middle tabular-nums" aria-label={name}>{number ?? <><Icon name="fileText" />{words.open}</>}</Button>
    }>
      <SourceExcerpt source={source} onOpenSource={onOpenSource} />
    </HoverCard>
  )
}

export function SourceList({ sources, onOpenSource, defaultOpen }: SourceListProps) {
  const words = useWords().aiDocuments
  if (!sources.length) return <p className="text-sm text-ink-soft">{words.empty}</p>
  return (
    <Disclosure label={words.sources} summary={sources.length} defaultOpen={defaultOpen}>
      <ol className="list-decimal divide-y divide-line ps-6 text-sm tabular-nums marker:text-ink-soft">
        {sources.map((source, i) => (
          <li key={i} className="py-3"><SourceExcerpt source={source} onOpenSource={onOpenSource} /></li>
        ))}
      </ol>
    </Disclosure>
  )
}

// Never substitute a different passage when a provider invents an id or an id is ambiguous.
export function CitedAnswer({ sources, parts, onOpenSource }: CitedAnswerProps) {
  const words = useWords().aiDocuments
  const index = new Map<string, CitationProps | undefined>()
  sources.forEach((source, i) => index.set(source.id, index.has(source.id) ? undefined : { source, number: i + 1 }))
  return (
    <div data-slot="cited-answer" className="flex min-w-0 select-text flex-col gap-3 text-sm leading-relaxed wrap-anywhere">
      {parts.map(({ text, cite }, i) => {
        const refs = Array.from(new Set(cite), id => {
          const props = index.get(id)
          return props ? <Citation key={id} {...props} onOpenSource={onOpenSource} />
            : <span key={id} className="text-2xs text-warning">[{words.missing}]</span>
        })
        // Keep a short last word with its first reference. Further citations can wrap independently.
        const body = text.trimEnd()
        const tail = refs.length ? body.match(/(?:^|\s)(\S{1,20})$/u)?.[1] : undefined
        return (
          <div key={i} dir="auto">
            <span className="whitespace-pre-wrap">{tail ? body.slice(0, -tail.length) : body}</span>
            <span className="inline-block max-w-full">
              {tail && <span>{tail}</span>}
              {refs[0] ?? <span className="text-2xs text-ink-soft"> [{words.unverified}]</span>}
            </span>
            {refs.slice(1)}
          </div>
        )
      })}
    </div>
  )
}
