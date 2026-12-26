// The app owns the data. A message has one ordered representation regardless of how it arrived.
import type { ComponentType } from 'react'
import type { ThoughtStep } from '../components/reasoning'
import type { TrailStep } from './agent-trail'
import type { ChatMessage, ChatInquiry, ChatPermission, ChatSteerNote, ChatTool } from './chat'

export type ChatCardPart = {
  type: 'card'
  id: string
  card: string
  data: unknown
  waiting?: boolean
}

export type ChatPart =
  | { type: 'text'; id: string; text: string }
  | { type: 'reasoning'; id: string; text: string; seconds?: number }
  | { type: 'steps'; id: string; steps: readonly ThoughtStep[]; seconds?: number }
  | { type: 'trail'; id: string; steps: readonly TrailStep[] }
  | ({ type: 'tool' } & ChatTool)
  | ({ type: 'steer' } & ChatSteerNote)
  | ({ type: 'inquiry' } & ChatInquiry)
  | ({ type: 'permission' } & ChatPermission)
  | ChatCardPart

export type ChatCardProps<Data> = {
  id: string
  data: Data
  message: ChatMessage
  writing: boolean
  animated?: boolean
}

export type ChatCardDefinition<Data = unknown> = {
  label: string
  component: ComponentType<ChatCardProps<Data>>
  copyText?: (data: Data) => string
}
export type ChatCards = Readonly<Record<string, ChatCardDefinition>>

/** Check the app's two consumers against the same payload before storing unlike cards together. */
export function defineChatCard<Data>(definition: ChatCardDefinition<Data>): ChatCardDefinition {
  return definition as ChatCardDefinition
}

export function registered(cards: ChatCards | undefined, name: string) {
  return cards && Object.prototype.hasOwnProperty.call(cards, name) ? cards[name] : undefined
}

/** Preserve the published order for turns without explicit parts, including the place of receipts. */
export function partsOf(message: ChatMessage): readonly ChatPart[] {
  if (message.parts) return message.parts
  const parts: ChatPart[] = []
  const text = { type: 'text', id: 'text', text: message.text } as const
  if (message.from === 'user') return [text]
  const seconds = message.reasoningSeconds
  if (message.reasoning !== undefined) parts.push({ type: 'reasoning', id: 'reasoning', text: message.reasoning, seconds })
  if (message.thoughtSteps?.length) parts.push({ type: 'steps', id: 'steps', steps: message.thoughtSteps, seconds })
  if (message.trail?.length) parts.push({ type: 'trail', id: 'trail', steps: message.trail })
  for (const tool of message.tools ?? []) parts.push({ ...tool, type: 'tool' })
  const waiting: ChatPart[] = []
  for (const ask of message.permissions ?? []) (ask.decision ? parts : waiting).push({ ...ask, type: 'permission' })
  for (const ask of message.inquiries ?? []) (ask.decision ? parts : waiting).push({ ...ask, type: 'inquiry' })
  for (const note of message.steers ?? []) parts.push({ ...note, type: 'steer' })
  if (message.text) parts.push(text)
  return parts.concat(waiting)
}

export function copyOf(message: ChatMessage, cards?: ChatCards) {
  if (message.text || !message.parts) return message.text
  const lines: string[] = []
  for (const part of message.parts) {
    if (part.type === 'text' && part.text) lines.push(part.text)
    if (part.type === 'card') {
      try {
        const line = registered(cards, part.card)?.copyText?.(part.data)
        if (typeof line === 'string' && line) lines.push(line)
      } catch {
        // A faulty formatter contributes nothing. Never substitute the raw data.
      }
    }
  }
  return lines.join('\n\n')
}

export type PendingRequest = {
  id: string
  messageId: string
  type: 'permission' | 'inquiry' | 'card' | 'trail'
  label: string
  expiresAt?: number
}

/** Requests in reading order. An approval linked from a step is counted only where it can be answered. */
export function pendingRequests(messages: readonly ChatMessage[], { now, cards }: { now: number; cards?: ChatCards }): readonly PendingRequest[] {
  const pending: PendingRequest[] = []
  for (const message of messages) {
    const messageId = message.id
    for (const part of partsOf(message)) {
      const { id, type } = part
      if (part.type === 'card' && part.waiting) {
        pending.push({ id, type: 'card', messageId, label: registered(cards, part.card)?.label ?? part.card })
      }
      if (message.from === 'user') continue
      if (type === 'permission' && !part.decision && (part.expiresAt === undefined || part.expiresAt > now)) {
        pending.push({ id, type, messageId, label: part.title, expiresAt: part.expiresAt })
      } else if (type === 'inquiry' && !part.decision) {
        pending.push({ id, type, messageId, label: part.question })
      } else if (type === 'trail') {
        for (const step of part.steps) {
          if (step.state === 'waiting' && step.approvalId === undefined) {
            pending.push({ id: step.id, type, messageId, label: step.title })
          }
        }
      }
    }
  }
  return pending
}
