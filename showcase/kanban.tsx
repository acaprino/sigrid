// A live Kanban example backed by the same controlled Board API available to Sigrid apps.
import { useRef, useState } from 'react'
import { Board, BoardCard, type BoardColumn } from '../src/assemblies'
import { Avatar, Badge, Button, Cluster, Column, Heading, Icon, Input, Split, Text, type BadgeTone } from '../src/primitives'
import { Code, Section } from './parts'

type Task = {
  id: string
  key: string
  title: string
  note?: string
  area: string
  priority?: { label: string; tone: BadgeTone }
  owner: string
  due: string
}

const LANES: readonly BoardColumn<Task>[] = [
  {
    id: 'todo',
    title: 'To do',
    tone: 'neutral',
    items: [
      {
        id: 'invite',
        key: 'WK-104',
        title: 'Send the workshop invitation',
        note: 'Confirm calendar links and dietary notes with attendees',
        area: 'Outreach',
        priority: { label: 'High', tone: 'warning' },
        owner: 'Maya',
        due: 'Today',
      },
      {
        id: 'print',
        key: 'WK-107',
        title: 'Order printed workbooks',
        area: 'Materials',
        owner: 'Leo',
        due: 'Apr 26',
      },
      {
        id: 'test',
        key: 'WK-112',
        title: 'Check the room setup',
        area: 'Venue',
        owner: 'Noor',
        due: 'Apr 28',
      },
    ],
  },
  {
    id: 'working',
    title: 'In progress',
    tone: 'accent',
    items: [
      {
        id: 'agenda',
        key: 'WK-101',
        title: 'Draft the workshop agenda',
        note: 'Balance hands-on lab slots with short breaks',
        area: 'Program',
        priority: { label: 'Due soon', tone: 'info' },
        owner: 'Maya',
        due: 'Today',
      },
      {
        id: 'packs',
        key: 'WK-109',
        title: 'Assemble welcome packs',
        area: 'Materials',
        owner: 'Leo',
        due: 'Apr 27',
      },
    ],
  },
  {
    id: 'review',
    title: 'In review',
    tone: 'warning',
    items: [
      {
        id: 'slides',
        key: 'WK-098',
        title: 'Review opening slide deck',
        area: 'Program',
        owner: 'Ada',
        due: 'Apr 25',
      },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    tone: 'success',
    items: [],
  },
]

function QuickAdd({ columnTitle, onAdd }: { columnTitle: string; onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const triggerRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    setOpen(false)
    setDraft('')
    requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const commit = () => {
    const title = draft.trim()
    if (!title) {
      close()
      return
    }
    onAdd(title)
    setDraft('')
    setOpen(false)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }

  if (!open) {
    return (
      <Button
        ref={triggerRef}
        variant="ghost"
        size="sm"
        className="w-full text-ink-mute hover:text-ink"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" />
        Add card
      </Button>
    )
  }

  return (
    <Column gap="xs">
      <Input
        aria-label={`New card in ${columnTitle}`}
        placeholder="Card title…"
        value={draft}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }}
      />
      <Cluster gap="xs">
        <Button size="xs" variant="outline" onClick={commit}>Add</Button>
        <Button size="xs" variant="ghost" onClick={close}>Cancel</Button>
      </Cluster>
    </Column>
  )
}

export function KanbanExample({ animated }: { animated: boolean }) {
  const [lanes, setLanes] = useState(LANES)
  const [nextNum, setNextNum] = useState(113)

  const moveTask = (id: string, columnId: string, beforeKey: string | null) => {
    setLanes((current) => {
      const source = current.find((lane) => lane.items.some((task) => task.id === id))
      const task = source?.items.find((item) => item.id === id)
      const destination = current.find((lane) => lane.id === columnId)
      if (!task || !destination) return current

      const next = destination.items.filter((item) => item.id !== id)
      const before = next.findIndex((item) => item.id === beforeKey)
      next.splice(before < 0 ? next.length : before, 0, task)
      return current.map((lane) => {
        if (lane === destination) return { ...lane, items: next }
        if (lane === source) return { ...lane, items: lane.items.filter((item) => item.id !== id) }
        return lane
      })
    })
  }

  const addTask = (columnId: string, title: string) => {
    const keyNum = nextNum
    setNextNum((n) => n + 1)
    const created: Task = {
      id: `task-${keyNum}`,
      key: `WK-${keyNum}`,
      title,
      area: 'General',
      owner: 'Maya',
      due: 'Next week',
    }
    setLanes((current) =>
      current.map((lane) => (lane.id === columnId ? { ...lane, items: [...lane.items, created] } : lane)),
    )
  }

  const total = lanes.reduce((sum, lane) => sum + lane.items.length, 0)

  return (
    <Column gap="md">
      <Split gap="sm">
        <Column gap="xs">
          <Heading level={3} size="card">Workshop launch</Heading>
          <Text variant="note">{total} tasks across {lanes.length} stages</Text>
        </Column>
      </Split>
      <Board
        aria-label="Workshop launch board"
        headingLevel={4}
        columns={lanes.map((lane) => ({
          ...lane,
          count: lane.items.length,
          footer: <QuickAdd columnTitle={lane.title} onAdd={(title) => addTask(lane.id, title)} />,
        }))}
        getKey={(task) => task.id}
        onItemReorder={moveTask}
        animated={animated}
        renderItem={(task, { column, moveAction }) => (
          <BoardCard
            eyebrow={
              <Cluster gap="sm" align="center" wrap={false}>
                <Text variant="kicker" numeric>{task.key}</Text>
                {task.priority ? (
                  <Badge tone={task.priority.tone}>{task.priority.label}</Badge>
                ) : (
                  <Badge variant="secondary">{task.area}</Badge>
                )}
              </Cluster>
            }
            title={task.title}
            description={task.note}
            done={column === 'done'}
            contextualActions
            actions={moveAction?.(task.title)}
            footer={
              <>
                <Cluster gap="xs" align="center" wrap={false}>
                  <Avatar name={task.owner} size="xs" decorative />
                  <Text variant="caption">{task.owner}</Text>
                </Cluster>
                <Cluster gap="xs" align="center" wrap={false}>
                  <Icon name="date" />
                  <Text variant="caption" numeric>{task.due}</Text>
                </Cluster>
              </>
            }
          />
        )}
      />
    </Column>
  )
}

export function Kanban({ animated }: { animated: boolean }) {
  return (
    <Section
      id="kanban"
      title="Kanban Board"
      icon="structure"
      unframed
      note={<>Import <Code>Board</Code> and <Code>BoardCard</Code> from <Code>@acaprino/sigrid/assemblies</Code>. Pass your ordered columns and update them in <Code>onItemReorder</Code>. Its third argument is the key to insert before, or <Code>null</Code> to append. Use <Code>eyebrow</Code>, <Code>description</Code> and <Code>footer</Code> on <Code>BoardCard</Code> for structured ticket hierarchy, and put <Code>moveAction</Code> in <Code>actions</Code> for keyboard and touch moves.</>}
    >
      <KanbanExample animated={animated} />
    </Section>
  )
}
