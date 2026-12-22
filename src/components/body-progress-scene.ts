// What `BodyProgress` does in time: it brings the figure when the part comes near, lets it be turned by hand, moves the
// level, and keeps the number, its line and the level together. It draws only when something changed, so a figure nobody
// touches asks for no frame. React draws the words and the still outline; this writes the numbers of one frame on them
// (a `transform`, a path, the text of the number), never a class. The figure itself is `body-progress-engine.ts`.
import { fit, fromHex, toHex } from '../theme-engine'
import { readColor, watchLook } from '../internal/look'
import { BODY_OUTLINES } from './body-figures/outlines'
import { BODY_REST, bodyLevel, bodyPercent, bodyReach, loadBody, openBody, type BodyDrawing, type BodyId, type BodyMesh } from './body-progress-engine'

/** The elements a scene writes on. */
export type BodyParts = {
  /** The whole part: where the theme's colours are read and the colour of the lit slices is written. */
  readonly root: HTMLElement
  readonly stage: HTMLElement
  readonly canvas: HTMLCanvasElement
  readonly glow: HTMLCanvasElement
  /** The still outline, and the edge of its lit half. */
  readonly outline: SVGGElement
  readonly level: SVGRectElement
  readonly line: SVGPathElement
  readonly head: HTMLElement
  readonly tag: HTMLElement
  readonly number: HTMLElement
  readonly digits: HTMLElement
  /** The control that turns the figure: there while the figure is live. */
  readonly handle: HTMLElement
}

export type BodyState = {
  readonly id: BodyId
  /** How much is lit, from 0 to 1, or null when there is no way to measure. */
  readonly value: number | null
  /** Milliseconds of the first filling, of a change of the value, and whether a figure let go keeps turning. 0: at once. */
  readonly reveal: number
  readonly change: number
  readonly coast: boolean
  readonly rtl: boolean
  readonly write: (percent: number) => string
  readonly facing: (degrees: number) => string
}

const TAU = Math.PI * 2
/** The room around the figure in pixels: over the head, and under the feet for the light on the floor. */
const OVER = 40
const UNDER = 34
/** From the edge of the stage to the words, and from the number to its line. */
const EDGE = 16
/** The fastest a flick turns the figure, in radians a second, and how soon it slows. */
const FASTEST = 7.8
const SLOWING = 4.5
/** Radians for a pixel of the finger, and for a press of an arrow. */
const DRAG = 0.013
const STEP = Math.PI / 12
/** How much of the stage has to be in sight for the first filling, and how long its number waits for the figure there. */
const SIGHT = 0.35
const PATIENCE = 1500
/** How far a finger goes across before it takes a figure that is filling: a tap or a scroll of the page is not that. */
const SLOP = 8
/** The tallest a figure is for the width of its stage: its arms stay inside. */
const TALLEST = 1.25

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max))
const channels = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255) as unknown as readonly [number, number, number]

// For the life of the canvas: a context lost while the part is hidden (`Places`) can come back only if this was said.
const keepContext = (event: Event) => event.preventDefault()

const WHITE: readonly [number, number, number] = [1, 1, 1]

/** The figures already seen on this page, full or filling: a person who comes back to a screen finds them as they left them. */
const filled = new Set<string>()

export class BodyScene {
  private mesh: BodyMesh | null = null
  private drawing: BodyDrawing | null = null
  private drawn: BodyId | null = null
  private asked: BodyId | null = null
  private width = 0
  private height = 0
  private headEnd = 0
  private tagHeight = 0
  private numberHeight = 0
  private numberWidth = 0
  private wordsWidth = 0
  private titleWidth = 0
  private stacked = false
  private show: number
  private yaw = BODY_REST
  private speed = 0
  private tween: { from: number; to: number; start: number; ms: number; turns: number } | null = null
  private waiting: boolean
  private patience = 0
  private frame = 0
  private before = 0
  private finger: { id: number; x: number; at: number; taken: boolean } | null = null
  private lit = ''
  private litRgb = WHITE
  private hotRgb = WHITE
  private near = false
  private seen = false
  private gone = false
  private readonly stops: (() => void)[] = []

  constructor(private readonly parts: BodyParts, private state: BodyState, private readonly onLive: (live: boolean) => void) {
    this.waiting = state.reveal > 0 && state.value !== null && !filled.has(state.id) && typeof IntersectionObserver === 'function' && 'DecompressionStream' in globalThis
    this.show = this.waiting ? 0 : state.value ?? 0
    const { root, stage, canvas, handle } = parts
    this.colour()
    this.measure()
    this.place()

    const quiet = new AbortController()
    const { signal } = quiet
    this.stops.push(() => quiet.abort(), watchLook(root.ownerDocument, () => { this.colour(); this.wake() }))
    if (typeof ResizeObserver === 'function') {
      const sizes = new ResizeObserver(() => { this.measure(); this.place(); this.paint() })
      for (const el of [stage, parts.head, parts.tag]) sizes.observe(el)
      this.stops.push(() => sizes.disconnect())
    }
    if (typeof IntersectionObserver === 'function') {
      // The figure is fetched and drawn a little before it is in sight, and fills once a third of it can be seen.
      const coming = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { coming.disconnect(); this.near = true; this.fetch() } },
        // `scrollMargin` for the region of an app that scrolls inside its frame; the engines without it leave it out.
        { rootMargin: '320px', scrollMargin: '320px' } as IntersectionObserverInit)
      const sight = new IntersectionObserver((entries) => {
        const { isIntersecting, intersectionRatio, intersectionRect } = entries[entries.length - 1]!
        // In a window lower than the stage, half of the window is as much as can be asked.
        this.seen = isIntersecting && (intersectionRatio >= SIGHT || intersectionRect.height >= innerHeight / 2)
        // A figure slow to arrive does not keep the number from who is looking: it is written, and nothing fills later.
        if (this.seen && this.waiting && !this.patience) this.patience = window.setTimeout(() => { if (this.waiting) { filled.add(this.state.id); this.settle(); this.wake() } }, PATIENCE)
        this.wake()
      }, { threshold: [0, 0.1, 0.2, SIGHT] })
      coming.observe(stage)
      sight.observe(stage)
      this.stops.push(() => coming.disconnect(), () => sight.disconnect())
    }

    // A screen of another density under a window of the same size.
    const dense = () => {
      if (typeof matchMedia !== 'function') return
      matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { this.paint(); dense() }, { once: true, signal })
    }
    dense()

    canvas.addEventListener('webglcontextlost', keepContext)
    canvas.addEventListener('webglcontextlost', () => this.drop(), { signal })
    canvas.addEventListener('webglcontextrestored', () => this.open(), { signal })
    handle.addEventListener('pointerdown', (event) => {
      if (this.finger || event.button !== 0) return
      this.speed = 0
      this.finger = { id: event.pointerId, x: event.clientX, at: event.timeStamp, taken: !this.waiting && !this.tween?.turns }
      try { handle.setPointerCapture(event.pointerId) } catch { /* The pointer can end before capture. */ }
    }, { signal })
    handle.addEventListener('pointermove', (event) => {
      if (this.finger?.id !== event.pointerId) return
      if (!this.finger.taken) {
        if (Math.abs(event.clientX - this.finger.x) < SLOP) return
        // A figure taken while it turns stays under the finger, as it is.
        const { yaw } = this
        this.settle()
        this.yaw = yaw
        this.finger = { id: event.pointerId, x: event.clientX, at: event.timeStamp, taken: true }
        this.wake()
        return
      }
      const by = (event.clientX - this.finger.x) * DRAG
      const took = Math.max(8, event.timeStamp - this.finger.at) / 1000
      this.finger = { id: event.pointerId, x: event.clientX, at: event.timeStamp, taken: true }
      this.yaw += by
      this.speed = clamp(by / took, -FASTEST, FASTEST)
      this.wake()
    }, { signal })
    const release = (event: PointerEvent) => {
      if (this.finger?.id !== event.pointerId) return
      // A finger that stopped before it was lifted leaves the figure where it is.
      if (event.type !== 'pointerup' || !this.state.coast || event.timeStamp - this.finger.at > 60) this.speed = 0
      const { taken } = this.finger
      this.finger = null
      if (!taken) return
      this.tell()
      this.wake()
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) handle.addEventListener(name, release, { signal })
    handle.addEventListener('keydown', (event) => {
      const way = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0
      if ((!way && event.key !== 'Home') || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      this.settle()
      this.speed = 0
      this.yaw = way ? this.yaw + way * STEP * (event.shiftKey ? 3 : 1) : BODY_REST
      this.tell()
      this.wake()
    }, { signal })
  }

  update(state: BodyState): void {
    const before = this.state
    this.state = state
    if (state.value === null || before.value === null) this.settle()
    else if (state.value !== before.value && !this.waiting) {
      if (this.tween?.turns) this.steer(state.value)
      else this.move(state.value, state.change)
    }
    // Motion switched off, or less of it asked for, while the figure fills: it is full at once.
    if (state.reveal === 0 && (this.waiting || this.tween?.turns)) this.settle()
    if (!state.coast) this.speed = 0
    this.measure()
    this.place()
    this.paint()
    this.tell()
    if (state.id !== before.id && this.near) this.fetch()
  }

  dispose(): void {
    this.gone = true
    cancelAnimationFrame(this.frame)
    clearTimeout(this.patience)
    for (const stop of this.stops) stop()
    this.drawing?.dispose()
    this.drawing = null
  }

  private fetch(): void {
    const { id } = this.state
    if (this.asked === id) return
    this.asked = id
    loadBody(id).then(
      (mesh) => {
        if (this.gone || this.state.id !== id) return
        this.mesh = mesh
        this.drawn = id
        this.open()
      },
      () => {
        // The still outline stays, at the value it has to show.
        if (this.gone || this.state.id !== id) return
        this.asked = null
        this.drop()
      },
    )
  }

  private open(): void {
    if (this.gone || !this.mesh) return
    this.drawing?.dispose()
    this.drawing = openBody(this.parts.canvas, this.mesh)
    if (!this.drawing) return this.drop()
    this.place()
    this.paint()
    this.onLive(true)
    this.tell()
    this.wake()
  }

  private drop(): void {
    this.drawing = null
    this.settle()
    this.yaw = BODY_REST
    this.place()
    this.onLive(false)
  }

  /** Ends what is under way: the level is where it has to be, and a figure that was filling stands as it does at rest. */
  private settle(): void {
    if (this.tween?.turns) this.yaw = BODY_REST
    this.waiting = false
    this.tween = null
    this.show = this.state.value ?? 0
  }

  /** A new value while the figure fills: it goes on turning, and from the level it has reached it goes to the new one. */
  private steer(to: number): void {
    const { tween } = this
    if (!tween) return
    const left = (1 - clamp((performance.now() - tween.start) / tween.ms, 0, 1)) ** 3
    this.tween = { ...tween, to, from: left > 0.001 ? to - (to - this.show) / left : to }
  }

  private move(to: number, ms: number, turns = 0): void {
    if (ms <= 0) {
      this.tween = null
      this.show = to
    } else this.tween = { from: this.show, to, start: performance.now(), ms, turns }
    this.wake()
  }

  private wake(): void {
    if (!this.frame && !this.gone) this.frame = requestAnimationFrame((now) => this.tick(now))
  }

  private tick(now: number): void {
    this.frame = 0
    const seconds = this.before ? Math.min((now - this.before) / 1000, 0.05) : 0.016
    this.before = now
    const { value, reveal } = this.state
    if (this.waiting && this.drawing && this.seen && value !== null) {
      this.waiting = false
      this.move(value, reveal, 2)
    }
    if (this.drawing && this.drawn && this.seen && !this.waiting) filled.add(this.drawn)
    if (this.tween) {
      const { from, to, start, ms, turns } = this.tween
      const part = clamp((performance.now() - start) / ms, 0, 1)
      const eased = 1 - (1 - part) ** 3
      this.show = from + (to - from) * eased
      if (turns) this.yaw = BODY_REST - (1 - eased) * TAU * turns
      if (part === 1) {
        this.show = to
        this.tween = null
        if (turns) this.tell()
      }
    }
    if (!this.finger && this.speed) {
      this.yaw += this.speed * seconds
      this.speed *= Math.exp(-seconds * SLOWING)
      if (Math.abs(this.speed) < 0.03) {
        this.speed = 0
        this.tell()
      }
    }
    this.place()
    this.paint()
    if (this.tween || (this.speed && !this.finger)) this.wake()
    else this.before = 0
  }

  /** The lit colour: the theme's own accent, never darker than what glows on the dark ground of the part. */
  private colour(): void {
    const { root } = this.parts
    const accent = fromHex(readColor(root, '--color-accent-mark', '#ffffff').slice(0, 7))
    const grey = accent.C < 0.04
    const lit = fit({ ...accent, L: Math.max(accent.L, grey ? 0.9 : 0.7) })
    const hex = toHex(lit)
    this.litRgb = channels(hex)
    this.hotRgb = channels(toHex(fit({ ...lit, L: Math.min(0.97, lit.L + 0.13), C: lit.C * 0.75 })))
    if (hex === this.lit) return
    this.lit = hex
    root.style.setProperty('--body-lit', hex)
  }

  private measure(): void {
    const { stage, head, tag, number } = this.parts
    this.width = stage.clientWidth
    this.height = stage.clientHeight
    // In a narrow place, or with large words, they stand over the figure instead of beside it (the stylesheet says when).
    this.stacked = getComputedStyle(stage).getPropertyValue('--body-stacked').trim() === '1'
    // The words end where the arms begin.
    const { tall, x } = this.stand()
    const beside = this.state.rtl ? this.width - x : x
    const widest = Math.max(...BODY_OUTLINES[this.state.id][this.state.rtl ? 'end' : 'start'].map(Math.abs)) / 1000
    stage.style.setProperty('--body-room', `${this.stacked ? this.width - EDGE * 2 : Math.max(0, Math.floor(beside - widest * tall - EDGE - 8))}px`)
    this.headEnd = head.offsetTop + head.offsetHeight
    this.tagHeight = tag.offsetHeight
    this.numberHeight = number.offsetHeight
    this.numberWidth = number.offsetWidth
    this.wordsWidth = tag.offsetWidth - EDGE * 2
    this.titleWidth = (head.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
  }

  /** Where the figure stands: past the middle, toward the end, with the words on the side of the start. */
  private stand() {
    const tall = Math.max(0, Math.min(this.height - OVER - UNDER, this.width * TALLEST))
    const share = this.stacked ? 0.5 : this.state.id.endsWith('relaxed') ? 0.69 : 0.675
    return { tall, feet: this.height - UNDER, x: this.width * (this.state.rtl ? 1 - share : share) }
  }

  private place(): void {
    if (!this.width || !this.height) return
    const { outline, level, line, tag, number, digits } = this.parts
    const { rtl, value, id, write } = this.state
    const { tall, feet, x } = this.stand()
    const { show } = this
    outline.setAttribute('transform', `translate(${x.toFixed(2)} ${(feet - tall).toFixed(2)}) scale(${(tall / 1000).toFixed(4)})`)
    const seen = bodyLevel(show)
    level.setAttribute('y', ((1 - seen) * 1000).toFixed(1))
    if (value === null) {
      number.style.opacity = ''
      tag.style.transform = ''
      line.setAttribute('d', '')
      return
    }
    // Until the first filling begins there is no number to read, rather than a zero that is not true.
    number.style.opacity = this.waiting ? '0' : ''
    digits.textContent = write(bodyPercent(show))
    if (this.stacked) {
      tag.style.transform = ''
      line.setAttribute('d', '')
      return
    }
    let y = feet - seen * tall
    line.style.opacity = this.waiting ? '0' : ''
    // The number rides the level, under the name of the part and over the foot of the stage.
    const top = clamp(y - this.numberHeight, this.headEnd, this.height - EDGE / 2 - this.tagHeight)
    tag.style.transform = `translateY(${top.toFixed(2)}px)`
    const side = rtl ? 1 : -1
    let reach = 0
    if (this.drawing && this.mesh && this.drawn === id) {
      // Over the lower of two raised hands there is nothing on this side: the line goes to the top of that hand.
      let at = show
      do reach = bodyReach(this.mesh, at, this.yaw, side)
      while (!reach && show > 0.9 && (at -= 0.005) > 0.9)
      if (reach) y = feet - bodyLevel(at) * tall
    }
    else {
      const edge = BODY_OUTLINES[id][rtl ? 'end' : 'start']
      const at = Math.min(show * 20, 19.999)
      const from = Math.floor(at)
      reach = (edge[from]! + (edge[from + 1]! - edge[from]!) * (at - from)) / 1000
    }
    const base = top + this.numberHeight
    const across = (n: number) => (rtl ? this.width - n : n)
    const end = across(x + reach * tall) - 6
    // Where the line leaves the level of the number it first passes the words on its way: the caption under it, the title over it.
    const words = y > base + 1 ? this.wordsWidth : y < this.headEnd ? this.titleWidth : 0
    const clear = EDGE + 8 + Math.max(this.numberWidth, words)
    const bend = Math.max(clear, end - Math.abs(base - y))
    line.setAttribute('d', `M${across(EDGE)} ${base.toFixed(1)}H${across(clear < end ? bend : EDGE + this.numberWidth).toFixed(1)}${clear < end ? `L${across(end).toFixed(1)} ${y.toFixed(1)}` : ''}`)
  }

  private paint(): void {
    const { canvas, glow } = this.parts
    if (!this.drawing || !this.width || !this.height) return
    this.drawing.paint({ yaw: this.yaw, fill: this.state.value === null ? 0 : this.show, ...this.stand(), lit: this.litRgb, hot: this.hotRgb })
    // The light around the slices is the same picture, small and blurred by the stylesheet.
    const w = Math.round(this.width / 3)
    const h = Math.round(this.height / 3)
    if (glow.width !== w || glow.height !== h) {
      glow.width = w
      glow.height = h
    }
    const pen = glow.getContext('2d')
    pen?.clearRect(0, 0, w, h)
    if (canvas.width) pen?.drawImage(canvas, 0, 0, w, h)
  }

  /** What the control says of itself: how far from facing the person the figure is, from -180 to 180 degrees. */
  private tell(): void {
    const { handle } = this.parts
    const turned = Math.round((((this.yaw % TAU) + TAU * 1.5) % TAU) * (360 / TAU) - 180)
    handle.setAttribute('aria-valuenow', String(turned))
    handle.setAttribute('aria-valuetext', this.state.facing(turned))
  }
}
