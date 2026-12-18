// Isolated bench for navigation controls: `NavList`/`NavItem`, `NavDock`, `NavStrip`, `PlaceSwitcher`,
// `Breadcrumbs`, `HistoryButtons`, `BottomTabs`/`BottomTab`, `NavPages` (including `origin` FLIP container expand),
// `PillBar` (with the swipe of its pages, on the page and on the pills, and a grouped list that fades out before it and
// settles on the start of a group), and `SheetPile` (tones, focus transfer, closing).
import * as React from 'react'
import { useSwipePages } from '../../src'
import { ItemGroup, ItemList, ItemRow } from '../../src/components'
import { Badge, Button, Cluster, Column, Count, Heading, Icon, Separator, Text, type IconName } from '../../src/primitives'
import {
  AppShell,
  BottomTab,
  BottomTabs,
  Breadcrumbs,
  HistoryButtons,
  NavDock,
  NavItem,
  NavList,
  NavPages,
  NavStrip,
  PillBar,
  PlaceSwitcher,
  SheetPile,
  Toolbar,
  ToolbarSpacer,
  type NavPage,
  type SheetPileTone,
  type ThemePlace,
} from '../../src/layout'

const WORKSPACE_PLACES: readonly ThemePlace[] = [
  { id: 'review', label: 'Review', icon: 'inbox', description: 'Needs approval', count: 2, countLabel: 'waiting' },
  { id: 'drafts', label: 'Drafts', icon: 'rename', description: 'Work in progress' },
  { id: 'library', label: 'Library', icon: 'folder', description: 'Ready to use' },
  { id: 'archive', label: 'Archive', icon: 'archive', description: 'Past releases', disabled: true },
]

const TRAIL_FOLDERS = ['Files', 'Projects', 'North', 'Artwork', 'Print'] as const

const PILL_STEPS = [
  { value: 'inbox', label: 'Inbox', icon: 'inbox' as IconName, count: 4 },
  { value: 'tasks', label: 'Tasks', icon: 'tasks' as IconName, count: 2 },
  { value: 'done', label: 'Done', icon: 'check' as IconName },
] as const

const SETTLE_GROUPS = ['Today', 'Tomorrow', 'This week', 'Later'] as const
const SETTLE_ROWS = ['Call the plumber', 'Order paint', 'Book the van', 'Pay the deposit', 'Measure the hall', 'Send the plan'] as const

const PILE_SHEETS: readonly {
  value: string
  title: string
  description: string
  icon: IconName
  count: number
  tone: SheetPileTone
}[] = [
  { value: 'capture', title: 'Capture', description: '3 thoughts wait for a place', icon: 'inbox', count: 3, tone: 'paper' },
  { value: 'today', title: 'Today', description: '2 tasks planned for today', icon: 'date', count: 2, tone: 'soft' },
  { value: 'waiting', title: 'Waiting', description: '1 reply expected this week', icon: 'waiting', count: 1, tone: 'accent' },
]

export default function NavControlsBench() {
  // 1. NavList & NavItem state
  const [navPlace, setNavPlace] = React.useState('inbox')
  const [projectsOpen, setProjectsOpen] = React.useState(false)

  // 2. NavDock, NavStrip & PlaceSwitcher shared controlled state
  const [place, setPlace] = React.useState('review')
  const [placeReselects, setPlaceReselects] = React.useState(0)
  const [showStrip, setShowStrip] = React.useState(false)

  // 3. Breadcrumbs & HistoryButtons synchronized navigation stack
  const [history, setHistory] = React.useState<{ readonly visits: readonly number[]; readonly index: number }>({
    visits: [0, 1, 2, 3, 4],
    index: 4,
  })
  const trailDepth = history.visits[history.index] ?? 0

  const navigateTrail = React.useCallback((nextDepth: number) => {
    setHistory((prev) => ({
      visits: [...prev.visits.slice(0, prev.index + 1), nextDepth],
      index: prev.index + 1,
    }))
  }, [])

  const jumpHistory = React.useCallback((nextIndex: number) => {
    setHistory((prev) => ({ ...prev, index: nextIndex }))
  }, [])

  // 4. BottomTabs & BottomTab state (center action is the sole solid button on the bench per R3)
  const [bottomTab, setBottomTab] = React.useState('home')
  const [bottomMark, setBottomMark] = React.useState<'line' | 'pill'>('line')
  const [bottomActionCount, setBottomActionCount] = React.useState(0)
  const [bottomActionOpen, setBottomActionOpen] = React.useState(false)

  // 5. NavPages stack + external origin trigger for `screen-expand` FLIP verification
  const [navPages, setNavPages] = React.useState<readonly NavPage[]>([{ id: 'root', title: 'Home' }])
  const [pageOrigin, setPageOrigin] = React.useState<HTMLElement | null>(null)
  const topPage = navPages[navPages.length - 1] ?? { id: 'root', title: 'Home' }

  const handleNavBack = React.useCallback((to: NavPage) => {
    setNavPages((prev) => {
      const idx = prev.findIndex((entry) => entry.id === to.id)
      const next = idx >= 0 ? prev.slice(0, idx + 1) : [{ id: 'root', title: 'Home' }]
      if (next.length <= 1) setPageOrigin(null)
      return next
    })
  }, [])

  // 6A. PillBar state (hosted inside AppShell bottomBar so it flows cleanly across container resizes)
  const [pillStep, setPillStep] = React.useState('inbox')
  const [pillMore, setPillMore] = React.useState(false)
  const [pillReselects, setPillReselects] = React.useState(0)
  const choosePill = (next: string) => {
    setPillMore(false)
    setPillStep(next)
  }
  const pillSwipe = useSwipePages({ ids: PILL_STEPS.map((entry) => entry.value), value: pillMore ? 'more' : pillStep, onValueChange: choosePill })

  // 6B. SheetPile state (supports switching, keyboard focus transfer, and closing all sheets)
  const [sheetStep, setSheetStep] = React.useState('capture')
  const activeSheet = PILE_SHEETS.find((item) => item.value === sheetStep) ?? null

  const activePlaceObj = WORKSPACE_PLACES.find((entry) => entry.id === place) ?? WORKSPACE_PLACES[0]!
  const activePillLabel = pillMore ? 'More options' : (PILL_STEPS.find((entry) => entry.value === pillStep)?.label ?? pillStep)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Navigation controls bench</Heading>
        <Text variant="muted" data-testid="nav-controls-telemetry">
          {`nav:${navPlace} navExp:${String(projectsOpen)} place:${place} placeReselect:${placeReselects} trail:${TRAIL_FOLDERS[trailDepth]} hist:${history.index + 1}/${history.visits.length} bottom:${bottomTab} bottomAct:${bottomActionCount} bottomOpen:${String(bottomActionOpen)} pages:${navPages.map((p) => p.id).join('>')} pill:${pillMore ? 'more' : pillStep} pillReselect:${pillReselects} sheet:${sheetStep || 'closed'}`}
        </Text>
      </Column>

      {/* 1. NavList & NavItem: icons, counts, badges, description, expandable child, disabled & keyboard nav */}
      <Column as="section" gap="md" data-testid="nav-list-section">
        <Heading level={2}>Navigation list</Heading>
        <NavList aria-label="Workspace navigation" animated>
          <NavItem
            current={navPlace === 'inbox'}
            icon={<Icon name="inbox" />}
            end={<Count value={4} label="unread" />}
            onClick={() => setNavPlace('inbox')}
          >
            Inbox
          </NavItem>
          <NavItem
            current={navPlace === 'projects'}
            icon={<Icon name="folder" />}
            description="3 active folders"
            expanded={projectsOpen}
            onExpandedChange={setProjectsOpen}
            onClick={() => setNavPlace('projects')}
          >
            Projects
          </NavItem>
          {projectsOpen ? (
            <NavItem
              level={1}
              current={navPlace === 'north'}
              icon={<Icon name="file" />}
              end={<Badge variant="outline">Beta</Badge>}
              onClick={() => setNavPlace('north')}
            >
              North studio
            </NavItem>
          ) : null}
          <NavItem
            current={navPlace === 'activity'}
            icon={<Icon name="activity" />}
            end={<Badge variant="outline">New</Badge>}
            onClick={() => setNavPlace('activity')}
          >
            Activity
          </NavItem>
          <NavItem
            current={navPlace === 'archive'}
            icon={<Icon name="archive" />}
            disabled
            onClick={() => setNavPlace('archive')}
          >
            Archive
          </NavItem>
        </NavList>
      </Column>

      <Separator decorative />

      {/* 2. NavDock, NavStrip & PlaceSwitcher sharing controlled place state */}
      <Column as="section" gap="md" data-testid="place-navigation-section">
        <Heading level={2}>Place navigation</Heading>
        <Cluster gap="md" align="center" wrap>
          <PlaceSwitcher
            aria-label="Workspace switcher"
            places={WORKSPACE_PLACES}
            value={place}
            onValueChange={setPlace}
            onReselect={() => setPlaceReselects((n) => n + 1)}
            scrollTopOnReselect={false}
          />
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showStrip}
            onClick={() => setShowStrip((v) => !v)}
          >
            {showStrip ? 'Hide strip' : 'Show strip'}
          </Button>
          <Text variant="note" data-testid="place-active-note">
            {`${activePlaceObj.label} · ${activePlaceObj.description ?? ''}`}
          </Text>
        </Cluster>
        {showStrip ? (
          <NavStrip
            aria-label="Section strip"
            places={WORKSPACE_PLACES}
            value={place}
            onValueChange={setPlace}
            onReselect={() => setPlaceReselects((n) => n + 1)}
            scrollTopOnReselect={false}
          />
        ) : null}
        <NavDock
          aria-label="Workspace dock"
          places={WORKSPACE_PLACES}
          value={place}
          onValueChange={setPlace}
          onReselect={() => setPlaceReselects((n) => n + 1)}
          scrollTopOnReselect={false}
        />
      </Column>

      <Separator decorative />

      {/* 3. Breadcrumbs & HistoryButtons synchronized with a chronological history stack */}
      <Column as="section" gap="md" data-testid="trail-section">
        <Heading level={2}>Breadcrumbs and history</Heading>
        <Toolbar aria-label="History controls">
          <HistoryButtons
            aria-label="Visit history"
            entries={history.visits.map((at) => TRAIL_FOLDERS[at]!)}
            index={history.index}
            onNavigate={jumpHistory}
            backLabel="Back"
            forwardLabel="Forward"
          />
          <ToolbarSpacer />
          <Badge variant="outline" data-testid="history-position">
            {`${history.index + 1} / ${history.visits.length}`}
          </Badge>
        </Toolbar>
        <Breadcrumbs
          aria-label="Folder path"
          items={TRAIL_FOLDERS.slice(0, trailDepth + 1).map((label, at) => ({ id: String(at), label }))}
          onNavigate={(id) => navigateTrail(Number(id))}
          moreLabel="Parent folders"
        />
        {trailDepth < TRAIL_FOLDERS.length - 1 ? (
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateTrail(trailDepth + 1)}
            >
              {`Open ${TRAIL_FOLDERS[trailDepth + 1]}`}
            </Button>
          </Cluster>
        ) : null}
      </Column>

      <Separator decorative />

      {/* 4. BottomTabs & BottomTab with protruding center action (sole solid primary button per R3) */}
      <Column as="section" gap="xl" data-testid="bottom-tabs-section">
        <Column gap="xs">
          <Heading level={2}>Bottom tabs</Heading>
          <Text variant="note" data-testid="bottom-tabs-status">
            {`Active tab: ${bottomTab} · Quick actions: ${bottomActionCount}${bottomActionOpen ? ' (open)' : ''}`}
          </Text>
        </Column>
        <BottomTabs
          aria-label="Primary destinations"
          value={bottomTab}
          onValueChange={setBottomTab}
          scrollTopOnReselect={false}
          mark={bottomMark}
          action={{
            label: 'Quick add',
            expanded: bottomActionOpen,
            onClick: () => {
              setBottomActionCount((n) => n + 1)
              setBottomActionOpen((v) => !v)
            },
          }}
        >
          <BottomTab value="home" icon={<Icon name="home" />}>Home</BottomTab>
          <BottomTab value="inbox" icon={<Icon name="inbox" />}>Inbox</BottomTab>
          <BottomTab value="tasks" icon={<Icon name="tasks" />}>Tasks</BottomTab>
          <BottomTab value="settings" icon={<Icon name="settings" />}>Settings</BottomTab>
        </BottomTabs>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={bottomMark === 'pill'}
            onClick={() => setBottomMark((current) => (current === 'pill' ? 'line' : 'pill'))}
          >
            Toggle pill mark
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 5. NavPages with external origin trigger for FLIP expansion (`data-expand-origin`) and multi-level stack */}
      <Column as="section" gap="md" data-testid="nav-pages-section">
        <Heading level={2}>Navigation pages</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => {
              setPageOrigin(event.currentTarget)
              setNavPages([
                { id: 'root', title: 'Home' },
                { id: 'detail', title: 'Detail' },
              ])
            }}
          >
            Open growing page
          </Button>
        </Cluster>
        <NavPages
          headingLevel={3}
          pages={navPages}
          origin={pageOrigin}
          animated
          onBack={handleNavBack}
        >
          {topPage.id === 'root' ? (
            <Column gap="sm" align="start">
              <Text>Root overview page with drill-down destinations.</Text>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPageOrigin(null)
                  setNavPages([
                    { id: 'root', title: 'Home' },
                    { id: 'detail', title: 'Detail' },
                  ])
                }}
              >
                Open Detail
              </Button>
            </Column>
          ) : topPage.id === 'detail' ? (
            <Column gap="sm" align="start">
              <Text>Detail page pushed onto the navigation stack.</Text>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPageOrigin(null)
                  setNavPages([
                    { id: 'root', title: 'Home' },
                    { id: 'detail', title: 'Detail' },
                    { id: 'specs', title: 'Specs' },
                  ])
                }}
              >
                Open Specs
              </Button>
            </Column>
          ) : (
            <Column gap="sm" align="start">
              <Text>Deepest specification page in the stack.</Text>
            </Column>
          )}
        </NavPages>
      </Column>

      <Separator decorative />

      {/* 6A. PillBar hosted in AppShell bottomBar for in-flow container-query adaptivity */}
      <Column as="section" gap="md" data-testid="pill-bar-section">
        <Heading level={2}>Pill bar</Heading>
        <AppShell
          className="h-auto"
          contentLabel="Workflow shell"
          bottomBar={
            <PillBar
              aria-label="Workflow steps"
              value={pillMore ? 'more' : pillStep}
              onValueChange={choosePill}
              onReselect={() => setPillReselects((n) => n + 1)}
              scrollTopOnReselect={false}
              items={PILL_STEPS.map(({ icon, ...item }) => ({ ...item, icon: <Icon name={icon} /> }))}
              action={{
                label: 'More steps',
                icon: <Icon name="more" />,
                active: pillMore,
                hasPopup: 'menu',
                onClick: () => setPillMore((v) => !v),
              }}
              swipe={pillSwipe.area}
            />
          }
        >
          <div ref={pillSwipe.page} {...pillSwipe.area} data-testid="pill-bar-page">
            <Column pad="md" gap="xs">
              <Text variant="strong" data-testid="pill-bar-active">
                {activePillLabel}
              </Text>
              <Text variant="muted">Floating workflow steps hosted inside the shell foot.</Text>
            </Column>
          </div>
        </AppShell>
      </Column>

      <Separator decorative />

      {/* 6A2. A grouped list under a floating PillBar: it fades out before the bar and settles on the start of a group */}
      <Column as="section" gap="md" data-testid="floating-list-section">
        <Heading level={2}>List under a floating bar</Heading>
        <AppShell
          className="h-96"
          contentLabel="Errands"
          bottomBar={<PillBar aria-label="Errand views" value={pillStep} onValueChange={choosePill} items={PILL_STEPS.map(({ icon, ...item }) => ({ ...item, icon: <Icon name={icon} /> }))} />}
        >
          {SETTLE_GROUPS.map((group) => (
            <ItemGroup key={group} title={group} sticky settle>
              <ItemList aria-label={group}>
                {SETTLE_ROWS.map((row) => (
                  <ItemRow key={row} title={row} />
                ))}
              </ItemList>
            </ItemGroup>
          ))}
        </AppShell>
      </Column>

      <Separator decorative />

      {/* 6B. SheetPile with all three SheetPileTone values (`paper`, `soft`, `accent`), focus transfer & close */}
      <Column as="section" gap="md" data-testid="sheet-pile-section">
        <Heading level={2}>Sheet pile</Heading>
        <SheetPile
          aria-label="Flow sheets"
          value={sheetStep}
          onValueChange={setSheetStep}
          swipe
          items={PILE_SHEETS.map((sheet) => ({
            value: sheet.value,
            title: sheet.title,
            description: sheet.description,
            icon: <Icon name={sheet.icon} />,
            count: sheet.count,
            tone: sheet.tone,
          }))}
        >
          {activeSheet ? (
            <Column pad="md" gap="sm" align="start">
              <Heading level={3} size="card">
                {activeSheet.title}
              </Heading>
              <Text variant="muted">{activeSheet.description}</Text>
              <Button variant="outline" size="sm" onClick={() => setSheetStep('')}>
                Close sheet
              </Button>
            </Column>
          ) : (
            <Column pad="md" gap="xs">
              <Heading level={3} size="card">
                All sheets parked
              </Heading>
              <Text variant="muted">Pick any sheet head below to raise it.</Text>
            </Column>
          )}
        </SheetPile>
      </Column>
    </Column>
  )
}
