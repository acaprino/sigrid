// A colour of its own for a part (the owner's rule of 2026-12-02: a part takes the colour the app gives it; the accent
// is what it has when the app gives none). One way for every part that takes `color`: its root carries
// `data-own-color`, and `theme.css` then reads the accent's tokens from that colour inside the part (`--color-primary`,
// its hover, its soft tint, the accent as text and the text on the fill), so the part's own classes stay as they are.
// The colours are the toolkit's own colour system (`hueScale`, hues.ts): a tint by its name (`red`, `amber`, `blue`…,
// `HUE_NAMES`) or by its colour of the palette (`COLORS`) is drawn in the Vivid tone: the fill is the named colour at
// its own lightness, with its hover and the label that reads on it (`hueFill`: an amber stays an amber, with dark
// words on it); the tint as text and its soft background are steps 11 and 3 of its scale. The two schemes are
// written on the root as variables and `theme.css` takes the one of the scheme in sight, so no part waits for a
// script to know the scheme. Any other `#rrggbb` is carried as given (`--mark-dot`): its hover, its tint and its text
// are mixed from it in the stylesheet, and holding its contrast is then the app's. What is not a colour is left out:
// the part is drawn in the accent, as without it.
import type * as React from 'react'
import { colorHue } from '../colors'
import { HUE_NAMES, hueFill, hueScale, isHueName, type HueName } from '../hues'

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

/** A colour an app gives to a part: a tint by its name, or a colour as `#rrggbb`. */
export type OwnColor = HueName | (string & {})

/** What the root of a part carries for the colour the app gave it; empty when there is none. */
export type OwnColorAttrs = { 'data-own-color'?: 'hue' | 'given'; 'data-hue'?: HueName; style?: React.CSSProperties }

const SCALES = new Map<HueName, React.CSSProperties>()

/** The steps of a tint a part draws with, in light (`-l`) and in dark (`-d`), as the variables `theme.css` reads. */
function hueVariables(hue: HueName): React.CSSProperties {
  const known = SCALES.get(hue)
  if (known) return known
  const vars: Record<string, string> = {}
  const made = hueFill(hue, 'vivid')
  for (const [scheme, end] of [['light', 'l'], ['dark', 'd']] as const) {
    const scale = hueScale(hue, 'vivid', scheme)
    vars[`--own-fill-${end}`] = made.fill
    vars[`--own-hover-${end}`] = made.hover
    vars[`--own-on-${end}`] = made.on
    vars[`--own-text-${end}`] = scale.steps[10]!
    vars[`--own-soft-${end}`] = scale.steps[2]!
  }
  SCALES.set(hue, vars as React.CSSProperties)
  return vars as React.CSSProperties
}

/** The attributes and the variables that give a part the app's colour. */
export function ownColorAttrs(color: string | null | undefined): OwnColorAttrs {
  if (typeof color !== 'string') return {}
  const place = colorHue(color)
  const hue = isHueName(color) ? color : place !== null ? HUE_NAMES[place - 1] : undefined
  if (hue) return { 'data-own-color': 'hue', 'data-hue': hue, style: hueVariables(hue) }
  if (HEX.test(color)) return { 'data-own-color': 'given', style: { '--mark-dot': color } as React.CSSProperties }
  return {}
}

/** Whether the app gave a colour the part can draw. */
export function hasOwnColor(attrs: OwnColorAttrs): boolean {
  return attrs['data-own-color'] !== undefined
}
