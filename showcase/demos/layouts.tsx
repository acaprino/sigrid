// Live demos for @acaprino/sigrid/layout (AppShell patterns, sidebars, toolbars, document tabs, panes).
import * as React from 'react'
import {
  BASE_THEME, FRAME_PRESETS, PortalContainerProvider, THEME_PRESETS,
  applyDensity, applyTheme, applyThemePreset, cn, densityVariables, frameById, isFrameId, isThemePresetId, themePresetById, themePresetTone, themeSpec, themeVariables, useWords,
  type FrameId, type ThemePresetId, type ThemeScheme,
} from '../../src/index'
import { readThemePresetId } from '../../src/theme-presets'
import {
  Badge, Button, Card as SampleCard, Cluster, Column, Count, Dot, DropdownMenu,
  DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger, Heading,
  Icon, Input, Loading, Select, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
  Skeleton, Switch, Text, ToggleGroup, ToggleGroupItem,
  type SelectOption, type SheetWidth,
} from '../../src/primitives'
import { DescriptionList, Disclosure, FieldGroup, FieldRow, FormField, ItemList, ItemRow, SaveStatus } from '../../src/components'
import {
  AppShell, AppShellContext, BottomTab, BottomTabs, ContentSplit, CoverLayout, DocumentTab, DocumentTabs, DrawerButton,
  FrameShell, Inspector, MultiPane, NavItem, NavList, Panel, Places, Sidebar, SidebarGroup, SidebarRow, SplitPane, StatusBar, StatusCell, TitleBar,
  Toolbar, ToolbarBrand, ToolbarButton, ToolbarGroup, ToolbarSearch, ToolbarSeparator,
  ToolbarSpacer, ToolbarTab, ToolbarTabs, ToolbarTitle, WindowControls, WorkspaceSwitcher, type FramePlace,
} from '../../src/layout'
import { CommandPalette, useCommandKey, type SchemeChoice } from '../../src/assemblies'
import { VirtualList } from '../../src/virtual'
import { FOCUS_RING_INSET } from '../../src/lib/focus'
import { PreviewIcons } from '../preview-icons'
import { AccountMenu } from '../nav-components'
import { ChoiceGallery, Code, Row, Section, See, Step } from '../parts'
import { APP_PATTERNS, AppPatternFrame, AppPatternMiniPreview, type AppPatternId, type AppPatternMeta } from '../app-patterns'
import { touchDensity } from '../phone'
import { SAMPLE_PICTURE, useSampleTaskRows } from './shared'


const FRAME_META: Readonly<Record<FrameId, { label: string; description: string }>> = {
  workbench: { label: 'Workbench', description: 'Line · full-height rail and collection beside document tabs' },
  workspace: { label: 'Workspace', description: 'Line · menu + sidebar + inset search' },
  suite: { label: 'Suite', description: 'Sheet · top bar tabs + status' },
  workstation: { label: 'Workstation', description: 'Sheet · low menu + tabs + status' },
  hud: { label: 'HUD', description: 'Line · icon rail + telemetry status' },
  feed: { label: 'Feed', description: 'Line · frameless sidebar' },
  spaces: { label: 'Spaces', description: 'Line · icon rail + docked sidebar' },
  focus: { label: 'Focus', description: 'Line · drawer + centered page' },
  reading: { label: 'Reading', description: 'Line · sidebar + prose measure' },
  canvas: { label: 'Canvas', description: 'Application menu and bottom dock' },
  studio: { label: 'Studio', description: 'Sheet with a place switcher and inset search' },
  sections: { label: 'Sections', description: 'Scrollable index with descriptions' },
  scoreboard: { label: 'Scoreboard', description: 'Line · labelled keys + quiet ground' },
}

const AMBIENT_SAMPLE_ROWS = [
  { id: 'offers', title: 'Compare the electricity offers', project: 'Electricity contract', when: 'Today', note: 'Fixed vs market plan before Friday.' },
  { id: 'kitchen', title: 'Send the kitchen measurements', project: 'Kitchen renovation', when: 'Today', note: 'Include wall units and worktop.' },
  { id: 'transit', title: 'Renew the transit pass', project: 'Personal', when: 'Fri', note: 'Keep the transit card to hand.' },
  { id: 'report', title: 'Draft the quarterly report', project: 'Quarterly report', when: 'Mon', note: 'Check the second chart before sending.' },
] as const

const AMBIENT_SAMPLE_PROJECTS = [
  // design-check-ignore-next-line color-value: demo project dot colour is user data
  { id: 'project:kitchen', label: 'Kitchen renovation', color: '#297abc' },
  // design-check-ignore-next-line color-value: demo project dot colour is user data
  { id: 'project:report', label: 'Quarterly report', color: '#2f9e6e' },
] as const

/** Miniature anticipatory frame schematic rendered inside every option of the FrameShell picker. */
function FrameMiniPreview({ frameId, scheme, vars }: { frameId: FrameId; scheme: ThemeScheme; vars: Record<string, string> }) {
  const frame = frameById(frameId)
  const isSheet = frame.shell === 'sheet'
  return (
    <div
      data-scheme={scheme}
      style={vars as React.CSSProperties}
      className={cn(
        'flex h-16 w-full flex-col overflow-hidden rounded-md text-ink outline-1 -outline-offset-1 outline-(--image-outline)',
        isSheet ? 'bg-sidebar-paper' : 'bg-paper',
      )}
    >
      {/* Top bar / unified row */}
      {frame.top !== 'none' && frame.top !== 'inset' ? (
        <div className={cn('flex h-3.5 shrink-0 items-center gap-1 px-2', !isSheet && 'border-b border-line')}>
          {frame.nav === 'drawer' || frame.top === 'app-menu' ? <span className="size-1.5 rounded-sm bg-ink/35" /> : null}
          <span className="size-2 rounded-sm bg-primary" />
          {frame.nav === 'switcher' ? (
            <span className="flex items-center gap-1 rounded-sm bg-selected px-1 py-0.5"><span className="h-1 w-3 bg-selected-ink" /><Icon name="chevronDown" className="size-1.5" /></span>
          ) : frame.nav === 'tabs' ? (
            <div className="flex items-center gap-1 ps-1">
              <span className="h-1 w-4 rounded-sm bg-accent-mark" />
              <span className="h-1 w-3 rounded-sm bg-ink/25" />
              <span className="h-1 w-3 rounded-sm bg-ink/20" />
            </div>
          ) : frame.top === 'unified' ? (
            <span className="ms-4 h-2.5 w-8 self-end rounded-t-sm border-x border-t border-line bg-paper" />
          ) : null}
          <span className="ms-auto h-1.5 w-3 rounded-sm bg-ink/20" />
        </div>
      ) : null}
      {frame.nav === 'strip' && <div className="flex shrink-0 gap-1 border-b border-line px-1 py-0.5"><span className="h-2 flex-1 rounded-sm bg-selected" /><span className="flex-1 rounded-sm bg-paper-2" /><span className="flex-1 rounded-sm bg-paper-2" /></div>}
      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {frame.nav === 'sidebar' ? (
          <div className={cn('flex w-7 shrink-0 flex-col gap-1 bg-sidebar-paper p-1', !isSheet && 'border-e border-line')}>
            <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
            <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/30" />
            <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : frame.nav === 'rail-sidebar' ? (
          <div className={cn('flex shrink-0 bg-sidebar-paper', !isSheet && 'border-e border-line')}>
            <div className="flex w-3 shrink-0 flex-col items-center gap-1 border-e border-sidebar-ink/12 py-1">
              <span className="size-1.5 rounded-sm bg-primary" />
              <span className="size-1.5 rounded-sm bg-sidebar-selected-accent" />
              <span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
            </div>
            <div className="flex w-6 shrink-0 flex-col gap-1 p-1">
              <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
              <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/30" />
              <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
            </div>
          </div>
        ) : frame.nav === 'rail' ? (
          <div className="flex w-3.5 shrink-0 flex-col items-center gap-1 border-e border-line bg-sidebar-paper py-1">
            <span className="size-1.5 rounded-sm bg-sidebar-selected-accent" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/30" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : null}
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col',
            isSheet && 'border-t border-line bg-paper',
            isSheet && (frame.nav === 'sidebar' || frame.nav === 'rail-sidebar') && 'border-s rounded-ss-sm',
            frame.ground === 'quiet' && 'bg-paper-2',
          )}
        >
          {frame.top === 'inset' && (
            <div className="flex h-3.5 items-center gap-1 border-b border-line bg-paper-2 px-1">
              <span className="h-2 w-5 rounded-sm bg-ink/10" /><span className="size-1 rounded-full bg-ink/30" />
            </div>
          )}
          {frame.statusBar ? <div className="h-1.5 shrink-0 border-b border-line bg-paper-2/60" /> : null}
          <div className={cn('flex min-h-0 flex-1 items-stretch gap-1 p-2', frame.measure !== 'full' && 'justify-center')}>
            {frame.id === 'hud' ? (
              <>
                <span className="w-1/3 rounded-sm border border-line bg-paper" />
                <span className="flex-1 rounded-sm border border-line bg-paper" />
                <span className="w-5 border-s border-line bg-paper-2/50" />
              </>
            ) : frame.id === 'workstation' ? (
              <div className="grid flex-1 grid-cols-2 grid-rows-2 gap-0.5">
                <span className="rounded-sm border border-line bg-paper" />
                <span className="rounded-sm border border-line bg-paper" />
                <span className="rounded-sm border border-line bg-paper" />
                <span className="rounded-sm border border-line bg-paper" />
              </div>
            ) : frame.id === 'feed' ? (
              <div className="flex w-3/5 flex-col gap-1">
                <span className="h-3.5 rounded-sm bg-raised shadow-xs" />
                <span className="h-3.5 rounded-sm bg-raised shadow-xs" />
              </div>
            ) : frame.id === 'focus' ? (
              <div className="flex w-3/5 flex-col justify-center gap-1">
                <span className="h-1.5 w-3/4 rounded-sm bg-ink/35" />
                <span className="h-2 w-7 rounded-sm bg-primary" />
              </div>
            ) : frame.id === 'reading' ? (
              <div className="flex w-2/3 flex-col gap-1">
                <span className="h-1.5 w-2/3 rounded-sm bg-ink/40" />
                <span className="h-1 w-full rounded-sm bg-ink/20" />
                <span className="h-1 w-5/6 rounded-sm bg-ink/15" />
              </div>
            ) : frame.id === 'scoreboard' ? (
              <div className="flex w-4/5 items-center gap-2">
                <span className="size-5 shrink-0 rounded-full border-2 border-accent-mark" />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="h-1.5 w-full rounded-sm bg-ink/25" />
                  <span className="h-1 w-2/3 rounded-sm bg-ink/15" />
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-1 flex-col gap-1">
                  <span className="h-2 rounded-sm bg-selected" />
                  <span className="h-1.5 w-4/5 rounded-sm bg-ink/15" />
                </div>
                <span className="w-6 border-s border-line bg-paper" />
              </>
            )}
          </div>
        </div>
      </div>
      {frame.nav === 'dock' && <span className="mx-auto mb-0.5 flex shrink-0 gap-1 rounded-sm border border-line bg-raised p-0.5 shadow-xs"><span className="size-1.5 rounded-sm bg-accent-mark" /><span className="size-1.5 rounded-sm bg-ink/25" /><span className="size-1.5 rounded-sm bg-ink/25" /></span>}
    </div>
  )
}

/** Interactive FrameShell showcase: pick any structural `FrameId` preset independently of visual `ThemePreset`. */
export function ThemeShellSample({ animated, scheme }: { animated: boolean; scheme: ThemeScheme }) {
  const [frameId, setFrameId] = React.useState<FrameId>(() => {
    const raw = new URLSearchParams(location.search).get('frame')
    return isFrameId(raw) ? raw : 'workspace'
  })
  const [themeChoice, setThemeChoice] = React.useState<'base' | ThemePresetId>(() => {
    const raw = new URLSearchParams(location.search).get('theme')
    return readThemePresetId(raw) ?? 'base'
  })
  const [viewport, setViewport] = React.useState<'1440' | '390'>(() =>
    new URLSearchParams(location.search).get('width') === '390' ? '390' : '1440',
  )
  const [place, setPlace] = React.useState<string>('today')
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [selectedId, setSelectedId] = React.useState<string>(AMBIENT_SAMPLE_ROWS[0].id)
  const [notes, setNotes] = React.useState<Record<string, string>>({})
  const [detailsOpen, setDetailsOpen] = React.useState(() => viewport === '1440')
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)

  const selectViewport = (next: '1440' | '390') => {
    setViewport(next)
    setDetailsOpen(next === '1440')
  }

  const frame = frameById(frameId)
  const phone = viewport === '390'

  const activeVars = React.useMemo(() => {
    if (themeChoice === 'base') return themeVariables({ theme: BASE_THEME, scheme })
    const def = themePresetById(themeChoice)
    return themeVariables({ theme: themeSpec(def), scheme, tone: themePresetTone(def) })
  }, [themeChoice, scheme])

  const themeOptions = React.useMemo<readonly SelectOption[]>(
    () => [
      { value: 'base', label: 'Base', description: 'Neutral gray / anthracite' },
      ...THEME_PRESETS.map((t) => ({ value: t.id, label: t.label })),
    ],
    [],
  )

  React.useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    if (themeChoice === 'base') {
      applyThemePreset(el, null)
      applyTheme(el, { theme: BASE_THEME, scheme })
      const touch = phone ? touchDensity('normal') : null
      if (touch) {
        for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
        el.setAttribute('data-density', touch.id)
      } else {
        applyDensity(el, 'normal')
      }
      return
    }
    const def = themePresetById(themeChoice)
    applyThemePreset(el, themeChoice, { scheme })
    if (phone) {
      const touch = touchDensity(def.density)
      for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
      el.setAttribute('data-density', touch.id)
    }
  }, [themeChoice, scheme, phone])

  const places: readonly FramePlace[] = [
    { id: 'today', label: 'Today', icon: 'now', count: 2, countLabel: 'due today', description: frame.nav === 'strip' && !phone ? 'Due today' : '2 tasks due today' },
    { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 3, countLabel: 'items', description: frame.nav === 'strip' && !phone ? 'Waiting for review' : '3 items waiting', ground: 'paper' },
    { id: 'projects', label: 'Projects', icon: 'folder', description: '2 active projects', ground: 'paper' },
    { id: 'activity', label: 'Activity', icon: 'activity', description: 'Live split log', measure: 'full', ground: 'paper' },
  ]

  const selected = AMBIENT_SAMPLE_ROWS.find((row) => row.id === selectedId) ?? AMBIENT_SAMPLE_ROWS[0]
  const activeProject = AMBIENT_SAMPLE_PROJECTS.find((item) => item.id === place)
  const activeTitle = activeProject?.label ?? places.find((item) => item.id === place)?.label ?? 'Today'

  const openDetails = (id: string) => {
    setSelectedId(id)
    setDetailsOpen(true)
  }

  const rows = frame.searchBar === 'inset' && !phone
    ? AMBIENT_SAMPLE_ROWS.filter((row) => [row.title, row.project].some((text) => text.toLowerCase().includes(query.trim().toLowerCase())))
    : AMBIENT_SAMPLE_ROWS
  const body =
    !rows.length ? <Column pad="lg"><Text role="status">No matching tasks</Text><Button variant="outline" onClick={() => setQuery('')}>Clear search</Button></Column> :
    place === 'activity' ? (
      <SplitPane
        startLabel="Recent events"
        endLabel="Event detail"
        label="Resize event list"
        defaultSize={280}
        start={
          <Panel title="Events" subtitle={`${rows.length}`}>
            <ItemList aria-label="Events">
              {rows.map((row) => (
                <ItemRow key={row.id} title={row.title} description={row.project} meta={row.when} current={row.id === selected.id} onClick={() => setSelectedId(row.id)} />
              ))}
            </ItemList>
          </Panel>
        }
      >
        <Panel title={selected.title} subtitle={selected.project}>
          <Column gap="md" pad="lg">
            <FormField label="Note">
                        <Input value={notes[selected.id] ?? selected.note} onChange={(event) => setNotes({ ...notes, [selected.id]: event.target.value })} />
                      </FormField>
            <Text mono>place.measure = &quot;full&quot; · place.ground = &quot;paper&quot;</Text>
          </Column>
        </Panel>
      </SplitPane>
    ) : place === 'today' && frame.ground === 'quiet' ? (
      <Column gap="md" pad="lg">
        {phone ? null : <Heading size="page" level={3}>Today</Heading>}
        {rows.map((row) => (
          <SampleCard
            key={row.id}
            title={row.title}
            description={`${row.project} · ${row.note}`}
            end={<Badge variant="secondary">{row.when}</Badge>}
            onClick={() => openDetails(row.id)}
          />
        ))}
      </Column>
    ) : (
      <Column gap="lg" pad="lg">
        {phone ? null : <Heading size="page" level={3}>{activeTitle}</Heading>}
        <ItemList aria-label={activeTitle} flush divided>
          {rows.filter((row) => !activeProject || row.project === activeProject.label).map((row) => (
            <ItemRow
              key={row.id}
              title={row.title}
              description={row.project}
              meta={row.when}
              current={row.id === selected.id}
              onClick={() => openDetails(row.id)}
            />
          ))}
        </ItemList>
      </Column>
    )

  return (
    <Section
      id="theme-shell"
      title="FrameShell"
      note="Give FrameShell your brand, places, tools, status, inspector and content once with a named `frame` preset (or custom `FrameDef`), completely decoupled from your app's visual `ThemePreset`. Individual places can override measure and ground (see Activity at full width), and narrow frames (390px) always converge to PageHead + BottomTabs (or Drawer for six or more places)."
    >
      <Step n={1} title="Choose a structural frame" hint="Layout topology is independent of visual theme.">
        <ChoiceGallery<FrameId>
          label="Choose a structural frame"
          value={frameId}
          onValueChange={setFrameId}
          options={FRAME_PRESETS.map((preset) => ({
            value: preset.id,
            label: FRAME_META[preset.id].label,
            description: FRAME_META[preset.id].description,
            preview: <FrameMiniPreview frameId={preset.id} scheme={scheme} vars={activeVars} />,
          }))}
        />
      </Step>
      <Step n={2} title="Dress with any theme and width" hint="Base gray/anthracite or any Theme preset — src/App.tsx never changes.">
        <Cluster gap="sm" align="center" wrap>
          <Select
            size="sm"
            aria-label="Preview stage theme"
            options={themeOptions}
            value={themeChoice}
            animated={animated}
            onValueChange={(next) => {
              if (next === 'base' || isThemePresetId(next)) setThemeChoice(next)
            }}
          />
          <ToggleGroup aria-label="Preview viewport width" value={viewport} onValueChange={(v) => v && selectViewport(v as '1440' | '390')} animated={animated}>
            <ToggleGroupItem value="1440">Computer · 1440px</ToggleGroupItem>
            <ToggleGroupItem value="390">Phone · 390px</ToggleGroupItem>
          </ToggleGroup>
        </Cluster>
      </Step>

      <Cluster gap="xs" align="center" wrap>
        <Badge variant="secondary">{frame.id}</Badge>
        <Badge variant="outline">shell: {frame.shell}</Badge>
        <Badge variant="outline">top: {frame.top}</Badge>
        <Badge variant="outline">nav: {frame.nav}</Badge>
        <Badge variant="outline">status: {frame.statusBar ? 'on' : 'off'}</Badge>
        <Badge variant="outline">ground: {frame.ground}</Badge>
        <Badge variant="outline">measure: {frame.measure}</Badge>
      </Cluster>

      <div className="max-w-full overflow-x-auto p-1 pb-6">
        <div
          ref={stageRef}
          data-sample="theme-shell"
          data-frame-preview={frameId}
          data-theme-preview={themeChoice}
          data-viewport={viewport}
          data-touch-text={phone ? '' : undefined}
          style={{ '--app-height': '100%' } as React.CSSProperties}
          className={cn(
            'relative overflow-hidden rounded-lg bg-paper text-ink shadow-lg',
            phone ? 'h-172 w-full max-w-97.5' : 'h-140 w-full min-w-260 max-w-360',
          )}
        >
          <PortalContainerProvider container={layer}>
            <PreviewIcons id={themeChoice === 'base' ? 'dreamdiver' : themePresetById(themeChoice).iconPack}>
              <FrameShell
                frame={frameId}
                tabs={frame.top === 'inset' ? (
                  <DocumentTabs value={selected.id} onValueChange={setSelectedId} overflow="shade">
                    {AMBIENT_SAMPLE_ROWS.map((row) => (
                      <DocumentTab key={row.id} value={row.id} icon={<Icon name="file" />}>{row.title}</DocumentTab>
                    ))}
                  </DocumentTabs>
                ) : undefined}
                brand={frame.nav === 'rail-sidebar' ? { name: 'Workspace', mark: <Icon name="layers" /> } : 'Workspace'}
                search={frame.searchBar === 'inset' ? { label: 'Search tasks', value: query, onValueChange: setQuery } : undefined}
                sidebarSearch={frame.nav === 'rail-sidebar' || frame.nav === 'sidebar' ? 'adaptive' : false}
                menusLabel="Workspace menu"
                menus={[
                  { id: 'go', label: 'Go to', icon: 'folder', items: places.map((item) => <DropdownMenuItem key={item.id} onSelect={() => setPlace(item.id)}>{item.label}</DropdownMenuItem>) },
                  { id: 'view', label: 'View', icon: 'layout', items: <DropdownMenuItem onSelect={() => setDetailsOpen(!detailsOpen)}>{detailsOpen ? 'Hide details' : 'Show details'}</DropdownMenuItem> },
                ]}
                places={places}
                place={place}
                onPlaceChange={setPlace}
                drawerOpen={drawerOpen}
                onDrawerOpenChange={setDrawerOpen}
                sidebarExtraLabel="Workspace projects"
                sidebarExtra={
                  <SidebarGroup label="Projects" icon={<Icon name="folder" />} collapsible rail="menu">
                    {AMBIENT_SAMPLE_PROJECTS.map((item) => (
                      <NavItem key={item.id} current={place === item.id} icon={<Dot color={item.color} />} onClick={() => { setPlace(item.id); setDrawerOpen(false) }}>
                        {item.label}
                      </NavItem>
                    ))}
                  </SidebarGroup>
                }
                tools={
                  <>
                    <ToolbarButton label="Toggle details" icon={<Icon name="info" />} pressed={detailsOpen} onClick={() => setDetailsOpen((open) => !open)} animated={animated}>
                      Details
                    </ToolbarButton>
                    <ToolbarButton label="New item" variant="outline" icon={<Icon name="plus" />} onClick={() => openDetails(AMBIENT_SAMPLE_ROWS[0].id)} animated={animated}>
                      New
                    </ToolbarButton>
                  </>
                }
                status={
                  <StatusBar>
                    <StatusCell>Synced 2 min ago</StatusCell>
                    <StatusCell mono>4 tasks · 2 due</StatusCell>
                    <StatusCell end tone="success">Online</StatusCell>
                  </StatusBar>
                }
                inspector={
                  <Inspector title="Details" open={detailsOpen} onOpenChange={setDetailsOpen} defaultWidth={260} animated={animated}>
                    <Column gap="sm">
                      <Text variant="strong">{selected.title}</Text>
                      <Text variant="note">{selected.project} · {selected.when}</Text>
                      <Text variant="soft">{selected.note}</Text>
                    </Column>
                  </Inspector>
                }
                pageHead={{
                  level: 2,
                  title: activeTitle,
                  end: (
                    <Button variant="ghost" size="icon-sm" aria-label="Show details" onClick={() => setDetailsOpen(true)}>
                      <Icon name="info" />
                    </Button>
                  ),
                }}
                animated={animated}
              >
                {body}
              </FrameShell>
            </PreviewIcons>
          </PortalContainerProvider>
          <div ref={setLayer} data-host-layer="" className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </div>
      </div>
    </Section>
  )
}

const SAMPLE_WORKSPACES = [
  { id: 'studio', label: 'Studio Venti', icon: <Icon name="layers" /> },
  { id: 'personal', label: 'Personal', icon: <Icon name="account" /> },
]
type ReportDraft = { name: string; format: string; charts: boolean; notes: boolean }

/** Drafts and the current report belong to the space, independent of how the navigation is laid out. */
export function SidebarSample({ animated }: { animated: boolean }) {
  const [space, setSpace] = React.useState('studio')
  const [places, setPlaces] = React.useState<Record<string, string>>({ studio: 'Report 23', personal: 'Report 1' })
  const place = places[space] ?? 'All reports'
  const setPlace = (name: string) => setPlaces({ ...places, [space]: name })
  const [collapsed, setCollapsed] = React.useState(false)
  const [headCollapsed, setHeadCollapsed] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [headOpen, setHeadOpen] = React.useState(false)
  const [drafts, setDrafts] = React.useState<Record<string, ReportDraft>>({})
  const [saved, setSaved] = React.useState<Record<string, ReportDraft>>({})
  const id = space + '/' + place
  const draft = drafts[id] ?? saved[id] ?? { name: place, format: 'PDF', charts: true, notes: false }
  const edit = (patch: Partial<ReportDraft>) => setDrafts({ ...drafts, [id]: { ...draft, ...patch } })
  const save = () => {
    setSaved({ ...saved, [id]: draft })
    const next = { ...drafts }
    delete next[id]
    setDrafts(next)
  }
  const reports = Array.from({ length: space === 'studio' ? 33 : 5 }, (_, i) => 'Report ' + (i + 1))
  const pending = reports.filter(name => drafts[space + '/' + name])
  const [pins, setPins] = React.useState<Record<string, boolean>>({ 'studio/Report 23': true, 'studio/Report 8': true })
  const pinned = reports.filter(name => pins[space + '/' + name])
  const list = place === 'Drafts' ? pending : place === 'Pinned' ? pinned : reports
  const pin = (name: string) => {
    const key = space + '/' + name
    return (
      <Button variant="ghost" size="icon-sm" aria-label={'Pin ' + name} aria-pressed={!!pins[key]}
        onClick={() => setPins({ ...pins, [key]: !pins[key] })}>
        <Icon name="pin" />
      </Button>
    )
  }
  const content = [draft.charts && 'Charts', draft.notes && 'Notes'].filter(Boolean).join(', ') || 'Text only'
  const workspace = <WorkspaceSwitcher aria-label="Workspace" workspaces={SAMPLE_WORKSPACES} value={space} onValueChange={setSpace} animated={animated} />
  const row = (id: string, icon: React.ComponentProps<typeof Icon>['name'], label: string, count?: number) => (
    <NavItem key={id} railIndicator current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />} end={count === undefined ? undefined : <Count value={count} label={(n) => (n === 1 ? 'item' : 'items')} reserve />}>
      {label}
    </NavItem>
  )
  return (
    <Section id="sidebar" title="Sidebar" note="Close Reports to keep the current title in the heading. Collapse the sidebar to search the collection from one folder. Edit a report, switch workspaces and come back to the same draft. Saves last for this demo session.">
      <Row label="in an app">
        <div data-sample="sidebar" className="flex h-112 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar
            aria-label="Sample app"
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
            open={open}
            onOpenChange={setOpen}
            toggle="head-start"
            search="adaptive"
            animated={animated}
            header={workspace}
            railHeader={workspace}
            footer={
              <>
                {pending.length > 0 && (
                  <SidebarRow leading={<Icon name="file" />} end={<Count value={pending.length} label="drafts" />}
                    rail={<Button variant="ghost" size="icon-sm" aria-label="Open drafts" onClick={() => setPlace('Drafts')}><Icon name="file" /></Button>}>
                    <Button variant="ghost" size="sm" onClick={() => { setPlace('Drafts'); setOpen(false) }}>Drafts</Button>
                  </SidebarRow>
                )}
                <AccountMenu name="Ada Lovelace" handle="ada" email="ada.lovelace@analytical-engine.example" animated={animated} />
              </>
            }
          >
            <SidebarGroup>
              {row('All reports', 'all', 'All reports', reports.length)}
              {row('Pinned', 'pin', 'Pinned', pinned.length)}
            </SidebarGroup>
            <SidebarGroup label="Reports" icon={<Icon name="folder" />} collapsible rail="menu" defaultOpen={false}>
              {reports.map(name => (
                <NavItem key={name} current={place === name} icon={<Icon name="file" />} onClick={() => setPlace(name)}
                  contextualActions actions={pin(name)}>{name}</NavItem>
              ))}
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            <Button variant="outline" size="sm" className="self-start md:hidden" data-sample="sidebar-open" onClick={() => setOpen(true)}>
              Menu
            </Button>
            <div className="flex items-center justify-between gap-2">
              <Heading level={3} size="page">{place}</Heading>
              {reports.includes(place) ? pin(place) : null}
            </div>
            {reports.includes(place) ? (
              <>
                <FormField label="File name" error={draft.name.trim() ? undefined : 'Enter a file name'}>
                  <Input value={draft.name} onChange={event => edit({ name: event.target.value })} />
                </FormField>
                <ToggleGroup aria-label="Export format" value={draft.format} onValueChange={format => format && edit({ format })} animated={animated}>
                  <ToggleGroupItem value="PDF">PDF</ToggleGroupItem>
                  <ToggleGroupItem value="HTML">HTML</ToggleGroupItem>
                </ToggleGroup>
                <FieldGroup label="Content" variant="quiet" collapsible summary={content}>
                  <FieldRow label="Charts"><Switch checked={draft.charts} onCheckedChange={charts => edit({ charts })} /></FieldRow>
                  <FieldRow label="Notes"><Switch checked={draft.notes} onCheckedChange={notes => edit({ notes })} /></FieldRow>
                </FieldGroup>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <SaveStatus state={drafts[id] ? 'unsaved' : 'saved'} />
                  <Button disabled={!drafts[id] || !draft.name.trim()} onClick={save}>Save</Button>
                </div>
              </>
            ) : list.length ? (
              <ItemList aria-label={place} divided>
                {list.map(name => (
                  <ItemRow key={name} title={name} onClick={() => setPlace(name)} contextualActions actions={pin(name)} />
                ))}
              </ItemList>
            ) : (
              <Text variant="soft">Pin a report to keep it here.</Text>
            )}
          </div>
        </div>
      </Row>
      <Row label="the button at the head">
        <div data-sample="sidebar-head" className="flex h-64 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar
            aria-label="Sample list"
            toggle="head"
            collapsed={headCollapsed}
            onCollapsedChange={setHeadCollapsed}
            collapseOnBlur
            open={headOpen}
            onOpenChange={setHeadOpen}
            animated={animated}
            header={<SidebarRow end={<Count value={7} label="categories" />}>Categories</SidebarRow>}
          >
            <SidebarGroup>
              {row('all', 'all', 'All', 3)}
              {row('notifications', 'notifications', 'Notifications', 12)}
              {row('settings', 'settings', 'Settings')}
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            {/* Below 860px the sidebar is a drawer, and this button opens it. */}
            <div className="self-start md:hidden">
              <DrawerButton always label="Open the list" onOpen={() => setHeadOpen(true)} animated={animated} />
            </div>
            <p className="text-sm text-ink-soft">The name of the list, its count and the button on one row; on the rail the button alone, at the top.</p>
          </div>
        </div>
      </Row>
    </Section>
  )
}

/** The bar of a window in a frame, as a host without a frame of its own would show it, and the same bar on a web page. */
export function Toolbars({ animated }: { animated: boolean }) {
  const [text, setText] = React.useState('')
  const [filter, setFilter] = React.useState(true)
  const [panel, setPanel] = React.useState(false)
  const [maximized, setMaximized] = React.useState(false)
  const [said, setSaid] = React.useState('Nothing pressed yet.')
  const bar = (name: string, field = false) => (
    <Toolbar aria-label={name} wrap={!field} className={field ? undefined : 'py-1'}>
      <ToolbarButton label="Show the sidebar" icon={<Icon name={panel ? 'sidebarClose' : 'sidebarOpen'} />} pressed={panel} onClick={() => setPanel(!panel)} animated={animated} />
      <ToolbarTitle>Inbox</ToolbarTitle>
      <ToolbarSpacer />
      <ToolbarSearch closed={field ? 'field' : 'icon'} label="Search the mail" shortcut="Ctrl K" value={text} onValueChange={setText} animated={animated} />
      <ToolbarGroup aria-label="View">
        <ToolbarButton label="Filter" icon={<Icon name="filter" />} pressed={filter} onClick={() => setFilter(!filter)} animated={animated} />
        <ToolbarButton label="Sort" icon={<Icon name="importExport" />} onClick={() => setSaid('Sort')} animated={animated} />
      </ToolbarGroup>
      <ToolbarSeparator />
      {field ? null : (
        <>
          <ToolbarButton label="Reply" shortcut="R" icon={<Icon name="reply" />} onClick={() => setSaid('Reply')} animated={animated} />
          <ToolbarButton label="Archive" shortcut="E" icon={<Icon name="archive" />} onClick={() => setSaid('Archive')} animated={animated} />
          <ToolbarButton label="Delete" icon={<Icon name="delete" />} disabled animated={animated} />
          <ToolbarButton label="More actions" icon={<Icon name="more" />} onClick={() => setSaid('More actions')} animated={animated} />
        </>
      )}
      <ToolbarButton label="New message" variant="default" icon={<Icon name="plus" />} onClick={() => setSaid('New message')}>
        New
      </ToolbarButton>
    </Toolbar>
  )
  const page = (
    <div className="flex flex-col gap-1 p-4">
      <p className="text-sm text-ink">{said}</p>
      <p className="text-sm text-ink-mute">{text === '' ? 'The magnifier opens the search; Esc closes it, and so does leaving it empty.' : `Searching for «${text}».`}</p>
    </div>
  )
  return (
    <Section id="toolbar" title="Toolbar, TitleBar and WindowControls" note="One Tab stop: the arrows move among the actions. The web example wraps when space is tight. A button that shows an icon alone has its name as a hint, with its key; a switch that is on has the selection tint; one item is the solid action (R3). The search takes no room until its magnifier is pressed, or rests as a quiet field with its key. Under 448px of bar a word beside an icon gives way and the field is its magnifier. In the frame of a window the empty parts of the bar move the window and the three buttons at the end call the app back; on a web page the same bar has neither.">
      <Row label="in a window">
        <div data-sample="title-bar" className="w-full max-w-3xl overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar windowControls={<WindowControls maximized={maximized} onMinimize={() => setSaid('Minimize')} onMaximizeToggle={() => setMaximized(!maximized)} onClose={() => setSaid('Close')} />}>
            {bar('Mail, in a window', true)}
          </TitleBar>
          {page}
        </div>
      </Row>
      <Row label="on a web page">
        <div data-sample="top-bar" className="w-full max-w-3xl overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar>{bar('Mail, on a page')}</TitleBar>
          {page}
        </div>
      </Row>
      <Row label="narrow">
        <div className="w-80 max-w-full overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar>
            <Toolbar aria-label="Mail, narrow">
              <ToolbarTitle>Inbox</ToolbarTitle>
              <ToolbarSpacer />
              <ToolbarSearch label="Search the mail" value={text} onValueChange={setText} animated={animated} />
              <ToolbarButton label="New message" variant="default" icon={<Icon name="plus" />}>
                New
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        </div>
      </Row>
    </Section>
  )
}

/** What each example recommends, in one sentence: the same words as docs/patterns.md. */
const PATTERNS = {
  'list-detail': { name: 'List and detail', advice: 'For things to read and act on (mail, tasks, files). The sidebar says where, the list what, the inspector the details; the views are a row of tabs directly under the bar; Commands (Ctrl K) opens the palette.' },
  page: { name: 'Page', advice: 'For settings and documents. One column of text no wider than 65 characters; each choice is a row with its control at the end; the rest sits under Advanced.' },
  board: { name: 'Board', advice: 'For work that moves through stages. Lanes on the quiet fill, cards raised with the smallest shadow, a data colour as a dot; the views are tabs: in the bar after the app as in Xiox, under the bar, in a bottom bar on a narrow window, or small in the status bar.' },
  focus: { name: 'Focus', advice: 'For one thing at a time. No sidebar and no inspector: what to do, how many are left, and the way out.' },
  documents: { name: 'Documents', advice: 'For several things kept open (notes, files, pages). The sheet frame with one top row (AppShell frame="sheet" top="unified"): the row is the title bar of the window. Over the sidebar, as wide as it, the button that shrinks it to the rail (always in the same place; at 700px the frame forces the rail and the button waits, disabled) and the app; then the open notes (DocumentTabs), which rise from the sheet as one piece with it, room that moves the window, the tools and the buttons of the window. Add notes with the plus until the row scrolls. At 480px there is no drawer: the places are tabs at the foot and the notes take the row.' },
} as const
type CorePatternId = keyof typeof PATTERNS
/** The five common patterns, then the fifteen taken from the example and test apps (`showcase/app-patterns.tsx`). */
type PatternId = CorePatternId | AppPatternId
const isAppPattern = (id: PatternId): id is AppPatternId => id in APP_PATTERNS
const CORE_PATTERN_IDS = Object.keys(PATTERNS) as CorePatternId[]
const APP_PATTERN_IDS = Object.keys(APP_PATTERNS) as AppPatternId[]
const PATTERN_IDS: readonly PatternId[] = [...CORE_PATTERN_IDS, ...APP_PATTERN_IDS]
const patternName = (id: PatternId) => (isAppPattern(id) ? APP_PATTERNS[id].name : PATTERNS[id].name)
const patternUse = (id: PatternId) => (isAppPattern(id) ? APP_PATTERNS[id].use : PATTERN_USE[id])
const patternAdvice = (id: PatternId) => (isAppPattern(id) ? APP_PATTERNS[id].advice : PATTERNS[id].advice)

/** What each pattern is for, in a few words: the line under its name in the gallery. */
const PATTERN_USE: Record<CorePatternId, string> = {
  'list-detail': 'Read and act: mail, tasks, files',
  page: 'Settings and documents',
  board: 'Work that moves through stages',
  focus: 'One thing at a time',
  documents: 'Several things kept open',
}

/** What the frame did at each width, said beside the choice. */
const WIDTH_SAYS: Record<string, string> = {
  '1040': 'At 1040px the sidebar is whole and the inspector is docked.',
  '900': 'At 900px the inspector opens over the content.',
  '700': 'At 700px the sidebar is a rail of icons.',
  '480': 'At 480px the sidebar is a drawer, as on a phone.',
}

/** A small drawing of a pattern's regions, shown inside its option before it is chosen. */
function PatternMiniPreview({ id }: { id: CorePatternId }) {
  const side = (
    <div className="flex w-7 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-2">
      <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
      <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
      <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
    </div>
  )
  return (
    <div className="flex h-16 w-full flex-col overflow-hidden rounded-md bg-paper outline-1 -outline-offset-1 outline-(--image-outline)">
      <div className="flex h-3 shrink-0 items-end gap-1 border-b border-line px-2">
        <span className="mb-0.5 size-1.5 rounded-sm bg-primary" />
        {id === 'documents' ? <span className="ms-3 h-2 w-7 rounded-t-sm border-x border-t border-line bg-raised" /> : null}
        {id === 'board' ? <span className="mb-0.5 ms-1 h-1 w-4 rounded-sm bg-accent-mark" /> : null}
      </div>
      <div className="flex min-h-0 flex-1">
        {id === 'focus' ? null : side}
        {id === 'list-detail' ? (
          <>
            <div className="flex min-w-0 flex-1 flex-col gap-1 p-2">
              <span className="h-2 rounded-sm bg-selected" />
              <span className="h-2 rounded-sm bg-ink/10" />
              <span className="h-2 rounded-sm bg-ink/10" />
            </div>
            <div className="flex w-8 shrink-0 flex-col gap-1 border-s border-line p-2">
              <span className="h-1.5 w-full rounded-sm bg-ink/30" />
              <span className="h-1 w-3/4 rounded-sm bg-ink/15" />
            </div>
          </>
        ) : id === 'board' ? (
          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 p-2">
            <span className="rounded-sm bg-paper-2" />
            <span className="rounded-sm bg-paper-2" />
            <span className="rounded-sm bg-paper-2" />
          </div>
        ) : id === 'focus' ? (
          <div className="m-auto flex w-16 flex-col gap-1 rounded-sm border border-line bg-raised p-2">
            <span className="h-1.5 w-full rounded-sm bg-ink/30" />
            <span className="h-2 w-8 rounded-sm bg-primary" />
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-2">
            <span className="h-1.5 w-1/2 rounded-sm bg-ink/30" />
            <span className="h-1 w-full rounded-sm bg-ink/15" />
            <span className="h-1 w-full rounded-sm bg-ink/15" />
            <span className="h-1 w-2/3 rounded-sm bg-ink/15" />
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * The gallery of layout patterns: complete screens made only of the toolkit's parts, at the widths where the frame
 * changes. They are examples to start from, not rules: docs/patterns.md says when each one fits. Its palette also holds
 * the scheme's three commands, which run the showcase's own (`choice`, `onChoose`).
 */
export function Shells({ animated, choice, onChoose }: { animated: boolean; choice: SchemeChoice; onChoose: (choice: SchemeChoice) => void }) {
  const [pattern, setPattern] = React.useState<PatternId>('list-detail')
  const [width, setWidth] = React.useState('1040')
  const [place, setPlace] = React.useState('all')
  const [collapsed, setCollapsed] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const [details, setDetails] = React.useState(true)
  const [text, setText] = React.useState('')
  const [view, setView] = React.useState('board')
  const [filter, setFilter] = React.useState('all')
  const [tabsAt, setTabsAt] = React.useState<'bar' | 'under' | 'bottom' | 'status'>('bar')
  const views = (look: { edge?: 'top'; size?: 'sm'; layout?: 'stacked' } = {}) => (
    <ToolbarTabs aria-label="Views" value={view} onValueChange={setView} {...look}>
      <ToolbarTab value="list" icon={look.layout ? <Icon name="all" /> : undefined}>List</ToolbarTab>
      <ToolbarTab value="board" icon={look.layout ? <Icon name="structure" /> : undefined}>Board</ToolbarTab>
      <ToolbarTab value="calendar" icon={look.layout ? <Icon name="date" /> : undefined}>Calendar</ToolbarTab>
      <ToolbarTab value="settings" icon={look.layout ? <Icon name="settings" /> : undefined}>Settings</ToolbarTab>
    </ToolbarTabs>
  )
  const [palette, setPalette] = React.useState(false)
  const [barStyle, setBarStyle] = React.useState<'regular' | 'compact' | 'classic'>('regular')
  useCommandKey(() => setPalette(true))
  // The Documents pattern: the notes open in tabs and the one in sight. A note is added with the `+` and closed with
  // its cross; enough of them and the row scrolls, with its arrows in their place.
  const [docs, setDocs] = React.useState([
    { id: 'trip', title: 'Trip to Lisbon' },
    { id: 'ideas', title: 'Ideas' },
    { id: 'quote', title: 'Kitchen quote' },
  ])
  const [doc, setDoc] = React.useState<string | null>('trip')
  const made = React.useRef(0)
  const openDoc = () => {
    made.current += 1
    const fresh = { id: `note-${made.current}`, title: `Note ${made.current}` }
    setDocs((all) => [...all, fresh])
    setDoc(fresh.id)
  }
  const closeDoc = (id: string) => {
    const at = docs.findIndex((one) => one.id === id)
    const rest = docs.filter((one) => one.id !== id)
    setDocs(rest)
    if (doc === id) setDoc(rest[Math.min(at, rest.length - 1)]?.id ?? null)
  }
  // Under the frame's own step there is no sidebar to draw: the places are tabs at the foot.
  const narrow = Number(width) < 620
  // The scheme's commands as `useSchemeCommands` declares them in an app: its words, icons and checks. The hook is not
  // mounted twice: the showcase's own (in its shell) keeps the choice, and these rows run it.
  const schemeWords = useWords().scheme
  const schemeCommands = [
    { id: 'scheme-light', label: schemeWords.light, icon: <Icon name="sun" />, checked: choice === 'light', onSelect: () => onChoose('light') },
    { id: 'scheme-dark', label: schemeWords.dark, icon: <Icon name="moon" />, checked: choice === 'dark', onSelect: () => onChoose('dark') },
    { id: 'scheme-system', label: schemeWords.system, icon: <Icon name="appearance" />, checked: choice === 'system', onSelect: () => onChoose('system') },
  ].map((command) => ({ ...command, group: schemeWords.group, keywords: schemeWords.keywords }))
  const commandsButton = (
    <ToolbarButton label="Commands" shortcut="Ctrl K" icon={<Icon name="terminal" />} onClick={() => setPalette(true)} animated={animated}>
      Commands
    </ToolbarButton>
  )
  const [chosen, setChosen] = React.useState(0)
  const mail: [string, string, string][] = [
    ['Kitchen quote, second version', 'Marta Riva', '09:42'],
    ['Receipt of the waste tax', 'City of Bergamo', '08:15'],
    ['Photos of Tuesday\'s survey', 'Luca Ferri', 'Mon'],
    ['Invoice 114 for October', 'Studio Belli', 'Mon'],
    ['Saturday dinner: who brings dessert?', 'Anna Greco', 'Sun'],
  ]
  const lanes: [string, [string, string][]][] = [
    ['To do', [['Renew the identity card', '28 Nov'], ['Book the train to Rome', '5 Dec'], ['Shopping for Saturday', 'Sat']]],
    ['Doing', [['Draft of the quote', 'Today'], ['Call the plumber', 'Today']]],
    ['Done', [['Pay the waste tax', 'Mon']]],
  ]
  const row = (id: string, icon: React.ComponentProps<typeof Icon>['name'], label: string, count?: number) => (
    <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />} end={count === undefined ? undefined : <Count value={count} label={(n) => (n === 1 ? 'item' : 'items')} reserve />}>
      {label}
    </NavItem>
  )
  const sidebar = (groups: React.ReactNode) => (
    <Sidebar aria-label="Sample navigation" collapsed={collapsed} onCollapsedChange={setCollapsed} open={menu} onOpenChange={setMenu} animated={animated}>
      {groups}
    </Sidebar>
  )
  // Declared inside the frame's bar (or its one top row), so it opens under it as every overlay of a desktop window.
  const commands = (
    <CommandPalette
      open={palette}
      onOpenChange={setPalette}
      animated={animated}
      commands={[
        { id: 'find', label: 'Search in this view', shortcut: 'Ctrl F', onSelect: () => {} },
        ...PATTERN_IDS.map((id, i) => ({ id, label: `Go to ${patternName(id)}`, group: 'Go to', shortcut: i < 9 ? String(i + 1) : undefined, onSelect: () => setPattern(id) })),
        ...['1040', '900', '700', '480'].map((w) => ({ id: `w${w}`, label: `Frame ${w}px wide`, group: 'Width', keywords: 'size narrow', onSelect: () => setWidth(w) })),
        ...schemeCommands,
      ]}
    />
  )
  const bar = (title: string, items: React.ReactNode) => (
    <TitleBar size={barStyle === 'regular' ? 'default' : 'compact'} windowControls={<WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />}>
      <Toolbar aria-label={title}>
        {pattern === 'focus' ? null : <DrawerButton onOpen={() => setMenu(true)} />}
        {items}
      </Toolbar>
      {commands}
    </TitleBar>
  )
  const frames: Record<CorePatternId, React.ReactNode> = {
    'list-detail': (
      <AppShell
        desktop
        contentLabel="Messages"
        titleBar={bar(
          'Mail',
          barStyle === 'classic' ? (
            <>
              <ToolbarBrand name="Mail" page="Inbox" />
              <ToolbarSpacer />
            </>
          ) : (
          <>
            <ToolbarBrand name="Mail" />
            <ToolbarSpacer />
            <ToolbarSearch label="Search the mail" value={text} onValueChange={setText} animated={animated} />
            {commandsButton}
            <ToolbarButton label="Show the details" icon={<Icon name="settings" />} pressed={details} onClick={() => setDetails(!details)} animated={animated} />
            <ToolbarButton label="New message" variant="outline" icon={<Icon name="plus" />}>
              New
            </ToolbarButton>
          </>
          ),
        )}
        tabs={
          barStyle === 'classic' ? (
            <Toolbar aria-label="Menus and actions" size="sm">
              {(['File', 'Edit', 'View', 'Help'] as const).map((menu) => (
                <DropdownMenu key={menu} modal={false}>
                  <DropdownMenuTrigger asChild>
                    <ToolbarButton label={menu}>{menu}</ToolbarButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56" animated={animated}>
                    <DropdownMenuItem>
                      New message
                      <DropdownMenuShortcut>Ctrl N</DropdownMenuShortcut>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setPalette(true)}>
                      Commands
                      <DropdownMenuShortcut>Ctrl K</DropdownMenuShortcut>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ))}
              <ToolbarSeparator />
              <ToolbarButton label="New message" shortcut="Ctrl N" icon={<Icon name="plus" />} animated={animated} />
              <ToolbarButton label="Reply" shortcut="R" icon={<Icon name="reply" />} animated={animated} />
              <ToolbarButton label="Archive" shortcut="E" icon={<Icon name="archive" />} animated={animated} />
              <ToolbarButton label="Delete" icon={<Icon name="delete" />} animated={animated} />
              <ToolbarSeparator />
              <ToolbarButton label="Show the details" icon={<Icon name="settings" />} pressed={details} onClick={() => setDetails(!details)} animated={animated} />
              <ToolbarSpacer />
              <ToolbarSearch label="Search the mail" shortcut="Ctrl K" value={text} onValueChange={setText} animated={animated} />
            </Toolbar>
          ) : (
          <Toolbar aria-label="Views of the mail">
            <ToolbarTabs aria-label="Views" value={filter} onValueChange={setFilter}>
              <ToolbarTab value="all">All</ToolbarTab>
              <ToolbarTab value="unread">Unread</ToolbarTab>
              <ToolbarTab value="flagged">Flagged</ToolbarTab>
            </ToolbarTabs>
          </Toolbar>
          )
        }
        status={<span>Archived «Receipt of the waste tax»</span>}
        sidebar={sidebar(
          <>
            <SidebarGroup label="Favorites" icon={<Icon name="tag" />}>
              {row('all', 'all', 'Inbox', 12)}
              {row('notifications', 'notifications', 'Waiting', 3)}
              {row('date', 'date', 'Today')}
            </SidebarGroup>
            <SidebarGroup label="Account" icon={<Icon name="account" />}>
              {row('settings', 'settings', 'Settings')}
            </SidebarGroup>
          </>,
        )}
        inspector={
          <Inspector title="Details" open={details} onOpenChange={setDetails} animated={animated}
            details={{ label: 'Message source', summary: 'Inbox', children: <Text variant="note">Received in the shared project mailbox.</Text> }}
            footer={<Button variant="outline" size="sm">Archive</Button>}>
            <p className="font-medium text-ink">{mail[chosen]![0]}</p>
            <p className="mt-1 text-ink-mute">
              {mail[chosen]![1]}, {mail[chosen]![2]}
            </p>
            <p className="mt-3 text-ink-soft">The quote with the quartz top and the built-in hood. The total goes down by 380.</p>
          </Inspector>
        }
        actions={<Button size="sm">Reply</Button>}
        footer={
          <>
            <span>Connected</span>
            <span className="tabular-nums">12 unread</span>
          </>
        }
      >
        <ItemList aria-label="Messages" className="p-2">
          {mail.map(([subject, from, when], i) => (
            <ItemRow key={subject} title={subject} description={from} meta={when} unread={i === 2} current={i === chosen} onClick={() => setChosen(i)} />
          ))}
        </ItemList>
      </AppShell>
    ),
    page: (
      <AppShell
        desktop
        contentLabel="Look"
        titleBar={bar('Settings', <ToolbarBrand name="Daodan" page="Settings" />)}
        sidebar={sidebar(
          <SidebarGroup>
            {row('general', 'settings', 'General')}
            {row('all', 'appearance', 'Look')}
            {row('notifications', 'notifications', 'Notifications')}
            {row('account', 'account', 'Account')}
          </SidebarGroup>,
        )}
      >
        <div className="mx-auto flex max-w-xl flex-col gap-1 p-6">
          <Heading size="section" level={3}>Look</Heading>
          <p className="text-sm text-ink-mute">How the app looks on this computer.</p>
          <div className="mt-4 flex flex-col divide-y divide-line border-y border-line text-sm text-ink">
            <div className="flex min-h-12 items-center justify-between gap-4 py-2">
              <span>Scheme</span>
              <ToggleGroup aria-label="Scheme" value="light" onValueChange={() => {}}>
                <ToggleGroupItem value="light">Light</ToggleGroupItem>
                <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="flex min-h-12 items-center justify-between gap-4 py-2">
              <span>Animations</span>
              <Switch aria-label="Animations" defaultChecked />
            </div>
            <div className="flex min-h-12 items-center justify-between gap-4 py-2 text-ink-mute">
              <span>Advanced</span>
              <Icon name="chevron" />
            </div>
          </div>
        </div>
      </AppShell>
    ),
    board: (
      <AppShell
        desktop
        contentLabel="Board"
        titleBar={bar(
          'Home',
          <>
            <ToolbarBrand name="Tasks" />
            {tabsAt === 'bar' ? views() : null}
            <ToolbarSpacer />
            {commandsButton}
            <ToolbarButton label="New task" variant="default" icon={<Icon name="plus" />}>
              New task
            </ToolbarButton>
          </>,
        )}
        sidebar={sidebar(
          <SidebarGroup label="Projects" icon={<Icon name="structure" />}>
            {row('all', 'all', 'Home', 6)}
            {row('date', 'date', 'Clients', 4)}
          </SidebarGroup>,
        )}
        tabs={tabsAt === 'under' ? <Toolbar aria-label="Views of the tasks">{views()}</Toolbar> : undefined}
        bottomBar={tabsAt === 'bottom' ? <Toolbar aria-label="Views of the tasks">{views({ edge: 'top', layout: 'stacked' })}</Toolbar> : undefined}
        footer={
          tabsAt === 'status' ? (
            <Toolbar aria-label="Views of the tasks">
              {views({ edge: 'top', size: 'sm' })}
              <ToolbarSpacer />
              <span className="tabular-nums">6 tasks, 2 for today</span>
            </Toolbar>
          ) : (
            <span className="tabular-nums">6 tasks, 2 for today</span>
          )
        }
      >
        <div className="flex min-w-max items-start gap-3 p-4">
          {lanes.map(([name, cards]) => (
            <div key={name} className="flex w-56 flex-col gap-2 rounded-lg bg-paper-2 p-2">
              <h3 className="flex items-center gap-2 px-1 text-sm font-semibold text-ink">
                {name}
                <span className="text-2xs font-normal text-ink-mute tabular-nums">{cards.length}</span>
              </h3>
              {cards.map(([task, due]) => (
                <div key={task} className="flex flex-col gap-1 rounded-md bg-raised p-2 text-sm text-ink shadow-xs">
                  {task}
                  <span className={cn('text-2xs', due === 'Today' ? 'font-medium text-accent' : 'text-ink-mute')}>{due}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </AppShell>
    ),
    focus: (
      <AppShell
        desktop
        contentLabel="The task in focus"
        titleBar={bar(
          'Focus',
          <>
            <ToolbarButton label="Leave the focus" icon={<Icon name="back" />} keepWord>
              Leave the focus
            </ToolbarButton>
            <ToolbarSpacer />
            <span className="text-2xs text-ink-mute tabular-nums">2 of 7</span>
            <ToolbarSpacer />
          </>,
        )}
      >
        <div className="flex h-full items-center justify-center p-6">
          <div className="flex max-w-sm flex-col gap-2">
            <Heading size="section" level={3}>Call the plumber</Heading>
            <p className="text-sm text-ink-mute">A leak under the sink. Before noon, when the shop answers.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button>Done</Button>
              <Button variant="outline">Later</Button>
              <Button variant="ghost">Skip</Button>
            </div>
          </div>
        </div>
      </AppShell>
    ),
    documents: (
      <AppShell
        desktop={!narrow}
        frame="sheet"
        top="unified"
        contentLabel="Notes"
        sidebarHead={<ToolbarBrand name="Notes" />}
        sidebarCollapsed={collapsed}
        onSidebarCollapsedChange={setCollapsed}
        windowControls={narrow ? undefined : <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />}
        topActions={
          <>
            {/* On a narrow frame the row is the notes': the tool keeps its icon and gives up its word. */}
            <Toolbar aria-label="Notes">{narrow ? <ToolbarButton label="Commands" icon={<Icon name="terminal" />} onClick={() => setPalette(true)} animated={animated} /> : commandsButton}</Toolbar>
            {commands}
          </>
        }
        tabs={
          <DocumentTabs aria-label="Open notes" value={doc} onValueChange={setDoc} onAdd={openDoc} addLabel="New note" animated={animated}>
            {docs.map((one) => (
              <DocumentTab key={one.id} value={one.id} onClose={() => closeDoc(one.id)}>
                {one.title}
              </DocumentTab>
            ))}
          </DocumentTabs>
        }
        sidebar={
          narrow ? undefined : (
            <Sidebar aria-label="Places" animated={animated}>
              <SidebarGroup label="Notes" icon={<Icon name="all" />}>
                {row('all', 'all', 'All notes', 12)}
                {row('travel', 'globe', 'Travel', 4)}
                {row('home', 'folder', 'Home', 5)}
                {row('archive', 'archive', 'Archive')}
              </SidebarGroup>
            </Sidebar>
          )
        }
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Places" value={place} onValueChange={setPlace}>
              <BottomTab value="all" icon={<Icon name="all" />}>All notes</BottomTab>
              <BottomTab value="travel" icon={<Icon name="globe" />}>Travel</BottomTab>
              <BottomTab value="home" icon={<Icon name="folder" />}>Home</BottomTab>
              <BottomTab value="archive" icon={<Icon name="archive" />}>Archive</BottomTab>
            </BottomTabs>
          ) : undefined
        }
      >
        <Column gap="sm" pad="lg">
          {doc ? (
            <>
              <Heading size="page" level={3}>{docs.find((one) => one.id === doc)?.title}</Heading>
              <Text variant="muted">Four days in May, and the train from Porto on the way back.</Text>
            </>
          ) : (
            <Text variant="muted">No note is open. The plus in the row opens a new one.</Text>
          )}
        </Column>
      </AppShell>
    ),
  }
  const pickerLayout = 'max-w-full flex-wrap pointer-coarse:gap-y-2'
  const fixedBar = pattern === 'documents' || isAppPattern(pattern)
  return (
    <Section id="patterns" icon="column" title="Layout patterns" note={`${PATTERN_IDS.length} frames composed whole, each a working screen with neutral content: five common ones and the fifteen the flagship and layout test apps are built on. Choose one, then narrow its frame and watch it give way.`}>
      <Step n={1} title="Choose a pattern" hint={patternUse(pattern)}>
        <ChoiceGallery<PatternId>
          label="Pattern"
          narrow="wrap"
          // No description: the tiles are too narrow for one, and the step above says what the chosen pattern is for.
          value={pattern}
          onValueChange={setPattern}
          groups={[
            { label: 'Common patterns', options: CORE_PATTERN_IDS.map((id) => ({ value: id, label: patternName(id), preview: <PatternMiniPreview id={id} /> })) },
            { label: 'The structures of the example apps', options: APP_PATTERN_IDS.map((id) => ({ value: id, label: patternName(id), preview: <AppPatternMiniPreview id={id} /> })) },
          ]}
        />
      </Step>
      <Step n={2} title="Resize and adjust" hint={isAppPattern(pattern) ? (width === '480' ? 'At 480px the frame takes its phone form.' : undefined) : WIDTH_SAYS[width]}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <Column gap="xs">
            <Text variant="note">Frame width (px)</Text>
            <ToggleGroup
              aria-label="Width of the frame"
              value={width}
              onValueChange={(v) => {
                if (!v) return
                setWidth(v)
              }}
              animated={animated}
              className={pickerLayout}
            >
              <ToggleGroupItem value="1040">1040</ToggleGroupItem>
              <ToggleGroupItem value="900">900</ToggleGroupItem>
              <ToggleGroupItem value="700">700</ToggleGroupItem>
              <ToggleGroupItem value="480">480</ToggleGroupItem>
            </ToggleGroup>
          </Column>
          {/* Documents has no bar of its own (the one top row is the bar) and an app's pattern has the bar its frame names: the choice keeps its place, off. */}
          <Column gap="xs">
            <Text variant="note">Title bar</Text>
            <ToggleGroup aria-label="Style of the bar" value={barStyle} onValueChange={(v) => v && setBarStyle(v as typeof barStyle)} animated={animated} className={pickerLayout}>
              <ToggleGroupItem value="regular" disabled={fixedBar}>Regular</ToggleGroupItem>
              <ToggleGroupItem value="compact" disabled={fixedBar}>Compact</ToggleGroupItem>
              <ToggleGroupItem value="classic" disabled={fixedBar}>Classic</ToggleGroupItem>
            </ToggleGroup>
          </Column>
          {/* Only the Board has views to place: on the other patterns the choice keeps its place, off (R14). */}
          <Column gap="xs">
            <Text variant="note">Board: where its tabs are</Text>
            <ToggleGroup aria-label="Where the views are" value={tabsAt} onValueChange={(v) => v && setTabsAt(v as typeof tabsAt)} animated={animated} className={pickerLayout}>
              <ToggleGroupItem value="bar" disabled={pattern !== 'board'}>In bar</ToggleGroupItem>
              <ToggleGroupItem value="under" disabled={pattern !== 'board'}>Under bar</ToggleGroupItem>
              <ToggleGroupItem value="bottom" disabled={pattern !== 'board'}>Bottom</ToggleGroupItem>
              <ToggleGroupItem value="status" disabled={pattern !== 'board'}>Footer</ToggleGroupItem>
            </ToggleGroup>
          </Column>
        </div>
      </Step>
      <div className="max-w-full overflow-x-auto p-1 pb-6">
        <div data-sample="app-shell" style={{ width: `${width}px` }} className="h-112 overflow-hidden rounded-lg shadow-lg">
          {isAppPattern(pattern) ? <AppPatternFrame key={pattern} id={pattern} animated={animated} /> : frames[pattern]}
        </div>
      </div>
      <p data-sample="pattern-advice" className="max-w-3xl text-sm text-ink-soft">
        <span className="font-semibold text-ink">{patternName(pattern)}.</span> {patternAdvice(pattern)}
      </p>
      {isAppPattern(pattern) ? (
        <Cluster gap="xs" align="center">
          <Text variant="note">The example app built on it:</Text>
          <See view={APP_PATTERNS[pattern].usedBy.view} example={(APP_PATTERNS[pattern] as AppPatternMeta).usedBy.example}>{APP_PATTERNS[pattern].usedBy.app}</See>
        </Cluster>
      ) : null}
      <Disclosure label="How the frame gives way" animated={animated}>
        <Column gap="sm" pad="sm" width="prose">
          <Text as="p" variant="soft">Each common pattern sits in the one frame (AppShell), which measures its own width: from 1000px the inspector is docked, under it a panel over the content; from 850px the sidebar is whole, from 620px a rail, under 620px a drawer opened from the bar. An app can pass its own steps.</Text>
          <Text as="p" variant="soft">Documents is the frame&apos;s second form with its one top row (frame=&quot;sheet&quot; top=&quot;unified&quot;). The frames here are desktop ones: what opens over them (the inspector&apos;s panel, the sidebar&apos;s drawer, a menu) stays under their title bar. These are recommendations, not rules (docs/patterns.md).</Text>
        </Column>
      </Disclosure>
    </Section>
  )
}

/** The open documents of a sample strip: the list, the one in sight, and what the `+` and a cross do. */
function useOpenDocs(titles: readonly string[]) {
  const [docs, setDocs] = React.useState(() => titles.map((title, at) => ({ id: `doc-${at}`, title })))
  const [value, setValue] = React.useState<string | null>('doc-0')
  const made = React.useRef(0)
  const add = () => {
    made.current += 1
    const fresh = { id: `new-${made.current}`, title: `Note ${made.current}` }
    setDocs((all) => [...all, fresh])
    setValue(fresh.id)
  }
  // The app removes the tab and chooses the one shown next: the one beside it, the next or else the one before.
  const close = (id: string) => {
    const at = docs.findIndex((doc) => doc.id === id)
    const rest = docs.filter((doc) => doc.id !== id)
    setDocs(rest)
    if (value === id) setValue(rest[Math.min(at, rest.length - 1)]?.id ?? null)
  }
  return { docs, value, setValue, add, close }
}

/**
 * The strip of open documents, by itself and in the frame it was made for. Outside a frame the chosen tab takes the
 * tint of a selection; in the sheet frame's one top row it is cut from the sheet below it.
 */
export function DocumentTabsSample({ animated }: { animated: boolean }) {
  const panelId = React.useId()
  const plain = useOpenDocs(['Trip to Lisbon', 'Ideas', 'Kitchen quote'])
  const long = useOpenDocs(['Trip to Lisbon', 'Packing list', 'Hotels in Porto', 'Ideas', 'Kitchen quote', 'Plants to repot', 'Minutes', 'Price list'])
  const joined = useOpenDocs(['Trip to Lisbon', 'Ideas', 'Kitchen quote'])
  const under = useOpenDocs(['Reply to Maria', 'Quote for the kitchen', 'New message'])
  const [kept, setKept] = React.useState('home')
  const [collapsed, setCollapsed] = React.useState(false)
  return (
    <Section id="document-tabs" collapsible title="DocumentTabs" note="The strip of open documents: tabs the person opens, closes and moves between, as in a browser or an editor. A tab closes with its cross, a middle press or Delete, and the focus goes to the tab beside it; the plus opens a new one. After the tabs stand, always in this order and never moving (R14), the arrows of a row too long for its room, a hairline and the plus. Outside a frame the chosen tab has the tint of a selection, as Tabs; in the sheet frame's one top row (AppShell frame=&quot;sheet&quot; top=&quot;unified&quot;) it rises from the sheet as one piece with it. Under what it opens (edge=&quot;top&quot;: open drafts at the foot of a window) the chosen tab hangs from the panel above it, and pressed again it puts the panel away. A whole app in that frame is in Examples, «Notes».">
      <Row label="open, close, add">
        <DocumentTabs aria-label="Open notes" ids={{ trigger: (id) => panelId + id, content: () => panelId }} value={plain.value} onValueChange={plain.setValue} onAdd={plain.add} addLabel="New note" animated={animated}>
          {plain.docs.map((doc) => (
            <DocumentTab key={doc.id} value={doc.id} onClose={() => plain.close(doc.id)}>
              {doc.title}
            </DocumentTab>
          ))}
        </DocumentTabs>
        {plain.value ? (
          <div id={panelId} role="tabpanel" aria-labelledby={panelId + plain.value} tabIndex={0} className={cn('rounded-md bg-paper-2 p-4', FOCUS_RING_INSET)}>
            <Text>{plain.docs.find((doc) => doc.id === plain.value)?.title}</Text>
          </div>
        ) : null}
      </Row>
      <Row label="an icon, a colour, one that stays, one off">
        <DocumentTabs aria-label="Kinds of tab" value={kept} onValueChange={setKept}>
          <DocumentTab value="home" icon={<Icon name="folder" />} closable={false}>
            Home
          </DocumentTab>
          <DocumentTab value="quote" color="amber" onClose={() => {}}>
            Kitchen quote
          </DocumentTab>
          <DocumentTab value="trip" icon={<Icon name="globe" />} onClose={() => {}}>
            Trip to Lisbon
          </DocumentTab>
          <DocumentTab value="locked" disabled>
            Locked
          </DocumentTab>
        </DocumentTabs>
      </Row>
      <Row label="a row too long">
        <div data-sample="document-tabs-long" className="w-112 max-w-full">
          <DocumentTabs aria-label="Many open notes" value={long.value} onValueChange={long.setValue} onAdd={long.add} addLabel="New note" animated={animated}>
            {long.docs.map((doc) => (
              <DocumentTab key={doc.id} value={doc.id} onClose={() => long.close(doc.id)}>
                {doc.title}
              </DocumentTab>
            ))}
          </DocumentTabs>
        </div>
      </Row>
      <Row label="joined to the sheet">
        <div data-sample="document-tabs-sheet" className="h-56 w-180 max-w-full overflow-hidden rounded-lg shadow-lg">
          <AppShell
            frame="sheet"
            top="unified"
            contentLabel="Notes"
            sidebarHead={<ToolbarBrand name="Notes" />}
            sidebarCollapsed={collapsed}
            onSidebarCollapsedChange={setCollapsed}
            tabs={
              <DocumentTabs aria-label="Open notes in the sheet" value={joined.value} onValueChange={joined.setValue} onAdd={joined.add} addLabel="New note" animated={animated}>
                {joined.docs.map((doc) => (
                  <DocumentTab key={doc.id} value={doc.id} onClose={() => joined.close(doc.id)}>
                    {doc.title}
                  </DocumentTab>
                ))}
              </DocumentTabs>
            }
            sidebar={
              <Sidebar aria-label="Places of the sample" animated={animated}>
                <SidebarGroup label="Notes" icon={<Icon name="all" />}>
                  <NavItem current icon={<Icon name="all" />}>
                    All notes
                  </NavItem>
                  <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
                </SidebarGroup>
              </Sidebar>
            }
          >
            <Column gap="sm" pad="lg">
              <Text variant="muted">{joined.value ? 'The chosen tab and the sheet are one surface.' : 'No note is open. The plus opens a new one.'}</Text>
            </Column>
          </AppShell>
        </div>
        <See view="practices" id="patterns">
          The whole frame: Layout patterns, Documents
        </See>
      </Row>
      <Row label="under what it opens">
        {/* The strip at the foot of a window, under the panel its chosen tab opens: the tab hangs from the panel as one
            piece with it, and pressed again it closes the panel (no tab is then chosen). */}
        <div data-sample="document-tabs-under" className="flex h-56 w-180 max-w-full flex-col justify-end rounded-lg bg-paper-2 px-3">
          {under.value ? (
            <div role="tabpanel" id={panelId + '-draft'} aria-labelledby={panelId + '-draft-' + under.value} data-sample="document-tabs-panel" className={cn('min-w-0 flex-1 rounded-lg border border-line bg-raised p-4 shadow-md', under.value === under.docs[0]?.id && 'rounded-es-none')}>
              <Text variant="muted">{under.docs.find((doc) => doc.id === under.value)?.title}: the panel and its tab are one surface. Press the tab again to put the panel away.</Text>
            </div>
          ) : null}
          <div className="flex h-12 shrink-0 items-start">
            <DocumentTabs
              aria-label="Open drafts"
              ids={{ trigger: (id) => panelId + '-draft-' + id, content: () => panelId + '-draft' }}
              value={under.value}
              onValueChange={under.setValue}
              onReselect={() => under.setValue(null)}
              activation="manual"
              appearance="attached"
              edge="top"
              surface="raised"
              onAdd={under.add}
              addLabel="New draft"
              addShortcut="N"
              animated={animated}
            >
              {under.docs.map((doc, at) => (
                <DocumentTab key={doc.id} value={doc.id} tone={at === 1 ? 'accent' : undefined} aria-expanded={under.value === doc.id} onClose={() => under.close(doc.id)}>
                  {doc.title}
                </DocumentTab>
              ))}
            </DocumentTabs>
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function Navigation() {
  const [place, setPlace] = React.useState('all')
  const rows = [
    { id: 'all', icon: 'all', label: 'All', count: 3 },
    { id: 'notifications', icon: 'notifications', label: 'Notifications', count: 12 },
    { id: 'settings', icon: 'settings', label: 'Settings', count: 0 },
    { id: 'plain', icon: null, label: 'A row without an icon', count: 128 },
  ] as const
  const list = (tone: 'page' | 'sidebar') => (
    <NavList aria-label={`Sample places, ${tone}`} tone={tone} className="w-60">
      {rows.map((row) => (
        <NavItem key={row.id} current={place === row.id} onClick={() => setPlace(row.id)} icon={row.icon ? <Icon name={row.icon} /> : null} end={<Count value={row.count} label={(n) => (n === 1 ? 'item' : 'items')} reserve />}>
          {row.label}
        </NavItem>
      ))}
    </NavList>
  )
  return (
    <Section id="nav-list" title="NavList and Count" note="Rows of a navigation: an icon slot that stays when empty (R6), the selection tint and a short accent bar on the current row (R1), counts as pills, in the accent on the current row (R5).">
      <Row label="on the page">{list('page')}</Row>
      <Row label="on the sidebar">
        <div className="rounded-lg bg-sidebar-paper p-2">{list('sidebar')}</div>
      </Row>
      <Row label="status colours">
        <span className="rounded-md bg-success-soft px-2 py-1 text-sm text-success">Saved</span>
        <span className="rounded-md bg-warning-soft px-2 py-1 text-sm text-warning">Expires soon</span>
        <span className="rounded-md bg-info-soft px-2 py-1 text-sm text-info">Queued</span>
        <span className="text-sm">
          A <mark className="bg-highlight text-ink">match</mark> inside a text
        </span>
      </Row>
    </Section>
  )
}


type SamplePlace = 'inbox' | 'report' | 'notes'
const SAMPLE_PLACES: readonly { id: SamplePlace; label: string; icon: 'inbox' | 'stats' | 'notebook' }[] = [
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'report', label: 'Report', icon: 'stats' },
  { id: 'notes', label: 'Notes', icon: 'notebook' },
]

function SampleInbox() {
  const [draft, setDraft] = React.useState('')
  return (
    <Column gap="md" pad="lg">
      <Heading size="card" level={3}>Inbox</Heading>
      <FormField label="Reply" help="Type, change place and come back: the words are still here.">
        <Input value={draft} onChange={(event) => setDraft(event.target.value)} />
      </FormField>
    </Column>
  )
}

/** The head at once; the figures in still skeletons of their size until they come, and kept after. */
function SampleReport() {
  const [figures, setFigures] = React.useState<readonly string[] | null>(null)
  React.useEffect(() => {
    if (figures) return
    const timer = window.setTimeout(() => setFigures(['Sent 128', 'Read 96', 'Answered 41']), 900)
    return () => window.clearTimeout(timer)
  }, [figures])
  return (
    <Column gap="md" pad="lg">
      <Heading size="card" level={3}>Report</Heading>
      <Text variant="muted">This week</Text>
      {figures ? (
        <Column gap="xs">{figures.map((figure) => <Text key={figure}>{figure}</Text>)}</Column>
      ) : (
        <Loading label="Loading the figures">
          <Column gap="xs">
            <Skeleton line width={96} />
            <Skeleton line width={80} />
            <Skeleton line width={112} />
          </Column>
        </Loading>
      )}
    </Column>
  )
}

export function KeptPlaces() {
  const [place, setPlace] = React.useState<SamplePlace>('inbox')
  const screens: Record<SamplePlace, React.ReactNode> = {
    inbox: <SampleInbox />,
    report: <SampleReport />,
    notes: (
      <Column gap="md" pad="lg">
        <Heading size="card" level={3}>Notes</Heading>
        <Text variant="soft">Prepared out of sight before its first visit: it opens in the frame of the tap.</Text>
      </Column>
    ),
  }
  return (
    <Section
      id="places"
      title="Places"
      note="The screen before its data (R15): every place is kept as it was left and prepared before its first visit, so a change of place draws the next screen at once. Only the values wait, in still skeletons of their size."
    >
      <Row label="kept places">
        <div data-sample="places" className="flex h-64 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <NavList aria-label="Sample places" className="w-48 shrink-0 border-e border-line p-2">
            {SAMPLE_PLACES.map((p) => (
              <NavItem key={p.id} current={place === p.id} icon={<Icon name={p.icon} />} onClick={() => setPlace(p.id)}>
                {p.label}
              </NavItem>
            ))}
          </NavList>
          <div className="min-w-0 flex-1 overflow-y-auto">
            <Places current={place} screens={screens} />
          </div>
        </div>
      </Row>
      <Code>{`<Places current={place} screens={{ inbox: <Inbox />, report: <Report /> }} />`}</Code>
      <See view="primitives" id="skeleton">See Skeleton and Loading</See>
    </Section>
  )
}

export function SidebarControls({ animated }: { animated: boolean }) {
  const [space, setSpace] = React.useState('studio')
  return (
    <Section id="sidebar-controls" title="SidebarRow, SidebarAccount and DrawerButton" note="WorkspaceSwitcher keeps the same choice in the toolbar and the sidebar. SidebarRow lines up actions with navigation. SidebarAccount opens the account menu and keeps independent actions beside it. DrawerButton opens navigation on narrower screens.">
      <Row label="sidebar controls">
        <div className="w-64">
          <Column gap="xs">
            {/* The rows of a sidebar's head and foot on the sidebar's own surface, whose inks they take. */}
            <div className="rounded-lg bg-sidebar-paper p-2">
              <Column gap="xs">
                <SidebarRow end={<Button variant="ghost" size="xs" aria-label="Close every thread"><Icon name="close" /></Button>}>Threads</SidebarRow>
                <AccountMenu name="Giulia Conti" handle="giulia" email="giulia.conti@example.com" animated={animated} />
              </Column>
            </div>
            <Toolbar aria-label="Bar of a narrow frame">
              <AppShellContext.Provider value={{ sidebar: 'drawer', inspector: 'drawer' }}>
                <DrawerButton onOpen={() => {}} animated={animated} />
              </AppShellContext.Provider>
              <WorkspaceSwitcher aria-label="Workspace" workspaces={SAMPLE_WORKSPACES} value={space} onValueChange={setSpace} animated={animated} />
            </Toolbar>
          </Column>
        </div>
      </Row>
    </Section>
  )
}



export function MultiPaneSample({ animated }: { animated: boolean }) {
  const [extraCol, setExtraCol] = React.useState(false)
  const [multiDrawer, setMultiDrawer] = React.useState<string | null>(null)
  const [visibleMulti, setVisibleMulti] = React.useState<readonly string[]>(['places', 'queue', 'work'])
  const [queueHeight, setQueueHeight] = React.useState(0.45)
  const { rows, task } = useSampleTaskRows(animated, true, () => setQueueHeight(0.15))
  const [place, setPlace] = React.useState('Queue')
  const go = (next: string) => {
    setPlace(next)
    setMultiDrawer(null)
  }
  const multiColumns = [
    {
      id: 'places',
      label: 'Places',
      surface: 'sidebar' as const,
      defaultWidth: 168,
      minWidth: 148,
      priority: 20,
      children: (
        <Column pad="sm">
          <NavList aria-label="Places">
            <NavItem icon={<Icon name="inbox" />} current={place === 'Queue'} onClick={() => go('Queue')} end={<Count value={3} label="items" reserve />}>Queue</NavItem>
            <NavItem icon={<Icon name="archive" />} current={place === 'Archive'} onClick={() => go('Archive')}>Archive</NavItem>
          </NavList>
        </Column>
      ),
    },
    {
      id: 'queue',
      label: 'Status and steering',
      bottomSheet: { snapPoints: [0.15, 0.45, 0.85], snapPoint: queueHeight, onSnapPointChange: setQueueHeight, title: task?.title },
      defaultWidth: 236,
      minWidth: 196,
      priority: 30,
      children: (
        <Panel title={place} subtitle={place === 'Queue' ? '3 active' : undefined}>
          <Column pad="sm">{place === 'Queue' ? rows : <Text>No archived tasks.</Text>}</Column>
        </Panel>
      ),
    },
    {
      id: 'work',
      label: 'Main content',
      grow: true,
      minWidth: 240,
      priority: 100,
      children: (
        <Column gap="md" pad="lg">
          <Cluster>
            {!visibleMulti.includes('places') ? (
              <Button variant="outline" size="sm" onClick={() => setMultiDrawer('places')}>Places</Button>
            ) : null}
            {!visibleMulti.includes('queue') ? (
              <Button variant="outline" size="sm" onClick={() => { setQueueHeight(0.45); setMultiDrawer('queue') }}>Queue</Button>
            ) : null}
            {extraCol && !visibleMulti.includes('facts') && (
              <Button variant="outline" size="sm" onClick={() => setMultiDrawer('facts')}>Facts</Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setExtraCol((on) => !on)}>
              {extraCol ? '3 columns' : '4 columns'}
            </Button>
          </Cluster>
          <Heading size="card" level={3}>{place === 'Queue' ? task?.title : 'Archive'}</Heading>
          <Text as="p" variant="soft">
            Drag a divider to resize a column. In a narrow window, open Queue and pick a task to keep its title below the workspace.
          </Text>
        </Column>
      ),
    },
    ...(extraCol
      ? [{
          id: 'facts',
          label: 'Facts',
          defaultWidth: 192,
          minWidth: 168,
          priority: 10,
          children: (
            <Column pad="md" gap="sm">
                {multiDrawer !== 'facts' && <Heading level={3} size="card">Facts</Heading>}
              <DescriptionList items={[{ name: 'Folder', value: place }, { name: 'Task', value: place === 'Queue' ? task?.title : 'None' }]} />
            </Column>
          ),
        }]
      : []),
  ]
  return (
    <MultiPane
      columns={multiColumns}
      drawer={multiDrawer}
      onDrawerChange={setMultiDrawer}
      onVisibleColumnsChange={setVisibleMulti}
      animated={animated}
    />
  )
}

export function CompositionPanes({ animated }: { animated: boolean }) {
  const [show, setShow] = React.useState<'aside' | 'main'>('main')
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [width, setWidth] = React.useState<SheetWidth | null>(null)
  const { rows, task } = useSampleTaskRows(animated, panes === 2, () => setShow('main'))
  return (
    <Section
      id="composition-panes"
      title="ContentSplit, SplitPane and MultiPane"
      note="Keep a list beside a detail or above its results. Drag a divider or use the arrow keys to give each pane room."
    >
      <Row label="two panes">
        <div data-sample="content-split" className="h-72 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <ContentSplit aside={<Column pad="sm">{rows}</Column>} asideLabel="Tasks" show={show} onPanesChange={setPanes}>
            <Column gap="md" pad="lg">
              {panes === 1 ? (
                <Cluster>
                  <Button variant="ghost" size="sm" onClick={() => setShow('aside')}>
                    <Icon name="back" />
                    Today
                  </Button>
                </Cluster>
              ) : null}
              <Heading size="card" level={3}>
                {task?.title ?? 'Nothing chosen'}
              </Heading>
              <Text as="p" variant="soft">
                The thing chosen, read or worked on in the room the column leaves.
              </Text>
            </Column>
          </ContentSplit>
        </div>
      </Row>
      <Row label="two panes that move">
        <div data-sample="split-pane" className="h-56 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <SplitPane start={<Column pad="sm">{rows}</Column>} startLabel="Tasks" endLabel="Task" label="Resize the task list" defaultSize={280}>
            <Column gap="md" pad="lg">
              <Heading size="card" level={3}>
                {task?.title ?? 'Nothing chosen'}
              </Heading>
              <Text as="p" variant="soft">
                Drag the line, or press an arrow key on it; a double press puts it back.
              </Text>
            </Column>
          </SplitPane>
        </div>
      </Row>
      <Row label="stacked panes">
        <div data-sample="split-stack" className="h-64 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <SplitPane direction="column" start={<Column pad="sm">{rows}</Column>} startLabel="Tasks" endLabel="Selected task"
            label="Resize the task pane" defaultSize={144} minStart={64} minEnd={64}>
            <Column pad="md">
              <Heading size="card" level={3}>{task?.title ?? 'Choose a task'}</Heading>
              <Text variant="note">Use the up and down arrows on the divider. Double-click to reset.</Text>
            </Column>
          </SplitPane>
        </div>
      </Row>
      <Row label="adaptive columns">
        <div data-sample="multi-pane" className="h-64 w-full max-w-4xl overflow-hidden rounded-lg border border-line">
          <MultiPaneSample animated={animated} />
        </div>
      </Row>
      <Row label="a long list that fills">
        <div data-sample="virtual-fill" className="h-64 w-full max-w-md rounded-lg border border-line">
          <VirtualList aria-label="Archive" count={5000} estimateSize={50} fill pad="sm">
            {(index) => <ItemRow title={`Message ${index + 1}`} description="Put away" meta={`${(index % 28) + 1} Oct`} />}
          </VirtualList>
        </div>
      </Row>
      <Row label="sheet width">
        <Cluster>
          {(['sm', 'md', 'lg'] as const).map((w) => (
            <Button key={w} variant="outline" onClick={() => setWidth(w)}>
              Open {w}
            </Button>
          ))}
        </Cluster>
        <Sheet open={width !== null} onOpenChange={(open) => (open ? undefined : setWidth(null))}>
          <SheetContent side="right" width={width ?? 'sm'} animated={animated}>
            <SheetHeader>
              <SheetTitle>A sheet, {width ?? 'sm'}</SheetTitle>
              <SheetDescription>sm 384px, md 448px, lg 512px; under the sm width of the window, three quarters of it.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </Row>
      <See view="components" id="item-rows">See ItemRow on its own</See>
    </Section>
  )
}

export function CoverLayouts({ animated }: { animated: boolean }) {
  const [ink, setInk] = React.useState<'light' | 'dark'>('dark')
  const [surface, setSurface] = React.useState<'cover' | 'dissolve' | 'sheet'>('cover')
  const [started, setStarted] = React.useState(false)
  return (
    <Section
      id="cover-layout"
      title="CoverLayout"
      note="A full-bleed first screen with a focal picture (`cover`), smooth bottom alpha dissolve (`dissolve`), or overlapping raised sheet (`sheet`), splitting cleanly on wide screens."
    >
      <Row label="welcome screen">
        <div className="flex w-full max-w-3xl flex-col gap-3">
          <Cluster gap="sm" wrap>
            <ToggleGroup
              aria-label="Cover surface"
              value={surface}
              onValueChange={(v) => (v === 'cover' || v === 'dissolve' || v === 'sheet') && setSurface(v)}
              animated={animated}
            >
              <ToggleGroupItem value="cover">Cover</ToggleGroupItem>
              <ToggleGroupItem value="dissolve">Dissolve</ToggleGroupItem>
              <ToggleGroupItem value="sheet">Sheet</ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup
              aria-label="Cover ink"
              value={ink}
              onValueChange={(v) => (v === 'light' || v === 'dark') && setInk(v)}
              animated={animated}
            >
              <ToggleGroupItem value="dark">Dark ink (light photo)</ToggleGroupItem>
              <ToggleGroupItem value="light">Light ink (dark photo)</ToggleGroupItem>
            </ToggleGroup>
          </Cluster>
          <div className="h-140 w-full overflow-hidden rounded-lg border border-line shadow-sm">
            <CoverLayout
              picture={ink === 'dark' ? SAMPLE_PICTURE : null}
              alt=""
              surface={surface}
              ink={ink}
              name="Farther"
              end={<Button variant="ghost" size="sm" onClick={() => setStarted(false)}>Skip</Button>}
              title="Walk a quiet path every morning."
              headingLevel={2}
              description="Track trails offline with zero streaks or noisy badges."
            >
              <Column gap="sm">
                <Button className="w-full" onClick={() => setStarted(true)}>
                  {started ? 'Account ready' : 'Continue with email'}
                </Button>
                <Button variant="ghost" size="sm" className="w-full" onClick={() => setStarted(false)}>
                  I already have an account
                </Button>
              </Column>
            </CoverLayout>
          </div>
        </div>
      </Row>
    </Section>
  )
}
