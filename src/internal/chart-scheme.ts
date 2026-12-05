// The scheme a chart is drawn in (light or dark), read where the chart is and read again when the look changes: the
// colours of a chart are concrete values of `hueScale`, which no stylesheet can follow by itself.
import * as React from 'react'
import type { ThemeScheme } from '../theme-engine'
import { toHexColor, watchLook } from './look'

function readScheme(doc: Document, el: Element | null): ThemeScheme {
  const local = el?.closest('[data-scheme]')?.getAttribute('data-scheme')
  if (local === 'dark' || local === 'light') return local
  const attr = doc.documentElement.getAttribute('data-scheme')
  if (attr === 'dark' || attr === 'light') return attr
  return typeof doc.defaultView?.matchMedia === 'function' && doc.defaultView.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Tracks the nearest `[data-scheme]` ancestor or document scheme so `hueScale` series colours update on theme switch. */
export function useChartScheme(ref: React.RefObject<HTMLElement | null>): ThemeScheme {
  const [scheme, setScheme] = React.useState<ThemeScheme>(() => (typeof document === 'undefined' ? 'light' : readScheme(document, null)))
  React.useEffect(() => {
    if (typeof document === 'undefined') return
    const sync = () => setScheme(readScheme(document, ref.current))
    sync()
    const stopRoot = watchLook(document, sync)
    const ancestor = ref.current?.closest('[data-scheme]')
    if (!ancestor || ancestor === document.documentElement || typeof MutationObserver !== 'function') return stopRoot
    const localObserver = new MutationObserver(sync)
    localObserver.observe(ancestor, { attributes: true, attributeFilter: ['data-scheme'] })
    return () => {
      stopRoot()
      localObserver.disconnect()
    }
  }, [ref])
  return scheme
}

/**
 * The accent a chart draws its first series in (`--color-accent-mark`), as `#rrggbb`, read where the chart is and read
 * again when the look changes: the other series are chosen away from it. Null until the chart is in the page.
 */
export function useChartAccent(ref: React.RefObject<HTMLElement | null>): string | null {
  const [accent, setAccent] = React.useState<string | null>(null)
  React.useEffect(() => {
    if (typeof document === 'undefined') return
    const sync = () => {
      const el = ref.current
      const written = el?.ownerDocument.defaultView?.getComputedStyle(el).getPropertyValue('--color-accent-mark')
      setAccent(written ? (toHexColor(written)?.slice(0, 7) ?? null) : null)
    }
    sync()
    return watchLook(document, sync)
  }, [ref])
  return accent
}
