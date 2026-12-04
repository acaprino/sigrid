// A conversation that was spoken, to read and to move through: one passage after the other, each with the moment it
// starts, who speaks and what was said. The speaker is named where the voice changes (a dot in their colour and the
// name: the colour is never alone, R10), and the passages of one turn follow under it. With `time` (where a player
// is) the passage being spoken is the current one: it takes the selection's ground (`aria-current`) and the list
// keeps it in sight, scrolling only itself, unless the reader has the pointer or the focus inside. With `onSeek` the
// stamp of a passage is a button that goes there; the words stay text, to select and copy. A passage still being
// heard (`interim`: a live transcription) is quieter, as in `Dictation`.
// It scrolls by itself: the app gives it a height (a `Panel`'s body, a `flex-1`), and its region takes a tab stop
// when there is no button to carry the keys inside.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING, FOCUS_RING_INSET } from "../lib/focus"
import { COLORS } from "../colors"
import { useWords } from "../words"
import { formatClock } from "../internal/clock-time"
import { Dot } from "../primitives/dot"

/** Who speaks in a transcript. */
export type TranscriptSpeaker = {
  id: string
  name: string
  /** The colour of the dot before the name: one of the palette's (`COLORS`). Absent: one by the order they first speak, far from the others'. */
  color?: string | undefined
}

/** One passage: what one speaker said from a moment on. */
export type TranscriptSegment = {
  id: string
  /** When it starts, in seconds from the beginning. */
  start: number
  /** The `id` of who speaks. Absent: the passage has no speaker (a single voice, a dictation). */
  speaker?: string | undefined
  text: string
  /** Still being heard: its words may change. Drawn quieter. */
  interim?: boolean | undefined
}

export type TranscriptProps = {
  /** The passages, in the order they were spoken. */
  segments: readonly TranscriptSegment[]
  /** Who speaks. A speaker a passage names and this list lacks is «Speaker 1», «Speaker 2»… by the order they first speak. */
  speakers?: readonly TranscriptSpeaker[] | undefined
  /** The name of the transcript for screen readers («Transcript of the call»). */
  label: string
  /** Where the recording is, in seconds: the passage spoken then is the current one. Absent: none is. */
  time?: number | undefined
  /** A stamp was pressed: go to that second. Absent: the stamps are text. */
  onSeek?: ((seconds: number, segment: TranscriptSegment) => void) | undefined
  /** Keep the current passage in sight as `time` moves (the default), unless the reader is inside the list. */
  follow?: boolean | undefined
  /** Shown in place of the list while there are no passages. */
  empty?: React.ReactNode
  className?: string | undefined
}

type Voice = { name: string; color: string }

/** The colours speakers take when the app gives none: far apart on the wheel, so two voices never look alike. */
const VOICE_COLORS = [10, 4, 7, 15, 2, 13, 9, 0].map((at) => COLORS[at]!)

/** The passage spoken at `time`: the last that has started; none before the first. */
function currentOf(segments: readonly TranscriptSegment[], time: number | undefined): string | undefined {
  if (time === undefined || !Number.isFinite(time)) return undefined
  let found: string | undefined
  for (const segment of segments) {
    if (segment.start <= time) found = segment.id
    else break
  }
  return found
}

/** A spoken conversation by passages: the moment, the speaker and the words, with the one spoken now in sight. */
function Transcript({ segments, speakers, label, time, onSeek, follow = true, empty, className }: TranscriptProps) {
  const words = useWords().transcript
  const root = React.useRef<HTMLDivElement>(null)
  /** The reader is inside (pointer or focus): the list does not move under them. */
  const held = React.useRef(false)

  const voices = React.useMemo(() => {
    const all = new Map<string, Voice>()
    const known = new Map((speakers ?? []).map((speaker) => [speaker.id, speaker]))
    let unnamed = 0
    for (const segment of segments) {
      if (segment.speaker === undefined || all.has(segment.speaker)) continue
      const speaker = known.get(segment.speaker)
      const place = all.size
      all.set(segment.speaker, { name: speaker?.name ?? words.speaker(++unnamed), color: speaker?.color ?? VOICE_COLORS[place % VOICE_COLORS.length]! })
    }
    return all
  }, [segments, speakers, words])

  const current = currentOf(segments, time)
  React.useEffect(() => {
    const box = root.current
    if (!follow || current === undefined || box === null || held.current) return
    const row = box.querySelector<HTMLElement>(`[data-segment="${CSS.escape(current)}"]`)
    if (row === null) return
    // Only this list scrolls, never the page around it: the row is brought to the middle when it leaves the view.
    const view = box.getBoundingClientRect()
    const at = row.getBoundingClientRect()
    if (at.top < view.top || at.bottom > view.bottom) box.scrollTop += at.top - view.top - (view.height - at.height) / 2
  }, [current, follow])

  return (
    <div
      ref={root}
      role="region"
      aria-label={label}
      tabIndex={onSeek === undefined ? 0 : undefined}
      data-slot="transcript"
      className={cn("min-h-0 min-w-0 overflow-y-auto overscroll-contain", FOCUS_RING_INSET, className)}
      onPointerEnter={() => (held.current = true)}
      onPointerLeave={() => (held.current = false)}
      onFocus={() => (held.current = true)}
      onBlur={() => (held.current = false)}
    >
      {segments.length === 0 ? (
        empty
      ) : (
        <ol data-slot="transcript-list" className="flex flex-col">
          {segments.map((segment, at) => {
            const voice = segment.speaker === undefined ? undefined : voices.get(segment.speaker)
            const turn = at === 0 || segments[at - 1]!.speaker !== segment.speaker
            const stamp = formatClock(segment.start)
            const here = segment.id === current
            return (
              <li
                key={segment.id}
                data-slot="transcript-segment"
                data-segment={segment.id}
                data-interim={segment.interim ? "" : undefined}
                aria-current={here ? "true" : undefined}
                className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-(--pad-sm) rounded-md px-(--pad-sm) py-1 aria-current:bg-selected", turn && at > 0 && "mt-2")}
              >
                {onSeek === undefined ? (
                  <span data-slot="transcript-time" className="min-w-10 pt-0.5 text-2xs text-ink-mute tabular-nums">
                    {stamp}
                  </span>
                ) : (
                  <button
                    type="button"
                    data-slot="transcript-time"
                    aria-label={words.jump(stamp, voice?.name)}
                    className={cn("flex min-w-10 cursor-pointer items-start self-stretch rounded-sm pt-0.5 text-start text-2xs text-ink-mute tabular-nums hover:text-ink active:text-ink pointer-coarse:min-h-11", FOCUS_RING)}
                    onClick={() => onSeek(segment.start, segment)}
                  >
                    {stamp}
                  </button>
                )}
                <div className="min-w-0">
                  {turn && voice !== undefined ? (
                    <div data-slot="transcript-speaker" className="flex items-center gap-1.5 text-xs font-medium text-ink">
                      <Dot color={voice.color} />
                      <span className="truncate">{voice.name}</span>
                    </div>
                  ) : null}
                  <p data-slot="transcript-text" className={cn("text-sm wrap-break-word whitespace-pre-wrap", segment.interim ? "text-ink-mute" : "text-ink")}>
                    {segment.text}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export { Transcript }
