// Live Dreamdiver desktop example ("Daodan Studio"): built exclusively from Sigrid's
// `ThemeShell theme="dreamdiver"` and standard primitives, components, layout, reorder and assemblies.
import * as React from 'react'
import { useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { DEFAULT_WORDS, WordsProvider, type ThemeScheme } from '../src/index'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Page,
  Picture,
  ScrollArea,
  Separator,
  Switch,
  Text,
} from '../src/primitives'
import {
  ConfirmDialog,
  CopyButton,
  DescriptionList,
  Empty,
  FocusCard,
  ItemGroup,
  ItemList,
  ItemRow,
  Metric,
  SettingRow,
  Toasts,
  AudioPlayer,
  Lightbox,
  Transcript,
  type ToastItem,
  type AudioPlayerHandle,
  type LightboxImage,
  type TextMark,
  type TranscriptSegment,
  type TranscriptSpeaker,
} from '../src/components'
import {
  DocumentTab,
  DocumentTabs,
  StatusBar,
  StatusCell,
  ThemeShell,
  ToolbarButton,
  WindowControls,
  type ThemePlace,
} from '../src/layout'
import {
  Board,
  BoardCard,
  CommandPalette,
  CommandsProvider,
  KeyHints,
  LinesComposer,
  SwipeDeck,
  TurntablePlayer,
  UNDO_COMMAND,
  VoiceRecorder,
  useCommand,
  useCommandPalette,
  useInteractionUndo,
  type BoardColumn,
  type TurntableTrack,
} from '../src/assemblies'
import { Treemap, type TreemapItem } from '../src/components/Treemap'
import { ReorderList } from '../src/reorder'

export type DreamdiverPlaceId = 'triage' | 'board' | 'studio' | 'vault' | 'preferences'

const PLACES: readonly ThemePlace[] = [
  { id: 'triage', label: 'Triage', icon: 'tasks' },
  { id: 'board', label: 'Board', icon: 'structure' },
  { id: 'studio', label: 'Voice', icon: 'volume' },
  { id: 'vault', label: 'Vault', icon: 'layers' },
  { id: 'preferences', label: 'Suite', icon: 'sliders' },
]

type TriageTask = {
  readonly id: string
  readonly title: string
  readonly project: string
  readonly due: string
}

const INITIAL_TASKS: readonly TriageTask[] = [
  { id: 't-1', title: 'Send the kitchen measurements', project: 'Daodan', due: 'Today' },
  { id: 't-2', title: 'Approve winter sky preview pack', project: 'Xiox', due: 'Today' },
  { id: 't-3', title: 'Tag Muro plugin bundle v0.9', project: 'Muro', due: 'Tomorrow' },
  { id: 't-4', title: 'Archive October telemetry snapshots', project: 'Mukade', due: 'Fri' },
]

type ReviewCard = {
  readonly id: string
  readonly who: string
  readonly title: string
  readonly note: string
}

const INITIAL_DECK: readonly ReviewCard[] = [
  { id: 'd-1', who: 'Shinatama', title: 'Publish procedural sound pack', note: '7 Web Audio cues · calibrated peak' },
  { id: 'd-2', who: 'Muro', title: 'Enable zero-copy workspace clone', note: 'Cuts sub-agent boot from 1.9 s to 210 ms' },
  { id: 'd-3', who: 'Xiox', title: 'Pin Imago sheet corner radius', note: 'Matches Windows 11 native DWM frame' },
]

type BoardTask = { readonly id: string; readonly title: string; readonly suite: string; readonly owner: string }

const INITIAL_LANES: readonly BoardColumn<BoardTask>[] = [
  {
    id: 'queued',
    title: 'Queued',
    color: 'slate',
    items: [
      { id: 'b-1', title: 'Bundle offline font subset', suite: 'Daodan', owner: 'Maya' },
      { id: 'b-2', title: 'Calibrate tactile detent cues', suite: 'Shinatama', owner: 'Leo' },
    ],
  },
  {
    id: 'active',
    title: 'In progress',
    color: 'blue',
    items: [
      { id: 'b-3', title: 'Unify sheet status footer', suite: 'Xiox', owner: 'Ada' },
      { id: 'b-4', title: 'Audit contrast across 5 seeds', suite: 'Muro', owner: 'Noor' },
    ],
  },
  {
    id: 'shipped',
    title: 'Shipped',
    color: 'green',
    items: [{ id: 'b-5', title: 'Atomic undo stack (10 entries)', suite: 'Daodan', owner: 'Maya' }],
  },
]

const INITIAL_PRIORITIES = [
  { id: 'p-1', label: '1 · Native window drag & Snap Layouts', tag: 'Xiox' },
  { id: 'p-2', label: '2 · Zero-loss draft autosave', tag: 'Daodan' },
  { id: 'p-3', label: '3 · Procedural Web Audio cues', tag: 'Shinatama' },
  { id: 'p-4', label: '4 · Sandboxed git worktree runner', tag: 'Muro' },
]

const VAULT_TREEMAP: readonly TreemapItem[] = [
  { id: 'v-weights', label: 'Spectral weights', value: 6800, group: 'Models', kind: 'Models' },
  { id: 'v-atlas', label: 'Aurora sky tiles', value: 2400, group: 'Media', kind: 'Media' },
  { id: 'v-renders', label: 'December survey renders', value: 1120, group: 'Media', kind: 'Media' },
  { id: 'v-wavs', label: 'Voice note captures', value: 640, group: 'Audio', kind: 'Audio' },
  { id: 'v-cache', label: 'Stale build cache', value: 890, group: 'Cache', kind: 'Cache' },
  { id: 'v-index', label: 'Symbol & ephemeris index', value: 380, group: 'Cache', kind: 'Cache' },
]

const GALLERY_IMAGES: readonly LightboxImage[] = [
  { id: 'img-1', src: '/photos/azores.jpg', alt: 'Volcanic ridge above coastal clouds', caption: 'Azores station · Dawn calibration' },
  { id: 'img-2', src: '/photos/faroe.jpg', alt: 'Green sea cliffs under soft mist', caption: 'Faroe array · North horizon' },
  { id: 'img-3', src: '/photos/lofoten.jpg', alt: 'granite peaks over calm fjord water', caption: 'Lofoten relay · Winter solstice' },
  { id: 'img-4', src: '/photos/hebrides.jpg', alt: 'Open Atlantic headland at dusk', caption: 'Hebrides archive · Reference frame' },
]

const SPEAKERS: readonly TranscriptSpeaker[] = [
  { id: 'ada', name: 'Ada' },
  { id: 'leo', name: 'Leo' },
]

const CALL_SEGMENTS: readonly TranscriptSegment[] = [
  { id: 's1', start: 0, speaker: 'ada', text: 'All five suite apps now share one sheet frame on Imago.' },
  { id: 's2', start: 4, speaker: 'leo', text: 'Did the boxed keyboard hints and Z undo carry across every screen?' },
  { id: 's3', start: 9, speaker: 'ada', text: 'Yes — ten-deep undo stack at the root, zero confirm modals on reversible actions.' },
  { id: 's4', start: 14, speaker: 'leo', text: 'Perfect. Ship the Daodan release candidate tonight.' },
]

const SAMPLE_RATE = 8000

function makeWav(samples: Int16Array<ArrayBuffer>): Blob {
  const header = new DataView(new ArrayBuffer(44))
  const write = (at: number, s: string) => [...s].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)))
  write(0, 'RIFF')
  header.setUint32(4, 36 + samples.byteLength, true)
  write(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, SAMPLE_RATE, true)
  header.setUint32(28, SAMPLE_RATE * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  write(36, 'data')
  header.setUint32(40, samples.byteLength, true)
  return new Blob([header, samples], { type: 'audio/wav' })
}

function makeCallBlob(): Blob {
  const seconds = 18
  const samples = new Int16Array(SAMPLE_RATE * seconds)
  CALL_SEGMENTS.forEach((seg, idx) => {
    const end = (CALL_SEGMENTS[idx + 1]?.start ?? seconds) - 0.4
    const freq = seg.speaker === 'ada' ? 220 : 160
    for (let i = Math.floor(seg.start * SAMPLE_RATE); i < end * SAMPLE_RATE; i++) {
      const t = i / SAMPLE_RATE
      const env = Math.abs(Math.sin(t * 8.4 + idx)) * 0.75
      samples[i] = Math.round(Math.sin(2 * Math.PI * freq * t) * env * 8000)
    }
  })
  return makeWav(samples)
}

function makeTrackBlob(notes: readonly number[]): Blob {
  const samples = new Int16Array(SAMPLE_RATE * notes.length)
  notes.forEach((midi, sec) => {
    const freq = 440 * 2 ** ((midi - 69) / 12)
    for (let i = 0; i < SAMPLE_RATE; i++) {
      const t = i / SAMPLE_RATE
      const env = Math.min(1, t * 100) * (1 - t) ** 2.6
      samples[sec * SAMPLE_RATE + i] = Math.round(Math.sin(2 * Math.PI * freq * t) * env * 5200)
    }
  })
  return makeWav(samples)
}

const CAPTURE_PATTERNS: readonly { pattern: RegExp; color?: string }[] = [
  { pattern: /\b(?:today|tomorrow|friday|monday)\b/gi },
  { pattern: /@\w+/g, color: 'teal' },
]

function marksForCapture(text: string): TextMark[] {
  return CAPTURE_PATTERNS.flatMap(({ pattern, color }) =>
    [...text.matchAll(pattern)].map((m) => ({
      start: m.index ?? 0,
      end: (m.index ?? 0) + m[0].length,
      color,
    })),
  )
}

export type DreamdiverDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop?: boolean
  place?: DreamdiverPlaceId
  onPlaceChange?: (place: DreamdiverPlaceId) => void
  animated?: boolean
  keysIn?: string
}

function DreamdiverDemoInner({
  scheme,
  onToggleScheme,
  desktop = true,
  place: controlledPlace,
  onPlaceChange,
  animated = true,
}: DreamdiverDemoProps) {
  const [internalPlace, setInternalPlace] = React.useState<DreamdiverPlaceId>('triage')
  const place = controlledPlace ?? internalPlace
  const setPlace = React.useCallback((next: DreamdiverPlaceId) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }, [onPlaceChange])

  const titleLevel = useTitleLevel()
  const palette = useCommandPalette()
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  // Triage state
  const [focusDone, setFocusDone] = useExampleState('focusDone', false)
  const [tasks, setTasks] = useExampleState<readonly TriageTask[]>('tasks', INITIAL_TASKS)
  const [deck, setDeck] = useExampleState<readonly ReviewCard[]>('deck', INITIAL_DECK)
  const [deckStatus, setDeckStatus] = useExampleState('deckStatus', '3 suite proposals ready for review')
  const [captureDraft, setCaptureDraft] = useExampleState('captureDraft', 'Review @xiox window chrome today\nSync @muro skill catalog Friday')

  // Board & Reorder state
  const [lanes, setLanes] = useExampleState<readonly BoardColumn<BoardTask>[]>('lanes', INITIAL_LANES)
  const [priorities, setPriorities] = useExampleState('priorities', INITIAL_PRIORITIES)

  // Voice & Audio state
  const [callUrl, setCallUrl] = React.useState<string | null>(null)
  const [tracks, setTracks] = React.useState<readonly TurntableTrack[]>([])
  const [callTime, setCallTime] = React.useState(0)
  const playerRef = React.useRef<AudioPlayerHandle>(null)
  const [lastTake, setLastTake] = React.useState<string>('Record a quick voice note to review its waveform')

  // Vault state
  const [activeDoc, setActiveDoc] = useExampleState<'storage' | 'gallery'>('activeDoc', 'storage')
  const [selectedTile, setSelectedTile] = useExampleState<string>('selectedTile', 'v-cache')
  const [cachePurged, setCachePurged] = useExampleState('cachePurged', false)
  const [confirmPurge, setConfirmPurge] = React.useState(false)
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [lightboxIndex, setLightboxIndex] = React.useState(0)

  // Suite settings state
  const [prefs, setPrefs] = useExampleState('prefs', { nativeSnap: true, focusShield: true, backgroundIndex: true })

  React.useEffect(() => {
    if (place !== 'studio') return
    const cUrl = URL.createObjectURL(makeCallBlob())
    const t1 = URL.createObjectURL(makeTrackBlob([60, 64, 67, 71, 69, 67, 64, 60]))
    const t2 = URL.createObjectURL(makeTrackBlob([57, 60, 64, 69, 67, 64, 60, 57]))
    setCallUrl(cUrl)
    setTracks([
      { id: 'tr-1', src: t1, title: 'Imago Dawn', artist: 'Dreamdiver Synth', duration: 8, artwork: 0 },
      { id: 'tr-2', src: t2, title: 'Slate Horizon', artist: 'Shinatama Session', duration: 8, artwork: 1 },
    ])
    return () => {
      setCallUrl(null)
      setTracks([])
      URL.revokeObjectURL(cUrl)
      URL.revokeObjectURL(t1)
      URL.revokeObjectURL(t2)
    }
  }, [place])

  const interaction = useInteractionUndo({
    onOffer: (entry) =>
      setNotices((list) => [
        ...list.filter((n) => n.id !== entry.id),
        { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
      ]),
    onConsumed: (entry) => setNotices((list) => list.filter((n) => n.id !== entry.id)),
  })
  void interaction

  useCommand({ id: 'dreamdiver.go.triage', label: 'Go to Triage', group: 'Navigation', icon: <Icon name="tasks" />, when: place !== 'triage', run: () => setPlace('triage') })
  useCommand({ id: 'dreamdiver.go.board', label: 'Go to Board', group: 'Navigation', icon: <Icon name="structure" />, when: place !== 'board', run: () => setPlace('board') })
  useCommand({ id: 'dreamdiver.go.studio', label: 'Go to Voice', group: 'Navigation', icon: <Icon name="volume" />, when: place !== 'studio', run: () => setPlace('studio') })
  useCommand({ id: 'dreamdiver.go.vault', label: 'Go to Vault', group: 'Navigation', icon: <Icon name="layers" />, when: place !== 'vault', run: () => setPlace('vault') })
  useCommand({ id: 'dreamdiver.go.preferences', label: 'Go to Suite', group: 'Navigation', icon: <Icon name="sliders" />, when: place !== 'preferences', run: () => setPlace('preferences') })

  useCommand({
    id: 'dreamdiver.scheme',
    label: scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme',
    group: 'Look',
    keys: 'Ctrl+Shift+L',
    icon: <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />,
    run: onToggleScheme,
  })

  const completeTask = (task: TriageTask) => {
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    const noticeId = `task-${task.id}`
    setNotices((list) => [
      ...list.filter((n) => n.id !== noticeId),
      {
        id: noticeId,
        text: `Completed “${task.title}”`,
        undo: {
          label: 'Undo',
          onClick: () => {
            setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev : [task, ...prev]))
            setNotices((cur) => cur.filter((n) => n.id !== noticeId))
          },
        },
      },
    ])
  }

  const moveBoardItem = (id: string, columnId: string, beforeKey: string | null) => {
    setLanes((current) => {
      const source = current.find((lane) => lane.items.some((item) => item.id === id))
      const item = source?.items.find((it) => it.id === id)
      const dest = current.find((lane) => lane.id === columnId)
      if (!item || !dest) return current
      const next = dest.items.filter((it) => it.id !== id)
      const before = next.findIndex((it) => it.id === beforeKey)
      next.splice(before < 0 ? next.length : before, 0, item)
      return current.map((lane) => {
        if (lane === dest) return { ...lane, items: next }
        if (lane === source) return { ...lane, items: lane.items.filter((it) => it.id !== id) }
        return lane
      })
    })
  }

  const visibleVaultItems = React.useMemo(
    () => (cachePurged ? VAULT_TREEMAP.filter((item) => item.id !== 'v-cache') : VAULT_TREEMAP),
    [cachePurged],
  )

  const placesWithCounts = React.useMemo<readonly ThemePlace[]>(
    () => PLACES.map((p) => (p.id === 'triage' && tasks.length > 0 ? { ...p, count: tasks.length } : p)),
    [tasks.length],
  )


  return (
    <>
      <ThemeShell
        frame="suite"
        pageHead={{ level: titleLevel }}
        desktop={desktop}
        animated={animated}
        brand={{ name: 'Daodan Studio', page: [PLACES.find((p) => p.id === place)?.label ?? 'Triage'] }}
        places={placesWithCounts}
        place={place}
        onPlaceChange={(id) => setPlace(id as DreamdiverPlaceId)}
        contentLabel={PLACES.find((p) => p.id === place)?.label ?? 'Daodan Studio'}
        windowControls={
          desktop ? (
            <div inert aria-hidden="true" className="flex self-stretch">
              <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
            </div>
          ) : undefined
        }
        tools={
          <>
            <ToolbarButton
              variant="quiet"
              label="Command palette"
              shortcut="Ctrl K"
              icon={<Icon name="search" />}
              onClick={() => palette.setOpen(true)}
            >
              Commands
            </ToolbarButton>
            <ToolbarButton
              variant="quiet"
              label={scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme'}
              icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
              onClick={onToggleScheme}
            />
          </>
        }
        status={
          <StatusBar aria-label="Suite status">
            <StatusCell tone="success">IMAGO HOST · READY</StatusCell>
            <StatusCell><Count figure value={tasks.length} showZero /> OPEN</StatusCell>
            <StatusCell>{cachePurged ? '11.3 GB USED' : '12.2 GB USED'}</StatusCell>
            <StatusCell end>
              <KeyHints ids={['dreamdiver.scheme', UNDO_COMMAND]} />
            </StatusCell>
          </StatusBar>
        }
      >
        {desktop && place !== 'triage' ? <PlaceTitle>{PLACES.find((p) => p.id === place)?.label}</PlaceTitle> : null}
        {place === 'triage' ? (
          <ScrollArea aria-label="Daodan workspace" fill>
            <Page wide>
              <div className="grid gap-6 @3xl/content:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.95fr)]">
                <div data-primary-region="" className="min-w-0">
                  <Column gap="lg">
                    <Heading level={desktop ? titleLevel : 2} size="section">Today in Daodan</Heading>

                    <FocusCard
                      eyebrow="Next in focus"
                      badge={focusDone ? 'Done' : '25 min block'}
                      title={focusDone ? 'Imago release sign-off complete' : 'Sign off Imago 2.4 native frame'}
                      actions={[
                        {
                          id: 'complete-focus',
                          label: focusDone ? 'Reopen focus' : 'Mark complete',
                          icon: <Icon name="check" />,
                          primary: !focusDone,
                          onClick: () => setFocusDone((prev) => !prev),
                        },
                      ]}
                    >
                      <Text variant="soft">
                        Verify rounded sheet elevation, bold top tabs, and ten-deep Z undo across Windows and macOS hosts.
                      </Text>
                    </FocusCard>

                    <ItemGroup
                      title="Other due tasks"
                      icon={<Icon name="tasks" />}
                      count={tasks.length}
                      prominent
                      flush
                      animated={animated}
                      sticky
                    >
                      {tasks.length === 0 ? (
                        <Empty
                          icon={<Icon name="check" />}
                          title="All due tasks cleared"
                          action={
                            <Button variant="outline" size="sm" onClick={() => setTasks(INITIAL_TASKS)}>
                              Restore sample tasks
                            </Button>
                          }
                        />
                      ) : (
                        <div className="@container/tasks">
                          {/* The first track reserves the checkbox column of each task row, the last one its chevron. */}
                          <div aria-hidden="true" className="hidden grid-cols-[calc(4.5*var(--spacing))_minmax(0,1fr)_calc(24*var(--spacing))_calc(22*var(--spacing))_calc(3.5*var(--spacing))] gap-3 border-b border-line py-2 text-xs text-ink-mute @lg/tasks:grid">
                            <span className="col-start-2">Task</span><span>Project</span><span className="text-end">Due</span>
                          </div>
                          <ItemList aria-label="Other due tasks" flush divided animated={animated}>
                            {tasks.map((task) => (
                              <ItemRow
                                key={task.id}
                                title={
                                  <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 @lg/tasks:grid-cols-[minmax(0,1fr)_calc(24*var(--spacing))_calc(22*var(--spacing))]">
                                    <span className="whitespace-normal font-medium text-ink">{task.title}</span>
                                    <span className="col-start-1 row-start-2 truncate text-xs text-ink-mute @lg/tasks:col-start-2 @lg/tasks:row-start-1">
                                      <span className="sr-only">Project </span>{task.project}
                                    </span>
                                    <span className="col-start-2 row-start-1 text-end @lg/tasks:col-start-3">
                                      <span className="sr-only">Due </span>
                                      <Text variant="note" tone={task.due === 'Today' ? 'spot' : undefined}>{task.due}</Text>
                                    </span>
                                  </span>
                                }
                                onClick={() => completeTask(task)}
                                control={
                                  <Checkbox
                                    aria-label={`Complete “${task.title}”`}
                                    checked={false}
                                    onCheckedChange={() => completeTask(task)}
                                    animated={animated}
                                  />
                                }
                              />
                            ))}
                          </ItemList>
                        </div>
                      )}
                    </ItemGroup>
                  </Column>
                </div>

                <Column gap="lg">
                  <div data-primary-region="" className="min-w-0">
                    <Column gap="sm">
                      <Cluster justify="between" align="center">
                        <Heading level={2} size="card">Proposal deck</Heading>
                        <Text variant="note">{deckStatus}</Text>
                      </Cluster>
                      <SwipeDeck
                        label="Suite proposals"
                        items={deck}
                        animated={animated}
                        getKey={(item) => item.id}
                        getLabel={(item) => `${item.who}: ${item.title}`}
                        leftLabel="Defer"
                        rightLabel="Approve"
                        leftIcon="close"
                        rightIcon="check"
                        onSwipe={(item, dir) => {
                          setDeck((prev) => prev.filter((c) => c.id !== item.id))
                          setDeckStatus(`${item.who}: ${dir === 'right' ? 'approved' : 'deferred'}`)
                        }}
                        empty={
                          <Empty
                            title="All proposals triaged"
                            action={
                              <Button variant="outline" size="sm" onClick={() => setDeck(INITIAL_DECK)}>
                                Reload proposals
                              </Button>
                            }
                          />
                        }
                      >
                        {(item) => (
                          <>
                            <Badge variant="secondary">{item.who}</Badge>
                            <Heading level={3} size="card">{item.title}</Heading>
                            <Text variant="soft">{item.note}</Text>
                          </>
                        )}
                      </SwipeDeck>
                    </Column>
                  </div>

                  <div data-primary-region="" className="min-w-0">
                    <Column gap="xs">
                      <Heading level={2} size="card">Multi-line capture</Heading>
                      <LinesComposer
                        value={captureDraft}
                        onValueChange={setCaptureDraft}
                        marks={marksForCapture(captureDraft)}
                        placeholder="One task per line — @suite and day names highlight automatically…"
                        primary={{
                          label: 'Add lines to Triage',
                          run: (raw) => {
                            const added = raw
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean)
                              .map((line, idx) => ({
                                id: `cap-${Date.now()}-${idx}`,
                                title: line,
                                project: 'Daodan',
                                due: 'Today',
                              }))
                            if (added.length > 0) setTasks((prev) => [...added, ...prev])
                            setCaptureDraft('')
                          },
                        }}
                        animated={animated}
                      />
                    </Column>
                  </div>
                </Column>
              </div>
            </Page>
          </ScrollArea>
        ) : place === 'board' ? (
          <ScrollArea aria-label="Daodan workspace" fill>
            <Page>
              <Column gap="xl">
                <Column gap="sm">
                  <Heading level={2} size="card">Suite release Kanban</Heading>
                  <Board
                    aria-label="Suite release board"
                    columns={lanes.map((l) => ({ ...l, count: l.items.length }))}
                    getKey={(item) => item.id}
                    onItemReorder={moveBoardItem}
                    animated={animated}
                    renderItem={(item, { moveAction }) => (
                      <BoardCard
                        title={item.title}
                        facts={[{ text: item.suite }, { text: item.owner }]}
                        actions={moveAction?.(item.title)}
                      />
                    )}
                  />
                </Column>

                <Card title="Milestone priority order" description="Drag any handle or press Space + Up/Down arrows to reorder">
                  <ReorderList
                    aria-label="Milestone priorities"
                    items={priorities}
                    itemId={(it) => it.id}
                    itemName={(it) => it.label}
                    onReorder={setPriorities}
                    animated={animated}
                  >
                    {(it) => (
                      <Cluster justify="between" align="center" fill>
                        <Text>{it.label}</Text>
                        <Badge variant="secondary">{it.tag}</Badge>
                      </Cluster>
                    )}
                  </ReorderList>
                </Card>
              </Column>
            </Page>
          </ScrollArea>
        ) : place === 'studio' ? (
          <ScrollArea aria-label="Daodan workspace" fill>
            <Page>
              <Column gap="lg">
                <div className="grid gap-4 @3xl/content:grid-cols-2">
                  <Column gap="sm">
                    <Cluster justify="between" align="center">
                      <Heading level={2} size="card">Voice note capture</Heading>
                      <Text variant="note">{lastTake}</Text>
                    </Cluster>
                    <VoiceRecorder
                      animated={animated}
                      onSend={(take) => setLastTake(`Saved ${take.duration}s voice memo`)}
                    />
                  </Column>

                  <Card pad="lg" gap="md">
                    {callUrl ? (
                      <AudioPlayer
                        plain
                        ref={playerRef}
                        src={callUrl}
                        label="Suite standup recording"
                        title="Imago 2.4 architecture review"
                        subtitle="Ada & Leo · 18 s"
                        duration={18}
                        onTimeChange={setCallTime}
                        animated={animated}
                      />
                    ) : null}
                    <Separator />
                    <div className="flex h-48 min-h-0 flex-col">
                      <Transcript
                        label="Standup transcript"
                        segments={CALL_SEGMENTS}
                        speakers={SPEAKERS}
                        time={callTime}
                        onSeek={(sec) => playerRef.current?.seek(sec, true)}
                      />
                    </div>
                  </Card>
                </div>

                {tracks.length > 0 ? (
                  <Column gap="sm">
                    <Heading level={2} size="card">Reference soundtracks</Heading>
                    <TurntablePlayer tracks={tracks} animated={animated} />
                  </Column>
                ) : null}
              </Column>
            </Page>
          </ScrollArea>
        ) : place === 'vault' ? (
          <ScrollArea aria-label="Daodan workspace" fill>
            <Page>
              <Column gap="lg">
                <DocumentTabs
                  aria-label="Vault views"
                  value={activeDoc}
                  onValueChange={(v) => (v === 'storage' || v === 'gallery') && setActiveDoc(v)}
                >
                  <DocumentTab value="storage" icon={<Icon name="layers" />}>
                    Storage map
                  </DocumentTab>
                  <DocumentTab value="gallery" icon={<Icon name="show" />}>
                    Observatory media ({GALLERY_IMAGES.length})
                  </DocumentTab>
                </DocumentTabs>

                {activeDoc === 'storage' ? (
                  <Column gap="md">
                    <Grid min="sm" gap="md">
                      <Metric label="Allocated workspace" value={cachePurged ? '11.34 GB' : '12.23 GB'} caption="6 suite volumes" />
                      <Metric label="Reclaimable cache" value={cachePurged ? '0 MB' : '890 MB'} delta={{ value: cachePurged ? 'Clean' : 'Ready to purge', direction: 'down', tone: 'success' }} />
                    </Grid>

                    <Card
                      title="Disk share by module"
                      description="Select any tile to inspect its footprint"
                      end={
                        !cachePurged ? (
                          <Cluster gap="xs">
                            <Button
                              variant="destructive"
                              size="sm"
                              hold
                              holdText="Holding purge…"
                              confirmText="Cache reclaimed"
                              animated={animated}
                              onAction={() => {
                                setCachePurged(true)
                                setSelectedTile('v-weights')
                              }}
                            >
                              Hold to purge
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setConfirmPurge(true)}>
                              <Icon name="trash" />
                              Reclaim 890 MB cache
                            </Button>
                          </Cluster>
                        ) : (
                          <Badge tone="success">Cache reclaimed</Badge>
                        )
                      }
                    >
                      <Treemap
                        aria-label="Suite storage footprint"
                        items={visibleVaultItems}
                        selected={selectedTile}
                        onSelect={setSelectedTile}
                        formatValue={(mb) => (mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${mb} MB`)}
                      />
                    </Card>

                    <ConfirmDialog
                      open={confirmPurge}
                      onOpenChange={setConfirmPurge}
                      title="Purge stale build cache?"
                      description="Removes 890 MB of intermediate artifacts. Active models and media renders stay untouched."
                      confirmLabel="Purge cache"
                      onConfirm={() => {
                        setCachePurged(true)
                        setSelectedTile('v-weights')
                      }}
                    />
                  </Column>
                ) : (
                  <Column gap="md">
                    <Grid min="sm" gap="md">
                      {GALLERY_IMAGES.map((img, idx) => (
                        <Card
                          key={img.id}
                          title={img.caption}
                          media={
                            <div className="relative">
                              <Picture src={img.src} alt={img.alt} ratio="wide" />
                              <div className="absolute right-2.5 bottom-2.5">
                                <Button
                                  variant="outline"
                                  size="xs"
                                  shape="pill"
                                  glass="dark"
                                  animated={animated}
                                  onClick={() => {
                                    setLightboxIndex(idx)
                                    setLightboxOpen(true)
                                  }}
                                >
                                  <Icon name="zoomIn" />
                                  Inspect
                                </Button>
                              </div>
                            </div>
                          }
                        >
                          <Text variant="caption">Open full frame in Lightbox</Text>
                        </Card>
                      ))}
                    </Grid>
                    <Lightbox
                      open={lightboxOpen}
                      onOpenChange={setLightboxOpen}
                      title="Observatory reference frames"
                      images={GALLERY_IMAGES}
                      index={lightboxIndex}
                      onIndexChange={setLightboxIndex}
                      animated={animated}
                    />
                  </Column>
                )}
              </Column>
            </Page>
          </ScrollArea>
        ) : (
          <ScrollArea aria-label="Daodan workspace" fill>
            <Page>
              <Grid min="lg" gap="lg">
                <Card title="Imago host behaviour" description="Shared native window & ADHD protection">
                  <Column gap="xs">
                    <SettingRow
                      label="Native Snap Layouts & DWM sheet"
                      description="Keep window drag regions and rounded work sheet synced"
                      control={
                        <Switch
                          bouncy
                          aria-label="Native Snap Layouts"
                          checked={prefs.nativeSnap}
                          onCheckedChange={(v) => setPrefs((p) => ({ ...p, nativeSnap: v }))}
                          animated={animated}
                        />
                      }
                    />
                    <SettingRow
                      label="Focus shield during active blocks"
                      description="Hold non-urgent suite pings in Triage"
                      control={
                        <Switch
                          bouncy
                          aria-label="Focus shield"
                          checked={prefs.focusShield}
                          onCheckedChange={(v) => setPrefs((p) => ({ ...p, focusShield: v }))}
                          animated={animated}
                        />
                      }
                    />
                    <SettingRow
                      label="Background symbol & asset indexing"
                      description="Run scans without locking the active sheet"
                      control={
                        <Switch
                          bouncy
                          aria-label="Background indexing"
                          checked={prefs.backgroundIndex}
                          onCheckedChange={(v) => setPrefs((p) => ({ ...p, backgroundIndex: v }))}
                          animated={animated}
                        />
                      }
                    />
                  </Column>
                </Card>

                <Card title="Theme profile" description="Generic Dreamdiver theme specification" gap="md">
                  <DescriptionList
                    items={[
                      { name: 'Frame', value: 'Sheet · bold top tabs · tall status bar' },
                      { name: 'Controls & keys', value: '32px compact · boxed shortcuts' },
                      { name: 'Icon & sound packs', value: 'DREAMDIVER_ICONS · corporate cues' },
                      { name: 'Undo depth', value: '10 actions (press Z outside fields)' },
                    ]}
                  />
                  <Cluster justify="end" gap="xs" wrap>
                    <CopyButton
                      value="IMAGO-24-DAODAN"
                      label="Copy host ID"
                      copiedLabel="Copied"
                      showLabel
                      confirmFill
                      variant="outline"
                      size="sm"
                    />
                    <Button
                      morph
                      size="sm"
                      confirmText="Host synced"
                      animated={animated}
                      onAction={async () => {
                        await new Promise((resolve) => setTimeout(resolve, 750))
                      }}
                    >
                      Sync host
                    </Button>
                  </Cluster>
                </Card>
              </Grid>
            </Page>
          </ScrollArea>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} animated={animated} />
    </>
  )
}

export function DreamdiverDemo(props: DreamdiverDemoProps) {
  return (
    <WordsProvider words={DEFAULT_WORDS}>
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <DreamdiverDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
