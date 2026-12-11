// Root icon pack context: an app picks one icon pack for its whole interface at the root (`IconProvider`), keeping
// `<Icon name="…" />` and every built-in control's chrome (chevrons, checks, sort arrows, drag grips) on the same set.
// Without `IconProvider` (or with `pack={undefined}`), Sigrid renders its built-in `DREAMDIVER_ICONS` pack.
// Axiom (no cross-pack fallback): once pack X is chosen, every semantic icon and chrome glyph MUST belong to pack X
// itself — never falling back to `DREAMDIVER_ICONS` or another pack.
import { createContext, useContext, type ReactNode } from 'react'
import type { IconName } from '../icons'
import type { Glyph } from './glyph'

/** Internal control chrome drawings rendered directly as `<svg>` without `Icon`'s wrapper `<span>`. */
export const CHROME_GLYPH_NAMES = [
  'arrowDown',
  'arrowRight',
  'arrowUp',
  'check',
  'chevronDown',
  'chevronLeft',
  'chevronRight',
  'chevronUp',
  'circle',
  'emphasizedCheck',
  'fileText',
  'gripVertical',
  'link',
  'mail',
  'maximize',
  'refresh',
  'search',
  'textAlignLeft',
] as const

export type ChromeGlyphName = (typeof CHROME_GLYPH_NAMES)[number]

/**
 * A complete, self-contained 24px icon pack for `IconProvider`: maps every semantic `IconName` and every toolkit
 * `ChromeGlyphName` natively from its own set, with zero cross-pack fallback to `DREAMDIVER_ICONS` or any other pack.
 */
export interface IconPack {
  /** Stable identifier of the pack (for example `'dreamdiver'` or `'lucide'`). */
  readonly id: string
  /** Display name of the pack (for example `'Dreamdiver'` or `'Lucide'`). */
  readonly label: string
  /** Semantic drawings keyed by every `IconName`. */
  readonly icons: Readonly<Record<IconName, Glyph>>
  /** Optional solid/filled variants of semantic icons from the same pack (e.g. active bottom-tab icons). */
  readonly filled?: Partial<Readonly<Record<IconName, Glyph>>> | undefined
  /** Internal control chrome drawings (chevrons, checks, grips, sort arrows, item kinds). */
  readonly chrome: Readonly<Record<ChromeGlyphName, Glyph>>
}

const IconPackContext = createContext<IconPack | null>(null)

export interface IconProviderProps {
  /** The icon pack drawn by `Icon` and the toolkit's controls inside this subtree. Absent: `DREAMDIVER_ICONS`. */
  pack?: IconPack | undefined
  children: ReactNode
}

/**
 * Sets the icon pack for an app at its root (`DREAMDIVER_ICONS` by default, or an optional official pack such as
 * `LUCIDE_ICONS` from `@acaprino/sigrid/icons-lucide`). Both `<Icon name="…" />` and internal toolkit controls
 * (selects, menus, tables, toolbars, drag grips) switch together.
 */
export function IconProvider({ pack, children }: IconProviderProps) {
  return <IconPackContext.Provider value={pack ?? null}>{children}</IconPackContext.Provider>
}

/** Internal reader returning the active override pack, or `null` when using the built-in `DREAMDIVER_ICONS` default. */
export function useActiveIconPack(): IconPack | null {
  return useContext(IconPackContext)
}
