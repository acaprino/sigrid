# Sigrid on a phone

What the design system does on a phone, what an app adds, and the layouts to start from. Four parts: the idea, the
guidelines, the layouts, and examples in code.

Two kinds of statement are kept apart here, as everywhere in the toolkit:

- **The toolkit does it.** A fact of the code, kept by the tests: an app gets it without writing anything.
- **Recommended.** A practice, as in `docs/patterns.md`: nothing checks it, and an app that has a reason does otherwise.

The gallery shows all of it live: `npm run showcase`, view Philosophy («On a phone»), view Guidelines («On a
phone»), view Practices («Phone layouts»: one small app in a frame as wide as a phone). Open the showcase on a phone,
or in the browser's device mode, to see what follows the pointer itself.

## Choosing a touch control

Keep secondary commands visible on touch and mixed-input devices. Check 44px targets, including the
closed row. With [optional details](patterns.md#summaries-and-secondary-actions), narrow the pane while
typing, rotate the device and verify that the same field retains focus and its value.
At a width of 390px, two 8rem tracks and the standard gap fit inside a regular page.
Choose `MediaGrid` for covers, `MediaShelf` for a horizontal row and `MediaStage` for tools around
a viewfinder. Choose `MediaHero` for [a screen about one pictured thing](patterns.md#a-screen-about-one-pictured-thing).
Keep a visible subject between the two edges. Pair a value with its unit and let the person
tap a tick position or a neighbouring wheel option. A radial `SpeedDial` needs space toward the start
edge and in its opening direction. The name of an action shows beside it on hover, on focus and while a finger aims.
Its actions remain available through the trigger and arrow keys.

For [direct manipulation](patterns.md#direct-manipulation), keep the scroll gesture available outside
the control. Start a table range on a checkbox. When a finger would hide the value, use
`Slider valueBubble`. For a result over a map, use a [bottom pane](patterns.md#a-pane-over-the-workspace).
Try the smallest stop in landscape with large text. The title and height controls must remain reachable.

## The idea

Sigrid is ADHD first: calm surfaces, one accent, one clear action at a time (`DESIGN.md`, R1 to R15). A phone does not
change that. It makes it stricter, because there is room for one thing.

1. **The same app, in one column.** Do not design a second app. The regions of the frame give way in a fixed order
   until one column is left: the inspector becomes a page, the sidebar a drawer, the words beside icons go. What the
   user learned on the wide window still holds. When a detail pane becomes a page, use the selected item's name
   as its heading. In Ridge, choosing a day keeps the week strip in the screen head while the walk below changes.
2. **One screen, one job.** One list, or one thing to read, with at most one solid primary action per region (R3). Whatever else can be done waits
   in a menu. An eye that is easily pulled away has one place to land.
3. **Read at the head, act at the foot.** The bar at the head says where the user is and the way back. The thumb
   reaches the foot: the views are tabs there, and so are the actions, the solid one last.
4. **State in sight, without a pointer.** A finger has no hover, so nothing may live only under the pointer. The chosen
   row, the unread dot and actionable queue counts stay visible (R1, R5). An icon nobody would guess keeps its word, since no
   hint will explain it.
5. **Offer Undo.** A finger slips. Offer Undo for routine reversible changes after success (R12).
   Ask once before a sensitive or irreversible action. See [feedback and overlays](screen-rules.md#feedback-and-overlays).
6. **What is read grows, nothing shrinks.** With a finger the text of a row, a button, a menu and a paragraph steps up
   from 14px to 16px, and the line under a title from 13px to 14px: a phone is held further than a mouse is worked,
   and a row at 14px reads as a desktop page made small. Labels, counts, the words of the tabs and the titles keep
   their size. So does the text inside a card of a feed: a card is glanced at among others, and at 16px it holds
   half as much and looks swollen. A field is 16px too, so iOS WKWebView and Safari never zoom on focus. At every density a row and a field are at
   least 44px tall, and every other control is drawn at least 36px with an area of 44px to press around it.
7. **Controls stay where they are.** A control that is on every page, or in every state of a page, never changes place:
   the bar at the foot and its plus, the tools of the bar at the head, a two-state switch (it stays where it is in both
   states), the checkbox and the menu of a row. A tool that one view lacks leaves its place empty; it does not shift the
   others. An eye that is easily pulled away learns where a control is once; a control that jumps when it is pressed
   distracts and frustrates. The height a screen is laid out to is the host's, measured, never a guess (below,
   «Heights and orientation»).
8. **One thing is the largest.** A screen has one protagonist: the figure or the title it is about (what is left of a
   budget, a balance, the task in hand). It is drawn at the display size, 40px, at the head of the screen, with nothing
   beside it; everything else stays at the sizes of a row. Parts that are each correct and all the same size leave the
   eye nowhere to stop, and a phone shows so few of them at once that this is felt at the first glance. The solid
   button says what to *do* (R3); the protagonist says what to *look at*. One of each.
9. **Direct, physical, native (the five tests).** A Tauri mobile or desktop app must pass the swipe, active tab,
   sheet, field and press checks below. Direct feedback begins on touch. Optional motion helps the eye follow
   what happens on release. The interaction must also work with instant transitions.

## Guidelines

### What «a phone» is

| Name | Media query | In code | Decides |
|---|---|---|---|
| Narrow | `(width < 860px)` | `NARROW`, `useMedia(NARROW)`, the `md` breakpoint | The place of the notices, drawer fallback outside a frame |
| Coarse | `(pointer: coarse)` | `COARSE`, `useMedia(COARSE)`, the `pointer-coarse:` variant | The 44px sizes, the 16px text and fields (no iOS zoom), on a tablet too |
| Phone | both | `usePhone()`, `max-md:pointer-coarse:` | The hidden key hints, pickers as bottom sheets |
| Short | `(height < 500px)` | `SHORT`, `useMedia(SHORT)`, the `short:` variant | A phone lying down, a window shrunk in height: the bottom bar is 44px, a view's word goes beside its icon |

The frame is a fourth measure, and the one that lays the screen out: `AppShell` reads its own width, not the screen's
(`useAppShell()`). A window half-snapped on a wide screen and a phone held upright are the same narrow frame. Its
height is what the person sees (`--app-height`), measured by the frame itself: see «Heights and orientation».

### The toolkit does it

| What | On a phone | Where |
|---|---|---|
| Controls and rows | With a coarse pointer, at every density: a row at least 44px tall; a control at least 36px tall, with an area of 44px to press around it. A density that asks for more gets more | `--touch-target`, `--touch-control`, `TOUCH_TARGET`, `.touch-area`, `theme.css` |
| Shortened text | Try a long filename in a narrow pane. Tap a clipped standalone value to read it in full. An action containing a shortened label must make the full value available through the action. | [Reading and copying text](reference.md#reading-and-copying-text) |
| Text | With a coarse pointer the two sizes that are read step up: `text-sm` from 14px to 16px/24px (rows, buttons, menus, paragraphs) and `text-xs` from 13px to 14px/20px (the line under a title). `text-2xs` (labels, counts, the words of the tabs) and the titles stay. The tokens change, so every part follows and an app writes nothing | `theme.css`, «The text of a finger» |
| Icons | With a coarse pointer a glyph steps up with the text beside it, a quarter larger: 16px to 20px, 14px to 17.5px. The box that only holds it (the icon of a heading, of a place, of a group, a chevron) steps too. The views at the foot (20px already), the mark of a step and the buttons of a window keep theirs (`--glyph-step: 1`) | `theme.css` («The glyph of a finger») |
| Fields | 44px tall and 16px text with a coarse pointer (`FIELD_HEIGHT`, `pointer-coarse:text-base`), so heights stay uniform and iOS WKWebView/Safari never zooms on focus while desktop windows keep 14px | `FIELD_HEIGHT`, `FIELD_TEXT`, `Input`, `Textarea`, `Select`, `SearchableSelect`, `Combobox`, `ChipsInput`, `CommandPalette`, `RichTextField`, date fields |
| Press | Instant touchdown response on every control and row using opaque pressed tokens (`accent-active`, `accent-mark-active`, `destructive-active`), `touch-action: manipulation` and `-webkit-touch-callout: none` | `theme.css`, `theme-engine.ts`, all primitives/components/layout/assemblies |
| Edge swipe | `NavPages` leading-edge swipe and `SheetPile` swipe track the finger 1:1, fire a `detent` at threshold and return to the start on cancellation. Motion adds a spring on release. | `NavPages`, `SheetPile`, `useSwipePages`, `ItemRow swipe` |
| Active tab | Tapping the active tab calls `onReselect` if supplied. By default the shell scrolls the view to the top, smoothly when motion is on. | `AppShell`, `BottomTabs`, `ToolbarTabs`, `PillBar` |
| Key hints | Hidden: `Kbd`, the shortcuts of a menu, and both the shortcuts and the keyboard hints footer of `CommandPalette` (R5); palette rows and breadcrumb chips keep 44px touch targets; the key beside a toast's «Undo» hides too, on a phone that also has a pen | `max-md:pointer-coarse:hidden` (`ON_PHONE_HIDDEN`); the toast's `pointer-fine:inline md:any-pointer-fine:inline` |
| Sidebar | A drawer when the frame is under 620px (outside a frame, when the screen is under 860px). A swipe towards its edge closes it | `Sidebar`, `APP_SHELL_STEPS.rail` |
| Inspector | Under 620px, where the sidebar is a drawer, a page: it covers the frame, with the way back at the start of its head and its `footer` buttons sharing the width. From 620px to 1000px a panel over the end of the content, three quarters of the frame wide, not modal: a press outside it does not close it (the list beside it is still chosen from), a swipe towards its edge and its button do, and Esc with the focus in it (not on a field that holds text; with the focus elsewhere Esc is the field's or the app's command, and the panel stays). It opens without taking the focus, and closed with the focus in it gives it back to where it was | `Inspector`, `APP_SHELL_STEPS.inspector` |
| Toolbar | Under 448px of its own width a button keeps its icon and drops its word, and a search field is its magnifier; wider, the words also go while the tools do not fit. Under 256px the app's name goes. The buttons never go (with `wrap` they go on to a second row) | `Toolbar` |
| Actions at the foot | Under 620px the buttons of `AppShell`'s `actions` and of an `Inspector`'s `footer` share the width of the frame, the solid one last | `AppShell`, `Inspector` |
| A card of a feed | Its picture runs to its edges (`media`, over the rest or at the start for the whole height), its head is drawn by the card (`title` 16px semibold, `description` 12px, `end`), its text keeps the sizes of a pointer (14px, 13px), and with `onClick` or `href` the whole card is one press named by its title | `Card`, `Picture` |
| The ground of a feed | `ground="quiet"` puts the content on the sunken ground, where raised cards stand out by their fill | `AppShell` |
| The head of a screen | Where the frame is narrow the screen begins with its own name: a page title in the theme’s `type-title` role (Base 24px, 600), a quiet line under it, one or two actions at the end of the title's line, and under them what belongs to the whole screen. No mark of the app, no breadcrumb and no hairline; it is the frame's title bar for F6 | `PageHead` |
| The days of a week | Seven pills share the width in equal parts (45px each at 390px, 36px at 320px) and are 44px tall at least: the short name of the day (13px semibold) and a figure of that day under it (12px, five characters at most). The chosen day is filled in the primary colour, today carries a dot. Its text keeps these sizes with a finger | `DayStrip` |
| Views at the foot | The icon of a tab is 20px over its 12px word (16px beside it on a short window) | `BottomTabs`, `ToolbarTab` |
| Sheets | Real grabber handle (`touch-action: none`), 1:1 drag follow, spring on release when motion is on, live backdrop progress fade, optional `snapPoints`, and `calc(var(--app-height) * 0.85)` cap | `Sheet`, `theme.css` |
| Pull to refresh | Pulling down from the top arms the gesture at `refreshThreshold` (72px after resistance) with a `detent`. Release runs the request. Return its promise. A throw or rejection announces the error, emits `reject` and leaves the next pull available immediately. `AppShell` and `Page` do not refresh by themselves. | `ScrollArea onRefresh` |
| The groups of a list | With `settle`, a scroll that rests within 24px (about half a row) of the start of a group settles on it, so the top of the list is a whole heading; far from one, and at either end of the list, it rests where the finger left it. It glides with motion on and jumps with it off. With a coarse pointer only, in `AppShell`'s content, a `Page` or a `ScrollArea` | `ItemGroup settle` |
| Under a floating bar | The content of a frame whose bottom bar is a `PillBar` (with no `actions` or `footer` between them) fades out over its last 28px while it has more to show, and is whole at the end of the scroll. Not on the quiet ground (`ground="quiet"`), which is the content's own fill. With reduced motion, or without scroll timelines, it is cut, as every fading box is | `AppShell`, `PillBar`, `data-foot-fade` |
| Pickers | A full-width sheet at the foot of the screen, 85% of `--app-height` at most, with backdrop dismissal and room for the home indicator | `Select`, `SearchableSelect`, `DateField`, `DateRangeField`, `DateTimeField` |
| Dialog | As wide as the screen less 16px at each side | `Dialog` |
| Notices | In the middle of the foot below 860px, above what the frame keeps there (its actions, its footer and its bottom bar: the frame writes that room to `--bottom-bar-room`; an app with a bar of its own sets it) | `Toasts`, `--bottom-bar-room` |
| Steps | A row too narrow for its names draws the steps as small dots of their state, the current one whole, and says «Step 2 of 4» with its name under the row | `Steps` |
| Hover | Drawn only where the pointer can hover: a tap leaves no stuck hover | Tailwind's `hover:` |
| Height & overscroll | The frame follows `visualViewport` (`--app-height`, `--app-offset-top`, `data-keyboard-open`), never `100vh`; full-screen and desktop shells lock document overscroll while inner panes use `overscroll-held` (they keep the wheel only while they have more to show) | `AppShell`, `useAppHeight`, `theme.css` |
| Tauri mobile | One-line root `<TauriNative />` / `useTauriNative`: platform markers & overscroll lock (`useNativeHost`), Android Back overlay dismissal & double-press exit (`useBackNavigation`), auto-subscribed mobile interaction haptics (`useHaptics`), Android & iOS system-bars theme/ground sync (`set_system_bars`), optional first-paint splash release (`ready` / `useWindowReady`), plus `createNativeShare` & `createNativeClipboard`; zero Tauri code loaded in a browser | `@acaprino/sigrid/tauri` |
| Edges | Where the frame is the whole screen it keeps clear of the notch, the status bar and the gesture bar (`env(safe-area-inset-*)`, or native Design B `--safe-top|right|bottom|left` overrides, which `tauri-plugin-sigrid` writes on Android with `"insets": "edge"`, its default; under Android Design A, the plugin's `"insets": "padded"`, native pads the content view and zeroes insets so `env()` reads `0px`) | `AppShell` (`data-screen`), `--safe-area-max-inset-bottom`, `--safe-area-inset-*` |
| A short window | Under 500px of height the bottom bar is 44px and each view puts its word beside its icon | `AppShell`, `ToolbarTab`, `short:` |
| One screen | A page that must fit is as tall as what is seen less the bars; its head and foot keep their height and its body gives way and scrolls, never the document, which does not bounce | `Page fit` |
| Places | A segment, a tab or a view of the bar is as wide chosen as not, so the others never move; a tool a view lacks keeps its place, empty | `ToggleGroup`, `Tabs`, `ToolbarTabs`, `ToolbarButton absent`, `ToolbarSearch absent` |

Measured on a phone 390px wide, at normal density (the showcase, in the browser's device mode):

| Part | Height |
|---|---|
| Title bar | 52px (a 36px control and 8px above and below) |
| Bottom bar | 53px (52px and its line); the label of a tab is 12px, under a 20px icon |
| A row of one line | 44px |
| A row of two lines | 56px (16px title, 14px line under it) |
| A field | 44px; its text is 16px |
| A button, a segment | 36px drawn, pressed on 44px; stacked segments (`ToggleGroup fill`) are rows, 44px each |
| Status strip (`footer`) | 44px |
| The protagonist (`ProgressRing size="lg"`, `Metric size="lg"`) | A 40px figure; the ring is 192px across |

At `compact` density the room around these parts is less and what is pressed is the same: the title bar is 44px, the tall
status strip 32px, a row of two lines 52px, and the actions at the foot and the head of a `Panel` have 4 to 8px around
them ([density](reference.md#density)).

The least width the layouts are made for is 320px (`DESIGN.md`, `x-zsd.layout.viewport-min`).

### Recommended: what the app adds

The page:

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Do not switch the user's
  zoom off.
- `viewport-fit=cover` draws the page edge to edge: under the notch, the status bar and the gesture bar. The frame
  keeps clear of them by itself; what the app draws outside the frame (a bar of its own, a `fixed` button) must do it
  too (`--safe-area-inset-top|left|right`, and at the foot `--safe-area-max-inset-bottom`, never the live
  `env(safe-area-inset-bottom)`). Without it the browser keeps those edges for itself and the insets are 0.
- Put `AppShell` in the page as it is, or in a box that has a height: no `h-dvh`, `h-screen` or `100vh` around it. The
  frame is as tall as what is seen, and never taller than its box. A box taller than the window (a preview of a whole
  window in a page, as a showcase draws it) leaves the frame shorter than the box: there, and only there, it is given
  `className="h-full"`. An app has no such box and writes no class (`AGENTS.md`, `own-class`).

The frame:

- Keep the shared controls where they are on every screen (R14): the bar at the head and the views at the foot are
  there on every page, in the same order and place; a control that does nothing on a page is disabled, not taken
  away. On a phone a control that moves is one the thumb misses. `docs/patterns.md` says how.
- Let `AppShell` measure itself. Do not switch on `usePhone()` to lay a screen out: a narrow window with a mouse wants
  the same layout. Use `usePhone()` for what belongs to a finger on a small screen: a swipe on a row, capture from the
  plus.
- Leave `desktop` and `useDesktopGuard()` off: they are for a program in a window of its own.
- Leave the `status` and `footer` strips out. With a finger each is 44px tall, and the notices (`Toasts`) say the last
  result better.
- Put the views at the foot in `AppShell`'s `bottomBar`: the frame then tells the notices how tall it is
  (`--bottom-bar-room`). A bar of the app's own, outside the frame, sets `--bottom-bar-room` on the root itself
  (`BOTTOM_BAR_ROOM_VAR`), with the foot's maximum inset in it.

Navigation:

| The app has | Use | Built with |
|---|---|---|
| Two to five views of the same weight | Tabs at the foot, an icon over a word | `BottomTabs` with a `BottomTab` each, in `AppShell`'s `bottomBar` (with a tool beside them, a `Toolbar` of `ToolbarTabs` with `edge="top"` and `layout="stacked"`) |
| A compact row of short names and icons | A centred dock at the foot | `NavDock` in `AppShell bottomBar` |
| Sections with descriptions or counts | A row that scrolls horizontally | `NavStrip` in `AppShell tabs` |
| All destinations together in a temporary view | A menu button or a labelled pill | [`FullscreenMenu`](patterns.md#full-screen-navigation) |
| A section changed only occasionally | The current place opens a list | `PlaceSwitcher` in the head |
| Six places or more, or places with counts | The drawer, opened from the first button of the bar | `Sidebar` with `open`; show the button where `useAppShell().sidebar === 'drawer'` |
| Things kept open as tabs (notes, files), and two to five places | The open things in the row at the head, the places as tabs at the foot, no drawer | `AppShell frame="sheet" top="unified"` with no `sidebar` under 620px, `DocumentTabs`, `bottomBar` (`docs/patterns.md`, «The sheet with one top row, and document tabs») |
| A place inside a place (a task of a list) | A page, with the way back in the bar by its name | Swap the content; `ToolbarButton keepWord` with the `back` icon, or `NavPages`, which draws its own |

Choose one control for the primary places. The table covers custom `AppShell` layouts. On narrow screens
`FrameShell` uses `BottomTabs` for up to five places and a drawer for six or more, including in the
`canvas`, `studio` and `sections` presets.

Use the same destination IDs across widths. Try the transition with focus in navigation, then with the
caret in a draft. The first should keep the destination within reach. The second should leave the draft
alone. See [Keep a reference across views](patterns.md#keep-a-reference-across-views). On a touch screen
check [what opens](patterns.md#show-what-opens) before tapping and read the compact step symbols with
motion switched off.

Keep selection actions in `AppShell actions`. Give `SelectionToolbar` a null `summary` when the last
item is cleared. The space above the bottom navigation and the offset for notices shrink automatically.
Keep the first selectable row mounted and pass its ref as `returnFocus` for hardware keyboard users.

The bar at the head:

- The app and the place first (`ToolbarBrand page`): on a narrow bar the name gives way and the place stays.
- Then at most three actions, the solid one last. More than that goes in one menu.
- An action whose icon nobody would guess keeps its word (`keepWord`) or goes in the menu. The way back in a bar of
  the app's own is the `back` icon with the name of the place it returns to («‹ Today»), never the arrow alone;
  `NavPages` draws its own way back, with the name in its trail and in the button's label.

The protagonist:

- Name it before laying the screen out: the one thing the person opens this screen to see. A count of what is left, a
  balance, a total, the name of the thing in hand. If two things compete, the screen is two screens, or one of them is
  a supporting fact.
- Draw it with the part made for it. A figure with a target is a `ProgressRing size="lg"`: the figure inside the ring
  at 40px, what it is under it (`caption`). A figure alone is a `Metric size="lg"`, on the page itself
  (`variant="plain"`) or in its quiet card, with what it is counted in as its `unit`. The thing itself, seen, is a
  `MediaHero`: its name is the protagonist and a figure under it stays a supporting fact. A title is the `Heading size="page"` of the page, or a `FocusCard`.
- One on a screen, first in the content, with room around it (`Column gap="xl"`). Not in a row with other figures,
  and not in a `Card` among cards.
- Its supporting facts come right under it, smaller and quieter: a name in `Text variant="note"`, a value in
  `Text variant="strong"`, a `Progress size="sm"`. They are read after it, not with it.
- The rest of the screen is a plain list (`ItemList`): rows of one size, no card around each. The one row that asks
  for attention now takes the dot (`unread`), not a larger size.
- A screen that is only a list (an inbox, a search) has no figure to enlarge: its protagonist is the first row, and
  the name of the place in the bar. Do not invent a figure for it.
- `agents/examples/plate.tsx` is a screen built this way (the showcase's Kinetic theme example, as a phone), and
  `agents/examples/wallet.tsx` opens with its balance.

A feed of cards:

- A card is for a thing of the app that a person tells from the others at a glance: a meal, a trip, an article, a
  place. A screen of them, one under the other, is a feed. A setting, a task or a message is a row, not a card.
- Give each card its picture (`Card media={<Picture … />}`). It runs to the card's edges and the card's corner cuts
  it: over the rest (`mediaSide="top"`, with `ratio="wide"` when the card holds much under it) or beside it for the
  whole height (`mediaSide="start"`, when the card lists what the thing holds). A feed of cards with no picture is a
  list drawn with more boxes: use rows.
- Its head is the card's own: `title`, `description`, `end`. The title is the largest text in the card (16px,
  semibold at least), the description the quiet line under it (12px, two lines at most), `end` what is read with the
  title at the end of its line (a `Badge variant="secondary"`, an amount). Do not build the head from a `Cluster` and
  a `Heading`: the cards of a feed then differ from each other, and the title is one size with its text.
- The text of the card is small on purpose: 14px for what it holds and 13px for the amounts, with a finger too (a
  card with a head does not take the step of the text that is read). A phone then shows two cards whole, and the
  picture, not the text, is what fills the card. Do not enlarge it; what must be read at 16px is on the page the card
  opens.
- The picture is a photograph, or a drawing with as much in it. A flat placeholder in every card makes the feed look
  unfinished however the rest is set.
- What the thing holds is a `DescriptionList values="end"`: the names in the ink at the start, the amounts quieter at
  the far edge, in figures that line up. A second figure of each line (`note`: the energy of an ingredient after its
  weight) is a last column, smaller and quieter still. Three or four lines; the rest is on the page the card opens.
- The whole card is pressed (`onClick` or `href`) and opens what it shows, as a page (`Inspector`, `NavPages`). The
  title is the button, so the card is one stop; a card that is pressed holds nothing else to press.
- The feed lies on the quiet ground (`AppShell ground="quiet"`), so each card stands out by its fill and not only by
  its shadow. On that ground stand the cards and the headings between them; a control with a sunken track of its own
  (a `ToggleGroup`, a `SearchField`) goes in a bar or in a card. A view that is a list or a page of figures keeps the
  page's ground: an app sets `ground` by the view.
- 16px between the cards and at the sides (`Column gap="lg" pad="lg"`). One column on a phone; `Grid` gives more on a
  wide window.
- The plan of `agents/examples/plate.tsx` is a feed built this way, with the picture beside what a meal holds, and
  a press on a meal opens its page. `agents/examples/trails.tsx` is a feed with the picture over each card and one
  quiet line of facts under its head.

The head of a screen:

- On a phone a screen begins with its own name, large: `PageHead` in `AppShell titleBar`. The bar of a window
  (`TitleBar` with `ToolbarBrand`) says where one is inside an app among other windows; a phone shows one app, and
  the mark of the app on every screen and a breadcrumb take the place of the one thing a person looks for first.
- The app chooses between the two by the frame, not by the window: `useAppShell().sidebar === 'drawer'` is the
  narrow frame, where the views are tabs at the foot. Keep the `TitleBar` on a wide frame.
- `title` is the name of the place («Today», «Weekly plan»), not of the app. `description` is one quiet line: the
  date, the dates of the week, a count. Both are short; the title is cut at one line.
- `end` holds one or two actions on the screen, in the title's line: the app's solid action, a ghost icon button
  that closes or opens a menu. `start` is the way back, on a screen one arrived at from another.
- Under the title goes what belongs to the whole screen, as wide as the screen: a `DayStrip`, a `ToggleGroup fill`
  between two views of the same thing, a row of two buttons with the solid one last. Two rows at most: the head does
  not scroll away, and what is in it is taken from the content.
- On a long screen the head can follow the scroll: `collapse` makes it compact once the content has scrolled, and
  `stickyBar` shows a strip of the figures that went under it, which takes the view back to the top. The head keeps
  the room of its open form, so the content and what is under a finger do not move (`docs/patterns.md`, «The frame
  holds still, the content changes»).
- The head has the page's fill and no line under it. Over a list on the page it is the page's own beginning; over a
  feed on the quiet ground (`ground="quiet"`) its fill tells it from the feed.
- A week is a `DayStrip`: the seven days in one row, the chosen one filled, today with a dot, and under each name
  a figure of that day when there is one worth comparing across the week (the energy planned, the distance, how
  many). The content under it is the chosen day, which opens with its name as a heading (`Heading size="card"`) and
  a quiet line. More than seven days, or a month, is a `Calendar`.
- `agents/examples/trails.tsx` (chips in the head) and `agents/examples/records.tsx` (a `ToggleGroup fill` in the
  head, and a `TurntablePlayer` deck over the record's tracks) are two more apps built this way.
- `agents/examples/plate.tsx` has both heads: the title bar in a window, and on a phone a head for each view, the
  plan's with its two actions and the days of the week.
- A calendar read a day at a time is the same head over the hours of the chosen day: the month as the title, the
  search and the one solid action (a new event) at its end, the week as a `DayStrip` with how many events each day
  holds, and under it `Schedule view="day" header={false}`, which then draws neither its own toolbar nor the head of
  the day's column, since the strip already says the day and moves it. `agents/examples/hours.tsx`.
- A page about one thing done (a run, a trip), opened from a list, is a page of a `NavPages` stack: its head holds
  the way back at its start, its name, and one action on it (share) at its end, and a swipe from the edge goes back.
  Then the quiet line of when, the thing's picture in a `Card`, its few figures side by side (`Metric variant="plain"`,
  two or three), and its parts as rows: the splits of a run are a `Progress` each, on a line of its own under its name
  and its time so every bar starts and ends at the same place, the fastest in the accent and the others in one quiet
  colour, with «fastest» said in words. A last part of a kilometre says so in its name. The one solid action is at
  the foot (`AppShell actions`), over the tabs, which stay. `agents/examples/stride.tsx`.

The first screen:

- Before a person is in, an app asks for one thing: how to go on. `CoverLayout` is that screen: a picture as its
  ground, the name of the app at its head with the language and «Skip» at its sides, one sentence over the picture
  that says what the app is for, and at the foot a raised panel with the ways to go on («Continue with…», the one
  most people take solid, the others `outline`), the way in for who has an account and the small print. No fields:
  the address and the password are the next screen (`AuthForm`), and what the app needs to know of the person is
  asked after, one question a screen.
- The words over the picture are of one fixed colour (`ink`, light or dark), never the scheme's: choose a picture
  that is calm where the words lie, and say where it keeps its centre when a phone crops it (`focus`). No veil and
  no gradient is laid over it: its words are few and the picture is chosen for them. (A `MediaHero` takes any picture,
  so it brings a ground of its own for its words.) A photograph under a licence that asks for it shows its credit in the small print.
- A permission (alerts, the place) is asked on a screen of its own, with its reason, before the system's question,
  and «Not now» is as easy to press as the answer. A list that is empty at first says what goes there and how
  (`Empty` with one action). `agents/examples/farther.tsx` is the whole path: the first screen, the address, one
  question, the alerts, the home, an empty list, the profile and the plan that costs.

Actions:

- At most one solid primary action per region (R3). On a list it is the add button, last in the bar. On a page about one thing it
  is at the foot (`AppShell`'s `actions`, an `Inspector`'s `footer`), last, with the quieter ones before it. In a
  frame under 620px the buttons at the foot share its width, so each is as wide as a thumb: keep them to two or three.
- A destructive action is never where the thumb rests: in the menu, last, after a separator.
- After a routine reversible change, offer Undo in the notice. Z has no key on a phone, so the button in the notice is
  the way back: do not rely on the key alone.

Lists and rows:

- A quiet button at the edge of the page stands on the page's margin too: `Button edge="start"` (or `"end"`) moves it
  out by the room it has around its icon or its words, so the bell beside a title and the heart under a picture are
  on the line of the text, not 12px inside it. A quiet `Select` takes the same `edge`, and a side sheet's header puts
  its first line in a `SheetBar`: the sheet's close button stands at the end of that line, on its middle and on the
  content's end line, not in the corner 12px from the edges.
- One margin for the whole page. A list that stands in the page itself, not in a card or a sidebar, takes `flush`
  (`ItemList flush`): its words start on the line of the title and the text around it, and the fill of a pressed or
  chosen row reaches 12px past that line at each side.
- A row is two lines at most: a title cut with an ellipsis, a line under it, one fact at the end.
- A list read down its columns gives every row the same second line (`ItemRow ledger`): a first column of fixed width
  (a day, kept with a dash when there is none), then where the thing belongs with its dot, then one mark at the end.
  Every row is then the same height and the eye finds «when» and «where» at the same place on each. Facts that wrap
  (`facts`) give each row its own shape: keep them for a list of few rows, or for a wide one.
- Rows of more than one line are told apart by a line (`ItemList divided`): a hairline between one row and the next,
  as wide as the rows. Without it the gap between two rows is no wider than the gaps inside one, and a list of
  titles, details and labels reads as one block of text. A list of one-line rows needs none. The rows of a group
  come divided by themselves in `ItemGroup variant="raised"` (one card for the group, on the page) or `"quiet"`
  (flush, inside a card or a sheet). Give the groups of a long list `settle`, so the scroll rests on a whole heading.
- The search of a screen opens in the row under its title, in the room of what is there (`PageHead search`, with
  `searching` and the pressed button in `end`): the head keeps its height and the first row does not move.
- A list that scrolls is in groups whose heading stays (`ItemGroup sticky`), read as a title (`prominent`): the name of the group whose rows are on
  screen keeps the top of the list until the next one replaces it. The eight things that keep such a list in order
  are in `docs/patterns.md`, «A list read at a glance».
- The details under a title are one line. What does not fit is cut from the end, whole, and counted («+2»); it never
  wraps onto a second line and never pushes out the first detail (`OverflowList`). The row's page shows them all.
- A press on a row opens it. What else can be done to it is in its page, or in a menu at the end of the row. A swipe
  on a row is a shortcut for one of those, never the only way.
- Nothing appears only under the pointer. A button that a wide window shows on hover is always drawn here, or lives in
  the row's page.

Forms:

- Every field and picker (`Input`, `Select`, `SearchableSelect`, `Combobox`, `DateField`, `ChipsInput`) rises to 44px
  and 16px text on a coarse pointer; `Select`, `SearchableSelect` and `DateField` open as full-width bottom sheets with
  backdrop dismissal and safe-area room.
- For dense metadata or mobile detail sheets, group fields in `FieldGroup` + `FieldRow` instead of stacking 3:1
  bordered boxes: `variant="raised"` (one card with hairline rows) on a page or narrow cover sheet, or `variant="quiet"`
  (flush hairline rows, no card or shadow) inside a `Card`, `Sheet`, `Dialog` or inspector. Rows default their controls
  to `quiet` and drop duplicate leading icons (such as `DateField`'s calendar glyph).
- For standalone stacked forms: use `outline` (default) on login, signup and critical forms where explicit 3:1 boxes
  help scanning, or wrap the section in `<FieldDefaults variant="soft">` for a lighter borderless fill without repeating
  props. Reserve standalone `quiet` for controls already framed by a row, toolbar or heading.
- One column, the label above standalone fields (`FormField`), the error under it in words.
- Ask for the right keyboard: `type`, `inputMode`, `autoComplete`, `enterKeyHint`.
- Where speaking is quicker than a phone's keyboard, offer a `Dictation`: its button and the track of an `AudioPlayer`
  are 44px with a finger, and a `Transcript`'s stamps keep a 44px press area around their pill.
- A few choices are a segment control or radios, in sight. A `Select` is for more than five.
- The solid button is at the foot of the form or of the sheet, full width in a sheet.

What opens over the page:

- A short task (add, rename, pick) is a `Sheet` from the foot: one field, a few quick choices, one solid button.
- A `Dialog` is for a question that must be answered. A menu stays a menu.
- Ask once, in a dialog. A sentence that only matters before the first use (what is sent, and where) is not a line
  of the page. The first press asks it in a `Dialog` with the two answers, and the app remembers the answer: the
  next presses act at once.
- A hint (`Tooltip`) never opens under a finger: it holds no information that is nowhere else (it never did).
- For [feedback and overlays](screen-rules.md#feedback-and-overlays), keep the same information and decision
  across widths. The generated `Popover(label, body)` opens a bottom sheet on a phone. Keep its close button
  reachable without a swipe. A warning that needs attention stays visible in a `Note`.

Let a drag follow the finger. A sheet enters from its own edge. A new selection, a saved change or a progress
update can give brief feedback in place. Keep the next tap target steady and leave the result visible. Use the
same [motion settings](motion.md) as on desktop. Touch users need a visible way to act without hovering or swiping.

Places:

- A control that is on every page, or in every state, keeps its place (point 7 of «The idea»). A two-state switch
  stays where it is in both states: a `ToggleGroup`, whose words are as wide pressed as not, at the start of its row,
  not centred on a row whose other parts come and go.
- A tool that one view lacks keeps its place, empty: `ToolbarButton absent`, `ToolbarSearch absent`. Do not leave it
  out, or the tools after it move.
- What grows or changes length (a search that opens, the place's name in the brand, a count) sits next to a
  `ToolbarSpacer`, so it takes the spacer's room and not a tool's place. The solid action is last in the bar on every
  page, or at the foot on every page, never one and then the other.
- Tabs keep their order on every page; a tab that does not apply is disabled, not taken away.

### Checking a document on a phone

Keep the document workflow in a scrolling reading column. `ModelSelector` wraps its effort control onto a new row.
Short groups of choices stack when the labels need more room. Keep the question above the results so it stays in sight after a long answer.
Press a citation to read its source without leaving the answer. Keep `SourceList` available for longer passages.
`DocumentSearch` keeps the arrows at least 44 px apart on touch screens. Enter and Shift+Enter also move between matches.
Review the [Document desk](ai-documents.md) example with the keyboard open and make sure the active input, its
source and the action to verify it remain reachable.

### Recommended: a screen that has to fit

A screen where the user decides about one item at a time (sort, triage) does not scroll: the item, its fields and the
two answers are in sight together, so nothing the decision needs is out of view. It is `Page fit`.

```tsx
<AppShell contentLabel="Sort" bottomBar={tabs} actions={<><Button variant="outline" onClick={later}>Later</Button><Button onClick={accept}>Looks good</Button></>}>
  <Page fit header={<ToggleGroup aria-label="Stage" value={stage} onValueChange={setStage}>…</ToggleGroup>}>
    {/* The item: its title, its fields, a row of quick picks. */}
  </Page>
</AppShell>
```

- The page is as tall as what is seen less the bars: in an `AppShell` the frame has taken its bars away already; on a
  page of its own it is `--fit-height` (`--app-height` less `--bottom-bar-room`), and it must then be the only block of
  the page. Never `100vh`: while the browser shows its address bar, `100vh` is taller than the screen, and a page that
  fits still scrolls.
- The head (`header`: the switch, a count) and the foot (`footer`, or the frame's `actions`: the two answers, the solid
  one last, R3) keep their height. The body is what gives way: with a large text, a small phone, the keyboard open or
  a phone lying down it scrolls inside itself, and the document never does. The document does not bounce or pull to
  refresh while the page is shown.
- Short fields (a day, a duration, a list) sit two to a row; a long one (the title, a note) keeps the whole width.
  It is the one exception to the single column of «Forms».
- Quick picks are one row that scrolls sideways, not rows that wrap: the next chip peeks at the edge, and that is the
  sign there are more.
- Where it fails: a head and a foot taller than the screen together (160% text on a phone lying down) leave the body
  no room, and then the frame's content scrolls (in an `AppShell`) or the document does (alone). Keep the head to one
  line and the foot to one row of answers. A fit page outside a frame with something above it (a header of the app's
  own) is taller than the screen: put that in `header`.
- Measure it at 360x640 and at 411x741, lying down (741x411), with the text at 130% and 160% and with the keyboard
  open: the document does not scroll (`document.documentElement.scrollHeight === innerHeight`), and both answers are
  in sight.

## Heights and orientation

A height is the host's, never a guess. The page runs in a browser tab, a Custom Tab, an installed app, a web view or
a window, and each of them takes a different part of the screen, which changes while the page is open: the bars
slide, the keyboard opens, the phone turns. What the toolkit measures and what an app decides:

| Measure | What it is | Where it misleads |
|---|---|---|
| `100vh` | The height with the browser's bars gone (the largest) | Taller than the screen while the address bar shows: a page that fits it scrolls |
| `100dvh` | Follows the bars as they slide | Not the keyboard (by default it stays); not every host updates it. The toolkit's value before a script runs |
| `visualViewport.height` | What the browser says it shows now: what the bars and the keyboard leave; times its `scale` it is in layout px | Nothing on a server. `useAppHeight` reads it and writes `--app-height` |
| `env(safe-area-inset-*)` | The room the device keeps at an edge (notch, status bar, gesture bar), with `viewport-fit=cover` | At the foot it is live: from Chrome 135 on Android the gesture bar slides away while the page scrolls, and the inset with it. Never size anything with it |
| `env(safe-area-max-inset-bottom)` | The most the foot's inset can be (Chrome 135 and later) | Only Chrome; the toolkit falls back to the live inset, then 0 (`--safe-area-max-inset-bottom`) |
| `interactive-widget` | In the viewport meta: what the keyboard resizes. `resizes-visual` (the default from Chrome 108): only the visual viewport, so `dvh` and `fixed` bars stay and the keyboard covers the foot. `resizes-content`: the page itself | Not read by WebView; Safari does not read it either (not from the pages below) |
| Text scale | Mobile browsers leave the system's text size out by default; `<meta name="text-scale" content="scale">` lets `rem` follow it | Everything in `rem` grows taller: a screen that fits must give way, not assume |

By host. What is said of Chrome comes from four pages of developer.chrome.com, read on 2026-11-23 and to be read again
when Chrome changes: <https://developer.chrome.com/docs/css-ui/edge-to-edge> (the gesture bar, the live and the
maximum inset), <https://developer.chrome.com/blog/viewport-resize-behavior> (the keyboard, `interactive-widget`),
<https://developer.chrome.com/blog/url-bar-resizing> (`100vh` and the address bar) and
<https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale> (text scale). The
rows of the Custom Tab, the WebView's keyboard and iOS Safari are not from them: they are as these hosts are known,
not measured here.

| Host | Bars | Keyboard | Safe areas |
|---|---|---|---|
| Chrome tab, Android | The address bar slides away while the document scrolls; `100vh` is the height without it | Covers the foot (`resizes-visual`); `visualViewport` shrinks | With `viewport-fit=cover`, from 135 the page goes under the gesture bar, whose inset is live; the maximum is fixed |
| Custom Tab, Android | The opening app's toolbar at the top | As a Chrome tab | As a Chrome tab |
| Installed app (PWA), Android | No address bar: `100vh`, `100dvh` and what is seen agree, the keyboard apart | As a Chrome tab | As a Chrome tab |
| WebView, Android | The host app sizes it; `interactive-widget` does nothing | What the host app asks of Android (resize or pan) | What the host app passes on |
| Safari, iOS | The bars shrink while the document scrolls; `100vh` is the height with them small | Covers the page and may pan it (`visualViewport.offsetTop`) | Notch and home indicator; no maximum: the live inset, which does not slide |

The toolkit does, with no code of the app's: the frame's height (`AppShell`, `useAppHeight`, `--app-height`); its
edges where it is the whole screen; the room of its bottom bar (`--bottom-bar-room`); its thin bars on a short window
(`short:`); a page that fits (`Page fit`, `--fit-height`); the notices above the bar; `ScrollArea bounded` at about
half of what is seen.

The app decides: the viewport meta (`viewport-fit=cover`, and `interactive-widget` if the keyboard should resize the
page); whether to let the system's text size in (`text-scale`); the room of a bar of its own; and what a screen shows
when the keyboard is open (the bottom bar stays above it, in the frame).

## Layouts

Seven screens of one small app. The gallery shows them as states of the same app, so a press on a row, the plus and a
tab move between them. Beside the phone, the conditions to try the screen that fits in: a frame 480, 640 or 741px
tall, the text at 100, 130 or 160%, the keyboard open, the phone lying down.

**List.** The first screen: what there is to do, in one column (`ItemList`, `ItemRow`). The views are tabs at the
foot; the one solid action (add) is last in the bar. The spot marks today (R2). An empty list says so and names the
way to add (`Empty`).

The eleven ways to move around an app on a phone, when each fits and the parts that make it, are in
`docs/patterns.md`, «Eleven ways to move around».

**Detail as a page.** What a wide window shows in the inspector is a page of its own on a phone: the title, the
facts, the text, the few controls. The bar says the way back by its name. The actions are at the foot, the solid one
last. An app that keeps its details in the `Inspector` gets this page by itself: under 620px the inspector covers the
frame, with the way back at the start of its head. The actions on what it shows go in its `footer`, since it covers
the frame's own.

**Capture sheet.** Adding is a sheet from the foot: one field, a few quick choices, one solid button. A swipe down
closes it, and the list behind it has not moved. Enter on the keyboard does what the solid button does.

**Board, one lane.** One lane at a time, chosen from a `ToggleGroup` that shows how many each one holds. The lane is
on the quiet fill, the cards raised with the smallest shadow (R4). A press on a card opens it as a page.

**Feed of cards.** The things of the app, one card each on the quiet ground (`AppShell ground="quiet"`): the picture
to the card's edge, the name, a quiet line, what it holds. A press on a card opens it as a page. The bars at the head
and at the foot keep the page's fill, so the feed is told from them.

**A week.** The head of the screen (`PageHead`) holds the name of the week, its dates, its one or two actions and
the days in a row (`DayStrip`); under it the chosen day: its name, a quiet line of its totals, and its things as a
feed of cards or a list. A press on another day changes what is under the head and nothing in it.

**Settings page.** One column. Each choice is a row at least 48px tall with its name at the start and its control at
the end; it takes effect at once, with no Save button, unless it can fail. The rest sits under Advanced (R13).

**Focus.** The screen a phone is best at: one thing, how many are left, the way out. No tabs and no menu. The actions
are at the foot: skip, later, done. It is the screen where the accent has the least to compete with.

**A screen that fits.** Sorting what came in, one item at a time (`Page fit`): at the head a two-state switch that
stays where it is in both states and a line of progress, in the body the item in a card that gives way, at the foot
the answers, the solid one last. The document never scrolls; the card does, when it must.

A task in steps (`Steps`) is a column on a phone, with Back and Continue at the foot.

## Examples

The frame of a phone app with a few views: tabs at the foot, the solid action last in the bar, the notices above the
bottom bar. The frame takes its height and its edges by itself, and tells the notices how tall the bar is.

```tsx
import { Column, Icon } from '@acaprino/sigrid/primitives'
import { ItemList, ItemRow, Toasts } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '@acaprino/sigrid/layout'

function Tasks() {
  const [view, setView] = useState('today')
  return (
    <>
      <AppShell
        contentLabel="Today"
        titleBar={
          <TitleBar>
            <Toolbar aria-label="Tasks">
              <ToolbarBrand name="Tasks" page="Today" />
              <ToolbarSpacer />
              <ToolbarButton label="New task" variant="default" icon={<Icon name="plus" />} onClick={add}>
                New task
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        }
        bottomBar={
          <BottomTabs aria-label="Views" value={view} onValueChange={setView}>
            <BottomTab value="today" icon={<Icon name="now" />}>Today</BottomTab>
            <BottomTab value="board" icon={<Icon name="structure" />}>Board</BottomTab>
            <BottomTab value="settings" icon={<Icon name="settings" />}>Settings</BottomTab>
          </BottomTabs>
        }
      >
        <Column pad="sm">
          <ItemList aria-label="Tasks">
            {tasks.map((task) => (
              <ItemRow key={task.id} title={task.title} description={task.list} meta={task.due} onClick={() => open(task)} />
            ))}
          </ItemList>
        </Column>
      </AppShell>
      <Toasts items={notices} durationMs={6000} onDismiss={dismiss} />
    </>
  )
}
```

A tool that one view lacks keeps its place, so the plus at the end of the bar never moves:

```tsx
<ToolbarSpacer />
<ToolbarButton label="Labels" icon={<Icon name="labels" />} absent={view === 'settings'} onClick={showLabels} />
<ToolbarButton label="New task" variant="default" icon={<Icon name="plus" />} onClick={add}>New task</ToolbarButton>
```

The detail as a page: the same frame with the content swapped, the way back in the bar and the actions at the foot.
The way back is the `back` icon with the name of the place it returns to, which stays on a narrow bar (`keepWord`).

```tsx
<AppShell
  contentLabel={task.title}
  titleBar={
    <TitleBar>
      <Toolbar aria-label="Task">
        <ToolbarButton label="Back to Today" icon={<Icon name="back" />} keepWord onClick={close}>
          Today
        </ToolbarButton>
      </Toolbar>
    </TitleBar>
  }
  actions={
    <>
      <Button variant="outline" onClick={later}>Later</Button>
      <Button onClick={complete}>Done</Button>
    </>
  }
  bottomBar={tabs}
>
  <Column gap="md" pad="lg">…</Column>
</AppShell>
```

Done at once, with the way back in the notice:

```tsx
const complete = (task: Task) => {
  markDone(task.id)
  show({ id: task.id, text: `Completed «${task.title}»`, undo: { onClick: () => markOpen(task.id) } })
}
```

The capture sheet, from the foot:

```tsx
<Sheet open={adding} onOpenChange={setAdding}>
  <SheetContent side="bottom">
    <SheetHeader>
      <SheetTitle>New task</SheetTitle>
    </SheetHeader>
    <Column gap="lg" pad="lg">
      <FormField label="What is there to do?">
        <Input value={draft} onChange={(event) => setDraft(event.target.value)} enterKeyHint="done" />
      </FormField>
    </Column>
    <SheetFooter>
      <Button onClick={add}>Add</Button>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

What belongs to a finger on a small screen, and only that, asks `usePhone()`:

```tsx
const phone = usePhone()
return <TaskRow task={task} swipe={phone ? { end: archive } : undefined} />
```

## Before a release

- Open every screen at 320px, 390px and 430px wide, with a coarse pointer (the browser's device mode): no row of
  controls scrolls sideways (a row of quick picks does, on purpose), no word is cut where it is the only name of a
  thing.
- At 320px, on every screen, `document.documentElement.scrollWidth === innerWidth`. One thing too wide widens the
  whole page: a long string that cannot wrap, `whitespace-nowrap` with `shrink-0` in a flex row, a grid track without
  `minmax(0, 1fr)`. Chrome on Android then draws the `fixed` bars on the widened page, and the bottom bar is cut off.
- Nothing is `100vh` or `h-screen` tall: the frame and `Page fit` take the height of what is seen.
- Each screen that must fit, at 360x640 and 411x741, lying down, with the text at 130% and 160%, and with the
  keyboard open: `document.documentElement.scrollHeight === innerHeight` (the document does not scroll), the answers
  are in sight, and only the body scrolls.
- Go from page to page and from state to state: the bar at the foot, the tools of the head and every switch stay
  where they were.
- Each region has at most one solid primary action. When present, it is within thumb reach or last in the bar.
- Look at each screen for a second and look away: say what it was about. If the answer is a list of parts of the
  same size, the screen has no protagonist. Make one thing the largest, or take parts away.
- On a feed of cards: every card has its picture or none has, the titles are the largest text in their cards, and the
  feed is on the quiet ground. Squint: the cards are told from the ground and from each other.
- Under 620px each screen begins with its name (`PageHead`), not with the app's mark and a breadcrumb, and the name
  is the largest text in the head.
- Every action has a way that needs no hover, no key and no swipe.
- Pass the five native tests on device with motion enabled. (1) Drag halfway back from the leading edge and release — follows the thumb 1:1
  and settles smoothly; (2) scroll a list and tap the active tab — scrolls back to the top; (3) pull a bottom sheet
  halfway down and release — settles on a spring without jumping; (4) tap every text box — the screen never zooms; (5)
  press and hold a button or row — reacts the instant the finger lands with no callout or delay.
- Do something and undo it from the notice.
- Repeat the swipe and sheet checks with motion off and with the system's reduced-motion preference on.
  The gesture still tracks the finger. Check that release, cancellation and Back reach the right state without
  an animated settle. Repeat in the dark scheme.

## Not there yet

What a phone app still writes by itself, or has to know. Each is a decision for the toolkit, not a rule:

- With the keyboard open the frame is as tall as what is left above it (`--app-height`, `--app-offset-top`,
  `data-keyboard-open`), so its bottom bar stays in sight above the keyboard unless the app hides it when
  `data-keyboard-open` is present.
- `short:` follows the window's height, not the frame's: a frame in a short box of a tall window keeps its 48px bar.
- The measures were checked in tests (jsdom) and in headless Chrome with touch emulation; not on a real phone, a Custom
  Tab, Samsung Internet or iOS Safari.
- The `status` and `footer` strips take the 44px floor of a control with a finger, though nothing in them is pressed.
- Pull to refresh is `ScrollArea`'s only (`onRefresh`): a list that is the content of `AppShell` or the body of a
  `Page` has no pull gesture, and offers its refresh as a tool.
- The fade before a floating bar is the frame's (`PillBar` in `AppShell bottomBar`). A `PillBar` that stands by itself,
  fixed over a scroller of the app's, has none: the toolkit does not know what scrolls under it.
- `DESIGN.md` still lists the measures at phone widths as unresolved (`x-zsd.unresolved`), and does not name this
  guide: the file is near the size its lint allows. The table above is a first record of the measures.
