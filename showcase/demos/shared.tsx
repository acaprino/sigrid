// Shared sample data, forced-state helper, and reusable demo fragments for the Sigrid showcase.
import * as React from 'react'
import { COLORS } from '../../src/index'
import { Button, Card as SampleCard, Checkbox, Cluster, Icon, ToggleGroup, ToggleGroupItem } from '../../src/primitives'
import { ItemList, ItemRow, type ToastItem } from '../../src/components'
import type { AttachmentView } from '../../src/assemblies'

export const TONE_SAMPLES = [['success', 'Running'], ['warning', 'Waiting'], ['danger', 'Failed'], ['info', 'Queued']] as const

/* ———— Layout helpers ———— */

export type State = 'default' | 'hover' | 'active' | 'focus' | 'disabled' | 'invalid'
export const STATES: State[] = ['default', 'hover', 'active', 'focus', 'disabled']

/**
 * Puts `data-force` (and any other attribute) on the element it wraps, or on the descendants that match `selector`:
 * for parts the showcase cannot pass props to (the button of a select, an item inside an open menu, the box of a
 * checkbox). Forced focus also sets `data-focus-visible`, which the parts built on Ark (a checkbox, a radio) draw
 * their ring from in place of `:focus-visible`.
 */
export function Forced({ state, attrs, selector, children }: { state?: string | undefined; attrs?: Record<string, string> | undefined; selector?: string | undefined; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const targets = selector ? Array.from(root.querySelectorAll<HTMLElement>(selector)) : root.firstElementChild ? [root.firstElementChild as HTMLElement] : []
    for (const t of targets) {
      if (state && state !== 'default') t.setAttribute('data-force', state)
      if (state?.split(' ').includes('focus')) t.setAttribute('data-focus-visible', '')
      for (const [k, v] of Object.entries(attrs ?? {})) t.setAttribute(k, v)
    }
  })
  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  )
}

/** The props of a control in a state: `data-force` for the pointer and focus states, `disabled`, `aria-invalid`. */
export function stateProps(state: State): Record<string, unknown> {
  if (state === 'disabled') return { disabled: true }
  if (state === 'invalid') return { 'aria-invalid': true }
  if (state === 'default') return {}
  return { 'data-force': state }
}

/* ———— Sample data ———— */

export const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

export const ATTACHMENTS: AttachmentView<string>[] = [
  { id: 'a1', kind: 'file', title: 'Quarterly report.pdf', detail: '2.4 MB', href: null, state: 'ready', open: 'open-a1', remove: 'remove-a1', thumbnail: true },
  { id: 'a2', kind: 'link', title: 'Layout ideas', detail: null, href: 'https://example.com/layout', state: 'ready', open: 'open-a2', remove: 'remove-a2' },
  { id: 'a3', kind: 'email', title: 'Re: contract renewal', detail: 'Marco Rossi', href: null, state: 'arriving', open: null, remove: 'remove-a3' },
  { id: 'a4', kind: 'file', title: 'Site survey.mov', detail: '212 MB', href: null, state: 'overLimit', open: null, remove: 'remove-a4' },
]

export const TOASTS: ToastItem[] = [
  { id: 't1', text: 'Moved to Archive', undo: { hint: 'Z', onClick: () => {} } },
  {
    id: 't2',
    text: 'Reminder set',
    actions: [
      { label: 'When', items: [{ id: 'today', label: 'Today', pressed: true, onClick: () => {} }, { id: 'tomorrow', label: 'Tomorrow', onClick: () => {} }, { id: 'week', label: 'In a week', onClick: () => {} }] },
    ],
  },
  { id: 't3', text: 'Item deleted', undo: { onClick: () => {} } },
  { id: 't4', text: 'Could not reach the server', kind: 'error' },
]

/** A page of reading whose title and second paragraph open with a quotation mark: both hang it into the margin. */
export const ARTICLE = `## “Typography is what language looks like.”

Ellen Lupton, in an interview about the craft of setting text.

“A quotation mark has almost no ink at its edge,” so a line that opens with one reads as indented, though it is aligned with the lines under it.`

export const MARKDOWN = `**Before the call**

- Check the *contract* number
- Ask about the \`meter\` reading
- [x] Find last year's bill
- [ ] Write down the questions

> The office opens at 9.

1. Call
   - Ask for the account number
2. Write to [Marco](https://example.com)

> [!TIP]
> Keep last year's bill at hand.

\`\`\`sh
npm run check -- --fix
\`\`\`

\`\`\`ts
export const ready = true
const total = 42 // verified
\`\`\``

export const SELECT_OPTIONS = [
  { value: 'drafts', label: 'Drafts' },
  { value: 'shared', label: 'Shared' },
  { value: 'archive', label: 'Archive' },
]
export const SELECT_GROUPS = [
  { label: 'Personal', options: [{ value: 'travel', label: 'Travel', color: COLORS[10] as string }, { value: 'contracts', label: 'Contracts', color: COLORS[4] as string }] },
  { label: 'Team', options: [{ value: 'reports', label: 'Reports', color: COLORS[7] as string, tags: ['Read only'] }] },
]


export const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', detail: 'ada@example.com' },
  { value: 'alan', label: 'Alan Turing', detail: 'alan@example.com' },
  { value: 'grace', label: 'Grace Hopper', detail: 'grace@example.com' },
  { value: 'linus', label: 'Linus Torvalds', disabled: true },
]


/** The tasks of the sample of a row with a control. */
export const PANE_TASKS = [
  { id: 'terms', title: 'Read the terms of the new contract', facts: [{ text: '@home', color: COLORS[3] }, { text: 'Electricity contract' }, { text: 'Today', tone: 'accent' as const }, { text: '1/3', numeric: true }, { text: 'P1', tone: 'strong' as const }] },
  { id: 'quote', title: 'Ask the carpenter for a quote', facts: [{ text: 'Kitchen renovation' }, { text: 'Today', tone: 'accent' as const }] },
  { id: 'pass', title: 'Renew the transit pass', facts: [{ text: 'Fri 20 Nov', mark: <Icon name="date" /> }, { text: 'P2', tone: 'strong' as const }] },
]

/**
 * The parts that let the example apps go to no class at all: a row of a list with one control beside its button
 * (`ItemRow control`, with its `facts`), two panes in the content (`ContentSplit`), a long list as tall as its region
 * (`VirtualList fill`) and a sheet of a named width (`SheetContent width`). Each sample is written as an app writes it;
 * the boxes around them are the gallery's, to give a pane a height and a width.
 */
export function useSampleTaskRows(animated: boolean, highlight: boolean, onChoose?: () => void) {
  const [chosen, setChosen] = React.useState<string | null>('terms')
  const [ticked, setTicked] = React.useState<readonly string[]>([])
  const task = PANE_TASKS.find((t) => t.id === chosen)
  const rows = (
    <ItemList aria-label="Today">
      {PANE_TASKS.map((t) => (
        <ItemRow
          key={t.id}
          title={t.title}
          facts={t.facts}
          current={chosen === t.id && highlight}
          onClick={() => {
            setChosen(t.id)
            onChoose?.()
          }}
          control={<Checkbox aria-label={`Complete «${t.title}»`} checked={ticked.includes(t.id)} onCheckedChange={(on) => setTicked((list) => (on === true ? [...list, t.id] : list.filter((id) => id !== t.id)))} animated={animated} />}
        />
      ))}
    </ItemList>
  )
  return { rows, task }
}


/** A picture drawn here, so the showcase needs no file: a ground, a sun and a hill, in the colours given. */
const drawn = (ground: string, sun: string, hill: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="${ground}"/><circle cx="600" cy="150" r="60" fill="${sun}"/><path d="M0 400 Q200 250 400 380 T800 340 V500 H0Z" fill="${hill}"/></svg>`)}`
// design-check-ignore-next-line color-value: the colours of a sample picture, which are content
export const SAMPLE_PICTURE = drawn('#cfe3f3', '#f6d98a', '#5a856f')
/** The mark of a sample service, drawn here: a square ground and a knot of two rings, legible from 16 to 44px. */
// design-check-ignore-next-line color-value: the colours of a sample service's mark, which is content
export const SAMPLE_LOGO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1f6f5c"/><circle cx="26" cy="32" r="13" fill="none" stroke="#f4efe3" stroke-width="6"/><circle cx="38" cy="32" r="13" fill="none" stroke="#f2b84b" stroke-width="6"/></svg>')}`
/** The picture of a sample person, drawn here: a head and shoulders on a ground. */
// design-check-ignore-next-line color-value: the colours of a sample portrait, which is content
export const SAMPLE_FACE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#cfe3f3"/><circle cx="32" cy="26" r="12" fill="#8c5a3c"/><path d="M10 64c2-14 11-21 22-21s20 7 22 21z" fill="#3e5c76"/></svg>')}`
// design-check-ignore-next-line color-value: the colours of three sample pictures, which are content
export const PICTURES = [
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p1', src: drawn('#cfe3f3', '#f6d98a', '#7fae8b'), alt: 'A hill under a morning sun', caption: 'The site from the north, in the morning.' },
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p2', src: drawn('#f3d9c4', '#e98b5b', '#8c6f5e'), alt: 'The same hill at sunset' },
  // design-check-ignore-next-line color-value: a sample picture
  { id: 'p3', src: drawn('#2c3550', '#e8e6da', '#1d2438'), alt: 'The hill at night', caption: 'After the lights were set.' },
]


const SWIPE_DEMO_ITEMS = [
  { id: 'sw-1', title: 'Review Q3 design tokens', description: 'Swipe left to delete, right to archive, or click trash' },
  { id: 'sw-2', title: 'Reply to Giulia about the contract', description: 'Notice the brief pause on the empty slot before rows rise' },
  { id: 'sw-3', title: 'Pay electricity bill', description: 'Release before 80px to feel the spring-back' },
  { id: 'sw-4', title: 'Book dentist appointment', description: 'Try Undo mid-hold to cancel the exit' },
  { id: 'sw-5', title: 'Clean desktop downloads folder', description: 'Switch pause between 0 ms, 280 ms and 500 ms above' },
] as const

export function SwipeRowsDemo({ animated }: { animated: boolean }) {
  const [holdMs, setHoldMs] = React.useState('280')
  type SampleRow = (typeof SWIPE_DEMO_ITEMS)[number]
  const [history, setHistory] = React.useState<{ rows: readonly SampleRow[]; removed: { item: SampleRow; index: number }[] }>({ rows: SWIPE_DEMO_ITEMS, removed: [] })
  const { rows, removed } = history
  // Each row's Delete, and the row whose Delete takes the focus after the render: a row that leaves would take the
  // focus with it, so it goes to the row now at its place (or Undo, with none left), and back to a row Undo restores.
  const deletes = React.useRef(new Map<string, HTMLButtonElement>())
  const undoButton = React.useRef<HTMLButtonElement>(null)
  const focusNext = React.useRef<{ id: string | null; back: boolean } | null>(null)
  React.useEffect(() => {
    const next = focusNext.current
    if (next === null) return
    focusNext.current = null
    if (!next.back && document.activeElement && document.activeElement !== document.body) return
    ;(next.id ? deletes.current.get(next.id) : undoButton.current)?.focus()
  })

  const removeRow = (id: string) => {
    const at = rows.findIndex((row) => row.id === id)
    focusNext.current = { id: (rows[at + 1] ?? rows[at - 1])?.id ?? null, back: false }
    setHistory((previous) => {
      const index = previous.rows.findIndex((row) => row.id === id)
      const item = previous.rows[index]
      if (!item) return previous
      return { rows: previous.rows.filter((row) => row.id !== id), removed: [{ item, index }, ...previous.removed] }
    })
  }
  const undoRow = () => {
    if (removed[0]) focusNext.current = { id: removed[0].item.id, back: true }
    setHistory((previous) => {
      const [last, ...rest] = previous.removed
      if (!last) return previous
      const restored = [...previous.rows]
      restored.splice(Math.min(last.index, restored.length), 0, last.item)
      return { rows: restored, removed: rest }
    })
  }
  const resetRows = () => setHistory({ rows: SWIPE_DEMO_ITEMS, removed: [] })

  return (
    <div className="flex min-w-0 w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup aria-label="Empty slot pause" value={holdMs} onValueChange={setHoldMs} animated={animated}>
          <ToggleGroupItem value="0">0 ms</ToggleGroupItem>
          <ToggleGroupItem value="280">280 ms</ToggleGroupItem>
          <ToggleGroupItem value="500">500 ms</ToggleGroupItem>
        </ToggleGroup>
        <Cluster gap="xs">
          <Button ref={undoButton} variant="outline" size="sm" disabled={removed.length === 0} animated={animated} onClick={undoRow}>
            Undo
          </Button>
          <Button variant="ghost" size="sm" disabled={rows.length === SWIPE_DEMO_ITEMS.length} animated={animated} onClick={resetRows}>
            Reset
          </Button>
        </Cluster>
      </div>
      <SampleCard pad="xs">
        <ItemList aria-label="Swipeable tasks" animated={animated} exitHoldMs={Number(holdMs)}>
          {rows.map((item) => (
            <ItemRow
              key={item.id}
              title={item.title}
              description={item.description}
              swipe={{
                start: { label: 'Archive', icon: 'archive', tone: 'accent', onAction: () => removeRow(item.id) },
                end: { label: 'Delete', icon: 'delete', tone: 'destructive', onAction: () => removeRow(item.id) },
              }}
              controlSide="end"
              control={
                <Button
                  ref={(button: HTMLButtonElement | null) => { if (button) deletes.current.set(item.id, button); else deletes.current.delete(item.id) }}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${item.title}`}
                  animated={animated}
                  onClick={() => removeRow(item.id)}
                >
                  <Icon name="delete" />
                </Button>
              }
            />
          ))}
        </ItemList>
      </SampleCard>
    </div>
  )
}

