// An anchored preview with room for actions, opened on hover or by pressing its disclosure button.
import * as React from 'react'
import { MOTION_TIMING } from '../internal/motion-registry'
import { Popover, PopoverContent, PopoverTrigger, type PopoverWidth } from '../primitives/popover'

export type HoverCardProps = {
  /** Accessible name of the preview, such as “Contact details”. */
  label: string
  /** The button to hover or press, with its own accessible name. */
  trigger: React.ReactElement
  /** Information and actions shown inside the preview. */
  children: React.ReactNode
  /** The preferred side, when there is room. Default below. */
  side?: 'top' | 'right' | 'bottom' | 'left' | undefined
  /** How the preview lines up with its button. Default start. */
  align?: 'start' | 'center' | 'end' | undefined
  /** The preview width on the popover's scale. Default 320px, bounded by the viewport. */
  width?: PopoverWidth | undefined
  /** Animate the preview as it opens and closes, following the motion preference when absent. */
  animated?: boolean | undefined
}

type Mode = 'closed' | 'preview' | 'active'

function canOpen(button: HTMLButtonElement | null): boolean {
  return button !== null && !button.disabled && button.getAttribute('aria-disabled') !== 'true'
}

/** Preview a person, document or other item without leaving the current view. */
export function HoverCard({ label, trigger, children, side, align = 'start', width, animated }: HoverCardProps) {
  const [mode, setMode] = React.useState<Mode>('closed')
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelHover = React.useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
  }, [])
  React.useEffect(() => cancelHover, [cancelHover])

  React.useEffect(() => {
    if (mode !== 'active') return
    const frame = requestAnimationFrame(() => {
      const content = contentRef.current
      if (content && !content.contains(content.ownerDocument.activeElement)) content.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [mode])

  const dismiss = () => {
    cancelHover()
    const content = contentRef.current
    // A pointer-only preview may have left focus in an unrelated field. Leave it there on hover-out or Escape.
    if (content?.contains(content.ownerDocument.activeElement)) triggerRef.current?.focus({ preventScroll: true })
    setMode('closed')
  }

  const enterTrigger = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch' || event.buttons !== 0 || !canOpen(event.currentTarget)) return
    cancelHover()
    if (mode !== 'closed') return
    timer.current = setTimeout(() => {
      timer.current = null
      if (canOpen(triggerRef.current)) setMode('preview')
    }, MOTION_TIMING.tooltip.open)
  }

  const leaveSurface = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return
    cancelHover()
    if (mode !== 'preview') return
    // This grace period covers the gap between the button and the portaled card.
    timer.current = setTimeout(() => {
      timer.current = null
      setMode((current) => current === 'preview' ? 'closed' : current)
    }, MOTION_TIMING.tooltip.close)
  }

  return (
    <Popover open={mode !== 'closed'} restoreFocus={false} onOpenChange={(open) => { if (!open) dismiss() }}>
      <PopoverTrigger
        asChild
        ref={triggerRef}
        onPointerEnter={enterTrigger}
        onPointerLeave={leaveSurface}
        onClick={(event) => {
          if (event.defaultPrevented || !canOpen(event.currentTarget)) return
          // A press on an already visible preview switches it to explicit operation.
          event.preventDefault()
          cancelHover()
          if (mode === 'active') dismiss()
          else setMode('active')
        }}
      >
        {trigger}
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        aria-label={label}
        initialFocus={false}
        side={side}
        align={align}
        width={width}
        animated={animated}
        onPointerEnter={cancelHover}
        onPointerLeave={leaveSurface}
        onFocusCapture={() => {
          cancelHover()
          if (mode === 'preview') setMode('active')
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
