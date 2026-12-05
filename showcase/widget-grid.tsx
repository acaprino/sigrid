// A workspace dashboard whose cards show more of their data at each size: an agenda, a checklist that can be ticked,
// a revenue trend, the team, the activity log and the storage in use.
import { useState } from 'react'
import { WidgetGrid, type WidgetGridItem, type WidgetSize } from '../src/reorder'
import { LineChart } from '../src/chart'
import { ItemList, ItemRow, Sparkline } from '../src/components'
import { Avatar, AvatarGroup, Checkbox, Cluster, Column, Dot, Icon, Progress, Split, Text } from '../src/primitives'

const initial: WidgetGridItem[] = [
  { id: 'agenda', title: 'Today', icon: 'date', size: 'medium' },
  { id: 'tasks', title: 'In progress', icon: 'check', size: 'small' },
  { id: 'team', title: 'Team', icon: 'contacts', size: 'small' },
  { id: 'revenue', title: 'Revenue', icon: 'graph', size: 'medium' },
  { id: 'activity', title: 'Recent activity', icon: 'clock', size: 'medium' },
  { id: 'storage', title: 'Storage', icon: 'data', size: 'small' },
]
/** How many entries of a list a card shows at each size. */
const SHOWN: Record<WidgetSize, number> = { small: 1, medium: 2, large: 3 }

const events = [
  { time: '09:30', title: 'Review the prototype', place: 'Studio, with Ada and Grace' },
  { time: '11:00', title: 'Planning session', place: 'Room 2, the whole team' },
  { time: '14:30', title: 'Design handoff', place: 'Online, with Katherine' },
]
const tasks = ['Review the navigation', 'Publish the notes', 'Update the changelog', 'Check the contrast', 'Send the invitations']
const months = [
  { month: 'Jan', recorded: 31, planned: 30 }, { month: 'Feb', recorded: 34, planned: 33 },
  { month: 'Mar', recorded: 33, planned: 36 }, { month: 'Apr', recorded: 39, planned: 39 },
  { month: 'May', recorded: 43, planned: 42 }, { month: 'Jun', recorded: 48, planned: 45 },
]
const team = [
  { name: 'Ada Lovelace', role: 'Design', doing: 'Reviewing the prototype', online: true },
  { name: 'Grace Hopper', role: 'Engineering', doing: 'Fixing the import', online: true },
  { name: 'Katherine Johnson', role: 'Research', doing: 'Reading the interviews', online: false },
  { name: 'Alan Turing', role: 'Engineering', doing: 'Writing the tests', online: true },
]
const activity = [
  { icon: 'file', title: 'Workshop notes updated', who: 'Ada Lovelace', time: '10:42' },
  { icon: 'send', title: 'Agenda shared with the team', who: 'Grace Hopper', time: '10:15' },
  { icon: 'check', title: 'Prototype approved', who: 'Katherine Johnson', time: '09:58' },
  { icon: 'upload', title: 'Three recordings uploaded', who: 'Alan Turing', time: '09:20' },
  { icon: 'branch', title: 'Import fix merged', who: 'Grace Hopper', time: 'Yesterday' },
] as const
const CAPACITY = 50
const storage = [
  { label: 'Documents', used: 18 },
  { label: 'Images', used: 12 },
  { label: 'Archives', used: 6 },
]
const usedStorage = storage.reduce((sum, part) => sum + part.used, 0)
const storageKey = 'sigrid.showcase.widget-grid'

function readLayout(): WidgetGridItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(saved)) return initial
    const remaining = new Map(initial.map((item) => [item.id, item]))
    const restored: WidgetGridItem[] = []
    for (const entry of saved) {
      const item = remaining.get(entry?.id)
      if (!item || !['small', 'medium', 'large'].includes(entry.size)) continue
      restored.push({ ...item, size: entry.size })
      remaining.delete(item.id)
    }
    return [...restored, ...remaining.values()]
  } catch {
    return initial
  }
}

function Agenda({ size }: { size: WidgetSize }) {
  const next = events[0]
  if (size === 'small' && next) {
    return (
      <Column gap="xs">
        <Text variant="strong">{next.title}</Text>
        <Text variant="note">{next.time}, {events.length - 1} more today</Text>
      </Column>
    )
  }
  return (
    <ItemList aria-label="Today's events" animated={false}>
      {events.slice(0, SHOWN[size]).map((event) =>
        <ItemRow plain key={event.time} title={event.title} meta={event.time} description={size === 'large' ? event.place : undefined} />)}
    </ItemList>
  )
}

function Tasks({ size, done, toggle, animated }: { size: WidgetSize; done: ReadonlySet<string>; toggle: (task: string) => void; animated?: boolean | undefined }) {
  // The open tasks first, so a small card shows what is left to do.
  const listed = [...tasks.filter((task) => !done.has(task)), ...tasks.filter((task) => done.has(task))]
  return (
    <Column gap="sm">
      <Text variant="strong">{done.size} of {tasks.length} tasks complete</Text>
      <Progress value={done.size} max={tasks.length} aria-label="Tasks complete" />
      {size !== 'small' && (
        <Column gap="xs">
          {listed.slice(0, size === 'large' ? tasks.length : 3).map((task) =>
            <Checkbox key={task} label={task} checked={done.has(task)} onCheckedChange={() => toggle(task)} animated={animated} />)}
        </Column>
      )}
    </Column>
  )
}

function Team({ size }: { size: WidgetSize }) {
  const online = team.filter((person) => person.online).length
  if (size === 'small') {
    return (
      <Column gap="sm" align="start">
        <AvatarGroup label="Team" surface="raised" items={team.map(({ name }) => ({ name }))} />
        <Text variant="note">{online} of {team.length} online</Text>
      </Column>
    )
  }
  return (
    <ItemList aria-label="Team" animated={false}>
      {team.map((person) => (
        <ItemRow plain key={person.name} leading={<Avatar size="sm" name={person.name} decorative />} title={person.name}
          description={size === 'large' ? `${person.role}. ${person.doing}` : person.role}
          end={<Cluster wrap={false} gap="xs"><Dot tone={person.online ? 'success' : 'neutral'} /><Text variant="caption">{person.online ? 'Online' : 'Away'}</Text></Cluster>} />
      ))}
    </ItemList>
  )
}

function Revenue({ size }: { size: WidgetSize }) {
  const figure = (
    <Column gap="xs">
      <Text variant="strong">€48k in June</Text>
      <Text variant="note" tone="success">12% more than in May</Text>
    </Column>
  )
  if (size === 'small') return figure
  if (size === 'medium') {
    return (
      <Column gap="sm">
        {figure}
        <Sparkline label="Revenue from January to June" values={months.map((row) => row.recorded)} area highlightLast />
      </Column>
    )
  }
  return (
    <Column gap="sm">
      {figure}
      <LineChart aria-label="Revenue by month, in thousands of euros" xKey="month" height={220} data={months}
        series={[{ key: 'recorded', label: 'Recorded' }, { key: 'planned', label: 'Planned', dashed: true }]}
        formatValue={(value) => `€${value}k`} />
    </Column>
  )
}

function Activity({ size }: { size: WidgetSize }) {
  return (
    <ItemList aria-label="Recent activity" animated={false}>
      {activity.slice(0, size === 'large' ? activity.length : SHOWN[size] + 1).map((entry) =>
        <ItemRow plain key={entry.title} leading={<Icon name={entry.icon} />} title={entry.title} meta={entry.time}
          description={size === 'small' ? undefined : entry.who} />)}
    </ItemList>
  )
}

function Storage({ size }: { size: WidgetSize }) {
  const total = (
    <Column gap="xs">
      <Split>
        <Text variant="strong">{usedStorage} of {CAPACITY} GB</Text>
        <Text variant="caption">{CAPACITY - usedStorage} GB free</Text>
      </Split>
      <Progress value={usedStorage} max={CAPACITY} aria-label="Storage in use" valueText={`${usedStorage} of ${CAPACITY} gigabytes`} />
    </Column>
  )
  if (size === 'small') return total
  return (
    <Column gap="md">
      {total}
      {storage.slice(0, size === 'large' ? storage.length : 2).map((part) => (
        <Column gap="xs" key={part.label}>
          <Split>
            <Text>{part.label}</Text>
            <Text variant="caption">{part.used} GB</Text>
          </Split>
          <Progress size="sm" value={part.used} max={CAPACITY} aria-label={part.label} valueText={`${part.used} gigabytes`} />
        </Column>
      ))}
    </Column>
  )
}

export function WidgetGridExample({ preview, animated }: { preview?: boolean; animated?: boolean }) {
  // The card of the catalogue is narrow: three cards at their smallest say what the grid is.
  const [items, setItems] = useState<WidgetGridItem[]>(() => preview ? initial.slice(0, 3).map((item) => ({ ...item, size: 'small' as const })) : readLayout())
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set(tasks.slice(0, 3)))
  function keep(next: WidgetGridItem[]) {
    setItems(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next.map(({ id, size }) => ({ id, size }))))
    } catch { /* The arrangement remains available for this visit when storage is disabled. */ }
  }
  function toggle(task: string) {
    const next = new Set(done)
    if (!next.delete(task)) next.add(task)
    setDone(next)
  }
  return (
    <WidgetGrid aria-label="Workspace overview" items={items} animated={animated} onLayoutChange={preview ? undefined : keep}
      renderItem={(item, size) => {
        switch (item.id) {
          case 'agenda': return <Agenda size={size} />
          case 'tasks': return <Tasks size={size} done={done} toggle={toggle} animated={animated} />
          case 'team': return <Team size={size} />
          case 'revenue': return <Revenue size={size} />
          case 'activity': return <Activity size={size} />
          case 'storage': return <Storage size={size} />
          default: return null
        }
      }}
    />
  )
}
