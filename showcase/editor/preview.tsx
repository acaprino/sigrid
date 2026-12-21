// Each embedded run belongs to the project in this tab, even if persistence is unavailable.
// The standalone run page still follows saved designs. Never send frame notes to either preview.
import * as React from 'react'
import type { AppModel } from './model'

export function usePreviewApp({ name, look, settings, screens, shared, start }: AppModel): AppModel {
  return React.useMemo(() => ({ version: 1, name, look, settings, screens, shared, start }), [name, look, settings, screens, shared, start])
}

export function PreviewFrame({ app, onScreen, src, title, inert, ...props }: React.ComponentPropsWithoutRef<'iframe'> & {
  app: AppModel
  src: string
  title: string
  onScreen?: (id: string) => void
}) {
  const ref = React.useRef<HTMLIFrameElement>(null)
  const send = React.useCallback(() => {
    ref.current?.contentWindow?.postMessage({ type: 'sigrid-preview', app, inert }, location.origin)
  }, [app, inert])
  React.useLayoutEffect(() => {
    const told = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== ref.current?.contentWindow) return
      const { type, id } = event.data ?? {}
      if (type === 'sigrid-preview-ready') send()
      if (type === 'sigrid-run-screen' && onScreen && app.screens.some(s => s.id === id)) onScreen(id)
    }
    window.addEventListener('message', told)
    return () => window.removeEventListener('message', told)
  }, [app, onScreen, send])
  const last = React.useRef(send)
  React.useEffect(() => {
    if (last.current !== send) send()
    last.current = send
  }, [send])
  return <iframe {...props} ref={ref} title={title} inert={inert} src={src + '&embedded=1'} />
}
