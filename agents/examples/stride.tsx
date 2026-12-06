// Stride: the runs of one person. The first screen has one protagonist, how far this week has gone toward its target,
// A whole app in the toolkit's frame, written by hand (showcase/written/stride.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// as a large ring; under it the recent runs, a plain list with the map of each before its name. A press opens the run
// as a page of its own: its head says when it was, the way back and the way to share; then its route on a map, the
// three figures of a run (distance, pace, time), and the splits, one bar for each kilometre, the fastest in the accent
// and named in words. The one solid action is at the foot: keep the run.
// On a phone each screen begins with its own name (`PageHead`) and the views are tabs at the foot; in a window the app
// keeps its title bar and its sidebar.
import { useState, type ReactNode } from 'react'
import { Badge, Button, Card, Cell, Cluster, Column, Heading, Icon, Picture, Progress, ProgressRing, Section, Text, type IconName } from '@acaprino/sigrid/primitives'
import { DescriptionList, ItemList, ItemRow, Metric, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'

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
const STREETS = ['M-10 70L410 40', 'M-10 150L410 118', 'M-10 225L410 200', 'M70 -10L110 270', 'M190 -10L215 270', 'M305 -10L320 270']
const LANES = ['M-10 110L410 80', 'M-10 190L410 160', 'M130 -10L160 270', 'M250 -10L265 270', 'M360 -10L370 270']
type Route = { path: string; start: readonly [number, number]; end: readonly [number, number]; marks: readonly (readonly [number, number, string])[] }
const map = ({ path, start, end, marks }: Route) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><rect width="400" height="260" fill="${INK.ground}"/><path d="M-10 250Q120 205 240 238T410 226V270H-10Z" fill="${INK.water}"/><path d="M20 165Q60 150 95 170L90 215Q50 226 25 205Z" fill="${INK.park}"/><path d="M275 95Q320 88 335 120L325 165Q285 172 268 140Z" fill="${INK.park}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${LANES.map((d) => `<path d="${d}" stroke="${INK.minor}" stroke-width="5"/>`).join('')}${STREETS.map((d) => `<path d="${d}" stroke="${INK.street}" stroke-width="9"/>`).join('')}<path d="${path}" stroke="${INK.mark}" stroke-width="9"/><path d="${path}" stroke="${INK.route}" stroke-width="5"/></g>${marks.map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="9" fill="${INK.mark}" stroke="${INK.route}" stroke-width="2"/><text x="${x}" y="${y + 3.5}" font-family="system-ui, sans-serif" font-size="10" font-weight="600" text-anchor="middle" fill="${INK.end}">${n}</text>`).join('')}<circle cx="${start[0]}" cy="${start[1]}" r="7" fill="${INK.start}" stroke="${INK.mark}" stroke-width="3"/><circle cx="${end[0]}" cy="${end[1]}" r="7" fill="${INK.end}" stroke="${INK.mark}" stroke-width="3"/></svg>`,
)}`

type Run = {
  id: string
  title: string
  when: string
  weather: string
  place: string
  route: Route
  // The time of each kilometre in seconds; the last one may be a part of a kilometre (`last`, in km).
  splits: readonly number[]
  last?: number
}
const RUNS: readonly Run[] = [
  {
    id: 'morning', title: 'Morning run', when: 'Tue, Nov 3 · 6:42 AM', weather: '11°C · Light wind', place: 'Along the river and round the east park',
    route: { path: 'M60 200C90 170 120 150 160 140S230 110 250 80S300 30 330 60S360 130 345 170S300 210 250 215S170 230 120 236', start: [60, 200], end: [120, 236], marks: [[176, 136, '2'], [338, 72, '4'], [262, 214, '6']] },
    splits: [331, 318, 309, 298, 306, 314, 312, 320, 326], last: 0.42,
  },
  {
    id: 'easy', title: 'Easy loop', when: 'Sun, Nov 1 · 8:15 AM', weather: '9°C · Still', place: 'Twice round the west park',
    route: { path: 'M60 200C40 170 60 140 100 150S150 200 120 220S70 230 60 200', start: [60, 200], end: [64, 206], marks: [[100, 150, '2']] },
    splits: [352, 347, 349, 344, 341], last: 0.1,
  },
  {
    id: 'tempo', title: 'Tempo by the river', when: 'Thu, Oct 29 · 6:30 PM', weather: '13°C · Breezy', place: 'Out along the river and back',
    route: { path: 'M40 236C120 222 200 230 280 214S360 205 380 200', start: [40, 236], end: [380, 200], marks: [[150, 226, '2'], [290, 212, '4']] },
    splits: [302, 289, 284, 281, 287, 279], last: 0.85,
  },
]

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
const pace = (seconds: number) => `${Math.floor(seconds / 60)}'${String(Math.round(seconds % 60)).padStart(2, '0')}"`
const distanceOf = (run: Run) => run.splits.length - 1 + (run.last ?? 1)
const timeOf = (run: Run) => run.splits.slice(0, -1).reduce((sum, s) => sum + s, 0) + (run.splits[run.splits.length - 1] ?? 0) * (run.last ?? 1)
const km = (value: number) => value.toFixed(2)
const hours = (seconds: number) => `${Math.floor(seconds / 3600)} h ${Math.round((seconds % 3600) / 60)} min`
// The fastest whole kilometre: the last split counts only when it is a whole one.
const fastestOf = (run: Run) => {
  const whole = run.last === undefined || run.last >= 1 ? run.splits : run.splits.slice(0, -1)
  return whole.indexOf(Math.min(...whole))
}

export function App() {
  const [view, setView] = useState<ViewId>('runs')
  const [opened, setOpened] = useState<Run | null>(null)
  const [kept, setKept] = useState<readonly string[]>(['easy', 'tempo'])
  const [notices, setNotices] = useState<ToastItem[]>([])
  const say = (text: string) => setNotices((list) => [...list, { id: `${text}-${list.length}`, text }])

  const weekKm = RUNS.reduce((sum, run) => sum + distanceOf(run), 0)
  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME

  // The first screen: the week toward its target is the protagonist; the runs are rows under it.
  const runs = (
    <Column gap="xl" pad="lg" width="page">
      <ByWidth wide={<Heading size="page">Runs</Heading>} />
      <Column gap="md" align="center">
        <ProgressRing size="lg" aria-label="Distance this week" value={weekKm} max={WEEK_TARGET} valueText={`${km(weekKm)} km of ${WEEK_TARGET}`} caption={`km of ${WEEK_TARGET} this week`}>
          {weekKm.toFixed(1)}
        </ProgressRing>
        <Text variant="note">{RUNS.length} runs · {hours(RUNS.reduce((sum, run) => sum + timeOf(run), 0))} on foot</Text>
      </Column>
      <Section title="Recent runs" icon={<Icon name="timeline" />}>
        <ItemList aria-label="Recent runs">
          {RUNS.map((run) => (
            <ItemRow key={run.id} leading={<Picture src={map(run.route)} alt="" size="md" />} title={run.title} description={run.when} meta={`${km(distanceOf(run))} km`} onClick={() => setOpened(run)} />
          ))}
        </ItemList>
      </Section>
    </Column>
  )

  const best = RUNS.map((run) => ({ run, at: fastestOf(run) })).sort((a, b) => a.run.splits[a.at]! - b.run.splits[b.at]!)[0]!
  const longest = [...RUNS].sort((a, b) => distanceOf(b) - distanceOf(a))[0]!
  const records = (
    <Column gap="lg" pad="lg" width="prose">
      <ByWidth wide={<Heading size="page">Records</Heading>} />
      <DescriptionList
        values="end"
        aria-label="Records"
        items={[
          { name: 'Fastest kilometre', value: pace(best.run.splits[best.at]!), note: best.run.title },
          { name: 'Longest run', value: `${km(distanceOf(longest))} km`, note: longest.title },
          { name: 'This week', value: `${km(weekKm)} km`, note: `of ${WEEK_TARGET}` },
        ]}
      />
    </Column>
  )

  // The page of a run: the mockup's screen.
  const detail = (run: Run) => {
    const fastest = fastestOf(run)
    const quickest = run.splits[fastest]!
    // The bars measure speed, so the fastest is the longest; `max` stays above it, so no bar reads as «complete».
    const top = (1000 / quickest) * 1.08
    const total = timeOf(run)
    return (
      <Column gap="xl" pad="lg" width="page">
        <ByWidth wide={<Column gap="xs"><Heading size="page">{run.title}</Heading><Text variant="note">{run.when}</Text></Column>} />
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
        <Section title="Splits" icon={<Icon name="flag" />} end={<Text variant="note">Fastest km {fastest + 1} · {pace(quickest)}</Text>}>
          <Column gap="sm" as="ol" aria-label={`Splits of ${run.title}`}>
            {run.splits.map((seconds, at) => {
              const part = at === run.splits.length - 1 && run.last !== undefined && run.last < 1
              const label = part ? `Last ${km(run.last!)} km` : `Km ${at + 1}`
              const shown = part ? seconds * run.last! : seconds
              return (
                <Cluster key={at} as="li" wrap={false} gap="md">
                  <Text variant="muted">{at + 1}</Text>
                  <Cell grow>
                    <Progress size="sm" aria-label={label} value={1000 / seconds} max={top} valueText={`${label}: ${clock(shown)}${at === fastest ? ', fastest' : ''}`} color={at === fastest ? undefined : 'slate'} />
                  </Cell>
                  <Text variant={at === fastest ? 'strong' : 'body'}>{clock(shown)}</Text>
                </Cluster>
              )
            })}
          </Column>
        </Section>
      </Column>
    )
  }

  const keep = (run: Run) => {
    if (kept.includes(run.id)) return
    setKept((ids) => [...ids, run.id])
  }
  // Done at once, and the notice takes it back (R12).
  const save = opened ? (
    <Button
      disabled={kept.includes(opened.id)}
      disabledReason="This run is already saved"
      onAction={() => {
        keep(opened)
        setNotices((list) => [...list, { id: `kept-${opened.id}-${list.length}`, text: `${opened.title} is saved`, undo: { onClick: () => setKept((ids) => ids.filter((id) => id !== opened.id)) } }])
      }}
    >
      {kept.includes(opened.id) ? 'Saved' : 'Save run'}
    </Button>
  ) : null

  return (
    <>
      <AppShell
        contentLabel={opened ? opened.title : viewLabel}
        actions={save}
        titleBar={
          <ByWidth
            wide={<TitleBar><Toolbar aria-label={APP_NAME}><ToolbarBrand name={APP_NAME} page={opened ? opened.title : viewLabel} /><ToolbarSpacer /></Toolbar></TitleBar>}
            narrow={
              opened ? (
                <PageHead
                  title={opened.title}
                  description={opened.when}
                  start={<Button variant="ghost" size="icon" aria-label="Back to Runs" onAction={() => setOpened(null)}><Icon name="back" /></Button>}
                  end={<Button variant="ghost" size="icon" aria-label="Share run" onAction={() => say(`A link to ${opened.title} is copied`)}><Icon name="share" /></Button>}
                />
              ) : view === 'runs' ? <PageHead title="Runs" description="This week" />
              : <PageHead title="Records" />
            }
          />
        }
        sidebar={
          <ByWidth
            wide={
              <Sidebar aria-label="Views">
                <SidebarGroup>
                  {VIEWS.map((item) => <NavItem key={item.id} current={!opened && view === item.id} onClick={() => { setOpened(null); setView(item.id) }} icon={<Icon name={item.icon} />}>{item.label}</NavItem>)}
                </SidebarGroup>
              </Sidebar>
            }
          />
        }
        bottomBar={
          opened ? null : (
            <ByWidth
              narrow={
                <BottomTabs aria-label="Views" value={view} onValueChange={(id) => setView(id as ViewId)}>
                  {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
                </BottomTabs>
              }
            />
          )
        }
      >
        {opened ? detail(opened) : view === 'runs' ? runs : records}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((item) => item.id !== id))} />
    </>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, the title bar or the
// screen's own head. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
