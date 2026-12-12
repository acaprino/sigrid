// Keep a stable document snapshot across renders that reconstruct the same immutable data.
// Explicit revision changes invalidate derived state without serializing user documents into React keys.
import { useState } from 'react'
import type { DocumentSource } from '../components/cited-answer'

export function sameSource(a?: DocumentSource, b?: DocumentSource) {
  return a === b || (!!a && !!b && a.id === b.id && a.title === b.title && a.text === b.text && a.location === b.location)
}

export function sameItems<T>(a: readonly T[], b: readonly T[], same: (left: T, right: T) => boolean) {
  return a === b || (a.length === b.length && a.every((value, i) => same(value, b[i]!)))
}

export function useDocumentSnapshot<T>(input: T, same: (previous: T, next: T) => boolean): T {
  const [snapshot, setSnapshot] = useState(input)
  if (same(snapshot, input)) return snapshot
  setSnapshot(input)
  return input
}

/** Reset uncontrolled decisions before displaying a replacement document. The host owns controlled values. */
export function useReviewState<T>(snapshot: object, initial: () => T, controlled?: T) {
  const [state, setState] = useState(() => ({ snapshot, value: initial() }))
  const current = state.snapshot === snapshot ? state : { snapshot, value: initial() }
  if (state !== current) setState(current)
  return [controlled === undefined ? current.value : controlled, (value: T) => {
    if (controlled === undefined) setState({ snapshot, value })
  }] as const
}
