// @vitest-environment node
// The ADHD-first rules of motion (docs/motion.md, «ADHD-first motion») as contracts of the registry: the budget of
// every named movement in each preset, what Minimal keeps, the keyboard's stillness, how long a sequence may take,
// continuous motion as a movement of its own, and the three causes a person can hold still with one switch each.
import { describe, expect, test } from 'vitest'
import {
  DEFAULT_MOTION_SETTINGS,
  MOTION_CAUSES,
  MOTION_PRESET_NAMES,
  MOTION_TIMES,
  MOTION_TIMING,
  MOVEMENTS,
  MOVEMENTS_BY_CAUSE,
  MOVEMENT_NAMES,
  causePlays,
  movementMs,
  movementPlays,
  registryVariables,
  withCause,
  withMovement,
  type MotionPresetName,
  type MotionSettings,
  type MovementName,
  type MovementSpec,
} from '../src/internal/motion-registry'
import { DEFAULT_WORDS } from '../src/words'
import { ITALIAN_WORDS } from '../src/words-it'

const settings = (preset: MotionPresetName, own: Partial<MotionSettings> = {}): MotionSettings => ({ ...DEFAULT_MOTION_SETTINGS, preset, ...own })
const spec = (name: MovementName): MovementSpec => MOVEMENTS[name]
/** What answers a gesture: everything but the pass of light (a notice, once) and what has no end. */
const ANSWERS = MOVEMENT_NAMES.filter((name) => name !== 'attention' && spec(name).endless !== true)

describe('the budget of a movement', () => {
  test('nothing that answers a gesture outlasts 340 ms, and nothing in Calm outlasts 190 ms', () => {
    for (const name of ANSWERS) {
      expect(movementMs(name, settings('premium')), name).toBeLessThanOrEqual(MOTION_TIMES.peak)
      expect(movementMs(name, settings('calm')), name).toBeLessThanOrEqual(MOTION_TIMES.normal)
    }
  })

  test('a movement met many times a day never takes the peak time', () => {
    for (const name of ANSWERS) {
      if (spec(name).frequency !== 'often' || spec(name).richOnly) continue
      expect(movementMs(name, settings('premium')), name).toBeLessThanOrEqual(MOTION_TIMES.large)
    }
  })

  test('what is swept from the keyboard is still in every preset until the person turns it on', () => {
    const keyboard = MOVEMENT_NAMES.filter((name) => spec(name).frequency === 'keyboard')
    expect(keyboard.length).toBeGreaterThan(0)
    for (const name of keyboard) {
      for (const preset of MOTION_PRESET_NAMES) expect(movementMs(name, settings(preset)), `${name} in ${preset}`).toBe(0)
      expect(movementPlays(name, settings('premium', { on: [name] })), name).toBe(true)
    }
  })

  test('Minimal keeps the press, the colour of state, waiting and the hold, and nothing else', () => {
    expect(MOVEMENT_NAMES.filter((name) => movementPlays(name, settings('quiet')))).toEqual(['press', 'colour', 'busy', 'hold'])
    // Not even a movement the person opted into plays there.
    expect(movementPlays('loop', settings('quiet', { on: ['loop'] }))).toBe(false)
  })

  test('what arrives in sequence is all there within a third of a second', () => {
    const { stagger, popupItems } = MOTION_TIMING
    expect(popupItems.gap * (popupItems.max - 1) + movementMs('popup-items', settings('premium'))).toBeLessThanOrEqual(250)
    expect(stagger.gap * (stagger.max - 1) + movementMs('row-enter', settings('premium'))).toBeLessThanOrEqual(350)
    expect(stagger.max).toBeLessThanOrEqual(6)
    expect(popupItems.max).toBeLessThanOrEqual(6)
  })

  test('what leaves is quicker than what arrives', () => {
    for (const preset of ['premium', 'calm'] as const) {
      expect(movementMs('row-exit', settings(preset))).toBeLessThan(movementMs('row-enter', settings(preset)))
      // A menu, a window and a drawer leave in the toolkit's shortest time (`--motion-faster`, motion.css).
      for (const surface of ['popup', 'dialog', 'drawer'] as const) expect(MOTION_TIMES.faster).toBeLessThan(movementMs(surface, settings(preset)))
    }
  })
})

describe('continuous motion is a movement of its own', () => {
  test('what has no end plays in Rich, is opted into in Calm and is never essential', () => {
    const endless = MOVEMENT_NAMES.filter((name) => spec(name).endless === true)
    expect(endless).toEqual(['loop'])
    for (const name of endless) {
      expect(spec(name).essential).toBeUndefined()
      expect(spec(name).richOnly).toBe(true)
      expect(movementPlays(name, settings('premium'))).toBe(true)
      expect(movementPlays(name, settings('calm'))).toBe(false)
      expect(movementPlays(name, settings('calm', { on: [name] }))).toBe(true)
      expect(movementPlays(name, settings('premium', { off: [name] }))).toBe(false)
    }
  })

  test('the pass of light stays one pass: holding loops does not hold it, and the other way round', () => {
    const noLoops = withMovement('loop', false, settings('premium'))
    expect(movementPlays('attention', noLoops)).toBe(true)
    expect(movementPlays('loop', withMovement('attention', false, settings('premium')))).toBe(true)
  })

  test('the ring of a waiting button turns at the registry’s time, stretched by the pace', () => {
    expect(registryVariables(settings('premium'))['--motion-busy-turn']).toBe(`${MOTION_TIMING.busy.turn}ms`)
    expect(registryVariables(settings('quiet'), 1.5)['--motion-busy-turn']).toBe(`${MOTION_TIMING.busy.turn * 1.5}ms`)
    expect(registryVariables(settings('calm'))['--motion-t-loop']).toBe('0ms')
  })
})

describe('what moves without a decision is held by cause', () => {
  test('each cause names movements of the registry, none essential, none twice', () => {
    const all = MOTION_CAUSES.flatMap((cause) => MOVEMENTS_BY_CAUSE[cause])
    expect(new Set(all).size).toBe(all.length)
    for (const name of all) {
      expect(MOVEMENT_NAMES, name).toContain(name)
      expect(spec(name).essential, name).toBeUndefined()
    }
    expect(Object.keys(MOVEMENTS_BY_CAUSE)).toEqual([...MOTION_CAUSES])
  })

  test('holding a cause stills every movement of it and changes nothing else', () => {
    const kept = settings('premium', { speed: { popup: 1.5 }, effects: { bounce: false }, off: ['toast'], on: ['palette'] })
    for (const cause of MOTION_CAUSES) {
      const held = withCause(cause, false, kept)
      expect(causePlays(cause, held), cause).toBe(false)
      for (const name of MOVEMENTS_BY_CAUSE[cause]) expect(movementPlays(name, held), name).toBe(false)
      expect(held.preset).toBe('premium')
      expect(held.speed).toEqual(kept.speed)
      expect(held.effects).toEqual(kept.effects)
      expect(held.off).toContain('toast')
      expect(held.on).toContain('palette')
      const others = MOVEMENT_NAMES.filter((name) => !MOVEMENTS_BY_CAUSE[cause].includes(name))
      for (const name of others) expect(movementPlays(name, held), name).toBe(movementPlays(name, kept))
    }
  })

  test('letting a cause go returns it to what the preset says', () => {
    for (const preset of ['premium', 'calm'] as const) {
      for (const cause of ['pointer', 'elsewhere'] as const) {
        const back = withCause(cause, true, withCause(cause, false, settings(preset)))
        for (const name of MOVEMENTS_BY_CAUSE[cause]) expect(movementPlays(name, back), `${name} in ${preset}`).toBe(movementPlays(name, settings(preset)))
      }
    }
    // Calm keeps the pointer's lean and light for Rich: letting the pointer go does not bring them in.
    expect(movementPlays('magnetic', withCause('pointer', true, withCause('pointer', false, settings('calm'))))).toBe(false)
  })

  test('a cause the preset keeps still is opted into, and held again leaves no trace', () => {
    expect(causePlays('itself', settings('calm'))).toBe(false)
    const on = withCause('itself', true, settings('calm'))
    expect(causePlays('itself', on)).toBe(true)
    expect(on.on).toContain('loop')
    const off = withCause('itself', false, on)
    expect(causePlays('itself', off)).toBe(false)
    expect(off.on).not.toContain('loop')
    // Nothing is opted into in Minimal: only the essential plays there.
    expect(causePlays('itself', withCause('itself', true, settings('quiet')))).toBe(false)
  })
})

describe('the settings say what the registry does', () => {
  test('every cause and the loop have words in English and Italian', () => {
    for (const words of [DEFAULT_WORDS, ITALIAN_WORDS]) {
      const causes = words.motionChoice.causes
      expect(causes?.label).toBeTruthy()
      for (const cause of MOTION_CAUSES) {
        expect(causes?.items[cause].name, cause).toBeTruthy()
        expect(causes?.items[cause].note, cause).toBeTruthy()
      }
      expect(words.motionChoice.advanced.movements?.loop).toBeTruthy()
    }
  })

  test('the notes of the behaviours carry the registry’s own numbers', () => {
    for (const words of [DEFAULT_WORDS, ITALIAN_WORDS]) {
      const { stagger, swing } = words.motionChoice.effects.items
      expect(stagger.note).toContain(`${MOTION_TIMING.stagger.gap} ms`)
      expect(swing.note).toContain(`${MOTION_TIMING.reject.lively}px`)
      expect(swing.note).toContain(String(MOTION_TIMING.reject.calm))
    }
  })
})
