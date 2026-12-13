// Package entries used by the theme preview and the editor export without loading the icon drawings.
import type { IconPackId } from '../src/index'

export const ICON_PACK_IMPORTS: Readonly<Record<IconPackId, { readonly entry: string; readonly symbol: string }>> = {
  dreamdiver: { entry: '@acaprino/sigrid', symbol: 'DREAMDIVER_ICONS' },
  neotokyo: { entry: '@acaprino/sigrid/icons-neotokyo', symbol: 'NEOTOKYO_ICONS' },
  xiox: { entry: '@acaprino/sigrid/icons-xiox', symbol: 'XIOX_ICONS' },
  lucide: { entry: '@acaprino/sigrid/icons-lucide', symbol: 'LUCIDE_ICONS' },
  tabler: { entry: '@acaprino/sigrid/icons-tabler', symbol: 'TABLER_ICONS' },
  phosphor: { entry: '@acaprino/sigrid/icons-phosphor', symbol: 'PHOSPHOR_ICONS' },
  hugeicons: { entry: '@acaprino/sigrid/icons-hugeicons', symbol: 'HUGEICONS' },
  remix: { entry: '@acaprino/sigrid/icons-remix', symbol: 'REMIX_ICONS' },
  carbon: { entry: '@acaprino/sigrid/icons-carbon', symbol: 'CARBON_ICONS' },
}

export function isIconPackId(value: string | null): value is IconPackId {
  return value !== null && Object.prototype.hasOwnProperty.call(ICON_PACK_IMPORTS, value)
}
