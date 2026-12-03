// The registry of the toolkit's movements (`src/internal/motion-registry.ts`) and the person's settings over it: which
// movement plays, how long it takes, which behaviour is on, what is read back from what an app kept, the first paint of
// the stylesheet against the registry, and `MotionChoice`, where a person changes all of it.
import { readFileSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test } from 'vitest'
import { MotionChoice, type KeptMotion, type MotionChoiceText } from '../src/assemblies'
import {
  DEFAULT_MOTION_SETTINGS,
  MOTION_EFFECTS,
  MOTION_PRESETS,
  MOTION_PRESET_NAMES,
  MOTION_SPEED,
  MOTION_TIMES,
  MOVEMENTS,
  MOVEMENT_GROUPS,
  MOVEMENT_NAMES,
  effectPlays,
  movementMs,
  movementPlays,
  movementVariable,
  readMotionSettings,
  registryVariables,
  type MotionSettings,
  type MovementName,
  type MovementSpec,
} from '../src/internal/motion-registry'
import { root, settle } from './helpers'

const spec = (name: MovementName): MovementSpec => MOVEMENTS[name]
const withSettings = (part: Partial<MotionSettings>): MotionSettings => ({ ...DEFAULT_MOTION_SETTINGS, ...part })
const keyboard = MOVEMENT_NAMES.filter((name) => spec(name).frequency === 'keyboard')
const everyday = MOVEMENT_NAMES.filter((name) => spec(name).frequency !== 'keyboard')

describe('which movement plays', () => {
  test('every movement takes one of the registry\'s times and belongs to a group', () => {
    for (const name of MOVEMENT_NAMES) {
      expect(Object.keys(MOTION_TIMES), name).toContain(spec(name).time)
      expect(MOVEMENT_GROUPS, name).toContain(spec(name).group)
    }
  })

  test('a movement swept from the keyboard is still until the person turns it on', () => {
    expect(keyboard.length).toBeGreaterThan(0)
    for (const name of keyboard) {
      expect(movementPlays(name), name).toBe(false)
      expect(movementMs(name), name).toBe(0)
      expect(movementPlays(name, withSettings({ on: [name] })), name).toBe(true)
    }
  })

  test('a movement the person turned off does not play, and takes no time', () => {
    for (const name of everyday) {
      expect(movementPlays(name), name).toBe(true)
      const off = withSettings({ off: [name] })
      expect(movementPlays(name, off), name).toBe(false)
      expect(movementMs(name, off), name).toBe(0)
      expect(registryVariables(off)[movementVariable(name)], name).toBe('0ms')
    }
  })

  test('the quiet preset keeps only what answers a press', () => {
    const quiet = withSettings({ preset: 'quiet' })
    for (const name of everyday) expect(movementPlays(name, quiet), name).toBe(spec(name).essential === true)
  })

  test('no movement of any preset is longer than the longest time', () => {
    for (const preset of MOTION_PRESET_NAMES) {
      for (const name of MOVEMENT_NAMES) expect(movementMs(name, withSettings({ preset, on: [...keyboard] })), `${preset} ${name}`).toBeLessThanOrEqual(MOTION_TIMES.peak)
    }
  })

  test('Calm keeps default spring settling within its advertised time', () => {
    const calm = withSettings({ preset: 'calm' })
    for (const name of MOVEMENT_NAMES) expect(movementMs(name, calm), name).toBeLessThanOrEqual(MOTION_TIMES.normal)
    expect(registryVariables(calm)['--motion-spring-ms']).toBe(`${MOTION_TIMES.normal}ms`)
  })
})

describe('the speed of one movement', () => {
  test('it multiplies that movement\'s time and no other', () => {
    const own = movementMs('drawer')
    const slow = withSettings({ speed: { drawer: 2 } })
    expect(movementMs('drawer', slow)).toBe(own * 2)
    expect(movementMs('popup', slow)).toBe(movementMs('popup'))
  })

  test('a speed read back from what was kept stays within its limits', () => {
    const read = readMotionSettings({ preset: 'calm', speed: { drawer: 50, popup: 0.01, nothing: 2, press: 'fast' } })
    expect(read.speed).toEqual({ drawer: MOTION_SPEED.max, popup: MOTION_SPEED.min })
  })
})

describe('the behaviours', () => {
  test('each follows the preset until the person switches it', () => {
    for (const effect of MOTION_EFFECTS) {
      expect(effectPlays(effect, withSettings({ preset: 'quiet' })), effect).toBe(false)
      expect(effectPlays(effect, withSettings({ preset: 'quiet', effects: { [effect]: true } })), effect).toBe(true)
      expect(effectPlays(effect, withSettings({ effects: { [effect]: false } })), effect).toBe(false)
    }
  })

  test('a behaviour turned off reaches the stylesheet as no delay and no growth', () => {
    const off = registryVariables(withSettings({ effects: { stagger: false, follow: false, bounce: false, swing: false } }))
    const on = registryVariables(withSettings({ effects: { stagger: true, follow: true, bounce: true, swing: true } }))
    expect(off['--motion-stagger']).toBe('0ms')
    expect(off['--motion-follow']).toBe('0ms')
    expect(on['--motion-stagger']).not.toBe('0ms')
    expect(on['--motion-follow']).not.toBe('0ms')
    expect(off['--motion-swing']).not.toBe(on['--motion-swing'])
    expect(off['--motion-spring-lively']).toBe(off['--motion-spring'])
    expect(on['--motion-spring-lively']).not.toBe(on['--motion-spring'])
  })

  test('what was kept is read back; what is not a behaviour or not a yes or a no is left out', () => {
    expect(readMotionSettings({ effects: { bounce: false, stagger: 'no', tilt: true } }).effects).toEqual({ bounce: false })
    expect(readMotionSettings(null)).toEqual(DEFAULT_MOTION_SETTINGS)
    expect(readMotionSettings({ preset: 'loud', off: ['drawer', 'nothing'] })).toMatchObject({ preset: DEFAULT_MOTION_SETTINGS.preset, off: ['drawer'] })
  })
})

test('the first paint of the stylesheet is the registry at its defaults', () => {
  const css = readFileSync(`${root}src/styles/theme.css`, 'utf8')
  for (const [name, value] of Object.entries(registryVariables())) expect(css, name).toContain(`${name}: ${value};`)
})

// --- MotionChoice. ---

const choice = (name: string) => ({ name, note: `About ${name}` })
const TEXT: MotionChoiceText = {
  label: 'Motion',
  hint: 'How the interface moves',
  enabled: choice('Animations'),
  presets: { premium: choice('Premium'), calm: choice('Calm'), quiet: choice('Quiet') },
  effects: { label: 'Behaviours', items: { bounce: choice('Bounce'), stagger: choice('Stagger'), follow: choice('Follow-through'), swing: choice('Wide refusal') } },
  ease: { label: 'Curve', options: { fluent: 'Fluent', 'ease-in-out': 'In and out', ease: 'Ease', 'ease-out': 'Out', 'ease-in': 'In' } },
  pace: { label: 'Pace', value: (pace) => `×${pace}` },
  advanced: {
    label: 'Each movement',
    groups: { press: 'Press', surfaces: 'Surfaces', navigation: 'Navigation', lists: 'Lists', feedback: 'Feedback', moments: 'Moments' },
    keyboard: 'Used from the keyboard',
    quiet: 'Only what answers a press',
    speed: { label: (movement) => `Speed of ${movement}`, options: { '0.5': 'Faster', '1': 'Its own', '1.5': 'Slower', '2': 'Slowest' } },
  },
}

function Host({ seen, movements }: { seen: (kept: KeptMotion) => void; movements?: readonly MovementName[] }) {
  const [kept, setKept] = useState<KeptMotion>({ enabled: true, settings: DEFAULT_MOTION_SETTINGS, ease: 'fluent', pace: 1 })
  seen(kept)
  return <MotionChoice value={kept} onChange={(next) => setKept((now) => ({ ...now, ...next }))} text={TEXT} movements={movements} />
}

describe('MotionChoice', () => {
  test('a scoped settings panel exposes only the selected individual movements and updates their shared values', async () => {
    let kept: KeptMotion | undefined
    render(<Host seen={(now) => (kept = now)} movements={['media-expand']} />)
    const expansion = screen.getByRole<HTMLInputElement>('switch', { name: MOVEMENTS['media-expand'].label })
    expect(screen.queryByRole('switch', { name: MOVEMENTS['row-restore'].label })).toBeNull()
    await settle(0)
    fireEvent.click(expansion)
    await settle(120)
    expect(kept?.settings.off).toContain('media-expand')
  })
  test('a behaviour is a switch that starts where the preset puts it and keeps the person\'s choice', async () => {
    let kept: KeptMotion | undefined
    render(<Host seen={(now) => (kept = now)} />)
    const bounce = screen.getByRole<HTMLInputElement>('switch', { name: 'Bounce' })
    expect(bounce.checked).toBe(MOTION_PRESETS[DEFAULT_MOTION_SETTINGS.preset].bounce)
    fireEvent.click(bounce)
    await settle(120)
    expect(kept?.settings.effects).toEqual({ bounce: !MOTION_PRESETS[DEFAULT_MOTION_SETTINGS.preset].bounce })
    expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Bounce' }).checked).toBe(!MOTION_PRESETS[DEFAULT_MOTION_SETTINGS.preset].bounce)
  })

  test('choosing a preset puts the behaviours back to what it says', async () => {
    let kept: KeptMotion | undefined
    render(<Host seen={(now) => (kept = now)} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Stagger' }))
    await settle(120)
    expect(kept?.settings.effects).not.toEqual({})
    fireEvent.click(screen.getByRole('radio', { name: /Calm/ }))
    await settle(120)
    expect(kept?.settings.preset).toBe('calm')
    expect(kept?.settings.effects).toEqual({})
  })

  test('under the quiet preset the behaviours are off and cannot be switched', async () => {
    render(<Host seen={() => undefined} />)
    fireEvent.click(screen.getByRole('radio', { name: /Quiet/ }))
    await settle(120)
    for (const name of ['Bounce', 'Stagger', 'Follow-through', 'Wide refusal']) {
      const control = screen.getByRole<HTMLInputElement>('switch', { name })
      expect(control.checked, name).toBe(false)
      expect(control.disabled, name).toBe(true)
    }
  })
})
