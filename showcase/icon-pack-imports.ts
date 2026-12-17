// Shared by preview controls, saved looks, and code export. Importing the list loads no drawings.
import { readIconSettings, type IconPackId, type IconSettings } from '../src/index'
import packs from './icon-packs.json'

export type PackInfo = {
  label: string
  symbol: string
  style: string
  description: string
  variants: readonly string[]
  corners: readonly string[]
  grids?: readonly string[]
}

export const ICON_PACK_IMPORTS: Readonly<Record<IconPackId, PackInfo>> = packs

export function isIconPackId(value: unknown): value is IconPackId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(packs, value)
}

export const ICON_OPTIONS = Object.keys(packs).filter(isIconPackId).map(value => ({
  value, label: packs[value].label, description: packs[value].description,
}))

// The first style, corner and optical grid use the standard pack entry.
export function iconVariant(id: IconPackId, style: string, corner?: string, grid?: string): string {
  const { variants, corners, grids = [] } = ICON_PACK_IMPORTS[id]
  if (!variants.includes(style)) return ''
  const cornerPart = corner && corner !== corners[0] && corners.includes(corner) ? `${corner}-` : ''
  const usesGrid = grids.length > 0 && style !== 'filled' && style !== 'bold'
  const gridPart = usesGrid && grid && grid !== grids[0] && grids.includes(grid) ? `${grid}-` : ''
  const prefix = `${cornerPart}${gridPart}`
  return prefix ? `${prefix}${style}` : style === variants[0] ? '' : style
}

export function parseIconVariant(id: IconPackId, value?: string): { style: string; corner: string; grid: string } {
  const { variants, corners, grids = [] } = ICON_PACK_IMPORTS[id]
  let rest = typeof value === 'string' ? value : ''
  const matchedCorner = corners.find(c => rest.startsWith(`${c}-`))
  if (matchedCorner) rest = rest.slice(matchedCorner.length + 1)
  const matchedGrid = grids.find(g => rest.startsWith(`${g}-`))
  if (matchedGrid) rest = rest.slice(matchedGrid.length + 1)
  const style = variants.includes(rest) ? rest : (variants[0] ?? '')
  return {
    style,
    corner: matchedCorner ?? corners[0] ?? '',
    grid: style !== 'filled' && style !== 'bold' ? (matchedGrid ?? grids[0] ?? '') : (grids[0] ?? ''),
  }
}

export function readIconVariant(id: IconPackId, value: unknown): string {
  const { variants, corners, grids = [] } = ICON_PACK_IMPORTS[id]
  if (typeof value !== 'string' || !value) return ''
  const cornerCandidates = corners.length ? corners : ['']
  const gridCandidates = grids.length ? grids : ['']
  const valid = variants.some(style =>
    cornerCandidates.some(corner =>
      gridCandidates.some(grid => iconVariant(id, style, corner, grid) === value),
    ),
  )
  return valid ? value : ''
}

export type IconPackCapabilities = {
  readonly style: string
  readonly corner: string
  readonly grid: string
  readonly hasStroke: boolean
  readonly hasSecondary: boolean
  readonly grids: readonly string[]
}

export function iconPackCapabilities(id: IconPackId, variant?: string): IconPackCapabilities {
  const info = ICON_PACK_IMPORTS[id]
  const parsed = parseIconVariant(id, readIconVariant(id, variant))
  const strokeFamily = info.style.startsWith('stroke')
  const contourVariant = parsed.style === 'filled' || parsed.style === 'bold' || parsed.style === 'bulk' || (id === 'iconaut' && parsed.style === 'duotone')
  const hasStroke = strokeFamily && !contourVariant
  const hasSecondary = parsed.style === 'two-tone' || parsed.style === 'duotone' || parsed.style === 'duocolor' || parsed.style === 'bulk'
  const grids = info.grids && info.grids.length > 0 && parsed.style !== 'filled' && parsed.style !== 'bold' ? info.grids : []
  return {
    ...parsed,
    hasStroke,
    hasSecondary,
    grids,
  }
}

export function effectiveIconSettings(id: IconPackId, variant?: string, settings?: IconSettings): IconSettings | undefined {
  const clean = readIconSettings(settings)
  if (!clean) return undefined
  const { hasStroke, hasSecondary } = iconPackCapabilities(id, variant)
  return readIconSettings({
    ...(hasStroke ? { strokeWidth: clean.strokeWidth, cap: clean.cap, join: clean.join } : {}),
    ...(hasSecondary ? { secondaryOpacity: clean.secondaryOpacity, secondaryTone: clean.secondaryTone } : {}),
  })
}

export function iconProviderAttrs(symbol: string | null, settings?: IconSettings): string {
  const attrs: string[] = []
  if (symbol) attrs.push(`pack={${symbol}}`)
  if (settings?.strokeWidth !== undefined && settings.strokeWidth !== null) attrs.push(`strokeWidth={${settings.strokeWidth}}`)
  if (settings?.cap) attrs.push(`cap="${settings.cap}"`)
  if (settings?.join) attrs.push(`join="${settings.join}"`)
  if (settings?.secondaryOpacity !== undefined && settings.secondaryOpacity !== null) attrs.push(`secondaryOpacity={${settings.secondaryOpacity}}`)
  if (settings?.secondaryTone && settings.secondaryTone !== 'current') attrs.push(`secondaryTone="${settings.secondaryTone}"`)
  return attrs.join(' ')
}

export function iconImport(id: IconPackId, value?: string) {
  const variant = readIconVariant(id, value)
  const entry = variant ? `@acaprino/sigrid/icon-variants/${id}-${variant}`
    : id === 'dreamdiver' ? '@acaprino/sigrid' : `@acaprino/sigrid/icons-${id}`
  return { ...ICON_PACK_IMPORTS[id], id, entry, variant }
}
