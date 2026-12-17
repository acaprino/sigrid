// Single-row temporal status & uptime strip (`Tracker`), inspired by Tremor Raw `Tracker` and upgraded to Sigrid's
// accessibility and performance rules: zero per-slot Radix portals (one shared floating tooltip + detail readout),
// roving `tabIndex` keyboard navigation with RTL arrow mirroring, finger touch-scrubbing across slots, 44px touch
// targets when `onSelect` is active, and non-colour status geometry (`ok` full column, `degraded` stepped 70% column,
// `down` interrupted split column, `empty` short neutral track) so status never relies on colour alone (DESIGN.md).
import * as React from 'react'
import { hueScale, type HueName } from '../hues'
import { useChartLook } from '../internal/chart-scheme'
import { pageDirection } from '../internal/direction'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import type { TonePreset } from '../theme-engine'
import { useWords } from '../words'

export type TrackerStatus = 'ok' | 'degraded' | 'down' | 'empty'

export type TrackerSlot = {
  /** Stable slot identifier (such as `'2026-12-01'`). Absent: index-based fallback. */
  id?: string | undefined
  /** Time or check label («Dec 1», «14:00 UTC»). */
  label: string
  /** Operational status of this time slot. Default `'ok'`. */
  status?: TrackerStatus | undefined
  /** Optional incident or metric detail («99.99%», «4m DB failover»). */
  detail?: string | undefined
  /** Optional explicit status label override («Maintenance»). Absent: localized `words.chart.trackerStatus[status]`. */
  statusLabel?: string | undefined
  /** Optional named Sigrid hue (`hueScale`) overriding the status colour token. */
  hue?: HueName | undefined
}

export type TrackerProps = {
  /** Accessible name of the tracker («API Gateway uptime, last 30 days»). */
  'aria-label': string
  /** Ordered slots from oldest (inline-start) to newest (inline-end). */
  data: readonly TrackerSlot[]
  /** Optional heading at the start of the header row («API Gateway»). */
  title?: React.ReactNode
  /** Optional aggregate readout at the end of the header row («99.8% uptime»). */
  summary?: React.ReactNode
  /** Optional start range caption under the strip («30 days ago»). */
  startLabel?: React.ReactNode
  /** Optional end range caption under the strip («Today»). */
  endLabel?: React.ReactNode
  /** Tone preset when any slot uses a custom `hue`. Absent: active theme's `data-tone`. */
  tone?: TonePreset | undefined
  /** Show a raised floating tooltip when hovering, focusing or touch-scrubbing slots. Default true. */
  showTooltip?: boolean | undefined
  /** Currently selected slot id. */
  selected?: string | null | undefined
  /** Toggle slot selection (`aria-pressed`), passing `null` when the selected slot is clicked again. */
  onSelect?: ((id: string | null) => void) | undefined
  className?: string | undefined
}

type TipState = {
  readonly id: string
  readonly top: number
  readonly inlineStart: number
  readonly side: 'top' | 'bottom'
  readonly align: 'start' | 'center' | 'end'
}

function isRtlElement(el: Element): boolean {
  const explicit = el.closest('[dir="ltr"], [dir="rtl"]')?.getAttribute('dir')
  if (explicit === 'rtl') return true
  if (explicit === 'ltr') return false
  return pageDirection() === 'rtl'
}

function measureSlotTooltip(id: string, figure: HTMLElement | null, trigger: HTMLElement): TipState | null {
  if (!figure) return null
  const figRect = figure.getBoundingClientRect()
  const cellRect = trigger.getBoundingClientRect()
  if (figRect.width <= 0 || cellRect.width <= 0) return null
  const isRtl = isRtlElement(figure)
  const centerOffset = isRtl
    ? figRect.right - (cellRect.left + cellRect.width / 2)
    : cellRect.left + cellRect.width / 2 - figRect.left
  const startOffset = isRtl ? figRect.right - cellRect.right : cellRect.left - figRect.left
  const endOffset = isRtl ? figRect.right - cellRect.left : cellRect.right - figRect.left
  const edgeGuard = Math.min(80, figRect.width * 0.25)
  const align: TipState['align'] =
    centerOffset < edgeGuard ? 'start' : figRect.width - centerOffset < edgeGuard ? 'end' : 'center'
  const inlineStart = align === 'start' ? Math.max(0, startOffset) : align === 'end' ? Math.min(figRect.width, endOffset) : centerOffset
  const roomAbove = cellRect.top - figRect.top
  const side: TipState['side'] = roomAbove >= 44 || cellRect.top >= 64 ? 'top' : 'bottom'
  const top = side === 'top' ? cellRect.top - figRect.top - 6 : cellRect.bottom - figRect.top + 6
  return { id, top, inlineStart, side, align }
}

const STATUS_COLOR: Record<TrackerStatus, string> = {
  ok: 'var(--color-success)',
  degraded: 'var(--color-warning)',
  down: 'var(--color-destructive)',
  empty: 'color-mix(in srgb, var(--color-ink) 16%, transparent)',
}

/** Single-row temporal status & uptime strip with shared tooltip, roving keyboard focus and non-colour status cues. */
export function Tracker({
  'aria-label': ariaLabel,
  data,
  title,
  summary,
  startLabel,
  endLabel,
  tone,
  showTooltip = true,
  selected,
  onSelect,
  className,
}: TrackerProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const slotNodesRef = React.useRef(new Map<string, HTMLElement>())
  const slotRefCallbacks = React.useRef(new Map<string, (node: HTMLElement | null) => void>())
  const words = useWords().chart
  const { scheme, tone: activeTone } = useChartLook(figureRef, false)
  const resolvedTone = tone ?? activeTone

  const slots = React.useMemo(
    () =>
      data.map((slot, index) => {
        const status: TrackerStatus = slot.status ?? 'ok'
        const id = slot.id ?? `${slot.label}-${index}`
        const statusWord = slot.statusLabel ?? words.trackerStatus[status]
        const fullText = words.trackerSlot(slot.label, statusWord, slot.detail)
        const color = slot.hue ? hueScale(slot.hue, resolvedTone, scheme).mark : STATUS_COLOR[status]
        return { slot, index, id, status, statusWord, fullText, color }
      }),
    [data, resolvedTone, scheme, words],
  )

  const slotById = React.useMemo(() => {
    const map = new Map<string, (typeof slots)[number]>()
    for (const entry of slots) map.set(entry.id, entry)
    return map
  }, [slots])

  const [rovingId, setRovingId] = React.useState<string | null>(null)
  const [tip, setTip] = React.useState<TipState | null>(null)

  const firstId = slots[0]?.id ?? null
  const activeRoving =
    rovingId && slotById.has(rovingId)
      ? rovingId
      : selected && slotById.has(selected)
        ? selected
        : firstId

  const activeTipEntry = tip ? (slotById.get(tip.id) ?? null) : null
  const selectedEntry = selected ? (slotById.get(selected) ?? null) : null
  const detailEntry = showTooltip ? selectedEntry : (activeTipEntry ?? selectedEntry)

  const registerSlot = React.useCallback((id: string) => {
    let callback = slotRefCallbacks.current.get(id)
    if (!callback) {
      callback = (node: HTMLElement | null) => {
        if (node) slotNodesRef.current.set(id, node)
        else {
          slotNodesRef.current.delete(id)
          slotRefCallbacks.current.delete(id)
        }
      }
      slotRefCallbacks.current.set(id, callback)
    }
    return callback
  }, [])

  const openTip = React.useCallback((id: string, trigger: HTMLElement) => {
    setTip(measureSlotTooltip(id, figureRef.current, trigger))
  }, [])

  const handleKeyDown = React.useCallback(
    (index: number, event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') {
        if (tip !== null) {
          event.preventDefault()
          setTip(null)
        }
        return
      }
      const isRtl = isRtlElement(event.currentTarget)
      const stepForward = isRtl ? 'ArrowLeft' : 'ArrowRight'
      const stepBack = isRtl ? 'ArrowRight' : 'ArrowLeft'
      let nextIndex = -1
      if (event.key === stepForward) nextIndex = Math.min(slots.length - 1, index + 1)
      else if (event.key === stepBack) nextIndex = Math.max(0, index - 1)
      else if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = slots.length - 1
      if (nextIndex < 0 || nextIndex === index) return
      const targetEntry = slots[nextIndex]
      if (!targetEntry) return
      event.preventDefault()
      setRovingId(targetEntry.id)
      const node = slotNodesRef.current.get(targetEntry.id)
      if (node) {
        node.focus({ preventScroll: false })
        openTip(targetEntry.id, node)
      }
    },
    [openTip, slots, tip],
  )

  // Allow coarse touch fingers to scrub smoothly across non-button read-only slots.
  React.useEffect(() => {
    const el = scrollRef.current
    if (!el || onSelect) return
    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return
      const hit = el.ownerDocument
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-slot="tracker-slot"]')
      const hitId = hit?.getAttribute('data-tracker-id')
      if (hit && hitId && slotById.has(hitId)) {
        setRovingId(hitId)
        openTip(hitId, hit)
      }
    }
    el.addEventListener('pointerdown', handlePointer)
    el.addEventListener('pointermove', handlePointer)
    return () => {
      el.removeEventListener('pointerdown', handlePointer)
      el.removeEventListener('pointermove', handlePointer)
    }
  }, [onSelect, openTip, slotById])

  const showHeader = title !== undefined || summary !== undefined
  const showFooter = startLabel !== undefined || endLabel !== undefined || !showTooltip || selectedEntry !== null

  return (
    <figure
      ref={figureRef}
      role="figure"
      aria-label={ariaLabel}
      data-slot="tracker"
      className={cn('relative m-0 flex w-full min-w-0 flex-col gap-2', className)}
    >
      {slots.length === 0 ? (
        <div
          data-slot="tracker-empty"
          className="flex h-16 w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute"
        >
          {words.empty}
        </div>
      ) : (
        <>
          {showHeader ? (
            <div data-slot="tracker-header" className="flex flex-wrap items-baseline justify-between gap-2">
              {title !== undefined ? (
                <span data-slot="tracker-title" className="min-w-0 truncate text-sm font-medium text-ink">
                  {title}
                </span>
              ) : null}
              {summary !== undefined ? (
                <span data-slot="tracker-summary" className="ms-auto shrink-0 font-numeric text-xs text-ink-soft">
                  {summary}
                </span>
              ) : null}
            </div>
          ) : null}

          <div
            ref={scrollRef}
            data-slot="tracker-scroll"
            className={cn('w-full', onSelect ? 'overflow-x-auto overscroll-x-contain p-1' : 'touch-pan-y')}
            onScroll={() => setTip(null)}
            onPointerLeave={() => setTip(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setTip(null)
            }}
          >
            <div
              role="list"
              aria-label={ariaLabel}
              data-slot="tracker-strip"
              className={cn(
                'flex w-full items-stretch gap-0.5',
                onSelect && 'pointer-coarse:w-max pointer-coarse:gap-2',
              )}
            >
              {slots.map((entry) => {
                const isSelected = selected !== undefined && selected !== null && selected === entry.id
                const isRoving = activeRoving === entry.id
                const slotStyle = { '--slot-fill': entry.color } as React.CSSProperties

                const glyph =
                  entry.status === 'down' ? (
                    // Split column: unmistakable outage interruption even in monochrome or forced-colors.
                    <span aria-hidden="true" className="flex size-full flex-col gap-0.5">
                      <span data-slot="tracker-bar" className="h-2 w-full shrink-0 rounded-sm bg-(--slot-fill)" />
                      <span data-slot="tracker-bar" className="w-full flex-1 rounded-sm bg-(--slot-fill)" />
                    </span>
                  ) : entry.status === 'degraded' ? (
                    // Stepped 70% column inside a quiet full-height slot track.
                    <span aria-hidden="true" className="flex size-full items-end rounded-sm bg-ink/6">
                      <span data-slot="tracker-bar" className="h-[68%] w-full rounded-sm bg-(--slot-fill)" />
                    </span>
                  ) : entry.status === 'empty' ? (
                    // Quiet 35% stub for unmonitored or future intervals.
                    <span aria-hidden="true" className="flex size-full items-end rounded-sm bg-ink/4">
                      <span data-slot="tracker-bar" className="h-[36%] w-full rounded-sm bg-(--slot-fill)" />
                    </span>
                  ) : (
                    <span aria-hidden="true" data-slot="tracker-bar" className="block size-full rounded-sm bg-(--slot-fill)" />
                  )

                const sharedHandlers = {
                  onPointerEnter: (event: React.PointerEvent<HTMLElement>) => openTip(entry.id, event.currentTarget),
                  onFocus: (event: React.FocusEvent<HTMLElement>) => {
                    setRovingId(entry.id)
                    openTip(entry.id, event.currentTarget)
                  },
                  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => handleKeyDown(entry.index, event),
                }

                const slotClasses = cn(
                  'relative h-8 min-w-1 flex-1 rounded-sm',
                  FOCUS_RING,
                  isSelected && 'z-10 ring-2 ring-ink ring-offset-1 ring-offset-paper',
                )

                if (onSelect) {
                  return (
                    <div key={entry.id} role="listitem" className="flex min-w-1 flex-1 pointer-coarse:flex-none">
                      <button
                        ref={registerSlot(entry.id)}
                        type="button"
                        data-slot="tracker-slot"
                        data-tracker-id={entry.id}
                        data-status={entry.status}
                        data-selected={isSelected ? '' : undefined}
                        tabIndex={isRoving ? 0 : -1}
                        aria-label={entry.fullText}
                        aria-pressed={isSelected}
                        style={slotStyle}
                        onClick={() => onSelect(isSelected ? null : entry.id)}
                        className={cn(
                          slotClasses,
                          "cursor-pointer p-0 hover:opacity-85 pointer-coarse:size-9 pointer-coarse:flex-none after:absolute after:-inset-1 after:content-['']",
                        )}
                        {...sharedHandlers}
                      >
                        {glyph}
                      </button>
                    </div>
                  )
                }

                return (
                  <div
                    key={entry.id}
                    ref={registerSlot(entry.id)}
                    role="listitem"
                    data-slot="tracker-slot"
                    data-tracker-id={entry.id}
                    data-status={entry.status}
                    data-selected={isSelected ? '' : undefined}
                    tabIndex={isRoving ? 0 : -1}
                    aria-label={entry.fullText}
                    style={slotStyle}
                    className={cn(slotClasses, 'hover:opacity-85')}
                    {...sharedHandlers}
                  >
                    {glyph}
                  </div>
                )
              })}
            </div>
          </div>

          {showTooltip && tip && activeTipEntry ? (
            <div
              data-slot="tracker-tooltip"
              data-side={tip.side}
              data-align={tip.align}
              aria-hidden="true"
              style={{ top: tip.top, insetInlineStart: tip.inlineStart }}
              className="pointer-events-none absolute z-[45] flex flex-col gap-0.5 rounded-lg bg-popover px-3 py-2 text-xs whitespace-nowrap text-ink shadow-md tabular-nums"
            >
              <span className="flex items-center gap-2 font-medium text-ink">
                <span
                  data-slot="tracker-swatch"
                  style={{ '--slot-fill': activeTipEntry.color } as React.CSSProperties}
                  className="size-2 shrink-0 rounded-full bg-(--slot-fill) ring-1 ring-ink/10 ring-inset"
                />
                <span>{activeTipEntry.slot.label}</span>
                <span className="text-ink-soft">{activeTipEntry.statusWord}</span>
              </span>
              {activeTipEntry.slot.detail ? (
                <span className="text-ink-mute">{activeTipEntry.slot.detail}</span>
              ) : null}
            </div>
          ) : null}

          {showFooter ? (
            <div
              data-slot="tracker-footer"
              aria-hidden="true"
              className="flex flex-wrap items-center justify-between gap-2 text-2xs text-ink-mute"
            >
              {startLabel !== undefined ? <span>{startLabel}</span> : null}
              {detailEntry ? (
                <span data-slot="tracker-detail" className="min-w-0 truncate text-ink-soft tabular-nums">
                  {detailEntry.fullText}
                </span>
              ) : null}
              {endLabel !== undefined ? <span className="ms-auto">{endLabel}</span> : null}
            </div>
          ) : null}
        </>
      )}
    </figure>
  )
}
