// Sigrid original solid carved icon pack (filled silhouettes with crisp evenodd negative-space cutouts for high-contrast ADHD legibility).
// Original Sigrid artwork (163 semantic meanings + 18 internal chrome glyphs, zero runtime dependencies).
// Imported only through `@acaprino/sigrid/icons-intaglio` so apps staying on `SIGRID_ICONS` pay zero bundle cost.
import { fillGlyph, type Glyph } from '../glyph'
import type { ChromeGlyphName, IconPack } from '../icon-pack'
import type { IconName } from '../../icons'

const Account = fillGlyph('IntaglioAccount', [["circle",{"cx":12,"cy":7,"r":3.4}],["path","M5.2 20V17.4Q5.2 12.8 9.8 12.8H14.2Q18.8 12.8 18.8 17.4V20Z"]], '0 0 24 24')
const AddDate = fillGlyph('IntaglioAddDate', [["path",{d:"M4 6H7.1V3.9H9.4V6H14.6V3.9H16.9V6H18.5Q20 6 20 7.5V18.6Q20 20.1 18.5 20.1H5.5Q4 20.1 4 18.6ZM6.4 10.2H17.6V17.7H6.4Z",fillRule:"evenodd"}],["path","M11.1 10.9H12.9V13H15V14.8H12.9V16.9H11.1V14.8H9V13H11.1Z"]], '0 0 24 24')
const AddUser = fillGlyph('IntaglioAddUser', [["circle",{cx:10,cy:7,r:3.3}],["path","M3.9 19.7V17.3Q3.9 12.7 8.5 12.7H11.5Q16.1 12.7 16.1 17.3V19.7Z"],["path","M17.8 8.7H19.8V10.9H22V12.9H19.8V15.1H17.8V12.9H15.6V10.9H17.8Z"]], '0 0 24 24')
const Ai = fillGlyph('IntaglioAi', [["path",{d:"M10.8 2.8H13.2V5.4H16.8L19.2 7.8V16.2L16.8 18.6H7.2L4.8 16.2V7.8L7.2 5.4H10.8ZM8 10.5H10.4V13.5H8ZM13.6 10.5H16V13.5H13.6Z",fillRule:"evenodd"}],["path","M2.2 10.2H3.8V13.8H2.2ZM20.2 10.2H21.8V13.8H20.2Z"]], '0 0 24 24')
const Alert = fillGlyph('IntaglioAlert', [["path",{d:"M12 3.2L21 19.8H3ZM10.8 9.2H13.2V14.2H10.8ZM10.8 15.8H13.2V17.8H10.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const All = fillGlyph('IntaglioAll', [["path",{d:"M4 5.8H6.5V8.3H4ZM4 10.8H6.5V13.3H4ZM4 15.8H6.5V18.3H4Z",fillRule:"evenodd"}],["path",{d:"M8.8 5.8H20V8.3H8.8ZM8.8 10.8H18.5V13.3H8.8ZM8.8 15.8H20V18.3H8.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Animations = fillGlyph('IntaglioAnimations', [["path",{d:"M5.7 4.8H18.3Q20.2 4.8 20.2 6.7V17.3Q20.2 19.2 18.3 19.2H5.7Q3.8 19.2 3.8 17.3V6.7Q3.8 4.8 5.7 4.8ZM6.3 6.7H8.3V8.3H6.3ZM15.7 6.7H17.7V8.3H15.7ZM6.3 15.7H8.3V17.3H6.3ZM15.7 15.7H17.7V17.3H15.7ZM10 8.8V15.2L15.1 12Z",fillRule:"evenodd"}]], '0 0 24 24')
const Appearance = fillGlyph('IntaglioAppearance', [["path","M4.2 4.4H15.7L17.2 5.9V9.6H4.2Z"],["path","M17.2 6.4H20V12.2L13.6 14.3V16.2H16V20.3H9V16.2H11V12.4L17.2 10.5Z"]], '0 0 24 24')
const Archive = fillGlyph('IntaglioArchive', [["path","M3.7 4.8H20.3V8.2H3.7Z"],["path",{d:"M5 10H19V19.2H5ZM9.1 12.2H14.9V14.3H9.1Z",fillRule:"evenodd"}]], '0 0 24 24')
const Attach = fillGlyph('IntaglioAttach', [["path","M17.2 7.8V15.8A5.2 5.2 0 0 1 6.8 15.8V7.6A4 4 0 0 1 14.8 7.6V15.4A2.6 2.6 0 0 1 9.6 15.4V8.4H11.8V15.4A0.4 0.4 0 0 0 12.6 15.4V7.6A1.8 1.8 0 0 0 9 7.6V15.8A3 3 0 0 0 15 15.8V7.8Z"]], '0 0 24 24')
const Back = fillGlyph('IntaglioBack', [["path",{d:"M16.2 19.5L12.8 19.5L6.5 13.2L6.5 10.8L12.8 4.5L16.2 4.5L16.2 7.5L11.7 12L16.2 16.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const Bank = fillGlyph('IntaglioBank', [["path","M3 9.4L12 3.6L21 9.4Z"],["path","M5 10.6H7.4V17H5ZM9.2 10.6H11.6V17H9.2ZM13.4 10.6H15.8V17H13.4ZM17.6 10.6H20V17H17.6ZM3.2 18H20.8V20.2H3.2Z"]], '0 0 24 24')
const Bed = fillGlyph('IntaglioBed', [["path","M3 5.8H5.4V14H21V19.6H18.6V16.6H5.4V19.6H3ZM6.4 9.8H9.8V13H6.4ZM10.8 9.2H18.4A2.6 2.6 0 0 1 21 11.8V13H10.8Z"]], '0 0 24 24')
const Bold = fillGlyph('IntaglioBold', [["path",{d:"M5.8 4H13.4A4.2 4.2 0 0 1 16.2 11.4A4.4 4.4 0 0 1 14.2 20H5.8ZM8.8 6.6V10.5H12.8A1.95 1.95 0 0 0 12.8 6.6ZM8.8 13V17.4H13.6A2.2 2.2 0 0 0 13.6 13Z",fillRule:"evenodd"}]], '0 0 24 24')
const Branch = fillGlyph('IntaglioBranch', [["path","M6.2 8.2H8.4V15.8H6.2ZM15.8 8.2H18V11.4L15 14.4H8.4V12.2H14.1L15.8 10.5Z"],["circle",{cx:7.3,cy:6.2,r:2.6}],["circle",{cx:16.9,cy:6.2,r:2.6}],["circle",{cx:7.3,cy:17.8,r:2.6}]], '0 0 24 24')
const Bug = fillGlyph('IntaglioBug', [["path","M9 5.6A3 3 0 0 1 15 5.6V8H9ZM7.4 9.4H16.6V14.4A4.6 4.6 0 0 1 7.4 14.4Z"],["path","M3.5 10.6H6.6V12.6H3.5ZM3.5 14.4H6.6V16.4H3.5ZM17.4 10.6H20.5V12.6H17.4ZM17.4 14.4H20.5V16.4H17.4ZM7 3.8L8.4 2.6L10.2 4.8H8.2ZM17 3.8L15.6 2.6L13.8 4.8H15.8Z"]], '0 0 24 24')
const BulletList = fillGlyph('IntaglioBulletList', [["path","M4 5.8H6.5V8.3H4ZM4 10.8H6.5V13.3H4ZM4 15.8H6.5V18.3H4Z"],["path","M8.8 5.8H20V8.3H8.8ZM8.8 10.8H20V13.3H8.8ZM8.8 15.8H20V18.3H8.8Z"]], '0 0 24 24')
const Calculator = fillGlyph('IntaglioCalculator', [["path",{d:"M5.5 3.5H18.5V20.5H5.5ZM8 6H16V9.4H8ZM8 11.8H10.5V14.2H8ZM13.5 11.8H16V14.2H13.5ZM8 16H10.5V18.4H8ZM13.5 16H16V18.4H13.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const Camera = fillGlyph('IntaglioCamera', [["path",{d:"M3.2 7.4H7.8L9.4 4.8H14.6L16.2 7.4H20.8V19.6H3.2ZM15.8 13.4A3.8 3.8 0 1 0 8.2 13.4A3.8 3.8 0 1 0 15.8 13.4Z",fillRule:"evenodd"}],["circle",{cx:12,cy:13.4,r:1.6}]], '0 0 24 24')
const Cart = fillGlyph('IntaglioCart', [["path","M3 4.2H6.5L7.2 7.2H20.8L18.4 15.2H7.6L5.1 6.3H3Z"],["circle",{cx:9.5,cy:18.6,r:1.8}],["circle",{cx:16.8,cy:18.6,r:1.8}]], '0 0 24 24')
const ChangeIcon = fillGlyph('IntaglioChangeIcon', [["path","M12 3.7L16.4 10.8H7.6Z"],["rect",{x:4.2,y:13.8,width:6.3,height:6.3,rx:0.6}],["circle",{cx:16.6,cy:16.9,r:3.2}]], '0 0 24 24')
const Check = fillGlyph('IntaglioCheck', [["path","M3.7 12.5L5.7 10.5L9.6 14.4L18.4 5.6L20.4 7.6L9.6 18.4Z"]], '0 0 24 24')
const Chevron = fillGlyph('IntaglioChevron', [["path",{d:"M7.8 4.5L11.2 4.5L17.5 10.8L17.5 13.2L11.2 19.5L7.8 19.5L7.8 16.5L12.3 12L7.8 7.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const ChevronDown = fillGlyph('IntaglioChevronDown', [["path",{d:"M19.5 7.8L19.5 11.2L13.2 17.5L10.8 17.5L4.5 11.2L4.5 7.8L7.5 7.8L12 12.3L16.5 7.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const ChevronUp = fillGlyph('IntaglioChevronUp', [["path",{d:"M4.5 16.2L4.5 12.8L10.8 6.5L13.2 6.5L19.5 12.8L19.5 16.2L16.5 16.2L12 11.7L7.5 16.2Z",fillRule:"evenodd"}]], '0 0 24 24')
const Circle = fillGlyph('IntaglioCircle', [["circle",{cx:12,cy:12,r:8.2}]], '0 0 24 24')
const ClearFilter = fillGlyph('IntaglioClearFilter', [["path","M3.8 5.4H13.7L15.9 10.8L14.1 13V18L9.9 19.8V13L3.8 7.5Z"],["path","M16.9 4.1L18.6 5.8L20.3 4.1L21.5 5.3L19.8 7L21.5 8.7L20.3 9.9L18.6 8.2L16.9 9.9L15.7 8.7L17.4 7L15.7 5.3Z"]], '0 0 24 24')
const Clock = fillGlyph('IntaglioClock', [["path",{d:"M20.2 12A8.2 8.2 0 1 0 3.8 12A8.2 8.2 0 1 0 20.2 12ZM10.8 6.7H13.2V10.8H17V13.2H10.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Close = fillGlyph('IntaglioClose', [["path","M5 7L7 5L12 10L17 5L19 7L14 12L19 17L17 19L12 14L7 19L5 17L10 12Z"]], '0 0 24 24')
const Code = fillGlyph('IntaglioCode', [["path","M8.8 7.6L7.3 6.1L2.8 12L7.3 17.9L8.8 16.4L5.4 12ZM15.2 7.6L16.7 6.1L21.2 12L16.7 17.9L15.2 16.4L18.6 12ZM13.2 5.4H15.1L10.8 18.6H8.9Z"]], '0 0 24 24')
const Coins = fillGlyph('IntaglioCoins', [["path",{d:"M15 9.8A5.4 5.4 0 1 0 4.2 9.8A5.4 5.4 0 1 0 15 9.8ZM11.5 9.8A1.9 1.9 0 1 0 7.7 9.8A1.9 1.9 0 1 0 11.5 9.8Z",fillRule:"evenodd"}],["path","M16.4 9.5A5.4 5.4 0 1 1 9.5 16.4A6.9 6.9 0 0 0 16.4 9.5Z"]], '0 0 24 24')
const Colors = fillGlyph('IntaglioColors', [["path",{"d":"M4 4.2H10V18.2Q10 20 8.2 20H5.8Q4 20 4 18.2ZM8.1 16.8A1.1 1.1 0 1 0 5.9 16.8A1.1 1.1 0 1 0 8.1 16.8Z","fillRule":"evenodd"}],["path","M11.6 5.6L16.8 7.4L11.6 16.6Z"],["path","M17.2 11.4L20.4 14.6V18.4Q20.4 20 18.8 20H12.2Z"]], '0 0 24 24')
const Column = fillGlyph('IntaglioColumn', [["path",{d:"M4.1 4.5H8.4L10.3 6.4V19.5H4.1ZM13.7 4.5H18L19.9 6.4V19.5H13.7Z",fillRule:"evenodd"}]], '0 0 24 24')
const Comment = fillGlyph('IntaglioComment', [["path","M5.5 4.5H18.5Q20.5 4.5 20.5 6.5V13.8Q20.5 15.8 18.5 15.8H10.7L5.5 20V15.8Q3.5 15.8 3.5 13.8V6.5Q3.5 4.5 5.5 4.5Z"]], '0 0 24 24')
const Contacts = fillGlyph('IntaglioContacts', [["circle",{cx:10,cy:7,r:3.3}],["path","M3.9 19.7V17.3Q3.9 12.7 8.5 12.7H11.5Q16.1 12.7 16.1 17.3V19.7Z"],["circle",{cx:17.5,cy:7.8,r:2.5}],["path","M16.3 13.1H18.2Q20.9 13.1 20.9 15.8V19H17.7V17.3Q17.7 15 16.3 13.1Z"]], '0 0 24 24')
const Copy = fillGlyph('IntaglioCopy', [["path","M7.6 3.6H15.4L20.4 8.6V16.8H18V9.4L14.6 6H7.6Z"],["path",{"d":"M3.6 7.6H12L16.4 12V20.4H3.6ZM11.2 9.2V12.8H14.8ZM6.2 15.4H13.6V17.4H6.2Z","fillRule":"evenodd"}]], '0 0 24 24')
const Crop = fillGlyph('IntaglioCrop', [["path","M6 3.5H8.6V15.4H20.5V18H6Z"],["path","M3.5 6H18V20.5H15.4V8.6H3.5Z"]], '0 0 24 24')
const Crown = fillGlyph('IntaglioCrown', [["path","M3.5 16.4L4.5 6.8L9 11L12 5.2L15 11L19.5 6.8L20.5 16.4Z"],["path","M4.5 17.8H19.5V20.2H4.5Z"]], '0 0 24 24')
const Cutlery = fillGlyph('IntaglioCutlery', [["path","M4.5 3.6H6.3V8.2H7.2V3.6H9V8.2H9.9V3.6H11.6V9.2A2.8 2.8 0 0 1 9.4 11.9V20.4H6.8V11.9A2.8 2.8 0 0 1 4.5 9.2Z"],["path","M17.2 3.6H19.4V20.4H16.8V13.4H14.5V8.6C14.5 5.6 15.6 3.6 17.2 3.6Z"]], '0 0 24 24')
const Data = fillGlyph('IntaglioData', [["path","M12 4C16.2 4 19.2 5.2 19.2 6.8C19.2 8.4 16.2 9.6 12 9.6C7.8 9.6 4.8 8.4 4.8 6.8C4.8 5.2 7.8 4 12 4Z"],["path","M4.8 9.4C6.8 10.6 9.3 11.1 12 11.1C14.7 11.1 17.2 10.6 19.2 9.4V12.8C19.2 14.3 16.2 15.5 12 15.5C7.8 15.5 4.8 14.3 4.8 12.8Z"],["path","M4.8 15.2C6.8 16.4 9.3 16.9 12 16.9C14.7 16.9 17.2 16.4 19.2 15.2V17.6C19.2 19.1 16.2 20.3 12 20.3C7.8 20.3 4.8 19.1 4.8 17.6Z"]], '0 0 24 24')
const Date = fillGlyph('IntaglioDate', [["path",{d:"M4 6H7.1V3.9H9.4V6H14.6V3.9H16.9V6H18.5Q20 6 20 7.5V18.6Q20 20.1 18.5 20.1H5.5Q4 20.1 4 18.6ZM6.4 10.2H17.6V17.7H6.4Z",fillRule:"evenodd"}],["path","M8.2 12.3H10.1V14.2H8.2ZM13.9 12.3H15.8V14.2H13.9ZM8.2 15.1H10.1V17H8.2Z"]], '0 0 24 24')
const DateTime = fillGlyph('IntaglioDateTime', [["path","M4 8.6V6.2H7V4H9.4V6.2H14.6V4H17V6.2H18.4Q20 6.2 20 7.8V8.6Z"],["path","M4 10.2H20V11.2A5.6 5.6 0 0 0 11.2 16.8A5.6 5.6 0 0 0 11.8 19.8H5.6Q4 19.8 4 18.2Z"],["path",{"d":"M21 16.8A4.2 4.2 0 1 0 12.6 16.8A4.2 4.2 0 1 0 21 16.8ZM16 14.2H17.6V16.2H19.2V17.8H16Z","fillRule":"evenodd"}]], '0 0 24 24')
const Delete = fillGlyph('IntaglioDelete', [["path","M9 3.6H15V5.7H20V8H4V5.7H9Z"],["path",{d:"M6 9.9H18L16.9 20.4H7.1ZM9.3 12V17.9H11V12ZM13 12V17.9H14.7V12Z",fillRule:"evenodd"}]], '0 0 24 24')
const Delivery = fillGlyph('IntaglioDelivery', [["path","M3 6H13.8V15.6H10.4A3.2 3.2 0 0 0 4.6 15.6H3Z"],["path",{"d":"M15 9H18.4L21 12.2V15.6H19.6A3.2 3.2 0 0 0 15 15.6ZM16.4 10.6V13H19.2L17.8 10.6Z","fillRule":"evenodd"}],["circle",{"cx":7.5,"cy":17.6,"r":2.1}],["circle",{"cx":17,"cy":17.6,"r":2.1}]], '0 0 24 24')
const Device = fillGlyph('IntaglioDevice', [["path",{"d":"M3.5 4.5H17V8.4H12.6V16.2H3.5ZM5.9 6.9V13.8H12.6V8.4H14.6V6.9Z","fillRule":"evenodd"}],["path","M6.8 17.6H12V19.8H6.8Z"],["path",{"d":"M14 9.6H20.5V19.8H14ZM16 11.6V16.8H18.5V11.6Z","fillRule":"evenodd"}]], '0 0 24 24')
const Door = fillGlyph('IntaglioDoor', [["path",{"d":"M4.5 20V5.8Q4.5 4 6.3 4H17.7Q19.5 4 19.5 5.8V20H21V20.5H3V20ZM7.3 6.8V20H16.7V6.8Z","fillRule":"evenodd"}],["path",{"d":"M8.7 20V7.8L15.5 6.4V20ZM14.2 13.2A1.1 1.1 0 1 0 12 13.2A1.1 1.1 0 1 0 14.2 13.2Z","fillRule":"evenodd"}]], '0 0 24 24')
const Download = fillGlyph('IntaglioDownload', [["path","M4 13.7H6.7V17.6H17.3V13.7H20V18.4L18.1 20.3H5.9L4 18.4Z"],["path","M10.7 3.7H13.3V9.8H17L12 14.8L7 9.8H10.7Z"]], '0 0 24 24')
const EmphasizedCheck = fillGlyph('IntaglioEmphasizedCheck', [["path","M3 12.4L5.6 9.8L9.6 13.8L18.4 5L21 7.6L9.6 19Z"]], '0 0 24 24', 'emphasis')
const Error = fillGlyph('IntaglioError', [["path",{d:"M20.4 12A8.4 8.4 0 1 0 3.6 12A8.4 8.4 0 1 0 20.4 12ZM9.4 7.8L12 10.4L14.6 7.8L16.2 9.4L13.6 12L16.2 14.6L14.6 16.2L12 13.6L9.4 16.2L7.8 14.6L10.4 12L7.8 9.4Z",fillRule:"evenodd"}]], '0 0 24 24')
const External = fillGlyph('IntaglioExternal', [["path",{d:"M5.8 5.5H9.6V8.5H6.5V17.5H15.5V14.4H18.5V18.2Q18.5 20.5 16.2 20.5H5.8Q3.5 20.5 3.5 18.2V7.8Q3.5 5.5 5.8 5.5Z",fillRule:"evenodd"}],["path",{d:"M12 3.5H20.5V12H17.5V8.7L12 14.2L9.8 12L15.3 6.5H12Z",fillRule:"evenodd"}]], '0 0 24 24')
const Favorite = fillGlyph('IntaglioFavorite', [["path","M12 3.5L14.6 9L20.7 9.8L16.3 14.1L17.4 20.2L12 17.3L6.6 20.2L7.7 14.1L3.3 9.8L9.4 9Z"]], '0 0 24 24')
const Feed = fillGlyph('IntaglioFeed', [["circle",{"cx":6.2,"cy":17.8,"r":2.1}],["path","M4.2 9.4A10.2 10.2 0 0 1 14.4 19.6H11.8A7.6 7.6 0 0 0 4.2 12ZM4.2 3.6A16 16 0 0 1 20.2 19.6H17.4A13.2 13.2 0 0 0 4.2 6.4Z"]], '0 0 24 24')
const File = fillGlyph('IntaglioFile', [["path",{d:"M6 3.8H14.4L19.2 8.6V20.2H6ZM13.4 4.8V9.6H18.2ZM9 12.6H16.2V14.3H9ZM9 16.1H16.2V17.8H9Z",fillRule:"evenodd"}]], '0 0 24 24')
const FileText = fillGlyph('IntaglioFileText', [["path",{d:"M6 3.8H14.4L19.2 8.6V20.2H6ZM13.4 4.8V9.6H18.2ZM9 11.8H16.2V13.4H9ZM9 14.6H16.2V16.2H9ZM9 17.4H13.4V19H9Z",fillRule:"evenodd"}]], '0 0 24 24')
const Filter = fillGlyph('IntaglioFilter', [["path","M3.8 5.4H20.2V7.5L14.1 13V18L9.9 19.8V13L3.8 7.5Z"]], '0 0 24 24')
const Flag = fillGlyph('IntaglioFlag', [["path","M4.7 4H7.2V20H4.7ZM7.2 4.8H19.7L16.4 9L19.7 13.2H7.2Z"]], '0 0 24 24')
const Focus = fillGlyph('IntaglioFocus', [["path","M3.5 3.5H9V5.8H5.8V9H3.5ZM15 3.5H20.5V9H18.2V5.8H15ZM18.2 15H20.5V20.5H15V18.2H18.2ZM3.5 15H5.8V18.2H9V20.5H3.5Z"],["circle",{cx:12,cy:12,r:2.8}]], '0 0 24 24')
const Folder = fillGlyph('IntaglioFolder', [["path","M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9Q20.6 7.2 20.6 8.9V17.5Q20.6 19.2 18.9 19.2H5.1Q3.4 19.2 3.4 17.5Z"]], '0 0 24 24')
const FolderOpen = fillGlyph('IntaglioFolderOpen', [["path","M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9V9.2H6.7L3.4 16.6Z"],["path","M7.8 11.2H21L17.6 19.2H4.4Z"]], '0 0 24 24')
const Font = fillGlyph('IntaglioFont', [["path",{d:"M10.4 4H13.6L19.8 20H16.8L15.4 16.2H8.6L7.2 20H4.2ZM9.5 13.8H14.5L12 6.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Forward = fillGlyph('IntaglioForward', [["path","M20.4 9.5L14.5 4.9V8.1H9.4Q3.6 8.1 3.6 13.9V18H6.4V13.9Q6.4 10.9 9.4 10.9H14.5V14.1Z"]], '0 0 24 24')
const Gateway = fillGlyph('IntaglioGateway', [["path",{d:"M3.8 12.5H20.2V19.5H3.8ZM6.5 15H8.5V17H6.5ZM10.2 15H12.2V17H10.2Z",fillRule:"evenodd"}],["path","M15.4 7.8H17.6V12.5H15.4ZM12.8 6.4A5 5 0 0 1 20.2 6.4L18.8 7.8A3 3 0 0 0 14.2 7.8ZM10.6 4.4A7.8 7.8 0 0 1 22.4 4.4L21 5.8A5.8 5.8 0 0 0 12 5.8Z"]], '0 0 24 24')
const Globe = fillGlyph('IntaglioGlobe', [["path",{"d":"M20.4 12A8.4 8.4 0 1 0 3.6 12A8.4 8.4 0 1 0 20.4 12ZM5.8 11H8.4Q8.6 7.8 10.2 5.6Q6.4 6.8 5.8 11ZM10.4 11H13.6Q13.3 7.6 12 5.4Q10.7 7.6 10.4 11ZM15.6 11H18.2Q17.6 6.8 13.8 5.6Q15.4 7.8 15.6 11ZM5.8 13Q6.4 17.2 10.2 18.4Q8.6 16.2 8.4 13ZM10.4 13Q10.7 16.4 12 18.6Q13.3 16.4 13.6 13ZM15.6 13Q15.4 16.2 13.8 18.4Q17.6 17.2 18.2 13Z","fillRule":"evenodd"}]], '0 0 24 24')
const Graph = fillGlyph('IntaglioGraph', [["path","M10.4 7.8L12.1 8.8L8.2 16L6.5 15ZM13.6 7.8L17.5 15L15.8 16L11.9 8.8ZM8.2 16.5H15.8V18.5H8.2Z"],["circle",{cx:12,cy:6,r:2.8}],["circle",{cx:6.2,cy:17.5,r:2.8}],["circle",{cx:17.8,cy:17.5,r:2.8}]], '0 0 24 24')
const GripVertical = fillGlyph('IntaglioGripVertical', [["path","M8.2 5H10.8V7.6H8.2ZM13.2 5H15.8V7.6H13.2ZM8.2 10.7H10.8V13.3H8.2ZM13.2 10.7H15.8V13.3H13.2ZM8.2 16.4H10.8V19H8.2ZM13.2 16.4H15.8V19H13.2Z"]], '0 0 24 24')
const Help = fillGlyph('IntaglioHelp', [["path",{d:"M20.4 12A8.4 8.4 0 1 0 3.6 12A8.4 8.4 0 1 0 20.4 12ZM10.9 15.4H13.1V17.4H10.9ZM11 13.8V12.2C11 11.2 12.6 10.6 12.9 9.7C13.1 9 12.6 8.5 11.9 8.5C11.1 8.5 10.7 9 10.6 9.8H8.6C8.7 7.9 10.1 6.7 12 6.7C14 6.7 15.3 7.9 15.2 9.7C15.1 11 13.6 11.7 13.1 12.5V13.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Hide = fillGlyph('IntaglioHide', [["path","M4.2 2.8L21.2 19.8L19.4 21.6L2.4 4.6Z"],["path","M9.6 5.9C10.4 5.8 11.2 5.7 12 5.7C16.2 5.7 19.6 7.8 21.6 12C20.9 13.4 20 14.6 18.9 15.6L15.4 12.1A3.4 3.4 0 0 0 11.9 8.6Z"],["path","M5.1 8.4L8.6 11.9A3.4 3.4 0 0 0 12.1 15.4L14.4 17.7C13.6 18.1 12.8 18.3 12 18.3C7.8 18.3 4.4 16.2 2.4 12C3.1 10.6 4 9.4 5.1 8.4Z"]], '0 0 24 24')
const History = fillGlyph('IntaglioHistory', [["path","M4.9 14.6A8.3 8.3 0 1 0 7.6 5.6L4.2 3.8V10.8H11.2L9.4 8.9A5.5 5.5 0 1 1 7.3 13.8Z"],["path","M11 8.1H13V11H15.9V13H11Z"]], '0 0 24 24')
const Home = fillGlyph('IntaglioHome', [["path",{d:"M3 10L11.1 3.6Q12 2.9 12.9 3.6L21 10V12.1H18.8V20H14.6V14.6H9.4V20H5.2V12.1H3Z",fillRule:"evenodd"}]], '0 0 24 24')
const Image = fillGlyph('IntaglioImage', [["path",{d:"M3.6 4.6H20.4V19.4H3.6ZM5.8 17.2H18.2V15.4L15.4 12.6L13 15L9.2 11.2L5.8 14.6ZM16.8 8.6A1.6 1.6 0 1 0 13.6 8.6A1.6 1.6 0 1 0 16.8 8.6Z",fillRule:"evenodd"}]], '0 0 24 24')
const ImportExport = fillGlyph('IntaglioImportExport', [["path","M3.5 9L8 4.5L12.5 9H9.3V19.5H6.7V9Z"],["path","M14.7 4.5H17.3V15H20.5L16 19.5L11.5 15H14.7Z"]], '0 0 24 24')
const Inbox = fillGlyph('IntaglioInbox', [["path",{d:"M3.6 12.2L7.3 5.4H16.7L20.4 12.2V19.5H3.6ZM5.9 11.8H9.1L10.6 14H13.4L14.9 11.8H18.1L15.6 7.6H8.4Z",fillRule:"evenodd"}]], '0 0 24 24')
const Info = fillGlyph('IntaglioInfo', [["path",{d:"M20.4 12A8.4 8.4 0 1 0 3.6 12A8.4 8.4 0 1 0 20.4 12ZM10.8 7.2H13.2V9.4H10.8ZM10.8 11H13.2V16.8H10.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Italic = fillGlyph('IntaglioItalic', [["path","M9.8 4H18.5V6.4H15.1L11.5 17.6H14.2V20H5.5V17.6H8.9L12.5 6.4H9.8Z"]], '0 0 24 24')
const Journal = fillGlyph('IntaglioJournal', [["path","M3.8 5H7.9Q9.7 5 11 6.2V19.6Q9.4 18.5 7.9 18.5H3.8ZM13 6.2Q14.3 5 16.1 5H20.2V18.5H16.1Q14.6 18.5 13 19.6Z"]], '0 0 24 24')
const Key = fillGlyph('IntaglioKey', [["path",{d:"M11.6 11.6L19 4.2L20.8 6L18.4 8.4L20.4 10.4L18.8 12L16.8 10L15.6 11.2L17.4 13L15.8 14.6L14 12.8L12.6 14.2A4.6 4.6 0 1 1 11.6 11.6ZM9.8 15.6A1.8 1.8 0 1 0 6.2 15.6A1.8 1.8 0 1 0 9.8 15.6Z",fillRule:"evenodd"}]], '0 0 24 24')
const Labels = fillGlyph('IntaglioLabels', [["path",{"d":"M3.6 4.4H10L18 12.4L12 18.4L3.6 10ZM8.4 7.4A1.4 1.4 0 1 0 5.6 7.4A1.4 1.4 0 1 0 8.4 7.4Z","fillRule":"evenodd"}],["path","M12.4 4.4H15.2L21.2 10.4L16.2 15.4L14.6 13.8L18.4 10.4Z"]], '0 0 24 24')
const Layers = fillGlyph('IntaglioLayers', [["path","M12 3.8L20.6 8.3L12 12.8L3.4 8.3Z"],["path","M3.4 12.4L5.6 11.2L12 14.6L18.4 11.2L20.6 12.4L12 16.9Z"],["path","M3.4 16.5L5.6 15.3L12 18.7L18.4 15.3L20.6 16.5L12 21Z"]], '0 0 24 24')
const Layout = fillGlyph('IntaglioLayout', [["path",{d:"M5.2 4.6H18.8Q21 4.6 21 6.8V17.2Q21 19.4 18.8 19.4H5.2Q3 19.4 3 17.2V6.8Q3 4.6 5.2 4.6ZM5.9 10.2H9.5V16.5H5.9ZM12.3 10.2H18.1V16.5H12.3Z",fillRule:"evenodd"}]], '0 0 24 24')
const Lightbulb = fillGlyph('IntaglioLightbulb', [["path","M8.8 16.2V14.3C6.8 13.1 5.8 11.2 5.8 9.2A6.2 6.2 0 1 1 18.2 9.2C18.2 11.2 17.2 13.1 15.2 14.3V16.2ZM9.4 17.8H14.6V20.4H9.4Z"]], '0 0 24 24')
const Link = fillGlyph('IntaglioLink', [["path","M10.4 7.2L13.6 4A4 4 0 0 1 19.2 9.6L16 12.8L14.2 11L17.4 7.8A1.5 1.5 0 0 0 15.3 5.7L12.1 8.9Z"],["path","M13.6 16.8L10.4 20A4 4 0 0 1 4.8 14.4L8 11.2L9.8 13L6.6 16.2A1.5 1.5 0 0 0 8.7 18.3L11.9 15.1Z"],["path","M8.5 13.7L13.7 8.5L15.5 10.3L10.3 15.5Z"]], '0 0 24 24')
const ListOrdered = fillGlyph('IntaglioListOrdered', [["path","M4.5 5.4H6.8V10.4H5V7.2H4.5ZM4 14.2H7.8V16.8L5.8 18H7.8V19.6H4V17.2L6 16V15.6H4Z"],["path","M10.5 6.4H20V8.8H10.5ZM10.5 11.2H20V13.6H10.5ZM10.5 16H18.5V18.4H10.5Z"]], '0 0 24 24')
const Location = fillGlyph('IntaglioLocation', [["path",{d:"M12 3.2C8 3.2 4.9 6.3 4.9 10C4.9 14.2 9.1 18.4 12 21C14.9 18.4 19.1 14.2 19.1 10C19.1 6.3 16 3.2 12 3.2ZM14.7 9.8A2.7 2.7 0 1 0 9.3 9.8A2.7 2.7 0 1 0 14.7 9.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Lock = fillGlyph('IntaglioLock', [["path","M7.4 10.6V7.6A4.6 4.6 0 0 1 16.6 7.6V10.6H14.4V7.6A2.4 2.4 0 0 0 9.6 7.6V10.6Z"],["path",{d:"M4.5 10.6H19.5V20.6H4.5ZM10.8 13.4H13.2V17.4H10.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const Love = fillGlyph('IntaglioLove', [["path","M12 20L4.9 13A4.7 4.7 0 0 1 11.5 6.4L12 6.9L12.5 6.4A4.7 4.7 0 0 1 19.1 13Z"]], '0 0 24 24')
const Mail = fillGlyph('IntaglioMail', [["path",{d:"M5.5 5.8H18.5Q20.4 5.8 20.4 7.7V16.3Q20.4 18.2 18.5 18.2H5.5Q3.6 18.2 3.6 16.3V7.7Q3.6 5.8 5.5 5.8ZM5.5 7.7L12 12.7L18.5 7.7V10.1L12 15.1L5.5 10.1Z",fillRule:"evenodd"}]], '0 0 24 24')
const Maximize = fillGlyph('IntaglioMaximize', [["path","M3.8 3.8H9.4V6.2H6.2V9.4H3.8ZM14.6 3.8H20.2V9.4H17.8V6.2H14.6ZM17.8 14.6H20.2V20.2H14.6V17.8H17.8ZM3.8 14.6H6.2V17.8H9.4V20.2H3.8Z"]], '0 0 24 24')
const Meal = fillGlyph('IntaglioMeal', [["path","M3.2 11.4H20.8A8.8 8.8 0 0 1 16.4 18.8V20H7.6V18.8A8.8 8.8 0 0 1 3.2 11.4ZM7.8 4.8H9.8V9.2H7.8ZM11 3.6H13V9.2H11ZM14.2 4.8H16.2V9.2H14.2Z"]], '0 0 24 24')
const Mic = fillGlyph('IntaglioMic', [["path","M9 6.6A3 3 0 0 1 15 6.6V12A3 3 0 0 1 9 12Z"],["path","M5.2 11.6H7.4A4.6 4.6 0 0 0 16.6 11.6H18.8A6.8 6.8 0 0 1 13.1 18.3V19H15.8V21H8.2V19H10.9V18.3A6.8 6.8 0 0 1 5.2 11.6Z"]], '0 0 24 24')
const Minus = fillGlyph('IntaglioMinus', [["path","M4.6 10.5H19.4V13.5H4.6Z"]], '0 0 24 24')
const Moon = fillGlyph('IntaglioMoon', [["path","M20.1 14.7Q17.9 20.4 12 20.4A8.4 8.4 0 0 1 9.8 3.9A6.7 6.7 0 0 0 20.1 14.7Z"]], '0 0 24 24')
const More = fillGlyph('IntaglioMore', [["path",{d:"M4.6 10.3H7.4V13.7H4.6ZM10.6 10.3H13.4V13.7H10.6ZM16.6 10.3H19.4V13.7H16.6Z",fillRule:"evenodd"}]], '0 0 24 24')
const Move = fillGlyph('IntaglioMove', [["path",{d:"M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9Q20.6 7.2 20.6 8.9V17.5Q20.6 19.2 18.9 19.2H5.1Q3.4 19.2 3.4 17.5ZM6.8 11.6H13.1V9.3L17.4 13.6L13.1 17.9V15.6H6.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const MoveDown = fillGlyph('IntaglioMoveDown', [["path",{d:"M14 4L14 12L19 12L12 21L5 12L10 12L10 6L12 4Z",fillRule:"evenodd"}]], '0 0 24 24')
const MoveLeft = fillGlyph('IntaglioMoveLeft', [["path",{d:"M20 14L12 14L12 19L3 12L12 5L12 10L18 10L20 12Z",fillRule:"evenodd"}]], '0 0 24 24')
const MoveRight = fillGlyph('IntaglioMoveRight', [["path",{d:"M4 10L12 10L12 5L21 12L12 19L12 14L6 14L4 12Z",fillRule:"evenodd"}]], '0 0 24 24')
const MoveUp = fillGlyph('IntaglioMoveUp', [["path",{d:"M10 20L10 12L5 12L12 3L19 12L14 12L14 18L12 20Z",fillRule:"evenodd"}]], '0 0 24 24')
const NewFolder = fillGlyph('IntaglioNewFolder', [["path",{d:"M3.4 6.6Q3.4 4.9 5.1 4.9H9.5L12.1 7.2H18.9Q20.6 7.2 20.6 8.9V17.5Q20.6 19.2 18.9 19.2H5.1Q3.4 19.2 3.4 17.5ZM11 9.5H13V12.2H15.7V14.2H13V16.9H11V14.2H8.3V12.2H11Z",fillRule:"evenodd"}]], '0 0 24 24')
const Notifications = fillGlyph('IntaglioNotifications', [["path","M5.1 15.2Q7.1 13.3 7.1 10.1V9.5A4.9 4.9 0 0 1 16.9 9.5V10.1Q16.9 13.3 18.9 15.2V17H5.1ZM9.7 18.7H14.3Q13.7 20.4 12 20.4Q10.3 20.4 9.7 18.7Z"]], '0 0 24 24')
const Now = fillGlyph('IntaglioNow', [["path","M12.4 3.4H16.2L13.8 9.1H19L10.8 20.6H8.2L10.3 14.4H5Z"]], '0 0 24 24')
const Offline = fillGlyph('IntaglioOffline', [["path","M4.2 2.8L21.2 19.8L19.4 21.6L2.4 4.6Z"],["path","M9.6 6.2A5.6 5.6 0 0 1 17.5 9.6H18.2A3.6 3.6 0 0 1 20.6 15.8Z"],["path","M6.2 10.6L14 18.4H6.4A3.8 3.8 0 0 1 6.2 10.6Z"]], '0 0 24 24')
const Package = fillGlyph('IntaglioPackage', [["path","M12 3L20 7.3L12 11.6L4 7.3Z"],["path","M4 8.9L11.2 12.8V21L4 16.8Z"],["path","M20 8.9L12.8 12.8V21L20 16.8Z"]], '0 0 24 24')
const Pause = fillGlyph('IntaglioPause', [["path","M5.8 4.8H10V19.2H5.8ZM14 4.8H18.2V19.2H14Z"]], '0 0 24 24')
const Payment = fillGlyph('IntaglioPayment', [["path",{d:"M3.5 5.2H20.5V18.8H3.5ZM3.5 8.4H20.5V10.8H3.5ZM6.5 14H11.5V16H6.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const Percent = fillGlyph('IntaglioPercent', [["path","M17.4 4.8L19.2 6.6L6.6 19.2L4.8 17.4Z"],["path",{d:"M10.4 7.6A2.8 2.8 0 1 0 4.8 7.6A2.8 2.8 0 1 0 10.4 7.6ZM8.7 7.6A1.1 1.1 0 1 0 6.5 7.6A1.1 1.1 0 1 0 8.7 7.6Z",fillRule:"evenodd"}],["path",{d:"M19.2 16.4A2.8 2.8 0 1 0 13.6 16.4A2.8 2.8 0 1 0 19.2 16.4ZM17.5 16.4A1.1 1.1 0 1 0 15.3 16.4A1.1 1.1 0 1 0 17.5 16.4Z",fillRule:"evenodd"}]], '0 0 24 24')
const Phone = fillGlyph('IntaglioPhone', [["path","M6.1 4.3Q7 3.5 7.9 4.4L11 7.5Q11.8 8.3 11 9.1L9.5 10.6Q11 13.1 13.4 14.5L14.9 13Q15.7 12.2 16.5 13L19.6 16.1Q20.5 17 19.7 17.9L18 19.6Q17.2 20.4 15.8 20Q7 17.3 4 8.2Q3.6 6.8 4.4 6Z"]], '0 0 24 24')
const PiggyBank = fillGlyph('IntaglioPiggyBank', [["path",{"d":"M18.4 10.8H20.4Q21 10.8 21 11.6V13.8Q21 14.6 20.4 14.6H18.6C18.1 15.9 17.3 16.9 16.4 17.5V20H13.8V18.2H9.6V20H7V17.4C5.1 16.3 4 14.5 4 12.4C4 9.5 6.9 7.6 11 7.6C14.7 7.6 17.5 9 18.4 10.8ZM9.6 9.8H13.6V11.4H9.6ZM16.4 11.8A1 1 0 1 0 14.4 11.8A1 1 0 1 0 16.4 11.8Z","fillRule":"evenodd"}],["path","M7.4 8.2L6.6 5.2L9.8 7.6Z"]], '0 0 24 24')
const Pin = fillGlyph('IntaglioPin', [["path","M11.6 3.5L20.5 12.4L18.4 14.5L9.5 5.6Z"],["path","M10.4 8.4L6.4 12.4L11.6 17.6L15.6 13.6Z"],["path","M8.2 14.4L9.6 15.8L4.8 20.6L3.4 19.2Z"]], '0 0 24 24')
const Play = fillGlyph('IntaglioPlay', [["path","M6.5 4.4L19.8 12L6.5 19.6Z"]], '0 0 24 24')
const Plus = fillGlyph('IntaglioPlus', [["path","M4.6 10.5H10.5V4.6H13.5V10.5H19.4V13.5H13.5V19.4H10.5V13.5H4.6Z"]], '0 0 24 24')
const Print = fillGlyph('IntaglioPrint', [["path","M7.1 3.8H16.9V7.8H7.1Z"],["path",{d:"M5.5 9.7H18.5Q20 9.7 20 11.2V16.2H17.5V12.8H6.5V16.2H4V11.2Q4 9.7 5.5 9.7ZM16.7 10.5H18.8V11.7H16.7Z",fillRule:"evenodd"}],["path","M8.3 14.5H15.7V20.2H8.3Z"]], '0 0 24 24')
const Profile = fillGlyph('IntaglioProfile', [["circle",{"cx":9.2,"cy":7,"r":3.3}],["path","M3.4 19.8V17.4Q3.4 12.8 8 12.8H11.6L10.4 15.6V19.8Z"],["path","M12.6 19.8L13.5 16L18.2 11.3L21 14.1L16.3 18.8Z"]], '0 0 24 24')
const Quote = fillGlyph('IntaglioQuote', [["path","M4 5H7.2V19H4ZM10 6.2H20V8.5H10ZM10 11H20V13.3H10ZM10 15.8H16.2V18.1H10Z"]], '0 0 24 24')
const Receipt = fillGlyph('IntaglioReceipt', [["path",{"d":"M5.4 3.6H18.6V20.4L15.3 18.2L12 20.4L8.7 18.2L5.4 20.4ZM8.2 7.4H15.8V9.6H8.2ZM8.2 11.8H15.8V14H8.2Z","fillRule":"evenodd"}]], '0 0 24 24')
const Redo = fillGlyph('IntaglioRedo', [["path","M20.5 9.5L14.5 4.5V8H9.5Q4 8 4 13.5V18.5H6.8V13.5Q6.8 10.8 9.5 10.8H14.5V14.5Z"]], '0 0 24 24')
const Refresh = fillGlyph('IntaglioRefresh', [["path","M4.2 10.6A8 8 0 0 1 16.8 5.6L18.8 3.6V10H12.4L14.8 7.6A5.4 5.4 0 0 0 6.8 11.2Z"],["path","M19.8 13.4A8 8 0 0 1 7.2 18.4L5.2 20.4V14H11.6L9.2 16.4A5.4 5.4 0 0 0 17.2 12.8Z"]], '0 0 24 24')
const Rename = fillGlyph('IntaglioRename', [["path",{d:"M4 20L5.3 14.2L15.6 3.9L20.1 8.4L9.8 18.7ZM12.7 6.8L14 5.5L18.5 10L17.2 11.3Z",fillRule:"evenodd"}]], '0 0 24 24')
const Reply = fillGlyph('IntaglioReply', [["path","M3.6 9.5L9.5 4.9V8.1H14.6Q20.4 8.1 20.4 13.9V18H17.6V13.9Q17.6 10.9 14.6 10.9H9.5V14.1Z"]], '0 0 24 24')
const ReplyAll = fillGlyph('IntaglioReplyAll', [["path","M3.2 9.5L8.2 5.3V8.1L6.6 9.5L8.2 10.9V13.7Z"],["path","M7.6 9.5L13.2 4.9V8.1H14.6Q20.4 8.1 20.4 13.9V18H17.6V13.9Q17.6 10.9 14.6 10.9H13.2V14.1Z"]], '0 0 24 24')
const RotateLeft = fillGlyph('IntaglioRotateLeft', [["path","M4.4 14.6A8.2 8.2 0 1 0 7.6 5.6L4.6 3.8V10.6H11.4L9.2 8.4A5.6 5.6 0 1 1 6.8 13.8Z"]], '0 0 24 24')
const RotateRight = fillGlyph('IntaglioRotateRight', [["path","M19.6 14.6A8.2 8.2 0 1 1 16.4 5.6L19.4 3.8V10.6H12.6L14.8 8.4A5.6 5.6 0 1 0 17.2 13.8Z"]], '0 0 24 24')
const Save = fillGlyph('IntaglioSave', [["path",{d:"M4.1 4.1H16.4L19.9 7.6V19.9H4.1ZM8 4.1V8.3H14.9V4.1ZM7.6 13V18H16.4V13Z",fillRule:"evenodd"}]], '0 0 24 24')
const Search = fillGlyph('IntaglioSearch', [["path",{"d":"M17.4 10.6A6.8 6.8 0 1 0 3.8 10.6A6.8 6.8 0 1 0 17.4 10.6ZM14.8 10.6A4.2 4.2 0 1 0 6.4 10.6A4.2 4.2 0 1 0 14.8 10.6Z","fillRule":"evenodd"}],["path","M14.4 16.4L16.4 14.4L20.8 18.8L18.8 20.8Z"]], '0 0 24 24')
const Security = fillGlyph('IntaglioSecurity', [["path",{d:"M12 2.8L19.8 5.6V12.4C19.8 16.5 16.4 19.6 12 21.2C7.6 19.6 4.2 16.5 4.2 12.4V5.6ZM10.9 14.8L16.2 9.5L14.7 8L10.9 11.8L9.1 10L7.6 11.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const Send = fillGlyph('IntaglioSend', [["path",{d:"M3.6 10.5L20.5 3.5L16.3 20.5L11.5 13.5ZM10 12.9L17.3 6.7L12 14Z",fillRule:"evenodd"}]], '0 0 24 24')
const Service = fillGlyph('IntaglioService', [["path","M6.4 18.4H18A3.6 3.6 0 0 0 18.2 11.2H17.5A5.6 5.6 0 0 0 6.6 10.6A3.8 3.8 0 0 0 6.4 18.4Z"]], '0 0 24 24')
const Settings = fillGlyph('IntaglioSettings', [["path",{d:"M10 3.5H14L14.6 6.1L16.3 7L18.9 6.4L20.9 9.8L19 11.5V12.5L20.9 14.2L18.9 17.6L16.3 17L14.6 17.9L14 20.5H10L9.4 17.9L7.7 17L5.1 17.6L3.1 14.2L5 12.5V11.5L3.1 9.8L5.1 6.4L7.7 7L9.4 6.1ZM14.7 12A2.7 2.7 0 1 0 9.3 12A2.7 2.7 0 1 0 14.7 12Z",fillRule:"evenodd"}]], '0 0 24 24')
const Share = fillGlyph('IntaglioShare', [["path","M5.9 11L16.9 5.3L18 7.4L9.2 12L18 16.6L16.9 18.7L5.9 13Z"],["circle",{cx:6,cy:12,r:2.8}],["circle",{cx:17.9,cy:6,r:2.8}],["circle",{cx:17.9,cy:18,r:2.8}]], '0 0 24 24')
const Show = fillGlyph('IntaglioShow', [["path",{d:"M2.4 12C4.5 7.8 7.9 5.8 12 5.8C16.1 5.8 19.5 7.8 21.6 12C19.5 16.2 16.1 18.2 12 18.2C7.9 18.2 4.5 16.2 2.4 12ZM15.4 12A3.4 3.4 0 1 0 8.6 12A3.4 3.4 0 1 0 15.4 12Z",fillRule:"evenodd"}],["circle",{cx:12,cy:12,r:1.6}]], '0 0 24 24')
const SidebarClose = fillGlyph('IntaglioSidebarClose', [["path",{"d":"M5.2 4.4H18.8Q21 4.4 21 6.6V17.4Q21 19.6 18.8 19.6H5.2Q3 19.6 3 17.4V6.6Q3 4.4 5.2 4.4ZM9.8 6.8V17.2H18.4V6.8Z","fillRule":"evenodd"}],["path","M16.8 9.2L14 12L16.8 14.8L15.4 16.2L11.2 12L15.4 7.8Z"]], '0 0 24 24')
const SidebarOpen = fillGlyph('IntaglioSidebarOpen', [["path",{"d":"M5.2 4.4H18.8Q21 4.4 21 6.6V17.4Q21 19.6 18.8 19.6H5.2Q3 19.6 3 17.4V6.6Q3 4.4 5.2 4.4ZM9.8 6.8V17.2H18.4V6.8Z","fillRule":"evenodd"}],["path","M11.6 9.2L14.4 12L11.6 14.8L13 16.2L17.2 12L13 7.8Z"]], '0 0 24 24')
const SignIn = fillGlyph('IntaglioSignIn', [["path","M11 4.2H17.4Q19.8 4.2 19.8 6.6V17.4Q19.8 19.8 17.4 19.8H11V17.2H17.2V6.8H11Z"],["path","M3.6 10.7H10.6V7.6L15.6 12L10.6 16.4V13.3H3.6Z"]], '0 0 24 24')
const SignOut = fillGlyph('IntaglioSignOut', [["path","M13 4.2H6.6Q4.2 4.2 4.2 6.6V17.4Q4.2 19.8 6.6 19.8H13V17.2H6.8V6.8H13Z"],["path","M9.2 10.7H15.4V7.6L20.4 12L15.4 16.4V13.3H9.2Z"]], '0 0 24 24')
const Skip = fillGlyph('IntaglioSkip', [["path","M4.7 5.2L15.6 12L4.7 18.8ZM17.2 5.2H20V18.8H17.2Z"]], '0 0 24 24')
const Sliders = fillGlyph('IntaglioSliders', [["path","M4 6.5H20V8.5H4ZM4 15.5H20V17.5H4Z"],["rect",{x:7,y:4.7,width:5,height:5.6,rx:0.8}],["rect",{x:12,y:13.7,width:5,height:5.6,rx:0.8}]], '0 0 24 24')
const Split = fillGlyph('IntaglioSplit', [["path",{"d":"M5.2 4.4H18.8Q21 4.4 21 6.6V17.4Q21 19.6 18.8 19.6H5.2Q3 19.6 3 17.4V6.6Q3 4.4 5.2 4.4ZM5.8 7V17H10.8V7ZM13.2 7V17H18.2V7Z","fillRule":"evenodd"}]], '0 0 24 24')
const Stats = fillGlyph('IntaglioStats', [["path","M3.8 4H6V18H20.5V20.2H3.8Z"],["path","M7.8 12H10.8V16.8H7.8ZM12.4 8.8H15.4V16.8H12.4ZM17 5.2H20V16.8H17Z"]], '0 0 24 24')
const Stop = fillGlyph('IntaglioStop', [["path","M5.5 5.5H18.5V18.5H5.5Z"]], '0 0 24 24')
const Structure = fillGlyph('IntaglioStructure', [["path","M9.4 3.5H14.6V8.7H9.4ZM11 8.7H13V11H19V15.1H17V13H7V15.1H5V11H11ZM3.5 15.1H8.5V20.1H3.5ZM15.5 15.1H20.5V20.1H15.5Z"]], '0 0 24 24')
const Sun = fillGlyph('IntaglioSun', [["circle",{cx:12,cy:12,r:4.5}],["path","M11 3.2H13V6H11ZM11 18H13V20.8H11ZM3.2 11H6V13H3.2ZM18 11H20.8V13H18Z"],["path","M5.1 6.5L6.5 5.1L8.5 7.1L7.1 8.5ZM15.5 7.1L17.5 5.1L18.9 6.5L16.9 8.5ZM5.1 17.5L7.1 15.5L8.5 16.9L6.5 18.9ZM15.5 16.9L16.9 15.5L18.9 17.5L17.5 18.9Z"]], '0 0 24 24')
const Supplement = fillGlyph('IntaglioSupplement', [["path",{d:"M5.2 13L13 5.2A4 4 0 1 1 18.8 11L11 18.8A4 4 0 1 1 5.2 13ZM11.8 9.2L14.8 12.2L17.1 9.9A1.8 1.8 0 0 0 14.5 7.3Z",fillRule:"evenodd"}]], '0 0 24 24')
const Swap = fillGlyph('IntaglioSwap', [["path","M3.7 7H15.6V3.9L20.3 8.6L15.6 13.3V10.2H3.7Z"],["path","M20.3 17H8.4V20.1L3.7 15.4L8.4 10.7V13.8H20.3Z"]], '0 0 24 24')
const Tag = fillGlyph('IntaglioTag', [["path",{d:"M4 4H10.7L19.7 13.1L13.1 19.7L4 10.7ZM8.8 7.3A1.5 1.5 0 1 0 5.8 7.3A1.5 1.5 0 1 0 8.8 7.3Z",fillRule:"evenodd"}]], '0 0 24 24')
const Target = fillGlyph('IntaglioTarget', [["path",{d:"M20.4 12A8.4 8.4 0 1 0 3.6 12A8.4 8.4 0 1 0 20.4 12ZM17.8 12A5.8 5.8 0 1 0 6.2 12A5.8 5.8 0 1 0 17.8 12ZM15.2 12A3.2 3.2 0 1 0 8.8 12A3.2 3.2 0 1 0 15.2 12Z",fillRule:"evenodd"}]], '0 0 24 24')
const Tasks = fillGlyph('IntaglioTasks', [["path","M3.8 7.3L5.2 5.9L6.5 7.2L8.8 4.9L10.2 6.3L6.5 10ZM3.8 15.3L5.2 13.9L6.5 15.2L8.8 12.9L10.2 14.3L6.5 18Z"],["path","M12.2 6.8H20V9.1H12.2ZM12.2 14.8H20V17.1H12.2Z"]], '0 0 24 24')
const Terminal = fillGlyph('IntaglioTerminal', [["path",{d:"M4 4.4H20V19.6H4ZM7.2 9.4L8.6 8L12.4 11.8L8.6 15.6L7.2 14.2L9.6 11.8ZM12.8 13.8H17.2V15.6H12.8Z",fillRule:"evenodd"}]], '0 0 24 24')
const TextAlignLeft = fillGlyph('IntaglioTextAlignLeft', [["path","M4 5.2H20V7.4H4ZM4 9.2H14.5V11.4H4ZM4 13.2H20V15.4H4ZM4 17.2H14.5V19.4H4Z"]], '0 0 24 24')
const Threads = fillGlyph('IntaglioThreads', [["path","M5 4.2H14Q15.8 4.2 15.8 6V11.8Q15.8 13.6 14 13.6H8.2L4.6 16.6V13.6Q3.4 13.5 3.4 11.8V6Q3.4 4.2 5 4.2Z"],["path","M17.4 8.2H18.8Q20.6 8.2 20.6 10V15.4Q20.6 17.2 18.8 17.2V20.2L15.2 17.2H10.4Q9 17.2 9 15.8V15.2H14Q17.4 15.2 17.4 11.8Z"]], '0 0 24 24')
const ThumbDown = fillGlyph('IntaglioThumbDown', [["path","M3.8 4.4H7.4V14H3.8Z"],["path","M8.8 13.4L12 19.6Q12.8 20.4 14 19.8Q15 19.2 14.8 17.6L14.2 14.6H18.4Q20.4 14.6 20 12.4L19.1 6.4Q18.8 4.4 16.8 4.4H8.8Z"]], '0 0 24 24')
const ThumbUp = fillGlyph('IntaglioThumbUp', [["path","M3.8 10H7.4V19.6H3.8Z"],["path","M8.8 10.6L12 4.4Q12.8 3.6 14 4.2Q15 4.8 14.8 6.4L14.2 9.4H18.4Q20.4 9.4 20 11.6L19.1 17.6Q18.8 19.6 16.8 19.6H8.8Z"]], '0 0 24 24')
const Timeline = fillGlyph('IntaglioTimeline', [["path","M4 4H6.4V20H4Z"],["rect",{"x":8.2,"y":5,"width":7.4,"height":3,"rx":1}],["rect",{"x":10.6,"y":10.5,"width":9.4,"height":3,"rx":1}],["rect",{"x":8.2,"y":16,"width":8.2,"height":3,"rx":1}]], '0 0 24 24')
const Tip = fillGlyph('IntaglioTip', [["path","M9.4 16.2V14.4C7.6 13.4 6.8 11.8 6.8 10A5.2 5.2 0 1 1 17.2 10C17.2 11.8 16.4 13.4 14.6 14.4V16.2ZM9.8 17.8H14.2V20.4H9.8Z"],["path","M11 2H13V4H11ZM3.6 5.4L5 4L6.6 5.6L5.2 7ZM17.4 5.6L19 4L20.4 5.4L18.8 7ZM2.4 10H4.8V12H2.4ZM19.2 10H21.6V12H19.2Z"]], '0 0 24 24')
const Trend = fillGlyph('IntaglioTrend', [["path","M3.8 4H6V18H20.5V20.2H3.8Z"],["path","M7.4 15.6L11.2 11.8L14.2 14.4L19.8 8.2L18.1 6.6L14 11.2L11 8.6L5.8 14Z"]], '0 0 24 24')
const TrendDown = fillGlyph('IntaglioTrendDown', [["path","M3.4 7.6L9.5 13.7L13 10.2L17.4 14.6L15 17H20.5V11.5L18.9 13.1L13 7.2L9.5 10.7L4.9 6.1Z"]], '0 0 24 24')
const TrendUp = fillGlyph('IntaglioTrendUp', [["path","M3.4 16.4L9.5 10.3L13 13.8L17.4 9.4L15 7H20.5V12.5L18.9 10.9L13 16.8L9.5 13.3L4.9 17.9Z"]], '0 0 24 24')
const Trophy = fillGlyph('IntaglioTrophy', [["path","M7.4 4.2H16.6V10A4.6 4.6 0 0 1 7.4 10Z"],["path",{"d":"M3.6 6H7.4V12H6.4Q3.6 12 3.6 9.2ZM5.6 8V9.2Q5.6 10 6.4 10H7.4V8Z","fillRule":"evenodd"}],["path",{"d":"M16.6 6H20.4V9.2Q20.4 12 17.6 12H16.6ZM16.6 8V10H17.6Q18.4 10 18.4 9.2V8Z","fillRule":"evenodd"}],["path","M10.7 14H13.3V17.4H16.6V19.8H7.4V17.4H10.7Z"]], '0 0 24 24')
const Underline = fillGlyph('IntaglioUnderline', [["path","M6.2 4H8.8V11.6A3.2 3.2 0 0 0 15.2 11.6V4H17.8V11.6A5.8 5.8 0 0 1 6.2 11.6ZM4.5 18H19.5V20.4H4.5Z"]], '0 0 24 24')
const Undo = fillGlyph('IntaglioUndo', [["path","M3.5 9.5L9.5 4.5V8H14.5Q20 8 20 13.5V18.5H17.2V13.5Q17.2 10.8 14.5 10.8H9.5V14.5Z"]], '0 0 24 24')
const Upload = fillGlyph('IntaglioUpload', [["path","M4 13.7H6.7V17.6H17.3V13.7H20V18.4L18.1 20.3H5.9L4 18.4Z"],["path","M7 8.7L12 3.7L17 8.7H13.3V14.8H10.7V8.7Z"]], '0 0 24 24')
const VerifiedUser = fillGlyph('IntaglioVerifiedUser', [["circle",{"cx":9.2,"cy":7,"r":3.3}],["path","M3.4 19.8V17.4Q3.4 12.8 8 12.8H11.6Q12.2 12.8 12.6 13.1L10.8 15.2V19.8Z"],["path","M12.6 16.8L14.2 15.2L15.8 16.8L19.4 13.2L21 14.8L15.8 20Z"]], '0 0 24 24')
const Video = fillGlyph('IntaglioVideo', [["path","M3 6.2H15.2V17.8H3ZM16.2 9.6L21 6.4V17.6L16.2 14.4Z"]], '0 0 24 24')
const Waiting = fillGlyph('IntaglioWaiting', [["path","M5 3.6H19V6H5ZM5 18H19V20.4H5Z"],["path",{"d":"M6.8 6H17.2V8.2L13.6 12L17.2 15.8V18H6.8V15.8L10.4 12L6.8 8.2ZM9.2 7.6L12 10.4L14.8 7.6ZM9.2 16.4H14.8L12 13.6Z","fillRule":"evenodd"}]], '0 0 24 24')
const Wallet = fillGlyph('IntaglioWallet', [["path",{d:"M4.2 5.2H18.5V7.5H5.8V8.5H20.5V18.8H4.2ZM14.5 12H20.5V15.4H14.5Z",fillRule:"evenodd"}]], '0 0 24 24')
const Weight = fillGlyph('IntaglioWeight', [["path",{"d":"M5.6 4H18.4Q20.4 4 20.4 6V18Q20.4 20 18.4 20H5.6Q3.6 20 3.6 18V6Q3.6 4 5.6 4ZM6.6 11.4A5.4 5.4 0 0 1 17.4 11.4H15.4L12 11.4Z","fillRule":"evenodd"}],["path","M11.2 11.4L13.4 7.4L15 8.4L12.8 12.2Z"]], '0 0 24 24')
const WindowMaximize = fillGlyph('IntaglioWindowMaximize', [["path",{"d":"M6 4.2H18Q19.8 4.2 19.8 6V18Q19.8 19.8 18 19.8H6Q4.2 19.8 4.2 18V6Q4.2 4.2 6 4.2ZM7 7V17H17V7Z","fillRule":"evenodd"}]], '0 0 24 24')
const WindowMinimize = fillGlyph('IntaglioWindowMinimize', [["path",{d:"M4.6 10.5H19.4V13.5H4.6Z",fillRule:"evenodd"}]], '0 0 24 24')
const WindowRestore = fillGlyph('IntaglioWindowRestore', [["path","M8.2 4H18.2Q20 4 20 5.8V15.8H17.4V6.6H8.2Z"],["path",{"d":"M5.6 8.2H14.4Q16 8.2 16 9.8V18.4Q16 20 14.4 20H5.6Q4 20 4 18.4V9.8Q4 8.2 5.6 8.2ZM6.6 10.8V17.4H13.4V10.8Z","fillRule":"evenodd"}]], '0 0 24 24')
const Workout = fillGlyph('IntaglioWorkout', [["path","M2.8 10.6H5.2V13.4H2.8ZM9.2 10.6H14.8V13.4H9.2ZM18.8 10.6H21.2V13.4H18.8Z"],["rect",{"x":5.2,"y":7,"width":4,"height":10,"rx":1}],["rect",{"x":14.8,"y":7,"width":4,"height":10,"rx":1}]], '0 0 24 24')
const ZoomIn = fillGlyph('IntaglioZoomIn', [["path",{"d":"M17.4 10.6A6.8 6.8 0 1 0 3.8 10.6A6.8 6.8 0 1 0 17.4 10.6ZM14.8 10.6A4.2 4.2 0 1 0 6.4 10.6A4.2 4.2 0 1 0 14.8 10.6Z","fillRule":"evenodd"}],["path","M14.4 16.4L16.4 14.4L20.8 18.8L18.8 20.8Z"],["path","M9.7 7.8H11.5V9.7H13.4V11.5H11.5V13.4H9.7V11.5H7.8V9.7H9.7Z"]], '0 0 24 24')
const ZoomOut = fillGlyph('IntaglioZoomOut', [["path",{"d":"M17.4 10.6A6.8 6.8 0 1 0 3.8 10.6A6.8 6.8 0 1 0 17.4 10.6ZM14.8 10.6A4.2 4.2 0 1 0 6.4 10.6A4.2 4.2 0 1 0 14.8 10.6Z","fillRule":"evenodd"}],["path","M14.4 16.4L16.4 14.4L20.8 18.8L18.8 20.8Z"],["path","M7.8 9.7H13.4V11.5H7.8Z"]], '0 0 24 24')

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
 * Sigrid original solid carved icon pack (filled silhouettes with crisp evenodd negative-space cutouts for high-contrast ADHD legibility).
 * Pass to `<IconProvider pack={…}>` at the app root to switch `<Icon name="…" />` and all toolkit chrome.
 */
export const INTAGLIO_ICONS: IconPack = {
  id: 'intaglio',
  label: 'Intaglio',
  icons: ICONS,
  chrome: CHROME,
}
