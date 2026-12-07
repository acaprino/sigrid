// Interactive OKLCH Colors generator tightly linked with Theme gallery: enter or pick any seed hex to generate
// a contrast-verified 12-step OKLCH scale, semantic theme roles, Light/Dark previews, shareable URL, and code;
// or load any built-in Theme gallery preset to inspect, customize, and fork it.
import * as React from 'react'
import {
  BASE_THEME,
  COLOR_HARMONIES,
  COLORS,
  COLOR_NAMES,
  SIDEBAR_KINDS,
  TONE_PRESETS,
  apca,
  colorTheme,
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
  themeVariables,
  toHex,
  tokensFor,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type Oklch,
  type SidebarKind,
  type ThemeDef,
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
  Select,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type SelectGroup,
  type SelectOption,
} from '../src/primitives'
import { CopyButton } from '../src/components'
import { NavItem, NavList } from '../src/layout'
import {
  PRESET_META,
  THEMES,
  YOURS,
  isThemeId,
  lookConfigSnippet,
  themeById,
  type Spot,
  type ThemeId,
} from './look-state'
import { Section, useShowcaseLinks } from './parts'

/* ———— OKLCH 12-step seed scale (mirrors src/hues.ts for any arbitrary #rrggbb hex) ———— */

const LADDER: Readonly<Record<ThemeScheme, readonly number[]>> = {
  light: [0.988, 0.955, 0.94, 0.915, 0.895, 0.87, 0.78, 0.63],
  dark: [0.205, 0.235, 0.27, 0.29, 0.31, 0.33, 0.4, 0.53],
}
const CURVE = [0.05, 0.12, 0.2, 0.3, 0.38, 0.46, 0.6, 0.8] as const
const GRAY_CURVE = [0.5, 0.8, 1, 1, 1, 1, 1, 1] as const
const VIVID_DEPTH: Readonly<Record<ThemeScheme, number>> = { light: -0.02, dark: 0.015 }
const TONE_CHROMA: Readonly<Record<TonePreset, number>> = { calm: 0.45, balanced: 1, vivid: 1.55 }
const CONTRAST_MARGIN = 0.03
const WHITE = '#ffffff'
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

  // Anchor the elevated swatch to the step closest in perceptual lightness to the input seed;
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

type ThemeSelectOption = SelectOption & { swatches: readonly string[] }

function SwatchMiniStrip({ swatches }: { swatches: readonly string[] }) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-9 shrink-0 overflow-hidden rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)">
      {swatches.map((hex, index) => (
        <span
          key={index}
          className="flex-1 bg-(--sw)"
          style={{ '--sw': hex } as React.CSSProperties}
        />
      ))}
    </span>
  )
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
  sidebarLabel,
  animated,
}: {
  label: string
  panelScheme: ThemeScheme
  vars: Record<string, string>
  harmony: ColorHarmony
  sidebarLabel: string
  animated: boolean
}) {
  const [nav, setNav] = React.useState<'inbox' | 'today'>('inbox')
  const [checked, setChecked] = React.useState(true)
  const [enabled, setEnabled] = React.useState(true)
  const harmonyDots = Array.from({ length: HARMONY_COUNT[harmony] }, (_, i) => vars[`--color-harmony-${i + 1}`] ?? vars['--color-primary'] ?? COLORS[10])

  return (
    <div
      data-generator-preview={panelScheme}
      data-primary-free=""
      data-surface-free=""
      style={vars as React.CSSProperties}
      className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-paper text-ink shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <Cluster gap="xs" wrap={false}>
          <Icon name={panelScheme === 'dark' ? 'moon' : 'sun'} className="size-3.5 text-ink-mute" />
          <span className="text-sm font-semibold text-ink">{label}</span>
          <span className="text-2xs text-ink-mute">· {sidebarLabel}</span>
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

      {/* 4-column Variants preview table (Sigrid button roles in live hover/pressed states) */}
      <div className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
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

      {/* Compact real-chrome app preview: sidebar + raised card surface */}
      <div className="grid min-w-0 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-1 border-b border-line bg-sidebar-paper p-2.5 text-sidebar-ink sm:border-e sm:border-b-0">
          <NavList aria-label={`${label} preview navigation`} tone="sidebar" animated={animated}>
            <NavItem current={nav === 'inbox'} onClick={() => setNav('inbox')} icon={<Icon name="inbox" />} end={<Count value={4} />}>
              Inbox
            </NavItem>
            <NavItem current={nav === 'today'} onClick={() => setNav('today')} icon={<Icon name="date" />}>
              Today
            </NavItem>
          </NavList>
        </div>
        <div className="min-w-0 bg-paper p-3">
          <div className="flex flex-col gap-2.5 rounded-lg bg-raised p-3 shadow-xs">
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

export type ColorsGeneratorProps = {
  theme: ThemeId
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
  animated: boolean
  shareUrl: string
  onTheme: (next: ThemeId) => void
  onColor: (next: string) => void
  onHarmony: (next: ColorHarmony) => void
  onSpot: (next: Spot) => void
  onSidebar: (next: SidebarKind | null) => void
  onGround: (next: string | null) => void
  onTone: (next: ThemeTone | null) => void
}

export function ColorsGenerator({
  theme,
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
  animated,
  shareUrl,
  onTheme,
  onColor,
  onHarmony,
  onSpot,
  onSidebar,
  onTone,
}: ColorsGeneratorProps) {
  const link = useShowcaseLinks()
  const yours = theme === YOURS
  const presetMeta = !yours ? PRESET_META.get(theme) : undefined
  const activeDef = React.useMemo<ThemeDef>(
    () =>
      yours
        ? colorTheme({
            id: YOURS,
            label: 'Your colours',
            color,
            harmony,
            spot,
            sidebar: sidebar ?? undefined,
            ground: ground ?? undefined,
          })
        : themeById(theme),
    [yours, color, harmony, spot, sidebar, ground, theme],
  )
  const seedHex = React.useMemo(
    () => (yours ? color : (themeVariables({ theme: activeDef, scheme: 'light' })['--color-primary'] ?? activeColor)),
    [yours, color, activeDef, activeColor],
  )
  const effectiveSidebar: SidebarKind = sidebar ?? activeDef.sidebar ?? 'tenue'
  const toneName = tonePresetOf(tone)

  // Draft text for the base hex field so partial typing never flickers or rejects mid-edit.
  const [hexDraft, setHexDraft] = React.useState(seedHex.toUpperCase())
  const [lastSyncedHex, setLastSyncedHex] = React.useState(seedHex)
  if (seedHex !== lastSyncedHex) {
    setLastSyncedHex(seedHex)
    setHexDraft(seedHex.toUpperCase())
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

  // Picking or tweaking any colour/theme knob forks cleanly into the live custom theme.
  const forkToCustom = React.useCallback(
    (patch: { color?: string; harmony?: ColorHarmony; spot?: Spot; sidebar?: SidebarKind }) => {
      if (!yours) {
        onColor(patch.color ?? seedHex)
        if (patch.sidebar === undefined && activeDef.sidebar && activeDef.sidebar !== 'tenue') {
          onSidebar(activeDef.sidebar)
        }
      }
      if (patch.color !== undefined) onColor(patch.color)
      if (patch.harmony !== undefined) onHarmony(patch.harmony)
      if ('spot' in patch) onSpot(patch.spot)
      if (patch.sidebar !== undefined) onSidebar(patch.sidebar)
      onTheme(YOURS)
    },
    [yours, seedHex, activeDef.sidebar, onColor, onHarmony, onSpot, onSidebar, onTheme],
  )

  const handleHexChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    setHexDraft(raw)
    const parsed = parseHexInput(raw)
    if (parsed) forkToCustom({ color: parsed })
  }

  const handleHexBlur = () => {
    const parsed = parseHexInput(hexDraft)
    if (parsed) {
      setHexDraft(parsed.toUpperCase())
      if (parsed !== seedHex) forkToCustom({ color: parsed })
    } else {
      setHexDraft(seedHex.toUpperCase())
    }
  }

  const scale = React.useMemo(() => seedScale(seedHex, toneName, scaleScheme), [seedHex, toneName, scaleScheme])

  const resolvedDef = React.useMemo<ThemeDef>(
    () => ({ ...activeDef, harmony, ...(sidebar ? { sidebar } : {}) }),
    [activeDef, harmony, sidebar],
  )
  const lightTokens = React.useMemo(
    () => tokensFor(resolvedDef, 'light', tone),
    [resolvedDef, tone],
  )
  const darkTokens = React.useMemo(
    () => tokensFor(resolvedDef, 'dark', tone),
    [resolvedDef, tone],
  )
  const lightVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'light', tone, harmony, sidebar, ground }),
    [activeDef, tone, harmony, sidebar, ground],
  )
  const darkVars = React.useMemo(
    () => themeVariables({ theme: activeDef, scheme: 'dark', tone, harmony, sidebar, ground }),
    [activeDef, tone, harmony, sidebar, ground],
  )
  const activeTokens = scaleScheme === 'dark' ? darkTokens : lightTokens

  const harmonyDots = React.useMemo(() => {
    const map = {} as Record<ColorHarmony, readonly string[]>
    for (const mode of COLOR_HARMONIES) {
      const vars = themeVariables({
        theme: colorTheme({ id: `gen-${mode}`, label: mode, color: seedHex, harmony: mode, spot }),
        scheme: scaleScheme,
        tone,
        harmony: mode,
      })
      map[mode] = Array.from({ length: HARMONY_COUNT[mode] }, (_, i) => vars[`--color-harmony-${i + 1}`] ?? seedHex)
    }
    return map
  }, [seedHex, spot, scaleScheme, tone])

  const { presetTop, presetGroups } = React.useMemo(() => {
    const swatchesOf = (def: ThemeDef) => {
      const vars = themeVariables({ theme: def, scheme, tone, harmony })
      return [vars['--color-sidebar-paper'], vars['--color-primary'], vars['--color-spot']].filter((x): x is string => Boolean(x))
    }
    const clean: ThemeSelectOption[] = []
    const bold: ThemeSelectOption[] = []
    const soft: ThemeSelectOption[] = []
    const top: ThemeSelectOption[] = [
      { value: YOURS, label: `Your colours (${seedHex.toUpperCase()})`, swatches: swatchesOf(activeDef) },
    ]
    for (const def of THEMES) {
      const swatches = swatchesOf(def)
      if (def.id.endsWith('-clean')) clean.push({ value: def.id, label: def.label, swatches })
      else if (def.id.endsWith('-bold')) bold.push({ value: def.id, label: def.label, swatches })
      else if (def.id.endsWith('-soft')) soft.push({ value: def.id, label: def.label, swatches })
      else top.push({ value: def.id, label: def.label, swatches })
    }
    const groups: SelectGroup<ThemeSelectOption>[] = [
      { label: 'Theme gallery · Clean', options: clean },
      { label: 'Theme gallery · Bold', options: bold },
      { label: 'Theme gallery · Soft', options: soft },
    ].filter((g) => g.options.length > 0)
    return { presetTop: top, presetGroups: groups }
  }, [scheme, tone, harmony, seedHex, activeDef])

  const setupCode = React.useMemo(() => {
    if (!yours && presetMeta) {
      const toneLine = toneName !== 'vivid' ? `, tone: presetTone('${toneName}')` : ''
      const toneImport = toneName !== 'vivid' ? ', presetTone' : ''
      return [
        `import { applyTheme, paletteTheme${toneImport} } from '@acaprino/sigrid'`,
        ``,
        `// Preset from Theme gallery: ${presetMeta.label}`,
        `const theme = paletteTheme({ seed: '${presetMeta.seed}', combo: '${presetMeta.combo}' })`,
        ``,
        `applyTheme(document.documentElement, { theme${toneLine} })`,
      ].join('\n')
    }
    if (!yours && theme === BASE_THEME.id) {
      return [
        `import { BASE_THEME, applyTheme } from '@acaprino/sigrid'`,
        ``,
        `applyTheme(document.documentElement, { theme: BASE_THEME })`,
      ].join('\n')
    }
    return lookConfigSnippet({
      theme: YOURS,
      color: seedHex,
      harmony,
      spot,
      sidebar,
      ground,
      tone,
      shape,
      density,
    })
  }, [yours, presetMeta, theme, toneName, seedHex, harmony, spot, sidebar, ground, tone, shape, density])

  const scaleArrayCode = React.useMemo(
    () => JSON.stringify(scale.steps, null, 2),
    [scale.steps],
  )

  const cssTokensCode = React.useMemo(() => {
    const block = (selector: string, vars: Record<string, string>) => [
      `${selector} {`,
      ...EXPORT_CSS_KEYS.filter((key) => vars[`--color-${key}`]).map(
        (key) => `  --color-${key}: ${vars[`--color-${key}`]};`,
      ),
      `}`,
    ]
    return [...block(':root', lightVars), '', ...block('[data-scheme="dark"]', darkVars)].join('\n')
  }, [lightVars, darkVars])

  const autoSpot = React.useMemo(() => spotOf({ color: seedHex, harmony }), [seedHex, harmony])
  const ownSpot = isAccentColor(spot)
  const spotMode = spot === null ? 'none' : ownSpot ? 'custom' : 'auto'

  const semanticCards = React.useMemo(() => {
    const c = activeTokens.colors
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
  }, [activeTokens])

  return (
    <Section
      id="colors-generator"
      title="Colors generator"
      unframed
      note="Start from any hex colour to build a 12-step OKLCH scale and live Sigrid theme, or load any preset from Theme gallery to inspect and fork it."
    >
      <span className="sr-only" aria-live="polite">{liveStatus}</span>

      {/* 1. Asymmetric top controls: 280px picker column + fluid presets & theme recipe column */}
      <div className="grid gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start">
        {/* Left column: base hex input, inline 2D picker, info switch, shareable Copy URL */}
        <Column gap="md">
          <Column gap="xs">
            <label htmlFor="colors-generator-hex" className="text-xs font-medium text-ink-soft">
              Enter base colour
            </label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute start-2.5 z-10 size-4 rounded-sm bg-(--seed) outline-1 -outline-offset-1 outline-(--image-outline)"
                style={{ '--seed': seedHex } as React.CSSProperties}
              />
              <Input
                id="colors-generator-hex"
                mono
                value={hexDraft}
                onChange={handleHexChange}
                onBlur={handleHexBlur}
                spellCheck={false}
                autoComplete="off"
                placeholder="#00857A"
                className="ps-9 uppercase tabular-nums"
              />
            </div>
          </Column>

          <ColorPicker
            inline
            swatches={[]}
            aria-label="Base colour picker"
            value={seedHex}
            animated={animated}
            onValueChange={(hex) => forkToCustom({ color: hex })}
          />

          <Switch checked={showInfo} onCheckedChange={setShowInfo} animated={animated}>
            Display colors info
          </Switch>

          <CopyButton
            variant="default"
            size="default"
            showLabel
            label="Copy URL"
            value={shareUrl}
            animated={animated}
            className="w-full justify-center"
          />
        </Column>

        {/* Right column: Theme gallery link/selector, 18 preset pills, and live Theme recipe */}
        <Column gap="lg">
          {/* Bidirectional Theme gallery bridge */}
          <Column gap="xs">
            <label htmlFor="colors-generator-theme" className="text-xs font-medium text-ink-soft">
              Linked theme
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-52 flex-1">
                <Select<ThemeSelectOption>
                  id="colors-generator-theme"
                  options={presetTop}
                  groups={presetGroups}
                  value={theme}
                  animated={animated}
                  onValueChange={(next) => {
                    if (next === YOURS || isThemeId(next)) {
                      onTheme(next)
                      if (next !== YOURS) onSidebar(null)
                    }
                  }}
                  renderMark={(option) => <SwatchMiniStrip swatches={option.swatches} />}
                />
              </div>
              <Button variant="outline" size="default" asChild>
                <a {...link('foundations', 'theme-gallery')}>
                  <Icon name="colors" />
                  <span>Open Theme gallery</span>
                  <Icon name="moveRight" className="rtl:rotate-180" />
                </a>
              </Button>
            </div>
          </Column>

          {/* 18 named Sigrid presets (Mantine-style quick pills with color dot) */}
          <Column gap="xs">
            <span className="text-xs font-medium text-ink-soft">Presets</span>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((hex) => {
                const name = COLOR_NAMES[hex]
                const selected = yours && seedHex.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => forkToCustom({ color: hex })}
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

          {/* Theme recipe: turn any colour straight into a full Sigrid theme */}
          <div className="grid gap-4 rounded-lg border border-line bg-raised p-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-soft">Harmony</span>
              <ToggleGroup
                aria-label="Colour harmony"
                value={harmony}
                onValueChange={(next) => {
                  if (isColorHarmony(next)) forkToCustom({ harmony: next })
                }}
                animated={animated}
                className="grid w-full grid-cols-2 sm:inline-flex sm:w-fit sm:self-start"
              >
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
            </div>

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

            <div className="flex flex-col gap-1.5 sm:col-span-2">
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
            </div>
          </div>
        </Column>
      </div>

      {/* 2. Signature 12-step OKLCH ribbon with elevated base swatch & click-to-copy */}
      <Column gap="sm">
        <Cluster justify="between" gap="sm" wrap>
          <Column gap="xs">
            <Heading level={2} size="small">12-step OKLCH scale</Heading>
            <Text variant="note">
              Click any swatch to copy its hex · highlighted tile marks where <span className="font-mono uppercase">{seedHex}</span> lands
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

      {/* 3. Resolved semantic tokens & verified WCAG/APCA contrast */}
      <Column gap="sm">
        <Cluster justify="between" gap="xs" wrap>
          <Heading level={2} size="small">Semantic roles ({scaleScheme})</Heading>
          <Text variant="note">
            {activeTokens.corrected.length > 0
              ? `Auto-adjusted for contrast: ${activeTokens.corrected.join(', ')}`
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

      {/* 4. Variants & live Light / Dark theme preview side-by-side */}
      <Column gap="sm">
        <Heading level={2} size="small">Variants &amp; theme preview</Heading>
        <div className="grid gap-4 lg:grid-cols-2">
          <SchemePreviewPanel
            label="Light"
            panelScheme="light"
            vars={lightVars}
            harmony={harmony}
            sidebarLabel={`${SIDEBAR_LABELS[effectiveSidebar]} sidebar`}
            animated={animated}
          />
          <SchemePreviewPanel
            label="Dark"
            panelScheme="dark"
            vars={darkVars}
            harmony={harmony}
            sidebarLabel={`${SIDEBAR_LABELS[effectiveSidebar]} sidebar`}
            animated={animated}
          />
        </div>
      </Column>

      {/* 5. Copy-ready code blocks */}
      <Column gap="md">
        <GeneratorCodeBlock
          title="Usage with Sigrid (src/look.ts)"
          code={setupCode}
          animated={animated}
        />
        <GeneratorCodeBlock
          title={exportTab === 'array' ? `12-step OKLCH array (${scaleScheme})` : 'Resolved CSS tokens'}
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
    </Section>
  )
}
