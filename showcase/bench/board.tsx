// Isolated bench for `Board` and `BoardCard` (lane geometry, concentric radii, hover-reveal actions,
// keyboard move & focus restore, quick-add footer, empty column drop target, RTL, and mobile chips).
import * as React from 'react'
import { Board, BoardCard, type BoardColumn } from '../../src/assemblies'
import { Avatar, Badge, Button, Checkbox, Cluster, Column, Heading, Icon, Text, type BadgeTone } from '../../src/primitives'

type BenchTask = {
  id: string
  key: string
  title: string
  note?: string
  area: string
  priority?: { label: string; tone: BadgeTone }
  owner: string
  due: string
  checked?: boolean
  legacyFacts?: boolean
}

const INITIAL_COLUMNS: readonly BoardColumn<BenchTask>[] = [
  {
    id: 'todo',
    title: 'To do',
    color: 'slate',
    movable: true,
    items: [
      {
        id: 't-1',
        key: 'SIG-101',
        title: 'Finalize onboarding copy',
        note: 'Keep first-run instructions under three steps',
        area: 'Copy',
        priority: { label: 'High', tone: 'warning' },
        owner: 'Maya',
        due: 'Today',
      },
      {
        id: 't-2',
        key: 'SIG-104',
        title: 'Audit keyboard shortcuts',
        area: 'A11y',
        owner: 'Leo',
        due: 'Apr 26',
        legacyFacts: true,
      },
      {
        id: 't-3',
        key: 'SIG-108',
        title: 'Confirm checklist items',
        area: 'QA',
        owner: 'Noor',
        due: 'Apr 28',
        checked: false,
      },
    ],
  },
  {
    id: 'progress',
    title: 'In progress',
    color: 'blue',
    movable: true,
    items: [
      {
        id: 't-4',
        key: 'SIG-099',
        title: 'Polish Kanban lane hierarchy',
        note: 'Verify light, dark and RTL contrast',
        area: 'Design',
        priority: { label: 'Due soon', tone: 'spot' },
        owner: 'Ada',
        due: 'Today',
      },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    color: 'green',
    movable: true,
    items: [],
  },
]

export default function BoardBench() {
  const [columns, setColumns] = React.useState(INITIAL_COLUMNS)
  const [opened, setOpened] = React.useState<string>('none')
  const [addedCount, setAddedCount] = React.useState(0)
  const [page, setPage] = React.useState(false)

  const moveItem = (key: string, columnId: string, beforeKey: string | null) => {
    // What a test asks of an app that saves elsewhere (`data-board-answer` on the page): a refusal, or an answer that
    // comes when the test sends `board-answer` to the window.
    const answer = document.documentElement.dataset.boardAnswer
    if (answer === 'refused') return new Promise<void>((_, refuse) => window.setTimeout(() => refuse(new Error('refused')), 80))
    if (answer === 'late') return new Promise<void>((done) => window.addEventListener('board-answer', () => { placeItem(key, columnId, beforeKey); done() }, { once: true }))
    placeItem(key, columnId, beforeKey)
    return undefined
  }

  const placeItem = (key: string, columnId: string, beforeKey: string | null) => {
    setColumns((current) => {
      const source = current.find((col) => col.items.some((item) => item.id === key))
      const item = source?.items.find((entry) => entry.id === key)
      const destination = current.find((col) => col.id === columnId)
      if (!item || !destination) return current
      const next = destination.items.filter((entry) => entry.id !== key)
      const before = next.findIndex((entry) => entry.id === beforeKey)
      next.splice(before < 0 ? next.length : before, 0, item)
      return current.map((col) => {
        if (col === destination) return { ...col, items: next }
        if (col === source) return { ...col, items: col.items.filter((entry) => entry.id !== key) }
        return col
      })
    })
  }

  const moveColumn = (columnId: string, beforeId: string | null) => {
    setColumns((current) => {
      const moved = current.find((col) => col.id === columnId)
      if (!moved) return current
      const rest = current.filter((col) => col.id !== columnId)
      const before = beforeId ? rest.findIndex((col) => col.id === beforeId) : -1
      rest.splice(before < 0 ? rest.length : before, 0, moved)
      return rest
    })
  }

  const toggleChecked = (id: string) => {
    setColumns((current) =>
      current.map((col) => ({
        ...col,
        items: col.items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
      })),
    )
  }

  const addQuick = (columnId: string) => {
    const n = addedCount + 1
    setAddedCount(n)
    const created: BenchTask = {
      id: `added-${n}`,
      key: `SIG-${120 + n}`,
      title: `Quick card ${n}`,
      area: 'Inbox',
      owner: 'Maya',
      due: 'Tomorrow',
    }
    setColumns((current) =>
      current.map((col) => (col.id === columnId ? { ...col, items: [...col.items, created] } : col)),
    )
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Kanban board bench</Heading>
        <Text variant="muted" data-testid="board-telemetry">
          opened:{opened} added:{addedCount} order:{columns.map((c) => `${c.id}(${c.items.map((i) => i.id).join(',')})`).join('|')}
        </Text>
        <Cluster>
          <Button variant="outline" size="sm" aria-pressed={page} onClick={() => setPage(!page)}>As wide as the page</Button>
        </Cluster>
      </Column>

      <Board
        aria-label="Release workflow board"
        headingLevel={2}
        inset={page}
        columns={[...(page ? [{ id: 'none', title: 'No stage', items: [], dropOnly: true }] : []), ...columns.map((col) => ({
          ...col,
          count: col.items.length,
          footer: (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-ink-mute hover:text-ink"
              onClick={() => addQuick(col.id)}
            >
              <Icon name="plus" />
              Add card to {col.title}
            </Button>
          ),
        }))]}
        getKey={(task) => task.id}
        onItemReorder={moveItem}
        itemData={(task) => ({ 'application/x-bench-task': task.key })}
        onColumnMove={moveColumn}
        renderItem={(task, { column, moveAction }) =>
          task.legacyFacts ? (
            <BoardCard
              title={task.title}
              facts={[{ text: task.area }, { text: task.owner }, { text: '@keys', color: 'violet', label: 'All with @keys', onClick: () => setOpened('label') }]}
              onClick={() => setOpened(task.id)}
              actions={moveAction?.(task.title)}
            />
          ) : (
            <BoardCard
              eyebrow={
                <Cluster gap="xs" align="center">
                  <Text variant="kicker" numeric>{task.key}</Text>
                  <Badge variant="secondary">{task.area}</Badge>
                  {task.priority ? <Badge tone={task.priority.tone}>{task.priority.label}</Badge> : null}
                </Cluster>
              }
              title={task.title}
              description={task.note}
              done={column === 'done' || task.checked === true}
              control={
                task.checked !== undefined ? (
                  <Checkbox
                    aria-label={`Complete ${task.title}`}
                    checked={task.checked}
                    onCheckedChange={() => toggleChecked(task.id)}
                  />
                ) : undefined
              }
              onClick={() => setOpened(task.id)}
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
          )
        }
      />
    </Column>
  )
}
