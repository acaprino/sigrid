// A colour of its own (`color`): the owner's rule of 2026-12-02, a part takes the colour the app gives it. What
// matters: every part that takes it says so on its root in the one way `theme.css` reads (the palette's place, or the
// colour itself), what is not a colour is left out, the colour never reaches the page as an attribute of its own, and
// a part keeps what it does (its role, its state, its value).
import { render, screen } from '@testing-library/react'
import type * as React from 'react'
import { describe, expect, test } from 'vitest'
import { COLORS } from '../src'
import { Sparkline, Steps } from '../src/components'
import { Badge, Button, Checkbox, LevelMeter, RadioGroup, RadioGroupItem, Slider, Switch } from '../src/primitives'

// A dark red that is not one of the palette's: a colour an app brings.
const OWN = `#${'7a1f2b'}`

const PARTS: readonly (readonly [name: string, slot: string, draw: (color: string) => React.ReactElement])[] = [
  ['Button', 'button', (color) => <Button color={color}>Save</Button>],
  ['Badge', 'badge', (color) => <Badge color={color}>New</Badge>],
  ['Checkbox', 'checkbox', (color) => <Checkbox aria-label="Done" defaultChecked color={color} />],
  ['Switch', 'switch', (color) => <Switch aria-label="On" defaultChecked color={color} />],
  ['Slider', 'slider', (color) => <Slider aria-label="Level" value={3} min={0} max={10} onValueChange={() => {}} color={color} />],
  ['LevelMeter', 'level-meter', (color) => <LevelMeter label="Level" levels={[0.2, 0.6]} color={color} />],
  [
    'RadioGroup',
    'radio-group',
    (color) => (
      <RadioGroup aria-label="Size" defaultValue="a" color={color}>
        <RadioGroupItem value="a">A</RadioGroupItem>
      </RadioGroup>
    ),
  ],
  ['Sparkline', 'sparkline', (color) => <Sparkline label="Trend" values={[1, 3, 2]} color={color} />],
]

describe('a colour of its own', () => {
  for (const [name, slot, draw] of PARTS) {
    test(`${name}: one of the palette goes by its place, any other colour as given, and what is not a colour is left out`, () => {
      const { container, rerender } = render(draw(COLORS[10]))
      const root = () => container.querySelector(`[data-slot="${slot}"]`) as HTMLElement
      expect(root().hasAttribute('data-own-color')).toBe(true)
      expect(root().getAttribute('data-mark-hue')).toBe('11')
      expect(root().style.getPropertyValue('--mark-dot')).toBe('')
      expect(container.querySelector('[color]')).toBeNull()

      rerender(draw(OWN))
      expect(root().hasAttribute('data-own-color')).toBe(true)
      expect(root().hasAttribute('data-mark-hue')).toBe(false)
      expect(root().style.getPropertyValue('--mark-dot')).toBe(OWN)

      rerender(draw('tomato; background: url(x)'))
      expect(root().hasAttribute('data-own-color')).toBe(false)
      expect(root().style.getPropertyValue('--mark-dot')).toBe('')
    })
  }

  test('Steps: the path carries the colour, and the step on the screen is still the current one', () => {
    const { container } = render(<Steps aria-label="Signup" current={1} steps={[{ label: 'Account' }, { label: 'Plan' }]} color={COLORS[0]} />)
    const root = container.querySelector('[data-own-color]') as HTMLElement
    expect(root.getAttribute('data-mark-hue')).toBe('1')
    expect(root.querySelector('[data-slot="steps"]')).not.toBeNull()
    expect(container.querySelector('[aria-current="step"]')!.textContent).toContain('Plan')
  })

  test('a button keeps the style the app passed beside its colour', () => {
    render(
      <Button color={OWN} style={{ minWidth: 120 }}>
        Save
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button.style.getPropertyValue('--mark-dot')).toBe(OWN)
    expect(button.style.minWidth).toBe('120px')
  })

  test('a badge with a colour is that colour: the tone gives way', () => {
    const { container } = render(
      <Badge tone="success" color={COLORS[0]}>
        Proteins
      </Badge>,
    )
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement
    expect(badge.hasAttribute('data-tone')).toBe(false)
    expect(badge.getAttribute('data-mark-hue')).toBe('1')
  })

  test('the controls still say what they are and their state', () => {
    render(
      <>
        <Checkbox aria-label="Done" defaultChecked color={COLORS[0]} />
        <Switch aria-label="On" defaultChecked color={COLORS[0]} />
      </>,
    )
    expect((screen.getByRole('checkbox', { name: 'Done' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('switch', { name: 'On' }) as HTMLInputElement).checked).toBe(true)
  })
})
