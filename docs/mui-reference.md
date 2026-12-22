# MUI Core and MUI X: a comparative reference

This page compares Sigrid with MUI's libraries, to find what Sigrid could take as inspiration for its tokens, its
rendering and its components. It is a reference, not a decision: nothing of MUI is in the package, no code, recipe,
style or asset was copied, and every gap below is a proposal for the owner. The [provenance register](component-provenance.md)
lists MUI with the other design systems Sigrid has drawn on.

## What was read

Live documentation, read on 2026-12-04. The pages showed **Material UI v9.6.0** and **MUI X v9.19.0**.

- MUI Core: [overview](https://mui.com/core/), [all Material UI components](https://mui.com/material-ui/all-components/).
- Material UI theme: [default theme](https://mui.com/material-ui/customization/default-theme/),
  [typography](https://mui.com/material-ui/customization/typography/), [spacing](https://mui.com/material-ui/customization/spacing/),
  [shape](https://mui.com/material-ui/customization/shape/), [breakpoints](https://mui.com/material-ui/customization/breakpoints/),
  [z-index](https://mui.com/material-ui/customization/z-index/), [transitions](https://mui.com/material-ui/customization/transitions/),
  [CssBaseline](https://mui.com/material-ui/react-css-baseline/).
- MUI X: [Data Grid](https://mui.com/x/react-data-grid/) and [pricing](https://mui.com/pricing/),
  [Date and Time Pickers](https://mui.com/x/react-date-pickers/), [Charts](https://mui.com/x/react-charts/),
  [Tree View](https://mui.com/x/react-tree-view/) and its [selection](https://mui.com/x/react-tree-view/simple-tree-view/selection/).
- Already recorded before this review: MUI X Scheduler, the source of the finish of `Schedule`'s timeline (see the
  [register](component-provenance.md#component-inspiration-recorded-in-design-decisions)).

Not read, so not claimed here: the per-variant values of MUI's typography (size, weight, line height, letter spacing),
the exact font-smoothing properties of `CssBaseline`, the tier of each Data Grid feature, the field sections and time
views of the pickers, and the Rich Tree View's checkbox selection.

## How to read it

MUI is a general library on Google's Material Design; Sigrid is an ADHD-first system with owner rules (R1 to R15 in
[DESIGN.md](../DESIGN.md)). A gap is only worth closing when it passes those rules: one guiding accent, at most one solid
primary per region, user colours as 8px dots, no app-drawn gradients and no idle loops on controls. Where MUI does something
the rules forbid, the row says so and the item is in [Left out on purpose](#left-out-on-purpose).

Marks: **Even** (Sigrid already covers it), **Gap** (worth doing), **Owner** (it touches a rule or a past decision: the
owner decides), **Out** (left out on purpose).

## Tokens and base rendering

| Area | MUI (read) | Sigrid (source) | Mark |
|---|---|---|---|
| Type scale | 13 named variants: h1–h6, subtitle1/2, body1/2, button, caption, overline; Roboto; 14px base in rem | Named roles `title-lg` to `label-sm`, `reading`, `code-sm` ([DESIGN.md](../DESIGN.md)); `--text-2xs` to `--text-4xl` in rem, negative letter spacing from 18px up ([theme.css](../src/styles/theme.css)) | Even. Sigrid's tightening of large titles is finer than MUI's defaults as documented. |
| Font | Roboto, one family | Instrument Sans, Inter fallback, IBM Plex Sans as an option, platform mono | Even |
| Smoothing | `CssBaseline` turns on font smoothing (values not read) | `-webkit-font-smoothing: antialiased` and, from 2026-12-04, `-moz-osx-font-smoothing: grayscale` on the body ([theme.css](../src/styles/theme.css)) | Done. The second property is for Firefox on macOS; it was not seen in a Firefox, only in the built stylesheet. |
| Bold | `b` and `strong` take the theme's bold weight | From 2026-12-04 a bare `b` or `strong` is semibold (600), the heaviest of R7's three weights, where the browser's `bolder` asked 700. Measured in Edge on Windows: the bundled fonts draw 700 exactly as 600, with synthesis on or off, so no bold is faked and `font-synthesis-weight` would change nothing; only the system's font drew a fourth weight. | Done. IBM Plex Sans and Inter have no italic face, so their italic is a slant the browser makes; turning it off would leave emphasis upright, so it stays. |
| Text size on rotate | `CssBaseline` | Tailwind 4 preflight sets `-webkit-text-size-adjust: 100%` | Even |
| Colour scheme | `enableColorScheme` writes `color-scheme` on `html` | `color-scheme: light dark / light / dark` by mode ([theme.css](../src/styles/theme.css)) | Even |
| Box sizing | `border-box` everywhere | Tailwind 4 preflight | Even |
| Spacing | Base 8px, `theme.spacing(n)` | 4px grid, named steps 2–32px, density sets of controls and pads | Even. Sigrid's 4px grid is finer; MUI's 8px base is not a target. |
| Radius | One value, 4px | Soft 4/6/10, sharp 2/4/6, round 6/10/14, concentric containers (R7) | Even. Sigrid is richer. |
| Elevation | 25 shadow levels | Five layered levels, light and dark, monotonic (R4) | Out: 25 levels would break the monotonic elevation rule. |
| Breakpoints | xs 0, sm 600, md 900, lg 1200, xl 1536 | One width, `md` 860px, and container-based layout (`AppShell` steps) | Owner. A second step near 1200px could serve wide inspectors; nothing in the apps asks for it yet. |
| Z-index | Eight named layers (app bar 1100 to tooltip 1500) | Frame overlay 40, overlay 50 plus 3 per stacked layer, notices 1000 | Even. Sigrid's stacking by index is safer than fixed numbers. |
| Motion | Seven durations (150–375ms), four curves, `reducedMotion: never / system / always` | Fluent 2 durations 100–200ms, named movements, two springs, works with motion off ([motion registry](../src/internal/motion-registry.ts)) | Even. Sigrid's durations are shorter on purpose (calm). |

## Material UI components

| Material UI | Sigrid | Mark |
|---|---|---|
| Autocomplete | `Combobox`, `SearchableSelect`, `ChipsInput` | Even |
| Button, Toggle Button | `Button` (variants, busy state), `ToggleGroup` | Even |
| Button Group | `ToolbarGroup`, `InputGroupButton` | Even |
| Checkbox, Radio Group, Switch, Slider, Select, Text Field | `Checkbox`, `RadioGroup`, `Switch`, `Slider`, `Select`, `Input` with `FormField` | Even |
| Number Field (new in MUI) | `NumberField` for small quantities, `DurationField`; other numbers are plain `Input` | Even since 2026-12-22, without PageUp and PageDown (Shift and an arrow move by ten steps). |
| Rating | — | Gap, low. Only if an app rates things. |
| Transfer List | — | Out: two lists and arrow buttons; a `SearchableSelect` with checks does the job with less. |
| Floating Action Button, Speed Dial | — | Out: a floating button competes with the one primary action of a screen (R3). |
| Avatar, Badge, Chip, Divider, Icons, List, Table, Tooltip, Typography | `Avatar`/`AvatarGroup`, `Badge`, `ChipStrip`, `Separator`, `Icon`, `ItemList`, `Table`, `Tooltip`, `Text`/`Heading` | Even |
| Alert | `Note` (tones), `FocusCard` | Even |
| Backdrop, Dialog, Snackbar | Dialog dim backdrop, `Dialog`/`ConfirmDialog`, `Toasts` | Even |
| Progress, Skeleton | `Progress`, `ProgressRing`, `ProgressSegments`, `Skeleton`, `Loading` | Even |
| Accordion | `Disclosure`, `Collapsible` | Even |
| App Bar, Drawer, Bottom Navigation, Tabs, Menu | `Toolbar`/`TitleBar`, `Drawer`/`Sheet`, `BottomTabs`, `Tabs`/`DocumentTabs`, `DropdownMenu`, `ContextMenu` | Even |
| Menubar (new in MUI) | `Menubar` | Even |
| Card, Paper | `Card`, `Panel` | Even |
| Breadcrumbs | — | Gap: a path of places for a file tree or a wiki, the last one the current page, folding the middle into a menu when narrow (the pattern of `OverflowList`). |
| Link | Links inside `Prose` and `Markdown` only | Gap, small: an inline `Link` primitive with the accent text colour (R9), its focus ring (R8) and an external mark. |
| Pagination | `ToolbarPager` | Owner: Sigrid scrolls and virtualises; a numbered pager only if a server-paged list needs it. |
| Stepper | `Steps`, `Wizard` | Even |
| Box, Container, Grid, Stack | `Column`, `Cluster`, `Grid`, `Split`, `Page`, `Section` | Even |
| Image List, Masonry | `Thumbnail`, `AttachmentsSection`, `Lightbox` | Out until an app shows a gallery. |
| Timeline (lab) | — (`Schedule` has a timeline of dates, not of events in a history) | Gap: an activity history (who did what, when), a column of rows with a time and an 8px dot (R10). |
| Popover, Popper, Portal, Click-Away, Modal, Transitions, `useMediaQuery`, Textarea Autosize | `Popover`, `HoverCard`, Ark UI positioning, internal portal, the motion registry, `AppShell` steps, `Textarea` | Even |

## MUI X

### Data Grid against `DataTable`

`DataTable` already has: sorting by one column (three states, `aria-sort`), one current row (R1), a column of checks
with "all" and `mixed`, groups and levels that fold, sticky headings and group rows, virtual rows, full keyboard and,
since 2026-12-04, columns a person resizes, hides and pins. An app that needs more drives TanStack Table itself, as the
[source](../src/assemblies/DataTable.tsx) says.

| Data Grid feature | `DataTable` | Mark |
|---|---|---|
| Column resizing and autosizing | `resizable`, `columnWidths` | Even since 2026-12-04: a handle in the heading, keyboard steps, a double press that fits the content. With virtual rows the fit reads only the rows in the page. |
| Column visibility (columns panel) | `hiddenColumns`, `DataTableColumnsMenu` | Even since 2026-12-04: a menu of checks the app puts in its own bar. |
| Quick filter, header filters | `FilterBar` and `FilterPopover` exist beside the table | Gap, medium: a ready link between `FilterBar` rules and the rows, so an app does not write it. |
| Column pinning | `pinFirst` | Even since 2026-12-04 for the first column and the checks. Pinning at the end, or any column, is not there. |
| Density toggle | Density is app-wide (compact, normal, large) | Even: per-table density would make two densities on one screen. |
| Cell and row editing | — | Owner: in Sigrid a row opens to edit; editing in the cell is a different model. |
| Copy to clipboard, CSV export, print | — | Gap, low: copy the chosen rows as tab-separated text; CSV from the same columns. |
| Pagination | Virtual rows | Owner, as for Material UI's Pagination. |
| Row reordering | `ReorderList` exists elsewhere | Gap, low: only with manual order. |
| Row grouping, aggregation, pivoting, tree data, master detail | Groups and levels yes; aggregation no | Gap, low: a total in the group row (`groupCell` can already show it). |
| Excel export, formulas, AI assistant, charts integration | — | Out: product features, not a design system's. |

### Date and Time Pickers against `DateField`

`DateField`, `DateRangeField` and `DateTimeField` already have: a calendar of one or two months, a range with its
hover tint, quick picks (`dayPicks`, `rangePicks`, `pastRangePicks`: MUI's "shortcuts"), bottom sheets on phones,
locale words.

| Pickers feature | Sigrid | Mark |
|---|---|---|
| Field typed by sections (day, month, year as separate parts, arrows change one part) | A button with the field's form that opens the calendar; a date is not typed ([DateField](../src/components/DateField.tsx)) | Gap, medium: faster from the keyboard; the button and its calendar stay for the pointer and phones (R14). |
| Time picker, time range | `DateTimeField` | Gap, medium: a time on its own (an alarm, a reminder) without a date. |
| Validation messages (min, max, disabled days) | `min`, `max`, `disabled` | Even |
| Timezones and calendar systems | Locale only | Out until an app needs them. |

### Charts against `Chart`, `Heatmap`, `Treemap`, `Sparkline`

Sigrid draws bar, line, area, pie and radial bar charts on Recharts, with series from the theme, flat fills, legends of
8px dots and animation off; plus `Heatmap`, `Treemap` and `Sparkline`.

| Charts feature | Sigrid | Mark |
|---|---|---|
| Scatter | — | Gap, low |
| Gauge | Radial bar | Even |
| Radar, funnel, sankey, candlestick | — | Out until an app needs one. |
| Highlighting (hover a series, the others fade) | — | Gap, medium: a calm way to read one series among several; no motion beyond the fade. |
| Zoom, pan, brush | — | Gap, low: long time series only. |
| Export (image) | — | Gap, low |
| Axis, legend, tooltip, stacking, labels | Yes | Even |

### Tree View against `Tree`

`Tree` already has: Ark UI's TreeView keyboard, lazy children with a «Loading» state and retry, a filter that keeps
the path to a find, a fact and a count on every row, right-to-left.

| Tree View feature | `Tree` | Mark |
|---|---|---|
| Multi-selection, checkbox selection, propagation to parents (`indeterminate`) | One row chosen, never several, by design | Owner: a tree of checks (choose folders to sync) is a real need; it would be a separate mode, not a change of the default. |
| Label editing (rename in place) | — | Gap, medium: F2 or a double press renames a row, Enter keeps, Escape restores. |
| Drag to reorder and move | — | Gap, medium: move a file into a folder; `ReorderList`'s drag and the board's drop preview exist to build on. |
| Virtualization | — | Gap, low: trees of thousands of rows. |

## Prioritised gaps

Ordered by what they bring for the work they take. Each needs the owner's yes before it is built.

1. **Rendering. Done on 2026-12-04**: Firefox's smoothing on macOS and a semibold `b` and `strong`, in
   [theme.css](../src/styles/theme.css). A rule against faked bold was measured and left out: nothing fakes one.
2. **`DataTable` columns. Done on 2026-12-04**: resizing with a fit on a double press, column visibility with its
   menu, a pinned first column, in [DataTable](../src/assemblies/DataTable.tsx). The widths are a plain record and not
   TanStack Table's state: the component draws its columns itself and uses the library for the sorting.
3. **`NumberField`. Done on 2026-12-22**: on Ark UI's Number Input, styled on Sigrid's field tokens like the other
   fields, in [number-field.tsx](../src/primitives/number-field.tsx).
4. **`Breadcrumbs` and `Link`.** Small primitives that every app with depth or with prose needs.
5. **`Tree` editing.** Rename in place, then drag to move.
6. **`DataTable` filter wiring.** `FilterBar` rules applied to rows, and copy as text.
7. **Pickers.** A time field on its own; then a field typed by sections.
8. **Charts.** Series highlighting; then scatter.
9. **Activity `Timeline`.** When an app shows a history.

Owner questions: a checkbox mode for `Tree`; a numbered pager for server-paged lists; cell editing in `DataTable`; a
second breakpoint near 1200px.

## Left out on purpose

- Material Design's look: Roboto, the ripple, filled text fields, 25 shadow levels, the 8px spacing base.
- Floating Action Button and Speed Dial: a floating primary action competes with R3.
- Transfer List, Masonry, Image List, the advanced charts and the Data Grid's product features (Excel export,
  formulas, AI assistant, pivoting), until an app asks for them.
- Coloured, tinted bars and chips for user data: Sigrid keeps a user's colour as an 8px dot (R10), as already decided
  for the Scheduler.
