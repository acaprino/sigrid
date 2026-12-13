// Only explicit look changes travel between the inline preview and the full-window bench.
import {
  THEME_TINT_REGIONS, TONE_PRESETS, isAccentColor, isColorHarmony, isPalettePresetId,
  isPaletteRole, normalizeTint, presetTone, tonePresetOf,
  type ColorHarmony, type ComponentTint, type IconPackId, type PalettePresetId, type ThemeRegionTints, type ThemeTintRegion, type ThemeTone,
} from '../src/index'
import { isIconPackId } from './icon-pack-imports'

export type StagePick = {
  readonly iconPack?: IconPackId | undefined
  readonly palette?: PalettePresetId | undefined
  readonly color?: string | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly tone?: ThemeTone | null | undefined
  readonly tints?: Partial<ThemeRegionTints> | undefined
}

export function benchSearch(view: Record<string, string>, animated: boolean, pick: StagePick) {
  const params = new URLSearchParams(view)
  if (!animated) params.set('animated', '0')
  if (pick.iconPack) params.set('iconPack', pick.iconPack)
  if (pick.palette) params.set('palette', pick.palette)
  if (pick.color) params.set('color', pick.color)
  if (pick.harmony) params.set('harmony', pick.harmony)
  if (pick.tone !== undefined) params.set('tone', tonePresetOf(pick.tone))
  for (const region of THEME_TINT_REGIONS) {
    const tint = normalizeTint(pick.tints?.[region])
    if (tint) params.set(`tint.${region}`, [tint.role, tint.grade, tint.saturation].join(','))
  }
  return `?${params}`
}

export function readStagePick(params: URLSearchParams): StagePick {
  const iconPack = params.get('iconPack')
  const palette = params.get('palette')
  const color = params.get('color')
  const harmony = params.get('harmony')
  const tone = TONE_PRESETS.find((value) => value === params.get('tone'))
  const tints: Partial<Record<ThemeTintRegion, ComponentTint>> = {}
  for (const region of THEME_TINT_REGIONS) {
    const fields = params.get(`tint.${region}`)?.split(',')
    if (fields?.length !== 3) continue
    const [role, grade, saturation] = fields
    if (isPaletteRole(role) && grade && saturation && Number.isFinite(+grade) && Number.isFinite(+saturation)) {
      tints[region] = { role, grade: +grade, saturation: +saturation }
    }
  }
  return {
    iconPack: isIconPackId(iconPack) ? iconPack : undefined,
    palette: isPalettePresetId(palette) ? palette : undefined,
    color: !isPalettePresetId(palette) && isAccentColor(color) ? color : undefined,
    harmony: isColorHarmony(harmony) ? harmony : undefined,
    tone: tone ? presetTone(tone) : undefined,
    tints: Object.keys(tints).length ? tints : undefined,
  }
}
