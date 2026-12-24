// Ritmo, a daily planner for the theme bench. One in-memory task list feeds every view and project filter.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, extendFrame, useInteraction } from '../src/index'
import { Button, Checkbox, Cluster, Column, Dot, Heading, Icon, Input, Page, Select, Text } from '../src/primitives'
import { Dialog, Empty, FormField, ItemGroup, ItemList, ItemRow, Toasts, type ToastItem } from '../src/components'
import { NavItem, SidebarGroup, ThemeShell, ToolbarButton, useAppShell, type ThemePlace } from '../src/layout'
import { CommandsProvider, useCommand, useInteractionUndo } from '../src/assemblies'
import type { BenchAppProps } from './theme-bench-apps'
import { useExampleState } from './example-state'
import { useTitleLevel } from './title-level'

const FRAME = extendFrame('feed', { measure: 'page', foot: 'none' })

export const ANDANTE_PLACES = [
  { id: 'today', label: 'Oggi', icon: 'date' },
  { id: 'inbox', label: 'In arrivo', icon: 'inbox' },
  { id: 'upcoming', label: 'Prossime', icon: 'calendarDays' },
  { id: 'done', label: 'Fatte', icon: 'checkCircle' },
] as const satisfies readonly ThemePlace[]

const PROJECTS = [
  { value: 'studio', label: 'Studio', color: 'blue' },
  { value: 'home', label: 'Casa', color: 'emerald' },
  { value: 'personal', label: 'Personale', color: 'violet' },
]
const DAYS = [
  { value: 'today', label: 'Oggi' },
  { value: 'upcoming', label: 'Domani' },
  { value: 'inbox', label: 'Senza data' },
]
type Task = { id: number; title: string; project: string; day: string; time: string; done: boolean }
const INITIAL_TASKS: Task[] = [
  { id: 1, title: 'Rivedere le bozze del catalogo', project: 'studio', day: 'today', time: '09:00', done: false },
  { id: 2, title: 'Confermare la consegna della libreria', project: 'home', day: 'today', time: '10:30', done: false },
  { id: 3, title: 'Inviare il preventivo a Marta', project: 'studio', day: 'today', time: '11:45', done: false },
  { id: 4, title: 'Scegliere le foto per la mostra', project: 'studio', day: 'today', time: '14:00', done: false },
  { id: 5, title: 'Ritirare la bici in officina', project: 'personal', day: 'today', time: '17:30', done: false },
  { id: 6, title: 'Prenotare il treno per Torino', project: 'personal', day: 'today', time: '', done: false },
  { id: 7, title: 'Ordinare le stampe', project: 'studio', day: 'upcoming', time: '10:00', done: false },
  { id: 8, title: 'Portare i libri in biblioteca', project: 'personal', day: 'upcoming', time: '16:00', done: false },
  { id: 9, title: 'Scegliere la lampada per lo studio', project: 'home', day: 'inbox', time: '', done: false },
  { id: 10, title: 'Cercare un corso di fotografia', project: 'personal', day: 'inbox', time: '', done: false },
  { id: 11, title: 'Mandare la pianta alla tipografia', project: 'studio', day: 'today', time: '08:30', done: true },
]

function groupOf(task: Task) {
  if (task.done) return 'Attività completate'
  if (task.day === 'inbox') return 'Senza data'
  if (task.day === 'upcoming') return 'Domani'
  if (!task.time) return 'Senza orario'
  return task.time < '12:00' ? 'Mattina' : 'Pomeriggio e sera'
}

function PlannerHeading({ title, summary }: { title: string; summary: string }) {
  const titleLevel = useTitleLevel()
  // On a narrow frame PageHead and the centre action in BottomTabs take over.
  if (useAppShell().sidebar === 'drawer') return null
  return (
    <Cluster justify="between">
      <Column gap="xs">
        <Heading level={titleLevel} size="page">{title}</Heading>
        <Text variant="note">{summary}</Text>
      </Column>
      <Button command="ritmo.add"><Icon name="plus" />Aggiungi attività</Button>
    </Cluster>
  )
}

function TaskRow({ task, animated, onEdit, onToggle }: {
  task: Task
  animated: boolean | undefined
  onEdit: () => void
  onToggle: () => void
}) {
  const narrow = useAppShell().sidebar === 'drawer'
  const project = PROJECTS.find((entry) => entry.value === task.project)!
  const time = task.time ? [{ text: task.time, numeric: true }] : []
  return (
    <ItemRow title={task.title} wrapTitle done={task.done} onClick={onEdit}
      control={<Checkbox aria-label={task.title} checked={task.done} animated={animated} onCheckedChange={onToggle} />}
      facts={narrow ? [...time, { text: project.label, color: project.color }] : time}
      meta={narrow ? undefined : <Cluster gap="xs" wrap={false}><Text variant="note">{project.label}</Text><Dot color={project.color} /></Cluster>}
    />
  )
}

function Planner({ scheme, onToggleScheme, desktop, place = 'today', onPlaceChange, animated }: BenchAppProps) {
  const [tasks, setTasks] = useExampleState('tasks', INITIAL_TASKS)
  const [project, setProject] = useExampleState('project', '')
  const [draft, setDraft] = React.useState<Task | null>(null)
  // A new task left with Esc, the cross or a press outside is offered again as it was. «Annulla» discards it, and an
  // edit of an existing task is dropped whichever way it closes.
  const kept = React.useRef<Task | null>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const [nextId, setNextId] = useExampleState('nextId', INITIAL_TASKS.length + 1)
  const { emit } = useInteraction()
  const dismiss = (id: string) => setNotices((list) => list.filter((notice) => notice.id !== id))
  useInteractionUndo({
    onOffer: (entry) => setNotices([{ id: entry.id, text: entry.label, undo: { label: 'Annulla', hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
  })
  useCommand({
    id: 'ritmo.add', label: 'Aggiungi attività', keys: 'N', when: !draft,
    run: () => {
      if (kept.current) return setDraft(kept.current)
      setDraft({ id: nextId, title: '', time: '', day: place === 'done' ? 'today' : place, project: project || 'personal', done: false })
      setNextId((id) => id + 1)
    },
  })

  const filtered = tasks.filter((task) => !project || task.project === project)
  const viewOf = (task: Task) => task.done ? 'done' : task.day
  const places = ANDANTE_PLACES.map((entry) => ({
    ...entry,
    count: entry.id === 'inbox' || entry.id === 'today' ? filtered.filter((task) => viewOf(task) === entry.id).length : undefined,
    countLabel: 'attività',
  }))
  const visible = filtered.filter((task) => viewOf(task) === place)
    .sort((a, b) => (a.time || '24:00').localeCompare(b.time || '24:00'))
  const groups: Record<string, Task[]> = {}
  for (const task of visible) (groups[groupOf(task)] ??= []).push(task)
  const label = places.find((entry) => entry.id === place)?.label ?? 'Oggi'
  const title = project ? `${label} · ${PROJECTS.find((p) => p.value === project)!.label}` : label
  const summary = place === 'today'
    ? `${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} · ${visible.length} attività`
    : `${visible.length} attività`
  const original = tasks.find((task) => task.id === draft?.id)

  function commit(task: Task, previous: Task | undefined, message: string) {
    setTasks((list) => previous ? list.map((item) => item.id === task.id ? task : item) : [...list, task])
    emit({
      kind: 'commit', tone: 'commit', source: 'program', label: message,
      undo: { run: () => setTasks((list) => previous
        ? list.map((item) => item.id === task.id ? previous : item)
        : list.filter((item) => item.id !== task.id)) },
    })
  }
  function save() {
    if (!draft?.title.trim()) return
    const task = { ...draft, title: draft.title.trim() }
    commit(task, original, original ? 'Attività aggiornata' : 'Attività aggiunta')
    if (project && project !== task.project) setProject('')
    if (viewOf(task) !== place) onPlaceChange?.(viewOf(task))
    discard()
  }
  function discard() {
    if (!original) kept.current = null
    setDraft(null)
  }
  function leave() {
    if (draft && !original) kept.current = draft.title.trim() ? draft : null
    setDraft(null)
  }

  return (
    <ThemeShell
      frame={FRAME}
      brand={{ name: 'Ritmo', mark: <Icon name="checkCircle" /> }}
      desktop={desktop}
      animated={animated}
      places={places}
      place={place}
      onPlaceChange={(id) => onPlaceChange?.(id)}
      pageHead={{ title, level: useTitleLevel(), description: summary }}
      bottomAction={{ label: 'Aggiungi attività', command: 'ritmo.add' }}
      tools={<ToolbarButton label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'} icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} onClick={onToggleScheme} />}
      sidebarExtraLabel="Progetti"
      sidebarExtra={
        <SidebarGroup label="I miei progetti">
          {PROJECTS.map((p) => (
            <NavItem key={p.value} icon={<Dot color={p.color} />} aria-pressed={p.value === project}
              end={p.value === project ? <Icon name="check" /> : undefined}
              onClick={() => setProject(project === p.value ? '' : p.value)}>
              {p.label}
            </NavItem>
          ))}
        </SidebarGroup>
      }
      actions={notices.length > 0 && <Toasts inline items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />}
      overlays={
        <Dialog open={draft !== null} onOpenChange={(open) => { if (!open) leave() }}
          title={original ? 'Modifica attività' : 'Nuova attività'} animated={animated}
          footer={<>
            <Button variant="ghost" onAction={discard}>Annulla</Button>
            <Button disabled={!draft?.title.trim()} onAction={save}>{original ? 'Salva' : 'Aggiungi'}</Button>
          </>}>
          {draft && (
            <Column gap="lg">
              <FormField label="Attività" required>
                <Input value={draft.title} placeholder="Cosa devi fare?" onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) save() }} />
              </FormField>
              <FormField label="Progetto">
                <Select options={PROJECTS} value={draft.project} onValueChange={(value) => setDraft({ ...draft, project: value })} renderMark={(p) => <Dot color={p.color} />} />
              </FormField>
              <FormField label="Quando">
                <Select options={DAYS} value={draft.day} onValueChange={(day) => setDraft({ ...draft, day, time: day === 'inbox' ? '' : draft.time })} />
              </FormField>
              <FormField label="Ora">
                <Input type="time" disabled={draft.day === 'inbox'} value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} />
              </FormField>
            </Column>
          )}
        </Dialog>
      }
    >
      <Page>
        <PlannerHeading title={title} summary={summary} />
        {project && <Cluster><Button variant="ghost" edge="start" onAction={() => setProject('')}><Icon name="clearFilter" />Tutti i progetti</Button></Cluster>}
        {visible.length === 0 && <Empty title="Nessuna attività" description={project ? 'Prova a mostrare tutti i progetti.' : 'Le attività di questa sezione appariranno qui.'}
          action={!project && place !== 'done' ? <Button variant="outline" command="ritmo.add">Aggiungi attività</Button> : undefined} />}
        {Object.entries(groups).map(([name, items]) => (
          <ItemGroup key={name} title={name} level={3} flush prominent collapsible summary={items.length === 1 ? '1 attività' : items.length + ' attività'} animated={animated}>
            <ItemList aria-label={name} flush divided animated={animated}>
              {items.map((task) => (
                <TaskRow key={task.id} task={task} animated={animated} onEdit={() => setDraft(task)}
                  onToggle={() => commit({ ...task, done: !task.done }, task, task.done ? 'Attività riaperta' : 'Attività completata')} />
              ))}
            </ItemList>
          </ItemGroup>
        ))}
      </Page>
    </ThemeShell>
  )
}

export function AndanteDemo(props: BenchAppProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <Planner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
