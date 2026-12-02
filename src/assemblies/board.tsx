// A board: the columns of one flow side by side (to do, doing, done; the sections of a project), each a lane of cards
// the person carries from one column to another. The board keeps nothing: the app holds the columns and their cards
// and moves a card when `onItemMove` asks. What a card shows is the app's (`renderItem`), laid out with `BoardCard`.
// The cards are dragged with the pointer (the browser's own drag, so a card can also be dropped outside the board, on a
// place of the sidebar, with the data `itemData` adds), and every move has another way: the app puts a «Move to…» in
// the card's menu (R14 of the rules: nothing depends on a gesture). A column the app marks `movable` is dragged by its
// heading to another place. Files and links dropped from outside reach `onExternalDrop`, with the column and the card
// under the pointer. Under 860px a column is almost the screen wide, the next peeking in, a finger turns them one by one,
// and above them a strip of chips names the columns and takes the person to one with a tap; there a finger does not
// drag, and the menu moves the card.
import * as React from "react"

import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { GROUP_LABEL } from "../lib/rows"
import { NARROW, useMedia } from "../internal/media"
import { useMotion, useMotionAllowed } from "../internal/motion"
import { useEdgeAutoScroll } from "../internal/edge-scroll"
import { useWords } from "../words"
import { Count } from "../primitives/count"
import { Dot } from "../primitives/dot"
import { ChipStrip } from "../components/chip-strip"
import type { ItemFact } from "../components/item-list"

/** What a dragged card carries: its key. A column carries its id under its own type, so the two never mix. */
export const BOARD_ITEM_TYPE = "application/x-sigrid-board-item"
export const BOARD_COLUMN_TYPE = "application/x-sigrid-board-column"

export type BoardColumn<T> = {
  id: string
  /** The name of the column: the heading of its lane, and the name of its chip on a phone. */
  title: string
  /** The colour the person gave to it: an 8px dot before the name (R10). */
  color?: string | undefined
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

export type BoardProps<T> = {
  /** The name of the board for screen readers («Kitchen renovation, board»). */
  "aria-label": string
  columns: readonly BoardColumn<T>[]
  /** What tells a card from the others: the key a move names. */
  getKey: (item: T) => string
  /** What a card shows (a `BoardCard`). `held` is true while it is being dragged. */
  renderItem: (item: T, state: { column: string; held: boolean }) => React.ReactNode
  /** A card dropped on a column: the app moves it there. Absent: the cards are not dragged. */
  onItemMove?: ((key: string, columnId: string) => void) | undefined
  /** The data a dragged card also carries, by type: what a place outside the board reads when the card is dropped on it. */
  itemData?: ((item: T) => Readonly<Record<string, string>>) | undefined
  /** A movable column dropped on another: it goes before it (on its start half) or after it; `beforeId` null is the end. */
  onColumnMove?: ((columnId: string, beforeId: string | null) => void) | undefined
  /** Something dropped from outside the board (files, a link): on a column, and on a card when it fell on one. */
  onExternalDrop?: ((target: { column: string; item?: string | undefined }, data: DataTransfer) => void) | undefined
  /** After the last column: a lane that adds a column (a field). */
  after?: React.ReactNode
  /** The column shown under 860px, when the app holds it. */
  column?: string | undefined
  onColumnChange?: ((columnId: string) => void) | undefined
  /**
   * The board answers the hand (off by default, never with prefers-reduced-motion): a card taken up is a tilted sheet
   * under the pointer and its place stays dimmed; a card that reaches another column (dragged there, or moved by the
   * app's menu) comes down into its place; a card the app takes away fades and its room closes up; a phone glides to
   * the column its chip names.
   */
  animated?: boolean | undefined
}

const typesOf = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? [])

/** The columns of one flow side by side, each a lane of cards carried from one to another. */
function Board<T>({ "aria-label": label, columns, getKey, renderItem, onItemMove, itemData, onColumnMove, onExternalDrop, after, column: heldColumn, onColumnChange, animated }: BoardProps<T>) {
  const words = useWords()
  const narrow = useMedia(NARROW)
  const glide = useMotionAllowed(animated)
  const motion = useMotion(animated)
  const row = React.useRef<HTMLDivElement>(null)
  // Where each card was at the last drawing: a card found in another column has just arrived there, and lands.
  const placed = React.useRef(new Map<string, string>())
  React.useLayoutEffect(() => {
    const before = placed.current
    const now = new Map<string, string>()
    for (const col of columns) for (const item of col.items) now.set(getKey(item), col.id)
    placed.current = now
    if (!motion) return
    for (const [key, col] of now) {
      const was = before.get(key)
      if (was === undefined || was === col) continue
      const el = lanes.current.get(col)?.querySelector(`[data-item-key="${CSS.escape(key)}"]`)
      if (el) motion.landCard(el)
    }
  })
  useEdgeAutoScroll(row)
  const lanes = React.useRef(new Map<string, HTMLElement>())
  const real = columns.filter((c) => !c.dropOnly)
  const [own, setOwn] = React.useState(real[0]?.id ?? "")
  const shown = heldColumn ?? own
  const [held, setHeld] = React.useState<string | null>(null)
  const [mark, setMark] = React.useState<{ id: string; side: "before" | "after" } | null>(null)
  const movable = columns.filter((c) => c.movable && !c.dropOnly)
  const dragging = held !== null

  const show = (id: string) => {
    if (heldColumn === undefined) setOwn(id)
    onColumnChange?.(id)
  }
  const goTo = (id: string) => {
    const lane = lanes.current.get(id)
    const box = row.current
    if (lane && box && typeof box.scrollTo === "function") box.scrollTo({ left: lane.offsetLeft - box.offsetLeft - 16, behavior: glide ? "smooth" : "auto" })
    show(id)
  }
  const onScroll = () => {
    const box = row.current
    if (!narrow || !box) return
    let best: string | undefined
    let distance = Infinity
    for (const c of real) {
      const lane = lanes.current.get(c.id)
      if (!lane) continue
      const d = Math.abs(lane.offsetLeft - box.offsetLeft - 16 - box.scrollLeft)
      if (d < distance) {
        best = c.id
        distance = d
      }
    }
    if (best !== undefined && best !== shown) show(best)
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
    if (types.includes(BOARD_ITEM_TYPE) ? onItemMove : onExternalDrop) e.preventDefault()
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
      setHeld(null)
      if (key && onItemMove) onItemMove(key, col.id)
      return
    }
    onExternalDrop?.({ column: col.id }, e.dataTransfer)
  }

  /** The surface of a card: what is taken up and carried. */
  const surface = (item: T, col: BoardColumn<T>) => {
    const key = getKey(item)
    const isHeld = held === key
    return (
      <div
        data-slot="board-item"
        data-item-key={key}
        data-held={isHeld ? "" : undefined}
        draggable={Boolean(onItemMove) && !narrow ? true : undefined}
        onDragStart={
          onItemMove && !narrow
            ? (e) => {
                e.dataTransfer.setData(BOARD_ITEM_TYPE, key)
                for (const [type, value] of Object.entries(itemData?.(item) ?? {})) e.dataTransfer.setData(type, value)
                e.dataTransfer.effectAllowed = "move"
                if (motion) motion.tiltDragImage(e.dataTransfer, e.currentTarget, e.clientX, e.clientY)
                // After the browser has taken the card's picture: dimmed before, the picture would be dimmed too.
                setTimeout(() => setHeld(key), 0)
              }
            : undefined
        }
        onDragEnd={() => setHeld(null)}
        onDragOver={(e) => {
          if (onExternalDrop && !typesOf(e).includes(BOARD_ITEM_TYPE) && !typesOf(e).includes(BOARD_COLUMN_TYPE)) e.preventDefault()
        }}
        onDrop={(e) => {
          const types = typesOf(e)
          if (types.includes(BOARD_ITEM_TYPE) || types.includes(BOARD_COLUMN_TYPE) || !onExternalDrop) return
          e.preventDefault()
          e.stopPropagation()
          onExternalDrop({ column: col.id, item: key }, e.dataTransfer)
        }}
        className={cn("relative rounded-lg bg-raised shadow-xs hover:shadow-sm data-held:opacity-40", glide && "motion-safe:transition-[opacity,box-shadow] motion-safe:duration-200")}
      >
        {renderItem(item, { column: col.id, held: isHeld })}
      </div>
    )
  }
  /** The cards of a lane: with motion on, a card taken away fades and its room closes up (`ROW_EXIT`). */
  const cards = (col: BoardColumn<T>) =>
    motion ? (
      <motion.Presence>
        {col.items.map((item) => (
          <motion.Leaving key={getKey(item)}>
            {(leaving) => (
              // Inert while it leaves: a second press does not act twice.
              <motion.m.li {...motion.ROW_EXIT} inert={leaving} className={leaving ? "overflow-hidden" : undefined}>
                {surface(item, col)}
              </motion.m.li>
            )}
          </motion.Leaving>
        ))}
      </motion.Presence>
    ) : (
      col.items.map((item) => <li key={getKey(item)}>{surface(item, col)}</li>)
    )

  return (
    <div data-slot="board" className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col">
      {narrow && real.length > 1 ? (
        <div data-slot="board-chips" className="px-4 pb-3">
          <ChipStrip aria-label={words.board.columns} surface="sheet" items={real.map((c) => ({ value: c.id, label: c.title, color: c.color, pressed: c.id === shown }))} onToggle={goTo} />
        </div>
      ) : null}
      <div
        ref={row}
        role="group"
        aria-label={label}
        onScroll={onScroll}
        onDragEnd={() => {
          setHeld(null)
          setMark(null)
        }}
        data-scroll-x=""
        data-scroll-shade="x"
        className={cn("flex min-h-0 flex-1 items-start gap-3 overflow-x-auto pb-4", narrow ? "scroll-px-4 px-4" : "scroll-px-6 px-6", !dragging && "pointer-coarse:snap-x pointer-coarse:snap-mandatory")}
      >
        {columns.map((col) =>
          col.dropOnly ? (
            <section
              key={col.id}
              aria-label={col.title}
              data-slot="board-drop-column"
              data-lit={dragging ? "" : undefined}
              onDragOver={over(col)}
              onDrop={drop(col)}
              className="flex w-10 shrink-0 snap-start items-center justify-center self-stretch rounded-lg border border-dashed border-line data-lit:border-ink data-lit:bg-paper-2"
            >
              <span className="rotate-180 text-xs font-medium whitespace-nowrap text-ink-soft [writing-mode:vertical-rl]">{col.title}</span>
            </section>
          ) : (
            <BoardLane
              key={col.id}
              col={col}
              narrow={narrow}
              mark={mark?.id === col.id ? mark.side : undefined}
              laneRef={(el) => {
                if (el) lanes.current.set(col.id, el)
                else lanes.current.delete(col.id)
              }}
              onDragOver={over(col)}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null) && mark?.id === col.id) setMark(null)
              }}
              onDrop={drop(col)}
              headingDrag={
                onColumnMove && col.movable
                  ? (e) => {
                      e.dataTransfer.setData(BOARD_COLUMN_TYPE, col.id)
                      e.dataTransfer.effectAllowed = "move"
                    }
                  : undefined
              }
              empty={col.empty ?? words.board.empty}
            >
              {col.items.length === 0 ? null : cards(col)}
            </BoardLane>
          ),
        )}
        {after ? <div data-slot="board-after" className="w-60 shrink-0 snap-start rounded-lg border border-dashed border-line p-2">{after}</div> : null}
      </div>
    </div>
  )
}

function BoardLane<T>({ col, narrow, mark, laneRef, onDragOver, onDragLeave, onDrop, headingDrag, empty, children }: {
  col: BoardColumn<T>
  narrow: boolean
  mark: "before" | "after" | undefined
  laneRef: (el: HTMLElement | null) => void
  onDragOver: React.DragEventHandler<HTMLElement>
  onDragLeave: React.DragEventHandler<HTMLElement>
  onDrop: React.DragEventHandler<HTMLElement>
  headingDrag: React.DragEventHandler<HTMLElement> | undefined
  empty: React.ReactNode
  children: React.ReactNode
}) {
  const id = React.useId()
  return (
    <section
      ref={laneRef}
      aria-labelledby={id}
      data-slot="board-column"
      data-column-id={col.id}
      data-drop={mark}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        // As tall as its cards, up to the board's height: the foot sits right under the last card.
        "flex max-h-full min-h-40 shrink-0 snap-start flex-col rounded-lg bg-paper-2 px-2.5 pt-1.5 pb-2.5",
        narrow ? "w-11/12 max-w-96" : "w-75",
        // Where a column dragged by its heading would land: a line on that side of this one.
        "data-[drop=before]:border-s-2 data-[drop=before]:border-ink data-[drop=after]:border-e-2 data-[drop=after]:border-ink",
      )}
    >
      <div data-slot="board-column-heading" draggable={headingDrag ? true : undefined} onDragStart={headingDrag} className="flex min-h-(--control-xs) shrink-0 items-center gap-2 px-1.5 text-ink-mute pointer-coarse:min-h-11">
        {col.color ? <Dot color={col.color} /> : null}
        <h3 id={id} className={cn("min-w-0 truncate", GROUP_LABEL)}>
          {col.title}
        </h3>
        {col.count === undefined ? null : <Count value={col.count} />}
        {col.actions ? <span className="ms-auto flex shrink-0 items-center">{col.actions}</span> : null}
      </div>
      {/* The cards scroll inside the lane; the 2px let the focus ring show at its edges. */}
      <div data-slot="board-items" data-scroll-shade="" className="min-h-0 flex-1 overflow-y-auto p-0.5">
        {React.Children.count(children) === 0 ? (
          <p data-slot="board-empty" className="rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-ink-mute">
            {empty}
          </p>
        ) : (
          // `space-y` and not `gap`: a card that leaves also closes up the space above it (`ROW_EXIT`).
          <ul role="list" aria-labelledby={id} className="space-y-2">
            {children}
          </ul>
        )}
      </div>
      {col.footer ? <div className="shrink-0 pt-2">{col.footer}</div> : null}
    </section>
  )
}

export type BoardCardProps = {
  /** What the card is: the whole of it, on as many lines as it needs. */
  title: React.ReactNode
  /** The name of the button that opens the card, when the title is not plain words. */
  titleLabel?: string | undefined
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
  /** At the end of the title's line: what is done to the thing (a menu). */
  actions?: React.ReactNode
  /** Under the facts: the parts of the thing (its steps), a bar of how far it is, a button that moves it on. */
  below?: React.ReactNode
}

const ABOVE = "relative z-10"

/** What a card of a `Board` shows: the same parts as a row of a list, laid out on a card. */
function BoardCard({ title, titleLabel, onClick, done = false, control, leading, facts, actions, below }: BoardCardProps) {
  const read = facts?.filter((fact) => !fact.onClick) ?? []
  const pressed = facts?.filter((fact) => fact.onClick) ?? []
  return (
    <div data-slot="board-card" className="flex items-start gap-2 p-3 text-sm text-ink-soft">
      {control ? <span className={cn("flex h-5 shrink-0 items-center", ABOVE)}>{control}</span> : null}
      {leading ? <span className="flex h-5 shrink-0 items-center text-ink-mute [&_svg:not([class*='size-'])]:size-4">{leading}</span> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <button
          type="button"
          aria-label={titleLabel}
          onClick={onClick}
          data-slot="board-card-title"
          data-done={done ? "" : undefined}
          // The whole card opens the thing: the button's area covers it, under the controls (`ABOVE`).
          className={cn(
            "min-w-0 cursor-default text-start break-words text-ink outline-hidden after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring",
            done && "text-ink-mute line-through",
          )}
        >
          {title}
        </button>
        {read.length > 0 ? (
          <span data-slot="board-card-facts" className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-ink-mute">
            {read.map((fact, at) => (
              <span key={at} data-slot="board-card-fact" className={cn("inline-flex min-w-0 items-center gap-1", fact.numeric && "tabular-nums", fact.tone === "strong" && "font-medium")}>
                {fact.color ? <Dot color={fact.color} /> : null}
                <span className="truncate">{fact.text}</span>
              </span>
            ))}
          </span>
        ) : null}
        {pressed.length > 0 ? (
          <span data-slot="board-card-fact-controls" className={cn("flex min-w-0 flex-wrap items-center gap-x-2 text-xs", ABOVE)}>
            {pressed.map((fact, at) => (
              <button key={at} type="button" data-slot="board-card-fact" aria-label={fact.label} onClick={fact.onClick} className={cn("inline-flex min-w-0 cursor-default items-center gap-1 rounded-sm text-ink-mute hover:text-ink", FOCUS_RING)}>
                {fact.color ? <Dot color={fact.color} /> : null}
                <span className="truncate">{fact.text}</span>
              </button>
            ))}
          </span>
        ) : null}
        {below ? <div className={ABOVE}>{below}</div> : null}
      </div>
      {actions ? <span className={cn("-me-1.5 -mt-1 flex shrink-0 items-center gap-1", ABOVE)}>{actions}</span> : null}
    </div>
  )
}

export { Board, BoardCard }
