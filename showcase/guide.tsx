// The three guide views of the showcase: design principles, guidelines and layouts. They say
// in words what DESIGN.md (the rules, R1 to R15), the README, docs/patterns.md and docs/mobile.md (each view's «On a
// phone») say, and show each point with the
// toolkit's own parts, so they follow the theme chosen in Look. Figures that live in code (densities, corner radii, the
// frame's steps) are read from the exports, never copied: a copy would fall behind. The wording of the rules and the
// recommendations follows those three files; when one changes, change it here too.
//
// The guide pages use the «sidebar and page» pattern in Layouts: one column of text no wider than 65
// characters on a narrow window and the width the page gives on a wide one (`max-w-5xl`), with the examples allowed to be wider.
import * as React from 'react'
import { COLORS, DEFAULT_SHAPE, DENSITIES, COARSE, MOTION_PRESETS, MOTION_TIMES, MOTION_TIMING, NARROW, SHORT, SHAPE_RADII, THEME_SHAPES, TOUCH_TARGET, cn, densityVariables, densityWith } from '../src/index'
import { Button, Card, Checkbox, Cluster, Column, Count, Dot, Icon, Input, Kbd, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { Disclosure } from '../src/components'
import { APP_SHELL_STEPS, NavItem, NavList, Toolbar, ToolbarButton } from '../src/layout'
import { demoCount, type ViewTarget } from './catalog'
import { Code, Go, Page, Section, See } from './parts'
import { StepStage, type StepMeta } from './step-stage'

/* ———— Small parts ———— */

/** A list of short sentences with no marker: the divider between them is the structure. */
function Lines({ items }: { items: readonly React.ReactNode[] }) {
  return (
    <ul role="list" className="flex max-w-prose flex-col">
      {items.map((item, i) => (
        <li key={i} className="border-t border-line py-2 text-sm text-ink-soft first:border-t-0">
          {item}
        </li>
      ))}
    </ul>
  )
}

/* ———— Philosophy ———— */

/** What the accent is for, as R2 lists it. */
const ACCENT_USES: readonly (readonly [string, string])[] = [
  ['Act here', 'The primary action of a region and buttons that add.'],
  ['This is on', 'A checked box, a radio, a switch, a slider.'],
  ['You are here', 'The chosen row, with its short bar, and the icons of the main views.'],
  ['Right now', 'Progress uses the accent. Today and unread use the spot.'],
  ['The keyboard is here', 'The focus ring, on every control.'],
]

/** A small to-do screen: the accent shows up in a few places only, and all the rest is neutral. */
function AccentDemo() {
  const [place, setPlace] = React.useState('today')
  const places = [
    { id: 'today', icon: 'now', label: 'Today', count: 3 },
    { id: 'upcoming', icon: 'date', label: 'Upcoming', count: 8 },
    { id: 'all', icon: 'all', label: 'All', count: 24 },
  ] as const
  return (
    <div className="@container">
      <Card data-sample="accent" pad="lg" gap="md">
        <div className="grid gap-4 @md:grid-cols-[13rem_minmax(0,1fr)]">
          <NavList aria-label="Sample views">
            {places.map((p) => (
              <NavItem key={p.id} current={place === p.id} onClick={() => setPlace(p.id)} icon={<Icon name={p.icon} />} end={<Count value={p.count} label={(n) => (n === 1 ? 'item' : 'items')} reserve />}>
                {p.label}
              </NavItem>
            ))}
          </NavList>
          <div className="flex min-w-0 flex-col gap-3">
            <p className="text-base font-semibold text-ink">Today</p>
            <ul role="list" className="flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-3">
                <Checkbox aria-label="Pay the waste tax" defaultChecked />
                <span className="min-w-0 flex-1 truncate text-ink">Pay the waste tax</span>
                <span className="text-spot-ink">Today</span>
              </li>
              <li className="flex items-center gap-3">
                <Checkbox aria-label="Call the plumber" />
                <span className="min-w-0 flex-1 truncate text-ink">Call the plumber</span>
                <span className="text-ink-mute">Tomorrow</span>
              </li>
              <li className="flex items-center gap-3">
                <Checkbox aria-label="Renew the identity card" />
                <span className="min-w-0 flex-1 truncate text-ink">Renew the identity card</span>
                <span className="text-ink-mute">28 Nov</span>
              </li>
            </ul>
            <Switch defaultChecked>Remind me at 9:00</Switch>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button>Add task</Button>
              <Button variant="outline">Cancel</Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

const PRINCIPLES: readonly { icon: IconName; title: string; refs: string; text: string }[] = [
  { icon: 'device', title: 'Crisp like a native program at 96 DPI', refs: 'Native-First GUI, R6, R7', text: 'Built first for native-like web GUIs: OS-hinted system type (Segoe UI Variable / SF Pro) with zero negative UI tracking <=16px, icon sets with the stroke their authors drew them with, at full contrast (no stroke of the toolkit over them, no non-scaling-stroke smear or dimmed button glyphs), and defined pane hairlines that read clearly at 100% desktop scaling.' },
  { icon: 'pin', title: 'Keep a reference as context changes', refs: 'Layout patterns', text: 'Keep the content people follow recognizable across a change. A week can stay in view as its daily plan changes. A payment can keep its payee and amount together from review to receipt.' },
  { icon: 'now', title: 'Show what matters first', refs: 'R2, R3', text: 'Use the palette’s accent for the main action. Keep other actions as outline or text buttons so the eye has one place to land.' },
  { icon: 'layers', title: 'Climb elevation, never invert it', refs: 'R4, Surfaces', text: 'Five monotonic levels from sunken chrome (paper-2) through page (paper) to raised cards, overlays and popovers. Cards stay clean raised surfaces separated inside by space or a hairline — never grey sunken trays or boxes inside boxes.' },
  { icon: 'tasks', title: 'Keep state in sight', refs: 'R1, R5', text: 'The chosen row has a tint, stronger text and a short place mark. What is on shows in the accent. Counts are tabular numbers, so they do not jump.' },
  { icon: 'tag', title: 'Keep icons and labels aligned', refs: 'R6', text: "Use one official pack throughout the app. A navigation or menu row reserves the icon slot. Iconless headings, sidebar/drawer headers and list search magnifiers share the 0px inline-start edge of the row content, never the hover box. Check each drawing beside its label." },
  { icon: 'animations', title: 'Show what changed', refs: 'Motion', text: 'Use built-in motion for gestures, changes of place and visible data. Respect the saved choice and system reduced motion. Keep idle controls and skeletons still. Show the result immediately, even with motion off.' },
  { icon: 'settings', title: 'Offer few choices first', refs: 'R11, R13', text: 'Each settings section shows its essential choices and keeps the rest under an Advanced fold, closed by default. Calm, Balanced and Vivid move all the accents at once.' },
  { icon: 'check', title: 'Stay readable and reachable', refs: 'R8, R9, R12', text: 'Text needs 4.5:1 contrast. Focus rings and essential control marks need 3:1. Touch targets are at least 44px even when the visible control is smaller. Offer Undo for reversible changes, with Z outside text fields.' },
]

/** The idea on a phone (docs/mobile.md): the six principles with room for one thing, controls that never move, and the five native tests. */
const PHONE_PRINCIPLES: readonly { icon: IconName; title: string; refs: string; text: string }[] = [
  { icon: 'column', title: 'The same app, in one column', refs: 'AppShell', text: 'Do not design a second app. The regions of the frame give way in a fixed order until one column is left: the inspector becomes a page, the sidebar a drawer, the words beside icons go. What the user learned on the wide window still holds.' },
  { icon: 'now', title: 'One screen, one job', refs: 'R2, R3', text: 'One list, or one thing to read, with at most one solid primary action. Whatever else can be done waits in a menu. An eye that is easily pulled away has one place to land.' },
  { icon: 'moveDown', title: 'Read at the head, act at the foot', refs: 'bottomBar, actions', text: 'The bar at the head says where the user is and the way back. The thumb reaches the foot: the views are tabs there, and so are the actions, the solid one last.' },
  { icon: 'tasks', title: 'State in sight, without a pointer', refs: 'R1, R5, R6', text: 'A finger has no hover, so nothing may live only under the pointer. The chosen row, the unread dot and the counts are always drawn. An icon nobody would guess keeps its word, since no hint will explain it.' },
  { icon: 'undo', title: 'Make mistakes easy to undo', refs: 'R12', text: 'Offer Undo after routine reversible changes. Confirm sensitive or irreversible actions once, naming the item and the consequence.' },
  { icon: 'check', title: 'What is read grows, nothing zooms', refs: 'R7', text: `With a finger the text of a row, a button and a paragraph steps up from 14px to 16px and the line under a title from 13px to 14px; labels, counts and titles keep their size. Every field is 16px too, so iOS never zooms, and every touch target is at least ${TOUCH_TARGET}px at every density.` },
  { icon: 'layout', title: 'Controls stay where they are', refs: 'absent, Page fit', text: 'From one page to the next, and between two states of one, the controls every page has never move: the bar at the foot, the tools of the bar, a two-state switch, which stays where it is in both states. A tool that a view lacks leaves its place empty. A control that jumps pulls the eye away.' },
  { icon: 'animations', title: 'Direct and native (the five tests)', refs: 'NavPages, Sheet, Tauri', text: 'Edge-swipe back and sheets track the thumb 1:1 and settle on a spring without jumping, tapping the active tab scrolls to top, every control reacts on touchdown with no callout or tap delay, and Tauri mobile wires haptics and hardware back.' },
]

/** The four levels of the README: what Sigrid is, each with where to see it. */
const LEVELS: readonly { name: string; text: string; view?: ViewTarget; id?: string; see?: string }[] = [
  { name: 'Primitives', text: 'One control or one surface each, with no idea of what it holds: buttons, fields, checks, menus, sheets, hints, icons, and the parts a screen is laid out with. From the entry /primitives.', view: 'primitives', id: 'button', see: 'the primitives' },
  { name: 'Components', text: 'Primitives put together for one need: a field with its label and its error, a date, a search box, a note, a row that opens, a list of items, a message, a prompt template, a cited answer, a notice. From the entry /components.', view: 'components', id: 'note', see: 'a component' },
  { name: 'Assemblies', text: 'Components that do a whole function together: the command palette, a conversation and its field, a document assistant, extraction and revision reviews, a recording with its transcript, a dictation, a deck decided one card at a time, a tree, the attachments; and, each on an entry of its own, a table, a long list, a list put in order by hand, a rich text field and a graph canvas.', view: 'assemblies', id: 'chat', see: 'a conversation' },
  { name: 'Applications, as examples', text: 'Whole interactive apps composed strictly from the three levels above inside ThemeShell, wired to a Tauri desktop or mobile host by @acaprino/sigrid/tauri. Sigrid Canvas compares screens of the example apps, the test apps and the UX flows.', view: 'theme-dreamdiver', see: 'the generic themes & example apps' },
]

/** What the toolkit rests on, as the README says it, each with where to see it. */
const LAYERS: readonly { name: string; text: string; view: ViewTarget; id: string; see: string }[] = [
  { name: 'Behaviour', text: 'Ark UI and Zag state machines carry keyboard navigation, ARIA anatomy, focus restoration and swipeable sheets across every control and overlay.', view: 'primitives', id: 'select', see: 'Select' },
  { name: 'Form', text: "Sigrid's theme engine and tokens: density, shape, elevation and OKLCH surfaces across every primitive.", view: 'primitives', id: 'button', see: 'Button' },
  { name: 'Motion', text: 'One named registry: Fluent 2 tweens, a calm spring for direct gestures and sheet settle, and a lively spring for rare moments. Driven by gestures or live data, tuned by the person, and safe when off.', view: 'motion', id: 'motion-pieces', see: 'Motion pieces' },
  { name: 'Colours', text: 'The theme engine computes every colour in OKLCH — including contrast-verified hover and opaque pressed fill tokens — from the chosen theme and scheme and writes it on the root.', view: 'foundations', id: 'themes-colors', see: 'Palettes & OKLCH Generator' },
]

const PHILOSOPHY_STEPS: readonly StepMeta[] = [
  {
    id: 'philosophy-idea',
    shortLabel: 'One accent',
    title: 'Calm surfaces, one guiding accent',
    lead: 'Neutral surfaces carry the content. The accent signals only two things: act here, or this is on (R2).',
  },
  {
    id: 'philosophy-principles',
    shortLabel: 'One action & depth',
    title: 'One primary action and monotonic depth',
    lead: 'Give the eye one clear solid CTA per screen (R3) and climb elevation without nesting cards or grey trays inside cards (R4).',
  },
  {
    id: 'philosophy-focus',
    shortLabel: 'Controls stay put',
    title: 'Keep state visible and shared controls fixed',
    lead: 'Switch between List and Board below: the toggle never shifts, and a missing tool leaves its slot empty instead of jumping (R14).',
  },
  {
    id: 'philosophy-phone',
    shortLabel: 'Touch & mobile',
    title: 'The same app, adapted for a thumb',
    lead: `On touch devices, controls step up to ${TOUCH_TARGET}px and body text to 16px automatically while keeping the same places and mental model.`,
  },
  {
    id: 'philosophy-levels',
    shortLabel: 'Four levels',
    title: 'From single primitives to complete apps',
    lead: 'Sigrid builds up in four strict layers — Primitives, Components, Assemblies, and Complete Theme Applications — on one OKLCH theme engine.',
  },
]

function philosophyStepForHash(hash: string): string {
  if (hash === 'philosophy-principles') return 'philosophy-principles'
  if (hash === 'philosophy-focus') return 'philosophy-focus'
  if (hash === 'philosophy-phone') return 'philosophy-phone'
  if (hash === 'philosophy-levels' || hash === 'philosophy-layers') return 'philosophy-levels'
  return 'philosophy-idea'
}

export function PhilosophyView({
  activeHash = '',
  onSelectStep,
  animated = false,
}: {
  activeHash?: string
  onSelectStep?: (id: string) => void
  animated?: boolean
}) {
  const go = React.useContext(Go)
  const [stepId, setStepId] = React.useState<string>(() => philosophyStepForHash(activeHash))

  React.useEffect(() => {
    if (activeHash) setStepId(philosophyStepForHash(activeHash))
  }, [activeHash])

  const index = Math.max(0, PHILOSOPHY_STEPS.findIndex((s) => s.id === stepId))

  const selectStep = (nextId: string) => {
    setStepId(nextId)
    onSelectStep?.(nextId)
  }

  let stage: React.ReactNode
  let takeaway: string
  let footerLink: React.ReactNode

  switch (stepId) {
    case 'philosophy-idea':
      stage = (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]" data-primary-region="">
          <AccentDemo />
          <dl className="flex flex-col">
            {ACCENT_USES.map(([term, text]) => (
              <div key={term} className="border-t border-line py-2 first:border-t-0">
                <dt className="text-xs font-semibold text-ink">{term}</dt>
                <dd className="text-xs text-ink-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      )
      takeaway = 'Any hue can be the accent, including red. Give destructive actions a clear verb and use the destructive variant.'
      footerLink = <See view="adhd-flows">Try the 9 ADHD flows in practice</See>
      break
    case 'philosophy-principles':
      stage = (
        <Card pad="lg" gap="lg" data-primary-region="">
          <Column gap="md">
            <Text variant="note">One solid action (R3) — every other action stays outline or ghost</Text>
            <Cluster gap="sm" wrap>
              <Button>Save changes</Button>
              <Button variant="outline">Save draft</Button>
              <Button variant="ghost">Cancel</Button>
            </Cluster>
          </Column>
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            {PRINCIPLES.slice(0, 4).map((p) => (
              <Column key={p.title} gap="xs">
                <Cluster gap="xs" wrap={false}>
                  <Icon name={p.icon} className="size-4 shrink-0 text-accent" />
                  <Text variant="strong">{p.title}</Text>
                </Cluster>
                <Text variant="caption">{p.text}</Text>
              </Column>
            ))}
          </div>
        </Card>
      )
      takeaway = 'Fields and outline buttons wear a hairline border; raised cards wear a quiet shadow — never both on the same element (R4).'
      footerLink = <See view="guidelines" id="guidelines-rules">Read all rules R1–R15</See>
      break
    case 'philosophy-focus':
      stage = (
        <Card pad="lg" gap="lg">
          <Column gap="sm">
            <Text variant="note">Toggle List / Board — notice how Search leaves its empty slot instead of shifting Add</Text>
            <StableDemo />
          </Column>
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            {PRINCIPLES.slice(4, 8).map((p) => (
              <Column key={p.title} gap="xs">
                <Cluster gap="xs" wrap={false}>
                  <Icon name={p.icon} className="size-4 shrink-0 text-accent" />
                  <Text variant="strong">{p.title}</Text>
                </Cluster>
                <Text variant="caption">{p.text}</Text>
              </Column>
            ))}
          </div>
        </Card>
      )
      takeaway = 'Interrupt only when the task needs a decision. After a move, offer Undo. If the move fails, keep the error beside the file. Before permanent deletion, ask once.'
      footerLink = (
        <>
          <See view="guidelines" id="guidelines-feedback">Choose feedback and overlays</See>
          <See view="adhd-flows" id="adhd-calm-focus">Try Focus shield live</See>
        </>
      )
      break
    case 'philosophy-phone':
      stage = (
        <Column gap="md" data-primary-free="">
          <TouchDemo />
          <Card pad="lg" gap="md">
            <div className="grid gap-4 sm:grid-cols-2">
              {PHONE_PRINCIPLES.slice(0, 4).map((p) => (
                <Column key={p.title} gap="xs">
                  <Cluster gap="xs" wrap={false}>
                    <Icon name={p.icon} className="size-4 shrink-0 text-accent" />
                    <Text variant="strong">{p.title}</Text>
                  </Cluster>
                  <Text variant="caption">{p.text}</Text>
                </Column>
              ))}
            </div>
            <Disclosure label="More mobile principles (4)" animated={animated}>
              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                {PHONE_PRINCIPLES.slice(4).map((p) => (
                  <Column key={p.title} gap="xs">
                    <Cluster gap="xs" wrap={false}>
                      <Icon name={p.icon} className="size-4 shrink-0 text-accent" />
                      <Text variant="strong">{p.title}</Text>
                    </Cluster>
                    <Text variant="caption">{p.text}</Text>
                  </Column>
                ))}
              </div>
            </Disclosure>
          </Card>
        </Column>
      )
      takeaway = 'Do not design a second app for mobile: AppShell collapses inspector → sidebar → labels in one predictable order.'
      footerLink = <See view="layouts" id="practices-phone">See phone layout patterns</See>
      break
    default:
      stage = (
        <Column gap="md">
          <Card pad="lg">
            <ol role="list" className="flex flex-col">
              {LEVELS.map((level) => (
                <li key={level.name} className="grid gap-1 border-t border-line py-4 first:border-t-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                  <Text variant="strong">{level.name}</Text>
                  <Column gap="xs">
                    <Text as="p" variant="soft">{level.text}</Text>
                    {level.view && level.see ? (
                      <See view={level.view} id={level.id}>See {level.see}</See>
                    ) : null}
                  </Column>
                </li>
              ))}
            </ol>
          </Card>
          <Disclosure label="Four underlying engine layers" animated={animated}>
            <ol role="list" className="flex flex-col">
              {LAYERS.map((layer) => (
                <li key={layer.name} className="grid gap-1 border-t border-line py-3 first:border-t-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                  <Text variant="strong">{layer.name}</Text>
                  <Column gap="xs">
                    <Text as="p" variant="soft">{layer.text}</Text>
                    <See view={layer.view} id={layer.id}>See {layer.see}</See>
                  </Column>
                </li>
              ))}
            </ol>
          </Disclosure>
        </Column>
      )
      takeaway = 'Behaviour rests on Ark UI, form on Sigrid tokens, motion on one named registry, and colour on the OKLCH contrast engine.'
      footerLink = <See view="guidelines">Open Rules R1–R15</See>
      break
  }

  return (
    <StepStage
      kicker="Design principles"
      steps={PHILOSOPHY_STEPS}
      index={index}
      onSelect={selectStep}
      takeaway={takeaway}
      footerLink={footerLink}
      finishLabel="Read Guidelines"
      onFinish={() => go('guidelines')}
      animated={animated}
    >
      {stage}
    </StepStage>
  )
}

/* ———— Guidelines ———— */

/** One rule: its number and name, its words, and a live example of it when a small one says it better than words. */
function Rule({ id, title, example, bare = false, see, children }: { id: string; title: string; example?: React.ReactNode; bare?: boolean; see?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li id={`guidelines-${id.toLowerCase()}`} className="grid gap-3 border-t border-line py-4 first:border-t-0 @3xl:grid-cols-[2.5rem_minmax(0,1fr)_17rem] @3xl:gap-4">
      <span className="text-sm font-semibold text-ink-mute tabular-nums">{id}</span>
      <div className="min-w-0">
        <h3 className="text-sm font-heading text-ink">{title}</h3>
        <p className="mt-1 max-w-5xl text-sm text-ink-soft">{children}</p>
        {see}
      </div>
      {example ? (
        bare ? (
          <Column gap="sm">{example}</Column>
        ) : (
          <Card pad="md" gap="sm">
            {example}
          </Card>
        )
      ) : null}
    </li>
  )
}

const Rules = ({ children }: { children: React.ReactNode }) => (
  <ol role="list" className="@container flex flex-col">
    {children}
  </ol>
)

/** R14 live: the switch at the start of its row and the add button stay where they are in both views; the board has no
 *  search, so its place stays empty (`absent`). */
function StableDemo() {
  const [view, setView] = React.useState('list')
  return (
    <Cluster gap="sm">
      <ToggleGroup aria-label="Sample view" value={view} onValueChange={setView}>
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="board">Board</ToggleGroupItem>
      </ToggleGroup>
      <Toolbar aria-label="Sample tools">
        <ToolbarButton label="Search" icon={<Icon name="search" />} absent={view === 'board'} />
        <ToolbarButton label="Add" icon={<Icon name="plus" />} variant="outline" />
      </Toolbar>
    </Cluster>
  )
}

const DOTS: readonly (readonly [string, string])[] = [
  ['Travel', COLORS[10] as string],
  ['Contracts', COLORS[4] as string],
  ['Reports', COLORS[7] as string],
]

const SCREEN_CHECKS = [
  {
    icon: 'now',
    title: 'Actions and controls',
    items: [
      'Count at most one solid primary per region, including a central BottomTabs action unless its emphasis is quiet. Menus have none.',
      'Can people keep working? Offer Undo for routine changes, keep problems visible and ask once before a sensitive or irreversible action.',
      'Use opt-in Button morph, hold, disabledReason, SlideToConfirm or SpeedDial when an action needs feedback, explanation or quick choices.',
      'Check that shared controls keep their position and size. Try pressing Next twice without moving the pointer.',
      'Follow one item across a view change. Can you still identify it and see what changed?',
      'Write key hints as plain text unless the theme asks for boxed keys.',
    ],
  },
  {
    icon: 'colors',
    title: 'Surfaces and colour',
    items: [
      'Keep the edge supplied by the theme and verify the fallback border in forced colours.',
      'Keep elevation monotonic: never place bg-paper-2 or a nested Card inside a raised card; use PreviewCard for gallery tiles.',
      'Use outline fields for standalone forms, soft (or FieldDefaults) for lighter mobile stacks, and FieldGroup (raised on pages, quiet flush inside Sheet/Dialog/Card) for dense metadata.',
      'Reserve accent bars for selected rows and compose screens with Sigrid components only (own-class).',
      'Take colours from the theme engine, show user colours as 8px dots, and draw no gradients or hand-written blur (use component tints for Clear, Blur and Frosted, Button glass over media and Thumbnail for image previews).',
    ],
  },
  {
    icon: 'animations',
    title: 'Type, icons and motion',
    items: [
      'Check one page heading, nested levels, long labels and enlarged text with the active type scale.',
      'Keep the icon slot on navigation and menu rows. Align iconless headings, sidebar/drawer headers and list search magnifiers at 0px on the row content edge, never the hover pill.',
      'Check the icon and label together at their rendered size in light and dark.',
      'Keep decorative icons and emoji out of the interface.',
      'Check the same gesture in Rich, Calm, Minimal, off and system reduced motion. Focus and state update immediately. Skeletons stay still.',
    ],
  },
] as const

function ChecklistCard({ icon, title, items }: { icon: IconName; title: string; items: readonly string[] }) {
  return (
    <Card pad="lg" gap="sm">
      <h3 className="flex items-center gap-2 text-sm font-heading text-ink">
        <span aria-hidden="true" className="inline-flex text-ink-mute [&_svg]:size-4">
          <Icon name={icon} />
        </span>
        {title}
      </h3>
      <ul role="list" className="flex flex-col">
        {items.map((item) => (
          <li key={item} className="border-t border-line py-2 text-sm text-ink-soft first:border-t-0">
            {item}
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** The height a control is drawn at with a finger (theme.css's `--touch-control`); its area to press is `TOUCH_TARGET`. */
const TOUCH_CONTROL = 36

/** What the toolkit does by itself on a phone (docs/mobile.md): facts of the code, with the figures read from it. */
const PHONE_FACTS: readonly (readonly [string, React.ReactNode])[] = [
  ['A phone', <>Narrow and with a finger: <Code>{NARROW}</Code> and <Code>{COARSE}</Code>, together <Code>usePhone()</Code>. The frame is a measure of its own: AppShell reads its own width, not the screen's.</>],
  ['Controls and rows', `With a coarse pointer, at every density, a row is at least ${TOUCH_TARGET}px tall and every other control is drawn at least ${TOUCH_CONTROL}px with an area of ${TOUCH_TARGET}px to press laid around it (the owner, 2026-11-28). A density that asks for more gets more.`],
  ['Text', 'With a coarse pointer the two sizes that are read step up: rows, buttons, menus and paragraphs from 14px to 16px, the line under a title from 13px to 14px. Labels, counts, the words of the tabs and the titles stay.'],
  ['Fields', 'Every input and picker rises to 44px and 16px text on a coarse pointer, so heights stay uniform and iOS never zooms on focus while desktop windows keep 14px.'],
  ['Press', 'Every control and row reacts on touchdown with opaque pressed colour tokens, no 300ms tap delay and no accidental iOS long-press callout.'],
  ['Direct drag', 'NavPages, SheetPile and SlideToConfirm follow the thumb 1:1, fire a detent at threshold, and settle smoothly on the calm spring if cancelled.'],
  ['Active tab', 'Choosing the active place again in BottomTabs, ToolbarTabs, PillBar, NavDock, NavStrip or PlaceSwitcher calls onReselect and scrolls the current view back to the top.'],
  ['Key hints', 'Hidden on a phone: Kbd, the shortcuts of a menu, and the shortcuts and footer hints of the command palette (R5).'],
  ['Sidebar', `A drawer when the frame is under ${APP_SHELL_STEPS.rail}px (outside a frame, when the screen is under 860px). A swipe towards its edge closes it. ThemeShell keeps the current place and filter across width changes.`],
  ['Cards and rows', 'A chevron marks a card or row that opens. Summaries leave the edge clear. Separate controls, such as a checkbox, have their own touch target.'],
  ['Inspector', `Under ${APP_SHELL_STEPS.rail}px a page that covers the frame, with the way back at the start of its head. From there to ${APP_SHELL_STEPS.inspector}px a panel over the end of the content, three quarters of the frame wide, not modal.`],
  ['Actions at the foot', `Under ${APP_SHELL_STEPS.rail}px the buttons at the foot of the frame share its width, the solid one last: each is as wide as a thumb.`],
  ['Toolbar', "Under 448px of its own width a button keeps its icon and drops its word, and a search field is its magnifier. Under 256px the app's name goes. The buttons never go."],
  ['Sheets', 'Real grabber handle, 1:1 drag follow, calm spring settle on release without jumping, live backdrop progress fade and optional snapPoints.'],
  ['Pickers', 'Select, SearchableSelect and DateField open as full-width bottom sheets on phones, capped to 85% of --app-height with backdrop dismissal and safe-area room.'],
  ['Height & overscroll', <>The frame tracks <Code>visualViewport</Code> (<Code>--app-height</Code>, <Code>--app-offset-top</Code>, <Code>data-keyboard-open</Code>) and locks document overscroll in full-screen/desktop shells. Under 500px of height (<Code>{SHORT}</Code>) its bottom bar is 44px.</>],
  ['Places', <>A segment, a tab and a view are as wide chosen as not, so a two-state switch stays where it is in both states and nothing beside it moves. A tool that a view lacks keeps its place, empty (<Code>absent</Code>).</>],
  ['Notices', <>In the middle of the foot below 860px, above the bottom bar: the frame writes its bar&apos;s height to <Code>--bottom-bar-room</Code>; a bar of the app&apos;s own sets it.</>],
  ['Steps', 'Narrow rows keep a check, clock, dash or error symbol and an empty circle for each upcoming step. A running step can show a progress bar. The current name and position stay below the row.'],
  ['Hover', 'Drawn only where the pointer can hover: a tap leaves no stuck hover.'],
  ['Tauri mobile', <>Platform detection (<Code>readPlatform</Code>), root markers (<Code>useNativeHost</Code>), Android hardware back stack (<Code>useBackNavigation</Code>) and automatic interaction haptics (<Code>useHaptics</Code>). Inside the host the page is not magnified, a label answers the first tap, and pictures and links stay in place. The system bars, the safe areas with the keyboard and the share sheet come from the native plugin <Code>tauri-plugin-sigrid</Code> (<Code>TauriNative plugin</Code>).</>],
]

/** The heights a finger gets from a density: what theme.css does with a coarse pointer, written on a preview. */
const TOUCH = densityWith('normal', { id: 'normal-touch', control: { md: TOUCH_CONTROL, sm: TOUCH_CONTROL, xs: TOUCH_CONTROL }, row: { height: TOUCH_TARGET } })

/** The same controls with a mouse and with a finger, side by side at the normal density. */
function TouchDemo() {
  // With a coarse pointer a field rises to the touch target by itself (`pointer-coarse:min-h-11`); under a mouse the
  // preview of a finger gives it that height, so the two halves show what each pointer gets.
  const controls = (finger: boolean) => (
    <>
      <Button>Save</Button>
      <Button variant="outline" size="sm">
        Skip
      </Button>
      <Input aria-label={finger ? 'Sample field with a finger' : 'Sample field'} placeholder="Search by name" className={finger ? 'w-40 min-h-11' : 'w-40'} />
    </>
  )
  return (
    <div className="@container">
      <div className="grid gap-4 @2xl:grid-cols-2">
        <div data-sample="pointer-fine" data-density="normal" style={densityVariables('normal')}>
          <Card pad="md" gap="sm">
            <Text variant="kicker">With a mouse: {DENSITIES.find((d) => d.id === 'normal')?.control.md}px and {DENSITIES.find((d) => d.id === 'normal')?.control.sm}px</Text>
            <Cluster gap="md">{controls(false)}</Cluster>
          </Card>
        </div>
        <div data-sample="pointer-coarse" data-density={TOUCH.id} data-touch-text="" style={densityVariables(TOUCH)}>
          <Card pad="md" gap="sm">
            <Text variant="kicker">With a finger: buttons {TOUCH_CONTROL}px with a {TOUCH_TARGET}px area, fields {TOUCH_TARGET}px</Text>
            <Cluster gap="md">{controls(true)}</Cluster>
          </Card>
        </div>
      </div>
    </div>
  )
}

/** The checks that keep the rules, with what each one reads. */
const CHECKS: readonly (readonly [string, string])[] = [
  ['npm exec --no -- sigrid-audit', 'Check source rules, theme seeds, layout and flow patterns. Add --look --json for configured pages. Verify the source count and measured views.'],
  ['npm exec --no -- sigrid-check', 'Check app sources for off-scale values, conflicting command handlers, nested surfaces and custom classes when own-class is enabled.'],
  ['npm exec --no -- sigrid-look', 'Measure configured pages or pass a URL. Check contrast, spacing, text, touch targets and overflow at 390px and 1440px in light and dark.'],
  ['npm run design:check', 'Check the toolkit sources against the design rules in the Sigrid repository.'],
  ['npm test', 'Run the toolkit’s Vitest regressions and Playwright interactions in the built showcase.'],
]

const FEEDBACK_PATTERNS = [
  ['Tooltip', 'primitives', 'popover', 'Repeat an icon’s name on hover or focus. Keep essential instructions visible on touch.'],
  ['Popover', 'primitives', 'popover', 'Open a short explanation or local controls beside the button that requested them.'],
  ['Toasts', 'components', 'toasts', 'Report a completed action without moving focus. Offer Undo for a reversible change.'],
  ['Note', 'components', 'note', 'Keep a banner beside a problem until it clears. Offer Retry when available.'],
  ['Drawer', 'layouts', 'drawer', 'Reveal navigation from the side. Use an inspector for work beside a list.'],
  ['Sheet', 'primitives', 'sheet', 'On a phone, put a short choice in a bottom sheet with a visible close button.'],
  ['Dialog', 'components', 'overlays', 'Focus on one task in a modal when the rest of the page must wait.'],
  ['ConfirmDialog', 'components', 'confirm', 'Before a sensitive or permanent change, name the item and consequence. Make Cancel easy to reach.'],
] as const

type GuidelinesTab = 'rules' | 'checklist' | 'specs'

function guidelinesTabForHash(hash: string): GuidelinesTab {
  if (hash === 'guidelines-dos' || hash === 'guidelines-checks') return 'checklist'
  if (hash === 'guidelines-numbers' || hash === 'guidelines-phone') return 'specs'
  return 'rules'
}

export function GuidelinesView({ activeHash = '' }: { activeHash?: string }) {
  const [tab, setTab] = React.useState<GuidelinesTab>(() => guidelinesTabForHash(activeHash))

  React.useEffect(() => {
    if (activeHash) setTab(guidelinesTabForHash(activeHash))
  }, [activeHash])

  return (
    <Page title="Rules R1–R15" lead={<>The design rules in <Code>DESIGN.md</Code>, R1 to R15, grouped into rules, screen checklists, and exact specifications.</>}>
      <Tabs<GuidelinesTab> value={tab} onValueChange={setTab} className="gap-6">
        <TabsList
          aria-label="Guidelines sections"
          className="w-full flex-nowrap overflow-x-auto border-b border-line pb-2 [scrollbar-width:none]"
        >
          <TabsTrigger value="rules" className="shrink-0 whitespace-nowrap">The 15 rules</TabsTrigger>
          <TabsTrigger value="checklist" className="shrink-0 whitespace-nowrap">Checklist &amp; CI</TabsTrigger>
          <TabsTrigger value="specs" className="shrink-0 whitespace-nowrap">Specs &amp; touch</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4">
          {tab === 'rules' ? (
            <>
      <Section id="guidelines-accent" icon="check" title="Selection, accent and primary actions">
        <Rules>
          <Rule
            id="R1"
            title="Selection"
            example={
              <NavList aria-label="Sample selection" className="w-full">
                <NavItem current icon={<Icon name="inbox" />}>
                  Inbox
                </NavItem>
                <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
              </NavList>
            }
          >
            The chosen row of a list or of the navigation has the selection tint, stronger text and a short place mark. One selection tint for each view.
          </Rule>
          <Rule
            id="R2"
            title="One accent"
            example={
              <Cluster gap="sm">
                <Checkbox aria-label="Done" defaultChecked />
                <Switch aria-label="On" defaultChecked />
                <span className="text-sm text-spot-ink">Today</span>
                <span className="text-sm text-ink-mute">2 days</span>
              </Cluster>
            }
          >
            The accent marks the primary action, add actions, selected rows, checked controls, progress and focus. Use the spot for today, unread items and due dates. The palette may give both roles the same hue.
          </Rule>
          <Rule
            id="R3"
            title="One solid action"
            example={
              <Cluster gap="sm">
                <Button size="sm">Save</Button>
                <Button size="sm" variant="outline">
                  Skip
                </Button>
                <Button size="sm" variant="ghost">
                  Cancel
                </Button>
              </Cluster>
            }
          >
            Use at most one solid primary per region, including a central BottomTabs action unless its emphasis is quiet. A dialog counts separately. Menus have none. Name destructive actions and use the destructive variant.
          </Rule>
          <Rule id="R11" title="Tone" see={<See view="foundations" id="palettes">See the three tones</See>}>
            Base starts at Balanced. A theme can choose another starting tone. Balanced means moderate saturation between accents and neutral surfaces. The settings offer Calm, Balanced and Vivid; each moves the accents, the selection and the data colours, never a surface, so the three read apart at a glance.
          </Rule>
        </Rules>
      </Section>
      <Section id="guidelines-form" icon="layout" title="Surfaces, icons and visual scale">
        <Rules>
          <Rule
            id="R4"
            title="One finish per surface"
            bare
            example={
              <>
                <Input aria-label="Sample field" placeholder="Search by name" className="w-full" />
                <Card pad="sm">
                  <Text>A raised card</Text>
                </Card>
              </>
            }
          >
            Fields and outline buttons use borders. Let the theme supply the edge of raised surfaces, including hairline and drop combinations. Keep the CanvasText border in forced colours. Elevation climbs monotonically from sunken chrome (paper-2) through page (paper) to raised cards, overlays and popovers: never place sunken grey fills or nested cards inside a raised card, and use PreviewCard for gallery tiles.
          </Rule>
          <Rule
            id="R5"
            title="Counts and keys"
            example={
              <>
                <NavList aria-label="Sample count" className="w-full">
                  <NavItem icon={<Icon name="notifications" />} end={<Count value={12} label="unread" />}>
                    Notifications
                  </NavItem>
                </NavList>
                <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                  Commands <Kbd>Ctrl K</Kbd>
                </span>
              </>
            }
          >
            Use tabular counts on navigation rows only for actionable queues. Key hints are plain 12px text, hidden at phone widths. A theme can ask for boxed keys: 20px caps with a hairline.
          </Rule>
          <Rule
            id="R6"
            title="Icons are anchors"
            see={
              <Cluster gap="md">
                <See view="typography" id="typography">See the icon and label pairing in Typography</See>
                <See view="layouts" id="drawer">See one 0px column axis in Drawer</See>
              </Cluster>
            }
          >
            Choose one official icon pack at the root. Navigation and menu rows use its icon or reserve its slot. Iconless group headings omit the slot, and column headers/brands (<Code>SidebarRow</Code>, <Code>ToolbarBrand</Code>, <Code>WorkspaceSwitcher</Code>) and list search magnifiers share the 0px inline-start edge of the leading row content — never the outer edge of the hover or selection highlight pill. Check the icon and label together at their rendered size.
          </Rule>
          <Rule id="R7" title="One scale" see={<See view="foundations" id="tokens">See the tokens</See>}>
            The theme sets corners and typographic roles. Choose heading size by role and level by document structure. Use numeric text for aligned values. Let long titles wrap. Check that people can read a shortened value with Tab or a tap and can copy the content. Keep three levels of space on the 4, 8, 12, 16, 24, 32px scale. Density sets control heights and padding.
          </Rule>
          <Rule
            id="R10"
            title="Data colours are dots"
            example={
              <Cluster gap="md">
                {DOTS.map(([name, color]) => (
                  <Cluster key={name} gap="xs" wrap={false}>
                    <Dot color={color} />
                    <Text>{name}</Text>
                  </Cluster>
                ))}
              </Cluster>
            }
          >
            What the user colours (labels, events) appears as 8px dots, never as filled blocks. The colour picker is the one approved exception: there the colour is the content.
          </Rule>
        </Rules>
      </Section>
      <Section id="guidelines-access" icon="check" title="Focus, contrast and interaction">
        <Rules>
          <Rule
            id="R8"
            title="Focus ring"
            example={
              <Cluster gap="sm">
                <Button size="sm" variant="outline" data-force="focus">
                  Focused
                </Button>
              </Cluster>
            }
          >
            2px in the accent text colour with a 2px offset, at least 3:1 in every theme, on every control.
          </Rule>
          <Rule id="R9" title="Accent text">
            Accent text keeps 4.5:1 on both page surfaces in every theme.
          </Rule>
          <Rule id="R12" title="Undo" see={<See view="components" id="toasts">See Toasts</See>}>
            Offer Undo after a routine reversible change. Ask once before a sensitive or irreversible action. Toasts stack up to ten. Z, outside a text field, undoes the newest action still undoable, and each further Z undoes the one before, in time order.
          </Rule>
          <Rule id="R13" title="Advanced fold" see={<See view="components" id="adaptive-details">Compare theme defaults</See>}>
            Show up to five primary choices per group in settings and inspectors. Use a named <Code>Disclosure</Code> for secondary choices.
            Keep required facts and recovery in view. <Code>collapseBelow</Code> follows the pane width.
            Meridian shows summaries on disclosures and tool calls only while closed. Ashfall reveals secondary row actions on hover or focus and keeps them visible on touchscreens.
            Set <Code>summaryWhen="always"</Code> or <Code>{'contextualActions={false}'}</Code> to keep them visible.
          </Rule>
          <Rule id="R14" title="Controls keep their place" example={<StableDemo />} see={<See view="layouts" id="toolbar">See the Toolbar</See>}>
            Shared controls keep their position and size across pages and states, especially on a phone. A two-state switch stays at the start of its row. Leave space for a missing tool so its neighbours stay put.
            In the guided tour, only the lesson scrolls. You can press Next repeatedly without moving the pointer.
          </Rule>
          <Rule id="R15" title="The screen before its data" see={<See view="primitives" id="skeleton">See Skeleton and Loading</See>}>
            Import each destination and keep it in <Code>Places</Code>. Draw its heading, tools and regions in the frame of the press.
            Reserve missing values with still skeletons. Keep existing values during refresh. Return to the same draft, selection and scroll position.
          </Rule>
        </Rules>
      </Section>
      <Section id="guidelines-feedback" icon="layers" title="Choose feedback and overlays" note="Start with the change in place. If the result is already clear, leave focus where it is.">
        <dl className="@container max-w-3xl">
          {FEEDBACK_PATTERNS.map(([part, view, id, use]) => (
            <div key={part} className="grid items-center gap-1 border-t border-line py-3 first:border-t-0 @xl:grid-cols-[10rem_minmax(0,1fr)] @xl:gap-4">
              <dt><See view={view} id={id}>{part}</See></dt>
              <dd className="text-sm text-ink-soft">{use}</dd>
            </div>
          ))}
        </dl>
        <Cluster><See view="assemblies" id="generative-ui">Try feedback in GenerativeSurface</See></Cluster>
      </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="checklist" className="space-y-4">
          {tab === 'checklist' ? (
            <>
              <Section id="guidelines-dos" icon="pin" title="Screen review checklist">
                <div className="@container">
                  <div className="grid gap-4 @3xl:grid-cols-3">
                    {SCREEN_CHECKS.map(({ icon, title, items }) => (
                      <ChecklistCard key={title} icon={icon} title={title} items={items} />
                    ))}
                  </div>
                </div>
                <See view="theme-ashfall">Follow multi-pane mail and case records in Ashfall</See>
                <See view="theme-meridian">Try the map and results workspace in Meridian</See>
                <See view="theme-andante">Complete a task and undo it in Andante</See>
                <See view="theme-lume">Schedule the lights in Lume</See>
                <See view="theme-office-pro">Inspect messages in Office Pro</See>
                <See view="theme-velina">Record an invoice payment in Velina</See>
              </Section>
              <Section id="guidelines-checks" icon="service" title="Automated design checks" note={<>These commands run in CI on every push alongside the typecheck. Document exceptions on the preceding line with <Code>{'design-check-ignore-next-line <rule>: <cause>'}</Code>.</>}>
                <dl className="@container flex max-w-3xl flex-col">
                  {CHECKS.map(([command, text]) => (
                    <div key={command} className="grid gap-1 border-t border-line py-3 first:border-t-0 @2xl:grid-cols-[13rem_minmax(0,1fr)] @2xl:gap-4">
                      <dt>
                        <Code>{command}</Code>
                      </dt>
                      <dd className="text-sm text-ink-soft">{text}</dd>
                    </div>
                  ))}
                </dl>
              </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="specs" className="space-y-4">
          {tab === 'specs' ? (
            <>
      <Section id="guidelines-numbers" icon="data" title="Design specifications" note="Sizes, density and breakpoints come from the toolkit.">
        <div className="overflow-x-auto">
          <table className="w-full max-w-3xl text-sm">
            <caption className="sr-only">The measures of each density, in px</caption>
            <thead>
              <tr className="text-2xs text-ink-mute">
                <th scope="col" className="py-2 pe-4 text-start font-medium">Density</th>
                <th scope="col" className="py-2 pe-4 text-start font-medium">Controls (md / sm / xs)</th>
                <th scope="col" className="py-2 pe-4 text-start font-medium">Side padding</th>
                <th scope="col" className="py-2 pe-4 text-start font-medium">Row</th>
                <th scope="col" className="py-2 text-start font-medium">Row padding</th>
              </tr>
            </thead>
            <tbody>
              {DENSITIES.map((d) => (
                <tr key={d.id} className="border-t border-line text-ink-soft">
                  <th scope="row" className="py-2 pe-4 text-start font-medium text-ink">{d.label}</th>
                  <td className="py-2 pe-4 tabular-nums">{d.control.md} / {d.control.sm} / {d.control.xs}</td>
                  <td className="py-2 pe-4 tabular-nums">{d.pad.md} / {d.pad.sm} / {d.pad.xs}</td>
                  <td className="py-2 pe-4 tabular-nums">{d.row.height}</td>
                  <td className="py-2 tabular-nums">{d.row.pad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="@container">
          <dl className="grid gap-x-8 @xl:grid-cols-2">
            {(
              [
                ['Text', 'Base uses 14px body at 400, buttons at 500 and titles at 600. Theme roles set the final sizes, weights, spacing and case.'],
                ['Corners', THEME_SHAPES.map((s) => `${s} ${SHAPE_RADII[s].join('/')}${s === DEFAULT_SHAPE ? ' (default)' : ''}`).join(', ') + '.'],
                ['Icons', '16px in controls, 14px in dense rows; data dots 8px.'],
                ['Contrast', 'Text 4.5:1. Focus rings and essential marks 3:1. Field hairlines 1.65:1 or 3:1 with strong borders.'],
                ['Focus ring', '2px wide, 2px offset, in the accent text colour.'],
                ['Touch', `With a coarse pointer every touch target is at least ${TOUCH_TARGET}px and fields step up to 16px.`],
                ['Motion', `Base times at pace 1 are ${Object.values(MOTION_TIMES).join(', ')} ms. Calm caps the base scale at ${MOTION_PRESETS.calm.times.peak} ms. Tooltip delay is ${MOTION_TIMING.tooltip.open} ms.`],
                ['Frame', `Inspector docked from ${APP_SHELL_STEPS.inspector}px, sidebar whole from ${APP_SHELL_STEPS.sidebar}px, a rail from ${APP_SHELL_STEPS.rail}px, a drawer under it.`],
              ] as const
            ).map(([term, text]) => (
              <div key={term} className="border-t border-line py-2">
                <dt className="text-sm font-medium text-ink">{term}</dt>
                <dd className="text-sm text-ink-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section id="guidelines-phone" icon="column" title="Touch and small-screen defaults" note="Sigrid adjusts controls for touch and adapts the app shell to its width.">
        <TouchDemo />
        <Disclosure label={`All ${PHONE_FACTS.length} automatic phone adaptations`}>
          <div className="@container">
            <dl className="grid gap-x-8 @xl:grid-cols-2">
              {PHONE_FACTS.map(([term, text]) => (
                <div key={term} className="border-t border-line py-2">
                  <dt className="text-sm font-medium text-ink">{term}</dt>
                  <dd className="text-sm text-ink-soft">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Disclosure>
        <See view="layouts" id="practices-phone-advice">
          Choose a phone layout
        </See>
      </Section>
            </>
          ) : null}
        </TabsContent>
      </Tabs>
    </Page>
  )
}

/* ———— Practices ———— */

/** The regions of the frame, with when each one belongs there (docs/patterns.md). */
const REGIONS: readonly (readonly [string, string, string])[] = [
  ['titleBar', "The name of the place, the toolbar, the window's buttons", 'Never: it is where the user finds where they are'],
  ['tabs', 'Open documents, a NavStrip or a Ribbon', 'The title bar already holds these views or tools'],
  ['status', 'The last result, one line', 'The app has notices for it (Toasts)'],
  ['sidebar', 'The places of the app, as rows with an icon', 'The app has one place, or three or four views (use tabs in the bar)'],
  ['content', 'What the app is for', 'Never'],
  ['inspector', 'The details or the form of the one thing selected', 'Nothing is ever selected'],
  ['actions', 'What can be done to the content, the main action last', 'The actions fit in the toolbar'],
  ['footer', 'The state of the service, counts, the keys that work now', 'There is nothing to say'],
  ['bottomBar', 'BottomTabs or a NavDock for frequent destinations', 'The same places are already in view'],
]

/** The frame drawn as a diagram: its regions as quiet boxes, in the order they sit. */
function Anatomy() {
  const box = 'flex items-center justify-center text-2xs text-ink-mute'
  return (
    <div role="img" aria-label="The frame has a title bar and tabs above the workspace, a sidebar at the start, an inspector at the end, actions and a footer below the content and a bottom bar across the window" data-sample="frame" className="flex h-64 w-full max-w-xl flex-col overflow-hidden rounded-lg border border-line bg-paper">
      <div className={cn(box, 'h-9 shrink-0 border-b border-line')}>titleBar</div>
      <div className={cn(box, 'h-6 shrink-0 border-b border-line')}>tabs</div>
      <div className="flex min-h-0 flex-1">
        <div className={cn(box, 'w-24 shrink-0 bg-sidebar-paper')}>sidebar</div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={cn(box, 'h-6 shrink-0 border-b border-line')}>status</div>
          <div className="flex min-h-0 flex-1">
            <div className={cn(box, 'min-w-0 flex-1')}>content</div>
            <div className={cn(box, 'w-24 shrink-0 border-s border-line')}>inspector</div>
          </div>
          <div className={cn(box, 'h-7 shrink-0 border-t border-line')}>actions</div>
          <div className={cn(box, 'h-6 shrink-0 border-t border-line')}>footer</div>
        </div>
      </div>
      <div className={cn(box, 'h-7 shrink-0 border-t border-line')}>bottomBar</div>
    </div>
  )
}

/** A table of three columns, quiet: the head is small text, the rows are divided by lines. */
function Table({ caption, head, rows }: { caption: string; head: readonly [string, string, string]; rows: readonly (readonly [React.ReactNode, React.ReactNode, React.ReactNode])[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full max-w-4xl text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-2xs text-ink-mute">
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pe-4 text-start font-medium last:pe-0">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-line align-top text-ink-soft">
              <th scope="row" className="py-2 pe-4 text-start font-medium text-ink">
                {row[0]}
              </th>
              <td className="py-2 pe-4">{row[1]}</td>
              <td className="py-2">{row[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const BAR_ADVICE = [
  <>Start the bar with the app (<Code>ToolbarBrand</Code>): a square in the accent with the initial of its name, and the name. It is how a user tells one window of the suite from another at a glance.</>,
  <>Say where the user is right after the app's name, with a chevron between them: «Mail › Settings» (<Code>ToolbarBrand page</Code>).</>,
  'Order: the app and the place, then room that moves the window, then find, then switches of the view, then actions, the solid one last.',
  'An action used many times a day is an icon alone with its name as a hint and its key. An action used rarely, or one whose icon nobody would guess, keeps its word, or goes in a menu.',
  'Two actions in one bar never share an icon. The magnifier is the search; the button that opens the command palette has another drawing (a prompt), or its word alone.',
  'A switch that is on says so with the selection tint. Do not use the solid variant for a switch.',
  'At most seven items in sight. More than that, group them or move the rare ones to a menu.',
  <>Use <See view="layouts" id="app-menu">AppMenu</See> for grouped commands or <See view="layouts" id="toolbar-menu">ToolbarMenu</See> for a single list. On a <Code>ToolbarSplitButton</Code>, use <Code>primaryDisabled</Code> to leave the alternatives available.</>,
  <>In a <See view="layouts" id="tool-rail">ToolRail</See>, Up and Down move between tools and Enter opens a menu. In a <See view="layouts" id="ribbon">Ribbon</See>, Left and Right switch groups and Tab leads into the tools.</>,
  <>Show bulk actions in <See view="layouts" id="selection-toolbar">SelectionToolbar</See>. Use a null summary when nothing is selected. The shell releases the action area and the clear button returns focus to the list via <Code>returnFocus</Code>.</>,
]

const NARROW_ADVICE = [
  'Do not design a second app. The same regions give way in order: the inspector becomes a panel, the sidebar a rail and then a drawer, the words beside icons go (under 448px of toolbar), the title last.',
  "What the user needs to act never gives way: the solid action and the window's buttons stay at every width.",
  'With a finger every control is pressed on at least 44px (the toolkit does it: rows and fields are that tall, the other controls 36px with an area of 44px around them); leave the key hints out on a phone.',
]

/** What an app adds on a phone (docs/mobile.md): recommendations. */
const PHONE_ADVICE = [
  <>Let the frame measure itself. Do not switch on <Code>usePhone()</Code> to lay a screen out: a narrow window with a mouse wants the same layout. Keep it for what belongs to a finger on a small screen, as a swipe on a row.</>,
  <>Let the frame take its height: AppShell is as tall as what is seen by itself. Add no <Code>h-dvh</Code>, <Code>h-screen</Code> or <Code>100vh</Code>, and do not switch the user&apos;s zoom off.</>,
  <>A screen worked through one item at a time is one screen: <Code>Page fit</Code>. The body gives way and scrolls inside itself, the head and the answers stay in sight, the document never scrolls.</>,
  <>Controls never change place between pages or states, above all on a phone: a two-state switch stays where it is in both states, and a tool that a view lacks keeps its place, empty (<Code>absent</Code>).</>,
  'At most one solid primary per region (R3). On a list it is the add button, last in the bar; on a page about one thing it is at the foot, last, with the quieter ones before it.',
  "The bar at the head holds the app and the place, then at most three actions. The rest goes in one menu. The way back keeps its word: «‹ Today», not an arrow alone.",
  'A row is two lines at most. A press opens it; what else can be done to it is in its page or in a menu at its end. A swipe is a shortcut, never the only way.',
  'A short task (add, rename, pick) is a sheet from the foot: one field, a few quick choices, one solid button. A dialog is for a question that must be answered.',
  'Offer Undo after a routine reversible change. Z has no key on a phone: the button in the notice is the way back.',
  <>Leave the status and footer strips out. The frame tells the notices how tall its bottom bar is; a bar of the app&apos;s own sets <Code>--bottom-bar-room</Code>, or the notices cover it.</>,
  "A destructive action is never where the thumb rests: in the menu, last, after a separator.",
]

/** Which navigation on a phone (docs/mobile.md). */
const PHONE_NAVIGATION: readonly (readonly [string, string, string])[] = [
  ['Two to five views of the same weight', 'Tabs at the foot, an icon over a word', 'BottomTabs with a BottomTab each, in bottomBar'],
  ['A few frequently used places', 'A centred dock at the foot', 'NavDock in bottomBar'],
  ['Related sections with summaries', 'A scrollable row under the head', 'NavStrip in tabs'],
  ['Browse every destination', 'FullscreenMenu in the toolbar', 'FullscreenMenu in the head'],
  ['Occasional switches', 'A menu with the current name', 'PlaceSwitcher in PageHead'],
  ['Six places or more, or places with counts', 'The drawer, opened from the first button of the bar', "Sidebar with open; the button where useAppShell().sidebar === 'drawer'"],
  ['A place inside a place (a task of a list)', 'A page, with the way back in the bar by its name', 'Swap the content; ToolbarButton keepWord'],
]

const AVOID = [
  'Two toolbars on one screen, or actions both in the toolbar and in an action bar.',
  'A modal inspector: the user loses the list they were choosing from.',
  'A sidebar that mixes places and actions, or aligns titles and headers to the hover pill instead of the 0px icon axis (use SidebarRow, ToolbarBrand or WorkspaceSwitcher). Rows are places; actions are buttons.',
  'Sunken bg-paper-2 trays or nested Cards inside a raised card, or hand-rolled card markup where Sigrid provides Card or PreviewCard.',
  'Empty regions kept for symmetry. A frame with three regions is a good frame.',
]

type LayoutTab = 'recipes' | 'compose' | 'parts' | 'mobile' | 'rules'

function layoutTabForHash(hash: string): LayoutTab {
  if (hash === 'compose' || hash === 'practices-frame' || hash === 'practices-forms') return 'compose'
  if (hash === 'practices-parts') return 'parts'
  if (hash === 'practices-nav-patterns' || hash === 'practices-phone' || hash === 'practices-navigation' || hash === 'practices-phone-advice') return 'mobile'
  if (hash === 'practices-bar' || hash === 'practices-narrow' || hash === 'practices-avoid') return 'rules'
  return 'recipes'
}

/**
 * The Layouts chapter, in the order a person needs it: look at whole layouts that work, compose one when none fits,
 * then the parts, the phone and the rules. One job a tab, instead of one 10,000px scroll wall.
 */
export function PracticesView({
  activeHash = '',
  gallery,
  compose,
  phones,
  parts,
}: {
  activeHash?: string
  gallery: React.ReactNode
  compose: React.ReactNode
  phones: React.ReactNode
  parts?: React.ReactNode
}) {
  const [tab, setTab] = React.useState<LayoutTab>(() => layoutTabForHash(activeHash))

  React.useEffect(() => {
    if (activeHash) setTab(layoutTabForHash(activeHash))
  }, [activeHash])

  const layoutPartCount = demoCount('layouts')

  return (
    <Page title="Layouts" lead="Start in the Gallery: whole layouts that work, from the example apps and the common patterns. When none fits, compose your own. Parts, phone and rules follow.">
      <Tabs<LayoutTab> value={tab} onValueChange={setTab} className="gap-6">
        <TabsList
          aria-label="Layout sections"
          className="w-full flex-nowrap overflow-x-auto border-b border-line pb-2 [scrollbar-width:none]"
        >
          <TabsTrigger value="recipes" className="shrink-0 whitespace-nowrap">Gallery</TabsTrigger>
          <TabsTrigger value="compose" className="shrink-0 whitespace-nowrap">Compose</TabsTrigger>
          <TabsTrigger value="parts" className="shrink-0 whitespace-nowrap">Parts ({layoutPartCount})</TabsTrigger>
          <TabsTrigger value="mobile" className="shrink-0 whitespace-nowrap">Phone &amp; navigation</TabsTrigger>
          <TabsTrigger value="rules" className="shrink-0 whitespace-nowrap">Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="recipes" className="space-y-4">
          {tab === 'recipes' ? (
            <>
              {gallery}
              <Lines
                items={[
                  <>Every named frame, in any theme and width: <See view="layouts" id="theme-shell">FrameShell</See></>,
                  <>None of these fits? <See view="layouts" id="compose">Compose a frame</See> region by region.</>,
                ]}
              />
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="compose" className="space-y-4">
          {tab === 'compose' ? (
            <>
              {compose}
          <Section id="practices-frame" icon="layout" title="App shell regions" note="Use AppShell for the window and fill only the regions your screen needs.">
            <Anatomy />
            <Table caption="The regions of the frame" head={['Region', 'Put there', 'Leave out when']} rows={REGIONS} />
            <Lines
              items={[
                "Let the frame measure itself. Its steps follow the window, so a window half-snapped on a wide screen is laid out as a narrow one. Pass steps only when a region of the app has another width.",
                'Keep at most one solid primary action per region (R3). Where there is an action bar it is there, last; otherwise it is in the toolbar, last before the window\'s buttons.',
                <>Show the button that opens the sidebar only where the sidebar is a drawer (<Code>useAppShell().sidebar === 'drawer'</Code>).</>,
              ]}
            />
          </Section>
          <Section id="practices-forms" icon="layout" title="App shell variants" note="Choose a frame with dividers or a sheet frame. A sheet frame can put document tabs and window controls in one row.">
            <Lines
              items={[
                'Lines, the default: one surface, the page, with a line between the regions.',
                <>The sheet (<Code>{'frame="sheet"'}</Code>): the title bar and the sidebar on the window&apos;s ground, the work area one sheet with a corner. Daodan Studio puts view tabs in the bar, status at the head of the sheet, content in a Panel and actions at the foot.</>,
                <>The sheet with one top row (<Code>{'top="unified"'}</Code>): no separate title bar. Over the sidebar its button, always in the same place (R14), and the app; then the open things as DocumentTabs, which rise from the sheet as one piece with it, room that moves the window, the tools and the window&apos;s buttons.</>,
                'On a phone that row has no drawer: the places are tabs at the foot and the open things take the whole row. An app of six places or more keeps the drawer, and has no tabs at the foot.',
              ]}
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <See view="theme-dreamdiver">
                Dreamdiver, in the sheet frame
              </See>
              <See view="theme-margin">
                Margin, with a flush menu and docked panes
              </See>
              <See view="layouts" id="document-tabs">
                DocumentTabs
              </See>
              <Button variant="ghost" size="xs" edge="start" asChild className="h-auto min-h-(--control-xs) text-accent hover:text-accent">
                <a href="chrome-lab.html" target="_blank" rel="noopener noreferrer">
                  Desktop Chrome lab
                  <Icon name="external" />
                </a>
              </Button>
            </div>
          </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="parts" className="space-y-4">
          {tab === 'parts' && parts ? <Section id="practices-parts" icon="layout" title="Shell and navigation parts" note={`All ${layoutPartCount} layout and navigation components exported from \`@acaprino/sigrid/layout\`. Click any card for live demos and code.`}>{parts}</Section> : null}
        </TabsContent>

        <TabsContent value="mobile" className="space-y-4">
          {tab === 'mobile' ? (
            <>
              {phones}
          <Section id="practices-navigation" icon="structure" title="Choose a navigation pattern" note="Start with the number of destinations and the available width. Put the most-used destinations first and show counts at the end of their rows (R5). Give each destination an icon so it can also appear in a rail (R6).">
            <Table
              caption="Forms of navigation"
              head={['Form', 'Fits', 'Component']}
              rows={[
                [
                  'Whole sidebar',
                  'Five places or more, or places with counts',
                  <span key="sidebar" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <See view="layouts" id="sidebar">Sidebar</See>
                    <span>(<Code>SidebarGroup</Code>, <Code>NavItem</Code>)</span>
                  </span>,
                ],
                [
                  'Rail of icons',
                  'The same places, when the content needs the width',
                  <span key="rail" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <See view="layouts" id="rail">Rail</See>
                    <span>(or <Code>Sidebar collapsed</Code>, automatic {APP_SHELL_STEPS.rail}–{APP_SHELL_STEPS.sidebar}px)</span>
                  </span>,
                ],
                [
                  'Drawer',
                  'A narrow window, a phone, or hidden desktop navigation',
                  <span key="drawer" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <See view="layouts" id="drawer">Drawer</See>
                    <span>(or <Code>Sidebar open</Code>, automatic under {APP_SHELL_STEPS.rail}px)</span>
                  </span>,
                ],
                [
                  'Top or status tabs',
                  'Up to five views of the same weight',
                  <See key="toolbar-tabs" view="layouts" id="toolbar-tabs">ToolbarTabs</See>,
                ],
                [
                  'Bottom tabs',
                  'Two to five primary places at the foot on narrow windows',
                  <See key="bottom-tabs" view="layouts" id="bottom-tabs">BottomTabs</See>,
                ],
                ['Navigation dock', 'Two to five short labels at the foot', <See key="nav-dock" view="layouts" id="nav-dock">NavDock</See>],
                ['Section strip', 'Compare summaries and queue counts', <See key="nav-strip" view="layouts" id="nav-strip">NavStrip</See>],
                ['Full-screen menu', 'Choose from the complete set of places', <See key="fullscreen-menu" view="layouts" id="fullscreen-menu">FullscreenMenu</See>],
                ['Place switcher', 'Occasional switches in a busy workspace', <See key="place-switcher" view="layouts" id="place-switcher">PlaceSwitcher</See>],
                ['Path and history', 'Go up a hierarchy or revisit a page', <See key="breadcrumbs" view="layouts" id="breadcrumbs">Breadcrumbs and HistoryButtons</See>],
                [
                  'Document tabs',
                  'Things the person opens, closes and moves between: notes, files, pages',
                  <See key="document-tabs" view="layouts" id="document-tabs">DocumentTabs</See>,
                ],
                [
                  'Hub grid',
                  'Many equal-weight destinations opened from a home screen',
                  <See key="hub-grid" view="components" id="hub-grid">HubGrid</See>,
                ],
                [
                  'Page stack',
                  'Places inside places, with a named way back',
                  <See key="nav-pages" view="layouts" id="nav-pages">NavPages</See>,
                ],
                [
                  'Floating pill bar',
                  'Two to four steps of one mobile flow',
                  <See key="pill-bar" view="layouts" id="pill-bar">PillBar</See>,
                ],
                [
                  'Stacked sheets',
                  'Two to four pages of a mobile flow stacked at the foot',
                  <See key="sheet-pile" view="layouts" id="sheet-pile">SheetPile</See>,
                ],
                [
                  'Swipe pages',
                  'Full-screen items browsed one at a time',
                  <See key="swipe-pager" view="components" id="swipe-pager">SwipePager</See>,
                ],
                [
                  'In-page index',
                  'Headings of a reading page or wiki article',
                  <See key="on-this-page" view="components" id="on-this-page">OnThisPage</See>,
                ],
                [
                  'ActionKeys',
                  'Choose one target with stable shortcut hints, arrows and an overflow menu',
                  <See key="action-keys" view="components" id="action-keys">ActionKeys</See>,
                ],
                [
                  'ActionMatrix',
                  'Pick an intersection by row and column, then open its details',
                  <See key="action-matrix" view="components" id="action-matrix">ActionMatrix</See>,
                ],
                [
                  'ActionLauncher',
                  'Find a project, choose a build target and run explicitly. Hold Alt in search to see Matrix. Use Ctrl+M to keep it open and F2 to recall a preset.',
                  <See key="action-launcher" view="assemblies" id="action-launcher">ActionLauncher</See>,
                ],
                [
                  'Command palette',
                  'Jump to any place or action by name (Ctrl K) with fuzzy search, nested pages, recents and async row status',
                  <See key="command-palette" view="assemblies" id="command-palette">CommandPalette</See>,
                ],
                [
                  'Sequential pager',
                  'Step to the previous or next item without leaving the reader',
                  <See key="toolbar-pager" view="layouts" id="toolbar-pager">ToolbarPager</See>,
                ],
                [
                  'Navigation list & tree',
                  'Standalone lists or nested folder/wiki hierarchies',
                  <span key="list-tree" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <See view="layouts" id="nav-list">NavList</See>
                    <span>·</span>
                    <See view="components" id="tree">Tree</See>
                  </span>,
                ],
                [
                  'In-page views & bottom sheet',
                  'Views of the same data or a quick pick over the current page',
                  <span key="views-sheet" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <See view="primitives" id="tabs">Tabs</See>
                    <span>·</span>
                    <See view="primitives" id="toggle-group">ToggleGroup</See>
                    <span>·</span>
                    <See view="primitives" id="sheet">Sheet</See>
                  </span>,
                ],
              ]}
            />
          </Section>
          <Section id="practices-phone-advice" icon="tasks" title="Phone layout decisions" note="Choose one navigation surface for the app's main destinations. Sigrid handles the touch sizes and changes to the frame.">
            <Table caption="Navigation on a phone" head={['The app has', 'Use', 'Built with']} rows={PHONE_NAVIGATION} />
            <Lines items={PHONE_ADVICE} />
          </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          {tab === 'rules' ? (
            <>
              <Section id="practices-bar" icon="settings" title="Title bar and toolbar">
                <Lines items={BAR_ADVICE} />
              </Section>
              <Section id="practices-narrow" icon="sidebarClose" title="Adapt a layout to a narrow window">
                <Lines items={NARROW_ADVICE} />
              </Section>
              <Section id="practices-avoid" icon="alert" title="Common layout mistakes">
                <Lines items={AVOID} />
              </Section>
            </>
          ) : null}
        </TabsContent>
      </Tabs>
    </Page>
  )
}
