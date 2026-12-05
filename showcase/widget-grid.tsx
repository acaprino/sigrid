// A dashboard whose agenda, task and activity cards reveal more detail at each size.
import { useState } from 'react'
import { WidgetGrid, type WidgetGridItem } from '../src/reorder'
import { Column, Progress, Text } from '../src/primitives'

const initial: WidgetGridItem[] = [
  { id: 'agenda', title: 'Today', icon: 'date', size: 'medium' },
  { id: 'tasks', title: 'In progress', icon: 'check', size: 'small' },
  { id: 'activity', title: 'Recent activity', icon: 'clock', size: 'large' },
]
const lines: Record<string, readonly string[]> = {
  agenda: ['09:30   Review the prototype', '11:00   Planning session', '14:30   Design handoff'],
  tasks: ['3 of 5 tasks complete', 'Review the navigation', 'Publish the notes'],
  activity: ['Workshop notes updated', 'Alex shared the agenda', 'Prototype approved'],
}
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

export function WidgetGridExample({ preview, animated }: { preview?: boolean; animated?: boolean }) {
  const [items, setItems] = useState(() => preview ? initial : readLayout())
  function keep(next: WidgetGridItem[]) {
    setItems(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next.map(({ id, size }) => ({ id, size }))))
    } catch { /* The arrangement remains available for this visit when storage is disabled. */ }
  }
  return (
    <WidgetGrid aria-label="Workspace overview" items={items} animated={animated} onLayoutChange={preview ? undefined : keep}
      renderItem={(item, size) => (
        <Column gap="sm">
          {lines[item.id]?.slice(0, { small: 1, medium: 2, large: 3 }[size]).map((line, at) =>
            <Text key={line} variant={at === 0 ? 'strong' : 'note'}>{line}</Text>)}
          {item.id === 'tasks' && <Progress value={60} aria-label="Tasks complete" />}
        </Column>
      )}
    />
  )
}
