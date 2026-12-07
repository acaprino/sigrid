// The Look inspector panel of the showcase: three focused, zero-scroll tabs (`Colour`, `Layout`, `Motion`) so each
// setting lives in one clear place without vertical clutter or duplicate controls (R13).
import * as React from 'react'
import {
  BASE_THEME,
  COLOR_HARMONIES,
  COLORS,
  DENSITIES,
  MOTION_EFFECTS,
  MOTION_PACE,
  MOTION_PRESETS,
  SHAPE_RADII,
  SIDEBAR_KINDS,
  THEME_SHAPES,
  TONE_PRESETS,
  effectPlays,
  isAccentColor,
  isDensityId,
  isMotionPreset,
  isSidebarKind,
  isThemeShape,
  presetEase,
  presetTone,
  spotOf,
  themeVariables,
  toneHasEffect,
  tonePresetOf,
  useWords,
  type ColorHarmony,
  type DensityId,
  type InteractionSoundSamples,
  type MotionEase,
  type MotionEffect,
  type MotionPresetName,
  type MotionSettings,
  type SidebarKind,
  type SigridLanguage,
  type ThemeDef,
  type ThemeRadii,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
  type TonePreset,
} from '../src/index'
import { Button, ColorPicker, Icon, Select, Slider, Switch, Tabs, TabsContent, TabsList, TabsTrigger, ToggleGroup, ToggleGroupItem, type SelectGroup, type SelectOption } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { EaseCurveChoice, SoundSettings, radioArrows, type KeptSound } from '../src/assemblies'

/** Each language the toolkit speaks, named in itself, so a person finds their own whatever the page speaks now. */
const LANGUAGE_NAMES: Record<SigridLanguage, string> = {
  en: 'English',
  it: 'Italiano',
}

const HARMONY_BANDS = ['bg-harmony-1', 'bg-harmony-2', 'bg-harmony-3', 'bg-harmony-4'] as const

const HARMONY_META: Readonly<
  Record<ColorHarmony, { label: string; shortNote: string; summary: string; count: number }>
> = {
  monochromatic: {
    label: 'Monochrome',
    shortNote: 'Single hue',
    summary: 'One hue across actions, selection and highlights.',
    count: 1,
  },
  complementary: {
    label: 'Complementary',
    shortNote: 'Opposite pair',
    summary: 'Your hue for actions; opposite hue for spot highlights.',
    count: 2,
  },
  analogous: {
    label: 'Analogous',
    shortNote: 'Neighbour hues',
    summary: 'Your hue with neighbouring hues for selection and spot.',
    count: 3,
  },
  tetradic: {
    label: 'Tetradic',
    shortNote: '4-way split',
    summary: 'Four wheel-spaced hues for actions, selection, spot and charts.',
    count: 4,
  },
}

const TONE_META: Readonly<Record<TonePreset, { label: string; summary: string }>> = {
  calm: {
    label: 'Calm',
    summary: 'Muted accents and soft data marks; surfaces stay neutral.',
  },
  balanced: {
    label: 'Balanced',
    summary: 'Moderate saturation between accents and neutral surfaces.',
  },
  vivid: {
    label: 'Vivid',
    summary: 'Full-chroma accents and vibrant data marks.',
  },
}

const SIDEBAR_META: Readonly<Record<SidebarKind, { label: string }>> = {
  tenue: { label: 'Subtle' },
  piena: { label: 'Solid' },
  scura: { label: 'Dark' },
}

const SHAPE_LABELS: Readonly<Record<ThemeShape, string>> = {
  square: 'Square',
  sharp: 'Sharp',
  soft: 'Soft',
  round: 'Round',
}

const CARD_BASE =
  'flex min-w-0 flex-col rounded-lg border bg-raised text-start touch-area outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const CARD_SELECTED = 'border-accent-mark ring-1 ring-accent-mark'
const CARD_IDLE = 'border-line hover:border-input active:border-ink-mute active:bg-ink/4'

type ThemeSelectOption = SelectOption & { swatches: readonly string[] }

function pickVars(vars: Record<string, string>, keys: readonly string[]): readonly string[] {
  return keys.map((key) => vars[key]).filter((hex): hex is string => Boolean(hex))
}

function previewSwatches(
  def: ThemeDef,
  scheme: ThemeScheme,
  tone: ThemeTone | null,
  harmony: ColorHarmony,
  sidebar: SidebarKind | null,
  ground: string | null,
): readonly string[] {
  const vars = themeVariables({ theme: def, scheme, tone, harmony, sidebar, ground })
  if (harmony === 'monochromatic') return pickVars(vars, ['--color-sidebar-paper', '--color-selected', '--color-primary', '--color-accent'])
  if (harmony === 'complementary') return pickVars(vars, ['--color-sidebar-paper', '--color-primary', '--color-spot'])
  if (harmony === 'analogous') return pickVars(vars, ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3'])
  return pickVars(vars, ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3', '--color-harmony-4'])
}

function SwatchStrip({ swatches }: { swatches: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-10 shrink-0 overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)">
      {swatches.map((hex, index) => (
        <span key={index} className="flex-1" style={{ backgroundColor: hex }} />
      ))}
    </span>
  )
}

function DensityGlyph({ density }: { density: DensityId }) {
  const ys = density === 'compact' ? [4.5, 9.5, 14.5] : density === 'large' ? [2.5, 9.5, 16.5] : [3.5, 9.5, 15.5]
  const widths = [24, 34, 18]
  return (
    <svg aria-hidden="true" viewBox="0 0 44 20" className="h-5 w-11 text-ink-soft" fill="none">
      {ys.map((y, index) => (
        <g key={index}>
          <circle cx="3" cy={y} r="1.5" fill="currentColor" opacity="0.55" />
          <rect x="8" y={y - 1.25} width={widths[index]} height="2.5" rx="1.25" fill="currentColor" opacity={index === 0 ? '0.85' : '0.45'} />
        </g>
      ))}
    </svg>
  )
}

function ShapeGlyph({ shape }: { shape: ThemeShape }) {
  const path =
    shape === 'square'
      ? 'M3 16V4h12'
      : shape === 'sharp'
        ? 'M3 16V6a2 2 0 0 1 2-2h10'
        : shape === 'soft'
          ? 'M3 16V9a5 5 0 0 1 5-5h7'
          : 'M3 16v-3a9 9 0 0 1 9-9h3'
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4.5 text-ink-soft" fill="none">
      <path d={path} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function concentricRadii(base: number, current?: ThemeRadii | null): ThemeRadii {
  const md = Math.max(0, Math.min(24, Math.round(base)))
  const sm = md === 0 ? 0 : Math.max(2, md - 2)
  const lg = md === 0 ? 0 : Math.min(32, md + 4)
  return {
    sm,
    md,
    lg,
    xl: lg,
    ...(current?.button !== undefined ? { button: current.button } : {}),
    ...(current?.chip !== undefined ? { chip: current.chip } : {}),
  }
}

function effectiveRadii(shape: ThemeShape, radii: ThemeRadii | null): ThemeRadii {
  if (radii) return radii
  const [sm, md, lg] = SHAPE_RADII[shape]
  return { sm, md, lg, xl: lg }
}

type LookTab = 'colour' | 'layout' | 'feel'

function LookField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-ink-soft">{label}</span>
      {children}
    </div>
  )
}

function RadiusRow({
  label,
  value,
  max = 24,
  onChange,
}: {
  label: string
  value: number
  max?: number
  onChange: (next: number) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-soft">{label}</span>
        <span className="font-mono text-2xs text-ink-mute tabular-nums">{value}px</span>
      </div>
      <Slider aria-label={label} value={value} min={0} max={max} step={1} onValueChange={onChange} />
    </div>
  )
}

export type LookPanelProps = {
  themes: readonly ThemeDef[]
  yoursId: string
  yoursTheme?: ThemeDef
  theme: string
  onTheme: (id: string) => void
  color: string
  onColor: (hex: string) => void
  spot: string | null | undefined
  onSpot: (spot: string | null | undefined) => void
  scheme: ThemeScheme
  onScheme: (scheme: ThemeScheme) => void
  tone: ThemeTone | null
  onTone: (tone: ThemeTone | null) => void
  harmony: ColorHarmony
  onHarmony: (harmony: ColorHarmony) => void
  sidebar: SidebarKind | null
  onSidebar: (sidebar: SidebarKind | null) => void
  ground: string | null
  onGround: (ground: string | null) => void
  density: DensityId
  onDensity: (density: DensityId) => void
  shape: ThemeShape
  onShape: (shape: ThemeShape) => void
  radii: ThemeRadii | null
  onRadii: (radii: ThemeRadii | null) => void
  animated: boolean
  onAnimated: (animated: boolean) => void
  ease: MotionEase
  onEase: (ease: MotionEase) => void
  pace: number
  onPace: (pace: number) => void
  motionSettings: MotionSettings
  onMotionSettings: (settings: MotionSettings) => void
  sound: KeptSound
  onSound: (next: Partial<KeptSound>) => void
  soundSamples?: InteractionSoundSamples
  boxedKeys: boolean
  onBoxedKeys: (next: boolean) => void
  strongControls: boolean
  onStrongControls: (next: boolean) => void
  boldTabs: boolean
  onBoldTabs: (next: boolean) => void
  tallStrip: boolean
  onTallStrip: (next: boolean) => void
  systemFont: boolean
  onSystemFont: (next: boolean) => void
  glass: boolean
  onGlass: (next: boolean) => void
  language: SigridLanguage
  onLanguage: (language: SigridLanguage) => void
  configSnippet: string
  canReset: boolean
  onReset: () => void
}

type ColourTabProps = Pick<
  LookPanelProps,
  | 'themes'
  | 'yoursId'
  | 'yoursTheme'
  | 'theme'
  | 'onTheme'
  | 'color'
  | 'onColor'
  | 'spot'
  | 'onSpot'
  | 'scheme'
  | 'onScheme'
  | 'tone'
  | 'onTone'
  | 'harmony'
  | 'onHarmony'
  | 'sidebar'
  | 'ground'
  | 'animated'
> & {
  activeDef: ThemeDef
  displayedBaseColor: string
  displayedSpotColor: string
}

function ColourLookTab({
  themes,
  yoursId,
  yoursTheme,
  theme,
  onTheme,
  color,
  onColor,
  spot,
  onSpot,
  scheme,
  onScheme,
  tone,
  onTone,
  harmony,
  onHarmony,
  sidebar,
  ground,
  animated,
  activeDef,
  displayedBaseColor,
  displayedSpotColor,
}: ColourTabProps) {
  const paletteId = React.useId()
  const harmonyId = React.useId()
  const toneId = React.useId()
  const tonePreset = tonePresetOf(tone)
  const ownSpot = isAccentColor(spot)
  const spotTriggerLabel =
    spot === null || (harmony === 'monochromatic' && !ownSpot)
      ? 'None'
      : theme === yoursId && ownSpot
        ? undefined
        : 'Auto'

  const hasToneEffect = React.useMemo(
    () => toneHasEffect({ theme: activeDef, scheme }),
    [activeDef, scheme],
  )

  const { presetTop, themeGroups } = React.useMemo(() => {
    const clean: ThemeSelectOption[] = []
    const bold: ThemeSelectOption[] = []
    const soft: ThemeSelectOption[] = []
    const top: ThemeSelectOption[] = []

    // Preset dropdown swatches reflect each preset's own ground so live Surface tint drags never recompute 50+ themes per frame.
    for (const def of themes) {
      const swatches = previewSwatches(def, scheme, tone, harmony, null, null)
      const cleanName = def.label.replace(/, (clean|bold|soft)$/i, '')
      if (def.id.endsWith('-clean')) clean.push({ value: def.id, label: cleanName, swatches })
      else if (def.id.endsWith('-bold')) bold.push({ value: def.id, label: cleanName, swatches })
      else if (def.id.endsWith('-soft')) soft.push({ value: def.id, label: cleanName, swatches })
      else top.push({ value: def.id, label: def.label, swatches })
    }

    const groups: SelectGroup<ThemeSelectOption>[] = [
      { label: 'Light sidebar', options: clean },
      { label: 'Solid sidebar', options: bold },
      { label: 'Soft selection', options: soft },
    ].filter((g) => g.options.length > 0)

    return { presetTop: top, themeGroups: groups }
  }, [themes, scheme, tone, harmony])

  const topThemes = React.useMemo(() => {
    const customDef = yoursTheme ?? themes[0] ?? BASE_THEME
    const customSwatches = previewSwatches(customDef, scheme, tone, harmony, sidebar, ground)
    return [...presetTop, { value: yoursId, label: 'Your colours', swatches: customSwatches }]
  }, [presetTop, yoursId, yoursTheme, themes, scheme, tone, harmony, sidebar, ground])

  const harmonyVars = React.useMemo(() => {
    const varsFor = (mode: ColorHarmony): React.CSSProperties =>
      themeVariables({ theme: activeDef, scheme, tone, harmony: mode, sidebar, ground }) as React.CSSProperties
    return {
      monochromatic: varsFor('monochromatic'),
      complementary: varsFor('complementary'),
      analogous: varsFor('analogous'),
      tetradic: varsFor('tetradic'),
    } satisfies Record<ColorHarmony, React.CSSProperties>
  }, [activeDef, scheme, tone, sidebar, ground])

  const toneVars = React.useMemo(() => {
    const varsFor = (preset: TonePreset): React.CSSProperties =>
      themeVariables({ theme: activeDef, scheme, tone: presetTone(preset), harmony, sidebar, ground }) as React.CSSProperties
    return {
      calm: varsFor('calm'),
      balanced: varsFor('balanced'),
      vivid: varsFor('vivid'),
    } satisfies Record<TonePreset, React.CSSProperties>
  }, [activeDef, scheme, harmony, sidebar, ground])

  return (
    <>
      <LookField label="Scheme">
        <ToggleGroup
          aria-label="Scheme"
          value={scheme}
          onValueChange={(v) => (v === 'light' || v === 'dark') && onScheme(v)}
          animated={animated}
          className="flex w-full *:min-w-0 *:flex-1"
        >
          <ToggleGroupItem value="light">
            <Icon name="sun" className="size-3.5" />
            Light
          </ToggleGroupItem>
          <ToggleGroupItem value="dark">
            <Icon name="moon" className="size-3.5" />
            Dark
          </ToggleGroupItem>
        </ToggleGroup>
      </LookField>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={paletteId} className="text-xs font-medium text-ink-soft">Palette</label>
          <Select<ThemeSelectOption>
            id={paletteId}
            options={topThemes}
            groups={themeGroups}
            value={theme}
            onValueChange={(v) => onTheme(v)}
            animated={animated}
            renderMark={(o) => <SwatchStrip swatches={o.swatches} />}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <LookField label="Base colour">
            <ColorPicker
              aria-label="Base colour"
              size="sm"
              value={displayedBaseColor}
              harmony={harmony}
              swatches={COLORS}
              animated={animated}
              onValueChange={(hex) => {
                onColor(hex)
                onTheme(yoursId)
              }}
              className="w-full"
            />
          </LookField>
          <LookField label="Spot colour">
            <ColorPicker
              aria-label="Spot colour"
              size="sm"
              value={displayedSpotColor}
              swatches={COLORS}
              animated={animated}
              triggerLabel={spotTriggerLabel}
              onValueChange={(hex) => {
                onSpot(hex)
                onTheme(yoursId)
              }}
              className="w-full"
            />
          </LookField>
        </div>

        {spot !== undefined ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onSpot(undefined)
                onTheme(yoursId)
              }}
            >
              Use harmony spot
            </Button>
            {spot !== null ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  onSpot(null)
                  onTheme(yoursId)
                }}
              >
                No spot
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span id={harmonyId} className="text-xs font-medium text-ink-soft">Harmony</span>
        <div role="radiogroup" aria-labelledby={harmonyId} onKeyDown={radioArrows} className="grid grid-cols-2 gap-2">
          {COLOR_HARMONIES.map((mode) => {
            const selected = harmony === mode
            const meta = HARMONY_META[mode]
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onHarmony(mode)}
                className={`${CARD_BASE} gap-1.5 p-2 ${selected ? CARD_SELECTED : CARD_IDLE}`}
              >
                <span
                  aria-hidden="true"
                  style={harmonyVars[mode]}
                  className="flex h-4 w-full overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)"
                >
                  {HARMONY_BANDS.slice(0, meta.count).map((band) => (
                    <span key={band} className={`flex-1 ${band}`} />
                  ))}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-xs font-medium text-ink">{meta.label}</span>
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate text-2xs text-ink-mute">{meta.shortNote}</span>
                    <span className="inline-flex size-3.5 shrink-0 items-center justify-center">
                      {selected ? <Icon name="check" className="size-3.5 text-accent" /> : null}
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-2xs text-ink-mute">{HARMONY_META[harmony].summary}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <span id={toneId} className="text-xs font-medium text-ink-soft">Tone</span>
        {hasToneEffect ? (
          <>
            <div role="radiogroup" aria-labelledby={toneId} onKeyDown={radioArrows} className="grid grid-cols-3 gap-1.5">
              {TONE_PRESETS.map((preset) => {
                const selected = tonePreset === preset
                return (
                  <button
                    key={preset}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onTone(presetTone(preset))}
                    className={`${CARD_BASE} gap-1.5 p-2 ${selected ? CARD_SELECTED : CARD_IDLE}`}
                  >
                    <span
                      aria-hidden="true"
                      style={toneVars[preset]}
                      className="flex h-6 w-full items-center justify-between gap-1 rounded-sm bg-paper px-1.5 outline-1 -outline-offset-1 outline-(--image-outline)"
                    >
                      <span className="flex items-center gap-1">
                        <span className="size-2 rounded-full bg-mark-1" />
                        <span className="size-2 rounded-full bg-mark-7" />
                        <span className="size-2 rounded-full bg-spot" />
                      </span>
                      <span className="h-3 w-4 rounded-sm bg-primary" />
                    </span>
                    <span className="flex w-full items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-ink">{TONE_META[preset].label}</span>
                      <span className="inline-flex size-3.5 shrink-0 items-center justify-center">
                        {selected ? <Icon name="check" className="size-3.5 text-accent" /> : null}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-2xs text-ink-mute">{TONE_META[tonePreset].summary}</p>
          </>
        ) : (
          <p className="text-2xs text-ink-mute">Neutral gray has no hue — pick a coloured palette to adjust tone.</p>
        )}
      </div>

      {/* Live token strip so Harmony, Tone and Scheme changes read immediately inside Look. */}
      <div
        aria-hidden="true"
        className="flex items-center justify-between gap-1.5 rounded-lg border border-(--line-subtle) bg-raised px-2.5 py-2"
      >
        <span className="inline-flex items-center rounded-sm bg-primary px-2 py-0.5 text-2xs font-medium text-primary-foreground">
          Action
        </span>
        <span className="inline-flex items-center rounded-sm bg-selected px-2 py-0.5 text-2xs font-medium text-selected-ink">
          Selected
        </span>
        <span className="inline-flex items-center gap-1 rounded-sm bg-spot-soft px-2 py-0.5 text-2xs font-medium text-spot-ink">
          <span className="size-1.5 rounded-full bg-spot" />
          Spot
        </span>
      </div>
    </>
  )
}

type LayoutTabProps = Pick<
  LookPanelProps,
  | 'scheme'
  | 'tone'
  | 'harmony'
  | 'sidebar'
  | 'onSidebar'
  | 'ground'
  | 'onGround'
  | 'density'
  | 'onDensity'
  | 'shape'
  | 'onShape'
  | 'radii'
  | 'onRadii'
  | 'animated'
  | 'boxedKeys'
  | 'onBoxedKeys'
  | 'strongControls'
  | 'onStrongControls'
  | 'boldTabs'
  | 'onBoldTabs'
  | 'tallStrip'
  | 'onTallStrip'
  | 'systemFont'
  | 'onSystemFont'
  | 'glass'
  | 'onGlass'
> & {
  activeDef: ThemeDef
  displayedBaseColor: string
}

function LayoutLookTab({
  scheme,
  tone,
  harmony,
  sidebar,
  onSidebar,
  ground,
  onGround,
  density,
  onDensity,
  shape,
  onShape,
  radii,
  onRadii,
  animated,
  boxedKeys,
  onBoxedKeys,
  strongControls,
  onStrongControls,
  boldTabs,
  onBoldTabs,
  tallStrip,
  onTallStrip,
  systemFont,
  onSystemFont,
  glass,
  onGlass,
  activeDef,
  displayedBaseColor,
}: LayoutTabProps) {
  const sidebarId = React.useId()
  const densityId = React.useId()
  const shapeId = React.useId()
  const ownGround = isAccentColor(ground)
  const effectiveSidebar: SidebarKind = sidebar ?? activeDef.sidebar
  const currentRadii = effectiveRadii(shape, radii)
  const pillButtons = currentRadii.button === 9999
  const pillChips = currentRadii.chip === 9999
  const tweaksCount = [boxedKeys, strongControls, boldTabs, tallStrip, systemFont, !glass].filter(Boolean).length

  const sidebarVars = React.useMemo(() => {
    const varsFor = (kind: SidebarKind): React.CSSProperties =>
      themeVariables({ theme: activeDef, scheme, tone, harmony, sidebar: kind, ground }) as React.CSSProperties
    return {
      tenue: varsFor('tenue'),
      piena: varsFor('piena'),
      scura: varsFor('scura'),
    } satisfies Record<SidebarKind, React.CSSProperties>
  }, [activeDef, scheme, tone, harmony, ground])

  const patchRadii = (patch: Partial<ThemeRadii>) => {
    const next: ThemeRadii = { ...currentRadii, ...patch }
    if (patch.button === undefined && 'button' in patch) delete (next as { button?: number }).button
    if (patch.chip === undefined && 'chip' in patch) delete (next as { chip?: number }).chip
    onRadii(next)
  }

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span id={sidebarId} className="text-xs font-medium text-ink-soft">Sidebar</span>
        <div role="radiogroup" aria-labelledby={sidebarId} onKeyDown={radioArrows} className="grid grid-cols-3 gap-1.5">
          {SIDEBAR_KINDS.map((kind) => {
            const selected = effectiveSidebar === kind
            return (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSidebar(kind)}
                className={`${CARD_BASE} gap-2 p-2 ${selected ? CARD_SELECTED : CARD_IDLE}`}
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
                <span className="truncate text-xs font-medium text-ink">{SIDEBAR_META[kind].label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <LookField label="Surface tint">
        <div className="flex items-center gap-2">
          <ToggleGroup
            aria-label="Surface tint"
            value={ground === 'neutral' ? 'neutral' : ownGround ? 'custom' : 'auto'}
            onValueChange={(v) => {
              if (v === 'auto') onGround(null)
              else if (v === 'neutral') onGround('neutral')
            }}
            animated={animated}
            className="min-w-0 flex-1 *:min-w-0 *:flex-1"
          >
            <ToggleGroupItem value="auto">Auto</ToggleGroupItem>
            <ToggleGroupItem value="neutral">Neutral</ToggleGroupItem>
          </ToggleGroup>
          <ColorPicker
            aria-label="Surface tint colour"
            value={ownGround ? ground : displayedBaseColor}
            swatches={COLORS}
            animated={animated}
            triggerLabel={ownGround ? undefined : 'Tint'}
            onValueChange={(hex) => onGround(hex)}
            className="w-auto shrink-0"
          />
        </div>
      </LookField>

      <div className="flex flex-col gap-1.5 border-t border-(--line-subtle) pt-4">
        <span id={densityId} className="text-xs font-medium text-ink-soft">Density</span>
        <div role="radiogroup" aria-labelledby={densityId} onKeyDown={radioArrows} className="grid grid-cols-3 gap-1.5">
          {DENSITIES.map((d) => {
            const selected = density === d.id
            return (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => isDensityId(d.id) && onDensity(d.id)}
                className={`${CARD_BASE} items-center gap-1.5 p-2 text-center ${selected ? CARD_SELECTED : CARD_IDLE}`}
              >
                <DensityGlyph density={d.id} />
                <span className="truncate text-xs font-medium text-ink">{d.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span id={shapeId} className="text-xs font-medium text-ink-soft">Shape</span>
        <div role="radiogroup" aria-labelledby={shapeId} onKeyDown={radioArrows} className="grid grid-cols-4 gap-1.5">
          {THEME_SHAPES.map((name) => {
            const selected = shape === name && radii === null
            return (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected || (radii !== null && name === shape) ? 0 : -1}
                onClick={() => {
                  if (isThemeShape(name)) {
                    onShape(name)
                    onRadii(null)
                  }
                }}
                className={`${CARD_BASE} items-center gap-1.5 px-1.5 py-2 text-center ${selected ? CARD_SELECTED : CARD_IDLE}`}
              >
                <ShapeGlyph shape={name} />
                <span className="truncate text-2xs font-medium text-ink">{SHAPE_LABELS[name]}</span>
              </button>
            )
          })}
        </div>

        <Disclosure
          label="Custom corners"
          summary={radii ? `${radii.sm}/${radii.md}/${radii.lg}px` : undefined}
          defaultOpen={radii !== null}
          animated={animated}
        >
          <div className="flex flex-col gap-3">
            <RadiusRow
              label="Concentric scale"
              value={currentRadii.md}
              max={20}
              onChange={(next) => onRadii(concentricRadii(next, radii))}
            />
            <RadiusRow label="Inner (sm)" value={currentRadii.sm} onChange={(next) => patchRadii({ sm: next })} />
            <RadiusRow label="Controls (md)" value={currentRadii.md} onChange={(next) => patchRadii({ md: next })} />
            <RadiusRow
              label="Containers (lg)"
              value={currentRadii.lg}
              max={32}
              onChange={(next) => patchRadii({ lg: next, xl: next })}
            />
            <Switch
              checked={pillButtons}
              onCheckedChange={(checked) => patchRadii({ button: checked ? 9999 : undefined })}
              animated={animated}
            >
              Pill buttons
            </Switch>
            <Switch
              checked={pillChips}
              onCheckedChange={(checked) => patchRadii({ chip: checked ? 9999 : undefined })}
              animated={animated}
            >
              Pill chips
            </Switch>
            {radii ? (
              <Button variant="ghost" size="sm" onClick={() => onRadii(null)} className="self-start">
                Reset corners
              </Button>
            ) : null}
          </div>
        </Disclosure>
        <Disclosure
          label="Surface tweaks"
          summary={tweaksCount > 0 ? `${tweaksCount} active` : undefined}
          animated={animated}
        >
          <div className="flex flex-col gap-3">
            <Switch checked={boxedKeys} onCheckedChange={onBoxedKeys} animated={animated}>
              Boxed keys
            </Switch>
            <Switch checked={strongControls} onCheckedChange={onStrongControls} animated={animated}>
              Strong control borders
            </Switch>
            <Switch checked={boldTabs} onCheckedChange={onBoldTabs} animated={animated}>
              Bold tabs
            </Switch>
            <Switch checked={tallStrip} onCheckedChange={onTallStrip} animated={animated}>
              Tall status strip
            </Switch>
            <Switch checked={systemFont} onCheckedChange={onSystemFont} animated={animated}>
              System font
            </Switch>
            <Switch checked={glass} onCheckedChange={onGlass} animated={animated}>
              Glass
            </Switch>
          </div>
        </Disclosure>
      </div>
    </>
  )
}

type FeelTabProps = Pick<
  LookPanelProps,
  | 'animated'
  | 'onAnimated'
  | 'ease'
  | 'onEase'
  | 'pace'
  | 'onPace'
  | 'motionSettings'
  | 'onMotionSettings'
  | 'sound'
  | 'onSound'
  | 'soundSamples'
  | 'language'
  | 'onLanguage'
>

const MOTION_LEVELS: readonly ('off' | MotionPresetName)[] = ['off', 'quiet', 'calm', 'premium']

function FeelLookTab({
  animated,
  onAnimated,
  ease,
  onEase,
  pace,
  onPace,
  motionSettings,
  onMotionSettings,
  sound,
  onSound,
  soundSamples,
  language,
  onLanguage,
}: FeelTabProps) {
  const words = useWords()
  const activeLevel: 'off' | MotionPresetName = animated ? motionSettings.preset : 'off'
  const activePresetName = words.motionChoice.presets[motionSettings.preset]?.name ?? MOTION_PRESETS[motionSettings.preset].label
  const expectedEase = presetEase(motionSettings.preset)
  const minimal = MOTION_PRESETS[motionSettings.preset].onlyEssential
  const levelSummary = animated
    ? (words.motionChoice.presets[motionSettings.preset]?.note ?? MOTION_PRESETS[motionSettings.preset].hint)
    : 'No animations. Instant state changes.'
  const fineTuneCount = Object.keys(motionSettings.effects ?? {}).length + (pace !== 1 ? 1 : 0)

  const selectLevel = (next: string) => {
    if (next === 'off') {
      onAnimated(false)
      return
    }
    if (!isMotionPreset(next)) return
    const nextPreset = next as MotionPresetName
    if (!animated) onAnimated(true)
    onMotionSettings({ ...motionSettings, preset: nextPreset, effects: {} })
    onEase(presetEase(nextPreset))
  }

  const toggleEffect = (effect: MotionEffect, on: boolean) => {
    onMotionSettings({
      ...motionSettings,
      effects: { ...motionSettings.effects, [effect]: on },
    })
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-soft">Motion</span>
          <ToggleGroup
            aria-label="Motion level"
            value={activeLevel}
            onValueChange={selectLevel}
            animated={animated}
            className="flex w-full *:min-w-0 *:flex-1 *:px-1.5"
          >
            {MOTION_LEVELS.map((level) => (
              <ToggleGroupItem key={level} value={level}>
                {level === 'off' ? 'Off' : (words.motionChoice.presets[level]?.name ?? MOTION_PRESETS[level].label)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-2xs text-ink-mute">{levelSummary}</p>
        </div>

        {animated ? (
          <>
            <EaseCurveChoice
              label={words.motionChoice.ease.label}
              value={ease}
              pace={pace}
              animated={animated}
              defaultValue={expectedEase}
              defaultSource={activePresetName}
              onValueChange={onEase}
            />

            <Disclosure
              label="Speed & behaviours"
              summary={fineTuneCount > 0 ? `${fineTuneCount} custom` : undefined}
              animated={animated}
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-soft">{words.motionChoice.pace.label}</span>
                    <span className="font-mono text-2xs text-ink-mute tabular-nums">×{pace}</span>
                  </div>
                  <Slider
                    aria-label={words.motionChoice.pace.label}
                    value={pace}
                    min={MOTION_PACE.min}
                    max={MOTION_PACE.max}
                    step={0.25}
                    onValueChange={onPace}
                  />
                </div>

                <div className="flex flex-col gap-2.5 border-t border-(--line-subtle) pt-3">
                  {MOTION_EFFECTS.map((effect) => (
                    <Switch
                      key={effect}
                      checked={!minimal && effectPlays(effect, motionSettings)}
                      disabled={minimal}
                      onCheckedChange={(on) => toggleEffect(effect, on)}
                      animated={animated}
                    >
                      {words.motionChoice.effects.items[effect].name}
                    </Switch>
                  ))}
                  {minimal ? (
                    <p className="text-2xs text-ink-mute">{words.motionChoice.advanced.quiet}</p>
                  ) : null}
                </div>
              </div>
            </Disclosure>
          </>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 border-t border-(--line-subtle) pt-4">
        <Switch
          checked={sound.enabled}
          onCheckedChange={(enabled) => onSound({ ...sound, enabled })}
          animated={animated}
        >
          Interaction sounds
        </Switch>
        <Disclosure
          label="Sound library & volume"
          summary={sound.enabled ? `${Math.round(sound.volume * 100)}%` : 'Off'}
          animated={animated}
        >
          <SoundSettings value={sound} onChange={onSound} samples={soundSamples} />
        </Disclosure>
      </div>

      <div className="border-t border-(--line-subtle) pt-4">
        <LookField label="Toolkit language (WordsProvider)">
          <ToggleGroup
            aria-label="Language"
            value={language}
            onValueChange={onLanguage}
            animated={animated}
            className="flex w-full *:min-w-0 *:flex-1"
          >
            {Object.entries(LANGUAGE_NAMES).map(([id, name]) => (
              <ToggleGroupItem key={id} value={id}>
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>
      </div>
    </>
  )
}

export function LookPanel(props: LookPanelProps) {
  const {
    themes,
    yoursId,
    yoursTheme,
    theme,
    color,
    spot,
    scheme,
    tone,
    harmony,
    sidebar,
    ground,
    animated,
    canReset,
    onReset,
  } = props
  const [tab, setTab] = React.useState<LookTab>('colour')
  const ownSpot = isAccentColor(spot)
  const autoSpot = React.useMemo(() => spotOf({ color, harmony }), [color, harmony])

  const activeDef = React.useMemo(() => {
    if (theme === yoursId && yoursTheme) return yoursTheme
    return themes.find((def) => def.id === theme) ?? themes[0] ?? BASE_THEME
  }, [themes, yoursId, yoursTheme, theme])
  const activeVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme, tone, harmony, sidebar, ground }),
    [activeDef, scheme, tone, harmony, sidebar, ground],
  )
  // Show the live active theme's base/spot colours in the pickers until the person customises them.
  const displayedBaseColor = theme === yoursId ? color : (activeVars['--color-primary'] ?? color)
  const displayedSpotColor = theme === yoursId ? (ownSpot ? spot : (autoSpot ?? color)) : (activeVars['--color-spot'] ?? autoSpot ?? color)

  return (
    <div className="flex flex-col gap-4">
      <Tabs<LookTab> value={tab} onValueChange={setTab} animated={animated} className="gap-4">
        <TabsList
          aria-label="Look sections"
          className="w-full border-b border-(--line-subtle) pb-3 *:min-w-0 *:flex-1 *:justify-center *:px-2"
        >
          <TabsTrigger value="colour">Colour</TabsTrigger>
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="feel">Feel</TabsTrigger>
        </TabsList>

        <TabsContent value="colour" className="flex flex-col gap-4">
          {tab === 'colour' ? (
            <ColourLookTab
              {...props}
              activeDef={activeDef}
              displayedBaseColor={displayedBaseColor}
              displayedSpotColor={displayedSpotColor}
            />
          ) : null}
        </TabsContent>

        <TabsContent value="layout" className="flex flex-col gap-5">
          {tab === 'layout' ? (
            <LayoutLookTab {...props} activeDef={activeDef} displayedBaseColor={displayedBaseColor} />
          ) : null}
        </TabsContent>

        <TabsContent value="feel" className="flex flex-col gap-5">
          {tab === 'feel' ? <FeelLookTab {...props} /> : null}
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t border-(--line-subtle) pt-3">
        <CopyButton size="sm" label="Copy config" value={props.configSnippet} showLabel />
        {canReset ? (
          <Button variant="ghost" size="sm" onClick={onReset} className="ms-auto">
            <Icon name="refresh" />
            Reset
          </Button>
        ) : null}
      </div>
    </div>
  )
}
