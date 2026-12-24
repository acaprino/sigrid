// Per-component Playwright E2E suite for article & reading components (`ArticleHeader`, `PullQuote`, `Infobox`,
// `FootnoteRef`, `Footnotes`, `PageTurn`, `TextColumns`, `Prose`, `OnThisPage`, `ReadingLayout`) and `MarkdownBlocks`
// (supersedes `test/article.test.tsx` and the `MarkdownBlocks` coverage in `test/code-box.test.tsx`).
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const LINK_MODIFIER = process.platform === 'darwin' ? 'Meta' : 'Control'

test('Article components, ReadingLayout and MarkdownBlocks behavior, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'article')
  const telemetry = stage.getByTestId('article-telemetry')
  const readingSection = stage.getByTestId('reading-section')
  const subHeaderSection = stage.getByTestId('sub-article-header')
  const fencedSection = stage.getByTestId('md-fenced-section')
  const tableLinksSection = stage.getByTestId('md-table-links-section')
  const noLinkSection = stage.getByTestId('md-nolink-section')
  const pluginSection = stage.getByTestId('md-plugin-section')
  const richSection = stage.getByTestId('md-rich-section')

  await test.step('ArticleHeader, FootnoteRef/Footnotes mutual anchors, PullQuote, Infobox, PageTurn and TextColumns work', async () => {
    // Strictly one h1 per view: `ArticleHeader` inside `ReadingLayout` owns h1; secondary `ArticleHeader` uses h2.
    await expect(stage.locator('h1')).toHaveCount(1)
    const article = readingSection.getByRole('article')
    await expect(article.getByRole('heading', { level: 1, name: 'A page of reading', exact: true })).toBeVisible()
    await expect(article.locator('[data-slot="article-kicker"]')).toHaveText('Design')
    await expect(article.locator('[data-slot="article-lead"]')).toHaveText('What it is about.')
    await expect(article.locator('[data-slot="article-meta"]')).toContainText('Editorial desk')
    await expect(subHeaderSection.getByRole('heading', { level: 2, name: 'Under a page title', exact: true })).toBeVisible()

    // PullQuote and Infobox render with their semantic structure and content.
    const quote = article.locator('[data-slot="pull-quote"]')
    await expect(quote.locator('blockquote')).toContainText('Good typography stays out of the way')
    await expect(quote.locator('figcaption')).toHaveText('Typography handbook')

    const infobox = readingSection.getByRole('region', { name: 'Page facts', exact: true })
    await expect(infobox).toContainText('Page facts')
    await expect(infobox).toContainText('65 characters')

    // TextColumns renders its content strictly once and splits into 2 columns on wide desktop.
    await expect(readingSection.getByText('Consulted once.', { exact: true })).toHaveCount(1)
    const wideColumnCount = await readingSection
      .locator('[data-slot="text-columns"] > div')
      .evaluate((el) => getComputedStyle(el).columnCount)
    expect(wideColumnCount).toBe('2')

    // FootnoteRef (`Note 1`) and Footnotes (`Notes`, `Back to the text, note 1`) link mutually and jump cleanly.
    const mark = article.getByRole('link', { name: 'Note 1', exact: true })
    const notes = readingSection.getByRole('region', { name: 'Notes', exact: true })
    const back = notes.getByRole('link', { name: 'Back to the text, note 1', exact: true })

    const linkage = await readingSection.evaluate(() => {
      const refLink = document.querySelector<HTMLAnchorElement>('[data-slot="footnote-ref"] a')
      const noteItem = document.querySelector<HTMLLIElement>('[data-slot="footnotes"] li')
      const backLink = document.querySelector<HTMLAnchorElement>('[data-slot="footnotes"] li a')
      const refHref = refLink?.getAttribute('href') ?? ''
      const backHref = backLink?.getAttribute('href') ?? ''
      return {
        refTargetsItem: Boolean(refLink && noteItem && document.querySelector(refHref) === noteItem),
        backTargetsRef: Boolean(refLink && backLink && document.querySelector(backHref) === refLink),
        refHref,
        backHref,
      }
    })
    expect(linkage.refTargetsItem).toBe(true)
    expect(linkage.backTargetsRef).toBe(true)

    // The small arrow back takes a press on the 24px around it.
    await back.scrollIntoViewIfNeeded()
    expect(await back.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
      return [[x - 11, y], [x + 11, y], [x, y - 11], [x, y + 11]].every(([px, py]) => document.elementFromPoint(px!, py!) === el)
    })).toBe(true)

    await mark.click()
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(linkage.refHref)
    await back.click()
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(linkage.backHref)

    // PageTurn navigation updates telemetry when clicking Next page and Previous page.
    const turnNav = readingSection.getByRole('navigation', { name: 'More pages', exact: true })
    // Re-rendering the article must not tighten a long heading for even one frame.
    const title = article.locator('h2#one')
    const original = await title.textContent()
    await title.evaluate(el => { el.textContent = 'The notes, outstanding decisions and follow-up actions from the quarterly planning meeting for every project team' })
    await expect.poll(() => title.evaluate(el => {
      const style = getComputedStyle(el)
      return parseFloat(style.lineHeight) / parseFloat(style.fontSize)
    })).toBeGreaterThanOrEqual(1.399)
    const trace = await title.evaluateHandle(el => {
      const heights = new Set([el.clientHeight])
      const resize = new ResizeObserver(() => heights.add(el.clientHeight))
      resize.observe(el)
      return () => {
        resize.disconnect()
        return [...heights]
      }
    })
    await turnNav.getByRole('button', { name: /Next page/ }).click()
    await expect(telemetry).toContainText('pages:next')
    await turnNav.getByRole('button', { name: /Introduction/ }).click()
    await expect(telemetry).toContainText('pages:next,previous')
    await waitFrames(page, 3)
    expect(await trace.evaluate(finish => finish())).toHaveLength(1)
    await trace.dispose()
    await title.evaluate((el, text) => { el.textContent = text }, original)
  })

  await test.step('ReadingLayout places aside beside article when wide and folds OnThisPage above text with complementary after it when narrow', async () => {
    const layout = readingSection.locator('[data-slot="reading-layout"]')
    const article = readingSection.getByRole('article')
    const aside = readingSection.getByRole('complementary', { name: 'About this guide', exact: true })

    // Desktop wide (>= 840px): aside stands beside article as a sibling, with OnThisPage inside it.
    await expect(layout).toHaveAttribute('data-beside', '')
    await expect(telemetry).toContainText('beside:true')
    await expect(aside).toBeVisible()
    await expect(readingSection.locator('[data-slot="reading-index"]')).toHaveCount(0)
    await expect(aside.locator('[data-slot="on-this-page"] a')).toHaveCount(2)

    const wideGeometry = await readingSection.evaluate(() => {
      const art = document.querySelector('[data-testid="reading-section"] article')!
      const side = document.querySelector('[data-testid="reading-section"] [data-slot="reading-aside"]')!
      const artBox = art.getBoundingClientRect()
      const sideBox = side.getBoundingClientRect()
      return {
        insideArticle: art.contains(side),
        sideAfterArticleX: sideBox.left >= artBox.right - 1,
      }
    })
    expect(wideGeometry.insideArticle).toBe(false)
    expect(wideGeometry.sideAfterArticleX).toBe(true)

    // RTL at wide desktop mirrors the aside to the visual left of the article.
    await setBenchState(page, { dir: 'rtl' })
    await expectNoHorizontalOverflow(stage)
    const rtlWideAsideLeft = await readingSection.evaluate(() => {
      const artBox = document.querySelector('[data-testid="reading-section"] article')!.getBoundingClientRect()
      const sideBox = document.querySelector('[data-testid="reading-section"] [data-slot="reading-aside"]')!.getBoundingClientRect()
      return sideBox.right <= artBox.left + 1
    })
    expect(rtlWideAsideLeft).toBe(true)
    await setBenchState(page, { dir: 'ltr' })

    // Narrow (360px): OnThisPage folds into closed Disclosure above text; complementary moves after it inside article; TextColumns collapses to 1 column.
    await setStageWidth(page, 360)
    await expect(layout).not.toHaveAttribute('data-beside', /.*/)
    await expect(telemetry).toContainText('beside:false')

    const fold = article.getByRole('button', { name: 'On this page', exact: true })
    await expect(fold).toHaveAttribute('aria-expanded', 'false')
    await expect(aside).toBeVisible()

    const narrowOrder = await readingSection.evaluate(() => {
      const art = document.querySelector('[data-testid="reading-section"] article')!
      const foldBtn = art.querySelector('[data-slot="reading-index"] button')!
      const side = document.querySelector('[data-testid="reading-section"] [data-slot="reading-aside"]')!
      return {
        insideArticle: art.contains(side),
        sideFollowsFold: Boolean(foldBtn.compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING),
        sideBelowFold: side.getBoundingClientRect().top > foldBtn.getBoundingClientRect().bottom,
      }
    })
    expect(narrowOrder.insideArticle).toBe(true)
    expect(narrowOrder.sideFollowsFold).toBe(true)
    expect(narrowOrder.sideBelowFold).toBe(true)

    // Clicking the folded Disclosure opens OnThisPage links cleanly.
    const firstSectionLink = article.locator('[data-slot="reading-index"]').getByRole('link', { name: 'First section', exact: true })
    await expect(firstSectionLink).toBeHidden()
    await fold.click()
    await expect(fold).toHaveAttribute('aria-expanded', 'true')
    await expect(article.locator('[data-slot="reading-index"] a')).toHaveCount(2)
    await expect(firstSectionLink).toBeVisible()
    await fold.click()
    await expect(fold).toHaveAttribute('aria-expanded', 'false')
    await expect(firstSectionLink).toBeHidden()

    // TextColumns collapses to 1 column at 360px and 240px.
    for (const width of [360, 240]) {
      await setStageWidth(page, width)
      const narrowCols = await readingSection
        .locator('[data-slot="text-columns"] > div')
        .evaluate((el) => getComputedStyle(el).columnCount)
      expect(narrowCols === 'auto' || narrowCols === '1').toBe(true)
    }

    await setStageWidth(page, null)
    await expect(layout).toHaveAttribute('data-beside', '')
  })

  await test.step('MarkdownBlocks covers fenced Lezer/diff/plain code, GFM tables, safe links, plugins, callouts, nested lists and image resolution/error fallback', async () => {
    // 1. Fenced code: ts (Lezer + trailing \n + LTR pre), diff (sync removed/added), sh (plain).
    const codeBlocks = fencedSection.locator('[data-slot="md-code"]')
    await expect(codeBlocks).toHaveCount(3)

    const tsPre = codeBlocks.nth(0).locator('pre')
    await expect(tsPre).toHaveAttribute('dir', 'ltr')
    await expect(tsPre).toHaveAttribute('aria-label', 'ts')

    // Diff block highlights synchronously with removed and added line states.
    await expect(codeBlocks.nth(1)).toHaveAttribute('data-highlighted', '')
    await expect(codeBlocks.nth(1).locator('[data-line-state="removed"]')).toHaveCount(1)
    await expect(codeBlocks.nth(1).locator('[data-line-state="added"]')).toHaveCount(1)

    // TypeScript block highlights via Lezer and preserves intentional trailing blank line.
    await expect(codeBlocks.nth(0)).toHaveAttribute('data-highlighted', '')
    await expect(codeBlocks.nth(0).locator('[data-token="keyword"]').first()).toHaveText('export')
    await expect(codeBlocks.nth(0).locator('[data-token="number"]')).toHaveText('42')
    const tsCodeText = await codeBlocks.nth(0).locator('code').evaluate((el) => el.textContent)
    expect(tsCodeText).toBe('export const answer = 42\n')

    // Unknown language (`sh`) remains unhighlighted plain text.
    await expect(codeBlocks.nth(2)).not.toHaveAttribute('data-highlighted', /.*/)
    await expect(codeBlocks.nth(2)).toContainText('echo hi')

    // 2. GFM table alignment, escaped pipe, short-row padding, aria-label, heading ending table, and safe links.
    await expect(tableLinksSection.locator('table')).toHaveCount(1)
    const headers = await tableLinksSection.locator('th').evaluateAll((els) =>
      els.map((th) => [th.textContent, th.className]),
    )
    expect(headers).toEqual([
      ['Key', 'text-start'],
      ['Does', 'text-end'],
    ])
    const rows = await tableLinksSection.locator('tbody tr').evaluateAll((trs) =>
      trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent)),
    )
    expect(rows).toEqual([
      ['Ctrl F', 'Finds text'],
      ['a | b', ''],
    ])
    await expect(tableLinksSection.locator('[data-slot="md-table"]')).toHaveAttribute('aria-label', 'Key, Does')
    await expect(tableLinksSection.getByRole('heading', { level: 2, name: 'After | the table', exact: true })).toBeVisible()

    const mdLinks = tableLinksSection.locator('a[data-slot="md-link"]')
    const hrefs = await mdLinks.evaluateAll((els) => els.map((a) => a.getAttribute('href')))
    expect(hrefs).toEqual(['https://example.com', './page.md', '#guide'])
    await expect(tableLinksSection).toContainText('[bad](javascript:alert(1))')
    await expect(tableLinksSection).toContainText('[away](/\\evil.com)')

    // Plain click invokes `onLink` with './page.md'; modified click yields to browser without firing `onLink`.
    await mdLinks.nth(1).click()
    await expect(telemetry).toContainText('followed:./page.md')

    const exampleUrl = /^https:\/\/example\.com(\/|$)/
    await page.context().route(exampleUrl, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Example</title>' }),
    )
    const popupPromise = page.context().waitForEvent('page', { timeout: 1000 }).catch(() => null)
    await mdLinks.nth(0).click({ modifiers: [LINK_MODIFIER] })
    const popup = await popupPromise
    if (popup) await popup.close()
    await page.context().unroute(exampleUrl)
    await expect(telemetry).toContainText('followed:./page.md')
    await expect(telemetry).not.toContainText('https://example.com')

    // Without `onLink`, a link renders as `span[data-slot="md-link"]` carrying its address as `title`.
    await expect(noLinkSection.locator('a')).toHaveCount(0)
    await expect(noLinkSection.locator('span[data-slot="md-link"]')).toHaveAttribute('title', './page.md')

    // 3. Custom plugin renders matching fence (case-insensitive) and receives `source` box; other fences stay code.
    const plugins = pluginSection.locator('[data-slot="md-plugin"]')
    await expect(plugins).toHaveCount(1)
    await expect(plugins.first()).toHaveAttribute('data-lang', 'Shout')
    await expect(plugins.first().locator('figure')).toHaveAttribute('data-lang-seen', 'Shout')
    await expect(plugins.first().locator('b')).toHaveText('HELLO')
    await expect(plugins.first().locator('[data-slot="md-code"] code')).toHaveText('hello')
    await expect(pluginSection.locator('[data-slot="md-code"]')).toHaveCount(2)

    // 4. Callouts, nested lists with start offset, resolved images and deterministic error fallback.
    const calloutInfo = await richSection.locator('[data-callout]').evaluateAll((els) =>
      els.map((note) => [
        note.getAttribute('data-callout'),
        note.getAttribute('data-tone'),
        note.getAttribute('role'),
        note.querySelector('[data-slot="note-title"]')?.textContent,
      ]),
    )
    expect(calloutInfo).toEqual([
      ['warning', 'warning', null, 'Warning: Warning'],
      ['tip', 'success', null, 'Success: Faster'],
    ])
    const warningCallout = richSection.locator('[data-callout="warning"]')
    await expect(warningCallout.locator('strong')).toHaveText('first')
    await expect(warningCallout.locator('li')).toHaveText('one')
    await expect(richSection.locator('blockquote')).toHaveText('[!UNKNOWN]stays a quote')

    const listStructure = await richSection.evaluate((el) => {
      const topOls = [...el.querySelectorAll('ol')].filter((ol) => !ol.closest('li'))
      const [steps, later] = topOls
      if (!steps || !later) return null
      return {
        stepCount: steps.querySelectorAll(':scope > li').length,
        nestedBullets: [...steps.querySelectorAll(':scope > li:first-child > ul > li')].map(
          (li) => li.firstChild?.textContent,
        ),
        deepOrdered: steps.querySelector('ul > li:last-child > ol > li')?.textContent,
        hasSecondLineBreak: steps.querySelector(':scope > li:nth-child(2) br') !== null,
        laterStart: later.getAttribute('start'),
      }
    })
    expect(listStructure).toEqual({
      stepCount: 3,
      nestedBullets: ['npm', 'pnpm'],
      deepOrdered: 'lockfile',
      hasSecondLineBreak: true,
      laterStart: '5',
    })

    // Resolved figure image + inline badge image load cleanly from inline SVG data URLs with zero network requests.
    // Scroll into view first because `MarkdownImage` uses `loading="lazy"`.
    const figure = richSection.locator('figure[data-slot="md-figure"]')
    const figureImg = figure.locator('img')
    await figureImg.scrollIntoViewIfNeeded()
    await expect(figureImg).toHaveAttribute('alt', 'Plan')
    await expect(figureImg).toHaveAttribute('src', /^data:image\/svg\+xml,/)
    await expect.poll(() => figureImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await expect(figure.locator('figcaption')).toHaveText('The plan')

    const badgeImg = richSection.locator('[data-slot="md-link"] img')
    await badgeImg.scrollIntoViewIfNeeded()
    await expect(badgeImg).toHaveAttribute('alt', 'build')
    await expect.poll(() => badgeImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)

    // Unsafe `javascript:` and null-resolved `hidden.png` render as missing-image chips.
    await expect(richSection.locator('[data-slot="md-image-missing"]')).toHaveText([
      'Image not shown: x',
      'Image not shown: gone',
    ])

    // Deterministic `error` event on loaded figure image falls back cleanly to `Image not shown: Plan`.
    await figureImg.dispatchEvent('error')
    await expect(figure.locator('[data-slot="md-image-missing"]')).toHaveText('Image not shown: Plan')
  })

  await test.step('resizing across [720, 360, 240] and responsive sweep preserve state without overflow in light, dark and RTL', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('pages:next,previous')
        await expect(telemetry).toContainText('followed:./page.md')
        await expect(richSection.locator('figure[data-slot="md-figure"] [data-slot="md-image-missing"]')).toHaveText(
          'Image not shown: Plan',
        )
      },
    })
  })

  assertNoErrors()
})

test.describe('Article and MarkdownBlocks on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'article')
    const telemetry = stage.getByTestId('article-telemetry')
    const readingSection = stage.getByTestId('reading-section')
    const tableLinksSection = stage.getByTestId('md-table-links-section')
    const article = readingSection.getByRole('article')

    // On mobile (390px), ReadingLayout starts folded with On this page Disclosure closed.
    const fold = article.getByRole('button', { name: 'On this page', exact: true })
    await expect(fold).toHaveAttribute('aria-expanded', 'false')
    await fold.tap()
    await expect(fold).toHaveAttribute('aria-expanded', 'true')
    await expect(article.locator('[data-slot="reading-index"] a')).toHaveCount(2)

    // Tap PageTurn Next page and safe markdown link.
    await readingSection.getByRole('navigation', { name: 'More pages', exact: true }).getByRole('button', { name: /Next page/ }).tap()
    await expect(telemetry).toContainText('pages:next')

    await tableLinksSection.locator('a[data-slot="md-link"]').nth(1).tap()
    await expect(telemetry).toContainText('followed:./page.md')

    // Dismiss focus before touch geometry and contrast audit.
    await article.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
