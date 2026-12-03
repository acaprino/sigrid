// A live Kanban example backed by the same controlled Board API available to Sigrid apps.
import { useState } from 'react'
import { Board, BoardCard, type BoardColumn } from '../src/assemblies'
import { Column, Heading } from '../src/primitives'
import { Code, Section } from './parts'

type Task = { id: string; title: string; area: string; owner: string }

const LANES: readonly BoardColumn<Task>[] = [
  { id: 'todo', title: 'To do', items: [
    { id: 'invite', title: 'Send the workshop invitation', area: 'Outreach', owner: 'Maya' },
    { id: 'print', title: 'Order printed workbooks', area: 'Materials', owner: 'Leo' },
    { id: 'test', title: 'Check the room setup', area: 'Venue', owner: 'Noor' },
  ] },
  { id: 'working', title: 'In progress', items: [
    { id: 'agenda', title: 'Draft the workshop agenda', area: 'Program', owner: 'Maya' },
    { id: 'packs', title: 'Assemble welcome packs', area: 'Materials', owner: 'Leo' },
  ] },
  { id: 'done', title: 'Done', items: [] },
]

export function KanbanExample({ animated }: { animated: boolean }) {
  const [lanes, setLanes] = useState(LANES)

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

  return (
    <Column gap="md">
      <Heading size="card">Workshop launch</Heading>
      <Board
        aria-label="Workshop launch board"
        columns={lanes.map((lane) => ({ ...lane, count: lane.items.length }))}
        getKey={(task) => task.id}
        onItemReorder={moveTask}
        animated={animated}
        renderItem={(task, { moveAction }) => (
          <BoardCard title={task.title} facts={[{ text: task.area }, { text: task.owner }]} actions={moveAction?.(task.title)} />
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
      note={<>Import <Code>Board</Code> and <Code>BoardCard</Code> from <Code>@acaprino/sigrid/assemblies</Code>. Pass your ordered columns and update them in <Code>onItemReorder</Code>. Its third argument is the key to insert before, or <Code>null</Code> to append. Put <Code>moveAction</Code> in the card’s actions for keyboard and touch moves.</>}
    >
      <KanbanExample animated={animated} />
    </Section>
  )
}
