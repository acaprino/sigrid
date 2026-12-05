import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { DEFAULT_FONT } from '../src/theme-catalog'
import { BASE_THEME, applyFont, applyTheme } from '../src/themes'
import { DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../src/primitives'

function DeepNest({ depth, children }: { depth: number; children: React.ReactNode }): React.ReactElement {
  return depth <= 0 ? <>{children}</> : <div><DeepNest depth={depth - 1}>{children}</DeepNest></div>
}

function ScopedDeepDialog() {
  const scope = React.useRef<HTMLElement>(null)
  React.useLayoutEffect(() => {
    if (!scope.current) return
    applyFont(scope.current, DEFAULT_FONT, { iconStroke: 1.75 })
    applyTheme(scope.current, { theme: BASE_THEME, scheme: 'dark' })
  }, [])
  return (
    <section ref={scope} aria-label="Scoped theme" dir="rtl">
      <DeepNest depth={22}>
        <DialogRoot>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Deep</DialogTitle>
          </DialogContent>
        </DialogRoot>
      </DeepNest>
    </section>
  )
}

test('deeply nested portaled overlays sync scoped inline theme and direction without stylesheet cascade', async () => {
  render(<ScopedDeepDialog />)
  const scoped = screen.getByRole('region', { name: 'Scoped theme' })
  const paper = scoped.style.getPropertyValue('--color-paper')
  expect(paper).not.toBe('')

  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  const dialog = await screen.findByRole('dialog', { name: 'Deep' })
  const portal = dialog.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
  expect(portal).not.toBeNull()
  expect(portal!.getAttribute('data-theme')).toBe('base')
  expect(portal!.getAttribute('data-scheme')).toBe('dark')
  expect(portal!.dir).toBe('rtl')
  expect(portal!.style.getPropertyValue('--color-paper')).toBe(paper)
  expect(portal!.style.getPropertyValue('--font-icon-stroke')).toBe('1.75')
})
