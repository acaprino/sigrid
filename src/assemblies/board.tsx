// A board: the columns of one flow side by side (to do, doing, done; the sections of a project), each a lane of cards
// the person carries between or within columns. The app holds the columns and their cards and updates them when
// the board requests a move. What a card shows is the app's (`renderItem`), laid out with `BoardCard`.
// The cards are dragged with the pointer (the browser's own drag, so a card can also be dropped outside the board, on a
// place of the sidebar, with the data `itemData` adds). With positional reordering, `moveAction` gives the card a menu
// for keyboard and touch. A column the app marks `movable` is dragged by its
// heading to another place. Files and links dropped from outside reach `onExternalDrop`, with the column and the card
// under the pointer. In a narrow window or a compact frame, one column fills most of the board and the next peeks in.
// The chips name the columns and take the person to one with a tap.
import * as React from "react"

import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { FOCUS_RING } from "../lib/focus"
import { GripVertical } from "../internal/chrome-glyphs"
import { COARSE, NARROW, useMedia } from "../internal/media"
import { motionCurve, moveMs, useMotion, type MotionImpl } from "../internal/motion"
import { showBoardDragPreview } from "../internal/board-drag-preview"
import { useEdgeAutoScroll } from "../internal/edge-scroll"
import { useWords } from "../words"
import { Count } from "../primitives/count"
import { Dot, type DotProps } from "../primitives/dot"
import { Button } from "../primitives/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../primitives/dropdown-menu"
import { Icon } from "../icons"
import { ChipStrip } from "../components/chip-strip"
import type { ItemFact } from "../components/item-list"

/** What a dragged card carries: its key. A column carries its id under its own type, so the two never mix. */
export const BOARD_ITEM_TYPE = "application/x-sigrid-board-item"
export const BOARD_COLUMN_TYPE = "application/x-sigrid-board-column"

export type BoardColumn<T> = {
  id: string
  /** The name of the column: the heading of its lane, and the name of its chip on a phone. */
  title: string
  /** A leading mark for the column (an `Icon` of 16px), before the name. */
  icon?: React.ReactNode
  /** The colour the person gave to it: an 8px dot before the name (R10). */
  color?: string | undefined
  /** A semantic status dot before the name when `color` is absent (stays vivid in neutral themes). */
  tone?: DotProps["tone"] | undefined
  /** How many cards it holds, beside the name; the app's number (a column may show fewer than it holds). */
  count?: number | string | undefined
  /** Its cards, in their order. */
  items: readonly T[]
  /** What an empty column says. Default: the toolkit's words (`board.empty`). */
  empty?: React.ReactNode
  /** What is done to the column (a menu), at the end of its heading. */
  actions?: React.ReactNode
  /** At the foot of the lane, under the last card: a field that adds a card to this column. */
  footer?: React.ReactNode
  /**
   * A column that is there only to be dropped on (the cards that belong to none of the others): a narrow strip, always
   * in its place so the board does not shift, lit while a card is dragged. It shows no cards and has no chip.
   */
  dropOnly?: boolean | undefined
  /** Its heading drags it to another place among the other movable columns (with `onColumnMove`). */
  movable?: boolean | undefined
}

export type BoardItemState = {
  /** The id of the card's column. */
  column: string
  /** True while the card is being dragged. */
  held: boolean
  /** With `onItemReorder`, renders the keyboard and touch move menu. Put it in `BoardCard.actions` and name the card. */
  moveAction?: ((label: string) => React.ReactNode) | undefined
}

export type BoardProps<T> = {
  /** The name of the board for screen readers («Kitchen renovation, board»). */
  "aria-label": string
  columns: readonly BoardColumn<T>[]
  /** The stable key of a card, unique across the board. */
  getKey: (item: T) => string
  /** What a card shows (a `BoardCard`). */
  renderItem: (item: T, state: BoardItemState) => React.ReactNode
  /** A card dropped on a column. Used when `onItemReorder` is absent. */
  onItemMove?: ((key: string, columnId: string) => void) | undefined
  /** A positional move within or between columns. Insert before `beforeKey` or append when it is null. Enables the move menu. */
  onItemReorder?: ((key: string, columnId: string, beforeKey: string | null) => void) | undefined
  /** The data a dragged card also carries, by type: what a place outside the board reads when the card is dropped on it. */
  itemData?: ((item: T) => Readonly<Record<string, string>>) | undefined
  /** A movable column dropped on another: it goes before it (on its start half) or after it; `beforeId` null is the end. */
  onColumnMove?: ((columnId: string, beforeId: string | null) => void) | undefined
  /** Something dropped from outside the board (files, a link): on a column, and on a card when it fell on one. */
  onExternalDrop?: ((target: { column: string; item?: string | undefined }, data: DataTransfer) => void) | undefined
  /** After the last column: a lane that adds a column (a field). */
  after?: React.ReactNode
  /** The column shown in the compact layout, when the app holds it. */
  column?: string | undefined
  onColumnChange?: ((columnId: string) => void) | undefined
  /** The level of each column's name in the page's outline. Default 3: the board sits under the page's title and a
   * section heading; 2 where the board is the page's one section. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined
  /**
   * Enables the settling motion when a card reaches another column (off by default, never with prefers-reduced-motion).
   * A removed card fades and its room closes up. Column chips show their lane immediately.
   */
  animated?: boolean | undefined
}

const typesOf = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? [])
// Below this width the frame cannot show two full desktop lanes with their gap and padding.
const COMPACT_BOARD_WIDTH = 640

type ItemDestination = { column: string; beforeKey: string | null }

const BoardPlacements = React.createContext<ReadonlyMap<string, string> | null>(null)

/** An outgoing card stays for a real removal only. Card moves paint a single copy in the destination, which lands. */
function AnimatedBoardItem({ motion, column, itemKey, arrived, children }: {
  motion: MotionImpl
  column: string
  itemKey: string
  arrived: boolean
  children: React.ReactNode
}) {
  const liveColumn = React.useContext(BoardPlacements)?.get(itemKey)
  const [land] = React.useState(arrived)
  const exit = motion.rowExit()
  const landing = land ? { initial: { y: -motion.TRAVEL_PX.card }, animate: { y: 0 }, transition: { ...exit.transition, y: { duration: moveMs("card-land") / 1000, ease: [...motionCurve("enter")] } } } : {}
  return (
    <motion.Leaving>
      {(leaving) => {
        if (liveColumn !== undefined && liveColumn !== column) return null
        return (
          <motion.m.li {...exit} {...landing} inert={leaving} className={leaving ? "overflow-hidden" : undefined}>
            {children}
          </motion.m.li>
        )
      }}
    </motion.Leaving>
  )
}

function insertionAt(e: React.DragEvent<HTMLElement>): string | null {
  const cards = e.currentTarget.querySelectorAll<HTMLElement>(
    ':scope > [data-slot="board-items"] > ul > li:not([inert]) > [data-slot="board-item"]',
  )
  for (const card of cards) {
    const box = card.getBoundingClientRect()
    if (e.clientY < box.top + box.height / 2) return card.dataset.itemKey ?? null
  }
  return null
}

/** The columns of one flow side by side, each a lane of cards carried from one to another. */
function Board<T>({ "aria-label": label, columns, getKey, renderItem, onItemMove, onItemReorder, itemData, onColumnMove, onExternalDrop, after, column: heldColumn, onColumnChange, headingLevel = 3, animated }: BoardProps<T>) {
  const words = useWords()
  const narrowWindow = useMedia(NARROW)
  const coarse = useMedia(COARSE)
  const motion = useMotion(animated)
  const row = React.useRef<HTMLDivElement>(null)
  const [compact, setCompact] = React.useState(false)
  const narrow = narrowWindow || compact
  const canDrag = Boolean(onItemMove || onItemReorder) && !narrow && !coarse
  React.useLayoutEffect(() => {
    const element = row.current
    if (!element) return
    const measure = () => {
      if (element.clientWidth > 0) setCompact(element.clientWidth < COMPACT_BOARD_WIDTH)
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const lanes = React.useRef(new Map<string, HTMLElement>())
  const moveButtons = React.useRef(new Map<string, HTMLButtonElement>())
  const pendingFocus = React.useRef<{
    key: string
    column: string
    from: string
    dropOnly: boolean
    button: HTMLButtonElement | undefined
    menu: HTMLElement | null
  } | null>(null)
  const dragKey = React.useRef<string | null>(null)
  const dragTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearDragPreview = React.useRef<(() => void) | null>(null)
  const scrollSelection = React.useRef<string | undefined>(undefined)
  const real = columns.filter((c) => !c.dropOnly)
  const placements = new Map<string, string>()
  for (const col of real) for (const item of col.items) placements.set(getKey(item), col.id)
  // Where each card was at the last drawing: a card found in another column has just arrived there, and lands.
  const placed = React.useRef(new Map<string, string>())
  React.useLayoutEffect(() => {
    const before = placed.current
    placed.current = placements
    if (dragKey.current !== null && before.has(dragKey.current) && !placements.has(dragKey.current)) endItemDrag()
  })
  useEdgeAutoScroll(row)
  const [own, setOwn] = React.useState(real[0]?.id ?? "")
  const selected = heldColumn ?? own
  const shown = real.some((col) => col.id === selected) ? selected : real[0]?.id
  const [held, setHeld] = React.useState<string | null>(null)
  const [mark, setMark] = React.useState<{ id: string; side: "before" | "after" } | null>(null)
  const [itemMark, setItemMark] = React.useState<ItemDestination | null>(null)
  const movable = columns.filter((c) => c.movable && !c.dropOnly)
  const dragging = held !== null

  const endItemDrag = () => {
    clearDragPreview.current?.()
    clearDragPreview.current = null
    if (dragTimer.current !== null) clearTimeout(dragTimer.current)
    dragTimer.current = null
    dragKey.current = null
    setHeld(null)
    setItemMark(null)
  }
  React.useEffect(() => () => {
    clearDragPreview.current?.()
    if (dragTimer.current !== null) clearTimeout(dragTimer.current)
  }, [])

  const show = (id: string) => {
    if (heldColumn === undefined) setOwn(id)
    onColumnChange?.(id)
  }
  const laneOffset = (box: HTMLElement, lane: HTMLElement) => {
    const style = getComputedStyle(box)
    const frame = box.getBoundingClientRect()
    const bounds = lane.getBoundingClientRect()
    const padding = Number.parseFloat(style.scrollPaddingInlineStart) || 0
    return style.direction === "rtl" ? bounds.right - frame.right + padding : bounds.left - frame.left - padding
  }

  const scrollToLane = React.useCallback((id: string) => {
    const lane = lanes.current.get(id)
    const box = row.current
    if (lane && box) box.scrollBy?.({ left: laneOffset(box, lane), behavior: "instant" })
  }, [])
  const goTo = (id: string) => {
    scrollSelection.current = undefined
    if (heldColumn === undefined || heldColumn === id) scrollToLane(id)
    show(id)
  }
  // Follow an external selection without interrupting the momentum of a scroll reported to the app.
  React.useLayoutEffect(() => {
    if (!narrow || heldColumn === undefined || shown === undefined) return
    const fromScroll = scrollSelection.current === shown
    scrollSelection.current = undefined
    if (!fromScroll) scrollToLane(shown)
  }, [heldColumn, narrow, shown, scrollToLane])

  const onScroll = () => {
    const box = row.current
    if (!narrow || !box) return
    let best: string | undefined
    let distance = Infinity
    for (const c of real) {
      const lane = lanes.current.get(c.id)
      if (!lane) continue
      const d = Math.abs(laneOffset(box, lane))
      if (d < distance) {
        best = c.id
        distance = d
      }
    }
    if (best === undefined || best === shown) {
      scrollSelection.current = undefined
    } else if (best !== scrollSelection.current) {
      scrollSelection.current = best
      show(best)
    }
  }

  // Restore focus to the moved card once the controlled columns contain it in the new lane.
  React.useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    const destination = placed.current.get(pending.key)
    if (pending.dropOnly ? destination !== undefined : destination !== pending.column) return
    pendingFocus.current = null
    const lane = lanes.current.get(pending.dropOnly ? pending.from : pending.column)
    const button = moveButtons.current.get(pending.key)
    const target = button && lane?.contains(button) ? button : lane
    if (!target) return
    const doc = target.ownerDocument
    const active = doc.activeElement
    if (active && active !== doc.body && active !== pending.button && !pending.menu?.contains(active)) return
    if (narrow && !pending.dropOnly) {
      scrollToLane(pending.column)
      if (shown !== pending.column) show(pending.column)
    }
    target.focus({ preventScroll: true })
    target.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" })
  })

  const changesPlacement = (key: string, col: BoardColumn<T>, beforeKey: string | null) => {
    const index = col.items.findIndex((item) => getKey(item) === key)
    const next = col.items[index + 1]
    return index === -1 || (beforeKey !== key && beforeKey !== (next === undefined ? null : getKey(next)))
  }

  const markItem = (col: BoardColumn<T>, beforeKey: string | null) => {
    const key = dragKey.current
    if (key === null || !changesPlacement(key, col, beforeKey)) {
      if (itemMark) setItemMark(null)
      return
    }
    if (itemMark?.column !== col.id || itemMark.beforeKey !== beforeKey) setItemMark({ column: col.id, beforeKey })
  }

  const sideOf = (e: React.DragEvent<HTMLElement>): "before" | "after" => {
    const box = e.currentTarget.getBoundingClientRect()
    const rtl = typeof getComputedStyle === "function" && getComputedStyle(e.currentTarget).direction === "rtl"
    const end = e.clientX > box.left + box.width / 2
    return end !== rtl ? "after" : "before"
  }
  const over = (col: BoardColumn<T>) => (e: React.DragEvent<HTMLElement>) => {
    const types = typesOf(e)
    if (types.includes(BOARD_COLUMN_TYPE)) {
      if (!onColumnMove || !col.movable) return
      e.preventDefault()
      const side = sideOf(e)
      if (mark?.id !== col.id || mark.side !== side) setMark({ id: col.id, side })
      return
    }
    if (types.includes(BOARD_ITEM_TYPE)) {
      if (onItemMove || onItemReorder) e.preventDefault()
      if (onItemReorder) markItem(col, insertionAt(e))
    } else if (onExternalDrop) e.preventDefault()
  }
  const leave = (id: string) => (e: React.DragEvent<HTMLElement>) => {
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return
    if (mark?.id === id) setMark(null)
    if (itemMark?.column === id) setItemMark(null)
  }
  const drop = (col: BoardColumn<T>) => (e: React.DragEvent<HTMLElement>) => {
    const types = typesOf(e)
    if (types.includes(BOARD_COLUMN_TYPE)) {
      e.preventDefault()
      setMark(null)
      const moved = e.dataTransfer.getData(BOARD_COLUMN_TYPE)
      if (!onColumnMove || !col.movable || !moved || moved === col.id) return
      const at = movable.findIndex((c) => c.id === col.id)
      const before = sideOf(e) === "before" ? col.id : (movable[at + 1]?.id ?? null)
      // Right after itself: it does not move.
      if (before !== moved) onColumnMove(moved, before)
      return
    }
    e.preventDefault()
    if (types.includes(BOARD_ITEM_TYPE)) {
      const key = e.dataTransfer.getData(BOARD_ITEM_TYPE)
      endItemDrag()
      if (!key) return
      if (onItemReorder) {
        const beforeKey = insertionAt(e)
        if (changesPlacement(key, col, beforeKey)) onItemReorder(key, col.id, beforeKey)
      } else {
        onItemMove?.(key, col.id)
      }
      return
    }
    onExternalDrop?.({ column: col.id }, e.dataTransfer)
  }

  /** The surface of a card: what is taken up and carried. */
  const surface = (item: T, col: BoardColumn<T>, index: number) => {
    const key = getKey(item)
    const previous = col.items[index - 1]
    const next = col.items[index + 1]
    const afterNext = col.items[index + 2]
    const isHeld = held === key
    const insert = itemMark?.column === col.id
      ? itemMark.beforeKey === key ? "before" : itemMark.beforeKey === null && next === undefined ? "after" : undefined
      : undefined
    const moveAction = onItemReorder ? (name: string) => {
      const move = (column: BoardColumn<T>, beforeKey: string | null) => {
        const button = moveButtons.current.get(key)
        const menuId = button?.getAttribute("aria-controls")
        pendingFocus.current = column === col ? null : {
          key, column: column.id, from: col.id, dropOnly: column.dropOnly === true, button,
          menu: menuId ? button?.ownerDocument.getElementById(menuId) ?? null : null,
        }
        onItemReorder(key, column.id, beforeKey)
      }
      const destinations = columns.filter((column) => column.id !== col.id)
      if (destinations.length === 0 && previous === undefined && next === undefined) return null
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild hint={words.board.move} animated={animated}>
            <Button
              ref={(el) => {
                if (!el) return
                moveButtons.current.set(key, el)
                return () => {
                  if (moveButtons.current.get(key) === el) moveButtons.current.delete(key)
                }
              }}
              size="icon-xs"
              variant="ghost"
              className="pointer-coarse:size-11"
              aria-label={words.board.moveCard(name)}
            >
              <Icon name="more" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" animated={animated}>
            {previous !== undefined ? <DropdownMenuItem value="up" onSelect={() => move(col, getKey(previous))}><Icon name="moveUp" />{words.board.moveUp}</DropdownMenuItem> : null}
            {next !== undefined ? <DropdownMenuItem value="down" onSelect={() => move(col, afterNext === undefined ? null : getKey(afterNext))}><Icon name="moveDown" />{words.board.moveDown}</DropdownMenuItem> : null}
            {destinations.length > 0 && (previous !== undefined || next !== undefined) ? <DropdownMenuSeparator /> : null}
            {destinations.map((destination) => (
              <DropdownMenuItem key={destination.id} value={`column:${destination.id}`} onSelect={() => move(destination, null)}>
                <Icon name="column" />{destination.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )
    } : undefined
    return (
      <div
        data-slot="board-item"
        data-item-key={key}
        data-held={isHeld ? "" : undefined}
        data-insert={insert}
        draggable={canDrag || undefined}
        onDragStart={
          canDrag
            ? (e) => {
                for (const [type, value] of Object.entries(itemData?.(item) ?? {})) {
                  if (type.toLowerCase() !== BOARD_COLUMN_TYPE) e.dataTransfer.setData(type, value)
                }
                e.dataTransfer.setData(BOARD_ITEM_TYPE, key)
                e.dataTransfer.effectAllowed = "move"
                clearDragPreview.current?.()
                clearDragPreview.current = showBoardDragPreview(e.currentTarget, e.dataTransfer, e.clientX, e.clientY)
                // After the browser has taken the card's picture: dimmed before, the picture would be dimmed too.
                dragKey.current = key
                dragTimer.current = setTimeout(() => setHeld(key), 0)
              }
            : undefined
        }
        onDrop={(e) => {
          const types = typesOf(e)
          if (types.includes(BOARD_ITEM_TYPE) || types.includes(BOARD_COLUMN_TYPE) || !onExternalDrop) return
          e.preventDefault()
          e.stopPropagation()
          onExternalDrop({ column: col.id, item: key }, e.dataTransfer)
        }}
        className={cn(
          "relative isolate rounded-md bg-raised shadow-xs data-held:opacity-35 data-held:shadow-none data-held:ring-1 data-held:ring-line data-held:ring-inset has-[[data-slot=board-card-title]:active]:bg-selected",
          canDrag && "cursor-grab active:cursor-grabbing active:shadow-xs",
          "data-insert:before:pointer-events-none data-insert:before:absolute data-insert:before:inset-x-0 data-insert:before:h-0.5 data-insert:before:rounded-full data-insert:before:bg-accent-mark",
          "data-[insert=before]:before:-top-1 data-[insert=after]:before:-bottom-1",
          motion && "motion-safe:transition-[box-shadow,opacity,background-color] motion-safe:duration-(--motion-t-card-land)",
        )}
      >
        {renderItem(item, { column: col.id, held: isHeld, moveAction })}
      </div>
    )
  }
  /** The cards of a lane: with motion on, a card taken away fades and its room closes up (`ROW_EXIT`). */
  const cards = (col: BoardColumn<T>) =>
    motion ? (
      <BoardPlacements.Provider value={placements}>
        <motion.Presence>
          {col.items.map((item, index) => {
            const key = getKey(item)
            return (
              <AnimatedBoardItem key={key} itemKey={key} column={col.id} arrived={(placed.current.get(key) ?? col.id) !== col.id} motion={motion}>
                {surface(item, col, index)}
              </AnimatedBoardItem>
            )
          })}
        </motion.Presence>
      </BoardPlacements.Provider>
    ) : (
      col.items.map((item, index) => <li key={getKey(item)}>{surface(item, col, index)}</li>)
    )

  return (
    <div data-slot="board" data-dragging={dragging ? "" : undefined} className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col">
      {narrow && real.length > 1 ? (
        <div data-slot="board-chips" className="pb-3">
          <ChipStrip aria-label={words.board.columns} surface="sheet" animated={false} items={real.map((c) => ({ value: c.id, label: c.title, color: c.color, pressed: c.id === shown }))} onToggle={goTo} />
        </div>
      ) : null}
      <div
        ref={row}
        role="group"
        aria-label={label}
        onScroll={onScroll}
        onDragEnd={() => {
          endItemDrag()
          setMark(null)
        }}
        data-scroll-x=""
        data-scroll-shade="x"
        className={cn("flex min-h-0 flex-1 items-stretch gap-3 overflow-x-auto overscroll-x-contain px-0.5 pt-0.5 pb-2 scroll-px-0.5", !dragging && "pointer-coarse:snap-x pointer-coarse:snap-mandatory")}
      >
        {columns.map((col) =>
          col.dropOnly ? (
            <section
              key={col.id}
              aria-label={col.title}
              data-slot="board-drop-column"
              data-lit={dragging ? "" : undefined}
              data-item-target={itemMark?.column === col.id ? "" : undefined}
              onDragOver={over(col)}
              onDragLeave={leave(col.id)}
              onDrop={drop(col)}
              className="flex w-10 shrink-0 snap-start items-center justify-center self-stretch rounded-lg border border-dashed border-line bg-paper-2/40 data-lit:border-accent-mark/50 data-lit:bg-paper-2/80 data-item-target:bg-selected/60"
            >
              <span className="rotate-180 text-2xs font-medium whitespace-nowrap text-ink-soft [writing-mode:vertical-rl]">{col.title}</span>
            </section>
          ) : (
            <BoardLane
              key={col.id}
              col={col}
              narrow={narrow}
              mark={mark?.id === col.id ? mark.side : undefined}
              itemTarget={itemMark?.column === col.id && col.items.length === 0}
              laneRef={(el) => {
                if (el) lanes.current.set(col.id, el)
                else lanes.current.delete(col.id)
              }}
              onDragOver={over(col)}
              onDragLeave={leave(col.id)}
              onDrop={drop(col)}
              headingDrag={
                onColumnMove && col.movable && !narrow && !coarse
                  ? (e) => {
                      e.dataTransfer.setData(BOARD_COLUMN_TYPE, col.id)
                      e.dataTransfer.effectAllowed = "move"
                    }
                  : undefined
              }
              empty={col.empty ?? words.board.empty}
              headingLevel={headingLevel}
            >
              {cards(col)}
            </BoardLane>
          ),
        )}
        {after ? <div data-slot="board-after" className="w-64 shrink-0 self-start snap-start rounded-lg border border-dashed border-line/80 p-2">{after}</div> : null}
      </div>
    </div>
  )
}

function BoardLane<T>({ col, narrow, mark, itemTarget, laneRef, onDragOver, onDragLeave, onDrop, headingDrag, empty, headingLevel, children }: {
  col: BoardColumn<T>
  narrow: boolean
  mark: "before" | "after" | undefined
  itemTarget: boolean
  laneRef: (el: HTMLElement | null) => void
  onDragOver: React.DragEventHandler<HTMLElement>
  onDragLeave: React.DragEventHandler<HTMLElement>
  onDrop: React.DragEventHandler<HTMLElement>
  headingDrag: React.DragEventHandler<HTMLElement> | undefined
  empty: React.ReactNode
  headingLevel: 2 | 3 | 4 | 5 | 6
  children: React.ReactNode
}) {
  const id = React.useId()
  const Name = `h${headingLevel}` as const
  return (
    <section
      ref={laneRef}
      aria-labelledby={id}
      tabIndex={-1}
      data-slot="board-column"
      data-column-id={col.id}
      data-drop={mark}
      data-item-target={itemTarget || undefined}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        // Stretches to match sibling lanes while `board-items` stays `flex-initial`, keeping the foot right under the last card.
        "flex max-h-full min-h-48 max-w-full shrink-0 snap-start flex-col rounded-lg border border-line/70 bg-paper-2/65 p-2",
        FOCUS_TARGET,
        narrow ? "w-11/12 max-w-96" : "min-w-64 flex-1 basis-68 max-w-88",
        "data-item-target:border-accent-mark/50 data-item-target:bg-selected/60",
        // Where a column dragged by its heading would land: an accent line on that side of this lane.
        "data-[drop=before]:border-s-2 data-[drop=before]:border-s-accent-mark data-[drop=after]:border-e-2 data-[drop=after]:border-e-accent-mark",
      )}
    >
      <div
        data-slot="board-column-heading"
        draggable={headingDrag ? true : undefined}
        onDragStart={headingDrag}
        className={cn(
          "flex min-h-(--control-sm) shrink-0 items-center gap-2 px-1 py-1 text-ink pointer-coarse:min-h-11",
          headingDrag && "cursor-grab active:cursor-grabbing",
        )}
      >
        {col.icon ? <span data-slot="board-column-icon" className="flex size-4 shrink-0 items-center justify-center text-ink-soft [&_svg:not([class*='size-'])]:size-4">{col.icon}</span> : null}
        {col.color || col.tone ? <Dot color={col.color} tone={col.tone} /> : null}
        <Name id={id} className="min-w-0 truncate text-sm font-semibold leading-5 text-ink">
          {col.title}
        </Name>
        {col.count === undefined ? null : <Count value={col.count} showZero rolling={false} className="font-medium" />}
        {col.actions || headingDrag ? (
          <span className="ms-auto flex shrink-0 items-center gap-1">
            {col.actions}
            {headingDrag ? <GripVertical aria-hidden="true" data-slot="board-column-grip" className="size-3.5 shrink-0 text-ink-mute" /> : null}
          </span>
        ) : null}
      </div>
      {/* Leave room for the focus ring, the top insertion bar, and a card settling above its final position. */}
      <div data-slot="board-items" data-scroll-shade="" className="min-h-0 flex-initial overflow-y-auto overscroll-held px-0.5 pt-2 pb-1">
        <ul role="list" aria-labelledby={id} aria-hidden={col.items.length === 0 || undefined} className="peer space-y-2 empty:hidden">
          {children}
        </ul>
        {col.items.length === 0 ? (
          <p data-slot="board-empty" className="flex min-h-24 items-center justify-center rounded-md border border-transparent px-3 py-6 text-center text-2xs text-ink-mute peer-has-[li]:hidden">
            {empty}
          </p>
        ) : null}
      </div>
      {col.footer ? <div data-slot="board-column-footer" className="shrink-0 pt-2">{col.footer}</div> : null}
    </section>
  )
}

export type BoardCardProps = {
  /** Compact top metadata above the title: a ticket key, a category `Badge`, or a status mark. */
  eyebrow?: React.ReactNode
  /** What the card is: the whole of it, on as many lines as it needs. */
  title: React.ReactNode
  /** The name of the button that opens the card, when the title is not plain words. */
  titleLabel?: string | undefined
  /** Quiet secondary line under the title (clamped to two lines). */
  description?: React.ReactNode
  /** Opens the thing: the whole card is its button, under the controls. */
  onClick?: (() => void) | undefined
  /** The thing is done: the title is struck through and muted. */
  done?: boolean | undefined
  /** Before the title, on its first line: a `Checkbox`. */
  control?: React.ReactNode
  /** Before the title: a thumbnail, the mark of a kind. Not a control. */
  leading?: React.ReactNode
  /** Short facts under the title, as an `ItemRow`'s: those with `onClick` are controls, after the ones only read. */
  facts?: readonly ItemFact[] | undefined
  /** At the end of the top line: what is done to the thing (a menu). Quiet at rest on fine pointers, shown on hover or focus. */
  actions?: React.ReactNode
  /** Under the facts: the parts of the thing (its steps), a bar of how far it is, a button that moves it on. */
  below?: React.ReactNode
  /** At the foot of the card: assignee, due date, priority or progress aligned across start and end. */
  footer?: React.ReactNode
}

const ABOVE = "relative z-10"
const INTERACTIVE_ABOVE = "[&_:is(a,button,[role=button],input,select)]:relative [&_:is(a,button,[role=button],input,select)]:z-10"

/** What a card of a `Board` shows: the same parts as a row of a list, laid out on a card. */
function BoardCard({ eyebrow, title, titleLabel, description, onClick, done = false, control, leading, facts, actions, below, footer }: BoardCardProps) {
  const read = facts?.filter((fact) => !fact.onClick) ?? []
  const pressed = facts?.filter((fact) => fact.onClick) ?? []
  const titleStyle = cn("min-w-0 flex-1 text-start text-sm font-medium leading-5 wrap-break-word text-ink", done && "text-ink-mute line-through")
  const actionSlot = actions ? (
    <span data-slot="board-card-actions" className={cn("-me-1 -my-1 flex shrink-0 items-center gap-1", ABOVE)}>
      {actions}
    </span>
  ) : null
  const heading = onClick ? (
    <button
      type="button"
      aria-label={titleLabel}
      onClick={onClick}
      data-slot="board-card-title"
      data-done={done ? "" : undefined}
      // The whole card opens the thing: the button's area covers it, under the controls (`ABOVE`).
      className={cn(titleStyle, "touch-manipulation cursor-default outline-hidden after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring")}
    >
      {title}
    </button>
  ) : (
    <div data-slot="board-card-title" data-done={done ? "" : undefined} className={titleStyle}>{title}</div>
  )
  return (
    <div data-slot="board-card" className="relative flex flex-col gap-2 p-3 text-sm text-ink-soft">
      {eyebrow ? (
        <div data-slot="board-card-eyebrow" className="flex min-w-0 items-center justify-between gap-2 text-2xs text-ink-mute tabular-nums">
          <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1", INTERACTIVE_ABOVE)}>{eyebrow}</div>
          {actionSlot}
        </div>
      ) : null}
      <div className="flex min-w-0 items-start gap-2">
        {control ? <span className={cn("flex h-lh shrink-0 items-center", ABOVE)}>{control}</span> : null}
        {leading ? <span className="flex h-lh shrink-0 items-center text-ink-mute [&_svg:not([class*='size-'])]:size-4">{leading}</span> : null}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            {heading}
            {description ? (
              <p data-slot="board-card-description" className="m-0 line-clamp-2 text-xs leading-(--text-xs--line-height) text-ink-mute">
                {description}
              </p>
            ) : null}
          </div>
          {read.length > 0 ? (
            <span data-slot="board-card-facts" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-ink-mute">
              {read.map((fact, at) => (
                <React.Fragment key={at}>
                  {at > 0 && !fact.color ? <span aria-hidden="true">·</span> : null}
                  <span data-slot="board-card-fact" className={cn("inline-flex min-w-0 items-center gap-1", fact.numeric && "tabular-nums", fact.tone === "strong" && "font-medium text-ink-soft")}>
                    {fact.color ? <Dot color={fact.color} /> : null}
                    <span className="truncate">{fact.text}</span>
                  </span>
                </React.Fragment>
              ))}
            </span>
          ) : null}
          {pressed.length > 0 ? (
            <span data-slot="board-card-fact-controls" className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-2xs", ABOVE)}>
              {pressed.map((fact, at) => (
                <button key={at} type="button" data-slot="board-card-fact" aria-label={fact.label} onClick={fact.onClick} className={cn("inline-flex min-w-0 touch-manipulation cursor-default items-center gap-1 rounded-sm text-ink-mute hover:text-ink active:bg-selected active:text-selected-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11", FOCUS_RING)}>
                  {fact.color ? <Dot color={fact.color} /> : null}
                  <span className="truncate">{fact.text}</span>
                </button>
              ))}
            </span>
          ) : null}
          {below ? <div className={ABOVE}>{below}</div> : null}
        </div>
        {!eyebrow ? actionSlot : null}
      </div>
      {footer ? (
        <div data-slot="board-card-footer" className={cn("mt-1 flex min-w-0 flex-wrap items-center justify-between gap-2 text-2xs text-ink-mute", INTERACTIVE_ABOVE)}>
          {footer}
        </div>
      ) : null}
    </div>
  )
}

export { Board, BoardCard }
