// The registry of the toolkit's movements: the one place that says how long, how far, how big and how often. The times
// (`MOTION_TIMES`), the travel (`MOTION_TRAVEL`), the scales (`MOTION_SCALE`), the resistances, the stagger, the
// follow-through, the busy times, the two springs and every named movement (`MOVEMENTS`) are written here and nowhere
// else; the stylesheet's `:root` repeats only the first paint, `motionVariables` (motion.ts) writes the rest on the
// root, and what moves by script reads them from here. The person's choices (`MotionSettings`: a preset, a movement
// turned off, a keyboard movement turned on, a speed for one movement, a behaviour switched) are resolved here too, so
// an app can offer them with `MotionChoice` and keep them with `applyKeptMotion` (assemblies/motion-commands.tsx). It
// has no React and loads nothing.

/** The toolkit's times, in milliseconds. Fluent 2's `faster`, `fast` and `normal`, and two longer ones for rare moments. */
export const MOTION_TIMES = { faster: 100, fast: 150, normal: 200, large: 320, peak: 400 } as const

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
export const MOTION_SCALE = { press: 0.96, pressSmall: 0.92, pressWide: 0.985, popupFrom: 0.97, popupLeave: 0.98, chipFrom: 0.92, stampFrom: 0.65, markFrom: 0.5, cue: 1.12, detent: 1.18, pop: 1.08 } as const

/** How much of a drag past its end shows: past a threshold a row or a notice follows by this fraction (`rubberBand`); a page at the end of a path by `edge`. */
export const MOTION_RESIST = { rubber: 0.35, edge: 0.25 } as const

/**
 * The rest of the numbers a movement needs. `stagger`: rows that arrive together after a gesture come this many
 * milliseconds apart, the first `max` of them. `follow`: what is inside a moving container settles this long after it.
 * `busy`: a waiting button says so only after `showAfter`, and keeps saying it at least `holdFor` once shown. `hold`: a
 * press that confirms. `tooltip`: how long before a hint opens and how long it stays warm for the next one. `reject`:
 * how far a refusal swings, in pixels, in a calm and in a lively preset. `gap`: how long the place of a removed row
 * stays empty before the rows below close it (a list row, a quick list, a table row), so the eye sees what went.
 */
export const MOTION_TIMING = {
  stagger: { gap: 40, max: 6 },
  follow: 60,
  busy: { showAfter: 300, holdFor: 500 },
  hold: 900,
  tooltip: { open: 500, close: 300 },
  reject: { calm: 3, lively: 8 },
  gap: { row: 280, quick: 180, table: 220 },
} as const

/**
 * The two springs, for what changes place or size after a gesture. `calm` is nearly critically damped (about one part
 * in a hundred of overshoot: the owner's rule of 2026-11-28); `lively` has a small visible overshoot (about 4.6%) and is
 * kept for the rare moments: a thing turned on, a completion, the end of a path (the owner's rule of 2026-12-02).
 */
export const MOTION_SPRINGS = {
  calm: { stiffness: 300, damping: 28, mass: 1 },
  lively: { stiffness: 380, damping: 27.3, mass: 1 },
} as const

/** The name of a spring. */
export type MotionSpringName = keyof typeof MOTION_SPRINGS

/** How many points the spring's curve has in CSS, after its start. */
const SPRING_STEPS = 20

/**
 * A spring for CSS and scripts: its sampled easing and the time it takes to come within half a part in a hundred of
 * its end, in milliseconds.
 */
export function springEasing(spring: { stiffness: number; damping: number; mass: number } = MOTION_SPRINGS.calm) {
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
  chip: { label: 'Chips', group: 'press', time: 'fast', frequency: 'often', tells: 'a chip was added or pressed' },
  popup: { label: 'Menus and popovers', group: 'surfaces', time: 'fast', frequency: 'often', tells: 'where it came from' },
  tooltip: { label: 'Hints', group: 'surfaces', time: 'faster', frequency: 'often', tells: 'the name of the control' },
  dialog: { label: 'Windows', group: 'surfaces', time: 'fast', frequency: 'rare', tells: 'answer this now' },
  drawer: { label: 'Drawers and sheets', group: 'surfaces', time: 'large', frequency: 'rare', tells: 'a layer that came from its edge' },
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
  rubber: { label: 'Swipe resistance', group: 'lists', time: 'normal', spring: 'calm', frequency: 'often', tells: 'the end is here' },
  detent: { label: 'Threshold reached', group: 'lists', time: 'fast', frequency: 'often', tells: 'it acts if you let go' },
  deck: { label: 'Deck cards', group: 'lists', time: 'large', frequency: 'often', tells: 'decided right or left' },
  'card-land': { label: 'Cards placed', group: 'lists', time: 'fast', frequency: 'often', tells: 'the card is in its column' },
  pulse: { label: 'Command pulse', group: 'feedback', time: 'fast', frequency: 'often', tells: 'the command ran' },
  reject: { label: 'Refusal', group: 'feedback', time: 'peak', frequency: 'rare', tells: 'it was refused' },
  cue: { label: 'Count cue', group: 'feedback', time: 'normal', frequency: 'often', tells: 'a number changed elsewhere' },
  stamp: { label: 'Check marks', group: 'feedback', time: 'fast', frequency: 'rare', tells: 'it is checked' },
  progress: { label: 'Progress and steps', group: 'feedback', time: 'normal', frequency: 'often', tells: 'how far it is' },
  live: { label: 'Live values', group: 'feedback', time: 'faster', frequency: 'often', tells: 'the value as it is now' },
  note: { label: 'Notes appearing', group: 'feedback', time: 'normal', frequency: 'rare', tells: 'something to read arrived' },
  'note-transfer': { label: 'Notes applied to a step', group: 'feedback', time: 'normal', frequency: 'often', tells: 'which step received the queued note' },
  'result-arrival': { label: 'Preview ready', group: 'feedback', time: 'fast', frequency: 'often', tells: 'the preview is ready to read' },
  busy: { label: 'Waiting', group: 'feedback', time: 'faster', frequency: 'often', essential: true, tells: 'it is working' },
  hold: { label: 'Hold to confirm', group: 'feedback', time: 'faster', frequency: 'rare', essential: true, tells: 'keep pressing to confirm' },
  pop: { label: 'Turned on', group: 'moments', time: 'peak', spring: 'lively', frequency: 'rare', tells: 'it is on' },
  peak: { label: 'End of a path', group: 'moments', time: 'peak', spring: 'lively', frequency: 'rare', tells: 'you finished' },
} as const satisfies Record<string, MovementSpec>

/** The name of a movement. */
export type MovementName = keyof typeof MOVEMENTS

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
  premium: { label: 'Premium', hint: 'Longer moments, a small bounce, rows that arrive one after the other.', times: { ...MOTION_TIMES }, bounce: true, stagger: true, follow: true, swing: MOTION_TIMING.reject.lively, onlyEssential: false },
  calm: { label: 'Calm', hint: 'Short and flat: nothing over 200 ms and no bounce.', times: { ...MOTION_TIMES, large: MOTION_TIMES.normal, peak: MOTION_TIMES.normal }, bounce: false, stagger: false, follow: false, swing: MOTION_TIMING.reject.calm, onlyEssential: false },
  quiet: { label: 'Quiet', hint: 'Only what answers a press: the press, the colours and the waiting.', times: { ...MOTION_TIMES, large: MOTION_TIMES.normal, peak: MOTION_TIMES.normal }, bounce: false, stagger: false, follow: false, swing: MOTION_TIMING.reject.calm, onlyEssential: true },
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

/** Whether a movement plays under these settings: it is not turned off, a keyboard one was turned on, and the preset keeps it. */
export function movementPlays(name: MovementName, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): boolean {
  const spec: MovementSpec = MOVEMENTS[name]
  if (settings.off.includes(name)) return false
  if (spec.frequency === 'keyboard' && !settings.on.includes(name)) return false
  if (MOTION_PRESETS[settings.preset].onlyEssential && spec.essential !== true) return false
  return true
}

/**
 * How long a movement takes under these settings, in milliseconds at the toolkit's own pace: 0 when it does not play.
 * A movement with a spring takes the time of its spring (the calm one when the preset has no bounce).
 */
export function movementMs(name: MovementName, settings: MotionSettings = DEFAULT_MOTION_SETTINGS): number {
  if (!movementPlays(name, settings)) return 0
  const spec: MovementSpec = MOVEMENTS[name]
  const preset = MOTION_PRESETS[settings.preset]
  const spring = spec.spring === 'lively' && !effectPlays('bounce', settings) ? 'calm' : spec.spring
  const base = spring === undefined
    ? preset.times[spec.time]
    : Math.min(springEasing(MOTION_SPRINGS[spring]).ms, preset.times.peak)
  return Math.round(base * (settings.speed[name] ?? 1))
}

/** The CSS custom property that holds the time of a movement: `--motion-t-press`. */
export function movementVariable(name: MovementName): string {
  return `--motion-t-${name}`
}

/**
 * Everything the stylesheet reads of the registry, as custom properties for the root, for these settings at a pace: the
 * times, the travel, the scales, the stagger and the follow-through, the swing of a refusal, the two springs and the
 * time of every named movement (`--motion-t-<name>`, 0 for one that does not play). The curves are `motionVariables`'.
 */
export function registryVariables(settings: MotionSettings = DEFAULT_MOTION_SETTINGS, pace = 1): Record<string, string> {
  const preset = MOTION_PRESETS[settings.preset]
  const ms = (value: number) => `${Math.round(value * pace)}ms`
  const px = (value: number) => `${value}px`
  const calm = springEasing(MOTION_SPRINGS.calm)
  const bounce = effectPlays('bounce', settings)
  const lively = bounce ? springEasing(MOTION_SPRINGS.lively) : calm
  const vars: Record<string, string> = {
    '--motion-faster': ms(preset.times.faster),
    '--motion-fast': ms(preset.times.fast),
    '--motion-normal': ms(preset.times.normal),
    '--motion-large': ms(preset.times.large),
    '--motion-peak': ms(preset.times.peak),
    '--motion-stagger': effectPlays('stagger', settings) ? ms(MOTION_TIMING.stagger.gap) : '0ms',
    '--motion-follow': effectPlays('follow', settings) ? ms(MOTION_TIMING.follow) : '0ms',
    '--motion-swing': px(effectPlays('swing', settings) ? MOTION_TIMING.reject.lively : MOTION_TIMING.reject.calm),
    // The springs keep their own curves under every feel; only the pace stretches them.
    '--motion-spring': calm.linear,
    '--motion-spring-ms': ms(Math.min(calm.ms, preset.times.peak)),
    '--motion-spring-lively': lively.linear,
    '--motion-spring-lively-ms': ms(Math.min(lively.ms, preset.times.peak)),
    '--motion-scale-press': String(MOTION_SCALE.press),
    '--motion-scale-press-small': String(MOTION_SCALE.pressSmall),
    '--motion-scale-press-wide': String(MOTION_SCALE.pressWide),
    '--motion-scale-popup-from': String(MOTION_SCALE.popupFrom),
    '--motion-scale-popup-leave': String(MOTION_SCALE.popupLeave),
    '--motion-scale-chip-from': String(MOTION_SCALE.chipFrom),
    '--motion-scale-stamp-from': String(MOTION_SCALE.stampFrom),
    '--motion-scale-cue': String(MOTION_SCALE.cue),
    '--motion-scale-detent': String(MOTION_SCALE.detent),
    // How far a thing done grows past its size before it settles: nothing in a preset without a bounce.
    '--motion-scale-pop': String(bounce ? MOTION_SCALE.pop : 1),
  }
  for (const [name, value] of Object.entries(MOTION_TRAVEL)) vars[`--motion-travel-${name}`] = px(value)
  for (const name of MOVEMENT_NAMES) vars[movementVariable(name)] = ms(movementMs(name, settings))
  return vars
}
