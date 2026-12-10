// A task planner for choosing today's work, capturing ideas, and sorting them one at a time.
import * as React from 'react'
import { ambientFrame, colorTheme, DEFAULT_WORDS, useInteraction, type FrameDef } from '../src/index'
import { ReorderList } from '../src/reorder'
import { Badge, Button, Checkbox, Cluster, Column, Count, Dot, Heading, Icon, Input, Page, Progress, ProgressRing, Select, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Split, Text, Textarea, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { ChipsInput, DateField, Dialog, Empty, FocusCard, FormField, ItemGroup, ItemList, ItemRow, SearchField, dayPicks, type ItemFact, type ToastItem } from '../src/components'
import { AmbientShell, Inspector, NavItem, NavList, SidebarGroup, StatusBar, StatusCell, ToolbarButton, ToolbarSearch, WindowControls, type AmbientPlace } from '../src/layout'
import { Board, BoardCard, CommandsProvider, KeyHints, UNDO_COMMAND, useCommand, useInteractionUndo } from '../src/assemblies'
import { Host, appKeys, type AppProps } from './hosts'

const APP = 'daylist'
const APP_NAME = 'Daylist'
// design-check-ignore-next-line color-value: Daylist's accent is an input to the theme engine.
export const THEME = colorTheme({ id: APP, label: APP_NAME, color: '#00857a' })
// Explicit default frame when the showcase is in "App default" mode (no ambient selected).
const DEFAULT_FRAME: FrameDef = ambientFrame('corporate')

const TODAY = dayPicks()[0]!.value
const day = (iso: string) => new Date(`${iso}T12:00:00`)
const plus = (iso: string, days: number) => {
  const date = day(iso)
  date.setDate(date.getDate() + days)
  return dayPicks(DEFAULT_WORDS.date, date)[0]!.value
}
const TOMORROW = plus(TODAY, 1)
const SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const when = (iso: string) => iso === TODAY ? 'Today' : iso === TOMORROW ? 'Tomorrow' : SHORT.format(day(iso))

const AREAS = [
  // design-check-ignore-next-line color-value: The demo area colour is data shown with a Dot.
  { id: 'home', title: 'Home', color: '#297abc', projects: [{ id: 'kitchen', title: 'Kitchen renovation' }, { id: 'electricity', title: 'Electricity contract' }] },
  // design-check-ignore-next-line color-value: The demo area colour is data shown with a Dot.
  { id: 'work', title: 'Work', color: '#2f9e6e', projects: [{ id: 'report', title: 'Quarterly report' }, { id: 'clients', title: 'Clients' }] },
] as const
const PROJECTS = AREAS.flatMap((area) => area.projects.map((project) => ({ ...project, color: area.color })))
const PROJECT_OPTIONS = [{ value: 'none', label: 'No project' }, ...PROJECTS.map((project) => ({ value: project.id, label: project.title }))]
// design-check-ignore-next-line color-value: These demo labels carry user colours rendered as dots.
const LABELS: Readonly<Record<string, string>> = { '@home': '#297abc', '@marco': '#e8772e', '@office': '#7b68ee', '@gifts': '#e5659a' }
const PRIORITIES = ['None', 'P3', 'P2', 'P1'] as const
const STAGES = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
] as const
type Stage = (typeof STAGES)[number]['id']
type Task = { id: string; title: string; status: Stage; project: string | null; date: string | null; labels: string[]; priority: (typeof PRIORITIES)[number]; subtasks: { title: string; done: boolean }[]; notes: string }
type StackItem = { id: string; title: string; project?: string }

const TASKS: readonly Task[] = [
  { id: 'terms', title: 'Compare the electricity offers', status: 'doing', project: 'electricity', date: TODAY, labels: ['@home'], priority: 'P1', subtasks: [{ title: 'Download the latest bill', done: true }, { title: 'Compare the price per kWh', done: false }, { title: 'Check the exit fee', done: false }], notes: 'The new offer ends on Friday. Use the same annual consumption for both estimates.' },
  { id: 'quote', title: 'Send the kitchen measurements', status: 'todo', project: 'kitchen', date: TODAY, labels: [], priority: 'None', subtasks: [], notes: 'Include the wall units and the worktop.' },
  { id: 'pass', title: 'Renew the transit pass', status: 'todo', project: null, date: plus(TODAY, -2), labels: [], priority: 'P2', subtasks: [], notes: 'Keep the transit card to hand when renewing in the app.' },
  { id: 'draft', title: 'Share the quarterly draft', status: 'doing', project: 'report', date: TOMORROW, labels: ['@marco', '@office'], priority: 'None', subtasks: [], notes: 'Double-check the second chart before sending.' },
  { id: 'dentist', title: 'Reschedule the dentist', status: 'todo', project: null, date: TOMORROW, labels: [], priority: 'None', subtasks: [], notes: '' },
  { id: 'bulb', title: 'Replace the bathroom light bulb', status: 'todo', project: null, date: plus(TODAY, 5), labels: ['@home'], priority: 'P3', subtasks: [], notes: 'E14, warm light.' },
]
const STACK: readonly StackItem[] = [
  { id: 'dinner', title: 'Write to Marco about dinner' },
  { id: 'boiler', title: 'Ask for a boiler estimate', project: 'electricity' },
  { id: 'cellar', title: 'Clear a shelf in the cellar', project: 'kitchen' },
  { id: 'gift', title: 'Buy Giulia’s birthday gift' },
]
const VIEWS = [
  { id: 'today', label: 'Today', icon: 'now' },
  { id: 'stack', label: 'Stack', icon: 'inbox' },
  { id: 'upcoming', label: 'Upcoming', icon: 'date' },
  { id: 'projects', label: 'Projects', icon: 'structure' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
const SCHEDULE = dayPicks()
const FOCUS_SECONDS = 25 * 60

function taskFacts(task: Task, showStatus = false): ItemFact[] {
  const project = PROJECTS.find((item) => item.id === task.project)
  const facts: ItemFact[] = []
  if (project) facts.push({ text: project.title })
  if (task.date) facts.push({
    text: task.date < TODAY && task.status !== 'done' ? `Overdue · ${when(task.date)}` : when(task.date),
    tone: task.date === TODAY ? 'accent' : undefined,
  })
  if (showStatus && task.status === 'doing') facts.push({ text: 'In progress' })
  if (task.priority !== 'None') facts.push({ text: task.priority, tone: 'strong' })
  for (const label of task.labels) facts.push({ text: label, color: LABELS[label] })
  return facts
}

function placeTask(items: readonly Task[], id: string, status: Stage, beforeId: string | null): readonly Task[] {
  const task = items.find((item) => item.id === id)
  if (!task || id === beforeId) return items
  const remaining = items.filter((item) => item.id !== id)
  const before = remaining.findIndex((item) => item.id === beforeId)
  remaining.splice(before < 0 ? remaining.length : before, 0, { ...task, status })
  return remaining
}

function TaskRow({ task, current, onOpen, onComplete, animated }: { task: Task; current: boolean; onOpen: () => void; onComplete: () => void; animated: boolean }) {
  const project = PROJECTS.find((item) => item.id === task.project)
  return (
    <ItemRow
      title={task.title}
      // Every row the same height and the same two answers at the same places («A list read at a glance»): the day,
      // then the project with its dot. The priority, the labels and the steps are in the task's own page.
      ledger={{
        start: task.date === null ? undefined : task.date === TODAY ? <Text tone="spot">{when(task.date)}</Text> : when(task.date),
        text: project?.title ?? 'No project',
        color: project?.color,
      }}
      current={current}
      onClick={onOpen}
      control={<Checkbox aria-label={`Complete “${task.title}”`} checked={false} onCheckedChange={onComplete} animated={animated} />}
    />
  )
}

export function Daylist(props: AppProps) {
  return (
    <CommandsProvider keysIn={appKeys(APP)} palette={false}>
      <DaylistApp {...props} />
    </CommandsProvider>
  )
}

type Timer = { taskId: string; title: string; remaining: number; endsAt: number | null }

function DaylistApp({ device, host, animated, density, look }: AppProps) {
  const phone = device === 'phone'
  const [view, setView] = React.useState<string>('today')
  const [presentation, setPresentation] = React.useState<'list' | 'board'>('list')
  const [boardColumn, setBoardColumn] = React.useState<string>('todo')
  const [tasks, setTasks] = React.useState(TASKS)
  const [stack, setStack] = React.useState(STACK)
  const [chosen, setChosen] = React.useState<string | null>(null)
  const [focusId, setFocusId] = React.useState<string | null>(null)
  const [timer, setTimer] = React.useState<Timer | null>(null)
  const [mode, setMode] = React.useState<'capture' | 'sort'>('capture')
  const [sortChoices, setSortChoices] = React.useState<{ id: string; date: string; project: string } | null>(null)
  const [capture, setCapture] = React.useState('')
  const [adding, setAdding] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [searching, setSearching] = React.useState(false)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const nextId = React.useRef(0)
  const undoneCaptures = React.useRef(new Set<string>())
  const labelId = React.useId()
  const listHeading = React.useRef<HTMLHeadingElement>(null)
  const phoneHeading = React.useRef<HTMLHeadingElement>(null)
  const interaction = useInteraction()

  const dismiss = React.useCallback((id: string) => setNotices((items) => items.filter((notice) => notice.id !== id)), [])
  useInteractionUndo({
    keys: phone ? false : 'Z',
    onConsumed: ({ id }) => dismiss(id),
    onOffer: ({ id, label, undo, hint }) => setNotices((items) => [...items, { id, text: label, undo: { onClick: undo, ...(hint ? { hint } : {}) } }]),
  })

  const timerDeadline = timer?.endsAt
  React.useEffect(() => {
    if (!timerDeadline) return
    const refresh = () => {
      const remaining = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000))
      setTimer((active) => active?.endsAt === timerDeadline ? { ...active, remaining, endsAt: remaining > 0 ? timerDeadline : null } : active)
    }
    const interval = window.setInterval(refresh, 1000)
    return () => window.clearInterval(interval)
  }, [timerDeadline])

  const open = tasks.filter((task) => task.status !== 'done')
  const due = open.filter((task) => task.date !== null && task.date <= TODAY)
  const later = open.filter((task) => task.date !== null && task.date > TODAY).sort((a, b) => a.date!.localeCompare(b.date!))
  const current = due.find((task) => task.id === focusId) ?? due[0]
  const task = tasks.find((item) => item.id === chosen)
  const project = PROJECTS.find((item) => view === `project:${item.id}`)
  const label = view.startsWith('label:') ? view.slice(6) : undefined
  const destination = VIEWS.find((item) => item.id === view)
  const title = project?.title ?? label ?? destination?.label ?? 'Projects'
  const listView = view === 'today' || view === 'upcoming' || Boolean(project || label)
  const boardScope = tasks.filter((item) => {
    if (view === 'today') return item.date !== null && item.date <= TODAY
    if (view === 'upcoming') return item.date !== null && item.date > TODAY
    return project ? item.project === project.id : label !== undefined && item.labels.includes(label)
  })
  const scope = view === 'today' ? due : view === 'upcoming' ? later : boardScope.filter((item) => item.status !== 'done')
  const filter = query.trim().toLowerCase()
  const matches = (item: Task) => `${item.title} ${item.notes} ${item.labels.join(' ')}`.toLowerCase().includes(filter)
  const matching = scope.filter(matches)
  const boardTasks = boardScope.filter(matches)
  const dateGroups = [...new Set(matching.map((item) => item.date))]

  const update = (id: string, change: Partial<Task>) => setTasks((items) => items.map((item) => item.id === id ? { ...item, ...change } : item))
  const openTask = (id: string) => {
    setChosen(id)
    if (phone) requestAnimationFrame(() => phoneHeading.current?.focus({ preventScroll: true }))
  }
  const closeTask = () => {
    setChosen(null)
    if (phone) requestAnimationFrame(() => phoneHeading.current?.focus({ preventScroll: true }))
  }
  const go = (next: string) => {
    if (view !== next) {
      setQuery('')
      setSearching(false)
      setChosen(null)
    }
    setView(next)
  }

  const complete = (target: Task) => {
    update(target.id, { status: 'done' })
    if (chosen === target.id) closeTask()
    if (timer?.taskId === target.id) setTimer(null)
    interaction.emit({ kind: 'commit', source: 'program', tone: 'commit', label: 'Complete task', undo: { label: `Completed “${target.title}”`, run: () => update(target.id, { status: target.status }) } })
  }

  const moveTask = (id: string, columnId: string, beforeId: string | null) => {
    const stage = STAGES.find((item) => item.id === columnId)
    const index = tasks.findIndex((item) => item.id === id)
    const target = tasks[index]
    if (!stage || !target) return
    const originalNext = tasks[index + 1]?.id ?? null
    setTasks((items) => placeTask(items, id, stage.id, beforeId))
    setBoardColumn(stage.id)
    if (stage.id === 'done') setTimer((active) => active?.taskId === id ? null : active)
    interaction.emit({
      kind: 'commit', source: 'program', tone: 'commit', label: 'Move task',
      undo: {
        label: target.status === stage.id ? `Reordered “${target.title}”` : `Moved “${target.title}” to ${stage.title}`,
        run: () => {
          setTasks((items) => placeTask(items, id, target.status, originalNext))
          setBoardColumn(target.status)
        },
      },
    })
  }

  const remove = (target: Task) => {
    setTasks((items) => items.filter((item) => item.id !== target.id))
    closeTask()
    if (timer?.taskId === target.id) setTimer(null)
  }

  const pauseOrResume = () => {
    if (!timer) return
    if (timer.endsAt) {
      setTimer({ ...timer, remaining: Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000)), endsAt: null })
    } else {
      const remaining = timer.remaining || FOCUS_SECONDS
      setTimer({ ...timer, remaining, endsAt: Date.now() + remaining * 1000 })
    }
  }

  const addStackItems = () => {
    const titles = [...new Set(capture.split('\n').map((line) => line.trim()).filter(Boolean))]
    const drafted = titles.map((title) => ({ id: `new-${++nextId.current}`, title }))
    if (drafted.length === 0) return
    setStack((items) => [...drafted, ...items])
    setCapture('')
    setAdding(false)
    interaction.emit({ kind: 'commit', source: 'program', tone: 'commit', label: 'Capture to Stack', undo: {
      label: drafted.length === 1 ? 'Added one item to the Stack' : `Added ${drafted.length} items to the Stack`,
      run: () => {
        const ids = new Set(drafted.map((item) => item.id))
        ids.forEach((id) => undoneCaptures.current.add(id))
        setStack((items) => items.filter((item) => !ids.has(item.id)))
        setTasks((items) => items.filter((item) => !ids.has(item.id)))
        setChosen((id) => id !== null && ids.has(id) ? null : id)
        setTimer((active) => active && ids.has(active.taskId) ? null : active)
      },
    } })
  }

  const first = stack[0]
  const sortDate = sortChoices?.id === first?.id ? sortChoices?.date ?? TODAY : TODAY
  const sortProject = sortChoices?.id === first?.id ? sortChoices?.project ?? 'none' : first?.project ?? 'none'
  const schedule = () => {
    if (!first) return
    const scheduled: Task = { id: first.id, title: first.title, status: 'todo', project: sortProject === 'none' ? null : sortProject, date: sortDate, labels: [], priority: 'None', notes: '', subtasks: [] }
    setTasks((items) => [scheduled, ...items])
    setStack((items) => items.filter((item) => item.id !== first.id))
  }
  const undoSchedule = () => {
    if (!first || undoneCaptures.current.has(first.id)) return
    setTasks((items) => items.filter((item) => item.id !== first.id))
    setStack((items) => [first, ...items])
  }
  const skip = () => setStack((items) => items.length > 1 ? [...items.slice(1), items[0]!] : items)

  useCommand({ id: 'daylist.stack', label: 'Stack', keys: 'B', run: () => go('stack') })
  useCommand({ id: 'daylist.search', label: 'Search tasks', keys: '/', when: listView && !(phone && task), run: () => setSearching(true) })
  useCommand({ id: 'daylist.capture', label: 'Capture to Stack', run: () => setAdding(true) })

  const nav = (target: string, icon: React.ReactNode, label: string, amount?: number) => (
    <NavItem key={target} current={view === target} onClick={() => go(target)} icon={icon} end={amount === undefined ? undefined : <Count value={amount} label="items" reserve />}>{label}</NavItem>
  )

  const projectsIn = (area: (typeof AREAS)[number]) => area.projects.map((item) => nav(`project:${item.id}`, <Dot color={area.color} />, item.title, open.filter((task) => task.project === item.id).length))
  const sidebarExtra = (
    <>
      {AREAS.map((area) => <SidebarGroup key={area.id} label={area.title} icon={<Icon name="folder" />} collapsible>{projectsIn(area)}</SidebarGroup>)}
      <SidebarGroup label="Labels" icon={<Icon name="labels" />} collapsible>
        {Object.keys(LABELS).map((tag) => nav(`label:${tag}`, <Dot color={LABELS[tag]} />, tag))}
      </SidebarGroup>
    </>
  )

  const desktopTools = (
    <>
      <ToolbarSearch label="Search tasks" shortcut="/" value={query} onValueChange={setQuery} open={searching} onOpenChange={setSearching} absent={!listView} animated={animated} />
      <ToolbarButton label="Capture to Stack" variant="outline" icon={<Icon name="plus" />} onClick={() => setAdding(true)} animated={animated}>Capture</ToolbarButton>
    </>
  )

  const viewSwitch = (
    <ToggleGroup aria-label="Task view" value={presentation} onValueChange={(next) => setPresentation(next === 'board' ? 'board' : 'list')} animated={animated} fill={phone}>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="board">Board</ToggleGroupItem>
    </ToggleGroup>
  )

  const stackSwitch = (
    <ToggleGroup aria-label="Stack mode" value={mode} onValueChange={setMode} animated={animated} fill={phone}>
      <ToggleGroupItem value="capture">Captured</ToggleGroupItem>
      <ToggleGroupItem value="sort">Sort <Count value={stack.length} label="items to sort" /></ToggleGroupItem>
    </ToggleGroup>
  )

  const subtitle = view === 'today'
    ? LONG.format(day(TODAY))
    : view === 'stack'
      ? 'Capture first. Decide what to do with it when you sort.'
      : listView
        ? `${scope.length} open ${scope.length === 1 ? 'task' : 'tasks'}`
        : undefined

  // Lists, forms and Kanban boards stay on paper (R4), and Board always keeps full width regardless of ambient measure.
  const places: readonly AmbientPlace[] = VIEWS.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    count: item.id === 'stack' ? stack.length : item.id === 'today' ? due.length : undefined,
    countLabel: 'items',
    measure: (item.id === 'today' || item.id === 'upcoming') && presentation === 'board' ? 'full' : undefined,
    ground: 'paper',
  }))

  const isNativeDesktop = !phone && host === 'native'
  const nativeControls = isNativeDesktop ? (
    <div inert aria-hidden="true" className="hidden self-stretch @xl/showcase:flex">
      <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
    </div>
  ) : undefined

  const drawRows = (items: readonly Task[], group: string) => (
    <ItemList flush divided aria-label={group} animated={animated}>
      {items.map((item) => <TaskRow key={item.id} task={item} current={!phone && item.id === chosen} onOpen={() => openTask(item.id)} onComplete={() => complete(item)} animated={animated} />)}
    </ItemList>
  )

  const timerValue = timer ? `${String(Math.floor(timer.remaining / 60)).padStart(2, '0')}:${String(timer.remaining % 60).padStart(2, '0')}` : ''
  const focusTimer = timer ? (
    <Cluster as="section" aria-label="Focus session" gap="md">
      <ProgressRing size="sm" countdown value={timer.remaining} max={FOCUS_SECONDS} aria-label="Time remaining" valueText={`${Math.floor(timer.remaining / 60)} minutes and ${timer.remaining % 60} seconds remaining`}>{timerValue}</ProgressRing>
      <Column gap="xs">
        <Text variant="strong" role="status">{timer.remaining === 0 ? 'Focus complete' : timer.endsAt ? 'Focusing' : 'Focus paused'}</Text>
        <Text variant="note">{timer.title}</Text>
      </Column>
      <Button variant="outline" size="sm" animated={animated} onClick={pauseOrResume}>
        <Icon name={timer.endsAt ? 'pause' : 'play'} />{timer.endsAt ? 'Pause' : timer.remaining === 0 ? 'Restart' : 'Resume'}
      </Button>
      <Button variant="ghost" size="sm" animated={animated} onClick={() => setTimer(null)}>{timer.remaining === 0 ? 'Dismiss' : 'End session'}</Button>
    </Cluster>
  ) : null

  const nowCard = current && view === 'today' && !filter ? (
    <FocusCard
      aria-label="Focus task"
      eyebrow="Up next"
      title={current.title}
      titleLabel={`Open ${current.title}`}
      onTitleClick={() => openTask(current.id)}
      subtitle={PROJECTS.find((item) => item.id === current.project)?.title}
      actions={[
        { id: 'complete', label: 'Complete', icon: <Icon name="check" />, primary: true, onClick: () => complete(current) },
        { id: 'focus', label: 'Focus', ariaLabel: 'Start a 25-minute focus session', icon: <Icon name="focus" />, pressed: Boolean(timer && timer.taskId === current.id), disabled: Boolean(timer), onClick: () => setTimer({ taskId: current.id, title: current.title, remaining: FOCUS_SECONDS, endsAt: Date.now() + FOCUS_SECONDS * 1000 }) },
        { id: 'next', label: 'Next task', variant: phone ? 'outline' : 'ghost', icon: <Icon name="moveRight" />, disabled: due.length < 2, onClick: () => setFocusId(due[(due.indexOf(current) + 1) % due.length]!.id) },
      ]}
    />
  ) : null

  const taskHeading = phone ? null : (
    <Split gap="md">
      <Column gap="xs">
        <Heading ref={listHeading} tabIndex={-1} size="page">{title}</Heading>
        <Text as="p" variant="note">{subtitle}</Text>
      </Column>
      {viewSwitch}
    </Split>
  )

  const tasksView = (
    <Column gap="xl" pad={phone ? 'lg' : 'xl'} width="page">
      {taskHeading}
      {view === 'today' ? focusTimer : null}
      {nowCard}
      {matching.length === 0 ? (
        <Empty
          title={filter ? 'No matching tasks' : view === 'today' ? 'You’re caught up' : 'No tasks here yet'}
          description={filter ? 'Try another word from the title, notes or labels.' : view === 'today' ? 'Anything still to plan is in the Stack.' : 'Capture an item to give it a date or project.'}
          action={filter ? <Button variant="outline" onClick={() => setQuery('')}>Clear search</Button> : <Button variant="outline" onClick={() => go('stack')}>Open Stack</Button>}
        />
      ) : view === 'today' && current && !filter ? (
        matching.length > 1 ? (
          <ItemGroup flush title="Also due" icon={<Icon name="date" />} count={matching.length - 1}>
            {drawRows(matching.filter((item) => item.id !== current.id), 'Other due tasks')}
          </ItemGroup>
        ) : null
      ) : view === 'upcoming' && !filter ? (
        dateGroups.map((date) => (
          <ItemGroup flush key={date} title={date ? when(date) : 'Unscheduled'} icon={<Icon name="date" />}>
            {drawRows(matching.filter((item) => item.date === date), date ? when(date) : 'Unscheduled tasks')}
          </ItemGroup>
        ))
      ) : drawRows(matching, title)}
    </Column>
  )

  const boardView = (
    <Column gap="lg" pad={phone ? 'lg' : 'xl'}>
      {taskHeading}
      {view === 'today' ? focusTimer : null}
      {filter && boardTasks.length === 0 ? (
        <Empty title="No matching tasks" description="Try another word from the title, notes or labels." action={<Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>} />
      ) : (
        <Board
          aria-label={`${title} task board`}
          columns={STAGES.map((stage) => {
            const items = boardTasks.filter((item) => item.status === stage.id)
            return { ...stage, count: items.length, items }
          })}
          getKey={(item) => item.id}
          column={boardColumn}
          onColumnChange={setBoardColumn}
          onItemReorder={moveTask}
          animated={animated}
          renderItem={(item, { moveAction }) => (
            <BoardCard title={item.title} onClick={() => openTask(item.id)} done={item.status === 'done'} facts={taskFacts(item)} actions={moveAction?.(item.title)} />
          )}
        />
      )}
    </Column>
  )

  const stackHeading = phone ? undefined : (
    <Split gap="md">
      <Column gap="xs">
        <Heading size="page">Stack</Heading>
        <Text as="p" variant="note">{subtitle}</Text>
      </Column>
      {stackSwitch}
    </Split>
  )

  const sortActions = first ? (
    <Cluster justify="end">
      <Button variant="ghost" disabled={stack.length < 2} disabledReason="This is the last item in the Stack" onClick={skip}>Sort later</Button>
      <Button onAction={schedule} undo={{ label: `Scheduled for ${when(sortDate).toLowerCase()}`, run: undoSchedule }} animated={animated}>Schedule task</Button>
    </Cluster>
  ) : undefined

  const stackView = (
    <Page fit={mode === 'sort'} header={stackHeading} footer={mode === 'sort' ? sortActions : undefined}>
      {mode === 'capture' ? (
        <Column gap="md">
          <Cluster justify="between">
            <Heading size="small" level={2} icon={<Icon name="inbox" />}>Captured items</Heading>
            <Button animated={animated} command="daylist.capture" size="sm"><Icon name="plus" /> Capture</Button>
          </Cluster>
          {stack.length ? (
            <ReorderList aria-label="Captured items" items={stack} itemId={(item) => item.id} itemName={(item) => item.title} onReorder={setStack} animated={animated}>
              {(item) => <Text>{item.title}</Text>}
            </ReorderList>
          ) : <Empty title="Nothing waiting" description="Capture a thought and it will appear here." />}
        </Column>
      ) : first ? (
        <Column gap="lg" width="prose">
          <Cluster><Badge variant="secondary">{stack.length === 1 ? 'Last item' : `${stack.length} remaining`}</Badge></Cluster>
          <Heading size="section">{first.title}</Heading>
          <FormField label="Schedule for">
            <DateField value={sortDate} onChange={(date) => setSortChoices({ id: first.id, date: date ?? TODAY, project: sortProject })} picks={SCHEDULE} animated={animated} />
          </FormField>
          <FormField label="Project">
            <Select value={sortProject} options={PROJECT_OPTIONS} onValueChange={(selected) => setSortChoices({ id: first.id, date: sortDate, project: selected })} animated={animated} />
          </FormField>
        </Column>
      ) : (
        <Empty fill title="Stack sorted" description="Scheduled items are waiting in Today or Upcoming." action={<Button onClick={() => go('today')}>Back to Today</Button>} />
      )}
    </Page>
  )

  const editor = task ? (
    <Column gap="lg">
      <FormField label="Title">
        <Input defaultValue={task.title} key={task.id} onBlur={(event) => {
          const label = event.target.value.trim()
          if (label) update(task.id, { title: label })
          else event.target.value = task.title
        }} onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur() }} />
      </FormField>
      {task.subtasks.length > 0 ? (
        <Column as="section" aria-label="Subtasks" gap="sm">
          <Heading level={2} size="label" icon={<Icon name="tasks" />}>Subtasks</Heading>
          <Progress aria-label="Subtasks completed" max={task.subtasks.length} value={task.subtasks.filter((item) => item.done).length} />
          {task.subtasks.map((item, index) => (
            <Checkbox key={item.title} label={item.title} checked={item.done} onCheckedChange={(checked) => update(task.id, { subtasks: task.subtasks.map((entry, at) => at === index ? { ...entry, done: checked === true } : entry) })} animated={animated} />
          ))}
        </Column>
      ) : null}
      <FormField label="Due date">
        <DateField value={task.date} onChange={(date) => update(task.id, { date })} picks={SCHEDULE} animated={animated} />
      </FormField>
      <FormField label="Project">
        <Select value={task.project ?? 'none'} options={PROJECT_OPTIONS} onValueChange={(selected) => update(task.id, { project: selected === 'none' ? null : selected })} animated={animated} />
      </FormField>
      <Column gap="xs">
        <Text variant="strong">Priority</Text>
        <ToggleGroup aria-label="Priority" value={task.priority} onValueChange={(priority) => update(task.id, { priority })} animated={animated}>
          {PRIORITIES.map((priority) => <ToggleGroupItem key={priority} value={priority}>{priority}</ToggleGroupItem>)}
        </ToggleGroup>
      </Column>
      <FormField label="Notes">
        <Textarea value={task.notes} onChange={(event) => update(task.id, { notes: event.target.value })} maxRows={6} />
      </FormField>
      <FormField label="Labels" id={labelId}>
        <ChipsInput id={labelId} value={task.labels} onChange={(labels) => update(task.id, { labels })} suggestions={Object.keys(LABELS)} placeholder="Type a label and press Enter" />
      </FormField>
    </Column>
  ) : null

  const taskActions = task ? (
    <Cluster justify="end">
      <Button variant="ghost" size="sm" onAction={() => remove(task)} undo={{ label: `Deleted “${task.title}”`, run: () => {
        if (!undoneCaptures.current.has(task.id)) setTasks((items) => [...items, task])
      } }}>Delete</Button>
      <Button variant="outline" size="sm" disabled={task.date === TOMORROW} disabledReason="Already scheduled for tomorrow" onAction={() => { update(task.id, { date: TOMORROW }); closeTask() }} undo={{ label: 'Postponed to tomorrow', run: () => update(task.id, { date: task.date }) }}>Tomorrow</Button>
      {task.status === 'done' ? (
        <Button variant={phone ? 'default' : 'outline'} size="sm" onAction={() => update(task.id, { status: 'todo' })} undo={{
          label: `Reopened “${task.title}”`,
          run: () => update(task.id, { status: 'done' }),
        }}>Reopen</Button>
      ) : (
        <Button variant={phone ? 'default' : 'outline'} size="sm" onClick={() => complete(task)}>Complete</Button>
      )}
    </Cluster>
  ) : undefined

  const projectView = (
    <Column gap="xl" pad={phone ? 'lg' : 'xl'} width="page">
      {phone ? null : <Heading size="page">Projects</Heading>}
      {AREAS.map((area) => (
        <ItemGroup key={area.id} title={area.title} icon={<Icon name="folder" />}>
          <NavList aria-label={`${area.title} projects`}>{projectsIn(area)}</NavList>
        </ItemGroup>
      ))}
    </Column>
  )

  const captureForm = (
    <FormField label="What’s on your mind?" help="Write one item per line.">
      <Textarea value={capture} onChange={(event) => setCapture(event.target.value)} placeholder="Send the invoice\nBook the train" maxRows={8} />
    </FormField>
  )
  const captureButton = <Button disabled={!capture.trim()} disabledReason="Enter an item to capture" animated={animated} onClick={addStackItems}>Add to Stack</Button>
  const overlay = phone ? (
    <Sheet open={adding} onOpenChange={setAdding}>
      <SheetContent side="bottom" animated={animated}>
        <SheetHeader>
          <SheetTitle>Capture to Stack</SheetTitle>
          <SheetDescription>Choose a day and project when you sort.</SheetDescription>
        </SheetHeader>
        <Column pad="lg">{captureForm}</Column>
        <SheetFooter>{captureButton}</SheetFooter>
      </SheetContent>
    </Sheet>
  ) : (
    <Dialog open={adding} onOpenChange={setAdding} title="Capture to Stack" description="Choose a day and project when you sort." footer={captureButton} animated={animated}>
      {captureForm}
    </Dialog>
  )

  const statusStrip = (
    <StatusBar>
      <StatusCell>{LONG.format(day(TODAY))}</StatusCell>
      <StatusCell mono>{due.length} due</StatusCell>
      <StatusCell mono>{stack.length} in stack</StatusCell>
      {timer ? <StatusCell end mono tone="warning">{timerValue} focus</StatusCell> : <StatusCell end tone="success">Synced</StatusCell>}
    </StatusBar>
  )

  const subviewOverride = project || label
    ? { ground: 'paper' as const, ...(presentation === 'board' ? { measure: 'full' as const } : {}) }
    : undefined

  const shellFrame = look.ambient
    ? { ambient: look.ambient, ...(subviewOverride ? { frame: subviewOverride } : {}) }
    : { frame: subviewOverride ? { ...DEFAULT_FRAME, ...subviewOverride } : DEFAULT_FRAME }

  return (
    <Host app={APP} device={device} host={host} animated={animated} theme={THEME} look={look} density={density} address={`${APP}.example/${view.replace(':', '/')}`} notices={notices} onDismiss={dismiss}>
      <AmbientShell
        {...shellFrame}
        desktop={isNativeDesktop}
        dragProps={isNativeDesktop ? { 'data-tauri-drag-region': '' } : undefined}
        windowControls={nativeControls}
        brand={{ name: APP_NAME, page: project || label ? title : undefined }}
        places={places}
        place={view}
        onPlaceChange={go}
        onPlaceReselect={project || label ? () => go('projects') : undefined}
        navLabel="Task destinations"
        sidebarExtra={sidebarExtra}
        sidebarExtraLabel="Projects and labels"
        tools={desktopTools}
        status={statusStrip}
        footer={<KeyHints ids={['daylist.stack', 'daylist.search', UNDO_COMMAND]} />}
        inspector={
          <Inspector
            title={task ? task.title : 'Task details'}
            open={Boolean(task)}
            onOpenChange={(open) => { if (!open) closeTask() }}
            animated={animated}
            footer={taskActions}
          >
            {editor}
          </Inspector>
        }
        pageHead={{
          level: 2,
          title,
          titleRef: phoneHeading,
          description: subtitle,
          start: project || label ? (
            <Button variant="ghost" size="icon-sm" aria-label="Back to Projects" onClick={() => go('projects')}>
              <Icon name="back" />
            </Button>
          ) : undefined,
          end: (
            <Cluster gap="xs">
              {listView ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Search tasks"
                  aria-expanded={searching || Boolean(query)}
                  aria-pressed={searching || Boolean(query)}
                  onClick={() => {
                    if (searching && !query) setSearching(false)
                    else setSearching((open) => !open)
                  }}
                >
                  <Icon name="search" />
                </Button>
              ) : null}
              <Button variant="outline" size="icon-sm" aria-label="Capture to Stack" onClick={() => setAdding(true)}>
                <Icon name="plus" />
              </Button>
            </Cluster>
          ),
          search: listView ? (
            <SearchField aria-label="Search tasks" placeholder="Search tasks" value={query} onValueChange={setQuery} />
          ) : undefined,
          searching: listView && (searching || Boolean(query)),
          children: listView ? viewSwitch : view === 'stack' ? stackSwitch : null,
        }}
        overlays={overlay}
        contentLabel={title}
        animated={animated}
      >
        {view === 'stack' ? stackView : view === 'projects' ? projectView : presentation === 'board' ? boardView : tasksView}
      </AmbientShell>
    </Host>
  )
}
