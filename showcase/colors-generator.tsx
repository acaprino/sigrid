// Pick a palette, compare it in light and dark, then try it in a theme or inspect a colour in OKLCH.
import * as React from 'react'
import {
  BASE_THEME,
  COLOR_HARMONIES,
  COLORS,
  COLOR_NAMES,
  CANONICAL_TINT_SHADES,
  DEFAULT_COLOR_HARMONY,
  THEME_PRESETS,
  TONE_PRESETS,
  apca,
  colorPalette,
  contrast,
  fit,
  fromHex,
  hoverOf,
  isAccentColor,
  isColorHarmony,
  isPalettePresetId,
  isPaletteRole,
  isThemePresetId,
  isTintShade,
  normalizeTint,
  presetTone,
  solveFill,
  spotOf,
  themeVariables,
  tintAttrs,
  toHex,
  tokensFor,
  tonePresetOf,
  toneValues,
  type CanonicalTintShade,
  type ColorHarmony,
  type ComponentTint,
  type Oklch,
  type ThemeDef,
  type ThemePresetId,
  type ThemeScheme,
  type ThemeTone,
  type ThemeRegionTints,
  type TonePreset,
} from '../src/index'
import {
  Badge,
  Button,
  Checkbox,
  Cluster,
  ColorPicker,
  Column,
  Heading,
  Icon,
  Input,
  Progress,
  Select,
  Slider,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type SelectOption,
} from '../src/primitives'
import { CopyButton, Dialog, Disclosure, FieldGroup, FieldRow } from '../src/components'
import { ThemeGallery, type ThemeGalleryProps } from '../src/assemblies'
import {
  DEFAULT_SHOWCASE_PALETTE,
  DEFAULT_SHOWCASE_SEED,
  DEFAULT_SHOWCASE_SHAPE,
  PALETTE_PRESETS,
  PRESET_META,
  YOURS,
  formatTintLiteral,
  lookConfigSnippet,
  paletteById,
  tintsEqual,
  type PaletteId,
  type Spot,
} from './look-state'
import { Section, Step } from './parts'
import type { PalettePick } from './theme-address'
import { SurfaceMaterial } from './surface-material'

/* ———— OKLCH 12-step scale (mirrors src/hues.ts for any arbitrary #rrggbb hex) ———— */

const LADDER: Readonly<Record<ThemeScheme, readonly number[]>> = {
  light: [0.988, 0.955, 0.94, 0.915, 0.895, 0.87, 0.78, 0.63],
  dark: [0.205, 0.235, 0.27, 0.29, 0.31, 0.33, 0.4, 0.53],
}
const CURVE = [0.05, 0.12, 0.2, 0.3, 0.38, 0.46, 0.6, 0.8] as const
const GRAY_CURVE = [0.5, 0.8, 1, 1, 1, 1, 1, 1] as const
const VIVID_DEPTH: Readonly<Record<ThemeScheme, number>> = { light: -0.02, dark: 0.015 }
const CONTRAST_MARGIN = 0.03
// design-check-ignore-next-line color-value: WCAG white reference for OKLCH contrast calculation
const WHITE = '#ffffff'
// design-check-ignore-next-line color-value: WCAG black reference for OKLCH contrast calculation
const BLACK = '#000000'

const mostChroma = (L: number, h: number) => fit({ L, C: 0.4, h }).C

function withinGamut(C: number, L: number, h: number): number {
  const max = mostChroma(L, h)
  return max > 0 ? max * (1 - Math.exp(-C / max)) : 0
}

function apartFrom(start: Oklch, grounds: readonly string[], min: number, scheme: ThemeScheme): string {
  const dir = scheme === 'light' ? -1 : 1
  const ok = (hex: string) => grounds.every((bg) => contrast(hex, bg) >= min + CONTRAST_MARGIN)
  let c = fit(start)
  while (!ok(toHex(c)) && c.L > 0 && c.L < 1) c = fit({ ...start, L: c.L + dir * 0.004 })
  return toHex(c)
}

export type SeedScale = {
  readonly steps: readonly string[]
  readonly on: string
  readonly baseIndex: number
  readonly neutral: boolean
}

function seedScale(hex: string, tone: ThemeTone | null, scheme: ThemeScheme): SeedScale {
  const safe = isAccentColor(hex) ? hex.toLowerCase() : COLORS[10]
  const tint = fromHex(safe)
  const light = scheme === 'light'
  const neutral = tint.C < 0.015
  const { saturation, grade } = toneValues(tone)

  const grayC = neutral ? 0 : Math.min(Math.max(tint.C * 0.09, 0.005), 0.013)
  const h = neutral ? 0 : tint.h
  const graySteps = LADDER[scheme].map((L, i) => toHex({ L, C: grayC * GRAY_CURVE[i]!, h }))
  const page = [graySteps[0]!, graySteps[1]!]

  let steps: string[]
  let on: string

  if (neutral) {
    const border = apartFrom({ L: LADDER[scheme][7]!, C: 0, h: 0 }, page, 3, scheme)
    const baseSteps = [...graySteps.slice(0, 7), border]
    const fill = solveFill({ L: Math.min(0.9, Math.max(0.2, (light ? 0.55 : 0.6) + grade)), C: 0, h: 0 }, { darkGrounds: light ? undefined : page, hover: true })
    const under = baseSteps.slice(0, 5)
    steps = [
      ...baseSteps,
      toHex(fill.c),
      toHex(hoverOf(fill.c)),
      apartFrom({ L: light ? 0.5 : 0.67, C: 0, h: 0 }, under, 4.5, scheme),
      apartFrom({ L: light ? 0.2 : 0.92, C: 0, h: 0 }, under, 7, scheme),
    ]
    on = fill.on
  } else {
    const peak = tint.C * saturation
    const vividFactor = saturation > 1 ? Math.min(1, (saturation - 1) / 0.55) : 0
    const pale = LADDER[scheme].map((L0, i) => {
      const L = vividFactor > 0 && i >= 2 && i <= 6 ? L0 + VIVID_DEPTH[scheme] * vividFactor : L0
      return { L, C: withinGamut(peak * CURVE[i]!, L, h), h }
    })
    const baseSteps = pale.map(toHex)
    baseSteps[7] = apartFrom(pale[7]!, [baseSteps[0]!, baseSteps[1]!, ...page], 3, scheme)
    const named = { L: Math.min(Math.max(tint.L + grade, 0.35), 0.88), C: peak, h }
    const fill = solveFill(named, { darkGrounds: light ? undefined : page, hover: true })
    const text = light
      ? { L: Math.min(0.75, Math.max(0.25, 0.49 + grade * 0.65)), C: peak, h }
      : { L: Math.min(0.9, Math.max(0.55, 0.78 + grade * 0.65)), C: Math.min(peak * 0.78, saturation >= 1.18 ? 0.16 : 0.125), h }
    const strong = light
      ? { L: 0.36, C: peak * 0.7, h }
      : { L: 0.93, C: Math.min(peak * 0.3, 0.06), h }
    steps = [
      ...baseSteps,
      toHex(fill.c),
      toHex(hoverOf(fill.c)),
      apartFrom(text, [...baseSteps.slice(0, 3), ...page], 4.5, scheme),
      apartFrom(strong, baseSteps.slice(0, 5), 7, scheme),
    ]
    on = fill.on
  }

  // Anchor the elevated swatch to the step closest in perceptual lightness to the input colour;
  // mid-range brand colours stay on Step 9 (solid fill) when within tolerance.
  const step9Dist = Math.abs(fromHex(steps[8]!).L - tint.L)
  let baseIndex = 8
  if (step9Dist > 0.08) {
    let bestDist = Infinity
    for (let i = 0; i < steps.length; i += 1) {
      const dist = Math.abs(fromHex(steps[i]!).L - tint.L)
      if (dist < bestDist) {
        bestDist = dist
        baseIndex = i
      }
    }
  }

  return { steps, on, baseIndex, neutral }
}

function swatchInk(bgHex: string): string {
  return contrast(WHITE, bgHex) >= contrast(BLACK, bgHex) ? WHITE : BLACK
}

function glassOpacityPercent(hex: string | undefined): number | null {
  if (!hex || !/^#[0-9a-f]{8}$/i.test(hex)) return null
  return Math.round((Number.parseInt(hex.slice(7, 9), 16) / 255) * 100)
}

const STEP_ROLES = [
  'App ground',
  'Subtle ground',
  'Surface fill',
  'Selected / hover',
  'Active surface',
  'Subtle border',
  'Element border',
  'Control border (3:1)',
  'Solid fill',
  'Hover fill',
  'Accent ink (4.5:1)',
  'High-contrast ink (7:1)',
] as const

const HARMONY_SHORT: Readonly<Record<ColorHarmony, string>> = {
  monochromatic: 'Mono',
  complementary: 'Comp',
  analogous: 'Analog',
  tetradic: 'Tetrad',
}

const HARMONY_OPTIONS = [
  { value: 'preset', label: 'Preset' },
  ...COLOR_HARMONIES.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) })),
]

const HARMONY_COUNT: Readonly<Record<ColorHarmony, number>> = {
  monochromatic: 1,
  complementary: 2,
  analogous: 3,
  tetradic: 4,
}

const TONE_LABELS: Readonly<Record<TonePreset, string>> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

type PreviewTintTarget = 'sidebar' | 'menu' | 'titleBar' | 'card'

const PREVIEW_TARGET_LABELS: Readonly<Record<PreviewTintTarget, { readonly label: string; readonly tag: string }>> = {
  sidebar: { label: 'Sidebar', tag: 'Sidebar' },
  menu: { label: 'Menu', tag: 'DropdownMenuContent' },
  titleBar: { label: 'Top Bar', tag: 'TitleBar' },
  card: { label: 'Card', tag: 'Card' },
}

const TINT_ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'surface', label: 'Surface', description: 'Theme neutral' },
  { value: 'primary', label: 'Primary', description: 'Brand seed' },
  { value: 'spot', label: 'Spot', description: 'Attention hue' },
  { value: 'harmony-2', label: 'Harmony 2' },
  { value: 'harmony-3', label: 'Harmony 3' },
]

const SHADE_LABELS: Readonly<Record<CanonicalTintShade, string>> = {
  lighter: 'Lighter',
  classic: 'Classic',
  soft: 'Soft',
  darker: 'Darker',
}

const DEFAULT_PREVIEW_TINTS: Readonly<Record<PreviewTintTarget, ComponentTint>> = {
  sidebar: 'classic',
  menu: 'classic',
  titleBar: 'classic',
  card: 'classic',
}

const EXPORT_CSS_KEYS = [
  'paper',
  'paper-2',
  'raised',
  'sidebar-paper',
  'ink',
  'ink-soft',
  'ink-mute',
  'line',
  'primary',
  'primary-foreground',
  'accent',
  'accent-soft',
  'accent-mark',
  'selected',
  'selected-ink',
  'spot',
  'spot-soft',
  'spot-ink',
  'harmony-1',
  'harmony-2',
  'harmony-3',
  'harmony-4',
] as const

const EXPORT_GLASS_KEYS = ['--glass-ground', '--glass-sheet', '--glass-float'] as const

function parseHexInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toLowerCase()}`
  return null
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.setAttribute('aria-hidden', 'true')
    field.className = 'sr-only'
    document.body.append(field)
    field.select()
    const ok = document.execCommand('copy')
    field.remove()
    return ok
  } catch {
    return false
  }
}

type ThemeColorSwatch = {
  readonly key: string
  readonly label: string
  readonly role: string
  readonly hex: string
}

type InspectedColor = {
  readonly hex: string
  readonly label: string
  readonly role: string
}

function GeneratorCodeBlock({
  title,
  code,
  headerEnd,
  animated,
}: {
  title: string
  code: string
  headerEnd?: React.ReactNode
  animated: boolean
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-paper-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <span className="text-xs font-medium text-ink-soft">{title}</span>
        <Cluster gap="xs" wrap>
          {headerEnd}
          <CopyButton size="xs" label="Copy" value={code} showLabel animated={animated} />
        </Cluster>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-5 text-ink">
        <code>{code}</code>
      </pre>
    </div>
  )
}

const STARTER_PALETTES = [DEFAULT_SHOWCASE_PALETTE, 'nitro-orange', 'citrus', 'mulberry'].map(paletteById)

function paletteSwatches(theme: ThemeDef) {
  if (theme.id === YOURS) return [theme.surfaces?.light.accent, theme.spot].filter(isAccentColor)
  const preset = PRESET_META.get(theme.id)
  return preset ? [preset.seed, preset.companion?.hex, preset.spot].filter(isAccentColor) : []
}

function PalettePicker({
  active, onTheme, animated, ...preview
}: Pick<ThemeGalleryProps<ThemeDef>, 'onTheme' | 'scheme' | 'tone' | 'harmony' | 'material'> & {
  active: ThemeDef
  animated: boolean
}) {
  const [choices, setChoices] = React.useState(STARTER_PALETTES)
  const [pending, setPending] = React.useState<ThemeDef | null>(null)
  const browse = React.useRef<HTMLButtonElement>(null)
  const choose = () => {
    if (!pending) return
    if (!choices.includes(pending)) setChoices([...choices.slice(0, -1), pending])
    onTheme(pending)
    setPending(null)
  }

  return (
    <Step
      n={1}
      title="Choose a palette"
      end={
        <Button
          ref={browse}
          size="sm"
          variant="outline"
          aria-haspopup="dialog"
          onAction={() => setPending(paletteById(active.id === YOURS ? DEFAULT_SHOWCASE_PALETTE : active.id))}
        >
          All {PALETTE_PRESETS.length} palettes
        </Button>
      }
    >
      <ThemeGallery
        {...preview}
        label="Choose a curated palette"
        themes={active.id === YOURS ? [...choices.slice(0, -1), active] : choices}
        selected={active.id}
        swatches={paletteSwatches}
        onTheme={(theme) => { if (theme.id !== YOURS) onTheme(theme) }}
      />
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => { if (!open) setPending(null) }}
        restoreFocusTo={browse}
        animated={animated}
        title="All palettes"
        width="xl"
        footer={
          <>
            <Button variant="ghost" onAction={() => setPending(null)}>Cancel</Button>
            <Button onAction={choose}>Use {pending?.label}</Button>
          </>
        }
      >
        <ThemeGallery
          {...preview}
          label="All palettes"
          themes={PALETTE_PRESETS}
          selected={pending?.id ?? null}
          swatches={paletteSwatches}
          onTheme={setPending}
        />
      </Dialog>
    </Step>
  )
}

function SchemePreviewPanel({
  label,
  panelScheme,
  vars,
  harmony,
  glass,
  tints,
  controls,
  animated,
}: {
  label: string
  panelScheme: ThemeScheme
  vars: Record<string, string>
  harmony: ColorHarmony
  glass: boolean
  tints: Readonly<Record<PreviewTintTarget, ComponentTint>>
  controls: boolean
  animated: boolean
}) {
  const [today, setToday] = React.useState(false)
  const [checked, setChecked] = React.useState(true)
  const [enabled, setEnabled] = React.useState(true)
  const [task, setTask] = React.useState('')
  const harmonyDots = Array.from(
    { length: HARMONY_COUNT[harmony] },
    (_, i) => vars[`--color-harmony-${i + 1}`] ?? vars['--color-primary'] ?? COLORS[10],
  )
  const groundPct = glass ? glassOpacityPercent(vars['--glass-ground']) : null
  const total = today ? 4 : 12
  const completed = (today ? 3 : 8) - (checked ? 0 : 1)
  const topBarTint = tintAttrs(tints.titleBar, { surface: 'paper' })
  const sidebarTint = tintAttrs(tints.sidebar, { surface: 'sidebar' })
  const cardTint = tintAttrs(tints.card, { surface: 'raised' })
  const menuTint = tintAttrs(tints.menu, { surface: 'raised' })
  const cardMaterial = cardTint['data-tint-material']
  const floating = cardMaterial || menuTint['data-tint-material']
  const translucent = floating || topBarTint['data-tint-material'] || sidebarTint['data-tint-material']

  return (
    <div
      data-generator-preview={panelScheme}
      data-scheme={panelScheme}
      data-primary-free=""
      data-surface-free=""
      style={vars as React.CSSProperties}
      className="@container/panel relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-paper-2 text-ink"
    >
      {/* Broad, crisp shapes make diffusion visible even with window glass switched off. */}
      {glass || translucent ? (
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${translucent ? 'bg-primary' : 'opacity-25'}`}>
          <span className="absolute -start-1/4 -top-1/4 h-full w-3/4 -rotate-45 rounded-full bg-harmony-2" />
          <span className="absolute -end-1/4 -top-1/4 h-3/4 w-2/3 rotate-45 rounded-full bg-spot" />
          <span className="absolute -bottom-1/4 start-1/4 h-3/4 w-full -rotate-45 rounded-full bg-ink" />
          {floating ? <span className="absolute -bottom-1/4 start-1/2 h-3/4 w-1/4 rotate-45 rounded-full bg-spot" /> : null}
        </div>
      ) : null}

      <div
        {...topBarTint}
        className={`relative z-10 flex items-center justify-between gap-2 border-b border-line px-4 py-3 text-ink ${
          glass && topBarTint['data-tint'] !== 'toned' ? 'bg-(--glass-ground,var(--color-paper))' : 'bg-paper'
        }`}
      >
        <Cluster gap="xs" wrap={false}>
          <Icon name={panelScheme === 'dark' ? 'moon' : 'sun'} className="size-3.5 text-ink-mute" />
          <span className="text-sm font-semibold text-ink">{label}</span>
          {glass ? <Text variant="caption">Glass{groundPct ? ` · ${groundPct}%` : ''}</Text> : null}
        </Cluster>
        <span aria-hidden="true" className="inline-flex items-center -space-x-1">
          {harmonyDots.map((hex, i) => (
            <span
              key={i}
              className="size-3 rounded-full bg-(--dot) ring-1 ring-paper"
              style={{ '--dot': hex } as React.CSSProperties}
            />
          ))}
        </span>
      </div>

      <div className="relative z-10 grid min-w-0 flex-1 grid-cols-[3rem_minmax(0,1fr)] @min-[19rem]/panel:grid-cols-[3.5rem_minmax(0,1fr)]">
        <div
          {...sidebarTint}
          className={`flex flex-col items-center gap-2 border-e border-line py-3 text-sidebar-ink ${
            glass && sidebarTint['data-tint'] !== 'toned' ? 'bg-(--glass-ground,var(--color-sidebar-paper))' : 'bg-sidebar-paper'
          }`}
        >
          {(['inbox', 'date'] as const).map((icon) => (
            <Button
              key={icon}
              variant="ghost"
              size="icon-sm"
              title={icon === 'date' ? 'Today' : 'Inbox'}
              aria-label={`${label} preview ${icon === 'date' ? 'today' : 'inbox'}`}
              aria-pressed={today === (icon === 'date')}
              onAction={() => setToday(icon === 'date')}
            >
              <Icon name={icon} />
            </Button>
          ))}
        </div>
        <div className={`grid min-w-0 items-center gap-3 p-3 @min-[19rem]/panel:p-4 @min-[26rem]/panel:grid-cols-2 ${floating ? 'bg-transparent' : glass ? 'bg-(--glass-sheet,var(--color-paper))' : 'bg-paper'}`}>
          <div
            {...cardTint}
            className={`flex min-w-0 flex-col gap-3 rounded-lg p-3 text-ink shadow-xs @min-[19rem]/panel:p-4 ${
              cardTint['data-tint'] === 'toned'
                ? 'bg-paper'
                : glass
                  ? 'bg-(--glass-float,var(--color-raised))'
                  : 'bg-raised'
            }`}
          >
            <Cluster justify="between" gap="xs" wrap>
              <span className="text-sm font-semibold">{today ? 'Today' : 'Release plan'}</span>
              <Badge color="spot">{enabled ? 'Live' : 'Paused'}</Badge>
            </Cluster>
            <Column gap="sm">
              <Cluster gap="xs" align="end">
                <span className="type-title tabular-nums">{completed}</span>
                <span className="text-xs text-ink-soft">of {total} tasks done</span>
              </Cluster>
              <Progress aria-label={`${label} progress`} value={100 * completed / total} />
            </Column>
            {controls ? (
              <>
                <Input aria-label={`${label} sample input`} placeholder="Task name" value={task} onChange={(e) => setTask(e.target.value)} />
                <Cluster gap="md" wrap>
                  <Checkbox label="Done" checked={checked} onCheckedChange={(c) => setChecked(c === true)} animated={animated} />
                  <Switch color="harmony-2" checked={enabled} onCheckedChange={setEnabled} animated={animated}>Live</Switch>
                </Cluster>
              </>
            ) : null}
          </div>

          <div
            {...menuTint}
            data-sample="preview-menu-surface"
            className={`flex flex-col gap-0.5 rounded-lg p-2 text-popover-foreground shadow-sm ${
              glass && menuTint['data-tint'] !== 'toned' ? 'bg-(--glass-float,var(--color-popover))' : 'bg-popover'
            }`}
          >
            <span className="flex items-center justify-between gap-2 rounded-md bg-selected px-2 py-2 text-xs font-medium text-selected-ink">
              <span className="inline-flex items-center gap-2"><Icon name="layers" />In progress</span>
              <span className="font-numeric tabular-nums">{total - completed}</span>
            </span>
            <span className="flex items-center justify-between gap-2 px-2 py-2 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-2"><Icon name="check" />Completed</span>
              <span className="font-numeric tabular-nums">{completed}</span>
            </span>
          </div>
          {controls ? (
            <div className="col-span-full grid grid-cols-2 gap-2">
              <Button size="sm" title="Primary" onAction={() => setChecked(!checked)}>{checked ? 'Reopen' : 'Complete'}</Button>
              <Button size="sm" title="Outline" variant="outline" onAction={() => setEnabled(!enabled)}>{enabled ? 'Pause' : 'Resume'}</Button>
              <Button size="sm" title="Secondary" variant="secondary" onAction={() => setToday(!today)}>{today ? 'Inbox' : 'Today'}</Button>
              <Button size="sm" title="Ghost" variant="ghost" onAction={() => {
                setTask('')
                setToday(false)
                setChecked(true)
                setEnabled(true)
              }}>Reset</Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function SurfaceSettings({ previewTints, setPreviewTints, anyTintCustomized, glass, onGlass, animated }: {
  previewTints: typeof DEFAULT_PREVIEW_TINTS
  setPreviewTints: React.Dispatch<React.SetStateAction<typeof DEFAULT_PREVIEW_TINTS>>
  anyTintCustomized: boolean
  glass: boolean
  onGlass: (value: boolean) => void
  animated: boolean
}) {
  const [tintTarget, setTintTarget] = React.useState<PreviewTintTarget>('card')
  const activeTargetTint = previewTints[tintTarget]
  const resolvedTargetTint = normalizeTint(activeTargetTint) ?? normalizeTint('classic')!
  const updateTargetTint = (next: ComponentTint) => {
    setPreviewTints((prev) => ({ ...prev, [tintTarget]: next }))
  }
  const targetSnippet = React.useMemo(() => {
    const tag = PREVIEW_TARGET_LABELS[tintTarget].tag
    const lit = formatTintLiteral(activeTargetTint)
    if (lit === `'classic'`) return `<${tag} />`
    return lit.startsWith("'") ? `<${tag} tint=${lit.replace(/'/g, '"')} />` : `<${tag} tint={${lit}} />`
  }, [tintTarget, activeTargetTint])
  return (
    <Column gap="md">
      <Switch checked={glass} onCheckedChange={onGlass} animated={animated}>Window glass</Switch>
      <Column gap="xs">
        <Text variant="note">Component</Text>
        <ToggleGroup
          fill
          aria-label="Preview component to tint"
          value={tintTarget}
          onValueChange={(next) => {
            if (next === 'sidebar' || next === 'menu' || next === 'titleBar' || next === 'card') {
              setTintTarget(next)
            }
          }}
          animated={animated}
        >
          {(Object.keys(PREVIEW_TARGET_LABELS) as PreviewTintTarget[]).map((target) => (
            <ToggleGroupItem key={target} value={target} className="whitespace-nowrap">
              {PREVIEW_TARGET_LABELS[target].label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Column>
      <Column gap="xs">
        <Text variant="note">Material</Text>
        <SurfaceMaterial fill tint={resolvedTargetTint} onChange={updateTargetTint} animated={animated} />
      </Column>
      <FieldGroup variant="quiet" aria-label="Component colour">
        <FieldRow label="Colour">
          <Select
            size="sm"
            aria-label="Component palette role"
            options={TINT_ROLE_OPTIONS}
            value={resolvedTargetTint.role}
            animated={animated}
            onValueChange={(next) => {
              if (isPaletteRole(next)) {
                updateTargetTint({ ...resolvedTargetTint, role: next })
              }
            }}
          />
        </FieldRow>
        <FieldRow label="Shade" layout="stack">
          <ToggleGroup
            fill
            aria-label="Component tonal preset"
            value={resolvedTargetTint.shade}
            onValueChange={(next) => {
              if (isTintShade(next)) {
                const { role, material } = resolvedTargetTint
                updateTargetTint({ role: role === 'surface' && next === 'soft' ? 'primary' : role, shade: next, material })
              }
            }}
            animated={animated}
          >
            {CANONICAL_TINT_SHADES.map((shade) => (
              <ToggleGroupItem key={shade} value={shade} className="whitespace-nowrap">
                {SHADE_LABELS[shade]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FieldRow>
      </FieldGroup>
      <Column gap="xs">
        <Cluster justify="between" align="center">
          <span className="text-xs font-medium text-ink-soft">
            {`${PREVIEW_TARGET_LABELS[tintTarget].label} lightness`}
          </span>
          <span className="font-numeric text-xs text-ink-mute tabular-nums">
            {resolvedTargetTint.grade > 0 ? `+${resolvedTargetTint.grade}%` : `${resolvedTargetTint.grade}%`}
          </span>
        </Cluster>
        <Slider
          aria-label="Component gradation"
          min={-100}
          max={100}
          step={5}
          value={resolvedTargetTint.grade}
          onValueChange={(nextGrade) =>
            updateTargetTint({ ...resolvedTargetTint, grade: nextGrade })
          }
        />
      </Column>

      <Column gap="xs">
        <Cluster justify="between" align="center">
          <span className="text-xs font-medium text-ink-soft">
            {`${PREVIEW_TARGET_LABELS[tintTarget].label} saturation`}
          </span>
          <span className="font-numeric text-xs text-ink-mute tabular-nums">
            {`${resolvedTargetTint.saturation}%`}
          </span>
        </Cluster>
        <Slider
          aria-label="Component saturation"
          min={0}
          max={200}
          step={5}
          value={resolvedTargetTint.saturation}
          onValueChange={(nextSat) =>
            updateTargetTint({
              ...resolvedTargetTint,
              role: resolvedTargetTint.role === 'surface' && nextSat > 100 ? 'primary' : resolvedTargetTint.role,
              saturation: nextSat,
            })
          }
        />
      </Column>
      <Cluster justify="between" gap="xs" wrap>
        <code className="min-w-0 wrap-anywhere rounded-sm bg-paper-2 px-2 py-1 font-mono text-2xs text-ink">{targetSnippet}</code>
        {anyTintCustomized ? (
          <Button size="xs" variant="ghost" onAction={() => setPreviewTints(DEFAULT_PREVIEW_TINTS)}>
            <Icon name="refresh" />
            Reset tints
          </Button>
        ) : null}
      </Cluster>
    </Column>
  )
}

export type ThemesAndColorsProps = {
  scheme: ThemeScheme
  animated: boolean
  shareUrl: string
  initialTab?: 'themes' | 'generator'
  onTryOnTheme?: (targetTheme: ThemePresetId, pick: PalettePick) => void
}

export function ThemesAndColors({
  scheme,
  animated,
  initialTab = 'themes',
  onTryOnTheme,
}: ThemesAndColorsProps) {
  const [palette, onPalette] = React.useState<PaletteId>(DEFAULT_SHOWCASE_PALETTE)
  const [color, onColor] = React.useState<string>(DEFAULT_SHOWCASE_SEED)
  const [harmony, onHarmony] = React.useState<ColorHarmony>(DEFAULT_COLOR_HARMONY)
  const [customSpot, onSpot] = React.useState<Spot>(undefined)
  const [tone, onTone] = React.useState<ThemeTone | null>(presetTone('balanced'))
  const [glass, onGlass] = React.useState<boolean>(false)
  const [targetTheme, setTargetTheme] = React.useState<ThemePresetId>('neotokyo')
  const [controls, setControls] = React.useState(false)
  const [previewTints, setPreviewTints] = React.useState<Readonly<Record<PreviewTintTarget, ComponentTint>>>(DEFAULT_PREVIEW_TINTS)

  const [tab, setTab] = React.useState<'themes' | 'generator'>(() => {
    const param = new URLSearchParams(location.search).get('tab')
    return param === 'generator' || param === 'themes' ? param : initialTab
  })
  const tabPrefix = React.useId()
  const tabId = (value: string) => `${tabPrefix}-${value}`
  const goToTab = (next: 'themes' | 'generator') => {
    setTab(next)
    document.getElementById(tabId(next))?.focus()
  }

  // 'preset' lets each ThemeGallery tile preview its own curated harmony; picking a harmony previews all tiles in it.
  const [harmonyMode, setHarmonyMode] = React.useState<'preset' | ColorHarmony>('preset')

  const yours = palette === YOURS
  const presetMeta = !yours ? PRESET_META.get(palette) : undefined
  const spot = yours ? customSpot : presetMeta?.spot
  const material = glass ? 'glass' : 'solid'
  const effectiveTone = tone

  const activeDef = React.useMemo<ThemeDef>(() => {
    const base = yours
      ? colorPalette({
          id: YOURS,
          label: 'Your colours',
          color,
          harmony,
          spot,
          material,
        })
      : paletteById(palette)
    return { ...base, material }
  }, [yours, color, harmony, spot, material, palette])

  const seedHex = React.useMemo(
    () =>
      yours
        ? color
        : (presetMeta?.seed ?? themeVariables({ theme: activeDef, scheme: 'light', tone: effectiveTone })['--color-primary'] ?? DEFAULT_SHOWCASE_SEED),
    [yours, color, presetMeta, activeDef, effectiveTone],
  )
  const effectiveGround: string | null = presetMeta?.ground ?? null
  const toneName = tonePresetOf(effectiveTone)
  // Stage just the overrides so the theme keeps its own defaults for untouched components.
  const changedTints: Partial<ThemeRegionTints> = Object.fromEntries(
    Object.entries(previewTints).filter(([target, tint]) => !tintsEqual(tint, DEFAULT_PREVIEW_TINTS[target as PreviewTintTarget])),
  )
  const anyTintCustomized = Object.keys(changedTints).length > 0

  // Inspected colour in Tab 2 ("Color generator"): null follows the active theme's primary seed.
  const [inspected, setInspected] = React.useState<InspectedColor | null>(null)
  const analyzedHex = inspected?.hex ?? seedHex
  const analyzedLabel = inspected?.label ?? (yours ? 'Primary seed' : `${activeDef.label} · Primary`)
  const analyzedRole = inspected?.role ?? 'Primary seed'

  // Draft text for the hex input so partial typing never flickers or rejects mid-edit.
  const [hexDraft, setHexDraft] = React.useState(analyzedHex.toUpperCase())
  const [lastSyncedHex, setLastSyncedHex] = React.useState(analyzedHex)
  if (analyzedHex !== lastSyncedHex) {
    setLastSyncedHex(analyzedHex)
    setHexDraft(analyzedHex.toUpperCase())
  }

  const [showInfo, setShowInfo] = React.useState(true)
  const [scaleScheme, setScaleScheme] = React.useState<ThemeScheme>(scheme)
  const [lastPageScheme, setLastPageScheme] = React.useState<ThemeScheme>(scheme)
  if (scheme !== lastPageScheme) {
    setLastPageScheme(scheme)
    setScaleScheme(scheme)
  }

  const [exportTab, setExportTab] = React.useState<'array' | 'css'>('array')
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [liveStatus, setLiveStatus] = React.useState('')
  const copyTimer = React.useRef<number | null>(null)
  React.useEffect(() => () => {
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
  }, [])

  const announceCopy = React.useCallback((key: string, hex: string, label: string) => {
    void copyText(hex).then((ok) => {
      if (!ok) {
        setLiveStatus(`Could not copy ${hex} (${label})`)
        return
      }
      setCopiedKey(key)
      setLiveStatus(`Copied ${hex} (${label})`)
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => {
        setCopiedKey(null)
        copyTimer.current = null
      }, 1600)
    })
  }, [])

  // Forking any palette seed or spot cleanly transitions into "Your colours" (surfaces stay owned strictly by the active theme/preset).
  const forkToCustom = React.useCallback(
    (patch: { color?: string; harmony?: ColorHarmony; spot?: Spot }) => {
      if (!yours || patch.color !== undefined) onColor(patch.color ?? seedHex)
      if (patch.harmony !== undefined) onHarmony(patch.harmony)
      onSpot('spot' in patch ? patch.spot : spot)
      onPalette(YOURS)
    },
    [yours, seedHex, spot, onColor, onHarmony, onSpot, onPalette],
  )

  const selectPreset = React.useCallback(
    (next: ThemeDef) => {
      onPalette(next.id)
      onSpot(undefined)
      if (harmonyMode === 'preset') {
        onHarmony(PRESET_META.get(next.id)?.harmony ?? DEFAULT_COLOR_HARMONY)
      }
      setInspected(null)
    },
    [harmonyMode, onPalette, onSpot, onHarmony],
  )

  const handleHarmonyToggle = React.useCallback(
    (next: string) => {
      if (next === 'preset') {
        setHarmonyMode('preset')
        onHarmony(presetMeta?.harmony ?? DEFAULT_COLOR_HARMONY)
        return
      }
      if (isColorHarmony(next)) {
        setHarmonyMode(next)
        onHarmony(next)
      }
    },
    [presetMeta, onHarmony],
  )

  const openInAnalyzer = (swatch: ThemeColorSwatch) => {
    setInspected(swatch)
    goToTab('generator')
    setLiveStatus(`Analyzing ${swatch.label} (${swatch.hex.toUpperCase()})`)
  }

  const handleHexChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    setHexDraft(raw)
    const parsed = parseHexInput(raw)
    if (parsed) {
      const named = COLOR_NAMES[parsed as (typeof COLORS)[number]]
      setInspected({ hex: parsed, label: named ?? 'Custom colour', role: 'Custom hex' })
    }
  }

  const handleHexBlur = () => {
    const parsed = parseHexInput(hexDraft)
    if (parsed) {
      setHexDraft(parsed.toUpperCase())
      if (parsed !== analyzedHex) {
        const named = COLOR_NAMES[parsed as (typeof COLORS)[number]]
        setInspected({ hex: parsed, label: named ?? 'Custom colour', role: 'Custom hex' })
      }
    } else {
      setHexDraft(analyzedHex.toUpperCase())
    }
  }

  // Resolved tokens & CSS vars for the active palette in both Light and Dark.
  const lightVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'light', tone: effectiveTone, harmony }),
    [activeDef, effectiveTone, harmony],
  )
  const darkVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'dark', tone: effectiveTone, harmony }),
    [activeDef, effectiveTone, harmony],
  )
  const currentVars = scheme === 'dark' ? darkVars : lightVars

  // Every distinct colour composing the active palette — each clickable to inspect in Tab 2.
  const themeSwatches = React.useMemo<readonly ThemeColorSwatch[]>(() => {
    const seen = new Set<string>()
    const out: ThemeColorSwatch[] = []
    const push = (key: string, label: string, role: string, hex: string | undefined) => {
      if (!hex || !isAccentColor(hex)) return
      const low = hex.toLowerCase()
      if (seen.has(low)) return
      seen.add(low)
      out.push({ key, label, role, hex: low })
    }

    const companionIsGround = Boolean(
      presetMeta?.companion && presetMeta.ground && presetMeta.companion.hex.toLowerCase() === presetMeta.ground.toLowerCase(),
    )
    push('seed', presetMeta?.label ?? activeDef.label, 'Palette seed', seedHex)
    if (presetMeta?.companion) {
      push('companion', presetMeta.companion.label, companionIsGround ? 'Paired ground' : 'Paired base', presetMeta.companion.hex)
    }
    if (isAccentColor(spot)) push('source-spot', 'Spot', yours ? 'Custom spot' : 'Palette spot', spot)
    push('primary', 'Primary', 'Button fill', currentVars['--color-primary'])
    if (spot !== null) {
      const fixed = isAccentColor(spot)
      push('spot', fixed ? 'Spot fill' : 'Spot', fixed ? 'Adjusted fill' : `Spot · ${HARMONY_SHORT[harmony]}`, currentVars['--color-spot'])
    }
    const count = HARMONY_COUNT[harmony]
    for (let i = 2; i <= count; i += 1) {
      push(`harmony-${i}`, `Harmony ${i}`, `${HARMONY_SHORT[harmony]} slot ${i}`, currentVars[`--color-harmony-${i}`])
    }
    if (!companionIsGround) {
      push('paper', 'Surface', effectiveGround ? 'Tinted ground' : 'Neutral ground', currentVars['--color-paper'])
    }
    return out.slice(0, 6)
  }, [currentVars, presetMeta, spot, harmony, effectiveGround, activeDef.label, seedHex, yours])

  const harmonyDots = React.useMemo(() => {
    const map = {} as Record<ColorHarmony, readonly string[]>
    for (const mode of COLOR_HARMONIES) {
      const vars = themeVariables({
        theme: activeDef,
        scheme,
        tone: effectiveTone,
        harmony: mode,
      })
      map[mode] = Array.from({ length: HARMONY_COUNT[mode] }, (_, i) => vars[`--color-harmony-${i + 1}`] ?? seedHex)
    }
    return map
  }, [activeDef, scheme, effectiveTone, seedHex])

  // Tab 2: 12-step OKLCH scale + semantic roles computed for the currently analyzed colour.
  const scale = React.useMemo(() => seedScale(analyzedHex, effectiveTone, scaleScheme), [analyzedHex, effectiveTone, scaleScheme])
  const isCurrentSeed = analyzedHex.toLowerCase() === seedHex.toLowerCase()
  const primaryFill = isCurrentSeed ? activeDef.primaryFill : undefined
  const analyzedThemeDef = React.useMemo(
    () => colorPalette({ id: 'analyze', label: analyzedLabel, color: analyzedHex, primaryFill, harmony, spot, ground: effectiveGround ?? undefined, material }),
    [analyzedLabel, analyzedHex, primaryFill, harmony, spot, effectiveGround, material],
  )
  const analyzedTokens = React.useMemo(
    () => tokensFor(analyzedThemeDef, scaleScheme, effectiveTone),
    [analyzedThemeDef, scaleScheme, effectiveTone],
  )

  const semanticCards = React.useMemo(() => {
    const c = analyzedTokens.colors
    return [
      {
        key: 'primary',
        label: 'Primary',
        bg: c['primary']!,
        fg: c['primary-foreground']!,
        hex: c['primary']!,
        ratio: contrast(c['primary-foreground']!, c['primary']!),
        extra: `Lc ${Math.round(apca(c['primary-foreground']!, c['primary']!))}`,
      },
      {
        key: 'selected',
        label: 'Selected',
        bg: c['selected']!,
        fg: c['selected-ink']!,
        hex: c['selected']!,
        ratio: contrast(c['selected-ink']!, c['selected']!),
      },
      {
        key: 'spot',
        label: 'Spot',
        bg: c['spot-soft']!,
        fg: c['spot-ink']!,
        dot: c['spot']!,
        hex: c['spot']!,
        ratio: contrast(c['spot-ink']!, c['spot-soft']!),
      },
      {
        key: 'accent',
        label: 'Accent ink',
        bg: c['paper']!,
        fg: c['accent']!,
        hex: c['accent']!,
        ratio: contrast(c['accent']!, c['paper']!),
        bordered: true,
      },
    ]
  }, [analyzedTokens])

  const targetThemeOptions = React.useMemo<readonly SelectOption[]>(
    () => THEME_PRESETS.map((t) => ({ value: t.id, label: t.label })),
    [],
  )

  const setupCode = React.useMemo(() => {
    if (!yours && palette === BASE_THEME.id && harmony === DEFAULT_COLOR_HARMONY && tone === null && glass) {
      return [
        `import { BASE_THEME, applyTheme } from '@acaprino/sigrid'`,
        ``,
        `applyTheme(document.documentElement, { theme: BASE_THEME, scheme: 'light' })`,
      ].join('\n')
    }
    return lookConfigSnippet({
      palette,
      color: seedHex,
      harmony,
      spot: customSpot,
      tone,
      shape: DEFAULT_SHOWCASE_SHAPE,
      density: 'normal',
      glass,
    })
  }, [yours, palette, seedHex, harmony, customSpot, tone, glass])

  const scaleArrayCode = React.useMemo(() => JSON.stringify(scale.steps, null, 2), [scale.steps])

  const cssTokensCode = React.useMemo(() => {
    const block = (selector: string, vars: Record<string, string>) => {
      const colorLines = EXPORT_CSS_KEYS.filter((key) => vars[`--color-${key}`]).map(
        (key) => `  --color-${key}: ${vars[`--color-${key}`]};`,
      )
      const glassLines = glass
        ? EXPORT_GLASS_KEYS.filter((key) => vars[key]).map((key) => `  ${key}: ${vars[key]};`)
        : []
      return [`${selector} {`, ...colorLines, ...glassLines, `}`]
    }
    return [...block(':root', lightVars), '', ...block('[data-scheme="dark"]', darkVars)].join('\n')
  }, [lightVars, darkVars, glass])

  const autoSpot = React.useMemo(() => spotOf({ color: seedHex, harmony }), [seedHex, harmony])
  const ownSpot = isAccentColor(spot)
  const spotMode = spot === null ? 'none' : ownSpot ? 'custom' : 'auto'
  const galleryHarmony: ColorHarmony | null = harmonyMode === 'preset' ? null : harmonyMode
  const activeTitle = yours ? `Your colours (${seedHex.toUpperCase()})` : activeDef.label
  const swatches = (analyzing: boolean) => (
    <div className={`grid min-w-0 grid-cols-2 gap-2 ${themeSwatches.length === 4 ? '@min-[40rem]:grid-cols-4' : '@min-[32rem]:grid-cols-3'}`}>
      {themeSwatches.map((sw) => (
        <Button
          key={sw.key}
          variant="outline"
          aria-label={`Analyze ${sw.label} (${sw.role}): ${sw.hex}`}
          title={`${sw.label} · ${sw.role}`}
          aria-pressed={analyzing ? sw.hex === analyzedHex.toLowerCase() : undefined}
          onAction={() => analyzing ? setInspected(sw) : openInAnalyzer(sw)}
          className="h-auto min-w-0 justify-start gap-3 px-3 py-2 text-start"
        >
          <span
            aria-hidden="true"
            style={{ '--sw-bg': sw.hex } as React.CSSProperties}
            className="size-8 shrink-0 rounded-md bg-(--sw-bg) outline-1 -outline-offset-1 outline-(--image-outline)"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{sw.key === 'seed' ? 'Seed' : sw.label}</span>
            <span className="font-mono text-2xs uppercase text-ink-mute">{sw.hex}</span>
          </span>
          {!analyzing ? <Icon name="moveRight" className="ms-auto size-3.5 text-ink-mute rtl:rotate-180" /> : null}
        </Button>
      ))}
    </div>
  )

  return (
    <Section id="themes-colors" title={tab === 'themes' ? 'Build a palette' : 'Generate an OKLCH scale'} unframed>
      <Tabs
        value={tab}
        ids={{ trigger: tabId }}
        onValueChange={setTab}
        animated={animated}
        className="gap-6"
      >
        <span className="sr-only" aria-live="polite">{liveStatus}</span>
        <TabsList aria-label="Palettes and Color generator views">
          <TabsTrigger value="themes"><Icon name="appearance" />Palettes</TabsTrigger>
          <TabsTrigger value="generator"><Icon name="colors" />Color generator</TabsTrigger>
        </TabsList>

        <TabsContent value="themes">
          <div className="grid min-w-0 items-start gap-6 @2xl/showcase:grid-cols-[clamp(20rem,38%,24rem)_minmax(0,1fr)] @5xl/showcase:gap-8">
            <Column gap="2xl">
              <PalettePicker
                active={activeDef}
                scheme={scheme}
                tone={tone}
                harmony={galleryHarmony}
                material={material}
                onTheme={selectPreset}
                animated={animated}
              />

              <Step n={2} title="Fine-tune" hint="(optional)">
                <FieldGroup variant="quiet" aria-label="Palette settings">
                  <Disclosure label="Harmony, tone and spot" animated={animated}>
                    <FieldGroup variant="quiet" aria-label="Colours">
                      <FieldRow label="Harmony">
                        <Select
                          aria-label="Preview harmony across presets"
                          value={harmonyMode}
                          options={HARMONY_OPTIONS}
                          onValueChange={handleHarmonyToggle}
                          animated={animated}
                          renderMark={({ value }) => (
                            <span aria-hidden="true" className="inline-flex shrink-0 -space-x-1">
                              {harmonyDots[isColorHarmony(value) ? value : presetMeta?.harmony ?? DEFAULT_COLOR_HARMONY].map((hex, i) => (
                                <span key={i} className="size-2.5 rounded-full ring-1 ring-raised" style={{ backgroundColor: hex }} />
                              ))}
                            </span>
                          )}
                        />
                      </FieldRow>
                      <FieldRow label="Tone">
                        <ToggleGroup<TonePreset>
                          aria-label="Vividness tone"
                          value={toneName}
                          onValueChange={(next) => onTone(presetTone(next))}
                          animated={animated}
                        >
                          {TONE_PRESETS.map((preset) => (
                            <ToggleGroupItem key={preset} value={preset}>{TONE_LABELS[preset]}</ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </FieldRow>
                      <FieldRow
                        label="Spot colour"
                        end={
                          <ColorPicker
                            aria-label="Custom spot colour"
                            size="sm"
                            value={ownSpot ? spot : (autoSpot ?? seedHex)}
                            swatches={COLORS}
                            triggerLabel={ownSpot ? undefined : 'Custom'}
                            animated={animated}
                            onValueChange={(hex) => forkToCustom({ spot: hex })}
                          />
                        }
                      >
                        <ToggleGroup
                          aria-label="Spot colour mode"
                          value={spotMode === 'custom' ? '' : spotMode}
                          onValueChange={(next) => {
                            if (next === 'auto') forkToCustom({ spot: undefined })
                            else if (next === 'none') forkToCustom({ spot: null })
                          }}
                          animated={animated}
                        >
                          <ToggleGroupItem value="auto" className="whitespace-nowrap">Auto</ToggleGroupItem>
                          <ToggleGroupItem value="none" className="whitespace-nowrap">None</ToggleGroupItem>
                        </ToggleGroup>
                      </FieldRow>
                    </FieldGroup>
                  </Disclosure>
                  <Disclosure label="Surfaces and glass" animated={animated}>
                    <SurfaceSettings
                      glass={glass}
                      onGlass={onGlass}
                      previewTints={previewTints}
                      setPreviewTints={setPreviewTints}
                      anyTintCustomized={anyTintCustomized}
                      animated={animated}
                    />
                  </Disclosure>
                </FieldGroup>
              </Step>

              <Step n={3} title="Use this palette">
                {onTryOnTheme ? (
                  <div className="grid grid-cols-1 gap-2 @xs/showcase:grid-cols-[minmax(0,1fr)_minmax(10.5rem,1fr)]">
                    <Select
                      aria-label="Target theme for palette preview"
                      options={targetThemeOptions}
                      value={targetTheme}
                      animated={animated}
                      onValueChange={(next) => {
                        if (isThemePresetId(next)) setTargetTheme(next)
                      }}
                    />
                    <Button
                      onAction={() => {
                        if (!yours && isPalettePresetId(palette)) {
                          onTryOnTheme(targetTheme, {
                            palette,
                            harmony: harmonyMode === 'preset' ? undefined : harmony,
                            tone: effectiveTone,
                            tints: changedTints,
                          })
                        } else {
                          onTryOnTheme(targetTheme, { color: seedHex, spot, harmony, tone: effectiveTone, tints: changedTints })
                        }
                      }}
                    >
                      {`Try on ${THEME_PRESETS.find((t) => t.id === targetTheme)?.label ?? targetTheme}`}
                      <Icon name="moveRight" className="rtl:rotate-180" />
                    </Button>
                  </div>
                ) : null}
                <Disclosure label="View setup code" animated={animated}>
                  <GeneratorCodeBlock title="src/look.ts" code={setupCode} animated={animated} />
                </Disclosure>
              </Step>
            </Column>

            <div className="@container flex min-w-0 flex-col gap-6 @2xl/showcase:sticky @2xl/showcase:top-4">
              <Column gap="sm">
                <div className="flex min-h-(--control-sm) flex-wrap items-center justify-between gap-2">
                  <Heading level={2} size="small">Preview · {activeTitle}</Heading>
                  <Switch checked={controls} onCheckedChange={setControls} animated={animated}>Sample controls</Switch>
                </div>
                <div className="grid gap-4 @min-[32rem]:grid-cols-2">
                  {(['light', 'dark'] as const).map((mode) => (
                    <SchemePreviewPanel
                      key={mode}
                      label={mode === 'light' ? 'Light' : 'Dark'}
                      panelScheme={mode}
                      vars={mode === 'light' ? lightVars : darkVars}
                      harmony={harmony}
                      glass={glass}
                      tints={previewTints}
                      controls={controls}
                      animated={animated}
                    />
                  ))}
                </div>
              </Column>

              <Column gap="sm">
                <Column gap="xs">
                  <Heading level={2} size="small">Inspect a colour</Heading>
                  <Text variant="note">Choose a swatch to see its OKLCH scale and contrast.</Text>
                </Column>
                {swatches(false)}
              </Column>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="generator">
          <Column gap="2xl">
            <Step n={1} title="Choose a colour">
              <div className="grid min-w-0 items-start gap-6 @2xl/showcase:grid-cols-[clamp(20rem,38%,24rem)_minmax(0,1fr)] @5xl/showcase:gap-8">
                <Column gap="sm">
                  <label htmlFor="colors-generator-hex" className="text-sm text-ink-soft">
                    Hex colour · {analyzedRole}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      id="colors-generator-hex"
                      mono
                      value={hexDraft}
                      onChange={handleHexChange}
                      onBlur={handleHexBlur}
                      spellCheck={false}
                      autoComplete="off"
                      // design-check-ignore-next-line color-value: example hex placeholder for colour analyzer input
                      placeholder="#00857A"
                      className="uppercase tabular-nums"
                    />
                    <ColorPicker
                      triggerLabel="Pick colour"
                      aria-label="Analyzed colour picker"
                      value={analyzedHex}
                      animated={animated}
                      onValueChange={(hex) => {
                        const low = hex.toLowerCase()
                        const named = COLOR_NAMES[low as (typeof COLORS)[number]]
                        setInspected({ hex: low, label: named ?? 'Custom colour', role: 'Picked colour' })
                      }}
                    />
                  </div>
                </Column>
                <div className="@container flex min-w-0 flex-col gap-2">
                  <span className="text-sm text-ink-soft">From {activeTitle}</span>
                  {swatches(true)}
                </div>
              </div>
            </Step>

            <Step
              n={2}
              title="12-step OKLCH scale"
              hint="Click any step to copy its hex code."
              end={
                <Cluster gap="lg" wrap>
                  <Switch checked={showInfo} onCheckedChange={setShowInfo} animated={animated}>Show labels</Switch>
                  <ToggleGroup
                    aria-label="Scale scheme"
                    value={scaleScheme}
                    onValueChange={(next) => {
                      if (next === 'light' || next === 'dark') setScaleScheme(next)
                    }}
                    animated={animated}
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
                </Cluster>
              }
            >
              <div
                role="list"
                aria-label="12-step OKLCH colour scale"
                data-generator-ribbon=""
                className="grid grid-cols-6 py-2 sm:grid-cols-12"
              >
                {scale.steps.map((stepHex, index) => {
                  const stepNumber = index + 1
                  const isBase = index === scale.baseIndex
                  const isCopied = copiedKey === `step-${stepNumber}`
                  const ink = swatchInk(stepHex)
                  const role = STEP_ROLES[index]!
                  const edgeRadius =
                    index === 0
                      ? 'rounded-ss-lg sm:rounded-s-lg'
                      : index === 5
                        ? 'rounded-se-lg sm:rounded-none'
                        : index === 6
                          ? 'rounded-es-lg sm:rounded-none'
                          : index === 11
                            ? 'rounded-ee-lg sm:rounded-e-lg'
                            : ''
                  return (
                    <div key={stepNumber} role="listitem" className="min-w-0">
                      <button
                        type="button"
                        data-step={stepNumber}
                        data-base={isBase ? 'true' : undefined}
                        aria-label={`Copy step ${stepNumber} (${role}): ${stepHex}`}
                        title={`Step ${stepNumber} · ${role} · ${stepHex.toUpperCase()}`}
                        onClick={() => announceCopy(`step-${stepNumber}`, stepHex, `step ${stepNumber}`)}
                        style={{ '--swatch-bg': stepHex, '--swatch-fg': ink } as React.CSSProperties}
                        className={`relative flex min-h-16 w-full cursor-pointer flex-col items-center justify-center gap-0.5 bg-(--swatch-bg) px-1 py-2 text-(--swatch-fg) outline-hidden focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid sm:aspect-square ${
                          animated ? 'transition-transform duration-100' : ''
                        } ${
                          isBase
                            ? 'z-10 rounded-md shadow-md ring-2 ring-paper sm:-translate-y-1 sm:scale-110'
                            : `${edgeRadius} hover:z-10 hover:brightness-95`
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Icon name="check" className="size-4" />
                            <span className="text-2xs font-medium">Copied</span>
                          </>
                        ) : showInfo ? (
                          <>
                            <span className="text-base font-semibold tabular-nums">{stepNumber}</span>
                            <span className="max-w-full truncate font-mono text-2xs font-medium uppercase tabular-nums">
                              {stepHex}
                            </span>
                          </>
                        ) : (
                          <span className="sr-only">Step {stepNumber}: {stepHex}</span>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-y-1 @2xl/showcase:grid @2xl/showcase:grid-cols-[2fr_3fr_3fr_2fr_2fr] @2xl/showcase:text-center">
                <Text variant="note">1–2 Grounds</Text>
                <Text variant="note">3–5 Surfaces</Text>
                <Text variant="note">6–8 Borders</Text>
                <Text variant="note">9–10 Fills</Text>
                <Text variant="note">11–12 Text</Text>
              </div>

              <Disclosure label="Contrast and semantic roles" animated={animated}>
                <Column gap="sm">
                  <Text variant="note">
                    {analyzedTokens.corrected.length > 0
                      ? `Auto-adjusted for contrast: ${analyzedTokens.corrected.join(', ')}`
                      : 'All contrast pairs passed unmodified'}
                  </Text>
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {semanticCards.map((card) => {
                      const isCopied = copiedKey === `role-${card.key}`
                      return (
                        <button
                          key={card.key}
                          type="button"
                          aria-label={`Copy ${card.label} colour ${card.hex}`}
                          onClick={() => announceCopy(`role-${card.key}`, card.hex, card.label)}
                          className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg border border-line bg-raised p-3 text-start touch-area transition-colors outline-hidden hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                        >
                          <span
                            style={{ '--role-bg': card.bg, '--role-fg': card.fg } as React.CSSProperties}
                            className={`flex items-center justify-between gap-2 rounded-md bg-(--role-bg) px-3 py-2 text-xs font-medium text-(--role-fg) ${
                              card.bordered ? 'border border-line' : ''
                            }`}
                          >
                            <span className="inline-flex min-w-0 items-center gap-2 truncate">
                              {card.dot ? (
                                <span
                                  aria-hidden="true"
                                  style={{ '--role-dot': card.dot } as React.CSSProperties}
                                  className="size-2 shrink-0 rounded-full bg-(--role-dot)"
                                />
                              ) : null}
                              <span className="truncate">{card.label}</span>
                            </span>
                            <span className="shrink-0 font-mono text-2xs tabular-nums">{card.ratio.toFixed(1)}:1</span>
                          </span>
                          <span className="flex items-center justify-between gap-2 px-0.5 font-mono text-2xs text-ink-mute tabular-nums">
                            <span className="uppercase">{isCopied ? 'Copied' : card.hex}</span>
                            <span>{card.extra ?? (card.ratio >= 7 ? 'AAA' : 'AA')}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </Column>
              </Disclosure>
            </Step>

            <Step n={3} title="Use this colour">
              <Cluster gap="lg" wrap>
                <Text variant="soft">{analyzedLabel} · {analyzedHex.toUpperCase()}{isCurrentSeed ? ' · Current seed' : ''}</Text>
                <Cluster gap="xs" wrap>
                  <Button
                    size="sm"
                    disabled={isCurrentSeed}
                    onAction={() => {
                      forkToCustom({ color: analyzedHex })
                      setInspected(null)
                      goToTab('themes')
                      setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as palette seed`)
                    }}
                  >
                    Use as palette seed
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onAction={() => {
                      forkToCustom({ spot: analyzedHex })
                      goToTab('themes')
                      setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as spot colour`)
                    }}
                  >
                    Use as spot
                  </Button>
                </Cluster>
              </Cluster>
              <Disclosure label="Export scale or palette" animated={animated}>
                <GeneratorCodeBlock
                  title={exportTab === 'array' ? `12-step OKLCH array (${scaleScheme})` : `Active palette CSS (${glass ? 'glass' : 'solid'})`}
                  code={exportTab === 'array' ? scaleArrayCode : cssTokensCode}
                  animated={animated}
                  headerEnd={
                    <ToggleGroup
                      aria-label="Export format"
                      value={exportTab}
                      onValueChange={(next) => {
                        if (next === 'array' || next === 'css') setExportTab(next)
                      }}
                      animated={animated}
                    >
                      <ToggleGroupItem value="array" className="whitespace-nowrap">12-step JSON</ToggleGroupItem>
                      <ToggleGroupItem value="css" className="whitespace-nowrap">CSS vars</ToggleGroupItem>
                    </ToggleGroup>
                  }
                />
              </Disclosure>
            </Step>
          </Column>
        </TabsContent>
      </Tabs>
    </Section>
  )
}

export { ThemesAndColors as ColorsGenerator }
