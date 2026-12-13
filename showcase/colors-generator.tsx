// Unified Palettes & OKLCH Color workbench:
// - Tab 1 ("Palettes"): curated Sigrid colour palettes with live Harmony & Glass previews in ThemeGallery, a single
//   palette recipe (Tone, Spot, Surface tint, Glass), a clickable strip of every colour composing the active
//   palette, side-by-side Light/Dark glass-aware previews, and copy-ready setup code.
// - Tab 2 ("Color generator"): analyze any individual colour from the active palette or any custom hex into a
//   contrast-verified 12-step OKLCH scale, WCAG/APCA semantic roles, JSON/CSS export, and one-click apply to palette.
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
  Count,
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
import { CopyButton } from '../src/components'
import { NavItem, NavList } from '../src/layout'
import { ThemeGallery } from '../src/assemblies'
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
import { Section } from './parts'
import type { PalettePick } from './theme-address'
import { MATERIAL_LABELS, SurfaceMaterial } from './surface-material'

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
// design-check-ignore-next-line color-value: WCAG dark reference for OKLCH contrast calculation
const NEAR_BLACK = '#111111'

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
  return contrast(WHITE, bgHex) >= contrast(NEAR_BLACK, bgHex) ? WHITE : NEAR_BLACK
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

function SchemePreviewPanel({
  label,
  panelScheme,
  vars,
  harmony,
  glass,
  tints,
  animated,
}: {
  label: string
  panelScheme: ThemeScheme
  vars: Record<string, string>
  harmony: ColorHarmony
  glass: boolean
  tints: Readonly<Record<PreviewTintTarget, ComponentTint>>
  animated: boolean
}) {
  const [nav, setNav] = React.useState<'inbox' | 'today'>('inbox')
  const [checked, setChecked] = React.useState(true)
  const [enabled, setEnabled] = React.useState(true)
  const harmonyDots = Array.from(
    { length: HARMONY_COUNT[harmony] },
    (_, i) => vars[`--color-harmony-${i + 1}`] ?? vars['--color-primary'] ?? COLORS[10],
  )
  const groundPct = glass ? glassOpacityPercent(vars['--glass-ground']) : null
  const surfaceTag = glass ? (groundPct ? `Window glass · ${groundPct}%` : 'Window glass') : 'Solid window'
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
      className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-paper-2 text-ink"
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
          <span className="text-2xs text-ink-mute">· {HARMONY_SHORT[harmony]} · {surfaceTag}</span>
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

      {/* 4-column Variants preview table */}
      <div
        className={`relative z-10 grid grid-cols-2 border-b border-line sm:grid-cols-4 ${
          glass ? 'bg-(--glass-sheet,var(--color-paper))' : 'bg-paper'
        }`}
      >
        {([
          { name: 'Primary', variant: 'default' as const },
          { name: 'Outline', variant: 'outline' as const },
          { name: 'Secondary', variant: 'secondary' as const },
          { name: 'Ghost', variant: 'ghost' as const },
        ]).map((item, idx) => (
          <div
            key={item.name}
            className={`flex flex-col items-stretch gap-2 p-3 ${idx % 2 === 1 ? 'border-s border-line' : ''} ${idx >= 2 ? 'border-t border-line sm:border-t-0 sm:border-s' : ''}`}
          >
            <span className="text-center text-2xs font-medium text-ink-mute">{item.name}</span>
            <Button size="sm" variant={item.variant} animated={animated} className="w-full">
              Action
            </Button>
          </div>
        ))}
      </div>

      {/* Compact app chrome preview: sidebar + work pane (card + open menu surface) */}
      <div className="relative z-10 grid min-w-0 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
        <div
          {...sidebarTint}
          className={`flex flex-col gap-1 border-b border-line p-3 text-sidebar-ink sm:border-e sm:border-b-0 ${
            glass && sidebarTint['data-tint'] !== 'toned' ? 'bg-(--glass-ground,var(--color-sidebar-paper))' : 'bg-sidebar-paper'
          }`}
        >
          <NavList aria-label={`${label} preview navigation`} tone="sidebar" animated={animated}>
            <NavItem current={nav === 'inbox'} onClick={() => setNav('inbox')} icon={<Icon name="inbox" />} end={<Count value={4} />}>
              Inbox
            </NavItem>
            <NavItem current={nav === 'today'} onClick={() => setNav('today')} icon={<Icon name="date" />}>
              Today
            </NavItem>
          </NavList>
        </div>
        <div className={`flex min-w-0 flex-col gap-3 p-3 ${floating ? 'bg-transparent' : glass ? 'bg-(--glass-sheet,var(--color-paper))' : 'bg-paper'}`}>
          <div
            {...cardTint}
            className={`flex flex-col gap-3 rounded-lg p-3 text-ink shadow-xs ${
              cardTint['data-tint'] === 'toned'
                ? 'bg-paper'
                : glass
                  ? 'bg-(--glass-float,var(--color-raised))'
                  : 'bg-raised'
            }`}
          >
            <Cluster justify="between" gap="xs" wrap>
              <Cluster gap="xs" wrap>
                <span className="text-sm font-medium text-ink">Release</span>
                <Badge color="spot">Spot</Badge>
                <Badge color="harmony-2" variant="secondary">Harmony 2</Badge>
              </Cluster>
              {cardMaterial ? <span className="text-xs font-medium text-ink-soft">{MATERIAL_LABELS[cardMaterial]}</span> : null}
            </Cluster>
            <Input aria-label={`${label} sample input`} placeholder="Filter items…" />
            <Cluster gap="md" wrap>
              <Checkbox label="Checked" checked={checked} onCheckedChange={(c) => setChecked(c === true)} animated={animated} />
              <Switch color="harmony-2" checked={enabled} onCheckedChange={setEnabled} animated={animated}>Live</Switch>
            </Cluster>
            <Progress aria-label={`${label} progress`} value={checked ? 68 : 34} />
          </div>

          <div
            {...menuTint}
            data-sample="preview-menu-surface"
            className={`flex flex-col gap-0.5 rounded-lg p-2 text-popover-foreground shadow-md ${
              glass && menuTint['data-tint'] !== 'toned' ? 'bg-(--glass-float,var(--color-popover))' : 'bg-popover'
            }`}
          >
            <span className="px-2 py-1 text-2xs font-medium uppercase tracking-overline text-ink-mute">Menu surface</span>
            <span className="flex items-center justify-between rounded-md bg-selected px-2 py-2 text-xs font-medium text-selected-ink">
              <span className="inline-flex items-center gap-2">
                <Icon name="layers" className="size-3.5" />
                <span>Duplicate view</span>
              </span>
              <span className="text-2xs text-ink-mute">Ctrl D</span>
            </span>
            <span className="flex items-center justify-between rounded-md px-2 py-2 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-2">
                <Icon name="archive" className="size-3.5 text-ink-mute" />
                <span>Archive completed</span>
              </span>
              <span className="text-2xs text-ink-mute">E</span>
            </span>
          </div>
        </div>
      </div>
    </div>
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
  const [tintTarget, setTintTarget] = React.useState<PreviewTintTarget>('card')
  const [previewTints, setPreviewTints] = React.useState<Readonly<Record<PreviewTintTarget, ComponentTint>>>(DEFAULT_PREVIEW_TINTS)

  const [tab, setTab] = React.useState<'themes' | 'generator'>(() => {
    const param = new URLSearchParams(location.search).get('tab')
    return param === 'generator' || param === 'themes' ? param : initialTab
  })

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
  const activeTargetTint = previewTints[tintTarget]
  const resolvedTargetTint = normalizeTint(activeTargetTint) ?? normalizeTint('classic')!
  // Stage just the overrides so the theme keeps its own defaults for untouched components.
  const changedTints: Partial<ThemeRegionTints> = Object.fromEntries(
    Object.entries(previewTints).filter(([target, tint]) => !tintsEqual(tint, DEFAULT_PREVIEW_TINTS[target as PreviewTintTarget])),
  )
  const anyTintCustomized = Object.keys(changedTints).length > 0
  const updateTargetTint = React.useCallback(
    (next: ComponentTint) => {
      setPreviewTints((prev) => ({ ...prev, [tintTarget]: next }))
    },
    [tintTarget],
  )
  const targetSnippet = React.useMemo(() => {
    const tag = PREVIEW_TARGET_LABELS[tintTarget].tag
    const lit = formatTintLiteral(activeTargetTint)
    if (lit === `'classic'`) return `<${tag} />`
    return lit.startsWith("'") ? `<${tag} tint=${lit.replace(/'/g, '"')} />` : `<${tag} tint={${lit}} />`
  }, [tintTarget, activeTargetTint])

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

  const openInAnalyzer = React.useCallback((swatch: ThemeColorSwatch) => {
    setInspected({ hex: swatch.hex.toLowerCase(), label: swatch.label, role: swatch.role })
    setTab('generator')
    setLiveStatus(`Analyzing ${swatch.label} (${swatch.hex.toUpperCase()})`)
  }, [])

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
    if (presetMeta) push('seed', presetMeta.label, 'Palette seed', presetMeta.seed)
    if (presetMeta?.companion) {
      push('companion', presetMeta.companion.label, companionIsGround ? 'Paired ground' : 'Paired base', presetMeta.companion.hex)
    }
    if (presetMeta?.spot) push('preset-spot', 'Spot', 'Palette spot', presetMeta.spot)
    push('primary', 'Primary', 'Button fill', currentVars['--color-primary'])
    if (spot !== null) {
      const role = presetMeta?.spot ? 'Adjusted fill' : isAccentColor(spot) ? 'Custom spot' : `Spot · ${HARMONY_SHORT[harmony]}`
      push('spot', 'Spot', role, currentVars['--color-spot'])
    }
    const count = HARMONY_COUNT[harmony]
    for (let i = 2; i <= count; i += 1) {
      push(`harmony-${i}`, `Harmony ${i}`, `${HARMONY_SHORT[harmony]} slot ${i}`, currentVars[`--color-harmony-${i}`])
    }
    if (!companionIsGround) {
      push('paper', 'Surface', effectiveGround ? 'Tinted ground' : 'Neutral ground', currentVars['--color-paper'])
    }
    return out.slice(0, 6)
  }, [currentVars, presetMeta, spot, harmony, effectiveGround])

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
  const activeSubtitle = presetMeta?.pair ?? (palette === BASE_THEME.id ? 'Pure neutral gray baseline' : 'Custom palette recipe')

  return (
    <Section
      id="themes-colors"
      title="Palettes & OKLCH Generator"
      unframed
      note="Try Sigrid's palettes and colour harmonies on a live light and dark preview, or open any colour to read its OKLCH scale and contrast."
    >
      <span className="sr-only" aria-live="polite">{liveStatus}</span>

      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (next === 'themes' || next === 'generator') setTab(next)
        }}
        animated={animated}
      >
        <div className="mb-4">
          <Cluster justify="between" gap="sm" wrap>
            <TabsList aria-label="Palettes and Color generator views">
              <TabsTrigger value="themes">
                <Icon name="appearance" />
                <span>Palettes</span>
              </TabsTrigger>
              <TabsTrigger value="generator">
                <Icon name="colors" />
                <span>Color generator</span>
              </TabsTrigger>
            </TabsList>

            <Cluster gap="sm" align="center" wrap>
              {onTryOnTheme ? (
                <Cluster gap="xs" align="center">
                  <Select
                    size="sm"
                    aria-label="Target theme for palette preview"
                    options={targetThemeOptions}
                    value={targetTheme}
                    animated={animated}
                    onValueChange={(next) => {
                      if (isThemePresetId(next)) setTargetTheme(next)
                    }}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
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
                    <Icon name="moveRight" />
                    {`Try on ${THEME_PRESETS.find((t) => t.id === targetTheme)?.label ?? targetTheme}`}
                  </Button>
                </Cluster>
              ) : null}
              <Switch checked={glass} onCheckedChange={onGlass} animated={animated}>
                Window glass
              </Switch>
            </Cluster>
          </Cluster>
        </div>

        {/* ———— TAB 1: THEMES (Curated presets, live harmony/glass preview, theme colours strip) ———— */}
        <TabsContent value="themes">
          <Column gap="lg">
            {/* The preview first and kept in sight on a wide page, the choices beside it at the end (below it on a narrow page). */}
            <div className="grid min-w-0 items-start gap-6 @5xl/showcase:grid-cols-2">
              <div className="@container min-w-0 @5xl/showcase:sticky @5xl/showcase:top-4">
                {/* Live Light & Dark preview panels showing Glass transparency ON vs OFF */}
                <Column gap="sm">
                  <Heading level={2} size="small">Light &amp; dark preview</Heading>
                  <div className="grid gap-2 @min-[34rem]:grid-cols-2">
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
                    <SurfaceMaterial fill tint={resolvedTargetTint} onChange={updateTargetTint} animated={animated} />
                  </div>
                  <div className="grid gap-4 @3xl/showcase:grid-cols-2 @5xl/showcase:grid-cols-1">
                    <SchemePreviewPanel
                      label="Light"
                      panelScheme="light"
                      vars={lightVars}
                      harmony={harmony}
                      glass={glass}
                      tints={previewTints}
                      animated={animated}
                    />
                    <SchemePreviewPanel
                      label="Dark"
                      panelScheme="dark"
                      vars={darkVars}
                      harmony={harmony}
                      glass={glass}
                      tints={previewTints}
                      animated={animated}
                    />
                  </div>
                </Column>
              </div>
              <Column gap="lg">
                {/* Active theme colour set: every colour in the theme is clickable to inspect in Tab 2 */}
                <div className="flex flex-col gap-3 rounded-lg border border-line bg-raised p-4">
                  <Cluster justify="between" gap="sm" wrap>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Cluster gap="xs" wrap>
                        <span className="text-sm font-semibold text-ink">{activeTitle}</span>
                        <Badge variant="secondary">{HARMONY_SHORT[harmony]}</Badge>
                        <Badge variant="outline">{glass ? 'Window glass' : 'Solid window'}</Badge>
                      </Cluster>
                      <span className="text-xs text-ink-mute">{activeSubtitle} · click any swatch to analyze in Color generator</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setInspected(null)
                        setTab('generator')
                      }}
                    >
                      <Icon name="colors" />
                      <span>Analyze seed</span>
                    </Button>
                  </Cluster>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {themeSwatches.map((sw) => {
                      const ink = swatchInk(sw.hex)
                      return (
                        <button
                          key={sw.key}
                          type="button"
                          onClick={() => openInAnalyzer(sw)}
                          aria-label={`Analyze ${sw.label} (${sw.role}): ${sw.hex}`}
                          className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-md border border-line bg-paper text-start touch-area transition-colors outline-hidden hover:border-accent-mark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                        >
                          <span
                            style={{ '--sw-bg': sw.hex, '--sw-fg': ink } as React.CSSProperties}
                            className="flex h-11 w-full items-end justify-between bg-(--sw-bg) px-2 py-2 font-mono text-2xs font-medium uppercase text-(--sw-fg) tabular-nums"
                          >
                            <span className="truncate">{sw.hex}</span>
                            <Icon name="moveRight" className="size-3 shrink-0 opacity-70 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                          </span>
                          <span className="flex min-w-0 flex-col px-2 py-2">
                            <span className="truncate text-xs font-medium text-ink">{sw.label}</span>
                            <span className="truncate text-2xs text-ink-mute">{sw.role}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Curated ThemeGallery with live Harmony preview switcher (<= 5 options) */}
                <Column gap="sm">
                  <Cluster justify="between" gap="sm" wrap>
                    <Column gap="xs">
                      <Heading level={2} size="small">Palette presets</Heading>
                      <Text variant="note">
                        Strips show the original colour, its companion and any fixed spot colour. The dots preview the selected harmony. Controls adapt these colours for contrast.
                      </Text>
                    </Column>
                    <ToggleGroup
                      aria-label="Preview harmony across presets"
                      value={harmonyMode}
                      onValueChange={handleHarmonyToggle}
                      animated={animated}
                      className="grid w-full grid-cols-3 sm:inline-flex sm:w-fit"
                    >
                      <ToggleGroupItem value="preset" className="whitespace-nowrap">Preset</ToggleGroupItem>
                      {COLOR_HARMONIES.map((mode) => (
                        <ToggleGroupItem key={mode} value={mode} className="whitespace-nowrap">
                          <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                            {harmonyDots[mode].map((dotHex, i) => (
                              <span
                                key={i}
                                className="size-2.5 rounded-full bg-(--hdot) ring-1 ring-paper"
                                style={{ '--hdot': dotHex } as React.CSSProperties}
                              />
                            ))}
                          </span>
                          <span>{HARMONY_SHORT[mode]}</span>
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </Cluster>

                  <ThemeGallery
                    themes={PALETTE_PRESETS}
                    swatches={(theme) => {
                      const preset = PRESET_META.get(theme.id)
                      if (!preset) return []
                      return [preset.seed, preset.companion?.hex, preset.spot].filter(isAccentColor)
                    }}
                    selected={yours ? null : palette}
                    label="Choose a curated palette"
                    scheme={scheme}
                    tone={tone}
                    harmony={galleryHarmony}
                    material={material}
                    onTheme={selectPreset}
                  />
                </Column>

                {/* Palette recipe (Tone + Spot) & per-component chromatic variants bound strictly to the active Palette + Harmony */}
                <div className="flex flex-col gap-4 rounded-lg border border-line bg-raised p-4">
                  <Cluster justify="between" align="center" gap="sm" wrap>
                    <Cluster gap="sm" align="center" wrap>
                      <span className="text-xs font-medium text-ink-soft">Palette tone</span>
                      <ToggleGroup
                        aria-label="Vividness tone"
                        value={toneName}
                        onValueChange={(next) => {
                          if (next === 'calm' || next === 'balanced' || next === 'vivid') {
                            onTone(presetTone(next))
                          }
                        }}
                        animated={animated}
                      >
                        {TONE_PRESETS.map((preset) => (
                          <ToggleGroupItem key={preset} value={preset} className="whitespace-nowrap">
                            {TONE_LABELS[preset]}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Cluster>

                    <Cluster gap="xs" align="center" wrap>
                      <span className="text-xs font-medium text-ink-soft">Spot colour</span>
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
                      <ColorPicker
                        aria-label="Custom spot colour"
                        size="sm"
                        value={ownSpot ? spot : (autoSpot ?? seedHex)}
                        swatches={COLORS}
                        triggerLabel={ownSpot ? undefined : 'Custom'}
                        animated={animated}
                        onValueChange={(hex) => forkToCustom({ spot: hex })}
                      />
                    </Cluster>
                  </Cluster>

                  <div className="flex flex-col gap-3 border-t border-line pt-3">
                    <Cluster justify="between" align="center" gap="sm" wrap>
                      <Column gap="xs">
                        <span className="text-xs font-semibold text-ink">Component surfaces</span>
                        <Text variant="note">
                          Choose a component above the preview to adjust its colour here.
                        </Text>
                      </Column>
                      <Cluster gap="xs" align="center" wrap>
                        <code className="min-w-0 wrap-anywhere rounded-sm bg-paper-2 px-2 py-1 font-mono text-2xs text-ink">{targetSnippet}</code>
                        {anyTintCustomized ? (
                          <Button size="xs" variant="ghost" onClick={() => setPreviewTints(DEFAULT_PREVIEW_TINTS)}>
                            <Icon name="refresh" />
                            Reset tints
                          </Button>
                        ) : null}
                      </Cluster>
                    </Cluster>

                    <Cluster gap="xs" align="center" wrap>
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
                      <ToggleGroup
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
                    </Cluster>

                    <div className="grid gap-4">
                      <Column gap="xs">
                        <Cluster justify="between" align="center">
                          <span className="text-xs font-medium text-ink-soft">
                            {`${PREVIEW_TARGET_LABELS[tintTarget].label} gradation (darker ↔ lighter)`}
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
                            {`${PREVIEW_TARGET_LABELS[tintTarget].label} saturation (palette chroma)`}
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
                    </div>
                  </div>
                </div>
              </Column>
            </div>

            {/* Copy-ready theme setup */}
            <GeneratorCodeBlock
              title="Usage with Sigrid (src/look.ts)"
              code={setupCode}
              animated={animated}
            />
          </Column>
        </TabsContent>

        {/* ———— TAB 2: COLOR GENERATOR (Analyze any colour from the active theme or any free hex) ———— */}
        <TabsContent value="generator">
          <Column gap="lg">
            <div className="grid gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start">
              {/* Left column: hex input, 2D picker, info switch */}
              <Column gap="md">
                <Column gap="xs">
                  <label htmlFor="colors-generator-hex" className="text-xs font-medium text-ink-soft">
                    Analyzed colour ({analyzedRole})
                  </label>
                  <div className="relative flex items-center">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute start-2.5 z-10 size-4 rounded-sm bg-(--seed) outline-1 -outline-offset-1 outline-(--image-outline)"
                      style={{ '--seed': analyzedHex } as React.CSSProperties}
                    />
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
                      className="ps-9 uppercase tabular-nums"
                    />
                  </div>
                </Column>

                <ColorPicker
                  inline
                  swatches={[]}
                  aria-label="Analyzed colour picker"
                  value={analyzedHex}
                  animated={animated}
                  onValueChange={(hex) => {
                    const low = hex.toLowerCase()
                    const named = COLOR_NAMES[low as (typeof COLORS)[number]]
                    setInspected({ hex: low, label: named ?? 'Custom colour', role: 'Picked colour' })
                  }}
                />

                <Switch checked={showInfo} onCheckedChange={setShowInfo} animated={animated}>
                  Display step hex codes
                </Switch>
              </Column>

              {/* Right column: active theme colour pills, apply-to-theme actions, 18 quick Sigrid presets */}
              <Column gap="lg">
                <Column gap="xs">
                  <Cluster justify="between" gap="xs" wrap>
                    <span className="text-xs font-medium text-ink-soft">Colours from active palette ({activeTitle})</span>
                    <Button variant="ghost" size="xs" onClick={() => setTab('themes')}>
                      Switch palette
                    </Button>
                  </Cluster>
                  <div className="flex flex-wrap gap-2">
                    {themeSwatches.map((sw) => {
                      const active = analyzedHex.toLowerCase() === sw.hex.toLowerCase()
                      return (
                        <button
                          key={sw.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setInspected({ hex: sw.hex, label: sw.label, role: sw.role })}
                          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-raised px-3 text-sm font-medium text-ink touch-area transition-colors outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:min-h-11 ${
                            active
                              ? 'border-accent-mark ring-1 ring-accent-mark'
                              : 'border-line hover:border-input active:bg-ink/4'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="size-3.5 shrink-0 rounded-full bg-(--pill-dot) outline-1 -outline-offset-1 outline-(--image-outline)"
                            style={{ '--pill-dot': sw.hex } as React.CSSProperties}
                          />
                          <span>{sw.label}</span>
                          <span className="font-mono text-2xs uppercase text-ink-mute tabular-nums">{sw.hex}</span>
                        </button>
                      )
                    })}
                  </div>
                </Column>

                {/* Promote the analyzed colour into the active palette */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-raised p-4">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium text-ink">{analyzedLabel}</span>
                    <span className="font-mono text-2xs uppercase text-ink-mute tabular-nums">
                      {analyzedHex} · {isCurrentSeed ? 'Active palette seed' : 'Preview only — apply below to update palette'}
                    </span>
                  </div>
                  <Cluster gap="xs" wrap>
                    <Button
                      size="sm"
                      disabled={isCurrentSeed}
                      onClick={() => {
                        forkToCustom({ color: analyzedHex })
                        setInspected(null)
                        setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as palette seed`)
                      }}
                    >
                      Use as palette seed
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        forkToCustom({ spot: analyzedHex })
                        setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as spot colour`)
                      }}
                    >
                      Use as spot
                    </Button>
                  </Cluster>
                </div>

                {/* 18 named Sigrid quick colours */}
                <Column gap="xs">
                  <span className="text-xs font-medium text-ink-soft">Sigrid quick colours</span>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map((hex) => {
                      const name = COLOR_NAMES[hex]
                      const selected = analyzedHex.toLowerCase() === hex.toLowerCase()
                      return (
                        <button
                          key={hex}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setInspected({ hex, label: name, role: 'Quick colour' })}
                          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-raised px-3 text-sm font-medium text-ink touch-area transition-colors outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:min-h-11 ${
                            selected
                              ? 'border-accent-mark ring-1 ring-accent-mark'
                              : 'border-line hover:border-input active:bg-ink/4'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="size-3.5 shrink-0 rounded-full bg-(--pill-dot) outline-1 -outline-offset-1 outline-(--image-outline)"
                            style={{ '--pill-dot': hex } as React.CSSProperties}
                          />
                          <span>{name}</span>
                        </button>
                      )
                    })}
                  </div>
                </Column>
              </Column>
            </div>

            {/* 12-step OKLCH ribbon */}
            <Column gap="sm">
              <Cluster justify="between" gap="sm" wrap>
                <Column gap="xs">
                  <Heading level={2} size="small">12-step OKLCH scale</Heading>
                  <Text variant="note">
                    Click any swatch to copy its hex · highlighted tile marks where <span className="font-mono uppercase">{analyzedHex}</span> lands
                  </Text>
                </Column>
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

              <Cluster justify="between" gap="xs" wrap>
                <Text variant="note">1–2 Grounds</Text>
                <Text variant="note">3–5 Surfaces</Text>
                <Text variant="note">6–8 Borders</Text>
                <Text variant="note">9–10 Fills</Text>
                <Text variant="note">11–12 Text</Text>
              </Cluster>
            </Column>

            {/* Resolved semantic roles & WCAG/APCA contrast for the analyzed colour */}
            <Column gap="sm">
              <Cluster justify="between" gap="xs" wrap>
                <Heading level={2} size="small">Contrast &amp; semantic roles ({scaleScheme})</Heading>
                <Text variant="note">
                  {analyzedTokens.corrected.length > 0
                    ? `Auto-adjusted for contrast: ${analyzedTokens.corrected.join(', ')}`
                    : 'All contrast pairs passed unmodified'}
                </Text>
              </Cluster>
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

            {/* Export JSON / CSS vars */}
            <GeneratorCodeBlock
              title={exportTab === 'array' ? `12-step OKLCH array (${scaleScheme})` : `Resolved CSS tokens (${glass ? 'glass' : 'solid'})`}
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
          </Column>
        </TabsContent>
      </Tabs>
    </Section>
  )
}

export { ThemesAndColors as ColorsGenerator }
