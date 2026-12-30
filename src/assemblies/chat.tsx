// A whole chat with an assistant, ready to wire to a model or an agent loop: the thread, what the assistant thought
// (`Reasoning`) and worked through step by step (`ChainOfThought`), its execution phases (`AgentTrail`), the tools it
// called (`ToolCall`), mid-turn human-in-the-loop pauses (`Inquiry` for free text or choices, `PermissionRequest` for
// rights and approvals), live steering and queued follow-ups while busy (`ResponseStreamChips` + `PromptInput`), the
// ready-made requests (`Suggestions`) and the composer (`PromptInput`).
// It composes Sigrid's existing parts and nothing more: an app whose chat needs another arrangement composes those
// itself. What it decides, so every app's chat behaves alike: an answer still being written (`busy`, the last message)
// shows no vote/copy/retry actions yet, and its reasoning or chain of thought stays open until prose starts or a human
// input card pauses the loop; «try again» is offered on the last answer only; a failed answer is a `Note` with
// `tone="error"` in the thread, with «Try again»; a suggestion fills the field and gives it the focus; while `busy`,
// `Stop` stays fixed at the end of `PromptInput` (R14) while `onQueue` (Enter) and `onSteer` (Ctrl/Cmd+Enter or «Now»)
// let the person queue the next turn or redirect the active turn in flight. The suggestions, the chips and the field
// stand in the column of the thread, so on a wide page their edges are those of the messages.
// What a turn holds is an ordered list of parts (`parts`, in `chat-model.ts`): text (with optional Markdown `plugins`
// such as `generativePlugin`, `diagramPlugin` / `createDiagramPlugin`, and `mermaidPlugin`), cards of the app (`cards`,
// registered via `defineChatCard`), questions and approvals stay in the order they came, before and after they are
// answered. A turn is drawn again only when its message object changes. A card that throws shows a note in its place
// and the chat goes on.
// What waits for the person: the log is no longer busy, one region outside it says what is asked, once, without
// moving the focus, and a button over the end of the thread leads to the requests out of sight. `reveal` leads to one
// part from elsewhere in the app.
import type { RequestValues } from '../components/request-fields'
import * as React from 'react'
import { Icon } from '../icons'
import { useClock } from '../internal/approval-time'
import { FOCUS_TARGET } from '../internal/focus-target'
import { useMotionState } from '../internal/motion'
import type { MarkdownPlugin } from '../internal/markdown'
import { nextSpoken, RequestHostContext, requestMarks, type RequestHost } from '../internal/request-host'
import { RESPONSE_CHIP_LIMIT, type ResponseSteer } from '../internal/response-stream-model'
import type { AnswerHandler } from '../internal/use-decision'
import { cn, isEmptyNode } from '../lib/utils'
import { Button } from '../primitives/button'
import { Loading, Skeleton } from '../primitives/skeleton'
import { useWords } from '../words'
import { CONVERSATION_COLUMN, Conversation, type ConversationHandle } from '../components/conversation'
import { Inquiry, type InquiryAnswer } from '../components/inquiry'
import { CardBoundary } from '../components/card-boundary'
import { MarkdownBlocks } from '../components/markdown-blocks'
import { Message, type MessageVote } from '../components/message'
import { Note } from '../components/note'
import { PermissionRequest } from '../components/permission-request'
import { PromptInput } from '../components/prompt-input'
import { ChainOfThought, Reasoning, ToolCall } from '../components/reasoning'
import { Suggestions, type Suggestion } from '../components/suggestions'
import { AgentTrail, type TrailStep } from './agent-trail'
import {
  cardOf,
  copyTextOf,
  hasApproval,
  partsOf,
  pendingRequests,
  type ChatCardPart,
  type ChatCards,
  type ChatInquiry,
  type ChatMessage,
  type ChatPart,
  type ChatPermission,
  type PendingRequest,
} from './chat-model'
import { ChatAttachmentButton, ChatDocuments, type ChatDocumentOptions } from './chat-documents'
import type { ChatAttachment } from './chat-model'
import { ResponseStreamChips } from './response-stream'

/** What an app can ask of a `Chat` (`ref`). */
export type ChatHandle = {
  /**
   * Brings a part into view by its `id` (a card, a request, a waiting step of a trail) and with `focus` puts the focus
   * on it. `false` when the thread has no such part.
   */
  reveal: (id: string, options?: { focus?: boolean | undefined }) => boolean
}

export type ChatProps = {
  /** The turns, oldest first. */
  messages: readonly ChatMessage[]
  /** Files in the composer, before sending. The app owns selection and delivery. */
  attachments?: readonly ChatAttachment[]
  /** Self-hosted ArtCraft runtime, live document model and save destination. */
  documents?: ChatDocumentOptions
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
  /** The app's components a turn can hold as `card` parts, by name (`defineChatCard`): a constant outside the render. */
  cards?: ChatCards | undefined
  /** A card threw while drawing, or no card has that name: the app reports it. The chat shows a note in its place. */
  onCardError?: ((error: unknown, where: { messageId: string; id: string; card: string }) => void) | undefined
  /**
   * Called when the person answers an inline `Inquiry` inside an assistant turn. As every answer below, return the
   * promise of the send: the request stays locked until it settles, and a failure is said beside its buttons.
   */
  onAnswerInquiry?: AnswerHandler<[message: ChatMessage, inquiry: ChatInquiry, answer: InquiryAnswer, values?: RequestValues]> | undefined
  /** Called when the person skips a `skippable` inline `Inquiry`. */
  onSkipInquiry?: AnswerHandler<[message: ChatMessage, inquiry: ChatInquiry]> | undefined
  /** Called when the person presses «Change» on a settled `changeable` `Inquiry`. */
  onChangeInquiry?: ((message: ChatMessage, inquiry: ChatInquiry) => void) | undefined
  /** Called when the person allows an inline `PermissionRequest`. */
  onAllowPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, scope: string | undefined, values?: RequestValues]> | undefined
  /** Called when the person denies an inline `PermissionRequest`. */
  onDenyPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, scope: string | undefined]> | undefined
  /** Asks for more time for a permission that expires (`expiresAt`): the app gives it a new `expiresAt`. Absent: no button. */
  onRenewPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission]> | undefined
  /** The one thing to do after a permission was settled (`decision.followUp`), by its id. */
  onFollowUpPermission?: AnswerHandler<[message: ChatMessage, permission: ChatPermission, id: string]> | undefined
  /** Called when the person presses «Change» on a settled `changeable` `PermissionRequest`. */
  onChangePermission?: ((message: ChatMessage, permission: ChatPermission) => void) | undefined
  /** Called when the person approves or declines a `waiting` gate step inside a message's `trail`. */
  onApproveTrailStep?: AnswerHandler<[message: ChatMessage, step: TrailStep]> | undefined
  onDeclineTrailStep?: AnswerHandler<[message: ChatMessage, step: TrailStep]> | undefined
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
  /** Optional Markdown fence plugins for assistant answers (for example `generativePlugin` from `@acaprino/sigrid/generative`, `diagramPlugin` / `createDiagramPlugin` from `@acaprino/sigrid/graph`, or `mermaidPlugin` from `@acaprino/sigrid/mermaid`). */
  plugins?: readonly MarkdownPlugin[] | undefined
  /** Its buttons answer the press and its hints enter with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  ref?: React.Ref<ChatHandle> | undefined
  className?: string | undefined
}

/** What a turn calls: read when it is called, so a new function from the app draws no turn again. */
type TurnHandlers = Pick<
  ChatProps,
  | 'onCardError'
  | 'onAnswerInquiry'
  | 'onSkipInquiry'
  | 'onChangeInquiry'
  | 'onAllowPermission'
  | 'onDenyPermission'
  | 'onRenewPermission'
  | 'onFollowUpPermission'
  | 'onChangePermission'
  | 'onApproveTrailStep'
  | 'onDeclineTrailStep'
  | 'onRetry'
  | 'onVote'
>

/** The app's functions behind stable ones. A new object only when one appears or goes, because that changes buttons. */
function useStableHandlers(handlers: TurnHandlers): TurnHandlers {
  const latest = React.useRef(handlers)
  React.useLayoutEffect(() => {
    latest.current = handlers
  })
  const names = Object.keys(handlers) as (keyof TurnHandlers)[]
  const present = names.filter((name) => handlers[name] !== undefined).join()
  return React.useMemo(() => {
    const call = (name: string) => (...args: unknown[]) => (latest.current[name as keyof TurnHandlers] as ((...args: unknown[]) => unknown) | undefined)?.(...args)
    return Object.fromEntries(present === '' ? [] : present.split(',').map((name) => [name, call(name)])) as TurnHandlers
  }, [present])
}

/** The chat, for one request it holds. No element of its own: the request stays a direct part of the message. */
function Hosted({ messageId, partId, announce, children }: RequestHost & { children: React.ReactNode }) {
  const host = React.useMemo(() => ({ messageId, partId, announce }), [messageId, partId, announce])
  return <RequestHostContext value={host}>{children}</RequestHostContext>
}

/** A part whose card has no entry in `cards`: a short note, never the data. */
function UnknownCard({ onUnknown }: { onUnknown: () => void }) {
  const words = useWords().chat
  const report = React.useRef(onUnknown)
  React.useEffect(() => report.current(), [])
  return <Note tone="warning" announce={false} title={words.cardUnknown} />
}

type TurnProps = {
  message: ChatMessage
  /** The answer is being written. */
  writing: boolean
  /** Something in it waits for the person. */
  waiting: boolean
  last: boolean
  on: TurnHandlers
  announce: (text: string) => void
  onShowPart: (id: string) => void
  cards: ChatCards | undefined
  plugins: readonly MarkdownPlugin[] | undefined
  assistantName: string | undefined
  animated: boolean | undefined
}

/** One turn: its parts in order. Memoised, so a word added to the last answer draws only that answer. */
const Turn = /* @__PURE__ */ React.memo(function Turn({ message, writing, waiting, last, on, announce, onShowPart, cards, plugins, assistantName, animated }: TurnProps) {
  const allWords = useWords()
  const words = allWords.chat
  const user = message.from === 'user'
  const ordered = message.parts !== undefined
  const failed = message.error !== undefined
  const parts = partsOf(message)
  const hasSteps = parts.some((part) => part.type === 'steps')

  const drawCard = (part: ChatCardPart) => {
    const card = cardOf(cards, part.card)
    const report = (error: unknown) => on.onCardError?.(error, { messageId: message.id, id: part.id, card: part.card })
    const Card = card?.component
    return (
      <div
        key={`card:${part.id}`}
        role="group"
        aria-label={card?.label ?? words.cardUnknown}
        tabIndex={-1}
        data-slot="chat-card"
        aria-live="off"
        {...requestMarks(message.id, part.id, part.waiting === true)}
        className={cn('min-w-0 rounded-lg', FOCUS_TARGET)}
      >
        {Card ? (
          <CardBoundary
            resetKey={part.data}
            onError={report}
            fallback={(retry) => (
              <Note
                tone="error"
                announce={false}
                title={words.cardFailed(card.label)}
                actions={
                  <Button
                    variant="outline"
                    animated={animated}
                    onClick={(event) => {
                      // The button goes with the note: the focus stays on the card it brings back.
                      event.currentTarget.closest<HTMLElement>('[data-slot="chat-card"]')?.focus({ preventScroll: true })
                      retry()
                    }}
                  >
                    {words.retry}
                  </Button>
                }
              />
            )}
          >
            <React.Suspense
              fallback={
                <div data-slot="chat-card-loading">
                  <Loading label={card.label}>
                    <Skeleton height={96} />
                  </Loading>
                </div>
              }
            >
              <Card id={part.id} data={part.data} message={message} writing={writing} animated={animated} />
            </React.Suspense>
          </CardBoundary>
        ) : (
          <UnknownCard onUnknown={() => report(new Error(`No card named "${part.card}" in Chat.cards`))} />
        )}
      </div>
    )
  }

  const draw = (part: ChatPart, index: number): React.ReactNode => {
    const key = `${part.type}:${part.id}`
    // With `parts` only the last one is being written; the fields of before end their thinking when the text starts.
    const live = writing && !waiting && (ordered ? index === parts.length - 1 : message.text === '')
    switch (part.type) {
      case 'attachment':
        return <ChatAttachmentButton key={key} attachment={part.attachment} />
      case 'text':
        return <MarkdownBlocks key={key} text={part.text} plugins={plugins} streaming={writing && !failed && (!ordered || live)} animated={animated} />
      case 'reasoning':
        return (
          <Reasoning key={key} busy={live && (ordered || !hasSteps)} seconds={part.seconds} animated={animated}>
            {part.text}
          </Reasoning>
        )
      case 'steps':
        return <ChainOfThought key={key} steps={part.steps} busy={live} seconds={part.seconds} animated={animated} />
      case 'trail':
        return (
          <Hosted key={key} messageId={message.id} partId={part.id} announce={announce}>
            <AgentTrail
              variant="plain"
              steps={part.steps}
              animated={animated}
              onApprove={on.onApproveTrailStep && ((step) => on.onApproveTrailStep?.(message, step))}
              onDecline={on.onDeclineTrailStep && ((step) => on.onDeclineTrailStep?.(message, step))}
              onShowApproval={onShowPart}
            />
          </Hosted>
        )
      case 'tool':
        return (
          <ToolCall
            key={key}
            name={part.name}
            status={part.status}
            summary={part.summary}
            input={part.input}
            output={part.output}
            animated={animated}
          />
        )
      case 'steer':
        return (
          <div
            key={key}
            data-slot="response-stream-bend"
            role="separator"
            aria-label={allWords.responseStream.bendLabel(part.text)}
            className="flex min-w-0 items-center gap-2 text-2xs text-ink-mute"
          >
            <Icon name="forward" aria-hidden="true" className="size-3.5 shrink-0" />
            <span dir="auto" title={part.text} className="min-w-0 truncate">
              {allWords.responseStream.steered(part.text)}
            </span>
          </div>
        )
      case 'permission': {
        const { type: _type, id, changeable, ...props } = part
        // The app is given back its own object, not the part made from it.
        const permission = message.parts ? part : (message.permissions?.find((item) => item.id === id) ?? part)
        return (
          <Hosted key={key} messageId={message.id} partId={id} announce={announce}>
            <PermissionRequest
              {...props}
              animated={animated}
              onAllow={on.onAllowPermission && ((...args) => on.onAllowPermission?.(message, permission, ...args))}
              onDeny={on.onDenyPermission && ((scope) => on.onDenyPermission?.(message, permission, scope))}
              onRenew={on.onRenewPermission && (() => on.onRenewPermission?.(message, permission))}
              onFollowUp={on.onFollowUpPermission && ((followUp) => on.onFollowUpPermission?.(message, permission, followUp))}
              onChange={changeable && on.onChangePermission ? () => on.onChangePermission?.(message, permission) : undefined}
            />
          </Hosted>
        )
      }
      case 'inquiry': {
        const { type: _type, id, skippable, changeable, ...props } = part
        const inquiry = message.parts ? part : (message.inquiries?.find((item) => item.id === id) ?? part)
        return (
          <Hosted key={key} messageId={message.id} partId={id} announce={announce}>
            <Inquiry
              {...props}
              animated={animated}
              onSubmit={on.onAnswerInquiry && ((...args) => on.onAnswerInquiry?.(message, inquiry, ...args))}
              onSkip={skippable && on.onSkipInquiry ? () => on.onSkipInquiry?.(message, inquiry) : undefined}
              onChange={changeable && on.onChangeInquiry ? () => on.onChangeInquiry?.(message, inquiry) : undefined}
            />
          </Hosted>
        )
      }
      case 'card':
        return drawCard(part)
    }
  }

  if (user) {
    const written = ordered ? parts.filter((part) => part.type === 'text').map((part) => part.text).join('\n\n') : message.text
    const others = parts.filter((part) => part.type !== 'text')
    return (
      <Message from="user" time={message.time} below={others.length > 0 ? others.map(draw) : undefined} animated={animated}>
        {others.length > 0 && written === '' ? null : written}
      </Message>
    )
  }

  // A turn of parts keeps its foot while something in it waits: the person can copy what is there before deciding.
  const done = !writing && !failed && (ordered || !waiting)
  const again = on.onRetry && !(ordered && (waiting || hasApproval(message))) ? () => on.onRetry?.(message) : undefined
  const copyText = done ? copyTextOf(message, cards) : ''
  // One flat keyed list: a part whose place changes (a receipt of the fields of before moves above the text, and back
  // on «Change») keeps its state, what was written in it and the focus.
  const blocks = parts.map(draw)
  if (failed) {
    blocks.push(
      <Note
        key="error"
        tone="error"
        title={message.error}
        actions={
          again ? (
            <Button variant="outline" onClick={again}>
              {words.retry}
            </Button>
          ) : undefined
        }
      />,
    )
  }
  return (
    <Message
      from="assistant"
      name={assistantName}
      time={done ? message.time : undefined}
      copyText={copyText === '' ? undefined : copyText}
      onRetry={done && last ? again : undefined}
      vote={message.vote}
      animated={animated}
      onVote={done && on.onVote ? (vote) => on.onVote?.(message, vote) : undefined}
    >
      {blocks}
    </Message>
  )
})

/** The part of a thread with an id. */
function partIn(root: HTMLElement | null, id: string): HTMLElement | undefined {
  return Array.from(root?.querySelectorAll<HTMLElement>('[data-chat-part]') ?? []).find((element) => element.dataset.chatPart === id)
}

/** Which of the waiting requests are out of the view of the thread, in their order. */
function useOutOfView(root: React.RefObject<HTMLElement | null>, pending: readonly PendingRequest[]): readonly string[] {
  const [out, setOut] = React.useState<readonly string[]>([])
  const key = JSON.stringify(pending.map((request) => request.id))
  React.useEffect(() => {
    const ids = JSON.parse(key) as string[]
    const thread = root.current?.querySelector('[data-slot="conversation-thread"]')
    if (ids.length === 0 || !thread || typeof IntersectionObserver !== 'function') {
      setOut((before) => (before.length === 0 ? before : []))
      return
    }
    const places = new Map<Element, string>()
    const hidden = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = places.get(entry.target)!
          if (entry.isIntersecting) hidden.delete(id)
          else hidden.add(id)
        }
        setOut(ids.filter((id) => hidden.has(id)))
      },
      // A sliver of a card at the edge is not a request the person sees.
      { root: thread, rootMargin: '-24px 0px' },
    )
    for (const id of ids) {
      const element = partIn(root.current, id)
      if (!element) continue
      places.set(element, id)
      observer.observe(element)
    }
    return () => observer.disconnect()
  }, [key, root])
  return out
}

/** A whole chat with an assistant: ordered turn `parts` and app `cards` (`defineChatCard`), `Reasoning` / `ChainOfThought`, `AgentTrail`, `ToolCall`, `Inquiry`, `PermissionRequest`, Markdown `plugins` (`generativePlugin`, `diagramPlugin` / `createDiagramPlugin`, `mermaidPlugin`), live steering and the field. */
function Chat({
  messages,
  onSend,
  busy = false,
  onStop,
  steer,
  onQueue,
  onSteer,
  onRemoveSteer,
  cards,
  onCardError,
  onAnswerInquiry,
  onSkipInquiry,
  onChangeInquiry,
  onAllowPermission,
  onDenyPermission,
  onRenewPermission,
  onFollowUpPermission,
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
  attachments,
  documents,
  plugins,
  animated,
  ref,
  className,
}: ChatProps) {
  const allWords = useWords()
  const words = allWords.chat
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

  const last = messages[messages.length - 1]
  const on = useStableHandlers({
    onCardError,
    onAnswerInquiry,
    onSkipInquiry,
    onChangeInquiry,
    onAllowPermission,
    onDenyPermission,
    onRenewPermission,
    onFollowUpPermission,
    onChangePermission,
    onApproveTrailStep,
    onDeclineTrailStep,
    onRetry,
    onVote,
  })

  // What waits for the person. A request that expires stops waiting by itself: the clock wakes at the next one.
  const [wake, setWake] = React.useState<number | null>(null)
  const now = useClock(wake)
  const pending = React.useMemo(() => pendingRequests(messages, { now, cards }), [messages, now, cards])
  const nextExpiry = pending.reduce<number | null>((next, { expiresAt }) => (expiresAt !== undefined && (next === null || expiresAt < next) ? expiresAt : next), null)
  React.useEffect(() => setWake(nextExpiry), [nextExpiry])
  const waitingIn = new Set(pending.map((request) => request.messageId))

  // One region outside the log says what happens to the requests; what comes together is one sentence.
  const [spoken, setSpoken] = React.useState('')
  const queue = React.useRef<string[]>([])
  const saying = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const announce = React.useCallback((sentence: string) => {
    queue.current.push(sentence)
    saying.current ??= setTimeout(() => {
      const sentences = queue.current.join(' ')
      queue.current = []
      saying.current = null
      setSpoken((before) => nextSpoken(before, sentences))
    })
  }, [])
  React.useEffect(
    () => () => {
      if (saying.current !== null) clearTimeout(saying.current)
      saying.current = null
    },
    [],
  )
  const met = React.useRef<Set<string> | null>(null)
  React.useEffect(() => {
    const first = met.current === null
    const known = (met.current ??= new Set())
    const fresh = pending.filter((request) => !known.has(request.id) && !(request.expiresAt !== undefined && request.expiresAt <= Date.now()))
    for (const request of fresh) known.add(request.id)
    // A conversation opened with something waiting says it where it is, and with the button over the thread.
    if (!first && fresh.length > 0) announce(words.needsAnswer(fresh.map((request) => request.label)))
  }, [pending, announce, words])

  const rootRef = React.useRef<HTMLDivElement>(null)
  const reveal = React.useCallback((id: string, options?: { focus?: boolean | undefined }) => {
    const element = partIn(rootRef.current, id)
    if (!element) return false
    conversation.current?.reveal(element)
    if (options?.focus) (element.matches('[tabindex]') ? element : element.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true })
    return true
  }, [])
  React.useImperativeHandle(ref, () => ({ reveal }), [reveal])
  const showPart = React.useCallback((id: string) => void reveal(id, { focus: true }), [reveal])
  const out = useOutOfView(rootRef, pending)
  const shownLast = React.useRef<string | null>(null)
  const showWaiting = () => {
    // The next one after the last shown, so with several each has its turn.
    const from = pending.findIndex((request) => request.id === shownLast.current)
    const next = pending.slice(from + 1).find((request) => out.includes(request.id))?.id ?? out[0]
    if (next === undefined) return
    shownLast.current = next
    reveal(next, { focus: true })
  }

  return (
    <ChatDocuments options={documents}>
    <div
      ref={rootRef}
      data-slot="chat"
      data-animated={motionAllowed ? '' : undefined}
      data-entering={motionAllowed && shown ? '' : undefined}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col gap-3', className)}
    >
      <Conversation
        ref={conversation}
        label={label}
        // While the last turn waits for the person nothing is being written, whatever the app's request is doing.
        busy={busy && !(last && waitingIn.has(last.id))}
        empty={empty}
        waiting={out.length}
        onShowWaiting={showWaiting}
        animated={animated}
      >
        {messages.map((message) => (
          <Turn
            key={message.id}
            message={message}
            writing={busy && message === last}
            waiting={waitingIn.has(message.id)}
            last={message === last}
            on={on}
            announce={announce}
            onShowPart={showPart}
            cards={cards}
            plugins={plugins}
            assistantName={assistantName}
            animated={animated}
          />
        ))}
      </Conversation>
      <span data-slot="chat-sr" role="status" className="sr-only">
        {spoken}
      </span>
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
          attachments={attachments?.map((attachment, i) => <ChatAttachmentButton key={i} attachment={attachment} />)}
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
    </ChatDocuments>
  )
}

export { Chat }
