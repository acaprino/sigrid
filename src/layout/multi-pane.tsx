// One or more independently scrolling columns, with a draggable hairline between fixed and flexible panes.
// The active column stays full. Others give way by priority, to a rail when supplied, then to a drawer.
// F6 and Shift+F6 move between the visible columns, including in an AppShell.
import * as React from "react"
import { createPortal } from "react-dom"
import { Icon } from "../icons"
import { FOCUS_TARGET } from "../internal/focus-target"
import { cycleRegions, SURFACES, visible } from "../internal/region-focus"
import { ResizeHandle, useResizableWidth } from "../internal/resize-handle"
import { useMergedRef } from "../lib/refs"
import { cn } from "../lib/utils"
import { Button } from "../primitives/button"
import { Sheet, SheetBar, SheetContent, SheetHeader, SheetTitle } from "../primitives/sheet"
import { DEFAULT_WORDS, useWords } from "../words"
import { minOf, railOf, solveMultiPane } from "./multi-pane-solution"

export { solveMultiPane }

/** Surface token for a column along Sigrid's monotonic elevation ladder (R4). */
export type MultiPaneSurface = "paper" | "sidebar" | "quiet"

/** Rendered form of a column after responsive container measurement. */
export type MultiPaneColumnForm = "full" | "rail" | "hidden"

/** Declarative definition of one vertical column inside `MultiPane`. */
export type MultiPaneColumn = {
  /** Unique, stable identifier of the column, used for widths, active selection, drawers and visibility callbacks. */
  readonly id: string
  /** Accessible name of the column's region (`aria-label`) and header title when opened as a drawer. */
  readonly label: string
  /** Content rendered inside the column; scrolls independently along the vertical axis. */
  readonly children: React.ReactNode
  /** Initial width in px when docked and not flexible (`grow`). Restored on double press. Default 280. */
  readonly defaultWidth?: number | undefined
  /** Minimum width in px required for this column to fit side by side. Default 200 (280 when `grow` is true). */
  readonly minWidth?: number | undefined
  /** Maximum width in px when resized by pointer or keyboard. Default 640. */
  readonly maxWidth?: number | undefined
  /** Shares remaining room with the other flexible columns after allowing for their minimums. When omitted on all visible columns, the last visible full column grows. */
  readonly grow?: boolean | undefined
  /** Allow moving this column's divider with pointer drag or keyboard arrows. Default `true`. */
  readonly resizable?: boolean | undefined
  /** Accessible label for this column's resize separator. Defaults to localized «Resize <label>». */
  readonly resizeLabel?: string | undefined
  /** Controlled collapsed state: steps down to `rail` when supplied, or tucks out of the row while preserving mounted state. */
  readonly collapsed?: boolean | undefined
  /** Compact rail element (such as `<Rail>`) rendered at `railWidth` when `collapsed` is true or when `minWidth` no longer fits. */
  readonly rail?: React.ReactNode | undefined
  /** Width in px reserved for `rail` when shown. Default 60. */
  readonly railWidth?: number | undefined
  /** Responsive retention priority as width shrinks: higher numbers remain docked longer. Default: 100 for `grow`, else descending from 50. */
  readonly priority?: number | undefined
  /** Background surface of the column: `paper` (default), `sidebar` (`bg-sidebar-paper`), or `quiet` (`bg-paper-2`). */
  readonly surface?: MultiPaneSurface | undefined
  /** Open this tucked column over the foot of the workspace, keeping the page behind it usable. */
  readonly bottomSheet?: {
    /** Two or more ascending fractions of the host height, in (0, 1]. The first shows just the header. */
    readonly snapPoints: readonly number[]
    /** Current height, one of `snapPoints`. */
    readonly snapPoint: number
    /** A drag or a height button chose another stop. */
    readonly onSnapPointChange: (point: number) => void
    /** Height in pixels at the current stop, including the header and safe area. Zero when closed. */
    readonly onHeightChange?: ((height: number) => void) | undefined
    /** The selected item's name in the header. Defaults to the column label. */
    readonly title?: string | undefined
  } | undefined
}

/** Computed layout state of all columns for a measured container width. */
export type MultiPaneSolution = {
  /** Form (`full`, `rail`, or `hidden`) chosen for each column id. */
  readonly forms: Readonly<Record<string, MultiPaneColumnForm>>
  /** Ordered ids of columns currently visible in the docked row (`full` or `rail`). */
  readonly visibleIds: readonly string[]
  /** Ids of visible `full` columns that expand to fill remaining width. */
  readonly growIds: ReadonlySet<string>
  /** Clamped pixel widths of visible non-growing `full` columns. */
  readonly effectiveWidths: Readonly<Record<string, number>>
  /** Maximum allowed width in px for each resizable non-growing `full` column given sibling minimums. */
  readonly maxWidths: Readonly<Record<string, number>>
}

export type MultiPaneProps = {
  /** Ordered vertical columns (`1..N`), separated by 1px hairlines. */
  columns: readonly MultiPaneColumn[]
  /** Column id to keep visible as `full` unless explicitly collapsed when width cannot hold all columns (defaults to the first `grow` column, or the first non-collapsed column). */
  active?: string | undefined
  /** Controlled map of resized column widths in px (`null` resets a column to its `defaultWidth`). */
  widths?: Readonly<Record<string, number | null | undefined>> | undefined
  /** Called once when a drag finishes, on keyboard resize, or with `null` on double-press reset. */
  onWidthsChange?: ((widths: Record<string, number | null>) => void) | undefined
  /** Optional `localStorage` key where user-resized column widths persist when `widths` is uncontrolled. */
  storageKey?: string | undefined
  /** Id of a tucked or rail column currently opened as a slide-over `Sheet` drawer (`null` closes it). */
  drawer?: string | null | undefined
  /** Called when the slide-over `Sheet` drawer asks to close or change. */
  onDrawerChange?: ((id: string | null) => void) | undefined
  /** Called whenever the ordered list of visible docked column ids (`full` or `rail`) changes. */
  onVisibleColumnsChange?: ((visibleIds: readonly string[]) => void) | undefined
  /** Enable drawer motion when `MotionProvider` allows it. */
  animated?: boolean | undefined
  className?: string | undefined
}

function readKeptWidths(key: string | undefined): Record<string, number | null> {
  if (!key) return {}
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {}
    const out: Record<string, number | null> = Object.create(null)
    for (const [id, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (val === null) out[id] = null
      else if (typeof val === "number" && Number.isFinite(val) && val > 0) out[id] = Math.round(val)
    }
    return out
  } catch {
    return {}
  }
}

function writeKeptWidths(key: string | undefined, widths: Readonly<Record<string, number | null>>): void {
  if (!key) return
  try {
    const compact: Record<string, number> = Object.create(null)
    for (const [id, val] of Object.entries(widths)) {
      if (typeof val === "number" && Number.isFinite(val) && val > 0) compact[id] = Math.round(val)
    }
    if (Object.keys(compact).length === 0) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(compact))
  } catch {
    // Storage unavailable or quota exceeded: resizing continues in memory.
  }
}

const SURFACE_CLASS: Readonly<Record<MultiPaneSurface, string>> = {
  paper: "bg-paper text-ink",
  sidebar: "bg-sidebar-paper text-sidebar-ink",
  quiet: "bg-paper-2 text-ink",
}

const subscribe = () => () => {}
const inBrowser = () => true
const onServer = () => false

type BottomSheet = NonNullable<MultiPaneColumn["bottomSheet"]>

function validStops(sheet: BottomSheet) {
  const { snapPoints, snapPoint } = sheet
  return snapPoints.length >= 2 && snapPoints.includes(snapPoint) &&
    snapPoints.every((point, i) => point > (snapPoints[i - 1] ?? 0) && point <= 1)
}

// The sheet can live in a preview smaller than the window. Give Zag the stops in that host's pixels.
function PaneBottomSheet({ sheet, column, open, onClose, animated, attach, dock }: {
  sheet: BottomSheet
  column: MultiPaneColumn
  open: boolean
  onClose: () => void
  animated: boolean | undefined
  attach: React.Ref<HTMLDivElement>
  dock: React.RefObject<HTMLDivElement | null>
}) {
  const { label } = column
  const words = useWords().splitPane
  const title = React.useRef<HTMLHeadingElement>(null)
  const header = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const attachContent = useMergedRef(attach, content)
  const [size, setSize] = React.useState({ height: 0, min: 0, max: 0 })
  const measure = React.useCallback((panel: HTMLDivElement | null) => {
    const head = header.current
    const view = panel?.parentElement
    if (!panel || !head || !view || typeof ResizeObserver === "undefined") return
    let safe = 0
    const observer = new ResizeObserver(entries => {
      const max = panel.offsetHeight
      const box = entries.find(entry => entry.target === panel)
      if (box) safe = max - box.contentRect.height
      const height = view.clientHeight
      const min = Math.ceil(head.offsetTop + head.offsetHeight + safe)
      setSize(prev => prev.height === height && prev.min === min && prev.max === max ? prev : { height, min, max })
    })
    observer.observe(view)
    observer.observe(panel)
    observer.observe(head)
    return () => observer.disconnect()
  }, [])
  const { snapPoints, snapPoint, onSnapPointChange, onHeightChange } = sheet
  const index = snapPoints.indexOf(snapPoint)
  // Keep room for two touch rows beyond the grip, header and safe area. Skip stops the cap makes identical.
  const heights = snapPoints.map((point, i) => size.height
    ? Math.min(size.max, Math.max(Math.round(size.height * point), size.min + (i ? 96 : 0)))
    : point)
  const current = heights[index]!
  const higher = heights.findIndex(height => height > current)
  const lower = heights.indexOf(current) - 1
  const compact = index === 0 && higher !== -1
  const notifyHeight = React.useRef(onHeightChange)
  React.useLayoutEffect(() => {
    notifyHeight.current = onHeightChange
  }, [onHeightChange])
  React.useLayoutEffect(() => {
    if (open && size.height) notifyHeight.current?.(current)
  }, [open, size.height, current])
  React.useLayoutEffect(() => {
    if (open) return () => notifyHeight.current?.(0)
  }, [open])
  React.useLayoutEffect(() => {
    if (!open || !compact || !title.current) return
    const doc = title.current.ownerDocument
    if (doc.activeElement === doc.body || content.current?.contains(doc.activeElement)) title.current.focus({ preventScroll: true })
  }, [open, compact])
  const change = (next: number) => {
    const point = snapPoints[next]
    if (!open || point === undefined || point === snapPoint) return
    // At either end the button that changed the height becomes disabled.
    if (heights[next] === heights[0] || heights[next] === heights[heights.length - 1]) title.current?.focus({ preventScroll: true })
    onSnapPointChange(point)
  }
  const controls = (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={(words.expand ?? DEFAULT_WORDS.splitPane.expand)!(label)}
        disabled={higher < 0} onAction={() => change(higher)}>
        <Icon name="chevronUp" />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={(words.collapse ?? DEFAULT_WORDS.splitPane.collapse)!(label)}
        disabled={lower < 0} onAction={() => change(lower)}>
        <Icon name="chevronDown" />
      </Button>
    </>
  )
  return (
    <Sheet open={open} onOpenChange={next => { if (!next) onClose() }} modal={false} disablePointerDismissal
      snapPoints={heights} snapPoint={current}
      onSnapPointChange={({ snapPoint }) => { if (typeof snapPoint === "number") change(heights.indexOf(snapPoint)) }}>
      <SheetContent ref={measure} data-column-id={column.id} side="bottom" animated={animated} className="group/pane h-full"
        draggable={false} initialFocus={title} onCloseAutoFocus={event => {
          // On widening, the control that opened this sheet is gone. Focus the docked region instead.
          const region = dock.current?.parentElement
          const focused = region?.ownerDocument.activeElement
          if (focused && focused !== region?.ownerDocument.body && !header.current?.contains(focused) && !content.current?.contains(focused)) {
            event.preventDefault()
            return
          }
          if (region?.dataset.columnForm === "full" && region.ownerDocument.activeElement === region.ownerDocument.body) {
            event.preventDefault()
            region.focus({ preventScroll: true })
          }
        }}>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" style={{ marginBottom: "max(0px, var(--drawer-translate-y, 0px))" }}>
          <SheetHeader ref={header} className="shrink-0 border-b border-line py-2">
            <SheetBar end={controls}>
              <SheetTitle ref={title} tabIndex={-1} className="min-w-0 wrap-anywhere">{sheet.title ?? label}</SheetTitle>
            </SheetBar>
          </SheetHeader>
          {/* When a large title fills the capped height, let it scroll away to expose the rows. */}
          <div ref={attachContent} className={cn("flex-1", compact ? "min-h-0 invisible group-data-swiping/pane:visible" : "min-h-24")} inert={compact} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

// Keep the portal destination stable. Changing it, or rendering a second copy in the sheet,
// remounts every field in a column and loses uncontrolled input and local component state.
function PaneBody({ column, form, open, onClose, side, animated }: {
  column: MultiPaneColumn
  form: MultiPaneColumnForm
  open: boolean
  onClose: () => void
  side: "left" | "right"
  animated: boolean | undefined
}) {
  const client = React.useSyncExternalStore(subscribe, inBrowser, onServer)
  // The sheet restores focus after its close animation. Keep it mounted once it has opened.
  const [visited, setVisited] = React.useState(open)
  if (open && !visited) setVisited(true)
  const [host] = React.useState(() => {
    if (typeof document === "undefined") return null
    const node = document.createElement("div")
    node.className = "relative h-full min-w-0 overflow-y-auto overscroll-held"
    return node
  })
  const dock = React.useRef<HTMLDivElement>(null)
  const attach = React.useCallback((slot: HTMLDivElement | null) => {
    if (!slot || !host) return
    const home = dock.current
    slot.appendChild(host)
    return () => { home?.appendChild(host) }
  }, [host])
  React.useLayoutEffect(() => {
    if (client && host && !host.parentNode) dock.current?.appendChild(host)
  }, [client, host])
  const bottom = column.bottomSheet

  return (
    <>
      <div ref={dock} className="h-full min-w-0" hidden={form === "rail"}>
        {client && host ? createPortal(column.children, host) : column.children}
      </div>
      {form === "rail" && column.rail}
      {visited && (bottom && validStops(bottom) ? (
        <PaneBottomSheet sheet={bottom} column={column} open={open} onClose={onClose} animated={animated} attach={attach} dock={dock} />
      ) : (
        <Sheet open={open} onOpenChange={next => { if (!next) onClose() }}>
          <SheetContent side={side} animated={animated} data-column-id={column.id} className="gap-0">
            <SheetHeader className="border-b border-line">
              <SheetBar><SheetTitle>{column.label}</SheetTitle></SheetBar>
            </SheetHeader>
            <div ref={attach} className="min-h-0 flex-1" />
          </SheetContent>
        </Sheet>
      ))}
    </>
  )
}

function Pane({ column, solution, edge, side, kept, commit, drawer, onDrawerChange, animated }: {
  column: MultiPaneColumn
  solution: MultiPaneSolution
  edge: "start" | "end" | null
  side: "left" | "right"
  kept: number | null | undefined
  commit: (next: number | null) => void
} & Pick<MultiPaneProps, "drawer" | "onDrawerChange" | "animated">) {
  const domId = React.useId()
  const words = useWords()
  const { id, label } = column
  const form = solution.forms[id]!
  const grow = solution.growIds.has(id)
  const min = minOf(column)
  const effective = solution.effectiveWidths[id] ?? min
  const sizing = useResizableWidth({
    width: kept == null ? null : effective,
    defaultWidth: effective,
    minWidth: min,
    maxWidth: solution.maxWidths[id] ?? min,
    onWidthChange: commit,
  })
  const width = form === "rail" ? railOf(column) : grow ? min : sizing.current
  React.useLayoutEffect(() => {
    if (!edge && sizing.dragging) sizing.cancelDrag()
  }, [edge, sizing])
  const open = drawer === id && form !== "full"
  const wasOpen = React.useRef(false)
  React.useLayoutEffect(() => {
    if (wasOpen.current && drawer === id && !open) onDrawerChange?.(null)
    wasOpen.current = open
  }, [open, drawer, id, onDrawerChange])

  return (
    <div
      id={domId}
      role="region"
      aria-label={label}
      data-slot="multi-pane-column"
      data-column-id={id}
      data-column-form={form}
      hidden={form === "hidden"}
      tabIndex={-1}
      style={{ "--multi-pane-w": `${width}px` } as React.CSSProperties}
      className={cn(
        "relative min-h-0 min-w-0", FOCUS_TARGET, SURFACE_CLASS[column.surface ?? "paper"],
        grow ? "grow basis-(--multi-pane-w)" : "w-(--multi-pane-w) shrink-0",
      )}
    >
      <PaneBody column={column} form={form} open={open} side={side} animated={animated} onClose={() => onDrawerChange?.(null)} />
      {edge && (
        <ResizeHandle
          edge={edge}
          controls={domId}
          slot="multi-pane-divider"
          label={column.resizeLabel ?? words.splitPane.resize?.(label) ?? label}
          state={sizing}
          className={cn("w-1.5 pointer-coarse:w-3", edge === "end" ? "-end-0.75" : "-start-0.75")}
        />
      )}
    </div>
  )
}

/** Vertical workspace with priority collapse, F6 navigation and a sheet for a tucked column. */
export function MultiPane({
  columns, active, widths, onWidthsChange, storageKey, drawer, onDrawerChange, onVisibleColumnsChange, animated, className,
}: MultiPaneProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const hadFocus = React.useRef(false)
  const [size, setSize] = React.useState(0)
  const [rtl, setRtl] = React.useState(false)
  const [saved, setSaved] = React.useState(() => ({ key: storageKey, widths: readKeptWidths(storageKey) }))
  if (saved.key !== storageKey) setSaved({ key: storageKey, widths: readKeptWidths(storageKey) })
  const kept = widths ?? saved.widths
  const solution = solveMultiPane(columns, size, active, kept)
  const { forms, visibleIds, growIds } = solution
  const pivot = visibleIds.findIndex(id => growIds.has(id))
  const positions = new Map(visibleIds.map((id, index) => [id, index]))
  const main = columns.findIndex(c => c.id === visibleIds[pivot])

  React.useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    setRtl(getComputedStyle(node).direction === "rtl")
    let last = 0
    const measure = (value: number) => {
      if (value <= 0 || value === last) return
      last = value
      // Removing a focused divider sends focus to body before the layout effect runs.
      hadFocus.current = node.contains(node.ownerDocument.activeElement)
      setSize(value)
    }
    measure(node.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(entries => measure(entries[0]!.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const node = root.current
    if (!node || node.closest('[data-slot="app-shell"]')) return
    const cycle = (event: KeyboardEvent) => {
      if (event.key !== "F6" || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.target instanceof Element && event.target.closest(SURFACES)) return
      const panes = Array.from(node.querySelectorAll<HTMLElement>(':scope > [data-slot="multi-pane-column"]'))
      cycleRegions(panes, node.ownerDocument, event)
    }
    node.addEventListener("keydown", cycle)
    return () => node.removeEventListener("keydown", cycle)
  }, [])

  const lastVisible = React.useRef<readonly string[]>([])
  React.useEffect(() => {
    const prev = lastVisible.current
    if (prev.length === visibleIds.length && visibleIds.every((id, i) => id === prev[i])) return
    lastVisible.current = visibleIds
    onVisibleColumnsChange?.(visibleIds)
  }, [visibleIds, onVisibleColumnsChange])

  const focused = React.useRef(new Map<string, HTMLElement>())
  React.useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    const { activeElement: current, body } = node.ownerDocument
    const lost = hadFocus.current && current === body
    hadFocus.current = false
    if (!lost && (!current || !node.contains(current) || visible(current))) return
    const panes = Array.from(node.querySelectorAll<HTMLElement>(':scope > [data-column-form="full"]'))
    const target = panes.find(pane => pane.dataset.columnId === active) ?? panes.find(pane => growIds.has(pane.dataset.columnId!))
    if (!target) return
    const last = focused.current.get(target.dataset.columnId!)
    if (last && target.contains(last) && visible(last)) last.focus({ preventScroll: true })
    if (!target.contains(node.ownerDocument.activeElement)) target.focus({ preventScroll: true })
  }, [active, growIds])

  function commit(id: string, value: number | null) {
    const next: Record<string, number | null> = Object.create(null)
    for (const [key, width] of Object.entries(kept)) if (width !== undefined) next[key] = width
    next[id] = value
    if (widths === undefined) {
      setSaved({ key: storageKey, widths: next })
      writeKeptWidths(storageKey, next)
    }
    onWidthsChange?.(next)
  }

  return (
    <div
      ref={root}
      data-slot="multi-pane"
      data-columns={columns.length}
      data-visible-columns={visibleIds.length}
      className={cn("flex h-full min-h-0 min-w-0 w-full", className)}
      onFocusCapture={event => {
        const pane = event.target.closest<HTMLElement>('[data-slot="multi-pane-column"]')
        if (pane?.dataset.columnId && event.currentTarget.contains(pane)) focused.current.set(pane.dataset.columnId, event.target)
      }}
    >
      {columns.map((col, i) => {
        const pos = positions.get(col.id) ?? -1
        const edge = pos < pivot ? "end" : "start"
        const neighbor = visibleIds[pos + (edge === "end" ? 1 : -1)]
        const resize = forms[col.id] === "full" && !growIds.has(col.id) && col.resizable !== false &&
          neighbor !== undefined && forms[neighbor] === "full"
        const next = visibleIds[pos + 1]
        const rail = forms[col.id] === "rail" || (next !== undefined && forms[next] === "rail")
        return (
          <React.Fragment key={col.id}>
            <Pane
              column={col} solution={solution} edge={resize ? edge : null} side={(i < main) !== rtl ? "left" : "right"}
              kept={kept[col.id]} commit={value => commit(col.id, value)}
              drawer={drawer} onDrawerChange={onDrawerChange} animated={animated}
            />
            {pos >= 0 && next !== undefined && (
              <div aria-hidden className={cn("flex shrink-0 justify-center", rail ? "w-px" : "w-1.5")}>
                <div className="w-px bg-line" />
              </div>
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}
