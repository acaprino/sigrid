// A button that opens the browser's file dialog and hands over the text of the JSON file chosen.
import * as React from 'react'
import { Button } from '../../src/primitives'

const LARGEST = 4 * 1024 * 1024

export function FilePick({ label, name, variant, read }: {
  label: string
  /** The name of the field itself, which the button opens. */
  name: string
  variant: 'outline' | 'ghost'
  /** Null: the file is too large to read. */
  read: (text: string | null) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  return <>
    <input ref={input} hidden type="file" accept=".json,application/json" aria-label={name} onChange={async event => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (file) read(file.size > LARGEST ? null : await file.text())
    }} />
    <Button size="sm" variant={variant} {...(variant === 'ghost' ? { edge: 'start' as const } : {})} onClick={() => input.current?.click()}>{label}</Button>
  </>
}
