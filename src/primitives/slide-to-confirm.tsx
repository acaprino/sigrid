// A horizontal slide-to-confirm control for deliberate, high-stakes commitments (bookings, payments, releases) without
// a modal dialog. Tracks the pointer 1:1 while dragging, emits a detent at the commit threshold, springs cleanly back
// on early release, and transitions into a confirmed state (supporting async `onConfirm` with error recoil).
// Full keyboard and WCAG 2.5.1 support: `Enter`, `Space`, or `End` commits; `ArrowRight` (or `ArrowLeft` in RTL) steps
// toward confirmation; `Home` or `Escape` resets. Respects RTL direction, reduced motion, and forced-colors.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Icon } from "../icons"
import { useWords } from "../words"
import { ownColorAttrs } from "../internal/own-color"
import { captureSwipe, releaseSwipe, usePinchCancel } from "../internal/gesture-target"
import { useMotionAllowed } from "../internal/motion"
import { useInteractionBridge, type InteractionTone, type InteractionUndo, type SigridCueId } from "../internal/interaction"

const COMMIT_RATIO = 0.86
const RECOIL_MS = 240
const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && "then" in value && typeof (value as { then?: unknown }).then === "function"

export type SlideToConfirmProps = {
  /** Prompt shown inside the track before confirmation. Absent: the toolkit's word («Slide to confirm»). */
  label?: React.ReactNode
  /** Label shown inside the track once confirmed. Absent: the toolkit's word («Confirmed»). */
  confirmedLabel?: React.ReactNode
  /** Label shown while an async `onConfirm` promise is pending. Absent: the toolkit's word («Confirming…»). */
  busyLabel?: React.ReactNode
  /**
   * Called when the slide completes (or keyboard confirms). Return a promise for async confirmation; returning `false`
   * or rejecting refuses the confirmation, recoils horizontally, and resets the thumb to the start.
   */
  onConfirm?: (() => unknown) | undefined
  /** Controlled confirmed state. */
  confirmed?: boolean | undefined
  /** Initial confirmed state when uncontrolled. Default `false`. */
  defaultConfirmed?: boolean | undefined
  /** Called whenever the confirmed state changes. */
  onConfirmedChange?: ((confirmed: boolean) => void) | undefined
  /** Optional delay in milliseconds before automatically resetting to the unconfirmed state after committing. */
  resetAfter?: number | undefined
  /** Visual role: `default` (accent) or `destructive` (red, for irreversible deletions). */
  variant?: "default" | "destructive" | undefined
  /** Optional semantic tint or `#rrggbb` colour override for the `default` variant. */
  color?: string | undefined
  /** Optional named cue emitted on the interaction bridge when confirmed. */
  cue?: SigridCueId | undefined
  /** Optional reversible undo handler emitted when confirmed (R12). */
  undo?: InteractionUndo | undefined
  /** Optional interaction sound/haptic tone override. */
  tone?: InteractionTone | undefined
  disabled?: boolean | undefined
  /** Motion override for spring snap-back and recoil. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  /** Accessible name when `label` is not a plain string. */
  "aria-label"?: string | undefined
  className?: string | undefined
}

/** Horizontal slide-to-confirm pill with 1:1 drag tracking, detent feedback, async status, and keyboard confirmation. */
function SlideToConfirm({
  label,
  confirmedLabel,
  busyLabel,
  onConfirm,
  confirmed: confirmedProp,
  defaultConfirmed = false,
  onConfirmedChange,
  resetAfter,
  variant = "default",
  color,
  cue,
  undo,
  tone,
  disabled = false,
  animated,
  "aria-label": ariaLabel,
  className,
}: SlideToConfirmProps) {
  const words = useWords().slideConfirm
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const [innerConfirmed, setInnerConfirmed] = React.useState(defaultConfirmed)
  const isConfirmed = confirmedProp ?? innerConfirmed
  const [busy, setBusy] = React.useState(false)
  const [ratio, setRatio] = React.useState(isConfirmed ? 1 : 0)
  const [dragging, setDragging] = React.useState(false)
  const [armed, setArmed] = React.useState(false)
  const [refusal, setRefusal] = React.useState<"recoil" | "rest" | null>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const thumbRef = React.useRef<HTMLButtonElement>(null)
  const dragRef = React.useRef<{ pointerId: number; startX: number; startRatio: number; maxTravel: number; rtl: boolean; armed: boolean } | null>(null)
  const watchPinch = usePinchCancel()
  const mountedRef = React.useRef(true)
  const recoilTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const resetTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
      if (resetTimer.current !== null) clearTimeout(resetTimer.current)
    }
  }, [])

  const cancelDrag = React.useCallback(() => {
    const current = dragRef.current
    dragRef.current = null
    if (current && thumbRef.current) releaseSwipe(thumbRef.current, current.pointerId)
    setDragging(false)
    setRatio(0)
    setArmed(false)
  }, [])

  React.useLayoutEffect(() => {
    if (dragRef.current) cancelDrag()
    setRefusal(null)
    setRatio(isConfirmed ? 1 : 0)
  }, [disabled, isConfirmed, cancelDrag])

  const promptText = label ?? words.slide
  const doneText = confirmedLabel ?? words.confirmed
  const waitingText = busyLabel ?? words.busy
  const accessibleName = ariaLabel ?? (typeof promptText === "string" ? promptText : words.slide)
  const resolvedTone: InteractionTone = tone ?? (variant === "destructive" ? "delete" : "commit")

  const setConfirmedValue = React.useCallback(
    (next: boolean) => {
      if (confirmedProp === undefined) setInnerConfirmed(next)
      onConfirmedChange?.(next)
    },
    [confirmedProp, onConfirmedChange],
  )

  const triggerReject = React.useCallback(
    (source: "pointer" | "keyboard", error?: unknown) => {
      bridge?.emit({ kind: "reject", source, tone: "reject", label: accessibleName, error })
      if (!mountedRef.current) return
      setBusy(false)
      setRatio(0)
      setArmed(false)
      setConfirmedValue(false)
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
      setRefusal("recoil")
      recoilTimer.current = setTimeout(() => {
        recoilTimer.current = null
        if (mountedRef.current) setRefusal((state) => state === "recoil" ? "rest" : state)
      }, RECOIL_MS)
    },
    [accessibleName, bridge, setConfirmedValue],
  )

  const commit = React.useCallback(
    (source: "pointer" | "keyboard") => {
      if (disabled || busy || isConfirmed) return
      const origin = trackRef.current?.getBoundingClientRect()
      const base = {
        source,
        tone: resolvedTone,
        label: accessibleName,
        ...(cue ? { cue } : {}),
        ...(origin ? { origin } : {}),
      }
      const finish = (value: unknown) => {
        if (value === false) {
          triggerReject(source)
          return
        }
        bridge?.emit({ ...base, kind: "commit", ...(undo ? { undo } : {}) })
        if (!mountedRef.current) return
        setBusy(false)
        setRatio(1)
        setArmed(false)
        setConfirmedValue(true)
        if (resetAfter && resetAfter > 0) {
          if (resetTimer.current !== null) clearTimeout(resetTimer.current)
          resetTimer.current = setTimeout(() => {
            resetTimer.current = null
            if (!mountedRef.current) return
            setConfirmedValue(false)
            setRatio(0)
          }, resetAfter)
        }
      }

      setRefusal(null)
      setRatio(1)
      bridge?.emit({ ...base, kind: "start" })
      if (!onConfirm) {
        finish(true)
        return
      }
      let result: unknown
      try {
        result = onConfirm()
      } catch (error) {
        triggerReject(source, error)
        return
      }
      if (isPromiseLike(result)) {
        setBusy(true)
        Promise.resolve(result).then(
          (val) => finish(val),
          (error: unknown) => triggerReject(source, error),
        )
        return
      }
      finish(result)
    },
    [accessibleName, bridge, busy, cue, disabled, isConfirmed, onConfirm, resetAfter, resolvedTone, setConfirmedValue, triggerReject, undo],
  )

  const measureMaxTravel = () => {
    const track = trackRef.current
    const thumb = thumbRef.current
    if (!track || !thumb) return 1
    const style = getComputedStyle(track)
    const pad = (parseFloat(style.paddingInlineStart) || 4) + (parseFloat(style.paddingInlineEnd) || 4)
    return Math.max(1, track.clientWidth - pad - thumb.offsetWidth)
  }

  const endDrag = (pointerId: number, shouldCommit: boolean) => {
    const current = dragRef.current
    if (!current || current.pointerId !== pointerId) return
    if (!shouldCommit || !current.armed) return cancelDrag()
    dragRef.current = null
    setDragging(false)
    commit("pointer")
  }

  const { style: colorStyle, ...colorData } = ownColorAttrs(variant === "default" ? color : undefined)
  const pct = Math.round(ratio * 100)
  const stepped = !dragging && ratio > 0 && ratio < 1
  const trackStyle = {
    ...colorStyle,
    "--slide-ratio": String(ratio),
  } as React.CSSProperties

  return (
    <div
      ref={trackRef}
      data-slot="slide-confirm"
      data-variant={variant}
      data-state={isConfirmed ? "confirmed" : busy ? "busy" : dragging ? "dragging" : "idle"}
      data-armed={armed ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-reject={refusal === "recoil" ? "" : undefined}
      data-motion={motionAllowed ? "" : undefined}
      {...colorData}
      style={trackStyle}
      className={cn(
        "relative flex h-12 w-full min-w-52 items-center overflow-hidden rounded-full bg-paper-2 p-1 inset-ring inset-ring-line select-none",
        isConfirmed && "bg-success text-success-foreground inset-ring-transparent",
        disabled && "opacity-50",
        className,
      )}
    >
      {/* Progressive trailing fill behind the sliding thumb; invisible at rest, full track on commit. */}
      <span
        aria-hidden="true"
        data-slot="slide-confirm-fill"
        className={cn(
          "pointer-events-none absolute inset-y-0 start-0 rounded-full",
          variant === "destructive" ? "bg-destructive/18" : "bg-primary/16",
          isConfirmed && "opacity-0",
        )}
      />

      {/* Centered track prompt / status label. */}
      <span
        role="status"
        data-slot="slide-confirm-label"
        data-side={stepped ? (ratio < 0.5 ? "end" : "start") : undefined}
        className={cn(
          "pointer-events-none relative z-1 flex w-full items-center justify-center gap-2 px-12 text-sm font-medium",
          isConfirmed ? "text-success-foreground" : "text-ink-soft",
        )}
      >
        {isConfirmed ? (
          <>
            <span data-slot="slide-confirm-check" className="inline-flex shrink-0">
              <Icon name="check" />
            </span>
            <span className="truncate">{doneText}</span>
          </>
        ) : busy ? (
          <span className="truncate">{waitingText}</span>
        ) : refusal && words.refused ? (
          <span className="min-w-0 text-center">
            <span className="block truncate">{promptText}</span>
            <span className="block truncate text-xs">{words.refused}</span>
          </span>
        ) : (
          <span className={stepped ? "line-clamp-2 wrap-anywhere" : "truncate"}>{promptText}</span>
        )}
      </span>

      {/* Sliding thumb handle: pointer drag + full keyboard slider/button accessibility. */}
      {!isConfirmed ? (
        <button
          ref={thumbRef}
          type="button"
          role="slider"
          aria-roledescription={words.roleDescription}
          aria-label={accessibleName}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={busy ? (typeof waitingText === "string" ? waitingText : words.busy) : `${pct}%`}
          aria-busy={busy || undefined}
          aria-disabled={busy || undefined}
          disabled={disabled}
          data-slot="slide-confirm-thumb"
          className={cn(
            "relative z-2 inline-flex size-10 shrink-0 cursor-grab items-center justify-center rounded-full shadow-sm active:cursor-grabbing disabled:cursor-not-allowed touch-none pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']",
            variant === "destructive"
              ? "bg-destructive text-destructive-foreground enabled:not-aria-disabled:hover:bg-destructive-hover enabled:not-aria-disabled:active:bg-destructive-active"
              : "bg-primary text-primary-foreground enabled:not-aria-disabled:hover:bg-accent-hover enabled:not-aria-disabled:active:bg-accent-active",
            FOCUS_RING,
          )}
          onPointerDown={(event) => {
            if (disabled || busy || isConfirmed || dragRef.current || event.button !== 0 || event.isPrimary === false) return
            const track = trackRef.current
            if (!track) return
            const rtl = getComputedStyle(track).direction === "rtl"
            const maxTravel = measureMaxTravel()
            dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startRatio: ratio, maxTravel, rtl, armed: false }
            setDragging(true)
            setRefusal(null)
            watchPinch(event, cancelDrag)
            captureSwipe(event.currentTarget, event.pointerId)
          }}
          onPointerMove={(event) => {
            const current = dragRef.current
            if (!current || current.pointerId !== event.pointerId) return
            const delta = (event.clientX - current.startX) * (current.rtl ? -1 : 1)
            const nextRatio = Math.max(0, Math.min(1, current.startRatio + delta / current.maxTravel))
            setRatio(nextRatio)
            const nextArmed = nextRatio >= COMMIT_RATIO
            if (nextArmed !== current.armed) {
              current.armed = nextArmed
              setArmed(nextArmed)
              if (nextArmed) {
                bridge?.emit({ kind: "detent", source: "pointer", tone: "detent", label: accessibleName })
              }
            }
          }}
          onPointerUp={(event) => endDrag(event.pointerId, true)}
          onPointerCancel={(event) => endDrag(event.pointerId, false)}
          onLostPointerCapture={(event) => {
            if (event.target === event.currentTarget) endDrag(event.pointerId, false)
          }}
          onKeyDown={(event) => {
            if (disabled || busy || isConfirmed) return
            const rtl = trackRef.current ? getComputedStyle(trackRef.current).direction === "rtl" : false
            const forward = rtl ? "ArrowLeft" : "ArrowRight"
            const backward = rtl ? "ArrowRight" : "ArrowLeft"
            if (event.key === backward || event.key === "Home" || event.key === "Escape") {
              event.preventDefault()
              cancelDrag()
            } else if (dragRef.current || event.repeat) {
              return
            } else if (event.key === "Enter" || event.key === " " || event.key === "End") {
              event.preventDefault()
              commit("keyboard")
            } else if (event.key === forward) {
              event.preventDefault()
              setRefusal(null)
              const next = Math.min(1, ratio + 0.25)
              if (next >= COMMIT_RATIO) {
                commit("keyboard")
              } else {
                setRatio(next)
                bridge?.emit({ kind: "detent", source: "keyboard", tone: "detent", label: accessibleName })
              }
            }
          }}
        >
          <Icon name="moveRight" />
        </button>
      ) : null}
    </div>
  )
}

export { SlideToConfirm }
