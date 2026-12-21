// What can be dropped into an app, and where. Each component says what it is called, which regions of the frame take
// it (docs/patterns.md: a toolbar holds actions, a sidebar holds places, the content holds what the app is for), the
// fields that set it, and what it draws: one description (`build`, ir.ts) that the canvas, the run page and the export
// all read. A component knows nothing of the editor's library: puck.tsx turns the fields into its controls.
//
// What a component draws is made of the toolkit's parts and nothing else: no HTML element and no class (the owner's rule
// of 2026-11-23, AGENTS.md: an app writes no class of its own), so the exported app passes `sigrid-check` with
// `own-class` on (test/editor-export.test.ts). The only class names here are those of `box`, the box the canvas draws
// around a component to drag it by, which is the editor's and is never exported; they are whole words, never put
// together from pieces, as the stylesheet of the showcase is made by reading the source for them.
import { MENU_LAYOUTS, MENU_TRANSITIONS } from '../fullscreen-options'
import { fileChanges } from '../demos/file-changes'
import type { IconName } from '../../src/primitives'
import { ICON_NAMES } from '../../src/primitives'
import { call, equals, flag, h, handler, json, list, lit, name, not, number, oneOf, slug, text, type Call, type Child, type El, type Expr, type Val } from './ir'

/** Where a component can be dropped. */
export type Region = 'bar' | 'tabs' | 'bottom' | 'sidebar' | 'group' | 'content' | 'status' | 'actions' | 'footer'

export type Option = readonly [value: string, label: string]

/** A field can be there only while the other fields say so: the words of a notice, only where a press shows one. */
type Only = { readonly only?: (p: Props) => boolean }

export type FieldSpec = Only &
  (
  | { readonly kind: 'text'; readonly label: string; readonly placeholder?: string }
  | { readonly kind: 'area'; readonly label: string }
  | { readonly kind: 'number'; readonly label: string; readonly min?: number; readonly max?: number }
  /** A few words, all in sight. */
  | { readonly kind: 'choice'; readonly label: string; readonly options: readonly Option[] }
  /** Many words, in a list that opens. */
  | { readonly kind: 'select'; readonly label: string; readonly options: readonly Option[] }
  | { readonly kind: 'toggle'; readonly label: string }
  | { readonly kind: 'icon'; readonly label: string }
  /** What a press does: nothing, go to a screen, open the menu, show the details (or show and hide them), say something, run the job. */
  | { readonly kind: 'action'; readonly label: string }
  | { readonly kind: 'rows'; readonly label: string; readonly of: Readonly<Record<string, FieldSpec>>; readonly named: string; readonly fresh: Readonly<Record<string, unknown>> }
  /** A place for other components. */
  | { readonly kind: 'slot'; readonly label: string; readonly takes: Region }
  )

export type Props = Readonly<Record<string, unknown>>

/** What a component is given to describe itself. The canvas, the run page and the export each provide their own. */
export type BuildCtx = {
  readonly appName: string
  readonly menu: boolean
  /** Some screen of the app has details: only then is there a `details` to read. */
  readonly details: boolean
  /** The app has a job (a «Job» in the status row of a screen): only then are there `job`, `busy` and `runJob` to read. */
  readonly job: boolean
  /**
   * True on a screen with no details, in an app where other screens have them. A control of the bar is on every screen
   * (R14): one that shows the details is disabled there, not taken away. Undefined: every screen has them, or none.
   */
  readonly noDetails: Expr | undefined
  readonly screens: readonly { readonly id: string; readonly name: string; readonly icon: IconName }[]
  /** The name of the screen in sight, as an expression. */
  readonly screenName: Expr
  /** A value this component keeps while the app runs. */
  readonly state: (hint: string, initial: unknown, type?: string) => { readonly value: Expr; readonly set: Expr; readonly name: string; readonly setter: string }
  /** The components dropped into a slot, inside a part of the toolkit of their own: a column, a row, a card. */
  readonly box: (slot: string, tag: string, props: Record<string, Val>) => Child
  /** The components dropped into a slot, as they are: the element around them is the caller's. `as` lays them out on the canvas. */
  readonly spread: (slot: string, as: string) => readonly Child[]
  /** The call an action makes, if it makes one. */
  readonly act: (action: unknown, said?: unknown) => Call | undefined
  /** True while the screen an action goes to is the one in sight. */
  readonly current: (action: unknown) => Expr | undefined
}

export type Group = 'Bar' | 'Navigation' | 'Layout' | 'Text' | 'Actions' | 'Fields' | 'Data' | 'Status' | 'AI and documents'

export type Def = {
  readonly label: string
  readonly icon: IconName
  readonly group: Group
  /** In one sentence, for the list of components. */
  readonly about: string
  readonly into: readonly Region[]
  readonly fields: Readonly<Record<string, FieldSpec>>
  readonly fresh: Readonly<Record<string, unknown>>
  /** The classes of the box the canvas draws around the component, where the box has to behave as the component does in its row or column. */
  readonly box?: (p: Props) => string
  readonly build: (p: Props, ctx: BuildCtx) => Child
}

/* ———— Pieces shared by the components ———— */

const NO_ICON = 'none'
export const ICON_OPTIONS: readonly Option[] = [[NO_ICON, 'No icon'], ...ICON_NAMES.map((id): Option => [id, id])]
const icon = (value: unknown): El | undefined => (typeof value === 'string' && value !== NO_ICON && (ICON_NAMES as readonly string[]).includes(value) ? h('Icon', { name: value }) : undefined)

const ACTION: FieldSpec = { kind: 'action', label: 'On press' }
/** A press that does nothing: a row that opens more, set to no action, is still a button. */
const NOTHING: Expr = { $expr: '() => {}', run: () => () => {} }
/** A button that runs the job cannot be pressed again while the job runs. */
const waits = (p: Props, ctx: BuildCtx): Expr | undefined => (p['action'] === 'job' && ctx.job ? name('busy') : undefined)
/** A button of a bar that shows the details, on a screen that has none, stays in its place disabled (R14). */
const idle = (p: Props, ctx: BuildCtx): Expr | undefined => ((p['action'] === 'details' || p['action'] === 'show') && ctx.details ? ctx.noDetails : undefined)
const SAID: FieldSpec = { kind: 'text', label: 'What the notice says', placeholder: 'Saved', only: (p) => p['action'] === 'say' }

// The steps of the toolkit's spacing scale (`Space`). «None», from apps made before the layout parts, is the smallest step.
const GAP_OPTIONS: readonly Option[] = [['xs', '4'], ['sm', '8'], ['md', '12'], ['lg', '16'], ['xl', '24']]
const gapOf = (value: unknown) => (value === 'none' ? 'xs' : oneOf(value, ['lg', 'xs', 'sm', 'md', 'xl'] as const))

const BUTTON_VARIANTS: readonly Option[] = [['default', 'Solid'], ['outline', 'Outline'], ['secondary', 'Quiet'], ['ghost', 'Plain'], ['destructive', 'Delete'], ['link', 'Link']]

/** The tones of a paragraph, as `Text` names them; a quiet line made small, as apps made before the layout parts did, is a note. */
const TONES = { soft: 'soft', ink: 'body', mute: 'muted', note: 'note', caption: 'caption' } as const
/** The narrowest column of a grid of so many columns: the grid takes as many as the width holds (`Grid min`). */
const COLUMNS = { '2': 'lg', '3': 'md', '4': 'sm' } as const
const MATERIAL_FIELD = { kind: 'choice', label: 'Material', options: [['solid', 'Solid'], ['glass', 'Clear'], ['blur', 'Blur'], ['frosted', 'Frosted']] } as const
function surfaceTint(p: Props) {
  const value = oneOf(p['material'], ['solid', 'glass', 'blur', 'frosted'] as const)
  return value === 'solid' ? undefined : value
}
/** The padding of a card, as a step of the scale: 8, 16 or 24px. */
const PADS = { sm: 'sm', md: 'lg', lg: 'xl' } as const
/**
 * The parts that keep the width of their content (a button, a badge): in a pile, which stretches its parts, each is put
 * in a row of its own (plan.ts `piled`); in a row, or a region that is one, it stands as it is.
 */
export const FITS = new WeakSet<El>()
const own = (el: El): El => {
  FITS.add(el)
  return el
}

/** The box the canvas draws around a component: a column of one, so the component inside is stretched as it is in a column of the app. */
export const BOX = 'flex min-w-0 flex-col'

/* ———— The components ———— */

const GO_SCREEN: Expr = { $expr: '(next) => go(next as Screen)', run: (scope) => scope['go'] }
/** Build the same allowlist and intent routing for the running app and its TypeScript export. */
function buildGenerativeSurface(p: Props, ctx: BuildCtx): Child {
  const routes = new Map<string, { call: Call; confirm: string }>()
  for (const row of list(p['routes'])) {
    const intent = text(row['intent']).trim()
    if (!intent || intent === '__proto__' || routes.has(intent)) continue
    const action = ctx.act(row['action'], row['said'])
    if (action) routes.set(intent, { call: action, confirm: text(row['confirm']).trim() })
  }

  const last = flag(p['showEvent']) && routes.size ? ctx.state('lastEvent', '') : undefined
  const actions = Object.fromEntries([...routes].map(([intent, { confirm }]) => [
    intent, confirm ? { confirm: { title: confirm, confirmLabel: 'Confirm' } } : {},
  ]))
  const cases = [...routes].map(([intent, { call }]) =>
    `if (event.intent === ${lit(intent)}) return ${call.fn}(${call.args.map(lit).join(', ')})`,
  )
  const onAction: Expr = {
    $expr: [
      '(event) => {',
      ...(last ? [`  ${last.setter}(event.intent + ' ' + JSON.stringify(event.values))`] : []),
      ...cases.map((line) => `  ${line}`),
      '}',
    ].join('\n'),
    run: (scope) => (event: { intent: string; values: unknown }) => {
      const route = routes.get(event.intent)
      if (!route) return
      if (last) (scope[last.setter] as (value: string) => void)(event.intent + ' ' + JSON.stringify(event.values))
      return (scope[route.call.fn] as (...args: unknown[]) => unknown)(...route.call.args)
    },
  }
  const surface = h('GenerativeSurface', {
    code: text(p['code']),
    inline: flag(p['inline']) || undefined,
    actions: json(actions),
    onAction: routes.size ? onAction : undefined,
  })
  return last ? h('Column', { gap: 'sm' }, surface, h('Text', { variant: 'note', mono: true }, last.value)) : surface
}

function placeControl(tag: 'NavStrip' | 'NavDock' | 'PlaceSwitcher' | 'FullscreenMenu', label: string, icon: IconName, region: Region, about: string): Def {
  return {
    label, icon, group: 'Navigation', about, into: [region],
    fields: {
      label: { kind: 'text', label: 'Navigation name' },
      ...(tag === 'FullscreenMenu' ? {
        layout: { kind: 'choice', label: 'Layout', options: MENU_LAYOUTS },
        transition: { kind: 'select', label: 'Entrance', options: MENU_TRANSITIONS },
      } as const : {}),
    },
    fresh: tag === 'FullscreenMenu' ? { label: 'Places', layout: 'list', transition: 'circle-reveal' } : { label: 'Places' },
    box: () => tag === 'PlaceSwitcher' || tag === 'FullscreenMenu' ? 'flex min-w-0 items-center' : 'flex min-w-0 flex-1 items-center',
    build: (p, ctx) => h(tag, {
      'aria-label': text(p['label']) || 'Places', value: name('screen'), onValueChange: GO_SCREEN,
      ...(tag === 'FullscreenMenu' ? {
        layout: oneOf(p['layout'], MENU_LAYOUTS.map(([id]) => id)),
        transition: oneOf(p['transition'], MENU_TRANSITIONS.map(([id]) => id)),
      } : {}),
      places: json(ctx.screens.map((screen) => ({ id: screen.id, label: screen.name, icon: screen.icon }))),
    }),
  }
}

const freshAction = { label: 'Action', icon: 'plus', action: 'none', said: '' }
const fileActions = [
  { group: 'File', label: 'New file', icon: 'file', action: 'say', said: 'New file' },
  { group: 'File', label: 'New folder', icon: 'newFolder', action: 'say', said: 'New folder' },
  { group: 'View', label: 'Refresh', icon: 'refresh', action: 'say', said: 'Refreshed' },
]
const actionRows = (grouped: boolean): FieldSpec => ({
  kind: 'rows', label: 'Actions', named: 'label',
  of: {
    ...(grouped ? { group: { kind: 'text' as const, label: 'Group name' } } : {}),
    label: { kind: 'text', label: 'Name' }, icon: { kind: 'icon', label: 'Icon' }, action: ACTION, said: SAID,
  },
  fresh: grouped ? { ...freshAction, group: 'File' } : freshAction,
})
// A target can disappear when a screen, sidebar, inspector or job is removed in the editor.
// The canvas cannot infer availability from an event handler because it never runs actions.
function actionDisabled(row: Props, ctx: BuildCtx): Expr | true | undefined {
  const action = row['action']
  if (typeof action !== 'string') return true
  if (action.startsWith('go:')) return !ctx.screens.some((s) => s.id === action.slice(3)) || undefined
  if (action === 'details' || action === 'show') return ctx.details ? ctx.noDetails : true
  if (action === 'job') return waits(row, ctx) ?? true
  if (action === 'menu') return !ctx.menu || undefined
  return action !== 'say' || undefined
}
function drawAction(row: Props, ctx: BuildCtx, menu: boolean): El {
  const label = text(row['label']) || 'Action'
  const run = handler(ctx.act(row['action'], row['said']))
  const disabled = actionDisabled(row, ctx)
  const glyph = icon(row['icon'])
  return menu
    ? h('DropdownMenuItem', { onSelect: run, disabled }, glyph, label)
    : h('ToolbarButton', { label, icon: glyph, onClick: run, disabled, pressed: ctx.current(row['action']) }, glyph ? null : label)
}

function groupedControl(menu: boolean): Def {
  return {
    label: menu ? 'Application menu' : 'Ribbon', icon: menu ? 'all' : 'layout', group: 'Bar',
    about: menu ? 'A single button with one submenu per group.' : 'One toolbar for each named tab.',
    into: menu ? ['bar'] : ['tabs', 'content'],
    fields: { label: { kind: 'text', label: 'Name' }, choices: actionRows(true) },
    fresh: { label: menu ? 'Application actions' : 'Tools', choices: fileActions.map((row) => ({ ...row, actionId: slug(row.label) })) },
    box: () => menu ? 'flex shrink-0 items-center' : 'flex min-w-0 flex-1 items-center',
    build: (p, ctx) => {
      // The first command identifies its group across edits to the group name. Older
      // projects have only command labels, which named() also disambiguates.
      const choices = list(p['choices'])
      const ids = named(choices.map((row) => ({ label: text(row['actionId']) || text(row['label']) })))
      const groups = new Map<string, { id: string; tools: El[] }>()
      for (const [index, row] of choices.entries()) {
        const label = text(row['group']).trim() || 'Actions'
        const group = groups.get(label) ?? { id: ids[index]!.value, tools: [] }
        group.tools.push(drawAction(row, ctx, menu))
        groups.set(label, group)
      }
      const rows = Array.from(groups, ([label, { id, tools }]) => ({ id, label, content: h('Fragment', null, tools) }))
      const label = text(p['label']) || 'Actions'
      if (menu) return h('AppMenu', { label, menus: { $groups: 'items', rows } })
      if (!rows.length) return h('Text', { variant: 'muted' }, label)
      const active = ctx.state('toolTab', rows[0]!.id)
      return h('Ribbon', { 'aria-label': label, tabs: { $groups: 'tools', rows }, value: active.value, onValueChange: active.set })
    },
  }
}

const ESTIMATE = { title: 'Print estimate', text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800.' }
const PASSAGES: FieldSpec = {
  kind: 'rows', label: 'Sources', named: 'title', fresh: { title: 'Document', text: 'Passage' },
  of: { title: { kind: 'text', label: 'Document' }, text: { kind: 'area', label: 'Passage' } },
}
const sourceRows = (p: Props) => list(p['sources']).map((row, i) => ({ id: String(i), title: text(row['title']), text: text(row['text']) }))

const imageFields = {
  src: { kind: 'text', label: 'Image address' }, alt: { kind: 'text', label: 'Image description' },
  title: { kind: 'text', label: 'Title' }, description: { kind: 'text', label: 'Caption' },
} as const
const imageStart = { src: '', alt: '', title: 'Field notes', description: 'The northern coast' }
const imageData = (p: Props) => ({ src: text(p.src), alt: text(p.alt), title: text(p.title) || 'Field notes', description: text(p.description) })
const coversField = { kind: 'rows', label: 'Covers', named: 'title', of: { ...imageFields, action: ACTION, said: SAID }, fresh: { ...imageStart, action: 'none' } } as const
const coversStart = [imageStart, { ...imageStart, title: 'Crossings', description: 'The sea route' }]
const labelField = { kind: 'text', label: 'Name' } as const
const readingField = { kind: 'number', label: 'Initial value', min: 0, max: 100 } as const

function instrument(tag: 'RotaryDial' | 'RulerSlider' | 'Rating' | 'ImageCompare', label: string): Def {
  const rating = tag === 'Rating'
  const compare = tag === 'ImageCompare'
  return {
    label, icon: rating ? 'favorite' : compare ? 'image' : 'settings', group: 'Fields', into: ['content'],
    about: 'Set a value by touch, pointer or keyboard.',
    fields: {
      label: labelField, value: { ...readingField, max: rating ? 5 : 100 },
      ...(compare ? { before: { kind: 'text', label: 'First image' } as const, after: { kind: 'text', label: 'Second image' } as const,
        first: { kind: 'text', label: 'First caption' } as const, last: { kind: 'text', label: 'Second caption' } as const } : {}),
      ...(!rating && !compare ? { min: { kind: 'number', label: 'Minimum' } as const, max: { kind: 'number', label: 'Maximum' } as const } : {}),
      step: { kind: 'number', label: 'Step', min: 0.01 }, disabled: { kind: 'toggle', label: 'Disabled' },
    },
    fresh: { label, value: rating ? 3.5 : 50, step: rating ? 0.5 : 1, min: 0, max: 100, first: 'Before', last: 'After' },
    build: (p, ctx) => {
      const min = rating || compare ? 0 : number(p.min)
      const max = rating ? 5 : compare ? 100 : Math.max(min + 1, number(p.max, 100))
      const state = ctx.state('reading', Math.max(min, Math.min(max, number(p.value))))
      return h(tag, {
        'aria-label': text(p.label) || label, value: state.value, onValueChange: state.set, disabled: flag(p.disabled) || undefined,
        step: Math.max(0.01, Math.min(max - min, number(p.step, 1))),
        ...(rating || compare ? {} : { min, max }),
        ...(compare ? { before: json({ src: text(p.before), alt: text(p.first) }), after: json({ src: text(p.after), alt: text(p.last) }) } : {}),
      })
    },
  }
}

export const CATALOG = {
  Picture: {
    label: 'Picture', group: 'Layout', into: ['content'], icon: 'image', about: 'A picture with a fixed ratio and focal point.',
    fields: {
      src: imageFields.src, alt: imageFields.alt,
      fit: { kind: 'choice', label: 'Fit', options: [['cover', 'Crop'], ['contain', 'Whole picture']] },
      ratio: { kind: 'choice', label: 'Ratio', options: [['photo', '4:3'], ['tall', '3:4'], ['square', '1:1'], ['wide', '16:9']] },
      x: { ...readingField, label: 'Focus X (%)' }, y: { ...readingField, label: 'Focus Y (%)' },
    },
    fresh: { src: '', alt: '', fit: 'cover', ratio: 'photo', x: 50, y: 50 },
    build: p => h('Picture', { src: text(p.src), alt: text(p.alt), fit: oneOf(p.fit, ['cover', 'contain'] as const),
      ratio: oneOf(p.ratio, ['photo', 'tall', 'square', 'wide'] as const), focus: json([number(p.x, 50), number(p.y, 50)]) }),
  },
  MediaCard: {
    label: 'Media card', group: 'Layout', into: ['content'], icon: 'image', about: 'A cover with text over the photograph.',
    fields: { ...imageFields, action: ACTION, said: SAID }, fresh: { ...imageStart, action: 'none' },
    build: (p, ctx) => h('MediaCard', { ...imageData(p), onClick: handler(ctx.act(p.action, p.said)) }),
  },
  MediaGrid: {
    label: 'Media grid', group: 'Layout', into: ['content'], icon: 'layout', about: 'Covers in reading order.',
    fields: { label: labelField, layout: { kind: 'choice', label: 'Layout', options: [['grid', 'Grid'], ['list', 'List'], ['mosaic', 'Mosaic'], ['masonry', 'Masonry']] },
      columns: { kind: 'number', label: 'Maximum columns', min: 1, max: 12 }, covers: coversField },
    fresh: { label: 'Guides', layout: 'grid', columns: 3, covers: coversStart },
    build: (p, ctx) => {
      const cards = list(p.covers).map((row, i) => ({ card: { ...imageData(row), id: String(i) }, click: handler(ctx.act(row.action, row.said)) }))
      const items: Expr = {
        $expr: `[${cards.map(({ card, click }) => click ? `{ ...${lit(card)}, onClick: ${click.$expr} }` : lit(card)).join(', ')}]`,
        run: scope => cards.map(({ card, click }) => ({ ...card, onClick: click?.run(scope) })),
      }
      return h('MediaGrid', { 'aria-label': text(p.label) || 'Guides', layout: oneOf(p.layout, ['grid', 'list', 'mosaic', 'masonry'] as const),
        maxColumns: number(p.columns, 3), items })
    },
  },
  MediaShelf: {
    label: 'Media shelf', group: 'Layout', into: ['content'], icon: 'image', about: 'A horizontally scrollable row of covers.',
    fields: { label: labelField, covers: coversField }, fresh: { label: 'Guides', covers: coversStart },
    build: (p, ctx) => h('MediaShelf', { 'aria-label': text(p.label) || 'Guides' }, list(p.covers).map(row => h('MediaCard', { ...imageData(row), onClick: handler(ctx.act(row.action, row.said)) }))),
  },
  MediaStage: {
    label: 'Media stage', group: 'Layout', into: ['content'], icon: 'image', about: 'A visual preview with an anchored action.',
    fields: { src: imageFields.src, alt: imageFields.alt, title: imageFields.title, button: { kind: 'text', label: 'Action label' }, action: ACTION, said: SAID },
    fresh: { ...imageStart, button: 'Open', action: 'say', said: 'Opened' },
    build: (p, ctx) => h('MediaStage', { title: text(p.title), src: text(p.src), alt: text(p.alt) },
      text(p.button) && h('Button', { variant: 'outline', glass: true, onAction: handler(ctx.act(p.action, p.said)) }, text(p.button))),
  },
  RotaryDial: instrument('RotaryDial', 'Rotary dial'),
  RulerSlider: instrument('RulerSlider', 'Graduated slider'),
  ImageCompare: instrument('ImageCompare', 'Image comparison'),
  Rating: instrument('Rating', 'Rating'),
  ColorFan: {
    label: 'Colour fan', group: 'Fields', into: ['content'], icon: 'colors', about: 'Pick a shade from a hinged deck of colour cards.',
    fields: { label: labelField, open: { kind: 'toggle', label: 'Start open' } },
    fresh: { label: 'Paint samples', open: true },
    build: p => h('ColorFan', { 'aria-label': text(p.label) || 'Colour', defaultOpen: flag(p.open) }),
  },
  WheelPicker: {
    label: 'Wheel picker', group: 'Fields', into: ['content'], icon: 'listOrdered', about: 'Centre one value from a short list.',
    fields: { label: labelField, values: { kind: 'area', label: 'One choice per line' } }, fresh: { label: 'Lens', values: '18 mm\n35 mm\n50 mm' },
    build: (p, ctx) => {
      const options = text(p.values).split('\n').map(s => s.trim()).filter(Boolean).map((label, i) => ({ label, value: String(i) }))
      const state = ctx.state('lens', options[0]?.value ?? '')
      return h('WheelPicker', { 'aria-label': text(p.label) || 'Choice', options: json(options), value: state.value, onValueChange: state.set })
    },
  },
  FlipCard: {
    label: 'Flip card', group: 'Layout', into: ['content'], icon: 'layout', about: 'One question with a revealable answer.',
    fields: { label: labelField, front: { kind: 'area', label: 'Front' }, back: { kind: 'area', label: 'Back' } },
    fresh: { label: 'Turn card', front: 'What is the capital of Italy?', back: 'Rome' },
    build: p => h('FlipCard', { label: text(p.label) || 'Turn card', front: text(p.front), back: text(p.back) }),
  },
  DotMatrix: {
    label: 'Dot matrix', group: 'Data', into: ['content'], icon: 'layout', about: 'A dot for every intensity digit.',
    fields: { label: labelField, rows: { kind: 'area', label: 'Intensity rows, 0 to 9' } }, fresh: { label: 'Signal', rows: '00009\n00079\n00579\n03579\n13579' },
    build: p => h('DotMatrix', { 'aria-label': text(p.label) || 'Signal', rows: json(text(p.rows).split('\n').slice(0, 64).map(row => Array.from(row.slice(0, 128), n => (Number(n) || 0) / 9))) }),
  },
  VoiceOrb: {
    label: 'Voice orb', group: 'Status', into: ['content'], icon: 'mic', about: 'A voice level with an accessible status.',
    fields: { label: labelField, value: readingField }, fresh: { label: 'Listening', value: 50 },
    build: p => h('VoiceOrb', { label: text(p.label) || 'Voice', level: number(p.value) / 100 }),
  },
  // The editor exports self-contained textures here. WebGPU studies need an optional peer and
  // an app-supplied poster or photo, so the Shaders gallery provides their code and asset export.
  MaterialSurface: {
    label: 'Material surface', group: 'Layout', into: ['content'], icon: 'image', about: 'A static texture or a WebGL backdrop with a still fallback.',
    fields: { texture: { kind: 'choice', label: 'Texture', options: [['mesh', 'Mesh'], ['silk', 'Silk'], ['paper', 'Paper'], ['ember-glow', 'Ember glow'], ['fibra', 'Fibra'], ['node-pulse', 'Node pulse']] },
      value: readingField, shader: { kind: 'toggle', label: 'Use WebGL for silk, Ember glow, Fibra or Node pulse' } },
    fresh: { texture: 'mesh', value: 50, shader: false },
    build: p => h('MaterialSurface', { texture: oneOf(p.texture, ['mesh', 'silk', 'paper', 'ember-glow', 'fibra', 'node-pulse'] as const), level: number(p.value) / 100, shader: flag(p.shader) }),
  },
  MotionText: {
    label: 'Motion text', group: 'Text', into: ['content'], icon: 'font', about: 'Animate the current screen name when it changes.',
    fields: { by: { kind: 'choice', label: 'Change', options: [['word', 'Words'], ['character', 'Characters'], ['flap', 'Flap']] } },
    fresh: { by: 'word' }, build: (p, ctx) => h('MotionText', { by: oneOf(p.by, ['word', 'character', 'flap'] as const) }, ctx.screenName),
  },
  Milestone: {
    label: 'Milestone', group: 'Status', into: ['content'], icon: 'favorite', about: 'Mark a completed step with optional particles.',
    fields: { label: labelField }, fresh: { label: 'Finish step' },
    build: (p, ctx) => {
      const state = ctx.state('step', 0)
      const next: Expr = { $expr: '() => ' + state.setter + '(n => n + 1)', run: scope => () => (scope[state.setter] as (n: number) => void)(Number(scope[state.name]) + 1) }
      return h('Milestone', { trigger: state.value }, h('Button', { variant: 'outline', onAction: next }, text(p.label) + ' ', state.value))
    },
  },

  // The model has flat screens. Hierarchies, visit histories and live selections are app state,
  // so Breadcrumbs, HistoryButtons and SelectionToolbar belong in the exported app.
  FullscreenMenu: placeControl('FullscreenMenu', 'Full-screen menu', 'sidebarOpen', 'bar', 'Open all screens as a list, titles or a grid.'),
  PlaceSwitcher: placeControl('PlaceSwitcher', 'Place switcher', 'chevronDown', 'bar', 'Open the list of screens from the current screen name.'),
  NavStrip: placeControl('NavStrip', 'Section strip', 'column', 'tabs', 'Screen names and icons in a scrolling row below the title bar.'),
  NavDock: placeControl('NavDock', 'Navigation dock', 'moveDown', 'bottom', 'A centred dock at the foot for up to five screens.'),
  AppMenu: groupedControl(true),
  Ribbon: groupedControl(false),
  ToolbarMenu: {
    label: 'Toolbar menu', icon: 'more', group: 'Bar', about: 'A named menu of actions in a toolbar.',
    into: ['bar', 'tabs', 'bottom'],
    fields: { label: { kind: 'text', label: 'Name' }, compact: { kind: 'toggle', label: 'Icon only' }, choices: actionRows(false) },
    fresh: { label: 'More', compact: false, choices: fileActions },
    box: () => 'flex min-w-0 items-center',
    build: (p, ctx) => {
      const choices = list(p['choices'])
      return h('ToolbarMenu', { label: text(p['label']) || 'More', icon: icon('more'), iconOnly: flag(p['compact']), disabled: !choices.length || undefined }, choices.map((row) => drawAction(row, ctx, true)))
    },
  },
  ToolbarSplitButton: {
    label: 'Split button', icon: 'chevronDown', group: 'Bar', about: 'A default action and a menu that stays available when the default cannot run.',
    into: ['bar', 'tabs', 'bottom'],
    fields: {
      label: { kind: 'text', label: 'Default action' }, icon: { kind: 'icon', label: 'Icon' }, action: ACTION, said: SAID,
      primaryDisabled: { kind: 'toggle', label: 'Disable default action' },
      menuLabel: { kind: 'text', label: 'Menu name' }, menuDisabled: { kind: 'toggle', label: 'Disable menu' }, choices: actionRows(false),
    },
    fresh: { label: 'New', icon: 'plus', action: 'say', said: 'New document', primaryDisabled: false, menuLabel: 'Other formats', menuDisabled: false, choices: fileActions.slice(0, 2) },
    box: () => 'flex shrink-0 items-center',
    build: (p, ctx) => h('ToolbarSplitButton', {
      label: text(p['label']) || 'New', icon: icon(p['icon']), menuLabel: text(p['menuLabel']) || 'More options',
      onClick: handler(ctx.act(p['action'], p['said'])) ?? NOTHING,
      primaryDisabled: flag(p['primaryDisabled']) || actionDisabled(p, ctx), menuDisabled: flag(p['menuDisabled']) || undefined,
    }, list(p['choices']).map((row) => drawAction(row, ctx, true))),
  },
  ToolRail: {
    label: 'Tool rail', icon: 'column', group: 'Actions', about: 'Vertical tools for an editor or canvas.',
    into: ['content'], fields: { label: { kind: 'text', label: 'Name' }, choices: actionRows(false) },
    fresh: { label: 'Tools', choices: fileActions },
    build: (p, ctx) => own(h('ToolRail', { 'aria-label': text(p['label']) || 'Tools' }, list(p['choices']).map((row) => drawAction(row, ctx, false)))),
  },

  /* ——— The bar at the head ——— */
  Brand: {
    label: 'App and place',
    icon: 'layout',
    group: 'Bar',
    about: 'The mark and the name of the app, then where the user is.',
    into: ['bar'],
    fields: {
      name: { kind: 'text', label: 'Name', placeholder: 'The name of the app' },
      mark: { kind: 'toggle', label: 'Mark with the initial' },
      page: { kind: 'choice', label: 'After the name', options: [['screen', 'The screen'], ['custom', 'A word'], ['none', 'Nothing']] },
      word: { kind: 'text', label: 'The word', placeholder: 'Settings', only: (p) => p['page'] === 'custom' },
    },
    fresh: { name: '', mark: true, page: 'screen', word: '' },
    box: () => 'flex min-w-0 shrink items-center',
    build: (p, ctx) => {
      const page = oneOf(p['page'], ['screen', 'custom', 'none'] as const)
      return h('ToolbarBrand', { name: text(p['name']) || ctx.appName, mark: flag(p['mark']) ? undefined : false, page: page === 'screen' ? ctx.screenName : page === 'custom' ? text(p['word']) || undefined : undefined })
    },
  },
  BarTitle: {
    label: 'Title',
    icon: 'font',
    group: 'Bar',
    about: 'A word in the bar, where there is no mark.',
    into: ['bar', 'tabs'],
    fields: { text: { kind: 'text', label: 'Text' } },
    fresh: { text: 'Inbox' },
    box: () => 'flex min-w-0 shrink items-center',
    build: (p) => h('ToolbarTitle', null, text(p['text'])),
  },
  BarButton: {
    label: 'Bar button',
    icon: 'plus',
    group: 'Bar',
    about: 'An action of the bar: an icon with its name as a hint, or an icon and a word.',
    into: ['bar', 'tabs', 'bottom'],
    fields: {
      label: { kind: 'text', label: 'Name' },
      icon: { kind: 'icon', label: 'Icon' },
      actionDisplay: { kind: 'choice', label: 'Display', options: [['theme', 'Inherit'], ['icons', 'Icon only'], ['both', 'Icon + label'], ['labels', 'Label only']], only: (p) => Boolean(icon(p['icon'])) },
      word: { kind: 'toggle', label: 'Show the name beside the icon' },
      keepWord: { kind: 'toggle', label: 'Keep the name on a narrow bar', only: (p) => flag(p['word']) },
      variant: { kind: 'choice', label: 'Look', options: [['ghost', 'Plain'], ['outline', 'Outline'], ['default', 'Solid']] },
      shortcut: { kind: 'text', label: 'Key', placeholder: 'Ctrl N' },
      action: ACTION,
      said: SAID,
    },
    fresh: { label: 'New', icon: 'plus', actionDisplay: 'theme', word: true, keepWord: false, variant: 'outline', shortcut: '', action: 'none', said: '' },
    box: () => 'flex shrink-0 items-center',
    build: (p, ctx) => {
      const label = text(p['label'], 'Action')
      const variant = oneOf(p['variant'], ['ghost', 'outline', 'default'] as const)
      const drawn = icon(p['icon'])
      const display = oneOf(p['actionDisplay'], ['theme', 'icons', 'both', 'labels'] as const)
      const word = flag(p['word']) || !drawn
      return h(
        'ToolbarButton',
        { label, icon: drawn, actionDisplay: drawn && display !== 'theme' ? display : undefined, shortcut: text(p['shortcut']) || undefined, variant: variant === 'ghost' ? undefined : variant, keepWord: flag(p['keepWord']) && word ? true : undefined, pressed: p['action'] === 'details' && ctx.details ? name('details') : undefined, disabled: waits(p, ctx) ?? idle(p, ctx), onClick: handler(ctx.act(p['action'], p['said'])) },
        word ? label : null,
      )
    },
  },
  WorkspaceSwitcher: {
    label: 'Workspace switcher',
    icon: 'layers',
    group: 'Navigation',
    about: 'Choose the active workspace without changing screens.',
    into: ['bar'],
    fields: {
      label: { kind: 'text', label: 'Accessible name' },
      values: { kind: 'area', label: 'One workspace per line' },
    },
    fresh: { label: 'Workspace', values: 'Studio Venti\nPersonal' },
    box: () => 'flex min-w-0 items-center',
    build: (p, ctx) => {
      const labels = new Set(text(p['values']).split('\n').map(line => line.trim()).filter(Boolean))
      const workspaces = Array.from(labels, label => ({ id: label, label }))
      const active = ctx.state('workspace', workspaces[0]?.id ?? '')
      return h('WorkspaceSwitcher', {
        'aria-label': text(p['label']) || 'Workspace', workspaces: json(workspaces),
        value: active.value, onValueChange: active.set,
      })
    },
  },
  BarSearch: {
    label: 'Search',
    icon: 'search',
    group: 'Bar',
    about: 'A search that takes no room until asked for, or rests as a field.',
    into: ['bar', 'tabs'],
    fields: {
      label: { kind: 'text', label: 'Name' },
      closed: { kind: 'choice', label: 'At rest', options: [['icon', 'A magnifier'], ['field', 'A field']] },
      shortcut: { kind: 'text', label: 'Key', placeholder: 'Ctrl K' },
    },
    fresh: { label: 'Search', closed: 'icon', shortcut: '' },
    box: () => 'flex min-w-0 shrink items-center',
    build: (p, ctx) => {
      const typed = ctx.state('search', '')
      return h('ToolbarSearch', { label: text(p['label'], 'Search'), value: typed.value, onValueChange: typed.set, closed: p['closed'] === 'field' ? 'field' : undefined, shortcut: text(p['shortcut']) || undefined })
    },
  },
  ViewTabs: {
    label: 'View tabs',
    icon: 'column',
    group: 'Bar',
    about: 'The screens of the app, or the views of one screen, as words in a bar.',
    into: ['bar', 'tabs'],
    fields: {
      source: { kind: 'choice', label: 'The tabs are', options: [['screens', 'The screens'], ['custom', 'Views of this bar']] },
      tabs: { kind: 'rows', label: 'Views', named: 'label', of: { label: { kind: 'text', label: 'Name' } }, fresh: { label: 'View' }, only: (p) => p['source'] === 'custom' },
      size: { kind: 'choice', label: 'Size', options: [['md', 'Regular'], ['sm', 'Small']] },
    },
    fresh: { source: 'screens', tabs: [{ label: 'All' }, { label: 'Unread' }, { label: 'Flagged' }], size: 'md' },
    box: () => 'flex shrink-0 self-stretch',
    build: (p, ctx) => tabs(p, ctx, {}),
  },
  DocTabs: {
    label: 'Document tabs',
    icon: 'file',
    group: 'Bar',
    about: 'The documents open in the app, as tabs: a press moves between them, a cross closes one, a plus opens a new one. In the one top row of the sheet frame they are joined to the sheet.',
    into: ['tabs'],
    fields: {
      tabs: { kind: 'rows', label: 'Open at the start', named: 'label', of: { label: { kind: 'text', label: 'Title' } }, fresh: { label: 'Untitled' } },
      closable: { kind: 'toggle', label: 'A cross closes a tab' },
      addable: { kind: 'toggle', label: 'A plus opens a new tab' },
    },
    fresh: { tabs: [{ label: 'Draft' }, { label: 'Notes' }], closable: true, addable: true },
    // Attached to the sheet, the tabs reach the foot of their row.
    box: () => 'flex min-w-0 shrink items-end self-stretch',
    // The documents are the app's own state, as its notices and its job are (plan.ts): `docs`, the one in sight
    // `activeDoc`, and the ways to add and close one. Never in a toolbar: Ark UI's tabs are a tablist of their own.
    build: (p) => h('DocumentTabs', { value: name('activeDoc'), onValueChange: name('setActiveDoc'), onAdd: flag(p['addable']) ? name('addDoc') : undefined }, flag(p['closable']) ? OPEN_DOCS_CLOSING : OPEN_DOCS),
  },
  BottomTabs: {
    label: 'Tabs at the foot',
    icon: 'moveDown',
    group: 'Bar',
    about: 'The screens as tabs at the foot of a phone: an icon over a word, up to five.',
    into: ['bottom'],
    fields: {
      source: { kind: 'choice', label: 'The tabs are', options: [['screens', 'The screens'], ['custom', 'Views of this bar']] },
      tabs: { kind: 'rows', label: 'Views', named: 'label', of: { label: { kind: 'text', label: 'Name' }, icon: { kind: 'icon', label: 'Icon' } }, fresh: { label: 'View', icon: 'all' }, only: (p) => p['source'] === 'custom' },
    },
    fresh: { source: 'screens', tabs: [{ label: 'List', icon: 'all' }, { label: 'Board', icon: 'structure' }] },
    box: () => 'flex min-w-0 flex-1 self-stretch',
    build: (p, ctx) => tabs(p, ctx, { edge: 'top', layout: 'stacked' }),
  },
  MenuButton: {
    label: 'Menu button',
    icon: 'sidebarOpen',
    group: 'Bar',
    about: 'Opens the sidebar. It is in the bar only where the sidebar is a drawer.',
    into: ['bar'],
    fields: {},
    fresh: {},
    box: () => 'flex shrink-0 items-center',
    build: () => h('DrawerButton', { onOpen: handler(call('setMenu', true)) }),
  },
  Spacer: {
    label: 'Space',
    icon: 'minus',
    group: 'Bar',
    about: 'Takes the room that is left and pushes what follows to the end. In a title bar it moves the window.',
    into: ['bar', 'tabs', 'status', 'actions', 'footer', 'content'],
    fields: {},
    fresh: {},
    box: () => 'flex min-w-2 flex-1 self-stretch',
    build: () => h('ToolbarSpacer'),
  },
  BarSeparator: {
    label: 'Separator',
    icon: 'minus',
    group: 'Bar',
    about: 'A short line between two groups of a bar.',
    into: ['bar', 'tabs'],
    fields: {},
    fresh: {},
    box: () => 'flex shrink-0 items-center',
    build: () => h('ToolbarSeparator'),
  },

  /* ——— The sidebar ——— */
  NavGroup: {
    label: 'Group of places',
    icon: 'structure',
    group: 'Navigation',
    about: 'Group related places under a heading. A named group can fold into one searchable menu on the rail.',
    into: ['sidebar'],
    fields: {
      label: { kind: 'text', label: 'Heading', placeholder: 'No heading' },
      icon: { kind: 'icon', label: 'Icon of the heading', only: (p) => text(p['label']) !== '' },
      collapsible: { kind: 'toggle', label: 'The heading opens and closes it', only: (p) => text(p['label']) !== '' },
      currentLabel: { kind: 'toggle', label: 'Show current place when closed', only: (p) => !!text(p['label']) && flag(p['collapsible']) && !flag(p['railMenu']) },
      hideCurrent: { kind: 'toggle', label: 'Hide current place on the closed group and rail', only: (p) => !!text(p['label']) && flag(p['railMenu']) },
      railMenu: { kind: 'toggle', label: 'One searchable menu on the rail', only: (p) => text(p['label']) !== '' },
      items: { kind: 'slot', label: 'Places', takes: 'group' },
    },
    fresh: { label: '', icon: 'tag', collapsible: false, items: [] },
    build: (p, ctx) => {
      const label = text(p['label'])
      const menu = !!label && flag(p['railMenu'])
      const folds = !!label && flag(p['collapsible'])
      return h('SidebarGroup', {
        label: label || undefined, icon: label ? icon(p['icon']) : undefined,
        collapsible: folds || undefined, rail: menu ? 'menu' : undefined,
        currentLabel: menu ? (flag(p['hideCurrent']) ? false : undefined) : (folds && flag(p['currentLabel'])) || undefined,
      }, ctx.spread('items', 'flex flex-col gap-0.5'))
    },
  },
  NavItem: {
    label: 'Place',
    icon: 'inbox',
    group: 'Navigation',
    about: 'A row of the sidebar: an icon, a name, a count. A place, not an action.',
    into: ['group'],
    fields: {
      label: { kind: 'text', label: 'Name' },
      icon: { kind: 'icon', label: 'Icon' },
      count: { kind: 'number', label: 'Count', min: 0 },
      railIndicator: { kind: 'toggle', label: 'Keep a dot on the rail', only: (p) => number(p['count']) > 0 },
      action: { kind: 'action', label: 'Goes to' },
    },
    fresh: { label: 'Inbox', icon: 'inbox', count: 0, action: 'none' },
    build: (p, ctx) => {
      const count = number(p['count'])
      return h('NavItem', { current: ctx.current(p['action']), icon: icon(p['icon']), railIndicator: count > 0 && flag(p['railIndicator']) ? true : undefined, end: count > 0 ? h('Count', { value: count, label: count === 1 ? 'item' : 'items', reserve: true }) : undefined, onClick: handler(ctx.act(p['action'])) }, text(p['label'], 'Place'))
    },
  },

  /* ——— Layout ——— */
  Disclosure: {
    label: 'Disclosure',
    icon: 'chevron',
    group: 'Layout',
    about: 'Optional details under a named row. Leave prices, required inputs and recovery actions visible.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Heading' },
      summary: { kind: 'text', label: 'Summary' },
      summaryWhen: {
        kind: 'select', label: 'Show summary', only: p => !!text(p['summary']).trim(),
        options: [['theme', 'Theme default'], ['always', 'Always'], ['closed', 'Only when closed']],
      },
      collapseBelow: { kind: 'number', label: 'Show inline from this width (px, 0 to always fold)', min: 0 },
      defaultOpen: { kind: 'toggle', label: 'Open at the start' },
      items: { kind: 'slot', label: 'Details', takes: 'content' },
    },
    fresh: { label: 'More options', summaryWhen: 'theme', items: [] },
    build: (p, ctx) => {
      const summary = text(p['summary']).trim()
      const mode = oneOf(p['summaryWhen'], ['theme', 'always', 'closed'] as const)
      const width = number(p['collapseBelow'])
      return h('Disclosure', {
        label: text(p['label']) || 'More options', summary: summary || undefined, summaryWhen: summary && mode !== 'theme' ? mode : undefined,
        collapseBelow: width > 0 ? width : undefined, defaultOpen: flag(p['defaultOpen']) || undefined, revealErrors: true,
      }, ctx.box('items', 'Column', { gap: 'sm' }))
    },
  },
  Stack: {
    label: 'Column',
    icon: 'column',
    group: 'Layout',
    about: 'Components one under the other, a step of the spacing scale apart.',
    into: ['content'],
    fields: { gap: { kind: 'choice', label: 'Space between', options: GAP_OPTIONS }, items: { kind: 'slot', label: 'Components', takes: 'content' } },
    fresh: { gap: 'lg', items: [] },
    build: (p, ctx) => ctx.box('items', 'Column', { gap: gapOf(p['gap']) }),
  },
  Row: {
    label: 'Row',
    icon: 'moveRight',
    group: 'Layout',
    about: 'Components side by side; they wrap to a new line where there is no room.',
    into: ['content'],
    fields: {
      gap: { kind: 'choice', label: 'Space between', options: GAP_OPTIONS },
      align: { kind: 'choice', label: 'Along the row', options: [['start', 'Start'], ['center', 'Centre'], ['end', 'End'], ['between', 'Apart']] },
      items: { kind: 'slot', label: 'Components', takes: 'content' },
    },
    fresh: { gap: 'sm', align: 'start', items: [] },
    build: (p, ctx) => {
      const align = oneOf(p['align'], ['start', 'center', 'end', 'between'] as const)
      return ctx.box('items', 'Cluster', { gap: gapOf(p['gap']) === 'sm' ? undefined : gapOf(p['gap']), justify: align === 'start' ? undefined : align })
    },
  },
  Grid: {
    label: 'Grid',
    icon: 'layout',
    group: 'Layout',
    about: 'Columns that become one where the place is narrow.',
    into: ['content'],
    fields: { columns: { kind: 'choice', label: 'Maximum columns', options: [['2', '2'], ['3', '3'], ['4', '4']] }, compact: { kind: 'toggle', label: 'Small covers on phones' }, items: { kind: 'slot', label: 'Components', takes: 'content' } },
    fresh: { columns: '2', items: [] },
    build: (p, ctx) => ctx.box('items', 'Grid', { min: p['compact'] ? 'xs' : COLUMNS[oneOf(p['columns'], ['2', '3', '4'] as const)], maxColumns: Number(oneOf(p['columns'], ['2', '3', '4'] as const)), gap: 'lg' }),
  },
  Card: {
    label: 'Card',
    icon: 'layout',
    group: 'Layout',
    about: 'A raised surface that holds components, with a subtle shadow and no border.',
    into: ['content'],
    fields: {
      material: MATERIAL_FIELD,
      pad: { kind: 'choice', label: 'Padding', options: [['sm', '8'], ['md', '16'], ['lg', '24']] },
      items: { kind: 'slot', label: 'Components', takes: 'content' },
    },
    fresh: { material: 'solid', pad: 'md', items: [] },
    build: (p, ctx) => ctx.box('items', 'Card', { tint: surfaceTint(p), pad: PADS[oneOf(p['pad'], ['md', 'sm', 'lg'] as const)] === 'lg' ? undefined : PADS[oneOf(p['pad'], ['md', 'sm', 'lg'] as const)] }),
  },
  Panel: {
    label: 'Panel',
    icon: 'layout',
    group: 'Layout',
    about: 'A titled part of the content, as in Xiox: a heading with a quieter line beside it, and a body under it.',
    into: ['content'],
    fields: {
      material: MATERIAL_FIELD,
      title: { kind: 'text', label: 'Title' },
      subtitle: { kind: 'text', label: 'Line beside it', placeholder: '12 items · 3 selected' },
      items: { kind: 'slot', label: 'Body', takes: 'content' },
    },
    fresh: { material: 'solid', title: 'Items', subtitle: '', items: [] },
    box: () => `${BOX} min-h-0 flex-1`,
    build: (p, ctx) => h('Panel', { tint: surfaceTint(p), title: text(p['title'], 'Panel'), subtitle: text(p['subtitle']) || undefined }, ctx.box('items', 'Column', { gap: 'md', pad: 'lg' })),
  },
  Divider: {
    label: 'Line',
    icon: 'minus',
    group: 'Layout',
    about: 'A line between two groups.',
    into: ['content'],
    fields: {},
    fresh: {},
    build: () => h('Separator'),
  },

  /* ——— Text ——— */
  Heading: {
    label: 'Heading',
    icon: 'font',
    group: 'Text',
    about: 'The title of a page, a section or a card.',
    into: ['content'],
    fields: { text: { kind: 'text', label: 'Text' }, level: { kind: 'choice', label: 'Of', options: [['display', 'A cover'], ['page', 'A page'], ['section', 'A section'], ['card', 'A card'], ['small', 'A dialog']] } },
    fresh: { text: 'Today', level: 'section' },
    build: (p) => {
      const size = oneOf(p['level'], ['section', 'page', 'card', 'small', 'display'] as const)
      return h('Heading', { size: size === 'section' ? undefined : size }, text(p['text'], 'Heading'))
    },
  },
  Text: {
    label: 'Text',
    icon: 'quote',
    group: 'Text',
    about: 'A paragraph: body text, or a quieter line under a title.',
    into: ['content'],
    fields: {
      text: { kind: 'area', label: 'Text' },
      tone: { kind: 'choice', label: 'Tone', options: [['soft', 'Body'], ['ink', 'Ink'], ['mute', 'Quiet'], ['note', 'Small'], ['caption', 'Caption']] },
    },
    fresh: { text: 'A sentence that says what this is for.', tone: 'soft' },
    build: (p) => {
      const tone = oneOf(p['tone'], ['soft', 'ink', 'mute', 'note', 'caption'] as const)
      return h('Text', { as: 'p', variant: TONES[tone === 'mute' && p['size'] === 'xs' ? 'note' : tone] }, text(p['text']))
    },
  },
  Markdown: {
    label: 'Formatted text',
    icon: 'bulletList',
    group: 'Text',
    about: 'Text with bold, lists and check boxes, written as Markdown.',
    into: ['content'],
    fields: { text: { kind: 'area', label: 'Markdown' } },
    fresh: { text: '**Before the call**\n\n- Read the quote\n- Check the two numbers on page 3' },
    build: (p) => h('MarkdownBlocks', { text: text(p['text']) }),
  },
  HtmlFileViewer: {
    label: 'HTML file viewer',
    icon: 'code',
    group: 'Text',
    about: 'Inspect HTML source or preview it with scripts and external resources blocked.',
    into: ['content'],
    fields: {
      fileName: { kind: 'text', label: 'File name' },
      html: { kind: 'area', label: 'HTML' },
      defaultMode: { kind: 'choice', label: 'Initial view', options: [['preview', 'Preview'], ['source', 'Source']] },
    },
    fresh: { fileName: 'agenda.html', html: '<h1>Open studio</h1>\n<p>Saturday, 10 am to 4 pm</p>', defaultMode: 'preview' },
    build: p => h('HtmlFileViewer', {
      fileName: text(p['fileName']), html: text(p['html']),
      defaultMode: oneOf(p['defaultMode'], ['preview', 'source'] as const),
    }),
  },

  /* ——— Actions ——— */
  Button: {
    label: 'Button',
    icon: 'check',
    group: 'Actions',
    about: 'An action. At most one solid primary per region. Other actions use outline or ghost.',
    into: ['content', 'actions'],
    fields: {
      label: { kind: 'text', label: 'Label' },
      variant: { kind: 'select', label: 'Look', options: BUTTON_VARIANTS },
      size: { kind: 'choice', label: 'Size', options: [['default', 'Regular'], ['sm', 'Small']] },
      icon: { kind: 'icon', label: 'Icon' },
      actionDisplay: { kind: 'choice', label: 'Display', options: [['theme', 'Inherit'], ['icons', 'Icon only'], ['both', 'Icon + label'], ['labels', 'Label only']], only: (p) => Boolean(icon(p['icon'])) },
      wide: { kind: 'toggle', label: 'As wide as its place' },
      effect: { kind: 'choice', label: 'Feedback', options: [['none', 'Standard'], ['morph', 'Morph'], ['hold', 'Hold to confirm']] },
      glass: { kind: 'choice', label: 'Glass (over media)', options: [['none', 'Off'], ['auto', 'Auto'], ['clear', 'Clear'], ['blur', 'Blur'], ['frosted', 'Frosted'], ['light', 'Light'], ['dark', 'Dark']] },
      disabledReason: { kind: 'text', label: 'Disabled reason', placeholder: 'Optional tooltip explaining why' },
      action: ACTION,
      said: SAID,
    },
    fresh: { label: 'Save', variant: 'default', size: 'default', icon: NO_ICON, actionDisplay: 'theme', wide: false, effect: 'none', glass: 'none', disabledReason: '', action: 'none', said: '' },
    box: (p) => (flag(p['wide']) ? BOX : `${BOX} w-fit`),
    build: (p, ctx) => {
      const variant = oneOf(p['variant'], ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const)
      const effect = oneOf(p['effect'], ['none', 'morph', 'hold'] as const)
      const glass = oneOf(p['glass'], ['none', 'auto', 'clear', 'blur', 'frosted', 'light', 'dark'] as const)
      const display = oneOf(p['actionDisplay'], ['theme', 'icons', 'both', 'labels'] as const)
      const drawn = icon(p['icon'])
      const disabledReason = text(p['disabledReason']) || undefined
      const trigger = handler(ctx.act(p['action'], p['said']))
      const button = h(
        'Button',
        {
          variant: variant === 'default' ? undefined : variant,
          size: p['size'] === 'sm' ? 'sm' : undefined,
          icon: drawn,
          actionDisplay: drawn && display !== 'theme' ? display : undefined,
          morph: effect === 'morph' ? true : undefined,
          hold: effect === 'hold' ? true : undefined,
          glass: glass === 'none' ? undefined : glass === 'auto' ? true : glass,
          disabled: disabledReason ? true : waits(p, ctx),
          disabledReason,
          onAction: effect === 'none' ? undefined : trigger,
          onClick: effect === 'none' ? trigger : undefined,
        },
        text(p['label'], 'Button'),
      )
      return flag(p['wide']) ? button : own(button)
    },
  },
  SlideConfirm: {
    label: 'Slide to confirm',
    icon: 'moveRight',
    group: 'Actions',
    about: 'A slide-to-confirm track for deliberate commitments without a modal dialog.',
    into: ['content', 'actions'],
    fields: {
      label: { kind: 'text', label: 'Prompt' },
      confirmedLabel: { kind: 'text', label: 'After confirming' },
      variant: { kind: 'choice', label: 'Look', options: [['default', 'Accent'], ['destructive', 'Delete']] },
      action: ACTION,
      said: SAID,
    },
    fresh: { label: 'Slide to confirm', confirmedLabel: 'Confirmed', variant: 'default', action: 'say', said: 'Confirmed' },
    build: (p, ctx) => {
      const variant = oneOf(p['variant'], ['default', 'destructive'] as const)
      return h('SlideToConfirm', {
        label: text(p['label'], 'Slide to confirm'),
        confirmedLabel: text(p['confirmedLabel']) || undefined,
        variant: variant === 'default' ? undefined : variant,
        onConfirm: handler(ctx.act(p['action'], p['said'])),
      })
    },
  },
  SpeedDial: {
    label: 'Speed dial',
    icon: 'plus',
    group: 'Actions',
    about: 'An expandable + button that fans out 2–5 quick actions.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Accessible name' },
      variant: { kind: 'choice', label: 'Look', options: [['outline', 'Outline'], ['default', 'Solid']] },
      radial: { kind: 'toggle', label: 'Radial menu' },
      direction: { kind: 'choice', label: 'Opens', options: [['up', 'Up'], ['down', 'Down']] },
      entries: {
        kind: 'rows',
        label: 'Actions (2–5)',
        named: 'label',
        of: {
          label: { kind: 'text', label: 'Label' },
          icon: { kind: 'icon', label: 'Icon' },
          action: ACTION,
          said: SAID,
        },
        fresh: { label: 'New note', icon: 'rename', action: 'say', said: 'Opened' },
      },
    },
    fresh: {
      label: 'Quick actions',
      variant: 'outline',
      direction: 'up',
      entries: [
        { label: 'Write note', icon: 'rename', action: 'say', said: 'New note' },
        { label: 'Attach file', icon: 'attach', action: 'say', said: 'Attach file' },
      ],
    },
    box: () => `${BOX} w-fit`,
    build: (p, ctx) => {
      const variant = oneOf(p['variant'], ['outline', 'default'] as const)
      const direction = oneOf(p['direction'], ['up', 'down'] as const)
      const seen = new Set<string>()
      const built = list(p['entries'])
        .slice(0, 5)
        .map((row, at) => {
          const lbl = text(row['label'], 'Action')
          const base = slug(lbl, `action-${at + 1}`)
          let id = base
          for (let n = 2; seen.has(id); n++) id = `${base}-${n}`
          seen.add(id)
          const rawIcon = row['icon']
          const iconId: IconName = typeof rawIcon === 'string' && rawIcon !== NO_ICON && (ICON_NAMES as readonly string[]).includes(rawIcon) ? (rawIcon as IconName) : 'plus'
          const onSelect = handler(ctx.act(row['action'], row['said'])) ?? NOTHING
          return { id, label: lbl, icon: iconId, onSelect }
        })
      const itemsExpr: Expr = built.length === 0
        ? { $expr: '[]', run: () => [] }
        : {
            $expr: `[\n${built.map((item) => `  { id: ${lit(item.id)}, label: ${lit(item.label)}, icon: ${lit(item.icon)}, onSelect: ${item.onSelect.$expr} },`).join('\n')}\n]`,
            run: (scope) => built.map((item) => ({ id: item.id, label: item.label, icon: item.icon, onSelect: item.onSelect.run(scope) as () => void })),
          }
      return own(
        h('SpeedDial', {
          radial: flag(p.radial) || undefined,
          label: text(p['label'], 'Quick actions'),
          variant: variant === 'default' ? undefined : variant,
          direction: direction === 'up' ? undefined : direction,
          items: itemsExpr,
        }),
      )
    },
  },

  /* ——— Fields ——— */
  Field: {
    label: 'Field',
    icon: 'rename',
    group: 'Fields',
    about: 'A field with its label above it, and a sentence under it if it needs one.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Label' },
      kind: { kind: 'select', label: 'Holds', options: [['text', 'Text'], ['area', 'Several lines'], ['email', 'An address'], ['number', 'A number'], ['password', 'A password'], ['search', 'A search'], ['tel', 'A phone number'], ['url', 'A link']] },
      placeholder: { kind: 'text', label: 'Placeholder' },
      help: { kind: 'text', label: 'Sentence under it' },
      required: { kind: 'toggle', label: 'Required' },
    },
    fresh: { label: 'Name', kind: 'text', placeholder: '', help: '', required: false },
    build: (p) => {
      const kind = oneOf(p['kind'], ['text', 'area', 'email', 'number', 'password', 'search', 'tel', 'url'] as const)
      const placeholder = text(p['placeholder']) || undefined
      const control = kind === 'area' ? h('Textarea', { placeholder }) : h('Input', { type: kind === 'text' ? undefined : kind, placeholder, autoComplete: 'off' })
      return h('FormField', { label: text(p['label'], 'Field'), help: text(p['help']) || undefined, required: flag(p['required']) ? true : undefined }, control)
    },
  },
  Choice: {
    label: 'Select',
    icon: 'chevronDown',
    group: 'Fields',
    about: 'One of many, in a list that opens. For a few choices use a segment control.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Label' },
      options: { kind: 'rows', label: 'Choices', named: 'label', fresh: { label: 'Choice' },
        of: { label: { kind: 'text', label: 'Name' }, tags: { kind: 'text', label: 'Tags, comma separated' } } },
    },
    fresh: { label: 'Project', options: [{ label: 'Home' }, { label: 'Work' }, { label: 'Clients' }] },
    build: (p, ctx) => {
      const rows = list(p['options'])
      const options = named(rows).map((option, i) => {
        const tags = text(rows[i]?.['tags']).split(',').map(tag => tag.trim()).filter(Boolean)
        return tags.length ? { ...option, tags: [...new Set(tags)] } : option
      })
      const chosen = ctx.state('choice', options[0]?.value ?? '')
      return h('FormField', { label: text(p['label'], 'Choice') }, h('Select', { options: json(options), value: chosen.value, onValueChange: chosen.set }))
    },
  },
  Day: {
    label: 'Date',
    icon: 'date',
    group: 'Fields',
    about: 'A day, chosen from a calendar. On a phone the calendar is a sheet at the foot.',
    into: ['content'],
    fields: { label: { kind: 'text', label: 'Label' } },
    fresh: { label: 'Due date' },
    build: (p, ctx) => {
      const day = ctx.state('day', null, 'string | null')
      return h('FormField', { label: text(p['label'], 'Date') }, h('DateField', { value: day.value, onChange: day.set }))
    },
  },
  Check: {
    label: 'Check box',
    icon: 'check',
    group: 'Fields',
    about: 'One thing that is done or not, with its words beside it.',
    into: ['content'],
    fields: { label: { kind: 'text', label: 'Words' }, on: { kind: 'toggle', label: 'Checked at the start' } },
    fresh: { label: 'Print the contract', on: false },
    build: (p) => {
      const label = text(p['label'], 'Done')
      return h('Checkbox', { label, defaultChecked: flag(p['on']) ? true : undefined })
    },
  },
  Segment: {
    label: 'Segment control',
    icon: 'more',
    group: 'Fields',
    about: 'One of a few choices, all in sight.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name, for screen readers' },
      options: { kind: 'rows', label: 'Choices', named: 'label', of: { label: { kind: 'text', label: 'Name' } }, fresh: { label: 'Choice' } },
      wide: { kind: 'toggle', label: 'As wide as its place' },
    },
    fresh: { label: 'When', options: [{ label: 'Today' }, { label: 'Tomorrow' }, { label: 'No date' }], wide: false },
    box: (p) => (flag(p['wide']) ? BOX : `${BOX} w-fit`),
    build: (p, ctx) => {
      const options = named(p['options'])
      const wide = flag(p['wide'])
      const chosen = ctx.state('choice', options[0]?.value ?? '')
      return h('ToggleGroup', { 'aria-label': text(p['label'], 'Choice'), value: chosen.value, onValueChange: chosen.set, fill: wide ? true : undefined }, options.map((option) => h('ToggleGroupItem', { value: option.value }, option.label)))
    },
  },
  Setting: {
    label: 'Setting row',
    icon: 'settings',
    group: 'Fields',
    about: 'A choice of a settings page: its name at the start, its control at the end. It takes effect at once.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name' },
      about: { kind: 'text', label: 'Line under it' },
      detailsLabel: { kind: 'text', label: 'Optional details heading' },
      detailsBody: { kind: 'text', label: 'Details', only: (p) => !!text(p['detailsLabel']) },
      control: { kind: 'choice', label: 'Control', options: [['switch', 'A switch'], ['segment', 'A few choices'], ['more', 'Opens more']] },
      on: { kind: 'toggle', label: 'On at the start', only: (p) => (p['control'] ?? 'switch') === 'switch' },
      bouncy: { kind: 'toggle', label: 'Bouncy spring (Rich motion)', only: (p) => (p['control'] ?? 'switch') === 'switch' },
      options: { kind: 'rows', label: 'Choices', named: 'label', of: { label: { kind: 'text', label: 'Name' } }, fresh: { label: 'Choice' }, only: (p) => p['control'] === 'segment' },
      action: { ...ACTION, only: (p) => p['control'] === 'more' },
    },
    fresh: { label: 'Reminders', about: '', control: 'switch', on: true, bouncy: false, options: [{ label: 'Light' }, { label: 'Dark' }], action: 'none' },
    build: (p, ctx) => {
      const label = text(p['label'], 'Setting')
      const heading = text(p['detailsLabel']).trim()
      const body = text(p['detailsBody']).trim()
      const details = heading && body ? json({ label: heading, children: body }) : undefined
      const about = text(p['about'])
      const control = oneOf(p['control'], ['switch', 'segment', 'more'] as const)
      const description = about || undefined
      // A row that opens more is a button as a whole; it does something only where its action does.
      if (control === 'more') return h('SettingRow', { label, description, details, onClick: handler(ctx.act(p['action'])) ?? NOTHING })
      if (control === 'segment') {
        const options = named(p['options'])
        const chosen = ctx.state('setting', options[0]?.value ?? '')
        return h('SettingRow', { label, description, details, control: h('ToggleGroup', { 'aria-label': label, value: chosen.value, onValueChange: chosen.set }, options.map((option) => h('ToggleGroupItem', { value: option.value }, option.label))) })
      }
      return h('SettingRow', { label, description, details, control: h('Switch', { 'aria-label': label, defaultChecked: flag(p['on']) ? true : undefined, bouncy: flag(p['bouncy']) ? true : undefined }) })
    },
  },
  PinCode: {
    label: 'Verification code',
    icon: 'lock',
    group: 'Fields',
    about: 'Segmented code cells for SMS/email OTP or PIN entry with shake-on-error recoil.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Label' },
      length: { kind: 'choice', label: 'Digits', options: [['4', '4'], ['6', '6'], ['8', '8']] },
      mask: { kind: 'toggle', label: 'Mask digits (PIN)' },
      action: ACTION,
      said: SAID,
    },
    fresh: { label: 'Verification code', length: '6', mask: false, action: 'say', said: 'Code verified' },
    build: (p, ctx) => {
      const len = Number(oneOf(p['length'], ['6', '4', '8'] as const))
      const code = ctx.state('code', '')
      return h('PinInput', {
        label: text(p['label'], 'Verification code'),
        length: len === 6 ? undefined : len,
        mask: flag(p['mask']) ? true : undefined,
        value: code.value,
        onValueChange: code.set,
        onComplete: handler(ctx.act(p['action'], p['said'])),
      })
    },
  },

  /* ——— Data ——— */
  List: {
    label: 'List',
    icon: 'all',
    group: 'Data',
    about: 'Things to read and act on: a title, a line under it, a fact at the end, a dot for what is not read.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name, for screen readers' },
      rows: {
        kind: 'rows',
        label: 'Rows',
        named: 'title',
        of: { title: { kind: 'text', label: 'Title' }, line: { kind: 'text', label: 'Line under it' }, fact: { kind: 'text', label: 'Fact at the end' }, unread: { kind: 'toggle', label: 'Not read yet' } },
        fresh: { title: 'A new row', line: '', fact: '', unread: false },
      },
      chosen: { kind: 'toggle', label: 'A press chooses the row' },
      copyTitle: { kind: 'toggle', label: 'Copy button on each row' },
      rowActions: {
        kind: 'select', label: 'Row actions', only: p => flag(p['copyTitle']),
        options: [['theme', 'Theme default'], ['visible', 'Always visible'], ['contextual', 'On hover or focus']],
      },
      action: ACTION,
    },
    fresh: {
      label: 'Messages',
      rows: [
        { title: 'Kitchen quote, second version', line: 'Marta Riva', fact: '09:42', unread: true },
        { title: 'Receipt of the waste tax', line: 'City of Bergamo', fact: '08:15', unread: false },
        { title: 'Photos of Tuesday’s survey', line: 'Luca Ferri', fact: 'Mon', unread: false },
      ],
      chosen: true,
      action: 'none',
    },
    build: (p, ctx) => {
      const rows = list(p['rows'])
      const dots = rows.some((row) => flag(row['unread']))
      const copy = flag(p['copyTitle'])
      const actions = oneOf(p['rowActions'], ['theme', 'visible', 'contextual'] as const)
      const row = flag(p['chosen']) ? ctx.state('row', 0) : null
      const press = ctx.act(p['action'])
      return h(
        'ItemList',
        { 'aria-label': text(p['label'], 'List') },
        rows.map((r, at) =>
          h('ItemRow', {
            title: text(r['title'], 'Row'),
            description: text(r['line']) || undefined,
            meta: text(r['fact']) || undefined,
            unread: dots ? flag(r['unread']) : undefined,
            actions: copy ? h('CopyButton', { value: text(r['title'], 'Row'), label: 'Copy ' + text(r['title'], 'Row') }) : undefined,
            contextualActions: copy && actions !== 'theme' ? actions === 'contextual' : undefined,
            current: row ? equals(row.name, at) : undefined,
            onClick: handler(row ? call(row.setter, at) : undefined, press),
          }),
        ),
      )
    },
  },
  Board: {
    label: 'Board',
    icon: 'structure',
    group: 'Data',
    about: 'Work that moves through stages: lanes on the quiet fill, cards raised with the smallest shadow.',
    into: ['content'],
    fields: {
      lanes: { kind: 'rows', label: 'Lanes', named: 'name', of: { name: { kind: 'text', label: 'Name' }, cards: { kind: 'area', label: 'Cards, one on each line' } }, fresh: { name: 'Lane', cards: 'A card' } },
    },
    fresh: { lanes: [{ name: 'To do', cards: 'Renew the identity card\nBook the train to Rome' }, { name: 'Doing', cards: 'Draft of the quote' }, { name: 'Done', cards: 'Pay the waste tax' }] },
    // The lanes are as many columns as the width holds; on a narrow one they go one under the other.
    build: (p) =>
      h(
        'Grid',
        { min: 'sm' },
        list(p['lanes']).map((lane) => {
          const name = text(lane['name'], 'Lane')
          const cards = text(lane['cards']).split('\n').map((card) => card.trim()).filter(Boolean)
          return h(
            'Column',
            { as: 'section', 'aria-label': name, gap: 'sm' },
            h('Cluster', { gap: 'sm' }, h('Text', { variant: 'strong' }, name), h('Count', { value: cards.length, label: cards.length === 1 ? 'card' : 'cards' })),
            cards.map((card) => h('Card', { pad: 'sm' }, card)),
          )
        }),
      ),
  },
  Empty: {
    label: 'Empty state',
    icon: 'info',
    group: 'Data',
    about: 'What a list says when there is nothing in it, with the way to add.',
    into: ['content'],
    fields: { title: { kind: 'text', label: 'Title' }, about: { kind: 'text', label: 'Sentence' }, button: { kind: 'text', label: 'Button', placeholder: 'No button' }, action: { ...ACTION, only: (p) => text(p['button']) !== '' }, said: { ...SAID, only: (p) => text(p['button']) !== '' && p['action'] === 'say' } },
    fresh: { title: 'Nothing here', about: 'Add the first one with the plus in the bar.', button: '', action: 'none', said: '' },
    build: (p, ctx) => {
      const label = text(p['button'])
      return h('Empty', { fill: true, title: text(p['title'], 'Nothing here'), description: text(p['about']) || undefined, action: label ? h('Button', { variant: 'outline', onClick: handler(ctx.act(p['action'], p['said'])) }, label) : undefined })
    },
  },
  Person: {
    label: 'Person',
    icon: 'account',
    group: 'Data',
    about: 'An avatar with the initials, a name and a line under it.',
    into: ['content'],
    fields: { name: { kind: 'text', label: 'Name' }, line: { kind: 'text', label: 'Line under it' } },
    fresh: { name: 'Marta Riva', line: 'marta.riva@example.com' },
    build: (p) => {
      const who = text(p['name'], 'Someone')
      const line = text(p['line'])
      return h('Cluster', { gap: 'md', wrap: false }, h('Avatar', { name: who, size: 'sm', decorative: true }), h('Column', { gap: 'xs' }, h('Text', { variant: 'strong' }, who), line ? h('Text', { variant: 'note' }, line) : null))
    },
  },
  BarList: {
    label: 'Bar list',
    icon: 'stats',
    group: 'Data',
    about: 'Ranked horizontal bars with inline labels and tabular figures.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name, for screen readers' },
      rows: {
        kind: 'rows',
        label: 'Items',
        named: 'label',
        of: { label: { kind: 'text', label: 'Label' }, value: { kind: 'number', label: 'Value', min: 0 } },
        fresh: { label: 'Item', value: 120 },
      },
      share: { kind: 'toggle', label: 'Show share (%)' },
    },
    fresh: {
      label: 'Top pages',
      rows: [
        { label: '/docs/getting-started', value: 1420 },
        { label: '/docs/components', value: 980 },
        { label: '/docs/themes', value: 610 },
      ],
      share: true,
    },
    build: (p) => {
      const items = list(p['rows']).map((r) => ({ label: text(r['label'], 'Item'), value: Math.max(0, number(r['value'], 0)) }))
      return h('BarList', { 'aria-label': text(p['label'], 'Ranked items'), items: json(items), showShare: flag(p['share']) || undefined })
    },
  },
  CategoryBar: {
    label: 'Category bar',
    icon: 'stats',
    group: 'Data',
    about: 'A segmented proportion or threshold bar with an optional reading pin.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name, for screen readers' },
      segments: {
        kind: 'rows',
        label: 'Segments',
        named: 'label',
        of: { label: { kind: 'text', label: 'Name' }, value: { kind: 'number', label: 'Value', min: 0 } },
        fresh: { label: 'Segment', value: 25 },
      },
      labels: { kind: 'toggle', label: 'Show scale ticks' },
    },
    fresh: {
      label: 'Storage breakdown',
      segments: [
        { label: 'Documents', value: 42 },
        { label: 'Media', value: 28 },
        { label: 'Backups', value: 16 },
      ],
      labels: true,
    },
    build: (p) => {
      const segments = list(p['segments']).map((s) => ({ label: text(s['label'], 'Segment'), value: Math.max(0, number(s['value'], 0)) }))
      return h('CategoryBar', { 'aria-label': text(p['label'], 'Breakdown'), segments: json(segments), showLabels: flag(p['labels']) || undefined })
    },
  },
  Tracker: {
    label: 'Tracker',
    icon: 'now',
    group: 'Status',
    about: 'A single-row temporal status and uptime strip across checks or days.',
    into: ['content'],
    fields: {
      title: { kind: 'text', label: 'Service name' },
      summary: { kind: 'text', label: 'Summary' },
      slots: {
        kind: 'rows',
        label: 'Intervals',
        named: 'label',
        of: {
          label: { kind: 'text', label: 'Label' },
          status: { kind: 'choice', label: 'Status', options: [['ok', 'Operational'], ['degraded', 'Degraded'], ['down', 'Outage'], ['empty', 'No data']] },
        },
        fresh: { label: 'Day', status: 'ok' },
      },
    },
    fresh: {
      title: 'API Gateway',
      summary: '99.8% uptime',
      slots: [
        { label: 'Mon', status: 'ok' },
        { label: 'Tue', status: 'ok' },
        { label: 'Wed', status: 'degraded' },
        { label: 'Thu', status: 'ok' },
        { label: 'Fri', status: 'ok' },
        { label: 'Sat', status: 'ok' },
        { label: 'Sun', status: 'ok' },
      ],
    },
    build: (p) => {
      const title = text(p['title'], 'Service')
      const summary = text(p['summary'])
      const data = list(p['slots']).map((s) => ({
        label: text(s['label'], 'Slot'),
        status: oneOf(s['status'], ['ok', 'degraded', 'down', 'empty'] as const),
      }))
      return h('Tracker', { 'aria-label': title, title, summary: summary || undefined, data: json(data) })
    },
  },

  /* ——— Status ——— */
  Label: {
    label: 'Badge',
    icon: 'tag',
    group: 'Status',
    about: 'A short label. Never a count, never in the accent.',
    into: ['content', 'bar', 'status'],
    fields: { text: { kind: 'text', label: 'Text' }, look: { kind: 'choice', label: 'Look', options: [['secondary', 'Quiet'], ['default', 'Solid'], ['outline', 'Outline']] } },
    fresh: { text: 'Preview', look: 'secondary' },
    box: () => `${BOX} w-fit shrink-0`,
    build: (p) => own(h('Badge', { variant: oneOf(p['look'], ['secondary', 'default', 'outline'] as const) }, text(p['text'], 'Label'))),
  },
  Progress: {
    label: 'Progress',
    icon: 'now',
    group: 'Status',
    about: 'How far a task is: a bar, a ring or blocks. It says its word when done.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'What is progressing' },
      shape: { kind: 'choice', label: 'Shape', options: [['bar', 'Bar'], ['ring', 'Ring'], ['blocks', 'Blocks']] },
      value: { kind: 'number', label: 'How far, in a hundred', min: 0, max: 100 },
    },
    fresh: { label: 'Upload', shape: 'bar', value: 40 },
    build: (p) => {
      const shape = oneOf(p['shape'], ['bar', 'ring', 'blocks'] as const)
      const value = Math.min(100, Math.max(0, number(p['value'], 40)))
      const label = text(p['label'], 'Progress')
      if (shape === 'blocks') return h('ProgressSegments', { 'aria-label': label, value: Math.round(value / 10), showValue: true })
      return h(shape === 'ring' ? 'ProgressRing' : 'Progress', { 'aria-label': label, value, showValue: true })
    },
  },
  Path: {
    label: 'Steps',
    icon: 'listOrdered',
    group: 'Status',
    about: 'The stages of a task as a path: what is done, where the user is, what is left.',
    into: ['content'],
    fields: {
      label: { kind: 'text', label: 'Name, for screen readers' },
      steps: { kind: 'rows', label: 'Steps', named: 'label', of: { label: { kind: 'text', label: 'Name' }, about: { kind: 'text', label: 'What it asks' } }, fresh: { label: 'Step', about: '' } },
      at: { kind: 'number', label: 'The user is on step', min: 1 },
      row: { kind: 'toggle', label: 'In a row' },
    },
    fresh: { label: 'Signup', steps: [{ label: 'Account', about: 'An address and a password' }, { label: 'Plan', about: '' }, { label: 'Confirm', about: '' }], at: 2, row: false },
    build: (p) => {
      const steps = list(p['steps']).map((step) => ({ label: text(step['label'], 'Step'), ...(text(step['about']) ? { description: text(step['about']) } : {}) }))
      const row = flag(p['row'])
      return h('Steps', { 'aria-label': text(p['label'], 'Steps'), steps: json(steps), current: Math.max(0, Math.round(number(p['at'], 1)) - 1), orientation: row ? 'horizontal' : undefined })
    },
  },

  /* ——— The status row and the strip at the foot ——— */
  FootText: {
    label: 'Fact',
    icon: 'info',
    group: 'Status',
    about: 'A fact in the status row or in the strip at the foot: the last result, the state of the service, a count.',
    into: ['status', 'footer'],
    fields: { text: { kind: 'text', label: 'Text' } },
    fresh: { text: 'Connected' },
    box: () => 'flex shrink-0',
    build: (p) => h('Text', null, text(p['text'], 'Connected')),
  },
  KeyHint: {
    label: 'Key and word',
    icon: 'rename',
    group: 'Status',
    about: 'A key that works now, as plain text, and what it does. Hidden on a phone.',
    into: ['footer', 'content'],
    fields: { keys: { kind: 'text', label: 'Key' }, word: { kind: 'text', label: 'What it does' } },
    fresh: { keys: 'Z', word: 'undo' },
    box: () => 'flex shrink-0',
    build: (p) => h('KeyHints', { ids: json([{ keys: text(p['keys'], 'Z'), label: text(p['word']) }]) }),
  },
  Job: {
    label: 'Job',
    icon: 'refresh',
    group: 'Status',
    about: 'A job of the whole window (an analysis, a scan), as Xiox shows it: its result, and while it runs its progress. A button set to «Run the job» starts it.',
    into: ['status'],
    fields: {
      result: { kind: 'text', label: 'Result, when it is not running', placeholder: 'Analysis done' },
      state: { kind: 'text', label: 'State while it runs', placeholder: 'Analyzing' },
      label: { kind: 'text', label: 'The job', placeholder: 'Analyzing…' },
      items: { kind: 'area', label: 'What it goes through, one on each line' },
      preview: { kind: 'toggle', label: 'Show it running on the canvas' },
    },
    fresh: { result: 'Analysis done', state: 'Analyzing', label: 'Analyzing…', items: 'System\nBrowser\nApplications', preview: false },
    box: () => 'flex min-w-0 items-center gap-3',
    // While it runs: the state, the job, the bar, how far, the item it is on (docs/patterns.md, «Progress of a task»).
    build: (p) => {
      const label = text(p['label'], 'Working…')
      const items = text(p['items']).split('\n').map((item) => item.trim()).filter(Boolean)
      const busy = name('busy')
      const running = h(
        'Fragment',
        null,
        h('Badge', { variant: 'secondary' }, text(p['state'], 'Working')),
        h('Text', { variant: 'soft' }, label),
        h('Progress', { 'aria-label': label, value: name('job'), size: 'sm', inline: true }),
        h('Text', { variant: 'strong' }, name('job'), '%'),
        items.length > 0 ? h('Text', null, itemAt(items)) : null,
      )
      return h('Fragment', null, { $when: busy, then: running }, { $when: not(busy), then: h('Text', { variant: 'soft' }, text(p['result'], 'Done')) })
    },
  },
// A passage or field owns its citation and a review owns its controls. Server adapters, token
  // measurement and per-answer vote persistence belong to the app that receives the export.
  ModelSelector: {
    label: 'Model selector', icon: 'ai', group: 'AI and documents', into: ['content'],
    about: 'Choose a model and a reasoning level.',
    fields: { models: { kind: 'rows', label: 'Models', named: 'label', fresh: { label: 'Model', levels: 'Low, High' },
      of: { label: { kind: 'text', label: 'Name' }, levels: { kind: 'text', label: 'Effort levels, comma separated' } } } },
    fresh: { models: [{ label: 'Reader', levels: 'Fast, Thorough' }, { label: 'Editor', levels: 'Quick, Balanced, Deep' }] },
    build: (p, ctx) => {
      const rows = list(p['models'])
      const models = named(rows).map((model, i) => ({ ...model, efforts: named(text(rows[i]?.['levels']).split(',').map(s => s.trim()).filter(Boolean).map(label => ({ label }))) }))
      const model = ctx.state('model', { model: models[0]?.value ?? '', effort: models[0]?.efforts[0]?.value }, '{ model: string; effort?: string }')
      return h('ModelSelector', { models: json(models), value: model.value, onValueChange: model.set })
    },
  },
  ContextMeter: {
    label: 'Context meter', icon: 'layers', group: 'AI and documents', into: ['content'],
    about: 'Show a model’s context limit and token consumption.',
    fields: { limit: { kind: 'number', label: 'Token limit', min: 1 }, segments: { kind: 'rows', label: 'Segments', named: 'label',
      fresh: { label: 'Documents', tokens: 100 }, of: { label: { kind: 'text', label: 'Name' }, tokens: { kind: 'number', label: 'Tokens', min: 0 } } } },
    fresh: { limit: 8192, segments: [{ label: 'Messages', tokens: 3200 }, { label: 'Documents', tokens: 1920 }] },
    build: p => h('ContextMeter', { limit: number(p['limit']), segments: json(list(p['segments']).map(row => ({ label: text(row['label']), tokens: number(row['tokens']) }))) }),
  },
  PromptTemplate: {
    label: 'Prompt template', icon: 'penTool', group: 'AI and documents', into: ['content'],
    about: 'Turn names in double braces into fields for a copyable prompt.',
    fields: { template: { kind: 'area', label: 'Template' } },
    fresh: { template: 'Summarize {{Document}} for {{Audience}}. Quote {{Document}} when giving figures.' },
    build: p => h('PromptTemplate', { template: text(p['template']) }),
  },
  ResponseBranches: {
    label: 'Response branches', icon: 'branch', group: 'AI and documents', into: ['content'],
    about: 'Step through alternate drafts and copy a version.',
    fields: { drafts: { kind: 'rows', label: 'Drafts', named: 'label', fresh: { label: 'Draft', text: 'New version' },
      of: { label: { kind: 'text', label: 'Name' }, text: { kind: 'area', label: 'Response' } } } },
    fresh: { drafts: [{ label: 'Short', text: 'Night Atlas launches on 16 May.' }, { label: 'Invitation', text: 'Join us on 16 May for Night Atlas.' }] },
    build: (p, ctx) => {
      const branches = list(p['drafts']).map((row, i) => ({ id: String(i), label: text(row['label']), text: text(row['text']) }))
      const branch = ctx.state('branch', '0')
      return h('ResponseBranches', { branches: json(branches), value: branch.value, onValueChange: branch.set })
    },
  },
  TokenAlternatives: {
    label: 'Token alternatives', icon: 'swap', group: 'AI and documents', into: ['content'],
    about: 'Choose a different word within a sentence.',
    fields: { start: { kind: 'text', label: 'Before' }, choices: { kind: 'text', label: 'Words, comma separated' }, end: { kind: 'text', label: 'After' } },
    fresh: { start: 'Our first edition', choices: 'includes, contains', end: '800 copies.' },
    build: (p, ctx) => {
      const choices = ctx.state('word', {}, 'Record<string, number>')
      const options = text(p['choices']).split(',').map(s => s.trim()).filter(Boolean).map(word => ({ text: word }))
      return h('TokenAlternatives', { pieces: json([text(p['start']) + ' ', { id: 'word', label: 'Word', options }, ' ' + text(p['end'])]), value: choices.value, onValueChange: choices.set })
    },
  },
  CitedAnswer: {
    label: 'Cited answer', icon: 'quote', group: 'AI and documents', into: ['content'],
    about: 'Attach numbered sources to a claim.',
    fields: { answer: { kind: 'area', label: 'Claim' }, sources: PASSAGES },
    fresh: { answer: 'The first edition contains 800 copies.', sources: [ESTIMATE] },
    build: p => {
      const sources = sourceRows(p)
      return h('CitedAnswer', { parts: json([{ text: text(p['answer']), cite: sources.map(source => source.id) }]), sources: json(sources) })
    },
  },
  DocumentSearch: {
    label: 'Document search', icon: 'search', group: 'AI and documents', into: ['content'],
    about: 'Step through literal matches in a document.',
    fields: { text: { kind: 'area', label: 'Document' }, query: { kind: 'text', label: 'Initial query' } },
    fresh: { text: ESTIMATE.text, query: 'budget' },
    build: p => h('DocumentSearch', { text: text(p['text']), defaultQuery: text(p['query']) }),
  },
  TextDiff: {
    label: 'Text differences', icon: 'split', group: 'AI and documents', into: ['content'],
    about: 'Highlight deletions and insertions between drafts.',
    fields: { before: { kind: 'area', label: 'Before' }, after: { kind: 'area', label: 'After' } },
    fresh: { before: 'The launch is on 14 May.', after: 'The launch is on 16 May.' },
    build: p => h('TextDiff', { before: text(p['before']), after: text(p['after']) }),
  },
  DocumentAssistant: {
    label: 'Document assistant', icon: 'library', group: 'AI and documents', into: ['content'],
    about: 'Choose sources and retrieve matching passages locally.',
    fields: { question: { kind: 'text', label: 'Initial search' }, sources: PASSAGES },
    fresh: { question: 'budget', sources: [ESTIMATE, { title: 'Delivery note', text: 'The shipping budget is €320. Deliver by 14 May.' }] },
    build: (p, ctx) => {
      const sources = sourceRows(p)
      const question = ctx.state('question', text(p['question']))
      const selected = ctx.state('selectedSources', sources.map(source => source.id), 'string[]')
      const result = ctx.state('sourceResult', null, "import('@acaprino/sigrid/assemblies').DocumentResult | null")
      return h('DocumentAssistant', {
        sources: json(sources), draft: question.value, onDraftChange: question.set,
        selectedIds: selected.value, onSelectedIdsChange: selected.set, result: result.value, onResultChange: result.set,
      })
    },
  },
  FileChangesReview: {
    label: 'File changes review', icon: 'file', group: 'AI and documents', into: ['content'],
    about: 'Inspect unified diffs and mark each file as reviewed.',
    fields: { files: { kind: 'rows', label: 'Files', named: 'path', fresh: { path: 'example.ts', status: 'modified', patch: '@@ -1 +1 @@\n-old\n+new' },
      of: { path: { kind: 'text', label: 'File path' }, patch: { kind: 'area', label: 'Unified diff' },
        status: { kind: 'select', label: 'Change', options: [['modified', 'Modified'], ['added', 'Added'], ['deleted', 'Deleted'], ['renamed', 'Renamed']] } } } },
    fresh: { files: fileChanges },
    build: p => h('FileChangesReview', { files: json(list(p['files']).map(row => ({
      path: text(row['path']), patch: text(row['patch']), status: oneOf(row['status'], ['modified', 'added', 'deleted', 'renamed'] as const),
    }))) }),
  },
  RevisionReview: {
    label: 'Revision review', icon: 'rename', group: 'AI and documents', into: ['content'],
    about: 'Accept or reject one change per paragraph.',
    fields: { paragraphs: { kind: 'rows', label: 'Paragraphs', named: 'before', fresh: { before: 'Draft', after: 'Revision' },
      of: { before: { kind: 'area', label: 'Original' }, after: { kind: 'area', label: 'Suggestion' } } } },
    fresh: { paragraphs: [{ before: 'The launch is on 14 May.', after: 'The launch is on 16 May.' }, { before: 'Come early.', after: 'Doors open at 18:30.' }] },
    build: (p, ctx) => {
      const decisions = ctx.state('decisions', {}, "Record<string, import('@acaprino/sigrid/assemblies').EditDecision>")
      const rows = list(p['paragraphs'])
      let offset = 0
      const edits = rows.map((row, i) => {
        const before = text(row['before'])
        const start = offset
        offset += before.length + 2
        return { id: String(i), start, before, after: text(row['after']) }
      })
      return h('RevisionReview', { original: edits.map(edit => edit.before).join('\n\n'), edits: json(edits), decisions: decisions.value, onDecisionsChange: decisions.set })
    },
  },
  ExtractionReview: {
    label: 'Extraction review', icon: 'verifiedUser', group: 'AI and documents', into: ['content'],
    about: 'Check extracted values against a passage before copying JSON.',
    fields: { fields: { kind: 'rows', label: 'Fields', named: 'label', fresh: { label: 'Name', value: '', source: '' },
      of: { label: { kind: 'text', label: 'Name' }, value: { kind: 'text', label: 'Extracted value' }, source: { kind: 'area', label: 'Source passage' } } } },
    fresh: { fields: [{ label: 'Copies', value: '800', source: ESTIMATE.text }, { label: 'Budget', value: '€4,800', source: ESTIMATE.text }] },
    build: (p, ctx) => {
      const values = ctx.state('extracted', {}, "Readonly<Record<string, import('@acaprino/sigrid/components').ExtractedValue>>")
      const rows = list(p['fields'])
      return h('ExtractionReview', { value: values.value, onChange: values.set, fields: json(named(rows).map(({ label, value: id }, i) => ({
        id, label, value: text(rows[i]?.['value']), source: rows[i]?.['source'] ? { id, title: label, text: text(rows[i]?.['source']) } : undefined,
      }))) })
    },
  },
  RedactionReview: {
    label: 'Redaction review', icon: 'lock', group: 'AI and documents', into: ['content'],
    about: 'Mask contact details and exact terms in a plain-text copy.',
    fields: { text: { kind: 'area', label: 'Sample text' }, terms: { kind: 'area', label: 'Exact terms, one per line' } },
    fresh: { text: 'Send proof AT-042 to dana@example.org.', terms: 'AT-042' },
    build: (p, ctx) => {
      const draft = ctx.state('redaction', {
        text: text(p['text']), terms: text(p['terms']).split('\n'), email: true, phone: true,
      }, "import('@acaprino/sigrid/assemblies').RedactionDraft")
      return h('RedactionReview', { value: draft.value, onValueChange: draft.set })
    },
  },
  Inquiry: {
    label: 'Agent inquiry', icon: 'help', group: 'AI and documents', into: ['content'],
    about: 'Pause an AI flow to collect a free-text answer or a structured choice.',
    fields: {
      question: { kind: 'text', label: 'Question' },
      context: { kind: 'text', label: 'Context' },
      mode: { kind: 'choice', label: 'Input kind', options: [['text', 'Free text'], ['choice', 'Choices']] },
      placeholder: { kind: 'text', label: 'Placeholder', only: (p) => (p['mode'] ?? 'text') === 'text' },
      options: {
        kind: 'rows', label: 'Choices', named: 'label', fresh: { label: 'Option' },
        of: { label: { kind: 'text', label: 'Choice' } },
        only: (p) => p['mode'] === 'choice',
      },
      multiple: { kind: 'toggle', label: 'Allow multiple choices', only: (p) => p['mode'] === 'choice' },
      allowCustom: { kind: 'toggle', label: 'Allow custom «Other…» answer', only: (p) => p['mode'] === 'choice' },
      skippable: { kind: 'toggle', label: 'Allow skipping' },
    },
    fresh: {
      question: 'Who is this brief for?',
      context: 'The assistant uses your answer to tailor tone and detail.',
      mode: 'text',
      placeholder: 'e.g. Product leadership',
      options: [{ label: 'Product leadership' }, { label: 'Engineering' }, { label: 'Finance' }],
      multiple: false,
      allowCustom: false,
      skippable: false,
    },
    build: (p, ctx) => {
      const decision = ctx.state('inquiryDecision', null, "import('@acaprino/sigrid/components').InquiryDecision | null")
      const isChoice = p['mode'] === 'choice'
      const options = isChoice ? named(list(p['options'])) : undefined
      const onSubmit: Expr = {
        $expr: `(answer) => ${decision.setter}({ answered: true, text: answer.kind === 'text' ? answer.text : answer.labels.join(', ') })`,
        run: (scope) => (answer: { kind: 'text'; text: string } | { kind: 'choice'; labels: readonly string[] }) =>
          (scope[decision.setter] as (v: unknown) => void)({
            answered: true,
            text: answer.kind === 'text' ? answer.text : answer.labels.join(', '),
          }),
      }
      const onSkip: Expr | undefined = flag(p['skippable'])
        ? {
            $expr: `() => ${decision.setter}({ answered: false, text: 'Skipped' })`,
            run: (scope) => () => (scope[decision.setter] as (v: unknown) => void)({ answered: false, text: 'Skipped' }),
          }
        : undefined
      const onChange = handler(call(decision.setter, null))
      return h('Inquiry', {
        question: text(p['question'], 'Who is this brief for?'),
        context: text(p['context']) || undefined,
        placeholder: !isChoice ? text(p['placeholder']) || undefined : undefined,
        options: options ? json(options) : undefined,
        multiple: isChoice && flag(p['multiple']) ? true : undefined,
        allowCustom: isChoice && flag(p['allowCustom']) ? true : undefined,
        decision: decision.value,
        onSubmit,
        onSkip,
        onChange,
      })
    },
  },
  GenerativeSurface: {
    label: 'Generative UI', icon: 'ai', group: 'AI and documents', into: ['content'],
    about: 'Render a streamed sigrid-ui program into native Sigrid parts and actions.',
    fields: {
      code: { kind: 'area', label: 'Program (sigrid-ui)' },
      inline: { kind: 'toggle', label: 'Inline (leave solid primary to screen)' },
      routes: {
        kind: 'rows', label: 'Allowed intents', named: 'intent',
        of: {
          intent: { kind: 'text', label: 'Intent', placeholder: 'batch.approve' },
          confirm: { kind: 'text', label: 'Confirmation question (optional)' },
          action: ACTION, said: SAID,
        },
        fresh: { intent: '', confirm: '', action: 'say', said: 'Done' },
      },
      showEvent: { kind: 'toggle', label: 'Show last intent and values' },
    },
    fresh: {
      code: 'root = Column([kpis, actions])\nkpis = Grid([m1, m2], columns=2)\nm1 = Metric("Net revenue", "€18,400", delta="+12%", direction="up")\nm2 = Metric("Open invoices", "4", delta="Due Friday", direction="flat")\nactions = Cluster([basis, approve])\nbasis = Popover("Net revenue", "Paid invoices minus refunds and processing fees.")\napprove = Button("Approve batch", "batch.approve", primary=true)',
      inline: false,
      routes: [{ intent: 'batch.approve', confirm: 'Approve this batch?', action: 'say', said: 'Batch approved' }],
      showEvent: false,
    },
    build: buildGenerativeSurface,
  },
} as const satisfies Record<string, Def>

export type Kind = keyof typeof CATALOG
export const KINDS = Object.keys(CATALOG) as Kind[]
export const isKind = (value: unknown): value is Kind => typeof value === 'string' && Object.prototype.hasOwnProperty.call(CATALOG, value)
export const defOf = (kind: Kind): Def => CATALOG[kind]
/** The components a region takes. */
export const takenBy = (region: Region): Kind[] => KINDS.filter((kind) => (CATALOG[kind].into as readonly Region[]).includes(region))
export const GROUPS: readonly Group[] = ['Bar', 'Navigation', 'Layout', 'Text', 'Actions', 'Fields', 'Data', 'Status', 'AI and documents']

/* ———— Builders shared by two components ———— */

/** Rows with a name, as the options of a control: the value is the name as a word. Two rows of one name stay two, each with a value of its own. */
function named(rows: unknown): { value: string; label: string }[] {
  const taken = new Set<string>()
  return list(rows).map((row) => {
    const label = text(row['label'], 'Choice')
    const base = slug(label, 'choice')
    // «A», «A», «A 2»: a value is given once, so the third is `a-2-2` and not a second `a-2`.
    let value = base
    for (let times = 2; taken.has(value); times++) value = `${base}-${times}`
    taken.add(value)
    return { value, label }
  })
}

/** The tabs of a bar: the screens of the app (the one in sight is the current page), or views that belong to the bar. */
function tabs(p: Props, ctx: BuildCtx, placing: { edge?: 'top'; layout?: 'stacked' }): El {
  const stacked = placing.layout === 'stacked'
  const look = { ...placing, size: !stacked && p['size'] === 'sm' ? 'sm' : undefined }
  if (p['source'] !== 'custom') {
    return h('ToolbarTabs', { 'aria-label': 'Views', value: name('screen'), onValueChange: GO_SCREEN, ...look }, ctx.screens.map((screen) => h('ToolbarTab', { value: screen.id, icon: stacked ? h('Icon', { name: screen.icon }) : undefined }, screen.name)))
  }
  const views = list(p['tabs'])
  const options = named(views)
  const view = ctx.state('view', options[0]?.value ?? '')
  return h('ToolbarTabs', { 'aria-label': 'Views', value: view.value, onValueChange: view.set, ...look }, options.map((option, at) => h('ToolbarTab', { value: option.value, icon: stacked ? icon(views[at]?.['icon']) : undefined }, option.label)))
}

/** A document open in a tab of the app's: what tells it apart, and its title. */
export type Doc = { readonly id: string; readonly title: string }

/** The titles of the tabs a «Document tabs» opens with; a tab with no title is «Untitled». */
export const docTitles = (p: Props): string[] => list(p['tabs']).map((row) => text(row['label']) || 'Untitled')

/** The documents open at the start, each with an id of its own: «Trip» is `trip`, a second «Trip» `trip-2`. */
export const openDocs = (titles: readonly string[]): Doc[] => named(titles.map((label) => ({ label }))).map(({ value, label }) => ({ id: value, title: label }))

/**
 * A tab for each open document (`docs`): in the export a `map` over them, on the run page and the canvas the same tabs
 * as elements. Where a tab can close, its cross asks `closeDoc`.
 */
function openDocTabs(closing: boolean): Expr {
  const close = closing ? ' onClose={() => closeDoc(doc.id)}' : ''
  return {
    $expr: ['docs.map((doc) => (', `  <DocumentTab key={doc.id} value={doc.id}${close}>`, '    {doc.title}', '  </DocumentTab>', '))'].join('\n'),
    run: (scope) =>
      ((scope['docs'] as readonly Doc[] | undefined) ?? []).map((doc) =>
        h('DocumentTab', { key: doc.id, value: doc.id, onClose: closing ? { $expr: '', run: () => () => (scope['closeDoc'] as ((id: string) => void) | undefined)?.(doc.id) } : undefined }, doc.title),
      ),
  }
}
const OPEN_DOCS = openDocTabs(false)
const OPEN_DOCS_CLOSING = openDocTabs(true)

/** The item a job is on: one of its items, by how far it is. */
function itemAt(items: readonly string[]): Expr {
  const n = items.length
  return {
    $expr: `[${items.map((item) => lit(item)).join(', ')}][Math.min(${n - 1}, Math.floor(((job ?? 0) * ${n}) / 100))]`,
    run: (scope) => items[Math.min(n - 1, Math.floor((((scope['job'] as number | null) ?? 0) * n) / 100))],
  }
}

/** The icon of a screen, from data that may hold any word. */
export const iconName = (value: unknown, fallback: IconName = 'all'): IconName => ((ICON_NAMES as readonly string[]).includes(value as string) ? (value as IconName) : fallback)
