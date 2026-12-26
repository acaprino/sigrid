// What a `Chat` says to the requests it holds (`PermissionRequest`, `Inquiry`), so they behave as a part of its
// thread: which part of which message they are, and where what happens to them is said. Inside the log of a
// conversation a live region can be silenced (`aria-busy`) or read together with everything around it, so a request
// there keeps quiet (`aria-live="off"`) and speaks through the one region the chat keeps outside. On its own, a
// request has a region of its own.
import { createContext, useCallback, useContext, useState } from 'react'

export type RequestHost = {
  readonly messageId: string
  readonly partId: string
  readonly announce: (text: string) => void
}

export const RequestHostContext = createContext<RequestHost | null>(null)

/** What a live region says next: the same words twice are a change too, so they are read again. */
export const nextSpoken = (before: string, text: string) => (before === text ? `${text}\u00a0` : text)

/** The marks of a part a chat can bring into view; `awaiting` while it waits for the person. */
export function requestMarks(messageId: string, partId: string, awaiting: boolean) {
  return { 'data-chat-message': messageId, 'data-chat-part': partId, 'data-awaiting': awaiting ? '' : undefined } as const
}

/** The attributes a request puts on its card, what to say when something happens to it and the words of its own region. */
export function useRequestHost(awaiting: boolean) {
  const host = useContext(RequestHostContext)
  const [own, setOwn] = useState('')
  const announce = useCallback((text: string) => (host ? host.announce(text) : setOwn((before) => nextSpoken(before, text))), [host])
  return { announce, spoken: host ? null : own, marks: host ? ({ ...requestMarks(host.messageId, host.partId, awaiting), 'aria-live': 'off' } as const) : null }
}
