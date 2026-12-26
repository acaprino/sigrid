// One lock for all answers to a single question. Only the host can settle the question.
import * as React from 'react'

export type AnswerResult = void | { problem: string; fields?: Record<string, string> }
export type AnswerHandler<Args extends unknown[]> =
  | ((...args: Args) => void)
  | ((...args: Args) => PromiseLike<AnswerResult>)

type State = { pending?: string; problem?: string; uncertain?: boolean }

function problemOf(value: unknown) {
  if (value && typeof value === 'object' && 'problem' in value && typeof value.problem === 'string') return value.problem
}

/** A decision supersedes its in-flight answer. A control on the receipt has its own lifetime. */
export function useDecision(settled: boolean, failure: string) {
  const [state, setState] = React.useState<State>({})
  const lock = React.useRef({ until: 0 })
  React.useLayoutEffect(() => {
    lock.current = { until: 0 }
    setState(previous => Object.keys(previous).length ? {} : previous)
    return () => { lock.current = { until: Infinity } }
  }, [settled])

  function submit(action: string, send: () => unknown, uncertainOnFailure?: string) {
    if (lock.current.until > Date.now()) return
    const attempt = lock.current = { until: Infinity }
    const finish = (result: State, delay = 0) => {
      if (attempt !== lock.current) return
      attempt.until = result.uncertain ? Infinity : Date.now() + delay
      setState(result)
    }
    const reject = () => finish(uncertainOnFailure ? { problem: uncertainOnFailure, uncertain: true } : { problem: failure })
    try {
      const result = send()
      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        if (attempt === lock.current) setState({ pending: action })
        void Promise.resolve(result).then(value => finish({ problem: problemOf(value) }), reject)
      } else {
        const problem = problemOf(result)
        finish({ problem }, problem ? 0 : 400)
      }
    } catch {
      reject()
    }
  }

  return { ...state, submit }
}

/** In Chat the live region sits outside the busy log. Standalone cards keep a local region. */
export const DecisionAnnouncements = React.createContext<((line: string) => void) | null>(null)

export function useDecisionAnnouncement(title: string, line?: string) {
  const announce = React.useContext(DecisionAnnouncements)
  const previous = React.useRef(line)
  const [local, setLocal] = React.useState('')
  React.useEffect(() => {
    if (line === previous.current) return
    previous.current = line
    if (line) (announce ?? setLocal)(title + ': ' + line)
    else setLocal('')
  }, [announce, title, line])
  return announce ? null : local
}

/** A turn with an unconfirmed approval cannot be regenerated, even past the local deadline. */
export const ApprovalGuard = React.createContext<((id: string, active: boolean) => void) | null>(null)
