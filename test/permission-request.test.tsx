// `PermissionRequest`: a request for one right. What matters: the card is named by who asks and what, the answer goes
// to the app with the chosen scope, a waiting answer cannot be given twice, and a decided request says so as a status.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { PermissionRequest } from '../src/components'

const SCOPES = [
  { id: 'once', label: 'This time' },
  { id: 'always', label: 'Always' },
]

describe('PermissionRequest', () => {
  test('an article named by its title and described by its reason, with what it asks as a list', () => {
    render(<PermissionRequest title="npm wants to reach 2 hosts" reason="To install" items={[{ id: 'a', label: 'a.example:443', facts: [{ name: 'Address', value: '203.0.113.20' }] }, { id: 'b', label: 'b.example:80' }]} onAllow={() => {}} onDeny={() => {}} />)
    const card = screen.getByRole('article', { name: 'npm wants to reach 2 hosts' })
    expect(document.getElementById(card.getAttribute('aria-describedby')!)!.textContent).toBe('To install')
    const asked = within(card).getByRole('list', { name: 'What it asks' })
    expect(within(asked).getAllByRole('listitem')).toHaveLength(2)
    expect(asked.textContent).toContain('203.0.113.20')
  })

  test('either answer goes with the chosen scope: the first at first, then the one the person chose', async () => {
    const onAllow = vi.fn()
    const onDeny = vi.fn()
    const onScopeChange = vi.fn()
    render(<PermissionRequest title="Ask" scopes={SCOPES} onScopeChange={onScopeChange} onAllow={onAllow} onDeny={onDeny} />)
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }))
    expect(onAllow).toHaveBeenCalledWith('once')
    fireEvent.click(screen.getByRole('button', { name: 'Always' }))
    await waitFor(() => expect(onScopeChange).toHaveBeenCalledWith('always'))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Always' }).getAttribute('aria-pressed')).toBe('true'))
    fireEvent.click(screen.getByRole('button', { name: 'Deny' }))
    expect(onDeny).toHaveBeenCalledWith('always')
  })

  test('with one scope or none there is no choice, and the answer carries that scope or none', () => {
    const onAllow = vi.fn()
    const { rerender } = render(<PermissionRequest title="Ask" scopes={[SCOPES[1]!]} onAllow={onAllow} onDeny={() => {}} />)
    expect(screen.queryByRole('group', { name: 'How long the answer holds' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }))
    expect(onAllow).toHaveBeenLastCalledWith('always')
    rerender(<PermissionRequest title="Ask" onAllow={onAllow} onDeny={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }))
    expect(onAllow).toHaveBeenLastCalledWith(undefined)
  })

  test('while an answer is sent the other button is off', () => {
    const onDeny = vi.fn()
    render(<PermissionRequest title="Ask" busy="allow" onAllow={() => {}} onDeny={onDeny} />)
    fireEvent.click(screen.getByRole('button', { name: 'Deny' }))
    expect(onDeny).not.toHaveBeenCalled()
  })

  test('a decided request is one line read as a status, with «Change» only when the app can take it back', () => {
    const onChange = vi.fn()
    const { rerender } = render(<PermissionRequest title="Ask" decision={{ allowed: true, text: 'Allowed this time' }} onAllow={() => {}} onDeny={() => {}} onChange={onChange} />)
    expect(screen.getByRole('status').textContent).toBe('Allowed this time')
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    rerender(<PermissionRequest title="Ask" decision={{ allowed: false, text: 'Denied' }} onAllow={() => {}} onDeny={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('the answer takes the pressed button away: the focus goes to the card, not to the page', () => {
    const { rerender } = render(<PermissionRequest title="Ask" onAllow={() => {}} onDeny={() => {}} />)
    screen.getByRole('button', { name: 'Allow' }).focus()
    rerender(<PermissionRequest title="Ask" decision={{ allowed: true, text: 'Allowed' }} onAllow={() => {}} onDeny={() => {}} />)
    expect(document.activeElement).toBe(screen.getByRole('article', { name: 'Ask' }))
  })

  test('a focus elsewhere on the page is left where it is when the answer arrives', () => {
    const { rerender } = render(
      <>
        <input aria-label="Other" />
        <PermissionRequest title="Ask" onAllow={() => {}} onDeny={() => {}} />
      </>,
    )
    screen.getByRole('textbox', { name: 'Other' }).focus()
    rerender(
      <>
        <input aria-label="Other" />
        <PermissionRequest title="Ask" decision={{ allowed: true, text: 'Allowed' }} onAllow={() => {}} onDeny={() => {}} />
      </>,
    )
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Other' }))
  })
})
