// Chromatic surface and region variants strictly bound to the active Palette and Harmony.
// Components never pick an arbitrary out-of-palette `#rrggbb` fill: instead, a surface or chrome region (`Sidebar`,
// `DropdownMenuContent`, `TitleBar`, `Toolbar`, `Menubar`, `StatusBar`, `BottomTabs`, `Drawer`, `Rail`, `Card`,
// `Panel`, `Inspector`, `PopoverContent`, `SheetContent`) chooses a palette/harmony role (`surface`, `primary`, `spot`,
// `harmony-1..4`) and modulates its tonality via named presets (`lighter`, `classic`, `soft`, `darker`) or continuous
// `grade` (-100..+100) and `saturation` (0..200) dials while preserving WCAG >= 4.5:1 text contrast in both schemes.
import type * as React from 'react'
import { warnDevOnce } from './dev-warn'
import { FIXED, STATUS, toHex } from '../theme-engine'

/** Palette and harmony roles available to component `tint` variants. */
export const PALETTE_ROLES = ['surface', 'primary', 'spot', 'harmony-1', 'harmony-2', 'harmony-3', 'harmony-4'] as const
export type PaletteRole = (typeof PALETTE_ROLES)[number]

/** Chromatic palette and harmony roles available to control `color` overrides (`Button`, `Badge`, `Switch`, `Slider`, etc.). */
export const CONTROL_PALETTE_ROLES = ['primary', 'spot', 'harmony-1', 'harmony-2', 'harmony-3', 'harmony-4'] as const
export type ControlPaletteRole = (typeof CONTROL_PALETTE_ROLES)[number]

/** Canonical tonal presets for component surfaces (`subtle` aliases `lighter`, `deep` aliases `darker`). */
export const CANONICAL_TINT_SHADES = ['lighter', 'classic', 'soft', 'darker'] as const
export type CanonicalTintShade = (typeof CANONICAL_TINT_SHADES)[number]

/** Accepted named tonal presets for `tint` and `TintSpec.shade`. */
export const TINT_SHADES = ['lighter', 'classic', 'soft', 'darker', 'subtle', 'deep'] as const
export type TintShade = (typeof TINT_SHADES)[number]

/** Distinctive application regions for which every `ThemePreset` declares a predefined tonality (`ThemePreset.tints`). */
export const THEME_TINT_REGIONS = ['sidebar', 'titleBar', 'menu', 'toolbar', 'statusBar', 'card'] as const
export type ThemeTintRegion = (typeof THEME_TINT_REGIONS)[number]

/** Allowed continuous gradation range (`-100` darkest .. `0` classic .. `+100` lightest). */
export const TINT_GRADE_RANGE = [-100, 100] as const

/** Allowed continuous chromatic saturation percentage (`0` neutral gray .. `100` balanced .. `200` vivid palette saturation). */
export const TINT_SATURATION_RANGE = [0, 200] as const

/** Structured chromatic variant descriptor bound to the active Palette and Harmony. */
export interface TintSpec {
  /** Active palette/harmony role supplying the hue (`'surface'` by default, or `'primary'` when saturating/softening). */
  readonly role?: PaletteRole | undefined
  /** Named tonal preset (`'lighter'`/`'subtle'`, `'classic'`, `'soft'`, `'darker'`/`'deep'`). */
  readonly shade?: TintShade | undefined
  /** Continuous lightness gradation (`-100` darkest .. `0` classic .. `+100` lightest). Overrides `shade`'s default grade. */
  readonly grade?: number | undefined
  /** Continuous chromatic saturation (`0` neutral .. `100` balanced .. `200` vivid). Overrides `shade`'s default saturation. */
  readonly saturation?: number | undefined
}

/** Value accepted by the `tint` prop on surface and chrome components and by `ThemePreset.tints`. */
export type ComponentTint = TintShade | PaletteRole | TintSpec

/** Predefined or customized tonalities per distinctive region on a `ThemePreset`. */
export type ThemeRegionTints = Readonly<Record<ThemeTintRegion, ComponentTint>>

/** Normalized chromatic tint with resolved mode, role, canonical shade, grade and saturation. */
export interface NormalizedTint {
  readonly mode: 'classic' | 'toned'
  readonly role: PaletteRole
  readonly shade: CanonicalTintShade
  readonly grade: number
  readonly saturation: number
}

/** Root DOM attributes and CSS custom properties emitted by `tintAttrs`. */
export type TintAttrs = {
  'data-tint'?: 'classic' | 'toned'
  'data-tint-role'?: PaletteRole
  'data-tint-shade'?: CanonicalTintShade
  'data-tint-region'?: ThemeTintRegion
  style?: React.CSSProperties
}

export type BaseSurfaceSlot = 'paper' | 'sidebar' | 'raised'

export const DEFAULT_THEME_TINTS: ThemeRegionTints = {
  sidebar: 'classic',
  titleBar: 'classic',
  menu: 'classic',
  toolbar: 'classic',
  statusBar: 'classic',
  card: 'classic',
}

const REGION_BASE_SURFACE: Readonly<Record<ThemeTintRegion, BaseSurfaceSlot>> = {
  sidebar: 'sidebar',
  titleBar: 'paper',
  menu: 'raised',
  toolbar: 'paper',
  statusBar: 'paper',
  card: 'raised',
}

const TINT_VAR_KEYS = [
  'paper-l', 'paper-d',
  'paper2-l', 'paper2-d',
  'raised-l', 'raised-d',
  'sel-l', 'sel-d',
  'ink-l', 'ink-d',
  'soft-l', 'soft-d',
  'mute-l', 'mute-d',
  'line-l', 'line-d',
  'input-l', 'input-d',
  'edge-l', 'edge-d',
  'accent-l', 'accent-d',
  'asoft-l', 'asoft-d',
  'mark-l', 'mark-d',
  'place-l', 'place-d',
  'mark-fg-l', 'mark-fg-d',
  'on-accent-l', 'on-accent-d',
  'dest-l', 'dest-d',
  'dest-soft-l', 'dest-soft-d',
  'ok-l', 'ok-d',
  'ok-soft-l', 'ok-soft-d',
  'warn-l', 'warn-d',
  'warn-soft-l', 'warn-soft-d',
  'info-l', 'info-d',
  'info-soft-l', 'info-soft-d',
] as const

/** Root attribute listing space-separated `ThemeTintRegion`s that have an active non-classic theme-level tint. */
export const THEME_REGION_TINT_ATTR = 'data-region-tints'

/** All CSS custom properties written by `applyThemeRegionTints`, registered in `THEME_VARIABLES` so `copyTheme` syncs portals. */
export const THEME_REGION_TINT_VARIABLES: readonly string[] = THEME_TINT_REGIONS.flatMap((region) =>
  TINT_VAR_KEYS.map((key) => `--region-${region}-${key}`),
)

// Contrast-verified neutral anchors computed in OKLCH (`C = 0`) so zero literal hex literals appear in source.
const WHITE_ANCHOR = toHex({ L: 0.992, C: 0, h: 0 })
const LIGHT_NEUTRAL_MID = toHex({ L: 0.955, C: 0, h: 0 })
const LIGHT_FLOOR_ANCHOR = toHex({ L: 0.904, C: 0, h: 0 })
const DARK_CEIL_ANCHOR = toHex({ L: 0.252, C: 0, h: 0 })
const DARK_NEUTRAL_MID = toHex({ L: 0.185, C: 0, h: 0 })
const DARK_FLOOR_ANCHOR = toHex({ L: 0.105, C: 0, h: 0 })

const INK_ON_LIGHT = toHex({ L: 0.175, C: 0, h: 0 })
const SOFT_ON_LIGHT = toHex({ L: 0.305, C: 0, h: 0 })
const MUTE_ON_LIGHT = toHex({ L: 0.395, C: 0, h: 0 })
const WHITE_LABEL = toHex({ L: 1, C: 0, h: 0 })

const INK_ON_DARK = toHex({ L: 0.965, C: 0, h: 0 })
const SOFT_ON_DARK = toHex({ L: 0.885, C: 0, h: 0 })
const MUTE_ON_DARK = toHex({ L: 0.79, C: 0, h: 0 })
const DARK_LABEL = toHex({ L: 0.17, C: 0, h: 0 })

/** True when `value` is a valid `PaletteRole`. */
export function isPaletteRole(value: unknown): value is PaletteRole {
  return (PALETTE_ROLES as readonly unknown[]).includes(value)
}

/** True when `value` is a chromatic control `ControlPaletteRole` (`'primary' | 'spot' | 'harmony-1..4'`). */
export function isControlPaletteRole(value: unknown): value is ControlPaletteRole {
  return (CONTROL_PALETTE_ROLES as readonly unknown[]).includes(value)
}

/** True when `value` is a named `TintShade`. */
export function isTintShade(value: unknown): value is TintShade {
  return (TINT_SHADES as readonly unknown[]).includes(value)
}

/** True when `value` is one of the six `ThemeTintRegion` identifiers. */
export function isThemeTintRegion(value: unknown): value is ThemeTintRegion {
  return (THEME_TINT_REGIONS as readonly unknown[]).includes(value)
}

function canonicalShade(shade: TintShade): CanonicalTintShade {
  if (shade === 'subtle') return 'lighter'
  if (shade === 'deep') return 'darker'
  return shade
}

function shadeDefaults(shade: CanonicalTintShade): { readonly grade: number; readonly saturation: number } {
  switch (shade) {
    case 'lighter':
      return { grade: 42, saturation: 95 }
    case 'classic':
      return { grade: 0, saturation: 100 }
    case 'soft':
      return { grade: -16, saturation: 105 }
    case 'darker':
      return { grade: -76, saturation: 120 }
  }
}

function clamp(value: number, [min, max]: readonly [number, number]): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}

function inferShade(grade: number, role: PaletteRole, saturation: number): CanonicalTintShade {
  if (grade >= 20) return 'lighter'
  if (grade <= -46) return 'darker'
  if (grade <= -8 || (role !== 'surface' && saturation >= 85 && grade < 0)) return 'soft'
  return 'classic'
}

/**
 * Normalizes any `ComponentTint` into `{ mode, role, shade, grade, saturation }`.
 * Rejects arbitrary hex strings or unknown tokens (with a one-time dev warning) so components stay strictly within
 * the active Palette and Harmony.
 */
export function normalizeTint(tint: ComponentTint | null | undefined): NormalizedTint | null {
  if (tint === undefined || tint === null) return null
  if (typeof tint === 'string') {
    if (isTintShade(tint)) {
      const shade = canonicalShade(tint)
      if (shade === 'classic') {
        return { mode: 'classic', role: 'surface', shade: 'classic', grade: 0, saturation: 100 }
      }
      const defaults = shadeDefaults(shade)
      const role: PaletteRole = shade === 'soft' ? 'primary' : 'surface'
      return { mode: 'toned', role, shade, grade: defaults.grade, saturation: defaults.saturation }
    }
    if (isPaletteRole(tint)) {
      if (tint === 'surface') {
        return { mode: 'classic', role: 'surface', shade: 'classic', grade: 0, saturation: 100 }
      }
      return { mode: 'toned', role: tint, shade: 'classic', grade: 0, saturation: 100 }
    }
    warnDevOnce(`tint:invalid:${tint}`, `[sigrid] Invalid tint "${tint}". Component tints must use a palette/harmony role (${PALETTE_ROLES.join(', ')}) or tonal shade (${TINT_SHADES.join(', ')}), never a raw colour.`)
    return null
  }
  if (typeof tint !== 'object' || Array.isArray(tint)) {
    warnDevOnce(`tint:type:${String(tint)}`, `[sigrid] Invalid tint value "${String(tint)}"; expected a TintShade, PaletteRole, or TintSpec object.`)
    return null
  }
  if (tint.role === undefined && tint.shade === undefined && tint.grade === undefined && tint.saturation === undefined) {
    return null
  }

  if (tint.role !== undefined && !isPaletteRole(tint.role)) {
    warnDevOnce(`tint:role:${String(tint.role)}`, `[sigrid] Invalid tint role "${String(tint.role)}"; expected one of ${PALETTE_ROLES.join(', ')}.`)
    return null
  }
  if (tint.shade !== undefined && !isTintShade(tint.shade)) {
    warnDevOnce(`tint:shade:${String(tint.shade)}`, `[sigrid] Invalid tint shade "${String(tint.shade)}"; expected one of ${TINT_SHADES.join(', ')}.`)
    return null
  }
  if (tint.grade !== undefined && (typeof tint.grade !== 'number' || !Number.isFinite(tint.grade))) {
    warnDevOnce(`tint:grade:${String(tint.grade)}`, `[sigrid] Invalid tint grade "${String(tint.grade)}"; expected a finite number in [-100, 100].`)
  }
  if (tint.saturation !== undefined && (typeof tint.saturation !== 'number' || !Number.isFinite(tint.saturation))) {
    warnDevOnce(`tint:saturation:${String(tint.saturation)}`, `[sigrid] Invalid tint saturation "${String(tint.saturation)}"; expected a finite number in [0, 200].`)
  }

  const baseShade = tint.shade ? canonicalShade(tint.shade) : undefined
  const baseDefaults = baseShade ? shadeDefaults(baseShade) : { grade: 0, saturation: 100 }
  const grade = typeof tint.grade === 'number' && Number.isFinite(tint.grade) ? clamp(tint.grade, TINT_GRADE_RANGE) : baseDefaults.grade
  const saturation =
    typeof tint.saturation === 'number' && Number.isFinite(tint.saturation) ? clamp(tint.saturation, TINT_SATURATION_RANGE) : baseDefaults.saturation
  const role: PaletteRole =
    tint.role ??
    (baseShade === 'soft' || (tint.saturation !== undefined && saturation > 100) ? 'primary' : 'surface')
  const shade = baseShade && tint.grade === undefined ? baseShade : inferShade(grade, role, saturation)
  const isClassicSurface = role === 'surface' && grade === 0 && saturation === 100
  return {
    mode: isClassicSurface ? 'classic' : 'toned',
    role,
    shade: isClassicSurface ? 'classic' : shade,
    grade,
    saturation,
  }
}

function buildSchemeVars(
  resolved: NormalizedTint,
  scheme: 'light' | 'dark',
  surface: BaseSurfaceSlot,
): Readonly<Record<string, string>> {
  const end = scheme === 'light' ? 'l' : 'd'
  const { role, grade, saturation } = resolved
  const baseVar = `var(--color-base-${surface === 'sidebar' ? 'sidebar' : surface})`
  const tintLightVar = `var(--color-tint-${role}-light)`
  const tintDarkVar = `var(--color-tint-${role}-dark)`

  // Determine whether this surface renders in light polarity or dark polarity in the given scheme.
  const lightPolarity = scheme === 'light' ? grade >= -45 : grade > 55

  let paper: string
  if (scheme === 'light' && lightPolarity) {
    // Same-polarity light surface: blend smoothly from the theme's own surface within the WCAG-safe L >= 0.904 band.
    const graded =
      grade === 0
        ? baseVar
        : grade > 0
          ? `color-mix(in oklab, ${baseVar}, ${WHITE_ANCHOR} ${Math.round((grade / 100) * 84)}%)`
          : `color-mix(in oklab, ${baseVar}, ${LIGHT_FLOOR_ANCHOR} ${Math.round((Math.abs(grade) / 45) * 78)}%)`
    if (role === 'surface') {
      paper =
        saturation === 100
          ? graded
          : saturation < 100
            ? `color-mix(in oklab, ${graded}, ${LIGHT_NEUTRAL_MID} ${Math.round((1 - saturation / 100) * 76)}%)`
            : `color-mix(in oklab, ${graded}, ${tintLightVar} ${Math.round(((saturation - 100) / 100) * 52)}%)`
    } else {
      const t = (grade + 45) / 145
      const baseShare = 38 - t * 16
      const mix = Math.min(82, Math.max(0, Math.round(baseShare * (saturation / 100))))
      paper = mix === 0 ? `color-mix(in oklab, ${graded}, ${LIGHT_NEUTRAL_MID} 60%)` : `color-mix(in oklab, ${graded}, ${tintLightVar} ${mix}%)`
    }
  } else if (scheme === 'dark' && !lightPolarity) {
    // Same-polarity dark surface: blend smoothly from the theme's own dark surface within the WCAG-safe L <= 0.252 band.
    const graded =
      grade === 0
        ? baseVar
        : grade < 0
          ? `color-mix(in oklab, ${baseVar}, ${DARK_FLOOR_ANCHOR} ${Math.round((Math.abs(grade) / 100) * 82)}%)`
          : `color-mix(in oklab, ${baseVar}, ${DARK_CEIL_ANCHOR} ${Math.round((grade / 55) * 78)}%)`
    if (role === 'surface') {
      paper =
        saturation === 100
          ? graded
          : saturation < 100
            ? `color-mix(in oklab, ${graded}, ${DARK_NEUTRAL_MID} ${Math.round((1 - saturation / 100) * 76)}%)`
            : `color-mix(in oklab, ${graded}, ${tintDarkVar} ${Math.round(((saturation - 100) / 100) * 56)}%)`
    } else {
      const mix = Math.min(86, Math.max(0, Math.round(38 * (saturation / 100))))
      paper = mix === 0 ? `color-mix(in oklab, ${graded}, ${DARK_NEUTRAL_MID} 60%)` : `color-mix(in oklab, ${graded}, ${tintDarkVar} ${mix}%)`
    }
  } else if (!lightPolarity) {
    // Inverted dark-polarity surface inside Light mode (e.g. `tint="darker"` sidebar, menu or top bar).
    const t = Math.max(0, Math.min(1, (grade + 100) / 55))
    const anchor = toHex({ L: 0.138 + t * 0.108, C: 0, h: 0 })
    const mix = Math.min(90, Math.max(0, Math.round((role === 'surface' ? 24 : 46) * (saturation / 100))))
    paper = mix === 0 ? anchor : `color-mix(in oklab, ${anchor}, ${tintDarkVar} ${mix}%)`
  } else {
    // Inverted light-polarity surface inside Dark mode (`grade > +55`).
    const t = Math.max(0, Math.min(1, (grade - 55) / 45))
    const anchor = toHex({ L: 0.916 + t * 0.074, C: 0, h: 0 })
    const mix = Math.min(82, Math.max(0, Math.round((role === 'surface' ? 16 : 30) * (saturation / 100))))
    paper = mix === 0 ? anchor : `color-mix(in oklab, ${anchor}, ${tintLightVar} ${mix}%)`
  }

  const inkTint = Math.min(14, Math.round(7 * (saturation / 100)))
  const softRole = role === 'surface' ? 'primary' : role
  if (lightPolarity) {
    return {
      [`paper-${end}`]: paper,
      [`paper2-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_LIGHT} 3.5%)`,
      [`raised-${end}`]: `color-mix(in oklab, ${paper}, ${WHITE_LABEL} 46%)`,
      [`sel-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_LIGHT} 6.2%)`,
      [`ink-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${INK_ON_LIGHT}, ${tintDarkVar} ${inkTint}%)` : INK_ON_LIGHT,
      [`soft-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${SOFT_ON_LIGHT}, ${tintDarkVar} ${inkTint}%)` : SOFT_ON_LIGHT,
      [`mute-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${MUTE_ON_LIGHT}, ${tintDarkVar} ${inkTint}%)` : MUTE_ON_LIGHT,
      [`line-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_LIGHT} 11%)`,
      // The resting field border; under `controls: 'strong'` theme.css takes the edge below in its place (3:1).
      [`input-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_LIGHT} 22%)`,
      // `control-edge` on a toned surface: halfway to the ink holds 3:1 on its paper, raised and selected row (WCAG 1.4.11).
      [`edge-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_LIGHT} 50%)`,
      [`accent-${end}`]: 'var(--color-tint-accent-on-light)',
      [`asoft-${end}`]: `color-mix(in oklab, ${WHITE_LABEL}, var(--color-tint-${softRole}-light) 42%)`,
      [`mark-${end}`]: 'var(--color-tint-mark-on-light)',
      [`place-${end}`]: 'var(--color-tint-place-on-light)',
      [`mark-fg-${end}`]: 'var(--color-tint-mark-on-light-fg)',
      [`on-accent-${end}`]: WHITE_LABEL,
      [`dest-${end}`]: FIXED.light.destructive,
      [`dest-soft-${end}`]: FIXED.light['destructive-soft'],
      [`ok-${end}`]: STATUS.light.success,
      [`ok-soft-${end}`]: STATUS.light['success-soft'],
      [`warn-${end}`]: STATUS.light.warning,
      [`warn-soft-${end}`]: STATUS.light['warning-soft'],
      [`info-${end}`]: STATUS.light.info,
      [`info-soft-${end}`]: STATUS.light['info-soft'],
    }
  }
  return {
    [`paper-${end}`]: paper,
    [`paper2-${end}`]: `color-mix(in oklab, ${paper}, ${DARK_FLOOR_ANCHOR} 22%)`,
    [`raised-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_DARK} 4.5%)`,
    [`sel-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_DARK} 8.5%)`,
    [`ink-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${INK_ON_DARK}, ${tintLightVar} ${inkTint}%)` : INK_ON_DARK,
    [`soft-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${SOFT_ON_DARK}, ${tintLightVar} ${inkTint}%)` : SOFT_ON_DARK,
    [`mute-${end}`]: inkTint > 0 ? `color-mix(in oklab, ${MUTE_ON_DARK}, ${tintLightVar} ${inkTint}%)` : MUTE_ON_DARK,
    [`line-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_DARK} 12%)`,
    [`input-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_DARK} 24%)`,
    [`edge-${end}`]: `color-mix(in oklab, ${paper}, ${INK_ON_DARK} 50%)`,
    [`accent-${end}`]: 'var(--color-tint-accent-on-dark)',
    [`asoft-${end}`]: `color-mix(in oklab, ${DARK_NEUTRAL_MID}, var(--color-tint-${softRole}-dark) 58%)`,
    [`mark-${end}`]: 'var(--color-tint-mark-on-dark)',
    [`place-${end}`]: 'var(--color-tint-place-on-dark)',
    [`mark-fg-${end}`]: 'var(--color-tint-mark-on-dark-fg)',
    [`on-accent-${end}`]: DARK_LABEL,
    [`dest-${end}`]: FIXED.dark.destructive,
    [`dest-soft-${end}`]: FIXED.dark['destructive-soft'],
    [`ok-${end}`]: STATUS.dark.success,
    [`ok-soft-${end}`]: STATUS.dark['success-soft'],
    [`warn-${end}`]: STATUS.dark.warning,
    [`warn-soft-${end}`]: STATUS.dark['warning-soft'],
    [`info-${end}`]: STATUS.dark.info,
    [`info-soft-${end}`]: STATUS.dark['info-soft'],
  }
}

function buildPrefixedTintVariables(resolved: NormalizedTint, prefix: string, surface: BaseSurfaceSlot): Record<string, string> {
  const lightVars = buildSchemeVars(resolved, 'light', surface)
  const darkVars = buildSchemeVars(resolved, 'dark', surface)
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(lightVars)) out[`--${prefix}${k}`] = v
  for (const [k, v] of Object.entries(darkVars)) out[`--${prefix}${k}`] = v
  return out
}

export interface TintAttrsOptions {
  /** Theme region slot (`sidebar`, `titleBar`, `menu`, `toolbar`, `statusBar`, `card`) inherited when `tint` is omitted. */
  readonly region?: ThemeTintRegion | undefined
  /** Base surface token blended in same-polarity gradations. Defaults to the region's surface or `'paper'`. */
  readonly surface?: BaseSurfaceSlot | undefined
  /** Existing inline `style` merged after generated `--tint-*` custom properties. */
  readonly style?: React.CSSProperties | undefined
}

/**
 * Computes the DOM attributes and dual-scheme CSS custom properties for a component's `tint` prop (and optional
 * theme-level `region` inheritance). Pure and scheme-independent: Light and Dark variables are written together and
 * switched instantaneously in CSS via `--own-light` / `--own-dark`.
 */
export function tintAttrs(tint: ComponentTint | null | undefined, options: TintAttrsOptions = {}): TintAttrs {
  const { region, style } = options
  const surface = options.surface ?? (region ? REGION_BASE_SURFACE[region] : 'paper')
  const resolved = normalizeTint(tint)
  if (!resolved) {
    return {
      ...(region ? { 'data-tint-region': region } : {}),
      ...(style ? { style } : {}),
    }
  }
  if (resolved.mode === 'classic') {
    return {
      'data-tint': 'classic',
      'data-tint-role': resolved.role,
      'data-tint-shade': 'classic',
      ...(region ? { 'data-tint-region': region } : {}),
      ...(style ? { style } : {}),
    }
  }
  const vars = buildPrefixedTintVariables(resolved, 'tint-', surface)
  return {
    'data-tint': 'toned',
    'data-tint-role': resolved.role,
    'data-tint-shade': resolved.shade,
    ...(region ? { 'data-tint-region': region } : {}),
    style: (style ? { ...vars, ...style } : vars) as React.CSSProperties,
  }
}

/**
 * Writes (or clears) predefined/customized theme-level region tints (`--region-<region>-*` and `data-region-tints`)
 * onto a theme scope element. Consumed by `applyThemePreset` and copied across portals by `copyTheme`.
 */
export function applyThemeRegionTints(el: HTMLElement, tints?: Partial<ThemeRegionTints> | null): void {
  const activeRegions: ThemeTintRegion[] = []
  for (const region of THEME_TINT_REGIONS) {
    const resolved = tints ? normalizeTint(tints[region]) : null
    const prefix = `region-${region}-`
    if (resolved && resolved.mode === 'toned') {
      activeRegions.push(region)
      const vars = buildPrefixedTintVariables(resolved, prefix, REGION_BASE_SURFACE[region])
      for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v)
    } else {
      for (const key of TINT_VAR_KEYS) el.style.removeProperty(`--${prefix}${key}`)
    }
  }
  if (activeRegions.length > 0) {
    el.setAttribute(THEME_REGION_TINT_ATTR, activeRegions.join(' '))
  } else {
    el.removeAttribute(THEME_REGION_TINT_ATTR)
  }
}
