// Unified Palettes & OKLCH Color workbench:
// - Tab 1 ("Palettes"): curated Sigrid colour palettes with live Harmony & Glass previews in ThemeGallery, a single
//   palette recipe (Tone, Sidebar, Spot, Surface tint, Glass), a clickable strip of every colour composing the active
//   palette, side-by-side Light/Dark glass-aware previews, and copy-ready setup code.
// - Tab 2 ("Color generator"): analyze any individual colour from the active palette or any custom hex into a
//   contrast-verified 12-step OKLCH scale, WCAG/APCA semantic roles, JSON/CSS export, and one-click apply to palette.
import * as React from 'react'
import {
  BASE_THEME,
  COLOR_HARMONIES,
  COLORS,
  COLOR_NAMES,
  DEFAULT_COLOR_HARMONY,
  SIDEBAR_KINDS,
  TONE_PRESETS,
  apca,
  colorPalette,
  contrast,
  fit,
  fromHex,
  hoverOf,
  isAccentColor,
  isColorHarmony,
  isSidebarKind,
  presetTone,
  solveFill,
  spotOf,
  themePresetById,
  themePresetTone,
  themeSpec,
  themeVariables,
  toHex,
  tokensFor,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type Oklch,
  type SidebarKind,
  type ThemeDef,
  type ThemePresetId,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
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
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '../src/primitives'
import { CopyButton } from '../src/components'
import { NavItem, NavList } from '../src/layout'
import { ThemeGallery } from '../src/assemblies'
import {
  DEFAULT_SHOWCASE_PALETTE,
  PALETTE_PRESETS,
  PRESET_META,
  YOURS,
  lookConfigSnippet,
  paletteById,
  type PaletteId,
  type Spot,
} from './look-state'
import { Section } from './parts'

/* ———— OKLCH 12-step scale (mirrors src/hues.ts for any arbitrary #rrggbb hex) ———— */

const LADDER: Readonly<Record<ThemeScheme, readonly number[]>> = {
  light: [0.988, 0.955, 0.94, 0.915, 0.895, 0.87, 0.78, 0.63],
  dark: [0.205, 0.235, 0.27, 0.29, 0.31, 0.33, 0.4, 0.53],
}
const CURVE = [0.05, 0.12, 0.2, 0.3, 0.38, 0.46, 0.6, 0.8] as const
const GRAY_CURVE = [0.5, 0.8, 1, 1, 1, 1, 1, 1] as const
const VIVID_DEPTH: Readonly<Record<ThemeScheme, number>> = { light: -0.02, dark: 0.015 }
const TONE_CHROMA: Readonly<Record<TonePreset, number>> = { calm: 0.45, balanced: 1, vivid: 1.55 }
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

function seedScale(hex: string, tone: TonePreset, scheme: ThemeScheme): SeedScale {
  const safe = isAccentColor(hex) ? hex.toLowerCase() : COLORS[10]
  const tint = fromHex(safe)
  const light = scheme === 'light'
  const neutral = tint.C < 0.015

  const grayC = neutral ? 0 : Math.min(Math.max(tint.C * 0.09, 0.005), 0.013)
  const h = neutral ? 0 : tint.h
  const graySteps = LADDER[scheme].map((L, i) => toHex({ L, C: grayC * GRAY_CURVE[i]!, h }))
  const page = [graySteps[0]!, graySteps[1]!]

  let steps: string[]
  let on: string

  if (neutral) {
    const border = apartFrom({ L: LADDER[scheme][7]!, C: 0, h: 0 }, page, 3, scheme)
    const baseSteps = [...graySteps.slice(0, 7), border]
    const fill = solveFill({ L: light ? 0.55 : 0.6, C: 0, h: 0 }, { darkGrounds: light ? undefined : page, hover: true })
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
    const peak = tint.C * TONE_CHROMA[tone]
    const pale = LADDER[scheme].map((L0, i) => {
      const L = tone === 'vivid' && i >= 2 && i <= 6 ? L0 + VIVID_DEPTH[scheme] : L0
      return { L, C: withinGamut(peak * CURVE[i]!, L, h), h }
    })
    const baseSteps = pale.map(toHex)
    baseSteps[7] = apartFrom(pale[7]!, [baseSteps[0]!, baseSteps[1]!, ...page], 3, scheme)
    const named = { L: Math.min(Math.max(tint.L, 0.5), 0.8), C: peak, h }
    const fill = solveFill(named, { darkGrounds: light ? undefined : page, hover: true })
    const text = light
      ? { L: 0.49, C: peak, h }
      : { L: 0.78, C: Math.min(peak * 0.78, tone === 'vivid' ? 0.16 : 0.125), h }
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

const SIDEBAR_LABELS: Readonly<Record<SidebarKind, string>> = {
  tenue: 'Subtle',
  piena: 'Solid',
  scura: 'Dark',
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
  sidebarKind,
  glass,
  animated,
}: {
  label: string
  panelScheme: ThemeScheme
  vars: Record<string, string>
  harmony: ColorHarmony
  sidebarKind: SidebarKind
  glass: boolean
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
  const surfaceTag = glass ? (groundPct ? `Glass · ${groundPct}%` : 'Glass') : 'Solid'

  return (
    <div
      data-generator-preview={panelScheme}
      data-primary-free=""
      data-surface-free=""
      style={vars as React.CSSProperties}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-paper-2 text-ink"
    >
      {/* Flat geometric backdrop behind translucent --glass-* surfaces so toggling Glass ON/OFF is immediately visible */}
      {glass ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute -start-8 top-6 size-44 rounded-full bg-accent-mark/25" />
          <span className="absolute end-6 -top-8 size-36 rounded-full bg-spot/25" />
          <span className="absolute bottom-2 start-1/3 size-40 rounded-full bg-harmony-2/20" />
        </div>
      ) : null}

      <div
        className={`relative z-10 flex items-center justify-between gap-2 border-b border-line px-4 py-2.5 ${
          glass ? 'bg-(--glass-ground,var(--color-paper))' : 'bg-paper'
        }`}
      >
        <Cluster gap="xs" wrap={false}>
          <Icon name={panelScheme === 'dark' ? 'moon' : 'sun'} className="size-3.5 text-ink-mute" />
          <span className="text-sm font-semibold text-ink">{label}</span>
          <span className="text-2xs text-ink-mute">· {SIDEBAR_LABELS[sidebarKind]} · {surfaceTag}</span>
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

      {/* Compact app chrome preview: sidebar + work pane + floating card */}
      <div className="relative z-10 grid min-w-0 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
        <div
          className={`flex flex-col gap-1 border-b border-line p-2.5 text-sidebar-ink sm:border-e sm:border-b-0 ${
            glass && sidebarKind === 'tenue'
              ? 'bg-(--glass-ground,var(--color-sidebar-paper))'
              : 'bg-sidebar-paper'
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
        <div className={`min-w-0 p-3 ${glass ? 'bg-(--glass-sheet,var(--color-paper))' : 'bg-paper'}`}>
          <div
            className={`flex flex-col gap-2.5 rounded-lg p-3 shadow-xs ${
              glass ? 'bg-(--glass-float,var(--color-raised))' : 'bg-raised'
            }`}
          >
            <Cluster justify="between" gap="xs" wrap>
              <Cluster gap="xs" wrap={false}>
                <span className="text-sm font-medium text-ink">Release</span>
                <Badge tone="spot">Due</Badge>
              </Cluster>
              <span className="text-xs font-medium text-accent">4.5:1+</span>
            </Cluster>
            <Input aria-label={`${label} sample input`} placeholder="Filter items…" />
            <Cluster gap="md" wrap>
              <Checkbox label="Checked" checked={checked} onCheckedChange={(c) => setChecked(c === true)} animated={animated} />
              <Switch checked={enabled} onCheckedChange={setEnabled} animated={animated}>Live</Switch>
            </Cluster>
            <Progress aria-label={`${label} progress`} value={checked ? 68 : 34} />
          </div>
        </div>
      </div>
    </div>
  )
}

export type ThemesAndColorsProps = {
  themePreset?: ThemePresetId | null
  palette: PaletteId
  color: string
  activeColor: string
  harmony: ColorHarmony
  spot: Spot
  sidebar: SidebarKind | null
  ground: string | null
  tone: ThemeTone | null
  scheme: ThemeScheme
  shape: ThemeShape
  density: DensityId
  glass: boolean
  animated: boolean
  shareUrl: string
  initialTab?: 'themes' | 'generator'
  onPalette: (next: PaletteId) => void
  onColor: (next: string) => void
  onHarmony: (next: ColorHarmony) => void
  onSpot: (next: Spot) => void
  onSidebar: (next: SidebarKind | null) => void
  onGround: (next: string | null) => void
  onTone: (next: ThemeTone | null) => void
  onGlass: (next: boolean) => void
}

export function ThemesAndColors({
  themePreset = null,
  palette,
  color,
  activeColor,
  harmony,
  spot,
  sidebar,
  ground,
  tone,
  scheme,
  shape,
  density,
  glass,
  animated,
  initialTab = 'themes',
  onPalette,
  onColor,
  onHarmony,
  onSpot,
  onSidebar,
  onGround,
  onTone,
  onGlass,
}: ThemesAndColorsProps) {
  const [tab, setTab] = React.useState<'themes' | 'generator'>(() => {
    const param = new URLSearchParams(location.search).get('tab')
    return param === 'generator' || param === 'themes' ? param : initialTab
  })

  // 'preset' lets each ThemeGallery tile preview its own curated harmony; picking a harmony previews all tiles in it.
  const [harmonyMode, setHarmonyMode] = React.useState<'preset' | ColorHarmony>(() => {
    const preset = PRESET_META.get(palette)
    return palette === YOURS || (preset && preset.harmony !== harmony) ? harmony : 'preset'
  })

  const yours = palette === YOURS
  const presetMeta = !yours ? PRESET_META.get(palette) : undefined
  const material = glass ? 'glass' : 'solid'
  const activePresetDef = themePreset ? themePresetById(themePreset) : null
  const effectiveTone = tone ?? (activePresetDef ? themePresetTone(activePresetDef) : null)

  const activeDef = React.useMemo<ThemeDef>(() => {
    if (activePresetDef) {
      const neutralGraphite = palette === BASE_THEME.id
      const meta = !neutralGraphite && !yours && palette !== DEFAULT_SHOWCASE_PALETTE ? PRESET_META.get(palette) : undefined
      const spec = themeSpec({
        theme: activePresetDef,
        // design-check-ignore-next-line color-value: achromatic graphite seed for Neutral graphite preview under ThemePreset
        color: neutralGraphite ? '#525252' : yours ? color : meta?.seed,
        spot: yours ? spot : undefined,
        harmony: neutralGraphite ? 'monochromatic' : harmony,
        sidebar: sidebar ?? meta?.sidebar,
        ground: ground !== null ? ground : meta?.ground,
      })
      return { ...spec, material }
    }
    const base = yours
      ? colorPalette({
          id: YOURS,
          label: 'Your colours',
          color,
          harmony,
          spot,
          sidebar: sidebar ?? undefined,
          ground: ground ?? undefined,
          material,
        })
      : paletteById(palette)
    return { ...base, material }
  }, [activePresetDef, yours, color, harmony, spot, sidebar, ground, material, palette])

  const seedHex = React.useMemo(
    () =>
      yours
        ? color
        : activePresetDef && palette === DEFAULT_SHOWCASE_PALETTE
          ? activePresetDef.color
          : (presetMeta?.seed ?? themeVariables({ theme: activeDef, scheme: 'light', tone: effectiveTone })['--color-primary'] ?? activeColor),
    [yours, color, activePresetDef, palette, presetMeta, activeDef, effectiveTone, activeColor],
  )
  const effectiveSidebar: SidebarKind = sidebar ?? activeDef.sidebar ?? 'tenue'
  const effectiveGround: string | null = ground ?? presetMeta?.ground ?? null
  const toneName = tonePresetOf(effectiveTone)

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
      if (!ok) return
      setCopiedKey(key)
      setLiveStatus(`Copied ${hex} (${label})`)
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => {
        setCopiedKey(null)
        copyTimer.current = null
      }, 1600)
    })
  }, [])

  // Forking any theme dial cleanly transitions into "Your colours" without losing active ground/sidebar choices.
  const forkToCustom = React.useCallback(
    (patch: { color?: string; harmony?: ColorHarmony; spot?: Spot; sidebar?: SidebarKind; ground?: string | null }) => {
      if (!yours) {
        onColor(patch.color ?? seedHex)
        if (patch.sidebar === undefined && effectiveSidebar !== 'tenue') onSidebar(effectiveSidebar)
        if (!('ground' in patch) && effectiveGround) onGround(effectiveGround)
      }
      if (patch.color !== undefined) onColor(patch.color)
      if (patch.harmony !== undefined) onHarmony(patch.harmony)
      if ('spot' in patch) onSpot(patch.spot)
      if (patch.sidebar !== undefined) onSidebar(patch.sidebar)
      if ('ground' in patch) onGround(patch.ground ?? null)
      onPalette(YOURS)
    },
    [yours, seedHex, effectiveSidebar, effectiveGround, onColor, onHarmony, onSpot, onSidebar, onGround, onPalette],
  )

  const selectPreset = React.useCallback(
    (next: ThemeDef) => {
      onPalette(next.id)
      onSidebar(null)
      onGround(null)
      onSpot(undefined)
      if (harmonyMode === 'preset') {
        onHarmony(PRESET_META.get(next.id)?.harmony ?? DEFAULT_COLOR_HARMONY)
      }
      setInspected(null)
    },
    [harmonyMode, onPalette, onSidebar, onGround, onSpot, onHarmony],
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

  // Resolved tokens & CSS vars for the active theme in both Light and Dark.
  const lightVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'light', tone: effectiveTone, harmony, sidebar, ground }),
    [activeDef, effectiveTone, harmony, sidebar, ground],
  )
  const darkVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'dark', tone: effectiveTone, harmony, sidebar, ground }),
    [activeDef, effectiveTone, harmony, sidebar, ground],
  )
  const currentVars = scheme === 'dark' ? darkVars : lightVars

  // Every distinct colour composing the active theme — each clickable to inspect in Tab 2.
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
    const companionIsRail = Boolean(presetMeta?.companion && !companionIsGround)
    const primaryLabel = presetMeta
      ? (presetMeta.companion?.label === presetMeta.label ? 'Primary' : presetMeta.label)
      : 'Primary'

    push('primary', primaryLabel, 'Primary fill', currentVars['--color-primary'])
    if (spot !== null) {
      push('spot', 'Spot', isAccentColor(spot) ? 'Custom spot' : `Spot · ${HARMONY_SHORT[harmony]}`, currentVars['--color-spot'])
    }
    const count = HARMONY_COUNT[harmony]
    for (let i = 2; i <= count; i += 1) {
      push(`harmony-${i}`, `Harmony ${i}`, `${HARMONY_SHORT[harmony]} slot ${i}`, currentVars[`--color-harmony-${i}`])
    }
    if (presetMeta?.companion) {
      push('companion', presetMeta.companion.label, companionIsGround ? 'Paired ground' : 'Paired base', presetMeta.companion.hex)
    }
    if (!companionIsRail) {
      push('sidebar', 'Sidebar', `${SIDEBAR_LABELS[effectiveSidebar]} rail`, currentVars['--color-sidebar-paper'])
    }
    if (!companionIsGround) {
      push('paper', 'Surface', effectiveGround ? 'Tinted ground' : 'Neutral ground', currentVars['--color-paper'])
    }
    return out.slice(0, 6)
  }, [currentVars, presetMeta, spot, harmony, effectiveSidebar, effectiveGround])

  const harmonyDots = React.useMemo(() => {
    const map = {} as Record<ColorHarmony, readonly string[]>
    for (const mode of COLOR_HARMONIES) {
      const vars = themeVariables({
        theme: activeDef,
        scheme,
        tone: effectiveTone,
        harmony: mode,
        sidebar,
        ground,
      })
      map[mode] = Array.from({ length: HARMONY_COUNT[mode] }, (_, i) => vars[`--color-harmony-${i + 1}`] ?? seedHex)
    }
    return map
  }, [activeDef, scheme, effectiveTone, sidebar, ground, seedHex])

  // Tab 2: 12-step OKLCH scale + semantic roles computed for the currently analyzed colour.
  const scale = React.useMemo(() => seedScale(analyzedHex, toneName, scaleScheme), [analyzedHex, toneName, scaleScheme])
  const analyzedThemeDef = React.useMemo(
    () => colorPalette({ id: 'analyze', label: analyzedLabel, color: analyzedHex, harmony, spot, sidebar: effectiveSidebar, ground: effectiveGround ?? undefined, material }),
    [analyzedLabel, analyzedHex, harmony, spot, effectiveSidebar, effectiveGround, material],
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

  const setupCode = React.useMemo(() => {
    if (!yours && !themePreset && palette === BASE_THEME.id && harmony === DEFAULT_COLOR_HARMONY && !sidebar && !ground && glass) {
      return [
        `import { BASE_THEME, applyTheme } from '@acaprino/sigrid'`,
        ``,
        `applyTheme(document.documentElement, { theme: BASE_THEME, scheme: 'light' })`,
      ].join('\n')
    }
    return lookConfigSnippet({
      themePreset,
      palette,
      color: seedHex,
      harmony,
      spot,
      sidebar: effectiveSidebar === 'tenue' ? null : effectiveSidebar,
      ground: effectiveGround,
      tone,
      shape,
      density,
      glass,
    })
  }, [yours, themePreset, palette, seedHex, harmony, spot, sidebar, effectiveSidebar, ground, effectiveGround, tone, shape, density, glass])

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
  const ownGround = isAccentColor(effectiveGround)
  const galleryHarmony: ColorHarmony | null = harmonyMode === 'preset' ? null : harmonyMode
  const isCurrentSeed = analyzedHex.toLowerCase() === seedHex.toLowerCase()
  const activeTitle = yours ? `Your colours (${seedHex.toUpperCase()})` : activeDef.label
  const activeSubtitle = presetMeta?.pair ?? (palette === BASE_THEME.id ? 'Pure neutral gray baseline' : 'Custom palette recipe')

  return (
    <Section
      id="themes-colors"
      title="Palettes & OKLCH Generator"
      unframed
      note="Pick a curated theme preset with live harmony and glass previews, or click any colour in the active theme to inspect its 12-step OKLCH scale and contrast."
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
            <TabsList aria-label="Themes and Color generator views">
              <TabsTrigger value="themes">
                <Icon name="appearance" />
                <span>Palettes</span>
              </TabsTrigger>
              <TabsTrigger value="generator">
                <Icon name="colors" />
                <span>Color generator</span>
              </TabsTrigger>
            </TabsList>

            <Switch checked={glass} onCheckedChange={onGlass} animated={animated}>
              Glass
            </Switch>
          </Cluster>
        </div>

        {/* ———— TAB 1: THEMES (Curated presets, live harmony/glass preview, theme colours strip) ———— */}
        <TabsContent value="themes">
          <Column gap="lg">
            {/* Active theme colour set: every colour in the theme is clickable to inspect in Tab 2 */}
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-raised p-4">
              <Cluster justify="between" gap="sm" wrap>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Cluster gap="xs" wrap>
                    <span className="text-sm font-semibold text-ink">{activeTitle}</span>
                    <Badge variant="secondary">{HARMONY_SHORT[harmony]}</Badge>
                    <Badge variant="outline">{glass ? 'Glass' : 'Solid'}</Badge>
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

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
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
                        className="flex h-11 w-full items-end justify-between bg-(--sw-bg) px-2 py-1.5 font-mono text-2xs font-medium uppercase text-(--sw-fg) tabular-nums"
                      >
                        <span className="truncate">{sw.hex}</span>
                        <Icon name="moveRight" className="size-3 shrink-0 opacity-70 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                      </span>
                      <span className="flex min-w-0 flex-col px-2 py-1.5">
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
                  <Heading level={2} size="small">Theme presets</Heading>
                  <Text variant="note">
                    Switch Harmony to preview every preset across colour-wheel modes, or keep Preset to use each theme&apos;s curated default.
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
                selected={yours ? null : palette}
                label="Choose a curated palette"
                scheme={scheme}
                tone={tone}
                harmony={galleryHarmony}
                material={material}
                onTheme={selectPreset}
              />
            </Column>

            {/* Single unified theme recipe (no duplicate controls) */}
            <div className="grid gap-4 rounded-lg border border-line bg-raised p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Column gap="xs">
                <span className="text-xs font-medium text-ink-soft">Tone</span>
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
              </Column>

              <Column gap="xs">
                <span className="text-xs font-medium text-ink-soft">Sidebar</span>
                <ToggleGroup
                  aria-label="Sidebar surface"
                  value={effectiveSidebar}
                  onValueChange={(next) => {
                    if (isSidebarKind(next)) forkToCustom({ sidebar: next })
                  }}
                  animated={animated}
                >
                  {SIDEBAR_KINDS.map((kind) => (
                    <ToggleGroupItem key={kind} value={kind} className="whitespace-nowrap">
                      {SIDEBAR_LABELS[kind]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Column>

              <Column gap="xs">
                <span className="text-xs font-medium text-ink-soft">Spot colour</span>
                <Cluster gap="xs" wrap>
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
              </Column>

              <Column gap="xs">
                <span className="text-xs font-medium text-ink-soft">Surface tint</span>
                <Cluster gap="xs" wrap>
                  <Button
                    size="sm"
                    variant={!ownGround ? 'secondary' : 'outline'}
                    onClick={() => forkToCustom({ ground: 'neutral' })}
                  >
                    Neutral
                  </Button>
                  <ColorPicker
                    aria-label="Custom surface tint"
                    size="sm"
                    // design-check-ignore-next-line color-value: default warm paper tint when enabling custom ground
                    value={ownGround ? effectiveGround : '#fff8e7'}
                    swatches={COLORS}
                    triggerLabel={ownGround ? undefined : 'Tint'}
                    animated={animated}
                    onValueChange={(hex) => forkToCustom({ ground: hex })}
                  />
                </Cluster>
              </Column>
            </div>

            {/* Live Light & Dark preview panels showing Glass transparency ON vs OFF */}
            <Column gap="sm">
              <Heading level={2} size="small">Light &amp; dark preview</Heading>
              <div className="grid gap-4 lg:grid-cols-2">
                <SchemePreviewPanel
                  label="Light"
                  panelScheme="light"
                  vars={lightVars}
                  harmony={harmony}
                  sidebarKind={effectiveSidebar}
                  glass={glass}
                  animated={animated}
                />
                <SchemePreviewPanel
                  label="Dark"
                  panelScheme="dark"
                  vars={darkVars}
                  harmony={harmony}
                  sidebarKind={effectiveSidebar}
                  glass={glass}
                  animated={animated}
                />
              </div>
            </Column>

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
                    <span className="text-xs font-medium text-ink-soft">Colours from active theme ({activeTitle})</span>
                    <Button variant="ghost" size="xs" onClick={() => setTab('themes')}>
                      Switch theme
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

                {/* Promote the analyzed colour into the active theme */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-raised p-3.5">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium text-ink">{analyzedLabel}</span>
                    <span className="font-mono text-2xs uppercase text-ink-mute tabular-nums">
                      {analyzedHex} · {isCurrentSeed ? 'Active theme seed' : 'Preview only — apply below to update theme'}
                    </span>
                  </div>
                  <Cluster gap="xs" wrap>
                    <Button
                      size="sm"
                      disabled={isCurrentSeed}
                      onClick={() => {
                        forkToCustom({ color: analyzedHex })
                        setInspected(null)
                        setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as theme seed`)
                      }}
                    >
                      Use as theme seed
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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        forkToCustom({ ground: analyzedHex })
                        setLiveStatus(`Applied ${analyzedHex.toUpperCase()} as surface tint`)
                      }}
                    >
                      Use as tint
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
                      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg border border-line bg-raised p-2.5 text-start touch-area transition-colors outline-hidden hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                    >
                      <span
                        style={{ '--role-bg': card.bg, '--role-fg': card.fg } as React.CSSProperties}
                        className={`flex items-center justify-between gap-2 rounded-md bg-(--role-bg) px-2.5 py-1.5 text-xs font-medium text-(--role-fg) ${
                          card.bordered ? 'border border-line' : ''
                        }`}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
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
