// The card of a feed: its picture to the edge, its head, the whole card pressed by its title; a picture that keeps
// its place; the list of what is counted, with the amounts at the far edge.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, applyMotionSettings } from '../src'
import { Attention, Button, Card, Column, Picture, Text, safePicture } from '../src/primitives'
import { DescriptionList } from '../src/components'
import { AppShell } from '../src/layout'

afterEach(() => {
  applyMotionSettings(DEFAULT_MOTION_SETTINGS)
  vi.unstubAllGlobals()
})

const PICTURE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E'

test('a card with nothing but its content is the pile it was', () => {
  const { container } = render(<Card>Kitchen renovation</Card>)
  const card = container.querySelector('[data-slot="card"]')!
  expect(card.textContent).toBe('Kitchen renovation')
  expect(card.querySelector('[data-slot="card-head"], [data-slot="card-media"], [data-slot="card-body"]')).toBeNull()
  expect(card.className).toContain('p-(--card-pad)')
  expect(card.hasAttribute('data-head')).toBe(false)
})

test('the head of a card is its title, the line under it and what stands at its end', () => {
  render(<Card title="Breakfast" level={2} description="Pancakes and yogurt" end="499 kcal">Body</Card>)
  expect(screen.getByRole('heading', { level: 2, name: 'Breakfast' })).toBeTruthy()
  expect(screen.getByText('Pancakes and yogurt').getAttribute('data-slot')).toBe('card-description')
  expect(screen.getByText('499 kcal').getAttribute('data-slot')).toBe('card-end')
  expect(screen.queryByRole('button')).toBeNull()
  // A card with a head is marked, so its text keeps the sizes of a pointer under a finger (theme.css).
  expect(document.querySelector('[data-slot="card"]')!.hasAttribute('data-head')).toBe(true)
})

test('a pressed card is one button, its title, and a card with an address is one link', () => {
  const opened: string[] = []
  render(
    <>
      <Card title="Lunch" onClick={() => opened.push('lunch')}>Pasta</Card>
      <Card title="Dinner" href="#dinner">Salmon</Card>
    </>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Lunch' }))
  expect(opened).toEqual(['lunch'])
  expect(screen.getByRole('link', { name: 'Dinner' }).getAttribute('href')).toBe('#dinner')
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
})

test('the picture of a card runs to its edges: the card pads its body, not itself', () => {
  const { container } = render(
    <>
      <Card media={<Picture src={PICTURE} alt="" />} title="Top">Body</Card>
      <Card media={<Picture src={PICTURE} alt="" />} mediaSide="start" title="Start">Body</Card>
    </>,
  )
  const [top, start] = [...container.querySelectorAll<HTMLElement>('[data-slot="card"]')]
  expect(top!.getAttribute('data-media')).toBe('top')
  expect(start!.getAttribute('data-media')).toBe('start')
  for (const card of [top!, start!]) {
    expect(card.className).not.toContain('p-(--card-pad)')
    expect(card.className).toContain('overflow-hidden')
    expect(card.querySelector('[data-slot="card-body"]')!.className).toContain('p-(--card-pad)')
    // In a card the picture has no corner of its own: the card's corner cuts it.
    expect(card.querySelector('[data-slot="picture"]')!.className).not.toContain('rounded-md')
  }
  expect(start!.querySelector('[data-slot="picture"]')!.className).toContain('inset-0')
})

test('a picture keeps its place with no file, with a file that fails and with an address that is not a picture', () => {
  const { container, rerender } = render(<Picture src={null} alt="The dish" size="lg" />)
  const place = () => container.querySelector<HTMLElement>('[data-slot="picture"]')!
  expect(place().getAttribute('data-state')).toBe('placeholder')
  expect(screen.getByRole('img', { name: 'The dish' })).toBe(place())
  expect(place().className).toContain('size-20')

  rerender(<Picture src="/dish.jpg" alt="The dish" fit="contain" focus={[-1, 72]} />)
  expect(place().getAttribute('data-state')).toBe('image')
  const image = container.querySelector('img')!
  expect(image.getAttribute('alt')).toBe('The dish')
  expect(image.classList.contains('object-contain')).toBe(true)
  expect(image.style.objectPosition).toBe('0% 72%')
  fireEvent.error(image)
  expect(place().getAttribute('data-state')).toBe('placeholder')

  rerender(<Picture src="javascript:alert(1)" alt="" />)
  expect(container.querySelector('img')).toBeNull()
})

test('only a picture is the source of a picture', () => {
  for (const good of ['https://example.com/a.jpg', '/a.jpg', './a.jpg', 'pictures/a.webp', 'blob:https://example.com/1', PICTURE, 'data:image/png;base64,AAAA']) expect(safePicture(good)).toBe(good)
  for (const bad of ['javascript:alert(1)', 'data:text/html,<p>', '//example.com/a.jpg', 'file:///a.jpg', '', null, undefined]) expect(safePicture(bad)).toBeNull()
})

test('the values of a list stand beside their names, or at the far edge in figures that line up', () => {
  const { container, rerender } = render(
    <DescriptionList
      items={[
        { name: 'Level', value: 'High' },
        { name: 'Path', value: '/usr/local/bin', code: true },
        { name: 'Note', value: 'Copyable', selectable: true },
        { name: 'Tag', value: 'v1', code: true, selectable: false },
      ]}
    />,
  )
  const list = () => container.querySelector('dl')!
  expect(list().getAttribute('data-values')).toBe('start')
  const values = [...list().querySelectorAll('dd')]
  expect(values[0]!.className).not.toContain('text-end')
  expect(values[0]!.hasAttribute('data-selectable')).toBe(false)
  expect(values[1]!.getAttribute('data-selectable')).toBe('')
  expect(values[2]!.getAttribute('data-selectable')).toBe('')
  expect(values[3]!.getAttribute('data-selectable')).toBe('false')
  rerender(<DescriptionList values="end" items={[{ name: 'Banana', value: '100 g' }]} />)
  expect(list().getAttribute('data-values')).toBe('end')
  expect(list().querySelector('dd')!.className).toContain('text-end')
  expect(list().querySelector('dd')!.className).toContain('tabular-nums')
})

test('the content of a frame lies on the page, or on the quiet ground of a feed of cards', () => {
  const { container, rerender } = render(<AppShell contentLabel="Plan">Cards</AppShell>)
  const content = () => container.querySelector<HTMLElement>('[data-slot="app-shell-content"]')!
  expect(content().hasAttribute('data-ground')).toBe(false)
  expect(content().className).not.toContain('bg-paper-2')
  rerender(<AppShell contentLabel="Plan" ground="quiet">Cards</AppShell>)
  expect(content().getAttribute('data-ground')).toBe('quiet')
  expect(content().className).toContain('bg-paper-2')

  rerender(
    <Column selectable>
      <Text>Plain</Text>
      <Text selectable>Copyable</Text>
      <Text selectable={false}>Locked</Text>
      <Text mono>/etc/hosts</Text>
      <Text mono selectable={false}>LABEL</Text>
      <Column selectable={false}><span>Inner locked</span></Column>
    </Column>,
  )
  const columns = [...container.querySelectorAll('[data-slot="column"]')]
  expect(columns[0]!.getAttribute('data-selectable')).toBe('')
  expect(columns[1]!.getAttribute('data-selectable')).toBe('false')
  expect(screen.getByText('Plain').hasAttribute('data-selectable')).toBe(false)
  expect(screen.getByText('Copyable').getAttribute('data-selectable')).toBe('')
  expect(screen.getByText('Locked').getAttribute('data-selectable')).toBe('false')
  expect(screen.getByText('/etc/hosts').getAttribute('data-selectable')).toBe('')
  expect(screen.getByText('LABEL').getAttribute('data-selectable')).toBe('false')
})

test('expandable card toggles in place, and pointer spotlight and passing light follow Rich preset only', () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
  applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })

  const toggled: boolean[] = []
  const { container } = render(
    <Card
      title="Mobile redesign"
      spotlight
      animated
      onExpandedChange={(next) => toggled.push(next)}
      expandable={<button type="button">Mark task done</button>}
    >
      Summary
    </Card>,
  )
  const card = container.querySelector<HTMLElement>('[data-slot="card"]')!
  const trigger = screen.getByRole('button', { name: 'Mobile redesign' })
  const panel = container.querySelector<HTMLElement>('[data-slot="card-expandable"]')!

  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(panel.getAttribute('data-state')).toBe('closed')
  expect(panel.hasAttribute('inert')).toBe(true)
  expect(card.hasAttribute('data-spotlight')).toBe(true)

  // Desktop pointer activates neutral spotlight; touch pointer does not.
  card.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100, right: 210, bottom: 120, x: 10, y: 20, toJSON: () => ({}) })
  fireEvent.pointerMove(card, { pointerType: 'touch', clientX: 50, clientY: 60 })
  expect(card.hasAttribute('data-spotlight-active')).toBe(false)
  fireEvent.pointerMove(card, { pointerType: 'mouse', clientX: 50, clientY: 60 })
  expect(card.hasAttribute('data-spotlight-active')).toBe(true)
  expect(card.style.getPropertyValue('--spotlight-x')).toBe('40px')
  expect(card.style.getPropertyValue('--spotlight-y')).toBe('40px')
  fireEvent.pointerLeave(card)
  expect(card.hasAttribute('data-spotlight-active')).toBe(false)

  // Expand card in place: expanded controls become interactive and chevron marks open.
  fireEvent.click(trigger)
  expect(toggled).toEqual([true])
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(panel.getAttribute('data-state')).toBe('open')
  expect(panel.hasAttribute('inert')).toBe(false)
  expect(screen.getByRole('button', { name: 'Mark task done' })).toBeTruthy()
  expect(container.querySelector('[data-slot="card-chevron"]')!.hasAttribute('data-expanded')).toBe(true)

  // One pass of light (`Attention`): still on the first render, once per change of its trigger, gone when it ends.
  const news = (version: number | null, around = false, animated = true) =>
    around ? (
      <Attention trigger={version} animated={animated}><Button>Updates</Button></Attention>
    ) : (
      <Card><Attention trigger={version} toward="end" animated />Balance</Card>
    )
  const lit = render(news(1))
  const light = () => lit.container.querySelector<HTMLElement>('[data-slot="attention-light"]')
  expect(light()).toBeNull()
  lit.rerender(news(2))
  expect(light()!.parentElement!.getAttribute('data-slot')).toBe('card')
  expect(light()!.getAttribute('aria-hidden')).toBe('true')
  expect(light()!.getAttribute('data-toward')).toBe('end')
  fireEvent.animationEnd(light()!)
  expect(light()).toBeNull()
  // Nothing new (the same value, or none) passes no light; around a control it is a wrapper that holds the control.
  lit.rerender(news(2))
  lit.rerender(news(null))
  expect(light()).toBeNull()
  lit.rerender(news(3, true))
  lit.rerender(news(4, true))
  expect(light()!.parentElement!.getAttribute('data-slot')).toBe('attention')
  expect(light()!.previousElementSibling).toBe(lit.getByRole('button', { name: 'Updates' }))
  fireEvent.animationEnd(light()!)

  lit.rerender(news(5, true))
  expect(light()).not.toBeNull()
  lit.rerender(news(5, true, false))
  expect(light()).toBeNull()
  lit.rerender(news(5, true))
  expect(light()).toBeNull()
  lit.rerender(news(6, true))
  expect(light()).not.toBeNull()

  // Switching to Calm preset turns spotlight and the passing light off automatically.
  act(() => {
    applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })
  })
  expect(card.hasAttribute('data-spotlight')).toBe(false)
  lit.rerender(news(7, true))
  expect(light()).toBeNull()
})
