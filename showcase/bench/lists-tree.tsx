// Isolated bench for lists & hierarchical navigation components:
// `ItemGroup`, `ItemList`, `ItemRow` (ledger, facts, ItemFigure, unread, done, control, actions), `SwipeRow`,
// `OverflowList` (dynamic folding into `+N` Popover trigger on resize), `HubGrid`, `OnThisPage`, `SwipePager`,
// `Tree` (nested branches, keyboard & click expand/select, narrow 240px indentation), `VirtualList` (500-item windowing),
// and `ReorderList` (dnd-kit keyboard & pointer drag reorder).
import * as React from 'react'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Count,
  Dot,
  Grid,
  Heading,
  Icon,
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Separator,
  Spacer,
  Split,
  Text,
  type IconName,
} from '../../src/primitives'
import {
  HubGrid,
  ItemGroup,
  ItemList,
  ItemRow,
  OnThisPage,
  OverflowList,
  SwipePager,
  SwipeRow,
  Tree,
  type HubItem,
  type OnThisPageItem,
  type TreeNode,
} from '../../src/components'
import { VirtualList } from '../../src/virtual'
import { ReorderList } from '../../src/reorder'

const OVERFLOW_TAGS = [
  'Design',
  'Layout',
  'Motion',
  'Tokens',
  'Keyboard',
  'Mobile',
  'Testing',
] as const

const HUB_TILES: readonly {
  readonly id: string
  readonly label: string
  readonly icon: IconName
  readonly disabled?: boolean
}[] = [
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'calendar', label: 'Calendar', icon: 'date' },
  { id: 'files', label: 'Files', icon: 'folder' },
  { id: 'stats', label: 'Stats', icon: 'stats' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'archive', label: 'Archive', icon: 'archive', disabled: true },
]

const OTP_SECTIONS: readonly {
  readonly id: string
  readonly title: string
  readonly level: 2 | 3
  readonly summary: string
}[] = [
  {
    id: 'otp-overview',
    title: 'Overview',
    level: 2,
    summary: 'Structured lists share selection tint, hover states and keyboard defaults.',
  },
  {
    id: 'otp-hierarchy',
    title: 'Hierarchy',
    level: 3,
    summary: 'Nested branches indent consistently per depth level without clipping.',
  },
  {
    id: 'otp-density',
    title: 'Density and spacing',
    level: 3,
    summary: 'Touch targets stay at least 44px on coarse pointers.',
  },
  {
    id: 'otp-shortcuts',
    title: 'Keyboard shortcuts',
    level: 2,
    summary: 'Arrow keys, Home, End, Space and Escape drive every list control.',
  },
]

const OTP_ITEMS: readonly OnThisPageItem[] = OTP_SECTIONS.map(({ id, title, level }) => ({ id, title, level }))

const PAGER_CARDS = [
  {
    id: 'slide-1',
    kicker: 'Chapter 1',
    title: 'Capture fast',
    body: 'Collect notes with one clean field.',
    tag: 'Inbox',
  },
  {
    id: 'slide-2',
    kicker: 'Chapter 2',
    title: 'Group cleanly',
    body: 'Keep related rows in collapsible groups.',
    tag: 'Queue',
  },
  {
    id: 'slide-3',
    kicker: 'Chapter 3',
    title: 'Navigate trees',
    body: 'Move through branches with arrow keys.',
    tag: 'Files',
  },
  {
    id: 'slide-4',
    kicker: 'Chapter 4',
    title: 'Scale smoothly',
    body: 'Mount only visible rows in long lists.',
    tag: 'Virtual',
  },
] as const

const TREE_NODES: readonly TreeNode[] = [
  {
    id: 'workspace',
    name: 'Workspace',
    icon: 'folder',
    openIcon: 'folderOpen',
    count: 3,
    children: [
      {
        id: 'workspace/components',
        name: 'Components',
        icon: 'folder',
        openIcon: 'folderOpen',
        children: [
          { id: 'workspace/components/tree.tsx', name: 'tree.tsx', icon: 'file', meta: '28 KB' },
          { id: 'workspace/components/item-list.tsx', name: 'item-list.tsx', icon: 'file', meta: '41 KB' },
        ],
      },
      // A part in the meta of the row chosen at mount: it keeps its own colours there (contrast on the selected tint).
      {
        id: 'workspace/tokens.css',
        name: 'tokens.css',
        icon: 'file',
        meta: (
          <>
            12 KB <Badge tone="success">live</Badge> <Badge variant="secondary">draft</Badge>
          </>
        ),
      },
    ],
  },
  {
    id: 'docs',
    name: 'Documentation',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [
      { id: 'docs/patterns.md', name: 'patterns.md', icon: 'file', meta: '9 KB' },
      { id: 'docs/checks.md', name: 'checks.md', icon: 'file', meta: '6 KB' },
    ],
  },
  { id: 'archive', name: 'Archived specs', icon: 'archive', disabled: true },
  { id: 'readme.md', name: 'README.md', icon: 'file', meta: '4 KB' },
]

type ReorderEntry = {
  readonly id: string
  readonly name: string
  readonly tag: string
}

const INITIAL_REORDER_ITEMS: readonly ReorderEntry[] = [
  { id: 'alpha', name: 'Alpha', tag: 'First' },
  { id: 'beta', name: 'Beta', tag: 'Second' },
  { id: 'gamma', name: 'Gamma', tag: 'Third' },
  { id: 'delta', name: 'Delta', tag: 'Fourth' },
]

const VIRTUAL_COUNT = 500

export default function ListsTreeBench() {
  // 1. ItemGroup, ItemList, ItemRow & SwipeRow state
  const [selectedRow, setSelectedRow] = React.useState<'invoice' | 'brief' | 'release'>('invoice')
  const [rowActionCount, setRowActionCount] = React.useState(0)
  const [taskDone, setTaskDone] = React.useState(false)
  const [groupOpen, setGroupOpen] = React.useState(true)
  const [swipeAction, setSwipeAction] = React.useState('none')
  const [swipeCount, setSwipeCount] = React.useState(0)
  const [alertSeen, setAlertSeen] = React.useState(false)
  const [backupSeen, setBackupSeen] = React.useState(false)

  // 3. HubGrid & OnThisPage state
  const [hubSelected, setHubSelected] = React.useState('inbox')
  const [activeSection, setActiveSection] = React.useState<string>(OTP_SECTIONS[0]!.id)
  const [otpClicks, setOtpClicks] = React.useState(0)
  const otpNavHostRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const host = otpNavHostRef.current
    if (!host) return
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#otp-"]')
      const id = link?.getAttribute('href')?.slice(1)
      if (!id) return
      event.preventDefault()
      setActiveSection(id)
      setOtpClicks((n) => n + 1)
    }
    host.addEventListener('click', handleAnchorClick)
    return () => host.removeEventListener('click', handleAnchorClick)
  }, [])

  // 4. SwipePager state
  const [pagerIndex, setPagerIndex] = React.useState(0)

  // 5. Tree state
  const [treeSelected, setTreeSelected] = React.useState<string | null>('workspace/tokens.css')
  const [treeOpened, setTreeOpened] = React.useState<string | null>(null)

  // 6. VirtualList state (1-based selected item number for readable telemetry)
  const [virtualSelected, setVirtualSelected] = React.useState<number | null>(null)

  // 7. ReorderList state
  const [reorderItems, setReorderItems] = React.useState<readonly ReorderEntry[]>(INITIAL_REORDER_ITEMS)
  const [lastReorderMove, setLastReorderMove] = React.useState('none')

  const hubItems = React.useMemo<readonly HubItem[]>(
    () =>
      HUB_TILES.map((tile) => ({
        id: tile.id,
        label: tile.label,
        icon: <Icon name={tile.icon} />,
        disabled: tile.disabled,
      })),
    [],
  )

  const renderOverflowCue = React.useCallback(
    (hidden: number) => (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="xs" aria-label={`${hidden} more tags`}>
            {`+${hidden}`}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end">
          <PopoverHeader>
            <PopoverTitle>Folded tags</PopoverTitle>
          </PopoverHeader>
          <Cluster gap="xs" wrap data-testid="overflow-popover-items">
            {OVERFLOW_TAGS.slice(OVERFLOW_TAGS.length - hidden).map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </Cluster>
        </PopoverContent>
      </Popover>
    ),
    [],
  )

  const activeOtpObj = OTP_SECTIONS.find((section) => section.id === activeSection) ?? OTP_SECTIONS[0]!

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Lists and tree bench</Heading>
        <Text variant="muted" data-testid="lists-tree-telemetry">
          {`row:${selectedRow} rowAct:${rowActionCount} done:${String(taskDone)} groupOpen:${String(groupOpen)} swipe:${swipeAction}:${swipeCount} hub:${hubSelected} otp:${activeSection}:${otpClicks} pager:${pagerIndex} tree:${treeSelected ?? 'none'} treeOpen:${treeOpened ?? 'none'} vRow:${virtualSelected ?? 'none'} order:${reorderItems.map((i) => i.id).join(',')} move:${lastReorderMove}`}
        </Text>
      </Column>

      {/* 1. ItemGroup, ItemList, ItemRow (ledger, facts, figures, control, actions) & SwipeRow */}
      <Column as="section" gap="md" data-testid="item-list-section">
        <Heading level={2}>Item list and swipe row</Heading>
        <ItemGroup
          title="Active queue"
          summary="1 unread"
          level={3}
          count={3}
          icon={<Dot color="blue" />}
          collapsible
          open={groupOpen}
          onOpenChange={setGroupOpen}
          variant="raised"
        >
          <ItemList aria-label="Active queue">
            <ItemRow
              title="Review Q4 invoice"
              ledger={{ start: '09:30', text: 'Finance', color: 'teal' }}
              meta={{ value: '480', total: 'EUR' }}
              current={selectedRow === 'invoice'}
              onClick={() => setSelectedRow('invoice')}
            />
            <ItemRow
              title="Prepare design brief"
              unread
              facts={[
                { text: 'Design', color: 'amber' },
                { text: 'Due today', tone: 'accent' },
                { text: '3/5', numeric: true, mark: <Icon name="tasks" /> },
              ]}
              current={selectedRow === 'brief'}
              onClick={() => setSelectedRow('brief')}
              contextualActions
              actions={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Inspect design brief"
                  onClick={() => setRowActionCount((n) => n + 1)}
                >
                  <Icon name="more" />
                </Button>
              }
            />
            <ItemRow
              title="Publish release notes"
              description="Ready for sign-off"
              done={taskDone}
              end={<Count value={2} />}
              current={selectedRow === 'release'}
              onClick={() => setSelectedRow('release')}
              control={
                <Button
                  variant="outline"
                  size="icon-xs"
                  aria-pressed={taskDone}
                  aria-label="Mark release notes done"
                  onClick={() => setTaskDone((v) => !v)}
                >
                  <Icon name="check" />
                </Button>
              }
            />
          </ItemList>
        </ItemGroup>

        {/* A row only read with its action, first under its heading: lined up with the heading as a pressable one is. */}
        <ItemGroup title="Archive" level={3}>
          <ItemList aria-label="Archive">
            <ItemRow title="Old backup" meta="Mon" actions={<Button variant="ghost" size="sm">Restore backup</Button>} />
            {/* A fact that is pressed has a line of its own, at the foot of the row. */}
            <ItemRow
              title="Old receipts"
              facts={[{ text: 'Household', label: 'Filter by Household', onClick: () => setRowActionCount((n) => n + 1) }]}
              onClick={() => setRowActionCount((n) => n + 1)}
            />
          </ItemList>
        </ItemGroup>

        {/* «u» on a seen alert makes it new again, its press back, the keys still on it. */}
        <div
          onKeyDown={(event) => {
            if (event.key !== 'u') return
            setAlertSeen(false)
            setBackupSeen(false)
          }}
        >
        <ItemList aria-label="Queue history">
          <ItemRow title="Previous entries" href="#history" end={<Icon name="chevron" />} />
          <ItemRow title="Pending sync" href="#sync" disabled />
          <ItemRow title="Last sync" meta="09:30" plain />
          {/* Nothing to do when pressed: read, not a button, and still the chosen one; its action stays a button. */}
          <ItemRow title="Next sync" meta="10:30" current />
          {/* A muted Text as the meta of the chosen row takes the row's ink: it is not dimmed twice. */}
          <ItemRow title="Sync window" meta={<Text variant="note" data-testid="current-meta-text">11:00</Text>} current />
          <ItemRow title="Sync log" contextualActions actions={<Button variant="ghost" size="sm">Open log</Button>} />
          {/* Pressed once, its action is done and the row is read: the keys stay on it, not on the page. */}
          <ItemRow title="Sync alert" meta={alertSeen ? 'Seen' : 'New'} onClick={alertSeen ? undefined : () => setAlertSeen(true)} />
          <ItemRow
            title="Backup alert"
            meta={backupSeen ? 'Seen' : 'New'}
            onClick={backupSeen ? undefined : () => setBackupSeen(true)}
            actions={<Button variant="ghost" size="sm">Backup details</Button>}
          />
        </ItemList>
        </div>

        <SwipeRow
          start={{
            label: 'Complete',
            icon: 'check',
            tone: 'accent',
            onAction: () => {
              setSwipeAction('complete')
              setSwipeCount((n) => n + 1)
            },
          }}
          end={{
            label: 'Archive',
            icon: 'archive',
            tone: 'destructive',
            onAction: () => {
              setSwipeAction('archive')
              setSwipeCount((n) => n + 1)
            },
          }}
        >
          <Split pad="md" gap="sm" data-testid="swipe-row-content">
            <Column gap="xs">
              <Text variant="strong">Send signed NDA to partner</Text>
              <Text variant="note">Swipe right to complete, left to archive</Text>
            </Column>
            <Cluster gap="sm">
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setSwipeAction('complete-key')
                  setSwipeCount((n) => n + 1)
                }}
              >
                Complete
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setSwipeAction('archive-key')
                  setSwipeCount((n) => n + 1)
                }}
              >
                Archive
              </Button>
            </Cluster>
          </Split>
        </SwipeRow>
      </Column>

      <Separator decorative />

      {/* 1b. A moving ItemList: rows added together, a row taken away (by a button or a swipe) and given back. */}
      <MovingList />

      {/* 2. OverflowList dynamically folding excess items into a `+N` Popover trigger */}
      <Column as="section" gap="md" data-testid="overflow-list-section">
        <Heading level={2}>Overflow list</Heading>
        <Cluster wrap={false} align="center" data-testid="overflow-list-host">
          <OverflowList className="h-6 gap-2" cue={renderOverflowCue}>
            {OVERFLOW_TAGS.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </OverflowList>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. HubGrid & OnThisPage */}
      <Column as="section" gap="md" data-testid="hub-otp-section">
        <Heading level={2}>Hub grid and page index</Heading>
        <HubGrid
          aria-label="Workspace services"
          items={hubItems}
          onSelect={setHubSelected}
        />
        <Grid min="sm" gap="md">
          <div ref={otpNavHostRef} data-testid="on-this-page-host">
            <OnThisPage items={OTP_ITEMS} currentId={activeSection} />
          </div>
          <Column gap="sm" data-testid="on-this-page-sections">
            {OTP_SECTIONS.map((section) => (
              <Column key={section.id} gap="xs">
                <Heading id={section.id} level={3} size="label">
                  {section.title}
                </Heading>
                <Text variant="note">{section.summary}</Text>
              </Column>
            ))}
            <Text variant="caption" data-testid="on-this-page-active-note">
              {`Current section: ${activeOtpObj.title}`}
            </Text>
          </Column>
        </Grid>
      </Column>

      <Separator decorative />

      {/* 4. SwipePager with Prev/Next buttons, direct page buttons, keyboard & scroll-swipe sync */}
      <Column as="section" gap="md" data-testid="swipe-pager-section">
        <Heading level={2}>Swipe pager</Heading>
        <SwipePager
          aria-label="Guide chapters"
          items={PAGER_CARDS}
          getKey={(slide) => slide.id}
          index={pagerIndex}
          onIndexChange={setPagerIndex}
          className="h-64"
          renderPage={(slide, { index, current }) => (
            <Column pad="md" gap="sm" align="start" data-testid={`pager-slide-${index}`} data-slide-current={current ? 'true' : 'false'}>
              <Text variant="kicker">{`${slide.kicker} · ${index + 1} / ${PAGER_CARDS.length}`}</Text>
              <Heading level={3} size="card">
                {slide.title}
              </Heading>
              <Text variant="soft">{slide.body}</Text>
              <Badge variant="secondary">{slide.tag}</Badge>
            </Column>
          )}
        />
        <Cluster gap="sm" wrap data-testid="swipe-pager-dots">
          {PAGER_CARDS.map((slide, i) => (
            <Button
              key={slide.id}
              variant="outline"
              size="sm"
              aria-label={`Go to page ${i + 1}`}
              aria-pressed={pagerIndex === i}
              onClick={() => setPagerIndex(i)}
            >
              {`Page ${i + 1}`}
            </Button>
          ))}
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 5. Tree with 3 levels, click & keyboard expand/collapse, selection, disabled guard & 240px indentation */}
      <Column as="section" gap="md" data-testid="tree-section">
        <Heading level={2}>Tree navigation</Heading>
        <Tree
          aria-label="Project files"
          nodes={TREE_NODES}
          selected={treeSelected}
          onSelect={(id) => setTreeSelected(id)}
          onOpen={(id) => setTreeOpened(id)}
          defaultExpanded={['workspace']}
        />
      </Column>

      <Separator decorative />

      {/* 6. VirtualList with 500 items mounting only the visible window + overscan */}
      <Column as="section" gap="md" data-testid="virtual-list-section">
        <Heading level={2}>Virtual list</Heading>
        <VirtualList
          aria-label="Virtualized archive"
          count={VIRTUAL_COUNT}
          estimateSize={44}
          overscan={6}
          rowKey={(index) => `vrow-${index}`}
          pad="xs"
          className="h-64"
        >
          {(index) => (
            <ItemRow
              title={`Item ${index + 1}`}
              meta={`#${String(index + 1).padStart(3, '0')}`}
              current={virtualSelected === index + 1}
              onClick={() => setVirtualSelected(index + 1)}
            />
          )}
        </VirtualList>
      </Column>

      <Separator decorative />

      {/* 7. ReorderList with keyboard Space/Arrows/Escape & real pointer drag reorder */}
      <Column as="section" gap="md" data-testid="reorder-list-section">
        <Heading level={2}>Reorder list</Heading>
        <ReorderList
          aria-label="Priority order"
          items={reorderItems}
          itemId={(item) => item.id}
          itemName={(item) => item.name}
          onReorder={(next, move) => {
            setReorderItems(next)
            setLastReorderMove(`${move.from}->${move.to}`)
          }}
        >
          {(item) => (
            <>
              <Text truncate>{item.name}</Text>
              <Spacer />
              <Badge variant="secondary">{item.tag}</Badge>
            </>
          )}
        </ReorderList>
      </Column>
    </Column>
  )
}

const MOVING_ROWS = ['Water the plants', 'Call the bank', 'Book the train'] as const

/** A moving `ItemList`: rows come in one after the other, a removed row leaves (hold, close up) and Undo gives it back. */
function MovingList() {
  const [rows, setRows] = React.useState<readonly string[]>(MOVING_ROWS)
  const [removed, setRemoved] = React.useState<{ title: string; at: number }[]>([])
  const [more, setMore] = React.useState(false)
  const added = React.useRef(0)
  const remove = (title: string) => {
    setRemoved((list) => [{ title, at: rows.indexOf(title) }, ...list])
    setRows((list) => list.filter((row) => row !== title))
  }
  const undo = () => {
    const [last, ...rest] = removed
    if (!last) return
    setRemoved(rest)
    setRows((list) => [...list.slice(0, last.at), last.title, ...list.slice(last.at)])
  }
  return (
    <Column as="section" gap="md" data-testid="moving-list-section">
      <Heading level={2}>Moving list</Heading>
      <Cluster gap="xs">
        <Button variant="outline" size="sm" onClick={() => setRows((list) => [...list, `Added ${(added.current += 1)}`, `Added ${(added.current += 1)}`])}>Add two</Button>
        <Button variant="outline" size="sm" disabled={removed.length === 0} onClick={undo}>Undo</Button>
        <Button variant="outline" size="sm" onClick={() => setMore((on) => !on)}>{more ? 'Hide three' : 'Show three'}</Button>
      </Cluster>
      <ItemList aria-label="Moving list" divided exitHoldMs={280}>
        {rows.map((title) => (
          <ItemRow
            key={title}
            title={title}
            swipe={title.startsWith('Added') ? undefined : { end: { label: 'Delete', icon: 'delete', tone: 'destructive', onAction: () => remove(title) } }}
            actions={<Button variant="ghost" size="icon-xs" aria-label={`Remove ${title}`} onClick={() => remove(title)}><Icon name="delete" /></Button>}
          />
        ))}
      </ItemList>
      {/* A row that can be swiped has a ground of its own, over its actions: the one it lies on, page or card. */}
      <ItemGroup title="On a card" variant="raised">
        <ItemList aria-label="On a card">
          <ItemRow title="Swiped on a card" leading={<Icon name="mail" />} swipe={{ end: { label: 'Archive', icon: 'archive', onAction: () => {} } }} />
          <ItemRow title="No icon of its own" leading={<Icon name="" />} />
        </ItemList>
      </ItemGroup>
      {/* Rows with no key of their own (shown together by a condition): they come in together. */}
      <ItemList aria-label="Unkeyed list">
        <ItemRow title="Always here" />
        {more && <ItemRow title="Shown one" />}
        {more && <ItemRow title="Shown two" />}
        {more && <ItemRow title="Shown three" />}
      </ItemList>
    </Column>
  )
}
