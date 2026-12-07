// Sigrid original Ghost in the Shell / industrial HUD icon pack (uniform 1.5px miter strokes, 45-degree chamfers and functional breathing gaps).
// Original Sigrid artwork (163 semantic meanings + 18 internal chrome glyphs, zero runtime dependencies).
// Imported only through `@acaprino/sigrid/icons-section9` so apps staying on `SIGRID_ICONS` pay zero bundle cost.
import { svgGlyph, type Glyph } from '../glyph'
import type { ChromeGlyphName, IconPack } from '../icon-pack'
import type { IconName } from '../../icons'

const Account = svgGlyph('Section9Account', [["path","M8 4.5H12.5L14 6V9L12.5 10.5H8L6.5 9V6Z"],["path","M4 19.5V16.5L7.5 13H13L16.5 16.5V19.5"]], { stroke: 1.5, sharp: true })
const AddDate = svgGlyph('Section9AddDate', [["path","M4 10V7.5L6 5.5H20V10H4M8 3.5V7.5M16 3.5V7.5"],["path","M4 10V18.5L5.5 20H18L20 18V10M12 12V18M9 15H15"]], { stroke: 1.5, sharp: true })
const AddUser = svgGlyph('Section9AddUser', [["path","M8 4.5H12.5L14 6V9L12.5 10.5H8L6.5 9V6Z"],["path","M4 19.5V16.5L7.5 13H13L16.5 16.5V19.5"],["path","M18.5 9V15M15.5 12H21.5"]], { stroke: 1.5, sharp: true })
const Ai = svgGlyph('Section9Ai', [["path","M5 8L7.5 5.5H16.5L19 8V16L16.5 18.5H7.5L5 16Z"],["path","M12 5.5V2.5M2.5 10.5V13.5M21.5 10.5V13.5M9 11V13M15 11V13"]], { stroke: 1.5, sharp: true })
const Alert = svgGlyph('Section9Alert', [["path","M11 4H13L20.5 18L19.5 19.5H4.5L3.5 18Z"],["path","M12 9V13.8M12 15.8V17.2"]], { stroke: 1.5, sharp: true })
const All = svgGlyph('Section9All', [["path","M4 7.6V6.1H5.5M4 13.1V11.6H5.5M4 18.6V17.1H5.5"],["path","M8.5 6.1H20M8.5 11.6H20M8.5 17.1H20"]], { stroke: 1.5, sharp: true })
const Animations = svgGlyph('Section9Animations', [["path","M6 5H20V17L18 19H4V7Z"],["path","M4 8.5H20M4 15.5H20M8 5V8.5M16 5V8.5M8 15.5V19M16 15.5V19"],["path","M10 9.6L14.5 12L10 14.4Z"]], { stroke: 1.5, sharp: true })
const Appearance = svgGlyph('Section9Appearance', [["path","M5.5 4.5H15.5L17.5 6.5V9.5H4V6Z"],["path","M17.5 7H20V11.5L12 13.5V16"],["path","M10 16H14V19L12.5 20.5H10Z"]], { stroke: 1.5, sharp: true })
const Archive = svgGlyph('Section9Archive', [["path","M5 9H19V17.5L17 19.5H5ZM3.5 8.5V6L5 4.5H20.5V8.5Z"],["path","M9.5 12.5H14.5"]], { stroke: 1.5, sharp: true })
const Attach = svgGlyph('Section9Attach', [["path","M16.5 8.5V16.5L13 20H9L5.5 16.5V7.5L9 4H13L15 6V15.5L13 17.5H10.5L9 16V8.5"]], { stroke: 1.5, sharp: true })
const Back = svgGlyph('Section9Back', [["path","M16 19L10.5 13.5L10.5 10.5L16 5"]], { stroke: 1.5, sharp: true })
const Bank = svgGlyph('Section9Bank', [["path","M3.5 9L12 3.8L20.5 9Z"],["path","M5.5 9V17.5M9.8 9V17.5M14.2 9V17.5M18.5 9V17.5M3.5 17.5H20.5M3 20H21"]], { stroke: 1.5, sharp: true })
const Bed = svgGlyph('Section9Bed', [["path","M3.5 6V19.5M3.5 15H20.5V19.5M20.5 15V11L19 9.5H10.5V15M3.5 11H8.5L10.5 13"]], { stroke: 1.5, sharp: true })
const Bold = svgGlyph('Section9Bold', [["path","M6 4.5H14L16.5 7V9.5L14 11.8H6Z"],["path","M6 11.8H15L17.5 14.2V17L15 19.5H6Z"]], { stroke: 1.5, sharp: true })
const Branch = svgGlyph('Section9Branch', [["path","M7 8.5V15.5M17 8.5V11L14.5 13.5H7"],["path","M5.5 4H8.5L9.5 5V7.5L8.5 8.5H5.5L4.5 7.5V5Z"],["path","M15.5 4H18.5L19.5 5V7.5L18.5 8.5H15.5L14.5 7.5V5Z"],["path","M5.5 15.5H8.5L9.5 16.5V19L8.5 20H5.5L4.5 19V16.5Z"]], { stroke: 1.5, sharp: true })
const Bug = svgGlyph('Section9Bug', [["path","M8.5 9H15.5V15.5L13.5 19H10.5L8.5 15.5Z"],["path","M9.5 5.5H14.5L15.5 9H8.5Z"],["path","M8.5 11H4.5M8.5 14.5H4.5M15.5 11H19.5M15.5 14.5H19.5M9.5 5.5L7.5 3.5M14.5 5.5L16.5 3.5"]], { stroke: 1.5, sharp: true })
const BulletList = svgGlyph('Section9BulletList', [["path","M4 7.6V6.1H5.5M4 13.1V11.6H5.5M4 18.6V17.1H5.5"],["path","M8.5 6.1H20M8.5 11.6H20M8.5 17.1H20"]], { stroke: 1.5, sharp: true })
const Calculator = svgGlyph('Section9Calculator', [["path","M7 3.5H17L18.5 5V19L17 20.5H7L5.5 19V5Z"],["path","M8 6.5H16V9.5H8ZM8.5 13H10.5M13.5 13H15.5M8.5 16.5H10.5M13.5 16.5H15.5"]], { stroke: 1.5, sharp: true })
const Camera = svgGlyph('Section9Camera', [["path","M4.5 7H8L9.5 4.5H14.5L16 7H19.5L21 8.5V18L19.5 19.5H4.5L3 18V8.5Z"],["circle",{cx:12,cy:13,r:3.3}]], { stroke: 1.5, sharp: true })
const Cart = svgGlyph('Section9Cart', [["path","M3 4.5H6L8.2 14.5H18.2L20.5 7.5H6.8"],["path","M8.5 17H10.5V19H8.5ZM16 17H18V19H16Z"]], { stroke: 1.5, sharp: true })
const ChangeIcon = svgGlyph('Section9ChangeIcon', [["path","M11.2 4H12.8L16 10.5H8Z"],["path","M6 14H10.5V18.5L9 20H4.5V15.5Z"],["circle",{cx:16.5,cy:17,r:3}]], { stroke: 1.5, sharp: true })
const Check = svgGlyph('Section9Check', [["path","M4 12.5L8.5 17H10.5L20 7.5"]], { stroke: 1.5, sharp: true })
const Chevron = svgGlyph('Section9Chevron', [["path","M8 5L13.5 10.5L13.5 13.5L8 19"]], { stroke: 1.5, sharp: true })
const ChevronDown = svgGlyph('Section9ChevronDown', [["path","M19 8L13.5 13.5L10.5 13.5L5 8"]], { stroke: 1.5, sharp: true })
const ChevronUp = svgGlyph('Section9ChevronUp', [["path","M5 16L10.5 10.5L13.5 10.5L19 16"]], { stroke: 1.5, sharp: true })
const Circle = svgGlyph('Section9Circle', [["circle",{cx:12,cy:12,r:8.2}]], { stroke: 1.5, sharp: true })
const ClearFilter = svgGlyph('Section9ClearFilter', [["path","M3.5 5.5V7L9.5 13V19.5H11.5L14.5 16.5V13L18 9.5M3.5 5.5H14.5"],["path","M17.5 4L20.5 7M20.5 4L17.5 7"]], { stroke: 1.5, sharp: true })
const Clock = svgGlyph('Section9Clock', [["path","M8 4H16L20 8V16L16 20H8L4 16V8Z"],["path","M12 7.3V12H16.2"]], { stroke: 1.5, sharp: true })
const Close = svgGlyph('Section9Close', [["path","M5.8 5.8L18.2 18.2M18.2 5.8L5.8 18.2"]], { stroke: 1.5, sharp: true })
const Code = svgGlyph('Section9Code', [["path","M8.5 7.5L4 12L8.5 16.5M15.5 7.5L20 12L15.5 16.5M13.8 5.5L10.2 18.5"]], { stroke: 1.5, sharp: true })
const Coins = svgGlyph('Section9Coins', [["path","M7 5H12.5L15 7.5V13L12.5 15.5H7L4.5 13V7.5Z"],["path","M14.5 8.5H17L19.5 11V16.5L17 19H11.5L9.5 17"]], { stroke: 1.5, sharp: true })
const Colors = svgGlyph('Section9Colors', [["path","M4 4.5H9.5V18L7.5 20H4Z"],["path","M11.5 5.5L15.5 7.5L12 15.5M15.5 11.5L20 14V15.5L15 19H10"],["path","M5.4 16.7H7.6"]], { stroke: 1.5, sharp: true })
const Column = svgGlyph('Section9Column', [["path","M6 4.5H10V17L7.5 19.5H3.5V7Z"],["path","M16.5 4.5H20.5V17L18 19.5H14V7Z"]], { stroke: 1.5, sharp: true })
const Comment = svgGlyph('Section9Comment', [["path","M6 4.5H20.5V13.5L18.5 15.5H10L5.5 19.5V15.5H3.5V7Z"]], { stroke: 1.5, sharp: true })
const Contacts = svgGlyph('Section9Contacts', [["path","M8 4.5H12.5L14 6V9L12.5 10.5H8L6.5 9V6Z"],["path","M4 19.5V16.5L7.5 13H13L16.5 16.5V19.5"],["path","M16 5.5H18.5L20 7V9L18.5 10.5H16M17 13.5H19L21 15.5V19"]], { stroke: 1.5, sharp: true })
const Copy = svgGlyph('Section9Copy', [["path","M8 6V4H16L20 8V16H18"],["path","M4 8H12L16 12V20H4Z"],["path","M12 8V12H16M7 16H13"]], { stroke: 1.5, sharp: true })
const Crop = svgGlyph('Section9Crop', [["path","M7 3.5V15.5L8.5 17H20.5M3.5 7H15.5L17 8.5V20.5"]], { stroke: 1.5, sharp: true })
const Crown = svgGlyph('Section9Crown', [["path","M3.5 16.5L4.5 7L9 11L12 5.5L15 11L19.5 7L20.5 16.5Z"],["path","M4.5 19.5H19.5"]], { stroke: 1.5, sharp: true })
const Cutlery = svgGlyph('Section9Cutlery', [["path","M5 3.5V9.5L7.5 11.5L10 9.5V3.5M7.5 3.5V20.5"],["path","M17.5 20.5V4H16L14.5 8V13H17.5"]], { stroke: 1.5, sharp: true })
const Data = svgGlyph('Section9Data', [["path","M7 4.5H17L19 6.5L17 8.5H7L5 6.5Z"],["path","M5 6.5V17.5L7 19.5H17L19 17.5V6.5"],["path","M5 12L7 14H17L19 12"]], { stroke: 1.5, sharp: true })
const Date = svgGlyph('Section9Date', [["path","M4 10V7.5L6 5.5H20V10H4M8 3.5V7.5M16 3.5V7.5"],["path","M4 10V18.5L5.5 20H18L20 18V10M8 13.2H10M14 13.2H16M8 17H10M14 17H16"]], { stroke: 1.5, sharp: true })
const DateTime = svgGlyph('Section9DateTime', [["path","M4 10V7.5L6 5.5H20V10H4M8 3.5V7.5M16 3.5V7.5"],["path","M4 10V18.5L5.5 20H11.7M20 10V11.5"],["path","M15 13.5H19L21 15.5V18.5L19 20.5H15L13 18.5V15.5Z"],["path","M17 15.2V17H18.8"]], { stroke: 1.5, sharp: true })
const Delete = svgGlyph('Section9Delete', [["path","M4 7H20M9 7V5.5L10.5 4H15V7"],["path","M6 7L7 18.5L8.5 20H15.5L17 18.5L18 7M10 10V16.5M14 10V16.5"]], { stroke: 1.5, sharp: true })
const Delivery = svgGlyph('Section9Delivery', [["path","M4.5 6.5H14V16H3V8Z"],["path","M14 9.5H18L21 12.5V16H14"],["path","M6 16H9V19H6ZM15.5 16H18.5V19H15.5Z"]], { stroke: 1.5, sharp: true })
const Device = svgGlyph('Section9Device', [["path","M11.5 16.5H5L3.5 15V5.5L5 4H16.5V8.5M7 19.5H11.5"],["path","M15 9.5H19.5L20.5 10.5V19L19.5 20H15L14 19V10.5Z"]], { stroke: 1.5, sharp: true })
const Door = svgGlyph('Section9Door', [["path","M5 19.5V6.5L7.5 4H17.5V6.5"],["path","M9 19.5V8L17 5.5L19.5 8V19.5"],["path","M3.5 19.5H20.5M14 12H16.5"]], { stroke: 1.5, sharp: true })
const Download = svgGlyph('Section9Download', [["path","M4 13.8V17.8L6 19.8H17.8L20 17.6V13.8"],["path","M12 3.5V12M7.5 10L11 13.5H13L16.5 10"]], { stroke: 1.5, sharp: true })
const EmphasizedCheck = svgGlyph('Section9EmphasizedCheck', [["path","M4 12.5L8.5 17H10.5L20 7.5"]], { weight: 'emphasis', sharp: true })
const Error = svgGlyph('Section9Error', [["path","M8.5 4H15.5L20 8.5V15.5L15.5 20H8.5L4 15.5V8.5Z"],["path","M9 9L15 15M15 9L9 15"]], { stroke: 1.5, sharp: true })
const External = svgGlyph('Section9External', [["path","M10 5H6.5L4 7.5V20H16.5L19 17.5V14"],["path","M12 12L17.5 6.5"],["path","M14.5 4H20V9.5"]], { stroke: 1.5, sharp: true })
const Favorite = svgGlyph('Section9Favorite', [["path","M12 4.5L14.3 9.4L19.4 10.1L15.7 13.8L16.6 19.2L12 16.7L7.4 19.2L8.3 13.8L4.6 10.1L9.7 9.4Z"]], { stroke: 1.5, sharp: true })
const Feed = svgGlyph('Section9Feed', [["path","M4.5 16.5H7.5V19.5H4.5Z"],["path","M4.5 10.5H8L13.5 16V19.5M4.5 4.5H10L19.5 14V19.5"]], { stroke: 1.5, sharp: true })
const File = svgGlyph('Section9File', [["path","M7.5 4H14.5L19 8.5V18.5L17.5 20H6V5.5Z"],["path","M14.5 4V8.5H19M9.5 13H15.5M9.5 16.5H15.5"]], { stroke: 1.5, sharp: true })
const FileText = svgGlyph('Section9FileText', [["path","M7.5 4H14.5L19 8.5V18.5L17.5 20H6V5.5Z"],["path","M14.5 4V8.5H19M9.5 12H15.5M9.5 15H15.5M9.5 18H13"]], { stroke: 1.5, sharp: true })
const Filter = svgGlyph('Section9Filter', [["path","M3.5 5.5V7L9.5 13V19.5H11.5L14.5 16.5V13L20.5 7V5.5Z"]], { stroke: 1.5, sharp: true })
const Flag = svgGlyph('Section9Flag', [["path","M5 4V20"],["path","M5 5H18.5V6.5L15.5 9L18.5 11.5V13H5"]], { stroke: 1.5, sharp: true })
const Focus = svgGlyph('Section9Focus', [["path","M3.5 8.5V5.5L5.5 3.5H8.5M15.5 3.5H18.5L20.5 5.5V8.5M20.5 15.5V18.5L18.5 20.5H15.5M8.5 20.5H5.5L3.5 18.5V15.5"],["circle",{cx:12,cy:12,r:2.25}]], { stroke: 1.5, sharp: true })
const Folder = svgGlyph('Section9Folder', [["path","M3 6.5L4.5 5H9.5L11.5 7H19.5L21 8.5V17.5L19 19.5H4.5L3 18Z"]], { stroke: 1.5, sharp: true })
const FolderOpen = svgGlyph('Section9FolderOpen', [["path","M3 18V6.5L4.5 5H9.5L11.5 7H19.5L21 8.5"],["path","M3 18L6 11.5H20L18.5 18L17 19.5H4.5Z"]], { stroke: 1.5, sharp: true })
const Font = svgGlyph('Section9Font', [["path","M4.5 19.5L10.5 4.5H13.5L19.5 19.5M7.5 14H16.5"]], { stroke: 1.5, sharp: true })
const Forward = svgGlyph('Section9Forward', [["path","M17.5 9.5H8.5L4 14V18M15.5 5.5L19.5 8.5V10.5L15.5 13.5"]], { stroke: 1.5, sharp: true })
const Gateway = svgGlyph('Section9Gateway', [["path","M5 12.5H19L20.5 14V19.5H3.5V14Z"],["path","M16.5 12.5V8.5M13.8 7L15.5 5.3H17.5L19.2 7M11.5 5.2L14 3H19L21.5 5.2M6.5 16H9.5M11.5 16H13"]], { stroke: 1.5, sharp: true })
const Globe = svgGlyph('Section9Globe', [["path","M8 4H16L20 8V16L16 20H8L4 16V8Z"],["path","M12 4L8.5 7.5V10.5M8.5 13V16.5L12 20L15.5 16.5V7.5L12 4"],["path","M4 11.7H20"]], { stroke: 1.5, sharp: true })
const Graph = svgGlyph('Section9Graph', [["path","M10.5 8.2L6.8 15.2M13.5 8.2L17.2 15.2M8.8 17.5H15.2"],["path","M10.5 4H13.5L14.8 5.3V7.3L13.5 8.5H10.5L9.2 7.3V5.3Z"],["path","M4.5 15.2H7.5L8.8 16.5V18.5L7.5 19.8H4.5L3.2 18.5V16.5Z"],["path","M16.5 15.2H19.5L20.8 16.5V18.5L19.5 19.8H16.5L15.2 18.5V16.5Z"]], { stroke: 1.5, sharp: true })
const GripVertical = svgGlyph('Section9GripVertical', [["path","M8.5 6H10V7.5H8.5ZM14 6H15.5V7.5H14ZM8.5 11.2H10V12.7H8.5ZM14 11.2H15.5V12.7H14ZM8.5 16.5H10V18H8.5ZM14 16.5H15.5V18H14Z"]], { stroke: 1.5, sharp: true })
const Help = svgGlyph('Section9Help', [["path","M8.5 4H15.5L20 8.5V15.5L15.5 20H8.5L4 15.5V8.5Z"],["path","M9.5 9.2L10.8 7.5H13.6L14.8 8.8V10.4L12 12.2V13.8M12 15.8V17.2"]], { stroke: 1.5, sharp: true })
const Hide = svgGlyph('Section9Hide', [["path","M6.5 6.5H17.5L21.5 12L18.5 16.2M14.5 17.5H6.5L2.5 12L5.5 7.8"],["path","M4 4L20 20"]], { stroke: 1.5, sharp: true })
const History = svgGlyph('Section9History', [["path","M4.8 13.8V16L8.8 20H15.2L20 15.2V8.8L15.2 4H9L5.5 7.5"],["path","M5.5 3.5V8.5H10.5"],["path","M12 7.3V12H16.2"]], { stroke: 1.5, sharp: true })
const Home = svgGlyph('Section9Home', [["path","M3.5 10.5L10.5 3.5H13.5L20.5 10.5"],["path","M5.5 11V17.5L8 20H10V14H14V20H16L18.5 17.5V11"]], { stroke: 1.5, sharp: true })
const Image = svgGlyph('Section9Image', [["path","M16.5 4.5H5L3.5 6V18L5 19.5H19L20.5 18V8.5"],["path","M3.5 16L9.5 10.5L14 14.8L16.8 12.2L20.5 15.8"],["circle",{cx:15.5,cy:8.5,r:1.5}]], { stroke: 1.5, sharp: true })
const ImportExport = svgGlyph('Section9ImportExport', [["path","M8 7V19M4.2 8.5L7 5.7H9L11.8 8.5M16 5V17M12.2 15.5L15 18.3H17L19.8 15.5"]], { stroke: 1.5, sharp: true })
const Inbox = svgGlyph('Section9Inbox', [["path","M3.5 12.5L7.5 5.5H16.5L20.5 12.5V17L18.5 19H5.5L3.5 17Z"],["path","M3.5 12.5H8L10 14.5H14L16 12.5H20.5"]], { stroke: 1.5, sharp: true })
const Info = svgGlyph('Section9Info', [["path","M8.5 4H15.5L20 8.5V15.5L15.5 20H8.5L4 15.5V8.5Z"],["path","M12 11V16M12 7.5V9"]], { stroke: 1.5, sharp: true })
const Italic = svgGlyph('Section9Italic', [["path","M10.5 4.5H18.5M5.5 19.5H13.5M14.5 4.5L9.5 19.5"]], { stroke: 1.5, sharp: true })
const Journal = svgGlyph('Section9Journal', [["path","M5.5 5H9L12 7L15 5H20.5V17.5L19 19H15L12 20L9 19H3.5V7Z"],["path","M12 7V12.2M12 14.5V20"]], { stroke: 1.5, sharp: true })
const Key = svgGlyph('Section9Key', [["path","M6.5 11.5H10L12 13.5V17L10 19H6.5L4.5 17V13.5Z"],["path","M11.5 12.5L19.5 4.5M16 8L18.5 10.5M13.8 10.2L16 12.4"]], { stroke: 1.5, sharp: true })
const Labels = svgGlyph('Section9Labels', [["path","M4 5L5 4H10.5L20 13.5L13.5 20L4 10.5Z"],["path","M7 6.5L8.5 8M14.5 4.5L20.5 10.5"]], { stroke: 1.5, sharp: true })
const Layers = svgGlyph('Section9Layers', [["path","M12 4L20.5 8.5L12 13L3.5 8.5Z"],["path","M3.5 12.5L12 17L20.5 12.5M3.5 16.5L12 21L20.5 16.5"]], { stroke: 1.5, sharp: true })
const Layout = svgGlyph('Section9Layout', [["path","M18 5.5H6L3.5 8V18H18L20.5 15.5V5.5"],["path","M3.5 9.5H20.5M9.5 9.5V18"]], { stroke: 1.5, sharp: true })
const Lightbulb = svgGlyph('Section9Lightbulb', [["path","M9 16.5V14.2L6.5 11.8V7.8L9 5.3H15L17.5 7.8V11.8L15 14.2V16.5Z"],["path","M9.5 19.5H14.5"]], { stroke: 1.5, sharp: true })
const Link = svgGlyph('Section9Link', [["path","M11 7.8L14.8 4H18L20 6V9.2L16.2 13M13 16.2L9.2 20H6L4 18V14.8L7.8 11"],["path","M9.5 14.5L14.5 9.5"]], { stroke: 1.5, sharp: true })
const ListOrdered = svgGlyph('Section9ListOrdered', [["path","M4.5 6H6V10M4.5 10H7.5M4.5 14.5H7.2V16.8L4.5 18.8V19.5H7.5"],["path","M11 7.5H20M11 12.5H20M11 17.5H20"]], { stroke: 1.5, sharp: true })
const Location = svgGlyph('Section9Location', [["path","M7.5 5H16.5L19 7.5V11.5L12 18.5L5 11.5V7.5Z"],["path","M8.8 9.8H15.2M12 7V12.6"],["path","M9 20.5H15"]], { stroke: 1.5, sharp: true })
const Lock = svgGlyph('Section9Lock', [["path","M6 10.5H18L19.5 12V19L18 20.5H6L4.5 19V12Z"],["path","M8 10.5V7L10.5 4.5H13.5L16 7V10.5M12 14V17"]], { stroke: 1.5, sharp: true })
const Love = svgGlyph('Section9Love', [["path","M4 8L7 5H9.8L12 7.2L14.2 5H17L20 8V11.5L13 19.5H11L4 11.5Z"]], { stroke: 1.5, sharp: true })
const Mail = svgGlyph('Section9Mail', [["path","M5.5 5.5H20.5V16.5L18.5 18.5H3.5V7.5Z"],["path","M4.5 7L11 12H13L19.5 7"]], { stroke: 1.5, sharp: true })
const Maximize = svgGlyph('Section9Maximize', [["path","M4 9V5.5L5.5 4H9M15 4H18.5L20 5.5V9M20 15V18.5L18.5 20H15M9 20H5.5L4 18.5V15"]], { stroke: 1.5, sharp: true })
const Meal = svgGlyph('Section9Meal', [["path","M3.5 11.5H20.5L18.2 17.5L16 19.5H8L5.8 17.5Z"],["path","M8.5 5V8.5M12 3.8V8.5M15.5 5V8.5"]], { stroke: 1.5, sharp: true })
const Mic = svgGlyph('Section9Mic', [["path","M9 6L10.5 4H13.5L15 6V12.5L13.5 14.5H10.5L9 12.5Z"],["path","M5.5 11.5V14L8.5 17.5H15.5L18.5 14V11.5M12 17.5V20.5M8.5 20.5H15.5"]], { stroke: 1.5, sharp: true })
const Minus = svgGlyph('Section9Minus', [["path","M5 12H19"]], { stroke: 1.5, sharp: true })
const Moon = svgGlyph('Section9Moon', [["path","M9 4.5L6.5 6L4.5 9.5V14.5L8.5 19L13 20L17 18.5L19.6 15.7H15L11 13L9 9Z"]], { stroke: 1.5, sharp: true })
const More = svgGlyph('Section9More', [["rect",{x:4.7,y:11.2,width:1.6,height:1.6,rx:0}],["rect",{x:11.2,y:11.2,width:1.6,height:1.6,rx:0}],["rect",{x:17.7,y:11.2,width:1.6,height:1.6,rx:0}]], { stroke: 1.5, sharp: true })
const Move = svgGlyph('Section9Move', [["path","M3 6.5L4.5 5H9.5L11.5 7H19.5L21 8.5V17.5L19 19.5H4.5L3 18Z"],["path","M7 13.5H15.2M13.5 10.5L16.5 12.5V14.5L13.5 16.5"]], { stroke: 1.5, sharp: true })
const MoveDown = svgGlyph('Section9MoveDown', [["path","M17 14L13 18L11 18L7 14"],["path","M12 15.2L12 4"]], { stroke: 1.5, sharp: true })
const MoveLeft = svgGlyph('Section9MoveLeft', [["path","M10 17L6 13L6 11L10 7"],["path","M8.8 12L20 12"]], { stroke: 1.5, sharp: true })
const MoveRight = svgGlyph('Section9MoveRight', [["path","M14 7L18 11L18 13L14 17"],["path","M15.2 12L4 12"]], { stroke: 1.5, sharp: true })
const MoveUp = svgGlyph('Section9MoveUp', [["path","M7 10L11 6L13 6L17 10"],["path","M12 8.8L12 20"]], { stroke: 1.5, sharp: true })
const NewFolder = svgGlyph('Section9NewFolder', [["path","M3 6.5L4.5 5H9.5L11.5 7H19.5L21 8.5V17.5L19 19.5H4.5L3 18Z"],["path","M12 10V17M8.5 13.5H15.5"]], { stroke: 1.5, sharp: true })
const Notifications = svgGlyph('Section9Notifications', [["path","M5 16L7 13V8.5L10.5 5H13.5L17 8.5V13L19 16Z"],["path","M9.5 18.5L11 20H13L14.5 18.5"]], { stroke: 1.5, sharp: true })
const Now = svgGlyph('Section9Now', [["path","M11.5 3.6H14L12.8 10.1H18.5L11.5 20.4H9L10.2 13.9H5.5Z"]], { stroke: 1.5, sharp: true })
const Offline = svgGlyph('Section9Offline', [["path","M7.5 10.2H5.5L3.5 12.2V15.5L6 18H14.5M9.5 6.5H14.5L16.8 10.5H18L20.5 13V15.5L19.4 16.6"],["path","M4 4L20 20"]], { stroke: 1.5, sharp: true })
const Package = svgGlyph('Section9Package', [["path","M12 3.2L20 7.6V16.4L12 20.8L4 16.4V7.6Z"],["path","M4 7.6L12 12L20 7.6M12 12V20.8"]], { stroke: 1.5, sharp: true })
const Pause = svgGlyph('Section9Pause', [["path","M6 5H9.5V19H6ZM14.5 5H18V19H14.5Z"]], { stroke: 1.5, sharp: true })
const Payment = svgGlyph('Section9Payment', [["path","M5 5H19L20.5 6.5V17.5L19 19H5L3.5 17.5V6.5Z"],["path","M3.5 9.5H20.5M6.5 14.5H11.5"]], { stroke: 1.5, sharp: true })
const Percent = svgGlyph('Section9Percent', [["path","M18.5 5.5L5.5 18.5"],["path","M6 5.5H9L10 6.5V9.5L9 10.5H6L5 9.5V6.5Z"],["path","M15 13.5H18L19 14.5V17.5L18 18.5H15L14 17.5V14.5Z"]], { stroke: 1.5, sharp: true })
const Phone = svgGlyph('Section9Phone', [["path","M6.5 4L10.5 8V9.5L8.8 11.2L12.8 15.2L14.5 13.5H16L20 17.5L17.5 20H14L4 10V6.5Z"]], { stroke: 1.5, sharp: true })
const PiggyBank = svgGlyph('Section9PiggyBank', [["path","M4.5 12L6.5 8H15L18 9.5L20.5 10.5V14H18.5L17 16.5V19.5H14V17.5H9.5V19.5H6.5V16.5L4.5 14.5Z"],["path","M4.5 12.5H2.8M10.5 10.5H14.5M11 5H15"]], { stroke: 1.5, sharp: true })
const Pin = svgGlyph('Section9Pin', [["path","M10.5 4L20 13.5L17.5 16L15 13.5L11.5 17L7 12.5L10.5 9L8 6.5Z"],["path","M9.2 14.8L4 20M12.4 9.6L15.5 12.7"]], { stroke: 1.5, sharp: true })
const Play = svgGlyph('Section9Play', [["path","M6.5 4.5L19.5 12L6.5 19.5Z"]], { stroke: 1.5, sharp: true })
const Plus = svgGlyph('Section9Plus', [["path","M5.5 12H18.5M12 5.5V18.5"]], { stroke: 1.5, sharp: true })
const Print = svgGlyph('Section9Print', [["path","M7 9V4H15.5L17 5.5V9"],["path","M7 16.5H4V11L6 9H20V14.5L18 16.5H17"],["path","M7 13.5H17V18.5L15.5 20H7Z"],["path","M16.5 11.5H18.5"]], { stroke: 1.5, sharp: true })
const Profile = svgGlyph('Section9Profile', [["path","M8 4.5H12.5L14 6V9L12.5 10.5H8L6.5 9V6Z"],["path","M4 19.5V16.5L7.5 13H13L16.5 16.5V19.5"],["path","M17 19.5L20.5 16L19 14.5L15.5 18V19.5Z"]], { stroke: 1.5, sharp: true })
const Quote = svgGlyph('Section9Quote', [["path","M4.5 5.5V18.5M9.5 7H20M9.5 12H20M9.5 17H16"]], { stroke: 1.5, sharp: true })
const Receipt = svgGlyph('Section9Receipt', [["path","M7 3.5H18.5V20.5L16 18.5L14 20.5L12 18.5L10 20.5L8 18.5L5.5 20.5V5Z"],["path","M8.5 8.5H15.5M8.5 12H15.5M8.5 15.2H12.5"]], { stroke: 1.5, sharp: true })
const Redo = svgGlyph('Section9Redo', [["path","M17.5 9.5H8.5L4 14V19M15.5 5.5L19.5 8.5V10.5L15.5 13.5"]], { stroke: 1.5, sharp: true })
const Refresh = svgGlyph('Section9Refresh', [["path","M4.5 10L6 7L9 4.5H15L19.5 9M19.5 14L18 17L15 19.5H9L4.5 15"],["path","M19.5 4.5V9H15M4.5 19.5V15H9"]], { stroke: 1.5, sharp: true })
const Rename = svgGlyph('Section9Rename', [["path","M4 20L5.5 14.5L15.5 4.5H17.5L20 7V9L9.5 19.5Z"],["path","M13.5 6.5L18 11M5.5 14.5L9.5 18.5"]], { stroke: 1.5, sharp: true })
const Reply = svgGlyph('Section9Reply', [["path","M6.5 9.5H15.5L20 14V18M8.5 5.5L4.5 8.5V10.5L8.5 13.5"]], { stroke: 1.5, sharp: true })
const ReplyAll = svgGlyph('Section9ReplyAll', [["path","M6.5 9.5H15.5L20 14V18M7.8 5.8L4.1 8.5V10.5L7.8 13.2M12.3 5.8L8.6 8.5V10.5L12.3 13.2"]], { stroke: 1.5, sharp: true })
const RotateLeft = svgGlyph('Section9RotateLeft', [["path","M5 15L6.5 18L9.5 20H14.5L19.5 15V9.5L15 5H9"],["path","M5 4.5V9.5H10"]], { stroke: 1.5, sharp: true })
const RotateRight = svgGlyph('Section9RotateRight', [["path","M19 15L17.5 18L14.5 20H9.5L4.5 15V9.5L9 5H15"],["path","M19 4.5V9.5H14"]], { stroke: 1.5, sharp: true })
const Save = svgGlyph('Section9Save', [["path","M6 4H17L20 7V18L18 20H4V6Z"],["path","M8 4V8H15V4M7.5 20V12H16.5V20"]], { stroke: 1.5, sharp: true })
const Search = svgGlyph('Section9Search', [["path","M13.75 16.13A6.5 6.5 0 1 1 16.13 13.75"],["path","M16.2 16.2L20.5 20.5"]], { stroke: 1.5, sharp: true })
const Security = svgGlyph('Section9Security', [["path","M12 3L19.5 6V12.5L16.5 17.5L12 21L7.5 17.5L4.5 12.5V6Z"],["path","M9.2 12L11.1 13.9L15 9.8"]], { stroke: 1.5, sharp: true })
const Send = svgGlyph('Section9Send', [["path","M4 10.2L19.4 4.2L19.9 4.7L16 19.3H15.2L12.2 14M12.4 11.6L19.4 4.6"]], { stroke: 1.5, sharp: true })
const Service = svgGlyph('Section9Service', [["path","M6 18H18L20.5 15.5V13L18 10.5H16.8L14.5 6.5H9.5L7.2 10.2H5.5L3.5 12.2V15.5Z"]], { stroke: 1.5, sharp: true })
const Settings = svgGlyph('Section9Settings', [["path","M8.5 5.5H15.5L18.5 8.5V15.5L15.5 18.5H8.5L5.5 15.5V8.5Z"],["path","M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5"],["circle",{cx:12,cy:12,r:2.25}]], { stroke: 1.5, sharp: true })
const Share = svgGlyph('Section9Share', [["path","M8 11L15.5 7M8 13L15.5 17"],["path","M4 10H7L8.5 11.5V13L7 14.5H4L3 13.5V11Z"],["path","M16 4H19L20.5 5.5V7L19 8.5H16L15 7.5V5Z"],["path","M16 15.5H19L20.5 17V18.5L19 20H16L15 19V16.5Z"]], { stroke: 1.5, sharp: true })
const Show = svgGlyph('Section9Show', [["path","M2.5 12L6.5 6.5H17.5L21.5 12L17.5 17.5H6.5Z"],["circle",{cx:12,cy:12,r:3}]], { stroke: 1.5, sharp: true })
const SidebarClose = svgGlyph('Section9SidebarClose', [["path","M18 5.5H6L3.5 8V18H18L20.5 15.5V5.5"],["path","M9.5 5.5V18"],["path","M17.1 7.7L13.6 11.2V12.3L16.2 14.9"]], { stroke: 1.5, sharp: true })
const SidebarOpen = svgGlyph('Section9SidebarOpen', [["path","M18 5.5H6L3.5 8V18H18L20.5 15.5V5.5"],["path","M9.5 5.5V18"],["path","M13.4 7.7L16.9 11.2V12.3L14.3 14.9"]], { stroke: 1.5, sharp: true })
const SignIn = svgGlyph('Section9SignIn', [["path","M7 6.5L9.5 4H14.5L17 6.5M7 17.5L9.5 20H14.5L17 17.5"],["path","M17 6.5V17.5"],["path","M3.5 12H11M9 8.5L12.5 12L9 15.5"]], { stroke: 1.5, sharp: true })
const SignOut = svgGlyph('Section9SignOut', [["path","M7 6.5L9.5 4H14.5L17 6.5M7 17.5L9.5 20H14.5L17 17.5"],["path","M7 6.5V17.5"],["path","M11 12H18.5M16.5 8.5L20 12L16.5 15.5"]], { stroke: 1.5, sharp: true })
const Skip = svgGlyph('Section9Skip', [["path","M5 5.5L15.5 11V13L5 18.5Z"],["path","M19 5.5V18.5"]], { stroke: 1.5, sharp: true })
const Sliders = svgGlyph('Section9Sliders', [["path","M3.5 7.5H7.5M12 7.5H20.5M3.5 16.5H12M16.5 16.5H20.5"],["path","M7.5 6L9 4.5H12V9L10.5 10.5H7.5Z"],["path","M12 15L13.5 13.5H16.5V18L15 19.5H12Z"]], { stroke: 1.5, sharp: true })
const Split = svgGlyph('Section9Split', [["path","M6 5.5H20.5V15.5L18 18H3.5V8Z"],["path","M12 5.5V10.6M12 12.9V18"]], { stroke: 1.5, sharp: true })
const Stats = svgGlyph('Section9Stats', [["path","M4 4V19.5H20.5"],["path","M7.5 19.5V12.5H10.5V19.5M12.5 19.5V9.5H15.5V19.5M17.5 19.5V6H20.5V19.5"]], { stroke: 1.5, sharp: true })
const Stop = svgGlyph('Section9Stop', [["path","M7 5.5H17L18.5 7V17L17 18.5H7L5.5 17V7Z"]], { stroke: 1.5, sharp: true })
const Structure = svgGlyph('Section9Structure', [["path","M12 8.5V11.5M6 15V11.5H18V15"],["path","M9.5 5L11 3.5H14.5V8.5H9.5Z"],["path","M3.5 16.5L5 15H8.5V20H3.5Z"],["path","M15.5 16.5L17 15H20.5V20H15.5Z"]], { stroke: 1.5, sharp: true })
const Sun = svgGlyph('Section9Sun', [["path","M10.2 8H13.8L16 10.2V13.8L13.8 16H10.2L8 13.8V10.2Z"],["path","M12 3.5V6M12 18V20.5M3.5 12H6M18 12H20.5M6 6L7.8 7.8M16.2 16.2L18 18M6 18L7.8 16.2M16.2 7.8L18 6"]], { stroke: 1.5, sharp: true })
const Supplement = svgGlyph('Section9Supplement', [["path","M5.5 13L13 5.5H16.5L18.5 7.5V11L11 18.5H7.5L5.5 16.5Z"],["path","M9.2 9.2L14.8 14.8"]], { stroke: 1.5, sharp: true })
const Swap = svgGlyph('Section9Swap', [["path","M4 8H17M16 4.5L19.5 7V9L16 11.5M20 16H7M8 12.5L4.5 15V17L8 19.5"]], { stroke: 1.5, sharp: true })
const Tag = svgGlyph('Section9Tag', [["path","M4 5L5 4H10.5L20 13.5L13.5 20L4 10.5Z"],["path","M7 6.5L8.5 8"]], { stroke: 1.5, sharp: true })
const Target = svgGlyph('Section9Target', [["path","M8.5 3.8H15.5L20.2 8.5V15.5L15.5 20.2H8.5L3.8 15.5V8.5Z"],["path","M10 7.8H14L16.2 10V14L14 16.2H10L7.8 14V10Z"],["circle",{cx:12,cy:12,r:1.4}]], { stroke: 1.5, sharp: true })
const Tasks = svgGlyph('Section9Tasks', [["path","M4 7L5.5 8.5H7L9.5 6M4 15L5.5 16.5H7L9.5 14"],["path","M12.5 7.5H20M12.5 15.5H20"]], { stroke: 1.5, sharp: true })
const Terminal = svgGlyph('Section9Terminal', [["path","M16.5 4.5H5L3.5 6V18L5 19.5H19L20.5 18V8.5"],["path","M7.5 9.5L10.5 12L7.5 14.5M12.5 14.5H16.5"],["path","M18.5 4.5H20.5V6.5"]], { stroke: 1.5, sharp: true })
const TextAlignLeft = svgGlyph('Section9TextAlignLeft', [["path","M4 6H20M4 10H14.5M4 14H20M4 18H14.5"]], { stroke: 1.5, sharp: true })
const Threads = svgGlyph('Section9Threads', [["path","M5.5 4.5H17.5V11.5L15.5 13.5H9.5L5.5 17V13.5H3.5V6.5Z"],["path","M20.5 8.5V15L18.5 17H17V20L13.5 17H10"]], { stroke: 1.5, sharp: true })
const ThumbDown = svgGlyph('Section9ThumbDown', [["path","M8 14L10.5 16.5L11.8 20L13.8 20L15 18.5L14.3 14.5L18 14.5L20 12.5L18.5 5.5L17 4L8 4Z"],["rect",{x:4,y:4,width:4,height:10,rx:0}]], { stroke: 1.5, sharp: true })
const ThumbUp = svgGlyph('Section9ThumbUp', [["path","M8 10L10.5 7.5L11.8 4L13.8 4L15 5.5L14.3 9.5L18 9.5L20 11.5L18.5 18.5L17 20L8 20Z"],["rect",{x:4,y:10,width:4,height:10,rx:0}]], { stroke: 1.5, sharp: true })
const Timeline = svgGlyph('Section9Timeline', [["path","M4 5H12V7.5H4ZM8 10.8H16.5V13.3H8ZM12.3 16.5H20V19H12.3Z"]], { stroke: 1.5, sharp: true })
const Tip = svgGlyph('Section9Tip', [["path","M9 16.5V14.2L6.5 11.8V7.8L9 5.3H15L17.5 7.8V11.8L15 14.2V16.5Z"],["path","M9.5 19.5H14.5M12 2V3.8M4 5L5.5 6.2M20 5L18.5 6.2"]], { stroke: 1.5, sharp: true })
const Trend = svgGlyph('Section9Trend', [["path","M4 4V19.5H20.5"],["path","M6.5 15.5L11 11L14.2 13.5L19.5 7"]], { stroke: 1.5, sharp: true })
const TrendDown = svgGlyph('Section9TrendDown', [["path","M3.5 6.5L9.5 12.5L13 9L19.5 16.5"],["path","M14.5 16.5H19.5V11.5"]], { stroke: 1.5, sharp: true })
const TrendUp = svgGlyph('Section9TrendUp', [["path","M3.5 17.5L9.5 11.5L13 15L19.5 7.5"],["path","M14.5 7.5H19.5V12.5"]], { stroke: 1.5, sharp: true })
const Trophy = svgGlyph('Section9Trophy', [["path","M7 4H17V10.5L14.5 14H9.5L7 10.5Z"],["path","M7 6H3.8V9.5L6 11M17 6H20.2V9.5L18 11M12 14V19.5M8 19.5H16"]], { stroke: 1.5, sharp: true })
const Underline = svgGlyph('Section9Underline', [["path","M6.5 4.5V13.5L9.5 16.5H14.5L17.5 13.5V4.5M4.5 19.5H19.5"]], { stroke: 1.5, sharp: true })
const Undo = svgGlyph('Section9Undo', [["path","M6.5 9.5H15.5L20 14V19M8.5 5.5L4.5 8.5V10.5L8.5 13.5"]], { stroke: 1.5, sharp: true })
const Upload = svgGlyph('Section9Upload', [["path","M4 13.8V17.8L6 19.8H17.8L20 17.6V13.8"],["path","M12 7V14.5M7.5 8L11 4.5H13L16.5 8"]], { stroke: 1.5, sharp: true })
const VerifiedUser = svgGlyph('Section9VerifiedUser', [["path","M8 4.5H12.5L14 6V9L12.5 10.5H8L6.5 9V6Z"],["path","M4 19.5V16.5L7.5 13H13L16.5 16.5V19.5"],["path","M16.8 16.8L18.3 18.3H19.2L21.2 16.3"]], { stroke: 1.5, sharp: true })
const Video = svgGlyph('Section9Video', [["path","M4.5 6H13.5L15 7.5V18H4.5L3 16.5V7.5Z"],["path","M15 10.2L21 6.5V17.5L15 13.8"]], { stroke: 1.5, sharp: true })
const Waiting = svgGlyph('Section9Waiting', [["path","M6 4.5H18M6 19.5H18"],["path","M7.5 4.5V8.3L11 11.8M16.5 4.5V8.3L13 11.8M7.5 19.5V16L10.7 12.8M16.5 19.5V16L13.3 12.8"]], { stroke: 1.5, sharp: true })
const Wallet = svgGlyph('Section9Wallet', [["path","M5 5H18.5V8.5M3.5 6.5L5 5M3.5 6.5V17.5L5 19H19L20.5 17.5V8.5H3.5Z"],["path","M20.5 12H15L13.8 13.5V14.5L15 16H20.5"]], { stroke: 1.5, sharp: true })
const Weight = svgGlyph('Section9Weight', [["path","M6 4H18L20 6V18L18 20H6L4 18V6Z"],["path","M7.5 10.5L9.5 8H14.5L16.5 10.5M12 12.5L14.2 9"]], { stroke: 1.5, sharp: true })
const WindowMaximize = svgGlyph('Section9WindowMaximize', [["path","M17 4.5H7L4.5 7V19H17L19.5 16.5V4.5"]], { stroke: 1.5, sharp: true })
const WindowMinimize = svgGlyph('Section9WindowMinimize', [["path","M5 12H19"]], { stroke: 1.5, sharp: true })
const WindowRestore = svgGlyph('Section9WindowRestore', [["path","M8 4H20V14.5"],["path","M6 8H16V17.5L13.5 20H3.5V10.5Z"]], { stroke: 1.5, sharp: true })
const Workout = svgGlyph('Section9Workout', [["path","M9 12H15M3 10V14M21 10V14"],["path","M5.5 7H9V17H5.5ZM15 7H18.5V17H15Z"]], { stroke: 1.5, sharp: true })
const ZoomIn = svgGlyph('Section9ZoomIn', [["path","M13.5 16.5H8L4.5 13V8L8 4.5H13L16.5 8V13.5"],["path","M16.5 16.5L20.5 20.5"],["path","M7.7 10.5H13.3M10.5 7.7V13.3"]], { stroke: 1.5, sharp: true })
const ZoomOut = svgGlyph('Section9ZoomOut', [["path","M13.5 16.5H8L4.5 13V8L8 4.5H13L16.5 8V13.5"],["path","M16.5 16.5L20.5 20.5"],["path","M7.7 10.5H13.3"]], { stroke: 1.5, sharp: true })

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
 * Sigrid original Ghost in the Shell / industrial HUD icon pack (uniform 1.5px miter strokes, 45-degree chamfers and functional breathing gaps).
 * Pass to `<IconProvider pack={…}>` at the app root to switch `<Icon name="…" />` and all toolkit chrome.
 */
export const SECTION9_ICONS: IconPack = {
  id: 'section9',
  label: 'Section 9',
  icons: ICONS,
  chrome: CHROME,
}
