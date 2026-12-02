// What an app needs so it never looks for a part by its attributes: a disabled button that says why, a title that
// takes the focus, the focus put back on the content or on a list's current row, and on a refused form's first error.
import { fireEvent, render } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, test, vi } from 'vitest'
import { focusContent, focusCurrent, focusInvalid } from '../src/index'
import { FormField } from '../src/components'
import { Button, Heading, Input } from '../src/primitives'

describe('Button disabledReason', () => {
  test('disabled with a reason: reached by Tab, says why, and a press does nothing', () => {
    const onClick = vi.fn()
    const onAction = vi.fn()
    const { getByRole } = render(<Button disabled disabledReason="Save the project first" onClick={onClick} onAction={onAction}>Release</Button>)
    const button = getByRole('button', { name: 'Release' }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.getAttribute('title')).toBe('Save the project first')
    expect(button.getAttribute('aria-description')).toBe('Save the project first')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
    expect(onAction).not.toHaveBeenCalled()
  })

  test('without disabled the reason is ignored, and disabled without one stays a plain disabled button', () => {
    const { getByRole, rerender } = render(<Button disabledReason="Not now">Go</Button>)
    expect(getByRole('button').hasAttribute('aria-disabled')).toBe(false)
    expect(getByRole('button').hasAttribute('title')).toBe(false)
    rerender(<Button disabled>Go</Button>)
    expect((getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  })
})

test('Heading hands its element to a ref, so a page can put the focus on its title', () => {
  const ref = React.createRef<HTMLHeadingElement>()
  render(<Heading ref={ref} tabIndex={-1} size="page">Projects</Heading>)
  expect(ref.current?.tagName).toBe('H1')
  ref.current!.focus()
  expect(document.activeElement).toBe(ref.current)
})

describe('focusCurrent and focusContent', () => {
  test('the row Tab reaches is preferred, then the chosen one; nothing there says so', () => {
    const { getByTestId } = render(
      <div>
        <div data-testid="tree" role="tree">
          <div role="treeitem" tabIndex={-1} aria-selected="false">One</div>
          <div role="treeitem" tabIndex={0} aria-selected="false" data-testid="stop">Two</div>
        </div>
        <div data-testid="table">
          <div data-slot="table-row" tabIndex={-1}>A</div>
          <div data-slot="table-row" tabIndex={0} data-testid="row">B</div>
        </div>
        <div data-testid="empty" />
      </div>,
    )
    expect(focusCurrent(getByTestId('tree'))).toBe(true)
    expect(document.activeElement).toBe(getByTestId('stop'))
    expect(focusCurrent(getByTestId('table'))).toBe(true)
    expect(document.activeElement).toBe(getByTestId('row'))
    expect(focusCurrent(getByTestId('empty'))).toBe(false)
    expect(focusCurrent(null)).toBe(false)
  })

  test('focusContent puts the focus on the frame\'s content', () => {
    const { getByTestId } = render(<main data-slot="app-shell-content" tabIndex={-1} data-testid="main" />)
    expect(focusContent()).toBe(true)
    expect(document.activeElement).toBe(getByTestId('main'))
  })
})

test('an ItemRow whose title and line of words are words shows the whole of each under the pointer, as they may be cut', async () => {
  const { ItemRow, ItemList } = await import('../src/components')
  const { container } = render(<ItemList aria-label="Rows"><ItemRow title="A very long name of a thing" description="where it comes from, at length" /></ItemList>)
  expect(container.querySelector('[data-slot="item-row-title"]')?.getAttribute('title')).toBe('A very long name of a thing')
  expect(container.querySelector('[data-slot="item-row-description"]')?.getAttribute('title')).toBe('where it comes from, at length')
})

test('focusCurrent with no region looks in the frame\'s content, and only there', () => {
  const { getByTestId } = render(
    <div>
      <aside><div role="treeitem" tabIndex={0} data-testid="outside">Out</div></aside>
      <main data-slot="app-shell-content"><div role="treeitem" tabIndex={0} data-testid="inside">In</div></main>
    </div>,
  )
  expect(focusCurrent()).toBe(true)
  expect(document.activeElement).toBe(getByTestId('inside'))
})

describe('focusInvalid', () => {
  test('goes to the first field in error, in the order of the page', () => {
    const { getByLabelText, getByTestId } = render(
      <form data-testid="form">
        <FormField label="Name"><Input /></FormField>
        <FormField label="Plugin id" error="Lowercase letters only"><Input /></FormField>
        <FormField label="Author" error="Who wrote it?"><Input /></FormField>
      </form>,
    )
    expect(focusInvalid(getByTestId('form'))).toBe(true)
    expect(document.activeElement).toBe(getByLabelText('Plugin id'))
  })

  test('with no region it looks in the dialog on top first, and says when there is nothing to fix', () => {
    const { getByLabelText, getByTestId } = render(
      <div>
        <main data-slot="app-shell-content"><FormField label="Behind" error="Old error"><Input /></FormField></main>
        <div role="dialog"><FormField label="In front" error="Fix me"><Input /></FormField></div>
        <form data-testid="clean"><FormField label="Fine"><Input /></FormField></form>
      </div>,
    )
    expect(focusInvalid()).toBe(true)
    expect(document.activeElement).toBe(getByLabelText('In front'))
    expect(focusInvalid(getByTestId('clean'))).toBe(false)
    expect(focusInvalid(null)).toBe(false)
  })
})
