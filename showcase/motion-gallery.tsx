// The motion gallery of the showcase (owner, 2026-12-02): the 19 SWOOP rules each as a card with what Sigrid does, its time
// from the registry, the same piece without the rule and with it (Play runs both), every named movement of the registry
// in one table, the navigations that move (tabs, pages, drawers, sidebar, inspector) and the person's own choice
// (`MotionChoice`) live. A rule that is not a movement (Hick, solid drawing) says so, and a rule Sigrid only partly
// answers says what is missing: the gallery is where the toolkit's motion is judged, not a brochure.
// The pieces are Sigrid's own parts. Four of the demos (the arc, the ease, the follow-through, the rubber band) are
// blocks drawn here on the toolkit's variables, because the rule is the movement and no part is only that.
import * as React from 'react'
import {
  MOTION_TIMES,
  MOTION_TIMING,
  MOVEMENTS,
  MOVEMENT_GROUPS,
  movementMs,
  movementPlays,
  movementsOf,
  rubberBand,
  useMotionSettings,
  type MotionSettings,
  type MovementName,
  type MovementSpec,
} from '../src/index'
import { Badge, Button, Count, Icon, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from '../src/primitives'
import { ItemList, ItemRow, Steps, type StepItem } from '../src/components'
import { MotionChoice, type KeptMotion } from '../src/assemblies'
import { NavPages, type NavPage } from '../src/layout'
import { Row, Section, See, type ViewId } from './parts'
import { MOTION_TEXT } from './motion-text'

/** What the gallery's pieces share: whether the page moves at all (the app's `animated`), and how to change the settings. */
const Gallery = React.createContext<{ animated: boolean; onSettings: (settings: MotionSettings) => void }>({ animated: false, onSettings: () => {} })

/** A demo of one rule. `still` is the «without» pane; `run` counts the presses of Play (0: none yet). */
type DemoProps = { still: boolean; run: number }

const useAnimated = (still: boolean): boolean => React.useContext(Gallery).animated && !still

/** Runs `act` a moment after a demo is drawn by Play (never when it is drawn the first time). */
function usePlay(run: number, act: () => void): void {
  const latest = React.useRef(act)
  latest.current = act
  React.useEffect(() => {
    if (run === 0) return
    const timer = window.setTimeout(() => latest.current(), 350)
    return () => window.clearTimeout(timer)
  }, [run])
}

// --- The demos of the rules. ---

function Refusal({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const ref = React.useRef<HTMLButtonElement>(null)
  usePlay(run, () => ref.current?.click())
  return (
    <Button
      ref={ref}
      variant="outline"
      animated={animated}
      onAction={async () => {
        throw new Error('Card declined')
      }}
    >
      Pay 40 €
    </Button>
  )
}

function Origin({ run }: DemoProps) {
  const animated = useAnimated(false)
  const [open, setOpen] = React.useState(false)
  usePlay(run, () => setOpen(true))
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline">Open the card</Button>
      </PopoverTrigger>
      <PopoverContent align="start" animated={animated}>
        <PopoverHeader>
          <PopoverTitle>From its button</PopoverTitle>
          <PopoverDescription>It grows from the side it hangs from.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  )
}

const FOLDERS = ['Sent', 'Archive', 'Trash', 'Spam', 'Starred'] as const

function Stagger({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const [rows, setRows] = React.useState<readonly string[]>(['Inbox', 'Drafts'])
  const add = () => setRows((now) => (now.length > 2 ? now.slice(0, 2) : [...now, ...FOLDERS]))
  usePlay(run, add)
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button variant="outline" size="sm" animated={animated} onClick={add}>
        {rows.length > 2 ? 'Back to two' : 'Add five rows'}
      </Button>
      <div className="w-full">
        <ItemList aria-label="Folders" animated={animated}>
          {rows.map((name) => (
            <ItemRow key={name} title={name} />
          ))}
        </ItemList>
      </div>
    </div>
  )
}

function PopOn({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const [on, setOn] = React.useState(false)
  usePlay(run, () => setOn(true))
  return (
    <Button variant="outline" animated={animated} aria-pressed={on} onClick={() => setOn(!on)}>
      {on ? (
        <span data-pop="" className="inline-flex">
          <Icon name="check" />
        </span>
      ) : (
        <span className="inline-flex">
          <Icon name="plus" />
        </span>
      )}
      {on ? 'Added' : 'Add'}
    </Button>
  )
}

function Rubber({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const [drag, setDrag] = React.useState(0)
  const [held, setHeld] = React.useState(false)
  const from = React.useRef(0)
  usePlay(run, () => {
    setHeld(true)
    setDrag(220)
    window.setTimeout(() => {
      setHeld(false)
      setDrag(0)
    }, 700)
  })
  // Without the rule the block follows the finger to the end, one to one; with it, past 80px only a third of the way shows.
  const shown = still ? drag : rubberBand(drag, 80, 140)
  return (
    <div className="w-full overflow-hidden rounded-md bg-paper-2 p-1">
      <div
        role="presentation"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          from.current = event.clientX - drag
          setHeld(true)
        }}
        onPointerMove={(event) => {
          if (held) setDrag(Math.max(0, event.clientX - from.current))
        }}
        onPointerUp={() => {
          setHeld(false)
          setDrag(0)
        }}
        onPointerCancel={() => {
          setHeld(false)
          setDrag(0)
        }}
        style={{ translate: `${shown}px 0`, touchAction: 'none', transition: held || !animated ? 'none' : 'translate var(--motion-t-rubber) var(--motion-spring)' }}
        className="h-10 w-24 cursor-grab rounded-md bg-primary"
      />
    </div>
  )
}

function Wait({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const ref = React.useRef<HTMLButtonElement>(null)
  usePlay(run, () => ref.current?.click())
  return (
    <Button ref={ref} variant="outline" animated={animated} onAction={() => new Promise((done) => window.setTimeout(done, 200))} loadingText="Saving…" confirmText="Saved">
      Save
    </Button>
  )
}

function Press({ still }: DemoProps) {
  const animated = useAnimated(still)
  return (
    <Button variant="outline" animated={animated}>
      Press and hold
    </Button>
  )
}

/** The blocks of the four demos drawn here: a track and a block that crosses it. */
const TRACK = 'w-full rounded-md bg-paper-2 p-1'
const BLOCK = 'size-8 rounded-md bg-primary'

function Glide({ still, run }: DemoProps) {
  const [far, setFar] = React.useState(false)
  usePlay(run, () => setFar((now) => !now))
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button variant="ghost" size="xs" onClick={() => setFar(!far)}>
        Move it
      </Button>
      <div className={TRACK}>
        {/* Nothing starts or stops at full speed: the toolkit's curve for what moves in place, and a straight line without it. */}
        <div style={{ marginInlineStart: far ? 'calc(100% - 2rem)' : '0', transition: `margin-inline-start var(--motion-large) ${still ? 'linear' : 'var(--motion-ease-move)'}` }} className={BLOCK} />
      </div>
    </div>
  )
}

function Arc({ still, run }: DemoProps) {
  const [far, setFar] = React.useState(false)
  usePlay(run, () => setFar((now) => !now))
  const curve = still ? 'linear' : 'var(--motion-ease-move)'
  const lift = still ? 'linear' : 'var(--motion-ease-enter)'
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button variant="ghost" size="xs" onClick={() => setFar(!far)}>
        Throw it
      </Button>
      <div className={`${TRACK} h-16`}>
        {/* x and y on two curves make an arc; on one curve they make a ruler line. */}
        <div style={{ marginInlineStart: far ? 'calc(100% - 2rem)' : '0', transition: `margin-inline-start var(--motion-peak) ${curve}` }}>
          <div style={{ translate: far ? '0 0' : '0 1.25rem', transition: `translate var(--motion-peak) ${lift}` }} className={BLOCK} />
        </div>
      </div>
    </div>
  )
}

function Follow({ still, run }: DemoProps) {
  const [far, setFar] = React.useState(false)
  usePlay(run, () => setFar((now) => !now))
  const lag = still ? '0ms' : 'var(--motion-follow)'
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Button variant="ghost" size="xs" onClick={() => setFar(!far)}>
        Move the panel
      </Button>
      <div className={`${TRACK} h-16`}>
        <div style={{ marginInlineStart: far ? 'calc(100% - 6rem)' : '0', transition: 'margin-inline-start var(--motion-large) var(--motion-ease-move)' }} className="h-12 w-24 rounded-md bg-raised p-2 shadow-xs">
          {/* The detail settles a beat after the panel stops. */}
          <div style={{ translate: far ? '0 0' : '-0.75rem 0', transition: `translate var(--motion-large) var(--motion-ease-move) ${lag}` }} className="h-2 w-12 rounded-full bg-ink-mute" />
        </div>
      </div>
    </div>
  )
}

function Odd({ still }: DemoProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge>Draft</Badge>
      <Badge>Sent</Badge>
      {still ? <Badge>Due today</Badge> : <Badge tone="spot">Due today</Badge>}
      <Badge>Archived</Badge>
    </div>
  )
}

function Times() {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {(Object.entries(MOTION_TIMES) as [keyof typeof MOTION_TIMES, number][]).map(([name, ms]) => (
        <div key={name} className="flex items-center gap-2 text-2xs text-ink-soft">
          <span className="w-12 shrink-0">{name}</span>
          <span className="h-1.5 rounded-full bg-input" style={{ width: `${(ms / MOTION_TIMES.peak) * 70}%` }} />
          <span className="tabular-nums">{ms} ms</span>
        </div>
      ))}
    </div>
  )
}

function Interrupt() {
  const animated = useAnimated(false)
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open the drawer
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" animated={animated}>
          <SheetHeader>
            <SheetTitle>A drawer</SheetTitle>
            <SheetDescription>Press Esc while it comes in: it answers at once.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}

function Cue({ still, run }: DemoProps) {
  const animated = useAnimated(still)
  const ref = React.useRef<HTMLButtonElement>(null)
  const [left, setLeft] = React.useState(12)
  usePlay(run, () => ref.current?.click())
  return (
    <div className="flex items-center gap-3">
      <Button ref={ref} variant="outline" animated={animated} cue="gallery-count" onAction={() => setLeft((now) => Math.max(0, now - 1))}>
        Archive
      </Button>
      <span className="text-sm text-ink-soft">
        Left: <Count value={left} cue="gallery-count" animated={animated} />
      </span>
    </div>
  )
}

const FINISH: readonly StepItem[] = [{ label: 'Account' }, { label: 'Plan' }, { label: 'Done' }]

function Peak({ still, run }: DemoProps) {
  const [current, setCurrent] = React.useState(2)
  usePlay(run, () => setCurrent(FINISH.length))
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <Steps aria-label={still ? 'Signup, without' : 'Signup'} steps={FINISH} current={current} orientation="horizontal" />
      <Button variant="ghost" size="xs" onClick={() => setCurrent(current >= FINISH.length ? 2 : FINISH.length)}>
        {current >= FINISH.length ? 'Back to the last step' : 'Finish'}
      </Button>
    </div>
  )
}

function Frequency() {
  const settings = useMotionSettings()
  const { onSettings } = React.useContext(Gallery)
  const [tab, setTab] = React.useState('one')
  const animated = useAnimated(false)
  const turn = (name: MovementName, on: boolean) => {
    const now = settings.on.filter((n) => n !== name)
    onSettings({ ...settings, on: on ? [...now, name] : now })
  }
  return (
    <div className="flex w-full flex-col gap-3">
      {(['palette', 'tab-panel'] as const).map((name) => (
        <Switch key={name} checked={movementPlays(name, settings)} onCheckedChange={(on) => turn(name, on)}>
          {MOVEMENTS[name].label} moves
        </Switch>
      ))}
      <Tabs value={tab} onValueChange={setTab} animated={animated}>
        <TabsList aria-label="Panels, to try with the arrows">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
          <TabsTrigger value="three">Three</TabsTrigger>
        </TabsList>
        {(['one', 'two', 'three'] as const).map((name) => (
          <TabsContent key={name} value={name}>
            <p className="text-sm text-ink-soft">Panel {name}.</p>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

// --- The 19 rules. ---

type Status = 'answers' | 'partly' | 'not a movement'

type Rule = {
  n: number
  name: string
  line: string
  /** The movement of the registry whose time is shown, or the words that say the time. */
  time: MovementName | string
  status: Status
  /** What Sigrid does, and what it does not yet do. */
  note: string
  demo?: React.ComponentType<DemoProps> | undefined
  /** The demo has one pane only, and needs no Play. */
  single?: boolean | undefined
  /** The demo is held still in the «without» pane (the part's own motion off); a drawn block says it by itself. */
  freeze?: boolean | undefined
  /** The part opens in a layer over the page: the «without» pane says it in words instead. */
  layer?: string | undefined
  see?: { view: ViewId; id: string; label: string } | undefined
}

const RULES: readonly Rule[] = [
  { n: 1, name: 'Exaggeration', line: 'When something fails, move the whole thing.', time: 'reject', status: 'answers', note: 'A refused action swings its button, each swing smaller than the last; the swing is longer in the premium preset.', demo: Refusal, freeze: true },
  { n: 2, name: 'Origin', line: 'A menu grows from the button you pressed.', time: 'popup', status: 'answers', note: 'Menus, cards, hints and lists start at 0.97 from the side they hang from.', demo: Origin, layer: 'The same card appears at once.' },
  { n: 3, name: 'Stagger', line: 'Rows that arrive together come one after the other.', time: 'row-enter', status: 'answers', note: 'Forty milliseconds apart, the first six, only after a gesture and only in the premium preset.', demo: Stagger, freeze: true },
  { n: 4, name: 'Squash and stretch', line: 'Something turned on grows a little past its size and settles.', time: 'pop', status: 'answers', note: 'Only for a thing turned on and the end of a path: the lively spring, about 4.6% over. In the other presets it only grows into place.', demo: PopOn, freeze: true },
  { n: 5, name: 'Rubber band', line: 'Past the end it gives a little, then springs back.', time: 'rubber', status: 'answers', note: 'One helper for the swipe of a row, a notice and a page: a third of the way past the threshold, then the calm spring.', demo: Rubber },
  { n: 6, name: 'Doherty threshold', line: 'Answer inside 400 ms; show the wait only if it lasts.', time: `words after ${MOTION_TIMING.busy.showAfter} ms, held ${MOTION_TIMING.busy.holdFor} ms`, status: 'answers', note: 'A waiting button is busy at once, and says «Saving…» only after 300 ms and for at least 500 ms. No spinner: nothing loops.', demo: Wait, freeze: true },
  { n: 7, name: 'Anticipation', line: 'A tiny windup before a big move.', time: 'deck', status: 'partly', note: 'The deck throws a card along an arc. There is no separate windup yet: it would need a measured 100 ms pull in the other direction.', see: { view: 'components', id: 'swipe-deck', label: 'SwipeDeck' } },
  { n: 8, name: 'Fitts', line: 'Bigger and closer; the press is felt at once.', time: 'press', status: 'answers', note: 'Every control is 44px with a finger; a pressed control goes down to 0.96 in 100 ms.', demo: Press, single: true },
  { n: 9, name: 'Slow in, slow out', line: 'Nothing real starts or stops at full speed.', time: 'nav-page', status: 'answers', note: 'Fluent’s three curves: what enters decelerates, what leaves accelerates, what moves in place eases at both ends.', demo: Glide },
  { n: 10, name: 'Hick', line: 'Fewer choices, faster picks.', time: 'not a time', status: 'not a movement', note: 'A rule of choice, not of motion: R13 keeps the rare choices behind a fold, and docs/design-laws.md has it.' },
  { n: 11, name: 'Follow through', line: 'When a panel stops, its details settle a beat after.', time: 'reveal', status: 'answers', note: 'What is inside a container that opens or a page that comes in follows it by 60 ms (premium preset).', demo: Follow },
  { n: 12, name: 'Arcs', line: 'What flies across the screen travels in a curve.', time: 'deck', status: 'answers', note: 'A thrown card moves along x and up along y on two curves; a landing card settles in its column.', demo: Arc },
  { n: 13, name: 'Von Restorff', line: 'The odd one out gets noticed.', time: 'cue', status: 'answers', note: 'One spot colour for what asks for attention now; a counter cues when its number changes elsewhere.', demo: Odd, single: true },
  { n: 14, name: 'Timing', line: 'Small things fast, large things slower, none past 400 ms.', time: 'five times', status: 'answers', note: 'Five times with a name: 100, 150, 200, 320 and 400 ms. Nothing else is written in a number.', demo: Times, single: true },
  { n: 15, name: 'Interruptible', line: 'Let people change their mind mid-move.', time: 'drawer', status: 'partly', note: 'Open the drawer and press Esc while it comes in. Exits are keyframes that play to their end; whether each one can reverse from where it is has still to be measured at a tenth of the speed.', demo: Interrupt, single: true },
  { n: 16, name: 'Secondary action', line: 'A small flourish backs up the main action.', time: 'cue', status: 'answers', note: 'An action cues the counter it changes, and the counter answers with one calm pulse.', demo: Cue, freeze: true },
  { n: 17, name: 'Solid drawing', line: 'Give flat cards depth.', time: 'not a time', status: 'not a movement', note: 'The shadows are tokens (R4) and nothing tilts: the owner kept the cards flat.' },
  { n: 18, name: 'Frequency', line: 'Used a hundred times a day? Do not animate it.', time: 'palette', status: 'answers', note: 'The command palette and the panel of a tab are still until you turn them on, for every way of opening them.', demo: Frequency, single: true },
  { n: 19, name: 'Peak and end', line: 'Spend the motion on the strongest moment and the end.', time: 'peak', status: 'partly', note: 'The last step of a path done grows once on the lively spring. The end of a Wizard and a signed-in AuthForm do not mark their own moment yet.', demo: Peak, freeze: true },
]

function Pane({ label, still, run, rule }: { label: string; still: boolean; run: number; rule: Rule }) {
  const Demo = rule.demo
  if (Demo === undefined) return null
  const words = still && rule.layer !== undefined
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="text-2xs font-medium text-ink-mute">{label}</span>
      {words ? (
        <p className="text-sm text-ink-soft">{rule.layer}</p>
      ) : (
        <div key={run} data-demo={still && rule.freeze === true ? 'still' : undefined} className="flex min-h-16 min-w-0 items-start">
          <Demo still={still} run={run} />
        </div>
      )}
    </div>
  )
}

/** The 19 rules, each as a card: Play runs the «without» and the «with» side by side. */
export function MotionRules({ animated, onSettings }: { animated: boolean; onSettings: (settings: MotionSettings) => void }) {
  const settings = useMotionSettings()
  const [all, setAll] = React.useState(0)
  const gallery = React.useMemo(() => ({ animated, onSettings }), [animated, onSettings])
  return (
    <Section
      id="motion-rules"
      title="The 19 rules"
      note="The 19 rules of SWOOP, each answered by what Sigrid does and what it does not yet do. Press Play on a card to see the same piece without the rule and with it. Where the page has animations off, the «with» side stays still too: turn them on in Look."
    >
      <Gallery.Provider value={gallery}>
        <Row label="every card">
          <Button variant="outline" onClick={() => setAll((now) => now + 1)}>
            <Icon name="play" />
            Play all
          </Button>
          {animated ? null : <span className="text-sm text-ink-soft">Animations are off: turn them on in Look.</span>}
        </Row>
        <div className="grid grid-cols-1 gap-4 @2xl/showcase:grid-cols-2">
          {RULES.map((rule) => (
            <RuleCardKeyed key={`${rule.n}-${all}`} rule={rule} settings={settings} autoplay={all > 0} />
          ))}
        </div>
      </Gallery.Provider>
    </Section>
  )
}

/** A card that plays by itself when «Play all» was pressed: it is drawn anew with its first run already counted. */
function RuleCardKeyed({ rule, settings, autoplay }: { rule: Rule; settings: MotionSettings; autoplay: boolean }) {
  const [run, setRun] = React.useState(autoplay ? 1 : 0)
  return <RuleCardBody rule={rule} settings={settings} run={run} onPlay={() => setRun((now) => now + 1)} />
}

function RuleCardBody({ rule, settings, run, onPlay }: { rule: Rule; settings: MotionSettings; run: number; onPlay: () => void }) {
  const time = (MOVEMENTS as Record<string, MovementSpec | undefined>)[rule.time] === undefined ? rule.time : `${movementMs(rule.time as MovementName, settings)} ms`
  return (
    <article data-rule={rule.n} className="flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-raised p-4">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-2xs font-semibold text-ink-mute tabular-nums">{String(rule.n).padStart(2, '0')}</span>
        <h3 className="text-sm font-semibold">{rule.name}</h3>
        <Badge>{rule.status}</Badge>
        <span className="ms-auto text-2xs text-ink-mute tabular-nums">{time}</span>
      </header>
      <p className="text-sm text-ink-soft">{rule.line}</p>
      {rule.demo === undefined ? null : rule.single === true ? (
        <div className="flex min-h-16 min-w-0 items-start">
          <rule.demo key={run} still={false} run={run} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 @2xl/showcase:flex-row">
          <Pane label="Without" still run={run} rule={rule} />
          <Pane label="With" still={false} run={run} rule={rule} />
        </div>
      )}
      <p className="text-xs text-ink-mute">{rule.note}</p>
      <footer className="flex items-center gap-2">
        {rule.demo !== undefined && rule.single !== true ? (
          <Button variant="outline" size="sm" onClick={onPlay}>
            <Icon name="play" />
            Play
          </Button>
        ) : null}
        {rule.see ? (
          <See view={rule.see.view} id={rule.see.id}>
            {rule.see.label}
          </See>
        ) : null}
      </footer>
    </article>
  )
}

// --- The movements, in one table. ---

/** Every named movement of the registry: its time under the settings in use, how often a person meets it, the rules it answers. */
export function MotionMovements() {
  const settings = useMotionSettings()
  return (
    <Section
      id="motion-movements"
      title="Every movement"
      note="The registry (src/internal/motion-registry.ts) names every movement the toolkit makes. A movement of the keyboard is still until you turn it on, and any movement can be turned off in Look, under Motion. The times are those of the preset and the settings in use now."
    >
      {MOVEMENT_GROUPS.map((group) => (
        <Row key={group} label={MOTION_TEXT.advanced.groups[group]}>
          <table className="w-full max-w-3xl text-start text-sm">
            <thead>
              <tr className="text-2xs text-ink-mute">
                <th scope="col" className="py-1 pe-3 text-start font-medium">Movement</th>
                <th scope="col" className="py-1 pe-3 text-start font-medium">Time</th>
                <th scope="col" className="py-1 pe-3 text-start font-medium">Met</th>
                <th scope="col" className="py-1 pe-3 text-start font-medium">Rules</th>
                <th scope="col" className="py-1 text-start font-medium">Now</th>
              </tr>
            </thead>
            <tbody>
              {movementsOf(group).map((name) => {
                const spec: MovementSpec = MOVEMENTS[name]
                const plays = movementPlays(name, settings)
                return (
                  <tr key={name} data-movement={name} className="border-t border-line">
                    <th scope="row" className="py-1.5 pe-3 text-start font-normal">
                      {spec.label}
                      <span className="block text-2xs text-ink-mute">{spec.tells}</span>
                    </th>
                    <td className="py-1.5 pe-3 tabular-nums">{plays ? `${movementMs(name, settings)} ms` : '0 ms'}</td>
                    <td className="py-1.5 pe-3 text-ink-soft">{spec.frequency}</td>
                    <td className="py-1.5 pe-3 text-ink-soft tabular-nums">{spec.rules.join(', ')}</td>
                    <td className="py-1.5 text-ink-soft">{plays ? 'moves' : 'still'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Row>
      ))}
    </Section>
  )
}

// --- Navigation. ---

function TabsDemo({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('inbox')
  return (
    <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-80">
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
      <NavPages pages={stack} onBack={(to) => setStack((now) => now.slice(0, now.findIndex((page) => page.id === to.id) + 1))}>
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
  const [side, setSide] = React.useState<'left' | 'right' | 'bottom' | null>(null)
  return (
    <>
      {(['left', 'right', 'bottom'] as const).map((name) => (
        <Button key={name} variant="outline" onClick={() => setSide(name)}>
          A drawer from the {name}
        </Button>
      ))}
      <Sheet open={side !== null} onOpenChange={(open) => (open ? undefined : setSide(null))}>
        <SheetContent side={side ?? 'left'} animated={animated}>
          <SheetHeader>
            <SheetTitle>A drawer</SheetTitle>
            <SheetDescription>It comes from its edge in 320 ms and goes back to it in 150.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** The navigations that move: tabs, the pages of a path, drawers, and where the sidebar and the inspector are shown. */
export function MotionNavigation({ animated }: { animated: boolean }) {
  const gallery = React.useMemo(() => ({ animated, onSettings: () => {} }), [animated])
  return (
    <Section
      id="motion-navigation"
      title="Moving around"
      note="Each navigation keeps one direction: forward and a tab to the right come from the end, back and a tab to the left from the start (and the reverse where the page is written from the right). The panel of a tab is still by default, since it is changed from the keyboard many times a day: turn it on in Look, under Motion, each movement."
    >
      <Gallery.Provider value={gallery}>
        <Row label="tabs">
          <TabsDemo animated={animated} />
        </Row>
        <Row label="pages of a path">
          <PagesDemo />
        </Row>
        <Row label="drawers">
          <DrawerDemo animated={animated} />
        </Row>
        <Row label="sidebar and inspector">
          <span className="text-sm text-ink-soft">
            The sidebar and its groups are in <See view="components" id="motion-open">What opens in place</See>. The inspector is the Look panel of this page: open it from the bar and shut it again.
          </span>
        </Row>
      </Gallery.Provider>
    </Section>
  )
}

// --- The person's own choice. ---

/** What a person can change, as `MotionChoice` draws it for an app: a switch, three presets, the curve, the pace and each movement. */
export function MotionSettingsSection({ kept, onChange }: { kept: KeptMotion; onChange: (next: Partial<KeptMotion>) => void }) {
  return (
    <Section
      id="motion-settings"
      title="Settings: how it moves"
      note="The same choice every app of the suite offers, one place for all of it (MotionChoice, kept with useKeptMotion and put on the page with applyKeptMotion; the presets are also in the palette, with useMotionCommands). It is live here: every card and every table of this group follows it."
    >
      <div className="w-full max-w-xl">
        <MotionChoice value={kept} onChange={onChange} text={MOTION_TEXT} />
      </div>
    </Section>
  )
}
