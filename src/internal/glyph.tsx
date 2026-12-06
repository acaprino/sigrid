// Shared 24px outline SVG glyph factory for Sigrid icon packs (`SigridIcons`, optional packs such as Lucide).
// Every glyph draws on a 24x24 viewBox with `currentColor` stroke, reads its stroke weight from `--font-icon-stroke`
// or `--icon-stroke` via `data-glyph=""`, and registers itself so `Button` applies optical padding (`isGlyph`).
import { createElement, forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react'

/** SVG attributes for a glyph. The icon set owns its stroke weight. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of an icon pack, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** One SVG primitive inside a 24px outline glyph. */
export type GlyphNode =
  | readonly ['path', string]
  | readonly ['circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', Readonly<Record<string, string | number>>]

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

/** A glyph from its paths on the 24px grid. Standard outlines read their stroke from the theme. */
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

/** A glyph from SVG shape nodes (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`) on the 24px grid. */
export function svgGlyph(name: string, nodes: readonly GlyphNode[], weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const children = nodes.map((node, index) =>
    node[0] === 'path'
      ? createElement('path', { key: `p${index}`, d: node[1] })
      : createElement(node[0], { key: `${node[0][0]}${index}`, ...node[1] }),
  )
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props} ref={ref} strokeWidth={weight === 'emphasis' ? 2.5 : 2} data-glyph={weight === 'emphasis' ? 'emphasis' : ''}>
      {children}
    </svg>
  ))
  drawing.displayName = name
  return registerGlyph(drawing)
}
