// Compact visual examples for the assemblies in the showcase catalog.
import { LauncherExample } from '../launch-examples'
import { edits, fields, original, passages, template } from '../demos/document-data'
import { avatarSeed, GeneratedAvatar } from '../../src/avatar-picker'
import { Diagram } from '../../src/graph'
import { GenerativeSurface } from '../../src/generative'
import { FileChangesReview } from '../../src/code'
import { fileChanges } from '../demos/file-changes'
import {
  AgentTrail, AuthForm, Board, BoardCard, ContactForm, DecisionInbox, DocumentAssistant, ExtractionReview,
  LinesComposer, MatchReview, PromptTemplate, ResponseStream, RevisionReview, ScheduleEventItem, ScheduleSpanBar, SwipeDeck,
  RunTimeline,
  TraceWaterfall,
} from '../../src/assemblies'
import { AttachmentMarks, ChainOfThought, Inquiry, ItemGroup, ItemList, ItemRow, Message, RedactionPreview, SearchField, Steps } from '../../src/components'
import { WidgetGridExample } from '../widget-grid'
import type { ReactNode } from 'react'
import { ToolbarPager } from '../../src/layout'
import {
  Badge, Button, Card, Cluster, Column, Heading, Icon, Input, Kbd, Separator, Split, Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow, Text, ToggleGroup, ToggleGroupItem, Waveform,
} from '../../src/primitives'

const voiceWave = Array.from({ length: 60 }, (_, at) => (at % 20 > 15 ? 0 : Math.abs(Math.sin(at * 0.8)) * (0.4 + 0.6 * Math.abs(Math.sin(at * 0.17)))))

const noAction = () => {}

export const assemblyPreviews = {
  'file-changes-review': <FileChangesReview files={fileChanges.slice(0, 1)} />,
  'match-review': (
    <MatchReview
      title="Expense categories"
      variant="plain"
      animated={false}
      items={[
        { id: 'm1', label: 'Figma annual', meta: '€144', suggested: 'software', confidence: 0.94 },
        { id: 'm2', label: 'Trenitalia', meta: '€68', suggested: 'travel', confidence: 0.88 },
      ]}
      targets={[
        { value: 'software', label: 'Software' },
        { value: 'travel', label: 'Travel' },
      ]}
    />
  ),
  'prompt-template': <PromptTemplate template={template} defaults={{ Document: 'Estimate', Audience: 'editors' }} />,
  'avatar-picker': <div className="size-16"><GeneratedAvatar seed={avatarSeed('Robin Vale', 0)} label="Robin Vale" /></div>,
  'decision-inbox': (
    <DecisionInbox
      onOpen={() => {}}
      animated={false}
      decisions={[
        { id: 'p-1', title: 'Replace legacy hook?', tags: ['muro'], primary: 'Replace', secondary: 'Keep' },
        { id: 'p-2', title: 'Review shadowed copy', collapsed: true },
      ]}
    />
  ),
  'agent-trail': (
    <AgentTrail
      title="Harmonize plugins"
      animated={false}
      steps={[
        { id: 'p-1', title: 'Validate inputs', state: 'done', duration: 2400 },
        { id: 'p-2', title: 'Sync manifests', state: 'running', status: 'Writing' },
        { id: 'p-3', title: 'Save changes', state: 'pending', gate: true },
      ]}
    />
  ),
  'response-stream': (
    <ResponseStream
      agent={{ id: 'atlas', name: 'Atlas' }}
      text="Ship behind a flag for the team, then open to 10 % of new sign-ups."
      status="streaming"
      steer={[{ id: 'p-steer', kind: 'steer', text: 'Keep it shorter' }]}
      escToStop={false}
      animated={false}
      onStop={noAction}
    />
  ),
  'generative-ui': (
    <GenerativeSurface
      animated={false}
      code={'root = Column([m, basis])\nm = Metric("Net revenue", "€24,800", delta="+14%", direction="up")\nbasis = Popover("Revenue details", "Paid invoices minus refunds and processing fees.")'}
    />
  ),
  'document-assistant': <DocumentAssistant sources={passages.slice(0, 1)} defaultQuestion="budget" />,
  'revision-review': <RevisionReview original={original} edits={edits.slice(0, 1)} />,
  'extraction-review': <ExtractionReview fields={fields.slice(0, 1)} />,
  'redaction-review': <RedactionPreview text="Send a proof to dana@example.org" />,
  chat: (
    <Column gap="sm">
      <Message from="user">Draft the Q3 brief</Message>
      <Message from="assistant">
        <ChainOfThought
          seconds={2}
          animated={false}
          steps={[{ id: 'p1', label: 'Check Q3 targets' }, { id: 'p2', label: 'Ask for audience' }]}
        />
        <Inquiry question="Who is the primary audience?" placeholder="e.g. Executive team" onSubmit={noAction} animated={false} />
      </Message>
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
  'run-timeline': (
    <RunTimeline
      animated={false}
      title="Release"
      steps={[
        { id: 'p-build', name: 'Build', status: 'done', start: 0, end: 142_000 },
        { id: 'p-test', name: 'Test', status: 'running', start: 142_000 },
        { id: 'p-publish', name: 'Publish', status: 'pending' },
      ]}
      now={412_000}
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
  dictation: (
    <Column gap="sm">
      <Text variant="strong">…then buy the paint for the railing</Text>
      <ItemGroup title="Caught" count={2} variant="raised">
        <ItemList aria-label="Caught" animated={false}>
          <ItemRow plain title="Buy the paint for the railing" facts={[{ text: 'Home' }]} />
          <ItemRow plain title="Call the dentist" facts={[{ text: 'Tomorrow, 09:00' }]} />
        </ItemList>
      </ItemGroup>
    </Column>
  ),
  'action-launcher': <LauncherExample />,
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
  'widget-grid': <WidgetGridExample preview />,
  kanban: (
    <Board
      aria-label="Workshop launch board"
      columns={[
        { id: 'todo', title: 'To do', color: 'slate', count: 2, items: ['Send invitations', 'Print workbooks'] },
        { id: 'working', title: 'In progress', color: 'blue', count: 1, items: ['Draft the agenda'] },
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
  diagram: (
    <Diagram aria-label="Order class" type="class" nodes={[{ id: 'order', label: 'Order', members: ['+ id: UUID'], operations: ['+ submit()'] }]} edges={[]} />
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
  // As with AttachmentViewer, a miniature keeps the gallery free of document engines.
  'artcraft-document': (
    <Column gap="sm">
      <ToggleGroup aria-label="Document mode" value="agent" onValueChange={noAction}>
        <ToggleGroupItem value="preview">Preview</ToggleGroupItem>
        <ToggleGroupItem value="editor">Edit</ToggleGroupItem>
        <ToggleGroupItem value="agent">Live agent</ToggleGroupItem>
      </ToggleGroup>
      <Heading size="label">A weekend in Rome</Heading>
      <Text>Check-in opens on Friday at 16:00.</Text>
      <Separator decorative />
      <Split><Text variant="caption">1 replacement</Text><Button size="sm" variant="outline">Save a copy</Button></Split>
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
