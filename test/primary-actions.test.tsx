// One solid button in sight (R3; internal/primary-actions.ts): which regions are found to hold more than one, and
// what is left out of the count.
import { render } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { primaryConflicts, type PrimaryActionsHandle } from '../src/internal/primary-actions'
import { Button } from '../src/primitives'

const names = () => primaryConflicts().map((c) => c.buttons)

afterEach(() => vi.restoreAllMocks())

describe('one solid action in a region', () => {
  test('one solid button, with others outline or ghost, is no conflict', () => {
    render(
      <>
        <Button>Save</Button>
        <Button variant="outline">Skip</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete</Button>
      </>,
    )
    expect(names()).toEqual([])
  })

  test('two solid buttons on one page are found, by name', () => {
    render(
      <>
        <Button>Save</Button>
        <Button aria-label="Add a task">+</Button>
      </>,
    )
    expect(names()).toEqual([['Save', 'Add a task']])
  })

  test('a window over the page is a region of its own: its solid button and the page\'s do not add up', () => {
    render(
      <>
        <Button>New</Button>
        <div data-slot="dialog-content">
          <Button>Rename</Button>
        </div>
      </>,
    )
    expect(names()).toEqual([])
  })

  test('two solid buttons inside one window are found', () => {
    const { container } = render(
      <div data-slot="dialog-content">
        <Button>Rename</Button>
        <Button>Save</Button>
      </div>,
    )
    const conflicts = primaryConflicts()
    expect(conflicts.map((c) => c.buttons)).toEqual([['Rename', 'Save']])
    expect(conflicts[0]!.region).toBe(container.firstElementChild)
  })

  test('a gallery marked free is not counted, and a button that stops being solid leaves the count', () => {
    const { rerender } = render(
      <div data-primary-free="">
        <Button>One</Button>
        <Button>Two</Button>
      </div>,
    )
    expect(names()).toEqual([])
    rerender(
      <>
        <Button>One</Button>
        <Button>Two</Button>
      </>,
    )
    expect(names()).toEqual([['One', 'Two']])
    rerender(
      <>
        <Button>One</Button>
        <Button variant="outline">Two</Button>
      </>,
    )
    expect(names()).toEqual([])
  })

  test('it says so once in the console, and gives the same on window', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <div data-primary-region="">
        <Button>Send</Button>
        <Button>Publish</Button>
      </div>,
    )
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toContain('«Send», «Publish»')
    const handle = (window as unknown as { __sigridPrimaryActions: PrimaryActionsHandle }).__sigridPrimaryActions
    expect(handle.conflicts().map((c) => c.buttons)).toEqual([['Send', 'Publish']])
  })
})
