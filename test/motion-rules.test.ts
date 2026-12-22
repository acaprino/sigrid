// @vitest-environment node
// The ADHD-first rules of motion (docs/motion.md, «ADHD-first motion») as contracts of the registry: the budget of
// every named movement in each preset, what Minimal keeps, the keyboard's stillness, how long a sequence may take,
// continuous motion as a movement of its own, and the three causes a person can hold still with one switch each.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  DEFAULT_MOTION_SETTINGS,
  MOTION_CAUSES,
  MOTION_PHYSICS,
  MOTION_PRESET_NAMES,
  MOTION_SPRINGS,
  MOTION_TIMES,
  MOTION_TIMING,
  MOVEMENTS,
  MOVEMENTS_BY_CAUSE,
  MOVEMENT_NAMES,
  causePlays,
  movementMs,
  movementPlays,
  registryVariables,
  springEasing,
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
/** What answers a gesture: everything but the pass of light (a notice, once), the first filling of a figure (once on a page) and what has no end. */
const ANSWERS = MOVEMENT_NAMES.filter((name) => name !== 'attention' && name !== 'figure-fill' && spec(name).endless !== true)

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

describe('the figure that fills once is the other exception to the budget', () => {
  test('it lasts at most two seconds in Rich, ends, and is still in Calm and in Minimal', () => {
    expect(movementMs('figure-fill', settings('premium'))).toBe(MOTION_TIMING.figure)
    expect(MOTION_TIMING.figure).toBeGreaterThan(MOTION_TIMES.peak)
    expect(MOTION_TIMING.figure).toBeLessThanOrEqual(2000)
    for (const preset of ['calm', 'quiet'] as const) expect(movementMs('figure-fill', settings(preset)), preset).toBe(0)
    expect(spec('figure-fill').endless).toBeUndefined()
    expect(spec('figure-fill').essential).toBeUndefined()
    expect(spec('figure-fill').frequency).toBe('rare')
  })

  test('the person holds it by its name or with what moves by itself, and changes its speed', () => {
    expect(MOVEMENTS_BY_CAUSE.itself).toContain('figure-fill')
    expect(movementMs('figure-fill', withCause('itself', false, settings('premium')))).toBe(0)
    expect(movementMs('figure-fill', withMovement('figure-fill', false, settings('premium')))).toBe(0)
    expect(movementMs('figure-fill', settings('premium', { speed: { 'figure-fill': 0.5 } }))).toBe(MOTION_TIMING.figure / 2)
    // In Calm it is asked for by name, and Minimal never plays it.
    expect(movementMs('figure-fill', withMovement('figure-fill', true, settings('calm')))).toBe(MOTION_TIMING.figure)
    expect(movementMs('figure-fill', withMovement('figure-fill', true, settings('quiet')))).toBe(0)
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

const SRC_ROOT = join(__dirname, '..', 'src')

function walkFiles(dir: string, exts: readonly string[]): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full, exts))
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full)
  }
  return out
}

const relSrc = (full: string) => full.slice(SRC_ROOT.length + 1).replace(/\\/g, '/')

function splitTopLevelSelectors(selector: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i]
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1)
    else if (ch === ',' && depth === 0) {
      const part = selector.slice(start, i).trim()
      if (part) out.push(part)
      start = i + 1
    }
  }
  const last = selector.slice(start).trim()
  if (last) out.push(last)
  return out
}

describe('global motion anti-collision invariants', () => {
  const cssFiles = walkFiles(join(SRC_ROOT, 'styles'), ['.css'])
  const tsFiles = walkFiles(SRC_ROOT, ['.ts', '.tsx']).filter(
    (p) => !p.includes('emoji-packs') && !p.includes('icon-packs'),
  )

  test('shared-layout Highlight & HoverFollow containers isolate stacking, marks declare explicit z-layers, and host items never scale on :active', () => {
    // Slots that host a shared-layout `<Highlight>` pill/ring/bar across siblings.
    const SHARED_PILL_HOST_SLOTS = [
      'tabs-trigger',
      'toggle-group-item',
      'pill-bar-item',
      'toolbar-tab',
      'document-tab',
      'choice-card',
      'nav-item',
      'nav-item-surface',
      'nav-dock-item',
      'nav-strip-item',
    ]

    // 1. None of these slots may scale on `:active` in CSS (FLIP measures the shrunken rect and applies 1/scale rebound,
    //    while CSS `scale` forms an item-level stacking context that traps `-z-10` pills over earlier sibling labels).
    const activeScaleViolations: string[] = []
    for (const file of cssFiles) {
      const rel = relSrc(file)
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const block of text.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
        const rawSelector = block[1]?.trim() ?? ''
        const body = block[2] ?? ''
        if (!/\bscale\s*:/.test(body)) continue
        for (const sub of splitTopLevelSelectors(rawSelector)) {
          if (!/(?::active|\[data-active\])/.test(sub)) continue
          // Press `scale` belongs exclusively in `motion.css` under `@media (prefers-reduced-motion: no-preference)` and `:root[data-motion]`,
          // and never on `[data-slot="button"]` (whose press scale is owned by `motion.pressable` in JS).
          if (rel !== 'styles/theme/motion.css') {
            activeScaleViolations.push(`${rel} sets :active scale outside motion.css: ${sub}`)
          }
          const positive = sub.replace(/:not\([^)]*\)/g, '')
          if (positive.includes('data-slot="button"')) {
            activeScaleViolations.push(`${rel} collides CSS :active scale with Button JS pressable(): ${sub}`)
          }
          for (const slot of SHARED_PILL_HOST_SLOTS) {
            if (positive.includes(`data-slot="${slot}"`)) {
              activeScaleViolations.push(`${rel}: ${sub}`)
            }
          }
          // Every generic `:active { scale }` rule on standalone controls must honor `[data-no-press-scale]`
          // unless it scales an inner non-layout child handle/readout (`rotary-dial-value`, `image-compare-handle`, `color-picker-*-thumb`).
          const scalesInnerChild = /\[data-slot="(?:rotary-dial-value|image-compare-handle|color-picker-(?:area|hue)-thumb)"\]\s*$/.test(sub)
          if (!scalesInnerChild && !sub.includes('data-no-press-scale')) {
            activeScaleViolations.push(`${rel} missing :not(..., [data-no-press-scale]): ${sub}`)
          }
        }
      }
    }
    expect(activeScaleViolations).toEqual([])

    // 2. Every TSX file rendering `<*.Highlight`, `<*.HoverHighlight` or `NavMarkContext.Provider` must isolate its
    //    container stacking context, and every `<*.Highlight` / `<*.HoverHighlight` must declare `-z-10` or `z-10`.
    const stackingViolations: string[] = []
    for (const file of tsFiles) {
      if (!file.endsWith('.tsx')) continue
      const text = readFileSync(file, 'utf8')
      const usesHighlight = /<(?:motion|marked)\.(?:Highlight|HoverHighlight)\b/.test(text)
      const usesSharedMark = usesHighlight || /\bNavMarkContext\.Provider\b/.test(text)
      const usesHoverFollow = /<HoverFollow\b/.test(text)
      if (!usesSharedMark && !usesHoverFollow) continue
      const rel = relSrc(file)
      if (usesSharedMark && !/\bisolate\b|isolation\s*=\s*["']isolate["']/.test(text)) {
        stackingViolations.push(`${rel}: missing container isolate for shared Highlight/HoverHighlight`)
      }
      if (usesHighlight && !/-z-10|\bz-10\b/.test(text)) {
        stackingViolations.push(`${rel}: <Highlight> missing explicit -z-10 or z-10 layer`)
      }
      if (/\bactive:scale-/.test(text)) {
        stackingViolations.push(`${rel}: active:scale-* forbidden in shared-layout Highlight/HoverFollow file`)
      }
    }
    expect(stackingViolations).toEqual([])

    // 3. Generic `layoutId` wrappers (`AnimatedBackground`, `MorphingDialogTrigger`, `MorphingPopoverTrigger`) stamp
    //    `data-no-press-scale` and `pressable()` in `motion-impl.tsx` bails out when inside `[data-no-press-scale]`.
    expect(readFileSync(join(SRC_ROOT, 'components', 'motion', 'layout.tsx'), 'utf8')).toContain("'data-no-press-scale'")
    expect(readFileSync(join(SRC_ROOT, 'components', 'motion', 'overlays.tsx'), 'utf8')).toContain('data-no-press-scale')
    expect(readFileSync(join(SRC_ROOT, 'internal', 'motion-impl.tsx'), 'utf8')).toContain('[data-no-press-scale]')
  })

  test('no CSS rule flips transform-origin on a transient state or collides :active scale transitions with 0% scale keyframes or resting attributes', () => {
    const keyframesWithZeroScale = new Set<string>()
    for (const file of cssFiles) {
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?\n\})/g)) {
        const name = match[1]!
        const body = match[2]!
        if (/(?:0%|from)\s*\{[^}]*\bscale\s*:/.test(body)) keyframesWithZeroScale.add(name)
      }
    }
    expect(keyframesWithZeroScale.size).toBeGreaterThan(0)

    const transientOriginViolations: string[] = []
    const activeScaledSlots = new Set<string>()
    const animatedZeroScaleSlots = new Map<string, string>()

    for (const file of cssFiles) {
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const block of text.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
        const selector = block[1]?.trim() ?? ''
        const body = block[2] ?? ''

        // Setting `transform-origin` exclusively on `:active` / `:hover` / `:focus` / `[data-active]` / `[data-dragging]`
        // snaps the origin in 0ms on release while `scale` or `transform` is still mid-transition.
        if (/\btransform-origin\s*:/.test(body) && /(?::active|:hover|:focus|\[data-active\]|\[data-dragging\])/.test(selector)) {
          transientOriginViolations.push(`${relSrc(file)}: ${selector}`)
        }

        if (/\bscale\s*:/.test(body)) {
          for (const sub of splitTopLevelSelectors(selector)) {
            if (!/(?::active|\[data-active\])/.test(sub)) continue
            const positive = sub.replace(/:not\([^)]*\)/g, '')
            for (const slotMatch of positive.matchAll(/data-slot="([\w-]+)"/g)) {
              activeScaledSlots.add(slotMatch[1]!)
            }
          }
        }

        const animMatch = body.match(/\banimation(?:-name)?\s*:\s*([\w-]+)/)
        if (animMatch && keyframesWithZeroScale.has(animMatch[1]!)) {
          for (const sub of splitTopLevelSelectors(selector)) {
            // Synthetic keyboard/palette command pulse on `button` fires only when pointer `pressable` is idle.
            if (sub.includes('data-interaction="pulse"')) continue
            const positive = sub.replace(/:not\([^)]*\)/g, '')
            // Avoid matching ancestor slots when a descendant child element is animated (`[data-slot="button"] [data-icon]`).
            const tail = positive.split(/\s+|>|\+|~/).pop() ?? positive
            for (const slotMatch of tail.matchAll(/data-slot="([\w-]+)"/g)) {
              animatedZeroScaleSlots.set(slotMatch[1]!, `${relSrc(file)}: ${sub} -> ${animMatch[1]}`)
            }
          }
        }
      }
    }

    expect(transientOriginViolations).toEqual([])
    const dualScaleCollisions = [...activeScaledSlots].filter((slot) => animatedZeroScaleSlots.has(slot))
    expect(dualScaleCollisions.map((s) => `${s} (${animatedZeroScaleSlots.get(s)})`)).toEqual([])

    // Bare `[data-pop]` in `motion.css` must exclude `[data-slot="button"]`, which mounts `data-pop` at rest for `pop-burst`.
    const motionCss = readFileSync(join(SRC_ROOT, 'styles', 'theme', 'motion.css'), 'utf8')
    expect(motionCss).toContain('[data-pop]:not([data-slot="button"])')
    expect(motionCss).not.toMatch(/&\s*\[data-pop\]\s*\{/)
  })

  test('unbounded markers stay critically damped and Switch bounce stays opt-in and strictly inside the 2px track inset', () => {
    const ratio = (s: { stiffness: number; damping: number; mass: number }) =>
      s.damping / (2 * Math.sqrt(s.stiffness * s.mass))
    const overshootFraction = (s: { stiffness: number; damping: number; mass: number }) => {
      const z = ratio(s)
      return z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z))
    }

    // Critically damped `calm` and `follow` springs: zero rebound regardless of 40px or 600px travel distance.
    expect(ratio(MOTION_PHYSICS.calm)).toBeGreaterThanOrEqual(1)
    expect(overshootFraction(MOTION_PHYSICS.calm)).toBe(0)
    expect(ratio(MOTION_PHYSICS.follow)).toBeGreaterThanOrEqual(1)
    expect(overshootFraction(MOTION_PHYSICS.follow)).toBe(0)
    // Hover glide stays within its fast pointer budget (`faster`, ~90 ms) instead of dragging like a slow surface spring.
    expect(springEasing(MOTION_PHYSICS.follow).ms).toBeLessThanOrEqual(110)

    const motionImpl = readFileSync(join(SRC_ROOT, 'internal', 'motion-impl.tsx'), 'utf8')
    expect(motionImpl).toContain("motionSpring('tab-pill', 'calm')")
    expect(motionImpl).toContain("motionSpring('hover-follow', 'follow')")
    expect(motionImpl).toContain("motionSpring('reveal', 'calm')")

    // Navigation lists (`Sidebar`, `Rail`, `Drawer`, `NavList`) paint hover immediately instead of mounting HoverFollow.
    for (const file of ['sidebar.tsx', 'rail.tsx', 'drawer.tsx', 'nav-list.tsx']) {
      expect(readFileSync(join(SRC_ROOT, 'layout', file), 'utf8'), file).not.toContain('<HoverFollow')
    }

    // Quiet chrome suppresses CSS `:hover` fills inside `[data-hover-follow]` so HoverFollow never doubles up.
    const chromeCss = readFileSync(join(SRC_ROOT, 'styles', 'theme', 'chrome.css'), 'utf8')
    expect(chromeCss).toContain('[data-hover-follow]')

    // `Switch bouncy` analytical peak overshoot across the widest thumb travel (`lg`: 26px - 2px = 24px) must be visible
    // (> 0.5px) yet strictly less than the 2px track inset (< 1.6px) so the thumb never pokes outside the border.
    const lgTravelPx = 24
    const bouncyOvershootPx = lgTravelPx * overshootFraction(MOTION_SPRINGS.bouncy)
    expect(bouncyOvershootPx).toBeGreaterThan(0.5)
    expect(bouncyOvershootPx).toBeLessThan(1.6)

    // Plain (non-bouncy) moving switch thumb must never reference a spring timing function.
    const motionCss = readFileSync(join(SRC_ROOT, 'styles', 'theme', 'motion.css'), 'utf8')
    const plainThumbBlock = motionCss.match(/\[data-slot="switch-thumb"\]\[data-moving\]\s*\{([^}]+)\}/)
    expect(plainThumbBlock?.[1]).toBeTruthy()
    expect(plainThumbBlock?.[1]).not.toContain('--motion-spring')
  })

  test('no React state updater invokes parent callbacks inside the render-phase updater function', () => {
    const NON_STATE_SETTERS = new Set(['setTimeout', 'setInterval', 'setImmediate', 'setProperty', 'setAttribute'])
    const violations: string[] = []
    for (const file of tsFiles) {
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(/\b(set[A-Z]\w*)\s*\(\s*\([^)]*\)\s*=>\s*\{([\s\S]*?)\}\s*\)/g)) {
        const fn = match[1]!
        const body = match[2]!
        if (NON_STATE_SETTERS.has(fn)) continue
        if (/\bon[A-Z]\w*\s*\(|\b\w*Ref\.current\?\.\(/.test(body)) {
          const line = text.slice(0, match.index).split('\n').length
          violations.push(`${relSrc(file)}:${line} (${fn})`)
        }
      }
    }
    expect(violations).toEqual([])
  })
})
