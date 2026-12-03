// Motion in the media assemblies follows the picture, the explicit batch, and the loading state that was seen.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { AttachmentViewer, AttachmentsSection, Lightbox, type AttachmentView, type LightboxProps } from '../src/assemblies'
import { applyMotionSettings } from '../src'
import { flush, systemMotion } from './helpers'

const plays: HTMLElement[] = []

function animations() {
  systemMotion(false)
  applyMotionSettings({ off: ['dialog', 'drawer'] })
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value(this: HTMLElement) {
      plays.push(this)
      return { cancel() {}, finished: new Promise(() => {}) }
    },
  })
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate')
  plays.length = 0
  applyMotionSettings({ off: [] })
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const images = [{ id: 'one', src: 'one.png', alt: 'First image' }, { id: 'two', src: 'two.png', alt: 'Second image' }]

function gallery(originId = 'one', inView = true) {
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(320)
  vi.spyOn(HTMLImageElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLImageElement) {
    const thumbnail = this.hasAttribute('data-thumbnail')
    return thumbnail ? new DOMRect(inView ? 20 : -200, 30, 80, 60) : new DOMRect(100, 100, 320, 240)
  })
  function Demo() {
    const [open, setOpen] = useState(false)
    const [index, setIndex] = useState(0)
    const [origin, setOrigin] = useState<LightboxProps['origin']>()
    return <>
      <button onClick={(event) => {
        setOrigin({ imageId: originId, element: event.currentTarget.querySelector('img') })
        setOpen(true)
      }}>Open gallery<img data-thumbnail="" src="one.png" alt="" /></button>
      <Lightbox open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex} title="Gallery" images={images} origin={origin} animated />
    </>
  }
  render(<Demo />)
  const trigger = screen.getByRole('button', { name: 'Open gallery' })
  trigger.focus()
  fireEvent.click(trigger)
  return trigger
}

const lightboxFlights = () => plays.filter((node) => node.tagName === 'IMG')

test('the same picture goes back to its visible thumbnail and Escape restores focus while it moves', async () => {
  animations()
  const trigger = gallery()
  const dialog = await screen.findByRole('dialog', { name: 'Gallery' })
  expect(lightboxFlights()).toHaveLength(1)
  expect(screen.getByRole('img', { name: 'First image' })).toBeTruthy()

  await flush()
  fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Gallery' })).toBeNull())
  expect(lightboxFlights()).toHaveLength(2)
  await waitFor(() => expect(document.activeElement).toBe(trigger))
})

test.each([['two', true], ['one', false]] as const)('falls back for mismatched and offscreen thumbnails (%s, %s)', async (id, inView) => {
  animations()
  gallery(id, inView)
  fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Gallery' })).toBeNull())
  expect(lightboxFlights()).toHaveLength(0)
})

test('browsing to a different picture cannot send it back to the original thumbnail', async () => {
  animations()
  gallery()
  const dialog = await screen.findByRole('dialog', { name: 'Gallery' })
  expect(lightboxFlights()).toHaveLength(1)
  fireEvent.keyDown(dialog, { key: 'ArrowRight' })
  expect(screen.getByRole('img', { name: 'Second image' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Gallery' })).toBeNull())
  expect(lightboxFlights()).toHaveLength(1)
})

test('reopening during the return continues from the visible picture', async () => {
  animations()
  const animate = vi.spyOn(Element.prototype, 'animate')
  const trigger = gallery()
  try {
    fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Gallery' })).toBeNull())
    const returning = lightboxFlights().at(-1)!
    Object.defineProperty(returning, 'getBoundingClientRect', {
      value: () => new DOMRect(70, 80, 200, 150),
    })

    fireEvent.click(trigger)
    await screen.findByRole('dialog', { name: 'Gallery' })
    expect(lightboxFlights()).toHaveLength(3)
    const reopened = lightboxFlights().at(-1)
    const call = animate.mock.contexts.findIndex((element) => element === reopened)
    expect(animate.mock.calls[call]?.[0]).toMatchObject([
      { transform: 'translate(-30px, -20px) scale(0.625, 0.625)' },
      { transform: 'none' },
    ])
  } finally {
    animate.mockRestore()
  }
})

test('only visible newly added rows confirmed by a requested batch animate', async () => {
  animations()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return new DOMRect(20, this.textContent?.includes('offscreen') ? 30_000 : 20, 100, 30)
  })
  const make = (id: string): AttachmentView<string> => ({ id, title: id, kind: 'file', detail: null, href: null, state: 'ready', open: null, remove: id })
  const original = make('original')
  function Demo() {
    const [items, setItems] = useState([original])
    return <AttachmentsSection
      animated attachments={items} onAction={() => {}} maxFileBytes={10_000} thumbnails={undefined} onNeedThumbnail={undefined}
      onAttach={(payload, confirm) => {
        if (payload.kind !== 'files') return
        confirm(['visible', 'offscreen', 'original'])
        setItems([original, make('visible'), make('offscreen'), make('from sync')])
      }}
    />
  }
  const { container } = render(<Demo />)
  expect(plays.filter((node) => node.tagName === 'LI')).toHaveLength(0)
  fireEvent.input(container.querySelector('input[type="file"]')!, { target: { files: [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')] } })
  await screen.findByText('from sync')
  expect(plays.filter((node) => node.tagName === 'LI')).toEqual([screen.getByText('visible').closest('li')])
})

test('the viewer shows ready content immediately and animates only after a loading paint', async () => {
  animations()
  const props = { open: true, onOpenChange: vi.fn(), title: 'Preview', animated: true, onOpenOriginal: vi.fn() }
  const loading = <AttachmentViewer {...props} status={{ kind: 'loading', label: 'Preparing' }} />
  const ready = <AttachmentViewer {...props} status={{ kind: 'ready' }} pages={[{ width: 1, height: 1 }]} />
  const { rerender } = render(loading)
  rerender(ready)
  expect(screen.getByRole('img', { name: 'Page 1 of 1' })).toBeTruthy()
  expect(plays).toHaveLength(0)

  rerender(loading)
  const original = screen.getByRole('button', { name: 'Open the original' })
  original.focus()
  await act(async () => {
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
  })
  rerender(ready)
  expect(screen.queryByText('Preparing')).toBeNull()
  expect(screen.getByRole('img', { name: 'Page 1 of 1' })).toBeTruthy()
  expect(document.activeElement).toBe(original)
  expect(plays).toHaveLength(1)
})
