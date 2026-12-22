// The first filling of `BodyProgress` frame by frame: two turns from the back to how the figure stands, once for each
// figure of a page (also when the part is mounted again), ended by what comes in its way, and none of it in Calm. The
// browser's part is mocked (the graphics card, the packed figures, the size of the stage and what is in sight), so each
// painted frame can be read: how it looks is in `test/browser/components/body-progress.spec.ts`.
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BodyProgress, type BodyProgressProps } from '../src/body-progress'
import { BODY_REST, type BodyFrame } from '../src/components/body-progress-engine'
import { MotionProvider, applyMotionSettings } from '../src/internal/motion'
import { DEFAULT_MOTION_SETTINGS, MOTION_TIMING, withCause, type MotionSettings } from '../src/internal/motion-registry'

const painted = vi.hoisted(() => [] as { yaw: number; fill: number }[])
const arrival = vi.hoisted(() => ({ after: 0 }))
vi.mock('../src/components/body-progress-engine', async (original) => ({
  ...(await original<typeof import('../src/components/body-progress-engine')>()),
  loadBody: async () => {
    if (arrival.after) await new Promise((come) => { setTimeout(come, arrival.after) })
    return { points: new Int16Array(3), normals: new Int8Array(3), surface: new Int8Array(2), index: new Uint16Array(3) }
  },
  openBody: () => ({ paint: ({ yaw, fill }: BodyFrame) => painted.push({ yaw, fill }), dispose: () => {} }),
}))

const TURN = Math.PI * 2

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout'] })
  // Everything is in sight and the stage has a size.
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private readonly tell: (entries: { isIntersecting: boolean; intersectionRatio: number; intersectionRect: { height: number } }[]) => void) {}
    observe() { queueMicrotask(() => this.tell([{ isIntersecting: true, intersectionRatio: 1, intersectionRect: { height: 396 } }])) }
    disconnect() {}
  })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(396)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})
afterEach(() => {
  cleanup()
  again = null
  applyMotionSettings(DEFAULT_MOTION_SETTINGS)
  painted.length = 0
  arrival.after = 0
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

type Shown = Partial<BodyProgressProps> & { key?: string }
let again: ReturnType<typeof render>['rerender'] | null = null
/** Draws the part, or draws it again where it is: another `key` is another mount on the same page. */
const show = ({ key = 'one', ...props }: Shown) => act(async () => {
  const part = <MotionProvider animated><BodyProgress key={key} value={0.6} label="Way to 76 kg" {...props} /></MotionProvider>
  if (again) again(part)
  else again = render(part).rerender
})
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const settings = (next: Partial<MotionSettings>) => act(async () => applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, ...next }))
const last = () => painted.at(-1)!
const facing = () => Number(document.querySelector('[role="slider"]')!.getAttribute('aria-valuenow'))
const number = () => document.querySelector('[data-slot="body-progress-value"]')!.textContent

test('in Rich the figure turns twice while it fills, within its time, and once only: mounted again it is full', async () => {
  await show({ figure: 'male' })
  await pass(MOTION_TIMING.figure + 100)
  const frames = [...painted]
  const start = frames.findIndex(({ yaw }) => yaw < BODY_REST - TURN)
  expect(frames[start]!.yaw).toBeLessThan(BODY_REST - TURN * 1.8)
  for (const [i, { yaw, fill }] of frames.entries()) {
    if (i <= start) continue
    expect(yaw).toBeGreaterThanOrEqual(frames[i - 1]!.yaw)
    expect(fill).toBeGreaterThanOrEqual(frames[i - 1]!.fill)
  }
  expect(last()).toEqual({ yaw: BODY_REST, fill: 0.6 })
  expect(number()).toBe('60%')

  // At rest nothing is painted.
  painted.length = 0
  await pass(3000)
  expect(painted).toEqual([])

  // The same figure on another part of the page, or on a screen the person comes back to.
  await show({ figure: 'male', key: 'two' })
  await pass(500)
  expect(painted.length).toBeGreaterThan(0)
  expect(new Set(painted.map(({ yaw, fill }) => `${yaw} ${fill}`))).toEqual(new Set([`${BODY_REST} 0.6`]))

  // Another figure has a first time of its own.
  painted.length = 0
  await show({ figure: 'female', key: 'three' })
  await pass(MOTION_TIMING.figure + 100)
  expect(Math.min(...painted.map(({ yaw }) => yaw))).toBeLessThan(BODY_REST - TURN)
  expect(last()).toEqual({ yaw: BODY_REST, fill: 0.6 })
})

test('Calm, Minimal, the switch of what moves by itself and the part’s own `animated` give no filling', async () => {
  const cases: [Partial<MotionSettings>, Shown][] = [
    [{ preset: 'calm' }, {}],
    [{ preset: 'quiet' }, {}],
    [withCause('itself', false, DEFAULT_MOTION_SETTINGS), {}],
    [{}, { animated: false }],
  ]
  for (const [i, [chosen, props]] of cases.entries()) {
    painted.length = 0
    await settings(chosen)
    await show({ figure: 'neutral', key: `still-${i}`, ...props })
    await pass(500)
    expect(new Set(painted.map(({ yaw, fill }) => `${yaw} ${fill}`)), JSON.stringify(chosen)).toEqual(new Set([`${BODY_REST} 0.6`]))
  }
})

test('a value that changes while the figure fills is reached, and the figure ends as it stands at rest', async () => {
  await show({ figure: 'male', stance: 'strong' })
  await pass(300)
  expect(last().fill).toBeLessThan(0.6)
  await show({ figure: 'male', stance: 'strong', value: 0.9 })
  await pass(MOTION_TIMING.figure + 500)
  expect(last().fill).toBe(0.9)
  expect(number()).toBe('90%')
  expect(last().yaw).toBeCloseTo(BODY_REST, 5)
  expect(facing()).toBe(-20)
})

test('motion turned off while the figure fills leaves it full and as it stands at rest', async () => {
  await show({ figure: 'female', stance: 'strong' })
  await pass(300)
  expect(last().fill).toBeLessThan(0.6)
  await settings({ preset: 'quiet' })
  await pass(100)
  expect(last().fill).toBe(0.6)
  expect(last().yaw).toBeCloseTo(BODY_REST, 5)
  expect(facing()).toBe(-20)
})

test('a tap on the figure while it fills leaves it to fill; a finger that goes across takes it as it is', async () => {
  const point = (type: string, clientX: number) => act(async () => {
    const event = new MouseEvent(type, { bubbles: true, button: 0, buttons: 1, clientX })
    Object.defineProperty(event, 'pointerId', { value: 1 })
    document.querySelector('[role="slider"]')!.dispatchEvent(event)
  })
  await show({ figure: 'neutral', stance: 'lean' })
  await pass(300)
  await point('pointerdown', 100)
  await point('pointermove', 103)
  await point('pointercancel', 103)
  await pass(200)
  expect(last().fill).toBeLessThan(0.6)
  await pass(MOTION_TIMING.figure)
  expect(last()).toEqual({ yaw: BODY_REST, fill: 0.6 })

  await show({ figure: 'neutral', stance: 'strong', key: 'taken' })
  await pass(300)
  const { yaw } = last()
  await point('pointerdown', 100)
  await point('pointermove', 120)
  await pass(50)
  expect(last().fill).toBe(0.6)
  expect(last().yaw).toBeCloseTo(yaw, 0)
  expect(last().yaw).not.toBeCloseTo(BODY_REST, 1)
  await point('pointercancel', 120)
})

test('a figure that comes late does not fill, neither then nor when the person comes back', async () => {
  arrival.after = 2500
  await show({ figure: 'female', stance: 'lean' })
  expect(document.querySelector<HTMLElement>('[data-slot="body-progress-value"]')!.style.opacity, 'no number that is not true').toBe('0')
  await pass(1600)
  expect(document.querySelector<HTMLElement>('[data-slot="body-progress-value"]')!.style.opacity).toBe('')
  expect(number()).toBe('60%')
  await pass(1500)
  arrival.after = 0
  await show({ figure: 'female', stance: 'lean', key: 'back' })
  await pass(500)
  expect(painted.length).toBeGreaterThan(0)
  expect(new Set(painted.map(({ yaw, fill }) => `${yaw} ${fill}`))).toEqual(new Set([`${BODY_REST} 0.6`]))
})
