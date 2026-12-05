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
  return useChartLook(ref, false).scheme
}

/** Read the local scheme and the concrete accent mark used in the statistical charts' palettes. */
export function useChartLook(ref: React.RefObject<HTMLElement | null>, readAccent = true): { scheme: ThemeScheme; accent?: string } {
  const [scheme, setScheme] = React.useState<ThemeScheme>(() => (typeof document === 'undefined' ? 'light' : readScheme(document, null)))
  const [accent, setAccent] = React.useState<string>()
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const doc = element.ownerDocument
    const sync = () => {
      setScheme(readScheme(doc, element))
      if (readAccent) {
        const mark = doc.defaultView?.getComputedStyle(element).getPropertyValue('--color-accent-mark')
        setAccent(mark ? toHexColor(mark)?.slice(0, 7) : undefined)
      }
    }
    sync()
    const stopRoot = watchLook(doc, sync)
    const localObserver = new MutationObserver(sync)
    const attributes = readAccent ? ['data-scheme', 'data-theme', 'class', 'style'] : ['data-scheme']
    for (let ancestor: Element | null = element; ancestor && ancestor !== doc.documentElement; ancestor = ancestor.parentElement) {
      localObserver.observe(ancestor, { attributes: true, attributeFilter: attributes })
    }
    return () => {
      stopRoot()
      localObserver.disconnect()
    }
  }, [ref, readAccent])
  return accent === undefined ? { scheme } : { scheme, accent }
}
