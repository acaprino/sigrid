// One answer for one press, for the parts that ask a person to decide (`PermissionRequest`, `Inquiry`, the gates of
// `AgentTrail`). The lock closes at the press, before React draws, so a second press in the same instant does nothing.
// - A handler that returns a promise holds the lock until it settles. A `{ problem }` is shown and the answer can be
//   given again. A promise that ends with nothing said leaves the question as it was.
// - A failure after a yes is uncertain: the work may have been done, so the question stays locked until the app writes
//   how it went. After any other press nothing was started, so the press can be repeated.
// - A handler that returns nothing holds the lock for the time of a double press. After that the app's own `busy` rules.
// A question that is settled (or asked again) drops what was still in flight: a late result says nothing.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useInteractionBridge } from './interaction'

/** What the one who receives an answer can say back: nothing, or a problem the person can solve, in words. */
export type AnswerResult = void | {
  readonly problem: string
  /** Corrections by field ID, shown beside the corresponding controls. */
  readonly fields?: Readonly<Record<string, string>> | undefined
}

/** A handler of an answer. It may return anything, as an event handler does; a promise is waited for. */
export type AnswerHandler<Args extends unknown[]> = ((...args: Args) => void) | ((...args: Args) => PromiseLike<AnswerResult>)

/** How long a second press counts as part of the same one, in ms. As `ConfirmButton`. */
const SAME_PRESS_MS = 400

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && typeof (value as { then?: unknown }).then === 'function'

const problemOf = (value: unknown) => {
  const problem = typeof value === 'object' && value !== null ? (value as { problem?: unknown }).problem : undefined
  if (typeof problem !== 'string' || problem === '') return null
  const fields = (value as { fields?: unknown }).fields
  if (!fields || typeof fields !== 'object') return { text: problem }
  const entries = Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  return { text: problem, fields: Object.fromEntries(entries) }
}

export type DecisionState<Kind extends string> = {
  /** The press being sent. */
  pending: Kind | null
  /** What went wrong with the last press; an empty `text` is a failure the app did not explain. */
  problem: { kind: Kind; text: string; fields?: Readonly<Record<string, string>> | undefined } | null
  /** A yes whose outcome is not known. */
  uncertain: boolean
}

const IDLE = { pending: null, problem: null, uncertain: false } as const

/** `epoch` changes when the question is settled or asked again. `commits` says which presses may have done something. */
export function useDecision<Kind extends string>(epoch: unknown, commits: (kind: Kind) => boolean) {
  const bridge = useInteractionBridge()
  const [state, setState] = useState<DecisionState<Kind>>(IDLE)
  const lock = useRef<{ token: number; until: number }>({ token: 0, until: 0 })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const last = useRef(epoch)
  useLayoutEffect(() => {
    if (last.current === epoch) return
    last.current = epoch
    lock.current = { token: lock.current.token + 1, until: 0 }
    setState(IDLE)
  }, [epoch])

  const run = useCallback(
    (kind: Kind, call: () => unknown): boolean => {
      if (Date.now() < lock.current.until) return false
      const token = lock.current.token + 1
      lock.current = { token, until: Infinity }
      const settle = (next: DecisionState<Kind>, until: number) => {
        if (!mounted.current || lock.current.token !== token) return
        lock.current.until = until
        setState(next)
      }
      const failed = (error: unknown) => {
        bridge?.emit({ kind: 'reject', source: 'program', tone: 'reject', error })
        if (commits(kind)) settle({ pending: null, problem: null, uncertain: true }, Infinity)
        else settle({ pending: null, problem: { kind, text: '' }, uncertain: false }, 0)
      }
      let result: unknown
      try {
        result = call()
      } catch (error) {
        failed(error)
        // As any event handler that throws: the page's own reporting still hears of it.
        throw error
      }
      if (!isPromiseLike(result)) {
        settle(IDLE, Date.now() + SAME_PRESS_MS)
        return true
      }
      setState({ pending: kind, problem: null, uncertain: false })
      result.then((value) => {
        const problem = problemOf(value)
        settle(problem === null ? IDLE : { pending: null, problem: { kind, ...problem }, uncertain: false }, 0)
      }, failed)
      return true
    },
    [bridge, commits],
  )
  return { ...state, run }
}
