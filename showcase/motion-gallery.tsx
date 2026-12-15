// The motion pages of the showcase (owner, 2026-12-02): the navigations that move (tabs, the pages of a path, drawers,
// and where the sidebar and the inspector are shown) and the person's own choice of motion (`MotionChoice`), live. How
// each part moves is seen on the part's own page: the movements are the toolkit's, not a gallery of their own.
import * as React from 'react'
import { Button, Card, Cluster, Column, Count, Heading, Icon, MotionText, Separator, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import {
  BorderTrail,
  GlowEffect,
  MorphingPopover,
  MorphingPopoverContent,
  MorphingPopoverTrigger,
  MotionDock,
  MotionDockIcon,
  MotionDockItem,
  MotionDockLabel,
  SlidingNumber,
  Spotlight,
  TextLoop,
  TextScramble,
  TextShimmer,
  Tilt,
  ToolbarDynamic,
} from '../src/motion'
import { MotionChoice, type KeptMotion, type MotionChoiceText } from '../src/assemblies'
import { useWords, type MovementName } from '../src/index'
import { NavPages, type NavPage } from '../src/layout'
import type { DemoId } from './catalog'
import { DemoSettingsSection, Row, Section, See } from './parts'

export const DEMO_MOVEMENTS: Partial<Record<DemoId, readonly MovementName[]>> = {
  button: ['press', 'colour', 'magnetic', 'button-expand', 'button-morph', 'pop-burst', 'icon-morph', 'pulse', 'reject', 'busy', 'hold'],
  'toggle-group': ['press', 'colour', 'tab-pill'],
  checkbox: ['colour', 'stamp', 'pop'],
  switch: ['colour', 'pop', 'switch-bounce'],
  tabs: ['tab-pill', 'tab-panel'],
  select: ['colour', 'popup'],
  radio: ['colour', 'stamp'],
  'media-grid': ['reorder', 'media-expand'],
  'media-card': ['media-expand'],
  'media-stage': ['media-expand'],
  'media-shelf': ['media-expand'],
  'rotary-dial': ['detent'],
  'ruler-slider': ['detent'],
  'wheel-picker': ['detent'],
  'image-compare': ['detent'],
  rating: ['detent'],
  'flip-card': ['card-expand'],
  'motion-text': ['count-up'],
  'voice-orb': ['live'],
  'material-surface': ['live'],
  'dot-matrix': ['live'],
  milestone: ['peak'],
  slider: ['colour', 'detent', 'live'],
  menu: ['popup', 'stamp'],
  popover: ['popup', 'tooltip'],
  sheet: ['drawer', 'screen-expand'],
  badge: ['live', 'count-up', 'cue'],
  composition: ['card-expand', 'spotlight', 'count-up'],
  attention: ['attention'],
  progress: ['progress', 'live'],
  table: ['row-exit', 'row-close'],
  'form-field': ['reject', 'note'],
  'pin-input': ['reject', 'colour', 'stamp'],
  'slide-to-confirm': ['press', 'detent', 'rubber', 'reject', 'colour', 'stamp'],
  'speed-dial': ['speed-dial', 'icon-morph', 'press'],
  pickers: ['popup', 'reveal', 'pulse'],
  swatches: ['colour', 'press'],
  date: ['popup', 'press'],
  fields: ['chip', 'popup'],
  steps: ['progress', 'stamp', 'peak'],
  toasts: ['toast', 'row-close', 'rubber'],
  note: ['note'],
  overlays: ['dialog', 'drawer', 'screen-expand'],
  confirm: ['dialog', 'hold', 'busy'],
  'permission-request': ['note', 'stamp', 'busy'],
  'change-summary': ['row-enter'],
  'decision-inbox': ['row-exit', 'row-close', 'stamp'],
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
  'item-rows': ['hover-follow', 'row-enter', 'row-exit', 'row-close', 'row-restore', 'rubber', 'detent'],
  'overflow-list': ['chip'],
  'hub-grid': ['press', 'colour'],
  chat: ['note', 'reveal', 'busy'],
  'agent-steering': ['note-transfer', 'note', 'progress', 'stamp', 'peak'],
  'agent-handoff': ['reveal', 'card-land', 'press'],
  'trace-waterfall': ['progress', 'dialog', 'reveal'],
  voice: ['live', 'press'],
  'command-palette': ['palette', 'nav-page'],
  wizard: ['nav-page', 'reveal', 'progress', 'busy'],
  'auth-form': ['press', 'popup', 'reject', 'busy'],
  'swipe-deck': ['deck', 'rubber', 'detent'],
  'swipe-pager': ['nav-page', 'swipe-page'],
  'data-table': ['table-sort', 'row-exit', 'row-close'],
  tree: ['reveal', 'hover-follow'],
  reorder: ['reorder'],
  graph: ['graph'],
  attachments: ['row-enter', 'row-exit', 'row-close'],
  'attachment-viewer': ['drawer', 'result-arrival'],
  lightbox: ['dialog', 'media-expand'],
  'card-carousel': ['swipe-page', 'rubber', 'detent'],
  'rich-text': ['press', 'popup', 'tooltip'],
  'rich-text-editor': ['press', 'popup', 'tooltip', 'dialog'],
  dock: ['tooltip'],
  toolbar: ['press', 'tooltip'],
  'composition-panes': ['nav-page'],
  sidebar: ['sidebar', 'reveal', 'tab-pill'],
  'sidebar-controls': ['reveal', 'drawer', 'tooltip'],
  rail: ['press', 'tooltip'],
  drawer: ['drawer', 'reveal', 'icon-morph'],
  'nav-list': ['tab-pill', 'live', 'cue'],
  'toolbar-tabs': ['tab-pill', 'press'],
  'bottom-tabs': ['press', 'colour'],
  'page-head': ['press', 'colour'],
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
  const [view, setView] = React.useState('list')
  const [flag, setFlag] = React.useState(true)
  const [phase, setPhase] = React.useState<'Continue' | 'Confirm'>('Continue')
  const [scrambleTick, setScrambleTick] = React.useState(0)
  const [toolbarOpen, setToolbarOpen] = React.useState(false)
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
            <Text variant="muted">Change the preset, bounce or pace in the motion settings, then interact below to feel the difference.</Text>
          </Column>
          <Row label="Sliding digits & text morph">
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" disabled={count === 0} onClick={() => setCount((value) => Math.max(0, value - 9))}>−9</Button>
              <Heading level={3} size="section"><Count figure rolling value={count} showZero label={(n) => (n === 1 ? 'item' : 'items')} reserve animated={kept.enabled} /></Heading>
              <Button variant="outline" size="sm" onClick={() => setCount((value) => value + 13)}>+13</Button>
              <Button variant="outline" size="sm" magnetic animated={kept.enabled} onClick={() => setPhase((p) => (p === 'Continue' ? 'Confirm' : 'Continue'))}>
                <MotionText by="morph" animated={kept.enabled}>{phase}</MotionText>
              </Button>
            </Cluster>
          </Row>
          <Row label="Spring pill & switch">
            <ToggleGroup aria-label="Sample view" value={view} onValueChange={(v) => v && setView(v)} animated={kept.enabled}>
              <ToggleGroupItem value="list">List</ToggleGroupItem>
              <ToggleGroupItem value="board">Board</ToggleGroupItem>
              <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
            </ToggleGroup>
            <Switch checked={flag} onCheckedChange={setFlag} animated={kept.enabled}>Calm feedback</Switch>
          </Row>
          <Separator decorative />
          <Row label="@acaprino/sigrid/motion kit">
            <Column gap="md">
              <Cluster gap="md" wrap align="center">
                <TextShimmer animated={kept.enabled} className="text-sm font-medium">Generating summary…</TextShimmer>
                <TextLoop animated={kept.enabled} className="text-sm font-medium text-ink">
                  <span>All 33 primitives</span>
                  <span>Zero extra deps</span>
                  <span>Sigrid tokens</span>
                </TextLoop>
                <Button size="sm" variant="outline" onClick={() => setScrambleTick((n) => n + 1)}>
                  <TextScramble key={scrambleTick} as="span" animated={kept.enabled}>Decode label</TextScramble>
                </Button>
              </Cluster>
              <Cluster gap="md" wrap align="center">
                <Tilt animated={kept.enabled}>
                  <div className="relative overflow-hidden rounded-lg border border-line bg-paper p-3">
                    <Spotlight animated={kept.enabled} size={140} />
                    <BorderTrail animated={kept.enabled} size={44} />
                    <Column gap="xs">
                      <Text variant="strong">Tilt + Spotlight + BorderTrail</Text>
                      <Text variant="note">
                        <SlidingNumber value={count} animated={kept.enabled} /> live units
                      </Text>
                    </Column>
                  </div>
                </Tilt>
                <div className="relative rounded-lg p-px">
                  <GlowEffect animated={kept.enabled} mode="breathe" blur="soft" />
                  <div className="relative rounded-lg bg-paper px-3 py-2 text-xs font-medium text-ink">Token GlowEffect</div>
                </div>
                <MorphingPopover animated={kept.enabled}>
                  <MorphingPopoverTrigger>MorphingPopover</MorphingPopoverTrigger>
                  <MorphingPopoverContent className="w-48">
                    <Text variant="note">Shared-layout morph governed by Sigrid settings.</Text>
                  </MorphingPopoverContent>
                </MorphingPopover>
                <ToolbarDynamic
                  animated={kept.enabled}
                  open={toolbarOpen}
                  onOpenChange={setToolbarOpen}
                  collapsed={
                    <Cluster gap="xs">
                      <Button size="icon-sm" variant="ghost" aria-label="Open search" onClick={() => setToolbarOpen(true)}>
                        <Icon name="search" className="size-4" />
                      </Button>
                    </Cluster>
                  }
                  expanded={
                    <Cluster gap="xs">
                      <Button size="icon-sm" variant="ghost" aria-label="Close search" onClick={() => setToolbarOpen(false)}>
                        <Icon name="back" className="size-4" />
                      </Button>
                      <Text variant="note">Dynamic width toolbar</Text>
                    </Cluster>
                  }
                />
              </Cluster>
              <MotionDock animated={kept.enabled} aria-label="Sample dock" panelHeight={52} magnification={60}>
                {([['home', 'Home'], ['search', 'Search'], ['folder', 'Files'], ['settings', 'Settings']] as const).map(([icon, label]) => (
                  <MotionDockItem key={icon} aria-label={label}>
                    <MotionDockLabel>{label}</MotionDockLabel>
                    <MotionDockIcon><Icon name={icon} className="size-4" /></MotionDockIcon>
                  </MotionDockItem>
                ))}
              </MotionDock>
            </Column>
          </Row>
          <Separator decorative />
          <Row label="Try the components">
            <See view="foundations" id="motion-surfaces">Opening and closing</See>
            <See view="foundations" id="motion-choices">Archive and Undo</See>
            <See view="components" id="lightbox">Image expansion</See>
          </Row>
        </Card>
      </div>
    </Section>
  )
}
