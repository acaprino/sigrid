// Pack-aware chrome glyphs used directly by toolkit controls (chevrons, checks, grips, sort arrows, item kinds).
// Each component keeps the exact `Glyph` ref/SVG contract (no wrapper `<span>`, registered with `isGlyph`) while
// reading the active `IconProvider` pack and falling back to `SigridIcons`.
import { forwardRef } from 'react'
import { registerGlyph, type Glyph, type GlyphProps } from './glyph'
import { useActiveIconPack, type ChromeGlyphName } from './icon-pack'
import {
  ArrowDown as SigridArrowDown,
  ArrowRight as SigridArrowRight,
  ArrowUp as SigridArrowUp,
  Check as SigridCheck,
  ChevronDown as SigridChevronDown,
  ChevronLeft as SigridChevronLeft,
  ChevronRight as SigridChevronRight,
  ChevronUp as SigridChevronUp,
  Circle as SigridCircle,
  EmphasizedCheck as SigridEmphasizedCheck,
  FileText as SigridFileText,
  GripVertical as SigridGripVertical,
  Link as SigridLink,
  Mail as SigridMail,
  Maximize as SigridMaximize,
  Refresh as SigridRefresh,
  Search as SigridSearch,
  TextAlignLeft as SigridTextAlignLeft,
} from './SigridIcons'

/** Built-in SigridIcons drawings for the toolkit's internal chrome. */
export const SIGRID_CHROME: Readonly<Record<ChromeGlyphName, Glyph>> = {
  arrowDown: SigridArrowDown,
  arrowRight: SigridArrowRight,
  arrowUp: SigridArrowUp,
  check: SigridCheck,
  chevronDown: SigridChevronDown,
  chevronLeft: SigridChevronLeft,
  chevronRight: SigridChevronRight,
  chevronUp: SigridChevronUp,
  circle: SigridCircle,
  emphasizedCheck: SigridEmphasizedCheck,
  fileText: SigridFileText,
  gripVertical: SigridGripVertical,
  link: SigridLink,
  mail: SigridMail,
  maximize: SigridMaximize,
  refresh: SigridRefresh,
  search: SigridSearch,
  textAlignLeft: SigridTextAlignLeft,
}

function chromeGlyph(key: ChromeGlyphName, displayName: string): Glyph {
  const fallback = SIGRID_CHROME[key]
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => {
    const pack = useActiveIconPack()
    const Component = pack?.chrome[key] ?? fallback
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
