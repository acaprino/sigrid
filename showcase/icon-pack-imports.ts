// Shared by preview controls, saved looks, and code export. Importing the list loads no drawings.
import type { IconPackId } from '../src/index'
import packs from './icon-packs.json'

type PackInfo = {
  label: string
  symbol: string
  description: string
  variants: readonly string[]
  corners: readonly string[]
}

export const ICON_PACK_IMPORTS: Readonly<Record<IconPackId, PackInfo>> = packs

export function isIconPackId(value: unknown): value is IconPackId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(packs, value)
}

export const ICON_OPTIONS = Object.keys(packs).filter(isIconPackId).map(value => ({
  value, label: packs[value].label, description: packs[value].description,
}))

// The first style and corner use the standard pack entry.
export function iconVariant(id: IconPackId, style: string, corner?: string): string {
  const { variants, corners } = ICON_PACK_IMPORTS[id]
  if (!variants.includes(style)) return ''
  if (corner && corner !== corners[0] && corners.includes(corner)) return `${corner}-${style}`
  return style === variants[0] ? '' : style
}

export function readIconVariant(id: IconPackId, value: unknown): string {
  const { variants, corners } = ICON_PACK_IMPORTS[id]
  if (typeof value !== 'string' || !value) return ''
  const valid = variants.some(style => iconVariant(id, style) === value ||
    corners.some(corner => iconVariant(id, style, corner) === value))
  return valid ? value : ''
}

export function iconImport(id: IconPackId, value?: string) {
  const variant = readIconVariant(id, value)
  const entry = variant ? `@acaprino/sigrid/icon-variants/${id}-${variant}`
    : id === 'dreamdiver' ? '@acaprino/sigrid' : `@acaprino/sigrid/icons-${id}`
  return { ...ICON_PACK_IMPORTS[id], id, entry, variant }
}
