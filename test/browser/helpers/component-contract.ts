// Shared Playwright contract helpers for per-component and system E2E specs.
// Verifies real browser rendering, console cleanliness, Web Audio synthesis, interaction events,
// live viewport & container resizing, touch targets, RTL, light/dark schemes, and Sigrid's `auditPage`.
import { expect, type Locator, type Page } from 'playwright/test'
import { auditPage, type AuditOptions } from '../../../bin/page-audit.mjs'
import { densityVariables, type DensityId } from '../../../src/density'
import { RESIZE_OBSERVER_LOOP } from './engines'

export type BenchScheme = 'light' | 'dark'
export type BenchDir = 'ltr' | 'rtl'
export type BenchMotion = 'off' | 'quiet' | 'calm' | 'premium'
export type { AuditOptions }

/** Start on the actual hit target so Chromium also exercises implicit touch capture and scrolling. */
export async function touchSwipe(
  page: Page,
  from: Locator,
  dx: number,
  options: { steps?: number; inset?: number; secondFinger?: boolean; onBeforeRelease?: () => Promise<void> } = {},
) {
  await from.scrollIntoViewIfNeeded()
  await waitFrames(page, 2)
  const box = await from.boundingBox()
  if (!box) throw new Error('Swipe target has no visible bounds')
  const x = box.x + (options.inset ?? box.width / 2)
  const y = box.y + box.height / 2
  const steps = options.steps ?? 10
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    for (let i = 1; i <= steps; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / steps, y, id: 1 }] })
    }
    await options.onBeforeRelease?.()
    if (options.secondFinger) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: x + dx, y, id: 1 }, { x: x + dx / 3, y, id: 2 }],
      })
    }
    // Release a stationary finger. Chromium suppresses the next tap after a high-velocity fling.
    await page.waitForTimeout(160)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await cdp.detach()
  }
}

/** Exercise a real press with motion off, including the release spring that could outlive a click. */
export async function pressWithoutMotion(trigger: Locator) {
  const page = trigger.page()
  await trigger.hover()
  const moving = () => trigger.evaluate(el => el.getAnimations({ subtree: true })
    .filter(a => a.playState === 'running' && a.timeline === document.timeline)
    .map(a => a.effect?.getTiming().duration))
  await page.mouse.down()
  try {
    await page.waitForTimeout(80)
    expect(await moving()).toEqual([])
  } finally {
    await page.mouse.up()
  }
  await waitFrames(page, 2)
  expect(await moving()).toEqual([])
}

/**
 * A sample of a colour (a swatch, the dot of a label) is data: in the high contrast colours of the system it keeps its
 * colour and has an edge in the system's ink. Repainted by the system it would be an empty shape.
 */
export async function expectSamplesKeepColor(samples: Locator): Promise<void> {
  const page = samples.page()
  const look = () => samples.evaluateAll((all) => {
    const ink = document.createElement('i')
    ink.style.color = 'CanvasText'
    document.body.append(ink)
    const canvasText = getComputedStyle(ink).color
    ink.remove()
    return all.map((el) => {
      const { backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(el)
      return { fill: backgroundColor, edged: borderTopWidth === '1px' && borderTopColor === canvasText }
    })
  })
  const before = await look()
  expect(before.length).toBeGreaterThan(0)
  expect(before.every(({ fill }) => fill !== 'rgba(0, 0, 0, 0)')).toBe(true)
  await page.emulateMedia({ forcedColors: 'active' })
  await waitFrames(page, 2)
  const forced = await look()
  await page.emulateMedia({ forcedColors: 'none' })
  await waitFrames(page, 2)
  expect(forced.map(({ fill }) => fill)).toEqual(before.map(({ fill }) => fill))
  expect(forced.every(({ edged }) => edged)).toBe(true)
}

/** What a person sees of a control: its fill, its edge, its ink and its shadow, as computed. */
export type PointerLook = { fill: string; edge: string; ink: string; shadow: string }

/**
 * The look of a control at rest, under the pointer and held down by a real press, which is then let go away from it so
 * nothing is activated. `at: 'end'` puts the pointer on the last pixels of the target (the words of a labelled control)
 * and `painted` is the part that answers, when it is not the target itself. For benches with motion off or reduced.
 */
export async function pointerLooks(
  target: Locator,
  options: { at?: 'middle' | 'end'; painted?: Locator; pseudo?: string } = {},
): Promise<{ rest: PointerLook; hover: PointerLook; press: PointerLook }> {
  const page = target.page()
  const look = async (): Promise<PointerLook> => {
    await waitFrames(page, 2)
    return (options.painted ?? target).evaluate((el, pseudo) => {
      const style = getComputedStyle(el, pseudo)
      return { fill: style.backgroundColor, edge: style.borderTopColor, ink: style.color, shadow: style.boxShadow }
    }, options.pseudo)
  }
  await target.scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)
  const rest = await look()
  const box = await target.boundingBox()
  if (!box) throw new Error('The control has no visible bounds')
  await page.mouse.move(options.at === 'end' ? box.x + box.width - 4 : box.x + box.width / 2, box.y + box.height / 2)
  const hover = await look()
  await page.mouse.down()
  const press = await look()
  await page.mouse.move(0, 0)
  await page.mouse.up()
  return { rest, hover, press }
}

/** The three looks are three: the pointer changes the control, and the press changes it again. */
export function expectThreeLooks(looks: { rest: PointerLook; hover: PointerLook; press: PointerLook }, name: string): void {
  expect.soft(looks.hover, `${name}: under the pointer`).not.toEqual(looks.rest)
  expect.soft(looks.press, `${name}: pressed, after the pointer`).not.toEqual(looks.hover)
  expect.soft(looks.press, `${name}: pressed, after rest`).not.toEqual(looks.rest)
}

export type BenchSoundPatch = {
  enabled?: boolean
  pack?: string
  volume?: number
  respectReducedMotion?: boolean
}

export type RecordedInteractionEvent = {
  kind: string
  tone?: string
  cue?: string
  source?: string
  label?: string
}

export type AudioSpySnapshot = {
  contextsCreated: number
  oscillatorsStarted: number
  buffersStarted: number
  oscillatorTypes: string[]
}

export type OpenBenchOptions = {
  scheme?: BenchScheme
  dir?: BenchDir
  theme?: string
  motion?: BenchMotion
  width?: number
  fullscreen?: boolean
  sound?: boolean
  soundPack?: string
}

export type BenchSession = {
  stage: Locator
  errors: string[]
  audioRequests: string[]
  assertNoErrors: () => void
}

/**
 * Installs a lightweight Web Audio observer before page load to count real procedural nodes scheduled
 * (`OscillatorNode.start` / `AudioBufferSourceNode.start`) without mocking away the browser's AudioContext.
 */
export async function installAudioSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const log = {
      contextsCreated: 0,
      oscillatorsStarted: 0,
      buffersStarted: 0,
      oscillatorTypes: [] as string[],
    }
    ;(window as unknown as { __sigridAudioSpy?: typeof log }).__sigridAudioSpy = log

    const OscProto = window.OscillatorNode?.prototype
    if (OscProto && typeof OscProto.start === 'function') {
      const origStart = OscProto.start
      OscProto.start = function (this: OscillatorNode, ...args: Parameters<OscillatorNode['start']>) {
        log.oscillatorsStarted += 1
        log.oscillatorTypes.push(this.type)
        return origStart.apply(this, args)
      }
    }

    const BufProto = window.AudioBufferSourceNode?.prototype
    if (BufProto && typeof BufProto.start === 'function') {
      const origBufStart = BufProto.start
      BufProto.start = function (this: AudioBufferSourceNode, ...args: Parameters<AudioBufferSourceNode['start']>) {
        log.buffersStarted += 1
        return origBufStart.apply(this, args)
      }
    }

    const NativeCtx = window.AudioContext
    if (typeof NativeCtx === 'function') {
      const WrappedCtx = function (this: AudioContext, ...args: ConstructorParameters<typeof AudioContext>) {
        log.contextsCreated += 1
        return new NativeCtx(...args)
      } as unknown as typeof AudioContext
      WrappedCtx.prototype = NativeCtx.prototype
      window.AudioContext = WrappedCtx
    }
  })
}

/** Returns the current counts of real Web Audio nodes started since page load or last reset. */
export async function getAudioSpy(page: Page): Promise<AudioSpySnapshot> {
  return page.evaluate(() => {
    const log = (window as unknown as { __sigridAudioSpy?: AudioSpySnapshot }).__sigridAudioSpy
    if (!log) throw new Error('Call installAudioSpy(page) before openBench(page, ...)')
    return {
      contextsCreated: log.contextsCreated,
      oscillatorsStarted: log.oscillatorsStarted,
      buffersStarted: log.buffersStarted,
      oscillatorTypes: [...log.oscillatorTypes],
    }
  })
}

/** Resets oscillator/buffer counters on the installed Web Audio spy. */
export async function resetAudioSpy(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log = (window as unknown as { __sigridAudioSpy?: AudioSpySnapshot }).__sigridAudioSpy
    if (!log) return
    log.oscillatorsStarted = 0
    log.buffersStarted = 0
    log.oscillatorTypes = []
  })
}

const PACED = new WeakSet<Page>()

/**
 * Gives the page two frames before a key or a mouse button goes down. Playwright sends a key in the frame the last
 * click returned, and a part is not ready in that frame: Ark starts to listen for Escape and for a press outside one
 * or two frames after an overlay shows, and a roving group knows where the focus is a render after it moved. No
 * person is that fast, so a spec that loses a key there fails for nothing an app could meet. Every bench is paced.
 */
function paceInput(page: Page): void {
  if (PACED.has(page)) return
  PACED.add(page)
  const settle = () => waitFrames(page, 2)
  const { keyboard, mouse } = page
  const press = keyboard.press.bind(keyboard)
  const keyDown = keyboard.down.bind(keyboard)
  const type = keyboard.type.bind(keyboard)
  const mouseDown = mouse.down.bind(mouse)
  const click = mouse.click.bind(mouse)
  keyboard.press = async (...args) => { await settle(); return press(...args) }
  keyboard.down = async (...args) => { await settle(); return keyDown(...args) }
  keyboard.type = async (...args) => { await settle(); return type(...args) }
  mouse.down = async (...args) => { await settle(); return mouseDown(...args) }
  mouse.click = async (...args) => { await settle(); return click(...args) }
}

/**
 * Navigates to `/test-bench.html?part=<part>`, attaches listeners for uncaught page/console errors and
 * unexpected `.wav` audio network fetches, and waits for the lazy bench module to mount cleanly.
 */
export async function openBench(page: Page, part: string, options: OpenBenchOptions = {}): Promise<BenchSession> {
  const errors: string[] = []
  const audioRequests: string[] = []
  page.on('pageerror', (err) => {
    if (err.message !== RESIZE_OBSERVER_LOOP) errors.push(`pageerror: ${err.message}`)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  page.on('request', (req) => {
    if (/\.(wav|mp3|ogg|flac)\b|\/__sigrid\/sounds/i.test(req.url())) audioRequests.push(req.url())
  })

  const params = new URLSearchParams({ part })
  if (options.scheme) params.set('scheme', options.scheme)
  if (options.dir) params.set('dir', options.dir)
  if (options.theme) params.set('theme', options.theme)
  if (options.motion) params.set('motion', options.motion)
  if (options.width !== undefined) params.set('width', String(options.width))
  if (options.fullscreen) params.set('fullscreen', '1')
  if (options.sound) params.set('sound', 'on')
  if (options.soundPack) params.set('soundPack', options.soundPack)

  await page.goto(`/test-bench.html?${params.toString()}`)
  const stage = page.locator('[data-bench-stage]')
  await expect(page.locator(`[data-bench-ready="${part}"]`)).toBeVisible()
  await waitFrames(page, 2)
  paceInput(page)

  return {
    stage,
    errors,
    audioRequests,
    assertNoErrors: () => {
      expect(errors, 'Unexpected page or console errors').toEqual([])
    },
  }
}

/**
 * Escape on an open layer (a popover, a dialog), pressed once the layer listens for it. Ark gives the layer the focus,
 * and a frame later starts its own Escape handling, when it writes `--layer-index` on it: a key pressed while the layer
 * is only visible, or only focused, can be lost (4 of 60 presses on a focused popover, none once the mark is there).
 */
export async function escapeLayer(page: Page, layer: Locator): Promise<void> {
  await expect.poll(() => layer.evaluate((el: HTMLElement) => el.style.getPropertyValue('--layer-index'))).not.toBe('')
  await page.keyboard.press('Escape')
}

/** How a `ToolbarTab` draws the line of the chosen view: its `highlight`, still with motion off, sliding with motion on. */
export type TabLine = { left: string; right: string; top: string; bottom: string; height: string; color: string; radius: string; shadow: string; shown: boolean }

/** Reads the line of a `ToolbarTab` (or `BottomTab`), so the still and the sliding one can be compared at rest. */
export async function readTabLine(tab: Locator): Promise<TabLine> {
  return tab.evaluate((node) => {
    const mark = node.querySelector<HTMLElement>(':scope > [data-slot="highlight"]')
    const style = mark ? getComputedStyle(mark) : null
    return {
      left: style?.left ?? '', right: style?.right ?? '', top: style?.top ?? '', bottom: style?.bottom ?? '', height: style?.height ?? '',
      color: style?.backgroundColor ?? '', radius: style?.borderRadius ?? '', shadow: style?.boxShadow ?? '',
      shown: style !== null && style.display !== 'none',
    }
  })
}

/**
 * WCAG contrast of two CSS colours as the browser paints them (any syntax; a translucent first colour is laid over
 * the second). For a state a spec reads from computed styles: a ring on its ground, a thumb on its track.
 */
export async function contrastOf(page: Page, on: string, under: string): Promise<number> {
  return page.evaluate(([a, b]) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const paint = (colors: string[]) => {
      context.clearRect(0, 0, 1, 1)
      for (const color of colors) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
      }
      const [r, g, bl] = context.getImageData(0, 0, 1, 1).data
      const channel = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
      return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(bl!)
    }
    const front = paint([b!, a!])
    const back = paint([b!])
    return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
  }, [on, under])
}

/** The names of `Icon` that point along the line: the ones `chrome.css` mirrors by itself, and `chevron`, mirrored where it is used. */
const ALONG_THE_LINE = ['back', 'forward', 'reply', 'replyAll', 'undo', 'redo', 'send', 'external', 'signOut', 'moveLeft', 'moveRight', 'sidebarClose', 'sidebarOpen', 'chevron']

/**
 * The visible arrows of the bench that still point the left-to-right way once the page is right to left: mirrored twice
 * (an `rtl:` class on a name the theme mirrors by itself) or never. An arrow that points up or down stays as it is, and
 * so does one under a `dir="ltr"` of its own. `drawings` carries the drawings of the arrows from one bench to the next,
 * so a chrome glyph with the drawing of an `Icon` is found too.
 */
export async function arrowsAgainstReading(page: Page, drawings: Set<string>): Promise<string[]> {
  const read = () => page.evaluate(({ names, known }) => {
    const seen = new Set(known)
    for (const icon of document.querySelectorAll<HTMLElement>('[data-icon]')) {
      const svg = icon.querySelector('svg')
      if (svg && names.includes(icon.dataset['icon']!)) seen.add(svg.innerHTML)
    }
    const arrows = [...document.querySelectorAll('svg')].filter((svg) => seen.has(svg.innerHTML)).map((svg) => {
      let turn = new DOMMatrix()
      for (let el: Element | null = svg; el; el = el.parentElement) {
        const { rotate, scale, transform } = getComputedStyle(el)
        const [x = 1, y = x] = scale === 'none' ? [] : scale.split(' ').map(Number)
        turn = new DOMMatrix().rotate(rotate === 'none' ? 0 : parseFloat(rotate)).scale(x, y).multiply(new DOMMatrix(transform === 'none' ? '' : transform)).multiply(turn)
      }
      const slots: string[] = []
      for (let el = svg.parentElement; el && slots.length < 4; el = el.parentElement) {
        const name = el.dataset['icon'] ?? el.dataset['slot']
        if (name) slots.unshift(name)
      }
      // A picker of icons shows the drawing itself, whichever way the page reads.
      const fixed = svg.closest('[dir="ltr"]:not(html), [data-slot="emoji-picker"]') !== null
      return { along: turn.a, name: slots.join(' > '), fixed: fixed || !svg.checkVisibility({ visibilityProperty: true }) }
    })
    return { arrows, seen: [...seen] }
  }, { names: ALONG_THE_LINE, known: [...drawings] })
  const ltr = await read()
  for (const drawing of ltr.seen) drawings.add(drawing)
  await setBenchState(page, { dir: 'rtl' })
  const rtl = await read()
  await setBenchState(page, { dir: 'ltr' })
  expect(rtl.arrows.length, 'the same arrows in both directions').toBe(ltr.arrows.length)
  return ltr.arrows.flatMap(({ along, fixed, name }, at) => (!fixed && Math.abs(along) > 0.5 && along * rtl.arrows[at]!.along > 0 ? [name] : []))
}

/** Where the first line of text of a part is written: the foot of a box with no size put before it. */
export async function baselineOf(part: Locator): Promise<number> {
  return part.evaluate((el) => {
    const probe = document.createElement('span')
    probe.style.cssText = 'display:inline-block;width:0;height:0'
    el.prepend(probe)
    const { bottom } = probe.getBoundingClientRect()
    probe.remove()
    return bottom
  })
}

/** Waits N animation frames so ResizeObserver, Floating UI and CSS layout settle deterministically. */
export async function waitFrames(page: Page, count = 2): Promise<void> {
  await page.evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        let left = n
        const tick = () => {
          left -= 1
          if (left <= 0) resolve()
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
    count,
  )
}

/** Resizes the component's stage container in place without reloading, keeping DOM state and focus intact. */
export async function setStageWidth(page: Page, widthPx: number | null): Promise<void> {
  await page.evaluate((w) => {
    const ctrl = (window as unknown as { __sigridBench?: { setStageWidth: (px: number | null) => void } }).__sigridBench
    if (!ctrl) throw new Error('Sigrid test bench controller is not mounted')
    ctrl.setStageWidth(w)
  }, widthPx)
  await waitFrames(page, 3)
}

/** Updates scheme, text direction, motion preset, theme, or sound config live without reloading. */
export async function setBenchState(
  page: Page,
  next: {
    scheme?: BenchScheme
    dir?: BenchDir
    motion?: BenchMotion
    theme?: string
    sound?: BenchSoundPatch
  },
): Promise<void> {
  await page.evaluate((patch) => {
    const ctrl = (window as unknown as {
      __sigridBench?: {
        setScheme: (s: BenchScheme) => void
        setDir: (d: BenchDir) => void
        setMotion: (m: BenchMotion) => void
        setTheme: (t: string) => void
        setSound: (s: BenchSoundPatch) => void
      }
    }).__sigridBench
    if (!ctrl) throw new Error('Sigrid test bench controller is not mounted')
    if (patch.scheme) ctrl.setScheme(patch.scheme)
    if (patch.dir) ctrl.setDir(patch.dir)
    if (patch.motion) ctrl.setMotion(patch.motion)
    if (patch.theme) ctrl.setTheme(patch.theme)
    if (patch.sound) ctrl.setSound(patch.sound)
  }, next)
  await waitFrames(page, 2)
}

/** Puts a density on the page as `applyDensity` does, its measures and its id. A bench opens at `normal`. */
export async function setDensity(page: Page, density: DensityId): Promise<void> {
  await page.evaluate(({ id, measures }) => {
    const root = document.documentElement
    for (const [name, value] of Object.entries(measures)) root.style.setProperty(name, value)
    root.setAttribute('data-density', id)
  }, { id: density, measures: densityVariables(density) })
  await waitFrames(page, 2)
}


/** One choice of an opening list that started to arrive: its text, and the delay and time of its fade in milliseconds. */
export type RecordedArrival = { text: string; delay: number; duration: number }

/**
 * Starts recording the choices (`role="option"`, `role="menuitem…"`) whose opacity begins a transition: the
 * `popup-items` movement of `Select`, `DropdownMenu` and `SearchableSelect`. Call it before the gesture that opens the
 * list, and again to empty the record. Read it with `readArrivals`.
 */
export async function watchArrivals(page: Page): Promise<void> {
  await page.evaluate(() => {
    const host = window as unknown as { __sigridArrivals?: RecordedArrival[] }
    if (host.__sigridArrivals) {
      host.__sigridArrivals.length = 0
      return
    }
    const seen: RecordedArrival[] = []
    host.__sigridArrivals = seen
    document.addEventListener('transitionrun', (event) => {
      const el = event.target
      if (!(el instanceof HTMLElement) || event.propertyName !== 'opacity') return
      const role = el.getAttribute('role') ?? ''
      if (role !== 'option' && !role.startsWith('menuitem')) return
      const timing = el.getAnimations().find((animation) => animation instanceof CSSTransition && animation.transitionProperty === 'opacity')?.effect?.getTiming()
      seen.push({ text: (el.textContent ?? '').trim(), delay: Number(timing?.delay ?? NaN), duration: Number(timing?.duration ?? NaN) })
    }, true)
  })
}

/** The choices recorded since `watchArrivals`, in the order of their delay (the order they arrive in). */
export async function readArrivals(page: Page): Promise<RecordedArrival[]> {
  const seen = await page.evaluate(() => (window as unknown as { __sigridArrivals?: RecordedArrival[] }).__sigridArrivals ?? [])
  return [...seen].sort((a, b) => a.delay - b.delay)
}

/** Reads interaction bridge events emitted since mount or last clear. */
export async function getInteractionEvents(page: Page): Promise<RecordedInteractionEvent[]> {
  return page.evaluate(() => {
    const ctrl = (window as unknown as { __sigridBench?: { getEvents: () => RecordedInteractionEvent[] } }).__sigridBench
    if (!ctrl) throw new Error('Sigrid test bench controller is not mounted')
    return ctrl.getEvents()
  })
}

/** Clears recorded interaction bridge events. */
export async function clearInteractionEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    const ctrl = (window as unknown as { __sigridBench?: { clearEvents: () => void } }).__sigridBench
    ctrl?.clearEvents()
  })
}

/** Asserts that neither the document nor the target container overflows horizontally or clips visible controls. */
export async function expectNoHorizontalOverflow(container: Locator): Promise<void> {
  const report = await container.evaluate((node) => {
    const docW = document.documentElement.clientWidth
    const docOverflow = document.documentElement.scrollWidth - docW
    const box = node.getBoundingClientRect()
    const ownOverflow = node.scrollWidth - node.clientWidth
    const clipped: string[] = []
    const overflowing: string[] = []
    for (const el of node.querySelectorAll<HTMLElement>('*')) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      // Skip visually hidden `.sr-only` inputs (e.g. `<input type="file" class="sr-only">` or Ark hidden checkbox/radio inputs).
      if (rect.width <= 1 && rect.height <= 1 && (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)' || (style.overflow === 'hidden' && style.position === 'absolute'))) continue
      if (docOverflow > 1 && (rect.left < -1.5 || rect.right > docW + 1.5)) {
        overflowing.push(`${el.tagName.toLowerCase()}[data-slot="${el.getAttribute('data-slot') ?? ''}"] (${Math.round(rect.left)}..${Math.round(rect.right)} vs 0..${docW})`)
      }
      if (el.matches('button, input:not([type="hidden"]), [role="combobox"], [role="button"]')) {
        if (rect.left < box.left - 1.5 || rect.right > box.right + 1.5) {
          clipped.push(el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName)
        }
      }
    }
    return { docOverflow, ownOverflow, clipped, overflowing: overflowing.slice(0, 6) }
  })
  expect(report.docOverflow, `Document horizontal overflow: ${report.overflowing.join('; ')}`).toBeLessThanOrEqual(1)
  expect(report.ownOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.clipped, 'Interactive controls spilling outside stage').toEqual([])
}

/**
 * Checks that visible interactive controls inside `container` expose an effective touch hit area of at least
 * `minPx` (either on the element box itself or via Sigrid's `.touch-area` `::after` pseudo-element).
 */
export async function expectTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const small = await container.evaluate((node, min) => {
    const issues: string[] = []
    const controls = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not([type="hidden"]):not(:disabled), [role="combobox"], [role="option"], [role="switch"]',
    )
    for (const el of controls) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      // Skip visually hidden `.sr-only` inputs (e.g. `<input type="file" class="sr-only">` or Ark hidden checkbox/radio inputs).
      if (rect.width <= 1 && rect.height <= 1 && (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)' || (style.overflow === 'hidden' && style.position === 'absolute'))) continue
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return issues
  }, minPx)
  expect(small, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

/** Runs Sigrid's `auditPage` and asserts zero non-known findings. */
export async function expectCleanAudit(page: Page, options: AuditOptions = {}): Promise<void> {
  const { findings } = await page.evaluate(auditPage, {
    touch: options.touch ?? false,
    ignore: options.ignore ?? [],
    rules: options.rules ?? {},
  })
  const unexpected = findings.filter((finding) => !finding.known)
  expect(unexpected, 'auditPage findings').toEqual([])
}

/**
 * Exercises live viewport resizing (desktop -> tablet -> phone -> desktop) and container width narrowing
 * without reloading, verifying zero overflow, light/dark + RTL cleanliness, and optional state persistence.
 */
export async function expectResponsiveSweep(
  page: Page,
  stage: Locator,
  options: {
    containerWidths?: readonly number[]
    viewports?: readonly { width: number; height: number }[]
    audit?: AuditOptions
    preserveState?: () => Promise<void>
  } = {},
): Promise<void> {
  const viewports = options.viewports ?? [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]
  const containerWidths = options.containerWidths ?? [720, 360, 260]

  for (const vp of viewports) {
    await page.setViewportSize(vp)
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    if (options.preserveState) await options.preserveState()
  }

  for (const width of containerWidths) {
    await setStageWidth(page, width)
    await expectNoHorizontalOverflow(stage)
    if (options.preserveState) await options.preserveState()
  }
  await setStageWidth(page, null)

  // Light, dark, and RTL cleanliness checks in the same live session.
  await setBenchState(page, { scheme: 'light', dir: 'ltr' })
  await expectCleanAudit(page, options.audit)
  await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
  await expectCleanAudit(page, options.audit)
  await setBenchState(page, { scheme: 'light', dir: 'rtl' })
  await expectNoHorizontalOverflow(stage)
  await expectCleanAudit(page, options.audit)
  await setBenchState(page, { scheme: 'light', dir: 'ltr' })
}
