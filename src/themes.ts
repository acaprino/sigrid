/**
 * The theme and the font on an element: how a choice (a theme definition in a scheme, with its own colours, a tone or a
 * palette; a font) becomes CSS variables and attributes. Parametric: the app passes its own theme definitions. The
 * blocks of `styles/theme.css` carry `BASE_THEME` for the first paint before the app sets its chosen theme.
 */
import { DENSITY_VARIABLES } from './density'
import { groundSurfacesFor } from './color-palette'
import { ACTION_DISPLAY_ATTR, syncThemeActionDisplay } from './internal/action-display'
import { ICON_SETTING_VARIABLES } from './internal/icon-pack'
import { THEME_REGION_MATERIAL_ATTR, THEME_REGION_TINT_ATTR, THEME_REGION_TINT_VARIABLES } from './internal/tint'
import { DEFAULT_FONT, DISPLAY_FONT, FONTS, SYNTAX_ROLES, SYSTEM_FONT, isActionDisplay, isColorHarmony, isSidebarKind } from './theme-catalog'
import type { ColorHarmony, FontDef, FontId, SidebarKind, Surfaces, ThemeDef } from './theme-catalog'
import { GLASS_VARIABLES, fromHex, isAccentColor, presetTone, themeTokens } from './theme-engine'
import type { OwnTheme, ThemeScheme, ThemeTokens, ThemeTone } from './theme-engine'

export type { ThemeScheme } from './theme-engine'

/** A theme in one of the two schemes: what is seen. */
export interface ThemePick {
  readonly theme: ThemeDef
  readonly scheme: ThemeScheme
  /** The user's own colours on top of this theme (an accent, and how the rest follows); absent or null, the theme as it is. */
  readonly own?: OwnTheme | null
  /** The tone of the colors (more or less saturated, lighter or darker); absent or null, as the theme was designed. */
  readonly tone?: ThemeTone | null
  /** Optional colour-wheel harmony override (`monochromatic`, `complementary`, `analogous`, `tetradic`). */
  readonly harmony?: ColorHarmony | null
  /** Optional sidebar surface style override (`tenue`, `piena`, `scura`). */
  readonly sidebar?: SidebarKind | null
  /** Optional surface tint override (`'neutral'` for pure grays or `#rrggbb` for a ground hue tint). */
  readonly ground?: string | null
}

function withLookInputs(def: ThemeDef, pick: Pick<ThemePick, 'harmony' | 'sidebar' | 'ground'>): ThemeDef {
  let next = def
  if (isColorHarmony(pick.harmony)) next = { ...next, harmony: pick.harmony }
  if (isSidebarKind(pick.sidebar)) next = { ...next, sidebar: pick.sidebar }
  if (pick.ground === 'neutral' || isAccentColor(pick.ground)) {
    if (next.surfaces) {
      const a = fromHex(next.surfaces.light.accent)
      const built = groundSurfacesFor(a.h, a.C >= 0.02, pick.ground, {
        light: { accent: next.surfaces.light.accent, fill: next.surfaces.light.fill },
        dark: { accent: next.surfaces.dark.accent, fill: next.surfaces.dark.fill },
      })
      const keep = (src: Surfaces, dst: Surfaces): Surfaces => ({
        ...dst,
        ...(src.overlay !== undefined ? { overlay: src.overlay } : {}),
        ...(src.popover !== undefined ? { popover: src.popover } : {}),
        ...(src.input !== undefined ? { input: src.input } : {}),
      })
      next = { ...next, surfaces: { light: keep(next.surfaces.light, built.light), dark: keep(next.surfaces.dark, built.dark) } }
    } else if (pick.ground === 'neutral') {
      next = { ...next, chroma: 0, dark: { ...next.dark, tint: 'neutral' } }
    } else {
      const g = fromHex(pick.ground)
      next = { ...next, hue: g.h, chroma: Math.min(g.C, 0.012), dark: { ...next.dark, tint: 'theme' } }
    }
  }
  return next
}

/** Converges presets, saved overrides and palette inputs (`harmony`, `sidebar`, `ground`) into `themeTokens`. */
function tokensOf(pick: ThemePick): ThemeTokens {
  return themeTokens(withLookInputs(pick.theme, pick), pick.scheme, pick.own, pick.tone)
}

/**
 * A plain gray theme with no accent: the toolkit's baseline for the first paint and the names of the variables. In
 * light it stands on the bright ladder, the ground of the apps' colour palettes (`colorPalette`), so the first paint of an
 * app and its own theme share their page, sidebar and sheets (the owner, 2026-12-02).
 */
export const BASE_THEME: ThemeDef = { id: 'base', label: 'Base', hue: 0, chroma: 0, accent: [0, 0], sidebar: 'tenue', palette: 'mono', light: 'bright' }

/** The root attributes that carry the theme, look dials, font and density: another document that shows part of the app copies them (`copyTheme`). */
export const THEME_ATTRIBUTES = ['data-theme', 'data-scheme', 'data-sidebar', 'data-harmony', 'data-tone', 'data-keys', 'data-controls', 'data-selection', 'data-tabs', 'data-status-strip', 'data-attention', 'data-elevation', 'data-room', 'data-type-scale', 'data-text-smoothing', 'data-chrome', 'data-charts', 'data-nav-mark', 'data-nav-counts', 'data-row-actions', 'data-summary-when', ACTION_DISPLAY_ATTR, 'data-material', 'data-float', 'data-font', 'data-font-heading', 'data-font-numeric', 'data-density', 'data-icon-sec-opacity', 'data-icon-sec-tone', THEME_REGION_TINT_ATTR, THEME_REGION_MATERIAL_ATTR] as const

/** The optional look/material attributes written by a theme: cleared whenever the next theme omits or turns them off. */
const ASKED_ATTRIBUTES = ['data-keys', 'data-controls', 'data-selection', 'data-tabs', 'data-status-strip', 'data-attention', 'data-elevation', 'data-room', 'data-type-scale', 'data-text-smoothing', 'data-chrome', 'data-charts', 'data-nav-mark', 'data-nav-counts', 'data-row-actions', 'data-summary-when', 'data-material', 'data-float'] as const

/** The font variable, written by `applyFont`. */
export const FONT_VARIABLE = '--font-sans'
/** The monospace font variable, written by `applyThemePreset` when a theme ships a monospace override. */
export const MONO_FONT_VARIABLE = '--font-mono'
const FONT_ICON_STROKE_VARIABLE = '--font-icon-stroke'

/** The titles' font, weight and optional width stretch, written by `applyHeadingFont`; unset, titles use the interface font at 500. */
export const HEADING_FONT_VARIABLE = '--font-heading'
export const HEADING_WEIGHT_VARIABLE = '--font-heading-weight'
export const HEADING_STRETCH_VARIABLE = '--font-heading-stretch'
/** The same for display titles alone, written by `applyHeadingFont` with `displayOnly`. */
const DISPLAY_FONT_VARIABLE = '--font-poster'
const DISPLAY_STRETCH_VARIABLE = '--font-poster-stretch'

/** The numeric figures' font and optional width stretch, written by `applyNumericFont`; unset, figures inherit `--font-sans` with `tabular-nums`. */
export const NUMERIC_FONT_VARIABLE = '--font-numeric'
const FIGURE_FONT_VARIABLE = '--font-figure'
export const NUMERIC_STRETCH_VARIABLE = '--font-numeric-stretch'

/**
 * The names of the variables that `applyTheme`, `applyFont`, `applyHeadingFont`, `applyNumericFont` and `applyDensity`
 * write: they are the same for every theme, scheme and density, but for the surfaces of a glass page (`GLASS_VARIABLES`),
 * which only a glass theme writes.
 */
export const THEME_VARIABLES: readonly string[] = /* @__PURE__ */ listThemeVariables()

function listThemeVariables(): readonly string[] {
  const t = themeTokens(BASE_THEME, 'light')
  return [...Object.keys(t.colors).map((k) => `--color-${k}`), ...Object.keys(t.shape), ...GLASS_VARIABLES, ...THEME_REGION_TINT_VARIABLES, ...ICON_SETTING_VARIABLES, FONT_VARIABLE, MONO_FONT_VARIABLE, FONT_ICON_STROKE_VARIABLE, HEADING_FONT_VARIABLE, HEADING_WEIGHT_VARIABLE, HEADING_STRETCH_VARIABLE, NUMERIC_FONT_VARIABLE, NUMERIC_STRETCH_VARIABLE, FIGURE_FONT_VARIABLE, '--poster-size', '--poster-weight', '--poster-tracking', '--figure-size', '--figure-weight', '--figure-tracking', DISPLAY_FONT_VARIABLE, DISPLAY_STRETCH_VARIABLE, ...DENSITY_VARIABLES]
}

let variableNames: readonly string[] | undefined
/** `THEME_VARIABLES` for the toolkit's own code: listing them computes a theme, so they are listed when first asked for. */
export const themeVariableNames = (): readonly string[] => (variableNames ??= listThemeVariables())

export function isFontId(value: unknown): value is FontId {
  return value === SYSTEM_FONT.id || value === DISPLAY_FONT.id || FONTS.some((f) => f.id === value)
}
export function fontById(id: FontId): FontDef {
  if (id === SYSTEM_FONT.id) return SYSTEM_FONT
  if (id === DISPLAY_FONT.id) return DISPLAY_FONT
  return (FONTS as readonly FontDef[]).find((f) => f.id === id) ?? FONTS[0]
}

const THEME_VARS_CACHE_LIMIT = 64
const THEME_VARS_CACHE = new Map<string, Record<string, string>>()

/** The CSS variables of a theme in a scheme, as an inline style (the picker's thumbnails, or the root). */
export function themeVariables(pick: ThemePick): Record<string, string> {
  const cacheKey = JSON.stringify(pick)
  const cached = THEME_VARS_CACHE.get(cacheKey)
  if (cached) {
    THEME_VARS_CACHE.delete(cacheKey)
    THEME_VARS_CACHE.set(cacheKey, cached)
    return cached
  }
  const t = tokensOf(pick)
  const vars: Record<string, string> = { ...t.shape }
  for (const [k, v] of Object.entries(t.colors)) vars[`--color-${k}`] = v
  if (THEME_VARS_CACHE.size >= THEME_VARS_CACHE_LIMIT) {
    const oldest = THEME_VARS_CACHE.keys().next().value
    if (oldest !== undefined) THEME_VARS_CACHE.delete(oldest)
  }
  THEME_VARS_CACHE.set(cacheKey, vars)
  return vars
}

/** The least difference, in one channel of 255, that reads as another colour beside the first. */
const VISIBLE_STEP = 12

/**
 * True if the tone changes a colour of this theme, in this scheme, by an amount an eye can see. A theme with no hue
 * (the gray baseline) keeps every colour of the interface in every tone, and its data colours move by a few units of
 * 255: the three tones look the same. An app that offers the tone as a choice asks this first, so it never shows three
 * previews that are one and the same.
 */
export function toneHasEffect(pick: Omit<ThemePick, 'tone'>): boolean {
  const calm = tokensOf({ ...pick, tone: presetTone('calm') }).colors as Record<string, string>
  const vivid = tokensOf({ ...pick, tone: presetTone('vivid') }).colors as Record<string, string>
  const channels = (hex: string) => (/^#[0-9a-f]{6}/i.test(hex) ? [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) : null)
  return Object.keys(calm).some((name) => {
    const a = channels(calm[name]!)
    const b = channels(vivid[name] ?? '')
    // A colour not written as six hexadecimal digits is compared as it is written.
    if (!a || !b) return calm[name] !== vivid[name]
    return a.some((value, at) => Math.abs(value - b[at]!) >= VISIBLE_STEP)
  })
}

/** The mark on an element whose theme is being changed: under it nothing eases (theme.css). */
const THEME_SWAP_ATTR = 'data-theme-swap'

/**
 * A theme put over another changes every colour at once: for two frames the element is marked, and under the mark no
 * transition runs, so the controls do not fade after the page has already changed. Not on the first theme of an
 * element (nothing to change from), and not where there are no frames (a server, a test without them).
 */
function holdTransitions(el: HTMLElement): void {
  const frame = el.ownerDocument.defaultView?.requestAnimationFrame
  if (!frame || !el.hasAttribute('data-scheme')) return
  el.setAttribute(THEME_SWAP_ATTR, '')
  frame(() => frame(() => el.removeAttribute(THEME_SWAP_ATTR)))
}

/**
 * Puts a theme in a scheme on an element: the color and shape variables as an inline style, and the attributes
 * (`data-theme`, `data-scheme` and the shape ones). On the document root it also updates the browser bar's
 * color (`<meta name="theme-color">`) with the paper.
 */
export function applyTheme(el: HTMLElement, pick: ThemePick): void {
  const t = tokensOf(pick)
  // The same theme put again changes no colour: nothing to hold, and the mark would restyle everything under it twice.
  const colors = Object.entries(t.colors)
  if (el.getAttribute('data-scheme') !== t.scheme || el.getAttribute('data-theme') !== t.theme || colors.some(([k, v]) => el.style.getPropertyValue(`--color-${k}`) !== v)) holdTransitions(el)
  for (const [k, v] of colors) el.style.setProperty(`--color-${k}`, v)
  // A theme without its own colours of code leaves the toolkit's: those of a theme put here before are taken away.
  for (const role of SYNTAX_ROLES) if (!(`syntax-${role}` in t.colors)) el.style.removeProperty(`--color-syntax-${role}`)
  for (const [k, v] of Object.entries(t.shape)) el.style.setProperty(k, v)
  el.setAttribute('data-theme', t.theme)
  el.setAttribute('data-scheme', t.scheme)
  for (const [k, v] of Object.entries(t.attributes)) {
    if (k !== ACTION_DISPLAY_ATTR) el.setAttribute(k, v)
  }
  for (const name of ASKED_ATTRIBUTES) if (!(name in t.attributes)) el.removeAttribute(name)
  const themeActionDisplay = t.attributes[ACTION_DISPLAY_ATTR]
  syncThemeActionDisplay(el, isActionDisplay(themeActionDisplay) ? themeActionDisplay : null)
  for (const name of GLASS_VARIABLES) if (!(name in t.shape)) el.style.removeProperty(name)
  if (el === el.ownerDocument.documentElement) {
    for (const meta of el.ownerDocument.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) meta.content = t.colors['paper']!
  }
}

export interface FontOptions {
  /** Code font. Omit to keep the current face, pass null to restore the default. */
  readonly monoFont?: FontId | null | undefined
  /** A stroke for every stroke icon, on the 24px grid (it scales with the icon). Omit to keep the stroke each set was drawn with. */
  readonly iconStroke?: number
}

/** Puts the interface font and optional icon stroke on an element. The default face clears the font override. */
export function applyFont(el: HTMLElement, font: FontId, { iconStroke, monoFont }: FontOptions = {}): void {
  if (monoFont) el.style.setProperty(MONO_FONT_VARIABLE, fontById(monoFont).stack)
  else if (monoFont === null) el.style.removeProperty(MONO_FONT_VARIABLE)
  if (typeof iconStroke === 'number' && Number.isFinite(iconStroke) && iconStroke > 0) {
    el.style.setProperty(FONT_ICON_STROKE_VARIABLE, String(iconStroke))
  } else {
    el.style.removeProperty(FONT_ICON_STROKE_VARIABLE)
  }
  if (font === DEFAULT_FONT) {
    el.style.removeProperty(FONT_VARIABLE)
    el.removeAttribute('data-font')
    return
  }
  el.style.setProperty(FONT_VARIABLE, fontById(font).stack)
  el.setAttribute('data-font', font)
}

/** The weights a heading font may take (R7). */
export type HeadingWeight = 400 | 500 | 600 | 700 | 800

export interface DisplayType {
  readonly size?: 'compact' | 'poster' | 'hero'
  readonly weight?: HeadingWeight
  readonly tracking?: 'tight' | 'normal' | 'open'
  /**
   * The size of the one figure a screen is about (`Metric size="lg"`): `poster` up to 56px, `hero` up to 96px, for figures of a few
   * digits. It takes `weight` and `tracking` too. Absent, figures keep the type scale.
   */
  readonly figure?: 'poster' | 'hero'
}

/** Override the display role without resizing page titles or, unless `figure` asks for it, figures. Passing null restores the type scale. */
export function applyDisplayType(el: HTMLElement, display: DisplayType | null): void {
  const size = display?.size && { compact: '2rem', poster: 'clamp(2.25rem, 6vw, 3.5rem)', hero: 'clamp(2.5rem, 8vw, 5rem)' }[display.size]
  const tracking = display?.tracking && { tight: '-0.04em', normal: '0em', open: '0.04em' }[display.tracking]
  const weight = display?.weight && String(display.weight)
  const figure = display?.figure && { poster: 'clamp(2.75rem, 13vw, 3.5rem)', hero: 'clamp(3.5rem, 22vw, 6rem)' }[display.figure]
  const role = (name: string, values: Record<string, string | undefined>) => {
    for (const [key, value] of Object.entries(values)) {
      if (value) el.style.setProperty(`--${name}-${key}`, value)
      else el.style.removeProperty(`--${name}-${key}`)
    }
  }
  role('poster', { size, weight, tracking })
  role('figure', figure ? { size: figure, weight, tracking } : { size: undefined, weight: undefined, tracking: undefined })
}

export interface HeadingFontOptions {
  /** Limit this face to display titles, keeping the titles of pages, sections and cards in the interface font. */
  readonly displayOnly?: boolean | undefined
}

export interface NumericFontOptions {
  /** Limit this face to display figures, keeping table cells and small counts in the interface font. */
  readonly displayOnly?: boolean | undefined
  /** Optional `font-stretch` percentage (50%–200%, e.g. `'108%'`) for variable-width numeric faces such as `archivo`. */
  readonly stretch?: string | undefined
}

function validStretch(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!/^\d{2,3}(?:\.\d+)?%$/.test(trimmed)) return null
  const n = Number.parseFloat(trimmed)
  return Number.isFinite(n) && n >= 50 && n <= 200 ? trimmed : null
}

/**
 * Puts a font on the titles of an element (`Heading`, the `font-heading` class): `--font-heading`, its weight in
 * `--font-heading-weight`, optional width stretch in `--font-heading-stretch`, and `data-font-heading`. Passing `null`
 * clears the overrides so titles use the inherited heading role, which defaults to the interface font at 500. An
 * explicit font can use weights 400 through 800. With `displayOnly` the face and its stretch go to display titles
 * (`Heading size="display"`) alone and the other titles keep the interface font at `weight`; the weight of the display
 * title is then `applyDisplayType`'s.
 */
export function applyHeadingFont(el: HTMLElement, font: FontId | null, weight: HeadingWeight = 600, stretch?: string | null, { displayOnly = false }: HeadingFontOptions = {}): void {
  if (font === null) {
    el.style.removeProperty(DISPLAY_FONT_VARIABLE)
    el.style.removeProperty(DISPLAY_STRETCH_VARIABLE)
    el.style.removeProperty(HEADING_FONT_VARIABLE)
    el.style.removeProperty(HEADING_WEIGHT_VARIABLE)
    el.style.removeProperty(HEADING_STRETCH_VARIABLE)
    el.removeAttribute('data-font-heading')
    return
  }
  // `initial` unsets the role this call does not fill, so a scope never keeps the one of the scope around it.
  const face = fontById(font).stack
  const width = validStretch(stretch)
  el.style.setProperty(DISPLAY_FONT_VARIABLE, displayOnly ? face : 'initial')
  el.style.setProperty(DISPLAY_STRETCH_VARIABLE, displayOnly ? width ?? 'normal' : 'initial')
  el.style.setProperty(HEADING_FONT_VARIABLE, displayOnly ? 'initial' : face)
  el.style.setProperty(HEADING_WEIGHT_VARIABLE, String(weight))
  if (displayOnly) el.style.setProperty(HEADING_STRETCH_VARIABLE, 'initial')
  else if (width) el.style.setProperty(HEADING_STRETCH_VARIABLE, width)
  else el.style.removeProperty(HEADING_STRETCH_VARIABLE)
  el.setAttribute('data-font-heading', font)
}

/**
 * Puts a dedicated font on numeric figures (`Metric`, `Count`, `ProgressRing`, numeric `TableCell`, `Text numeric`,
 * `Chart`, `ItemRow` numeric facts/meta, `DayStrip` notes and `font-numeric`): writes `--font-numeric`, optional width
 * stretch in `--font-numeric-stretch`, and `data-font-numeric`. Passing `null` clears the override so figures inherit
 * the interface font (`--font-sans`) with `tabular-nums`.
 */
export function applyNumericFont(el: HTMLElement, font: FontId | null, { stretch, displayOnly }: NumericFontOptions = {}): void {
  if (displayOnly && font) el.style.setProperty(FIGURE_FONT_VARIABLE, fontById(font).stack)
  else el.style.removeProperty(FIGURE_FONT_VARIABLE)
  if (font === null) {
    el.style.removeProperty(NUMERIC_FONT_VARIABLE)
    el.style.removeProperty(NUMERIC_STRETCH_VARIABLE)
    el.removeAttribute('data-font-numeric')
    return
  }
  if (displayOnly) el.style.removeProperty(NUMERIC_FONT_VARIABLE)
  else el.style.setProperty(NUMERIC_FONT_VARIABLE, fontById(font).stack)
  const safeStretch = validStretch(stretch)
  if (safeStretch) el.style.setProperty(NUMERIC_STRETCH_VARIABLE, safeStretch)
  else el.style.removeProperty(NUMERIC_STRETCH_VARIABLE)
  el.setAttribute('data-font-numeric', font)
}

/** Copies the theme, font and density of one element onto another (separate windows copy those of the main one). */
export function copyTheme(from: HTMLElement, to: HTMLElement): void {
  for (const name of THEME_ATTRIBUTES) {
    const value = from.getAttribute(name)
    if (value === null) to.removeAttribute(name)
    else to.setAttribute(name, value)
  }
  for (const name of themeVariableNames()) {
    const value = from.style.getPropertyValue(name)
    if (value === '') to.style.removeProperty(name)
    else to.style.setProperty(name, value)
  }
}
