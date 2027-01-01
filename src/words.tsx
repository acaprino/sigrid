// The words of the toolkit. A component's content is the app's: what a field holds, what a button says, the title
// of a dialog all come from the caller. What is left here are the few words a component has to say by itself: the
// name of a close button, the announcement of a label added, «Page 2 of 5». Here they are in English; the toolkit
// speaks Italian too (`ITALIAN_WORDS` in `words-it.ts`, both by language in `languages.ts`). An app chooses its
// language once, at its root: it passes that pack and its locale to `WordsProvider` (again when the language changes),
// sets `document.documentElement.lang` to it, and translates nothing of the toolkit. A language the suite needs and the
// toolkit does not speak yet is added here, whole, for every app (the owner's decision of 2026-12-06). A word that
// takes a value is a function, so each language orders and inflects it as it needs.
// Where a component also takes the word as a prop (`placeholder`, `clearLabel`, `textNotice`, the `text` of
// `SoundSettings` and `MotionChoice`), the prop wins. The names of keys, the roles screen readers announce, the
// description of a generated face and the words of the sound and motion settings are words too, so one language pack
// covers what the toolkit says by itself.
// The helpers that return a sentence outside a component (`kindLabel`, `stateText`, `overLimitNotice`, `withinLimit`)
// take the words as their last argument: `useWords()` gives them to an app's own component.
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { COLOR_NAMES } from './colors'
import type { InteractionSoundCue } from './internal/interaction-sound'
import type { InteractionSoundName, InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { MotionEase } from './internal/motion'
import { MOTION_TIMING, MOVEMENTS, MOVEMENT_NAMES, type MotionCause, type MotionEffect, type MotionPresetName, type MovementGroup, type MovementName } from './internal/motion-registry'
import type { ActionDisplay } from './theme-catalog'

/** The span the calendar's arrows move by, in its three views. */
export type CalendarSpan = 'month' | 'year' | 'decade'

/**
 * What a face of `AvatarPicker` looks like, as the picker reads it from its features: the shape of the face, the hair,
 * the mouth, the glasses and the colour behind it. The words for each are `avatarPicker`'s.
 */
export interface AvatarLook {
  readonly face: 'round' | 'square'
  readonly hair: 'short' | 'long' | 'cropped'
  readonly mouth: 'slight' | 'open' | 'wide' | 'calm'
  readonly glasses: boolean
  readonly background: 'gray' | 'sand' | 'sage' | 'slate' | 'clay' | 'mist'
}

/** A choice's name and, below it, what it is for (the cards and the switches of `MotionChoice`). */
export interface ChoiceWords {
  readonly name: string
  readonly note: string
}

export interface Words {
  readonly common: {
    /** The name of the button that closes a dialog or a sheet. */
    readonly close: string
    /** The button that leaves a question unanswered and closes it (a confirmation). */
    readonly cancel: string
    /** The button of a notice that takes the action back. */
    readonly undo: string
    /** The name of the region that holds the notices. */
    readonly notices: string
    /** The name of the button that shows or hides older notices in a stack. */
    readonly olderNotices?: string
    /** The name of the button that shows or hides the lines a notice stands for (`ToastItem.details`). */
    readonly noticeDetails?: string
    /** The last line of a notice's details, when it has more than it lists: how many more. */
    readonly moreDetails?: (count: number) => string
    /** The name of the button that closes a notice, from the notice's text. */
    readonly closeNotice: (text: string) => string
    /** What screen readers hear before the text of an error: a notice that is an error, and a `Note` with `tone="error"` («Error: Could not reach the server»). */
    readonly error: string
    /** The accessible description of a required control whose role has no required state. */
    readonly required?: string
    /** How a key combination is read: keys pressed together, and one after the other. */
    readonly keysTogether: (keys: readonly string[]) => string
    readonly keysInSequence: (keys: readonly string[]) => string
  }
  readonly colors: {
    /** The name of the group of swatches. */
    readonly group: string
    /** The name of each colour of the palette, by its `#rrggbb`. */
    readonly names: Readonly<Record<string, string>>
    /** The name of a colour outside the palette: its place in the list, never the hexadecimal. */
    readonly numbered: (position: number) => string
    /** Default accessible label for a `ColorPicker` when none is supplied. */
    readonly choose?: string | undefined
    /** Accessible label for the hexadecimal text field inside `ColorPicker`. */
    readonly hex?: string | undefined
    /** Accessible label for the copy-hex button at rest and after copying. */
    readonly copyHex?: string | undefined
    readonly copiedHex?: string | undefined
    /** Accessible label for the native EyeDropper trigger inside `ColorPicker`. */
    readonly pickFromScreen?: string | undefined
    /** Colour fan actions and the position of a shade on its card. */
    readonly openFan: string
    readonly closeFan: string
    readonly previousCard: string
    readonly nextCard: string
    readonly shade: (name: string, position: number, total: number) => string
    readonly emptyFan: string
  }
  readonly snapshot: {
    readonly read: (time: string) => string
    readonly yesterday: (time: string) => string
    readonly dated: (day: string, time: string) => string
    readonly refresh: (title: string) => string
    readonly loading: (title: string) => string
    readonly refreshing: string
    readonly failed: string
    readonly unavailable: string
    readonly offer: string
  }
  readonly date: {
    readonly stay: string
    readonly span: string
    readonly noDate: string
    readonly noDateTime: string
    /** The button text of a range field without a value. */
    readonly noRange: string
    /** The quick choices under the calendar (`dayPicks`, `rangePicks`, `pastRangePicks`). */
    readonly today: string
    readonly tomorrow: string
    readonly weekend: string
    readonly nextMonday: string
    readonly nextDays: (days: number) => string
    readonly lastDays: (days: number) => string
    readonly thisMonth: string
    readonly lastMonth: string
    readonly thisYear: string
    readonly time: string
    readonly timeOfDay: string
    /** The button that takes the time off again, and the two wheels of the time. */
    readonly noTime: string
    readonly hours: string
    readonly minutes: string
    readonly done: string
    /** The name of the calendar's card. */
    readonly calendar: string
    readonly previous: (span: CalendarSpan) => string
    readonly next: (span: CalendarSpan) => string
    /** The name of the calendar's title, a button that opens the months or the years: what it shows, then what a press does («December 2026, choose the month»). */
    readonly chooseView: (title: string, view: 'month' | 'year') => string
  }
  readonly duration: {
    readonly hours: string
    readonly minutes: string
    readonly none: string
    /** A shortcut: «15m», «1h». */
    readonly short: (hours: number, minutes: number) => string
  }
  readonly sidebar: {
    /** The button at the foot of the sidebar, and its name once the sidebar is a rail. */
    readonly collapse: string
    readonly expand: string
    /** The search box that filters the rows: its name and its placeholder. */
    readonly search: string
    /** Said when no row holds the text searched for: by the sidebar's search, and by a `Tree`'s filter. */
    readonly empty: string
    /** The button in the bar that opens the sidebar where the frame has made it a drawer (`DrawerButton`). */
    readonly open: string
    /** The name of the handle that resizes the sidebar column (`Sidebar`). */
    readonly resize: string
  }
  readonly contextMenu: {
    /** The name of a menu opened on a thing with the right button or the Menu key (`ContextMenu`), when the app gives none. */
    readonly label: string
  }
  readonly splitPane: {
    /** The hint of the divider between two panes (`SplitPane` and `MultiPane`): how it moves and how it goes back. */
    readonly hint: string
    /** Default accessible name for a pane divider (`MultiPane`) when no custom `resizeLabel` is given. */
    readonly resize?: ((label: string) => string) | undefined
    /** Move a bottom pane up or down one stop without dragging. */
    readonly expand?: ((label: string) => string) | undefined
    readonly collapse?: ((label: string) => string) | undefined
  }
  /** What a `Dock` says by itself (its buttons, the menu of a tab, and what it announces to a screen reader). */
  readonly dock: {
    /** The name of the region of the dock, when the app gives none. */
    readonly label: string
    /** Said in a dock with nothing open, when the app gives nothing to show there. */
    readonly empty: string
    /** The close button of a tab and the entry of its menu: «Close Build»; without a title, «Close». */
    readonly close: (title?: string) => string
    /** The entries of a tab's menu that close more than the tab. */
    readonly closeOthers: string
    readonly closeAll: string
    /** The button and the entry that fill the dock with a group, and the ones that put it back. */
    readonly maximize: string
    readonly restore: string
    /** The button and the entry that lift a group (or a tab) out of the grid into a floating window, and the one that puts a floating group back in the grid. */
    readonly float: string
    readonly dock: string
    /** The button and the entry that open a group (or a tab) in a window of its own. */
    readonly popout: string
    /** The button that closes a group with all its tabs. */
    readonly closeGroup: string
    /** The entry of a tab's menu that opens the list of places to move the tab to: the other groups, then a new one. */
    readonly moveTo: string
    /** In that list: a group of its own for the tab, at the end of the dock. */
    readonly newGroup: string
    /** The entries of a tab's menu that put the tab in a new group beside its own, at the right or under it. */
    readonly splitRight: string
    readonly splitBelow: string
    /** Said after a change of the layout (a polite status). */
    readonly opened: (title: string) => string
    readonly closed: (title: string) => string
    readonly maximized: (title: string) => string
    readonly restored: (title: string) => string
    readonly floated: (title: string) => string
    readonly docked: (title: string) => string
    readonly poppedOut: (title: string) => string
  }
  readonly search: {
    readonly clear: string
  }
  readonly copy: {
    /** The name of a `CopyButton` that was given none. */
    readonly copy: string
    /** Shown and said right after the text is on the clipboard. */
    readonly copied: string
    /** Said when the system refused the clipboard. */
    readonly failed: string
  }
  /** What `SlideToConfirm` says by itself when no custom labels are supplied. */
  readonly slideConfirm: {
    readonly slide: string
    readonly confirmed: string
    readonly busy: string
    readonly refused?: string | undefined
    readonly roleDescription: string
  }
  /** What `SpeedDial` says by itself for its expandable `+` trigger. */
  readonly speedDial: {
    readonly open: string
    readonly close: string
  }
  /** What `PinInput` says by itself for verification code cells. */
  readonly pinInput: {
    readonly label: string
    readonly digit: (position: number, total: number) => string
  }
  /** What the buttons of a `NumberField` are called. `name` is the field's own, when it was given one («Guests»). */
  readonly numberField: {
    readonly decrease: (name?: string) => string
    readonly increase: (name?: string) => string
  }
  /** What `Loading` says by itself. */
  readonly loading: {
    /** What screen readers hear of an area that is loading, when the app names none. */
    readonly label: string
  }
  /** What a `Tree` says by itself. */
  readonly tree: {
    /** Said at the end of a branch while its children load. */
    readonly loading: string
    /** Said at the end of a branch whose children could not be loaded. */
    readonly failed: string
    /** Read after `failed` by screen readers: how to try again (the branch loads again when it is opened again). */
    readonly retry: string
    /** The field that filters the tree by name: its name and its placeholder. Nothing found says `sidebar.empty`, as every search of rows. */
    readonly filter: string
  }
  readonly list: {
    /** Read before the title of a row not read yet (`ItemRow`). */
    readonly unread: string
    /** Read in place of «+2» after a line cut short (`OverflowList`): how many of its items are not shown. */
    readonly more: (count: number) => string
  }
  readonly palette: {
    /** Labels for the paired action launcher. */
    readonly launcher?: { readonly layout: string; readonly focus: string; readonly matrix: string; readonly hold: string; readonly presets: string }
    /** The name of the command palette and the placeholder of its field. */
    readonly placeholder: string
    /** Said when no command holds the text. */
    readonly empty: string
    /** Said when a non-empty search matches no command («No results for “archive”»). */
    readonly emptyFor?: ((query: string) => string) | undefined
    /** The name of the command that opens the palette (Ctrl+K), in a list of keys (`CommandsProvider`). */
    readonly command: string
    /** The name of the list of the keys that work now, in the window's foot (`KeyHints`). */
    readonly keys: string
    /** Accessible descriptions of an enabled or disabled toggle setting in the list. */
    readonly checked?: string
    readonly unchecked?: string
    /** Heading for recently executed commands shown before typing. */
    readonly recent?: string | undefined
    /** Default placeholder inside a nested command page when it gives none («Search move to……»). */
    readonly searchIn?: ((label: string) => string) | undefined
    /** Accessible label of a breadcrumb chip that goes back from a nested page («Back from Move to…»). */
    readonly backFrom?: ((label: string) => string) | undefined
    /** Announced when returning from a nested page to the root list. */
    readonly allCommands?: string | undefined
    /** Announced after the name of a row that opens a nested page. */
    readonly opensPage?: string | undefined
    /** Announced when opening a nested page («Move to…, 3 options»). */
    readonly pageOptions?: ((label: string, count: number) => string) | undefined
    /** Quiet inline label shown in a row while an async command runs. */
    readonly running?: string | undefined
    /** Announced while an async command runs, finishes or fails. */
    readonly runningLabel?: ((label: string) => string) | undefined
    readonly doneLabel?: ((label: string) => string) | undefined
    readonly failedLabel?: ((label: string) => string) | undefined
    /** Short keyboard footer labels (`↑ ↓ Navigate`, `↵ Run` / `Open`, `⌫ Back`). */
    readonly navigate?: string | undefined
    readonly run?: string | undefined
    readonly open?: string | undefined
    readonly back?: string | undefined
  }
  /** The three commands that choose the look's scheme in the palette (`useSchemeCommands`). */
  readonly scheme: {
    /** The heading they sit under in the palette. */
    readonly group: string
    /** Each name stands alone, without the heading: a screen reader says the row and its state («Light theme, checked»), not the group. */
    readonly light: string
    readonly dark: string
    /** The choice that follows the system's light or dark setting. */
    readonly system: string
    /** Other words the three are found by in the palette. */
    readonly keywords: string
  }
  /** The commands that choose how the interface moves in the palette (`useMotionCommands`). */
  readonly motion: {
    /** The heading they sit under in the palette. */
    readonly group: string
    /** Each name stands alone, without the heading, as the scheme's do. */
    readonly off: string
    readonly premium: string
    readonly calm: string
    readonly quiet: string
    /** Other words the four are found by in the palette. */
    readonly keywords: string
  }
  /** What `ActionDisplayChoice` and `useActionDisplayCommands` say: how action buttons with clear semantic icons display. */
  readonly actionDisplay: {
    /** The heading in the command palette and in Settings. */
    readonly group: string
    readonly label: string
    readonly hint: string
    /** Command palette labels that stand alone without the heading. */
    readonly icons: string
    readonly both: string
    readonly labels: string
    /** Other words the three commands are found by in the palette. */
    readonly keywords: string
    /** Card titles and descriptions in `ActionDisplayChoice`. */
    readonly modes: Readonly<Record<ActionDisplay, ChoiceWords>>
    /** Sample action verbs shown inside the anticipatory preview cards. */
    readonly preview: { readonly done: string; readonly remove: string }
  }
  /** The names of the keys that are held, where a key of a command is written out (`formatKeys`): Cmd and Option on a Mac. */
  readonly keys: {
    readonly ctrl: string
    readonly cmd: string
    readonly alt: string
    readonly option: string
    readonly shift: string
    /**
     * The keys written out by their name (`formatKeys`, the shortcuts of a menu): as on the key, short
     * where the key is short («Esc», «Del»). A letter is written as it is, an arrow as its sign.
     */
    readonly space: string
    readonly enter: string
    readonly escape: string
    readonly delete: string
    readonly backspace: string
    readonly tab: string
    readonly home: string
    readonly end: string
    readonly pageUp: string
    readonly pageDown: string
  }
  /** What a step of `Steps` is, read after its name. */
  readonly steps: {
    readonly done: string
    readonly current: string
    readonly upcoming: string
    /** A step that failed. */
    readonly error: string
    /** A step under way now: also shown at the end of its row. */
    readonly running: string
    /** A step left out. */
    readonly skipped: string
    /** «Step 2 of 4»: said under a row of steps too narrow for their names, and the only name left is the current one. */
    readonly summary: (position: number, total: number) => string
    /** The button under a step that failed: run the task again from that step. */
    readonly retry: string
  }
  /** What a `Progress` says about itself: its value, and what became of the task. */
  readonly progress: {
    readonly value: (value: number, max: number) => string
    /** It is not known how far it is. */
    readonly indeterminate: string
    readonly complete: string
    readonly error: string
  }
  /** The tone of a `Note`, read by screen readers before its title («Warning: The map is out of date»). An error says `common.error`. */
  readonly note: {
    readonly info: string
    /** Work the app goes on with (`tone="progress"`): «In progress: Sending the invoices». */
    readonly progress: string
    readonly success: string
    readonly warning: string
  }
  readonly shell: {
    /** The link, shown on keyboard focus, that jumps over the bars to the content of an `AppShell`. */
    readonly skip: string
    /** The name of the navigation that holds the views of the app, under the bar of an `AppShell` (`tabs`). */
    readonly views: string
    /** The name of the handle that resizes a docked `Inspector`. */
    readonly resizeInspector: string
    /** Accessible name of the `PageHead` sticky bar tap-to-top button. */
    readonly backToTop?: string | undefined
    /** Accessible status announced during `ScrollArea onRefresh` pull-to-refresh gestures. */
    readonly pullToRefresh?: string | undefined
    readonly releaseToRefresh?: string | undefined
    readonly refreshing?: string | undefined
    readonly refreshFailed?: string | undefined
  }
  /** The names of the buttons of a window (`WindowControls`). */
  readonly window: {
    readonly minimize: string
    readonly maximize: string
    /** The middle button, once the window fills the screen. */
    readonly restore: string
    readonly close: string
  }
  readonly combobox: {
    readonly empty: string
    readonly trigger: string
    readonly loading: string
    readonly error: string
  }
  readonly searchableSelect: {
    readonly choose: string
    readonly search: string
    readonly required: string
  }
  readonly labels: {
    /** Native validation message for a required chips field without any labels. */
    readonly required: string
    readonly remove: (label: string) => string
    readonly added: (label: string) => string
    readonly pasted: (count: number) => string
    readonly removed: (label: string) => string
    readonly selected: (label: string) => string
    readonly noneSelected: string
    readonly count: (count: number) => string
    readonly removeAll: string
    /** The name of the list of suggestions. */
    readonly suggestions: string
    /** Said after the name of a chip whose value is not valid. */
    readonly invalid: string
    /** The line under the field that names the chips whose value is not valid, seen and announced («“luca@example” is not valid.»). */
    readonly invalidNamed: (labels: readonly string[]) => string
  }
  readonly kinds: {
    readonly text: string
    readonly file: string
    readonly email: string
    readonly link: string
  }
  readonly attachments: {
    readonly heading: string
    /** «3 attachments», on a row. */
    readonly count: (count: number) => string
    readonly open: string
    readonly openNamed: (title: string) => string
    readonly remove: string
    readonly removeNamed: (title: string) => string
    /** The name of the zone that adds. */
    readonly add: string
    readonly addFile: string
    readonly dropHere: string
    /** The second line of the zone: how to add, and the limit («25 MB»). */
    readonly hint: (limit: string) => string
    readonly link: string
    readonly pasteLink: string
    readonly addLink: string
    readonly badAddress: string
    /** What the zone says when text is dropped on it. */
    readonly textNotice: string
    readonly arriving: string
    readonly notUploaded: string
    readonly uploading: string
    readonly failed: string
    readonly retry: string
    readonly retryNamed: (title: string) => string
    readonly overLimit: (limit: string) => string
    readonly fileOverLimit: (name: string, limit: string) => string
    readonly filesOverLimit: (count: number, limit: string) => string
  }
  readonly artCraft: {
    readonly attach: string
    readonly attached: string
    readonly docx: string
    readonly pdf: string
    readonly xlsx: string
    readonly pptx: string
    readonly instruction: string
    readonly scope: string
    readonly discard: string
    readonly stopped: string
    readonly thinking: string
    readonly steps: string
    readonly tool: string
    readonly mode: string
    readonly preview: string
    readonly editor: string
    readonly agent: string
    readonly text: string
    readonly save: string
    readonly failed: string
    readonly unsupported: string
    readonly readonly: string
    readonly warnings: string
    readonly changed: string
    readonly failure: string
  }
  readonly htmlFileViewer: {
    readonly document: string
    readonly preview: string
    readonly source: string
    readonly copy: string
    readonly empty: string
    readonly failed: string
    readonly tooLarge: string
    readonly previewFailed: string
  }
  readonly viewer: {
    readonly zoom: string
    readonly zoomOut: string
    readonly zoomIn: string
    /** The name of the group of the two rotate buttons, and each of them. */
    readonly rotate: string
    readonly rotateLeft: string
    readonly rotateRight: string
    readonly pages: string
    readonly page: (page: number, total: number) => string
    readonly openOriginal: string
  }
  readonly table: {
    /** The name of the box of a table that scrolls sideways, when the table has no `aria-label` of its own. */
    readonly region: string
    /** The name of the button in a column's heading that sorts by it («Sort by Size»). */
    readonly sortBy: (column: string) => string
    /** What a table says when it has no rows. */
    readonly empty: string
    /** The check in the heading that chooses all the rows, the check of a row that has no name of its own, and the heading of the column of checks. */
    readonly selectAll: string
    readonly selectRow: string
    readonly select: string
    /** The caret of a row that holds others, closed and open. */
    readonly unfold: string
    readonly fold: string
    /** The name of the handle at the end of a heading that sets the width of its column («Resize Size»). */
    readonly resizeColumn: (column: string) => string
    /** The heading of the menu that says which columns are in sight (`DataTableColumnsMenu`). */
    readonly columns: string
  }
  readonly graph: {
    /** The names of the buttons that move the view, and of their row. */
    readonly view: string
    readonly zoomIn: string
    readonly zoomOut: string
    readonly fit: string
    /** The name of the field that finds a thing, and what it shows while empty. */
    readonly find: string
    /** The name of the small map of the whole graph. */
    readonly map: string
    /** The names of the arrow of a thing in the tree mode: to show what hangs from it, to hide it. (The → of the graph mode is named by the app: `openLabel`.) */
    readonly open: (item: string) => string
    readonly close: (item: string) => string
    /** What screen readers hear of a closed thing: its name and how many it hides. */
    readonly closed: (item: string, hidden: number) => string
    /** What screen readers hear of a thing of the graph mode that holds others the app keeps out of sight (`hiddenCount` of a node): its name and how many («Orders, hides 12»). */
    readonly hides: (item: string, count: number) => string
    /** The word after the name of a thing outside what the graph is about (`external` of a node), 12px in the muted ink; also said in its name. */
    readonly external: string
    /** What screen readers hear in the description of a thing chosen with the choice, when the app marks several (`selected`): the name of the one that is the choice («chosen with Ledger»). */
    readonly chosenToo: (item: string) => string
    /** The name of the button that hangs a new thing from one, in the tree mode. */
    readonly add: (item: string) => string
    /** The name of the button that adds a new thing after one, joined by a line from it, in the graph mode. */
    readonly addAfter: (item: string) => string
    /** What screen readers hear after the name of a thing in the graph mode: the names of what its lines lead to, and of what the lines into it come from. */
    readonly leadsTo: (items: readonly string[]) => string
    readonly comesFrom: (items: readonly string[]) => string
    /** The name a new thing starts with. */
    readonly newNode: string
    /** What screen readers call the kind of thing the canvas is in the graph mode (`model="graph"`), where it is not a tree: its `aria-roledescription`. */
    readonly roleDescription: string
    /** What screen readers hear of a thing on the path the app numbers: its name and its steps («Copy, step 2»). */
    readonly onPath: (item: string, steps: readonly number[]) => string
    /**
     * What screen readers hear of a line that joins a thing to another without hanging (a `link`): its words, which
     * way it goes (`to` the other thing, `from` it, or `with` it both ways) and the other thing. Said after the name.
     */
    readonly line: (item: string, way: 'to' | 'from' | 'with', label?: string) => string
    /** What screen readers hear of a group opened in place (`open` of a node), the name of its frame: its name and how many things it holds («Orders, open, holds 3»). */
    readonly holds: (item: string, count: number) => string
    /** What screen readers hear in the description of a thing inside a group opened in place: the group («in Orders»). */
    readonly inGroup: (group: string) => string
    /** The name of the button that puts the things the person moved back where the layout had them (`movable`): in the view's buttons only while something was moved. */
    readonly resetLayout: string
    /** The name screen readers hear of a line the person can choose (`onSelectEdge` of the canvas): its two things, whether it goes both ways, and its words («Client to Server, 2 calls»). */
    readonly lineName: (from: string, to: string, both: boolean, label?: string) => string
    /** With `movable`, how a thing is moved from the keyboard: in the description of each thing. */
    readonly moveKeys: string
    /** What screen readers hear when a thing was moved with the keys: its name and its new place in px. */
    readonly moved: (item: string, x: number, y: number) => string
    /** What a thing of the path with more than two steps shows after its first number: how many more («+3»). They are all in its name. */
    readonly moreSteps: (count: number) => string
    /** The word of each state of a thing in a flow that runs (`state` of a node): after its name for screen readers, and on the counts at the head of the canvas. */
    readonly state: { readonly running: string; readonly waiting: string; readonly failed: string; readonly done: string }
    /** The name of a count at the head of the canvas, a button that goes to the next thing in that state: the state's word and how many («Failed, 2: go to the next»). */
    readonly nextIn: (state: string, count: number) => string
  }
  /** The words of a geographic map (`GeoMap`, `@acaprino/sigrid/geo-map`). */
  readonly geoMap: {
    /** The name screen readers hear of the map when the app gives none. */
    readonly label: string
    /** What screen readers call the kind of thing the map is: its `aria-roledescription`. */
    readonly roleDescription: string
    /** Under a map whose pin can be moved: how to move it and zoom from the keyboard. */
    readonly hintEdit: string
    /** Under a map that only shows: how to move the view and zoom from the keyboard. */
    readonly hintView: string
    readonly zoomIn: string
    readonly zoomOut: string
    /** The button that puts the pin at the centre of the view. */
    readonly pinAtCentre: string
    /** Where the coordinates of the pin go while there is none. */
    readonly noPin: string
    /** The coordinates of the pin, written as the locale writes numbers («Latitude 45.46420, longitude 9.19000»). */
    readonly point: (lat: string, lon: string) => string
    /** The name of the control of the radius around the pin. */
    readonly radius: string
    /** In place of the map when the device cannot draw it (no WebGL): what happened… */
    readonly unavailable: string
    /** …and what still works. */
    readonly unavailableHint: string
    /** The row that opens the list of the places marked on the map, with how many there are. */
    readonly places: (count: number) => string
    /** The words before the credits of the map's data. */
    readonly credits: string
  }
  readonly saveStatus: {
    readonly saving: string
    readonly unsaved: string
    readonly saved: string
    readonly failed: string
    readonly retry: string
  }
  readonly reviewText: {
    readonly review: string
    readonly working: string
    readonly failed: string
    readonly accept: string
    readonly dismiss: string
    readonly retry: string
    readonly original: string
    readonly suggestion: string
  }
  readonly avatarPicker: {
    readonly title: string
    readonly hint: string
    readonly confirm: string
    readonly name: string
    readonly anonymous: string
    readonly options: string
    readonly shuffle: string
    readonly number: (value: string) => string
    readonly selected: (description: string) => string
    readonly option: (position: number, description: string) => string
    /** The words a face is described with for screen readers (`AvatarLook`): its shape, its hair, its mouth, and the colour behind it. */
    readonly faces: Readonly<Record<AvatarLook['face'], string>>
    readonly hair: Readonly<Record<AvatarLook['hair'], string>>
    readonly mouths: Readonly<Record<AvatarLook['mouth'], string>>
    readonly backgrounds: Readonly<Record<AvatarLook['background'], string>>
    /** The whole description, from those words and whether it wears glasses («Round face, short hair, glasses, a slight smile, on sage»). */
    readonly describe: (parts: { readonly face: string; readonly hair: string; readonly mouth: string; readonly glasses: boolean; readonly background: string }) => string
  }
  readonly widgetGrid: {
    readonly arrange: string
    readonly done: string
    readonly size: (title: string) => string
    readonly small: string
    readonly medium: string
    readonly large: string
    /** Label of the drag handle («Move Revenue (small)»). */
    readonly move: (title: string, size: string) => string
    /** Label of the resize handle («Resize Revenue, 2 of 6 columns»). */
    readonly resize: (title: string, span: number, columns: number) => string
    /** Keyboard and pointer usage instructions linked to each widget handle. */
    readonly instructions: string
    /** Announcements while lifting, moving, dropping, cancelling or resizing a widget. */
    readonly liftedPointer: (title: string, position: number, total: number) => string
    readonly liftedKeyboard: (title: string, position: number, total: number) => string
    readonly moved: (title: string, position: number, total: number) => string
    readonly atPosition: (title: string, position: number, total: number) => string
    readonly dropped: (title: string, position: number, total: number) => string
    readonly cancelled: (title: string, position: number, total: number) => string
    readonly resized: (title: string, span: number, columns: number, size: string) => string
  }
  readonly reorder: {
    /** The name of the handle that moves an item («Move Inbox»). */
    readonly handle: (item: string) => string
    /** What kind of thing a handle is, said after its name by screen readers. */
    readonly role: string
    /** How the handle is used with the keyboard: read once, when it takes the focus. */
    readonly instructions: string
    /** What screen readers hear while an item is moved: taken, over another place, put down, put back. */
    readonly taken: (item: string, position: number, total: number) => string
    readonly moved: (item: string, position: number, total: number) => string
    readonly put: (item: string, position: number, total: number) => string
    readonly back: (item: string) => string
  }
  readonly terminal: {
    /** The name of the terminal for screen readers (its input), when the app gives none. */
    readonly label: string
    /** The name of the strip that shows the lines of a terminal in miniature and moves them (a scroll bar by another face), when the app gives none. */
    readonly overview: string
    /** What screen readers hear of the strip's position: the first line in sight and how many there are («Line 40 of 900»). */
    readonly overviewAt: (line: number, total: number) => string
    /** Said with the terminal (its description): Tab goes to the program, so how the keyboard leaves it. */
    readonly leave: string
  }
  readonly code: {
    /** The name of the code view when the app gives none. */
    readonly label: string
    /** The name of the view when it cannot be changed («Code, read only»). */
    readonly readOnly: (label: string) => string
    /** Label of the line-wrap toggle button in a `CodeBox` header. */
    readonly wrap?: string | undefined
    /** Accessible name of the multi-snippet tab list in a `CodeBox`. */
    readonly files?: string | undefined
    /** Label of the button that expands a height-capped `CodeBox` («Show all (42 lines)»). */
    readonly showAll?: ((lines?: number) => string) | undefined
    /** Label of the button that collapses an expanded `CodeBox` («Show less»). */
    readonly showLess?: string | undefined
    /** Screen-reader prefix for an added diff line inside a `CodeBox`. */
    readonly addedLine?: string | undefined
    /** Screen-reader prefix for a removed diff line inside a `CodeBox`. */
    readonly removedLine?: string | undefined
    readonly changedFiles?: (count: number) => string
    readonly fileStatus?: (status: 'added' | 'modified' | 'deleted' | 'renamed') => string
    readonly reviewed?: string
    readonly noChanges?: string
    readonly noPatch?: string
    readonly copyPatch?: (path: string) => string
    readonly invalidPaths?: string
  }
  readonly richText: {
    /** The name of the row of buttons above the text. */
    readonly toolbar: string
    readonly bold: string
    readonly italic: string
    readonly underline: string
    readonly bulletList: string
    readonly orderedList: string
    readonly quote: string
    readonly undo: string
    readonly redo: string
  }
  readonly richTextEditor: {
    readonly label: string
    readonly secondaryToolbar: string
    readonly expandToolbar: string
    readonly collapseToolbar: string
    readonly inlineToolbar: string
    readonly sourceLabel: string
    readonly markdownSourceLabel: string
    readonly strikethrough: string
    readonly subscript: string
    readonly superscript: string
    readonly fontName: string
    readonly defaultFont: string
    readonly fontSize: string
    readonly defaultSize: string
    readonly fontColor: string
    readonly backgroundColor: string
    readonly defaultColor: string
    readonly moreColors: string
    readonly lowerCase: string
    readonly upperCase: string
    readonly clearFormat: string
    readonly formats: string
    readonly paragraph: string
    readonly codeBlock: string
    readonly heading1: string
    readonly heading2: string
    readonly heading3: string
    readonly heading4: string
    readonly heading5: string
    readonly heading6: string
    readonly horizontalRule: string
    readonly alignment: string
    readonly alignLeft: string
    readonly alignCenter: string
    readonly alignRight: string
    readonly alignJustify: string
    readonly indent: string
    readonly outdent: string
    readonly hyperlink: string
    readonly table: string
    readonly image: string
    readonly find: string
    readonly print: string
    readonly sourceCode: string
    readonly splitMode: string
    readonly fullscreen: string
    readonly exitFullscreen: string
    readonly delete: string
    readonly export: string
    readonly exportHtml: string
    readonly exportMarkdown: string
    readonly exportText: string
    readonly linkDialogTitle: string
    readonly linkUrl: string
    readonly linkUrlPlaceholder: string
    readonly linkUrlInvalid: string
    readonly linkText: string
    readonly linkTextPlaceholder: string
    readonly linkTitle: string
    readonly linkTitlePlaceholder: string
    readonly linkTarget: string
    readonly targetBlank: string
    readonly targetSelf: string
    readonly targetParent: string
    readonly targetTop: string
    readonly openLink: string
    readonly editLink: string
    readonly removeLink: string
    readonly tableDialogTitle: string
    readonly tableProperties: string
    readonly customTable: string
    readonly tableGridDimension: (cols: number, rows: number) => string
    readonly tableColumns: string
    readonly tableRows: string
    readonly tableWidth: string
    readonly tableHeight: string
    readonly tableHeader: string
    readonly tableAltRows: string
    readonly tableDashedBorders: string
    readonly tableResizable: string
    readonly insertRowBefore: string
    readonly insertRowAfter: string
    readonly deleteRow: string
    readonly insertColumnLeft: string
    readonly insertColumnRight: string
    readonly deleteColumn: string
    readonly deleteTable: string
    readonly tableRowsMenu: string
    readonly tableColumnsMenu: string
    readonly tableStyleMenu: string
    readonly tableCellVAlign: string
    readonly valignTop: string
    readonly valignMiddle: string
    readonly valignBottom: string
    readonly cellBackground: string
    readonly cellTextColor: string
    readonly imageDialogTitle: string
    readonly imageProperties: string
    readonly imageUpload: string
    readonly imageUrl: string
    readonly imageUrlPlaceholder: string
    readonly imageUrlInvalid: string
    readonly imageTooLarge: string
    readonly imageUploadFailed: string
    readonly invalidDimension: string
    readonly clipboardUnavailable: string
    readonly imageWidth: string
    readonly imageHeight: string
    readonly imageAlt: string
    readonly imageAltPlaceholder: string
    readonly imageTitle: string
    readonly imageCaption: string
    readonly imageCaptionPlaceholder: string
    readonly imageDisplay: string
    readonly displayInline: string
    readonly displayBlock: string
    readonly imageResizable: string
    readonly toggleCaption: string
    readonly deleteImage: string
    readonly searchPlaceholder: string
    readonly replacePlaceholder: string
    readonly matchCount: (current: number, total: number) => string
    readonly noMatches: string
    readonly previousMatch: string
    readonly nextMatch: string
    readonly caseSensitive: string
    readonly showReplace: string
    readonly replace: string
    readonly replaceAll: string
    readonly closeSearch: string
    readonly pastePrompt: string
    readonly pasteFormat: string
    readonly pasteAsk: string
    readonly pasteMarkdown: string
    readonly pasteKeep: string
    readonly pasteClean: string
    readonly pastePlain: string
    readonly cut: string
    readonly copy: string
    readonly paste: string
    readonly selectAll: string
    readonly wordCount: (words: number) => string
    readonly charCount: (chars: number, max?: number | null) => string
    readonly saved: string
    readonly insert: string
    readonly apply: string
    readonly cancel: string
  }
  readonly chat: {
    /** The name of the thread of a conversation, when the app gives none. */
    readonly conversation: string
    /** The name of the button that goes back to the last message, shown while the reader is further up. */
    readonly latest: string
    /** Who a message is from, read by screen readers before its text, when the app gives no name. */
    readonly user: string
    readonly assistant: string
    /** The names of the buttons under an answer: ask for it again, say it was good, say it was not. */
    readonly retry: string
    readonly good: string
    readonly bad: string
    /** The name of the field a message is written in, and of its two buttons. */
    readonly message: string
    readonly send: string
    readonly stop: string
    /** The name of the row of ready-made requests. */
    readonly suggestions: string
    /** The row of a reasoning: while it is being written, and once it is done (with the seconds it took, when known). */
    readonly thinking: string
    readonly thought: (seconds?: number) => string
    /** Structured chain-of-thought disclosure heading and accessible path label. */
    readonly chainOfThought: string
    readonly thoughtSteps: (count: number, seconds?: number) => string
    /** The state of a tool's call, read after its name; and the headings of what it was given and what it gave back. */
    readonly toolPending: string
    readonly toolRunning: string
    readonly toolSuccess: string
    readonly toolError: string
    readonly toolInput: string
    readonly toolOutput: string
    /** Human-in-the-loop `Inquiry` controls and while-busy composer queueing. */
    readonly inquirySubmit: string
    readonly inquirySkip: string
    readonly inquirySkipped: string
    readonly inquiryOther: string
    readonly inquiryOtherPlaceholder: string
    readonly inquiryPlaceholder: string
    readonly inquiryChoose: string
    readonly queue: string
    /** Requests of the thread that wait for the person: said once when they come, and the button that leads to those out of sight. */
    readonly needsAnswer: (labels: readonly string[]) => string
    readonly waiting: (count: number) => string
    /** In the place of a card of the app that could not be drawn. */
    readonly cardFailed: (label: string) => string
    readonly cardUnknown: string
  }
  readonly aiDocuments: {
    readonly unique: string
    readonly model: string
    readonly effort: string
    readonly context: string
    readonly tokens: string
    readonly remaining: string
    readonly over: string
    readonly compact: string
    readonly noModels: string
    readonly sources: string
    readonly empty: string
    readonly none: string
    readonly question: string
    readonly search: string
    readonly missing: string
    readonly unverified: string
    readonly open: string
    readonly citation: string
    readonly noResults: string
    readonly searching: string
    readonly failed: string
    readonly stopped: string
    readonly retry: string
    readonly use: string
    readonly reset: string
    readonly previous: string
    readonly next: string
    readonly version: string
    readonly removed: string
    readonly added: string
    readonly unchanged: string
    readonly accept: string
    readonly reject: string
    readonly accepted: string
    readonly rejected: string
    readonly undo: string
    readonly review: string
    readonly invalid: string
    readonly result: string
    readonly corrected: string
    readonly verify: string
    readonly confidence: string
    readonly checked: string
    readonly masked: string
    readonly mask: string
    readonly maskHelp: string
    readonly email: string
    readonly phone: string
    readonly custom: string
    readonly noMatches: string
    readonly original: string
    readonly find: string
    readonly prevMatch: string
    readonly nextMatch: string
    readonly matches: string
    readonly answer: string
    readonly local: string
    readonly ask: string
  }
  /** What `ResponseStream` says by itself: streaming states, steer/queued chips, bends, footer actions and live announcements. */
  readonly responseStream: {
    /** Accessible name of the streamed answer article («Atlas answer»). */
    readonly answerOf: (agent: string) => string
    /** Quiet state label beside the agent name while streaming. */
    readonly writing: string
    /** Quiet placeholder shown before the first word arrives while streaming. */
    readonly waiting: string
    /** Divider label shown under partial text when stopped. */
    readonly stopped: string
    /** Badge label shown in the failed footer. */
    readonly failed: string
    /** Footer action buttons across streaming, stopped, failed and done states. */
    readonly stop: string
    readonly continue: string
    readonly dismiss: string
    readonly retry: string
    readonly copy: string
    readonly regenerate: string
    /** Accessible label of the steer/queued chips list above the header. */
    readonly chipsLabel: string
    /** Chip kind badges: steer bends the current answer, next is the first queued turn, queued are later turns. */
    readonly steerBadge: string
    readonly nextBadge: string
    readonly queuedBadge: string
    /** Remove button label on a steer/queued chip («Remove “Keep it shorter”»). */
    readonly removeChip: (text: string) => string
    /** Fold/unfold button when more than three chips are present («+ 2 more»). */
    readonly moreChips: (count: number) => string
    readonly fewerChips: string
    /** Visible label inside a bend divider («Steered · Keep it shorter»). */
    readonly steered: (text?: string) => string
    /** Accessible separator label for a bend divider («Changed course: Keep it shorter»). */
    readonly bendLabel: (text?: string) => string
    /** Token count formatting in the done footer («182 tokens»). */
    readonly tokens: (count: number) => string
    /** Single status announcements for screen readers. */
    readonly announceWriting: string
    readonly announceStopped: string
    readonly announceFailed: (error?: string) => string
    readonly announceDone: string
  }
  /** What `ChangeSummary` says by itself. */
  readonly changeSummary: {
    readonly openItem: (name: string) => string
    readonly defaultTitle: string
    readonly up: string
    readonly down: string
    readonly unchanged: string
    readonly attention: string
  }
  /** What `DecisionInbox` says by itself. */
  readonly decisionInbox: {
    readonly open: string
    readonly openItem: (name: string) => string
    readonly label: string
    readonly needsInput: (count: string, raw: number) => string
    readonly allCaughtUp: string
    readonly empty: string
    readonly expand: (title: string) => string
    readonly decided: (title: string, answer: string) => string
    readonly answerFailed: string
    /** The `tone` of a decision, in words. */
    readonly warning: string
    readonly danger: string
  }
  /** What `ToolCallCard` and `ToolCallGroup` say by itself. */
  readonly toolCall: {
    readonly usedTools: (count: string, raw: number) => string
    readonly usingTools: string
    readonly failedCount: (count: number) => string
    readonly arguments: string
    readonly result: string
    readonly waitingResult: string
    readonly emptyDetails: string
    readonly failed: string
    readonly defaultError: string
    readonly retry: string
    readonly showAll: string
    readonly showLess: string
    readonly copyArguments: string
    readonly copyResult: string
    readonly announceRunning: (name: string) => string
    readonly announceSuccess: (name: string) => string
    readonly announceError: (name: string, error?: string) => string
    readonly announcePending: (name: string) => string
  }
  /** What `AgentTrail` says by itself. */
  readonly agentTrail: {
    readonly defaultTitle: string
    readonly progress: (done: number, total: number) => string
    readonly done: string
    readonly running: string
    readonly pending: string
    readonly approval: string
    readonly waiting: string
    readonly failed: string
    readonly declined: string
    readonly empty: string
    readonly untitled: string
    readonly earlier: (count: number) => string
    readonly more: (count: number) => string
    readonly fewer: string
    readonly approve: string
    readonly decline: string
    readonly announceDone: (title: string) => string
    readonly announceFailed: (title: string) => string
    readonly announceWaiting: (title: string) => string
  }
  /** What `AgentHandoff` says by itself. */
  readonly agentHandoff: {
    readonly label: string
    readonly fromTo: (from: string, to: string) => string
    readonly itemsLabel: (task: string) => string
    readonly tasksLabel: string
    readonly upNext: string
    readonly passedCount: (count: number) => string
    readonly lostCount: (count: number) => string
    readonly showAll: (count: number) => string
    readonly showFewer: string
    readonly restore: string
    readonly restoreOf: (item: string) => string
    readonly whyLost: (item: string) => string
    readonly resumeCommand: string
    readonly copyCommand: string
    readonly assignTask: (task: string) => string
    readonly cancelAssign: string
    readonly dropOn: (agent: string) => string
    readonly assigned: (task: string, agent: string) => string
    readonly restored: (item: string) => string
    readonly status: { readonly todo: string; readonly working: string; readonly done: string; readonly warning: string }
    readonly kinds: { readonly file: string; readonly source: string; readonly fact: string; readonly decision: string; readonly note: string; readonly subagent: string }
  }
  /** What `TraceWaterfall` says by itself. */
  readonly traceWaterfall: {
    readonly defaultTitle: string
    readonly live: string
    readonly done: string
    readonly failed: string
    readonly slowest: string
    readonly duration: string
    readonly startOffset: string
    readonly cost: string
    readonly tokens: string
    readonly tokensIn: string
    readonly tokensOut: string
    readonly model: string
    readonly input: string
    readonly output: string
    readonly error: string
    readonly closeDetails: string
    readonly expand: (name: string) => string
    readonly collapse: (name: string) => string
    readonly kinds: { readonly agent: string; readonly subagent: string; readonly llm: string; readonly tool: string }
    readonly announceLive: string
    readonly announceDone: string
    readonly announceFailed: string
  }
  /** What a `RunTimeline` says by itself: the steps of a run on a time scale. */
  readonly runTimeline: {
    /** The heading when the app gives none, and the head of the column of the lanes. */
    readonly defaultTitle: string
    readonly lane: string
    /** The name of the present on the scale. */
    readonly now: string
    /** The state of the whole run, and of one step or part. */
    readonly states: { readonly idle: string; readonly live: string; readonly done: string; readonly partial: string; readonly failed: string; readonly stopped: string }
    readonly statuses: { readonly done: string; readonly running: string; readonly failed: string; readonly pending: string; readonly skipped: string }
    /** Where a run at work is («Step 5 of 9»), and where the time of a finished one went («92% of the time in Calls and Tests»). */
    readonly stepOf: (step: number, total: number) => string
    readonly timeIn: (share: string, names: readonly string[]) => string
    /** The share of the time one span took, for a screen reader («51% of the time»). */
    readonly shareOf: (share: string) => string
    /** The key under the lanes: the full tint, the outline of what waits and of what was not run, and how to see the parts. */
    readonly heaviest: string
    readonly toDo: string
    readonly notRun: string
    readonly hint: string
    /** The names of the two facts in the details of a span. */
    readonly start: string
    readonly duration: string
    readonly announceLive: string
    readonly announceDone: string
    readonly announceFailed: string
  }
  /** What a `PermissionRequest` says by itself. */
  readonly permission: {
    /** The two answers, and the button that takes an answer back. */
    readonly allow: string
    readonly deny: string
    readonly change: string
    /** The names of the choice of how long the answer holds, and of the list of what is asked. */
    readonly scope: string
    readonly asks: string
    /** Something that happened to a request, with its title before it, for screen readers. */
    readonly news: (title: string, text: string) => string
    /** An answer that did not go through and can be given again, and a yes with no word back. */
    readonly failed: string
    readonly uncertain: string
    /** When it expires: the time that is left, the last minute, and the hour alone. */
    readonly expiresIn: (count: number, unit: 'minute' | 'hour' | 'day', time: string) => string
    readonly expiresNow: (time: string) => string
    readonly expiresAt: (time: string) => string
    readonly renew: string
    /** How to give an answer that must be held, and what the button says meanwhile. */
    readonly hold: string
    readonly holding: string
    /** How it went, in a word. */
    readonly status: Readonly<Record<'queued' | 'running' | 'done' | 'partial' | 'failed' | 'unknown' | 'expired' | 'replaced' | 'withdrawn', string>>
    /** The receipt: the button that opens it, and the names of who answered and when. */
    readonly receipt: string
    readonly answeredBy: string
    readonly answeredAt: string
  }
  /** What `AgentSteering` says: an agent at work, steered with notes while it runs. */
  readonly steering: {
    /** The names of the list of the steps and of the list of the notes that wait. */
    readonly plan: string
    readonly queue: string
    /** The name of the field a note is written in, what it shows while empty, and the name of its button. */
    readonly field: string
    readonly placeholder: string
    readonly send: string
    /** The button that applies a note to the step under way at once, and its name for one note that waits. */
    readonly now: string
    readonly nowOf: (note: string) => string
    readonly remove: (note: string) => string
    /** The one button of the run, in its two states, and why it is off once the run has ended. */
    readonly pause: string
    readonly resume: string
    readonly ended: string
    /** The state of the run, after the agent's name. */
    readonly running: string
    readonly paused: string
    readonly done: string
    /** Under the field: what its keys do; `key` is the key written out («Ctrl Enter»). */
    readonly hint: (key: string) => string
    /** Read before a note under the step that took it. */
    readonly note: string
    /** What screen readers hear: a note was put in the queue, applied at once, taken away, or taken by a step. */
    readonly queued: string
    readonly applied: string
    readonly removed: string
    readonly taken: (step: string) => string
  }
  /** What `LinesComposer` says by itself, when the app gives neither: the name of its field and what it shows while empty. */
  readonly lines: {
    readonly field: string
    readonly placeholder: string
  }
  /** What `AudioPlayer` and `TurntablePlayer` say by itself. */
  readonly audio: {
    /** The one button of the player, in its two states. */
    readonly play: string
    readonly pause: string
    /** The name of the slider that is the wave, and how its value is read: where it is and how long it lasts («0:12 of 1:30»). */
    readonly position: string
    readonly timeOf: (now: string, total: string) => string
    /** The name of the button that changes the speed, from the speed it shows («Speed 1.5×»). */
    readonly speed: (rate: number) => string
    /** Fallback accessible name for an audio player region when no title or label is given. */
    readonly player?: string | undefined
    /** Eyebrow status shown beside the level meter in `TurntablePlayer`: while it plays, and while it rests. */
    readonly nowPlaying?: string | undefined
    readonly paused?: string | undefined
    /** Transport buttons in `TurntablePlayer`. */
    readonly previous?: string | undefined
    readonly next?: string | undefined
    /** Hint shown on the scrubbable vinyl platter of `TurntablePlayer`. */
    readonly spinToScrub?: string | undefined
    /** Platter speed readout in `TurntablePlayer` («33⅓ rpm»). */
    readonly rpm?: ((value: string) => string) | undefined
  }
  /** What `Dictation` and `useDictation` say by themselves. */
  readonly dictation: {
    /** The name of the region, when the app gives none. */
    readonly label: string
    /** The one button, in its states: at rest, while it listens, and where a session is paused and goes on (`paused`). */
    readonly start: string
    readonly stop: string
    readonly pause: string
    readonly resume: string
    /** The line under the round button of the page, in the same states. */
    readonly tapToStart: string
    readonly tapToStop: string
    readonly tapToPause: string
    readonly tapToResume: string
    /** The state shown in the heading of the card, and the name of the wave. */
    readonly listening: string
    readonly paused: string
    readonly level: string
    /** The name of the text caught so far. */
    readonly text: string
    /** The name of the list of things made of the text, when the app gives none, and the mark of one just corrected. */
    readonly items: string
    readonly updated: string
    /** The name of the button that takes a thing away. */
    readonly remove: (title: string) => string
    /** Said to screen readers when things land in the list, and when one is corrected. */
    readonly added: (titles: string) => string
    readonly corrected: (title: string) => string
    /** Why it cannot listen: the person or the system refused the microphone, there is none, or it failed. */
    readonly denied: string
    readonly noMicrophone: string
    readonly failed: string
  }
  /** What `VoiceRecorder` and `useVoiceRecorder` say by themselves. */
  readonly voiceRecorder: {
    /** Default accessible name of the recorder group. */
    readonly label: string
    /** Main stationary control labels across idle, recording, paused review and playing review. */
    readonly start: string
    readonly stop: string
    readonly play: string
    readonly pause: string
    /** Idle prompt on fine pointers («Click to speak») and coarse touch pointers («Tap to speak»). */
    readonly idle: string
    readonly idleTouch: string
    /** Active recording caption («Listening…»). */
    readonly listening: string
    /** Review caption («Ready to send»). */
    readonly ready: string
    /** Review action buttons. */
    readonly send: string
    readonly discard: string
    /** Screen-reader live status announcements. */
    readonly recordingAnnouncement: string
    readonly readyAnnouncement: string
    /** Error when the browser lacks `MediaRecorder` support. */
    readonly unsupported: string
  }
  /** What `Transcript` says by itself. */
  readonly transcript: {
    /** The name of the stamp of a passage, a button that goes there («Go to 0:42, Maya»). */
    readonly jump: (time: string, speaker?: string) => string
    /** The name of a speaker the app gave no name to, by the order they first speak. */
    readonly speaker: (position: number) => string
  }
  readonly deck: {
    /** What screen readers hear after a card is decided: how many are left. */
    readonly left: (count: number) => string
    /** What the deck says when no card is left and the app gives nothing to show. */
    readonly empty: string
  }
  readonly mail: {
    /** The name of the form a message is written in. */
    readonly compose: string
    /** The names of its rows. */
    readonly from: string
    readonly to: string
    readonly cc: string
    readonly bcc: string
    readonly subject: string
    /** The name of the text of the message. */
    readonly body: string
    /** The button of the «To» row that shows the rows of the copies. */
    readonly copies: string
    readonly send: string
    readonly sending: string
    readonly discard: string
    /** Why a message was not sent. */
    readonly noRecipient: string
    readonly badAddress: string
  }
  readonly wizard: {
    /** The two buttons of a path of steps, and the one of its last step. */
    readonly back: string
    readonly next: string
    readonly finish: string
  }
  readonly contact: {
    readonly title: string
    readonly name: string
    readonly email: string
    readonly message: string
    readonly missingName: string
    readonly invalidEmail: string
    readonly missingMessage: string
    readonly send: string
    readonly sending: string
    readonly failed: string
    readonly sent: string
    readonly another: string
  }
  readonly auth: {
    /** The titles of the form and the words of its one button, for each of its three forms. */
    readonly signIn: string
    readonly signUp: string
    readonly link: string
    readonly sendLink: string
    /** The names of its fields, and of the switch that shows the password. */
    readonly name: string
    readonly email: string
    readonly password: string
    readonly show: string
    /** A button that goes on with an account kept elsewhere («Continue with Acme»), and the word between those and the form. */
    readonly continueWith: (provider: string) => string
    readonly or: string
    /** The way to the other form, as a question and the link that answers it. */
    readonly haveAccount: string
    readonly noAccount: string
    readonly forgot: string
    /** What is wrong with what was written. */
    readonly missingName: string
    readonly invalidEmail: string
    readonly shortPassword: (least: number) => string
    /** After the link was sent: where to look, and the way back. */
    readonly sentTitle: string
    readonly sentText: (email: string) => string
    readonly another: string
  }
  readonly lightbox: {
    /** The names of the two buttons, and where the picture is among the others («2 of 5»). */
    readonly previous: string
    readonly next: string
    readonly count: (position: number, total: number) => string
  }
  readonly toolbar: {
    /**
     * A `ToolbarPager`: the names of its two buttons when the app gives none, and where the open item is among the
     * others («2 of 6»).
     */
    readonly previous: string
    readonly next: string
    readonly count: (position: number, total: number) => string
    /** The button at the end of a bar too narrow for its tools, which holds those that do not fit («More actions»). */
    readonly more: string
    /** The same button when what it holds is only views of a `ToolbarTabs` («More views»). */
    readonly moreViews: string
  }
  /** A stack of pages (`NavPages`). */
  readonly nav: {
    /** The name of the arrow of a place that holds places, from the place's name: closed («Open Home»), open («Close Home»). */
    readonly open: (name: string) => string
    readonly close: (name: string) => string
  }
  readonly navPages: {
    /** The name of the button that goes one level back, from the name of the page it goes to («Back to Settings»). */
    readonly back: (to: string) => string
    /** The name of the trail of the pages above the one shown. */
    readonly trail: string
  }
  /** Kanban columns and card actions (`Board`). */
  readonly board: {
    /** The name of the strip of chips that takes a phone to a column. */
    readonly columns: string
    /** What an empty column says, when the app gives no words of its own. */
    readonly empty: string
    readonly move: string
    readonly moveCard: (card: string) => string
    readonly moveUp: string
    readonly moveDown: string
  }
  /** Pages turned one at a time (`SwipePager`). */
  readonly pager: {
    /** The names of its two buttons. */
    readonly previous: string
    readonly next: string
    /** The name of a page, from its place among the others («Page 2 of 6»). */
    readonly page: (position: number, total: number) => string
    /** What screen readers call the pager and each of its pages (`aria-roledescription`): «carousel», «slide». */
    readonly roleDescription: string
    readonly pageRoleDescription: string
  }
  /** A horizontal card carousel (`CardCarousel`). */
  readonly carousel: {
    /** The names of its two buttons. */
    readonly previous: string
    readonly next: string
    /** How a card is announced («2 of 5: Launch dinner»). */
    readonly card: (position: number, total: number, label: string) => string
    /** Compact tabular count below the stage («2 of 5»). */
    readonly count: (position: number, total: number) => string
    /** Shown when the carousel has no cards. */
    readonly empty: string
    /** What screen readers call the carousel and each of its cards (`aria-roledescription`): «carousel», «slide». */
    readonly roleDescription: string
    readonly cardRoleDescription: string
  }
  readonly onThisPage: {
    /** The name of the index of a reading page's sections (`OnThisPage`). */
    readonly label: string
    /** The name of the optional reading progress bar. */
    readonly progress: string
  }
  readonly article: {
    /** The name of the notes at the foot of a page of reading (`Footnotes`). */
    readonly notes: string
    /** The name of the link from a note back to its place in the text («Back to the text, note 2»). */
    readonly back: (number: number) => string
    /** The name of a note's mark in the text, for screen readers («Note 2»). */
    readonly mark: (number: number) => string
    /** The name of the two links at the foot of a page (`PageTurn`), and the small word over each. */
    readonly turn: string
    readonly previous: string
    readonly next: string
  }
  readonly checklist: {
    /** Read before an item of a checklist, with its colon and space. */
    readonly done: string
    readonly todo: string
  }
  /** What a `FilterBar` and its `FilterPopover` say by themselves. */
  readonly filters: {
    readonly label: string
    readonly add: string
    readonly apply: string
    readonly clearAll: string
    readonly remove: string
    readonly field: string
    readonly operator: string
    readonly value: string
    readonly from: string
    readonly to: string
    readonly rule: (position: number) => string
    readonly empty: string
    readonly opIs: string
    readonly opIsNot: string
    readonly opContains: string
    readonly opGt: string
    readonly opLt: string
    readonly opBetween: string
  }
  /** What a `Metric` says to screen readers for its delta direction and trend sparkline. */
  readonly metric: {
    readonly up: string
    readonly down: string
    readonly flat: string
    readonly trend: (label: string) => string
  }
  /** What a chart says when it has no data or describes itself to screen readers. */
  readonly chart: {
    readonly empty: string
    readonly seriesSummary: (series: number, points: number) => string
    /** In a `Treemap`: the name of the part that holds what is too small to draw, and how a part is read («Python: 412 files, 38%»). */
    readonly other: string
    readonly share: (name: string, value: string, percent: string) => string
    /** In a `Treemap` with actors: who is editing or reading a part («Auth agent editing»), and two editing the same part. */
    readonly actorEditing: (name: string) => string
    readonly actorReading: (name: string) => string
    /** After an actor's name in the legend, for screen readers: how many parts it is at or changed. */
    readonly actorParts: (count: number) => string
    readonly conflict: string
    /** In a `Heatmap`: the ends of the intensity legend, an empty day, a day readout and the figure summary. */
    readonly less: string
    readonly more: string
    readonly noActivity: string
    readonly heatmapDay: (date: string, value: string) => string
    readonly heatmapSummary: (activeDays: number, totalDays: number) => string
    /** Default status labels and slot readout for `Tracker`, and marker readout for `CategoryBar`. */
    readonly trackerStatus: {
      readonly ok: string
      readonly degraded: string
      readonly down: string
      readonly empty: string
    }
    readonly trackerSlot: (label: string, status: string, detail?: string) => string
    readonly categoryMarker: (value: string, label?: string) => string
  }
  /** What Diagram and MermaidDiagram say by themselves. */
  readonly diagram: {
    readonly remove: string
    readonly reset: string
    readonly notation: string
    readonly explore: string
    readonly edit: string
    readonly duplicate: string
    readonly endpoint: string
    readonly cycle: string
    readonly undirected: string
    readonly timing: string
    readonly position: string
    /** The name of a diagram for screen readers when the app gives none. */
    readonly label: string
    /** Said over the source of a diagram that could not be drawn. */
    readonly failed: string
    /** Shown when exporting an already drawn diagram to SVG or PNG fails. */
    readonly exportFailed: string
    /** Toggle buttons on a diagram fence in Markdown or Chat to inspect the raw JSON source. */
    readonly showSource: string
    readonly hideSource: string
    /** Download actions on a diagram fence for SVG and PNG exports. */
    readonly saveSvg: string
    readonly savePng: string
  }
  /** What a `MarkdownDocument` says by itself: its bar, its search and the tools of its editor. */
  readonly markdownDocument: {
    /** The name of the document when the app gives none. */
    readonly label: string
    /** The name of the bar over the document. */
    readonly tools: string
    /** The name of the group that chooses how the document is shown, and its three choices. */
    readonly view: string
    readonly read: string
    readonly edit: string
    readonly split: string
    /** The name of the search and what its field shows while empty. */
    readonly find: string
    /** Where the search stands among what it found («2 of 6»), read out when it changes. */
    readonly count: (current: number, total: number) => string
    /** Said when the text searched for is nowhere in the document. */
    readonly none: string
    readonly previous: string
    readonly next: string
    /** The name of the editor's bar of marks, and its tools. */
    readonly format: string
    readonly bold: string
    readonly italic: string
    readonly code: string
    readonly link: string
    readonly bulletList: string
    readonly numberedList: string
    readonly checklist: string
    readonly quote: string
    /** The name of the editor (the source) and of the drawn text beside it. */
    readonly source: string
    readonly preview: string
    /** The words a new link is written with until the person types its own («[text](url)»). */
    readonly linkText: string
    /** The tool that puts an image in the text (the app keeps the file and gives its address). */
    readonly image: string
  }
  /** What a Markdown text (`MarkdownBlocks`) says by itself. */
  readonly markdown: {
    /** The title of a callout without one of its own («> [!NOTE]»), by its kind. */
    readonly callouts: { readonly note: string; readonly tip: string; readonly important: string; readonly warning: string; readonly caution: string }
    /** Read before the words of an image that is not shown (an address it may not be drawn from, a file not found). */
    readonly imageMissing: string
  }
  /** What the tab strip of a `DocumentTabs` says by itself. */
  readonly documentTabs: {
    /** The name of the strip of open tabs. */
    readonly tabs: string
    /** The name of the button that opens a new tab. */
    readonly newTab: string
    /** The name of the button that closes a tab, from the tab's title. */
    readonly close: (title: string) => string
    /** The names of the two arrows that scroll a strip too long for its room. */
    readonly scrollNext: string
    readonly scrollPrev: string
  }
  /** What a full-screen `Schedule` says by itself. */
  readonly schedule: {
    readonly occupied: (row: string, date: string) => string
    readonly available: string
    readonly cancelled: string
    readonly selectedRange: (row: string, start: string, end: string) => string
    readonly departure: (date: string) => string
    /** The button that returns the view to today. */
    readonly today: string
    /** Fallback navigation arrow labels. */
    readonly previous: string
    readonly next: string
    /** View switcher labels. */
    readonly views: string
    readonly month: string
    readonly week: string
    readonly day: string
    readonly agenda: string
    readonly timeline: string
    /** Name of the Timeline row that holds the events naming no row. */
    readonly noRow: string
    /** Header label for the all-day and multi-day band in Week and Day views. */
    readonly allDay: string
    /** Overflow button label in a crowded Month cell («+2 more»). */
    readonly more: (count: number) => string
    /** Day progress label for a multi-day event («Day 2 of 4»). */
    readonly dayOf: (position: number, total: number) => string
    /** Shown in Agenda view, Day details panel or compact mobile day list when no events fall in range. */
    readonly empty: string
    /** Accessible name for the resize handle on the bottom edge of a timed event. */
    readonly resize: (title: string) => string
    /** Accessible name for an empty slot button that creates an event. */
    readonly addAt: (when: string) => string
    /** Name of the tray under the view that holds the events without a date yet. */
    readonly unscheduled: string
    /** Accessible name of the checkbox beside an event that marks it done, from the event's title. */
    readonly complete: (title: string) => string
    /** An event's title with the detail after it («Design critique, Figma room»): the name of a Timeline bar and the hint on a title. */
    readonly titleWithMeta: (title: string, meta: string) => string
    /** The person's answer to an invitation when it is not a yes: not given yet, maybe, no. */
    readonly responses: { readonly pending: string; readonly tentative: string; readonly declined: string }
    /** Label of the 12-month Year view in the switcher. */
    readonly year?: string | undefined
    /** View-specific navigation arrow labels («Previous month», «Next year»). */
    readonly previousOf?: ((view: 'year' | 'month' | 'week' | 'day' | 'agenda' | 'timeline') => string) | undefined
    readonly nextOf?: ((view: 'year' | 'month' | 'week' | 'day' | 'agenda' | 'timeline') => string) | undefined
    /** Accessible label of a participant avatar stack or heading in the Day details panel. */
    readonly participants?: string | undefined
    /** Short join action label on narrow event blocks («Join»). */
    readonly join?: string | undefined
    /** Full join action label naming the meeting tool («Join on Google Meet»). */
    readonly joinOn?: ((tool: string) => string) | undefined
    /** Accessible name of the companion side panel in Day view («Day details»). */
    readonly dayDetails?: string | undefined
    /** Short badge marking the current or next upcoming event on today in the Day details panel («Up next»). */
    readonly upcoming?: string | undefined
    /** Accessible label for a day cell in Year or Month view announcing its scheduled event count. */
    readonly dayEvents?: ((dayLabel: string, count: number) => string) | undefined
  }
  /** What `SoundSettings` says: the preferences, the built-in library and the sound of each event. Its `text` prop, where given, wins. */
  readonly soundSettings: {
    /** The switch that turns the sounds on: its name and what it does. */
    readonly enabled: { readonly label: string; readonly hint: string }
    /** The names of the volume slider and of the library's list, and the button that plays the sound chosen there. */
    readonly volume: string
    readonly library: string
    readonly play: string
    /** Why a sound cannot be played now: the volume is at nothing, or the system asks for reduced motion. */
    readonly muted: string
    readonly reducedMotion: string
    /** Said when the browser cannot play a sound at all. */
    readonly unavailable: string
    /** The fold that lists the events, each with its sound. */
    readonly assignments: string
    /** Accessible name of the button that auditions an event's current assignment. */
    readonly playEvent?: ((event: string) => string) | undefined
    /** The first option of an event's list: the sound it has unless the person chooses another («Default · Snap»). */
    readonly defaultSound: (name: string) => string
    /** The option that gives an event no sound. */
    readonly silent: string
    /** The name of each acoustic sound pack (`INTERACTION_SOUND_PACK_IDS`). */
    readonly packs: Readonly<Record<InteractionSoundPackId, string>>
    /** The name of each event that sounds. */
    readonly events: Readonly<Record<InteractionSoundCue, string>>
    /** The name of each sound of the built-in library. */
    readonly sounds: Readonly<Record<InteractionSoundName, string>>
  }
  /** What `MotionChoice` says: how the interface moves, the presets, the behaviours and each movement. Its `text` prop, where given, wins. */
  readonly motionChoice: {
    /** The name of the whole choice and what it is for. */
    readonly label: string
    readonly hint: string
    /** Moves the shared preset, behaviors, curve and pace into a fold with this label. */
    readonly sharedLabel?: string | undefined
    /** The switch that turns the interface's movement on and off: its name and what it does. */
    readonly enabled: ChoiceWords
    /** Said under that switch while it is on and the system asks for reduced motion, which wins: nothing moves. */
    readonly reducedMotion?: string | undefined
    /** Each preset's name and note. */
    readonly presets: Readonly<Record<MotionPresetName, ChoiceWords>>
    /** The behaviours a person switches over what the preset says: the name of the group, and each one's name and note. */
    readonly effects: { readonly label: string; readonly items: Readonly<Record<MotionEffect, ChoiceWords>> }
    /**
     * What moves without a decision of the person, held or let go by cause (`MOTION_CAUSES`): the name of the group, and
     * each cause's name and note. Words of an app's own that leave it out show the toolkit's.
     */
    readonly causes?: { readonly label: string; readonly items: Readonly<Record<MotionCause, ChoiceWords>> } | undefined
    /** The curve of every movement: the label of the field, the name of each curve, and optional preset-link labels. */
    readonly ease: {
      readonly label: string
      readonly options: Readonly<Record<MotionEase, string>>
      readonly replay?: ((curve: string, coords: string) => string) | undefined
      readonly fromPreset?: ((presetName: string) => string) | undefined
      readonly custom?: string | undefined
      readonly reset?: string | undefined
    }
    /** The pace: the label of the slider and how a value is said («×1.25»). */
    readonly pace: { readonly label: string; readonly value: (pace: number) => string }
    /** The fold with each movement on its own. */
    readonly advanced: {
      readonly label: string
      /** The name of each group of movements. */
      readonly groups: Readonly<Record<MovementGroup, string>>
      /** What a movement of the keyboard says under its name: it is used many times a day, so it is still until it is turned on. */
      readonly keyboard: string
      /** Said under the list while the quiet preset keeps only what answers a press. */
      readonly quiet: string
      /** The speed of one movement: how its field is named for a movement («Speed of Drawers»), and the word of each speed (`MOTION_SPEED_STEPS`). */
      readonly speed: { readonly label: (movement: string) => string; readonly options: Readonly<Record<'0.5' | '1' | '1.5' | '2', string>> }
      /** The name of a movement, by name (`MOVEMENTS`). A movement without words here shows the toolkit's words, then the registry's label. */
      readonly movements?: Readonly<Partial<Record<MovementName, string>>> | undefined
      /** Formats a movement's current time in milliseconds. Receives zero when the movement is disabled. */
      readonly duration?: ((milliseconds: number) => string) | undefined
    }
  }
  /** What `EmojiPicker` says by itself for emojis, Sigrid icons, and custom symbol sets. */
  readonly emojiPicker: {
    readonly choose: string
    readonly chooseIcon: string
    readonly chooseAny: string
    readonly searchEmoji: string
    readonly searchIcon: string
    readonly searchAny: string
    readonly clearSearch: string
    readonly categoriesLabel: string
    readonly setsLabel: string
    readonly emojiSet: string
    readonly iconSet: string
    readonly recent: string
    readonly results: string
    readonly emptyTitle: string
    readonly emptyDescription: string
    readonly loading: string
    readonly errorTitle: string
    readonly retry: string
    readonly pickPromptEmoji: string
    readonly pickPromptIcon: string
    readonly pickPromptAny: string
    readonly resultsCount: (count: number) => string
    readonly selectedAnnouncement: (label: string) => string
    readonly skinTone: string
    readonly skinToneLabel: (tone: string) => string
    readonly skinTones: readonly [string, string, string, string, string, string]
    readonly iconColor: string
    readonly iconColorDefault: string
    readonly categories: {
      readonly smileys: string
      readonly people: string
      readonly nature: string
      readonly food: string
      readonly travel: string
      readonly activities: string
      readonly objects: string
      readonly symbols: string
      readonly flags: string
    }
  }
  /** What `GenerativeSurface` and `generativePlugin` say by themselves. */
  readonly generative: {
    /** Default accessible name of a generative UI surface when the caller supplies none. */
    readonly label: string
    /** Quiet announcement while a streamed UI tree is still arriving. */
    readonly streaming: string
    /** Notice shown when a non-streaming block contains no valid UI tree. */
    readonly invalid: string
    /** Toggle button to inspect or hide the raw `sigrid-ui` source on a failed block. */
    readonly showSource: string
    readonly hideSource: string
    /** Default verb on a confirmation dialog when an action gives a prompt without a custom confirm label. */
    readonly confirmAction: string
    readonly actionFailed: string
    /** Default submit button label on a generated `Form` when the model omits `submit`. */
    readonly submit: string
    /** Placeholder for a generated single-choice picker when the model omits `placeholder`. */
    readonly chooseOption: string
    /** Label of the disclosure folding options beyond the first five in multi-choice generated fields. */
    readonly moreOptions: (count: number) => string
    /** Closed disclosure summary reporting how many folded multi-choice options are selected. */
    readonly selectedCount: (count: number) => string
  }
  /** What `MatchReview` says when reviewing AI-suggested classifications or mappings. */
  readonly matchReview: {
    readonly defaultTitle: string
    readonly all: string
    readonly needsReview: string
    readonly confirmed: string
    readonly unmatched: string
    readonly confirmRow: string
    readonly confirmAll: string
    readonly markAllConfirmed: string
    readonly allConfirmed: string
    readonly noneConfirmed: string
    readonly showAll: string
    readonly progress: (confirmed: number, total: number) => string
    readonly failed: string
  }
  /** What `ActionChecklist` says for editable plans and checklists. */
  readonly actionChecklist: {
    readonly defaultLabel: string
    readonly selectedCount: (selected: number, total: number) => string
    readonly addLabel: string
    readonly addPlaceholder: string
    readonly removeItem: (label: string) => string
    readonly confirm: string
    readonly failed: string
  }
  /** What `ArtifactCard` says for generated documents, code, tables and diagrams. */
  readonly artifactCard: {
    readonly open: string
    readonly download: string
    readonly downloadFailed: string
    readonly statuses: {
      readonly drafting: string
      readonly ready: string
      readonly updated: string
      readonly error: string
    }
    readonly kinds: {
      readonly document: string
      readonly code: string
      readonly table: string
      readonly diagram: string
      readonly html: string
      readonly file: string
    }
  }
  /** What `ActionReceipt` says for completed autonomous actions and Undo. */
  readonly actionReceipt: {
    readonly open: string
    readonly undo: string
    readonly details: string
    readonly undoFailed: string
    readonly news: (title: string, outcome: string) => string
    readonly statuses: {
      readonly done: string
      readonly partial: string
      readonly failed: string
      readonly undone: string
    }
  }
}

const plural = (count: number, one: string, many: string) => (count === 1 ? `1 ${one}` : `${count} ${many}`)

/** The toolkit's own words, in English: the placeholders an app replaces. */
export const DEFAULT_WORDS: Words = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    undo: 'Undo',
    notices: 'Notices',
    olderNotices: 'Older notices',
    noticeDetails: 'Details of the notice',
    moreDetails: (count) => `and ${count} more`,
    closeNotice: (text) => `Close the notice: ${text}`,
    error: 'Error',
    required: 'Required',
    keysTogether: (keys) => keys.join(' + '),
    keysInSequence: (keys) => keys.join(' then '),
  },
  colors: {
    group: 'Color',
    names: COLOR_NAMES,
    numbered: (position) => `Color ${position}`,
    choose: 'Choose colour',
    hex: 'Hex colour',
    copyHex: 'Copy hex colour',
    copiedHex: 'Copied hex colour',
    pickFromScreen: 'Pick colour from screen',
    openFan: 'Open colour fan',
    closeFan: 'Close colour fan',
    previousCard: 'Previous colour',
    nextCard: 'Next colour',
    shade: (name, position, total) => `${name}, shade ${position} of ${total}`,
    emptyFan: 'No colours available',
  },
  snapshot: {
    read: time => `Read at ${time}`,
    yesterday: time => `Read yesterday at ${time}`,
    dated: (day, time) => `Read on ${day} at ${time}`,
    refresh: title => `Refresh ${title}`,
    loading: title => `Loading ${title}`,
    refreshing: 'Refreshing…',
    failed: 'Could not refresh the data. Try again.',
    unavailable: 'Not available',
    offer: 'Offer',
  },
  date: {
    stay: 'Select at least one night. You can leave on the first unavailable day.',
    span: 'Choose consecutive days. A range cannot include unavailable dates.',
    noDate: 'No date',
    noDateTime: 'No date and time',
    noRange: 'No dates',
    today: 'Today',
    tomorrow: 'Tomorrow',
    weekend: 'This weekend',
    nextMonday: 'Next Monday',
    nextDays: (days) => `Next ${days} days`,
    lastDays: (days) => `Last ${days} days`,
    thisMonth: 'This month',
    lastMonth: 'Last month',
    thisYear: 'This year',
    time: 'Time',
    timeOfDay: 'Time of day',
    noTime: 'Remove the time',
    hours: 'Hours',
    minutes: 'Minutes',
    done: 'Done',
    calendar: 'Calendar',
    previous: (span) => `Previous ${span}`,
    next: (span) => `Next ${span}`,
    chooseView: (title, view) => `${title}, choose the ${view}`,
  },
  duration: {
    hours: 'hours',
    minutes: 'minutes',
    none: 'None',
    short: (hours, minutes) => (hours > 0 && minutes > 0 ? `${hours}h ${minutes}m` : hours > 0 ? `${hours}h` : `${minutes}m`),
  },
  sidebar: {
    collapse: 'Collapse the sidebar',
    expand: 'Expand the sidebar',
    search: 'Search the menu',
    empty: 'No results',
    open: 'Open the menu',
    resize: 'Resize the sidebar',
  },
  contextMenu: {
    label: 'Actions',
  },
  splitPane: {
    hint: 'Drag or use the arrow keys to resize · double press to reset',
    resize: (label) => `Resize ${label}`,
    expand: (label) => `Expand ${label}`,
    collapse: (label) => `Collapse ${label}`,
  },
  dock: {
    label: 'Panels',
    empty: 'Nothing is open',
    close: (title) => (title ? `Close ${title}` : 'Close'),
    closeOthers: 'Close the others',
    closeAll: 'Close all',
    maximize: 'Fill the dock with this group',
    restore: 'Put the groups back',
    float: 'Float',
    dock: 'Put back in the layout',
    popout: 'Open in a new window',
    closeGroup: 'Close the group',
    moveTo: 'Move to',
    newGroup: 'New group',
    splitRight: 'Split right',
    splitBelow: 'Split below',
    opened: (title) => `${title} opened`,
    closed: (title) => `${title} closed`,
    maximized: (title) => `${title} fills the dock`,
    restored: (title) => `${title} is back in the layout`,
    floated: (title) => `${title} floats`,
    docked: (title) => `${title} is in the layout`,
    poppedOut: (title) => `${title} is in a new window`,
  },
  search: {
    clear: 'Clear the search',
  },
  copy: {
    copy: 'Copy',
    copied: 'Copied',
    failed: 'Could not copy',
  },
  slideConfirm: {
    slide: 'Slide to confirm',
    confirmed: 'Confirmed',
    busy: 'Confirming…',
    refused: 'Not confirmed',
    roleDescription: 'slide to confirm',
  },
  speedDial: {
    open: 'Quick actions',
    close: 'Close actions',
  },
  pinInput: {
    label: 'Verification code',
    digit: (position, total) => `Character ${position} of ${total}`,
  },
  numberField: {
    decrease: (name) => (name ? `Decrease ${name}` : 'Decrease'),
    increase: (name) => (name ? `Increase ${name}` : 'Increase'),
  },
  loading: {
    label: 'Loading',
  },
  tree: {
    loading: 'Loading',
    failed: 'Not loaded',
    retry: 'Open it to try again',
    filter: 'Filter by name',
  },
  list: {
    unread: 'Unread',
    more: (count) => `${count} more`,
  },
  palette: {
    launcher: { layout: 'Layout', focus: 'Focus', matrix: 'Matrix', hold: 'Hold', presets: 'Quick access' },
    placeholder: 'Type a command',
    empty: 'No command found',
    emptyFor: (query) => `No results for “${query}”`,
    command: 'Commands',
    keys: 'Keys',
    checked: 'Checked',
    unchecked: 'Unchecked',
    recent: 'Recent',
    searchIn: (label) => `Search ${label.toLowerCase()}…`,
    backFrom: (label) => `Back from ${label}`,
    allCommands: 'All commands',
    opensPage: 'opens a page',
    pageOptions: (label, count) => `${label}, ${plural(count, 'option', 'options')}`,
    running: 'Running…',
    runningLabel: (label) => `Running ${label}`,
    doneLabel: (label) => `${label}, done`,
    failedLabel: (label) => `${label} failed`,
    navigate: 'Navigate',
    run: 'Run',
    open: 'Open',
    back: 'Back',
  },
  scheme: {
    group: 'Look',
    light: 'Light theme',
    dark: 'Dark theme',
    system: 'System theme',
    keywords: 'look theme scheme mode appearance',
  },
  motion: {
    group: 'Motion',
    off: 'No motion',
    premium: 'Rich motion',
    calm: 'Calm motion',
    quiet: 'Minimal motion',
    keywords: 'motion animation animations movement transitions reduce',
  },
  actionDisplay: {
    group: 'Action buttons',
    label: 'Action buttons',
    hint: 'How buttons with clear semantic icons display. Destructive actions keep their verb.',
    icons: 'Action icons only',
    both: 'Action icons and labels',
    labels: 'Action labels only',
    keywords: 'actions buttons icons labels text tooltip',
    modes: {
      icons: { name: 'Icons', note: 'Clear semantic icons with a tooltip on hover or focus.' },
      both: { name: 'Icons & labels', note: 'Icon beside the action verb for visual scan and reading.' },
      labels: { name: 'Labels only', note: 'Plain text verbs without leading action icons.' },
    },
    preview: { done: 'Done', remove: 'Remove' },
  },
  keys: {
    ctrl: 'Ctrl',
    cmd: 'Cmd',
    alt: 'Alt',
    option: 'Option',
    shift: 'Shift',
    space: 'Space',
    enter: 'Enter',
    escape: 'Esc',
    delete: 'Del',
    backspace: 'Backspace',
    tab: 'Tab',
    home: 'Home',
    end: 'End',
    pageUp: 'Page Up',
    pageDown: 'Page Down',
  },
  steps: {
    done: 'done',
    current: 'current step',
    upcoming: 'not started',
    error: 'failed',
    running: 'in progress',
    skipped: 'skipped',
    summary: (position, total) => `Step ${position} of ${total}`,
    retry: 'Retry from here',
  },
  progress: {
    value: (value, max) => `${Math.round((value / max) * 100)}%`,
    indeterminate: 'In progress',
    complete: 'Complete',
    error: 'Failed',
  },
  note: {
    info: 'Information',
    progress: 'In progress',
    success: 'Success',
    warning: 'Warning',
  },
  shell: {
    skip: 'Skip to the content',
    views: 'Views',
    resizeInspector: 'Resize the panel',
    backToTop: 'Back to top',
    pullToRefresh: 'Pull to refresh',
    releaseToRefresh: 'Release to refresh',
    refreshing: 'Refreshing…',
    refreshFailed: 'Could not refresh',
  },
  window: {
    minimize: 'Minimize',
    maximize: 'Maximize',
    restore: 'Restore',
    close: 'Close',
  },
  combobox: {
    empty: 'No results',
    trigger: 'Show the options',
    loading: 'Loading results',
    error: 'Could not load results',
  },
  searchableSelect: {
    choose: 'Choose an option',
    search: 'Search options',
    required: 'Required',
  },
  labels: {
    required: 'Add at least one label.',
    remove: (label) => `Remove label ${label}`,
    added: (label) => `Label ${label} added`,
    pasted: (count) => `${plural(count, 'label', 'labels')} added`,
    removed: (label) => `Label ${label} removed`,
    selected: (label) => `Label ${label} selected. Delete or Backspace removes it.`,
    noneSelected: 'No label selected',
    count: (count) => plural(count, 'label', 'labels'),
    removeAll: 'Remove all labels',
    suggestions: 'Suggestions',
    invalid: 'not valid',
    invalidNamed: (labels) => {
      const named = labels.map((label) => `“${label}”`)
      return named.length === 1 ? `${named[0]} is not valid.` : `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]} are not valid.`
    },
  },
  kinds: { text: 'text', file: 'file', email: 'email', link: 'link' },
  attachments: {
    heading: 'Attachments',
    count: (count) => plural(count, 'attachment', 'attachments'),
    open: 'Open',
    openNamed: (title) => `Open: ${title}`,
    remove: 'Remove',
    removeNamed: (title) => `Remove: ${title}`,
    add: 'Add a file or a link',
    addFile: 'Add a file',
    dropHere: 'Drop here: it becomes an attachment',
    hint: (limit) => `Drag a file or a link here, or press to choose one · at most ${limit}`,
    link: 'Link',
    pasteLink: 'Paste a link',
    addLink: 'Add link',
    badAddress: 'Type a web address, for example https://example.com',
    textNotice: 'Files and links are added here: text is not an attachment.',
    arriving: 'Arriving',
    notUploaded: 'Not uploaded yet from the other device',
    uploading: 'Uploading',
    failed: 'Upload failed',
    retry: 'Try again',
    retryNamed: (title) => `Try again: ${title}`,
    overLimit: (limit) => `Over the limit of ${limit}`,
    fileOverLimit: (name, limit) => `“${name}” is over the limit of ${limit}: it was not added.`,
    filesOverLimit: (count, limit) => `${count} files are over the limit of ${limit}: they were not added.`,
  },
  artCraft: {
    attach: 'Attach a copy',
    attached: 'Copy attached',
    docx: 'Read text, replace all matches or insert at the cursor.',
    pdf: 'Check page count and current page or insert a blank page.',
    xlsx: 'Read or update cells on the active sheet.',
    pptx: 'Read slide titles and speaker notes or edit the notes.',
    instruction: 'What should change in this document?',
    scope: 'The agent can read and edit this copy. Requested content is shared with the model when you send.',
    discard: 'Discard changes',
    stopped: 'Stopped. Check the changes already made.',
    thinking: 'Choosing the next action…',
    steps: 'Steps completed',
    tool: 'Running tool',
    mode: 'Document mode',
    preview: 'Preview',
    editor: 'Edit',
    agent: 'Live agent',
    text: 'Page text',
    save: 'Save a copy',
    failed: 'Could not open this document. Check the file and the ArtCraft installation.',
    unsupported: 'Choose a PDF, DOCX, XLSX, XLSM, PPTX or PPTM file up to 100 MiB.',
    readonly: 'Macro-enabled files open in preview only.',
    warnings: 'Document warnings',
    changed: 'Unsaved changes',
    failure: 'Action failed. Check the document before trying again.',
  },
  htmlFileViewer: {
    document: 'HTML document',
    preview: 'Preview',
    source: 'Source',
    copy: 'Copy HTML',
    empty: 'The HTML file is empty.',
    failed: 'Could not read the file. Choose it again.',
    tooLarge: 'Choose an HTML document up to 5 MB.',
    previewFailed: 'Preview unavailable. Open Source to read the HTML.',
  },
  viewer: {
    zoom: 'Zoom',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    rotate: 'Rotate',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    pages: 'Pages of the document',
    page: (page, total) => `Page ${page} of ${total}`,
    openOriginal: 'Open the original',
  },
  table: {
    region: 'Table',
    sortBy: (column) => `Sort by ${column}`,
    empty: 'Nothing to show',
    selectAll: 'Select all',
    selectRow: 'Select',
    select: 'Select',
    unfold: 'Open',
    fold: 'Close',
    resizeColumn: (column) => `Resize ${column}`,
    columns: 'Columns',
  },
  graph: {
    view: 'View',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit the view',
    find: 'Find',
    map: 'Map',
    open: (item) => `Open ${item}`,
    close: (item) => `Close ${item}`,
    closed: (item, hidden) => `${item}, closed, hides ${hidden}`,
    hides: (item, count) => `${item}, hides ${count}`,
    external: 'external',
    chosenToo: (item) => `chosen with ${item}`,
    add: (item) => `Add under ${item}`,
    addAfter: (item) => `Add after ${item}`,
    leadsTo: (items) => `leads to ${items.join(', ')}`,
    comesFrom: (items) => `comes from ${items.join(', ')}`,
    newNode: 'New',
    roleDescription: 'graph',
    onPath: (item, steps) => `${item}, ${steps.length === 1 ? `step ${steps[0]}` : `steps ${steps.slice(0, -1).join(', ')} and ${steps[steps.length - 1]}`}`,
    line: (item, way, label) => `${label ? `${label}, ` : ''}${way} ${item}`,
    holds: (item, count) => `${item}, open, holds ${count}`,
    inGroup: (group) => `in ${group}`,
    resetLayout: 'Reset the layout',
    lineName: (from, to, both, label) => `${from} ${both ? 'with' : 'to'} ${to}${label ? `, ${label}` : ''}`,
    moveKeys: 'Alt and an arrow key move it',
    moved: (item, x, y) => `${item} moved to ${x}, ${y}`,
    moreSteps: (count) => `+${count}`,
    state: { running: 'Running', waiting: 'Needs you', failed: 'Failed', done: 'Done' },
    nextIn: (state, count) => `${state}, ${count}: go to the next`,
  },
  geoMap: {
    label: 'Map',
    roleDescription: 'map',
    hintEdit: 'Arrow keys move the pin, with Shift a longer step. Enter puts the pin at the centre. Plus and minus zoom.',
    hintView: 'Arrow keys move the view, with Shift a longer step. Plus and minus zoom.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    pinAtCentre: 'Pin at the centre',
    noPin: 'No pin yet',
    point: (lat, lon) => `Latitude ${lat}, longitude ${lon}`,
    radius: 'Radius',
    unavailable: 'The map cannot be drawn here',
    unavailableHint: 'This device or browser cannot draw it right now (no WebGL, or the map did not load). The keys, the coordinates and the radius still work.',
    places: (count) => `Places on the map: ${count}`,
    credits: 'Map data',
  },
  saveStatus: {
    saving: 'Saving…',
    unsaved: 'Unsaved changes',
    saved: 'Saved',
    failed: 'Could not save',
    retry: 'Retry',
  },
  reviewText: {
    review: 'Review selection',
    working: 'Preparing suggestion…',
    failed: 'Could not prepare a suggestion',
    accept: 'Accept',
    dismiss: 'Discard',
    retry: 'Try again',
    original: 'Original',
    suggestion: 'Suggestion',
  },
  avatarPicker: {
    title: 'Pick your avatar', hint: 'Made from your name. Spin it or pick one.', confirm: 'Continue',
    name: 'Display name', anonymous: 'Anonymous', options: 'Avatar options', shuffle: 'Shuffle avatar',
    number: (value) => 'No. ' + value, selected: (description) => 'Selected avatar: ' + description,
    option: (position, description) => 'Option ' + position + ': ' + description,
    faces: { round: 'Round face', square: 'Square face' },
    hair: { short: 'short hair', long: 'long hair', cropped: 'cropped hair' },
    mouths: { slight: 'a slight smile', open: 'an open smile', wide: 'a wide smile', calm: 'a calm expression' },
    backgrounds: { gray: 'gray', sand: 'sand', sage: 'sage', slate: 'slate', clay: 'clay', mist: 'mist' },
    describe: ({ face, hair, mouth, glasses, background }) => `${face}, ${hair}${glasses ? ', glasses' : ''}, ${mouth}, on ${background}`,
  },
  widgetGrid: {
    arrange: 'Arrange',
    done: 'Done',
    size: (title) => `Size of ${title}`,
    small: 'Small',
    medium: 'Medium',
    large: 'Large',
    move: (title, size) => `Move ${title} (${size.toLowerCase()})`,
    resize: (title, span, columns) => `Resize ${title}, ${span} of ${columns} columns`,
    instructions: 'Press Space to pick up. Use the arrow keys to move, Space to drop and Escape to cancel. With a pointer, press and hold a widget, then drag it.',
    liftedPointer: (title, position, total) => `${title} lifted, position ${position} of ${total}.`,
    liftedKeyboard: (title, position, total) => `${title} lifted, position ${position} of ${total}. Arrow keys move it, Space drops it, Escape cancels.`,
    moved: (title, position, total) => `${title} moved to position ${position} of ${total}.`,
    atPosition: (title, position, total) => `${title} is at position ${position} of ${total}.`,
    dropped: (title, position, total) => `${title} dropped at position ${position} of ${total}.`,
    cancelled: (title, position, total) => `Move cancelled. ${title} returned to position ${position} of ${total}.`,
    resized: (title, span, columns, size) => `${title} resized to ${span} of ${columns} columns, ${size.toLowerCase()}.`,
  },
  reorder: {
    handle: (item) => `Move ${item}`,
    role: 'handle to move',
    instructions: 'Press Space to take it, the arrows to move it, Space to put it down, Escape to put it back.',
    taken: (item, position, total) => `${item} taken, at ${position} of ${total}`,
    moved: (item, position, total) => `${item} at ${position} of ${total}`,
    put: (item, position, total) => `${item} put down at ${position} of ${total}`,
    back: (item) => `${item} put back`,
  },
  terminal: {
    label: 'Terminal',
    overview: 'Lines of the terminal',
    overviewAt: (line, total) => `Line ${line} of ${total}`,
    leave: 'Tab goes to the program. To leave the terminal, press Escape then Tab, or Shift+Tab.',
  },
  code: {
    label: 'Code',
    readOnly: (label) => `${label}, read only`,
    wrap: 'Wrap',
    files: 'Code files',
    showAll: (lines) => (lines === undefined ? 'Show all' : lines === 1 ? 'Show all (1 line)' : `Show all (${lines} lines)`),
    showLess: 'Show less',
    addedLine: 'Added line',
    removedLine: 'Removed line',
    changedFiles: (count) => count === 1 ? '1 file changed' : `${count} files changed`,
    fileStatus: (status) => ({ added: 'Added', modified: 'Modified', deleted: 'Deleted', renamed: 'Renamed' })[status],
    reviewed: 'Reviewed',
    noChanges: 'No file changes',
    noPatch: 'No text diff available',
    copyPatch: (path) => `Copy patch for ${path}`,
    invalidPaths: 'Give each file a unique path.',
  },
  richText: {
    toolbar: 'Text format',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    quote: 'Quote',
    undo: 'Undo',
    redo: 'Redo',
  },
  richTextEditor: {
    label: 'Rich text editor',
    secondaryToolbar: 'More formatting and view actions',
    expandToolbar: 'Show more tools',
    collapseToolbar: 'Hide extra tools',
    inlineToolbar: 'Selection actions',
    sourceLabel: 'HTML source',
    markdownSourceLabel: 'Markdown source',
    strikethrough: 'Strikethrough',
    subscript: 'Subscript',
    superscript: 'Superscript',
    fontName: 'Font family',
    defaultFont: 'Default font',
    fontSize: 'Font size',
    defaultSize: 'Default',
    fontColor: 'Text colour',
    backgroundColor: 'Background colour',
    defaultColor: 'Default colour',
    moreColors: 'Custom colour',
    lowerCase: 'Lowercase',
    upperCase: 'Uppercase',
    clearFormat: 'Clear formatting',
    formats: 'Block format',
    paragraph: 'Paragraph',
    codeBlock: 'Code block',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    heading4: 'Heading 4',
    heading5: 'Heading 5',
    heading6: 'Heading 6',
    horizontalRule: 'Horizontal rule',
    alignment: 'Alignment',
    alignLeft: 'Align left',
    alignCenter: 'Align centre',
    alignRight: 'Align right',
    alignJustify: 'Justify',
    indent: 'Increase indent',
    outdent: 'Decrease indent',
    hyperlink: 'Hyperlink',
    table: 'Table',
    image: 'Image',
    find: 'Find and replace',
    print: 'Print',
    sourceCode: 'Source code',
    splitMode: 'Split editor',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    delete: 'Delete selection',
    export: 'Export',
    exportHtml: 'Export HTML',
    exportMarkdown: 'Export Markdown',
    exportText: 'Export plain text',
    linkDialogTitle: 'Hyperlink',
    linkUrl: 'Web address',
    linkUrlPlaceholder: 'https://example.com',
    linkUrlInvalid: 'Enter a valid web, mailto, or relative address.',
    linkText: 'Display text',
    linkTextPlaceholder: 'Link text',
    linkTitle: 'Title',
    linkTitlePlaceholder: 'Optional tooltip',
    linkTarget: 'Open link in',
    targetBlank: 'New window',
    targetSelf: 'Same window',
    targetParent: 'Parent frame',
    targetTop: 'Full window',
    openLink: 'Open link',
    editLink: 'Link properties',
    removeLink: 'Remove link',
    tableDialogTitle: 'Table',
    tableProperties: 'Table properties',
    customTable: 'Custom table…',
    tableGridDimension: (cols, rows) => `${cols} × ${rows} table`,
    tableColumns: 'Columns',
    tableRows: 'Rows',
    tableWidth: 'Width',
    tableHeight: 'Height',
    tableHeader: 'Table header',
    tableAltRows: 'Alternate rows',
    tableDashedBorders: 'Dashed borders',
    tableResizable: 'Enable resizing',
    insertRowBefore: 'Insert row before',
    insertRowAfter: 'Insert row after',
    deleteRow: 'Delete row',
    insertColumnLeft: 'Insert column left',
    insertColumnRight: 'Insert column right',
    deleteColumn: 'Delete column',
    deleteTable: 'Delete table',
    tableRowsMenu: 'Rows',
    tableColumnsMenu: 'Columns',
    tableStyleMenu: 'Table style',
    tableCellVAlign: 'Vertical alignment',
    valignTop: 'Align top',
    valignMiddle: 'Align middle',
    valignBottom: 'Align bottom',
    cellBackground: 'Cell background',
    cellTextColor: 'Cell text colour',
    imageDialogTitle: 'Image',
    imageProperties: 'Image properties',
    imageUpload: 'Upload image',
    imageUrl: 'Image URL',
    imageUrlPlaceholder: 'https://example.com/image.png',
    imageUrlInvalid: 'Provide a valid image URL or upload an image file.',
    imageTooLarge: 'Image exceeds the 5 MB embedded limit. Provide an image URL or upload handler.',
    imageUploadFailed: 'Could not load the selected image file.',
    invalidDimension: 'Use a valid size (for example 480px or 100%).',
    clipboardUnavailable: 'Clipboard access was blocked. Use keyboard shortcuts (Ctrl+X, Ctrl+C, Ctrl+V).',
    imageWidth: 'Width',
    imageHeight: 'Height',
    imageAlt: 'Alternative text',
    imageAltPlaceholder: 'Describe the image',
    imageTitle: 'Title',
    imageCaption: 'Caption',
    imageCaptionPlaceholder: 'Optional caption below image',
    imageDisplay: 'Display',
    displayInline: 'Inline',
    displayBlock: 'Block',
    imageResizable: 'Enable resizing',
    toggleCaption: 'Toggle caption',
    deleteImage: 'Delete image',
    searchPlaceholder: 'Find in document…',
    replacePlaceholder: 'Replace with…',
    matchCount: (current, total) => `${current} of ${total}`,
    noMatches: '0 matches',
    previousMatch: 'Previous match',
    nextMatch: 'Next match',
    caseSensitive: 'Match case',
    showReplace: 'Toggle replace',
    replace: 'Replace',
    replaceAll: 'Replace all',
    closeSearch: 'Close search',
    pastePrompt: 'How do you want to paste this content?',
    pasteFormat: 'Paste format',
    pasteAsk: 'Ask every time',
    pasteMarkdown: 'Convert to Markdown',
    pasteKeep: 'Keep format',
    pasteClean: 'Clean format',
    pastePlain: 'Plain text',
    cut: 'Cut',
    copy: 'Copy',
    paste: 'Paste',
    selectAll: 'Select all',
    wordCount: (words) => (words === 1 ? '1 word' : `${words} words`),
    charCount: (chars, max) => (max ? `${chars} / ${max} chars` : `${chars} chars`),
    saved: 'Draft saved',
    insert: 'Insert',
    apply: 'Apply',
    cancel: 'Cancel',
  },
  chat: {
    conversation: 'Conversation',
    latest: 'Go to the latest message',
    user: 'You',
    assistant: 'Assistant',
    retry: 'Try again',
    good: 'Good answer',
    bad: 'Bad answer',
    message: 'Message',
    send: 'Send',
    stop: 'Stop',
    suggestions: 'Suggestions',
    thinking: 'Thinking',
    thought: (seconds) => (seconds === undefined ? 'Thought' : `Thought for ${seconds} s`),
    chainOfThought: 'Chain of thought',
    thoughtSteps: (count, seconds) => {
      const steps = count === 1 ? '1 step' : `${count} steps`
      return seconds === undefined ? `Thought through ${steps}` : `Thought through ${steps} · ${seconds} s`
    },
    toolPending: 'waiting',
    toolRunning: 'running',
    toolSuccess: 'done',
    toolError: 'failed',
    toolInput: 'Input',
    toolOutput: 'Output',
    inquirySubmit: 'Continue',
    inquirySkip: 'Skip',
    inquirySkipped: 'Skipped',
    inquiryOther: 'Other…',
    inquiryOtherPlaceholder: 'Write your own answer…',
    inquiryPlaceholder: 'Your answer…',
    inquiryChoose: 'Choose an option',
    queue: 'Queue',
    needsAnswer: (labels) => (labels.length === 1 ? `Your answer is needed: ${labels[0]}` : `${labels.length} requests need your answer`),
    waiting: (count) => (count === 1 ? '1 request is waiting' : `${count} requests are waiting`),
    cardFailed: (label) => `${label} could not be shown`,
    cardUnknown: 'This content cannot be shown here',
  },
  aiDocuments: {
    unique: 'Each item needs a unique identifier.',
    model: 'Model',
    effort: 'Reasoning effort',
    context: 'Context window',
    tokens: 'Tokens',
    remaining: 'Available',
    over: 'Over limit',
    compact: 'Compact context',
    noModels: 'No models available',
    sources: 'Sources',
    empty: 'No sources available',
    none: 'Select at least one source',
    question: 'Ask about these sources',
    search: 'Search passages',
    missing: 'Source unavailable',
    unverified: 'No citation',
    open: 'Open source',
    citation: 'Citation',
    noResults: 'No matching passages',
    searching: 'Searching sources…',
    failed: 'Could not retrieve an answer',
    stopped: 'Request stopped',
    retry: 'Retry',
    use: 'Use prompt',
    reset: 'Reset',
    previous: 'Previous version',
    next: 'Next version',
    version: 'Version',
    removed: 'Removed',
    added: 'Added',
    unchanged: 'No changes',
    accept: 'Accept',
    reject: 'Reject',
    accepted: 'Accepted',
    rejected: 'Rejected',
    undo: 'Undo',
    review: 'Review changes',
    invalid: 'Changes conflict or the original has changed. Request a fresh review.',
    result: 'Revised text',
    corrected: 'Corrected',
    verify: 'Verify',
    confidence: 'Confidence',
    checked: 'Fields verified',
    masked: 'Masked text',
    mask: 'Mask',
    maskHelp: 'Check the output before sharing. Only detected matches in this text are masked.',
    email: 'Email address',
    phone: 'Phone number',
    custom: 'Exact terms, one per line',
    noMatches: 'No matches detected',
    original: 'Original text',
    find: 'Find in document',
    prevMatch: 'Previous match',
    nextMatch: 'Next match',
    matches: 'Matches',
    answer: 'Answer',
    local: 'Local passage search',
    ask: 'Ask',
  },
  responseStream: {
    answerOf: (agent) => `${agent} answer`,
    writing: 'Writing',
    waiting: 'Writing…',
    stopped: 'Stopped',
    failed: 'Failed',
    stop: 'Stop',
    continue: 'Continue',
    dismiss: 'Dismiss',
    retry: 'Retry',
    copy: 'Copy answer',
    regenerate: 'Regenerate answer',
    chipsLabel: 'Sent while it writes',
    steerBadge: 'Steer',
    nextBadge: 'Next',
    queuedBadge: 'Queued',
    removeChip: (text) => `Remove “${text}”`,
    moreChips: (count) => `+ ${count} more`,
    fewerChips: 'Show fewer',
    steered: (text) => (text ? `Steered · ${text}` : 'Steered'),
    bendLabel: (text) => (text ? `Changed course: ${text}` : 'Changed course'),
    tokens: (count) => plural(count, 'token', 'tokens'),
    announceWriting: 'Writing an answer',
    announceStopped: 'Answer stopped',
    announceFailed: (error) => (error ? `Answer failed – ${error}` : 'Answer failed'),
    announceDone: 'Answer finished',
  },
  changeSummary: {
    openItem: (name) => `Open ${name}`,
    defaultTitle: "What's changed",
    up: 'Increased',
    down: 'Decreased',
    unchanged: 'Unchanged',
    attention: 'Attention',
  },
  decisionInbox: {
    open: 'Open',
    openItem: (name) => `Open ${name}`,
    label: 'Decisions',
    needsInput: (count, raw) => `${count} ${raw === 1 ? 'needs' : 'need'} your input`,
    allCaughtUp: 'All caught up',
    empty: 'Nothing waiting on you – new decisions show up here.',
    expand: (title) => `Open decision: ${title}`,
    decided: (title, answer) => `${title}: ${answer}`,
    answerFailed: 'The answer could not be saved. Try again.',
    warning: 'Needs care',
    danger: 'Risky',
  },
  toolCall: {
    usedTools: (count, raw) => `Used ${count} ${raw === 1 ? 'tool' : 'tools'}`,
    usingTools: 'Using tools…',
    failedCount: (count) => `${count} failed`,
    arguments: 'Arguments',
    result: 'Result',
    waitingResult: 'Waiting for result…',
    emptyDetails: 'No arguments or result.',
    failed: 'Failed',
    defaultError: 'The tool call failed.',
    retry: 'Retry',
    showAll: 'Show all',
    showLess: 'Show less',
    copyArguments: 'Copy arguments',
    copyResult: 'Copy result',
    announceRunning: (name) => `${name} running`,
    announceSuccess: (name) => `${name} finished`,
    announceError: (name, error) => (error ? `${name} failed: ${error}` : `${name} failed`),
    announcePending: (name) => `${name} waiting`,
  },
  agentTrail: {
    defaultTitle: 'Agent steps',
    progress: (done, total) => `${done} of ${total} ${total === 1 ? 'step' : 'steps'} done`,
    done: 'Done',
    running: 'Running',
    pending: 'Pending',
    approval: 'Approval',
    waiting: 'Needs you',
    failed: 'Failed',
    declined: 'Declined',
    empty: 'No steps yet',
    untitled: 'Untitled step',
    earlier: (count) => `+${count} earlier`,
    more: (count) => `+${count} more`,
    fewer: 'Show fewer',
    approve: 'Approve',
    decline: 'Decline',
    announceDone: (title) => `${title} finished`,
    announceFailed: (title) => `${title} failed`,
    announceWaiting: (title) => `${title} needs your approval`,
  },
  agentHandoff: {
    label: 'Agent handoff',
    fromTo: (from, to) => `Handoff from ${from} to ${to}`,
    itemsLabel: (task) => `Items handed over for ${task}`,
    tasksLabel: 'Tasks',
    upNext: 'Up next',
    passedCount: (count) => (count === 1 ? '1 passed' : `${count} passed`),
    lostCount: (count) => (count === 1 ? '1 left behind' : `${count} left behind`),
    showAll: (count) => `Show all (${count})`,
    showFewer: 'Show fewer',
    restore: 'Add back',
    restoreOf: (item) => `Add back ${item}`,
    whyLost: (item) => `Why ${item} was left behind`,
    resumeCommand: 'Resume command',
    copyCommand: 'Copy command',
    assignTask: (task) => `Pass ${task} to a later agent`,
    cancelAssign: 'Cancel pass',
    dropOn: (agent) => `Pass to ${agent}`,
    assigned: (task, agent) => `Passed ${task} to ${agent}`,
    restored: (item) => `Added back ${item}`,
    status: { todo: 'To do', working: 'Working', done: 'Done', warning: 'Attention' },
    kinds: { file: 'File', source: 'Source', fact: 'Fact', decision: 'Decision', note: 'Note', subagent: 'Subagent' },
  },
  traceWaterfall: {
    defaultTitle: 'Trace',
    live: 'Live',
    done: 'Done',
    failed: 'Failed',
    slowest: 'Slowest',
    duration: 'Duration',
    startOffset: 'Start offset',
    cost: 'Cost',
    tokens: 'Tokens',
    tokensIn: 'Input tokens',
    tokensOut: 'Output tokens',
    model: 'Model',
    input: 'Input',
    output: 'Output',
    error: 'Error',
    closeDetails: 'Close details',
    expand: (name) => `Expand ${name}`,
    collapse: (name) => `Collapse ${name}`,
    kinds: { agent: 'Agent', subagent: 'Subagent', llm: 'LLM', tool: 'Tool' },
    announceLive: 'Trace running',
    announceDone: 'Trace finished',
    announceFailed: 'Trace failed',
  },
  runTimeline: {
    defaultTitle: 'Run',
    lane: 'Step',
    now: 'now',
    states: { idle: 'Not started', live: 'Running', done: 'Completed', partial: 'Completed in part', failed: 'Failed', stopped: 'Stopped' },
    statuses: { done: 'Done', running: 'Running', failed: 'Failed', pending: 'Waiting', skipped: 'Skipped' },
    stepOf: (step, total) => `Step ${step} of ${total}`,
    timeIn: (share, names) => `${share} of the time in ${names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`}`,
    shareOf: (share) => `${share} of the time`,
    heaviest: 'Where the time goes',
    toDo: 'To do',
    notRun: 'Not run',
    hint: 'Open a step to see its parts',
    start: 'Start',
    duration: 'Duration',
    announceLive: 'Run in progress',
    announceDone: 'Run finished',
    announceFailed: 'Run failed',
  },
  permission: {
    allow: 'Allow',
    deny: 'Deny',
    change: 'Change',
    scope: 'How long the answer holds',
    asks: 'What it asks',
    news: (title, text) => `${title}: ${text}`,
    failed: 'That did not go through. Try again.',
    uncertain: 'To check: no confirmation came back',
    expiresIn: (count, unit, time) => `Expires in ${count} ${unit === 'minute' ? 'min' : unit === 'hour' ? 'h' : 'days'} (${time})`,
    expiresNow: (time) => `Expires in less than a minute (${time})`,
    expiresAt: (time) => `Expires: ${time}`,
    renew: 'Renew',
    hold: 'Press and hold the button to confirm.',
    holding: 'Keep holding…',
    status: {
      queued: 'Queued',
      running: 'In progress',
      done: 'Done',
      partial: 'Partly done',
      failed: 'Not done',
      unknown: 'To check',
      expired: 'Expired',
      replaced: 'Replaced',
      withdrawn: 'Withdrawn',
    },
    receipt: 'What was asked',
    answeredBy: 'Answered by',
    answeredAt: 'Answered',
  },
  steering: {
    plan: 'Plan',
    queue: 'Waiting for the next step',
    field: 'Steer the agent',
    placeholder: 'Steer the agent…',
    send: 'Queue for the next step',
    now: 'Now',
    nowOf: (note) => `Apply now: ${note}`,
    remove: (note) => `Remove: ${note}`,
    pause: 'Pause',
    resume: 'Resume',
    ended: 'The run has ended',
    running: 'running',
    paused: 'paused',
    done: 'done',
    hint: (key) => `Enter queues for the next step, ${key} applies now`,
    note: 'Note',
    queued: 'Queued for the next step',
    applied: 'Applied to the step under way',
    removed: 'Removed from the queue',
    taken: (step) => `A note was taken by the step ${step}`,
  },
  lines: {
    field: 'Lines',
    placeholder: 'One thing a line',
  },
  audio: {
    play: 'Play',
    pause: 'Pause',
    position: 'Position',
    timeOf: (now, total) => `${now} of ${total}`,
    speed: (rate) => `Speed ${rate}×`,
    player: 'Audio player',
    nowPlaying: 'Now playing',
    paused: 'Paused',
    previous: 'Previous track',
    next: 'Next track',
    spinToScrub: 'Spin to scrub',
    rpm: (value) => `${value} rpm`,
  },
  dictation: {
    label: 'Dictation',
    start: 'Dictate',
    stop: 'Stop',
    pause: 'Pause',
    resume: 'Resume',
    tapToStart: 'Tap to speak',
    tapToStop: 'Tap to stop',
    tapToPause: 'Tap to pause',
    tapToResume: 'Paused. Tap to resume',
    listening: 'Listening',
    paused: 'Paused',
    level: 'Microphone level',
    text: 'Dictated text',
    items: 'Caught',
    updated: 'Updated',
    remove: (title) => `Remove: ${title}`,
    added: (titles) => `Added: ${titles}`,
    corrected: (title) => `Updated: ${title}`,
    denied: 'The microphone is not allowed',
    noMicrophone: 'No microphone was found',
    failed: 'The microphone stopped',
  },
  voiceRecorder: {
    label: 'Voice recorder',
    start: 'Start recording',
    stop: 'Stop recording',
    play: 'Play recording',
    pause: 'Pause playback',
    idle: 'Click to speak',
    idleTouch: 'Tap to speak',
    listening: 'Listening…',
    ready: 'Ready to send',
    send: 'Send',
    discard: 'Discard',
    recordingAnnouncement: 'Recording',
    readyAnnouncement: 'Recording ready to send',
    unsupported: 'Audio recording is not supported in this browser',
  },
  transcript: {
    jump: (time, speaker) => (speaker === undefined ? `Go to ${time}` : `Go to ${time}, ${speaker}`),
    speaker: (position) => `Speaker ${position}`,
  },
  deck: {
    left: (count) => (count === 0 ? 'No cards left' : count === 1 ? '1 card left' : `${count} cards left`),
    empty: 'Nothing left',
  },
  mail: {
    compose: 'New message',
    from: 'From',
    to: 'To',
    cc: 'Cc',
    bcc: 'Bcc',
    subject: 'Subject',
    body: 'Message',
    copies: 'Cc, Bcc',
    send: 'Send',
    sending: 'Sending…',
    discard: 'Discard',
    noRecipient: 'Add at least one address to send it to.',
    badAddress: 'One of the addresses is not valid.',
  },
  wizard: {
    back: 'Back',
    next: 'Continue',
    finish: 'Finish',
  },
  contact: {
    title: 'Contact us',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    missingName: 'Write your name.',
    invalidEmail: 'Write an address like name@example.com.',
    missingMessage: 'Write a message.',
    send: 'Send message',
    sending: 'Sending…',
    failed: 'Could not send your message. Try again.',
    sent: 'Message sent',
    another: 'Write another message',
  },
  auth: {
    signIn: 'Sign in',
    signUp: 'Create your account',
    link: 'Sign in with a link',
    sendLink: 'Send me a link',
    name: 'Name',
    email: 'Email',
    password: 'Password',
    show: 'Show password',
    continueWith: (provider) => `Continue with ${provider}`,
    or: 'or',
    haveAccount: 'Already have an account?',
    noAccount: 'New here?',
    forgot: 'Forgot your password?',
    missingName: 'Write your name.',
    invalidEmail: 'Write an address like name@example.com.',
    shortPassword: (least) => `Use at least ${least} characters.`,
    sentTitle: 'Check your inbox',
    sentText: (email) => `We sent a link to ${email}. It opens your account.`,
    another: 'Use another address',
  },
  lightbox: {
    previous: 'Previous picture',
    next: 'Next picture',
    count: (position, total) => `${position} of ${total}`,
  },
  toolbar: {
    previous: 'Previous',
    next: 'Next',
    count: (position, total) => `${position} of ${total}`,
    more: 'More actions',
    moreViews: 'More views',
  },
  navPages: { back: (to) => `Back to ${to}`, trail: 'You are in' },
  board: { columns: 'Columns', empty: 'Nothing here yet', move: 'Move card', moveCard: (card) => `Move ${card}`, moveUp: 'Move up', moveDown: 'Move down' },
  nav: { open: (name) => `Open ${name}`, close: (name) => `Close ${name}` },
  pager: {
    previous: 'Previous page',
    next: 'Next page',
    page: (position, total) => `Page ${position} of ${total}`,
    roleDescription: 'carousel',
    pageRoleDescription: 'slide',
  },
  carousel: {
    previous: 'Previous card',
    next: 'Next card',
    card: (position, total, label) => `${position} of ${total}: ${label}`,
    count: (position, total) => `${position} of ${total}`,
    empty: 'Nothing to show',
    roleDescription: 'carousel',
    cardRoleDescription: 'slide',
  },
  onThisPage: { label: 'On this page', progress: 'Reading progress' },
  diagram: {
    remove: 'Remove message',
    label: 'Diagram', failed: 'This diagram could not be drawn',
    exportFailed: 'Could not export this diagram. Try again.',
    reset: 'Reset zoom',
    notation: 'Show notation',
    explore: 'Explore graph',
    edit: 'Edit graph',
    duplicate: 'Use a unique ID for each node and each named edge.',
    endpoint: 'Each edge must connect two existing nodes.',
    cycle: 'A DAG cannot contain a cycle.',
    undirected: 'A DAG needs directed edges.',
    timing: 'Supply states in increasing time order for each track and leave edges empty.',
    position: 'Use finite coordinates for all nodes and route points.',
    showSource: 'Show source',
    hideSource: 'Hide source',
    saveSvg: 'Save SVG',
    savePng: 'Save PNG',
  },
  markdownDocument: {
    label: 'Document',
    tools: 'Document tools',
    view: 'View',
    read: 'Read',
    edit: 'Edit',
    split: 'Side by side',
    find: 'Find in document',
    count: (current, total) => `${current} of ${total}`,
    none: 'No matches',
    previous: 'Previous match',
    next: 'Next match',
    format: 'Format',
    bold: 'Bold',
    italic: 'Italic',
    code: 'Code',
    link: 'Link',
    bulletList: 'Bulleted list',
    numberedList: 'Numbered list',
    checklist: 'Checklist',
    quote: 'Quote',
    source: 'Markdown source',
    preview: 'Preview',
    linkText: 'text',
    image: 'Image',
  },
  markdown: {
    callouts: { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution' },
    imageMissing: 'Image not shown',
  },
  article: { notes: 'Notes', back: (number) => `Back to the text, note ${number}`, mark: (number) => `Note ${number}`, turn: 'More pages', previous: 'Previous', next: 'Next' },
  checklist: { done: 'Done: ', todo: 'To do: ' },
  filters: {
    label: 'Filters',
    add: 'Add filter',
    apply: 'Apply',
    clearAll: 'Clear filters',
    remove: 'Remove filter',
    field: 'Field',
    operator: 'Condition',
    value: 'Value',
    from: 'From',
    to: 'To',
    rule: (position) => `Filter ${position}`,
    empty: 'No filters added yet.',
    opIs: 'is',
    opIsNot: 'is not',
    opContains: 'contains',
    opGt: 'greater than',
    opLt: 'less than',
    opBetween: 'between',
  },
  metric: {
    up: 'Up',
    down: 'Down',
    flat: 'No change',
    trend: (label) => `${label} trend`,
  },
  chart: {
    empty: 'No data to display',
    seriesSummary: (series, points) => `${plural(series, 'series', 'series')}, ${plural(points, 'point', 'points')}`,
    other: 'Other',
    share: (name, value, percent) => `${name}: ${value}, ${percent}%`,
    actorEditing: (name) => `${name} editing`,
    actorReading: (name) => `${name} reading`,
    actorParts: (count) => `parts touched: ${count}`,
    conflict: 'conflict',
    less: 'Less',
    more: 'More',
    noActivity: 'No activity',
    heatmapDay: (date, value) => `${date}: ${value}`,
    heatmapSummary: (activeDays, totalDays) => `${plural(activeDays, 'active day', 'active days')} of ${plural(totalDays, 'day', 'days')}`,
    trackerStatus: {
      ok: 'Operational',
      degraded: 'Degraded',
      down: 'Outage',
      empty: 'No data',
    },
    trackerSlot: (label, status, detail) => (detail ? `${label}: ${status} (${detail})` : `${label}: ${status}`),
    categoryMarker: (value, label) => (label ? `${label}: ${value}` : `Marker: ${value}`),
  },
  documentTabs: {
    tabs: 'Open tabs',
    newTab: 'New tab',
    close: (title) => `Close ${title}`,
    scrollNext: 'Scroll tabs forward',
    scrollPrev: 'Scroll tabs backward',
  },
  schedule: {
    occupied: (row, date) => `${row} is unavailable on ${date}.`,
    available: 'Available',
    cancelled: 'Selection cleared',
    selectedRange: (row, start, end) => start === end ? `${row}, ${start}` : `${row}, ${start} – ${end}`,
    departure: date => `Check out on ${date}`,
    today: 'Today',
    previous: 'Previous period',
    next: 'Next period',
    previousOf: (view) =>
      view === 'year' ? 'Previous year'
        : view === 'month' ? 'Previous month'
          : view === 'week' ? 'Previous week'
            : view === 'day' ? 'Previous day'
              : 'Previous period',
    nextOf: (view) =>
      view === 'year' ? 'Next year'
        : view === 'month' ? 'Next month'
          : view === 'week' ? 'Next week'
            : view === 'day' ? 'Next day'
              : 'Next period',
    views: 'Calendar view',
    year: 'Year',
    month: 'Month',
    week: 'Week',
    day: 'Day',
    agenda: 'Agenda',
    timeline: 'Timeline',
    noRow: 'Unassigned',
    allDay: 'All day',
    more: (count) => `+${count} more`,
    dayOf: (position, total) => `Day ${position} of ${total}`,
    empty: 'No events scheduled',
    resize: (title) => `Change duration of ${title}`,
    addAt: (when) => `Add event for ${when}`,
    unscheduled: 'No date',
    complete: (title) => `Complete ${title}`,
    titleWithMeta: (title, meta) => `${title}, ${meta}`,
    responses: { pending: 'Not answered', tentative: 'Maybe', declined: 'Declined' },
    participants: 'Participants',
    join: 'Join',
    joinOn: (tool) => `Join on ${tool}`,
    dayDetails: 'Day details',
    upcoming: 'Up next',
    dayEvents: (dayLabel, count) => `${dayLabel}, ${plural(count, 'event', 'events')}`,
  },
  soundSettings: {
    enabled: { label: 'Interaction sounds', hint: 'Play a short sound for supported actions and state changes.' },
    volume: 'Sound volume',
    library: 'Sound library',
    play: 'Listen',
    muted: 'Raise the volume to listen.',
    reducedMotion: 'Sounds are paused while reduced motion is enabled.',
    unavailable: 'Audio playback is unavailable.',
    assignments: 'Sounds by event',
    playEvent: (event) => `Listen to ${event.toLowerCase()}`,
    defaultSound: (name) => `Default · ${name}`,
    silent: 'Silent',
    packs: {
      precision: 'Precision',
      telemetry: 'Telemetry',
      mechanical: 'Mechanical',
      chrono: 'Chrono',
      felt: 'Felt',
      warm: 'Warm',
      editorial: 'Editorial',
    },
    events: {
      commit: 'Action completed',
      toggle: 'Switch or checkbox changed',
      delete: 'Item deleted',
      reject: 'Action rejected',
      undo: 'Action undone',
      detent: 'Step or gesture threshold',
      cue: 'Feedback signal',
    },
    sounds: {
      commit: 'Precision · Confirm',
      toggle: 'Precision · Switch',
      delete: 'Precision · Purge',
      reject: 'Precision · Lock',
      undo: 'Precision · Return',
      detent: 'Precision · Tick',
      cue: 'Precision · Ping',
      'felt-rise': 'Felt · Rise',
      'felt-click': 'Felt · Click',
      'felt-drop': 'Felt · Drop',
      'felt-thud': 'Felt · Double thud',
      'felt-return': 'Felt · Return',
      'felt-tick': 'Felt · Tick',
      'felt-ping': 'Felt · Ping',
      'telemetry-lock': 'Telemetry · Lock',
      'telemetry-switch': 'Telemetry · Relay',
      'telemetry-purge': 'Telemetry · Purge',
      'telemetry-deny': 'Telemetry · Deny',
      'telemetry-revert': 'Telemetry · Revert',
      'telemetry-notch': 'Telemetry · Notch',
      'telemetry-ping': 'Telemetry · Ping',
      'mechanical-commit': 'Mechanical · Actuate',
      'mechanical-toggle': 'Mechanical · Microswitch',
      'mechanical-delete': 'Mechanical · Release',
      'mechanical-reject': 'Mechanical · Halt',
      'mechanical-undo': 'Mechanical · Backstep',
      'mechanical-detent': 'Mechanical · Encoder',
      'mechanical-cue': 'Mechanical · Ticker',
      'warm-commit': 'Warm · Marimba pop',
      'warm-toggle': 'Warm · Pebble',
      'warm-delete': 'Warm · Hollow drop',
      'warm-reject': 'Warm · Wood knock',
      'warm-undo': 'Warm · Curl back',
      'warm-detent': 'Warm · Bead',
      'warm-cue': 'Warm · Chime',
      'editorial-commit': 'Editorial · Cap click',
      'editorial-toggle': 'Editorial · Page flick',
      'editorial-delete': 'Editorial · Sweep',
      'editorial-reject': 'Editorial · Dampened',
      'editorial-undo': 'Editorial · Return',
      'editorial-detent': 'Editorial · Nib tick',
      'editorial-cue': 'Editorial · Bookmark',
      'chrono-commit': 'Chrono · Split lock',
      'chrono-toggle': 'Chrono · Bezel',
      'chrono-delete': 'Chrono · Drop',
      'chrono-reject': 'Chrono · Fault',
      'chrono-undo': 'Chrono · Rewind',
      'chrono-detent': 'Chrono · Ratchet',
      'chrono-cue': 'Chrono · Split chime',
    },
  },
  motionChoice: {
    label: 'Motion',
    hint: 'How the interface responds to gestures and visible changes. Your system’s reduced-motion preference takes priority.',
    enabled: { name: 'Animations', note: 'Show transitions when you act or when visible data changes.' },
    reducedMotion: 'Your system asks for reduced motion, so animations stay paused.',
    sharedLabel: 'Presets, easing and pace',
    presets: {
      premium: { name: 'Rich', note: 'Full transitions up to 340 ms, subtle bounce and staggered lists' },
      calm: { name: 'Calm', note: 'Short and flat, max 190 ms, no bounce' },
      quiet: { name: 'Minimal', note: 'Only essential press, state and waiting feedback' },
    },
    effects: {
      label: 'Behaviours',
      items: {
        bounce: { name: 'Bounce', note: 'A thing turned on or finished lands a hair past its place and settles.' },
        stagger: { name: 'One after the other', note: `Rows and chips added together arrive ${MOTION_TIMING.stagger.gap} ms apart.` },
        follow: { name: 'Follow-through', note: 'What is inside a drawer, a page or a fold settles a moment after it.' },
        swing: { name: 'Wide refusal', note: `A refused action swings ${MOTION_TIMING.reject.lively}px instead of ${MOTION_TIMING.reject.calm}.` },
      },
    },
    causes: {
      label: 'Movement you did not start',
      items: {
        itself: { name: 'Moves by itself', note: 'A shimmer, a marquee or a living background keeps moving while it is in view.' },
        pointer: { name: 'Follows the pointer', note: 'A control leans, lights up or opens its label as the pointer passes over it.' },
        elsewhere: { name: 'Signals from elsewhere', note: 'A count pulses or a light passes over a part away from where you act. Its still mark stays.' },
      },
    },
    ease: {
      label: 'Easing curve',
      options: { fluent: 'Fluent (one per kind)', ease: 'ease', 'ease-in': 'ease-in', 'ease-out': 'ease-out', 'ease-in-out': 'ease-in-out' },
      replay: (curve, coords) => `Replay ${curve} (${coords})`,
      fromPreset: (presetName) => `From ${presetName}`,
      custom: 'Custom',
      reset: 'Reset',
    },
    pace: { label: 'Pace', value: (pace) => `×${pace} of the toolkit’s times` },
    advanced: {
      label: 'Each movement',
      groups: { press: 'Press and colour', surfaces: 'Menus, windows and drawers', navigation: 'Tabs, pages and sidebars', lists: 'Lists and cards', feedback: 'Feedback', moments: 'Rare moments' },
      keyboard: 'Used from the keyboard many times a day: still until you turn it on.',
      quiet: 'Minimal keeps only essential press, state and waiting feedback.',
      speed: { label: (movement) => `Speed of ${movement}`, options: { '0.5': 'Faster', '1': 'Its own', '1.5': 'Slower', '2': 'Slowest' } },
      // The English names are the registry's labels, written once there (`MOVEMENTS`); a language pack names them all.
      movements: Object.fromEntries(MOVEMENT_NAMES.map((name) => [name, MOVEMENTS[name].label])) as Record<MovementName, string>,
      duration: (ms) => (ms ? `${ms} ms` : 'Still'),
    },
  },
  emojiPicker: {
    choose: 'Choose an emoji',
    chooseIcon: 'Choose an icon',
    chooseAny: 'Choose an emoji or icon',
    searchEmoji: 'Search emoji',
    searchIcon: 'Search icons',
    searchAny: 'Search emoji or icons',
    clearSearch: 'Clear search',
    categoriesLabel: 'Categories',
    setsLabel: 'Symbol sets',
    emojiSet: 'Emojis',
    iconSet: 'Icons',
    recent: 'Frequently used',
    results: 'Search results',
    emptyTitle: 'Nothing found',
    emptyDescription: 'Try another word or shortcode.',
    loading: 'Loading symbols…',
    errorTitle: 'Could not load symbols',
    retry: 'Retry',
    pickPromptEmoji: 'Pick an emoji',
    pickPromptIcon: 'Pick an icon',
    pickPromptAny: 'Pick a symbol',
    resultsCount: (count) => plural(count, 'result', 'results'),
    selectedAnnouncement: (label) => `${label} selected`,
    skinTone: 'Skin tone',
    skinToneLabel: (tone) => `Skin tone: ${tone}`,
    skinTones: ['Default', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'],
    iconColor: 'Icon colour',
    iconColorDefault: 'Default colour',
    categories: {
      smileys: 'Smileys & emotion',
      people: 'People & body',
      nature: 'Animals & nature',
      food: 'Food & drink',
      travel: 'Travel & places',
      activities: 'Activities',
      objects: 'Objects',
      symbols: 'Symbols',
      flags: 'Flags',
    },
  },
  generative: {
    label: 'Generated interface',
    streaming: 'Preparing interface…',
    invalid: 'This interface block could not be drawn.',
    showSource: 'Show source',
    hideSource: 'Hide source',
    confirmAction: 'Confirm action',
    actionFailed: 'Action failed. Check the details and try again.',
    submit: 'Apply',
    chooseOption: 'Choose an option',
    moreOptions: (count) => `More options (${count})`,
    selectedCount: (count) => `${count} selected`,
  },
  matchReview: {
    defaultTitle: 'Review matches',
    all: 'All',
    needsReview: 'Needs review',
    confirmed: 'Confirmed',
    unmatched: 'Unmatched',
    confirmRow: 'Confirm',
    confirmAll: 'Confirm matches',
    markAllConfirmed: 'Mark all confirmed',
    allConfirmed: 'All items reviewed',
    noneConfirmed: 'No items confirmed yet',
    showAll: 'Show all',
    progress: (confirmed, total) => `${confirmed} of ${total} confirmed`,
    failed: 'Could not save matches. Try again.',
  },
  actionChecklist: {
    defaultLabel: 'Action checklist',
    selectedCount: (selected, total) => `${selected} of ${total} selected`,
    addLabel: 'Add item',
    addPlaceholder: 'Add a step…',
    removeItem: (label) => `Remove ${label}`,
    confirm: 'Continue',
    failed: 'Could not apply selection. Try again.',
  },
  artifactCard: {
    open: 'Open',
    download: 'Download',
    downloadFailed: 'Could not download this artifact. Try again.',
    statuses: {
      drafting: 'Drafting',
      ready: 'Ready',
      updated: 'Updated',
      error: 'Error',
    },
    kinds: {
      document: 'Document',
      code: 'Code',
      table: 'Table',
      diagram: 'Diagram',
      html: 'Preview',
      file: 'File',
    },
  },
  actionReceipt: {
    open: 'Open',
    undo: 'Undo',
    details: 'Details',
    undoFailed: 'Could not undo this action. Try again.',
    news: (title, outcome) => `${title}: ${outcome}`,
    statuses: {
      done: 'Done',
      partial: 'Partially done',
      failed: 'Failed',
      undone: 'Undone',
    },
  },
}

/** Some of the words, group by group: what is left out stays as it is. */
export type WordsOverride = { readonly [Group in keyof Words]?: Partial<Words[Group]> }

/** `base` with the words of `override` in their place. */
export function withWords(base: Words, override: WordsOverride | undefined): Words {
  if (!override) return base
  const merged: Record<string, unknown> = { ...base }
  for (const group of Object.keys(override) as (keyof Words)[]) {
    const own = override[group]
    if (own) merged[group] = { ...base[group], ...own }
  }
  return merged as unknown as Words
}

const WordsContext = createContext<Words>(DEFAULT_WORDS)
const LocaleContext = createContext<string | undefined>(undefined)

/**
 * The words every component below says: the app passes its own (a constant for each language: the same object at
 * every render), all or some. Pass `locale` for date and chart number formatting. A nested provider inherits both
 * the locale and the words it leaves out.
 */
export function WordsProvider({ words, locale, children }: {
  words?: WordsOverride | undefined
  /** BCP 47 tag for dates and numbers, such as `it-IT`. */
  locale?: string | undefined
  children: ReactNode
}) {
  const above = useContext(WordsContext)
  const inheritedLocale = useContext(LocaleContext)
  const value = useMemo(() => withWords(above, words), [above, words])
  return (
    <LocaleContext.Provider value={locale ?? inheritedLocale}>
      <WordsContext.Provider value={value}>{children}</WordsContext.Provider>
    </LocaleContext.Provider>
  )
}

/** The words in use here. */
export function useWords(): Words {
  return useContext(WordsContext)
}

/** The locale in use here, with a component's own locale taking precedence. */
export function useLocale(locale?: string): string | undefined {
  const inherited = useContext(LocaleContext)
  return locale ?? inherited
}
