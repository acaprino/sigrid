// Lucide 1.88.0 outline glyphs mapped to Sigrid's semantic icon names and internal chrome (R6).
// Source: `lucide-static` 1.88.0 (ISC licence, with Feather-derived icons under MIT; see THIRD_PARTY.md and
// docs/component-provenance.md). Imported only through the optional `@acaprino/sigrid/icons-lucide` entry so apps
// using the built-in `NEOTOKYO_ICONS` pay zero bundle cost.
import { svgGlyph, type Glyph, type GlyphNode } from '../glyph'
import type { ChromeGlyphName, IconPack } from '../icon-pack'
import type { IconName } from '../../icons'

const Archive = svgGlyph('LucideArchive', [["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path","M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"],["path","M10 12h4"]])
const ArrowDown = svgGlyph('LucideArrowDown', [["path","M12 5v14"],["path","m19 12-7 7-7-7"]])
const ArrowLeft = svgGlyph('LucideArrowLeft', [["path","m12 19-7-7 7-7"],["path","M19 12H5"]])
const ArrowLeftRight = svgGlyph('LucideArrowLeftRight', [["path","M8 3 4 7l4 4"],["path","M4 7h16"],["path","m16 21 4-4-4-4"],["path","M20 17H4"]])
const ArrowRight = svgGlyph('LucideArrowRight', [["path","M5 12h14"],["path","m12 5 7 7-7 7"]])
const ArrowUp = svgGlyph('LucideArrowUp', [["path","m5 12 7-7 7 7"],["path","M12 19V5"]])
const ArrowUpDown = svgGlyph('LucideArrowUpDown', [["path","m21 16-4 4-4-4"],["path","M17 20V4"],["path","m3 8 4-4 4 4"],["path","M7 4v16"]])
const Bed = svgGlyph('LucideBed', [["path","M2 4v16"],["path","M2 8h18a2 2 0 0 1 2 2v10"],["path","M2 17h20"],["path","M6 8v9"]])
const Bell = svgGlyph('LucideBell', [["path","M10.268 21a2 2 0 0 0 3.464 0"],["path","M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"]])
const Bold = svgGlyph('LucideBold', [["path","M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"]])
const BookOpen = svgGlyph('LucideBookOpen', [["path","M12 5v16"],["path","M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"]])
const Bot = svgGlyph('LucideBot', [["path","M12 8V4H8"],["rect",{width:"16",height:"12",x:"4",y:"8",rx:"2"}],["path","M2 14h2"],["path","M20 14h2"],["path","M15 13v2"],["path","M9 13v2"]])
const Bug = svgGlyph('LucideBug', [["path","M12 20v-9"],["path","M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z"],["path","M14.12 3.88 16 2"],["path","M21 21a4 4 0 0 0-3.81-4"],["path","M21 5a4 4 0 0 1-3.55 3.97"],["path","M22 13h-4"],["path","M3 21a4 4 0 0 1 3.81-4"],["path","M3 5a4 4 0 0 0 3.55 3.97"],["path","M6 13H2"],["path","m8 2 1.88 1.88"],["path","M9 7.13V6a3 3 0 1 1 6 0v1.13"]])
const Calculator = svgGlyph('LucideCalculator', [["rect",{width:"16",height:"20",x:"4",y:"2",rx:"2"}],["line",{x1:"8",x2:"16",y1:"6",y2:"6"}],["line",{x1:"16",x2:"16",y1:"14",y2:"18"}],["path","M16 10h.01"],["path","M12 10h.01"],["path","M8 10h.01"],["path","M12 14h.01"],["path","M8 14h.01"],["path","M12 18h.01"],["path","M8 18h.01"]])
const Calendar = svgGlyph('LucideCalendar', [["path","M8 2v3"],["path","M16 2v3"],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path","M3 9h18"]])
const CalendarClock = svgGlyph('LucideCalendarClock', [["path","M16 2v3"],["path","M17 15.5v1.7l1 .625"],["path","M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935"],["path","M3 9h9.873"],["path","M8 2v3"],["circle",{cx:"17",cy:"17",r:"5"}]])
const CalendarPlus = svgGlyph('LucideCalendarPlus', [["path","M16 18h6"],["path","M16 2v3"],["path","M19 15v6"],["path","M21 11.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.3"],["path","M3 9h18"],["path","M8 2v3"]])
const Camera = svgGlyph('LucideCamera', [["path","M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"],["circle",{cx:"12",cy:"13",r:"3"}]])
const ChartBar = svgGlyph('LucideChartBar', [["path","M3 3v16a2 2 0 0 0 2 2h16"],["path","M7 16h8"],["path","M7 11h12"],["path","M7 6h3"]])
const ChartGantt = svgGlyph('LucideChartGantt', [["path","M10 6h8"],["path","M12 16h6"],["path","M3 3v16a2 2 0 0 0 2 2h16"],["path","M8 11h7"]])
const ChartLine = svgGlyph('LucideChartLine', [["path","M3 3v16a2 2 0 0 0 2 2h16"],["path","m19 9-5 5-4-4-3 3"]])
const CHECK_NODES: readonly GlyphNode[] = [["path","M20 6 9 17l-5-5"]]
const Check = svgGlyph('LucideCheck', CHECK_NODES)
const EmphasizedCheck = svgGlyph('LucideEmphasizedCheck', CHECK_NODES, 'emphasis')
const ChevronDown = svgGlyph('LucideChevronDown', [["path","m6 9 6 6 6-6"]])
const ChevronLeft = svgGlyph('LucideChevronLeft', [["path","m15 18-6-6 6-6"]])
const ChevronRight = svgGlyph('LucideChevronRight', [["path","m9 18 6-6-6-6"]])
const ChevronUp = svgGlyph('LucideChevronUp', [["path","m18 15-6-6-6 6"]])
const Circle = svgGlyph('LucideCircle', [["circle",{cx:"12",cy:"12",r:"10"}]])
const CirclePercent = svgGlyph('LucideCirclePercent', [["circle",{cx:"12",cy:"12",r:"10"}],["path","m15 9-6 6"],["path","M9 9h.01"],["path","M15 15h.01"]])
const CircleQuestionMark = svgGlyph('LucideCircleQuestionMark', [["circle",{cx:"12",cy:"12",r:"10"}],["path","M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"],["path","M12 17h.01"]])
const CircleX = svgGlyph('LucideCircleX', [["circle",{cx:"12",cy:"12",r:"10"}],["path","m15 9-6 6"],["path","m9 9 6 6"]])
const Clock = svgGlyph('LucideClock', [["circle",{cx:"12",cy:"12",r:"10"}],["path","M12 6v6l4 2"]])
const Cloud = svgGlyph('LucideCloud', [["path","M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9"]])
const CloudOff = svgGlyph('LucideCloudOff', [["path","M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057"],["path","M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78"],["path","m2 2 20 20"]])
const CodeXml = svgGlyph('LucideCodeXml', [["path","m18 16 4-4-4-4"],["path","m6 8-4 4 4 4"],["path","m14.5 4-5 16"]])
const Coins = svgGlyph('LucideCoins', [["path","M13.744 17.736a6 6 0 1 1-7.48-7.48"],["path","M15 6h1v4"],["path","m6.134 14.768.866-.5 2 3.464"],["circle",{cx:"16",cy:"8",r:"6"}]])
const Columns2 = svgGlyph('LucideColumns2', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path","M12 3v18"]])
const Copy = svgGlyph('LucideCopy', [["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path","M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"]])
const CreditCard = svgGlyph('LucideCreditCard', [["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10"}],["path","M6 14h2"]])
const Crop = svgGlyph('LucideCrop', [["path","M6 2v14a2 2 0 0 0 2 2h14"],["path","M18 22V8a2 2 0 0 0-2-2H2"]])
const Crown = svgGlyph('LucideCrown', [["path","M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"],["path","M5 21h14"]])
const Database = svgGlyph('LucideDatabase', [["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}],["path","M3 5v14a9 3 0 0 0 18 0V5"],["path","M3 12a9 3 0 0 0 18 0"]])
const DoorOpen = svgGlyph('LucideDoorOpen', [["path","M10 21H2"],["path","M10 3H7a2 2 0 0 0-2 2v16"],["path","M14 12h.01"],["path","M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z"],["path","M22 21h-3"]])
const Download = svgGlyph('LucideDownload', [["path","M12 15V3"],["path","M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"],["path","m7 10 5 5 5-5"]])
const Dumbbell = svgGlyph('LucideDumbbell', [["path","M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z"],["path","m2.5 21.5 1.4-1.4"],["path","m20.1 3.9 1.4-1.4"],["path","M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z"],["path","m9.6 14.4 4.8-4.8"]])
const Ellipsis = svgGlyph('LucideEllipsis', [["circle",{cx:"12",cy:"12",r:"1"}],["circle",{cx:"19",cy:"12",r:"1"}],["circle",{cx:"5",cy:"12",r:"1"}]])
const ExternalLink = svgGlyph('LucideExternalLink', [["path","M15 3h6v6"],["path","M10 14 21 3"],["path","M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"]])
const Eye = svgGlyph('LucideEye', [["path","M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"],["circle",{cx:"12",cy:"12",r:"3"}]])
const EyeOff = svgGlyph('LucideEyeOff', [["path","M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"],["path","M14.084 14.158a3 3 0 0 1-4.242-4.242"],["path","M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"],["path","m2 2 20 20"]])
const File = svgGlyph('LucideFile', [["path","M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"],["path","M14 2v5a1 1 0 0 0 1 1h5"]])
const FileText = svgGlyph('LucideFileText', [["path","M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"],["path","M14 2v5a1 1 0 0 0 1 1h5"],["path","M10 9H8"],["path","M16 13H8"],["path","M16 17H8"]])
const Film = svgGlyph('LucideFilm', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path","M7 3v18"],["path","M3 7.5h4"],["path","M3 12h18"],["path","M3 16.5h4"],["path","M17 3v18"],["path","M17 7.5h4"],["path","M17 16.5h4"]])
const Flag = svgGlyph('LucideFlag', [["path","M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"]])
const Folder = svgGlyph('LucideFolder', [["path","M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"]])
const FolderInput = svgGlyph('LucideFolderInput', [["path","M2 13h8"],["path","M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"],["path","m7 16 3-3-3-3"]])
const FolderOpen = svgGlyph('LucideFolderOpen', [["path","m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"]])
const FolderPlus = svgGlyph('LucideFolderPlus', [["path","M12 10v6"],["path","M9 13h6"],["path","M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"]])
const FolderTree = svgGlyph('LucideFolderTree', [["path","M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"],["path","M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"],["path","M3 5a2 2 0 0 0 2 2h3"],["path","M3 3v13a2 2 0 0 0 2 2h3"]])
const Forward = svgGlyph('LucideForward', [["path","m15 17 5-5-5-5"],["path","M4 18v-2a4 4 0 0 1 4-4h12"]])
const Funnel = svgGlyph('LucideFunnel', [["path","M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"]])
const FunnelX = svgGlyph('LucideFunnelX', [["path","M12.531 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l.427-.473"],["path","m16.5 3.5 5 5"],["path","m21.5 3.5-5 5"]])
const GitBranch = svgGlyph('LucideGitBranch', [["path","M15 6a9 9 0 0 0-9 9V3"],["circle",{cx:"18",cy:"6",r:"3"}],["circle",{cx:"6",cy:"18",r:"3"}]])
const Globe = svgGlyph('LucideGlobe', [["circle",{cx:"12",cy:"12",r:"10"}],["path","M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"],["path","M2 12h20"]])
const GripVertical = svgGlyph('LucideGripVertical', [["circle",{cx:"9",cy:"12",r:"1"}],["circle",{cx:"9",cy:"5",r:"1"}],["circle",{cx:"9",cy:"19",r:"1"}],["circle",{cx:"15",cy:"12",r:"1"}],["circle",{cx:"15",cy:"5",r:"1"}],["circle",{cx:"15",cy:"19",r:"1"}]])
const Heart = svgGlyph('LucideHeart', [["path","M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"]])
const History = svgGlyph('LucideHistory', [["path","M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"],["path","M3 3v5h5"],["path","M12 7v5l4 2"]])
const Hourglass = svgGlyph('LucideHourglass', [["path","M5 22h14"],["path","M5 2h14"],["path","M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"],["path","M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"]])
const House = svgGlyph('LucideHouse', [["path","M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"],["path","M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"]])
const Image = svgGlyph('LucideImage', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2"}],["circle",{cx:"9",cy:"9",r:"2"}],["path","m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"]])
const Inbox = svgGlyph('LucideInbox', [["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12"}],["path","M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11"]])
const Info = svgGlyph('LucideInfo', [["circle",{cx:"12",cy:"12",r:"10"}],["path","M12 16v-4"],["path","M12 8h.01"]])
const Italic = svgGlyph('LucideItalic', [["line",{x1:"19",x2:"10",y1:"4",y2:"4"}],["line",{x1:"14",x2:"5",y1:"20",y2:"20"}],["line",{x1:"15",x2:"9",y1:"4",y2:"20"}]])
const KeyRound = svgGlyph('LucideKeyRound', [["path","M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor"}]])
const Landmark = svgGlyph('LucideLandmark', [["path","M10 18v-7"],["path","M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"],["path","M14 18v-7"],["path","M18 18v-7"],["path","M3 22h18"],["path","M6 18v-7"]])
const Layers = svgGlyph('LucideLayers', [["path","M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"],["path","M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"],["path","M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"]])
const LayoutPanelLeft = svgGlyph('LucideLayoutPanelLeft', [["rect",{width:"7",height:"18",x:"3",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1"}]])
const Lightbulb = svgGlyph('LucideLightbulb', [["path","M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"],["path","M9 18h6"],["path","M10 22h4"]])
const Link = svgGlyph('LucideLink', [["path","m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13"],["path","m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11"],["path","m9 15 6-6"]])
const List = svgGlyph('LucideList', [["path","M3 5h.01"],["path","M3 12h.01"],["path","M3 19h.01"],["path","M8 5h13"],["path","M8 12h13"],["path","M8 19h13"]])
const ListChecks = svgGlyph('LucideListChecks', [["path","M13 5h8"],["path","M13 12h8"],["path","M13 19h8"],["path","m3 17 2 2 4-4"],["path","m3 7 2 2 4-4"]])
const ListOrdered = svgGlyph('LucideListOrdered', [["path","M11 5h10"],["path","M11 12h10"],["path","M11 19h10"],["path","M4 4h1v5"],["path","M4 9h2"],["path","M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"]])
const Lock = svgGlyph('LucideLock', [["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2"}],["path","M7 11V7a5 5 0 0 1 10 0v4"]])
const LogIn = svgGlyph('LucideLogIn', [["path","m10 17 5-5-5-5"],["path","M15 12H3"],["path","M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"]])
const LogOut = svgGlyph('LucideLogOut', [["path","m16 17 5-5-5-5"],["path","M21 12H9"],["path","M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"]])
const Mail = svgGlyph('LucideMail', [["path","m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"],["rect",{x:"2",y:"4",width:"20",height:"16",rx:"2"}]])
const MapPin = svgGlyph('LucideMapPin', [["path","M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"],["circle",{cx:"12",cy:"10",r:"3"}]])
const Maximize = svgGlyph('LucideMaximize', [["path","M8 3H5a2 2 0 0 0-2 2v3"],["path","M21 8V5a2 2 0 0 0-2-2h-3"],["path","M3 16v3a2 2 0 0 0 2 2h3"],["path","M16 21h3a2 2 0 0 0 2-2v-3"]])
const MessageCircle = svgGlyph('LucideMessageCircle', [["path","M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"]])
const MessagesSquare = svgGlyph('LucideMessagesSquare', [["path","M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"],["path","M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"]])
const Mic = svgGlyph('LucideMic', [["path","M12 19v3"],["path","M19 10v2a7 7 0 0 1-14 0v-2"],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3"}]])
const Minus = svgGlyph('LucideMinus', [["path","M5 12h14"]])
const MonitorSmartphone = svgGlyph('LucideMonitorSmartphone', [["path","M10 14v4"],["path","M18 5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h7"],["path","M7 18h4"],["rect",{x:"15",y:"9",width:"7",height:"12",rx:"2"}]])
const Moon = svgGlyph('LucideMoon', [["path","M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"]])
const Package = svgGlyph('LucidePackage', [["path","M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"],["path","M12 22V12"],["polyline",{points:"3.29 7 12 12 20.71 7"}],["path","m7.5 4.27 9 5.15"]])
const PaintRoller = svgGlyph('LucidePaintRoller', [["rect",{width:"16",height:"6",x:"2",y:"2",rx:"2"}],["path","M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"],["rect",{width:"4",height:"6",x:"8",y:"16",rx:"1"}]])
const PanelLeftClose = svgGlyph('LucidePanelLeftClose', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path","M9 3v18"],["path","m16 15-3-3 3-3"]])
const PanelLeftOpen = svgGlyph('LucidePanelLeftOpen', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path","M9 3v18"],["path","m14 9 3 3-3 3"]])
const Paperclip = svgGlyph('LucidePaperclip', [["path","m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"]])
const Pause = svgGlyph('LucidePause', [["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]])
const Pencil = svgGlyph('LucidePencil', [["path","M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"],["path","m15 5 4 4"]])
const Phone = svgGlyph('LucidePhone', [["path","M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"]])
const PiggyBank = svgGlyph('LucidePiggyBank', [["path","M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z"],["path","M16 10h.01"],["path","M2 8v1a2 2 0 0 0 2 2h1"]])
const Pill = svgGlyph('LucidePill', [["path","m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7"],["path","m8.5 8.5 7 7"]])
const Pin = svgGlyph('LucidePin', [["path","M12 17v5"],["path","M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"]])
const Play = svgGlyph('LucidePlay', [["path","M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"]])
const Plus = svgGlyph('LucidePlus', [["path","M5 12h14"],["path","M12 5v14"]])
const Printer = svgGlyph('LucidePrinter', [["path","M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"],["path","M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1"}]])
const ReceiptText = svgGlyph('LucideReceiptText', [["path","M13 16H8"],["path","M14 8H8"],["path","M16 12H8"],["path","M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"]])
const Redo2 = svgGlyph('LucideRedo2', [["path","m15 14 5-5-5-5"],["path","M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"]])
const RefreshCw = svgGlyph('LucideRefreshCw', [["path","M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"],["path","M21 3v5h-5"],["path","M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"],["path","M8 16H3v5"]])
const Reply = svgGlyph('LucideReply', [["path","M20 18v-2a4 4 0 0 0-4-4H4"],["path","m9 17-5-5 5-5"]])
const ReplyAll = svgGlyph('LucideReplyAll', [["path","m12 17-5-5 5-5"],["path","M22 18v-2a4 4 0 0 0-4-4H7"],["path","m7 17-5-5 5-5"]])
const RotateCcw = svgGlyph('LucideRotateCcw', [["path","M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"],["path","M3 3v5h5"]])
const RotateCw = svgGlyph('LucideRotateCw', [["path","M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"],["path","M21 3v5h-5"]])
const Router = svgGlyph('LucideRouter', [["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2"}],["path","M6.01 18H6"],["path","M10.01 18H10"],["path","M15 10v4"],["path","M17.84 7.17a4 4 0 0 0-5.66 0"],["path","M20.66 4.34a8 8 0 0 0-11.31 0"]])
const Rss = svgGlyph('LucideRss', [["path","M4 11a9 9 0 0 1 9 9"],["path","M4 4a16 16 0 0 1 16 16"],["circle",{cx:"5",cy:"19",r:"1"}]])
const Save = svgGlyph('LucideSave', [["path","M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"],["path","M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"],["path","M7 3v4a1 1 0 0 0 1 1h7"]])
const Search = svgGlyph('LucideSearch', [["path","m21 21-4.34-4.34"],["circle",{cx:"11",cy:"11",r:"8"}]])
const Send = svgGlyph('LucideSend', [["path","M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"],["path","M20.7 3.3 9.34 14.66"]])
const Settings = svgGlyph('LucideSettings', [["path","M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"],["circle",{cx:"12",cy:"12",r:"3"}]])
const Shapes = svgGlyph('LucideShapes', [["path","M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"],["rect",{x:"3",y:"14",width:"7",height:"7",rx:"1"}],["circle",{cx:"17.5",cy:"17.5",r:"3.5"}]])
const Share2 = svgGlyph('LucideShare2', [["circle",{cx:"18",cy:"5",r:"3"}],["circle",{cx:"6",cy:"12",r:"3"}],["circle",{cx:"18",cy:"19",r:"3"}],["line",{x1:"8.59",x2:"15.42",y1:"13.51",y2:"17.49"}],["line",{x1:"15.41",x2:"8.59",y1:"6.51",y2:"10.49"}]])
const Shield = svgGlyph('LucideShield', [["path","M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"]])
const ShoppingCart = svgGlyph('LucideShoppingCart', [["path","m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"],["path","M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"],["circle",{cx:"18",cy:"20",r:"2"}],["circle",{cx:"8",cy:"20",r:"2"}]])
const SkipForward = svgGlyph('LucideSkipForward', [["path","M21 4v16"],["path","M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"]])
const SlidersHorizontal = svgGlyph('LucideSlidersHorizontal', [["path","M10 5H3"],["path","M12 19H3"],["path","M14 3v4"],["path","M16 17v4"],["path","M21 12h-9"],["path","M21 19h-5"],["path","M21 5h-7"],["path","M8 10v4"],["path","M8 12H3"]])
const Soup = svgGlyph('LucideSoup', [["path","M11.248 3c.273.1.808.53.747 1.36-.05.83-.938 1.2-.989 2.02-.06.78.333 1.24.727 1.62"],["path","M16.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.725 1.62"],["path","M19.5 12 22 6"],["path","M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"],["path","M6.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.735 1.62"],["path","M7 21h10"]])
const Square = svgGlyph('LucideSquare', [["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}]])
const SquareSplitHorizontal = svgGlyph('LucideSquareSplitHorizontal', [["path","M12 2v20"],["path","M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"],["path","M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3"]])
const SquareTerminal = svgGlyph('LucideSquareTerminal', [["path","m7 11 2-2-2-2"],["path","M11 13h4"],["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2"}]])
const Star = svgGlyph('LucideStar', [["path","M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"]])
const Sun = svgGlyph('LucideSun', [["circle",{cx:"12",cy:"12",r:"4"}],["path","M12 2v2"],["path","M12 20v2"],["path","m4.93 4.93 1.41 1.41"],["path","m17.66 17.66 1.41 1.41"],["path","M2 12h2"],["path","M20 12h2"],["path","m6.34 17.66-1.41 1.41"],["path","m19.07 4.93-1.41 1.41"]])
const SwatchBook = svgGlyph('LucideSwatchBook', [["path","M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z"],["path","M16.7 13H19a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7"],["path","M7 17h.01"],["path","m11 8 2.3-2.3a2.4 2.4 0 0 1 3.404.004L18.6 7.6a2.4 2.4 0 0 1 .026 3.434L9.9 19.8"]])
const Tag = svgGlyph('LucideTag', [["path","M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"],["circle",{cx:"7.5",cy:"7.5",r:".5",fill:"currentColor"}]])
const Tags = svgGlyph('LucideTags', [["path","M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"],["path","M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"],["circle",{cx:"10.5",cy:"6.5",r:".5",fill:"currentColor"}]])
const Target = svgGlyph('LucideTarget', [["circle",{cx:"12",cy:"12",r:"10"}],["circle",{cx:"12",cy:"12",r:"6"}],["circle",{cx:"12",cy:"12",r:"2"}]])
const TextAlignStart = svgGlyph('LucideTextAlignStart', [["path","M21 5H3"],["path","M15 12H3"],["path","M17 19H3"]])
const TextQuote = svgGlyph('LucideTextQuote', [["path","M17 5H3"],["path","M21 12H8"],["path","M21 19H8"],["path","M3 12v7"]])
const ThumbsDown = svgGlyph('LucideThumbsDown', [["path","M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88"],["path","M17 14V2"]])
const ThumbsUp = svgGlyph('LucideThumbsUp', [["path","M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88"],["path","M7 10v12"]])
const Trash2 = svgGlyph('LucideTrash2', [["path","M10 11v6"],["path","M14 11v6"],["path","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"],["path","M3 6h18"],["path","M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"]])
const TrendingDown = svgGlyph('LucideTrendingDown', [["path","M16 17h6v-6"],["path","m22 17-8.5-8.5-5 5L2 7"]])
const TrendingUp = svgGlyph('LucideTrendingUp', [["path","M16 7h6v6"],["path","m22 7-8.5 8.5-5-5L2 17"]])
const TriangleAlert = svgGlyph('LucideTriangleAlert', [["path","m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"],["path","M12 9v4"],["path","M12 17h.01"]])
const Trophy = svgGlyph('LucideTrophy', [["path","M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"],["path","M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"],["path","M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"],["path","M4 22h16"],["path","M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"],["path","M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"]])
const Truck = svgGlyph('LucideTruck', [["path","M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"],["path","M15 18H9"],["path","M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"],["circle",{cx:"17",cy:"18",r:"2"}],["circle",{cx:"7",cy:"18",r:"2"}]])
const Type = svgGlyph('LucideType', [["path","M12 4v16"],["path","M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"],["path","M9 20h6"]])
const Underline = svgGlyph('LucideUnderline', [["path","M6 4v6a6 6 0 0 0 12 0V4"],["line",{x1:"4",x2:"20",y1:"20",y2:"20"}]])
const Undo2 = svgGlyph('LucideUndo2', [["path","M9 14 4 9l5-5"],["path","M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"]])
const Upload = svgGlyph('LucideUpload', [["path","M12 3v12"],["path","m17 8-5-5-5 5"],["path","M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"]])
const User = svgGlyph('LucideUser', [["path","M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"],["circle",{cx:"12",cy:"7",r:"4"}]])
const UserCheck = svgGlyph('LucideUserCheck', [["path","m16 11 2 2 4-4"],["path","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"],["circle",{cx:"9",cy:"7",r:"4"}]])
const UserPen = svgGlyph('LucideUserPen', [["path","M11.5 15H7a4 4 0 0 0-4 4v2"],["path","M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"],["circle",{cx:"10",cy:"7",r:"4"}]])
const UserPlus = svgGlyph('LucideUserPlus', [["path","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"],["circle",{cx:"9",cy:"7",r:"4"}],["line",{x1:"19",x2:"19",y1:"8",y2:"14"}],["line",{x1:"22",x2:"16",y1:"11",y2:"11"}]])
const Users = svgGlyph('LucideUsers', [["path","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"],["path","M16 3.128a4 4 0 0 1 0 7.744"],["path","M22 21v-2a4 4 0 0 0-3-3.87"],["circle",{cx:"9",cy:"7",r:"4"}]])
const Utensils = svgGlyph('LucideUtensils', [["path","M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"],["path","M7 2v20"],["path","M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"]])
const Video = svgGlyph('LucideVideo', [["path","m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2"}]])
const Wallet = svgGlyph('LucideWallet', [["path","M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"],["path","M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"]])
const Waypoints = svgGlyph('LucideWaypoints', [["path","m10.586 5.414-5.172 5.172"],["path","m18.586 13.414-5.172 5.172"],["path","M6 12h12"],["circle",{cx:"12",cy:"20",r:"2"}],["circle",{cx:"12",cy:"4",r:"2"}],["circle",{cx:"20",cy:"12",r:"2"}],["circle",{cx:"4",cy:"12",r:"2"}]])
const WeightTilde = svgGlyph('LucideWeightTilde', [["path","M6.5 8a2 2 0 0 0-1.906 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8z"],["path","M7.999 15a2.5 2.5 0 0 1 4 0 2.5 2.5 0 0 0 4 0"],["circle",{cx:"12",cy:"5",r:"3"}]])
const X = svgGlyph('LucideX', [["path","M18 6 6 18"],["path","m6 6 12 12"]])
const Zap = svgGlyph('LucideZap', [["path","M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"]])
const ZoomIn = svgGlyph('LucideZoomIn', [["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]])
const ZoomOut = svgGlyph('LucideZoomOut', [["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]])
const AlarmClock = svgGlyph('LucideAlarmClock', [["circle",{cx:"12",cy:"13",r:"8"}],["path","M12 9v4l2 2"],["path","M5 3 2 6"],["path","m22 6-3-3"],["path","M6.38 18.7 4 21"],["path","M17.64 18.67 20 21"]])
const CalendarDays = svgGlyph('LucideCalendarDays', [["path","M8 2v3"],["path","M16 2v3"],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path","M3 9h18"],["path","M8 13h.01"],["path","M12 13h.01"],["path","M16 13h.01"],["path","M8 17h.01"],["path","M12 17h.01"],["path","M16 17h.01"]])
const CalendarRange = svgGlyph('LucideCalendarRange', [["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path","M16 2v3"],["path","M3 9h18"],["path","M8 2v3"],["path","M17 13h-6"],["path","M13 17H7"],["path","M7 13h.01"],["path","M17 17h.01"]])
const CircleCheck = svgGlyph('LucideCircleCheck', [["circle",{cx:"12",cy:"12",r:"10"}],["path","m16 9-5.5 5.5L8 12"]])
const ClipboardList = svgGlyph('LucideClipboardList', [["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1"}],["path","M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"],["path","M12 11h4"],["path","M12 16h4"],["path","M8 11h.01"],["path","M8 16h.01"]])
const ClockArrowUp = svgGlyph('LucideClockArrowUp', [["path","M12 6v6l2.229 1.114"],["path","M18 15v6"],["path","m21 18-3-3-3 3"],["path","M21.92 13.265a10 10 0 1 0-8.073 8.565"]])
const ListPlus = svgGlyph('LucideListPlus', [["path","M16 5H3"],["path","M11 12H3"],["path","M16 19H3"],["path","M18 9v6"],["path","M21 12h-6"]])
const Repeat = svgGlyph('LucideRepeat', [["path","m17 2 4 4-4 4"],["path","M3 11v-1a4 4 0 0 1 4-4h14"],["path","m7 22-4-4 4-4"],["path","M21 13v1a4 4 0 0 1-4 4H3"]])
const StickyNote = svgGlyph('LucideStickyNote', [["path","M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"],["path","M15 3v5a1 1 0 0 0 1 1h5"]])
const Sunrise = svgGlyph('LucideSunrise', [["path","M12 3v6"],["path","M16 17a4 4 0 0 0-8 0"],["path","m19.07 9.93-1.41 1.41"],["path","M2 17h2"],["path","M20 17h2"],["path","M22 21H2"],["path","m4.93 9.93 1.41 1.41"],["path","m9 6 3-3 3 3"]])
const Timer = svgGlyph('LucideTimer', [["line",{x1:"10",x2:"14",y1:"2",y2:"2"}],["line",{x1:"12",x2:"15",y1:"14",y2:"11"}],["circle",{cx:"12",cy:"14",r:"8"}]])

const ICONS: Readonly<Record<IconName, Glyph>> = {
  all: List,
  tag: Tag,
  labels: Tags,
  more: Ellipsis,
  notifications: Bell,
  settings: Settings,
  account: User,
  appearance: PaintRoller,
  colors: SwatchBook,
  layout: LayoutPanelLeft,
  font: Type,
  animations: Film,
  dateTime: CalendarClock,
  ai: Bot,
  importExport: ArrowUpDown,
  data: Database,
  service: Cloud,
  rename: Pencil,
  changeIcon: Shapes,
  move: FolderInput,
  moveUp: ArrowUp,
  moveDown: ArrowDown,
  moveLeft: ArrowLeft,
  moveRight: ArrowRight,
  delete: Trash2,
  newFolder: FolderPlus,
  folder: Folder,
  folderOpen: FolderOpen,
  file: File,
  profile: UserPen,
  structure: FolderTree,
  signOut: LogOut,
  now: Zap,
  focus: Target,
  column: Columns2,
  date: Calendar,
  filter: Funnel,
  clearFilter: FunnelX,
  threads: MessagesSquare,
  sidebarClose: PanelLeftClose,
  sidebarOpen: PanelLeftOpen,
  print: Printer,
  download: Download,
  upload: Upload,
  underline: Underline,
  listOrdered: ListOrdered,
  quote: TextQuote,
  undo: Undo2,
  redo: Redo2,
  inbox: Inbox,
  mail: Mail,
  check: Check,
  minus: Minus,
  tasks: ListChecks,
  clock: Clock,
  waiting: Hourglass,
  history: History,
  send: Send,
  archive: Archive,
  contacts: Users,
  mic: Mic,
  search: Search,
  plus: Plus,
  chevron: ChevronRight,
  chevronDown: ChevronDown,
  back: ChevronLeft,
  pin: Pin,
  attach: Paperclip,
  refresh: RefreshCw,
  reply: Reply,
  replyAll: ReplyAll,
  forward: Forward,
  close: X,
  windowMinimize: Minus,
  windowMaximize: Square,
  windowRestore: Copy,
  moon: Moon,
  sun: Sun,
  link: Link,
  bold: Bold,
  italic: Italic,
  bulletList: List,
  info: Info,
  copy: Copy,
  pause: Pause,
  play: Play,
  stop: Square,
  video: Video,
  alert: TriangleAlert,
  error: CircleX,
  code: CodeXml,
  branch: GitBranch,
  package: Package,
  layers: Layers,
  graph: Waypoints,
  gateway: Router,
  device: MonitorSmartphone,
  key: KeyRound,
  globe: Globe,
  external: ExternalLink,
  terminal: SquareTerminal,
  split: SquareSplitHorizontal,
  sliders: SlidersHorizontal,
  thumbUp: ThumbsUp,
  thumbDown: ThumbsDown,
  'rotate-left': RotateCcw,
  'rotate-right': RotateCw,
  weight: WeightTilde,
  workout: Dumbbell,
  supplement: Pill,
  tip: Lightbulb,
  trophy: Trophy,
  cutlery: Utensils,
  home: House,
  journal: BookOpen,
  stats: ChartBar,
  trend: ChartLine,
  cart: ShoppingCart,
  share: Share2,
  camera: Camera,
  image: Image,
  crop: Crop,
  favorite: Star,
  love: Heart,
  target: Target,
  addDate: CalendarPlus,
  addUser: UserPlus,
  lock: Lock,
  location: MapPin,
  payment: CreditCard,
  security: Shield,
  show: Eye,
  hide: EyeOff,
  offline: CloudOff,
  skip: SkipForward,
  swap: ArrowLeftRight,
  bug: Bug,
  help: CircleQuestionMark,
  meal: Soup,
  bed: Bed,
  receipt: ReceiptText,
  wallet: Wallet,
  coins: Coins,
  piggyBank: PiggyBank,
  calculator: Calculator,
  crown: Crown,
  lightbulb: Lightbulb,
  save: Save,
  door: DoorOpen,
  bank: Landmark,
  phone: Phone,
  delivery: Truck,
  feed: Rss,
  percent: CirclePercent,
  signIn: LogIn,
  zoomIn: ZoomIn,
  zoomOut: ZoomOut,
  trendUp: TrendingUp,
  trendDown: TrendingDown,
  verifiedUser: UserCheck,
  timeline: ChartGantt,
  flag: Flag,
  comment: MessageCircle,
  calendarDays: CalendarDays,
  sunrise: Sunrise,
  calendarRange: CalendarRange,
  alarm: AlarmClock,
  snooze: ClockArrowUp,
  checkCircle: CircleCheck,
  stickyNote: StickyNote,
  timer: Timer,
  listPlus: ListPlus,
  repeat: Repeat,
  chevronUp: ChevronUp,
  clipboardList: ClipboardList,
}

const CHROME: Readonly<Record<ChromeGlyphName, Glyph>> = {
  arrowDown: ArrowDown,
  arrowRight: ArrowRight,
  arrowUp: ArrowUp,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  circle: Circle,
  emphasizedCheck: EmphasizedCheck,
  fileText: FileText,
  gripVertical: GripVertical,
  link: Link,
  mail: Mail,
  maximize: Maximize,
  refresh: RefreshCw,
  search: Search,
  textAlignLeft: TextAlignStart,
}

/**
 * Official Lucide 1.88.0 icon pack (24px outline, shadcn/ui default set) for `IconProvider`.
 * Pass to `<IconProvider pack={LUCIDE_ICONS}>` at the app root to switch `<Icon name="…" />` and all toolkit chrome.
 */
export const LUCIDE_ICONS: IconPack = {
  id: 'lucide',
  label: 'Lucide',
  icons: ICONS,
  chrome: CHROME,
}
