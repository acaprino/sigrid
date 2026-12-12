// Interactive 8-step single-screen guided tour of Sigrid's core systems:
// Keeps one persistent StepStage mounted so Progress glides smoothly and each step slides directionally (`nav-page`).
import * as React from 'react'
import {
  COLOR_HARMONIES,
  COLORS,
  DENSITIES,
  DEFAULT_FONT,
  DREAMDIVER_ICONS,
  IconProvider,
  InteractionProvider,
  InteractionSound,
  MOTION_PRESETS,
  MOTION_TIMING,
  SHAPE_RADII,
  THEME_PRESET_IDS,
  THEME_SHAPES,
  useMedia,
  TOUCH_TARGET,
  apca,
  applyFont,
  colorPalette,
  contrast,
  createInteractionBridge,
  densityVariables,
  effectPlays,
  fontById,
  isDensityId,
  isMotionPreset,
  isThemeShape,
  movementMs,
  presetTone,
  themeVariables,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type FontId,
  type IconPack,
  type MotionEase,
  type MotionPresetName,
  type MotionSettings,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
} from '../src/index'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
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
  Heading,
  Icon,
  Input,
  Kbd,
  Progress,
  Select,
  Separator,
  Split,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import {
  ChipStrip,
  Disclosure,
  FieldDefaults,
  FieldGroup,
  FieldRow,
  FormField,
  ItemList,
  ItemRow,
  Note,
  Toasts,
  type ToastItem,
} from '../src/components'
import { APP_SHELL_STEPS, NavItem, NavList } from '../src/layout'
import { CommandsProvider, radioArrows, useInteractionUndo, type KeptMotion } from '../src/assemblies'
import { TUTORIAL_CHAPTERS, findTutorialLesson, type TutorialLessonId } from './catalog'
import { CURATED_ACCENTS } from './look-state'
import { Go, See } from './parts'
import { StepExtras, StepStage, type StepMeta } from './step-stage'

export type TutorialViewProps = {
  lessonId: string
  completed: readonly TutorialLessonId[]
  onComplete: (lesson: TutorialLessonId) => void
  onSelectLesson: (lesson: TutorialLessonId) => void
  color: string
  harmony: ColorHarmony
  tone: ThemeTone | null
  scheme: ThemeScheme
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
    scheme: ThemeScheme
  }) => void
  onChangeMotion: (next: Partial<KeptMotion>) => void
}

const STEPS: readonly StepMeta[] = TUTORIAL_CHAPTERS.map((lesson) => ({
  id: lesson.id,
  shortLabel: lesson.shortLabel,
  title: lesson.title,
  lead: lesson.summary,
}))

/* ———— Step 1: One seed colour ———— */

function SeedStep({
  initialColor,
  initialHarmony,
  initialTone,
  initialScheme,
  onApply,
  animated,
}: {
  initialColor: string
  initialHarmony: ColorHarmony
  initialTone: ThemeTone | null
  initialScheme: ThemeScheme
  onApply: TutorialViewProps['onApplyColorTheme']
  animated: boolean
}) {
  const [seed, setSeed] = React.useState(initialColor)
  const [applied, setApplied] = React.useState(false)

  const previewTheme = React.useMemo(
    () => colorPalette({ id: 'tutorial-seed', label: 'Preview', color: seed, harmony: 'monochromatic' }),
    [seed],
  )
  const vars = React.useMemo(
    () => themeVariables({ theme: previewTheme, scheme: initialScheme, tone: initialTone ?? presetTone('balanced') }),
    [previewTheme, initialScheme, initialTone],
  )

  // design-check-ignore-next-line color-value: fallback display hex when tokens are absent
  const primaryHex = vars['--color-primary'] ?? '#3b6ef5'
  // design-check-ignore-next-line color-value: fallback contrast white
  const onPrimaryHex = vars['--color-primary-foreground'] ?? '#ffffff'
  // design-check-ignore-next-line color-value: fallback paper hex
  const paperHex = vars['--color-paper'] ?? '#ffffff'
  const accentHex = vars['--color-accent'] ?? primaryHex
  const fillRatio = contrast(onPrimaryHex, primaryHex)
  const fillLc = Math.round(apca(onPrimaryHex, primaryHex))
  const textRatio = contrast(accentHex, paperHex)

  const code = [
    `import { applyTheme, colorPalette } from '@acaprino/sigrid'`,
    ``,
    `const palette = colorPalette({ id: 'my-app', label: 'My App', color: '${seed}' })`,
    `applyTheme(document.documentElement, { theme })`,
  ].join('\n')

  return (
    <Column gap="lg">
      <Card pad="lg" gap="lg" data-primary-region="">
        <Cluster justify="between" gap="md" wrap align="center">
          <Cluster gap="sm" wrap align="center">
            {CURATED_ACCENTS.map((accent) => {
              const active = seed.toLowerCase() === accent.hex.toLowerCase()
              return (
                <button
                  key={accent.hex}
                  type="button"
                  aria-label={accent.label}
                  aria-pressed={active}
                  onClick={() => setSeed(accent.hex)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 text-xs font-medium text-ink transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                    active ? 'border-accent-mark bg-selected text-selected-ink' : 'border-line bg-raised hover:bg-ink/4'
                  }`}
                >
                  <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: accent.hex }} />
                  {accent.label}
                </button>
              )
            })}
            <ColorPicker
              aria-label="Custom seed colour"
              size="sm"
              value={seed}
              swatches={COLORS}
              animated={animated}
              onValueChange={setSeed}
            />
          </Cluster>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onApply({ color: seed, harmony: initialHarmony, tone: initialTone, scheme: initialScheme })
              setApplied(true)
              window.setTimeout(() => setApplied(false), 1600)
            }}
          >
            <Icon name={applied ? 'check' : 'appearance'} />
            {applied ? 'Applied' : 'Apply to showcase'}
          </Button>
        </Cluster>

        <Separator decorative />

        <div style={vars as React.CSSProperties} className="text-ink">
          <Column gap="md">
            <Split>
              <Cluster gap="sm" align="center">
                <Checkbox label="Verified in OKLCH" defaultChecked animated={false} />
                <Badge variant="secondary">Fill {fillRatio.toFixed(1)}:1 · Lc {fillLc}</Badge>
                <Badge variant="secondary">Text {textRatio.toFixed(1)}:1</Badge>
              </Cluster>
              <Cluster gap="xs">
                <Button size="sm" variant="outline">Cancel</Button>
                <Button size="sm">Save</Button>
              </Cluster>
            </Split>
            <Progress aria-label="Contrast preview" value={72} />
          </Column>
        </div>
      </Card>

      <StepExtras
        code={code}
        codeTitle="View theme setup code"
        takeaway="Surfaces stay pure neutral gray; only primary actions, selection, and focus take your brand hue."
        footerLink={<See view="foundations" id="themes-colors">Open Themes &amp; Colors</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 2: Accent, Spot & Dark mode ———— */

const HARMONY_META: Record<ColorHarmony, { label: string; cue: string; count: number }> = {
  monochromatic: { label: 'Monochrome', cue: '1 hue · Accent & Spot share brand', count: 1 },
  complementary: { label: 'Complementary', cue: '2 hues · Opposite Spot (+180°)', count: 2 },
  analogous: { label: 'Analogous', cue: '3 hues · Neighbour Spot & marks', count: 3 },
  tetradic: { label: 'Tetradic', cue: '4 hues · 4-way Spot & chart marks', count: 4 },
}

const HARMONY_KEYS = ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3', '--color-harmony-4'] as const

function HarmonyDots({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center -space-x-1">
      {colors.map((hex, idx) => (
        <span
          key={idx}
          className="size-3 shrink-0 rounded-full ring-1 ring-raised"
          style={{ backgroundColor: hex }}
        />
      ))}
    </span>
  )
}

function HarmonyStep({
  initialColor,
  initialHarmony,
  initialScheme,
  initialTone,
  animated,
}: {
  initialColor: string
  initialHarmony: ColorHarmony
  initialScheme: ThemeScheme
  initialTone: ThemeTone | null
  animated: boolean
}) {
  const [harmony, setHarmony] = React.useState<ColorHarmony>(initialHarmony)
  const [scheme, setScheme] = React.useState<ThemeScheme>(initialScheme)
  const toneName = tonePresetOf(initialTone)

  const allVars = React.useMemo(() => {
    const compute = (mode: ColorHarmony) => {
      const theme = colorPalette({ id: `tutorial-${mode}`, label: mode, color: initialColor, harmony: mode })
      return themeVariables({ theme, scheme, tone: presetTone(toneName), harmony: mode })
    }
    return {
      monochromatic: compute('monochromatic'),
      complementary: compute('complementary'),
      analogous: compute('analogous'),
      tetradic: compute('tetradic'),
    } satisfies Record<ColorHarmony, Record<string, string>>
  }, [initialColor, scheme, toneName])

  const vars = allVars[harmony]
  const activeColors = HARMONY_KEYS.slice(0, HARMONY_META[harmony].count)
    .map((key) => vars[key])
    .filter((hex): hex is string => Boolean(hex))

  const code = [
    `const palette = colorPalette({`,
    `  id: 'my-app',`,
    `  label: 'My App',`,
    `  color: '${initialColor}',`,
    `  harmony: '${harmony}',`,
    `})`,
    `applyTheme(document.documentElement, { theme, scheme: '${scheme}' })`,
  ].join('\n')

  return (
    <Column gap="lg">
      {/* The preview draws in its own scheme, so it is a frame of its own on the page, not a panel inside a card (R4). */}
      <Column gap="md" data-primary-region="">
        <Cluster justify="between" gap="md" wrap align="center">
          <div role="radiogroup" aria-label="Colour harmony" onKeyDown={radioArrows} className="flex flex-wrap gap-2">
            {COLOR_HARMONIES.map((mode) => {
              const selected = harmony === mode
              const meta = HARMONY_META[mode]
              const modeVars = allVars[mode]
              const swatches = HARMONY_KEYS.slice(0, meta.count)
                .map((key) => modeVars[key])
                .filter((hex): hex is string => Boolean(hex))
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setHarmony(mode)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                    selected
                      ? 'border-accent-mark bg-selected text-selected-ink'
                      : 'border-line bg-raised text-ink hover:bg-ink/4'
                  }`}
                >
                  <HarmonyDots colors={swatches} />
                  <span>{meta.label}</span>
                </button>
              )
            })}
          </div>

          <ToggleGroup
            aria-label="Preview scheme"
            value={scheme}
            onValueChange={(v) => (v === 'light' || v === 'dark') && setScheme(v)}
            animated={animated}
          >
            <ToggleGroupItem value="light"><Icon name="sun" className="size-3.5" />Light</ToggleGroupItem>
            <ToggleGroupItem value="dark"><Icon name="moon" className="size-3.5" />Dark</ToggleGroupItem>
          </ToggleGroup>
        </Cluster>

        <div style={vars as React.CSSProperties} className="overflow-hidden rounded-lg border border-line bg-paper text-ink">
          <div className="grid sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="bg-sidebar-paper p-3">
              <NavList aria-label="Sample navigation" tone="sidebar" animated={false}>
                <NavItem current icon={<Icon name="inbox" />} end={<Count value={3} />}>Inbox</NavItem>
                <NavItem icon={<Icon name="date" />}>Today</NavItem>
                <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
              </NavList>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <Split>
                <Cluster gap="xs" align="center">
                  <Heading level={2} size="small">Release checklist</Heading>
                  <Badge tone="spot">Due today</Badge>
                </Cluster>
                <Button size="xs">Publish</Button>
              </Split>
              <ItemList aria-label="Sample checklist">
                <ItemRow plain title="Verify light and dark contrast" meta="Ready" />
                <ItemRow plain title="Keep secondary items neutral" meta="Tomorrow" />
              </ItemList>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-2xs text-ink-mute">
                <Cluster gap="sm" align="center" wrap>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-primary" />
                    Accent
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-spot" />
                    Spot
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <HarmonyDots colors={activeColors} />
                    {activeColors.length} {activeColors.length === 1 ? 'hue' : 'hues'}
                  </span>
                </Cluster>
                <span>{HARMONY_META[harmony].cue}</span>
              </div>
            </div>
          </div>
        </div>
      </Column>

      <StepExtras
        code={code}
        codeTitle="View harmony & dark mode code"
        takeaway={`${HARMONY_META[harmony].label}: ${HARMONY_META[harmony].cue}. Primary actions and selected rows always stay on your brand hue.`}
        footerLink={<See view="foundations" id="themes-colors">Open Themes &amp; Colors</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 3: Depth & shape ———— */

const ELEVATION_STEPS = [
  { name: 'Sunken', token: 'paper-2', cls: 'bg-paper-2' },
  { name: 'Page', token: 'paper', cls: 'bg-paper border border-line' },
  { name: 'Raised', token: 'raised', cls: 'bg-raised shadow-xs' },
  { name: 'Overlay', token: 'overlay', cls: 'bg-overlay shadow-md' },
  { name: 'Popover', token: 'popover', cls: 'bg-popover shadow-float' },
] as const

function SurfacesStep({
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
    `const palette = colorPalette({ id: 'app', label: 'App', color: '#00857a', shape: '${shape}' })`,
    `applyTheme(document.documentElement, { theme })`,
    `applyDensity(document.documentElement, '${density}')`,
  ].join('\n')

  return (
    <Column gap="lg">
      <Card pad="lg" gap="lg" data-primary-region="" data-surface-free="">
        <Cluster justify="between" gap="md" wrap>
          <Column gap="xs">
            <Text variant="note">Corner shape ({radii.join(' / ')} px)</Text>
            <ToggleGroup aria-label="Corner shape" value={shape} onValueChange={(v) => isThemeShape(v) && setShape(v)} animated={animated}>
              {THEME_SHAPES.map((s) => (
                <ToggleGroupItem key={s} value={s} className="capitalize">{s}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Density</Text>
            <ToggleGroup aria-label="Density" value={density} onValueChange={(v) => isDensityId(v) && setDensity(v)} animated={animated}>
              {DENSITIES.map((d) => (
                <ToggleGroupItem key={d.id} value={d.id}>{d.label}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Column>
        </Cluster>

        <div style={scopedStyle} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {ELEVATION_STEPS.map((level, i) => (
              <div key={level.token} className="flex flex-col gap-1.5">
                <div className={`flex h-14 items-end rounded-lg p-2 ${level.cls}`}>
                  <span className="font-mono text-2xs text-ink-mute">L{i + 1}</span>
                </div>
                <Text variant="caption">{level.name}</Text>
              </div>
            ))}
          </div>

          <Separator decorative />

          <Split>
            <Cluster gap="sm" wrap>
              <Button>Primary</Button>
              <Button variant="outline">Secondary</Button>
            </Cluster>
            <Badge variant="secondary">Radii {radii.join('/')}px · {densityDef.control.md}px</Badge>
          </Split>
        </div>
      </Card>

      <StepExtras
        code={code}
        codeTitle="View shape & density code"
        takeaway={`Control height: ${densityDef.control.md}px on desktop. With a finger, rows and fields are floored at ${TOUCH_TARGET}px; other controls are drawn at least 36px with a ${TOUCH_TARGET}px area to press around them.`}
        footerLink={<See view="primitives" id="composition">See Card &amp; surfaces</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 4: Field weights ———— */

function FieldsStep({ animated }: { animated: boolean }) {
  const [variant, setVariant] = React.useState<'outline' | 'soft' | 'quiet'>('outline')

  const code = [
    `import { FieldDefaults, FormField } from '@acaprino/sigrid/components'`,
    ``,
    `<FieldDefaults variant="${variant}">`,
    `  <FormField label="Workspace name"><Input /></FormField>`,
    `</FieldDefaults>`,
  ].join('\n')

  return (
    <Column gap="lg">
      <Card pad="lg" gap="lg">
        <ToggleGroup
          aria-label="Field weight"
          value={variant}
          onValueChange={(v) => {
            if (v === 'outline' || v === 'soft' || v === 'quiet') setVariant(v)
          }}
          animated={animated}
        >
          <ToggleGroupItem value="outline">Outline</ToggleGroupItem>
          <ToggleGroupItem value="soft">Soft</ToggleGroupItem>
          <ToggleGroupItem value="quiet">Quiet (in FieldGroup)</ToggleGroupItem>
        </ToggleGroup>

        {variant === 'quiet' ? (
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
        ) : (
          <FieldDefaults variant={variant}>
            <div className="grid gap-4 sm:grid-cols-2">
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
            </div>
          </FieldDefaults>
        )}
      </Card>

      <StepExtras
        code={code}
        codeTitle="View FieldDefaults code"
        takeaway="Outline fits standalone pages; soft fits airy mobile stacks; quiet belongs inside FieldGroup rows where hairlines frame each control."
        footerLink={<See view="components" id="form-field">See FormField &amp; FieldGroup</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 5: Type & icons ———— */

const PACK_OPTIONS: readonly { value: string; id: string; label: string; description: string; pack: IconPack; entry: string; symbol: string }[] = [
  { value: 'dreamdiver', id: 'dreamdiver', label: 'Dreamdiver', description: 'Editorial butt-cap (default)', pack: DREAMDIVER_ICONS, entry: '@acaprino/sigrid', symbol: 'DREAMDIVER_ICONS' },
  { value: 'neotokyo', id: 'neotokyo', label: 'Neo-Tokyo', description: 'Sharp 45° HUD chamfers', pack: NEOTOKYO_ICONS, entry: '@acaprino/sigrid/icons-neotokyo', symbol: 'NEOTOKYO_ICONS' },
  { value: 'xiox', id: 'xiox', label: 'Xiox', description: 'Carved solid silhouettes', pack: XIOX_ICONS, entry: '@acaprino/sigrid/icons-xiox', symbol: 'XIOX_ICONS' },
  { value: 'lucide', id: 'lucide', label: 'Lucide', description: 'Clean balanced strokes', pack: LUCIDE_ICONS, entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS' },
  { value: 'tabler', id: 'tabler', label: 'Tabler', description: 'Technical UI outlines', pack: TABLER_ICONS, entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS' },
  { value: 'phosphor', id: 'phosphor', label: 'Phosphor', description: 'Friendly soft contours', pack: PHOSPHOR_ICONS, entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS' },
  { value: 'hugeicons', id: 'hugeicons', label: 'Hugeicons', description: 'Superellipse outlines', pack: HUGEICONS, entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS' },
  { value: 'remix', id: 'remix', label: 'Remix', description: 'Crisp geometric contours', pack: REMIX_ICONS, entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS' },
]

const PACK_PREVIEW_ICONS: readonly IconName[] = ['home', 'search', 'tasks', 'settings']

const SAMPLE_ICONS: readonly IconName[] = ['home', 'inbox', 'search', 'tasks', 'date', 'receipt', 'folder', 'settings']

function TypographyStep({ animated }: { animated: boolean }) {
  const [font, setFont] = React.useState<FontId>(DEFAULT_FONT)
  const [packId, setPackId] = React.useState('dreamdiver')
  const activePack = PACK_OPTIONS.find((p) => p.id === packId) ?? PACK_OPTIONS[0]!

  const code = [
    `import { IconProvider, applyFont } from '@acaprino/sigrid'`,
    activePack.id === 'dreamdiver' ? `// Dreamdiver ships built-in.` : `import { ${activePack.symbol} } from '${activePack.entry}'`,
    ``,
    `applyFont(document.documentElement, '${font}')`,
    `<IconProvider pack={${activePack.symbol}}><App /></IconProvider>`,
  ].join('\n')

  return (
    <Column gap="lg">
      <Card pad="lg" gap="lg">
        <Cluster justify="between" gap="md" wrap align="end">
          <Column gap="xs">
            <Text variant="note">Typeface</Text>
            <ToggleGroup aria-label="Typeface" value={font} onValueChange={(v) => v && setFont(v as FontId)} animated={animated}>
              <ToggleGroupItem value="instrument"><span style={{ fontFamily: fontById('instrument').stack }}>Instrument Sans</span></ToggleGroupItem>
              <ToggleGroupItem value="figtree"><span style={{ fontFamily: fontById('figtree').stack }}>Figtree</span></ToggleGroupItem>
              <ToggleGroupItem value="plex"><span style={{ fontFamily: fontById('plex').stack }}>IBM Plex Sans</span></ToggleGroupItem>
              <ToggleGroupItem value="lexend"><span style={{ fontFamily: fontById('lexend').stack }}>Lexend</span></ToggleGroupItem>
              <ToggleGroupItem value="nunito"><span style={{ fontFamily: fontById('nunito').stack }}>Nunito</span></ToggleGroupItem>
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Icon pack</Text>
            <div className="w-52">
              <Select
                aria-label="Icon pack"
                value={packId}
                onValueChange={setPackId}
                animated={animated}
                options={PACK_OPTIONS}
                renderMark={(o) => (
                  <IconProvider pack={o.pack}>
                    <Icon name="home" className="size-4 shrink-0" />
                  </IconProvider>
                )}
                renderPreview={(o) => (
                  <IconProvider pack={o.pack}>
                    <span className="flex items-center justify-center gap-3 text-ink">
                      {PACK_PREVIEW_ICONS.map((name) => (
                        <Icon key={name} name={name} className="size-4" />
                      ))}
                    </span>
                  </IconProvider>
                )}
              />
            </div>
          </Column>
        </Cluster>

        <Separator decorative />

        <IconProvider pack={activePack.pack}>
          <div
            ref={(node) => { if (node) applyFont(node, font) }}
            className="grid gap-6 sm:grid-cols-2"
          >
            <Column gap="sm">
              <Heading level={2} size="section">Quarterly review</Heading>
              <Text as="p" variant="soft">
                Calm neutral surfaces keep long work sessions readable without eye strain.
              </Text>
              <Cluster gap="sm" wrap>
                {SAMPLE_ICONS.map((name) => (
                  <span key={name} title={name} className="inline-flex size-9 items-center justify-center rounded-md bg-paper text-ink">
                    <Icon name={name} className="size-4" />
                  </span>
                ))}
              </Cluster>
            </Column>

            <NavList aria-label="Sample navigation with active pack" animated={false}>
              <NavItem current icon={<Icon name="inbox" />} end={<Count value={8} />}>Inbox</NavItem>
              <NavItem icon={<Icon name="receipt" />} end={<Count value={3} />}>Receipts</NavItem>
              <NavItem icon={<Icon name="settings" />}>Preferences</NavItem>
            </NavList>
          </div>
        </IconProvider>
      </Card>

      <StepExtras
        code={code}
        codeTitle="View font & IconProvider code"
        takeaway="Interface text uses 7 fixed sizes (12–24px) and 3 weights (400/500/600), stepping up to 16px on touch phones."
        footerLink={
          <>
            <See view="foundations" id="typography">Typography reference</See>
            <See view="icons">Browse all 8 icon packs</See>
          </>
        }
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 6: Motion feel ———— */

const MOTION_STAGE_TABS = ['focus', 'review', 'ship'] as const
const MOTION_STAGE_CHIPS = [
  { id: 'tokens', label: 'Tokens' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'layout', label: 'Layout' },
  { id: 'motion', label: 'Motion' },
] as const

const MOTION_STAGE_CARDS = [
  {
    title: 'Step 2 · Accent & spot',
    subtitle: 'Incoming panel slides directionally while progress glides smoothly.',
    badge: 'Saved',
    progress: 38,
  },
  {
    title: 'Step 3 · Shape & density',
    subtitle: 'Switch presets above to watch slide timing, stagger and bounce change live.',
    badge: 'Applied',
    progress: 86,
  },
] as const

function MotionStep({
  animated,
  pace,
  motionSettings,
  onChangeMotion,
}: {
  animated: boolean
  pace: number
  motionSettings: MotionSettings
  onChangeMotion: (next: Partial<KeptMotion>) => void
}) {
  const [run, setRun] = React.useState(0)
  const [tab, setTab] = React.useState<(typeof MOTION_STAGE_TABS)[number]>('focus')
  const [count, setCount] = React.useState(12)
  const [done, setDone] = React.useState(false)
  const [selectedChip, setSelectedChip] = React.useState<string | null>(null)

  const activePreset: 'off' | MotionPresetName = !animated ? 'off' : motionSettings.preset
  const prevPreset = React.useRef(activePreset)

  const replay = React.useCallback(() => {
    setRun((n) => n + 1)
    setTab((current) => {
      const idx = MOTION_STAGE_TABS.indexOf(current)
      return MOTION_STAGE_TABS[(idx + 1) % MOTION_STAGE_TABS.length]!
    })
    setDone((d) => !d)
    setCount((c) => c + 1)
  }, [])

  // Replay the live stage one frame after switching preset so MotionProvider has already written the new CSS variables.
  React.useEffect(() => {
    if (prevPreset.current === activePreset) return
    prevPreset.current = activePreset
    const frame = requestAnimationFrame(() => replay())
    return () => cancelAnimationFrame(frame)
  }, [activePreset, replay])

  const liveSettings: MotionSettings = activePreset === 'off'
    ? motionSettings
    : { ...motionSettings, preset: activePreset }
  const msOf = (name: 'nav-page' | 'peak' | 'press') =>
    activePreset === 'off' ? 0 : Math.round(movementMs(name, liveSettings) * pace)
  const pageMs = msOf('nav-page')
  const peakMs = msOf('peak')
  const pressMs = msOf('press')
  const hasStagger = activePreset !== 'off' && effectPlays('stagger', liveSettings)
  const hasBounce = activePreset !== 'off' && effectPlays('bounce', liveSettings)
  const presetSummary = activePreset === 'off'
    ? 'All motion off — every transition snaps instantly (0 ms).'
    : MOTION_PRESETS[activePreset].hint

  const stageCard = MOTION_STAGE_CARDS[run % MOTION_STAGE_CARDS.length]!
  const chipItems = React.useMemo(
    () =>
      MOTION_STAGE_CHIPS.map((chip) => ({
        value: `${run}-${chip.id}`,
        label: chip.label,
        pressed: selectedChip === chip.id,
      })),
    [run, selectedChip],
  )

  const code = [
    `import { MotionProvider } from '@acaprino/sigrid'`,
    `import { useKeptMotion } from '@acaprino/sigrid/assemblies'`,
    ``,
    `const [motion] = useKeptMotion('my-app.motion')`,
    `<MotionProvider animated={motion.enabled} settings={motion.settings}><App /></MotionProvider>`,
  ].join('\n')

  return (
    <Column gap="lg">
      <Card pad="lg" gap="lg">
        <Column gap="sm">
          <Split>
            <Column gap="xs">
              <Text variant="note">Motion preset (live preview plays on every switch)</Text>
              <ToggleGroup
                aria-label="Motion preset"
                value={activePreset}
                onValueChange={(v) => {
                  if (v === 'off') onChangeMotion({ enabled: false })
                  else if (isMotionPreset(v)) onChangeMotion({ enabled: true, settings: { ...motionSettings, preset: v } })
                }}
                animated={animated}
              >
                <ToggleGroupItem value="off">Off</ToggleGroupItem>
                <ToggleGroupItem value="quiet">Minimal</ToggleGroupItem>
                <ToggleGroupItem value="calm">Calm</ToggleGroupItem>
                <ToggleGroupItem value="premium">Rich</ToggleGroupItem>
              </ToggleGroup>
            </Column>
            <Button size="xs" variant="outline" animated={animated} onClick={replay}>
              <Icon name="refresh" />
              Replay
            </Button>
          </Split>

          <Text variant="caption">{presetSummary}</Text>

          <Cluster gap="md" wrap>
            <Text variant="note" mono>Page: {pageMs} ms</Text>
            <Text variant="note" mono>Stagger: {hasStagger ? `${MOTION_TIMING.stagger.gap} ms` : 'off'}</Text>
            <Text variant="note" mono>Peak: {peakMs > 0 ? `${peakMs} ms${hasBounce ? ' (bounce)' : ' (flat)'}` : '0 ms'}</Text>
            <Text variant="note" mono>Press: {pressMs} ms</Text>
          </Cluster>
        </Column>

        <Separator decorative />

        <div>
          <Column gap="md">
            <Column gap="xs">
              <Text variant="note">1. Page slide, completion pop &amp; progress glide</Text>
              <div className="overflow-x-clip">
                <div
                  key={run}
                  data-reveal={animated && run > 0 ? 'page' : undefined}
                  data-from={run % 2 === 1 ? 'end' : 'start'}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2.5"
                >
                  <div className="flex flex-col">
                    <Text variant="strong">{stageCard.title}</Text>
                    <Text variant="caption">{stageCard.subtitle}</Text>
                  </div>
                  <Badge key={`peak-${run}`} data-peak={animated && run > 0 ? '' : undefined} tone="success">
                    {stageCard.badge}
                  </Badge>
                </div>
              </div>
              <Progress aria-label="Live progress motion preview" value={stageCard.progress} />
            </Column>

            <Column gap="xs">
              <Text variant="note">2. Staggered chip arrival ({hasStagger ? `+${MOTION_TIMING.stagger.gap} ms cascade` : pageMs > 0 ? 'simultaneous' : 'instant'})</Text>
              <ChipStrip
                aria-label="Staggered chip arrival preview"
                surface="sheet"
                animated={animated}
                items={chipItems}
                onToggle={(value) => {
                  const id = value.slice(value.indexOf('-') + 1)
                  setSelectedChip((cur) => (cur === id ? null : id))
                }}
              />
            </Column>

            <Separator decorative />

            <Column gap="sm">
              <Text variant="note">3. Interactive controls (try clicking directly too)</Text>
              <Cluster gap="lg" wrap align="center">
                <ToggleGroup
                  aria-label="Sample views"
                  value={tab}
                  onValueChange={(v) => {
                    if (v === 'focus' || v === 'review' || v === 'ship') setTab(v)
                  }}
                  animated={animated}
                >
                  <ToggleGroupItem value="focus">Focus</ToggleGroupItem>
                  <ToggleGroupItem value="review">Review</ToggleGroupItem>
                  <ToggleGroupItem value="ship">Ship</ToggleGroupItem>
                </ToggleGroup>

                <Switch checked={done} onCheckedChange={setDone} animated={animated}>
                  Complete milestone
                </Switch>

                <Cluster gap="xs" align="center">
                  <Button size="xs" variant="outline" animated={animated} onClick={() => setCount((c) => Math.max(0, c - 1))}>− 1</Button>
                  <Count value={count} label={(n) => (n === 1 ? 'item' : 'items')} reserve />
                  <Button size="xs" variant="outline" animated={animated} onClick={() => setCount((c) => c + 1)}>+ 1</Button>
                </Cluster>
              </Cluster>

              <Disclosure label="Test smooth height reveal" animated={animated}>
                <Text variant="soft">Disclosures reveal height smoothly with zero layout jump, and snap cleanly when motion is off.</Text>
              </Disclosure>
            </Column>
          </Column>
        </div>
      </Card>

      <StepExtras
        code={code}
        codeTitle="View MotionProvider code"
        takeaway="Every duration and spring reads from one named registry so reduced-motion preferences work everywhere at once."
        footerLink={<See view="foundations" id="motion-settings">Open full Motion settings</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 7: Instant action, Undo & cues ———— */

const INITIAL_INBOX = [
  { id: 'i1', title: 'Review Q3 design tokens', meta: 'Today' },
  { id: 'i2', title: 'Send updated contrast audit', meta: 'Tomorrow' },
  { id: 'i3', title: 'Trim unused sidebar badges', meta: 'Fri' },
]

function InteractionSandbox({
  soundEnabled,
  onSoundEnabled,
  animated,
}: {
  soundEnabled: boolean
  onSoundEnabled: (on: boolean) => void
  animated: boolean
}) {
  const [items, setItems] = React.useState(INITIAL_INBOX)
  const [archived, setArchived] = React.useState(3)
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) =>
      setNotices((list) => list.filter((n) => n.id !== entry.id)),
  })

  const archiveItem = (item: (typeof INITIAL_INBOX)[number]) => {
    setItems((prev) => prev.filter((x) => x.id !== item.id))
    setArchived((c) => c + 1)
  }
  const restoreItem = (item: (typeof INITIAL_INBOX)[number]) => {
    setItems((prev) => (prev.some((x) => x.id === item.id) ? prev : [item, ...prev]))
    setArchived((c) => Math.max(0, c - 1))
  }

  return (
    <Card pad="lg" gap="md">
      <Split>
        <Cluster gap="sm" align="center">
          <Text variant="strong">Inbox</Text>
          <Cluster gap="xs" align="center" wrap={false}>
            <Icon name="archive" className="size-3.5 text-ink-mute" />
            <Text variant="caption">Archived</Text>
            <Count value={archived} cue="tut-archive" label={(n) => (n === 1 ? 'archived item' : 'archived items')} reserve />
          </Cluster>
        </Cluster>
        <Switch checked={soundEnabled} onCheckedChange={onSoundEnabled} animated={animated}>
          Sound
        </Switch>
      </Split>

      {items.length > 0 ? (
        <ItemList aria-label="Sample inbox">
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
        <Note tone="info" title="Inbox cleared">
          Press <Kbd inText>Z</Kbd> or click Undo below, or{' '}
          <Button size="xs" variant="ghost" onClick={() => { setItems(INITIAL_INBOX); setArchived(3) }}>restore list</Button>.
        </Note>
      )}

      {notices.length > 0 ? (
        <Toasts
          items={notices}
          inline
          animated={animated}
          onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))}
        />
      ) : null}
    </Card>
  )
}

function InteractionStep({
  animated,
}: {
  animated: boolean
}) {
  const [bridge] = React.useState(createInteractionBridge)
  const [soundEnabled, setSoundEnabled] = React.useState(false)

  const code = [
    `<Button onAction={() => archive(item)} cue="archive" undo={{ label: 'Archived', run: () => restore(item) }}>`,
    `  Archive`,
    `</Button>`,
    `<Count value={archived} cue="archive" />`,
  ].join('\n')

  return (
    <Column gap="lg">
      <InteractionProvider bridge={bridge}>
        <CommandsProvider palette={false} keysIn="[data-tutorial-interaction]">
          <InteractionSound enabled={soundEnabled} volume={0.45} />
          <div data-tutorial-interaction="">
            <InteractionSandbox soundEnabled={soundEnabled} onSoundEnabled={setSoundEnabled} animated={animated} />
          </div>
        </CommandsProvider>
      </InteractionProvider>

      <StepExtras
        code={code}
        codeTitle="View Undo & cue code"
        takeaway="Reversible actions skip confirmation dialogs and stack up to 10 Undo entries reachable with Z (R12)."
        footerLink={<See view="components" id="toasts">See Toasts &amp; Undo</See>}
        animated={animated}
      />
    </Column>
  )
}

/* ———— Step 8: Responsive AppShell ———— */

function LayoutStep({ animated }: { animated: boolean }) {
  const [frame, setFrame] = React.useState<'line' | 'sheet' | 'unified'>('sheet')
  // Where the showcase's own frame has a drawer (under its sidebar step, shell.tsx) the sample starts as a phone: the
  // frame the person is looking at.
  const onPhone = useMedia(`(width < ${APP_SHELL_STEPS.sidebar}px)`)
  const [chosen, setViewport] = React.useState<'desktop' | 'compact' | 'phone' | null>(null)
  const viewport = chosen ?? (onPhone ? 'phone' : 'desktop')

  const sidebarMode = viewport === 'desktop' ? 'Sidebar' : viewport === 'compact' ? 'Icon rail' : 'Drawer'
  const inspectorMode = viewport === 'desktop' ? 'Docked' : viewport === 'compact' ? 'Overlay' : 'Full page'

  const code = [
    `import { AppShell, Sidebar } from '@acaprino/sigrid/layout'`,
    ``,
    `<AppShell frame="${frame === 'line' ? 'line' : 'sheet'}"${frame === 'unified' ? ' top="unified"' : ''} sidebar={<Sidebar>...</Sidebar>}>`,
    `  <MainContent />`,
    `</AppShell>`,
  ].join('\n')

  return (
    <Column gap="lg">
      {/* The stage lies on the page, not in a card: the window drawn in it has the page's own surfaces (the sidebar's
          ground, the sheet, the inspector), and a page inside a raised card would turn the ladder upside down (R4). */}
      <Column gap="lg">
        <Cluster justify="between" gap="md" wrap>
          <Column gap="xs">
            <Text variant="note">Viewport size</Text>
            <ToggleGroup
              aria-label="Viewport size"
              value={viewport}
              onValueChange={(v) => { if (v === 'desktop' || v === 'compact' || v === 'phone') setViewport(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
              <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
              <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
            </ToggleGroup>
          </Column>

          <Column gap="xs">
            <Text variant="note">Frame style</Text>
            <ToggleGroup
              aria-label="Frame style"
              value={frame}
              onValueChange={(v) => { if (v === 'line' || v === 'sheet' || v === 'unified') setFrame(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="line">Line</ToggleGroupItem>
              <ToggleGroupItem value="sheet">Sheet</ToggleGroupItem>
              <ToggleGroupItem value="unified">Unified</ToggleGroupItem>
            </ToggleGroup>
          </Column>
        </Cluster>

        <div
          className={`mx-auto flex w-full flex-col overflow-hidden rounded-lg border border-line transition-all ${
            viewport === 'phone' ? 'max-w-72' : viewport === 'compact' ? 'max-w-lg' : 'max-w-full'
          } ${frame === 'line' ? 'bg-paper' : 'bg-sidebar-paper'}`}
        >
          <div className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${frame === 'line' ? 'border-b border-line bg-paper' : 'bg-sidebar-paper'}`}>
            <span className="font-semibold text-ink">My App</span>
            <Badge variant="secondary">{sidebarMode} · {inspectorMode}</Badge>
          </div>
          <div className="flex min-h-40">
            {viewport !== 'phone' ? (
              <div className={`flex shrink-0 flex-col gap-1.5 bg-sidebar-paper p-2 text-xs text-sidebar-mute ${viewport === 'desktop' ? 'w-32' : 'w-11 items-center'} ${frame === 'line' ? 'border-e border-line' : ''}`}>
                <span className="rounded-sm bg-sidebar-selected px-2 py-1 text-sidebar-selected-ink">{viewport === 'desktop' ? 'Inbox' : 'I'}</span>
                <span className="px-2 py-1">{viewport === 'desktop' ? 'Today' : 'T'}</span>
              </div>
            ) : null}
            <div className={`flex min-w-0 flex-1 flex-col justify-between p-4 ${frame !== 'line' ? 'rounded-ts-lg border-t border-s border-line bg-paper' : 'bg-paper'}`}>
              <Text variant="strong">Content area</Text>
              {viewport === 'phone' ? (
                <div className="flex justify-around border-t border-line pt-2 text-2xs text-ink-mute">
                  <span className="font-medium text-accent">Inbox</span>
                  <span>Today</span>
                  <span>Archive</span>
                </div>
              ) : null}
            </div>
            {viewport === 'desktop' ? (
              <div className="w-36 shrink-0 border-s border-line bg-paper p-3 text-xs text-ink-mute">
                Inspector
              </div>
            ) : null}
          </div>
        </div>
      </Column>

      <StepExtras
        code={code}
        codeTitle="View AppShell code"
        takeaway={`AppShell measures its own width (${APP_SHELL_STEPS.rail}px / ${APP_SHELL_STEPS.sidebar}px / ${APP_SHELL_STEPS.inspector}px) — no manual sidebar breakpoints needed.`}
        footerLink={
          <>
            <See view="layouts">Explore Layouts</See>
            <See view="theme-neotokyo">Explore the {THEME_PRESET_IDS.length} built-in themes</See>
          </>
        }
        animated={animated}
      />
    </Column>
  )
}

/* ———— Main Tutorial Router (keeps one persistent StepStage mounted) ———— */

export default function TutorialView({
  lessonId,
  completed,
  onComplete,
  onSelectLesson,
  color,
  harmony,
  tone,
  scheme,
  shape,
  density,
  animated,
  pace,
  motionSettings,
  onApplyColorTheme,
  onChangeMotion,
}: TutorialViewProps) {
  const go = React.useContext(Go)
  const [initialFallbackId] = React.useState<TutorialLessonId>(() => {
    const firstOpen = TUTORIAL_CHAPTERS.find((l) => !completed.includes(l.id))
    return firstOpen?.id ?? TUTORIAL_CHAPTERS[0]!.id
  })
  const activeLesson = React.useMemo(
    () => findTutorialLesson(lessonId) ?? findTutorialLesson(initialFallbackId) ?? TUTORIAL_CHAPTERS[0]!,
    [lessonId, initialFallbackId],
  )
  const index = TUTORIAL_CHAPTERS.findIndex((l) => l.id === activeLesson.id)

  const select = (nextId: string) => {
    const matched = findTutorialLesson(nextId)
    if (!matched) return
    const nextIndex = TUTORIAL_CHAPTERS.findIndex((l) => l.id === matched.id)
    if (nextIndex > index) onComplete(activeLesson.id)
    onSelectLesson(matched.id)
  }

  let body: React.ReactNode
  switch (activeLesson.id) {
    case 'tutorial-color':
      body = (
        <SeedStep
          initialColor={color}
          initialHarmony={harmony}
          initialTone={tone}
          initialScheme={scheme}
          onApply={onApplyColorTheme}
          animated={animated}
        />
      )
      break
    case 'tutorial-harmony':
      body = (
        <HarmonyStep
          initialColor={color}
          initialHarmony={harmony}
          initialScheme={scheme}
          initialTone={tone}
          animated={animated}
        />
      )
      break
    case 'tutorial-surfaces':
      body = <SurfacesStep initialShape={shape} initialDensity={density} animated={animated} />
      break
    case 'tutorial-fields':
      body = <FieldsStep animated={animated} />
      break
    case 'tutorial-typography':
      body = <TypographyStep animated={animated} />
      break
    case 'tutorial-motion':
      body = (
        <MotionStep
          animated={animated}
          pace={pace}
          motionSettings={motionSettings}
          onChangeMotion={onChangeMotion}
        />
      )
      break
    case 'tutorial-interaction':
      body = <InteractionStep animated={animated} />
      break
    case 'tutorial-layout':
      body = <LayoutStep animated={animated} />
      break
  }

  return (
    <StepStage
      kicker="Guided tour"
      steps={STEPS}
      index={index}
      onSelect={select}
      finishLabel="Browse Primitives"
      onFinish={() => {
        onComplete(activeLesson.id)
        go('primitives')
      }}
      animated={animated}
    >
      {body}
    </StepStage>
  )
}
