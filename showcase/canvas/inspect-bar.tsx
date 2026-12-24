// What the Inspect tool has picked, over the canvas: the element, its place in the code, its description to copy
// for an agent and a comment on it. The arrows go from it to the elements around it.
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text } from '../../src/primitives'
import { CopyButton } from '../../src/components'
import { useStoreApi } from './antidraw/renderer/canvas/flow-store'
import { commentOnElement } from './antidraw/renderer/comments/pieces'
import { clearSelection, getElementContext, walk } from './antidraw/renderer/inspector/bridge'
import { useInspectorStore, type Picked } from './antidraw/renderer/inspector/store'
import { describeTags, type SourceOf } from './antidraw/renderer/inspector/tags'
import { isCanvasItself } from './antidraw/renderer/keys/react'
import { isFromFrame } from './antidraw/renderer/keys/dispatcher'
import { useCanvasTool } from './antidraw/renderer/store/canvas-tool'
import { elementLabel } from './layout'

const WALK = { ArrowUp: 'parent', ArrowDown: 'child', ArrowLeft: 'prev', ArrowRight: 'next' } as const

/** The pick as an agent reads it. It is asked for as soon as something is picked: a copy cannot wait for the frame. */
function useDescription(pick: Picked | null, sourceOf: SourceOf) {
  const [seen, setSeen] = React.useState<{ pick: Picked; text: string } | null>(null)
  React.useEffect(() => {
    if (!pick) return
    let gone = false
    void getElementContext([pick]).then(([context]) => { if (!gone) setSeen({ pick, text: describeTags([{ pick, context: context ?? null }], sourceOf) }) })
    return () => { gone = true }
  }, [pick, sourceOf])
  return pick && seen?.pick === pick ? seen.text : null
}

export function InspectBar({ sourceOf, labelOf }: { sourceOf: SourceOf; labelOf: (frame: string) => string }) {
  const on = useCanvasTool() === 'inspect'
  const picked = useInspectorStore(s => s.selection)
  const pick = on ? picked : null
  const text = useDescription(pick, sourceOf)
  const flow = useStoreApi()
  const bar = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => { if (!on) clearSelection() }, [on])
  React.useEffect(() => {
    if (!pick) return
    // Ahead of the canvas's own arrows, which go from frame to frame, and of Enter, which picks in the frame.
    const onKey = (event: KeyboardEvent) => {
      const onCanvas = isFromFrame(event) || event.target === document.body || isCanvasItself(event.target)
      if (!onCanvas || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
      if (Object.hasOwn(WALK, event.key)) void walk(WALK[event.key as keyof typeof WALK])
      else if (event.key === 'Enter') bar.current?.querySelector<HTMLElement>('button:enabled')?.focus()
      else return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [pick])
  // The keyboard goes back to the frame when the bar that has it goes.
  const hadFocus = React.useRef('')
  React.useEffect(() => {
    if (pick || !hadFocus.current) return
    const frame = hadFocus.current
    hadFocus.current = ''
    if (document.activeElement === document.body) {
      flow.getState().domNode?.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(frame)}"]`)?.focus({ preventScroll: true })
    }
  }, [pick, flow])

  if (!pick) return null
  const place = pick.info.ref.loc ?? pick.info.callsite
  return <div ref={bar} role="group" aria-label="Picked element" onFocus={() => { hadFocus.current = pick.frame }} onBlur={() => { hadFocus.current = '' }}
    className="nodrag nopan nowheel nokey absolute bottom-3 start-3 z-30 w-96 max-w-[calc(100%-1.5rem)] rounded-lg bg-raised p-3 shadow-float">
    <Column gap="sm" align="stretch">
      <div role="status">
        <Text truncate as="div">{elementLabel(pick.info)}</Text>
        <Text variant="caption" as="div">{labelOf(pick.frame)} · {Math.round(pick.info.rect.width)} × {Math.round(pick.info.rect.height)}{place ? ` · ${place}` : ''}</Text>
      </div>
      <Cluster gap="sm">
        <CopyButton size="sm" variant="outline" label="Copy for an agent" showLabel value={text ?? ''} disabled={text === null} />
        <Button size="sm" variant="outline" icon={<Icon name="comment" />} actionDisplay="both" onClick={() => commentOnElement(pick.frame, pick.info)}>Comment on it</Button>
        <Button size="sm" variant="ghost" icon={<Icon name="moveUp" />} actionDisplay="icons" onClick={() => void walk('parent')}>Pick the element around it</Button>
      </Cluster>
    </Column>
  </div>
}
