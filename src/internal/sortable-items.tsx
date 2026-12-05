// Shared drag sensors, announcements and motion preferences for ordered lists and widget grids.
import * as React from "react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, type SortingStrategy } from "@dnd-kit/sortable"
import { moveMs, onMotionChange, useMotionAllowed } from "./motion"
import { useWords } from "../words"

export function SortableItems<Item>({ items, itemId, itemName, onReorder, animated, root, strategy, children }: {
  items: readonly Item[]
  itemId: (item: Item) => string
  itemName: (item: Item) => string
  onReorder: (items: Item[], move: { from: number; to: number }) => void
  animated?: boolean | undefined
  root: React.RefObject<HTMLElement | null>
  strategy: SortingStrategy
  children: (duration: number) => React.ReactNode
}) {
  const words = useWords()
  const moving = useMotionAllowed(animated)
  const duration = React.useSyncExternalStore(onMotionChange, () => moving ? moveMs("reorder") : 0, () => 0)
  const ids = items.map(itemId)
  // A small move before a drag starts, so a press on the handle is still a press.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, scrollBehavior: duration > 0 ? "smooth" : "auto" }),
  )
  const at = (id: UniqueIdentifier) => ids.indexOf(String(id))
  const name = (id: UniqueIdentifier) => {
    const item = items[at(id)]
    return item === undefined ? "" : itemName(item)
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => words.reorder.taken(name(active.id), at(active.id) + 1, ids.length),
    onDragOver: ({ active, over }) => (over ? words.reorder.moved(name(active.id), at(over.id) + 1, ids.length) : undefined),
    onDragEnd: ({ active, over }) => (over ? words.reorder.put(name(active.id), at(over.id) + 1, ids.length) : words.reorder.back(name(active.id))),
    onDragCancel: ({ active }) => words.reorder.back(name(active.id)),
  }
  // A row is taken: until it is put down or put back, Escape means «put it back» and nothing else.
  const taken = React.useRef(false)

  React.useEffect(() => {
    const view = root.current?.ownerDocument.defaultView
    // Mark Escape before an overlay hears it. The original event still reaches dnd-kit's document listener.
    const keepEscape = (event: KeyboardEvent) => {
      if (taken.current && event.key === "Escape") event.preventDefault()
    }
    view?.addEventListener("keydown", keepEscape, true)
    return () => view?.removeEventListener("keydown", keepEscape, true)
  }, [root])
  const id = React.useId()
  const end = ({ active, over }: DragEndEvent) => {
    taken.current = false
    if (!over || active.id === over.id) return
    const from = at(active.id)
    const to = at(over.id)
    if (from < 0 || to < 0) return
    onReorder(arrayMove([...items], from, to), { from, to })
  }
  return (
    <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragStart={() => { taken.current = true }} onDragCancel={() => { taken.current = false }} onDragEnd={end} accessibility={{ announcements, screenReaderInstructions: { draggable: words.reorder.instructions } }}>
      <SortableContext items={ids} strategy={strategy}>{children(duration)}</SortableContext>
    </DndContext>
  )
}
