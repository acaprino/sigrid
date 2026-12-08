// Stride: the runs of one person. The first screen has one protagonist, how far this week has gone toward its target,
// A whole app in the toolkit's frame, written by hand (showcase/written/stride.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// as a large ring; under it the recent runs, a plain list with the route of each before its name. A press opens the run
// as a page of the stack (`NavPages`: its title, the way back, and a swipe from the edge on a phone); then its route on
// a map, the three figures of a run (distance, pace, time), and the splits, one bar for each kilometre, the fastest in
// the accent and named in words. The one solid action is at the foot: keep the run, which a notice can take back.
// On a phone the views are tabs at the foot; in a window the app keeps its title bar and its sidebar.
import { useState, type ReactNode } from 'react'
import { Badge, Button, Card, Cell, Cluster, Column, Icon, Picture, Progress, ProgressRing, Section, Text, type IconName } from '@acaprino/sigrid/primitives'
import { DescriptionList, ItemList, ItemRow, Metric, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, NavItem, NavPages, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell, type NavPage } from '@acaprino/sigrid/layout'
import { CommandsProvider, useInteractionUndo } from '@acaprino/sigrid/assemblies'

const APP_NAME = 'Stride'
const VIEWS = [
  { id: 'runs', label: 'Runs', icon: 'stats' },
  { id: 'records', label: 'Records', icon: 'trophy' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

const WEEK_TARGET = 30

// The map of a run, drawn here so the example needs no file and no map service: the streets, two parks, the river, the
// route in the app's colour with a mark at every second kilometre, the start in green and the finish dark. An app
// gives the address of the map its service draws.
// design-check-ignore-next-line color-value: the colours of a sample map, which are content
const INK = { ground: '#eef0ea', park: '#d5e6c8', water: '#c9dcea', street: '#ffffff', minor: '#f7f8f4', route: '#e0582b', start: '#2f9e6e', end: '#1f1f1f', mark: '#ffffff' }
const STREETS = ['M-200 80L600 22', 'M-200 160L600 100', 'M-200 235L600 185', 'M53 -200L139 470', 'M180 -200L234 470', 'M299 -200L331 470']
const LANES = ['M-200 120L600 62', 'M-200 200L600 142', 'M118 -200L182 470', 'M244 -200L276 470', 'M356 -200L378 470']
type Point = readonly [number, number]
type Route = { path: string; start: Point; end: Point; marks: readonly (readonly [number, number, string])[] }
// The square around a route, for the small picture before its name: the route is what it shows.
const around = ({ path, start, end }: Route) => {
  const numbers = path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  const xs = [start[0], end[0], ...numbers.filter((_, i) => i % 2 === 0)]
  const ys = [start[1], end[1], ...numbers.filter((_, i) => i % 2 === 1)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const side = Math.max(x1 - x0, y1 - y0) + 48
  return `${(x0 + x1 - side) / 2} ${(y0 + y1 - side) / 2} ${side} ${side}`
}
const map = (route: Route, small = false) => {
  const { path, start, end, marks } = route
  // A small picture draws the route and its ends thicker, and leaves the marks out: at 56px they could not be read.
  const [line, ring, dot] = small ? [14, 22, 16] : [5, 9, 7]
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${small ? around(route) : '0 0 400 260'}" preserveAspectRatio="xMidYMid slice"><rect x="-200" y="-200" width="800" height="670" fill="${INK.ground}"/><path d="M-200 250Q120 205 240 238T600 226V470H-200Z" fill="${INK.water}"/><path d="M20 165Q60 150 95 170L90 215Q50 226 25 205Z" fill="${INK.park}"/><path d="M275 95Q320 88 335 120L325 165Q285 172 268 140Z" fill="${INK.park}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${LANES.map((d) => `<path d="${d}" stroke="${INK.minor}" stroke-width="5"/>`).join('')}${STREETS.map((d) => `<path d="${d}" stroke="${INK.street}" stroke-width="9"/>`).join('')}<path d="${path}" stroke="${INK.mark}" stroke-width="${ring}"/><path d="${path}" stroke="${INK.route}" stroke-width="${line}"/></g>${small ? '' : marks.map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="9" fill="${INK.mark}" stroke="${INK.route}" stroke-width="2"/><text x="${x}" y="${y + 3.5}" font-family="system-ui, sans-serif" font-size="10" font-weight="600" text-anchor="middle" fill="${INK.end}">${n}</text>`).join('')}<circle cx="${start[0]}" cy="${start[1]}" r="${dot}" fill="${INK.start}" stroke="${INK.mark}" stroke-width="${dot / 2.5}"/><circle cx="${end[0]}" cy="${end[1]}" r="${dot}" fill="${INK.end}" stroke="${INK.mark}" stroke-width="${dot / 2.5}"/></svg>`,
  )}`
}

type Run = {
  id: string
  title: string
  when: string
  weather: string
  place: string
  route: Route
  // The time of each kilometre in seconds; the last one may be a part of a kilometre (`last`, in km), and its time is
  // then the pace it was run at.
  splits: readonly number[]
  last?: number
}
// The runs of this week, the newest first.
const RUNS: readonly Run[] = [
  {
    id: 'morning', title: 'Morning run', when: 'Thu, Nov 5 · 6:42 AM', weather: '11°C · Light wind', place: 'Along the river and round the east park',
    route: { path: 'M60 200C90 170 120 150 160 140S230 110 250 80S300 30 330 60S360 130 345 170S300 210 250 215S170 230 120 236', start: [60, 200], end: [120, 236], marks: [[176, 136, '2'], [338, 72, '4'], [262, 214, '6'], [154, 231, '8']] },
    splits: [331, 318, 309, 298, 306, 314, 312, 320, 326], last: 0.42,
  },
  {
    id: 'easy', title: 'Easy loop', when: 'Tue, Nov 3 · 8:15 AM', weather: '9°C · Still', place: 'Round the west park',
    route: { path: 'M60 200C40 170 60 140 100 150S150 200 120 220S80 232 74 220', start: [60, 200], end: [74, 220], marks: [[100, 150, '2'], [122, 218, '4']] },
    splits: [352, 347, 349, 344, 351], last: 0.1,
  },
  {
    id: 'tempo', title: 'Tempo by the river', when: 'Mon, Nov 2 · 6:30 PM', weather: '13°C · Breezy', place: 'Along the river to the far bridge',
    route: { path: 'M40 236C120 222 200 230 280 214S340 206 356 204', start: [40, 236], end: [356, 204], marks: [[150, 226, '2'], [290, 212, '4']] },
    splits: [302, 289, 284, 281, 287, 290], last: 0.85,
  },
]

// Rounded first, then split, so a time never reads «4:60».
const minSec = (seconds: number, mark: string, close = '') => {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}${mark}${String(whole % 60).padStart(2, '0')}${close}`
}
const clock = (seconds: number) => minSec(seconds, ':')
const pace = (seconds: number) => minSec(seconds, "'", '"')
const hours = (seconds: number) => {
  const minutes = Math.round(seconds / 60)
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
const partOf = (run: Run) => run.last !== undefined && run.last < 1
const distanceOf = (run: Run) => run.splits.length - 1 + (run.last ?? 1)
const timeOf = (run: Run) => run.splits.slice(0, -1).reduce((sum, s) => sum + s, 0) + (run.splits[run.splits.length - 1] ?? 0) * (run.last ?? 1)
const km = (value: number) => value.toFixed(2)
// The fastest whole kilometre: the last split counts only when it is a whole one.
const fastestOf = (run: Run) => {
  const whole = partOf(run) ? run.splits.slice(0, -1) : run.splits
  return whole.indexOf(Math.min(...whole))
}

// The commands of the app, and with them Undo: Z, or the notice's button, takes back what was just done (R12).
export function App() {
  return (
    <CommandsProvider palette={false}>
      <Stride />
    </CommandsProvider>
  )
}

function Stride() {
  const [view, setView] = useState<ViewId>('runs')
  const [opened, setOpened] = useState<Run | null>(null)
  const [kept, setKept] = useState<readonly string[]>(['easy', 'tempo'])
  const [notices, setNotices] = useState<ToastItem[]>([])
  const [said, setSaid] = useState(0)
  const say = (text: string) => {
    setNotices((list) => [...list, { id: `said-${said}`, text }])
    setSaid((count) => count + 1)
  }
  const dismiss = (id: string) => setNotices((list) => list.filter((item) => item.id !== id))
  useInteractionUndo({
    onOffer: (entry) => setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
    onFailed: ({ id, label, undo }) => setNotices((list) => {
      const failure: ToastItem = { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry undo', onClick: undo } }
      return list.some((notice) => notice.id === id) ? list.map((notice) => notice.id === id ? failure : notice) : [...list, failure]
    }),
  })

  const weekKm = RUNS.reduce((sum, run) => sum + distanceOf(run), 0)
  const week = weekKm.toFixed(1)
  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  const go = (id: ViewId) => { setOpened(null); setView(id) }

  // The first screen: the week toward its target is the protagonist; the runs are rows under it.
  const runs = (
    <Column gap="xl" width="page">
      <Column gap="md" align="center">
        <ProgressRing size="lg" aria-label="Distance this week" value={weekKm} max={WEEK_TARGET} valueText={`${week} km of ${WEEK_TARGET}`} caption={`km of ${WEEK_TARGET} this week`}>
          {week}
        </ProgressRing>
        <Text variant="note">{RUNS.length} runs · {hours(RUNS.reduce((sum, run) => sum + timeOf(run), 0))} on foot</Text>
      </Column>
      <Section title="Recent runs" icon={<Icon name="timeline" />}>
        <ItemList flush aria-label="Recent runs">
          {RUNS.map((run) => (
            <ItemRow key={run.id} leading={<Picture src={map(run.route, true)} alt="" size="md" />} title={run.title} description={run.when} meta={`${km(distanceOf(run))} km`} onClick={() => setOpened(run)} />
          ))}
        </ItemList>
      </Section>
    </Column>
  )

  const best = RUNS.map((run) => ({ run, at: fastestOf(run) })).sort((a, b) => a.run.splits[a.at]! - b.run.splits[b.at]!)[0]!
  const longest = [...RUNS].sort((a, b) => distanceOf(b) - distanceOf(a))[0]!
  const records = (
    <Column gap="lg" width="prose">
      <DescriptionList
        values="end"
        aria-label="Records"
        items={[
          { name: 'Fastest kilometre', value: clock(best.run.splits[best.at]!), note: best.run.title },
          { name: 'Longest run', value: `${km(distanceOf(longest))} km`, note: longest.title },
          { name: 'This week', value: `${week} km`, note: `of ${WEEK_TARGET}` },
        ]}
      />
    </Column>
  )

  // The page of a run: the mockup's screen.
  const detail = (run: Run) => {
    const fastest = fastestOf(run)
    const quickest = run.splits[fastest]!
    // The bars measure speed: each is as long as the pace it was run at, so the fastest kilometre is the longest (a part
    // of a kilometre, run slower, is shorter), and `max` stays above every bar, so none reads as «complete».
    const top = (1000 / Math.min(...run.splits)) * 1.08
    const total = timeOf(run)
    return (
      <Column gap="xl" width="page">
        <Text variant="note">{run.when}</Text>
        <Card
          media={<Picture src={map(run.route)} alt={`The route of ${run.title}, ${km(distanceOf(run))} km: ${run.place.toLowerCase()}`} ratio="photo" />}
          title={run.place}
          end={<Badge variant="secondary">{run.weather}</Badge>}
        />
        <Cluster wrap={false} gap="md" align="start">
          <Cell grow><Metric variant="plain" label="Distance, km" value={km(distanceOf(run))} /></Cell>
          <Cell grow><Metric variant="plain" label="Avg pace /km" value={pace(total / distanceOf(run))} /></Cell>
          <Cell grow><Metric variant="plain" label="Time" value={clock(total)} /></Cell>
        </Cluster>
        <Section title="Splits" icon={<Icon name="flag" />} end={<Text variant="note">Fastest: km {fastest + 1}, {clock(quickest)}</Text>}>
          <Column gap="md" as="ol" aria-label={`Splits of ${run.title}`}>
            {run.splits.map((seconds, at) => {
              const part = partOf(run) && at === run.splits.length - 1
              const label = part ? `Last ${km(run.last!)} km` : `Km ${at + 1}`
              const shown = clock(part ? seconds * run.last! : seconds)
              // Each bar on a line of its own, as wide as the others, under its name and its time: they start and end
              // at the same place, so their lengths can be compared.
              return (
                <Column key={at} as="li" gap="xs">
                  <Cluster wrap={false} gap="md" justify="between">
                    <Text variant="muted">{label}</Text>
                    <Text variant={at === fastest ? 'strong' : 'body'}>{shown}</Text>
                  </Cluster>
                  <Progress size="sm" aria-label={label} value={1000 / seconds} max={top} valueText={`${shown}${part ? `, a pace of ${pace(seconds)} a km` : ''}${at === fastest ? ', fastest' : ''}`} color={at === fastest ? undefined : 'slate'} />
                </Column>
              )
            })}
          </Column>
        </Section>
      </Column>
    )
  }

  const keep = (run: Run) => setKept((ids) => (ids.includes(run.id) ? ids : [...ids, run.id]))
  // Done at once, and the notice takes it back (R12): the notice leaves once Undo is used.
  const save = opened ? (
    <Button
      disabled={kept.includes(opened.id)}
      disabledReason="This run is already saved"
      onAction={() => keep(opened)}
      undo={{ label: `${opened.title} is saved`, run: () => setKept((ids) => ids.filter((id) => id !== opened.id)) }}
    >
      {kept.includes(opened.id) ? 'Saved' : 'Save run'}
    </Button>
  ) : null

  // The view is the first page of the stack, and a run opened from it the second.
  const pages: NavPage[] = [{ id: view, title: viewLabel }, ...(opened ? [{ id: opened.id, title: opened.title }] : [])]

  return (
    <>
      <AppShell
        contentLabel={opened ? opened.title : viewLabel}
        actions={save}
        titleBar={<ByWidth wide={<TitleBar><Toolbar aria-label={APP_NAME}><ToolbarBrand name={APP_NAME} page={opened ? opened.title : viewLabel} /><ToolbarSpacer /></Toolbar></TitleBar>} />}
        sidebar={
          <ByWidth
            wide={
              <Sidebar aria-label="Views">
                <SidebarGroup>
                  {VIEWS.map((item) => <NavItem key={item.id} current={view === item.id} onClick={() => go(item.id)} icon={<Icon name={item.icon} />}>{item.label}</NavItem>)}
                </SidebarGroup>
              </Sidebar>
            }
          />
        }
        bottomBar={
          <ByWidth
            narrow={
              <BottomTabs aria-label="Views" value={view} onValueChange={(id) => go(id as ViewId)} onReselect={() => setOpened(null)}>
                {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
              </BottomTabs>
            }
          />
        }
      >
        <NavPages
          pages={pages}
          onBack={() => setOpened(null)}
          actions={opened ? <Button variant="ghost" size="icon" aria-label="Share run" onAction={() => say(`A link to ${opened.title} is copied`)}><Icon name="share" /></Button> : null}
        >
          {opened ? detail(opened) : view === 'runs' ? runs : records}
        </NavPages>
      </AppShell>
      <Toasts items={notices} onDismiss={dismiss} />
    </>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, and the title bar only in
// a window. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
