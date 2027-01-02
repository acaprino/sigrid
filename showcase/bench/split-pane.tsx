// Isolated bench for `SplitPane`, `ContentSplit`, `MultiPane`, `CoverLayout`, and `ReadingLayout`:
// SplitPane pointer drag, keyboard resize + Home/End clamping, double-click reset, narrow collapse & RTL;
// ContentSplit desktop side-by-side list/detail -> narrow single-pane preservation; MultiPane 3 -> 2 -> 1
// column priority adaptation + drawer sheet + resize; CoverLayout wide card vs narrow sheet panel;
// ReadingLayout wide beside TOC/Infobox vs narrow folded Disclosure & stacked aside, RTL and mobile touch.
import * as React from 'react'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Heading,
  Icon,
  Separator,
  Text,
} from '../../src/primitives'
import {
  ArticleHeader,
  Infobox,
  ItemList,
  ItemRow,
  OnThisPage,
  PageTurn,
  Prose,
} from '../../src/components'
import {
  ContentSplit,
  CoverLayout,
  MultiPane,
  NavItem,
  NavList,
  Panel,
  ReadingLayout,
  SplitPane,
  type MultiPaneColumn,
} from '../../src/layout'

const COVER_DARK_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#132238"/><circle cx="640" cy="140" r="180" fill="#1e3a5f"/></svg>',
  )

const COVER_LIGHT_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#efeae0"/><circle cx="640" cy="140" r="180" fill="#dfd7c6"/></svg>',
  )

const SESSIONS = [
  { id: 'alpha', title: 'Morning standup', meta: '09:00', notes: 'Reviewed layout milestones and splitter keyboard ergonomics.' },
  { id: 'beta', title: 'Design critique', meta: '11:30', notes: 'Checked reading measure, cover framing and touch target clearance.' },
  { id: 'gamma', title: 'Release sync', meta: '15:00', notes: 'Confirmed zero horizontal overflow across narrow panes and RTL.' },
] as const

const MESSAGES = [
  { id: 'budget', title: 'Quarterly budget', sender: 'Ada Moretti', meta: 'Mon', body: 'Updated equipment totals and studio reserve projections for Q4.' },
  { id: 'checklist', title: 'Release checklist', sender: 'Luca Conti', meta: 'Tue', body: 'All browser checks, theme tokens and focus restoration paths verified.' },
  { id: 'floorplan', title: 'Studio floorplan', sender: 'Marta Rossi', meta: 'Wed', body: 'Acoustic panels and daylight desks are scheduled for Thursday morning.' },
] as const

const QUEUE_TASKS = [
  { id: 't1', title: 'Inspect divider drag', meta: 'Now', summary: 'Verify live pointer resizing and single commit on pointer release.' },
  { id: 't2', title: 'Verify column priority', meta: 'Next', summary: 'Lower-priority panes tuck cleanly into drawers as container width shrinks.' },
] as const

const READING_INDEX = [
  { id: 'reading-measure', title: 'Line measure' },
  { id: 'reading-rhythm', title: 'Section rhythm' },
] as const

export default function SplitPaneBench() {
  // 1. SplitPane state
  const [splitSize, setSplitSize] = React.useState<number | null>(null)
  const [splitPanes, setSplitPanes] = React.useState<1 | 2>(2)
  const [splitShow, setSplitShow] = React.useState<'start' | 'end'>('start')
  const [sessionId, setSessionId] = React.useState<string>(SESSIONS[0].id)

  // 2. ContentSplit state
  const [contentPanes, setContentPanes] = React.useState<1 | 2>(2)
  const [contentShow, setContentShow] = React.useState<'aside' | 'main'>('aside')
  const [messageId, setMessageId] = React.useState<string>(MESSAGES[0].id)

  // 3. MultiPane state
  const [multiVisible, setMultiVisible] = React.useState<readonly string[]>(['places', 'queue', 'work'])
  const [multiDrawer, setMultiDrawer] = React.useState<string | null>(null)
  const [queueHeight, setQueueHeight] = React.useState(0.45)
  const [multiPlace, setMultiPlace] = React.useState<'queue' | 'archive'>('queue')
  const [multiTaskId, setMultiTaskId] = React.useState<string>(QUEUE_TASKS[0].id)
  const [multiPlacesWidth, setMultiPlacesWidth] = React.useState<number | null>(null)

  // 4. CoverLayout state
  const [coverSurface, setCoverSurface] = React.useState<'cover' | 'dissolve' | 'sheet'>('cover')
  const [coverInk, setCoverInk] = React.useState<'light' | 'dark'>('light')
  const [coverHasPicture, setCoverHasPicture] = React.useState(true)
  const [coverStatus, setCoverStatus] = React.useState('idle')

  // 5. ReadingLayout state
  const [readingBeside, setReadingBeside] = React.useState(false)
  const [readingTurns, setReadingTurns] = React.useState(0)

  const activeSession = SESSIONS.find((item) => item.id === sessionId) ?? SESSIONS[0]
  const activeMessage = MESSAGES.find((item) => item.id === messageId) ?? MESSAGES[0]
  const activeTask = QUEUE_TASKS.find((item) => item.id === multiTaskId) ?? QUEUE_TASKS[0]

  const multiColumns: readonly MultiPaneColumn[] = [
    {
      id: 'places',
      label: 'Places',
      surface: 'sidebar',
      defaultWidth: 220,
      minWidth: 200,
      priority: 20,
      children: (
        <Column pad="sm">
          <NavList tone="sidebar" aria-label="Workspace places">
            <NavItem
              icon={<Icon name="inbox" />}
              current={multiPlace === 'queue'}
              onClick={() => {
                setMultiPlace('queue')
                setMultiDrawer(null)
              }}
            >
              Queue
            </NavItem>
            <NavItem
              icon={<Icon name="archive" />}
              current={multiPlace === 'archive'}
              onClick={() => {
                setMultiPlace('archive')
                setMultiDrawer(null)
              }}
            >
              Archive
            </NavItem>
          </NavList>
        </Column>
      ),
    },
    {
      id: 'queue',
      label: 'Queue',
      bottomSheet: { snapPoints: [0.15, 0.45, 0.85], snapPoint: queueHeight, onSnapPointChange: setQueueHeight, title: activeTask.title },
      surface: 'paper',
      defaultWidth: 260,
      minWidth: 240,
      priority: 40,
      children: (
        <Panel title="Queue" level={3}>
          <Column pad="sm">
            <ItemList aria-label="Queue items">
              {QUEUE_TASKS.map((task) => (
                <ItemRow
                  key={task.id}
                  title={task.title}
                  meta={task.meta}
                  current={task.id === activeTask.id}
                  onClick={() => {
                    setMultiTaskId(task.id)
                    setQueueHeight(0.15)
                  }}
                />
              ))}
            </ItemList>
          </Column>
        </Panel>
      ),
    },
    {
      id: 'work',
      label: 'Workspace',
      surface: 'paper',
      grow: true,
      minWidth: 320,
      priority: 100,
      children: (
        <Column gap="md" pad="md">
          {!multiVisible.includes('places') || !multiVisible.includes('queue') ? (
            <Cluster gap="sm" wrap>
              {!multiVisible.includes('places') ? (
                <Button variant="outline" size="sm" onClick={() => setMultiDrawer('places')}>
                  Places
                </Button>
              ) : null}
              {!multiVisible.includes('queue') ? (
                <Button variant="outline" size="sm" onClick={() => { setQueueHeight(0.45); setMultiDrawer('queue') }}>
                  Queue
                </Button>
              ) : null}
            </Cluster>
          ) : null}
          <Heading level={3}>{activeTask.title}</Heading>
          <Text as="p" variant="soft">{activeTask.summary}</Text>
          <Cluster gap="sm" wrap>
            <Badge variant="secondary">{`Folder: ${multiPlace}`}</Badge>
          </Cluster>
        </Column>
      ),
    },
  ]

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Split pane and layouts bench</Heading>
        <Text variant="muted" data-testid="split-pane-telemetry">
          {`splitPanes:${splitPanes} splitSize:${splitSize ?? 'default'} splitShow:${splitShow} session:${activeSession.id} contentPanes:${contentPanes} contentShow:${contentShow} message:${activeMessage.id} multiVisible:${multiVisible.join(',')} multiPlace:${multiPlace} multiPlacesW:${multiPlacesWidth ?? 'default'} coverInk:${coverInk} coverStatus:${coverStatus} readingBeside:${String(readingBeside)} readingTurns:${readingTurns}`}
        </Text>
      </Column>

      {/* 1. SplitPane: resizable splitter (drag, keyboard arrows/Home/End, double-click reset, narrow collapse & RTL). */}
      <Column as="section" gap="md" data-testid="split-pane-section">
        <Heading level={2}>Split pane</Heading>
        <SplitPane
          startLabel="Sessions"
          endLabel="Transcript"
          label="Resize sessions"
          defaultSize={260}
          minStart={160}
          minEnd={220}
          size={splitSize}
          onSizeChange={(next) => setSplitSize(next === null ? null : Math.round(next))}
          show={splitShow}
          onPanesChange={setSplitPanes}
          start={
            <Panel title="Sessions" level={3}>
              <Column pad="sm">
                <ItemList aria-label="Sessions">
                  {SESSIONS.map((item) => (
                    <ItemRow
                      key={item.id}
                      title={item.title}
                      meta={item.meta}
                      current={item.id === activeSession.id}
                      onClick={() => {
                        setSessionId(item.id)
                        setSplitShow('end')
                      }}
                    />
                  ))}
                </ItemList>
              </Column>
            </Panel>
          }
        >
          <Panel title={activeSession.title} subtitle={activeSession.meta} level={3}>
            <Column gap="md" pad="md">
              {splitPanes === 1 ? (
                <Cluster gap="sm" wrap>
                  <Button variant="ghost" size="sm" onClick={() => setSplitShow('start')}>
                    <Icon name="back" />
                    Sessions
                  </Button>
                </Cluster>
              ) : null}
              <Text as="p" variant="soft">{activeSession.notes}</Text>
            </Column>
          </Panel>
        </SplitPane>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setSplitSize(null)}>
            Reset split
          </Button>
          {splitPanes === 1 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSplitShow((s) => (s === 'start' ? 'end' : 'start'))}
            >
              {splitShow === 'start' ? 'Show transcript' : 'Show sessions'}
            </Button>
          ) : null}
        </Cluster>
      </Column>

      <Separator decorative />

      <div className="h-72" data-testid="split-stack">
        <SplitPane direction="column" startLabel="Editor" endLabel="Results" label="Resize editor"
          defaultSize={144} minStart={80} minEnd={80} start={<Text>Draft query</Text>}>
          <Text>Query results</Text>
        </SplitPane>
      </div>

      {/* 2. ContentSplit: fixed list column + fluid detail pane adapting to 1 pane on narrow widths while keeping state. */}
      <Column as="section" gap="md" data-testid="content-split-section">
        <Heading level={2}>Content split</Heading>
        <ContentSplit
          asideLabel="Messages"
          width="sm"
          show={contentShow}
          onPanesChange={setContentPanes}
          aside={
            <Column pad="sm">
              <ItemList aria-label="Messages">
                {MESSAGES.map((msg) => (
                  <ItemRow
                    key={msg.id}
                    title={msg.title}
                    description={msg.sender}
                    meta={msg.meta}
                    current={msg.id === activeMessage.id}
                    onClick={() => {
                      setMessageId(msg.id)
                      setContentShow('main')
                    }}
                  />
                ))}
              </ItemList>
            </Column>
          }
        >
          <Column gap="md" pad="md">
            {contentPanes === 1 ? (
              <Cluster gap="sm" wrap>
                <Button variant="ghost" size="sm" onClick={() => setContentShow('aside')}>
                  <Icon name="back" />
                  Messages
                </Button>
              </Cluster>
            ) : null}
            <Heading level={3}>{activeMessage.title}</Heading>
            <Text variant="note">{`${activeMessage.sender} · ${activeMessage.meta}`}</Text>
            <Text as="p" variant="soft">{activeMessage.body}</Text>
          </Column>
        </ContentSplit>
      </Column>

      <Separator decorative />

      {/* 3. MultiPane: 3-column adaptive workspace collapsing 3 -> 2 -> 1 by priority with slide-over drawer. */}
      <Column as="section" gap="md" data-testid="multi-pane-section">
        <Heading level={2}>Multi pane</Heading>
        <MultiPane
          columns={multiColumns}
          drawer={multiDrawer}
          onDrawerChange={setMultiDrawer}
          onVisibleColumnsChange={setMultiVisible}
          onWidthsChange={(next) => setMultiPlacesWidth(next.places ?? null)}
        />
      </Column>

      <Separator decorative />

      {/* 4. CoverLayout: full-bleed hero, start/end head actions, and bottom panel holding the page's ONLY solid button (R3). */}
      <Column as="section" gap="md" data-testid="cover-layout-section">
        <Heading level={2}>Cover layout</Heading>
        <CoverLayout
          picture={coverHasPicture ? (coverInk === 'light' ? COVER_DARK_SVG : COVER_LIGHT_SVG) : null}
          alt={coverHasPicture ? 'Layered horizon backdrop' : ''}
          surface={coverSurface}
          ink={coverInk}
          name="Farther"
          start={
            <Button variant="ghost" size="icon-sm" aria-label="Cover help" onClick={() => setCoverStatus('help')}>
              <Icon name="help" />
            </Button>
          }
          end={
            <Button variant="ghost" size="sm" onClick={() => setCoverStatus('skipped')}>
              Skip
            </Button>
          }
          title="Walk a quiet path."
          headingLevel={3}
          description="Track trails offline with calm daily journals."
        >
          <Button onClick={() => setCoverStatus('started')}>Get started</Button>
          <Button variant="outline" onClick={() => setCoverStatus('signin')}>
            Sign in
          </Button>
          <Text variant="note">Offline-first notes with zero tracking.</Text>
        </CoverLayout>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCoverSurface((v) => (v === 'cover' ? 'dissolve' : v === 'dissolve' ? 'sheet' : 'cover'))}
          >
            Cycle cover surface
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCoverInk((v) => (v === 'light' ? 'dark' : 'light'))}
          >
            Switch cover ink
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={!coverHasPicture}
            onClick={() => setCoverHasPicture((v) => !v)}
          >
            {coverHasPicture ? 'Hide cover picture' : 'Show cover picture'}
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 5. ReadingLayout: comfortable reading measure with side TOC + Infobox on wide screens and folded Disclosure on narrow. */}
      <Column as="section" gap="md" data-testid="reading-layout-section">
        <Heading level={2}>Reading layout</Heading>
        <ReadingLayout
          asideLabel="About this guide"
          onBesideChange={setReadingBeside}
          header={
            <ArticleHeader
              headingLevel={3}
              kicker="Handbook"
              title="Setting a calm reading page"
              lead="Comfortable line length keeps long documentation effortless to scan."
              meta="Design team · 4 min read"
            />
          }
          index={<OnThisPage items={READING_INDEX} />}
          aside={
            <Infobox
              title="Page info"
              items={[
                { name: 'Owner', value: 'Design' },
                { name: 'Status', value: 'Reviewed' },
                { name: 'Measure', value: '65 ch' },
              ]}
            />
          }
          footer={
            <PageTurn
              next={{
                title: 'Cover guide',
                onClick: () => setReadingTurns((n) => n + 1),
              }}
            />
          }
        >
          <Prose size="lg">
            <p>
              Long prose reads best when every line stays close to sixty-five characters, giving the eye a short return path to the next line.
            </p>
            <h4 id="reading-measure">Line measure</h4>
            <p>
              Keeping the measure narrow prevents fatigue on wide monitors while preserving generous margins around the text column.
            </p>
            <h4 id="reading-rhythm">Section rhythm</h4>
            <p>
              When room shrinks below the side-column threshold, the outline folds neatly above the text and facts follow underneath.
            </p>
          </Prose>
        </ReadingLayout>
      </Column>
    </Column>
  )
}
