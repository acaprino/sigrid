// A Canvas frame's own page: one screen of one source, in the theme and scheme the frame names.
import * as React from 'react'
import type { Root } from 'react-dom/client'
import { BASE_THEME, applyTheme } from '../../src/index'
import { loadSource } from './sources'
import { ESCAPE_MESSAGE, type Scheme } from './layout'

/** Layers that answer Escape themselves: a dialog, a menu or an open list. */
const LAYERS = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-part="content"][data-state="open"]'

// Escape leaves Interact only when the screen did nothing with it: an open layer closes first, as it would in the app.
// The key is judged once its dispatch is over, because a part of the screen may stop it before it reaches the window.
function passEscape() {
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || window.parent === window) return
    const layered = [...document.querySelectorAll(LAYERS)].some(el => el.checkVisibility?.() ?? true)
    setTimeout(() => {
      if (!event.defaultPrevented && !layered) window.parent.postMessage({ type: ESCAPE_MESSAGE }, location.origin)
    })
  }, true)
}

/** A screen that throws says so in its frame, so a blank frame never passes for an empty screen. */
class Fault extends React.Component<{ children: React.ReactNode }, { error: string | null }> {
  override state = { error: null as string | null }
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
  override render() {
    if (this.state.error === null) return this.props.children
    return <div role="alert" className="flex flex-col gap-2 p-4 text-sm text-ink">
      <p className="font-medium">This screen could not be drawn.</p>
      <p className="text-ink-mute wrap-anywhere">{this.state.error.slice(0, 300)}</p>
    </div>
  }
}

export async function mountPreview(root: Root, params: URLSearchParams) {
  const source = await loadSource(params.get('source') ?? params.get('example'))
  const screen = params.get('screen')
  const theme = params.get('theme') ?? undefined
  const fixed = params.get('scheme')
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const scheme = (): Scheme => fixed === 'light' || fixed === 'dark' ? fixed : source?.scheme ?? (system.matches ? 'dark' : 'light')
  const paint = () => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: scheme() })
  paint()
  if (!source || !source.screens.some(s => s.id === screen)) {
    root.render(<p>Unknown example screen.</p>)
    return
  }
  passEscape()
  const { Preview } = source
  const render = () => root.render(<Fault><Preview screen={screen!} theme={theme ?? source.theme} scheme={scheme()} /></Fault>)
  render()
  if (fixed !== 'light' && fixed !== 'dark' && !source.scheme) system.addEventListener('change', () => { paint(); render() })
}
