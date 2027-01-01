// The command palette: quick access to everything an app can do, from the keyboard. A dialog near the top of the
// window with one field, nested command pages, fuzzy matching with inline hit emphasis, recent commands, in-row
// asynchronous progress and a keyboard hints footer. Typing narrows and ranks commands across nested pages, arrows
// (and Home/End while empty) move, Enter runs or opens a nested page, Backspace on an empty field returns one level,
// and Esc closes the palette. Each command shows its own key at the end of its row, in Sigrid's plain/boxed `Kbd`
// style (R5), so the palette also teaches the keys.
// After Imago's `openPalette` and inspired by Kokonut UI's Action Search Bar (NV-05, MIT) for fuzzy scoring, nested
// page stack, recent section, in-row async confirmation and footer key hints, adapted to Sigrid's tokens, calm
// non-looping busy states, motion registry, localization and Ark UI dialog focus handoff.
// The commands are the app's: the palette knows none. Given no list, it shows the commands the app declared in its
// registry (`CommandsProvider`, `useCommand`), by group, those that cannot be done now dimmed, and the registry opens
// it with Ctrl+K. A command that chooses one of several (`checked`: light, dark, the system's look) is an option
// checked or not: the one in use has a check at the end of its row, in the ink (R2), with `aria-describedby` carrying
// its checked/unchecked text because `aria-selected` marks the highlighted row. The others keep the check's room, so a
// key after it does not move.
import * as React from "react"
import { Check, ChevronRight } from "../internal/chrome-glyphs"
import { Icon } from "../icons"
import { motionMs, moveMs, useMotion } from "../internal/motion"
import { MOTION_SPRINGS, MOTION_TIMES, MOTION_TRAVEL, springEasing } from "../internal/motion-registry"
import { cn } from "../lib/utils"
import { Kbd, KEY_CAP, ON_PHONE_HIDDEN } from "../primitives/kbd"
import { GROUP_LABEL, LIST_HIGHLIGHT } from "../lib/rows"
import { DEFAULT_WORDS, useWords } from "../words"
import { CommandsContext, PALETTE_COMMAND, useCommands } from "./commands"
import { Dialog, DialogContent, DialogTitle } from "../primitives/dialog"
import { WritingDirectionProvider } from "../internal/direction"
import { useCloseFocus } from "../components/Dialog"
import {
  buildSections,
  filterCommands,
  flattenCommands,
  fuzzyMatch,
  hasChildren,
  type Command,
  type FuzzyMatch,
  type PaletteEntry,
  type PaletteRow,
} from "./command-palette-model"

export { filterCommands, fuzzyMatch, type Command, type FuzzyMatch }

/** Open and closed by the app, or both absent: then the registry's own state (`CommandsProvider`), which Ctrl+K opens. */
export type CommandPaletteOpenness = { open: boolean; onOpenChange: (open: boolean) => void } | { open?: undefined; onOpenChange?: undefined }

export type CommandPaletteProps = CommandPaletteOpenness & {
  /** What it lists. Absent: the commands declared in the registry (`useCommand`), by group, those that cannot be done now dimmed. */
  commands?: readonly Command[] | undefined
  /** Optional handler called when a leaf command is chosen (receives the command and its ancestor path). Return a Promise for in-row progress. */
  onSelect?: ((command: Command, path: readonly Command[]) => unknown) | undefined
  /** Command ids shown under «Recent» before anything is typed. Running a leaf command records it. */
  defaultRecent?: readonly string[] | undefined
  /** Maximum number of recent commands shown at the top on the root page when empty (default 3; 0 disables recents). */
  recentLimit?: number | undefined
  /** The name of the palette and the placeholder of its field. Absent: the toolkit's words («Type a command»). */
  label?: string | undefined
  /** Said when no command holds the text. Absent: the toolkit's words (includes the query when text is non-empty). */
  emptyText?: string | undefined
  /** Read-only preview of the highlighted result and its ancestors. Never invoked while closed or empty. */
  renderPreview?: (command: Command, path: readonly Command[]) => React.ReactNode
  /** Secondary controls after the list, reached with Tab. Call close after accepting a secondary action. */
  renderActions?: (command: Command, close: () => void, path: readonly Command[]) => React.ReactNode
  /** The palette fades in and animates pointer page transitions (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

type InputSource = "keyboard" | "pointer"
type RunPhase = "pending" | "done"

const DEFAULT_RECENT_LIMIT = 3
const ASYNC_DONE_HOLD_MS = MOTION_TIMES.peak

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && "then" in value && typeof (value as { then?: unknown }).then === "function"

function HighlightedLabel({ text, matches, destructive }: { text: string; matches: readonly number[]; destructive?: boolean | undefined }) {
  if (matches.length === 0) return <>{text}</>
  const hit = new Set(matches)
  const parts: { start: number; text: string; on: boolean }[] = []
  for (let i = 0; i < text.length; i += 1) {
    const on = hit.has(i)
    const last = parts[parts.length - 1]
    if (last && last.on === on) last.text += text[i]
    else parts.push({ start: i, text: text[i] ?? "", on })
  }
  return (
    <>
      {parts.map((part) =>
        part.on ? (
          <b key={part.start} className={cn("font-semibold", destructive ? "text-destructive" : "text-ink")}>
            {part.text}
          </b>
        ) : (
          <React.Fragment key={part.start}>{part.text}</React.Fragment>
        ),
      )}
    </>
  )
}

function RowEnd({
  command,
  status,
  failed,
  runningText,
}: {
  command: Command
  status: RunPhase | undefined
  failed: boolean
  runningText: string
}) {
  if (status === "pending") {
    return (
      <span data-slot="command-palette-status" className="inline-flex shrink-0 items-center gap-2 text-2xs font-medium text-ink-mute">
        <Icon name="clock" className="size-3.5" />
        <span>{runningText}</span>
      </span>
    )
  }
  if (status === "done") {
    return <Check aria-hidden="true" data-slot="command-palette-done" className="size-4 shrink-0 text-ink" />
  }
  if (failed) {
    return (
      <span data-slot="command-palette-failed" className="inline-flex shrink-0 text-destructive">
        <Icon name="error" />
      </span>
    )
  }
  if (hasChildren(command)) {
    return <ChevronRight aria-hidden="true" data-slot="command-palette-chevron" className="size-4 shrink-0 text-ink-mute rtl:rotate-180" />
  }
  return (
    <>
      {command.shortcut ? (
        <span data-slot="command-palette-shortcut" className={cn("text-2xs font-medium text-ink-mute", ON_PHONE_HIDDEN, KEY_CAP)}>
          {command.shortcut}
        </span>
      ) : command.href && command.checked === undefined ? (
        <span data-slot="command-palette-link" className="inline-flex shrink-0 text-ink-mute">
          <Icon name="external" />
        </span>
      ) : null}
      {command.checked === undefined ? null : (
        <Check aria-hidden="true" data-slot="command-palette-check" className={cn("size-4 shrink-0 text-ink", !command.checked && "invisible")} />
      )}
    </>
  )
}

const NOTHING = () => {}

/**
 * Keyboard-first command launcher (`Ctrl+K` / `Cmd+K`) mounted inside `CommandsProvider` (defaulting to declared
 * `useCommand` entries) or driven with an explicit `commands` list. Supports fuzzy matching with inline hit emphasis,
 * nested command pages (`children`, breadcrumbs, `Backspace` to pop), a `Recent` section (`defaultRecent`,
 * `recentLimit`), link rows (`href`), calm in-row async progress and completion (staying open on refusal/rejection),
 * and a keyboard hints footer hidden on touch phones.
 */
function CommandPalette({
  open: openProp,
  onOpenChange: onOpenChangeProp,
  commands: commandsProp,
  onSelect: onSelectProp,
  defaultRecent,
  recentLimit = DEFAULT_RECENT_LIMIT,
  label,
  emptyText,
  renderPreview,
  renderActions,
  animated,
}: CommandPaletteProps) {
  const words = useWords()
  const pWords = words.palette
  const dWords = DEFAULT_WORDS.palette
  const registry = React.useContext(CommandsContext)
  const declared = useCommands()
  const open = openProp ?? registry?.open ?? false
  const onOpenChange = onOpenChangeProp ?? registry?.setOpen ?? NOTHING
  const motion = useMotion(animated)

  const fromRegistry = commandsProp === undefined
  const commands = React.useMemo<readonly Command[]>(
    () =>
      commandsProp ??
      declared
        .filter((command) => command.id !== PALETTE_COMMAND)
        .map((command) => ({
          id: command.id,
          label: command.label,
          group: command.group,
          shortcut: command.shortcut,
          icon: command.icon,
          keywords: command.keywords,
          href: command.href,
          disabled: command.when === false,
          checked: command.checked,
          destructive: command.tone === "delete",
          onSelect: () => {
            if (registry) registry.run(command.id, "palette")
            else command.run()
          },
        })),
    [commandsProp, declared, registry],
  )

  const name = label ?? pWords.placeholder
  const recentHeading = pWords.recent ?? dWords.recent!
  const runningText = pWords.running ?? dWords.running!
  const opensPageText = pWords.opensPage ?? dWords.opensPage!
  const allCommandsText = pWords.allCommands ?? dWords.allCommands!
  const searchIn = pWords.searchIn ?? dWords.searchIn!
  const backFrom = pWords.backFrom ?? dWords.backFrom!
  const pageOptions = pWords.pageOptions ?? dWords.pageOptions!
  const runningLabel = pWords.runningLabel ?? dWords.runningLabel!
  const doneLabel = pWords.doneLabel ?? dWords.doneLabel!
  const failedLabel = pWords.failedLabel ?? dWords.failedLabel!
  const emptyFor = pWords.emptyFor ?? dWords.emptyFor!
  const navigateWord = pWords.navigate ?? dWords.navigate!
  const runWord = pWords.run ?? dWords.run!
  const openWord = pWords.open ?? dWords.open!
  const backWord = pWords.back ?? dWords.back!

  const [text, setText] = React.useState("")
  const [stack, setStack] = React.useState<readonly Command[]>([])
  const [active, setActive] = React.useState(0)
  const [running, setRunning] = React.useState<{ key: string; phase: RunPhase } | null>(null)
  const [failedKey, setFailedKey] = React.useState<string | null>(null)
  const [recentIds, setRecentIds] = React.useState<readonly string[]>(() => defaultRecent ?? [])
  const [announcement, setAnnouncement] = React.useState("")

  const id = React.useId()
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const holdTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const runToken = React.useRef(0)
  const slideNext = React.useRef<0 | 1 | -1>(0)
  const prevHeight = React.useRef(0)
  const pendingFocusTarget = React.useRef<HTMLElement | null>(null)
  const ranSync = React.useRef(false)

  // Resolve the active stack against current `commands` so dynamic labels/children stay fresh.
  const resolvedStack = React.useMemo(() => {
    const resolved: Command[] = []
    let scope = commands
    for (const item of stack) {
      const match = scope.find((candidate) => candidate.id === item.id)
      if (!match || !hasChildren(match)) break
      resolved.push(match)
      scope = match.children!
    }
    return resolved
  }, [commands, stack])

  const page = resolvedStack[resolvedStack.length - 1]

  const flatAll = React.useMemo(() => flattenCommands(commands), [commands])
  const recentEntries = React.useMemo(() => {
    const cap = Math.max(0, recentLimit)
    if (cap === 0 || recentIds.length === 0) return []
    const byId = new Map<string, PaletteEntry>()
    for (const entry of flatAll) {
      if (!byId.has(entry.item.id)) byId.set(entry.item.id, entry)
    }
    const entries: PaletteEntry[] = []
    for (const recentId of recentIds) {
      const entry = byId.get(recentId)
      if (entry && !hasChildren(entry.item) && !entry.item.disabled) {
        entries.push(entry)
        if (entries.length >= cap) break
      }
    }
    return entries
  }, [flatAll, recentIds, recentLimit])

  const sections = React.useMemo(
    () => buildSections(page, commands, text, recentEntries, recentHeading),
    [page, commands, text, recentEntries, recentHeading],
  )
  const rows = React.useMemo(() => sections.flatMap((section) => section.rows), [sections])
  const hasToggles = rows.some((row) => row.item.checked !== undefined)
  const usable = React.useMemo(
    () => rows.map((row, i) => (row.item.disabled ? -1 : i)).filter((i) => i >= 0),
    [rows],
  )
  const current = usable.includes(active) ? active : (usable[0] ?? -1)
  const activeRow = current >= 0 ? rows[current] : undefined

  const cancelAsyncUi = React.useCallback(() => {
    if (holdTimer.current !== null) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
    runToken.current += 1
  }, [])

  // Each opening starts fresh at the root page; closing cancels any pending async UI hold cleanly.
  React.useEffect(() => {
    if (open) {
      setText("")
      setStack([])
      setActive(0)
      setRunning(null)
      setFailedKey(null)
      setAnnouncement("")
      slideNext.current = 0
      prevHeight.current = 0
      pendingFocusTarget.current = null
      ranSync.current = false
    } else {
      cancelAsyncUi()
      setRunning(null)
      setFailedKey(null)
    }
  }, [open, cancelAsyncUi])

  React.useEffect(() => cancelAsyncUi, [cancelAsyncUi])

  // Keep the highlighted row (and the heading of its group when at the top of a group) inside the scrolling list.
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!open || !list || current < 0) return
    if (current === 0) {
      list.scrollTop = 0
      return
    }
    const row = list.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!row) return
    const group = row.closest<HTMLElement>('[role="group"]')
    const firstInGroup = group?.querySelector<HTMLElement>('[role="option"]') === row
    const heading = firstInGroup ? group?.querySelector<HTMLElement>('[data-slot="command-palette-group-label"]') : null
    if (heading && row.offsetTop < list.scrollTop + heading.offsetHeight + 8) {
      heading.scrollIntoView?.({ block: "nearest" })
    } else {
      row.scrollIntoView?.({ block: "nearest" })
    }
  }, [open, current, sections])

  // A page chosen with the pointer slides in from its side while the body eases to its new height (the keyboard's stays
  // still); Motion's chunk plays both and leaves no style behind.
  React.useLayoutEffect(() => {
    const dir = slideNext.current
    slideNext.current = 0
    const fromHeight = prevHeight.current
    prevHeight.current = 0
    const navMs = moveMs("nav-page")
    if (!open || dir === 0 || !motion || navMs <= 0) return
    const stops: (() => void)[] = []
    const list = listRef.current
    if (list) stops.push(motion.enterPage(list, dir * (getComputedStyle(list).direction === "rtl" ? -1 : 1) * MOTION_TRAVEL.page))
    const body = bodyRef.current
    const toHeight = body?.offsetHeight ?? 0
    if (body && fromHeight > 0 && Math.abs(toHeight - fromHeight) > 1)
      stops.push(motion.resize(body, fromHeight, toHeight, Math.min(motionMs(springEasing(MOTION_SPRINGS.calm).ms), navMs), "hidden"))
    return () => stops.forEach((stop) => stop())
  }, [open, resolvedStack.length, motion])

  // Preserve focus when a sync command moved it (via React effect or synchronous focus call); otherwise restore focus to opener.
  const handleCloseAutoFocus = React.useCallback((event: Event) => {
    if (!ranSync.current) return
    const target = pendingFocusTarget.current
    if (target?.isConnected) {
      event.preventDefault()
      return
    }
    const doc = searchRef.current?.ownerDocument ?? (typeof document === "undefined" ? null : document)
    const activeEl = doc?.activeElement
    if (activeEl && activeEl !== doc.body && activeEl !== doc.documentElement && !dialogRef.current?.contains(activeEl)) {
      event.preventDefault()
    }
  }, [])

  const applyPendingFocus = React.useCallback(() => {
    const target = pendingFocusTarget.current
    pendingFocusTarget.current = null
    ranSync.current = false
    if (target?.isConnected) target.focus()
  }, [])

  const finalFocus = useCloseFocus(open, handleCloseAutoFocus, undefined, applyPendingFocus)

  const recordRecent = React.useCallback(
    (commandId: string) => {
      const cap = Math.max(0, recentLimit)
      if (cap === 0) return
      setRecentIds((prev) => [commandId, ...prev.filter((existing) => existing !== commandId)].slice(0, cap))
    },
    [recentLimit],
  )

  const pushPage = React.useCallback(
    (item: Command, source: InputSource, path: readonly Command[] = []) => {
      if (source === "pointer") {
        slideNext.current = 1
        prevHeight.current = bodyRef.current?.offsetHeight ?? 0
      }
      // A page found by search sits below ancestors the stack has not opened yet: they go in first.
      setStack((prev) => [...prev, ...path, item])
      setText("")
      setActive(0)
      setFailedKey(null)
      setAnnouncement(pageOptions(item.label, item.children?.length ?? 0))
      searchRef.current?.focus({ preventScroll: true })
    },
    [pageOptions],
  )

  const popToLevel = React.useCallback(
    (targetDepth: number, source: InputSource) => {
      if (resolvedStack.length === 0 || targetDepth >= resolvedStack.length) return
      const left = resolvedStack[targetDepth]!
      if (source === "pointer") {
        slideNext.current = -1
        prevHeight.current = bodyRef.current?.offsetHeight ?? 0
      }
      const nextStack = resolvedStack.slice(0, targetDepth)
      setStack(nextStack)
      setText("")
      setFailedKey(null)
      const nextPage = nextStack[nextStack.length - 1]
      const nextRows = buildSections(nextPage, commands, "", recentEntries, recentHeading).flatMap((section) => section.rows)
      const backIndex = nextRows.findIndex((row) => row.item.id === left.id)
      setActive(backIndex >= 0 ? backIndex : 0)
      setAnnouncement(nextPage ? nextPage.label : allCommandsText)
      searchRef.current?.focus({ preventScroll: true })
    },
    [resolvedStack, commands, recentEntries, recentHeading, allCommandsText],
  )

  const finishAsync = React.useCallback(
    (row: PaletteRow, token: number) => {
      if (token !== runToken.current) return
      setRunning({ key: row.key, phase: "done" })
      setAnnouncement(doneLabel(row.item.label))
      recordRecent(row.item.id)
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null
        if (token !== runToken.current) return
        setRunning(null)
        onOpenChange(false)
      }, ASYNC_DONE_HOLD_MS)
    },
    [doneLabel, recordRecent, onOpenChange],
  )

  const failRow = React.useCallback(
    (row: PaletteRow, token: number) => {
      if (token !== runToken.current) return
      setRunning(null)
      setFailedKey(row.key)
      setAnnouncement(failedLabel(row.item.label))
      searchRef.current?.focus({ preventScroll: true })
    },
    [failedLabel],
  )

  const invokeRow = React.useCallback(
    (row: PaletteRow) => {
      cancelAsyncUi()
      const token = runToken.current
      const fullPath = [...resolvedStack, ...row.path]
      setFailedKey(null)

      // Capture any synchronous `.focus()` call made by a command while the dialog focus trap is still mounted.
      let syncFocusTarget: HTMLElement | null = null
      const view = searchRef.current?.ownerDocument.defaultView
      const captureFocus = (event: FocusEvent) => {
        if (event.target instanceof HTMLElement && !dialogRef.current?.contains(event.target)) {
          syncFocusTarget = event.target
        }
      }
      view?.addEventListener("focusin", captureFocus, true)

      let outcome: "committed" | "refused" | "skipped" | "pending" = "committed"
      let pendingPromise: Promise<boolean> | undefined
      try {
        if (fromRegistry && registry) {
          const result = registry.runWithResult(row.item.id, "palette")
          if (result.status === "skipped") {
            outcome = "skipped"
          } else if (result.status === "refused") {
            outcome = "refused"
          } else if (result.status === "pending") {
            outcome = "pending"
            pendingPromise = result.promise
          }
          if (outcome !== "skipped" && outcome !== "refused" && onSelectProp) {
            const extra = onSelectProp(row.item, fullPath)
            if (isPromiseLike(extra)) {
              const extraPromise = Promise.resolve(extra).then(
                (value) => value !== false,
                () => false,
              )
              outcome = "pending"
              pendingPromise = pendingPromise
                ? Promise.all([pendingPromise, extraPromise]).then(([a, b]) => a && b)
                : extraPromise
            } else if (extra === false && outcome === "committed") {
              outcome = "refused"
            }
          }
        } else {
          const primary = row.item.onSelect ? row.item.onSelect() : onSelectProp?.(row.item, fullPath)
          const secondary = row.item.onSelect && onSelectProp ? onSelectProp(row.item, fullPath) : undefined
          const promises: Promise<boolean>[] = []
          if (primary === false || secondary === false) {
            outcome = "refused"
          } else {
            if (isPromiseLike(primary)) {
              promises.push(
                Promise.resolve(primary).then(
                  (value) => value !== false,
                  () => false,
                ),
              )
            }
            if (isPromiseLike(secondary)) {
              promises.push(
                Promise.resolve(secondary).then(
                  (value) => value !== false,
                  () => false,
                ),
              )
            }
            if (promises.length > 0) {
              outcome = "pending"
              pendingPromise = promises.length === 1 ? promises[0] : Promise.all(promises).then((values) => values.every(Boolean))
            }
          }
        }
      } catch {
        outcome = "refused"
      } finally {
        view?.removeEventListener("focusin", captureFocus, true)
      }

      if (outcome === "skipped") return
      if (outcome === "refused") {
        failRow(row, token)
        return
      }
      if (outcome === "pending" && pendingPromise) {
        setRunning({ key: row.key, phase: "pending" })
        setAnnouncement(runningLabel(row.item.label))
        void pendingPromise.then((ok) => {
          if (ok) finishAsync(row, token)
          else failRow(row, token)
        })
        return
      }
      // Synchronous success: record recent, close immediately, and hand off focus cleanly.
      recordRecent(row.item.id)
      pendingFocusTarget.current = syncFocusTarget
      ranSync.current = true
      onOpenChange(false)
    },
    [cancelAsyncUi, resolvedStack, fromRegistry, registry, onSelectProp, failRow, runningLabel, finishAsync, recordRecent, onOpenChange],
  )

  const choose = React.useCallback(
    (row: PaletteRow | undefined, source: InputSource) => {
      if (!row || row.item.disabled || running !== null) return
      if (hasChildren(row.item)) pushPage(row.item, source, row.path)
      else invokeRow(row)
    },
    [running, pushPage, invokeRow],
  )

  const move = (step: 1 | -1) => {
    if (usable.length === 0) return
    const at = usable.indexOf(current)
    setActive(usable[(at + step + usable.length) % usable.length]!)
    setFailedKey(null)
  }

  const pagePlaceholder = page ? (page.placeholder ?? searchIn(page.label)) : name
  const emptyMessage = emptyText ?? (text.trim() ? emptyFor(text.trim()) : pWords.empty)
  const highlighted = open && activeRow
  const path = highlighted && (renderPreview || renderActions) ? [...resolvedStack, ...highlighted.path] : []
  const preview = highlighted && renderPreview?.(highlighted.item, path)
  const actions = highlighted && !running && renderActions?.(highlighted.item, () => onOpenChange(false), path)
  let optionCursor = -1

  return (
    // Often put beside the app's `AppShell` (in its `CommandsProvider`): it takes the page's direction itself.
    <WritingDirectionProvider>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          ref={dialogRef}
          showCloseButton={false}
          animated={animated}
          finalFocus={finalFocus}
          data-slot="command-palette"
          className="@container/palette mt-20 flex max-h-[calc(100%-6rem)] flex-col self-start gap-0 overflow-hidden p-1 md:p-1 short:mt-4 short:max-h-[calc(100%-2rem)]"
        >
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <div
            data-slot="command-palette-header"
            className="flex min-h-12 shrink-0 items-center gap-2 rounded-md border-b border-line px-3 focus-within:outline-solid focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring"
          >
            <Icon name="search" className="size-4 shrink-0 text-ink-mute" />
            {resolvedStack.map((ancestor, i) => (
              <button
                key={ancestor.id}
                type="button"
                tabIndex={-1}
                data-slot="command-palette-crumb"
                aria-label={backFrom(ancestor.label)}
                onPointerDown={(event) => {
                  if (event.pointerType !== "touch") event.preventDefault()
                }}
                onClick={() => {
                  if (!running) popToLevel(i, "pointer")
                }}
                className="inline-flex h-6 shrink-0 items-center rounded-sm bg-ink/6 px-2 text-2xs font-medium text-ink hover:bg-ink/10 active:bg-ink/15 pointer-coarse:h-auto pointer-coarse:min-h-11 pointer-coarse:px-3 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {ancestor.label}
              </button>
            ))}
            <label className="flex min-w-0 flex-1 items-center">
              <input
                ref={searchRef}
                data-slot="command-palette-input"
                type="text"
                role="combobox"
                aria-label={page ? page.label : name}
                aria-expanded={rows.length > 0}
                aria-controls={`${id}-list`}
                aria-activedescendant={current >= 0 ? `${id}-opt-${current}` : undefined}
                aria-autocomplete="list"
                autoComplete="off"
                spellCheck={false}
                readOnly={running !== null}
                placeholder={pagePlaceholder}
                value={text}
                onChange={(event) => {
                  if (running !== null) return
                  setText(event.target.value)
                  setActive(0)
                  setFailedKey(null)
                }}
                onKeyDown={(event) => {
                  // With an IME, Enter confirms the candidate being composed: it must not run a command.
                  if (event.nativeEvent.isComposing || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
                  if (running !== null) {
                    if (event.key !== "Escape" && event.key !== "Tab") event.preventDefault()
                    return
                  }
                  if (event.key === "ArrowDown") move(1)
                  else if (event.key === "ArrowUp") move(-1)
                  else if (event.key === "Home" && text === "" && usable.length > 0) {
                    setActive(usable[0]!)
                    setFailedKey(null)
                  } else if (event.key === "End" && text === "" && usable.length > 0) {
                    setActive(usable[usable.length - 1]!)
                    setFailedKey(null)
                  } else if (event.key === "Backspace" && text === "" && resolvedStack.length > 0) {
                    popToLevel(resolvedStack.length - 1, "keyboard")
                  } else if (event.key === "Enter") {
                    choose(activeRow, "keyboard")
                  } else return
                  event.preventDefault()
                }}
                // The field has the focus for as long as the palette is open: the caret shows it, and the row it acts on
                // is highlighted under it.
                className="min-w-0 flex-1 bg-transparent py-3 text-sm pointer-coarse:text-base text-ink outline-none placeholder:text-ink-mute"
              />
            </label>
          </div>
          <div ref={bodyRef} data-slot="command-palette-body" className="flex min-h-0 flex-col overflow-hidden">
            {rows.length === 0 ? (
              <div data-slot="command-palette-empty" className="flex items-center justify-between gap-2 px-3 py-4 text-sm text-ink-mute">
                <p role="status">{emptyMessage}</p>
                {text.trim() !== "" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setText("")
                      setActive(0)
                      setFailedKey(null)
                      searchRef.current?.focus({ preventScroll: true })
                    }}
                    className="shrink-0 rounded-md border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-ink/4 active:bg-ink/9 pointer-coarse:min-h-11 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {words.search.clear}
                  </button>
                ) : null}
              </div>
            ) : null}
            <div
              ref={listRef}
              id={`${id}-list`}
              role="listbox"
              aria-label={page ? page.label : name}
              aria-busy={running?.phase === "pending" || undefined}
              data-slot="command-palette-list"
              hidden={rows.length === 0}
              className="relative flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain py-1"
            >
              {sections.map((section, sectionIndex) => {
                const headingId = section.label ? `${id}-group-${sectionIndex}` : undefined
                return (
                  <div key={section.key} role="group" aria-labelledby={headingId} className="flex shrink-0 flex-col gap-0.5">
                    {section.label ? (
                      <div
                        id={headingId}
                        role="presentation"
                        data-slot="command-palette-group-label"
                        className={cn("px-3 pt-2 pb-1 text-ink-mute", GROUP_LABEL)}
                      >
                        {section.label}
                      </div>
                    ) : null}
                    {section.rows.map((row) => {
                      optionCursor += 1
                      const index = optionCursor
                      const status = running?.key === row.key ? running.phase : undefined
                      const locked = running !== null && !status
                      const disabled = Boolean(row.item.disabled) || locked
                      const isCurrent = index === current
                      const failed = failedKey === row.key
                      return (
                        <div
                          key={row.key}
                          id={`${id}-opt-${index}`}
                          role="option"
                          aria-selected={isCurrent}
                          aria-disabled={disabled || undefined}
                          aria-describedby={row.item.checked === undefined ? undefined : `${id}-${row.item.checked ? "checked" : "unchecked"}`}
                          data-slot="command-palette-item"
                          data-destructive={row.item.destructive ? "" : undefined}
                          data-state={status ?? (failed ? "failed" : undefined)}
                          onPointerDown={(event) => {
                            if (event.pointerType !== "touch") event.preventDefault()
                          }}
                          onPointerMove={(event) => {
                            if (event.pointerType === "mouse" && !disabled && index !== current) {
                              setActive(index)
                              setFailedKey(null)
                            }
                          }}
                          onClick={() => choose(row, "pointer")}
                          className={cn(
                            "group/row flex min-h-(--row-height) shrink-0 cursor-default items-center gap-2 rounded-md px-3 text-sm select-none pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0",
                            row.item.destructive ? "text-destructive" : "text-ink-soft",
                            !disabled &&
                              (row.item.destructive
                                ? "active:bg-destructive-soft active:text-destructive"
                                : "active:bg-(--list-press) active:text-selected-ink"),
                            isCurrent && (row.item.destructive ? "bg-destructive-soft text-destructive" : LIST_HIGHLIGHT),
                            disabled && "opacity-50",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "inline-flex size-4 shrink-0 items-center justify-center",
                              row.item.destructive ? "text-destructive" : isCurrent ? "text-ink" : "text-ink-mute",
                            )}
                          >
                            {row.item.icon}
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {row.path.map((ancestor) => (
                              <span key={ancestor.id} className="text-ink-mute">
                                {ancestor.label}
                                <span aria-hidden="true"> › </span>
                              </span>
                            ))}
                            <HighlightedLabel text={row.item.label} matches={row.matches} destructive={row.item.destructive} />
                            {hasChildren(row.item) ? <span className="sr-only">, {opensPageText}</span> : null}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <RowEnd command={row.item} status={status} failed={failed} runningText={runningText} />
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
          {preview || actions ? (
            <div data-slot="command-palette-context" className="flex max-h-40 shrink-0 flex-col gap-2 overflow-auto border-t border-line px-3 py-2 text-sm">
              {preview && <div role="status" data-slot="command-palette-preview" className="break-words text-ink-soft">{preview}</div>}
              {actions && <div data-slot="command-palette-actions" className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          ) : null}
          <div
            data-slot="command-palette-footer"
            className={cn(
              "flex shrink-0 items-center justify-between gap-3 border-t border-line px-3 py-2 text-2xs text-ink-mute select-none",
              ON_PHONE_HIDDEN,
            )}
          >
            <span className="flex items-center gap-2">
              <span className="hidden items-center gap-2 @xs/palette:inline-flex">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                <span className="me-2">{navigateWord}</span>
              </span>
              <Kbd>↵</Kbd>
              <span>{activeRow && hasChildren(activeRow.item) ? openWord : runWord}</span>
            </span>
            <span className="flex items-center gap-2">
              {resolvedStack.length > 0 ? (
                <>
                  <Kbd>⌫</Kbd>
                  <span className="me-2">{backWord}</span>
                </>
              ) : null}
              <Kbd>{words.keys.escape}</Kbd>
              <span>{words.common.close}</span>
            </span>
          </div>
          {hasToggles ? (
            <>
              <span id={`${id}-checked`} hidden>
                {pWords.checked ?? dWords.checked}
              </span>
              <span id={`${id}-unchecked`} hidden>
                {pWords.unchecked ?? dWords.unchecked}
              </span>
            </>
          ) : null}
          <span role="status" aria-live="polite" className="sr-only">
            {announcement}
          </span>
        </DialogContent>
      </Dialog>
    </WritingDirectionProvider>
  )
}

/**
 * Calls back on Ctrl+K (Cmd+K on a Mac), the key every app of the suite opens its palette with, wherever the focus
 * is. `key` names another letter. The browser's own use of the key is taken over while the app is mounted.
 */
export function useCommandKey(onPress: () => void, key = "k"): void {
  const latest = React.useRef(onPress)
  latest.current = onPress
  React.useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== key.toLowerCase()) return
      event.preventDefault()
      latest.current()
    }
    window.addEventListener("keydown", listen)
    return () => window.removeEventListener("keydown", listen)
  }, [key])
}

export { CommandPalette }
