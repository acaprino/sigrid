// Isolated bench for `Dock`: default layout (`Build`, `Notes`, `Log`), closable vs non-closable tabs,
// right-click tab context menu (localized actions, Split right, Float toggle via `disableFloatingGroups`),
// adding panels, saving/restoring `toJSON()` layout, broken-layout fallback to `defaultLayout`,
// and narrow-width single-group collapse (`tabsBelow`), with a gap between the groups or a panel with a most width, a
// layout put back in place, a group under Log with a least height, and a shorter dock.
import * as React from 'react'
import {
  Dock,
  type DockviewApi,
  type IDockviewPanelProps,
  type SerializedDockview,
} from '../../src/dock'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'

function SessionBody({ api }: IDockviewPanelProps) {
  return (
    <Column gap="xs" pad="md" data-testid={`dock-body-${api.id}`}>
      <Text variant="strong">{api.title ?? api.id}</Text>
      <Text variant="soft">{`body of ${api.id}`}</Text>
    </Column>
  )
}

const COMPONENTS = { body: SessionBody }

function layDefaultPanels(api: DockviewApi, capped = false) {
  api.addPanel({ id: 'build', title: 'Build', component: 'body', params: { icon: 'terminal' } })
  api.addPanel({ id: 'notes', title: 'Notes', component: 'body', params: { closable: false } })
  api.addPanel({
    id: 'log',
    title: 'Log',
    component: 'body',
    position: { referencePanel: 'build', direction: 'right' },
    // Narrow and with a least width: a dock just over `tabsBelow` presses Build to keep Log's 200px, and the way back
    // from the tabs must give the wide proportions again, not the pressed ones.
    // Capped (a panel with a most width): the way back from the tabs keeps it at its 300px, never a share of a wider dock.
    initialWidth: capped ? 300 : 240,
    minimumWidth: 200,
    ...(capped && { maximumWidth: 300 }),
  })
}

export default function DockBench() {
  const [dockKey, setDockKey] = React.useState(0)
  const [dockApi, setDockApi] = React.useState<DockviewApi | null>(null)
  const [activeLayout, setActiveLayout] = React.useState<unknown>(undefined)
  const [savedLayout, setSavedLayout] = React.useState<SerializedDockview | null>(null)
  const [disableFloating, setDisableFloating] = React.useState(false)
  const [gap, setGap] = React.useState(false)
  const [capped, setCapped] = React.useState(false)
  const [short, setShort] = React.useState(false)
  const [panelIds, setPanelIds] = React.useState<string[]>([])
  const [groupCount, setGroupCount] = React.useState(0)
  const [defaultCount, setDefaultCount] = React.useState(0)
  const [layoutChanges, setLayoutChanges] = React.useState(0)
  const nextShellRef = React.useRef(0)

  const syncFromApi = React.useCallback((api: DockviewApi) => {
    setPanelIds(api.panels.map((panel) => panel.id).sort())
    setGroupCount(api.groups.length)
  }, [])

  React.useEffect(() => {
    if (!dockApi) return
    syncFromApi(dockApi)
    const sub = dockApi.onDidLayoutChange(() => syncFromApi(dockApi))
    return () => sub.dispose()
  }, [dockApi, syncFromApi])

  const handleDefaultLayout = React.useCallback(
    (api: DockviewApi) => {
      layDefaultPanels(api, capped)
      setDefaultCount((n) => n + 1)
    },
    [capped],
  )

  const handleReady = React.useCallback(
    (api: DockviewApi) => {
      setDockApi(api)
      syncFromApi(api)
    },
    [syncFromApi],
  )

  const handleAddPanel = () => {
    if (!dockApi) return
    nextShellRef.current += 1
    const n = nextShellRef.current
    dockApi.addPanel({
      id: `shell-${n}`,
      title: `Shell ${n}`,
      component: 'body',
      params: { icon: 'terminal' },
    })
    syncFromApi(dockApi)
  }

  const handleSaveLayout = () => {
    if (!dockApi) return
    setSavedLayout(dockApi.toJSON())
  }

  const handleRestoreSaved = () => {
    if (!savedLayout) return
    setActiveLayout(savedLayout)
    setDockKey((k) => k + 1)
  }

  // What an app's own «Load layout» does: put a layout back in the dock as it is, at the size it has now.
  const handleRestoreInPlace = () => {
    if (dockApi && savedLayout) dockApi.fromJSON(savedLayout, { reuseExistingPanels: true })
  }

  const handleAddBelow = () => {
    dockApi?.addPanel({
      id: 'below',
      title: 'Below',
      component: 'body',
      position: { referencePanel: 'log', direction: 'below' },
      initialHeight: 150,
      minimumHeight: 150,
    })
  }

  const handleRestoreBroken = () => {
    const base = dockApi?.toJSON() ?? savedLayout
    const broken = base
      ? {
          ...base,
          panels: {
            ...base.panels,
            build: {
              ...(base.panels.build ?? { id: 'build' }),
              contentComponent: 'gone',
            },
          },
        }
      : { grid: { root: { type: 'branch', data: [] } }, panels: { build: { id: 'build', contentComponent: 'gone' } } }
    setActiveLayout(broken)
    setDockKey((k) => k + 1)
  }

  const handleResetLayout = () => {
    nextShellRef.current = 0
    setActiveLayout(undefined)
    setDockKey((k) => k + 1)
  }

  const savedCount = savedLayout ? Object.keys(savedLayout.panels).length : 0

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Dock bench</Heading>
        <Text variant="muted" data-testid="dock-telemetry">
          {`panels:${panelIds.join(',')} groups:${groupCount} saved:${savedCount} defaults:${defaultCount} changes:${layoutChanges} floating:${disableFloating ? 'off' : 'on'}`}
        </Text>
      </Column>

      <Column as="section" gap="md" data-testid="dock-section">
        <Heading level={2}>Workspace panels</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={handleAddPanel}>
            Add panel
          </Button>
          <Button variant="outline" size="sm" onClick={handleSaveLayout}>
            Save layout
          </Button>
          <Button variant="outline" size="sm" disabled={savedLayout === null} onClick={handleRestoreSaved}>
            Restore saved
          </Button>
          <Button variant="outline" size="sm" disabled={savedLayout === null} onClick={handleRestoreInPlace}>
            Restore in place
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddBelow}>
            Add panel under Log
          </Button>
          <Button variant="outline" size="sm" aria-pressed={short} onClick={() => setShort((v) => !v)}>
            Short dock
          </Button>
          <Button variant="outline" size="sm" onClick={handleRestoreBroken}>
            Restore broken
          </Button>
          <Button variant="outline" size="sm" onClick={handleResetLayout}>
            Reset layout
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={disableFloating}
            onClick={() => setDisableFloating((v) => !v)}
          >
            Disable floating
          </Button>
          <Button variant="outline" size="sm" aria-pressed={gap} onClick={() => setGap((v) => !v)}>
            Gap between groups
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={capped}
            onClick={() => {
              setCapped((v) => !v)
              handleResetLayout()
            }}
          >
            Cap Log at 300px
          </Button>
        </Cluster>

        <div data-testid="dock-frame" className={`${short ? 'h-64' : 'h-96'} w-full overflow-hidden rounded-lg border border-line`}>
          <Dock
            key={dockKey}
            label="Sessions"
            components={COMPONENTS}
            layout={activeLayout}
            defaultLayout={handleDefaultLayout}
            onReady={handleReady}
            onLayoutChange={() => setLayoutChanges((n) => n + 1)}
            layoutDelay={100}
            disableFloatingGroups={disableFloating}
            gap={gap ? 4 : 0}
          />
        </div>
      </Column>
    </Column>
  )
}
