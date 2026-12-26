// Three host-side projections for a quote. These types describe the recorded subset after
// transport decoding. Look up cards and requests in validated application state by stable ID.
import type { ChatCardPart, ChatPart, ChatPermission } from '@acaprino/sigrid/assemblies'
import type { PermissionDecision } from '@acaprino/sigrid/components'

type Host = {
  quote: (id: string, revision: number) => ChatCardPart
  request: (id: string, toolCallId: string) => ChatPermission
  booking: (call: string) => ChatCardPart
  question: (id: string) => string
}

type Approval = { id: string; approved?: boolean; isAutomatic?: boolean; reason?: string }
type Tool = {
  type: 'tool-book' | 'dynamic-tool'
  toolCallId: string
  state: 'approval-requested' | 'approval-responded' | 'output-available' | 'output-error' | 'output-denied'
  approval?: Approval
  preliminary?: boolean
}
type SDKPart = Tool | { type: 'text' | 'reasoning'; text: string }
  | { type: 'data-quote'; id: string; data: { revision: number } }
  | { type: 'tool-ask'; toolCallId: string }

function decision(tool: Tool): PermissionDecision | undefined {
  const approval = tool.approval
  if (approval?.approved === false) return { allowed: false, text: approval.reason ?? 'Declined' }
  if (!approval?.approved) return
  const status = tool.state === 'output-error' ? 'failed' :
    tool.state === 'output-available' ? (tool.preliminary ? 'running' : 'done') : 'queued'
  return { allowed: true, status, text: 'Booking' }
}

function upsert(parts: ChatPart[], part: ChatPart) {
  const index = parts.findIndex(p => p.type === part.type && p.id === part.id)
  if (index < 0) parts.push(part)
  else parts[index] = part
}

export function fromSDK(parts: readonly SDKPart[], host: Host) {
  const result: ChatPart[] = []
  let text = 0
  for (const part of parts) {
    if (part.type === 'text' || part.type === 'reasoning') {
      result.push({ type: part.type, text: part.text, id: String(++text) })
    } else if (part.type === 'data-quote') {
      upsert(result, host.quote(part.id, part.data.revision))
    } else if (part.type === 'tool-ask') {
      result.push({ type: 'inquiry', id: part.toolCallId, question: host.question(part.toolCallId) })
    } else if ('toolCallId' in part) {
      const approval = part.approval
      if (approval && !approval.isAutomatic) {
        upsert(result, { type: 'permission', ...host.request(approval.id, part.toolCallId), decision: decision(part) })
      }
      upsert(result, host.booking(part.toolCallId))
    }
  }
  return result
}

// The host keeps interruptions alongside the event log after resume. This example accepts just
// the revision replacement it understands. A full AG-UI client applies JSON Patch before projection.
type Interrupt =
  | { type: 'input_required'; id: string }
  | { type: 'confirmation' | 'tool_call'; id: string; toolCallId: string; decision?: PermissionDecision }

type Event =
  | { type: 'TEXT_MESSAGE_CONTENT' | 'REASONING_MESSAGE_CONTENT'; messageId: string; delta: string }
  | { type: 'ACTIVITY_SNAPSHOT'; messageId: string; content: { revision: number } }
  | { type: 'ACTIVITY_DELTA'; messageId: string; patch: { op: 'replace'; path: '/revision'; value: number }[] }
  | { type: 'TOOL_CALL_START' | 'TOOL_CALL_RESULT'; toolCallId: string }
  | { type: 'RUN_FINISHED'; interrupts: Interrupt[] }

export function fromAGUI(events: readonly Event[], host: Host) {
  const result: ChatPart[] = []
  const text = new Map<string, string>()
  for (const event of events) {
    if ('delta' in event) {
      const type = event.type === 'TEXT_MESSAGE_CONTENT' ? 'text' : 'reasoning'
      const id = event.messageId
      const value = (text.get(id) ?? '') + event.delta
      text.set(id, value)
      upsert(result, { type, id, text: value })
    } else if (event.type === 'ACTIVITY_SNAPSHOT') {
      upsert(result, host.quote(event.messageId, event.content.revision))
    } else if (event.type === 'ACTIVITY_DELTA') {
      for (const patch of event.patch) upsert(result, host.quote(event.messageId, patch.value))
    } else if ('toolCallId' in event) {
      upsert(result, host.booking(event.toolCallId))
    } else {
      for (const ask of event.interrupts) {
        if (ask.type === 'input_required') {
          upsert(result, { type: 'inquiry', id: ask.id, question: host.question(ask.id) })
          continue
        }
        const request: ChatPart = { type: 'permission', ...host.request(ask.id, ask.toolCallId), decision: ask.decision }
        const at = result.findIndex(p => p.type === 'card' && p.id === ask.toolCallId)
        if (at < 0 || result.some(p => p.type === 'permission' && p.id === ask.id)) upsert(result, request)
        else result.splice(at, 0, request)
      }
    }
  }
  return result
}

// The app's own JSON schema already uses ChatPart. Parse and validate it on the trusted side.
export function fromJSON(turn: { parts: readonly ChatPart[] }) {
  return turn.parts
}
