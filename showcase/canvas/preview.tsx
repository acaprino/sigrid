// A Canvas frame's own page: one screen of one source, in the theme and scheme the frame names.
import * as React from 'react'
import type { Root } from 'react-dom/client'
import { BASE_THEME, applyTheme } from '../../src/index'
import { Button } from '../../src/primitives'
import { PREVIEW_ATTRIBUTE } from './antidraw/agent/protocol'
import { loadSource } from './sources'
import { ESCAPE_MESSAGE, type Scheme } from './layout'

/**
 * Layers that answer Escape themselves: a dialog, a menu or an open list. A list that is part of the page has no state
 * of its own, and the open panel of tabs, an accordion or a disclosure is page too.
 */
const LAYERS = [
  '[role="dialog"]', '[role="alertdialog"]', '[role="menu"]', '[role="listbox"][data-state="open"]',
  '[data-part="content"][data-state="open"]:not([data-scope="tabs"], [data-scope="accordion"], [data-scope="collapsible"])',
].join()

// Escape leaves Interact only when the screen did nothing with it: an open layer closes first, as it would in the app.
// The key is judged once its dispatch is over, because a part of the screen may stop it before it reaches the window.
// While a canvas tool is on, the frame agent takes the key for the board (and prevents its default): it leaves the tool.
function passEscape() {
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || window.parent === window) return
    const layered = [...document.querySelectorAll(LAYERS)].some(el => el.checkVisibility?.() ?? true)
    setTimeout(() => {
      if (!event.defaultPrevented && !layered) window.parent.postMessage({ type: ESCAPE_MESSAGE }, location.origin)
    })
  }, true)
}

/**
 * The file that draws a source, as the dev server stamps it on elements, where it is not the source's own: the file of
 * a flow or a scenario only describes its steps.
 */
const DRAWN_IN: Record<string, string> = {
  'showcase/flow-studies.ts': 'showcase/flow-stage.tsx',
  'showcase/scenarios/catalog.ts': 'showcase/scenarios/stage.tsx',
}

/** Whether the page around this one is the board: the frame agent answers its parent with the markup of the screen. */
function onBoard() {
  try {
    return window.parent !== window && window.parent.location.origin === location.origin
  } catch {
    return false
  }
}

/** Tells the board that the frame it named has drawn its screen, or never will. Alone in a tab, a preview tells nobody. */
function report(type: 'component-size' | 'component-failed', frame: string | null) {
  if (!frame || window.parent === window) return
  const { clientWidth: width, clientHeight: height } = document.documentElement
  window.parent.postMessage({ type, componentName: frame, ...(type === 'component-size' ? { width, height } : {}) }, location.origin)
}

/**
 * Beside the screen, so it mounts only with it: a screen that throws has not drawn. One that still waits for its icons
 * or its code is mounted and blank, so it has drawn once there is something to see.
 */
function Drawn({ frame, within }: { frame: string | null; within: React.RefObject<HTMLElement | null> }) {
  React.useEffect(() => {
    const el = within.current
    if (!el) return
    const look = () => {
      if (!el.innerText.trim() && !el.querySelector('svg, img, canvas, video')) return
      seen.disconnect()
      report('component-size', frame)
    }
    const seen = new MutationObserver(look)
    seen.observe(el, { childList: true, characterData: true, subtree: true })
    look()
    return () => seen.disconnect()
  }, [frame, within])
  return null
}

const UNDRAWN = 'This screen could not be drawn.'
const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error)

function Failed({ frame, title, detail, children }: { frame: string | null; title: string; detail?: string; children?: React.ReactNode }) {
  React.useEffect(() => report('component-failed', frame), [frame])
  return <div role="alert" className="flex flex-col items-start gap-2 p-4 text-sm text-ink">
    <p className="font-medium">{title}</p>
    {detail && <p className="text-ink-mute wrap-anywhere">{detail.slice(0, 300)}</p>}
    {children}
  </div>
}

/** A screen that throws says so in its frame, so a blank frame never passes for an empty screen. */
class Fault extends React.Component<{ frame: string | null; children: React.ReactNode }, { error: string | null }> {
  override state = { error: null as string | null }
  static getDerivedStateFromError(error: unknown) {
    return { error: messageOf(error) }
  }
  override render() {
    if (this.state.error === null) return this.props.children
    return <Failed frame={this.props.frame} title={UNDRAWN} detail={this.state.error} />
  }
}

export async function mountPreview(root: Root, params: URLSearchParams) {
  const asked = params.get('source') ?? params.get('example')
  const frame = params.get('frame')
  const screen = params.get('screen')
  const theme = params.get('theme') ?? undefined
  const fixed = params.get('scheme')
  let fault: string | null = null
  const source = await loadSource(asked).catch((error: unknown) => { fault = messageOf(error); return null })
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const scheme = (): Scheme => fixed === 'light' || fixed === 'dark' ? fixed : source?.scheme ?? (system.matches ? 'dark' : 'light')
  const paint = () => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: scheme() })
  paint()
  // Finds and measures elements for the board's tools. A preview alone in a tab, or in another site's page, has no board to answer.
  const framed = window.parent !== window
  if (onBoard()) void import('./antidraw/agent').then(({ started }) => { if (!started) console.warn('The frame has no agent: its address names no frame.') })
  passEscape()
  if (fault !== null) return root.render(<Failed frame={frame} title={UNDRAWN} detail={fault} />)
  if (!source || !source.screens.some(s => s.id === screen)) {
    const board = 'canvas.html' + (source ? '?' + new URLSearchParams({ source: source.ref.id }) : '')
    root.render(<Failed frame={frame} title={source ? `This screen is not in ${source.ref.name}.` : `Nothing called “${(asked ?? '').slice(0, 80)}” can open here.`}>
      {!framed && <Button asChild variant="link" size="inline"><a href={board}>Open the board</a></Button>}
    </Failed>)
    return
  }
  const { Preview } = source
  // Without a box of its own, the marker changes nothing in the screen's layout.
  const box = React.createRef<HTMLDivElement>()
  const marker = { ref: box, [PREVIEW_ATTRIBUTE]: DRAWN_IN[source.ref.file] ?? source.ref.file, style: { display: 'contents' } }
  const render = () => root.render(<div {...marker}>
    <Fault frame={frame}>
      <Preview screen={screen!} theme={theme ?? source.theme} scheme={scheme()} />
      <Drawn frame={frame} within={box} />
    </Fault>
  </div>)
  render()
  if (fixed !== 'light' && fixed !== 'dark' && !source.scheme) system.addEventListener('change', () => { paint(); render() })
}
