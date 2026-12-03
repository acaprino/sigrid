// Where the overlays of a subtree mount (menus, popovers, selects, tooltips, dialogs, sheets): the page's body, or the
// element a `PortalContainerProvider` names. Below the primitives: they read it, and it imports none of them.
import { createContext, useContext, type ReactNode } from 'react'

type PortalContainers = { overlay: HTMLElement | null; notice: HTMLElement | null }

const Context = createContext<PortalContainers>({ overlay: null, notice: null })

/**
 * Where the overlays of this subtree mount: menus, popovers, selects, tooltips and dialogs. By default the page's
 * `document.body`. An app that draws part of its React tree into another document (a popup window, an iframe) wraps
 * that part with the other document's body, so its overlays open there and not in the page that owns the tree.
 * `null` is the page's body: a provider whose element is not there yet (a layer that mounts with its children) keeps
 * its place in the tree, so nothing under it is mounted twice when the element arrives.
 */
export function PortalContainerProvider({ container, children }: { container: HTMLElement | null; children: ReactNode }) {
  return <Context.Provider value={{ overlay: container, notice: container }}>{children}</Context.Provider>
}

/** A desktop frame clips its dialogs beneath the title bar. Notices keep the outer window's layer and live region. */
export function FramePortalContainerProvider({ container, children }: { container: HTMLElement | null; children: ReactNode }) {
  const outer = useContext(Context)
  return <Context.Provider value={{ overlay: container ?? outer.overlay, notice: outer.notice }}>{children}</Context.Provider>
}

/** The element the overlays mount into; `undefined` is the page's body, the primitives' default. */
export const usePortalContainer = (): HTMLElement | undefined => useContext(Context).overlay ?? undefined

export const useNoticePortalContainer = (): HTMLElement | undefined => useContext(Context).notice ?? undefined
