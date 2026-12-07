// Shared SVG glyph factory for Sigrid icon packs (`SigridIcons`, shadcn packs, and Sigrid's custom packs).
// Outline stroke glyphs draw on a 24x24 viewBox with `currentColor` stroke and read `--font-icon-stroke` / `--icon-stroke`
// via `data-glyph=""`. Packs with crisp 45-degree geometry (`Oni`, `Section 9`) mark `data-glyph-sharp=""` to preserve
// `butt`/`miter` joins. Filled-contour glyphs (`Phosphor`, `Remix`, `Intaglio`) render with `fill="currentColor"` and
// `data-glyph="fill"` so touch scaling applies without distorting contour shapes. Every glyph registers with `isGlyph`.
import { createElement, forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react'

/** SVG attributes for a glyph. The icon set owns its stroke weight. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of an icon pack, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** One SVG primitive inside a glyph. */
export type GlyphNode =
  | readonly ['path', string]
  | readonly ['path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', Readonly<Record<string, string | number>>]

/** Optional styling overrides for stroke-based packs (sharp miter corners, solid focal accents). */
export interface SvgGlyphOptions {
  readonly weight?: 'standard' | 'emphasis'
  readonly stroke?: number
  readonly sharp?: boolean
  readonly solidFillNoStroke?: boolean
}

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

function buildNodes(nodes: readonly GlyphNode[], solidFillNoStroke = false) {
  return nodes.map((node, index) => {
    if (typeof node[1] === 'string') return createElement('path', { key: `p${index}`, d: node[1] })
    const raw = node[1]
    const attrs = solidFillNoStroke && raw['fill'] === 'currentColor' && !('stroke' in raw)
      ? { ...raw, stroke: 'none' }
      : raw
    return createElement(node[0], { key: `${node[0][0]}${index}`, ...attrs })
  })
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
export function svgGlyph(name: string, nodes: readonly GlyphNode[], options: 'standard' | 'emphasis' | SvgGlyphOptions = 'standard'): Glyph {
  const opts: SvgGlyphOptions = typeof options === 'string' ? { weight: options } : options
  const weight = opts.weight ?? 'standard'
  const sharp = opts.sharp === true
  const strokeWidth = weight === 'emphasis' ? 2.5 : (opts.stroke ?? 2)
  const children = buildNodes(nodes, opts.solidFillNoStroke === true)
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap={sharp ? 'butt' : 'round'}
      strokeLinejoin={sharp ? 'miter' : 'round'}
      strokeMiterlimit={sharp ? 3 : undefined}
      {...props}
      ref={ref}
      strokeWidth={strokeWidth}
      data-glyph={weight === 'emphasis' ? 'emphasis' : ''}
      data-glyph-sharp={sharp ? '' : undefined}
    >
      {children}
    </svg>
  ))
  drawing.displayName = name
  return registerGlyph(drawing)
}

/**
 * A filled-contour glyph (`fill="currentColor"`, no stroke) for icon sets whose drawings are baked as filled paths
 * (such as Phosphor on `0 0 256 256`, Remix Icon on `0 0 24 24`, or Intaglio with `fillRule="evenodd"`). Marks
 * `data-glyph="fill"` so touch sizing matches stroke packs without applying `stroke-width` overrides.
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
