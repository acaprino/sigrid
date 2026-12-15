# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: components\data-table.spec.ts >> DataTable, DataTableColumnsMenu and Table behavior, resizing, RTL and adaptivity
- Location: test\browser\components\data-table.spec.ts:130:1

# Error details

```
Error: expect(received).toBeLessThanOrEqual(expected)

Expected: <= 1
Received:    16
```

# Page snapshot

```yaml
- main [ref=e4]:
  - generic [ref=e6]:
    - generic [ref=e7]:
      - heading "Data table bench" [level=1] [ref=e8]
      - generic [ref=e9]: sort:name:desc anim:false widths:kind=77 size=64 widthChanges:1 locked:false hidden:size selected:none
    - generic [ref=e10]:
      - heading "Default layout and sorting" [level=2] [ref=e11]
      - button "Animated sort" [ref=e13]
      - table "Default files" [ref=e15]:
        - rowgroup [ref=e16]:
          - row [ref=e17]:
            - columnheader "Sort by Name" [ref=e18]:
              - button "Sort by Name" [ref=e19]: Name
            - columnheader "Kind" [ref=e23]
            - columnheader "Size" [ref=e24]
        - rowgroup [ref=e25]:
          - row [ref=e26]:
            - cell "Survey" [ref=e27]
            - cell "Sheet" [ref=e28]
            - cell "40" [ref=e29]
          - row [ref=e30]:
            - cell "Report" [ref=e31]
            - cell "PDF" [ref=e32]
            - cell "12" [ref=e33]
          - row [ref=e34]:
            - cell "Budget" [ref=e35]
            - cell "Doc" [ref=e36]
            - cell "24" [ref=e37]
    - separator [aria-hidden] [ref=e38]
    - generic [ref=e39]:
      - heading "Fixed column widths" [level=2] [ref=e40]
      - table "Fixed width files" [ref=e42]:
        - rowgroup [ref=e48]:
          - row [ref=e49]:
            - columnheader "Sort by Name" [ref=e50]:
              - button "Sort by Name" [ref=e51]:
                - generic [ref=e52]: Name
            - columnheader "Kind" [ref=e53]
            - columnheader "Size" [ref=e54]
            - columnheader [aria-hidden] [ref=e55]
        - rowgroup [ref=e56]:
          - row [ref=e57]:
            - cell "Report" [ref=e58]
            - cell "PDF" [ref=e59]
            - cell "12" [ref=e60]
            - cell [aria-hidden] [ref=e61]
          - row [ref=e62]:
            - cell "Survey" [ref=e63]
            - cell "Sheet" [ref=e64]
            - cell "40" [ref=e65]
            - cell [aria-hidden] [ref=e66]
    - separator [aria-hidden] [ref=e67]
    - generic [ref=e68]:
      - heading "Resizable columns" [level=2] [ref=e69]
      - generic [ref=e70]:
        - button "Preset widths" [ref=e71]
        - button "Reset widths" [ref=e72]
        - button "Lock Kind resize" [ref=e73]
      - table "Resizable files" [ref=e75]:
        - rowgroup [ref=e80]:
          - row [ref=e81]:
            - columnheader "Name" [ref=e82]:
              - button "Sort by Name" [ref=e83]:
                - generic [ref=e84]: Name
              - separator "Resize Name" [ref=e85]
            - columnheader "Kind" [ref=e86]:
              - text: Kind
              - separator "Resize Kind" [active] [ref=e87]
            - columnheader "Size" [ref=e88]:
              - text: Size
              - separator "Resize Size" [ref=e89]
        - rowgroup [ref=e90]:
          - row [ref=e91]:
            - cell "Report" [ref=e92]
            - cell "PDF" [ref=e93]
            - cell "12" [ref=e94]
          - row [ref=e95]:
            - cell "Survey" [ref=e96]
            - cell "Sheet" [ref=e97]
            - cell "40" [ref=e98]
    - separator [aria-hidden] [ref=e99]
    - generic [ref=e100]:
      - heading "Column visibility and groups" [level=2] [ref=e101]
      - button "Columns" [ref=e103]
      - treegrid "Grouped files" [ref=e105]:
        - rowgroup [ref=e106]:
          - row [ref=e107]:
            - columnheader "Name" [ref=e108]
            - columnheader "Kind" [ref=e109]
        - rowgroup [ref=e110]:
          - row [level=1] [ref=e111]:
            - gridcell "Documents" [ref=e112]
          - row [level=1] [ref=e115]:
            - gridcell "Survey" [ref=e116]
            - gridcell "Sheet" [ref=e119]
          - row [level=1] [ref=e120]:
            - gridcell "Report" [ref=e121]
            - gridcell "PDF" [ref=e124]
    - separator [aria-hidden] [ref=e125]
    - generic [ref=e126]:
      - heading "Pinned first column and selection" [level=2] [ref=e127]
      - table "Pinned selectable files" [ref=e129]:
        - rowgroup [ref=e138]:
          - row [ref=e139]:
            - columnheader "Select all" [ref=e140]:
              - checkbox "Select all" [ref=e142]
            - columnheader "Name" [ref=e144]
            - columnheader "Kind" [ref=e145]
            - columnheader "Owner" [ref=e146]
            - columnheader "Size" [ref=e147]
            - columnheader "Notes" [ref=e148]
            - columnheader [aria-hidden] [ref=e149]
        - rowgroup [ref=e150]:
          - row [ref=e151]:
            - cell [ref=e152]:
              - checkbox "Select Report" [ref=e154]
            - cell "Report" [ref=e156]
            - cell "PDF" [ref=e157]
            - cell "Marco Rossi" [ref=e158]
            - cell "12" [ref=e159]
            - cell "Quarterly board summary" [ref=e160]
            - cell [aria-hidden] [ref=e161]
          - row [ref=e162]:
            - cell [ref=e163]:
              - checkbox "Select Survey" [ref=e165]
            - cell "Survey" [ref=e167]
            - cell "Sheet" [ref=e168]
            - cell "Giulia Bianchi" [ref=e169]
            - cell "40" [ref=e170]
            - cell "Field responses compiled" [ref=e171]
            - cell [aria-hidden] [ref=e172]
          - row [ref=e173]:
            - cell [ref=e174]:
              - checkbox "Select Budget" [ref=e176]
            - cell "Budget" [ref=e178]
            - cell "Doc" [ref=e179]
            - cell "Luca Ferrari" [ref=e180]
            - cell "24" [ref=e181]
            - cell "Annual forecast revision" [ref=e182]
            - cell [aria-hidden] [ref=e183]
    - separator [aria-hidden] [ref=e184]
    - generic [ref=e185]:
      - heading "Primitive table" [level=2] [ref=e186]
      - table "Workspace plans" [ref=e188]:
        - caption [ref=e189]: Workspace plans and monthly quotas
        - rowgroup [ref=e190]:
          - row [ref=e191]:
            - columnheader "Plan" [ref=e192]
            - columnheader "Region" [ref=e193]
            - columnheader "Status" [ref=e194]
            - columnheader "Seats" [ref=e195]
            - columnheader "Storage" [ref=e196]
            - columnheader "Monthly" [ref=e197]
        - rowgroup [ref=e198]:
          - row [ref=e199]:
            - cell "Solo" [ref=e200]
            - cell "Europe West" [ref=e201]
            - cell "Active" [ref=e202]
            - cell "1" [ref=e204]
            - cell "10 GB" [ref=e205]
            - cell "€ 0" [ref=e206]
          - row [ref=e207]:
            - cell "Team" [ref=e208]
            - cell "North America" [ref=e209]
            - cell "Active" [ref=e210]
            - cell "12" [ref=e212]
            - cell "250 GB" [ref=e213]
            - cell "€ 96" [ref=e214]
          - row [ref=e215]:
            - cell "Enterprise" [ref=e216]
            - cell "Asia Pacific" [ref=e217]
            - cell "Ended" [ref=e218]
            - cell "40" [ref=e220]
            - cell "2,000 GB" [ref=e221]
            - cell "€ 280" [ref=e222]
```

# Test source

```ts
  196 |     await page.evaluate(() => {
  197 |       for (const animation of document.getAnimations()) animation.finish()
  198 |     })
  199 |     await waitFrames(page, 1)
  200 | 
  201 |     await clearRowAnimateCalls(page)
  202 |     await sortName.click()
  203 |     await expect(nameHeader).toHaveAttribute('aria-sort', 'none')
  204 |     expect(await rowOrder(defaultTable)).toEqual(['a', 'b', 'c'])
  205 |     await expect(telemetry).toContainText('sort:none')
  206 |     const resetCalls = await getRowAnimateCalls(page)
  207 |     expect(resetCalls.length).toBe(2)
  208 |     expect(resetCalls.map((call) => call.rowId).sort()).toEqual(['a', 'b'])
  209 | 
  210 |     // With `animated={false}`, rows still sort cleanly through asc -> desc while running zero FLIP animations.
  211 |     const animToggle = defaultSection.getByRole('button', { name: 'Animated sort', exact: true })
  212 |     await animToggle.click()
  213 |     await expect(animToggle).toHaveAttribute('aria-pressed', 'false')
  214 |     await expect(telemetry).toContainText('anim:false')
  215 | 
  216 |     await clearRowAnimateCalls(page)
  217 |     await sortName.click()
  218 |     await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
  219 |     expect(await rowOrder(defaultTable)).toEqual(['c', 'a', 'b'])
  220 |     expect(await getRowAnimateCalls(page)).toEqual([])
  221 | 
  222 |     await sortName.click()
  223 |     await expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
  224 |     expect(await rowOrder(defaultTable)).toEqual(['b', 'a', 'c'])
  225 |     expect(await getRowAnimateCalls(page)).toEqual([])
  226 | 
  227 |     await setBenchState(page, { motion: 'off' })
  228 |     await page.emulateMedia({ reducedMotion: 'reduce' })
  229 |     await waitFrames(page, 2)
  230 |   })
  231 | 
  232 |   await test.step('fixed columnWidths applies table-fixed, col pixel widths and trailing filler cells', async () => {
  233 |     await expect(fixedTable).toHaveClass(/table-fixed/)
  234 |     const colWidths = await fixedTable.locator('colgroup col').evaluateAll((cols) =>
  235 |       cols.map((col) => (col as HTMLElement).style.width),
  236 |     )
  237 |     expect(colWidths).toEqual(['300px', '100px', '80px', ''])
  238 |     const tableBox = await requireBox(fixedTable)
  239 |     expect(tableBox.width).toBeGreaterThanOrEqual(480)
  240 |     // 1 header filler + 2 body row fillers.
  241 |     await expect(fixedTable.locator('[data-slot="table-filler"]')).toHaveCount(3)
  242 |   })
  243 | 
  244 |   await test.step('resizable columns expose clean headers, keyboard ArrowRight/Home, wide grow > 640px, double-click release, resizable:false and pointer drag/cancel', async () => {
  245 |     // Headings with resize handles are named by their column alone.
  246 |     const headerLabels = await resizableTable.getByRole('columnheader').evaluateAll((ths) =>
  247 |       ths.map((th) => th.getAttribute('aria-label')),
  248 |     )
  249 |     expect(headerLabels).toEqual(['Name', 'Kind', 'Size'])
  250 |     await expect(resizableTable.getByRole('columnheader', { name: 'Kind', exact: true })).toBeVisible()
  251 | 
  252 |     const nameHandle = resizableTable.getByRole('separator', { name: 'Resize Name', exact: true })
  253 |     const kindHandle = resizableTable.getByRole('separator', { name: 'Resize Kind', exact: true })
  254 |     const sizeHandle = resizableTable.getByRole('separator', { name: 'Resize Size', exact: true })
  255 | 
  256 |     // A growing column drawn wider than 640px widens by +16px on ArrowRight instead of clamping down to 640px.
  257 |     await expect.poll(async () => Number(await nameHandle.getAttribute('aria-valuenow'))).toBeGreaterThan(640)
  258 |     const drawnName = Number(await nameHandle.getAttribute('aria-valuenow'))
  259 |     await nameHandle.focus()
  260 |     await page.keyboard.press('ArrowRight')
  261 |     const afterWideRight = Number(await nameHandle.getAttribute('aria-valuenow'))
  262 |     expect(afterWideRight).toBeGreaterThan(640)
  263 |     expect(Math.abs(afterWideRight - (drawnName + 16))).toBeLessThanOrEqual(1)
  264 |     expect(
  265 |       await resizableTable.locator('col[data-column="name"]').evaluate((col) => (col as HTMLElement).style.width),
  266 |     ).toBe(`${afterWideRight}px`)
  267 |     await expect(resizableTable.locator('[data-slot="table-filler"]')).toHaveCount(3)
  268 | 
  269 |     // Double-clicking a growing column handle releases its fixed width back to auto and removes the trailing filler.
  270 |     await nameHandle.scrollIntoViewIfNeeded()
  271 |     await nameHandle.dblclick()
  272 |     const releasedNameStyle = await resizableTable
  273 |       .locator('col[data-column="name"]')
  274 |       .evaluate((col) => (col as HTMLElement).style.width)
  275 |     expect(releasedNameStyle).toBe('')
  276 |     await expect(resizableTable.locator('[data-slot="table-filler"]')).toHaveCount(0)
  277 |     await expect(telemetry).not.toContainText('name=')
  278 | 
  279 |     // Resetting clears all column widths back to auto layout.
  280 |     await resizableSection.getByRole('button', { name: 'Reset widths', exact: true }).click()
  281 |     await expect(resizableTable.locator('colgroup')).toHaveCount(0)
  282 |     await expect(resizableTable).not.toHaveClass(/table-fixed/)
  283 |     await waitFrames(page, 2)
  284 | 
  285 |     // Keyboard ArrowRight (+16px) freezes sibling non-growing columns and leaves growing Name auto; Home clamps to minWidth (64px).
  286 |     const drawnKind = Number(await kindHandle.getAttribute('aria-valuenow'))
  287 |     const drawnSize = Number(await sizeHandle.getAttribute('aria-valuenow'))
  288 |     expect(drawnKind).toBeGreaterThan(0)
  289 |     expect(drawnSize).toBeGreaterThan(0)
  290 | 
  291 |     await kindHandle.focus()
  292 |     await page.keyboard.press('ArrowRight')
  293 |     const kindAfterRight = Number(await kindHandle.getAttribute('aria-valuenow'))
  294 |     const sizeAfterRight = Number(await sizeHandle.getAttribute('aria-valuenow'))
  295 |     expect(Math.abs(kindAfterRight - (drawnKind + 16))).toBeLessThanOrEqual(1)
> 296 |     expect(Math.abs(sizeAfterRight - drawnSize)).toBeLessThanOrEqual(1)
      |                                                  ^ Error: expect(received).toBeLessThanOrEqual(expected)
  297 |     expect(
  298 |       await resizableTable.locator('col[data-column="name"]').evaluate((col) => (col as HTMLElement).style.width),
  299 |     ).toBe('')
  300 | 
  301 |     await page.keyboard.press('Home')
  302 |     await expect(kindHandle).toHaveAttribute('aria-valuenow', '64')
  303 |     expect(
  304 |       await resizableTable.locator('col[data-column="kind"]').evaluate((col) => (col as HTMLElement).style.width),
  305 |     ).toBe('64px')
  306 | 
  307 |     // Exact +16px step from an explicit integer width (64 -> 80).
  308 |     await page.keyboard.press('ArrowRight')
  309 |     await expect(kindHandle).toHaveAttribute('aria-valuenow', '80')
  310 |     expect(
  311 |       await resizableTable.locator('col[data-column="kind"]').evaluate((col) => (col as HTMLElement).style.width),
  312 |     ).toBe('80px')
  313 | 
  314 |     // Column with `resizable: false` omits its separator handle cleanly.
  315 |     const lockBtn = resizableSection.getByRole('button', { name: 'Lock Kind resize', exact: true })
  316 |     await lockBtn.click()
  317 |     await expect(lockBtn).toHaveAttribute('aria-pressed', 'true')
  318 |     const lockedHandles = await resizableTable.getByRole('separator').evaluateAll((els) =>
  319 |       els.map((el) => el.getAttribute('aria-label')),
  320 |     )
  321 |     expect(lockedHandles).toEqual(['Resize Name', 'Resize Size'])
  322 |     await lockBtn.click()
  323 |     await expect(lockBtn).toHaveAttribute('aria-pressed', 'false')
  324 |     await expect(resizableTable.getByRole('separator')).toHaveCount(3)
  325 | 
  326 |     // Preset `{ kind: 100, size: 70 }`: real pointer drag resizes `<col>` live, `pointercancel` rolls back without firing `onColumnWidthsChange`, and a completed drag commits.
  327 |     await resizableSection.getByRole('button', { name: 'Preset widths', exact: true }).click()
  328 |     const kindCol = resizableTable.locator('col[data-column="kind"]')
  329 |     expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('100px')
  330 |     await expect(telemetry).toContainText('widths:kind=100 size=70 widthChanges:0')
  331 | 
  332 |     await kindHandle.scrollIntoViewIfNeeded()
  333 |     const grip = await requireBox(kindHandle)
  334 |     const startX = Math.round(grip.x + grip.width / 2)
  335 |     const startY = Math.round(grip.y + grip.height / 2)
  336 | 
  337 |     // Capture the real browser pointerId assigned on pointerdown so synthetic pointercancel matches active capture.
  338 |     await kindHandle.evaluate((el) => {
  339 |       el.addEventListener(
  340 |         'pointerdown',
  341 |         (event) => {
  342 |           ;(window as unknown as { __sigridLastPointerId?: number }).__sigridLastPointerId = (
  343 |             event as PointerEvent
  344 |           ).pointerId
  345 |         },
  346 |         { capture: true, once: true },
  347 |       )
  348 |     })
  349 | 
  350 |     await page.mouse.move(startX, startY)
  351 |     await page.mouse.down()
  352 |     await page.mouse.move(startX + 60, startY, { steps: 4 })
  353 |     await expect(kindHandle).toHaveAttribute('data-dragging', '')
  354 |     expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('160px')
  355 |     await expect(telemetry).toContainText('widthChanges:0')
  356 | 
  357 |     await kindHandle.evaluate((el) => {
  358 |       const pointerId = (window as unknown as { __sigridLastPointerId?: number }).__sigridLastPointerId ?? 1
  359 |       el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, cancelable: false, pointerId, pointerType: 'mouse' }))
  360 |     })
  361 |     await page.mouse.up()
  362 |     await expect(kindHandle).not.toHaveAttribute('data-dragging', /.*/)
  363 |     expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('100px')
  364 |     await expect(telemetry).toContainText('widths:kind=100 size=70 widthChanges:0')
  365 | 
  366 |     // Real pointer drag released with pointerup commits `{ kind: 140, size: 70 }`.
  367 |     const grip2 = await requireBox(kindHandle)
  368 |     const dragX = Math.round(grip2.x + grip2.width / 2)
  369 |     const dragY = Math.round(grip2.y + grip2.height / 2)
  370 |     await page.mouse.move(dragX, dragY)
  371 |     await page.mouse.down()
  372 |     await page.mouse.move(dragX + 40, dragY, { steps: 4 })
  373 |     expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('140px')
  374 |     await page.mouse.up()
  375 | 
  376 |     await expect(kindHandle).toHaveAttribute('aria-valuenow', '140')
  377 |     expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('140px')
  378 |     await expect(telemetry).toContainText('widths:kind=140 size=70 widthChanges:1')
  379 |   })
  380 | 
  381 |   await test.step('hiddenColumns, isGroupRow colspan and DataTableColumnsMenu toggle column visibility live', async () => {
  382 |     const groupCell = groupedGrid.locator('tr[data-group] td')
  383 | 
  384 |     // Initially `size` is hidden: no Size header/cells, group row spans the 2 visible columns.
  385 |     await expect(groupedGrid.getByRole('columnheader', { name: 'Size', exact: true })).toHaveCount(0)
  386 |     await expect(groupedGrid.getByText('40', { exact: true })).toHaveCount(0)
  387 |     await expect(groupedGrid.getByRole('columnheader', { name: 'Kind', exact: true })).toBeVisible()
  388 |     await expect(groupCell).toHaveAttribute('colspan', '2')
  389 | 
  390 |     // Open `DataTableColumnsMenu`: Name is checked + disabled (`hideable: false`), Kind checked, Size unchecked.
  391 |     const columnsTrigger = columnsMenuSection.getByRole('button', { name: 'Columns', exact: true })
  392 |     await columnsTrigger.click()
  393 |     const menu = page.getByRole('menu')
  394 |     await expect(menu).toBeVisible()
  395 | 
  396 |     const items = menu.getByRole('menuitemcheckbox')
```