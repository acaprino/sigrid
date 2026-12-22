// @vitest-environment node
// The packed figures of `BodyProgress` and the arithmetic that sets its number beside them: every module of
// `src/components/body-figures` read back as the part reads it, what `readBody` refuses, the height and the reach of a
// figure at rest against its still outline (so the drawing in 3D takes the place of the outline without a jump), and the
// words of the control that turns it. How it looks and moves is in `test/browser/components/body-progress.spec.ts`.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { BODY_OUTLINES } from '../src/components/body-figures/outlines'
import { BODY_REST, bodyLevel, bodyReach, readBody, type BodyId } from '../src/components/body-progress-engine'
import { DEFAULT_WORDS } from '../src/words'
import { ITALIAN_WORDS } from '../src/words-it'
import { root } from './helpers'

const FIGURES = join(root, 'src/components/body-figures')
/** A point is written in 16384ths of the figure's height. */
const TALL = 16384

const IDS = (['male', 'female', 'neutral'] as const).flatMap((who) => (['lean', 'strong', 'relaxed'] as const).map((how) => `${who}-${how}` as const)) satisfies BodyId[]

/** What the packed text of a figure unpacks to, as the browser's `DecompressionStream('deflate-raw')` gives it. */
async function unpack(id: BodyId): Promise<Uint8Array> {
  const { default: packed } = (await import(`../src/components/body-figures/${id}.ts`)) as { default: string }
  return new Uint8Array(inflateRawSync(Buffer.from(packed, 'base64')))
}

/** The slack between the drawing and its outline, in thousandths of the height: about six pixels of the stage. */
const SLACK = 20

/** How far the still outline of a figure is from its middle at a height as it is seen (0 the feet), in thousandths. */
function outlined(id: BodyId, seen: number, side: -1 | 1): number {
  const y = (1 - seen) * 1000
  let reach = 0
  for (const part of BODY_OUTLINES[id].path.split('M').slice(1)) {
    const n = part.match(/-?\d+/g)!.map(Number)
    const points: [number, number][] = [[n[0]!, n[1]!]]
    for (let i = 2; i < n.length; i += 2) points.push([points.at(-1)![0] + n[i]!, points.at(-1)![1] + n[i + 1]!])
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length]!
      if (ay < y !== by < y) reach = Math.max(reach, side * (ax + ((y - ay) / (by - ay)) * (bx - ax)))
    })
  }
  return reach
}

/** A figure of one triangle, written as the script writes it: planes of differences, the low bytes before the high ones. */
function packed(): Uint8Array {
  const n = 3
  const m = 3
  const raw = new Uint8Array(8 + n * 10 + m * 2)
  const head = new DataView(raw.buffer)
  head.setUint32(0, n, true)
  head.setUint32(4, m, true)
  return raw
}

describe('the packed figures', () => {
  test('there is one for every person and stance, each with its outline, and no other file', () => {
    expect(readdirSync(FIGURES).sort()).toEqual([...IDS, 'outlines'].map((id) => `${id}.ts`).sort())
    expect(Object.keys(BODY_OUTLINES).sort()).toEqual([...IDS].sort())
    // The part reaches each of them by its own name.
    const engine = readFileSync(join(root, 'src/components/body-progress-engine.ts'), 'utf8')
    for (const id of IDS) expect(engine, id).toContain(`'${id}': () => import('./body-figures/${id}')`)
  })

  test.each(IDS)('%s is read whole: its points, its triangles, its height and its normals', async (id) => {
    const raw = await unpack(id)
    const mesh = readBody(raw)
    const count = mesh.points.length / 3
    // Few enough for the 16 bits of an index, and what the header of the file says.
    expect(count).toBe(new DataView(raw.buffer, raw.byteOffset).getUint32(0, true))
    expect(count).toBeGreaterThan(5000)
    expect(count).toBeLessThanOrEqual(65536)
    expect(mesh.normals).toHaveLength(count * 3)
    expect(mesh.surface).toHaveLength(count * 2)
    expect(mesh.index.length % 3).toBe(0)
    expect(mesh.index.length / 3).toBeGreaterThan(10_000)

    // Every point is used by a triangle and no triangle asks for one that is not there.
    const used = new Set(mesh.index)
    expect(used.size).toBe(count)
    expect(Math.max(...used)).toBe(count - 1)

    let low = Infinity
    let high = -Infinity
    let wide = 0
    for (let i = 0; i < mesh.points.length; i += 3) {
      low = Math.min(low, mesh.points[i + 1]!)
      high = Math.max(high, mesh.points[i + 1]!)
      wide = Math.max(wide, Math.abs(mesh.points[i]!), Math.abs(mesh.points[i + 2]!))
    }
    // From the feet to the top of the head: the slices are counted on this height.
    expect(low / TALL).toBeCloseTo(0, 2)
    expect(high / TALL).toBeCloseTo(1, 2)
    expect(wide / TALL).toBeLessThan(0.6)

    let worst = 0
    for (let i = 0; i < mesh.normals.length; i += 3) worst = Math.max(worst, Math.abs(Math.hypot(mesh.normals[i]!, mesh.normals[i + 1]!, mesh.normals[i + 2]!) / 127 - 1))
    expect(worst, 'the length of a normal').toBeLessThan(0.01)
  })

  test('what is not a figure is refused, not drawn', async () => {
    expect(() => readBody(new Uint8Array(0))).toThrow()
    expect(() => readBody(new Uint8Array(4))).toThrow()
    expect(() => readBody(new Uint8Array(64).fill(255))).toThrow('a figure that cannot be read')
    const whole = await unpack('neutral-relaxed')
    expect(() => readBody(whole.subarray(0, whole.length - 1))).toThrow('a figure that cannot be read')
    expect(() => readBody(new Uint8Array([...whole, 0]))).toThrow('a figure that cannot be read')
  })

  test('a number is its difference from the one before, over two bytes for a point and round one byte for the rest', () => {
    const raw = packed()
    // Points: x goes 300, 299, 299 (differences 300, -1, 0 folded to 600, 1, 0), its low bytes first and the high ones after the three axes.
    raw.set([600 & 255, 1, 0], 8)
    raw.set([600 >> 8, 0, 0], 8 + 9)
    // How much light: 127, then one more, which goes round to -128, then back to 127.
    raw.set([254, 2, 1], 8 + 24)
    // The triangle: three new points.
    const mesh = readBody(raw)
    expect([...mesh.points]).toEqual([300, 0, 0, 299, 0, 0, 299, 0, 0])
    expect([...mesh.surface]).toEqual([127, 0, -128, 0, 127, 0])
    expect([...mesh.normals]).toEqual([0, 0, 127, 0, 0, 127, 0, 0, 127])
    expect([...mesh.index]).toEqual([0, 1, 2])
  })
})

describe('the number and its line meet the figure', () => {
  test('a level is seen a little nearer the middle than it is, because the figure is looked at from above', () => {
    expect(bodyLevel(0.5)).toBe(0.5)
    expect(bodyLevel(0)).toBeCloseTo(1 - bodyLevel(1), 10)
    expect(bodyLevel(0)).toBeGreaterThan(0)
    expect(bodyLevel(0)).toBeLessThan(0.01)
    for (let at = 0; at < 1; at += 0.05) expect(bodyLevel(at + 0.05)).toBeGreaterThan(bodyLevel(at))
  })

  test.each(IDS)('%s at rest reaches as far as its still outline does, at every level and on both sides', async (id) => {
    const mesh = readBody(await unpack(id))
    const apart: string[] = []
    for (let percent = 1; percent <= 99; percent++) {
      for (const side of [-1, 1] as const) {
        const live = Math.abs(bodyReach(mesh, percent / 100, BODY_REST, side)) * 1000
        // Where an arm begins the outline goes out by a hand's width in one slice: any level a little over or under will do.
        const near = Array.from({ length: 13 }, (_, i) => outlined(id, bodyLevel(percent / 100) + (i - 6) / 200, side))
        const least = Math.min(...near) - SLACK
        const most = Math.max(...near) + SLACK
        if (live < least || live > most) apart.push(`${percent}% ${side < 0 ? 'left' : 'right'}: ${live.toFixed(0)}, not ${least.toFixed(0)} to ${most.toFixed(0)}`)
      }
    }
    expect(apart).toEqual([])
  })

  test.each(IDS)('%s: what the outline says at each twentieth of its height is what its path draws', (id) => {
    for (const [side, edge] of [[-1, BODY_OUTLINES[id].start], [1, BODY_OUTLINES[id].end]] as const) {
      expect(edge).toHaveLength(21)
      for (let step = 1; step < 20; step++) {
        const near = Array.from({ length: 13 }, (_, i) => outlined(id, bodyLevel(step / 20) + (i - 6) / 200, side))
        expect(Math.abs(edge[step]!), `${step * 5}%`).toBeGreaterThanOrEqual(Math.min(...near) - SLACK)
        expect(Math.abs(edge[step]!), `${step * 5}%`).toBeLessThanOrEqual(Math.max(...near) + SLACK)
      }
    }
  })

  test('a figure turned half round reaches to the left as far as it reached to the right', async () => {
    const mesh = readBody(await unpack('male-strong'))
    for (const height of [0.3, 0.6, 0.8]) {
      const here = bodyReach(mesh, height, 0.4, 1)
      expect(here).toBeGreaterThan(0)
      expect(bodyReach(mesh, height, 0.4, -1)).toBeLessThan(0)
      expect(-bodyReach(mesh, height, 0.4 + Math.PI, -1)).toBeCloseTo(here, 1)
      expect(bodyReach(mesh, height, 0.4 + Math.PI * 2, 1)).toBeCloseTo(here, 6)
    }
  })
})

test('the way the figure faces is said in both languages', () => {
  const say = (words: typeof DEFAULT_WORDS) => [0, 45, -45, 180, -180].map(words.bodyProgress.facing)
  expect(say(DEFAULT_WORDS)).toEqual(['Facing you', '45° to the right', '45° to the left', 'Facing away', 'Facing away'])
  expect(say(ITALIAN_WORDS)).toEqual(['Di fronte', '45° verso destra', '45° verso sinistra', 'Di spalle', 'Di spalle'])
  expect(DEFAULT_WORDS.bodyProgress.turn).not.toBe(ITALIAN_WORDS.bodyProgress.turn)
})
