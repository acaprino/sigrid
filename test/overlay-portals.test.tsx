import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Toasts } from '../src/components'
import { AppShell } from '../src/layout'
import { DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../src/primitives'
import { settle } from './helpers'

test('notices inside a desktop shell stay available when an outer dialog opens', async () => {
  const undo = vi.fn()
  render(
    <>
      <AppShell desktop contentLabel="Tasks">
        <Toasts items={[{ id: 'notice', text: 'Task archived', undo: { label: 'Undo archive', onClick: undo } }]} />
      </AppShell>
      <DialogRoot>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent><DialogTitle>Project</DialogTitle></DialogContent>
      </DialogRoot>
    </>,
  )
  const notice = document.querySelector<HTMLElement>('[data-toasts]')
  expect(notice).not.toBeNull()
  expect(notice!.closest('[data-slot="app-shell"]')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }))
  await screen.findByRole('dialog', { name: 'Project' })
  await settle(120)
  expect(notice!.closest('[aria-hidden="true"]')).toBeNull()
  fireEvent.click(within(notice!).getByRole('button', { name: 'Undo archive' }))
  expect(undo).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog', { name: 'Project' })).not.toBeNull()
})
