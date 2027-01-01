// Root icon pack and rendering settings context: an app picks one icon pack for its whole interface at the root
// (`IconProvider`), keeping `<Icon name="…" />`, `kindIcon`, `MorphIcon` and every built-in control's chrome (chevrons,
// checks, sort arrows, drag grips) on the same set and rendering parameters (`strokeWidth`, `cap`, `join`,
// `secondaryOpacity`, `secondaryTone`). Without `IconProvider` (or with `pack={undefined}`), Sigrid renders its
// built-in `DREAMDIVER_ICONS` pack.
// Axiom (no cross-pack fallback): once pack X is chosen, every semantic icon and chrome glyph MUST belong to pack X
// itself — never falling back to `DREAMDIVER_ICONS` or another pack.
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react'
import type { IconName } from '../icons'
import { IconStyleContext, type ActiveIconStyle, type Glyph } from './glyph'

/** Internal control chrome drawings rendered directly as `<svg>` without `Icon`'s wrapper `<span>`. */
export const CHROME_GLYPH_NAMES = [
  'arrowDown',
  'arrowRight',
  'arrowUp',
  'check',
  'chevronDown',
  'chevronLeft',
  'chevronRight',
  'chevronUp',
  'circle',
  'emphasizedCheck',
  'fileText',
  'gripVertical',
  'link',
  'mail',
  'maximize',
  'refresh',
  'search',
  'textAlignLeft',
] as const

export type ChromeGlyphName = (typeof CHROME_GLYPH_NAMES)[number]

/** Stroke widths an app or a person can choose, on the 24px vector grid (a stroke scales with the icon: 2 draws ~1.33px at 16px). */
export const ICON_STROKE_PRESETS = [1, 1.25, 1.5, 1.75, 2, 2.25] as const
/**
 * Supported numeric range for a chosen outline icon stroke width, in 24px viewBox units. There is no default: with no
 * choice, each set keeps the stroke its author drew it with.
 */
export const ICON_STROKE_LIMITS = { min: 1, max: 2.5, step: 0.25 } as const

/** Terminal cap choices for stroke-rendered icon packs (`'round'`, `'butt'` or `'square'`). */
export const ICON_STROKE_CAPS = ['round', 'butt', 'square'] as const
export type IconStrokeCap = (typeof ICON_STROKE_CAPS)[number]

/** Corner join choices for stroke-rendered icon packs (`'round'`, `'miter'` or `'bevel'`). */
export const ICON_STROKE_JOINS = ['round', 'miter', 'bevel'] as const
export type IconStrokeJoin = (typeof ICON_STROKE_JOINS)[number]

/** Supported numeric range for secondary layer opacity in two-tone, duotone, duocolor and bulk icon styles. */
export const ICON_SECONDARY_OPACITY_LIMITS = { min: 0.1, max: 0.8, step: 0.05 } as const

/** Colour roles for secondary layers in two-tone, duotone, duocolor and bulk icon styles. */
export const ICON_SECONDARY_TONES = ['current', 'accent', 'spot', 'muted'] as const
export type IconSecondaryTone = (typeof ICON_SECONDARY_TONES)[number]

export function isIconStrokeCap(value: unknown): value is IconStrokeCap {
  return typeof value === 'string' && (ICON_STROKE_CAPS as readonly string[]).includes(value)
}

export function isIconStrokeJoin(value: unknown): value is IconStrokeJoin {
  return typeof value === 'string' && (ICON_STROKE_JOINS as readonly string[]).includes(value)
}

export function isIconSecondaryTone(value: unknown): value is IconSecondaryTone {
  return typeof value === 'string' && (ICON_SECONDARY_TONES as readonly string[]).includes(value)
}

/**
 * Live rendering parameters shared across Sigrid's official icon packs (`IconProvider`, `applyIconSettings`, and
 * `ThemePreset.iconSettings`). Every field is optional; omitted fields preserve each icon pack's native geometry.
 */
export interface IconSettings {
  /** One outline stroke width for every stroke-rendered icon, on the 24px grid (1 to 2.5). Omit to keep the stroke each set was drawn with. */
  readonly strokeWidth?: number | null | undefined
  /** Terminal line-cap override for stroke-rendered icon packs. Omit to preserve each pack's native cap. */
  readonly cap?: IconStrokeCap | null | undefined
  /** Corner line-join override for stroke-rendered icon packs. Omit to preserve each pack's native join. */
  readonly join?: IconStrokeJoin | null | undefined
  /** Secondary layer opacity (0.1 to 0.8) for two-tone, duotone, duocolor and bulk styles. Omit for the pack's native opacity. */
  readonly secondaryOpacity?: number | null | undefined
  /** Secondary layer colour role for two-tone, duotone, duocolor and bulk styles (`'current'` monochrome by default). */
  readonly secondaryTone?: IconSecondaryTone | null | undefined
}

const EMPTY_ICON_SETTINGS: Readonly<IconSettings> = {}

function clampStep(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  const clamped = Math.min(max, Math.max(min, Math.round(value * 100) / 100))
  return clamped
}

/** Validates and normalizes untrusted icon rendering settings, returning `undefined` when every field uses its default. */
export function readIconSettings(value: unknown): IconSettings | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  const raw = value as Record<string, unknown>
  const strokeWidth = clampStep(raw['strokeWidth'], ICON_STROKE_LIMITS.min, ICON_STROKE_LIMITS.max)
  const cap = isIconStrokeCap(raw['cap']) ? raw['cap'] : undefined
  const join = isIconStrokeJoin(raw['join']) ? raw['join'] : undefined
  const secondaryOpacity = clampStep(raw['secondaryOpacity'], ICON_SECONDARY_OPACITY_LIMITS.min, ICON_SECONDARY_OPACITY_LIMITS.max)
  const secondaryTone = isIconSecondaryTone(raw['secondaryTone']) && raw['secondaryTone'] !== 'current' ? raw['secondaryTone'] : undefined
  const next: IconSettings = {
    ...(strokeWidth !== undefined ? { strokeWidth } : {}),
    ...(cap ? { cap } : {}),
    ...(join ? { join } : {}),
    ...(secondaryOpacity !== undefined ? { secondaryOpacity } : {}),
    ...(secondaryTone ? { secondaryTone } : {}),
  }
  return Object.keys(next).length > 0 ? next : undefined
}

export function normalizeSecondaryTone(tone: IconSecondaryTone | null | undefined): 'accent' | 'spot' | 'muted' | null {
  if (tone === 'accent' || tone === 'spot' || tone === 'muted') return tone
  return null
}

/** CSS custom properties written by `applyIconSettings` (alongside `--font-icon-stroke`). */
export const ICON_SETTING_VARIABLES = [
  '--icon-cap-override',
  '--icon-join-override',
  '--icon-secondary-opacity',
] as const

function syncProperty(el: HTMLElement, name: string, value: string | null): void {
  const current = el.style.getPropertyValue(name)
  if (value !== null && value !== '') {
    if (current !== value) el.style.setProperty(name, value)
  } else if (current !== '') {
    el.style.removeProperty(name)
  }
}

function syncFlagAttribute(el: HTMLElement, attr: string, enabled: boolean): void {
  if (enabled) {
    if (!el.hasAttribute(attr)) el.setAttribute(attr, '')
  } else if (el.hasAttribute(attr)) {
    el.removeAttribute(attr)
  }
}

function syncValueAttribute(el: HTMLElement, attr: string, value: string | null): void {
  if (value !== null) {
    if (el.getAttribute(attr) !== value) el.setAttribute(attr, value)
  } else if (el.hasAttribute(attr)) {
    el.removeAttribute(attr)
  }
}

/**
 * Applies or clears shared icon rendering parameters (`strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone`)
 * on a root or scoped element without redundant style invalidations.
 */
export function applyIconSettings(el: HTMLElement, settings?: IconSettings | null): void {
  const stroke = settings?.strokeWidth != null
    ? clampStep(settings.strokeWidth, ICON_STROKE_LIMITS.min, ICON_STROKE_LIMITS.max)
    : undefined
  const cap = isIconStrokeCap(settings?.cap) ? settings.cap : null
  const join = isIconStrokeJoin(settings?.join) ? settings.join : null
  const secOpacity = settings?.secondaryOpacity != null
    ? clampStep(settings.secondaryOpacity, ICON_SECONDARY_OPACITY_LIMITS.min, ICON_SECONDARY_OPACITY_LIMITS.max)
    : undefined
  const secTone = normalizeSecondaryTone(settings?.secondaryTone)

  syncProperty(el, '--font-icon-stroke', stroke !== undefined ? String(stroke) : null)
  syncProperty(el, '--icon-cap-override', cap)
  syncProperty(el, '--icon-join-override', join)
  syncProperty(el, '--icon-secondary-opacity', secOpacity !== undefined ? String(secOpacity) : null)
  syncFlagAttribute(el, 'data-icon-sec-opacity', secOpacity !== undefined)
  syncValueAttribute(el, 'data-icon-sec-tone', secTone)
}

/**
 * A complete, self-contained 24px icon pack for `IconProvider`: maps every semantic `IconName` and every toolkit
 * `ChromeGlyphName` natively from its own set, with zero cross-pack fallback to `DREAMDIVER_ICONS` or any other pack.
 */
export interface IconPack {
  /** Stable identifier of the pack (for example `'dreamdiver'`, `'lucide'` or `'omakase'`). */
  readonly id: string
  /** Display name of the pack (for example `'Dreamdiver'`, `'Lucide'` or `'Omakase'`). */
  readonly label: string
  /** Semantic drawings keyed by every `IconName`. */
  readonly icons: Readonly<Record<IconName, Glyph>>
  /** Optional solid/filled variants of semantic icons from the same pack (e.g. active bottom-tab icons). */
  readonly filled?: Partial<Readonly<Record<IconName, Glyph>>> | undefined
  /** Internal control chrome drawings (chevrons, checks, grips, sort arrows, item kinds). */
  readonly chrome: Readonly<Record<ChromeGlyphName, Glyph>>
}

const IconPackContext = createContext<IconPack | null>(null)
const IconSettingsContext = createContext<Readonly<IconSettings>>(EMPTY_ICON_SETTINGS)

export interface IconProviderProps extends IconSettings {
  /** The icon pack drawn by `Icon` and the toolkit's controls inside this subtree. Absent: `DREAMDIVER_ICONS`. */
  pack?: IconPack | undefined
  children: ReactNode
}

/**
 * Sets the icon pack and optional rendering parameters (`strokeWidth`, `cap`, `join`, `secondaryOpacity`,
 * `secondaryTone`) for an app at its root (`DREAMDIVER_ICONS` by default, or an optional official pack such as
 * `OMAKASE_ICONS` from `@acaprino/sigrid/icons-omakase`). `<Icon name="…" />`, `kindIcon`, `MorphIcon` and internal
 * toolkit controls (including portaled selects, menus, dialogs and tooltips) inherit the choice together.
 */
export function IconProvider({
  pack,
  strokeWidth,
  cap,
  join,
  secondaryOpacity,
  secondaryTone,
  children,
}: IconProviderProps) {
  const parentSettings = useContext(IconSettingsContext)
  const parentPack = useContext(IconPackContext)

  const resolvedPack = pack ?? parentPack
  const merged = useMemo<Readonly<IconSettings>>(() => {
    const nextStroke = strokeWidth === null
      ? undefined
      : strokeWidth !== undefined
        ? clampStep(strokeWidth, ICON_STROKE_LIMITS.min, ICON_STROKE_LIMITS.max)
        : parentSettings.strokeWidth
    const nextCap = cap === null ? undefined : isIconStrokeCap(cap) ? cap : parentSettings.cap
    const nextJoin = join === null ? undefined : isIconStrokeJoin(join) ? join : parentSettings.join
    const nextSecOpacity = secondaryOpacity === null
      ? undefined
      : secondaryOpacity !== undefined
        ? clampStep(secondaryOpacity, ICON_SECONDARY_OPACITY_LIMITS.min, ICON_SECONDARY_OPACITY_LIMITS.max)
        : parentSettings.secondaryOpacity
    const nextSecTone = secondaryTone === null
      ? undefined
      : isIconSecondaryTone(secondaryTone)
        ? (secondaryTone === 'current' ? undefined : secondaryTone)
        : parentSettings.secondaryTone
    if (
      nextStroke === undefined &&
      nextCap === undefined &&
      nextJoin === undefined &&
      nextSecOpacity === undefined &&
      nextSecTone === undefined
    ) {
      return EMPTY_ICON_SETTINGS
    }
    return {
      ...(nextStroke !== undefined ? { strokeWidth: nextStroke } : {}),
      ...(nextCap !== undefined ? { cap: nextCap } : {}),
      ...(nextJoin !== undefined ? { join: nextJoin } : {}),
      ...(nextSecOpacity !== undefined ? { secondaryOpacity: nextSecOpacity } : {}),
      ...(nextSecTone !== undefined ? { secondaryTone: nextSecTone } : {}),
    }
  }, [
    strokeWidth,
    cap,
    join,
    secondaryOpacity,
    secondaryTone,
    parentSettings.strokeWidth,
    parentSettings.cap,
    parentSettings.join,
    parentSettings.secondaryOpacity,
    parentSettings.secondaryTone,
  ])

  const activeStyle = useMemo<ActiveIconStyle | null>(() => {
    if (merged === EMPTY_ICON_SETTINGS) return null
    const vars: Record<string, string> = {}
    if (merged.strokeWidth != null) vars['--local-icon-stroke'] = String(merged.strokeWidth)
    if (merged.cap) vars['--local-icon-cap'] = merged.cap
    if (merged.join) vars['--local-icon-join'] = merged.join
    if (merged.secondaryOpacity != null) vars['--local-icon-secondary-opacity'] = String(merged.secondaryOpacity)
    const secTone = normalizeSecondaryTone(merged.secondaryTone)
    return {
      style: vars as CSSProperties,
      ...(merged.secondaryOpacity != null ? { secOpacity: '' } : {}),
      ...(secTone ? { secTone } : {}),
    }
  }, [merged])

  return (
    <IconPackContext.Provider value={resolvedPack}>
      <IconSettingsContext.Provider value={merged}>
        <IconStyleContext.Provider value={activeStyle}>{children}</IconStyleContext.Provider>
      </IconSettingsContext.Provider>
    </IconPackContext.Provider>
  )
}

/** Internal reader returning the active override pack, or `null` when using the built-in `DREAMDIVER_ICONS` default. */
export function useActiveIconPack(): IconPack | null {
  return useContext(IconPackContext)
}

/** The active icon rendering settings inherited from the nearest `IconProvider` (`{}` when using pack/theme defaults). */
export function useIconSettings(): Readonly<IconSettings> {
  return useContext(IconSettingsContext)
}
