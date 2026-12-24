// The toolbar over the canvas. Its buttons run the board's commands (CommandsProvider), which their keys and the command
// palette run too. Short of room the bar folds from its end, so the zoom goes into the menu before Interact and Comment.
import * as React from 'react'
import { useReactFlow } from '@xyflow/react'
import { Icon, type IconName } from '../../src/primitives'
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator, ToolbarSpacer } from '../../src/layout'
import { useCommands } from '../../src/assemblies'
import { FRAME_PADDING, useFocusComponent } from './antidraw/renderer/canvas/Canvas'
import { useStore } from './antidraw/renderer/canvas/flow-store'
import { pickCanvasTool, useCanvasTool, type CanvasTool } from './antidraw/renderer/store/canvas-tool'

export function CommandButton({ command, label, icon, words, pressed }: {
  command: string; label: string; icon: IconName; words?: string; pressed?: boolean
}) {
  const found = useCommands().find(c => c.id === command)
  return <ToolbarButton label={label} icon={<Icon name={icon} />} {...(words ? { actionDisplay: 'both' as const } : { shortcut: found?.shortcut })} {...(pressed === undefined ? {} : { pressed })}
    disabled={!found || found.when === false} onClick={() => void found?.run()}>{words}</ToolbarButton>
}

const TOOLS: { tool: CanvasTool; words: string; label: string; icon?: IconName }[] = [
  // No icon of the packs draws a pointer, so this one is its word, also on a phone.
  { tool: 'pointer', words: 'Pointer', label: 'Pointer' },
  { tool: 'inspect', words: 'Inspect', label: 'Inspect elements', icon: 'target' },
  { tool: 'comment', words: 'Comment', label: 'Comment on an element', icon: 'comment' },
]

/** On a wide canvas the zoom is written out; React Flow tells of every step, so this part draws alone. */
function Fit() {
  const flow = useReactFlow()
  const percent = useStore(s => Math.round(s.transform[2] * 100))
  return <ToolbarButton label="Fit all frames" onClick={() => void flow.fitView({ padding: FRAME_PADDING, maxZoom: 1 })}>Fit · {percent}%</ToolbarButton>
}

export function CanvasTools({ frame, interactive }: { frame: string; interactive: boolean }) {
  const flow = useReactFlow()
  const focus = useFocusComponent()
  const tool = useCanvasTool()
  // A press on a tool leaves the focus on its button: the canvas's keys go on from there.
  return <Toolbar aria-label="Design canvas tools" data-canvas-keys="">
    <ToolbarGroup aria-label="Canvas tool">
      {TOOLS.map(({ tool: id, words, label, icon }) => <ToolbarButton key={id} label={label} {...(icon ? { icon: <Icon name={icon} />, actionDisplay: 'both' as const } : {})}
        pressed={tool === id && !interactive} onClick={() => pickCanvasTool(id, 'click')}>{words}</ToolbarButton>)}
    </ToolbarGroup>
    <ToolbarSeparator />
    <CommandButton command="canvas.interact" label="Interact with selected frame" words="Interact" icon="play" pressed={interactive} />
    <CommandButton command="canvas.delete" label="Remove selected frames" words="Remove" icon="delete" />
    <CommandButton command="canvas.duplicate" label="Duplicate selected frames" words="Duplicate" icon="copy" />
    <CommandButton command="canvas.arrange" label="Arrange frames in rows" words="Arrange" icon="layout" />
    <CommandButton command="canvas.find" label="Find a frame" words="Find" icon="search" />
    <ToolbarSpacer />
    <ToolbarButton label="Zoom out" icon={<Icon name="zoomOut" />} onClick={() => void flow.zoomOut()} />
    <Fit />
    <ToolbarButton label="Zoom in" icon={<Icon name="zoomIn" />} onClick={() => void flow.zoomIn()} />
    <ToolbarButton label="Go to selected frame" icon={<Icon name="focus" />} onClick={() => focus(frame)} />
  </Toolbar>
}
