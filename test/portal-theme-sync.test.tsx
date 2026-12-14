import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { THEME_PRESETS, THEME_PRESET_IDS, applyThemePreset, isThemePresetId, themePresetById, themePresetTone, themeSpec } from '../src/theme-presets'
import { BUNDLED_FONT_IDS, DEFAULT_FONT, FONTS } from '../src/theme-catalog'
import { tokensFor } from '../src/theme-engine'
import { BASE_THEME, FONT_VARIABLE, HEADING_FONT_VARIABLE, HEADING_STRETCH_VARIABLE, MONO_FONT_VARIABLE, NUMERIC_FONT_VARIABLE, NUMERIC_STRETCH_VARIABLE, applyFont, applyHeadingFont, applyNumericFont, applyTheme, copyTheme, fontById, isFontId } from '../src/themes'
import { DialogContent, DialogRoot, DialogTitle, DialogTrigger, Text } from '../src/primitives'
import { TitleBar } from '../src/layout'
import { root } from './helpers'

function DeepNest({ depth, children }: { depth: number; children: React.ReactNode }): React.ReactElement {
  return depth <= 0 ? <>{children}</> : <div><DeepNest depth={depth - 1}>{children}</DeepNest></div>
}

function ScopedDeepDialog() {
  const outer = React.useRef<HTMLDivElement>(null)
  const scope = React.useRef<HTMLElement>(null)
  React.useLayoutEffect(() => {
    if (outer.current) applyNumericFont(outer.current, 'archivo', { stretch: '108%' })
    if (!scope.current) return
    applyFont(scope.current, DEFAULT_FONT, { iconStroke: 1.75 })
    applyTheme(scope.current, { theme: BASE_THEME, scheme: 'dark' })
  }, [])
  return (
    <div ref={outer}>
      <section ref={scope} aria-label="Scoped theme" dir="rtl">
        <DeepNest depth={22}>
          <DialogRoot>
            <DialogTrigger>Open</DialogTrigger>
            <DialogContent>
              <DialogTitle>Deep</DialogTitle>
            </DialogContent>
          </DialogRoot>
        </DeepNest>
      </section>
    </div>
  )
}

test('deeply nested portaled overlays sync scoped inline theme and direction without stylesheet cascade', async () => {
  render(<ScopedDeepDialog />)
  const scoped = screen.getByRole('region', { name: 'Scoped theme' })
  const paper = scoped.style.getPropertyValue('--color-paper')
  expect(paper).not.toBe('')

  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  const dialog = await screen.findByRole('dialog', { name: 'Deep' })
  const portal = dialog.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
  expect(portal).not.toBeNull()
  expect(portal!.getAttribute('data-theme')).toBe('base')
  expect(portal!.getAttribute('data-scheme')).toBe('dark')
  expect(portal!.getAttribute('data-font-numeric')).toBe('archivo')
  expect(portal!.dir).toBe('rtl')
  expect(portal!.style.getPropertyValue('--color-paper')).toBe(paper)
  expect(portal!.style.getPropertyValue('--font-icon-stroke')).toBe('1.75')
  expect(portal!.style.getPropertyValue(NUMERIC_STRETCH_VARIABLE)).toBe('108%')
})

test('portaled Dialog opened from inside a tinted TitleBar inherits the enclosing theme scope rather than local bar overrides', async () => {
  function TintedTriggerDialog() {
    const scope = React.useRef<HTMLDivElement>(null)
    React.useLayoutEffect(() => {
      if (scope.current) applyTheme(scope.current, { theme: BASE_THEME, scheme: 'light' })
    }, [])
    return (
      <div ref={scope} aria-label="Light theme scope">
        <TitleBar
          tint="darker"
          style={{ ['--color-paper' as string]: '#14191f', ['--color-overlay' as string]: '#14191f' }}
        >
          <DialogRoot>
            <DialogTrigger>Settings</DialogTrigger>
            <DialogContent>
              <DialogTitle>App Settings</DialogTitle>
            </DialogContent>
          </DialogRoot>
        </TitleBar>
      </div>
    )
  }

  render(<TintedTriggerDialog />)
  const lightScope = screen.getByLabelText('Light theme scope')
  const lightPaper = lightScope.style.getPropertyValue('--color-paper')
  expect(lightPaper).not.toBe('#14191f')

  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
  const dialog = await screen.findByRole('dialog', { name: 'App Settings' })
  const portal = dialog.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
  expect(portal).not.toBeNull()
  expect(portal!.style.getPropertyValue('--color-paper')).toBe(lightPaper)
  expect(portal!.style.getPropertyValue('--color-overlay')).not.toBe('#14191f')
})

test('bundled fonts exist on disk and applyThemePreset coordinates fonts, density, theme tokens and copyTheme', () => {
  const fontsCss = readFileSync(join(root, 'src', 'styles', 'fonts.css'), 'utf8')
  const urls = Array.from(fontsCss.matchAll(/url\(\.\/fonts\/([^)]+)\)/g), (m) => m[1]!)
  expect(urls.length).toBeGreaterThan(20)
  for (const file of urls) expect(existsSync(join(root, 'src', 'styles', 'fonts', file))).toBe(true)

  for (const id of BUNDLED_FONT_IDS) {
    expect(isFontId(id)).toBe(true)
    const def = FONTS.find((f) => f.id === id)
    expect(def).toBeDefined()
    const family = def!.stack.split(',')[0]!.replace(/^"|"$/g, '')
    expect(fontsCss).toContain(`font-family: '${family}'`)
  }

  expect(THEME_PRESETS.map((a) => a.id)).toEqual([...THEME_PRESET_IDS])
  expect(isThemePresetId('neotokyo')).toBe(true)
  expect(isThemePresetId('margin')).toBe(true)
  expect(isThemePresetId('kinetic')).toBe(true)
  expect(isThemePresetId('ashfall')).toBe(true)
  expect(isThemePresetId('unknown')).toBe(false)
  expect(themePresetTone('dreamdiver')).toBeNull()
  expect(themePresetTone('neotokyo')).toEqual({ intensity: 'vivid', light: 'theme' })

  const customMargin = themeSpec({ theme: 'margin', color: '#00857a' })
  expect(customMargin.shape).toBe('square')
  expect(customMargin.controls).toBe('strong')
  expect(customMargin.elevation).toBe('flat')
  expect(customMargin.keys).toBe('boxed')
  expect(customMargin.sidebar).toBe('tenue')
  expect(customMargin.material).toBe('solid')

  const customKinetic = themeSpec({ theme: 'kinetic' })
  expect(customKinetic.controls).toBe('divider')
  expect(customKinetic.selection).toBe('neutral')
  expect(customKinetic.material).toBe('solid')
  expect(customKinetic.elevation).toBe('soft')
  expect(customKinetic.chrome).toBe('tactile')
  expect(customKinetic.radii).toEqual({ sm: 8, md: 11, lg: 18, xl: 18, button: 11, chip: 9999 })
  expect(themePresetById('kinetic').iconPack).toBe('phosphor')
  const kineticLight = tokensFor(customKinetic, 'light', themePresetTone('kinetic'))
  // The bright orange button has a darker label, separate from the colour of the graphic marks.
  expect(kineticLight.colors['primary']).toBe('#ffa300')
  expect(kineticLight.colors['accent-mark']).not.toBe(kineticLight.colors['primary'])
  expect(kineticLight.attributes['data-selection']).toBe('neutral')

  const source = document.createElement('div')
  const clone = document.createElement('div')
  applyThemePreset(source, 'neotokyo', { scheme: 'dark' })
  expect(source.getAttribute('data-theme')).toBe('neotokyo')
  expect(source.getAttribute('data-font')).toBe('plex')
  expect(source.getAttribute('data-font-heading')).toBe('chakra')
  expect(source.getAttribute('data-font-numeric')).toBe('mono')
  expect(source.getAttribute('data-density')).toBe('compact')
  expect(source.getAttribute('data-keys')).toBe('boxed')
  expect(source.getAttribute('data-elevation')).toBe('anodized')
  expect(source.getAttribute('data-chrome')).toBe('instrument')
  expect(source.getAttribute('data-type-scale')).toBe('telemetry')
  expect(source.style.getPropertyValue(FONT_VARIABLE)).toBe(fontById('plex').stack)
  expect(source.style.getPropertyValue(HEADING_FONT_VARIABLE)).toBe(fontById('chakra').stack)
  expect(source.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe(fontById('mono').stack)
  expect(source.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe(fontById('mono').stack)

  copyTheme(source, clone)
  expect(clone.getAttribute('data-theme')).toBe('neotokyo')
  expect(clone.getAttribute('data-font-numeric')).toBe('mono')
  expect(clone.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe(fontById('mono').stack)
  expect(clone.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe(fontById('mono').stack)

  applyThemePreset(source, 'kinetic', { scheme: 'dark' })
  expect(source.getAttribute('data-theme')).toBe('kinetic')
  expect(source.getAttribute('data-font')).toBe('nunito')
  expect(source.getAttribute('data-font-heading')).toBeNull()
  expect(source.getAttribute('data-font-numeric')).toBe('figtree')
  copyTheme(source, clone)
  expect(clone.style.getPropertyValue(FONT_VARIABLE)).toBe(fontById('nunito').stack)
  expect(clone.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe(fontById('figtree').stack)
  expect(clone.style.getPropertyValue('--font-figure')).toBe('')
  expect(source.style.getPropertyValue(HEADING_STRETCH_VARIABLE)).toBe('')
  expect(source.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe(fontById('figtree').stack)
  expect(source.style.getPropertyValue(NUMERIC_STRETCH_VARIABLE)).toBe('')
  expect(source.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe('')

  applyThemePreset(source, 'brera')
  copyTheme(source, clone)
  expect(BUNDLED_FONT_IDS).toContain('source')
  expect(clone.getAttribute('data-font')).toBe('source')
  expect(clone.getAttribute('data-font-heading')).toBe('serif')
  expect(clone.style.getPropertyValue('--font-figure')).toBe(fontById('serif').stack)
  expect(clone.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe('')

  applyHeadingFont(source, 'archivo', 600, '108%')
  applyNumericFont(source, 'archivo', { stretch: '108%' })
  copyTheme(source, clone)
  expect(clone.getAttribute('data-font-heading')).toBe('archivo')
  expect(clone.getAttribute('data-font-numeric')).toBe('archivo')
  expect(clone.style.getPropertyValue('--font-figure')).toBe('')
  expect(clone.style.getPropertyValue(HEADING_STRETCH_VARIABLE)).toBe('108%')
  expect(clone.style.getPropertyValue(NUMERIC_STRETCH_VARIABLE)).toBe('108%')

  applyNumericFont(source, 'mono', { stretch: 'invalid' })
  expect(source.getAttribute('data-font-numeric')).toBe('mono')
  expect(source.style.getPropertyValue(NUMERIC_STRETCH_VARIABLE)).toBe('')

  applyThemePreset(source, 'ashfall')
  expect(source.getAttribute('data-font')).toBe('inter')
  expect(source.getAttribute('data-font-heading')).toBe('inter')
  expect(source.getAttribute('data-font-numeric')).toBeNull()
  expect(source.style.getPropertyValue(HEADING_STRETCH_VARIABLE)).toBe('')
  expect(source.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe('')
  expect(source.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe('')

  applyThemePreset(source, null)
  expect(source.getAttribute('data-font')).toBeNull()
  expect(source.getAttribute('data-font-heading')).toBeNull()
  expect(source.getAttribute('data-font-numeric')).toBeNull()
  expect(source.style.getPropertyValue(NUMERIC_FONT_VARIABLE)).toBe('')
  expect(source.style.getPropertyValue(MONO_FONT_VARIABLE)).toBe('')

  const { container } = render(<Text numeric>1,701 kcal</Text>)
  expect(container.querySelector('[data-slot="text"]')?.className).toContain('font-numeric')
})
