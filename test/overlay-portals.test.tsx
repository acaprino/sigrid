// Pure React context stability contract for `PortalContainerProvider` (redrawing above a portal host redraws no overlay).
// Toasts inline/portaled/AppShell/Dialog isolation and `--toasts-room` migrated to `test/browser/components/toasts.spec.ts`.
// Dialog closing-snapshot retention migrated to `test/browser/components/dialog.spec.ts`.
// AppShell programmatic focus (`focusContent`, `focusCurrent`) migrated to `test/browser/systems/app-shell.spec.ts`.
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { PortalContainerProvider, usePortalContainer } from '../src/index'

let portalReads = 0
function PortalReader() {
  usePortalContainer()
  portalReads++
  return null
}
const portalReader = <PortalReader />
function PortalFrame({ host, step }: { host: HTMLElement; step: number }) {
  return <PortalContainerProvider container={host}><span>{step}</span>{portalReader}</PortalContainerProvider>
}

test('PortalContainerProvider keeps a stable context value across parent redraws for the same host', () => {
  const portalHost = document.createElement('div')
  document.body.append(portalHost)
  try {
    portalReads = 0
    const frame = render(<PortalFrame host={portalHost} step={0} />)
    frame.rerender(<PortalFrame host={portalHost} step={1} />)
    expect(portalReads).toBe(1)
    frame.unmount()
  } finally {
    portalHost.remove()
  }
})
