// The motion pages of the showcase (owner, 2026-12-02): the navigations that move (tabs, the pages of a path, drawers,
// and where the sidebar and the inspector are shown) and the person's own choice of motion (`MotionChoice`), live. How
// each part moves is seen on the part's own page: the movements are the toolkit's, not a gallery of their own.
import * as React from 'react'
import { Button, Card, Cluster, Column, Count, Heading, Separator, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Tabs, TabsContent, TabsList, TabsTrigger, Text } from '../src/primitives'
import { MotionChoice, type KeptMotion, type MotionChoiceText } from '../src/assemblies'
import { useWords, type MovementName } from '../src/index'
import { NavPages, type NavPage } from '../src/layout'
import type { DemoId } from './catalog'
import { DemoSettingsSection, Row, Section, See } from './parts'

const MotionKitDemo = React.lazy(() => import('./motion-kit-demo'))

export const DEMO_MOVEMENTS: Partial<Record<DemoId, readonly MovementName[]>> = {
  button: ['press', 'colour', 'magnetic', 'button-expand', 'button-morph', 'pop-burst', 'icon-morph', 'pulse', 'reject', 'busy', 'hold'],
  'toggle-group': ['press', 'colour', 'tab-pill'],
  checkbox: ['colour', 'stamp', 'pop'],
  switch: ['colour', 'pop', 'switch-bounce'],
  tabs: ['tab-pill', 'tab-panel'],
  select: ['colour', 'popup', 'popup-items'],
  combobox: ['popup', 'colour'],
  'searchable-select': ['popup', 'popup-items', 'colour'],
  'color-picker': ['popup', 'detent'],
  'emoji-picker': ['popup'],
  radio: ['colour', 'press', 'pop'],
  'media-grid': ['reorder', 'media-expand', 'press', 'colour', 'chip'],
  'media-card': ['media-expand'],
  'media-stage': ['media-expand'],
  'media-shelf': ['media-expand'],
  'rotary-dial': ['press', 'detent'],
  'ruler-slider': ['colour', 'detent'],
  'wheel-picker': ['press', 'colour', 'detent'],
  'image-compare': ['detent'],
  rating: ['detent'],
  'flip-card': ['card-expand'],
  'motion-text': ['count-up'],
  'voice-orb': ['live'],
  'silk-stage': ['live'],
  'material-surface': ['live', 'loop'],
  'dot-matrix': ['live'],
  milestone: ['peak'],
  slider: ['colour', 'detent'],
  layout: ['rubber', 'detent'],
  menu: ['popup', 'popup-items', 'stamp'],
  popover: ['popup', 'tooltip'],
  sheet: ['drawer', 'screen-expand'],
  badge: ['live', 'count-up', 'cue'],
  composition: ['card-expand', 'spotlight', 'count-up', 'live'],
  attention: ['attention'],
  progress: ['progress', 'live'],
  table: ['row-exit', 'row-close'],
  'form-field': ['reject', 'note'],
  'number-field': ['press', 'detent'],
  'pin-input': ['reject', 'colour', 'stamp'],
  'slide-to-confirm': ['press', 'detent', 'rubber', 'reject', 'colour', 'stamp'],
  'speed-dial': ['speed-dial', 'icon-morph', 'press'],
  pickers: ['popup', 'reveal', 'pulse'],
  'adaptive-details': ['reveal', 'pulse'],
  swatches: ['colour', 'press', 'detent'],
  'color-fan': ['color-fan', 'press'],
  date: ['popup', 'press', 'note'],
  fields: ['chip', 'popup'],
  steps: ['progress', 'stamp', 'peak'],
  'save-status': ['note'],
  'code-box': ['reveal'],
  'file-changes-review': ['reveal', 'stamp', 'pop', 'press'],
  toasts: ['toast', 'row-close', 'rubber'],
  note: ['note'],
  overlays: ['dialog', 'drawer', 'screen-expand'],
  confirm: ['dialog', 'hold', 'busy'],
  'permission-request': ['note', 'stamp', 'busy'],
  conversation: ['row-enter', 'note', 'reveal', 'stamp', 'press', 'tooltip'],
  inquiry: ['note', 'stamp', 'busy', 'popup'],
  'chain-of-thought': ['reveal', 'progress', 'stamp'],
  'change-summary': ['row-enter'],
  'decision-inbox': ['reveal', 'row-exit', 'row-close', 'stamp'],
  'tool-call-card': ['reveal', 'press'],
  'agent-trail': ['reveal', 'progress', 'stamp'],
  'model-selector': ['press', 'colour', 'stamp', 'reveal'],
  'prompt-template': ['press'],
  'response-branches': ['press', 'tooltip'],
  'token-alternatives': ['popup', 'press'],
  'cited-answer': ['popup', 'reveal'],
  'document-search': ['press'],
  'extraction-field': ['popup', 'stamp'],
  'redaction-preview': ['press'],
  'document-assistant': ['popup', 'reveal', 'stamp'],
  'revision-review': ['press'],
  'extraction-review': ['popup', 'stamp'],
  'redaction-review': ['stamp', 'press'],
  'response-stream': ['note', 'chip', 'live', 'row-exit'],
  'generative-ui': ['dialog', 'press', 'popup', 'busy'],
  'item-rows': ['reveal', 'hover-follow', 'row-enter', 'row-exit', 'row-close', 'row-restore', 'rubber', 'detent'],
  'overflow-list': ['chip'],
  'hub-grid': ['press', 'colour'],
  chat: ['row-enter', 'note', 'reveal', 'chip', 'stamp', 'progress', 'busy'],
  'agent-steering': ['note-transfer', 'note', 'progress', 'stamp', 'peak'],
  'agent-handoff': ['reveal', 'card-land', 'press'],
  'trace-waterfall': ['progress', 'dialog', 'reveal'],
  'run-timeline': ['dialog'],
  dictation: ['word-handoff', 'note', 'row-enter', 'row-exit', 'row-close', 'live', 'attention', 'press'],
  voice: ['live', 'press'],
  'action-keys': ['popup', 'popup-items'],
  'action-launcher': ['tab-pill', 'palette', 'nav-page', 'popup'],
  'command-palette': ['palette', 'nav-page'],
  wizard: ['nav-page', 'reveal', 'progress', 'busy'],
  'auth-form': ['press', 'popup', 'reject', 'busy'],
  'swipe-deck': ['deck', 'rubber', 'detent'],
  'swipe-pager': ['nav-page', 'swipe-page'],
  'data-table': ['table-sort', 'row-exit', 'row-close', 'stamp', 'press', 'colour'],
  tree: ['reveal', 'hover-follow'],
  reorder: ['reorder'],
  diagram: ['graph'],
  graph: ['graph'],
  attachments: ['row-enter', 'row-exit', 'row-close'],
  'attachment-viewer': ['drawer', 'result-arrival'],
  lightbox: ['dialog', 'media-expand'],
  'card-carousel': ['swipe-page', 'rubber', 'detent'],
  'rich-text': ['press', 'popup', 'tooltip'],
  'rich-text-editor': ['press', 'popup', 'tooltip', 'dialog'],
  dock: ['tooltip', 'reorder', 'colour'],
  toolbar: ['press', 'tooltip'],
  'composition-panes': ['nav-page', 'drawer'],
  sidebar: ['sidebar', 'reveal'],
  'sidebar-controls': ['reveal', 'drawer', 'tooltip'],
  rail: ['press', 'tooltip'],
  drawer: ['drawer', 'reveal', 'icon-morph'],
  'nav-list': ['reveal', 'live', 'cue'],
  'nav-dock': ['tab-pill'],
  'nav-strip': ['tab-pill'],
  'toolbar-tabs': ['tab-pill', 'press'],
  'bottom-tabs': ['press', 'colour'],
  'page-head': ['press', 'colour', 'pop'],
  'document-tabs': ['tab-pill', 'tab-panel', 'row-close'],
  'nav-pages': ['nav-page', 'swipe-page', 'screen-expand'],
  'pill-bar': ['tab-pill', 'press', 'live'],
  'sheet-pile': ['sheet-pile', 'press', 'detent'],
  'toolbar-pager': ['press', 'live'],
}

export function DemoMotionSettings({ demo, kept, onChange }: { demo: DemoId; kept: KeptMotion; onChange: (next: Partial<KeptMotion>) => void }) {
  // The toolkit's words, in the language of the page, with the heading of an example's own settings.
  const words = useWords().motionChoice
  const text = React.useMemo<MotionChoiceText>(() => ({
    ...words,
    label: 'Motion for this example',
    hint: 'Try the example with these settings. Your choices apply across the showcase.',
    sharedLabel: 'Presets, curve and pace',
  }), [words])
  return (
    <DemoSettingsSection title="Motion" icon="animations">
      <MotionChoice value={kept} onChange={onChange} text={text} movements={DEMO_MOVEMENTS[demo] ?? []} />
    </DemoSettingsSection>
  )
}

// --- Navigation. ---

function TabsDemo({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('inbox')
  return (
    <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-80 max-w-full">
      <TabsList aria-label="Mailboxes">
        <TabsTrigger value="inbox">Inbox</TabsTrigger>
        <TabsTrigger value="sent">Sent</TabsTrigger>
        <TabsTrigger value="archive">Archive</TabsTrigger>
      </TabsList>
      {(['inbox', 'sent', 'archive'] as const).map((name) => (
        <TabsContent key={name} value={name}>
          <p className="text-sm text-ink-soft">The {name} panel comes from the side of the tab pressed.</p>
        </TabsContent>
      ))}
    </Tabs>
  )
}

function PagesDemo() {
  const [stack, setStack] = React.useState<readonly NavPage[]>([{ id: 'settings', title: 'Settings' }])
  const deeper = (page: NavPage) => setStack((now) => [...now, page])
  return (
    <div className="h-56 w-full max-w-sm overflow-hidden rounded-lg border border-line bg-paper">
      {/* Drawn inside a page that has its own h1 and a «Live preview» h2: its title follows them in the outline. */}
      <NavPages headingLevel={3} pages={stack} onBack={(to) => setStack((now) => now.slice(0, now.findIndex((page) => page.id === to.id) + 1))}>
        {stack.length === 1 ? (
          <Button variant="outline" onClick={() => deeper({ id: 'account', title: 'Account' })}>
            Account
          </Button>
        ) : stack.length === 2 ? (
          <Button variant="outline" onClick={() => deeper({ id: 'password', title: 'Password' })}>
            Password
          </Button>
        ) : (
          <p className="text-sm text-ink-soft">The way back leaves to the start, the way forward came from the end.</p>
        )}
      </NavPages>
    </div>
  )
}

function DrawerDemo({ animated }: { animated: boolean }) {
  // The side stays what it was while the drawer leaves: changing it on the way out would send it to another edge.
  const [side, setSide] = React.useState<'left' | 'right' | 'bottom'>('left')
  const [open, setOpen] = React.useState(false)
  return (
    <>
      {(['left', 'right', 'bottom'] as const).map((name) => (
        <Button
          key={name}
          variant="outline"
          onClick={() => {
            setSide(name)
            setOpen(true)
          }}
        >
          A drawer from the {name}
        </Button>
      ))}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={side} animated={animated}>
          <SheetHeader>
            <SheetTitle>A drawer</SheetTitle>
            <SheetDescription>It follows the same edge as you open and close it.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** The navigations that move: tabs, the pages of a path, drawers, and where the sidebar and the inspector are shown. */
export function MotionNavigation({ animated }: { animated: boolean }) {
  return (
    <Section
      id="motion-navigation"
      title="Moving around"
      note="Each navigation keeps one direction: forward and a tab to the right come from the end, back and a tab to the left from the start (and the reverse where the page is written from the right). The panel of a tab is still by default, since it is changed from the keyboard many times a day: turn it on in Motion settings, under each movement."
    >
      <Row label="tabs">
        <TabsDemo animated={animated} />
      </Row>
      <Row label="pages of a path">
        <PagesDemo />
        <See view="layouts" id="composition-panes">List to detail at narrow widths</See>
      </Row>
      <Row label="full-screen navigation">
        <See view="layouts" id="fullscreen-menu">Try all six entrances with Screen expansion</See>
      </Row>
      <Row label="drawers">
        <DrawerDemo animated={animated} />
      </Row>
      <Row label="sidebar and inspector">
        <span className="text-sm text-ink-soft">
          The sidebar and its groups are in <See view="components" id="motion-open">What opens in place</See>. The inspector opens and shuts with Details in the bar of the <See view="layouts" id="theme-shell">FrameShell</See> sample.
        </span>
      </Row>
    </Section>
  )
}

// --- The person's own choice. ---

/** What a person can change, as `MotionChoice` draws it for an app: a switch, three presets, the curve, the pace and each movement. */
export function MotionSettingsSection({ kept, onChange }: { kept: KeptMotion; onChange: (next: Partial<KeptMotion>) => void }) {
  const [count, setCount] = React.useState(128)
  return (
    <Section
      id="motion-settings"
      title="Motion settings"
      unframed
      note="Change the preset or turn individual movements on and off. The examples use the same settings across the showcase. Your system's reduced-motion preference takes priority."
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card pad="lg" gap="md">
          <MotionChoice value={kept} onChange={onChange} />
        </Card>
        <Card pad="lg" gap="lg" spotlight animated={kept.enabled}>
          <Column gap="xs">
            <Heading level={2} size="card">Test your settings live</Heading>
            <Text variant="muted">Switch from List to Board, then try the same change with another preset.</Text>
          </Column>
          <Row label="File views this week">
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" disabled={count === 0} onAction={() => setCount((value) => Math.max(0, value - 9))}>−9</Button>
              <Heading level={3} size="section"><Count figure rolling value={count} showZero label={(n) => (n === 1 ? 'view' : 'views')} reserve animated={kept.enabled} /></Heading>
              <Button variant="outline" size="sm" onAction={() => setCount((value) => value + 13)}>+13</Button>
            </Cluster>
          </Row>
          <React.Suspense fallback={<Text variant="note">Loading motion primitives…</Text>}>
            <MotionKitDemo enabled={kept.enabled} count={count} />
          </React.Suspense>
          <Separator decorative />
          <Row label="Try the components">
            <See view="foundations" id="motion-surfaces">Opening and closing</See>
            <See view="foundations" id="motion-choices">Archive and Undo</See>
            <See view="components" id="color-fan">Colour fan</See>
            <See view="components" id="lightbox">Image expansion</See>
          </Row>
        </Card>
      </div>
    </Section>
  )
}
