// Mounts overlays beyond clipping ancestors, keeping the anchor's theme and Zag's dismissal order.
import * as React from 'react'
import { Portal } from '@ark-ui/react/portal'
import { usePresenceContext } from '@ark-ui/react/presence'
import { THEME_ATTRIBUTES, themeVariableNames } from '../themes'
import { pageDirection } from './direction'
import { useNoticePortalContainer, usePortalContainer } from './portal-container'

type PortalKind = 'overlay' | 'hint' | 'notice'
type OverlayPortalProps = {
  children: React.ReactNode
  container?: HTMLElement | null | undefined
  kind?: PortalKind
}

const INHERITED_ATTRIBUTES = new Set(['data-font', 'data-font-heading', 'data-font-numeric', 'data-density', 'data-icon-sec-opacity', 'data-icon-sec-tone'])
const WATCHED_ATTRIBUTES = ['style', 'dir', ...THEME_ATTRIBUTES]
const THEME_VAR_PREFIXES = ['--color-', '--font-', '--density-', '--elevation-', '--radius-', '--glass-', '--region-', '--poster-', '--figure-', '--shadow-', '--icon-']
const LAYER_INDEX = '--sigrid-layer-index'
/** Where an overlay's portal host stands in Zag's stack of layers (NaN before Zag registers it): higher is above. */
export const layerOrder = (host: HTMLElement): number => Number(host.style.getPropertyValue(LAYER_INDEX) || Number.NaN)

function parentScope(element: Element): Element | null {
  const root = element.getRootNode()
  return element.parentElement ?? ('host' in root ? (root as ShadowRoot).host : null)
}

function ancestors(element: Element): Element[] {
  const result: Element[] = []
  for (let node: Element | null = element; node; node = parentScope(node)) result.push(node)
  return result
}

function inlineStyle(element: Element): CSSStyleDeclaration | null {
  const style = (element as Partial<ElementCSSInlineStyle>).style
  return style && style.length > 0 ? style : null
}

function hasInlineThemeVar(element: Element): boolean {
  const style = inlineStyle(element)
  if (!style) return false
  for (let i = 0; i < style.length; i += 1) {
    const prop = style[i]
    if (prop && prop.startsWith('--') && THEME_VAR_PREFIXES.some((prefix) => prop.startsWith(prefix))) return true
  }
  return false
}

const isFrame = (element: Element): boolean => element.getAttribute('data-slot') === 'app-shell'

/** A theme's attribute on an element. The frame's `data-sidebar` says where its sidebar stands (`AppShell`): it is not one. */
function themeAttribute(element: Element, name: string): string | null {
  if (name === 'data-sidebar' && isFrame(element)) return null
  return element.getAttribute(name)
}

function hasAnyThemeAttribute(element: Element): boolean {
  return THEME_ATTRIBUTES.some((name) => themeAttribute(element, name) !== null)
}

function inlineProperty(styles: readonly CSSStyleDeclaration[], name: string): string {
  for (const style of styles) {
    const value = style.getPropertyValue(name)
    if (value) return value
  }
  return ''
}

function inlineDirection(scope: readonly Element[]): string {
  for (const element of scope) {
    const inline = inlineStyle(element)?.direction
    if (inline === 'rtl' || inline === 'ltr') return inline
    const attr = element.getAttribute('dir')?.toLowerCase()
    if (attr === 'rtl' || attr === 'ltr') return attr
  }
  return 'ltr'
}

/**
 * The direction the anchor is written in, without asking the browser for its computed style where the page already
 * says it: the nearest `dir` or inline `direction` on the way up, else the page's own (read once and kept). Asking
 * for the computed style as an overlay mounts has the browser work out the style of what was just put on the page,
 * in the middle of the commit that is still writing to it. `dir="auto"` follows the text, and another document has
 * its own page: there the computed style is read.
 */
function writtenDirection(source: Element, scope: readonly Element[]): string {
  const computed = () => source.ownerDocument.defaultView?.getComputedStyle(source).direction ?? inlineDirection(scope)
  for (const element of scope) {
    const inline = inlineStyle(element)?.direction
    if (inline === 'rtl' || inline === 'ltr') return inline
    const attr = element.getAttribute('dir')?.toLowerCase()
    if (attr === 'rtl' || attr === 'ltr') return attr
    if (attr === 'auto') return computed()
  }
  return typeof document !== 'undefined' && source.ownerDocument === document ? pageDirection() : computed()
}

function hasStyleSheets(source: Element, target: Element, scope: readonly Element[]): boolean {
  const doc = source.ownerDocument
  if (doc.styleSheets.length > 0 || (doc.adoptedStyleSheets?.length ?? 0) > 0) return true
  if (target.getRootNode() !== doc) return true
  return scope.some((element) => element.getRootNode() !== doc)
}

const LOCAL_SURFACE_OVERRIDE = '[data-tint], [data-tint-region], [data-own-color], [data-slot="media-hero-ink"]'

/**
 * Skips past local widget/chrome surface overrides (`<TitleBar tint="darker">`, `<Sidebar tint="darker">`,
 * `<Button color="spot">`, the words over a `MediaHero`) up to the enclosing theme scope so portaled dialogs, selects, tooltips and `classic` menus
 * inherit the theme's tokens rather than an inverted trigger bar's local `--color-*` variables.
 */
function themeSourceOf(source: Element, scope: readonly Element[], themeBoundaryIndex: number): Element {
  const limit = themeBoundaryIndex === -1 ? scope.length : themeBoundaryIndex
  let clean = source
  for (let i = 0; i < limit; i += 1) {
    const el = scope[i]!
    if (el.hasAttribute('data-theme') || el.hasAttribute('data-scheme')) break
    if (el.matches(LOCAL_SURFACE_OVERRIDE)) {
      clean = scope[i + 1] ?? el
    }
  }
  return clean
}

function syncTheme(source: Element, host: HTMLElement, scope: Element[], syncedVars: Set<string>) {
  const target = parentScope(host) ?? host.ownerDocument.documentElement
  const theme = scope.findIndex((element) => element.hasAttribute('data-theme'))
  const themeSource = themeSourceOf(source, scope, theme)
  const themeScope = themeSource === source ? scope : ancestors(themeSource)

  const modifiers = theme === -1 ? scope : scope.slice(0, theme + 1)
  for (const name of THEME_ATTRIBUTES) {
    const chain = INHERITED_ATTRIBUTES.has(name) ? scope : modifiers
    const owner = chain.find((element) => themeAttribute(element, name) !== null)
    const value = owner?.getAttribute(name) ?? null
    if (value === host.getAttribute(name)) continue
    if (value === null) host.removeAttribute(name)
    else host.setAttribute(name, value)
  }

  // Fast path: when `target` already sits on the ancestor chain of `themeSource` in the same document root with no
  // intervening theme attribute or inline theme custom property, `host` inherits identical theme variables directly
  // from `target` without walking ~488 custom properties via `getComputedStyle`.
  const targetIndex = themeScope.indexOf(target)
  const sameRoot = themeSource.getRootNode() === target.getRootNode()
  const between = targetIndex >= 0 ? themeScope.slice(0, targetIndex) : null
  const sharesTheme =
    sameRoot &&
    between !== null &&
    between.every((element) => !hasAnyThemeAttribute(element) && !hasInlineThemeVar(element)) &&
    // A class of `CoverLayout` sets the ring over its picture, which only the computed style knows: in a frame the
    // overlays opened there have always taken it.
    !(between.some(isFrame) && between.some((element) => element.getAttribute('data-slot') === 'cover-layout'))

  if (sharesTheme) {
    if (syncedVars.size > 0) {
      for (const name of syncedVars) host.style.removeProperty(name)
      syncedVars.clear()
    }
    const direction = hasStyleSheets(source, target, scope) ? writtenDirection(source, scope) : inlineDirection(scope)
    if (host.dir !== direction) host.dir = direction
    return
  }

  let direction: string
  let variables: readonly (readonly [string, string])[]
  if (hasStyleSheets(themeSource, target, themeScope)) {
    const sourceStyle = source.ownerDocument.defaultView?.getComputedStyle(source)
    const style = themeSource.ownerDocument.defaultView?.getComputedStyle(themeSource)
    const targetStyle = target.ownerDocument.defaultView?.getComputedStyle(target)
    if (!style || !targetStyle || !sourceStyle) return
    direction = sourceStyle.direction
    variables = themeVariableNames().map((name) => {
      const value = style.getPropertyValue(name)
      // Unset here and set on the target: `initial` keeps the target's value out of the host.
      return [name, value === targetStyle.getPropertyValue(name) ? '' : value || 'initial'] as const
    })
  } else {
    // Without author stylesheets, custom properties come only from inline styles along the ancestor chain.
    // Reading them directly avoids jsdom's O(2^depth) inheritance walk on unset custom properties.
    const sourceStyles = themeScope.map(inlineStyle).filter((style): style is CSSStyleDeclaration => style !== null)
    const targetStyles = ancestors(target).map(inlineStyle).filter((style): style is CSSStyleDeclaration => style !== null)
    direction = inlineDirection(scope)
    variables = themeVariableNames().map((name) => {
      const value = inlineProperty(sourceStyles, name)
      return [name, value === inlineProperty(targetStyles, name) ? '' : value] as const
    })
  }
  for (const [name, value] of variables) {
    if (value) {
      if (value !== host.style.getPropertyValue(name)) host.style.setProperty(name, value)
      syncedVars.add(name)
    } else if (syncedVars.delete(name) || host.style.getPropertyValue(name)) {
      host.style.removeProperty(name)
    }
  }
  if (host.dir !== direction) host.dir = direction
}

function connectPortal(source: Element, host: HTMLElement, kind: PortalKind): () => void {
  const scope = ancestors(source)
  const anchorLayer = scope.find((element): element is HTMLElement => element.matches('[data-sigrid-portal="overlay"]'))
  const content = host.querySelector<HTMLElement>('[data-part="content"]')
  const syncedVars = new Set<string>()
  const view = source.ownerDocument.defaultView
  let themeFrame = 0
  const updateTheme = () => syncTheme(source, host, scope, syncedVars)
  const scheduleTheme = (mutations?: MutationRecord[]) => {
    // Ignore high-frequency non-theme inline style writes (spotlight, magnetic translate, scroll transforms) on non-theme ancestors.
    if (
      mutations &&
      mutations.every((m) => {
        if (m.attributeName !== 'style') return false
        const targetEl = m.target as Element
        return targetEl !== source.ownerDocument.documentElement && !hasAnyThemeAttribute(targetEl) && !hasInlineThemeVar(targetEl)
      })
    ) {
      return
    }
    if (!view?.requestAnimationFrame) {
      updateTheme()
      return
    }
    if (themeFrame) return
    themeFrame = view.requestAnimationFrame(() => {
      themeFrame = 0
      updateTheme()
    })
  }
  const updateOrder = () => {
    // Zag assigns --layer-index to the dismissable content. Read it at the portal boundary so the
    // positioner and the backdrop track the same layer even when a primitive does not mirror it.
    const current = host.style.getPropertyValue(LAYER_INDEX)
    const registered = content?.style.getPropertyValue('--layer-index')
    const anchored = anchorLayer?.style.getPropertyValue(LAYER_INDEX)
    const index = kind === 'hint' ? anchored || '-1'
      : registered || current || (anchored ? String(Number(anchored) + 1) : '')
    if (index !== current) host.style.setProperty(LAYER_INDEX, index)
  }
  updateTheme()
  updateOrder()
  const themeObserver = new MutationObserver((mutations) => scheduleTheme(mutations))
  const orderObserver = new MutationObserver(updateOrder)
  for (const element of scope) themeObserver.observe(element, { attributeFilter: WATCHED_ATTRIBUTES })
  if (content) orderObserver.observe(content, { attributeFilter: ['style'] })
  if (anchorLayer) orderObserver.observe(anchorLayer, { attributeFilter: ['style'] })
  const media = view?.matchMedia?.('(prefers-color-scheme: dark)')
  const onMediaChange = () => scheduleTheme()
  media?.addEventListener('change', onMediaChange)
  return () => {
    if (themeFrame && view?.cancelAnimationFrame) view.cancelAnimationFrame(themeFrame)
    themeFrame = 0
    themeObserver.disconnect()
    orderObserver.disconnect()
    media?.removeEventListener('change', onMediaChange)
  }
}

export function OverlayPortal({ children, container: given, kind = 'overlay' }: OverlayPortalProps) {
  const fromContext = usePortalContainer()
  const noticeContainer = useNoticePortalContainer()
  const target = given ?? (kind === 'notice' ? noticeContainer : fromContext)
  const source = React.useRef<HTMLTemplateElement>(null)
  // Ark's `Portal` re-reads `container.current` when the ref object changes.
  const containerRef = React.useMemo(() => (target ? { current: target } : undefined), [target])
  const attach = React.useCallback((host: HTMLDivElement | null) => {
    const anchor = source.current && parentScope(source.current)
    if (host && anchor) return connectPortal(anchor, host, kind)
  }, [kind])
  return (
    <>
      <template ref={source} />
      <Portal container={containerRef}>
        <div ref={attach} data-sigrid-portal={kind} data-live-announcer={kind === 'notice' ? '' : undefined}>
          {children}
        </div>
      </Portal>
    </>
  )
}

/** Mount only while Ark's presence is active so an unopened overlay never inherits a modal's aria-hidden. */
export function PresentOverlayPortal(props: OverlayPortalProps) {
  const { unmounted } = usePresenceContext()
  return unmounted ? null : <OverlayPortal {...props} />
}
