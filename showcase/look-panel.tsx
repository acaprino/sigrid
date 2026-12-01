// The Look inspector panel of the showcase: essential appearance, scale and motion controls
// grouped by proximity, with rarely used theme overrides tucked under a closed Advanced fold (R13).
import * as React from 'react'
import {
  DENSITIES,
  MOTION_EASE_NAMES,
  THEME_SHAPES,
  TONE_PRESETS,
  isDensityId,
  isMotionEase,
  isThemeShape,
  presetTone,
  tonePresetOf,
  type DensityId,
  type MotionEase,
  type ThemeDef,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
} from '../src/index'
import { Button, Icon, Select, Separator, Switch, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Disclosure, FormField } from '../src/components'

const TONE_LABELS: Record<(typeof TONE_PRESETS)[number], string> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

const PACE_OPTIONS = [
  ['0.75', 'Quick'],
  ['1', 'Normal'],
  ['1.5', 'Slow'],
  ['2', 'Slower'],
] as const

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

export type LookPanelProps = {
  themes: readonly ThemeDef[]
  yoursId: string
  theme: string
  onTheme: (id: string) => void
  scheme: ThemeScheme
  onScheme: (scheme: ThemeScheme) => void
  tone: ThemeTone | null
  onTone: (tone: ThemeTone | null) => void
  density: DensityId
  onDensity: (density: DensityId) => void
  shape: ThemeShape
  onShape: (shape: ThemeShape) => void
  animated: boolean
  onAnimated: (animated: boolean) => void
  ease: MotionEase
  onEase: (ease: MotionEase) => void
  pace: number
  onPace: (pace: number) => void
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
  canReset: boolean
  onReset: () => void
}

export function LookPanel({
  themes,
  yoursId,
  theme,
  onTheme,
  scheme,
  onScheme,
  tone,
  onTone,
  density,
  onDensity,
  shape,
  onShape,
  animated,
  onAnimated,
  ease,
  onEase,
  pace,
  onPace,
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
  canReset,
  onReset,
}: LookPanelProps) {
  const advancedCount = [boxedKeys, strongControls, boldTabs, tallStrip, systemFont, glass].filter(Boolean).length
  const paceLabel = PACE_OPTIONS.find(([v]) => Number(v) === pace)?.[1] ?? `${pace}x`
  const motionSummary = `${ease} · ${paceLabel}`
  const tonePreset = tonePresetOf(tone)

  return (
    <div className="flex flex-col gap-7">
      <LookSection title="Appearance">
        <FormField label="Theme">
          <Select
            options={[...themes.map((t) => ({ value: t.id, label: t.label })), { value: yoursId, label: 'Your colours' }]}
            value={theme}
            onValueChange={(v) => onTheme(v)}
          />
        </FormField>
        <LookField label="Scheme">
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
        <LookField label="Tone">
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
            onValueChange={(v) => isThemeShape(v) && onShape(v)}
            animated={animated}
            className="self-start"
          >
            {THEME_SHAPES.map((name) => (
              <ToggleGroupItem key={name} value={name}>
                {name[0]!.toUpperCase() + name.slice(1)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </LookField>
      </LookSection>

      <LookSection title="Motion">
        <Switch checked={animated} onCheckedChange={onAnimated} animated={animated}>
          Animations
        </Switch>
        {animated ? (
          <Disclosure label="Motion tuning" summary={motionSummary} animated={animated}>
            <div className="flex flex-col gap-3">
              <FormField label="Curve">
                <Select
                  aria-label="Curve of the movements"
                  value={ease}
                  onValueChange={(v) => isMotionEase(v) && onEase(v)}
                  options={MOTION_EASE_NAMES.map((name) => ({
                    value: name,
                    label: name === 'fluent' ? 'Fluent (one per kind)' : name,
                  }))}
                />
              </FormField>
              <LookField label="Pace">
                <ToggleGroup
                  aria-label="Pace"
                  value={String(pace)}
                  onValueChange={(v) => onPace(Number(v))}
                  animated={animated}
                  className="self-start"
                >
                  {PACE_OPTIONS.map(([value, label]) => (
                    <ToggleGroupItem key={value} value={value}>
                      {label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </LookField>
            </div>
          </Disclosure>
        ) : null}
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
