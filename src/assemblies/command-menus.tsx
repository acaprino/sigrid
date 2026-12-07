// The menus and the toolbar of a desktop program, drawn from the registry of commands (`commands.tsx`). An app
// declares each command once (`useCommand`: its name, its key, whether it can be done now, whether it is the one in
// use) and lays its menus and its toolbar out as plain data, by the ids of the commands. A menu row, a tool of the bar
// and the palette then show one state: a command that cannot be done is dimmed in all three, one that is on has its
// check in the menu and is pressed in the bar, and the key written beside the row is the key that runs it.
// - A menu node is a command, a command that is on or off (`checkbox`), a line, or a submenu of commands of which one
//   is in use (`choice`: the look, a size, a language). A row has its icon or an empty place for it (R6), and its key
//   as plain text at its end (R5).
// - A toolbar node is a command, a command that is on or off (`toggle`, pressed while it is `checked`) or a line.
//   `label` is a shorter word for the bar; the full name is the hint.
// - A node whose command is not declared now draws nothing: the menus of a view that has no such command.
import * as React from "react"
import { MENUBAR_FLUSH_POPUP, Menubar, useMenubarVariant, type MenubarMenu, type MenubarProps } from "../layout/menubar"
import { ToolbarButton, ToolbarSeparator, type ToolbarButtonProps } from "../layout/toolbar"
import { DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../primitives/dropdown-menu"
import type { IconName } from "../icons"
import { useCommands, type CommandDeclaration } from "./commands"

type Id = CommandDeclaration["id"]

// A row with a check wraps its words in Ark's item text: the words take the row's width, so the key sits at its end.
const CHECK_ROW = "*:data-[part=item-text]:flex *:data-[part=item-text]:min-w-0 *:data-[part=item-text]:flex-1 *:data-[part=item-text]:items-center"
// The icon of a row sits where the check of a row that is on or off sits, so every name of a menu starts on one line.
const ICON_SLOT = "pointer-events-none absolute start-2 flex size-4 items-center justify-center"
type Listed = ReturnType<typeof useCommands>[number]

export type CommandMenuNode =
  | { kind: "command"; id: Id }
  | { kind: "checkbox"; id: Id }
  | { kind: "separator" }
  | { kind: "choice"; label: string; ids: readonly Id[] }

export type CommandMenu = {
  id: string
  /** The word in the bar: File, View, Tools. */
  label: string
  icon?: IconName | undefined
  items: readonly CommandMenuNode[]
}

export type CommandMenubarProps = Omit<MenubarProps, "menus"> & { menus: readonly CommandMenu[] }

function MenuRow({ node, byId }: { node: CommandMenuNode; byId: ReadonlyMap<Id, Listed> }) {
  const flush = useMenubarVariant() === "flush"
  if (node.kind === "separator") return <DropdownMenuSeparator />
  if (node.kind === "choice") {
    const choices = node.ids.map((id) => byId.get(id)).filter((command): command is Listed => command !== undefined)
    if (choices.length === 0) return null
    const current = choices.find((command) => command.checked)
    return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger inset disabled={choices.every((command) => command.when === false)}>
          {node.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent {...(flush ? { sideOffset: 0, className: MENUBAR_FLUSH_POPUP } : {})}>
          <DropdownMenuRadioGroup value={current?.id ?? ""} onValueChange={(id) => choices.find((command) => command.id === id)?.run()}>
            {choices.map((command) => (
              <DropdownMenuRadioItem key={command.id} value={command.id} disabled={command.when === false}>
                {command.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    )
  }
  const command = byId.get(node.id)
  if (!command) return null
  const key = command.shortcut ? <DropdownMenuShortcut>{command.shortcut}</DropdownMenuShortcut> : null
  if (node.kind === "checkbox") {
    return (
      <DropdownMenuCheckboxItem className={CHECK_ROW} checked={command.checked === true} disabled={command.when === false} onCheckedChange={() => command.run()}>
        {command.label}
        {key}
      </DropdownMenuCheckboxItem>
    )
  }
  return (
    <DropdownMenuItem inset variant={command.tone === "delete" ? "destructive" : "default"} disabled={command.when === false} onSelect={() => command.run()}>
      {command.icon ? <span className={ICON_SLOT}>{command.icon}</span> : null}
      {command.label}
      {key}
    </DropdownMenuItem>
  )
}

/** The menu bar of a program, each row a declared command: its name, its key, its check and whether it can be done. */
function CommandMenubar({ menus, ...props }: CommandMenubarProps) {
  const commands = useCommands()
  const byId = React.useMemo(() => new Map(commands.map((command) => [command.id, command])), [commands])
  const drawn = menus.map(
    (menu): MenubarMenu => ({
      id: menu.id,
      label: menu.label,
      icon: menu.icon,
      items: menu.items.map((node, index) => <MenuRow key={node.kind === "separator" ? `line-${index}` : node.kind === "choice" ? `choice-${node.label}` : node.id} node={node} byId={byId} />),
    }),
  )
  return <Menubar {...props} menus={drawn} />
}

export type CommandToolbarNode =
  | { kind: "command" | "toggle"; id: Id; /** A shorter word for the bar. */ label?: string | undefined }
  | { kind: "separator" }

export type CommandToolbarItemsProps = {
  items: readonly CommandToolbarNode[]
  /** How each tool is drawn: the icon beside its word, or over it. */
  layout?: ToolbarButtonProps["layout"]
  /** The tools show their icon alone; the name is the hint. */
  iconOnly?: boolean | undefined
}

/** The tools of a `Toolbar`, each a declared command: put it inside a `Toolbar`, beside whatever else the bar holds. */
function CommandToolbarItems({ items, layout, iconOnly = false }: CommandToolbarItemsProps) {
  const commands = useCommands()
  const byId = React.useMemo(() => new Map(commands.map((command) => [command.id, command])), [commands])
  return (
    <>
      {items.map((node, index) => {
        if (node.kind === "separator") return <ToolbarSeparator key={`line-${index}`} />
        const command = byId.get(node.id)
        if (!command) return null
        return (
          <ToolbarButton
            key={node.id}
            label={command.label}
            icon={command.icon}
            shortcut={command.shortcut}
            layout={layout}
            pressed={node.kind === "toggle" ? command.checked === true : undefined}
            disabled={command.when === false}
            onClick={() => command.run()}
          >
            {iconOnly ? null : (node.label ?? command.label)}
          </ToolbarButton>
        )
      })}
    </>
  )
}

export { CommandMenubar, CommandToolbarItems }
