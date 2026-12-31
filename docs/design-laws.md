# Design laws

How a screen made with the toolkit is designed and reviewed: twenty laws of how people use an interface, in the order
they are applied, each with what the toolkit already does for it and what is left to the app. The laws are Jon
Yablonski's Laws of UX, with progressive disclosure, recognition over recall and the default effect; the procedure
follows Charles Liu's `charles-design-laws` (MIT). [DESIGN.md](../DESIGN.md#how-to-apply-the-rules) defines R1–R15.
Use these laws to judge the task within those rules. [Checks](checks.md) cover a subset of the rules.

## What is Sigrid's own

The laws are everybody's: a screen that follows them is clear, and looks like no one in particular. What makes an app
of the suite look like the suite is somewhere else, and no law may be used to take it away.

- **The app owns its frame.** Keep the same frame across themes. When the app chooses
  `AppShell frame="sheet"`, the work sits on one sheet over the window ground. Avoid a second sheet inside it.
- **Ink first, one accent.** The gray theme's accent is the ink itself. An app has one accent, and it says where the
  person is and what to press, nothing else (R2).
- **The chosen row.** A tint, stronger text and a short bar at its start (R1). Never a filled block of the accent,
  never an outline.
- **Keep a stable reference as the context changes.** Identify what the person uses to read or compare the changing
  content. Keep that reference recognizable across the change. It may be the relative order of items across views,
  or a common scale across periods. A reference can move on screen and still serve its purpose if its relationship
  to the content stays clear. In Pocket Ledger the payee, amount and reference identify the same payment before and
  after confirmation. In Ridge the week stays visible while the selected day's walk changes.
- **Group with space and preserve elevation (R4).** A group is told first by the space around it, then by
  a hairline (`Separator`). Elevation climbs strictly in one direction: sunken chrome (`paper-2`: sidebar, Kanban lanes,
  segment track, code blocks) → page (`paper`) → raised cards (`raised`: `Card`, `PreviewCard`, `Metric`) → modal
  overlays (`overlay`) → floating popovers (`popover`). A raised `Card` uses the theme’s finish. Use flat sections
  inside it. Avoid nesting cards or a sunken `bg-paper-2` tray. In light mode (`bright` ladder), `paper` (`L 0.988`) lifts gently to `raised` (`L 1.000`, 1.03:1 plus
  layered shadow); dropping `paper-2` (`L 0.964`, or `L 0.935` on standard themes) inside `raised` creates a 3× steeper
  depression that reads as a wireframe placeholder. Enforced at runtime (`window.__sigridSurfaces`) and statically
  (`sigrid-check` `surface-nesting`). Every elevated shadow surface keeps a `1px solid CanvasText` fallback under
  `forced-colors`.
- **Keys as words.** A key is plain text beside its action and at the foot of the window, never a boxed cap (R5).
  The one exception (the owner, 2026-11-24) is a theme that asks for boxed keys (`ThemeDef.keys: 'boxed'`): there a
  key is a 20px cap with a hairline, still beside its action and still read by its letter. No app draws one by hand.
- **A fact by its form.** A level, a state or a kind is told by the form of its mark and by a word, never by a colour
  alone. A colour the person gave to a thing is an 8px dot (R10), except the kinds of a diagram that opts in
  ([A diagram read at a glance](patterns.md#a-diagram-read-at-a-glance)).
- **Keep the surface clear.** Window glass comes from the theme's `material`. `Thumbnail` can blur a preview inside
  its frame. `Button glass` adds contrast over media and falls back to opaque fills under
  `prefers-reduced-transparency` and `forced-colors`. Avoid decorative gradients and neon glows on controls.
- **Spend attention where a decision is needed.** Try the same file three ways. Move it and keep working
  with Undo available. Lose the connection and keep the problem beside the file until it clears. Delete
  it permanently and see its name and the consequence before committing. Use the
  [feedback and overlay guide](screen-rules.md#feedback-and-overlays) to review the choice.
- **Show what changed.** Follow the same item from list to detail, the selection to its new place or the digits
  that changed in a figure. Keep the rest of the task still. A brief cue can draw attention to a new result.
  Leave the result visible after the cue ends. Check the same interaction with motion off and with the system's
  reduced-motion preference on. The action, focus and final state must all work in both cases.
  See [Motion patterns](motion.md).
- **Native-first crispness at 96 DPI and HiDPI ([DESIGN.md](../DESIGN.md#native-first-gui-craft-owners-rule-of-2026-12-31)).** Sigrid builds web-based GUIs that feel indistinguishable from native desktop and mobile programs: OS-hinted system typography (`SYSTEM_FONT`) with `0em` tracking on `<= 16px` UI text, icons as their set drew them ([its own stroke and the drawing made for the size](../DESIGN.md#icons-drawn-for-their-size), zero `non-scaling-stroke` bloat, full `opacity-100` in buttons), unmistakable `~1.45:1` structural hairlines, defined sidebar/canvas separation and bordered quiet-chrome fields. Never accept "looks fine on macOS Retina" when 100% Windows looks soft or flat.
- **Direct and physical.** Gestures follow the finger (`NavPages` edge swipe, `Sheet`, `SheetPile`, `ItemRow swipe`,
  `SlideToConfirm`). On release, the control settles when motion is enabled or goes straight to its destination.
  Controls answer on touchdown with opaque pressed colour tokens and zero tap delay. Active-tab re-taps scroll to
  the top. Touch fields stay at 16px so iOS never zooms.

A change that makes a screen clearer and keeps these is right. A change that makes it look like another product's
toolkit (an app-drawn pill button, an added shadow, a second guiding accent, a badge above every title) is wrong even when a law
seems to allow it.

## The procedure

Walk the steps in order on the screen as drawn, at 390px first when the app runs on a phone, then at the width most
people use. A later step never rescues an earlier one: a polished screen nobody can finish is still unfinished.

1. **Name the job.** One sentence for what the screen is for. The tasks people come to do, most used first. Every
   element, every question, every step. What a task needs and is not there.
2. **Cut what does not help.**
3. **Take work off people.**
4. **Group what belongs together.**
5. **Point the eye at one thing.**
6. **Carry people to the end.**
7. **Polish last.**
8. **Verify.** Five seconds on the screen, then away: its job and its one action can be named. Each task done as a
   new person: what was typed, chosen and remembered is counted. A task left halfway opens where it stopped.
   When the context changes, can the person use the same reference to see what changed?

## The laws, and where they live in the toolkit

| Step | Law | The toolkit does | The app does |
|---|---|---|---|
| 2 | Pareto: most use comes from few features | The `actions` region is read to its end, where the main action goes (`docs/patterns.md`); `OverflowList` cuts from the end | Ranks its actions by use; gives the primary action, if any, the solid button and moves infrequent actions into a menu |
| 2 | Occam: fewer parts are easier | No decoration to add: no eyebrow, no illustration in `Empty`, no caption under a heading | Covers each element in turn: if every task still works, it goes. A key shown on a control in sight is not repeated at the foot |
| 2 | Progressive disclosure | `Disclosure`: one row that opens in place and keeps what was written; `Inspector` for the details of one thing | Keeps in view what most people need on most visits; never hides a price, a required field or what a delete removes |
| 2 | Cognitive load | Units inside the field (`InputGroupText`); `Count`, `Badge` and `Steps` say their fact in words; `Button icon`, `CopyButton` and `ToolbarButton` follow `ActionDisplay` (`icons` with `Tooltip` by default, `both`, or `labels`) | Names, not codes. Pair frequent or clear actions with a semantic `icon` so ADHD scanning lands on the glyph first, keeping the label in `Tooltip` and letting the person switch to `both` or `labels` in Settings; keep explicit verbs where no icon is obvious or on irreversible R3 actions. One task per screen |
| 2 | Prägnanz: the simplest form is read first | One edge per surface (R4), one radius per size (R7), one icon set, flat fills | Draws nothing of its own |
| 3 | Tesler: the app carries what it can | `DateField`, `DurationField`, `Combobox`, `Select`: controls that hold the format | Fills in what it knows, shown and editable. Asks only what it cannot know |
| 3 | Default effect | A component chooses nothing by itself: the value is the app's | Preselects what is best for most people; never what costs, shares or signs up; nothing where a wrong guess hurts |
| 3 | Recognition over recall | `CommandPalette` lists the commands before a letter is typed; `Combobox` and `ChipsInput` suggest; `ToolbarTitle` says where the person is | Puts recents first. Prefer visible options for up to five short alternatives. Use a picker for compact or longer sets. Never makes people carry a value from one screen to the next |
| 3 | Paradox of the active user: nobody reads the manual | `Empty` says what to do first and offers it; `FormField`'s `help` sits by its control; `Tooltip` names an icon | No tour before the first action |
| 3 | Parkinson: a task fills the time it is given | `Input` passes `autocomplete` to the field | Sets `autocomplete` on every field the system can fill; says how long a long task takes |
| 4 | Proximity | `FormField` (8px from a label to its control), `SidebarGroup` (2px between rows, theme spacing between groups), `Conversation` (12px between the parts of one answer, 24px around a turn), `Section`, the `gap` steps of `Column` and `Cluster` | Leaves between two groups at least twice the gap inside one; keeps three levels of space on a screen (inside a group, between siblings, between sections), one step each, so rhythm reads at a glance |
| 4 | Common region | `Panel`, the sheet, `Card`, `PreviewCard`, `ToolbarGroup`, `Inspector` | One region, one group, monotonic elevation. Never a box inside a box inside a box, and never a sunken `paper-2` tray inside a raised card (`window.__sigridSurfaces`) |
| 4 | Uniform connectedness | `Steps` joins its dots with a line filled up to the current one | Draws no line between unrelated things |
| 4 | Similarity | One look per role: the `Button` variants, `link` underlined at rest like a link in a text, `destructive` for a destructive action | Uses one variant for one role on a screen: `outline` for the second action, `ghost` for the third |
| 5 | Von Restorff: the odd one is seen | At most one solid primary per region (R3). The development guard reports conflicts in `window.__sigridPrimaryActions` | Count a dialog separately from the page behind it. Count the `BottomTabs` action in its page unless its `emphasis` is `quiet`. Leave menus and read-only views without a solid primary |
| 5 | Serial position: first and last are remembered | The `actions` region ends on the main action; the sidebar opens on the main views | Orders by hand with the two most used at the ends; a list sorted by its data keeps its sort |
| 6 | Goal gradient | `Steps`, `Progress`, `ProgressSegments`, `ProgressRing` | Shows how far along and what is left on every step; counts work already done |
| 6 | Zeigarnik: the unfinished stays in mind | `Steps` keeps done, current and to come apart; `OverflowList` says «+2» | Saves as people go; opens where they stopped; takes a finished list away |
| 6 | Peak-end | `Empty` as the end of a task: what happened, what is next, one action. `Toasts` with Undo for one action that can be taken back | Ends a task of several steps on its result, never on a notice alone. Fixes the worst moment first |
| 7 | Aesthetic-usability | Every control has hover, focus, immediate opaque pressed and disabled states. Buttons have a busy state (`loading`). Drags follow the finger 1:1 and can settle on a spring. The toolkit prevents tap delay and accidental iOS callouts. | Judges steps 2 to 6 before the looks |

## Where the toolkit chooses otherwise

- **An icon on every navigation row, menu entry and clear semantic action (R6).** Occam's razor counts «an icon beside every
  label» among the usual extras. Here it is a function: the suite is made for people who recognize a clear drawing
  (a check for Done, a cross for Remove) faster than reading a word, and a navigation row without one keeps the slot so
  labels stay in one column. A group or section heading without an icon omits that slot so its title starts directly on
  the row icons' vertical edge (0px), and the column's header/brand and search magnifier share that same vertical line.
  Action buttons that pass a semantic `icon` default to `'icons'` with an accessible name and `Tooltip`, stay
  user-configurable (`'icons' | 'both' | 'labels'` via `ActionDisplayChoice`, `useKeptActionDisplay`,
  `useActionDisplayCommands`), protect destructive and `hold` verbs under R3, and accept per-button `actionDisplay`
  overrides. Never add decorative icons that carry no meaning, and keep text-only buttons when no icon is clear.
- **A notice at the end of an action (R12).** Peak-end asks never to end on a notice that fades. A routine reversible change
  offers Undo after success. Confirm a sensitive or irreversible decision once. A task of
  several steps is a different thing and ends on its result.
- **The accent and spot have different jobs (R2).** Von Restorff asks for one thing that stands out. The
  solid action uses the accent. The quieter selection tint locates the person. The spot marks today and unread items.

## What the eye corrects

A thing set by its numbers can still look wrong: the eye does not measure, it weighs. The toolkit makes these
corrections by itself, so an app writes nothing for them and none is undone by hand.

- **Optical margin.** A line that opens with a quotation mark hangs the mark into the margin by half its width
  (`Heading`, `Prose`, `MarkdownBlocks`). A quotation mark has almost no ink at its edge: set flush, the line reads as
  indented beside the lines under it. Half, not all: a mark wholly outside reads as detached.
- **Optical centre.** What stands alone in the middle of a region sits about 45% from its top, not at half: a
  `Dialog` over the page, an `Empty fill`. Set at half it reads as sagging. Not on a phone or in a short window,
  where the height is needed.
- **The side of an icon.** A `Button` with an icon before its words has 4px less padding on that side (after them,
  on the other). An icon is lighter than a word and has room of its own inside its box: with equal padding the words
  read as pushed off the middle.
- **The weight of an icon.** An icon and its label read as one element when their visual weight is balanced. At the
  rendered size, compare the density of the drawing with the strokes of the letters. Sigrid supplies the shared
  stroke and owns corrections to the drawing. See [Iconography](../DESIGN.md#iconography).
- **A title's lines.** Base titles use tighter lines as they grow (18px on 24, 20px on 24, 24px on 28). The theme’s [type scale](reference.md#typographic-roles-and-type-scales) sets the actual rhythm. A title’s weight
  carries it, and a title of two lines set as loose as the body reads as two titles. A title of several lines is
  balanced. From the third line, [the reading rules](reference.md#reading-and-copying-text) give
  wrapped titles more space. Check that long identifiers fit and shortened names remain available without hover.
- **Groups.** The room before a group is clearly more than the room inside it (the theme’s `--sidebar-gap` between groups,
  2px between rows inside a `SidebarGroup`), so a group is told by its space before its label is read.
- **One edge for headings and rows (0px, never the hover box).** A group title, section heading, navigation column
  header/brand or list search magnifier shares the exact inline-start edge (0px offset) of the visible row content
  below it — the column of leading icons or check/radio indicators when rows carry them, or the first letter of the
  labels when iconless — never the outer edge of an invisible hover or selection highlight pill. Inside a bounded
  container (`Sidebar`, `Drawer`, `Tree`, `DropdownMenu`, `ContextMenu`, `Select`, `CommandPalette`, `ItemGroup`,
  `FieldGroup`, `EmojiPicker`), headings, headers (`SidebarRow`, `ToolbarBrand`, `WorkspaceSwitcher`,
  `DropdownMenuHeader`) and list search magnifiers step in to match the row content's padding (`--row-pad`, `--pad-sm`,
  or column 1's glyph edge) and omit any empty icon slot when iconless, while the highlight pill and search well extend
  cleanly past that axis. When a collapse toggle leads the top row (`Sidebar toggle="head-start"` or
  `AppShell frame="sheet" top="unified"`), that button holds inline-start over the rail's icon center so it never moves
  between column and rail (R14). In an open column (`Page`, `Card`, `Sheet`, `Inspector`), interactive rows and controls
  hold that same single vertical axis by bleeding their hover box outward (`ItemList flush`, `ItemGroup flush`,
  `Button edge="start"`, `Select edge="start"`, `Disclosure`, clickable `SettingRow`). Only an always-visible container
  edge (a bordered card grid such as `Section` over `Card`s or `Select` with `renderPreview`) anchors a heading to the
  outer card edge. `sigrid-look` measures this offset on the rendered page (rule `group-align`).
- **One scale of space.** Every gap, margin and padding between elements and around a region is a step of one scale:
  4, 8, 12, 16, 24 and 32px (`xs` to `2xl` of `Column`, `Cluster`, `Split`, `Grid` and `Section`), with 48 and 64px
  (`3xl`, `4xl`) for a page that is read once. 6, 10, 14, 20 and 28px are not on it. The 2px hairline stands only
  between the rows of one group. Inside a control (a button, a tab, a chip, a row that is pressed) its padding and the
  gap between its glyph and its words are measures of the control, as its height is: the density sets them
  (`--pad-*`, `--row-pad`), the toolkit draws them, and an app never writes them. `sigrid-look` finds a space off the
  scale (rule `spacing`).
- **Three levels of space on a screen.** One step for what belongs together inside a group (4 or 8px), one between
  sibling items (12 or 16px) and one between sections (24 or 32px). A screen uses one step per level, so spatial
  hierarchy reads without measuring; the measures inside controls do not count as levels.
- **Multiples of 8 between groups.** The grid stays 4px: control heights (36, 32 and 28px at normal density) and the
  44px a finger presses are not rounded, and 4 and 12px stay for content within a group, including sibling items. The levels that separate
  groups and sections are multiples of 8 (8, 16, 24, 32px), so the rhythm the eye reads across a screen is an 8px
  one.
- **More space around large text.** Give page titles (`Heading size="page"`), hero figures (`Metric size="lg"`) and
  section headings clearly more breathing room above and around them while keeping secondary lines and metadata tighter
  underneath, so each large title anchors its block instead of crowding what precedes it.

## A review, written down

Open with the job and the tasks, then what is missing, then one row for each fix:

| Severity | Law | Where | Before | After |
|---|---|---|---|---|
| broken, friction or polish | The law whose rule names the problem | The screen and the file | What is there | What replaces it |

`broken`: a task fails or ends wrong. `friction`: it works, slower or harder than it needs to. `polish`: only the
looks. Sort by severity, then by the rank of the task.
