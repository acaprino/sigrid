// Tier 2 · Theme page: isolated stage workbench for each built-in generic theme (outer showcase stays neutral gray/anthracite).
// Every theme renders with:
//   - Isolated Stage Controls (Brand colour + free ColorPicker OR Global Sigrid Palettes, orthogonal Frame layout picker,
//     folded R13 Harmony & Sound overrides, Reset, and copy-ready `src/look.ts`)
//   - 1. Spec card (surfaces, physics, corners, density, fonts, icons, sounds)
//   - 2. Orthogonal layout frame (Desktop and Phone 390px `<FrameShell>` stages side by side, switchable across all `FRAME_PRESETS`)
//   - 3. Live example app (interactive multi-place app — switchable across examples to prove theme generality)
//   - 4. Side-by-side comparison (the active screen rendered in two themes at once)
import * as React from 'react'
import {
  CANONICAL_TINT_SHADES,
  COLOR_HARMONIES,
  COLORS,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_SOUND_VOLUME,
  DREAMDIVER_ICONS,
  FRAME_PRESETS,
  INTERACTION_SOUND_CUES,
  INTERACTION_SOUND_PACK_IDS,
  IconProvider,
  PALETTE_PRESETS,
  PortalContainerProvider,
  THEME_PRESETS,
  TONE_PRESETS,
  applyDensity,
  applyTheme,
  applyThemePreset,
  applyThemeRegionTints,
  colorPalette,
  densityVariables,
  fontById,
  frameById,
  interactionSoundFor,
  isFrameId,
  isInteractionSoundPackId,
  isPalettePresetId,
  isPaletteRole,
  isTintShade,
  normalizeTint,
  palettePresetById,
  playInteractionSound,
  presetTone,
  themePresetById,
  themePresetTone,
  themeSpec,
  themeTints,
  themeVariables,
  tonePresetOf,
  useWords,
  type CanonicalTintShade,
  type ColorHarmony,
  type ComponentTint,
  type FrameId,
  type InteractionSoundPackId,
  type PalettePresetId,
  type PaletteRole,
  type ThemePresetId,
  type ThemeRegionTints,
  type ThemeScheme,
  type ThemeTintRegion,
  type ThemeTone,
  type TonePreset,
} from '../src/index'
import { radioArrows, type KeptSound } from '../src/assemblies'
import {
  Badge,
  Button,
  Card,
  Cluster,
  ColorPicker,
  Column,
  Dot,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Grid,
  Heading,
  Icon,
  Page as InnerPage,
  Select,
  Separator,
  Slider,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
  type SelectOption,
} from '../src/primitives'
import { CopyButton, DescriptionList, Disclosure } from '../src/components'
import {
  FrameShell,
  StatusBar,
  StatusCell,
  WindowControls,
  type FramePlace,
} from '../src/layout'
import { THEME_CHAPTERS } from './catalog'
import { AshfallDemo, type AshfallPlaceId } from './ashfall-demo'
import { MeridianDemo, MERIDIAN_PLACES, type MeridianPlaceId } from './meridian-demo'
import { MarginDemo, type MarginPlaceId } from './margin-demo'
import { DreamdiverDemo, type DreamdiverPlaceId } from './dreamdiver-demo'
import { THEME_ICON_PACKS, usePreviewMotion } from './hosts'
import { MotionScope } from '../src/internal/motion'
import { KineticDemo, type KineticPlaceId } from './kinetic-demo'
import { CORALLO_PLACES, CoralloDemo } from './corallo-demo'
import { BreraDemo, type BreraPlaceId } from './brera-demo'
import { formatTintLiteral, lookConfigSnippet, tintsEqual } from './look-state'
import { NeoTokyoDemo, type NeoTokyoPlaceId } from './neotokyo-demo'
import { Page } from './parts'
import { FRONT_DESK_PLACES, FrontDeskApp, SPECIMEN_PLACES, SpecimenApp } from './theme-bench-apps'
import { touchDensity } from './phone'

export type ThemeChoice = 'base' | ThemePresetId

export type StagedThemeLook = {
  readonly themeId: ThemePresetId
  readonly palette?: PalettePresetId | undefined
  readonly color?: string | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly tone?: ThemeTone | null | undefined
  readonly nonce: number
}

const HARMONY_LABELS: Readonly<Record<ColorHarmony, string>> = {
  monochromatic: 'Monochrome',
  complementary: 'Complementary',
  analogous: 'Analogous',
  tetradic: 'Tetradic',
}

const HARMONY_DOT_COUNT: Readonly<Record<ColorHarmony, number>> = {
  monochromatic: 1,
  complementary: 2,
  analogous: 3,
  tetradic: 4,
}

const HARMONY_KEYS = ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3', '--color-harmony-4'] as const

const FRAME_META: Readonly<Record<FrameId, { readonly label: string; readonly description: string }>> = {
  workspace: { label: 'Workspace', description: 'Sidebar + search' },
  suite: { label: 'Suite', description: 'Top tabs on sheet' },
  workstation: { label: 'Workstation', description: 'Menu bar + tabs' },
  hud: { label: 'HUD', description: 'Icon rail + status' },
  feed: { label: 'Feed', description: 'Frameless sidebar' },
  focus: { label: 'Focus', description: 'Centered page' },
  reading: { label: 'Reading', description: 'Prose measure' },
  canvas: { label: 'Canvas', description: 'App menu and dock' },
  studio: { label: 'Studio', description: 'Title bar switcher' },
  sections: { label: 'Sections', description: 'Section index' },
  scoreboard: { label: 'Scoreboard', description: 'Labelled keys' },
}

const STAGE_TINT_REGIONS = ['sidebar', 'menu', 'titleBar', 'statusBar', 'card'] as const satisfies readonly ThemeTintRegion[]
type StageTintRegion = (typeof STAGE_TINT_REGIONS)[number]

const STAGE_REGION_LABELS: Readonly<Record<StageTintRegion, string>> = {
  sidebar: 'Sidebar',
  menu: 'Menu & Popovers',
  titleBar: 'Title Bar',
  statusBar: 'Status Bar',
  card: 'Cards',
}

const STAGE_ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'surface', label: 'Surface', description: 'Theme neutral' },
  { value: 'primary', label: 'Primary', description: 'Brand seed' },
  { value: 'spot', label: 'Spot', description: 'Attention hue' },
  { value: 'harmony-2', label: 'Harmony 2' },
  { value: 'harmony-3', label: 'Harmony 3' },
]

const STAGE_SHADE_LABELS: Readonly<Record<CanonicalTintShade, string>> = {
  lighter: 'Lighter',
  classic: 'Classic',
  soft: 'Soft',
  darker: 'Darker',
}

const STAGE_TONE_LABELS: Readonly<Record<TonePreset, string>> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

type ThemeMeta = {
  readonly audience: string
  readonly originApp: string
  /** Full-window examples also get the whole row on desktop so their panes fit. */
  readonly fullWindow?: string
  readonly surfacesSummary: string
  readonly physicsSummary: string
  readonly cornersSummary: string
  readonly selectionSummary: string
  readonly defaultDevice: 'desktop' | 'phone'
  readonly places: readonly FramePlace[]
}

const THEME_META: Readonly<Record<ThemePresetId, ThemeMeta>> = {
  dreamdiver: {
    audience: 'Native desktop suites, knowledge studios, creative workbenches, and multi-tool environments',
    originApp: 'Imago desktop host (Daodan, Xiox, Muro, Shinatama, Mukade)',
    surfacesSummary: 'Slate-tinted outer window ground carrying an elevated neutral work sheet',
    physicsSummary: 'Machined control bevels, layered drop shadows, boxed keycaps, bold 700 top tabs',
    cornersSummary: 'Soft 4 / 6 / 10 px (4 px compact chips)',
    selectionSummary: 'Brand accent selection tint and indicator bar',
    defaultDevice: 'desktop',
    places: [
      { id: 'triage', label: 'Triage', icon: 'tasks' },
      { id: 'board', label: 'Board', icon: 'structure' },
      { id: 'studio', label: 'Voice', icon: 'volume' },
      { id: 'vault', label: 'Vault', icon: 'layers' },
      { id: 'preferences', label: 'Suite', icon: 'sliders' },
    ],
  },
  neotokyo: {
    audience: 'AI engineering studios, multi-agent orchestrators, DevOps consoles, and real-time telemetry HUDs',
    originApp: 'Relay HUD · industrial agent & code studio',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Clinical ice-titanium (#edf2f7 / #ffffff) in light; abyssal blue-obsidian (#090e18 / #0e1625) in dark',
    physicsSummary: 'Zero drop shadows on cards — 45° machined chamfers, inset steel hairlines with anodized top rim, tracked Chakra Petch uppercase headings, phosphor active/focus glow in dark, a laser line as the passing light of what is new',
    cornersSummary: 'Machined 0 / 2 / 2 px edges with 45° card chamfers',
    selectionSummary: 'Electric Cyan and Solar Amber with a luminous rail indicator',
    defaultDevice: 'desktop',
    places: [
      { id: 'session', label: 'Session', icon: 'ai' },
      { id: 'relay', label: 'Relay', icon: 'branch' },
      { id: 'code', label: 'Code', icon: 'terminal' },
      { id: 'traces', label: 'Traces', icon: 'stats' },
      { id: 'gates', label: 'Gates', icon: 'key' },
    ],
  },
  margin: {
    audience: 'Trading terminals, financial execution desks, ERP blotters, and high-density operations centers',
    originApp: 'Margin Workstation · high-density terminal',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Warm paper gutters under white panels in light; true black under near-black panels with warm ink in dark',
    physicsSummary: 'Flat controls, modular 4 px guttered Dock panes, square corners everywhere, tinted title and status bars',
    cornersSummary: 'Square: no rounding on panes, controls or menus',
    selectionSummary: 'Monochromatic brand accent with tabular monospaced figures everywhere',
    defaultDevice: 'desktop',
    places: [
      { id: 'terminal', label: 'Terminal', icon: 'stats' },
      { id: 'board', label: 'Board', icon: 'layout' },
      { id: 'strategy', label: 'Strategy', icon: 'branch' },
      { id: 'playbook', label: 'Playbook', icon: 'globe' },
      { id: 'journal', label: 'Journal', icon: 'file' },
    ],
  },
  kinetic: {
    audience: 'Sports, training, activity and nutrition tracking',
    originApp: 'Phazly mobile app',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Cool near-white (#f4f5f7) under pure white cards in light; charcoal (#161719) under #212224 cards in dark',
    physicsSummary: 'Top inner highlight + soft ambient card drop, flat 12 px buttons, protruding center BottomTabs action',
    cornersSummary: 'Generous 8 / 12 / 20 px cards, 12 px buttons, 9999 px pill chips',
    selectionSummary: 'Neutral graphite selection — leaving the brand accent strictly to one primary action and live data',
    defaultDevice: 'phone',
    places: [
      { id: 'home', label: 'Home', icon: 'home' },
      { id: 'diario', label: 'Diario', icon: 'notebook' },
      { id: 'coach', label: 'Coach AI', icon: 'ai' },
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'profile', label: 'Profilo', icon: 'account' },
    ],
  },
  meridian: {
    audience: 'Map explorers, monitoring tools and research workspaces',
    originApp: 'Atlante · local business explorer',
    fullWindow: './atlante.html',
    surfacesSummary: 'Porcelain forms and a cool gray sidebar in light mode, graphite in dark mode',
    physicsSummary: 'Soft elevation for floating controls, thin lines between resizable panels',
    cornersSummary: '5 / 8 / 12 px corners with 9 px buttons',
    selectionSummary: 'Signal Blue for selections, map marks and the primary action',
    defaultDevice: 'desktop',
    places: MERIDIAN_PLACES,
  },
  ashfall: {
    audience: 'Corporate back-office suites, 3-column email clients, legal/case management, and team operations',
    originApp: 'Venti Workspace · quiet back-office tools',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Pure white (#ffffff) work canvas with whisper cool-gray sidebar in light; crisp charcoal (#111214) in dark',
    // design-check-ignore-next-line color-value: documented theme border hex
    physicsSummary: 'Zero chrome clutter — flat controls, 1 px hairline cards (#e4e6ea / #292b30) in place of drop shadows',
    cornersSummary: 'Soft 6 / 8 / 10 px corners (8 px buttons, 6 px chips)',
    selectionSummary: 'Monochromatic single brand accent with quiet plain keyboard hints',
    defaultDevice: 'desktop',
    places: [
      { id: 'overview', label: 'Sintesi', icon: 'stats' },
      { id: 'records', label: 'Oggi', icon: 'check' },
      { id: 'mail', label: 'Posta', icon: 'mail' },
      { id: 'agenda', label: 'Agenda', icon: 'date' },
      { id: 'settings', label: 'Opzioni', icon: 'settings' },
    ],
  },
  corallo: {
    audience: 'Personal planners, reminders, shared lists and lightweight project trackers',
    originApp: 'Ritmo · daily planner',
    surfacesSummary: 'White paper and a warm off-white sidebar in light mode, charcoal and graphite in dark mode',
    physicsSummary: 'Flat surfaces, fine dividers, system type and a centred column with room for task details',
    cornersSummary: '4 / 6 / 10 / 12 px corners, 6 px buttons, 8 px chips and round checkboxes',
    selectionSummary: 'A single accent for selection and actions. Sigrid shifts the red seed away from the delete colour.',
    defaultDevice: 'desktop',
    places: CORALLO_PLACES,
  },
  brera: {
    audience: 'Executive dashboards, BI consoles, sales and finance reporting, account management and board packs',
    originApp: 'Brera Console · executive reporting',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Ivory paper (#f6f2ea) under warm white ruled cards with a navy title bar and status bar in light; midnight navy (#0a1120) under #111a2d cards in dark',
    physicsSummary: 'Flat ruled cards with no shadow, navy tinted title and status bars, bold tabs, roomy 24 px cards, quiet controls, serif titles and figures on a grotesque body',
    cornersSummary: 'Tight 2 / 3 / 4 px corners (3 px buttons, 2 px chips)',
    selectionSummary: 'Navy accent with a complementary brass spot for charts and highlights',
    defaultDevice: 'desktop',
    places: [
      { id: 'overview', label: 'Sintesi', icon: 'stats' },
      { id: 'accounts', label: 'Clienti', icon: 'contacts' },
      { id: 'pipeline', label: 'Pipeline', icon: 'branch' },
      { id: 'reports', label: 'Report', icon: 'file' },
      { id: 'settings', label: 'Opzioni', icon: 'settings' },
    ],
  },
}

/** The test apps that belong to no theme: drawn in whichever theme the page or the bench is showing. */
export const EXTRA_EXAMPLES = [
  { id: 'specimen', appName: 'Specimen', description: 'Every control in its states', places: SPECIMEN_PLACES },
  { id: 'frontdesk', appName: 'Front Desk', description: 'Queue, request form and confirmation', places: FRONT_DESK_PLACES },
] as const satisfies readonly { id: string; appName: string; description: string; places: readonly FramePlace[] }[]
export type ExtraExampleId = (typeof EXTRA_EXAMPLES)[number]['id']
/** An example app of the theme pages: a theme's own flagship app, or one of the theme-neutral test apps. */
export type ExampleId = ThemePresetId | ExtraExampleId

const isExtraExample = (id: string): id is ExtraExampleId => EXTRA_EXAMPLES.some((entry) => entry.id === id)
export const isExampleId = (id: string | null | undefined): id is ExampleId =>
  typeof id === 'string' && (isExtraExample(id) || THEME_CHAPTERS.some((chapter) => chapter.theme === id))

/** The name, the places and the starting device of an example app. */
export function exampleInfo(id: ExampleId): { readonly appName: string; readonly places: readonly FramePlace[]; readonly defaultDevice: 'desktop' | 'phone'; readonly fullWindow?: string | undefined } {
  const extra = EXTRA_EXAMPLES.find((entry) => entry.id === id)
  if (extra) return { appName: extra.appName, places: extra.places, defaultDevice: 'desktop' }
  const theme = id as ThemePresetId
  return { appName: THEME_CHAPTERS.find((chapter) => chapter.theme === theme)!.appName, places: THEME_META[theme].places, defaultDevice: THEME_META[theme].defaultDevice, fullWindow: THEME_META[theme].fullWindow }
}

/** Every example app, the themes' own first, as the options of a `Select`. */
export const EXAMPLE_OPTIONS: readonly SelectOption[] = [
  ...THEME_CHAPTERS.map((entry) => ({ value: entry.theme, label: entry.appName, description: `${entry.label} flagship` })),
  ...EXTRA_EXAMPLES.map((entry) => ({ value: entry.id, label: entry.appName, description: entry.description })),
]

type StageColorPick = {
  readonly palette?: PalettePresetId | undefined
  readonly color?: string | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly tone?: ThemeTone | null | undefined
  readonly tints?: Partial<ThemeRegionTints> | undefined
}

function applyChoiceToElement(
  el: HTMLElement,
  choice: ThemeChoice,
  scheme: ThemeScheme,
  pick: StageColorPick,
  phone: boolean,
) {
  if (choice === 'base') {
    applyThemePreset(el, null)
    const pal = pick.palette ? palettePresetById(pick.palette) : undefined
    applyTheme(el, {
      theme: colorPalette({
        id: 'base-compare',
        label: 'Base',
        // design-check-ignore-next-line color-value: neutral baseline seed fallback
        color: pick.color ?? pal?.color ?? '#3b6ef5',
        primaryFill: pick.color ? undefined : pal?.primaryFill,
        harmony: pick.harmony ?? pal?.harmony,
        ground: pal?.ground,
      }),
      scheme,
      ...(pick.tone !== undefined ? { tone: pick.tone } : {}),
    })
    applyThemeRegionTints(el, pick.tints ?? null)
    const measures = phone ? touchDensity('normal') : null
    if (measures) {
      for (const [k, v] of Object.entries(densityVariables(measures))) el.style.setProperty(k, v)
      el.setAttribute('data-density', measures.id)
    } else {
      applyDensity(el, 'normal')
    }
    return
  }
  applyThemePreset(el, choice, {
    scheme,
    palette: pick.palette,
    color: pick.color,
    harmony: pick.harmony,
    ...(pick.tone !== undefined ? { tone: pick.tone } : {}),
    ...(pick.tints !== undefined ? { tints: pick.tints } : {}),
  })
  if (phone) {
    const touch = touchDensity(themePresetById(choice).density)
    for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
    el.setAttribute('data-density', touch.id)
  }
}

/** Self-contained theme host: isolates CSS tokens, fonts, density, icon pack, and overlay portals from the neutral gray/anthracite showcase. */
export function IsolatedThemeStage({
  stageId,
  choice,
  scheme,
  pick,
  desktop,
  width,
  height,
  label,
  caption,
  children,
}: {
  stageId?: string
  choice: ThemeChoice
  scheme: ThemeScheme
  pick: StageColorPick
  desktop: boolean
  width?: number
  height: number
  label: string
  caption?: string
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const phone = !desktop

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    applyChoiceToElement(el, choice, scheme, pick, phone)
  }, [choice, scheme, pick, phone])

  const preset = choice === 'base' ? null : themePresetById(choice)
  const iconPack = preset ? THEME_ICON_PACKS[preset.iconPack] : DREAMDIVER_ICONS
  const motionStyle = usePreviewMotion(preset?.motion)

  return (
    <div role="group" aria-label={label} className="flex max-w-full min-w-0 flex-col gap-2">
      {caption ? (
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-mute">
          <span>{caption}</span>
        </div>
      ) : null}
      <div className="max-w-full overflow-x-auto pb-1">
        <div
          ref={ref}
          data-stage-id={stageId}
          data-sample="theme-stage"
          data-device={desktop ? 'desktop' : 'phone'}
          data-touch-text={phone ? '' : undefined}
          style={{
            ...motionStyle,
            width: width ? `min(${width}px, 100%)` : '100%',
            height: `${height}px`,
            ['--app-height' as string]: `${height}px`,
          }}
          className={`relative overflow-hidden border border-line bg-paper text-ink ${desktop ? 'rounded-lg' : 'mx-auto rounded-lg'}`}
        >
          <IconProvider pack={iconPack}>
            <MotionScope.Provider value={preset?.motion ?? null}>
              <PortalContainerProvider container={layer}>{children}</PortalContainerProvider>
            </MotionScope.Provider>
            <div
              ref={setLayer}
              data-host-layer=""
              className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto"
            />
          </IconProvider>
        </div>
      </div>
    </div>
  )
}

/** Orthogonal `FrameShell` preview: renders any `FrameId` layout under the active Theme without coupling `src/look.ts` to layout. */
function FrameAnatomyShell({
  frameId,
  themeLabel,
  appName,
  places,
  activePlace,
  onPlaceChange,
  desktop,
  animated,
}: {
  frameId: FrameId
  themeLabel: string
  appName: string
  places: readonly FramePlace[]
  activePlace: string
  onPlaceChange: (place: string) => void
  desktop: boolean
  animated: boolean
}) {
  const frame = frameById(frameId)
  const current = places.find((p) => p.id === activePlace) ?? places[0]!
  const [query, setQuery] = React.useState('')
  const sampleMenus = React.useMemo(
    () =>
      frame.top === 'app-menu'
        ? [{ id: 'go', label: 'Go to', items: places.map((place) => <DropdownMenuItem key={place.id} disabled={place.disabled} onSelect={() => onPlaceChange(place.id)}>{place.label}</DropdownMenuItem>) }]
        : frame.top === 'menu'
        ? [
            {
              id: 'file',
              label: 'File',
              items: (
                <>
                  <DropdownMenuItem>New workspace</DropdownMenuItem>
                  <DropdownMenuItem>Duplicate view</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>Export snapshot</DropdownMenuItem>
                </>
              ),
            },
            {
              id: 'view',
              label: 'View',
              items: (
                <>
                  <DropdownMenuItem>Toggle sidebar</DropdownMenuItem>
                  <DropdownMenuItem>Reset zoom</DropdownMenuItem>
                </>
              ),
            },
          ]
        : undefined,
    [frame.top, places, onPlaceChange],
  )

  return (
    <FrameShell
      frame={frameId}
      pageHead={{ level: 2 }}
      desktop={desktop}
      animated={animated}
      brand={{ name: frame.nav === 'tabs' ? themeLabel : appName, page: frame.nav === 'tabs' || frame.nav === 'switcher' ? undefined : [current.label] }}
      menus={sampleMenus}
      search={
        frame.searchBar === 'inset'
          ? { label: 'Search workspace', placeholder: 'Search…', shortcut: 'Ctrl K', value: query, onValueChange: setQuery }
          : undefined
      }
      places={places}
      place={current.id}
      onPlaceChange={onPlaceChange}
      windowControls={
        desktop && frame.top !== 'none' ? (
          <div inert aria-hidden="true" className="flex self-stretch">
            <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
          </div>
        ) : undefined
      }
      status={
        frame.statusBar ? (
          <StatusBar aria-label="Frame status">
            <StatusCell tone="success">{`${frame.id.toUpperCase()} FRAME`}</StatusCell>
            <StatusCell>{`${frame.shell} · nav:${frame.nav}`}</StatusCell>
          </StatusBar>
        ) : undefined
      }
    >
      <InnerPage>
        <Card
          title={`${current.label} (${desktop ? 'Desktop frame' : 'Phone 390px frame'})`}
          description={
            desktop
              ? `FrameShell frame="${frame.id}" · Shell: ${frame.shell} · Top: ${frame.top} · Nav: ${frame.nav}`
              : 'Converges automatically to PageHead at the head and BottomTabs at thumb reach'
          }
        >
          <Cluster gap="xs" wrap>
            {places.map((p) => {
              const active = p.id === current.id
              return (
                <Button
                  key={p.id}
                  size="xs"
                  variant={active ? 'outline' : 'ghost'}
                  aria-pressed={active}
                  onClick={() => onPlaceChange(p.id)}
                >
                  <Icon name={p.icon as IconName} />
                  {p.label}
                </Button>
              )
            })}
          </Cluster>
        </Card>
      </InnerPage>
    </FrameShell>
  )
}

export function ExampleAppRenderer({
  colors,
  exampleId,
  choice,
  scheme,
  onToggleScheme,
  desktop,
  activePlace,
  onPlaceChange,
  animated,
  keysIn,
}: {
  colors: StageColorPick
  exampleId: ExampleId
  choice: ThemeChoice
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop: boolean
  activePlace: string
  onPlaceChange: (place: string) => void
  animated: boolean
  keysIn?: string
}) {
  const effectivePreset: ThemePresetId | null = choice === 'base' ? null : choice

  switch (exampleId) {
    case 'specimen':
      return <SpecimenApp scheme={scheme} onToggleScheme={onToggleScheme} desktop={desktop} place={activePlace} onPlaceChange={onPlaceChange} animated={animated} keysIn={keysIn} />
    case 'frontdesk':
      return <FrontDeskApp scheme={scheme} onToggleScheme={onToggleScheme} desktop={desktop} place={activePlace} onPlaceChange={onPlaceChange} animated={animated} keysIn={keysIn} />
    case 'dreamdiver':
      return (
        <DreamdiverDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          desktop={desktop}
          place={activePlace as DreamdiverPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'neotokyo':
      return (
        <NeoTokyoDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          desktop={desktop}
          place={activePlace as NeoTokyoPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'margin':
      return (
        <MarginDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          phone={!desktop}
          place={activePlace as MarginPlaceId}
          onPlaceChange={onPlaceChange}
          keysIn={keysIn}
        />
      )
    case 'kinetic':
      return (
        <KineticDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          desktop={desktop}
          place={activePlace as KineticPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'meridian':
      return (
        <MeridianDemo
          colors={colors}
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          themePreset={effectivePreset}
          place={activePlace as MeridianPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
        />
      )
    case 'ashfall':
      return (
        <AshfallDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          desktop={desktop}
          place={activePlace as AshfallPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'corallo':
      return <CoralloDemo scheme={scheme} onToggleScheme={onToggleScheme} desktop={desktop} place={activePlace} onPlaceChange={onPlaceChange} animated={animated} keysIn={keysIn} />
    case 'brera':
      return (
        <BreraDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          desktop={desktop}
          place={activePlace as BreraPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
  }
}

type SwatchSelectOption<V extends string = string> = SelectOption & { readonly value: V; readonly swatch: string }

export type ThemePageProps = {
  themeId: ThemePresetId
  scheme: ThemeScheme
  animated: boolean
  sound: KeptSound
  onScheme: (scheme: ThemeScheme) => void
  stagedLook?: StagedThemeLook | null
  /** Opens another theme on this same page, with the example app in sight. */
  onTheme: (theme: ThemePresetId, example: ExampleId) => void
  /** The example app kept from the theme before; `null` shows the theme's own app. */
  example: ExampleId | null
  onExample: (example: ExampleId) => void
}

export default function ThemePage({
  themeId,
  scheme,
  animated,
  sound,
  onScheme,
  stagedLook = null,
  onTheme,
  example,
  onExample,
}: ThemePageProps) {
  const def = themePresetById(themeId)
  const soundPackLabels = useWords().soundSettings.packs
  const chapter = THEME_CHAPTERS.find((c) => c.theme === themeId)!
  const meta = THEME_META[themeId]
  const defaultTints = React.useMemo(() => themeTints(def), [def])

  const [colorMode, setColorMode] = React.useState<'brand' | 'palette'>(() =>
    stagedLook?.palette ? 'palette' : 'brand',
  )
  const [seedColor, setSeedColor] = React.useState<string>(() => stagedLook?.color ?? def.color)
  const [activePalette, setActivePalette] = React.useState<PalettePresetId>(() => stagedLook?.palette ?? 'sigrid-teal')
  const [harmonyOverride, setHarmonyOverride] = React.useState<ColorHarmony | null>(() => stagedLook?.harmony ?? null)
  const [toneOverride, setToneOverride] = React.useState<ThemeTone | null | undefined>(() => stagedLook?.tone)
  const [soundOverride, setSoundOverride] = React.useState<InteractionSoundPackId | null>(null)
  const [tintOverrides, setTintOverrides] = React.useState<Partial<ThemeRegionTints>>({})
  const [selectedRegion, setSelectedRegion] = React.useState<StageTintRegion>('sidebar')
  const [frameId, setFrameId] = React.useState<FrameId>('workspace')

  const [exampleApp, setExampleApp] = React.useState<ExampleId>(example ?? themeId)
  const [activePlace, setActivePlace] = React.useState<string>(() => exampleInfo(example ?? themeId).places[0]!.id)
  const [appDevice, setAppDevice] = React.useState<'desktop' | 'phone'>(meta.defaultDevice)
  const [compareTarget, setCompareTarget] = React.useState<ThemeChoice>('base')
  const [compareOpen, setCompareOpen] = React.useState(false)

  const [prevThemeId, setPrevThemeId] = React.useState<ThemePresetId>(themeId)
  if (prevThemeId !== themeId) {
    setPrevThemeId(themeId)
    setColorMode(stagedLook?.themeId === themeId && stagedLook.palette ? 'palette' : 'brand')
    setSeedColor(stagedLook?.themeId === themeId && stagedLook.color ? stagedLook.color : def.color)
    if (stagedLook?.themeId === themeId && stagedLook.palette) setActivePalette(stagedLook.palette)
    setHarmonyOverride(stagedLook?.themeId === themeId ? (stagedLook.harmony ?? null) : null)
    setToneOverride(stagedLook?.themeId === themeId ? stagedLook.tone : undefined)
    setSoundOverride(null)
    setTintOverrides({})
    setExampleApp(themeId)
    setActivePlace(meta.places[0]!.id)
    setAppDevice(meta.defaultDevice)
  }

  const [lastNonce, setLastNonce] = React.useState<number | null>(stagedLook?.nonce ?? null)
  if (stagedLook && stagedLook.nonce !== lastNonce) {
    setLastNonce(stagedLook.nonce)
    if (stagedLook.palette) {
      setColorMode('palette')
      setActivePalette(stagedLook.palette)
    } else if (stagedLook.color) {
      setColorMode('brand')
      setSeedColor(stagedLook.color)
    }
    if (stagedLook.harmony) setHarmonyOverride(stagedLook.harmony)
    if (stagedLook.tone !== undefined) setToneOverride(stagedLook.tone)
  }

  const activePalettePreset = colorMode === 'palette' ? palettePresetById(activePalette) : null
  const defaultHarmony: ColorHarmony = activePalettePreset?.harmony ?? def.look.harmony ?? DEFAULT_COLOR_HARMONY
  const effectiveHarmony: ColorHarmony = harmonyOverride ?? defaultHarmony
  const effectiveSoundPack: InteractionSoundPackId | null = soundOverride ?? def.soundPack
  const effectiveSeed: string = activePalettePreset ? activePalettePreset.color : seedColor

  const defaultThemeTone = themePresetTone(def)
  const effectiveTone = toneOverride !== undefined ? toneOverride : defaultThemeTone
  const effectiveTonePreset = tonePresetOf(effectiveTone)
  const defaultTonePreset = tonePresetOf(defaultThemeTone)
  const isToneCustomized = effectiveTonePreset !== defaultTonePreset

  const effectiveTints = React.useMemo<ThemeRegionTints>(
    () => ({ ...defaultTints, ...tintOverrides }),
    [defaultTints, tintOverrides],
  )
  const customizedRegionCount = STAGE_TINT_REGIONS.filter(
    (r) => !tintsEqual(effectiveTints[r], defaultTints[r]),
  ).length
  const activeRegionTint = effectiveTints[selectedRegion]
  const resolvedRegionTint = React.useMemo(
    () =>
      normalizeTint(activeRegionTint) ?? {
        mode: 'classic' as const,
        role: 'surface' as PaletteRole,
        shade: 'classic' as CanonicalTintShade,
        grade: 0,
        saturation: 100,
      },
    [activeRegionTint],
  )
  const isSelectedRegionCustomized = !tintsEqual(activeRegionTint, defaultTints[selectedRegion])
  const updateSelectedRegionTint = React.useCallback(
    (next: ComponentTint) => {
      setTintOverrides((prev) => {
        if (tintsEqual(next, defaultTints[selectedRegion])) {
          const rest = { ...prev }
          delete rest[selectedRegion]
          return rest
        }
        return { ...prev, [selectedRegion]: next }
      })
    },
    [defaultTints, selectedRegion],
  )

  const stagePick = React.useMemo<StageColorPick>(
    () => ({
      palette: colorMode === 'palette' ? activePalette : undefined,
      color: colorMode === 'brand' ? seedColor : undefined,
      harmony: harmonyOverride ?? undefined,
      tone: isToneCustomized ? effectiveTone : undefined,
      tints: customizedRegionCount > 0 ? effectiveTints : undefined,
    }),
    [colorMode, activePalette, seedColor, harmonyOverride, isToneCustomized, effectiveTone, customizedRegionCount, effectiveTints],
  )

  const harmonySwatches = React.useMemo(() => {
    const swatchesFor = (mode: ColorHarmony) => {
      const compiled = themeSpec({
        theme: def,
        palette: stagePick.palette,
        color: stagePick.color,
        harmony: mode,
      })
      const vars = themeVariables({ theme: compiled, scheme, tone: effectiveTone })
      return HARMONY_KEYS.slice(0, HARMONY_DOT_COUNT[mode])
        .map((key) => vars[key])
        .filter((hex): hex is string => Boolean(hex))
    }
    return {
      monochromatic: swatchesFor('monochromatic'),
      complementary: swatchesFor('complementary'),
      analogous: swatchesFor('analogous'),
      tetradic: swatchesFor('tetradic'),
    } satisfies Record<ColorHarmony, readonly string[]>
  }, [def, stagePick.palette, stagePick.color, scheme, effectiveTone])

  const isStageCustomized =
    colorMode === 'palette' ||
    seedColor.toLowerCase() !== def.color.toLowerCase() ||
    harmonyOverride !== null ||
    isToneCustomized ||
    customizedRegionCount > 0 ||
    soundOverride !== null

  const resetStageLook = () => {
    setColorMode('brand')
    setSeedColor(def.color)
    setHarmonyOverride(null)
    setToneOverride(undefined)
    setTintOverrides({})
    setSoundOverride(null)
  }

  const exampleChapter = exampleInfo(exampleApp)
  const exampleMeta = exampleChapter
  const fullRow = exampleMeta.fullWindow && appDevice === 'desktop'
  const examplePlace = exampleMeta.places.some((p) => p.id === activePlace) ? activePlace : exampleMeta.places[0]!.id

  const toggleScheme = React.useCallback(() => {
    onScheme(scheme === 'dark' ? 'light' : 'dark')
  }, [scheme, onScheme])

  const lookSnippet = React.useMemo(
    () =>
      lookConfigSnippet({
        themePreset: themeId,
        paletteOverride: colorMode === 'palette' ? activePalette : null,
        color: effectiveSeed,
        defaultThemeColor: def.color,
        harmony: effectiveHarmony,
        defaultHarmony,
        spot: undefined,
        tone: effectiveTone,
        defaultTone: defaultThemeTone,
        soundPack: effectiveSoundPack,
        defaultSoundPack: def.soundPack,
        tints: effectiveTints,
        defaultTints,
      }),
    [themeId, colorMode, activePalette, effectiveSeed, def, effectiveHarmony, defaultHarmony, effectiveTone, defaultThemeTone, effectiveSoundPack, effectiveTints, defaultTints],
  )

  const paletteOptions = React.useMemo<readonly SwatchSelectOption<PalettePresetId>[]>(
    () =>
      PALETTE_PRESETS.map((p) => ({
        value: p.id,
        label: p.label,
        description: p.pair,
        swatch: p.color,
      })),
    [],
  )

  const frameOptions = React.useMemo<readonly SelectOption[]>(
    () =>
      FRAME_PRESETS.map((f) => ({
        value: f.id,
        ...FRAME_META[f.id],
      })),
    [],
  )

  const soundOptions = React.useMemo<readonly SelectOption[]>(
    () =>
      INTERACTION_SOUND_PACK_IDS.map((sp) => ({
        value: sp,
        label: soundPackLabels[sp],
      })),
    [soundPackLabels],
  )
  const activeSoundLabel = effectiveSoundPack ? soundPackLabels[effectiveSoundPack] : 'Base'
  const defaultSoundLabel = def.soundPack ? soundPackLabels[def.soundPack] : 'Base'

  const compareOptions = React.useMemo<readonly SwatchSelectOption<ThemeChoice>[]>(() => {
    const baseOpt: SwatchSelectOption<ThemeChoice> = {
      value: 'base',
      label: 'Base',
      description: 'Sigrid invariant neutral baseline',
      // design-check-ignore-next-line color-value: neutral baseline swatch
      swatch: '#71717a',
    }
    const others: SwatchSelectOption<ThemeChoice>[] = THEME_PRESETS.filter((d) => d.id !== themeId).map((d) => ({
      value: d.id as ThemePresetId,
      label: d.label,
      description: d.description,
      swatch: d.color,
    }))
    return [baseOpt, ...others]
  }, [themeId])

  const exampleOptions = EXAMPLE_OPTIONS
  const themeOptions = React.useMemo<readonly SwatchSelectOption<ThemePresetId>[]>(
    () => THEME_PRESETS.map((d) => ({ value: d.id as ThemePresetId, label: d.label, description: d.description, swatch: d.color })),
    [],
  )

  const uiFont = fontById(def.font).label
  const headingFont = def.heading ? `${fontById(def.heading.font).label} (${def.heading.weight})` : `${uiFont} (shared)`
  const numericFont = def.numeric ? fontById(def.numeric.font).label + (def.numeric.displayOnly ? ' · display only' : '') : `${uiFont} tabular`
  const compareIsPhone = appDevice === 'phone'

  return (
    <Page
      title={def.label}
      lead={chapter.description}
    >
      <Column gap="2xl">
        {/* The canvas first, its controls beside it at the end (below it on a narrow page), as an inspector. */}
        <div className={fullRow ? 'grid min-w-0 gap-6' : 'grid min-w-0 items-start gap-6 @5xl/showcase:grid-cols-[minmax(0,1fr)_22rem]'}>
          {/* 1. LIVE EXAMPLE APP: the canvas, its controls beside it at the end */}
          <Column as="section" aria-labelledby="theme-app-heading" gap="md">
            <Cluster justify="between" align="center" wrap>
              <Column gap="xs">
                <Heading level={2} size="section" id="theme-app-heading">
                  {`1 · Live example: ${exampleChapter.appName}`}
                </Heading>
                <Text variant="soft">
                  Choose a theme and an example app: the app keeps its frame and its screens, the theme changes the look. The colours, the harmony and the tints are beside it.
                </Text>
              </Column>

              <Cluster gap="sm" align="center" wrap>
                {exampleMeta.fullWindow && (
                  <Button asChild size="sm" variant="outline">
                    <a href={exampleMeta.fullWindow} target="_blank" rel="noreferrer">Open {exampleChapter.appName} <Icon name="external" /></a>
                  </Button>
                )}
                {/* The theme first: the one page holds every theme, and the app chosen beside it stays when the theme changes. */}
                <Select<SwatchSelectOption<ThemePresetId>>
                  size="sm"
                  aria-label="Theme"
                  options={themeOptions}
                  value={themeId}
                  animated={animated}
                  onValueChange={(next) => next && next !== themeId && onTheme(next as ThemePresetId, exampleApp)}
                  renderMark={(opt) => <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full ring-1 ring-line" style={{ background: opt.swatch }} />}
                />
                <Select
                  size="sm"
                  aria-label="Example app"
                  options={exampleOptions}
                  value={exampleApp}
                  animated={animated}
                  onValueChange={(next) => {
                    if (next && next !== exampleApp) {
                      const id = next as ExampleId
                      setExampleApp(id)
                      setActivePlace(exampleInfo(id).places[0]!.id)
                      onExample(id)
                    }
                  }}
                />
                <ToggleGroup
                  aria-label="Example app viewport"
                  value={appDevice}
                  onValueChange={(v) => (v === 'desktop' || v === 'phone') && setAppDevice(v)}
                  animated={animated}
                >
                  <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                  <ToggleGroupItem value="phone">Phone 390 px</ToggleGroupItem>
                </ToggleGroup>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const params = new URLSearchParams({ theme: themeId, app: exampleApp, scheme, device: appDevice, place: examplePlace })
                    if (!animated) params.set('animated', '0')
                    window.open(`theme-bench.html?${params.toString()}`, '_blank', 'noopener,noreferrer')
                  }}
                >
                  <Icon name="external" />
                  Open full window
                </Button>
              </Cluster>
            </Cluster>

            <IsolatedThemeStage
              stageId="example"
              choice={themeId}
              scheme={scheme}
              pick={stagePick}
              desktop={appDevice === 'desktop'}
              width={appDevice === 'phone' ? 390 : undefined}
              height={appDevice === 'phone' ? 800 : 720}
              label={`${exampleChapter.appName} live preview`}
              caption={`${exampleChapter.appName} · ${def.label} · ${scheme === 'dark' ? 'Dark' : 'Light'} · ${appDevice === 'phone' ? '390×800' : 'Desktop'}`}
            >
              <ExampleAppRenderer
                colors={stagePick}
                exampleId={exampleApp}
                choice={themeId}
                scheme={scheme}
                onToggleScheme={toggleScheme}
                desktop={appDevice === 'desktop'}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                animated={animated}
                keysIn='[data-stage-id="example"]'
              />
            </IsolatedThemeStage>
          </Column>

          {/* ISOLATED STAGE CONTROLS (replaces the removed global Look column; strictly local to this page's previews) */}
          <div className={fullRow ? 'min-w-0' : 'min-w-0 @5xl/showcase:sticky @5xl/showcase:top-4'}>
          <Card
            title={`Try ${def.label}`}
            description="Colour, harmony and sound for the previews on this page."
            end={
              <Cluster gap="xs" align="center">
                {isStageCustomized ? (
                  <Button size="xs" variant="ghost" aria-label={`Reset ${def.label}`} onClick={resetStageLook}>
                    <Icon name="refresh" />
                    Reset
                  </Button>
                ) : null}
                <CopyButton size="xs" label="Copy src/look.ts" value={lookSnippet} showLabel />
              </Cluster>
            }
          >
            <Column gap="md">
              <Cluster justify="between" align="center" gap="sm" wrap>
                <Cluster gap="sm" align="center" wrap>
                  <ToggleGroup
                    aria-label="Theme colour mode"
                    value={colorMode}
                    onValueChange={(next) => {
                      if (next === 'brand' || next === 'palette') setColorMode(next)
                    }}
                    animated={animated}
                  >
                    <ToggleGroupItem value="brand">Brand colour</ToggleGroupItem>
                    <ToggleGroupItem value="palette">Global palette</ToggleGroupItem>
                  </ToggleGroup>

                  {colorMode === 'brand' ? (
                    <Cluster gap="xs" align="center" wrap>
                      {def.palettes.map((p) => {
                        const active = seedColor.toLowerCase() === p.color.toLowerCase()
                        return (
                          <Button
                            key={p.id}
                            size="xs"
                            variant={active ? 'outline' : 'ghost'}
                            aria-pressed={active}
                            onClick={() => setSeedColor(p.color)}
                          >
                            <Dot color={p.color} />
                            {p.label}
                          </Button>
                        )
                      })}
                      <ColorPicker
                        aria-label="Custom brand colour"
                        size="sm"
                        value={seedColor}
                        harmony={effectiveHarmony}
                        swatches={COLORS}
                        animated={animated}
                        onValueChange={setSeedColor}
                      />
                    </Cluster>
                  ) : (
                    <Select<SwatchSelectOption<PalettePresetId>>
                      size="sm"
                      aria-label="Global Sigrid palette"
                      options={paletteOptions}
                      value={activePalette}
                      animated={animated}
                      onValueChange={(next) => {
                        if (isPalettePresetId(next)) setActivePalette(next)
                      }}
                      renderMark={(opt) => (
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                          style={{ background: opt.swatch }}
                        />
                      )}
                    />
                  )}
                </Cluster>

                <Badge variant="secondary">
                  {colorMode === 'palette' && activePalettePreset
                    ? `Palette: ${activePalettePreset.label}`
                    : `${def.label} native surfaces`}
                </Badge>
              </Cluster>

              <Disclosure
                label="Harmony, tints & sound"
                /* A short line that fits beside the label on a phone: the harmony and the tone, then only what was changed from the theme. */
                summary={[
                  HARMONY_LABELS[effectiveHarmony],
                  STAGE_TONE_LABELS[effectiveTonePreset],
                  customizedRegionCount > 0 ? `${customizedRegionCount} tint${customizedRegionCount > 1 ? 's' : ''}` : null,
                  soundOverride ? activeSoundLabel : null,
                ].filter(Boolean).join(' · ')}
                animated={animated}
              >
                <Column gap="md">
                  <div className="grid gap-4">
                    <Column gap="xs">
                      <Text variant="caption">{`Harmony · default: ${HARMONY_LABELS[def.look.harmony ?? DEFAULT_COLOR_HARMONY]}`}</Text>
                      <div role="radiogroup" aria-label="Theme harmony override" onKeyDown={radioArrows} className="grid grid-cols-2 gap-2">
                        {COLOR_HARMONIES.map((mode) => {
                          const selected = effectiveHarmony === mode
                          return (
                            <button
                              key={mode}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              tabIndex={selected ? 0 : -1}
                              onClick={() => setHarmonyOverride(mode === defaultHarmony ? null : mode)}
                              className={`flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs font-medium touch-area transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                                selected
                                  ? 'border-accent-mark bg-selected text-selected-ink'
                                  : 'border-line bg-raised text-ink hover:bg-ink/4'
                              }`}
                            >
                              <span className="truncate">{HARMONY_LABELS[mode]}</span>
                              <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                                {harmonySwatches[mode].map((hex) => (
                                  <span key={hex} className="size-2.5 rounded-full ring-1 ring-raised" style={{ backgroundColor: hex }} />
                                ))}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </Column>

                    <Column gap="xs">
                      <Text variant="caption">{`Palette vividness · default: ${STAGE_TONE_LABELS[defaultTonePreset]}`}</Text>
                      <ToggleGroup
                        aria-label="Theme palette vividness"
                        value={effectiveTonePreset}
                        onValueChange={(next) => {
                          if (next === 'calm' || next === 'balanced' || next === 'vivid') {
                            setToneOverride(next === defaultTonePreset ? undefined : presetTone(next))
                          }
                        }}
                        animated={animated}
                      >
                        {TONE_PRESETS.map((preset) => (
                          <ToggleGroupItem key={preset} value={preset} className="whitespace-nowrap">
                            {STAGE_TONE_LABELS[preset]}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Column>

                    <Column gap="xs">
                      <Text variant="caption">{`Sound pack · default: ${defaultSoundLabel}`}</Text>
                      <Cluster gap="xs" align="center" wrap>
                        <Select
                          size="sm"
                          aria-label="Theme sound schema"
                          options={soundOptions}
                          value={effectiveSoundPack ?? ''}
                          animated={animated}
                          onValueChange={(next) => {
                            if (isInteractionSoundPackId(next)) {
                              setSoundOverride(next === def.soundPack ? null : next)
                            }
                          }}
                        />
                        {INTERACTION_SOUND_CUES.slice(0, 3).map((cue) => (
                          <Button
                            key={cue}
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              playInteractionSound(interactionSoundFor(effectiveSoundPack ?? undefined, cue), {
                                volume: sound.volume ?? DEFAULT_SOUND_VOLUME,
                                respectReducedMotion: false,
                              })
                            }}
                          >
                            <Icon name="volume" />
                            {cue}
                          </Button>
                        ))}
                      </Cluster>
                    </Column>
                  </div>

                  <Separator />

                  <Column gap="sm">
                    <Cluster justify="between" align="center" gap="sm" wrap>
                      <Column gap="xs">
                        <Text variant="caption">
                          {`Regional chromatic tonalities — ${def.label} default for ${STAGE_REGION_LABELS[selectedRegion]}: ${formatTintLiteral(defaultTints[selectedRegion])}`}
                        </Text>
                        <Text variant="note">
                          Every region respects the active Palette &amp; Harmony. Pick Lighter, Classic, Soft or Darker — or adjust Gradation and Saturation for distinctive chrome such as Sidebar or Menu.
                        </Text>
                      </Column>
                      {isSelectedRegionCustomized ? (
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => updateSelectedRegionTint(defaultTints[selectedRegion])}
                        >
                          <Icon name="refresh" />
                          {`Reset ${STAGE_REGION_LABELS[selectedRegion]}`}
                        </Button>
                      ) : null}
                    </Cluster>

                    <Cluster justify="between" align="center" gap="sm" wrap>
                      <ToggleGroup
                        aria-label="Theme region to tint"
                        value={selectedRegion}
                        onValueChange={(next) => {
                          if ((STAGE_TINT_REGIONS as readonly string[]).includes(next)) {
                            setSelectedRegion(next as StageTintRegion)
                          }
                        }}
                        animated={animated}
                      >
                        {STAGE_TINT_REGIONS.map((region) => (
                          <ToggleGroupItem key={region} value={region} className="whitespace-nowrap">
                            {STAGE_REGION_LABELS[region]}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>

                      <Cluster gap="xs" align="center" wrap>
                        <Select
                          size="sm"
                          aria-label="Region palette role"
                          options={STAGE_ROLE_OPTIONS}
                          value={resolvedRegionTint.role}
                          animated={animated}
                          onValueChange={(next) => {
                            if (isPaletteRole(next)) {
                              updateSelectedRegionTint({
                                role: next,
                                grade: resolvedRegionTint.grade,
                                saturation: resolvedRegionTint.saturation,
                              })
                            }
                          }}
                        />
                        <ToggleGroup
                          aria-label="Region tonal preset"
                          value={resolvedRegionTint.shade}
                          onValueChange={(next) => {
                            if (isTintShade(next)) {
                              if (next === 'classic' && resolvedRegionTint.role === 'surface') {
                                updateSelectedRegionTint('classic')
                              } else {
                                updateSelectedRegionTint(
                                  resolvedRegionTint.role === 'surface' && next !== 'soft'
                                    ? next
                                    : {
                                        role: resolvedRegionTint.role === 'surface' && next === 'soft' ? 'primary' : resolvedRegionTint.role,
                                        shade: next,
                                      },
                                )
                              }
                            }
                          }}
                          animated={animated}
                        >
                          {CANONICAL_TINT_SHADES.map((shade) => (
                            <ToggleGroupItem key={shade} value={shade} className="whitespace-nowrap">
                              {STAGE_SHADE_LABELS[shade]}
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </Cluster>
                    </Cluster>

                    <div className="grid gap-4">
                      <Column gap="xs">
                        <Cluster justify="between" align="center">
                          <span className="text-xs text-ink-soft">{`${STAGE_REGION_LABELS[selectedRegion]} gradation`}</span>
                          <span className="font-numeric text-xs text-ink-mute tabular-nums">
                            {resolvedRegionTint.grade > 0 ? `+${resolvedRegionTint.grade}%` : `${resolvedRegionTint.grade}%`}
                          </span>
                        </Cluster>
                        <Slider
                          aria-label="Region gradation"
                          min={-100}
                          max={100}
                          step={5}
                          value={resolvedRegionTint.grade}
                          onValueChange={(nextGrade) =>
                            updateSelectedRegionTint({
                              role: resolvedRegionTint.role,
                              grade: nextGrade,
                              saturation: resolvedRegionTint.saturation,
                            })
                          }
                        />
                      </Column>

                      <Column gap="xs">
                        <Cluster justify="between" align="center">
                          <span className="text-xs text-ink-soft">{`${STAGE_REGION_LABELS[selectedRegion]} saturation`}</span>
                          <span className="font-numeric text-xs text-ink-mute tabular-nums">
                            {`${resolvedRegionTint.saturation}%`}
                          </span>
                        </Cluster>
                        <Slider
                          aria-label="Region saturation"
                          min={0}
                          max={200}
                          step={5}
                          value={resolvedRegionTint.saturation}
                          onValueChange={(nextSat) =>
                            updateSelectedRegionTint({
                              role: resolvedRegionTint.role === 'surface' && nextSat > 100 ? 'primary' : resolvedRegionTint.role,
                              grade: resolvedRegionTint.grade,
                              saturation: nextSat,
                            })
                          }
                        />
                      </Column>
                    </div>
                  </Column>
                </Column>
              </Disclosure>
            </Column>
          </Card>
          </div>

        </div>

        <Separator decorative />

        {/* 2. ORTHOGONAL LAYOUT FRAMES */}
        <Column as="section" aria-labelledby="theme-frame-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-frame-heading">
                2 · Dress any layout frame (Desktop &amp; Phone)
              </Heading>
              <Text variant="soft">
                Layout (`FrameShell` or your own `AppShell`) is separate from {def.label}. Switch frames to verify {def.label} across sidebars, top tabs, menus, rails, and phone convergence.
              </Text>
            </Column>

            <Cluster gap="xs" align="center">
              <Text variant="caption">Frame layout:</Text>
              <Select
                size="sm"
                aria-label="Preview frame layout"
                options={frameOptions}
                value={frameId}
                animated={animated}
                onValueChange={(next) => {
                  if (isFrameId(next)) setFrameId(next)
                }}
              />
            </Cluster>
          </Cluster>

          <div className="grid min-w-0 items-start gap-6 @5xl/showcase:grid-cols-[minmax(0,1fr)_24.5rem]">
            <IsolatedThemeStage
              choice={themeId}
              scheme={scheme}
              pick={stagePick}
              desktop
              height={320}
              label={`${def.label} desktop frame preview`}
              caption={`${def.label} · FrameShell frame="${frameId}"`}
            >
              <FrameAnatomyShell
                frameId={frameId}
                themeLabel={def.label}
                appName={chapter.appName}
                places={meta.places}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                desktop
                animated={animated}
              />
            </IsolatedThemeStage>

            <IsolatedThemeStage
              choice={themeId}
              scheme={scheme}
              pick={stagePick}
              desktop={false}
              width={390}
              height={320}
              label={`${def.label} phone frame preview`}
              caption={`${def.label} · Phone 390 px (PageHead + BottomTabs)`}
            >
              <FrameAnatomyShell
                frameId={frameId}
                themeLabel={def.label}
                appName={chapter.appName}
                places={meta.places}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                desktop={false}
                animated={animated}
              />
            </IsolatedThemeStage>
          </div>
        </Column>

        <Separator decorative />

        {/* 3. SPEC CARD: reference, after what can be tried */}
        <Column as="section" aria-labelledby="theme-spec-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-spec-heading">
                3 · Theme spec
              </Heading>
              <Text variant="soft">
                Visual and sensory base-engine configuration bundled by {def.label}: surfaces, corners, density, fonts, icons, sounds, and motion — decoupled from application layout.
              </Text>
            </Column>
            <Badge variant="secondary">{`theme: "${themeId}"`}</Badge>
          </Cluster>

          <div className="grid gap-4 @3xl/showcase:grid-cols-2">
            <Card title="Surfaces, shapes &amp; physics" description={`Reference: ${meta.originApp}`}>
              <DescriptionList
                items={[
                  { name: 'Best suited for', value: meta.audience },
                  { name: 'Surfaces', value: meta.surfacesSummary },
                  { name: 'Edges & elevation', value: meta.physicsSummary },
                  { name: 'Corners', value: meta.cornersSummary },
                  { name: 'Selection & accent', value: meta.selectionSummary },
                  {
                    name: 'Measures',
                    value: `${def.density.control.md}/${def.density.control.sm}/${def.density.control.xs} px controls · ${def.density.row.height} px rows`,
                  },
                ]}
              />
            </Card>

            <Card
              title="Typography, icons, motion &amp; sound"
              description="Bundled sensory defaults — src/look.ts stays independent of src/App.tsx layout"
              end={<CopyButton size="xs" label="Copy look.ts" value={lookSnippet} showLabel />}
            >
              <Column gap="md">
                <DescriptionList
                  items={[
                    { name: 'Interface & titles', value: `${uiFont} · Titles: ${headingFont}` },
                    { name: 'Figures & code', value: numericFont },
                    { name: 'Icon pack', value: def.iconPack, code: true },
                    { name: 'Numeric updates', value: def.motion.figures && def.motion.figures !== 'still' ? `Rolling · ${def.motion.figures}` : 'Steady' },
                    { name: 'Motion feel', value: `${def.motion.ease} · pace ${def.motion.pace}×` },
                    {
                      name: 'Active sound pack',
                      value: soundOverride ? `${activeSoundLabel} · default: ${defaultSoundLabel}` : activeSoundLabel,
                    },
                  ]}
                />
                <Separator />
                <Cluster justify="between" align="center" wrap>
                  <Text variant="caption">{`Audition ${activeSoundLabel} cues:`}</Text>
                  <Cluster gap="xs" wrap>
                    {INTERACTION_SOUND_CUES.slice(0, 5).map((cue) => (
                      <Button
                        key={cue}
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          playInteractionSound(interactionSoundFor(effectiveSoundPack ?? undefined, cue), {
                            volume: sound.volume ?? DEFAULT_SOUND_VOLUME,
                            respectReducedMotion: false,
                          })
                        }}
                      >
                        <Icon name="volume" />
                        {cue}
                      </Button>
                    ))}
                  </Cluster>
                </Cluster>
              </Column>
            </Card>
          </div>
        </Column>

        <Separator decorative />

        {/* 4. SIDE-BY-SIDE COMPARISON */}
        <Column as="section" aria-labelledby="theme-compare-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-compare-heading">
                4 · Side-by-side theme comparison
              </Heading>
              <Text variant="soft">
                Compare {exampleChapter.appName} ({exampleMeta.places.find((p) => p.id === examplePlace)?.label ?? examplePlace}) in {def.label} vs another theme.
              </Text>
            </Column>

            <Cluster gap="sm" align="center" wrap>
              {compareOpen ? (
                <>
                  <Text variant="caption">Compare against:</Text>
                  <Select<SwatchSelectOption<ThemeChoice>>
                    size="sm"
                    aria-label="Comparison theme"
                    options={compareOptions}
                    value={compareTarget}
                    animated={animated}
                    onValueChange={(v) => v && setCompareTarget(v as ThemeChoice)}
                    renderMark={(opt) => (
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                        style={{ background: opt.swatch }}
                      />
                    )}
                  />
                </>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                aria-expanded={compareOpen}
                onClick={() => setCompareOpen((prev) => !prev)}
              >
                <Icon name={compareOpen ? 'close' : 'split'} />
                {compareOpen ? 'Hide comparison' : 'Open comparison'}
              </Button>
            </Cluster>
          </Cluster>

          {compareOpen ? (
            <Grid min="md" gap="lg">
              <IsolatedThemeStage
                stageId="compare-primary"
                choice={themeId}
                scheme={scheme}
                pick={stagePick}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${exampleChapter.appName} in ${def.label}`}
                caption={`${def.label} · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <ExampleAppRenderer
                  colors={stagePick}
                  exampleId={exampleApp}
                  choice={themeId}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={examplePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-primary"]'
                />
              </IsolatedThemeStage>

              <IsolatedThemeStage
                stageId="compare-secondary"
                choice={compareTarget}
                scheme={scheme}
                pick={stagePick}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${exampleChapter.appName} in ${compareTarget === 'base' ? 'Base' : themePresetById(compareTarget).label}`}
                caption={`${compareTarget === 'base' ? 'Base' : themePresetById(compareTarget).label} · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <ExampleAppRenderer
                  colors={stagePick}
                  exampleId={exampleApp}
                  choice={compareTarget}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={examplePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-secondary"]'
                />
              </IsolatedThemeStage>
            </Grid>
          ) : null}
        </Column>
      </Column>
    </Page>
  )
}
