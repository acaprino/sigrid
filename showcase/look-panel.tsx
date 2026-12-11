// Calm, R13-compliant Look inspector: shows only four essential choices upfront (Mode, Accent colour, Density, Corners)
// and keeps harmonies, presets, motion/sound, and surface tweaks inside closed Disclosure folds.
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
  THEME_PRESETS,
  THEME_SHAPES,
  TONE_PRESETS,
  effectPlays,
  isAccentColor,
  isDensityId,
  isMotionPreset,
  isSidebarKind,
  isThemePresetId,
  isThemeShape,
  presetEase,
  presetTone,
  spotOf,
  themePresetById,
  themePresetTone,
  themeSpec,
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
  type ThemePresetId,
  type ThemeRadii,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
  type TonePreset,
} from '../src/index'
import {
  Button,
  ColorPicker,
  Icon,
  Select,
  Separator,
  Slider,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  type SelectGroup,
  type SelectOption,
} from '../src/primitives'
import { Disclosure } from '../src/components'
import { EaseCurveChoice, SoundSettings, radioArrows, type KeptSound } from '../src/assemblies'
import { CURATED_ACCENTS, DEFAULT_SHOWCASE_PALETTE, DEFAULT_SHOWCASE_SEED, PRESET_META } from './look-state'

const LANGUAGE_NAMES: Record<SigridLanguage, string> = {
  en: 'English',
  it: 'Italiano',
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

const TONE_LABELS: Readonly<Record<TonePreset, string>> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

const SIDEBAR_LABELS: Readonly<Record<SidebarKind, string>> = {
  tenue: 'Subtle',
  piena: 'Solid',
  scura: 'Dark',
}

const SHAPE_LABELS: Readonly<Record<ThemeShape, string>> = {
  square: 'Square',
  sharp: 'Sharp',
  soft: 'Soft',
  round: 'Round',
}

const MOTION_LEVELS: readonly ('off' | MotionPresetName)[] = ['off', 'quiet', 'calm', 'premium']

type ThemeSelectOption = SelectOption & { swatches: readonly string[]; vars: Record<string, string> }

const SHAPE_CORNER_PATH: Readonly<Record<ThemeShape, string>> = {
  square: 'M 2.5 12 V 2.5 H 12',
  sharp: 'M 2.5 12 V 5 A 2.5 2.5 0 0 1 5 2.5 H 12',
  soft: 'M 2.5 12 V 8 A 5.5 5.5 0 0 1 8 2.5 H 12',
  round: 'M 2.5 12 A 9.5 9.5 0 0 1 12 2.5',
}

function ShapeCornerMark({ shape }: { shape: ThemeShape }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 14 14"
      className="size-3.5 shrink-0 rtl:-scale-x-100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={SHAPE_CORNER_PATH[shape]} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function ThemeMiniPreview({ vars }: { vars: Record<string, string> }) {
  return (
    <div style={vars as React.CSSProperties} className="flex h-12 w-full overflow-hidden rounded-sm bg-paper text-ink outline-1 -outline-offset-1 outline-(--image-outline)">
      <div className="flex w-6 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-1">
        <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
        <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between p-1.5">
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-8 rounded-sm bg-ink/30" />
          <span className="ms-auto size-2 rounded-full bg-spot" />
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-7 rounded-sm bg-primary" />
          <span className="h-2.5 flex-1 rounded-sm border border-line bg-raised" />
        </div>
      </div>
    </div>
  )
}

function pickVars(vars: Record<string, string>, keys: readonly string[]): readonly string[] {
  return keys.map((key) => vars[key]).filter((hex): hex is string => Boolean(hex))
}

function previewSwatches(vars: Record<string, string>, harmony: ColorHarmony): readonly string[] {
  if (harmony === 'monochromatic') return pickVars(vars, ['--color-sidebar-paper', '--color-selected', '--color-primary'])
  if (harmony === 'complementary') return pickVars(vars, ['--color-sidebar-paper', '--color-primary', '--color-spot'])
  if (harmony === 'analogous') return pickVars(vars, ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3'])
  return pickVars(vars, ['--color-harmony-1', '--color-harmony-2', '--color-harmony-3', '--color-harmony-4'])
}

function SwatchStrip({ swatches }: { swatches: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-9 shrink-0 overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)">
      {swatches.map((hex, index) => (
        <span key={`${hex}-${index}`} className="flex-1" style={{ backgroundColor: hex }} />
      ))}
    </span>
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
  themePreset?: ThemePresetId | null
  onThemePreset?: (themePreset: ThemePresetId | null) => void
  palettes: readonly ThemeDef[]
  yoursId: string
  yoursPalette?: ThemeDef
  palette: string
  onPalette: (id: string) => void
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
  writingDir?: 'ltr' | 'rtl'
  onWritingDir?: (dir: 'ltr' | 'rtl') => void
}

export function LookPanel(props: LookPanelProps) {
  const {
    themePreset = null,
    onThemePreset,
    palettes,
    yoursId,
    yoursPalette,
    palette,
    onPalette,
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
    language,
    onLanguage,
    writingDir = 'ltr',
    onWritingDir,
  } = props

  const words = useWords()
  const paletteId = React.useId()
  const ownSpot = isAccentColor(spot)
  const ownGround = isAccentColor(ground)
  const tonePreset = tonePresetOf(tone)
  const autoSpot = React.useMemo(() => spotOf({ color, harmony }), [color, harmony])

  const activePresetDef = themePreset ? themePresetById(themePreset) : null
  const effectiveTone = tone ?? (activePresetDef ? themePresetTone(activePresetDef) : null)
  const activeDef = React.useMemo(() => {
    if (activePresetDef) {
      const neutralGraphite = palette === BASE_THEME.id
      const presetMeta = !neutralGraphite && palette !== yoursId && palette !== DEFAULT_SHOWCASE_PALETTE ? PRESET_META.get(palette) : undefined
      return themeSpec({
        theme: activePresetDef,
        // design-check-ignore-next-line color-value: achromatic graphite seed for Neutral graphite preview under ThemePreset
        color: neutralGraphite ? '#525252' : palette === yoursId ? color : presetMeta?.seed,
        spot: palette === yoursId ? spot : undefined,
        harmony: neutralGraphite ? 'monochromatic' : harmony,
        sidebar: sidebar ?? presetMeta?.sidebar,
        ground: ground !== null ? ground : presetMeta?.ground,
      })
    }
    if (palette === yoursId && yoursPalette) return yoursPalette
    return palettes.find((def) => def.id === palette) ?? palettes[0] ?? BASE_THEME
  }, [activePresetDef, palettes, yoursId, yoursPalette, palette, color, spot, harmony, sidebar, ground])
  const activeVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme, tone: effectiveTone, harmony, sidebar, ground }),
    [activeDef, scheme, effectiveTone, harmony, sidebar, ground],
  )
  const hasToneEffect = React.useMemo(
    () => toneHasEffect({ theme: activeDef, scheme }),
    [activeDef, scheme],
  )
  const displayedBaseColor =
    palette === yoursId
      ? color
      : activePresetDef && palette === DEFAULT_SHOWCASE_PALETTE
        ? activePresetDef.color
        : palette === DEFAULT_SHOWCASE_PALETTE
          ? DEFAULT_SHOWCASE_SEED
          : (activeVars['--color-primary'] ?? color)
  const displayedSpotColor =
    palette === yoursId
      ? (ownSpot ? spot : (autoSpot ?? color))
      : (activeVars['--color-spot'] ?? autoSpot ?? color)

  const effectiveSidebar: SidebarKind = sidebar ?? activeDef.sidebar
  const effectiveShape: ThemeShape = activePresetDef?.look.shape ?? shape
  const currentRadii = effectiveRadii(effectiveShape, radii)
  const themeOptions = React.useMemo(
    () => [
      { value: 'base', label: 'Base (clean)', description: 'All Look dials active', swatch: DEFAULT_SHOWCASE_SEED },
      ...THEME_PRESETS.map((t) => ({ value: t.id, label: t.label, description: t.description, swatch: t.color })),
    ],
    [],
  )
  const pillButtons = currentRadii.button === 9999
  const pillChips = currentRadii.chip === 9999
  const tweaksCount = [boxedKeys, strongControls, boldTabs, tallStrip, systemFont, glass, radii !== null].filter(Boolean).length

  const activeMotionLevel: 'off' | MotionPresetName = animated ? motionSettings.preset : 'off'
  const activePresetName = words.motionChoice.presets[motionSettings.preset]?.name ?? MOTION_PRESETS[motionSettings.preset].label
  const expectedEase = presetEase(motionSettings.preset)
  const minimal = MOTION_PRESETS[motionSettings.preset].onlyEssential

  const { presetTop, themeGroups } = React.useMemo(() => {
    const editorial: ThemeSelectOption[] = []
    const signature: ThemeSelectOption[] = []
    const calm: ThemeSelectOption[] = []
    const top: ThemeSelectOption[] = []

    for (const def of palettes) {
      const vars = themeVariables({ theme: def, scheme, tone, harmony, sidebar: null, ground: null })
      const swatches = previewSwatches(vars, harmony)
      const meta = PRESET_META.get(def.id)
      const option: ThemeSelectOption = { value: def.id, label: def.label, swatches, vars }
      if (meta?.group === 'editorial') editorial.push(option)
      else if (meta?.group === 'signature') signature.push(option)
      else if (meta?.group === 'calm') calm.push(option)
      else top.push(option)
    }

    const groups: SelectGroup<ThemeSelectOption>[] = [
      { label: 'Editorial pairs', options: editorial },
      { label: 'Signature', options: signature },
      { label: 'Calm & neutral', options: [...calm, ...top] },
    ].filter((g) => g.options.length > 0)

    return { presetTop: [] as ThemeSelectOption[], themeGroups: groups }
  }, [palettes, scheme, tone, harmony])

  const topThemes = React.useMemo(() => {
    const customDef = yoursPalette ?? palettes[0] ?? BASE_THEME
    const customVars = themeVariables({ theme: customDef, scheme, tone, harmony, sidebar, ground })
    const customSwatches = previewSwatches(customVars, harmony)
    return [...presetTop, { value: yoursId, label: 'Your colours', swatches: customSwatches, vars: customVars }]
  }, [presetTop, yoursId, yoursPalette, palettes, scheme, tone, harmony, sidebar, ground])

  const harmonySwatches = React.useMemo(() => {
    const swatchesFor = (mode: ColorHarmony) => {
      const vars = themeVariables({ theme: activeDef, scheme, tone: effectiveTone, harmony: mode, sidebar, ground })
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
  }, [activeDef, scheme, effectiveTone, sidebar, ground])

  const patchRadii = (patch: Partial<ThemeRadii>) => {
    const next: ThemeRadii = { ...currentRadii, ...patch }
    if (patch.button === undefined && 'button' in patch) delete (next as { button?: number }).button
    if (patch.chip === undefined && 'chip' in patch) delete (next as { chip?: number }).chip
    onRadii(next)
  }

  const selectMotionLevel = (next: string) => {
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

  const spotTriggerLabel =
    spot === null || (harmony === 'monochromatic' && !ownSpot)
      ? 'None'
      : palette === yoursId && ownSpot
        ? undefined
        : 'Auto'

  return (
    <div className="flex flex-col gap-5">
      {/* Essentials (5 calm choices, zero nested card noise; R13) */}
      {onThemePreset ? (
        <LookField label="Theme">
          <Select
            size="sm"
            aria-label="Look theme"
            options={themeOptions}
            value={themePreset ?? 'base'}
            animated={animated}
            onValueChange={(raw) => onThemePreset(isThemePresetId(raw) ? raw : null)}
            renderMark={(opt) => (
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                style={{ background: opt.swatch }}
              />
            )}
          />
          {activePresetDef ? (
            <span className="text-2xs text-ink-mute">
              {activePresetDef.label} sets shapes, font, icons &amp; frame. Accent colour, harmony and palette presets override colours on top of it.
            </span>
          ) : null}
        </LookField>
      ) : null}

      <LookField label="Appearance">
        <ToggleGroup
          aria-label="Appearance"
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

      <LookField label="Accent colour">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {CURATED_ACCENTS.map((accent) => {
              const active =
                !activePresetDef && palette === DEFAULT_SHOWCASE_PALETTE && accent.hex === DEFAULT_SHOWCASE_SEED
                  ? true
                  : activePresetDef && palette === DEFAULT_SHOWCASE_PALETTE
                    ? activePresetDef.color.toLowerCase() === accent.hex.toLowerCase()
                    : palette === yoursId && color.toLowerCase() === accent.hex.toLowerCase()
              return (
                <button
                  key={accent.hex}
                  type="button"
                  aria-label={accent.label}
                  aria-pressed={active}
                  title={accent.label}
                  onClick={() => {
                    onColor(accent.hex)
                    onPalette(!activePresetDef && accent.hex === DEFAULT_SHOWCASE_SEED ? DEFAULT_SHOWCASE_PALETTE : yoursId)
                  }}
                  className={`inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full touch-area outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                    active ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'ring-1 ring-line hover:scale-105'
                  }`}
                  style={{ backgroundColor: accent.hex }}
                />
              )
            })}
            <button
              type="button"
              aria-label="Neutral graphite"
              aria-pressed={palette === BASE_THEME.id}
              title="Neutral graphite"
              onClick={() => onPalette(BASE_THEME.id)}
              className={`inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-input bg-ink/15 touch-area outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                palette === BASE_THEME.id ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'hover:scale-105'
              }`}
            />
          </div>
          <ColorPicker
            aria-label="Custom accent colour"
            size="sm"
            value={displayedBaseColor}
            harmony={harmony}
            swatches={COLORS}
            animated={animated}
            onValueChange={(hex) => {
              onColor(hex)
              onPalette(yoursId)
            }}
            className="w-full"
          />
        </div>
      </LookField>

      <LookField label="Density">
        <ToggleGroup
          aria-label="Density"
          value={density}
          onValueChange={(v) => isDensityId(v) && onDensity(v)}
          animated={animated}
          className="flex w-full *:min-w-0 *:flex-1"
        >
          {DENSITIES.map((d) => (
            <ToggleGroupItem key={d.id} value={d.id}>
              {d.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </LookField>

      <LookField label="Corners">
        <div role="radiogroup" aria-label="Corners" onKeyDown={radioArrows} className="grid grid-cols-2 gap-1.5">
          {THEME_SHAPES.map((name) => {
            const selected = effectiveShape === name
            return (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  onShape(name)
                  onRadii(null)
                }}
                className={`flex min-w-0 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                  selected
                    ? 'border-accent-mark bg-selected text-selected-ink'
                    : 'border-line bg-raised text-ink hover:bg-ink/4'
                }`}
              >
                <ShapeCornerMark shape={name} />
                <span className="truncate">{SHAPE_LABELS[name]}</span>
              </button>
            )
          })}
        </div>
      </LookField>

      <Separator decorative />

      {/* R13: Secondary choices live inside closed Disclosure folds */}
      <Disclosure
        label="Colour options"
        summary={`${TONE_LABELS[tonePreset]} · ${HARMONY_LABELS[harmony]}`}
        animated={animated}
      >
        <div className="flex flex-col gap-4">
          {hasToneEffect ? (
            <LookField label="Tone">
              <ToggleGroup
                aria-label="Tone"
                value={tonePreset}
                onValueChange={(v) => {
                  if (v === 'calm' || v === 'balanced' || v === 'vivid') onTone(presetTone(v))
                }}
                animated={animated}
                className="flex w-full *:min-w-0 *:flex-1"
              >
                {TONE_PRESETS.map((preset) => (
                  <ToggleGroupItem key={preset} value={preset}>
                    {TONE_LABELS[preset]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </LookField>
          ) : null}

          <LookField label="Harmony">
            <div role="radiogroup" aria-label="Harmony" onKeyDown={radioArrows} className="grid grid-cols-2 gap-1.5">
              {COLOR_HARMONIES.map((mode) => {
                const selected = harmony === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onHarmony(mode)}
                    className={`flex min-w-0 cursor-pointer items-center justify-between gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors pointer-coarse:min-h-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                      selected
                        ? 'border-accent-mark bg-selected text-selected-ink'
                        : 'border-line bg-raised text-ink hover:bg-ink/4'
                    }`}
                  >
                    <span className="truncate">{HARMONY_LABELS[mode]}</span>
                    <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                      {harmonySwatches[mode].map((hex, idx) => (
                        <span key={`${mode}-${hex}-${idx}`} className="size-2.5 rounded-full ring-1 ring-raised" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                  </button>
                )
              })}
            </div>
          </LookField>

          <LookField label="Sidebar style">
            <ToggleGroup
              aria-label="Sidebar style"
              value={effectiveSidebar}
              onValueChange={(v) => isSidebarKind(v) && onSidebar(v)}
              animated={animated}
              className="flex w-full *:min-w-0 *:flex-1"
            >
              {SIDEBAR_KINDS.map((kind) => (
                <ToggleGroupItem key={kind} value={kind}>
                  {SIDEBAR_LABELS[kind]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </LookField>

          <LookField label="Spot colour">
            <div className="flex items-center gap-2">
              <ColorPicker
                aria-label="Spot colour"
                size="sm"
                value={displayedSpotColor}
                swatches={COLORS}
                animated={animated}
                triggerLabel={spotTriggerLabel}
                onValueChange={(hex) => {
                  onSpot(hex)
                  onPalette(yoursId)
                }}
                className="min-w-0 flex-1"
              />
              {spot !== undefined ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onSpot(undefined)
                    onPalette(yoursId)
                  }}
                >
                  Auto
                </Button>
              ) : null}
            </div>
          </LookField>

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
                <ToggleGroupItem value="auto">Neutral</ToggleGroupItem>
                <ToggleGroupItem value="neutral">Pure</ToggleGroupItem>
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

          <div className="flex flex-col gap-1.5">
            <label htmlFor={paletteId} className="text-xs font-medium text-ink-soft">Preset palette</label>
            <Select<ThemeSelectOption>
              id={paletteId}
              options={topThemes}
              groups={themeGroups}
              value={palette}
              onValueChange={(v) => onPalette(v)}
              animated={animated}
              renderMark={(o) => <SwatchStrip swatches={o.swatches} />}
              renderPreview={(o) => <ThemeMiniPreview vars={o.vars} />}
            />
          </div>
        </div>
      </Disclosure>

      <Disclosure
        label="Motion, sound & language"
        summary={animated ? activePresetName : 'Off'}
        animated={animated}
      >
        <div className="flex flex-col gap-4">
          <LookField label="Motion">
            <ToggleGroup
              aria-label="Motion level"
              value={activeMotionLevel}
              onValueChange={selectMotionLevel}
              animated={animated}
              className="flex w-full *:min-w-0 *:flex-1 *:px-1"
            >
              {MOTION_LEVELS.map((level) => (
                <ToggleGroupItem key={level} value={level}>
                  {level === 'off' ? 'Off' : (words.motionChoice.presets[level]?.name ?? MOTION_PRESETS[level].label)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </LookField>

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
              <div className="flex flex-col gap-2">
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
              </div>
            </>
          ) : null}

          <Separator decorative />

          <SoundSettings value={sound} onChange={onSound} samples={soundSamples} />

          <Separator decorative />

          <LookField label="Toolkit language">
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

          {onWritingDir ? (
            <LookField label="Writing direction">
              <ToggleGroup
                aria-label="Writing direction"
                value={writingDir}
                onValueChange={(next) => (next === 'ltr' || next === 'rtl') && onWritingDir(next)}
                animated={animated}
                className="flex w-full *:min-w-0 *:flex-1"
              >
                <ToggleGroupItem value="ltr">LTR</ToggleGroupItem>
                <ToggleGroupItem value="rtl">RTL</ToggleGroupItem>
              </ToggleGroup>
            </LookField>
          ) : null}
        </div>
      </Disclosure>

      <Disclosure
        label="Advanced tweaks"
        summary={tweaksCount > 0 ? `${tweaksCount} active` : undefined}
        animated={animated}
      >
        <div className="flex flex-col gap-3">
          <RadiusRow
            label="Corner scale"
            value={currentRadii.md}
            max={20}
            onChange={(next) => onRadii(concentricRadii(next, radii))}
          />
          <Switch checked={pillButtons} onCheckedChange={(checked) => patchRadii({ button: checked ? 9999 : undefined })} animated={animated}>
            Pill buttons
          </Switch>
          <Switch checked={pillChips} onCheckedChange={(checked) => patchRadii({ chip: checked ? 9999 : undefined })} animated={animated}>
            Pill chips
          </Switch>
          {radii ? (
            <Button variant="ghost" size="sm" onClick={() => onRadii(null)} className="self-start">
              Reset corners
            </Button>
          ) : null}
          <Separator decorative />
          <Switch checked={boxedKeys} onCheckedChange={onBoxedKeys} animated={animated}>Boxed keys</Switch>
          <Switch checked={strongControls} onCheckedChange={onStrongControls} animated={animated}>Strong control borders</Switch>
          <Switch checked={boldTabs} onCheckedChange={onBoldTabs} animated={animated}>Bold tabs</Switch>
          <Switch checked={tallStrip} onCheckedChange={onTallStrip} animated={animated}>Tall status strip</Switch>
          <Switch checked={systemFont} onCheckedChange={onSystemFont} animated={animated}>System font</Switch>
          <Switch checked={glass} onCheckedChange={onGlass} animated={animated}>Glass material</Switch>
        </div>
      </Disclosure>
    </div>
  )
}
