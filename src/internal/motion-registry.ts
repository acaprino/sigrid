// The registry of the toolkit's movements: the one place that says how long, how far, how big and how often. The times
// (`MOTION_TIMES`), the travel (`MOTION_TRAVEL`), the scales (`MOTION_SCALE`), the resistances, the stagger, the
// follow-through, the busy times, the springs and every named movement (`MOVEMENTS`) are written here and nowhere
// else; the stylesheet's `:root` repeats only the first paint, `motionVariables` (motion.ts) writes the rest on the
// root, and what moves by script reads them from here. The person's choices (`MotionSettings`: a preset, a movement
// turned off, a keyboard movement turned on, a speed for one movement, a behaviour switched) are resolved here too, so
// an app can offer them with `MotionChoice` and keep them with `applyKeptMotion` (assemblies/motion-commands.tsx). It
// has no React and loads nothing.

/** The toolkit's times, in milliseconds: tight tactical steps for responsive feedback and calm moments. */
export const MOTION_TIMES = { faster: 90, fast: 140, normal: 190, large: 280, peak: 340 } as const

/** The name of a time of the toolkit. */
export type MotionTime = keyof typeof MOTION_TIMES

/**
 * How far a thing travels as it enters or leaves, in pixels on the 4px grid: the larger the surface, the longer the way,
 * and always a small part of its own size. `swipe` is how far a page waits beside the one under the finger; `exit` how
 * far a row goes as it leaves.
 */
export const MOTION_TRAVEL = { hint: 4, card: 8, row: 8, leave: 8, page: 16, notice: 24, sheet: 32, exit: 36, swipe: 56 } as const

/** Above this distance a note cues its destination in place instead of crossing the interface. */
export const NOTE_TRANSFER_MAX_PX = 128

/** The scales of what is itself pressed, stamped or cued. A surface that opens starts at `popupFrom` and leaves to `popupLeave`. */
export const MOTION_SCALE = { press: 0.96, pressSmall: 0.93, pressWide: 0.988, popupFrom: 0.965, richPopupFrom: 0.94, popupLeave: 0.98, chipFrom: 0.94, stampFrom: 0.72, markFrom: 0.55, cue: 1.08, detent: 1.12, pop: 1.05 } as const

/** How much of a drag past its end shows: past a threshold a row or a notice follows by this fraction (`rubberBand`); a page at the end of a path by `edge`. */
export const MOTION_RESIST = { rubber: 0.35, edge: 0.25 } as const

/**
 * The rest of the numbers a movement needs. `stagger`: rows that arrive together after a gesture come this many
 * milliseconds apart, the first `max` of them. `follow`: what is inside a moving container settles this long after it.
 * `busy`: a waiting button says so only after `showAfter`, keeps saying it at least `holdFor` once shown, and its ring
 * goes round once every `turn`. `hold`: a press that confirms. `tooltip`: how long before a hint opens and how long it stays warm for the next one. `reject`:
 * how far a refusal swings, in pixels, in a calm and in a lively preset. `gap`: how long the place of a removed row
 * stays empty before the rows below close it (a list row, a quick list, a table row), so the eye sees what went.
 * `popupItems`: the choices of a menu that opens come this many milliseconds apart, the first `max` of them; the gap
 * is half the rows' own, so the last choice is there within a quarter of a second of the press.
 * `attention`: how long the one pass of light of `Attention` takes to cross its part, by the form a theme asks for
 * (`ThemeDef.attention`): the soft `sheen`, or the thin `laser` line, which is quicker. It is a movement far
 * longer than `peak`, because it is a thing to notice and not an answer to a gesture: it plays once and never loops.
 * `figure`: how long the figure of `BodyProgress` takes to turn twice while it fills, the first time it is in sight on a
 * page. It is the other movement longer than `peak`, for the same reason and with the same limit: once, never a loop.
 */
export const MOTION_TIMING = {
  stagger: { gap: 32, max: 6 },
  popupItems: { gap: 16, max: 6 },
  follow: 45,
  busy: { showAfter: 300, holdFor: 500, turn: 720 },
  hold: 900,
  tooltip: { open: 450, close: 260 },
  reject: { calm: 3, lively: 6 },
  gap: { row: 240, quick: 160, table: 200 },
  magnetic: { maxPx: 10, strength: 0.25 },
  attention: { sheen: 1360, laser: 1020 },
  figure: 1900,
} as const

/**
 * The three springs, for what changes place or size after a gesture. `calm` is slightly underdamped (~0.3% overshoot).
 * Shared layout markers use `MOTION_PHYSICS.calm` below for zero overshoot. `lively` adds a tight tactile snap (~4.9% overshoot) for rare completions and turns.
 * `bouncy` adds a bounded elastic settle (~4.8% overshoot, strictly inside the 2px switch inset and within 340 ms) for opt-in bouncy controls.
 */
export const MOTION_SPRINGS = {
  calm: { stiffness: 460, damping: 36, mass: 0.9 },
  lively: { stiffness: 520, damping: 30, mass: 0.9 },
  bouncy: { stiffness: 580, damping: 30, mass: 0.8 },
} as const

/** The name of a spring. */
export type MotionSpringName = keyof typeof MOTION_SPRINGS

/**
 * Physical spring profiles for Motion-driven primitives (calibrated from Motion Primitives, MIT).
 * Scaled cleanly by pace and per-movement speed in `resolveMotionSpring` while preserving damping ratio.
 */
export const MOTION_PHYSICS = {
  calm: { stiffness: 460, damping: 41, mass: 0.9 },
  // Critically damped (ζ ≈ 1.01, zero overshoot) fast pointer follower matching `hover-follow`'s 90 ms `faster` budget.
  follow: { stiffness: 1500, damping: 35, mass: 0.2 },
  press: MOTION_SPRINGS.lively,
  digit: { stiffness: 280, damping: 18, mass: 0.3 },
  magnetic: { stiffness: 180, damping: 16, mass: 0.35 },
  spotlight: { stiffness: 1400, damping: 34, mass: 0.2 },
  layout: { stiffness: 390, damping: 22, mass: 0.65 },
  surface: { stiffness: 320, damping: 22, mass: 0.7 },
  // `WidgetGrid`, fitted to the feel of Kokonut UI's Widget Grid (its 120 Hz integrator of k 420 ζ 0.76, k 520 ζ 0.82
  // and k 260 ζ 0.6 settles as these do): a cell travelling home, thrown or reflowed; rising as it is lifted; leaning
  // toward the drag.
  grid: { stiffness: 488, damping: 36, mass: 1 },
  lift: { stiffness: 625, damping: 45, mass: 1 },
  tilt: { stiffness: 284, damping: 21, mass: 1 },
} as const

/** The name of a physical spring profile for Motion Primitives. */
export type MotionPhysicsName = keyof typeof MOTION_PHYSICS

/** A Motion-compatible transition resolved from Sigrid's registry without statically importing `motion`. */
export type MotionSpringTransition =
  | { readonly duration: 0 }
  | { readonly type: 'spring'; readonly stiffness: number; readonly damping: number; readonly mass: number }
  | { readonly type: 'spring'; readonly bounce: 0; readonly duration: number }

/** How many points the spring's curve has in CSS, after its start. */
const SPRING_STEPS = 20

/**
 * A spring for CSS and scripts: its sampled easing and the time it takes to come within half a part in a hundred of
 * its end, in milliseconds.
 */
export function springEasing(spring: { stiffness: number; damping: number; mass: number } = MOTION_SPRINGS.calm): SpringEasing {
  // The registry asks for the same three springs once for each movement that uses one, each time the variables are
  // written (the theme, the person's choice, the provider): each is sampled once.
  const key = `${spring.stiffness}|${spring.damping}|${spring.mass}`
  const known = SPRING_EASINGS.get(key)
  if (known) return known
  const sampled = sampleSpring(spring)
  if (SPRING_EASINGS.size >= 32) SPRING_EASINGS.clear()
  SPRING_EASINGS.set(key, sampled)
  return sampled
}

type SpringEasing = { readonly ms: number; readonly linear: string; readonly ease: (progress: number) => number }
const SPRING_EASINGS = new Map<string, SpringEasing>()

function sampleSpring(spring: { stiffness: number; damping: number; mass: number }): SpringEasing {
  const w = Math.sqrt(spring.stiffness / spring.mass)
  const z = spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass))
  const wd = w * Math.sqrt(Math.max(0, 1 - z * z))
  const at = (t: number) => (z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t)) : 1 - Math.exp(-w * t) * (1 + w * t))
  const seconds = Math.log(200) / (Math.min(z, 1) * w)
  const points = Array.from({ length: SPRING_STEPS + 1 }, (_, i) => (i === SPRING_STEPS ? 1 : Number(at((seconds * i) / SPRING_STEPS).toFixed(3))))
  const ease = (progress: number) => {
    const position = progress * SPRING_STEPS
    const index = Math.floor(position)
    const from = points[index] ?? 1
    const to = points[index + 1] ?? from
    return from + (to - from) * (position - index)
  }
  return { ms: Math.round(seconds * 1000), linear: `linear(${points.join(', ')})`, ease }
}

/**
 * How a drag past its end shows: up to `threshold` the thing follows the finger one to one; past it, only
 * `resistance` of the extra distance, never farther than `limit` from the start. The sign is kept.
 */
export function rubberBand(distance: number, threshold: number, limit = Number.POSITIVE_INFINITY, resistance: number = MOTION_RESIST.rubber): number {
  const over = Math.abs(distance)
  if (over <= threshold) return distance
  return Math.sign(distance) * Math.min(limit, threshold + (over - threshold) * resistance)
}

// --- The named movements. ---

/** How often one person meets a movement in a day: it decides whether it plays by default. */
export type MotionFrequency = 'rare' | 'often' | 'keyboard'

/** Where a movement belongs in the settings: what it is for. */
export type MovementGroup = 'press' | 'surfaces' | 'navigation' | 'lists' | 'feedback' | 'moments'

/** The groups, in the order they are offered. */
export const MOVEMENT_GROUPS: readonly MovementGroup[] = ['press', 'surfaces', 'navigation', 'lists', 'feedback', 'moments']

/**
 * One named movement. `time` is its time, or the time of its spring when it has one; `frequency` says how often a person
 * meets it (a `keyboard` movement is swept from the keyboard many times a day and is still until the person turns it
 * on); `essential` ones stay in the quietest preset; `tells` is what it says to the person, the reason it exists.
 */
export type MovementSpec = {
  label: string
  group: MovementGroup
  time: MotionTime
  spring?: MotionSpringName
  frequency: MotionFrequency
  essential?: true
  /** Plays by default only in the `premium` (Rich) preset; opt in by name in Calm. Minimal still requires an essential movement. */
  richOnly?: true
  /** It has no end of its own: it goes on while its part is in view, each part at its own time. */
  endless?: true
  tells: string
}

/**
 * Every movement the toolkit makes, by name. The words are English placeholders, as every word a part says itself
 * (`WordsProvider` changes them: `motionChoice.advanced.movements`). Order is the order of the settings.
 */
export const MOVEMENTS = {
  press: { label: 'Press', group: 'press', time: 'faster', frequency: 'often', essential: true, tells: 'the press was felt' },
  colour: { label: 'Colour of state', group: 'press', time: 'faster', frequency: 'often', essential: true, tells: 'what is under the pointer' },
  'hover-follow': { label: 'Hover glide', group: 'press', time: 'faster', frequency: 'often', tells: 'the row the pointer is on' },
  magnetic: { label: 'Magnetic pull', group: 'press', time: 'fast', spring: 'calm', frequency: 'often', richOnly: true, tells: 'the control leans toward the pointer' },
  spotlight: { label: 'Pointer light', group: 'press', time: 'faster', frequency: 'often', richOnly: true, tells: 'a soft neutral light follows the pointer on the card' },
  'icon-morph': { label: 'Icon transform', group: 'press', time: 'large', frequency: 'often', tells: 'the icon turns into its opposite state' },
  'button-expand': { label: 'Expanding button', group: 'press', time: 'normal', spring: 'calm', frequency: 'often', tells: 'an icon button reveals its label on hover or focus' },
  'button-morph': { label: 'Async button morph', group: 'feedback', time: 'large', spring: 'calm', frequency: 'rare', tells: 'the button morphs into a spinner and confirmation' },
  chip: { label: 'Chips', group: 'press', time: 'fast', frequency: 'often', tells: 'a chip was added or pressed' },
  popup: { label: 'Menus and popovers', group: 'surfaces', time: 'fast', frequency: 'often', tells: 'where it came from' },
  'popup-items': { label: 'Menu choices arriving', group: 'surfaces', time: 'fast', frequency: 'often', richOnly: true, tells: 'the choices, in the order they are read' },
  'speed-dial': { label: 'Quick-action fan', group: 'surfaces', time: 'normal', spring: 'calm', frequency: 'rare', tells: 'quick actions fan out from the plus button' },
  'color-fan': { label: 'Colour fan', group: 'surfaces', time: 'large', spring: 'calm', frequency: 'rare', tells: 'the shade cards spread around their shared pin' },
  tooltip: { label: 'Hints', group: 'surfaces', time: 'faster', frequency: 'often', tells: 'the name of the control' },
  dialog: { label: 'Windows', group: 'surfaces', time: 'fast', frequency: 'rare', tells: 'answer this now' },
  drawer: { label: 'Drawers and sheets', group: 'surfaces', time: 'large', frequency: 'rare', tells: 'a layer that came from its edge' },
  'card-expand': { label: 'Expandable card', group: 'surfaces', time: 'large', spring: 'calm', frequency: 'rare', tells: 'the card expands from its place in the page' },
  'screen-expand': { label: 'Screen expansion', group: 'surfaces', time: 'large', spring: 'calm', frequency: 'rare', tells: 'the tapped card grows into the opened screen' },
  'avatar-spin': { label: 'Avatar picker', group: 'moments', time: 'large', spring: 'calm', frequency: 'rare', tells: 'a different portrait was chosen' },
  'media-expand': { label: 'Image expansion', group: 'surfaces', time: 'large', frequency: 'rare', tells: 'the thumbnail and the open image are the same' },
  palette: { label: 'Command palette', group: 'surfaces', time: 'fast', frequency: 'keyboard', tells: 'the palette is open' },
  toast: { label: 'Notices', group: 'surfaces', time: 'normal', frequency: 'rare', tells: 'done, and it can be undone' },
  'tab-pill': { label: 'Tab mark', group: 'navigation', time: 'normal', spring: 'calm', frequency: 'often', tells: 'the view you are on' },
  'tab-panel': { label: 'Tab panel', group: 'navigation', time: 'fast', frequency: 'keyboard', tells: 'the panel changed' },
  'nav-page': { label: 'Pages', group: 'navigation', time: 'large', frequency: 'rare', tells: 'forward or back one page' },
  'swipe-page': { label: 'Swipe between pages', group: 'navigation', time: 'normal', spring: 'calm', frequency: 'often', tells: 'the next page under the finger' },
  sidebar: { label: 'Sidebar', group: 'navigation', time: 'normal', frequency: 'rare', tells: 'the page takes the room' },
  inspector: { label: 'Inspector', group: 'navigation', time: 'normal', frequency: 'rare', tells: 'a column beside the page' },
  reveal: { label: 'Open in place', group: 'navigation', time: 'normal', frequency: 'rare', tells: 'it opened here' },
  'sheet-pile': { label: 'Stacked sheets', group: 'navigation', time: 'normal', spring: 'calm', frequency: 'rare', tells: 'a sheet rising' },
  graph: { label: 'Graph navigation and paths', group: 'navigation', time: 'normal', frequency: 'often', tells: 'where nodes moved or which path became active' },
  'row-enter': { label: 'Rows added', group: 'lists', time: 'normal', frequency: 'often', tells: 'a row was added' },
  'row-exit': { label: 'Rows removed', group: 'lists', time: 'fast', frequency: 'often', tells: 'it is gone and can be brought back' },
  'row-close': { label: 'Gap closing', group: 'lists', time: 'normal', frequency: 'often', tells: 'the rows below take its place' },
  'row-restore': { label: 'Rows restored', group: 'lists', time: 'normal', frequency: 'often', tells: 'the row came back to its place' },
  reorder: { label: 'Rows making room', group: 'lists', time: 'normal', spring: 'calm', frequency: 'often', tells: 'where the dragged row will go' },
  'table-sort': { label: 'Table sort', group: 'lists', time: 'normal', spring: 'calm', frequency: 'often', tells: 'sorted rows move to their new positions' },
  rubber: { label: 'Swipe resistance', group: 'lists', time: 'normal', spring: 'calm', frequency: 'often', tells: 'the end is here' },
  detent: { label: 'Threshold reached', group: 'lists', time: 'fast', frequency: 'often', tells: 'it acts if you let go' },
  deck: { label: 'Deck cards', group: 'lists', time: 'large', frequency: 'often', tells: 'decided right or left' },
  'card-land': { label: 'Cards placed', group: 'lists', time: 'fast', frequency: 'often', tells: 'the card is in its column' },
  pulse: { label: 'Command pulse', group: 'feedback', time: 'fast', frequency: 'often', tells: 'the command ran' },
  reject: { label: 'Refusal', group: 'feedback', time: 'peak', frequency: 'rare', tells: 'it was refused' },
  cue: { label: 'Count cue', group: 'feedback', time: 'normal', frequency: 'often', tells: 'a number changed elsewhere' },
  'count-up': { label: 'Numeric count', group: 'feedback', time: 'large', frequency: 'often', tells: 'the figure counts smoothly to its new value' },
  stamp: { label: 'Check marks', group: 'feedback', time: 'fast', frequency: 'rare', tells: 'it is checked' },
  progress: { label: 'Progress and steps', group: 'feedback', time: 'normal', frequency: 'often', tells: 'how far it is' },
  live: { label: 'Live values', group: 'feedback', time: 'faster', frequency: 'often', tells: 'the value as it is now' },
  loop: { label: 'Continuous motion', group: 'feedback', time: 'peak', frequency: 'rare', richOnly: true, endless: true, tells: 'a part that keeps moving by itself while it is in view: a shimmer, a marquee, a living background' },
  attention: { label: 'Passing light', group: 'feedback', time: 'peak', frequency: 'rare', richOnly: true, tells: 'something new is here: one pass of light, never a loop' },
  note: { label: 'Notes appearing', group: 'feedback', time: 'normal', frequency: 'rare', tells: 'something to read arrived' },
  'note-transfer': { label: 'Notes applied to a step', group: 'feedback', time: 'normal', frequency: 'often', tells: 'which step received the queued note' },
  'word-handoff': { label: 'Words becoming a thing', group: 'feedback', time: 'large', frequency: 'often', tells: 'which words heard became the thing just added' },
  'result-arrival': { label: 'Preview ready', group: 'feedback', time: 'fast', frequency: 'often', tells: 'the preview is ready to read' },
  busy: { label: 'Waiting', group: 'feedback', time: 'faster', frequency: 'often', essential: true, tells: 'it is working' },
  hold: { label: 'Hold to confirm', group: 'feedback', time: 'faster', frequency: 'rare', essential: true, tells: 'keep pressing to confirm' },
  pop: { label: 'Turned on', group: 'moments', time: 'peak', spring: 'lively', frequency: 'rare', tells: 'it is on' },
  'pop-burst': { label: 'Reaction burst', group: 'moments', time: 'peak', spring: 'lively', frequency: 'rare', tells: 'a reaction pops with a brief burst' },
  'switch-bounce': { label: 'Bouncy switch', group: 'moments', time: 'peak', spring: 'bouncy', frequency: 'often', richOnly: true, tells: 'a switch thumb settles with a tactile bounce' },
  'figure-fill': { label: 'Figure filling', group: 'moments', time: 'peak', frequency: 'rare', richOnly: true, tells: 'how far you have come: the figure turns twice as it fills, the first time it is seen' },
  peak: { label: 'End of a path', group: 'moments', time: 'peak', spring: 'lively', frequency: 'rare', tells: 'you finished' },
} as const satisfies Record<string, MovementSpec>

/** The name of a movement. */
export type MovementName = keyof typeof MOVEMENTS

// Rich gives larger surfaces more time without slowing frequent presses or keyboard navigation.
const RICH_TIMES: Partial<Record<MovementName, MotionTime>> = {
  popup: 'normal', dialog: 'large', drawer: 'peak', 'nav-page': 'peak', toast: 'large',
}

/** Every movement's name, in the order of the settings. */
export const MOVEMENT_NAMES = Object.keys(MOVEMENTS) as MovementName[]

/** The movements of a group, in order. */
export function movementsOf(group: MovementGroup): MovementName[] {
  return MOVEMENT_NAMES.filter((name) => (MOVEMENTS[name] as MovementSpec).group === group)
}

/** True for a value that names a movement (one kept by the app between visits). */
export function isMovementName(value: unknown): value is MovementName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MOVEMENTS, value)
}

// --- The presets and what a person may change. ---

/** The presets, from the fullest to the quietest. */
export type MotionPresetName = 'premium' | 'calm' | 'quiet'

/** What a preset sets: the times of the longer movements, the bounce, the stagger, the follow-through and how far a refusal swings. */
export type MotionPreset = { label: string; hint: string; times: Record<MotionTime, number>; bounce: boolean; stagger: boolean; follow: boolean; swing: number; onlyEssential: boolean }

/** The presets, in the order they are offered. */
export const MOTION_PRESETS: Record<MotionPresetName, MotionPreset> = {
  premium: { label: 'Rich', hint: 'Full transitions up to 340 ms, subtle bounce and staggered lists.', times: { ...MOTION_TIMES }, bounce: true, stagger: true, follow: true, swing: MOTION_TIMING.reject.lively, onlyEssential: false },
  calm: { label: 'Calm', hint: 'Short and flat: max 190 ms, no bounce or stagger.', times: { ...MOTION_TIMES, large: MOTION_TIMES.normal, peak: MOTION_TIMES.normal }, bounce: false, stagger: false, follow: false, swing: MOTION_TIMING.reject.calm, onlyEssential: false },
  quiet: { label: 'Minimal', hint: 'Only essential press, state and waiting feedback.', times: { ...MOTION_TIMES, large: MOTION_TIMES.normal, peak: MOTION_TIMES.normal }, bounce: false, stagger: false, follow: false, swing: MOTION_TIMING.reject.calm, onlyEssential: true },
}

/** The names of the presets, in the order they are offered. */
export const MOTION_PRESET_NAMES: readonly MotionPresetName[] = ['premium', 'calm', 'quiet']

/** The preset a page starts with. */
export const DEFAULT_MOTION_PRESET: MotionPresetName = 'premium'

/** True for a value that names a preset. */
export function isMotionPreset(value: unknown): value is MotionPresetName {
  return typeof value === 'string' && (MOTION_PRESET_NAMES as readonly string[]).includes(value)
}

/**
 * The behaviours of a preset that a person may switch by themselves, whatever the preset says. `bounce`: a thing turned
 * on or finished grows a little past its size and settles. `stagger`: rows that arrive together come one after the
 * other. `follow`: what is inside a container that moves settles a moment after it. `swing`: a refusal swings wide.
 */
export type MotionEffect = 'bounce' | 'stagger' | 'follow' | 'swing'

/** The behaviours, in the order they are offered. */
export const MOTION_EFFECTS: readonly MotionEffect[] = ['bounce', 'stagger', 'follow', 'swing']

/** True for a value that names a behaviour. */
export function isMotionEffect(value: unknown): value is MotionEffect {
  return typeof value === 'string' && (MOTION_EFFECTS as readonly string[]).includes(value)
}

/** The limits of the speed of one movement, as a multiple of its own time. */
export const MOTION_SPEED = { min: 0.5, max: 2 } as const

/**
 * What the person chose: a preset, the movements turned off, the movements of the keyboard turned on again, the
 * speed of single movements, and the behaviours switched over what the preset says (`effects`; one left out follows
 * the preset). Nothing here turns motion on: `MotionProvider animated` does.
 */
export type MotionSettings = {
  preset: MotionPresetName
  off: readonly MovementName[]
  on: readonly MovementName[]
  speed: Readonly<Partial<Record<MovementName, number>>>
  effects?: Readonly<Partial<Record<MotionEffect, boolean>>> | undefined
}

/** What a page starts with. */
export const DEFAULT_MOTION_SETTINGS: MotionSettings = { preset: DEFAULT_MOTION_PRESET, off: [], on: [], speed: {}, effects: {} }

/** Whether a behaviour plays under these settings: the person's own choice, or else the preset's. */
export function effectPlays(effect: MotionEffect, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): boolean {
  const own = settings.effects?.[effect]
  if (own !== undefined) return own
  const preset = MOTION_PRESETS[settings.preset]
  return effect === 'swing' ? preset.swing === MOTION_TIMING.reject.lively : preset[effect]
}

/** Settings read from what an app kept (anything may be there): what is not valid is left out. */
export function readMotionSettings(value: unknown): MotionSettings {
  if (typeof value !== 'object' || value === null) return DEFAULT_MOTION_SETTINGS
  const given = value as Record<string, unknown>
  const names = (list: unknown) => (Array.isArray(list) ? list.filter(isMovementName) : [])
  const speed: Partial<Record<MovementName, number>> = {}
  if (typeof given.speed === 'object' && given.speed !== null) {
    for (const [name, factor] of Object.entries(given.speed)) if (isMovementName(name) && typeof factor === 'number' && Number.isFinite(factor)) speed[name] = Math.min(MOTION_SPEED.max, Math.max(MOTION_SPEED.min, factor))
  }
  const effects: Partial<Record<MotionEffect, boolean>> = {}
  if (typeof given.effects === 'object' && given.effects !== null) {
    for (const [name, on] of Object.entries(given.effects)) if (isMotionEffect(name) && typeof on === 'boolean') effects[name] = on
  }
  return { preset: isMotionPreset(given.preset) ? given.preset : DEFAULT_MOTION_PRESET, off: names(given.off), on: names(given.on), speed, effects }
}

/** Whether a movement plays under these settings: it is not turned off, a keyboard or rich-only one was allowed, and the preset keeps it. */
export function movementPlays(name: MovementName, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): boolean {
  const spec: MovementSpec = MOVEMENTS[name]
  if (settings.off.includes(name)) return false
  if (spec.frequency === 'keyboard' && !settings.on.includes(name)) return false
  if (MOTION_PRESETS[settings.preset].onlyEssential && spec.essential !== true) return false
  if (spec.richOnly && settings.preset !== 'premium' && !settings.on.includes(name)) return false
  return true
}

/** These settings with one movement turned on or off. A movement of the keyboard, or one only Rich plays, is opted in by name. */
export function withMovement(name: MovementName, on: boolean, settings: MotionSettings): MotionSettings {
  const spec: MovementSpec = MOVEMENTS[name]
  const optIn = spec.frequency === 'keyboard' || (spec.richOnly === true && settings.preset !== 'premium')
  const off = on ? settings.off.filter((other) => other !== name) : settings.off.includes(name) ? settings.off : [...settings.off, name]
  const turnedOn = !optIn ? settings.on : on ? (settings.on.includes(name) ? settings.on : [...settings.on, name]) : settings.on.filter((other) => other !== name)
  return { ...settings, off, on: turnedOn }
}

/**
 * What makes a thing move when the person did not decide it, the three a person who is easily pulled away may want
 * still: `itself` (it keeps going while it is in view, or starts the first time it is), `pointer` (the pointer only passed over it) and `elsewhere`
 * (something changed away from where they act). Everything else in the registry answers a press, a choice or a drag.
 */
export type MotionCause = 'itself' | 'pointer' | 'elsewhere'

/** The causes, in the order they are offered. */
export const MOTION_CAUSES: readonly MotionCause[] = ['itself', 'pointer', 'elsewhere']

/** The movements of each cause: one switch of `MotionChoice` holds them all. */
export const MOVEMENTS_BY_CAUSE: Readonly<Record<MotionCause, readonly MovementName[]>> = {
  itself: ['loop', 'figure-fill'],
  pointer: ['hover-follow', 'magnetic', 'spotlight', 'button-expand'],
  elsewhere: ['cue', 'attention', 'note-transfer', 'word-handoff'],
}

/** Whether anything of a cause moves under these settings. */
export function causePlays(cause: MotionCause, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): boolean {
  return MOVEMENTS_BY_CAUSE[cause].some((name) => movementPlays(name, settings))
}

/**
 * These settings with a cause held still or let go. Held: every movement of it is turned off. Let go: they return to
 * what the preset says, and where the preset plays none of them (a loop in Calm) they are opted in.
 */
export function withCause(cause: MotionCause, on: boolean, settings: MotionSettings): MotionSettings {
  const names = MOVEMENTS_BY_CAUSE[cause]
  if (!on) return names.reduce<MotionSettings>((next, name) => withMovement(name, false, next), settings)
  const back: MotionSettings = { ...settings, off: settings.off.filter((name) => !names.includes(name)) }
  return causePlays(cause, back) ? back : names.reduce<MotionSettings>((next, name) => withMovement(name, true, next), back)
}

/** How long the selected form of the passing light takes at the toolkit's own pace. */
export function attentionDuration(form: keyof typeof MOTION_TIMING.attention, settings: MotionSettings): number {
  return movementPlays('attention', settings) ? MOTION_TIMING.attention[form] * (settings.speed.attention ?? 1) : 0
}

/**
 * How long a movement takes under these settings, in milliseconds at the toolkit's own pace: 0 when it does not play.
 * A movement with a spring takes the time of its spring. The passing light uses the default form's time.
 */
export function movementMs(name: MovementName, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): number {
  if (name === 'attention') return Math.round(attentionDuration('sheen', settings))
  if (!movementPlays(name, settings)) return 0
  if (name === 'figure-fill') return Math.round(MOTION_TIMING.figure * (settings.speed[name] ?? 1))
  const spec: MovementSpec = MOVEMENTS[name]
  const preset = MOTION_PRESETS[settings.preset]
  const spring = (spec.spring === 'lively' || spec.spring === 'bouncy') && !effectPlays('bounce', settings) ? 'calm' : spec.spring
  const time = settings.preset === 'premium' ? RICH_TIMES[name] ?? spec.time : spec.time
  const base = spring === undefined
    ? preset.times[time]
    : Math.min(springEasing(MOTION_SPRINGS[spring]).ms, preset.times.peak)
  return Math.round(base * (settings.speed[name] ?? 1))
}

/** The CSS custom property that holds the time of a movement: `--motion-t-press`. */
export function movementVariable(name: MovementName): string {
  return `--motion-t-${name}`
}

/** Whether subtle focus blur transitions (`blur(4px) → 0`) are permitted under the active settings (Rich preset only). */
export function allowsMotionBlur(settings: MotionSettings = DEFAULT_MOTION_SETTINGS): boolean {
  return settings.preset === 'premium'
}

/**
 * Resolves a named movement and physical spring profile into a real Motion spring transition under the active
 * `MotionSettings` and `pace`.
 * - Disabled / off / non-essential under Minimal → `{ duration: 0 }`.
 * - Bounce enabled (Rich preset or explicit override) → physical spring (`stiffness`, `damping`, `mass`) with
 *   damping ratio preserved as `pace * speed` scales duration (`k' = k / s^2`, `c' = c / s`).
 * - Bounce off (Calm preset or explicit override) → critically damped spring (`bounce: 0`) capped to the preset time.
 */
export function resolveMotionSpring(
  name: MovementName,
  profile: MotionPhysicsName = 'layout',
  settings: MotionSettings = DEFAULT_MOTION_SETTINGS,
  pace = 1,
): MotionSpringTransition {
  if (!movementPlays(name, settings)) return { duration: 0 }
  const speed = settings.speed[name] ?? 1
  const scale = Math.max(0.25, pace * speed)
  if (effectPlays('bounce', settings)) {
    const base = MOTION_PHYSICS[profile]
    return {
      type: 'spring',
      stiffness: base.stiffness / (scale * scale),
      damping: base.damping / scale,
      mass: base.mass,
    }
  }
  const ms = Math.round(movementMs(name, settings) * pace)
  if (ms <= 0) return { duration: 0 }
  return { type: 'spring', bounce: 0, duration: Math.max(0.05, ms / 1000) }
}

/**
 * Everything the stylesheet reads of the registry, as custom properties for the root, for these settings at a pace: the
 * times, the travel, the scales, the stagger and the follow-through, the swing of a refusal, the two springs and the
 * time of every named movement (`--motion-t-<name>`, 0 for one that does not play), and the time of the pass of light
 * in each of its forms (`--motion-attention-sheen`, `--motion-attention-laser`). The curves are `motionVariables`'.
 */
export function registryVariables(settings: MotionSettings = DEFAULT_MOTION_SETTINGS, pace = 1): Record<string, string> {
  const preset = MOTION_PRESETS[settings.preset]
  const ms = (value: number) => `${Math.round(value * pace)}ms`
  const px = (value: number) => `${value}px`
  const calm = springEasing(MOTION_SPRINGS.calm)
  const bounce = effectPlays('bounce', settings)
  const press = movementPlays('press', settings)
  const rich = settings.preset === 'premium'
  // The choices of a menu arrive one after the other or not at all: without the stagger the movement is nothing.
  const popupItems = movementPlays('popup-items', settings) && effectPlays('stagger', settings)
  const lively = bounce ? springEasing(MOTION_SPRINGS.lively) : calm
  const bouncy = bounce ? springEasing(MOTION_SPRINGS.bouncy) : calm
  const vars: Record<string, string> = {
    '--motion-faster': ms(preset.times.faster),
    '--motion-fast': ms(preset.times.fast),
    '--motion-normal': ms(preset.times.normal),
    '--motion-large': ms(preset.times.large),
    '--motion-peak': ms(preset.times.peak),
    '--motion-stagger': effectPlays('stagger', settings) ? ms(MOTION_TIMING.stagger.gap) : '0ms',
    '--motion-stagger-popup': popupItems ? ms(MOTION_TIMING.popupItems.gap) : '0ms',
    '--motion-follow': effectPlays('follow', settings) ? ms(MOTION_TIMING.follow) : '0ms',
    '--motion-busy-turn': ms(MOTION_TIMING.busy.turn),
    '--motion-swing': px(effectPlays('swing', settings) ? MOTION_TIMING.reject.lively : MOTION_TIMING.reject.calm),
    // The springs keep their own curves under every feel; only the pace stretches them.
    '--motion-spring': calm.linear,
    '--motion-spring-ms': ms(Math.min(calm.ms, preset.times.peak)),
    '--motion-spring-lively': lively.linear,
    '--motion-spring-lively-ms': ms(Math.min(lively.ms, preset.times.peak)),
    '--motion-spring-bouncy': bouncy.linear,
    '--motion-spring-bouncy-ms': ms(Math.min(bouncy.ms, preset.times.peak)),
    '--motion-scale-press': String(press ? MOTION_SCALE.press : 1),
    '--motion-scale-press-small': String(press ? MOTION_SCALE.pressSmall : 1),
    '--motion-scale-press-wide': String(press ? MOTION_SCALE.pressWide : 1),
    '--motion-scale-popup-from': String(rich ? MOTION_SCALE.richPopupFrom : MOTION_SCALE.popupFrom),
    '--motion-scale-dialog-from': rich ? String(MOTION_SCALE.popupFrom) : 'none',
    '--motion-travel-dialog': px(rich ? MOTION_TRAVEL.page : MOTION_TRAVEL.card),
    '--motion-scale-popup-leave': String(MOTION_SCALE.popupLeave),
    '--motion-scale-chip-from': String(MOTION_SCALE.chipFrom),
    '--motion-scale-stamp-from': String(MOTION_SCALE.stampFrom),
    '--motion-scale-cue': String(MOTION_SCALE.cue),
    '--motion-scale-detent': String(movementPlays('detent', settings) ? MOTION_SCALE.detent : 1),
    // How far a thing done grows past its size before it settles: nothing in a preset without a bounce.
    '--motion-scale-pop': String(bounce ? MOTION_SCALE.pop : 1),
  }
  for (const [name, value] of Object.entries(MOTION_TRAVEL)) vars[`--motion-travel-${name}`] = px(value)
  for (const name of MOVEMENT_NAMES) vars[movementVariable(name)] = ms(movementMs(name, settings))
  if (!popupItems) vars[movementVariable('popup-items')] = '0ms'
  for (const form of ['sheen', 'laser'] as const) vars[`--motion-attention-${form}`] = ms(attentionDuration(form, settings))
  return vars
}
