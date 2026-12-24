// Review individual edits and copy the accepted text. Adapted from the decision and undo flow
// of Kokonut UI AI Diff Review (MIT, see THIRD_PARTY.md), here applied to prose.
import { sameItems, useDocumentSnapshot, useReviewState } from './document-state'
import { useWords } from '../words'
import { Icon } from '../icons'
import { Badge } from '../primitives/badge'
import { Button } from '../primitives/button'
import { CopyButton } from '../components/copy-button'
import { TextDiff } from '../components/text-diff'
import { SwapLabel } from '../internal/swap-label'
import { applyDocumentEdits, type DocumentEdit, type EditDecision } from '../internal/document-edits'

export type RevisionReviewProps = {
  /** A new revision resets local decisions even if the text is identical. */
  revision?: string | number
  decisions?: Readonly<Record<string, EditDecision>>
  onDecisionsChange?: (decisions: Record<string, EditDecision>) => void
  original: string
  edits: readonly DocumentEdit[]
  onChange?: (text: string, decisions: Readonly<Record<string, EditDecision>>) => void
}

export function RevisionReview({ original, edits, revision, decisions: controlled, onDecisionsChange, onChange }: RevisionReviewProps) {
  const words = useWords().aiDocuments
  const snapshot = useDocumentSnapshot({ original, edits, revision }, (a, b) =>
    Object.is(a.revision, b.revision) && a.original === b.original && sameItems(a.edits, b.edits, (x, y) =>
      x.id === y.id && Object.is(x.start, y.start) && x.before === y.before && x.after === y.after))
  const [decisions, setDecisions] = useReviewState<Readonly<Record<string, EditDecision>>>(snapshot, () => ({}), controlled)
  const text = applyDocumentEdits(original, edits, decisions)
  if (text === null) return <p role="alert" className="text-sm text-destructive">{words.invalid}</p>
  function decide(id: string, choice: EditDecision) {
    const next = { ...decisions, [id]: choice }
    const result = applyDocumentEdits(original, edits, next)
    if (result === null) return
    setDecisions(next)
    onDecisionsChange?.(next)
    onChange?.(result, next)
  }
  const done = edits.filter(edit => decisions[edit.id] === 'accepted' || decisions[edit.id] === 'rejected').length
  return (
    <div data-slot="revision-review" className="min-w-0 text-sm wrap-anywhere">
      <div role="status" className="flex items-center justify-between gap-2 font-medium">
        {words.review}<bdi dir="ltr" className="tabular-nums text-ink-soft">{done} / {edits.length}</bdi>
      </div>
      <ol className="divide-y divide-line">
        {edits.map(({ id, before, after, reason }, index) => {
          const decision = decisions[id]
          const decided = decision === 'accepted' || decision === 'rejected'
          return (
            <li key={id} className="flex flex-col gap-2 py-3">
              {reason && <p dir="auto" className="text-ink-soft">{reason}</p>}
              <TextDiff before={before} after={after} />
              <div role="group" aria-label={reason || words.review + ' ' + (index + 1)} className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => decide(id, decided ? 'pending' : 'accepted')}>
                  <Icon name={decided ? 'undo' : 'check'} /><SwapLabel first={words.accept} second={words.undo} showSecond={decided} align="start" />
                </Button>
                {decided ? <Badge tone={decision === 'accepted' ? 'success' : undefined}>{words[decision]}</Badge>
                  : <Button variant="ghost" size="sm" onClick={event => {
                    event.currentTarget.parentElement?.querySelector('button')?.focus()
                    decide(id, 'rejected')
                  }}><Icon name="close" />{words.reject}</Button>}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="border-t border-line pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-medium">
          {words.result}<CopyButton value={text} size="sm" showLabel />
        </div>
        <p dir="auto" className="select-text whitespace-pre-wrap">{text}</p>
      </div>
    </div>
  )
}
