// An agent at work, steered while it runs: what it is doing as a path of steps, the notes that wait for its next step,
// and the field a note is written in. A note either waits its turn (Enter, or the field's button: it goes in the queue
// and the agent takes it when it starts its next step) or is applied to the step under way at once (Ctrl+Enter, Cmd on a
// Mac, or «Now»). A note the agent took is shown under the step that took it, so a reader sees later which instruction
// changed which step. The app holds the run as data (the steps, the queue, the state) and talks to its agent; this part
// draws it and tells the app what the person did: queued a note, applied one now, took one away, paused, resumed.
// It is the toolkit's parts and nothing more: `Steps` for the plan, `PromptInput` for the field, `Button` for the rest.
// What it decides, so every app's run behaves alike: the one solid button is the field's, which queues (R3), and every
// other is `outline` or `ghost`; «Pause» and «Resume» are one button in one place, off with its reason once the run has
// ended, and the field is off then, neither left out (R14); the time is the app's words, written out, so a clock ticks
// only when the app says a new one; nothing moves by itself. Queueing, applying, taking away and a note taken by a
// step are said to screen readers in a polite live region.
// With motion on (`animated`, or `MotionProvider`) a note that joins the queue, and one a step takes, rises into its
// place as a row added to a list does (those that arrive together one after the other), and the icon of the pause
// button is stamped when the run changes state; never at the first paint. A run under way has the theme's second
// colour as a dot before its state (the spot: what is running now); it stands still. A note confirmed by its id also
// cues its destination. The small mark travels only between nearby visible points.
import { watchEllipsis, watchHeading } from '../internal/typography'
import * as React from 'react'
import { cn } from '../lib/utils'
import { motionCurve, moveMs, useMotionAllowed, useMotionSettings } from '../internal/motion'
import { MOTION_SCALE, NOTE_TRANSFER_MAX_PX, movementPlays } from '../internal/motion-registry'
import { useStagger } from '../internal/stagger'
import { Dot } from '../primitives/dot'
import { useWords } from '../words'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { SwapLabel } from '../internal/swap-label'
import { Steps, type StepItem } from '../components/steps'
import { formatKeys } from './commands'
import { PromptInput } from '../components/prompt-input'

/** A note for the agent: what the person asked of it while it works. */
export type SteeringNote = {
  id: string
  text: string
}

/** One step of the agent's plan. */
export type SteeringStep = {
  id: string
  /** The name of the step, short. */
  label: string
  /** What became of it. `todo` by default. */
  status?: StepItem['status']
  /** A short fact at the end of its row, written out («2 min», «3 of 6»). */
  meta?: string | undefined
  /** How far it is while it runs, from 0 to 100: a thin bar under its name. */
  progress?: number | undefined
  /** The notes it took, in the order it took them: shown under its name. */
  notes?: readonly SteeringNote[] | undefined
}

export type AgentSteeringProps = {
  /** What the agent is working on: the heading. */
  title: string
  /** The name of the agent or of its model, under the title. */
  agent?: string | undefined
  /** How long the run has taken, written out by the app («2 min 10 s»): the app says a new one as the time passes. */
  elapsed?: string | undefined
  /** The plan, in its order. */
  steps: readonly SteeringStep[]
  /** The notes that wait for the next step, oldest first. A note the agent takes leaves it and joins a step's `notes`, with the same `id`. */
  queue: readonly SteeringNote[]
  /** The state of the run. `running` by default; `done` turns the field and the pause button off. */
  status?: 'running' | 'paused' | 'done' | undefined
  /** The person wrote a note for the next step: the app adds it to `queue`. Omit (or set `composer={false}`) when paired beside `Chat`, whose own `PromptInput` already owns the screen's composer (R3). */
  onQueue?: ((text: string) => void) | undefined
  /** Show the built-in `PromptInput` composer at the foot. Defaults to `true` when `onQueue` is supplied. */
  composer?: boolean | undefined
  /**
   * The person wants a note applied to the step under way at once: a new one (its text), or one that waits (its text
   * and its `id`, for the app to take it out of `queue`). Absent: notes only wait, and there is no «Now».
   */
  onInterrupt?: ((text: string, queuedId?: string) => void) | undefined
  /** The person took a waiting note away. Absent: no button. */
  onRemove?: ((id: string) => void) | undefined
  /** Run again from a step that failed (its `id`): «Retry from here» under it. Absent: no button. */
  onRetry?: ((id: string) => void) | undefined
  /** Pause the run, and take it up again. With neither, there is no button. */
  onPause?: (() => void) | undefined
  onResume?: (() => void) | undefined
  /** The text of the field, when the app keeps it (a suggestion to start from). */
  draft?: string | undefined
  onDraftChange?: ((text: string) => void) | undefined
  /** What the field shows while empty. Absent: the toolkit's words. */
  placeholder?: string | undefined
  /** The most characters a note may have. */
  maxLength?: number | undefined
  /** Its buttons answer the press with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

type NotePoint = { x: number; y: number }
type NoteTransfers = Map<string, NotePoint | null>
type TransferSectionProps = React.ComponentPropsWithoutRef<'section'> & {
  movedNotes: boolean
  queue: readonly SteeringNote[]
  steps: readonly SteeringStep[]
  rootRef: (el: HTMLElement | null) => void
}

/** Read the point of a visible mark, including the scroll panes that can clip it. */
function notePoint(mark: HTMLElement): NotePoint | null {
  const view = mark.ownerDocument.defaultView
  if (!view || view.getComputedStyle(mark).visibility !== 'visible') return null
  const { top, bottom, left, right, width, height } = mark.getBoundingClientRect()
  const x = (left + right) / 2
  const y = (top + bottom) / 2
  const viewport = view.visualViewport
  const start = viewport?.offsetLeft ?? 0
  const upper = viewport?.offsetTop ?? 0
  if (!width || !height || x < start || y < upper || x >= start + (viewport?.width ?? view.innerWidth) || y >= upper + (viewport?.height ?? view.innerHeight)) return null
  for (let el = mark.parentElement; el && el !== mark.ownerDocument.body; el = el.parentElement) {
    const { overflowX, overflowY } = view.getComputedStyle(el)
    if ((!overflowX || overflowX === 'visible') && (!overflowY || overflowY === 'visible')) continue
    const bounds = el.getBoundingClientRect()
    const l = bounds.left + el.clientLeft
    const t = bounds.top + el.clientTop
    if (overflowX && overflowX !== 'visible' && (x < l || x >= l + el.clientWidth)) return null
    if (overflowY && overflowY !== 'visible' && (y < t || y >= t + el.clientHeight)) return null
  }
  return { x, y }
}

/** Keep the queue's old geometry until the host commits the matching note under a step. */
class TransferSection extends React.Component<TransferSectionProps, unknown, NoteTransfers | null> {
  private root: HTMLElement | null = null
  private queued = new Set<string>()
  private applied = new Set<string>()
  private animations = new Set<Animation>()

  private attach = (el: HTMLElement | null) => {
    this.root = el
    this.props.rootRef(el)
  }

  private remember() {
    for (const note of this.props.queue) this.queued.add(note.id)
    for (const step of this.props.steps) for (const note of step.notes ?? []) this.applied.add(note.id)
  }

  private stopAnimations() {
    for (const animation of this.animations) animation.cancel()
    this.animations.clear()
  }

  componentDidMount() { this.remember() }
  componentWillUnmount() { this.stopAnimations() }

  getSnapshotBeforeUpdate(): NoteTransfers | null {
    if (!this.props.movedNotes || !this.root) return null
    const next = new Map<string, NotePoint | null>()
    for (const step of this.props.steps) {
      for (const note of step.notes ?? []) {
        if (this.queued.has(note.id) && !this.applied.has(note.id)) next.set(note.id, null)
      }
    }
    if (!next.size) return null
    const remaining = new Set(this.props.queue.map(({ id }) => id))
    for (const mark of this.root.querySelectorAll<HTMLElement>('[data-note-from]')) {
      const id = mark.dataset['noteFrom']!
      if (next.has(id) && !remaining.has(id)) next.set(id, notePoint(mark))
    }
    return next
  }

  componentDidUpdate(_props: TransferSectionProps, _state: unknown, from: NoteTransfers | null) {
    this.remember()
    if (!this.props.movedNotes) return this.stopAnimations()
    if (!from || !this.root) return
    const duration = moveMs('note-transfer')
    if (!duration) return
    const easing = `cubic-bezier(${motionCurve('move').join(', ')})`
    for (const mark of this.root.querySelectorAll<HTMLElement>('[data-note-to]')) {
      const id = mark.dataset['noteTo']!
      if (!from.has(id) || typeof mark.animate !== 'function') continue
      const source = from.get(id)
      const destination = source ? notePoint(mark) : null
      const dx = source && destination ? source.x - destination.x : 0
      const dy = source && destination ? source.y - destination.y : 0
      const distance = Math.hypot(dx, dy)
      const keyframes = distance > 0 && distance <= NOTE_TRANSFER_MAX_PX
        ? { translate: [`${dx}px ${dy}px`, '0px 0px'] }
        : { scale: [1, MOTION_SCALE.cue, 1] }
      const animation = mark.animate(keyframes, { duration, easing })
      this.animations.add(animation)
      animation.onfinish = animation.oncancel = () => { this.animations.delete(animation) }
    }
  }

  render() {
    const { movedNotes, queue, steps, rootRef, ...props } = this.props
    return <section ref={this.attach} {...props} />
  }
}

/** An agent at work, steered while it runs: its plan, the notes that wait for its next step, and the field a note is written in. */
function AgentSteering({ title, agent, elapsed, steps, queue, status = 'running', onQueue, composer, onInterrupt, onRemove, onRetry, onPause, onResume, draft, onDraftChange, placeholder, maxLength, animated, className }: AgentSteeringProps) {
  const all = useWords()
  const words = all.steering
  const [own, setOwn] = React.useState('')
  const text = draft ?? own
  const setText = (next: string) => {
    if (draft === undefined) setOwn(next)
    onDraftChange?.(next)
  }
  const [said, setSaid] = React.useState('')
  // What is there at the first paint does not move: the rows are marked as entering only from the second paint on.
  const allowed = useMotionAllowed(animated)
  const motionSettings = useMotionSettings()
  const [shown, setShown] = React.useState(false)
  const [root, setRoot] = React.useState<HTMLElement | null>(null)
  React.useEffect(() => setShown(true), [])
  useStagger(root, allowed && shown, '[data-slot="agent-steering-queue"] > li, [data-slot="agent-steering-notes"] > li')
  const done = status === 'done'
  const ready = text.trim() !== '' && !done

  // A note that joins a step after the first paint is said once: «A note was taken by the step Read the code».
  const known = React.useRef<Set<string> | null>(null)
  React.useEffect(() => {
    const first = known.current === null
    const seen = known.current ?? new Set<string>()
    let taken = ''
    for (const step of steps) {
      for (const note of step.notes ?? []) {
        if (!seen.has(note.id)) {
          seen.add(note.id)
          if (!first) taken = words.taken(step.label)
        }
      }
    }
    known.current = seen
    if (taken !== '') setSaid(taken)
  }, [steps, words])

  const queueNote = (note: string) => {
    if (!onQueue) return
    onQueue(note)
    setSaid(words.queued)
  }
  const showComposer = (composer ?? onQueue !== undefined) && onQueue !== undefined
  const applyNow = (note: string, queuedId?: string) => {
    onInterrupt?.(note, queuedId)
    setSaid(words.applied)
  }
  const current = steps.findIndex((step) => step.status === 'running')
  const state = [agent, elapsed, words[status]].filter((part) => part !== undefined && part !== '').join(' · ')
  const pausable = onPause !== undefined || onResume !== undefined
  const paused = status === 'paused'

  return (
    <TransferSection rootRef={setRoot} queue={queue} steps={steps} movedNotes={allowed && movementPlays('note-transfer', motionSettings)} data-slot="agent-steering" data-status={status} data-entering={(allowed && shown) || undefined} aria-label={title} className={cn('flex min-w-0 flex-col gap-4', className)}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 ref={watchHeading} data-slot="agent-steering-title" className="type-headline text-ink">
            {title}
          </h3>
          <p data-slot="agent-steering-state" className="flex items-center gap-2 text-xs text-ink-mute tabular-nums">
            {status === 'running' ? <Dot tone="spot" /> : null}
            {state}
          </p>
        </div>
        {pausable ? (
          <Button
            data-slot="agent-steering-pause"
            variant="outline"
            size="sm"
            animated={animated}
            disabled={done || (paused ? onResume === undefined : onPause === undefined)}
            disabledReason={done ? words.ended : undefined}
            onClick={paused ? onResume : onPause}
          >
            <span key={paused ? 'play' : 'pause'} data-slot="agent-steering-pause-icon" data-changed={shown ? '' : undefined} className="inline-flex">
              <Icon name={paused ? 'play' : 'pause'} />
            </span>
            <SwapLabel first={words.pause} second={words.resume} showSecond={paused} align="start" />
          </Button>
        ) : null}
      </div>

      <Steps
        aria-label={words.plan}
        current={current}
        onStepRetry={onRetry === undefined ? undefined : (index) => onRetry(steps[index]!.id)}
        steps={steps.map((step) => ({
          label: step.label,
          status: step.status ?? 'todo',
          meta: step.meta,
          progress: step.progress,
          content:
            step.notes === undefined || step.notes.length === 0 ? undefined : (
              <ul data-slot="agent-steering-notes" role="list" className="flex flex-col gap-1">
                {step.notes.map((note) => (
                  <li key={note.id} className="flex items-start gap-2 text-xs text-ink-soft">
                    <span data-note-to={note.id} aria-hidden="true" className="mt-0.5 inline-flex size-3.5 shrink-0 text-ink-mute">
                      <Icon name="reply" className="size-full" />
                    </span>
                    <span className="min-w-0 break-words">
                      <span className="sr-only">{words.note}: </span>
                      {note.text}
                    </span>
                  </li>
                ))}
              </ul>
            ),
        }))}
      />

      {queue.length === 0 ? null : (
        <ul data-slot="agent-steering-queue" role="list" aria-label={words.queue} className="flex flex-col gap-1">
          {queue.map((note) => (
            <li key={note.id} className="flex min-h-(--row-height) items-center gap-1 rounded-md bg-ink/6 ps-(--pad-sm) pe-(--pad-xs) pointer-coarse:min-h-11">
              <span data-note-from={note.id} aria-hidden="true" className="inline-flex size-3.5 shrink-0 text-ink-mute">
                <Icon name="waiting" className="size-full" />
              </span>
              <span ref={watchEllipsis} title={note.text} className="min-w-0 flex-1 truncate ps-1 text-sm text-ink">{note.text}</span>
              {onInterrupt === undefined ? null : (
                <Button variant="ghost" size="sm" animated={animated} disabled={done} aria-label={words.nowOf(note.text)} onClick={() => applyNow(note.text, note.id)}>
                  {words.now}
                </Button>
              )}
              {onRemove === undefined ? null : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  animated={animated}
                  aria-label={words.remove(note.text)}
                  onClick={() => {
                    onRemove(note.id)
                    setSaid(words.removed)
                  }}
                >
                  <Icon name="close" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {showComposer ? (
        <div className="flex flex-col gap-1">
          <PromptInput
            value={text}
            onValueChange={setText}
            onSubmit={queueNote}
            onSubmitNow={onInterrupt === undefined ? undefined : (note) => applyNow(note)}
            sendLabel={words.send}
            label={words.field}
            placeholder={placeholder ?? words.placeholder}
            maxLength={maxLength}
            disabled={done}
            animated={animated}
            tools={
              onInterrupt === undefined ? null : (
                <Button
                  data-slot="agent-steering-now"
                  type="button"
                  variant="ghost"
                  size="sm"
                  animated={animated}
                  disabled={!ready}
                  onClick={() => {
                    applyNow(text.trim())
                    setText('')
                  }}
                >
                  <Icon name="now" />
                  {words.now}
                </Button>
              )
            }
          />
          {onInterrupt === undefined ? null : (
            <p data-slot="agent-steering-keys" className="text-xs text-ink-mute pointer-coarse:hidden">
              {words.hint(formatKeys('Ctrl+Enter', undefined, all.keys))}
            </p>
          )}
        </div>
      ) : null}

      <span data-slot="agent-steering-said" aria-live="polite" className="sr-only">
        {said}
      </span>
    </TransferSection>
  )
}

export { AgentSteering }
