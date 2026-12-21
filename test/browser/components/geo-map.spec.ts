// Per-component Playwright E2E suite for `GeoMap`: the keyboard does all a pointer does (`map_keyboard_can_replace_drag`:
// Enter puts the pin at the centre, the arrows move it by a step of the view and Shift by a longer one, plus and minus
// zoom, the radius has a slider, the focus stays on the map), a read-only preview whose arrows move the view, a click and
// a drag of the pin and a pan of the view where the engine draws (a pan never puts the view back nor moves the pin; a
// drag let go outside the map ends there), the credits as a safe link, the marks listed by name, the Italian words, the
// map made again when motion is turned on and off (one canvas), the map without WebGL (a note in its place, the keys,
// the coordinates and the credits still there), live resizing, light, dark, RTL (east stays on the right) and a 390x844
// touch audit.
// The engine draws only where the browser has WebGL 2: the steps that need the canvas read `data-state` and run on a
// map that is `ready`; everything else runs in both states.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

type Telemetry = { state: string; points: number; pin: { lat: number; lon: number } | null; radius: number; views: number; zoom: number; readonly: boolean }

async function readTelemetry(telemetry: Locator): Promise<Telemetry> {
  const text = (await telemetry.textContent()) ?? ''
  const field = (name: string) => new RegExp(`${name}:(\\S+)`).exec(text)?.[1] ?? ''
  const pin = field('pin')
  const [lat, lon] = pin === 'none' ? [] : pin.split(',').map(Number)
  return {
    state: field('state'),
    points: Number(field('points')),
    pin: lat === undefined || lon === undefined ? null : { lat, lon },
    radius: Number(field('radius')),
    views: Number(field('views')),
    zoom: Number(field('zoom')),
    readonly: field('readonly') === 'yes',
  }
}

/** Waits for the map to finish loading: drawn (`ready`) or replaced by its note (`unavailable`). */
async function settled(root: Locator): Promise<'ready' | 'unavailable'> {
  await expect(root).toHaveAttribute('data-state', /^(ready|unavailable)$/, { timeout: 20_000 })
  return (await root.getAttribute('data-state')) as 'ready' | 'unavailable'
}

/** The bench's switch by its name: Ark's input is hidden, so the press goes to its label, as a person's does. */
function benchSwitch(stage: Locator, name: string): Locator {
  return stage.getByRole('switch', { name, exact: true }).locator('..')
}

/** Takes WebGL away from every canvas of the page before it loads: the device that cannot draw the map. */
async function withoutWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      if (/webgl/i.test(kind)) return null
      return (original as (...args: unknown[]) => unknown).call(this, kind, ...rest)
    } as never
  })
}

test('GeoMap keyboard pin, radius, zoom, read-only view, pointer pin and pan, credits, marks, words, resizing and RTL', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'geo-map')
  const telemetry = stage.getByTestId('geo-map-telemetry')
  const root = stage.locator('[data-slot="geo-map"]')
  const surface = stage.getByRole('application', { name: 'Meeting place', exact: true })
  const coordinates = root.locator('[data-slot="geo-map-point"]')
  const state = await settled(root)

  await test.step('the map is one tab stop with its name, its kind and the line of keys under it', async () => {
    await expect(surface).toHaveAttribute('tabindex', '0')
    await expect(surface).toHaveAttribute('aria-roledescription', 'map')
    await expect(surface).toHaveAccessibleDescription(/Arrow keys move the pin/)
    await expect(coordinates).toHaveText('No pin yet')
    // The canvas is drawn for the eyes: no second tab stop, nothing read twice.
    const canvas = root.locator('canvas')
    if (state === 'ready') {
      await expect(canvas).toHaveCount(1)
      await expect(canvas).not.toHaveAttribute('tabindex', /.*/)
      expect(await canvas.evaluate((el) => el.closest('[aria-hidden="true"]') !== null)).toBe(true)
      const box = await surface.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThan(200)
    } else {
      await expect(root.locator('[data-slot="geo-map-unavailable"]')).toBeVisible()
    }
  })

  await test.step('map_keyboard_can_replace_drag: Enter, the arrows and Shift place and move the pin, the focus stays', async () => {
    await surface.focus()
    await expect(surface).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('points:1')
    const first = (await readTelemetry(telemetry)).pin!
    expect(Math.abs(first.lat - 45.4642)).toBeLessThan(0.0005)
    expect(Math.abs(first.lon - 9.19)).toBeLessThan(0.0005)
    await expect(coordinates).toHaveText(/^Latitude 45\.46\d{3}, longitude 9\.1\d{4}$/)

    // East: the longitude grows by a step of the view (16px of ground, about 27 m at zoom 15), the latitude stays.
    await page.keyboard.press('ArrowRight')
    await expect(telemetry).toContainText('points:2')
    const east = (await readTelemetry(telemetry)).pin!
    expect(east.lon - first.lon).toBeGreaterThan(0.0002)
    expect(east.lon - first.lon).toBeLessThan(0.0006)
    expect(Math.abs(east.lat - first.lat)).toBeLessThan(0.00001)

    // North, then a long step south: four steps.
    await page.keyboard.press('ArrowUp')
    await expect(telemetry).toContainText('points:3')
    const north = (await readTelemetry(telemetry)).pin!
    expect(north.lat).toBeGreaterThan(east.lat)
    const step = north.lat - east.lat
    await page.keyboard.press('Shift+ArrowDown')
    await expect(telemetry).toContainText('points:4')
    const south = (await readTelemetry(telemetry)).pin!
    expect(Math.abs(north.lat - south.lat - 4 * step)).toBeLessThan(step * 0.05)
    await expect(surface).toBeFocused()
  })

  await test.step('the radius has a slider in metres, and plus and minus zoom the view', async () => {
    const slider = root.getByRole('slider', { name: 'Radius' })
    await expect(slider).toBeVisible()
    await expect(root.locator('[data-slot="geo-map-radius-value"]')).toHaveText('250 m')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(telemetry).toContainText('radius:300')
    await expect(root.locator('[data-slot="geo-map-radius-value"]')).toHaveText('300 m')

    await surface.focus()
    await page.keyboard.press('+')
    await expect(telemetry).toContainText('zoom:16.0')
    await expect(surface).toBeFocused()
    const before = await readTelemetry(telemetry)
    // A rerender of the app with the same centre and zoom (a new radius) never puts the view back.
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(telemetry).toContainText('radius:250')
    await waitFrames(page, 4)
    const after = await readTelemetry(telemetry)
    expect(after.zoom).toBe(16)
    expect(after.views).toBe(before.views)
    await root.getByRole('button', { name: 'Zoom out', exact: true }).click()
    await expect(telemetry).toContainText('zoom:15.0')
  })

  await test.step('read only: the arrows move the view, the pin stays, Enter asks for nothing', async () => {
    const before = await readTelemetry(telemetry)
    await benchSwitch(stage, 'Read only').click()
    await expect(telemetry).toContainText('readonly:yes')
    await expect(root.getByRole('slider', { name: 'Radius' })).toHaveCount(0)
    await expect(root.getByRole('button', { name: 'Pin at the centre' })).toHaveCount(0)
    await expect(surface).toHaveAccessibleDescription(/Arrow keys move the view/)
    await surface.focus()
    await page.keyboard.press('ArrowLeft')
    await expect.poll(async () => (await readTelemetry(telemetry)).views).toBeGreaterThan(before.views)
    await page.keyboard.press('Enter')
    await waitFrames(page, 2)
    expect((await readTelemetry(telemetry)).points).toBe(before.points)
    await expect(surface).toBeFocused()
    await benchSwitch(stage, 'Read only').click()
    await expect(telemetry).toContainText('readonly:no')
  })

  await test.step('with a pointer: a click asks for the pin, the pin is dragged, a pan of the view keeps the focus and is never put back', async () => {
    // The engine draws only with WebGL 2: without it the keyboard steps above are the whole of the map's input.
    if (state !== 'ready') return
    await stage.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(telemetry).toContainText('pin:none')
    await waitFrames(page, 4)
    const box = (await surface.boundingBox())!
    const midX = box.x + box.width / 2
    const midY = box.y + box.height / 2
    const before = await readTelemetry(telemetry)

    await page.mouse.click(midX + 40, midY, { delay: 80 })
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 1)
    const clicked = (await readTelemetry(telemetry)).pin!
    expect(clicked.lon).toBeGreaterThan(9.19)

    // The pin taken and moved 60px down: asked for where it is let go, south of where it was.
    await page.mouse.move(midX + 40, midY)
    await page.mouse.down()
    await page.mouse.move(midX + 40, midY + 60, { steps: 8 })
    await page.mouse.up()
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 2)
    const dragged = (await readTelemetry(telemetry)).pin!
    expect(dragged.lat).toBeLessThan(clicked.lat)

    // The pin taken again and let go below the map: the drag ends there, asking for the last place it had on the map.
    await page.mouse.move(midX + 40, midY + 60)
    await page.mouse.down()
    await page.mouse.move(midX + 40, box.y + box.height + 40, { steps: 8 })
    await page.mouse.up()
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 3)
    const letGo = (await readTelemetry(telemetry)).pin!
    expect(letGo.lat).toBeLessThan(dragged.lat)
    // With no button held, a pointer passing over the map leaves the pin where it is (the pan below checks that its
    // release asks for nothing either).
    await page.mouse.move(midX - 60, midY - 40, { steps: 6 })
    await waitFrames(page, 4)
    expect((await readTelemetry(telemetry)).points).toBe(before.points + 3)

    // A pan from an empty corner: the view is reported, the pin and the focus stay, and the view is not put back.
    // The pin put at the centre before and after the pan measures how far the view went.
    await surface.focus()
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 4)
    const centreBefore = (await readTelemetry(telemetry)).pin!
    const views = (await readTelemetry(telemetry)).views
    // From the top right corner leftwards, so that the whole drag and its release stay inside the page: a pointer let go
    // past the viewport's edge reaches no element, and the engine would never end the pan.
    const startX = box.x + box.width - 24
    await page.mouse.move(startX, box.y + 24)
    await page.mouse.down()
    await page.mouse.move(startX - 120, box.y + 24, { steps: 10 })
    await page.mouse.up()
    await expect.poll(async () => (await readTelemetry(telemetry)).views).toBeGreaterThan(views)
    const panned = await readTelemetry(telemetry)
    expect(panned.points).toBe(before.points + 4)
    expect(panned.pin).toEqual(centreBefore)
    await expect(surface).toBeFocused()
    await waitFrames(page, 6)
    expect((await readTelemetry(telemetry)).views).toBe(panned.views)
    // The pin put at the centre now lands at the centre the person panned to: 120px east, about 200 m at zoom 15.
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 5)
    const centreAfter = (await readTelemetry(telemetry)).pin!
    expect(centreAfter.lon - centreBefore.lon).toBeGreaterThan(0.0015)
    expect(Math.abs(centreAfter.lat - centreBefore.lat)).toBeLessThan(0.0002)
    // Reset gives the app's start back as its centre: the view kept by the app moves there.
    await stage.getByRole('button', { name: 'Reset', exact: true }).click()
    await surface.focus()
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await readTelemetry(telemetry)).points).toBe(before.points + 6)
    const home = (await readTelemetry(telemetry)).pin!
    expect(Math.abs(home.lon - 9.19)).toBeLessThan(0.0002)
    expect(Math.abs(home.lat - 45.4642)).toBeLessThan(0.0002)
  })

  await test.step('the credits link safely, the marks are listed by name, and the Italian words replace the English ones', async () => {
    const link = root.getByRole('link', { name: 'Sample streets', exact: true })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', 'https://example.org/sample-data')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(root.locator('[data-slot="geo-map-credits"]')).toContainText('Map data:')

    const places = root.getByRole('button', { name: 'Places on the map: 2' })
    await places.click()
    const list = root.locator('[data-slot="geo-map-places"]')
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(list).toContainText('Bakery')
    await expect(list).toContainText('Library')

    await benchSwitch(stage, 'Italian words').click()
    const italian = stage.getByRole('application', { name: 'Meeting place', exact: true })
    await expect(italian).toHaveAttribute('aria-roledescription', 'mappa')
    await expect(stage.locator('[data-slot="geo-map-credits"]')).toContainText('Dati della mappa')
    await settled(stage.locator('[data-slot="geo-map"]'))
    // The words change in place: still one canvas.
    if (state === 'ready') await expect(stage.locator('[data-slot="geo-map"] canvas')).toHaveCount(1)
    await benchSwitch(stage, 'Italian words').click()
    await expect(surface).toHaveAttribute('aria-roledescription', 'map')
    await settled(root)
  })

  await test.step('the map made again when motion is turned on and off takes the old canvas away', async () => {
    if (state !== 'ready') return
    const canvas = root.locator('canvas')
    await canvas.evaluate((el) => el.setAttribute('data-old', ''))
    // The config asks every page for less motion: this step lets it move, so the `graph` movement starts playing.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await expect(root.locator('canvas:not([data-old])')).toHaveCount(1, { timeout: 20_000 })
    await expect(canvas).toHaveCount(1)
    await canvas.evaluate((el) => el.setAttribute('data-old', ''))
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(root.locator('canvas:not([data-old])')).toHaveCount(1, { timeout: 20_000 })
    await expect(canvas).toHaveCount(1)
    await settled(root)
  })

  await test.step('resizing, light, dark and RTL keep the map inside its place, its pin and its radius', async () => {
    const kept = await readTelemetry(telemetry)
    expect(kept.pin).not.toBeNull()
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        const now = await readTelemetry(telemetry)
        expect(now.pin).toEqual(kept.pin)
        expect(now.radius).toBe(kept.radius)
      },
    })
    await setBenchState(page, { scheme: 'dark' })
    await waitFrames(page, 2)
    await expect(surface).toBeVisible()
    await setBenchState(page, { scheme: 'light' })

    // Written from the right, the map is not mirrored: ArrowRight still moves the pin east.
    await setBenchState(page, { dir: 'rtl' })
    await surface.focus()
    await page.keyboard.press('ArrowRight')
    await expect(telemetry).toContainText(`points:${kept.points + 1}`)
    expect((await readTelemetry(telemetry)).pin!.lon).toBeGreaterThan(kept.pin!.lon)
    await page.keyboard.press('ArrowLeft')
    await expect(telemetry).toContainText(`points:${kept.points + 2}`)
    expect(Math.abs((await readTelemetry(telemetry)).pin!.lon - kept.pin!.lon)).toBeLessThan(0.00001)
    await setBenchState(page, { dir: 'ltr' })
  })

  assertNoErrors()
})

test('GeoMap without WebGL keeps the keys, the coordinates, the radius and the credits', async ({ page }) => {
  await withoutWebGL(page)
  const { stage, assertNoErrors } = await openBench(page, 'geo-map')
  const telemetry = stage.getByTestId('geo-map-telemetry')
  const root = stage.locator('[data-slot="geo-map"]')
  const surface = stage.getByRole('application', { name: 'Meeting place', exact: true })

  await test.step('a note takes the place of the map, and no canvas is made', async () => {
    expect(await settled(root)).toBe('unavailable')
    await expect(telemetry).toContainText('state:unavailable')
    await expect(root.locator('[data-slot="geo-map-unavailable"]')).toBeVisible()
    await expect(root).toContainText('The map cannot be drawn here')
    await expect(root.locator('canvas')).toHaveCount(0)
  })

  await test.step('map_keyboard_can_replace_drag without a map: Enter places the pin and the arrows move it', async () => {
    await surface.focus()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('points:1')
    await expect(telemetry).toContainText('pin:45.46420,9.19000')
    await expect(root.locator('[data-slot="geo-map-point"]')).toHaveText('Latitude 45.46420, longitude 9.19000')
    await page.keyboard.press('ArrowRight')
    await expect(telemetry).toContainText('points:2')
    expect((await readTelemetry(telemetry)).pin!.lon).toBeGreaterThan(9.1902)
    await page.keyboard.press('+')
    await expect(telemetry).toContainText('zoom:16.0')
    await expect(surface).toBeFocused()
    await root.getByRole('button', { name: 'Pin at the centre' }).click()
    await expect(telemetry).toContainText('points:3')
    await expect(telemetry).toContainText('pin:45.46420,9.19000')
    await expect(root.getByRole('slider', { name: 'Radius' })).toBeVisible()
  })

  await test.step('the attribution stays, as a safe link', async () => {
    const link = root.getByRole('link', { name: 'Sample streets', exact: true })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)
  })

  assertNoErrors()
})

test.describe('GeoMap on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('taps place the pin and zoom, 44px touch targets and the mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'geo-map')
    const telemetry = stage.getByTestId('geo-map-telemetry')
    const root = stage.locator('[data-slot="geo-map"]')
    await settled(root)

    await root.getByRole('button', { name: 'Pin at the centre' }).tap()
    await expect(telemetry).toContainText('points:1')
    await root.getByRole('button', { name: 'Zoom in', exact: true }).tap()
    await expect(telemetry).toContainText('zoom:16.0')
    await expect(root.getByRole('slider', { name: 'Radius' })).toBeVisible()

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    assertNoErrors()
  })
})
