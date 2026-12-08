// Sigrid original quiet editorial & poetic focus icon pack (1.35px butt-cap rounded-join strokes with crisp unbloated focal dots).
// Original Sigrid artwork (261 semantic meanings + 18 internal chrome glyphs, zero runtime dependencies).
// Exported from `@acaprino/sigrid` as the built-in default (and re-exported from `@acaprino/sigrid/icons-dreamdiver`).
import { svgGlyph, type Glyph } from '../glyph'
import type { ChromeGlyphName, IconPack } from '../icon-pack'
import type { IconName } from '../../icons'

const OPT = { stroke: 1.35, cap: 'butt', solidFillNoStroke: true } as const
const EMP = { weight: 'emphasis', cap: 'butt', solidFillNoStroke: true } as const

const Account = svgGlyph('DreamdiverAccount', [["circle",{"cx":12,"cy":6.7,"r":3.7}],["path","M4.4 20.7V18.2C4.4 15 7.4 13.6 12 13.6C16.6 13.6 19.6 15 19.6 18.2V20.7"]], OPT)
const AddDate = svgGlyph('DreamdiverAddDate', [["rect",{"x":2.8,"y":4.6,"width":18.4,"height":16.1,"rx":2.3}],["path","M2.8 9.5H21.2M7.6 2.6V6.5M16.4 2.6V6.5M12 12.2V18.2M9 15.2H15"]], OPT)
const AddUser = svgGlyph('DreamdiverAddUser', [["circle",{"cx":9.5,"cy":6.7,"r":3.6}],["path","M3 20.7V18.2C3 15.2 5.6 13.6 9.5 13.6C13.4 13.6 15.9 15.2 15.9 18.2V20.7"],["path","M19 8.9V15.1M15.9 12H22"]], OPT)
const Ai = svgGlyph('DreamdiverAi', [["path","M11.2 3.3C11.7 9.5 14 11.8 20.2 12.2C14 12.7 11.7 15 11.2 21.2C10.7 15 8.4 12.7 2.2 12.2C8.4 11.8 10.7 9.5 11.2 3.3Z"],["circle",{"cx":19.1,"cy":4.9,"r":1.21,"fill":"currentColor"}]], OPT)
const Alert = svgGlyph('DreamdiverAlert', [["path","M10.6 3.7C11.2 2.6 12.8 2.6 13.4 3.7L21.1 18C21.7 19.1 20.9 20.5 19.6 20.5H4.4C3.1 20.5 2.3 19.1 2.9 18Z"],["path","M12 8.8V14.1"],["circle",{"cx":12,"cy":17.2,"r":1.09,"fill":"currentColor"}]], OPT)
const All = svgGlyph('DreamdiverAll', [["path","M3 5.8H5.3M3 12H5.3M3 18.2H5.3M8.8 5.8H21M8.8 12H18M8.8 18.2H15"]], OPT)
const Animations = svgGlyph('DreamdiverAnimations', [["rect",{"x":2.6,"y":4,"width":18.9,"height":16.1,"rx":2.3}],["path","M6.9 4V20M17.1 4V20M2.6 12H6.9M17.1 12H21.4"],["path","M10.2 9.2L15 12L10.2 14.8Z"]], OPT)
const Appearance = svgGlyph('DreamdiverAppearance', [["rect",{"x":3,"y":3.5,"width":14.3,"height":5.8,"rx":2.07}],["path","M17.3 6.4H19.1C20.3 6.4 21 7.2 21 8.3V10.4C21 11.4 20.3 12.1 19.2 12.3L12 13.8V16.6"],["rect",{"x":9.9,"y":16.6,"width":4.1,"height":4.4,"rx":1.38}]], OPT)
const Archive = svgGlyph('DreamdiverArchive', [["rect",{"x":2.6,"y":3.7,"width":18.9,"height":4.4,"rx":1.61}],["path","M4.2 8.1V18.2C4.2 19.5 5.2 20.5 6.5 20.5H17.5C18.8 20.5 19.8 19.5 19.8 18.2V8.1M9.2 12.5H14.8"]], OPT)
const Attach = svgGlyph('DreamdiverAttach', [["path","M18.21 7.63V15.7A5.98 5.98 0 0 1 6.25 15.68V7.2A4.02 4.02 0 0 1 14.3 7.17V15.2A2.18 2.18 0 0 1 9.93 15.22V8.1"]], OPT)
const Back = svgGlyph('DreamdiverBack', [["path","M15.5 5.1L8.6 12L15.5 18.9"]], OPT)
const Bank = svgGlyph('DreamdiverBank', [["path","M2.6 9.2L12 3.3L21.4 9.2Z"],["path","M5.8 9.2V17.8M12 9.2V17.8M18.2 9.2V17.8M3 17.8H21M2.1 20.7H21.9"]], OPT)
const Bed = svgGlyph('DreamdiverBed', [["path","M2.6 5.6V20.3M2.6 15.2H21.4V20.3M21.4 15.2V11.8C21.4 10.2 20.2 9 18.6 9H10.4V15.2"],["path","M4.87 15.22V12.5A2.42 2.42 0 0 1 9.7 12.46V15.2"]], OPT)
const Bold = svgGlyph('DreamdiverBold', [["path","M6.02 3.49H13.2A4.14 4.14 0 0 1 13.15 11.77H6Z"],["path","M6.02 11.77H14.3A4.37 4.37 0 0 1 14.3 20.51H6Z"]], OPT)
const Branch = svgGlyph('DreamdiverBranch', [["circle",{"cx":6.5,"cy":5.6,"r":2.5}],["circle",{"cx":17.5,"cy":5.6,"r":2.5}],["circle",{"cx":6.5,"cy":18.4,"r":2.5}],["path","M6.5 8.1V15.9M17.5 8.1V10.4C17.5 12.7 15.9 13.8 13.6 13.8H6.5"]], OPT)
const Bug = svgGlyph('DreamdiverBug', [["path","M7.63 9.01H16.4V14.8A4.37 4.37 0 0 1 7.63 14.76Z"],["path","M9.24 9.01V6.9A2.76 2.76 0 0 1 14.76 6.94V9"],["path","M7.6 11.5H3.7M7.6 15.2H3.7M16.4 11.5H20.3M16.4 15.2H20.3M9.7 4.6L7.6 2.6M14.3 4.6L16.4 2.6"]], OPT)
const BulletList = svgGlyph('DreamdiverBulletList', [["circle",{"cx":4.2,"cy":5.8,"r":1.21,"fill":"currentColor"}],["circle",{"cx":4.2,"cy":12,"r":1.21,"fill":"currentColor"}],["circle",{"cx":4.2,"cy":18.2,"r":1.21,"fill":"currentColor"}],["path","M8.8 5.8H21M8.8 12H21M8.8 18.2H21"]], OPT)
const Calculator = svgGlyph('DreamdiverCalculator', [["rect",{"x":4.6,"y":2.6,"width":14.7,"height":18.9,"rx":2.3}],["rect",{"x":7.6,"y":5.6,"width":8.7,"height":3.7,"rx":0.92}],["circle",{"cx":8.8,"cy":13.2,"r":1.09,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":13.2,"r":1.09,"fill":"currentColor"}],["circle",{"cx":8.8,"cy":17.3,"r":1.09,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":17.3,"r":1.09,"fill":"currentColor"}]], OPT)
const Camera = svgGlyph('DreamdiverCamera', [["path","M4.6 6.7H7.9L9.5 4H14.5L16.1 6.7H19.4C20.6 6.7 21.7 7.7 21.7 9V18.2C21.7 19.5 20.6 20.5 19.4 20.5H4.6C3.4 20.5 2.3 19.5 2.3 18.2V9C2.3 7.7 3.4 6.7 4.6 6.7Z"],["circle",{"cx":12,"cy":13.4,"r":3.8}],["circle",{"cx":12,"cy":13.4,"r":1.09,"fill":"currentColor"}]], OPT)
const Cart = svgGlyph('DreamdiverCart', [["path","M2.1 3.7H5.3L7.9 15H19.1L21.7 7.2H6.5"],["circle",{"cx":9.5,"cy":19.4,"r":1.61}],["circle",{"cx":17.8,"cy":19.4,"r":1.61}]], OPT)
const ChangeIcon = svgGlyph('DreamdiverChangeIcon', [["path","M12 3L16.4 10.4H7.6Z"],["rect",{"x":3.3,"y":14.1,"width":6.9,"height":6.9,"rx":1.61}],["circle",{"cx":17.3,"cy":17.5,"r":3.5}]], OPT)
const Check = svgGlyph('DreamdiverCheck', [["path","M3.7 12.5L9 17.8L20.3 6.5"]], OPT)
const Chevron = svgGlyph('DreamdiverChevron', [["path","M8.6 5.1L15.5 12L8.6 18.9"]], OPT)
const ChevronDown = svgGlyph('DreamdiverChevronDown', [["path","M5.1 8.6L12 15.5L18.9 8.6"]], OPT)
const ChevronUp = svgGlyph('DreamdiverChevronUp', [["path","M5.1 15.5L12 8.6L18.9 15.5"]], OPT)
const Circle = svgGlyph('DreamdiverCircle', [["circle",{"cx":12,"cy":12,"r":9.2}]], OPT)
const ClearFilter = svgGlyph('DreamdiverClearFilter', [["path","M14.1 4.2H3L9.7 12.2V20.7L14.3 19.1V12.2L16.8 9.2"],["path","M17.3 3.3L21.2 7.2M21.2 3.3L17.3 7.2"]], OPT)
const Clock = svgGlyph('DreamdiverClock', [["circle",{"cx":12,"cy":12,"r":9}],["path","M12 6.5V12L15.9 14.3"],["circle",{"cx":12,"cy":12,"r":1.26,"fill":"currentColor"}]], OPT)
const Close = svgGlyph('DreamdiverClose', [["path","M5.1 5.1L18.9 18.9M18.9 5.1L5.1 18.9"]], OPT)
const Code = svgGlyph('DreamdiverCode', [["path","M7.6 7.4L3 12L7.6 16.6M16.4 7.4L21 12L16.4 16.6M13.8 4.9L10.2 19.1"]], OPT)
const Coins = svgGlyph('DreamdiverCoins', [["circle",{"cx":9,"cy":10.2,"r":6}],["path","M14.53 7.86A5.98 5.98 0 1 1 9.47 16.14"],["circle",{"cx":9,"cy":10.2,"r":1.15,"fill":"currentColor"}]], OPT)
const Colors = svgGlyph('DreamdiverColors', [["rect",{"x":3,"y":3,"width":6.7,"height":17.9,"rx":2.07}],["circle",{"cx":6.4,"cy":17.5,"r":1.09,"fill":"currentColor"}],["path","M9.7 6L15 4.1C16.1 3.6 17.4 4.2 18.1 5.1L19.1 6.5C19.8 7.4 19.6 8.7 18.7 9.5L9.7 18"],["path","M14.3 13.8L19.1 14.4C20.3 14.6 21 15.6 21 16.6V18.9C21 20 20 21 18.9 21H6.5"]], OPT)
const Column = svgGlyph('DreamdiverColumn', [["rect",{"x":2.6,"y":3.5,"width":7.6,"height":17,"rx":2.07}],["path","M2.6 7.9H10.2"],["rect",{"x":13.8,"y":3.5,"width":7.6,"height":17,"rx":2.07}],["path","M13.8 7.9H21.4"]], OPT)
const Comment = svgGlyph('DreamdiverComment', [["path","M4.9 3.7H19.1C20.5 3.7 21.4 4.6 21.4 6V14.1C21.4 15.5 20.5 16.4 19.1 16.4H9.7L4.6 20.3V16.4C3.5 16.3 2.6 15.3 2.6 14.1V6C2.6 4.6 3.5 3.7 4.9 3.7Z"],["path","M7.6 9H16.4M7.6 12.2H13.2"]], OPT)
const Contacts = svgGlyph('DreamdiverContacts', [["circle",{"cx":9.5,"cy":6.7,"r":3.6}],["path","M3 20.7V18.2C3 15.2 5.6 13.6 9.5 13.6C13.4 13.6 15.9 15.2 15.9 18.2V20.7"],["path","M16.37 3.95A3.11 3.11 0 1 1 16.37 9.93M17.29 14.07C19.8 14.4 21.4 15.9 21.4 18.2V20.7"]], OPT)
const Copy = svgGlyph('DreamdiverCopy', [["path","M7.9 7.2V4.9C7.9 3.7 8.8 2.8 9.9 2.8H18.7C19.8 2.8 20.7 3.7 20.7 4.9V14.5C20.7 15.7 19.8 16.6 18.7 16.6H15.9"],["rect",{"x":3.3,"y":7.2,"width":12.6,"height":14,"rx":2.07}],["path","M6.9 12.5H12.2M6.9 16.1H11.1"]], OPT)
const Crop = svgGlyph('DreamdiverCrop', [["path","M6.3 2.6V15.9C6.3 17.1 7.2 18 8.3 18H21.4M2.6 6.3H15.7C16.8 6.3 17.8 7.2 17.8 8.3V21.4"]], OPT)
const Crown = svgGlyph('DreamdiverCrown', [["path","M3.3 16.8L4.4 7.6L9 11.3L12 5.3L15 11.3L19.6 7.6L20.7 16.8C20.7 18 19.8 18.7 18.7 18.7H5.3C4.2 18.7 3.3 18 3.3 16.8Z"],["path","M4.9 21H19.1"],["circle",{"cx":12,"cy":13.8,"r":1.03,"fill":"currentColor"}]], OPT)
const Cutlery = svgGlyph('DreamdiverCutlery', [["path","M4.64 3.03V8.3A2.53 2.53 0 0 0 9.7 8.32V3M7.17 3.03V21"],["path","M18.2 21V3.3C15.7 4.4 14.8 7.6 14.8 11.5C14.8 12.7 15.6 13.4 16.6 13.4H18.2"]], OPT)
const Data = svgGlyph('DreamdiverData', [["ellipse",{"cx":12,"cy":5.6,"rx":7.6,"ry":2.5}],["path","M4.4 5.6V18.4C4.4 19.8 7.9 21 12 21S19.6 19.8 19.6 18.4V5.6"],["path","M4.4 12C4.4 13.4 7.9 14.5 12 14.5S19.6 13.4 19.6 12"]], OPT)
const Date = svgGlyph('DreamdiverDate', [["rect",{"x":2.8,"y":4.6,"width":18.4,"height":16.1,"rx":2.3}],["path","M2.8 9.5H21.2M7.6 2.6V6.5M16.4 2.6V6.5"],["circle",{"cx":8.8,"cy":13.4,"r":1.03,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":13.4,"r":1.03,"fill":"currentColor"}],["circle",{"cx":8.8,"cy":17.1,"r":1.03,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":17.1,"r":1.03,"fill":"currentColor"}]], OPT)
const DateTime = svgGlyph('DreamdiverDateTime', [["path","M11.5 20.7H5.1C3.8 20.7 2.8 19.7 2.8 18.4V6.9C2.8 5.7 3.8 4.6 5.1 4.6H18.9C20.2 4.6 21.2 5.7 21.2 6.9V11.5M2.8 9.5H21.2M7.6 2.6V6.5M16.4 2.6V6.5"],["circle",{"cx":17.5,"cy":17.5,"r":4.3}],["path","M17.5 15.1V17.5H19.6"]], OPT)
const Delete = svgGlyph('DreamdiverDelete', [["path","M3.5 6.3H20.5M9 6.3V4.4C9 3.5 9.7 2.8 10.6 2.8H13.4C14.3 2.8 15 3.5 15 4.4V6.3"],["path","M5.6 6.3L6.4 18.7C6.5 19.8 7.4 20.7 8.6 20.7H15.5C16.6 20.7 17.5 19.8 17.6 18.7L18.4 6.3"],["path","M9.7 10.2V16.8M14.3 10.2V16.8"]], OPT)
const Delivery = svgGlyph('DreamdiverDelivery', [["path","M4.2 16.4H2.6V7.4C2.6 6.1 3.6 5.1 4.9 5.1H14.1V16.4H9.5"],["path","M14.1 9.2H18.2L21.4 12.5V16.4H19.8"],["circle",{"cx":6.8,"cy":18.2,"r":2.07}],["circle",{"cx":17.3,"cy":18.2,"r":2.07}]], OPT)
const Device = svgGlyph('DreamdiverDevice', [["path","M11.3 16.6H4.6C3.5 16.6 2.6 15.7 2.6 14.5V5.6C2.6 4.4 3.5 3.5 4.6 3.5H15.9C17.1 3.5 18 4.4 18 5.6V7.6M6 20.5H11.3M8.7 16.6V20.5"],["rect",{"x":14.5,"y":9.2,"width":6.9,"height":11.3,"rx":1.84}]], OPT)
const Door = svgGlyph('DreamdiverDoor', [["path","M2.8 20.74H21.2M5.56 20.74V9.5A6.44 6.44 0 0 1 18.44 9.47V20.7"],["circle",{"cx":14.5,"cy":13.6,"r":1.21,"fill":"currentColor"}]], OPT)
const Download = svgGlyph('DreamdiverDownload', [["path","M3.4 14.9V18.2C3.4 19.5 4.4 20.5 5.7 20.5H18.3C19.6 20.5 20.6 19.5 20.6 18.2V14.9"],["path","M12 3.5V15M7.6 10.6L12 15L16.4 10.6"]], OPT)
const EmphasizedCheck = svgGlyph('DreamdiverEmphasizedCheck', [["path","M3.7 12.5L9 17.8L20.3 6.5"]], EMP)
const Error = svgGlyph('DreamdiverError', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M8.3 8.3L15.7 15.7M15.7 8.3L8.3 15.7"]], OPT)
const External = svgGlyph('DreamdiverExternal', [["path","M9.7 4H5.1C3.8 4 2.8 5 2.8 6.3V18.9C2.8 20.2 3.8 21.2 5.1 21.2H17.8C19 21.2 20 20.2 20 18.9V14.3"],["path","M10.6 13.4L20.5 3.5M14.8 3.5H20.5V9.2"]], OPT)
const Favorite = svgGlyph('DreamdiverFavorite', [["path","M12 2.8L14.5 9.2L21.2 9.8L16 14.1L17.6 20.7L12 17.2L6.4 20.7L8 14.1L2.8 9.8L9.5 9.2Z"]], OPT)
const Feed = svgGlyph('DreamdiverFeed', [["circle",{"cx":5.3,"cy":18.7,"r":1.61,"fill":"currentColor"}],["path","M3.72 10.62A9.66 9.66 0 0 1 13.38 20.28M3.72 3.72A16.56 16.56 0 0 1 20.28 20.28"]], OPT)
const File = svgGlyph('DreamdiverFile', [["path","M5.3 5.1C5.3 3.7 6.4 2.8 7.6 2.8H14.3L19.4 7.9V18.9C19.4 20.2 18.3 21.2 17.1 21.2H7.6C6.4 21.2 5.3 20.2 5.3 18.9Z"],["path","M14.3 2.8V7.9H19.4"]], OPT)
const FileText = svgGlyph('DreamdiverFileText', [["path","M5.3 5.1C5.3 3.7 6.4 2.8 7.6 2.8H14.3L19.4 7.9V18.9C19.4 20.2 18.3 21.2 17.1 21.2H7.6C6.4 21.2 5.3 20.2 5.3 18.9Z"],["path","M14.3 2.8V7.9H19.4M8.6 11.8H15.9M8.6 15H15.9M8.6 18.2H13.2"]], OPT)
const Filter = svgGlyph('DreamdiverFilter', [["path","M3 4.2H21L14.3 12.2V19.1L9.7 20.7V12.2Z"]], OPT)
const Flag = svgGlyph('DreamdiverFlag', [["path","M4.6 3.3V21"],["path","M4.6 4.4C9.5 2.1 13.6 6.9 19.6 4.6V13.8C13.6 16.1 9.5 11.3 4.6 13.6"]], OPT)
const Focus = svgGlyph('DreamdiverFocus', [["path","M3 8.1V5.3C3 4.1 4.1 3 5.3 3H8.1M15.9 3H18.7C19.9 3 21 4.1 21 5.3V8.1M21 15.9V18.7C21 19.9 19.9 21 18.7 21H15.9M8.1 21H5.3C4.1 21 3 19.9 3 18.7V15.9"],["circle",{"cx":12,"cy":12,"r":1.78,"fill":"currentColor"}]], OPT)
const Folder = svgGlyph('DreamdiverFolder', [["path","M2.3 6.3C2.3 4.9 3.4 3.8 4.8 3.8H9.1L11.3 6.3H19.2C20.6 6.3 21.7 7.3 21.7 8.7V18.1C21.7 19.5 20.6 20.5 19.2 20.5H4.8C3.4 20.5 2.3 19.5 2.3 18.1Z"]], OPT)
const FolderOpen = svgGlyph('DreamdiverFolderOpen', [["path","M2.3 18.1V6.3C2.3 4.9 3.4 3.8 4.8 3.8H9.1L11.3 6.3H19.2C20.6 6.3 21.7 7.3 21.7 8.7V10.9"],["path","M5.8 10.9H21.7L19.1 18.9C18.7 19.9 17.8 20.5 16.6 20.5H4.8C3.4 20.5 2.3 19.5 2.3 18.1Z"]], OPT)
const Font = svgGlyph('DreamdiverFont', [["path","M4.2 20.3L12 3.5L19.8 20.3M7.2 14.5H16.8M2.8 20.3H5.8M18.2 20.3H21.2"]], OPT)
const Forward = svgGlyph('DreamdiverForward', [["path","M20.5 9.2H10.2C6.3 9.2 3.5 12 3.5 15.9V18.9M16.4 5.1L20.5 9.2L16.4 13.4"]], OPT)
const Gateway = svgGlyph('DreamdiverGateway', [["rect",{"x":2.6,"y":13.2,"width":18.4,"height":7.4,"rx":2.07}],["path","M16.6 13.15V8.8M13.61 6.71A4.26 4.26 0 0 1 19.59 6.71M11.31 4.41A7.36 7.36 0 0 1 21.89 4.41"],["circle",{"cx":6.9,"cy":16.8,"r":1.09,"fill":"currentColor"}],["circle",{"cx":10.4,"cy":16.8,"r":1.09,"fill":"currentColor"}]], OPT)
const Globe = svgGlyph('DreamdiverGlobe', [["circle",{"cx":12,"cy":12,"r":9.1}],["ellipse",{"cx":12,"cy":12,"rx":3.9,"ry":9.1}],["path","M2.9 12H21.1"]], OPT)
const Graph = svgGlyph('DreamdiverGraph', [["circle",{"cx":12,"cy":5.6,"r":2.5}],["circle",{"cx":5.3,"cy":18,"r":2.5}],["circle",{"cx":18.7,"cy":18,"r":2.5}],["path","M12 8.1V12.2M12 12.2L7.5 16.4M12 12.2L16.5 16.4"],["circle",{"cx":12,"cy":12.2,"r":1.44,"fill":"currentColor"}]], OPT)
const GripVertical = svgGlyph('DreamdiverGripVertical', [["circle",{"cx":8.8,"cy":5.6,"r":1.44,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":5.6,"r":1.44,"fill":"currentColor"}],["circle",{"cx":8.8,"cy":12,"r":1.44,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":12,"r":1.44,"fill":"currentColor"}],["circle",{"cx":8.8,"cy":18.4,"r":1.44,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":18.4,"r":1.44,"fill":"currentColor"}]], OPT)
const Help = svgGlyph('DreamdiverHelp', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M9.24 9.01A2.76 2.76 0 1 1 13.84 11.08C12.8 11.8 12 12.5 12 14.1"],["circle",{"cx":12,"cy":17.2,"r":1.09,"fill":"currentColor"}]], OPT)
const Hide = svgGlyph('DreamdiverHide', [["path","M9.3 6C10.2 5.8 11.1 5.6 12 5.6C16.1 5.6 19.7 7.7 22 12C21.2 13.5 20.3 14.6 19.3 15.6M14.7 18C13.8 18.2 12.9 18.4 12 18.4C7.9 18.4 4.3 16.3 2 12C2.8 10.4 3.8 9 5.1 7.9"],["path","M3.1 3.1L20.9 20.9"]], OPT)
const History = svgGlyph('DreamdiverHistory', [["path","M3.72 14.88A8.74 8.74 0 1 0 5.33 6.37M5.33 3.26V7.6H9.7"],["path","M12 6.5V12L15.9 14.3"],["circle",{"cx":12,"cy":12,"r":1.26,"fill":"currentColor"}]], OPT)
const Home = svgGlyph('DreamdiverHome', [["path","M2.6 11.1L12 3.3L21.4 11.1"],["path","M5.3 8.8V20.3H18.7V8.8"],["path","M9.36 20.28V14.8A2.64 2.64 0 0 1 14.65 14.76V20.3"]], OPT)
const Image = svgGlyph('DreamdiverImage', [["rect",{"x":2.8,"y":3.7,"width":18.4,"height":16.6,"rx":2.3}],["path","M3 16.8L9.5 10.9L14.1 15L17.1 12.2L21 15.7"],["circle",{"cx":8.3,"cy":8.3,"r":1.38,"fill":"currentColor"}]], OPT)
const ImportExport = svgGlyph('DreamdiverImportExport', [["path","M7.4 4.4V19.6M4 7.9L7.4 4.4L10.9 7.9M16.6 4.4V19.6M13.2 16.1L16.6 19.6L20 16.1"]], OPT)
const Inbox = svgGlyph('DreamdiverInbox', [["path","M2.8 12.7L6 5.6C6.5 4.6 7.4 4.2 8.3 4.2H15.7C16.6 4.2 17.5 4.6 18 5.6L21.2 12.7V18C21.2 19.2 20.2 20.3 18.9 20.3H5.1C3.8 20.3 2.8 19.2 2.8 18Z"],["path","M2.8 12.7H8.1L9.9 15.5H14.1L15.9 12.7H21.2"]], OPT)
const Info = svgGlyph('DreamdiverInfo', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M12 11.1V17.1"],["circle",{"cx":12,"cy":7.6,"r":1.09,"fill":"currentColor"}]], OPT)
const Italic = svgGlyph('DreamdiverItalic', [["path","M9.7 3.5H19.1M4.9 20.5H14.3M14.4 3.5L9.6 20.5"]], OPT)
const Journal = svgGlyph('DreamdiverJournal', [["path","M3 4.2H7.9C9.9 4.2 11.3 5.1 12 6.5C12.7 5.1 14.1 4.2 16.1 4.2H21V19.1H16.1C14.1 19.1 12.7 19.8 12 20.7C11.3 19.8 9.9 19.1 7.9 19.1H3Z"],["path","M12 6.5V20.7M16.4 4.2V11.1L17.9 9.7L19.4 11.1V4.2"]], OPT)
const Key = svgGlyph('DreamdiverKey', [["circle",{"cx":12,"cy":6.9,"r":4.3}],["path","M12 11.2V20.7M12 15.9H16.1M12 19.4H15.2"]], OPT)
const Labels = svgGlyph('DreamdiverLabels', [["path","M4.6 3.5H10L18.5 12C19.3 12.8 19.3 14 18.5 14.8L14.8 18.5C14 19.3 12.8 19.3 12 18.5L3.5 10V4.6C3.5 3.9 3.9 3.5 4.6 3.5Z"],["circle",{"cx":7.1,"cy":7.1,"r":1.12,"fill":"currentColor"}],["path","M13.1 3.7H14.7L21.4 10.4C22.2 11.2 22.2 12.4 21.4 13.2L17.2 17.4"]], OPT)
const Layers = svgGlyph('DreamdiverLayers', [["path","M12 3.3L21 8.1L12 12.9L3 8.1Z"],["path","M3 12.5L12 17.3L21 12.5M3 16.6L12 21.4L21 16.6"]], OPT)
const Layout = svgGlyph('DreamdiverLayout', [["rect",{"x":2.6,"y":3.5,"width":18.9,"height":17,"rx":2.3}],["path","M2.6 8.8H21.4M9.2 8.8V20.5"]], OPT)
const Lightbulb = svgGlyph('DreamdiverLightbulb', [["path","M8.78 16.83V14.8C6.6 13.5 5.3 11.3 5.3 8.8A6.67 6.67 0 1 1 18.67 8.78C18.7 11.3 17.4 13.5 15.2 14.8V16.8Z"],["path","M9.2 20.3H14.8"],["circle",{"cx":12,"cy":9,"r":1.26,"fill":"currentColor"}]], OPT)
const Link = svgGlyph('DreamdiverLink', [["path","M10.28 7.06L13.95 3.38A4.02 4.02 0 0 1 19.7 9.13L16.02 12.81M13.73 16.95L10.05 20.63A4.02 4.02 0 0 1 4.3 14.88L7.98 11.2"],["path","M8.8 15.2L15.2 8.8"]], OPT)
const ListOrdered = svgGlyph('DreamdiverListOrdered', [["path","M3.7 5.3L5.3 4V9.5M3.7 9.5H6.9M3.7 14.8C5.1 13.6 6.7 14.4 6.7 15.7C6.7 16.6 5.6 17.3 3.7 19.1V19.6H7.2"],["path","M10.9 6.7H20.7M10.9 12.2H20.7M10.9 17.8H18.4"]], OPT)
const Location = svgGlyph('DreamdiverLocation', [["path","M12 21.66C8.8 18.2 5.8 14.5 5.8 9.7A6.21 6.21 0 1 1 18.21 9.7C18.2 14.5 15.2 18.2 12 21.7Z"],["circle",{"cx":12,"cy":9.7,"r":1.78,"fill":"currentColor"}]], OPT)
const Lock = svgGlyph('DreamdiverLock', [["rect",{"x":3.7,"y":10.4,"width":16.6,"height":10.6,"rx":2.5}],["path","M7.63 10.39V7.2A4.37 4.37 0 0 1 16.37 7.17V10.4M12 15.68V18.2"],["circle",{"cx":12,"cy":14.8,"r":1.26,"fill":"currentColor"}]], OPT)
const Love = svgGlyph('DreamdiverLove', [["path","M12 20.74C8.3 17.8 2.8 13.8 2.8 8.8A4.83 4.83 0 0 1 12 6.48A4.83 4.83 0 0 1 21.2 8.78C21.2 13.8 15.7 17.8 12 20.7Z"]], OPT)
const Mail = svgGlyph('DreamdiverMail', [["rect",{"x":2.6,"y":4.9,"width":18.9,"height":14.3,"rx":2.3}],["path","M3.3 6L12 13.4L20.7 6"]], OPT)
const Maximize = svgGlyph('DreamdiverMaximize', [["path","M3.3 8.6V4.9C3.3 4 4 3.3 4.9 3.3H8.6M15.5 3.3H19.1C20 3.3 20.7 4 20.7 4.9V8.6M20.7 15.5V19.1C20.7 20 20 20.7 19.1 20.7H15.5M8.6 20.7H4.9C4 20.7 3.3 20 3.3 19.1V15.5"]], OPT)
const Meal = svgGlyph('DreamdiverMeal', [["path","M2.8 11.77H21.2A9.2 9.2 0 0 1 2.8 11.77Z"],["path","M7.9 20.5H16.1M8.3 4.9V8.1M12 3.3V8.1M15.7 4.9V8.1"]], OPT)
const Mic = svgGlyph('DreamdiverMic', [["rect",{"x":8.6,"y":2.8,"width":6.9,"height":11.7,"rx":3.5}],["path","M8.55 8.55H15.5M5.1 11.54A6.9 6.9 0 0 0 18.9 11.54M12 18.44V21.4M8.32 21.43H15.7"]], OPT)
const Minus = svgGlyph('DreamdiverMinus', [["path","M5.6 12H18.4"]], OPT)
const Moon = svgGlyph('DreamdiverMoon', [["path","M20.28 15.22A8.74 8.74 0 1 1 10.16 3.26A7.13 7.13 0 0 0 20.28 15.22Z"]], OPT)
const More = svgGlyph('DreamdiverMore', [["circle",{"cx":4.9,"cy":12,"r":1.55,"fill":"currentColor"}],["circle",{"cx":12,"cy":12,"r":1.55,"fill":"currentColor"}],["circle",{"cx":19.1,"cy":12,"r":1.55,"fill":"currentColor"}]], OPT)
const Move = svgGlyph('DreamdiverMove', [["path","M2.3 6.3C2.3 4.9 3.4 3.8 4.8 3.8H9.1L11.3 6.3H19.2C20.6 6.3 21.7 7.3 21.7 8.7V18.1C21.7 19.5 20.6 20.5 19.2 20.5H4.8C3.4 20.5 2.3 19.5 2.3 18.1Z"],["path","M7.2 13.4H16.8M13.5 10L16.8 13.4L13.5 16.7"]], OPT)
const MoveDown = svgGlyph('DreamdiverMoveDown', [["path","M12 4.2V19.8M6.7 14.5L12 19.8L17.3 14.5"]], OPT)
const MoveLeft = svgGlyph('DreamdiverMoveLeft', [["path","M19.8 12H4.2M9.5 6.7L4.2 12L9.5 17.3"]], OPT)
const MoveRight = svgGlyph('DreamdiverMoveRight', [["path","M4.2 12H19.8M14.5 6.7L19.8 12L14.5 17.3"]], OPT)
const MoveUp = svgGlyph('DreamdiverMoveUp', [["path","M12 19.8V4.2M6.7 9.5L12 4.2L17.3 9.5"]], OPT)
const NewFolder = svgGlyph('DreamdiverNewFolder', [["path","M2.3 6.3C2.3 4.9 3.4 3.8 4.8 3.8H9.1L11.3 6.3H19.2C20.6 6.3 21.7 7.3 21.7 8.7V18.1C21.7 19.5 20.6 20.5 19.2 20.5H4.8C3.4 20.5 2.3 19.5 2.3 18.1Z"],["path","M12 9.9V16.8M8.6 13.4H15.5"]], OPT)
const Notifications = svgGlyph('DreamdiverNotifications', [["path","M12 3.03V4.4M4.41 16.37C6.1 14.8 6.6 12.9 6.6 9.8A5.4 5.4 0 0 1 17.4 9.82C17.4 12.9 17.9 14.8 19.6 16.4Z"],["circle",{"cx":12,"cy":19.8,"r":1.44,"fill":"currentColor"}]], OPT)
const Now = svgGlyph('DreamdiverNow', [["path","M13.4 3L5.3 13.2H11.3L10.6 21L18.7 10.9H12.7Z"]], OPT)
const Offline = svgGlyph('DreamdiverOffline', [["path","M9.49 6.07A5.81 5.81 0 0 1 17.47 9.49H18.2A3.53 3.53 0 0 1 20.89 15.42M15.42 18.61H6.1A3.76 3.76 0 0 1 5.5 11.09"],["path","M3.1 3.1L20.9 20.9"]], OPT)
const Package = svgGlyph('DreamdiverPackage', [["path","M12 2.3L20.5 7.1V16.9L12 21.7L3.5 16.9V7.1Z"],["path","M3.5 7.1L12 11.8L20.5 7.1M12 11.8V21.7"]], OPT)
const Pause = svgGlyph('DreamdiverPause', [["rect",{"x":5.6,"y":4.2,"width":3.9,"height":15.6,"rx":1.38}],["rect",{"x":14.5,"y":4.2,"width":3.9,"height":15.6,"rx":1.38}]], OPT)
const Payment = svgGlyph('DreamdiverPayment', [["rect",{"x":2.6,"y":4.4,"width":18.9,"height":15.2,"rx":2.3}],["path","M2.6 9.5H21.4M6.5 15H11.5"]], OPT)
const Percent = svgGlyph('DreamdiverPercent', [["path","M19.1 4.9L4.9 19.1"],["circle",{"cx":7.2,"cy":7.2,"r":2.4}],["circle",{"cx":16.8,"cy":16.8,"r":2.4}]], OPT)
const Phone = svgGlyph('DreamdiverPhone', [["path","M5.6 3.8C6.3 3.1 7.2 3.1 7.9 3.8L10.5 6.5C11.2 7.2 11.2 8.1 10.5 8.8L8.8 10.5C10.3 13 11 13.7 13.5 15.2L15.2 13.5C15.9 12.8 16.8 12.8 17.5 13.5L20.2 16.1C20.9 16.8 20.9 17.8 20.2 18.4L18.4 20.2C17.5 21.1 16.1 21.2 14.9 20.6C8.8 18 6 15.2 3.4 9.1C2.8 7.9 2.9 6.5 3.8 5.6Z"]], OPT)
const PiggyBank = svgGlyph('DreamdiverPiggyBank', [["path","M19.1 11.1H20.7C21.3 11.1 21.8 11.5 21.8 12.1V14C21.8 14.5 21.3 15 20.7 15H19.4C18.8 16.5 18 17.5 17.1 18.2V20.7H14.8V18.9H9.2V20.7H6.9V18.2C4.6 16.9 3.5 14.9 3.5 12.5C3.5 9.2 6.7 7.2 11.3 7.2C15.2 7.2 18.2 8.8 19.1 11.1Z"],["path","M8.8 7.4L7.4 4.6C9 4.4 10.4 5.6 10.9 7.2M3.5 12.2C2.3 12 1.9 11.1 2.3 10.2M10.2 10.2H13.8"],["circle",{"cx":15.9,"cy":11.5,"r":1.03,"fill":"currentColor"}]], OPT)
const Pin = svgGlyph('DreamdiverPin', [["path","M11.3 3L21 12.7L18.9 14.8L9.2 5.1Z"],["path","M10.6 8.1L6 12.7L11.3 18L15.9 13.4M8.7 15.3L3.3 20.7"]], OPT)
const Play = svgGlyph('DreamdiverPlay', [["path","M5.8 4.6L18.9 12L5.8 19.4Z"]], OPT)
const Plus = svgGlyph('DreamdiverPlus', [["path","M4.6 12H19.4M12 4.6V19.4"]], OPT)
const Print = svgGlyph('DreamdiverPrint', [["path","M6.5 8.6V4.9C6.5 3.8 7.3 3 8.3 3H15.7C16.7 3 17.5 3.8 17.5 4.9V8.6"],["path","M6.5 17.1H4.6C3.6 17.1 2.8 16.3 2.8 15.2V10.4C2.8 9.4 3.6 8.6 4.6 8.6H19.4C20.4 8.6 21.2 9.4 21.2 10.4V15.2C21.2 16.3 20.4 17.1 19.4 17.1H17.5"],["rect",{"x":6.5,"y":14.1,"width":11,"height":6.7,"rx":1.38}],["circle",{"cx":17.5,"cy":11.3,"r":1.03,"fill":"currentColor"}]], OPT)
const Profile = svgGlyph('DreamdiverProfile', [["circle",{"cx":9.5,"cy":6.7,"r":3.6}],["path","M3 20.7V18.2C3 15.2 5.6 13.6 9.5 13.6H11.5"],["path","M14.1 20.5L15 16.8L19.6 12.2L21.9 14.5L17.3 19.1Z"]], OPT)
const Quote = svgGlyph('DreamdiverQuote', [["path","M9.2 11.3H4.4V6.5H9.2V12.2C9.2 15.5 7.3 17.6 4.4 18.2M19.6 11.3H14.8V6.5H19.6V12.2C19.6 15.5 17.6 17.6 14.8 18.2"]], OPT)
const Receipt = svgGlyph('DreamdiverReceipt', [["path","M4.9 3H19.1V20.7L15.6 18.7L12 20.7L8.4 18.7L4.9 20.7Z"],["path","M8.3 7.9H15.7M8.3 11.8H15.7M8.3 15.5H12.9"]], OPT)
const Redo = svgGlyph('DreamdiverRedo', [["path","M20 9.2H9.7C6 9.2 3.3 12 3.3 15.7V20M15.9 5.1L20 9.2L15.9 13.4"]], OPT)
const Refresh = svgGlyph('DreamdiverRefresh', [["path","M4.18 9.93A8.05 8.05 0 0 1 18.9 7.17M19.82 14.07A8.05 8.05 0 0 1 5.1 16.83"],["path","M19.4 3.3V7.9H14.8M4.6 20.7V16.1H9.2"]], OPT)
const Rename = svgGlyph('DreamdiverRename', [["path","M3.5 20.5L4.6 15.7L16.1 4.2C16.9 3.4 18.3 3.4 19.1 4.2L19.8 4.9C20.6 5.7 20.6 7.1 19.8 7.9L8.3 19.4Z"],["path","M14.1 6.3L17.8 9.9"]], OPT)
const Reply = svgGlyph('DreamdiverReply', [["path","M3.5 9.2H13.8C17.8 9.2 20.5 12 20.5 15.9V18.9M7.6 5.1L3.5 9.2L7.6 13.4"]], OPT)
const ReplyAll = svgGlyph('DreamdiverReplyAll', [["path","M3.3 9.2H13.8C17.8 9.2 20.5 12 20.5 15.9V18.9M7.4 5.1L3.3 9.2L7.4 13.4M11.5 5.1L7.4 9.2L11.5 13.4"]], OPT)
const RotateLeft = svgGlyph('DreamdiverRotateLeft', [["path","M3.95 14.76A8.51 8.51 0 1 0 6.02 6.25M5.56 3.03V7.6H10.2"]], OPT)
const RotateRight = svgGlyph('DreamdiverRotateRight', [["path","M20.05 14.76A8.51 8.51 0 1 1 17.98 6.25M18.44 3.03V7.6H13.8"]], OPT)
const Save = svgGlyph('DreamdiverSave', [["path","M5.1 3.3H16.1L20.5 7.6V18.7C20.5 19.8 19.6 20.7 18.4 20.7H5.1C4 20.7 3 19.8 3 18.7V5.3C3 4.2 4 3.3 5.1 3.3Z"],["path","M7.4 3.3V7.9H15V3.3M7.4 20.7V14.3H16.6V20.7"]], OPT)
const Search = svgGlyph('DreamdiverSearch', [["circle",{"cx":10.3,"cy":10.3,"r":7}],["path","M15.3 15.3L21 21"]], OPT)
const Security = svgGlyph('DreamdiverSecurity', [["path","M12 2.6L19.8 5.6V11.8C19.8 16.4 16.4 19.8 12 21.4C7.6 19.8 4.2 16.4 4.2 11.8V5.6Z"],["path","M8.6 12L11.1 14.5L15.9 9.5"]], OPT)
const Send = svgGlyph('DreamdiverSend', [["path","M2.8 10.4L21 3.3L15.7 21L11.3 13.8Z"],["path","M21 3.3L11.3 13.8"]], OPT)
const Service = svgGlyph('DreamdiverService', [["path","M6.48 18.9H18A3.68 3.68 0 0 0 18.44 11.54A5.98 5.98 0 0 0 6.94 10.16A4.37 4.37 0 0 0 6.48 18.9Z"]], OPT)
const Settings = svgGlyph('DreamdiverSettings', [["circle",{"cx":12,"cy":12,"r":7.4}],["path","M12 2V4.6M12 19.4V22M2 12H4.6M19.4 12H22"],["circle",{"cx":12,"cy":12,"r":1.78,"fill":"currentColor"}]], OPT)
const Share = svgGlyph('DreamdiverShare', [["circle",{"cx":5.6,"cy":12,"r":2.5}],["circle",{"cx":18.2,"cy":5.3,"r":2.5}],["circle",{"cx":18.2,"cy":18.7,"r":2.5}],["path","M7.9 10.7L15.9 6.6M7.9 13.3L15.9 17.4"]], OPT)
const Show = svgGlyph('DreamdiverShow', [["path","M2 12C4.3 7.7 7.9 5.6 12 5.6C16.1 5.6 19.7 7.7 22 12C19.7 16.3 16.1 18.4 12 18.4C7.9 18.4 4.3 16.3 2 12Z"],["circle",{"cx":12,"cy":12,"r":3}],["circle",{"cx":12,"cy":12,"r":1.08,"fill":"currentColor"}]], OPT)
const SidebarClose = svgGlyph('DreamdiverSidebarClose', [["rect",{"x":2.6,"y":3.7,"width":18.9,"height":16.6,"rx":2.3}],["path","M8.6 3.7V20.3M16.4 8.8L13.2 12L16.4 15.2"]], OPT)
const SidebarOpen = svgGlyph('DreamdiverSidebarOpen', [["rect",{"x":2.6,"y":3.7,"width":18.9,"height":16.6,"rx":2.3}],["path","M8.6 3.7V20.3M13.4 8.8L16.6 12L13.4 15.2"]], OPT)
const SignIn = svgGlyph('DreamdiverSignIn', [["path","M11.5 3.3H18.2C19.5 3.3 20.5 4.3 20.5 5.6V18.4C20.5 19.7 19.5 20.7 18.2 20.7H11.5"],["path","M3.3 12H15M10.9 7.9L15 12L10.9 16.1"]], OPT)
const SignOut = svgGlyph('DreamdiverSignOut', [["path","M12.5 3.3H5.8C4.5 3.3 3.5 4.3 3.5 5.6V18.4C3.5 19.7 4.5 20.7 5.8 20.7H12.5"],["path","M9.2 12H20.7M16.6 7.9L20.7 12L16.6 16.1"]], OPT)
const Skip = svgGlyph('DreamdiverSkip', [["path","M4.9 4.6L15.9 12L4.9 19.4Z"],["path","M19.4 4.6V19.4"]], OPT)
const Sliders = svgGlyph('DreamdiverSliders', [["path","M3 6.9H7.2M12.2 6.9H21M3 17.1H11.8M16.8 17.1H21"],["circle",{"cx":9.7,"cy":6.9,"r":2.5}],["circle",{"cx":14.3,"cy":17.1,"r":2.5}]], OPT)
const Split = svgGlyph('DreamdiverSplit', [["rect",{"x":2.6,"y":3.7,"width":18.9,"height":16.6,"rx":2.3}],["path","M12 3.7V20.3"]], OPT)
const Stats = svgGlyph('DreamdiverStats', [["path","M3.3 3.3V20.5H21M8.1 20.5V13.6M13.4 20.5V9.5M18.7 20.5V5.6"]], OPT)
const Stop = svgGlyph('DreamdiverStop', [["rect",{"x":4.9,"y":4.9,"width":14.3,"height":14.3,"rx":2.3}]], OPT)
const Structure = svgGlyph('DreamdiverStructure', [["rect",{"x":9,"y":2.6,"width":6,"height":5.5,"rx":1.38}],["rect",{"x":2.6,"y":15.7,"width":6,"height":5.5,"rx":1.38}],["rect",{"x":15.5,"y":15.7,"width":6,"height":5.5,"rx":1.38}],["path","M12 8.1V12M5.6 15.7V12H18.4V15.7"]], OPT)
const Sun = svgGlyph('DreamdiverSun', [["circle",{"cx":12,"cy":12,"r":4.4}],["path","M12 2.3V4.9M12 19.1V21.7M2.3 12H4.9M19.1 12H21.7M5.1 5.1L6.9 6.9M17.1 17.1L18.9 18.9M5.1 18.9L6.9 17.1M17.1 6.9L18.9 5.1"]], OPT)
const Supplement = svgGlyph('DreamdiverSupplement', [["path","M14.76 3.72A4.26 4.26 0 0 1 20.74 9.7L9.7 20.74A4.26 4.26 0 0 1 3.72 14.76Z"],["path","M9.2 9.2L15.2 15.2"]], OPT)
const Swap = svgGlyph('DreamdiverSwap', [["path","M3.3 7.6H20.5M16.6 3.7L20.5 7.6L16.6 11.5M20.7 16.4H3.5M7.4 12.5L3.5 16.4L7.4 20.3"]], OPT)
const Tag = svgGlyph('DreamdiverTag', [["path","M4.4 3.3H10.9L20.5 12.9C21.3 13.7 21.3 15 20.5 15.8L15.8 20.5C15 21.3 13.7 21.3 12.9 20.5L3.3 10.9V4.4C3.3 3.7 3.7 3.3 4.4 3.3Z"],["circle",{"cx":7.4,"cy":7.4,"r":1.32,"fill":"currentColor"}]], OPT)
const Target = svgGlyph('DreamdiverTarget', [["circle",{"cx":12,"cy":12,"r":9.2}],["circle",{"cx":12,"cy":12,"r":5.1}],["circle",{"cx":12,"cy":12,"r":1.55,"fill":"currentColor"}]], OPT)
const Tasks = svgGlyph('DreamdiverTasks', [["path","M3 6.5L5.3 8.8L9 5.1M3 16.1L5.3 18.4L9 14.8M12.2 7.2H21M12.2 16.8H21"]], OPT)
const Terminal = svgGlyph('DreamdiverTerminal', [["rect",{"x":2.6,"y":3.7,"width":18.9,"height":16.6,"rx":2.3}],["path","M6.9 9.2L10.2 12L6.9 14.8M12.5 14.8H17.1"]], OPT)
const TextAlignLeft = svgGlyph('DreamdiverTextAlignLeft', [["path","M3 5.3H21M3 9.8H15M3 14.2H21M3 18.7H15"]], OPT)
const Threads = svgGlyph('DreamdiverThreads', [["path","M4.6 3.5H14.8C16 3.5 17.1 4.5 17.1 5.8V12C17.1 13.3 16 14.3 14.8 14.3H8.1L4.4 17.3V14.3C3.3 14.2 2.6 13.3 2.6 12V5.8C2.6 4.5 3.5 3.5 4.6 3.5Z"],["path","M17.1 8.1H19.4C20.5 8.1 21.4 9 21.4 10.2V15.9C21.4 16.9 20.7 17.8 19.6 18V20.7L16.1 18H11.1C9.9 18 9 17.1 9 15.9V14.3"]], OPT)
const ThumbDown = svgGlyph('DreamdiverThumbDown', [["path","M3 3.7H7.2V14.3H3Z"],["path","M7.2 13.6L11.3 20.5H13.6C14.5 20.5 15.2 19.8 15.2 18.9V14.8H19.4C20.5 14.8 21.3 13.7 21.1 12.6L19.8 5.6C19.6 4.5 18.7 3.7 17.6 3.7H7.2"]], OPT)
const ThumbUp = svgGlyph('DreamdiverThumbUp', [["path","M3 9.7H7.2V20.3H3Z"],["path","M7.2 10.4L11.3 3.5H13.6C14.5 3.5 15.2 4.2 15.2 5.1V9.2H19.4C20.5 9.2 21.3 10.3 21.1 11.4L19.8 18.4C19.6 19.5 18.7 20.3 17.6 20.3H7.2"]], OPT)
const Timeline = svgGlyph('DreamdiverTimeline', [["path","M3.7 3V21M7.6 6.5H15.2M10.2 12H20.5M7.6 17.5H16.8"]], OPT)
const Tip = svgGlyph('DreamdiverTip', [["path","M9.05 17.22V15.2C7.1 14 6.1 12.2 6.1 10.2A5.9 5.9 0 1 1 17.9 10.18C17.9 12.2 16.9 14 15 15.2V17.2Z"],["path","M9.5 20.4H14.5M12 2V3.6M4.3 5L5.4 6.1M19.7 5L18.6 6.1M2.2 10.4H3.8M20.2 10.4H21.8"]], OPT)
const Trend = svgGlyph('DreamdiverTrend', [["path","M3.3 3.3V20.5H21M6.3 15.7L11.1 10.9L14.5 13.8L20.3 6.7M16.1 6.7H20.3V10.9"]], OPT)
const TrendDown = svgGlyph('DreamdiverTrendDown', [["path","M2.8 6L9.2 12.5L13.4 8.6L20.7 17.1M15.9 17.1H20.7V12.2"]], OPT)
const TrendUp = svgGlyph('DreamdiverTrendUp', [["path","M2.8 18L9.2 11.5L13.4 15.5L20.7 6.9M15.9 6.9H20.7V11.8"]], OPT)
const Trophy = svgGlyph('DreamdiverTrophy', [["path","M6.94 3.49H17.1V10.2A5.06 5.06 0 0 1 6.94 10.16Z"],["path","M6.9 5.8H3.5V8.8C3.5 10.4 4.9 11.5 6.9 11.5M17.1 5.8H20.5V8.8C20.5 10.4 19.1 11.5 17.1 11.5M12 15.2V20.3M7.6 20.3H16.4"]], OPT)
const Underline = svgGlyph('DreamdiverUnderline', [["path","M4.64 3.49H7.6M16.37 3.49H19.4M6.14 3.49V11.8A5.86 5.86 0 0 0 17.87 11.77V3.5M3.95 20.28H20"]], OPT)
const Undo = svgGlyph('DreamdiverUndo', [["path","M4 9.2H14.3C18 9.2 20.7 12 20.7 15.7V20M8.1 5.1L4 9.2L8.1 13.4"]], OPT)
const Upload = svgGlyph('DreamdiverUpload', [["path","M3.4 14.9V18.2C3.4 19.5 4.4 20.5 5.7 20.5H18.3C19.6 20.5 20.6 19.5 20.6 18.2V14.9"],["path","M12 15V3.5M7.6 7.9L12 3.5L16.4 7.9"]], OPT)
const VerifiedUser = svgGlyph('DreamdiverVerifiedUser', [["circle",{"cx":9.5,"cy":6.7,"r":3.6}],["path","M3 20.7V18.2C3 15.2 5.6 13.6 9.5 13.6H11.8"],["path","M14.5 17.5L17.1 20L21.9 14.8"]], OPT)
const Video = svgGlyph('DreamdiverVideo', [["rect",{"x":2.6,"y":5.1,"width":13.3,"height":13.8,"rx":2.3}],["path","M15.9 9.9L21.7 6.5V17.5L15.9 14.1Z"]], OPT)
const Waiting = svgGlyph('DreamdiverWaiting', [["path","M4.9 3.3H19.1M4.9 20.7H19.1M6.7 3.3V6.7C6.7 9.2 9.2 10.9 12 12C14.8 10.9 17.3 9.2 17.3 6.7V3.3M6.7 20.7V17.3C6.7 14.8 9.2 13.2 12 12C14.8 13.2 17.3 14.8 17.3 17.3V20.7"]], OPT)
const Wallet = svgGlyph('DreamdiverWallet', [["path","M2.8 6.5C2.8 5.2 3.8 4.2 5.1 4.2H19.1V7.9M2.8 6.5V18C2.8 19.2 3.8 20.3 5.1 20.3H19.4C20.4 20.3 21.2 19.5 21.2 18.4V9.7C21.2 8.7 20.4 7.9 19.4 7.9H4.6C3.6 7.9 2.8 7.3 2.8 6.5Z"],["circle",{"cx":16.8,"cy":14.1,"r":1.32,"fill":"currentColor"}]], OPT)
const Weight = svgGlyph('DreamdiverWeight', [["rect",{"x":3,"y":3,"width":17.9,"height":17.9,"rx":3}],["path","M6.71 11.31A5.52 5.52 0 0 1 17.29 11.31H6.7ZM12 11.31L14.07 7.86M7.86 16.37H16.1"]], OPT)
const WindowMaximize = svgGlyph('DreamdiverWindowMaximize', [["rect",{"x":3.3,"y":3.7,"width":17.5,"height":16.6,"rx":2.3}],["path","M3.3 8.3H20.7"]], OPT)
const WindowMinimize = svgGlyph('DreamdiverWindowMinimize', [["path","M4.2 12H19.8"]], OPT)
const WindowRestore = svgGlyph('DreamdiverWindowRestore', [["path","M7.6 7.6V4.9C7.6 3.8 8.4 3 9.5 3H19.1C20.2 3 21 3.8 21 4.9V14.5C21 15.6 20.2 16.4 19.1 16.4H16.4"],["rect",{"x":3,"y":7.6,"width":13.3,"height":13.3,"rx":2.07}],["path","M3 11.3H16.4"]], OPT)
const Workout = svgGlyph('DreamdiverWorkout', [["path","M2.1 12H4.9M8.6 12H15.5M19.1 12H21.9"],["rect",{"x":4.9,"y":6.9,"width":3.7,"height":10.1,"rx":1.15}],["rect",{"x":15.5,"y":6.9,"width":3.7,"height":10.1,"rx":1.15}]], OPT)
const ZoomIn = svgGlyph('DreamdiverZoomIn', [["circle",{"cx":10.3,"cy":10.3,"r":7}],["path","M15.3 15.3L21 21M7.1 10.3H13.5M10.3 7.1V13.5"]], OPT)
const ZoomOut = svgGlyph('DreamdiverZoomOut', [["circle",{"cx":10.3,"cy":10.3,"r":7}],["path","M15.3 15.3L21 21M7.1 10.3H13.5"]], OPT)
const Alarm = svgGlyph('DreamdiverAlarm', [["circle",{"cx":12,"cy":13.2,"r":7.6}],["path","M12 8.8V13.2H15.5M3.3 6L6.5 3M20.7 6L17.5 3M6 19.4L4 21.4M18 19.4L20 21.4"],["circle",{"cx":12,"cy":13.2,"r":1.15,"fill":"currentColor"}]], OPT)
const CalendarDays = svgGlyph('DreamdiverCalendarDays', [["rect",{"x":2.8,"y":4.6,"width":18.4,"height":16.1,"rx":2.3}],["path","M2.8 9.5H21.2M7.6 2.6V6.5M16.4 2.6V6.5"],["circle",{"cx":7.4,"cy":13.4,"r":0.98,"fill":"currentColor"}],["circle",{"cx":12,"cy":13.4,"r":0.98,"fill":"currentColor"}],["circle",{"cx":16.6,"cy":13.4,"r":0.98,"fill":"currentColor"}],["circle",{"cx":7.4,"cy":17.1,"r":0.98,"fill":"currentColor"}],["circle",{"cx":12,"cy":17.1,"r":0.98,"fill":"currentColor"}],["circle",{"cx":16.6,"cy":17.1,"r":0.98,"fill":"currentColor"}]], OPT)
const CalendarRange = svgGlyph('DreamdiverCalendarRange', [["rect",{"x":2.8,"y":4.6,"width":18.4,"height":16.1,"rx":2.3}],["path","M2.8 9.5H21.2M7.6 2.6V6.5M16.4 2.6V6.5M10.9 13.4H17.3M6.7 17.1H13.2"],["circle",{"cx":7.4,"cy":13.4,"r":0.98,"fill":"currentColor"}],["circle",{"cx":16.6,"cy":17.1,"r":0.98,"fill":"currentColor"}]], OPT)
const CheckCircle = svgGlyph('DreamdiverCheckCircle', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M7.6 12.2L10.6 15.2L16.6 9"]], OPT)
const ClipboardList = svgGlyph('DreamdiverClipboardList', [["rect",{"x":8.3,"y":2.6,"width":7.4,"height":3.5,"rx":1.15}],["path","M8.3 4.4H6C4.8 4.4 3.7 5.4 3.7 6.7V18.9C3.7 20.2 4.8 21.2 6 21.2H18C19.2 21.2 20.3 20.2 20.3 18.9V6.7C20.3 5.4 19.2 4.4 18 4.4H15.7"],["path","M11.1 11.5H17.1M11.1 16.1H17.1"],["circle",{"cx":7.9,"cy":11.5,"r":0.98,"fill":"currentColor"}],["circle",{"cx":7.9,"cy":16.1,"r":0.98,"fill":"currentColor"}]], OPT)
const ListPlus = svgGlyph('DreamdiverListPlus', [["path","M3 5.8H20.5M3 11.8H13.2M3 17.8H11.3M17.8 12.9V20.3M14.1 16.6H21.4"]], OPT)
const Repeat = svgGlyph('DreamdiverRepeat', [["path","M3.3 11.3V8.8C3.3 7.3 4.5 6 6 6H20.3M16.8 2.8L20.3 6L16.8 9.2M20.7 12.7V15.2C20.7 16.7 19.5 18 18 18H3.7M7.2 14.8L3.7 18L7.2 21.2"]], OPT)
const Snooze = svgGlyph('DreamdiverSnooze', [["path","M12 20.74A8.74 8.74 0 1 1 20.74 12M12 6.94V12L14.99 13.84M18.9 14.53V21.4M15.91 17.52L18.9 14.53L21.89 17.52"],["circle",{"cx":12,"cy":12,"r":1.15,"fill":"currentColor"}]], OPT)
const StickyNote = svgGlyph('DreamdiverStickyNote', [["path","M5.3 3.3H18.7C19.8 3.3 20.7 4.2 20.7 5.3V14.8L14.8 20.7H5.3C4.2 20.7 3.3 19.8 3.3 18.7V5.3C3.3 4.2 4.2 3.3 5.3 3.3Z"],["path","M14.8 20.7V14.8H20.7"]], OPT)
const Sunrise = svgGlyph('DreamdiverSunrise', [["path","M12 2.8V9M9.01 5.79L12 2.8L14.99 5.79M4.18 10.39L5.79 12M19.82 10.39L18.21 12M2.34 17.52H7.2A4.83 4.83 0 0 1 16.83 17.52H21.7M2.34 20.97H21.7"]], OPT)
const Timer = svgGlyph('DreamdiverTimer', [["path","M9.2 2.8H14.8M12 2.8V5.8M18 7.6L20 5.6"],["circle",{"cx":12,"cy":13.4,"r":7.6}],["path","M12 13.4L15.5 9.9"],["circle",{"cx":12,"cy":13.4,"r":1.15,"fill":"currentColor"}]], OPT)
const Activity = svgGlyph('DreamdiverActivity', [["path","M2.1 12H5.6L9 4.6L15 19.4L18.4 12H21.9"]], OPT)
const Apple = svgGlyph('DreamdiverApple', [["path","M12 8.1C10.3 6.7 7.6 6.7 5.8 8.3C3.5 10.4 3.5 14.5 6 18.4C7.3 20.3 9 21.2 10.6 20.5C11.5 20 12.5 20 13.4 20.5C15 21.2 16.7 20.3 18 18.4C20.5 14.5 20.5 10.4 18.2 8.3C16.4 6.7 13.7 6.7 12 8.1Z"],["path","M12 7.9C12 5.3 13.2 3.5 15.2 2.8C15.2 5.1 14.1 6.7 12 7.9Z"]], OPT)
const Baby = svgGlyph('DreamdiverBaby', [["circle",{"cx":12,"cy":12.7,"r":7.8}],["path","M4.2 11.3C2.8 11.3 2.1 12.2 2.1 13.3C2.1 14.3 2.8 15.2 4.2 15.2M19.8 11.3C21.2 11.3 21.9 12.2 21.9 13.3C21.9 14.3 21.2 15.2 19.8 15.2M11.5 4.9C11.1 3.3 12.7 2.3 14.3 3M9.2 16.1C10.6 17.5 13.4 17.5 14.8 16.1"],["circle",{"cx":9.2,"cy":12,"r":1.03,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":12,"r":1.03,"fill":"currentColor"}]], OPT)
const Banknote = svgGlyph('DreamdiverBanknote', [["rect",{"x":2.3,"y":5.6,"width":19.3,"height":12.9,"rx":2.3}],["circle",{"cx":12,"cy":12,"r":2.8}],["path","M5.8 9.5V14.5M18.2 9.5V14.5"]], OPT)
const Bath = svgGlyph('DreamdiverBath', [["path","M2.1 12H21.9M3.7 12V16.4C3.7 18.3 5.3 19.8 7.3 19.8H16.7C18.7 19.8 20.3 18.3 20.3 16.4V12M6.9 19.8L6 21.7M17.1 19.8L18 21.7"],["path","M5.1 12V5.8A2.53 2.53 0 0 1 10.16 5.79V6.9M8.32 6.94H12"]], OPT)
const Beer = svgGlyph('DreamdiverBeer', [["path","M4.4 9.2V18.4C4.4 19.7 5.4 20.7 6.7 20.7H14.5C15.8 20.7 16.8 19.7 16.8 18.4V9.2"],["path","M16.8 11.3H19.1C20.4 11.3 21.2 12.2 21.2 13.5V15.8C21.2 17.1 20.4 18 19.1 18H16.8"],["path","M4.4 9.2C3.5 8.8 3.3 7.2 4.6 6.5C5.1 4.6 7.2 3.7 8.8 4.6C9.9 3 12.7 3 13.6 4.9C15.7 4.6 17.5 6.5 16.8 9.2Z"],["path","M8.6 12.5V17.5M12.7 12.5V17.5"]], OPT)
const Bike = svgGlyph('DreamdiverBike', [["circle",{"cx":5.6,"cy":16.3,"r":3.6}],["circle",{"cx":18.4,"cy":16.3,"r":3.6}],["path","M5.6 16.3L9.3 10.2H15.6L11.5 16.3ZM11.5 16.3L8.6 7.2H6.3M18.4 16.3L14.7 6.1H17.9"]], OPT)
const Bird = svgGlyph('DreamdiverBird', [["path","M17.5 7.6C17.5 5.1 15.6 3.3 13.2 3.3C10.6 3.3 9 5.1 8.6 7.9L2.8 15.2H8.8C13.8 15.2 17.5 12.2 17.5 7.6Z"],["path","M17.5 6.7L21.2 7.6L17.3 9.2M10.2 15.2V20.5M13.8 14.5V20.5M7.9 20.5H16.4"],["circle",{"cx":13.8,"cy":6.7,"r":0.98,"fill":"currentColor"}]], OPT)
const Briefcase = svgGlyph('DreamdiverBriefcase', [["path","M8.3 6.7V4.6C8.3 3.6 9.1 2.8 10.2 2.8H13.8C14.9 2.8 15.7 3.6 15.7 4.6V6.7"],["rect",{"x":2.6,"y":6.7,"width":18.9,"height":13.8,"rx":2.3}],["path","M2.6 12.9H21.4"],["circle",{"cx":12,"cy":12.9,"r":1.26,"fill":"currentColor"}]], OPT)
const Building = svgGlyph('DreamdiverBuilding', [["path","M2.1 20.7H21.9M3.7 20.7V4.6C3.7 3.5 4.6 2.6 5.8 2.6H13.6C14.8 2.6 15.7 3.5 15.7 4.6V20.7M15.7 9.7H19.4C20 9.7 20.7 10.4 20.7 11.1V20.7"],["path","M7.17 6.94H8.6M10.85 6.94H12.2M7.17 11.08H8.6M10.85 11.08H12.2M7.86 20.74V16.4A1.84 1.84 0 0 1 11.54 16.37V20.7"]], OPT)
const Cake = svgGlyph('DreamdiverCake', [["path","M2.3 20.7H21.7M3.7 20.7V12.2C3.7 11 4.8 9.9 6 9.9H18C19.2 9.9 20.3 11 20.3 12.2V20.7"],["path","M3.7 14.8C6.5 16.6 9.2 13.6 12 15.2C14.8 16.8 17.5 13.6 20.3 14.8M8.3 9.9V6.5M15.7 9.9V6.5"],["circle",{"cx":8.3,"cy":3.7,"r":1.09,"fill":"currentColor"}],["circle",{"cx":15.7,"cy":3.7,"r":1.09,"fill":"currentColor"}]], OPT)
const Car = svgGlyph('DreamdiverCar', [["path","M4.6 11.1L6.7 6C7.2 5.1 8.1 4.6 9.1 4.6H14.9C15.9 4.6 16.8 5.1 17.3 6L19.4 11.1"],["rect",{"x":2.6,"y":11.1,"width":18.9,"height":6.7,"rx":2.07}],["path","M5.6 17.8V20.5M18.4 17.8V20.5"],["circle",{"cx":6.5,"cy":14.4,"r":1.03,"fill":"currentColor"}],["circle",{"cx":17.5,"cy":14.4,"r":1.03,"fill":"currentColor"}]], OPT)
const Carrot = svgGlyph('DreamdiverCarrot', [["path","M3.7 20.3L9 8.6C10.2 6.7 12.7 6.5 14.5 8.3L15.7 9.5C17.5 11.3 17.3 13.8 15.5 15Z"],["path","M8.3 11.1L11.1 13.8M14.8 8.3L15.7 3M15.7 9.2L21 8.3M15.2 8.8L19.1 4.9"]], OPT)
const Cat = svgGlyph('DreamdiverCat', [["path","M5.4 3.3L8.9 5.4C9.8 5.1 10.7 5.1 11.7 5.4L15.1 3.3L14.6 8.3C14.5 9.6 14.1 10.6 13.5 11.8C14.6 13.2 15.7 15.2 15.7 17.8C15.7 19.5 14.8 20.5 13.4 20.5H7.4C6.3 20.5 5.4 19.9 5.2 18.9C4.8 16.6 5.2 14.3 6.6 12.5C6.4 11.5 5.7 10.4 5.9 8.3Z"],["path","M15.7 18.7C18.4 18.7 19.7 16.6 19.2 14.1C18.9 12.5 17.6 12 17.1 13"]], OPT)
const Coffee = svgGlyph('DreamdiverCoffee', [["path","M3.3 8.8H16.8V14.8C16.8 18.2 14.1 20.7 10 20.7C6 20.7 3.3 18.2 3.3 14.8Z"],["path","M16.8 10.4H19.1C20.5 10.4 21.4 11.3 21.4 12.7C21.4 14.1 20.5 15.2 19.1 15.2H16.8M7.9 3.3C7.9 4.9 9 5.1 9 6.5M12.2 3.3C12.2 4.9 13.4 5.1 13.4 6.5"]], OPT)
const Compass = svgGlyph('DreamdiverCompass', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M15.2 8.8L13.6 13.6L8.8 15.2L10.4 10.4Z"],["circle",{"cx":12,"cy":12,"r":1.09,"fill":"currentColor"}]], OPT)
const CookingPot = svgGlyph('DreamdiverCookingPot', [["path","M2.1 10.6H21.9M4.4 10.6V17.5C4.4 19.2 5.8 20.7 7.6 20.7H16.4C18.2 20.7 19.6 19.2 19.6 17.5V10.6"],["path","M5.3 7.6H18.7M9.5 7.6V5.3C9.5 4.4 10.2 3.7 11.1 3.7H12.9C13.8 3.7 14.5 4.4 14.5 5.3V7.6"]], OPT)
const Dog = svgGlyph('DreamdiverDog', [["path","M6.5 6.9C6.5 5.1 8.1 4.2 12 4.2C15.9 4.2 17.5 5.1 17.5 6.9V15.2C17.5 18.4 15.2 20.5 12 20.5C8.8 20.5 6.5 18.4 6.5 15.2Z"],["path","M6.5 6.9C3.7 7.9 2.3 10.6 2.8 14.5C3 15.7 4.4 15.9 5.3 15L6.5 13.4M17.5 6.9C20.3 7.9 21.7 10.6 21.2 14.5C21 15.7 19.6 15.9 18.7 15L17.5 13.4M12 15.7V18.2"],["circle",{"cx":9.5,"cy":10.6,"r":0.98,"fill":"currentColor"}],["circle",{"cx":14.5,"cy":10.6,"r":0.98,"fill":"currentColor"}],["circle",{"cx":12,"cy":14.3,"r":1.21,"fill":"currentColor"}]], OPT)
const Droplet = svgGlyph('DreamdiverDroplet', [["path","M12 2.8C8.8 6.9 5.3 10.6 5.3 14.3A6.67 6.67 0 0 0 18.67 14.3C18.7 10.6 15.2 6.9 12 2.8Z"],["path","M9.2 14.8C9.2 16.4 10.3 17.5 11.8 17.8"]], OPT)
const Fish = svgGlyph('DreamdiverFish', [["path","M7.6 12C9.9 7.6 13.8 6 17.8 6.7C19.8 7.2 21.2 9.2 21.7 12C21.2 14.8 19.8 16.8 17.8 17.3C13.8 18 9.9 16.4 7.6 12Z"],["path","M7.6 12L2.8 7.6V16.4Z"],["circle",{"cx":16.8,"cy":11.1,"r":1.03,"fill":"currentColor"}]], OPT)
const Flame = svgGlyph('DreamdiverFlame', [["path","M12.23 2.57C16.4 6.7 19.4 10.4 19.4 14.5A7.36 7.36 0 0 1 4.64 14.53C4.6 11.3 6.5 8.8 8.3 6.9C8.3 8.8 9 9.7 10.2 10.2C10.2 7.2 10.9 4.6 12.2 2.6Z"],["path","M12 20.7C10.2 20.7 9 19.4 9 17.5C9 16.1 10.2 14.8 12 13.4C13.8 14.8 15 16.1 15 17.5C15 19.4 13.8 20.7 12 20.7Z"]], OPT)
const Footprints = svgGlyph('DreamdiverFootprints', [["path","M5.3 12.2C4.2 9 4.4 4.4 6.7 3.5C9 2.6 10.4 6 9.2 12.2Z"],["path","M5.6 15H9C9 16.8 8.3 18 7.2 18C6 18 5.6 16.8 5.6 15Z"],["path","M14.8 15.2C13.6 9 15 5.6 17.3 6.5C19.6 7.4 19.8 12 18.7 15.2Z"],["path","M15 18H18.4C18.4 19.8 18 21 16.8 21C15.7 21 15 19.8 15 18Z"]], OPT)
const Gamepad = svgGlyph('DreamdiverGamepad', [["path","M5.6 5.8H18.4C20.5 5.8 21.9 7.6 21.9 10.2L21.2 15.7C21 17.5 19.6 18.7 18 18.2L14.8 15.5H9.2L6 18.2C4.4 18.7 3 17.5 2.8 15.7L2.1 10.2C2.1 7.6 3.5 5.8 5.6 5.8Z"],["path","M7.6 8.6V12.7M5.6 10.6H9.7"],["circle",{"cx":15,"cy":11.8,"r":1.09,"fill":"currentColor"}],["circle",{"cx":17.8,"cy":9.5,"r":1.09,"fill":"currentColor"}]], OPT)
const Gift = svgGlyph('DreamdiverGift', [["rect",{"x":2.6,"y":8.3,"width":18.9,"height":4.1,"rx":1.15}],["path","M4.2 12.5V18.9C4.2 20 5.1 21 6.3 21H17.8C18.9 21 19.8 20 19.8 18.9V12.5M12 8.3V21"],["path","M12 8.32H7.9A2.64 2.42 0 1 1 10.51 5.91C11.3 6.6 12 8.3 12 8.3ZM12 8.32H16.1A2.64 2.42 0 1 0 13.5 5.91C12.7 6.6 12 8.3 12 8.3Z"]], OPT)
const GraduationCap = svgGlyph('DreamdiverGraduationCap', [["path","M2.1 9.2L12 4.4L21.9 9.2L12 14.1Z"],["path","M6.3 11.3V16.8C8.3 18.7 15.7 18.7 17.8 16.8V11.3M21 9.7V17.5"]], OPT)
const Guitar = svgGlyph('DreamdiverGuitar', [["path","M6.7 11.8C4.2 11.8 2.8 13.8 3.3 16.6C3.7 19.4 6.3 21 8.8 20.5C11.3 20 12.5 18.2 12.2 15.9C13.6 15.2 14.3 13.6 13.4 11.8C12.5 10.2 10.4 9.9 9 11.3Z"],["path","M12.7 11.3L18.2 5.8M16.8 4.4L19.6 2.8L21.2 4.4L19.6 7.2Z"],["circle",{"cx":8.1,"cy":15.9,"r":1.21,"fill":"currentColor"}]], OPT)
const Hammer = svgGlyph('DreamdiverHammer', [["path","M8.3 6.3C12 2.8 15.9 5.6 20.3 10.2L17.1 13.4L13.2 9.5C11.3 7.6 9.9 7.6 8.3 6.3Z"],["path","M11.5 10.2L3.7 18C3 18.7 3 19.6 3.7 20.3C4.4 21 5.3 21 6 20.3L13.8 12.5"]], OPT)
const Headphones = svgGlyph('DreamdiverHeadphones', [["path","M3.26 13.84V12A8.74 8.74 0 0 1 20.74 12V13.8"],["rect",{"x":3,"y":13.6,"width":3.9,"height":6.9,"rx":1.73}],["rect",{"x":17.1,"y":13.6,"width":3.9,"height":6.9,"rx":1.73}]], OPT)
const HeartPulse = svgGlyph('DreamdiverHeartPulse', [["path","M12 20.74C8.3 17.8 2.8 13.8 2.8 8.8A4.83 4.83 0 0 1 12 6.48A4.83 4.83 0 0 1 21.2 8.78C21.2 13.8 15.7 17.8 12 20.7Z"],["path","M4.2 12H7.9L9.7 9.2L12.5 15L14.3 12H19.8"]], OPT)
const Lamp = svgGlyph('DreamdiverLamp', [["path","M6.9 3.3H17.1L20.5 12.7H3.5Z"],["path","M12 12.7V20.7M6.9 20.7H17.1M15.9 12.7V16.1"]], OPT)
const Laptop = svgGlyph('DreamdiverLaptop', [["path","M4.3 15.9V6.6C4.3 5.3 5.3 4.3 6.6 4.3H17.4C18.7 4.3 19.7 5.3 19.7 6.6V15.9"],["path","M2 15.9H22L20.6 19.3C20.4 19.7 19.8 19.9 19.3 19.9H4.7C4.2 19.9 3.6 19.7 3.4 19.3Z"]], OPT)
const Leaf = svgGlyph('DreamdiverLeaf', [["path","M5.6 18.4C4.9 11.3 9.2 4.4 19.8 3.7C19.6 14.1 13.2 19.4 5.6 18.4Z"],["path","M3.3 20.7C6.9 17.1 10.6 13.4 15.2 8.8"]], OPT)
const Library = svgGlyph('DreamdiverLibrary', [["path","M2.1 20.7H21.9"],["rect",{"x":3,"y":3.5,"width":4.4,"height":17.3,"rx":0.92}],["rect",{"x":7.4,"y":6.7,"width":4.4,"height":14,"rx":0.92}],["path","M13.8 5.8L17.8 4.9L21.2 20.7H17.3Z"]], OPT)
const Luggage = svgGlyph('DreamdiverLuggage', [["path","M9.2 6.7V4C9.2 3.1 9.9 2.6 10.7 2.6H13.3C14.1 2.6 14.8 3.1 14.8 4V6.7"],["rect",{"x":5.1,"y":6.7,"width":13.8,"height":13.3,"rx":2.3}],["path","M9.5 10.2V16.6M14.5 10.2V16.6M7.6 20V21.9M16.4 20V21.9"]], OPT)
const Map = svgGlyph('DreamdiverMap', [["path","M2.8 5.6L8.8 3.5L15.2 5.8L21.2 3.7V18.4L15.2 20.5L8.8 18.2L2.8 20.3Z"],["path","M8.8 3.5V18.2M15.2 5.8V20.5"]], OPT)
const Mountain = svgGlyph('DreamdiverMountain', [["path","M2.1 19.8L9.2 5.3L13.6 13.8L16.6 9.5L21.9 19.8Z"],["path","M6.7 10.6L9.2 12.2L11.5 9.9"]], OPT)
const Music = svgGlyph('DreamdiverMusic', [["path","M8.8 17.5V5.3L19.8 3.3V15.2M8.8 9.2L19.8 7.2"],["circle",{"cx":6,"cy":18,"r":2.8}],["circle",{"cx":17.1,"cy":15.7,"r":2.8}]], OPT)
const Notebook = svgGlyph('DreamdiverNotebook', [["rect",{"x":4.9,"y":2.8,"width":15.4,"height":18.4,"rx":2.3}],["path","M2.6 7.4H6.7M2.6 12H6.7M2.6 16.6H6.7M10.2 8.6H16.6M10.2 12.7H16.6M10.2 16.6H14.3"]], OPT)
const Paintbrush = svgGlyph('DreamdiverPaintbrush', [["path","M10.9 11.1L18.7 3.5C19.4 2.8 20.4 3 20.7 3.7C21 4.3 20.7 5 20.2 5.6L12.9 13.4"],["path","M10.9 11.1C7.9 10.9 5.8 12.9 5.8 15.7C5.8 18 4.6 19.6 3.3 20.3C7.2 20.7 11.3 19.8 12.7 16.8C13.4 15.2 13.4 14.1 12.9 13.4Z"]], OPT)
const PalmTree = svgGlyph('DreamdiverPalmTree', [["path","M11.5 20.5C11.3 16.1 11.8 12 13.2 8.3M6.9 20.5H17.1"],["path","M3.5 12.2C5.8 8.8 9.7 6.9 13.2 8.3C16.6 6.3 19.8 7.2 21.4 10.4M3.3 5.8C6.3 4.2 10.2 4.9 13.2 8.3C16.4 9.5 18.7 11.8 19.4 14.8M13.2 8.3C13.4 4.6 15.7 3 18.7 3.3"]], OPT)
const PartyPopper = svgGlyph('DreamdiverPartyPopper', [["path","M8.1 9.5L14.5 15.9L3.7 20.3Z"],["path","M6 14.1L9.9 18M13.8 9.9C15.5 6.7 17.8 5.6 20.5 5.8M16.6 13.6C18.7 12.9 20.3 13.4 21.2 14.8"],["circle",{"cx":12,"cy":4.4,"r":1.09,"fill":"currentColor"}],["circle",{"cx":19.6,"cy":9.7,"r":1.09,"fill":"currentColor"}]], OPT)
const PawPrint = svgGlyph('DreamdiverPawPrint', [["path","M7.6 15.9C8.3 13.4 10.2 12.2 12 12.2C13.8 12.2 15.7 13.4 16.4 15.9C17.3 18.7 15.9 20.7 13.8 20.3C12.7 20 11.3 20 10.2 20.3C8.1 20.7 6.7 18.7 7.6 15.9Z"],["circle",{"cx":4.6,"cy":10.9,"r":1.78}],["circle",{"cx":9,"cy":6.3,"r":1.9}],["circle",{"cx":15,"cy":6.3,"r":1.9}],["circle",{"cx":19.4,"cy":10.9,"r":1.78}]], OPT)
const PenTool = svgGlyph('DreamdiverPenTool', [["path","M3 3L14.1 5.6L17.1 12.5L12.5 17.1L5.6 14.1ZM17.1 12.5L21 16.4L16.4 21L12.5 17.1M3 3L9.5 9.5"],["circle",{"cx":10.6,"cy":10.6,"r":1.32,"fill":"currentColor"}]], OPT)
const PineTree = svgGlyph('DreamdiverPineTree', [["path","M12 2.3L16.8 7.9H14.1L18.9 12.9H15.9L20.3 17.8H3.7L8.1 12.9H5.1L9.9 7.9H7.2Z"],["path","M12 17.8V21.7M8.8 21.7H15.2"]], OPT)
const Pizza = svgGlyph('DreamdiverPizza', [["path","M7.4 3.95A16.33 16.33 0 0 1 20.05 16.6L4.18 19.82Z"],["path","M6.71 7.17A13.11 13.11 0 0 1 16.83 17.29"],["circle",{"cx":9.5,"cy":12.5,"r":1.09,"fill":"currentColor"}],["circle",{"cx":12.9,"cy":15.5,"r":1.09,"fill":"currentColor"}]], OPT)
const Plane = svgGlyph('DreamdiverPlane', [["path","M12 2.6V20M12 7.6L21.7 13.8V15.9L12 12.9L2.3 15.9V13.8ZM8.1 20.7L12 18.7L15.9 20.7"]], OPT)
const Puzzle = svgGlyph('DreamdiverPuzzle', [["path","M5.79 7.4H8.7A2.3 2.3 0 1 1 11.89 7.4H14.8C15.9 7.4 16.8 8.3 16.8 9.5V12.2A2.3 2.3 0 1 1 16.83 15.45V18.2C16.8 19.4 15.9 20.3 14.8 20.3H5.8C4.6 20.3 3.7 19.4 3.7 18.2V15.5A2.18 2.18 0 1 0 3.72 12.23V9.5C3.7 8.3 4.6 7.4 5.8 7.4Z"]], OPT)
const Rocket = svgGlyph('DreamdiverRocket', [["path","M21 3C16.8 3 12.7 4.9 9.2 8.3L6.7 10.9L13.2 17.3L15.7 14.8C19.1 11.3 21 7.2 21 3Z"],["path","M8.1 9.5H4.2L2.3 11.5L6.7 12.7M14.5 15.9V19.8L12.5 21.7L11.3 17.3M7.6 16.4L4.2 19.8"],["circle",{"cx":14.5,"cy":9.5,"r":1.26,"fill":"currentColor"}]], OPT)
const Scissors = svgGlyph('DreamdiverScissors', [["circle",{"cx":6.3,"cy":6.7,"r":3}],["circle",{"cx":6.3,"cy":17.3,"r":3}],["path","M8.8 8.6L21 17.3M8.8 15.5L21 6.7"],["circle",{"cx":13.6,"cy":12,"r":0.98,"fill":"currentColor"}]], OPT)
const Ship = svgGlyph('DreamdiverShip', [["path","M5.1 11.8V7.6C5.1 6.7 5.8 6 6.7 6H17.3C18.2 6 18.9 6.7 18.9 7.6V11.8M9 6V3.3H13.8V6"],["path","M2.6 11.8H21.4L18.9 17.3H5.1Z"],["path","M2.1 20.7C4.2 19.6 6 19.6 8.1 20.7C10.2 21.9 12 19.6 14.1 20.7C16.1 21.9 18 19.6 21.9 20.7"]], OPT)
const Shirt = svgGlyph('DreamdiverShirt', [["path","M8.6 4C10.6 6.5 13.4 6.5 15.5 4L21 6.7L19.4 11.5L17.1 10.6V18.9C17.1 19.9 16.3 20.7 15.2 20.7H8.8C7.7 20.7 6.9 19.9 6.9 18.9V10.6L4.6 11.5L3 6.7Z"]], OPT)
const ShoppingBag = svgGlyph('DreamdiverShoppingBag', [["path","M4.4 8.1H19.6L20.7 18.7C20.9 19.8 19.9 20.7 18.8 20.7H5.2C4.1 20.7 3.1 19.8 3.3 18.7Z"],["path","M8.32 8.09V6A3.68 3.68 0 0 1 15.68 6.02V8.1"]], OPT)
const Smile = svgGlyph('DreamdiverSmile', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M8.1 14.5C9.2 16.4 14.8 16.4 15.9 14.5"],["circle",{"cx":8.8,"cy":9.7,"r":1.09,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":9.7,"r":1.09,"fill":"currentColor"}]], OPT)
const Snowflake = svgGlyph('DreamdiverSnowflake', [["path","M12 2.6V21.4M3.7 7.3L20.3 16.7M20.3 7.3L3.7 16.7M9.5 4.6L12 6.7L14.5 4.6M9.5 19.4L12 17.3L14.5 19.4M17.5 6L16.8 9L19.8 10.2M19.8 13.8L16.8 15L17.5 18M6.5 6L7.2 9L4.2 10.2M4.2 13.8L7.2 15L6.5 18"]], OPT)
const Sofa = svgGlyph('DreamdiverSofa', [["path","M4.9 11.3V6.9C4.9 5.6 6 4.4 7.4 4.4H16.6C18 4.4 19.1 5.6 19.1 6.9V11.3M12 4.4V14.1"],["path","M2.3 12.7C2.3 11.5 3.3 10.6 4.4 10.6C5.6 10.6 6.3 11.5 6.3 12.7V14.1H17.8V12.7C17.8 11.5 18.4 10.6 19.6 10.6C20.7 10.6 21.7 11.5 21.7 12.7V18.2H2.3ZM4.9 18.2V20.7M19.1 18.2V20.7"]], OPT)
const Sprout = svgGlyph('DreamdiverSprout', [["path","M5.8 20.7H18.2M12 20.7V11.1"],["path","M12 14.5C8.1 14.5 5.1 12.2 4.9 8.3C8.6 8.1 11.3 10.2 12 14.5Z"],["path","M12 11.3C12.7 6.7 15.5 4 19.8 3.7C19.6 8.1 16.6 11.1 12 11.3Z"]], OPT)
const Stethoscope = svgGlyph('DreamdiverStethoscope', [["path","M4.41 3.03H2.8V8.3A4.37 4.37 0 0 0 11.54 8.32V3H9.9M7.17 12.69V15.9A5.06 5.06 0 0 0 17.29 15.91V12.5"],["circle",{"cx":17.3,"cy":10.2,"r":2.3}],["circle",{"cx":17.3,"cy":10.2,"r":0.92,"fill":"currentColor"}]], OPT)
const Tent = svgGlyph('DreamdiverTent', [["path","M2.1 20.3H21.9M3.7 20.3L12 4.4L20.3 20.3M10.2 2.3L12 4.4L13.8 2.3M9 20.3L12 13.8L15 20.3"]], OPT)
const Train = svgGlyph('DreamdiverTrain', [["rect",{"x":5.3,"y":3,"width":13.3,"height":15.2,"rx":2.5}],["path","M5.3 11.1H18.7M8.6 18.2L5.6 21.7M15.5 18.2L18.4 21.7"],["circle",{"cx":8.8,"cy":14.8,"r":1.09,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":14.8,"r":1.09,"fill":"currentColor"}]], OPT)
const Tv = svgGlyph('DreamdiverTv', [["rect",{"x":2.6,"y":7.2,"width":18.9,"height":12.2,"rx":2.3}],["path","M7.9 3.3L12 7.2L16.1 3.3M7.2 19.4L5.8 21.4M16.8 19.4L18.2 21.4"]], OPT)
const Waves = svgGlyph('DreamdiverWaves', [["path","M2.3 6.7C4.4 4.9 6.5 4.9 8.6 6.7C10.6 8.6 12.7 8.6 14.8 6.7C16.8 4.9 18.9 4.9 21.7 6.7M2.3 12.5C4.4 10.6 6.5 10.6 8.6 12.5C10.6 14.3 12.7 14.3 14.8 12.5C16.8 10.6 18.9 10.6 21.7 12.5M2.3 18.2C4.4 16.4 6.5 16.4 8.6 18.2C10.6 20 12.7 20 14.8 18.2C16.8 16.4 18.9 16.4 21.7 18.2"]], OPT)
const Wine = svgGlyph('DreamdiverWine', [["path","M6.94 3.03H17.1V8.3A5.06 5.06 0 0 1 6.94 8.32ZM7.17 8.32H16.8M12 13.38V20.7M7.63 20.74H16.4"]], OPT)
const Wrench = svgGlyph('DreamdiverWrench', [["path","M17.29 3.26A4.83 4.83 0 0 0 11.77 9.47L3.95 17.29A1.95 1.95 0 0 0 6.71 20.05L14.53 12.23A4.83 4.83 0 0 0 20.74 6.71L17.29 10.16L13.84 6.71Z"]], OPT)

const Bread = svgGlyph('DreamdiverBread', [["path","M6.3 20.5H17.8C18.9 20.5 19.8 19.6 19.8 18.4V11.5C21.2 10.6 21.7 9.5 21.7 8.1C21.7 5.1 17.5 3.3 12 3.3S2.3 5.1 2.3 8.1C2.3 9.5 2.8 10.6 4.2 11.5V18.4C4.2 19.6 5.1 20.5 6.3 20.5Z"],["path","M8.3 10.6L11.1 7.9M12.9 11.8L15.7 9"]], OPT)
const Grains = svgGlyph('DreamdiverGrains', [["path","M12 21.7V18M12 18C7.9 18 6 15.7 5.6 12.2C7.2 12.2 8.8 12.9 9.7 13.6C7.6 12 6.5 9.7 6.7 6.7C8.3 6.9 9.7 7.9 10.4 8.8C9.9 5.6 10.6 3.5 12 2.1C13.4 3.5 14.1 5.6 13.6 8.8C14.3 7.9 15.7 6.9 17.3 6.7C17.5 9.7 16.4 12 14.3 13.6C15.2 12.9 16.8 12.2 18.4 12.2C18 15.7 16.1 18 12 18Z"],["path","M10.2 8.6L12 10.6L13.8 8.6M9.5 13.4L12 15.5L14.5 13.4"]], OPT)
const Cheese = svgGlyph('DreamdiverCheese', [["path","M3 11.8L13.8 4.4C18 4.4 21 7.2 21 11.3V17.8C21 18.9 20 19.8 18.9 19.8H5.1C4 19.8 3 18.9 3 17.8Z"],["path","M3 11.8H21"],["circle",{"cx":9.2,"cy":15.8,"r":1.67}],["circle",{"cx":15.9,"cy":15.8,"r":1.03,"fill":"currentColor"}]], OPT)
const Egg = svgGlyph('DreamdiverEgg', [["path","M19.8 14.5C19.8 18.7 16.6 21.4 12 21.4S4.2 18.7 4.2 14.5C4.2 10.4 7.9 2.6 12 2.6S19.8 10.4 19.8 14.5Z"],["path","M8.6 13.6C8.6 15.9 9.7 17.5 11.3 18"]], OPT)
const Energy = svgGlyph('DreamdiverEnergy', [["path","M13.8 2.8L4.6 13.2H11.1L10.2 21.2L19.4 10.9H12.9Z"]], OPT)
const Dna = svgGlyph('DreamdiverDna', [["path","M5.8 2.6C5.8 7.9 8.1 9.7 12 12S18.2 16.1 18.2 21.4M18.2 2.6C18.2 7.9 15.9 9.7 12 12S5.8 16.1 5.8 21.4M6.7 6.3H17.3M6.7 17.8H17.3"]], OPT)
const Science = svgGlyph('DreamdiverScience', [["path","M7.9 2.8H16.1M9.5 2.8V9.7L3.7 18.2C3 19.4 3.7 21 5.1 21H18.9C20.3 21 21 19.4 20.3 18.2L14.5 9.7V2.8M6 15.2H18"]], OPT)
const Run = svgGlyph('DreamdiverRun', [["circle",{"cx":15.9,"cy":4.6,"r":2.3}],["path","M3.5 11.5L8.1 8.1L12.9 9.2L17.1 12.2L20.7 11.8M12.9 9.2L10.4 14.3L15.7 17.1L17.1 21.4M10.4 14.3L6.9 19.4L3 20.7"]], OPT)
const Male = svgGlyph('DreamdiverMale', [["circle",{"cx":8.8,"cy":15.2,"r":5.5}],["path","M12.7 11.3L20.5 3.5M14.8 3.5H20.5V9.2"]], OPT)
const Female = svgGlyph('DreamdiverFemale', [["circle",{"cx":12,"cy":8.3,"r":5.5}],["path","M12 13.8V21.4M8.3 18.2H15.7"]], OPT)
const Nonbinary = svgGlyph('DreamdiverNonbinary', [["circle",{"cx":12,"cy":15.9,"r":5.3}],["path","M12 10.6V2.3M8.8 3.5L15.2 7.2M8.8 7.2L15.2 3.5"]], OPT)
const Keyboard = svgGlyph('DreamdiverKeyboard', [["rect",{"x":2.3,"y":5.6,"width":19.3,"height":12.9,"rx":2.3}],["path","M6.9 10.2H8.1M11.4 10.2H12.6M15.9 10.2H17.1M7.4 14.5H16.6"]], OPT)
const Barcode = svgGlyph('DreamdiverBarcode', [["path","M2.3 7.9V5.3C2.3 4.3 3.1 3.5 4.2 3.5H6.5M17.5 3.5H19.8C20.9 3.5 21.7 4.3 21.7 5.3V7.9M21.7 16.1V18.7C21.7 19.7 20.9 20.5 19.8 20.5H17.5M6.5 20.5H4.2C3.1 20.5 2.3 19.7 2.3 18.7V16.1"],["path","M7.2 7.9V16.1M12 7.9V16.1M16.8 7.9V16.1"]], OPT)
const Sort = svgGlyph('DreamdiverSort', [["path","M2.8 5.6H12.9M2.8 10.2H10.4M2.8 14.8H7.9M17.1 5.6V19.4M13.4 15.7L17.1 19.4L20.7 15.7"]], OPT)
const Temperature = svgGlyph('DreamdiverTemperature', [["path","M9.24 13.38V5.3A2.76 2.76 0 0 1 14.76 5.33V13.4A4.48 4.48 0 1 1 9.24 13.38Z"],["path","M12 9.7V17.3"],["circle",{"cx":12,"cy":17.5,"r":1.32,"fill":"currentColor"}]], OPT)
const Ban = svgGlyph('DreamdiverBan', [["circle",{"cx":12,"cy":12,"r":9.2}],["path","M5.6 5.6L18.4 18.4"]], OPT)
const Volume = svgGlyph('DreamdiverVolume', [["path","M4.2 8.8H6.9L12.2 4.4V19.6L6.9 15.2H4.2C3.3 15.2 2.6 14.5 2.6 13.6V10.4C2.6 9.5 3.3 8.8 4.2 8.8Z"],["path","M15.45 8.78A4.6 4.6 0 0 1 15.45 15.22M18.44 6.02A8.28 8.28 0 0 1 18.44 17.98"]], OPT)
const Mute = svgGlyph('DreamdiverMute', [["path","M4.2 8.8H6.9L12.2 4.4V19.6L6.9 15.2H4.2C3.3 15.2 2.6 14.5 2.6 13.6V10.4C2.6 9.5 3.3 8.8 4.2 8.8Z"],["path","M15.9 9.2L21.2 14.5M21.2 9.2L15.9 14.5"]], OPT)
const Candlestick = svgGlyph('DreamdiverCandlestick', [["path","M3.3 3.3V20.5H21"],["rect",{"x":7.6,"y":9.9,"width":4.4,"height":6,"rx":1.26}],["path","M9.8 6.5V9.9M9.8 15.9V18.2"],["rect",{"x":15.7,"y":5.8,"width":4.4,"height":6.2,"rx":1.26}],["path","M17.9 3.3V5.8M17.9 12V15.9"]], OPT)
const Cpu = svgGlyph('DreamdiverCpu', [["rect",{"x":5.8,"y":5.8,"width":12.4,"height":12.4,"rx":2.3}],["circle",{"cx":12,"cy":12,"r":1.78,"fill":"currentColor"}],["path","M9.2 2.6V5.8M14.8 2.6V5.8M9.2 18.2V21.4M14.8 18.2V21.4M2.6 9.2H5.8M2.6 14.8H5.8M18.2 9.2H21.4M18.2 14.8H21.4"]], OPT)
const Queue = svgGlyph('DreamdiverQueue', [["rect",{"x":2,"y":3.2,"width":3.6,"height":6.7,"rx":1.35}],["rect",{"x":10.2,"y":3.2,"width":3.6,"height":6.7,"rx":1.35}],["rect",{"x":18.4,"y":3.2,"width":3.6,"height":6.7,"rx":1.35}],["path","M2.8 17.4H20.8M17.6 14.5L20.8 17.4L17.6 20.3"]], OPT)
const Feature = svgGlyph('DreamdiverFeature', [["rect",{"x":2.5,"y":6.7,"width":5.5,"height":5.5,"rx":1.5}],["rect",{"x":2.5,"y":16.4,"width":5.5,"height":5.5,"rx":1.5}],["rect",{"x":12.1,"y":16.4,"width":5.5,"height":5.5,"rx":1.5}],["rect",{"x":16,"y":2.3,"width":5.5,"height":5.5,"rx":1.5}]], OPT)

const ICONS: Readonly<Record<IconName, Glyph>> = {
  all: All,
  tag: Tag,
  labels: Labels,
  more: More,
  notifications: Notifications,
  settings: Settings,
  account: Account,
  appearance: Appearance,
  colors: Colors,
  layout: Layout,
  font: Font,
  animations: Animations,
  dateTime: DateTime,
  ai: Ai,
  importExport: ImportExport,
  data: Data,
  service: Service,
  rename: Rename,
  changeIcon: ChangeIcon,
  move: Move,
  moveUp: MoveUp,
  moveDown: MoveDown,
  moveLeft: MoveLeft,
  moveRight: MoveRight,
  delete: Delete,
  newFolder: NewFolder,
  folder: Folder,
  folderOpen: FolderOpen,
  file: File,
  profile: Profile,
  structure: Structure,
  signOut: SignOut,
  now: Now,
  focus: Focus,
  column: Column,
  date: Date,
  filter: Filter,
  clearFilter: ClearFilter,
  threads: Threads,
  sidebarClose: SidebarClose,
  sidebarOpen: SidebarOpen,
  print: Print,
  download: Download,
  upload: Upload,
  underline: Underline,
  listOrdered: ListOrdered,
  quote: Quote,
  undo: Undo,
  redo: Redo,
  inbox: Inbox,
  mail: Mail,
  check: Check,
  minus: Minus,
  tasks: Tasks,
  clock: Clock,
  waiting: Waiting,
  history: History,
  send: Send,
  archive: Archive,
  contacts: Contacts,
  mic: Mic,
  search: Search,
  plus: Plus,
  chevron: Chevron,
  chevronDown: ChevronDown,
  back: Back,
  pin: Pin,
  attach: Attach,
  refresh: Refresh,
  reply: Reply,
  replyAll: ReplyAll,
  forward: Forward,
  close: Close,
  windowMinimize: WindowMinimize,
  windowMaximize: WindowMaximize,
  windowRestore: WindowRestore,
  moon: Moon,
  sun: Sun,
  link: Link,
  bold: Bold,
  italic: Italic,
  bulletList: BulletList,
  info: Info,
  copy: Copy,
  pause: Pause,
  play: Play,
  stop: Stop,
  video: Video,
  alert: Alert,
  error: Error,
  code: Code,
  branch: Branch,
  package: Package,
  layers: Layers,
  graph: Graph,
  gateway: Gateway,
  device: Device,
  key: Key,
  globe: Globe,
  external: External,
  terminal: Terminal,
  split: Split,
  sliders: Sliders,
  thumbUp: ThumbUp,
  thumbDown: ThumbDown,
  'rotate-left': RotateLeft,
  'rotate-right': RotateRight,
  weight: Weight,
  workout: Workout,
  supplement: Supplement,
  tip: Tip,
  trophy: Trophy,
  cutlery: Cutlery,
  home: Home,
  journal: Journal,
  stats: Stats,
  trend: Trend,
  cart: Cart,
  share: Share,
  camera: Camera,
  image: Image,
  crop: Crop,
  favorite: Favorite,
  love: Love,
  target: Target,
  addDate: AddDate,
  addUser: AddUser,
  lock: Lock,
  location: Location,
  payment: Payment,
  security: Security,
  show: Show,
  hide: Hide,
  offline: Offline,
  skip: Skip,
  swap: Swap,
  bug: Bug,
  help: Help,
  meal: Meal,
  bed: Bed,
  receipt: Receipt,
  wallet: Wallet,
  coins: Coins,
  piggyBank: PiggyBank,
  calculator: Calculator,
  crown: Crown,
  lightbulb: Lightbulb,
  save: Save,
  door: Door,
  bank: Bank,
  phone: Phone,
  delivery: Delivery,
  feed: Feed,
  percent: Percent,
  signIn: SignIn,
  zoomIn: ZoomIn,
  zoomOut: ZoomOut,
  trendUp: TrendUp,
  trendDown: TrendDown,
  verifiedUser: VerifiedUser,
  timeline: Timeline,
  flag: Flag,
  comment: Comment,
  calendarDays: CalendarDays,
  sunrise: Sunrise,
  calendarRange: CalendarRange,
  alarm: Alarm,
  snooze: Snooze,
  checkCircle: CheckCircle,
  stickyNote: StickyNote,
  timer: Timer,
  listPlus: ListPlus,
  repeat: Repeat,
  chevronUp: ChevronUp,
  clipboardList: ClipboardList,
  sofa: Sofa,
  bath: Bath,
  lamp: Lamp,
  baby: Baby,
  pawPrint: PawPrint,
  cat: Cat,
  dog: Dog,
  briefcase: Briefcase,
  building: Building,
  graduationCap: GraduationCap,
  library: Library,
  notebook: Notebook,
  laptop: Laptop,
  fileText: FileText,
  rocket: Rocket,
  plane: Plane,
  map: Map,
  compass: Compass,
  tent: Tent,
  luggage: Luggage,
  train: Train,
  ship: Ship,
  car: Car,
  bike: Bike,
  mountain: Mountain,
  palmTree: PalmTree,
  heartPulse: HeartPulse,
  stethoscope: Stethoscope,
  apple: Apple,
  activity: Activity,
  footprints: Footprints,
  waves: Waves,
  smile: Smile,
  banknote: Banknote,
  shoppingBag: ShoppingBag,
  gift: Gift,
  coffee: Coffee,
  cookingPot: CookingPot,
  pizza: Pizza,
  wine: Wine,
  beer: Beer,
  cake: Cake,
  carrot: Carrot,
  sprout: Sprout,
  leaf: Leaf,
  pineTree: PineTree,
  snowflake: Snowflake,
  flame: Flame,
  droplet: Droplet,
  bird: Bird,
  fish: Fish,
  music: Music,
  gamepad: Gamepad,
  penTool: PenTool,
  headphones: Headphones,
  guitar: Guitar,
  tv: Tv,
  partyPopper: PartyPopper,
  puzzle: Puzzle,
  hammer: Hammer,
  wrench: Wrench,
  paintbrush: Paintbrush,
  shirt: Shirt,
  scissors: Scissors,
  bread: Bread,
  grains: Grains,
  cheese: Cheese,
  egg: Egg,
  energy: Energy,
  dna: Dna,
  science: Science,
  run: Run,
  male: Male,
  female: Female,
  nonbinary: Nonbinary,
  keyboard: Keyboard,
  barcode: Barcode,
  sort: Sort,
  temperature: Temperature,
  ban: Ban,
  volume: Volume,
  mute: Mute,
  candlestick: Candlestick,
  cpu: Cpu,
  queue: Queue,
  feature: Feature,
}

const CHROME: Readonly<Record<ChromeGlyphName, Glyph>> = {
  arrowDown: MoveDown,
  arrowRight: MoveRight,
  arrowUp: MoveUp,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: Back,
  chevronRight: Chevron,
  chevronUp: ChevronUp,
  circle: Circle,
  emphasizedCheck: EmphasizedCheck,
  fileText: FileText,
  gripVertical: GripVertical,
  link: Link,
  mail: Mail,
  maximize: Maximize,
  refresh: Refresh,
  search: Search,
  textAlignLeft: TextAlignLeft,
}

/**
 * Built-in default icon pack (`Dreamdiver`), original Sigrid quiet editorial & poetic focus artwork
 * (1.35px butt-cap rounded-join strokes with crisp focal dots). Exported from `@acaprino/sigrid` (no `IconProvider`
 * needed) and re-exported from `@acaprino/sigrid/icons-dreamdiver`.
 */
export const DREAMDIVER_ICONS: IconPack = {
  id: 'dreamdiver',
  label: 'Dreamdiver',
  icons: ICONS,
  chrome: CHROME,
}
