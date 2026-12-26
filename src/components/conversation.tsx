// The thread of a conversation with an assistant (or with a person): the column that scrolls. It stays at the last
// message while the reader is there, so an answer being written is followed, and it stops following as soon as the
// reader moves up, by however little; a button then leads back to the latest message. What is in it are the turns
// (`Message`), and what an assistant did on the way (`Reasoning`, `ToolCall`); the field under it is `PromptInput`.
// Screen readers meet the thread as a log: while an answer is being written (`busy`) the log waits, so the answer is
// read once, whole, and not word by word.
// Nothing moves by itself: no typing dots, no shimmer. That an answer is on its way is said by the stop button of
// `PromptInput` and by the row of `Reasoning`. Following the answer and going back to its end are done at once, never
// as a glide: a long way across the screen is not a movement of this toolkit. The button back, which the reader's own
// scroll brings up, enters as a hint does when motion is on.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { Icon } from "../icons"
import { useWords } from "../words"
import { useArrivalChildren, useEntrance, useMotionState } from "../internal/motion"
import { Button } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"

/**
 * The column of a conversation: the turns, and in `Chat` the field under them, keep to it, so their edges are the same
 * at any width. An app that puts the parts together itself has it in `Column width="page" pad="lg"`.
 */
export const CONVERSATION_COLUMN = "mx-auto w-full max-w-3xl px-4"

/**
 * The words of that column, for the turns inside the thread that scrolls. Their width and place come from the part
 * (`cqw`) and never from the thread, which a classic scrollbar makes narrower: the turns stand still when the bar comes
 * and line up with the field, the title and a pane of any width. In a narrow pane the bar takes the 16px at the end.
 * WebKit kept neither `scrollbar-gutter` nor a percentage of the thread in step with the bar.
 */
export const CONVERSATION_THREAD_COLUMN =
  "ms-[calc(max(0px,(100cqw_-_var(--container-3xl))/2)_+_--spacing(4))] w-[calc(min(100cqw,var(--container-3xl))_-_--spacing(8))]"

/** The thread scrolls down only. The system's own bars, drawn with forced colours, are 1px wider than the room above. */
export const CONVERSATION_SCROLL = "overflow-y-auto overscroll-held forced-colors:overflow-x-hidden"

/** How near the end, in px, the reader counts as back at the latest message. */
export const CONVERSATION_NEAR_PX = 48

/** Imperative handle for scrolling a `Conversation` back to its latest turn. */
export type ConversationHandle = {
  scrollToEnd: () => void
  reveal?: (id: string, options?: { focus?: boolean }) => boolean
}

export type ConversationProps = {
  /** Inline requests to reach from outside the reading viewport. */
  requests?: readonly RequestLink[]
  /** The name of the thread for screen readers («Chat with the assistant»). Absent: the toolkit's word. */
  label?: string | undefined
  /** An answer is being written: screen readers wait for its end, and read it once. */
  busy?: boolean | undefined
  /** What is shown in place of the thread while it has no message: a greeting, an `Empty`, a `Suggestions`. */
  empty?: React.ReactNode
  /** The button back to the latest message enters with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  ref?: React.Ref<ConversationHandle> | undefined
  className?: string | undefined
  /** The messages, oldest first: `Message`, `Reasoning`, `ToolCall`, a `Note` for a failure. */
  children?: React.ReactNode
}

/**
 * What a thread does about its end, for `Conversation` and for `VirtualConversation`: it follows the latest message
 * while the reader is at the end, stops as soon as the reader moves up, and says so (`away`), for the button back.
 * The thread is `scroller`; `content` is what grows inside it, watched for size.
 */
export function useStickToEnd(scroller: React.RefObject<HTMLDivElement | null>, content: React.RefObject<HTMLElement | null>) {
  // Whether the reader is at the end: a ref for the following (read while content grows), a state for the button.
  const atEnd = React.useRef(true)
  // Where the thread was last seen: a place further up than this is the reader's own move.
  const lastTop = React.useRef(0)
  const [away, setAway] = React.useState(false)

  const toEnd = React.useCallback(() => {
    const el = scroller.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    lastTop.current = el.scrollTop
  }, [scroller])
  const follow = React.useCallback(() => {
    if (atEnd.current) toEnd()
  }, [toEnd])

  // After every draw (a new message, a longer answer); and when what is in it changes size by itself (an image that
  // arrives, a reasoning that opens) or the thread itself does (the field under it grows, a phone's keyboard opens).
  React.useLayoutEffect(follow)
  React.useEffect(() => {
    if (typeof ResizeObserver !== "function") return
    const observer = new ResizeObserver(follow)
    if (content.current) observer.observe(content.current)
    if (scroller.current) observer.observe(scroller.current)
    return () => observer.disconnect()
  }, [follow, content, scroller])

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    // Any move up leaves the end, so a slow scroll is not pulled back by the next word of the answer; coming back
    // within reach of the end takes it up again. A thread that got shorter (a reasoning that closed) is moved up by
    // the browser while still at its very end: that is not the reader's move.
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight
    const up = el.scrollTop < lastTop.current
    lastTop.current = el.scrollTop
    if (up && gap > 1) atEnd.current = false
    else if (gap <= CONVERSATION_NEAR_PX) atEnd.current = true
    setAway(!atEnd.current)
  }

  /** The thread goes to the latest message, and follows the next ones again. */
  const end = React.useCallback(() => {
    atEnd.current = true
    setAway(false)
    toEnd()
  }, [toEnd])
  /** The reader is taken away from the end (to a message, to the start): the thread no longer follows. */
  const leave = React.useCallback(() => {
    atEnd.current = false
    setAway(true)
  }, [])
  /** The reader asks for the latest message: the end is taken up again and the focus goes to the thread. */
  const back = React.useCallback(() => {
    end()
    // The button goes: the focus it had goes to the thread it acted on.
    scroller.current?.focus()
  }, [end, scroller])
  return { away, onScroll, back, end, leave }
}

/** The button that leads back to the latest message, which the reader's own scroll brings up: it floats over the thread. */
export function ConversationLatest({ away, onBack, animated }: { away: boolean; onBack: () => void; animated?: boolean | undefined }) {
  const words = useWords().chat
  const enter = useEntrance<HTMLDivElement>(animated, (motion, el) => motion.enterTooltip(el), away)
  if (!away) return null
  return (
    <div ref={enter} data-slot="conversation-latest" className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <Tooltip label={words.latest} side="top" animated={animated}>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={words.latest}
          animated={animated}
          // A control that floats over the content: the raised fill and a small shadow, no border (R4). Its fill
          // stays the raised one under the pointer, or the thread would show through: the ink answers instead.
          className="pointer-events-auto bg-raised text-ink-soft shadow-sm hover:bg-raised hover:text-ink active:bg-raised"
          onClick={onBack}
        >
          <Icon name="moveDown" />
        </Button>
      </Tooltip>
    </div>
  )
}

type RequestLink = { id: string; label: string }

function requestElement(thread: HTMLElement, id: string) {
  // IDs are opaque and can contain quotes, punctuation or CSS metacharacters.
  const wrapper = Array.from(thread.querySelectorAll<HTMLElement>('[data-request-id]'))
    .find(el => el.dataset.requestId === id)
  return wrapper?.hasAttribute('tabindex') ? wrapper : wrapper?.querySelector<HTMLElement>(':scope > article')
}

/** Observe the heading edge, since an entire tall request can never fit in the viewport. */
function useRequests(thread: React.RefObject<HTMLDivElement | null>, content: React.RefObject<HTMLDivElement | null>,
  requests: readonly RequestLink[] | undefined, away: boolean, leave: () => void) {
  const [outside, setOutside] = React.useState<string[]>([])
  const last = React.useRef<string | null>(null)
  const reveal = React.useCallback((id: string, options?: { focus?: boolean }) => {
    const root = thread.current
    if (!root) return false
    const node = requestElement(root, id)
    if (!node) return false
    const shift = node.getBoundingClientRect().top - root.getBoundingClientRect().top
    const top = Math.max(0, root.scrollTop + shift - 8)
    if (top < root.scrollHeight - root.clientHeight - 1) leave()
    root.scrollTop = top
    if (options?.focus) node.focus({ preventScroll: true })
    return true
  }, [thread, leave])

  const seen = React.useRef(new Set<string>())
  React.useLayoutEffect(() => {
    const root = thread.current
    if (!root || !requests) return
    const links = requests.map(request => ({ ...request, node: requestElement(root, request.id) }))
    const tall = !away && links.find(({ id, node }) => !seen.current.has(id) && node && node.offsetHeight > root.clientHeight)
    seen.current = new Set(requests.map(r => r.id))
    if (tall) reveal(tall.id)
    if (!links.length) {
      setOutside(prev => prev.length ? [] : prev)
      last.current = null
      return
    }
    const measure = () => {
      const view = root.getBoundingClientRect()
      const hidden = links.filter(({ node }) => {
        if (!node) return false
        const rect = node.getBoundingClientRect()
        return rect.top < view.top - 1 || rect.top >= view.bottom - Math.min(32, rect.height)
      }).map(r => r.id)
      setOutside(prev => hidden.length === prev.length && hidden.every((id, i) => id === prev[i]) ? prev : hidden)
    }
    measure()
    root.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined
    observer?.observe(root)
    if (content.current) observer?.observe(content.current)
    for (const { node } of links) if (node) observer?.observe(node)
    return () => {
      root.removeEventListener('scroll', measure)
      observer?.disconnect()
    }
  }, [requests, thread, content, reveal, away])

  function next() {
    if (!requests) return
    const after = requests.findIndex(request => request.id === last.current) + 1
    const id = requests.slice(after).find(request => outside.includes(request.id))?.id ?? outside[0]
    if (id !== undefined && reveal(id, { focus: true })) last.current = id
  }
  return { reveal, next, hidden: outside.length }
}

/** The thread of a conversation: it follows the latest message while the reader is at the end. */
function Conversation({ requests, label, busy = false, empty, animated, ref, className, children }: ConversationProps) {
  const words = useWords().chat
  const { allowed, motion } = useMotionState(animated)
  const scroller = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  useArrivalChildren(content, motion, "turn")
  const { away, onScroll, back, end, leave } = useStickToEnd(scroller, content)
  const { next, reveal, hidden } = useRequests(scroller, content, requests, away, leave)
  React.useImperativeHandle(ref, () => ({ scrollToEnd: end, reveal }), [end, reveal])
  // A condition that came out false is not a message: `{turns.map(…)}{busy ? … : null}` with no turn is empty.
  const none = React.Children.toArray(children).length === 0
  return (
    <div data-slot="conversation" data-animated={allowed ? "" : undefined} className={cn("@container/conversation relative flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div
        ref={scroller}
        data-slot="conversation-thread"
        role="log"
        aria-label={label ?? words.conversation}
        aria-busy={busy || undefined}
        tabIndex={0}
        onScroll={onScroll}
        className={cn("relative min-h-0 flex-1", CONVERSATION_SCROLL, FOCUS_RING_INSET)}
      >
        {/* Proximity: the parts of one answer (its reasoning, its tools, its words) stand 12px apart, and a turn of the
            person stands 24px from what comes before and after it, so a turn is told by its room before it is read. */}
        <div ref={content} data-slot="conversation-content" className={cn(CONVERSATION_THREAD_COLUMN, "flex flex-col gap-3 py-4 [&>[data-from=user]:not(:first-child)]:mt-3 [&>[data-from=user]+*]:mt-3")}>
          {none && !isEmptyNode(empty) ? empty : children}
        </div>
      </div>
      {hidden > 0 && requests && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center">
          <Button data-slot="conversation-pending" size="sm" variant="ghost" animated={animated} onClick={next}
            className="pointer-events-auto max-w-full rounded-full bg-raised shadow-sm hover:bg-raised">
            {words.pending(requests.length)}
          </Button>
        </div>
      )}
      <ConversationLatest away={away} onBack={back} animated={animated} />
    </div>
  )
}

export { Conversation }
