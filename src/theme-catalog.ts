// The shape of a theme definition, and the fonts. The toolkit ships no themes: each app passes its own definitions
// and the engine (theme-engine.ts) derives every colour from them, guaranteeing the contrast
// thresholds. Four things make a theme: the tint of the grays (`hue`) and how strong it is (`chroma`), the accent
// (saturation and hue) and the sidebar: `tenue` (light, the tone of the app's ground), `scura` (a near-black, almost
// neutral column in both schemes) or `piena` (in the theme's colour, with a calm tinted selected row). Optional: a strong
// `fill`, a `second` colour for the selection, or a curated palette's own `surfaces`.

export type SidebarKind = 'tenue' | 'piena' | 'scura'
export const SIDEBAR_KINDS = ['tenue', 'piena', 'scura'] as const satisfies readonly SidebarKind[]
export function isSidebarKind(value: unknown): value is SidebarKind {
  return (SIDEBAR_KINDS as readonly unknown[]).includes(value)
}

/**
 * How round the corners of a theme are. The three nested levels (what sits inside a control, a control, what holds
 * controls) move together, so a preset is a choice of character, not three free numbers: `square` 0/0/0px (no
 * corner anywhere: a terminal, a trading desk), `sharp` 2/4/6px, `soft` 4/6/10px (the default),
 * `round` 6/10/14px. A theme chooses its own with `ThemeDef.shape`.
 */
export type ThemeShape = 'square' | 'sharp' | 'soft' | 'round'
export const THEME_SHAPES = ['square', 'sharp', 'soft', 'round'] as const satisfies readonly ThemeShape[]
export const DEFAULT_SHAPE: ThemeShape = 'soft'
/** The corner radii of each shape, in px: l1, l2, l3. */
export const SHAPE_RADII: Readonly<Record<ThemeShape, readonly [number, number, number]>> = { square: [0, 0, 0], sharp: [2, 4, 6], soft: [4, 6, 10], round: [6, 10, 14] }
/** The corner radii of a theme in px (`ThemeDef.radii`). */
export interface ThemeRadii {
  readonly sm: number
  readonly md: number
  readonly lg: number
  readonly xl: number
  readonly button?: number | undefined
  readonly chip?: number | undefined
  /** Checkbox corner in px. Defaults to sm, or a circle under tactile chrome. */
  readonly checkbox?: number | undefined
}
export function isThemeRadii(value: unknown): value is ThemeRadii {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  const whole = (n: unknown, most: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= most
  // Buttons, chips and checkboxes can be fully round. The four scale steps stay within 64px.
  return whole(r.sm, 64) && whole(r.md, 64) && whole(r.lg, 64) && whole(r.xl, 64) &&
    [r.button, r.chip, r.checkbox].every((radius) => radius === undefined || whole(radius, 9999))
}

export function isThemeShape(value: unknown): value is ThemeShape {
  return (THEME_SHAPES as readonly unknown[]).includes(value)
}

/**
 * How raised surfaces, edges and control surfaces are drawn (`ThemeDef.elevation`):
 * - `layered` (default): machined control bevels and layered contact + ambient shadows.
 * - `hairline`: crisp 1px `--color-line` edges with soft diffused light elevation and subtle top button highlight.
 * - `soft`: top specular hairline with soft diffused card drop, flat solid buttons and inset outline hairlines.
 * - `anodized`: inset 1px `--color-line` edges with anodized top rim, 45° machined card chamfers and phosphor dark primary edge.
 * - `flat`: hard 1px `--color-line` edges everywhere with flat controls and compact float shadows.
 */
export type ThemeElevation = 'layered' | 'hairline' | 'soft' | 'anodized' | 'flat'
export const THEME_ELEVATIONS = ['layered', 'hairline', 'soft', 'anodized', 'flat'] as const satisfies readonly ThemeElevation[]
export const DEFAULT_ELEVATION: ThemeElevation = 'layered'
export function isThemeElevation(value: unknown): value is ThemeElevation {
  return (THEME_ELEVATIONS as readonly unknown[]).includes(value)
}

/**
 * Inner room of pages, cards and panels (`ThemeDef.room`): `tight` (8px), `snug` (12px cards / 16px pages),
 * `compact` (16px cards and pages), `regular` (default: 16px cards / 24px pages), or `airy` (24px cards / 32px wide pages).
 */
export type ThemeRoom = 'tight' | 'snug' | 'compact' | 'regular' | 'airy'
export const THEME_ROOMS = ['tight', 'snug', 'compact', 'regular', 'airy'] as const satisfies readonly ThemeRoom[]
export const DEFAULT_ROOM: ThemeRoom = 'regular'
export function isThemeRoom(value: unknown): value is ThemeRoom {
  return (THEME_ROOMS as readonly unknown[]).includes(value)
}

/**
 * Typographic hierarchy preset (`ThemeDef.typeScale`): it tunes the typographic roles every title, label, button and
 * figure of the toolkit reads (`display`, `title`, `heading`, `subheading`, `headline`, `card`, `figure`, `label`,
 * `button`: size, interlinea, tracking, weight and case, as `--type-<role>-*` variables in styles/theme.css):
 * - `default`: Sigrid standard 7-step UI scale (12–24px, weights 400–600).
 * - `desktop`: 13px controls and 12px labels at a fine pointer. Touch and larger text keep their own scale.
 * - `dense`: compact 13px card titles for dense analytical panes.
 * - `editorial`: tight `-0.02em` heading tracking, crisp 18px panel titles and muted table headers.
 * - `telemetry`: tracked uppercase geometric headings and controls, 14px card titles, 12px uppercase labels and monospaced badges/keys/status bars.
 * - `expressive`: mobile display hierarchy with weight 700 page/section/figure titles and uppercase labels.
 * - `swiss`: one voice at one weight, the hierarchy carried by scale alone: every title at 400 (500 under 18px), tight
 *   tracking and interlinea that grow with the size, 13px quiet buttons, 12px spaced capital labels, figures at 400.
 */
export type ThemeTypeScale = 'default' | 'desktop' | 'dense' | 'editorial' | 'telemetry' | 'expressive' | 'swiss'
export const THEME_TYPE_SCALES = ['default', 'desktop', 'dense', 'editorial', 'telemetry', 'expressive', 'swiss'] as const satisfies readonly ThemeTypeScale[]
export const DEFAULT_TYPE_SCALE: ThemeTypeScale = 'default'
export function isThemeTypeScale(value: unknown): value is ThemeTypeScale {
  return (THEME_TYPE_SCALES as readonly unknown[]).includes(value)
}

/**
 * Interactive control and selection chrome (`ThemeDef.chrome`):
 * - `standard` (default): accent bar on nav/list rows, standard checkboxes, switches, progress bars and bottom tabs.
 * - `minimal`: neutral document pills, underlined tabs, soft fields with a fine edge and tinted selection rows.
 * - `quiet`: quiet selection pills, outlined panel inputs, raised segment thumb and quiet badges/table headers.
 * - `instrument`: unified chassis chrome bars, etched badges/outline buttons, luminous active rail/progress/focus states in dark, compact telemetry switches (38×20px) and razor-thin square progress tracks.
 * - `tactile`: consumer mobile chrome with muted nav pills, graphite chips/toggles/round checkboxes, stretching switches (flat with hairline elevation, plush otherwise), pill icon buttons, frosted bottom bars with pill tabs and protruding FAB, disc day strips, dot-tip progress rings and ink row marks.
 */
export type ThemeChrome = 'standard' | 'minimal' | 'quiet' | 'instrument' | 'tactile'
export const THEME_CHROMES = ['standard', 'minimal', 'quiet', 'instrument', 'tactile'] as const satisfies readonly ThemeChrome[]
export const DEFAULT_CHROME: ThemeChrome = 'standard'
export function isThemeChrome(value: unknown): value is ThemeChrome {
  return (THEME_CHROMES as readonly unknown[]).includes(value)
}

/**
 * Default chart chrome (`ThemeDef.charts`): `grid` (default: value axis and horizontal grid lines visible) or
 * `minimal` (grid lines and value axis hidden by default, bars rendered with a subtle accent gradient).
 */
export type ThemeCharts = 'grid' | 'minimal'
export const THEME_CHARTS = ['grid', 'minimal'] as const satisfies readonly ThemeCharts[]
export const DEFAULT_CHARTS: ThemeCharts = 'grid'
export function isThemeCharts(value: unknown): value is ThemeCharts {
  return (THEME_CHARTS as readonly unknown[]).includes(value)
}

/**
 * Active navigation row indicator (`ThemeDef.navMark`):
 * - `bar` (default): slim inner accent bar at the start of the active row (R1 classic).
 * - `edge`: accent bar docked flush against the sidebar's outer start edge with an accent-tinted active icon.
 * - `none`: clean selection pill with no side bar.
 */
export type ThemeNavMark = 'bar' | 'edge' | 'none'
export const THEME_NAV_MARKS = ['bar', 'edge', 'none'] as const satisfies readonly ThemeNavMark[]
export const DEFAULT_NAV_MARK: ThemeNavMark = 'bar'
export function isThemeNavMark(value: unknown): value is ThemeNavMark {
  return (THEME_NAV_MARKS as readonly unknown[]).includes(value)
}

/**
 * Navigation queue count presentation (`ThemeDef.navCounts`):
 * - `pill` (default): rounded badge pill (accent-filled on the current row).
 * - `plain`: unboxed tabular numerals in muted ink (strengthening to row ink on the current row).
 */
export type ThemeNavCounts = 'pill' | 'plain'
export const THEME_NAV_COUNTS = ['pill', 'plain'] as const satisfies readonly ThemeNavCounts[]
export const DEFAULT_NAV_COUNTS: ThemeNavCounts = 'pill'
export function isThemeNavCounts(value: unknown): value is ThemeNavCounts {
  return (THEME_NAV_COUNTS as readonly unknown[]).includes(value)
}

/** Resting visibility of secondary commands on navigation, list and board rows. */
export type ThemeRowActions = 'visible' | 'contextual'
export const THEME_ROW_ACTIONS = ['visible', 'contextual'] as const satisfies readonly ThemeRowActions[]
export const DEFAULT_ROW_ACTIONS: ThemeRowActions = 'visible'
export function isThemeRowActions(value: unknown): value is ThemeRowActions {
  return (THEME_ROW_ACTIONS as readonly unknown[]).includes(value)
}

/** When to display an optional disclosure or tool summary. */
export type ThemeSummaryWhen = 'always' | 'closed'
export const THEME_SUMMARY_MODES = ['always', 'closed'] as const satisfies readonly ThemeSummaryWhen[]
export const DEFAULT_SUMMARY_WHEN: ThemeSummaryWhen = 'always'
export function isThemeSummaryWhen(value: unknown): value is ThemeSummaryWhen {
  return (THEME_SUMMARY_MODES as readonly unknown[]).includes(value)
}

/** How action buttons that declare a clear semantic icon render by default: icon alone with Tooltip (`'icons'`), icon beside label (`'both'`), or label alone (`'labels'`). */
export type ActionDisplay = 'icons' | 'both' | 'labels'
export const ACTION_DISPLAY_MODES = ['icons', 'both', 'labels'] as const satisfies readonly ActionDisplay[]
export const DEFAULT_ACTION_DISPLAY: ActionDisplay = 'icons'
export function isActionDisplay(value: unknown): value is ActionDisplay {
  return (ACTION_DISPLAY_MODES as readonly unknown[]).includes(value)
}

/**
 * The four classical colour-wheel harmonies supported by the theme engine.
 * Primary interactive controls (`primary`, `accent-mark`, `accent`, `ring`) and row selection (`selected`, `selected-ink`)
 * always keep the brand hue `H` so one view never splits selection and accent onto clashing hues:
 * - `monochromatic` (default): 1 hue (`primary`, `selected`, `spot` and `harmony-1..4` all share `H`);
 * - `complementary`: 2 hues (`primary` and `selected` stay on `H`; `spot` and `harmony-2` take `H + 180°`);
 * - `analogous`: 3 hues (`primary` and `selected` on `H`, `harmony-2` on `H + 30°`, `spot` / `harmony-3` on `H − 30°`);
 * - `tetradic`: 4 hues (`primary` and `selected` on `H`, `harmony-2` on `H + 90°`, `spot` / `harmony-3` on `H + 180°`, `harmony-4` on `H + 270°`).
 */
export type ColorHarmony = 'monochromatic' | 'complementary' | 'analogous' | 'tetradic'
export const COLOR_HARMONIES = ['monochromatic', 'complementary', 'analogous', 'tetradic'] as const satisfies readonly ColorHarmony[]
export const DEFAULT_COLOR_HARMONY: ColorHarmony = 'monochromatic'
export function isColorHarmony(value: unknown): value is ColorHarmony {
  return (COLOR_HARMONIES as readonly unknown[]).includes(value)
}

/**
 * How deep the dark scheme of a theme is: how dark its page is and how far below it the sidebar sits; the sheets, the
 * lines and the selection follow the page. `standard` is the anthracite every theme had before 2026-11-23; `deep` is a
 * near-black page with a wider step down to the sidebar; `soft` is a lighter charcoal, the page closer to its sheets
 * and its sidebar (the engine's contrast thresholds leave no room for lighter sheets: `DARK_LADDER` in theme-engine.ts).
 */
export type DarkDepth = 'deep' | 'standard' | 'soft'
export const DARK_DEPTHS = ['deep', 'standard', 'soft'] as const satisfies readonly DarkDepth[]
export const DEFAULT_DARK_DEPTH: DarkDepth = 'deep'
/**
 * The tint of the dark backgrounds: `theme`, the hue of the theme's grays (`ThemeDef.hue`) at a low chroma the engine
 * sets, or `neutral` grays. A theme whose grays have no chroma has no hue to give and stays neutral. `theme` is the
 * default since the owner's choice of 2026-11-26, on a board of both drawn by the engine: a page of pure gray beside a
 * sidebar and a selection in the theme's colour read as two families of neutrals. `neutral`, the default before, is
 * still a theme's to ask for.
 */
export type DarkTint = 'neutral' | 'theme'
export const DARK_TINTS = ['neutral', 'theme'] as const satisfies readonly DarkTint[]
export const DEFAULT_DARK_TINT: DarkTint = 'theme'

/** The dark scheme of a theme, as parameters the engine computes the backgrounds from (`ThemeDef.dark`). */
export interface ThemeDark {
  /** Absent: `DEFAULT_DARK_DEPTH`. */
  readonly depth?: DarkDepth | undefined
  /** Absent: `DEFAULT_DARK_TINT`. */
  readonly tint?: DarkTint | undefined
}

/** The dark parameters read from anywhere (a saved value): only what is valid and not the default stays; with nothing left, there are none. */
export function themeDark(value: unknown): ThemeDark | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  const depth = (DARK_DEPTHS as readonly unknown[]).includes(v['depth']) && v['depth'] !== DEFAULT_DARK_DEPTH ? (v['depth'] as DarkDepth) : undefined
  const tint = (DARK_TINTS as readonly unknown[]).includes(v['tint']) && v['tint'] !== DEFAULT_DARK_TINT ? (v['tint'] as DarkTint) : undefined
  if (!depth && !tint) return null
  return { ...(depth ? { depth } : {}), ...(tint ? { tint } : {}) }
}

/**
 * The roles of the colours of code (`MarkdownBlocks`' fenced blocks, `CodeBox`, `CodeView`): what a theme's own
 * syntax colours (`ThemeDef.syntax`) can set. What carries a meaning of its own stays the toolkit's: a line added or
 * removed (success, destructive), what is wrong (destructive), a link, the bold and italic of prose.
 */
export const SYNTAX_ROLES = ['keyword', 'string', 'number', 'comment', 'function', 'type', 'property', 'tag', 'meta', 'punctuation'] as const
export type SyntaxRole = (typeof SYNTAX_ROLES)[number]
/** A theme's own colours of code in one scheme, as `#rrggbb`, each one optional: a role left out keeps the toolkit's. */
export type SyntaxColors = Partial<Readonly<Record<SyntaxRole, string>>>

/** How the 18 free colors (marks and their icons) adapt to the theme's character. */
export type PaletteProfile = 'mono' | 'calm' | 'crisp' | 'soft'

export interface ThemeDef {
  readonly id: string
  readonly label: string
  /** OKLCH hue of the grays (page, lines, ink). */
  readonly hue: number
  /** OKLCH chroma of the grays: almost zero, just a tint. */
  readonly chroma: number
  /** The accent: OKLCH saturation and hue. Zero saturation ("Ink"): the accent is the ink itself. */
  readonly accent: readonly [number, number]
  readonly sidebar: SidebarKind
  readonly palette: PaletteProfile
  /** How round the corners are. Absent: `soft` (4/6/10px). A value that is not a shape counts as absent. */
  readonly shape?: ThemeShape | undefined
  /**
   * The corner radii in px, for an app whose corners are none of the four shapes (for example 4/6/8/12): `sm`, `md`, `lg`
   * and `xl` go to `--radius-sm`, `-md`, `-lg` and `-xl`; `button` and `chip` default to `md`. Absent, or not whole
   * numbers (0 to 64, or up to 9999 for `button`, `chip` and `checkbox`): the radii of `shape`.
   */
  readonly radii?: ThemeRadii | undefined
  /**
   * How a key hint is drawn (`Kbd`, `Shortcut`). Absent, `plain` or any other value: plain 12px text (R5). `boxed`: a
   * 20px cap with a hairline, an exception to R5 a theme asks for; the engine writes `data-keys="boxed"` on the root.
   */
  readonly keys?: 'plain' | 'boxed' | undefined
  /**
   * The edge of outline actions and resting field borders. `divider` (default) uses `line` for outline buttons and a
   * `1.65:1` resting hairline for fields and selects (`input`, `border-input`, snapping to `ring` >= 3:1 on focus).
   * `strong` raises both outline buttons and resting field borders to `3:1` and sets `data-controls="strong"`. The edge
   * of a checkbox, a radio, a switch's track and a slider's track (`control-edge`) holds `3:1` either way.
   */
  readonly controls?: 'divider' | 'strong' | undefined
  /**
   * Colour of selected states (active sidebar row, active tab pill, chosen day, toggled chips). `accent` (default)
   * tints selection in the brand hue; `neutral` keeps structural selection in crisp neutral graphite so the brand
   * accent stays reserved for data marks and the single primary action. Sets `data-selection="neutral"`.
   */
  readonly selection?: 'accent' | 'neutral' | undefined
  /**
   * How the chosen view of a bar (`ToolbarTab`) and the chosen item of a segment (`ToggleGroup`) are marked. Absent,
   * `plain` or any other value: as the toolkit draws them (weight 600; a round line under the view; a raised thumb in
   * the segment). `bold`: the mark is the weight and the accent, an exception to R7 a theme asks for: the chosen one is
   * weight 700 on the ink and the others 500 and muted; the view has a square 2px line that grows from its middle
   * (with motion on); the segment is a track with 2px inside it and the chosen item has the accent at 16% as its fill
   * and at 55% as its border. The engine writes `data-tabs="bold"` on the root. The toolkit's own fonts stop at 600:
   * a theme that asks for this takes a font with a 700 (`SYSTEM_FONT`).
   */
  readonly tabs?: 'plain' | 'bold' | undefined
  /**
   * The height of the status strip of `AppShell`. Absent, `slim` or any other value: a dense control tall (28px at
   * compact). `tall`: 40px, so a 20px badge has room above and below it. The engine writes `data-status-strip="tall"`.
   */
  readonly statusStrip?: 'slim' | 'tall' | undefined
  /**
   * The form of the one pass of light that says «something new is here» (`Attention`). Absent, `sheen` or any other
   * value: a soft oblique band in the accent, with a brighter middle. `laser`: one thin incandescent line with a tight
   * glow behind it and nothing before it, for a theme of instruments. The engine writes `data-attention="laser"`.
   */
  readonly attention?: 'sheen' | 'laser' | undefined
  /** Surface elevation and control bevel recipe (`data-elevation`). Absent or `'layered'`: Sigrid default machined bevels and layered shadows. */
  readonly elevation?: ThemeElevation | undefined
  /** Inner spacing rhythm of pages, cards and panels (`data-room`). Absent or `'regular'`: default 16px cards and 24px pages. */
  readonly room?: ThemeRoom | undefined
  /** Typographic hierarchy preset (`data-type-scale`). Absent or `'default'`: Sigrid standard R7 scale. */
  readonly typeScale?: ThemeTypeScale | undefined
  /** Prefer grayscale text in desktop panes at low pixel densities. The browser controls the final rasterization. */
  readonly textSmoothing?: 'auto' | 'grayscale' | undefined
  /** Interactive control and selection chrome family (`data-chrome`). Absent or `'standard'`: default Sigrid controls. */
  readonly chrome?: ThemeChrome | undefined
  /** Default chart chrome (`data-charts`). Absent or `'grid'`: axis and grid lines on; `'minimal'`: gridless gradient bars. */
  readonly charts?: ThemeCharts | undefined
  /** Active navigation mark (`data-nav-mark`). Absent or `'bar'`: inner R1 bar; `'edge'`: outer sidebar edge bar + tinted active icon; `'none'`: pill only. */
  readonly navMark?: ThemeNavMark | undefined
  /** Navigation count style (`data-nav-counts`). Absent or `'pill'`: rounded pill badges; `'plain'`: quiet unboxed tabular numerals. */
  readonly navCounts?: ThemeNavCounts | undefined
  /** Optional secondary row actions. A local contextualActions prop takes precedence. */
  readonly rowActions?: ThemeRowActions | undefined
  /** Optional disclosure and tool summaries. A local summaryWhen prop takes precedence. */
  readonly summaryWhen?: ThemeSummaryWhen | undefined
  /** Default display mode for action buttons declaring a semantic icon (`'icons'`, `'both'`, or `'labels'`). User preference and per-button `actionDisplay` take precedence. */
  readonly actionDisplay?: ActionDisplay | undefined
  /**
   * What the page's ground is made of. Absent or `glass` (default): the window's own material (Windows' acrylic, which
   * the host gives a transparent window) shows through the ground of the page and of the frame (the title bar, the bars,
   * a sidebar in the content's colours); the work area, a sidebar with colours of its own and everything that opens over
   * the page stay opaque unless the palette states its glass (`Surfaces.glass`). The toolkit draws no blur. The engine
   * writes `data-material="glass"` on the root and the ground as `--glass-ground`, as opaque as its text needs (see
   * `glassGround` in theme-engine.ts). It is drawn only when the attribute is on the document's root, and opaque again
   * under forced colours and where the person asked for less transparency. `solid`: every surface is opaque.
   * `clear`: the page paints no ground at all (`html` and `body` are transparent), for a window of its own that is
   * transparent and holds one part that has its own surface, such as a notice card that floats over the desktop. The
   * engine writes `data-material="clear"` and no variable; nothing else changes. A frame (`AppShell`) is not for it.
   */
  readonly material?: 'solid' | 'glass' | 'clear' | undefined
  /**
   * The dark scheme: how deep it is and whether its backgrounds take the theme's hue. Absent, or with no valid value:
   * the deep dark ladder (`DEFAULT_DARK_DEPTH`) in the theme's hue. A curated palette (`surfaces`) keeps its own backgrounds, whatever is here.
   */
  readonly dark?: ThemeDark | undefined
  /**
   * The light scheme: `bright` is the ladder of a colour theme (`colorTheme`): a near-white page, the sidebar one small
   * step under it and white sheets, with lighter lines. Absent: the catalogue's own ladder, a grayer page with the
   * sidebar a clear step below it. A curated palette (`surfaces`) keeps its own backgrounds, whatever is here.
   */
  readonly light?: 'bright' | undefined
  /**
   * A strong accent: the OKLCH lightness and chroma of the fill (the hue is the accent's). Without it the fill is the
   * accent as text in light, and a deeper tone of it in dark. The engine still guarantees the label and the 3:1.
   */
  readonly fill?: readonly [number, number]
  /** Preferred solid fill for labelled actions. Marks and text keep the original accent. */
  readonly primaryFill?: string | undefined
  /**
   * A second color (OKLCH chroma and hue) for the selected item, when it is not the accent's: the page and the selection
   * are one calm color, the filled button another that stands out ("teal to focus, orange to act").
   */
  readonly second?: readonly [number, number]
  /**
   * Colour-wheel harmony mode (`monochromatic`, `complementary`, `analogous`, `tetradic`). Assigns wheel hues to the
   * semantic roles (`spot` and `--color-harmony-1..4`) while keeping `primary`, `accent`, `accent-mark` and `selected*`
   * anchored on the brand hue, and writes `data-harmony` on the root. Absent: `monochromatic`.
   */
  readonly harmony?: ColorHarmony | undefined
  /**
   * The spot color (`#rrggbb` or `'none'`): a second, louder color for the few things that ask for attention now (what
   * is due, what is running), never for structure. Absent: derived automatically from the active `harmony` (none in
   * `monochromatic`, opposite hue in `complementary`/`tetradic`, adjacent hue in `analogous`).
   * `'none'` makes the spot tokens mirror the theme's own fill and accent.
   */
  readonly spot?: string | undefined
  /**
   * A curated palette: the theme's own surfaces, ink and accents in each scheme, as `#rrggbb`, instead of the common
   * lightness ladder. The engine still corrects text, accents and borders until they hold the contrast thresholds.
   */
  readonly surfaces?: { readonly light: Surfaces; readonly dark: Surfaces }
  /**
   * The colours of code, when the theme wants its own: by role (`SyntaxRole`) and by scheme. Absent, and for each role
   * it leaves out: the toolkit's, made from the theme (info for keywords, success for strings, warning for numbers and
   * meta, the accent for functions and tags, the spot for types, the muted ink for comments and punctuation, the
   * secondary ink for properties), so they follow the theme, the scheme and a toned region by themselves. A colour
   * given is moved, as little as it takes, until it reads at 4.5:1 on the page, the quiet ground of a code box and
   * the sheets; the engine writes it as `--color-syntax-<role>`.
   */
  readonly syntax?: { readonly light?: SyntaxColors | undefined; readonly dark?: SyntaxColors | undefined } | undefined
}

export interface Surfaces {
  /** The page. */
  readonly paper: string
  /** The sidebar and the lanes, a step away from the page. */
  readonly sidebar: string
  /** The raised surfaces (cards, tiles, active segment thumb). */
  readonly raised: string
  /** Modal overlays (dialogs, sheets, command palette). Absent: derived from `raised` in dark, equal to `raised` in light. */
  readonly overlay?: string | undefined
  /** Floating menus, select lists and popovers. Absent: derived from `raised` in dark, equal to `raised` in light. */
  readonly popover?: string | undefined
  /** The dividers. */
  readonly line: string
  /** The strongest text. */
  readonly ink: string
  /** The accent as text. */
  readonly accent: string
  /** The filled button, "today", the bars. */
  readonly fill: string
  /**
     * The border of the fields (outline fields, selects), stated by the palette: a hairline the engine holds at 1.65:1
     * on the page and the sheets (3:1 on the page, the sidebar, overlays and the chosen row under `controls: 'strong'`).
     * The identifying edge of checkboxes, radios, switches and sliders (`control-edge`) starts from it and is held at
     * 3:1 on all of those. Without a `#rrggbb` starting value, the engine derives the border from the palette.
   */
  readonly input?: string | undefined
  /**
   * The muted text (placeholders, descriptions, key hints, what is not chosen), stated by the palette, so it can carry
   * the palette's own tint. The engine moves it until it holds 4.5:1 on the page, the sidebar, the sheets and the
   * chosen row, as it does the one it derives. Absent, or not a `#rrggbb`: derived from the ink (its hue, a fixed
   * lightness). The secondary text stays derived from the ink, and stays 1.5 points of contrast above the muted one.
   */
  readonly mute?: string | undefined
  /**
   * The glass of this scheme, stated by the palette and read only under `material: 'glass'`. Absent: the engine
   * computes the ground, and the work area and what opens over the page are opaque.
   */
  readonly glass?: GlassLevels | undefined
}

/**
 * The three surfaces of a glass page, each as `#rrggbbaa` (the colour, then how opaque it is). The engine keeps each as
 * stated unless a text colour (4.5:1), the edge of a control (`control-edge`) or a user's colour (3:1) falls short on it over the worst
 * that can be behind it; then it raises its opacity only, never its colour, and names it in `corrected`
 * (`glass-ground`, `glass-sheet`, `glass-float`; see `glassLevels` in theme-engine.ts). One that is absent, or not a
 * `#rrggbbaa`, is as without it.
 */
export interface GlassLevels {
  /** The ground: the title bar, the bars and a sidebar in the content's colours sit on it. Absent: computed (`glassGround`). */
  readonly ground?: string | undefined
  /** The work area of `AppShell`. Absent: the paper, opaque. */
  readonly sheet?: string | undefined
  /** What opens over the page: menus, lists, popovers and dialogs. Absent: opaque. Notices and hints are the ink, always opaque. */
  readonly float?: string | undefined
}


export interface FontDef {
  readonly id: string
  readonly label: string
  /** The `font-family` stack: the font, then Inter (always in the app) and the system fallback. */
  readonly stack: string
}

/**
 * Seventeen OFL families are bundled in `styles/fonts.css`: IBM Plex Sans and IBM Plex Mono (TrueType-hinted),
 * Instrument Sans, Inter, Lexend, Atkinson Hyperlegible Next, Nunito, Figtree, Archivo, Source Sans 3, Source Serif 4,
 * Exo 2, Chakra Petch, JetBrains Mono, Plus Jakarta Sans, Geist and Geist Mono.
 * The remaining OFL faces can be loaded locally by the app. Inter and the system stack supply glyphs the chosen face lacks.
 * Base UI defaults to `SYSTEM_FONT` so desktop and mobile GUIs inherit native OS hinting and optical sizing at 96 DPI and HiDPI alike.
 */
export const FONTS = [
  { id: 'inter', label: 'Inter', stack: '"Inter", system-ui, sans-serif' },
  { id: 'instrument', label: 'Instrument Sans', stack: '"Instrument Sans", "Inter", system-ui, sans-serif' },
  { id: 'lexend', label: 'Lexend', stack: '"Lexend", "Inter", system-ui, sans-serif' },
  { id: 'plex', label: 'IBM Plex Sans', stack: '"IBM Plex Sans", "Inter", system-ui, sans-serif' },
  { id: 'source', label: 'Source Sans 3', stack: '"Source Sans 3", "Inter", system-ui, sans-serif' },
  { id: 'atkinson', label: 'Atkinson Hyperlegible Next', stack: '"Atkinson Hyperlegible Next", "Atkinson Hyperlegible", "Inter", system-ui, sans-serif' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', stack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif' },
  { id: 'dm', label: 'DM Sans', stack: '"DM Sans", "Inter", system-ui, sans-serif' },
  { id: 'manrope', label: 'Manrope', stack: '"Manrope", "Inter", system-ui, sans-serif' },
  { id: 'figtree', label: 'Figtree', stack: '"Figtree", "Inter", system-ui, sans-serif' },
  { id: 'archivo', label: 'Archivo', stack: '"Archivo", "Inter", system-ui, sans-serif' },
  { id: 'work', label: 'Work Sans', stack: '"Work Sans", "Inter", system-ui, sans-serif' },
  { id: 'nunito', label: 'Nunito', stack: '"Nunito", "Inter", system-ui, sans-serif' },
  { id: 'exo', label: 'Exo 2', stack: '"Exo 2", "Inter", system-ui, sans-serif' },
  { id: 'chakra', label: 'Chakra Petch', stack: '"Chakra Petch", "Inter", system-ui, sans-serif' },
  { id: 'serif', label: 'Source Serif 4', stack: '"Source Serif 4", Georgia, serif' },
  { id: 'geist', label: 'Geist', stack: '"Geist", "Inter", system-ui, sans-serif' },
  { id: 'geist-mono', label: 'Geist Mono', stack: '"Geist Mono", ui-monospace, Consolas, monospace' },
  { id: 'plex-mono', label: 'IBM Plex Mono', stack: '"IBM Plex Mono", ui-monospace, Consolas, monospace' },
  { id: 'mono', label: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, Consolas, monospace' },
] as const satisfies readonly FontDef[]

/** Font ids whose WOFF2 files ship bundled in `@acaprino/sigrid/fonts.css` (and `styles.css`). */
export const BUNDLED_FONT_IDS = ['instrument', 'plex', 'inter', 'lexend', 'atkinson', 'nunito', 'figtree', 'archivo', 'source', 'serif', 'exo', 'chakra', 'mono', 'jakarta', 'geist', 'geist-mono', 'plex-mono'] as const satisfies readonly (typeof FONTS)[number]['id'][]

/**
 * The system's own interface font (`Segoe UI Variable Text` / `Segoe UI` on Windows, `SF Pro` on macOS/iOS,
 * native UI sans on Linux/Android): full OS TrueType/ClearType hinting, native optical sizing (`opsz`), zero WOFF2
 * payload, and native weights through 700. Default for `BASE_THEME` and native desktop/mobile workspace themes;
 * paired with the system's monospace stack (`Cascadia Mono`, `SFMono-Regular`, `Menlo`, `Consolas`).
 */
export const SYSTEM_FONT = { id: 'system', label: 'System', stack: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif' } as const satisfies FontDef

/**
 * Editorial display serif for titles (`applyHeadingFont(el, 'fraunces')`). An app that wants it loads Fraunces locally
 * (e.g. `@fontsource/fraunces`) and passes `'fraunces'`.
 */
export const DISPLAY_FONT = { id: 'fraunces', label: 'Fraunces', stack: '"Fraunces", Georgia, serif' } as const satisfies FontDef

/** A font `applyFont` or `applyHeadingFont` can set: one of `FONTS`, the system's own (`SYSTEM_FONT`), or `DISPLAY_FONT`. */
export type FontId = (typeof FONTS)[number]['id'] | (typeof SYSTEM_FONT)['id'] | (typeof DISPLAY_FONT)['id']

/** The native-first default font before any theme override. */
export const DEFAULT_FONT: FontId = 'system'
