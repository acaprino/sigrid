// Shared SVG glyph factory for Sigrid icon packs.
// Outline stroke glyphs draw on a 24x24 viewBox with `currentColor` stroke, at the stroke their set's author drew them
// with (`--glyph-stroke`: the toolkit sets none of its own, and `--font-icon-stroke` is a stroke the app chose).
// Sharp styles mark `data-glyph-sharp=""` (`butt`/`miter`) or `data-glyph-sharp="square"` (`square`/`miter`),
// while `Dreamdiver` marks `data-glyph-cap="butt"` to preserve crisp `butt` terminals with calm `round` joins.
// Multi-layer secondary shapes (`opacity`, `fillOpacity`, `strokeOpacity`) mark `data-glyph-sec` so `IconProvider` and
// `applyIconSettings` can tune secondary opacity and accent tone across all duotone, two-tone, duocolor and bulk packs.
// Filled-contour glyphs (`Phosphor`, `Remix`, `MingCute`, `Omakase` filled/bold) render with `fill="currentColor"` and
// `data-glyph="fill"` so touch scaling applies without distorting contour shapes. Every glyph registers with `isGlyph`.
// A set that draws an icon once for each size (`fits`) gets the drawing made for the size it is drawn at, with the
// stroke its author fitted to it; `src/internal/glyph-fit.ts` reads the size.
import {
  createContext,
  createElement,
  forwardRef,
  useContext,
  useId,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type SVGProps,
} from 'react'
import { fitIndex, useGlyphFit } from './glyph-fit'

/** SVG attributes for a glyph. The icon set owns its stroke weight unless `IconProvider` or theme settings override it. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of an icon pack, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** One SVG primitive inside a glyph. */
export type GlyphNode =
  | readonly ['path', string]
  | readonly ['path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', Readonly<Record<string, string | number>>]

/**
 * One drawing of a glyph, made for a size: used from `size` CSS pixels up to the next drawing's. What it leaves out is
 * the glyph's own (its 24px drawing), so a drawing can change only the stroke.
 */
export interface GlyphFit {
  readonly size: number
  readonly nodes?: readonly GlyphNode[]
  /** Stroke glyphs: the stroke the paths were fitted with, in units of the 24px grid. */
  readonly stroke?: number
  /** Stroke glyphs: the slash of this drawing, where the glyph has one. */
  readonly slash?: readonly string[]
  /** Filled glyphs: the grid of this drawing (`0 0 16 16`). */
  readonly viewBox?: string
}

/** Optional styling overrides for stroke-based packs (sharp miter corners, butt/square terminals, solid focal dots, negative-space slash masks). */
export interface SvgGlyphOptions {
  readonly weight?: 'standard' | 'emphasis'
  readonly stroke?: number
  readonly sharp?: boolean | 'square'
  readonly cap?: 'round' | 'butt' | 'square'
  readonly solidFillNoStroke?: boolean
  readonly slash?: readonly string[]
  /** The drawings of this glyph by size, ascending. The glyph takes the one for the size it is drawn at, with its stroke. */
  readonly fits?: readonly GlyphFit[]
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
const GLYPH_STROKES = new WeakMap<object, (px: number) => number>()

/**
 * Register a glyph component so `Button` recognizes it for optical padding and `MorphIcon` can match its native cap
 * and the stroke its set draws at a size.
 */
export function registerGlyph<T extends object>(drawing: T, cap?: 'round' | 'butt' | 'square', strokeAt?: (px: number) => number): T {
  DRAWINGS.add(drawing)
  if (cap) GLYPH_CAPS.set(drawing, cap)
  if (strokeAt) GLYPH_STROKES.set(drawing, strokeAt)
  return drawing
}

/** The stroke a registered stroke glyph draws at a size in CSS pixels, on the 24px grid (`undefined` for filled-contour glyphs). */
export function glyphStroke(type: unknown, px: number): number | undefined {
  return typeof type === 'object' && type !== null ? GLYPH_STROKES.get(type)?.(px) : undefined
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

const noFit = <T,>(_className: string | undefined, ref: Ref<T> | undefined) => [-1, ref] as const
const noMask = () => undefined

interface StrokeDrawing {
  readonly children: ReactNode
  readonly slash: readonly string[] | undefined
  readonly stroke: number
  /** The stroke for the stylesheet, built once: a glyph with no style of its own allocates nothing when it draws. */
  readonly style: CSSProperties
}

const strokeStyle = (stroke: number) => ({ '--glyph-stroke': stroke }) as CSSProperties

/** A stroke glyph from SVG shape nodes (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`) on the 24px grid. */
export function svgGlyph(name: string, nodes: readonly GlyphNode[], options: 'standard' | 'emphasis' | SvgGlyphOptions = 'standard'): Glyph {
  const opts: SvgGlyphOptions = typeof options === 'string' ? { weight: options } : options
  const weight = opts.weight ?? 'standard'
  const sharpMode = opts.sharp === 'square' ? 'square' : opts.sharp === true ? '' : undefined
  const sharp = sharpMode !== undefined
  const cap = sharpMode === 'square' ? 'square' : sharpMode === '' ? 'butt' : (opts.cap ?? 'round')
  const solid = opts.solidFillNoStroke === true
  const ownStroke = weight === 'emphasis' ? 2.5 : (opts.stroke ?? 2)
  const own: StrokeDrawing = {
    children: buildNodes(nodes, solid),
    slash: opts.slash && opts.slash.length > 0 ? opts.slash : undefined,
    stroke: ownStroke,
    style: strokeStyle(ownStroke),
  }
  const fits = opts.fits && opts.fits.length > 0 ? opts.fits : undefined
  const sizes = fits?.map((fit) => fit.size)
  // An emphasised glyph keeps its own heavier stroke, which no rule replaces.
  const standard = weight !== 'emphasis'
  // A drawing is built when a glyph first takes it: most sizes are never drawn.
  const built: Array<StrokeDrawing | undefined> = []
  const drawingAt = (index: number): StrokeDrawing => {
    const fit = fits?.[index]
    if (!fit) return own
    const stroke = fit.stroke ?? own.stroke
    return built[index] ??= {
      children: fit.nodes ? buildNodes(fit.nodes, solid) : own.children,
      slash: fit.slash && fit.slash.length > 0 ? fit.slash : own.slash,
      stroke,
      style: stroke === own.stroke ? own.style : strokeStyle(stroke),
    }
  }
  const useFit = sizes ? (className: string | undefined, ref: Ref<SVGSVGElement> | undefined) => useGlyphFit(sizes, className, ref) : noFit
  const useMask = own.slash ? useId : noMask
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((rawProps, forwarded) => {
    const active = useActiveIconStyle()
    const props = mergeGlyphProps(rawProps, active)
    const maskId = useMask()
    const [index, ref] = useFit(props.className, forwarded)
    const { children, slash, stroke, style } = drawingAt(index)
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
        strokeWidth={stroke}
        data-glyph={weight === 'emphasis' ? 'emphasis' : ''}
        data-glyph-sharp={sharpMode}
        data-glyph-cap={!sharp && cap === 'butt' ? 'butt' : undefined}
        style={!standard ? props.style : props.style ? { ...style, ...props.style } : style}
      >
        {slash && maskId ? (
          <>
            <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
              <rect width={24} height={24} data-glyph-slash-base="" />
              {slash.map((d, i) => (
                <path key={`m${i}`} d={d} data-glyph-slash-cut="" />
              ))}
            </mask>
            <g mask={`url(#${maskId})`}>{children}</g>
            {slash.map((d, i) => createElement('path', { key: `s${i}`, d }))}
          </>
        ) : children}
      </svg>
    )
  })
  drawing.displayName = name
  return registerGlyph(drawing, cap, fits && sizes ? (px) => fits[fitIndex(sizes, px)]?.stroke ?? ownStroke : () => ownStroke)
}

interface FillDrawing {
  readonly children: ReactNode
  readonly viewBox: string
}

/**
 * A filled-contour glyph (`fill="currentColor"`, no stroke) for icon sets whose drawings are baked as filled paths
 * (such as Phosphor on `0 0 256 256`, Remix Icon on `0 0 24 24`, or a contour with `fillRule="evenodd"`). Marks
 * `data-glyph="fill"` so touch sizing matches stroke packs without applying `stroke-width` overrides. `fits` are the
 * drawings a set made for other sizes, ascending (Fluent's 16px drawing on `0 0 16 16`): the glyph takes the one for
 * the size it is drawn at.
 */
export function fillGlyph(name: string, nodes: readonly GlyphNode[], viewBox: string = '0 0 24 24', weight: 'standard' | 'emphasis' = 'standard', fits?: readonly GlyphFit[]): Glyph {
  const own: FillDrawing = { children: buildNodes(nodes), viewBox }
  const sizes = fits && fits.length > 0 ? fits.map((fit) => fit.size) : undefined
  const built: Array<FillDrawing | undefined> = []
  const drawingAt = (index: number): FillDrawing => {
    const fit = fits?.[index]
    if (!fit) return own
    return built[index] ??= { children: fit.nodes ? buildNodes(fit.nodes) : own.children, viewBox: fit.viewBox ?? viewBox }
  }
  const useFit = sizes ? (className: string | undefined, ref: Ref<SVGSVGElement> | undefined) => useGlyphFit(sizes, className, ref) : noFit
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((rawProps, forwarded) => {
    const active = useActiveIconStyle()
    const props = mergeGlyphProps(rawProps, active)
    const [index, ref] = useFit(props.className, forwarded)
    const fit = drawingAt(index)
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox={fit.viewBox} fill="currentColor" stroke="none" {...props} ref={ref} data-glyph={weight === 'emphasis' ? 'fill-emphasis' : 'fill'}>
        {fit.children}
      </svg>
    )
  })
  drawing.displayName = name
  return registerGlyph(drawing)
}
