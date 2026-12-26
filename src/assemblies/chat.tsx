// Ordered turns with registered app components. The app supplies trusted data and decides when a
// question becomes a receipt. A paused answer keeps the composer in queue/steer mode while busy.
import { FOCUS_TARGET } from '../internal/focus-target'
import { CardBoundary } from '../components/card-boundary'
import { ApprovalGuard, DecisionAnnouncements, type AnswerHandler } from '../internal/use-decision'
import { pendingRequests, partsOf, registered, copyOf, type ChatPart, type ChatCards, type ChatCardPart } from './chat-model'
import * as React from 'react'
import { Icon } from '../icons'
import { useMotionState } from '../internal/motion'
import type { MarkdownPlugin } from '../internal/markdown'
import { RESPONSE_CHIP_LIMIT, type ResponseSteer } from '../internal/response-stream-model'
import { cn, isEmptyNode } from '../lib/utils'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import { CONVERSATION_COLUMN, Conversation, type ConversationHandle } from '../components/conversation'
import { Inquiry, type InquiryAnswer, type InquiryProps } from '../components/inquiry'
import { MarkdownBlocks } from '../components/markdown-blocks'
import { Message, type MessageVote } from '../components/message'
import { Note } from '../components/note'
import { PermissionRequest, type PermissionRequestProps } from '../components/permission-request'
import { PromptInput } from '../components/prompt-input'
import { ChainOfThought, Reasoning, ToolCall, type ThoughtStep, type ToolCallStatus } from '../components/reasoning'
import { Suggestions, type Suggestion } from '../components/suggestions'
import { AgentTrail, type TrailStep } from './agent-trail'
import { ResponseStreamChips } from './response-stream'

/** A tool an assistant used on the way to an answer. */
export type ChatTool = {
  id: string
  /** The tool's name, as the app calls it. */
  name: string
  /** Where the call is. `success` by default. */
  status?: ToolCallStatus | undefined
  /** A few words on what it did. */
  summary?: string | undefined
  /** What it was given and what it gave back, shown as written. */
  input?: string | undefined
  output?: string | undefined
}

/** A mid-turn steer instruction that redirected an assistant turn. */
export type ChatSteerNote = {
  readonly id: string
  readonly text: string
}

/** An inline human-in-the-loop question inside an assistant turn (`Inquiry`). */
export type ChatInquiry = Omit<InquiryProps, 'onSubmit' | 'onSkip' | 'onChange' | 'animated'> & {
  readonly id: string
  /** Show «Skip» when `onSkipInquiry` is supplied on `Chat`. */
  readonly skippable?: boolean | undefined
  /** Show «Change» on a settled answer when `onChangeInquiry` is supplied on `Chat`. */
  readonly changeable?: boolean | undefined
}

/** An inline permission or tool-approval request inside an assistant turn (`PermissionRequest`). */
export type ChatPermission = Omit<PermissionRequestProps, 'onAllow' | 'onDeny' | 'onRenew' | 'onFollowUp' | 'onChange' | 'animated'> & {
  readonly id: string
  /** Show «Change» on a settled decision when `onChangePermission` is supplied on `Chat`. */
  readonly changeable?: boolean | undefined
}

/** One turn of a chat, as data. */
export type ChatMessage = {
  id: string
  from: 'user' | 'assistant'
  /** Ordered content. When supplied, text is the copy fallback and legacy blocks are ignored. */
  parts?: readonly ChatPart[]
  /** The text: Markdown in an answer, as written in a user's message. Empty while an answer has not started. */
  text: string
  /** When it was sent, already written out («10:42»). */
  time?: string | undefined
  /** What the assistant thought before answering, as Markdown, and how many seconds it took. */
  reasoning?: string | undefined
  reasoningSeconds?: number | undefined
  /** Structured step-by-step chain of thought (`ChainOfThought`). */
  thoughtSteps?: readonly ThoughtStep[] | undefined
  /** Multi-phase execution trail with substeps and optional approval gates (`AgentTrail` in `plain` variant). */
  trail?: readonly TrailStep[] | undefined
  /** The tools it used, in order. */
  tools?: readonly ChatTool[] | undefined
  /** Mid-turn steer notes absorbed by this assistant turn. */
  steers?: readonly ChatSteerNote[] | undefined
  /** Inline human-in-the-loop inquiries (`Inquiry`: open-ended text or single/multiple choice). */
  inquiries?: readonly ChatInquiry[] | undefined
  /** Inline permission or tool-approval cards (`PermissionRequest`). */
  permissions?: readonly ChatPermission[] | undefined
  /** The answer failed: what happened, in a few words. Shown as an error note, with «Try again» when the app can. */
  error?: string | undefined
  /** What the reader said of the answer. */
  vote?: MessageVote | null | undefined
}

export type ChatHandle = { reveal(id: string, options?: { focus?: boolean }): boolean }

export type ChatProps = {
  ref?: React.Ref<ChatHandle>
  /** Stable registry of application components, indexed by card name. */
  cards?: ChatCards
  onCardError?: (error: unknown, info: { messageId: string; id: string; card: string }) => void
  /** The turns, oldest first. */
  messages: readonly ChatMessage[]
  /** The user sent a message: the app adds it to `messages` and asks its model. */
  onSend: (text: string) => void
  /** An answer is being written: the last message is the one growing, and the field's end button stops it. */
  busy?: boolean | undefined
  /** Stop the answer being written. */
  onStop?: (() => void) | undefined
  /** Active steer and queued follow-up chips shown above the composer while an agent works. */
  steer?: readonly ResponseSteer[] | undefined
  /** Queue a follow-up message while `busy` (Enter, or «Queue» in the composer). */
  onQueue?: ((text: string) => void) | undefined
  /** Steer the running turn immediately while `busy` (Ctrl/Cmd+Enter, «Now» in the composer, or «Now» on a queued chip). */
  onSteer?: ((text: string, queuedId?: string) => void) | undefined
  /** Remove a steer or queued chip above the composer. */
  onRemoveSteer?: ((id: string) => void) | undefined
  /** Called when the person answers an inline `Inquiry` inside an assistant turn. */
  onAnswerInquiry?: AnswerHandler<[message: ChatMessage, inquiry: ChatInquiry, answer: InquiryAnswer]> | undefined
  /** Called when the person skips a `skippable` inline `Inquiry`. */
  onSkipInquiry?: AnswerHandler<[message: ChatMessage, inquiry: ChatInquiry]> | undefined
  /** Called when the person presses «Change» on a settled `changeable` `Inquiry`. */
  onChangeInquiry?: ((message: ChatMessage, inquiry: ChatInquiry) => void) | undefined
  /** Called when the person allows an inline `PermissionRequest`. */
  onAllowPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, scope: string | undefined]> | undefined
  /** Called when the person denies an inline `PermissionRequest`. */
  onDenyPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, scope: string | undefined]> | undefined
  onFollowUpPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, id: string]>
  onRenewPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission]>
  /** Called when the person presses «Change» on a settled `changeable` `PermissionRequest`. */
  onChangePermission?: ((message: ChatMessage, permission: ChatPermission) => void) | undefined
  /** Called when the person approves or declines a `waiting` gate step inside a message's `trail`. */
  onApproveTrailStep?: ((message: ChatMessage, step: TrailStep) => void) | undefined
  onDeclineTrailStep?: ((message: ChatMessage, step: TrailStep) => void) | undefined
  /** Ask again for an answer (the last one, or one that failed). Absent: no button. */
  onRetry?: ((message: ChatMessage) => void) | undefined
  /** The reader says an answer was good or not; `null` takes it back. Absent: no buttons. */
  onVote?: ((message: ChatMessage, vote: MessageVote | null) => void) | undefined
  /** Ready-made requests above the field: choosing one fills the field. The app passes them while they help (an empty thread, a follow-up). */
  suggestions?: readonly Suggestion[] | undefined
  /** What the thread shows while it has no message: a greeting, an `Empty`. */
  empty?: React.ReactNode
  /** The name of the chat for screen readers. Absent: the toolkit's word. */
  label?: string | undefined
  /** The assistant's name, read before its answers. Absent: the toolkit's word. */
  assistantName?: string | undefined
  /** What the field shows while empty. */
  placeholder?: string | undefined
  /** The most characters a message may have. */
  maxLength?: number | undefined
  /** The text of the field, when the app keeps it (a draft kept between visits). */
  draft?: string | undefined
  onDraftChange?: ((text: string) => void) | undefined
  /** The app's tools in the field's row (attach a file, choose a model). */
  tools?: React.ReactNode
  /** Optional Markdown fence plugins for assistant answers (for example `generativePlugin` from `@acaprino/sigrid/generative` or `mermaidPlugin`). */
  plugins?: readonly MarkdownPlugin[] | undefined
  /** Its buttons answer the press and its hints enter with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

// Functions may close over the draft. Keep a stable identity while a handler is present, and call
// the most recently committed function (including its return value) when the person acts.
function useHandler<A extends unknown[]>(fn?: (...args: A) => void) {
  const latest = React.useRef(fn)
  React.useLayoutEffect(() => { latest.current = fn }, [fn])
  const invoke = React.useCallback((...args: A) => latest.current?.(...args), [])
  return fn ? invoke : undefined
}

type TurnProps = Pick<ChatProps,
  'cards' | 'onCardError' | 'plugins' | 'animated' | 'assistantName' | 'onRetry' | 'onVote' |
  'onAllowPermission' | 'onDenyPermission' | 'onFollowUpPermission' | 'onRenewPermission' | 'onChangePermission' | 'onAnswerInquiry' | 'onSkipInquiry' |
  'onChangeInquiry' | 'onApproveTrailStep' | 'onDeclineTrailStep'
> & { message: ChatMessage; last: boolean; writing: boolean; waiting: boolean; reveal: ChatHandle['reveal'] }

function MissingCard({ report }: { report: (error: Error) => void }) {
  const words = useWords().chat
  React.useEffect(() => { report(new Error('Unregistered chat card')) }, [report])
  return <Note tone="error" announce={false} title={words.missingCard} />
}

function AppCard({ part, cards, message, writing, animated, onCardError }: Pick<TurnProps,
  'cards' | 'message' | 'writing' | 'animated' | 'onCardError'> & { part: ChatCardPart }) {
  const words = useWords().chat
  const { card, data, id } = part
  const messageId = message.id
  const report = React.useCallback((error: unknown) => onCardError?.(error, { messageId, id, card }),
    [messageId, id, card, onCardError])
  const definition = registered(cards, card)
  const Component = definition?.component
  return (
    <div data-slot="chat-card" data-request-id={id} role="group" aria-label={definition?.label ?? words.missingCard}
      aria-live="off" tabIndex={-1} className={cn('min-w-0 w-full', FOCUS_TARGET)}>
      {Component ? (
        <CardBoundary key={card} data={data} onError={report}>
          <Component id={id} data={data} message={message} writing={writing} animated={animated} />
        </CardBoundary>
      ) : <MissingCard report={report} />}
    </div>
  )
}

const Turn = /* @__PURE__ */ React.memo(function Turn({
  message, last, writing, waiting, reveal, cards, onCardError, animated, assistantName, plugins, onVote, onRetry,
  onAllowPermission, onDenyPermission, onFollowUpPermission, onRenewPermission, onChangePermission, onAnswerInquiry, onSkipInquiry, onChangeInquiry,
  onApproveTrailStep, onDeclineTrailStep,
}: TurnProps) {
  const words = useWords()
  const parts = partsOf(message)
  const explicit = message.parts !== undefined
  const failed = message.error !== undefined
  const streaming = writing && !waiting && !failed
  const actions = explicit ? !streaming : !writing && !failed && !waiting
  // Keep the retry guard through a local timeout while an approval is still in flight or uncertain.
  const [unresolved, setUnresolved] = React.useState<ReadonlySet<string>>(() => new Set())
  const guard = React.useCallback((id: string, active: boolean) => {
    setUnresolved(prev => {
      if (prev.has(id) === active) return prev
      const next = new Set(prev)
      if (active) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])
  const approved = unresolved.size > 0 || parts.some(part => part.type === 'permission' && (part.decision?.allowed || part.busy === 'allow'))
  const retry = onRetry && (!explicit || (!waiting && !approved && !streaming)) ? () => onRetry(message) : undefined
  const copy = actions ? copyOf(message, cards) : ''
  const card = (part: ChatCardPart) => (
    <AppCard key={`card:${part.id}`} part={part} cards={cards} message={message} writing={writing}
      animated={animated} onCardError={onCardError} />
  )

  if (message.from === 'user') {
    const attachments = parts.filter(part => part.type === 'card').map(card)
    const prose = parts.filter(part => part.type === 'text').map(part => part.text).join('\n\n')
    return (
      <Message from="user" time={message.time} animated={animated}
        attachments={attachments.length ? attachments : undefined}>
        {prose}
      </Message>
    )
  }

  const blocks = parts.map((part, index) => {
    const key = `${part.type}:${part.id}`
    const unfinished = streaming && index === parts.length - 1
    switch (part.type) {
      case 'card': return card(part)
      case 'text': return <MarkdownBlocks key={key} text={part.text} plugins={plugins} streaming={unfinished} animated={animated} />
      case 'reasoning': return (
        <Reasoning key={key} seconds={part.seconds} animated={animated}
          busy={explicit ? unfinished : streaming && !message.thoughtSteps?.length && !message.text}>
          {part.text}
        </Reasoning>
      )
      case 'steps': return <ChainOfThought key={key} steps={part.steps} seconds={part.seconds} animated={animated}
        busy={explicit ? unfinished : streaming && !message.text} />
      case 'tool': return <ToolCall key={key} name={part.name} status={part.status} summary={part.summary}
        input={part.input} output={part.output} animated={animated} />
      case 'trail': return (
        <AgentTrail key={key} variant="plain" steps={part.steps} animated={animated}
          onOpenApproval={id => reveal(id, { focus: true })}
          onApprove={onApproveTrailStep ? step => onApproveTrailStep(message, step) : undefined}
          onDecline={onDeclineTrailStep ? step => onDeclineTrailStep(message, step) : undefined} />
      )
      case 'steer': return (
        <div key={key} data-slot="response-stream-bend" role="separator" aria-label={words.responseStream.bendLabel(part.text)}
          className="flex min-w-0 items-center gap-2 text-2xs text-ink-mute">
          <Icon name="forward" aria-hidden="true" className="size-3.5 shrink-0" />
          <span dir="auto" title={part.text} className="min-w-0 truncate">{words.responseStream.steered(part.text)}</span>
        </div>
      )
      case 'permission': {
        const { type, id, changeable, ...props } = part
        const request = message.parts ? part : message.permissions?.find(p => p.id === id) ?? part
        return (
          <div key={key} data-request-id={id} aria-live="off">
            <PermissionRequest {...props} animated={animated}
              onAllow={onAllowPermission ? scope => onAllowPermission(message, request, scope) : undefined}
              onFollowUp={onFollowUpPermission ? action => onFollowUpPermission(message, request, action) : undefined}
              onRenew={onRenewPermission ? () => onRenewPermission(message, request) : undefined}
              onDeny={onDenyPermission ? scope => onDenyPermission(message, request, scope) : undefined}
              onChange={changeable && onChangePermission ? () => onChangePermission(message, request) : undefined} />
          </div>
        )
      }
      case 'inquiry': {
        const { type, id, skippable, changeable, ...props } = part
        const request = message.parts ? part : message.inquiries?.find(p => p.id === id) ?? part
        return (
          <div key={key} data-request-id={id} aria-live="off">
            <Inquiry {...props} animated={animated}
              onSubmit={onAnswerInquiry ? answer => onAnswerInquiry(message, request, answer) : undefined}
              onSkip={skippable && onSkipInquiry ? () => onSkipInquiry(message, request) : undefined}
              onChange={changeable && onChangeInquiry ? () => onChangeInquiry(message, request) : undefined} />
          </div>
        )
      }
    }
  })
  if (failed) blocks.push(
    <Note key="error" tone="error" title={message.error}
      actions={retry ? <Button variant="outline" onClick={retry}>{words.chat.retry}</Button> : undefined} />,
  )
  return (
    <Message from="assistant" name={assistantName} time={actions ? message.time : undefined}
      copyText={copy || undefined} onRetry={actions && last && !failed ? retry : undefined}
      vote={message.vote} animated={animated} onVote={actions && onVote ? vote => onVote(message, vote) : undefined}>
      <ApprovalGuard.Provider value={guard}>{blocks}</ApprovalGuard.Provider>
    </Message>
  )
})

/** A whole chat with an assistant: the thread, thinking/CoT, tool calls, HIL inquiries, live steering and the field. */
function Chat({
  ref,
  onRenewPermission,
  onFollowUpPermission,
  messages,
  cards,
  onCardError,
  onSend,
  busy = false,
  onStop,
  steer,
  onQueue,
  onSteer,
  onRemoveSteer,
  onAnswerInquiry,
  onSkipInquiry,
  onChangeInquiry,
  onAllowPermission,
  onDenyPermission,
  onChangePermission,
  onApproveTrailStep,
  onDeclineTrailStep,
  onRetry,
  onVote,
  suggestions,
  empty,
  label,
  assistantName,
  placeholder,
  maxLength,
  draft,
  onDraftChange,
  tools,
  plugins,
  animated,
  className,
}: ChatProps) {
  const allWords = useWords()
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => setShown(true), [])

  const footRef = React.useRef<HTMLDivElement>(null)
  const chipCleanups = React.useRef<Set<() => void>>(new Set())
  const hasSuggestions = Boolean(suggestions && suggestions.length > 0)
  const hadSuggestions = React.useRef(hasSuggestions)
  React.useLayoutEffect(() => {
    if (!hadSuggestions.current && hasSuggestions && footRef.current && motion) {
      const row = Array.from(footRef.current.children).find((el) => el.getAttribute('data-slot') === 'suggestions')
      const buttons = row ? Array.from(row.children).filter((el): el is HTMLElement => el instanceof HTMLElement) : []
      if (buttons.length > 0) chipCleanups.current.add(motion.animateChatArrival(buttons, 'chip'))
    }
    hadSuggestions.current = hasSuggestions
  }, [hasSuggestions, motion])
  React.useEffect(() => {
    if (!motion) {
      chipCleanups.current.forEach((fn) => fn())
      chipCleanups.current.clear()
    }
  }, [motion])
  React.useEffect(
    () => () => {
      chipCleanups.current.forEach((fn) => fn())
      chipCleanups.current.clear()
    },
    [],
  )

  const conversation = React.useRef<ConversationHandle>(null)
  const field = React.useRef<HTMLTextAreaElement>(null)
  const [own, setOwn] = React.useState('')
  const text = draft ?? own
  const setText = (next: string) => {
    if (draft === undefined) setOwn(next)
    onDraftChange?.(next)
  }

  const chips = steer ?? []
  const [chipsExpanded, setChipsExpanded] = React.useState(false)
  React.useEffect(() => {
    if (chips.length <= RESPONSE_CHIP_LIMIT && chipsExpanded) setChipsExpanded(false)
  }, [chips.length, chipsExpanded])

  // Re-anchor the thread to the latest turn whenever a new user message is appended (whether typed or triggered).
  const lastUserId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]!.from === 'user') return messages[i]!.id
    }
    return null
  }, [messages])
  const prevLastUserId = React.useRef(lastUserId)
  React.useLayoutEffect(() => {
    if (lastUserId !== prevLastUserId.current) {
      prevLastUserId.current = lastUserId
      if (lastUserId !== null) conversation.current?.scrollToEnd()
    }
  }, [lastUserId])

  const reveal = React.useCallback<ChatHandle['reveal']>((id, options) =>
    conversation.current?.reveal?.(id, options) ?? false, [])
  React.useImperativeHandle(ref, () => ({ reveal }), [reveal])

  const [revision, tick] = React.useReducer(n => n + 1, 0)
  const requests = React.useMemo(() => pendingRequests(messages, { cards, now: Date.now() }), [messages, cards, revision])
  const waiting = React.useMemo(() => new Set(requests.map(r => r.messageId)), [requests])
  React.useEffect(() => {
    const next = requests.reduce((time, r) => Math.min(time, r.expiresAt ?? Infinity), Infinity)
    if (!Number.isFinite(next)) return
    const timer = setTimeout(tick, Math.min(2_147_483_647, Math.max(0, next - Date.now())))
    return () => clearTimeout(timer)
  }, [requests])

  // One live region, outside the log. Batch changes in the same commit, including simultaneous arrivals.
  const [notice, setNotice] = React.useState({ line: '', serial: 0 })
  const buffer = React.useRef<string[]>([])
  const announce = React.useCallback((line: string) => {
    buffer.current.push(line)
    if (buffer.current.length > 1) return
    queueMicrotask(() => {
      const line = buffer.current.join('. ')
      buffer.current = []
      setNotice(prev => ({ line, serial: prev.serial + 1 }))
    })
  }, [])
  const previous = React.useRef(new Set<string>())
  React.useEffect(() => {
    const added = requests.filter(r => !previous.current.has(r.id))
    previous.current = new Set(requests.map(r => r.id))
    if (added.length === 1) announce(allWords.chat.needed(added[0]!.label))
    else if (added.length > 1) announce(allWords.chat.pending(added.length))
  }, [requests, announce, allWords])

  const handlers = {
    onRenewPermission: useHandler(onRenewPermission),
    onFollowUpPermission: useHandler(onFollowUpPermission),
    onCardError: useHandler(onCardError),
    onVote: useHandler(onVote),
    onRetry: useHandler(onRetry),
    onAllowPermission: useHandler(onAllowPermission),
    onDenyPermission: useHandler(onDenyPermission),
    onChangePermission: useHandler(onChangePermission),
    onAnswerInquiry: useHandler(onAnswerInquiry),
    onSkipInquiry: useHandler(onSkipInquiry),
    onChangeInquiry: useHandler(onChangeInquiry),
    onApproveTrailStep: useHandler(onApproveTrailStep),
    onDeclineTrailStep: useHandler(onDeclineTrailStep),
  }
  const last = messages[messages.length - 1]
  return (
    <div
      data-slot="chat"
      data-animated={motionAllowed ? '' : undefined}
      data-entering={motionAllowed && shown ? '' : undefined}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col gap-3', className)}
    >
      <span data-slot="chat-status" role="status" aria-atomic="true" className="sr-only">
        <span key={notice.serial}>{notice.line}</span>
      </span>
      <DecisionAnnouncements.Provider value={announce}>
        <Conversation ref={conversation} label={label} requests={requests} busy={busy && !(last && waiting.has(last.id))} empty={empty} animated={animated}>
          {messages.map(message => (
            <Turn key={message.id} waiting={waiting.has(message.id)} reveal={reveal} message={message} last={message === last} writing={busy && message === last}
              cards={cards} animated={animated} plugins={plugins} assistantName={assistantName} {...handlers} />
          ))}
        </Conversation>
      </DecisionAnnouncements.Provider>
      <div ref={footRef} data-slot="chat-foot" className={cn(CONVERSATION_COLUMN, 'flex shrink-0 flex-col gap-3')}>
        {suggestions && suggestions.length > 0 ? (
          <Suggestions
            items={suggestions}
            animated={animated}
            onSelect={(item) => {
              setText(item.label)
              field.current?.focus()
            }}
          />
        ) : null}
        {chips.length > 0 ? (
          <ResponseStreamChips
            chips={chips}
            expanded={chipsExpanded}
            onToggleExpanded={() => setChipsExpanded((open) => !open)}
            onSteerNow={onSteer ? (chip) => onSteer(chip.text, chip.id) : undefined}
            onRemoveSteer={onRemoveSteer}
            animated={animated}
            words={allWords.responseStream}
            steeringWords={allWords.steering}
            className="mb-0"
          />
        ) : null}
        <PromptInput
          ref={field}
          value={text}
          onValueChange={setText}
          onSubmit={(msg) => {
            conversation.current?.scrollToEnd()
            onSend(msg)
          }}
          busy={busy}
          onStop={onStop}
          onQueue={onQueue}
          onSteer={onSteer ? (note) => onSteer(note) : undefined}
          placeholder={placeholder}
          maxLength={maxLength}
          tools={isEmptyNode(tools) ? undefined : tools}
          animated={animated}
        />
      </div>
    </div>
  )
}

export { Chat }
