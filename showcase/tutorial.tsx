// Interactive 6-lesson introductory tutorial explaining Sigrid's core systems:
// Color engine, Surfaces & Shape, Typography & Icons, Motion, Interaction & Sound, and AppShell Layouts.
import * as React from 'react'
import {
  COLOR_HARMONIES,
  COLORS,
  COLOR_NAMES,
  DENSITIES,
  DEFAULT_FONT,
  IconProvider,
  InteractionProvider,
  InteractionSound,
  MOTION_EASE_NAMES,
  MOTION_PRESETS,
  MOTION_SPRINGS,
  MOTION_TIMES,
  NEOTOKYO_ICONS,
  SHAPE_RADII,
  SIDEBAR_KINDS,
  THEME_SHAPES,
  TONE_PRESETS,
  TOUCH_TARGET,
  apca,
  applyFont,
  colorTheme,
  contrast,
  createInteractionBridge,
  densityVariables,
  isDensityId,
  isMotionEase,
  isMotionPreset,
  isThemeShape,
  presetTone,
  themeVariables,
  tonePresetOf,
  useInteractionEvents,
  type ColorHarmony,
  type DensityId,
  type FontId,
  type IconPack,
  type InteractionEvent,
  type InteractionSoundSamples,
  type MotionEase,
  type MotionPresetName,
  type MotionSettings,
  type SidebarKind,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
  type TonePreset,
} from '../src/index'
import { DREAMDIVER_ICONS } from '../src/icons-dreamdiver'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { SECTION9_ICONS } from '../src/icons-section9'
import { TABLER_ICONS } from '../src/icons-tabler'
import { XIOX_ICONS } from '../src/icons-xiox'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  ColorPicker,
  Column,
  Count,
  Dot,
  Grid,
  Heading,
  Icon,
  Input,
  Kbd,
  Progress,
  Select,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Split,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import {
  CopyButton,
  Disclosure,
  FieldDefaults,
  FieldGroup,
  FieldRow,
  FormField,
  ItemList,
  ItemRow,
  Note,
  Steps,
  Toasts,
  type StepItem,
  type ToastItem,
} from '../src/components'
import { APP_SHELL_STEPS, NavItem, NavList } from '../src/layout'
import { CommandsProvider, radioArrows, useInteractionUndo, type KeptMotion } from '../src/assemblies'
import { TUTORIAL_CHAPTERS, findTutorialLesson, type TutorialLessonId } from './catalog'
import { SEEDS } from './look-state'
import { Go, Page, See } from './parts'

export type TutorialViewProps = {
  lessonId: string
  completed: readonly TutorialLessonId[]
  onComplete: (lesson: TutorialLessonId) => void
  onSelectLesson: (lesson: TutorialLessonId) => void
  color: string
  harmony: ColorHarmony
  tone: ThemeTone | null
  scheme: ThemeScheme
  sidebar: SidebarKind
  shape: ThemeShape
  density: DensityId
  animated: boolean
  ease: MotionEase
  pace: number
  motionSettings: MotionSettings
  onApplyColorTheme: (next: {
    color: string
    harmony: ColorHarmony
    tone: ThemeTone | null
    sidebar: SidebarKind
    scheme: ThemeScheme
  }) => void
  onChangeMotion: (next: Partial<KeptMotion>) => void
  soundSamples?: InteractionSoundSamples
}

function CodeCard({ title, code }: { title: string; code: string }) {
  return (
    <Card pad="md" gap="sm">
      <Split>
        <Text variant="strong">{title}</Text>
        <CopyButton size="xs" label="Copy" aria-label={`Copy ${title}`} value={code} showLabel />
      </Split>
      <pre className="min-w-0 overflow-x-auto rounded-md bg-paper-2 p-3 font-mono text-xs leading-5 text-ink [scrollbar-width:none]">
        {code}
      </pre>
    </Card>
  )
}

function RuleRow({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <Card pad="md" gap="xs">
      <Cluster gap="xs" wrap={false}>
        <Icon name={icon} className="shrink-0 text-accent" />
        <Heading level={3} size="small">{title}</Heading>
      </Cluster>
      <Text as="p" variant="soft">{text}</Text>
    </Card>
  )
}

/* ———— Lesson 1: Color System ———— */

const HARMONY_CARDS: Record<ColorHarmony, { label: string; angle: string; bands: number }> = {
  monochromatic: { label: 'Monochrome', angle: 'Single hue', bands: 1 },
  complementary: { label: 'Complementary', angle: 'Opposite +180°', bands: 2 },
  analogous: { label: 'Analogous', angle: 'Neighbours ±30°', bands: 3 },
  tetradic: { label: 'Tetradic', angle: '4-way 90°', bands: 4 },
}

const HARMONY_SLOTS = ['bg-harmony-1', 'bg-harmony-2', 'bg-harmony-3', 'bg-harmony-4'] as const

const TONE_CARDS: Record<TonePreset, { label: string; note: string }> = {
  calm: { label: 'Calm', note: 'Muted chroma' },
  balanced: { label: 'Balanced', note: 'Moderate' },
  vivid: { label: 'Vivid', note: 'Full chroma' },
}

const SIDEBAR_LABELS: Record<SidebarKind, string> = {
  tenue: 'Subtle',
  piena: 'Solid',
  scura: 'Dark',
}

const VISUAL_CARD =
  'flex min-w-0 cursor-pointer flex-col gap-2 rounded-md border bg-raised p-2.5 text-start transition-colors outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid'
const VISUAL_CARD_ON = 'border-accent-mark ring-1 ring-accent-mark'
const VISUAL_CARD_OFF = 'border-line hover:border-input active:bg-ink/4'

const contrastGrade = (ratio: number) => (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'AA Lg')

function ColorSystemLesson({
  initialColor,
  initialHarmony,
  initialTone,
  initialScheme,
  initialSidebar,
  onApply,
  animated,
}: {
  initialColor: string
  initialHarmony: ColorHarmony
  initialTone: ThemeTone | null
  initialScheme: ThemeScheme
  initialSidebar: SidebarKind
  onApply: TutorialViewProps['onApplyColorTheme']
  animated: boolean
}) {
  const [seed, setSeed] = React.useState(initialColor)
  const [harmony, setHarmony] = React.useState<ColorHarmony>(initialHarmony)
  const [toneName, setToneName] = React.useState<TonePreset>(tonePresetOf(initialTone))
  const [sidebar, setSidebar] = React.useState<SidebarKind>(initialSidebar)
  const [scheme, setScheme] = React.useState<ThemeScheme>(initialScheme)
  const [applied, setApplied] = React.useState(false)

  const previewTheme = React.useMemo(
    () => colorTheme({ id: 'tutorial-preview', label: 'Preview', color: seed, harmony, sidebar }),
    [seed, harmony, sidebar],
  )
  const vars = React.useMemo(
    () => themeVariables({ theme: previewTheme, scheme, tone: presetTone(toneName), harmony, sidebar }),
    [previewTheme, scheme, toneName, harmony, sidebar],
  )

  const harmonyVars = React.useMemo(() => {
    const varsFor = (mode: ColorHarmony): React.CSSProperties =>
      themeVariables({
        theme: colorTheme({ id: `tut-${mode}`, label: mode, color: seed, harmony: mode, sidebar }),
        scheme,
        tone: presetTone(toneName),
        harmony: mode,
        sidebar,
      }) as React.CSSProperties
    return {
      monochromatic: varsFor('monochromatic'),
      complementary: varsFor('complementary'),
      analogous: varsFor('analogous'),
      tetradic: varsFor('tetradic'),
    } satisfies Record<ColorHarmony, React.CSSProperties>
  }, [seed, scheme, toneName, sidebar])

  const toneVars = React.useMemo(() => {
    const varsFor = (preset: TonePreset): React.CSSProperties =>
      themeVariables({ theme: previewTheme, scheme, tone: presetTone(preset), harmony, sidebar }) as React.CSSProperties
    return {
      calm: varsFor('calm'),
      balanced: varsFor('balanced'),
      vivid: varsFor('vivid'),
    } satisfies Record<TonePreset, React.CSSProperties>
  }, [previewTheme, scheme, harmony, sidebar])

  const sidebarVars = React.useMemo(() => {
    const varsFor = (kind: SidebarKind): React.CSSProperties =>
      themeVariables({ theme: previewTheme, scheme, tone: presetTone(toneName), harmony, sidebar: kind }) as React.CSSProperties
    return {
      tenue: varsFor('tenue'),
      piena: varsFor('piena'),
      scura: varsFor('scura'),
    } satisfies Record<SidebarKind, React.CSSProperties>
  }, [previewTheme, scheme, toneName, harmony])

  const schemeVars = React.useMemo(() => ({
    light: themeVariables({ theme: previewTheme, scheme: 'light', tone: presetTone(toneName), harmony, sidebar }) as React.CSSProperties,
    dark: themeVariables({ theme: previewTheme, scheme: 'dark', tone: presetTone(toneName), harmony, sidebar }) as React.CSSProperties,
  }), [previewTheme, toneName, harmony, sidebar])

  const primaryHex = vars['--color-primary'] ?? '#2563eb'
  const onPrimaryHex = vars['--color-primary-foreground'] ?? '#ffffff'
  const paperHex = vars['--color-paper'] ?? '#ffffff'
  const inkHex = vars['--color-ink'] ?? '#111111'
  const accentHex = vars['--color-accent'] ?? primaryHex
  const spotHex = vars['--color-spot'] ?? primaryHex
  const spotSoftHex = vars['--color-spot-soft'] ?? paperHex
  const spotInkHex = vars['--color-spot-ink'] ?? inkHex
  const selectedHex = vars['--color-selected'] ?? paperHex
  const selectedInkHex = vars['--color-selected-ink'] ?? inkHex

  const primaryRatio = contrast(onPrimaryHex, primaryHex)
  const primaryLc = Math.round(apca(onPrimaryHex, primaryHex))
  const accentRatio = contrast(accentHex, paperHex)
  const spotRatio = contrast(spotInkHex, spotSoftHex)
  const selectedRatio = contrast(selectedInkHex, selectedHex)

  const code = [
    `import { applyTheme, colorTheme${toneName !== 'vivid' ? ', presetTone' : ''} } from '@acaprino/sigrid'`,
    ``,
    `const theme = colorTheme({`,
    `  id: 'my-app',`,
    `  label: 'My App',`,
    `  color: '${seed}',`,
    `  harmony: '${harmony}',`,
    `  sidebar: '${sidebar}',`,
    `})`,
    ``,
    `applyTheme(document.documentElement, {`,
    `  theme,`,
    `  scheme: '${scheme}',${toneName !== 'vivid' ? `\n  tone: presetTone('${toneName}'),` : ''}`,
    `})`,
  ].join('\n')

  return (
    <Column gap="xl">
      <Grid min="sm" gap="md">
        <RuleRow
          icon="colors"
          title="One seed, full OKLCH palette"
          text="Give Sigrid one brand hex. The engine computes surfaces, inks, hovers, opaque pressed fills, and dark mode automatically while enforcing WCAG 4.5:1 text and APCA |Lc| ≥ 65 on fills."
        />
        <RuleRow
          icon="now"
          title="Accent vs Spot (R2)"
          text="Primary/Accent means act here, selected, or on. Spot is derived from your harmony for attention now (due, unread, running) — never for structure or a second CTA."
        />
        <RuleRow
          icon="tag"
          title="Fixed status & 8px dots (R10)"
          text="Success, warning, danger, and info keep consistent semantic hues. User-chosen labels or project colours appear as 8px dots, never as noisy filled backgrounds."
        />
      </Grid>

      <Card pad="lg" gap="lg" data-primary-free="" data-surface-free="">
        <Cluster justify="between" gap="md" wrap>
          <Column gap="xs">
            <Heading level={3} size="card">Interactive Color Engine Lab</Heading>
            <Text variant="muted">Every selector previews the real OKLCH tokens computed from your seed before you pick it.</Text>
          </Column>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onApply({ color: seed, harmony, tone: presetTone(toneName), sidebar, scheme })
              setApplied(true)
              window.setTimeout(() => setApplied(false), 1800)
            }}
          >
            <Icon name={applied ? 'check' : 'appearance'} />
            {applied ? 'Applied to showcase' : 'Apply to whole showcase'}
          </Button>
        </Cluster>

        {/* 1. Seed colour selector with named swatch pills */}
        <Column gap="xs">
          <Text variant="note">1. Seed colour</Text>
          <Cluster gap="xs" wrap>
            <ColorPicker
              aria-label="Tutorial seed colour"
              size="sm"
              value={seed}
              harmony={harmony}
              swatches={COLORS}
              animated={animated}
              onValueChange={setSeed}
            />
            {SEEDS.map((hex) => {
              const selected = seed.toLowerCase() === hex.toLowerCase()
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Use ${COLOR_NAMES[hex]}`}
                  aria-pressed={selected}
                  onClick={() => setSeed(hex)}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-raised px-2.5 text-xs font-medium text-ink transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                    selected ? VISUAL_CARD_ON : VISUAL_CARD_OFF
                  }`}
                >
                  <span className="size-3.5 shrink-0 rounded-full outline-1 -outline-offset-1 outline-(--image-outline)" style={{ backgroundColor: hex }} />
                  <span>{COLOR_NAMES[hex]}</span>
                </button>
              )
            })}
          </Cluster>
        </Column>

        {/* 2. Harmony selector: live multi-hue swatch strip inside every card */}
        <Column gap="xs">
          <Text variant="note">2. Colour-wheel harmony</Text>
          <div role="radiogroup" aria-label="Tutorial harmony" onKeyDown={radioArrows} className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {COLOR_HARMONIES.map((mode) => {
              const selected = harmony === mode
              const meta = HARMONY_CARDS[mode]
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setHarmony(mode)}
                  className={`${VISUAL_CARD} ${selected ? VISUAL_CARD_ON : VISUAL_CARD_OFF}`}
                >
                  <span
                    aria-hidden="true"
                    style={harmonyVars[mode]}
                    className="flex h-6 w-full overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)"
                  >
                    {HARMONY_SLOTS.slice(0, meta.bands).map((slot) => (
                      <span key={slot} className={`flex-1 ${slot}`} />
                    ))}
                  </span>
                  <span className="flex items-center justify-between gap-1">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-xs font-medium text-ink">{meta.label}</span>
                      <span className="truncate text-2xs text-ink-mute">{meta.angle}</span>
                    </span>
                    {selected ? <Icon name="check" className="size-3.5 shrink-0 text-accent" /> : null}
                  </span>
                </button>
              )
            })}
          </div>
        </Column>

        {/* 3 & 4. Tone + Sidebar + Scheme: all visual colour cards */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Column gap="xs">
            <Text variant="note">3. Tone</Text>
            <div role="radiogroup" aria-label="Tutorial tone" onKeyDown={radioArrows} className="grid grid-cols-3 gap-2">
              {TONE_PRESETS.map((preset) => {
                const selected = toneName === preset
                const meta = TONE_CARDS[preset]
                return (
                  <button
                    key={preset}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setToneName(preset)}
                    className={`${VISUAL_CARD} ${selected ? VISUAL_CARD_ON : VISUAL_CARD_OFF}`}
                  >
                    <span
                      aria-hidden="true"
                      style={toneVars[preset]}
                      className="flex h-7 w-full items-center justify-between gap-1 rounded-sm bg-paper px-1.5 outline-1 -outline-offset-1 outline-(--image-outline)"
                    >
                      <span className="flex items-center gap-1">
                        <span className="size-2.5 rounded-full bg-mark-1" />
                        <span className="size-2.5 rounded-full bg-spot" />
                      </span>
                      <span className="h-3.5 w-5 rounded-sm bg-primary" />
                    </span>
                    <span className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-ink">{meta.label}</span>
                      {selected ? <Icon name="check" className="size-3.5 shrink-0 text-accent" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </Column>

          <Column gap="xs">
            <Text variant="note">4. Sidebar</Text>
            <div role="radiogroup" aria-label="Tutorial sidebar style" onKeyDown={radioArrows} className="grid grid-cols-3 gap-2">
              {SIDEBAR_KINDS.map((kind) => {
                const selected = sidebar === kind
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSidebar(kind)}
                    className={`${VISUAL_CARD} ${selected ? VISUAL_CARD_ON : VISUAL_CARD_OFF}`}
                  >
                    <span
                      aria-hidden="true"
                      style={sidebarVars[kind]}
                      className="flex h-7 w-full overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)"
                    >
                      <span className="flex w-2/5 flex-col justify-center gap-1 bg-sidebar-paper px-1">
                        <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
                        <span className="h-1 w-3/4 rounded-full bg-sidebar-mute" />
                      </span>
                      <span className="flex flex-1 flex-col justify-center gap-1 bg-paper px-1.5">
                        <span className="h-1.5 w-3/4 rounded-sm bg-primary" />
                        <span className="h-1 w-full rounded-full bg-line" />
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-ink">{SIDEBAR_LABELS[kind]}</span>
                      {selected ? <Icon name="check" className="size-3.5 shrink-0 text-accent" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </Column>

          <Column gap="xs">
            <Text variant="note">5. Scheme</Text>
            <div role="radiogroup" aria-label="Tutorial scheme" onKeyDown={radioArrows} className="grid grid-cols-2 gap-2">
              {(['light', 'dark'] as const).map((mode) => {
                const selected = scheme === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setScheme(mode)}
                    className={`${VISUAL_CARD} ${selected ? VISUAL_CARD_ON : VISUAL_CARD_OFF}`}
                  >
                    <span
                      aria-hidden="true"
                      style={schemeVars[mode]}
                      className="flex h-7 w-full items-center justify-between gap-1.5 rounded-sm bg-paper px-2 outline-1 -outline-offset-1 outline-(--image-outline)"
                    >
                      <span className="h-1.5 w-8 rounded-full bg-ink" />
                      <span className="flex items-center gap-1">
                        <span className="size-2.5 rounded-full bg-spot" />
                        <span className="h-3.5 w-5 rounded-sm bg-primary" />
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink">
                        <Icon name={mode === 'light' ? 'sun' : 'moon'} className="size-3.5 text-ink-mute" />
                        {mode === 'light' ? 'Light' : 'Dark'}
                      </span>
                      {selected ? <Icon name="check" className="size-3.5 shrink-0 text-accent" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </Column>
        </div>

        {/* Live scoped mini-app rendered with computed CSS variables */}
        <div
          style={vars as React.CSSProperties}
          className="overflow-hidden rounded-lg border border-line bg-paper text-ink"
        >
          <div className="grid sm:grid-cols-[12rem_minmax(0,1fr)]">
            <div className="flex flex-col gap-1 bg-sidebar-paper p-3 text-sidebar-ink">
              <span className="px-2 pb-1 text-2xs font-medium tracking-wider uppercase text-sidebar-mute">Workspace</span>
              <NavList aria-label="Color preview navigation" tone="sidebar" animated={false}>
                <NavItem current icon={<Icon name="inbox" />} end={<Count value={4} />}>Inbox</NavItem>
                <NavItem icon={<Icon name="date" />}>Today</NavItem>
                <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
              </NavList>
            </div>
            <div className="flex min-w-0 flex-col gap-4 bg-paper p-4">
              <Cluster justify="between" gap="sm" wrap>
                <Cluster gap="xs">
                  <Heading level={4} size="small">Release checklist</Heading>
                  <Badge tone="spot">Due today</Badge>
                </Cluster>
                <Cluster gap="xs">
                  <Button size="xs" variant="outline">Postpone</Button>
                  <Button size="xs">Publish</Button>
                </Cluster>
              </Cluster>
              <div className="rounded-lg bg-raised p-3 shadow-xs">
                <Column gap="sm">
                  <Cluster gap="md" wrap>
                    <Checkbox label="Verify contrast pairs" defaultChecked animated={false} />
                    <Switch defaultChecked animated={false}>Auto dark mode</Switch>
                  </Cluster>
                  <Cluster gap="sm" wrap>
                    <Badge tone="success">Ready</Badge>
                    <Badge tone="warning">Review</Badge>
                    <Badge tone="danger">Blocked</Badge>
                    <Cluster gap="xs" wrap={false}><Dot color={COLORS[10]} /><Text variant="caption">Design</Text></Cluster>
                    <Cluster gap="xs" wrap={false}><Dot color={COLORS[4]} /><Text variant="caption">Infra</Text></Cluster>
                  </Cluster>
                </Column>
              </div>
              {/* Rendered token + contrast chips painted directly in their live colors */}
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1.5 rounded-md border border-line bg-raised p-2">
                  <span
                    className="inline-flex items-center justify-between rounded-sm px-2 py-1 text-2xs font-medium"
                    style={{ backgroundColor: primaryHex, color: onPrimaryHex }}
                  >
                    <span>Primary</span>
                    <span className="font-mono">{primaryRatio.toFixed(1)}:1</span>
                  </span>
                  <span className="font-mono text-2xs text-ink-mute">{primaryHex} · Lc {primaryLc}</span>
                </div>
                <div className="flex flex-col gap-1.5 rounded-md border border-line bg-raised p-2">
                  <span
                    className="inline-flex items-center justify-between rounded-sm px-2 py-1 text-2xs font-medium"
                    style={{ backgroundColor: selectedHex, color: selectedInkHex }}
                  >
                    <span>Selected</span>
                    <span className="font-mono">{selectedRatio.toFixed(1)}:1</span>
                  </span>
                  <span className="font-mono text-2xs text-ink-mute">{selectedHex} · {contrastGrade(selectedRatio)}</span>
                </div>
                <div className="flex flex-col gap-1.5 rounded-md border border-line bg-raised p-2">
                  <span
                    className="inline-flex items-center justify-between rounded-sm px-2 py-1 text-2xs font-medium"
                    style={{ backgroundColor: spotSoftHex, color: spotInkHex }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <span className="size-1.5 rounded-full" style={{ backgroundColor: spotHex }} />
                      Spot
                    </span>
                    <span className="font-mono">{spotRatio.toFixed(1)}:1</span>
                  </span>
                  <span className="font-mono text-2xs text-ink-mute">{spotHex} · {contrastGrade(spotRatio)}</span>
                </div>
                <div className="flex flex-col gap-1.5 rounded-md border border-line bg-raised p-2">
                  <span
                    className="inline-flex items-center justify-between rounded-sm border border-line px-2 py-1 text-2xs font-medium"
                    style={{ backgroundColor: paperHex, color: accentHex }}
                  >
                    <span>Accent ink</span>
                    <span className="font-mono">{accentRatio.toFixed(1)}:1</span>
                  </span>
                  <span className="font-mono text-2xs text-ink-mute">{accentHex} · {contrastGrade(accentRatio)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <CodeCard title="Theme setup in src/look.ts" code={code} />
      <Cluster gap="md" wrap>
        <See view="foundations" id="colors-generator">Open Colors generator</See>
        <See view="foundations" id="theme-gallery">Open full Theme gallery</See>
        <See view="foundations" id="tokens">Inspect every semantic token</See>
      </Cluster>
    </Column>
  )
}

/* ———— Lesson 2: Surfaces, Elevation & Shape ———— */

const ELEVATION_LEVELS = [
  { step: '1', token: 'bg-paper-2', name: 'Sunken chrome', usage: 'Sidebars, segment tracks, Kanban lanes, code blocks', cls: 'bg-paper-2 border border-line' },
  { step: '2', token: 'bg-paper', name: 'Page ground', usage: 'Primary content canvas and main reading panes', cls: 'bg-paper border border-line' },
  { step: '3', token: 'bg-raised shadow-xs', name: 'Raised cards', usage: 'Card, PreviewCard, Metric — elevated surface layer', cls: 'bg-raised shadow-xs' },
  { step: '4', token: 'bg-overlay shadow-lg', name: 'Overlays', usage: 'Dialogs, side/bottom Sheets, CommandPalette', cls: 'bg-overlay shadow-lg' },
  { step: '5', token: 'bg-popover shadow-float', name: 'Popovers', usage: 'Dropdown menus, tooltips, floating pickers', cls: 'bg-popover shadow-float' },
] as const

function SurfacesShapeLesson({
  initialShape,
  initialDensity,
  animated,
}: {
  initialShape: ThemeShape
  initialDensity: DensityId
  animated: boolean
}) {
  const [shape, setShape] = React.useState<ThemeShape>(initialShape)
  const [density, setDensity] = React.useState<DensityId>(initialDensity)
  const [fieldVariant, setFieldVariant] = React.useState<'outline' | 'soft' | 'quiet'>('outline')

  const radii = SHAPE_RADII[shape]
  const densityDef = DENSITIES.find((d) => d.id === density) ?? DENSITIES[1]!
  const scopedStyle = React.useMemo<React.CSSProperties>(() => ({
    ...densityVariables(density),
    '--radius-sm': `${radii[0]}px`,
    '--radius-md': `${radii[1]}px`,
    '--radius-lg': `${radii[2]}px`,
    '--radius-xl': `${radii[2]}px`,
  } as React.CSSProperties), [density, radii])

  const code = [
    `import { applyDensity, applyTheme, colorTheme } from '@acaprino/sigrid'`,
    `import { FieldDefaults, FormField } from '@acaprino/sigrid/components'`,
    ``,
    `const theme = colorTheme({ id: 'app', label: 'App', color: '#00857a', shape: '${shape}' })`,
    `applyTheme(document.documentElement, { theme })`,
    `applyDensity(document.documentElement, '${density}')`,
    ``,
    `<FieldDefaults variant="${fieldVariant}">`,
    `  <FormField label="Project name"><Input /></FormField>`,
    `</FieldDefaults>`,
  ].join('\n')

  return (
    <Column gap="xl">
      <Card pad="lg" gap="md" data-surface-free="">
        <Column gap="xs">
          <Heading level={3} size="card">Five monotonic elevation levels (R4)</Heading>
          <Text variant="muted">Elevation only climbs upward — never nest a sunken grey box or a second Card inside a raised Card. Separate sections inside a Card with space or a hairline Separator.</Text>
        </Column>
        <div className="grid gap-3 sm:grid-cols-5">
          {ELEVATION_LEVELS.map((level) => (
            <div key={level.step} className="flex flex-col gap-2">
              <div className={`flex h-16 items-end rounded-lg p-2.5 ${level.cls}`}>
                <span className="font-mono text-2xs text-ink-mute">L{level.step}</span>
              </div>
              <Text variant="strong">{level.name}</Text>
              <Text variant="note" mono>{level.token}</Text>
              <Text variant="caption">{level.usage}</Text>
            </div>
          ))}
        </div>
      </Card>

      <Card pad="lg" gap="lg" data-primary-free="" data-surface-free="">
        <Column gap="xs">
          <Heading level={3} size="card">Shape, Density & Field Weight Lab</Heading>
          <Text variant="muted">Switch corner family, control density, and field weight to see how spacing and heights adapt. On touch phones every control automatically floors at {TOUCH_TARGET}px.</Text>
        </Column>

        <Grid min="sm" gap="md">
          <Column gap="xs">
            <Text variant="note">Corner shape ({radii.join(' / ')} px)</Text>
            <ToggleGroup
              aria-label="Tutorial shape"
              value={shape}
              onValueChange={(v) => isThemeShape(v) && setShape(v)}
              animated={animated}
            >
              {THEME_SHAPES.map((s) => (
                <ToggleGroupItem key={s} value={s} className="capitalize">{s}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Density (md {densityDef.control.md}px · row {densityDef.row.height}px)</Text>
            <ToggleGroup
              aria-label="Tutorial density"
              value={density}
              onValueChange={(v) => isDensityId(v) && setDensity(v)}
              animated={animated}
            >
              {DENSITIES.map((d) => (
                <ToggleGroupItem key={d.id} value={d.id}>{d.label}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Field weight</Text>
            <ToggleGroup
              aria-label="Tutorial field weight"
              value={fieldVariant}
              onValueChange={(v) => { if (v === 'outline' || v === 'soft' || v === 'quiet') setFieldVariant(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="outline">Outline</ToggleGroupItem>
              <ToggleGroupItem value="soft">Soft</ToggleGroupItem>
              <ToggleGroupItem value="quiet">Quiet</ToggleGroupItem>
            </ToggleGroup>
          </Column>
        </Grid>

        <div style={scopedStyle} className="rounded-lg border border-line bg-paper p-5">
          {fieldVariant === 'quiet' ? (
            <Column gap="md">
              <Text variant="note">Quiet fields live inside a structured FieldGroup where hairlines anchor each row.</Text>
              <FieldGroup variant="quiet">
                <FieldRow label="Workspace"><Input variant="quiet" defaultValue="Harbor Studio" /></FieldRow>
                <FieldRow label="Region">
                  <Select
                    aria-label="Region"
                    variant="quiet"
                    options={[{ value: 'eu', label: 'Europe (Milan)' }, { value: 'us', label: 'US East' }]}
                    value="eu"
                    onValueChange={() => {}}
                  />
                </FieldRow>
              </FieldGroup>
              <Cluster gap="sm" justify="end">
                <Button variant="outline">Cancel</Button>
                <Button>Save settings</Button>
              </Cluster>
            </Column>
          ) : (
            <FieldDefaults variant={fieldVariant}>
              <Column gap="md">
                <Grid min="sm" gap="md">
                  <FormField label="Workspace name">
                    <Input defaultValue="Harbor Studio" />
                  </FormField>
                  <FormField label="Region">
                    <Select
                      aria-label="Region"
                      options={[{ value: 'eu', label: 'Europe (Milan)' }, { value: 'us', label: 'US East' }]}
                      value="eu"
                      onValueChange={() => {}}
                    />
                  </FormField>
                </Grid>
                <Cluster gap="sm" justify="end">
                  <Button variant="outline">Cancel</Button>
                  <Button>Save settings</Button>
                </Cluster>
              </Column>
            </FieldDefaults>
          )}
        </div>
      </Card>

      <CodeCard title="Shape, density, and field defaults" code={code} />
      <Cluster gap="md" wrap>
        <See view="primitives" id="composition">See Card, Heading, and Separator</See>
        <See view="components" id="form-field">See FormField and FieldGroup</See>
      </Cluster>
    </Column>
  )
}

/* ———— Lesson 3: Typography & Icons ———— */

const PACK_OPTIONS: readonly { id: string; label: string; family: 'Original' | 'shadcn'; pack: IconPack; entry: string; symbol: string }[] = [
  { id: 'neotokyo', label: 'Neo-Tokyo', family: 'Original', pack: NEOTOKYO_ICONS, entry: '@acaprino/sigrid', symbol: 'NEOTOKYO_ICONS' },
  { id: 'dreamdiver', label: 'Dreamdiver', family: 'Original', pack: DREAMDIVER_ICONS, entry: '@acaprino/sigrid/icons-dreamdiver', symbol: 'DREAMDIVER_ICONS' },
  { id: 'section9', label: 'Section 9', family: 'Original', pack: SECTION9_ICONS, entry: '@acaprino/sigrid/icons-section9', symbol: 'SECTION9_ICONS' },
  { id: 'xiox', label: 'Xiox', family: 'Original', pack: XIOX_ICONS, entry: '@acaprino/sigrid/icons-xiox', symbol: 'XIOX_ICONS' },
  { id: 'lucide', label: 'Lucide', family: 'shadcn', pack: LUCIDE_ICONS, entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS' },
  { id: 'tabler', label: 'Tabler', family: 'shadcn', pack: TABLER_ICONS, entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS' },
  { id: 'phosphor', label: 'Phosphor', family: 'shadcn', pack: PHOSPHOR_ICONS, entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS' },
  { id: 'hugeicons', label: 'Hugeicons', family: 'shadcn', pack: HUGEICONS, entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS' },
  { id: 'remix', label: 'Remix', family: 'shadcn', pack: REMIX_ICONS, entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS' },
]

const TYPE_STEPS = [
  { role: 'Page title', size: '24px', weight: '600', api: '<Heading size="page">', cls: 'text-2xl font-heading text-ink', sample: 'Quarterly design review' },
  { role: 'Section title', size: '20px', weight: '600', api: '<Heading size="section">', cls: 'text-xl font-heading text-ink', sample: 'Color system tokens' },
  { role: 'Card title', size: '18px', weight: '600', api: '<Heading size="card">', cls: 'text-lg font-heading text-ink', sample: 'Workspace preferences' },
  { role: 'Small title', size: '16px', weight: '600', api: '<Heading size="small">', cls: 'text-base font-heading text-ink', sample: 'Notification schedule' },
  { role: 'Body / control', size: '14px', weight: '400', api: '<Text>', cls: 'text-sm text-ink', sample: 'Readable interface text steps up to 16px on touch phones.' },
  { role: 'Caption / meta', size: '13px', weight: '400', api: '<Text variant="caption">', cls: 'text-xs text-ink-soft', sample: 'Updated 12 minutes ago · 4 files synced' },
  { role: 'Label / key', size: '12px', weight: '500', api: '<Text variant="note">', cls: 'text-2xs font-medium text-ink-mute', sample: 'SHORTCUT · CTRL K' },
] as const

const SPECIMEN_ICONS: readonly IconName[] = ['home', 'inbox', 'search', 'settings', 'colors', 'animations', 'folder', 'tasks', 'date', 'notifications', 'receipt', 'security']

function TypographyIconsLesson({ animated }: { animated: boolean }) {
  const [font, setFont] = React.useState<FontId>(DEFAULT_FONT)
  const [stroke, setStroke] = React.useState('1.5')
  const [packId, setPackId] = React.useState('neotokyo')
  const activePack = PACK_OPTIONS.find((p) => p.id === packId) ?? PACK_OPTIONS[0]!

  const code = [
    `import { IconProvider, applyFont } from '@acaprino/sigrid'`,
    activePack.id === 'neotokyo'
      ? `// Neo-Tokyo is the built-in default — zero extra bytes.`
      : `import { ${activePack.symbol} } from '${activePack.entry}'`,
    `import { Icon, Heading, Text } from '@acaprino/sigrid/primitives'`,
    ``,
    `applyFont(document.documentElement, '${font}', { iconStroke: ${stroke} })`,
    ``,
    `<IconProvider pack={${activePack.symbol}}>`,
    `  <Heading size="section" icon={<Icon name="inbox" />}>Inbox</Heading>`,
    `</IconProvider>`,
  ].join('\n')

  return (
    <Column gap="xl">
      <Card pad="lg" gap="lg" data-surface-free="">
        <Column gap="xs">
          <Heading level={3} size="card">Live Type Scale & Icon Pack Studio</Heading>
          <Text variant="muted">Apps ask for semantic icons (<code className="font-mono text-xs">&lt;Icon name="receipt" /&gt;</code>) and pick one official pack at the root. Switch font, stroke weight, and pack below.</Text>
        </Column>

        <Grid min="sm" gap="md">
          <Column gap="xs">
            <Text variant="note">Interface typeface</Text>
            <ToggleGroup aria-label="Tutorial font" value={font} onValueChange={(v) => v && setFont(v as FontId)} animated={animated}>
              <ToggleGroupItem value="instrument">Instrument Sans</ToggleGroupItem>
              <ToggleGroupItem value="plex">IBM Plex Sans</ToggleGroupItem>
              <ToggleGroupItem value="inter">Inter</ToggleGroupItem>
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Icon stroke weight</Text>
            <ToggleGroup aria-label="Tutorial icon stroke" value={stroke} onValueChange={(v) => v && setStroke(v)} animated={animated}>
              <ToggleGroupItem value="1.25">1.25 px</ToggleGroupItem>
              <ToggleGroupItem value="1.5">1.5 px</ToggleGroupItem>
              <ToggleGroupItem value="2">2 px</ToggleGroupItem>
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Official icon pack ({activePack.family})</Text>
            <Select
              aria-label="Tutorial icon pack"
              value={packId}
              onValueChange={setPackId}
              animated={animated}
              options={PACK_OPTIONS.map((p) => ({ value: p.id, label: `${p.label} (${p.family})` }))}
            />
          </Column>
        </Grid>

        <IconProvider pack={activePack.pack}>
          <div
            ref={(node) => { if (node) applyFont(node, font, { iconStroke: Number(stroke) }) }}
            className="grid gap-6 rounded-lg border border-line bg-paper p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
          >
            <Column gap="sm">
              <Text variant="kicker">7-step UI type scale</Text>
              <div className="divide-y divide-line">
                {TYPE_STEPS.map((row) => (
                  <div key={row.role} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 py-2">
                    <span className="font-mono text-2xs text-ink-mute tabular-nums">{row.size} / {row.weight}</span>
                    <span className={`min-w-0 truncate ${row.cls}`}>{row.sample}</span>
                  </div>
                ))}
              </div>
            </Column>

            <Column gap="md">
              <Text variant="kicker">{activePack.label} · 16px controls & 24px specimen</Text>
              <NavList aria-label="Icon pack live preview">
                <NavItem current icon={<Icon name="inbox" />} end={<Count value={8} />}>Inbox</NavItem>
                <NavItem icon={<Icon name="receipt" />} end={<Count value={3} />}>Receipts</NavItem>
                <NavItem icon={<Icon name="settings" />}>Preferences</NavItem>
              </NavList>
              <div className="grid grid-cols-6 gap-2">
                {SPECIMEN_ICONS.map((name) => (
                  <div key={name} title={name} className="flex flex-col items-center gap-1 rounded-md border border-line bg-raised p-2">
                    <Icon name={name} className="size-5 text-ink" />
                  </div>
                ))}
              </div>
            </Column>
          </div>
        </IconProvider>
      </Card>

      <CodeCard title="Font & icon pack root wiring" code={code} />
      <Cluster gap="md" wrap>
        <See view="foundations" id="typography">Open Typography reference</See>
        <See view="icons">Search all 163 icons across 9 packs</See>
      </Cluster>
    </Column>
  )
}

/* ———— Lesson 4: Motion System ———— */

const PRESET_LABELS: Record<'off' | MotionPresetName, string> = {
  off: 'Off',
  quiet: 'Minimal',
  calm: 'Calm',
  premium: 'Rich',
}

function MotionSystemLesson({
  animated,
  ease,
  pace,
  motionSettings,
  onChangeMotion,
}: {
  animated: boolean
  ease: MotionEase
  pace: number
  motionSettings: MotionSettings
  onChangeMotion: (next: Partial<KeptMotion>) => void
}) {
  const [tab, setTab] = React.useState('focus')
  const [count, setCount] = React.useState(12)
  const [progress, setProgress] = React.useState(35)
  const [done, setDone] = React.useState(false)
  const [sheetOpen, setSheetOpen] = React.useState(false)

  const activePreset: 'off' | MotionPresetName = !animated ? 'off' : motionSettings.preset

  const code = [
    `import { MotionProvider } from '@acaprino/sigrid'`,
    `import { MotionChoice, useKeptMotion } from '@acaprino/sigrid/assemblies'`,
    ``,
    `const [motion, setMotion] = useKeptMotion('my-app.motion')`,
    ``,
    `<MotionProvider animated={motion.enabled} ease={motion.ease} pace={motion.pace} settings={motion.settings}>`,
    `  <App />`,
    `</MotionProvider>`,
  ].join('\n')

  return (
    <Column gap="xl">
      <Grid min="sm" gap="md">
        <RuleRow
          icon="animations"
          title="Gesture-driven only"
          text="Nothing loops except loading skeletons. Motion answers a tap, drag, or live datum — and every screen stays 100% functional when motion is turned off."
        />
        <RuleRow
          icon="clock"
          title="One named registry"
          text="No component invents its own ms or curve. Every movement reads --motion-t-<name> from the registry (90–340 ms) so users control speed and feel in one place."
        />
        <RuleRow
          icon="sliders"
          title="Two physics springs"
          text="Calm spring (critically damped, zero bounce) moves tabs, sheets, and direct gestures. Lively spring (subtle snap) is reserved for rare completions and toggles."
        />
      </Grid>

      <Card pad="lg" gap="lg" data-primary-free="" data-surface-free="">
        <Column gap="xs">
          <Heading level={3} size="card">Live Motion Playground</Heading>
          <Text variant="muted">Switch preset, easing curve, and pace, then interact with the three controls below to feel the difference immediately.</Text>
        </Column>

        <Grid min="sm" gap="md">
          <Column gap="xs">
            <Text variant="note">Preset (applies live across showcase)</Text>
            <ToggleGroup
              aria-label="Tutorial motion preset"
              value={activePreset}
              onValueChange={(v) => {
                if (v === 'off') onChangeMotion({ enabled: false })
                else if (isMotionPreset(v)) onChangeMotion({ enabled: true, settings: { ...motionSettings, preset: v } })
              }}
              animated={animated}
            >
              <ToggleGroupItem value="off">{PRESET_LABELS.off}</ToggleGroupItem>
              {(['quiet', 'calm', 'premium'] as const).map((p) => (
                <ToggleGroupItem key={p} value={p}>{PRESET_LABELS[p]}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Easing curve</Text>
            <ToggleGroup
              aria-label="Tutorial easing curve"
              value={ease}
              onValueChange={(v) => isMotionEase(v) && onChangeMotion({ ease: v })}
              animated={animated}
              className="flex-wrap"
            >
              {MOTION_EASE_NAMES.slice(0, 3).map((name) => (
                <ToggleGroupItem key={name} value={name}>{name}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Global pace</Text>
            <ToggleGroup
              aria-label="Tutorial pace"
              value={String(pace)}
              onValueChange={(v) => v && onChangeMotion({ pace: Number(v) })}
              animated={animated}
            >
              <ToggleGroupItem value="0.75">Fast 0.75×</ToggleGroupItem>
              <ToggleGroupItem value="1">Normal 1×</ToggleGroupItem>
              <ToggleGroupItem value="1.5">Slow 1.5×</ToggleGroupItem>
            </ToggleGroup>
          </Column>
        </Grid>

        <Grid min="sm" gap="md">
          <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-paper p-4">
            <Text variant="strong">1. Calm spring & lively toggle</Text>
            <ToggleGroup aria-label="Mode demo" value={tab} onValueChange={(v) => v && setTab(v)} animated={animated}>
              <ToggleGroupItem value="focus">Focus</ToggleGroupItem>
              <ToggleGroupItem value="review">Review</ToggleGroupItem>
              <ToggleGroupItem value="ship">Ship</ToggleGroupItem>
            </ToggleGroup>
            <Cluster gap="md" wrap>
              <Switch checked={done} onCheckedChange={setDone} animated={animated}>Complete milestone</Switch>
              <Checkbox label="Ship notes" checked={done} onCheckedChange={(c) => setDone(c === true)} animated={animated} />
            </Cluster>
          </div>

          <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-paper p-4">
            <Text variant="strong">2. Live data & height reveal</Text>
            <Cluster gap="sm" align="center">
              <Button size="xs" variant="outline" onClick={() => { setCount((c) => Math.max(0, c - 1)); setProgress((p) => Math.max(10, p - 15)) }}>− 1</Button>
              <Count value={count} label="tasks" reserve />
              <Button size="xs" variant="outline" onClick={() => { setCount((c) => c + 1); setProgress((p) => Math.min(100, p + 15)) }}>+ 1</Button>
            </Cluster>
            <Progress aria-label="Demo completion" value={progress} />
            <Disclosure label="Reveal smooth inline details" animated={animated}>
              <Text variant="soft">Disclosures animate height cleanly without jumping surrounding rows.</Text>
            </Disclosure>
          </div>

          <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-paper p-4">
            <Text variant="strong">3. Directional surface settle</Text>
            <Text variant="caption">Drawers and sheets enter from their edge and track drag gestures 1:1 on touch.</Text>
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm">Open side sheet</Button>
              </SheetTrigger>
              <SheetContent side="right" animated={animated}>
                <SheetHeader>
                  <SheetTitle>Calm edge settle</SheetTitle>
                  <SheetDescription>Sheets enter and exit from the exact same edge and stay instant under reduced motion.</SheetDescription>
                </SheetHeader>
              </SheetContent>
            </Sheet>
          </div>
        </Grid>

        {/* Live registry tokens */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-line p-3">
            <Column gap="xs">
              <Text variant="note">Tactical tween scale (MOTION_TIMES)</Text>
              <Cluster gap="xs" wrap>
                {(Object.entries(MOTION_TIMES) as [string, number][]).map(([name, ms]) => (
                  <Badge key={name} variant="secondary">{name}: {ms} ms</Badge>
                ))}
              </Cluster>
            </Column>
          </div>
          <div className="rounded-md border border-line p-3">
            <Column gap="xs">
              <Text variant="note">Physics springs (MOTION_SPRINGS)</Text>
              <Cluster gap="xs" wrap>
                <Badge variant="outline">calm · k={MOTION_SPRINGS.calm.stiffness} d={MOTION_SPRINGS.calm.damping}</Badge>
                <Badge variant="outline">lively · k={MOTION_SPRINGS.lively.stiffness} d={MOTION_SPRINGS.lively.damping}</Badge>
              </Cluster>
            </Column>
          </div>
        </div>
      </Card>

      <CodeCard title="Root motion wiring" code={code} />
      <Cluster gap="md" wrap>
        <See view="foundations" id="motion-settings">Open full Motion settings</See>
        <See view="foundations" id="motion-feel">Compare easing curves</See>
      </Cluster>
    </Column>
  )
}

/* ———— Lesson 5: Interaction, Commands, Undo & Sound ———— */

const INITIAL_ITEMS = [
  { id: 'i1', title: 'Review Q3 design tokens', meta: 'Today' },
  { id: 'i2', title: 'Send updated contrast audit', meta: 'Tomorrow' },
  { id: 'i3', title: 'Trim unused sidebar controls', meta: 'Fri' },
]

function InteractionSandboxInner({
  soundEnabled,
  onSoundEnabled,
  animated,
}: {
  soundEnabled: boolean
  onSoundEnabled: (on: boolean) => void
  animated: boolean
}) {
  const [items, setItems] = React.useState(INITIAL_ITEMS)
  const [archived, setArchived] = React.useState(3)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const [fieldError, setFieldError] = React.useState<string | undefined>(undefined)
  const [events, setEvents] = React.useState<readonly InteractionEvent[]>([])

  useInteractionEvents((event) => {
    setEvents((prev) => [event, ...prev].slice(0, 5))
  })

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) =>
      setNotices((list) => list.filter((n) => n.id !== entry.id)),
  })

  const archiveItem = (item: (typeof INITIAL_ITEMS)[number]) => {
    setItems((prev) => prev.filter((x) => x.id !== item.id))
    setArchived((c) => c + 1)
  }
  const restoreItem = (item: (typeof INITIAL_ITEMS)[number]) => {
    setItems((prev) => (prev.some((x) => x.id === item.id) ? prev : [item, ...prev]))
    setArchived((c) => Math.max(0, c - 1))
  }

  return (
    <Card pad="lg" gap="lg" data-primary-free="" data-surface-free="">
      <Cluster justify="between" gap="md" wrap>
        <Column gap="xs">
          <Heading level={3} size="card">Live Semantic Bridge Lab</Heading>
          <Text variant="muted">Archive a task, hold to purge, or trigger validation. Watch the distant counter cue, Undo toast (press Z), and live event stream fire automatically.</Text>
        </Column>
        <Switch checked={soundEnabled} onCheckedChange={onSoundEnabled} animated={animated}>
          Enable sound feedback
        </Switch>
      </Cluster>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-paper p-4">
          <Split>
            <Text variant="strong">Inbox ({items.length})</Text>
            <Cluster gap="xs" align="center" wrap={false}>
              <Icon name="archive" className="shrink-0 text-ink-mute" />
              <Text variant="caption">Archived</Text>
              <Count value={archived} cue="tut-archive" label="archived items" reserve />
            </Cluster>
          </Split>

          {items.length > 0 ? (
            <ItemList aria-label="Tutorial inbox">
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  plain
                  title={item.title}
                  meta={item.meta}
                  actions={
                    <Button
                      size="xs"
                      variant="outline"
                      cue="tut-archive"
                      onAction={() => archiveItem(item)}
                      undo={{ label: `Archived “${item.title}”`, run: () => restoreItem(item) }}
                    >
                      Archive
                    </Button>
                  }
                />
              ))}
            </ItemList>
          ) : (
            <Note tone="info" title="Inbox empty">
              Press <Kbd>Z</Kbd> or click Undo in the notice below, or{' '}
              <Button size="xs" variant="link" onClick={() => { setItems(INITIAL_ITEMS); setArchived(3) }}>restore list</Button>.
            </Note>
          )}

          <Separator decorative />

          <Cluster gap="sm" wrap align="center">
            <Button
              size="sm"
              variant="destructive"
              hold
              onAction={() => {
                setItems([])
                setNotices((n) => [...n, { id: `purge-${Date.now()}`, text: 'Cleared sample inbox', undo: { label: 'Restore', onClick: () => setItems(INITIAL_ITEMS) } }])
              }}
            >
              Hold to clear
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFieldError((prev) => (prev ? undefined : 'Workspace slug cannot contain spaces'))}
            >
              {fieldError ? 'Clear form error' : 'Trigger reject cue'}
            </Button>
          </Cluster>

          <FormField label="Workspace slug" error={fieldError}>
            <Input defaultValue="my studio" aria-invalid={Boolean(fieldError)} />
          </FormField>

          {notices.length > 0 ? (
            <Toasts
              items={notices}
              inline
              animated={animated}
              onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))}
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-paper p-4">
          <Split>
            <Text variant="strong">Live InteractionEvent stream</Text>
            <Badge variant="secondary">{events.length} recent</Badge>
          </Split>
          {events.length === 0 ? (
            <Text variant="caption">Click Archive, Hold to clear, or Trigger reject cue to inspect typed events emitted by CommandsProvider.</Text>
          ) : (
            <ul role="list" className="flex flex-col divide-y divide-line">
              {events.map((ev, idx) => (
                <li key={`${ev.ts}-${ev.kind}-${idx}`} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <Cluster gap="xs" wrap={false}>
                    <Badge variant={ev.kind === 'reject' ? 'destructive' : ev.kind === 'undo' ? 'outline' : 'secondary'}>
                      {ev.kind}
                    </Badge>
                    <span className="truncate font-mono text-ink">{ev.label ?? ev.cue ?? ev.commandId ?? ev.tone}</span>
                  </Cluster>
                  <span className="shrink-0 font-mono text-2xs text-ink-mute">{ev.source}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}

function InteractionSoundLesson({
  animated,
  soundSamples,
}: {
  animated: boolean
  soundSamples?: InteractionSoundSamples
}) {
  const [bridge] = React.useState(createInteractionBridge)
  const [soundEnabled, setSoundEnabled] = React.useState(false)

  const code = [
    `<Button`,
    `  onAction={() => archive(item)}`,
    `  cue="archive-count"`,
    `  undo={{ label: \`Archived \${item.title}\`, run: () => restore(item) }}`,
    `>`,
    `  Archive`,
    `</Button>`,
    ``,
    `<Count value={archived} cue="archive-count" />`,
    `<InteractionSound enabled={sound.enabled} volume={sound.volume} />`,
  ].join('\n')

  return (
    <Column gap="xl">
      <Grid min="sm" gap="md">
        <RuleRow
          icon="undo"
          title="Do immediately, offer Undo (R12)"
          text="Reversible actions execute at once and push an Undo entry onto the stack (press Z outside fields). Only irreversible actions ask first with ConfirmDialog or hold."
        />
        <RuleRow
          icon="notifications"
          title="Distant cues, zero prop drilling"
          text="Name a cue on useCommand or Button onAction, then pass the same cue to <Count cue='...' /> anywhere on screen to pulse it calmly when the action commits."
        />
        <RuleRow
          icon="sliders"
          title="Opt-in semantic audio"
          text="Mount <InteractionSound /> once at the root. Sounds answer commit, toggle, reject, undo, detent, and cue automatically — apps never play sounds by hand."
        />
      </Grid>

      <InteractionProvider bridge={bridge}>
        <CommandsProvider palette={false} keysIn="[data-tutorial-interaction]">
          <InteractionSound enabled={soundEnabled} volume={0.45} samples={soundSamples} />
          <div data-tutorial-interaction="">
            <InteractionSandboxInner
              soundEnabled={soundEnabled}
              onSoundEnabled={setSoundEnabled}
              animated={animated}
            />
          </div>
        </CommandsProvider>
      </InteractionProvider>

      <CodeCard title="Semantic action + Undo + distant cue" code={code} />
      <Cluster gap="md" wrap>
        <See view="components" id="toasts">See Toasts & Undo stack</See>
        <See view="assemblies" id="command-palette">See CommandPalette</See>
      </Cluster>
    </Column>
  )
}

/* ———— Lesson 6: AppShell & Responsive Layouts ———— */

const NAV_DECISIONS = [
  { places: '2–5 equal views', desktop: 'ToolbarTabs in title bar', phone: 'BottomTabs at thumb foot', view: 'layouts' as const, id: 'toolbar-tabs' },
  { places: '6+ views or counts', desktop: 'Sidebar → Icon Rail', phone: 'Slide-over Drawer', view: 'layouts' as const, id: 'sidebar' },
  { places: 'Open files / notes', desktop: 'DocumentTabs (unified sheet)', phone: 'Full-width tab strip', view: 'layouts' as const, id: 'document-tabs' },
  { places: 'Drill-down hierarchy', desktop: 'ContentSplit list + detail', phone: 'NavPages with edge-swipe back', view: 'layouts' as const, id: 'nav-pages' },
  { places: 'Jump to any command', desktop: 'CommandPalette (Ctrl K)', phone: 'Search button in title bar', view: 'assemblies' as const, id: 'command-palette' },
] as const

function LayoutShellLesson({ animated }: { animated: boolean }) {
  const [frame, setFrame] = React.useState<'line' | 'sheet' | 'unified'>('sheet')
  const [viewport, setViewport] = React.useState<'desktop' | 'compact' | 'phone'>('desktop')
  const go = React.useContext(Go)

  const sidebarMode = viewport === 'desktop' ? 'Full sidebar' : viewport === 'compact' ? 'Icon rail' : 'Slide-over drawer'
  const inspectorMode = viewport === 'desktop' ? 'Docked column' : viewport === 'compact' ? 'Side overlay' : 'Full-screen page'

  const code = [
    `import { AppShell, Sidebar, SidebarGroup, NavItem, TitleBar, Toolbar, ToolbarBrand } from '@acaprino/sigrid/layout'`,
    ``,
    `<AppShell`,
    frame !== 'line' ? `  frame="sheet"` : `  frame="line"`,
    frame === 'unified' ? `  top="unified"` : null,
    `  titleBar={<TitleBar><Toolbar><ToolbarBrand name="My App" /></Toolbar></TitleBar>}`,
    `  sidebar={<Sidebar aria-label="Main">...</Sidebar>}`,
    `>`,
    `  <MainContent />`,
    `</AppShell>`,
  ].filter(Boolean).join('\n')

  return (
    <Column gap="xl">
      <Card pad="lg" gap="lg" data-surface-free="">
        <Column gap="xs">
          <Heading level={3} size="card">Interactive AppShell Architecture</Heading>
          <Text variant="muted">AppShell measures its own container width ({APP_SHELL_STEPS.rail}px / {APP_SHELL_STEPS.sidebar}px / {APP_SHELL_STEPS.inspector}px) and collapses regions in a fixed order — never write manual sidebar media queries.</Text>
        </Column>

        <Grid min="sm" gap="md">
          <Column gap="xs">
            <Text variant="note">Frame form</Text>
            <ToggleGroup
              aria-label="Tutorial shell frame"
              value={frame}
              onValueChange={(v) => { if (v === 'line' || v === 'sheet' || v === 'unified') setFrame(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="line">Line</ToggleGroupItem>
              <ToggleGroupItem value="sheet">Sheet</ToggleGroupItem>
              <ToggleGroupItem value="unified">Unified</ToggleGroupItem>
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">
              Container width ({viewport === 'desktop' ? `≥ ${APP_SHELL_STEPS.inspector}px` : viewport === 'compact' ? `${APP_SHELL_STEPS.rail}–${APP_SHELL_STEPS.sidebar}px` : `< ${APP_SHELL_STEPS.rail}px`})
            </Text>
            <ToggleGroup
              aria-label="Tutorial viewport step"
              value={viewport}
              onValueChange={(v) => { if (v === 'desktop' || v === 'compact' || v === 'phone') setViewport(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
              <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
              <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
            </ToggleGroup>
          </Column>
        </Grid>

        {/* Live structural diagram */}
        <div
          className={`mx-auto flex w-full flex-col overflow-hidden rounded-lg border border-line transition-all ${
            viewport === 'phone' ? 'max-w-72' : viewport === 'compact' ? 'max-w-lg' : 'max-w-full'
          } ${frame === 'line' ? 'bg-paper' : 'bg-sidebar-paper'}`}
        >
          <div className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${frame === 'line' ? 'border-b border-line bg-paper' : 'bg-sidebar-paper'}`}>
            <div className="flex min-w-0 items-center gap-2">
              {viewport === 'phone' ? <Icon name="layout" className="shrink-0 text-ink-mute" /> : null}
              <span className="shrink-0 font-semibold text-ink">My App</span>
              {frame === 'unified' && viewport !== 'phone' ? (
                <div className="flex min-w-0 items-center gap-1">
                  <Badge variant="secondary">Notes.md</Badge>
                  <Badge variant="outline">Plan.md</Badge>
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {viewport !== 'phone' ? <Badge variant="outline">Ctrl K</Badge> : <Icon name="search" className="size-3.5 text-ink-mute" />}
              <span className="inline-flex h-6 items-center rounded-sm bg-primary px-2 text-2xs font-medium text-primary-foreground">New</span>
            </div>
          </div>
          {frame === 'unified' && viewport === 'phone' ? (
            <div className="flex items-center gap-1 border-b border-line bg-sidebar-paper px-3 pb-2">
              <Badge variant="secondary">Notes.md</Badge>
              <Badge variant="outline">Plan.md</Badge>
            </div>
          ) : null}
          <div className="flex min-h-44">
            {viewport !== 'phone' ? (
              <div className={`flex shrink-0 flex-col gap-2 bg-sidebar-paper p-2 text-xs text-sidebar-mute ${viewport === 'desktop' ? 'w-36' : 'w-12 items-center'} ${frame === 'line' ? 'border-e border-line' : ''}`}>
                <span className="rounded-sm bg-sidebar-selected px-2 py-1 text-sidebar-selected-ink">{viewport === 'desktop' ? 'Inbox' : 'I'}</span>
                <span className="px-2 py-1">{viewport === 'desktop' ? 'Today' : 'T'}</span>
                <span className="px-2 py-1">{viewport === 'desktop' ? 'Archive' : 'A'}</span>
              </div>
            ) : null}
            <div className={`flex min-w-0 flex-1 ${frame !== 'line' ? 'rounded-ts-lg border-t border-s border-line bg-paper' : 'bg-paper'}`}>
              <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                <Column gap="xs">
                  <Text variant="strong">Main Content Region</Text>
                  <Text variant="caption">Sidebar: {sidebarMode} · Inspector: {inspectorMode}</Text>
                </Column>
                {viewport === 'phone' ? (
                  <div className="mt-4 flex justify-around border-t border-line pt-2 text-2xs text-ink-mute">
                    <span className="font-medium text-accent">Inbox</span>
                    <span>Today</span>
                    <span>Archive</span>
                  </div>
                ) : null}
              </div>
              {viewport === 'desktop' ? (
                <div className="w-40 shrink-0 border-s border-line p-3 text-xs text-ink-soft">
                  <Column gap="xs">
                    <Text variant="strong">Inspector</Text>
                    <Text variant="caption">Docked beside content at ≥ {APP_SHELL_STEPS.inspector}px.</Text>
                  </Column>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <Column gap="sm">
          <Text variant="strong">Choosing navigation by structure</Text>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-2xs text-ink-mute">
                  <th scope="col" className="py-2 pe-4 text-start font-medium">When your app has</th>
                  <th scope="col" className="py-2 pe-4 text-start font-medium">Desktop</th>
                  <th scope="col" className="py-2 pe-4 text-start font-medium">Phone</th>
                  <th scope="col" className="py-2 text-end font-medium">Component</th>
                </tr>
              </thead>
              <tbody>
                {NAV_DECISIONS.map((row) => (
                  <tr key={row.places} className="border-t border-line text-ink-soft">
                    <th scope="row" className="py-2 pe-4 text-start font-medium text-ink">{row.places}</th>
                    <td className="py-2 pe-4">{row.desktop}</td>
                    <td className="py-2 pe-4">{row.phone}</td>
                    <td className="py-2 text-end">
                      <See view={row.view} id={row.id}>Inspect</See>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Column>
      </Card>

      <CodeCard title="Responsive AppShell wiring" code={code} />

      <Card pad="lg" gap="md">
        <Heading level={3} size="card">You’re ready to build with Sigrid</Heading>
        <Text variant="soft">Jump into the component catalog, inspect 14 working app prototypes, or generate a ready-to-run project with <code className="font-mono text-xs">sigrid-new</code>.</Text>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => go('primitives')}><Icon name="package" />Browse Primitives</Button>
          <Button variant="outline" onClick={() => go('prototypes')}><Icon name="device" />Explore App prototypes</Button>
          <Button variant="outline" onClick={() => go('agents')}><Icon name="ai" />Scaffold with sigrid-new</Button>
        </Cluster>
      </Card>
    </Column>
  )
}

/* ———— Tutorial Page Wrapper ———— */

export default function TutorialView({
  lessonId,
  completed,
  onComplete,
  onSelectLesson,
  color,
  harmony,
  tone,
  scheme,
  sidebar,
  shape,
  density,
  animated,
  ease,
  pace,
  motionSettings,
  onApplyColorTheme,
  onChangeMotion,
  soundSamples,
}: TutorialViewProps) {
  const go = React.useContext(Go)

  // Compute initial resume lesson once on mount so marking it explored does not cascade through all 6 lessons.
  const [initialFallbackId] = React.useState<TutorialLessonId>(() => {
    const firstOpen = TUTORIAL_CHAPTERS.find((l) => !completed.includes(l.id))
    return firstOpen?.id ?? TUTORIAL_CHAPTERS[0]!.id
  })
  const activeLesson = React.useMemo(
    () => findTutorialLesson(lessonId) ?? findTutorialLesson(initialFallbackId) ?? TUTORIAL_CHAPTERS[0]!,
    [lessonId, initialFallbackId],
  )

  const activeIndex = TUTORIAL_CHAPTERS.findIndex((l) => l.id === activeLesson.id)
  const prevLesson = activeIndex > 0 ? TUTORIAL_CHAPTERS[activeIndex - 1] : undefined
  const nextLesson = activeIndex < TUTORIAL_CHAPTERS.length - 1 ? TUTORIAL_CHAPTERS[activeIndex + 1] : undefined

  // Count the currently viewed lesson as explored once opened so progress never reads zero.
  React.useEffect(() => {
    onComplete(activeLesson.id)
  }, [activeLesson.id, onComplete])

  const stepItems: StepItem[] = TUTORIAL_CHAPTERS.map((lesson) => ({
    label: lesson.shortLabel,
    description: lesson.duration,
    status: completed.includes(lesson.id) ? 'done' : 'todo',
  }))

  const exploredCount = Math.max(1, completed.length)

  return (
    <Page
      title="Start with Sigrid"
      lead="A 6-step interactive guide to Sigrid’s color engine, surfaces, typography, motion, interaction, and layouts (~6 minutes — jump to any lesson)."
      actions={
        <Badge variant="secondary">
          {exploredCount} / {TUTORIAL_CHAPTERS.length} explored
        </Badge>
      }
    >
      <Column gap="xl">
        <div className="border-b border-line pb-5">
          <Steps
            aria-label="Tutorial lessons"
            orientation="horizontal"
            steps={stepItems}
            current={activeIndex}
            onStepSelect={(index) => {
              const target = TUTORIAL_CHAPTERS[index]
              if (target) onSelectLesson(target.id)
            }}
          />
        </div>

        <section id={activeLesson.id} aria-labelledby={`${activeLesson.id}-title`} className="space-y-6">
          <Column gap="xs">
            <Cluster gap="xs" align="center">
              <Badge variant="outline">Lesson {activeIndex + 1} of {TUTORIAL_CHAPTERS.length}</Badge>
              <Text variant="note">{activeLesson.duration}</Text>
            </Cluster>
            <Heading id={`${activeLesson.id}-title`} level={2} size="section" tabIndex={-1} icon={<Icon name={activeLesson.icon} />}>
              {activeLesson.title}
            </Heading>
            <div className="max-w-2xl">
              <Text variant="muted">{activeLesson.summary}</Text>
            </div>
          </Column>

          {activeLesson.id === 'tutorial-color' ? (
            <ColorSystemLesson
              initialColor={color}
              initialHarmony={harmony}
              initialTone={tone}
              initialScheme={scheme}
              initialSidebar={sidebar}
              onApply={onApplyColorTheme}
              animated={animated}
            />
          ) : activeLesson.id === 'tutorial-surfaces' ? (
            <SurfacesShapeLesson initialShape={shape} initialDensity={density} animated={animated} />
          ) : activeLesson.id === 'tutorial-typography' ? (
            <TypographyIconsLesson animated={animated} />
          ) : activeLesson.id === 'tutorial-motion' ? (
            <MotionSystemLesson
              animated={animated}
              ease={ease}
              pace={pace}
              motionSettings={motionSettings}
              onChangeMotion={onChangeMotion}
            />
          ) : activeLesson.id === 'tutorial-interaction' ? (
            <InteractionSoundLesson animated={animated} soundSamples={soundSamples} />
          ) : (
            <LayoutShellLesson animated={animated} />
          )}
        </section>

        <nav aria-label="Tutorial navigation" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          {prevLesson ? (
            <Button variant="outline" onClick={() => onSelectLesson(prevLesson.id)}>
              <Icon name="moveLeft" className="rtl:rotate-180" />
              {prevLesson.shortLabel}
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => go('overview')}>
              <Icon name="moveLeft" className="rtl:rotate-180" />
              Back to Overview
            </Button>
          )}
          {nextLesson ? (
            <Button onClick={() => onSelectLesson(nextLesson.id)}>
              Next: {nextLesson.shortLabel}
              <Icon name="moveRight" className="rtl:rotate-180" />
            </Button>
          ) : (
            <Button onClick={() => go('primitives')}>
              Explore Primitives
              <Icon name="moveRight" className="rtl:rotate-180" />
            </Button>
          )}
        </nav>
      </Column>
    </Page>
  )
}
