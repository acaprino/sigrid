// Errands: a list read at a glance. Every row is the same height: a title of one line and, under it, one line in fixed
// A whole app in the toolkit's frame, written by hand (showcase/written/errands.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// columns (the day, the project with its dot, one mark for what repeats); everything else about a task is in its page.
// Each group is one card with a hairline between its rows, and its heading stays at the top while its rows scroll.
// The frame holds still: the head with its two tools and the chips that filter stays through a filter, a search,
// another grouping and a tick; the search field opens in the row of the chips (`PageHead search`), in their room, so
// the list does not move.
// On a phone the screen begins with its own name (`PageHead`) and the views are tabs at the foot; in a window the
// projects are places of the sidebar and the tools are in the title bar.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { COLORS, useInteraction } from '@acaprino/sigrid'
import { Button, Checkbox, Column, Dot, Heading, Icon, Text, type IconName } from '@acaprino/sigrid/primitives'
import { ChipStrip, DescriptionList, Empty, ItemGroup, ItemList, ItemRow, SearchField, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { CommandsProvider, useInteractionUndo } from '@acaprino/sigrid/assemblies'
import { AppShell, BottomTab, BottomTabs, Inspector, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSearch, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'

const APP_NAME = 'Errands'
const VIEWS = [
  { id: 'all', label: 'All', icon: 'layers' },
  { id: 'today', label: 'Today', icon: 'sun' },
  { id: 'done', label: 'Done', icon: 'check' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']

// The colour a person gave to each project: one of the palette's, drawn as a dot beside its name (R10).
const [BROWN, GREEN, BLUE, VIOLET, RED] = [COLORS[3], COLORS[7], COLORS[10], COLORS[13], COLORS[0]]
const PROJECTS = [
  { id: 'home', name: 'Home', color: BROWN },
  { id: 'bills', name: 'Bills', color: GREEN },
  { id: 'subs', name: 'Subscriptions', color: BLUE },
  { id: 'health', name: 'Health', color: VIOLET },
  { id: 'work', name: 'Work', color: RED },
] as const
type Project = typeof PROJECTS[number]
type ProjectId = Project['id']

// The groups by day, in the order they are read.
const WHEN = [
  { id: 'soon', title: 'Today and tomorrow' },
  { id: 'week', title: 'This week' },
  { id: 'later', title: 'Later' },
  { id: 'someday', title: 'No date' },
] as const
type WhenId = typeof WHEN[number]['id']

// A task. The row shows `day`, the project and whether it repeats, and nothing else: the note, the time it takes and
// its labels are true too, and they are in its page.
type Task = { id: string; title: string; day?: string; today?: boolean; when: WhenId; project: ProjectId; repeats?: boolean; note: string; minutes: number; labels: string }
const TASKS: readonly Task[] = [
  { id: 'mortgage', title: 'Transfer the mortgage instalment for the flat', day: 'today', today: true, when: 'soon', project: 'bills', repeats: true, note: 'From the joint account, before four.', minutes: 5, labels: 'bank' },
  { id: 'films', title: 'Renew the film subscription', day: 'today', today: true, when: 'soon', project: 'subs', repeats: true, note: 'The family plan went up this year: compare first.', minutes: 10, labels: 'compare' },
  { id: 'receipt', title: 'Send the receipt to the accountant', day: 'tomorrow', when: 'soon', project: 'work', note: 'The scan is in the folder of March.', minutes: 5, labels: 'email' },
  { id: 'light', title: 'Pay the electricity bill', day: 'Thu 10', when: 'week', project: 'bills', repeats: true, note: 'Two months, read the meter first.', minutes: 10, labels: 'bank' },
  { id: 'eyes', title: 'Book the eye test', day: 'Fri 11', when: 'week', project: 'health', note: 'Ask for a morning.', minutes: 10, labels: 'phone' },
  { id: 'music', title: 'Renew the music subscription', day: 'Sat 12', when: 'week', project: 'subs', repeats: true, note: 'Six accounts, four in use.', minutes: 5, labels: 'compare' },
  { id: 'plumber', title: 'Call the plumber about the boiler', day: 'Sat 12', when: 'week', project: 'home', note: 'It loses pressure overnight.', minutes: 15, labels: 'phone' },
  { id: 'water', title: 'Pay the water bill', day: 'Sun 13', when: 'week', project: 'bills', repeats: true, note: 'Every three months.', minutes: 5, labels: 'bank' },
  { id: 'slides', title: 'Prepare the slides for the client', day: 'Sun 13', when: 'week', project: 'work', note: 'Ten slides at most, the figures of the quarter first.', minutes: 90, labels: 'focus' },
  { id: 'gym', title: 'Renew the gym for the year', day: '17 Dec', when: 'later', project: 'health', repeats: true, note: 'The yearly price ends on the twentieth.', minutes: 10, labels: 'compare' },
  { id: 'car', title: 'Compare three quotes for the car insurance', day: '19 Dec', when: 'later', project: 'home', note: 'The current one expires in January.', minutes: 40, labels: 'compare' },
  { id: 'domain', title: 'Renew the domain and the hosting of the site', day: '21 Dec', when: 'later', project: 'work', repeats: true, note: 'Both in one payment this time.', minutes: 10, labels: 'bank' },
  { id: 'gas', title: 'Pay the gas bill', day: '22 Dec', when: 'later', project: 'bills', repeats: true, note: 'December is the high one.', minutes: 5, labels: 'bank' },
  { id: 'storage', title: 'Renew the storage plan', day: '27 Dec', when: 'later', project: 'subs', repeats: true, note: 'Two terabytes, a third in use.', minutes: 5, labels: 'compare' },
  { id: 'dentist', title: 'Yearly check at the dentist', day: '8 Jan', when: 'later', project: 'health', repeats: true, note: 'Bring the last X-ray.', minutes: 10, labels: 'phone' },
  { id: 'invoices', title: 'Invoices of the fourth quarter', day: '15 Jan', when: 'later', project: 'work', repeats: true, note: 'Seven to send, two to chase.', minutes: 60, labels: 'focus' },
  { id: 'shelf', title: 'Fix the shelf in the hall', when: 'someday', project: 'home', note: 'Two plugs and a level.', minutes: 30, labels: 'tools' },
  { id: 'papers', title: 'Sort the papers of the last five years', when: 'someday', project: 'home', note: 'Keep what the tax office may ask for.', minutes: 120, labels: 'focus' },
]
const projectOf = (task: Task): Project => PROJECTS.find((item) => item.id === task.project) ?? PROJECTS[0]

// The commands of the app, and with them Undo: Z, or the notice's button, takes back a tick (R12).
export function App() {
  return (
    <CommandsProvider palette={false}>
      <Errands />
    </CommandsProvider>
  )
}

function Errands() {
  const [view, setView] = useState<ViewId>('all')
  const [project, setProject] = useState<ProjectId | 'all'>('all')
  const [byProject, setByProject] = useState(false)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [done, setDone] = useState<readonly string[]>([])
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The task a row opened, and whether its page is shown: the page keeps its task while it closes.
  const [opened, setOpened] = useState<Task>(TASKS[0]!)
  const [detail, setDetail] = useState(false)
  // The field is always in the head, in the room of the chips: opening the search shows it and puts the caret in it.
  const fieldRef = useRef<HTMLInputElement>(null)
  useEffect(() => { if (searching) fieldRef.current?.focus() }, [searching])

  const interaction = useInteraction()
  const dismiss = (id: string) => setNotices((list) => list.filter((item) => item.id !== id))
  useInteractionUndo({
    onOffer: (entry) => setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
    onFailed: ({ id, label, undo }) => setNotices((list) => {
      const failure: ToastItem = { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry undo', onClick: undo } }
      return list.some((notice) => notice.id === id) ? list.map((notice) => notice.id === id ? failure : notice) : [...list, failure]
    }),
  })
  // The tick of each row, and the task whose tick takes the focus after the render: a ticked row leaves the list and
  // would take the focus with it, so it goes to the row now at its place, and back to a row brought back by Undo.
  const ticks = useRef(new Map<string, HTMLInputElement>())
  const focusNext = useRef<{ id: string; back: boolean } | null>(null)
  useEffect(() => {
    const next = focusNext.current
    if (next === null) return
    focusNext.current = null
    if (next.back || !document.activeElement || document.activeElement === document.body) ticks.current.get(next.id)?.focus()
  })

  const open = (task: Task) => { setOpened(task); setDetail(true) }
  // Done at once, and the notice takes it back (R12): nothing is asked first.
  function tick(task: Task) {
    if (done.includes(task.id)) {
      setDone((ids) => ids.filter((id) => id !== task.id))
      return
    }
    const order = groups.flatMap((group) => group.tasks)
    const at = order.findIndex((item) => item.id === task.id)
    const after = order[at + 1] ?? order[at - 1]
    focusNext.current = after ? { id: after.id, back: false } : null
    setDone((ids) => [...ids, task.id])
    interaction.emit({
      kind: 'commit', source: 'pointer', tone: 'commit', label: `Done: ${task.title}`,
      undo: { label: `Done: ${task.title}`, run: () => { focusNext.current = { id: task.id, back: true }; setDone((ids) => ids.filter((id) => id !== task.id)) } },
    })
  }
  // The search closes with its words: a field that is not in sight filters nothing.
  function search(on: boolean) {
    setSearching(on)
    if (!on) setQuery('')
  }

  const words = query.trim().toLowerCase()
  const shown = TASKS.filter((task) =>
    (view === 'done' ? done.includes(task.id) : !done.includes(task.id)) &&
    (view !== 'today' || task.today === true) &&
    (project === 'all' || task.project === project) &&
    (words === '' || task.title.toLowerCase().includes(words)),
  )
  // The same rows under either grouping: only the headings and the order of the groups change.
  const groups = (byProject
    ? PROJECTS.map((item) => ({ id: item.id as string, title: item.name as string, color: item.color as string | undefined, tasks: shown.filter((task) => task.project === item.id) }))
    : WHEN.map((item) => ({ id: item.id as string, title: item.title as string, color: undefined as string | undefined, tasks: shown.filter((task) => task.when === item.id) }))
  ).filter((group) => group.tasks.length > 0)

  // A row: the title on one line, and under it the same three things at the same places on every row.
  const row = (task: Task) => {
    const belongs = projectOf(task)
    const ticked = done.includes(task.id)
    return (
      <ItemRow
        key={task.id}
        title={task.title}
        ledger={{
          start: task.day === undefined ? undefined : task.today ? <Text tone="spot">{task.day}</Text> : task.day,
          text: belongs.name,
          color: belongs.color,
          end: task.repeats ? <><Icon name="repeat" /><Text srOnly>Repeats</Text></> : undefined,
        }}
        done={ticked}
        current={detail && opened.id === task.id}
        onClick={() => open(task)}
        control={(
          <Checkbox
            ref={(input: HTMLInputElement | null) => { if (input) ticks.current.set(task.id, input); else ticks.current.delete(task.id) }}
            aria-label={`${ticked ? 'Not done' : 'Complete'}: ${task.title}`}
            checked={ticked}
            onCheckedChange={() => tick(task)}
          />
        )}
      />
    )
  }

  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  const list = (
    <Column gap="lg" pad="lg" width="page">
      {/* In a window the view's name opens the list; on a phone it is the screen's head (`PageHead`). */}
      <ByWidth wide={<Heading size="page">{viewLabel}</Heading>} />
      {groups.length > 0 ? groups.map((group) => (
        // One card for a group, a hairline between its rows, and a heading that stays while they scroll.
        <ItemGroup key={group.id} title={group.title} count={group.tasks.length} icon={group.color ? <Dot color={group.color} /> : undefined} sticky settle prominent flush variant="raised">
          <ItemList aria-label={group.title}>{group.tasks.map(row)}</ItemList>
        </ItemGroup>
      )) : (
        <Empty
          icon={<Icon name={view === 'done' ? 'check' : 'search'} />}
          title={words !== '' ? 'Nothing with those words' : view === 'done' ? 'Nothing done yet' : 'Nothing here'}
          description={words !== '' ? 'The search looks in the titles of this view.' : view === 'done' ? 'A task you tick waits here.' : 'No task of this project is in this view.'}
          action={<Button variant="outline" onClick={() => { search(false); setProject('all'); setView('all') }}>Show all the tasks</Button>}
        />
      )}
    </Column>
  )

  // What filters the list, in the head of a phone's screen: the chips, and the search field that opens in their room.
  const chips = (
    <ChipStrip
      aria-label="Project"
      surface="sheet"
      items={[{ value: 'all', label: 'All projects', pressed: project === 'all' }, ...PROJECTS.map((item) => ({ value: item.id, label: item.name, color: item.color, pressed: project === item.id }))]}
      onToggle={(id) => setProject(id as ProjectId | 'all')}
    />
  )
  const field = <SearchField ref={fieldRef} variant="quiet" aria-label="Search the tasks" placeholder="Search the tasks" value={query} onValueChange={setQuery} />
  // The two tools keep their places in every view and state: pressed or not, never added or taken away (R14).
  const tools = (
    <>
      <Button variant={searching ? 'secondary' : 'ghost'} size="icon" aria-label="Search" aria-pressed={searching} onClick={() => search(!searching)}>
        <Icon name="search" />
      </Button>
      <Button variant={byProject ? 'secondary' : 'ghost'} size="icon" aria-label="Group by project" aria-pressed={byProject} onClick={() => setByProject(!byProject)}>
        <Icon name="folder" />
      </Button>
    </>
  )

  const place = projectOf(opened)
  return (
    <>
      <AppShell
        contentLabel={viewLabel}
        inspector={
          <Inspector
            title={opened.title}
            open={detail}
            onOpenChange={setDetail}
            footer={<Button onClick={() => { tick(opened); setDetail(false) }}>{done.includes(opened.id) ? 'Not done' : 'Complete'}</Button>}
          >
            <Column gap="lg">
              <Text variant="soft">{opened.note}</Text>
              {/* Everything the row leaves out is here, where the task is the only thing in sight. */}
              <DescriptionList
                values="end"
                aria-label={`About ${opened.title}`}
                items={[
                  { name: 'When', value: opened.day ?? 'No date' },
                  { name: 'Project', value: place.name },
                  { name: 'Repeats', value: opened.repeats ? 'Yes' : 'No' },
                  { name: 'Takes', value: `${opened.minutes} min` },
                  { name: 'Label', value: opened.labels },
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
                  <ToolbarSearch label="Search the tasks" closed="field" value={query} onValueChange={setQuery} />
                  <ToolbarButton label="Group by project" icon={<Icon name="folder" />} pressed={byProject} onClick={() => setByProject(!byProject)} />
                </Toolbar>
              </TitleBar>
            }
            narrow={<PageHead title={viewLabel} end={tools} search={field} searching={searching}>{chips}</PageHead>}
          />
        }
        sidebar={
          <ByWidth
            wide={
              <Sidebar aria-label="Views and projects">
                <SidebarGroup>
                  {VIEWS.map((item) => (
                    <NavItem key={item.id} current={view === item.id} onClick={() => setView(item.id)} icon={<Icon name={item.icon} />}>
                      {item.label}
                    </NavItem>
                  ))}
                </SidebarGroup>
                <SidebarGroup label="Projects" icon={<Icon name="folder" />}>
                  <NavItem current={project === 'all'} onClick={() => setProject('all')} icon={<Icon name="layers" />}>All projects</NavItem>
                  {PROJECTS.map((item) => (
                    <NavItem key={item.id} current={project === item.id} onClick={() => setProject(item.id)} icon={<Dot color={item.color} />}>
                      {item.name}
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
        {list}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((items) => items.filter((item) => item.id !== id))} />
    </>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, the title bar or the
// screen's own head. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
