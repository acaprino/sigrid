// Pack-aware chrome glyphs used directly by toolkit controls (chevrons, checks, grips, sort arrows, item kinds).
// Each component keeps the exact `Glyph` ref/SVG contract (no wrapper `<span>`, registered with `isGlyph`) while
// reading the active `IconProvider` pack (defaulting to `DREAMDIVER_ICONS` only when no `IconProvider` is mounted —
// never falling back across packs once a pack is chosen).
import { forwardRef } from 'react'
import { registerGlyph, type Glyph, type GlyphProps } from './glyph'
import { useActiveIconPack, type ChromeGlyphName } from './icon-pack'
import { DREAMDIVER_ICONS } from './DreamdiverIcons'

function chromeGlyph(key: ChromeGlyphName, displayName: string): Glyph {
  const defaultGlyph = DREAMDIVER_ICONS.chrome[key]
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => {
    const pack = useActiveIconPack()
    const Component = pack ? pack.chrome[key] : defaultGlyph
    return <Component {...props} ref={ref} />
  })
  drawing.displayName = displayName
  return registerGlyph(drawing)
}

export const ArrowDown = chromeGlyph('arrowDown', 'ArrowDown')
export const ArrowRight = chromeGlyph('arrowRight', 'ArrowRight')
export const ArrowUp = chromeGlyph('arrowUp', 'ArrowUp')
export const Check = chromeGlyph('check', 'Check')
export const ChevronDown = chromeGlyph('chevronDown', 'ChevronDown')
export const ChevronLeft = chromeGlyph('chevronLeft', 'ChevronLeft')
export const ChevronRight = chromeGlyph('chevronRight', 'ChevronRight')
export const ChevronUp = chromeGlyph('chevronUp', 'ChevronUp')
export const Circle = chromeGlyph('circle', 'Circle')
export const EmphasizedCheck = chromeGlyph('emphasizedCheck', 'EmphasizedCheck')
export const FileText = chromeGlyph('fileText', 'FileText')
export const GripVertical = chromeGlyph('gripVertical', 'GripVertical')
export const Link = chromeGlyph('link', 'Link')
export const Mail = chromeGlyph('mail', 'Mail')
export const Maximize = chromeGlyph('maximize', 'Maximize')
export const Refresh = chromeGlyph('refresh', 'Refresh')
export const Search = chromeGlyph('search', 'Search')
export const TextAlignLeft = chromeGlyph('textAlignLeft', 'TextAlignLeft')
