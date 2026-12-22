// Isolated fullscreen bench for `ThemeShell` (`FrameShell`) and `AppShell`: exercises live continuous viewport
// adaptation (1440 -> 960 -> 768 -> 390 -> 1440), sidebar -> rail -> BottomTabs/Drawer convergence, >5-place
// fallback, sidebarExtra drawer reachability, inspector docking, sheet frame, quiet ground, focusContent & focusCurrent.
import * as React from 'react'
import { focusContent, focusCurrent, type FrameId } from '../../src/index'
import { Button, Card, Cluster, Column, Heading, Icon, Input, Text } from '../../src/primitives'
import { FormField, ItemList, ItemRow } from '../../src/components'
import { AppShell, Inspector, NavItem, SidebarGroup, SidebarRow, ThemeShell, ToolbarButton, type ThemePlace } from '../../src/layout'

const FOUR_PLACES: readonly ThemePlace[] = [
  { id: 'today', label: 'Today', icon: 'now', count: 2, countLabel: (n) => (n === 1 ? 'task due' : 'tasks due') },
  { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 3 },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'activity', label: 'Activity', icon: 'activity', measure: 'full', ground: 'paper' },
]

const SIX_PLACES: readonly ThemePlace[] = [
  ...FOUR_PLACES,
  { id: 'calendar', label: 'Calendar', icon: 'date' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const FRAMES: readonly FrameId[] = ['workspace', 'suite', 'hud', 'workstation', 'feed', 'focus', 'spaces']

export default function AppShellBench() {
  const [mode, setMode] = React.useState<'theme-shell' | 'app-shell'>('theme-shell')
  const [frame, setFrame] = React.useState<FrameId>('workspace')
  const [sixPlaces, setSixPlaces] = React.useState(false)
  const [place, setPlace] = React.useState('today')
  const [extraPicked, setExtraPicked] = React.useState('none')
  const [inspectorOpen, setInspectorOpen] = React.useState(false)
  const [draft, setDraft] = React.useState('Keep this draft across resizes')
  const [shellForm, setShellForm] = React.useState<'line' | 'sheet'>('line')
  const [ground, setGround] = React.useState<'paper' | 'quiet'>('paper')
  const [focusResult, setFocusResult] = React.useState('')

  const places = sixPlaces ? SIX_PLACES : FOUR_PLACES

  if (mode === 'app-shell') {
    return (
      <AppShell
        frame={shellForm}
        ground={ground}
        contentLabel="Tasks"
        sidebar={
          <Column gap="sm" pad="sm">
            <Button variant="outline" size="sm" onClick={() => setMode('theme-shell')}>
              Use ThemeShell
            </Button>
          </Column>
        }
      >
        <Column gap="md" pad="md">
          <Heading level={1}>Direct AppShell</Heading>
          <Text variant="muted" data-testid="shell-telemetry">
            mode:app-shell form:{shellForm} ground:{ground} focus:{focusResult || 'none'}
          </Text>
          <Cluster gap="sm" wrap>
            <Button variant="outline" size="sm" onClick={() => setShellForm((f) => (f === 'line' ? 'sheet' : 'line'))}>
              Toggle sheet frame
            </Button>
            <Button variant="outline" size="sm" onClick={() => setGround((g) => (g === 'paper' ? 'quiet' : 'paper'))}>
              Toggle quiet ground
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFocusResult(`content:${String(focusContent())}`)}
            >
              Focus content
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFocusResult(`current:${String(focusCurrent(document.querySelector('[aria-label="Inbox"]')))}`)}
            >
              Focus current row
            </Button>
          </Cluster>
          <ItemList aria-label="Inbox">
            <ItemRow title="Call the bank" onClick={() => setFocusResult('row:bank')} />
            <ItemRow title="Pay the rent" onClick={() => setFocusResult('row:rent')} swipe={{ end: { label: 'Archive', icon: 'archive', onAction: () => setFocusResult('row:archived') } }} />
          </ItemList>
        </Column>
      </AppShell>
    )
  }

  return (
    <ThemeShell
      frame={frame}
      brand="Workspace"
      places={places}
      place={place}
      onPlaceChange={setPlace}
      sidebarSearch="adaptive"
      sidebarHeader={frame === 'feed' ? undefined : <SidebarRow>All accounts</SidebarRow>}
      sidebarExtra={
        <SidebarGroup label="Projects" icon={<Icon name="folder" />} rail="menu">
          <NavItem icon={<Icon name="file" />} onClick={() => setExtraPicked('project:kitchen')}>
            Kitchen renovation
          </NavItem>
          {sixPlaces && Array.from({ length: 32 }, (_, i) => (
            <NavItem key={i} icon={<Icon name="file" />} current={extraPicked === String(i)} onClick={() => setExtraPicked(String(i))}>
              {`Report ${i + 1}`}
            </NavItem>
          ))}
        </SidebarGroup>
      }
      sidebarExtraLabel="Workspace projects"
      status={<Text variant="muted">Synced · 2 due</Text>}
      tools={
        <ToolbarButton
          label={inspectorOpen ? 'Hide inspector' : 'Show inspector'}
          icon={<Icon name="info" />}
          pressed={inspectorOpen}
          onClick={() => setInspectorOpen((v) => !v)}
        />
      }
      inspector={
        inspectorOpen ? (
          <Inspector open={inspectorOpen} onOpenChange={setInspectorOpen} title="Details"
            details={{ label: 'Workspace source', children: 'Local project' }}>
            <Column gap="sm">
              <Text>Active place: {place}</Text>
              <Text variant="muted">Extra pick: {extraPicked}</Text>
            </Column>
          </Inspector>
        ) : undefined
      }
    >
      <Column gap="md" pad="md">
        <Heading level={2}>{places.find((p) => p.id === place)?.label ?? 'Workspace'}</Heading>
        <Text variant="muted" data-testid="shell-telemetry">
          mode:theme-shell frame:{frame} place:{place} places:{places.length} extra:{extraPicked} inspector:{String(inspectorOpen)}
        </Text>

        <Cluster gap="sm" wrap>
          {FRAMES.map((id) => (
            <Button
              key={id}
              variant="outline"
              size="sm"
              aria-pressed={frame === id}
              onClick={() => setFrame(id)}
            >
              Frame: {id}
            </Button>
          ))}
          <Button variant="outline" size="sm" aria-pressed={sixPlaces} onClick={() => setSixPlaces((v) => !v)}>
            {sixPlaces ? 'Use 4 places' : 'Use 6 places'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMode('app-shell')}>
            Switch to AppShell
          </Button>
        </Cluster>

        <Card title="Working draft" description="Text here must survive every viewport resize and frame transition.">
          <FormField label="Notes draft">
            <Input
              aria-label="Notes draft"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </FormField>
        </Card>
      </Column>
    </ThemeShell>
  )
}
