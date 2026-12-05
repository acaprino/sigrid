// SigridIcons supplies the glyphs Sigrid uses in its interface (R6). Standalone SVGs live alongside this module.
// A rendered glyph reads its stroke from the theme, and its colour from the text around it. Toolkit parts take
// shared glyphs here. Apps select their meanings through Icon (src/icons.tsx).
import { forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react'

/** SVG attributes for a glyph. The icon set owns its stroke weight. */
export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'strokeWidth'>
/** A drawing of the set, as a component. */
export type Glyph = ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>

/** Every drawing of the set, so that a part can tell a glyph among its children (a button, to space it: `isGlyph`). */
const DRAWINGS = new WeakSet<object>()

/** True for the component of a drawing of the set (the `type` of its element), and for nothing else. */
export function isGlyph(type: unknown): boolean {
  return typeof type === 'object' && type !== null && DRAWINGS.has(type)
}

/** A glyph from its paths on the 24px grid. Standard outlines read their stroke from the theme. */
function glyph(name: string, paths: readonly string[], weight: 'standard' | 'emphasis' = 'standard'): Glyph {
  const drawing = forwardRef<SVGSVGElement, GlyphProps>((props, ref) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props} ref={ref} strokeWidth={weight === 'emphasis' ? 2.5 : 2} data-glyph={weight === 'emphasis' ? 'emphasis' : ''}>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  ))
  drawing.displayName = name
  DRAWINGS.add(drawing)
  return drawing
}

// Drawings shared with the SigridIcons outline collection.
export const Archive = glyph('Archive', ['M10.5 11.5h3M20 8v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8m17 0V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3z'])
export const ArrowDown = glyph('ArrowDown', ['M12 4.5v15m6-5.625L12 19.5l-6-5.625'])
export const ArrowLeft = glyph('ArrowLeft', ['M19.5 12h-15m5.625 6L4.5 12l5.625-6'])
export const ArrowRight = glyph('ArrowRight', ['M4.5 12h15m-5.625 6 5.625-6-5.625-6'])
export const ArrowUp = glyph('ArrowUp', ['M12 19.5v-15m6 5.625L12 4.5l-6 5.625'])
export const ArrowUpDown = glyph('ArrowUpDown', ['M7.5 17.5v-11M4 10l3.5-3.5L11 10m5.5-3.5v11M13 14l3.5 3.5L20 14'])
export const Bell = glyph('Bell', ['M15.019 17h-6.04m6.04 0h3.614c1.876 0 1.559-1.86.61-2.804C15.825 10.801 20.68 3 11.999 3s-3.825 7.8-7.243 11.196c-.913.908-1.302 2.804.61 2.804H8.98m6.039 0c0 1.925-.648 4-3.02 4s-3.02-2.075-3.02-4'])
export const Calendar = glyph('Calendar', ['M16.5 5V3m-9 2V3M3.25 8h17.5M3 10.044c0-2.115 0-3.173.436-3.981a3.9 3.9 0 0 1 1.748-1.651C6.04 4 7.16 4 9.4 4h5.2c2.24 0 3.36 0 4.216.412.753.362 1.364.94 1.748 1.65.436.81.436 1.868.436 3.983v4.912c0 2.115 0 3.173-.436 3.981a3.9 3.9 0 0 1-1.748 1.651C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.412a3.9 3.9 0 0 1-1.748-1.65C3 18.128 3 17.07 3 14.955z'])
export const ChatMessages = glyph('ChatMessages', ['M5 12a5 5 0 0 1 7 7m-7-7a5 5 0 0 0-2 4 5 5 0 0 0 .224 1.483c.272.88.076 1.86-.099 2.784a.468.468 0 0 0 .592.539c.848-.232 1.691-.43 2.557-.112A5 5 0 0 0 8 21a4.99 4.99 0 0 0 4-2m-7-7c0-4.685 2.875-9 8-9a8 8 0 0 1 7.532 10.7c-.476 1.326.037 3.102.337 4.568a.451.451 0 0 1-.584.526c-1.312-.41-2.852-.986-4.085-.466-1.334.562-2.736.672-4.2.672'])
const CHECK_PATHS = ['m6 13.626 1.606 1.722c.886.95 1.329 1.424 1.825 1.574.436.131.9.096 1.315-.1.473-.224.852-.761 1.612-1.836L18 7']
export const Check = glyph('Check', CHECK_PATHS)
export const EmphasizedCheck = glyph('EmphasizedCheck', CHECK_PATHS, 'emphasis')
export const ChevronDown = glyph('ChevronDown', ['m6 9 6 6 6-6'])
export const ChevronLeft = glyph('ChevronLeft', ['m15 6-6 6 6 6'])
export const ChevronRight = glyph('ChevronRight', ['m9 18 6-6-6-6'])
export const ChevronUp = glyph('ChevronUp', ['m18 15-6-6-6 6'])
export const Circle = glyph('Circle', ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0'])
export const ClockCircle = glyph('ClockCircle', ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', 'M12 6v6l4 2'])
export const Cloud = glyph('Cloud', ['M20.278 17.497c3.678-3.154-.214-7.384-4.256-7.384C13.175-.969-3.526 8.197 3.875 16.55'])
export const Code = glyph('Code', ['m17.09 7.974.23.23c1.789 1.79 2.684 2.684 2.684 3.796s-.895 2.006-2.684 3.796l-.23.23M13.876 5l-3.751 14M6.91 7.974l-.23.23C4.892 9.994 3.997 10.888 3.997 12s.895 2.006 2.685 3.796l.23.23'])
export const CogFour = glyph('CogFour', ['M14.5 12a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0', 'M10 4.89c0 1.435-1.802 2.534-3.074 1.792-2.271-1.223-3.996 2.145-1.99 3.496 1.224.714 1.225 2.88 0 3.595-2.163 1.311-.189 4.66 1.99 3.486 1.379-.804 3.075.512 3.075 1.956 0 2.411 3.98 2.349 3.98 0 0-1.471 1.67-2.775 3.074-1.956 2.24 1.207 4.168-2.312 1.99-3.486-1.226-.715-1.225-2.89 0-3.604 2.163-1.311.19-4.66-1.99-3.487-1.243.726-3.073-.363-3.074-1.792 0-2.56-3.98-2.48-3.98 0'])
export const Columns = glyph('Columns', ['M17.5 3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm-8 0a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z'])
export const Copy = glyph('Copy', ['M20.829 12.861c.171-.413.171-.938.171-1.986s0-1.573-.171-1.986a2.25 2.25 0 0 0-1.218-1.218c-.413-.171-.938-.171-1.986-.171H11.1c-1.26 0-1.89 0-2.371.245a2.25 2.25 0 0 0-.984.984C7.5 9.209 7.5 9.839 7.5 11.1v6.525c0 1.048 0 1.573.171 1.986.229.551.667.99 1.218 1.218.413.171.938.171 1.986.171s1.573 0 1.986-.171m7.968-7.968a2.25 2.25 0 0 1-1.218 1.218c-.413.171-.938.171-1.986.171s-1.573 0-1.986.171a2.25 2.25 0 0 0-1.218 1.218c-.171.413-.171.938-.171 1.986s0 1.573-.171 1.986a2.25 2.25 0 0 1-1.218 1.218m7.968-7.968a11.68 11.68 0 0 1-7.75 7.9l-.218.068M16.5 7.5v-.9c0-1.26 0-1.89-.245-2.371a2.25 2.25 0 0 0-.983-.984C14.79 3 14.16 3 12.9 3H6.6c-1.26 0-1.89 0-2.371.245a2.25 2.25 0 0 0-.984.984C3 4.709 3 5.339 3 6.6v6.3c0 1.26 0 1.89.245 2.371.216.424.56.768.984.984.48.245 1.111.245 2.372.245H7.5'])
export const CornerUpLeft = glyph('CornerUpLeft', ['M5 10.027h10a4 4 0 0 1 4 4V19M9.78 5 5 10.027l4.78 5.028'])
export const DangerTriangle = glyph('DangerTriangle', ['M12 8.5V14m0 3.247v-.5m-6.02-5.985C8.608 5.587 9.92 3 12 3s3.393 2.587 6.02 7.762l.327.644c2.182 4.3 3.274 6.45 2.287 8.022C19.648 21 17.208 21 12.327 21h-.654c-4.88 0-7.321 0-8.307-1.572s.105-3.722 2.287-8.022z'])
export const Database = glyph('Database', ['M12 3C7.582 3 4 4.29 4 5.88c0 4.16 16 4.16 16 0C20 4.29 16.418 3 12 3m8 8.75c0 4.667-16 4.667-16 0', 'M4 6v12.165c0 3.78 16 3.78 16 0V6'])
export const Dislike = glyph('Dislike', ['M10.46 13.895H4.927C2.381 13.895 5.691 3 7.515 3h12.521c.532 0 .964.424.964.947v9.385a.95.95 0 0 1-.502.832c-2.062 1.106-4.481 2.012-5.678 4.129l-1.28 2.266a.87.87 0 0 1-.762.441c-3.18 0-2.237-4.63-1.805-6.47a.52.52 0 0 0-.513-.635'])
export const Dots = glyph('Dots', ['M12 12.313v-.626m5 .626v-.626m-10 .626v-.626'])
export const Download = glyph('Download', ['M4 16.004V17a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1M12 4.5v11m3.5-3.5L12 15.5 8.5 12'])
export const ExternalLink = glyph('ExternalLink', ['M21 9.75V3h-6.75M21 3l-8.25 8.25M9.4 3c-2.24 0-3.36 0-4.216.436a4 4 0 0 0-1.748 1.748C3 6.04 3 7.16 3 9.4v5.2c0 2.24 0 3.36.436 4.216a4 4 0 0 0 1.748 1.748C6.04 21 7.16 21 9.4 21h5.2c2.24 0 3.36 0 4.216-.436a4 4 0 0 0 1.748-1.748C21 17.96 21 16.84 21 14.6v-1.1'])
export const File = glyph('File', ['M9.728 3H7.5a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h9a2.25 2.25 0 0 0 2.25-2.25V12M9.728 3C10.971 3 12 4.007 12 5.25V7.5a2.25 2.25 0 0 0 2.25 2.25h2.25A2.25 2.25 0 0 1 18.75 12M9.728 3c3.69 0 9.022 5.36 9.022 9'])
export const FileText = glyph('FileText', ['M9.478 3H7.25A2.25 2.25 0 0 0 5 5.25v13.5A2.25 2.25 0 0 0 7.25 21h9a2.25 2.25 0 0 0 2.25-2.25V12M9.478 3c1.243 0 2.272 1.007 2.272 2.25V7.5A2.25 2.25 0 0 0 14 9.75h2.25A2.25 2.25 0 0 1 18.5 12M9.478 3c3.69 0 9.022 5.36 9.022 9M9 16.5h6m-6-3h4'])
export const Film = glyph('Film', ['M7.4 3.468v17.064m9-17.064v17.064M7.401 7.473H3.486M7.401 12H3.027m4.374 4.473H3.432m17.469-9h-3.915M20.901 12h-4.374m-.054 0h-9.9m14.328 4.473h-3.969M3 12c0-4.243 0-6.364 1.318-7.682S7.758 3 12 3s6.364 0 7.682 1.318S21 7.758 21 12s0 6.364-1.318 7.682S16.242 21 12 21s-6.364 0-7.682-1.318S3 16.242 3 12'])
export const Filter = glyph('Filter', ['M4.5 7h15M7 12h10m-7 5h4'])
export const Folder = glyph('Folder', ['M3 6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'])
export const FolderPlus = glyph('FolderPlus', ['M3 6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm7 7.25h4m-2-2v4'])
export const GitBranch = glyph('GitBranch', ['M6 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6', 'M18 9a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 0a9 9 0 0 1-9 9m-3-3V3'])
export const Globe = glyph('Globe', ['M12 21a9 9 0 1 0 0-18m0 18a9 9 0 1 1 0-18m0 18c2.761 0 3.941-5.163 3.941-9S14.761 3 12 3m0 18c-2.761 0-3.941-5.163-3.941-9S9.239 3 12 3M3.5 9h17m-17 6h17'])
export const GripVertical = glyph('GripVertical', ['M9.667 12H9m6 0h-.667M9.667 7H9m6 0h-.667M9.667 17H9m6 0h-.667'])
export const Inbox = glyph('Inbox', ['M3.25 13h3.68a2 2 0 0 1 1.664.89l.812 1.22a2 2 0 0 0 1.664.89h1.86a2 2 0 0 0 1.664-.89l.812-1.22A2 2 0 0 1 17.07 13h3.68', 'm5.45 4.11-2.162 7.847A8 8 0 0 0 3 14.082V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4.918a8 8 0 0 0-.288-2.125L18.55 4.11A2 2 0 0 0 16.76 3H7.24a2 2 0 0 0-1.79 1.11'])
export const InfoCircle = glyph('InfoCircle', ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', 'M12 16v-5h-.5m0 5h1M12 8.5V8'])
export const Key = glyph('Key', ['m15.362 9.065 1.32 1.32c.995.995 1.345-.84 2.734-1.07.466-.078.877-.236 1.053-.752.156-.456-.021-.885-.574-1.438L18.5 5.731M7.5 21a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9m3.5-8L21 3'])
export const Label = glyph('Label', ['m10.98 20.194-7.298-7.298c-.37-.37-.58-.87-.587-1.392L3 4.015A1 1 0 0 1 4.015 3l7.489.095a2 2 0 0 1 1.392.587l7.298 7.298c.674.673 1.192 1.959.424 2.727l-6.91 6.91c-.769.769-2.055.25-2.728-.423M8.019 7.552l-.707-.707'])
export const LayersThree = glyph('LayersThree', ['m21 12-9 4-9-4m18 4-9 4-9-4m18-8-9 4-9-4 9-4z'])
export const Layout = glyph('Layout', ['M9 10v10M20.5 9.5h-17M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const Like = glyph('Like', ['M14.54 10.105h5.533c2.546 0-.764 10.895-2.588 10.895H4.964A.956.956 0 0 1 4 20.053v-9.385c0-.347.193-.666.502-.832C6.564 8.73 8.983 7.824 10.18 5.707l1.28-2.266A.87.87 0 0 1 12.222 3c3.18 0 2.237 4.63 1.805 6.47a.52.52 0 0 0 .513.635'])
export const Link = glyph('Link', ['m15.988 13 3.902-3.902c1.437-1.437 1.485-3.718.107-5.095-1.377-1.378-3.658-1.33-5.095.107L11 8.012m2 7.95-3.892 3.88c-1.432 1.43-3.64 1.615-5.082.107-1.442-1.507-1.326-3.639.107-5.068L8.025 11M9 15l6-6'])
export const List = glyph('List', ['M8 6.5h12M8 12h12M8 17.5h12M4 6.5h1M4 12h1m-1 5.5h1'])
export const ListCheck = glyph('ListCheck', ['M7.5 16.039 4.688 19.5 3 18.346m4.5-8.077-2.812 3.462L3 12.577M7.5 4.5 4.688 7.962 3 6.808M11 17.5h10M11 12h10M11 6.5h10'])
export const ListNumber = glyph('ListNumber', ['M11 17.5h10M11 12h10M11 6.5h10M3.5 15.455v-.174c0-.777.672-1.406 1.5-1.406h.04c.807 0 1.46.613 1.46 1.368 0 .33-.114.65-.324.912L3.5 19.5h3m-3-14.063 2-.937v5.625'])
export const Logout = glyph('Logout', ['M13.496 21H6.5c-1.105 0-2-1.151-2-2.571V5.57c0-1.419.895-2.57 2-2.57h7M16 15.5l3.5-3.5L16 8.5m-6.5 3.496h10'])
export const Mail = glyph('Mail', ['m2.357 7.714 6.98 4.654c.963.641 1.444.962 1.964 1.087.46.11.939.11 1.398 0 .52-.125 1.001-.446 1.964-1.087l6.98-4.654M7.157 19.5h9.686c1.68 0 2.52 0 3.162-.327a3 3 0 0 0 1.31-1.311c.328-.642.328-1.482.328-3.162V9.3c0-1.68 0-2.52-.327-3.162a3 3 0 0 0-1.311-1.311c-.642-.327-1.482-.327-3.162-.327H7.157c-1.68 0-2.52 0-3.162.327a3 3 0 0 0-1.31 1.311c-.328.642-.328 1.482-.328 3.162v5.4c0 1.68 0 2.52.327 3.162a3 3 0 0 0 1.311 1.311c.642.327 1.482.327 3.162.327'])
export const Maximize = glyph('Maximize', ['M9.4 21c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6m18 0c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21m0-18c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4M9.4 3c-2.24 0-3.36 0-4.216.436a4 4 0 0 0-1.748 1.748C3 6.04 3 7.16 3 9.4'])
export const Microphone = glyph('Microphone', ['M16 6.429C16 4.535 14.21 3 12 3S8 4.535 8 6.429v5.142C8 13.465 9.79 15 12 15s4-1.535 4-3.429z', 'M5 11a7 7 0 1 0 14 0m-7 7v3m-4 0h8'])
export const Minus = glyph('Minus', ['M6 12h12'])
export const Moon = glyph('Moon', ['M21 12.808c-.5 5.347-5.849 9.14-11.107 7.983C-.078 18.6 1.15 3.909 11.11 3 6.395 9.296 14.619 17.462 21 12.808'])
export const Package = glyph('Package', ['M16.5 5.204c-1.19-.617-2.834-1.467-3.77-1.951-.267-.138-.4-.208-.541-.235a1 1 0 0 0-.378 0c-.14.027-.274.097-.542.235L3 7.533v7.826c0 .357 0 .536.054.694q.072.212.226.373c.115.12.273.202.589.366L12 21l8.131-4.208c.316-.164.474-.245.589-.366a1 1 0 0 0 .226-.373c.054-.159.054-.336.054-.692V7.533zM12 21v-9.063m9-4.404-9 4.404M3 7.533l4.5 2.202m4.5 2.202L7.5 9.735m0 0 9-4.531m-9 4.531v2.202'])
export const Paint = glyph('Paint', ['M16.5 5.5h1c1.105 0 2 .395 2 1.5v2a2 2 0 0 1-2 2h-7a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1m5-15.5V4a1 1 0 0 0-1-1h-10a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1z'])
export const PanelLeft = glyph('PanelLeft', ['M9 3.5v17M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const PanelLeftClose = glyph('PanelLeftClose', ['M9 3.5v17m7-5.5-3-3 3-3', 'M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const PanelLeftOpen = glyph('PanelLeftOpen', ['M9 3.5v17M14 9l3 3-3 3', 'M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const PanelRight = glyph('PanelRight', ['M15 3.5v17M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const Paperclip = glyph('Paperclip', ['m3.845 10.224 5.739-5.53c5.429-5.237 14.246 2.843 8.596 8.294l-7.112 6.862c-3.684 3.554-9.667-1.929-5.833-5.628l7.01-6.763c1.939-1.87 5.087 1.015 3.07 2.962L9.492 16'])
export const Pause = glyph('Pause', ['M9 6.5H8a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1m6.5 0h-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1'])
export const Pencil = glyph('Pencil', ['M18.774 10.221 8.801 20.2a2.73 2.73 0 0 1-1.933.8H3v-3.844c0-.724.288-1.419.8-1.931m5 4.974-5-4.974m0 0 9.983-9.995m0 0 1.426-1.428a2.733 2.733 0 0 1 3.867-.001l1.126 1.127a2.733 2.733 0 0 1 0 3.865l-1.428 1.428M13.783 5.23l4.991 4.991'])
export const Pin = glyph('Pin', ['m3 21 4.63-4.631m.005-.005-2.78-2.78c-.954-.953.006-2.996 1.31-3.078 1.178-.075 3.905.352 4.812-.555l2.49-2.49c.617-.618.225-2 .185-2.762-.058-1.016 1.558-2.271 2.415-1.414l4.647 4.648c.86.858-.4 2.469-1.413 2.415-.762-.04-2.145-.432-2.763.185l-2.49 2.49c-.906.907-.48 3.633-.554 4.811-.082 1.305-2.125 2.265-3.08 1.31z'])
export const Play = glyph('Play', ['M14.581 9.402C16.194 10.718 17 11.375 17 12.5s-.806 1.783-2.419 3.098a23 23 0 0 1-1.292.99c-.356.25-.759.508-1.176.762-1.609.978-2.413 1.467-3.134.926-.722-.542-.787-1.675-.918-3.943A33 33 0 0 1 8 12.5c0-.563.023-1.192.06-1.833.132-2.267.197-3.401.919-3.943.721-.541 1.525-.052 3.134.926.417.254.82.512 1.176.762a23 23 0 0 1 1.292.99'])
export const Plus = glyph('Plus', ['M18 12h-6m0 0H6m6 0V6m0 6v6'])
export const Printer = glyph('Printer', ['M19 10V5a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v5m15 0H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1', 'M17.5 20v-3a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v3m-4-7h2'])
export const Redo = glyph('Redo', ['M18.364 18.364A9 9 0 1 1 12 3c4.058 0 6.518 2.705 9 5.5', 'M21 4.5v4h-4'])
export const Refresh = glyph('Refresh', ['M20.5 8c-1.392-3.179-4.823-5-8.522-5C7.299 3 3.453 6.552 3 11.1', 'M16.489 8.4h3.97A.54.54 0 0 0 21 7.86V3.9M3.5 16c1.392 3.179 4.823 5 8.522 5 4.679 0 8.525-3.552 8.978-8.1', 'M7.511 15.6h-3.97a.54.54 0 0 0-.541.54v3.96'])
export const Search = glyph('Search', ['M19 11.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0m-2.107 5.42 3.08 3.08'])
export const Send = glyph('Send', ['m14 10-3 3m9.288-9.969a.535.535 0 0 1 .68.681l-5.924 16.93a.535.535 0 0 1-.994.04l-3.219-7.242a.54.54 0 0 0-.271-.271l-7.242-3.22a.535.535 0 0 1 .04-.993z'])
export const Square = glyph('Square', ['M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const Stop = glyph('Stop', ['M6 12.5c0-2.828 0-4.243.879-5.121C7.757 6.5 9.172 6.5 12 6.5s4.243 0 5.121.879C18 8.257 18 9.672 18 12.5s0 4.243-.879 5.121c-.878.879-2.293.879-5.121.879s-4.243 0-5.121-.879C6 16.743 6 15.328 6 12.5'])
export const Sun = glyph('Sun', ['M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0m-4-9v2m0 14.004v2M5 12H3m18 0h-2m0-7-2 2M5 5l2 2m0 10-2 2m14 0-2-2'])
export const Swatches = glyph('Swatches', ['M6.5 21H18c1.657 0 3-1.398 3-3.123 0-1.308.13-2.63-1.297-3.253M7.98 20.664l10.287-4.67a3.04 3.04 0 0 0 1.436-1.37m-7.613-3.787 3.013-1.718c1.553-.886 3.5-.186 4.198 1.509l.525 1.273a3.23 3.23 0 0 1-.123 2.723m-9.821 3.718c-.5 1.912-2.42 3.047-4.287 2.535-1.867-.513-2.975-2.478-2.475-4.39L6.18 5.27c.452-1.661 2.114-2.624 3.71-2.15l1.17.348c1.615.48 2.536 2.246 2.045 3.918zM6.5 17l-.242.854'])
export const Terminal = glyph('Terminal', ['m8 9 3 3-3 3m5 0h3', 'M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z'])
export const TextAlignLeft = glyph('TextAlignLeft', ['M4.5 6h15m-15 4h10m-10 4h15m-15 4h10'])
export const Trash = glyph('Trash', ['m18 9-.84 8.398c-.127 1.273-.19 1.909-.48 2.39a2.5 2.5 0 0 1-1.075.973C15.098 21 14.46 21 13.18 21h-2.36c-1.279 0-1.918 0-2.425-.24a2.5 2.5 0 0 1-1.076-.973c-.288-.48-.352-1.116-.48-2.389L6 9m7.5 6.5v-5m-3 5v-5m-6-4h4.615m0 0 .386-2.672c.112-.486.516-.828.98-.828h3.038c.464 0 .867.342.98.828l.386 2.672m-5.77 0h5.77m0 0H19.5'])
export const TypeBold = glyph('TypeBold', ['M5 3h8c1.06 0 2.078.474 2.828 1.318S17 6.307 17 7.5s-.421 2.338-1.172 3.182S14.061 12 13 12H5zm0 9h10.039a4.44 4.44 0 0 1 3.154 1.318A4.52 4.52 0 0 1 19.5 16.5a4.52 4.52 0 0 1-1.307 3.182A4.44 4.44 0 0 1 15.038 21H5z'])
export const TypeItalic = glyph('TypeItalic', ['M19 3H9m6 18H5m9.5-18L10 21'])
export const TypeText = glyph('TypeText', ['M12.53 20 7.764 4 3 20m1.596-5.03h6.337m4.244-3.03C16.765 10.933 21 9.925 21 13.451V20m0-5.541c-1.588.504-6.353.504-6.353 3.526 0 3.023 4.765 2.015 6.353-.504'])
export const TypeUnderline = glyph('TypeUnderline', ['M6 3v7.539c0 1.713.632 3.357 1.757 4.569S10.41 17 12 17s3.117-.68 4.243-1.892C17.368 13.896 18 12.252 18 10.538V3M4 21h16'])
export const Undo = glyph('Undo', ['M5.636 18.364A9 9 0 1 0 12 3C7.942 3 5.482 5.705 3 8.5', 'M3 4.5v4h4'])
export const Upload = glyph('Upload', ['M4 16.004V17a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-8-.5v-11M15.5 8 12 4.5 8.5 8'])
export const User = glyph('User', ['M15 7.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0m4.5 13c-.475-9.333-14.525-9.333-15 0'])
export const Users = glyph('Users', ['M21 19.75c0-2.09-1.67-5.068-4-5.727m-2 5.727c0-2.651-2.686-6-6-6s-6 3.349-6 6m9-12.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0m3 3a3 3 0 1 0 0-6'])
export const Video = glyph('Video', ['M3 15.75v-7.5a2 2 0 0 1 2-2h8.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2m17.168-8.759-4 3.563a.5.5 0 0 0-.168.373v1.778a.5.5 0 0 0 .168.373l4 3.563a.5.5 0 0 0 .832-.374V7.365a.5.5 0 0 0-.832-.374'])
export const X = glyph('X', ['M18 6 6 18M6 6l12 12'])
export const XCircle = glyph('XCircle', ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-6-3-6 6m0-6 6 6'])
export const Zap = glyph('Zap', ['M12.748 3.572c.059-.503-.532-.777-.835-.388L4.111 13.197c-.258.33-.038.832.364.832h6.988c.285 0 .506.267.47.57l-.68 5.83c-.06.502.53.776.834.387l7.802-10.013c.258-.33.038-.832-.364-.832h-6.988c-.285 0-.506-.267-.47-.57z'])

// Sigrid's own drawings.
/** A folder with an arrow going in: a thing moved to a folder. */
export const FolderMove = glyph('FolderMove', ['M3 6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 13.25h6m-2.25 2.4 2.25-2.4-2.25-2.4'])
/** A funnel with an X beside it: the filter taken away. */
export const FilterX = glyph('FilterX', ['M12.5 4H7.21c-.98 0-1.47 0-1.73.2a.98.98 0 0 0-.38.74c-.01.33.27.73.84 1.53l3.24 4.57c.32.45.48.68.6.93.1.22.17.45.21.69.05.27.05.54.05 1.1V18l3.91 1.63v-5.87c0-.56 0-.83.05-1.1.04-.24.12-.47.22-.69.11-.25.27-.47.6-.92l.93-1.32', 'm16.5 3.5 4 4m0-4-4 4'])
/** Lines of text with a bar at their start: a quotation. */
export const TextQuote = glyph('TextQuote', ['M9 6h10.5M9 12h10.5M9 18h6', 'M4.5 6v12'])
/** The arrow that goes back round a clock: what happened before. */
export const History = glyph('History', ['M5.636 18.364A9 9 0 1 0 12 3C7.942 3 5.482 5.705 3 8.5', 'M3 4.5v4h4', 'M12 7.5V12l3 2'])
/** The reply arrow turned the other way: a message sent on to someone else. */
export const CornerUpRight = glyph('CornerUpRight', ['M19 10.027H9a4 4 0 0 0-4 4V19M14.22 5 19 10.027l-4.78 5.028'])
/** An hourglass: waiting for something to come, a reply or the end of a time. */
export const Hourglass = glyph('Hourglass', ['M6 3h12M6 21h12', 'M7 3v2.17a4 4 0 0 0 1.37 3.01L12 11.5l3.63-3.32A4 4 0 0 0 17 5.17V3', 'M7 21v-2.17a4 4 0 0 1 1.37-3.01L12 12.5l3.63 3.32A4 4 0 0 1 17 18.83V21'])
/** The reply arrow with a second head: an answer to everyone. */
export const ReplyAll = glyph('ReplyAll', ['M7 10.027h10a4 4 0 0 1 4 4V19M11.78 5 7 10.027l4.78 5.028', 'M6.78 5 2 10.027l4.78 5.028'])
/** Two tags, one behind the other: the labels. */
export const Tags = glyph('Tags', ['M9.2 17.4 3.6 11.8a2 2 0 0 1-.58-1.4L3 4a1 1 0 0 1 1-1l6.4.02a2 2 0 0 1 1.4.58l5.6 5.6a2 2 0 0 1 0 2.83l-5.37 5.37a2 2 0 0 1-2.83 0', 'M7.4 7.4h.01', 'm15.5 3.6 5.1 5.1a3 3 0 0 1 0 4.24l-7.3 7.3'])
/** A calendar with a clock on its corner: date and time. */
export const CalendarClock = glyph('CalendarClock', ['M16 5V3M8 5V3M3.25 8.5h17.5M11 21H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3', 'M21.5 17a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0', 'M17 15v2l1.4.9'])
/** The head of a robot: the assistant. */
export const Bot = glyph('Bot', ['M7 8h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3', 'M12 8V4.5m-1.5-1h3', 'M9 13v2m6-2v2', 'M1.75 13v2.5m20.5-2.5v2.5'])
/** A triangle, a square and a circle: the choice of an icon. */
export const Shapes = glyph('Shapes', ['M12 3.5 15.75 10h-7.5z', 'M5.5 13.5h4A1.5 1.5 0 0 1 11 15v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 4 19v-4a1.5 1.5 0 0 1 1.5-1.5', 'M20.5 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0'])
/** A folder shown open. */
export const FolderOpen = glyph('FolderOpen', ['M5 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1.745a2 2 0 0 1 1.322.5l2.272 2a2 2 0 0 0 1.322.5H18a2 2 0 0 1 2 2v4', 'M5 20l1.56-5.54A2 2 0 0 1 8.49 13h11.2a1.5 1.5 0 0 1 1.44 1.93l-1.1 3.65A2 2 0 0 1 18.1 20z'])
/** A person with a pencil: the profile, to edit. */
export const UserPen = glyph('UserPen', ['M13 7.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0', 'M2.5 20.5c.24-4.7 3.9-7 7.5-7 .7 0 1.36.08 2 .24', 'M14.5 20.5v-2.4l5-5a1.7 1.7 0 0 1 2.4 2.4l-5 5z'])
/** A trunk with two boxes on its branches: what holds what. */
export const Tree = glyph('Tree', ['M5 3.5V16a2 2 0 0 0 2 2h5M5 8h7', 'M13.5 5h5A1.5 1.5 0 0 1 20 6.5v3a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 12 9.5v-3A1.5 1.5 0 0 1 13.5 5', 'M13.5 15h5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5'])
/** Three points joined by lines: things joined by relations. */
export const Graph = glyph('Graph', ['M14.5 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', 'M8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', 'M21 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', 'M10.8 7.7 6.7 15.8m6.5-8.1 4.1 8.1M8 18h8'])
/** A box with an aerial and its waves: the way in to a system. */
export const Router = glyph('Router', ['M5 13h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2', 'M7 16.5h.01m3.49 0h.01', 'M17 13V9.5', 'M14.6 7a3.4 3.4 0 0 1 4.8 0m-6.9-2.1a6.4 6.4 0 0 1 9 0'])
/** A screen and a phone: a device. */
export const Devices = glyph('Devices', ['M10.5 17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5M6.5 20.5h4m-2-3.5v3.5', 'M15.5 11.5h4A1.5 1.5 0 0 1 21 13v6.5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5V13a1.5 1.5 0 0 1 1.5-1.5'])
/** A pane with a line down its middle: a place divided in two. */
export const Split = glyph('Split', ['M3 9.4c0-2.24 0-3.36.436-4.216a4 4 0 0 1 1.748-1.748C6.04 3 7.16 3 9.4 3h5.2c2.24 0 3.36 0 4.216.436a4 4 0 0 1 1.748 1.748C21 6.04 21 7.16 21 9.4v5.2c0 2.24 0 3.36-.436 4.216a4 4 0 0 1-1.748 1.748C17.96 21 16.84 21 14.6 21H9.4c-2.24 0-3.36 0-4.216-.436a4 4 0 0 1-1.748-1.748C3 17.96 3 16.84 3 14.6z', 'M12 3.5v17'])
/** Two lines with a knob each at a different place: the settings of one thing, adjusted. */
export const Sliders = glyph('Sliders', ['M4 7h9m4 0h3', 'M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0', 'M4 17h3m4 0h9', 'M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0'])
/** Two overlapping windows, the one behind up and to the right: restore a maximized window. */
export const WindowRestore = glyph('WindowRestore', ['M5.5 7h9A2.5 2.5 0 0 1 17 9.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 18.5v-9A2.5 2.5 0 0 1 5.5 7z', 'M7 7V5.5A2.5 2.5 0 0 1 9.5 3h9A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H17'])
/** Two concentric circles: focus on one thing. */
export const Target = glyph('Target', ['M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0', 'M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0'])
export const RotateLeft = glyph('RotateLeft', ['M7 19.794A9 9 0 1 0 3.706 7.5M3.335 3.266l.371 4.234 3.852-1.796'])
export const RotateRight = glyph('RotateRight', ['M17 19.794A9 9 0 1 1 20.294 7.5M20.665 3.266l-.371 4.234-3.852-1.796'])
export const Weight = glyph('Weight', ['M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3', 'M7.75 9.75a5.5 5.5 0 0 1 8.5 0M12 12.5l1.75-2.1'])
export const Workout = glyph('Workout', ['M6.5 7.25a1.75 1.75 0 0 1 3.5 0v9.5a1.75 1.75 0 0 1-3.5 0v-9.5M14 7.25a1.75 1.75 0 0 1 3.5 0v9.5a1.75 1.75 0 0 1-3.5 0v-9.5', 'M6.5 8.5H4.75A1.75 1.75 0 0 0 3 10.25v3.5a1.75 1.75 0 0 0 1.75 1.75H6.5M17.5 8.5h1.75A1.75 1.75 0 0 1 21 10.25v3.5a1.75 1.75 0 0 1-1.75 1.75H17.5M10 10.5h4m-4 3h4'])
export const Supplement = glyph('Supplement', ['m4.752 12.884 8.132-8.132a4.5 4.5 0 0 1 6.364 6.364l-8.132 8.132a4.5 4.5 0 0 1-6.364-6.364M8.818 8.818l6.364 6.364'])
export const Tip = glyph('Tip', ['M9 17.5v-1.55c0-1-.6-1.45-1.419-2.281a6.25 6.25 0 1 1 8.838 0C15.6 14.5 15 14.95 15 15.95v1.55M9 17.5h6M10 21h4'])
export const Trophy = glyph('Trophy', ['M8.5 3h7A1.5 1.5 0 0 1 17 4.5V10a5 5 0 0 1-10 0V4.5A1.5 1.5 0 0 1 8.5 3', 'M7 5.5H4.5A1.5 1.5 0 0 0 3 7c0 2.4 1.65 4 4.101 4M17 5.5h2.5A1.5 1.5 0 0 1 21 7c0 2.4-1.65 4-4.101 4M12 15v5.5m-4 0h8'])
export const Cutlery = glyph('Cutlery', ['M4.5 3v6a3 3 0 0 0 6 0V3M7.5 3v5.5m0 3.5v9', 'M19.5 21V4.5c0-1.1-.8-1.75-1.75-1.05C15.41 5.18 14 8.36 14 11.5a1.5 1.5 0 0 0 1.5 1.5h4'])
