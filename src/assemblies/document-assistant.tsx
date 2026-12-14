// Ask over selected passages. Local keyword retrieval is the default, with an abortable adapter for a host model.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sameItems, sameSource, useDocumentSnapshot, useReviewState } from './document-state'
import { Icon } from '../icons'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { CitedAnswer, ContextPicker, distinctDocumentIds, SourceList, type AnswerPart, type DocumentSource } from '../components/cited-answer'
import { CopyButton } from '../components/copy-button'
import { PromptInput } from '../components/prompt-input'

export type DocumentQuestion = {
  question: string
  sources: readonly DocumentSource[]
  signal: AbortSignal
}

export type DocumentResult = {
  question: string
  sources: readonly DocumentSource[]
  parts: readonly AnswerPart[]
  revision?: string | number
}

export type DocumentAssistantProps = {
  revision?: string | number
  draft?: string
  onDraftChange?: (draft: string) => void
  /** Selected passage ids. Providers start empty unless the app supplies a selection. */
  selectedIds?: readonly string[]
  defaultSelectedIds?: readonly string[]
  onSelectedIdsChange?: (ids: string[]) => void
  /** The last completed answer, for restoring a workspace after navigation. */
  result?: DocumentResult | null
  onResultChange?: (result: DocumentResult | null) => void
  sources: readonly DocumentSource[]
  defaultQuestion?: string
  /** Without a provider, retrieve matching passages locally and quote them verbatim. */
  onAsk?: (request: DocumentQuestion) => Promise<readonly AnswerPart[]>
  onOpenSource?: (source: DocumentSource) => void
}

const terms = (text: string) => new Set(text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu))

/** Rank by distinct matching words. Keep source order for ties. Never synthesize an answer. */
export function searchPassages(question: string, sources: readonly DocumentSource[], limit = 3): AnswerPart[] {
  const keys = terms(question)
  if (!keys.size) return []
  return sources.map(source => {
    const words = terms(source.title + ' ' + source.text)
    let score = 0
    for (const key of keys) if (words.has(key)) score++
    return { source, score }
  }).filter(item => item.score > 0 && item.source.text.trim()).sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, limit)).map(({ source }) => ({ text: source.text, cite: [source.id] }))
}

type Request = { question: string; status: 'searching' | 'stopped' | 'failed' }

function isAnswer(parts: unknown): parts is readonly AnswerPart[] {
  return Array.isArray(parts) && parts.every(part => typeof part?.text === 'string' &&
    (part.cite === undefined || (Array.isArray(part.cite) && part.cite.every((id: unknown) => typeof id === 'string'))))
}

export function DocumentAssistant({
  sources, revision, defaultQuestion = '', draft, onDraftChange, selectedIds, defaultSelectedIds,
  onSelectedIdsChange, result, onResultChange, onAsk, onOpenSource,
}: DocumentAssistantProps) {
  const words = useWords().aiDocuments
  const input = useRef<HTMLTextAreaElement>(null)
  const current = useRef<AbortController | null>(null)
  const [ownDraft, setDraft] = useState(defaultQuestion)
  // Only local search starts with every passage. Added documents always require an explicit choice.
  const [localIds, setLocalIds] = useState<readonly string[]>(() => defaultSelectedIds ?? sources.map(source => source.id))
  const [remoteIds, setRemoteIds] = useState<readonly string[]>(() => defaultSelectedIds ?? [])
  // Forget removed ids in both modes. Reintroducing an id does not restore permission to send it.
  const available = new Set(sources.map(source => source.id))
  const present = (id: string) => available.has(id)
  if (!localIds.every(present)) setLocalIds(localIds.filter(present))
  if (!remoteIds.every(present)) setRemoteIds(remoteIds.filter(present))
  const picked = new Set(selectedIds ?? (onAsk ? remoteIds : localIds))
  const scope = useDocumentSnapshot({
    revision, remote: !!onAsk, sources: sources.filter(source => picked.has(source.id)),
  }, (a, b) => Object.is(a.revision, b.revision) && a.remote === b.remote && sameItems(a.sources, b.sources, sameSource))
  const [request, setRequest] = useReviewState<Request | null>(scope, () => null)
  const [saved, save] = useReviewState<DocumentResult | null>(scope, () => null, result)
  const answer = saved && Object.is(saved.revision, revision) && sameItems(saved.sources, scope.sources, sameSource) ? saved : null
  const busy = request?.status === 'searching'

  useLayoutEffect(() => () => {
    current.current?.abort()
    current.current = null
  }, [scope])

  // An excluded or changed passage must never back a restored answer.
  useEffect(() => {
    if (result && !answer) onResultChange?.(null)
  }, [answer, result, onResultChange])

  if (!distinctDocumentIds(sources)) return <p role="alert" className="text-sm text-destructive">{words.unique}</p>

  function show(next: DocumentResult | null) {
    save(next)
    onResultChange?.(next)
  }

  async function ask(question: string) {
    if (!scope.sources.length) return
    input.current?.focus()
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    const { signal } = controller
    setRequest({ question, status: 'searching' })
    try {
      const parts = onAsk ? await onAsk({ question, sources: scope.sources, signal }) : searchPassages(question, scope.sources)
      if (!isAnswer(parts)) throw new TypeError('Invalid answer')
      if (signal.aborted) return
      setRequest(null)
      show({ question, sources: scope.sources, parts, revision })
    } catch {
      if (!signal.aborted) setRequest({ question, status: 'failed' })
    } finally {
      if (current.current === controller) current.current = null
    }
  }

  const status = !scope.sources.length ? words.none
    : request ? words[request.status]
    : answer ? (answer.parts.length ? words.answer : words.noResults)
    : onAsk ? words.question : words.local

  return (
    <div data-slot="document-assistant" className="flex min-w-0 flex-col gap-4 text-sm">
      <ContextPicker sources={sources} value={scope.sources.map(source => source.id)} disabled={busy}
        onValueChange={ids => {
          if (selectedIds === undefined) (onAsk ? setRemoteIds : setLocalIds)(ids)
          onSelectedIdsChange?.(ids)
          show(null)
        }} />
      <PromptInput ref={input} value={draft ?? ownDraft} label={words.question} placeholder={words.question}
        onValueChange={next => {
          if (draft === undefined) setDraft(next)
          onDraftChange?.(next)
        }}
        sendLabel={onAsk ? words.ask : words.search} disabled={!scope.sources.length} busy={busy}
        onSubmit={question => void ask(question)} onStop={() => {
          input.current?.focus()
          current.current?.abort()
          if (request) setRequest({ ...request, status: 'stopped' })
        }} />
      {(request || answer) && <p dir="auto" className="font-medium whitespace-pre-wrap wrap-anywhere">{request?.question ?? answer?.question}</p>}
      <div role="status" className="text-ink-soft">{status}</div>
      {request && !busy && (
        <div>
          <Button size="sm" variant="outline" onClick={() => void ask(request.question)}><Icon name="refresh" />{words.retry}</Button>
        </div>
      )}
      {!request && answer && answer.parts.length > 0 && (
        <div className="flex min-w-0 flex-col gap-3">
          <CitedAnswer parts={answer.parts} sources={answer.sources} onOpenSource={onOpenSource} />
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1 basis-40">
              <SourceList sources={answer.sources} onOpenSource={onOpenSource} />
            </div>
            <CopyButton size="sm" value={answer.parts.map(part => part.text).join('\n\n')} showLabel />
          </div>
        </div>
      )}
    </div>
  )
}
