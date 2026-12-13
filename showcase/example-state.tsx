// One set of demo data per selected app. Dialogs, focus, live media and notifications stay in their own preview.
import * as React from 'react'

type Values = Readonly<Record<string, unknown>>
const Data = React.createContext<readonly [Values, React.Dispatch<React.SetStateAction<Values>>] | null>(null)
// Only the primary preview advances shared work such as an active map scan.
export const ComparisonCopy = React.createContext(false)

export function ExampleData({ app, children }: { app: string; children: React.ReactNode }) {
  const state = React.useState<Values>({})
  const [previous, setPrevious] = React.useState(app)
  if (app !== previous) {
    setPrevious(app)
    state[1]({})
  }
  return <Data.Provider value={state}>{children}</Data.Provider>
}

/** Standalone examples use ordinary local state. Paired previews share only fields the user changes. */
export function useExampleState<T>(key: string, initial: T | (() => T)): [T, React.Dispatch<React.SetStateAction<T>>] {
  const shared = React.useContext(Data)
  const [local, setLocal] = React.useState(initial)
  const write = shared?.[1]
  const update = React.useCallback((next: React.SetStateAction<T>) => {
    if (!write) return setLocal(next)
    write((values) => {
      const current = key in values ? values[key] as T : local
      const value = typeof next === 'function' ? (next as (prev: T) => T)(current) : next
      return Object.is(current, value) ? values : { ...values, [key]: value }
    })
  }, [key, local, write])
  return shared ? [key in shared[0] ? shared[0][key] as T : local, update] : [local, setLocal]
}
