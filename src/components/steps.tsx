// The steps of a task as a path (a signup, an import, a lesson, a pipeline): numbered dots joined by a line. It shows
// what is done, where the user is and what is left, and the next step by its name: people finish when they know what
// remains. Two facts are kept apart: what became of a step (`status`: done, running, to do, skipped, failed; without
// it, what comes before `current` is done) and which step is on the screen (`current`). The accent is progress (R2):
// a step done is a check on the accent tint, a running one a clock on it, the step on the screen is the one solid dot
// (with its number, or the mark of its status: a done step looked at keeps its check), the steps to come and the
// skipped ones (a dash) are a quiet fill, and the line is the accent after each step done. Round, as a dot may be (R7).
// Progress and the compact step number can move when the step changes. A running step keeps its mark and
// its word («in progress», shown at the end of its row in a column) without looping.
// With `onStepSelect` a step that is done, running, skipped or failed is a button that goes to it; one to come only when
// the app gave it a `status` itself; a `disabled` one never, and it shows why (`reason`). In a column the whole row is
// the target and takes the focus ring.
// For screen readers it is an ordered list; the step on the screen has `aria-current="step"`, and each step says what
// became of it (`words.steps`, in any language).
// A step that failed has the one look of a failure: Sigrid's `error` icon (the circle with an X) in its dot, in red.
// A row too narrow for the names keeps the status icons and an empty circle for a step to come. The current step
// stays at full size, with its position («Step 2 of 9»), name and description under the row. Nine steps fit at 390px.
// A running step can show a progress bar under its icon in a row or under its name in a column.
// A step that failed may be taken up again from where it stopped (`onStepRetry`): a quiet button under it, «Retry from
// here», so a long task is not started over for its one part that went wrong.
// With motion on, what a step gains (its bar, its content, the button of a failure) arrives as a note does: it fades in
// and comes down 4px, once (theme.css).
import * as React from "react"
import { Icon } from "../icons"
import { ownColorAttrs } from "../internal/own-color"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { useWords } from "../words"
import { Progress } from "../primitives/progress"
import { RollingValue } from "../primitives/count"
import { Button } from "../primitives/button"

export type StepItem = {
  /** The name of the step («Account», «Choose a plan»): short, as it is the next thing the user reads. */
  label: string
  /** A line under the name, for the step the user is on or the one next: what it asks. */
  description?: string | undefined
  /**
   * What became of the step, whatever its place: `done`, `running` (a clock, and the words «in progress»), `todo`,
   * `skipped` (a dash) or `error` (it failed: red, with Sigrid's `error` icon). Absent: the steps before `current` are done and the others are to come.
   */
  status?: "done" | "running" | "todo" | "skipped" | "error" | undefined
  /** A short fact at the end of the row («2 min», «3 of 6»), in figures of one width. In a column only. */
  meta?: string | undefined
  /**
   * How far a running step is, from 0 to 100. A thin bar appears under the icon in a row or the name in a column.
   * Omit for a running step of unknown duration.
   */
  progress?: number | undefined
  /** Under the name and its line, in a column only: what the app has to say of the step (the notes it took, a short list). */
  content?: React.ReactNode
  /** The step cannot be gone to yet: it is never a button. Say why in `reason`. */
  disabled?: boolean | undefined
  /** Why a `disabled` step cannot be gone to yet («Run the analysis first»): shown under its name, so read by everyone. */
  reason?: string | undefined
}

export type StepsProps = {
  /**
   * A colour of its own, in place of the accent (the steps done, the one on the screen, the line): a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  /** Name of the path for screen readers («Signup»). */
  "aria-label": string
  steps: readonly StepItem[]
  /**
   * The step on the screen, counting from 0: it has `aria-current` and the one solid dot, whatever its status. Steps
   * without a `status` are done before it and to come after it; `steps.length` means all are done, -1 that none is on the screen.
   */
  current: number
  /**
   * With it, each step that is done, running, skipped or failed is a button that goes to it; a step to come only when
   * its `status` is given, and a `disabled` one never. In a column the whole row is the target.
   */
  onStepSelect?: ((index: number) => void) | undefined
  /**
   * With it, a step that failed (`status: 'error'`) has the button «Retry from here» under it, unless it is `disabled`:
   * the app runs the task again from that step, not from the first.
   */
  onStepRetry?: ((index: number) => void) | undefined
  /**
   * `vertical` (the default): a column, with the descriptions beside the dots. `horizontal`: a row; it measures its own
   * width, so it needs one of its own (`w-full`, or a width), and in a place too narrow for the names the steps are
   * small status icons, the current one at its full size, with «Step 2 of 4», its name and its line under the row.
   */
  orientation?: "vertical" | "horizontal" | undefined
  /** `md` (24px dots, default) or `sm` (16px dots aligned to `Disclosure`'s 16px chevron slot). */
  size?: "md" | "sm" | undefined
  className?: string | undefined
}

type Status = NonNullable<StepItem["status"]>
type State = "done" | "current" | "upcoming" | "error" | "running" | "skipped"

// The dot is the one place where the state is a shape and a colour at once: the check, the solid dot, the quiet one.
const DOT: Record<State, string> = {
  done: "bg-accent-soft text-accent",
  current: "bg-primary text-primary-foreground",
  upcoming: "bg-ink/6 text-ink-soft",
  error: "bg-destructive-soft text-destructive",
  running: "bg-accent-soft text-accent",
  skipped: "bg-ink/6 text-ink-soft",
}
const LABEL: Record<State, string> = {
  done: "text-ink-soft",
  current: "font-semibold text-ink",
  upcoming: "text-ink-mute",
  error: "font-semibold text-destructive",
  running: "font-medium text-ink",
  skipped: "text-ink-mute",
}
const MARK = { done: "check", running: "clock", skipped: "minus", error: "error" } as const
// In a column the button's target and its focus ring (R8) are the whole row: 8px over the row's own box at each end, so
// the rows meet and the ring is even around the name. Under forced colours the system's outline is on the name.
const ROW_TARGET =
  "outline-hidden after:absolute after:inset-x-0 after:-top-2 after:rounded-sm after:content-[''] focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"

function Steps({ steps, current, onStepSelect, onStepRetry, orientation = "vertical", size = "md", color, className, ...props }: StepsProps) {
  const words = useWords()
  const horizontal = orientation === "horizontal"
  const small = size === "sm" && !horizontal
  // Keep steps already completed at first paint steady; stamp only steps that transition to done after mount.
  const [initialDone, setInitialDone] = React.useState<ReadonlySet<number>>(() =>
    new Set(
      steps.flatMap((step, i) => {
        const s: Status = step.status ?? (i < current ? "done" : "todo")
        const shownState: State = i === current && s !== "error" ? "current" : s === "todo" ? "upcoming" : s
        return shownState === "done" ? [i] : []
      }),
    ),
  )
  if (initialDone.size > 0) {
    let nextInitial: Set<number> | null = null
    for (const i of initialDone) {
      const step = steps[i]
      const s: Status = step ? (step.status ?? (i < current ? "done" : "todo")) : "todo"
      const shownState: State = i === current && s !== "error" ? "current" : s === "todo" ? "upcoming" : s
      if (shownState !== "done") {
        nextInitial ??= new Set(initialDone)
        nextInitial.delete(i)
      }
    }
    if (nextInitial) setInitialDone(nextInitial)
  }
  return (
    <div {...ownColorAttrs(color)} className={cn(horizontal && "@container", className)}>
      <ol data-slot="steps" data-orientation={orientation} role="list" aria-label={props["aria-label"]} className={cn("flex", horizontal ? "items-start gap-2 @max-md:gap-1" : "flex-col")}>
        {steps.map((step, index) => {
          const status: Status = step.status ?? (index < current ? "done" : "todo")
          const on = index === current
          const state: State = status === "todo" ? (on ? "current" : "upcoming") : status
          const last = index === steps.length - 1
          // The step on the screen is the one solid dot and the strong name, whatever became of it; a failure stays red.
          const shown: State = on && state !== "error" ? "current" : state
          const mark = status === "todo" ? null : MARK[status]
          const button = onStepSelect !== undefined && !step.disabled && (status !== "todo" || step.status !== undefined)
          const compact = horizontal && !on
          const progress = status === "running" && step.progress !== undefined && Number.isFinite(step.progress)
            ? <Progress aria-label={step.label} value={step.progress} size="sm" />
            : null
          const stampDone = shown === "done" && !initialDone.has(index)
          const dot = (
            <span data-slot="step-dot" data-state={shown} aria-hidden="true" className={cn(
              "flex shrink-0 items-center justify-center rounded-full text-2xs font-medium tabular-nums",
              small ? "mt-0.5 size-4" : "size-6",
              DOT[shown],
              compact && "@max-md:bg-transparent",
              compact && (mark ? "@max-md:size-4" : "@max-md:size-2 @max-md:border @max-md:border-ink-mute @max-md:*:hidden"),
            )}>
              <span key={mark ?? "num"} data-slot="step-dot-mark" data-done={stampDone && !last ? "" : undefined} data-peak={stampDone && last ? "" : undefined} className="inline-flex items-center justify-center">
                {mark ? <Icon name={mark} className={cn(small ? "size-3" : "size-3.5", compact && "@max-md:size-4")} /> : index + 1}
              </span>
            </span>
          )
          // The line to the next step: the accent after a step done (without a status: as far as the steps before `current`), the divider after.
          const lit = step.status === undefined || step.status === "error" ? index < current : step.status === "done"
          const line = last ? null : <span data-slot="step-line" data-lit={lit ? "" : undefined} aria-hidden="true" className={cn(horizontal ? "h-px min-w-4 flex-1 @max-md:min-w-1" : "my-1 min-h-4 w-px flex-1", lit ? "bg-accent-mark" : "bg-line")} />
          // A running step says so where it is seen, at the end of its row, unless the app has a fact to put there.
          const meta = horizontal ? undefined : (step.meta ?? (status === "running" ? words.steps.running : undefined))
          const text = (
            <>
              {step.label}
              <span className="sr-only">, {words.steps[state]}</span>
            </>
          )
          const body = (
            // In a row too narrow for the names they are still read, and the summary under the row shows the current one.
            <div className={cn("min-w-0", horizontal ? "pe-2 @max-md:sr-only" : last ? "flex-1" : small ? "flex-1 pb-3" : "flex-1 pb-4")}>
              {button ? (
                <button
                  type="button"
                  data-slot="step-name"
                  onClick={() => onStepSelect?.(index)}
                  className={cn("rounded-sm text-start text-sm hover:text-ink active:text-ink", LABEL[shown], horizontal ? cn("pointer-coarse:min-h-11", FOCUS_RING) : cn(ROW_TARGET, last ? "after:-bottom-2" : "after:bottom-2"))}
                >
                  {text}
                </button>
              ) : (
                <p data-slot="step-name" className={cn("text-sm", LABEL[shown])}>
                  {text}
                </p>
              )}
              {step.description ? <p className="text-xs text-ink-mute">{step.description}</p> : null}
              {step.disabled && step.reason ? (
                <p data-slot="step-reason" className="text-xs text-ink-mute">
                  {step.reason}
                </p>
              ) : null}
              {status === "error" && onStepRetry !== undefined && !step.disabled ? (
                <div data-slot="step-retry" className="relative mt-2">
                  <Button variant="outline" size="sm" onClick={() => onStepRetry(index)}>
                    <Icon name="refresh" />
                    {words.steps.retry}
                  </Button>
                </div>
              ) : null}
              {!horizontal && progress ? <div data-slot="step-progress" className="mt-1">{progress}</div> : null}
              {horizontal || step.content === undefined || step.content === null || step.content === false ? null : (
                <div data-slot="step-content" className="mt-1">
                  {step.content}
                </div>
              )}
            </div>
          )
          return (
            <li
              key={index}
              data-slot="step"
              data-state={state}
              data-disabled={step.disabled ? "" : undefined}
              aria-current={on ? "step" : undefined}
              className={cn("flex", horizontal ? cn("min-w-0 flex-col gap-2 @max-md:gap-0", last ? "flex-none" : "flex-1") : cn(small ? "gap-2" : "gap-3", button && "relative pointer-coarse:min-h-11"))}
            >
              {horizontal ? (
                <>
                  <div className="flex items-center gap-2 @max-md:min-h-6 @max-md:gap-1">
                    {progress ? (
                      <div className="relative shrink-0">
                        {dot}
                        <div data-slot="step-progress" className="absolute inset-x-0 top-full mt-0.5 h-1 overflow-hidden">{progress}</div>
                      </div>
                    ) : dot}
                    {line}
                  </div>
                  {body}
                </>
              ) : (
                <>
                  <div className="flex flex-col items-center">
                    {dot}
                    {line}
                  </div>
                  {body}
                  {meta === undefined ? null : (
                    // The word of a running step is already in its name for screen readers; a fact of the app is read.
                    <span data-slot="step-meta" aria-hidden={step.meta === undefined ? true : undefined} className="ms-auto shrink-0 ps-2 pt-0.5 text-xs text-ink-mute tabular-nums">
                      {meta}
                    </span>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ol>
      {horizontal && current >= 0 ? (
        // Seen only where the names are not; the list above already says it all to a screen reader.
        <div data-slot="steps-summary" aria-hidden="true" className="mt-2 @md:hidden">
          <p className="text-xs text-ink-mute">
            <RollingValue text={words.steps.summary(Math.min(current + 1, steps.length), steps.length)} movement="progress" />
          </p>
          {steps[current] ? <p data-slot="steps-summary-name" className="text-sm font-semibold text-ink">{steps[current].label}</p> : null}
          {steps[current]?.description ? <p className="text-xs text-ink-mute">{steps[current].description}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

export { Steps }
