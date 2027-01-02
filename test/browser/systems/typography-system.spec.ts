// System Playwright E2E suite for Sigrid's Typography system:
// live body/heading/numeric font switching (`applyFont`, `applyHeadingFont`, `applyNumericFont`),
// all exported type scales (`THEME_TYPE_SCALES`), `Heading` levels 1-4 + `display` + `label`,
// `Text` variants (`body`, `muted`, `kicker`, `mono`, `numeric`, `truncate`, `selectable`),
// `TextList` (unordered + ordered), `Kbd` and `Shortcut` (plain vs boxed `data-keys`),
// 200% root text scaling without overflow or clipped headings/labels, container widths [720, 360, 240],
// `expectResponsiveSweep`, mobile touch 390x844, light/dark/RTL, and clean `auditPage`.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

type ComputedTypeMetrics = {
  fontFamily: string
  fontSize: number
  lineHeight: number
  fontWeight: string
  fontVariantNumeric: string
  fontStretch: string
  textTransform: string
  color: string
  userSelect: string
  textOverflow: string
  overflowX: string
  whiteSpace: string
  borderTopWidth: string
  borderTopStyle: string
  backgroundColor: string
  boxShadow: string
  height: number
  listStyleType: string
}

async function readStyle(locator: Locator): Promise<ComputedTypeMetrics> {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el)
    return {
      fontFamily: s.fontFamily,
      fontSize: parseFloat(s.fontSize) || 0,
      lineHeight: parseFloat(s.lineHeight) || 0,
      fontWeight: s.fontWeight,
      fontVariantNumeric: s.fontVariantNumeric,
      fontStretch: s.fontStretch,
      textTransform: s.textTransform,
      color: s.color,
      userSelect: s.userSelect,
      textOverflow: s.textOverflow,
      overflowX: s.overflowX,
      whiteSpace: s.whiteSpace,
      borderTopWidth: s.borderTopWidth,
      borderTopStyle: s.borderTopStyle,
      backgroundColor: s.backgroundColor,
      boxShadow: s.boxShadow,
      height: parseFloat(s.height) || 0,
      listStyleType: s.listStyleType,
    }
  })
}

async function pickSelectOption(
  page: Page,
  stage: Locator,
  comboboxName: string,
  optionLabel: string,
  touch = false,
): Promise<void> {
  const trigger = stage.getByRole('combobox', { name: comboboxName, exact: true })
  if (touch) await trigger.tap()
  else await trigger.click()
  const listbox = page.getByRole('listbox', { name: comboboxName })
  await expect(listbox).toBeVisible()
  const option = listbox.getByRole('option', { name: optionLabel, exact: true })
  if (touch) await option.tap()
  else await option.click()
  await expect(listbox).toBeHidden()
  await waitFrames(page, 2)
}

test('Typography system live fonts, type scales, headings, text variants, lists, keys, 200% scaling and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'typography-system')
  const scope = stage.getByTestId('typography-scope')
  const telemetry = stage.getByTestId('typography-telemetry')

  const h1 = stage.getByTestId('heading-h1')
  const h2 = stage.getByTestId('heading-h2')
  const h3 = stage.getByTestId('heading-h3')
  const h4 = stage.getByTestId('heading-h4')
  const hDisplay = stage.getByTestId('heading-display')
  const hLabel = stage.getByTestId('heading-label')

  const textBody = stage.getByTestId('text-body')
  const textMuted = stage.getByTestId('text-muted')
  const textKicker = stage.getByTestId('text-kicker')
  const textMono = stage.getByTestId('text-mono')
  const textNumeric = stage.getByTestId('text-numeric')
  const textTruncate = stage.getByTestId('text-truncate')
  const textSelectable = stage.getByTestId('text-selectable')

  const listUnordered = stage.getByTestId('text-list-unordered')
  const listOrdered = stage.getByTestId('text-list-ordered')

  const kbdHint = stage.getByTestId('kbd-hint')
  const kbdInText = stage.getByTestId('kbd-intext')
  const shortcutCombo = stage.getByTestId('shortcut-combo')
  const shortcutSeq = stage.getByTestId('shortcut-seq')

  const cardTitle = stage.locator('[data-testid="type-card"] [data-slot="card-title"]')
  const metricFigure = stage.locator('[data-testid="type-card"] [data-slot="count"][data-figure]')
  const inlineCount = stage.locator('[data-testid="type-card"] [data-slot="count"]:not([data-figure])')
  const primaryBtn = stage.getByTestId('type-primary-btn')

  await test.step('Heading levels 1-4 + display, Text variants, TextList, and tabular numeric defaults render cleanly', async () => {
    expect(await h1.evaluate((el) => el.tagName)).toBe('H1')
    expect(await h2.evaluate((el) => el.tagName)).toBe('H2')
    expect(await h3.evaluate((el) => el.tagName)).toBe('H3')
    expect(await h4.evaluate((el) => el.tagName)).toBe('H4')
    await expect(hDisplay).toHaveAttribute('data-size', 'display')
    await expect(hLabel).toHaveAttribute('data-size', 'label')

    const sDisplay = await readStyle(hDisplay)
    const sH1 = await readStyle(h1)
    const sH2 = await readStyle(h2)
    const sH3 = await readStyle(h3)
    const sH4 = await readStyle(h4)
    const sLabel = await readStyle(hLabel)
    expect(sDisplay.fontSize).toBeGreaterThan(sH1.fontSize)
    expect(sH1.fontSize).toBeGreaterThan(sH2.fontSize)
    expect(sH2.fontSize).toBeGreaterThan(sH3.fontSize)
    expect(sH3.fontSize).toBeGreaterThan(sH4.fontSize)
    expect(sH4.fontSize).toBeGreaterThan(sLabel.fontSize)
    expect(sLabel.textTransform).toBe('uppercase')

    const sBody = await readStyle(textBody)
    const sMuted = await readStyle(textMuted)
    const sKicker = await readStyle(textKicker)
    const sMono = await readStyle(textMono)
    const sNumeric = await readStyle(textNumeric)
    const sTruncate = await readStyle(textTruncate)
    const sSelectable = await readStyle(textSelectable)
    const sMetricFigure = await readStyle(metricFigure)
    const sCount = await readStyle(inlineCount)

    await expect(textBody).toHaveAttribute('data-variant', 'body')
    await expect(textMuted).toHaveAttribute('data-variant', 'muted')
    await expect(textKicker).toHaveAttribute('data-variant', 'kicker')
    expect(sBody.fontFamily).toMatch(/Segoe UI|system-ui/i)
    // Engines can report "auto" for selection inherited from the work area.
    // Exercise the gesture so that a non-selectable ancestor cannot pass.
    await textBody.dblclick({ position: { x: 12, y: 10 } })
    expect(await page.evaluate(() => window.getSelection()?.toString().trim())).toBe('Clear')
    await page.evaluate(() => window.getSelection()?.removeAllRanges())
    expect(sMuted.color).not.toBe(sBody.color)
    expect(sKicker.fontSize).toBe(12)
    expect(sKicker.fontWeight).toBe('500')

    expect(sMono.fontFamily).toMatch(/mono|Menlo|Consolas|Cascadia/i)
    await expect(textMono).toHaveAttribute('data-selectable', '')
    expect(sMono.userSelect).toBe('text')

    expect(sNumeric.fontVariantNumeric).toContain('tabular-nums')
    const digitSpread = await textNumeric.evaluate(async el => {
      await document.fonts.ready
      // A Range can round each selection edge to a different pixel in WebKit.
      // Compare whole amounts, as when a live figure changes without shifting the column.
      const samples = Array.from('0123456789', digit => {
        const sample = document.createElement('span')
        sample.style.display = 'inline-block'
        sample.textContent = digit.repeat(6)
        return sample
      })
      el.append(...samples)
      const widths = samples.map(sample => sample.getBoundingClientRect().width)
      for (const sample of samples) sample.remove()
      return Math.max(...widths) - Math.min(...widths)
    })
    expect(digitSpread).toBeLessThan(0.1)
    expect(sMetricFigure.fontVariantNumeric).toContain('tabular-nums')
    expect(sCount.fontVariantNumeric).toContain('tabular-nums')

    expect(sTruncate.textOverflow).toBe('ellipsis')
    expect(sTruncate.overflowX).toBe('hidden')
    expect(sTruncate.whiteSpace).toBe('nowrap')
    await expect(textTruncate).toHaveAttribute('title', /Quarterly workspace typography specification/)

    await expect(textSelectable).toHaveAttribute('data-selectable', '')
    expect(sSelectable.userSelect).toBe('text')

    expect(await listUnordered.evaluate((el) => el.tagName)).toBe('UL')
    await expect(listUnordered.locator('li')).toHaveCount(3)
    expect((await readStyle(listUnordered)).listStyleType).toBe('disc')

    expect(await listOrdered.evaluate((el) => el.tagName)).toBe('OL')
    await expect(listOrdered.locator('li')).toHaveCount(3)
    expect((await readStyle(listOrdered)).listStyleType).toBe('decimal')

    await expectCleanAudit(page)
  })

  await test.step('live body (applyFont), heading (applyHeadingFont), and numeric (applyNumericFont) switching updates computed fontFamily and tabular-nums', async () => {
    await pickSelectOption(page, stage, 'Body font', 'IBM Plex Sans')
    await expect(scope).toHaveAttribute('data-font', 'plex')
    expect((await readStyle(textBody)).fontFamily).toMatch(/IBM Plex Sans/)
    expect((await readStyle(h1)).fontFamily).toMatch(/IBM Plex Sans/)
    expect((await readStyle(textNumeric)).fontFamily).toMatch(/IBM Plex Sans/)

    await pickSelectOption(page, stage, 'Body font', 'Lexend')
    await expect(scope).toHaveAttribute('data-font', 'lexend')
    expect((await readStyle(textBody)).fontFamily).toMatch(/Lexend/)

    await pickSelectOption(page, stage, 'Body font', 'Instrument Sans')
    await expect(scope).toHaveAttribute('data-font', 'instrument')
    expect((await readStyle(textBody)).fontFamily).toMatch(/Instrument Sans/)

    await pickSelectOption(page, stage, 'Body font', 'System')
    await expect(scope).not.toHaveAttribute('data-font')
    expect((await readStyle(textBody)).fontFamily).toMatch(/Segoe UI|system-ui/i)
    expect((await readStyle(textMono)).fontFamily).toMatch(/Cascadia|Consolas|monospace/i)

    // Pair independent heading and numeric faces over IBM Plex Sans body text.
    await pickSelectOption(page, stage, 'Body font', 'IBM Plex Sans')

    await pickSelectOption(page, stage, 'Heading font', 'Source Serif 4')
    await expect(scope).toHaveAttribute('data-font-heading', 'serif')
    expect((await readStyle(hDisplay)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(h1)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(h2)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(h3)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(h4)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(cardTitle)).fontFamily).toMatch(/Source Serif 4/)
    expect((await readStyle(textBody)).fontFamily).toMatch(/IBM Plex Sans/)

    await pickSelectOption(page, stage, 'Heading font', 'Chakra Petch')
    await expect(scope).toHaveAttribute('data-font-heading', 'chakra')
    expect((await readStyle(h1)).fontFamily).toMatch(/Chakra Petch/)

    await pickSelectOption(page, stage, 'Heading font', 'Inherit body font')
    await expect(scope).not.toHaveAttribute('data-font-heading')
    expect((await readStyle(h1)).fontFamily).toMatch(/IBM Plex Sans/)

    await pickSelectOption(page, stage, 'Numeric font', 'IBM Plex Mono')
    await expect(scope).toHaveAttribute('data-font-numeric', 'plex-mono')
    const plexMonoNum = await readStyle(textNumeric)
    const plexMonoFig = await readStyle(metricFigure)
    const plexMonoCount = await readStyle(inlineCount)
    expect(plexMonoNum.fontFamily).toMatch(/IBM Plex Mono/)
    expect(plexMonoNum.fontVariantNumeric).toContain('tabular-nums')
    expect(plexMonoFig.fontFamily).toMatch(/IBM Plex Mono/)
    expect(plexMonoFig.fontVariantNumeric).toContain('tabular-nums')
    expect(plexMonoCount.fontFamily).toMatch(/IBM Plex Mono/)
    expect(plexMonoCount.fontVariantNumeric).toContain('tabular-nums')
    expect((await readStyle(textBody)).fontFamily).toMatch(/IBM Plex Sans/)

    await pickSelectOption(page, stage, 'Numeric font', 'Archivo (108%)')
    await expect(scope).toHaveAttribute('data-font-numeric', 'archivo')
    const archivoNum = await readStyle(textNumeric)
    expect(archivoNum.fontFamily).toMatch(/Archivo/)
    expect(archivoNum.fontStretch).toBe('108%')
    expect(archivoNum.fontVariantNumeric).toContain('tabular-nums')

    await pickSelectOption(page, stage, 'Numeric font', 'Inherit body font')
    await expect(scope).not.toHaveAttribute('data-font-numeric')
    const inheritedNum = await readStyle(textNumeric)
    expect(inheritedNum.fontFamily).toMatch(/IBM Plex Sans/)
    expect(inheritedNum.fontVariantNumeric).toContain('tabular-nums')

    await pickSelectOption(page, stage, 'Body font', 'System')
    await expect(scope).not.toHaveAttribute('data-font')
    expect((await readStyle(textBody)).fontFamily).toMatch(/Segoe UI|system-ui/i)
  })

  await test.step('all exported THEME_TYPE_SCALES (default, desktop, dense, editorial, telemetry, expressive, swiss) update computed sizes/weights/case and pass auditPage', async () => {
    const expectHierarchy = async () => {
      const sizes = await Promise.all([h1, h2, h3, h4].map(async h => (await readStyle(h)).fontSize))
      for (let i = 1; i < sizes.length; i++) expect(sizes[i - 1]!).toBeGreaterThan(sizes[i]!)
    }
    const defaultH1 = await readStyle(h1)
    const defaultH2 = await readStyle(h2)
    const defaultCard = await readStyle(cardTitle)
    const defaultBtn = await readStyle(primaryBtn)

    expect(defaultH1.fontSize).toBe(24)
    expect(defaultH1.fontWeight).toBe('600')
    expect(defaultH1.textTransform).toBe('none')
    expect(defaultH2.fontSize).toBe(20)
    expect(defaultCard.fontSize).toBe(16)
    expect(defaultBtn.fontSize).toBe(14)

    await pickSelectOption(page, stage, 'Type scale', 'Desktop')
    await expect(scope).toHaveAttribute('data-type-scale', 'desktop')
    await expectHierarchy()
    expect((await readStyle(primaryBtn)).fontSize).toBe(13)
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Dense')
    await expect(scope).toHaveAttribute('data-type-scale', 'dense')
    await expectHierarchy()
    expect((await readStyle(cardTitle)).fontSize).toBe(13)
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Editorial')
    await expect(scope).toHaveAttribute('data-type-scale', 'editorial')
    await expectHierarchy()
    const editorialH1 = await readStyle(h1)
    const editorialCard = await readStyle(cardTitle)
    expect(editorialH1.lineHeight).toBeGreaterThan(defaultH1.lineHeight)
    expect(editorialCard.lineHeight).toBeGreaterThan(defaultCard.lineHeight)
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Telemetry')
    await expect(scope).toHaveAttribute('data-type-scale', 'telemetry')
    await expectHierarchy()
    expect((await readStyle(h1)).textTransform).toBe('uppercase')
    expect((await readStyle(h2)).textTransform).toBe('uppercase')
    expect((await readStyle(cardTitle)).fontSize).toBe(14)
    // The capitals of a readout have the spacing meant for them, whatever size utility the part wears.
    for (const readout of [kbdHint, stage.locator('[data-slot="metric-label"]').first()]) {
      const spacing = await readout.evaluate((el) => parseFloat(getComputedStyle(el).letterSpacing) / parseFloat(getComputedStyle(el).fontSize))
      expect(spacing).toBeCloseTo(0.04, 3)
    }
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Expressive')
    await expect(scope).toHaveAttribute('data-type-scale', 'expressive')
    await expectHierarchy()
    const expressiveH1 = await readStyle(h1)
    const expressiveH2 = await readStyle(h2)
    const expressiveCard = await readStyle(cardTitle)
    const expressiveLabel = await readStyle(hLabel)
    expect(expressiveH1.fontSize).toBe(22)
    expect(expressiveH1.fontWeight).toBe('700')
    expect(expressiveH2.fontSize).toBe(19)
    expect(expressiveH2.fontSize).toBeGreaterThan(expressiveCard.fontSize)
    expect(expressiveH2.fontWeight).toBe('700')
    expect(expressiveCard.fontSize).toBe(17)
    expect(expressiveLabel.fontSize).toBe(13)
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Swiss')
    await expect(scope).toHaveAttribute('data-type-scale', 'swiss')
    await expectHierarchy()
    expect((await readStyle(hDisplay)).fontWeight).toBe('400')
    expect((await readStyle(h1)).fontWeight).toBe('400')
    expect((await readStyle(h2)).fontWeight).toBe('400')
    expect((await readStyle(cardTitle)).fontWeight).toBe('500')
    expect((await readStyle(primaryBtn)).fontSize).toBe(13)
    await expectCleanAudit(page)

    await pickSelectOption(page, stage, 'Type scale', 'Default')
    await expect(scope).not.toHaveAttribute('data-type-scale')
    expect((await readStyle(h1)).fontSize).toBe(24)
    expect((await readStyle(cardTitle)).fontSize).toBe(16)
  })

  await test.step('Kbd and Shortcut toggle between plain and boxed caps via data-keys="boxed"', async () => {
    await expect(shortcutCombo).toHaveAttribute('role', 'img')
    await expect(shortcutCombo).toHaveAttribute('aria-label', 'Ctrl + K')
    await expect(shortcutSeq).toHaveAttribute('role', 'img')
    await expect(shortcutSeq).toHaveAttribute('aria-label', 'G then I')

    const comboFirstKbd = shortcutCombo.locator('[data-slot="kbd"]').first()
    const plainHint = await readStyle(kbdHint)
    const plainComboKbd = await readStyle(comboFirstKbd)
    expect(plainHint.borderTopWidth).toBe('0px')
    expect(plainHint.backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(plainHint.boxShadow).toBe('none')
    expect(plainComboKbd.borderTopWidth).toBe('0px')

    const boxedSwitch = stage.getByRole('switch', { name: 'Boxed keys', exact: true }).locator('..')
    await boxedSwitch.click()
    await waitFrames(page, 2)
    await expect(scope).toHaveAttribute('data-keys', 'boxed')
    await expect(telemetry).toContainText('keys:boxed')

    const boxedHint = await readStyle(kbdHint)
    const boxedInText = await readStyle(kbdInText)
    const boxedComboKbd = await readStyle(comboFirstKbd)
    for (const sample of [boxedHint, boxedInText, boxedComboKbd]) {
      expect(sample.borderTopWidth).toBe('1px')
      expect(sample.borderTopStyle).toBe('solid')
      expect(sample.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
      expect(sample.boxShadow).not.toBe('none')
      expect(sample.height).toBe(20)
    }

    await expectCleanAudit(page)
  })

  await test.step('a long filename wraps with reading space and recovers its short line at full width', async () => {
    const original = await h1.innerText()
    const before = await readStyle(h1)
    await setStageWidth(page, 240)
    await h1.evaluate(el => { el.textContent = 'Riepilogo_spese_trasferta_dicembre_2026_definitivo.pdf' })
    await expect.poll(async () => {
      const t = await readStyle(h1)
      return t.lineHeight / t.fontSize
    }).toBeGreaterThanOrEqual(1.399)
    const long = await readStyle(h1)
    expect(long.height / long.lineHeight).toBeGreaterThan(2.9)
    await expectNoHorizontalOverflow(stage)
    await setStageWidth(page, null)
    await expect.poll(async () => (await readStyle(h1)).lineHeight).toBeCloseTo(before.lineHeight)
    await h1.evaluate((el, text) => { el.textContent = text }, original)
  })

  await test.step('200% root text scaling causes zero horizontal overflow and zero clipped headings or labels, then restores cleanly', async () => {
    const beforeH1 = (await readStyle(h1)).fontSize
    const beforeBody = (await readStyle(textBody)).fontSize

    try {
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%'
      })
      await waitFrames(page, 2)

      const scaledH1 = (await readStyle(h1)).fontSize
      const scaledBody = (await readStyle(textBody)).fontSize
      expect(scaledH1).toBeCloseTo(beforeH1 * 2, 0)
      expect(scaledBody).toBeCloseTo(beforeBody * 2, 0)

      await expectNoHorizontalOverflow(stage)

      const clipped = await stage.evaluate((root) => {
        const stageRect = root.getBoundingClientRect()
        const issues: string[] = []
        const targets = root.querySelectorAll<HTMLElement>(
          '[data-slot="heading"], [data-slot="card-title"], [data-slot="field-label"], [data-slot="switch-label"]',
        )
        for (const el of targets) {
          const style = getComputedStyle(el)
          if (style.display === 'none' || style.visibility === 'hidden') continue
          const rect = el.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) continue
          if (rect.left < stageRect.left - 1.5 || rect.right > stageRect.right + 1.5) {
            issues.push(`outside-stage: ${el.textContent?.trim()}`)
          }
          const hidesX = style.overflowX === 'hidden' || style.overflowX === 'clip'
          const hidesY = style.overflowY === 'hidden' || style.overflowY === 'clip'
          const hasEllipsis = style.textOverflow === 'ellipsis'
          if (hidesX && !hasEllipsis && el.scrollWidth > el.clientWidth + 2) {
            issues.push(`clipped-x: ${el.textContent?.trim()} (${el.scrollWidth} > ${el.clientWidth})`)
          }
          if (hidesY && el.scrollHeight > el.clientHeight + 2) {
            issues.push(`clipped-y: ${el.textContent?.trim()} (${el.scrollHeight} > ${el.clientHeight})`)
          }
        }
        return issues
      })
      expect(clipped, 'Headings or labels clipped at 200% root text scaling').toEqual([])
    } finally {
      await page.evaluate(() => {
        document.documentElement.style.fontSize = ''
      })
      await waitFrames(page, 2)
    }

    expect((await readStyle(h1)).fontSize).toBeCloseTo(beforeH1, 0)
    expect((await readStyle(textBody)).fontSize).toBeCloseTo(beforeBody, 0)
  })

  await test.step('resizing across [720, 360, 240] clips truncated text cleanly without overflow and expectResponsiveSweep passes in light, dark and RTL', async () => {
    // Configure a paired typography state and verify it survives every viewport, container width, scheme and RTL swap.
    await pickSelectOption(page, stage, 'Body font', 'IBM Plex Sans')
    await pickSelectOption(page, stage, 'Heading font', 'Source Serif 4')
    await pickSelectOption(page, stage, 'Numeric font', 'IBM Plex Mono')
    await pickSelectOption(page, stage, 'Type scale', 'Editorial')
    await primaryBtn.click()
    await expect(telemetry).toContainText('body:plex heading:serif numeric:plex-mono scale:editorial keys:boxed confirmed:1')

    for (const width of [720, 360, 240] as const) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      const trunc = await textTruncate.evaluate((el) => {
        const stageEl = el.closest('[data-bench-stage]')
        const stageRect = stageEl?.getBoundingClientRect()
        const rect = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        return {
          textOverflow: style.textOverflow,
          overflowX: style.overflowX,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          withinStage: stageRect ? rect.right <= stageRect.right + 1.5 && rect.left >= stageRect.left - 1.5 : true,
        }
      })
      expect(trunc.textOverflow).toBe('ellipsis')
      expect(trunc.overflowX).toBe('hidden')
      expect(trunc.withinStage).toBe(true)
      if (width <= 360) {
        expect(trunc.scrollWidth).toBeGreaterThan(trunc.clientWidth)
      }
    }
    await expect(textTruncate).toHaveAttribute('tabindex', '0')
    // Switch between two loaded faces without resizing the pane or changing the text.
    const full = await textTruncate.textContent()
    await textTruncate.evaluate(async el => {
      await document.fonts.load('400 14px "IBM Plex Mono"')
      el.textContent = 'initial-file-list-final.txt'
    })
    await expect(textTruncate).not.toHaveAttribute('tabindex', '0')
    await textTruncate.evaluate(el => { el.style.fontFamily = '"IBM Plex Mono"' })
    await expect(textTruncate).toHaveAttribute('tabindex', '0')
    await textTruncate.evaluate(el => { el.style.fontFamily = '' })
    await expect(textTruncate).not.toHaveAttribute('tabindex', '0')
    await textTruncate.evaluate((el, text) => { el.textContent = text }, full)
    await expect(textTruncate).toHaveAttribute('tabindex', '0')
    // A row can become a control without moving. Keep its explicit focus policy,
    // then restore keyboard access when the same clipped row becomes plain text.
    await textTruncate.evaluate(el => {
      el.setAttribute('role', 'link')
      el.tabIndex = -1
    })
    await expect(textTruncate).not.toHaveAttribute('data-reveal-text')
    await expect(textTruncate).toHaveAttribute('tabindex', '-1')
    await textTruncate.evaluate(el => {
      el.removeAttribute('role')
      el.removeAttribute('tabindex')
    })
    await expect(textTruncate).toHaveAttribute('tabindex', '0')
    await stage.getByTestId('type-reset-btn').focus()
    await page.keyboard.press('Tab')
    await expect(textTruncate).toBeFocused()
    await expect(textTruncate).toHaveCSS('white-space', 'normal')
    expect(await textTruncate.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.keyboard.press('Tab')
    await expect(textTruncate).toHaveCSS('white-space', 'nowrap')
    const title = stage.getByTestId('heading-truncate')
    await expect(title).toBeFocused()
    await expect(title).toHaveCSS('white-space', 'normal')
    await page.keyboard.press('Tab')
    await expect(primaryBtn).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(title).toBeFocused()
    // A held press must still land on the action below when the title loses focus.
    await primaryBtn.click({ delay: 100 })
    await expect(telemetry).toContainText('confirmed:2')
    await expect(title).toHaveCSS('white-space', 'nowrap')
    await setStageWidth(page, null)
    await expect(textTruncate).not.toHaveAttribute('tabindex', '0')

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('body:plex heading:serif numeric:plex-mono scale:editorial keys:boxed confirmed:2')
        expect((await readStyle(textBody)).fontFamily).toMatch(/IBM Plex Sans/)
        expect((await readStyle(h1)).fontFamily).toMatch(/Source Serif 4/)
        expect((await readStyle(textNumeric)).fontFamily).toMatch(/IBM Plex Mono/)
      },
    })
  })

  assertNoErrors()
})

test.describe('Typography system on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch font/scale switching, inText Kbd visibility, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'typography-system')
    const textBody = stage.getByTestId('text-body')
    const h1 = stage.getByTestId('heading-h1')
    const kbdHint = stage.getByTestId('kbd-hint')
    const kbdInText = stage.getByTestId('kbd-intext')
    const shortcutCombo = stage.getByTestId('shortcut-combo')

    await test.step('touch reveals the complete text and heading, and leaving restores the ellipsis', async () => {
      const value = stage.getByTestId('text-truncate')
      const title = stage.getByTestId('heading-truncate')
      for (const target of [value, title]) {
        await expect(target).toHaveAttribute('tabindex', '0')
        expect(await target.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
        await target.tap()
        await expect(target).toHaveCSS('white-space', 'normal')
        expect(await target.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
        await expectNoHorizontalOverflow(stage)
      }
      await expect(value).toHaveCSS('white-space', 'nowrap')
      await stage.getByTestId('type-primary-btn').tap()
      await expect(stage.getByTestId('typography-telemetry')).toContainText('confirmed:1')
      await expect(title).toHaveCSS('white-space', 'nowrap')
    })

    // Standalone keyboard hints hide on coarse narrow phones, while `Kbd inText` remains readable in prose.
    await expect(kbdHint).toBeHidden()
    await expect(shortcutCombo).toBeHidden()
    await expect(kbdInText).toBeVisible()

    await pickSelectOption(page, stage, 'Body font', 'Lexend', true)
    await pickSelectOption(page, stage, 'Type scale', 'Expressive', true)
    await stage.getByRole('switch', { name: 'Boxed keys', exact: true }).locator('..').tap()
    await waitFrames(page, 2)

    expect((await readStyle(textBody)).fontFamily).toMatch(/Lexend/)
    expect((await readStyle(h1)).fontWeight).toBe('700')
    expect((await readStyle(kbdInText)).borderTopWidth).toBe('1px')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
