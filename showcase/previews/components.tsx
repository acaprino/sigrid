// Small, static examples of the Components chapter for its catalogue grid.
import { MediaSample } from '../demos/media'
import { FIELD_NOTE } from '../demos/html-sample'
import { PAINT_CARDS } from '../demos/color-fan-data'
import { answer, drafts, fields, models, passages, personal, wording } from '../demos/document-data'
import { OverviewStrip } from '../../src/terminal'
import { ToolbarPager } from '../../src/layout'
import { Heatmap, LineChart, Treemap } from '../../src/chart'
import {
  ArticleHeader, AttachmentMarks, AvatarGroup, BarList, CardCarousel, CategoryBar, ChainOfThought, ChangeSummary, ChipsInput, CitedAnswer, ColorFan, ColorPicker,
  CopyButton, DateField, DateRangeField, DescriptionList, Disclosure, DocumentSearch, DurationField, EmojiPicker, Empty, ExtractionField, FileDrop,
  FilterBar, FormField, HtmlFileViewer, HubGrid, Inquiry, ItemList, ItemRow, MarkdownBlocks, Message, ModelSelector, Note, OnThisPage,
  OverflowList, PermissionRequest, RedactionPreview, ResponseBranches, SaveStatus, SearchField, SettingRow,
  SpeedDial, Steps, SwipePager, TextDiff, Toasts, TokenAlternatives, ToolCallCard, ToolCallGroup, Tracker, Tree,
} from '../../src/components'
import type { ReactNode } from 'react'
import { COLORS } from '../../src/index'
import { BODY_OUTLINES } from '../../src/components/body-figures/outlines'
import {
  Badge, Button, Card, Checkbox, Cluster, Column, Heading, Icon, Input, Split, Switch, Text, Thumbnail, Waveform,
} from '../../src/primitives'
import { ContactPreview, ProjectPicker } from '../interaction-examples'

const noop = () => {}

/** The outline the part itself falls back on, still and with no graphics context, lit up to 62%. The lit half takes the ink of the dark ground: an accent can be too dark for it, and only the part itself lightens one. */
const BodyFigureStill = () => {
  const { path } = BODY_OUTLINES['neutral-relaxed']
  return (
    <div className="flex w-52 items-end gap-3 rounded-lg bg-(--color-picture-ink-dark) p-3 text-(--color-picture-ink-light)">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-numeric text-2xl">62%</span>
        <span className="text-xs">of the way to 76 kg</span>
      </div>
      <svg viewBox="-210 -5 420 1015" className="h-32 shrink-0">
        <defs>
          <pattern id="body-still-slices" x="-500" width="1000" height="20" patternUnits="userSpaceOnUse"><rect width="1000" height="12" y="4" fill="white" /></pattern>
          <mask id="body-still" maskUnits="userSpaceOnUse" x="-500" y="-5" width="1000" height="1015"><rect x="-500" y="-5" width="1000" height="1015" fill="url(#body-still-slices)" /></mask>
          <clipPath id="body-still-level"><rect x="-500" y="380" width="1000" height="640" /></clipPath>
        </defs>
        <g mask="url(#body-still)">
          <path d={path} fill="currentColor" opacity="0.35" />
          <path d={path} fill="currentColor" clipPath="url(#body-still-level)" />
        </g>
      </svg>
    </div>
  )
}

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

export const componentPreviews = {
  'avatar-group': (
    <AvatarGroup
        label="Project members"
        max={3}
        items={[{ name: 'Grace Hopper' }, { name: 'Katherine Johnson' }, { name: 'Alan Turing' }, { name: 'Annie Easley' }]}
      />
  ),
  'attachment-marks': <AttachmentMarks attachments={[{ kind: 'link' }, { kind: 'file' }]} />,
  conversation: (
    <Column gap="sm">
      <Message from="assistant">Which draft should I send?</Message>
      <Input aria-label="Message" defaultValue="The latest one" />
    </Column>
  ),
  inquiry: (
    <Inquiry
      question="Who is this brief for?"
      placeholder="e.g. Product leadership"
      onSubmit={noop}
      animated={false}
    />
  ),
  'chain-of-thought': (
    <ChainOfThought
      defaultOpen
      seconds={3}
      animated={false}
      steps={[
        { id: 'c1', label: 'Scan open invoices', meta: '1.2 s', sources: ['paid: false'] },
        { id: 'c2', label: 'Draft reminder summary', meta: '1.8 s' },
      ]}
    />
  ),
  'audio-player': (
    <Cluster wrap={false}>
      <Button variant="secondary" size="icon-sm" aria-label="Play"><Icon name="play" /></Button>
      <Waveform peaks={[0.2, 0.6, 0.9, 0.6, 0.1, 0.4, 0.8, 0.4, 0.2, 0.6, 0.9, 0.4, 0.3]} label="Recording" progress={0.4} size="sm" />
      <Text variant="caption">0:12</Text>
    </Cluster>
  ),
  'overview-strip': <OverviewStrip count={60} extent={i => [0, 20 + i * 19 % 57]} viewport={{ start: 17, size: 12 }} onSeek={noop} className="h-28" />,
  'color-fan': (
    <div className="aspect-[7/6] w-40 overflow-hidden">
      <ColorFan aria-label="Paint samples" cards={PAINT_CARDS} animated={false} />
    </div>
  ),
  'color-picker': (
    <Column gap="sm">
      <Text variant="note">Brand colour</Text>
      <ColorPicker aria-label="Brand colour" size="sm" value={COLORS[9]} harmony="complementary" onValueChange={noop} animated={false} />
    </Column>
  ),
  'emoji-picker': (
    <Column gap="sm">
      <Text variant="note">Page mark (Emoji + Icons)</Text>
      <EmojiPicker aria-label="Page mark" mode="both" triggerSize="sm" value="rocket" onValueChange={noop} animated={false} />
    </Column>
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
  reorder: (
    <ItemList aria-label="Task order" animated={false}>
      <ItemRow plain leading={<Icon name="all" />} title="Collect notes" meta="1" />
      <ItemRow plain leading={<Icon name="all" />} title="Review plan" meta="2" />
      <ItemRow plain leading={<Icon name="all" />} title="Publish draft" meta="3" />
    </ItemList>
  ),
  'statistical-charts': (
    <LineChart aria-label="Monthly revenue" xKey="month" height={116} showLegend={false}
      data={[{ month: 'Apr', recorded: 8, planned: 9 }, { month: 'May', recorded: 10, planned: 11 }, { month: 'Jun', recorded: 14, planned: 12 }]}
      series={[{ key: 'recorded', label: 'Recorded' }, { key: 'planned', label: 'Planned', dashed: true }]} />
  ),
  'bar-list': (
    <BarList
      aria-label="Top routes"
      items={[
        { id: 'docs', label: '/docs/start', value: 480 },
        { id: 'api', label: '/docs/charts', value: 310 },
        { id: 'cli', label: '/docs/audit', value: 190 },
      ]}
    />
  ),
  'category-bar': (
    <CategoryBar
      aria-label="Latency zones"
      marker={{ value: 180, label: 'p95' }}
      segments={[
        { label: 'Fast', value: 150, hue: 'emerald' },
        { label: 'Fair', value: 200, hue: 'amber' },
        { label: 'Slow', value: 150, hue: 'coral' },
      ]}
    />
  ),
  tracker: (
    <Tracker
      aria-label="API uptime"
      title="API"
      summary="99.8%"
      showTooltip={false}
      data={[
        { label: 'Mon', status: 'ok' },
        { label: 'Tue', status: 'ok' },
        { label: 'Wed', status: 'ok' },
        { label: 'Thu', status: 'degraded' },
        { label: 'Fri', status: 'ok' },
        { label: 'Sat', status: 'ok' },
        { label: 'Sun', status: 'down' },
        { label: 'Mon 2', status: 'ok' },
      ]}
    />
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
  lightbox: (
    <Column gap="xs">
      <Split>
        <Text variant="strong">Site photos</Text>
        <Icon name="close" />
      </Split>
      <Cluster justify="center"><Thumbnail kind="file" size="sheet" src={hill} label={null} /></Cluster>
      <ToolbarPager position={2} total={3} direction="horizontal" onPrevious={noop} onNext={noop} />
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
  'code-box': (
    <Card pad="sm" gap="sm">
      <Split>
        <Heading size="label" icon={<Icon name="code" />}>theme.ts</Heading>
        <Badge>TS</Badge>
      </Split>
      <Text as="div" variant="caption" mono pre>{'1  const theme = colorPalette(...)\n2  + applyTheme(root, { theme })'}</Text>
    </Card>
  ),
  'body-progress': <BodyFigureStill />,
  'geo-map': (
    <Cluster>
      <Icon name="location" />
      <Text numeric variant="soft">45.46420, 9.19000</Text>
      <Badge>300 m</Badge>
    </Cluster>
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
  'media-grid': <MediaSample id="media-grid" preview />,
  'media-card': <MediaSample id="media-card" preview />,
  'media-shelf': <MediaSample id="media-shelf" preview />,
  'media-hero': <MediaSample id="media-hero" preview />,
  'media-stage': <MediaSample id="media-stage" preview />,
  'image-compare': <MediaSample id="image-compare" preview />,
  'flip-card': <MediaSample id="flip-card" preview />,
  'model-selector': <ModelSelector models={models} value={{ model: 'reader', effort: 'low' }} onValueChange={noop} />,
  'response-branches': <ResponseBranches branches={drafts} value="first" onValueChange={noop} onFeedback={noop} />,
  'token-alternatives': <TokenAlternatives pieces={wording} value={{}} onValueChange={noop} />,
  'cited-answer': <CitedAnswer sources={passages} parts={answer.slice(0, 1)} />,
  'document-search': <DocumentSearch text={passages[0]!.text} defaultQuery="budget" />,
  'text-diff': <TextDiff before="The first proof is due in May." after="The final proof is due in June." />,
  'extraction-field': <ExtractionField field={fields[0]!} value={{ value: '800', verified: true }} onValueChange={noop} />,
  'redaction-preview': <RedactionPreview text={personal} terms={['AT-042', 'Dana']} />,
  'save-status': <SaveStatus state="saved" />,
  'form-field': (
    <FormField label="Work email" help="We’ll send the invitation here.">
      <Input type="email" defaultValue="alex@example.com" />
    </FormField>
  ),
  pickers: (
    <Column gap="sm">
      <SearchField aria-label="Search projects" value="Research" onValueChange={noop} />
      <ItemList aria-label="Matching projects" animated={false}>
        <ItemRow title="Research notes" leading={<Icon name="file" />} plain />
      </ItemList>
    </Column>
  ),
  'adaptive-details': (
    <Column gap="sm">
      <ItemList aria-label="Scheduled reports" animated={false}>
        <ItemRow title="Weekly report" leading={<Icon name="file" />} plain
          actions={<CopyButton value="Weekly report" label="Copy report title" />} />
      </ItemList>
      <Disclosure label="Delivery" summary="studio@example.com" summaryWhen="closed">
        <Text>Every Monday at 09:00</Text>
      </Disclosure>
    </Column>
  ),
  'searchable-select': <ProjectPicker />,
  'filter-bar': (
    <FilterBar
      search={{ value: '', onChange: noop, placeholder: 'Filter…', label: 'Filter' }}
      appliedCount={2}
      onClearAll={noop}
    />
  ),
  'file-drop': (
    <FileDrop label="Drop a CSV, or choose one" hint="Up to 5 MB" onFiles={noop} />
  ),
  'hover-card': <ContactPreview />,
  date: (
    <Column gap="sm">
      <FormField label="Due date"><DateField value="2026-12-03" onChange={noop} /></FormField>
      <FormField label="Review window">
        <DateRangeField value={{ start: '2026-12-07', end: '2026-12-11' }} onChange={noop} />
      </FormField>
    </Column>
  ),
  fields: (
    <Column gap="sm">
      <FormField label="Labels">
        <ChipsInput id="catalog-preview-labels" value={['Design', 'Review']} onChange={noop} />
      </FormField>
      <DurationField value={{ hours: 1, minutes: 30 }} onChange={noop} />
    </Column>
  ),
  'speed-dial': (
    <SpeedDial
      label="New entry"
      animated={false}
      items={[
        { id: 'write', label: 'Write', icon: 'penTool', onSelect: noop },
        { id: 'voice', label: 'Voice', icon: 'mic', onSelect: noop },
      ]}
    />
  ),
  steps: (
    <Steps
      aria-label="Project setup"
      current={1}
      steps={[{ label: 'Name the project' }, { label: 'Invite teammates' }, { label: 'Review and finish' }]}
    />
  ),
  toasts: <Toasts inline animated={false} items={[{ id: 'preview-archived', text: 'Task archived', undo: { label: 'Undo', onClick: noop } }]} />,
  empty: (
    <Empty
      title="No saved searches"
      description="Save a search to find it here later."
      action={<Button variant="outline" size="sm">New search</Button>}
    />
  ),
  note: (
    <Note tone="success" title="Changes saved">
      Your teammates can see the new version.
    </Note>
  ),
  overlays: (
    <Card pad="sm" gap="sm">
      <Heading size="card" level={3}>Rename project</Heading>
      <Input aria-label="Project name" defaultValue="Research notes" />
      <Cluster justify="end">
        <Button size="sm" variant="ghost">Cancel</Button>
        <Button size="sm">Save</Button>
      </Cluster>
    </Card>
  ),
  confirm: (
    <Card pad="sm" gap="sm">
      <Heading size="card" level={3}>Delete this draft?</Heading>
      <Text variant="soft">Its contents will be removed permanently.</Text>
      <Cluster justify="end">
        <Button size="sm" variant="outline">Cancel</Button>
        <Button size="sm" variant="destructive">Delete draft</Button>
      </Cluster>
    </Card>
  ),
  'permission-request': (
    <PermissionRequest
      title="Allow access to project files?"
      target="Research workspace"
      onAllow={noop}
      onDeny={noop}
    />
  ),
  'change-summary': (
    <ChangeSummary
      title="Scan summary"
      period="Just now"
      animated={false}
      changes={[
        { label: 'Discovered installs', change: '14 copies (+3)', tone: 'good', direction: 'up' },
        { label: 'PATH conflicts', change: '2 shadowed', tone: 'warning' },
      ]}
    />
  ),
  'tool-call-card': (
    <ToolCallGroup animated={false}>
      <ToolCallCard name="read_file" summary="receipt.ts" status="success" duration={180} animated={false} />
      <ToolCallCard name="search_web" summary="3 matches" status="success" duration={640} animated={false} />
    </ToolCallGroup>
  ),
  'item-rows': (
    <ItemList aria-label="Tasks" animated={false}>
      <ItemRow title="Review draft" description="Research project" control={<Checkbox aria-label="Complete review" />} />
      <ItemRow title="Share notes" description="Research project" control={<Checkbox aria-label="Complete sharing" />} />
    </ItemList>
  ),
  'description-rows': (
    <Column gap="sm">
      <DescriptionList items={[{ name: 'Owner', value: 'Rae Chen' }, { name: 'Updated', value: 'Today' }]} />
      <SettingRow label="Daily digest" details={{ label: 'Delivery', summary: '09:00', children: 'In your local time zone.' }} control={<Switch aria-label="Daily digest" defaultChecked />} />
    </Column>
  ),
  'overflow-list': (
    <OverflowList className="h-5.5 gap-2">
      <Badge>Design</Badge>
      <Badge>Research</Badge>
      <Badge>Planning</Badge>
      <Badge>Internal</Badge>
      <Badge>Review</Badge>
    </OverflowList>
  ),
  'html-file-viewer': <HtmlFileViewer html={FIELD_NOTE} fileName="field-note.html" />,
  markdown: <MarkdownBlocks text={'## Release notes\n\n- Added **saved searches**.\n- Improved keyboard navigation.'} />,
  'hub-grid': (
    <HubGrid
      aria-label="Workspace"
      items={[
        { id: 'tasks', label: 'Tasks', icon: <Icon name="tasks" /> },
        { id: 'mail', label: 'Inbox', icon: <Icon name="mail" /> },
        { id: 'files', label: 'Files', icon: <Icon name="folder" /> },
      ]}
      onSelect={noop}
    />
  ),
  'on-this-page': (
    <OnThisPage
      currentId="preview-installation"
      items={[
        { id: 'preview-introduction', title: 'Introduction' },
        { id: 'preview-installation', title: 'Installation' },
        { id: 'preview-settings', title: 'Settings', level: 3 },
      ]}
    />
  ),
  // The tile centres what it holds: the header takes the tile's width, or its lines break at every word.
  article: <div className="w-full"><ArticleHeader headingLevel={2} kicker="Design" title="A page of reading" lead="Larger steps, a narrower measure, more air." /></div>,
} as const satisfies Record<string, ReactNode>
