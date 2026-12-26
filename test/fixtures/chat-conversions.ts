// The three conversions of `docs/ai-documents.md`, as an app would write them: the same turn from AI SDK's UI message,
// from AG-UI's message and interrupt, and from plain JSON. The shapes are the ones their documentation gives and are
// written out here, so Sigrid depends on neither.
import type { ChatPart, ChatPermission } from '../../src/assemblies'

export type Quote = { supplier: string; amount: number }
export const isQuote = (value: unknown): value is Quote =>
  typeof value === 'object' && value !== null && typeof (value as Quote).supplier === 'string' && typeof (value as Quote).amount === 'number'

type Asked = Pick<ChatPermission, 'title' | 'items'>
/** The words of a request are the app's, written from the checked values of the tool. */
const askToPay = ({ supplier, amount }: Quote): Asked => ({
  title: `Pay ${supplier}`,
  items: [{ id: 'amount', label: 'Payment', facts: [{ name: 'Amount', value: `€ ${amount}` }] }],
})

// ── AI SDK 7 ────────────────────────────────────────────────────────────────────────────────────────────────────────
type SdkApproval = { id: string; approved?: boolean; reason?: string; isAutomatic?: boolean }
export type SdkPart =
  | { type: 'text'; text: string }
  | {
      type: 'tool-pay'
      toolCallId: string
      state: 'input-streaming' | 'input-available' | 'approval-requested' | 'approval-responded' | 'output-available' | 'output-error' | 'output-denied'
      input?: unknown
      preliminary?: boolean
      errorText?: string
      approval?: SdkApproval
    }

export function fromAiSdk(parts: readonly SdkPart[]): ChatPart[] {
  return parts.flatMap((part, index): ChatPart[] => {
    if (part.type === 'text') return [{ type: 'text', id: `text-${index}`, text: part.text }]
    // While the input arrives it is not whole: nothing is asked or drawn from it.
    if (part.state === 'input-streaming' || !isQuote(part.input)) return []
    const card: ChatPart = { type: 'card', id: part.toolCallId, card: 'quote', data: part.input }
    const { approval } = part
    if (!approval || approval.isAutomatic) return [card]
    return [{ type: 'permission', id: approval.id, ...askToPay(part.input), decision: sdkDecision(part.state, approval, part) }, card]
  })
}

function sdkDecision(state: string, approval: SdkApproval, part: { preliminary?: boolean; errorText?: string }): ChatPermission['decision'] {
  if (state === 'approval-requested') return null
  if (state === 'output-denied' || approval.approved === false) return { allowed: false, text: approval.reason ?? '' }
  if (state === 'output-error') return { allowed: true, text: '', status: 'failed', detail: part.errorText }
  if (state === 'output-available') return { allowed: true, text: '', status: part.preliminary ? 'running' : 'done' }
  return { allowed: true, text: '', status: 'queued' }
}

// ── AG-UI 1.0 ───────────────────────────────────────────────────────────────────────────────────────────────────────
export type AgUiMessage = { id: string; role: 'assistant'; content?: string; toolCalls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[] }
export type AgUiInterrupt = { id: string; reason: string; message?: string; toolCallId?: string; expiresAt?: string }

/** `answered` is what the app keeps of the interrupts already resolved: AG-UI sends only the open ones. */
export function fromAgUi(message: AgUiMessage, interrupts: readonly AgUiInterrupt[], answered: Readonly<Record<string, ChatPermission['decision']>> = {}): ChatPart[] {
  const parts: ChatPart[] = message.content ? [{ type: 'text', id: 'text-0', text: message.content }] : []
  for (const call of message.toolCalls ?? []) {
    let input: unknown
    try {
      input = JSON.parse(call.function.arguments)
    } catch {
      continue // The arguments are still arriving.
    }
    if (call.function.name !== 'pay' || !isQuote(input)) continue
    const asked = interrupts.find((interrupt) => interrupt.toolCallId === call.id)
    if (asked) {
      parts.push({
        type: 'permission',
        id: asked.id,
        ...askToPay(input),
        ...(asked.expiresAt ? { expiresAt: Date.parse(asked.expiresAt) } : null),
        decision: answered[asked.id] ?? null,
      })
    }
    parts.push({ type: 'card', id: call.id, card: 'quote', data: input })
  }
  return parts
}

// ── Plain JSON ──────────────────────────────────────────────────────────────────────────────────────────────────────
export type JsonBlock = { kind: 'text'; text: string } | { kind: 'pay'; id: string; quote: unknown; approval?: string }

export function fromJson(blocks: readonly JsonBlock[]): ChatPart[] {
  return blocks.flatMap((block, index): ChatPart[] => {
    if (block.kind === 'text') return [{ type: 'text', id: `text-${index}`, text: block.text }]
    if (!isQuote(block.quote)) return []
    const card: ChatPart = { type: 'card', id: block.id, card: 'quote', data: block.quote }
    return block.approval ? [{ type: 'permission', id: block.approval, ...askToPay(block.quote), decision: null }, card] : [card]
  })
}
