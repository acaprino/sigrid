// Semantic icon layer (R6). A component asks `Icon` for a meaning such as `settings` or `delete`, and `IconProvider`
// chooses which official 24px icon pack draws it (`DREAMDIVER_ICONS` by default, or an optional pack such as
// `COOLICONS` from `@acaprino/sigrid/icons-coolicons` or `LUCIDE_ICONS` from `@acaprino/sigrid/icons-lucide`).
// Axiom (no cross-pack fallback): when an app chooses pack X, every icon MUST come from pack X itself — never
// falling back to `DREAMDIVER_ICONS` or another pack. A new meaning added to `ICON_NAMES` is drawn in
// Dreamdiver and mapped in every upstream pack using its exact match or the semantically/graphically closest
// glyph from that same pack. The toolkit's own controls read `Icon` wherever a name fits, and otherwise use pack-aware
// chrome glyphs (`src/internal/chrome-glyphs.tsx`) so internal chevrons, checks, grips and sort arrows switch together.
import { DREAMDIVER_ICONS } from './internal/DreamdiverIcons'
import { packOr } from './internal/default-icons'
import { useActiveIconPack, type IconPack } from './internal/icon-pack'
import { cn } from './lib/utils'

/**
 * What an icon can mean: the main views, the sidebar's groups, the settings sections, the entries of the menus
 * (the «…» actions, the profile menu, the «Move to…» places, the view bar's filter and sort), the rows of a tree of
 * files (`folder`, `folderOpen` for a folder shown open, `file`), the four tones of a message (`info`, `check`,
 * `alert` for a warning, `error` for a failure), and the parts of a project and of a system. `error` is the one look of
 * a failure, the circle with an X, wherever one is shown: a `Note`, a toast, a progress and a step that failed; it is
 * never `info` (the circle with an «i»).
 * The parts of a project and of a system, each a meaning no other name has: `code` (source code, a symbol of it),
 * `branch` (a line of work that leaves another), `package` (a unit that is built or shipped), `layers` (things one over
 * the other, a group that opens in place), `graph` (things joined by relations; what holds what is `structure`),
 * `gateway` (the way in to a system; what answers behind it is a `service`), `device` (a computer, a phone), `key` (what
 * proves who one is; the person is `account`), `globe` (the web, and a thing that is out there) and `external`, a press
 * that leaves the app (a page opened in the browser; `link` is the address). `globe` says what a thing is, `external`
 * what a press does: a thing outside what a graph is about is neither, it says so with the word «external»
 * (`GraphNode.external`).
 * And of a workspace: `terminal` (a shell, a command line), `split` (a pane divided in two, the action that divides one)
 * and `sliders` (the settings of one thing, as `settings` is those of the app).
 * And of an app for a person's day, on a phone as on a computer: `home` (the first place, the overview), `journal` (a
 * record kept day by day), `stats` (figures over time, a place of charts) and `trend` (one figure's line), `cart` (what
 * is to be bought), `share` (send a thing to another person or app), `camera` (take a picture) and `image` (a picture,
 * one chosen from the library), `crop` (cut a picture), `favorite` (a thing kept among the chosen ones) and `love` (what
 * a person likes), `target` (a goal), `addDate` (put a thing on a day), `addUser` (invite or add a person), `lock` (a
 * thing kept private, a locked feature), `location` (a place), `payment` (a card, a subscription paid), `security`
 * (protection, privacy), `show` and `hide` (what is hidden, as a password), `offline` (no connection, not synced),
 * `skip` (go past a step), `swap` (put one thing in place of another), `bug` (a fault to report), `help` (a question,
 * the help) and `meal` (a meal, a dish).
 * And `flag`: how much a thing matters, its priority (a mark set on it).
 * And `comment`: a remark written on a thing, and the place where its remarks are read and written (one speech bubble);
 * `threads` is a conversation, messages that answer each other.
 * And for scheduling, recurring work, notes and completion: `calendarDays` (upcoming days on a calendar),
 * `calendarRange` (a span of days across a calendar), `sunrise` (morning, tomorrow), `alarm` (a timed reminder),
 * `snooze` (postpone to a later time), `timer` (a countdown or focus timer), `checkCircle` (a completed item),
 * `stickyNote` (a quick note), `listPlus` (add to or create a list), `clipboardList` (a structured plan or project),
 * `repeat` (a recurring schedule or loop) and `chevronUp` (collapse or move upward, matching `chevron` and `chevronDown`).
 * And everyday topics and subjects for personal spaces, areas and collections: home and family (`sofa`, `bath`, `lamp`,
 * `baby`, `pawPrint`, `cat`, `dog`), work and study (`briefcase`, `building`, `graduationCap`, `library`, `notebook`,
 * `laptop`, `fileText`), travel and transport (`rocket`, `plane`, `map`, `compass`, `tent`, `luggage`, `train`, `ship`,
 * `car`, `bike`, `mountain`, `palmTree`), health and sport (`heartPulse`, `stethoscope`, `apple`, `activity`, `footprints`,
 * `waves`, `smile`), money and shopping (`banknote`, `shoppingBag`, `gift`), food and drink (`coffee`, `cookingPot`,
 * `pizza`, `wine`, `beer`, `cake`, `carrot`), nature and animals (`sprout`, `leaf`, `pineTree`, `snowflake`, `flame`,
 * `droplet`, `bird`, `fish`), leisure and tools (`music`, `gamepad`, `penTool`, `headphones`, `guitar`, `tv`,
 * `partyPopper`, `puzzle`, `hammer`, `wrench`, `paintbrush`, `shirt`, `scissors`).
 * And for audio state, market data and system workflows: `volume` (active audio, a speaker with waves) and `mute`
 * (muted audio, the same speaker with an X), `candlestick` (a candlestick price chart with wicks on an axis; a single
 * value's line is `trend`), `cpu` (a processor, compute process or agent), `queue` (items or messages waiting in line
 * with direction; a numbered text list is `listOrdered`), and `feature` (a product capability or modular block; the
 * parts a system is made of is `structure`).
 */
export const ICON_NAMES = [
  'all',
  'tag',
  'labels',
  'more',
  'notifications',
  'settings',
  'account',
  'appearance',
  'colors',
  'layout',
  'font',
  'animations',
  'dateTime',
  'ai',
  'importExport',
  'data',
  'service',
  'rename',
  'changeIcon',
  'move',
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
  'delete',
  'newFolder',
  'folder',
  'folderOpen',
  'file',
  'profile',
  'structure',
  'signOut',
  'now',
  'focus',
  'column',
  'date',
  'filter',
  'clearFilter',
  'threads',
  'sidebarClose',
  'sidebarOpen',
  'print',
  'download',
  'upload',
  'underline',
  'listOrdered',
  'quote',
  'undo',
  'redo',
  'inbox',
  'mail',
  'check',
  'minus',
  'tasks',
  'clock',
  'waiting',
  'history',
  'send',
  'archive',
  'contacts',
  'mic',
  'search',
  'plus',
  'chevron',
  'chevronDown',
  'back',
  'pin',
  'attach',
  'refresh',
  'reply',
  'replyAll',
  'forward',
  'close',
  'windowMinimize',
  'windowMaximize',
  'windowRestore',
  'moon',
  'sun',
  'link',
  'bold',
  'italic',
  'bulletList',
  'info',
  'copy',
  'pause',
  'play',
  'stop',
  'video',
  'alert',
  'error',
  'code',
  'branch',
  'package',
  'layers',
  'graph',
  'gateway',
  'device',
  'key',
  'globe',
  'external',
  'terminal',
  'split',
  'sliders',
  'thumbUp',
  'thumbDown',
  'rotate-left',
  'rotate-right',
  'weight',
  'workout',
  'supplement',
  'tip',
  'trophy',
  'cutlery',
  'home',
  'journal',
  'stats',
  'trend',
  'cart',
  'share',
  'camera',
  'image',
  'crop',
  'favorite',
  'love',
  'target',
  'addDate',
  'addUser',
  'lock',
  'location',
  'payment',
  'security',
  'show',
  'hide',
  'offline',
  'skip',
  'swap',
  'bug',
  'help',
  'meal',
  'bed',
  'receipt',
  'wallet',
  'coins',
  'piggyBank',
  'calculator',
  'crown',
  'lightbulb',
  'save',
  'door',
  'bank',
  'phone',
  'delivery',
  'feed',
  'percent',
  'signIn',
  'zoomIn',
  'zoomOut',
  'trendUp',
  'trendDown',
  'verifiedUser',
  'timeline',
  'flag',
  'comment',
  'calendarDays',
  'sunrise',
  'calendarRange',
  'alarm',
  'snooze',
  'checkCircle',
  'stickyNote',
  'timer',
  'listPlus',
  'repeat',
  'chevronUp',
  'clipboardList',
  'sofa',
  'bath',
  'lamp',
  'baby',
  'pawPrint',
  'cat',
  'dog',
  'briefcase',
  'building',
  'graduationCap',
  'library',
  'notebook',
  'laptop',
  'fileText',
  'rocket',
  'plane',
  'map',
  'compass',
  'tent',
  'luggage',
  'train',
  'ship',
  'car',
  'bike',
  'mountain',
  'palmTree',
  'heartPulse',
  'stethoscope',
  'apple',
  'activity',
  'footprints',
  'waves',
  'smile',
  'banknote',
  'shoppingBag',
  'gift',
  'coffee',
  'cookingPot',
  'pizza',
  'wine',
  'beer',
  'cake',
  'carrot',
  'sprout',
  'leaf',
  'pineTree',
  'snowflake',
  'flame',
  'droplet',
  'bird',
  'fish',
  'music',
  'gamepad',
  'penTool',
  'headphones',
  'guitar',
  'tv',
  'partyPopper',
  'puzzle',
  'hammer',
  'wrench',
  'paintbrush',
  'shirt',
  'scissors',
  'bread',
  'grains',
  'cheese',
  'egg',
  'energy',
  'dna',
  'science',
  'run',
  'male',
  'female',
  'nonbinary',
  'keyboard',
  'barcode',
  'sort',
  'temperature',
  'ban',
  'volume',
  'mute',
  'candlestick',
  'cpu',
  'queue',
  'feature',
] as const
export type IconName = (typeof ICON_NAMES)[number]

const ICON_NAME_SET = new Set<string>(ICON_NAMES)

/** True for a value that names an icon (a name that comes from data, as a sidebar item's `icon`). */
export function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && ICON_NAME_SET.has(value)
}

export { DREAMDIVER_ICONS }

/** The active icon pack (`DREAMDIVER_ICONS` by default, or the pack given to the enclosing `IconProvider`). */
export function useIconPack(): IconPack {
  return packOr(useActiveIconPack())
}

/**
 * An icon by its meaning, drawn from the active icon pack (`DREAMDIVER_ICONS` by default, or the pack passed to
 * `IconProvider`). Decorative: the label next to it names the thing, so it is hidden from screen readers. A name
 * the catalogue does not define (from data) is an empty slot of the same size, so the row keeps its alignment (R6).
 */
export function Icon({ name, filled = false, className }: { name: IconName | (string & {}); filled?: boolean | undefined; className?: string | undefined }) {
  const pack = useIconPack()
  const Glyph = isIconName(name) ? (filled ? pack.filled?.[name] : undefined) ?? pack.icons[name] : undefined
  const iconClass = className ? cn('size-4', className) : 'size-4'
  return (
    <span aria-hidden="true" data-icon={name} data-filled={filled ? '' : undefined} className="inline-flex shrink-0">
      {Glyph ? <Glyph className={iconClass} /> : <span data-icon-empty="" className={iconClass} />}
    </span>
  )
}
