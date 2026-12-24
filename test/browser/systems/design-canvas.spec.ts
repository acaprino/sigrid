// Compare existing screens and hand a single frame’s notes to a local agent.
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, type Page } from 'playwright/test'
import { expectCleanAudit } from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

/** What a test says to the board: its frames by id, its buttons by their whole name, its sections and its lists. */
function board(page: Page) {
  // The notice after a removal has an Undo of its own: by name, Undo and Redo are the title bar's.
  const bar = page.getByRole('toolbar', { name: 'Sigrid Canvas' })
  const button = (name: string) => (name === 'Undo' || name === 'Redo' ? bar : page).getByRole('button', { name, exact: true })
  return {
    button,
    frames: page.locator('.react-flow__node'),
    frame: (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`),
    /** The name over a frame, with its size, theme and open comments. */
    caption: (id: string) => page.locator(`.canvas-frame-toolbar[data-id="${id}"]`),
    screen: (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`).frameLocator('iframe'),
    drawn: (id: string) => expect(page.locator(`.react-flow__node[data-id="${id}"] [data-frame-state]`)).toHaveAttribute('data-frame-state', 'drawn', { timeout: 15_000 }),
    selected: page.locator('.react-flow__node.selected'),
    status: page.getByRole('status', { name: 'Selection' }),
    /** A closed part of the inspector, by the name it starts with: its row says what is in it too. */
    section: (name: string) => page.locator('[data-slot="disclosure-row"]').filter({ hasText: new RegExp(`^${name}`) }),
    choose: async (label: string, name: RegExp) => {
      await page.getByRole('combobox', { name: label, exact: true }).click()
      await page.getByRole('option', { name }).click()
    },
    pick: async (name: RegExp) => {
      await page.getByRole('combobox', { name: 'Example, app or flow' }).fill(name.source)
      await page.getByRole('option', { name }).first().click()
    },
    /** Where the view is. Pan and zoom are nowhere else on the page. */
    view: () => page.locator('.react-flow__viewport').evaluate(el => {
      const { a, e, f } = new DOMMatrix(getComputedStyle(el).transform)
      return { zoom: a, x: e, y: f }
    }),
    /** Where the board has a frame. */
    place: async (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`).evaluate(el => {
      const { e, f } = new DOMMatrix(getComputedStyle(el).transform)
      return { x: Math.round(e), y: Math.round(f) }
    }),
  }
}
const at = async (locator: ReturnType<Page['locator']>, x: number, y: number) => {
  const box = (await locator.boundingBox())!
  return { x: box.x + x, y: box.y + y }
}
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.waitForTimeout(80)
  await page.mouse.move(to.x, to.y, { steps: 8 })
  await page.mouse.up()
}

test('the design canvas compares local screens with Antidraw layouts and scopes a review', async ({ page }) => {
  const { button, frames, frame, caption, screen, choose, pick, section } = board(page)
  await page.goto('/canvas.html')
  await expect(frames).toHaveCount(3)
  await expect(screen('frame-1').getByText('Complete', { exact: true })).toBeVisible()
  await expect(caption('frame-1')).toContainText('390 × 844')
  await test.step('keyboard moves and gestures can be undone, and Undo does not move the view', async () => {
    const start = (await frame('frame-1').boundingBox())!
    const from = { x: start.x + start.width / 2, y: start.y + 40 }
    await drag(page, from, { x: from.x + 28, y: from.y + 12 })
    await expect.poll(async () => (await frame('frame-1').boundingBox())!.x).toBeGreaterThan(start.x + 15)
    await expect(frame('frame-1')).toBeFocused()
    await page.keyboard.press('Alt+ArrowLeft')
    await button('Undo').click()
    await button('Undo').click()
    await expect.poll(async () => Math.abs((await frame('frame-1').boundingBox())!.x - start.x)).toBeLessThan(2)
    await expect(button('Undo')).toHaveAttribute('aria-disabled', 'true')
  })

  await test.step('review a published Antidraw layout before applying it, then undo it', async () => {
    await section('Antidraw layout').click()
    const file = page.getByLabel('Antidraw canvas.json')
    const upload = (data: unknown) => file.setInputFiles({ name: 'canvas.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) })
    await upload({ version: 2 })
    await expect(page.getByText('The file is not an Antidraw canvas.json version 1.')).toBeVisible()
    await upload({
      version: 1, name: 'Original', components: [{ name: 'Today' }, { name: 'Unknown' }],
      layouts: ['Today', 'Unknown'].map(componentName => ({ componentName, x: -40, y: 80, width: 360, height: 800 })),
    })
    await expect(page.getByText('1 matched, 1 skipped.')).toBeVisible()
    await expect(page.getByText('Today → #1 · 360 × 800 at -40, 80')).toBeVisible()
    await expect(page.getByText('Unknown · no screen has this name')).toBeVisible()
    await expect(caption('frame-1')).toContainText('390 × 844')
    // A component named after its file is matched by hand, and one that matches can be left out.
    await choose('Screen for Unknown', /^Settings$/)
    await expect(page.getByText('2 matched, 0 skipped.')).toBeVisible()
    await expect(page.getByText('Unknown → #3 · 360 × 800 at -40, 80')).toBeVisible()
    await choose('Screen for Unknown', /^No screen$/)
    await expect(page.getByText('1 matched, 1 skipped.')).toBeVisible()
    await section('Agent handoff').click()
    await expect(button('Download selection')).toHaveAttribute('data-variant', 'outline')
    await button('Apply layout').click()
    await expect(caption('frame-1')).toContainText('360 × 800')
    await expect(button('Download selection')).toHaveAttribute('data-variant', 'default')
    await expect(caption('frame-2')).toContainText('390 × 844')
    await button('Undo').click()
    await expect(caption('frame-1')).toContainText('390 × 844')
    await button('Redo').click()
    await expect(caption('frame-1')).toContainText('360 × 800')
    await frame('frame-1').press('Control+z')
    await expect(caption('frame-1')).toContainText('390 × 844')
    await frame('frame-1').press('Control+y')
    await expect(caption('frame-1')).toContainText('360 × 800')
    await button('Undo').click()
    await section('Antidraw layout').click()
  })

  await test.step('navigation in a preview does not move the selection or another frame', async () => {
    await button('Interact with selected frame').click()
    await screen('frame-1').getByText('Settings', { exact: true }).last().click()
    await expect(screen('frame-1').getByText('Reminders', { exact: true })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('Today')
    await button('Interact with selected frame').click()
    await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'false')
    // The screen stays as it was left until it is refreshed.
    await expect(screen('frame-1').getByText('Reminders', { exact: true })).toBeVisible()
    await caption('frame-1').getByRole('button', { name: 'Refresh' }).click()
    await expect(screen('frame-1').getByText('Complete', { exact: true })).toBeVisible()
  })

  await test.step('a duplicate stands beside its original, and neither it nor a size moves the view', async () => {
    const before = await board(page).view()
    await button('Duplicate selected frames').click()
    await expect(frames).toHaveCount(4)
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('2 · Today')
    expect(await board(page).place('frame-4')).toEqual({ x: 454, y: 0 })
    expect(await board(page).view()).toEqual(before)
    await section('Size and look').click()
    await choose('Preview size', /Tablet/)
    await expect(caption('frame-4')).toContainText('768 × 1024')
    await expect(caption('frame-1')).toContainText('390 × 844')
    expect(await board(page).view()).toEqual(before)
    // The frames after it made room.
    expect((await board(page).place('frame-2')).x).toBe(454 + 768 + 64)
    await button('Fit all frames').click()
  })

  await test.step('a size outside the range is explained, the focus goes on, and a frame keeps its own look', async () => {
    const width = page.getByLabel('Width')
    await width.fill('300')
    await width.press('Enter')
    await expect(width).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Use a whole number from 320 to 4096.')).toBeVisible()
    await expect(caption('frame-4')).toContainText('768 × 1024')
    await width.fill('800')
    await width.press('Tab')
    await expect(page.getByLabel('Height')).toBeFocused()
    await expect(caption('frame-4')).toContainText('800 × 1024')
    const visits = await page.evaluate(() => history.length)
    await choose('Theme', /^Brera$/)
    await page.getByRole('group', { name: 'Scheme' }).getByRole('button', { name: 'Dark' }).click()
    await expect(frame('frame-4').locator('iframe')).toHaveAttribute('src', /theme=brera&scheme=dark/)
    await expect(caption('frame-4')).toContainText('800 × 1024 · Brera · Dark')
    await expect(frame('frame-1').locator('iframe')).not.toHaveAttribute('src', /theme=/)
    await button('Undo').click()
    await expect(frame('frame-4').locator('iframe')).toHaveAttribute('src', /theme=brera(?!.*scheme=)/)
    // The browser's Back leaves the board: a frame's address is never a step of it.
    expect(await page.evaluate(() => history.length)).toBe(visits)
  })

  await test.step('only the selected frame’s notes leave the tab', async () => {
    await page.getByLabel('Frame comment').fill('Review the tablet layout')
    await button('Add comment').click()
    await expect(page.getByLabel('Frame comment')).toBeFocused()
    await choose('Selected frame', /1 · Today/)
    await page.getByLabel('Frame comment').fill('Review phone spacing')
    await button('Add comment').click()
    const file = page.waitForEvent('download')
    await button('Download selection').click()
    const raw = await readFile(await (await file).path(), 'utf8')
    const data = JSON.parse(raw)
    expect(data.format).toBe('sigrid-review-v1')
    expect(data.workspace.frames).toHaveLength(4)
    expect(data.selection).toEqual({ frame: 'frame-1', screen: 'today' })
    expect(data.comments).toEqual([{ id: 'note-2', rev: expect.stringMatching(/^[0-9a-f]{8}$/), text: 'Review phone spacing' }])
    // The other note is named without its text, so that an agent that read it before can still close it.
    expect(data.openNotes).toMatchObject([{ frame: 'frame-4', note: 'note-1' }])
    expect(data.workspace.source).toEqual({ kind: 'example', id: 'tasks', file: 'agents/examples/tasks.tsx' })
    expect(Date.parse(data.exportedAt)).not.toBeNaN()
    expect(raw).not.toContain('tablet layout')
    await page.getByText('Include comments on every frame', { exact: true }).click()
    await expect(page.getByRole('checkbox', { name: 'Include comments on every frame' })).toBeChecked()
    const every = JSON.parse(await readFile(await (await Promise.all([page.waitForEvent('download'), button('Download selection').click()]))[0].path(), 'utf8'))
    expect(every.otherFrames).toMatchObject([{ frame: 'frame-4', screen: 'today', comments: [{ id: 'note-1', text: 'Review the tablet layout' }] }])
    await page.getByLabel('Frame comment').fill('Half written')
    await pick(/Mail/)
    await expect(frames).toHaveCount(2)
    await expect(page.getByText('Review phone spacing')).toHaveCount(0)
    await pick(/Tasks/)
    await expect(page.getByText('Review phone spacing')).toBeVisible()
    await expect(page.getByLabel('Frame comment')).toHaveValue('Half written')
  })

  await test.step('a resolved comment can be reopened and a removed one or a removed frame come back, each with one Undo', async () => {
    await button('Resolve').click()
    await expect(page.getByLabel('Frame comment')).toBeFocused()
    await button('Resolved · 1').click()
    await button('Reopen').click()
    await expect(button('Resolve')).toBeFocused()
    await button('Delete comment').click()
    await expect(page.getByText('Review phone spacing')).toHaveCount(0)
    const notice = page.getByRole('status').filter({ has: page.getByRole('button', { name: /^Undo/ }) })
    await expect(notice).toContainText('Comment deleted')
    await notice.getByRole('button', { name: /^Undo/ }).click()
    await expect(page.getByText('Review phone spacing')).toBeVisible()
    await button('Remove selected frames').click()
    await expect(frames).toHaveCount(3)
    await expect(notice).toContainText('“Today” removed')
  })

  await test.step('the board and its drafts come back after a reload, and Reset can be undone', async () => {
    // Removing frame 1 selected the frame that took its place.
    await expect(page).toHaveURL(/\?source=tasks&frame=frame-4$/)
    await page.getByLabel('Frame comment').fill('Unsent thought')
    await page.reload()
    await expect(frames).toHaveCount(3)
    await expect(caption('frame-4')).toContainText('800 × 1024')
    await expect(page.getByText('Review the tablet layout')).toBeVisible()
    await expect(page.getByLabel('Frame comment')).toHaveValue('Unsent thought')
    await section('Board').click()
    await button('Reset board').click()
    await expect(page.getByText('Review the tablet layout')).toHaveCount(0)
    await expect(page.getByLabel('Frame comment')).toHaveValue('')
    await button('Undo').click()
    await expect(page.getByText('Review the tablet layout')).toBeVisible()
  })

  await test.step('any frame but the last can go, and a screen can come back', async () => {
    await frame('frame-3').click()
    await page.keyboard.press('Delete')
    await expect(frames).toHaveCount(2)
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Delete')
    await expect(page.getByText('A board keeps at least one frame, so nothing was deleted.')).toBeVisible()
    await expect(frames).toHaveCount(2)
    await button('Add a screen').click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    await expect(frames).toHaveCount(3)
    // An id is never given twice.
    await expect(frame('frame-3')).toHaveCount(0)
  })
})

test('the canvas pans, zooms, selects and finds as a drawing board does', async ({ page }) => {
  const { button, frames, frame, caption, selected, view, place, status, section, choose } = board(page)
  await page.goto('/canvas.html')
  await expect(frames).toHaveCount(3)
  await board(page).drawn('frame-1')

  await test.step('the wheel pans, over a screen too, and with Ctrl it zooms', async () => {
    const start = await view()
    const over = await at(frame('frame-2'), 100, 200)
    await page.mouse.move(over.x, over.y)
    await page.mouse.wheel(0, 100)
    await expect.poll(async () => (await view()).y).toBeLessThan(start.y - 50)
    await page.mouse.wheel(80, 0)
    await expect.poll(async () => (await view()).x).toBeLessThan(start.x - 40)
    expect((await view()).zoom).toBe(start.zoom)
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, 100)
    await page.keyboard.up('Control')
    await expect.poll(async () => (await view()).zoom).toBeLessThan(start.zoom)
    await button('Fit all frames').click()
  })

  await test.step('a box selects several frames, a drag moves them together, and one Undo takes them back', async () => {
    const first = await at(frame('frame-1'), 0, 0)
    const second = await at(frame('frame-2'), 60, 0)
    const foot = (await frame('frame-1').boundingBox())!.height
    // From the ground beside the frames to inside the second: what the box touches is selected.
    await drag(page, { x: first.x - 16, y: first.y + foot + 8 }, { x: second.x, y: second.y + foot - 80 })
    await expect(selected).toHaveCount(2)
    await expect(status).toHaveText('2 of 3 frames selected')
    const grip = await at(frame('frame-1'), 80, 200)
    await drag(page, grip, { x: grip.x + 40, y: grip.y - 30 })
    const moved = await place('frame-1')
    expect(moved.x).toBeGreaterThan(30)
    expect(await place('frame-2')).toEqual({ x: 454 + moved.x, y: moved.y })
    expect(await place('frame-3')).toEqual({ x: 908, y: 0 })
    await button('Undo').click()
    await expect.poll(() => place('frame-1')).toEqual({ x: 0, y: 0 })
    expect(await place('frame-2')).toEqual({ x: 454, y: 0 })
    await expect(button('Undo')).toHaveAttribute('aria-disabled', 'true')
  })

  await test.step('a look and a size go to every selected frame as one step', async () => {
    await expect(selected).toHaveCount(2)
    await section('Size and look').click()
    await expect(page.getByText('A change here goes to the 2 selected frames.')).toBeVisible()
    await choose('Theme', /^Margin$/)
    await expect(caption('frame-1')).toContainText('Margin')
    await expect(caption('frame-2')).toContainText('Margin')
    await choose('Preview size', /Tablet/)
    await expect(caption('frame-1')).toContainText('768 × 1024')
    await expect(caption('frame-2')).toContainText('768 × 1024')
    await expect(caption('frame-3')).toContainText('390 × 844 · Base')
    await button('Undo').click()
    await expect(caption('frame-2')).toContainText('390 × 844')
    await button('Undo').click()
    await expect(caption('frame-1')).toContainText('Base')
    await expect(caption('frame-2')).toContainText('Base')
    await section('Size and look').click()
  })

  await test.step('a corner resizes a frame at the zoom of the view', async () => {
    await frame('frame-3').click()
    await expect(status).toHaveText('Frame 3 of 3, Settings, 390 × 844 at 908, 0')
    const { zoom } = await view()
    expect(zoom).not.toBe(1)
    const box = (await frame('frame-3').boundingBox())!
    const corner = { x: box.x + box.width, y: box.y + box.height }
    await drag(page, corner, { x: corner.x + 60 * zoom, y: corner.y - 100 * zoom })
    await expect.poll(async () => {
      const [, w, h] = /(\d+) × (\d+)/.exec((await caption('frame-3').innerText()))!.map(Number)
      return Math.abs(w! - 450) + Math.abs(h! - 744)
    }).toBeLessThan(6)
    await button('Undo').click()
    await expect(caption('frame-3')).toContainText('390 × 844')
  })

  await test.step('the keyboard goes from frame to frame, uses a screen and leaves it, and Tab leaves the canvas', async () => {
    await frame('frame-1').click()
    await page.keyboard.press('ArrowRight')
    await expect(frame('frame-2')).toBeFocused()
    await expect(status).toContainText('Frame 2 of 3, Board')
    await page.keyboard.press('Alt+ArrowDown')
    await expect(status).toContainText('at 454, 16')
    await page.keyboard.press('ControlOrMeta+z')
    await expect(status).toContainText('at 454, 0')
    await page.keyboard.press('Enter')
    await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'true')
    await expect(frame('frame-2').locator('iframe')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'false')
    await expect(frame('frame-2')).toBeFocused()
    // The button moves the focus into the screen too, so Escape works at once.
    await button('Interact with selected frame').click()
    await expect(frame('frame-2').locator('iframe')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('3 frames, none selected')
  })

  await test.step('a long move by the keys keeps the frame in view and is one step for Undo', async () => {
    await frame('frame-3').click()
    for (let n = 0; n < 45; n++) await page.keyboard.press('Alt+Shift+ArrowRight')
    for (let n = 0; n < 45; n++) await page.keyboard.press('Alt+ArrowRight')
    const pane = (await page.locator('.react-flow').boundingBox())!
    const box = (await frame('frame-3').boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(pane.x + pane.width + 1)
    await expect(status).toContainText(`at ${908 + 45 + 45 * 16}, 0`)
    await button('Undo').click()
    await expect(status).toContainText('at 908, 0')
    await expect(button('Undo')).toHaveAttribute('aria-disabled', 'true')
    await button('Fit all frames').click()
  })

  await test.step('Find goes to a frame by its name', async () => {
    await frame('frame-1').click()
    await page.keyboard.press('ControlOrMeta+f')
    const field = page.getByRole('combobox', { name: 'Find a frame' }).or(page.getByRole('searchbox', { name: 'Find a frame' }))
    await expect(field).toBeFocused()
    await page.keyboard.type('sett')
    await page.keyboard.press('Enter')
    await expect(status).toContainText('Frame 3 of 3, Settings')
    await page.keyboard.press('Escape')
    await expect(field).toHaveCount(0)
    await expect(frame('frame-3')).toBeFocused()
  })

  await test.step('Arrange puts moved frames back in rows and does nothing the second time', async () => {
    const grip = await at(frame('frame-3'), 80, 200)
    await drag(page, grip, { x: grip.x - 60, y: grip.y + 40 })
    expect(await place('frame-3')).not.toEqual({ x: 908, y: 0 })
    await button('Arrange frames in rows').click()
    await expect.poll(() => place('frame-3')).toEqual({ x: 908, y: 0 })
    await button('Undo').click()
    await button('Arrange frames in rows').click()
    await button('Arrange frames in rows').click()
    await button('Undo').click()
    await button('Undo').click()
    await expect(button('Undo')).toHaveAttribute('aria-disabled', 'true')
  })
})

test('a comment stays on its element, and Inspect describes one for an agent', async ({ page, context, browserName }) => {
  const { button, frame, drawn, view } = board(page)
  await page.goto('/canvas.html')
  await drawn('frame-1')
  const pin = page.locator('[data-comment-pin="1"]')

  await test.step('a click with the Comment tool pins a note on the element, where it stays through a pan and a reload', async () => {
    await button('Comment on an element').click()
    const target = board(page).screen('frame-1').getByText('Complete', { exact: true })
    const spot = await target.boundingBox()
    await page.mouse.click(spot!.x + spot!.width / 2, spot!.y + spot!.height / 2)
    const box = page.getByRole('dialog', { name: 'New comment' })
    await expect(box.getByLabel('Comment')).toBeFocused()
    await page.keyboard.type('Make this quieter')
    await page.keyboard.press('Enter')
    await expect(pin).toBeVisible()
    await expect(page.getByRole('complementary').getByText('Make this quieter')).toBeVisible()
    const gap = async () => {
      const [a, b] = [(await pin.boundingBox())!, (await target.boundingBox())!]
      return { x: Math.round(a.x - b.x), y: Math.round(a.y - b.y) }
    }
    const before = await gap()
    const start = await view()
    // The wheel pans the canvas while the tool has the pointer of the screens.
    await page.mouse.wheel(0, 100)
    await expect.poll(async () => (await view()).y).toBeLessThan(start.y - 50)
    await expect.poll(gap).toEqual(before)
    await page.reload()
    await drawn('frame-1')
    await button('Edit').click()
    await expect(page.getByRole('dialog', { name: 'Comment 1' }).getByLabel('Edit comment')).toHaveValue('Make this quieter')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Comment 1' })).toHaveCount(0)
    await button('Pointer').click()
    await expect(pin).toHaveCount(0)
  })

  await test.step('a pick can be copied, walked from with the arrows and commented on', async () => {
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.keyboard.press('i')
    const spot = await at(frame('frame-1'), 60, 160)
    await page.mouse.click(spot.x, spot.y)
    const picked = page.getByRole('group', { name: 'Picked element' })
    await expect(picked).toBeVisible()
    const named = picked.getByRole('status').filter({ hasText: /./ })
    const name = await named.innerText()
    await page.keyboard.press('ArrowUp')
    await expect.poll(() => named.innerText()).not.toBe(name)
    await picked.getByRole('button', { name: 'Copy for an agent' }).click()
    if (browserName === 'chromium') {
      const copied = await page.evaluate(() => navigator.clipboard.readText())
      expect(copied).toContain('<canvas-selection>')
      expect(copied).toContain('file="agents/examples/tasks.tsx"')
      expect(copied).toContain('screen="today"')
    }
    await picked.getByRole('button', { name: 'Comment on it' }).click()
    await expect(page.getByRole('dialog', { name: 'New comment' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'New comment' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(button('Pointer')).toHaveAttribute('aria-pressed', 'true')
  })

  await test.step('Enter on a frame picks its first element without a pointer', async () => {
    await frame('frame-1').focus()
    await page.keyboard.press('i')
    await page.keyboard.press('Enter')
    const picked = page.getByRole('group', { name: 'Picked element' })
    await expect(picked.getByRole('button', { name: 'Copy for an agent' })).toBeEnabled()
    await page.keyboard.press('Enter')
    await expect(picked.getByRole('button', { name: 'Copy for an agent' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(picked).toHaveCount(0)
    await expect(frame('frame-1')).toBeFocused()
  })
})

test('two tabs on one board keep the work of both', async ({ page, context }) => {
  const other = await context.newPage()
  // The comment as it stands in the list: the other tab gets the unsent draft too.
  const listed = (tab: Page) => tab.locator('[data-note]').getByText('From the first tab')
  await page.goto('/canvas.html')
  await other.goto('/canvas.html')
  await expect(board(other).frames).toHaveCount(3)
  await page.getByLabel('Frame comment').fill('From the first tab')
  await board(page).button('Add comment').click()
  await expect(listed(other)).toBeVisible()
  await board(other).frame('frame-1').click()
  await other.keyboard.press('Alt+ArrowRight')
  await expect(board(other).status).toContainText('at 16, 0')
  await expect(board(page).status).toContainText('at 16, 0')
  await page.reload()
  await expect(listed(page)).toBeVisible()
  await expect(board(page).status).toContainText('at 16, 0')
})

test('test apps and UX flows open in frames, and Escape leaves a preview only when nothing in it is open', async ({ page }) => {
  const { button, frames, frame, caption, screen, drawn, pick } = board(page)
  const interact = button('Interact with selected frame')
  await page.goto('/canvas.html?source=flow:flow-copilot&frame=frame-2')
  await expect(frames).toHaveCount(4)
  await expect(caption('frame-2')).toContainText('(step 2)')
  const step = screen('frame-2')
  await expect(step.getByText('Step 2 of 4')).toBeVisible()
  // An answer stays inside the frame: the gallery's saved choices are not written.
  await interact.click()
  await step.getByText('$2,400 / mo').click()
  await expect(step.getByText('$2,400 / mo')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('sigrid.ux-choices')))).toEqual([])
  await interact.click()

  await page.goto('/canvas.html?source=flow:case-001')
  await expect(frames).toHaveCount(1)
  await expect(caption('frame-1')).toContainText('Replace an expired sign-in code')
  await drawn('frame-1')
  await expect(screen('frame-1').getByText('This screen could not be drawn.')).toHaveCount(0)

  await page.goto('/canvas.html?source=missing-example')
  await expect(page.getByText('Nothing called “missing-example” can open here. Showing Tasks.')).toBeVisible()
  await expect(page).toHaveURL(/\?source=tasks&frame=frame-1$/)

  await page.goto('/canvas.html?source=app:specimen&frame=frame-2')
  const fields = screen('frame-2')
  await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('Fields')
  await interact.click()
  await fields.getByRole('combobox', { name: 'Region' }).click()
  await expect(fields.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(fields.getByRole('listbox')).toBeHidden()
  await expect(interact).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(interact).toHaveAttribute('aria-pressed', 'false')
  await expect(frame('frame-2')).toBeFocused()

  // The source on show, chosen again, calls off one that is still loading.
  let release = () => {}
  const held = new Promise<void>(resolve => { release = resolve })
  await page.goto('/canvas.html')
  await drawn('frame-1')
  await page.route(/\/mail-[^/]*\.js$/, async route => {
    await held
    await route.continue()
  })
  const asked = page.waitForRequest(/\/mail-[^/]*\.js$/)
  await pick(/Mail/)
  await asked
  await pick(/Tasks/)
  const late = page.waitForResponse(/\/mail-[^/]*\.js$/)
  release()
  await (await late).finished()
  // Time enough for the late source to open, if it still did.
  await page.waitForTimeout(500)
  await expect(page).toHaveURL(/\?source=tasks/)
  await expect(frames).toHaveCount(3)

  // The open panel of a tab is part of the page: Escape is not its own.
  await page.goto('/canvas.html?source=app:studio')
  await drawn('frame-1')
  await interact.click()
  await expect(frame('frame-1').locator('iframe')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(interact).toHaveAttribute('aria-pressed', 'false')
})

// The real MCP server, as an agent calls it: one resolve_comment on the file.
function resolveAsAgent(file: string, note: string, reply: string) {
  const input = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'resolve_comment', arguments: { note, reply } } }) + '\n'
  const run = spawnSync(process.execPath, [join(process.cwd(), 'bin', 'sigrid-canvas-mcp.mjs'), file], { input, encoding: 'utf8' })
  expect(run.status, run.stderr).toBe(0)
  return JSON.parse(run.stdout.trim()).result as { isError?: boolean; content: { text: string }[] }
}

test('a file kept in sync follows the board, and a comment an agent resolves in it comes back once', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dir = await mkdtemp(join(tmpdir(), 'sigrid-canvas-'))
  const file = join(dir, 'review.json')
  try {
    // A stand-in for the browser's save dialog, backed by a real file the MCP server also writes.
    let writes = 0
    await page.exposeFunction('canvasWrite', async (text: string) => {
      writes++
      // In one go, as a browser replaces the file when the stream closes: a reader never finds half of it.
      await writeFile(`${file}.part`, text)
      await rename(`${file}.part`, file)
    })
    await page.exposeFunction('canvasRead', async () => {
      try {
        return { text: await readFile(file, 'utf8'), modified: (await stat(file)).mtimeMs }
      } catch {
        return { text: '', modified: 0 }
      }
    })
    await page.addInitScript(() => {
      const host = window as unknown as {
        canvasWrite(text: string): Promise<void>; canvasRead(): Promise<{ text: string; modified: number }>; canvasFailRead?: boolean
      }
      Object.assign(window, {
        showSaveFilePicker: async () => ({
          name: 'review.json',
          createWritable: async () => {
            let data = ''
            return { write: async (text: string) => { data = text }, close: () => host.canvasWrite(data) }
          },
          getFile: async () => {
            const { text, modified } = await host.canvasRead()
            return {
              lastModified: modified,
              text: async () => {
                // A read that fails once, as when another program holds the file for a moment.
                if (!host.canvasFailRead) return text
                host.canvasFailRead = false
                throw new Error('busy')
              },
            }
          },
        }),
      })
    })
    const { section } = board(page)
    const written = async () => JSON.parse(await readFile(file, 'utf8'))
    await page.goto('/canvas.html')
    await section('Agent handoff').click()
    await button('Keep a file in sync').click()
    await expect(page.getByText(/Keeping review.json in sync · written/)).toBeVisible()
    await expect.poll(() => writes).toBe(1)
    await page.getByLabel('Frame comment').fill('Synced note')
    // A draft is not part of the selection: it is not written.
    await page.waitForTimeout(500)
    expect(writes).toBe(1)
    await button('Add comment').click()
    await expect.poll(async () => (await written()).comments).toMatchObject([{ id: 'note-1', text: 'Synced note' }])

    await test.step('the agent resolves the note in the file and Canvas reads the reply, after a failed read', async () => {
      await page.evaluate(() => { (window as unknown as { canvasFailRead: boolean }).canvasFailRead = true })
      const result = resolveAsAgent(file, 'note-1', 'Made the change and checked it at 390 px.')
      expect(result.isError, result.content[0]!.text).toBeUndefined()
      await expect(page.getByText('Could not read the file. Choose it again.').first()).toBeVisible()
      await expect(page.getByText('The agent resolved 1 comment. Undo reopens it.')).toBeVisible({ timeout: 8000 })
      await expect(page.getByText('Could not read the file. Choose it again.')).toHaveCount(0)
      await button('Resolved · 1').click()
      await expect(page.getByText('Made the change and checked it at 390 px.')).toBeVisible()
      await expect(page.getByText('Resolved by the agent')).toBeVisible()
      // Canvas writes again: the note is no longer open and the answer is not kept.
      await expect.poll(async () => {
        const data = await written()
        return [data.comments, data.resolutions]
      }).toEqual([[], undefined])
    })

    await test.step('Undo reopens it and later reads do not close it again', async () => {
      await button('Undo').click()
      await expect(button('Resolve')).toBeVisible()
      await expect(page.getByText(/The agent resolved/)).toHaveCount(0)
      await expect.poll(async () => (await written()).comments).toMatchObject([{ id: 'note-1', text: 'Synced note' }])
      await page.waitForTimeout(2500)
      await expect(button('Resolve')).toBeVisible()
      await expect(button('Resolved · 1')).toHaveCount(0)
    })

    await test.step('a reload says that the sync stopped, and the file can be chosen again', async () => {
      await page.reload()
      // The stand-in cannot be kept by the browser, as a real file can: the person chooses it again.
      await expect(page.getByText(/The reload stopped the sync with review.json/).filter({ visible: true })).toHaveCount(1)
      await section('Agent handoff').click()
      await button('Keep a file in sync').click()
      await expect(page.getByText(/Keeping review.json in sync · written/)).toBeVisible()
      await expect(page.getByText(/The reload stopped the sync/)).toHaveCount(0)
    })

    await test.step('without sync, the answers are read back from a file', async () => {
      await button('Stop keeping the file in sync').click()
      const count = writes
      await page.getByLabel('Frame comment').fill('Not synced')
      await button('Add comment').click()
      await expect(page.getByText('Not synced', { exact: true })).toBeVisible()
      expect(writes).toBe(count)
      const download = page.waitForEvent('download')
      await button('Download selection').click()
      const exported = join(dir, 'exported.json')
      await (await download).saveAs(exported)
      expect(resolveAsAgent(exported, 'note-2', 'Done.').isError).toBeUndefined()
      const answers = page.getByLabel('Selection file with the agent’s answers')
      // Beside the button, and in the footer for the inspector that covers it on a phone.
      await answers.setInputFiles(exported)
      await expect(page.getByText('The agent resolved 1 comment. Undo reopens it.')).toHaveCount(2)
      await expect(button('Resolved · 1')).toBeVisible()
      await answers.setInputFiles(exported)
      await expect(page.getByText('The file has no new answers.').first()).toBeVisible()
      await answers.setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"x"}') })
      await expect(page.getByText('The file is not a Sigrid Canvas selection.').first()).toBeVisible()
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a preview address shows one screen, and an unknown one says so', async ({ page }) => {
  await page.goto('/canvas.html?source=app:specimen&screen=controls&theme=brera&scheme=dark')
  await expect(page.getByRole('heading', { name: 'Buttons' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await page.goto('/canvas.html?source=tasks&screen=nowhere')
  await expect(page.getByText('This screen is not in Tasks.')).toBeVisible()
})

test('a narrow touch canvas pans under a finger, moves a frame by its name and exposes the inspector', async ({ browser, browserName }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', reducedMotion: 'reduce' })
  try {
    const { button, frame, caption, view, place, drawn, status } = board(page)
    await page.goto('/canvas.html')
    await expect.poll(async () => (await frame('frame-1').boundingBox())?.width).toBeGreaterThan(250)
    await drawn('frame-1')
    // What a phone cannot do another way stays in the bar. The zoom, which a pinch covers, is in its menu.
    for (const name of ['Interact with selected frame', 'Comment on an element', 'Remove selected frames']) await expect(button(name)).toBeVisible()
    await expect(button('Zoom in')).toBeHidden()

    await test.step('a swipe over a screen moves the view and not the frame, with a tool on too', async () => {
      test.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      const cdp = await page.context().newCDPSession(page)
      const swipe = async (from: { x: number; y: number }, dx: number, dy: number) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] })
        for (let i = 1; i <= 10; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + dx * i / 10, y: from.y + dy * i / 10, id: 1 }] })
          await page.waitForTimeout(16)
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      const start = await view()
      await swipe(await at(frame('frame-1'), 150, 400), 0, -150)
      await expect.poll(async () => Math.round((await view()).y - start.y)).toBe(-150)
      expect(await place('frame-1')).toEqual({ x: 0, y: 0 })
      await button('Comment on an element').tap()
      await swipe(await at(frame('frame-1'), 150, 400), 0, 150)
      await expect.poll(async () => Math.abs((await view()).y - start.y)).toBeLessThan(20)
      const spot = await at(frame('frame-1'), 150, 200)
      await page.touchscreen.tap(spot.x, spot.y)
      await expect(page.getByRole('dialog', { name: 'New comment' })).toBeVisible()
      await button('Pointer').tap()
      await expect(page.getByRole('dialog', { name: 'New comment' })).toHaveCount(0)
      const name = (await caption('frame-1').locator('[data-frame-name]').boundingBox())!
      await swipe({ x: name.x + 20, y: name.y + name.height / 2 }, 40, 60)
      await expect.poll(async () => (await place('frame-1')).y).toBeGreaterThan(40)
      await expect(status).not.toContainText('at 0, 0')
      // Chromium takes a tap in the instant after a swipe for the end of its momentum.
      await page.waitForTimeout(400)
      await button('Undo').tap()
      await expect.poll(() => place('frame-1')).toEqual({ x: 0, y: 0 })
    })

    await button('Frame settings and comments').tap()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toBeVisible()
    await page.getByLabel('Frame comment').fill('Phone note')
    await button('Add comment').tap()
    await expect(page.getByText('Phone note')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  } finally {
    await page.close()
  }
})

test('the board passes the page audit at both sizes, in both schemes and from right to left', async ({ page, browser }) => {
  /** The board with a comment and every section open. */
  const filled = async (on: Page, touch: boolean) => {
    const { button, drawn, section } = board(on)
    await on.goto('/canvas.html')
    await drawn('frame-1')
    if (touch) await button('Frame settings and comments').click()
    await on.getByLabel('Frame comment').fill('Fix the spacing')
    await button('Add comment').click()
    for (const name of ['Size and look', 'Antidraw layout', 'Agent handoff', 'Board']) await section(name).click()
  }
  const everyScheme = async (on: Page, touch: boolean) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await on.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await expect(on.locator('html')).toHaveAttribute('data-scheme', colorScheme)
      await expectCleanAudit(on, { touch })
    }
  }
  await filled(page, false)
  const { button, frame } = board(page)
  await test.step('1440 px, with every section open, then with a comment on a picked element', async () => {
    await everyScheme(page, false)
    await button('Inspect elements').click()
    const spot = await at(frame('frame-1'), 60, 160)
    await page.mouse.click(spot.x, spot.y)
    await button('Comment on it').click()
    await expect(page.getByRole('dialog', { name: 'New comment' })).toBeVisible()
    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await button('Pointer').click()
  })
  await test.step('from right to left', async () => {
    await page.evaluate(() => { document.documentElement.dir = 'rtl' })
    await expectCleanAudit(page)
    const [panel, canvas] = [(await page.getByRole('complementary').boundingBox())!, (await page.locator('.react-flow').boundingBox())!]
    expect(panel.x).toBeLessThan(canvas.x)
  })
  await test.step('390 px under a finger, with the inspector over the canvas and closed', async () => {
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    try {
      await filled(phone, true)
      await everyScheme(phone, true)
      await board(phone).button('Close').click()
      await everyScheme(phone, true)
    } finally {
      await phone.close()
    }
  })
})

test('showcase tools and the agent guide lead to the same Sigrid Canvas workspace', async ({ page }) => {
  await page.goto('/?view=agents#agents-canvas')
  await expect(page.getByRole('heading', { name: 'From a frame to an agent' })).toBeVisible()
  await expect(page.getByText('Review a selection', { exact: true })).toBeVisible()
  const links = page.getByRole('link', { name: 'Sigrid Canvas', exact: true })
  await expect(links).toHaveCount(2)
  for (const link of await links.all()) await expect(link).toHaveAttribute('href', 'canvas.html')
  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog')
  await palette.getByRole('combobox').fill('Antidraw')
  await expect(palette.getByRole('option', { name: 'Open Sigrid Canvas' })).toBeVisible()
})

test('large boards keep comparison frames available without loading every screen', async ({ page }) => {
  const { button, frames, frame } = board(page)
  await page.goto('/canvas.html')
  // Select all, twice over: 3, 6, 12, 24 frames.
  await frame('frame-1').click()
  for (let n = 6; n <= 24; n *= 2) {
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+d')
    await expect(frames).toHaveCount(n)
  }
  const asleep = page.locator('.react-flow__node').filter({ has: page.locator('[data-frame-state="asleep"]') })
  await expect(asleep).toHaveCount(12)
  await expect(page.locator('.react-flow__node iframe')).toHaveCount(12)
  // One chosen loads, and a duplicate of it does not put the original to sleep.
  await board(page).choose('Selected frame', /^23 /)
  const last = page.locator('.react-flow__node.selected')
  await expect(last).toHaveCount(1)
  await expect(last.locator('iframe')).toBeAttached()
  const id = (await last.getAttribute('data-id'))!
  await button('Duplicate selected frames').click()
  await expect(frames).toHaveCount(25)
  await expect(frame(id).locator('iframe')).toBeAttached()
  await expect(asleep.first()).toContainText('Select to load this screen')
})
