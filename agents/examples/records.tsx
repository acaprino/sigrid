// Needle: a collection of records. The first screen is the record on the turntable (`TurntablePlayer`): a spinning,
// A whole app in the toolkit's frame, written by hand (showcase/written/records.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// scrubbable vinyl disc with the sleeve printed on its label, a pivoting tonearm, live equalizer bars, odometer clock,
// rubber-band scrubber and transport controls, paired with the record's track list. The library is a list with the
// cover before each name; a press opens the record as a page, and from there it goes on the turntable.
// On a phone each screen begins with its own name (`PageHead`) and the views are tabs at the foot; in a window the app
// keeps its title bar and its sidebar, with the turntable beside the track list.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Badge, Button, Cell, Column, Grid, Heading, Icon, Picture, Split, Text, ToggleGroup, ToggleGroupItem, type IconName } from '@acaprino/sigrid/primitives'
import { DescriptionList, ItemList, ItemRow, Metric } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, Inspector, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'
import { TurntablePlayer, type AudioPlayerHandle, type TurntableTrack } from '@acaprino/sigrid/assemblies'

const APP_NAME = 'Needle'
const VIEWS = [
  { id: 'now', label: 'Turntable', icon: 'play' },
  { id: 'library', label: 'Library', icon: 'layers' },
  { id: 'week', label: 'Week', icon: 'stats' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

// The cover of a record, drawn here so the example needs no file: an app gives the address of its picture. Each is a
// ground and one figure in two more colours, as the sleeves of a small label are.
type Colours = readonly [string, string, string]
const FIGURES = {
  rings: ([, b, c]: Colours) => [150, 114, 78, 42].map((r, at) => `<circle cx="200" cy="200" r="${r}" fill="${at % 2 ? c : b}"/>`).join(''),
  horizon: ([, b, c]: Colours) => `<circle cx="200" cy="236" r="118" fill="${b}"/><rect y="250" width="400" height="150" fill="${c}"/><rect y="286" width="400" height="6" fill="${b}"/><rect y="318" width="400" height="10" fill="${b}"/><rect y="356" width="400" height="16" fill="${b}"/>`,
  bars: ([, b, c]: Colours) => [150, 250, 110, 300, 190, 240, 130].map((h, at) => `<rect x="${44 + at * 46}" y="${350 - h}" width="30" height="${h}" rx="15" fill="${at % 3 === 1 ? c : b}"/>`).join(''),
  waves: ([, b, c]: Colours) => [120, 180, 240, 300].map((y, at) => `<path d="M0 ${y}Q50 ${y - 44} 100 ${y}T200 ${y}T300 ${y}T400 ${y}V400H0Z" fill="${at % 2 ? c : b}"/>`).join(''),
  slope: ([, b, c]: Colours) => `<path d="M0 400V250L400 60V400Z" fill="${b}"/><circle cx="118" cy="122" r="58" fill="${c}"/>`,
  dots: ([, b, c]: Colours) => [0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3].map((col) => `<circle cx="${80 + col * 80}" cy="${80 + row * 80}" r="${row === 1 && col === 2 ? 34 : 24}" fill="${row === 1 && col === 2 ? c : b}"/>`)).join(''),
  corners: ([, b, c]: Colours) => `<circle cx="0" cy="400" r="270" fill="${b}"/><circle cx="400" cy="0" r="170" fill="${c}"/>`,
  steps: ([, b, c]: Colours) => [0, 1, 2, 3, 4].map((at) => `<rect x="${at * 80}" y="${320 - at * 60}" width="80" height="${80 + at * 60}" fill="${at === 3 ? c : b}"/>`).join(''),
} as const
const drawn = (figure: keyof typeof FIGURES, colours: Colours) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${colours[0]}"/>${FIGURES[figure](colours)}</svg>`)}`
// design-check-ignore-next-line color-value: the colours of eight sample covers, which are content
const COLOURS: Readonly<Record<string, Colours>> = { tide: ['#14324a', '#e9c46a', '#e76f51'], lanterns: ['#f2e8d5', '#d1495b', '#2e4057'], bus: ['#1d1b2f', '#7b6cf6', '#f4d35e'], salt: ['#e8e4dc', '#274c5e', '#d96c4f'], summer: ['#f6bd60', '#f7ede2', '#84a59d'], blue: ['#dfe8f1', '#2b4c7e', '#f08a5d'], orchard: ['#2f4f3a', '#f2d0a4', '#c8553d'], north: ['#f4f1ea', '#1f2a36', '#c44536'] }

const RECORDS = [
  { id: 'tide', title: 'Low Tide', artist: 'Marlow Quartet', year: 1974, figure: 'horizon', plays: 9, tracks: [['Harbour Lights', 252], ['Low Tide', 318], ['Gulls', 187], ['The Long Pier', 401], ['Ebb', 229]] },
  { id: 'lanterns', title: 'Paper Lanterns', artist: 'Ines Okafor', year: 2019, figure: 'dots', plays: 7, tracks: [['First Light', 204], ['Paper Lanterns', 243], ['Rooftops', 198], ['Nine Windows', 276], ['Kite String', 231]] },
  { id: 'bus', title: 'Night Bus', artist: 'The Halvorsens', year: 2022, figure: 'bars', plays: 6, tracks: [['Last Stop First', 221], ['Neon Laundry', 259], ['Night Bus', 305], ['Sleepers', 192], ['Depot', 284]] },
  { id: 'salt', title: 'Salt and Static', artist: 'Vera Lindqvist', year: 2016, figure: 'waves', plays: 4, tracks: [['Shortwave', 238], ['Salt', 211], ['Static', 263], ['A Borrowed Coat', 247], ['Ferry Song', 322]] },
  { id: 'summer', title: 'Second Summer', artist: 'Kite Season', year: 2021, figure: 'rings', plays: 4, tracks: [['Second Summer', 214], ['Lemonade Stand', 176], ['Bicycles', 233], ['Late Swim', 258], ['September', 291]] },
  { id: 'blue', title: 'Blue Hours', artist: 'Tomasz Reel Trio', year: 1968, figure: 'slope', plays: 3, tracks: [['Blue Hours', 367], ['Tram No. 4', 284], ['Quiet Corner', 312], ['Reel Time', 248], ['Closing', 339]] },
  { id: 'orchard', title: 'Orchard', artist: 'June Abbot', year: 2011, figure: 'corners', plays: 2, tracks: [['Windfall', 226], ['Orchard', 241], ['Ladder', 189], ['Cider Press', 264], ['Bare Branches', 302]] },
  { id: 'north', title: 'Northbound', artist: 'Field Engine', year: 2024, figure: 'steps', plays: 2, tracks: [['Signal Box', 197], ['Northbound', 276], ['Viaduct', 244], ['Sidings', 215], ['Terminus', 348]] },
] as const
type Disc = typeof RECORDS[number]
const cover = (disc: Disc) => drawn(disc.figure, COLOURS[disc.id] ?? COLOURS.tide!)
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const length = (disc: Disc) => `${Math.round(disc.tracks.reduce((sum, [, seconds]) => sum + seconds, 0) / 60)} min`

const ORDERS = [
  { id: 'recent', label: 'Recent' },
  { id: 'name', label: 'A to Z' },
  { id: 'year', label: 'Oldest' },
] as const
type OrderId = typeof ORDERS[number]['id']

export function App() {
  const [view, setView] = useState<ViewId>('now')
  const [playing, setPlaying] = useState<Disc>(RECORDS[0])
  const [track, setTrack] = useState(1)
  const [running, setRunning] = useState(false)
  const [order, setOrder] = useState<OrderId>('recent')
  // The record a row opened, and whether its page is shown: the page keeps its record while it closes.
  const [opened, setOpened] = useState<Disc>(RECORDS[1])
  const [detail, setDetail] = useState(false)
  const player = useRef<AudioPlayerHandle>(null)
  const position = useRef(0)

  const tracks = useMemo<readonly TurntableTrack[]>(
    () =>
      playing.tracks.map(([title, duration], index) => ({
        id: `${playing.id}-${index}`,
        title,
        artist: `${playing.artist} · ${playing.title}`,
        duration,
        artwork: cover(playing),
      })),
    [playing],
  )

  useEffect(() => {
    if (view === 'now' && position.current > 0) player.current?.seek(position.current)
  }, [view])

  const playTrack = (index: number) => {
    const next = ((index % playing.tracks.length) + playing.tracks.length) % playing.tracks.length
    position.current = 0
    setTrack(next)
    setRunning(true)
    player.current?.seek(0, true)
  }
  const putOn = (disc: Disc) => {
    position.current = 0
    setPlaying(disc)
    setTrack(0)
    setRunning(true)
    setDetail(false)
    setView('now')
  }

  const turntable = (
    <TurntablePlayer
      ref={player}
      tracks={tracks}
      trackIndex={track}
      autoPlay={running}
      onTrackChange={(index) => {
        position.current = 0
        setTrack(index)
      }}
      onPlayingChange={setRunning}
      onTimeChange={(seconds) => {
        position.current = seconds
      }}
    />
  )
  const tracklist = (
    <Column gap="sm">
      <Split>
        <Heading size="small" level={2}>On this record</Heading>
        <Text variant="note" numeric>{playing.year} · {length(playing)}</Text>
      </Split>
      <ItemList flush aria-label={`The tracks of ${playing.title}`}>
        {playing.tracks.map(([title, duration], index) => (
          <ItemRow key={title} title={title} meta={clock(duration)} current={index === track} onClick={() => playTrack(index)} />
        ))}
      </ItemList>
    </Column>
  )
  const now = <NowDeck player={turntable} tracklist={tracklist} />

  const sorted = [...RECORDS].sort((a, b) => (order === 'name' ? a.title.localeCompare(b.title) : order === 'year' ? a.year - b.year : 0))
  const orders = (
    <ToggleGroup aria-label="Order of the records" fill value={order} onValueChange={(id) => setOrder(id as OrderId)}>
      {ORDERS.map((item) => <ToggleGroupItem key={item.id} value={item.id}>{item.label}</ToggleGroupItem>)}
    </ToggleGroup>
  )
  // A record of a list: its cover before its name, who made it under it.
  const row = (disc: Disc, meta: string) => (
    <ItemRow
      key={disc.id}
      leading={<Picture src={cover(disc)} alt="" size="md" />}
      title={disc.title}
      description={disc.artist}
      meta={meta}
      end={disc === playing ? <Badge variant="secondary">{running ? 'Playing' : 'On the turntable'}</Badge> : undefined}
      onClick={() => { setOpened(disc); setDetail(true) }}
    />
  )
  const library = (
    <Column gap="lg" pad="lg" width="page">
      <ByWidth
        wide={
          <Split>
            <Heading size="page">Library</Heading>
            {orders}
          </Split>
        }
      />
      <ItemList flush aria-label="Records">{sorted.map((disc) => row(disc, String(disc.year)))}</ItemList>
    </Column>
  )

  const week = (
    <Column gap="xl" pad="lg" width="page">
      <ByWidth wide={<Heading size="page">This week</Heading>} />
      <Metric size="lg" variant="plain" label="Listened this week" value="6 h 12 min" delta={{ value: '+18%', direction: 'up', tone: 'neutral' }} caption="against last week" sparkline={[38, 52, 20, 61, 44, 85, 72]} />
      <Column gap="sm">
        <Heading size="small" level={2}>Most played</Heading>
        <ItemList flush aria-label="Most played this week">{RECORDS.slice(0, 5).map((disc) => row(disc, `${disc.plays} plays`))}</ItemList>
      </Column>
    </Column>
  )

  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  return (
    <AppShell
      contentLabel={viewLabel}
      inspector={
        <Inspector
          title={opened.title}
          open={detail && view !== 'now'}
          onOpenChange={setDetail}
          footer={
            <Button onClick={() => putOn(opened)}>
              <Icon name="play" /> Play this record
            </Button>
          }
        >
          <Column gap="lg">
            <Picture src={cover(opened)} alt={`The cover of ${opened.title}`} ratio="square" />
            <Column gap="xs">
              <Text variant="strong">{opened.artist}</Text>
              <Text variant="note">{opened.year} · {opened.tracks.length} tracks · {length(opened)}</Text>
            </Column>
            <DescriptionList values="end" aria-label={`The tracks of ${opened.title}`} items={opened.tracks.map(([title, duration]) => ({ name: title, value: clock(duration) }))} />
          </Column>
        </Inspector>
      }
      titleBar={
        <ByWidth
          wide={
            <TitleBar>
              <Toolbar aria-label={APP_NAME}>
                <ToolbarBrand name={APP_NAME} page={viewLabel} />
                <ToolbarSpacer />
              </Toolbar>
            </TitleBar>
          }
          narrow={
            view === 'now' ? <PageHead title="Turntable" description={`${running ? 'Playing' : 'Stopped'} · ${playing.title} · track ${track + 1} of ${playing.tracks.length}`} />
            : view === 'library' ? <PageHead title="Library" description={`${RECORDS.length} records`}>{orders}</PageHead>
            : <PageHead title="This week" description="30 November – 6 December" />
          }
        />
      }
      sidebar={
        <ByWidth
          wide={
            <Sidebar aria-label="Views">
              <SidebarGroup>
                {VIEWS.map((item) => (
                  <NavItem key={item.id} current={view === item.id} onClick={() => setView(item.id)} icon={<Icon name={item.icon} />}>
                    {item.label}
                  </NavItem>
                ))}
              </SidebarGroup>
            </Sidebar>
          }
        />
      }
      bottomBar={
        <ByWidth
          narrow={
            <BottomTabs aria-label="Views" value={view} onValueChange={(id) => setView(id as ViewId)}>
              {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
            </BottomTabs>
          }
        />
      }
    >
      {view === 'now' ? now : view === 'library' ? library : week}
    </AppShell>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, the title bar or the
// screen's own head. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}

// On a wide window the turntable and the track list sit side by side; on a rail or a phone they stack in one column.
function NowDeck({ player, tracklist }: { player: ReactNode; tracklist: ReactNode }) {
  const { sidebar } = useAppShell()
  if (sidebar === 'drawer') {
    return (
      <Column gap="lg" pad="lg" width="page">
        {player}
        {tracklist}
      </Column>
    )
  }
  return (
    <Column gap="lg" pad="lg" width="page">
      <Heading size="page">Turntable</Heading>
      {sidebar === 'full' ? (
        // Two columns of at least 17rem each where the width holds them, else one under the other: with large text
        // the track list goes under the player instead of being crushed beside it.
        <Grid min="md" gap="xl">
          <Cell align="start">{player}</Cell>
          {tracklist}
        </Grid>
      ) : (
        <>
          {player}
          {tracklist}
        </>
      )}
    </Column>
  )
}
