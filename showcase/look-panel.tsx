// The Look inspector panel of the showcase: essential appearance, scale, motion and language controls
// grouped by proximity, with rarely used theme overrides tucked under a closed Advanced fold (R13). The motion choice
// and the toolkit's other parts speak the language chosen here, from the root's `WordsProvider`.
import * as React from 'react'
import {
  DENSITIES,
  THEME_SHAPES,
  TONE_PRESETS,
  isDensityId,
  isThemeShape,
  presetTone,
  tonePresetOf,
  type DensityId,
  type MotionEase,
  type MotionSettings,
  type ThemeDef,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
  type SigridLanguage,
} from '../src/index'
import { Button, Icon, Select, Separator, Switch, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Disclosure, FormField } from '../src/components'
import { MotionChoice, type KeptMotion } from '../src/assemblies'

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
  const advancedCount = [boxedKeys, strongControls, boldTabs, tallStrip, systemFont, glass].filter(Boolean).length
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
            className="self-stretch *:min-w-0 *:flex-1 *:px-2"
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
