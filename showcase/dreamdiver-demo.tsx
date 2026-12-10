// Live Dreamdiver (formerly Imago) suite preview: reproduces Imago's observatory demo (`demo-items-light/dark.png`)
// using only Sigrid's `DirectionShell direction="dreamdiver"` and standard primitives, components, layout and assemblies.
import * as React from 'react'
import { DEFAULT_WORDS, WordsProvider, directionFrame, type ThemeScheme } from '../src/index'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Heading,
  Icon,
  Input,
  Page,
  Select,
  Separator,
  Spacer,
  Split,
  Switch,
  Text,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  type BadgeTone,
  type IconName,
} from '../src/primitives'
import { DescriptionList, Empty, FormField, ItemList, ItemRow, SearchField, SettingRow, Sparkline, Toasts, type ToastItem } from '../src/components'
import { BarChart } from '../src/chart'
import { DirectionShell, Inspector, NavItem, Panel, SidebarGroup, SidebarRow, ToolbarButton, WindowControls, type DirectionPlace } from '../src/layout'
import { CommandPalette, CommandsProvider, KeyHints, formatKeys, useCommand, useCommandPalette } from '../src/assemblies'

export const SUITE_SEEDS = [
  { id: 'daodan', label: 'Daodan / Imago', color: '#006398' },
  { id: 'xiox', label: 'Xiox', color: '#844c00' },
  { id: 'muro', label: 'Muro', color: '#00714f' },
  { id: 'shinatama', label: 'Shinatama', color: '#90355e' },
  { id: 'mukade', label: 'Mukade', color: '#674698' },
] as const

type State = 'done' | 'running' | 'late' | 'failed'
type Kind = 'all' | 'open' | 'caution'
type ViewId = 'items' | 'overview' | 'notices' | 'new'

const SUITE_THROUGHPUT = [
  { day: 'Mon', gb: 4.2 },
  { day: 'Tue', gb: 6.8 },
  { day: 'Wed', gb: 5.1 },
  { day: 'Thu', gb: 8.4 },
  { day: 'Fri', gb: 6.2 },
  { day: 'Sat', gb: 2.8 },
  { day: 'Sun', gb: 3.4 },
]
const QUEUE_TREND = [14, 12, 13, 11, 9, 10, 8, 7, 8, 6, 5, 4]

type DemoItem = {
  id: string
  title: string
  about: string
  state: State
  size: string
  schedule: string
}

const STATES: readonly { id: State; label: string; tone: BadgeTone; icon: IconName }[] = [
  { id: 'done', label: 'Done', tone: 'success', icon: 'check' },
  { id: 'running', label: 'Running', tone: 'info', icon: 'refresh' },
  { id: 'late', label: 'Late', tone: 'warning', icon: 'alert' },
  { id: 'failed', label: 'Failed', tone: 'danger', icon: 'error' },
]

const INITIAL_ITEMS: readonly DemoItem[] = [
  { id: 'a', title: 'Aurora atlas cache', about: 'Preview tiles for the winter sky catalog', state: 'running', size: '2.40 GB', schedule: 'On demand' },
  { id: 'b', title: 'Spectral model pack', about: 'Offline inference weights for star classification', state: 'done', size: '6.80 GB', schedule: 'Every day' },
  { id: 'c', title: 'Night survey renders', about: 'Stitched previews from the December observation run', state: 'done', size: '1.12 GB', schedule: 'Every day' },
  { id: 'd', title: 'Telescope telemetry', about: 'Raw calibration frames awaiting a checksum', state: 'late', size: '840 MB', schedule: 'On demand' },
  { id: 'e', title: 'Ephemeris index', about: 'Orbital tables for the mobile planner', state: 'done', size: '284 MB', schedule: 'Every day' },
  { id: 'f', title: 'Archive thumbnails', about: 'Regenerated previews for the observatory library', state: 'done', size: '216 MB', schedule: 'On demand' },
  { id: 'g', title: 'Legacy export bundle', about: 'A previous render stalled during packaging', state: 'failed', size: '410 MB', schedule: 'On demand' },
  { id: 'h', title: 'Survey search index', about: 'Search data for 48 synthetic observations', state: 'running', size: '128 MB', schedule: 'Every day' },
  { id: 'i', title: 'Planetarium media', about: 'Approved visuals for the weekend show', state: 'done', size: '720 MB', schedule: 'On demand' },
  { id: 'j', title: 'Calibration snapshots', about: 'Reference images from the shared telescope lab', state: 'done', size: '580 MB', schedule: 'Every day' },
]

const PLACES: readonly DirectionPlace[] = [
  { id: 'items', label: 'Items', icon: 'layers' },
  { id: 'overview', label: 'Overview', icon: 'stats' },
  { id: 'notices', label: 'Notices', icon: 'info' },
]

function StateBadge({ state }: { state: State }) {
  const meta = STATES.find((s) => s.id === state)!
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export type DreamdiverDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  useDirectionFrame?: boolean
  desktop?: boolean
  view?: ViewId
  onViewChange?: (view: ViewId) => void
}

function DreamdiverDemoInner({ scheme, onToggleScheme, useDirectionFrame = true, desktop = true, view: controlledView, onViewChange }: DreamdiverDemoProps) {
  const [internalView, setInternalView] = React.useState<ViewId>('items')
  const view = controlledView ?? internalView
  const setView = React.useCallback((next: ViewId) => {
    setInternalView(next)
    onViewChange?.(next)
  }, [onViewChange])
  const [items, setItems] = React.useState<readonly DemoItem[]>(INITIAL_ITEMS)
  const [stateFilter, setStateFilter] = React.useState<State | null>(null)
  const [kind, setKind] = React.useState<Kind>('all')
  const [query, setQuery] = React.useState('')
  const [chosenId, setChosenId] = React.useState<string | null>(desktop ? 'a' : null)
  const [draft, setDraft] = React.useState({ title: '', about: '', state: 'running' as State, daily: true })
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const searchRef = React.useRef<HTMLInputElement>(null)
  const palette = useCommandPalette()

  const notify = React.useCallback((text: string, kindTone?: ToastItem['kind']) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setNotices((list) => [...list.slice(-3), { id, text, ...(kindTone ? { kind: kindTone } : {}) }])
  }, [])

  const shown = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (stateFilter !== null && item.state !== stateFilter) return false
      if (kind === 'open' && item.state !== 'running') return false
      if (kind === 'caution' && item.state !== 'late' && item.state !== 'failed') return false
      if (q && !item.title.toLowerCase().includes(q) && !item.about.toLowerCase().includes(q)) return false
      return true
    })
  }, [items, stateFilter, kind, query])

  const chosen = shown.find((i) => i.id === chosenId) ?? null
  const hasFilters = stateFilter !== null || kind !== 'all' || query !== ''

  const clearFilters = () => {
    setStateFilter(null)
    setKind('all')
    setQuery('')
  }

  useCommand({
    id: 'dd.checkAll',
    label: 'Check all items',
    group: 'Items',
    keys: 'Ctrl+Enter',
    icon: <Icon name="refresh" />,
    run: () => notify('All items are checked.'),
  })
  useCommand({
    id: 'dd.search',
    label: 'Search in this view',
    group: 'Views',
    keys: 'Ctrl+F',
    icon: <Icon name="search" />,
    run: () => searchRef.current?.focus(),
  })
  useCommand({
    id: 'dd.newItem',
    label: 'New item',
    group: 'Items',
    icon: <Icon name="plus" />,
    run: () => setView('new'),
  })

  const addDraft = () => {
    const title = draft.title.trim()
    if (!title) return
    const next: DemoItem = {
      id: `item-${items.length + 1}`,
      title,
      about: draft.about.trim() || 'Added in the live Dreamdiver preview',
      state: draft.state,
      size: '0 MB',
      schedule: draft.daily ? 'Every day' : 'On demand',
    }
    setItems((prev) => [next, ...prev])
    setChosenId(next.id)
    setDraft({ title: '', about: '', state: 'running', daily: true })
    setView('items')
    notify(`«${title}» is in the list.`)
  }

  const placeId = view === 'notices' ? 'notices' : view === 'overview' ? 'overview' : 'items'
  const shellTarget = useDirectionFrame
    ? { direction: 'dreamdiver' as const }
    : { frame: directionFrame('dreamdiver') }

  return (
    <>
      <DirectionShell
        {...shellTarget}
        brand="Imago demo"
        places={PLACES}
        place={placeId}
        onPlaceChange={(id) => setView(id as ViewId)}
        desktop={desktop}
        windowControls={desktop ? <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} /> : undefined}
        tools={
          <>
            <ToolbarButton label="UI Studio" icon={<Icon name="colors" />} variant="quiet" onClick={() => notify('UI Studio opened.')} />
            <ToolbarButton
              label={scheme === 'dark' ? 'Switch to light' : 'Switch to dark'}
              icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
              variant="quiet"
              onClick={onToggleScheme}
            />
            <ToolbarButton
              label="Commands"
              icon={<Icon name="search" />}
              shortcut={formatKeys('Ctrl+K')}
              variant="quiet"
              onClick={() => palette.setOpen(true)}
            >
              Commands
            </ToolbarButton>
          </>
        }
        status={
          <>
            <Badge tone="success">Ready</Badge>
            <Spacer />
            <Text>Window</Text>
          </>
        }
        sidebarHeader={
          <SidebarRow>
            States <Count value={STATES.length} label="states" />
          </SidebarRow>
        }
        sidebarExtraLabel="States"
        sidebarExtra={
          <>
            <SidebarGroup>
              <NavItem
                icon={<Icon name="all" />}
                current={view === 'items' && stateFilter === null}
                onClick={() => {
                  setStateFilter(null)
                  setView('items')
                }}
              >
                All
              </NavItem>
              {STATES.map((s) => (
                <NavItem
                  key={s.id}
                  icon={<Icon name={s.icon} />}
                  current={view === 'items' && stateFilter === s.id}
                  end={<Count value={items.filter((i) => i.state === s.id).length} label="items" reserve />}
                  onClick={() => {
                    setStateFilter(s.id)
                    setView('items')
                  }}
                >
                  {s.label}
                </NavItem>
              ))}
            </SidebarGroup>
            <Separator />
            <SidebarGroup>
              <NavItem icon={<Icon name="colors" />} onClick={() => notify('UI Studio opened.')}>
                UI Studio
              </NavItem>
            </SidebarGroup>
          </>
        }
        inspector={
          view === 'items' ? (
            <Inspector
              title={chosen?.title ?? 'Item'}
              open={chosen !== null}
              onOpenChange={(open) => {
                if (!open) setChosenId(null)
              }}
              footer={
                chosen ? (
                  <Button variant="outline" onClick={() => notify(`«${chosen.title}» is being checked.`)}>
                    <Icon name="refresh" />
                    Check
                  </Button>
                ) : undefined
              }
            >
              {chosen ? (
                <Column gap="lg">
                  <Cluster>
                    <StateBadge state={chosen.state} />
                  </Cluster>
                  <Text as="p">{chosen.about}</Text>
                  <DescriptionList
                    items={[
                      { name: 'Size', value: chosen.size },
                      { name: 'Id', value: chosen.id, code: true },
                      { name: 'Check schedule', value: chosen.schedule },
                    ]}
                  />
                </Column>
              ) : null}
            </Inspector>
          ) : undefined
        }
        actions={
          view === 'items' || view === 'overview' ? (
            <>
              <Button variant="outline" command="dd.checkAll">
                <Icon name="refresh" />
                Check all
              </Button>
              <Button command="dd.newItem">
                <Icon name="plus" />
                New item
              </Button>
            </>
          ) : view === 'new' ? (
            <>
              <Button variant="outline" onClick={() => setView('items')}>
                Cancel
              </Button>
              <Button onClick={addDraft}>Add the item</Button>
            </>
          ) : undefined
        }
        footer={
          <>
            <Spacer />
            <KeyHints
              ids={[
                'dd.checkAll',
                'dd.search',
                { keys: 'F6', label: 'Next region' },
              ]}
            />
          </>
        }
        overlays={<CommandPalette />}
      >
        {view === 'items' ? (
          <Panel
            title="Items"
            hideHeader={!desktop}
            subtitle={shown.length === 1 ? '1 result' : `${shown.length} results`}
            tools={
              <>
                <Column fill={desktop} width={desktop ? undefined : 'page'}>
                  <SearchField
                    ref={searchRef}
                    aria-label="Search the items"
                    placeholder="Search the items"
                    value={query}
                    onValueChange={setQuery}
                  />
                </Column>
                <ToggleGroup aria-label="Which items" value={kind} onValueChange={(v) => setKind(v as Kind)}>
                  <ToggleGroupItem value="all">All</ToggleGroupItem>
                  <ToggleGroupItem value="open">Open</ToggleGroupItem>
                  <ToggleGroupItem value="caution">Caution</ToggleGroupItem>
                </ToggleGroup>
              </>
            }
          >
            {shown.length === 0 ? (
              <Empty
                fill
                title={hasFilters ? 'No matching items' : 'No items yet'}
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <Column pad="md">
                <ItemList aria-label="Items">
                  {shown.map((item) => (
                    <ItemRow
                      key={item.id}
                      title={item.title}
                      description={item.about}
                      meta={item.size}
                      end={<StateBadge state={item.state} />}
                      current={item.id === chosen?.id}
                      onClick={() => setChosenId(item.id)}
                    />
                  ))}
                </ItemList>
              </Column>
            )}
          </Panel>
        ) : view === 'overview' ? (
          <Page>
            <Column gap="md">
              <div className={desktop ? 'grid grid-cols-4 gap-3' : 'grid grid-cols-2 gap-2.5'}>
                <Card pad="md" gap="xs">
                  <Text variant="note">Indexed items</Text>
                  <Heading size="page" level={2}>{items.length}</Heading>
                  <Text variant="caption">13.0 GB total</Text>
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">Running jobs</Text>
                  <Heading size="page" level={2}>{items.filter((i) => i.state === 'running').length}</Heading>
                  <Sparkline values={QUEUE_TREND} label="Queue" tone="accent" height={24} />
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">Needs attention</Text>
                  <Heading size="page" level={2}>{items.filter((i) => i.state === 'late' || i.state === 'failed').length}</Heading>
                  <Text variant="caption">1 late · 1 failed</Text>
                </Card>
                <Card pad="md" gap="xs">
                  <Text variant="note">Healthy</Text>
                  <Heading size="page" level={2}>{items.filter((i) => i.state === 'done').length}</Heading>
                  <Badge tone="success">Ready</Badge>
                </Card>
              </div>
              <div className={desktop ? 'grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3' : 'flex flex-col gap-3'}>
                <Card title="Cache verified per day (GB)" end={<Badge variant="secondary">Last 7 days</Badge>}>
                  <BarChart
                    aria-label="Verified cache per day"
                    data={SUITE_THROUGHPUT}
                    xKey="day"
                    series={[{ key: 'gb', label: 'GB' }]}
                    height={desktop ? 210 : 150}
                    showLegend={false}
                  />
                </Card>
                <Card title="Attention queue" gap="sm">
                  <ItemList aria-label="Attention queue" divided flush>
                    {items.filter((i) => i.state !== 'done').slice(0, 4).map((item) => (
                      <ItemRow
                        key={item.id}
                        title={item.title}
                        description={item.size}
                        end={<StateBadge state={item.state} />}
                        onClick={() => { setChosenId(item.id); setView('items') }}
                      />
                    ))}
                  </ItemList>
                </Card>
              </div>
              <div className={desktop ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-3'}>
                <Card title="Storage footprint" end={<Text variant="note" numeric>13.0 GB</Text>} gap="sm">
                  <DescriptionList
                    items={[
                      { name: 'Spectral model pack', value: '6.80 GB' },
                      { name: 'Aurora atlas cache', value: '2.40 GB' },
                      { name: 'Night survey renders', value: '1.12 GB' },
                    ]}
                  />
                </Card>
                <Card title="Recent verifications" end={<Badge tone="success">All signed</Badge>} gap="sm">
                  <DescriptionList
                    items={[
                      { name: 'Ephemeris index', value: 'Every day · OK' },
                      { name: 'Archive thumbnails', value: 'Every day · OK' },
                      { name: 'Calibration snapshots', value: 'Weekly · OK' },
                    ]}
                  />
                </Card>
              </div>
            </Column>
          </Page>
        ) : view === 'new' ? (
          <Panel title="New item">
            <Column gap="lg" pad="lg" width="prose">
              <FormField label="Name" required>
                <Input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Observation index" />
              </FormField>
              <FormField label="What it is" help="A sentence for the list.">
                <Textarea value={draft.about} onChange={(e) => setDraft((d) => ({ ...d, about: e.target.value }))} />
              </FormField>
              <FormField label="State">
                <Select
                  value={draft.state}
                  onValueChange={(v) => setDraft((d) => ({ ...d, state: v as State }))}
                  options={STATES.map((s) => ({ value: s.id, label: s.label }))}
                />
              </FormField>
              <SettingRow
                label="Check it every day"
                description="Runs automatically when the window is open."
                control={<Switch aria-label="Check it every day" checked={draft.daily} onCheckedChange={(daily) => setDraft((d) => ({ ...d, daily }))} />}
              />
            </Column>
          </Panel>
        ) : (
          <Panel title="Notices" hideHeader={!desktop}>
            <Column gap="lg" pad="lg" width="prose">
              <Text as="p">A notice goes by itself. An error stays until it is closed. Status badges follow the suite palette.</Text>
              <Cluster>
                <Button variant="outline" onClick={() => notify('The item is saved.')}>A notice</Button>
                <Button variant="outline" onClick={() => notify('The server did not answer.', 'error')}>An error</Button>
              </Cluster>
              <Cluster>
                {STATES.map((s) => <StateBadge key={s.id} state={s.id} />)}
                <Badge variant="secondary">Neutral</Badge>
              </Cluster>
            </Column>
          </Panel>
        )}
      </DirectionShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} />
    </>
  )
}

export function DreamdiverDemo(props: DreamdiverDemoProps) {
  return (
    <WordsProvider words={DEFAULT_WORDS} locale="en-US">
      <CommandsProvider>
        <DreamdiverDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
