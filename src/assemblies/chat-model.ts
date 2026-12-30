// The model of a `Chat`: what a turn holds, as data, and what can be read from it without drawing. A turn is an
// ordered list of parts (`parts`), and the order of the list is the order on the page. The fields a turn had before
// (`reasoning`, `tools`, `permissions`…) are read as parts too, in the order they always had (`partsOf`), so there is
// one way to draw. Pure functions: an app can call `pendingRequests` for a count in its menu or in another page.
import type * as React from 'react'
import type { InquiryProps } from '../components/inquiry'
import type { MessageVote } from '../components/message'
import type { PermissionRequestProps } from '../components/permission-request'
import type { ThoughtStep, ToolCallStatus } from '../components/reasoning'
import type { TrailStep } from './agent-trail'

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
  /** Unique in the conversation. */
  readonly id: string
  /** Show «Skip» when `onSkipInquiry` is supplied on `Chat`. */
  readonly skippable?: boolean | undefined
  /** Show «Change» on a settled answer when `onChangeInquiry` is supplied on `Chat`. */
  readonly changeable?: boolean | undefined
}

/** An inline permission or tool-approval request inside an assistant turn (`PermissionRequest`). */
export type ChatPermission = Omit<PermissionRequestProps, 'onAllow' | 'onDeny' | 'onChange' | 'onRenew' | 'onFollowUp' | 'animated'> & {
  /** Unique in the conversation. */
  readonly id: string
  /** Show «Change» on a settled decision when `onChangePermission` is supplied on `Chat`. */
  readonly changeable?: boolean | undefined
}

/** A component of the app inside a turn, drawn by the entry of `Chat.cards` it names. */
export type ChatCardPart = {
  readonly type: 'card'
  /** Unique in the conversation: with the same id the card keeps its focus and its state while its data changes. */
  readonly id: string
  /** The name it has in `Chat.cards`. */
  readonly card: string
  /** The app's own data. Never what a model wrote: check it first. */
  readonly data: unknown
  /** The turn waits for the person to use this card. */
  readonly waiting?: boolean | undefined
}

/** A local file or a lazy attachment held by the app. */
export type ChatAttachment = File | {
  readonly name: string
  readonly type?: string
  /** Resolve the exact attachment using the app's own authorisation, only when opened. */
  readonly load: (signal: AbortSignal) => Promise<Blob>
}

/** One part of a turn. Parts are drawn in the order of their list and stay where they are once answered. */
export type ChatPart =
  | { readonly type: 'attachment'; readonly id: string; readonly attachment: ChatAttachment }
  | { readonly type: 'text'; readonly id: string; readonly text: string }
  | { readonly type: 'reasoning'; readonly id: string; readonly text: string; readonly seconds?: number | undefined }
  | { readonly type: 'steps'; readonly id: string; readonly steps: readonly ThoughtStep[]; readonly seconds?: number | undefined }
  | { readonly type: 'trail'; readonly id: string; readonly steps: readonly TrailStep[] }
  | ({ readonly type: 'tool' } & ChatTool)
  | ({ readonly type: 'steer' } & ChatSteerNote)
  | ({ readonly type: 'inquiry' } & ChatInquiry)
  | ({ readonly type: 'permission' } & ChatPermission)
  | ChatCardPart

/** One turn of a chat, as data. Replace the object when something in it changes: a turn is drawn again only then. */
export type ChatMessage = {
  id: string
  from: 'user' | 'assistant'
  /** Files shown after the turn. Use attachment parts instead to position them between other parts. */
  attachments?: readonly ChatAttachment[]
  /**
   * The text: Markdown in an answer, as written in a user's message. Empty while an answer has not started. With
   * `parts` it is not drawn: it is the turn in words alone, for Copy (empty: the texts of the parts and the cards).
   */
  text: string
  /**
   * What the turn holds, in the order it is shown: text, cards of the app, questions, approvals. With it, `reasoning`,
   * `thoughtSteps`, `trail`, `tools`, `steers`, `inquiries` and `permissions` are not read.
   */
  parts?: readonly ChatPart[] | undefined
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

/** What a card of the app is given. It calls the app's own functions, from a context or a store. */
export type ChatCardProps<Data> = {
  id: string
  data: Data
  message: ChatMessage
  /** The turn is still being written. */
  writing: boolean
  animated?: boolean | undefined
}

/** An entry of `Chat.cards`, as `defineChatCard` gives it. */
export type ChatCardDefinition = {
  /** The name of the card for screen readers and for the notices («Quote»). */
  readonly label: string
  readonly component: React.ComponentType<ChatCardProps<unknown>>
  readonly copyText?: ((data: unknown) => string) | undefined
}

/** The app's cards by name: a constant, made once outside the render. */
export type ChatCards = Readonly<Record<string, ChatCardDefinition>>

/** Registers a component of the app as a card a turn can hold. `copyText` is what Copy takes of it; absent, nothing. */
export function defineChatCard<Data>(card: {
  label: string
  component: React.ComponentType<ChatCardProps<Data>>
  copyText?: ((data: Data) => string) | undefined
}): ChatCardDefinition {
  // The one place where the type of the data is let go: a card's `data` travels through the messages as `unknown`.
  return card as unknown as ChatCardDefinition
}

/** The parts of a turn, in the order they are drawn. */
export function partsOf(message: ChatMessage): readonly ChatPart[] {
  const files = message.attachments?.map((attachment, i): ChatPart => ({ type: 'attachment', id: 'file-' + i, attachment }))
  if (message.parts) return files?.length ? [...message.parts, ...files] : message.parts
  const text = message.text === '' ? [] : [{ type: 'text', id: 'text', text: message.text } as const]
  if (message.from === 'user') return [...text, ...(files ?? [])]
  const permissions = (message.permissions ?? []).map((item): ChatPart => ({ ...item, type: 'permission' }))
  const inquiries = (message.inquiries ?? []).map((item): ChatPart => ({ ...item, type: 'inquiry' }))
  const settled = (part: ChatPart) => (part.type === 'permission' || part.type === 'inquiry') && Boolean(part.decision)
  const open = (part: ChatPart) => !settled(part)
  return [
    ...(message.reasoning === undefined ? [] : [{ type: 'reasoning', id: 'reasoning', text: message.reasoning, seconds: message.reasoningSeconds } as const]),
    ...(message.thoughtSteps?.length ? [{ type: 'steps', id: 'steps', steps: message.thoughtSteps, seconds: message.reasoningSeconds } as const] : []),
    ...(message.trail?.length ? [{ type: 'trail', id: 'trail', steps: message.trail } as const] : []),
    ...(message.tools ?? []).map((tool) => ({ ...tool, type: 'tool' }) as const),
    ...permissions.filter(settled),
    ...inquiries.filter(settled),
    ...(message.steers ?? []).map((note) => ({ ...note, type: 'steer' }) as const),
    ...text,
    ...(files ?? []),
    ...permissions.filter(open),
    ...inquiries.filter(open),
  ]
}

/** Something in the conversation that waits for the person. */
export type PendingRequest = {
  id: string
  messageId: string
  type: 'permission' | 'inquiry' | 'card' | 'trail'
  /** What it asks, or the name of the card. */
  label: string
  expiresAt?: number | undefined
}

/** What waits for the person in one turn at `now`. `asked` holds the permissions of the whole conversation. */
function pendingIn(message: ChatMessage, now: number, cards: ChatCards | undefined, asked: ReadonlySet<string>): PendingRequest[] {
  // Called for the whole conversation at every word of an answer: most turns hold nothing that can wait.
  const parts = message.parts ?? (message.permissions?.length || message.inquiries?.length || message.trail?.length ? partsOf(message) : [])
  const pending: PendingRequest[] = []
  for (const part of parts) {
    if (part.type === 'permission' && !part.decision) {
      if (part.expiresAt !== undefined && part.expiresAt <= now) continue
      pending.push({ id: part.id, messageId: message.id, type: 'permission', label: part.title, expiresAt: part.expiresAt })
    } else if (part.type === 'inquiry' && !part.decision) {
      pending.push({ id: part.id, messageId: message.id, type: 'inquiry', label: part.question })
    } else if (part.type === 'card' && part.waiting) {
      pending.push({ id: part.id, messageId: message.id, type: 'card', label: cardOf(cards, part.card)?.label ?? part.card })
    } else if (part.type === 'trail') {
      for (const step of part.steps) {
        // A step that points to a request of the conversation is that request, counted there.
        if (step.state !== 'waiting' || (step.approvalId !== undefined && asked.has(step.approvalId))) continue
        pending.push({ id: step.id, messageId: message.id, type: 'trail', label: step.title })
      }
    }
  }
  return pending
}

const askedIn = (messages: readonly ChatMessage[]): Set<string> => {
  const ids = new Set<string>()
  for (const message of messages) {
    for (const item of message.parts?.filter((part) => part.type === 'permission') ?? message.permissions ?? []) ids.add(item.id)
  }
  return ids
}

/**
 * What waits for the person in a conversation, from the oldest. Requests that have expired at `now` are left out.
 * `cards` gives the cards their names.
 */
export function pendingRequests(messages: readonly ChatMessage[], options: { now: number; cards?: ChatCards | undefined }): readonly PendingRequest[] {
  const asked = askedIn(messages)
  return messages.flatMap((message) => pendingIn(message, options.now, options.cards, asked))
}

/** The card registered under a name; a name that only every object has («constructor») is none. */
export function cardOf(cards: ChatCards | undefined, name: string): ChatCardDefinition | undefined {
  return cards && Object.prototype.hasOwnProperty.call(cards, name) ? cards[name] : undefined
}

/** What Copy takes of an answer: its `text`, or with `parts` and no text the words of its texts and of its cards. */
export function copyTextOf(message: ChatMessage, cards: ChatCards | undefined): string {
  if (message.text !== '' || !message.parts) return message.text
  const words = message.parts.map((part) => {
    if (part.type === 'text') return part.text
    if (part.type !== 'card') return ''
    try {
      return cardOf(cards, part.card)?.copyText?.(part.data) ?? ''
    } catch {
      // A card that cannot say itself in words stays out of the copy; the rest of the answer is still copied.
      return ''
    }
  })
  return words.map((text) => text.trim()).filter(Boolean).join('\n\n')
}

/** Whether something in a turn was approved: asking again for the whole answer could do it twice. */
export function hasApproval(message: ChatMessage): boolean {
  // The fields of before never held «Try again» back for this, and an app that has them decides by itself.
  if (!message.parts) return false
  return message.parts.some(
    (part) =>
      (part.type === 'permission' && part.decision?.allowed === true) ||
      (part.type === 'trail' && part.steps.some((step) => step.gate && (step.state === 'running' || step.state === 'done' || step.state === 'failed'))),
  )
}
