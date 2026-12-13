// Find literal matches, move through them without losing keyboard focus and report exact UTF-16 offsets.
import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { SearchField } from './search-field'

export type DocumentSearchProps = {
  text: string
  defaultQuery?: string
  onMatch?: (match: { start: number; end: number } | null) => void
}

function find(text: string, query: string) {
  if (!query) return []
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return Array.from(text.matchAll(new RegExp(literal, 'giu')), match => match.index!)
}

export function DocumentSearch({ text, defaultQuery = '', onMatch }: DocumentSearchProps) {
  const words = useWords().aiDocuments
  const [query, setQuery] = useState(defaultQuery)
  const [index, setIndex] = useState(0)
  const matches = useMemo(() => find(text, query), [text, query])
  const at = index < matches.length ? index : 0
  const current = matches[at]
  const start = current === undefined ? 0 : Math.max(0, current - 100)
  const end = current === undefined ? 0 : current + query.length
  function move(delta: number) {
    if (!matches.length) return
    const next = (at + delta + matches.length) % matches.length
    setIndex(next)
    const position = matches[next]!
    onMatch?.({ start: position, end: position + query.length })
  }
  return (
    <div data-slot="document-search" className="flex min-w-0 flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField className="min-w-0 flex-1 basis-40" aria-label={words.find} placeholder={words.find} value={query}
          onValueChange={next => {
            setQuery(next)
            setIndex(0)
            if (onMatch) {
              const first = find(text, next)[0]
              onMatch(first === undefined ? null : { start: first, end: first + next.length })
            }
          }}
          onKeyDown={event => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            move(event.shiftKey ? -1 : 1)
          }} />
        <div className="flex items-center gap-1 pointer-coarse:gap-2">
          <span role="status" className="text-ink-soft tabular-nums">
            <span className="sr-only">{words.matches} </span><bdi dir="ltr">{matches.length ? at + 1 : 0} / {matches.length}</bdi>
          </span>
          <Button size="icon-sm" variant="ghost" aria-label={words.prevMatch} disabled={!matches.length}
            onClick={() => move(-1)}><Icon name="chevronUp" /></Button>
          <Button size="icon-sm" variant="ghost" aria-label={words.nextMatch} disabled={!matches.length}
            onClick={() => move(1)}><Icon name="chevronDown" /></Button>
        </div>
      </div>
      {current !== undefined ? (
        <p dir="auto" className="select-text whitespace-pre-wrap wrap-anywhere">
          {start > 0 && '…'}{text.slice(start, current)}
          <mark className="bg-highlight font-medium text-ink underline">{text.slice(current, end)}</mark>
          {text.slice(end, end + 100)}{end + 100 < text.length && '…'}
        </p>
      ) : query && <p className="text-ink-soft">{words.noResults}</p>}
    </div>
  )
}
