// The toolkit's showcase, built with its own AppShell. The overview leads from individual primitives to whole app
// prototypes, with foundations and design guidance in the reference. The live demos below are indexed in catalog.ts.
// Look settings are also in the address: `?theme=amber-bold&scheme=dark&shape=sharp&density=compact`, and the language
// the toolkit's parts speak, `&lang=it` (English or Italian).
// The themes are the toolkit's own baseline (`base`) and palettes it builds from one colour (`<colour>-<combination>`,
// such as `blue-clean`): an app's themes live in the app. Motion is on initially. `?animated=0` switches it off. Hover,
// pressed and focus are forced with `data-force` (see showcase.css), so they can be seen at once. What only opens on a
// gesture opens from the address: `?open=menu`, `popover`, `select`, `tooltip`, `date`, `datetime`, `range`,
// `date-picks`, `dialog`, `drawer`, `sheet`, `sheet-left`, `viewer`, `viewer-loading`, `viewer-error` (several, with
// commas); an address that opens something, or ends in `#<section>`, starts in the view that holds it.
// Not shown: `DesktopSurface` (a separate system window of the desktop shell) and the headless re-exports
// (`Collapsible`, `Field`, `PopoverPrimitive`), which have no form of their own.
import './showcase.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { DatePicker } from '@ark-ui/react/date-picker'
import { parseDate } from '@internationalized/date'
import { Archive, ArrowUpDown as ArrowDownUp, Bell, ChevronRight, CogFour as Settings, CornerUpLeft as Reply, Dots as Ellipsis, Inbox, PanelLeft, Plus, Search, Terminal, Trash as Trash2 } from '../src/internal/SigridIcons'
import { BACKDROP, BASE_THEME, COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, DEFAULT_MOTION_FEEL, DEFAULT_MOTION_SETTINGS, type ColorHarmony, type MotionSettings, MOTION_EASE_NAMES, isColorHarmony, isMotionEase, isSidebarKind, isThemeRadii, type MotionEase, MotionProvider, COLORS, COLOR_NAMES, cn, TAG_COLOR, TAG_HUES, TAG_PILL, DENSITIES, DEFAULT_SHAPE, THEME_SHAPES, isThemeShape, PALETTE_COMBOS, applyDensity, applyFont, DEFAULT_FONT, applyTheme, colorTheme, contrast, tokensFor, isAccentColor, isDensityId, markHueAttrs, paletteTheme, presetTone, tonePresetOf, useMotion, useMedia, usePhone, WordsProvider, useLocale, useWords, type DensityId, type SidebarKind, type ThemeDef, type ThemeRadii, type ThemeScheme, type ThemeShape, type ThemeTone, HUE_NAMES, TONE_PRESETS, grayScale, hueScale, type TonePreset, LOCALE_BY_LANGUAGE, WORDS_BY_LANGUAGE, type SigridLanguage } from '../src/index'
import { Logo, Badge, Button, Avatar, Checkbox, ColorPicker, Card as SampleCard, Cluster, Column, Dot, Heading, Separator, Text, Slider, Progress, ProgressRing, ProgressSegments, Loading, Skeleton, Count, Switch, Tabs, TabsContent, TabsList, TabsTrigger, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuHeader, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, Icon, Input, Kbd, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, RadioGroup, RadioGroupItem, Select, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Shortcut, Textarea, Thumbnail, ToggleGroup, ToggleGroupItem, Tooltip, isIconName, type IconName } from '../src/primitives'
import { FrameSurface, type FrameSurfaceHandle, type FrameSize, ConfirmDialog, Message, PermissionRequest, Reasoning, Suggestions, ToolCall, Calendar, calendarWords, Combobox, SearchField, CopyButton, Disclosure, InputGroup, InputGroupButton, InputGroupPills, InputGroupText, ItemList, ItemRow, OverflowList, DescriptionList, SettingRow, Steps, type StepItem, FormField, FieldDefaults, FieldGroup, FieldRow, ChipsInput, DateField, DateRangeField, dayPicks, rangePicks, DateTimeField, Dialog, DurationField, Empty, Note, MarkdownBlocks, InlineMarkdown, Swatches, Toasts, type DateRange, type ToastItem } from '../src/components'
import { AppShell, BottomTab, BottomTabs, DocumentTab, DocumentTabs, ToolbarTab, ToolbarTabs, Inspector, DrawerButton, SidebarRow, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarGroup, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarTitle, WindowControls, Sidebar, SidebarGroup, NavItem, NavList, AppShellContext } from '../src/layout'
import { FileMap, Treemap } from '../src/assemblies/Treemap'
import { Heatmap, type HeatmapDay } from '../src/assemblies/Heatmap'
import { BarChart, ComboChart, LineChart, PieChart, RadialGauge } from '../src/chart'
import { AgentSteering, type SteeringNote, type SteeringStep, AuthForm, type AuthMode, CardCarousel, ContactForm, Lightbox, Wizard, AttachmentMarks, Chat, type ChatMessage, CommandPalette, CommandsProvider, Conversation, PromptInput, type PromptInputMark, SwipeDeck, type SwipeDeckLayout, AttachmentViewer, AttachmentsSection, ThemeGallery, ColorMatch, useCommandKey, useCommandPalette, TonePresetChoice, Tree, type AttachmentView, type KeptMotion, type TreeNode } from '../src/assemblies'
import { GuidelinesView, PhilosophyView, PracticesView } from './guide'
import { AgentsView } from './agents-guide'
import { PhoneLayouts } from './phone'
import { NavPatterns } from './nav-patterns'
import {
  AccountMenu,
  BottomTabsSample,
  PageHeadSample,
  CommandPaletteSample,
  DrawerSample,
  HubGridSample,
  NavPagesSample,
  OnThisPageSample,
  PillBarSample,
  RailSample,
  SheetPileSample,
  SwipePagerSample,
  ToolbarPagerSample,
  ToolbarTabsSample,
} from './nav-components'
import { ExamplesView } from './examples'
import { DataTables, Graphs, LongLists, RichTexts, Reorders, Tables } from './data'
import { AvatarExample, SaveExample } from './editing-examples'
import { WidgetGridExample } from './widget-grid'
import { Kanban } from './kanban'
import { Voice } from './voice'
import { LinesComposers } from './lines-composer'
import { Schedules } from './schedule'
import { CodeViews, Terminals } from './terminal-code'
import { LayoutParts } from './layout-parts'
import { HoverCardExample, MenubarExample, SearchableSelectExample } from './interaction-examples'
import { DialogClose, DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../src/primitives'
import { Grid, Picture } from '../src/primitives'
import { SearchableSelect } from '../src/components'
import { ArticleSample } from './reading'
import { Docks } from './dock'
import { HoverFollow, PopoverAnchor, type DialogWidth, type SheetWidth } from '../src/primitives'
import { APP_SHELL_STEPS, ContentSplit, SplitPane } from '../src/layout'
import { VirtualList } from '../src/virtual'
import { Cell, Code, Go, LookSearch, Page, Row, Section, SectionTools, See, showcaseHref } from './parts'
import { Typography } from './typography'
import { VIEWS, findDemo, type DemoId, type ViewTarget } from './catalog'
import { DemoPager, ShowcaseCommands, ShowcaseIndex, useShowcaseNav } from './navigation'
import { DemoSound } from './demo-sound'
import { CatalogGroups, ChapterIndex, Overview } from './overview'
import { LookPanel } from './look-panel'
import { DEMO_MOVEMENTS, DemoMotionSettings, MotionNavigation, MotionSettingsSection } from './motion-gallery'

const IconNavigator = React.lazy(() => import('./icon-navigator'))

/* ———— The address ———— */

// A page that cannot carry an address of its own (the showcase published inside another page) names its starting
// choices in `SIGRID_SHOWCASE_DEFAULTS`, written as the address would be: `?theme=blue-clean`.
// These examples emit interaction events through a control, a command, validation or a gesture.
const SOUND_DEMOS = new Set<DemoId>([
  'button', 'checkbox', 'switch', 'slider', 'progress', 'sheet',
  'form-field', 'pickers', 'auth-form', 'contact-form', 'rich-text', 'item-rows', 'description-rows',
  'composition', 'sidebar-controls', 'data-table', 'reorder', 'graph',
  'nav-pages', 'sheet-pile', 'swipe-deck', 'card-carousel', 'command-palette',
])

const params = new URLSearchParams(location.search || (window as { SIGRID_SHOWCASE_DEFAULTS?: string }).SIGRID_SHOWCASE_DEFAULTS || '')
const isOpenDemo = (name: string) => (new URLSearchParams(location.search || params).get('open') ?? '').split(',').includes(name)

/** The base colours of the showcase's palettes: six of the toolkit's free colours, far apart in hue. */
const SEEDS = COLORS.filter((_, i) => i % 3 === 1)

/**
 * The themes of the showcase, made only of what the toolkit has: its gray baseline, and for each base colour the three
 * palettes the toolkit builds from it. The id is what the address carries (`base`, `blue-clean`, `amber-bold`…).
 */
const THEMES: readonly ThemeDef[] = [
  BASE_THEME,
  ...SEEDS.flatMap((seed) =>
    PALETTE_COMBOS.map((combo) => ({ ...paletteTheme({ seed, combo }), id: `${COLOR_NAMES[seed].toLowerCase()}-${combo}`, label: `${COLOR_NAMES[seed]}, ${combo}` })),
  ),
]
type ThemeId = string
const DEFAULT_SHOWCASE_THEME = 'blue-clean'
const isThemeId = (value: unknown): value is ThemeId => THEMES.some((t) => t.id === value)
const themeById = (id: ThemeId): ThemeDef => THEMES.find((t) => t.id === id) ?? BASE_THEME
/**
 * The theme made in the showcase from one colour ("Match colours"): `?theme=yours&color=00857a&harmony=complementary&spot=ff8a00`,
 * where `harmony` is one of the four colour-wheel harmonies and `spot` is omitted (auto), a `#rrggbb` colour, or `none`.
 */
const YOURS = 'yours'
type Spot = string | null | undefined
const hexParam = (name: string) => {
  const value = `#${params.get(name) ?? ''}`
  return isAccentColor(value) ? value.toLowerCase() : null
}
const givenSpot = params.get('spot')
const givenHarmony = params.get('harmony')
const givenSidebar = params.get('sidebar')
const givenGround = params.get('ground')
const initialColor = hexParam('color') ?? SEEDS[0]!
const initialHarmony: ColorHarmony = isColorHarmony(givenHarmony) ? givenHarmony : DEFAULT_COLOR_HARMONY
const initialSpot: Spot = givenSpot === 'none' ? null : (hexParam('spot') ?? undefined)
const initialSidebar: SidebarKind | null = isSidebarKind(givenSidebar) ? givenSidebar : null
const initialGround: string | null = givenGround === 'neutral' ? 'neutral' : hexParam('ground')
/** The colours are the ones chosen: the engine's tone does not move them. */
const AS_CHOSEN: ThemeTone = { intensity: 'theme', light: 'theme' }
const initialTheme: ThemeId = params.get('theme') === YOURS ? YOURS : isThemeId(params.get('theme')) ? (params.get('theme') as ThemeId) : DEFAULT_SHOWCASE_THEME
const initialScheme: ThemeScheme = params.get('scheme') === 'dark' ? 'dark' : 'light'
/** `?lang=en|it`: the language the toolkit's parts speak (`WORDS_BY_LANGUAGE`); anything else is English. */
const givenLanguage = params.get('lang')
const isLanguage = (value: string | null): value is SigridLanguage => value !== null && Object.keys(WORDS_BY_LANGUAGE).includes(value)
const initialLanguage: SigridLanguage = isLanguage(givenLanguage) ? givenLanguage : 'en'
/** `?density=compact|normal|large`: one of the toolkit's presets; anything else is `normal`. */
const givenDensity = params.get('density')
const initialDensity: DensityId = isDensityId(givenDensity) ? givenDensity : 'normal'
function parseRadiiParam(raw: string | null): ThemeRadii | null {
  if (!raw) return null
  const parts = raw.split(',').map((n) => (n === '' ? undefined : Number(n)))
  const candidate = {
    sm: parts[0],
    md: parts[1],
    lg: parts[2],
    xl: parts[2],
    ...(parts[3] !== undefined ? { button: parts[3] } : {}),
    ...(parts[4] !== undefined ? { chip: parts[4] } : {}),
  }
  return isThemeRadii(candidate) ? candidate : null
}
function formatRadiiParam(radii: ThemeRadii | null): string | null {
  if (!radii) return null
  const out = [radii.sm, radii.md, radii.lg]
  if (radii.button !== undefined || radii.chip !== undefined) {
    out.push(radii.button ?? radii.md)
    if (radii.chip !== undefined) out.push(radii.chip)
  }
  return out.join(',')
}
const initialRadii: ThemeRadii | null = parseRadiiParam(params.get('radii'))

/** The palettes of the strip: three accents far apart, each in light and dark. */
const STRIP: ThemeId[] = [BASE_THEME.id, 'blue-clean', 'amber-bold']

/* ———— Layout helpers ———— */

type State = 'default' | 'hover' | 'active' | 'focus' | 'disabled' | 'invalid'
const STATES: State[] = ['default', 'hover', 'active', 'focus', 'disabled']

/**
 * Puts `data-force` (and any other attribute) on the element it wraps, or on the descendants that match `selector`:
 * for parts the showcase cannot pass props to (the button of a select, an item inside an open menu).
 */
function Forced({ state, attrs, selector, children }: { state?: string | undefined; attrs?: Record<string, string> | undefined; selector?: string | undefined; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const targets = selector ? Array.from(root.querySelectorAll<HTMLElement>(selector)) : root.firstElementChild ? [root.firstElementChild as HTMLElement] : []
    for (const t of targets) {
      if (state && state !== 'default') t.setAttribute('data-force', state)
      for (const [k, v] of Object.entries(attrs ?? {})) t.setAttribute(k, v)
    }
  })
  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  )
}

/** The props of a control in a state: `data-force` for the pointer and focus states, `disabled`, `aria-invalid`. */
function stateProps(state: State): Record<string, unknown> {
  if (state === 'disabled') return { disabled: true }
  if (state === 'invalid') return { 'aria-invalid': true }
  if (state === 'default') return {}
  return { 'data-force': state }
}

/* ———— Sample data ———— */

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const ATTACHMENTS: AttachmentView<string>[] = [
  { id: 'a1', kind: 'file', title: 'Quarterly report.pdf', detail: '2.4 MB', href: null, state: 'ready', open: 'open-a1', remove: 'remove-a1', thumbnail: true },
  { id: 'a2', kind: 'link', title: 'Layout ideas', detail: null, href: 'https://example.com/layout', state: 'ready', open: 'open-a2', remove: 'remove-a2' },
  { id: 'a3', kind: 'email', title: 'Re: contract renewal', detail: 'Marco Rossi', href: null, state: 'arriving', open: null, remove: 'remove-a3' },
  { id: 'a4', kind: 'file', title: 'Site survey.mov', detail: '212 MB', href: null, state: 'overLimit', open: null, remove: 'remove-a4' },
]

const TOASTS: ToastItem[] = [
  { id: 't1', text: 'Moved to Archive', undo: { hint: 'Z', onClick: () => {} } },
  {
    id: 't2',
    text: 'Reminder set',
    actions: [
      { label: 'When', items: [{ id: 'today', label: 'Today', pressed: true, onClick: () => {} }, { id: 'tomorrow', label: 'Tomorrow', onClick: () => {} }, { id: 'week', label: 'In a week', onClick: () => {} }] },
    ],
  },
  { id: 't3', text: 'Item deleted', undo: { onClick: () => {} } },
  { id: 't4', text: 'Could not reach the server', kind: 'error' },
]

/** A page of reading whose title and second paragraph open with a quotation mark: both hang it into the margin. */
const ARTICLE = `## “Typography is what language looks like.”

Ellen Lupton, in an interview about the craft of setting text.

“A quotation mark has almost no ink at its edge,” so a line that opens with one reads as indented, though it is aligned with the lines under it.`

const MARKDOWN = `**Before the call**

- Check the *contract* number
- Ask about the \`meter\` reading
- [x] Find last year's bill
- [ ] Write down the questions

> The office opens at 9.

1. Call
2. Write to [Marco](https://example.com)

\`\`\`sh
npm run check -- --fix
\`\`\``

const SELECT_OPTIONS = [
  { value: 'drafts', label: 'Drafts' },
  { value: 'shared', label: 'Shared' },
  { value: 'archive', label: 'Archive' },
]
const SELECT_GROUPS = [
  { label: 'Personal', options: [{ value: 'travel', label: 'Travel', color: COLORS[10] as string }, { value: 'contracts', label: 'Contracts', color: COLORS[4] as string }] },
  { label: 'Team', options: [{ value: 'reports', label: 'Reports', color: COLORS[7] as string }] },
]

/* ———— Sections ———— */

function Tokens() {
  const swatch = (name: string, cls: string) => (
    <Cell key={name} label={name}>
      <span data-token={name} className={`block size-10 rounded-md shadow-xs ${cls}`} />
    </Cell>
  )
  return (
    <Section id="tokens" title="Tokens" note="The colours are the theme engine's, for the theme and scheme chosen above; the type, corners and elevation are theme.css's.">
      <Row label="Surfaces">
        {swatch('paper', 'bg-paper')}
        {swatch('paper-2', 'bg-paper-2')}
        {swatch('raised', 'bg-raised')}
        {swatch('sidebar-paper', 'bg-sidebar-paper')}
        {swatch('selected', 'bg-selected')}
        {swatch('accent-soft', 'bg-accent-soft')}
      </Row>
      <Row label="Ink and lines">
        {swatch('ink', 'bg-ink')}
        {swatch('ink-soft', 'bg-ink-soft')}
        {swatch('ink-mute', 'bg-ink-mute')}
        {swatch('line', 'bg-line')}
        {swatch('input', 'bg-input')}
        {swatch('ring', 'bg-ring')}
      </Row>
      <Row label="Primary and marks">
        {swatch('primary', 'bg-primary')}
        {swatch('accent-mark', 'bg-accent-mark')}
        {swatch('accent', 'bg-accent')}
        {swatch('accent-hover', 'bg-accent-hover')}
        {swatch('accent-active', 'bg-accent-active')}
        {swatch('ring', 'bg-ring')}
      </Row>
      <Row label="Secondary and spot">
        {swatch('selected', 'bg-selected')}
        {swatch('selected-ink', 'bg-selected-ink')}
        {swatch('sidebar-selected', 'bg-sidebar-selected')}
        {swatch('spot', 'bg-spot')}
        {swatch('spot-soft', 'bg-spot-soft')}
        {swatch('spot-ink', 'bg-spot-ink')}
      </Row>
      <Row label="Harmony roles">
        {(['harmony-1', 'harmony-2', 'harmony-3', 'harmony-4'] as const).map((slot) => (
          <Cell key={slot} label={slot}>
            <span data-token={slot} style={{ backgroundColor: `var(--color-${slot})` }} className="block size-10 rounded-md shadow-xs" />
          </Cell>
        ))}
      </Row>
      <Row label="Status">
        {swatch('destructive', 'bg-destructive')}
        {swatch('destructive-soft', 'bg-destructive-soft')}
        {swatch('success', 'bg-success')}
        {swatch('warning', 'bg-warning')}
        {swatch('info', 'bg-info')}
      </Row>
      <Row label="Text sizes">
        <span data-text="2xs" className="text-2xs">12px label</span>
        <span data-text="xs" className="text-xs">13px date</span>
        <span data-text="sm" className="text-sm">14px text</span>
        <span data-text="base" className="text-base font-heading">16px title</span>
        <span data-text="lg" className="text-lg font-heading">18px card title</span>
        <span data-text="xl" className="text-xl font-heading">20px section title</span>
        <span data-text="2xl" className="text-2xl font-heading">24px page title</span>
      </Row>
      <Row label="Ink levels">
        <span className="text-sm text-ink">ink</span>
        <span className="text-sm text-ink-soft">ink-soft</span>
        <span className="text-sm text-ink-mute">ink-mute</span>
        <span className="text-sm text-accent">accent text</span>
        <span className="text-sm text-destructive">destructive</span>
      </Row>
      <Row label="Corners">
        {(['sm', 'md', 'lg'] as const).map((r) => (
          <Cell key={r} label={`rounded-${r}`}>
            <span data-radius={r} className={`block size-10 border border-input ${r === 'sm' ? 'rounded-sm' : r === 'md' ? 'rounded-md' : 'rounded-lg'}`} />
          </Cell>
        ))}
      </Row>
      <Row label="Elevation">
        {(['xs', 'sm', 'md', 'lg', 'float'] as const).map((s) => (
          <Cell key={s} label={`shadow-${s}`}>
            <span data-shadow={s} className={`block size-12 rounded-lg bg-raised ${{ xs: 'shadow-xs', sm: 'shadow-sm', md: 'shadow-md', lg: 'shadow-lg', float: 'shadow-float' }[s]}`} />
          </Cell>
        ))}
      </Row>
      <Row label="Data colours">
        {COLORS.map((c) => (
          <span key={c} title={COLOR_NAMES[c]} {...markHueAttrs(c)} data-mark-dot="" className="size-2 rounded-full bg-(--mark-dot)" />
        ))}
      </Row>
    </Section>
  )
}

const SCALE_TONES = [...TONE_PRESETS, 'gray'] as const
const SCALE_TONE_NAMES: Readonly<Record<(typeof SCALE_TONES)[number], string>> = { calm: 'Calm', balanced: 'Balanced', vivid: 'Vivid', gray: 'Gray' }

/** The eighteen tints as scales of twelve steps, in the tone chosen here and the scheme chosen above (`src/hues.ts`). */
function HueScales({ scheme, animated }: { scheme: ThemeScheme; animated: boolean }) {
  const [tone, setTone] = React.useState<TonePreset | 'gray'>('vivid')
  const columns = 'grid grid-cols-[4.5rem_1fr] items-center gap-2'
  return (
    <Section id="hue-scales" title="Tints and their scales" note="The eighteen tints by name, each in twelve steps: 1 and 2 backgrounds, 3 to 5 the backgrounds of a component, 6 to 8 borders, 9 and 10 the fill and its hover (with the label that reads on them), 11 and 12 text. In the three tones, and as the gray of the tint. A board to look at: the theme engine does not read its roles from these scales, and no part offers their steps as classes.">
      <ToggleGroup aria-label="Tone of the scales" value={tone} onValueChange={(v) => v && setTone(v as TonePreset | 'gray')} animated={animated}>
        {SCALE_TONES.map((id) => (
          <ToggleGroupItem key={id} value={id}>
            {SCALE_TONE_NAMES[id]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div data-sample="hue-scales" data-tone={tone} className="flex max-w-4xl flex-col gap-1">
        <div className={columns}>
          <span />
          <div className="grid grid-cols-12 gap-0.5 text-center text-2xs text-ink-mute tabular-nums">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </div>
        {HUE_NAMES.map((hue, at) => {
          const scale = tone === 'gray' ? grayScale(hue, scheme) : hueScale(hue, tone, scheme)
          return (
            <div key={hue} data-hue={hue} className={columns}>
              <span className="truncate text-2xs text-ink-soft">{COLOR_NAMES[COLORS[at]!]}</span>
              <div className="grid grid-cols-12 gap-0.5">
                {scale.steps.map((hex, i) => (
                  <span key={i} data-step={i + 1} title={`${i + 1}: ${hex}`} style={{ background: hex, color: scale.on }} className="grid h-6 place-items-center rounded-sm text-2xs font-medium">
                    {i === 8 ? 'Aa' : null}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

const VARIANTS = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const
const SIZES = ['xs', 'sm', 'default', 'lg'] as const
const ICON_SIZES = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const

/** A button that stays busy for two seconds and emits a commit when the save finishes. */
function SaveDemo({ onSave, disabled = false }: { onSave?: () => void; disabled?: boolean }) {
  const save = async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 2000))
    onSave?.()
  }
  return (
    <Button confirmText="Saved" loadingText="Saving…" onAction={save} disabled={disabled} disabledReason={disabled ? 'Enter a workspace name' : undefined} data-sample="button-loading-demo">
      Save changes
    </Button>
  )
}

function Buttons({ animated }: { animated: boolean }) {
  const [workspace, setWorkspace] = React.useState('Studio')
  const [draft, setDraft] = React.useState(workspace)
  return (
    <Section id="button" title="Button" note="Save edits and see when the action finishes." example={
        <>
          <Heading size="card">{workspace}</Heading>
          <FormField label="Workspace name"><Input value={draft} onChange={(event) => setDraft(event.target.value)} /></FormField>
          <Cluster justify="end"><SaveDemo onSave={() => setWorkspace(draft.trim())} disabled={!draft.trim()} /></Cluster>
        </>
      }>
      {VARIANTS.map((variant) => (
        <Row key={variant} label={variant}>
          {STATES.map((state) => (
            <Cell key={state} label={state}>
              <Button variant={variant} animated={animated} data-sample={`button-${variant}-${state}`} {...stateProps(state)}>
                {variant === 'destructive' ? 'Delete' : 'Save changes'}
              </Button>
            </Cell>
          ))}
        </Row>
      ))}
      <Row label="loading">
        <Cell label="label kept">
          <Button loading data-sample="button-loading">
            Save changes
          </Button>
        </Cell>
        <Cell label="loadingText">
          <Button loading loadingText="Saving…" data-sample="button-loading-text">
            Save changes
          </Button>
        </Cell>
        <Cell label="outline, loadingText">
          <Button variant="outline" loading loadingText="Sending…" data-sample="button-loading-outline">
            Send
          </Button>
        </Cell>
        <Cell label="secondary, loadingText">
          <Button variant="secondary" loading loadingText="Refreshing…" data-sample="button-loading-secondary">
            Refresh
          </Button>
        </Cell>
        <Cell label="click: 2 s busy">
          <SaveDemo />
        </Cell>
      </Row>
      <Row label="sizes">
        {SIZES.map((size) => (
          <Cell key={size} label={size}>
            <Button size={size} variant="outline" data-sample={`button-size-${size}`}>
              Button
            </Button>
          </Cell>
        ))}
        {ICON_SIZES.map((size) => (
          <Cell key={size} label={size}>
            <Button size={size} variant="ghost" aria-label="Settings" data-sample={`button-size-${size}`}>
              <Settings aria-hidden="true" />
            </Button>
          </Cell>
        ))}
      </Row>
      <Row label="content">
        <Cell label="icon">
          <Button variant="outline">
            <Plus aria-hidden="true" />
            New item
          </Button>
        </Cell>
        <Cell label="key hint">
          <Button>
            Looks good
            <Kbd>Enter</Kbd>
          </Button>
        </Cell>
        <Cell label="key hint, outline">
          <Button variant="outline">
            Skip
            <Kbd>S</Kbd>
          </Button>
        </Cell>
        <Cell label="as a link">
          <Button asChild variant="link">
            <a href="#button">Read the guide</a>
          </Button>
        </Cell>
      </Row>
    </Section>
  )
}

/** The four tones of a badge, each with the word it is never without. */
const TONE_SAMPLES = [['success', 'Running'], ['warning', 'Waiting'], ['danger', 'Failed'], ['info', 'Queued']] as const

function Badges() {
  const variants = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const
  return (
    <Section id="badge" title="Badge" note="Show the state of an item." example={
        <div className="flex items-center justify-between gap-3">
          <Heading size="card">Release notes</Heading>
          <Badge tone="success">Published</Badge>
        </div>
      }>
      <Row label="variants">
        {variants.map((variant) => (
          <Cell key={variant} label={variant}>
            <Badge variant={variant} data-sample={`badge-${variant}`}>
              Label 12
            </Badge>
          </Cell>
        ))}
      </Row>
      <Row label="as a link, hover">
        {variants.map((variant) => (
          <Cell key={variant} label={variant}>
            <Badge asChild variant={variant}>
              <a href="#badge" data-force="hover">
                Label
              </a>
            </Badge>
          </Cell>
        ))}
      </Row>
      <Row label="tone">
        {TONE_SAMPLES.map(([tone, word]) => (
          <Cell key={tone} label={tone}>
            <Badge tone={tone} data-sample={`badge-tone-${tone}`}>
              {word}
            </Badge>
          </Cell>
        ))}
      </Row>
    </Section>
  )
}

function Fields() {
  const fieldStates: State[] = ['default', 'hover', 'focus', 'disabled', 'invalid']
  return (
    <Section id="input" title="Input and Textarea" note="Edit the details of a workspace." example={
        <>
          <Heading size="card">Workspace details</Heading>
          <FormField label="Name"><Input defaultValue="Studio notes" /></FormField>
          <FormField label="Description"><Textarea defaultValue="Notes from the field sessions." /></FormField>
        </>
      }>
      <Row label="Input">
        <Cell label="placeholder">
          <Input aria-label="Sample empty" placeholder="Search by name" className="w-56" data-sample="input-placeholder" />
        </Cell>
        {fieldStates.map((state) => (
          <Cell key={state} label={state}>
            <Input aria-label={`Sample ${state}`} defaultValue="Quarterly report" className="w-56" data-sample={`input-${state}`} {...stateProps(state)} />
          </Cell>
        ))}
      </Row>
      <Row label="Input types">
        <Cell label="time">
          <Input aria-label="Sample time" type="time" defaultValue="09:00" className="w-32" />
        </Cell>
        <Cell label="number">
          <Input aria-label="Sample number" type="number" defaultValue={2} className="w-20" />
        </Cell>
        <Cell label="file">
          <Input aria-label="Sample file" type="file" className="w-72" />
        </Cell>
      </Row>
      <Row label="Textarea">
        <Cell label="placeholder">
          <Textarea aria-label="Sample empty note" placeholder="What's on your mind?" className="w-64" data-sample="textarea-placeholder" />
        </Cell>
        {fieldStates.map((state) => (
          <Cell key={state} label={state}>
            <Textarea aria-label={`Sample note ${state}`} defaultValue="Ask the supplier to move the delivery" className="w-64" data-sample={`textarea-${state}`} {...stateProps(state)} />
          </Cell>
        ))}
      </Row>
    </Section>
  )
}

function Switches({ animated }: { animated: boolean }) {
  const [sync, setSync] = React.useState(true)
  return (
    <Section id="switch" title="Switch" note="Change a setting on this device." example={
        <>
          <Heading size="card">Sync settings</Heading>
          <Switch checked={sync} onCheckedChange={setSync} animated={animated}>Sync on this device</Switch>
          <Text variant="caption">{sync ? 'Edits are shared across your devices.' : 'Edits stay on this device.'}</Text>
        </>
      }>
      <Row label="states">
        <Cell label="off">
          <Switch aria-label="Sample off" animated={animated} />
        </Cell>
        <Cell label="on">
          <Switch aria-label="Sample on" defaultChecked animated={animated} />
        </Cell>
        <Cell label="disabled">
          <Switch aria-label="Sample disabled" disabled />
        </Cell>
        <Cell label="disabled on">
          <Switch aria-label="Sample disabled on" disabled defaultChecked />
        </Cell>
        <Cell label="invalid">
          <Switch aria-label="Sample invalid" invalid />
        </Cell>
      </Row>
      <Row label="with a label">
        <Switch checked={sync} onCheckedChange={setSync} animated={animated}>
          Sync on this device
        </Switch>
      </Row>
    </Section>
  )
}

function TabSets({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('general')
  return (
    <Section id="tabs" title="Tabs" note="Switch between settings panels with the arrow keys." example={
        <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-full max-w-sm">
          <TabsList aria-label="Sample settings" scroll>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="accounts">Accounts</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
            <TabsTrigger value="later" disabled>
              Later
            </TabsTrigger>
          </TabsList>
          <TabsContent value="general">
            <p className="text-sm text-ink-soft">New projects open in list view.</p>
          </TabsContent>
          <TabsContent value="accounts">
            <p className="text-sm text-ink-soft">Signed in to your studio workspace.</p>
          </TabsContent>
          <TabsContent value="advanced">
            <p className="text-sm text-ink-soft">Local backups are enabled.</p>
          </TabsContent>
        </Tabs>
      }>
    </Section>
  )
}

const SIGNUP = [
  { label: 'Account', description: 'Email and password' },
  { label: 'Profile', description: 'Your name and a photo' },
  { label: 'Plan', description: 'Free, or paid by the month' },
  { label: 'Done' },
]
const IMPORT = [{ label: 'Upload' }, { label: 'Read' }, { label: 'Convert' }, { label: 'Publish' }]
// A pipeline: each step says what became of it, whatever its place, and the one on the screen is a done one.
const PIPELINE: StepItem[] = [
  { label: 'Read the sources', status: 'done', meta: '2 min' },
  { label: 'Map the modules and what each one depends on', description: 'A long name wraps under itself', status: 'done', meta: '40 s' },
  { label: 'Tests', status: 'skipped' },
  { label: 'Security', status: 'error', meta: '3 of 6' },
  { label: 'Architecture', status: 'running' },
  { label: 'Report', status: 'todo', disabled: true, reason: 'After the analysis ends' },
]
const SCAN: StepItem[] = ['List the files', 'Read the code', 'Recognize the stack', 'Find the modules', 'Find the entry points', 'Link the calls', 'Run and observe', 'Assemble the graph', 'Report'].map((label, index) => ({
  label,
  status: index < 3 ? 'done' : index === 3 ? 'error' : index === 4 ? 'running' : 'todo',
  description: index === 4 ? 'Routes, commands and scheduled jobs' : undefined,
}))
const TUTORIAL = [{ label: 'Welcome' }, { label: 'Add a task' }, { label: 'Set a day' }, { label: 'Finish' }]

function StepsSection() {
  const [current, setCurrent] = React.useState(1)
  const [lesson, setLesson] = React.useState(1)
  const [looked, setLooked] = React.useState(1)
  const back = (value: number, set: (n: number) => void) => (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" disabled={value === 0} onClick={() => set(value - 1)}>
        Back
      </Button>
      <Button size="sm" disabled={value === SIGNUP.length} onClick={() => set(value + 1)}>
        {value === SIGNUP.length - 1 ? 'Finish' : 'Continue'}
      </Button>
    </div>
  )
  return (
    <Section id="steps" title="Steps" note="The steps of a task as a path: numbered dots joined by a line that lights up one by one. A step done is a check on the accent tint, the step the user is on is the one solid dot with its name in strong text, the steps to come are quiet (R2: the accent is progress). Show the next step by its name: people finish when they know what is left. Steps already done can be buttons that go back to them; a step that failed is red with the circle with an X (the one look of a failure, as in a Note error) and says so. A step may say what became of it whatever its place (done, running, to do, skipped, failed), with a short fact at the end of its row, and one that cannot be gone to yet says why. Nothing moves: a running step is a clock and the words «in progress». Each step also says its state in words for screen readers. In a row too narrow for the names the steps are small dots of their state, the current one whole, with «Step 2 of 4» and its name under the row: nine steps fit a phone. In a column a running step may show how far it is as a thin bar, and hold what the app has to say of it.">
      <Row label="a wizard">
        <div className="flex flex-col gap-4">
          <Steps aria-label="Signup" steps={SIGNUP} current={current} onStepSelect={setCurrent} />
          {back(current, setCurrent)}
        </div>
      </Row>
      <Row label="a tutorial, in a row">
        <div className="flex w-full max-w-2xl flex-col gap-4">
          <Steps aria-label="Tutorial" orientation="horizontal" steps={TUTORIAL} current={lesson} onStepSelect={setLesson} />
          {back(lesson, setLesson)}
        </div>
      </Row>
      <Row label="a processing">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <Cell label="working: the app moves the step on as each part ends">
            <Steps aria-label="Import, working" orientation="horizontal" steps={IMPORT} current={2} className="w-full" />
          </Cell>
          <Cell label="a step failed: it stays where it stopped, in red">
            <Steps aria-label="Import, failed" orientation="horizontal" steps={[IMPORT[0]!, IMPORT[1]!, { ...IMPORT[2]!, status: 'error' }, IMPORT[3]!]} current={2} className="w-full" />
          </Cell>
        </div>
      </Row>
      <Row label="a pipeline: each step has its own state">
        <div className="w-full max-w-md">
          <Cell label="done, skipped, failed and running at once; the step on the screen is the one solid dot and keeps its mark; the whole row is the target">
            <Steps aria-label="Analysis" steps={PIPELINE} current={looked} onStepSelect={setLooked} />
          </Cell>
        </div>
      </Row>
      <Row label="in a narrow place">
        <div className="w-72">
          <Steps aria-label="Signup, narrow" orientation="horizontal" steps={SIGNUP} current={1} />
        </div>
        <Cell label="nine steps in 342px (a phone of 390px): small dots of their state, the current one whole, its name under the row">
          <div className="w-[342px]">
            <Steps aria-label="Scan, narrow" orientation="horizontal" steps={SCAN} current={4} />
          </div>
        </Cell>
      </Row>
      <Row label="a step that knows how far it is, and what it was told">
        <div className="w-full max-w-md">
          <Steps
            aria-label="Scan"
            current={1}
            steps={[
              { label: 'List the files', status: 'done', meta: '4 s' },
              { label: 'Read the code', status: 'running', meta: '212 of 640', progress: 33, content: <Text variant="caption">Asked: leave the generated folders out.</Text> },
              { label: 'Link the calls', status: 'todo' },
            ]}
          />
        </div>
      </Row>
      <Row label="the ends">
        <Cell label="first step">
          <Steps aria-label="First step" steps={SIGNUP.slice(0, 3)} current={0} />
        </Cell>
        <Cell label="all done">
          <Steps aria-label="All done" steps={SIGNUP.slice(0, 3)} current={3} />
        </Cell>
      </Row>
    </Section>
  )
}

const RUNS = [
  { id: 'r1', who: 'Ana Ruiz', what: 'Deploy to production', when: '2 min ago' },
  { id: 'r2', who: 'Li Wei', what: 'Nightly build', when: '1 h ago' },
  { id: 'r3', who: 'Omar Haddad', what: 'Lint and test', when: 'Yesterday' },
]

function SkeletonSection() {
  const [state, setState] = React.useState<'ready' | 'initial' | 'refreshing'>('ready')
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const load = (ms: number, firstLoad = false) => {
    if (timer.current !== null) clearTimeout(timer.current)
    setState(current => firstLoad || current === 'initial' ? 'initial' : 'refreshing')
    timer.current = setTimeout(() => {
      timer.current = null
      setState('ready')
    }, ms)
  }
  React.useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  return (
    <Section id="skeleton" title="Skeleton and Loading" note="The first load reserves space for the rows. Refresh keeps the current list visible." example={
        <div data-sample="skeleton-list" className="flex w-full max-w-md flex-col gap-3">
          <Heading size="card" level={2}>Recent runs</Heading>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => load(2000, true)}>
              First load (<bdi>2 s</bdi>)
            </Button>
            <Button variant="ghost" size="sm" onClick={() => load(150)}>
              Refresh (<bdi>150 ms</bdi>)
            </Button>
          </div>
          {state !== 'initial' ? (
            <ul aria-busy={state === 'refreshing'} className="flex flex-col gap-3">
              {RUNS.map((run) => (
                <li key={run.id} className="flex items-center gap-3">
                  <Avatar name={run.who} />
                  <span className="flex min-w-0 flex-1 flex-col text-sm">
                    <span className="truncate font-medium text-ink">{run.what}</span>
                    <span className="text-xs text-ink-mute">{run.who} · <bdi className="whitespace-nowrap">{run.when}</bdi></span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Loading label="Loading the runs" className="flex flex-col gap-3">
              {[168, 112, 136].map((wide) => (
                <div key={wide} className="flex items-center gap-3">
                  <Skeleton shape="round" width={32} />
                  <span className="flex min-w-0 flex-1 flex-col text-sm">
                    <Skeleton line width={wide} />
                    <span className="text-xs">
                      <Skeleton line width={108} height={10} />
                    </span>
                  </span>
                </div>
              ))}
            </Loading>
          )}
        </div>
      }>
      <Row label="the shapes">
        <div data-sample="skeleton-shapes" className="flex w-full max-w-md flex-col gap-4">
          <Loading immediate label="Loading the article" className="flex flex-col gap-3">
            <Skeleton width={220} height={20} />
            <span className="flex flex-col text-sm">
              <Skeleton line />
              <Skeleton line />
              <Skeleton line width="60%" />
            </span>
            <span className="flex items-center gap-2">
              <Skeleton width={64} height={24} />
              <Skeleton width={88} height={32} />
            </span>
            <Skeleton height={120} />
          </Loading>
        </div>
      </Row>
    </Section>
  )
}

function ProgressSection() {
  const [sent, setSent] = React.useState(40)
  const [running, setRunning] = React.useState(false)
  const complete = sent >= 100
  React.useEffect(() => {
    if (!running || complete) return
    const timer = window.setInterval(() => setSent(value => Math.min(100, value + 5)), 450)
    return () => window.clearInterval(timer)
  }, [running, complete])

  const toggleTransfer = () => {
    if (complete) {
      setSent(0)
      setRunning(true)
    } else {
      setRunning(value => !value)
    }
  }

  return (
    <Section id="progress" title="Progress" note="A file transfer with a known size." example={
        <div data-sample="progress-transfer">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-paper-2 text-ink-soft">
              <Icon name="video" className="size-5" />
            </span>
            <div className="min-w-0">
              <Heading level={2} size="card">Site survey.mov</Heading>
              <Text variant="caption">Workspace uploads</Text>
            </div>
          </div>
          <div className="pt-5 pb-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span role="status" className="text-sm font-medium text-ink">{complete ? 'Uploaded' : running ? 'Uploading' : 'Upload paused'}</span>
              <span aria-hidden="true" className="font-mono text-xs font-medium text-ink-soft tabular-nums">{sent}%</span>
            </div>
            <Progress aria-label="Upload" value={sent} className="[&>[data-slot=progress-text]]:sr-only" />
          </div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2">
            <span className="text-xs text-ink-soft tabular-nums">{Math.round(212 * sent / 100)} of 212 MB</span>
            <Button variant="ghost" size="sm" onAction={toggleTransfer}>
              <Icon name={running && !complete ? 'pause' : 'play'} />
              {complete ? 'Replay' : running ? 'Pause' : 'Resume'}
            </Button>
          </div>
        </div>
    }>
      <Row label="Task states">
        <div className="grid w-full min-w-0 grid-cols-1 gap-4 @lg/showcase:grid-cols-3">
          <Column gap="sm">
            <Text variant="strong">Scan attachments</Text>
            <Progress aria-label="Scan attachments" value={null} />
          </Column>
          <Column gap="sm">
            <Text variant="strong">Index notes</Text>
            <Progress aria-label="Index notes" value={100} />
          </Column>
          <Column gap="sm">
            <Text variant="strong">Import recordings</Text>
            <Progress aria-label="Import recordings" value={35} status="error" />
          </Column>
        </div>
      </Row>
      <Row label="Custom range colours">
        <div data-sample="progress-color" className="flex w-full max-w-md flex-col gap-3">
          {([['Proteins', 50, 132, 'red'], ['Carbohydrates', 83, 243, 'amber'], ['Fats', 26, 77, 'blue'], ['Fibre', 9, 20, 'emerald']] as const).map(([name, value, max, hue]) => (
            <Cell className="w-full" key={name} label={`${name}: ${value} of ${max}`}>
              <Progress aria-label={name} value={value} max={max} size="sm" color={hue} />
            </Cell>
          ))}
          <div className="flex items-center gap-4">
            <ProgressRing aria-label="Proteins" value={50} max={132} color="red" showValue />
            <ProgressSegments aria-label="Fats" value={3} max={8} color="blue" />
          </div>
        </div>
      </Row>
      <Row label="Inline status">
        <div data-sample="progress-inline" className="flex min-h-10 w-full max-w-md flex-wrap items-center gap-2 rounded-md bg-paper-2 px-3 py-2">
          <Badge variant="secondary">Cleaning</Badge>
          <Progress aria-label="Cleaning" value={sent} size="sm" inline showValue />
          <Text variant="muted" truncate>Cargo cache</Text>
        </div>
      </Row>
      <Row label="Rings">
        <Cell label="Standard">
          <ProgressRing aria-label="Ring, a quarter" value={25} showValue />
        </Cell>
        <Cell label="Small">
          <ProgressRing aria-label="Ring, small" size="sm" value={70} showValue />
        </Cell>
        <Cell label="Countdown">
          <ProgressRing aria-label="Time left" value={16} max={30} countdown valueText="16 seconds left">
            16
          </ProgressRing>
        </Cell>
        <Cell label="Finished">
          <ProgressRing aria-label="Ring, done" value={100} />
        </Cell>
        <Cell label="Interrupted">
          <ProgressRing aria-label="Ring, failed" value={40} status="error" showValue />
        </Cell>
        <Cell label="Indeterminate">
          <ProgressRing aria-label="Ring, not known" value={null} />
        </Cell>
        <Cell label="Large: the one figure a screen is about, with what it is under it">
          <ProgressRing aria-label="Energy eaten today" size="lg" value={747} max={2200} valueText="1,453 kcal left of 2,200" caption="kcal left">
            1,453
          </ProgressRing>
        </Cell>
      </Row>
      <Row label="Segments">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Cell className="w-full" label="6 of 10">
            <ProgressSegments aria-label="Level" value={6} showValue />
          </Cell>
          <Cell className="w-full" label="3 of 5, small">
            <ProgressSegments aria-label="Level, small" size="sm" max={5} value={3} />
          </Cell>
          <Cell className="w-full" label="done">
            <ProgressSegments aria-label="Level, done" value={10} showValue />
          </Cell>
        </div>
      </Row>
    </Section>
  )
}

function FormFields() {
  const [density, setDensity] = React.useState('normal')
  const [place, setPlace] = React.useState('inbox')
  const [due, setDue] = React.useState<string | null>('2026-12-08')
  const [reminder, setReminder] = React.useState<string | null>(null)
  const [repeat, setRepeat] = React.useState('none')
  const [priority, setPriority] = React.useState('medium')
  const [labels, setLabels] = React.useState<string[]>(['Design', 'Mobile'])
  const [notes, setNotes] = React.useState('Check phone sheet spacing and 44px picker alignment.')
  return (
    <Section id="form-field" title="FormField and FieldGroup" note="Standalone forms stack FormField controls (label, control, helper or announced error). Dense metadata and mobile sheets group quiet borderless controls inside a single raised FieldGroup with 1px row hairlines.">
      <Row label="standalone states">
        <FormField label="Name" help="As it appears on your messages." className="w-64 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
        <FormField label="Address" help="Your work address." error="Write an address with an @." required className="w-64 max-md:w-full">
          <Input defaultValue="ada.example.com" />
        </FormField>
        <FormField label="Density" required help="Choose how closely the rows sit together." className="w-48 max-md:w-full">
          <Select name="density" options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }]} value={density} onValueChange={setDensity} />
        </FormField>
      </Row>
      <Row label="field variants (outline / soft / quiet)">
        <FormField label="Outline" help="Default 3:1 border for standalone forms." className="w-56 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
        <FieldDefaults variant="soft">
          <FormField label="Soft" help="Inherited via FieldDefaults without repeating props." className="w-56 max-md:w-full">
            <Input defaultValue="Ada Lovelace" />
          </FormField>
          <FormField label="Soft picker" help="Same inherited fill on Select & DateField." className="w-56 max-md:w-full">
            <Select options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }]} value={density} onValueChange={setDensity} />
          </FormField>
        </FieldDefaults>
        <FormField label="Quiet" variant="quiet" help="Set directly on FormField; borderless until hover or focus." className="w-56 max-md:w-full">
          <Input defaultValue="Ada Lovelace" />
        </FormField>
      </Row>
      <Row label="rows that fill (the lines of a message)">
        <div data-sample="field-rows-fill" className="w-full max-w-xl rounded-lg bg-raised px-4 shadow-xs">
          <FieldGroup variant="quiet" aria-label="Message header">
            <FieldRow layout="fill" label="From">
              <Select options={[{ value: 'work', label: 'Work <ada@example.com>' }, { value: 'home', label: 'Home <ada@example.org>' }]} value="work" onValueChange={() => {}} />
            </FieldRow>
            <FieldRow layout="fill" label="To" end={<Button variant="ghost">Cc</Button>}>
              <ChipsInput value={['maria@example.com']} onChange={() => {}} dot={false} />
            </FieldRow>
            <FieldRow layout="fill" label="Subject">
              <Input defaultValue="Quote for the kitchen" />
            </FieldRow>
          </FieldGroup>
        </div>
      </Row>
      <Row label="grouped rows (raised card vs quiet flush)">
        <div className="grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
          <div data-sample="field-group" className="flex min-w-0 flex-col gap-4">
            <FieldGroup label="Schedule (raised)">
              <FieldRow label="Place" icon={<Icon name="inbox" />}>
                <Select
                  options={[
                    { value: 'inbox', label: 'Inbox' },
                    { value: 'work', label: 'Work' },
                    { value: 'personal', label: 'Personal' },
                  ]}
                  value={place}
                  onValueChange={setPlace}
                />
              </FieldRow>
              <FieldRow
                label="Due date"
                icon={<Icon name="date" />}
                end={
                  <Button variant="ghost" size="icon-xs" aria-label="Clear due date" disabled={!due} onClick={() => setDue(null)}>
                    <Icon name="close" />
                  </Button>
                }
              >
                <DateField value={due} onChange={setDue} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Reminder" icon={<Icon name="notifications" />}>
                <DateTimeField value={reminder} onChange={setReminder} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Repeat" icon={<Icon name="refresh" />}>
                <Select
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                  ]}
                  value={repeat}
                  onValueChange={setRepeat}
                />
              </FieldRow>
              <FieldRow label="Priority" icon={<Icon name="flag" />}>
                <ToggleGroup value={priority} onValueChange={(next) => { if (next) setPriority(next) }} aria-label="Priority">
                  <ToggleGroupItem value="low">Low</ToggleGroupItem>
                  <ToggleGroupItem value="medium">Med</ToggleGroupItem>
                  <ToggleGroupItem value="high">High</ToggleGroupItem>
                </ToggleGroup>
              </FieldRow>
            </FieldGroup>
            <FieldGroup label="Details">
              <FieldRow label="Labels" icon={<Icon name="tag" />} layout="stack">
                <ChipsInput value={labels} onChange={setLabels} placeholder="Add a label" suggestions={['Design', 'Mobile', 'Accessibility', 'Release']} />
              </FieldRow>
              <FieldRow label="Notes" icon={<Icon name="file" />} layout="stack">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add details" />
              </FieldRow>
            </FieldGroup>
          </div>
          <div data-sample="field-group-quiet" className="flex min-w-0 flex-col gap-4">
            <FieldGroup variant="quiet" label="Schedule (quiet flush)">
              <FieldRow label="Place" icon={<Icon name="inbox" />}>
                <Select
                  options={[
                    { value: 'inbox', label: 'Inbox' },
                    { value: 'work', label: 'Work' },
                    { value: 'personal', label: 'Personal' },
                  ]}
                  value={place}
                  onValueChange={setPlace}
                />
              </FieldRow>
              <FieldRow
                label="Due date"
                icon={<Icon name="date" />}
                end={
                  <Button variant="ghost" size="icon-xs" edge="end" aria-label="Clear due date" disabled={!due} onClick={() => setDue(null)}>
                    <Icon name="close" />
                  </Button>
                }
              >
                <DateField value={due} onChange={setDue} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Reminder" icon={<Icon name="notifications" />}>
                <DateTimeField value={reminder} onChange={setReminder} picks={dayPicks()} />
              </FieldRow>
              <FieldRow label="Repeat" icon={<Icon name="refresh" />}>
                <Select
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                  ]}
                  value={repeat}
                  onValueChange={setRepeat}
                />
              </FieldRow>
              <FieldRow label="Priority" icon={<Icon name="flag" />}>
                <ToggleGroup value={priority} onValueChange={(next) => { if (next) setPriority(next) }} aria-label="Priority quiet">
                  <ToggleGroupItem value="low">Low</ToggleGroupItem>
                  <ToggleGroupItem value="medium">Med</ToggleGroupItem>
                  <ToggleGroupItem value="high">High</ToggleGroupItem>
                </ToggleGroup>
              </FieldRow>
              {/* The less-used fields: a row of the group that opens a run of the group's rows. */}
              <Disclosure label="More details" summary="location">
                <FieldGroup variant="quiet">
                  <FieldRow label="Location" icon={<Icon name="location" />}>
                    <Input placeholder="No location" />
                  </FieldRow>
                </FieldGroup>
              </Disclosure>
            </FieldGroup>
            <FieldGroup variant="quiet" label="Details (quiet flush)">
              <FieldRow label="Labels" icon={<Icon name="tag" />} layout="stack">
                <ChipsInput value={labels} onChange={setLabels} placeholder="Add a label" suggestions={['Design', 'Mobile', 'Accessibility', 'Release']} />
              </FieldRow>
              <FieldRow label="Notes" icon={<Icon name="file" />} layout="stack">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add details" />
              </FieldRow>
            </FieldGroup>
          </div>
        </div>
      </Row>
    </Section>
  )
}

/** The sidebar in a frame, as an app would hold it: wide or a rail on a wide window, a drawer behind «Menu» on a narrow one. */
function SidebarSample({ animated }: { animated: boolean }) {
  const [place, setPlace] = React.useState('all')
  const [collapsed, setCollapsed] = React.useState(false)
  const [headCollapsed, setHeadCollapsed] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const row = (id: string, icon: React.ComponentProps<typeof Icon>['name'], label: string, count?: number) => (
    <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />} end={count === undefined ? undefined : <Count value={count} label="items" reserve />}>
      {label}
    </NavItem>
  )
  return (
    <Section id="sidebar" title="Sidebar" note="The navigation as groups of rows on the sidebar surface. The button at the foot (or, with toggle head, at the end of the header's row: the second sample) shrinks it to a rail of icons, each with its name as a hint; a group with an arrow opens and closes; the search box hides the rows that do not hold the text. The account at the foot (SidebarAccount) is one row as wide as the foot up to the bell, and opens its menu, headed by who is signed in (DropdownMenuHeader); on the rail it is the avatar alone. Below 860px it is a drawer: «Menu» opens it and choosing a row closes it.">
      <Row label="in an app">
        <div data-sample="sidebar" className="flex h-112 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar
            aria-label="Sample app"
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
            open={open}
            onOpenChange={setOpen}
            search
            animated={animated}
            header={<p className="px-(--row-pad) py-1 text-sm font-semibold text-sidebar-ink">Sample app</p>}
            footer={<AccountMenu name="Ada Lovelace" handle="ada" email="ada.lovelace@analytical-engine.example" animated={animated} />}
          >
            <SidebarGroup label="Favorites" icon={<Icon name="tag" />}>
              {row('all', 'all', 'All', 3)}
              {row('notifications', 'notifications', 'Notifications', 12)}
            </SidebarGroup>
            <SidebarGroup label="Look" icon={<Icon name="appearance" />} collapsible>
              {row('colors', 'colors', 'Colors')}
              {row('layout', 'layout', 'Layout')}
              {row('font', 'font', 'Font')}
            </SidebarGroup>
            <SidebarGroup label="Account" icon={<Icon name="account" />} collapsible defaultOpen={false}>
              {row('account', 'account', 'Profile')}
              {row('settings', 'settings', 'Settings')}
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            <Button variant="outline" size="sm" className="self-start md:hidden" data-sample="sidebar-open" onClick={() => setOpen(true)}>
              Menu
            </Button>
            <p className="text-base font-semibold text-ink">{place}</p>
            <p className="text-sm text-ink-soft">The page of the place chosen in the sidebar.</p>
          </div>
        </div>
      </Row>
      <Row label="the button at the head">
        <div data-sample="sidebar-head" className="flex h-64 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar
            aria-label="Sample list"
            toggle="head"
            collapsed={headCollapsed}
            onCollapsedChange={setHeadCollapsed}
            animated={animated}
            header={<SidebarRow end={<Count value={7} label="categories" />}>Categories</SidebarRow>}
          >
            <SidebarGroup>
              {row('all', 'all', 'All', 3)}
              {row('notifications', 'notifications', 'Notifications', 12)}
              {row('settings', 'settings', 'Settings')}
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            <p className="text-sm text-ink-soft">The name of the list, its count and the button on one row; on the rail the button alone, at the top.</p>
          </div>
        </div>
      </Row>
    </Section>
  )
}

/** The bar of a window in a frame, as a host without a frame of its own would show it, and the same bar on a web page. */
function Toolbars({ animated }: { animated: boolean }) {
  const [text, setText] = React.useState('')
  const [filter, setFilter] = React.useState(true)
  const [panel, setPanel] = React.useState(false)
  const [maximized, setMaximized] = React.useState(false)
  const [said, setSaid] = React.useState('Nothing pressed yet.')
  const bar = (name: string, field = false) => (
    <Toolbar aria-label={name} wrap={!field} className={field ? undefined : 'py-1'}>
      <ToolbarButton label="Show the sidebar" icon={<PanelLeft aria-hidden="true" />} pressed={panel} onClick={() => setPanel(!panel)} animated={animated} />
      <ToolbarTitle>Inbox</ToolbarTitle>
      <ToolbarSpacer />
      <ToolbarSearch closed={field ? 'field' : 'icon'} label="Search the mail" shortcut="Ctrl K" value={text} onValueChange={setText} animated={animated} />
      <ToolbarGroup aria-label="View">
        <ToolbarButton label="Filter" icon={<Icon name="filter" />} pressed={filter} onClick={() => setFilter(!filter)} animated={animated} />
        <ToolbarButton label="Sort" icon={<ArrowDownUp aria-hidden="true" />} onClick={() => setSaid('Sort')} animated={animated} />
      </ToolbarGroup>
      <ToolbarSeparator />
      {field ? null : (
        <>
          <ToolbarButton label="Reply" shortcut="R" icon={<Reply aria-hidden="true" />} onClick={() => setSaid('Reply')} animated={animated} />
          <ToolbarButton label="Archive" shortcut="E" icon={<Archive aria-hidden="true" />} onClick={() => setSaid('Archive')} animated={animated} />
          <ToolbarButton label="Delete" icon={<Trash2 aria-hidden="true" />} disabled animated={animated} />
          <ToolbarButton label="More actions" icon={<Ellipsis aria-hidden="true" />} onClick={() => setSaid('More actions')} animated={animated} />
        </>
      )}
      <ToolbarButton label="New message" variant="default" icon={<Plus aria-hidden="true" />} onClick={() => setSaid('New message')}>
        New
      </ToolbarButton>
    </Toolbar>
  )
  const page = (
    <div className="flex flex-col gap-1 p-4">
      <p className="text-sm text-ink">{said}</p>
      <p className="text-sm text-ink-mute">{text === '' ? 'The magnifier opens the search; Esc closes it, and so does leaving it empty.' : `Searching for «${text}».`}</p>
    </div>
  )
  return (
    <Section id="toolbar" title="Toolbar, TitleBar and WindowControls" note="One Tab stop: the arrows move among the actions. The web example wraps when space is tight. A button that shows an icon alone has its name as a hint, with its key; a switch that is on has the selection tint; one item is the solid action (R3). The search takes no room until its magnifier is pressed, or rests as a quiet field with its key. Under 448px of bar a word beside an icon gives way and the field is its magnifier. In the frame of a window the empty parts of the bar move the window and the three buttons at the end call the app back; on a web page the same bar has neither.">
      <Row label="in a window">
        <div data-sample="title-bar" className="w-full max-w-3xl overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar windowControls={<WindowControls maximized={maximized} onMinimize={() => setSaid('Minimize')} onMaximizeToggle={() => setMaximized(!maximized)} onClose={() => setSaid('Close')} />}>
            {bar('Mail, in a window', true)}
          </TitleBar>
          {page}
        </div>
      </Row>
      <Row label="on a web page">
        <div data-sample="top-bar" className="w-full max-w-3xl overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar>{bar('Mail, on a page')}</TitleBar>
          {page}
        </div>
      </Row>
      <Row label="narrow">
        <div className="w-80 max-w-full overflow-hidden rounded-lg bg-paper shadow-lg">
          <TitleBar>
            <Toolbar aria-label="Mail, narrow">
              <ToolbarTitle>Inbox</ToolbarTitle>
              <ToolbarSpacer />
              <ToolbarSearch label="Search the mail" value={text} onValueChange={setText} animated={animated} />
              <ToolbarButton label="New message" variant="default" icon={<Plus aria-hidden="true" />}>
                New
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        </div>
      </Row>
    </Section>
  )
}

/** What each example recommends, in one sentence: the same words as docs/patterns.md. */
const PATTERNS = {
  'list-detail': { name: 'List and detail', advice: 'For things to read and act on (mail, tasks, files). The sidebar says where, the list what, the inspector the details; the views are a row of tabs directly under the bar; Commands (Ctrl K) opens the palette.' },
  page: { name: 'Sidebar and page', advice: 'For settings and documents. One column of text no wider than 65 characters; each choice is a row with its control at the end; the rest sits under Advanced.' },
  board: { name: 'Board', advice: 'For work that moves through stages. Lanes on the quiet fill, cards raised with the smallest shadow, a data colour as a dot; the views are tabs: in the bar after the app as in Xiox, under the bar, in a bottom bar on a narrow window, or small in the status bar.' },
  focus: { name: 'Focus', advice: 'For one thing at a time. No sidebar and no inspector: what to do, how many are left, and the way out.' },
  documents: { name: 'Documents', advice: 'For several things kept open (notes, files, pages). The sheet frame with one top row (AppShell frame="sheet" top="unified"): the row is the title bar of the window. Over the sidebar, as wide as it, the button that shrinks it to the rail (always in the same place; at 700px the frame forces the rail and the button waits, disabled) and the app; then the open notes (DocumentTabs), which rise from the sheet as one piece with it, room that moves the window, the tools and the buttons of the window. Add notes with the plus until the row scrolls. At 480px there is no drawer: the places are tabs at the foot and the notes take the row.' },
} as const
type PatternId = keyof typeof PATTERNS

/**
 * The gallery of layout patterns: complete screens made only of the toolkit's parts, at the widths where the frame
 * changes. They are examples to start from, not rules: docs/patterns.md says when each one fits. Its palette also holds
 * the scheme's three commands, acting on the showcase's own scheme (`scheme`, `onScheme`).
 */
function Shells({ animated, scheme, onScheme }: { animated: boolean; scheme: ThemeScheme; onScheme: (scheme: ThemeScheme) => void }) {
  const [pattern, setPattern] = React.useState<PatternId>('list-detail')
  const [width, setWidth] = React.useState('1040')
  const [place, setPlace] = React.useState('all')
  const [collapsed, setCollapsed] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const [details, setDetails] = React.useState(true)
  const [text, setText] = React.useState('')
  const [view, setView] = React.useState('board')
  const [filter, setFilter] = React.useState('all')
  const [tabsAt, setTabsAt] = React.useState<'bar' | 'under' | 'bottom' | 'status'>('bar')
  const views = (look: { edge?: 'top'; size?: 'sm'; layout?: 'stacked' } = {}) => (
    <ToolbarTabs aria-label="Views" value={view} onValueChange={setView} {...look}>
      <ToolbarTab value="list" icon={look.layout ? <Icon name="all" /> : undefined}>List</ToolbarTab>
      <ToolbarTab value="board" icon={look.layout ? <Icon name="structure" /> : undefined}>Board</ToolbarTab>
      <ToolbarTab value="calendar" icon={look.layout ? <Icon name="date" /> : undefined}>Calendar</ToolbarTab>
      <ToolbarTab value="settings" icon={look.layout ? <Icon name="settings" /> : undefined}>Settings</ToolbarTab>
    </ToolbarTabs>
  )
  const [palette, setPalette] = React.useState(false)
  const [barStyle, setBarStyle] = React.useState<'regular' | 'compact' | 'classic'>('regular')
  useCommandKey(() => setPalette(true))
  // The Documents pattern: the notes open in tabs and the one in sight. A note is added with the `+` and closed with
  // its cross; enough of them and the row scrolls, with its arrows in their place.
  const [docs, setDocs] = React.useState([
    { id: 'trip', title: 'Trip to Lisbon' },
    { id: 'ideas', title: 'Ideas' },
    { id: 'quote', title: 'Kitchen quote' },
  ])
  const [doc, setDoc] = React.useState<string | null>('trip')
  const made = React.useRef(0)
  const openDoc = () => {
    made.current += 1
    const fresh = { id: `note-${made.current}`, title: `Note ${made.current}` }
    setDocs((all) => [...all, fresh])
    setDoc(fresh.id)
  }
  const closeDoc = (id: string) => {
    const at = docs.findIndex((one) => one.id === id)
    const rest = docs.filter((one) => one.id !== id)
    setDocs(rest)
    if (doc === id) setDoc(rest[Math.min(at, rest.length - 1)]?.id ?? null)
  }
  // Under the frame's own step there is no sidebar to draw: the places are tabs at the foot.
  const narrow = Number(width) < 620
  // The scheme's commands as `useSchemeCommands` declares them in an app: its words, icons and checks. The hook is not
  // mounted here: it would put a second scheme on the page's root, which the showcase keeps itself (the moon,
  // `?scheme=`), light or dark. So the rows act on the showcase's scheme, and «System theme» puts the system's now.
  const schemeWords = useWords().scheme
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const schemeCommands = [
    { id: 'scheme-light', label: schemeWords.light, icon: <Icon name="sun" />, checked: scheme === 'light', onSelect: () => onScheme('light') },
    { id: 'scheme-dark', label: schemeWords.dark, icon: <Icon name="moon" />, checked: scheme === 'dark', onSelect: () => onScheme('dark') },
    { id: 'scheme-system', label: schemeWords.system, icon: <Icon name="appearance" />, checked: false, onSelect: () => onScheme(systemDark ? 'dark' : 'light') },
  ].map((command) => ({ ...command, group: schemeWords.group, keywords: schemeWords.keywords }))
  const commandsButton = (
    <ToolbarButton label="Commands" shortcut="Ctrl K" icon={<Terminal aria-hidden="true" />} onClick={() => setPalette(true)} animated={animated}>
      Commands
    </ToolbarButton>
  )
  const [chosen, setChosen] = React.useState(0)
  const mail: [string, string, string][] = [
    ['Kitchen quote, second version', 'Marta Riva', '09:42'],
    ['Receipt of the waste tax', 'City of Bergamo', '08:15'],
    ['Photos of Tuesday\'s survey', 'Luca Ferri', 'Mon'],
    ['Invoice 114 for October', 'Studio Belli', 'Mon'],
    ['Saturday dinner: who brings dessert?', 'Anna Greco', 'Sun'],
  ]
  const lanes: [string, [string, string][]][] = [
    ['To do', [['Renew the identity card', '28 Nov'], ['Book the train to Rome', '5 Dec'], ['Shopping for Saturday', 'Sat']]],
    ['Doing', [['Draft of the quote', 'Today'], ['Call the plumber', 'Today']]],
    ['Done', [['Pay the waste tax', 'Mon']]],
  ]
  const row = (id: string, icon: React.ComponentProps<typeof Icon>['name'], label: string, count?: number) => (
    <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />} end={count === undefined ? undefined : <Count value={count} label="items" reserve />}>
      {label}
    </NavItem>
  )
  const sidebar = (groups: React.ReactNode) => (
    <Sidebar aria-label="Sample navigation" collapsed={collapsed} onCollapsedChange={setCollapsed} open={menu} onOpenChange={setMenu} animated={animated}>
      {groups}
    </Sidebar>
  )
  // Declared inside the frame's bar (or its one top row), so it opens under it as every overlay of a desktop window.
  const commands = (
    <CommandPalette
      open={palette}
      onOpenChange={setPalette}
      animated={animated}
      commands={[
        { id: 'find', label: 'Search in this view', shortcut: 'Ctrl F', onSelect: () => {} },
        ...(Object.keys(PATTERNS) as PatternId[]).map((id, i) => ({ id, label: `Go to ${PATTERNS[id].name}`, group: 'Go to', shortcut: String(i + 1), onSelect: () => setPattern(id) })),
        ...['1040', '900', '700', '480'].map((w) => ({ id: `w${w}`, label: `Frame ${w}px wide`, group: 'Width', keywords: 'size narrow', onSelect: () => setWidth(w) })),
        ...schemeCommands,
      ]}
    />
  )
  const bar = (title: string, items: React.ReactNode) => (
    <TitleBar size={barStyle === 'regular' ? 'default' : 'compact'} windowControls={<WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />}>
      <Toolbar aria-label={title}>
        {pattern === 'focus' ? null : <DrawerButton onOpen={() => setMenu(true)} />}
        {items}
      </Toolbar>
      {commands}
    </TitleBar>
  )
  const frames: Record<PatternId, React.ReactNode> = {
    'list-detail': (
      <AppShell
        desktop
        contentLabel="Messages"
        titleBar={bar(
          'Mail',
          barStyle === 'classic' ? (
            <>
              <ToolbarBrand name="Mail" page="Inbox" />
              <ToolbarSpacer />
            </>
          ) : (
          <>
            <ToolbarBrand name="Mail" />
            <ToolbarSpacer />
            <ToolbarSearch label="Search the mail" value={text} onValueChange={setText} animated={animated} />
            {commandsButton}
            <ToolbarButton label="Show the details" icon={<Settings aria-hidden="true" />} pressed={details} onClick={() => setDetails(!details)} animated={animated} />
            <ToolbarButton label="New message" variant="outline" icon={<Plus aria-hidden="true" />}>
              New
            </ToolbarButton>
          </>
          ),
        )}
        tabs={
          barStyle === 'classic' ? (
            <Toolbar aria-label="Menus and actions" size="sm">
              {(['File', 'Edit', 'View', 'Help'] as const).map((menu) => (
                <DropdownMenu key={menu} modal={false}>
                  <DropdownMenuTrigger asChild>
                    <ToolbarButton label={menu}>{menu}</ToolbarButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56" animated={animated}>
                    <DropdownMenuItem>
                      New message
                      <DropdownMenuShortcut>Ctrl N</DropdownMenuShortcut>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setPalette(true)}>
                      Commands
                      <DropdownMenuShortcut>Ctrl K</DropdownMenuShortcut>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ))}
              <ToolbarSeparator />
              <ToolbarButton label="New message" shortcut="Ctrl N" icon={<Plus aria-hidden="true" />} animated={animated} />
              <ToolbarButton label="Reply" shortcut="R" icon={<Reply aria-hidden="true" />} animated={animated} />
              <ToolbarButton label="Archive" shortcut="E" icon={<Archive aria-hidden="true" />} animated={animated} />
              <ToolbarButton label="Delete" icon={<Trash2 aria-hidden="true" />} animated={animated} />
              <ToolbarSeparator />
              <ToolbarButton label="Show the details" icon={<Settings aria-hidden="true" />} pressed={details} onClick={() => setDetails(!details)} animated={animated} />
              <ToolbarSpacer />
              <ToolbarSearch label="Search the mail" shortcut="Ctrl K" value={text} onValueChange={setText} animated={animated} />
            </Toolbar>
          ) : (
          <Toolbar aria-label="Views of the mail">
            <ToolbarTabs aria-label="Views" value={filter} onValueChange={setFilter}>
              <ToolbarTab value="all">All</ToolbarTab>
              <ToolbarTab value="unread">Unread</ToolbarTab>
              <ToolbarTab value="flagged">Flagged</ToolbarTab>
            </ToolbarTabs>
          </Toolbar>
          )
        }
        status={<span>Archived «Receipt of the waste tax»</span>}
        sidebar={sidebar(
          <>
            <SidebarGroup label="Favorites" icon={<Icon name="tag" />}>
              {row('all', 'all', 'Inbox', 12)}
              {row('notifications', 'notifications', 'Waiting', 3)}
              {row('date', 'date', 'Today')}
            </SidebarGroup>
            <SidebarGroup label="Account" icon={<Icon name="account" />}>
              {row('settings', 'settings', 'Settings')}
            </SidebarGroup>
          </>,
        )}
        inspector={
          <Inspector title="Details" open={details} onOpenChange={setDetails} animated={animated} footer={<Button variant="outline" size="sm">Archive</Button>}>
            <p className="font-medium text-ink">{mail[chosen]![0]}</p>
            <p className="mt-1 text-ink-mute">
              {mail[chosen]![1]}, {mail[chosen]![2]}
            </p>
            <p className="mt-3 text-ink-soft">The quote with the quartz top and the built-in hood. The total goes down by 380.</p>
          </Inspector>
        }
        actions={<Button size="sm">Reply</Button>}
        footer={
          <>
            <span>Connected</span>
            <span className="tabular-nums">12 unread</span>
          </>
        }
      >
        <ItemList aria-label="Messages" className="p-2">
          {mail.map(([subject, from, when], i) => (
            <ItemRow key={subject} title={subject} description={from} meta={when} unread={i === 2} current={i === chosen} onClick={() => setChosen(i)} />
          ))}
        </ItemList>
      </AppShell>
    ),
    page: (
      <AppShell
        desktop
        contentLabel="Look"
        titleBar={bar('Settings', <ToolbarBrand name="Daodan" page="Settings" />)}
        sidebar={sidebar(
          <SidebarGroup>
            {row('general', 'settings', 'General')}
            {row('all', 'appearance', 'Look')}
            {row('notifications', 'notifications', 'Notifications')}
            {row('account', 'account', 'Account')}
          </SidebarGroup>,
        )}
      >
        <div className="mx-auto flex max-w-xl flex-col gap-1 p-6">
          <h1 className="text-xl font-semibold text-ink">Look</h1>
          <p className="text-sm text-ink-mute">How the app looks on this computer.</p>
          <div className="mt-4 flex flex-col divide-y divide-line border-y border-line text-sm text-ink">
            <div className="flex min-h-12 items-center justify-between gap-4 py-2">
              <span>Scheme</span>
              <ToggleGroup aria-label="Scheme" value="light" onValueChange={() => {}}>
                <ToggleGroupItem value="light">Light</ToggleGroupItem>
                <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="flex min-h-12 items-center justify-between gap-4 py-2">
              <span>Animations</span>
              <Switch aria-label="Animations" defaultChecked />
            </div>
            <div className="flex min-h-12 items-center justify-between gap-4 py-2 text-ink-mute">
              <span>Advanced</span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </div>
          </div>
        </div>
      </AppShell>
    ),
    board: (
      <AppShell
        desktop
        contentLabel="Board"
        titleBar={bar(
          'Home',
          <>
            <ToolbarBrand name="Tasks" />
            {tabsAt === 'bar' ? views() : null}
            <ToolbarSpacer />
            {commandsButton}
            <ToolbarButton label="New task" variant="default" icon={<Plus aria-hidden="true" />}>
              New task
            </ToolbarButton>
          </>,
        )}
        sidebar={sidebar(
          <SidebarGroup label="Projects" icon={<Icon name="structure" />}>
            {row('all', 'all', 'Home', 6)}
            {row('date', 'date', 'Clients', 4)}
          </SidebarGroup>,
        )}
        tabs={tabsAt === 'under' ? <Toolbar aria-label="Views of the tasks">{views()}</Toolbar> : undefined}
        bottomBar={tabsAt === 'bottom' ? <Toolbar aria-label="Views of the tasks">{views({ edge: 'top', layout: 'stacked' })}</Toolbar> : undefined}
        footer={
          tabsAt === 'status' ? (
            <Toolbar aria-label="Views of the tasks">
              {views({ edge: 'top', size: 'sm' })}
              <ToolbarSpacer />
              <span className="tabular-nums">6 tasks, 2 for today</span>
            </Toolbar>
          ) : (
            <span className="tabular-nums">6 tasks, 2 for today</span>
          )
        }
      >
        <div className="flex min-w-max items-start gap-3 p-4">
          {lanes.map(([name, cards]) => (
            <div key={name} className="flex w-56 flex-col gap-2 rounded-lg bg-paper-2 p-2">
              <h3 className="flex items-center gap-2 px-1 text-sm font-semibold text-ink">
                {name}
                <span className="text-2xs font-normal text-ink-mute tabular-nums">{cards.length}</span>
              </h3>
              {cards.map(([task, due]) => (
                <div key={task} className="flex flex-col gap-1 rounded-md bg-raised p-2 text-sm text-ink shadow-xs">
                  {task}
                  <span className={cn('text-2xs', due === 'Today' ? 'font-medium text-accent' : 'text-ink-mute')}>{due}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </AppShell>
    ),
    focus: (
      <AppShell
        desktop
        contentLabel="The task in focus"
        titleBar={bar(
          'Focus',
          <>
            <ToolbarButton label="Leave the focus" icon={<ChevronRight aria-hidden="true" className="rotate-180" />} keepWord>
              Leave the focus
            </ToolbarButton>
            <ToolbarSpacer />
            <span className="text-2xs text-ink-mute tabular-nums">2 of 7</span>
            <ToolbarSpacer />
          </>,
        )}
      >
        <div className="flex h-full items-center justify-center p-6">
          <div className="flex max-w-sm flex-col gap-2">
            <h1 className="text-xl font-semibold text-ink">Call the plumber</h1>
            <p className="text-sm text-ink-mute">A leak under the sink. Before noon, when the shop answers.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button>Done</Button>
              <Button variant="outline">Later</Button>
              <Button variant="ghost">Skip</Button>
            </div>
          </div>
        </div>
      </AppShell>
    ),
    documents: (
      <AppShell
        desktop={!narrow}
        frame="sheet"
        top="unified"
        contentLabel="Notes"
        sidebarHead={<ToolbarBrand name="Notes" />}
        sidebarCollapsed={collapsed}
        onSidebarCollapsedChange={setCollapsed}
        windowControls={narrow ? undefined : <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />}
        topActions={
          <>
            {/* On a narrow frame the row is the notes': the tool keeps its icon and gives up its word. */}
            <Toolbar aria-label="Notes">{narrow ? <ToolbarButton label="Commands" icon={<Terminal aria-hidden="true" />} onClick={() => setPalette(true)} animated={animated} /> : commandsButton}</Toolbar>
            {commands}
          </>
        }
        tabs={
          <DocumentTabs aria-label="Open notes" value={doc} onValueChange={setDoc} onAdd={openDoc} addLabel="New note" animated={animated}>
            {docs.map((one) => (
              <DocumentTab key={one.id} value={one.id} onClose={() => closeDoc(one.id)}>
                {one.title}
              </DocumentTab>
            ))}
          </DocumentTabs>
        }
        sidebar={
          narrow ? undefined : (
            <Sidebar aria-label="Places" animated={animated}>
              <SidebarGroup label="Notes" icon={<Icon name="all" />}>
                {row('all', 'all', 'All notes', 12)}
                {row('travel', 'globe', 'Travel', 4)}
                {row('home', 'folder', 'Home', 5)}
                {row('archive', 'archive', 'Archive')}
              </SidebarGroup>
            </Sidebar>
          )
        }
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Places" value={place} onValueChange={setPlace}>
              <BottomTab value="all" icon={<Icon name="all" />}>All notes</BottomTab>
              <BottomTab value="travel" icon={<Icon name="globe" />}>Travel</BottomTab>
              <BottomTab value="home" icon={<Icon name="folder" />}>Home</BottomTab>
              <BottomTab value="archive" icon={<Icon name="archive" />}>Archive</BottomTab>
            </BottomTabs>
          ) : undefined
        }
      >
        <Column gap="sm" pad="lg">
          {doc ? (
            <>
              <Heading size="page">{docs.find((one) => one.id === doc)?.title}</Heading>
              <Text variant="muted">Four days in May, and the train from Porto on the way back.</Text>
            </>
          ) : (
            <Text variant="muted">No note is open. The plus in the row opens a new one.</Text>
          )}
        </Column>
      </AppShell>
    ),
  }
  const pickerLayout = 'max-w-full flex-wrap pointer-coarse:gap-y-2'
  return (
    <Section id="patterns" icon="column" title="Layout patterns" note="Complete screens made only of the toolkit's parts, to start from: recommendations, not rules (docs/patterns.md). Each sits in the one frame (AppShell), which measures its own width: from 1000px the inspector is docked, under it a panel over the content; from 850px the sidebar is whole, from 620px a rail, under 620px a drawer opened from the bar. An app can pass its own steps. The last one, Documents, is the frame's second form with its one top row (frame=&quot;sheet&quot; top=&quot;unified&quot;). The frames here are desktop ones: what opens over them (the inspector's panel, the sidebar's drawer, a menu) stays under their title bar.">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup aria-label="Pattern" value={pattern} onValueChange={(v) => v && setPattern(v as PatternId)} animated={animated} className={pickerLayout}>
          {(Object.keys(PATTERNS) as PatternId[]).map((id) => (
            <ToggleGroupItem key={id} value={id}>
              {PATTERNS[id].name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup
          aria-label="Width of the frame"
          value={width}
          onValueChange={(v) => {
            if (!v) return
            setWidth(v)
          }}
          animated={animated}
          className={pickerLayout}
        >
          <ToggleGroupItem value="1040">1040</ToggleGroupItem>
          <ToggleGroupItem value="900">900</ToggleGroupItem>
          <ToggleGroupItem value="700">700</ToggleGroupItem>
          <ToggleGroupItem value="480">480</ToggleGroupItem>
        </ToggleGroup>
        {/* The Documents pattern has no bar of its own (the one top row is the bar): the choice keeps its place, off. */}
        <ToggleGroup aria-label="Style of the bar" value={barStyle} onValueChange={(v) => v && setBarStyle(v as typeof barStyle)} animated={animated} className={pickerLayout}>
          <ToggleGroupItem value="regular" disabled={pattern === 'documents'}>Regular bar</ToggleGroupItem>
          <ToggleGroupItem value="compact" disabled={pattern === 'documents'}>Compact</ToggleGroupItem>
          <ToggleGroupItem value="classic" disabled={pattern === 'documents'}>Classic menus</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          aria-label="Where the views are"
          value={tabsAt}
          onValueChange={(v) => {
            if (!v) return
            setTabsAt(v as typeof tabsAt)
            setPattern('board')
          }}
          animated={animated}
          className={pickerLayout}
        >
          <ToggleGroupItem value="bar">Tabs in the bar</ToggleGroupItem>
          <ToggleGroupItem value="under">Under the bar</ToggleGroupItem>
          <ToggleGroupItem value="bottom">Bottom bar</ToggleGroupItem>
          <ToggleGroupItem value="status">Status bar</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <p data-sample="pattern-advice" className="max-w-3xl text-sm text-ink-soft">
        <span className="font-semibold text-ink">{PATTERNS[pattern].name}.</span> {PATTERNS[pattern].advice}
      </p>
      <div className="max-w-full overflow-x-auto p-1 pb-6">
        <div data-sample="app-shell" style={{ width: `${width}px` }} className="h-112 overflow-hidden rounded-lg shadow-lg">
          {frames[pattern]}
        </div>
      </div>
    </Section>
  )
}

/** The open documents of a sample strip: the list, the one in sight, and what the `+` and a cross do. */
function useOpenDocs(titles: readonly string[]) {
  const [docs, setDocs] = React.useState(() => titles.map((title, at) => ({ id: `doc-${at}`, title })))
  const [value, setValue] = React.useState<string | null>('doc-0')
  const made = React.useRef(0)
  const add = () => {
    made.current += 1
    const fresh = { id: `new-${made.current}`, title: `Note ${made.current}` }
    setDocs((all) => [...all, fresh])
    setValue(fresh.id)
  }
  // The app removes the tab and chooses the one shown next: the one beside it, the next or else the one before.
  const close = (id: string) => {
    const at = docs.findIndex((doc) => doc.id === id)
    const rest = docs.filter((doc) => doc.id !== id)
    setDocs(rest)
    if (value === id) setValue(rest[Math.min(at, rest.length - 1)]?.id ?? null)
  }
  return { docs, value, setValue, add, close }
}

/**
 * The strip of open documents, by itself and in the frame it was made for. Outside a frame the chosen tab takes the
 * tint of a selection; in the sheet frame's one top row it is cut from the sheet below it.
 */
function DocumentTabsSample({ animated }: { animated: boolean }) {
  const plain = useOpenDocs(['Trip to Lisbon', 'Ideas', 'Kitchen quote'])
  const long = useOpenDocs(['Trip to Lisbon', 'Packing list', 'Hotels in Porto', 'Ideas', 'Kitchen quote', 'Plants to repot', 'Minutes', 'Price list'])
  const joined = useOpenDocs(['Trip to Lisbon', 'Ideas', 'Kitchen quote'])
  const under = useOpenDocs(['Reply to Maria', 'Quote for the kitchen', 'New message'])
  const [kept, setKept] = React.useState('home')
  const [collapsed, setCollapsed] = React.useState(false)
  return (
    <Section id="document-tabs" title="DocumentTabs" note="The strip of open documents: tabs the person opens, closes and moves between, as in a browser or an editor. A tab closes with its cross, a middle press or Delete, and the focus goes to the tab beside it; the plus opens a new one. After the tabs stand, always in this order and never moving (R14), the arrows of a row too long for its room, a hairline and the plus. Outside a frame the chosen tab has the tint of a selection, as Tabs; in the sheet frame's one top row (AppShell frame=&quot;sheet&quot; top=&quot;unified&quot;) it rises from the sheet as one piece with it. Under what it opens (edge=&quot;top&quot;: open drafts at the foot of a window) the chosen tab hangs from the panel above it, and pressed again it puts the panel away. A whole app in that frame is in Examples, «Notes».">
      <Row label="open, close, add">
        <DocumentTabs aria-label="Open notes" value={plain.value} onValueChange={plain.setValue} onAdd={plain.add} addLabel="New note" animated={animated}>
          {plain.docs.map((doc) => (
            <DocumentTab key={doc.id} value={doc.id} onClose={() => plain.close(doc.id)}>
              {doc.title}
            </DocumentTab>
          ))}
        </DocumentTabs>
      </Row>
      <Row label="an icon, a colour, one that stays, one off">
        <DocumentTabs aria-label="Kinds of tab" value={kept} onValueChange={setKept}>
          <DocumentTab value="home" icon={<Icon name="folder" />} closable={false}>
            Home
          </DocumentTab>
          <DocumentTab value="quote" color="amber" onClose={() => {}}>
            Kitchen quote
          </DocumentTab>
          <DocumentTab value="trip" icon={<Icon name="globe" />} onClose={() => {}}>
            Trip to Lisbon
          </DocumentTab>
          <DocumentTab value="locked" disabled>
            Locked
          </DocumentTab>
        </DocumentTabs>
      </Row>
      <Row label="a row too long">
        <div data-sample="document-tabs-long" className="w-112 max-w-full">
          <DocumentTabs aria-label="Many open notes" value={long.value} onValueChange={long.setValue} onAdd={long.add} addLabel="New note" animated={animated}>
            {long.docs.map((doc) => (
              <DocumentTab key={doc.id} value={doc.id} onClose={() => long.close(doc.id)}>
                {doc.title}
              </DocumentTab>
            ))}
          </DocumentTabs>
        </div>
      </Row>
      <Row label="joined to the sheet">
        <div data-sample="document-tabs-sheet" className="h-56 w-180 max-w-full overflow-hidden rounded-lg shadow-lg">
          <AppShell
            frame="sheet"
            top="unified"
            contentLabel="Notes"
            sidebarHead={<ToolbarBrand name="Notes" />}
            sidebarCollapsed={collapsed}
            onSidebarCollapsedChange={setCollapsed}
            tabs={
              <DocumentTabs aria-label="Open notes in the sheet" value={joined.value} onValueChange={joined.setValue} onAdd={joined.add} addLabel="New note" animated={animated}>
                {joined.docs.map((doc) => (
                  <DocumentTab key={doc.id} value={doc.id} onClose={() => joined.close(doc.id)}>
                    {doc.title}
                  </DocumentTab>
                ))}
              </DocumentTabs>
            }
            sidebar={
              <Sidebar aria-label="Places of the sample" animated={animated}>
                <SidebarGroup label="Notes" icon={<Icon name="all" />}>
                  <NavItem current icon={<Icon name="all" />}>
                    All notes
                  </NavItem>
                  <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
                </SidebarGroup>
              </Sidebar>
            }
          >
            <Column gap="sm" pad="lg">
              <Text variant="muted">{joined.value ? 'The chosen tab and the sheet are one surface.' : 'No note is open. The plus opens a new one.'}</Text>
            </Column>
          </AppShell>
        </div>
        <See view="practices" id="patterns">
          The whole frame: Layout patterns, Documents
        </See>
      </Row>
      <Row label="under what it opens">
        {/* The strip at the foot of a window, under the panel its chosen tab opens: the tab hangs from the panel as one
            piece with it, and pressed again it closes the panel (no tab is then chosen). */}
        <div data-sample="document-tabs-under" className="flex h-56 w-180 max-w-full flex-col justify-end rounded-lg bg-paper-2 px-3">
          {under.value ? (
            <div data-sample="document-tabs-panel" className={cn('min-w-0 flex-1 rounded-lg border border-line bg-raised p-4 shadow-md', under.value === under.docs[0]?.id && 'rounded-es-none')}>
              <Text variant="muted">{under.docs.find((doc) => doc.id === under.value)?.title}: the panel and its tab are one surface. Press the tab again to put the panel away.</Text>
            </div>
          ) : null}
          <div className="flex h-12 shrink-0 items-start">
            <DocumentTabs
              aria-label="Open drafts"
              value={under.value}
              onValueChange={under.setValue}
              onReselect={() => under.setValue(null)}
              activation="manual"
              appearance="attached"
              edge="top"
              surface="raised"
              onAdd={under.add}
              addLabel="New draft"
              addShortcut="N"
              animated={animated}
            >
              {under.docs.map((doc, at) => (
                <DocumentTab key={doc.id} value={doc.id} tone={at === 1 ? 'accent' : undefined} aria-expanded={under.value === doc.id} onClose={() => under.close(doc.id)}>
                  {doc.title}
                </DocumentTab>
              ))}
            </DocumentTabs>
          </div>
        </div>
      </Row>
    </Section>
  )
}

function Navigation() {
  const [place, setPlace] = React.useState('all')
  const rows = [
    { id: 'all', icon: 'all', label: 'All', count: 3 },
    { id: 'notifications', icon: 'notifications', label: 'Notifications', count: 12 },
    { id: 'settings', icon: 'settings', label: 'Settings', count: 0 },
    { id: 'plain', icon: null, label: 'A row without an icon', count: 128 },
  ] as const
  const list = (tone: 'page' | 'sidebar') => (
    <NavList aria-label={`Sample places, ${tone}`} tone={tone} className="w-60">
      {rows.map((row) => (
        <NavItem key={row.id} current={place === row.id} onClick={() => setPlace(row.id)} icon={row.icon ? <Icon name={row.icon} /> : null} end={<Count value={row.count} label="items" reserve />}>
          {row.label}
        </NavItem>
      ))}
    </NavList>
  )
  return (
    <Section id="nav-list" title="NavList and Count" note="Rows of a navigation: an icon slot that stays when empty (R6), the selection tint and a short accent bar on the current row (R1), counts as pills, in the accent on the current row (R5).">
      <Row label="on the page">{list('page')}</Row>
      <Row label="on the sidebar">
        <div className="rounded-lg bg-sidebar-paper p-2">{list('sidebar')}</div>
      </Row>
      <Row label="status colours">
        <span className="rounded-md bg-success-soft px-2 py-1 text-sm text-success">Saved</span>
        <span className="rounded-md bg-warning-soft px-2 py-1 text-sm text-warning">Expires soon</span>
        <span className="rounded-md bg-info-soft px-2 py-1 text-sm text-info">Queued</span>
        <span className="text-sm">
          A <mark className="bg-highlight text-ink">match</mark> inside a text
        </span>
      </Row>
    </Section>
  )
}

/** The labels of a task, after its day and its repeat. */
const TASK_LABELS = ['Kitchen', 'Calls', 'Errands', 'Waiting', 'Someday']

function OverflowLists() {
  const details = (
    <OverflowList className="h-5 gap-x-2 text-xs text-ink-mute">
      <span className="min-w-0 truncate text-accent">Today 09:00</span>
      <span>Every Monday</span>
      {TASK_LABELS.map((label) => (
        <Badge key={label} variant="secondary">
          {label}
        </Badge>
      ))}
    </OverflowList>
  )
  const frame = (width: string, sample: string) => (
    <div data-sample={sample} className={cn('max-w-full rounded-md border border-line p-2', width)}>
      {details}
    </div>
  )
  return (
    <Section
      id="overflow-list"
      title="OverflowList"
      note="One line of details that never grows: what does not fit is cut from the end, whole, and counted after the line. The first item always stays. A cut item takes no focus and is not read; the count is read («4 more»). The same items in three frames: drag the corner of the last one and the count follows the width."
    >
      <Row label="narrow">{frame('w-48', 'overflow-narrow')}</Row>
      <Row label="wide">{frame('w-96', 'overflow-wide')}</Row>
      <Row label="any width">
        <div data-sample="overflow-resize" className="w-72 max-w-full min-w-24 resize-x overflow-hidden rounded-md border border-line p-2">
          {details}
        </div>
      </Row>
    </Section>
  )
}

/** A project's files: two folders given whole, one whose rows load when it opens (and fail the first time). */
const TREE_FILES: readonly TreeNode[] = [
  {
    id: 'src',
    name: 'src',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [
      { id: 'src/components', name: 'components', icon: 'folder', openIcon: 'folderOpen', children: [
        { id: 'src/components/button.tsx', name: 'button.tsx', icon: 'file', meta: '6 KB' },
        { id: 'src/components/tree.tsx', name: 'tree.tsx', icon: 'file', meta: '14 KB' },
      ] },
      { id: 'src/index.ts', name: 'index.ts', icon: 'file', meta: '9 KB' },
    ],
  },
  { id: 'docs', name: 'docs', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'docs/patterns.md', name: 'patterns.md', icon: 'file', meta: '21 KB' }] },
  { id: 'remote', name: 'remote', icon: 'folder', openIcon: 'folderOpen', hasChildren: true },
  { id: 'package.json', name: 'package.json', icon: 'file', meta: '3 KB' },
  { id: 'README.md', name: 'README.md', icon: 'file', meta: '30 KB' },
]

/** The same files with one that cannot be touched, for the tree that follows the focus. */
const TREE_FILES_DISABLED: readonly TreeNode[] = [
  { id: 'notes.md', name: 'notes.md', icon: 'file', meta: '2 KB' },
  { id: 'plan.md', name: 'plan.md', icon: 'file', meta: '5 KB' },
  { id: 'secret.env', name: 'secret.env', icon: 'file', meta: '1 KB', disabled: true },
  { id: 'report.md', name: 'report.md', icon: 'file', meta: '12 KB' },
]

/** Five thousand files in fifty folders of a hundred, for the tree that draws only the rows in sight. */
const TREE_MANY: readonly TreeNode[] = Array.from({ length: 50 }, (_, folder): TreeNode => ({
  id: `folder-${folder}`,
  name: `folder ${folder + 1}`,
  icon: 'folder',
  openIcon: 'folderOpen',
  children: Array.from({ length: 100 }, (_, file): TreeNode => ({ id: `folder-${folder}/file-${file}`, name: `file ${folder + 1}.${file + 1}`, icon: 'file' })),
}))

/** An outline: no icons, and a count of what each part holds (R5). */
const TREE_OUTLINE: readonly TreeNode[] = [
  { id: 'intro', name: 'Introduction', children: [{ id: 'intro/why', name: 'Why a toolkit' }, { id: 'intro/how', name: 'How to read it' }] },
  { id: 'rules', name: 'The rules', count: 14 },
  { id: 'parts', name: 'The parts', count: 62 },
]

/** The rows of `remote`, after a second: the first try fails, so the row says so and the next opening tries again. */
function remoteRows(): (node: TreeNode) => Promise<readonly TreeNode[]> {
  let tries = 0
  return () =>
    new Promise((done, fail) => {
      tries += 1
      const first = tries === 1
      setTimeout(() => (first ? fail(new Error('offline')) : done([
        { id: 'remote/main', name: 'main', icon: 'folder', openIcon: 'folderOpen', children: [{ id: 'remote/main/build.log', name: 'build.log', icon: 'file', meta: '120 KB' }] },
        { id: 'remote/release.yml', name: 'release.yml', icon: 'file', meta: '2 KB' },
      ])), 1000)
    })
}

/** The app's own filter: the whole path holds the text. The same function counts the finds. */
const byPath = (node: TreeNode, text: string) => node.id.toLowerCase().includes(text.trim().toLowerCase())
const treeNodes = (list: readonly TreeNode[]): TreeNode[] => list.flatMap((node) => [node, ...treeNodes(node.children ?? [])])

function Trees({ animated }: { animated: boolean }) {
  const [chosen, setChosen] = React.useState<string | null>('src/components/tree.tsx')
  const [path, setPath] = React.useState('src/comp')
  const [opened, setOpened] = React.useState<string | null>(null)
  const load = React.useMemo(remoteRows, [])
  const finds = path.trim() === '' ? null : treeNodes(TREE_FILES).filter((node) => byPath(node, path)).length
  return (
    <Section
      id="tree"
      title="Tree"
      note="Nested rows on Ark UI's TreeView, for files and folders or any hierarchy: a name, one of Sigrid's icons (a folder that opens shows open), a short fact in tabular figures, a count. The rows of every list of things: the chosen one has the tint and the accent bar. One Tab stop; the arrows move, open and close, Home and End reach the ends, the first letters typed reach a name, Enter or a press chooses. A branch whose rows the app loads says «Loading», and if the load fails it says so and stays closed: opening it again tries again (here the first try fails). The field filters by name, opens what leads to a find, and gives back what the person had opened when it is cleared; an app can drive the filter and find by its own rule (here the path)."
    >
      <Row label="with a filter">
        <div data-sample="tree" className="flex h-96 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files" nodes={TREE_FILES} search selected={chosen} onSelect={setChosen} defaultExpanded={['src', 'src/components']} loadChildren={load} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="the app's filter, by path">
        <div className="flex h-96 w-72 max-w-full flex-col gap-2 rounded-lg bg-raised p-2 shadow-sm">
          <SearchField value={path} onValueChange={setPath} aria-label="Find a file by path" placeholder="Find a file by path" className="shrink-0" />
          <p role="status" className="px-(--row-pad) text-xs text-ink-mute tabular-nums">{finds === null ? 'Every file' : `${finds} found`}</p>
          <Tree aria-label="Sample files by path" nodes={TREE_FILES} query={path} match={byPath} loadChildren={load} animated={animated} className="min-h-0 flex-1" />
        </div>
      </Row>
      <Row label="a list and its details: the choice follows the focus, Enter opens, a row is disabled">
        <div data-sample="tree-follow" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Sample files that follow the focus" nodes={TREE_FILES_DISABLED} followFocus onOpen={(id) => setOpened(id)} animated={animated} className="h-full" />
        </div>
        <Text as="p" variant="note">{opened === null ? 'Press Enter on a file to open it' : `Opened ${opened}`}</Text>
      </Row>
      <Row label="five thousand rows (virtual)">
        <div data-sample="tree-virtual" className="flex h-64 w-72 max-w-full flex-col rounded-lg bg-raised p-2 shadow-sm">
          <Tree aria-label="Five thousand rows" nodes={TREE_MANY} virtual defaultExpanded={TREE_MANY.map((node) => node.id)} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="no icons">
        <div className="w-60">
          <Tree aria-label="Sample outline" nodes={TREE_OUTLINE} defaultExpanded={['intro']} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', detail: 'ada@example.com' },
  { value: 'alan', label: 'Alan Turing', detail: 'alan@example.com' },
  { value: 'grace', label: 'Grace Hopper', detail: 'grace@example.com' },
  { value: 'linus', label: 'Linus Torvalds', disabled: true },
]

function Sliders() {
  const [volume, setVolume] = React.useState(40)
  return (
    <Section id="slider" title="Slider" note="Adjust the playback volume." example={
        <>
          <div className="flex items-center justify-between gap-3">
            <Heading size="card">Playback volume</Heading>
            <span className="font-mono text-sm tabular-nums">{volume}%</span>
          </div>
          <Slider aria-label="Playback volume" value={volume} min={0} max={100} onValueChange={setVolume} />
        </>
      }>
      <Row label="slider">
        <div className="flex w-64 flex-col gap-2">
          <Slider aria-label="Sample volume" value={volume} min={0} max={100} step={10} onValueChange={setVolume} />
          <span className="text-2xs text-ink-mute tabular-nums">{volume}</span>
        </div>
        <div className="w-64">
          <Slider aria-label="Sample disabled" value={70} min={0} max={100} onValueChange={() => {}} disabled />
        </div>
      </Row>
    </Section>
  )
}

function DirectoryPicker() {
  const [query, setQuery] = React.useState('')
  const [value, setValue] = React.useState<string | null>(null)
  const [result, setResult] = React.useState({ query: '', options: PEOPLE })

  React.useEffect(() => {
    if (query === '') return
    const timer = window.setTimeout(() => {
      setResult({ query, options: PEOPLE.filter((person) => person.label.toLowerCase().includes(query.toLowerCase())) })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query])

  const settled = query === '' || result.query === query
  return (
    <FormField label="Directory" help="Search by name. Type “offline” to see a connection error." className="w-64 max-w-full">
      <Combobox options={query === '' ? PEOPLE : result.options} value={value} onValueChange={setValue} onQuery={setQuery}
        loading={!settled} error={settled && query.toLowerCase() === 'offline' ? 'Directory unavailable.' : false}
        placeholder="Search people" />
    </FormField>
  )
}

function Pickers() {
  const [query, setQuery] = React.useState('invoice')
  const [site, setSite] = React.useState('example.com')
  const [shown, setShown] = React.useState(false)
  const [searchIn, setSearchIn] = React.useState<'name' | 'content'>('name')
  const [scope, setScope] = React.useState('all')
  const [filtered, setFiltered] = React.useState(false)
  const [closed, setClosed] = React.useState(false)
  const [flagged, setFlagged] = React.useState(true)
  const [person, setPerson] = React.useState<string | null>('ada')
  const [labels, setLabels] = React.useState(['Home'])
  return (
    <Section id="pickers" title="Pickers and search" note="Search, choose from suggestions, copy a value, or reveal optional fields. InputGroup puts supporting text, actions and a choice among pills inside a field, before or after the text.">
      <Row label="search">
        <SearchField aria-label="Sample search" placeholder="Search" value={query} onValueChange={setQuery} className="w-64" />
        <SearchField aria-label="Sample empty search" placeholder="Search" value="" onValueChange={() => {}} className="w-64" />
      </Row>
      <Row label="search, quiet (in a bar)">
        <div data-sample="search-quiet" className="flex items-center gap-2 rounded-md bg-paper-2 p-2">
          <SearchField variant="quiet" aria-label="Sample quiet search" placeholder="Search" value={query} onValueChange={setQuery} className="w-64" />
        </div>
        <SearchField variant="quiet" aria-label="Sample empty quiet search" placeholder="Search" value="" onValueChange={() => {}} className="w-64" />
      </Row>
      <Row label="field with parts">
        <FormField label="Site" className="w-64">
          <InputGroup start={<InputGroupText>https://</InputGroupText>} end={<CopyButton value={`https://${site}`} label="Copy the address" />} value={site} onChange={(event) => setSite(event.target.value)} />
        </FormField>
        <FormField label="Password" className="w-64">
          <InputGroup type={shown ? 'text' : 'password'} defaultValue="correct horse" end={<InputGroupButton label="Show" pressed={shown} onClick={() => setShown(!shown)} />} />
        </FormField>
        <FormField label="Weight" error="Write a number." className="w-64">
          <InputGroup defaultValue="heavy" end={<InputGroupText>kg</InputGroupText>} />
        </FormField>
        <FormField label="Coupon" className="w-64">
          <InputGroup disabled defaultValue="SPRING" end={<InputGroupButton label="Apply" />} />
        </FormField>
      </Row>
      <Row label="field with pills and icon buttons">
        <FormField label="Find a file" className="w-80">
          <InputGroup
            placeholder="Name or text"
            start={<InputGroupButton label="Filters" icon={<Icon name="filter" />} pressed={filtered} onClick={() => setFiltered(!filtered)} />}
            end={<InputGroupPills aria-label="Search in" value={searchIn} onValueChange={setSearchIn} options={[{ value: 'name', label: 'Name' }, { value: 'content', label: 'Content' }]} />}
          />
        </FormField>
        <FormField label="Find a task" help="Both sides are lists of parts." className="w-96">
          <InputGroup
            placeholder="Search"
            start={[{ label: 'Owner', pills: [{ value: 'all', label: 'All' }, { value: 'mine', label: 'Mine' }], value: scope, onValueChange: setScope }]}
            end={[
              { label: 'Pinned only', icon: <Icon name="pin" />, pressed: flagged, onPress: () => setFlagged(!flagged) },
              { label: 'Closed', pressed: closed, onPress: () => setClosed(!closed) },
            ]}
          />
        </FormField>
        <FormField label="Archive" className="w-80">
          <InputGroup disabled defaultValue="2025" end={[{ label: 'Search in', pills: [{ value: 'name', label: 'Name' }, { value: 'content', label: 'Content' }], value: 'name', onValueChange: () => {} }]} />
        </FormField>
      </Row>
      <Row label="copy">
        <CopyButton value="SIGRID-2026" label="Copy the code" />
        <CopyButton value="SIGRID-2026" label="Copy the code" showLabel variant="outline" />
        <CopyButton value="SIGRID-2026" label="Copy the code" showLabel disabled />
      </Row>
      <Row label="disclosure">
        <div className="flex w-64 flex-col gap-3">
          <FormField label="Name">
            <Input defaultValue="Quarterly report" />
          </FormField>
          <Disclosure label="Add a note">
            <FormField label="Note">
              <Input placeholder="For whoever opens it" />
            </FormField>
          </Disclosure>
        </div>
        <div className="flex w-64 flex-col gap-3">
          <Disclosure label="Advanced" summary="2 set" defaultOpen>
            <FormField label="Retention" help="Days before a file is removed.">
              <InputGroup defaultValue="30" end={<InputGroupText>days</InputGroupText>} />
            </FormField>
          </Disclosure>
        </div>
        <Disclosure label="Not available" disabled>
          <span />
        </Disclosure>
      </Row>
      <Row label="combobox">
        <FormField label="Assignee" className="w-64">
          <Combobox options={PEOPLE} value={person} onValueChange={setPerson} placeholder="Nobody" />
        </FormField>
        <FormField label="Reviewer" error="Choose a person." className="w-64">
          <Combobox options={PEOPLE} value={null} onValueChange={() => {}} placeholder="Nobody" />
        </FormField>
        <DirectoryPicker />
      </Row>
      <Row label="labels with suggestions">
        <div className="flex w-80 flex-col gap-1.5">
          <label htmlFor="suggested-labels" className="text-sm font-medium">
            Labels
          </label>
          <ChipsInput id="suggested-labels" value={labels} onChange={setLabels} suggestions={['Draft', 'Review', 'Approved', 'Urgent', 'Archived']} placeholder="Add a label" />
        </div>
      </Row>
    </Section>
  )
}

function Logos() {
  return (
    <Section id="logo" title="Logo" note="Identify a connected service." example={
        <Cluster wrap={false}>
          <Logo src="data:," icon="package" decorative size="md" />
          <Column gap="xs"><Text variant="strong">Package registry</Text><Text variant="caption">Connected service</Text></Column>
        </Cluster>
      }>
      <Row label="logo: a small square picture, with the icon it falls back to">
        <Logo src={PIXEL} name="Sample service" />
        <Logo src={PIXEL} name="Sample service, larger" size="md" />
        <Logo src={PIXEL} name="Sample service, at the head of a card" size="lg" />
        {/* An address that answers nothing: the icon stays in the box. */}
        <Logo src="missing-logo.svg" icon="layers" name="A service whose picture is missing" />
        <div className="flex items-center gap-2">
          <Logo src={PIXEL} icon="package" decorative />
          <span className="text-sm">Sample library</span>
        </div>
      </Row>
    </Section>
  )
}

function Avatars() {
  return (
    <Section id="avatar" title="Avatar" note="Identify a person in a workspace." example={
        <Cluster wrap={false}>
          <Avatar name="Ada Lovelace" />
          <Column gap="xs"><Text variant="strong">Ada Lovelace</Text><Text variant="caption">Workspace owner</Text></Column>
        </Cluster>
      }>
      <Row label="avatar">
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" size="sm" />
        <Avatar name="Grace" size="xs" />
        <Avatar name="Sample picture" src={PIXEL} />
        <div className="flex items-center gap-2">
          <Avatar name="Ada Lovelace" size="xs" decorative />
          <span className="text-sm">Ada Lovelace</span>
        </div>
      </Row>
    </Section>
  )
}


function Checkboxes({ animated }: { animated: boolean }) {
  const values = [false, true, 'indeterminate'] as const
  const states: State[] = ['default', 'hover', 'focus', 'disabled', 'invalid']
  return (
    <Section id="checkbox" title="Checkbox" note="Choose what to include in an export." example={
        <>
          <Heading size="card">Export options</Heading>
          <Column gap="sm"><Checkbox label="Include attachments" defaultChecked animated={animated} /><Checkbox label="Include comments" animated={animated} /></Column>
        </>
      }>
      {values.map((value) => (
        <Row key={String(value)} label={value === 'indeterminate' ? 'indeterminate' : value ? 'checked' : 'unchecked'}>
          {states.map((state) => (
            <Cell key={state} label={state}>
              <Checkbox aria-label={`Sample ${state}`} defaultChecked={value} animated={animated} data-sample={`checkbox-${String(value)}-${state}`} {...stateProps(state)} />
            </Cell>
          ))}
        </Row>
      ))}
      <Row label="with a label">
        <div className="flex items-center gap-2">
          <Checkbox id="cb-label" defaultChecked animated={animated} />
          <label htmlFor="cb-label" className="text-sm">
            Remember this device
          </label>
        </div>
      </Row>
    </Section>
  )
}

function Radios() {
  const [value, setValue] = React.useState('week')
  return (
    <Section id="radio" title="RadioGroup" note="Set how often a reminder repeats." example={
        <>
          <Heading size="card">Repeat reminder</Heading>
          <RadioGroup aria-label="Repeat reminder" value={value} onValueChange={setValue}><RadioGroupItem value="day">Daily</RadioGroupItem><RadioGroupItem value="week">Weekly</RadioGroupItem><RadioGroupItem value="month">Monthly</RadioGroupItem></RadioGroup>
        </>
      }>
      <Row label="vertical">
        <RadioGroup aria-label="Repeat" value={value} onValueChange={setValue}>
          <RadioGroupItem value="day">Every day</RadioGroupItem>
          <RadioGroupItem value="week" data-sample="radio-checked">
            Every week
          </RadioGroupItem>
          <Forced state="focus" selector='[data-slot="radio-group-item"]'>
            <RadioGroupItem value="month" data-sample="radio-focus">
              Every month (focus)
            </RadioGroupItem>
          </Forced>
          <RadioGroupItem value="year" disabled>
            Every year (disabled)
          </RadioGroupItem>
        </RadioGroup>
      </Row>
      <Row label="horizontal">
        <RadioGroup aria-label="Row height" orientation="horizontal" defaultValue="one">
          <RadioGroupItem value="one">One line</RadioGroupItem>
          <RadioGroupItem value="two">Two lines</RadioGroupItem>
        </RadioGroup>
      </Row>
      <See view="components" id="swatches">See Swatches for color choices</See>
    </Section>
  )
}

function SwatchPickers() {
  const [color, setColor] = React.useState<string>(COLORS[10])
  return (
    <Section id="swatches" title="Swatches" note="Choose a color from a set of named swatches.">
      <Row label="palette">
        <Swatches value={color} onChange={setColor} />
      </Row>
      <See view="primitives" id="color-picker">See ColorPicker for full spectrum and hex picking</See>
    </Section>
  )
}

function ColorPickers({ animated }: { animated: boolean }) {
  const [color, setColor] = React.useState<string>(COLORS[9])
  const [harmony, setHarmony] = React.useState<ColorHarmony>('complementary')
  return (
    <Section
      id="color-picker"
      title="ColorPicker"
      note="Pick any colour with a 2D saturation-brightness area, hue slider, hex input, native EyeDropper and preset swatches. Works as a popover field or inline inside settings panels."
    >
      <Row label="popover field" align="end">
        <Cell label="default">
          <div className="w-48">
            <ColorPicker aria-label="Brand colour" value={color} harmony={harmony} onValueChange={setColor} animated={animated} />
          </div>
        </Cell>
        <Cell label="compact sm">
          <ColorPicker aria-label="Compact colour" size="sm" value={color} harmony={harmony} onValueChange={setColor} animated={animated} />
        </Cell>
        <Cell label="soft">
          <div className="w-44">
            <ColorPicker aria-label="Soft colour" variant="soft" value={color} onValueChange={setColor} animated={animated} />
          </div>
        </Cell>
        <Cell label="disabled">
          <div className="w-44">
            <ColorPicker aria-label="Disabled colour" value={color} onValueChange={setColor} disabled />
          </div>
        </Cell>
      </Row>
      <Row label="inline with harmony preview">
        <div className="flex w-full max-w-xs flex-col gap-3">
          <ToggleGroup
            aria-label="ColorPicker harmony"
            value={harmony}
            onValueChange={(v) => isColorHarmony(v) && setHarmony(v)}
            animated={animated}
          >
            {COLOR_HARMONIES.map((mode) => (
              <ToggleGroupItem key={mode} value={mode}>
                {mode.slice(0, 4)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ColorPicker aria-label="Inline palette colour" inline value={color} harmony={harmony} onValueChange={setColor} />
        </div>
      </Row>
    </Section>
  )
}

function Toggles({ animated }: { animated: boolean }) {
  const [view, setView] = React.useState('list')
  return (
    <Section id="toggle-group" title="ToggleGroup" note="Set the view used when you open a project." example={
        <>
          <Heading size="card">Project view</Heading>
          <Cluster><ToggleGroup aria-label="Project view" value={view} onValueChange={setView} animated={animated}><ToggleGroupItem value="list">List</ToggleGroupItem><ToggleGroupItem value="board">Board</ToggleGroupItem><ToggleGroupItem value="calendar">Calendar</ToggleGroupItem></ToggleGroup></Cluster>
        </>
      }>
      <Row label="states">
        <Cell label="default">
          <ToggleGroup aria-label="View" value={view} onValueChange={setView} animated={animated}>
            <ToggleGroupItem value="list">List</ToggleGroupItem>
            <ToggleGroupItem value="board">Board</ToggleGroupItem>
            <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
          </ToggleGroup>
        </Cell>
        <Cell label="hover on Board">
          <Forced state="hover" selector='[data-slot="toggle-group-item"]:nth-child(2)'>
            <ToggleGroup aria-label="View" value="list" onValueChange={() => {}} className="self-start">
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
              <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
            </ToggleGroup>
          </Forced>
        </Cell>
        <Cell label="focus on List">
          <Forced state="focus" selector='[data-slot="toggle-group-item"]:first-child'>
            <ToggleGroup aria-label="View" value="list" onValueChange={() => {}} className="self-start">
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
            </ToggleGroup>
          </Forced>
        </Cell>
        <Cell label="disabled item">
          <ToggleGroup aria-label="Scheme" value="light" onValueChange={() => {}}>
            <ToggleGroupItem value="light">Light</ToggleGroupItem>
            <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
            <ToggleGroupItem value="auto" disabled>
              Auto
            </ToggleGroupItem>
          </ToggleGroup>
        </Cell>
      </Row>
    </Section>
  )
}

function Selects() {
  const [value, setValue] = React.useState('shared')
  const [place, setPlace] = React.useState('travel')
  const [folder, setFolder] = React.useState('')
  const states: State[] = ['default', 'hover', 'focus']
  return (
    <Section id="select" title="Select" note="Choose the view that opens in the file browser." example={
        <>
          <Heading size="card">File browser</Heading>
          <FormField label="Default view"><Select aria-label="Default view" options={SELECT_OPTIONS} value={value} onValueChange={setValue} /></FormField>
        </>
      }>
      <Row label="states">
        {states.map((state) => (
          <Cell key={state} label={state}>
            <Forced state={state} selector='[data-slot="select-trigger"]'>
              <div className="w-56">
                <Select aria-label="View" options={SELECT_OPTIONS} value={value} onValueChange={setValue} />
              </div>
            </Forced>
          </Cell>
        ))}
        <Cell label="disabled">
          <div className="w-56" data-sample="select-disabled">
            <Select aria-label="View" options={SELECT_OPTIONS} value={value} onValueChange={setValue} disabled />
          </div>
        </Cell>
        <Cell label="invalid">
          <div className="w-56" data-sample="select-invalid">
            <Select aria-label="View" options={SELECT_OPTIONS} value="" placeholder="Choose a view" onValueChange={setValue} invalid />
          </div>
        </Cell>
      </Row>
      <Row label="variants">
        <Cell label="sm">
          <Select aria-label="View" size="sm" options={SELECT_OPTIONS} value={value} onValueChange={setValue} />
        </Cell>
        <Cell label="placeholder">
          <div className="w-56">
            <Select aria-label="Folder" options={SELECT_OPTIONS} value={folder} placeholder="Choose a folder" onValueChange={setFolder} />
          </div>
        </Cell>
        <Cell label="groups and marks">
          <div className="w-64" data-open-target="select">
            <Select
              aria-label="Where"
              options={[{ value: 'none', label: 'No folder', color: '' }]}
              groups={SELECT_GROUPS}
              value={place}
              onValueChange={setPlace}
              renderMark={(o) => (o.color ? <span aria-hidden="true" {...markHueAttrs(o.color)} className="size-2 shrink-0 rounded-full bg-(--mark-dot)" /> : <span aria-hidden="true" className="size-2 shrink-0" />)}
            />
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

function Menus({ animated }: { animated: boolean }) {
  const [showHidden, setShowHidden] = React.useState(false)
  const [sort, setSort] = React.useState('date')
  const open = isOpenDemo('menu')
  const files = ['Site survey.mov', '.settings', 'Field notes.md'].filter((name) => showHidden || !name.startsWith('.'))
  if (sort === 'name') files.sort((a, b) => a.localeCompare(b))
  return (
    <Section id="menu" title="DropdownMenu" note="Change the order and visibility of files." example={
      <>
        <Cluster justify="between">
          <Heading size="card">Project files</Heading>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild><Button variant="outline">View options</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" animated={animated}>
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                <DropdownMenuRadioItem value="date">Most recent</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>Show hidden files</DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Cluster>
        <Column as="ul" gap="sm" aria-label="Project files">
          {files.map((name) => <li key={name}><Text>{name}</Text></li>)}
        </Column>
      </>
    }>
      <Row label="Menu item states">
        <div className={open ? 'min-h-[30rem]' : undefined}>
          <DropdownMenu defaultOpen={open} modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64" animated={animated}>
              <DropdownMenuLabel>Item</DropdownMenuLabel>
              <DropdownMenuGroup>
                <Forced attrs={{ 'data-highlighted': '' }}>
                  <DropdownMenuItem data-sample="menu-item-highlighted">
                    Open
                    <DropdownMenuShortcut>Enter</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </Forced>
                <DropdownMenuItem data-sample="menu-item">
                  Move to…
                  <DropdownMenuShortcut>M</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem disabled>Duplicate</DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem>Copy the link</DropdownMenuItem>
                    <DropdownMenuItem>Send by email</DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>
                Show hidden
              </DropdownMenuCheckboxItem>
              <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                <DropdownMenuRadioItem value="date">By date</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name">By name</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" data-sample="menu-item-destructive">
                <Trash2 aria-hidden="true" />
                Delete
                <DropdownMenuShortcut>Del</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Row>
      <Row label="the menu of someone: its header">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline"><Avatar name="Giulia Conti" size="xs" decorative />Giulia Conti</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" animated={animated}>
            <DropdownMenuHeader
              data-sample="menu-header"
              leading={<Avatar name="Giulia Conti" size="sm" decorative />}
              title="Giulia Conti"
              lines={['@giulia', 'giulia.conti@a-rather-long-company-name.example']}
            />
            <DropdownMenuSeparator />
            <DropdownMenuItem><Icon name="profile" />Profile</DropdownMenuItem>
            <DropdownMenuItem><Icon name="settings" />Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem><Icon name="signOut" />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Row>
    </Section>
  )
}

/** The hover background that glides from row to row: over an app's own rows of two heights (`HoverFollow`), and in an `ItemList`. */
function HoverRows({ animated }: { animated: boolean }) {
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  const [chosen, setChosen] = React.useState('Receipt')
  return (
    <Section id="hover" title="Hover background" note="With animations one background follows the mouse from row to row, also between rows of different heights; without, each row has its own. ItemList has it by itself; HoverFollow gives it to rows of an app's own.">
      <Row label="rows of an app's own">
        <ul ref={setList} data-sample="hover-rows" className="flex w-64 flex-col gap-0.5">
          {['Overview', 'Documents', 'Shared with me', 'Quarterly report', 'Archive'].map((name, i) => (
            <li key={name} data-hover-row="" className={`relative flex items-center rounded-md px-2 text-sm hover:bg-selected/60 [[data-hover-follow]_&]:hover:bg-transparent ${i === 2 || i === 3 ? 'h-7 ps-6' : 'h-9'}`}>
              {name}
            </li>
          ))}
          <HoverFollow container={list} rows="[data-hover-row]" as="li" animated={animated} />
        </ul>
      </Row>
      <Row label="a list of things">
        <ItemList aria-label="Sample messages" animated={animated} className="w-80">
          {['Kitchen quote', 'Receipt', 'Invoice for March'].map((name) => (
            <ItemRow key={name} title={name} description={name === 'Receipt' ? 'City parking' : undefined} current={chosen === name} onClick={() => setChosen(name)} />
          ))}
        </ItemList>
      </Row>
    </Section>
  )
}

/** A card that hangs from a search field, not from a button: the field keeps the focus, and a press on it keeps the card. */
function FieldPopover({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor className="w-64">
        <SearchField aria-label="Sample search with filters" placeholder="Search, then choose a filter" value={query} onValueChange={setQuery} onFocus={() => setOpen(true)} />
      </PopoverAnchor>
      <PopoverContent initialFocus={false} width="md" data-sample="popover-field" animated={animated}>
        <PopoverHeader>
          <PopoverTitle>Filters</PopoverTitle>
          <PopoverDescription>The field keeps the focus while this is open; Esc or a press elsewhere closes it, with a fade.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  )
}

function Popovers({ animated }: { animated: boolean }) {
  const open = isOpenDemo('popover')
  return (
    <Section id="popover" title="Popover and Tooltip" note="Open notifications to read recent activity." example={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading size="card" level={2}>Activity</Heading>
          <Popover defaultOpen={open}>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Bell aria-hidden="true" />
                Notifications
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" data-sample="popover" animated={animated}>
              <PopoverHeader>
                <PopoverTitle>3 new comments</PopoverTitle>
                <PopoverDescription>One of them mentions you.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </div>
      }>
      <Row label="under a field">
        <FieldPopover animated={animated} />
      </Row>
      <Row label="tooltip">
        <Tooltip label="Search" shortcut="Ctrl F" animated={animated}>
          <Button variant="ghost" size="icon" aria-label="Search" data-open-target="tooltip">
            <Search aria-hidden="true" />
          </Button>
        </Tooltip>
      </Row>
    </Section>
  )
}

/** The motion an app builds its own lists with (`useMotion()`): none of the toolkit's components use these pieces. */
function MotionPieces({ animated }: { animated: boolean }) {
  const motion = useMotion(animated)
  const next = React.useRef(3)
  const [items, setItems] = React.useState([{ id: 3, fresh: false }, { id: 2, fresh: false }, { id: 1, fresh: false }])
  const [rows, setRows] = React.useState(['Call the dentist', 'Renew the contract', 'Book the survey', 'Send the report'])
  const [open, setOpen] = React.useState(false)
  const [cards, setCards] = React.useState([1])
  // Only the card just placed lands: the ones already there at load, or when Motion arrives, stay still.
  const placed = React.useRef<number | null>(null)
  const land = React.useCallback(
    (el: HTMLLIElement | null) => {
      if (!el || !motion || Number(el.dataset.card) !== placed.current) return
      placed.current = null
      motion.landCard(el)
    },
    [motion],
  )
  const ITEM = 'flex h-9 items-center justify-between gap-2 rounded-md bg-ink/4 pe-1 ps-3 text-sm'
  const item = (id: number) => (
    <>
      <span>Entry {id}</span>
      <Button variant="ghost" size="xs" onClick={() => setItems((now) => now.filter((i) => i.id !== id))}>Remove</Button>
    </>
  )
  const row = (name: string) => (
    <>
      <span>{name}</span>
      <Button variant="ghost" size="xs" onClick={() => setRows((now) => now.filter((r) => r !== name))}>Done</Button>
    </>
  )
  const chevron = <ChevronRight className="size-4" aria-hidden />
  return (
    <Section id="motion-pieces" title="List, row, arrow and card motion" note="The pieces an app animates its own lists with, from `useMotion()`. With animations: a new entry comes down into its place while the others make room, and a removed one fades while they close up; a completed row fades and closes up in height; the arrow of a group turns a quarter; a card placed in a column comes down a little. Without, each change is immediate.">
      <Row label="list item">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <Button variant="outline" size="sm" data-sample="list-add" onClick={() => {
            const id = (next.current += 1)
            setItems((now) => [{ id, fresh: true }, ...now])
          }}>Add on top</Button>
          <ul data-sample="list-items" className="flex w-full flex-col gap-1">
            {motion ? (
              <motion.Presence pop>
                {items.map((i) => (
                  <motion.ListItem key={i.id} enter={i.fresh} className={ITEM}>{() => item(i.id)}</motion.ListItem>
                ))}
              </motion.Presence>
            ) : items.map((i) => <li key={i.id} className={ITEM}>{item(i.id)}</li>)}
          </ul>
        </div>
      </Row>
      <Row label="row exit">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <ul data-sample="row-exit" className="flex w-full flex-col">
            {motion ? (
              <motion.Presence>
                {rows.map((name) => (
                  <motion.m.li key={name} {...motion.rowExit()} className={`${ITEM} mb-1 overflow-hidden`}>{row(name)}</motion.m.li>
                ))}
              </motion.Presence>
            ) : rows.map((name) => <li key={name} className={`${ITEM} mb-1`}>{row(name)}</li>)}
          </ul>
          <Button variant="ghost" size="sm" onClick={() => setRows(['Call the dentist', 'Renew the contract', 'Book the survey', 'Send the report'])}>Put the rows back</Button>
        </div>
      </Row>
      <Row label="arrow">
        <div className="flex w-64 max-w-full flex-col items-start gap-1">
          <Button variant="ghost" data-sample="turn" aria-expanded={open} onClick={() => setOpen((now) => !now)}>
            {motion ? <motion.Turn open={open}>{chevron}</motion.Turn> : <span aria-hidden="true" className={`inline-flex ${open ? 'rotate-90' : ''}`}>{chevron}</span>}
            Kitchen renovation
          </Button>
          {open ? <p className="ps-9 text-sm text-ink-soft">Three tasks in this group.</p> : null}
        </div>
      </Row>
      <Row label="card landing">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <Button variant="outline" size="sm" data-sample="card-add" onClick={() => setCards((now) => [(placed.current = (now[0] ?? 0) + 1), ...now].slice(0, 4))}>Place a card</Button>
          <ul className="flex w-full flex-col gap-2 rounded-lg bg-paper-2 p-2">
            {cards.map((n) => (
              <li key={n} ref={land} data-card={n} className="rounded-md bg-raised px-3 py-2 text-sm shadow-xs">Card {n}</li>
            ))}
          </ul>
        </div>
      </Row>
    </Section>
  )
}

function Keys() {
  const phone = usePhone()
  return (
    <Section id="kbd" title="Kbd and Shortcut" note="Read a keyboard shortcut alongside its action." example={
        <>
          <div className="flex items-center justify-between gap-3">
            <Text variant="strong">Command palette</Text>
            <Shortcut keys={['Ctrl', 'K']} />
          </div>
          {phone && <Text variant="caption">Keyboard hints are hidden on touch phones.</Text>}
        </>
      }>
      {!phone && <>
        <Row label="Kbd">
          {(['sm', 'md', 'lg'] as const).map((size) => (
            <Cell key={size} label={size}>
              <Kbd size={size} data-sample={`kbd-${size}`}>
                Ctrl K
              </Kbd>
            </Cell>
          ))}
        </Row>
        <Row label="Shortcut">
          <Cell label="held together">
            <Shortcut keys={['Ctrl', 'Enter']} />
          </Cell>
          <Cell label="one after the other">
            <Shortcut keys={['G', 'T']} separator="then" />
          </Cell>
        </Row>
        <Row label="in a line">
          <p className="text-sm text-ink-soft">
            Press <Kbd>N</Kbd> to add an item, <Kbd>Z</Kbd> to undo.
          </p>
        </Row>
      </>}
    </Section>
  )
}

/**
 * A curated palette for the sample of the stated control border: cool gray surfaces with a blue accent. `stated` adds
 * the control border the palette states (`Surfaces.input`); without it the engine derives one from the dividers.
 */
function samplePalette(stated: boolean): ThemeDef {
  return {
    id: stated ? 'sample-stated' : 'sample-derived', label: stated ? 'Stated' : 'Derived', hue: 255, chroma: 0.012, accent: [0.07, 230], sidebar: 'tenue', palette: 'soft',
    surfaces: {
      light: { paper: '#f2f4f8', sidebar: '#e9ecf2', raised: '#ffffff', line: '#d8dee9', ink: '#2e3440', accent: '#5e81ac', fill: '#5e81ac', ...(stated ? { input: '#7b8494' } : {}) },
      dark: { paper: '#2e3440', sidebar: '#272c36', raised: '#373e4c', line: '#434c5e', ink: '#eceff4', accent: '#88c0d0', fill: '#88c0d0', ...(stated ? { input: '#9aa3b5' } : {}) },
    },
  }
}

/** One palette on a frame of its own, with a box to tick on a chosen row and the contrast of its border there, as the engine computed it. */
function ControlBorderFrame({ stated, scheme }: { stated: boolean; scheme: ThemeScheme }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current) applyTheme(ref.current, { theme: samplePalette(stated), scheme, tone: AS_CHOSEN })
  }, [stated, scheme])
  const colors = tokensFor(samplePalette(stated), scheme, AS_CHOSEN).colors
  const ratio = contrast(colors['input']!, colors['selected']!).toFixed(2)
  return (
    <Cell label={`${stated ? 'stated' : 'derived'}: ${ratio}:1 on the chosen row`}>
      <div ref={ref} data-sample={`control-border-${stated ? 'stated' : 'derived'}`} className="w-72 rounded-lg bg-paper p-2 text-ink shadow-xs">
        <ItemList aria-label={stated ? 'Stated control border' : 'Derived control border'}>
          <ItemRow title="Pay the rent" current control={<Checkbox aria-label="Complete «Pay the rent»" />} />
          <ItemRow title="Call the plumber" control={<Checkbox aria-label="Complete «Call the plumber»" />} />
        </ItemList>
      </div>
    </Cell>
  )
}

/** The views of a bar and a segment under bold tabs, with a choice that moves, so the line and the pill are seen moving. */
function BoldTabsSample({ animated }: { animated: boolean }) {
  const [view, setView] = React.useState('cleanup')
  const [filter, setFilter] = React.useState('all')
  return (
    <div data-tabs="bold" data-sample="hook-tabs" className="flex w-full max-w-xl flex-col gap-4">
      <div className="rounded-lg bg-sidebar-paper">
        <Toolbar aria-label="Sample bar with bold tabs">
          <ToolbarTabs aria-label="Views" value={view} onValueChange={setView}>
            <ToolbarTab value="cleanup">Cleanup</ToolbarTab>
            <ToolbarTab value="registry">Registry</ToolbarTab>
            <ToolbarTab value="services">Services and memory</ToolbarTab>
            <ToolbarTab value="off" disabled>
              Developers
            </ToolbarTab>
          </ToolbarTabs>
        </Toolbar>
      </div>
      <ToggleGroup aria-label="Filter" value={filter} onValueChange={setFilter} animated={animated}>
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="chosen">Chosen</ToggleGroupItem>
        <ToggleGroupItem value="attention">Attention</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}

/** The looks a theme asks for by name (2026-11-24), each drawn under its own attribute so it shows whatever Look says. */
function ThemeHooks({ scheme, animated }: { scheme: ThemeScheme; animated: boolean }) {
  return (
    <Section id="theme-hooks" title="Looks a theme asks for" note="Four looks that are off unless a theme asks for them by name: boxed keys (keys), a status tone on a badge, strong control borders (controls) and a control border the palette states (surfaces.input). «Look» turns the first and the third on for the whole page. Also bold tabs (tabs), a tall status strip (statusStrip) and the system's font, each with its switch in «Look»; the strip is seen in the frames of «Layout patterns». «Glass» (material) lets what is behind the window show through the ground of this page's frame: in a browser tab that is the browser's canvas, in a transparent window the system's material.">
      <Row label="bold tabs">
        <BoldTabsSample animated={animated} />
      </Row>
      <Row label="boxed keys">
        <div data-keys="boxed" data-sample="hook-keys" className="flex flex-wrap items-center gap-4">
          <Kbd>Ctrl K</Kbd>
          <Shortcut keys={['Ctrl', 'Enter']} />
          <Shortcut keys={['G', 'T']} separator="then" />
          <Button>
            Send
            <Kbd>Enter</Kbd>
          </Button>
          <Button variant="outline">
            Save
            <Kbd>S</Kbd>
          </Button>
          <p className="text-sm text-ink-soft">
            Press <Kbd>N</Kbd> to add an item, <Kbd>Z</Kbd> to undo.
          </p>
        </div>
      </Row>
      <Row label="boxed keys, in a bar">
        <div data-keys="boxed" data-controls="strong" data-sample="hook-keys-bar" className="w-full max-w-xl">
          <Toolbar aria-label="Sample bar with keys" wrap>
            <ToolbarButton label="Commands" variant="quiet" shortcut="Ctrl K">
              Commands
            </ToolbarButton>
            <ToolbarButton label="Export" variant="outline">
              Export
            </ToolbarButton>
            <ToolbarButton label="Save" variant="default" shortcut="Ctrl S">
              Save
            </ToolbarButton>
            <ToolbarSpacer />
            <ToolbarSearch closed="field" label="Search" shortcut="Ctrl F" value="" onValueChange={() => {}} />
          </Toolbar>
        </div>
      </Row>
      <Row label="badge tone">
        {TONE_SAMPLES.map(([tone, word]) => (
          <Badge key={tone} tone={tone}>
            {word}
          </Badge>
        ))}
        <Badge variant="secondary">Draft</Badge>
      </Row>
      <Row label="strong control borders">
        <div data-controls="strong" data-sample="hook-controls" className="flex flex-wrap items-start gap-4">
          <Input aria-label="Sample strong border" defaultValue="Quarterly report" className="w-56" />
          <Input aria-label="Sample strong border, invalid" defaultValue="Quarterly report" aria-invalid className="w-56" />
          <Button variant="outline">Reply</Button>
        </div>
      </Row>
      <Row label="stated control border">
        <ControlBorderFrame stated={false} scheme={scheme} />
        <ControlBorderFrame stated scheme={scheme} />
      </Row>
    </Section>
  )
}

/**
 * The parts an app composes a screen of with no class of its own, beside the layout parts: a card, a heading, a dot, a
 * line, the facts of one thing, a choice of a settings page, a row of the sidebar's head or foot, the button that opens
 * the sidebar's drawer; and the props that spare a class (`Empty fill`, `ToggleGroup fill`, `Progress inline`,
 * `Checkbox label`). Each sample is written as an app writes it.
 */
function Composition({ animated }: { animated: boolean }) {
  const [when, setWhen] = React.useState('today')
  const [reminders, setReminders] = React.useState(true)
  return (
    <Section id="composition" title="Card, Heading, Dot and Separator" note="Group related content on one surface." example={
        <>
          <Heading size="card" icon={<Icon name="folder" />}>Project files</Heading>
          <Separator decorative />
          <Cluster gap="sm"><Dot tone="success" /><Text variant="caption">Synced just now</Text></Cluster>
        </>
      }>
      <Row label="card and heading">
        <SampleCard as="section" aria-label="Now">
          <Heading size="label" level={3} icon={<Icon name="now" />}>
            Now
          </Heading>
          <Heading size="small" level={4}>
            Read the terms of the new contract
          </Heading>
          <Cluster>
            <Button>Complete</Button>
            <Button variant="ghost">Postpone</Button>
          </Cluster>
        </SampleCard>
        <SampleCard pad="sm" gap="sm">
          <Heading size="label" level={3}>
            Home
          </Heading>
          <SampleCard pad="sm">Kitchen renovation</SampleCard>
          <SampleCard pad="sm">Electricity contract</SampleCard>
        </SampleCard>
        <Column gap="xs">
          <Heading size="page" level={3}>
            Page
          </Heading>
          <Heading size="section" level={3}>
            Section
          </Heading>
          <Heading size="card" level={3}>
            Card
          </Heading>
          <Heading size="small" level={3}>
            Small
          </Heading>
        </Column>
      </Row>
      <Row label="a card of a feed: its picture, its head, the whole card pressed">
        <Grid min="md" stretch={false}>
          <SampleCard as="article" media={<Picture src={SAMPLE_PICTURE} alt="" ratio="wide" />} title="Lake at dawn" description="Two hours on foot from the hut, mostly flat" end={<Badge variant="secondary">6 km</Badge>} onClick={() => {}}>
            <DescriptionList values="end" aria-label="The walk" items={[{ name: 'Climb', value: '180 m' }, { name: 'Time', value: '2 h 10' }]} />
          </SampleCard>
          <SampleCard as="article" media={<Picture src={SAMPLE_PICTURE} alt="" />} mediaSide="start" title="Ridge path" description="Open ground, wind in the afternoon" end={<Badge variant="secondary">11 km</Badge>} onClick={() => {}}>
            <DescriptionList values="end" aria-label="The walk" items={[{ name: 'Climb', value: '640 m' }, { name: 'Time', value: '4 h 30' }]} />
          </SampleCard>
        </Grid>
        <Column gap="sm">
          <Cluster gap="sm" align="end">
            <Picture src={SAMPLE_PICTURE} alt="" size="sm" />
            <Picture src={SAMPLE_PICTURE} alt="" size="md" />
            <Picture src={SAMPLE_PICTURE} alt="" size="lg" />
            <Picture src={null} alt="No picture yet" size="lg" />
          </Cluster>
          <Text variant="caption">Picture: 40, 56 and 80px for a row, and its place with no file</Text>
        </Column>
      </Row>
      <Row label="dot and separator">
        <Column gap="sm">
          <Cluster gap="xs">
            <Dot color={COLORS[3]} />
            <Text>A colour the person chose</Text>
          </Cluster>
          <Cluster gap="xs">
            <Dot tone="success" />
            <Text>Resources: available</Text>
          </Cluster>
          <Cluster gap="xs">
            <Dot tone="warning" />
            <Text>Waiting for an answer</Text>
          </Cluster>
          <Separator />
        </Column>
      </Row>
      <Row label="the props">
        <Column gap="md">
          <ToggleGroup aria-label="When" value={when} onValueChange={setWhen} fill animated={animated}>
            <ToggleGroupItem value="today">Today</ToggleGroupItem>
            <ToggleGroupItem value="tomorrow">Tomorrow</ToggleGroupItem>
            <ToggleGroupItem value="week">In a week</ToggleGroupItem>
          </ToggleGroup>
          <Cluster>
            <Badge variant="secondary">Analyzing</Badge>
            <Progress aria-label="Analysis" value={36} size="sm" inline showValue />
          </Cluster>
          <Checkbox label="Print the contract" defaultChecked animated={animated} />
          <Empty fill title="Nothing here" description="An empty view, as tall as its region." />
        </Column>
      </Row>
    </Section>
  )
}

function DescriptionRows({ animated }: { animated: boolean }) {
  const [when, setWhen] = React.useState('today')
  const [reminders, setReminders] = React.useState(true)
  return (
    <Section id="description-rows" title="DescriptionList and SettingRow" note="Present the facts of an item or pair a setting with its control.">
      <Row label="facts">
          <DescriptionList
            aria-label="Item"
            items={[
              { name: 'Level', value: 'Recommended' },
              { name: 'Mode', value: 'Permanently' },
              { name: 'Path', value: '%LOCALAPPDATA%\\npm-cache', code: true },
            ]}
          />
      </Row>
      <Row label="settings">
        {/* The gallery gives each sample its place, as in the other rows: a settings page's width, a sidebar's. */}
        <div className="w-full max-w-md">
          <Column>
            <SettingRow label="Scheme" control={<ToggleGroup aria-label="Scheme" value={when} onValueChange={setWhen} animated={animated}><ToggleGroupItem value="today">Light</ToggleGroupItem><ToggleGroupItem value="dark">Dark</ToggleGroupItem></ToggleGroup>} />
            <SettingRow label="Reminders" description="A notice at 9:00 for what is due" control={<Switch aria-label="Reminders" checked={reminders} onCheckedChange={setReminders} animated={animated} />} />
            <SettingRow label="Advanced" onClick={() => {}} />
          </Column>
        </div>
      </Row>
    </Section>
  )
}

function SidebarControls({ animated }: { animated: boolean }) {
  return (
    <Section id="sidebar-controls" title="SidebarRow, SidebarAccount and DrawerButton" note="Use SidebarRow for content and actions in the sidebar’s header or footer, and SidebarAccount for the account: one button across the row, which opens its menu, with its own actions beside it. DrawerButton opens the same navigation on narrower screens.">
      <Row label="sidebar controls">
        <div className="w-64">
          <Column gap="xs">
            {/* The rows of a sidebar's head and foot on the sidebar's own surface, whose inks they take. */}
            <div className="rounded-lg bg-sidebar-paper p-2">
              <Column gap="xs">
                <SidebarRow end={<Button variant="ghost" size="xs" aria-label="Close every thread"><Icon name="close" /></Button>}>Threads</SidebarRow>
                <AccountMenu name="Giulia Conti" handle="giulia" email="giulia.conti@example.com" animated={animated} />
              </Column>
            </div>
            <Toolbar aria-label="Bar of a narrow frame">
              <AppShellContext.Provider value={{ sidebar: 'drawer', inspector: 'drawer' }}>
                <DrawerButton onOpen={() => {}} animated={animated} />
              </AppShellContext.Provider>
              <ToolbarBrand name="Tasks" page="Today" />
            </Toolbar>
          </Column>
        </div>
      </Row>
    </Section>
  )
}


/** The tasks of the sample of a row with a control. */
const PANE_TASKS = [
  { id: 'terms', title: 'Read the terms of the new contract', facts: [{ text: '@home', color: COLORS[3] }, { text: 'Electricity contract' }, { text: 'Today', tone: 'accent' as const }, { text: '1/3', numeric: true }, { text: 'P1', tone: 'strong' as const }] },
  { id: 'quote', title: 'Ask the carpenter for a quote', facts: [{ text: 'Kitchen renovation' }, { text: 'Today', tone: 'accent' as const }] },
  { id: 'pass', title: 'Renew the transit pass', facts: [{ text: 'Fri 20 Nov' }, { text: 'P2', tone: 'strong' as const }] },
]

/**
 * The parts that let the example apps go to no class at all: a row of a list with one control beside its button
 * (`ItemRow control`, with its `facts`), two panes in the content (`ContentSplit`), a long list as tall as its region
 * (`VirtualList fill`) and a sheet of a named width (`SheetContent width`). Each sample is written as an app writes it;
 * the boxes around them are the gallery's, to give a pane a height and a width.
 */
function useSampleTaskRows(animated: boolean, highlight: boolean, onChoose?: () => void) {
  const [chosen, setChosen] = React.useState<string | null>('terms')
  const [ticked, setTicked] = React.useState<readonly string[]>([])
  const task = PANE_TASKS.find((t) => t.id === chosen)
  const rows = (
    <ItemList aria-label="Today">
      {PANE_TASKS.map((t) => (
        <ItemRow
          key={t.id}
          title={t.title}
          facts={t.facts}
          current={chosen === t.id && highlight}
          onClick={() => {
            setChosen(t.id)
            onChoose?.()
          }}
          control={<Checkbox aria-label={`Complete «${t.title}»`} checked={ticked.includes(t.id)} onCheckedChange={(on) => setTicked((list) => (on === true ? [...list, t.id] : list.filter((id) => id !== t.id)))} animated={animated} />}
        />
      ))}
    </ItemList>
  )
  return { rows, task }
}

function ItemRows({ animated }: { animated: boolean }) {
  const { rows } = useSampleTaskRows(animated, true)
  return (
    <Section id="item-rows" title="ItemRow and ItemList" note="A row can be opened or checked off. These actions have separate tab stops, and the facts under each title wrap on narrow screens.">
      <Row label="rows with checkboxes">
        <div data-sample="item-row-control" className="w-full max-w-md">{rows}</div>
      </Row>
      <Row label="Restore a row while it leaves">
        <SwipeRowsDemo animated={animated} />
      </Row>
      <See view="layouts" id="composition-panes">See the list in a split layout</See>
    </Section>
  )
}

function CompositionPanes({ animated }: { animated: boolean }) {
  const [show, setShow] = React.useState<'aside' | 'main'>('main')
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [width, setWidth] = React.useState<SheetWidth | null>(null)
  const { rows, task } = useSampleTaskRows(animated, panes === 2, () => setShow('main'))
  return (
    <Section
      id="composition-panes"
      title="ContentSplit and SplitPane"
      note="Keep a list beside its detail. ContentSplit shows one pane when both cannot fit. SplitPane adds a divider the user can resize with a pointer or the arrow keys."
    >
      <Row label="two panes">
        <div data-sample="content-split" className="h-72 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <ContentSplit aside={<Column pad="sm">{rows}</Column>} asideLabel="Tasks" show={show} onPanesChange={setPanes}>
            <Column gap="md" pad="lg">
              {panes === 1 ? (
                <Cluster>
                  <Button variant="ghost" size="sm" onClick={() => setShow('aside')}>
                    <Icon name="back" />
                    Today
                  </Button>
                </Cluster>
              ) : null}
              <Heading size="card" level={3}>
                {task?.title ?? 'Nothing chosen'}
              </Heading>
              <Text as="p" variant="soft">
                The thing chosen, read or worked on in the room the column leaves.
              </Text>
            </Column>
          </ContentSplit>
        </div>
      </Row>
      <Row label="two panes that move">
        <div data-sample="split-pane" className="h-56 w-full max-w-3xl overflow-hidden rounded-lg border border-line">
          <SplitPane start={<Column pad="sm">{rows}</Column>} startLabel="Tasks" endLabel="Task" label="Resize the task list" defaultSize={280}>
            <Column gap="md" pad="lg">
              <Heading size="card" level={3}>
                {task?.title ?? 'Nothing chosen'}
              </Heading>
              <Text as="p" variant="soft">
                Drag the line, or press an arrow key on it; a double press puts it back.
              </Text>
            </Column>
          </SplitPane>
        </div>
      </Row>
      <Row label="a long list that fills">
        <div data-sample="virtual-fill" className="h-64 w-full max-w-md rounded-lg border border-line">
          <VirtualList aria-label="Archive" count={5000} estimateSize={50} fill pad="sm">
            {(index) => <ItemRow title={`Message ${index + 1}`} description="Put away" meta={`${(index % 28) + 1} Oct`} />}
          </VirtualList>
        </div>
      </Row>
      <Row label="sheet width">
        <Cluster>
          {(['sm', 'md', 'lg'] as const).map((w) => (
            <Button key={w} variant="outline" onClick={() => setWidth(w)}>
              Open {w}
            </Button>
          ))}
        </Cluster>
        <Sheet open={width !== null} onOpenChange={(open) => (open ? undefined : setWidth(null))}>
          <SheetContent side="right" width={width ?? 'sm'} animated={animated}>
            <SheetHeader>
              <SheetTitle>A sheet, {width ?? 'sm'}</SheetTitle>
              <SheetDescription>sm 384px, md 448px, lg 512px; under the sm width of the window, three quarters of it.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </Row>
      <See view="components" id="item-rows">See ItemRow on its own</See>
    </Section>
  )
}

/** A frame for the sample: the box's size and where the person pressed, drawn with the page's own colours (`--color-*`). */
async function sampleFrame(size: FrameSize, mark: { x: number; y: number } | null): Promise<ImageBitmap> {
  const style = getComputedStyle(document.documentElement)
  const color = (name: string) => style.getPropertyValue(name).trim() || 'CanvasText'
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(size.width * size.dpr))
  canvas.height = Math.max(1, Math.round(size.height * size.dpr))
  const context = canvas.getContext('2d')!
  context.scale(size.dpr, size.dpr)
  context.fillStyle = color('--color-paper')
  context.fillRect(0, 0, size.width, size.height)
  context.strokeStyle = color('--color-border')
  for (let x = 0; x <= size.width; x += 40) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, size.height); context.stroke() }
  for (let y = 0; y <= size.height; y += 40) { context.beginPath(); context.moveTo(0, y); context.lineTo(size.width, y); context.stroke() }
  context.fillStyle = color('--color-ink')
  context.font = `14px ${color('--font-sans')}`
  context.fillText(`${Math.round(size.width)} × ${Math.round(size.height)} px`, 12, 24)
  if (mark) {
    context.fillStyle = color('--color-accent')
    context.beginPath()
    context.arc(mark.x, mark.y, 6, 0, Math.PI * 2)
    context.fill()
  }
  return createImageBitmap(canvas)
}

/** A surface for pictures an app pushes, and the input it tells back: here a grid at the box's own size and a dot where the person presses. */
function FrameSurfaces() {
  const surface = React.useRef<FrameSurfaceHandle>(null)
  const [last, setLast] = React.useState('Nothing pressed yet')
  const draw = (size: FrameSize, mark: { x: number; y: number } | null) => { void sampleFrame(size, mark).then((frame) => surface.current?.draw(frame)) }
  return (
    <Section id="frame-surface" title="FrameSurface" note="A box that shows pictures the app pushes to it with `draw` (JPEG bytes or a bitmap) and tells the app its size, once it holds still, and what the person does on it: here the app draws a grid at the box's own size and a dot where it is pressed. `fit=contain` keeps a picture whole in the box, with the quiet ground around it.">
      <Row label="a stream the app draws">
        <div data-sample="frame-surface" className="h-56 w-full max-w-md overflow-hidden rounded-lg border border-line">
          <FrameSurface
            ref={surface}
            label="Drawing"
            onSize={(size) => draw(size, null)}
            onPointer={(event) => {
              if (event.kind !== 'down') return
              setLast(`Pressed at ${Math.round(event.x)}, ${Math.round(event.y)}`)
              const size = surface.current?.size
              if (size) draw(size, { x: event.x, y: event.y })
            }}
          />
        </div>
        <Text variant="note">{last}</Text>
      </Row>
    </Section>
  )
}

function Empties() {
  return (
    <Section id="empty" title="Empty" note="A title alone; a title, a sentence and an action; with the optional icon.">
      <Row label="variants">
        <Cell label="title">
          <Empty title="Nothing for today" className="w-72 rounded-lg border border-line p-6" />
        </Cell>
        <Cell label="sentence and action">
          <Empty title="Nothing here yet" description="Items you move to this folder appear here." action={<Button variant="outline">New item</Button>} className="w-72 rounded-lg border border-line p-6" />
        </Cell>
        <Cell label="icon">
          <Empty icon={<Inbox />} title="No new messages" description="You have read everything." className="w-72 rounded-lg border border-line p-6" data-sample="empty-icon" />
        </Cell>
      </Row>
    </Section>
  )
}

const CHAT_SUGGESTIONS = [
  { id: 'sum', label: 'Summarise the open tasks' },
  { id: 'late', label: 'What is late this week?' },
  { id: 'plan', label: 'Plan tomorrow in three steps', icon: 'tasks' as const },
]

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

const FIRST_TURNS: ChatMessage[] = [
  { id: 'm1', from: 'user', text: 'Which invoices are still open?' },
  {
    id: 'm2',
    from: 'assistant',
    time: '10:42',
    reasoning: 'I look for invoices that were sent and have no payment against them.',
    reasoningSeconds: 3,
    tools: [{ id: 't1', name: 'Search invoices', summary: '2 results', input: '{ "paid": false }', output: '[{ "number": 104 }, { "number": 107 }]' }],
    text: 'Two invoices are open:\n\n- **104**, Acme, due on Friday\n- **107**, Globex, due next week',
  },
  { id: 'm3', from: 'user', text: 'Send a reminder for 104.' },
  { id: 'm4', from: 'assistant', text: '', tools: [{ id: 't2', name: 'Send the email', status: 'error', summary: 'no connection' }], error: 'The reminder was not sent' },
]

/** `Chat` wired to a model that is a timer: the app holds the messages and adds to them. */
function WholeChat() {
  const [messages, setMessages] = React.useState(FIRST_TURNS)
  const [busy, setBusy] = React.useState(false)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const answer = (after: ChatMessage[], about: string) => {
    const id = `a${Date.now()}`
    setMessages([...after, { id, from: 'assistant', text: '', reasoning: 'Reading the request…' }])
    setBusy(true)
    const patch = (part: Partial<ChatMessage>) => setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...part } : m)))
    timers.current = [
      setTimeout(() => patch({ reasoning: 'Reading the request. It is a sample, so I answer with its own words.', reasoningSeconds: 1, text: 'You asked:' }), 900),
      setTimeout(() => {
        patch({ text: `You asked: «${about}». This answer is a sample: the app writes the real one.`, time: 'now' })
        setBusy(false)
      }, 1800),
    ]
  }
  return (
    <Chat
      label="Chat about the invoices"
      messages={messages}
      busy={busy}
      onSend={(text) => answer([...messages, { id: `u${Date.now()}`, from: 'user', text }], text)}
      onStop={() => {
        timers.current.forEach(clearTimeout)
        setBusy(false)
      }}
      onRetry={(message) => answer(messages.filter((m) => m.id !== message.id), 'the same again')}
      onVote={(message, vote) => setMessages((all) => all.map((m) => (m.id === message.id ? { ...m, vote } : m)))}
      suggestions={[{ id: 's1', label: 'What is due this week?' }, { id: 's2', label: 'Draft a reminder' }]}
      placeholder="Ask about the invoices"
    />
  )
}

/** What the sample capture box recognizes while it is written: a day (the accent), a time and a person. The app's own reading does this. */
const CAPTURE_PIECES: { pattern: RegExp; color?: string }[] = [
  { pattern: /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi },
  { pattern: /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/gi, color: 'amber' },
  { pattern: /@\w+/g, color: 'teal' },
]

function captureMarks(text: string): PromptInputMark[] {
  return CAPTURE_PIECES.flatMap(({ pattern, color }) =>
    [...text.matchAll(pattern)].map((found) => {
      const start = found.index ?? 0
      return { start, end: start + found[0].length, color }
    }),
  )
}

/** `PromptInput` written as lines, one thing a line: Enter makes a new line, Ctrl+Enter adds them, and what is recognized is coloured under the words. */
function CapturePrompt() {
  const [draft, setDraft] = React.useState('Call @maya tomorrow at 10am\nBook the room for Friday')
  const [added, setAdded] = React.useState<string[]>([])
  const keys = React.useId()
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <PromptInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={(text) => setAdded(text.split('\n').filter((line) => line.trim() !== ''))}
        enter="newline"
        marks={captureMarks(draft)}
        label="Capture"
        describedBy={keys}
        sendLabel="Add"
        placeholder="One thing a line"
      />
      <Text id={keys} variant="caption">
        Enter starts a new line; Ctrl+Enter (Cmd+Enter on a Mac) adds the lines.{added.length > 0 ? ` Added: ${added.join('; ')}.` : ''}
      </Text>
    </div>
  )
}

function ChatParts() {
  const [turns, setTurns] = React.useState<Turn[]>([
    { id: 1, from: 'user', text: 'What is late this week?' },
    { id: 2, from: 'assistant', text: 'Two tasks are past their date:\n\n- **Send the invoice** to Acme, due Monday\n- **Book the room** for the review, due yesterday\n\nThe rest of the week is on time.' },
  ])
  const [draft, setDraft] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [vote, setVote] = React.useState<'up' | 'down' | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const send = (text: string) => {
    setTurns((all) => [...all, { id: Date.now(), from: 'user', text }])
    setBusy(true)
    timer.current = setTimeout(() => {
      setTurns((all) => [...all, { id: Date.now(), from: 'assistant', text: `You asked: «${text}». This answer is a sample: the app writes the real one.` }])
      setBusy(false)
    }, 1500)
  }
  const stop = () => {
    clearTimeout(timer.current)
    setBusy(false)
  }
  return (
    <Section id="chat" title="Chat, Conversation, Message, PromptInput, Suggestions, Reasoning, ToolCall" note="A chat with an assistant: Chat is the whole of it, drawn from the messages the app holds; under it are its parts, for an app that needs another arrangement. The thread follows the latest message while the reader is at its end, and shows a button back to it when the reader goes up. What the user wrote is a quiet block at the end of the row; an answer is plain text on the page, with Markdown, and under it quiet actions that never change place. The field grows with the text up to eight lines; Enter sends and Shift+Enter makes a new line; its one button sends and, while an answer is written, stops it in the same place (R14). A field written as lines makes a new line with Enter and sends with Ctrl+Enter, and colours the pieces the app recognized under the words as they are written. Suggestions are quiet chips that fill the field. A reasoning and a tool's call stay behind a row each. Nothing loops: no typing dots, no shimmer, no spinner.">
      <Row label="a conversation">
        <div className="flex h-96 w-full max-w-2xl flex-col gap-3">
          <Conversation label="Chat with the assistant" busy={busy}>
            {turns.map((turn, index) =>
              turn.from === 'user' ? (
                <Message key={turn.id} from="user">
                  {turn.text}
                </Message>
              ) : (
                <Message key={turn.id} from="assistant" time="10:42" copyText={turn.text} onRetry={() => {}} vote={index === 1 ? vote : undefined} onVote={index === 1 ? setVote : undefined}>
                  {index === 1 ? (
                    <>
                      <Reasoning seconds={4}>The user asks for what is late. I compare each due date with today and keep the ones before it.</Reasoning>
                      <ToolCall name="Search tasks" summary="2 results" input={'{ "due": "before:today", "done": false }'} output={'[{ "title": "Send the invoice" }, { "title": "Book the room" }]'} />
                      <MarkdownBlocks text={turn.text} />
                    </>
                  ) : (
                    turn.text
                  )}
                </Message>
              ),
            )}
            {busy ? <Reasoning busy>Reading the request…</Reasoning> : null}
          </Conversation>
          <Suggestions items={CHAT_SUGGESTIONS} onSelect={(item) => setDraft(item.label)} />
          <PromptInput
            value={draft}
            onValueChange={setDraft}
            onSubmit={send}
            busy={busy}
            onStop={stop}
            placeholder="Ask about your tasks"
            maxLength={2000}
            tools={
              <Tooltip label="Attach a file">
                <Button variant="ghost" size="icon-sm" aria-label="Attach a file">
                  <Icon name="attach" />
                </Button>
              </Tooltip>
            }
          />
        </div>
      </Row>
      <Row label="PromptInput written as lines, with marks">
        <CapturePrompt />
      </Row>
      <Row label="Chat: the whole of it, from data">
        <div className="flex h-96 w-full max-w-2xl flex-col">
          <WholeChat />
        </div>
      </Row>
      <Row label="a tool's call, its four states">
        <div className="flex w-full max-w-xl flex-col gap-1">
          <ToolCall name="Read the calendar" status="pending" />
          <ToolCall name="Search the web" status="running" summary="sigrid design tokens" />
          <ToolCall name="Read file" status="success" summary="src/app.ts" input="src/app.ts" output={'export function App() {\n  return null\n}'} />
          <ToolCall name="Send the email" status="error" summary="no connection" output="The server did not answer in 30 s." />
        </div>
      </Row>
    </Section>
  )
}

type Request = { id: string; who: string; what: string; when: string }
const REQUESTS: Request[] = [
  { id: 'r1', who: 'Ada Lovelace', what: 'Access to the billing project', when: 'Asked today' },
  { id: 'r2', who: 'Grace Hopper', what: 'A seat in the design tool', when: 'Asked yesterday' },
  { id: 'r3', who: 'Alan Turing', what: 'Two days of leave next week', when: 'Asked on Monday' },
]

function Deck({ animated }: { animated: boolean }) {
  const [left, setLeft] = React.useState(REQUESTS)
  const [last, setLast] = React.useState('')
  const [layout, setLayout] = React.useState<SwipeDeckLayout>('stack')
  return (
    <Section id="swipe-deck" title="SwipeDeck" note="A pile decided one card at a time, each to one of two sides. In stack layout (default), up to two upcoming cards peek cleanly below the top card and rise live as you drag; flat keeps them flush. Drag the card past the mark (or flick it), press the left or right arrow with the card in focus, or press one of the two fixed buttons below.">
      <Row label="requests to review">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <div>
            <ToggleGroup aria-label="Deck layout" value={layout} onValueChange={(next) => (next === 'stack' || next === 'flat') && setLayout(next)} animated={animated}>
              <ToggleGroupItem value="stack">Stack</ToggleGroupItem>
              <ToggleGroupItem value="flat">Flat</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <SwipeDeck
            label="Requests to review"
            items={left}
            layout={layout}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => `${item.who}: ${item.what}`}
            leftLabel="Refuse"
            rightLabel="Approve"
            leftIcon="close"
            rightIcon="check"
            onSwipe={(item, direction) => {
              setLeft((all) => all.filter((other) => other.id !== item.id))
              setLast(`${item.who}: ${direction === 'left' ? 'refused' : 'approved'}`)
            }}
            empty={<Empty title="All reviewed" action={<Button variant="outline" onClick={() => setLeft(REQUESTS)}>Start again</Button>} />}
          >
            {(item) => (
              <>
                <Text variant="note">{item.when}</Text>
                <Heading level={3}>{item.who}</Heading>
                <Text as="p">{item.what}</Text>
              </>
            )}
          </SwipeDeck>
          <Text variant="note">{last || 'Nothing decided yet.'}</Text>
        </div>
      </Row>
    </Section>
  )
}

const INVITES = [
  { id: 'inv-1', badge: 'Hosting', title: 'Design review dinner', when: 'Thu, 19:30', where: 'Studio courtyard', people: 'Ada, Grace, Alan' },
  { id: 'inv-2', badge: 'Invited', title: 'Release retrospective', when: 'Fri, 15:00', where: 'Room 4B · Hybrid', people: 'Linus, Margaret' },
  { id: 'inv-3', badge: 'Going', title: 'Saturday coffee walk', when: 'Sat, 10:00', where: 'Central park gate', people: 'Barbara, Edsger' },
  { id: 'inv-4', badge: 'Optional', title: 'Architecture office hours', when: 'Mon, 11:00', where: 'Main hall', people: 'Donald, Ken' },
]

function CardCarousels({ animated }: { animated: boolean }) {
  const [fanIndex, setFanIndex] = React.useState(0)
  return (
    <Section
      id="card-carousel"
      title="CardCarousel"
      note="A horizontal deck browsed one card at a time without removing cards: fan (default) shows previous and next cards peeking tilted on either side; stack layers up to two upcoming cards behind the front card. Drag, click a peeking card, use Left/Right/Home/End keys, or use the fixed buttons below. No autoplay loop, no blur, no gradients."
    >
      <Row label="fan layout (default): neighbour cards peek tilted at either side">
        <div className="w-full max-w-xl">
          <CardCarousel
            aria-label="Upcoming invites"
            items={INVITES}
            index={fanIndex}
            onIndexChange={setFanIndex}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
          >
            {(item) => (
              <>
                <Cluster justify="between" gap="sm">
                  <Badge variant="secondary">{item.badge}</Badge>
                  <Text variant="note">{item.when}</Text>
                </Cluster>
                <Heading level={3}>{item.title}</Heading>
                <Text as="p">{item.where}</Text>
                <Text variant="note">{item.people}</Text>
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
      <Row label="stack layout: layered deck with non-looping edges">
        <div className="w-full max-w-md">
          <CardCarousel
            aria-label="Site snapshots"
            items={PICTURES}
            layout="stack"
            loop={false}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => item.alt}
          >
            {(item) => (
              <>
                <img src={item.src} alt={item.alt} draggable={false} className="aspect-video w-full rounded-md object-cover" />
                <Heading level={3}>{item.alt}</Heading>
                {item.caption ? <Text variant="note">{item.caption}</Text> : null}
              </>
            )}
          </CardCarousel>
        </div>
      </Row>
    </Section>
  )
}

function Confirms({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [send, setSend] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState('Nothing done yet.')
  return (
    <Section id="confirm" title="ConfirmDialog" note="The question before an action that cannot be taken back, the same in every app: what will happen as the title, what is lost under it, Cancel (which has the focus, so Enter out of habit loses nothing) and the one button that does it, named by its verb. Red when it destroys something, the solid button otherwise; while the app does it the button waits and the window stays. Only for what cannot be undone: what can is done at once and offers Undo in a notice.">
      <Row label="it destroys">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Delete the project…
        </Button>
        <ConfirmDialog open={open} onOpenChange={setOpen} animated={animated} title="Delete «Budget 2026»?" description="Its 14 tasks are deleted too. This cannot be undone." confirmLabel="Delete the project" onConfirm={() => { setOpen(false); setDone('The project was deleted.') }} />
      </Row>
      <Row label="it cannot be recalled">
        <Button variant="outline" onClick={() => setSend(true)}>
          Send to everyone…
        </Button>
        <ConfirmDialog
          open={send}
          onOpenChange={setSend}
          animated={animated}
          destructive={false}
          busy={busy}
          title="Send to 240 people?"
          description="Once sent, the message cannot be taken back."
          confirmLabel="Send"
          onConfirm={() => {
            setBusy(true)
            setTimeout(() => { setBusy(false); setSend(false); setDone('The message was sent.') }, 1200)
          }}
        />
        <Text variant="note">{done}</Text>
      </Row>
    </Section>
  )
}

const SETUP_STEPS = [
  { id: 'who', label: 'You', title: 'What should we call you?', description: 'The name your team sees.' },
  { id: 'what', label: 'Goal', title: 'What brings you here?' },
  { id: 'check', label: 'Check', title: 'Check and start' },
]

const PERMISSION_SCOPES = [
  { id: 'once', label: 'This analysis' },
  { id: 'always', label: 'Always for the project' },
]

function Permissions() {
  const [busy, setBusy] = React.useState<'allow' | 'deny' | null>(null)
  const [decision, setDecision] = React.useState<{ allowed: boolean; text: string } | null>(null)
  const answer = (allowed: boolean) => (scope: string | undefined) => {
    setBusy(allowed ? 'allow' : 'deny')
    setTimeout(() => {
      setBusy(null)
      setDecision({ allowed, text: `${allowed ? 'Allowed' : 'Denied'} ${scope === 'always' ? 'always for the project' : 'for this analysis'}` })
    }, 700)
  }
  return (
    <Section id="permission-request" title="PermissionRequest" note="A request for one right, waiting for the person's answer: who asks and what, on what, why, exactly what would happen, how long the answer holds, and the two answers. One card for one request, so several can wait one under the other. Allow is outline and Deny is ghost, never solid: a request is not the screen's primary action (R3). How long the answer holds is one choice that goes with either answer: allow always, or deny always. A request that needs care says why in a warning note. Once answered the card is one line, with Change when the app can take the answer back. It has no keys of its own.">
      <Row label="a tool asks to reach hosts outside">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PermissionRequest
            title="npm wants to reach 2 hosts"
            target="Project Daodan"
            reason="The install step downloads two packages from outside the registries."
            caution={{ title: 'One host is in your local network.', text: 'Allowing it opens your network to the container.' }}
            items={[
              { id: 'a', label: 'downloads.example.com:443', code: true, facts: [{ name: 'Address', value: '203.0.113.20' }, { name: 'Declared in', value: 'package.json', code: true }] },
              { id: 'b', label: 'nas.local:8080', code: true, facts: [{ name: 'Address', value: '192.168.1.14' }, { name: 'Declared in', value: 'no file of the project' }] },
            ]}
            note="The connection waits for your answer, which holds for every host above."
            scopes={PERMISSION_SCOPES}
            busy={busy}
            decision={decision}
            onAllow={answer(true)}
            onDeny={answer(false)}
            onChange={() => setDecision(null)}
          />
        </div>
      </Row>
      <Row label="the shortest request, and the two answers once given">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PermissionRequest title="The assistant wants to run the tests" icon="terminal" onAllow={() => {}} onDeny={() => {}} />
          <PermissionRequest title="pip wants to reach 1 host" decision={{ allowed: true, text: 'Allowed for this analysis' }} onAllow={() => {}} onDeny={() => {}} onChange={() => {}} />
          <PermissionRequest title="cargo wants to reach 3 hosts" decision={{ allowed: false, text: 'Denied always for the project' }} onAllow={() => {}} onDeny={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

const REVENUE = [
  { month: 'Gen', recorded: 8200, planned: 9800 },
  { month: 'Feb', recorded: 10840, planned: 11000 },
  { month: 'Mar', recorded: 10150, planned: 11800 },
  { month: 'Apr', recorded: 13420, planned: 12500 },
  { month: 'Mag', recorded: 13870, planned: 13200 },
  { month: 'Giu', recorded: 16000, planned: 14600 },
]
const BOOKINGS = [
  { month: 'Gen', revenue: 8200, costs: 5100, occupancy: 41 },
  { month: 'Feb', revenue: 10840, costs: 5600, occupancy: 52 },
  { month: 'Mar', revenue: 10150, costs: 5900, occupancy: 49 },
  { month: 'Apr', revenue: 13420, costs: 6400, occupancy: 66 },
  { month: 'Mag', revenue: 13870, costs: 6800, occupancy: 71 },
  { month: 'Giu', revenue: 16000, costs: 7300, occupancy: 84 },
]
const PERCENT = (value: number) => `${value}%`
const CHANNELS = [
  { name: 'Vendite dirette', value: 8400 },
  { name: 'Abbonamenti', value: 5200 },
  { name: 'Partner', value: 2400 },
]
const COMPLETION = [{ name: 'Vendite', value: 80 }, { name: 'Assistenza', value: 58 }]
const EURO = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format
const EURO_PRECISE = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format

function StatisticalCharts() {
  return (
    <Section id="statistical-charts" title="Statistical charts" note="Compare series, mark a target and show how the total breaks down.">
      <WordsProvider locale="it-IT">
        <div className="grid w-full min-w-0 gap-4 min-[920px]:grid-cols-2">
          <div className="min-w-0 p-4 min-[920px]:col-span-2">
            <Column gap="md">
              <Heading size="section">Ricavi mensili</Heading>
              <LineChart aria-label="Ricavi mensili" data={REVENUE} xKey="month" height={264} formatAxis={EURO} formatValue={EURO_PRECISE}
                series={[{ key: 'recorded', label: 'Ricavi effettivi' }, { key: 'planned', label: 'Previsione', dashed: true }]}
                referenceLines={[{ value: 16000, label: 'Obiettivo del semestre' }]} />
            </Column>
          </div>
          <div className="min-w-0 p-4 min-[920px]:col-span-2">
            <Column gap="md">
              <Heading size="section">Ricavi, costi e occupazione</Heading>
              <ComboChart aria-label="Ricavi, costi e occupazione" data={BOOKINGS} xKey="month" height={264} formatAxis={EURO} formatEndAxis={PERCENT}
                formatValue={(value, key) => key === 'occupancy' ? PERCENT(value) : EURO_PRECISE(value)}
                series={[{ key: 'revenue', label: 'Ricavi' }, { key: 'costs', label: 'Costi' }, { key: 'occupancy', label: 'Occupazione', as: 'line', axis: 'end' }]}
                referenceBands={[{ from: 'Mag', to: 'Giu', label: 'Alta stagione', along: 'category' }]}
                referenceLines={[{ value: 60, label: 'Soglia di occupazione', axis: 'end' }]} />
            </Column>
          </div>
          <div className="min-w-0 p-4">
            <Column gap="md">
              <Heading size="section">Ricavi per canale</Heading>
              <BarChart aria-label="Ricavi per canale" data={CHANNELS} xKey="name" horizontal formatAxis={EURO} formatValue={EURO_PRECISE}
                series={[{ key: 'value', label: 'Ricavi' }]} height={212} />
            </Column>
          </div>
          <div className="min-w-0 p-4">
            <Column gap="md">
              <Heading size="section">Ripartizione di giugno</Heading>
              <PieChart aria-label="Ripartizione di giugno" data={CHANNELS} centerValue={EURO(16000)} centerLabel="Ricavi totali" formatValue={EURO_PRECISE} height={212} />
            </Column>
          </div>
          <div className="min-w-0 p-4">
            <Column gap="md">
              <Heading size="section">Avanzamento</Heading>
              <RadialGauge aria-label="Avanzamento" data={COMPLETION} centerValue="80%" centerLabel="Vendite" formatValue={(value) => `${value}%`} height={212} />
            </Column>
          </div>
        </div>
      </WordsProvider>
    </Section>
  )
}

const LANGUAGES = [
  { id: 'ts', label: 'TypeScript', value: 412 },
  { id: 'py', label: 'Python', value: 268 },
  { id: 'rs', label: 'Rust', value: 143 },
  { id: 'md', label: 'Markdown', value: 96 },
  { id: 'json', label: 'JSON', value: 71 },
  { id: 'css', label: 'CSS', value: 38 },
  { id: 'yaml', label: 'YAML', value: 22 },
  { id: 'sh', label: 'Shell', value: 9 },
  { id: 'toml', label: 'TOML', value: 6 },
  { id: 'sql', label: 'SQL', value: 4 },
]

const REPO_FILES = [
  ['viewer/app/model.ts', 604, 'TypeScript'], ['viewer/app/premap-screen.tsx', 260, 'TypeScript'], ['viewer/app/premap.ts', 233, 'TypeScript'], ['viewer/app/plan.ts', 230, 'TypeScript'],
  ['viewer/app/main.tsx', 187, 'TypeScript'], ['viewer/app/commands.ts', 185, 'TypeScript'], ['viewer/app/graph-screen.tsx', 183, 'TypeScript'], ['viewer/app/project-screen.tsx', 177, 'TypeScript'],
  ['viewer/pipeline/data.ts', 183, 'TypeScript'], ['viewer/pipeline/tree.ts', 104, 'TypeScript'], ['viewer/pipeline/main.tsx', 81, 'TypeScript'], ['viewer/index.html', 24, 'HTML'],
  ['daodan/scan/files.py', 412, 'Python'], ['daodan/scan/read.py', 388, 'Python'], ['daodan/scan/stack.py', 301, 'Python'], ['daodan/graph/assemble.py', 520, 'Python'],
  ['daodan/graph/calls.py', 344, 'Python'], ['daodan/graph/entries.py', 190, 'Python'], ['daodan/server.py', 260, 'Python'], ['daodan/cli.py', 140, 'Python'],
  ['apps/desktop/src-tauri/src/main.rs', 310, 'Rust'], ['apps/desktop/src-tauri/src/window.rs', 150, 'Rust'], ['apps/desktop/src-tauri/tauri.conf.json', 60, 'JSON'],
  ['tests/test_scan.py', 280, 'Python'], ['tests/test_graph.py', 240, 'Python'], ['docs/pipeline.md', 180, 'Markdown'], ['docs/setup.md', 90, 'Markdown'],
  ['README.md', 120, 'Markdown'], ['pyproject.toml', 48, 'TOML'], ['LICENSE', 21, 'Text'],
].map(([path, size, kind]) => ({ path: path as string, size: size as number, kind: kind as string }))

function Treemaps() {
  const [chosen, setChosen] = React.useState<string | null>('py')
  const [file, setFile] = React.useState<string | null>('viewer/app/model.ts')
  const [scanned, setScanned] = React.useState(0)
  const languages = React.useMemo(() => LANGUAGES.map((item, at) => ({ ...item, value: item.value + scanned * (at % 3 === 1 ? 140 : at % 3 === 2 ? 60 : 10) })), [scanned])
  const files = (value: number) => `${value} files`
  return (
    <Section id="treemap" title="Treemap" note="A whole and the weight of its parts: each part is a tile whose area is its share. For many parts of very different weight, where a pie has too many slices. The colours are Sigrid's: each part takes one of the eighteen tints, on the quiet steps of its scale in the page's scheme and tone, so no tile is a saturated block and all weigh the same to the eye. A tile too small for its name shows none: every part is in the legend and in a tooltip. The parts beyond maxItems are one neutral tile, Other. With onSelect a tile is a button. Nothing moves.">
      <Row label="the files of a repository by language: a tile is a button">
        <div className="w-full max-w-2xl">
          <Treemap aria-label="Files by language" items={languages} formatValue={files} selected={chosen} onSelect={setChosen} />
          <div className="pt-3">
            <Button variant="outline" size="sm" onClick={() => setScanned((n) => (n + 1) % 4)}>
              Scan on (the parts change, the tiles move)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="in a narrow place, the smallest parts together">
        <div className="w-72">
          <Treemap aria-label="Files by language, narrow" items={LANGUAGES} formatValue={files} maxItems={5} height={200} />
        </div>
      </Row>
      <Row label="FileMap: the files of a repository, in the frames of their folders and the tints of their kinds">
        <div className="w-full max-w-3xl">
          <FileMap aria-label="Repository" files={REPO_FILES} formatValue={(lines) => `${lines} lines`} selected={file} onSelect={setFile} />
        </div>
      </Row>
      <Row label="no data">
        <div className="w-72">
          <Treemap aria-label="Nothing" items={[]} height={120} />
        </div>
      </Row>
    </Section>
  )
}

/** Deterministic daily activity for the showcase heatmap so screenshots and tests stay repeatable. */
function sampleHeatmapYear(year: number): HeatmapDay[] {
  const days: HeatmapDay[] = []
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year, 11, 31)
  const total = Math.round((end - start) / 86_400_000) + 1
  for (let i = 0; i < total; i++) {
    const d = new Date(start + i * 86_400_000)
    const dow = d.getUTCDay()
    const seed = (i * 37 + year * 13 + (dow === 0 || dow === 6 ? 11 : 0)) % 29
    const value = seed < 11 ? 0 : seed < 18 ? 1 + (seed % 3) : seed < 24 ? 4 + (seed % 5) : 9 + (seed % 7)
    if (value === 0) continue
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
    days.push({ date: iso, value })
  }
  return days
}

const HEATMAP_2026 = sampleHeatmapYear(2026)
const HEATMAP_2025 = sampleHeatmapYear(2025)

function Heatmaps() {
  const [year, setYear] = React.useState<'2026' | '2025'>('2026')
  const [chosen, setChosen] = React.useState<string | null>('2026-03-18')
  const data = year === '2026' ? HEATMAP_2026 : HEATMAP_2025
  const commits = (value: number) => (value === 0 ? 'No commits' : value === 1 ? '1 commit' : `${value} commits`)

  return (
    <Section
      id="heatmap"
      title="Heatmap"
      note="A calendar heatmap: daily activity laid out in columns of weeks across a year or a custom range. By default the five intensity steps follow the active theme's accent over any surface; with hue they take four perceptually even steps of Sigrid's twelve-step hueScale in light and dark. Keyboard focus enters once (roving tabIndex) and moves with the arrow keys, Home, End, PageUp and PageDown; Escape dismisses the raised tooltip."
    >
      <Row label="full year, active theme accent, selectable days">
        <div className="w-full max-w-4xl">
          <div className="pb-3">
            <ToggleGroup
              aria-label="Year"
              value={year}
              onValueChange={(next) => {
                if (next === '2026' || next === '2025') {
                  setYear(next)
                  setChosen(`${next}-03-18`)
                }
              }}
            >
              <ToggleGroupItem value="2026">2026</ToggleGroupItem>
              <ToggleGroupItem value="2025">2025</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <Heatmap
            aria-label={`Commits in ${year}`}
            data={data}
            year={Number(year)}
            locale="en-US"
            formatValue={commits}
            selected={chosen}
            onSelect={(date) => setChosen((prev) => (prev === date ? null : date))}
          />
        </div>
      </Row>
      <Row label="custom range, Monday start, named hue (emerald)">
        <div className="w-full max-w-2xl">
          <Heatmap
            aria-label="Focus minutes, first half of 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-06-30"
            weekStart={1}
            hue="emerald"
            locale="en-US"
            formatValue={(v) => (v === 0 ? 'No focus time' : `${v * 15} min`)}
          />
        </div>
      </Row>
      <Row label="inline footer readout without floating tooltip (showTooltip={false})">
        <div className="w-full max-w-xl">
          <Heatmap
            aria-label="Deploys, Q1 2026"
            data={HEATMAP_2026}
            from="2026-01-01"
            to="2026-03-31"
            hue="blue"
            locale="en-US"
            showTooltip={false}
            formatValue={(v) => (v === 0 ? 'No deploys' : v === 1 ? '1 deploy' : `${v} deploys`)}
          />
        </div>
      </Row>
    </Section>
  )
}

const STEERING_PLAN: SteeringStep[] = [
  { id: 'list', label: 'List the files', status: 'done', meta: '4 s' },
  { id: 'read', label: 'Read the code', status: 'running', meta: '212 of 640', progress: 33, notes: [{ id: 'n0', text: 'Leave the generated folders out.' }] },
  { id: 'link', label: 'Link the calls' },
  { id: 'report', label: 'Write the report' },
]

/** `AgentSteering` wired to a run that is a button: «Next step» stands for the agent starting its next step. */
function Steering({ animated }: { animated: boolean }) {
  const [steps, setSteps] = React.useState(STEERING_PLAN)
  const [queue, setQueue] = React.useState<SteeringNote[]>([{ id: 'n1', text: 'Count the tests apart from the code.' }])
  const [paused, setPaused] = React.useState(false)
  const at = steps.findIndex((step) => step.status === 'running')
  const note = (text: string): SteeringNote => ({ id: `n${Date.now()}`, text })
  const give = (index: number, notes: readonly SteeringNote[]) =>
    setSteps((all) => all.map((step, i) => (i === index ? { ...step, notes: [...(step.notes ?? []), ...notes] } : step)))
  const next = () => {
    setSteps((all) => all.map((step, i) => (i === at ? { ...step, status: 'done', progress: undefined } : i === at + 1 ? { ...step, status: 'running', notes: [...(step.notes ?? []), ...queue] } : step)))
    setQueue([])
  }
  return (
    <Section id="agent-steering" title="AgentSteering" note="An agent at work, steered while it runs. Its plan is a path of steps; a note written in the field waits for the next step (Enter, or the solid button: the one primary, R3) or is applied to the step under way at once (Ctrl+Enter, or Now). A note the agent took stays under the step that took it, so a reader sees which instruction changed which step. Pause and Resume are one button in one place; once the run has ended it and the field are off, not left out (R14). The app holds the run as data and says the time in its own words; nothing moves by itself.">
      <Row label="a run under way">
        <div className="flex w-full max-w-md flex-col gap-4">
          <AgentSteering
            title="Map the repository"
            agent="Scanner"
            elapsed="2 min 10 s"
            steps={steps}
            queue={queue}
            status={at === -1 ? 'done' : paused ? 'paused' : 'running'}
            animated={animated}
            onQueue={(text) => setQueue((all) => [...all, note(text)])}
            onInterrupt={(text, id) => {
              if (id !== undefined) setQueue((all) => all.filter((item) => item.id !== id))
              give(at, [id === undefined ? note(text) : { id, text }])
            }}
            onRemove={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
            onPause={() => setPaused(true)}
            onResume={() => setPaused(false)}
          />
          <div>
            <Button variant="outline" size="sm" disabled={at === -1} onClick={next}>
              Next step (the agent's part)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="ended: the field and the button are off, in their places">
        <div className="w-full max-w-md" data-primary-free="">
          <AgentSteering title="Map the repository" agent="Scanner" elapsed="6 min 2 s" status="done" steps={STEERING_PLAN.map((step) => ({ ...step, status: 'done' as const, progress: undefined }))} queue={[]} onQueue={() => {}} onInterrupt={() => {}} onPause={() => {}} onResume={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

function Wizards({ animated }: { animated: boolean }) {
  const [at, setAt] = React.useState(0)
  const [name, setName] = React.useState('')
  const [goal, setGoal] = React.useState('plan')
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState(false)
  return (
    <Section id="wizard" title="Wizard" note="A path of steps taken one at a time: one question on the screen, the path above it, and two buttons at its foot that never move. Back is off on the first step; the solid button says Continue until the last step and then the app's own word. A step not answered yet keeps the person there; a step already done is a button of the path, and going back loses no answer, since the answers are the app's. Enter in a field goes on. When the step changes its title takes the focus, and with motion on the step comes in from the side it was asked from.">
      <Row label="a first setup">
        <div className="w-full max-w-xl">
          {done ? (
            <Empty title={`Welcome, ${name}`} action={<Button variant="outline" onClick={() => { setDone(false); setAt(0) }}>Start again</Button>} />
          ) : (
            <Wizard
              label="Setup"
              animated={animated}
              steps={SETUP_STEPS.map((step) => (step.id === 'who' ? { ...step, canContinue: name.trim() !== '' } : step))}
              current={at}
              onCurrentChange={setAt}
              finishLabel="Start"
              busy={busy}
              onFinish={() => {
                setBusy(true)
                setTimeout(() => { setBusy(false); setDone(true) }, 900)
              }}
            >
              {(step) =>
                step.id === 'who' ? (
                  <FormField label="Name">
                    <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada" />
                  </FormField>
                ) : step.id === 'what' ? (
                  <RadioGroup aria-label="Goal" value={goal} onValueChange={setGoal}>
                    <RadioGroupItem value="plan">Plan my week</RadioGroupItem>
                    <RadioGroupItem value="team">Work with a team</RadioGroupItem>
                    <RadioGroupItem value="look">Just looking</RadioGroupItem>
                  </RadioGroup>
                ) : (
                  <DescriptionList aria-label="What you chose" items={[{ name: 'Name', value: name }, { name: 'Goal', value: goal }]} />
                )
              }
            </Wizard>
          )}
        </div>
      </Row>
    </Section>
  )
}

function AuthForms({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<AuthMode>('signUp')
  const [busy, setBusy] = React.useState(false)
  const [sentTo, setSentTo] = React.useState<string | undefined>(undefined)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [last, setLast] = React.useState('Nothing sent yet.')
  return (
    <Section id="auth-form" title="AuthForm" note="The form a person signs in or signs up with, the same in every app, in three forms: an address and a password, the same with a name, or an address alone for a link that opens the account (the form then says where to look). The accounts kept elsewhere come first, each with its logo, then «or», then the fields. One solid button. What is wrong is said under its field when the form is sent, and the focus goes to the first; a refusal of the server is a note above the fields (sign in with wrong@example.com to see one). It asks for as little as it can: the rest is asked after, in a Wizard.">
      <Row label="the three forms">
        <div className="flex w-full flex-col gap-4">
          <AuthForm
            mode={mode}
            animated={animated}
            onModeChange={(next) => { setMode(next); setSentTo(undefined); setError(undefined) }}
            busy={busy}
            error={error}
            sentTo={sentTo}
            askName
            providers={[{ id: 'acme', name: 'Acme', icon: 'key' }, { id: 'globex', name: 'Globex', icon: 'globe' }]}
            onProvider={(id) => setLast(`Went on with ${id}.`)}
            onForgot={() => setMode('link')}
            onSubmit={(values, sent) => {
              setBusy(true)
              setError(undefined)
              setTimeout(() => {
                setBusy(false)
                if (sent === 'signIn' && values.email.startsWith('wrong')) setError('That address and password do not match')
                else if (sent === 'link') setSentTo(values.email)
                else setLast(`${sent}: ${values.email}${values.name ? `, ${values.name}` : ''}`)
              }, 900)
            }}
          />
          <Text variant="note">{last}</Text>
        </div>
      </Row>
    </Section>
  )
}

function ContactForms({ animated }: { animated: boolean }) {
  const refused = React.useRef(false)
  return (
    <Section
      id="contact-form"
      title="ContactForm"
      icon="mail"
      note="Try retry@example.com to see how the form keeps your draft when sending fails."
      unframed
      example={
        <WordsProvider words={{ contact: { sent: 'Sample message accepted' } }}>
          <ContactForm
            title="Contact support"
            description="Send a sample message to try the form."
            animated={animated}
            onSubmit={async ({ email }) => {
              await new Promise<void>((resolve) => setTimeout(resolve, 600))
              if (email === 'retry@example.com' && !refused.current) {
                refused.current = true
                return false
              }
            }}
          />
        </WordsProvider>
      }
    />
  )
}

/** A picture drawn here, so the showcase needs no file: a ground, a sun and a hill, in the colours given. */
const drawn = (ground: string, sun: string, hill: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="${ground}"/><circle cx="600" cy="150" r="60" fill="${sun}"/><path d="M0 400 Q200 250 400 380 T800 340 V500 H0Z" fill="${hill}"/></svg>`)}`
// design-check-ignore-next-line color-value: the colours of a sample picture, which are content
const SAMPLE_PICTURE = drawn('#cfe3f3', '#f6d98a', '#5a856f')
// design-check-ignore-next-line color-value: the colours of three sample pictures, which are content
const PICTURES = [
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p1', src: drawn('#cfe3f3', '#f6d98a', '#7fae8b'), alt: 'A hill under a morning sun', caption: 'The site from the north, in the morning.' },
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p2', src: drawn('#f3d9c4', '#e98b5b', '#8c6f5e'), alt: 'The same hill at sunset' },
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p3', src: drawn('#2c3550', '#e8e6da', '#1d2438'), alt: 'The hill at night', caption: 'After the lights were set.' },
]

function Lightboxes({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [at, setAt] = React.useState(0)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement }>()
  const thumbnails = React.useRef(new Map<string, HTMLImageElement>())
  return (
    <Section id="lightbox" title="Lightbox" note="Open a thumbnail to follow the same picture into its larger view. The arrow keys change the picture and Escape closes the viewer.">
      <Row label="three pictures">
        <div className="flex flex-wrap gap-2">
          {PICTURES.map((picture, index) => (
            <button key={picture.id} type="button" aria-label={`Open: ${picture.alt}`} onClick={() => {
              const element = thumbnails.current.get(picture.id)
              setOrigin(element ? { imageId: picture.id, element } : undefined)
              setAt(index)
              setOpen(true)
            }} className="h-20 w-32 overflow-hidden rounded-md shadow-xs outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <img ref={(element) => { if (element) thumbnails.current.set(picture.id, element); else thumbnails.current.delete(picture.id) }} src={picture.src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
        <Lightbox open={open} onOpenChange={setOpen} animated={animated} title="Photos of the site" images={PICTURES} index={at} onIndexChange={setAt} origin={origin} />
      </Row>
    </Section>
  )
}

/** The curve and the pace, where the movements are shown: the same two choices as in Look. */
function MotionFeelSection({ animated, ease, onEase, pace, onPace }: { animated: boolean; ease: MotionEase; onEase: (ease: MotionEase) => void; pace: number; onPace: (pace: number) => void }) {
  const [far, setFar] = React.useState(false)
  return (
    <Section id="motion-feel" title="The feel: curve and pace" note="How the toolkit moves is the app's choice, once for the whole page: the curve of every movement (Fluent's own at first, one for each kind of movement, or one of the four of CSS) and the pace, a multiple of the toolkit's times (100 to 400ms). Which movements play, and the preset, are chosen in Look, under Motion. Choose here, or in Look, and try the sections below: every movement follows. Nothing moves with animations off, or where the system asks for less motion.">
      <Row label="the curve">
        <ToggleGroup aria-label="Curve of the movements" value={ease} onValueChange={(v) => isMotionEase(v) && onEase(v)} animated={animated}>
          {MOTION_EASE_NAMES.map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row label="the pace">
        <ToggleGroup aria-label="Pace" value={String(pace)} onValueChange={(v) => onPace(Number(v))} animated={animated}>
          {[['0.5', 'Twice as quick'], ['0.75', 'Quick'], ['1', 'Normal'], ['1.5', 'Slow'], ['2', 'Slower']].map(([value, label]) => (
            <ToggleGroupItem key={value} value={value!}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row label="one movement, to see it">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Button variant="outline" className="self-start" animated={animated} onClick={() => setFar(!far)}>
            Move it
          </Button>
          {/* The block crosses its track on the curve and in the time chosen (the variables the toolkit's own movements read). */}
          <div className="rounded-md bg-paper-2 p-1">
            <div data-sample="motion-block" style={{ marginInlineStart: far ? 'calc(100% - 3rem)' : '0', transition: animated ? 'margin-inline-start var(--motion-normal) var(--motion-ease-move)' : 'none' }} className="size-12 rounded-md bg-primary" />
          </div>
        </div>
      </Row>
    </Section>
  )
}

function MotionOpens({ animated }: { animated: boolean }) {
  const [busy, setBusy] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(false)
  const [place, setPlace] = React.useState('inbox')
  return (
    <Section id="motion-open" title="What opens in place" note="A row that opens, a branch, a group of the sidebar and the sidebar itself glide open and shut, and their arrow turns, after the person's own press. Opened or closed by the app (the reasoning below, with its button), the same parts change at once: nothing moves by itself. Where a browser cannot ease a height to and from its own, they only fade.">
      <Row label="a row that opens">
        <div className="flex w-full max-w-md flex-col gap-2">
          <Disclosure label="Advanced" summary="2 set" animated={animated}>
            <Text as="p">What most people do not need on most visits stays behind the row.</Text>
          </Disclosure>
          <ToolCall name="Search tasks" summary="2 results" input={'{ "done": false }'} output={'[{ "title": "Send the invoice" }]'} animated={animated} />
        </div>
      </Row>
      <Row label="opened by the app: at once">
        <div className="flex w-full max-w-md flex-col gap-2">
          <Button variant="outline" className="self-start" onClick={() => setBusy(!busy)}>
            {busy ? 'End the reasoning' : 'Start a reasoning'}
          </Button>
          <Reasoning busy={busy} seconds={3} animated={animated}>
            It opens while it is written and closes when it ends, with no movement: the app did it. Press its row and it glides.
          </Reasoning>
        </div>
      </Row>
      <Row label="a branch of a tree">
        <div className="h-64 w-full max-w-md">
          <Tree aria-label="An outline" nodes={TREE_OUTLINE} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="the sidebar: its groups, and its width">
        <div className="flex h-80 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar aria-label="A sample sidebar" collapsed={collapsed} onCollapsedChange={setCollapsed} animated={animated}>
            <SidebarGroup label="Mail" icon={<Icon name="mail" />} collapsible>
              {([['inbox', 'Inbox', 'inbox'], ['sent', 'Sent', 'send'], ['archive', 'Archive', 'archive']] as const).map(([id, name, icon]) => (
                <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />}>
                  {name}
                </NavItem>
              ))}
            </SidebarGroup>
            <SidebarGroup label="Settings" icon={<Icon name="settings" />} collapsible defaultOpen={false}>
              <NavItem icon={<Icon name="account" />}>Account</NavItem>
              <NavItem icon={<Icon name="appearance" />}>Look</NavItem>
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 items-center justify-center p-4 text-sm text-ink-mute">The button at the foot of the sidebar shrinks it to its rail; the page takes the room.</div>
        </div>
      </Row>
    </Section>
  )
}

function MotionSurfaces({ animated }: { animated: boolean }) {
  const [dialog, setDialog] = React.useState(false)
  const [sheet, setSheet] = React.useState(false)
  const [sheetSide, setSheetSide] = React.useState<'right' | 'bottom'>('right')
  const [choice, setChoice] = React.useState('week')
  const [person, setPerson] = React.useState<string | null>(null)
  const [day, setDay] = React.useState<string | null>(null)
  const [due, setDue] = React.useState<string | null>(null)
  return (
    <Section id="motion-surfaces" title="Opening and closing" note="Open and close the popover in quick succession to see it reverse direction. Use Escape, a press outside, or the close button to dismiss a surface.">
      <Row label="a window and two sheets">
        <Button variant="outline" onClick={() => setDialog(true)}>
          A window
        </Button>
        <Dialog open={dialog} onOpenChange={setDialog} title="A window" description="It fades in, and out when it closes." animated={animated} footer={<Button onClick={() => setDialog(false)}>Done</Button>} />
        <Button variant="outline" onClick={() => { setSheetSide('right'); setSheet(true) }}>
          A sheet at the side
        </Button>
        <Button variant="outline" onClick={() => { setSheetSide('bottom'); setSheet(true) }}>
          A sheet at the foot
        </Button>
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetContent side={sheetSide} animated={animated}>
            <SheetHeader>
              <SheetTitle>A sheet</SheetTitle>
              <SheetDescription>It comes from its edge and goes back to it.</SheetDescription>
            </SheetHeader>
            <Column pad="lg">
              <FormField label="Due date">
                <DateField value={due} onChange={setDue} animated={animated} />
              </FormField>
            </Column>
          </SheetContent>
        </Sheet>
      </Row>
      <Row label="a menu, a card, a hint">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">A menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" animated={animated}>
            <DropdownMenuItem>Rename</DropdownMenuItem>
            <DropdownMenuItem>Move</DropdownMenuItem>
            <DropdownMenuItem>Archive</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">A card</Button>
          </PopoverTrigger>
          <PopoverContent align="start" animated={animated}>
            <PopoverHeader>
              <PopoverTitle>A card</PopoverTitle>
              <PopoverDescription>It comes from the side of its button.</PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
        <Tooltip label="A hint, from the side it is placed on" animated={animated}>
          <Button variant="outline">A hint (rest on it)</Button>
        </Tooltip>
      </Row>
      <Row label="the lists of the fields">
        <div className="w-48">
          <Select aria-label="When" value={choice} onValueChange={setChoice} animated={animated} options={[{ value: 'day', label: 'Today' }, { value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }]} />
        </div>
        <div className="w-56">
          <Combobox aria-label="Person" options={PEOPLE} value={person} onValueChange={setPerson} placeholder="A person" animated={animated} />
        </div>
        <div className="w-56">
          <DateField value={day} onChange={setDay} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}

const SWIPE_DEMO_ITEMS = [
  { id: 'sw-1', title: 'Review Q3 design tokens', description: 'Swipe left to delete, right to archive, or click trash' },
  { id: 'sw-2', title: 'Reply to Giulia about the contract', description: 'Notice the brief pause on the empty slot before rows rise' },
  { id: 'sw-3', title: 'Pay electricity bill', description: 'Release before 80px to feel the spring-back' },
  { id: 'sw-4', title: 'Book dentist appointment', description: 'Try Undo mid-hold to cancel the exit' },
  { id: 'sw-5', title: 'Clean desktop downloads folder', description: 'Switch pause between 0 ms, 280 ms and 500 ms above' },
] as const

function SwipeRowsDemo({ animated }: { animated: boolean }) {
  const [holdMs, setHoldMs] = React.useState('280')
  type SampleRow = (typeof SWIPE_DEMO_ITEMS)[number]
  const [history, setHistory] = React.useState<{ rows: readonly SampleRow[]; removed: { item: SampleRow; index: number }[] }>({ rows: SWIPE_DEMO_ITEMS, removed: [] })
  const { rows, removed } = history

  const removeRow = (id: string) => {
    setHistory((previous) => {
      const index = previous.rows.findIndex((row) => row.id === id)
      const item = previous.rows[index]
      if (!item) return previous
      return { rows: previous.rows.filter((row) => row.id !== id), removed: [{ item, index }, ...previous.removed] }
    })
  }
  const undoRow = () => {
    setHistory((previous) => {
      const [last, ...rest] = previous.removed
      if (!last) return previous
      const restored = [...previous.rows]
      restored.splice(Math.min(last.index, restored.length), 0, last.item)
      return { rows: restored, removed: rest }
    })
  }
  const resetRows = () => setHistory({ rows: SWIPE_DEMO_ITEMS, removed: [] })

  return (
    <div className="flex min-w-0 w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup aria-label="Empty slot pause" value={holdMs} onValueChange={setHoldMs} animated={animated}>
          <ToggleGroupItem value="0">0 ms</ToggleGroupItem>
          <ToggleGroupItem value="280">280 ms</ToggleGroupItem>
          <ToggleGroupItem value="500">500 ms</ToggleGroupItem>
        </ToggleGroup>
        <Cluster gap="xs">
          <Button variant="outline" size="sm" disabled={removed.length === 0} animated={animated} onClick={undoRow}>
            Undo
          </Button>
          <Button variant="ghost" size="sm" disabled={rows.length === SWIPE_DEMO_ITEMS.length} animated={animated} onClick={resetRows}>
            Reset
          </Button>
        </Cluster>
      </div>
      <SampleCard pad="xs">
        <ItemList aria-label="Swipeable tasks" animated={animated} exitHoldMs={Number(holdMs)}>
          {rows.map((item) => (
            <ItemRow
              key={item.id}
              title={item.title}
              description={item.description}
              swipe={{
                start: { label: 'Archive', icon: 'archive', tone: 'accent', onAction: () => removeRow(item.id) },
                end: { label: 'Delete', icon: 'delete', tone: 'destructive', onAction: () => removeRow(item.id) },
              }}
              controlSide="end"
              control={
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.title}`} animated={animated} onClick={() => removeRow(item.id)}>
                  <Icon name="delete" />
                </Button>
              }
            />
          ))}
        </ItemList>
      </SampleCard>
    </div>
  )
}

function MotionChoices({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('one')
  const [view, setView] = React.useState('list')
  return (
    <Section id="motion-choices" title="Choosing and pressing" unframed note="A button goes down a little under the finger and comes back; the mark of a check is stamped, the thumb of a switch slides, the pill under a choice or a tab glides to the new one, and the panel of the tab chosen comes in from the side of its tab. The fill, the border and the text of every control ease to the state under the pointer.">
      <Row label="staged exit & swipe">
        <SwipeRowsDemo animated={animated} />
      </Row>
      <Row label="a press, a check, a switch">
        <Button animated={animated}>Press me</Button>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox animated={animated} /> Stamped when checked
        </label>
        <Switch animated={animated}>It slides</Switch>
      </Row>
      <Row label="one of a few">
        <ToggleGroup aria-label="View" value={view} onValueChange={setView} animated={animated}>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
          <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label="tabs and their panels">
        <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-full max-w-md">
          <TabsList aria-label="Sample tabs">
            <TabsTrigger value="one">First</TabsTrigger>
            <TabsTrigger value="two">Second</TabsTrigger>
            <TabsTrigger value="three">Third</TabsTrigger>
          </TabsList>
          {(['one', 'two', 'three'] as const).map((id) => (
            <TabsContent key={id} value={id}>
              <SampleCard>
                <Text as="p">The panel of the {id === 'one' ? 'first' : id === 'two' ? 'second' : 'third'} tab. It comes in from the side of the tab pressed.</Text>
              </SampleCard>
            </TabsContent>
          ))}
        </Tabs>
      </Row>
    </Section>
  )
}

function Notes() {
  const [shown, setShown] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  return (
    <Section id="note" title="Note" note="A message that stays in the page until the app removes it: information, a success, a warning or an error. One look for a failure: an error note (the circle with an X, as in a toast, a progress and a step), never an empty state. Each tone has its icon and its colour, and screen readers hear its word before the title; an error and a warning are announced when they appear (unless announce is false: a fact of the item shown), information and a success are not, and a tone that changes is announced as a new note. A title, its text, a list and the buttons that answer it, outline or ghost (R3); no close button; a long word breaks to fit. A fill, flat in the page: neither a border nor a shadow (R4).">
      <Row label="tones">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Note tone="info" title="Drawn from a sample">
            The map shows the first 500 files. Open a folder to see the rest.
          </Note>
          <Note tone="success" title="The map is up to date" />
          <Note tone="warning" title="Three links lead outside the project">
            They are drawn as dashed lines and are not followed.
          </Note>
          <Note tone="error" title="Could not reach the server" actions={<Button variant="outline">Retry</Button>}>
            The map was drawn before these files were read.
          </Note>
        </div>
      </Row>
      <Row label="list and actions">
        <div className="w-full max-w-xl">
          <Note
            tone="error"
            title="Two files were not read"
            items={['src/app.ts: the file is too large', 'src/old/main.ts: the file was removed']}
            actions={
              <>
                <Button variant="outline">Read them again</Button>
                <Button variant="ghost">Open the log</Button>
              </>
            }
          >
            The rest of the map is complete.
          </Note>
        </div>
      </Row>
      <Row label="long words">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Note tone="error" title="Could not read C:/Users/someone/AppData/Local/projects/a-very-long-folder-name-without-any-space/settings.json" actions={<Button variant="outline">Retry</Button>}>
            <Text pre>{'error: expected a value at line 3, column 14\n  "paths": ["src/**/*.ts", ,]\n                            ^'}</Text>
          </Note>
          <Note tone="warning" announce={false} title="Read only">
            It belongs to another project: a fact of the item shown, not announced at each selection.
          </Note>
        </div>
      </Row>
      <Row label="live">
        <div className="flex w-full max-w-xl flex-col items-start gap-3">
          <Button variant="outline" data-sample="note-toggle" onClick={() => setShown(!shown)}>
            {shown ? 'Remove the warning' : 'Show a warning'}
          </Button>
          {shown ? (
            <Note tone="warning" title="The map is out of date">
              Files changed since it was drawn: a screen reader hears this as it appears.
            </Note>
          ) : null}
          <Button variant="outline" data-sample="note-tone" onClick={() => setFailed(!failed)}>
            {failed ? 'Read the files again' : 'Fail the reading'}
          </Button>
          <Note
            tone={failed ? 'error' : 'info'}
            title={failed ? 'Could not read the files' : 'Reading the files'}
            actions={failed ? <Button variant="outline" onClick={() => setFailed(false)}>Retry</Button> : undefined}
          >
            {failed ? 'The same note, now an error: drawn anew, so a screen reader hears it.' : 'The map fills in as they are read.'}
          </Note>
        </div>
      </Row>
    </Section>
  )
}

function Dates({ animated }: { animated: boolean }) {
  const [day, setDay] = React.useState<string | null>('2026-11-20')
  const [reminder, setReminder] = React.useState<string | null>('2026-11-21T09:30')
  const [none, setNone] = React.useState<string | null>(null)
  const [quick, setQuick] = React.useState<string | null>(null)
  const [stay, setStay] = React.useState<DateRange | null>({ start: '2026-11-20', end: '2026-11-24' })
  // The quick choices are counted from the device's own day, once.
  const [days] = React.useState(() => dayPicks())
  const [ranges] = React.useState(() => rangePicks())
  // The inline calendar speaks the showcase's language, as the fields do: its arrows and its title in the same words.
  const words = useWords()
  const locale = useLocale() ?? 'en-US'
  return (
    <Section id="date" title="Calendar, DateField, DateTimeField and DateRangeField" note="The calendar inline (today and a chosen day), the fields closed. Quick choices set a day, or a range, with one press. A range takes two presses: the days between the two ends have the selection tint. `?open=date`, `?open=datetime` and `?open=range` open their cards.">
      <Row label="calendar">
        <DatePicker.Root inline locale={locale} startOfWeek={1} fixedWeeks defaultValue={[parseDate('2026-11-24')]} defaultFocusedValue={parseDate('2026-11-24')} translations={calendarWords(words)} className="w-fit rounded-lg bg-raised shadow-lg">
          <Calendar />
        </DatePicker.Root>
      </Row>
      <Row label="fields">
        <Cell label="DateField">
          <div className="w-64" data-open-target="date">
            <DateField value={day} onChange={setDay} animated={animated} />
          </div>
        </Cell>
        <Cell label="DateField, empty">
          <div className="w-64">
            <DateField value={none} onChange={setNone} />
          </div>
        </Cell>
        <Cell label="DateTimeField">
          <div className="w-64" data-open-target="datetime">
            <DateTimeField value={reminder} onChange={setReminder} animated={animated} />
          </div>
        </Cell>
      </Row>
      <Row label="quick choices, range">
        <Cell label="DateField, quick choices">
          <div className="w-64" data-open-target="date-picks">
            <DateField value={quick} onChange={setQuick} animated={animated} picks={days} />
          </div>
        </Cell>
        <Cell label="DateRangeField, quick choices">
          <div className="w-64" data-open-target="range">
            <DateRangeField value={stay} onChange={setStay} animated={animated} picks={ranges} />
          </div>
        </Cell>
      </Row>
    </Section>
  )
}

/** People for the recipients sample: the address is the value, the name is what a chip shows. */
const ADDRESS_BOOK: Record<string, string> = {
  'ada@example.com': 'Ada Lovelace',
  'alan@example.com': 'Alan Turing',
  'grace@example.com': 'Grace Hopper',
  'margaret@example.com': 'Margaret Hamilton',
}
const nameOf = (address: string) => ADDRESS_BOOK[address] ?? address
const notAnAddress = (value: string) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
const ADDRESS_SEPARATORS = [',', ';', ' '] as const

function OtherFields() {
  const [labels, setLabels] = React.useState(['home', 'marco', 'office'])
  const [to, setTo] = React.useState(['ada@example.com', 'alan@example.com', 'luca@example'])
  const [duration, setDuration] = React.useState<{ hours: number; minutes: number } | null>({ hours: 0, minutes: 30 })
  return (
    <Section id="fields" title="ChipsInput and DurationField" note="Labels as chips, at rest and focused. As recipients: a chip shows a person's name in place of the address, one that is not an address has the destructive chip, a comma, a semicolon or a space closes one, the chips have no dot, and a suggestion shows the name with the address after it. Hours and minutes with four shortcuts.">
      <Row label="ChipsInput">
        <Cell label="default">
          <div className="w-80">
            <label htmlFor="chips-a" className="sr-only">Sample labels</label>
            <ChipsInput id="chips-a" value={labels} onChange={setLabels} placeholder="Add a label" />
          </div>
        </Cell>
        <Cell label="focus">
          <Forced state="focus" selector='[data-part="control"]'>
            <div className="w-80">
              <label htmlFor="chips-b" className="sr-only">Sample labels, focused</label>
            <ChipsInput id="chips-b" value={labels} onChange={setLabels} placeholder="Add a label" />
            </div>
          </Forced>
        </Cell>
      </Row>
      <Row label="ChipsInput, recipients">
        <Cell label="display, invalid, separators, no dot">
          <div className="w-96 max-w-full" data-sample="recipients">
            <FormField label="Recipients" required help="Add a name or an email address.">
              <ChipsInput value={to} onChange={setTo} placeholder="Add a person" display={nameOf} invalid={notAnAddress} separators={ADDRESS_SEPARATORS} dot={false} suggestions={Object.keys(ADDRESS_BOOK)} />
            </FormField>
          </div>
        </Cell>
      </Row>
      <Row label="DurationField">
        <DurationField value={duration} onChange={setDuration} />
      </Row>
    </Section>
  )
}

// Small and full versions of the same cover, encoded in Thumbnail's accepted format.
const COVER_PREVIEW = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAgMAAAC5YVYYAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAIElEQVR42mNgYGBgEGBicGDgYGBiamJS0GTcz8D4nwEAExEC7Ga7mv4AAAAASUVORK5CYII='
const COVER_THUMBNAIL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAgMAAAAOFJJnAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAdklEQVR42pXOsQ3CQBBE0Xcrn3QhAQVYRC7DJZiAfg7KcRWURAEIEywEBA6Y6Gu0mv38nQsBxZwwOCRgD54eCZv7z1r73px6bukvRCA6LQQTY2hZhRGTa76I27FYUy2yqqIZSLHzosxirOoyYN0yUT8OZduVfwOb2RSWdiDqewAAAABJRU5ErkJggg=='

function Files() {
  const [list, setList] = React.useState(ATTACHMENTS)
  const nextId = React.useRef(0)
  const coverReady = list.some(({ id, state }) => id === 'upload-cover' && state === 'ready')
  const attach = (files: readonly File[], confirm: (ids: readonly string[]) => void) => {
    const added = files.map((file): AttachmentView<string> => {
      const id = `selected-${nextId.current++}`
      return { id, kind: 'file', title: file.name, detail: `${Math.ceil(file.size / 1024)} KB`, href: null, state: 'ready', open: null, remove: `remove-${id}` }
    })
    confirm(added.map(({ id }) => id))
    setList((current) => [...current, ...added])
  }
  return (
    <Section id="attachments" title="AttachmentsSection, AttachmentMarks and Thumbnail" note="Choose or drop several files to add them to the list. Simulate an upload error to see a blurred preview, then retry to show the full thumbnail.">
      <Row label="section">
        <div className="w-full max-w-md">
          <Button variant="outline" size="sm" onClick={() => setList((current) => [
            ...current.filter((item) => item.id !== 'upload-notes' && item.id !== 'upload-cover'),
            { id: 'upload-notes', kind: 'file', title: 'Meeting notes.pdf', detail: null, href: null, open: null, remove: 'remove-upload-notes', state: 'ready' },
            { id: 'upload-cover', kind: 'file', title: 'Cover photo.jpg', detail: null, href: null, open: null, remove: 'remove-upload-cover', state: 'failed', retry: 'retry-cover', thumbnail: true },
          ])}>Simulate upload error</Button>
          <AttachmentsSection<string>
            attachments={list}
            onAction={(a) => {
              if (a === 'retry-cover') setList((current) => current.map((item) => item.id === 'upload-cover' ? { ...item, state: 'ready', retry: null } : item))
              if (a.startsWith('remove-')) setList((l) => l.filter((x) => `remove-${x.id}` !== a))
            }}
            onAttach={(payload, confirm) => { if (payload.kind === 'files') attach(payload.files, confirm) }}
            maxFileBytes={50 * 1024 * 1024}
            thumbnails={coverReady ? { 'upload-cover': COVER_THUMBNAIL } : undefined}
            thumbnailPreviews={{ 'upload-cover': COVER_PREVIEW }}
            onNeedThumbnail={undefined}
          />
        </div>
      </Row>
      <Row label="marks">
        <Cell label="one kind">
          <AttachmentMarks kinds={['file']} count={1} />
        </Cell>
        <Cell label="several kinds">
          <AttachmentMarks kinds={['file', 'link', 'email']} count={3} />
        </Cell>
      </Row>
      <Row label="thumbnail">
        <Cell label="sheet, image">
          <Thumbnail src={PIXEL} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="sheet, waiting">
          <Thumbnail src={null} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="row, waiting">
          <Thumbnail src={null} kind="link" size="row" label="link" />
        </Cell>
      </Row>
    </Section>
  )
}

function Content() {
  return (
    <Section id="markdown" title="Markdown and label colours" note="Notes as Markdown, with a fenced block of code (mono, the language, a copy button, no colours); a title with inline Markdown; a page of reading, where a line that opens with a quotation mark hangs it into the margin; the labels' colour pairs.">
      <Row label="blocks">
        <div className="w-96">
          <MarkdownBlocks text={MARKDOWN} />
        </div>
      </Row>
      <Row label="inline">
        <p className="text-sm">
          <InlineMarkdown text="Ask **the supplier** about the `invoice`" />
        </p>
      </Row>
      <Row label="a page of reading">
        {/* Optical margin alignment: the title and the paragraph that open with a quotation mark hang it by half its width, so their edge reads straight with the lines under them. */}
        <div className="w-96 rounded-md bg-raised p-6 shadow-xs">
          <MarkdownBlocks variant="article" text={ARTICLE} />
        </div>
      </Row>
      <Row label="label colours">
        {Array.from({ length: TAG_HUES }, (_, i) => (
          <span key={i} data-tag-hue={i + 1} data-sample={`tag-${i + 1}`} className={`inline-flex h-7 items-center text-xs ${TAG_PILL} ${TAG_COLOR}`}>
            label {i + 1}
          </span>
        ))}
      </Row>
    </Section>
  )
}

const LIVE_TEXTS = ['Moved to Today', 'Task completed', 'Added to the stack', 'Label removed']

const TOAST_STACK_VARIANTS = [
  { value: 'stack-up', label: 'Up' },
  { value: 'stack-down', label: 'Down' },
  { value: 'stack-flat', label: 'Flat' },
] as const

const STACK_NOTICES: ToastItem[] = [
  { id: 'stack-archive', text: 'Project archived', undo: { label: 'Undo archive', onClick: () => {} } },
  { id: 'stack-report', text: 'Report downloaded' },
  { id: 'stack-current', text: 'Changes saved' },
]

function NoticeStackPreview({ animated }: { animated: boolean }) {
  const [variant, setVariant] = React.useState<(typeof TOAST_STACK_VARIANTS)[number]['value']>('stack-up')
  return (
    <Row label="Collapsible stack">
      <div className="w-[26rem]">
        <ToggleGroup aria-label="Stack layout" value={variant} onValueChange={(value) => {
          const option = TOAST_STACK_VARIANTS.find((item) => item.value === value)
          if (option) setVariant(option.value)
        }} animated={animated}>
          {TOAST_STACK_VARIANTS.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Toasts items={STACK_NOTICES} variant={variant} inline animated={animated} />
      </div>
    </Row>
  )
}

function Notices({ animated }: { animated: boolean }) {
  const [live, setLive] = React.useState<{ id: string; text: string; kind?: 'error' }[]>([])
  const count = React.useRef(0)
  const remove = React.useCallback((id: string) => setLive((now) => now.filter((item) => item.id !== id)), [])
  return (
    <Section id="toasts" title="Toasts" note="The column shows all notices. Choose Up, Down or Flat to preview older notices overlapped behind the newest. Hover over the stack or press its count to see all notices. In the live example, a fourth notice pushes the oldest out. Ordinary notices leave with Undo, with the close button or after six seconds. Errors stay until closed and are pushed out last.">
      <Row label="column">
        <div className="w-[26rem]">
          <Toasts items={TOASTS} inline animated={animated} />
        </div>
      </Row>
      <NoticeStackPreview animated={animated} />
      <Row label="timed">
        <div className="w-[26rem]">
          <Toasts items={[{ id: 'tt', text: 'Moved to Archive', undo: { hint: 'Z', onClick: () => {} } }]} inline durationMs={3_600_000} onDismiss={() => {}} />
        </div>
      </Row>
      <Row label="live">
        <div className="flex w-[26rem] max-w-full flex-wrap items-start gap-2">
          <Button variant="outline" data-sample="toast-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: LIVE_TEXTS[n % LIVE_TEXTS.length] as string }])
            }}>
            Show a notice
          </Button>
          <Button variant="outline" data-sample="toast-error-add" onClick={() => {
              const n = (count.current += 1)
              setLive((now) => [...now, { id: `live-${n}`, text: 'Could not save the change', kind: 'error' }])
            }}>
            Show an error
          </Button>
          <div className="min-h-44 w-full">
            <Toasts
              items={live.map((item) => (item.kind === 'error' ? item : { ...item, undo: { onClick: () => remove(item.id) } }))}
              inline
              max={3}
              durationMs={6000}
              onDismiss={remove}
              animated={animated}
            />
          </div>
        </div>
      </Row>
    </Section>
  )
}

function NonModalDialogExample() {
  const [ready, setReady] = React.useState(false)
  return (
    <Row label="Keep the page available">
      <DialogRoot modal={false}>
        <DialogTrigger asChild><Button variant="outline">Open a non-modal dialog</Button></DialogTrigger>
        <DialogContent>
          <DialogTitle>Folder information</DialogTitle>
          <Text variant="muted">Keep this open while you mark the folder ready.</Text>
          <DialogClose asChild><Button variant="outline">Done</Button></DialogClose>
        </DialogContent>
      </DialogRoot>
      <Button variant="ghost" aria-pressed={ready} onClick={() => setReady(!ready)}>Mark folder ready</Button>
    </Row>
  )
}

const ASSIGNMENT_PROJECTS = [
  { value: 'archive', label: 'Archive' },
  { value: 'contracts', label: 'Contracts' },
]

function ThemedDialogExample() {
  const scope = React.useRef<HTMLDivElement>(null)
  const [project, setProject] = React.useState<string | null>(null)
  React.useLayoutEffect(() => {
    if (scope.current) applyTheme(scope.current, { theme: { ...BASE_THEME, shape: 'round' }, scheme: 'dark' })
  }, [])
  return (
    <Row label="Search inside a dialog with its own theme">
      <div ref={scope} className="rounded-lg bg-paper p-2 text-ink">
        <DialogRoot>
          <DialogTrigger asChild><Button variant="outline">Assign to project</Button></DialogTrigger>
          <DialogContent>
            <DialogTitle>Project assignment</DialogTitle>
            <SearchableSelect aria-label="Project" options={ASSIGNMENT_PROJECTS} value={project} onValueChange={setProject} />
          </DialogContent>
        </DialogRoot>
      </div>
    </Row>
  )
}

function Dialogs() {
  const [dialog, setDialog] = React.useState(isOpenDemo('dialog'))
  const [drawer, setDrawer] = React.useState(isOpenDemo('drawer'))
  const [wide, setWide] = React.useState<DialogWidth | null>(null)
  const [long, setLong] = React.useState(false)
  return (
    <Section id="overlays" title="Dialog" note="Open a focused form in a centered dialog or a drawer. Dimming overlays share the same backdrop token.">
      <Row label="backdrop">
        <Cell label="the one backdrop, inline">
          <div data-sample="backdrop" className="relative h-40 w-80 overflow-hidden rounded-lg bg-paper p-4">
            <p className="text-sm text-ink">The page behind</p>
            <p className="mt-1 text-xs text-ink-mute">Rows, titles and controls</p>
            <div aria-hidden="true" className={`absolute inset-0 ${BACKDROP}`} />
            <div className="absolute inset-x-8 top-10 rounded-lg bg-raised p-4 text-sm text-ink shadow-lg">A dialog on the backdrop</div>
          </div>
        </Cell>
      </Row>
      <Row label="open">
        <Button variant="outline" onClick={() => setDialog(true)}>
          Dialog
        </Button>
        <Button variant="outline" onClick={() => setDrawer(true)}>
          Dialog as a drawer
        </Button>
        <Button variant="outline" onClick={() => setWide('lg')}>
          Dialog lg
        </Button>
        <Button variant="outline" onClick={() => setWide('xl')}>
          Dialog xl
        </Button>
        <Button variant="outline" onClick={() => setLong(true)}>
          Dialog with a long message
        </Button>
      </Row>
      <Dialog
        open={long}
        onOpenChange={setLong}
        title="Replace the synced folder?"
        description="The folder on this computer and the one on the server have changed since they were last compared."
        footer={
          <>
            <Button variant="ghost" onClick={() => setLong(false)}>
              Keep both
            </Button>
            <Button onClick={() => setLong(false)}>Replace</Button>
          </>
        }
      >
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i} className="text-sm text-ink">
            Change {i + 1}: a file was renamed on the server while it was edited here. Replacing keeps the server's name and
            this computer's content, and the earlier version stays in the history of the folder for thirty days.
          </p>
        ))}
      </Dialog>
      <Dialog
        open={dialog}
        onOpenChange={setDialog}
        title="Rename the folder"
        description="The new name shows everywhere the folder appears."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDialog(false)}>Rename</Button>
          </>
        }
      >
        <Input defaultValue="Contracts" aria-label="Name" />
      </Dialog>
      <Dialog
        open={wide !== null}
        onOpenChange={(open) => setWide(open ? wide : null)}
        width={wide ?? 'md'}
        title="Choose a folder"
        description="A wider window for a form of several fields or a list to choose from."
        footer={<Button onClick={() => setWide(null)}>Done</Button>}
      >
        <Input placeholder="Search folders" aria-label="Search folders" />
      </Dialog>
      <Dialog
        open={drawer}
        onOpenChange={setDrawer}
        drawer
        title="New folder"
        description="A folder groups the items of one subject."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawer(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDrawer(false)}>Create</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Input placeholder="Name" aria-label="Name" />
          <Swatches value={COLORS[10]} onChange={() => {}} />
        </div>
      </Dialog>
      <NonModalDialogExample />
      <ThemedDialogExample />
      <Cluster>
        <See view="primitives" id="sheet">See Sheet</See>
        <See view="assemblies" id="attachment-viewer">See AttachmentViewer</See>
      </Cluster>
    </Section>
  )
}

function Sheets({ animated }: { animated: boolean }) {
  const [sheet, setSheet] = React.useState<'right' | 'left' | null>(isOpenDemo('sheet') ? 'right' : isOpenDemo('sheet-left') ? 'left' : null)
  const [panel, setPanel] = React.useState(false)
  const [file, setFile] = React.useState({ title: 'Quarterly report', notes: '' })
  const [draft, setDraft] = React.useState(file)
  const openDetails = (side: 'right' | 'left') => {
    setDraft(file)
    setSheet(side)
  }
  const save = () => {
    setFile({ ...draft, title: draft.title.trim() })
    setSheet(null)
  }
  return (
    <Section id="sheet" title="Sheet" note="Inspect a file in a side panel." example={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading size="card" icon={<Icon name="file" />}>{file.title}</Heading>
          <Button variant="outline" onClick={() => openDetails('right')}>Details</Button>
        </div>
      }>
      <Row label="open">
        <Button variant="outline" onClick={() => openDetails('right')}>Open from the right</Button>
        <Button variant="outline" onClick={() => openDetails('left')}>Open from the left</Button>
      </Row>
      <Sheet open={sheet !== null} onOpenChange={(o) => setSheet(o ? sheet : null)}>
        <SheetContent side={sheet ?? 'right'} animated={animated}>
          <SheetHeader>
            <SheetTitle>Details</SheetTitle>
            <SheetDescription>Edit the file title and notes.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-4">
            <FormField label="Title"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></FormField>
            <FormField label="Notes"><Textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></FormField>
          </div>
          <SheetFooter>
            <Button onAction={save} disabled={!draft.title.trim()} disabledReason="Enter a file title">Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Row label="panel beside the page">
        <Button variant="outline" onClick={() => setPanel(true)}>
          Open a panel
        </Button>
        <Sheet open={panel} onOpenChange={setPanel} modal={false}>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>A panel beside the page</SheetTitle>
              <SheetDescription>No backdrop: the page under it scrolls and takes clicks.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <Tooltip label="Search" shortcut="Ctrl K">
          <Button variant="outline" size="icon" aria-label="Search">
            <Icon name="all" />
          </Button>
        </Tooltip>
      </Row>
    </Section>
  )
}

function ViewerDemo({ animated }: { animated: boolean }) {
  const [viewerKind, setViewerKind] = React.useState<'ready' | 'loading' | 'waiting' | 'error' | null>(() => isOpenDemo('viewer') ? 'ready' : isOpenDemo('viewer-loading') ? 'loading' : isOpenDemo('viewer-error') ? 'error' : null)
  const [zoom, setZoom] = React.useState(1)
  const [rotation, setRotation] = React.useState(0)
  React.useEffect(() => {
    if (viewerKind !== 'waiting') return
    const timer = window.setTimeout(() => setViewerKind('ready'), 800)
    return () => window.clearTimeout(timer)
  }, [viewerKind])
  return (
    <Section id="attachment-viewer" title="AttachmentViewer" note="Preview an attachment with page navigation, zoom, rotation, and loading and error states.">
      <Row label="open">
        <Button variant="outline" onClick={() => setViewerKind('ready')}>Preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('waiting')}>Load preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('error')}>Error state</Button>
      </Row>
      <AttachmentViewer
        open={viewerKind !== null}
        onOpenChange={(open) => { if (!open) setViewerKind(null) }}
        title="Quarterly report.pdf"
        status={viewerKind === 'loading' || viewerKind === 'waiting' ? { kind: 'loading', label: 'Opening the document…' } : viewerKind === 'error' ? { kind: 'error', message: 'This file could not be opened here.' } : { kind: 'ready' }}
        pages={PICTURES.slice(0, 2).map((picture) => ({ width: 800, height: 500, src: picture.src }))}
        zoom={zoom}
        onZoomChange={setZoom}
        rotation={rotation}
        onRotationChange={setRotation}
        onOpenOriginal={() => {}}
        animated={animated}
      />
    </Section>
  )
}

/* ———— The palette strip ———— */

function ThemePanel({ theme, scheme, tone }: { theme: ThemeId; scheme: ThemeScheme; tone: ThemeTone | null }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current) applyTheme(ref.current, { theme: themeById(theme), scheme, tone })
  }, [theme, scheme, tone])
  const label = THEMES.find((t) => t.id === theme)?.label ?? theme
  return (
    <div ref={ref} data-panel={`${theme}-${scheme}`} className="flex flex-col gap-4 rounded-lg bg-paper p-4 text-ink shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-2xs text-ink-mute">{scheme}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Save</Button>
        <Button size="sm" variant="outline">
          Skip
        </Button>
        <Button size="sm" variant="secondary">
          Later
        </Button>
        <Button size="sm" variant="ghost">
          Cancel
        </Button>
        <Button size="sm" variant="outline" data-force="focus">
          Focus
        </Button>
      </div>
      <Input placeholder="Search by name" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Checkbox aria-label="Done" defaultChecked />
        <Checkbox aria-label="Not done" />
        <Badge variant="secondary">Label</Badge>
        {/* The theme's second colour, worked out from its accent: what asks for attention and is not the action. */}
        <Badge tone="spot">Due</Badge>
        <span className="text-sm text-accent">Today</span>
        <span className="text-sm text-ink-mute">2 days</span>
        <Kbd>Ctrl K</Kbd>
      </div>
      <ToggleGroup aria-label="View" value="list" onValueChange={() => {}} className="self-start">
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="board">Board</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}

function Strip({ theme, scheme, tone, onTone }: { theme: ThemeId; scheme: ThemeScheme; tone: ThemeTone | null; onTone: (tone: ThemeTone | null) => void }) {
  return (
    <Section id="palettes" title="Palettes" note="The main controls in three palettes, in light and dark, side by side.">
      <TonePresetChoice theme={themeById(theme)} scheme={scheme} palette={null} tone={tone} onTone={onTone}
        text={{ label: 'Tone', hint: '', noEffect: 'The theme chosen above has no hue (the gray baseline), so the tone changes nothing here: Calm, Balanced and Vivid would look the same. Choose a coloured theme to see the three tones.', presets: {
          calm: { name: 'Calm', note: 'Muted accents' },
          balanced: { name: 'Balanced', note: 'Moderate contrast between colours' },
          vivid: { name: 'Vivid', note: 'Saturated accents' },
        } }} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(['light', 'dark'] as const).flatMap((scheme) => STRIP.map((theme) => <ThemePanel key={`${theme}-${scheme}`} theme={theme} scheme={scheme} tone={tone} />))}
      </div>
    </Section>
  )
}

/* ———— The page ———— */

function App({ language, onLanguage }: { language: SigridLanguage; onLanguage: (language: SigridLanguage) => void }) {
  const [animated, setAnimated] = React.useState(params.get('animated') !== '0')
  const [ease, setEase] = React.useState<MotionEase>(DEFAULT_MOTION_FEEL.ease)
  const [pace, setPace] = React.useState(DEFAULT_MOTION_FEEL.pace)
  const [motionSettings, setMotionSettings] = React.useState<MotionSettings>(DEFAULT_MOTION_SETTINGS)
  return (
    <MotionProvider animated={animated} ease={ease} pace={pace} settings={motionSettings}>
      <CommandsProvider>
        <ShowcaseShell
          animated={animated}
          onAnimated={setAnimated}
          ease={ease}
          onEase={setEase}
          pace={pace}
          onPace={setPace}
          motionSettings={motionSettings}
          onMotionSettings={setMotionSettings}
          language={language}
          onLanguage={onLanguage}
        />
      </CommandsProvider>
    </MotionProvider>
  )
}

function ShowcaseShell({
  animated,
  onAnimated: setAnimated,
  ease,
  onEase: setEase,
  pace,
  onPace: setPace,
  motionSettings,
  onMotionSettings: setMotionSettings,
  language,
  onLanguage,
}: {
  animated: boolean
  onAnimated: React.Dispatch<React.SetStateAction<boolean>>
  ease: MotionEase
  onEase: React.Dispatch<React.SetStateAction<MotionEase>>
  pace: number
  onPace: React.Dispatch<React.SetStateAction<number>>
  motionSettings: MotionSettings
  onMotionSettings: React.Dispatch<React.SetStateAction<MotionSettings>>
  language: SigridLanguage
  onLanguage: (language: SigridLanguage) => void
}) {
  const palette = useCommandPalette()
  const [theme, setTheme] = React.useState<ThemeId>(initialTheme)
  const [color, setColor] = React.useState(initialColor)
  const [harmony, setHarmony] = React.useState<ColorHarmony>(initialHarmony)
  const [spot, setSpot] = React.useState<Spot>(initialSpot)
  const [sidebar, setSidebar] = React.useState<SidebarKind | null>(initialSidebar)
  const [ground, setGround] = React.useState<string | null>(initialGround)
  const yours = theme === YOURS
  const [scheme, setScheme] = React.useState<ThemeScheme>(initialScheme)
  const [density, setDensity] = React.useState<DensityId>(initialDensity)
  const { view, id, revision, go: visit } = useShowcaseNav(params)
  // `?shape=square|sharp|soft|round`: how round the corners are (a parameter of the theme), plus optional `?radii=sm,md,lg[,button,chip]`.
  const [shape, setShape] = React.useState<ThemeShape>(isThemeShape(params.get('shape')) ? (params.get('shape') as ThemeShape) : DEFAULT_SHAPE)
  const [radii, setRadii] = React.useState<ThemeRadii | null>(initialRadii)
  // `?keys=boxed` and `?controls=strong`: the two looks a theme asks for by name, off unless asked (`ThemeDef.keys`, `ThemeDef.controls`).
  const [boxedKeys, setBoxedKeys] = React.useState(params.get('keys') === 'boxed')
  const [strongControls, setStrongControls] = React.useState(params.get('controls') === 'strong')
  // `?tabs=bold`, `?strip=tall` and `?font=system`: bold tabs, a tall status strip (`ThemeDef.tabs`, `statusStrip`) and the system's font.
  const [boldTabs, setBoldTabs] = React.useState(params.get('tabs') === 'bold')
  const [tallStrip, setTallStrip] = React.useState(params.get('strip') === 'tall')
  const [systemFont, setSystemFont] = React.useState(params.get('font') === 'system')
  // `?material=glass`: the ground lets the window's own material through (`ThemeDef.material`). In a browser tab that is the browser's canvas.
  const [glass, setGlass] = React.useState(params.get('material') === 'glass')
  const [tone, setTone] = React.useState(() => {
    const initial = params.get('tone')
    return presetTone(initial === 'calm' || initial === 'balanced' ? initial : 'vivid')
  })
  const [menu, setMenu] = React.useState(false)
  const [look, setLook] = React.useState(false)
  const go = React.useCallback((nextView: ViewTarget, section?: string) => {
    setMenu(false)
    visit(nextView, section)
  }, [visit])
  // What the person chose under Motion, in one place: the Look panel and the gallery's settings both change these four.
  const changeMotion = React.useCallback(
    (next: Partial<KeptMotion>) => {
      if (next.enabled !== undefined) setAnimated(next.enabled)
      if (next.settings !== undefined) setMotionSettings(next.settings)
      if (next.ease !== undefined) setEase(next.ease)
      if (next.pace !== undefined) setPace(next.pace)
    },
    [setAnimated, setMotionSettings, setEase, setPace],
  )
  const openEditor = React.useCallback(() => {
    window.open('builder.html', '_blank', 'noopener,noreferrer')
  }, [])
  const canResetLook =
    theme !== DEFAULT_SHOWCASE_THEME ||
    scheme !== 'light' ||
    tonePresetOf(tone) !== 'vivid' ||
    harmony !== DEFAULT_COLOR_HARMONY ||
    sidebar !== null ||
    ground !== null ||
    density !== 'normal' ||
    shape !== DEFAULT_SHAPE ||
    radii !== null ||
    !animated ||
    ease !== DEFAULT_MOTION_FEEL.ease ||
    pace !== DEFAULT_MOTION_FEEL.pace ||
    motionSettings !== DEFAULT_MOTION_SETTINGS ||
    boxedKeys ||
    strongControls ||
    boldTabs ||
    tallStrip ||
    systemFont ||
    glass
  const resetLook = React.useCallback(() => {
    setTheme(DEFAULT_SHOWCASE_THEME)
    setScheme('light')
    setTone(presetTone('vivid'))
    setHarmony(DEFAULT_COLOR_HARMONY)
    setSpot(undefined)
    setSidebar(null)
    setGround(null)
    setDensity('normal')
    setShape(DEFAULT_SHAPE)
    setRadii(null)
    setAnimated(true)
    setEase(DEFAULT_MOTION_FEEL.ease)
    setPace(DEFAULT_MOTION_FEEL.pace)
    setMotionSettings(DEFAULT_MOTION_SETTINGS)
    setBoxedKeys(false)
    setStrongControls(false)
    setBoldTabs(false)
    setTallStrip(false)
    setSystemFont(false)
    setGlass(false)
  }, [setAnimated, setEase, setPace, setMotionSettings])
  const yoursTheme = React.useMemo(
    () => colorTheme({ id: YOURS, label: 'Your colours', color, harmony, spot, sidebar: sidebar ?? undefined, ground: ground ?? undefined }),
    [color, harmony, spot, sidebar, ground],
  )
  React.useLayoutEffect(() => {
    const asked = { shape, ...(radii ? { radii } : {}), keys: boxedKeys ? 'boxed' : 'plain', controls: strongControls ? 'strong' : 'divider', tabs: boldTabs ? 'bold' : 'plain', statusStrip: tallStrip ? 'tall' : 'slim', material: glass ? 'glass' : 'solid' } as const
    applyTheme(
      document.documentElement,
      yours
        ? { theme: { ...yoursTheme, ...asked }, scheme, tone, sidebar, ground }
        : { theme: { ...themeById(theme), ...asked }, scheme, tone, harmony, sidebar, ground },
    )
  }, [theme, scheme, tone, yours, yoursTheme, harmony, sidebar, ground, shape, radii, boxedKeys, strongControls, boldTabs, tallStrip, glass])
  React.useLayoutEffect(() => {
    applyFont(document.documentElement, systemFont ? 'system' : DEFAULT_FONT)
  }, [systemFont])
  React.useLayoutEffect(() => {
    applyDensity(document.documentElement, density)
  }, [density])
  // Keep the selected appearance on both ordinary navigation and browser Back/Forward.
  const search = new URLSearchParams(location.search || params)
  const lookParams = {
    theme, scheme, tone: tonePresetOf(tone), harmony: harmony !== DEFAULT_COLOR_HARMONY ? harmony : null, sidebar, ground: ground === 'neutral' ? 'neutral' : ground ? ground.replace('#', '') : null, shape, radii: formatRadiiParam(radii), density, animated: animated ? '1' : '0',
    keys: boxedKeys ? 'boxed' : null,
    controls: strongControls ? 'strong' : null,
    tabs: boldTabs ? 'bold' : null,
    strip: tallStrip ? 'tall' : null,
    material: glass ? 'glass' : null,
    font: systemFont ? 'system' : null,
    color: yours ? color.slice(1) : null,
    spot: yours ? (spot === null ? 'none' : spot ? spot.replace('#', '') : null) : null,
    lang: language === 'en' ? null : language,
  }
  for (const [name, value] of Object.entries(lookParams)) {
    if (value === null) search.delete(name)
    else search.set(name, value)
  }
  const lookSearch = `?${search.toString()}`
  const demoOpen = search.get('open') ?? ''
  React.useLayoutEffect(() => {
    if (lookSearch !== location.search) history.replaceState(history.state, '', `${lookSearch}${location.hash}`)
  }, [lookSearch])
  // What only opens on a gesture: the showcase makes the gesture once, after the first paint.
  React.useEffect(() => {
    const press = (target: string) => document.querySelector<HTMLElement>(`[data-open-target="${target}"] button, button[data-open-target="${target}"]`)
    for (const name of ['select', 'date', 'datetime', 'range', 'date-picks']) {
      if (isOpenDemo(name)) press(name)?.click()
    }
    if (isOpenDemo('tooltip')) press('tooltip')?.focus()
  }, [id, demoOpen])
  const demo = findDemo(id)
  const chapter = VIEWS.find((entry) => entry.id === view)!
  // Only the chosen demo mounts. Heavy examples such as the graph and terminal stay out of the page until opened.
  const parts: Record<string, React.ReactNode> = {
    palettes: <Strip theme={theme} scheme={scheme} tone={tone} onTone={setTone} />,
    tokens: <Tokens />,
    typography: <Typography />,
    'hue-scales': <HueScales scheme={scheme} animated={animated} />,
    'theme-gallery': (
          <Section id="theme-gallery" title="Theme gallery" note="A theme from the gallery, or one made from two colours: the theme colour, and a spot colour matched to it for the few things that ask for attention. Picking a colour puts the theme on the whole page.">
          <Row label="match colours">
            <div className="w-full max-w-xl">
              <ColorMatch
                colors={SEEDS.map((seed) => ({ color: seed, label: COLOR_NAMES[seed] }))}
                color={color}
                harmony={harmony}
                spot={spot}
                sidebar={sidebar ?? 'tenue'}
                ground={ground ?? undefined}
                tone={tone}
                scheme={scheme}
                onColor={(next) => { setColor(next); setTheme(YOURS) }}
                onHarmony={(next) => { setHarmony(next); setTheme(YOURS) }}
                onSpot={(next) => { setSpot(next); setTheme(YOURS) }}
                onSidebar={(next) => { setSidebar(next); setTheme(YOURS) }}
                onGround={(next) => { setGround(next ?? null); setTheme(YOURS) }}
                onTone={(next) => { setTone(next) }}
                text={{
                  color: 'Theme colour', harmony: 'Harmony', spot: 'Spot colour', auto: 'Auto', own: 'Your own colour', none: 'None', sidebar: 'Sidebar', ground: 'Surface tint', neutral: 'Neutral', tone: 'Tone',
                  harmonies: { monochromatic: 'Monochromatic', complementary: 'Complementary', analogous: 'Analogous', tetradic: 'Tetradic' },
                  sidebars: { tenue: 'Subtle', piena: 'Solid', scura: 'Dark' },
                  tones: { calm: 'Calm', balanced: 'Balanced', vivid: 'Vivid' },
                  sample: { action: 'Save', chosen: 'Today', row: 'Upcoming', due: 'Due now', running: 'Running' },
                }}
              />
            </div>
          </Row>
          <Row label="gallery">
            <div className="w-full">
              <ThemeGallery themes={THEMES} selected={yours ? null : theme} label="Choose a theme" scheme={scheme} tone={tone} onTheme={(next) => setTheme(next.id)} />
            </div>
          </Row>
        </Section>
    ),
    layout: <LayoutParts />,
    button: <Buttons animated={animated} />,
    'toggle-group': <Toggles animated={animated} />,
    badge: <Badges />,
    kbd: <Keys />,
    'theme-hooks': <ThemeHooks scheme={scheme} animated={animated} />,
    input: <Fields />,
    select: <Selects />,
    checkbox: <Checkboxes animated={animated} />,
    radio: <Radios />,
    'color-picker': <ColorPickers animated={animated} />,
    swatches: <SwatchPickers />,
    'avatar-picker': <AvatarExample />,
    'save-status': <SaveExample />,
    avatar: <Avatars />,
    logo: <Logos />,
    slider: <Sliders />,
    switch: <Switches animated={animated} />,
    tabs: <TabSets animated={animated} />,
    menu: <Menus animated={animated} />,
    popover: <Popovers animated={animated} />,
    overlays: <Dialogs />,
    sheet: <Sheets animated={animated} />,
    progress: <ProgressSection />,
    skeleton: <SkeletonSection />,
    table: <Tables />,
    'data-table': <DataTables />,
    composition: <Composition animated={animated} />,
    'description-rows': <DescriptionRows animated={animated} />,
    'item-rows': <ItemRows animated={animated} />,
    'composition-panes': <CompositionPanes animated={animated} />,
    'frame-surface': <FrameSurfaces />,
    'form-field': <FormFields />,
    pickers: <Pickers />,
    'searchable-select': <SearchableSelectExample animated={animated} />,
    'hover-card': <HoverCardExample animated={animated} />,
    date: <Dates animated={animated} />,
    fields: <OtherFields />,
    steps: <StepsSection />,
    toasts: <Notices animated={animated} />,
    empty: <Empties />,
    note: <Notes />,
    confirm: <Confirms animated={animated} />,
    'overflow-list': <OverflowLists />,
    markdown: <Content />,
    'hub-grid': <HubGridSample />,
    'nav-list': <Navigation />,
    'document-tabs': <DocumentTabsSample animated={animated} />,
    sidebar: <SidebarSample animated={animated} />,
    'sidebar-controls': <SidebarControls animated={animated} />,
    rail: <RailSample animated={animated} />,
    drawer: <DrawerSample animated={animated} />,
    toolbar: <Toolbars animated={animated} />,
    menubar: <MenubarExample animated={animated} />,
    'toolbar-tabs': <ToolbarTabsSample />,
    'bottom-tabs': <BottomTabsSample />,
    'page-head': <PageHeadSample />,
    'nav-pages': <NavPagesSample animated={animated} />,
    'pill-bar': <PillBarSample animated={animated} />,
    'sheet-pile': <SheetPileSample animated={animated} />,
    'on-this-page': <OnThisPageSample />,
    article: <ArticleSample />,
    'command-palette': <CommandPaletteSample animated={animated} />,
    'toolbar-pager': <ToolbarPagerSample />,
    chat: <ChatParts />,
    'agent-steering': <Steering animated={animated} />,
    'lines-composer': <LinesComposers animated={animated} />,
    voice: <Voice animated={animated} />,
    'statistical-charts': <StatisticalCharts />,
    treemap: <Treemaps />,
    heatmap: <Heatmaps />,
    'permission-request': <Permissions />,
    wizard: <Wizards animated={animated} />,
    'auth-form': <AuthForms animated={animated} />,
    'contact-form': <ContactForms animated={animated} />,
    lightbox: <Lightboxes animated={animated} />,
    'swipe-deck': <Deck animated={animated} />,
    'card-carousel': <CardCarousels animated={animated} />,
    'swipe-pager': <SwipePagerSample animated={animated} />,
    tree: <Trees animated={animated} />,
    attachments: <Files />,
    'attachment-viewer': <ViewerDemo animated={animated} />,
    'virtual-list': <LongLists />,
    reorder: <Reorders animated={animated} />,
    'widget-grid': <Section id="widget-grid" title="Widget Grid" icon="structure" unframed note={<>Import <Code>WidgetGrid</Code> from <Code>@acaprino/sigrid/reorder</Code>. Choose Arrange to move cards or change their size.</>}><WidgetGridExample animated={animated} /></Section>,
    kanban: <Kanban animated={animated} />,
    schedule: <Schedules animated={animated} />,
    'rich-text': <RichTexts />,
    graph: <Graphs />,
    dock: <Docks animated={animated} />,
    terminal: <Terminals />,
    code: <CodeViews />,
    'motion-navigation': <MotionNavigation animated={animated} />,
    'motion-settings': <MotionSettingsSection kept={{ enabled: animated, settings: motionSettings, ease, pace }} onChange={changeMotion} />,
    'motion-feel': <MotionFeelSection animated={animated} ease={ease} onEase={setEase} pace={pace} onPace={setPace} />,
    'motion-open': <MotionOpens animated={animated} />,
    'motion-surfaces': <MotionSurfaces animated={animated} />,
    'motion-choices': <MotionChoices animated={animated} />,
    hover: <HoverRows animated={animated} />,
    'motion-pieces': <MotionPieces animated={animated} />,
  }
  let content: React.ReactNode
  if (demo) {
    const motion = DEMO_MOVEMENTS[demo.id] && (
      <DemoMotionSettings demo={demo.id} kept={{ enabled: animated, settings: motionSettings, ease, pace }} onChange={changeMotion} />
    )
    const preview = (sound: React.ReactNode) => (
      <SectionTools.Provider value={{
        id: demo.id,
        chapter: <See back view={view}>{chapter.label}</See>,
        href: new URL(showcaseHref({ view, id }, lookSearch), location.href).href,
        content: (motion || sound) && <>{motion}{sound}</>,
      }}>
        <div key={`${id}:${demoOpen}`} data-reveal={revision > 0 ? 'fade' : undefined}>{parts[id]}</div>
      </SectionTools.Provider>
    )
    content = (
      <>
        {SOUND_DEMOS.has(demo.id) ? <DemoSound key={demo.id} id={demo.id}>{preview}</DemoSound> : preview(null)}
        <DemoPager demo={demo} />
      </>
    )
  } else {
    switch (view) {
      case 'overview': content = <Overview />; break
      case 'philosophy': content = <PhilosophyView />; break
      case 'guidelines': content = <GuidelinesView />; break
      case 'agents': content = <AgentsView />; break
      case 'icons': content = (
        <Page title="SigridIcons" lead="10 icon packs, 163 semantic React icons and 1,347 outline SVGs. Click any icon to copy.">
          <React.Suspense fallback={<Text role="status">Loading icons…</Text>}><IconNavigator /></React.Suspense>
        </Page>
      ); break
      case 'layouts':
        content = <PracticesView
          gallery={<Shells animated={animated} scheme={scheme} onScheme={setScheme} />}
          phones={<><NavPatterns animated={animated} /><PhoneLayouts animated={animated} density={density} /></>}
          parts={<CatalogGroups view="layouts" />}
        />
        break
      case 'prototypes': content = <ExamplesView id={id} animated={animated} density={density} look={{ scheme, shape, radii, harmony, tone, sidebar, ground }} onHarmony={setHarmony} onTone={setTone} />; break
      default: content = <ChapterIndex view={view} />
    }
  }
  const hasOutline = !demo && (view === 'philosophy' || view === 'guidelines' || view === 'agents' || view === 'layouts')
  return (
    <Go.Provider value={go}>
      <LookSearch.Provider value={lookSearch}>
      <ShowcaseCommands
        route={{ view, id }}
        scheme={scheme}
        lookOpen={look}
        animated={animated}
        canResetLook={canResetLook}
        onGo={go}
        onScheme={setScheme}
        onToggleLook={() => setLook((prev) => !prev)}
        onToggleAnimated={() => setAnimated((prev) => !prev)}
        onResetLook={resetLook}
        onOpenEditor={openEditor}
      />
      <AppShell
        className="text-ink"
        contentLabel={demo?.title ?? chapter.label}
        steps={{ rail: APP_SHELL_STEPS.sidebar }}
          titleBar={
            <TitleBar>
              <Toolbar aria-label="Showcase tools">
                <DrawerButton label="Open navigation" onOpen={() => setMenu(true)} />
                <ToolbarBrand name="Sigrid" />
                <ToolbarSpacer />
                <ToolbarButton
                  variant="quiet"
                  label="Search showcase"
                  shortcut="Ctrl K"
                  icon={<Icon name="search" />}
                  onClick={() => palette.setOpen(true)}
                  animated={animated}
                >
                  Search
                </ToolbarButton>
                <ToolbarButton
                  label={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  icon={<Icon name="moon" />}
                  pressed={scheme === 'dark'}
                  onClick={() => setScheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                  animated={animated}
                />
                <ToolbarButton
                  label="Look"
                  icon={<Icon name="appearance" />}
                  pressed={look}
                  onClick={() => setLook((prev) => !prev)}
                  animated={animated}
                >
                  Look
                </ToolbarButton>
              </Toolbar>
            </TitleBar>
          }
          sidebar={
            <ShowcaseIndex
              route={{ view, id }}
              hasOutline={hasOutline}
              animated={animated}
              open={menu}
              onOpenChange={setMenu}
            />
          }
          inspector={
            <Inspector title="Look" open={look} onOpenChange={setLook} animated={animated}>
              <LookPanel
                themes={THEMES}
                yoursId={YOURS}
                yoursTheme={yoursTheme}
                theme={theme}
                onTheme={(v) => {
                  if (v === YOURS || isThemeId(v)) {
                    setTheme(v)
                    if (v !== YOURS) setSidebar(null)
                  }
                }}
                color={color}
                onColor={setColor}
                spot={spot}
                onSpot={setSpot}
                scheme={scheme}
                onScheme={setScheme}
                tone={tone}
                onTone={setTone}
                harmony={harmony}
                onHarmony={setHarmony}
                sidebar={sidebar}
                onSidebar={setSidebar}
                ground={ground}
                onGround={setGround}
                density={density}
                onDensity={setDensity}
                shape={shape}
                onShape={setShape}
                radii={radii}
                onRadii={setRadii}
                animated={animated}
                onAnimated={setAnimated}
                ease={ease}
                onEase={setEase}
                pace={pace}
                onPace={setPace}
                motionSettings={motionSettings}
                onMotionSettings={setMotionSettings}
                boxedKeys={boxedKeys}
                onBoxedKeys={setBoxedKeys}
                strongControls={strongControls}
                onStrongControls={setStrongControls}
                boldTabs={boldTabs}
                onBoldTabs={setBoldTabs}
                tallStrip={tallStrip}
                onTallStrip={setTallStrip}
                systemFont={systemFont}
                onSystemFont={setSystemFont}
                glass={glass}
                onGlass={setGlass}
                language={language}
                onLanguage={onLanguage}
                canReset={canResetLook}
                onReset={resetLook}
              />
            </Inspector>
          }
        >
          {/* The gallery's own samples are standalone: a Sidebar sample follows the screen, not this frame. */}
          <AppShellContext.Provider value={undefined}>
            <div id="showcase-content" className="@container/showcase relative mx-auto w-full max-w-6xl px-4 pb-12 @2xl/showcase:px-6">
              {content}
            </div>
          </AppShellContext.Provider>
      </AppShell>
      <CommandPalette animated={animated} />
      </LookSearch.Provider>
    </Go.Provider>
  )
}

/**
 * The root: the language the toolkit's parts speak, chosen in the Look panel and kept in the address as the scheme is
 * (`?lang=it`). Its words and its locale go to `WordsProvider`, and the page's `lang` follows, as in an app. The
 * showcase's own pages, its titles and notes, stay in English.
 */
function Root() {
  const [language, setLanguage] = React.useState<SigridLanguage>(initialLanguage)
  React.useLayoutEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return (
    <WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>
      <App language={language} onLanguage={setLanguage} />
    </WordsProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)
