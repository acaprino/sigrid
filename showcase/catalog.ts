// The showcase's progression, its reference pages, and the home of each live demo.
import type { IconName } from '../src/primitives'

type Chapter = {
  id: string
  label: string
  icon: IconName
  description: string
}

export const OVERVIEW = { id: 'overview', label: 'Overview', icon: 'all' } as const

export const BUILDING_BLOCKS = [
  { id: 'primitives', label: 'Primitives', icon: 'package', description: 'Individual controls and surfaces such as buttons, inputs, and layout primitives.' },
  { id: 'components', label: 'Components', icon: 'layers', description: 'Primitives combined for one task, such as a labelled form field or a date picker.' },
  { id: 'assemblies', label: 'Assemblies', icon: 'structure', description: 'Complete features, such as a conversation, a data table, or a terminal.' },
  { id: 'layouts', label: 'Layouts', icon: 'layout', description: 'Screen recipes, navigation patterns, and the app shell that brings them together.' },
  { id: 'prototypes', label: 'App prototypes', icon: 'device', description: 'Whole apps that show how the same parts work together on desktop and mobile.' },
] as const satisfies readonly Chapter[]

export const REFERENCE = [
  { id: 'foundations', label: 'Foundations', icon: 'appearance', description: 'Themes, tokens, and motion shared by every level.' },
  { id: 'icons', label: 'Icons', icon: 'changeIcon', description: 'Browse all 10 official icon packs and search by drawing or meaning in English and Italian.' },
  { id: 'guidelines', label: 'Guidelines', icon: 'tasks', description: 'Design rules and the checklist for reviewing a screen.' },
  { id: 'philosophy', label: 'Design principles', icon: 'info', description: 'The decisions behind Sigrid’s calm, ADHD-first interface.' },
  { id: 'agents', label: 'For agents', icon: 'ai', description: 'Use Sigrid with Claude Code, Codex, Cursor or a harness of your own: from an empty folder to a checked app.' },
] as const satisfies readonly Chapter[]

export const VIEWS = [OVERVIEW, ...BUILDING_BLOCKS, ...REFERENCE] as const
export type ViewId = (typeof VIEWS)[number]['id']
// Existing guide links and bookmarks used these names before the chapters were introduced.
export type ViewTarget = ViewId | 'practices' | 'examples'

export const PROTOTYPES = [
  { id: 'examples-daylist', name: 'Daylist', title: 'Daylist · Tasks', icon: 'tasks', keywords: 'today stack capture kanban board' },
  { id: 'examples-mailroom', name: 'Mailroom', title: 'Mailroom · Inbox', icon: 'mail', keywords: 'inbox triage reply' },
  { id: 'examples-runbench', name: 'Runbench', title: 'Runbench · Terminal workspace', icon: 'threads', keywords: 'agent session code' },
  { id: 'examples-disk-sweep', name: 'Disk Sweep', title: 'Disk Sweep · Cleanup', icon: 'layout', keywords: 'scan files reclaim space' },
  { id: 'examples-leaf-notes', name: 'Leaf Notes', title: 'Leaf Notes · Notebook', icon: 'file', keywords: 'edit document archive' },
  { id: 'examples-almanac', name: 'Almanac', title: 'Almanac · Wiki', icon: 'globe', keywords: 'wiki article reading handbook docs knowledge base pages index footnotes' },
  { id: 'examples-field-studio', name: 'Field Studio', title: 'Field Studio · Signup', icon: 'account', keywords: 'account authentication onboarding wizard' },
  { id: 'examples-plate', name: 'Plate', title: 'Plate · A day of meals', icon: 'meal', keywords: 'phone home protagonist hero ring figure meals diary stats plan week days strip head large title feed cards picture photo media quiet ground' },
  { id: 'examples-ridge', name: 'Ridge', title: 'Ridge · Walks in the mountains', icon: 'globe', keywords: 'phone travel outdoor trails hikes feed cards picture over photo chips filter week days strip saved list page head' },
  { id: 'examples-needle', name: 'Needle', title: 'Needle · A collection of records', icon: 'play', keywords: 'phone music records albums covers player now playing library list picture thumbnail page head' },
  { id: 'examples-farther', name: 'Farther', title: 'Farther · The screens every app needs', icon: 'location', keywords: 'phone welcome sign up signup cover picture continue with onboarding question permission alerts notifications home empty state profile settings paywall plan subscription' },
  { id: 'examples-hours', name: 'Hours', title: 'Hours · A day in the calendar', icon: 'date', keywords: 'phone calendar day agenda week strip schedule events now line new event sheet' },
  { id: 'examples-stride', name: 'Stride', title: 'Stride · A morning run', icon: 'stats', keywords: 'phone running run fitness detail map route splits pace distance week target ring records' },
  { id: 'examples-pocket-ledger', name: 'Pocket Ledger', title: 'Pocket Ledger · Bills and payments', icon: 'structure', keywords: 'wallet bills payments receipt hub' },
] as const satisfies readonly { id: string; name: string; title: string; icon: IconName; keywords: string }[]

export type PrototypeId = (typeof PROTOTYPES)[number]['id']
export const findPrototype = (id: string) => PROTOTYPES.find((prototype) => prototype.id === id)

export type Demo<Id extends string = string> = { readonly id: Id; readonly title: string; readonly keywords?: string }
type DemoGroup<Id extends string = string> = {
  readonly label: string
  readonly icon: IconName
  readonly items: readonly Demo<Id>[]
}

const GROUPS = {
  primitives: [
    { label: 'Actions and selection', icon: 'check', items: [
      { id: 'button', title: 'Button', keywords: 'primary outline secondary ghost destructive loading' },
      { id: 'toggle-group', title: 'ToggleGroup', keywords: 'segmented control toggle' },
      { id: 'checkbox', title: 'Checkbox', keywords: 'check indeterminate' },
      { id: 'switch', title: 'Switch', keywords: 'toggle boolean' },
      { id: 'tabs', title: 'Tabs', keywords: 'TabsList TabsTrigger TabsContent' },
    ] },
    { label: 'Fields', icon: 'rename', items: [
      { id: 'input', title: 'Input and Textarea', keywords: 'text field mono' },
      { id: 'select', title: 'Select', keywords: 'dropdown picker options' },
      { id: 'radio', title: 'RadioGroup', keywords: 'radio choice selection' },
      { id: 'slider', title: 'Slider', keywords: 'range continuous value' },
      { id: 'color-picker', title: 'ColorPicker', keywords: 'color colour picker palette hex eyedropper swatches harmony' },
    ] },
    { label: 'Surfaces and feedback', icon: 'layers', items: [
      { id: 'menu', title: 'DropdownMenu', keywords: 'menu actions DropdownMenuHeader account' },
      { id: 'popover', title: 'Popover and Tooltip', keywords: 'hint floating overlay' },
      { id: 'sheet', title: 'Sheet', keywords: 'SheetContent side panel overlay drawer' },
      { id: 'badge', title: 'Badge', keywords: 'pill status label tag' },
      { id: 'kbd', title: 'Kbd and Shortcut', keywords: 'keyboard keycap keys hint' },
      { id: 'progress', title: 'Progress', keywords: 'ProgressRing ProgressSegments bar' },
      { id: 'skeleton', title: 'Skeleton and Loading', keywords: 'placeholder loading wait busy' },
      { id: 'composition', title: 'Cards, headings and separators', keywords: 'Card Heading Dot Separator Picture media photo image feed pressed' },
      { id: 'avatar', title: 'Avatar', keywords: 'person profile photo initials' },
      { id: 'logo', title: 'Logo', keywords: 'service brand image fallback' },
    ] },
    { label: 'Composition and data', icon: 'layout', items: [
      { id: 'layout', title: 'Layout primitives', keywords: 'Column Cluster Split Grid Cell Spacer Section ScrollArea Page Text TextList' },
      { id: 'table', title: 'Table', keywords: 'static tabular rows columns' },
    ] },
  ],
  components: [
    { label: 'Forms and picking', icon: 'rename', items: [
      { id: 'form-field', title: 'FormField and FieldGroup', keywords: 'label error validation help FieldGroup FieldRow quiet mobile inset form' },
      { id: 'pickers', title: 'Pickers and search', keywords: 'SearchField InputGroup InputGroupPills pills CopyButton Disclosure Combobox' },
      { id: 'searchable-select', title: 'SearchableSelect', keywords: 'filter options dropdown value form' },
      { id: 'swatches', title: 'Swatches', keywords: 'color colour picker palette' },
      { id: 'date', title: 'Calendar and dates', keywords: 'Calendar DateField DateTimeField DateRangeField' },
      { id: 'fields', title: 'Chips and duration', keywords: 'ChipsInput DurationField tags' },
    ] },
    { label: 'Feedback and decisions', icon: 'tasks', items: [
      { id: 'steps', title: 'Steps', keywords: 'stepper progress pipeline' },
      { id: 'save-status', title: 'Save status', keywords: 'saved document retry autosave error' },
      { id: 'avatar-picker', title: 'Avatar picker', keywords: 'portrait generated face profile name coin shuffle' },
      { id: 'toasts', title: 'Toasts', keywords: 'notices undo snackbar' },
      { id: 'empty', title: 'Empty', keywords: 'empty state zero state' },
      { id: 'note', title: 'Note', keywords: 'callout alert banner inline' },
      { id: 'overlays', title: 'Dialog', keywords: 'modal drawer overlay DialogRoot' },
      { id: 'confirm', title: 'ConfirmDialog', keywords: 'destructive confirm modal' },
      { id: 'permission-request', title: 'PermissionRequest', keywords: 'permission allow deny firewall host network approval request scope' },
    ] },
    { label: 'Content and navigation', icon: 'structure', items: [
      { id: 'item-rows', title: 'ItemRow and ItemList', keywords: 'rows grouped sections list swipe' },
      { id: 'hover-card', title: 'HoverCard', keywords: 'interactive preview contact popover hover focus touch' },
      { id: 'description-rows', title: 'DescriptionList and SettingRow', keywords: 'description settings preference details' },
      { id: 'overflow-list', title: 'OverflowList', keywords: 'truncate count chips metadata' },
      { id: 'markdown', title: 'Markdown and labels', keywords: 'MarkdownBlocks InlineMarkdown Prose tag hues' },
      { id: 'hub-grid', title: 'HubGrid', keywords: 'hub home tiles grid services wallet navigation' },
      { id: 'on-this-page', title: 'OnThisPage', keywords: 'table of contents toc anchor heading reading navigation' },
      { id: 'article', title: 'Article and wiki parts', keywords: 'ArticleHeader PullQuote TextColumns Footnotes FootnoteRef Infobox PageTurn ReadingLayout Prose wiki article page reading columns lead kicker byline' },
      { id: 'frame-surface', title: 'FrameSurface', keywords: 'preview host frame' },
    ] },
  ],
  assemblies: [
    { label: 'Workflows and communication', icon: 'inbox', items: [
      { id: 'chat', title: 'Chat and AI', keywords: 'Chat Conversation Message PromptInput Suggestions Reasoning ToolCall' },
      { id: 'agent-steering', title: 'AgentSteering', keywords: 'agent run plan steps queue note interrupt pause steer' },
      { id: 'lines-composer', title: 'LinesComposer', keywords: 'capture box lines dump inbox write many items Ctrl Enter commands marks' },
      { id: 'voice', title: 'Voice and audio', keywords: 'AudioPlayer Dictation Transcript Waveform useDictation microphone speech recording player speaker timestamp' },
      { id: 'command-palette', title: 'CommandPalette', keywords: 'Ctrl K search jump commands keyboard navigation' },
      { id: 'wizard', title: 'Wizard', keywords: 'onboarding flow steps ChoiceCards' },
      { id: 'auth-form', title: 'AuthForm', keywords: 'login sign in sign up magic link' },
      { id: 'contact-form', title: 'ContactForm', keywords: 'contact support feedback email message modulo contatti assistenza' },
      { id: 'swipe-deck', title: 'SwipeDeck', keywords: 'triage cards swipe stack' },
      { id: 'swipe-pager', title: 'SwipePager', keywords: 'vertical swipe pages clips feed navigation' },
    ] },
    { label: 'Data and browsing', icon: 'structure', items: [
      { id: 'data-table', title: 'DataTable', keywords: 'grid sort columns rows virtual table explorer resize width hide pin sticky' },
      { id: 'tree', title: 'Tree', keywords: 'TreeNode files hierarchy folder' },
      { id: 'virtual-list', title: 'VirtualList', keywords: 'long list virtualized' },
      { id: 'widget-grid', title: 'Widget Grid', keywords: 'bento dashboard resize arrange cards widgets' },
      { id: 'reorder', title: 'ReorderList', keywords: 'drag drop sortable' },
      { id: 'kanban', title: 'Kanban Board', keywords: 'Board BoardCard lanes columns cards drag reorder workflow' },
      { id: 'schedule', title: 'Schedule', keywords: 'Schedule calendar google calendar events multi-day month week day agenda timeline rows resources rooms planner ScheduleEventItem ScheduleSpanBar ScheduleTimeBlock' },
      { id: 'graph', title: 'GraphCanvas', keywords: 'nodes edges flow workflow state machine run path steps dagre GraphLegend' },
      { id: 'statistical-charts', title: 'Statistical charts', keywords: 'line area bar combo composed second axis band pie donut radial gauge time series target reference chart' },
      { id: 'treemap', title: 'Treemap', keywords: 'chart share weight part whole tiles proportion languages FileMap' },
      { id: 'heatmap', title: 'Heatmap', keywords: 'chart calendar contribution graph activity matrix streak days weeks' },
    ] },
    { label: 'Files and editing', icon: 'file', items: [
      { id: 'attachments', title: 'Attachments', keywords: 'AttachmentsSection AttachmentMarks Thumbnail files' },
      { id: 'attachment-viewer', title: 'AttachmentViewer', keywords: 'preview pdf overlay loading error zoom rotate' },
      { id: 'lightbox', title: 'Lightbox', keywords: 'image gallery zoom' },
      { id: 'card-carousel', title: 'CardCarousel', keywords: 'carousel cards fan stack invites photo swipe browse' },
      { id: 'rich-text', title: 'RichTextField', keywords: 'editor tiptap EmailComposer' },
      { id: 'dock', title: 'Dock and ContextMenu', keywords: 'dockview split panes tabs tiling floating layout' },
      { id: 'terminal', title: 'Terminal and OverviewStrip', keywords: 'xterm shell console' },
      { id: 'code', title: 'CodeView', keywords: 'codemirror syntax editor' },
    ] },
  ],
  layouts: [
    { label: 'Frame and regions', icon: 'layout', items: [
      { id: 'toolbar', title: 'Toolbar and TitleBar', keywords: 'ToolbarButton ToolbarBrand WindowControls' },
      { id: 'menubar', title: 'Menubar', keywords: 'desktop file edit view commands keyboard' },
      { id: 'composition-panes', title: 'ContentSplit and SplitPane', keywords: 'list detail master panes width' },
      { id: 'sidebar', title: 'Sidebar', keywords: 'SidebarGroup SidebarRow SidebarAccount account rail drawer' },
      { id: 'sidebar-controls', title: 'SidebarRow, SidebarAccount and DrawerButton', keywords: 'sidebar header footer navigation trigger' },
      { id: 'rail', title: 'Rail', keywords: 'icon rail vertical navigation compact sidebar' },
      { id: 'drawer', title: 'Drawer', keywords: 'slide over menu DrawerButton navigation sheet' },
    ] },
    { label: 'Navigation controls', icon: 'structure', items: [
      { id: 'nav-list', title: 'NavList', keywords: 'NavItem Count navigation pill' },
      { id: 'toolbar-tabs', title: 'ToolbarTabs', keywords: 'ToolbarTab views tabs bar footer navigation' },
      { id: 'bottom-tabs', title: 'BottomTabs', keywords: 'BottomTab bottomBar mobile foot tabs navigation' },
      { id: 'page-head', title: 'PageHead and DayStrip', keywords: 'phone screen head large title mobile week days strip calendar radio titleBar' },
      { id: 'document-tabs', title: 'DocumentTabs', keywords: 'DocumentTab unified top sheet' },
      { id: 'nav-pages', title: 'NavPages', keywords: 'stack back trail drill down mobile navigation' },
      { id: 'pill-bar', title: 'PillBar', keywords: 'floating pill foot mobile flow steps navigation' },
      { id: 'sheet-pile', title: 'SheetPile', keywords: 'stacked sheets foot mobile flow swipe navigation' },
      { id: 'toolbar-pager', title: 'ToolbarPager', keywords: 'previous next item pager counter navigation' },
    ] },
  ],
  foundations: [
    { label: 'Color and tokens', icon: 'appearance', items: [
      { id: 'palettes', title: 'Palettes', keywords: 'theme colors strip tone' },
      { id: 'tokens', title: 'Tokens', keywords: 'surfaces inks borders radii shadows spacing typography' },
      { id: 'typography', title: 'Typography', keywords: 'font system Instrument Sans titles body reading prose code' },
      { id: 'hue-scales', title: 'Tints and scales', keywords: 'hue scale gray radix' },
      { id: 'theme-gallery', title: 'Theme gallery', keywords: 'ThemeGallery ColorMatch match colours' },
      { id: 'theme-hooks', title: 'Theme hooks', keywords: 'boxed keys strong borders bold tabs tall strip glass' },
    ] },
    { label: 'Motion', icon: 'animations', items: [
      { id: 'motion-navigation', title: 'Moving around', keywords: 'tabs pages drawer sidebar inspector direction' },
      { id: 'motion-settings', title: 'Motion settings', keywords: 'MotionChoice preset premium calm quiet bounce stagger speed useKeptMotion' },
      { id: 'motion-feel', title: 'Curve and pace', keywords: 'MotionProvider easing fluent pace' },
      { id: 'motion-open', title: 'Opening in place', keywords: 'disclosure popover accordion' },
      { id: 'motion-surfaces', title: 'Surfaces in and out', keywords: 'dialog sheet drawer toast' },
      { id: 'motion-choices', title: 'Choosing and pressing', keywords: 'tabs nav highlight switch checkbox' },
      { id: 'hover', title: 'Hover background', keywords: 'HoverFollow pointer glide' },
      { id: 'motion-pieces', title: 'List, row and card motion', keywords: 'Count rolling ItemList SwipeDeck' },
    ] },
  ],
} as const satisfies Partial<Record<ViewId, readonly DemoGroup[]>>

export type DemoId = (typeof GROUPS)[keyof typeof GROUPS][number]['items'][number]['id']
export const DEMO_GROUPS: Partial<Record<ViewId, readonly DemoGroup<DemoId>[]>> = GROUPS

type DemoEntry = Demo<DemoId> & { view: ViewId; group: string; icon: IconName }

export const DEMOS: readonly DemoEntry[] = VIEWS.flatMap(({ id: view }) =>
  (DEMO_GROUPS[view] ?? []).flatMap(({ label, icon, items }) =>
    items.map((item) => ({ ...item, view, group: label, icon })),
  ),
)

const demoById = new Map<string, DemoEntry>(DEMOS.map((demo) => [demo.id, demo]))
export const findDemo = (id: string) => demoById.get(id)

export function adjacentDemos(demo: DemoEntry | undefined) {
  const items = demo ? DEMOS.filter((item) => item.view === demo.view) : []
  const index = demo ? items.indexOf(demo) : -1
  return { before: items[index - 1], after: index >= 0 ? items[index + 1] : undefined }
}

const openDemo: Record<string, string> = {
  menu: 'menu', popover: 'popover', tooltip: 'popover', select: 'select',
  date: 'date', datetime: 'date', range: 'date', 'date-picks': 'date',
  dialog: 'overlays', drawer: 'overlays', sheet: 'sheet', 'sheet-left': 'sheet',
  viewer: 'attachment-viewer', 'viewer-loading': 'attachment-viewer', 'viewer-error': 'attachment-viewer',
}
const demoForOpen = (name: string) => findDemo(openDemo[name] ?? '')

export type Destination = { view: ViewId; id: string }

export function destination(rawView: string | null, id = '', open = ''): Destination {
  const demo = findDemo(id)
  if (demo) {
    // The old overlay page showed all three demos and accepted each open parameter.
    const overlay = id === 'overlays' ? open.split(',').map(demoForOpen).find((target) =>
      target?.id === 'sheet' || target?.id === 'attachment-viewer',
    ) : undefined
    const target = overlay ?? demo
    return { view: target.view, id: target.id }
  }
  if (id === 'patterns' || id.startsWith('practices-')) return { view: 'layouts', id }
  if (id.startsWith('examples-')) return { view: 'prototypes', id }
  if (id.startsWith('guidelines-')) return { view: 'guidelines', id }
  if (id.startsWith('philosophy-')) return { view: 'philosophy', id }
  if (id.startsWith('agents-')) return { view: 'agents', id }
  const view = VIEWS.find((entry) => entry.id === rawView)?.id
  if (!id && rawView !== 'practices' && rawView !== 'examples') {
    const opened = open.split(',').map(demoForOpen).find((target) =>
      target && (!view || view === 'components' || target.view === view),
    )
    if (opened) return { view: opened.view, id: opened.id }
  }
  const legacyView = rawView === 'practices' ? 'layouts' : rawView === 'examples' ? 'prototypes' : undefined
  return { view: view ?? legacyView ?? 'overview', id }
}
