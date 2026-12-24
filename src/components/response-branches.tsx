// Compare sibling replies, record a vote and choose alternate words supplied by the model.
// Adapted from Kokonut UI AI Conversation Branches and AI Token Alternatives (MIT, see THIRD_PARTY.md).
import { useLayoutEffect, useRef } from 'react'
import { useLocale, useWords } from '../words'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { Select } from '../primitives/select'
import { CopyButton } from './copy-button'
import { ResponseFeedback, type MessageVote } from './message'

export type ResponseBranch = { id: string; text: string; label?: string; vote?: MessageVote | null }
export type ResponseBranchesProps = {
  branches: readonly ResponseBranch[]
  value: string
  onValueChange: (id: string) => void
  onFeedback?: (id: string, vote: MessageVote | null) => void
}

export function ResponseBranches({ branches, value, onValueChange, onFeedback }: ResponseBranchesProps) {
  const words = useWords().aiDocuments
  const at = Math.max(0, branches.findIndex(branch => branch.id === value))
  const branch = branches[at]
  const previous = useRef<HTMLButtonElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const pressed = useRef<HTMLButtonElement | null>(null)
  useLayoutEffect(() => {
    // At an end the pressed button becomes disabled. Keep the reverse action within reach.
    if (pressed.current?.disabled) {
      const reverse = pressed.current === previous.current ? next : previous
      reverse.current?.focus()
    }
    pressed.current = null
  }, [at])
  function move(button: HTMLButtonElement, index: number) {
    const target = branches[index]
    if (!target) return
    pressed.current = button
    onValueChange(target.id)
  }
  if (!branch) return null
  return (
    <div data-slot="response-branches" className="flex min-w-0 flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1">
          <Button ref={previous} variant="ghost" size="icon-sm" aria-label={words.previous} disabled={!at}
            onClick={event => move(event.currentTarget, at - 1)}><Icon name="back" /></Button>
          {/* Room for the longest count, so Next stays under the pointer from 9 to 10. */}
          <span role="status" className="tabular-nums"><span className="sr-only">{words.version} </span><bdi dir="ltr" className="inline-block text-center" style={{ minWidth: `${String(branches.length).length * 2 + 3}ch` }}>{at + 1} / {branches.length}</bdi></span>
          <Button ref={next} variant="ghost" size="icon-sm" aria-label={words.next} disabled={at === branches.length - 1}
            onClick={event => move(event.currentTarget, at + 1)}><Icon name="chevron" className="rtl:-scale-x-100" /></Button>
        </span>
        <span className="font-medium wrap-anywhere">{branch.label}</span>
      </div>
      <p dir="auto" className="select-text whitespace-pre-wrap wrap-anywhere">{branch.text}</p>
      <div className="flex flex-wrap items-center gap-2">
        {onFeedback && <ResponseFeedback value={branch.vote} onValueChange={vote => onFeedback(branch.id, vote)} />}
        <CopyButton key={branch.id} value={branch.text} size="sm" />
      </div>
    </div>
  )
}

export type TokenChoice = { text: string; probability?: number }
export type TokenPiece = string | { id: string; label: string; options: readonly TokenChoice[] }
export type TokenAlternativesProps = {
  pieces: readonly TokenPiece[]
  /** Option indices keyed by slot id. Missing slots use the original (first) choice. */
  value: Readonly<Record<string, number>>
  onValueChange: (choices: Record<string, number>, text: string) => void
}

function choice(piece: Exclude<TokenPiece, string>, value: TokenAlternativesProps['value']) {
  const index = value[piece.id]
  return index !== undefined && Number.isInteger(index) && piece.options[index] ? index : 0
}

export function TokenAlternatives({ pieces, value, onValueChange }: TokenAlternativesProps) {
  const words = useWords().aiDocuments
  const copy = useRef<HTMLButtonElement>(null)
  const pct = new Intl.NumberFormat(useLocale(), { style: 'percent', maximumFractionDigits: 1 })
  const render = (choices: TokenAlternativesProps['value']) => pieces.map(piece =>
    typeof piece === 'string' ? piece : piece.options[choice(piece, choices)]?.text ?? '').join('')
  const change = (next: Record<string, number>) => onValueChange(next, render(next))
  return (
    <div data-slot="token-alternatives" className="min-w-0 text-sm">
      <div className="leading-loose whitespace-pre-wrap wrap-anywhere">
        {pieces.map((piece, i) => typeof piece === 'string' ? piece : piece.options.length ? (
          <span key={i} className="inline-block max-w-full align-middle">
            <Select aria-label={piece.label} size="sm" value={String(choice(piece, value))}
              onValueChange={next => change({ ...value, [piece.id]: Number(next) })}
              options={piece.options.map(({ text, probability }, at) => ({
                label: text, value: String(at),
                description: probability !== undefined && probability >= 0 && probability <= 1 ? pct.format(probability) : undefined,
              }))} />
          </span>
        ) : null)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyButton ref={copy} value={render(value)} showLabel size="sm" />
        <Button variant="ghost" size="sm" disabled={!pieces.some(piece => typeof piece !== 'string' && choice(piece, value) > 0)}
          onClick={() => { copy.current?.focus(); change({}) }}><Icon name="undo" />{words.reset}</Button>
      </div>
    </div>
  )
}
