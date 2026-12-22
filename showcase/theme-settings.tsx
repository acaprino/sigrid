// Always-visible Theme Settings Studio: adapts between a wide horizontal deck (preserving full desktop preview width)
// and a side-docked inspector column on wide viewports, with matched tab heights (R14) and zero overlay obstruction.
import * as React from 'react'
import {
  CANONICAL_TINT_SHADES,
  COLOR_HARMONIES,
  COLORS,
  DEFAULT_SOUND_VOLUME,
  TONE_PRESETS,
  interactionSoundFor,
  isAccentColor,
  isColorHarmony,
  isInteractionSoundPackId,
  isPalettePresetId,
  playInteractionSound,
  presetTone,
  type CanonicalTintShade,
  type ColorHarmony,
  type ComponentTint,
  type IconPackId,
  type IconSettings,
  type InteractionSoundPackId,
  type NormalizedTint,
  type PalettePresetId,
  type ThemePreset,
  type ThemeTintRegion,
  type ThemeTone,
  type TonePreset,
  isPaletteRole,
} from '../src/index'
import type { KeptSound } from '../src/assemblies'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Icon,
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
import { ColorPicker } from '../src/components'
import { IconStyleFields, PreviewIcons } from './preview-icons'
import { ICON_PACK_IMPORTS, isIconPackId } from './icon-pack-imports'
import { SurfaceMaterial } from './surface-material'

export type SettingsTab = 'colours' | 'surfaces' | 'media'
export type SwatchSelectOption<V extends string = string> = SelectOption & { readonly value: V; readonly swatch: string }
export const STAGE_TINT_REGIONS = ['sidebar', 'menu', 'titleBar', 'toolbar', 'statusBar', 'card'] as const satisfies readonly ThemeTintRegion[]
export type StageTintRegion = (typeof STAGE_TINT_REGIONS)[number]

export const STAGE_REGION_LABELS: Readonly<Record<StageTintRegion, string>> = {
  sidebar: 'Sidebar',
  menu: 'Menu & Popovers',
  titleBar: 'Title Bar',
  toolbar: 'Toolbar',
  statusBar: 'Status Bar',
  card: 'Cards',
}

export const HARMONY_LABELS: Readonly<Record<ColorHarmony, string>> = {
  monochromatic: 'Monochrome',
  complementary: 'Complementary',
  analogous: 'Analogous',
  tetradic: 'Tetradic',
}

const HARMONY_OPTIONS = COLOR_HARMONIES.map((value) => ({ value, label: HARMONY_LABELS[value] }))
const SURFACE_OPTIONS = STAGE_TINT_REGIONS.map((value) => ({ value, label: STAGE_REGION_LABELS[value] }))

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

const ICON_PREVIEW_NAMES: readonly IconName[] = ['home', 'search', 'mail', 'tasks', 'stats', 'settings']
const TOKEN_SWATCH_ROLES = [
  ['paper', 'Paper'],
  ['sidebar-paper', 'Sidebar'],
  ['line', 'Line'],
  ['ink', 'Ink'],
  ['primary', 'Primary'],
  ['spot', 'Spot'],
] as const

function FieldSlot({
  label,
  htmlFor,
  end,
  children,
}: {
  label: string
  htmlFor?: string
  end?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Column gap="xs">
      <div className="flex min-w-0 items-center justify-between gap-2">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="truncate text-xs leading-4 font-medium text-ink-soft">
            {label}
          </label>
        ) : (
          <span className="truncate text-xs leading-4 font-medium text-ink-soft">{label}</span>
        )}
        {end}
      </div>
      {children}
    </Column>
  )
}

export type ThemeSettingsPanelProps = {
  layout: 'deck' | 'dock'
  def: ThemePreset
  animated: boolean
  sound: KeptSound
  settingsTab: SettingsTab
  onSettingsTabChange: (tab: SettingsTab) => void
  isStageCustomized: boolean
  onResetStageLook: () => void
  // Colours
  paletteGroups: readonly { label: string; options: readonly SwatchSelectOption[] }[]
  activePalette: PalettePresetId | undefined
  seedColor: string
  effectiveSeed: string
  onSelectPalettePreset: (id: PalettePresetId) => void
  onChooseBrandColour: (hex: string) => void
  effectiveHarmony: ColorHarmony
  defaultHarmony: ColorHarmony
  onHarmonyChange: (next: ColorHarmony | null) => void
  harmonySwatches: Readonly<Record<ColorHarmony, readonly string[]>>
  effectiveTonePreset: TonePreset
  defaultTonePreset: TonePreset
  onToneChange: (next: ThemeTone | null | undefined) => void
  sampleColors: Readonly<Record<string, string>>
  renderThemeMark: (option: SwatchSelectOption) => React.ReactNode
  // Surfaces
  selectedRegion: StageTintRegion
  onSelectedRegionChange: (region: StageTintRegion) => void
  customizedRegionCount: number
  resolvedRegionTint: NormalizedTint
  isSelectedRegionCustomized: boolean
  onUpdateSelectedRegionTint: (next: ComponentTint) => void
  onChooseShade: (shade: CanonicalTintShade) => void
  onResetSelectedRegion: () => void
  // Icons & sound
  iconOptions: readonly (SelectOption & { readonly value: IconPackId })[]
  activeIconSet: IconPackId
  iconVariant: string
  iconSettings: IconSettings | undefined
  onIconVariantChange: (variant: string) => void
  onIconSettingsChange: (settings: IconSettings | undefined) => void
  onIconChange: (next: IconPackId | undefined) => void
  soundOptions: readonly SelectOption[]
  effectiveSoundPack: InteractionSoundPackId | null
  onSoundChange: (next: InteractionSoundPackId | null) => void
}

export function ThemeSettingsPanel({
  layout,
  def,
  animated,
  sound,
  settingsTab,
  onSettingsTabChange,
  isStageCustomized,
  onResetStageLook,
  paletteGroups,
  activePalette,
  seedColor,
  effectiveSeed,
  onSelectPalettePreset,
  onChooseBrandColour,
  effectiveHarmony,
  defaultHarmony,
  onHarmonyChange,
  harmonySwatches,
  effectiveTonePreset,
  defaultTonePreset,
  onToneChange,
  sampleColors,
  renderThemeMark,
  selectedRegion,
  onSelectedRegionChange,
  customizedRegionCount,
  resolvedRegionTint,
  isSelectedRegionCustomized,
  onUpdateSelectedRegionTint,
  onChooseShade,
  onResetSelectedRegion,
  iconOptions,
  activeIconSet,
  iconVariant,
  iconSettings,
  onIconVariantChange,
  onIconSettingsChange,
  onIconChange,
  soundOptions,
  effectiveSoundPack,
  onSoundChange,
}: ThemeSettingsPanelProps) {
  const dock = layout === 'dock'
  const icons = ICON_PACK_IMPORTS[activeIconSet]
  // Keep five quick choices at most. The Palette field also offers the remaining seeds.
  const quickPalettes = def.palettes.slice(0, 5)

  const controlGridClass = dock
    ? 'grid min-w-0 grid-cols-1 gap-3'
    : 'grid min-w-0 grid-cols-1 gap-3 @xl/showcase:grid-cols-2 @4xl/showcase:grid-cols-4'

  const mediaGridClass = dock
    ? 'grid min-w-0 grid-cols-1 gap-3'
    : 'grid min-w-0 grid-cols-1 gap-3 @xl/showcase:grid-cols-2'

  const sliderRowClass = dock
    ? 'grid min-w-0 grid-cols-1 gap-3'
    : 'grid min-w-0 grid-cols-1 items-end gap-3 @2xl/showcase:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'

  return (
    <Card as="section" aria-label={`${def.label} settings`} pad="md" gap="md">
      <Tabs<SettingsTab> value={settingsTab} onValueChange={onSettingsTabChange} animated={animated}>
        <Cluster justify="between" align="center" gap="sm" wrap>
          <TabsList aria-label="Theme settings" className={dock ? 'w-full' : undefined}>
            <TabsTrigger value="colours" className={dock ? 'flex-auto justify-center px-2' : 'px-3'}>Colours</TabsTrigger>
            <TabsTrigger value="surfaces" className={dock ? 'flex-auto justify-center px-2' : 'px-3'}>
              <span>Surfaces</span>
              {customizedRegionCount > 0 && (
                <span aria-hidden="true"><Badge variant="secondary">{customizedRegionCount}</Badge></span>
              )}
            </TabsTrigger>
            <TabsTrigger value="media" className={dock ? 'flex-auto justify-center px-2' : 'px-3'}>Icons &amp; sound</TabsTrigger>
          </TabsList>

          {!dock && (
            <Cluster gap="sm" align="center" wrap={false}>
              {isStageCustomized && <Badge variant="secondary">Customized</Badge>}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Reset ${def.label}`}
                aria-disabled={!isStageCustomized}
                className="aria-disabled:opacity-50"
                onAction={isStageCustomized ? onResetStageLook : undefined}
              >
                <Icon name="refresh" />
                Reset
              </Button>
            </Cluster>
          )}
        </Cluster>

        <TabsContent value="colours" className={dock ? 'pt-1' : 'pt-1 @4xl/showcase:min-h-28'}>
          <Column gap="md">
            <div className={controlGridClass}>
              <FieldSlot label="Palette" htmlFor="theme-palette-select">
                <Select<SwatchSelectOption>
                  id="theme-palette-select"
                  size="sm"
                  aria-label="Palette"
                  options={[]}
                  groups={paletteGroups}
                  renderMark={renderThemeMark}
                  value={activePalette ?? seedColor}
                  onValueChange={(next) => {
                    if (isPalettePresetId(next)) onSelectPalettePreset(next)
                    else if (isAccentColor(next)) onChooseBrandColour(next)
                  }}
                  animated={animated}
                />
              </FieldSlot>

              <FieldSlot label="Brand colour" htmlFor="theme-brand-color">
                <ColorPicker
                  id="theme-brand-color"
                  size="sm"
                  aria-label="Brand colour"
                  className="w-full"
                  value={effectiveSeed}
                  harmony={effectiveHarmony}
                  swatches={COLORS}
                  animated={animated}
                  onValueChange={onChooseBrandColour}
                />
              </FieldSlot>

              <FieldSlot label="Harmony" htmlFor="theme-harmony-select">
                <Select
                  id="theme-harmony-select"
                  size="sm"
                  aria-label="Harmony"
                  options={HARMONY_OPTIONS}
                  value={effectiveHarmony}
                  animated={animated}
                  onValueChange={(next) => {
                    if (isColorHarmony(next)) onHarmonyChange(next === defaultHarmony ? null : next)
                  }}
                  renderMark={({ value }) => (
                    <span aria-hidden="true" className="inline-flex shrink-0 -space-x-1">
                      {harmonySwatches[value].map((hex) => (
                        <span key={hex} className="size-2.5 rounded-full ring-1 ring-raised" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                  )}
                />
              </FieldSlot>

              <FieldSlot label="Intensity">
                <ToggleGroup<TonePreset>
                  aria-label="Colour intensity"
                  fill
                  value={effectiveTonePreset}
                  onValueChange={(next) => onToneChange(next === defaultTonePreset ? undefined : presetTone(next))}
                  animated={animated}
                >
                  {TONE_PRESETS.map((preset) => (
                    <ToggleGroupItem key={preset} value={preset}>{STAGE_TONE_LABELS[preset]}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSlot>
            </div>

            {dock && <Separator />}

            <Cluster justify="between" align="center" gap="sm" wrap>
              <Cluster gap="xs" align="center" wrap>
                {quickPalettes.map((preset) => {
                  const active = !activePalette && effectiveSeed.toLowerCase() === preset.color.toLowerCase()
                  return (
                    <Button
                      key={preset.id}
                      size="xs"
                      variant={active ? 'outline' : 'ghost'}
                      aria-pressed={active}
                      onAction={() => onChooseBrandColour(preset.color)}
                    >
                      <span
                        aria-hidden="true"
                        className="me-2 inline-block size-2.5 rounded-full ring-1 ring-line"
                        style={{ backgroundColor: preset.color }}
                      />
                      {preset.label}
                    </Button>
                  )
                })}
              </Cluster>

              <div data-gallery-option="" aria-label="Derived theme tokens" className="flex items-center gap-1">
                {TOKEN_SWATCH_ROLES.map(([role, label]) => (
                  <span
                    key={role}
                    title={label}
                    className="size-5 rounded-sm border border-line"
                    style={{ backgroundColor: sampleColors[`--color-${role}`] }}
                  />
                ))}
              </div>
            </Cluster>
          </Column>
        </TabsContent>

        <TabsContent value="surfaces" className={dock ? 'pt-1' : 'pt-1 @4xl/showcase:min-h-28'}>
          <Column gap="md">
            <div className={controlGridClass}>
              <FieldSlot label="Surface" htmlFor="theme-surface-select">
                <Select
                  id="theme-surface-select"
                  size="sm"
                  aria-label="Surface"
                  options={SURFACE_OPTIONS}
                  value={selectedRegion}
                  onValueChange={(next) => {
                    const region = STAGE_TINT_REGIONS.find((id) => id === next)
                    if (region) onSelectedRegionChange(region)
                  }}
                  animated={animated}
                />
              </FieldSlot>

              <FieldSlot label="Material">
                <SurfaceMaterial fill tint={resolvedRegionTint} onChange={onUpdateSelectedRegionTint} animated={animated} />
              </FieldSlot>

              <FieldSlot label="Tint colour" htmlFor="theme-tint-role-select">
                <Select
                  id="theme-tint-role-select"
                  size="sm"
                  aria-label="Tint colour"
                  options={STAGE_ROLE_OPTIONS}
                  value={resolvedRegionTint.role}
                  animated={animated}
                  onValueChange={(next) => {
                    if (isPaletteRole(next)) {
                      onUpdateSelectedRegionTint({ ...resolvedRegionTint, role: next })
                    }
                  }}
                />
              </FieldSlot>

              <FieldSlot label="Shade">
                <ToggleGroup<CanonicalTintShade>
                  aria-label="Region tonal preset"
                  fill
                  value={resolvedRegionTint.shade}
                  onValueChange={onChooseShade}
                  animated={animated}
                >
                  {CANONICAL_TINT_SHADES.map((shade) => (
                    <ToggleGroupItem key={shade} value={shade} className="px-2">{STAGE_SHADE_LABELS[shade]}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSlot>
            </div>

            <div className={sliderRowClass}>
              <FieldSlot
                label="Lightness"
                end={
                  <span className="font-numeric text-xs text-ink-soft tabular-nums">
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
                  onValueChange={(grade) => onUpdateSelectedRegionTint({ ...resolvedRegionTint, grade })}
                />
              </FieldSlot>

              <FieldSlot
                label="Saturation"
                end={<span className="font-numeric text-xs text-ink-soft tabular-nums">{resolvedRegionTint.saturation}%</span>}
              >
                <Slider
                  aria-label="Saturation"
                  min={0}
                  max={200}
                  step={5}
                  value={resolvedRegionTint.saturation}
                  onValueChange={(saturation) =>
                    onUpdateSelectedRegionTint({
                      ...resolvedRegionTint,
                      role: resolvedRegionTint.role === 'surface' && saturation > 100 ? 'primary' : resolvedRegionTint.role,
                      saturation,
                    })
                  }
                />
              </FieldSlot>

              <Cluster justify={dock ? 'start' : 'end'}>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-disabled={!isSelectedRegionCustomized}
                  className="aria-disabled:opacity-50"
                  onAction={isSelectedRegionCustomized ? onResetSelectedRegion : undefined}
                >
                  <Icon name="refresh" />
                  Reset {STAGE_REGION_LABELS[selectedRegion]}
                </Button>
              </Cluster>
            </div>
          </Column>
        </TabsContent>

        <TabsContent value="media" className={dock ? 'pt-1' : 'pt-1 @4xl/showcase:min-h-28'}>
          <Column gap="md">
            <div className={mediaGridClass}>
              <FieldSlot label="Icon set" htmlFor="theme-icon-set-select">
                <Select
                  id="theme-icon-set-select"
                  size="sm"
                  aria-label="Icon set"
                  options={iconOptions}
                  value={activeIconSet}
                  animated={animated}
                  onValueChange={(next) => {
                    if (isIconPackId(next)) onIconChange(next === def.iconPack ? undefined : next)
                  }}
                />
              </FieldSlot>

              <FieldSlot label="Sound pack" htmlFor="theme-sound-pack-select">
                <Select
                  id="theme-sound-pack-select"
                  size="sm"
                  aria-label="Sound pack"
                  options={soundOptions}
                  value={effectiveSoundPack ?? ''}
                  animated={animated}
                  onValueChange={(next) => {
                    if (isInteractionSoundPackId(next)) onSoundChange(next === def.soundPack ? null : next)
                  }}
                />
              </FieldSlot>
              <IconStyleFields
                id={activeIconSet}
                variant={iconVariant}
                onChange={onIconVariantChange}
                settings={iconSettings}
                onSettingsChange={onIconSettingsChange}
              />
            </div>

            {dock && <Separator />}

            <Cluster justify="between" align="center" gap="sm" wrap>
              <PreviewIcons id={activeIconSet} variant={iconVariant} settings={iconSettings}>
                <Cluster gap="sm" align="center" wrap>
                  <Text variant="caption">{icons.label}</Text>
                  <Cluster gap="sm" align="center" wrap={false}>
                    {ICON_PREVIEW_NAMES.map((name) => <Icon key={name} name={name} />)}
                  </Cluster>
                </Cluster>
              </PreviewIcons>

              <Cluster gap="xs" align="center" wrap>
                <Text variant="caption">Preview sounds</Text>
                {(['commit', 'toggle', 'undo'] as const).map((cue) => (
                  <Button
                    key={cue}
                    aria-label={`Play ${cue} sound`}
                    size="xs"
                    variant="outline"
                    onAction={() => {
                      playInteractionSound(interactionSoundFor(effectiveSoundPack ?? undefined, cue), {
                        volume: sound.volume ?? DEFAULT_SOUND_VOLUME,
                        respectReducedMotion: false,
                      })
                    }}
                  >
                    <Icon name="volume" />
                    {cue.charAt(0).toUpperCase() + cue.slice(1)}
                  </Button>
                ))}
              </Cluster>
            </Cluster>
          </Column>
        </TabsContent>
      </Tabs>

      {dock && (
        <>
          <Separator />
          <Cluster justify="between" align="center" gap="sm">
            <Text variant="caption">
              {isStageCustomized ? 'Custom overrides active' : 'Theme defaults'}
            </Text>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Reset ${def.label}`}
              aria-disabled={!isStageCustomized}
              className="aria-disabled:opacity-50"
              onAction={isStageCustomized ? onResetStageLook : undefined}
            >
              <Icon name="refresh" />
              Reset
            </Button>
          </Cluster>
        </>
      )}
    </Card>
  )
}
