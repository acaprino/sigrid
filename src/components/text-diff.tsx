// Inline differences preserve whitespace and identify additions and deletions in the accessibility tree.
import { useMemo } from 'react'
import { diffText } from '../internal/document-edits'
import { useWords } from '../words'

export type TextDiffProps = { before: string; after: string }

export function TextDiff({ before, after }: TextDiffProps) {
  const words = useWords().aiDocuments
  const spans = useMemo(() => diffText(before, after), [before, after])
  return (
    <div dir="auto" data-slot="text-diff" className="min-w-0 select-text text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
      {before === after && <span className="block text-2xs text-ink-soft">{words.unchanged}</span>}
      {spans.map(({ kind, text }, i) => kind === 'equal' ? text : kind === 'removed'
        ? <del key={i} className="rounded-sm bg-destructive-soft px-1 text-destructive"><span className="sr-only select-none">{words.removed} </span>{text}</del>
        : <ins key={i} className="rounded-sm bg-success-soft px-1 text-success"><span className="sr-only select-none">{words.added} </span>{text}</ins>)}
    </div>
  )
}
