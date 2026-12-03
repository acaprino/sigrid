// A colour of its own (`color`): the owner's rule of 2026-12-02, a part takes the colour the app gives it. What
// matters: every part that takes it says so on its root in the one way `theme.css` reads (the palette's place, or the
// colour itself), in the toolkit's own colour system (a tint's Vivid scale, for light and for dark), what is not a colour is left out, the colour never reaches the page as an attribute of its own, and
// a part keeps what it does (its role, its state, its value).
import { render, screen } from '@testing-library/react'
import type * as React from 'react'
import { describe, expect, test } from 'vitest'
import { COLORS, HUE_NAMES, contrast, hueScale } from '../src'
import { hueFill } from '../src/hues'
import { ownColorAttrs } from '../src/internal/own-color'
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
    test(`${name}: a tint by its name or its colour of the palette, any other colour as given, and what is not a colour is left out`, () => {
      const { container, rerender } = render(draw('blue'))
      const root = () => container.querySelector(`[data-slot="${slot}"]`) as HTMLElement
      const blueLight = hueFill('blue', 'vivid', 'light')
      const blueDark = hueFill('blue', 'vivid', 'dark')
      expect(root().getAttribute('data-own-color')).toBe('hue')
      expect(root().getAttribute('data-hue')).toBe('blue')
      expect(root().style.getPropertyValue('--own-fill-l')).toBe(blueLight.fill)
      expect(root().style.getPropertyValue('--own-on-l')).toBe(blueLight.on)
      expect(root().style.getPropertyValue('--own-fill-d')).toBe(blueDark.fill)
      expect(root().style.getPropertyValue('--own-mark-l')).toBe(hueScale('blue', 'vivid', 'light').mark)
      expect(root().style.getPropertyValue('--own-text-d')).toBe(hueScale('blue', 'vivid', 'dark').steps[10])
      expect(root().style.getPropertyValue('--mark-dot')).toBe('')
      expect(container.querySelector('[color]')).toBeNull()

      // The colour of the palette the tint is named after is the same tint.
      rerender(draw(COLORS[10]))
      expect(root().getAttribute('data-hue')).toBe('blue')

      rerender(draw(OWN))
      expect(root().getAttribute('data-own-color')).toBe('given')
      expect(root().hasAttribute('data-hue')).toBe(false)
      expect(root().style.getPropertyValue('--mark-dot')).toBe(OWN)
      expect(root().style.getPropertyValue('--own-fill-l')).toBe('')

      rerender(draw('tomato; background: url(x)'))
      expect(root().hasAttribute('data-own-color')).toBe(false)
      expect(root().style.getPropertyValue('--mark-dot')).toBe('')
    })
  }

  test('Steps: the path carries the colour, and the step on the screen is still the current one', () => {
    const { container } = render(<Steps aria-label="Signup" current={1} steps={[{ label: 'Account' }, { label: 'Plan' }]} color={COLORS[0]} />)
    const root = container.querySelector('[data-own-color]') as HTMLElement
    expect(root.getAttribute('data-hue')).toBe('red')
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
    expect(badge.getAttribute('data-hue')).toBe('red')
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

  test('every named hue and raw luminous hex holds >= 3:1 for both borderless mark and icon foreground in light and dark', () => {
    for (const color of [...HUE_NAMES, '#ffc300', '#e4fd97', '#10b981', '#7a1f2b', '#7dd3fc']) {
      const style = ownColorAttrs(color).style as Record<string, string>
      const mark = color.startsWith('#') ? '--own-given-mark' : '--own-mark'
      for (const [scheme, bg] of [['l', '#ffffff'], ['d', '#2a2a2a']] as const) {
        const states = ['', '-hover', '-active'].map((state) => style[`${mark}${state}-${scheme}`]!)
        expect(new Set(states).size, `${color} ${scheme}`).toBe(3)
        for (const fill of states) {
          expect(contrast(fill, bg), `${color} ${scheme} mark`).toBeGreaterThanOrEqual(3)
          expect(contrast(style[`${mark}-on-${scheme}`]!, fill), `${color} ${scheme} mark icon`).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })
})
