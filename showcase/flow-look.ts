// Sigrid look profiles, photos, navigation presets, and isolated theme helpers for the UX flow gallery.
import type * as React from 'react'
import {
  FONT_VARIABLE,
  HEADING_FONT_VARIABLE,
  HEADING_WEIGHT_VARIABLE,
  MONO_FONT_VARIABLE,
  NUMERIC_FONT_VARIABLE,
  applyThemePreset,
  extendTheme,
  densityVariables,
  fontById,
  presetTone,
  themePresetById,
  themeSpec,
  themeTokens,
  type ColorHarmony,
  type IconPackId,
  type InteractionSoundPackId,
  type MotionPresetName,
  type PalettePresetId,
  type ThemePresetId,
  type ThemeScheme,
  type TonePreset,
} from '../src/index'
import type { IconName } from '../src/primitives'
import { touchDensity } from './phone'

export type FlowPlatform = 'mobile' | 'desktop'

export type FlowArchetype =
  | 'Sign-in & identity'
  | 'Settings & alerts'
  | 'Onboarding & permissions'
  | 'Surveys & feedback'
  | 'Setup & migration'
  | 'Transfer & checkout'
  | 'Triage & review'
  | 'Capture & create'
  | 'Schedule & track'
  | 'Browse & decide'
  | 'Read & annotate'
  | 'Paywall & upgrade'

export type FlowLook = {
  readonly design?: import('./stringers').Design
  readonly theme: ThemePresetId
  readonly scheme: ThemeScheme
  readonly palette?: PalettePresetId | undefined
  readonly color: string
  readonly harmony: ColorHarmony
  readonly tone: TonePreset
  readonly ground?: string | null
  readonly soundPack: InteractionSoundPackId
  readonly motion: MotionPresetName
}

export type FlowBenchmark = {
  readonly mrr?: string
  readonly backlashPct?: number
  readonly verdict: string
}

export type NavPlaceSpec = {
  readonly id: string
  readonly label: string
  readonly icon: IconName
}

export const studyPhotos = {
  hebrides: 'photos/hebrides.jpg',
  faroe: 'photos/faroe.jpg',
  lofoten: 'photos/lofoten.jpg',
  azores: 'photos/azores.jpg',
  cover: 'photos/cover.jpg',
} as const

export type StudyPhotoKey = keyof typeof studyPhotos

export const STUDY_PHOTO_ALT: Readonly<Record<StudyPhotoKey, string>> = {
  hebrides: 'Turquoise shallow water over white sand at Luskentyre, Outer Hebrides',
  faroe: 'Green clifftop above sheer sea cliffs on Suðuroy, Faroe Islands',
  lofoten: 'Red and white wooden cabins along a calm fjord under steep peaks in Lofoten',
  azores: 'Thin waterfalls tumbling down green slopes into a still lake in the Azores',
  cover: 'Deep blue open sea seen from above with a small sailing vessel moored by a rocky point',
}

const warnedPhotoKeys = new Set<string>()

/** Resolves a bundled study photo key; warns once in dev before falling back to Hebrides if an unknown key is passed. */
export function photoFor(key: string | undefined): { src: string; alt: string } {
  if (key && key in studyPhotos) {
    const k = key as StudyPhotoKey
    return { src: studyPhotos[k], alt: STUDY_PHOTO_ALT[k] }
  }
  if (import.meta.env.DEV && key && !warnedPhotoKeys.has(key)) {
    warnedPhotoKeys.add(key)
    console.warn(`[sigrid/ux-flows] Unknown study photo key "${key}"; falling back to "hebrides".`)
  }
  return { src: studyPhotos.hebrides, alt: STUDY_PHOTO_ALT.hebrides }
}

export const THEME_LABELS: Readonly<Record<ThemePresetId, string>> = {
  kinetic: 'Kinetic',
  neotokyo: 'Neo-Tokyo',
  margin: 'Margin',
  dreamdiver: 'Dreamdiver',
  ashfall: 'Ashfall',
  meridian: 'Meridian',
  brera: 'Brera',
  andante: 'Andante',
  velina: 'Velina',
  lume: 'Lume',
  'office-pro': 'Office Pro',
}

export const SOUND_PACK_LABELS: Readonly<Record<InteractionSoundPackId, string>> = {
  precision: 'Precision',
  telemetry: 'Telemetry',
  mechanical: 'Mechanical',
  chrono: 'Chrono',
  felt: 'Felt',
  warm: 'Warm',
  editorial: 'Editorial',
}

export const MOTION_PRESET_LABELS: Readonly<Record<MotionPresetName, string>> = {
  premium: 'Rich (springs & cues)',
  calm: 'Calm (gentle fades)',
  quiet: 'Quiet (minimal)',
}

export const CATEGORY_ICONS: Readonly<Record<string, IconName>> = {
  'Travel & places': 'compass',
  'Plan & write': 'notebook',
  Money: 'wallet',
  'Access & identity': 'security',
  'First use': 'checkCircle',
  'Finding content': 'search',
  'Preferences & alerts': 'settings',
  'Documents & camera': 'camera',
  Teamwork: 'comment',
  Shopping: 'shoppingBag',
  Subscriptions: 'wallet',
  'Trips & places': 'map',
  Media: 'headphones',
  'Learning & daily life': 'library',
  'Developer tools': 'terminal',
  Create: 'penTool',
  'Read & learn': 'library',
  'Shop & order': 'shoppingBag',
  'Health & focus': 'heartPulse',
  'Watch & listen': 'headphones',
  Imported: 'layers',
}

const CATEGORY_PLACES: Readonly<Record<string, readonly NavPlaceSpec[]>> = {
  'Travel & places': [
    { id: 'trips', label: 'Trips', icon: 'compass' },
    { id: 'routes', label: 'Routes', icon: 'map' },
    { id: 'passes', label: 'Passes', icon: 'plane' },
    { id: 'saved', label: 'Saved', icon: 'favorite' },
  ],
  'Plan & write': [
    { id: 'today', label: 'Today', icon: 'now' },
    { id: 'inbox', label: 'Inbox', icon: 'inbox' },
    { id: 'notes', label: 'Notes', icon: 'notebook' },
    { id: 'schedule', label: 'Schedule', icon: 'calendarDays' },
  ],
  Money: [
    { id: 'overview', label: 'Accounts', icon: 'wallet' },
    { id: 'transfers', label: 'Transfers', icon: 'send' },
    { id: 'activity', label: 'Activity', icon: 'receipt' },
    { id: 'budgets', label: 'Budgets', icon: 'piggyBank' },
  ],
  'Developer tools': [
    { id: 'inbox', label: 'Inbox', icon: 'inbox' },
    { id: 'reviews', label: 'Changes', icon: 'branch' },
    { id: 'telemetry', label: 'Telemetry', icon: 'stats' },
    { id: 'console', label: 'Console', icon: 'terminal' },
  ],
  Create: [
    { id: 'library', label: 'Library', icon: 'image' },
    { id: 'studio', label: 'Studio', icon: 'sliders' },
    { id: 'presets', label: 'Presets', icon: 'colors' },
    { id: 'exports', label: 'Exports', icon: 'download' },
  ],
  'Read & learn': [
    { id: 'briefing', label: 'Briefing', icon: 'library' },
    { id: 'reading', label: 'Reading', icon: 'fileText' },
    { id: 'highlights', label: 'Highlights', icon: 'quote' },
    { id: 'archive', label: 'Archive', icon: 'archive' },
  ],
  'Shop & order': [
    { id: 'browse', label: 'Browse', icon: 'shoppingBag' },
    { id: 'bag', label: 'Order', icon: 'cart' },
    { id: 'delivery', label: 'Delivery', icon: 'delivery' },
    { id: 'receipts', label: 'Receipts', icon: 'receipt' },
  ],
  'Health & focus': [
    { id: 'today', label: 'Today', icon: 'heartPulse' },
    { id: 'trends', label: 'Trends', icon: 'trendUp' },
    { id: 'sessions', label: 'Sessions', icon: 'timer' },
    { id: 'profile', label: 'Profile', icon: 'account' },
  ],
  'Watch & listen': [
    { id: 'queue', label: 'Up next', icon: 'headphones' },
    { id: 'browse', label: 'Browse', icon: 'music' },
    { id: 'library', label: 'Library', icon: 'layers' },
    { id: 'saved', label: 'Saved', icon: 'favorite' },
  ],
}

export function navPlacesFor(category: string): readonly NavPlaceSpec[] {
  return CATEGORY_PLACES[category] ?? [
    { id: 'flow', label: 'Overview', icon: 'home' },
    { id: 'details', label: 'Details', icon: 'layers' },
    { id: 'activity', label: 'Activity', icon: 'history' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ]
}

export const DEFAULT_IMPORTED_LOOK: FlowLook = {
  theme: 'ashfall',
  scheme: 'light',
  // design-check-ignore-next-line color-value: default Sigrid seed for locally imported Stringers studies
  color: '#00857a',
  harmony: 'monochromatic',
  tone: 'balanced',
  soundPack: 'felt',
  motion: 'calm',
}

type PreviewThemeOutput = {
  readonly style: React.CSSProperties
  readonly attrs: Record<string, string | undefined>
  readonly iconPack: IconPackId
}

const MAX_PREVIEW_CACHE = 200
const previewCache = new Map<string, PreviewThemeOutput>()

/** Fast memoized Sigrid OKLCH CSS variables + look attributes for gallery thumbnail cards (zero DOM layout thrash). */
export function previewThemeProps(look: FlowLook): PreviewThemeOutput {
  const key = `${look.theme}|${look.scheme}|${look.palette ?? ''}|${look.color}|${look.harmony}|${look.tone}|${look.ground ?? ''}|${JSON.stringify(look.design)}`
  const cached = previewCache.get(key)
  if (cached) return cached

  const preset = look.design ? extendTheme(look.theme, look.design.overrides) : themePresetById(look.theme)
  const spec = themeSpec({
    theme: preset,
    palette: look.palette,
    color: look.color,
    harmony: look.harmony,
    ...(look.ground !== undefined ? { ground: look.ground } : {}),
  })
  const tokens = themeTokens(spec, look.scheme, undefined, presetTone(look.tone))
  const vars: Record<string, string> = {
    ...Object.fromEntries(Object.entries(tokens.colors).map(([k, v]) => [`--color-${k}`, v])),
    ...tokens.shape,
    ...densityVariables(preset.density),
    [FONT_VARIABLE]: fontById(preset.font).stack,
  }
  if (preset.heading) {
    if (preset.heading.stretch) vars['--font-heading-stretch'] = preset.heading.stretch
    vars[HEADING_FONT_VARIABLE] = fontById(preset.heading.font).stack
    vars[HEADING_WEIGHT_VARIABLE] = String(preset.heading.weight)
  }
  if (preset.numeric) {
    if (preset.numeric.stretch) vars['--font-numeric-stretch'] = preset.numeric.stretch
    vars[preset.numeric.displayOnly ? '--font-figure' : NUMERIC_FONT_VARIABLE] = fontById(preset.numeric.font).stack
  }
  if (preset.monoFont) {
    vars[MONO_FONT_VARIABLE] = fontById(preset.monoFont).stack
  }

  const attrs: Record<string, string | undefined> = {
    'data-theme': tokens.theme,
    'data-scheme': tokens.scheme,
    ...tokens.attributes,
  }

  const output: PreviewThemeOutput = {
    style: vars as React.CSSProperties,
    attrs,
    iconPack: preset.iconPack,
  }
  if (previewCache.size >= MAX_PREVIEW_CACHE) {
    const oldest = previewCache.keys().next().value
    if (oldest !== undefined) previewCache.delete(oldest)
  }
  previewCache.set(key, output)
  return output
}

/** Applies a study's full Sigrid theme preset, OKLCH palette, typography, density, and touch scale onto an isolated stage element. */
export function applyFlowLook(el: HTMLElement, look: FlowLook, phone: boolean): void {
  const preset = look.design ? extendTheme(look.theme, look.design.overrides) : themePresetById(look.theme)
  applyThemePreset(el, preset, {
    scheme: look.scheme,
    palette: look.palette,
    color: look.color,
    harmony: look.harmony,
    tone: presetTone(look.tone),
    ...(look.ground !== undefined ? { ground: look.ground } : {}),
  })
  if (phone) {
    const touch = touchDensity(preset.density)
    for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
    el.setAttribute('data-density', touch.id)
  }
}
