// What an app needs so it never looks for a part by its attributes: a disabled button that says why, a title that
// takes the focus, and the focus put back on the content or on a list's current row.
import { fireEvent, render } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, test, vi } from 'vitest'
import { focusContent, focusCurrent } from '../src/index'
import { Button, Heading } from '../src/primitives'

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
