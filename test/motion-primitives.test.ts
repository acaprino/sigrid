// @vitest-environment node
// Pure contract tests for Sigrid's Motion Primitives configurability bridge (`resolveMotionSpring`, `allowsMotionBlur`,
// `MOTION_PHYSICS`): preset resolution, damping-ratio preservation across pace/speed, bounce override and off-states.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import * as MotionSubpath from '../src/motion'
import { ENTRY_NAMES } from '../showcase/editor/entries'
import { applyMotionFeel, applyMotionSettings, motionVariables } from '../src/internal/motion'
import { animateChatArrival, morphDecisionStage, resolveChatArrival, tr } from '../src/internal/motion-impl'
import {
  DEFAULT_MOTION_SETTINGS,
  MOTION_PHYSICS,
  MOTION_TRAVEL,
  allowsMotionBlur,
  MOTION_TIMES,
  MOTION_TIMING,
  movementMs,
  registryVariables,
  resolveMotionSpring,
  type MotionSettings,
} from '../src/internal/motion-registry'

const dampingRatio = (k: number, c: number, m: number) => c / (2 * Math.sqrt(k * m))

describe('shared motion timings', () => {
  test('per-gesture speed composes with global pace on the way down and back up', () => {
    try {
      applyMotionFeel({ pace: 1.5 })
      applyMotionSettings({ speed: { press: 2, 'row-exit': 0.5 } })
      expect(tr('press').duration).toBe(0.27)
      expect(tr('release').duration).toBe(0.42)
      expect(tr('leave').duration).toBe(0.068)
      applyMotionSettings({ off: ['press'] })
      expect(tr('press').duration).toBe(0)
    } finally {
      applyMotionFeel({ pace: 1 })
      applyMotionSettings(DEFAULT_MOTION_SETTINGS)
    }
  })

  test('Rich distinguishes surface sizes, preserves the shorter Calm timings and keeps keyboard changes instant', () => {
    const times = (preset: MotionSettings['preset']) =>
      (['popup', 'dialog', 'drawer', 'nav-page', 'tab-panel'] as const).map(name => movementMs(name, { ...DEFAULT_MOTION_SETTINGS, preset }))
    expect(times('premium')).toEqual([190, 280, 340, 340, 0])
    expect(times('calm')).toEqual([140, 140, 190, 190, 0])
    expect(times('quiet')).toEqual([0, 0, 0, 0, 0])
    const fluent = { ease: 'fluent', pace: 1 } as const
    const vars = motionVariables(fluent)
    expect(vars['--motion-surface-ease']).toMatch(/^linear\(/)
    for (const flat of [
      motionVariables(fluent, { ...DEFAULT_MOTION_SETTINGS, effects: { bounce: false } }),
      motionVariables({ ...fluent, ease: 'ease-in-out' }),
      motionVariables(fluent, { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' }),
    ]) expect(flat['--motion-surface-ease']).toBe(flat['--motion-ease-enter'])
  })

  test('the choices of a menu arrive in sequence only where their movement and the stagger both play', () => {
    const arrival = (options: Partial<MotionSettings> = {}, pace = 1) => {
      const vars = registryVariables({ ...DEFAULT_MOTION_SETTINGS, ...options }, pace)
      return [vars['--motion-t-popup-items'], vars['--motion-stagger-popup']]
    }
    const still = ['0ms', '0ms']
    expect(arrival()).toEqual(['140ms', '16ms'])
    expect(arrival({}, 2)).toEqual(['280ms', '32ms'])
    expect(arrival({ speed: { 'popup-items': 0.5 } })).toEqual(['70ms', '16ms'])
    expect(arrival({ off: ['popup-items'] })).toEqual(still)
    expect(arrival({ effects: { stagger: false } })).toEqual(still)
    expect(arrival({ preset: 'calm' })).toEqual(still)
    expect(arrival({ preset: 'calm', on: ['popup-items'] })).toEqual(still)
    expect(arrival({ preset: 'calm', on: ['popup-items'], effects: { stagger: true } })).toEqual(['140ms', '16ms'])
    expect(arrival({ preset: 'quiet', on: ['popup-items'], effects: { stagger: true } })).toEqual(still)
    // The last choice is in within a quarter of a second of the press, and before the surface of a Rich menu has settled twice.
    const { gap, max } = MOTION_TIMING.popupItems
    expect(gap * max + MOTION_TIMES.fast).toBeLessThanOrEqual(250)
  })

  test('disabling a press or detent also removes its scale at zero duration', () => {
    const feel = { ease: 'fluent', pace: 1 } as const
    const off = motionVariables(feel, { ...DEFAULT_MOTION_SETTINGS, off: ['press', 'detent'] })
    for (const scale of ['press', 'press-small', 'press-wide', 'detent'] as const) {
      expect(off[`--motion-scale-${scale}`]).toBe('1')
    }
    expect(motionVariables(feel, { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })['--motion-scale-detent']).toBe('1')
  })

  test('unbounded selection and hover markers are critically damped while local layout springs stay bounded', () => {
    const { calm, follow, layout } = MOTION_PHYSICS
    expect(dampingRatio(calm.stiffness, calm.damping, calm.mass)).toBeGreaterThanOrEqual(1)
    expect(dampingRatio(follow.stiffness, follow.damping, follow.mass)).toBeGreaterThanOrEqual(1)
    expect(resolveMotionSpring('tab-pill', 'calm', DEFAULT_MOTION_SETTINGS, 1)).toEqual({ type: 'spring', ...calm })
    expect(resolveMotionSpring('hover-follow', 'follow', DEFAULT_MOTION_SETTINGS, 1)).toEqual({ type: 'spring', ...follow })

    const ratio = dampingRatio(layout.stiffness, layout.damping, layout.mass)
    const overshoot = ratio >= 1 ? 0 : Math.exp(-Math.PI * ratio / Math.sqrt(1 - ratio ** 2))
    expect(overshoot).toBeLessThan(0.07)
  })
})

describe('state easing stays under the motion shell', () => {
  test('every Tailwind transition utility waits for the motion switch and for the system', () => {
    // `transition-colors` alone eases with motion off, at Tailwind's own time and curve, and no setting of the
    // person's reaches it. The toolkit's form is `EASE_COLOURS` (lib/ease.ts): the utility behind `motion-safe:`,
    // and behind `[[data-motion]_&]:` unless the part reads the switch itself on the same line (`motion &&`).
    const src = join(__dirname, '..', 'src')
    const UTILITY = /(?<![\w\-])((?:[\w\-]+(?:\[[^\s'"`]*?\])?:|\[[^\s'"`]*?\]:)*)transition-(?:colors|opacity|all|transform|shadow|\[[^\]]+\])(?![\w-])/g
    const found: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) walk(path)
        else if (/\.tsx?$/.test(entry.name)) {
          readFileSync(path, 'utf8').split('\n').forEach((line, index) => {
            if (/^\s*(\/\/|\*)/.test(line)) return
            const byScript = /(?:\bmotion|!reduceMotion)\s*&&/.test(line)
            for (const match of line.matchAll(UTILITY)) {
              const variants = match[1] ?? ''
              if (!variants.includes('motion-safe:') || !(byScript || variants.includes('[data-motion]'))) found.push(`${path.slice(src.length + 1)}:${index + 1} ${match[0]}`)
            }
          })
        }
      }
    }
    walk(src)
    expect(found).toEqual([])
  })
})

describe('resolveMotionSpring bridges Motion Primitives physics to Sigrid settings', () => {
  test('the colour fan respects the surface spring, pace, speed, Minimal and its own switch', () => {
    const fan = (options: Partial<MotionSettings>, pace = 1) =>
      resolveMotionSpring('color-fan', 'surface', { ...DEFAULT_MOTION_SETTINGS, ...options }, pace)
    expect(fan({})).toEqual({ type: 'spring', ...MOTION_PHYSICS.surface })
    expect(fan({ preset: 'calm' }, 2)).toEqual({ type: 'spring', bounce: 0, duration: 0.38 })
    expect(fan({ speed: { 'color-fan': 0.5 } }, 2)).toEqual(fan({}))
    expect(fan({ preset: 'quiet' })).toEqual({ duration: 0 })
    expect(fan({ off: ['color-fan'] })).toEqual({ duration: 0 })
  })

  test('Rich preset resolves real physical springs from MOTION_PHYSICS and permits subtle blur', () => {
    const spring = resolveMotionSpring('live', 'digit', DEFAULT_MOTION_SETTINGS, 1)
    expect(spring).toEqual({ type: 'spring', ...MOTION_PHYSICS.digit })
    expect(allowsMotionBlur(DEFAULT_MOTION_SETTINGS)).toBe(true)
  })

  test('scaling pace and per-movement speed preserves the exact damping ratio while adjusting stiffness', () => {
    const base = resolveMotionSpring('magnetic', 'magnetic', DEFAULT_MOTION_SETTINGS, 1)
    const slower = resolveMotionSpring('magnetic', 'magnetic', { ...DEFAULT_MOTION_SETTINGS, speed: { magnetic: 1.5 } }, 2)
    expect('stiffness' in base && 'stiffness' in slower).toBe(true)
    if (!('stiffness' in base) || !('stiffness' in slower)) return
    expect(slower.stiffness).toBeLessThan(base.stiffness)
    expect(slower.damping).toBeLessThan(base.damping)
    expect(dampingRatio(slower.stiffness, slower.damping, slower.mass)).toBeCloseTo(
      dampingRatio(base.stiffness, base.damping, base.mass),
      2,
    )
  })

  test('Calm preset and bounce=false resolve critically damped zero-bounce springs and disable blur', () => {
    const calm: MotionSettings = { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' }
    expect(allowsMotionBlur(calm)).toBe(false)
    const live = resolveMotionSpring('live', 'digit', calm, 1)
    expect(live).toEqual({ type: 'spring', bounce: 0, duration: 0.09 })
    expect(resolveMotionSpring('tab-pill', 'layout', calm, 1)).toEqual({ type: 'spring', bounce: 0, duration: 0.19 })

    const noBounce: MotionSettings = { ...DEFAULT_MOTION_SETTINGS, effects: { bounce: false } }
    const pill = resolveMotionSpring('tab-pill', 'layout', noBounce, 1)
    expect(pill).toEqual({ type: 'spring', bounce: 0, duration: 0.265 })
  })

  test('disabled, rich-only under Calm, and non-essential under Minimal resolve to instant duration: 0', () => {
    expect(resolveMotionSpring('magnetic', 'magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' }, 1)).toEqual({ duration: 0 })
    expect(resolveMotionSpring('spotlight', 'spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' }, 1)).toEqual({ duration: 0 })
    expect(resolveMotionSpring('live', 'digit', { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' }, 1)).toEqual({ duration: 0 })
    expect(resolveMotionSpring('tab-pill', 'layout', { ...DEFAULT_MOTION_SETTINGS, off: ['tab-pill'] }, 1)).toEqual({ duration: 0 })
    expect(resolveMotionSpring('press', 'layout', { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' }, 1)).toEqual({
      type: 'spring',
      bounce: 0,
      duration: 0.09,
    })
  })

  test('chat turn, block and chip arrivals map Motion Primitives blur-slide and stagger to Sigrid presets', () => {
    try {
      applyMotionFeel({ pace: 1 })
      applyMotionSettings(DEFAULT_MOTION_SETTINGS)

      const richTurn = resolveChatArrival('turn', 0)
      expect(richTurn.plays).toBe(true)
      expect(richTurn.dy).toBe(MOTION_TRAVEL.row)
      expect(richTurn.blur).toBe(true)
      expect(richTurn.spring).toEqual({ type: 'spring', ...MOTION_PHYSICS.layout })

      const richBlock = resolveChatArrival('block', 0)
      expect(richBlock.plays).toBe(true)
      expect(richBlock.dy).toBe(MOTION_TRAVEL.hint)
      expect(richBlock.blur).toBe(true)
      expect(richBlock.spring).toEqual({ type: 'spring', ...MOTION_PHYSICS.surface })

      const richChip2 = resolveChatArrival('chip', 2)
      expect(richChip2.plays).toBe(true)
      expect(richChip2.delay).toBeCloseTo((2 * MOTION_TIMING.stagger.gap) / 1000, 4)

      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })
      const calmTurn = resolveChatArrival('turn', 1)
      expect(calmTurn.plays).toBe(true)
      expect(calmTurn.blur).toBe(false)
      expect(calmTurn.delay).toBe(0)
      expect(calmTurn.spring).toEqual({ type: 'spring', bounce: 0, duration: 0.19 })

      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, off: ['note'] })
      expect(resolveChatArrival('block', 0).plays).toBe(false)

      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })
      expect(resolveChatArrival('turn', 0).plays).toBe(false)
      expect(resolveChatArrival('chip', 0).plays).toBe(false)
      expect(typeof animateChatArrival).toBe('function')
      expect(typeof morphDecisionStage).toBe('function')
    } finally {
      applyMotionFeel({ pace: 1 })
      applyMotionSettings(DEFAULT_MOTION_SETTINGS)
    }
  })
})

describe('@acaprino/sigrid/motion subpath exposes all 33 Motion Primitives in sync with ENTRY_NAMES', () => {
  test('every declared export exists on src/motion.ts and matches ENTRY_NAMES exactly', () => {
    const actual = Object.keys(MotionSubpath).sort()
    const declared = [...(ENTRY_NAMES['@acaprino/sigrid/motion'] ?? [])].sort()
    expect(actual).toEqual(declared)
    expect(actual).toEqual(
      expect.arrayContaining([
        'AnimatedBackground', 'AnimatedGroup', 'AnimatedNumber', 'BorderTrail', 'Cursor', 'GlowEffect',
        'ImageComparison', 'InView', 'InfiniteSlider', 'Magnetic', 'MorphingDialog', 'MorphingPopover',
        'MotionAccordion', 'MotionCarousel', 'MotionDialog', 'MotionDisclosure', 'MotionDock',
        'ProgressiveBlur', 'ScrollProgress', 'SlidingNumber', 'SpinningText', 'Spotlight',
        'TextEffect', 'TextLoop', 'TextMorph', 'TextRoll', 'TextScramble', 'TextShimmer',
        'TextShimmerWave', 'Tilt', 'ToolbarDynamic', 'ToolbarExpandable', 'TransitionPanel',
      ]),
    )
  })
})
