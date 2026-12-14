// Small, static examples of the Components chapter for its catalogue grid.
import { MediaSample } from '../demos/media'
import { answer, drafts, fields, models, passages, personal, template, wording } from '../demos/document-data'
import { CitedAnswer, DocumentSearch, ExtractionField, ModelSelector, PromptTemplate, RedactionPreview, ResponseBranches, TextDiff, TokenAlternatives } from '../../src/components'
import { GeneratedAvatar, avatarSeed } from '../../src/avatar-picker'
import type { ReactNode } from 'react'
import { COLORS } from '../../src/index'
import {
  AgentTrail, SaveStatus, ArticleHeader, ChangeSummary, ChipsInput, DateField, DateRangeField, DecisionInbox, DescriptionList, DurationField, Empty,
  FileDrop, FilterBar, FormField, HubGrid, ItemList, ItemRow, MarkdownBlocks, Note, OnThisPage,
  OverflowList, PermissionRequest, PinInput, ResponseStream, SearchField, SettingRow, SlideToConfirm, SpeedDial, Steps, Swatches, Toasts, ToolCallCard, ToolCallGroup,
} from '../../src/components'
import { Badge, Button, Card, Checkbox, Cluster, Column, Heading, Icon, Input, Skeleton, Switch, Text } from '../../src/primitives'
import { ContactPreview, ProjectPicker } from '../interaction-examples'

const noop = () => {}

const swatchColors = COLORS.slice(0, 5)

export const componentPreviews = {
  'media-grid': <MediaSample id="media-grid" preview />,
  'media-card': <MediaSample id="media-card" preview />,
  'media-shelf': <MediaSample id="media-shelf" preview />,
  'media-stage': <MediaSample id="media-stage" preview />,
  'image-compare': <MediaSample id="image-compare" preview />,
  'rotary-dial': <MediaSample id="rotary-dial" preview />,
  'ruler-slider': <MediaSample id="ruler-slider" preview />,
  'wheel-picker': <MediaSample id="wheel-picker" preview />,
  'rating': <MediaSample id="rating" preview />,
  'flip-card': <MediaSample id="flip-card" preview />,
  'motion-text': <MediaSample id="motion-text" preview />,
  'dot-matrix': <MediaSample id="dot-matrix" preview />,
  'milestone': <MediaSample id="milestone" preview />,
  'material-surface': <MediaSample id="material-surface" preview />,
  'voice-orb': <MediaSample id="voice-orb" preview />,
  'model-selector': <ModelSelector models={models} value={{ model: 'reader', effort: 'low' }} onValueChange={noop} />,
  'prompt-template': <PromptTemplate template={template} defaults={{ Document: 'Estimate', Audience: 'editors' }} />,
  'response-branches': <ResponseBranches branches={drafts} value="first" onValueChange={noop} onFeedback={noop} />,
  'token-alternatives': <TokenAlternatives pieces={wording} value={{}} onValueChange={noop} />,
  'cited-answer': <CitedAnswer sources={passages} parts={answer.slice(0, 1)} />,
  'document-search': <DocumentSearch text={passages[0]!.text} defaultQuery="budget" />,
  'text-diff': <TextDiff before="The first proof is due in May." after="The final proof is due in June." />,
  'extraction-field': <ExtractionField field={fields[0]!} value={{ value: '800', verified: true }} onValueChange={noop} />,
  'redaction-preview': <RedactionPreview text={personal} terms={['AT-042', 'Dana']} />,
  'avatar-picker': <div className="size-16"><GeneratedAvatar seed={avatarSeed('Robin Vale', 0)} label="Robin Vale" /></div>,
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
  swatches: <Swatches label="Project colour" colors={swatchColors} value={swatchColors[0]!} onChange={noop} />,
  'pin-input': <PinInput label="Code" length={4} value="49" animated={false} onValueChange={noop} />,
  'slide-to-confirm': <div className="w-full"><SlideToConfirm label="Slide to confirm" animated={false} onConfirm={noop} /></div>,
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
  'decision-inbox': (
    <DecisionInbox
      animated={false}
      decisions={[
        { id: 'p-1', title: 'Replace legacy hook?', tags: ['muro'], primary: 'Replace', secondary: 'Keep' },
        { id: 'p-2', title: 'Remove shadowed copy', primary: 'Remove', secondary: 'Skip', collapsed: true },
      ]}
    />
  ),
  'tool-call-card': (
    <ToolCallGroup animated={false}>
      <ToolCallCard name="read_file" summary="receipt.ts" status="success" duration={180} animated={false} />
      <ToolCallCard name="search_web" summary="3 matches" status="success" duration={640} animated={false} />
    </ToolCallGroup>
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
      onStop={noop}
    />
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
      <SettingRow label="Daily digest" control={<Switch aria-label="Daily digest" defaultChecked />} />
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
  'frame-surface': (
    <Card pad="sm" gap="sm">
      <Heading size="card" level={3} icon={<Icon name="device" />}>Remote view</Heading>
      <Column gap="xs">
        <Skeleton width="70%" />
        <Skeleton width="95%" />
        <Skeleton width="90%" />
      </Column>
    </Card>
  ),
} as const satisfies Record<string, ReactNode>
