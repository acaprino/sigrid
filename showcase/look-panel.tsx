// The Look inspector panel of the showcase: sequential appearance flow (1. Scheme -> 2. Harmony -> 3. Palette &
// custom ColorPicker -> 4. Surfaces: sidebar & ground tint -> 5. Vividness tone), scale & shape (with custom
// concentric corners), motion, language, and rarely used overrides tucked under a closed Advanced fold (R13). Every
// preview swatch reads the same resolved `themeVariables` as the live page; motion and parts follow `WordsProvider`.
import * as React from 'react'
import {
  BASE_THEME,
  COLOR_HARMONIES,
  COLORS,
  DENSITIES,
  SHAPE_RADII,
  SIDEBAR_KINDS,
  THEME_SHAPES,
  TONE_PRESETS,
  isAccentColor,
  isDensityId,
  isSidebarKind,
  isThemeShape,
  presetTone,
  spotOf,
  themeVariables,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type MotionEase,
  type MotionSettings,
  type SidebarKind,
  type ThemeDef,
  type ThemeRadii,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
  type SigridLanguage,
} from '../src/index'
import { Button, ColorPicker, Icon, Select, Separator, Slider, Switch, ToggleGroup, ToggleGroupItem, type SelectGroup, type SelectOption } from '../src/primitives'
import { Disclosure, FormField } from '../src/components'
import { MotionChoice, radioArrows, type KeptMotion } from '../src/assemblies'

/** Each language the toolkit speaks, named in itself, so a person finds their own whatever the page speaks now. */
const LANGUAGE_NAMES: Record<SigridLanguage, string> = {
  en: 'English',
  it: 'Italiano',
}

const TONE_LABELS: Record<(typeof TONE_PRESETS)[number], string> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

const HARMONY_META: Readonly<Record<ColorHarmony, { short: string; count: number; title: string }>> = {
  monochromatic: { short: '1 · Mono', count: 1, title: 'Monochromatic (1 colour)' },
  complementary: { short: '2 · Comp', count: 2, title: 'Complementary (2 colours)' },
  analogous: { short: '3 · Analog', count: 3, title: 'Analogous (3 colours)' },
  tetradic: { short: '4 · Tetrad', count: 4, title: 'Tetradic (4 colours)' },
}

const SIDEBAR_LABELS: Readonly<Record<SidebarKind, string>> = {
  tenue: 'Subtle',
  piena: 'Solid',
  scura: 'Dark',
}

type ThemeSelectOption = SelectOption & { swatches: readonly string[] }

function previewSwatches(
  def: ThemeDef,
  scheme: ThemeScheme,
  tone: ThemeTone | null,
  harmony: ColorHarmony,
  sidebar: SidebarKind | null,
  ground: string | null,
): readonly string[] {
  const vars = themeVariables({ theme: def, scheme, tone, harmony, sidebar, ground })
  if (harmony === 'monochromatic') return [vars['--color-sidebar-paper']!, vars['--color-selected']!, vars['--color-primary']!, vars['--color-accent']!]
  if (harmony === 'complementary') return [vars['--color-sidebar-paper']!, vars['--color-primary']!, vars['--color-spot']!]
  if (harmony === 'analogous') return [vars['--color-harmony-1']!, vars['--color-harmony-2']!, vars['--color-harmony-3']!]
  return [vars['--color-harmony-1']!, vars['--color-harmony-2']!, vars['--color-harmony-3']!, vars['--color-harmony-4']!]
}

function SwatchStrip({ swatches }: { swatches: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-10 shrink-0 overflow-hidden rounded-sm border border-line">
      {swatches.map((hex, index) => (
        <span key={index} className="flex-1" style={{ backgroundColor: hex }} />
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

function LookSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-2xs font-semibold tracking-wide text-ink-mute uppercase">{title}</h3>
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
  canReset: boolean
  onReset: () => void
}

export function LookPanel({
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
  canReset,
  onReset,
}: LookPanelProps) {
  const harmonyId = React.useId()
  const advancedCount = [boxedKeys, strongControls, boldTabs, tallStrip, systemFont, glass].filter(Boolean).length
  const tonePreset = tonePresetOf(tone)
  const ownSpot = isAccentColor(spot)
  const ownGround = isAccentColor(ground)
  const autoSpot = React.useMemo(() => spotOf({ color, harmony }), [color, harmony])
  const currentRadii = effectiveRadii(shape, radii)
  const pillButtons = currentRadii.button === 9999
  const pillChips = currentRadii.chip === 9999

  const activeDef = React.useMemo(() => {
    if (theme === yoursId && yoursTheme) return yoursTheme
    return themes.find((def) => def.id === theme) ?? themes[0] ?? BASE_THEME
  }, [themes, yoursId, yoursTheme, theme])
  const effectiveSidebar: SidebarKind = sidebar ?? activeDef.sidebar

  const { presetTop, themeGroups } = React.useMemo(() => {
    const clean: ThemeSelectOption[] = []
    const bold: ThemeSelectOption[] = []
    const soft: ThemeSelectOption[] = []
    const top: ThemeSelectOption[] = []

    for (const def of themes) {
      const swatches = previewSwatches(def, scheme, tone, harmony, null, ground)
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
  }, [themes, scheme, tone, harmony, ground])

  const topThemes = React.useMemo(() => {
    const customDef = yoursTheme ?? themes[0] ?? BASE_THEME
    const customSwatches = previewSwatches(customDef, scheme, tone, harmony, sidebar, ground)
    return [...presetTop, { value: yoursId, label: 'Your colours', swatches: customSwatches }]
  }, [presetTop, yoursId, yoursTheme, themes, scheme, tone, harmony, sidebar, ground])

  // Resolved role dots from `themeVariables` so every harmony button matches the live page and charts 1:1.
  const harmonyDots = React.useMemo(() => {
    const dotsFor = (mode: ColorHarmony): readonly string[] => {
      const vars = themeVariables({ theme: activeDef, scheme, tone, harmony: mode, sidebar, ground })
      return Array.from({ length: HARMONY_META[mode].count }, (_, idx) => vars[`--color-harmony-${idx + 1}`]!)
    }
    return {
      monochromatic: dotsFor('monochromatic'),
      complementary: dotsFor('complementary'),
      analogous: dotsFor('analogous'),
      tetradic: dotsFor('tetradic'),
    } satisfies Record<ColorHarmony, readonly string[]>
  }, [activeDef, scheme, tone, sidebar, ground])

  const patchRadii = (patch: Partial<ThemeRadii>) => {
    const next: ThemeRadii = { ...currentRadii, ...patch }
    if (patch.button === undefined && 'button' in patch) delete (next as { button?: number }).button
    if (patch.chip === undefined && 'chip' in patch) delete (next as { chip?: number }).chip
    onRadii(next)
  }

  return (
    <div className="flex flex-col gap-7">
      <LookSection title="Appearance">
        {/* 1. Scheme sets the surface ground before judging any palette preview. */}
        <LookField label="1 · Scheme">
          <ToggleGroup
            aria-label="Scheme"
            value={scheme}
            onValueChange={(v) => (v === 'light' || v === 'dark') && onScheme(v)}
            animated={animated}
            className="self-start"
          >
            <ToggleGroupItem value="light">Light</ToggleGroupItem>
            <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
          </ToggleGroup>
        </LookField>

        {/* 2. Harmony (1/2/3/4 colour template) sits directly above Theme so palette previews follow it. */}
        <div className="flex flex-col gap-1.5">
          <span id={harmonyId} className="text-xs font-medium text-ink-soft">2 · Harmony template</span>
          <div
            role="radiogroup"
            aria-labelledby={harmonyId}
            onKeyDown={radioArrows}
            className="grid grid-cols-2 gap-1.5"
          >
            {COLOR_HARMONIES.map((mode) => {
              const selected = harmony === mode
              const meta = HARMONY_META[mode]
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={meta.title}
                  title={meta.title}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => onHarmony(mode)}
                  className={
                    selected
                      ? 'flex items-center justify-between gap-1.5 rounded-md border border-accent-mark bg-raised px-2 py-1.5 text-xs font-medium text-ink ring-1 ring-accent-mark touch-area focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                      : 'flex items-center justify-between gap-1.5 rounded-md border border-line bg-raised px-2 py-1.5 text-xs text-ink-soft hover:border-input hover:text-ink touch-area focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                  }
                >
                  <span className="truncate">{meta.short}</span>
                  <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                    {harmonyDots[mode].map((hex, index) => (
                      <span key={index} className="size-2.5 rounded-full ring-1 ring-paper" style={{ backgroundColor: hex }} />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. Theme & custom ColorPickers sit immediately below Harmony with previews computed for that harmony. */}
        <FormField label="3 · Palette">
          <Select<ThemeSelectOption>
            options={topThemes}
            groups={themeGroups}
            value={theme}
            onValueChange={(v) => onTheme(v)}
            animated={animated}
            renderMark={(o) => <SwatchStrip swatches={o.swatches} />}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-2">
          <LookField label="Base colour">
            <ColorPicker
              aria-label="Theme colour"
              size="sm"
              value={color}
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
              value={ownSpot ? spot : (autoSpot ?? color)}
              swatches={COLORS}
              animated={animated}
              triggerLabel={spot === null ? 'None' : ownSpot ? undefined : 'Auto'}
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

        {/* 4. Surfaces: sidebar style (`tenue`/`piena`/`scura`) and neutral/tinted ground. */}
        <LookField label="4 · Sidebar">
          <ToggleGroup
            aria-label="Sidebar style"
            value={effectiveSidebar}
            onValueChange={(v) => isSidebarKind(v) && onSidebar(v)}
            animated={animated}
            className="self-start"
          >
            {SIDEBAR_KINDS.map((kind) => (
              <ToggleGroupItem key={kind} value={kind}>
                {SIDEBAR_LABELS[kind]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>

        <LookField label="Surface tint">
          <div className="flex flex-wrap items-center gap-1.5">
            <ToggleGroup
              aria-label="Surface tint"
              value={ground === 'neutral' ? 'neutral' : ownGround ? 'custom' : 'auto'}
              onValueChange={(v) => {
                if (v === 'auto') onGround(null)
                else if (v === 'neutral') onGround('neutral')
              }}
              animated={animated}
            >
              <ToggleGroupItem value="auto">Auto</ToggleGroupItem>
              <ToggleGroupItem value="neutral">Neutral</ToggleGroupItem>
            </ToggleGroup>
            <ColorPicker
              aria-label="Surface tint colour"
              size="sm"
              value={ownGround ? ground : color}
              swatches={COLORS}
              animated={animated}
              triggerLabel={ownGround ? undefined : 'Tint'}
              onValueChange={(hex) => onGround(hex)}
            />
          </div>
        </LookField>

        {/* 5. Vividness adjusts saturation & brightness without altering the chosen hues. */}
        <LookField label="5 · Tone">
          <ToggleGroup
            aria-label="Tone"
            value={tonePreset}
            onValueChange={(v) => {
              if (v === 'calm' || v === 'balanced' || v === 'vivid') onTone(presetTone(v))
            }}
            animated={animated}
            className="self-start"
          >
            {TONE_PRESETS.map((preset) => (
              <ToggleGroupItem key={preset} value={preset}>
                {TONE_LABELS[preset]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>

        <div aria-hidden="true" className="grid grid-cols-4 gap-1.5 text-2xs text-ink-mute">
          <span className="flex items-center gap-1.5 truncate"><span className="size-3 shrink-0 rounded-sm bg-primary" />Primary</span>
          <span className="flex items-center gap-1.5 truncate"><span className="size-3 shrink-0 rounded-sm border border-line bg-selected" />Selected</span>
          <span className="flex items-center gap-1.5 truncate"><span className="size-3 shrink-0 rounded-sm bg-spot" />Spot</span>
          <span className="flex items-center gap-1.5 truncate"><span className="size-3 shrink-0 rounded-sm bg-accent-mark" />Mark</span>
        </div>
      </LookSection>

      <LookSection title="Scale and shape">
        <LookField label="Density">
          <ToggleGroup
            aria-label="Density"
            value={density}
            onValueChange={(v) => isDensityId(v) && onDensity(v)}
            animated={animated}
            className="self-start"
          >
            {DENSITIES.map((d) => (
              <ToggleGroupItem key={d.id} value={d.id}>
                {d.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>
        <LookField label="Shape">
          <ToggleGroup
            aria-label="Shape"
            value={shape}
            onValueChange={(v) => {
              if (isThemeShape(v)) {
                onShape(v)
                onRadii(null)
              }
            }}
            animated={animated}
            className="self-stretch *:min-w-0 *:flex-1 *:px-2"
          >
            {THEME_SHAPES.map((name) => (
              <ToggleGroupItem key={name} value={name}>
                {name[0]!.toUpperCase() + name.slice(1)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>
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
            <RadiusRow
              label="Inner (sm)"
              value={currentRadii.sm}
              onChange={(next) => patchRadii({ sm: next })}
            />
            <RadiusRow
              label="Controls (md)"
              value={currentRadii.md}
              onChange={(next) => patchRadii({ md: next })}
            />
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
      </LookSection>

      <LookSection title="Motion">
        <MotionChoice
          value={{ enabled: animated, settings: motionSettings, ease, pace }}
          onChange={(next: Partial<KeptMotion>) => {
            if (next.enabled !== undefined) onAnimated(next.enabled)
            if (next.settings !== undefined) onMotionSettings(next.settings)
            if (next.ease !== undefined) onEase(next.ease)
            if (next.pace !== undefined) onPace(next.pace)
          }}
        />
      </LookSection>

      <LookSection title="Language">
        <ToggleGroup
          aria-label="Language"
          value={language}
          onValueChange={onLanguage}
          animated={animated}
          className="self-start"
        >
          {Object.entries(LANGUAGE_NAMES).map(([id, name]) => (
            <ToggleGroupItem key={id} value={id}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </LookSection>

      <Separator />

      <Disclosure
        label="Advanced"
        summary={advancedCount > 0 ? `${advancedCount} active` : undefined}
        defaultOpen={advancedCount > 0}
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

      {canReset ? (
        <div className="pt-2">
          <Button variant="outline" size="sm" onClick={onReset} className="w-full">
            <Icon name="refresh" />
            Reset look to defaults
          </Button>
        </div>
      ) : null}
    </div>
  )
}
