// Bridges native checkbox and switch activations. Prop changes and form resets do not voice a toggle.
import { useRef, type MouseEvent } from 'react'
import { useInteractionBridge, type InteractionSource } from './interaction'

export function useToggleInteraction(label: string | undefined, feedback = true) {
  const bridge = useInteractionBridge()
  const activation = useRef<InteractionSource | null>(null)

  return {
    activated(event: MouseEvent<HTMLInputElement>) {
      if (!bridge || !feedback || event.defaultPrevented) return
      activation.current = event.detail === 0 ? 'keyboard' : 'pointer'
      // Ark queues the state change in its click handler, after the consumer's click handler.
      queueMicrotask(() => queueMicrotask(() => { activation.current = null }))
    },
    commit() {
      const source = activation.current
      activation.current = null
      if (source !== null) bridge?.emit({ kind: 'commit', tone: 'toggle', source, label })
    },
  }
}
