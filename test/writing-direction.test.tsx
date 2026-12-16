// Pure React context stability contract for `WritingDirectionProvider`: a redraw of what holds it (the frame) redraws no
// Ark part under it, and a change of direction still reaches them.
import { useLocaleContext } from '@ark-ui/react/locale'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { WritingDirectionProvider } from '../src/index'

let reads: string[] = []
function ArkPart() {
  reads.push(useLocaleContext().dir)
  return null
}
const arkPart = <ArkPart />
function Frame({ dir, step }: { dir?: 'ltr' | 'rtl'; step: number }) {
  return <WritingDirectionProvider dir={dir}><span>{step}</span>{arkPart}</WritingDirectionProvider>
}

test('WritingDirectionProvider keeps Ark\'s locale context across parent redraws and passes a new direction on', () => {
  reads = []
  const frame = render(<Frame step={0} />)
  frame.rerender(<Frame step={1} />)
  expect(frame.container.textContent).toBe('1')
  expect(reads).toEqual(['ltr'])
  frame.rerender(<Frame dir="rtl" step={2} />)
  expect(reads).toEqual(['ltr', 'rtl'])
  frame.unmount()
})
