// One live example in one or two themes, followed by the frame and theme specification.
import * as React from 'react'
import {
  CANONICAL_TINT_SHADES,
  COLOR_HARMONIES,
  COLORS,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_SOUND_VOLUME,
  FRAME_PRESETS,
  INTERACTION_SOUND_CUES,
  INTERACTION_SOUND_PACK_IDS,
  IconProvider,
  PALETTE_PRESETS,
  PortalContainerProvider,
  THEME_PRESET_IDS,
  TONE_PRESETS,
  applyDensity,
  applyNumericFont,
  applyTheme,
  applyThemePreset,
  applyThemeRegionTints,
  colorPalette,
  densityVariables,
  fontById,
  frameById,
  interactionSoundFor,
  isAccentColor,
  isColorHarmony,
  isFrameId,
  isInteractionSoundPackId,
  isPalettePresetId,
  isPaletteRole,
  isThemePresetId,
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
  type IconPackId,
  type InteractionSoundPackId,
  type ThemePresetId,
  type ThemeRegionTints,
  type ThemeScheme,
  type ThemeTintRegion,
  type ThemeTone,
  type TonePreset,
} from '../src/index'
import type { KeptSound } from '../src/assemblies'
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
  Heading,
  Icon,
  Page as InnerPage,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Select,
  Separator,
  Slider,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
  type SelectOption,
} from '../src/primitives'
import { CopyButton, DescriptionList, FieldGroup, FieldRow, Metric } from '../src/components'
import {
  APP_SHELL_STEPS,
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
import { ANDANTE_PLACES, AndanteDemo } from './andante-demo'
import { BreraDemo, type BreraPlaceId } from './brera-demo'
import { SurfaceMaterial } from './surface-material'
import { lookConfigSnippet, tintsEqual } from './look-state'
import { NeoTokyoDemo, type NeoTokyoPlaceId } from './neotokyo-demo'
import { FRONT_DESK_PLACES, FrontDeskApp, SPECIMEN_PLACES, SpecimenApp } from './theme-bench-apps'
import { touchDensity } from './phone'
import { FaceSample } from './typography'
import { benchSearch, type PalettePick, type StagePick } from './theme-address'
import { ICON_PACK_IMPORTS, isIconPackId } from './icon-pack-imports'
import { ComparisonCopy, ExampleData } from './example-state'

export type ThemeChoice = 'base' | ThemePresetId

export type StagedThemeLook = PalettePick & {
  readonly themeId: ThemePresetId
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

const STAGE_TINT_REGIONS = ['sidebar', 'menu', 'titleBar', 'toolbar', 'statusBar', 'card'] as const satisfies readonly ThemeTintRegion[]
type StageTintRegion = (typeof STAGE_TINT_REGIONS)[number]

const STAGE_REGION_LABELS: Readonly<Record<StageTintRegion, string>> = {
  sidebar: 'Sidebar',
  menu: 'Menu & Popovers',
  titleBar: 'Title Bar',
  toolbar: 'Toolbar',
  statusBar: 'Status Bar',
  card: 'Cards',
}

const HARMONY_OPTIONS = COLOR_HARMONIES.map((value) => ({ value, label: HARMONY_LABELS[value] }))
const SURFACE_OPTIONS = STAGE_TINT_REGIONS.map((value) => ({ value, label: STAGE_REGION_LABELS[value] }))
type SettingsTab = 'colours' | 'surfaces' | 'media'

const STAGE_ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'surface', label: 'Neutral', description: 'Theme surface' },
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

type SwatchSelectOption<V extends string = string> = SelectOption & { readonly value: V; readonly swatch: string }

type ThemeMeta = {
  readonly lang?: 'it'
  readonly tags: readonly [string, string]
  readonly audience: string
  readonly originApp: string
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
    tags: ['Compact', 'Layered'],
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
    tags: ['HUD', 'Angular'],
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
    tags: ['Dense', 'Square'],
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
    lang: 'it',
    tags: ['Sport', 'Energy'],
    audience: 'Sports nutrition, training, recovery and everyday wellness',
    originApp: 'Phazly mobile app',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Cool near-white (#f4f5f7) under pure white cards in light; charcoal (#161719) under #212224 cards in dark',
    physicsSummary: 'Top inner highlight + soft ambient card drop, flat 11 px buttons, protruding center BottomTabs action',
    cornersSummary: '8 / 11 / 18 px corners, 11 px buttons, pill chips',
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
    lang: 'it',
    tags: ['Swiss', 'Mono'],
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
    lang: 'it',
    tags: ['Minimal', 'Hairline'],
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
  andante: {
    lang: 'it',
    tags: ['Calm', 'Steady'],
    audience: 'Personal planners, reminders, shared lists and lightweight project trackers',
    originApp: 'Ritmo · daily planner',
    surfacesSummary: 'White paper and a warm off-white sidebar in light mode, charcoal and graphite in dark mode',
    physicsSummary: 'Flat surfaces, fine dividers, system type and a centred column with room for task details',
    cornersSummary: '4 / 6 / 10 / 12 px corners, 6 px buttons, 8 px chips and round checkboxes',
    selectionSummary: 'The palette sets the accent for actions and selection. Lava Red is the default.',
    defaultDevice: 'desktop',
    places: ANDANTE_PLACES,
  },
  brera: {
    lang: 'it',
    tags: ['Ivory', 'Serif'],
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
export type ThemeExample = { id: ExampleId; device: 'desktop' | 'phone'; place: string }

const isExtraExample = (id: string): id is ExtraExampleId => EXTRA_EXAMPLES.some((entry) => entry.id === id)
export const isExampleId = (id: string | null | undefined): id is ExampleId =>
  typeof id === 'string' && (isExtraExample(id) || THEME_CHAPTERS.some((chapter) => chapter.theme === id))

/** The name, the places and the starting device of an example app. */
export function exampleInfo(id: ExampleId): { readonly appName: string; readonly lang: string; readonly places: readonly FramePlace[]; readonly defaultDevice: 'desktop' | 'phone'; readonly fullWindow?: string | undefined } {
  const extra = EXTRA_EXAMPLES.find((entry) => entry.id === id)
  if (extra) return { appName: extra.appName, lang: 'en', places: extra.places, defaultDevice: 'desktop' }
  const theme = id as ThemePresetId
  const { lang = 'en', places, defaultDevice, fullWindow } = THEME_META[theme]
  return { appName: THEME_CHAPTERS.find((chapter) => chapter.theme === theme)!.appName, lang, places, defaultDevice, fullWindow }
}

/** Every example app, the themes' own first, as the options of a `Select`. */
export const EXAMPLE_OPTIONS: readonly SelectOption[] = [
  ...THEME_CHAPTERS.map((entry) => ({ value: entry.theme, label: entry.appName, description: `${entry.label} flagship` })),
  ...EXTRA_EXAMPLES.map((entry) => ({ value: entry.id, label: entry.appName, description: entry.description })),
]

const THEME_OPTIONS = THEME_PRESET_IDS.map((value) => {
  const { label, color } = themePresetById(value)
  return { value, label, swatch: color, tags: THEME_META[value].tags }
})

const ICON_SETS = Object.keys(ICON_PACK_IMPORTS).filter(isIconPackId)

export const COMPARISON_OPTIONS: readonly SwatchSelectOption<ThemeChoice>[] = [
  // design-check-ignore-next-line color-value: neutral baseline swatch
  { value: 'base', label: 'Base', tags: ['Neutral', 'Default'], swatch: '#71717a' },
  ...THEME_OPTIONS,
]

export function themeMark(option: SwatchSelectOption) {
  return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full ring-1 ring-line" style={{ background: option.swatch }} />
}

/** The toolbar can wrap. Give the app and its overlays the same remaining height. */
export function useStageHeight() {
  const viewport = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState({ stageHeight: 320, stageWidth: 0 })
  React.useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ stageHeight: entry.contentRect.height, stageWidth: entry.contentRect.width })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { viewport, ...size }
}

function applyChoiceToElement(
  el: HTMLElement,
  choice: ThemeChoice,
  scheme: ThemeScheme,
  pick: StagePick,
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
        spot: pick.spot !== undefined ? pick.spot : pal?.spot,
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
    spot: pick.spot,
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
  lang,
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
  lang?: string
  choice: ThemeChoice
  scheme: ThemeScheme
  pick: StagePick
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
  const iconPack = THEME_ICON_PACKS[pick.iconPack ?? preset?.iconPack ?? 'dreamdiver']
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
          lang={lang}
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
          title={`${current.label} (${desktop ? 'Desktop frame' : 'Phone frame'})`}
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
  colors: StagePick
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
    case 'andante':
      return <AndanteDemo scheme={scheme} onToggleScheme={onToggleScheme} desktop={desktop} place={activePlace} onPlaceChange={onPlaceChange} animated={animated} keysIn={keysIn} />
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

export type ThemePageProps = {
  themeId: ThemePresetId
  scheme: ThemeScheme
  animated: boolean
  sound: KeptSound
  onScheme: (scheme: ThemeScheme) => void
  stagedLook?: StagedThemeLook | null
  /** Opens another theme on this same page, with the example app in sight. */
  onTheme: (theme: ThemePresetId, example: ThemeExample) => void
  /** The example app kept from the theme before; `null` shows the theme's own app. */
  example: ThemeExample | null
  onExample: (example: ThemeExample) => void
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

  const [customizing, setCustomizing] = React.useState(false)
  const [settingsTab, setSettingsTab] = React.useState<SettingsTab>('colours')
  const [brandOverride, setBrandOverride] = React.useState(stagedLook?.color)
  const seedColor = brandOverride ?? def.color
  const [spotOverride, setSpotOverride] = React.useState(stagedLook?.spot)
  const [activePalette, setActivePalette] = React.useState(stagedLook?.palette)
  const chooseBrandColour = (hex: string) => {
    setSpotOverride(undefined)
    setActivePalette(undefined)
    setBrandOverride(hex === def.color ? undefined : hex)
  }
  const [harmonyOverride, setHarmonyOverride] = React.useState<ColorHarmony | null>(() => stagedLook?.harmony ?? null)
  const [toneOverride, setToneOverride] = React.useState<ThemeTone | null | undefined>(() => stagedLook?.tone)
  const [iconOverride, setIconOverride] = React.useState<IconPackId>()
  const [soundOverride, setSoundOverride] = React.useState<InteractionSoundPackId | null>(null)
  const [tintOverrides, setTintOverrides] = React.useState<Partial<ThemeRegionTints>>(stagedLook?.tints ?? {})
  const [selectedRegion, setSelectedRegion] = React.useState<StageTintRegion>('sidebar')
  const [frameId, setFrameId] = React.useState<FrameId>('workspace')

  const { viewport, stageHeight, stageWidth } = useStageHeight()
  const current = example && isExampleId(example.id) ? example : { id: themeId, device: meta.defaultDevice, place: meta.places[0]!.id }
  const { id: exampleApp, device: appDevice, place: activePlace } = current
  const setActivePlace = (place: string) => onExample({ ...current, place })
  const [compareTarget, setCompareTarget] = React.useState<ThemeChoice>('base')
  if (compareTarget === themeId) setCompareTarget('base')
  const [compareOpen, setCompareOpen] = React.useState(false)

  const [lastNonce, setLastNonce] = React.useState<number | null>(stagedLook?.nonce ?? null)
  if (stagedLook && stagedLook.nonce !== lastNonce) {
    setLastNonce(stagedLook.nonce)
    if (stagedLook.tints) setTintOverrides(stagedLook.tints)
    if (stagedLook.palette) setActivePalette(stagedLook.palette)
    else if (stagedLook.color) chooseBrandColour(stagedLook.color)
    setSpotOverride(stagedLook.spot)
    setHarmonyOverride(stagedLook.harmony ?? null)
    if (stagedLook.tone !== undefined) setToneOverride(stagedLook.tone)
  }

  const activePalettePreset = activePalette ? palettePresetById(activePalette) : null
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
  const resolvedRegionTint = normalizeTint(activeRegionTint) ?? normalizeTint('classic')!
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

  const chooseShade = (shade: CanonicalTintShade) => {
    const { role, material } = resolvedRegionTint
    updateSelectedRegionTint({ role: role === 'surface' && shade === 'soft' ? 'primary' : role, shade, material })
  }

  const stagePick = React.useMemo<StagePick>(
    () => ({
      iconPack: iconOverride,
      palette: activePalette,
      color: activePalette ? undefined : brandOverride,
      harmony: harmonyOverride ?? undefined,
      spot: spotOverride,
      tone: isToneCustomized ? effectiveTone : undefined,
      tints: customizedRegionCount > 0 ? tintOverrides : undefined,
    }),
    [iconOverride, activePalette, brandOverride, spotOverride, harmonyOverride, isToneCustomized, effectiveTone, customizedRegionCount, tintOverrides],
  )

  const harmonySwatches = React.useMemo(() => {
    const swatchesFor = (mode: ColorHarmony) => {
      const compiled = themeSpec({
        theme: def,
        palette: stagePick.palette,
        color: stagePick.color,
        spot: stagePick.spot,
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
  }, [def, stagePick.palette, stagePick.color, stagePick.spot, scheme, effectiveTone])

  const isStageCustomized =
    iconOverride !== undefined ||
    activePalette !== undefined ||
    brandOverride !== undefined ||
    spotOverride !== undefined ||
    harmonyOverride !== null ||
    isToneCustomized ||
    customizedRegionCount > 0 ||
    soundOverride !== null

  const resetStageLook = () => {
    setIconOverride(undefined)
    setActivePalette(undefined)
    setBrandOverride(undefined)
    setSpotOverride(undefined)
    setHarmonyOverride(null)
    setToneOverride(undefined)
    setTintOverrides({})
    setSoundOverride(null)
  }

  const exampleChapter = exampleInfo(exampleApp)
  const examplePlace = exampleChapter.places.some((p) => p.id === activePlace) ? activePlace : exampleChapter.places[0]!.id

  const toggleScheme = React.useCallback(() => {
    onScheme(scheme === 'dark' ? 'light' : 'dark')
  }, [scheme, onScheme])

  const lookSnippet = React.useMemo(
    () =>
      lookConfigSnippet({
        themePreset: themeId,
        iconPack: iconOverride,
        paletteOverride: activePalette ?? null,
        color: effectiveSeed,
        defaultThemeColor: def.color,
        harmony: effectiveHarmony,
        defaultHarmony,
        spot: spotOverride,
        tone: effectiveTone,
        defaultTone: defaultThemeTone,
        soundPack: effectiveSoundPack,
        defaultSoundPack: def.soundPack,
        tints: effectiveTints,
        defaultTints,
      }),
    [themeId, iconOverride, activePalette, spotOverride, effectiveSeed, def, effectiveHarmony, defaultHarmony, effectiveTone, defaultThemeTone, effectiveSoundPack, effectiveTints, defaultTints],
  )

  const paletteGroups = React.useMemo(() => {
    const native: SwatchSelectOption[] = def.palettes.map(({ color, label }) => ({
      value: color, label, swatch: color, tags: color === def.color ? ['Default'] : undefined,
    }))
    if (!native.some((option) => option.value === seedColor)) {
      native.push({ value: seedColor, label: 'Custom', swatch: seedColor })
    }
    return [
      { label: `${def.label} colours`, options: native },
      { label: 'Global palettes', options: PALETTE_PRESETS.map(({ id, label, color }) => ({ value: id, label, swatch: color })) },
    ]
  }, [def, seedColor])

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
        tags: sp === def.soundPack ? ['Default'] : undefined,
      })),
    [soundPackLabels, def.soundPack],
  )
  const activeSoundLabel = effectiveSoundPack ? soundPackLabels[effectiveSoundPack] : 'Base'
  const defaultSoundLabel = def.soundPack ? soundPackLabels[def.soundPack] : 'Base'

  const compareOptions = React.useMemo(
    () => COMPARISON_OPTIONS.filter((option) => option.value !== themeId),
    [themeId],
  )

  const headingFont = def.heading?.font ?? def.font
  const numericFont = def.numeric?.font ?? def.font
  const activeIconSet = iconOverride ?? def.iconPack
  const icons = THEME_ICON_PACKS[activeIconSet]
  const iconOptions = React.useMemo(() => ICON_SETS.map((value) => ({
    value,
    label: THEME_ICON_PACKS[value].label,
    tags: value === def.iconPack ? ['Default'] : undefined,
  })), [def.iconPack])
  const phone = appDevice === 'phone'
  const sideBySide = stageWidth >= (phone ? 804 : 1024)
  const showSpecimen = phone && !compareOpen && stageWidth >= 768 && stageHeight >= 440
  const comparisonName = compareTarget === 'base' ? 'Base' : themePresetById(compareTarget).label
  const previewHeight = phone ? Math.min(stageHeight, 800) : stageHeight
  const wideFrame = stageWidth >= APP_SHELL_STEPS.rail + 2
  const sampleColors = React.useMemo(() => themeVariables({
    theme: themeSpec({ theme: def, ...stagePick }),
    scheme,
    tone: effectiveTone,
  }), [def, stagePick, scheme, effectiveTone])
  const expressive = def.look.typeScale === 'expressive'
  const figureSample = def.numeric?.displayOnly && !expressive ? (
    <div data-type-scale={def.look.typeScale} ref={(el) => { if (el) applyNumericFont(el, numericFont, { displayOnly: true }) }}>
      <Metric variant="plain" size="lg" label={fontById(numericFont).label} value="4,82 M€" />
    </div>
  ) : (
    <Cluster gap="sm" align="center" wrap>
      <FaceSample
        font={numericFont}
        data-type-scale={def.look.typeScale}
        className={expressive ? 'text-5xl font-semibold tracking-tight' : 'type-figure'}
      >
        {expressive ? '1.453' : '1,234.56'}
      </FaceSample>
      <Text variant="note">{fontById(numericFont).label}</Text>
    </Cluster>
  )
  const iconSample = (
    <IconProvider pack={icons}>
      <Cluster gap="md" align="center" wrap>
        <Icon name="home" /><Icon name="search" /><Icon name="stats" /><Icon name="settings" />
        <Text variant="note">{icons.label}</Text>
      </Cluster>
    </IconProvider>
  )

  function preview(secondary: boolean) {
    const choice = secondary ? compareTarget : themeId
    const stageId = secondary ? 'compare-secondary' : 'example'
    return (
      <ComparisonCopy.Provider value={secondary}>
        <IsolatedThemeStage
          stageId={stageId}
          choice={choice}
          scheme={scheme}
          pick={stagePick}
          lang={exampleChapter.lang}
          desktop={!phone}
          width={phone ? 390 : undefined}
          height={previewHeight}
          label={secondary ? `${exampleChapter.appName} in ${comparisonName}` : `${exampleChapter.appName} live preview`}
        >
          <ExampleAppRenderer
            colors={stagePick}
            exampleId={exampleApp}
            choice={choice}
            scheme={scheme}
            onToggleScheme={toggleScheme}
            desktop={!phone}
            activePlace={examplePlace}
            onPlaceChange={setActivePlace}
            animated={animated}
            keysIn={`[data-stage-id="${stageId}"]`}
          />
        </IsolatedThemeStage>
      </ComparisonCopy.Provider>
    )
  }

  const toolbar = (
    <Cluster justify="between" gap="sm" wrap>
      <Cluster gap="sm" wrap>
        <label htmlFor="theme-picker" className="hidden text-sm text-ink-soft @4xl/showcase:inline">Theme</label>
        <Select
          id="theme-picker"
          size="sm"
          aria-label="Theme"
          className="@md/showcase:w-40"
          options={THEME_OPTIONS}
          value={themeId}
          animated={animated}
          onValueChange={(next) => {
            if (isThemePresetId(next) && next !== themeId) {
              onTheme(next, current)
            }
          }}
          renderMark={themeMark}
        />
        <label htmlFor="example-picker" className="ms-2 hidden text-sm text-ink-soft @4xl/showcase:inline">App</label>
        <Select
          id="example-picker"
          size="sm"
          aria-label="Example app"
          className="@md/showcase:w-48"
          options={EXAMPLE_OPTIONS}
          value={exampleApp}
          animated={animated}
          onValueChange={(next) => {
            if (!isExampleId(next) || next === exampleApp) return
            onExample({ id: next, device: appDevice, place: exampleInfo(next).places[0]!.id })
          }}
        />
      </Cluster>
      <Cluster gap="xs" wrap>
        <ToggleGroup
          aria-label="Example app viewport"
          value={appDevice}
          onValueChange={(device) => onExample({ ...current, device })}
          animated={animated}
        >
          <ToggleGroupItem value="desktop" className="@max-sm/showcase:px-1.5">Desktop</ToggleGroupItem>
          <ToggleGroupItem value="phone" className="@max-sm/showcase:px-1.5"><span>Phone<span className="hidden @md/showcase:inline"> 390 px</span></span></ToggleGroupItem>
        </ToggleGroup>
        <Button
          size="sm"
          variant={compareOpen ? 'outline' : 'ghost'}
          aria-label={compareOpen ? 'Hide comparison' : 'Open comparison'}
          title={compareOpen ? 'Hide comparison' : 'Open comparison'}
          aria-expanded={compareOpen}
          onClick={() => setCompareOpen((open) => !open)}
        >
          <Icon name={compareOpen ? 'close' : 'split'} />
          <span className="hidden @5xl/showcase:inline">Compare</span>
        </Button>
        <Popover open={customizing} onOpenChange={setCustomizing}>
          <PopoverTrigger asChild hint="Customize">
            <Button size="sm" variant="outline" aria-label="Customize">
              <Icon name="sliders" />
              <span className="hidden @3xl/showcase:inline">Customize</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" width="sm" animated={animated}>
            <Column gap="md">
              <Cluster justify="between" align="center" gap="xs" wrap={false}>
                <PopoverTitle className="flex min-w-0 items-center gap-2">
                  <Dot color={effectiveSeed} />
                  <span className="truncate">{def.label}</span>
                </PopoverTitle>
                <Cluster gap="xs" align="center" wrap={false}>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={`Reset ${def.label}`}
                    aria-disabled={!isStageCustomized}
                    className="aria-disabled:opacity-50"
                    onAction={isStageCustomized ? resetStageLook : undefined}
                  >
                    Reset
                  </Button>
                  <CopyButton size="xs" label="Copy code" value={lookSnippet} showLabel />
                  <Button variant="ghost" size="icon-sm" edge="end" aria-label="Close customization" onAction={() => setCustomizing(false)}>
                    <Icon name="close" />
                  </Button>
                </Cluster>
              </Cluster>
              <Tabs<SettingsTab> value={settingsTab} onValueChange={setSettingsTab} animated={animated}>
                <TabsList aria-label="Theme settings">
                  <TabsTrigger value="colours" className="flex-auto justify-center px-2">Colours</TabsTrigger>
                  <TabsTrigger value="surfaces" className="flex-auto justify-center px-2">Surfaces</TabsTrigger>
                  <TabsTrigger value="media" className="flex-auto justify-center px-2">Icons &amp; sound</TabsTrigger>
                </TabsList>
                <TabsContent value="colours">
                  <FieldGroup variant="quiet" aria-label="Colours">
                    <FieldRow label="Palette">
                      <Select<SwatchSelectOption>
                        aria-label="Palette"
                        options={[]}
                        groups={paletteGroups}
                        renderMark={themeMark}
                        value={activePalette ?? seedColor}
                        onValueChange={(next) => {
                          if (isPalettePresetId(next)) {
                            setActivePalette(next)
                            setSpotOverride(undefined)
                          } else if (isAccentColor(next)) chooseBrandColour(next)
                        }}
                        animated={animated}
                      />
                    </FieldRow>
                    <FieldRow label="Brand colour">
                      <ColorPicker
                        aria-label="Brand colour"
                        className="ms-auto w-fit"
                        value={effectiveSeed}
                        harmony={effectiveHarmony}
                        swatches={COLORS}
                        animated={animated}
                        onValueChange={chooseBrandColour}
                      />
                    </FieldRow>
                    <FieldRow label="Harmony">
                      <Select
                        aria-label="Harmony"
                        options={HARMONY_OPTIONS}
                        value={effectiveHarmony}
                        animated={animated}
                        onValueChange={(next) => {
                          if (isColorHarmony(next)) setHarmonyOverride(next === defaultHarmony ? null : next)
                        }}
                        renderMark={({ value }) => (
                          <span aria-hidden="true" className="inline-flex shrink-0 -space-x-1">
                            {harmonySwatches[value].map((hex) => (
                              <span key={hex} className="size-2.5 rounded-full ring-1 ring-raised" style={{ backgroundColor: hex }} />
                            ))}
                          </span>
                        )}
                      />
                    </FieldRow>
                    <FieldRow label="Intensity">
                      <ToggleGroup<TonePreset>
                        aria-label="Colour intensity"
                        value={effectiveTonePreset}
                        onValueChange={(next) => setToneOverride(next === defaultTonePreset ? undefined : presetTone(next))}
                        animated={animated}
                      >
                        {TONE_PRESETS.map((preset) => (
                          <ToggleGroupItem key={preset} value={preset}>{STAGE_TONE_LABELS[preset]}</ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </FieldRow>
                  </FieldGroup>
                </TabsContent>
                <TabsContent value="surfaces">
                  <Column gap="sm">
                    <FieldGroup variant="quiet" aria-label="Surface tint">
                      <FieldRow label="Surface">
                        <Select
                          aria-label="Surface"
                          options={SURFACE_OPTIONS}
                          value={selectedRegion}
                          onValueChange={(next) => {
                            const region = STAGE_TINT_REGIONS.find((id) => id === next)
                            if (region) setSelectedRegion(region)
                          }}
                          animated={animated}
                        />
                      </FieldRow>
                      <FieldRow label="Material">
                        <SurfaceMaterial tint={resolvedRegionTint} onChange={updateSelectedRegionTint} animated={animated} />
                      </FieldRow>
                      <FieldRow label="Tint colour">
                        <Select
                          aria-label="Tint colour"
                          options={STAGE_ROLE_OPTIONS}
                          value={resolvedRegionTint.role}
                          animated={animated}
                          onValueChange={(next) => {
                            if (isPaletteRole(next)) {
                              updateSelectedRegionTint({ ...resolvedRegionTint, role: next })
                            }
                          }}
                        />
                      </FieldRow>
                      <FieldRow label="Shade">
                        <ToggleGroup<CanonicalTintShade>
                          aria-label="Region tonal preset"
                          value={resolvedRegionTint.shade}
                          onValueChange={chooseShade}
                          animated={animated}
                        >
                          {CANONICAL_TINT_SHADES.map((shade) => (
                            <ToggleGroupItem key={shade} value={shade} className="px-2">{STAGE_SHADE_LABELS[shade]}</ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </FieldRow>
                      <FieldRow
                        label={<span className="inline-block w-20">Lightness</span>}
                        end={
                          <span className="w-12 text-end font-numeric text-xs text-ink-soft tabular-nums">
                            {resolvedRegionTint.grade > 0 ? '+' : ''}{resolvedRegionTint.grade}%
                          </span>
                        }
                      >
                        <Slider
                          aria-label="Lightness"
                          min={-100}
                          max={100}
                          step={5}
                          value={resolvedRegionTint.grade}
                          onValueChange={(grade) => updateSelectedRegionTint({ ...resolvedRegionTint, grade })}
                        />
                      </FieldRow>
                      <FieldRow
                        label={<span className="inline-block w-20">Saturation</span>}
                        end={<span className="w-12 text-end font-numeric text-xs text-ink-soft tabular-nums">{resolvedRegionTint.saturation}%</span>}
                      >
                        <Slider
                          aria-label="Saturation"
                          min={0}
                          max={200}
                          step={5}
                          value={resolvedRegionTint.saturation}
                          onValueChange={(saturation) =>
                            updateSelectedRegionTint({
                              ...resolvedRegionTint,
                              role: resolvedRegionTint.role === 'surface' && saturation > 100 ? 'primary' : resolvedRegionTint.role,
                              saturation,
                            })
                          }
                        />
                      </FieldRow>
                    </FieldGroup>
                    <Cluster justify="end">
                      <Button
                        size="xs"
                        variant="ghost"
                        aria-disabled={!isSelectedRegionCustomized}
                        className="aria-disabled:opacity-50"
                        onAction={isSelectedRegionCustomized ? () => updateSelectedRegionTint(defaultTints[selectedRegion]) : undefined}
                      >
                        <Icon name="refresh" /> Reset {STAGE_REGION_LABELS[selectedRegion]}
                      </Button>
                    </Cluster>
                  </Column>
                </TabsContent>
                <TabsContent value="media">
                  <Column gap="lg">
                    <FieldGroup variant="quiet" aria-label="Icons and sound">
                      <FieldRow label="Icon set">
                        <Select
                          aria-label="Icon set"
                          options={iconOptions}
                          value={activeIconSet}
                          animated={animated}
                          onValueChange={(next) => {
                            if (isIconPackId(next)) setIconOverride(next === def.iconPack ? undefined : next)
                          }}
                          renderMark={({ value }) => (
                            <IconProvider pack={THEME_ICON_PACKS[value]}>
                              <span aria-hidden="true" className="flex shrink-0 items-center gap-2">
                                <Icon name="home" /><Icon name="search" /><Icon name="settings" />
                              </span>
                            </IconProvider>
                          )}
                        />
                      </FieldRow>
                      <FieldRow label="Sound pack">
                        <Select
                          aria-label="Sound pack"
                          options={soundOptions}
                          value={effectiveSoundPack ?? ''}
                          animated={animated}
                          onValueChange={(next) => {
                            if (isInteractionSoundPackId(next)) setSoundOverride(next === def.soundPack ? null : next)
                          }}
                        />
                      </FieldRow>
                    </FieldGroup>
                    <Column gap="sm">
                      <Text variant="soft">Preview sounds</Text>
                      <Cluster gap="xs" wrap>
                        {(['commit', 'toggle', 'undo'] as const).map((cue) => (
                          <Button
                            key={cue}
                            aria-label={`Play ${cue} sound`}
                            size="sm"
                            variant="ghost"
                            onAction={() => {
                              playInteractionSound(interactionSoundFor(effectiveSoundPack ?? undefined, cue), {
                                volume: sound.volume ?? DEFAULT_SOUND_VOLUME,
                                respectReducedMotion: false,
                              })
                            }}
                          >
                            <Icon name="volume" /> {cue.charAt(0).toUpperCase() + cue.slice(1)}
                          </Button>
                        ))}
                      </Cluster>
                    </Column>
                  </Column>
                </TabsContent>
              </Tabs>
            </Column>
          </PopoverContent>
        </Popover>
        {exampleChapter.fullWindow && (
          <Button asChild size="sm" variant="outline">
            <a href={exampleChapter.fullWindow} target="_blank" rel="noreferrer">Open {exampleChapter.appName} <Icon name="external" /></a>
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          aria-label="Open full window"
          title="Open full window"
          onClick={() => {
            const search = benchSearch({ theme: themeId, app: exampleApp, scheme, device: appDevice, place: examplePlace }, animated, stagePick)
            window.open(`theme-bench.html${search}`, '_blank', 'noopener,noreferrer')
          }}
        >
          <Icon name="external" />
          <span className="hidden @6xl/showcase:inline">Open full window</span>
        </Button>
      </Cluster>
    </Cluster>
  )

  return (
    <div data-showcase-page={def.label.toLowerCase()}>
      <Column gap="2xl">
        <ExampleData app={exampleApp}>
          <section aria-labelledby="showcase-title">
            <div className="flex h-[calc(var(--app-height)-var(--titlebar-height))] min-h-min min-w-0 flex-col gap-3 py-3">
              <div className="sr-only">
                <Heading id="showcase-title" tabIndex={-1} size="page">{def.label}</Heading>
              </div>
              {toolbar}
              {compareOpen && (
                <Cluster justify="between" align="center" gap="sm" wrap>
                  <Cluster gap="sm" wrap>
                    <Text variant="soft">{def.label} vs.</Text>
                    <Select<SwatchSelectOption<ThemeChoice>>
                      size="sm"
                      aria-label="Comparison theme"
                      options={compareOptions}
                      value={compareTarget}
                      animated={animated}
                      onValueChange={(v) => (v === 'base' || isThemePresetId(v)) && setCompareTarget(v)}
                      renderMark={themeMark}
                    />
                  </Cluster>
                  <Text variant="caption">
                    {exampleChapter.appName} · {activePalettePreset?.label ?? (brandOverride ? 'Shared brand colour' : 'Each theme’s own colours')}
                    {iconOverride && ` · ${icons.label}`}
                  </Text>
                </Cluster>
              )}
              <div ref={viewport} className="min-h-96 flex-1 [contain:size]">
                <div className={`grid min-w-0 items-start gap-6 ${
                  compareOpen && sideBySide
                    ? phone ? 'mx-auto max-w-5xl grid-cols-2' : 'grid-cols-2'
                    : showSpecimen ? 'mx-auto max-w-4xl grid-cols-[390px_minmax(0,1fr)]' : ''
                }`}>
                  {preview(false)}
                  {compareOpen && sideBySide && preview(true)}
                  {showSpecimen && (
                    <aside aria-label={`${def.label} samples`} className="min-w-0 self-center px-4">
                      <Column gap="xl">
                        <Column gap="sm">
                          <Cluster gap="sm" align="center" wrap>
                            <Heading level={2} size="section">
                              <FaceSample font={headingFont} data-type-scale={def.look.typeScale} className="type-title">{def.label}</FaceSample>
                            </Heading>
                            {meta.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                          </Cluster>
                          <Text variant="soft">{chapter.origin}</Text>
                        </Column>
                        <Column gap="sm">
                          <Text variant="caption">{activePalettePreset?.label ?? def.palettes.find((p) => p.color === effectiveSeed)?.label ?? 'Custom'} · {HARMONY_LABELS[effectiveHarmony]}</Text>
                          <div className="flex gap-2">
                            {['paper', 'paper-2', 'line', 'ink', 'accent', 'spot'].map((role) => (
                              <span key={role} title={role} className="size-10 rounded-sm border border-line" style={{ backgroundColor: sampleColors[`--color-${role}`] }} />
                            ))}
                          </div>
                        </Column>
                        <Column gap="sm">
                          <Text variant="caption">Typography</Text>
                          <FaceSample font={def.font} className="text-xl">{fontById(def.font).label}</FaceSample>
                          {figureSample}
                        </Column>
                        <Column gap="sm">
                          <Text variant="caption">Icons</Text>
                          {iconSample}
                        </Column>
                      </Column>
                    </aside>
                  )}
                </div>
              </div>
            </div>
            {compareOpen && !sideBySide && (
              <Column gap="sm">
                <Heading level={2} size="section">{comparisonName}</Heading>
                {preview(true)}
              </Column>
            )}
          </section>
        </ExampleData>

        <Separator decorative />

        {/* 2. ORTHOGONAL LAYOUT FRAMES */}
        <Column as="section" aria-labelledby="theme-frame-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-frame-heading">
                Layout frames
              </Heading>
              <Text variant="soft">
                {wideFrame ? `Try ${def.label} on desktop and phone with the same frame.` : 'Widen the window to see the desktop frame alongside the phone.'}
              </Text>
            </Column>

            {wideFrame && <Cluster gap="xs" align="center" wrap>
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
            </Cluster>}
          </Cluster>

          <div className="grid min-w-0 items-start gap-6 @6xl/showcase:grid-cols-[minmax(0,1fr)_24.5rem]">
            {wideFrame && <IsolatedThemeStage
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
                appName={exampleChapter.appName}
                places={exampleChapter.places}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                desktop
                animated={animated}
              />
            </IsolatedThemeStage>}

            <IsolatedThemeStage
              choice={themeId}
              scheme={scheme}
              pick={stagePick}
              desktop={false}
              width={390}
              height={320}
              label={`${def.label} phone frame preview`}
              caption={`${def.label} · Phone (PageHead + BottomTabs)`}
            >
              <FrameAnatomyShell
                frameId={frameId}
                themeLabel={def.label}
                appName={exampleChapter.appName}
                places={exampleChapter.places}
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
                Theme spec
              </Heading>
              <Text variant="soft">
                {chapter.description}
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
              end={<CopyButton size="xs" label="Copy look.ts" value={lookSnippet} showLabel />}
            >
              <Column gap="md">
                <DescriptionList
                  items={[
                    { name: 'Interface', value: <FaceSample font={def.font}>{fontById(def.font).label}</FaceSample> },
                    {
                      name: 'Titles',
                      value: (
                        <span data-type-scale={def.look.typeScale} className="type-title">
                          <FaceSample font={headingFont}>{fontById(headingFont).label}</FaceSample>
                        </span>
                      ),
                    },
                    {
                      name: def.numeric?.displayOnly ? 'Display figures' : 'Numbers',
                      value: figureSample,
                    },
                    ...(def.monoFont ? [{ name: 'Code', value: <FaceSample font={def.monoFont}>{fontById(def.monoFont).label}</FaceSample> }] : []),
                    { name: 'Icon pack', value: iconSample },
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
                  <Text variant="caption">{`Preview ${activeSoundLabel} sounds`}</Text>
                  <Cluster gap="xs" wrap>
                    {INTERACTION_SOUND_CUES.slice(0, 5).map((cue) => (
                      <Button
                        key={cue}
                        aria-label={`Play ${cue} sound`}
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
      </Column>
    </div>
  )
}
