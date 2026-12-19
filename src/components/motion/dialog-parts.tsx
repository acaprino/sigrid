// Native dialog controls share the dialog context without importing the animation engine.
// Adapted from Motion Primitives (MIT) with Sigrid's focus, typography and icon rules.
import { createContext, useContext, type ReactNode, type RefObject } from 'react'
import type { Transition, Variants } from 'motion/react'
import { Icon } from '../../icons'
import { watchHeading } from '../../internal/typography'
import { FOCUS_RING } from '../../lib/focus'
import { cn } from '../../lib/utils'

type MotionDialogCtx = {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  dialogRef: RefObject<HTMLDialogElement | null>
  triggerRef: RefObject<HTMLButtonElement | null>
  variants: Variants
  transition: Transition
  plays: boolean
  ids: { dialog: string; title: string; description: string }
  onAnimationComplete: (definition: string) => void
}

export const MotionDialogContext = createContext<MotionDialogCtx | null>(null)

export function useMotionDialogCtx() {
  const ctx = useContext(MotionDialogContext)
  if (!ctx) throw new Error('MotionDialog parts must be used within MotionDialog')
  return ctx
}

export function MotionDialogTrigger({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { setIsOpen, triggerRef } = useMotionDialogCtx()
  return (
    <button
      ref={triggerRef}
      type="button"
      data-slot="motion-dialog-trigger"
      onClick={() => setIsOpen(true)}
      className={cn('relative inline-flex items-center justify-center rounded-md text-sm font-medium touch-area', FOCUS_RING, className)}
    >
      {children}
    </button>
  )
}

export function MotionDialogHeader({ children, className }: { children: ReactNode; className?: string | undefined }) {
  return <div className={cn('flex flex-col gap-2', className)}>{children}</div>
}

export function MotionDialogTitle({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { ids } = useMotionDialogCtx()
  return (
    <h2 ref={watchHeading} id={ids.title} className={cn('type-card text-ink', className)}>
      {children}
    </h2>
  )
}

export function MotionDialogDescription({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { ids } = useMotionDialogCtx()
  return (
    <p id={ids.description} className={cn('text-sm text-ink-soft', className)}>
      {children}
    </p>
  )
}

export function MotionDialogClose({ children, className, disabled }: { children?: ReactNode; className?: string | undefined; disabled?: boolean | undefined }) {
  const { setIsOpen } = useMotionDialogCtx()
  return (
    <button
      type="button"
      aria-label="Close dialog"
      disabled={disabled}
      onClick={() => setIsOpen(false)}
      className={cn('absolute top-4 end-4 inline-flex size-8 items-center justify-center rounded-md text-ink-mute touch-area hover:bg-ink/6 hover:text-ink', FOCUS_RING, className)}
    >
      {children ?? <Icon name="close" className="size-4" />}
    </button>
  )
}
