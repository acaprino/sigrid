// A persistent save indicator beside a document, including a retry action when writing fails.
import { Button } from '../primitives/button'
import { useWords } from '../words'

export type SaveStatusProps = {
  state: 'unsaved' | 'saving' | 'saved' | 'failed'
  /** Overrides the state label, for example to include the last saved time. */
  label?: string
  /** Write the current draft again after a failure. The app supplies the actual write state. */
  onRetry?: () => void | Promise<void>
}

export function SaveStatus({ state, label, onRetry }: SaveStatusProps) {
  const words = useWords().saveStatus
  return (
    <div data-slot="save-status" className="flex min-h-(--control-sm) flex-wrap items-center gap-2 text-sm text-ink-mute">
      <span role="status" aria-atomic="true" className={state === 'failed' ? 'text-destructive' : undefined}>
        {label ?? words[state]}
      </span>
      {state === 'failed' && onRetry && <Button variant="outline" size="sm" onAction={onRetry}>{words.retry}</Button>}
    </div>
  )
}
