// A persistent save indicator beside a document, including a retry action when writing fails.
import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Disclosure } from './disclosure'
import { Button } from '../primitives/button'
import { FOCUS_TARGET } from '../internal/focus-target'
import { useChangedSinceMount } from '../internal/reveal'
import { cn } from '../lib/utils'
import { useWords } from '../words'

export type SaveStatusProps = {
  state: 'unsaved' | 'saving' | 'saved' | 'failed'
  /** Overrides the state label, for example to include the last saved time. */
  label?: string
  /** Write the current draft again after a failure. The app supplies the actual write state. */
  onRetry?: () => void | Promise<void>
  /** Optional explanation or recovery steps. The status and retry remain visible when folded. */
  details?: { label: string; children: ReactNode } | undefined
}

export function SaveStatus({ state, label, onRetry, details }: SaveStatusProps) {
  const words = useWords().saveStatus
  const changed = useChangedSinceMount(state)
  const [retrying, setRetrying] = useState(false)
  const status = useRef<HTMLSpanElement>(null)

  async function retry(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget
    setRetrying(true)
    try {
      await onRetry?.()
      if (button.ownerDocument.activeElement === button) status.current?.focus({ preventScroll: true })
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div data-slot="save-status" className="flex min-h-(--control-sm) flex-wrap items-center gap-2 text-sm text-ink-mute">
      <span ref={status} role="status" aria-atomic="true" tabIndex={-1} className={cn(FOCUS_TARGET, state === 'failed' && 'text-destructive')}>
        <span key={state} data-reveal={changed ? 'label' : undefined}>{label ?? words[state]}</span>
      </span>
      {onRetry && (state === 'failed' || retrying) && <Button variant="outline" size="sm" onAction={retry}>{words.retry}</Button>}
      {details ? <Disclosure label={details.label} className="w-full">{details.children}</Disclosure> : null}
    </div>
  )
}
