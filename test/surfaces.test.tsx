// Surface elevation discipline (R4; internal/surfaces.ts) and PreviewCard: raised cards never hold sunken grey slabs
// or nested cards inside them, while PreviewCard presents a crisp raised tile with a hairline-separated action strip
// and an inert, surface-free preview stage.
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { surfaceConflicts, type SurfacesHandle } from '../src/internal/surfaces'
import { Button, Card, Column, Heading, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Metric, PreviewCard } from '../src/components'
import { classes } from './helpers'

afterEach(() => vi.restoreAllMocks())

describe('surface elevation guard (R4)', () => {
  test('a clean raised card with controls inside reports no conflicts', () => {
    render(
      <Card>
        <Heading size="card">Workspace</Heading>
        <ToggleGroup aria-label="View" value="list" onValueChange={() => {}}>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
        </ToggleGroup>
        <Text mono>src/index.ts</Text>
      </Card>,
    )
    expect(surfaceConflicts()).toEqual([])
  })

  test('a sunken bg-paper-2 container inside a raised card is reported and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <Card>
        <div className="rounded-md bg-paper-2 p-4">Sunken slab</div>
      </Card>,
    )
    expect(surfaceConflicts().map((c) => c.kind)).toEqual(['sunken-inside-raised'])
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toContain('bg-paper-2')
    const handle = (window as unknown as { __sigridSurfaces: SurfacesHandle }).__sigridSurfaces
    expect(handle.conflicts().map((c) => c.kind)).toEqual(['sunken-inside-raised'])
  })

  test('a nested Card inside another Card is reported, unless shielded by data-surface-free or a dialog layer', () => {
    const { rerender } = render(
      <Card>
        <Card pad="sm">Stacked box</Card>
      </Card>,
    )
    expect(surfaceConflicts().map((c) => c.kind)).toEqual(['nested-card'])

    rerender(
      <Card>
        <div data-surface-free="">
          <Card pad="sm">Sample inside preview</Card>
        </div>
      </Card>,
    )
    expect(surfaceConflicts()).toEqual([])

    rerender(
      <Card>
        <div data-slot="dialog-content">
          <Card pad="sm">Card inside overlay</Card>
        </div>
      </Card>,
    )
    expect(surfaceConflicts()).toEqual([])
  })

  test('a quiet Metric inside a raised Card is flagged, while a raised Metric directly on the page is clean', () => {
    const { rerender } = render(<Metric label="Active" value={12} />)
    expect(surfaceConflicts()).toEqual([])

    rerender(
      <Card>
        <Metric label="Active" value={12} variant="quiet" />
      </Card>,
    )
    expect(surfaceConflicts().map((c) => c.kind)).toEqual(['sunken-inside-raised'])
  })
})

describe('PreviewCard', () => {
  test('renders a single raised surface with a hairline footer link, no bg-paper-2, and an inert surface-free preview stage', () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault())
    render(
      <PreviewCard
        as="li"
        title="Button"
        description="Trigger an action"
        href="?view=primitives#button"
        linkId="catalog-link-button"
        previewId="button"
        onClick={onClick}
        preview={
          <Card pad="sm">
            <Column gap="xs">
              <Button size="sm">Save</Button>
            </Column>
          </Card>
        }
      />,
    )

    const link = screen.getByRole('link', { name: /Button/ })
    expect(link.getAttribute('href')).toBe('?view=primitives#button')
    expect(link.id).toBe('catalog-link-button')
    fireEvent.click(link)
    expect(onClick).toHaveBeenCalledOnce()

    const card = link.closest('[data-slot="preview-card"]')!
    expect(card.tagName).toBe('LI')
    expect(classes(card)).toEqual(expect.arrayContaining(['bg-raised', 'shadow-xs', 'rounded-lg', 'overflow-hidden']))
    expect(classes(card)).not.toContain('bg-paper-2')

    const stage = card.querySelector('[data-slot="preview-card-stage"]')!
    expect(stage.getAttribute('aria-hidden')).toBe('true')
    expect(stage.getAttribute('data-demo-preview')).toBe('button')
    expect(stage.hasAttribute('data-surface-free')).toBe(true)
    expect(stage.hasAttribute('data-primary-free')).toBe(true)
    expect(classes(stage)).not.toContain('bg-paper-2')

    // Sample Card inside the preview stage must not trigger nested-card conflicts.
    expect(surfaceConflicts()).toEqual([])
  })

  test('renders a button when given onClick without href, and drops sneaky className/style', () => {
    const onClick = vi.fn()
    const sneaky = { className: 'bg-paper-2', style: { background: 'gray' } } as unknown as object
    render(<PreviewCard title="Select" onClick={onClick} preview={<Text>Preview</Text>} {...sneaky} />)
    const button = screen.getByRole('button', { name: 'Select' })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    const card = button.closest('[data-slot="preview-card"]')!
    expect(classes(card)).not.toContain('bg-paper-2')
    expect(card.getAttribute('style')).toBeNull()
  })
})
