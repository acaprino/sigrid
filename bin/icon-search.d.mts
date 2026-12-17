// Types for the semantic icon index shared by the package CLI and the showcase.
export interface IconCategoryInfo {
  readonly id: string
  readonly label: string
  readonly labelIt: string
  readonly terms: readonly string[]
}

interface SearchFields {
  name: string
  category: string | undefined
  normalized: string
  aliases: string[]
  words: Set<string>
  /** `words` folded to a shared singular and plural stem. */
  stems: Set<string>
  categoryWords: Set<string>
}

export type IconSearchEntry = SearchFields & ({ kind: 'icon'; asset: undefined } | { kind: 'svg'; asset: string })

export interface IconSearchOptions {
  kind?: 'all' | IconSearchEntry['kind']
  category?: string
}

export function createIconIndex(
  iconNames: readonly string[],
  assets?: readonly string[],
  categories?: Readonly<Record<string, string>>,
  categoryMeta?: Readonly<Record<string, IconCategoryInfo>>,
): IconSearchEntry[]

export function searchIcons(
  index: IconSearchEntry[],
  text: string,
  kindOrOptions?: 'all' | IconSearchEntry['kind'] | IconSearchOptions,
): IconSearchEntry[]
