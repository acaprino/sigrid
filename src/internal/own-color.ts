// A colour of its own for a part (the owner's rule of 2026-12-02: a part takes the colour the app gives it; the accent
// is what it has when the app gives none). One way for every part that takes `color`: its root carries
// `data-own-color`, and `theme.css` then reads the accent's tokens from that colour inside the part (`--color-primary`,
// its hover, its soft tint, the accent as text and the text on the fill), so the part's own classes stay as they are.
// One of the palette's (`COLORS`) goes by its place (`data-mark-hue`), so the theme draws its own shade of it, the
// one a `Dot` has (3:1 on the page in every theme); any other `#rrggbb` is carried as given (`--mark-dot`), and holding
// its contrast is then the app's. What is not a colour is left out: the part is drawn in the accent, as without it.
import type * as React from 'react'
import { colorHue } from '../colors'

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

/** What the root of a part carries for the colour the app gave it; empty when there is none. */
export type OwnColorAttrs = { 'data-own-color'?: ''; 'data-mark-hue'?: string; style?: React.CSSProperties }

/** The attributes (and, for a colour outside the palette, the variable) that give a part the app's colour. */
export function ownColorAttrs(color: string | null | undefined): OwnColorAttrs {
  if (typeof color !== 'string') return {}
  const hue = colorHue(color)
  if (hue !== null) return { 'data-own-color': '', 'data-mark-hue': String(hue) }
  if (HEX.test(color)) return { 'data-own-color': '', style: { '--mark-dot': color } as React.CSSProperties }
  return {}
}

/** Whether the app gave a colour the part can draw. */
export function hasOwnColor(attrs: OwnColorAttrs): boolean {
  return attrs['data-own-color'] !== undefined
}
