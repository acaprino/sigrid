// Embedded frames receive their project from Sigrid Canvas. A standalone tab reads the app
// from where the editor keeps it in this browser and follows every change made there, so it is the app as exported,
// before exporting. The editor shows it in a frame as wide as the device chosen; opened in a tab, or on a phone, it is
// the app at the size of that window. `?host=native` draws it as a Tauri window on a computer (its own bar and the
// window's buttons); `?touch=1` gives it the sizes of a finger where the pointer is a mouse; `?screen=` is where it starts.
import './run.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionProvider, applyDensity } from '../src/index'
import { Button } from '../src/primitives'
import { Empty } from '../src/components'
import { applyLook, editorIcons } from './editor/look'
import { STORE_KEY, loadApp, readApp } from './editor/model'
import { RunApp } from './editor/render'
import { touchDensity } from './phone'
import { PreviewIcons } from './preview-icons'

const params = new URLSearchParams(location.search)
const host = params.get('host') === 'native' ? 'native' : 'web'
const touch = params.get('touch') === '1'

const embedded = window.parent !== window && params.get('embedded') === '1'

function Run() {
  const [inert, setInert] = React.useState(false)
  const [app, setApp] = React.useState(() => embedded ? null : loadApp())
  React.useLayoutEffect(() => {
    if (embedded) {
      const receive = (event: MessageEvent) => {
        if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'sigrid-preview') return
        setInert(event.data.inert === true)
        setApp(readApp(event.data.app))
      }
      window.addEventListener('message', receive)
      window.parent.postMessage({ type: 'sigrid-preview-ready' }, location.origin)
      return () => window.removeEventListener('message', receive)
    }
    const changed = (event: StorageEvent) => {
      if (event.key === STORE_KEY || event.key === null) setApp(loadApp())
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  React.useLayoutEffect(() => {
    if (!app) return
    applyLook(document.documentElement, app.look)
    if (touch) applyDensity(document.documentElement, touchDensity(app.look.density))
    // The text of a finger, which theme.css gives by itself with a coarse pointer.
    document.documentElement.toggleAttribute('data-touch-text', touch)
  }, [app])
  if (!app && embedded) return null
  if (!app) {
    return (
      <Empty
        className="min-h-(--app-height,100%) bg-paper p-6 text-ink"
        title="No app yet"
        description="Open Sigrid Canvas to start a project in this browser."
        action={
          <Button asChild>
            <a href="builder.html">Open Sigrid Canvas</a>
          </Button>
        }
      />
    )
  }
  return (
    <MotionProvider animated={app.look.animated}>
      <PreviewIcons id={editorIcons(app.look)} variant={app.look.iconVariant} settings={app.look.iconSettings}>
        {/* Keep the editor on the same screen when the running app navigates. */}
        <RunApp key={inert ? 'still' : 'interactive'} app={app} host={host} screen={params.get('screen') ?? undefined} onScreen={(id) => window.parent !== window && window.parent.postMessage({ type: 'sigrid-run-screen', id }, location.origin)} />
      </PreviewIcons>
    </MotionProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Run />)
