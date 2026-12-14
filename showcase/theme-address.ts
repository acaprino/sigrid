// Only explicit look changes travel between the inline preview and the full-window bench.
import {
  THEME_TINT_REGIONS, TONE_PRESETS, isAccentColor, isColorHarmony, isPalettePresetId,
  isPaletteRole, isTintMaterial, normalizeTint, presetTone, tonePresetOf,
  type ColorHarmony, type ComponentTint, type IconPackId, type PalettePresetId, type ThemeRegionTints, type ThemeTintRegion, type ThemeTone,
} from '../src/index'
import { isIconPackId, readIconVariant } from './icon-pack-imports'

export type StagePick = {
  readonly iconVariant?: string | undefined
  readonly iconPack?: IconPackId | undefined
  readonly palette?: PalettePresetId | undefined
  readonly color?: string | undefined
  readonly spot?: string | null | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly tone?: ThemeTone | null | undefined
  readonly tints?: Partial<ThemeRegionTints> | undefined
}

export type PalettePick = Omit<StagePick, 'iconPack' | 'iconVariant'>

export function benchSearch(view: Record<string, string>, animated: boolean, pick: StagePick) {
  const params = new URLSearchParams(view)
  if (!animated) params.set('animated', '0')
  if (pick.iconPack) params.set('iconPack', pick.iconPack)
  if (pick.iconPack && pick.iconVariant) params.set('iconVariant', pick.iconVariant)
  if (pick.palette) params.set('palette', pick.palette)
  if (pick.color) params.set('color', pick.color)
  if (pick.spot !== undefined) params.set('spot', pick.spot ?? 'none')
  if (pick.harmony) params.set('harmony', pick.harmony)
  if (pick.tone !== undefined) params.set('tone', tonePresetOf(pick.tone))
  for (const region of THEME_TINT_REGIONS) {
    const tint = normalizeTint(pick.tints?.[region])
    if (tint) params.set(`tint.${region}`, [tint.role, tint.grade, tint.saturation, ...(tint.material ? [tint.material] : [])].join(','))
  }
  return `?${params}`
}

export function readStagePick(params: URLSearchParams): StagePick {
  const iconPack = params.get('iconPack')
  const palette = params.get('palette')
  const color = params.get('color')
  const spot = params.get('spot')
  const harmony = params.get('harmony')
  const tone = TONE_PRESETS.find((value) => value === params.get('tone'))
  const tints: Partial<Record<ThemeTintRegion, ComponentTint>> = {}
  for (const region of THEME_TINT_REGIONS) {
    const fields = params.get(`tint.${region}`)?.split(',')
    if (!fields || (fields.length !== 3 && fields.length !== 4)) continue
    const [role, grade, saturation, material] = fields
    if (material !== undefined && !isTintMaterial(material)) continue
    if (isPaletteRole(role) && grade && saturation && Number.isFinite(+grade) && Number.isFinite(+saturation)) {
      tints[region] = { role, grade: +grade, saturation: +saturation, ...(material ? { material } : {}) }
    }
  }
  return {
    iconPack: isIconPackId(iconPack) ? iconPack : undefined,
    ...(isIconPackId(iconPack) && params.has('iconVariant') && { iconVariant: readIconVariant(iconPack, params.get('iconVariant')) }),
    palette: isPalettePresetId(palette) ? palette : undefined,
    color: !isPalettePresetId(palette) && isAccentColor(color) ? color : undefined,
    spot: spot === 'none' ? null : isAccentColor(spot) ? spot : undefined,
    harmony: isColorHarmony(harmony) ? harmony : undefined,
    tone: tone ? presetTone(tone) : undefined,
    tints: Object.keys(tints).length ? tints : undefined,
  }
}
