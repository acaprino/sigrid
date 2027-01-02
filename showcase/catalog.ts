// The showcase's navigation map:
// - Base (the same in every theme): Rules (R1–R15 & ADHD flows), Parts (Primitives, Components, Assemblies, Layouts),
//   and Engines (Color & Palettes, Motion, Sound, Typography, Icons) — zero apps shown here.
// - Themes (generic complete themes): one uniform page per built-in theme (Dreamdiver, Neo-Tokyo, Margin,
//   Kinetic, Ashfall, Meridian, Brera, Andante, Velina, Lume, Office Pro) with Spec Card, Desktop + Phone Frame, Example App, and Side-by-Side Comparison.
import { PALETTE_PRESETS, type ThemePresetId } from '../src/index'
import type { IconName } from '../src/primitives'

export type Chapter = {
  id: string
  label: string
  icon: IconName
  description: string
}

export const OVERVIEW = {
  id: 'overview',
  label: 'Overview',
  icon: 'home',
  description: 'A working app in every theme, then the parts, the engines and the rules.',
} as const satisfies Chapter

export const TUTORIAL = {
  id: 'tutorial',
  label: 'Guided tour',
  icon: 'lightbulb',
  description: 'Eight single-step interactive lessons covering color, elevation, fields, type, motion, undo, and shell.',
} as const satisfies Chapter

export type TutorialLessonId =
  | 'tutorial-color'
  | 'tutorial-harmony'
  | 'tutorial-surfaces'
  | 'tutorial-fields'
  | 'tutorial-typography'
  | 'tutorial-motion'
  | 'tutorial-interaction'
  | 'tutorial-layout'

export const TUTORIAL_CHAPTERS: readonly {
  readonly id: TutorialLessonId
  readonly shortLabel: string
  readonly title: string
  readonly icon: IconName
  readonly duration: string
  readonly summary: string
}[] = [
  {
    id: 'tutorial-color',
    shortLabel: 'Seed colour',
    title: 'One seed colour, whole palette',
    icon: 'colors',
    duration: '30 s',
    summary: 'Pick one brand colour. Sigrid keeps surfaces neutral and guarantees WCAG 4.5:1 and APCA contrast automatically.',
  },
  {
    id: 'tutorial-harmony',
    shortLabel: 'Accent & spot',
    title: 'Accent, spot, and dark mode',
    icon: 'now',
    duration: '30 s',
    summary: 'Accent marks actions and selection (R2); spot marks urgent attention like Today. Switch harmony or dark mode to compare.',
  },
  {
    id: 'tutorial-surfaces',
    shortLabel: 'Depth & shape',
    title: 'Monotonic depth and corner shape',
    icon: 'layers',
    duration: '30 s',
    summary: 'Surfaces climb in one direction (R4) — never nest grey trays or cards inside cards. Try shapes and density below.',
  },
  {
    id: 'tutorial-fields',
    shortLabel: 'Field weights',
    title: 'Outline, soft, and quiet fields',
    icon: 'rename',
    duration: '30 s',
    summary: 'Match input weight to context: outline on open pages, soft for airy mobile stacks, quiet inside framed FieldGroups.',
  },
  {
    id: 'tutorial-typography',
    shortLabel: 'Type & icons',
    title: 'Typeface and official icon packs',
    icon: 'font',
    duration: '30 s',
    summary: 'Swap the interface font or root IconProvider pack once — every control and navigation icon updates together.',
  },
  {
    id: 'tutorial-motion',
    shortLabel: 'Motion feel',
    title: 'Calm, gesture-driven motion',
    icon: 'animations',
    duration: '30 s',
    summary: 'Keep idle controls and skeletons still. Compare the same action across presets and with motion off.',
  },
  {
    id: 'tutorial-interaction',
    shortLabel: 'Undo & cues',
    title: 'Instant action, Undo (Z), and cues',
    icon: 'undo',
    duration: '45 s',
    summary: 'Archive a row below: it acts immediately, pulses the distant counter, and offers Undo (press Z outside fields).',
  },
  {
    id: 'tutorial-layout',
    shortLabel: 'Responsive shell',
    title: 'One AppShell for desktop and phone',
    icon: 'layout',
    duration: '30 s',
    summary: 'Switch width and frame style to watch AppShell adapt automatically from sidebar to icon rail to phone drawer.',
  },
]

export const findTutorialLesson = (id: string) => TUTORIAL_CHAPTERS.find((lesson) => lesson.id === id)

export const ADHD_PRACTICE = {
  id: 'adhd-flows',
  label: 'ADHD in practice',
  icon: 'focus',
  description: 'Nine interactive before-and-after stages for continuity, capture-first, sensory profile, concrete time, and still frames.',
} as const satisfies Chapter

export const PHILOSOPHY = {
  id: 'philosophy',
  label: 'Design principles',
  icon: 'info',
  description: 'The ADHD-first philosophy behind calm surfaces, one accent, and stable controls.',
} as const satisfies Chapter

export const GUIDELINES = {
  id: 'guidelines',
  label: 'Rules R1–R15',
  icon: 'tasks',
  description: 'Rules R1 to R15, screen review checklist, and automated verification tools.',
} as const satisfies Chapter

export const AGENTS_GUIDE = {
  id: 'agents',
  label: 'For agents',
  icon: 'ai',
  description: 'Scaffold, inspect, and check Sigrid apps with Claude Code, Codex, Cursor, or any agent.',
} as const satisfies Chapter

export const SHADERS = {
  id: 'shaders',
  label: 'Shaders',
  icon: 'image',
  description: 'ShaderArtwork · 44 Sigrid WebGPU backgrounds and photo effects. Web apps, Iris fold, Porcelain, Silk current, Daybreak, Lunar grid, Meduse, ASCII jellyfish, sea life, hands, Creation of Adam, Michelangelo, people, sports, stars, satellite, headphones, network graph, computer, database, microchip, terminal, cloud, digital, follow pointer. Pixel art, ASCII, Bayer dither, halftone, Fluted glass, Frosted figure, Ember glow, Fibra, Night atlas, Node pulse, Dot ripple, Nebula, Blue plasma, gradients, particles and landscapes. Foto, grafo a nodi, vetro rigato, sfumature, onda, Unicorn.',
} as const satisfies Chapter

/** Start here · Rules & principles (capped at 5 items in the sidebar). */
export const BASE_RULES_CHAPTERS = [
  OVERVIEW,
  TUTORIAL,
  GUIDELINES,
  ADHD_PRACTICE,
  PHILOSOPHY,
] as const satisfies readonly Chapter[]

/** Parts by architectural level (never shows whole apps). */
export const BASE_PARTS_CHAPTERS = [
  { id: 'primitives', label: 'Primitives', icon: 'package', description: 'Individual controls and surfaces: buttons, fields, overlays, and layout primitives.' },
  { id: 'components', label: 'Components', icon: 'layers', description: 'Parts for local tasks, including date pickers, media controls, lists, and charts.' },
  { id: 'assemblies', label: 'Assemblies', icon: 'structure', description: 'Complete features: chat, agent steering, data tables, kanban, schedules, graphs, and terminal.' },
  { id: 'layouts', label: 'Layouts', icon: 'layout', description: 'AppShell frames, responsive navigation recipes, and phone patterns.' },
  { id: 'ux-flows', label: 'UX flow gallery', icon: 'footprints', description: 'Explore onboarding, surveys, wizards and hands-on Sigrid scenarios. Search by app, pattern, task or case number.' },
] as const satisfies readonly Chapter[]

/** Look and feel · Interactive engines (Color & Palettes, Motion, Sound, Typography, Icons — capped at 5 items). */
export const BASE_ENGINES_CHAPTERS = [
  { id: 'foundations', label: 'Color & Palettes', icon: 'colors', description: 'OKLCH palette generator, colour harmonies, curated palettes, semantic tokens, and hue scales.' },
  { id: 'motion', label: 'Motion', icon: 'animations', description: 'Spring and tween registry, easing curves, pace scaling, and per-movement controls.' },
  { id: 'sound', label: 'Sound', icon: 'volume', description: 'Seven procedural Web Audio interaction sound packs, cue by cue.' },
  { id: 'typography', label: 'Typography', icon: 'font', description: 'Typographic roles tuned by six type scales, 17 bundled faces, tabular numeric fonts, and icon stroke pairing.' },
  { id: 'icons', label: 'Icons', icon: 'changeIcon', description: 'Browse all 15 official icon packs, tune live rendering settings, and search semantic icons in English or Italian.' },
] as const satisfies readonly Chapter[]

export type ThemeViewId = `theme-${ThemePresetId}`

export type ThemeChapter = Chapter & {
  readonly id: ThemeViewId
  readonly theme: ThemePresetId
  readonly appName: string
  readonly origin: string
}

/** Generic complete themes (uniform pages: Spec Card, Frame, Example App, Comparison). */
export const THEME_CHAPTERS: readonly ThemeChapter[] = [
  {
    id: 'theme-dreamdiver',
    theme: 'dreamdiver',
    label: 'Dreamdiver',
    appName: 'Daodan Studio',
    origin: 'Imago desktop suite (Daodan, Xiox, Muro, Shinatama, Mukade)',
    icon: 'layers',
    description: 'Native desktop theme: slate ground, bold tabs, boxed keys, decisions, Kanban, voice studio & vault.',
  },
  {
    id: 'theme-neotokyo',
    theme: 'neotokyo',
    label: 'Neo-Tokyo',
    appName: 'Relay HUD',
    origin: 'Technical DevOps & multi-agent engineering HUD',
    icon: 'threads',
    description: 'Industrial HUD theme: obsidian/ice-titanium surfaces, 45° chamfers, Chakra Petch + IBM Plex Sans + JetBrains Mono, traces & terminal.',
  },
  {
    id: 'theme-margin',
    theme: 'margin',
    label: 'Margin',
    appName: 'Margin Workstation',
    origin: 'High-density trading & operations workstation',
    icon: 'stats',
    description: 'Dense workstation theme: square flat panes, 22px monospaced rows, docked blotters, bento board, strategy DAG & wiki.',
  },
  {
    id: 'theme-kinetic',
    theme: 'kinetic',
    label: 'Kinetic',
    appName: 'Phazly',
    origin: 'Sports nutrition and wellness',
    icon: 'trophy',
    description: 'Track your training and fuel with a calorie ring, a seven-day diary and a coach.',
  },
  {
    id: 'theme-ashfall',
    theme: 'ashfall',
    label: 'Ashfall',
    appName: 'Venti Workspace',
    origin: 'Quiet editorial office workspace',
    icon: 'mail',
    description: 'Pure white/charcoal office theme with hairline cards: 3-column mail, filtered case tables, team schedule & onboarding.',
  },
  {
    id: 'theme-meridian',
    theme: 'meridian',
    label: 'Meridian',
    appName: 'Atlante',
    origin: 'Map exploration and spatial analysis',
    icon: 'map',
    description: 'Cool multi-pane workspace with a live map, a graphite results panel and resizable columns.',
  },
  {
    id: 'theme-brera',
    theme: 'brera',
    label: 'Brera',
    appName: 'Brera Console',
    origin: 'Executive dashboard and reporting console',
    icon: 'stats',
    description: 'Boardroom report theme: navy title bar, ivory paper, roomy flat ruled cards, serif titles and figures, brass spot, combined charts, sortable accounts table & scheduled reports.',
  },
  {
    id: 'theme-andante',
    theme: 'andante',
    label: 'Andante',
    appName: 'Ritmo',
    origin: 'A steady rhythm for everyday work',
    icon: 'checkCircle',
    description: 'Plan the day one task at a time. Fine dividers separate the hours and round checkboxes mark what’s done.',
  },
  {
    id: 'theme-velina',
    theme: 'velina',
    label: 'Velina',
    appName: 'Distinta',
    origin: 'Studio invoicing and collections',
    icon: 'receipt',
    description: 'Track invoices on warm paper. Instrument Sans sets the headings and labels, while IBM Plex Mono lines up the amounts.',
  },
  {
    id: 'theme-lume',
    theme: 'lume',
    label: 'Lume',
    appName: 'Faro',
    origin: 'Home lighting controls',
    icon: 'lightbulb',
    description: 'Adjust the lights in each room. In this iOS-inspired theme, white groups sit on cool grey by day and lighter surfaces show depth at night.',
  },
  {
    id: 'theme-office-pro',
    theme: 'office-pro',
    label: 'Office Pro',
    appName: 'Relay',
    origin: 'Event inspector',
    icon: 'layers',
    description: 'Inspect local events in Relay. Compact controls, neutral panes and a single indigo action keep the editor in focus.',
  },
] as const

export const themeViewOf = (theme: ThemePresetId): ThemeViewId => `theme-${theme}`

const LEGACY_THEME_VIEW_MAP: Readonly<Record<string, ThemePresetId>> = {
  'theme-corallo': 'andante',
  corallo: 'andante',
  'direction-dreamdiver': 'dreamdiver',
  'direction-neotokyo': 'neotokyo',
  'direction-desk': 'margin',
  'direction-margin': 'margin',
  'direction-kinetic': 'kinetic',
  'direction-clean': 'ashfall',
  'direction-ashfall': 'ashfall',
  desk: 'margin',
  clean: 'ashfall',
}

export const findThemeChapter = (viewOrId: string): ThemeChapter | undefined => {
  const mapped = LEGACY_THEME_VIEW_MAP[viewOrId]
  return THEME_CHAPTERS.find((chapter) => chapter.id === viewOrId || chapter.theme === viewOrId || (mapped !== undefined && chapter.theme === mapped))
}

export type AdhdFlowId =
  | 'adhd-continuity'
  | 'adhd-trail'
  | 'adhd-capture'
  | 'adhd-sensory'
  | 'adhd-time'
  | 'adhd-waits'
  | 'adhd-calm-focus'
  | 'adhd-still-frame'
  | 'adhd-glance-list'

export const ADHD_FLOWS: readonly {
  readonly id: AdhdFlowId
  readonly shortLabel: string
  readonly title: string
  readonly icon: IconName
  readonly keywords: string
  readonly summary: string
}[] = [
  {
    id: 'adhd-continuity',
    shortLabel: 'Autosave & resume',
    title: 'Autosaved drafts and instant resume',
    icon: 'history',
    keywords: 'working memory draft autosave interruption resume where you left off',
    summary: 'Edit the note below, jump to Calendar mid-sentence, then come back — no discard modal blocks you and Resume restores your cursor.',
  },
  {
    id: 'adhd-trail',
    shortLabel: 'Decision trail',
    title: 'Keep prior choices visible in multi-step flows',
    icon: 'tasks',
    keywords: 'working memory wizard decision trail steps editable back',
    summary: 'Working memory drops between wizard screens. Step forward below — earlier answers stay visible and clickable above the active question.',
  },
  {
    id: 'adhd-capture',
    shortLabel: 'Capture-first',
    title: 'Zero-friction capture and a cap of five',
    icon: 'plus',
    keywords: 'task initiation decision paralysis quick add inbox cap now later chunking empty state',
    summary: 'Save a task with one field and press Enter, tag it later right on the row, and keep the visible list capped to a calm working set.',
  },
  {
    id: 'adhd-sensory',
    shortLabel: 'Sensory profile',
    title: 'One sensory dial and clean completion',
    icon: 'sliders',
    keywords: 'sound motion color haptics quiet balanced tactile dopamine complete cue burst coalescing',
    summary: 'Switch Quiet, Balanced, or Tactile to coordinate colour, motion, and audio together — and test burst coalescing with Z to undo.',
  },
  {
    id: 'adhd-time',
    shortLabel: 'Human time',
    title: 'Concrete time anchors before raw dates',
    icon: 'clock',
    keywords: 'time blindness relative duration estimate progress ring',
    summary: 'Flip Human anchors vs. Raw dates and step the focus ring to see how concrete time ("in 35 min") reduces time blindness.',
  },
  {
    id: 'adhd-waits',
    shortLabel: 'Non-trapping waits',
    title: 'Three wait thresholds that never lock the screen',
    icon: 'waiting',
    keywords: 'loading threshold background export progress wait',
    summary: 'Test Fast (180 ms, zero chrome), Medium (1.2 s), and Long (5 s, backgroundable) while keeping your notes editable.',
  },
  {
    id: 'adhd-calm-focus',
    shortLabel: 'Shame-free focus',
    title: 'Shame-free backlogs and a focus shield',
    icon: 'focus',
    keywords: 'rsd rejection sensitivity overdue backlog validation blur distraction shield focus mode',
    summary: 'Turn Focus shield on and simulate pings: counts stay calm, overdue items avoid destructive red, and held digests wait quietly in Inbox.',
  },
  {
    id: 'adhd-still-frame',
    shortLabel: 'Still frame',
    title: 'The frame holds still, the content changes',
    icon: 'layout',
    keywords: 'r14 frame anchors head tools filter search chips list jump shift orientation return anchor',
    summary: 'Filter, search and tick a task in both versions. In one the head grows and the list jumps; in the other only the rows change, and the readout stays at 0 px.',
  },
  {
    id: 'adhd-glance-list',
    shortLabel: 'List at a glance',
    title: 'A list read at a glance',
    icon: 'tasks',
    keywords: 'list rows same height ledger columns divided card group sticky heading declutter scan tasks',
    summary: 'The same tasks twice. Before: every detail on every row, each row its own shape. After: one height, two answers in fixed columns, a heading that stays while you scroll.',
  },
]

export const findAdhdFlow = (id: string) => ADHD_FLOWS.find((flow) => flow.id === id)

export const VIEWS = [
  ...BASE_RULES_CHAPTERS,
  ...BASE_PARTS_CHAPTERS,
  ...BASE_ENGINES_CHAPTERS,
  ...THEME_CHAPTERS,
  SHADERS,
  AGENTS_GUIDE,
] as const

export type ViewId = (typeof VIEWS)[number]['id']
// Preserves legacy guide links and bookmarks from earlier showcase layouts.
export type ViewTarget = ViewId | 'practices' | 'examples' | 'prototypes'

export type Demo<Id extends string = string> = {
  readonly id: Id
  readonly title: string
  readonly description: string
  readonly importSnippet?: string
  readonly keywords?: string
}

type DemoGroup<Id extends string = string> = {
  readonly label: string
  readonly icon: IconName
  readonly items: readonly Demo<Id>[]
}

const GROUPS = {
  primitives: [
    { label: 'Actions and selection', icon: 'check', items: [
      { id: 'button', title: 'Button', description: 'Primary, outline, ghost, destructive, morph, hold-to-fill, pop, glass, and explained disabled actions', importSnippet: "import { Button } from '@acaprino/sigrid/primitives'", keywords: 'primary outline secondary ghost destructive loading morph hold pop heart glass disabledReason' },
      { id: 'toggle-group', title: 'ToggleGroup', description: 'Segmented switches with sliding active pill', importSnippet: "import { ToggleGroup, ToggleGroupItem } from '@acaprino/sigrid/primitives'", keywords: 'segmented control toggle' },
      { id: 'checkbox', title: 'Checkbox', description: 'Checked, unchecked, and indeterminate selection boxes', importSnippet: "import { Checkbox } from '@acaprino/sigrid/primitives'", keywords: 'check indeterminate' },
      { id: 'switch', title: 'Switch', description: 'Immediate boolean toggles with optional bouncy spring physics and large tactile track', importSnippet: "import { Switch } from '@acaprino/sigrid/primitives'", keywords: 'toggle boolean bouncy spring large' },
      { id: 'tabs', title: 'Tabs', description: 'In-page view switcher with animated indicator', importSnippet: "import { Tabs, TabsList, TabsTrigger, TabsContent } from '@acaprino/sigrid/primitives'", keywords: 'TabsList TabsTrigger TabsContent' },
      { id: 'slide-to-confirm', title: 'SlideToConfirm', description: 'Drag-to-confirm pill with spring snap-back and keyboard commit for high-stakes actions', importSnippet: "import { SlideToConfirm } from '@acaprino/sigrid/primitives'", keywords: 'slide swipe confirm drag checkout payment destructive' },
    ] },
    { label: 'Fields', icon: 'rename', items: [
      { id: 'input', title: 'Input and Textarea', description: 'Single-line, monospace, and auto-growing text inputs', importSnippet: "import { Input, Textarea } from '@acaprino/sigrid/primitives'", keywords: 'text field mono' },
      { id: 'select', title: 'Select', description: 'Dropdowns with groups, tags and a bottom sheet on mobile', importSnippet: "import { Select } from '@acaprino/sigrid/primitives'", keywords: 'dropdown picker options tags badges' },
      { id: 'combobox', title: 'Combobox', description: 'Select a person by typing or searching a directory', importSnippet: "import { Combobox } from '@acaprino/sigrid/primitives'", keywords: 'autocomplete picker field' },
      { id: 'radio', title: 'RadioGroup', description: 'Single-choice lists in vertical or horizontal layouts', importSnippet: "import { RadioGroup, RadioGroupItem } from '@acaprino/sigrid/primitives'", keywords: 'radio choice selection' },
      { id: 'slider', title: 'Slider', description: 'Adjust a value by key or drag with an optional readout above the thumb', importSnippet: "import { Slider } from '@acaprino/sigrid/primitives'", keywords: 'range continuous valueBubble formatValue' },
      { id: 'number-field', title: 'NumberField', description: 'Set a small quantity with minus and plus buttons, or type it', importSnippet: "import { NumberField } from '@acaprino/sigrid/primitives'", keywords: 'stepper counter quantity number increment decrement minus plus spinbutton' },
      { id: 'pin-input', title: 'PinInput', description: 'Segmented OTP and PIN verification code input with shake-on-error recoil', importSnippet: "import { PinInput } from '@acaprino/sigrid/primitives'", keywords: 'otp pin code verification 2fa shake error recoil' },
      { id: 'swatches', title: 'Swatches', description: 'Accessible radio swatch grid for choosing a colour', importSnippet: "import { Swatches } from '@acaprino/sigrid/primitives'", keywords: 'color colour picker palette' },
    ] },
    { label: 'Tactile controls', icon: 'settings', items: [
      { id: 'rotary-dial', title: 'RotaryDial', description: 'Turn or use the keyboard to set a precise value', importSnippet: "import { RotaryDial } from '@acaprino/sigrid/primitives'", keywords: 'rotary dial Stringers Tactile controls' },
      { id: 'ruler-slider', title: 'RulerSlider', description: 'A graduated scale with a unit readout', importSnippet: "import { RulerSlider } from '@acaprino/sigrid/primitives'", keywords: 'ruler slider Stringers Tactile controls' },
      { id: 'wheel-picker', title: 'WheelPicker', description: 'Snap a single choice into the centre of a wheel', importSnippet: "import { WheelPicker } from '@acaprino/sigrid/primitives'", keywords: 'wheel picker Stringers Tactile controls' },
      { id: 'rating', title: 'Rating', description: 'Preview and select fractional star ratings', importSnippet: "import { Rating } from '@acaprino/sigrid/primitives'", keywords: 'rating Stringers Tactile controls' },
    ] },
    { label: 'Surfaces and feedback', icon: 'layers', items: [
      { id: 'menu', title: 'DropdownMenu', description: 'Contextual menus with shortcuts, checks, and submenus', importSnippet: "import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@acaprino/sigrid/primitives'", keywords: 'menu actions DropdownMenuHeader account' },
      { id: 'popover', title: 'Popover and Tooltip', description: 'Anchored floating content and delayed keyboard/hover hints', importSnippet: "import { Popover, PopoverTrigger, PopoverContent, Tooltip } from '@acaprino/sigrid/primitives'", keywords: 'hint floating overlay' },
      { id: 'sheet', title: 'Sheet', description: 'Draggable side or bottom panels with spring settle', importSnippet: "import { Sheet, SheetTrigger, SheetContent } from '@acaprino/sigrid/primitives'", keywords: 'SheetContent side panel overlay drawer' },
      { id: 'badge', title: 'Badge', description: 'Compact semantic status, neutral, and spot pills', importSnippet: "import { Badge } from '@acaprino/sigrid/primitives'", keywords: 'pill status label tag' },
      { id: 'kbd', title: 'Kbd, Shortcut and KeyHints', description: 'Plain or boxed keyboard hints and live footer KeyHints hidden on touch phones', importSnippet: "import { Kbd, Shortcut } from '@acaprino/sigrid/primitives'", keywords: 'keyboard keycap keys hint KeyHints footer shortcuts' },
      { id: 'progress', title: 'Progress', description: 'Linear bars, rings, and segmented completion tracks', importSnippet: "import { Progress, ProgressRing, ProgressSegments } from '@acaprino/sigrid/primitives'", keywords: 'ProgressRing ProgressSegments bar indeterminate clock' },
      { id: 'skeleton', title: 'Skeleton and Loading', description: 'Calm placeholders that hold geometry while loading', importSnippet: "import { Skeleton, Loading } from '@acaprino/sigrid/primitives'", keywords: 'placeholder loading wait busy' },
      { id: 'composition', title: 'Cards, headings and separators', description: 'Raised Card surfaces, Heading sizes, Dot, Picture, and Separator', importSnippet: "import { Card, Heading, Separator, Dot, Picture } from '@acaprino/sigrid/primitives'", keywords: 'Card Heading Dot Separator Picture media photo image feed pressed chevron summary' },
      { id: 'avatar', title: 'Avatar', description: 'User photos and monogram initials', importSnippet: "import { Avatar } from '@acaprino/sigrid/primitives'", keywords: 'person profile photo initials' },
      { id: 'logo', title: 'Logo', description: 'External service or brand marks with icon fallback', importSnippet: "import { Logo } from '@acaprino/sigrid/primitives'", keywords: 'service brand image fallback' },
    ] },
    { label: 'Motion and materials', icon: 'layers', items: [
      { id: 'motion-text', title: 'MotionText', description: 'Change words, characters or split-flap digits', importSnippet: "import { MotionText } from '@acaprino/sigrid/primitives'", keywords: 'motion text Stringers Motion and materials' },
      { id: 'dot-matrix', title: 'DotMatrix', description: 'Show custom data in a programmable matrix of dots', importSnippet: "import { DotMatrix } from '@acaprino/sigrid/primitives'", keywords: 'dot matrix Stringers Motion and materials' },
      { id: 'milestone', title: 'Milestone', description: 'A brief particle burst when a goal is reached', importSnippet: "import { Milestone } from '@acaprino/sigrid/primitives'", keywords: 'milestone Stringers Motion and materials' },
      { id: 'material-surface', title: 'MaterialSurface', description: 'Paper, mesh, silk, Ember glow, Fibra and Node pulse with static fallbacks', importSnippet: "import { MaterialSurface } from '@acaprino/sigrid/primitives'", keywords: 'material surface WebGL shader EmberGlow Fibra Stringers Node pulse graph grafo nodi Motion and materials' },
      { id: 'voice-orb', title: 'VoiceOrb', description: 'A level meter for voice or processing activity', importSnippet: "import { VoiceOrb } from '@acaprino/sigrid/primitives'", keywords: 'voice orb Stringers Motion and materials' },
      { id: 'silk-stage', title: 'SilkStage', description: 'Silk in the app’s colour behind a whole screen, lifted by a voice', importSnippet: "import { SilkStage } from '@acaprino/sigrid/primitives'", keywords: 'silk stage background voice level Motion and materials' },
      { id: 'frame-surface', title: 'FrameSurface', description: 'Remote/interactive canvas preview host with pointer mapping', importSnippet: "import { FrameSurface } from '@acaprino/sigrid/primitives'", keywords: 'preview host frame' },
    ] },
    { label: 'Composition and data', icon: 'layout', items: [
      { id: 'layout', title: 'Layout primitives', description: 'Column, Cluster, Split, Grid, Cell, Section, and ScrollArea', importSnippet: "import { Column, Cluster, Split, Grid, Cell, Section, ScrollArea } from '@acaprino/sigrid/primitives'", keywords: 'Column Cluster Split Grid Cell Spacer Section ScrollArea Page Text TextList' },
      { id: 'table', title: 'Table', description: 'Clean tabular rows with numeric alignment and headers', importSnippet: "import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@acaprino/sigrid/primitives'", keywords: 'static tabular rows columns' },
      { id: 'sparkline', title: 'Sparkline and Sparkbars', description: 'Compact pure-SVG line, area, bar and win/loss trends', importSnippet: "import { Sparkline, Sparkbars } from '@acaprino/sigrid/primitives'", keywords: 'line bar win loss trend data metric sparkbars' },
    ] },
  ],
  components: [
    { label: 'Media and covers', icon: 'image', items: [
      { id: 'avatar-group', title: 'AvatarGroup and GeneratedAvatar', description: 'Overlapping team portraits or a single portrait from a saved seed', importSnippet: "import { AvatarGroup } from '@acaprino/sigrid/components'\nimport { GeneratedAvatar } from '@acaprino/sigrid/avatar-picker'", keywords: 'photos team members' },
      { id: 'media-grid', title: 'ChipStrip and MediaGrid', description: 'Filter covers with chips and browse the same results in a grid, list, mosaic or masonry layout', importSnippet: "import { ChipStrip, MediaGrid } from '@acaprino/sigrid/components'", keywords: 'media grid Stringers Media and covers ChipStrip Lightbox' },
      { id: 'media-card', title: 'MediaCard', description: 'One accessible poster target with a high contrast caption', importSnippet: "import { MediaCard } from '@acaprino/sigrid/components'", keywords: 'media card Stringers Media and covers' },
      { id: 'media-shelf', title: 'MediaShelf', description: 'A row of covers with scroll snapping and paging', importSnippet: "import { MediaShelf } from '@acaprino/sigrid/components'", keywords: 'media shelf Stringers Media and covers' },
      { id: 'media-stage', title: 'MediaStage', description: 'Live media and tools anchored at the edges', importSnippet: "import { MediaStage } from '@acaprino/sigrid/components'", keywords: 'media stage Stringers Media and covers' },
      { id: 'media-hero', title: 'MediaHero', description: 'The one thing a screen is about: its picture, its name, what to do with it and the rest on a sheet', importSnippet: "import { MediaHero } from '@acaprino/sigrid/components'", keywords: 'hero photo dish meal product cover sheet screen' },
      { id: 'image-compare', title: 'ImageCompare', description: 'Compare aligned images with a movable divider', importSnippet: "import { ImageCompare } from '@acaprino/sigrid/components'", keywords: 'image compare Stringers Media and covers' },
      { id: 'flip-card', title: 'FlipCard', description: 'Turn a card while keeping each side and its controls in place', importSnippet: "import { FlipCard } from '@acaprino/sigrid/components'", keywords: 'flip card Stringers Motion and materials' },
      { id: 'card-carousel', title: 'CardCarousel', description: 'Horizontal card stacks with touch momentum and paging', importSnippet: "import { CardCarousel } from '@acaprino/sigrid/components'", keywords: 'carousel cards fan stack invites photo swipe browse' },
      { id: 'lightbox', title: 'Lightbox', description: 'Full-screen image viewer with shared-element expansion', importSnippet: "import { Lightbox } from '@acaprino/sigrid/components'", keywords: 'image gallery zoom' },
      { id: 'audio-player', title: 'AudioPlayer and Transcript', description: 'Play a recording and jump to a passage of its transcript', importSnippet: "import { AudioPlayer, Transcript } from '@acaprino/sigrid/components'", keywords: 'seek voice audio playback' },
    ] },
    { label: 'Forms and picking', icon: 'rename', items: [
      { id: 'form-field', title: 'FormField and FieldGroup', description: 'Labelled inputs, validation, collapsible groups and width-based details', importSnippet: "import { FormField, FieldGroup, FieldRow, FieldDefaults } from '@acaprino/sigrid/components'", keywords: 'label error validation help FieldGroup FieldRow quiet mobile inset form' },
      { id: 'pickers', title: 'Pickers and search', description: 'SearchField, InputGroup, CopyButton, and Disclosure', importSnippet: "import { SearchField, InputGroup, CopyButton, Disclosure } from '@acaprino/sigrid/components'", keywords: 'SearchField InputGroup InputGroupPills pills CopyButton Disclosure' },
      { id: 'adaptive-details', title: 'Row actions and summaries', description: 'Compare Base, Ashfall and Meridian on the same report', importSnippet: "import { CopyButton, Disclosure, ItemList, ItemRow } from '@acaprino/sigrid/components'", keywords: 'rowActions contextualActions summaryWhen adaptive details theme defaults override' },
      { id: 'searchable-select', title: 'SearchableSelect', description: 'Filterable dropdown picker for long option lists', importSnippet: "import { SearchableSelect } from '@acaprino/sigrid/components'", keywords: 'filter options dropdown value form' },
      { id: 'color-picker', title: 'ColorPicker', description: 'Interactive colour area, hue rail, swatches, and hex input', importSnippet: "import { ColorPicker } from '@acaprino/sigrid/components'", keywords: 'color colour picker palette hex eyedropper swatches harmony' },
      { id: 'color-fan', title: 'ColorFan', description: 'Spread a deck of colour cards and pick a shade', importSnippet: "import { ColorFan } from '@acaprino/sigrid/components'", keywords: 'colour color swatch fan deck paint palette shades picker mazzetta ventaglio' },
      { id: 'emoji-picker', title: 'EmojiPicker', description: 'Flexible emoji, Sigrid icon-set, and custom symbol picker with search, categories, skin tones, and recents', importSnippet: "import { EmojiPicker, EmojiPickerValue } from '@acaprino/sigrid/components'", keywords: 'emoji icon picker chooser reactions shortcode skin tone custom set symbols' },
      { id: 'filter-bar', title: 'FilterBar and FilterPopover', description: 'Wrapping search, compact quick filters, compound rules and clear-all', importSnippet: "import { FilterBar, FilterPopover } from '@acaprino/sigrid/components'", keywords: 'filter bar popover search rules query compound table' },
      { id: 'file-drop', title: 'FileDrop', description: 'Accessible drag-and-drop and click file picker with MIME, size, and error states', importSnippet: "import { FileDrop } from '@acaprino/sigrid/components'", keywords: 'file drop upload drag zone picker accept bytes' },
      { id: 'date', title: 'Calendar and dates', description: 'Locale-aware Calendar, DateField, DateTimeField, and DateRangeField', importSnippet: "import { Calendar, DateField, DateTimeField, DateRangeField } from '@acaprino/sigrid/components'", keywords: 'Calendar DateField DateTimeField DateRangeField' },
      { id: 'fields', title: 'Chips and duration', description: 'Multi-value ChipsInput and structured DurationField', importSnippet: "import { ChipsInput, DurationField } from '@acaprino/sigrid/components'", keywords: 'ChipsInput DurationField tags' },
    ] },
    { label: 'Feedback and decisions', icon: 'tasks', items: [
      { id: 'speed-dial', title: 'SpeedDial', description: 'Vertical or radial plus-to-close trigger fanning 2 to 5 labelled quick actions with staggered spring motion', importSnippet: "import { SpeedDial } from '@acaprino/sigrid/components'", keywords: 'fab plus menu quick add actions speed dial' },
      { id: 'steps', title: 'Steps', description: 'Vertical and responsive horizontal progress paths', importSnippet: "import { Steps } from '@acaprino/sigrid/components'", keywords: 'stepper progress pipeline compact status icons' },
      { id: 'save-status', title: 'Save status', description: 'Save status with failure details and retry', importSnippet: "import { SaveStatus } from '@acaprino/sigrid/components'", keywords: 'saved document retry autosave error' },
      { id: 'toasts', title: 'Toasts', description: 'Stacked notices with Undo actions and Z shortcut support', importSnippet: "import { Toasts } from '@acaprino/sigrid/components'", keywords: 'notices undo snackbar' },
      { id: 'empty', title: 'Empty', description: 'Calm zero-states with one clear next action', importSnippet: "import { Empty } from '@acaprino/sigrid/components'", keywords: 'empty state zero state' },
      { id: 'note', title: 'Note', description: 'Inline messages with optional diagnostic details and visible recovery, and work in progress told apart from done and failed', importSnippet: "import { Note } from '@acaprino/sigrid/components'", keywords: 'callout alert banner inline progress pending waiting queued in corso attesa' },
      { id: 'overlays', title: 'Dialog', description: 'Modal, draggable, scrolling, and non-modal dialogs', importSnippet: "import { Dialog } from '@acaprino/sigrid/components'", keywords: 'modal drawer overlay DialogRoot' },
      { id: 'confirm', title: 'ConfirmDialog', description: 'Explicit confirmation for irreversible destructive actions', importSnippet: "import { ConfirmDialog } from '@acaprino/sigrid/components'", keywords: 'destructive confirm modal' },
      { id: 'permission-request', title: 'PermissionRequest', description: 'Structured allow/deny approval cards with scope choices, an expiry, a hold to confirm and nine outcomes', importSnippet: "import { PermissionRequest } from '@acaprino/sigrid/components'", keywords: 'permission allow deny firewall host network approval request scope expire renew hold receipt status' },
      { id: 'snapshot-card', title: 'SnapshotCard', description: 'Keep the previous reading and its time while fetching fresh data', importSnippet: "import { SnapshotCard } from '@acaprino/sigrid/components'", keywords: 'reading updated refresh stale loading missing values' },
      { id: 'comparison-list', title: 'ComparisonList', description: 'Compare offers and explain differences across two or three measures', importSnippet: "import { ComparisonList } from '@acaprino/sigrid/components'", keywords: 'compare prices rates columns offers differences' },
      { id: 'change-summary', title: 'ChangeSummary', description: 'Compact metric and scan delta rows with direction marks', importSnippet: "import { ChangeSummary } from '@acaprino/sigrid/components'", keywords: 'change summary delta scan diff inventory metrics trend' },
      { id: 'tool-call-card', title: 'ToolCallCard and ToolCallGroup', description: 'Expandable JSON tool cards folded under one quiet summary row', importSnippet: "import { ToolCallCard, ToolCallGroup } from '@acaprino/sigrid/components'", keywords: 'tool call card group json arguments result retry agent' },
    ] },
    { label: 'AI and documents', icon: 'ai', items: [
      { id: 'conversation', title: 'Conversation and PromptInput', description: 'Follow replies, compose messages, and queue or steer while busy', importSnippet: "import { Conversation, PromptInput } from '@acaprino/sigrid/components'", keywords: 'chat thread stream prompt queue steer busy' },
      { id: 'inquiry', title: 'Inquiry', description: 'Human-in-the-loop card pausing an agent turn for editable fields, free-text answers or single and multiple choices', importSnippet: "import { Inquiry } from '@acaprino/sigrid/components'", keywords: 'human in the loop human-in-the-loop hil hitl chat inquire text multiple choice agent question pause resume umano domanda scelta' },
      { id: 'chain-of-thought', title: 'ChainOfThought and Reasoning', description: 'Inspect step-by-step agent reasoning traces, consulted sources and thinking time', importSnippet: "import { ChainOfThought, Reasoning } from '@acaprino/sigrid/components'", keywords: 'cot chain of thought thinking reasoning steps sources agent' },
      { id: 'action-checklist', title: 'ActionChecklist', description: 'Editable rollout and plan checklist with locked steps, inline additions and safe confirmation', importSnippet: "import { ActionChecklist } from '@acaprino/sigrid/components'", keywords: 'ActionChecklist checklist plan rollout steps editable locked add confirm piano step modificabile lista controllo bloccato' },
      { id: 'artifact-card', title: 'ArtifactCard', description: 'Summary card for a generated document, code, table or diagram with status badge and open, download or copy actions', importSnippet: "import { ArtifactCard } from '@acaprino/sigrid/components'", keywords: 'ArtifactCard artifact document code table diagram download open copy drafting ready updated error artefatto documento codice tabella diagramma scarica apri copia' },
      { id: 'action-receipt', title: 'ActionReceipt', description: 'Host-owned receipt for a completed autonomous action with outcome status, expandable facts, open and safe async Undo', importSnippet: "import { ActionReceipt } from '@acaprino/sigrid/components'", keywords: 'ActionReceipt receipt autonomous action completed done partial failed undone undo host facts ricevuta azione completata undo annulla esito' },
      { id: 'model-selector', title: 'ModelSelector and sources', description: 'Choose a model, reasoning level and sources within a token budget', importSnippet: "import { ModelSelector, ContextMeter, ContextPicker } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut ModelSelector ContextMeter ContextPicker' },
      { id: 'response-branches', title: 'ResponseBranches, ResponseFeedback', description: 'Compare drafts and keep a separate vote for each response', importSnippet: "import { ResponseBranches, ResponseFeedback } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut ResponseBranches ResponseFeedback' },
      { id: 'token-alternatives', title: 'TokenAlternatives', description: 'Pick alternate words with model probabilities and copy the result', importSnippet: "import { TokenAlternatives } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut TokenAlternatives' },
      { id: 'cited-answer', title: 'CitedAnswer and sources', description: 'Inspect the passages behind each claim and open the source list', importSnippet: "import { CitedAnswer, Citation, SourceList, SourceExcerpt } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut CitedAnswer Citation SourceList SourceExcerpt' },
      { id: 'document-search', title: 'DocumentSearch', description: 'Find literal matches in a document and step through the excerpts', importSnippet: "import { DocumentSearch } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut DocumentSearch' },
      { id: 'text-diff', title: 'TextDiff', description: 'Compare two versions of prose with inline insertions and deletions', importSnippet: "import { TextDiff } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut TextDiff' },
      { id: 'extraction-field', title: 'ExtractionField', description: 'Verify a field against its source and correct an extraction error', importSnippet: "import { ExtractionField } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut ExtractionField' },
      { id: 'redaction-preview', title: 'RedactionPreview', description: 'Replace detected personal data with numbered placeholders in plain text', importSnippet: "import { RedactionPreview } from '@acaprino/sigrid/components'", keywords: 'AI document Kokonut RedactionPreview' },
    ] },
    { label: 'Content and navigation', icon: 'structure', items: [
      { id: 'item-rows', title: 'ItemRow, ItemList and SwipeRow', description: 'Group summaries, contextual actions, badges and touch swipe', importSnippet: "import { ItemList, ItemRow, ItemGroup, SwipeRow } from '@acaprino/sigrid/components'", keywords: 'rows grouped sections list swipe SwipeRow plain chevron' },
      { id: 'hover-card', title: 'HoverCard', description: 'Preview popovers for people, links, or records on hover/focus', importSnippet: "import { HoverCard } from '@acaprino/sigrid/components'", keywords: 'interactive preview contact popover hover focus touch' },
      { id: 'description-rows', title: 'DescriptionList and SettingRow', description: 'Metadata and settings with optional details and a closed summary', importSnippet: "import { DescriptionList, SettingRow } from '@acaprino/sigrid/components'", keywords: 'description settings preference details' },
      { id: 'overflow-list', title: 'OverflowList', description: 'Auto-measuring chip and tag lists with +N overflow count', importSnippet: "import { OverflowList } from '@acaprino/sigrid/components'", keywords: 'truncate count chips metadata' },
      { id: 'markdown', title: 'Markdown and labels', description: 'Safe MarkdownBlocks, InlineMarkdown, Prose, and tag hues', importSnippet: "import { MarkdownBlocks, InlineMarkdown, Prose } from '@acaprino/sigrid/components'", keywords: 'MarkdownBlocks InlineMarkdown Prose tag hues callout admonition note tip warning nested list image figure' },
      { id: 'html-file-viewer', title: 'HtmlFileViewer', description: 'Preview a local HTML file or string in a sandbox and copy the original source', importSnippet: "import { HtmlFileViewer } from '@acaprino/sigrid/components'", keywords: 'html htm file viewer sandbox source preview markup offline FileDrop' },
      { id: 'action-keys', title: 'ActionKeys', description: 'Choose one target with stable shortcut hints, arrows and an overflow menu', importSnippet: "import { ActionKeys } from '@acaprino/sigrid/components'", keywords: 'shortcut keys keyboard row tasti rapidi scelta destinazione' },
      { id: 'action-matrix', title: 'ActionMatrix', description: 'Pick an intersection by row and column, then open its details', importSnippet: "import { ActionMatrix } from '@acaprino/sigrid/components'", keywords: 'two axes keyboard grid cell selezione griglia matrice azioni' },
      { id: 'hub-grid', title: 'HubGrid', description: 'Equal-weight destination tiles for home and wallet hubs', importSnippet: "import { HubGrid } from '@acaprino/sigrid/components'", keywords: 'hub home tiles grid services wallet navigation' },
      { id: 'on-this-page', title: 'OnThisPage', description: 'Scroll-tracking heading outline for long reading pages', importSnippet: "import { OnThisPage } from '@acaprino/sigrid/components'", keywords: 'table of contents toc anchor heading reading navigation' },
      { id: 'article', title: 'Article and wiki parts', description: 'ArticleHeader, PullQuote, Infobox, Footnotes, and PageTurn', importSnippet: "import { ArticleHeader, PullQuote, Infobox, Footnotes, PageTurn } from '@acaprino/sigrid/components'", keywords: 'ArticleHeader PullQuote TextColumns Footnotes FootnoteRef Infobox PageTurn ReadingLayout Prose wiki article page reading columns lead kicker byline' },
      { id: 'swipe-pager', title: 'SwipePager', description: 'Vertical swipe paging for focused single-item feeds', importSnippet: "import { SwipePager } from '@acaprino/sigrid/components'", keywords: 'vertical swipe pages clips feed navigation' },
      { id: 'tree', title: 'Tree', description: 'Keyboard-navigable hierarchies with lazy loading and filtering', importSnippet: "import { Tree } from '@acaprino/sigrid/components'", keywords: 'TreeNode files hierarchy folder' },
      { id: 'virtual-list', title: 'VirtualList and VirtualConversation', description: 'Windowed list rendering tens of thousands of rows smoothly', importSnippet: "import { VirtualList, VirtualConversation } from '@acaprino/sigrid/virtual'", keywords: 'long list virtualized' },
      { id: 'reorder', title: 'ReorderList', description: 'Drag-and-drop and keyboard-accessible sortable lists', importSnippet: "import { ReorderList } from '@acaprino/sigrid/reorder'", keywords: 'drag drop sortable' },
    ] },
    { label: 'Charts and diagrams', icon: 'stats', items: [
      { id: 'statistical-charts', title: 'Statistical charts', description: 'Harmony-aware Line, Bar, Combo, Donut, and RadialGauge charts with series isolation and 100% stacking', importSnippet: "import { LineChart, BarChart, ComboChart, PieChart, RadialGauge } from '@acaprino/sigrid/chart'", keywords: 'LineChart BarChart ComboChart ChartLegend ChartTooltip PieChart line area bar combo composed second axis band pie donut radial gauge time series target reference chart percent stack cross filter' },
      { id: 'bar-list', title: 'BarList', description: 'Ranked horizontal proportional bars with inline labels and tabular figures', importSnippet: "import { BarList } from '@acaprino/sigrid/components'", keywords: 'bar list ranking top pages leaderboard proportional horizontal bars' },
      { id: 'category-bar', title: 'CategoryBar', description: 'Multi-segment proportion and threshold bars with reading markers', importSnippet: "import { CategoryBar } from '@acaprino/sigrid/components'", keywords: 'category bar segmented meter quota threshold marker breakdown' },
      { id: 'tracker', title: 'Tracker', description: 'Single-row temporal status and uptime strips across checks or days', importSnippet: "import { Tracker } from '@acaprino/sigrid/components'", keywords: 'tracker uptime sla status timeline incidents blocks' },
      { id: 'treemap', title: 'Treemap', description: 'Proportional part-to-whole tiles, FileMap views of a repository by kind or state, and agents at work on its files', importSnippet: "import { Treemap, FileMap } from '@acaprino/sigrid/chart'", keywords: 'chart share weight part whole tiles proportion languages FileMap repository map files state coverage agents actors conflict changes' },
      { id: 'heatmap', title: 'Heatmap', description: 'Year-long contribution and streak activity calendars', importSnippet: "import { Heatmap } from '@acaprino/sigrid/chart'", keywords: 'chart calendar contribution graph activity matrix streak days weeks' },
      { id: 'geo-map', title: 'GeoMap', description: 'A map the app controls: a pin, a radius in metres, marks and streets given as data, usable with the keys alone', importSnippet: "import { GeoMap } from '@acaprino/sigrid/geo-map'", keywords: 'map geographic location place pin radius metres meters distance coordinates latitude longitude geofence area streets MapLibre' },
      { id: 'mermaid-diagram', title: 'MermaidDiagram and Markdown plugins', description: 'Mermaid diagrams in the theme colours, and plugins that draw fenced Markdown blocks', importSnippet: "import { MermaidDiagram, mermaidPlugin } from '@acaprino/sigrid/mermaid'", keywords: 'mermaid diagram flowchart sequence gantt plugin markdown fence fenced extension' },
    ] },
    { label: 'Files and code', icon: 'file', items: [
      { id: 'attachment-marks', title: 'AttachmentMarks', description: 'Show the number and kinds of files on a row', importSnippet: "import { AttachmentMarks } from '@acaprino/sigrid/components'", keywords: 'files links attachments' },
      { id: 'code-box', title: 'CodeBox', description: 'Read-only syntax-highlighted snippet box with tabs, diff marks, line numbers, wrap and expand', importSnippet: "import { CodeBox } from '@acaprino/sigrid/code'", keywords: 'codebox codeblock syntax highlight snippet copy diff tabs line numbers lezer syntax theme colours' },
      { id: 'overview-strip', title: 'OverviewStrip', description: 'Navigate a long buffer using a miniature view of the lines', importSnippet: "import { OverviewStrip } from '@acaprino/sigrid/terminal'", keywords: 'scroll terminal minimap' },
    ] },
  ],
  assemblies: [
    { label: 'AI and documents', icon: 'ai', items: [
      { id: 'chat', title: 'Chat and AI', description: 'AI agent chat with ArtCraft attachment previews and live editing, app cards, diagramPlugin diagrams, editable approvals, Inquiry pauses, ChainOfThought, live steering, and MatchReview, ActionChecklist, ArtifactCard, and ActionReceipt', importSnippet: "import { Chat } from '@acaprino/sigrid/assemblies'\nimport { Suggestions } from '@acaprino/sigrid/components'", keywords: 'WebCraft ChatAttachmentButton ChatDocumentAgent allegati documenti Chat Message Suggestions Reasoning ChainOfThought AgentTrail Inquiry PermissionRequest AgentSteering ToolCall ResponseStream diagramPlugin sigrid-diagram MatchReview ActionChecklist ArtifactCard ActionReceipt SnapshotCard ComparisonList streaming human in the loop human-in-the-loop hil hitl cot steer pause resume approval diagramma classificazione checklist artefatto ricevuta umano domanda scelta approvazione' },
      { id: 'prompt-template', title: 'PromptTemplate', description: 'Fill named variables once and reuse the expanded prompt', importSnippet: "import { PromptTemplate } from '@acaprino/sigrid/assemblies'", keywords: 'AI document Kokonut PromptTemplate' },
      { id: 'response-stream', title: 'ResponseStream', description: 'Streamed agent answer across writing, stopped, failed, and done states with steer/queued chips', importSnippet: "import { ResponseStream } from '@acaprino/sigrid/assemblies'", keywords: 'response stream agent ai streaming stop continue retry dismiss steer queued bend code' },
      { id: 'generative-ui', title: 'GenerativeSurface', description: 'Stream Sigrid panels and forms with details on demand and app-defined action rules', importSnippet: "import { GenerativeSurface, generativePlugin, SIGRID_GENERATIVE } from '@acaprino/sigrid/generative'", keywords: 'generative ui openui sigrid-ui streaming llm agent form chart markdown fence plugin tauri prompt parser core intent confirm popover sheet note banner' },
      { id: 'agent-steering', title: 'AgentSteering', description: 'Live agent plan steps, queued notes, and pause/steer controls', importSnippet: "import { AgentSteering } from '@acaprino/sigrid/assemblies'", keywords: 'agent run plan steps queue note interrupt pause steer' },
      { id: 'agent-trail', title: 'AgentTrail', description: 'Vertical execution trail with branching substeps and inline approval gates', importSnippet: "import { AgentTrail } from '@acaprino/sigrid/assemblies'", keywords: 'agent trail phases steps substeps approval gate waiting' },
      { id: 'agent-handoff', title: 'AgentHandoff', description: 'Multi-agent relay showing transferred items, lost context, resume commands and forward assignment', importSnippet: "import { AgentHandoff } from '@acaprino/sigrid/assemblies'", keywords: 'agent handoff relay transfer subagent lost context resume command' },
      { id: 'trace-waterfall', title: 'TraceWaterfall', description: 'Hierarchical span timeline with cost/token roll-ups, slowest call tagging and span inspector', importSnippet: "import { TraceWaterfall } from '@acaprino/sigrid/assemblies'", keywords: 'trace waterfall span timeline latency cost tokens llm tool' },
      { id: 'document-assistant', title: 'DocumentAssistant', description: 'Search selected passages locally or connect an abortable model adapter', importSnippet: "import { DocumentAssistant } from '@acaprino/sigrid/assemblies'", keywords: 'AI document Kokonut DocumentAssistant' },
      { id: 'revision-review', title: 'RevisionReview', description: 'Accept, reject and undo suggestions against an original document', importSnippet: "import { RevisionReview } from '@acaprino/sigrid/assemblies'", keywords: 'AI document Kokonut RevisionReview' },
      { id: 'extraction-review', title: 'ExtractionReview', description: 'Check extracted fields against evidence and copy verified JSON', importSnippet: "import { ExtractionReview } from '@acaprino/sigrid/assemblies'", keywords: 'AI document Kokonut ExtractionReview' },
      { id: 'match-review', title: 'MatchReview', description: 'Review and confirm AI-suggested classifications or mappings with confidence labels, filters and batch validation', importSnippet: "import { MatchReview } from '@acaprino/sigrid/assemblies'", keywords: 'MatchReview matcher classification mapping category confidence corrected unmatched batch confirm classificazione abbinamento categoria confidenza mappatura' },
      { id: 'redaction-review', title: 'RedactionReview', description: 'Review and mask plain text locally before sharing it', importSnippet: "import { RedactionReview } from '@acaprino/sigrid/assemblies'", keywords: 'AI document Kokonut RedactionReview' },
    ] },
    { label: 'Workflows and communication', icon: 'inbox', items: [
      { id: 'run-timeline', title: 'RunTimeline', description: 'Steps of a run on a time scale with the present, what is still to do and where the time went', importSnippet: "import { RunTimeline } from '@acaprino/sigrid/assemblies'", keywords: 'run timeline steps pipeline progress plan gantt critical path duration phases lanes' },
      { id: 'decision-inbox', title: 'DecisionInbox', description: 'Open a request or use a quick answer. See changes and decisions together in Chat', importSnippet: "import { DecisionInbox } from '@acaprino/sigrid/assemblies'", keywords: 'decision inbox triage approve replace remove choices queue while away summary return riepilogo mentre non c’eri' },
      { id: 'lines-composer', title: 'LinesComposer', description: 'Fast multi-line inbox capture with inline commands and marks', importSnippet: "import { LinesComposer } from '@acaprino/sigrid/assemblies'", keywords: 'capture box lines dump inbox write many items Ctrl Enter commands marks' },
      { id: 'voice', title: 'Voice and audio', description: 'VoiceRecorder, TurntablePlayer, Waveform and LevelMeter', importSnippet: "import { VoiceRecorder, useVoiceRecorder, TurntablePlayer } from '@acaprino/sigrid/assemblies'", keywords: 'VoiceRecorder useVoiceRecorder ai voice capture review TurntablePlayer NowPlaying vinyl turntable Waveform LevelMeter microphone recording player speaker timestamp' },
      { id: 'dictation', title: 'Dictation', description: 'Speak instead of typing, on a card or a whole page, and see sentences become things in a list', importSnippet: "import { Dictation, useDictation } from '@acaprino/sigrid/assemblies'", keywords: 'useDictation microphone speech voice capture tasks brain dump words live transcript pause save silk wave halo page card' },
      { id: 'action-launcher', title: 'ActionLauncher', description: 'Find a project, choose a build target and run explicitly. Hold Alt in search to see Matrix. Use Ctrl+M to keep it open and F2 to recall a preset.', importSnippet: "import { ActionLauncher } from '@acaprino/sigrid/assemblies'", keywords: 'launcher quick access presets hold Alt avvio rapido scorciatoie preferiti' },
      { id: 'command-palette', title: 'CommandPalette', description: 'Keyboard-first Ctrl+K launcher with fuzzy matching, nested pages, context previews, secondary actions and async row status', importSnippet: "import { CommandPalette, CommandsProvider, useCommand } from '@acaprino/sigrid/assemblies'", keywords: 'Ctrl K search jump commands fuzzy nested pages recent async keyboard navigation' },
      { id: 'wizard', title: 'Wizard', description: 'Multi-step guided flows with ChoiceCards and focus management', importSnippet: "import { Wizard, ChoiceCards } from '@acaprino/sigrid/assemblies'", keywords: 'onboarding flow steps ChoiceCards' },
      { id: 'auth-form', title: 'AuthForm', description: 'Sign in, sign up, and magic link forms ready to wire', importSnippet: "import { AuthForm } from '@acaprino/sigrid/assemblies'", keywords: 'login sign in sign up magic link' },
      { id: 'contact-form', title: 'ContactForm', description: 'Support and feedback form with structured validation', importSnippet: "import { ContactForm } from '@acaprino/sigrid/assemblies'", keywords: 'contact support feedback email message modulo contatti assistenza' },
      { id: 'avatar-picker', title: 'Avatar picker', description: 'Deterministic portrait generator with shuffle coin', importSnippet: "import { AvatarPicker } from '@acaprino/sigrid/avatar-picker'", keywords: 'AvatarPicker portrait generated face profile name coin shuffle' },
      { id: 'swipe-deck', title: 'SwipeDeck', description: 'One-at-a-time card triage with drag and keyboard decisions', importSnippet: "import { SwipeDeck } from '@acaprino/sigrid/assemblies'", keywords: 'triage cards swipe stack' },
    ] },
    { label: 'Data and browsing', icon: 'structure', items: [
      { id: 'data-table', title: 'DataTable', description: 'Sort, resize and pin columns or select a range of rows by drag or keyboard', importSnippet: "import { DataTable } from '@acaprino/sigrid/table'", keywords: 'grid sort columns rows virtual virtualized treegrid table explorer resize width hide pin sticky DataSelection onRangeChange' },
      { id: 'widget-grid', title: 'Widget Grid', description: 'Spring-driven bento dashboard tiles with direct drag reorder and 2-to-6 column corner resize', importSnippet: "import { WidgetGrid } from '@acaprino/sigrid/widget-grid'", keywords: 'bento dashboard resize arrange cards widgets spring drag' },
      { id: 'kanban', title: 'Kanban Board', description: 'Board cards with optional contextual actions, keyboard and drag transfers', importSnippet: "import { Board, BoardCard } from '@acaprino/sigrid/assemblies'", keywords: 'Board BoardCard lanes columns cards drag reorder workflow' },
      { id: 'schedule', title: 'Schedule', description: 'Month, Week, Day, Agenda, and resource Timeline planner', importSnippet: "import { Schedule } from '@acaprino/sigrid/assemblies'", keywords: 'Schedule calendar google calendar events multi-day month week day agenda timeline rows resources rooms planner ScheduleEventItem ScheduleSpanBar ScheduleTimeBlock' },
      { id: 'diagram', title: 'Diagram', description: '14 UML diagrams, four C4 levels, DAGs, data flows and generic graphs', importSnippet: "import { Diagram } from '@acaprino/sigrid/graph'", keywords: 'UML C4 class object component composite structure package deployment profile use case activity state machine sequence communication interaction overview timing context container code DAG DFD graph SVG PNG diagramPlugin sigrid-diagram Codex Markdown React example architecture database dependency pipeline' },
      { id: 'graph', title: 'GraphCanvas', description: 'Node graphs and architecture diagrams: kinds in colour, areas, flows that run, a card on the chosen thing', importSnippet: "import { GraphCanvas } from '@acaprino/sigrid/graph'", keywords: 'nodes edges flow workflow state machine run path steps dagre GraphLegend architecture diagram colored kinds areas boundary groups details card' },
    ] },
    { label: 'Files and editing', icon: 'file', items: [
      { id: 'attachments', title: 'Attachments', description: 'Upload lists with blurred thumbnails, progress, and retry', importSnippet: "import { AttachmentsSection } from '@acaprino/sigrid/assemblies'", keywords: 'AttachmentsSection Thumbnail files' },
      { id: 'artcraft-document', title: 'ArtCraftDocument', description: 'Preview local PDF and Office files, edit a copy and run live agent tools on the same document', importSnippet: "import { ArtCraftDocument, ARTCRAFT_ACCEPT, ARTCRAFT_MAX_BYTES } from '@acaprino/sigrid/assemblies'", keywords: 'ArtCraft WebCraft WordCraft GridCraft DeckCraft PdfCraft document file viewer editor PDF Word Excel PowerPoint DOCX XLSX XLSM PPTX PPTM agent tools live editing undo copy' },
      { id: 'attachment-viewer', title: 'AttachmentViewer', description: 'Document and PDF preview overlay or inline pane with zoom, rotation and parallel scroll sync', importSnippet: "import { AttachmentViewer } from '@acaprino/sigrid/assemblies'", keywords: 'preview pdf overlay inline pane loading error zoom rotate scroll sync' },
      { id: 'rich-text', title: 'RichTextField', description: 'Formatted TipTap editor and email composer', importSnippet: "import { RichTextField } from '@acaprino/sigrid/rich-text'", keywords: 'editor tiptap EmailComposer paste format plain text' },
      { id: 'rich-text-editor', title: 'RichTextEditor', description: 'WYSIWYG HTML and Markdown editor with paste options, email toolbar, tables, images, links, search & replace and split view', importSnippet: "import { RichTextEditor } from '@acaprino/sigrid/rich-text'", keywords: 'wysiwyg html markdown editor tables images links find replace split source fullscreen ribbon toolbar paste format plain text email EMAIL_EDITOR_TOOLBAR' },
      { id: 'dock', title: 'Dock and ContextMenu', description: 'Split-pane tiling workspace tabs powered by Dockview', importSnippet: "import { Dock } from '@acaprino/sigrid/dock'", keywords: 'dockview split panes tabs tiling floating layout' },
      { id: 'terminal', title: 'Terminal', description: 'Live xterm.js console that keeps app shortcuts intact', importSnippet: "import { Terminal } from '@acaprino/sigrid/terminal'", keywords: 'xterm shell console' },
      { id: 'code', title: 'CodeView', description: 'Syntax-highlighted CodeMirror file viewer and editor', importSnippet: "import { CodeView } from '@acaprino/sigrid/code'", keywords: 'codemirror syntax editor' },
      { id: 'file-changes-review', title: 'FileChangesReview', description: 'Review unified diffs across files, inspect line totals and mark files as reviewed', importSnippet: "import { FileChangesReview } from '@acaprino/sigrid/code'", keywords: 'file changes review diff code review git patch pull request files changed revisione modifiche file codice' },
      { id: 'markdown-document', title: 'MarkdownDocument', description: 'Markdown document viewer with index, find in document, callouts and images, and a source editor with formatting tools, image upload and split preview', importSnippet: "import { MarkdownDocument } from '@acaprino/sigrid/markdown'", keywords: 'markdown md document viewer reader editor search find preview split outline handbook wiki readme callout admonition image upload paste drop' },
    ] },
  ],
  layouts: [
    { label: 'Frame and regions', icon: 'layout', items: [
      { id: 'theme-shell', title: 'FrameShell', description: 'Structural shell preset (Workspace, Suite, Workstation, HUD, Feed, Spaces, Focus, Reading, Scoreboard, Canvas, Studio, Sections, Workbench) orthogonal to any theme', importSnippet: "import { FrameShell } from '@acaprino/sigrid/layout'", keywords: 'FrameShell ThemeShell FRAME_PRESETS frame layout suite hud workstation workspace feed focus reading scoreboard canvas studio sections spaces workbench collection document tabs responsive AppShell' },
      { id: 'places', title: 'Places', description: 'Each place kept as it was left and ready before its first visit, so a change of place has no blank frame (R15)', importSnippet: "import { Places } from '@acaprino/sigrid/layout'", keywords: 'screens routes pages kept activity prepare skeleton loading native page change lazy R15 screen before data' },
      { id: 'cover-layout', title: 'CoverLayout', description: 'Full-bleed first screen with focal photo, headline, and bottom action sheet', importSnippet: "import { CoverLayout } from '@acaprino/sigrid/layout'", keywords: 'cover welcome splash onboarding hero photo first screen mobile' },
      { id: 'toolbar', title: 'Toolbar and TitleBar', description: 'Brand, breadcrumbs, actions, and window buttons', importSnippet: "import { TitleBar, Toolbar, ToolbarBrand, ToolbarButton } from '@acaprino/sigrid/layout'", keywords: 'ToolbarButton ToolbarBrand WindowControls' },
      { id: 'menubar', title: 'Menubar', description: 'Desktop File/Edit/View strip with arrow keys', importSnippet: "import { Menubar } from '@acaprino/sigrid/layout'", keywords: 'desktop file edit view commands keyboard' },
      { id: 'composition-panes', title: 'ContentSplit, SplitPane and MultiPane', description: 'Resize rows or columns, or open a tucked pane at different heights over the workspace', importSnippet: "import { ContentSplit, MultiPane, SplitPane } from '@acaprino/sigrid/layout'", keywords: 'list detail master panes width height vertical stacked multi-pane columns n-columns snapPoints Atlante' },
      { id: 'sidebar', title: 'Sidebar', description: 'Optional rail search, count indicators, current place and workspace switcher', importSnippet: "import { Sidebar, SidebarGroup, NavItem, WorkspaceSwitcher } from '@acaprino/sigrid/layout'", keywords: 'SidebarGroup SidebarRow SidebarAccount WorkspaceSwitcher account rail drawer filter focus' },
      { id: 'sidebar-controls', title: 'SidebarRow, SidebarAccount and DrawerButton', description: 'Workspace choice, account footer and drawer controls', importSnippet: "import { SidebarRow, SidebarAccount, DrawerButton, WorkspaceSwitcher } from '@acaprino/sigrid/layout'", keywords: 'sidebar header footer navigation trigger' },
      { id: 'rail', title: 'Rail', description: 'Compact vertical icon strip with tooltips', importSnippet: "import { Rail } from '@acaprino/sigrid/layout'", keywords: 'icon rail vertical navigation compact sidebar' },
      { id: 'fullscreen-menu', title: 'FullscreenMenu', description: 'Full-window navigation with three layouts and six entrances', importSnippet: "import { FullscreenMenu } from '@acaprino/sigrid/layout'", keywords: 'mobile full screen navigation circle reveal curtain blinds push back liquid blob pill expand big type tile grid' },
      { id: 'drawer', title: 'Drawer', description: 'Slide-over navigation sheet for narrow windows', importSnippet: "import { Drawer } from '@acaprino/sigrid/layout'", keywords: 'slide over menu DrawerButton navigation sheet' },
    ] },
    { label: 'Menus and tools', icon: 'more', items: [
      { id: 'app-menu', title: 'AppMenu', description: 'One trigger for grouped application menus', importSnippet: "import { AppMenu } from '@acaprino/sigrid/layout'", keywords: 'compact nested desktop submenu Menubar' },
      { id: 'toolbar-menu', title: 'ToolbarMenu and ToolbarSplitButton', description: 'A default action and alternatives with independent availability', importSnippet: "import { ToolbarMenu, ToolbarSplitButton } from '@acaprino/sigrid/layout'", keywords: 'split button dropdown overflow primaryDisabled menuDisabled' },
      { id: 'tool-rail', title: 'ToolRail', description: 'Use the arrow keys to move between vertical tools and menus', importSnippet: "import { ToolRail, ToolbarButton, ToolbarMenu } from '@acaprino/sigrid/layout'", keywords: 'editing vertical actions toolbar keyboard menu' },
      { id: 'ribbon', title: 'Ribbon', description: 'Tabbed groups of editing tools', importSnippet: "import { Ribbon } from '@acaprino/sigrid/layout'", keywords: 'format tabs toolbar' },
      { id: 'selection-toolbar', title: 'SelectionToolbar', description: 'Contextual actions for a selection', importSnippet: "import { SelectionToolbar } from '@acaprino/sigrid/layout'", keywords: 'bulk multiselect clear escape' },
    ] },
    { label: 'Navigation controls', icon: 'structure', items: [
      { id: 'nav-dock', title: 'NavDock', description: 'Compact row of places at the foot of a window', importSnippet: "import { NavDock } from '@acaprino/sigrid/layout'", keywords: 'floating bottom navigation icons' },
      { id: 'nav-strip', title: 'NavStrip', description: 'Scrollable section index with descriptions and queues', importSnippet: "import { NavStrip } from '@acaprino/sigrid/layout'", keywords: 'horizontal navigation counts' },
      { id: 'place-switcher', title: 'PlaceSwitcher', description: 'Switch screens from a single title bar menu', importSnippet: "import { PlaceSwitcher } from '@acaprino/sigrid/layout'", keywords: 'workspace switch navigation dropdown' },
      { id: 'breadcrumbs', title: 'Breadcrumbs and HistoryButtons', description: 'Folder path, overflow and visit history', importSnippet: "import { Breadcrumbs, HistoryButtons } from '@acaprino/sigrid/layout'", keywords: 'back forward jump trail navigation' },
      { id: 'nav-list', title: 'NavList', description: 'Vertical nav rows with selection and counts', importSnippet: "import { NavList, NavItem } from '@acaprino/sigrid/layout'", keywords: 'NavItem Count navigation pill' },
      { id: 'toolbar-tabs', title: 'ToolbarTabs', description: 'Horizontal view tabs for bars and footers', importSnippet: "import { ToolbarTabs, ToolbarTab } from '@acaprino/sigrid/layout'", keywords: 'ToolbarTab views tabs bar footer navigation' },
      { id: 'bottom-tabs', title: 'BottomTabs', description: 'Thumb-reach mobile tab bar with scroll-to-top', importSnippet: "import { BottomTabs, BottomTab } from '@acaprino/sigrid/layout'", keywords: 'BottomTab bottomBar mobile foot tabs navigation' },
      { id: 'page-head', title: 'PageHead and DayStrip', description: 'Mobile screen titles with a 7-day strip', importSnippet: "import { PageHead } from '@acaprino/sigrid/layout'", keywords: 'phone screen head large title mobile week days strip calendar radio titleBar' },
      { id: 'document-tabs', title: 'DocumentTabs', description: 'Attached browser-like tabs for sheet frames', importSnippet: "import { DocumentTabs, DocumentTab } from '@acaprino/sigrid/layout'", keywords: 'DocumentTab unified top sheet' },
      { id: 'nav-pages', title: 'NavPages', description: 'Drill-down stack with back button and swipe', importSnippet: "import { NavPages } from '@acaprino/sigrid/layout'", keywords: 'stack back trail drill down mobile navigation' },
      { id: 'pill-bar', title: 'PillBar', description: 'Floating bottom pill bar for mobile steps', importSnippet: "import { PillBar } from '@acaprino/sigrid/layout'", keywords: 'floating pill foot mobile flow steps navigation' },
      { id: 'sheet-pile', title: 'SheetPile', description: 'Stacked workflow sheets at the screen foot', importSnippet: "import { SheetPile } from '@acaprino/sigrid/layout'", keywords: 'stacked sheets foot mobile flow swipe navigation' },
      { id: 'toolbar-pager', title: 'ToolbarPager', description: 'Compact previous/next stepper with counter', importSnippet: "import { ToolbarPager } from '@acaprino/sigrid/layout'", keywords: 'previous next item pager counter navigation' },
    ] },
  ],
  foundations: [
    { label: 'Color & tokens', icon: 'colors', items: [
      { id: 'themes-colors', title: 'Palettes & OKLCH Generator', description: 'Global Sigrid PALETTE_PRESETS with harmony & glass previews, plus a 12-step OKLCH brand seed analyzer', importSnippet: "import { PALETTE_PRESETS, colorPalette, applyTheme, tokensFor } from '@acaprino/sigrid'", keywords: `PALETTE_PRESETS palette palettes gallery colors generator scale hex oklch harmony glass contrast ${PALETTE_PRESETS.map((p) => `${p.label} ${p.id.replace(/-/g, ' ')}`).join(' ')}` },
      { id: 'palettes', title: 'Palette comparison', description: 'Compare light, dark, and all 3 tones side by side', importSnippet: "import { colorPalette, presetTone } from '@acaprino/sigrid'", keywords: 'theme colors strip tone' },
      { id: 'tokens', title: 'Tokens', description: 'Semantic surfaces, inks, accents, radii, shadows', importSnippet: "import { tokensFor, themeVariables } from '@acaprino/sigrid'", keywords: 'surfaces inks borders radii shadows spacing typography' },
      { id: 'hue-scales', title: 'Tints and scales', description: '18 OKLCH hues across 12 perceptual steps', importSnippet: "import { hueScale, grayScale } from '@acaprino/sigrid'", keywords: 'hue scale gray radix' },
      { id: 'theme-hooks', title: 'Theme hooks', description: 'Boxed keys, strong borders, bold tabs, glass', importSnippet: "import { applyTheme } from '@acaprino/sigrid'", keywords: 'boxed keys strong borders bold tabs tall strip glass' },
      { id: 'look-settings', title: 'ColorMatch and LookSettings', description: 'Drop-in settings controls for seed colour, harmony, themes, and density', importSnippet: "import { ChoiceCards, ChoiceCard, ColorMatch, DensityChoice, ThemeCatalogChoice, BaseColorChoice, LOOK_TEXT_BY_LANGUAGE } from '@acaprino/sigrid/assemblies'", keywords: 'ColorMatch LookSettings DensityChoice ThemeCatalogChoice BaseColorChoice settings preferences' },
    ] },
  ],
  motion: [
    { label: 'Motion engine', icon: 'animations', items: [
      { id: 'motion-settings', title: 'Motion settings', description: 'Presets, curves, pace, and per-movement controls', importSnippet: "import { MotionChoice, useKeptMotion } from '@acaprino/sigrid/assemblies'", keywords: 'MotionChoice preset premium calm quiet bounce stagger speed useKeptMotion' },
      { id: 'motion-feel', title: 'Curve and pace', description: 'Compare easing curves and global speed scaling', importSnippet: "import { MotionProvider, applyMotionFeel } from '@acaprino/sigrid'", keywords: 'MotionProvider easing fluent pace' },
      { id: 'motion-navigation', title: 'Moving around', description: 'Directional transitions for tabs and drawers', importSnippet: "import { MotionProvider } from '@acaprino/sigrid'", keywords: 'tabs pages drawer sidebar inspector direction' },
      { id: 'motion-open', title: 'What opens in place', description: 'Height reveals for disclosures and panels', importSnippet: "import { Disclosure } from '@acaprino/sigrid/components'", keywords: 'disclosure popover accordion' },
      { id: 'motion-surfaces', title: 'Opening and closing', description: 'Enter/exit motion for dialogs, sheets, toasts', importSnippet: "import { Sheet, DialogRoot } from '@acaprino/sigrid/primitives'", keywords: 'dialog sheet drawer toast' },
      { id: 'motion-choices', title: 'Choosing and pressing', description: 'Press scale, sliding pills, and check pops', importSnippet: "import { ToggleGroup, Switch, Checkbox } from '@acaprino/sigrid/primitives'", keywords: 'tabs nav highlight switch checkbox' },
      { id: 'attention', title: 'Passing light', description: 'One pass of light when something new arrives, as a sheen or a laser', importSnippet: "import { Attention } from '@acaprino/sigrid/primitives'", keywords: 'Attention highlight shine sheen laser sweep glow update new notify toolbar' },
      { id: 'hover', title: 'Hover background', description: 'Pointer-following highlight on dense lists', importSnippet: "import { HoverFollow } from '@acaprino/sigrid/primitives'", keywords: 'HoverFollow pointer glide' },
      { id: 'motion-pieces', title: 'List, row, arrow and card motion', description: 'New entries, row exits, a turning arrow and cards landing', importSnippet: "import { useMotion } from '@acaprino/sigrid'", keywords: 'useMotion presence list item row exit turn arrow card land' },
    ] },
  ],
  sound: [
    { label: 'Sound engine', icon: 'volume', items: [
      { id: 'sound-sets', title: 'Sound sets', description: 'Listen to all 7 procedural Web Audio interaction sound packs, cue by cue', importSnippet: "import { InteractionSound } from '@acaprino/sigrid'", keywords: 'sound sounds audio system packs sets precision telemetry mechanical chrono felt warm editorial web audio procedural cue listen play volume InteractionSound SoundSettings useKeptSound suoni' },
    ] },
  ],
  typography: [
    { label: 'Typography engine', icon: 'font', items: [
      { id: 'typography', title: 'Typography', description: 'Typographic roles and type scales, fonts, numeric pairing, icon strokes, and prose', importSnippet: "import { applyFont, applyHeadingFont, applyNumericFont, THEME_TYPE_SCALES } from '@acaprino/sigrid'", keywords: 'font system Instrument Sans Nunito Figtree Archivo Source Sans 3 Source Serif 4 Geist Plus Jakarta Sans IBM Plex Mono numeric tabular titles body reading prose code type scale roles swiss editorial telemetry expressive dense tracking interlinea display label button tipografia' },
    ] },
  ],
} as const satisfies Partial<Record<ViewId, readonly DemoGroup[]>>

export type DemoId = (typeof GROUPS)[keyof typeof GROUPS][number]['items'][number]['id']
export const DEMO_GROUPS: Partial<Record<ViewId, readonly DemoGroup<DemoId>[]>> = GROUPS

export type DemoEntry = Demo<DemoId> & { view: ViewId; group: string; icon: IconName }

export const DEMOS: readonly DemoEntry[] = VIEWS.flatMap(({ id: view }) =>
  (DEMO_GROUPS[view] ?? []).flatMap(({ label, icon, items }) =>
    items.map((item) => ({ ...item, view, group: label, icon })),
  ),
)

const demoById = new Map<string, DemoEntry>(DEMOS.map((demo) => [demo.id, demo]))
export const findDemo = (id: string) => demoById.get(id)

export function demoCount(view: ViewId): number {
  if (view === 'tutorial') return TUTORIAL_CHAPTERS.length
  if (view === 'adhd-flows') return ADHD_FLOWS.length
  return DEMOS.filter((item) => item.view === view).length
}

export function adjacentDemos(demo: DemoEntry | undefined) {
  const items = demo ? DEMOS.filter((item) => item.view === demo.view) : []
  const index = demo ? items.indexOf(demo) : -1
  return { before: items[index - 1], after: index >= 0 ? items[index + 1] : undefined }
}

const openDemo: Record<string, string> = {
  menu: 'menu', popover: 'popover', tooltip: 'popover', select: 'select',
  date: 'date', datetime: 'date', range: 'date', 'date-picks': 'date',
  dialog: 'overlays', drawer: 'overlays', sheet: 'sheet', 'sheet-left': 'sheet',
  viewer: 'attachment-viewer', 'viewer-loading': 'attachment-viewer', 'viewer-error': 'attachment-viewer',
}
const demoForOpen = (name: string) => findDemo(openDemo[name] ?? '')

/** Maps legacy `#examples-*` bookmarks to the closest theme page. */
const LEGACY_EXAMPLE_THEME: Readonly<Record<string, ThemeViewId>> = {
  'examples-runbench': 'theme-neotokyo',
  'examples-plate': 'theme-kinetic',
  'examples-stride': 'theme-kinetic',
  'examples-ridge': 'theme-kinetic',
  'examples-farther': 'theme-kinetic',
  'examples-mailroom': 'theme-ashfall',
  'examples-field-studio': 'theme-ashfall',
  'examples-hours': 'theme-ashfall',
  'examples-pocket-ledger': 'theme-ashfall',
  'examples-almanac': 'theme-margin',
}

export type Destination = { view: ViewId; id: string }

export function destination(rawView: string | null, id = '', open = ''): Destination {
  if (id === 'colors-generator' || id === 'theme-gallery') {
    return { view: 'foundations', id: 'themes-colors' }
  }
  if (id === 'ambient-shell' || id === 'archetype-shell' || id === 'frame-shell') {
    return { view: 'layouts', id: 'theme-shell' }
  }
  // Single-tool engines open their interactive workspace directly instead of a 1-card index.
  if (rawView === 'sound' && !id) return { view: 'sound', id: 'sound-sets' }
  if (rawView === 'typography' && !id) return { view: 'typography', id: 'typography' }

  const demo = findDemo(id)
  if (demo) {
    const overlay = id === 'overlays' ? open.split(',').map(demoForOpen).find((target) =>
      target?.id === 'sheet' || target?.id === 'attachment-viewer',
    ) : undefined
    const target = overlay ?? demo
    return { view: target.view, id: target.id }
  }
  if (id.startsWith('flow-') || id.startsWith('case-')) return { view: 'ux-flows', id }
  if (id.startsWith('tutorial-')) return { view: 'tutorial', id }
  if (id.startsWith('adhd-')) return { view: 'adhd-flows', id }
  if (id === 'patterns' || id.startsWith('practices-')) return { view: 'layouts', id }
  if (id.startsWith('examples-')) {
    return { view: LEGACY_EXAMPLE_THEME[id] ?? 'theme-dreamdiver', id: '' }
  }
  const themeChapter = findThemeChapter(rawView ?? '') ?? findThemeChapter(id)
  if (themeChapter) return { view: themeChapter.id, id }
  if (id.startsWith('guidelines-')) return { view: 'guidelines', id }
  if (id.startsWith('philosophy-')) return { view: 'philosophy', id }
  if (id.startsWith('agents-')) return { view: 'agents', id }
  const view = VIEWS.find((entry) => entry.id === rawView)?.id
  if (!id && rawView !== 'practices' && rawView !== 'examples' && rawView !== 'prototypes') {
    const opened = open.split(',').map(demoForOpen).find((target) =>
      target && (!view || view === 'components' || target.view === view),
    )
    if (opened) return { view: opened.view, id: opened.id }
  }
  const legacyView: ViewId | undefined =
    rawView === 'practices'
      ? 'layouts'
      : rawView === 'examples' || rawView === 'prototypes'
        ? 'theme-dreamdiver'
        : undefined
  return { view: view ?? legacyView ?? 'overview', id }
}
