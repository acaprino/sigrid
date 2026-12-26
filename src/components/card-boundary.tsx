// Isolate one extension. New data retries a failed render without resetting a healthy child's draft or focus.
import * as React from 'react'
import { Button } from '../primitives/button'
import { Skeleton } from '../primitives/skeleton'
import { useWords } from '../words'
import { Note } from './note'

type Props = {
  data: unknown
  onError?: (error: unknown) => void
  children: React.ReactNode
}

function Failure({ retry }: { retry: () => void }) {
  const words = useWords().chat
  return (
    <Note tone="error" announce={false} title={words.blockFailed}
      actions={<Button variant="outline" size="sm" onClick={retry}>{words.retry}</Button>} />
  )
}

export class CardBoundary extends React.Component<Props> {
  state = { failed: false, data: this.props.data }

  static getDerivedStateFromProps(props: Props, state: { data: unknown }) {
    return Object.is(props.data, state.data) ? null : { failed: false, data: props.data }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    this.props.onError?.(error)
  }

  render() {
    if (this.state.failed) return <Failure retry={() => this.setState({ failed: false })} />
    return <React.Suspense fallback={<Skeleton height={64} />}>{this.props.children}</React.Suspense>
  }
}
