// The scheme, harmony and resolved role palette a chart is drawn in, read where the chart is and updated whenever the
// look changes: categorical series start from the active theme's resolved `--color-harmony-1..4` roles and only draw
// concrete `hueScale` fallbacks beyond the harmony's distinct slots.
import * as React from 'react'
import { DEFAULT_CHARTS, DEFAULT_COLOR_HARMONY, isColorHarmony, isThemeCharts, type ColorHarmony, type ThemeCharts } from '../theme-catalog'
import { TONE_PRESETS, type ThemeScheme, type TonePreset } from '../theme-engine'
import { toHexColor, watchLook } from './look'

const isTonePreset = (value: string | null | undefined): value is TonePreset =>
  (TONE_PRESETS as readonly unknown[]).includes(value)

function readScheme(doc: Document, el: Element | null): ThemeScheme {
  const local = el?.closest('[data-scheme]')?.getAttribute('data-scheme')
  if (local === 'dark' || local === 'light') return local
  const attr = doc.documentElement.getAttribute('data-scheme')
  if (attr === 'dark' || attr === 'light') return attr
  return typeof doc.defaultView?.matchMedia === 'function' && doc.defaultView.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readHarmony(doc: Document, el: Element | null): ColorHarmony {
  const local = el?.closest('[data-harmony]')?.getAttribute('data-harmony')
  if (isColorHarmony(local)) return local
  const attr = doc.documentElement.getAttribute('data-harmony')
  return isColorHarmony(attr) ? attr : DEFAULT_COLOR_HARMONY
}

function readTone(doc: Document, el: Element | null): TonePreset {
  const local = el?.closest('[data-tone]')?.getAttribute('data-tone')
  if (isTonePreset(local)) return local
  const attr = doc.documentElement.getAttribute('data-tone')
  return isTonePreset(attr) ? attr : 'balanced'
}

function readCharts(doc: Document, el: Element | null): ThemeCharts {
  const local = el?.closest('[data-charts]')?.getAttribute('data-charts')
  if (isThemeCharts(local)) return local
  const attr = doc.documentElement.getAttribute('data-charts')
  return isThemeCharts(attr) ? attr : DEFAULT_CHARTS
}

/** Tracks the nearest `[data-scheme]` ancestor or document scheme so `hueScale` series colours update on theme switch. */
export function useChartScheme(ref: React.RefObject<HTMLElement | null>): ThemeScheme {
  return useChartLook(ref, false).scheme
}

const HARMONY_VARS = ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3', '--color-harmony-4'] as const

/** Read the local scheme, active wheel harmony, tone (`data-tone`), chart chrome (`data-charts`) and resolved `--color-harmony-1..4` / `--color-accent-mark` hexes. */
export function useChartLook(
  ref: React.RefObject<HTMLElement | null>,
  readAccent = true,
): { scheme: ThemeScheme; harmony: ColorHarmony; tone: TonePreset; charts: ThemeCharts; accent?: string; harmonyPalette?: readonly (string | undefined)[] } {
  const [scheme, setScheme] = React.useState<ThemeScheme>(() => (typeof document === 'undefined' ? 'light' : readScheme(document, null)))
  const [harmony, setHarmony] = React.useState<ColorHarmony>(() => (typeof document === 'undefined' ? DEFAULT_COLOR_HARMONY : readHarmony(document, null)))
  const [tone, setTone] = React.useState<TonePreset>(() => (typeof document === 'undefined' ? 'balanced' : readTone(document, null)))
  const [charts, setCharts] = React.useState<ThemeCharts>(() => (typeof document === 'undefined' ? DEFAULT_CHARTS : readCharts(document, null)))
  const [accent, setAccent] = React.useState<string>()
  const [harmonyPalette, setHarmonyPalette] = React.useState<readonly (string | undefined)[]>()
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const doc = element.ownerDocument
    const sync = () => {
      setScheme(readScheme(doc, element))
      setHarmony(readHarmony(doc, element))
      setTone(readTone(doc, element))
      setCharts(readCharts(doc, element))
      if (readAccent) {
        const computed = doc.defaultView?.getComputedStyle(element)
        const mark = computed?.getPropertyValue('--color-accent-mark')
        setAccent(mark ? toHexColor(mark)?.slice(0, 7) : undefined)
        const slots = HARMONY_VARS.map((name) => {
          const raw = computed?.getPropertyValue(name)
          return raw ? toHexColor(raw)?.slice(0, 7) : undefined
        })
        const nextPalette = slots.some(Boolean) ? slots : undefined
        setHarmonyPalette((prev) => {
          if (prev === nextPalette) return prev
          if (prev && nextPalette && prev.length === nextPalette.length && prev.every((v, i) => v === nextPalette[i])) return prev
          return nextPalette
        })
      }
    }
    sync()
    const stopRoot = watchLook(doc, sync)
    const localObserver = new MutationObserver(sync)
    const attributes = readAccent ? ['data-scheme', 'data-harmony', 'data-tone', 'data-charts', 'data-theme', 'class', 'style'] : ['data-scheme', 'data-harmony', 'data-tone', 'data-charts']
    for (let ancestor: Element | null = element; ancestor && ancestor !== doc.documentElement; ancestor = ancestor.parentElement) {
      localObserver.observe(ancestor, { attributes: true, attributeFilter: attributes })
    }
    return () => {
      stopRoot()
      localObserver.disconnect()
    }
  }, [ref, readAccent])
  return { scheme, harmony, tone, charts, ...(accent !== undefined ? { accent } : {}), ...(harmonyPalette !== undefined ? { harmonyPalette } : {}) }
}
