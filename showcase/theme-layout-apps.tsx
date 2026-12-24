// Dedicated theme-neutral test apps covering every layout frame and inner shell topology not exercised by the
// theme flagships or `Specimen` / `Front Desk`:
// - `OrbitSpacesApp`: `frame="spaces"` (`line` + `top="none"` + `nav="rail-sidebar"` + `ContentSplit`)
// - `FolioNotesApp`: unified sheet (`shell="sheet"` + `top="unified"` + `DocumentTabs` + `Inspector`)
// - `AtelierCanvasApp`: `frame="canvas"` (`top="app-menu"` + `nav="dock"` + `ground="quiet"` + `ToolRail`)
// - `CutStudioApp`: `frame="studio"` (`sheet` + `nav="switcher"` + `searchBar="inset"` + `Ribbon` + `StatusBar`)
// - `ParcelSectionsApp`: `frame="sections"` (`nav="strip"` + `measure="page"` + `Breadcrumbs` + `ItemRow ledger`)
// - `MatchdayScoreboardApp`: `frame="scoreboard"` (`nav="keys"` + `ground="quiet"` + `StatusBar` + `KeyHints`)
// - `AlmanacReadingApp`: `frame="reading"` (`measure="prose"` + `ReadingLayout` + `OnThisPage` + `Infobox` + `PageTurn`)
// - `TriageFocusApp`: `frame="focus"` (`nav="drawer"` + `Page fit` + `SheetPile` + `NavPages`)
// - `ArchiveDirectoryApp`: 7 places (`>5` → narrow `Drawer`), `inspectorAt="sidebar"`, and foot `SelectionToolbar`
import * as React from 'react'
import { extendFrame } from '../src/index'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Cell,
  Checkbox,
  Cluster,
  Column,
  Dot,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Grid,
  Heading,
  Icon,
  Page,
  Progress,
  Split,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import {
  ArticleHeader,
  DescriptionList,
  Empty,
  FootnoteRef,
  Footnotes,
  FormField,
  Infobox,
  ItemGroup,
  ItemList,
  ItemRow,
  Note,
  OnThisPage,
  PageTurn,
  Prose,
  PullQuote,
  SettingRow,
  Toasts,
} from '../src/components'
import {
  Breadcrumbs,
  ContentSplit,
  DocumentTab,
  DocumentTabs,
  Inspector,
  NavItem,
  NavPages,
  Panel,
  ReadingLayout,
  Ribbon,
  SelectionToolbar,
  SheetPile,
  SidebarGroup,
  StatusBar,
  StatusCell,
  ThemeShell,
  ToolRail,
  ToolbarButton,
  ToolbarSeparator,
  useAppShell,
  type NavPage,
  type RibbonTab,
  type ThemePlace,
} from '../src/layout'
import { CommandPalette, CommandsProvider, KeyHints, useCommand } from '../src/assemblies'
import { useExampleState } from './example-state'
import { SchemeTool, useNotices, type BenchAppProps } from './theme-bench-apps'

function useControlledPlace(places: readonly ThemePlace[], controlled: string | undefined, onChange: ((place: string) => void) | undefined) {
  const [internal, setInternal] = React.useState<string>(places[0]!.id)
  const active = places.some((p) => p.id === controlled) ? controlled! : internal
  const setActive = React.useCallback(
    (next: string) => {
      setInternal(next)
      onChange?.(next)
    },
    [onChange],
  )
  return [active, setActive] as const
}

function ShellFrame({ keysIn, children }: { keysIn?: string | undefined; children: React.ReactNode }) {
  return (
    <CommandsProvider palette={false} keysIn={keysIn}>
      {children}
    </CommandsProvider>
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// 1. Orbit Spaces — `frame="spaces"` (`line`, `top="none"`, `nav="rail-sidebar"`, `ContentSplit`).

export const SPACES_APP_PLACES = [
  { id: 'threads', label: 'Threads', icon: 'threads', count: 3, countLabel: 'unread' },
  { id: 'decisions', label: 'Decisions', icon: 'tasks', count: 2, countLabel: 'open' },
  { id: 'files', label: 'Specs', icon: 'fileText' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
] as const satisfies readonly ThemePlace[]

const SPACE_RAIL_PLACES = [
  { id: 'product', label: 'Product', icon: 'rocket' },
  { id: 'design', label: 'Design', icon: 'layers' },
  { id: 'ops', label: 'Release', icon: 'package' },
] as const satisfies readonly ThemePlace[]

const SPACE_THREADS = [
  { id: 't1', space: 'product', channel: 'core-shell', title: 'Keep rail and sidebar distinct at 700 px', author: 'Elena Rossi', when: '14 min', summary: 'At medium width the secondary sidebar folds into the drawer so two icon rails never stack.' },
  { id: 't2', space: 'design', channel: 'tokens', title: 'Check quiet ground contrast across harmonies', author: 'Marco Villa', when: '1 h', summary: 'Cards on quiet ground keep their fill step in light and dark schemes.' },
  { id: 't3', space: 'ops', channel: 'release-52', title: 'Smoke check desktop and phone frames', author: 'Sara Neri', when: 'Today', summary: 'All twelve named presets converge cleanly to PageHead on 390 px.' },
] as const

function OrbitSpacesInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(SPACES_APP_PLACES, controlled, onPlaceChange)
  const [space, setSpace] = useExampleState('orbit-space', 'product')
  const [channel, setChannel] = useExampleState<string | null>('orbit-channel', null)
  const [selectedId, setSelectedId] = useExampleState('orbit-thread', 't1')
  const [pane, setPane] = React.useState<'aside' | 'main'>('main')
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [reply, setReply] = useExampleState('orbit-reply', '')
  const { notices, notify, dismiss } = useNotices()

  const spaceLabel = SPACE_RAIL_PLACES.find((s) => s.id === space)?.label ?? 'Product'
  const visibleThreads = SPACE_THREADS.filter((item) => (channel ? item.channel === channel : item.space === space || place === 'threads'))
  const current = visibleThreads.find((item) => item.id === selectedId) ?? visibleThreads[0] ?? SPACE_THREADS[0]

  return (
    <>
      <ThemeShell
        frame="spaces"
        desktop={desktop}
        animated={animated}
        brand={{ name: spaceLabel, mark: <Icon name="compass" /> }}
        railLabel="Spaces"
        railPlaces={SPACE_RAIL_PLACES}
        railPlace={space}
        onRailPlaceChange={(next) => {
          setSpace(next)
          setChannel(null)
        }}
        places={SPACES_APP_PLACES}
        place={place}
        onPlaceChange={setPlace}
        sidebarSearch
        sidebarExtraLabel="Channels"
        sidebarExtra={
          <SidebarGroup label="Channels" icon={<Icon name="folder" />} collapsible>
            {[
              { id: 'core-shell', color: 'blue' },
              { id: 'tokens', color: 'emerald' },
              { id: 'release-52', color: 'amber' },
            ].map((ch) => (
              <NavItem
                key={ch.id}
                current={channel === ch.id}
                icon={<Dot color={ch.color} />}
                onClick={() => {
                  setChannel(channel === ch.id ? null : ch.id)
                  setPlace('threads')
                }}
              >
                {ch.id}
              </NavItem>
            ))}
          </SidebarGroup>
        }
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'threads' ? (
          <ContentSplit
            asideLabel="Threads"
            show={pane}
            onPanesChange={setPanes}
            aside={
              <Panel title={channel ? `#${channel}` : `${spaceLabel} threads`} subtitle={`${visibleThreads.length}`}>
                <ItemList aria-label="Space threads" divided>
                  {visibleThreads.map((item) => (
                    <ItemRow
                      key={item.id}
                      title={item.title}
                      description={`${item.author} · #${item.channel}`}
                      meta={item.when}
                      current={item.id === current.id && panes === 2}
                      onClick={() => {
                        setSelectedId(item.id)
                        setPane('main')
                      }}
                    />
                  ))}
                </ItemList>
              </Panel>
            }
          >
            <Page>
              <Column gap="md">
                {panes === 1 ? (
                  <Cluster>
                    <Button variant="ghost" size="sm" edge="start" onClick={() => setPane('aside')}>
                      <Icon name="back" />
                      Threads
                    </Button>
                  </Cluster>
                ) : null}
                <Heading size="section" level={2}>{current.title}</Heading>
                <Cluster gap="sm" align="center">
                  <Avatar name={current.author} size="xs" decorative />
                  <Text variant="note">{`${current.author} · #${current.channel} · ${current.when}`}</Text>
                </Cluster>
                <Card>
                  <Text variant="soft">{current.summary}</Text>
                </Card>
                <FormField label="Reply">
                  <Textarea rows={2} value={reply} placeholder={`Reply in #${current.channel}…`} onChange={(e) => setReply(e.target.value)} />
                </FormField>
                <Cluster justify="end">
                  <Button
                    size="sm"
                    onAction={() => {
                      if (!reply.trim()) {
                        notify('Write a short reply first.')
                        return false
                      }
                      setReply('')
                      notify(`Posted to #${current.channel}.`)
                      return true
                    }}
                  >
                    Send reply
                  </Button>
                </Cluster>
              </Column>
            </Page>
          </ContentSplit>
        ) : (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>{SPACES_APP_PLACES.find((p) => p.id === place)?.label}</Heading> : null}
              <Card title={`${spaceLabel} · ${place}`} description="Switch spaces from the far-start rail or filter channels in the docked sidebar.">
                <DescriptionList
                  items={[
                    { name: 'Active space', value: spaceLabel },
                    { name: 'Channel filter', value: channel ? `#${channel}` : 'All channels' },
                    { name: 'Open threads', value: String(visibleThreads.length) },
                  ]}
                />
              </Card>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function OrbitSpacesApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><OrbitSpacesInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. Folio Notes — unified sheet (`shell: 'sheet'`, `top: 'unified'`, `DocumentTabs` joined to the sheet + `Inspector`).

const UNIFIED_NOTES_FRAME = extendFrame('workspace', { shell: 'sheet', top: 'unified', searchBar: undefined })

export const NOTEBOOK_PLACES = [
  { id: 'all', label: 'All notes', icon: 'notebook', count: 3, countLabel: 'open' },
  { id: 'pinned', label: 'Pinned', icon: 'pin' },
  { id: 'journal', label: 'Journal', icon: 'journal' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
] as const satisfies readonly ThemePlace[]

type NoteDoc = { readonly id: string; readonly title: string; readonly folder: string; readonly color?: 'amber' | 'blue'; readonly body: string; readonly dirty?: boolean }

const INITIAL_DOCS: readonly NoteDoc[] = [
  { id: 'lisbon', title: 'Field study · Lisbon', folder: 'pinned', color: 'amber', body: 'Check tram timings from Santa Apolónia and confirm studio visit on Thursday morning.' },
  { id: 'tokens', title: 'Surface notes', folder: 'all', color: 'blue', body: 'In the unified sheet frame, the active DocumentTab rises directly from the paper sheet with no seam.', dirty: true },
  { id: 'sprint', title: 'Friday retro', folder: 'journal', body: 'Keep at most one primary button per region and test narrow convergence at 390 px.' },
]

function FolioNotesInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(NOTEBOOK_PLACES, controlled, onPlaceChange)
  const [docs, setDocs] = useExampleState<readonly NoteDoc[]>('folio-docs', INITIAL_DOCS)
  const [activeDocId, setActiveDocId] = useExampleState<string | null>('folio-active', 'lisbon')
  const [infoOpen, setInfoOpen] = React.useState(false)
  const counter = React.useRef(4)
  const { notices, notify, dismiss } = useNotices()
  const narrow = useAppShell().sidebar === 'drawer'

  const activeDoc = docs.find((d) => d.id === activeDocId) ?? docs[0] ?? null

  const addDoc = () => {
    const n = counter.current++
    const next: NoteDoc = { id: `note-${n}`, title: `Untitled ${n}`, folder: place === 'archive' ? 'all' : place, body: 'Draft saved automatically as you write.', dirty: true }
    setDocs((list) => [...list, next])
    setActiveDocId(next.id)
  }

  const closeDoc = (id: string) => {
    const idx = docs.findIndex((d) => d.id === id)
    const rest = docs.filter((d) => d.id !== id)
    setDocs(rest)
    if (activeDocId === id) setActiveDocId(rest[Math.min(idx, rest.length - 1)]?.id ?? null)
  }

  return (
    <>
      <ThemeShell
        frame={UNIFIED_NOTES_FRAME}
        desktop={desktop}
        animated={animated}
        brand="Folio"
        places={NOTEBOOK_PLACES}
        place={place}
        onPlaceChange={setPlace}
        tabs={
          <DocumentTabs
            aria-label="Open notes"
            value={activeDoc?.id ?? null}
            onValueChange={setActiveDocId}
            onAdd={addDoc}
            addLabel="New note"
            animated={animated}
          >
            {docs.map((doc) => (
              <DocumentTab
                key={doc.id}
                value={doc.id}
                color={doc.color}
                tone={doc.dirty ? 'accent' : undefined}
                onClose={() => closeDoc(doc.id)}
              >
                {doc.title}
              </DocumentTab>
            ))}
          </DocumentTabs>
        }
        tools={
          <>
            <ToolbarButton label="Note details" icon={<Icon name="info" />} pressed={infoOpen} onClick={() => setInfoOpen((v) => !v)} animated={animated} />
            <SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />
          </>
        }
        inspector={
          <Inspector title="Note details" open={infoOpen} onOpenChange={setInfoOpen} defaultWidth={248} animated={animated}>
            {activeDoc ? (
              <Column gap="md">
                <DescriptionList
                  items={[
                    { name: 'Folder', value: activeDoc.folder },
                    { name: 'State', value: activeDoc.dirty ? 'Unsaved edits' : 'Saved' },
                    { name: 'Characters', value: String(activeDoc.body.length) },
                  ]}
                />
              </Column>
            ) : (
              <Text variant="note">Open or create a note to inspect its metadata.</Text>
            )}
          </Inspector>
        }
        pageHead={{
          collapse: true,
          level: 2,
          end: (
            <Button variant="ghost" size="icon-sm" aria-label="New note" onClick={addDoc}>
              <Icon name="plus" />
            </Button>
          ),
        }}
      >
        <Page>
          {place === 'archive' ? (
            <Empty
              icon={<Icon name="archive" />}
              title="Archive is clear"
              description="Archived notes stay out of open tabs until you bring them back."
              action={<Button variant="outline" size="sm" onClick={() => setPlace('all')}>Back to notes</Button>}
            />
          ) : !activeDoc ? (
            <Empty
              icon={<Icon name="notebook" />}
              title="No open tabs"
              description="Create a new note in the unified top strip or reopen the starter notes."
              action={<Button size="sm" onClick={() => { setDocs(INITIAL_DOCS); setActiveDocId('lisbon') }}>Restore sample notes</Button>}
            />
          ) : (
            <Column gap="lg">
              {narrow && docs.length > 1 ? (
                <ItemList aria-label="Open tabs" divided>
                  {docs.map((doc) => (
                    <ItemRow
                      key={doc.id}
                      title={doc.title}
                      leading={doc.color ? <Dot color={doc.color} /> : <Icon name="fileText" />}
                      meta={doc.dirty ? 'Draft' : 'Saved'}
                      current={doc.id === activeDoc.id}
                      onClick={() => setActiveDocId(doc.id)}
                    />
                  ))}
                </ItemList>
              ) : null}
              <Split>
                <Column gap="xs">
                  <Heading size="page" level={2}>{activeDoc.title}</Heading>
                  <Text variant="note">{activeDoc.dirty ? 'Unsaved draft · press Save to commit' : 'All changes saved'}</Text>
                </Column>
                <Button
                  size="sm"
                  disabled={!activeDoc.dirty}
                  disabledReason="No unsaved edits"
                  onAction={() => {
                    setDocs((list) => list.map((d) => (d.id === activeDoc.id ? { ...d, dirty: false } : d)))
                    notify(`Saved “${activeDoc.title}”.`)
                    return true
                  }}
                >
                  Save note
                </Button>
              </Split>
              <FormField label="Note text">
                <Textarea
                  rows={6}
                  value={activeDoc.body}
                  onChange={(e) => {
                    const text = e.target.value
                    setDocs((list) => list.map((d) => (d.id === activeDoc.id ? { ...d, body: text, dirty: true } : d)))
                  }}
                />
              </FormField>
            </Column>
          )}
        </Page>
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function FolioNotesApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><FolioNotesInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 3. Atelier Canvas — `frame="canvas"` (`top="app-menu"`, `nav="dock"`, `ground="quiet"`, `ToolRail`).

export const CANVAS_PLACES = [
  { id: 'artboard', label: 'Artboard', icon: 'penTool', ground: 'quiet' },
  { id: 'layers', label: 'Layers', icon: 'layers', ground: 'paper' },
  { id: 'assets', label: 'Assets', icon: 'image', ground: 'quiet' },
  { id: 'history', label: 'History', icon: 'history', ground: 'paper' },
] as const satisfies readonly ThemePlace[]

const CANVAS_TOOLS: readonly { id: string; label: string; icon: IconName }[] = [
  { id: 'select', label: 'Select tool', icon: 'move' },
  { id: 'frame', label: 'Draw frame', icon: 'layout' },
  { id: 'brush', label: 'Vector pen', icon: 'penTool' },
  { id: 'comment', label: 'Pin comment', icon: 'comment' },
  { id: 'zoom', label: 'Zoom fit', icon: 'zoomIn' },
]

const ARTBOARDS = [
  { id: 'hero', title: 'Poster · Winter exhibition', size: '1080 × 1350', status: 'Approved', notes: 'Typography set on a 12-column grid with high-contrast title.' },
  { id: 'ticket', title: 'Pass · Press badge', size: '640 × 960', status: 'Review', notes: 'QR zone reserved at the foot with 24 px quiet margin.' },
  { id: 'banner', title: 'Wayfinding · Hall B', size: '1920 × 600', status: 'Draft', notes: 'Directional arrows mirror automatically under RTL.' },
] as const

function AtelierCanvasInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(CANVAS_PLACES, controlled, onPlaceChange)
  const [tool, setTool] = useExampleState('canvas-tool', 'select')
  const [boardId, setBoardId] = useExampleState('canvas-board', 'hero')
  const { notices, notify, dismiss } = useNotices()
  const activeTool = CANVAS_TOOLS.find((t) => t.id === tool) ?? CANVAS_TOOLS[0]!

  return (
    <>
      <ThemeShell
        frame="canvas"
        desktop={desktop}
        animated={animated}
        brand="Atelier"
        menusLabel="Atelier menu"
        menus={[
          {
            id: 'board',
            label: 'Board',
            icon: 'layout',
            items: (
              <>
                <DropdownMenuItem onSelect={() => notify('Added artboard.')}>New artboard</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => notify('Exported SVG.')}>Export SVG</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setTool('select')}>Reset active tool</DropdownMenuItem>
              </>
            ),
          },
          {
            id: 'go',
            label: 'Go to',
            icon: 'compass',
            items: CANVAS_PLACES.map((p) => (
              <DropdownMenuItem key={p.id} onSelect={() => setPlace(p.id)}>
                {p.label}
              </DropdownMenuItem>
            )),
          },
        ]}
        places={CANVAS_PLACES}
        place={place}
        onPlaceChange={setPlace}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'artboard' ? (
          <Page wide>
            <Cluster gap="md" align="start" wrap={false}>
              <ToolRail aria-label="Canvas tools" size="sm">
                {CANVAS_TOOLS.map((item) => (
                  <ToolbarButton
                    key={item.id}
                    label={item.label}
                    icon={<Icon name={item.icon} />}
                    pressed={tool === item.id}
                    onClick={() => setTool(item.id)}
                    animated={animated}
                  />
                ))}
              </ToolRail>
              <Cell grow>
                <Column gap="md">
                  <Split>
                    <Heading size="page" level={2}>Artboards</Heading>
                    <Badge variant="secondary">{activeTool.label}</Badge>
                  </Split>
                  {ARTBOARDS.map((board) => (
                    <Card
                      key={board.id}
                      title={board.title}
                      description={`${board.size} · ${board.notes}`}
                      end={<Badge tone={board.status === 'Approved' ? 'success' : 'info'}>{board.status}</Badge>}
                      onClick={() => {
                        setBoardId(board.id)
                        notify(`${activeTool.label} on “${board.title}”.`)
                      }}
                    />
                  ))}
                </Column>
              </Cell>
            </Cluster>
          </Page>
        ) : place === 'assets' ? (
          <Page>
            <Column gap="md">
              {desktop ? <Heading size="page" level={2}>Shared assets</Heading> : null}
              <Grid min="sm" gap="md">
                <Card title="Wordmark" description="Vector mark · monochrome & spot" end={<Badge variant="outline">SVG</Badge>} />
                <Card title="Poster grid" description="12 columns · 24 px baseline" end={<Badge variant="outline">Preset</Badge>} />
              </Grid>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>{place === 'layers' ? 'Layers' : 'Version history'}</Heading> : null}
              <ItemList aria-label={place === 'layers' ? 'Artboard layers' : 'Snapshots'} divided>
                {ARTBOARDS.map((board) => (
                  <ItemRow
                    key={board.id}
                    title={board.title}
                    description={board.notes}
                    meta={board.size}
                    current={board.id === boardId}
                    onClick={() => setBoardId(board.id)}
                  />
                ))}
              </ItemList>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function AtelierCanvasApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><AtelierCanvasInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 4. Cut Studio — `frame="studio"` (`sheet`, `nav="switcher"`, `searchBar="inset"`, `StatusBar`, `Ribbon`).

export const STUDIO_PLACES = [
  { id: 'timeline', label: 'Assembly cut', icon: 'video' },
  { id: 'sound', label: 'Sound mix', icon: 'volume' },
  { id: 'captions', label: 'Captions', icon: 'quote', count: 2, countLabel: 'to review' },
  { id: 'deliver', label: 'Deliverables', icon: 'package' },
] as const satisfies readonly ThemePlace[]

const STUDIO_SCENES = [
  { id: 's1', code: '00:00:12', title: 'Cold open · Harbour dawn', duration: '0:42', track: 'A-Roll', status: 'Locked' },
  { id: 's2', code: '00:00:54', title: 'Interview · Studio table', duration: '1:18', track: 'Dialogue', status: 'Review' },
  { id: 's3', code: '00:02:12', title: 'Close-up · Paper proofs', duration: '0:36', track: 'B-Roll', status: 'Locked' },
  { id: 's4', code: '00:02:48', title: 'End card · Exhibition dates', duration: '0:15', track: 'Titles', status: 'Review' },
] as const

function CutStudioInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(STUDIO_PLACES, controlled, onPlaceChange)
  const [ribbonTab, setRibbonTab] = useExampleState('studio-ribbon', 'edit')
  const [query, setQuery] = useExampleState('studio-search', '')
  const [selectedScene, setSelectedScene] = useExampleState('studio-scene', 's1')
  const { notices, notify, dismiss } = useNotices()

  const filtered = STUDIO_SCENES.filter((s) => !query.trim() || `${s.title} ${s.track}`.toLowerCase().includes(query.trim().toLowerCase()))
  const activeScene = filtered.find((s) => s.id === selectedScene) ?? filtered[0] ?? STUDIO_SCENES[0]

  const ribbonTabs: readonly RibbonTab[] = [
    {
      id: 'edit',
      label: 'Edit',
      tools: (
        <>
          <ToolbarButton label="Split clip" icon={<Icon name="scissors" />} onClick={() => notify(`Split at ${activeScene.code}.`)}>Split</ToolbarButton>
          <ToolbarButton label="Trim start" icon={<Icon name="skip" />} onClick={() => notify('Trimmed head.')}>Trim</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton label="Add marker" icon={<Icon name="flag" />} onClick={() => notify(`Marker added on ${activeScene.title}.`)}>Marker</ToolbarButton>
        </>
      ),
    },
    {
      id: 'audio',
      label: 'Audio',
      tools: (
        <>
          <ToolbarButton label="Voice level" icon={<Icon name="mic" />} onClick={() => notify('Normalised dialogue to -16 LUFS.')}>Normalise</ToolbarButton>
          <ToolbarButton label="Mute guide" icon={<Icon name="mute" />} onClick={() => notify('Guide track muted.')}>Mute guide</ToolbarButton>
        </>
      ),
    },
    {
      id: 'captions',
      label: 'Captions',
      tools: (
        <>
          <ToolbarButton label="Verify timings" icon={<Icon name="check" />} onClick={() => notify('Caption timings verified.')}>Verify</ToolbarButton>
          <ToolbarButton label="Export SRT" icon={<Icon name="download" />} onClick={() => notify('Exported SRT captions.')}>Export SRT</ToolbarButton>
        </>
      ),
    },
  ]

  return (
    <>
      <ThemeShell
        frame="studio"
        desktop={desktop}
        animated={animated}
        brand="Cut Studio"
        places={STUDIO_PLACES}
        place={place}
        onPlaceChange={setPlace}
        search={{ label: 'Search clips', placeholder: 'Filter scenes…', shortcut: 'Ctrl K', value: query, onValueChange: setQuery }}
        status={
          <StatusBar aria-label="Sequence status">
            <StatusCell tone="success">24 fps · 4K</StatusCell>
            <StatusCell mono>{`Total 2:51 · ${filtered.length} clips`}</StatusCell>
          </StatusBar>
        }
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        <Page>
          <Column gap="lg">
            <Ribbon
              aria-label="Editing tools"
              wrap
              tabs={ribbonTabs}
              value={ribbonTab}
              onValueChange={setRibbonTab}
              animated={animated}
              end={<Button size="sm" onClick={() => notify('Rendered preview reel.')}>Render reel</Button>}
            />
            {filtered.length === 0 ? (
              <Empty
                icon={<Icon name="search" />}
                title="No matching clips"
                description={`No scene matches “${query}”.`}
                action={<Button variant="outline" size="sm" onClick={() => setQuery('')}>Clear search</Button>}
              />
            ) : (
              <Card pad="sm">
                <ItemList aria-label="Timeline scenes" divided>
                  {filtered.map((scene) => (
                    <ItemRow
                      key={scene.id}
                      title={scene.title}
                      description={`${scene.track} · TC ${scene.code}`}
                      meta={scene.duration}
                      end={<Badge variant="secondary" tone={scene.status === 'Locked' ? 'success' : 'info'}>{scene.status}</Badge>}
                      current={scene.id === activeScene.id}
                      onClick={() => setSelectedScene(scene.id)}
                    />
                  ))}
                </ItemList>
              </Card>
            )}
          </Column>
        </Page>
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function CutStudioApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><CutStudioInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 5. Parcel Desk — `frame="sections"` (`nav="strip"`, `measure="page"`, `Breadcrumbs`, `ItemGroup variant="raised"`).

export const SECTIONS_PLACES = [
  { id: 'arriving', label: 'Arriving', icon: 'delivery', count: 2, countLabel: 'today', description: 'Out for courier drop' },
  { id: 'customs', label: 'Customs', icon: 'clipboardList', count: 1, countLabel: 'invoice needed', description: 'Awaiting declaration' },
  { id: 'ready', label: 'Pickup desk', icon: 'package', description: 'Held at reception' },
  { id: 'delivered', label: 'Completed', icon: 'checkCircle', description: 'Signed this week' },
] as const satisfies readonly ThemePlace[]

const PARCELS = [
  { id: 'PCL-408', stage: 'arriving', sender: 'Cartiera del Nord', contents: 'Cotton cover stock · 4 reams', slot: 'Today 14:30' },
  { id: 'PCL-411', stage: 'arriving', sender: 'Optik Berlin', contents: 'Loupe set & calibration target', slot: 'Today 17:00' },
  { id: 'PCL-399', stage: 'customs', sender: 'Kyoto Ink Works', contents: 'Pigment samples (HS 3215)', slot: 'Invoice due' },
  { id: 'PCL-395', stage: 'ready', sender: 'Fonderia Tipo', contents: 'Brass specimen rule', slot: 'Locker B2' },
  { id: 'PCL-388', stage: 'delivered', sender: 'Legatoria Brera', contents: 'Cloth-bound dummies', slot: 'Signed Mon' },
] as const

function ParcelSectionsInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(SECTIONS_PLACES, controlled, onPlaceChange)
  const [selectedParcel, setSelectedParcel] = useExampleState<string | null>('parcel-selected', null)
  const { notices, notify, dismiss } = useNotices()

  const section = SECTIONS_PLACES.find((p) => p.id === place) ?? SECTIONS_PLACES[0]!
  const rows = PARCELS.filter((p) => p.stage === place)
  const detail = PARCELS.find((p) => p.id === selectedParcel && p.stage === place) ?? null

  return (
    <>
      <ThemeShell
        frame="sections"
        desktop={desktop}
        animated={animated}
        brand="Parcel Desk"
        places={SECTIONS_PLACES}
        place={place}
        onPlaceChange={(next) => {
          setPlace(next)
          setSelectedParcel(null)
        }}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        <Page>
          <Column gap="lg">
            <Breadcrumbs
              aria-label="Parcel location"
              onNavigate={(id) => {
                if (id === 'mailroom' || id === section.id) setSelectedParcel(null)
              }}
              items={
                detail
                  ? [
                      { id: 'mailroom', label: 'Mailroom' },
                      { id: section.id, label: section.label },
                      { id: detail.id, label: detail.id },
                    ]
                  : [{ id: 'mailroom', label: 'Mailroom' }, { id: section.id, label: section.label }]
              }
            />
            {detail ? (
              <Card
                title={`${detail.id} · ${detail.sender}`}
                description={detail.contents}
                end={<Badge variant="secondary">{detail.slot}</Badge>}
              >
                <DescriptionList
                  items={[
                    { name: 'Stage', value: section.label },
                    { name: 'Window', value: detail.slot },
                    { name: 'Contents', value: detail.contents },
                  ]}
                />
                <Cluster justify="end" gap="sm">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedParcel(null)}>Back to list</Button>
                  <Button size="sm" onClick={() => { notify(`Confirmed ${detail.id}.`); setSelectedParcel(null) }}>Confirm receipt</Button>
                </Cluster>
              </Card>
            ) : (
              <ItemList aria-label={section.label}>
                <ItemGroup title={section.label} count={rows.length} variant="raised" sticky>
                  {rows.map((parcel) => (
                    <ItemRow
                      key={parcel.id}
                      title={parcel.sender}
                      ledger={{ start: parcel.slot, text: parcel.contents }}
                      end={<Badge variant="outline">{parcel.id}</Badge>}
                      onClick={() => setSelectedParcel(parcel.id)}
                    />
                  ))}
                </ItemGroup>
              </ItemList>
            )}
          </Column>
        </Page>
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function ParcelSectionsApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><ParcelSectionsInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 6. Matchday — `frame="scoreboard"` (`nav="keys"`, `statusBar: true`, `ground="quiet"`, `footerKeys`).

export const SCOREBOARD_PLACES = [
  { id: 'live', label: 'Live courts', icon: 'activity', count: 2, countLabel: 'in play', ground: 'quiet' },
  { id: 'standings', label: 'Standings', icon: 'trophy', ground: 'paper' },
  { id: 'schedule', label: 'Order of play', icon: 'calendarDays', ground: 'quiet' },
] as const satisfies readonly ThemePlace[]

const MATCHES = [
  { id: 'm1', court: 'Centre Court', pair: 'Ferri / Costa vs. Lindqvist / Holm', score: '6–4, 4–3', state: 'Set 2 · 42 min', live: true },
  { id: 'm2', court: 'Court 2', pair: 'Belli / Sato vs. Haddad / Marsh', score: '3–6, 6–2, 2–1', state: 'Set 3 · 1 h 18', live: true },
  { id: 'm3', court: 'Court 3', pair: 'Riva / Chen vs. Santos / Okoro', score: '16:30', state: 'Warm-up', live: false },
] as const

function MatchdayInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(SCOREBOARD_PLACES, controlled, onPlaceChange)
  const [round, setRound] = useExampleState('match-round', 1)
  const { notices, notify, dismiss } = useNotices()

  useCommand({
    id: 'matchday.refresh',
    label: 'Sync court scores',
    keys: 'R',
    run: () => {
      setRound((n) => n + 1)
      notify('Scores synced from umpire tablets.')
    },
  })

  return (
    <>
      <ThemeShell
        frame="scoreboard"
        desktop={desktop}
        animated={animated}
        brand="Matchday"
        places={SCOREBOARD_PLACES}
        place={place}
        onPlaceChange={setPlace}
        keys={
          <ToolbarButton
            label="Sync scores"
            layout="stacked"
            keepWord
            icon={<Icon name="refresh" />}
            onClick={() => {
              setRound((n) => n + 1)
              notify('Scores synced from umpire tablets.')
            }}
          >
            Sync
          </ToolbarButton>
        }
        status={
          <StatusBar aria-label="Tournament feed">
            <StatusCell tone="success">2 COURTS LIVE</StatusCell>
            <StatusCell mono>{`Feed rev #${round} · Outdoor clay`}</StatusCell>
          </StatusBar>
        }
        footer={<StatusCell>Quarter-finals · Session 2</StatusCell>}
        footerKeys={<KeyHints ids={['matchday.refresh', { keys: 'F6', label: 'Next region' }]} />}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'standings' ? (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>Group A standings</Heading> : null}
              <Card pad="sm">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pair</TableHead>
                      <TableHead align="end">Won</TableHead>
                      <TableHead align="end">Sets</TableHead>
                      <TableHead align="end">Pts</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      ['Ferri / Costa', 3, '6–1', 9],
                      ['Belli / Sato', 2, '5–3', 6],
                      ['Lindqvist / Holm', 1, '3–4', 3],
                    ].map(([pair, won, sets, pts]) => (
                      <TableRow key={String(pair)}>
                        <TableCell><Text variant="strong">{pair}</Text></TableCell>
                        <TableCell align="end">{won}</TableCell>
                        <TableCell align="end">{sets}</TableCell>
                        <TableCell align="end">{pts}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </Column>
          </Page>
        ) : (
          <Page>
            <Column gap="md">
              {desktop ? <Heading size="page" level={2}>{place === 'live' ? 'Live courts' : 'Order of play'}</Heading> : null}
              {MATCHES.filter((m) => place === 'schedule' || m.live).map((match) => (
                <Card
                  key={match.id}
                  title={match.pair}
                  description={`${match.court} · ${match.state}`}
                  end={<Badge tone={match.live ? 'spot' : undefined} variant={match.live ? 'default' : 'secondary'}>{match.score}</Badge>}
                  onClick={() => notify(`${match.court}: ${match.score}`)}
                />
              ))}
            </Column>
          </Page>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function MatchdayScoreboardApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><MatchdayInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 7. Almanac — `frame="reading"` (`measure="prose"`, plus `measure="full"` on the article place for `ReadingLayout`).

export const READING_PLACES = [
  { id: 'article', label: 'Measure & rhythm', icon: 'library', measure: 'full' },
  { id: 'glossary', label: 'Glossary', icon: 'notebook' },
  { id: 'colophon', label: 'Colophon', icon: 'info' },
] as const satisfies readonly ThemePlace[]

const ALMANAC_NOTES = [
  { id: 'almanac-fn-1', text: 'A 65-character measure keeps the eye from losing the next line on the return sweep.' },
] as const

function AlmanacReadingInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(READING_PLACES, controlled, onPlaceChange)
  const [bookmarked, setBookmarked] = useExampleState('almanac-saved', false)
  const { notices, notify, dismiss } = useNotices()

  return (
    <>
      <ThemeShell
        frame="reading"
        desktop={desktop}
        animated={animated}
        brand="Almanac"
        places={READING_PLACES}
        place={place}
        onPlaceChange={setPlace}
        pageHead={{ collapse: true, level: 2 }}
        tools={
          <>
            <ToolbarButton
              label={bookmarked ? 'Saved in reading list' : 'Save to reading list'}
              icon={<Icon name="favorite" />}
              pressed={bookmarked}
              onClick={() => {
                setBookmarked((b) => !b)
                notify(bookmarked ? 'Removed from reading list.' : 'Saved to reading list.')
              }}
            />
            <SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />
          </>
        }
      >
        {place === 'article' ? (
          <Page wide>
            <ReadingLayout
              asideLabel="Article metadata"
              header={
                <ArticleHeader
                  headingLevel={2}
                  kicker="Typography handbook"
                  title="Setting long prose so the eye never loses its line"
                  lead="Controls ask to be scanned in a glance; an article asks for quiet margins, a steady measure and an outline that stays in sight."
                  meta={<span><strong>Clara Moretti</strong> · Revised December · 4 min read</span>}
                />
              }
              index={
                <OnThisPage
                  items={[
                    { id: 'almanac-measure', title: 'One column of sixty-five characters' },
                    { id: 'almanac-aside', title: 'Facts beside, folded on a phone' },
                  ]}
                />
              }
              aside={
                <Infobox
                  title="Chapter spec"
                  items={[
                    { name: 'Measure', value: '65 ch' },
                    { name: 'Beside threshold', value: '840 px' },
                    { name: 'Status', value: 'Published' },
                  ]}
                />
              }
              footer={
                <>
                  <Footnotes items={ALMANAC_NOTES} />
                  <PageTurn
                    next={{ title: 'Glossary of page terms', onClick: () => setPlace('glossary') }}
                  />
                </>
              }
            >
              <Prose size="lg">
                <h2 id="almanac-measure">One column of sixty-five characters</h2>
                <p>
                  When a window grows wide, stretching a paragraph across the whole screen forces the reader to track back across a long span of paper<FootnoteRef id="almanac-fn-1" number={1} />. Keeping the prose column fixed leaves room beside it for the outline.
                </p>
                <PullQuote cite="Sigrid screen rules">An interface is scanned; a handbook page is read whole.</PullQuote>
                <h2 id="almanac-aside">Facts beside, folded on a phone</h2>
                <p>
                  Under 840 pixels of content width, the outline folds into a closed disclosure above the text and the infobox moves cleanly below the article so nothing clips.
                </p>
                <Note title="Try narrowing the preview">Switch to Phone 390 px to watch ReadingLayout fold its outline automatically.</Note>
              </Prose>
            </ReadingLayout>
          </Page>
        ) : (
          <Page>
            <Column gap="lg">
              {desktop ? <Heading size="page" level={2}>{place === 'glossary' ? 'Glossary' : 'Colophon'}</Heading> : null}
              <Card title={place === 'glossary' ? 'Terms on the prose measure' : 'Edition notes'}>
                <DescriptionList
                  items={
                    place === 'glossary'
                      ? [
                          { name: 'Measure', value: 'Width of a line of type in characters (65 ch).' },
                          { name: 'Lead', value: 'Opening summary paragraph below the title.' },
                          { name: 'Infobox', value: 'Key-value reference block beside or after prose.' },
                        ]
                      : [
                          { name: 'Frame preset', value: 'FrameShell frame="reading" (measure: prose)' },
                          { name: 'Navigation', value: 'Sidebar on wide windows, BottomTabs on 390 px' },
                        ]
                  }
                />
              </Card>
            </Column>
          </Page>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function AlmanacReadingApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><AlmanacReadingInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 8. Triage Focus — `frame="focus"` (`nav="drawer"`, `measure="page"`, `Page fit`, `SheetPile`, `NavPages`).

export const FOCUS_PLACES = [
  { id: 'triage', label: 'Triage', icon: 'focus' },
  { id: 'pile', label: 'Stages', icon: 'layers' },
  { id: 'drill', label: 'Playbooks', icon: 'structure' },
] as const satisfies readonly ThemePlace[]

const TRIAGE_CARDS = [
  { id: 'c1', title: 'Approve travel reimbursement for Porto workshop', from: 'Marta Riva · € 340', detail: 'Receipts attached for rail and two nights near São Bento.' },
  { id: 'c2', title: 'Confirm print run quantity for winter catalogue', from: 'Edizioni Levante · 1,500 copies', detail: 'Paper stock reserved until Friday 18:00.' },
  { id: 'c3', title: 'Assign reviewer for accessibility audit', from: 'Core UI · Release 0.52', detail: 'Check RTL keyboard round across all twelve frame presets.' },
] as const

function TriageFocusInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(FOCUS_PLACES, controlled, onPlaceChange)
  const [bucket, setBucket] = useExampleState<'inbox' | 'later'>('focus-bucket', 'inbox')
  const [index, setIndex] = useExampleState('focus-index', 0)
  const [sheet, setSheet] = useExampleState('focus-sheet', 'capture')
  const [stack, setStack] = React.useState<readonly NavPage[]>([{ id: 'root', title: 'Playbooks' }])
  const { notices, notify, dismiss } = useNotices()

  const card = TRIAGE_CARDS[index % TRIAGE_CARDS.length]!
  const stepNumber = (index % TRIAGE_CARDS.length) + 1

  return (
    <>
      <ThemeShell
        frame="focus"
        desktop={desktop}
        animated={animated}
        brand="Triage Focus"
        places={FOCUS_PLACES}
        place={place}
        onPlaceChange={setPlace}
        pageHead={{ collapse: true, level: 2 }}
        tools={<SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />}
      >
        {place === 'triage' ? (
          <Page
            fit
            header={
              <Column gap="sm">
                <Split>
                  <ToggleGroup aria-label="Triage queue" value={bucket} onValueChange={(v) => v && setBucket(v as 'inbox' | 'later')} animated={animated}>
                    <ToggleGroupItem value="inbox">Arrivals</ToggleGroupItem>
                    <ToggleGroupItem value="later">Deferred</ToggleGroupItem>
                  </ToggleGroup>
                  <Text variant="note">{`${stepNumber} of ${TRIAGE_CARDS.length}`}</Text>
                </Split>
                <Progress aria-label="Triage progress" value={Math.round((stepNumber / TRIAGE_CARDS.length) * 100)} size="sm" />
              </Column>
            }
            footer={
              <Cluster justify="end" gap="sm">
                <Button variant="outline" onClick={() => { setIndex((n) => n + 1); notify('Deferred for tomorrow.') }}>Later</Button>
                <Button onClick={() => { setIndex((n) => n + 1); notify(`Approved: ${card.title}`) }}>Approve &amp; next</Button>
              </Cluster>
            }
          >
            <Card title={card.title} description={card.from}>
              <Text variant="soft">{card.detail}</Text>
            </Card>
          </Page>
        ) : place === 'pile' ? (
          <SheetPile
            aria-label="Workflow stages"
            value={sheet}
            onValueChange={setSheet}
            animated={animated}
            swipe
            items={[
              { value: 'capture', title: 'Capture', description: 'Quick intake notes', count: 3, icon: <Icon name="inbox" /> },
              { value: 'clarify', title: 'Clarify', description: 'Next concrete action', count: 2, tone: 'soft', icon: <Icon name="tasks" /> },
              { value: 'done', title: 'Done', description: 'Completed today', tone: 'accent', icon: <Icon name="checkCircle" /> },
            ]}
          >
            <Page>
              <Column gap="md">
                <Heading size="section" level={2}>{sheet === 'capture' ? 'Capture inbox' : sheet === 'clarify' ? 'Clarify next step' : 'Completed today'}</Heading>
                <Text variant="soft">Press any stacked sheet head at the foot to bring that stage up without leaving the focus frame.</Text>
              </Column>
            </Page>
          </SheetPile>
        ) : (
          <NavPages
            headingLevel={2}
            pages={stack}
            animated={animated}
            onBack={(to) => setStack((prev) => prev.slice(0, prev.findIndex((p) => p.id === to.id) + 1))}
          >
            {stack.length === 1 ? (
              <Column gap="xs">
                <SettingRow label="Morning review" description="Three prompts · 5 minutes" onClick={() => setStack([...stack, { id: 'morning', title: 'Morning review' }])} />
                <SettingRow label="Weekly reset" description="Clear waiting items every Friday" onClick={() => setStack([...stack, { id: 'weekly', title: 'Weekly reset' }])} />
              </Column>
            ) : (
              <Card title={stack[stack.length - 1]!.title} description="Step back via the header button, Alt + Left, or an edge swipe on touch.">
                <SettingRow label="Mute non-urgent pings while active" control={<Switch defaultChecked aria-label="Mute non-urgent pings" />} />
              </Card>
            )}
          </NavPages>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function TriageFocusApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><TriageFocusInner {...props} /></ShellFrame>
}

// ---------------------------------------------------------------------------------------------------------------------
// 9. Archive Directory — 7 places (`>5` → phone `Drawer`), `inspectorAt="sidebar"`, and foot `SelectionToolbar`.

export const DIRECTORY_PLACES = [
  { id: 'inbox', label: 'Intake', icon: 'inbox', count: 4, countLabel: 'new' },
  { id: 'assigned', label: 'Assigned', icon: 'account', count: 2, countLabel: 'yours' },
  { id: 'review', label: 'In review', icon: 'tasks' },
  { id: 'scheduled', label: 'Scheduled', icon: 'calendarDays' },
  { id: 'catalog', label: 'Catalog', icon: 'library' },
  { id: 'vendors', label: 'Vendors', icon: 'building' },
  { id: 'settings', label: 'Policies', icon: 'settings' },
] as const satisfies readonly ThemePlace[]

const RECORDS = [
  { id: 'REC-101', title: 'Municipal archive digitisation grant', owner: 'Giulia Conti', dept: 'Catalog', updated: 'Today' },
  { id: 'REC-102', title: 'Conservation lab climate sensor calibration', owner: 'Leo Santos', dept: 'Vendors', updated: 'Yesterday' },
  { id: 'REC-103', title: 'Loan agreement · Pinacoteca Nazionale', owner: 'Ada Marsh', dept: 'In review', updated: 'Mon' },
  { id: 'REC-104', title: 'Quarterly reading-room access ledger', owner: 'Noor Haddad', dept: 'Intake', updated: 'Sun' },
] as const

function ArchiveDirectoryInner({ scheme, onToggleScheme, desktop = true, place: controlled, onPlaceChange, animated = true }: BenchAppProps) {
  const [place, setPlace] = useControlledPlace(DIRECTORY_PLACES, controlled, onPlaceChange)
  const [selectedIds, setSelectedIds] = useExampleState<readonly string[]>('dir-checked', ['REC-101'])
  const [inspectedId, setInspectedId] = useExampleState('dir-inspected', 'REC-101')
  const [inspectorOpen, setInspectorOpen] = React.useState(desktop)
  const [query, setQuery] = useExampleState('dir-query', '')
  const firstCheckRef = React.useRef<HTMLInputElement>(null)
  const { notices, notify, dismiss } = useNotices()

  const currentPlace = DIRECTORY_PLACES.find((p) => p.id === place) ?? DIRECTORY_PLACES[0]!
  const visible = RECORDS.filter((r) => !query.trim() || `${r.title} ${r.owner} ${r.id}`.toLowerCase().includes(query.trim().toLowerCase()))
  const inspected = RECORDS.find((r) => r.id === inspectedId) ?? RECORDS[0]

  const toggleChecked = (id: string, on: boolean) => {
    setSelectedIds((prev) => (on ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)))
  }

  return (
    <>
      <ThemeShell
        frame="workspace"
        desktop={desktop}
        animated={animated}
        brand="Archive Directory"
        places={DIRECTORY_PLACES}
        place={place}
        onPlaceChange={setPlace}
        sidebarSearch
        search={{ label: 'Search records', placeholder: 'Filter dossiers…', shortcut: 'Ctrl K', value: query, onValueChange: setQuery }}
        inspectorAt="sidebar"
        inspector={
          <Inspector title={inspected.id} open={inspectorOpen} onOpenChange={setInspectorOpen} defaultWidth={248} animated={animated}>
            <Column gap="md">
              <Text variant="strong">{inspected.title}</Text>
              <DescriptionList
                items={[
                  { name: 'Owner', value: inspected.owner },
                  { name: 'Section', value: inspected.dept },
                  { name: 'Updated', value: inspected.updated },
                ]}
              />
            </Column>
          </Inspector>
        }
        actions={
          <SelectionToolbar
            aria-label="Selected dossiers"
            summary={selectedIds.length > 0 ? `${selectedIds.length} selected` : null}
            clearLabel="Clear selection"
            onClear={() => setSelectedIds([])}
            returnFocus={firstCheckRef}
          >
            <ToolbarButton label="Assign reviewer" icon={<Icon name="addUser" />} onClick={() => notify(`Assigned ${selectedIds.length} dossier(s).`)}>
              Assign
            </ToolbarButton>
            <ToolbarButton
              label="File selected"
              variant="default"
              icon={<Icon name="archive" />}
              onClick={() => {
                notify(`Filed ${selectedIds.length} dossier(s).`)
                setSelectedIds([])
              }}
            >
              File
            </ToolbarButton>
          </SelectionToolbar>
        }
        pageHead={{
          collapse: true,
          level: 2,
          end: (
            <Button variant="ghost" size="icon-sm" aria-label="Inspect dossier" onClick={() => setInspectorOpen(true)}>
              <Icon name="info" />
            </Button>
          ),
        }}
        tools={
          <>
            <ToolbarButton label="Toggle dossier inspector" icon={<Icon name="info" />} pressed={inspectorOpen} onClick={() => setInspectorOpen((v) => !v)} animated={animated} />
            <SchemeTool scheme={scheme} onToggleScheme={onToggleScheme} />
          </>
        }
      >
        <Page>
          <Column gap="lg">
            {desktop ? (
              <Split>
                <Column gap="xs">
                  <Heading size="page" level={2}>{currentPlace.label}</Heading>
                  <Text variant="note">Seven destinations use a Drawer on 390 px; the inspector docks beside the sidebar on wide windows.</Text>
                </Column>
              </Split>
            ) : null}
            <Card pad="sm">
              <ItemList aria-label={`${currentPlace.label} records`} divided>
                {visible.map((rec, index) => {
                  const checked = selectedIds.includes(rec.id)
                  return (
                    <ItemRow
                      key={rec.id}
                      control={
                        <Checkbox
                          ref={index === 0 ? firstCheckRef : undefined}
                          aria-label={`Select ${rec.id}`}
                          checked={checked}
                          onCheckedChange={(on) => toggleChecked(rec.id, on === true)}
                        />
                      }
                      title={rec.title}
                      description={`${rec.id} · ${rec.owner}`}
                      meta={rec.updated}
                      current={rec.id === inspected.id}
                      onClick={() => {
                        setInspectedId(rec.id)
                        if (desktop) setInspectorOpen(true)
                      }}
                    />
                  )
                })}
              </ItemList>
            </Card>
          </Column>
        </Page>
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />
    </>
  )
}

export function ArchiveDirectoryApp(props: BenchAppProps) {
  return <ShellFrame keysIn={props.keysIn}><ArchiveDirectoryInner {...props} /></ShellFrame>
}
