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
// let the person queue the next turn or redirect the active turn in flight.
import * as React from 'react'
import { Icon } from '../icons'
import { useMotionAllowed } from '../internal/motion'
import type { MarkdownPlugin } from '../internal/markdown'
import { RESPONSE_CHIP_LIMIT, type ResponseSteer } from '../internal/response-stream-model'
import { cn, isEmptyNode } from '../lib/utils'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import { Conversation } from '../components/conversation'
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
export type ChatPermission = Omit<PermissionRequestProps, 'onAllow' | 'onDeny' | 'onChange'> & {
  readonly id: string
  /** Show «Change» on a settled decision when `onChangePermission` is supplied on `Chat`. */
  readonly changeable?: boolean | undefined
}

/** One turn of a chat, as data. */
export type ChatMessage = {
  id: string
  from: 'user' | 'assistant'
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

export type ChatProps = {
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
  onAnswerInquiry?: ((message: ChatMessage, inquiry: ChatInquiry, answer: InquiryAnswer) => void) | undefined
  /** Called when the person skips a `skippable` inline `Inquiry`. */
  onSkipInquiry?: ((message: ChatMessage, inquiry: ChatInquiry) => void) | undefined
  /** Called when the person presses «Change» on a settled `changeable` `Inquiry`. */
  onChangeInquiry?: ((message: ChatMessage, inquiry: ChatInquiry) => void) | undefined
  /** Called when the person allows an inline `PermissionRequest`. */
  onAllowPermission?: ((message: ChatMessage, permission: ChatPermission, scope: string | undefined) => void) | undefined
  /** Called when the person denies an inline `PermissionRequest`. */
  onDenyPermission?: ((message: ChatMessage, permission: ChatPermission, scope: string | undefined) => void) | undefined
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

/** A whole chat with an assistant: the thread, thinking/CoT, tool calls, HIL inquiries, live steering and the field. */
function Chat({
  messages,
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
  const words = allWords.chat
  const motionAllowed = useMotionAllowed(animated)
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => setShown(true), [])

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

  const last = messages[messages.length - 1]
  return (
    <div
      data-slot="chat"
      data-animated={motionAllowed ? '' : undefined}
      data-entering={motionAllowed && shown ? '' : undefined}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col gap-3', className)}
    >
      <Conversation label={label} busy={busy} empty={empty} animated={animated}>
        {messages.map((message) => {
          if (message.from === 'user') {
            return (
              <Message key={message.id} from="user" time={message.time} animated={animated}>
                {message.text}
              </Message>
            )
          }
          const writing = busy && message === last
          const failed = message.error !== undefined
          const waitingOnHuman =
            (message.inquiries ?? []).some((item) => !item.decision) ||
            (message.permissions ?? []).some((item) => !item.decision) ||
            (message.trail ?? []).some((step) => step.state === 'waiting')
          const done = !writing && !failed && !waitingOnHuman
          const hasThoughtSteps = message.thoughtSteps !== undefined && message.thoughtSteps.length > 0
          return (
            <Message
              key={message.id}
              from="assistant"
              name={assistantName}
              time={done ? message.time : undefined}
              copyText={done && message.text !== '' ? message.text : undefined}
              onRetry={done && message === last && onRetry ? () => onRetry(message) : undefined}
              vote={message.vote}
              animated={animated}
              onVote={done && onVote ? (vote) => onVote(message, vote) : undefined}
            >
              {message.reasoning === undefined ? null : (
                <Reasoning busy={writing && !waitingOnHuman && !hasThoughtSteps && message.text === ''} seconds={message.reasoningSeconds} animated={animated}>
                  {message.reasoning}
                </Reasoning>
              )}
              {hasThoughtSteps ? (
                <ChainOfThought
                  steps={message.thoughtSteps!}
                  busy={writing && !waitingOnHuman && message.text === ''}
                  seconds={message.reasoningSeconds}
                  animated={animated}
                />
              ) : null}
              {message.trail && message.trail.length > 0 ? (
                <AgentTrail
                  variant="plain"
                  steps={message.trail}
                  animated={animated}
                  onApprove={onApproveTrailStep ? (step) => onApproveTrailStep(message, step) : undefined}
                  onDecline={onDeclineTrailStep ? (step) => onDeclineTrailStep(message, step) : undefined}
                />
              ) : null}
              {(message.tools ?? []).map((tool) => (
                <ToolCall key={tool.id} name={tool.name} status={tool.status} summary={tool.summary} input={tool.input} output={tool.output} animated={animated} />
              ))}
              {(message.steers ?? []).map((note) => {
                const steerLabel = allWords.responseStream.steered(note.text)
                return (
                  <div
                    key={note.id}
                    data-slot="response-stream-bend"
                    role="separator"
                    aria-label={allWords.responseStream.bendLabel(note.text)}
                    className="flex min-w-0 items-center gap-2 text-2xs text-ink-mute"
                  >
                    <Icon name="forward" aria-hidden="true" className="size-3.5 shrink-0 rtl:-scale-x-100" />
                    <span dir="auto" title={note.text} className="min-w-0 truncate">
                      {steerLabel}
                    </span>
                  </div>
                )
              })}
              {message.text === '' ? null : <MarkdownBlocks text={message.text} plugins={plugins} />}
              {(message.permissions ?? []).map(( { id: permissionId, changeable, ...permission } ) => (
                <PermissionRequest
                  key={permissionId}
                  {...permission}
                  onAllow={(scope) => onAllowPermission?.(message, { id: permissionId, changeable, ...permission }, scope)}
                  onDeny={(scope) => onDenyPermission?.(message, { id: permissionId, changeable, ...permission }, scope)}
                  onChange={
                    changeable && onChangePermission
                      ? () => onChangePermission(message, { id: permissionId, changeable, ...permission })
                      : undefined
                  }
                />
              ))}
              {(message.inquiries ?? []).map((inquiry) => {
                const { id: inquiryId, skippable, changeable, ...inquiryProps } = inquiry
                return (
                  <Inquiry
                    key={inquiryId}
                    {...inquiryProps}
                    animated={animated}
                    onSubmit={(answer) => onAnswerInquiry?.(message, inquiry, answer)}
                    onSkip={skippable && onSkipInquiry ? () => onSkipInquiry(message, inquiry) : undefined}
                    onChange={changeable && onChangeInquiry ? () => onChangeInquiry(message, inquiry) : undefined}
                  />
                )
              })}
              {failed ? (
                <Note
                  tone="error"
                  title={message.error}
                  actions={
                    onRetry ? (
                      <Button variant="outline" onClick={() => onRetry(message)}>
                        {words.retry}
                      </Button>
                    ) : undefined
                  }
                />
              ) : null}
            </Message>
          )
        })}
      </Conversation>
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
        onSubmit={onSend}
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
  )
}

export { Chat }
