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
import { MARGIN, PRIMARY_TEXT_WCAG, contrast, fillStatesOf, fit, fromHex, labelReads, markStatesOf, solveFill, solveMark, toHex, toneChroma, type Oklch, type TonePreset } from '../theme-engine'
import { warnDevOnce } from './dev-warn'
import { isControlPaletteRole, type ControlPaletteRole } from './tint'

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const LIGHT_EDGE = 'inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 14%, transparent)'
const DARK_EDGE = 'inset 0 0 0 1px color-mix(in srgb, var(--color-ink) 22%, transparent)'
const LIGHT_SURFACE = '#ffffff'
const DARK_SURFACE = '#222222'
const NO_EDGE = '0 0 0 0 transparent'

/** A colour an app gives to a part: an active palette/harmony role, a named tint (`HueName`), or `#rrggbb`. */
export type OwnColor = ControlPaletteRole | HueName | (string & {})

/** What the root of a part carries for the colour the app gave it; empty when there is none. */
export type OwnColorAttrs = {
  'data-own-color'?: 'role' | 'hue' | 'given'
  'data-own-role'?: ControlPaletteRole
  'data-hue'?: HueName
  style?: React.CSSProperties
}

const SCALES = new Map<HueName, React.CSSProperties>()
const GIVEN_CACHE_LIMIT = 64
const GIVEN_SCALES = new Map<string, React.CSSProperties>()

function expandHex(hex: string): string {
  if (hex.length === 7) return hex.toLowerCase()
  const [, r, g, b] = hex
  return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
}

function edgeFor(fill: string, scheme: 'light' | 'dark'): string {
  const ground = scheme === 'light' ? LIGHT_SURFACE : DARK_SURFACE
  return contrast(fill, ground) < 3 ? (scheme === 'light' ? LIGHT_EDGE : DARK_EDGE) : NO_EDGE
}

function textFor(start: Oklch, scheme: 'light' | 'dark'): string {
  const ground = scheme === 'light' ? LIGHT_SURFACE : DARK_SURFACE
  const dir = scheme === 'light' ? -1 : 1
  let c = fit(start)
  while (contrast(toHex(c), ground) < PRIMARY_TEXT_WCAG + MARGIN && c.L > 0 && c.L < 1) {
    c = fit({ ...start, L: c.L + dir * 0.008 })
  }
  return toHex(c)
}

function writeHueTone(vars: Record<string, string>, hue: HueName, tone: TonePreset, prefix: string): void {
  for (const [scheme, end] of [['light', 'l'], ['dark', 'd']] as const) {
    const made = hueFill(hue, tone, scheme)
    const scale = hueScale(hue, tone, scheme)
    const ground = scheme === 'light' ? LIGHT_SURFACE : DARK_SURFACE
    const mark = solveMark(fromHex(scale.mark), scheme === 'light' ? -1 : 1, [ground])
    const markStates = markStatesOf(mark.c, [ground], mark.on)
    vars[`--own-${prefix}fill-${end}`] = made.fill
    vars[`--own-${prefix}hover-${end}`] = made.hover
    vars[`--own-${prefix}active-${end}`] = made.active
    vars[`--own-${prefix}on-${end}`] = made.on
    vars[`--own-${prefix}mark-${end}`] = toHex(mark.c)
    vars[`--own-${prefix}mark-hover-${end}`] = toHex(markStates.hover)
    vars[`--own-${prefix}mark-active-${end}`] = toHex(markStates.active)
    vars[`--own-${prefix}mark-on-${end}`] = mark.on
    vars[`--own-${prefix}edge-${end}`] = edgeFor(made.fill, scheme)
    vars[`--own-${prefix}text-${end}`] = scale.steps[10]!
    vars[`--own-${prefix}soft-${end}`] = scale.steps[2]!
  }
}

/** The steps of a tint a part draws with, in light (`-l`) and in dark (`-d`) across tones, as the variables `theme.css` reads. */
function hueVariables(hue: HueName): React.CSSProperties {
  const known = SCALES.get(hue)
  if (known) return known
  const vars: Record<string, string> = {}
  writeHueTone(vars, hue, 'balanced', '')
  writeHueTone(vars, hue, 'calm', 'calm-')
  writeHueTone(vars, hue, 'vivid', 'vivid-')
  SCALES.set(hue, vars as React.CSSProperties)
  return vars as React.CSSProperties
}

function writeGivenTone(vars: Record<string, string>, start: Oklch, prefix: string): void {
  for (const [scheme, end] of [['light', 'l'], ['dark', 'd']] as const) {
    const ground = scheme === 'light' ? LIGHT_SURFACE : DARK_SURFACE
    const solved = solveFill(start, {
      darkGrounds: scheme === 'dark' ? [DARK_SURFACE] : undefined,
      hover: true,
      minimum: PRIMARY_TEXT_WCAG,
    })
    const fillHex = toHex(solved.c)
    const fillStates = fillStatesOf(solved.c, solved.on, (h) => labelReads(solved.on, h, PRIMARY_TEXT_WCAG))
    const mark = solveMark(start, scheme === 'light' ? -1 : 1, [ground])
    const markStates = markStatesOf(mark.c, [ground], mark.on)
    vars[`--own-given-${prefix}fill-${end}`] = fillHex
    vars[`--own-given-${prefix}on-${end}`] = solved.on
    vars[`--own-given-${prefix}hover-${end}`] = toHex(fillStates.hover)
    vars[`--own-given-${prefix}active-${end}`] = toHex(fillStates.active)
    vars[`--own-given-${prefix}mark-${end}`] = toHex(mark.c)
    vars[`--own-given-${prefix}mark-hover-${end}`] = toHex(markStates.hover)
    vars[`--own-given-${prefix}mark-active-${end}`] = toHex(markStates.active)
    vars[`--own-given-${prefix}mark-on-${end}`] = mark.on
    vars[`--own-given-${prefix}text-${end}`] = textFor(start, scheme)
    vars[`--own-${prefix}edge-${end}`] = edgeFor(fillHex, scheme)
  }
}

/** The attributes and the variables that give a part the app's colour. */
export function ownColorAttrs(color: string | null | undefined): OwnColorAttrs {
  if (typeof color !== 'string') return {}
  if (isControlPaletteRole(color)) {
    return { 'data-own-color': 'role', 'data-own-role': color }
  }
  const place = colorHue(color)
  const hue = isHueName(color) ? color : place !== null ? HUE_NAMES[place - 1] : undefined
  if (hue) return { 'data-own-color': 'hue', 'data-hue': hue, style: hueVariables(hue) }
  if (HEX.test(color)) {
    const full = expandHex(color)
    let cached = GIVEN_SCALES.get(full)
    if (cached) {
      GIVEN_SCALES.delete(full)
      GIVEN_SCALES.set(full, cached)
    } else {
      const base = fromHex(full)
      const calm = fit({ L: base.L, C: base.C * toneChroma('calm'), h: base.h })
      const style: Record<string, string> = { '--mark-dot': full }
      writeGivenTone(style, base, '')
      writeGivenTone(style, calm, 'calm-')
      cached = style as React.CSSProperties
      if (GIVEN_SCALES.size >= GIVEN_CACHE_LIMIT) {
        const oldest = GIVEN_SCALES.keys().next().value
        if (oldest !== undefined) GIVEN_SCALES.delete(oldest)
      }
      GIVEN_SCALES.set(full, cached)
    }
    return { 'data-own-color': 'given', style: cached }
  }
  if (color !== '') {
    warnDevOnce(`own-color:${color}`, `[sigrid] Invalid control color "${color}"; expected a palette/harmony role, hue name, COLORS entry, or #rrggbb.`)
  }
  return {}
}

/** Whether the app gave a colour the part can draw. */
export function hasOwnColor(attrs: OwnColorAttrs): boolean {
  return attrs['data-own-color'] !== undefined
}
