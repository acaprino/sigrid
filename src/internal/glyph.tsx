// Shared SVG glyph factory for Sigrid icon packs.
// Outline stroke glyphs draw on a 24x24 viewBox with `currentColor` stroke and read `--font-icon-stroke` / `--icon-stroke`
// via `data-glyph=""`. Sharp styles mark `data-glyph-sharp=""` (`butt`/`miter`) or `data-glyph-sharp="square"` (`square`/`miter`),
// while `Dreamdiver` marks `data-glyph-cap="butt"` to preserve crisp `butt` terminals with calm `round` joins.
// Multi-layer secondary shapes (`opacity`, `fillOpacity`, `strokeOpacity`) mark `data-glyph-sec` so `IconProvider` and
// `applyIconSettings` can tune secondary opacity and accent tone across all duotone, two-tone, duocolor and bulk packs.
// Filled-contour glyphs (`Phosphor`, `Remix`, `MingCute`, `Omakase` filled/bold) render with `fill="currentColor"` and
// `data-glyph="fill"` so touch scaling applies without distorting contour shapes. Every glyph registers with `isGlyph`.
import {
  createContext,
  createElement,
  forwardRef,
  useContext,
  useId,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type SVGProps,
} from 'react'

/** SVG attributes for a glyph. The icon set owns its stroke weight unless `IconProvider` or theme settings override it. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of an icon pack, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** One SVG primitive inside a glyph. */
export type GlyphNode =
  | readonly ['path', string]
  | readonly ['path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', Readonly<Record<string, string | number>>]

/** Optional styling overrides for stroke-based packs (sharp miter corners, butt/square terminals, solid focal dots, negative-space slash masks). */
export interface SvgGlyphOptions {
  readonly weight?: 'standard' | 'emphasis'
  readonly stroke?: number
  readonly sharp?: boolean | 'square'
  readonly cap?: 'round' | 'butt' | 'square'
  readonly solidFillNoStroke?: boolean
  readonly slash?: readonly string[]
}

/** Internal resolved SVG attributes supplied by `IconProvider` when local icon rendering settings are active. */
export interface ActiveIconStyle {
  readonly style: CSSProperties
  readonly secOpacity?: '' | undefined
  readonly secTone?: 'accent' | 'spot' | 'muted' | undefined
}

export const IconStyleContext = createContext<ActiveIconStyle | null>(null)

export function useActiveIconStyle(): ActiveIconStyle | null {
  return useContext(IconStyleContext)
}

/** Every drawing produced by the toolkit's icon packs, plus pack-aware chrome proxies (`isGlyph`). */
const DRAWINGS = new WeakSet<object>()
const GLYPH_CAPS = new WeakMap<object, 'round' | 'butt' | 'square'>()

/** Register a glyph component so `Button` recognizes it for optical padding and `MorphIcon` can match its native cap. */
export function registerGlyph<T extends object>(drawing: T, cap?: 'round' | 'butt' | 'square'): T {
  DRAWINGS.add(drawing)
  if (cap) GLYPH_CAPS.set(drawing, cap)
  return drawing
}

/** Native stroke-linecap of a registered stroke glyph (`undefined` for filled-contour glyphs). */
export function glyphCap(type: unknown): 'round' | 'butt' | 'square' | undefined {
  return typeof type === 'object' && type !== null ? GLYPH_CAPS.get(type) : undefined
}

/** True for the component of a drawing of any Sigrid icon pack (the `type` of its element), and for nothing else. */
export function isGlyph(type: unknown): boolean {
  return typeof type === 'object' && type !== null && DRAWINGS.has(type)
}

function secondaryRole(raw: Readonly<Record<string, string | number>>): 'both' | 'fill' | 'stroke' | 'opacity' | undefined {
  if ('fillOpacity' in raw && 'strokeOpacity' in raw) return 'both'
  if ('fillOpacity' in raw) return 'fill'
  if ('strokeOpacity' in raw) return 'stroke'
  if ('opacity' in raw) return 'opacity'
  return undefined
}

function buildNodes(nodes: readonly GlyphNode[], solidFillNoStroke = false) {
  return nodes.map((node, index) => {
    if (typeof node[1] === 'string') return createElement('path', { key: `p${index}`, d: node[1] })
    const raw = node[1]
    const sec = secondaryRole(raw)
    const suppressStroke = solidFillNoStroke && raw['fill'] === 'currentColor' && !('stroke' in raw)
    const attrs = suppressStroke || sec
      ? {
          ...raw,
          ...(suppressStroke ? { stroke: 'none' } : {}),
          ...(sec ? { 'data-glyph-sec': sec } : {}),
        }
      : raw
    return createElement(node[0], { key: `${node[0][0]}${index}`, ...attrs })
  })
}

function mergeGlyphProps(props: GlyphProps, active: ActiveIconStyle | null): GlyphProps {
  if (!active) return props
  const hasVars = Object.keys(active.style).length > 0
  return {
    ...props,
    ...(hasVars ? { style: props.style ? { ...active.style, ...props.style } : active.style } : {}),
    ...(active.secOpacity !== undefined ? { 'data-local-sec-opacity': '' } : {}),
    ...(active.secTone !== undefined ? { 'data-local-sec-tone': active.secTone } : {}),
  } as GlyphProps
}

/** A stroke glyph from SVG shape nodes (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`) on the 24px grid. */
export function svgGlyph(name: string, nodes: readonly GlyphNode[], options: 'standard' | 'emphasis' | SvgGlyphOptions = 'standard'): Glyph {
  const opts: SvgGlyphOptions = typeof options === 'string' ? { weight: options } : options
  const weight = opts.weight ?? 'standard'
  const sharpMode = opts.sharp === 'square' ? 'square' : opts.sharp === true ? '' : undefined
  const sharp = sharpMode !== undefined
  const cap = sharpMode === 'square' ? 'square' : sharpMode === '' ? 'butt' : (opts.cap ?? 'round')
  const strokeWidth = weight === 'emphasis' ? 2.5 : (opts.stroke ?? 2)
  const children = buildNodes(nodes, opts.solidFillNoStroke === true)
  const slash = opts.slash
  const slashNodes = slash?.map((d, index) => createElement('path', { key: `s${index}`, d }))
  const drawing = slash && slash.length > 0
    ? forwardRef<SVGSVGElement, GlyphProps>((rawProps, ref) => {
        const active = useActiveIconStyle()
        const props = mergeGlyphProps(rawProps, active)
        const maskId = useId()
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap={cap}
            strokeLinejoin={sharp ? 'miter' : 'round'}
            strokeMiterlimit={sharp ? 3 : undefined}
            {...props}
            ref={ref}
            strokeWidth={strokeWidth}
            data-glyph={weight === 'emphasis' ? 'emphasis' : ''}
            data-glyph-sharp={sharpMode}
            data-glyph-cap={!sharp && cap === 'butt' ? 'butt' : undefined}
          >
            <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
              <rect width={24} height={24} data-glyph-slash-base="" />
              {slash.map((d, index) => (
                <path key={`m${index}`} d={d} data-glyph-slash-cut="" />
              ))}
            </mask>
            <g mask={`url(#${maskId})`}>{children}</g>
            {slashNodes}
          </svg>
        )
      })
    : forwardRef<SVGSVGElement, GlyphProps>((rawProps, ref) => {
        const active = useActiveIconStyle()
        const props = mergeGlyphProps(rawProps, active)
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap={cap}
            strokeLinejoin={sharp ? 'miter' : 'round'}
            strokeMiterlimit={sharp ? 3 : undefined}
            {...props}
            ref={ref}
            strokeWidth={strokeWidth}
            data-glyph={weight === 'emphasis' ? 'emphasis' : ''}
            data-glyph-sharp={sharpMode}
            data-glyph-cap={!sharp && cap === 'butt' ? 'butt' : undefined}
          >
            {children}
          </svg>
        )
      })
  drawing.displayName = name
  return registerGlyph(drawing, cap)
}

/**
 * A filled-contour glyph (`fill="currentColor"`, no stroke) for icon sets whose drawings are baked as filled paths
 * (such as Phosphor on `0 0 256 256`, Remix Icon on `0 0 24 24`, or a contour with `fillRule="evenodd"`). Marks
 * `data-glyph="fill"` so touch sizing matches stroke packs without applying `stroke-width` overrides.
 */
export function fillGlyph(name: string, nodes: readonly GlyphNode[], viewBox: string = '0 0 24 24', weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const children = buildNodes(nodes)
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((rawProps, ref) => {
    const active = useActiveIconStyle()
    const props = mergeGlyphProps(rawProps, active)
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox={viewBox} fill="currentColor" stroke="none" {...props} ref={ref} data-glyph={weight === 'emphasis' ? 'fill-emphasis' : 'fill'}>
        {children}
      </svg>
    )
  })
  drawing.displayName = name
  return registerGlyph(drawing)
}
