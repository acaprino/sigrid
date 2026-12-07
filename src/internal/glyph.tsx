// Shared SVG glyph factory for Sigrid icon packs (`SigridIcons`, `Lucide`, `Tabler`, `Hugeicons`, `Phosphor`, `Remix`).
// Outline stroke glyphs draw on a 24x24 viewBox with `currentColor` stroke and read `--font-icon-stroke` / `--icon-stroke`
// via `data-glyph=""`. Filled-contour glyphs (Phosphor, Remix) render with `fill="currentColor"` and `data-glyph="fill"`
// so touch scaling applies without distorting contour shapes. Every glyph registers itself for `Button` optical padding (`isGlyph`).
import { createElement, forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react'

/** SVG attributes for a glyph. The icon set owns its stroke weight. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of an icon pack, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** One SVG primitive inside a glyph. */
export type GlyphNode =
  | readonly ['path', string]
  | readonly ['path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', Readonly<Record<string, string | number>>]

/** Every drawing produced by the toolkit's icon packs, plus pack-aware chrome proxies (`isGlyph`). */
const DRAWINGS = new WeakSet<object>()

/** Register a glyph component so `Button` recognizes it for optical padding. */
export function registerGlyph<T extends object>(drawing: T): T {
  DRAWINGS.add(drawing)
  return drawing
}

/** True for the component of a drawing of any Sigrid icon pack (the `type` of its element), and for nothing else. */
export function isGlyph(type: unknown): boolean {
  return typeof type === 'object' && type !== null && DRAWINGS.has(type)
}

function buildNodes(nodes: readonly GlyphNode[]) {
  return nodes.map((node, index) =>
    typeof node[1] === 'string'
      ? createElement('path', { key: `p${index}`, d: node[1] })
      : createElement(node[0], { key: `${node[0][0]}${index}`, ...node[1] }),
  )
}

/** A stroke glyph from its paths on the 24px grid. Standard outlines read their stroke from the theme. */
export function glyph(name: string, paths: readonly string[], weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const children = paths.map((d) => createElement('path', { key: d, d }))
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props} ref={ref} strokeWidth={weight === 'emphasis' ? 2.5 : 2} data-glyph={weight === 'emphasis' ? 'emphasis' : ''}>
      {children}
    </svg>
  ))
  drawing.displayName = name
  return registerGlyph(drawing)
}

/** A stroke glyph from SVG shape nodes (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`) on the 24px grid. */
export function svgGlyph(name: string, nodes: readonly GlyphNode[], weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const children = buildNodes(nodes)
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props} ref={ref} strokeWidth={weight === 'emphasis' ? 2.5 : 2} data-glyph={weight === 'emphasis' ? 'emphasis' : ''}>
      {children}
    </svg>
  ))
  drawing.displayName = name
  return registerGlyph(drawing)
}

/**
 * A filled-contour glyph (`fill="currentColor"`, no stroke) for icon sets whose line drawings are baked as filled paths
 * (such as Phosphor on `0 0 256 256` or Remix Icon on `0 0 24 24`). Marks `data-glyph="fill"` so touch sizing matches
 * stroke packs without applying `stroke-width` overrides.
 */
export function fillGlyph(name: string, nodes: readonly GlyphNode[], viewBox: string = '0 0 24 24', weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const children = buildNodes(nodes)
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox={viewBox} fill="currentColor" stroke="none" {...props} ref={ref} data-glyph={weight === 'emphasis' ? 'fill-emphasis' : 'fill'}>
      {children}
    </svg>
  ))
  drawing.displayName = name
  return registerGlyph(drawing)
}
