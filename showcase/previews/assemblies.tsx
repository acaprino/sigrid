// Compact visual examples for the assemblies in the showcase catalog.
import { edits, fields, original, passages } from '../demos/document-data'
import { DocumentAssistant, ExtractionReview, RevisionReview } from '../../src/assemblies'
import { RedactionPreview } from '../../src/components'
import { WidgetGridExample } from '../widget-grid'
import type { ReactNode } from 'react'
import { AttachmentMarks, AuthForm, Board, BoardCard, CardCarousel, ContactForm, LinesComposer, ScheduleEventItem, ScheduleSpanBar, SwipeDeck, SwipePager, TraceWaterfall, Tree } from '../../src/assemblies'
import { Heatmap } from '../../src/assemblies/Heatmap'
import { Treemap } from '../../src/assemblies/Treemap'
import { LineChart } from '../../src/chart'
import { ItemList, ItemRow, Message, SearchField, Steps } from '../../src/components'
import { ToolbarPager } from '../../src/layout'
import {
  Badge, Button, Card, Cluster, Column, Heading, Icon, Input, Kbd, Separator, Split,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Text, Thumbnail,
  ToggleGroup, ToggleGroupItem, Waveform,
} from '../../src/primitives'

const voiceWave = Array.from({ length: 60 }, (_, at) => (at % 20 > 15 ? 0 : Math.abs(Math.sin(at * 0.8)) * (0.4 + 0.6 * Math.abs(Math.sin(at * 0.17)))))

const noAction = () => {}

const tree = [
  {
    id: 'release',
    name: 'Release notes',
    icon: 'folder' as const,
    openIcon: 'folderOpen' as const,
    children: [
      { id: 'changes', name: 'changes.md', icon: 'file' as const },
      { id: 'checklist', name: 'checklist.md', icon: 'file' as const },
    ],
  },
]

const activity = [
  { date: '2026-04-06', value: 4 }, { date: '2026-04-08', value: 1 },
  { date: '2026-04-13', value: 2 }, { date: '2026-04-16', value: 3 },
  { date: '2026-04-20', value: 2 }, { date: '2026-04-23', value: 4 },
  { date: '2026-04-24', value: 3 }, { date: '2026-04-28', value: 2 },
  { date: '2026-05-04', value: 3 }, { date: '2026-05-06', value: 2 },
  { date: '2026-05-08', value: 4 }, { date: '2026-05-11', value: 2 },
  { date: '2026-05-12', value: 4 }, { date: '2026-05-14', value: 1 },
  { date: '2026-05-19', value: 2 }, { date: '2026-05-22', value: 3 },
  { date: '2026-05-25', value: 3 }, { date: '2026-05-27', value: 4 },
  { date: '2026-05-29', value: 2 },
]

const storage = [
  { id: 'images', label: 'Images', value: 55 },
  { id: 'docs', label: 'Documents', value: 25 },
  { id: 'audio', label: 'Audio', value: 12 },
  { id: 'other', label: 'Other', value: 8 },
]

// The sample is a small local illustration, encoded in Thumbnail's accepted format.
const hill = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAD1BMVEXT4+zqyW95k5NQd2mzx7rLQUGQAAAAUklEQVR4nOXKQQqAUAgAURu7/5lLKDD1K7SLZjtP5M9t1vQ78Q4wAKAFkEX6XoSgF9ALKIQu/iXUqr8JvSs/6stAQ9LvAPJ+gGo7UO8T7EOfAAdmVAXskQ3RYQAAAABJRU5ErkJggg=='

export const assemblyPreviews = {
  'document-assistant': <DocumentAssistant sources={passages.slice(0, 1)} defaultQuestion="budget" />,
  'revision-review': <RevisionReview original={original} edits={edits.slice(0, 1)} />,
  'extraction-review': <ExtractionReview fields={fields.slice(0, 1)} />,
  'redaction-review': <RedactionPreview text="Send a proof to dana@example.org" />,
  chat: (
    <Column gap="sm">
      <Message from="user">What changed?</Message>
      <Message from="assistant"><Text>Three fixes are ready to review.</Text></Message>
      <Input aria-label="Message" placeholder="Ask a follow-up" />
    </Column>
  ),
  'agent-steering': (
    <Column gap="sm">
      <Split>
        <Heading size="small">Check the build</Heading>
        <Badge variant="secondary" tone="spot">Running</Badge>
      </Split>
      <Steps
        aria-label="Agent plan"
        current={1}
        steps={[
          { label: 'Read project files', status: 'done' },
          { label: 'Run checks', status: 'running', progress: 64 },
          { label: 'Write summary' },
        ]}
      />
    </Column>
  ),
  'agent-handoff': (
    <Column gap="sm">
      <Split>
        <Cluster gap="xs" wrap={false}>
          <Icon name="ai" className="size-3.5 text-accent" />
          <Text variant="strong">Claude Code</Text>
          <Icon name="moveRight" className="size-3 text-ink-mute" />
          <Text variant="strong">Codex</Text>
        </Cluster>
        <Badge variant="secondary" tone="spot">Working</Badge>
      </Split>
      <Cluster gap="xs" wrap>
        <Badge variant="outline">receipt.ts</Badge>
        <Badge variant="secondary" tone="warning">1 left behind</Badge>
      </Cluster>
      <Text variant="note">Session #42 · 3 logs trimmed for budget</Text>
    </Column>
  ),
  'trace-waterfall': (
    <TraceWaterfall
      animated={false}
      root={{
        id: 'p-root',
        name: 'Orchestrator',
        kind: 'agent',
        status: 'done',
        start: 0,
        end: 4800,
        children: [
          { id: 'p-llm', name: 'Plan', kind: 'llm', status: 'done', start: 200, end: 2100, cost: 0.042 },
          { id: 'p-tool', name: 'verify', kind: 'tool', status: 'done', start: 2200, end: 4600 },
        ],
      }}
    />
  ),
  'lines-composer': (
    <LinesComposer
      value={'Call @maya tomorrow\nBook the room\nPay the bill'}
      onValueChange={noAction}
      marks={[{ start: 5, end: 10, color: 'teal' }, { start: 11, end: 19 }]}
      minRows={2}
      maxRows={3}
      primary={{ label: 'Keep as is', run: noAction }}
      secondary={{ label: 'Sort', run: noAction }}
      label="Lines"
    />
  ),
  voice: (
    <Column gap="sm">
      <Cluster gap="sm">
        <Button variant="secondary" size="icon-sm" aria-label="Play"><Icon name="play" /></Button>
        <Waveform peaks={voiceWave} label="Recording" progress={0.4} size="sm" />
        <Text variant="caption">0:12 / 0:34</Text>
      </Cluster>
      <Text variant="note">Maya: I was charged twice for the renewal.</Text>
    </Column>
  ),
  'command-palette': (
    <Column gap="xs">
      <SearchField aria-label="Search commands" placeholder="Type a command" value="" onValueChange={noAction} />
      <ItemList aria-label="Matching commands" animated={false}>
        <ItemRow title="Open workspace" leading={<Icon name="folderOpen" />} end={<Kbd>↵</Kbd>} current />
        <ItemRow title="Move to…" leading={<Icon name="folder" />} end={<Icon name="chevronRight" />} plain />
        <ItemRow title="Documentation" leading={<Icon name="journal" />} end={<Icon name="external" />} plain />
      </ItemList>
    </Column>
  ),
  wizard: (
    <Column gap="sm">
      <Steps
        aria-label="Set up workspace"
        orientation="horizontal"
        steps={[{ label: 'Account' }, { label: 'Team' }, { label: 'Finish' }]}
        current={1}
      />
      <Heading size="small">Name your team</Heading>
      <Input aria-label="Team name" defaultValue="Studio North" />
      <Split>
        <Button size="xs" variant="ghost">Back</Button>
        <Button size="xs">Continue</Button>
      </Split>
    </Column>
  ),
  'auth-form': <AuthForm mode="link" animated={false} onSubmit={noAction} title="Sign in by email" headingLevel={3} />,
  'contact-form': <ContactForm animated={false} onSubmit={noAction} />,
  'swipe-deck': (
    <SwipeDeck
      label="Requests to review"
      items={['Design review', 'Test report', 'Release notes']}
      getKey={(item) => item}
      getLabel={(item) => item}
      leftLabel="Skip"
      rightLabel="Keep"
      animated={false}
      onSwipe={noAction}
    >
      {(item) => (
        <Column gap="xs">
          <Heading size="small">{item}</Heading>
          <Text variant="note">2 files to check</Text>
        </Column>
      )}
    </SwipeDeck>
  ),
  'swipe-pager': (
    <Column fill>
      <SwipePager
        aria-label="Field notes"
        items={['At the station', 'Through the city', 'By the river']}
        getKey={(item) => item}
        defaultIndex={1}
        animated={false}
        renderPage={(item, { index }) => (
          <Column gap="sm" pad="lg">
            <Text variant="caption">Field note {index + 1} of 3</Text>
            <Heading size="small">{item}</Heading>
          </Column>
        )}
      />
    </Column>
  ),
  'data-table': (
    <Table aria-label="Tickets by priority">
      <TableHeader>
        <TableRow>
          <TableHead>Ticket</TableHead>
          <TableHead aria-sort="descending">
            <Cluster wrap={false} gap="xs">Priority <Icon name="moveDown" /></Cluster>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow><TableCell>Save drafts</TableCell><TableCell><Badge variant="secondary">High</Badge></TableCell></TableRow>
        <TableRow><TableCell>Polish titles</TableCell><TableCell><Badge variant="outline">Normal</Badge></TableCell></TableRow>
      </TableBody>
    </Table>
  ),
  tree: <Tree aria-label="Files" nodes={tree} defaultExpanded={['release']} defaultSelected="changes" animated={false} />,
  'virtual-list': (
    <Column gap="xs">
      <Split>
        <Heading size="label">Event log</Heading>
        <Text variant="caption">10,000 rows</Text>
      </Split>
      <ItemList aria-label="Event log excerpt" animated={false}>
        <ItemRow plain title="7,114 · Session opened" meta="09:42" />
        <ItemRow plain title="7,115 · Draft saved" meta="09:43" />
        <ItemRow plain title="7,116 · Sync complete" meta="09:43" />
      </ItemList>
    </Column>
  ),
  'widget-grid': <WidgetGridExample preview />,
  reorder: (
    <ItemList aria-label="Task order" animated={false}>
      <ItemRow plain leading={<Icon name="all" />} title="Collect notes" meta="1" />
      <ItemRow plain leading={<Icon name="all" />} title="Review plan" meta="2" />
      <ItemRow plain leading={<Icon name="all" />} title="Publish draft" meta="3" />
    </ItemList>
  ),
  kanban: (
    <Board
      aria-label="Workshop launch board"
      columns={[
        { id: 'todo', title: 'To do', count: 2, items: ['Send invitations', 'Print workbooks'] },
        { id: 'working', title: 'In progress', count: 1, items: ['Draft the agenda'] },
      ]}
      getKey={(title) => title}
      renderItem={(title) => <BoardCard title={title} />}
      animated={false}
    />
  ),
  schedule: (
    <Column gap="xs">
      <ScheduleSpanBar title="Product planning offsite" detail="3 days" tone="accent" />
      <ScheduleEventItem title="Design critique" time="10:00" tone="spot" selected />
      <ScheduleEventItem title="API schema sync" time="11:30" tone="neutral" />
    </Column>
  ),
  graph: (
    <Column gap="sm">
      <Cluster gap="xs" justify="center">
        <Card pad="sm"><Text variant="strong">Collect</Text></Card>
        <Icon name="moveRight" />
        <Card pad="sm"><Text variant="strong">Check</Text></Card>
        <Icon name="moveRight" />
        <Card pad="sm"><Text variant="strong">Send</Text></Card>
      </Cluster>
      <Cluster justify="center"><Badge variant="secondary" tone="success">Run complete</Badge></Cluster>
    </Column>
  ),
  'statistical-charts': (
    <LineChart aria-label="Monthly revenue" xKey="month" height={116} showLegend={false}
      data={[{ month: 'Apr', recorded: 8, planned: 9 }, { month: 'May', recorded: 10, planned: 11 }, { month: 'Jun', recorded: 14, planned: 12 }]}
      series={[{ key: 'recorded', label: 'Recorded' }, { key: 'planned', label: 'Planned', dashed: true }]} />
  ),
  treemap: <Treemap aria-label="Storage by type" items={storage} height={96} showLegend={false} />,
  heatmap: (
    <Heatmap
      aria-label="Daily activity"
      data={activity}
      from="2026-04-05"
      to="2026-05-30"
      showTooltip={false}
      showWeekdays={false}
    />
  ),
  attachments: (
    <Column gap="xs">
      <Split>
        <Heading size="label">2 attachments</Heading>
        <AttachmentMarks attachments={[{ kind: 'file' }, { kind: 'link' }]} />
      </Split>
      <ItemList aria-label="Files and links" animated={false}>
        <ItemRow plain leading={<Icon name="file" />} title="Brief.pdf" meta="640 KB" />
        <ItemRow plain leading={<Icon name="link" />} title="Design notes" />
      </ItemList>
    </Column>
  ),
  'attachment-viewer': (
    <Column gap="xs">
      <Split>
        <Text variant="strong">Brief.pdf</Text>
        <Badge variant="outline">100%</Badge>
      </Split>
      <Separator decorative />
      <Column gap="xs">
        <Heading size="label">Project brief</Heading>
        <Text variant="caption">Scope, dates and next steps</Text>
      </Column>
      <ToolbarPager position={1} total={4} direction="horizontal" onPrevious={noAction} onNext={noAction} />
    </Column>
  ),
  lightbox: (
    <Column gap="xs">
      <Split>
        <Text variant="strong">Site photos</Text>
        <Icon name="close" />
      </Split>
      <Cluster justify="center"><Thumbnail kind="file" size="sheet" src={hill} label={null} /></Cluster>
      <ToolbarPager position={2} total={3} direction="horizontal" onPrevious={noAction} onNext={noAction} />
    </Column>
  ),
  'card-carousel': (
    <CardCarousel
      aria-label="Team events"
      items={['Design review', 'Studio lunch', 'Release recap']}
      getKey={(item) => item}
      getLabel={(item) => item}
      defaultIndex={1}
      animated={false}
      showControls={false}
    >
      {(item) => (
        <Column gap="xs" align="start">
          <Badge variant="secondary">Friday</Badge>
          <Heading size="small">{item}</Heading>
          <Text variant="note">12:30 · Studio North</Text>
        </Column>
      )}
    </CardCarousel>
  ),
  'rich-text': (
    <Column gap="sm">
      <Cluster gap="xs">
        <Button variant="ghost" size="icon-sm" aria-label="Bold" aria-pressed="true"><Icon name="bold" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Italic"><Icon name="italic" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Bullets"><Icon name="bulletList" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Link"><Icon name="link" /></Button>
      </Cluster>
      <Separator />
      <Heading size="small">Meeting notes</Heading>
      <Text variant="soft">Review the first draft on Friday.</Text>
    </Column>
  ),
  'rich-text-editor': (
    <Column gap="sm">
      <Cluster gap="xs">
        <Button variant="ghost" size="icon-sm" aria-label="Bold" aria-pressed="true"><Icon name="bold" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Table"><Icon name="layout" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Image"><Icon name="image" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Split editor"><Icon name="split" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Source code"><Icon name="code" /></Button>
      </Cluster>
      <Separator />
      <Heading size="small">Product brief</Heading>
      <Text variant="soft">WYSIWYG HTML &amp; Markdown with tables, figures, and live split view.</Text>
    </Column>
  ),
  dock: (
    <Column gap="sm">
      <ToggleGroup aria-label="Open documents" value="brief" onValueChange={noAction} animated={false}>
        <ToggleGroupItem value="brief">Brief</ToggleGroupItem>
        <ToggleGroupItem value="notes">Notes</ToggleGroupItem>
      </ToggleGroup>
      <Separator />
      <Split gap="sm">
        <Column gap="xs">
          <Heading size="label" icon={<Icon name="folder" />}>Files</Heading>
          <Text variant="caption">brief.md</Text>
        </Column>
        <Column gap="xs">
          <Text variant="strong">Project brief</Text>
          <Text variant="caption">Updated today</Text>
        </Column>
      </Split>
    </Column>
  ),
  terminal: (
    <Column gap="sm">
      <Heading size="label" icon={<Icon name="terminal" />}>Shell</Heading>
      <Text as="div" variant="caption" mono pre>{'$ npm run build\nBuilding production bundle…\n✓ Build complete'}</Text>
    </Column>
  ),
  code: (
    <Column gap="sm">
      <Heading size="label" icon={<Icon name="code" />}>format.ts</Heading>
      <Text as="div" variant="caption" mono pre>{'1  export function title(name) {\n2    return name.trim()\n3  }'}</Text>
    </Column>
  ),
  'code-box': (
    <Card pad="sm" gap="sm">
      <Split>
        <Heading size="label" icon={<Icon name="code" />}>theme.ts</Heading>
        <Badge>TS</Badge>
      </Split>
      <Text as="div" variant="caption" mono pre>{'1  const theme = colorPalette(...)\n2  + applyTheme(root, { theme })'}</Text>
    </Card>
  ),
  'mermaid-diagram': (
    <Cluster>
      <Badge>develop</Badge>
      <Icon name="arrowRight" />
      <Badge>main</Badge>
      <Icon name="arrowRight" />
      <Badge>release</Badge>
    </Cluster>
  ),
  'markdown-document': (
    <Column gap="sm">
      <Split>
        <Heading size="label" icon={<Icon name="file" />}>handbook.md</Heading>
        <Badge>2 of 6</Badge>
      </Split>
      <Text as="div" variant="caption">Every release starts from develop. Check that the branch is green.</Text>
    </Column>
  ),
} satisfies Record<string, ReactNode>
