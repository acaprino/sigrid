// A shelter around one piece of someone else's code inside a page of Sigrid: a card of the app in a `Chat`, a block a
// Markdown plugin draws. When it throws while drawing, `fallback` takes its place and the rest of the page stays. It
// is drawn anew when `resetKey` changes (new data, more text) or when the fallback asks (`retry`). Not exported.
import { Component, type ReactNode } from 'react'

type CardBoundaryProps = {
  /** What it draws. A new value gives a failed piece another chance. */
  resetKey: unknown
  fallback: (retry: () => void) => ReactNode
  onError?: ((error: unknown) => void) | undefined
  children: ReactNode
}

type CardBoundaryState = { failed: boolean; key: unknown }

export class CardBoundary extends Component<CardBoundaryProps, CardBoundaryState> {
  override state: CardBoundaryState = { failed: false, key: this.props.resetKey }

  static getDerivedStateFromError(): Partial<CardBoundaryState> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: CardBoundaryProps, state: CardBoundaryState): CardBoundaryState | null {
    return Object.is(props.resetKey, state.key) ? null : { failed: false, key: props.resetKey }
  }

  override componentDidCatch(error: unknown) {
    this.props.onError?.(error)
  }

  private readonly retry = () => this.setState({ failed: false })

  override render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children
  }
}
