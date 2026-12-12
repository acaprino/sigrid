// Ridge: walks in the mountains. The first screen is a feed of cards with the picture over each, narrowed by the chips
// A whole app in the toolkit's frame, written by hand (showcase/written/trails.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// in the screen's head; a press opens the walk as a page, and from there it goes into the week. The week is a strip of
// its days with the distance of each; what was kept is a plain list with a small picture before each name.
// On a phone each screen begins with its own name (`PageHead`) and the views are tabs at the foot; in a window the app
// keeps its title bar and its sidebar, and the feed is a grid.
import { useState, type ReactNode } from 'react'
import { Badge, Button, Card, Column, Grid, Heading, Icon, Picture, Text, type IconName } from '@acaprino/sigrid/primitives'
import { ChipStrip, DayStrip, DescriptionList, Empty, ItemList, ItemRow, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, Inspector, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'

const APP_NAME = 'Ridge'
const VIEWS = [
  { id: 'explore', label: 'Explore', icon: 'globe' },
  { id: 'week', label: 'Week', icon: 'date' },
  { id: 'saved', label: 'Saved', icon: 'favorite' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

// The picture of a place, drawn here so the example needs no file: an app gives the address of its photograph. A sky
// in two colours, the sun, three ranges of hills one before the other, and water where there is some.
type Scene = { sky: readonly [string, string]; sun: string; hills: readonly [string, string, string]; water?: string; turned?: boolean }
const drawn = ({ sky, sun, hills, water, turned }: Scene) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="225" fill="url(#s)"/><g${turned ? ' transform="translate(400 0) scale(-1 1)"' : ''}><circle cx="296" cy="60" r="24" fill="${sun}"/><path d="M0 150 70 92 118 122 190 54 262 114 322 84 400 138V225H0Z" fill="${hills[0]}"/><path d="M0 172 62 140 140 166 232 122 312 158 400 130V225H0Z" fill="${hills[1]}"/><path d="M0 198Q100 164 200 188T400 176V225H0Z" fill="${hills[2]}"/>${water ? `<path d="M0 210Q120 196 240 205T400 200V225H0Z" fill="${water}"/>` : ''}</g></svg>`,
  )}`
// design-check-ignore-next-line color-value: the colours of six sample pictures, which are content
const SCENES: readonly Scene[] = [{ sky: ['#f7c9a3', '#fbe9d2'], sun: '#fff4dc', hills: ['#8fa3b8', '#5f7f8f', '#3f6257'], water: '#9cc3d6' }, { sky: ['#9fc4e8', '#e6f0f7'], sun: '#fffbe8', hills: ['#a9b7c6', '#7d8f6b', '#566b45'], turned: true }, { sky: ['#cfd9ea', '#f3ead9'], sun: '#fde7b0', hills: ['#b7a79b', '#8c7a6b', '#5d6b4c'] }, { sky: ['#f3d98a', '#fbf0c9'], sun: '#fffdf0', hills: ['#c9a24a', '#a8792e', '#6b5a2a'], turned: true }, { sky: ['#b9c6d8', '#e8e6ee'], sun: '#f7f4ea', hills: ['#8d93a6', '#666c80', '#474d5c'] }, { sky: ['#a7d3d0', '#e9f4ea'], sun: '#fffbe0', hills: ['#7fa89b', '#4f7f73', '#345c4f'], water: '#7fb6c9', turned: true }]

const WALKS = [
  { id: 'lake', name: 'Lake at dawn', place: 'Braies', line: 'A flat path round the shore, still water before the wind', km: 6, climb: 180, time: '2 h 10', level: 'Easy', kinds: ['easy', 'water'] },
  { id: 'ridge', name: 'Ridge path', place: 'Seceda', line: 'Open ground above the trees, wind in the afternoon', km: 11, climb: 640, time: '4 h 30', level: 'Medium', kinds: ['hut'] },
  { id: 'hut', name: 'Up to the hut', place: 'Tre Cime', line: 'A steady climb to lunch, the three peaks in front', km: 9, climb: 520, time: '3 h 40', level: 'Medium', kinds: ['hut'] },
  { id: 'larch', name: 'Larch wood loop', place: 'Val di Funes', line: 'Shade all the way, and gold in October', km: 5, climb: 120, time: '1 h 30', level: 'Easy', kinds: ['easy'] },
  { id: 'pass', name: 'Over the pass', place: 'Passo Giau', line: 'Long and bare: leave before eight', km: 16, climb: 980, time: '6 h 50', level: 'Hard', kinds: [] },
  { id: 'tarns', name: 'Two tarns', place: 'Lagorai', line: 'Two small lakes an hour apart, quiet on weekdays', km: 8, climb: 410, time: '3 h 05', level: 'Medium', kinds: ['water'] },
] as const
type Walk = typeof WALKS[number]
const picture = (walk: Walk) => drawn(SCENES[WALKS.indexOf(walk)] ?? SCENES[0]!)
const facts = (walk: Walk) => `${walk.place} · ${walk.time} · ${walk.climb} m up · ${walk.level}`

const KINDS = [
  { id: 'all', label: 'All walks' },
  { id: 'easy', label: 'Easy' },
  { id: 'water', label: 'By the water' },
  { id: 'hut', label: 'With a hut' },
] as const
type KindId = typeof KINDS[number]['id']

const DAYS = [
  { id: 'mon', label: 'Mon', name: 'Monday' },
  { id: 'tue', label: 'Tue', name: 'Tuesday' },
  { id: 'wed', label: 'Wed', name: 'Wednesday' },
  { id: 'thu', label: 'Thu', name: 'Thursday' },
  { id: 'fri', label: 'Fri', name: 'Friday' },
  { id: 'sat', label: 'Sat', name: 'Saturday' },
  { id: 'sun', label: 'Sun', name: 'Sunday' },
] as const
type DayId = typeof DAYS[number]['id']
const TODAY: DayId = 'wed'
type Week = Readonly<Partial<Record<DayId, Walk['id']>>>

export function App() {
  const [view, setView] = useState<ViewId>('explore')
  const [kind, setKind] = useState<KindId>('all')
  const [week, setWeek] = useState<Week>({ mon: 'larch', wed: 'lake', sat: 'ridge' })
  const [day, setDay] = useState<DayId>(TODAY)
  const [saved, setSaved] = useState<readonly Walk['id'][]>(['lake', 'hut', 'tarns'])
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The walk a card opened, and whether its page is shown: the page keeps its walk while it closes.
  const [opened, setOpened] = useState<Walk>(WALKS[0])
  const [detail, setDetail] = useState(false)

  const open = (walk: Walk) => { setOpened(walk); setDetail(true) }
  const walkOf = (id: DayId) => WALKS.find((walk) => walk.id === week[id])
  const planned = DAYS.map((item) => walkOf(item.id)).filter((walk) => walk !== undefined)
  const free = DAYS.find((item) => DAYS.indexOf(item) >= DAYS.findIndex((today) => today.id === TODAY) && !week[item.id])
  const kept = saved.includes(opened.id)

  // Into the first free day from today on, and the notice says which and takes it back.
  function plan(walk: Walk) {
    if (!free) return
    const before = week
    setWeek({ ...week, [free.id]: walk.id })
    setDay(free.id)
    setDetail(false)
    setNotices((list) => [...list, { id: `${walk.id}-${Date.now()}`, text: `«${walk.name}» is on ${free.name}`, undo: { onClick: () => setWeek(before) } }])
  }

  // A card of the feed: the picture over it, its name the largest text, one quiet line of what it asks.
  const card = (walk: Walk) => (
    <Card
      key={walk.id}
      as="article"
      media={<Picture src={picture(walk)} alt="" ratio="wide" />}
      title={walk.name}
      description={walk.line}
      end={<Badge variant="secondary">{walk.km} km</Badge>}
      onClick={() => open(walk)}
    >
      <Text variant="note">{facts(walk)}</Text>
    </Card>
  )

  const kinds = (
    <ChipStrip aria-label="Kind of walk" surface="sheet" items={KINDS.map((item) => ({ value: item.id, label: item.label, pressed: kind === item.id }))} onToggle={(id) => setKind(id as KindId)} />
  )
  const shown = WALKS.filter((walk) => kind === 'all' || (walk.kinds as readonly string[]).includes(kind))
  const explore = (
    <Column gap="lg" pad="lg">
      {/* In a window the name of the view and the chips open the page; on a phone they are in the screen's head. */}
      <ByWidth
        wide={
          <Column gap="md">
            <Column gap="xs">
              <Heading size="page">Explore</Heading>
              <Text variant="muted">Dolomites · {WALKS.length} walks</Text>
            </Column>
            {kinds}
          </Column>
        }
      />
      <Grid min="md" gap="lg" stretch={false}>{shown.map(card)}</Grid>
    </Column>
  )

  const days = (
    <DayStrip
      aria-label="Day of the week"
      value={day}
      onValueChange={(id) => setDay(id as DayId)}
      items={DAYS.map((item) => {
        const walk = walkOf(item.id)
        return { value: item.id, label: item.label, note: walk ? `${walk.km} km` : 'rest', name: walk ? `${item.name}, ${walk.name}, ${walk.km} kilometres` : `${item.name}, a day of rest`, today: item.id === TODAY }
      })}
    />
  )
  const chosen = DAYS.find((item) => item.id === day) ?? DAYS[0]
  const walkOfDay = walkOf(day)
  const total = `${planned.length} walks · ${planned.reduce((sum, walk) => sum + walk.km, 0)} km`
  // The week is the reference. Changing the selected day replaces the details below the strip on either screen size.
  const weekView = (
    <Column gap="lg" pad="lg" width="page">
      <ByWidth
        wide={
          <Column gap="md">
            <Column gap="xs">
              <Heading size="page">This week</Heading>
              <Text variant="muted">{total}</Text>
            </Column>
            {days}
          </Column>
        }
      />
      <Column gap="xs">
        <Heading size="card" level={2}>{chosen.name}</Heading>
        <Text variant="note">{walkOfDay ? `${walkOfDay.time} on foot, ${walkOfDay.climb} m up` : 'Nothing planned'}</Text>
      </Column>
      {walkOfDay ? card(walkOfDay) : (
        <Empty
          icon={<Icon name="bed" />}
          title="A day of rest"
          description="Legs need one. Or look for something short."
          action={<Button variant="outline" onClick={() => { setKind('easy'); setView('explore') }}>Find an easy walk</Button>}
        />
      )}
    </Column>
  )

  const keptWalks = WALKS.filter((walk) => saved.includes(walk.id))
  const savedView = (
    <Column gap="lg" pad="lg" width="page">
      <ByWidth wide={<Heading size="page">Saved</Heading>} />
      {keptWalks.length > 0 ? (
        <ItemList flush aria-label="Saved walks">
          {keptWalks.map((walk) => (
            <ItemRow key={walk.id} leading={<Picture src={picture(walk)} alt="" size="md" />} title={walk.name} description={`${walk.place} · ${walk.time}`} meta={`${walk.km} km`} onClick={() => open(walk)} />
          ))}
        </ItemList>
      ) : (
        <Empty icon={<Icon name="favorite" />} title="Nothing saved yet" description="Save a walk from its page and it waits here." action={<Button variant="outline" onClick={() => setView('explore')}>Explore</Button>} />
      )}
    </Column>
  )

  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  return (
    <>
      <AppShell
        contentLabel={viewLabel}
        // The cards lie on the quiet ground; the list of what was kept on the page.
        ground={view === 'saved' ? 'paper' : 'quiet'}
        inspector={
          <Inspector
            title={opened.name}
            open={detail}
            onOpenChange={setDetail}
            footer={
              <>
                <Button variant="outline" pop aria-pressed={kept} onClick={() => setSaved((ids) => (kept ? ids.filter((id) => id !== opened.id) : [...ids, opened.id]))}>
                  <Icon name="favorite" filled={kept} /> {kept ? 'Saved' : 'Save'}
                </Button>
                <Button
                  disabled={!free || planned.includes(opened)}
                  disabledReason={planned.includes(opened) ? 'Already in this week.' : !free ? 'No free days left this week.' : undefined}
                  onClick={() => plan(opened)}
                >
                  {planned.includes(opened) ? 'In this week' : free ? `Walk it on ${free.name}` : 'The week is full'}
                </Button>
              </>
            }
          >
            <Column gap="lg">
              <Picture src={picture(opened)} alt="" ratio="wide" />
              <Column gap="xs">
                <Text variant="strong">{opened.line}</Text>
                <Text variant="note">{opened.place}, Dolomites</Text>
              </Column>
              <DescriptionList
                values="end"
                aria-label={`What ${opened.name} asks`}
                items={[
                  { name: 'Distance', value: `${opened.km} km` },
                  { name: 'Climb', value: `${opened.climb} m` },
                  { name: 'Time on foot', value: opened.time },
                  { name: 'How hard', value: opened.level },
                ]}
              />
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
              view === 'explore' ? <PageHead title="Explore" description={`Dolomites · ${WALKS.length} walks`}>{kinds}</PageHead>
              : view === 'week' ? <PageHead title="This week" description={total}>{days}</PageHead>
              : <PageHead title="Saved" description={`${keptWalks.length} walks`} />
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
        {view === 'explore' ? explore : view === 'week' ? weekView : savedView}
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
