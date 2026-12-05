// Types for the icon index shared by the package CLI and the showcase.
interface SearchFields {
  name: string
  normalized: string
  aliases: string[]
  words: Set<string>
}

export type IconSearchEntry = SearchFields & ({ kind: 'icon'; asset: undefined } | { kind: 'svg'; asset: string })

export function createIconIndex(iconNames: readonly string[], assets: readonly string[]): IconSearchEntry[]
export function searchIcons(index: IconSearchEntry[], text: string, kind?: 'all' | IconSearchEntry['kind']): IconSearchEntry[]
