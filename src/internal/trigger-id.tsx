// The id of a button that opens a menu or a popover, for the parts inside that button that also write an id on it.
// `DropdownMenuTrigger` and `PopoverTrigger` give it to what they wrap; a `Tooltip` inside (the hint of a
// `ToolbarButton` that shows an icon alone, for example) takes it as its own trigger id, so the hint and the menu
// find the same button and neither loses it. Nothing here is for an app.
import * as React from "react"

/** The id the menu or the popover around gives its button; absent outside one. */
export const SharedTriggerIdContext = React.createContext<string | undefined>(undefined)
