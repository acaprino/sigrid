// The button in the bar that opens the sidebar, where the frame has taken the sidebar out of the layout and made it a
// drawer (`useAppShell().sidebar === 'drawer'`, under 620px of the frame's width): on a wider frame the sidebar is in
// sight, and the button is not drawn (docs/patterns.md, «Start from the one frame»). It is a `ToolbarButton`, an icon
// with its name as a hint, the first thing of the bar; the app keeps the drawer's state and passes it to `Sidebar open`.
import { Icon } from "../icons"
import { MorphIcon } from "../primitives/morph-icon"
import { useWords } from "../words"
import { useAppShell } from "./app-shell"
import { ToolbarButton } from "./toolbar"

export type DrawerButtonProps = {
  /** Opens (or toggles, when `open` is provided) the drawer: the app sets the `open` it passes to its `Sidebar` or `Drawer`. */
  onOpen: () => void
  /**
   * Current open state for a persistent toggle button: when given, the button morphs smoothly between the three-line
   * menu icon and an X (`MorphIcon`) and sets `aria-expanded`. Omit for a one-way opener covered by the drawer.
   */
  open?: boolean | undefined
  /** Its name, and its hint. Absent: the toolkit's words («Open the menu»). */
  label?: string | undefined
  /** Draw the button at every width (for a standalone `Drawer`), not only where `AppShell` hides the sidebar. */
  always?: boolean | undefined
  /** The hint fades in and the icon morphs (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/** Opens a navigation drawer: by default only where `AppShell` turns the sidebar into a drawer, or always with `always`. */
function DrawerButton({ onOpen, open, label, always = false, animated }: DrawerButtonProps) {
  const words = useWords()
  const shell = useAppShell()
  if (!always && shell.sidebar !== "drawer") return null
  const icon = open !== undefined ? <MorphIcon name="menu" active={open} animated={animated} /> : <Icon name="sidebarOpen" />
  return (
    <ToolbarButton
      label={label ?? (open ? words.common.close : words.sidebar.open)}
      data-sidebar-trigger=""
      icon={icon}
      aria-expanded={open}
      onClick={onOpen}
      animated={animated}
    />
  )
}

export { DrawerButton }
