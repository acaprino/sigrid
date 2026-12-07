// The command palette: quick access to everything an app can do, from the keyboard. A dialog near the top of the
// window with one field and the list of commands under it; typing narrows the list, the arrows move, Enter runs the
// command and closes the palette, Esc closes it. Each command shows its own key at the end of its row, as plain text
// (R5), so the palette also teaches the keys. After Imago's `openPalette`, which every app of the suite opens with
// Ctrl+K from a button of its title bar.
// The commands are the app's: the palette knows none. Given no list, it shows the commands the app declared in its
// registry (`CommandsProvider`, `useCommand`), by group, those that cannot be done now dimmed, and the registry opens it
// with Ctrl+K. A command is found by its name and by its `keywords`; every word typed has to be in one of the two. The highlighted row is the one language of every list (`ROW_HIGHLIGHT`).
// A command that chooses one of several (`checked`: light, dark, the system's look) is an option checked or not: the one
// in use has a check at the end of its row, in the ink (R2), the look of `Combobox`'s chosen option; for a screen reader
// it is `aria-checked` on the option, because `aria-selected` marks the highlighted row. The others keep the check's
// room, so a key after it does not move.
import * as React from "react"
import { Check } from "../internal/chrome-glyphs"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { KEY_CAP } from "../primitives/kbd"
import { GROUP_LABEL, ROW_HIGHLIGHT } from "../lib/rows"
import { DEFAULT_WORDS, useWords } from "../words"
import { CommandsContext, PALETTE_COMMAND, useCommands } from "./commands"
import { Dialog, DialogContent, DialogTitle } from "../primitives/dialog"
import { DirectionProvider } from "../internal/direction"
import { useCloseFocus } from "../components/Dialog"

export type Command = {
  id: string
  /** What it does, as the user would say it («Go to Settings»). */
  label: string
  /** Its own key («Ctrl F»), shown at the end of the row. The app binds it. */
  shortcut?: string | undefined
  /** The heading it sits under («Go to», «Look»). Commands of one group follow each other. */
  group?: string | undefined
  /** A 16px drawing before the name. */
  icon?: React.ReactNode
  /** Other words it is found by. */
  keywords?: string | undefined
  disabled?: boolean | undefined
  /** For a command that chooses one of several: true for the one in use (a check at the end of its row, `aria-checked`), false for the others. Absent: not a choice. */
  checked?: boolean | undefined
  /** Destructive command (red ink, matching destructive menu items). Derived automatically when `useCommand` sets `tone: 'delete'`. */
  destructive?: boolean | undefined
  onSelect: () => void
}

/** Open and closed by the app, or both absent: then the registry's own state (`CommandsProvider`), which Ctrl+K opens. */
export type CommandPaletteOpenness = { open: boolean; onOpenChange: (open: boolean) => void } | { open?: undefined; onOpenChange?: undefined }

export type CommandPaletteProps = CommandPaletteOpenness & {
  /** What it lists. Absent: the commands declared in the registry (`useCommand`), by group, those that cannot be done now dimmed. */
  commands?: readonly Command[] | undefined
  /** The name of the palette and the placeholder of its field. Absent: the toolkit's words («Type a command»). */
  label?: string | undefined
  /** Said when no command holds the text. Absent: the toolkit's words. */
  emptyText?: string | undefined
  /** The palette fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/** The commands that hold every word of the text, in their own order. */
export function filterCommands(commands: readonly Command[], text: string): Command[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  return commands.filter((command) => {
    const hay = `${command.label} ${command.keywords ?? ""}`.toLowerCase()
    return words.every((word) => hay.includes(word))
  })
}

// The registry's commands, each group together in the order its first command was declared.
function grouped(list: readonly Command[]): Command[] {
  const order = [...new Set(list.map((command) => command.group))]
  return order.flatMap((group) => list.filter((command) => command.group === group))
}

const NOTHING = () => {}

function CommandPalette({ open: openProp, onOpenChange: onOpenChangeProp, commands: commandsProp, label, emptyText, animated }: CommandPaletteProps) {
  const words = useWords()
  const registry = React.useContext(CommandsContext)
  const declared = useCommands()
  const open = openProp ?? registry?.open ?? false
  const onOpenChange = onOpenChangeProp ?? registry?.setOpen ?? NOTHING
  const commands = React.useMemo<readonly Command[]>(
    () =>
      commandsProp ??
      grouped(
        declared
          .filter((command) => command.id !== PALETTE_COMMAND)
          .map((command) => ({
            id: command.id,
            label: command.label,
            group: command.group,
            shortcut: command.shortcut,
            icon: command.icon,
            keywords: command.keywords,
            disabled: command.when === false,
            checked: command.checked,
            destructive: command.tone === "delete",
            onSelect: () => {
              if (registry) registry.run(command.id, "palette")
              else command.run()
            },
          })),
      ),
    [commandsProp, declared, registry],
  )
  const name = label ?? words.palette.placeholder
  const [text, setText] = React.useState("")
  const [active, setActive] = React.useState(0)
  const id = React.useId()
  const list = React.useRef<HTMLDivElement>(null)
  const search = React.useRef<HTMLInputElement>(null)
  // Each opening starts empty, on the first command.
  React.useEffect(() => {
    if (open) {
      setText("")
      setActive(0)
    }
  }, [open])
  const found = React.useMemo(() => filterCommands(commands, text), [commands, text])
  const hasToggles = found.some((command) => command.checked !== undefined)
  const usable = found.map((command, i) => (command.disabled ? -1 : i)).filter((i) => i >= 0)
  const current = usable.includes(active) ? active : (usable[0] ?? -1)
  React.useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" })
  }, [current])
  // A command runs when the palette has gone and the focus is back where it was: while the dialog is open it keeps the
  // focus inside, and as it closes it would take it back from the view or the field the command gave it to.
  const chosen = React.useRef<(() => void) | null>(null)
  const runChosen = React.useCallback(() => {
    const command = chosen.current
    chosen.current = null
    command?.()
  }, [])
  const finalFocus = useCloseFocus(open, undefined, undefined, runChosen)
  // An app that draws the palette only while it is open takes it away before that.
  React.useEffect(() => runChosen, [runChosen])
  const run = (command: Command | undefined) => {
    if (!command || command.disabled) return
    chosen.current = command.onSelect
    onOpenChange(false)
  }
  const move = (step: 1 | -1) => {
    if (usable.length === 0) return
    const at = usable.indexOf(current)
    setActive(usable[(at + step + usable.length) % usable.length]!)
  }
  return (
    // Often put beside the app's `AppShell` (in its `CommandsProvider`): it takes the page's direction itself.
    <DirectionProvider>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        animated={animated}
        finalFocus={finalFocus}
        data-slot="command-palette"
        className="mt-20 flex max-h-[calc(100%-6rem)] flex-col self-start gap-0 overflow-hidden p-1 md:p-1 short:mt-4 short:max-h-[calc(100%-2rem)]"
      >
        <DialogTitle className="sr-only">{name}</DialogTitle>
        <label className="flex min-h-12 shrink-0 items-center gap-2 rounded-md border-b border-line px-3 focus-within:outline-solid focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring">
          <Icon name="search" className="size-4 text-ink-mute" />
          <input
            ref={search}
            data-slot="command-palette-input"
            type="text"
            role="combobox"
            aria-label={name}
            aria-expanded={found.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={current >= 0 ? `${id}-${current}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            placeholder={name}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setActive(0)
            }}
            onKeyDown={(event) => {
              // With an IME, Enter confirms the candidate being composed: it must not run a command.
              if (event.nativeEvent.isComposing || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
              if (event.key === "ArrowDown") move(1)
              else if (event.key === "ArrowUp") move(-1)
              else if (event.key === "Enter") run(found[current])
              else return
              event.preventDefault()
            }}
            // The field has the focus for as long as the palette is open: the caret shows it, and the row it acts on
            // is highlighted under it.
            className="min-w-0 flex-1 bg-transparent py-3 text-sm pointer-coarse:text-base text-ink outline-none placeholder:text-ink-mute"
          />
        </label>
        {found.length === 0 ? (
            <div data-slot="command-palette-empty" className="flex items-center justify-between gap-2 px-3 py-4 text-sm text-ink-mute">
              <p role="status">{emptyText ?? words.palette.empty}</p>
              {text.trim() !== "" ? (
                <button
                  type="button"
                  onClick={() => {
                    setText("")
                    setActive(0)
                    search.current?.focus({ preventScroll: true })
                  }}
                  className="shrink-0 rounded-md border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-ink/4 active:bg-ink/9 pointer-coarse:min-h-11 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {words.search.clear}
                </button>
              ) : null}
            </div>
        ) : null}
        <div ref={list} id={`${id}-list`} role="listbox" aria-label={name} data-slot="command-palette-list" hidden={found.length === 0} className="relative flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1">
            {found.map((command, i) => (
              <React.Fragment key={command.id}>
                {command.group !== undefined && command.group !== found[i - 1]?.group ? (
                  <div role="presentation" className={cn("px-3 pt-2 pb-1 text-ink-mute", GROUP_LABEL)}>
                    {command.group}
                  </div>
                ) : null}
                <div
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === current}
                  aria-disabled={command.disabled || undefined}
                  aria-describedby={command.checked === undefined ? undefined : `${id}-${command.checked ? "checked" : "unchecked"}`}
                  data-slot="command-palette-item"
                  data-destructive={command.destructive ? "" : undefined}
                  onPointerMove={() => {
                    if (!command.disabled && i !== current) setActive(i)
                  }}
                  onClick={() => run(command)}
                  className={cn(
                    "flex min-h-(--row-height) shrink-0 cursor-default items-center gap-2 rounded-md px-3 text-sm select-none pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0",
                    command.destructive ? "text-destructive" : "text-ink-soft",
                    !command.disabled && (command.destructive ? "active:bg-destructive-soft active:text-destructive" : "active:bg-selected active:text-selected-ink"),
                    i === current && (command.destructive ? "bg-destructive-soft text-destructive" : ROW_HIGHLIGHT),
                    command.disabled && "opacity-50",
                  )}
                >
                  <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                    {command.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.shortcut ? <span data-slot="command-palette-shortcut" className={cn("text-2xs font-medium text-ink-mute pointer-coarse:max-md:hidden", KEY_CAP)}>{command.shortcut}</span> : null}
                  {command.checked === undefined ? null : <Check aria-hidden="true" data-slot="command-palette-check" className={cn("size-4 text-ink", !command.checked && "invisible")} />}
                </div>
              </React.Fragment>
            ))}
        </div>
        {hasToggles ? <>
          <span id={`${id}-checked`} hidden>{words.palette.checked ?? DEFAULT_WORDS.palette.checked}</span>
          <span id={`${id}-unchecked`} hidden>{words.palette.unchecked ?? DEFAULT_WORDS.palette.unchecked}</span>
        </> : null}
      </DialogContent>
    </Dialog>
    </DirectionProvider>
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
