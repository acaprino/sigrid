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
import { contrast, fillLabel, fillStatesOf, fromHex, markStatesOf, solveMark, toHex } from '../theme-engine'

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const LIGHT_EDGE = 'inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 14%, transparent)'
const DARK_EDGE = 'inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 22%, transparent)'
const LIGHT_SURFACE = '#ffffff'
const DARK_SURFACE = '#222222'
const NO_EDGE = '0 0 0 0 transparent'

/** A colour an app gives to a part: a tint by its name, or a colour as `#rrggbb`. */
export type OwnColor = HueName | (string & {})

/** What the root of a part carries for the colour the app gave it; empty when there is none. */
export type OwnColorAttrs = { 'data-own-color'?: 'hue' | 'given'; 'data-hue'?: HueName; style?: React.CSSProperties }

const SCALES = new Map<HueName, React.CSSProperties>()

function expandHex(hex: string): string {
  if (hex.length === 7) return hex.toLowerCase()
  const [, r, g, b] = hex
  return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
}

/** The steps of a tint a part draws with, in light (`-l`) and in dark (`-d`), as the variables `theme.css` reads. */
function hueVariables(hue: HueName): React.CSSProperties {
  const known = SCALES.get(hue)
  if (known) return known
  const vars: Record<string, string> = {}
  for (const [scheme, end] of [['light', 'l'], ['dark', 'd']] as const) {
    const made = hueFill(hue, 'vivid', scheme)
    const scale = hueScale(hue, 'vivid', scheme)
    const ground = scheme === 'light' ? LIGHT_SURFACE : DARK_SURFACE
    const mark = solveMark(fromHex(scale.mark), scheme === 'light' ? -1 : 1, [ground])
    const markStates = markStatesOf(mark.c, [ground], mark.on)
    vars[`--own-fill-${end}`] = made.fill
    vars[`--own-hover-${end}`] = made.hover
    vars[`--own-active-${end}`] = made.active
    vars[`--own-on-${end}`] = made.on
    vars[`--own-mark-${end}`] = toHex(mark.c)
    vars[`--own-mark-hover-${end}`] = toHex(markStates.hover)
    vars[`--own-mark-active-${end}`] = toHex(markStates.active)
    vars[`--own-mark-on-${end}`] = mark.on
    vars[`--own-edge-${end}`] = scheme === 'light' && contrast(made.fill, LIGHT_SURFACE) < 3 ? LIGHT_EDGE : NO_EDGE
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
  if (HEX.test(color)) {
    const full = expandHex(color)
    const base = fromHex(full)
    const on = toHex(fillLabel(base))
    const fillStates = fillStatesOf(base, on)
    const markL = solveMark(base, -1, [LIGHT_SURFACE])
    const markLStates = markStatesOf(markL.c, [LIGHT_SURFACE], markL.on)
    const markD = solveMark(base, 1, [DARK_SURFACE])
    const markDStates = markStatesOf(markD.c, [DARK_SURFACE], markD.on)
    const style: Record<string, string> = {
      '--mark-dot': color,
      '--own-given-on': on,
      '--own-given-hover': toHex(fillStates.hover),
      '--own-given-active': toHex(fillStates.active),
      '--own-given-mark-l': toHex(markL.c),
      '--own-given-mark-hover-l': toHex(markLStates.hover),
      '--own-given-mark-active-l': toHex(markLStates.active),
      '--own-given-mark-on-l': markL.on,
      '--own-given-mark-d': toHex(markD.c),
      '--own-given-mark-hover-d': toHex(markDStates.hover),
      '--own-given-mark-active-d': toHex(markDStates.active),
      '--own-given-mark-on-d': markD.on,
      '--own-edge-l': contrast(full, LIGHT_SURFACE) < 3 ? LIGHT_EDGE : NO_EDGE,
      '--own-edge-d': contrast(full, DARK_SURFACE) < 3 ? DARK_EDGE : NO_EDGE,
    }
    return { 'data-own-color': 'given', style: style as React.CSSProperties }
  }
  return {}
}

/** Whether the app gave a colour the part can draw. */
export function hasOwnColor(attrs: OwnColorAttrs): boolean {
  return attrs['data-own-color'] !== undefined
}
