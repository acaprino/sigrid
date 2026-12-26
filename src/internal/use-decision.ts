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
  const lock = React.useRef<{ until: number; action?: string }>({ until: 0 })
  React.useLayoutEffect(() => () => { lock.current = { until: Infinity } }, [])
  React.useLayoutEffect(() => {
    // A fresh decision wins over an answer. Renewal and lookup errors still matter on a receipt.
    if (lock.current.action === 'renew' || lock.current.action === 'follow') return
    lock.current = { until: 0 }
    setState(previous => Object.keys(previous).length ? {} : previous)
  }, [settled])

  function submit(action: string, send: () => unknown, uncertainOnFailure?: string) {
    if (lock.current.until > Date.now()) return
    const attempt = lock.current = { until: Infinity, action }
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
export const DecisionAnnouncements = /* @__PURE__ */ React.createContext<((line: string) => void) | null>(null)

export function useDecisionAnnouncement(title: string, outcome?: string, problem?: string, warning?: string, deadline?: number) {
  const announce = React.useContext(DecisionAnnouncements)
  const previous = React.useRef({ outcome, problem })
  const warned = React.useRef<number | undefined>(undefined)
  const [local, setLocal] = React.useState('')
  React.useEffect(() => {
    const changed = [
      outcome !== previous.current.outcome && outcome,
      problem !== previous.current.problem && problem,
      warning && deadline !== warned.current && warning,
    ].filter(Boolean)
    previous.current = { outcome, problem }
    if (warning) warned.current = deadline
    if (changed.length) (announce ?? setLocal)(title + ': ' + changed.join(' · '))
    else if (!outcome && !problem && !warning) setLocal('')
  }, [announce, title, outcome, problem, warning, deadline])
  return announce ? null : local
}

/** A turn with an unconfirmed approval cannot be regenerated, even past the local deadline. */
export const ApprovalGuard = /* @__PURE__ */ React.createContext<((id: string, active: boolean) => void) | null>(null)
