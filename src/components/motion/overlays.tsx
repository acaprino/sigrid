// Overlay motion primitives (`MotionDialog`, `MorphingDialog`, `MorphingPopover`) adapted from
// Motion Primitives (MIT) under Sigrid's configurability shell, theme tokens and icon packs.
import { watchHeading } from '../../internal/typography'
import React, {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m, type Transition, type Variant, type Variants } from 'motion/react'
import { Icon } from '../../icons'
import { FOCUS_RING } from '../../lib/focus'
import { cn } from '../../lib/utils'
import { MotionEngineRoot, useClickOutside, useMotionBridge } from './shell'

// --- MotionDialog (native `<dialog>` + Motion transitions) ---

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

const MotionDialogContext = createContext<MotionDialogCtx | null>(null)

function useMotionDialogCtx() {
  const ctx = useContext(MotionDialogContext)
  if (!ctx) throw new Error('MotionDialog parts must be used within MotionDialog')
  return ctx
}

export type MotionDialogProps = {
  children: ReactNode
  variants?: Variants | undefined
  transition?: Transition | undefined
  defaultOpen?: boolean | undefined
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  animated?: boolean | undefined
}

/** Animated modal dialog over native `<dialog>` governed by Sigrid's motion settings and theme tokens. */
export function MotionDialog({
  children,
  variants,
  transition,
  defaultOpen = false,
  open: controlled,
  onOpenChange,
  animated,
}: MotionDialogProps) {
  const bridge = useMotionBridge(animated, 'dialog', 'surface')
  const [internal, setInternal] = useState(defaultOpen)
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const wasOpenRef = useRef(false)
  const isOpen = controlled ?? internal
  const baseId = useId()

  const setIsOpen = useCallback(
    (next: boolean) => {
      if (controlled === undefined) setInternal(next)
      onOpenChange?.(next)
    },
    [controlled, onOpenChange],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (isOpen) {
      wasOpenRef.current = true
      if (dialog && !dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal()
      }
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false
      if (dialog?.open && !bridge.plays && typeof dialog.close === 'function') {
        dialog.close()
      }
      if (!bridge.plays) {
        triggerRef.current?.focus()
      }
    }
    if (!dialog) return
    const controller = new AbortController()
    dialog.addEventListener(
      'cancel',
      (event) => {
        event.preventDefault()
        setIsOpen(false)
      },
      { signal: controller.signal },
    )
    dialog.addEventListener(
      'click',
      (event) => {
        if (event.target === dialog) setIsOpen(false)
      },
      { signal: controller.signal },
    )
    return () => controller.abort()
  }, [isOpen, bridge.plays, setIsOpen])

  const onAnimationComplete = useCallback(
    (definition: string) => {
      if (definition === 'exit' && !isOpen && dialogRef.current?.open && typeof dialogRef.current.close === 'function') {
        dialogRef.current.close()
      }
    },
    [isOpen],
  )

  const resolvedVariants: Variants = variants ?? {
    initial: { opacity: 0, scale: 0.94, ...(bridge.blur ? { filter: 'blur(4px)' } : {}) },
    animate: { opacity: 1, scale: 1, ...(bridge.blur ? { filter: 'blur(0px)' } : {}) },
    exit: { opacity: 0, scale: 0.96 },
  }
  const resolvedTransition = bridge.transition(transition)
  const ids = useMemo(
    () => ({ dialog: `sigrid-mdlg-${baseId}`, title: `sigrid-mdlg-title-${baseId}`, description: `sigrid-mdlg-desc-${baseId}` }),
    [baseId],
  )

  return (
    <MotionEngineRoot transition={resolvedTransition}>
      <MotionDialogContext.Provider
        value={{ isOpen, setIsOpen, dialogRef, triggerRef, variants: resolvedVariants, transition: resolvedTransition, plays: bridge.plays, ids, onAnimationComplete }}
      >
        {children}
      </MotionDialogContext.Provider>
    </MotionEngineRoot>
  )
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

export function MotionDialogContent({
  children,
  className,
  container,
}: {
  children: ReactNode
  className?: string | undefined
  container?: HTMLElement | null | undefined
}) {
  const { isOpen, dialogRef, triggerRef, variants, transition, plays, ids, onAnimationComplete } = useMotionDialogCtx()
  const target = container ?? (typeof document !== 'undefined' ? document.body : null)
  if (!target) return null

  if (!plays) {
    return createPortal(
      isOpen ? (
        <dialog
          id={ids.dialog}
          ref={dialogRef}
          data-slot="motion-dialog-content"
          aria-labelledby={ids.title}
          aria-describedby={ids.description}
          aria-modal="true"
          className={cn(
            'fixed top-1/2 left-1/2 m-0 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-raised p-6 text-ink shadow-lg open:flex open:flex-col',
            className,
          )}
        >
          <div className="w-full">{children}</div>
        </dialog>
      ) : null,
      target,
    )
  }

  return createPortal(
    <AnimatePresence
      mode="wait"
      onExitComplete={() => {
        if (dialogRef.current?.open && typeof dialogRef.current.close === 'function') {
          dialogRef.current.close()
        }
        triggerRef.current?.focus()
      }}
    >
      {isOpen ? (
        <m.dialog
          key={ids.dialog}
          ref={dialogRef}
          id={ids.dialog}
          data-slot="motion-dialog-content"
          aria-labelledby={ids.title}
          aria-describedby={ids.description}
          aria-modal="true"
          initial="initial"
          animate="animate"
          exit="exit"
          variants={variants}
          transition={transition}
          onAnimationComplete={onAnimationComplete}
          className={cn(
            'fixed top-1/2 left-1/2 m-0 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-raised p-6 text-ink shadow-lg open:flex open:flex-col',
            className,
          )}
        >
          <div className="w-full">{children}</div>
        </m.dialog>
      ) : null}
    </AnimatePresence>,
    target,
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

// --- MorphingDialog (shared-layout card-to-dialog expansion) ---

type MorphingDialogCtx = {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  uniqueId: string
  triggerRef: RefObject<HTMLButtonElement | null>
  plays: boolean
}

const MorphingDialogContext = createContext<MorphingDialogCtx | null>(null)

function useMorphingDialogCtx() {
  const ctx = useContext(MorphingDialogContext)
  if (!ctx) throw new Error('MorphingDialog parts must be used within MorphingDialog')
  return ctx
}

export type MorphingDialogProps = {
  children: ReactNode
  transition?: Transition | undefined
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  animated?: boolean | undefined
}

/** Shared-layout `layoutId` card-to-dialog morphing overlay governed by Sigrid's motion settings. */
export function MorphingDialog({ children, transition, open: controlled, onOpenChange, animated }: MorphingDialogProps) {
  const bridge = useMotionBridge(animated, 'screen-expand', 'surface')
  const [internal, setInternal] = useState(false)
  const isOpen = controlled ?? internal
  const uniqueId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const setIsOpen = useCallback(
    (next: boolean) => {
      if (controlled === undefined) setInternal(next)
      onOpenChange?.(next)
    },
    [controlled, onOpenChange],
  )

  const value = useMemo(() => ({ isOpen, setIsOpen, uniqueId, triggerRef, plays: bridge.plays }), [isOpen, setIsOpen, uniqueId, bridge.plays])

  return (
    <MotionEngineRoot transition={bridge.transition(transition)}>
      <MorphingDialogContext.Provider value={value}>{children}</MorphingDialogContext.Provider>
    </MotionEngineRoot>
  )
}

export function MorphingDialogTrigger({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string | undefined
  style?: CSSProperties | undefined
}) {
  const { isOpen, setIsOpen, uniqueId, triggerRef, plays } = useMorphingDialogCtx()
  return (
    <m.button
      ref={triggerRef}
      type="button"
      data-slot="morphing-dialog-trigger"
      data-no-press-scale=""
      layoutId={plays ? `morph-dialog-${uniqueId}` : undefined}
      onClick={() => setIsOpen(!isOpen)}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={`morph-dialog-content-${uniqueId}`}
      className={cn('relative cursor-pointer text-start', FOCUS_RING, className)}
      style={style}
    >
      {children}
    </m.button>
  )
}

export function MorphingDialogContainer({ children }: { children: ReactNode }) {
  const { isOpen, uniqueId, plays } = useMorphingDialogCtx()
  if (typeof document === 'undefined') return null

  if (!plays) {
    return createPortal(
      isOpen ? (
        <>
          <div data-slot="morphing-dialog-backdrop" className="fixed inset-0 z-50" />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">{children}</div>
        </>
      ) : null,
      document.body,
    )
  }

  return createPortal(
    <AnimatePresence initial={false} mode="sync">
      {isOpen ? (
        <m.div
          key={`backdrop-${uniqueId}`}
          data-slot="morphing-dialog-backdrop"
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      ) : null}
      {isOpen ? (
        <div key={`panel-${uniqueId}`} className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {children}
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

const MorphingDialogContentContext = createContext(false)

export function MorphingDialogContent({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string | undefined
  style?: CSSProperties | undefined
}) {
  const { isOpen, setIsOpen, uniqueId, triggerRef, plays } = useMorphingDialogCtx()
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(ref, () => setIsOpen(false), isOpen)

  useEffect(() => {
    if (!isOpen) return
    const trigger = triggerRef.current
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    const first = ref.current?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    first?.focus()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      trigger?.focus()
    }
  }, [isOpen, setIsOpen, triggerRef])

  return (
    <MorphingDialogContentContext.Provider value={true}>
      <m.div
        ref={ref}
        id={`morph-dialog-content-${uniqueId}`}
        data-slot="morphing-dialog-content"
        layoutId={plays ? `morph-dialog-${uniqueId}` : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`morph-dialog-title-${uniqueId}`}
        aria-describedby={`morph-dialog-desc-${uniqueId}`}
        className={cn('relative overflow-hidden rounded-lg border border-line bg-raised text-ink shadow-lg', className)}
        style={style}
      >
        {children}
      </m.div>
    </MorphingDialogContentContext.Provider>
  )
}

export function MorphingDialogTitle({ children, className, style }: { children: ReactNode; className?: string | undefined; style?: CSSProperties | undefined }) {
  const { uniqueId, plays } = useMorphingDialogCtx()
  const inContent = useContext(MorphingDialogContentContext)
  return (
    <m.div id={inContent ? `morph-dialog-title-${uniqueId}` : undefined} layoutId={plays ? `morph-title-${uniqueId}` : undefined} className={className} style={style} layout>
      {children}
    </m.div>
  )
}

export function MorphingDialogSubtitle({ children, className, style }: { children: ReactNode; className?: string | undefined; style?: CSSProperties | undefined }) {
  const { uniqueId, plays } = useMorphingDialogCtx()
  return (
    <m.div layoutId={plays ? `morph-subtitle-${uniqueId}` : undefined} className={className} style={style}>
      {children}
    </m.div>
  )
}

export function MorphingDialogDescription({
  children,
  className,
  disableLayoutAnimation = false,
  variants,
}: {
  children: ReactNode
  className?: string | undefined
  disableLayoutAnimation?: boolean | undefined
  variants?: { initial: Variant; animate: Variant; exit: Variant } | undefined
}) {
  const { uniqueId, plays } = useMorphingDialogCtx()
  return (
    <m.div
      id={`morph-dialog-desc-${uniqueId}`}
      layoutId={plays && !disableLayoutAnimation ? `morph-desc-${uniqueId}` : undefined}
      variants={variants ?? { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 8 } }}
      initial={plays ? 'initial' : false}
      animate="animate"
      exit="exit"
      className={className}
    >
      {children}
    </m.div>
  )
}

export function MorphingDialogImage({ src, alt, className, style }: { src: string; alt: string; className?: string | undefined; style?: CSSProperties | undefined }) {
  const { uniqueId, plays } = useMorphingDialogCtx()
  return <m.img src={src} alt={alt} layoutId={plays ? `morph-img-${uniqueId}` : undefined} className={cn(className)} style={style} />
}

export function MorphingDialogClose({ children, className }: { children?: ReactNode; className?: string | undefined }) {
  const { setIsOpen } = useMorphingDialogCtx()
  return (
    <button
      type="button"
      aria-label="Close dialog"
      onClick={() => setIsOpen(false)}
      className={cn('absolute top-3 end-3 inline-flex size-8 items-center justify-center rounded-md text-ink-mute touch-area hover:bg-ink/6 hover:text-ink', FOCUS_RING, className)}
    >
      {children ?? <Icon name="close" className="size-4" />}
    </button>
  )
}

// --- MorphingPopover ---

type MorphingPopoverCtx = {
  isOpen: boolean
  open: () => void
  close: () => void
  uniqueId: string
  triggerRef: RefObject<HTMLElement | null>
  variants?: Variants | undefined
  plays: boolean
}

const MorphingPopoverContext = createContext<MorphingPopoverCtx | null>(null)

function useMorphingPopoverCtx() {
  const ctx = useContext(MorphingPopoverContext)
  if (!ctx) throw new Error('MorphingPopover parts must be used within MorphingPopover')
  return ctx
}

export type MorphingPopoverProps = {
  children: ReactNode
  transition?: Transition | undefined
  defaultOpen?: boolean | undefined
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  variants?: Variants | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Shared-layout `layoutId` trigger-to-popover morph governed by Sigrid's motion settings. */
export function MorphingPopover({
  children,
  transition,
  defaultOpen = false,
  open: controlled,
  onOpenChange,
  variants,
  className,
  animated,
}: MorphingPopoverProps) {
  const bridge = useMotionBridge(animated, 'popup', 'surface')
  const [internal, setInternal] = useState(defaultOpen)
  const isOpen = controlled ?? internal
  const uniqueId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)

  const open = useCallback(() => {
    if (controlled === undefined) setInternal(true)
    onOpenChange?.(true)
  }, [controlled, onOpenChange])
  const close = useCallback(() => {
    if (controlled === undefined) setInternal(false)
    onOpenChange?.(false)
  }, [controlled, onOpenChange])

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false
      triggerRef.current?.focus()
    }
  }, [isOpen])

  return (
    <MotionEngineRoot transition={bridge.transition(transition)}>
      <MorphingPopoverContext.Provider value={{ isOpen, open, close, uniqueId, triggerRef, variants, plays: bridge.plays }}>
        <div data-slot="morphing-popover" className={cn('relative inline-flex items-center justify-center', className)}>
          {children}
        </div>
      </MorphingPopoverContext.Provider>
    </MotionEngineRoot>
  )
}

export function MorphingPopoverTrigger({
  children,
  className,
  asChild = false,
}: {
  children: ReactNode
  className?: string | undefined
  asChild?: boolean | undefined
}) {
  const ctx = useMorphingPopoverCtx()
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<Record<string, unknown>>
    const prevClick = child.props.onClick as ((event: React.MouseEvent) => void) | undefined
    return (
      <m.div data-no-press-scale="" layoutId={ctx.plays ? `morph-pop-${ctx.uniqueId}` : undefined} className="inline-flex">
        {React.cloneElement(child, {
          ref: (node: HTMLElement | null) => {
            ctx.triggerRef.current = node
          },
          onClick: (event: React.MouseEvent) => {
            prevClick?.(event)
            ctx.open()
          },
          'aria-expanded': ctx.isOpen,
          'aria-controls': `morph-pop-content-${ctx.uniqueId}`,
        })}
      </m.div>
    )
  }
  return (
    <m.button
      ref={(node) => {
        ctx.triggerRef.current = node
      }}
      type="button"
      data-slot="morphing-popover-trigger"
      data-no-press-scale=""
      layoutId={ctx.plays ? `morph-pop-${ctx.uniqueId}` : undefined}
      onClick={ctx.open}
      aria-expanded={ctx.isOpen}
      aria-controls={`morph-pop-content-${ctx.uniqueId}`}
      className={cn('relative inline-flex h-(--control-md) items-center justify-center rounded-md border border-line bg-raised px-(--pad-md) text-sm font-medium text-ink touch-area', FOCUS_RING, className)}
    >
      {children}
    </m.button>
  )
}

export function MorphingPopoverContent({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const ctx = useMorphingPopoverCtx()
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(ref, ctx.close, ctx.isOpen)

  const { isOpen, close } = ctx
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, close])

  if (!ctx.plays) {
    return ctx.isOpen ? (
      <div
        ref={ref}
        id={`morph-pop-content-${ctx.uniqueId}`}
        data-slot="morphing-popover-content"
        role="dialog"
        className={cn('absolute z-40 overflow-hidden rounded-lg border border-line bg-raised p-3 text-ink shadow-md', className)}
      >
        {children}
      </div>
    ) : null
  }

  return (
    <AnimatePresence>
      {ctx.isOpen ? (
        <m.div
          ref={ref}
          id={`morph-pop-content-${ctx.uniqueId}`}
          data-slot="morphing-popover-content"
          layoutId={`morph-pop-${ctx.uniqueId}`}
          role="dialog"
          className={cn('absolute z-40 overflow-hidden rounded-lg border border-line bg-raised p-3 text-ink shadow-md', className)}
          initial="initial"
          animate="animate"
          exit="exit"
          variants={ctx.variants ?? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }}
        >
          {children}
        </m.div>
      ) : null}
    </AnimatePresence>
  )
}
