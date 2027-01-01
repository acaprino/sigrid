// Isolated bench for `TitleBar`, `WindowControls`, `Toolbar` family (`ToolbarBrand`, `ToolbarButton`, `ToolbarGroup`,
// `ToolbarPager`, `ToolbarSearch`, `ToolbarSeparator`, `ToolbarSpacer`, `ToolbarTab`, `ToolbarTabs`, `ToolbarTitle`),
// `Menubar`, `AppMenu`, `ToolbarMenu`, `ToolbarSplitButton`, and `SelectionToolbar`.
import * as React from 'react'
import {
  Button,
  Cluster,
  Column,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  Heading,
  Icon,
  Separator,
  Text,
} from '../../src/primitives'
import {
  AppMenu,
  Menubar,
  SelectionToolbar,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarButton,
  ToolbarGroup,
  ToolbarMenu,
  ToolbarPager,
  ToolbarSearch,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarSplitButton,
  ToolbarTab,
  ToolbarTabs,
  ToolbarTitle,
  WindowControls,
  type MenubarMenu,
} from '../../src/layout'

const TOTAL_PAGES = 4
const SELECTABLE_ITEMS = [
  { id: 'alpha', label: 'Alpha' },
  { id: 'beta', label: 'Beta' },
  { id: 'gamma', label: 'Gamma' },
] as const

const WINDOW_MENUS: readonly MenubarMenu[] = [
  { id: 'window', label: 'Window', items: <DropdownMenuItem value="window-minimise">Minimise</DropdownMenuItem> },
  { id: 'help', label: 'Help', items: <DropdownMenuItem value="help-guide">Open guide</DropdownMenuItem> },
]

export default function ToolbarMenubarBench() {
  // 1. TitleBar & WindowControls
  const [maximized, setMaximized] = React.useState(false)
  const [windowAction, setWindowAction] = React.useState('none')

  // 2. Toolbar family (tabs, search, pager, toggle/disabled/primary buttons)
  const [activeTab, setActiveTab] = React.useState('inbox')
  const [searchQuery, setSearchQuery] = React.useState('')
  const [pageNum, setPageNum] = React.useState(1)
  const [bold, setBold] = React.useState(false)
  const [pinned, setPinned] = React.useState(false)
  const [toolbarAction, setToolbarAction] = React.useState('none')
  // A reply that takes a moment turns its own button off while it works, as an app does while a write is under way.
  const [slowReply, setSlowReply] = React.useState(false)
  const [replying, setReplying] = React.useState(false)
  React.useEffect(() => {
    if (!replying) return
    const timer = window.setTimeout(() => setReplying(false), 300)
    return () => window.clearTimeout(timer)
  }, [replying])

  // 3. Menubar
  const [menuAction, setMenuAction] = React.useState('none')
  const [showRuler, setShowRuler] = React.useState(false)
  const [zoom, setZoom] = React.useState('100')

  // 4. AppMenu, ToolbarMenu, ToolbarSplitButton
  const [appMenuAction, setAppMenuAction] = React.useState('none')
  const [sortOrder, setSortOrder] = React.useState('oldest')
  const [splitAction, setSplitAction] = React.useState('none')
  const [primaryDisabled, setPrimaryDisabled] = React.useState(false)

  // 5. SelectionToolbar
  const [selectedIds, setSelectedIds] = React.useState<readonly string[]>([])
  const [batchAction, setBatchAction] = React.useState('none')
  const firstItemRef = React.useRef<HTMLButtonElement | null>(null)

  const toggleMaximize = () => {
    const next = !maximized
    setMaximized(next)
    setWindowAction(next ? 'maximize' : 'restore')
  }

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const editorMenus = React.useMemo<readonly MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: 'File',
        items: (
          <>
            <DropdownMenuItem value="file-new" onSelect={() => setMenuAction('new-document')}>
              <Icon name="plus" />
              New document
              <DropdownMenuShortcut>Ctrl N</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem value="file-revert" disabled onSelect={() => setMenuAction('revert')}>
              <Icon name="refresh" />
              Revert
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Icon name="download" />
                Export as
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem value="file-export-pdf" onSelect={() => setMenuAction('export-pdf')}>
                  PDF document
                </DropdownMenuItem>
                <DropdownMenuItem value="file-export-md" onSelect={() => setMenuAction('export-md')}>
                  Markdown file
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </>
        ),
      },
      {
        id: 'edit',
        label: 'Edit',
        items: (
          <>
            <DropdownMenuItem value="edit-undo" onSelect={() => setMenuAction('undo')}>
              <Icon name="undo" />
              Undo
              <DropdownMenuShortcut>Ctrl Z</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem value="edit-redo" disabled onSelect={() => setMenuAction('redo')}>
              <Icon name="redo" />
              Redo
            </DropdownMenuItem>
            <DropdownMenuItem value="edit-duplicate" onSelect={() => setMenuAction('duplicate')}>
              <Icon name="copy" />
              Duplicate
              <DropdownMenuShortcut>Ctrl D</DropdownMenuShortcut>
            </DropdownMenuItem>
          </>
        ),
      },
      {
        id: 'view',
        label: 'View',
        items: (
          <>
            <DropdownMenuCheckboxItem
              value="view-ruler"
              checked={showRuler}
              onCheckedChange={(checked) => setShowRuler(Boolean(checked))}
              closeOnSelect={false}
            >
              Show ruler
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Zoom</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={zoom} onValueChange={setZoom}>
              <DropdownMenuRadioItem value="90">90%</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="100">100%</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="125">125%</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </>
        ),
      },
    ],
    [showRuler, zoom],
  )

  const appMenus = React.useMemo<readonly MenubarMenu[]>(
    () => [
      {
        id: 'create',
        label: 'Create',
        icon: 'plus',
        items: (
          <>
            <DropdownMenuItem value="app-new-note" onSelect={() => setAppMenuAction('new-note')}>
              <Icon name="file" />
              New note
            </DropdownMenuItem>
            <DropdownMenuItem value="app-new-folder" onSelect={() => setAppMenuAction('new-folder')}>
              <Icon name="folder" />
              New folder
            </DropdownMenuItem>
          </>
        ),
      },
      {
        id: 'view-order',
        label: 'Order',
        icon: 'listOrdered',
        items: (
          <>
            <DropdownMenuItem value="app-order-name" onSelect={() => setAppMenuAction('order-name')}>
              By name
            </DropdownMenuItem>
            <DropdownMenuItem value="app-order-date" onSelect={() => setAppMenuAction('order-date')}>
              By date
            </DropdownMenuItem>
          </>
        ),
      },
      {
        id: 'share',
        label: 'Share',
        icon: 'send',
        disabled: true,
        items: null,
      },
    ],
    [],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Toolbar and menubar bench</Heading>
        <Text variant="muted" data-testid="toolbar-menubar-telemetry">
          window:{windowAction} max:{String(maximized)} tab:{activeTab} search:{searchQuery || 'empty'} page:{pageNum}{' '}
          bold:{String(bold)} pin:{String(pinned)} tb:{toolbarAction} menu:{menuAction} ruler:{String(showRuler)}{' '}
          zoom:{zoom} app:{appMenuAction} sort:{sortOrder} split:{splitAction} sel:{selectedIds.length} batch:{batchAction}
        </Text>
      </Column>

      {/* 1. TitleBar hosting ToolbarBrand, ToolbarTitle, ToolbarSpacer and WindowControls */}
      <Column as="section" gap="md" data-testid="titlebar-section">
        <Heading level={2}>Title bar and window controls</Heading>
        <TitleBar
          dragProps={{ 'data-tauri-drag-region': '' }}
          windowControls={
            <WindowControls
              maximized={maximized}
              onMinimize={() => setWindowAction('minimize')}
              onMaximizeToggle={toggleMaximize}
              onClose={() => setWindowAction('close')}
            />
          }
        >
          <Toolbar aria-label="Window bar">
            <ToolbarBrand name="Atlas" />
            <ToolbarTitle>Studio workspace</ToolbarTitle>
            <ToolbarSpacer />
          </Toolbar>
        </TitleBar>
      </Column>

      <Separator decorative />

      {/* 2. Toolbar family: ToolbarTabs/ToolbarTab, ToolbarSearch, ToolbarGroup, ToolbarSeparator, ToolbarButton, ToolbarPager */}
      <Column as="section" gap="md" data-testid="toolbar-section">
        <Heading level={2}>Toolbar controls</Heading>
        <Toolbar aria-label="Workspace navigation" wrap>
          <ToolbarTabs aria-label="Workspace views" value={activeTab} onValueChange={setActiveTab}>
            <ToolbarTab value="inbox" icon={<Icon name="inbox" />}>
              Inbox
            </ToolbarTab>
            <ToolbarTab value="drafts" icon={<Icon name="file" />}>
              Drafts
            </ToolbarTab>
            <ToolbarTab value="sent" icon={<Icon name="send" />}>
              Sent
            </ToolbarTab>
          </ToolbarTabs>
          <ToolbarSpacer />
          <ToolbarSearch
            label="Filter messages"
            shortcut="Ctrl F"
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
        </Toolbar>

        <Toolbar aria-label="Message actions" wrap>
          <ToolbarGroup aria-label="Formatting">
            <ToolbarButton
              label="Bold"
              icon={<Icon name="bold" />}
              pressed={bold}
              onClick={() => setBold((prev) => !prev)}
            />
            <ToolbarButton
              label="Pin"
              animated={false}
              icon={<Icon name="pin" />}
              pressed={pinned}
              onClick={() => setPinned((prev) => !prev)}
            />
            <ToolbarButton
              label="Reply"
              icon={<Icon name="reply" />}
              disabled={replying}
              onClick={() => {
                setToolbarAction('reply')
                if (slowReply) setReplying(true)
              }}
            >
              Reply
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarButton
            label="Delete message"
            icon={<Icon name="delete" />}
            disabled
            onClick={() => setToolbarAction('delete-disabled')}
          />
          <ToolbarButton
            label="Send message"
            variant="default"
            icon={<Icon name="send" />}
            onClick={() => setToolbarAction('send')}
          >
            Send
          </ToolbarButton>
          <ToolbarSpacer />
          <ToolbarPager
            position={pageNum}
            total={TOTAL_PAGES}
            previousLabel="Previous item"
            nextLabel="Next item"
            onPrevious={() => setPageNum((p) => Math.max(1, p - 1))}
            onNext={() => setPageNum((p) => Math.min(TOTAL_PAGES, p + 1))}
          />
        </Toolbar>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" aria-pressed={slowReply} onClick={() => setSlowReply((prev) => !prev)}>
            Reply takes a moment
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. Menubar with File, Edit, View menus (regular items, disabled items, shortcuts, submenu, checkbox & radio) */}
      <Column as="section" gap="md" data-testid="menubar-section">
        <Heading level={2}>Menubar</Heading>
        <Menubar aria-label="Editor menu" menus={editorMenus} />
        {/* The flush form of a title bar: its triggers fill the bar, and keyboard focus draws the ring inside them. */}
        <div data-testid="menubar-flush" className="flex h-(--control-sm) items-stretch">
          <Menubar aria-label="Window menu" variant="flush" menus={WINDOW_MENUS} />
        </div>
      </Column>

      <Separator decorative />

      {/* 4. AppMenu, ToolbarMenu and ToolbarSplitButton (including primaryDisabled with active secondary menu) */}
      <Column as="section" gap="md" data-testid="menus-section">
        <Heading level={2}>Toolbar menus and split button</Heading>
        <Toolbar aria-label="Menu actions" wrap>
          <AppMenu label="Application menu" menus={appMenus} />
          <ToolbarMenu label="Sort" icon={<Icon name="listOrdered" />}>
            <DropdownMenuItem value="sort-oldest" onSelect={() => setSortOrder('oldest')}>
              Oldest first
            </DropdownMenuItem>
            <DropdownMenuItem value="sort-newest" onSelect={() => setSortOrder('newest')}>
              Newest first
            </DropdownMenuItem>
          </ToolbarMenu>
          <ToolbarSpacer />
          <ToolbarSplitButton
            label="Export"
            menuLabel="Other export formats"
            icon={<Icon name="download" />}
            primaryDisabled={primaryDisabled}
            onClick={() => setSplitAction('primary-export')}
          >
            <DropdownMenuItem
              value="export-pdf"
              disabled={primaryDisabled}
              onSelect={() => setSplitAction('menu-pdf')}
            >
              Export PDF
            </DropdownMenuItem>
            <DropdownMenuItem value="export-csv" onSelect={() => setSplitAction('menu-csv')}>
              Export CSV
            </DropdownMenuItem>
            <DropdownMenuItem value="export-json" onSelect={() => setSplitAction('menu-json')}>
              Export JSON
            </DropdownMenuItem>
          </ToolbarSplitButton>
        </Toolbar>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={primaryDisabled}
            onClick={() => setPrimaryDisabled((prev) => !prev)}
          >
            Disable primary export
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 5. SelectionToolbar appearing on selection > 0, firing batch actions, clearing back to 0 */}
      <Column as="section" gap="md" data-testid="selection-section">
        <Heading level={2}>Selection toolbar</Heading>
        <Cluster gap="md" wrap>
          {SELECTABLE_ITEMS.map((item, index) => (
            <Button
              key={item.id}
              ref={index === 0 ? firstItemRef : undefined}
              variant="outline"
              size="sm"
              aria-pressed={selectedIds.includes(item.id)}
              onClick={() => toggleSelected(item.id)}
            >
              Select {item.label}
            </Button>
          ))}
        </Cluster>
        <SelectionToolbar
          aria-label="Selected items"
          summary={selectedIds.length > 0 ? `${selectedIds.length} selected` : null}
          clearLabel="Clear selection"
          onClear={() => setSelectedIds([])}
          returnFocus={firstItemRef}
        >
          <ToolbarButton
            label="Archive selected"
            icon={<Icon name="archive" />}
            onClick={() => setBatchAction(`archive:${selectedIds.length}`)}
          >
            Archive
          </ToolbarButton>
          <ToolbarButton
            label="Tag selected"
            icon={<Icon name="tag" />}
            onClick={() => setBatchAction(`tag:${selectedIds.length}`)}
          >
            Tag
          </ToolbarButton>
        </SelectionToolbar>
      </Column>
    </Column>
  )
}
