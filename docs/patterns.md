# Layout patterns

Use these patterns to compose screens that adapt to their container. The [design rules](../DESIGN.md) apply
across patterns. The [app checks](checks.md) cover a subset of those rules. Review the flow in a browser too.

Run `npm run showcase` in the toolkit checkout and open the Layouts chapter to try the patterns at different
widths. For working React examples, start with the [example index](../llms.txt).

In [Sigrid Canvas](design-canvas.md) at `/canvas.html`, choose a React example, a test app or a UX flow.
Use **Duplicate** to compare widths, themes and schemes, and **Interact** to check navigation.

## Finding a pattern

Open **Search** in the showcase with Ctrl+K, Cmd+K or `/`. Try a pattern (`bottom sheet`),
a task (`riproduzione audio`) or a product (`Spotify`). Combine terms such as `Airbnb prenotazione`.
Open a study to see the sequence and its source. **Related Sigrid patterns** links to demos you
can build with. Follow **Related UX flows** on a demo to explore those studies in reverse.
Product names identify the [design references](component-provenance.md#showcase-flow-studies).
The links suggest Sigrid building blocks for similar tasks. They make no claim about the software used by those products.

In **UX flow gallery**, combine the search with the pattern, UX flow type, platform, category and visual filters.
Choose **Surveys** and search for `onboarding` to see Lovable's introductory questionnaire.
Compare `surveys Telegram` with `sondaggi Slack` for two ways to vote, or try `wizards Firefox`.
The [product studies](component-provenance.md#product-documentation) link to the documentation
behind each simulated task. The controls and sample data belong to the Sigrid example.
**Screens** searches individual steps and scenarios. **Flows** searches the 100 complete studies.

Choose **Scenarios** for 121 interactive tasks in 12 areas. Try `onboarding Lovable` to change roles in
a questionnaire, `case-013` to pause a wizard or `Stripe pagamento fallito` to recover a payment.
In the last example, select **Pending**, check the status, then select **Failed** and check again.
**Retry once** appears only after the failure. **Restart** restores the starting state.

Use **Related study** to compare a scenario with its reference and **Related scenarios** to return.
The 59 linked exercises use the study for context. The other 62 stand alone. All use local sample
data. Payments, permissions, capture and messaging are simulated. The audio previews use generated
tones or an available local speech voice. Pausing case 013 remembers the selected role and team size
in this tab until completion or restart when session storage is available.

For terminal and agent use, see [search the showcase](checks.md#search-the-showcase).

## Paired choices and quick launch

Use `ActionKeys` for one decision with stable numbered choices. Use `ActionMatrix` when the intersection
of a row and a column has its own state. The components take controlled IDs. The keys show the
selected option and keep extra choices in a menu. Arrows skip disabled keys. A grid cell can receive
focus to explain why it is unavailable. Space selects, Enter can explicitly activate a cell.
Give each axis unique stable IDs, every cell a readable label, and each shortcut a distinct digit from 1 to 9.

Use the `ActionLauncher` assembly to combine them. In showcase scenario `case-121`, choose the Library
preset and check the target before running the build. The host owns filtering, the current pair, history,
and permission checks. Revalidate the pair and permissions in the execution handler. When a saved
target disappears, leave activation unavailable until the person picks another one.

```tsx
import { useState } from 'react'
import { ActionLauncher } from '@acaprino/sigrid/assemblies'
import { Button, Text } from '@acaprino/sigrid/primitives'

export function PickBuild() {
  const [query, search] = useState('')
  const [value, choose] = useState({ row: 'Editor', column: 'Test' })
  const [result, record] = useState('')
  const rows = ['Editor', 'Viewer'].filter(id => id.toLowerCase().includes(query.toLowerCase()))
    .map(id => ({ id, label: id }))
  const columns = ['Test', 'Build'].map((id, i) => ({ id, label: id, digit: i + 1 }))
  const ready = rows.some(item => item.id === value.row)
  const run = () => { if (ready) record(value.column + ' ' + value.row) }
  return <ActionLauncher aria-label="Build" rowLabel="Project" columnLabel="Task"
    rows={rows} columns={columns} cell={() => ({ label: 'Ready' })} value={value}
    onValueChange={choose} query={query} onQueryChange={search} empty="No project"
    onActivate={run} preview={<Text>{result}</Text>}
    primary={<Button onClick={run} disabled={!ready}>Run</Button>} />
}
```

With focus in search, Up and Down move between rows. Left and Right change column when the field is empty.
Alt plus a digit selects a column. Hold Alt for 240 ms to inspect Matrix and release to return.
Use `peekKey="Shift"` or `peekKey={false}` where the platform reserves Alt.
Ctrl+M toggles the persistent view. The visible switch works on touch.
Enter invokes `onActivate(pair, false)` from search. Shift+Enter requests the alternate action.
An app can supply up to three `presets` on F2–F4. Recall updates the choice and preview only.

Pass scoped `commands` for Ctrl+K inside the launcher. In either the launcher or `CommandPalette`,
`renderPreview(command, path)` follows the highlighted result, including ancestors of deep matches.
Keep that preview read-only. Place focusable secondary buttons in `renderActions(command, close, path)`.
Use Tab to reach them, call `close()` after accepting an action, and keep the primary command separate.
An empty search result clears both regions. Pending commands suspend secondary actions.

## Browsing media

Use `Grid min="xs" maxColumns={3}` for 8rem tracks and up to three columns. Use `Picture fit="contain"`
to keep an illustration whole, or `focus={[40, 25]}` to crop around a point measured in percentages.
A `MediaCard` uses one destination or action for the whole cover. Give a cover a stable id in a `MediaGrid`.
For filters, keep the `ChipStrip` in place. Derive the grid and the `Lightbox` images from the same
filtered collection. Look up the selected id in that collection before opening the photo. The third
photo in the full gallery can be the first after filtering. See [the gallery example](../showcase/demos/media.tsx).
Keep the opener mounted when a `Lightbox` takes focus. The same collection accepts `grid`, `list`, `mosaic`
and `masonry`. A `MediaShelf` takes children in reading order and offers buttons alongside horizontal scrolling.
For separate controls over a picture or a live feed, put them in the `tools` and children of `MediaStage`.
The app supplies any map, camera feed and permission handling. Use `Button glass` over the media.
For small tiles, three across a phone, put the words under the picture with `MediaCard captionAt="below"`, in a
`Cluster wrap={false}` of `Cell grow`. `done` marks the ones already dealt with, with a word for screen readers.

### A screen about one pictured thing

When a screen is about one thing a person knows by sight (the next meal, today's booking, the record that is
playing), open it with a `MediaHero`: the picture edge to edge, the name over its foot, the one thing to do, and the
rest of the screen as its `children`, on a sheet that rises over the picture.

1. Put it in the content of the `AppShell`, outside `Page`. Its `children` are a `Page`, so margins line up.
2. Give `actions` one solid button and at most one `outline glass="dark"`. That button is the screen's own (R3), so
   the bar's action is `quiet` in every place: `BottomTabs action={{ …, emphasis: 'quiet' }}`.
3. Plan for no picture. Pass `pending` while one is being made and nothing when there is none: the name then takes its
   place, on the primary colour. The height is the same in every state, so nothing below moves (R14).
4. Say where a generated or licensed picture comes from in `credit`.
5. After the action, keep the same thing in the hero with its Undo in the button's place. Move on when the person
   does, or when the next thing is due.

A live view of the thing (a model to turn, a map) goes in `media`, over the picture, which holds the place until the
view is ready. See the `media-hero` example in the showcase.

## Importing studies

In the showcase, open **UX flow gallery → Import a flow**. Use a source URL from `stringers.io` or
the [Stringers repository](https://github.com/komako-workshop/stringers).
[ScreensDesign](component-provenance.md#screensdesign-research) is a reference for research only.
Paste a screen table from FLOW.md or one
`Title | Detail` per line. Select the table, review each model and leave unknown screens as notes.
Each option uses its own line. A plan uses `Name | Terms | Action`. Append milestones such as
`| Today · free | Day 7 · first charge` to show a timeline for just that plan. Write `{{1}}` in a later model's
description to reuse the first answer. A table's Options column accepts line breaks written as `<br>`.
Choices stay in this tab across reloads. The study definition is stored locally. Purchase and permission
prompts demonstrate a flow and do not call a payment or permission service.

**Stringers styles** accepts a style id or DESIGN.md. Family, material and typeface filters narrow the
index. Only recognised fields are mapped to Sigrid settings. The companion scheme uses the same seed.
The thumbnails and filters of untagged built-in examples use the screen kind and base theme as estimates.
Choose the actual layout and assets separately.

## Build a document workspace

Start with [Document desk](../agents/examples/document-desk.tsx) in Sigrid Canvas. Its five tabs hold local passage
search, field verification, revision decisions, plain-text masking and a chat with an assistant. Each task stays in a
reading column.
Keep drafts, selections and review decisions in the parent so switching tabs preserves work until the app closes.
Keep the source IDs stable between the selection, the answer and its numbered references.
See [AI tools and document review](ai-documents.md) for provider wiring, cancellation and safe offsets.

## Start from the one frame

Use `AppShell` for explicit regions or [`ThemeShell`](#app-frames-themeshell) to lay the app out from a named frame.
Keep one page heading. If a parent already supplies the page title, use `level={2}` on `PageHead` or
`headingLevel={2}` on `NavPages`, `ArticleHeader`, `CoverLayout` or `AuthForm` for a nested title.
Check both widths, since a mobile header can replace a desktop toolbar.

| Region | Put there | Leave out when |
|---|---|---|
| `titleBar` | The name of the place, the toolbar, the window's buttons | Never: it is where the user finds where they are |
| `status` | The last result, one line | The app has notices for it (`Toasts`) |
| `sidebar` | The places of the app, as rows with an icon | The app has one place, or three or four views (use tabs in the bar) |
| content | What the app is for | Never |
| `inspector` | The details or the form of the one thing selected | Nothing is ever selected |
| `actions` | What can be done to the content, the main action last | The actions fit in the toolbar |
| `footer` | The state of the service, counts, the keys that work now | There is nothing to say |
| `bottomBar` | Primary destinations in `BottomTabs` on a narrow frame | Another region already provides navigation |

Recommended:

- Let the frame measure itself. Its steps (inspector docked from 1000px, sidebar whole from 850px, a rail from 620px,
  a drawer under it) follow the window, so a window half-snapped on a wide screen is laid out as a narrow one. Pass
  `steps` only when a region of the app has another width.
- Let it take its height too: it is as tall as what is seen (the browser's bars, the keyboard, a rotation:
  `--app-height`), never taller than the box it is put in, and where it is the whole screen it keeps clear of the
  notch and the gesture bar. No `h-dvh`, `h-screen` or `100vh` around it.
- Keep every control that is on every page in one place: the tools of the bar, the bar at the foot, a switch. A tool
  that a view lacks keeps its place, empty (`ToolbarButton absent`); what changes length sits next to a
  `ToolbarSpacer`. A two-state switch stays where it is in both states.
- Keep at most one solid primary action in each region (R3). If the page needs one, place it last in
  the action bar or toolbar, before the window buttons. A central `BottomTabs` action takes that place, unless its
  `emphasis` is `quiet` because the screens have a solid action of their own.
  A dialog is a separate region. Menus have no solid primary.
- Show the button that opens the sidebar only where the sidebar is a drawer (`useAppShell().sidebar === 'drawer'`).

## The shared controls stay where they are (R14)

A control every page of an app shares never moves from one page to the next: an ADHD eye that has to look for it
again is distracted, and frustrated. The owner's rule of 2026-11-23, above all on a phone.

- The title bar, the views (tabs in the bar, under it or at the foot), the sidebar, the footer and the bottom bar are
  the same on every page: the same parts, in the same order, in the same place. Build them once, outside the pages.
- A shared control that does nothing on one page stays, disabled; it is not taken away, and nothing slides into its
  place.
- The primary action is always in the same place: the end of the action bar, or the end of the toolbar, on every
  page that has one.
- A page's own tools go in its own regions (the content, a `Panel`'s header and tools, the inspector), never between
  the shared controls.
- On a phone the bar at the head and the views at the foot are there on every page, in the same order; a page does
  not hide them, and a sheet opens over them, not in their place.

## The screen before its data (R15)

A program on a computer or a phone answers a tap on a place in the same frame: the next screen is there at once,
with its name, its tools and its regions, and only the values it is waiting for fill in after. A page of the web
answers with an empty frame, a spinner or a screen that builds itself piece by piece, and an ADHD eye reads that as
something gone wrong. The owner's rule of 2026-12-17: every app of the toolkit changes place as a program does.

- **Hold the screens in `Places`** (`@acaprino/sigrid/layout`), inside the frame: `<Places current={place}
  screens={screens} />`. A place already seen comes back as it was left (its data, its scroll, its selection, what
  was typed); a place not yet seen is prepared out of sight after the first screen is drawn, so its first visit is
  as quick as the others. Out of sight a place renders last and its effects are at rest (React's `<Activity>`).
  `prepare` limits what is prepared before its first visit, for a place that weighs.
- **Import every screen.** A screen loaded with `React.lazy` comes after the tap: in a native app there is no network
  to spare, and the chunk is only a blank frame. Keep `lazy` for a heavy part that opens on demand inside a screen (an
  editor), with an exception that says why.
- **Draw the structure first, then the values.** A screen draws its head (`PageHead`), its toolbar and its regions on
  the first frame, from what it already knows. Where a value has not arrived, the region holds a `Loading` of still
  `Skeleton` shapes laid out as the content will be, of the same size, so nothing moves when the data land. A screen
  never answers a pending load with `null`, a spinner alone or an empty `Loading`.
- **Keep what was there.** A refresh keeps the old values in sight until the new ones come, and a place that comes back
  shows what it showed. `Loading` waits 300ms before it shows its shapes, so data that come at once never flash a
  skeleton.
- **Change place inside the app.** A place is an address after the `#` (or a route the app holds), never a new
  document: a reload draws the whole window again.
- **In a window of its own** (Tauri, the desktop shell) the same holds, and shows more: there is no network between
  two places, so nothing excuses a blank frame. `AppWindow` of `@acaprino/sigrid/shell` takes `Places` as its
  children, with the view as `current`. A change of place never sends the WebView to another document. What a screen
  asks of the native side (an `invoke`, a file, a query) is a value it waits for: its region holds the `Loading`, and
  the app keeps the answer outside the screen (its store or cache), so that coming back asks nothing again.

`sigrid-check` reports a lazy screen and a component that waits with nothing or a spinner (`screen-first`).
`sigrid-look` presses the other places of the navigation and measures each change: an empty first frame or a new
document (`place-blank`), a heading later than 100ms (`place-late`), a shift when the data land (`place-shift`) and
a place seen before that is built again or loses its scroll (`place-kept`). See [the checks](checks.md#the-page-as-drawn).

## The frame holds still, the content changes

This is R14 inside one screen, not a rule of its own: what R14 says of the shared controls from one page to the
next holds for everything that is not content while the content of a page changes. With the return anchor of the
first ADHD-first flow principle it has one reason: a person who looks away, or whose attention drops for a second,
finds their place again by what did not move. So on every screen, decide first what stands still, and let only the
content change inside it.

- **A fixed frame.** The head of the screen (its name, its tools, what filters it) and the bar at the foot are the
  frame: they are there before, during and after every change of the content: a filter, a sort, a search, a scroll,
  a row that leaves. The content scrolls and changes between them; they never scroll away, and they keep their height.
  A head that turns compact as the content scrolls (`PageHead collapse`) or shows a strip of figures under it
  (`PageHead stickyBar`) keeps the room of its open form: what it draws beyond that room lies over the top of the
  content, so nothing under a finger or the pointer moves while the content scrolls.
- **Anchors that never move.** Inside the content, the same thing is at the same place on every item: the control at
  the start of a row, its menu at the end, the columns of its second line, the heading over each group. The eye
  learns the places once. An anchor that is there on one row and not on the next, or that moves with the length of a
  title, is not an anchor.
- **The content changes in place.** A filter, a sort or a search changes which rows are there, and nothing else:
  not the height of the head, not the place of the first row, not the tools. What opens takes room that is already
  there and is the same size as what it replaces: the search of a phone's screen opens in the row of the chips
  (`PageHead search`, `searching`), which keeps the height of the taller of the two; a tool a view lacks keeps its
  slot, empty (`ToolbarButton absent`).
- **Something always says where you are.** While the content scrolls, one line stays that names the part in sight
  (`ItemGroup sticky`, the title of a `PageHead`, `OnThisPage` for reading). After an interruption the answer to
  «where was I» is on the screen, not in memory.
- **The screen answers what the hand did.** A change the person caused is seen where they caused it, at once: the
  pressed tool stays pressed while its field is open, the row that was ticked leaves from its own place and Undo
  counts it, the heading that reaches the top changes as it takes hold. Where a scroll comes to rest near the start
  of a group it settles on it, like a magnet, so the top of the list is always a whole heading and never half a
  row (`ItemGroup settle`, with a finger). Far from one it rests where the finger left it. Keep feedback local to the gesture. When the data changes
  independently, show the update where the person is following it, such as a save status or progress value.
- **What leaves the frame fades, it is not cut.** Content that goes under a floating bar fades out before it reaches
  it, so the bar never has half a row behind it and the edge of the frame reads as an edge. The frame does it for a
  `PillBar` in `AppShell bottomBar`.

To check it, change the content five ways (filter, sort, search, scroll, complete a row) and watch the frame: if
anything outside the rows moved, resized or disappeared, that is the defect, whatever the rows look like.
`agents/examples/errands.tsx` is the worked example; its browser test measures the head, the tools, the tabs and the
first heading before and after each change and asks that they are equal.

## Keep a reference across views

Choose the content people will follow through a change. If they compare the same items in two layouts, derive
both from the same ordered collection. If the task calls for a different order, carry the selected item's name
into the new view. When a record changes state, keep its identifying fields together in the same reading order.
Pocket Ledger does this from bill review through receipt. See the [example app](../agents/examples/wallet.tsx).

Keep the current destination and keyboard focus separate. For example, a person reading Today may
have tabbed to Inbox without opening it. When a sidebar becomes bottom tabs, Today stays selected and
Inbox keeps focus. If a drawer replaces the sidebar, put focus on its opener and leave it closed.
Resizing while the person types in the page should leave the caret in the field.

## Direct manipulation

Start with the task and check the installed props. Keep the alternative to dragging available.
For other choices see [Choose the control by the need](screen-rules.md#choose-the-control-by-the-need).
The [motion guide](motion.md#transitions-by-component) describes the optional feedback.

| Task | Part | Check |
|---|---|---|
| Select several rows | [`DataTable` with `selection.onRangeChange`](reference.md#selecting-a-range-of-rows) | Reverse the drag over an earlier selection, cancel with Escape and repeat using Shift and the arrow keys. |
| Read a value under a fingertip | [`Slider valueBubble`](reference.md#cover-type-and-instruments) | The readout and accessible value use the same units. Keep the current value visible beside the label when it matters after release. |
| Set a small quantity | `NumberField` | Give the real `min` and `max` and name it with a `FormField` or `FieldRow`. Hold a button, type a number out of range and leave the field. Use `Slider` for a wide range where the exact figure matters less. |
| Refer to a result while using the workspace | [`MultiPane` with a `bottomSheet` column](#a-pane-over-the-workspace) | Select an item and reduce the panel to its title. The workspace remains usable. |
| Narrow a gallery | [`ChipStrip` and `MediaGrid`](#browsing-media) | Open a filtered photo, advance to the next one and close it. Check the focus returns to the opener. |
| Refresh a list | [`ScrollArea onRefresh`](mobile.md#the-toolkit-does-it) | Offer a refresh button as well. Keep the data and filter in place on failure and allow a retry. |

## Show what opens

Give an actionable `Card` a title and an `href` or `onClick`. The built-in chevron points to the
reading end and the whole card responds to the title's action. A summary can have the same surface
without that cue. An expandable card has its own turning chevron.

In an `ItemList`, use `ItemRow plain` for information and keep any independent actions in `actions`.
Use an ordinary row with `href` or `onClick` to open a detail. Keep `end` for facts such as a count
or label. The row supplies the directional cue itself. A separate `control` such as a checkbox keeps
its own target. Remove any chevron previously supplied in `end`, especially inside a custom group.

## Two forms of the frame: lines, or a sheet

The frame has two forms with the same regions and the same steps; `frame` chooses one.

- `line`, the default: one surface, the page, with a line between the regions.
- `sheet`, Xiox's frame: the title bar and the sidebar sit on the window's ground, with no line and no fill of their
  own; the work area (status, content, inspector, actions, footer) is one sheet of the page's surface, with a line at
  its top and, where a sidebar lies beside it, at its start, with the large corner there. The ground is the sidebar's
  surface, so a light sidebar and the ground are one; a theme whose sidebar has colours of its own (a dark or solid
  column) keeps its column, and the ground is the lanes' surface. Where the sidebar is a drawer, or there is none, the
  sheet has no corner. Under a theme with `material: 'glass'` the ground lets the window's
  own material through, and the sheet stays opaque unless the palette states its glass (`Surfaces.glass`,
  `docs/component-inventory.md`).

Recommended for the sheet, as Xiox does it: the views as tabs in the bar, «Commands» with its shortcut before the
window's buttons (`ToolbarButton variant="outline"` with `shortcut="Ctrl K"`), the status row at the head of the
sheet, the content as a `Panel`, the actions at its foot, and the keys that work now in the footer (`KeyHints`, read from
the registry of commands, with `{ keys: 'F6', label: … }` for the frame's own move between regions). The gallery
shows it: view Examples, section «Xiox».

A `Panel` lays out a region inside: a header with the title, a line that says how much is there and the tools of the
whole panel at its end (a filter); a row of tools under it (a search); a body that alone scrolls; a foot that stays in
sight, with a line above it. It paints nothing: it lies on the surface of the region that holds it.

## The sheet with one top row, and document tabs

For an app whose person keeps several things open (notes, files, documents) the sheet frame has a second top, chosen
with `top="unified"`. There is no separate title bar: one row, flush above the sheet, is the window's title bar, and
the open things are tabs that rise from the sheet's top line as one piece with it. The gallery shows it: view
Practices, «Layout patterns», the «Documents» pattern; view Examples, section «Notes», a whole app in its four hosts;
view Components, section «DocumentTabs». The [Notes example](../agents/examples/notes.tsx) shows the unified top row.

- The row is shared. At its start, over the sidebar and as wide as it, stand the button that shrinks and widens the
  sidebar, a hairline and the app (`sidebarHead`, a `ToolbarBrand`). After it come the open things (`tabs`, a
  `DocumentTabs`, or the `status` when there are none), room that moves the window, the app's tools (`topActions`, a `Toolbar`) and the window's buttons
  (`windowControls`), at the end of the row and flush with its corner. `titleBar` is not drawn: with `top="unified"` the
  row is the bar. In a window of its own pass `dragProps` too, as for `TitleBar`; on the web pass neither.
- The frame owns the sidebar's button and its form. The app keeps the state (`sidebarCollapsed`,
  `onSidebarCollapsedChange`) and passes the `Sidebar` as it is: inside this row the sidebar draws no button or head of
  its own and follows the frame. The button is always in the same place, in the column and on the rail (R14); where
  the width forces the rail (620px to 850px) it stays there, disabled, and on the rail the app's name is not drawn.
- A sidebar the user widens only for a moment (`Sidebar collapseOnBlur`, `ThemeShell sidebarCollapseOnBlur`) shrinks
  back to its rail by itself when the focus or a press goes outside it; a menu it opened, and the frame's button over
  it, count as inside. It asks through the same `onCollapsedChange` (or `onSidebarCollapsedChange` in this row). Off by
  default: a sidebar the user widened stays wide.
- `top="unified"` takes effect only with `frame="sheet"`. With `frame="line"` the frame draws the ordinary bar and
  ignores `windowControls`, `dragProps`, `topActions` and `sidebarHead`: do not pair them. The row is for an app with
  a sidebar, which it shares the row with; an app without one keeps the ordinary
  bar with its `ToolbarBrand`.
- Short of room (a narrow window, large text) the row gives way in one order: the tabs scroll or the status is cut, then
  the words of the tools beside their icons go, then the tools move into the menu of their `Toolbar`. The window's
  buttons never leave the window. Only `ToolbarButton`s and `ToolbarTab`s that open nothing move into that menu, in a
  `ToolbarGroup` too: another control, or a button that opens its own menu, stays in the row, so keep those few.
- The row is the first stop of F6, above the layers of what opens, so the window stays movable and closable while a
  dialog is open.

`DocumentTabs` is the strip of open documents, with a `DocumentTab` for each (a title, an `Icon`, a `color` as the
8px dot of R10). Its `value` is the tab shown (`null` when none is), `onValueChange` chooses another, `onAdd` is the
`+` after the strip (without it there is none) and a tab with `onClose` has its cross. The app keeps the list, and
removes the tab and chooses the one shown next when `onClose` is called; the focus goes to the tab beside it, or to
the `+` when none is left. A tab closes with its cross, a middle press or Delete, and a tab that must stay open is
`closable={false}`.

- Where the row of tabs is longer than its room, it scrolls and its arrow forward appears at the end. After the tabs
  stand, always in this order and never moving: the arrow (disabled while nothing overflows), a hairline and the `+`.
  The same arrows are `TabsList overflow="buttons"` of the plain `Tabs`.
  Use `DocumentTabs overflow="shade"` for scrollable tabs with edge fades and no permanent arrow buttons.
- Inside `top="unified"` the tab shown is cut from the sheet below it, with its top corners rounded and two small
  curves into the sheet's top line; the other tabs are quiet text on the ground. Anywhere else the strip takes the
  tint of a selection, as `Tabs`; `appearance` chooses either by hand.
- A strip can stand under what it opens instead: the open drafts at the foot of a mail window, whose chosen tab opens a
  panel above the strip. Pass `appearance="attached"` and `edge="top"`: the chosen tab hangs from the panel as one piece
  with it, with its bottom corners rounded, two small curves into the panel's bottom line and its bar inside its foot.
  The app draws the panel, with its bottom edge on the strip's top edge. `surface="raised"` cuts the tab from a panel
  that floats (`paper` is a sheet's). `flush` names the tab that drops straight into the panel's side, with no curve
  there: `first` where the strip starts at the panel's start edge, `chosen` where the panel follows its tab (the app
  then squares the panel's corner over the tab), `none` otherwise. Leave `2 × --radius-lg` between the panel's start
  and a tab that is not flush with it, the room of the two curves.
- The chosen tab pressed again (a click, Enter or Space) is heard with `onReselect`: where a tab opens and closes what
  it shows, the app sets `value` to `null` and the panel goes away, with the tabs still in their places. Such a tab says
  whether its panel is open (`aria-expanded`, passed to the `DocumentTab` with any other attribute of the tab), and the
  strip takes `activation="manual"` so the arrows move without opening a panel at each step. `ids` names the tabs and
  their panels, as in `Tabs`.
- A state of a document is a dot after its title (`tone`: `accent` for changes not saved yet, `danger` for a save that
  failed), and what the tab shows says it in words too (R2). A tab that cannot close for now (it is being saved) keeps
  its cross, disabled (`closeDisabled`): nothing moves (R14). The `+` shows the key that does the same in its tip
  (`addShortcut`).
- The words of the strip («Open tabs», «New tab», «Close Trip», the arrows) are `useWords().documentTabs`, in the
  language the app chose with `WordsProvider` (English or Italian).
- Written from the right, an app sets `<html dir="rtl">` (with its `lang`) and nothing else: `AppShell` gives the
  page's direction to every Ark-based part it holds (the strip, the tabs, menus, selects and what opens over the
  frame), and follows it while the app is open. The strip then mirrors with the row: from the sheet's start edge its
  tabs, the arrow, the hairline and the `+`, and the arrow forward steps toward the left. The notices (`Toasts`) and
  the `CommandPalette` an app puts beside its `AppShell` follow the page by themselves. Any other part outside an
  `AppShell`, or a subtree written the other way from its page (whose element carries that `dir` too), takes its
  direction from a `DirectionProvider` (`@acaprino/sigrid`). A `DirectionProvider` without `dir` (the one `AppShell`
  mounts, and those of the notices and the palette) follows the nearest one above that has a `dir`, else the page: so
  `<DirectionProvider dir="rtl">` around an `AppShell` turns the whole frame.

A phone has no room for a sidebar beside the row, and a drawer for four places is one tap more than tabs at the foot.
So the recommended form, for two to five places, has no drawer:

- Pass the `sidebar` only where the frame is wide, and the places as `BottomTabs` in `bottomBar` (a `BottomTab`
  each: the icon over the word) where it is narrow. Never both: one place for the places on one screen.
- Under 620px the open things then take the whole row, with no sidebar button; the sheet reaches the window's edge,
  joined to the tab shown, and the strip keeps its `+` and its arrow.
- An app of six places or more keeps the drawer: it passes `sidebar` at every width and `onSidebarOpen`, and the row
  starts with the button that opens it, then the strip; it has no `bottomBar` then.
- With a finger the tabs, the crosses and the `+` are pressed on 44px, by themselves.

For the sidebar outside this row, `Sidebar toggle="head-start"` is the same arrangement made by the sidebar itself:
the button first, at a start offset that is the same in the column and on the rail, then a hairline and the header.

## Picking a frame (`FrameShell`)

Pass a preset id to `FrameShell` from `@acaprino/sigrid/layout`. The app holds `place` and supplies the same
`places` and `onPlaceChange` for every frame. Changing the frame keeps the route intact. Try these in Layouts → FrameShell.

| Frame | When it fits | Wide navigation and commands |
|---|---|---|
| `workbench` | A collection of documents and a live result | Full-height rail and collection, open documents in the title bar and a footer across the window |
| `canvas` | Artwork, maps or a board that needs the full width | `NavDock` at the foot and one `AppMenu` for the supplied `menus` |
| `studio` | A workspace where the user stays in one section for a while | `PlaceSwitcher` beside the brand, inset `search` when supplied and a status row |
| `sections` | Queues with short descriptions or counts | `NavStrip` below the title bar and a page-width column |

Use `extendFrame` from `@acaprino/sigrid` to combine these choices. For instance, keep the section strip and put
the application commands behind one button. The same array of `MenubarMenu` groups also works with `top: 'menu'`.

```tsx
<FrameShell
  frame={extendFrame('sections', { top: 'app-menu' })}
  brand="Studio" menus={menus} menusLabel="Studio commands"
  places={places} place={place} onPlaceChange={setPlace}
>
  {page}
</FrameShell>
```

For a custom `AppShell`, pass `places`, `value`, `onValueChange` and an `aria-label` directly to `NavDock`,
`NavStrip` or `PlaceSwitcher`. Use `onReselect` to handle another press on the active place. Set
`scrollTopOnReselect={false}` to keep its scroll position. In a dock or strip, Tab enters on the current
place. Arrows explore other places without changing the route. Enter or Space chooses the focused place.
When the route changes outside a strip, the new place scrolls into view without moving the page.

## App frames (`ThemeShell`)

The frame is a part of the app, like any other component: the app chooses it for what it does, and keeps it under
every theme. A theme carries no frame, so switching theme changes the look and never the structure. A `FrameDef`
(`shell`, `top`, `nav`, `statusBar`, `ground`, `measure`, `bar`, `searchBar`, `window`, `foot`) names the structure, and
`ThemeShell` (`@acaprino/sigrid/layout`, also exported as `FrameShell`) composes `AppShell`, `TitleBar`, `Toolbar`,
`ToolbarTabs`, `Sidebar`, `Rail`, `Drawer`, `DrawerButton`, `BottomTabs` and `PageHead` from it without redrawing any
part. The named frames (`FRAME_PRESETS` from `@acaprino/sigrid`) are a starting point, and `extendFrame(base, overrides)`
changes any field. The showcase's example apps use these (Atlante composes `AppShell` directly):

| Example / test app | Frame | `shell` | `top` | `nav` | `statusBar` | `ground` | `measure` |
|---|---|---|---|---|---|---|---|
| Daodan Studio | `suite` | `sheet` | `bar` | `tabs` | `true` | `paper` | `full` |
| Relay HUD | `hud` | `line` | `bar` | `rail` | `true` | `paper` | `full` |
| Margin Workstation | `workstation`, square window | `sheet` | `menu` | `tabs` | `true` | `paper` | `full` |
| Phazly | `feed` | `line` | `none` | `sidebar` | `false` | `paper` | `full` |
| Ritmo | `feed` with page measure | `line` | `none` | `sidebar` | `false` | `paper` | `page` |
| Venti Workspace / Specimen / Front Desk | `workspace` | `line` | `menu` | `sidebar` | `false` | `paper` | `full` |
| Brera Console | `suite` on lines, tall bar, inset search | `line` | `bar` | `tabs` | `true` | `paper` | `full` |
| [Distinta](../showcase/velina-demo.tsx) | `suite` on lines with a centred register | `line` | `bar` | `tabs` | `false` | `paper` | `page` |
| [Relay](../showcase/office-pro-demo.tsx) | `workbench` | `line` | `inset` | `rail-sidebar` | `false` | `paper` | `full` |
| [Faro](../showcase/lume-demo.tsx) | `suite` on lines with room tabs and icons | `line` | `bar` | `tabs` | `false` | `paper` | `page` |
| [Orbit Spaces](../showcase/theme-layout-apps.tsx) | `spaces` | `line` | `none` | `rail-sidebar` | `false` | `paper` | `full` |
| [Folio](../showcase/theme-layout-apps.tsx) | `workspace` on sheet with unified top & `DocumentTabs` | `sheet` | `unified` | `sidebar` | `false` | `paper` | `full` |
| [Atelier](../showcase/theme-layout-apps.tsx) | `canvas` + `ToolRail` | `line` | `app-menu` | `dock` | `false` | `quiet` | `full` |
| [Cut Studio](../showcase/theme-layout-apps.tsx) | `studio` + `Ribbon` | `sheet` | `bar` | `switcher` | `true` | `paper` | `full` |
| [Parcel Desk](../showcase/theme-layout-apps.tsx) | `sections` | `line` | `bar` | `strip` | `false` | `paper` | `page` |
| [Matchday](../showcase/theme-layout-apps.tsx) | `scoreboard` | `line` | `bar` | `keys` | `true` | `quiet` | `full` |
| [Almanac](../showcase/theme-layout-apps.tsx) | `reading` + `ReadingLayout` | `line` | `bar` | `sidebar` | `false` | `paper` | `prose` |
| [Triage Focus](../showcase/theme-layout-apps.tsx) | `focus` + `Page fit`, `SheetPile`, `NavPages` | `line` | `bar` | `drawer` | `false` | `paper` | `page` |
| [Archive Directory](../showcase/theme-layout-apps.tsx) | `workspace` (7 places, `inspectorAt="sidebar"`, `SelectionToolbar`) | `line` | `menu` | `sidebar` | `false` | `paper` | `full` |

The showcase shows these structures apart from the apps, with neutral content, under «Layout patterns» in the Layouts
chapter: Explorer (Atlante's four columns on `AppShell`), Suite, Workstation, Report console, Monitor (`hud`), Dashboard
(`WidgetGrid` in `workspace`), Panels (`Dock` in `workstation`), Feed, Spaces, Workbench, Canvas, Studio, Sections, Scoreboard,
Reading and Directory.

- **No hidden default.** `frame` is required: a `FrameId` or a complete `FrameDef`. No theme supplies one.
- **Status strip.** When `statusBar` is `true` on a wide frame, `status` renders in `AppShell`'s `status` region directly under the bar (omitted on narrow frames).
- **Per-place `measure` and `ground`.** `FrameDef.measure` (`'full'`, `'page'`, `'prose'`, matching `Column`) and `FrameDef.ground` (`'paper'`, `'quiet'`) are defaults; each `ThemePlace` may override them so a Kanban board or split pane stays `full` width on `paper` and `quiet` applies only to card feeds (R4).
- **Short navigation rows.** When `nav` is `'tabs'` or `'dock'` and there are more than five places, wide frames automatically fall back to `'sidebar'`.
- **Account only.** A tabbed frame with just a `sidebarFooter` keeps the work area full width. Open the drawer to reach the account. Supplying a header or secondary group enables the configured secondary sidebar.
- **Dual-pane spaces (`nav: 'rail-sidebar'`, `spaces` frame).** Pairs a persistent icon `Rail` with a docked resizable `Sidebar` beside it (`railPlaces` in the rail and `places` + `sidebarExtra` in the sidebar, or primary `places` in the rail and `sidebarExtra` groups in the sidebar; `sidebarSearch` turns on the sidebar's inset filter). At medium width (620px–850px) the secondary column folds into `Drawer` so two icon rails never stack; on narrow frames all spaces remain reachable in `Drawer`.
- **Secondary header and groups (`sidebarHeader`, `sidebarExtra`).** Rendered inside `Sidebar` when docked (a `sidebar` frame, a `rail-sidebar` frame at full width, or a tabbed one with `secondaryDock: 'sidebar'`) and reachable through the same gesture (`DrawerButton` → `Drawer`, without duplicating primary `places`, with optional controlled `drawerOpen` / `onDrawerOpenChange`) in `rail`, `tabs`, `keys`, `dock`, `strip`, `switcher`, `drawer` and narrow frames.
- **Sidebar search.** With `sidebarSearch`, `ThemeShell` keeps the query in memory when the sidebar
  becomes a rail or a drawer. The rail shows all icons. Expanding restores the filter. Dismissing the
  drawer with Escape keeps the query. Choosing a destination in the drawer or rail, or switching
  bottom tabs, clears it so the new place is visible on return. A standalone `Drawer` starts with an
  empty search each time it opens. The shell remembers the list's scroll position for this session.
- **Narrow frames (`useAppShell().sidebar === 'drawer'`).** Every frame converges to the same mobile layout (`docs/mobile.md`): `PageHead` at the top, `BottomTabs` in `bottomBar` up to five places, or `Drawer` for six or more.

### Workbench

Use `workbench` when people keep documents open while moving between collections. The app owns the
places, open documents and drafts. [Relay](../showcase/office-pro-demo.tsx) keeps each draft and the
last result under the same request ID, so a filter or a change of theme leaves the editor intact.

```tsx
import { DocumentTabs, ThemeShell } from '@acaprino/sigrid/layout'

<ThemeShell frame="workbench" brand="Studio" places={places} place={place} onPlaceChange={setPlace}
  sidebarHeader={project} sidebarExtra={collection} sidebarExtraLabel="Browse files"
  tabs={<DocumentTabs value={activeId} onValueChange={openFile} overflow="shade">{tabs}</DocumentTabs>}
  tools={tools} footer={status}>
  {editor}
</ThemeShell>
```

At desktop width, the rail holds the places. The adjacent collection starts at 280px and can be
collapsed. Choosing a place brings it back. Without a collection, only the rail remains. At intermediate
widths the collection opens in a drawer. On a phone the documents stay below `PageHead` and the places
move to the usual bottom tabs or drawer. Keep essential footer actions reachable from the page too.
For a custom line frame, `AppShell top="inset"` puts the title bar beside the sidebar and the footer
across the window. Place `DocumentTabs` inside its `titleBar` to share that row. The `tabs` prop on
`AppShell` itself draws a separate row below the title bar.

## The title bar and its toolbar

- For one set of commands, put `DropdownMenuItem` children in a `ToolbarMenu`. If one action is frequent, use
  `ToolbarSplitButton` inside a `Toolbar`. Give the main button a verb such as “Export” and the disclosure a
  separate `menuLabel` such as “Other formats”. Leave enough room for both buttons or use `wrap`.
  Use `primaryDisabled` if only the default action is unavailable, `menuDisabled` for just the arrow,
  or `disabled` for the whole pair.
- Use a `ToolRail` beside the work for persistent tools. Up and Down step between tools, including
  menu buttons. Enter or Space opens a menu and Escape returns to its button.
- A `Ribbon` switches whole toolbars with tabs. Keep stable ids when renaming tabs and put shared commands
  in `end`. Left and Right change the tab. Tab moves through the shared commands into the visible toolbar.
- A `SelectionToolbar` shows the actions that apply to the current selection. Pass a localised `summary`
  or `null` to hide the bar. The clear button and Escape inside the bar call `onClear` and return focus
  to the element named by `returnFocus`. Pass the bar directly to `AppShell actions` to reclaim its
  space when the selection is empty.
- Use `Breadcrumbs` for ancestors, root first. The last entry is the current page. For the order in which the
  person visited pages, put `HistoryButtons` in the toolbar. Keep the visit index in the app so a repeated visit
  to the same folder remains a separate step. After a jump that removes the focused button, the new path
  receives focus. An app can instead move focus to the destination heading.

For example, the default export needs a selection, while a full report is always available.

```tsx
<Toolbar aria-label="Reports">
  <ToolbarSplitButton
    label="Export selection"
    menuLabel="Other reports"
    primaryDisabled={selected.length === 0}
    onClick={exportSelection}
  >
    <DropdownMenuItem onSelect={exportAll}>Export all rows</DropdownMenuItem>
  </ToolbarSplitButton>
</Toolbar>
```

- Start the bar with the app (`ToolbarBrand`): a square in the accent with the initial of its name, and the name. It
  is how a user tells one window of the suite from another at a glance. The name alone (`mark={false}`) is as good where the app has no colour of its own. A drawn logo is not needed.
- Say where the user is right after the app's name, with a chevron between them: «Daodan › Settings»
  (`ToolbarBrand page`). On a narrow bar the name gives way and the place stays.
- Order: the app and the place, then room that moves the window (`ToolbarSpacer`), then find (`ToolbarSearch`), then
  switches of the view, then actions, the solid one last.
- An action with a clear semantic icon renders as an icon with its name in a `Tooltip` and its key by default, and
  adapts automatically when the person switches `ActionDisplay` to `'both'` or `'labels'` (override a single control
  with `actionDisplay`, or pin a word with `keepWord`). An action whose icon nobody would guess keeps its word alone, or
  goes in a menu.
- Rest the search as a field (`closed="field"`) where searching is the main way in, as the magnifier where it is one
  tool among others.
- Two actions in one bar never share an icon. The magnifier is the search; the button that opens the command palette
  has another drawing (a prompt), or its word alone.
- A switch that is on (`pressed`) says so with the selection tint. Do not use the solid variant for a switch.
- At most seven items in sight. More than that, group them (`ToolbarGroup`, `ToolbarSeparator`) or move the rare ones
  to a menu.
- In a shell that draws no frame, pass `dragProps` and `WindowControls`; on the web pass neither. Nothing else changes.

## A compact bar, or the bars of a classic desktop program

The same parts give a denser, older look by a parameter, with no second set of components.

- `TitleBar size="compact"` is a thin caption (32px at normal density, in place of 48px); the toolbar inside it takes
  28px items by itself. Use it where the content needs every row: tables, logs, editors.
- For a classic desktop program, keep the compact caption for the app and the place. Put `Menubar` in `AppShell`'s
  `tabs` for menus such as File, Edit and View. Each menu accepts the regular `DropdownMenuItem`, groups and submenus.
  The bar is one Tab stop and horizontal arrows move between menus. Use `Toolbar size="sm"` for the separate row of
  frequent actions.
- The regular bar is still the recommendation for an app used with a finger, or by someone new to it: bigger targets,
  fewer things in sight. With a coarse pointer every control is pressed on 44px in both.

## Views as tabs: in the bar, under it, or at the foot

An app with a few views of the same weight (Xiox: Cleanup, Registry, Developers, Settings) shows them as words:
`ToolbarTabs`. The view the user is in has the stronger text and a short bar in the accent under it.

- In the title bar, right after the app, when the views are the app's main places and there are up to five. It is the
  form that reads as a native window: app, views, room that moves the window, commands, the window's buttons.
- Directly under the bar (`AppShell`'s `tabs`), when the bar is already full, or when the tabs are views of what the
  sidebar chose (All, Unread, Flagged) and not places of the app.
- In a bar at the foot of the window (`AppShell`'s `bottomBar`), on a narrow window or a phone, where the thumb
  reaches the foot and not the head. Up to five, the icon over the word. The places alone are `BottomTabs` with a
  `BottomTab` each, the part made for them. A bar at the foot that also holds a tool is a `Toolbar`, and the tabs in
  it are `ToolbarTabs` with `edge="top"` and `layout="stacked"`: the same tabs, drawn alike.
- Small, in the status bar (`footer`, tabs with `edge="top"` and `size="sm"`), for views that change what the content
  shows without being places of the app: the sheets of a document, the panes of a console.
- One place for the views on one screen, and not together with a sidebar that lists the same places.

## The command palette

Give the app a `CommandPalette` and open it with Ctrl+K and from a «Commands Ctrl K» button in the bar: declared in
a `CommandsProvider` (`useCommand`), the commands are listed and their keys run with no list kept by hand, and the
registry opens the palette itself (or `useCommandKey`, for a palette given its list). Put in it every place the app can go to and every action that has no button in sight, each with its own key at
the end of its row: the palette is where a user learns the keys. Group the commands («Go to», «Look») once there are
more than seven. A command that cannot run now stays in the list, dimmed, so the list does not jump.

Typing fuzzy-matches command labels, camelCase initials, `keywords` and nested pages with inline hit emphasis. Use
nested `children` pages (with an optional `placeholder`) for multi-step picks such as «Move to…» or «Change appearance»
instead of opening a second modal: the header shows clickable breadcrumb chips and `Backspace` on an empty field returns
one level. On the root page when empty, a `Recent` section surfaces recently run commands (`defaultRecent`,
`recentLimit`, `0` to disable). Navigation links set `href` for an external indicator, and async commands (returning a
Promise from `useCommand` `run`, `Command.onSelect` or `CommandPalette.onSelect`) show calm non-looping in-row progress
(«Running…» → brief check → close) and keep the palette open with an error mark if refused (`false`) or rejected. The
keyboard hints footer (`↑↓`, `↵`, `Backspace`, `Esc`) hides automatically on touch phones.

## Navigation: which form

| Form | Fits | Built with |
|---|---|---|
| Whole sidebar | Five places or more, or places with counts | `Sidebar`, `SidebarGroup`, `NavItem` |
| Rail of icons | The same places, when the content needs the width | `Rail` (standalone, always a rail), or `Sidebar collapsed`; the frame does it by itself from 620px to 850px |
| Drawer | A narrow window, a phone, or hidden desktop navigation | `Drawer` (standalone, always a drawer) with `DrawerButton always`, or `Sidebar` with `open`; the frame does it under 620px |
| Tabs: in the bar, under it, or in a status bar | Up to five views of the same weight | `ToolbarTabs` (see above) |
| Tabs at the foot | Two to five primary places on a narrow window or phone | `BottomTabs`, `BottomTab` (standalone or in `AppShell bottomBar`) |
| Document tabs | Things the person opens, closes and moves between (notes, files, pages) | `DocumentTabs`, in the unified sheet row or the [Workbench](#workbench) title bar |

Recommended: every row has an icon (R6) so the rail needs no second design; the rows used most are the first group; a
count is a pill at the end of the row (R5).

### A collection on a narrow rail

Leave frequent places in their own rows. For a collection whose items would all use the same icon,
set `rail="menu"` on a named `SidebarGroup`. Its folder opens a searchable list, with the current row
in view. Type to filter, use the arrows to move, Enter to visit and Escape to return to the folder.
The collection filter lasts for that opening. With `search="adaptive"` on `Sidebar` or
`sidebarSearch="adaptive"` on `FrameShell`, a separate search button on the rail uses the column's
saved query across groups. The boolean search option keeps the column-only control.

```tsx
const spaces = (
  <WorkspaceSwitcher aria-label="Workspace" workspaces={workspaces}
    value={workspace} onValueChange={setWorkspace} />
)
return (
  <Sidebar aria-label="Library" search="adaptive" header={spaces} railHeader={spaces}
    collapsed={collapsed} onCollapsedChange={setCollapsed} open={open} onOpenChange={setOpen}>
    <SidebarGroup>
      <NavItem railIndicator icon={<Icon name="inbox" />} current={page === 'inbox'}
        end={<Count value={unread} label="unread" />} onClick={() => visit('inbox')}>Inbox</NavItem>
    </SidebarGroup>
    <SidebarGroup label="Reports" icon={<Icon name="folder" />} collapsible rail="menu">
      {reports.map(report => (
        <NavItem key={report.id} icon={<Icon name="file" />} current={page === report.id}
          onClick={() => visit(report.id)}>{report.title}</NavItem>
      ))}
    </SidebarGroup>
  </Sidebar>
)
```

A rail menu names the active row by default. Set `currentLabel={false}` to omit the name, or
`currentLabel` on an ordinary collapsible group to opt in. Pass a string for custom row wrappers.
For nested places pass the child rows to `NavItem.items` along with `expanded` and `onExpandedChange`.
Search can then find children of a closed folder. Clearing the query restores its state, and visiting
a result opens its ancestors. Opt in with `NavItem railIndicator` or `railIndicator: true` on a
`ThemeShell` place to keep a visible `Count` as a dot with an accessible description and hint.
Supply a named button in `SidebarRow.rail` for a task that must
remain available above the account, such as opening drafts.

Keep workspace selection and drafts above the navigation. The same controlled `WorkspaceSwitcher`
can sit in a drawer header or toolbar. Key drafts by workspace and document so that opening a different
space or switching the inspector between docked and overlay modes preserves edits.
See the [report example](../showcase/demos/layouts.tsx).

### Summaries and secondary actions

Choose each behaviour separately where it saves a visit or makes a row easier to scan.
Keep the primary action, required fields, prices, consequences, permissions, errors and recovery in view. Keep at most five main choices per settings group (R13).

| Need | Opt in at the point of use |
| --- | --- |
| Show the current choice on a folded row | Give `Disclosure`, `ToolCall` or `ToolCallCard` a `summary` and `summaryWhen="closed"`. Use `"always"` to keep it visible when open. A labelled `FieldGroup collapsible` or `ItemGroup collapsible` shows its optional `summary` only when closed. Derive it from current values. |
| Keep a short explanation beside its subject | Add `details` to `SettingRow`, `Note`, `Empty`, `SaveStatus`, `Panel` or `Inspector`. It takes a plain text `label`, `children` and the optional `Disclosure` settings. Its summary is closed-only by default. Keep the switch, retry button or next step outside it. |
| Fit a narrow pane without duplicating controls | Set `collapseBelow` on `Disclosure`, a collapsible `FieldGroup` or `details`. At or above that many CSS pixels of its own width the panel stays inline. Pick a threshold by measuring the content. Use this only where the inline view still fits the choice budget. |
| Keep quick filters together | Supply `FilterBar.quickSummary`. Below 40rem of bar width the summary opens the controls. Search, rules and clearing the filters stay available. |

```tsx
<SettingRow label="Daily digest" control={<Switch aria-label="Daily digest" checked={enabled} onCheckedChange={setEnabled} />}
  details={{
    label: 'Delivery time',
    summary: time,
    collapseBelow: 460,
    children: <FormField label="Local time"><Input type="time" value={time} onChange={event => setTime(event.target.value)} /></FormField>,
  }}
/>
```

The same controls stay mounted across widths. Resizing preserves a focused editor and the reader's
narrow open state. `onOpenChange` reports a user toggle. Supply `open` for app control or `defaultOpen`
for initial state. `Disclosure revealErrors` opens for an invalid `FieldRow` or `FormField` and prevents
folding during correction. Collapsible field groups and `details` include this protection. Limit nesting
to two levels. Use a single disclosure for related controls.

Use `contextualActions` only for secondary commands such as pin or copy. Apply it on `NavItem`,
`SidebarGroup`, `ItemRow`, `ItemGroup`, `Panel`, `NavPages` alongside Back, `FilterBar`, `Message`,
`CodeBox`, `BoardCard`, `Dictation`, `Schedule` or an individual board column. It affects custom
`actions`. Built-in controls stay available. In a `DataTable`, opt in on a `DataColumn` containing
only secondary buttons. The first tree column keeps its label and expander visible. For a page toolbar,
use its priority and overflow controls.

Reserve the targets in the layout. With a fine pointer and hover, the row or heading reveals its
commands on hover or keyboard focus. Open menus, pressed toggles, busy controls and solid primary
or destructive buttons keep their slot visible. Touch, mixed input and forced colours show all
commands at rest. Test Tab, Escape, touch and long translated labels in both directions.

Ashfall and Office Pro opt navigation, list and board rows into contextual actions. Set `contextualActions={false}`
on a row whose commands must always be visible. Meridian and Office Pro show supplied disclosure and tool summaries
only while folded. Use `summaryWhen="always"` for a summary that should stay visible.
[Theme defaults](reference.md#row-actions-and-summaries) apply only to the hosts listed there.
The `details` slot shows its summary only while closed unless overridden. The app chooses which
fields to fold and supplies the content, threshold and validation rules.

## Five screens to start from

**List and detail.** For things to read and act on: mail, tasks, files. The sidebar says where, the content is the
list (`ItemList`, `ItemRow`: a title, a line under it, a fact at the end, a dot for unread), the inspector shows the
one selected. The row chosen has the selection tint (R1). Under 1000px the inspector
covers the end of the list and the list stays usable beside it: choosing another row does not close the inspector
(a press outside it never does, unlike a sheet), it shows the new one, and the focus stays in the list. Its button and
Escape with the focus in it close it (a swipe towards its edge too, under 1000px), and the focus goes back to where
it last was outside it. Escape with the focus in the list or in the search field is theirs, or the app's: to close
the details with Escape from anywhere, the app declares a command on Escape (`useCommand`, `when` the details are
open). In the inspector, Escape on a field that holds text, or with a list open, stays there.
Where the thing chosen is the work itself and not its details (a message to read, a file to edit), it needs the
width the inspector does not have: the content is two panes, `ContentSplit`, the list a column of a fixed width and
the thing chosen in the room that is left. The split measures itself as the frame does and, where the two do not fit,
shows one at a time (`show`). The app puts a way back to the list in the bar. With `SplitPane` the person can move
the divider between the two panes using the pointer or the arrow keys. The app can keep the width itself or
supply a `storageKey`. The inspector stays for the details.

For an editor above its output use `SplitPane direction="column"`. The default `row` measures width.
A column measures height, including `size`, `defaultSize`, `minStart` and `minEnd`. Drag the horizontal divider
or use Up and Down. Shift takes a larger step, Home and End reach the limits and a double click resets.
When the two panes no longer fit, use `onPanesChange` to offer a switch and `show` to choose `start` or `end`.
A run can reveal the result while the editor keeps its draft.

For a workspace with a changing number of columns, use `MultiPane` from `@acaprino/sigrid/layout`. Give each
column a stable `id`, a `label` and its `children`. For example, put places first, a live queue with search
and `AgentSteering` next, then the document (`grow: true`) and an optional outline. Set `active` to the document
id so it stays in view. Higher `priority` values keep a column beside it for longer. Supply a `rail` for places
to use when the full list no longer fits. Each column scrolls independently. F6 and Shift+F6 move between them.

Use `onVisibleColumnsChange` to offer a button for each missing column. Set `drawer` to its id and pass the
setter as `onDrawerChange`. Opening the sheet keeps the same fields, including any unfinished draft.
Give the workspace a `storageKey` to remember the widths locally, or control them with `widths` and
`onWidthsChange`. A double click on a divider resets that width. For the forms of each column at a given
width, call `solveMultiPane(columns, width, active, widths)`. See the [working example](../showcase/demos/layouts.tsx).

### A pane over the workspace

By default a tucked column opens in a modal side sheet. To keep the workspace usable, give that
`MultiPaneColumn` a `bottomSheet` and open it with the same `drawer` id. Use ascending fractions of
the host height for `snapPoints`, keep `snapPoint` in that list and update it in `onSnapPointChange`.
The first stop shows the handle, title and controls. Larger stops show the column's content.
The sheet reserves space for the title and safe area within its 85% height limit. Stops that fit
at the same height merge. If only one height fits, the whole panel can scroll.
Use `bottomSheet.onHeightChange` to keep workspace controls clear of the panel. It reports the
height in pixels at the current stop and zero on close. The height buttons work with touch and keyboard.
Escape closes the sheet.
The column resumes its normal layout when it fits.

[Atlante](../showcase/meridian-demo.tsx) combines a collapsible `Sidebar` with three columns in `MultiPane`.
The map stays active between the configuration and report. On a narrow screen, the report uses
`[0.15, 0.45, 0.85]`. It opens at the middle stop. Selecting a result keeps its name in
`bottomSheet.title` at the first stop and leaves the map available. These are example heights.
The report calls `applyThemePreset` on its own element to use the dark scheme within a light workspace.

### Lists and tables

A thing one both ticks and opens (a task) keeps its box beside the row's button: `ItemRow control`.
A list that can hold thousands of rows (a mail folder, a log) is a `VirtualList` (`@acaprino/sigrid/virtual`): the
same rows, of which only the ones in sight are drawn. Things with several facts to compare and sort by (files, records,
invoices) are a `DataTable` (`@acaprino/sigrid/table`); on a phone a table keeps two or three columns (`hiddenColumns`), keeps its first in sight while the others scroll (`pinFirst`), or is a list. A
list whose order is the user's (the columns of a board, a queue) is a `ReorderList` (`@acaprino/sigrid/reorder`). Where the person lays out the work itself, as groups of tabs they split, move, float and close (terminals beside code, a log under a file, a trading desk of tables and charts), the content is a `Dock` (`@acaprino/sigrid/dock`, Dockview): the app keeps its layout (`onLayoutChange`, put back with `layout`) and each panel's content stays mounted whatever is moved; on a phone it is one group of tabs, with no floating groups (`disableFloatingGroups`). A menu on a row, a tab or a file is a `ContextMenu`, never the only way to its actions.
A program's output and input is a `Terminal` (`@acaprino/sigrid/terminal`), with an `OverviewStrip` beside it for a long scrollback, in the content or a pane; a file's text, to read or to edit, is a `CodeView` (`@acaprino/sigrid/code`), and a Markdown file read as a page, searched and edited is a `MarkdownDocument` (`@acaprino/sigrid/markdown`). A terminal keeps the keys the program can take; the app's own chords are the ones `appKeys` names. A font the person chose for the terminal is its `fontFamily`, which goes before the toolkit's monospace stack. Text with a little form (a message, a note) is written in a `RichTextField` (`@acaprino/sigrid/rich-text`). A message
of mail, with its addresses and its subject, is an `EmailComposer`, from the same entry. Things
that hang from one another (tasks and what they wait for, the parts of a project) are a `GraphCanvas`
(`@acaprino/sigrid/graph`) in the content, with the chosen thing's details in the inspector; things joined by
relations that are not «hangs from» (calls, imports, data) are one with `model="graph"`, where nothing closes. There a
group of things opens in one of two ways, and an app gives a thing one of them. In place (`open` on the node,
`onToggle`): the group becomes a frame with its things in it and the rest of the graph stays in sight; for a group the
person looks into while reading what is around it (the parts of a module among the modules that call it). Or the app
goes into it (`openLabel`, `onOpen`): the canvas then shows only what the thing holds, and the app gives the way back
(a row of the places above it, a command); for a thing too large to read among the others, or one the person works in
for a while. Where the places are the app's and the person may want another arrangement, the things move (`movable`),
and the layout is put back with the canvas's own button. A canvas
that is the content takes its height (`fill`); under a row of filters, the two in a `Column fill`, what the row leaves
(a plain `Column` has no height to give). The
examples use them: the Archive and the composer of the mail client, the Stack of the to-do list. Lines of several
kinds have their key under the canvas: a `GraphLegend`, from the same entry. A flow that
runs (a workflow, the states of a run) is the same canvas in the graph mode: each step says where it is with its
`state` (`running`, `waiting`, `failed`, `done`), a step the person can start, approve or stop has its own button
(`actionLabel`, `onAction`), the lines the run took are the path (`path` of an edge, or `steps`), and what waits for the
person or failed is counted at the head of the canvas, each count a button that goes to the next one. Several flows to
choose from are a `ToggleGroup` over the canvas, which passes the path of the chosen one. With motion on (`animated`) a
light runs once down the lines that become the path's, so the eye follows where the run went.

#### A diagram read at a glance

For UML or C4 notation, directed acyclic graphs and data flows, use [Diagram](diagrams.md).
It can open the same connections in `GraphCanvas` and export the complete notation.

An architecture, a map of services or a pipeline is read by its kinds and its flows before its names. On such a
`GraphCanvas` (`model="graph"`):

- **Kinds.** Give each thing the `color` of its kind, one of the eighteen of the palette (`COLORS`), and pass `colored`:
  the thing has a line of that colour around it, a tint of it on its ground and its icon in it. The theme draws its own
  shade of the colour, so a quiet theme keeps the kinds quiet and a vivid one makes them vivid. Without `colored` the
  colour stays the 8px dot (R10). This is the exception to R10 for diagrams, and it is the app's choice per canvas.
- **Areas.** An open group is an area: a container (`frame` absent) or a boundary such as a policy, a trust zone or a
  deployment (`frame: 'dashed'`), nested as deep as the diagram needs. An area takes its `color` around its frame and
  is chosen by its title, as any thing: the app shows what it is in the inspector.
- **Lines.** A line of the default tone takes a `color` of the same palette. Keep `tone` for what a line warns of.
- **Flows.** Set `flow` on the lines of a process or a route the diagram shows, running now or represented: the
  request through an architecture, the calls a feature follows through the code, a run in progress (the owner's rule
  of 2026-12-20). A dot near the start stays visible and screen readers announce it at both ends. With
  [continuous motion](motion.md#transitions-by-component), beads travel behind the label on undimmed lines. Turn
  `flow` off when the diagram stops showing that process or route. `steps` and `path` number and highlight a route,
  and `flow` can run along it.
- **What a thing is.** Use `details` for a short card beside the chosen thing. A press, Enter or Space opens it
  again. Tab reaches a link in the card. Escape, a press on the empty canvas or a manual pan or zoom closes the
  card and keeps the choice. A second press on empty canvas clears the choice. For longer details or editing,
  use the frame's `Inspector` with `onSelect`.
- **The key.** Put a `GraphLegend` beside the canvas. Name every kind of thing and area with `thing: true` and
  its `icon`. Repeat each line's `style` and `flow`. Match the colours shown on the canvas. The icons, line
  styles and words keep the key useful with colour or motion turned off.

The showcase draws one under **GraphCanvas → an architecture read at a glance**.

**Page.** A sidebar and one page. For settings and documents. One column of text no wider than 65 characters, centred. Each
choice is a row with its name at the start and its control at the end; a choice takes effect at once, with no Save
button, unless it can fail. Each section shows its essential choices and keeps the rest under Advanced (R13).

**Board.** Use `Board` and `BoardCard` from `@acaprino/sigrid/assemblies` for work that moves through stages. The app
owns the columns and their card order. `onItemReorder(key, columnId, beforeKey)` gives the insertion point for a move
within or between columns. A null `beforeKey` appends the card. When the move is saved elsewhere, return a promise
that settles once `columns` holds the outcome: the card stays where it was let go meanwhile, and a rejected promise
puts it back. Render `moveAction(cardTitle)` in the card's actions so
the same moves are available from the keyboard and on touch. On a narrow window people swipe between columns or
choose one from the chips. If the screen also has a list view, put the view switch in the toolbar.
A board that is as wide as its page takes `inset`: its first lane starts where the page's title does and the lanes
scroll up to the edges. Never put a full-width board against the sidebar with no margin.

**Focus.** For one thing at a time. No sidebar and no inspector: the thing, how many are left, the way out, and the
actions with the main one first. It is the screen where the accent has the least to compete with. A focus screen that
must fit one screen with no scrolling (sort, triage) is a `Page fit`: the head (a switch, a count) and the foot (the
answers) keep their height and the body between them gives way and scrolls inside itself, never the document.

**Documents.** For several things kept open: notes, files, pages. The sheet frame with its one top row (above, «The
sheet with one top row, and document tabs»): the places in the sidebar, the open things as `DocumentTabs` in the row,
the things of the place as a column of the content with the one in sight beside it (`ContentSplit`). On a phone the
places are tabs at the foot, the list is the screen and the thing chosen takes its place, with the way back among the
row's tools (`ToolbarButton absent` where the list is in sight) and its action under it. The gallery shows a notebook
made so: view Examples, section «Notes».

## Choosing how to move around

An app has one model of navigation, and it is the same app on a computer and on a phone: the places and their order
do not change, only the part that shows them. Choose in this order, and stop at the first step that answers.

1. **What are the places?** Count the parts of the app a person goes to on purpose. Views of one set of things (all,
   unread; list, board) are not places: they are tabs over the content (step 4).
2. **Where do the places live?** One part, on every screen:

   | The app has | On a computer | On a phone |
   |---|---|---|
   | Two to five places of the same weight | `ToolbarTabs` in the title bar, right after the app | Tabs at the foot (`bottomBar`) |
   | A short set at the foot | `NavDock` | `NavDock` or `BottomTabs` |
   | Sections with summaries | `NavStrip` under the title bar | `NavStrip` with horizontal scrolling |
   | Browse all destinations together | `FullscreenMenu` in the toolbar | `FullscreenMenu` in the head |
   | Occasional switches | `PlaceSwitcher` in the toolbar | `PlaceSwitcher` in the head |
   | Six places or more, places with counts, places the person makes | `Sidebar` (a rail by itself when the width is short) | The drawer (`Sidebar` with `open`, `DrawerButton`) |
   | Many small parts, each opened, used and left | A `Sidebar` of the parts, or a `HubGrid` as the first page | `HubGrid` as the home |
   | Things the person opens, closes and keeps side by side | `DocumentTabs` in the one top row; `Dock` when groups are split | One thing at a time, and a list to choose it from |
   | A tree of the person's things (folders, a wiki) | `Tree` in the sidebar | `Tree` in the drawer, or `NavPages` level by level |

3. **How does one go deeper?** On a computer deeper is *beside*: the list stays and the thing chosen opens next to
   it (`Inspector`, `ContentSplit`, `SplitPane`, `MultiPane`), so the person never loses the list. On a phone deeper is *over*:
   the thing chosen is a page with the way back (`NavPages`). The same data, the same order; `ToolbarPager` moves to
   the one before and after without going back to the list.
4. **Other views of the same things?** `ToggleGroup` (up to four) or `ToolbarTabs` under the bar (`AppShell tabs`),
   on both. Never a second row of places.
5. **Something short that belongs to this page?** Open local options beside the trigger in a `Popover`.
   Reserve a `Dialog` for a task that needs focus. On a phone, use a bottom `Sheet` for a short task.
   A task of several steps is a page (`Wizard`, `Steps`), on both. See [feedback and overlays](screen-rules.md#feedback-and-overlays).
6. **Everything else is reached by name.** The `CommandPalette` lists every place and every action with its key
   (Ctrl+K), and a `ToolbarSearch` finds things. On a computer they are the fast way; they never replace the places
   in sight.

What does not change between the two: where the person is has one mark (the selection tint and the short accent bar,
R1); a shared control keeps its place (R14); every gesture and every key has a button; the way back says where it
leads. What an app never does: two parts that list the same places (a sidebar and tabs, tabs at the foot and a
drawer); places hidden behind a gesture alone; a modal over the list the person was choosing from.

## Eleven ways to move around

Choose one home for the app's primary places. Tabs at the foot, a drawer, a hub, a dock, a strip, a switcher or a full-screen menu
can each serve that purpose. The other four patterns work within a place. Try them in the showcase under
Layouts → Mobile & nav → Eleven ways to move around.

| Pattern | Use it for | Not for | Built with |
|---|---|---|---|
| **Tabs at the foot.** The key screens, one tap away | Two to five places of the same weight, each used every day (re-tapping the active tab scrolls to top) | Six places or more; places inside places | `BottomTabs` and `BottomTab` (standalone or in `AppShell bottomBar`); `PillBar` for the steps of one flow |
| **Drawer.** The extras, tucked away | Six places or more, places with counts, places the person makes (folders, lists) | The two or three places used all day: out of sight, they are used less | `Drawer` with `DrawerButton always`, or `Sidebar` (a drawer by itself under 860px) with `DrawerButton`, `NavItem`, `SidebarGroup` |
| **Hub.** One home that leads to every part | Many small parts of equal weight, each opened, used and left: a wallet, a bank, a set of tools | An app with one main list (start on the list); more than twelve tiles (group them under headings) | `HubGrid`; each place a page of a `NavPages` |
| **Navigation dock** | Two to five frequent destinations with short labels | Long labels or queues with counts | `NavDock` in `AppShell bottomBar` |
| **Section strip** | Comparing sections by summary or count | A deep hierarchy | `NavStrip` in `AppShell tabs` |
| **Full-screen menu** | Browse all destinations together while keeping the page clear between visits | Frequent switching between a few places | `FullscreenMenu` in a toolbar or the head of the page |
| **Place switcher** | Occasional switches in a busy workspace | Repeatedly moving between two sections | `PlaceSwitcher` in `Toolbar` |
| **Tabs at the top.** Other views of the same page | Two to four views of one set of things: for you, charts, all; list, board | The primary places of the app | `ToggleGroup fill` (up to four); `Tabs` for panels; `ToolbarTabs` in `AppShell tabs` |
| **Sheet from the foot.** Make a pick, keep the page | A choice or a short form that belongs to what is behind it: a ride on a map, a new task on a list (grabber handle, spring settle, optional `snapPoints`) | A task of several steps, or a text to read: that is a page | `Sheet`, `SheetContent side="bottom"`, an `ItemList` of choices, one solid action; with `modal={false}` and `disablePointerDismissal` the page behind stays in use (a map under the choice) |
| **Pages by a swipe.** The swipe itself is the way on | Things looked at whole, one a screen, in an order that matters little: clips, cards, a walk-through | Things compared or searched: a list shows many at once | `SwipePager` (up and down, one page a screen); `SwipeDeck` when each card is a decision. A sideways swipe between the steps of one flow is another thing: `useSwipePages`, behind a `PillBar` (pass its `area` to the bar's `swipe` too, so a swipe across the pills turns the page as well) |
| **Stack.** Go a level deeper, then step back | Places inside places: settings, a mailbox and its message, a folder and its files (1:1 leading-edge swipe back with spring settle) | More than three levels: flatten, or search | `NavPages`, with `SettingRow` or `ItemRow` as the rows that go deeper |

All eleven patterns follow the same rules.

- **A gesture is never the only way.** Every swipe has a button that does the same and never moves (R14): the two
  arrows of a `SwipePager`, the way back of a `NavPages`, the × of a sheet. A key does it too (the arrows and Page
  Up and Down; Alt and the arrow to the start; Esc).
- **The way back says where it leads.** The button of a `NavPages` is named «Back to Settings», and the trail over
  the title names every level above, each a way back to it. The app holds the stack: it adds a page when a row is
  pressed and takes off the pages above the one `onBack` names. On a wide window the same places are a sidebar and an
  inspector (`docs/mobile.md`, «Detail as a page»), not a stack.
- **One place is «here».** The tab, the row of the drawer or the title of the page says where the person is, with
  the selection tint or the weight of a title (R1), on every screen.
- **The focus follows.** A page that opens takes the focus on its title; a sheet or a drawer that closes gives it
  back to what opened it. The toolkit's parts do both.
- **Motion says the direction.** With motion enabled, `NavPages` brings a deeper page from the inline end
  and returns from the start. A bottom sheet rises from the foot and returns there. Keep the same destination,
  focus and way back when the transition is skipped.

### Full-screen navigation

Use `FullscreenMenu` from `@acaprino/sigrid/layout` as the one route chooser. Put it in a
`Toolbar`, in `PageHead start` or at the foot for a labelled pill. Reuse the same places and
selection as the screens. The button opens a labelled dialog containing a navigation landmark.

```tsx
<FullscreenMenu aria-label="Places" places={places} value={place} onValueChange={go}
  layout="grid" transition="pill-expand" />
```

Choose the arrangement for the content. The default `list` shows rows with optional queue counts.
Use `big-type` for a few short names in the theme's title role. Choose `grid` for equal-weight
destinations with icons and short labels, without counts. All three show the current page and
skip disabled places. Selecting a place closes the panel. Escape or Close returns to the opener.
Pass `open` and `onOpenChange` together if another part of the app controls visibility.

Choose the [entrance](motion.md#transitions-by-component) separately. The Showcase under
Layouts → FullscreenMenu offers eight examples and lets you combine all three layouts with
each of the six entrances.

## The settings of how it moves and sounds

One page, the same in every app (`agents/examples/settings.tsx`). `MotionChoice` holds the whole choice of motion: the
switch, the three presets, each behaviour (the bounce, the stagger, the follow-through, the wide refusal), the curve and
the pace, and in a fold each movement on or off and at its own speed. `SoundSettings` holds the sound switch, volume,
library previews and the sound assigned to each UI event. The app draws no control of its own for either.

- Call `applyKeptMotion` in the entry file before first paint. Reuse those options in
  `const [motion, changeMotion] = useKeptMotion(options)`. Pass `motion.enabled` as `animated` and the saved
  `ease`, `pace` and `settings` to `MotionProvider`. Render `<MotionChoice value={motion} onChange={changeMotion} />`.
  See [Motion patterns](motion.md) for the presets and individual movements.
- `useMotionCommands`, inside `CommandsProvider`, puts the presets in the palette: the same choice from the keyboard.
- Keep the sound choice with `useKeptSound(storageKey)` and pass it to the settings and the root `InteractionSound`.
- Both settings panels take their labels from `WordsProvider` unless the app supplies `text`.

## A page of reading, and the home of a wiki

**Reading page.** For text read whole: an article, a page of a wiki or of help, release notes. The sidebar is the
pages (a `Tree` for a wiki's folders, a `NavList` for a handbook's few), the content is one column of reading
(`Column width="prose"`, centred) with the page's name as a `Heading size="page"` and the text in a `Prose`, and the
inspector is an `OnThisPage`: the page's sections as links, the one in view marked by itself. Inside `Prose` the text
is written as plain elements — headings, paragraphs, lists, quotes, tables, figures, rules — and takes the reading
scale (a 16px body on a reading line; the headings `Heading`'s sizes; a line that opens with a quotation mark hangs it into the margin) with no class; it is the one place bare elements are written,
and it holds only the written kinds, never a control. Text kept as Markdown is a `MarkdownBlocks variant="article"`:
its headings are real (`h2`, `h3`…) and anchored, and `markdownHeadings` reads from the same source the sections an
`OnThisPage` is given. A Markdown file the person also searches or edits (a handbook, a note, a README) is a
`MarkdownDocument` (`@acaprino/sigrid/markdown`): the same drawn text and index, one search for the text and its
source, and the source editor with its marks, in one part. For diagrams give `plugins` the
`mermaidPlugin` from `@acaprino/sigrid/mermaid` for Mermaid source or [diagramPlugin](diagrams.md#markdown-and-coding-agents)
from `@acaprino/sigrid/graph` for JSON in `sigrid-diagram` fences. An app can add its own `MarkdownPlugin`. A remark the reader must not miss (a warning, a tip) is a callout of the text
(«> [!WARNING]»), drawn as a `Note`, not a `Note` the app sets beside it; an image kept by the app (one the person
uploaded, a file of the project) is written by its address and drawn through `resolveImage`, and the person puts one in
the text by pasting it, dropping it or choosing it with the Image tool (`onUploadImage`). The page scrolls as one (`Page`, never `fit`); the actions on the page (edit, history, share)
are the toolbar's, not buttons in the text; a width wider than the column stays empty at both sides, since the
measure is for reading. Under 1000px the inspector covers the text when opened from the bar; a page that wants its
index always at hand puts it above the text in a `Disclosure` instead.

**A page that is the whole screen: `ReadingLayout`.** Where reading is what the app is for (a wiki, a handbook, a
blog, the help of a product), the content is a `ReadingLayout` (`@acaprino/sigrid/layout`) instead of a bare column:

- `header`: an `ArticleHeader`: a kicker (the section of the wiki), the name on the reading scale (40px with room,
  30px in a narrow place), a lead in larger soft text, and one quiet line of facts (who, when, how long).
- the text: a `Prose size="lg"` (an 18px body, the headings at 30/24/20/18 with more room above them), or a
  `MarkdownBlocks variant="article" size="lg"`. What stands apart in its flow is a part of its own between the
  written elements: a `PullQuote` (one on a screen), a `Note` for a callout, a `TextColumns` for text that is
  consulted (a glossary, terms, release notes: two columns where there is room, one on a phone), a `FootnoteRef`
  where a note is marked.
- `index`: the `OnThisPage`; `aside`: an `Infobox` (the facts of the thing the page is about) and the pages that
  link here, as an `ItemList`.
- `footer`: the `Footnotes` and a `PageTurn` (the page before and the page after).

The frame reads its own width. From 840px the index and the side stand beside the text and stay in sight while it
scrolls; under it there is one column: the index folds into a `Disclosure` above the text, closed, and the side comes
after the text. So an app that uses it leaves the inspector of the `AppShell` free, or does without one. The sidebar
holds the pages (a `Tree`); on a phone they are a view of their own, reached from the bar at the foot. When the page
changes, move the focus to the name (`ArticleHeader titleRef`): the frame scrolls it into view and a screen reader
says where it is. The reading scale is for these pages alone: a screen of an app keeps `Heading size="page"`.
The showcase's Almanac prototype is a whole wiki made of these parts.

**Wiki hub and visual galleries.** The first page of a wiki, template catalogue or component gallery shows the ways in,
not the full content. Use a `Heading size="page"`, an optional `SearchField` (or the command palette alone), then a
`Grid` of tiles:

- For text links grouped by category, use `Card`s (`bg-raised shadow-xs`) with `NavItem` or `ItemList` rows inside.
- For visual tiles (templates, themes, plugins, component previews), use `PreviewCard` (`@acaprino/sigrid/components`)
  inside `<Grid as="ul" stretch={false} gap="lg">`: one raised `bg-raised` card with a flush decorative preview stage
  (`data-surface-free`, `aria-hidden`, `inert`), a hairline `border-t border-line`, and a footer link/button whose hit
  area covers the full tile. Never wrap previews in a sunken `bg-paper-2` rectangle inside a raised card.

The hub composes Sigrid parts and writes no classes of its own (`own-class`); decorative cover banners, colour bands or
emoji marks are not of the suite.

## Inside a region: piles, rows, grids, and one part's own place

A region is laid out with the layout parts, each named by what it is for: `Column` a pile, `Cluster` a row that
wraps, `Split` two groups at the two ends of a row, `Grid` cells in as many columns as the width holds, `Spacer` the
empty room that pushes what follows to the end. None has a breakpoint: each measures the room it has, so the same
screen holds beside an open inspector and on a phone. Keep surfaces monotonic (R4): `Card` is always a single raised
surface (`bg-raised shadow-xs`); separate sections inside a card with `Column` gaps or `Separator`, never sunken
`bg-paper-2` trays or nested `Card`s (`window.__sigridSurfaces`, `sigrid-check` `surface-nesting`).

The body of a screen is a `Page`: centred and no wider than `content-max` (1152px), the width a page is read at. A
dashboard, a board or a table of many columns is a `Page wide`, as wide as its region with the same margins: its
`Grid` then gains columns on a large screen and falls to one on a phone, with no breakpoint of the app's own.

Words are a `Text`: `truncate` keeps a long name on one line with its whole as a hint (in a table, inside a
`TableCell grow`), `mono` sets a path or an id in the monospace face, `tone` colours a status beside its word, `srOnly`
keeps words for screen readers only. Lines with bullets or numbers are a `TextList`. A link in a sentence or a cell is
`<Button variant="link" size="inline">`. A field for a path or code is `Input mono` or `Textarea mono`, a short one
`Input short`, and a text area stops growing at `maxRows`.

The pile, the row and the grid decide for all their parts. Where one part must sit differently it is a `Cell`:

- **It lines up by itself** (`align`). A row that lines its parts up at the top keeps a picture beside the first line
  of a long message; the one button of that row sits at its foot with `<Cell align="end">`.
- **It takes the room the others leave** (`grow`). `Spacer` leaves that room empty; `<Cell grow>` gives it to a part:
  the words between a picture and a button, the field beside its button, the list between the filters and the foot of
  a `Column fill`.
- **It is wider than a column of the grid** (`span`). In a board of numbers the chart is `<Cell span={2}>`: two
  columns where the grid has two, one where it has one, so nothing is pushed out on a phone. `span="full"` is a whole
  row at any width: a note or a heading between the rows of cells.

A part that sits as the others do needs no `Cell`. One `Cell` in a row is a choice; a `Cell` round every part means
the row, the pile or the grid was the wrong one.

Space is a step of one scale. `xs` to `xl` (4 to 24px) is the whole of it for a screen that is worked in: a list, a
form, a panel, a board. `2xl`, `3xl` and `4xl` (32, 48 and 64px) are for a page of a few large parts that is read
once, such as a welcome or a first run, where the room is what tells the parts apart. More room on a working screen
only spreads out what the eye has to gather; and a region with nothing in it yet is an `Empty`, not a pile with a
large gap. A screen keeps three levels of it: one step inside a group (`xs` or `sm`), one between sibling items (`md`
or `lg`) and one between sections (`xl` or `2xl`), and the room between two groups is at least twice the room inside
one. 6, 10, 14 and 20px are not steps: a value between two steps is the next step, never a class of the app's own.

Title, tools and content in the same column share a logical gutter. The frame inset places the controls and inner surfaces. Content padding places the label or text within each control. When matching concentric corners, count the border and any frame margin in the inset between the two edges. For an anchored surface, keep its gap from the trigger separate from the clearance at the viewport edge.

## A list read at a glance

This is a pattern, like the screens above: it adds no rule, and puts in order the ones a list breaks first (the rows
of `docs/mobile.md`, R2 for the accent, R14 for what stays). A list a person scans many times a day (tasks,
messages, payments, files) is read down, not across: the eye looks for
the same answer at the same place on every row. Order comes from taking things away and lining up what stays, never
from styling what is there. Before a row gets a new detail, a second colour or a heavier weight, go through these in
order, and stop at the first that is broken.

1. **Every row the same height.** One line of title, cut with an ellipsis, and at most one line under it. A row that
   grows with its content (a title on two lines, details that wrap, a line of labels, a button under the text) gives
   each row its own shape, and the list reads as a block of text.
2. **The same answer at the same place.** The line under the title is columns, not a sentence: `ItemRow ledger` keeps
   a first column of fixed width (when: a day, a time, an amount; a dash where there is none), then where the thing
   belongs with its dot, starting at the same place on every row, then one mark at the end. `facts` that flow one
   after the other start at a different place on each row: keep them for a list of few rows, or for a wide window.
3. **Two answers and one mark.** Choose the two questions the list is opened for («when» and «where», «who» and
   «when») and show only those. One optional mark may follow (it repeats, it has a file). Everything else (labels,
   counts, durations, priorities, people) is in the row's own page: a detail that is true is not for that reason a
   detail to show.
4. **The title is read, not shouted.** Titles are the content, all at one weight (400 where the rows have a line
   under them). Weight and colour are for the one thing that asks for attention now: the spot for «today», nothing
   for the rest. A list where every row has something bold or coloured has no place for the eye to stop.
5. **Rows are told apart by a line, groups by a surface.** A group of rows is `ItemGroup variant="raised"` around
   its `ItemList`: the rows in one raised card, a hairline between them, the card's edge between groups, as
   `FieldGroup` lays out fields. Where the list is already inside a card, a sheet, a dialog or an inspector, the
   group is `variant="quiet"`: the same hairlines, flush, with no second surface. A card for each row is a feed, not
   a list (`docs/mobile.md`, «A feed of cards»): it costs a third of the screen in gaps and shadows.
6. **The group's name is a title, and it stays.** The heading of a group says where the eye is (a day, a project, a
   state) and is read as a title, with its count quiet at the end of its line (`ItemGroup prominent`; the small
   label is for the groups of a sidebar). In a list that scrolls it is `ItemGroup sticky`: the name of the group whose rows are on screen stays at the top until the next one takes its
   place, so a person who looks away and back knows where they are.
7. **The list's frame holds still** («The frame holds still, the content changes», above): its head and filters
   stay while the rows scroll, and a tool that opens does not push the list down. An action that is always possible
   (Undo) is one of the tools, not a band of its own.
8. **Space is counted.** A line that says what the list already shows (a count under the title, a caption over the
   only group) goes. So does a gap wider than the one that separates two groups.

To check it, look at the list from far enough that the words cannot be read: the rows are stripes of one height, the
second lines start at two places only, and at most one thing in sight is coloured.

`agents/examples/errands.tsx` is a whole app made so, and the frame around it holds still. The showcase's «ADHD in
practice» has both as a before and an after to operate, each with what it measures on the page («Still frame»,
«List at a glance»).

## Narrow windows and phones

- Do not design a second app. The same regions give way in order: the inspector becomes a panel, the sidebar a rail
  and then a drawer, the words beside icons go (under 448px of toolbar), the title last.
- What the user needs to act never gives way: the solid action and the window's buttons stay at every width.
- With a finger every control is pressed on at least 44px (the toolkit does it: rows and fields are that tall, the other controls 36px with an area of 44px around them); leave the key hints out on a phone.

- The height is the host's: the frame and `Page fit` take what is seen, a phone lying down (under 500px tall, `short:`)
  keeps the bars thin. `docs/mobile.md`, «Heights and orientation», says what each host does.
- Controls never change place between pages or states (above, «Start from the one frame»).

A phone has a guide of its own, `docs/mobile.md`: the idea, what the toolkit does by itself, what an app adds, the
heights of each host, and seven layouts (list, detail as a page, capture sheet, board with one lane, settings page,
focus, a screen that fits) with their code. The gallery shows them as one small app in a frame as wide as a phone,
with the conditions to try the screen that fits in: view Practices, section «Phone layouts».

## An app in a window of its own

For an app that runs in its own window (Tauri, or any host without a browser around the page), three switches make
it behave as a program. They are Imago's techniques; on a page in a browser tab leave them off.

- `AppShell desktop` opens overlays under the title bar so the window can still be moved, minimized
  and closed. The work area and inspector follow [the shared selection rules](reference.md#reading-and-copying-text).
- `useDesktopGuard()`: the browser's own keys (reload, print, find, the developer tools), its right-press menu outside
  fields, the mouse's back and forward buttons and the dragging of pictures and links do nothing. Name a terminal or
  an editor in `ownKeysIn` and it keeps its keys.
- `TitleBar` with `dragProps` and `WindowControls`, as above.

In Tauri, `@acaprino/sigrid/tauri` wires both desktop windows and mobile hosts from the page, with nothing of Tauri loaded in a browser:

```tsx
import { useInteractionEvents } from '@acaprino/sigrid'
import { DRAG_REGION, readHost, useBackNavigation, useHaptics, useNativeHost, useWindowControls } from '@acaprino/sigrid/tauri'

useNativeHost() // marks the root with data-tauri + data-platform and locks document overscroll
useInteractionEvents(useHaptics()) // maps Sigrid interaction events (detent, commit, reject, undo) to Tauri mobile haptics
useBackNavigation(canPop ? popPage : undefined) // Android Back closes an overlay, pops a page, uses history or exits.

const ownWindow = readHost().ownWindow // a Tauri window on a computer
const controls = useWindowControls({ enabled: ownWindow, onError: (what, error) => say(`${what} failed`) })
<TitleBar dragProps={ownWindow ? DRAG_REGION : undefined} windowControls={ownWindow ? <WindowControls {...controls} /> : undefined} />
```

`readPlatform` reports `'ios' | 'android' | 'macos' | 'windows' | 'linux' | 'web'`. `useZoom` gives a desktop window Ctrl with + - 0 and the wheel; `useSnapLayouts` and `useWindowTheme` (supporting desktop window theme and optional mobile status-bar commands) are opt-in, with the names of the app's own native commands; `useWindowReady` (or `<TauriNative ready />`) reveals a hidden-until-first-paint desktop window or dismisses a native Android/iOS splash screen (`app_ready`); `useTaskbarProgress` and `useAppBadge` mirror running progress and actionable queue counts to the taskbar or dock; `useSystemAccent` reads and tracks the OS accent colour (`#rrggbb`); `useNativeMenu` (or `<TauriNative nativeMenu />`) mirrors `CommandsProvider` into the native OS menu bar while `popupNativeMenu` opens native desktop context menus; `createNativeShare` and `createNativeClipboard` wrap Tauri's sharesheet and clipboard plugins with clean browser fallbacks; `TAURI_PERMISSIONS` lists what the app's capability file grants.

The system's own windows come from `createNativeDialogs` (it needs Tauri's dialog plugin on the native side and
`TAURI_PERMISSIONS.dialogs`), and only where the system's window is the right one: a message (`message`), a question
whose answer can be taken back (`ask`, its button named by its verb), and files (`open` for files or a folder, `save`
for where to write). A form, a list to choose from and the question before what cannot be undone stay Sigrid's
`Dialog` and `ConfirmDialog`, which keep the focus on Cancel and the destroying button red. In a browser
(`readHost().native` is false) the app uses Sigrid's `Dialog` for the message and the question, and its own file input.

```tsx
const dialogs = createNativeDialogs({ onError })
const [file] = await dialogs.open({ filters: [{ name: 'Text', extensions: ['txt', 'md'] }] })
if (await dialogs.ask('The file changed on disk.', { confirmLabel: 'Reload the file', kind: 'warning' })) reload()
```

Android's default root Back exit uses Tauri 2.12 and `core:app:allow-exit`. Supply `onUnhandled` if your app owns the root behavior or uses an older native version. Pass a native `command` with `mobile: true` to synchronize a mobile status bar with `useWindowTheme`.

In the desktop shell (`@acaprino/sigrid/shell`), `AppWindow placesIn` says where the places of the app stand, by the same
count as [step 2](#choosing-how-to-move-around). `bar`, the default, puts up to five in the title bar. With six or more, or
with counts, pass `placesIn="sidebar"` and list the same `views` as `NavItem`s in the `sidebar`. From 1200px the window then
has one top row: the app over its sidebar, the `status` and the tools over the sheet. A narrower one keeps the bar, with the
status under it. The shell keeps each place in the command palette
and draws no tabs beside the sidebar. Under 620px the sidebar is a drawer. `sidebarStartsCollapsed` starts it as the rail,
for an app whose places are few enough to be known by their icons. The person's own choice is kept after that.

### What the host changes in every part

Inside a native host (`useNativeHost`, which `TauriNative` calls, marks the root with `data-native-host` and
`data-platform`) the parts behave as a program's without a line from the app. The theme does not change with the
system: the look is the app's on every platform, and what follows the platform is behaviour.

| What | In a browser tab | In a native host |
|---|---|---|
| Cursor | The hand on links and on parts that ask for it | The arrow on every control; the hand only on a link in read text (`Prose`, `MarkdownBlocks`, `Message`) |
| Dragging | A picture or a link leaves under the pointer as a ghost | Held in place, apart from read text and what is `draggable` |
| Zoom | Two fingers and a double tap magnify the page | The page pans and is not magnified; a field keeps its own gestures |
| Hover | A fill follows the pointer | The same with a mouse; on a touch screen no fill stays lit after the finger leaves (`@media (hover: hover)`) |
| A label | Waits for a double tap on some phones | Answers the first tap |

A desktop window also marks its own state, through `useWindowState` (on by default in `TauriNative`):

- `data-window-inactive`: the title bar, its title and the window's buttons take the muted ink while another window
  has the focus, and take theirs back with it.
- `data-window-maximized` and `data-window-fullscreen`: a window that fills the screen has square corners.
- `data-window-buttons="overlay"` (`windowState={{ systemButtons: 'overlay' }}`, macOS only): the bar keeps 78px free
  at its start for the system's own close, minimize and zoom buttons, and gives them back in full screen. On macOS
  keep those buttons (`"titleBarStyle": "Overlay"`, `"hiddenTitle": true` in the window's configuration) and render
  no `WindowControls`: the system's are where a person looks for them.

```tsx
const mac = readPlatform() === 'macos'
<TauriNative ready nativeMenu windowState={{ systemButtons: 'overlay' }} />
<TitleBar dragProps={DRAG_REGION} windowControls={mac ? undefined : <WindowControls {...controls} />} />
```

On macOS `nativeMenu` adds the menus every program has there around the app's own (`withStandardMenus`): the app
menu with About, Hide and Quit, Edit with Undo, Cut, Copy, Paste and Select All (its Undo and Redo give way to the
app's commands on the same keys), and Window with Minimize, Zoom and Full Screen. Without them the system's shortcuts
do nothing in a window without a menu bar. On Windows a count for the taskbar is an overlay on the app's icon
(`useAppBadge`, drawn in the theme's primary colour), since the taskbar has no badge of its own.

### More of the host

| Need | Part | Native side |
|---|---|---|
| Closing with unsaved work | `useCloseGuard(shouldBlock, onBlocked)`: the close waits, the app asks with `ConfirmDialog`, `close()` then closes | Tauri's window |
| Files dropped from the system | `useNativeFileDrop(onDrop)`: paths, and `over` while a file is above the window, for a `FileDrop` | Tauri's webview |
| A link that opens the app | `useDeepLinks(onOpen)`, also for the link that started it | `tauri-plugin-deep-link` |
| A system notification | `createNativeNotifications()`: asks for the permission once, never sends before it is given | `tauri-plugin-notification` |
| A link or a file in its own app | `createNativeOpener()`: `openUrl`, `openPath`, `reveal` | `tauri-plugin-opener` |
| A fingerprint or a face | `createNativeBiometric()` | `tauri-plugin-biometric` |
| Start at login | `createNativeAutostart()`, behind a `Switch` in the settings | `tauri-plugin-autostart` |
| A new version | `createNativeUpdater()`: `check`, `install(onProgress)` for a `Progress`, `restart` | `tauri-plugin-updater`, `tauri-plugin-process` |

Each takes `onError`, is inert in a browser where it can be (a notification and a link have a page's way), and has
its permissions in `TAURI_PERMISSIONS`. An update is offered, never forced: show it as a `NoticeCard` with one action.

### The toolkit's native plugin

What only native code can do for the feel of an app is the crate `tauri-plugin-sigrid`
([`crates/tauri-plugin-sigrid`](https://github.com/acaprino/sigrid/tree/main/crates/tauri-plugin-sigrid) in the
toolkit's repository: Rust, Android Kotlin and iOS Swift), so that an app writes none of it:

```toml
# src-tauri/Cargo.toml, at the tag of the toolkit the app installs
tauri-plugin-sigrid = { git = "https://github.com/acaprino/sigrid", tag = "v<version>" }
```

```rust
tauri::Builder::default().plugin(tauri_plugin_sigrid::init())
```

```tsx
<TauriNative plugin ready />
const share = createNativeShare({ command: SIGRID_PLUGIN.share })
const accent = useSystemAccent({ command: SIGRID_PLUGIN.accent, event: null })
```

with `sigrid:default` in the window's capability (`TAURI_PERMISSIONS.sigrid`).

- **System bars**: on a phone the icons of the status and navigation bars take the scheme of the page, and the
  ground behind them its colour, at every change of scheme.
- **Safe areas and keyboard**, Android: the page is drawn edge to edge, the plugin writes `--safe-top|right|bottom|left`
  on it, and the keyboard resizes the page, so a `BottomTabs` or a composer stays above it. iOS fills
  `env(safe-area-inset-*)` itself; there the page no longer rubber-bands as a whole and a long press on a link opens
  no web preview. Keep `viewport-fit=cover` in the viewport meta.
- **First frame**: with `ready`, a desktop window created with `"visible": false` is shown once the page has
  painted, with no white flash. With `"holdFirstFrame": true` under `plugins.sigrid`, a phone keeps its launch
  background over the page until then (or for `holdTimeoutMs`, 3000 by default).
- **System accent**: the accent of the wallpaper's colours on Android 12 and later, `null` elsewhere. Offer it as a
  choice («Follow the system's colour»), never as the default: the brand colour is the app's.
- **Share sheet**: text, a link and files of the app, on Android and iOS, answering once the sheet is on screen. On a
  computer `createNativeShare` uses the webview's own share.

The plugin's configuration, its table of what each system does and what has been checked are in the crate's README.

The gallery shows the same app with and without these switches: view Examples, where a to-do list, a mail client and
a notebook (the sheet with one top row, whose row is the window's bar) are drawn in a browser tab and in a Tauri
window, on a computer and on a phone, with a table of what the host changes.

What the page cannot do is the host's: a transparent window with no white flash, the place and size of the window
kept between runs, a minimum width (500px is Imago's), navigation limited to the app's origin, and recovery when the
web view is lost. The native skeleton of an app (`src-tauri`) is made by the tauri-app-builder plugin of Claude Code;
Imago's `imago-shell` crate does these for Tauri on Windows. The toolkit's own plugin (above) covers only what the
parts need to feel native.

## Familiar interaction defaults

Use the pattern that fits the task on both touch and desktop. Review the waiting and failure states alongside the happy path. Sigrid provides the parts and their behaviour. The app supplies its data and the rules for saving, restoring and authenticating it.

| Pattern | Use in Sigrid |
|---|---|
| Loading placeholders | Use `Loading` with still `Skeleton` shapes that reserve the initial content's space. `Loading` announces a long wait independently of the visual placeholders. Keep existing data visible during a background refresh. Use a progress indicator for the progress of a task. |
| Optimistic updates | Update promptly when the app can safely reconcile a reversible write. Return the write's promise from `Button onAction` or the command's `run`. On refusal restore the last confirmed data without overwriting newer edits, signal failure by returning `false` or throwing, and offer recovery through a status such as `SaveStatus`. Confirmation and Undo follow the successful write. |
| Stable digits | Give `Count` or `Metric` a number and a `format` function for currency or grouping. Reserve room for the largest value and align numeric table cells to the end. For a live ticker use `rolling={false}` and leave `interpolate` off. See [Numeric updates by theme](motion.md#numeric-updates-by-theme). |
| Consistent corners | Use the theme's shape presets and concentric inner and outer radii from R7. Shared controls and surfaces carry the corner geometry. |
| Swipe to dismiss | Use `Sheet` for a dismissible bottom panel. Keep its explicit close action and focus restoration for keyboard and assistive technology. |
| Continuity between views | Use `SheetPile` for a sheet that grows into a page, `Lightbox` with an `origin` for a photo that grows from its thumbnail, and opt-in `origin` (`DOMRect` / `HTMLElement` / ref) on `Dialog`, `DialogContent`, `SheetContent` or `NavPages` for FLIP container-transform expansion from a tapped card or button (`screen-expand`). Destinations and focus behaviour work with motion disabled, reduced motion and without View Transitions support. See [Motion patterns](motion.md). |
| Verification code autofill | Use `PinInput` (`@acaprino/sigrid/primitives`, Ark UI) when the code belongs in segmented cells (paste, SMS/device autofill, optional `mask`, and `errorKey` shake recoil), or one labelled `Input` with `type="text"` and `autoComplete="one-time-code"` (`inputMode="numeric"` for digits) when a single field reads cleaner. Support both paste and manual entry. |
| Undo and intentional confirmation | Attach `undo` to a command or `Button onAction` when an action can be restored (`morph` and `confirmText` confirm in place without layout shift; `CopyButton confirmFill` confirms a copy in success green). With `useInteractionUndo`, show the action in `Toasts` on `onOffer`, dismiss it on `onConsumed` and show a retry using the same `entry.undo` on `onFailed`. Ask once in `ConfirmDialog` for sensitive or irreversible decisions. For a deliberate gesture on an already explained task, choose `Button hold` or `SlideToConfirm`. Avoid stacking gates. See [feedback and overlays](screen-rules.md#feedback-and-overlays). Explain unavailable buttons with `Button disabled disabledReason="…"`, and fan 2–5 contextual quick actions with `SpeedDial`. See the [starter](../agents/starter/src/App.tsx). |
| Balanced titles | Use `Heading` for short multi-line titles and let it balance the lines, including beside an icon. Keep body copy in its normal reading flow. |
| Image previews | Give `Thumbnail` a small `previewSrc` for the same image, or pass `thumbnailPreviews` by attachment ID to `AttachmentsSection`. A decoded preview or neutral icon holds the space until the final image is ready. Both sources use validated JPEG or PNG data URLs, and the frame keeps the same size and outline. |

Adapted from [@jaimintf's ten UI rules](https://x.com/jaimintf/status/2123786458721116225).

## Progress of a task

- A task of a few named stages (a signup, a tutorial, an import): `Steps`, in a column on a phone and in a row where
  there is width. The app moves `current` on as each stage ends and marks the one that failed with `status: 'error'`.
  A wizard keeps its own Back and Continue (one solid action, R3); `Steps` has none.
- A pipeline whose stages end out of order (an analysis in parts): `Steps` in a column, each step with its own `status`
  (`done`, `running`, `todo`, `skipped`, `error`) and a fact at the end of its row (`meta`); `current` is the step on the
  screen (-1: none), and `onStepSelect` makes the rows the way to each part. A part not ready yet is `disabled` with its
  `reason`. A step under way that knows how far it is shows it (`progress`, 0 to 100: a thin bar under its name), one
  that failed can be taken up again from there (`onStepRetry`: «Retry from here»), and `content` holds what the app
  has to say of a step. In a narrow row, a check means done, a clock means running, a dash means skipped,
  an X means failed and an empty circle marks an upcoming step. The current step keeps its name below the
  row. Use `progress` when the running stage has a measured percentage, including in compact layouts.
- The same run read by its time (where it is now, what is still to do, which steps the time went to): `RunTimeline`
  (`/assemblies`). Give the steps in the order they run, each with its `status` and its `start` and `end` in ms from
  the start of the run, and the parts of a step as its `children`. Pass `now` or `startedAt` while a step runs. A step
  that waits has no times: it stands as an outline after the present, and is not on the scale. The steps that hold
  most of the time take the full tint and their share. The scale fits the width, so on a phone a lane keeps its mark
  and the name goes in the span or beside it. `Steps` stays the way to each part of the screen; the timeline is where
  the time is read. The steps run one after another: for nested or overlapping calls with costs and tokens, such as
  the trace of an agent, use `TraceWaterfall`.
- For a job of unknown size, `ProgressRing value={null}` shows a clock unless the app supplies its own
  centre. Use a numeric value as soon as the amount is known. Zero means the work has yet to advance.
- Work that goes on after the person's action and may be left (a queue, a sending, a check by another system): a
  `Note` with `tone="progress"` where the result will be read, saying that the page may be left, with a `Steps` in its
  text when the work has named stages (each with its own `status`). When it ends, the same note takes the tone of the
  result. See [Feedback and overlays](screen-rules.md#feedback-and-overlays): a state is said once, never as `info`.
- Something asks for a right it does not have yet (a host outside, a command, a write): a `PermissionRequest` for
  each request, one under the other where they wait (the inspector, a drawer, the turn of a `Chat` that asks). When what
  it allows cannot be taken back, `holdToAllow`. What cannot be taken back and is the person's own action stays a
  `ConfirmDialog`.
- A conversation shows data or controls of the app (a quote, a calendar, a recap): a `card` part of `Chat`, drawn by the
  app's component ([which way for which content](ai-documents.md#cards-of-the-app-in-a-conversation)).
- The weight of the parts of a whole, many and of very different size (the languages of a repository, its files by
  folder): `Treemap` or `FileMap` (`/chart`). A few parts are a `PieChart` or a `BarChart`.
- The state of each file of a repository (read or not, with problems or without), where the eye must find the
  exceptions: `FileMap` with the state as each file's `kind`, a `hue` for each exception and `neutral` for the rule.
- Several agents at work on the same files, and where they get in each other's way: `FileMap` with `actors` and each
  file's `changes`. Give it only places the app really knows: an analysis that does not say which file it is at has
  no actor to draw, and its progress stays `Steps`.
- An agent at work that takes instructions while it runs: `AgentSteering` (`/assemblies`), the plan with the notes
  that wait for its next step and the field they are written in. A task that takes none is `Steps` alone.
- Many things written at once, one a line, and then kept together (an app's main capture box): `LinesComposer`
  (`/assemblies`), a large field with its commands in a row under it. A message to a person or an assistant, sent
  and gone, stays a `PromptInput`.
- A recording to hear: `AudioPlayer` (`/assemblies`); with what was said beside it, a `Transcript` under it or in the
  other pane of a `SplitPane`, the player's time given to the transcript and a stamp sending the player there. Words
  spoken instead of typed: `Dictation`, with `useDictation` or the app's own transcription; a whole screen of it is
  `layout="page"`, and `items` list what the words became. A level alone, in a row,
  stays a `LevelMeter`.
- One thing with a size (a file, an export): `Progress` under its name, with the speed or the size beside the name; at
  the end the text says «Complete» and the size takes the speed's place. A failure keeps the range where it stopped
  (`status="error"`), and Retry is the one solid action.
- A job of the whole window (an analysis, a scan, a cleaning), as Xiox does it: the frame's `status` row is its
  progress while it runs, and appears there by itself, under the tabs. In order: the state as a word («Analyzing»),
  the job, a `Progress` of a fixed width (`inline`, with `showValue` its percent stands beside the bar, in the one line of the row), how far as text («36%»), and the item it is on; what the row says at its end
  stays. The list is frozen meanwhile: what the job works on cannot change. At the end the row says the result
  («Analysis done · 13.48 GB to delete»).
- For a countdown, pass `countdown`, the total as `max` and the remaining time as `value` to `ProgressRing`.
  Update `value` and `valueText` together as time passes. Use `showValue` to display the time inside a small ring.
- `Progress`, `ProgressRing` and `ProgressSegments` can roll the digits of a built-in percentage as progress
  changes. Custom `valueText`, countdowns and content supplied inside a ring stay as given. The accessible value
  updates immediately. In a narrow horizontal `Steps` summary the current step number follows the same motion setting.
- Where it is not known how far it is, `value={null}`: a track and the word «In progress». Nothing loops.
- Do not make screen readers read every percent: say the end in a toast (`Toasts`), and the failure with a `Note`
  `tone="error"` beside the progress (announced as it appears, with «Retry» as its action): one look for a failure.

## Actions and choices inside a field

`InputGroup` is one field with parts before (`start`) or after (`end`) its text. Choose the part by what it does:

| Need | Part |
|---|---|
| Words that are always there (`https://`, a unit) or an icon that says what the field holds | `InputGroupText` |
| An action on what is written, or a switch (copy, show, a filter that is on or off) | `InputGroupButton`: an icon everyone reads the same way, otherwise its word |
| One choice among two to four words that changes what the field does (search in «Name» or «Content») | `InputGroupPills` |

When the parts come from the app's state, give a side a list of data instead of elements: an entry with `label` (and
`icon`, `pressed`, `onPress`) is a button, an entry with `label`, `pills`, `value` and `onValueChange` is a track of
pills.

```tsx
<InputGroup
  placeholder="Search"
  start={[{ label: 'Owner', pills: [{ value: 'all', label: 'All' }, { value: 'mine', label: 'Mine' }], value: owner, onValueChange: setOwner }]}
  end={[{ label: 'Pinned only', icon: <Icon name="pin" />, pressed: flagged, onPress: () => setFlagged(!flagged) }]}
/>
```

The parts keep their width and the text takes what is left: keep them few and short, and give the field the room.
Never the solid action of the screen (R3): that is a `Button` beside the field.

## Choosing a field style: outline, soft, quiet, and FieldGroup

Every field and picker (`Input`, `Textarea`, `Select`, `Combobox`, `SearchableSelect`, `DateField`, `ChipsInput`,
`InputGroup`) shares three visual weights. Pick the lightest one whose target stays obvious («Lines and space, not
boxes», `docs/design-laws.md`):

| Situation | Use | Why |
|---|---|---|
| Standalone forms on open ground (login, signup, checkout, key settings) | `outline` (default) | The 3:1 border makes every writing target unmistakable at first glance. |
| Standalone stacked mobile forms that feel heavy with many 3:1 boxes | `soft` (or `<FieldDefaults variant="soft">`) | Soft `bg-ink/6` fill shows where to tap even when empty, without a cage of dark borders; lifts to `bg-raised` on focus. |
| Dense metadata or mobile detail screens (task, event, contact properties) | `FieldGroup` + `FieldRow` | One container with 1px hairline dividers; controls default to `quiet` and duplicate icons (such as `DateField`'s) are omitted. Use `variant="raised"` on a page or narrow cover sheet, and `variant="quiet"` (flush rows, no card or shadow) inside a `Card`, `Sheet`, `Dialog` or inspector. A row is `inline` (the control at the row's end: pickers, switches, short values), `stack` (the label above a full-width control) or `fill` (the label as a margin at the start, the control filling the rest and read from the start: the lines of a message, From, To, Subject, one column of fields). |
| Controls already framed by a toolbar, header, table row or inline title | `quiet` (or `<FormField variant="quiet">`) | Borderless at rest so chrome stays calm; responds on hover and focus. Avoid standalone `quiet` on empty open ground where an empty field would disappear. |

Wrap a whole form or section in `FieldDefaults` (from `@acaprino/sigrid/components`) to set `soft` or `quiet` once for
every field inside; any individual control or `FormField` can still override with its own `variant`.

## Single-step guided flows

For onboarding, interactive tutorials, concept walkthroughs, and multi-example illustrations, show **one step per screen**
within a single desktop viewport instead of stacking multiple sections vertically:

- **Compact orientation at the top:** one line with the step counter (`1 / 8`), a quiet `Select` step jumper aligned to the
  end edge, and a thin `Progress` bar directly underneath. Avoid horizontal rows of 6+ tab pills or multi-row steppers.
- **One concept, one interactive stage:** one concise `Heading`, one short prompt sentence, and one focused interactive
  card or mockup. Never place two complex mockups side by side, never stack theory cards above the demo, and never add a
  "Show all" dump toggle.
- **Anticipatory previews inside options:** whenever a selector changes look or behaviour (colour harmonies, themes,
  densities, shapes), embed a compact live cue right inside each option (for example, the 1–4 computed OKLCH colour dots
  beside each harmony name) so an ADHD reader sees what a choice will produce *before* clicking it.
- **Anticipatory previews inside choices:** whenever an option changes visual output or behaviour (colour harmonies,
  themes, presets, layouts), render a compact live preview directly inside each choice (such as live OKLCH colour combo
  dots beside each harmony name) so an ADHD user knows what clicking will produce beforehand instead of guessing through
  abstract labels.
- **Secondary detail folded by default (R13):** code snippets, token tables, and deep configuration start closed inside a
  `Disclosure`. Standalone follow-up links below the stage use `Button variant="ghost" edge="start"`, reserving
  `variant="link"` for inline links inside prose sentences.
- **Keep the frame still (R14).** Use `Page fit` with progress and the step picker in `header` and navigation in
  `footer`. Only the body scrolls or slides. Start each step at the top. Reserve enough room for the longest
  label on each button, including the final action. With the window unchanged, a person should be able to
  press Next repeatedly without moving their pointer, even after expanding a code example.
- **Foot navigation.** Put `Previous` (`outline`, or `ghost` back to Home on step 1) on the start edge and the
  single primary `Next` button (`default`, R3) on the end edge. When the interactive stage itself holds a primary
  action, isolate it with `data-primary-region=""` so both regions stay R3-clean.

## What to avoid

- Two toolbars on one screen, or actions both in the toolbar and in an action bar.
- A modal inspector: the user loses the list they were choosing from.
- A sidebar that mixes places and actions. Rows are places; actions are buttons.
- `<Count>` badges on sidebar rows for static catalog/section totals: reserve nav counts for actionable queues (inbox,
  unread, due) so static menus do not read as unfinished notifications (R5).
- Overview or home screens that duplicate the `Sidebar` as clusters of pill buttons inside cards, or repeat toolbar
  inspector controls inside page content. Make each entry `Card` a single link (`href`/`onClick`) and keep `Inspector`
  panels to 4–5 essential choices upfront with extras folded in closed `Disclosure` sections (R13).
- Empty regions kept for symmetry. A frame with three regions is a good frame.
- Stacking five or more `outline` bordered inputs and pickers tightly together on a phone or detail sheet: group them in
  `FieldGroup` (`raised` or `quiet`) or switch the section to `FieldDefaults variant="soft"`.
