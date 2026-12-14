import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Dialog, ItemList, ItemRow, Toasts } from '../src/components'
import { PortalContainerProvider, focusContent, focusCurrent, usePortalContainer } from '../src/index'
import { AppShell } from '../src/layout'
import { Button, DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../src/primitives'
import { settle } from './helpers'

let portalReads = 0
function PortalReader() {
  usePortalContainer()
  portalReads++
  return null
}
const portalReader = <PortalReader />
function PortalFrame({ host, step }: { host: HTMLElement; step: number }) {
  return <PortalContainerProvider container={host}><span>{step}</span>{portalReader}</PortalContainerProvider>
}

test('notices inside a desktop shell stay available when an outer dialog opens, and a redraw above them redraws no overlay', async () => {
  const undo = vi.fn()
  const portalHost = document.createElement('div')
  document.body.append(portalHost)
  try {
    const view = render(
      <>
        <Toasts inline items={[{ id: 'sample', text: 'Inline preview notice' }]} />
        <AppShell desktop contentLabel="Tasks">
          <Toasts items={[{ id: 'notice', text: 'Task archived', undo: { label: 'Undo archive', onClick: undo } }]} />
        </AppShell>
        <PortalContainerProvider container={portalHost}>
          <Toasts items={[{ id: 'scoped', text: 'Scoped preview notice' }]} />
        </PortalContainerProvider>
        <DialogRoot>
          <DialogTrigger>Open dialog</DialogTrigger>
          <DialogContent><DialogTitle>Project</DialogTitle></DialogContent>
        </DialogRoot>
      </>,
    )
    const notice = document.body.querySelector<HTMLElement>(':scope > [data-sigrid-portal="notice"] [data-toasts]')
    expect(notice).not.toBeNull()
    expect(notice!.closest('[data-slot="app-shell"]')).toBeNull()
    expect(portalHost.style.getPropertyValue('--toasts-room')).not.toBe('')
    await within(portalHost).findByText('Scoped preview notice')

    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }))
    await screen.findByRole('dialog', { name: 'Project' })
    await settle(120)
    expect(notice!.closest('[aria-hidden="true"]')).toBeNull()
    fireEvent.click(within(notice!).getByRole('button', { name: 'Undo archive' }))
    expect(undo).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog', { name: 'Project' })).not.toBeNull()
    view.unmount()
    expect(portalHost.style.getPropertyValue('--toasts-room')).toBe('')

    // The same element gives the overlays the same value: the frame draws again at each step of a resize, they do not.
    portalReads = 0
    const frame = render(<PortalFrame host={portalHost} step={0} />)
    frame.rerender(<PortalFrame host={portalHost} step={1} />)
    expect(portalReads).toBe(1)
    frame.unmount()
  } finally {
    portalHost.remove()
  }
})

test('Dialog retains its last open content while closing when the caller clears children', async () => {
  const { rerender } = render(
    <Dialog open onOpenChange={() => {}} title="Welcome tour" description="Quick walkthrough" footer={<Button>Skip tour</Button>}>
      <p>Tour step body</p>
    </Dialog>,
  )
  const dialog = await screen.findByRole('dialog', { name: 'Welcome tour' })
  expect(within(dialog).getByText('Tour step body')).toBeTruthy()
  expect(within(dialog).getByRole('button', { name: 'Skip tour' })).toBeTruthy()

  // Simulate an active exit animation so Presence keeps the dialog mounted during close, matching browsers with motion on.
  const realGetComputedStyle = window.getComputedStyle.bind(window)
  const computed = vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    const style = realGetComputedStyle(el, pseudo)
    return new Proxy(style, {
      get(target, prop) {
        if (prop === 'animationName') return 'overlay-exit'
        const value = Reflect.get(target, prop, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
  })
  try {
    rerender(<Dialog open={false} onOpenChange={() => {}} title="" description={undefined} footer={null} />)
    expect(dialog.isConnected).toBe(true)
    expect(within(dialog).getByText('Welcome tour')).toBeTruthy()
    expect(within(dialog).getByText('Tour step body')).toBeTruthy()
    expect(within(dialog).getByRole('button', { name: 'Skip tour' })).toBeTruthy()
  } finally {
    computed.mockRestore()
  }
})

test('AppShell content region accepts programmatic focus without a full-viewport focus ring', () => {
  render(
    <AppShell contentLabel="Tasks">
      <p>Inbox items</p>
      <ItemList aria-label="Inbox">
        <ItemRow title="Call the bank" onClick={() => {}} />
        <ItemRow title="Pay the rent" onClick={() => {}} control={<input type="checkbox" aria-label="Done" />} />
      </ItemList>
    </AppShell>,
  )
  const main = screen.getByRole('main', { name: 'Tasks' })
  expect(main.className).toContain('outline-hidden')
  expect(main.className).not.toContain('focus-visible:outline-2')
  expect(focusContent()).toBe(true)
  expect(document.activeElement).toBe(main)
  // A list whose rows are all stops of Tab: with none chosen the first row is current.
  expect(focusCurrent(screen.getByRole('list', { name: 'Inbox' }))).toBe(true)
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Call the bank' }))
})
