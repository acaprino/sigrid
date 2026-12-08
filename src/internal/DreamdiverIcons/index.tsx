// Sigrid original quiet editorial & poetic focus icon pack (1.35px butt-cap rounded-join strokes with crisp unbloated focal dots).
// Original Sigrid artwork (261 semantic meanings + 18 internal chrome glyphs, zero runtime dependencies).
// Imported only through `@acaprino/sigrid/icons-dreamdiver` so apps staying on `NEOTOKYO_ICONS` pay zero bundle cost.
import { svgGlyph, type Glyph } from '../glyph'
import type { ChromeGlyphName, IconPack } from '../icon-pack'
import type { IconName } from '../../icons'

const OPT = { stroke: 1.35, cap: 'butt', solidFillNoStroke: true } as const
const EMP = { weight: 'emphasis', cap: 'butt', solidFillNoStroke: true } as const

const Account = svgGlyph('DreamdiverAccount', [["circle",{"cx":12,"cy":7.4,"r":3.2}],["path","M5.4 19.6V17.4C5.4 14.6 8 13.4 12 13.4C16 13.4 18.6 14.6 18.6 17.4V19.6"]], OPT)
const AddDate = svgGlyph('DreamdiverAddDate', [["rect",{"x":4,"y":5.6,"width":16,"height":14,"rx":2}],["path","M4 9.8H20M8.2 3.8V7.2M15.8 3.8V7.2M12 12.2V17.4M9.4 14.8H14.6"]], OPT)
const AddUser = svgGlyph('DreamdiverAddUser', [["circle",{"cx":9.8,"cy":7.4,"r":3.1}],["path","M4.2 19.6V17.4C4.2 14.8 6.4 13.4 9.8 13.4C13.2 13.4 15.4 14.8 15.4 17.4V19.6"],["path","M18.2 9.2V14.8M15.4 12H21"]], OPT)
const Ai = svgGlyph('DreamdiverAi', [["path","M11.3 4.4C11.7 9.8 13.7 11.8 19.1 12.2C13.7 12.6 11.7 14.6 11.3 20C10.9 14.6 8.9 12.6 3.5 12.2C8.9 11.8 10.9 9.8 11.3 4.4Z"],["circle",{"cx":18.2,"cy":5.8,"r":1.05,"fill":"currentColor"}]], OPT)
const Alert = svgGlyph('DreamdiverAlert', [["path","M10.8 4.8C11.3 3.8 12.7 3.8 13.2 4.8L19.9 17.2C20.4 18.2 19.7 19.4 18.6 19.4H5.4C4.3 19.4 3.6 18.2 4.1 17.2Z"],["path","M12 9.2V13.8"],["circle",{"cx":12,"cy":16.5,"r":0.95,"fill":"currentColor"}]], OPT)
const All = svgGlyph('DreamdiverAll', [["path","M4.2 6.6H6.2M4.2 12H6.2M4.2 17.4H6.2M9.2 6.6H19.8M9.2 12H17.2M9.2 17.4H14.6"]], OPT)
const Animations = svgGlyph('DreamdiverAnimations', [["rect",{"x":3.8,"y":5,"width":16.4,"height":14,"rx":2}],["path","M7.6 5V19M16.4 5V19M3.8 12H7.6M16.4 12H20.2"],["path","M10.4 9.6L14.6 12L10.4 14.4Z"]], OPT)
const Appearance = svgGlyph('DreamdiverAppearance', [["rect",{"x":4.2,"y":4.6,"width":12.4,"height":5,"rx":1.8}],["path","M16.6 7.1H18.2C19.2 7.1 19.8 7.8 19.8 8.8V10.6C19.8 11.5 19.2 12.1 18.3 12.3L12 13.6V16"],["rect",{"x":10.2,"y":16,"width":3.6,"height":3.8,"rx":1.2}]], OPT)
const Archive = svgGlyph('DreamdiverArchive', [["rect",{"x":3.8,"y":4.8,"width":16.4,"height":3.8,"rx":1.4}],["path","M5.2 8.6V17.4C5.2 18.5 6.1 19.4 7.2 19.4H16.8C17.9 19.4 18.8 18.5 18.8 17.4V8.6M9.6 12.4H14.4"]], OPT)
const Attach = svgGlyph('DreamdiverAttach', [["path","M17.4 8.2V15.2A5.2 5.2 0 0 1 7 15.2V7.8A3.5 3.5 0 0 1 14 7.8V14.8A1.9 1.9 0 0 1 10.2 14.8V8.6"]], OPT)
const Back = svgGlyph('DreamdiverBack', [["path","M15 6L9 12L15 18"]], OPT)
const Bank = svgGlyph('DreamdiverBank', [["path","M3.8 9.6L12 4.4L20.2 9.6Z"],["path","M6.6 9.6V17M12 9.6V17M17.4 9.6V17M4.2 17H19.8M3.4 19.6H20.6"]], OPT)
const Bed = svgGlyph('DreamdiverBed', [["path","M3.8 6.4V19.2M3.8 14.8H20.2V19.2M20.2 14.8V11.8C20.2 10.4 19.1 9.4 17.7 9.4H10.6V14.8"],["path","M5.8 14.8V12.4A2.1 2.1 0 0 1 10 12.4V14.8"]], OPT)
const Bold = svgGlyph('DreamdiverBold', [["path","M6.8 4.6H13A3.6 3.6 0 0 1 13 11.8H6.8Z"],["path","M6.8 11.8H14A3.8 3.8 0 0 1 14 19.4H6.8Z"]], OPT)
const Branch = svgGlyph('DreamdiverBranch', [["circle",{"cx":7.2,"cy":6.4,"r":2.2}],["circle",{"cx":16.8,"cy":6.4,"r":2.2}],["circle",{"cx":7.2,"cy":17.6,"r":2.2}],["path","M7.2 8.6V15.4M16.8 8.6V10.6C16.8 12.6 15.4 13.6 13.4 13.6H7.2"]], OPT)
const Bug = svgGlyph('DreamdiverBug', [["path","M8.2 9.4H15.8V14.4A3.8 3.8 0 0 1 8.2 14.4Z"],["path","M9.6 9.4V7.6A2.4 2.4 0 0 1 14.4 7.6V9.4"],["path","M8.2 11.6H4.8M8.2 14.8H4.8M15.8 11.6H19.2M15.8 14.8H19.2M10 5.6L8.2 3.8M14 5.6L15.8 3.8"]], OPT)
const BulletList = svgGlyph('DreamdiverBulletList', [["circle",{"cx":5.2,"cy":6.6,"r":1.05,"fill":"currentColor"}],["circle",{"cx":5.2,"cy":12,"r":1.05,"fill":"currentColor"}],["circle",{"cx":5.2,"cy":17.4,"r":1.05,"fill":"currentColor"}],["path","M9.2 6.6H19.8M9.2 12H19.8M9.2 17.4H19.8"]], OPT)
const Calculator = svgGlyph('DreamdiverCalculator', [["rect",{"x":5.6,"y":3.8,"width":12.8,"height":16.4,"rx":2}],["rect",{"x":8.2,"y":6.4,"width":7.6,"height":3.2,"rx":0.8}],["circle",{"cx":9.2,"cy":13,"r":0.95,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":13,"r":0.95,"fill":"currentColor"}],["circle",{"cx":9.2,"cy":16.6,"r":0.95,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":16.6,"r":0.95,"fill":"currentColor"}]], OPT)
const Camera = svgGlyph('DreamdiverCamera', [["path","M5.6 7.4H8.4L9.8 5H14.2L15.6 7.4H18.4C19.5 7.4 20.4 8.3 20.4 9.4V17.4C20.4 18.5 19.5 19.4 18.4 19.4H5.6C4.5 19.4 3.6 18.5 3.6 17.4V9.4C3.6 8.3 4.5 7.4 5.6 7.4Z"],["circle",{"cx":12,"cy":13.2,"r":3.3}],["circle",{"cx":12,"cy":13.2,"r":0.95,"fill":"currentColor"}]], OPT)
const Cart = svgGlyph('DreamdiverCart', [["path","M3.4 4.8H6.2L8.4 14.6H18.2L20.4 7.8H7.2"],["circle",{"cx":9.8,"cy":18.4,"r":1.4}],["circle",{"cx":17,"cy":18.4,"r":1.4}]], OPT)
const ChangeIcon = svgGlyph('DreamdiverChangeIcon', [["path","M12 4.2L15.8 10.6H8.2Z"],["rect",{"x":4.4,"y":13.8,"width":6,"height":6,"rx":1.4}],["circle",{"cx":16.6,"cy":16.8,"r":3}]], OPT)
const Check = svgGlyph('DreamdiverCheck', [["path","M4.8 12.4L9.4 17L19.2 7.2"]], OPT)
const Chevron = svgGlyph('DreamdiverChevron', [["path","M9 6L15 12L9 18"]], OPT)
const ChevronDown = svgGlyph('DreamdiverChevronDown', [["path","M6 9L12 15L18 9"]], OPT)
const ChevronUp = svgGlyph('DreamdiverChevronUp', [["path","M6 15L12 9L18 15"]], OPT)
const Circle = svgGlyph('DreamdiverCircle', [["circle",{"cx":12,"cy":12,"r":8}]], OPT)
const ClearFilter = svgGlyph('DreamdiverClearFilter', [["path","M13.8 5.2H4.2L10 12.2V19.6L14 18.2V12.2L16.2 9.6"],["path","M16.6 4.4L20 7.8M20 4.4L16.6 7.8"]], OPT)
const Clock = svgGlyph('DreamdiverClock', [["circle",{"cx":12,"cy":12,"r":7.8}],["path","M12 7.2V12L15.4 14"],["circle",{"cx":12,"cy":12,"r":1.1,"fill":"currentColor"}]], OPT)
const Close = svgGlyph('DreamdiverClose', [["path","M6 6L18 18M18 6L6 18"]], OPT)
const Code = svgGlyph('DreamdiverCode', [["path","M8.2 8L4.2 12L8.2 16M15.8 8L19.8 12L15.8 16M13.6 5.8L10.4 18.2"]], OPT)
const Coins = svgGlyph('DreamdiverCoins', [["circle",{"cx":9.4,"cy":10.4,"r":5.2}],["path","M14.2 8.4A5.2 5.2 0 1 1 9.8 15.6"],["circle",{"cx":9.4,"cy":10.4,"r":1,"fill":"currentColor"}]], OPT)
const Colors = svgGlyph('DreamdiverColors', [["rect",{"x":4.2,"y":4.2,"width":5.8,"height":15.6,"rx":1.8}],["circle",{"cx":7.1,"cy":16.8,"r":0.95,"fill":"currentColor"}],["path","M10 6.8L14.6 5.1C15.6 4.7 16.7 5.2 17.3 6L18.2 7.2C18.8 8 18.6 9.1 17.8 9.8L10 17.2"],["path","M14 13.6L18.2 14.1C19.2 14.3 19.8 15.1 19.8 16V18C19.8 19 19 19.8 18 19.8H7.2"]], OPT)
const Column = svgGlyph('DreamdiverColumn', [["rect",{"x":3.8,"y":4.6,"width":6.6,"height":14.8,"rx":1.8}],["path","M3.8 8.4H10.4"],["rect",{"x":13.6,"y":4.6,"width":6.6,"height":14.8,"rx":1.8}],["path","M13.6 8.4H20.2"]], OPT)
const Comment = svgGlyph('DreamdiverComment', [["path","M5.8 4.8H18.2C19.4 4.8 20.2 5.6 20.2 6.8V13.8C20.2 15 19.4 15.8 18.2 15.8H10L5.6 19.2V15.8C4.6 15.7 3.8 14.9 3.8 13.8V6.8C3.8 5.6 4.6 4.8 5.8 4.8Z"],["path","M8.2 9.4H15.8M8.2 12.2H13"]], OPT)
const Contacts = svgGlyph('DreamdiverContacts', [["circle",{"cx":9.8,"cy":7.4,"r":3.1}],["path","M4.2 19.6V17.4C4.2 14.8 6.4 13.4 9.8 13.4C13.2 13.4 15.4 14.8 15.4 17.4V19.6"],["path","M15.8 5A2.7 2.7 0 1 1 15.8 10.2M16.6 13.8C18.8 14.1 20.2 15.4 20.2 17.4V19.6"]], OPT)
const Copy = svgGlyph('DreamdiverCopy', [["path","M8.4 7.8V5.8C8.4 4.8 9.2 4 10.2 4H17.8C18.8 4 19.6 4.8 19.6 5.8V14.2C19.6 15.2 18.8 16 17.8 16H15.4"],["rect",{"x":4.4,"y":7.8,"width":11,"height":12.2,"rx":1.8}],["path","M7.6 12.4H12.2M7.6 15.6H11.2"]], OPT)
const Crop = svgGlyph('DreamdiverCrop', [["path","M7 3.8V15.4C7 16.4 7.8 17.2 8.8 17.2H20.2M3.8 7H15.2C16.2 7 17 7.8 17 8.8V20.2"]], OPT)
const Crown = svgGlyph('DreamdiverCrown', [["path","M4.4 16.2L5.4 8.2L9.4 11.4L12 6.2L14.6 11.4L18.6 8.2L19.6 16.2C19.6 17.2 18.8 17.8 17.8 17.8H6.2C5.2 17.8 4.4 17.2 4.4 16.2Z"],["path","M5.8 19.8H18.2"],["circle",{"cx":12,"cy":13.6,"r":0.9,"fill":"currentColor"}]], OPT)
const Cutlery = svgGlyph('DreamdiverCutlery', [["path","M5.6 4.2V8.8A2.2 2.2 0 0 0 10 8.8V4.2M7.8 4.2V19.8"],["path","M17.4 19.8V4.4C15.2 5.4 14.4 8.2 14.4 11.6C14.4 12.6 15.1 13.2 16 13.2H17.4"]], OPT)
const Data = svgGlyph('DreamdiverData', [["ellipse",{"cx":12,"cy":6.4,"rx":6.6,"ry":2.2}],["path","M5.4 6.4V17.6C5.4 18.8 8.4 19.8 12 19.8S18.6 18.8 18.6 17.6V6.4"],["path","M5.4 12C5.4 13.2 8.4 14.2 12 14.2S18.6 13.2 18.6 12"]], OPT)
const Date = svgGlyph('DreamdiverDate', [["rect",{"x":4,"y":5.6,"width":16,"height":14,"rx":2}],["path","M4 9.8H20M8.2 3.8V7.2M15.8 3.8V7.2"],["circle",{"cx":9.2,"cy":13.2,"r":0.9,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":13.2,"r":0.9,"fill":"currentColor"}],["circle",{"cx":9.2,"cy":16.4,"r":0.9,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":16.4,"r":0.9,"fill":"currentColor"}]], OPT)
const DateTime = svgGlyph('DreamdiverDateTime', [["path","M11.6 19.6H6C4.9 19.6 4 18.7 4 17.6V7.6C4 6.5 4.9 5.6 6 5.6H18C19.1 5.6 20 6.5 20 7.6V11.6M4 9.8H20M8.2 3.8V7.2M15.8 3.8V7.2"],["circle",{"cx":16.8,"cy":16.8,"r":3.7}],["path","M16.8 14.7V16.8H18.6"]], OPT)
const Delete = svgGlyph('DreamdiverDelete', [["path","M4.6 7H19.4M9.4 7V5.4C9.4 4.6 10 4 10.8 4H13.2C14 4 14.6 4.6 14.6 5.4V7"],["path","M6.4 7L7.1 17.8C7.2 18.8 8 19.6 9 19.6H15C16 19.6 16.8 18.8 16.9 17.8L17.6 7"],["path","M10 10.4V16.2M14 10.4V16.2"]], OPT)
const Delivery = svgGlyph('DreamdiverDelivery', [["path","M5.2 15.8H3.8V8C3.8 6.9 4.7 6 5.8 6H13.8V15.8H9.8"],["path","M13.8 9.6H17.4L20.2 12.4V15.8H18.8"],["circle",{"cx":7.5,"cy":17.4,"r":1.8}],["circle",{"cx":16.6,"cy":17.4,"r":1.8}]], OPT)
const Device = svgGlyph('DreamdiverDevice', [["path","M11.4 16H5.6C4.6 16 3.8 15.2 3.8 14.2V6.4C3.8 5.4 4.6 4.6 5.6 4.6H15.4C16.4 4.6 17.2 5.4 17.2 6.4V8.2M6.8 19.4H11.4M9.1 16V19.4"],["rect",{"x":14.2,"y":9.6,"width":6,"height":9.8,"rx":1.6}]], OPT)
const Door = svgGlyph('DreamdiverDoor', [["path","M4 19.6H20M6.4 19.6V9.8A5.6 5.6 0 0 1 17.6 9.8V19.6"],["circle",{"cx":14.2,"cy":13.4,"r":1.05,"fill":"currentColor"}]], OPT)
const Download = svgGlyph('DreamdiverDownload', [["path","M4.5 14.5V17.4C4.5 18.5 5.4 19.4 6.5 19.4H17.5C18.6 19.4 19.5 18.5 19.5 17.4V14.5"],["path","M12 4.6V14.6M8.2 10.8L12 14.6L15.8 10.8"]], OPT)
const EmphasizedCheck = svgGlyph('DreamdiverEmphasizedCheck', [["path","M4.8 12.4L9.4 17L19.2 7.2"]], EMP)
const Error = svgGlyph('DreamdiverError', [["circle",{"cx":12,"cy":12,"r":8}],["path","M8.8 8.8L15.2 15.2M15.2 8.8L8.8 15.2"]], OPT)
const External = svgGlyph('DreamdiverExternal', [["path","M10 5H6C4.9 5 4 5.9 4 7V18C4 19.1 4.9 20 6 20H17C18.1 20 19 19.1 19 18V14"],["path","M10.8 13.2L19.4 4.6M14.4 4.6H19.4V9.6"]], OPT)
const Favorite = svgGlyph('DreamdiverFavorite', [["path","M12 4L14.2 9.6L20 10.1L15.5 13.8L16.9 19.6L12 16.5L7.1 19.6L8.5 13.8L4 10.1L9.8 9.6Z"]], OPT)
const Feed = svgGlyph('DreamdiverFeed', [["circle",{"cx":6.2,"cy":17.8,"r":1.4,"fill":"currentColor"}],["path","M4.8 10.8A8.4 8.4 0 0 1 13.2 19.2M4.8 4.8A14.4 14.4 0 0 1 19.2 19.2"]], OPT)
const File = svgGlyph('DreamdiverFile', [["path","M6.2 6C6.2 4.8 7.1 4 8.2 4H14L18.4 8.4V18C18.4 19.1 17.5 20 16.4 20H8.2C7.1 20 6.2 19.1 6.2 18Z"],["path","M14 4V8.4H18.4"]], OPT)
const FileText = svgGlyph('DreamdiverFileText', [["path","M6.2 6C6.2 4.8 7.1 4 8.2 4H14L18.4 8.4V18C18.4 19.1 17.5 20 16.4 20H8.2C7.1 20 6.2 19.1 6.2 18Z"],["path","M14 4V8.4H18.4M9 11.8H15.4M9 14.6H15.4M9 17.4H13"]], OPT)
const Filter = svgGlyph('DreamdiverFilter', [["path","M4.2 5.2H19.8L14 12.2V18.2L10 19.6V12.2Z"]], OPT)
const Flag = svgGlyph('DreamdiverFlag', [["path","M5.6 4.4V19.8"],["path","M5.6 5.4C9.8 3.4 13.4 7.6 18.6 5.6V13.6C13.4 15.6 9.8 11.4 5.6 13.4"]], OPT)
const Focus = svgGlyph('DreamdiverFocus', [["path","M4.2 8.6V6.2C4.2 5.1 5.1 4.2 6.2 4.2H8.6M15.4 4.2H17.8C18.9 4.2 19.8 5.1 19.8 6.2V8.6M19.8 15.4V17.8C19.8 18.9 18.9 19.8 17.8 19.8H15.4M8.6 19.8H6.2C5.1 19.8 4.2 18.9 4.2 17.8V15.4"],["circle",{"cx":12,"cy":12,"r":1.55,"fill":"currentColor"}]], OPT)
const Folder = svgGlyph('DreamdiverFolder', [["path","M3.6 7C3.6 5.8 4.5 4.9 5.7 4.9H9.5L11.4 7H18.3C19.5 7 20.4 7.9 20.4 9.1V17.3C20.4 18.5 19.5 19.4 18.3 19.4H5.7C4.5 19.4 3.6 18.5 3.6 17.3Z"]], OPT)
const FolderOpen = svgGlyph('DreamdiverFolderOpen', [["path","M3.6 17.3V7C3.6 5.8 4.5 4.9 5.7 4.9H9.5L11.4 7H18.3C19.5 7 20.4 7.9 20.4 9.1V11"],["path","M6.6 11H20.4L18.2 18C17.8 18.9 17 19.4 16 19.4H5.7C4.5 19.4 3.6 18.5 3.6 17.3Z"]], OPT)
const Font = svgGlyph('DreamdiverFont', [["path","M5.2 19.2L12 4.6L18.8 19.2M7.8 14.2H16.2M4 19.2H6.6M17.4 19.2H20"]], OPT)
const Forward = svgGlyph('DreamdiverForward', [["path","M19.4 9.6H10.4C7 9.6 4.6 12 4.6 15.4V18M15.8 6L19.4 9.6L15.8 13.2"]], OPT)
const Gateway = svgGlyph('DreamdiverGateway', [["rect",{"x":3.8,"y":13,"width":16,"height":6.4,"rx":1.8}],["path","M16 13V9.2M13.4 7.4A3.7 3.7 0 0 1 18.6 7.4M11.4 5.4A6.4 6.4 0 0 1 20.6 5.4"],["circle",{"cx":7.6,"cy":16.2,"r":0.95,"fill":"currentColor"}],["circle",{"cx":10.6,"cy":16.2,"r":0.95,"fill":"currentColor"}]], OPT)
const Globe = svgGlyph('DreamdiverGlobe', [["circle",{"cx":12,"cy":12,"r":7.9}],["ellipse",{"cx":12,"cy":12,"rx":3.4,"ry":7.9}],["path","M4.1 12H19.9"]], OPT)
const Graph = svgGlyph('DreamdiverGraph', [["circle",{"cx":12,"cy":6.4,"r":2.2}],["circle",{"cx":6.2,"cy":17.2,"r":2.2}],["circle",{"cx":17.8,"cy":17.2,"r":2.2}],["path","M12 8.6V12.2M12 12.2L8.1 15.8M12 12.2L15.9 15.8"],["circle",{"cx":12,"cy":12.2,"r":1.25,"fill":"currentColor"}]], OPT)
const GripVertical = svgGlyph('DreamdiverGripVertical', [["circle",{"cx":9.2,"cy":6.4,"r":1.25,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":6.4,"r":1.25,"fill":"currentColor"}],["circle",{"cx":9.2,"cy":12,"r":1.25,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":12,"r":1.25,"fill":"currentColor"}],["circle",{"cx":9.2,"cy":17.6,"r":1.25,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":17.6,"r":1.25,"fill":"currentColor"}]], OPT)
const Help = svgGlyph('DreamdiverHelp', [["circle",{"cx":12,"cy":12,"r":8}],["path","M9.6 9.4A2.4 2.4 0 1 1 13.6 11.2C12.7 11.8 12 12.4 12 13.8"],["circle",{"cx":12,"cy":16.5,"r":0.95,"fill":"currentColor"}]], OPT)
const Hide = svgGlyph('DreamdiverHide', [["path","M9.6 6.7C10.4 6.5 11.2 6.4 12 6.4C15.6 6.4 18.8 8.2 20.8 12C20.1 13.3 19.3 14.3 18.4 15.2M14.4 17.3C13.6 17.5 12.8 17.6 12 17.6C8.4 17.6 5.2 15.8 3.2 12C3.9 10.6 4.8 9.4 5.9 8.4"],["path","M4.2 4.2L19.8 19.8"]], OPT)
const History = svgGlyph('DreamdiverHistory', [["path","M4.8 14.5A7.6 7.6 0 1 0 6.2 7.1M6.2 4.4V8.2H10"],["path","M12 7.2V12L15.4 14"],["circle",{"cx":12,"cy":12,"r":1.1,"fill":"currentColor"}]], OPT)
const Home = svgGlyph('DreamdiverHome', [["path","M3.8 11.2L12 4.4L20.2 11.2"],["path","M6.2 9.2V19.2H17.8V9.2"],["path","M9.7 19.2V14.4A2.3 2.3 0 0 1 14.3 14.4V19.2"]], OPT)
const Image = svgGlyph('DreamdiverImage', [["rect",{"x":4,"y":4.8,"width":16,"height":14.4,"rx":2}],["path","M4.2 16.2L9.8 11L13.8 14.6L16.4 12.2L19.8 15.2"],["circle",{"cx":8.8,"cy":8.8,"r":1.2,"fill":"currentColor"}]], OPT)
const ImportExport = svgGlyph('DreamdiverImportExport', [["path","M8 5.4V18.6M5 8.4L8 5.4L11 8.4M16 5.4V18.6M13 15.6L16 18.6L19 15.6"]], OPT)
const Inbox = svgGlyph('DreamdiverInbox', [["path","M4 12.6L6.8 6.4C7.2 5.6 8 5.2 8.8 5.2H15.2C16 5.2 16.8 5.6 17.2 6.4L20 12.6V17.2C20 18.3 19.1 19.2 18 19.2H6C4.9 19.2 4 18.3 4 17.2Z"],["path","M4 12.6H8.6L10.2 15H13.8L15.4 12.6H20"]], OPT)
const Info = svgGlyph('DreamdiverInfo', [["circle",{"cx":12,"cy":12,"r":8}],["path","M12 11.2V16.4"],["circle",{"cx":12,"cy":8.2,"r":0.95,"fill":"currentColor"}]], OPT)
const Italic = svgGlyph('DreamdiverItalic', [["path","M10 4.6H18.2M5.8 19.4H14M14.1 4.6L9.9 19.4"]], OPT)
const Journal = svgGlyph('DreamdiverJournal', [["path","M4.2 5.2H8.4C10.2 5.2 11.4 6 12 7.2C12.6 6 13.8 5.2 15.6 5.2H19.8V18.2H15.6C13.8 18.2 12.6 18.8 12 19.6C11.4 18.8 10.2 18.2 8.4 18.2H4.2Z"],["path","M12 7.2V19.6M15.8 5.2V11.2L17.1 10L18.4 11.2V5.2"]], OPT)
const Key = svgGlyph('DreamdiverKey', [["circle",{"cx":12,"cy":7.6,"r":3.7}],["path","M12 11.3V19.6M12 15.4H15.6M12 18.4H14.8"]], OPT)
const Labels = svgGlyph('DreamdiverLabels', [["path","M5.4 4.4H10.2L17.8 12C18.5 12.7 18.5 13.8 17.8 14.5L14.5 17.8C13.8 18.5 12.7 18.5 12 17.8L4.4 10.2V5.4C4.4 4.8 4.8 4.4 5.4 4.4Z"],["circle",{"cx":7.6,"cy":7.6,"r":1,"fill":"currentColor"}],["path","M13 4.6H14.4L20.4 10.6C21.1 11.3 21.1 12.4 20.4 13.1L16.6 16.8"]], OPT)
const Layers = svgGlyph('DreamdiverLayers', [["path","M12 4.4L19.8 8.6L12 12.8L4.2 8.6Z"],["path","M4.2 12.4L12 16.6L19.8 12.4M4.2 16L12 20.2L19.8 16"]], OPT)
const Layout = svgGlyph('DreamdiverLayout', [["rect",{"x":3.8,"y":4.6,"width":16.4,"height":14.8,"rx":2}],["path","M3.8 9.2H20.2M9.6 9.2V19.4"]], OPT)
const Lightbulb = svgGlyph('DreamdiverLightbulb', [["path","M9.2 16.2V14.4C7.3 13.3 6.2 11.4 6.2 9.2A5.8 5.8 0 1 1 17.8 9.2C17.8 11.4 16.7 13.3 14.8 14.4V16.2Z"],["path","M9.6 19.2H14.4"],["circle",{"cx":12,"cy":9.4,"r":1.1,"fill":"currentColor"}]], OPT)
const Link = svgGlyph('DreamdiverLink', [["path","M10.5 7.7L13.7 4.5A3.5 3.5 0 0 1 18.7 9.5L15.5 12.7M13.5 16.3L10.3 19.5A3.5 3.5 0 0 1 5.3 14.5L8.5 11.3"],["path","M9.2 14.8L14.8 9.2"]], OPT)
const ListOrdered = svgGlyph('DreamdiverListOrdered', [["path","M4.8 6.2L6.2 5V9.8M4.8 9.8H7.6M4.8 14.4C6 13.4 7.4 14.1 7.4 15.2C7.4 16 6.4 16.6 4.8 18.2V18.6H7.8"],["path","M11 7.4H19.6M11 12.2H19.6M11 17H17.6"]], OPT)
const Location = svgGlyph('DreamdiverLocation', [["path","M12 20.4C9.2 17.4 6.6 14.2 6.6 10A5.4 5.4 0 1 1 17.4 10C17.4 14.2 14.8 17.4 12 20.4Z"],["circle",{"cx":12,"cy":10,"r":1.55,"fill":"currentColor"}]], OPT)
const Lock = svgGlyph('DreamdiverLock', [["rect",{"x":4.8,"y":10.6,"width":14.4,"height":9.2,"rx":2.2}],["path","M8.2 10.6V7.8A3.8 3.8 0 0 1 15.8 7.8V10.6M12 15.2V17.4"],["circle",{"cx":12,"cy":14.4,"r":1.1,"fill":"currentColor"}]], OPT)
const Love = svgGlyph('DreamdiverLove', [["path","M12 19.6C8.8 17 4 13.6 4 9.2A4.2 4.2 0 0 1 12 7.2A4.2 4.2 0 0 1 20 9.2C20 13.6 15.2 17 12 19.6Z"]], OPT)
const Mail = svgGlyph('DreamdiverMail', [["rect",{"x":3.8,"y":5.8,"width":16.4,"height":12.4,"rx":2}],["path","M4.4 6.8L12 13.2L19.6 6.8"]], OPT)
const Maximize = svgGlyph('DreamdiverMaximize', [["path","M4.4 9V5.8C4.4 5 5 4.4 5.8 4.4H9M15 4.4H18.2C19 4.4 19.6 5 19.6 5.8V9M19.6 15V18.2C19.6 19 19 19.6 18.2 19.6H15M9 19.6H5.8C5 19.6 4.4 19 4.4 18.2V15"]], OPT)
const Meal = svgGlyph('DreamdiverMeal', [["path","M4 11.8H20A8 8 0 0 1 4 11.8Z"],["path","M8.4 19.4H15.6M8.8 5.8V8.6M12 4.4V8.6M15.2 5.8V8.6"]], OPT)
const Mic = svgGlyph('DreamdiverMic', [["rect",{"x":9,"y":4,"width":6,"height":10.2,"rx":3}],["path","M9 9H15M6 11.6A6 6 0 0 0 18 11.6M12 17.6V20.2M8.8 20.2H15.2"]], OPT)
const Minus = svgGlyph('DreamdiverMinus', [["path","M6.4 12H17.6"]], OPT)
const Moon = svgGlyph('DreamdiverMoon', [["path","M19.2 14.8A7.6 7.6 0 1 1 10.4 4.4A6.2 6.2 0 0 0 19.2 14.8Z"]], OPT)
const More = svgGlyph('DreamdiverMore', [["circle",{"cx":5.8,"cy":12,"r":1.35,"fill":"currentColor"}],["circle",{"cx":12,"cy":12,"r":1.35,"fill":"currentColor"}],["circle",{"cx":18.2,"cy":12,"r":1.35,"fill":"currentColor"}]], OPT)
const Move = svgGlyph('DreamdiverMove', [["path","M3.6 7C3.6 5.8 4.5 4.9 5.7 4.9H9.5L11.4 7H18.3C19.5 7 20.4 7.9 20.4 9.1V17.3C20.4 18.5 19.5 19.4 18.3 19.4H5.7C4.5 19.4 3.6 18.5 3.6 17.3Z"],["path","M7.8 13.2H16.2M13.3 10.3L16.2 13.2L13.3 16.1"]], OPT)
const MoveDown = svgGlyph('DreamdiverMoveDown', [["path","M12 5.2V18.8M7.4 14.2L12 18.8L16.6 14.2"]], OPT)
const MoveLeft = svgGlyph('DreamdiverMoveLeft', [["path","M18.8 12H5.2M9.8 7.4L5.2 12L9.8 16.6"]], OPT)
const MoveRight = svgGlyph('DreamdiverMoveRight', [["path","M5.2 12H18.8M14.2 7.4L18.8 12L14.2 16.6"]], OPT)
const MoveUp = svgGlyph('DreamdiverMoveUp', [["path","M12 18.8V5.2M7.4 9.8L12 5.2L16.6 9.8"]], OPT)
const NewFolder = svgGlyph('DreamdiverNewFolder', [["path","M3.6 7C3.6 5.8 4.5 4.9 5.7 4.9H9.5L11.4 7H18.3C19.5 7 20.4 7.9 20.4 9.1V17.3C20.4 18.5 19.5 19.4 18.3 19.4H5.7C4.5 19.4 3.6 18.5 3.6 17.3Z"],["path","M12 10.2V16.2M9 13.2H15"]], OPT)
const Notifications = svgGlyph('DreamdiverNotifications', [["path","M12 4.2V5.4M5.4 15.8C6.9 14.4 7.3 12.8 7.3 10.1A4.7 4.7 0 0 1 16.7 10.1C16.7 12.8 17.1 14.4 18.6 15.8Z"],["circle",{"cx":12,"cy":18.8,"r":1.25,"fill":"currentColor"}]], OPT)
const Now = svgGlyph('DreamdiverNow', [["path","M13.2 4.2L6.2 13H11.4L10.8 19.8L17.8 11H12.6Z"]], OPT)
const Offline = svgGlyph('DreamdiverOffline', [["path","M9.8 6.8A5.1 5.1 0 0 1 16.8 9.8H17.4A3.1 3.1 0 0 1 19.8 15M15 17.8H6.8A3.3 3.3 0 0 1 6.3 11.2"],["path","M4.2 4.2L19.8 19.8"]], OPT)
const Package = svgGlyph('DreamdiverPackage', [["path","M12 3.6L19.4 7.7V16.3L12 20.4L4.6 16.3V7.7Z"],["path","M4.6 7.7L12 11.8L19.4 7.7M12 11.8V20.4"]], OPT)
const Pause = svgGlyph('DreamdiverPause', [["rect",{"x":6.4,"y":5.2,"width":3.4,"height":13.6,"rx":1.2}],["rect",{"x":14.2,"y":5.2,"width":3.4,"height":13.6,"rx":1.2}]], OPT)
const Payment = svgGlyph('DreamdiverPayment', [["rect",{"x":3.8,"y":5.4,"width":16.4,"height":13.2,"rx":2}],["path","M3.8 9.8H20.2M7.2 14.6H11.6"]], OPT)
const Percent = svgGlyph('DreamdiverPercent', [["path","M18.2 5.8L5.8 18.2"],["circle",{"cx":7.8,"cy":7.8,"r":2.1}],["circle",{"cx":16.2,"cy":16.2,"r":2.1}]], OPT)
const Phone = svgGlyph('DreamdiverPhone', [["path","M6.4 4.9C7 4.3 7.8 4.3 8.4 4.9L10.7 7.2C11.3 7.8 11.3 8.6 10.7 9.2L9.2 10.7C10.5 12.9 11.1 13.5 13.3 14.8L14.8 13.3C15.4 12.7 16.2 12.7 16.8 13.3L19.1 15.6C19.7 16.2 19.7 17 19.1 17.6L17.6 19.1C16.8 19.9 15.6 20 14.5 19.5C9.2 17.2 6.8 14.8 4.5 9.5C4 8.4 4.1 7.2 4.9 6.4Z"]], OPT)
const PiggyBank = svgGlyph('DreamdiverPiggyBank', [["path","M18.2 11.2H19.6C20.1 11.2 20.5 11.6 20.5 12.1V13.7C20.5 14.2 20.1 14.6 19.6 14.6H18.4C17.9 15.9 17.2 16.8 16.4 17.4V19.6H14.4V18H9.6V19.6H7.6V17.4C5.6 16.3 4.6 14.5 4.6 12.4C4.6 9.6 7.4 7.8 11.4 7.8C14.8 7.8 17.4 9.2 18.2 11.2Z"],["path","M9.2 8L8 5.6C9.4 5.4 10.6 6.4 11 7.8M4.6 12.2C3.6 12 3.2 11.2 3.6 10.4M10.4 10.4H13.6"],["circle",{"cx":15.4,"cy":11.6,"r":0.9,"fill":"currentColor"}]], OPT)
const Pin = svgGlyph('DreamdiverPin', [["path","M11.4 4.2L19.8 12.6L18 14.4L9.6 6Z"],["path","M10.8 8.6L6.8 12.6L11.4 17.2L15.4 13.2M9.1 14.9L4.4 19.6"]], OPT)
const Play = svgGlyph('DreamdiverPlay', [["path","M6.6 5.6L18 12L6.6 18.4Z"]], OPT)
const Plus = svgGlyph('DreamdiverPlus', [["path","M5.6 12H18.4M12 5.6V18.4"]], OPT)
const Print = svgGlyph('DreamdiverPrint', [["path","M7.2 9V5.8C7.2 4.9 7.9 4.2 8.8 4.2H15.2C16.1 4.2 16.8 4.9 16.8 5.8V9"],["path","M7.2 16.4H5.6C4.7 16.4 4 15.7 4 14.8V10.6C4 9.7 4.7 9 5.6 9H18.4C19.3 9 20 9.7 20 10.6V14.8C20 15.7 19.3 16.4 18.4 16.4H16.8"],["rect",{"x":7.2,"y":13.8,"width":9.6,"height":5.8,"rx":1.2}],["circle",{"cx":16.8,"cy":11.4,"r":0.9,"fill":"currentColor"}]], OPT)
const Profile = svgGlyph('DreamdiverProfile', [["circle",{"cx":9.8,"cy":7.4,"r":3.1}],["path","M4.2 19.6V17.4C4.2 14.8 6.4 13.4 9.8 13.4H11.6"],["path","M13.8 19.4L14.6 16.2L18.6 12.2L20.6 14.2L16.6 18.2Z"]], OPT)
const Quote = svgGlyph('DreamdiverQuote', [["path","M9.6 11.4H5.4V7.2H9.6V12.2C9.6 15 7.9 16.9 5.4 17.4M18.6 11.4H14.4V7.2H18.6V12.2C18.6 15 16.9 16.9 14.4 17.4"]], OPT)
const Receipt = svgGlyph('DreamdiverReceipt', [["path","M5.8 4.2H18.2V19.6L15.1 17.8L12 19.6L8.9 17.8L5.8 19.6Z"],["path","M8.8 8.4H15.2M8.8 11.8H15.2M8.8 15H12.8"]], OPT)
const Redo = svgGlyph('DreamdiverRedo', [["path","M19 9.6H10C6.8 9.6 4.4 12 4.4 15.2V19M15.4 6L19 9.6L15.4 13.2"]], OPT)
const Refresh = svgGlyph('DreamdiverRefresh', [["path","M5.2 10.2A7 7 0 0 1 18 7.8M18.8 13.8A7 7 0 0 1 6 16.2"],["path","M18.4 4.4V8.4H14.4M5.6 19.6V15.6H9.6"]], OPT)
const Rename = svgGlyph('DreamdiverRename', [["path","M4.6 19.4L5.6 15.2L15.6 5.2C16.3 4.5 17.5 4.5 18.2 5.2L18.8 5.8C19.5 6.5 19.5 7.7 18.8 8.4L8.8 18.4Z"],["path","M13.8 7L17 10.2"]], OPT)
const Reply = svgGlyph('DreamdiverReply', [["path","M4.6 9.6H13.6C17 9.6 19.4 12 19.4 15.4V18M8.2 6L4.6 9.6L8.2 13.2"]], OPT)
const ReplyAll = svgGlyph('DreamdiverReplyAll', [["path","M4.4 9.6H13.6C17 9.6 19.4 12 19.4 15.4V18M8 6L4.4 9.6L8 13.2M11.6 6L8 9.6L11.6 13.2"]], OPT)
const RotateLeft = svgGlyph('DreamdiverRotateLeft', [["path","M5 14.4A7.4 7.4 0 1 0 6.8 7M6.4 4.2V8.2H10.4"]], OPT)
const RotateRight = svgGlyph('DreamdiverRotateRight', [["path","M19 14.4A7.4 7.4 0 1 1 17.2 7M17.6 4.2V8.2H13.6"]], OPT)
const Save = svgGlyph('DreamdiverSave', [["path","M6 4.4H15.6L19.4 8.2V17.8C19.4 18.8 18.6 19.6 17.6 19.6H6C5 19.6 4.2 18.8 4.2 17.8V6.2C4.2 5.2 5 4.4 6 4.4Z"],["path","M8 4.4V8.4H14.6V4.4M8 19.6V14H16V19.6"]], OPT)
const Search = svgGlyph('DreamdiverSearch', [["circle",{"cx":10.5,"cy":10.5,"r":6.1}],["path","M14.9 14.9L19.8 19.8"]], OPT)
const Security = svgGlyph('DreamdiverSecurity', [["path","M12 3.8L18.8 6.4V11.8C18.8 15.8 15.8 18.8 12 20.2C8.2 18.8 5.2 15.8 5.2 11.8V6.4Z"],["path","M9 12L11.2 14.2L15.4 9.8"]], OPT)
const Send = svgGlyph('DreamdiverSend', [["path","M4 10.6L19.8 4.4L15.2 19.8L11.4 13.6Z"],["path","M19.8 4.4L11.4 13.6"]], OPT)
const Service = svgGlyph('DreamdiverService', [["path","M7.2 18H17.2A3.2 3.2 0 0 0 17.6 11.6A5.2 5.2 0 0 0 7.6 10.4A3.8 3.8 0 0 0 7.2 18Z"]], OPT)
const Settings = svgGlyph('DreamdiverSettings', [["circle",{"cx":12,"cy":12,"r":6.4}],["path","M12 3.2V5.6M12 18.4V20.8M3.2 12H5.6M18.4 12H20.8"],["circle",{"cx":12,"cy":12,"r":1.55,"fill":"currentColor"}]], OPT)
const Share = svgGlyph('DreamdiverShare', [["circle",{"cx":6.4,"cy":12,"r":2.2}],["circle",{"cx":17.4,"cy":6.2,"r":2.2}],["circle",{"cx":17.4,"cy":17.8,"r":2.2}],["path","M8.4 10.9L15.4 7.3M8.4 13.1L15.4 16.7"]], OPT)
const Show = svgGlyph('DreamdiverShow', [["path","M3.2 12C5.2 8.2 8.4 6.4 12 6.4C15.6 6.4 18.8 8.2 20.8 12C18.8 15.8 15.6 17.6 12 17.6C8.4 17.6 5.2 15.8 3.2 12Z"],["circle",{"cx":12,"cy":12,"r":2.6}],["circle",{"cx":12,"cy":12,"r":0.95,"fill":"currentColor"}]], OPT)
const SidebarClose = svgGlyph('DreamdiverSidebarClose', [["rect",{"x":3.8,"y":4.8,"width":16.4,"height":14.4,"rx":2}],["path","M9 4.8V19.2M15.8 9.2L13 12L15.8 14.8"]], OPT)
const SidebarOpen = svgGlyph('DreamdiverSidebarOpen', [["rect",{"x":3.8,"y":4.8,"width":16.4,"height":14.4,"rx":2}],["path","M9 4.8V19.2M13.2 9.2L16 12L13.2 14.8"]], OPT)
const SignIn = svgGlyph('DreamdiverSignIn', [["path","M11.6 4.4H17.4C18.5 4.4 19.4 5.3 19.4 6.4V17.6C19.4 18.7 18.5 19.6 17.4 19.6H11.6"],["path","M4.4 12H14.6M11 8.4L14.6 12L11 15.6"]], OPT)
const SignOut = svgGlyph('DreamdiverSignOut', [["path","M12.4 4.4H6.6C5.5 4.4 4.6 5.3 4.6 6.4V17.6C4.6 18.7 5.5 19.6 6.6 19.6H12.4"],["path","M9.6 12H19.6M16 8.4L19.6 12L16 15.6"]], OPT)
const Skip = svgGlyph('DreamdiverSkip', [["path","M5.8 5.6L15.4 12L5.8 18.4Z"],["path","M18.4 5.6V18.4"]], OPT)
const Sliders = svgGlyph('DreamdiverSliders', [["path","M4.2 7.6H7.8M12.2 7.6H19.8M4.2 16.4H11.8M16.2 16.4H19.8"],["circle",{"cx":10,"cy":7.6,"r":2.2}],["circle",{"cx":14,"cy":16.4,"r":2.2}]], OPT)
const Split = svgGlyph('DreamdiverSplit', [["rect",{"x":3.8,"y":4.8,"width":16.4,"height":14.4,"rx":2}],["path","M12 4.8V19.2"]], OPT)
const Stats = svgGlyph('DreamdiverStats', [["path","M4.4 4.4V19.4H19.8M8.6 19.4V13.4M13.2 19.4V9.8M17.8 19.4V6.4"]], OPT)
const Stop = svgGlyph('DreamdiverStop', [["rect",{"x":5.8,"y":5.8,"width":12.4,"height":12.4,"rx":2}]], OPT)
const Structure = svgGlyph('DreamdiverStructure', [["rect",{"x":9.4,"y":3.8,"width":5.2,"height":4.8,"rx":1.2}],["rect",{"x":3.8,"y":15.2,"width":5.2,"height":4.8,"rx":1.2}],["rect",{"x":15,"y":15.2,"width":5.2,"height":4.8,"rx":1.2}],["path","M12 8.6V12M6.4 15.2V12H17.6V15.2"]], OPT)
const Sun = svgGlyph('DreamdiverSun', [["circle",{"cx":12,"cy":12,"r":3.8}],["path","M12 3.6V5.8M12 18.2V20.4M3.6 12H5.8M18.2 12H20.4M6 6L7.6 7.6M16.4 16.4L18 18M6 18L7.6 16.4M16.4 7.6L18 6"]], OPT)
const Supplement = svgGlyph('DreamdiverSupplement', [["path","M14.4 4.8A3.7 3.7 0 0 1 19.6 10L10 19.6A3.7 3.7 0 0 1 4.8 14.4Z"],["path","M9.6 9.6L14.8 14.8"]], OPT)
const Swap = svgGlyph('DreamdiverSwap', [["path","M4.4 8.2H19.4M16 4.8L19.4 8.2L16 11.6M19.6 15.8H4.6M8 12.4L4.6 15.8L8 19.2"]], OPT)
const Tag = svgGlyph('DreamdiverTag', [["path","M5.4 4.4H11L19.4 12.8C20.1 13.5 20.1 14.6 19.4 15.3L15.3 19.4C14.6 20.1 13.5 20.1 12.8 19.4L4.4 11V5.4C4.4 4.8 4.8 4.4 5.4 4.4Z"],["circle",{"cx":8,"cy":8,"r":1.15,"fill":"currentColor"}]], OPT)
const Target = svgGlyph('DreamdiverTarget', [["circle",{"cx":12,"cy":12,"r":8}],["circle",{"cx":12,"cy":12,"r":4.4}],["circle",{"cx":12,"cy":12,"r":1.35,"fill":"currentColor"}]], OPT)
const Tasks = svgGlyph('DreamdiverTasks', [["path","M4.2 7.2L6.2 9.2L9.4 6M4.2 15.6L6.2 17.6L9.4 14.4M12.2 7.8H19.8M12.2 16.2H19.8"]], OPT)
const Terminal = svgGlyph('DreamdiverTerminal', [["rect",{"x":3.8,"y":4.8,"width":16.4,"height":14.4,"rx":2}],["path","M7.6 9.6L10.4 12L7.6 14.4M12.4 14.4H16.4"]], OPT)
const TextAlignLeft = svgGlyph('DreamdiverTextAlignLeft', [["path","M4.2 6.2H19.8M4.2 10.1H14.6M4.2 13.9H19.8M4.2 17.8H14.6"]], OPT)
const Threads = svgGlyph('DreamdiverThreads', [["path","M5.6 4.6H14.4C15.5 4.6 16.4 5.5 16.4 6.6V12C16.4 13.1 15.5 14 14.4 14H8.6L5.4 16.6V14C4.4 13.9 3.8 13.1 3.8 12V6.6C3.8 5.5 4.6 4.6 5.6 4.6Z"],["path","M16.4 8.6H18.4C19.4 8.6 20.2 9.4 20.2 10.4V15.4C20.2 16.3 19.6 17 18.6 17.2V19.6L15.6 17.2H11.2C10.2 17.2 9.4 16.4 9.4 15.4V14"]], OPT)
const ThumbDown = svgGlyph('DreamdiverThumbDown', [["path","M4.2 4.8H7.8V14H4.2Z"],["path","M7.8 13.4L11.4 19.4H13.4C14.2 19.4 14.8 18.8 14.8 18V14.4H18.4C19.4 14.4 20.1 13.5 19.9 12.5L18.8 6.4C18.6 5.5 17.8 4.8 16.9 4.8H7.8"]], OPT)
const ThumbUp = svgGlyph('DreamdiverThumbUp', [["path","M4.2 10H7.8V19.2H4.2Z"],["path","M7.8 10.6L11.4 4.6H13.4C14.2 4.6 14.8 5.2 14.8 6V9.6H18.4C19.4 9.6 20.1 10.5 19.9 11.5L18.8 17.6C18.6 18.5 17.8 19.2 16.9 19.2H7.8"]], OPT)
const Timeline = svgGlyph('DreamdiverTimeline', [["path","M4.8 4.2V19.8M8.2 7.2H14.8M10.4 12H19.4M8.2 16.8H16.2"]], OPT)
const Tip = svgGlyph('DreamdiverTip', [["path","M9.4 16.6V14.8C7.7 13.8 6.8 12.2 6.8 10.4A5.2 5.2 0 1 1 17.2 10.4C17.2 12.2 16.3 13.8 14.6 14.8V16.6Z"],["path","M9.8 19.4H14.2M12 3.2V4.6M5.2 5.8L6.2 6.8M18.8 5.8L17.8 6.8M3.4 10.6H4.8M19.2 10.6H20.6"]], OPT)
const Trend = svgGlyph('DreamdiverTrend', [["path","M4.4 4.4V19.4H19.8M7 15.2L11.2 11L14.2 13.6L19.2 7.4M15.6 7.4H19.2V11"]], OPT)
const TrendDown = svgGlyph('DreamdiverTrendDown', [["path","M4 6.8L9.6 12.4L13.2 9L19.6 16.4M15.4 16.4H19.6V12.2"]], OPT)
const TrendUp = svgGlyph('DreamdiverTrendUp', [["path","M4 17.2L9.6 11.6L13.2 15L19.6 7.6M15.4 7.6H19.6V11.8"]], OPT)
const Trophy = svgGlyph('DreamdiverTrophy', [["path","M7.6 4.6H16.4V10.4A4.4 4.4 0 0 1 7.6 10.4Z"],["path","M7.6 6.6H4.6V9.2C4.6 10.6 5.8 11.6 7.6 11.6M16.4 6.6H19.4V9.2C19.4 10.6 18.2 11.6 16.4 11.6M12 14.8V19.2M8.2 19.2H15.8"]], OPT)
const Underline = svgGlyph('DreamdiverUnderline', [["path","M5.6 4.6H8.2M15.8 4.6H18.4M6.9 4.6V11.8A5.1 5.1 0 0 0 17.1 11.8V4.6M5 19.2H19"]], OPT)
const Undo = svgGlyph('DreamdiverUndo', [["path","M5 9.6H14C17.2 9.6 19.6 12 19.6 15.2V19M8.6 6L5 9.6L8.6 13.2"]], OPT)
const Upload = svgGlyph('DreamdiverUpload', [["path","M4.5 14.5V17.4C4.5 18.5 5.4 19.4 6.5 19.4H17.5C18.6 19.4 19.5 18.5 19.5 17.4V14.5"],["path","M12 14.6V4.6M8.2 8.4L12 4.6L15.8 8.4"]], OPT)
const VerifiedUser = svgGlyph('DreamdiverVerifiedUser', [["circle",{"cx":9.8,"cy":7.4,"r":3.1}],["path","M4.2 19.6V17.4C4.2 14.8 6.4 13.4 9.8 13.4H11.8"],["path","M14.2 16.8L16.4 19L20.6 14.4"]], OPT)
const Video = svgGlyph('DreamdiverVideo', [["rect",{"x":3.8,"y":6,"width":11.6,"height":12,"rx":2}],["path","M15.4 10.2L20.4 7.2V16.8L15.4 13.8Z"]], OPT)
const Waiting = svgGlyph('DreamdiverWaiting', [["path","M5.8 4.4H18.2M5.8 19.6H18.2M7.4 4.4V7.4C7.4 9.6 9.6 11 12 12C14.4 11 16.6 9.6 16.6 7.4V4.4M7.4 19.6V16.6C7.4 14.4 9.6 13 12 12C14.4 13 16.6 14.4 16.6 16.6V19.6"]], OPT)
const Wallet = svgGlyph('DreamdiverWallet', [["path","M4 7.2C4 6.1 4.9 5.2 6 5.2H18.2V8.4M4 7.2V17.2C4 18.3 4.9 19.2 6 19.2H18.4C19.3 19.2 20 18.5 20 17.6V10C20 9.1 19.3 8.4 18.4 8.4H5.6C4.7 8.4 4 7.9 4 7.2Z"],["circle",{"cx":16.2,"cy":13.8,"r":1.15,"fill":"currentColor"}]], OPT)
const Weight = svgGlyph('DreamdiverWeight', [["rect",{"x":4.2,"y":4.2,"width":15.6,"height":15.6,"rx":2.6}],["path","M7.4 11.4A4.8 4.8 0 0 1 16.6 11.4H7.4ZM12 11.4L13.8 8.4M8.4 15.8H15.6"]], OPT)
const WindowMaximize = svgGlyph('DreamdiverWindowMaximize', [["rect",{"x":4.4,"y":4.8,"width":15.2,"height":14.4,"rx":2}],["path","M4.4 8.8H19.6"]], OPT)
const WindowMinimize = svgGlyph('DreamdiverWindowMinimize', [["path","M5.2 12H18.8"]], OPT)
const WindowRestore = svgGlyph('DreamdiverWindowRestore', [["path","M8.2 8.2V5.8C8.2 4.9 8.9 4.2 9.8 4.2H18.2C19.1 4.2 19.8 4.9 19.8 5.8V14.2C19.8 15.1 19.1 15.8 18.2 15.8H15.8"],["rect",{"x":4.2,"y":8.2,"width":11.6,"height":11.6,"rx":1.8}],["path","M4.2 11.4H15.8"]], OPT)
const Workout = svgGlyph('DreamdiverWorkout', [["path","M3.4 12H5.8M9 12H15M18.2 12H20.6"],["rect",{"x":5.8,"y":7.6,"width":3.2,"height":8.8,"rx":1}],["rect",{"x":15,"y":7.6,"width":3.2,"height":8.8,"rx":1}]], OPT)
const ZoomIn = svgGlyph('DreamdiverZoomIn', [["circle",{"cx":10.5,"cy":10.5,"r":6.1}],["path","M14.9 14.9L19.8 19.8M7.7 10.5H13.3M10.5 7.7V13.3"]], OPT)
const ZoomOut = svgGlyph('DreamdiverZoomOut', [["circle",{"cx":10.5,"cy":10.5,"r":6.1}],["path","M14.9 14.9L19.8 19.8M7.7 10.5H13.3"]], OPT)
const Alarm = svgGlyph('DreamdiverAlarm', [["circle",{"cx":12,"cy":13,"r":6.6}],["path","M12 9.2V13H15M4.4 6.8L7.2 4.2M19.6 6.8L16.8 4.2M6.8 18.4L5 20.2M17.2 18.4L19 20.2"],["circle",{"cx":12,"cy":13,"r":1,"fill":"currentColor"}]], OPT)
const CalendarDays = svgGlyph('DreamdiverCalendarDays', [["rect",{"x":4,"y":5.6,"width":16,"height":14,"rx":2}],["path","M4 9.8H20M8.2 3.8V7.2M15.8 3.8V7.2"],["circle",{"cx":8,"cy":13.2,"r":0.85,"fill":"currentColor"}],["circle",{"cx":12,"cy":13.2,"r":0.85,"fill":"currentColor"}],["circle",{"cx":16,"cy":13.2,"r":0.85,"fill":"currentColor"}],["circle",{"cx":8,"cy":16.4,"r":0.85,"fill":"currentColor"}],["circle",{"cx":12,"cy":16.4,"r":0.85,"fill":"currentColor"}],["circle",{"cx":16,"cy":16.4,"r":0.85,"fill":"currentColor"}]], OPT)
const CalendarRange = svgGlyph('DreamdiverCalendarRange', [["rect",{"x":4,"y":5.6,"width":16,"height":14,"rx":2}],["path","M4 9.8H20M8.2 3.8V7.2M15.8 3.8V7.2M11 13.2H16.6M7.4 16.4H13"],["circle",{"cx":8,"cy":13.2,"r":0.85,"fill":"currentColor"}],["circle",{"cx":16,"cy":16.4,"r":0.85,"fill":"currentColor"}]], OPT)
const CheckCircle = svgGlyph('DreamdiverCheckCircle', [["circle",{"cx":12,"cy":12,"r":8}],["path","M8.2 12.2L10.8 14.8L16 9.4"]], OPT)
const ClipboardList = svgGlyph('DreamdiverClipboardList', [["rect",{"x":8.8,"y":3.8,"width":6.4,"height":3,"rx":1}],["path","M8.8 5.4H6.8C5.7 5.4 4.8 6.3 4.8 7.4V18C4.8 19.1 5.7 20 6.8 20H17.2C18.3 20 19.2 19.1 19.2 18V7.4C19.2 6.3 18.3 5.4 17.2 5.4H15.2"],["path","M11.2 11.6H16.4M11.2 15.6H16.4"],["circle",{"cx":8.4,"cy":11.6,"r":0.85,"fill":"currentColor"}],["circle",{"cx":8.4,"cy":15.6,"r":0.85,"fill":"currentColor"}]], OPT)
const ListPlus = svgGlyph('DreamdiverListPlus', [["path","M4.2 6.6H19.4M4.2 11.8H13M4.2 17H11.4M17 12.8V19.2M13.8 16H20.2"]], OPT)
const Repeat = svgGlyph('DreamdiverRepeat', [["path","M4.4 11.4V9.2C4.4 7.9 5.5 6.8 6.8 6.8H19.2M16.2 4L19.2 6.8L16.2 9.6M19.6 12.6V14.8C19.6 16.1 18.5 17.2 17.2 17.2H4.8M7.8 14.4L4.8 17.2L7.8 20"]], OPT)
const Snooze = svgGlyph('DreamdiverSnooze', [["path","M12 19.6A7.6 7.6 0 1 1 19.6 12M12 7.6V12L14.6 13.6M18 14.2V20.2M15.4 16.8L18 14.2L20.6 16.8"],["circle",{"cx":12,"cy":12,"r":1,"fill":"currentColor"}]], OPT)
const StickyNote = svgGlyph('DreamdiverStickyNote', [["path","M6.2 4.4H17.8C18.8 4.4 19.6 5.2 19.6 6.2V14.4L14.4 19.6H6.2C5.2 19.6 4.4 18.8 4.4 17.8V6.2C4.4 5.2 5.2 4.4 6.2 4.4Z"],["path","M14.4 19.6V14.4H19.6"]], OPT)
const Sunrise = svgGlyph('DreamdiverSunrise', [["path","M12 4V9.4M9.4 6.6L12 4L14.6 6.6M5.2 10.6L6.6 12M18.8 10.6L17.4 12M3.6 16.8H7.8A4.2 4.2 0 0 1 16.2 16.8H20.4M3.6 19.8H20.4"]], OPT)
const Timer = svgGlyph('DreamdiverTimer', [["path","M9.6 4H14.4M12 4V6.6M17.2 8.2L19 6.4"],["circle",{"cx":12,"cy":13.2,"r":6.6}],["path","M12 13.2L15 10.2"],["circle",{"cx":12,"cy":13.2,"r":1,"fill":"currentColor"}]], OPT)
const Activity = svgGlyph('DreamdiverActivity', [["path","M3.4 12H6.4L9.4 5.6L14.6 18.4L17.6 12H20.6"]], OPT)
const Apple = svgGlyph('DreamdiverApple', [["path","M12 8.6C10.5 7.4 8.2 7.4 6.6 8.8C4.6 10.6 4.6 14.2 6.8 17.6C7.9 19.2 9.4 20 10.8 19.4C11.6 19 12.4 19 13.2 19.4C14.6 20 16.1 19.2 17.2 17.6C19.4 14.2 19.4 10.6 17.4 8.8C15.8 7.4 13.5 7.4 12 8.6Z"],["path","M12 8.4C12 6.2 13 4.6 14.8 4C14.8 6 13.8 7.4 12 8.4Z"]], OPT)
const Baby = svgGlyph('DreamdiverBaby', [["circle",{"cx":12,"cy":12.6,"r":6.8}],["path","M5.2 11.4C4 11.4 3.4 12.2 3.4 13.1C3.4 14 4 14.8 5.2 14.8M18.8 11.4C20 11.4 20.6 12.2 20.6 13.1C20.6 14 20 14.8 18.8 14.8M11.6 5.8C11.2 4.4 12.6 3.6 14 4.2M9.6 15.6C10.8 16.8 13.2 16.8 14.4 15.6"],["circle",{"cx":9.6,"cy":12,"r":0.9,"fill":"currentColor"}],["circle",{"cx":14.4,"cy":12,"r":0.9,"fill":"currentColor"}]], OPT)
const Banknote = svgGlyph('DreamdiverBanknote', [["rect",{"x":3.6,"y":6.4,"width":16.8,"height":11.2,"rx":2}],["circle",{"cx":12,"cy":12,"r":2.4}],["path","M6.6 9.8V14.2M17.4 9.8V14.2"]], OPT)
const Bath = svgGlyph('DreamdiverBath', [["path","M3.4 12H20.6M4.8 12V15.8C4.8 17.5 6.2 18.8 7.9 18.8H16.1C17.8 18.8 19.2 17.5 19.2 15.8V12M7.6 18.8L6.8 20.4M16.4 18.8L17.2 20.4"],["path","M6 12V6.6A2.2 2.2 0 0 1 10.4 6.6V7.6M8.8 7.6H12"]], OPT)
const Beer = svgGlyph('DreamdiverBeer', [["path","M5.4 9.6V17.6C5.4 18.7 6.3 19.6 7.4 19.6H14.2C15.3 19.6 16.2 18.7 16.2 17.6V9.6"],["path","M16.2 11.4H18.2C19.3 11.4 20 12.2 20 13.3V15.3C20 16.4 19.3 17.2 18.2 17.2H16.2"],["path","M5.4 9.6C4.6 9.2 4.4 7.8 5.6 7.2C6 5.6 7.8 4.8 9.2 5.6C10.2 4.2 12.6 4.2 13.4 5.8C15.2 5.6 16.8 7.2 16.2 9.6Z"],["path","M9 12.4V16.8M12.6 12.4V16.8"]], OPT)
const Bike = svgGlyph('DreamdiverBike', [["circle",{"cx":6.4,"cy":15.8,"r":3.2}],["circle",{"cx":17.6,"cy":15.8,"r":3.2}],["path","M6.4 15.8L9.6 10.4H15.2L11.6 15.8ZM11.6 15.8L9 7.8H7M17.6 15.8L14.4 6.8H17.2"]], OPT)
const Bird = svgGlyph('DreamdiverBird', [["path","M16.8 8.2C16.8 6 15.1 4.4 13 4.4C10.8 4.4 9.4 6 9 8.4L4 14.8H9.2C13.6 14.8 16.8 12.2 16.8 8.2Z"],["path","M16.8 7.4L20 8.2L16.6 9.6M10.4 14.8V19.4M13.6 14.2V19.4M8.4 19.4H15.8"],["circle",{"cx":13.6,"cy":7.4,"r":0.85,"fill":"currentColor"}]], OPT)
const Briefcase = svgGlyph('DreamdiverBriefcase', [["path","M8.8 7.4V5.6C8.8 4.7 9.5 4 10.4 4H13.6C14.5 4 15.2 4.7 15.2 5.6V7.4"],["rect",{"x":3.8,"y":7.4,"width":16.4,"height":12,"rx":2}],["path","M3.8 12.8H20.2"],["circle",{"cx":12,"cy":12.8,"r":1.1,"fill":"currentColor"}]], OPT)
const Building = svgGlyph('DreamdiverBuilding', [["path","M3.4 19.6H20.6M4.8 19.6V5.6C4.8 4.6 5.6 3.8 6.6 3.8H13.4C14.4 3.8 15.2 4.6 15.2 5.6V19.6M15.2 10H18.4C19 10 19.6 10.6 19.6 11.2V19.6"],["path","M7.8 7.6H9M11 7.6H12.2M7.8 11.2H9M11 11.2H12.2M8.4 19.6V15.8A1.6 1.6 0 0 1 11.6 15.8V19.6"]], OPT)
const Cake = svgGlyph('DreamdiverCake', [["path","M3.6 19.6H20.4M4.8 19.6V12.2C4.8 11.1 5.7 10.2 6.8 10.2H17.2C18.3 10.2 19.2 11.1 19.2 12.2V19.6"],["path","M4.8 14.4C7.2 16 9.6 13.4 12 14.8C14.4 16.2 16.8 13.4 19.2 14.4M8.8 10.2V7.2M15.2 10.2V7.2"],["circle",{"cx":8.8,"cy":4.8,"r":0.95,"fill":"currentColor"}],["circle",{"cx":15.2,"cy":4.8,"r":0.95,"fill":"currentColor"}]], OPT)
const Car = svgGlyph('DreamdiverCar', [["path","M5.6 11.2L7.4 6.8C7.8 6 8.6 5.6 9.5 5.6H14.5C15.4 5.6 16.2 6 16.6 6.8L18.4 11.2"],["rect",{"x":3.8,"y":11.2,"width":16.4,"height":5.8,"rx":1.8}],["path","M6.4 17V19.4M17.6 17V19.4"],["circle",{"cx":7.2,"cy":14.1,"r":0.9,"fill":"currentColor"}],["circle",{"cx":16.8,"cy":14.1,"r":0.9,"fill":"currentColor"}]], OPT)
const Carrot = svgGlyph('DreamdiverCarrot', [["path","M4.8 19.2L9.4 9C10.4 7.4 12.6 7.2 14.2 8.8L15.2 9.8C16.8 11.4 16.6 13.6 15 14.6Z"],["path","M8.8 11.2L11.2 13.6M14.4 8.8L15.2 4.2M15.2 9.6L19.8 8.8M14.8 9.2L18.2 5.8"]], OPT)
const Cat = svgGlyph('DreamdiverCat', [["path","M6.3 4.4L9.3 6.3C10.1 6 10.9 6 11.7 6.3L14.7 4.4L14.3 8.8C14.2 9.9 13.8 10.8 13.3 11.8C14.3 13 15.2 14.8 15.2 17C15.2 18.5 14.4 19.4 13.2 19.4H8C7 19.4 6.3 18.9 6.1 18C5.7 16 6.1 14 7.3 12.4C7.1 11.6 6.5 10.6 6.7 8.8Z"],["path","M15.2 17.8C17.6 17.8 18.7 16 18.3 13.8C18 12.4 16.9 12 16.4 12.9"]], OPT)
const Coffee = svgGlyph('DreamdiverCoffee', [["path","M4.4 9.2H16.2V14.4C16.2 17.4 13.8 19.6 10.3 19.6C6.8 19.6 4.4 17.4 4.4 14.4Z"],["path","M16.2 10.6H18.2C19.4 10.6 20.2 11.4 20.2 12.6C20.2 13.8 19.4 14.8 18.2 14.8H16.2M8.4 4.4C8.4 5.8 9.4 6 9.4 7.2M12.2 4.4C12.2 5.8 13.2 6 13.2 7.2"]], OPT)
const Compass = svgGlyph('DreamdiverCompass', [["circle",{"cx":12,"cy":12,"r":8}],["path","M14.8 9.2L13.4 13.4L9.2 14.8L10.6 10.6Z"],["circle",{"cx":12,"cy":12,"r":0.95,"fill":"currentColor"}]], OPT)
const CookingPot = svgGlyph('DreamdiverCookingPot', [["path","M3.4 10.8H20.6M5.4 10.8V16.8C5.4 18.3 6.6 19.6 8.2 19.6H15.8C17.4 19.6 18.6 18.3 18.6 16.8V10.8"],["path","M6.2 8.2H17.8M9.8 8.2V6.2C9.8 5.4 10.4 4.8 11.2 4.8H12.8C13.6 4.8 14.2 5.4 14.2 6.2V8.2"]], OPT)
const Dog = svgGlyph('DreamdiverDog', [["path","M7.2 7.6C7.2 6 8.6 5.2 12 5.2C15.4 5.2 16.8 6 16.8 7.6V14.8C16.8 17.6 14.8 19.4 12 19.4C9.2 19.4 7.2 17.6 7.2 14.8Z"],["path","M7.2 7.6C4.8 8.4 3.6 10.8 4 14.2C4.2 15.2 5.4 15.4 6.2 14.6L7.2 13.2M16.8 7.6C19.2 8.4 20.4 10.8 20 14.2C19.8 15.2 18.6 15.4 17.8 14.6L16.8 13.2M12 15.2V17.4"],["circle",{"cx":9.8,"cy":10.8,"r":0.85,"fill":"currentColor"}],["circle",{"cx":14.2,"cy":10.8,"r":0.85,"fill":"currentColor"}],["circle",{"cx":12,"cy":14,"r":1.05,"fill":"currentColor"}]], OPT)
const Droplet = svgGlyph('DreamdiverDroplet', [["path","M12 4C9.2 7.6 6.2 10.8 6.2 14A5.8 5.8 0 0 0 17.8 14C17.8 10.8 14.8 7.6 12 4Z"],["path","M9.6 14.4C9.6 15.8 10.5 16.8 11.8 17"]], OPT)
const Fish = svgGlyph('DreamdiverFish', [["path","M8.2 12C10.2 8.2 13.6 6.8 17 7.4C18.8 7.8 20 9.6 20.4 12C20 14.4 18.8 16.2 17 16.6C13.6 17.2 10.2 15.8 8.2 12Z"],["path","M8.2 12L4 8.2V15.8Z"],["circle",{"cx":16.2,"cy":11.2,"r":0.9,"fill":"currentColor"}]], OPT)
const Flame = svgGlyph('DreamdiverFlame', [["path","M12.2 3.8C15.8 7.4 18.4 10.6 18.4 14.2A6.4 6.4 0 0 1 5.6 14.2C5.6 11.4 7.2 9.2 8.8 7.6C8.8 9.2 9.4 10 10.4 10.4C10.4 7.8 11 5.6 12.2 3.8Z"],["path","M12 19.6C10.4 19.6 9.4 18.4 9.4 16.8C9.4 15.6 10.4 14.4 12 13.2C13.6 14.4 14.6 15.6 14.6 16.8C14.6 18.4 13.6 19.6 12 19.6Z"]], OPT)
const Footprints = svgGlyph('DreamdiverFootprints', [["path","M6.2 12.2C5.2 9.4 5.4 5.4 7.4 4.6C9.4 3.8 10.6 6.8 9.6 12.2Z"],["path","M6.4 14.6H9.4C9.4 16.2 8.8 17.2 7.8 17.2C6.8 17.2 6.4 16.2 6.4 14.6Z"],["path","M14.4 14.8C13.4 9.4 14.6 6.4 16.6 7.2C18.6 8 18.8 12 17.8 14.8Z"],["path","M14.6 17.2H17.6C17.6 18.8 17.2 19.8 16.2 19.8C15.2 19.8 14.6 18.8 14.6 17.2Z"]], OPT)
const Gamepad = svgGlyph('DreamdiverGamepad', [["path","M6.4 6.6H17.6C19.4 6.6 20.6 8.2 20.6 10.4L20 15.2C19.8 16.8 18.6 17.8 17.2 17.4L14.4 15H9.6L6.8 17.4C5.4 17.8 4.2 16.8 4 15.2L3.4 10.4C3.4 8.2 4.6 6.6 6.4 6.6Z"],["path","M8.2 9V12.6M6.4 10.8H10"],["circle",{"cx":14.6,"cy":11.8,"r":0.95,"fill":"currentColor"}],["circle",{"cx":17,"cy":9.8,"r":0.95,"fill":"currentColor"}]], OPT)
const Gift = svgGlyph('DreamdiverGift', [["rect",{"x":3.8,"y":8.8,"width":16.4,"height":3.6,"rx":1}],["path","M5.2 12.4V18C5.2 19 6 19.8 7 19.8H17C18 19.8 18.8 19 18.8 18V12.4M12 8.8V19.8"],["path","M12 8.8H8.4A2.3 2.1 0 1 1 10.7 6.7C11.4 7.3 12 8.8 12 8.8ZM12 8.8H15.6A2.3 2.1 0 1 0 13.3 6.7C12.6 7.3 12 8.8 12 8.8Z"]], OPT)
const GraduationCap = svgGlyph('DreamdiverGraduationCap', [["path","M3.4 9.6L12 5.4L20.6 9.6L12 13.8Z"],["path","M7 11.4V16.2C8.8 17.8 15.2 17.8 17 16.2V11.4M19.8 10V16.8"]], OPT)
const Guitar = svgGlyph('DreamdiverGuitar', [["path","M7.4 11.8C5.2 11.8 4 13.6 4.4 16C4.8 18.4 7 19.8 9.2 19.4C11.4 19 12.4 17.4 12.2 15.4C13.4 14.8 14 13.4 13.2 11.8C12.4 10.4 10.6 10.2 9.4 11.4Z"],["path","M12.6 11.4L17.4 6.6M16.2 5.4L18.6 4L20 5.4L18.6 7.8Z"],["circle",{"cx":8.6,"cy":15.4,"r":1.05,"fill":"currentColor"}]], OPT)
const Hammer = svgGlyph('DreamdiverHammer', [["path","M8.8 7C12 4 15.4 6.4 19.2 10.4L16.4 13.2L13 9.8C11.4 8.2 10.2 8.2 8.8 7Z"],["path","M11.6 10.4L4.8 17.2C4.2 17.8 4.2 18.6 4.8 19.2C5.4 19.8 6.2 19.8 6.8 19.2L13.6 12.4"]], OPT)
const Headphones = svgGlyph('DreamdiverHeadphones', [["path","M4.4 13.6V12A7.6 7.6 0 0 1 19.6 12V13.6"],["rect",{"x":4.2,"y":13.4,"width":3.4,"height":6,"rx":1.5}],["rect",{"x":16.4,"y":13.4,"width":3.4,"height":6,"rx":1.5}]], OPT)
const HeartPulse = svgGlyph('DreamdiverHeartPulse', [["path","M12 19.6C8.8 17 4 13.6 4 9.2A4.2 4.2 0 0 1 12 7.2A4.2 4.2 0 0 1 20 9.2C20 13.6 15.2 17 12 19.6Z"],["path","M5.2 12H8.4L10 9.6L12.4 14.6L14 12H18.8"]], OPT)
const Lamp = svgGlyph('DreamdiverLamp', [["path","M7.6 4.4H16.4L19.4 12.6H4.6Z"],["path","M12 12.6V19.6M7.6 19.6H16.4M15.4 12.6V15.6"]], OPT)
const Laptop = svgGlyph('DreamdiverLaptop', [["path","M5.2 15.4V7.2C5.2 6.1 6.1 5.2 7.2 5.2H16.8C17.9 5.2 18.8 6.1 18.8 7.2V15.4"],["path","M3.2 15.4H20.8L19.6 18.4C19.4 18.8 18.9 19 18.4 19H5.6C5.1 19 4.6 18.8 4.4 18.4Z"]], OPT)
const Leaf = svgGlyph('DreamdiverLeaf', [["path","M6.4 17.6C5.8 11.4 9.6 5.4 18.8 4.8C18.6 13.8 13 18.4 6.4 17.6Z"],["path","M4.4 19.6C7.6 16.4 10.8 13.2 14.8 9.2"]], OPT)
const Library = svgGlyph('DreamdiverLibrary', [["path","M3.4 19.6H20.6"],["rect",{"x":4.2,"y":4.6,"width":3.8,"height":15,"rx":0.8}],["rect",{"x":8,"y":7.4,"width":3.8,"height":12.2,"rx":0.8}],["path","M13.6 6.6L17 5.8L20 19.6H16.6Z"]], OPT)
const Luggage = svgGlyph('DreamdiverLuggage', [["path","M9.6 7.4V5C9.6 4.3 10.2 3.8 10.9 3.8H13.1C13.8 3.8 14.4 4.3 14.4 5V7.4"],["rect",{"x":6,"y":7.4,"width":12,"height":11.6,"rx":2}],["path","M9.8 10.4V16M14.2 10.4V16M8.2 19V20.6M15.8 19V20.6"]], OPT)
const Map = svgGlyph('DreamdiverMap', [["path","M4 6.4L9.2 4.6L14.8 6.6L20 4.8V17.6L14.8 19.4L9.2 17.4L4 19.2Z"],["path","M9.2 4.6V17.4M14.8 6.6V19.4"]], OPT)
const Mountain = svgGlyph('DreamdiverMountain', [["path","M3.4 18.8L9.6 6.2L13.4 13.6L16 9.8L20.6 18.8Z"],["path","M7.4 10.8L9.6 12.2L11.6 10.2"]], OPT)
const Music = svgGlyph('DreamdiverMusic', [["path","M9.2 16.8V6.2L18.8 4.4V14.8M9.2 9.6L18.8 7.8"],["circle",{"cx":6.8,"cy":17.2,"r":2.4}],["circle",{"cx":16.4,"cy":15.2,"r":2.4}]], OPT)
const Notebook = svgGlyph('DreamdiverNotebook', [["rect",{"x":5.8,"y":4,"width":13.4,"height":16,"rx":2}],["path","M3.8 8H7.4M3.8 12H7.4M3.8 16H7.4M10.4 9H16M10.4 12.6H16M10.4 16H14"]], OPT)
const Paintbrush = svgGlyph('DreamdiverPaintbrush', [["path","M11 11.2L17.8 4.6C18.4 4 19.3 4.2 19.6 4.8C19.8 5.3 19.6 5.9 19.1 6.4L12.8 13.2"],["path","M11 11.2C8.4 11 6.6 12.8 6.6 15.2C6.6 17.2 5.6 18.6 4.4 19.2C7.8 19.6 11.4 18.8 12.6 16.2C13.2 14.8 13.2 13.8 12.8 13.2Z"]], OPT)
const PalmTree = svgGlyph('DreamdiverPalmTree', [["path","M11.6 19.4C11.4 15.6 11.8 12 13 8.8M7.6 19.4H16.4"],["path","M4.6 12.2C6.6 9.2 10 7.6 13 8.8C16 7 18.8 7.8 20.2 10.6M4.4 6.6C7 5.2 10.4 5.8 13 8.8C15.8 9.8 17.8 11.8 18.4 14.4M13 8.8C13.2 5.6 15.2 4.2 17.8 4.4"]], OPT)
const PartyPopper = svgGlyph('DreamdiverPartyPopper', [["path","M8.6 9.8L14.2 15.4L4.8 19.2Z"],["path","M6.8 13.8L10.2 17.2M13.6 10.2C15 7.4 17 6.4 19.4 6.6M16 13.4C17.8 12.8 19.2 13.2 20 14.4"],["circle",{"cx":12,"cy":5.4,"r":0.95,"fill":"currentColor"}],["circle",{"cx":18.6,"cy":10,"r":0.95,"fill":"currentColor"}]], OPT)
const PawPrint = svgGlyph('DreamdiverPawPrint', [["path","M8.2 15.4C8.8 13.2 10.4 12.2 12 12.2C13.6 12.2 15.2 13.2 15.8 15.4C16.6 17.8 15.4 19.6 13.6 19.2C12.6 19 11.4 19 10.4 19.2C8.6 19.6 7.4 17.8 8.2 15.4Z"],["circle",{"cx":5.6,"cy":11,"r":1.55}],["circle",{"cx":9.4,"cy":7,"r":1.65}],["circle",{"cx":14.6,"cy":7,"r":1.65}],["circle",{"cx":18.4,"cy":11,"r":1.55}]], OPT)
const PenTool = svgGlyph('DreamdiverPenTool', [["path","M4.2 4.2L13.8 6.4L16.4 12.4L12.4 16.4L6.4 13.8ZM16.4 12.4L19.8 15.8L15.8 19.8L12.4 16.4M4.2 4.2L9.8 9.8"],["circle",{"cx":10.8,"cy":10.8,"r":1.15,"fill":"currentColor"}]], OPT)
const PineTree = svgGlyph('DreamdiverPineTree', [["path","M12 3.6L16.2 8.4H13.8L18 12.8H15.4L19.2 17H4.8L8.6 12.8H6L10.2 8.4H7.8Z"],["path","M12 17V20.4M9.2 20.4H14.8"]], OPT)
const Pizza = svgGlyph('DreamdiverPizza', [["path","M8 5A14.2 14.2 0 0 1 19 16L5.2 18.8Z"],["path","M7.4 7.8A11.4 11.4 0 0 1 16.2 16.6"],["circle",{"cx":9.8,"cy":12.4,"r":0.95,"fill":"currentColor"}],["circle",{"cx":12.8,"cy":15,"r":0.95,"fill":"currentColor"}]], OPT)
const Plane = svgGlyph('DreamdiverPlane', [["path","M12 3.8V19M12 8.2L20.4 13.6V15.4L12 12.8L3.6 15.4V13.6ZM8.6 19.6L12 17.8L15.4 19.6"]], OPT)
const Puzzle = svgGlyph('DreamdiverPuzzle', [["path","M6.6 8H9.1A2 2 0 1 1 11.9 8H14.4C15.4 8 16.2 8.8 16.2 9.8V12.2A2 2 0 1 1 16.2 15V17.4C16.2 18.4 15.4 19.2 14.4 19.2H6.6C5.6 19.2 4.8 18.4 4.8 17.4V15A1.9 1.9 0 1 0 4.8 12.2V9.8C4.8 8.8 5.6 8 6.6 8Z"]], OPT)
const Rocket = svgGlyph('DreamdiverRocket', [["path","M19.8 4.2C16.2 4.2 12.6 5.8 9.6 8.8L7.4 11L13 16.6L15.2 14.4C18.2 11.4 19.8 7.8 19.8 4.2Z"],["path","M8.6 9.8H5.2L3.6 11.6L7.4 12.6M14.2 15.4V18.8L12.4 20.4L11.4 16.6M8.2 15.8L5.2 18.8"],["circle",{"cx":14.2,"cy":9.8,"r":1.1,"fill":"currentColor"}]], OPT)
const Scissors = svgGlyph('DreamdiverScissors', [["circle",{"cx":7,"cy":7.4,"r":2.6}],["circle",{"cx":7,"cy":16.6,"r":2.6}],["path","M9.2 9L19.8 16.6M9.2 15L19.8 7.4"],["circle",{"cx":13.4,"cy":12,"r":0.85,"fill":"currentColor"}]], OPT)
const Ship = svgGlyph('DreamdiverShip', [["path","M6 11.8V8.2C6 7.4 6.6 6.8 7.4 6.8H16.6C17.4 6.8 18 7.4 18 8.2V11.8M9.4 6.8V4.4H13.6V6.8"],["path","M3.8 11.8H20.2L18 16.6H6Z"],["path","M3.4 19.6C5.2 18.6 6.8 18.6 8.6 19.6C10.4 20.6 12 18.6 13.8 19.6C15.6 20.6 17.2 18.6 20.6 19.6"]], OPT)
const Shirt = svgGlyph('DreamdiverShirt', [["path","M9 5C10.8 7.2 13.2 7.2 15 5L19.8 7.4L18.4 11.6L16.4 10.8V18C16.4 18.9 15.7 19.6 14.8 19.6H9.2C8.3 19.6 7.6 18.9 7.6 18V10.8L5.6 11.6L4.2 7.4Z"]], OPT)
const ShoppingBag = svgGlyph('DreamdiverShoppingBag', [["path","M5.4 8.6H18.6L19.6 17.8C19.7 18.8 18.9 19.6 17.9 19.6H6.1C5.1 19.6 4.3 18.8 4.4 17.8Z"],["path","M8.8 8.6V6.8A3.2 3.2 0 0 1 15.2 6.8V8.6"]], OPT)
const Smile = svgGlyph('DreamdiverSmile', [["circle",{"cx":12,"cy":12,"r":8}],["path","M8.6 14.2C9.6 15.8 14.4 15.8 15.4 14.2"],["circle",{"cx":9.2,"cy":10,"r":0.95,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":10,"r":0.95,"fill":"currentColor"}]], OPT)
const Snowflake = svgGlyph('DreamdiverSnowflake', [["path","M12 3.8V20.2M4.8 7.9L19.2 16.1M19.2 7.9L4.8 16.1M9.8 5.6L12 7.4L14.2 5.6M9.8 18.4L12 16.6L14.2 18.4M16.8 6.8L16.2 9.4L18.8 10.4M18.8 13.6L16.2 14.6L16.8 17.2M7.2 6.8L7.8 9.4L5.2 10.4M5.2 13.6L7.8 14.6L7.2 17.2"]], OPT)
const Sofa = svgGlyph('DreamdiverSofa', [["path","M5.8 11.4V7.6C5.8 6.4 6.8 5.4 8 5.4H16C17.2 5.4 18.2 6.4 18.2 7.6V11.4M12 5.4V13.8"],["path","M3.6 12.6C3.6 11.6 4.4 10.8 5.4 10.8C6.4 10.8 7 11.6 7 12.6V13.8H17V12.6C17 11.6 17.6 10.8 18.6 10.8C19.6 10.8 20.4 11.6 20.4 12.6V17.4H3.6ZM5.8 17.4V19.6M18.2 17.4V19.6"]], OPT)
const Sprout = svgGlyph('DreamdiverSprout', [["path","M6.6 19.6H17.4M12 19.6V11.2"],["path","M12 14.2C8.6 14.2 6 12.2 5.8 8.8C9 8.6 11.4 10.4 12 14.2Z"],["path","M12 11.4C12.6 7.4 15 5 18.8 4.8C18.6 8.6 16 11.2 12 11.4Z"]], OPT)
const Stethoscope = svgGlyph('DreamdiverStethoscope', [["path","M5.4 4.2H4V8.8A3.8 3.8 0 0 0 11.6 8.8V4.2H10.2M7.8 12.6V15.4A4.4 4.4 0 0 0 16.6 15.4V12.4"],["circle",{"cx":16.6,"cy":10.4,"r":2}],["circle",{"cx":16.6,"cy":10.4,"r":0.8,"fill":"currentColor"}]], OPT)
const Tent = svgGlyph('DreamdiverTent', [["path","M3.4 19.2H20.6M4.8 19.2L12 5.4L19.2 19.2M10.4 3.6L12 5.4L13.6 3.6M9.4 19.2L12 13.6L14.6 19.2"]], OPT)
const Train = svgGlyph('DreamdiverTrain', [["rect",{"x":6.2,"y":4.2,"width":11.6,"height":13.2,"rx":2.2}],["path","M6.2 11.2H17.8M9 17.4L6.4 20.4M15 17.4L17.6 20.4"],["circle",{"cx":9.2,"cy":14.4,"r":0.95,"fill":"currentColor"}],["circle",{"cx":14.8,"cy":14.4,"r":0.95,"fill":"currentColor"}]], OPT)
const Tv = svgGlyph('DreamdiverTv', [["rect",{"x":3.8,"y":7.8,"width":16.4,"height":10.6,"rx":2}],["path","M8.4 4.4L12 7.8L15.6 4.4M7.8 18.4L6.6 20.2M16.2 18.4L17.4 20.2"]], OPT)
const Waves = svgGlyph('DreamdiverWaves', [["path","M3.6 7.4C5.4 5.8 7.2 5.8 9 7.4C10.8 9 12.6 9 14.4 7.4C16.2 5.8 18 5.8 20.4 7.4M3.6 12.4C5.4 10.8 7.2 10.8 9 12.4C10.8 14 12.6 14 14.4 12.4C16.2 10.8 18 10.8 20.4 12.4M3.6 17.4C5.4 15.8 7.2 15.8 9 17.4C10.8 19 12.6 19 14.4 17.4C16.2 15.8 18 15.8 20.4 17.4"]], OPT)
const Wine = svgGlyph('DreamdiverWine', [["path","M7.6 4.2H16.4V8.8A4.4 4.4 0 0 1 7.6 8.8ZM7.8 8.8H16.2M12 13.2V19.6M8.2 19.6H15.8"]], OPT)
const Wrench = svgGlyph('DreamdiverWrench', [["path","M16.6 4.4A4.2 4.2 0 0 0 11.8 9.8L5 16.6A1.7 1.7 0 0 0 7.4 19L14.2 12.2A4.2 4.2 0 0 0 19.6 7.4L16.6 10.4L13.6 7.4Z"]], OPT)

const Bread = svgGlyph('DreamdiverBread', [["path","M7 19.4H17C18 19.4 18.8 18.6 18.8 17.6V11.6C20 10.8 20.4 9.8 20.4 8.6C20.4 6 16.8 4.4 12 4.4S3.6 6 3.6 8.6C3.6 9.8 4 10.8 5.2 11.6V17.6C5.2 18.6 6 19.4 7 19.4Z"],["path","M8.8 10.8L11.2 8.4M12.8 11.8L15.2 9.4"]], OPT)
const Grains = svgGlyph('DreamdiverGrains', [["path","M12 20.4V17.2M12 17.2C8.4 17.2 6.8 15.2 6.4 12.2C7.8 12.2 9.2 12.8 10 13.4C8.2 12 7.2 10 7.4 7.4C8.8 7.6 10 8.4 10.6 9.2C10.2 6.4 10.8 4.6 12 3.4C13.2 4.6 13.8 6.4 13.4 9.2C14 8.4 15.2 7.6 16.6 7.4C16.8 10 15.8 12 14 13.4C14.8 12.8 16.2 12.2 17.6 12.2C17.2 15.2 15.6 17.2 12 17.2Z"],["path","M10.4 9L12 10.8L13.6 9M9.8 13.2L12 15L14.2 13.2"]], OPT)
const Cheese = svgGlyph('DreamdiverCheese', [["path","M4.2 11.8L13.6 5.4C17.2 5.4 19.8 7.8 19.8 11.4V17C19.8 18 19 18.8 18 18.8H6C5 18.8 4.2 18 4.2 17Z"],["path","M4.2 11.8H19.8"],["circle",{"cx":9.6,"cy":15.3,"r":1.45}],["circle",{"cx":15.4,"cy":15.3,"r":0.9,"fill":"currentColor"}]], OPT)
const Egg = svgGlyph('DreamdiverEgg', [["path","M18.8 14.2C18.8 17.8 16 20.2 12 20.2S5.2 17.8 5.2 14.2C5.2 10.6 8.4 3.8 12 3.8S18.8 10.6 18.8 14.2Z"],["path","M9 13.4C9 15.4 10 16.8 11.4 17.2"]], OPT)
const Energy = svgGlyph('DreamdiverEnergy', [["path","M13.6 4L5.6 13H11.2L10.4 20L18.4 11H12.8Z"]], OPT)
const Dna = svgGlyph('DreamdiverDna', [["path","M6.6 3.8C6.6 8.4 8.6 10 12 12S17.4 15.6 17.4 20.2M17.4 3.8C17.4 8.4 15.4 10 12 12S6.6 15.6 6.6 20.2M7.4 7H16.6M7.4 17H16.6"]], OPT)
const Science = svgGlyph('DreamdiverScience', [["path","M8.4 4H15.6M9.8 4V10L4.8 17.4C4.2 18.4 4.8 19.8 6 19.8H18C19.2 19.8 19.8 18.4 19.2 17.4L14.2 10V4M6.8 14.8H17.2"]], OPT)
const Run = svgGlyph('DreamdiverRun', [["circle",{"cx":15.4,"cy":5.6,"r":2}],["path","M4.6 11.6L8.6 8.6L12.8 9.6L16.4 12.2L19.6 11.8M12.8 9.6L10.6 14L15.2 16.4L16.4 20.2M10.6 14L7.6 18.4L4.2 19.6"]], OPT)
const Male = svgGlyph('DreamdiverMale', [["circle",{"cx":9.2,"cy":14.8,"r":4.8}],["path","M12.6 11.4L19.4 4.6M14.4 4.6H19.4V9.6"]], OPT)
const Female = svgGlyph('DreamdiverFemale', [["circle",{"cx":12,"cy":8.8,"r":4.8}],["path","M12 13.6V20.2M8.8 17.4H15.2"]], OPT)
const Nonbinary = svgGlyph('DreamdiverNonbinary', [["circle",{"cx":12,"cy":15.4,"r":4.6}],["path","M12 10.8V3.6M9.2 4.6L14.8 7.8M9.2 7.8L14.8 4.6"]], OPT)
const Keyboard = svgGlyph('DreamdiverKeyboard', [["rect",{"x":3.6,"y":6.4,"width":16.8,"height":11.2,"rx":2}],["path","M7.6 10.4H8.6M11.5 10.4H12.5M15.4 10.4H16.4M8 14.2H16"]], OPT)
const Barcode = svgGlyph('DreamdiverBarcode', [["path","M3.6 8.4V6.2C3.6 5.3 4.3 4.6 5.2 4.6H7.2M16.8 4.6H18.8C19.7 4.6 20.4 5.3 20.4 6.2V8.4M20.4 15.6V17.8C20.4 18.7 19.7 19.4 18.8 19.4H16.8M7.2 19.4H5.2C4.3 19.4 3.6 18.7 3.6 17.8V15.6"],["path","M7.8 8.4V15.6M12 8.4V15.6M16.2 8.4V15.6"]], OPT)
const Sort = svgGlyph('DreamdiverSort', [["path","M4 6.4H12.8M4 10.4H10.6M4 14.4H8.4M16.4 6.4V18.4M13.2 15.2L16.4 18.4L19.6 15.2"]], OPT)
const Temperature = svgGlyph('DreamdiverTemperature', [["path","M9.6 13.2V6.2A2.4 2.4 0 0 1 14.4 6.2V13.2A3.9 3.9 0 1 1 9.6 13.2Z"],["path","M12 10V16.6"],["circle",{"cx":12,"cy":16.8,"r":1.15,"fill":"currentColor"}]], OPT)
const Ban = svgGlyph('DreamdiverBan', [["circle",{"cx":12,"cy":12,"r":8}],["path","M6.4 6.4L17.6 17.6"]], OPT)
const Volume = svgGlyph('DreamdiverVolume', [["path","M5.2 9.2H7.6L12.2 5.4V18.6L7.6 14.8H5.2C4.4 14.8 3.8 14.2 3.8 13.4V10.6C3.8 9.8 4.4 9.2 5.2 9.2Z"],["path","M15 9.2A4 4 0 0 1 15 14.8M17.6 6.8A7.2 7.2 0 0 1 17.6 17.2"]], OPT)
const Mute = svgGlyph('DreamdiverMute', [["path","M5.2 9.2H7.6L12.2 5.4V18.6L7.6 14.8H5.2C4.4 14.8 3.8 14.2 3.8 13.4V10.6C3.8 9.8 4.4 9.2 5.2 9.2Z"],["path","M15.4 9.6L20 14.2M20 9.6L15.4 14.2"]], OPT)
const Candlestick = svgGlyph('DreamdiverCandlestick', [["path","M4.4 4.4V19.4H19.8"],["rect",{"x":8.2,"y":10.2,"width":3.8,"height":5.2,"rx":1.1}],["path","M10.1 7.2V10.2M10.1 15.4V17.4"],["rect",{"x":15.2,"y":6.6,"width":3.8,"height":5.4,"rx":1.1}],["path","M17.1 4.4V6.6M17.1 12V15.4"]], OPT)
const Cpu = svgGlyph('DreamdiverCpu', [["rect",{"x":6.6,"y":6.6,"width":10.8,"height":10.8,"rx":2}],["circle",{"cx":12,"cy":12,"r":1.55,"fill":"currentColor"}],["path","M9.6 3.8V6.6M14.4 3.8V6.6M9.6 17.4V20.2M14.4 17.4V20.2M3.8 9.6H6.6M3.8 14.4H6.6M17.4 9.6H20.2M17.4 14.4H20.2"]], OPT)
const Queue = svgGlyph('DreamdiverQueue', [["rect",{"x":3.1,"y":4.2,"width":3.2,"height":6,"rx":1.2}],["rect",{"x":10.4,"y":4.2,"width":3.2,"height":6,"rx":1.2}],["rect",{"x":17.7,"y":4.2,"width":3.2,"height":6,"rx":1.2}],["path","M3.8 16.8H19.8M17 14.2L19.8 16.8L17 19.4"]], OPT)
const Feature = svgGlyph('DreamdiverFeature', [["rect",{"x":3.7,"y":7.4,"width":4.8,"height":4.8,"rx":1.3}],["rect",{"x":3.7,"y":15.8,"width":4.8,"height":4.8,"rx":1.3}],["rect",{"x":12.1,"y":15.8,"width":4.8,"height":4.8,"rx":1.3}],["rect",{"x":15.5,"y":3.6,"width":4.8,"height":4.8,"rx":1.3}]], OPT)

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
 * Sigrid original quiet editorial & poetic focus icon pack (1.35px butt-cap rounded-join strokes with crisp focal dots).
 * Pass to `<IconProvider pack={…}>` at the app root to switch `<Icon name="…" />` and all toolkit chrome.
 */
export const DREAMDIVER_ICONS: IconPack = {
  id: 'dreamdiver',
  label: 'Dreamdiver',
  icons: ICONS,
  chrome: CHROME,
}
