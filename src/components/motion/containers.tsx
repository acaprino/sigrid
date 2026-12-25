// Interactive container motion primitives (`MotionAccordion`, `MotionDisclosure`, `MotionDock`, `MotionCarousel`,
// `ImageComparison`, `ToolbarDynamic`, `ToolbarExpandable`) adapted from Motion Primitives (MIT) under Sigrid's shell.
import React, {
  Children,
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type SpringOptions,
  type Transition,
  type Variant,
  type Variants,
} from 'motion/react'
import { Icon } from '../../icons'
import { useWritingDirection } from '../../internal/direction'
import { EASE_COLOURS, EASE_OPACITY } from '../../lib/ease'
import { FOCUS_RING } from '../../lib/focus'
import { cn } from '../../lib/utils'
import { MotionEngineRoot, useClickOutside, useElementSize, useMotionBridge } from './shell'

// --- MotionAccordion ---

type AccordionCtx = {
  expandedValue: React.Key | null
  toggleItem: (value: React.Key) => void
  variants?: { expanded: Variant; collapsed: Variant } | undefined
  transition: Transition
  plays: boolean
}

const AccordionContext = createContext<AccordionCtx | null>(null)
const AccordionItemValue = createContext<React.Key | null>(null)

function useAccordionCtx() {
  const ctx = useContext(AccordionContext)
  if (!ctx) throw new Error('MotionAccordion parts must be used within MotionAccordion')
  return ctx
}

export type MotionAccordionProps = {
  children: ReactNode
  className?: string | undefined
  transition?: Transition | undefined
  variants?: { expanded: Variant; collapsed: Variant } | undefined
  expandedValue?: React.Key | null | undefined
  onValueChange?: ((value: React.Key | null) => void) | undefined
  animated?: boolean | undefined
}

/** Spring-animated accordion governed by Sigrid's motion settings. */
export function MotionAccordion({
  children,
  className,
  transition,
  variants,
  expandedValue: controlled,
  onValueChange,
  animated,
}: MotionAccordionProps) {
  const bridge = useMotionBridge(animated, 'reveal', 'surface')
  const [internal, setInternal] = useState<React.Key | null>(null)
  const expandedValue = controlled !== undefined ? controlled : internal
  const resolvedTransition = bridge.transition(transition)

  const toggleItem = (value: React.Key) => {
    const next = expandedValue === value ? null : value
    if (controlled === undefined) setInternal(next)
    onValueChange?.(next)
  }

  return (
    <MotionEngineRoot transition={resolvedTransition}>
      <AccordionContext.Provider value={{ expandedValue, toggleItem, variants, transition: resolvedTransition, plays: bridge.plays }}>
        <div data-slot="motion-accordion" className={cn('relative', className)} aria-orientation="vertical">
          {children}
        </div>
      </AccordionContext.Provider>
    </MotionEngineRoot>
  )
}

export function MotionAccordionItem({ value, children, className }: { value: React.Key; children: ReactNode; className?: string | undefined }) {
  const { expandedValue } = useAccordionCtx()
  const expanded = value === expandedValue
  return (
    <AccordionItemValue.Provider value={value}>
      <div
        data-slot="motion-accordion-item"
        className={cn('overflow-hidden', className)}
        {...(expanded ? { 'data-expanded': '' } : { 'data-closed': '' })}
      >
        {children}
      </div>
    </AccordionItemValue.Provider>
  )
}

export function MotionAccordionTrigger({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { toggleItem, expandedValue } = useAccordionCtx()
  const value = useContext(AccordionItemValue)
  const expanded = value !== null && value === expandedValue
  return (
    <button
      type="button"
      data-slot="motion-accordion-trigger"
      onClick={() => value !== null && toggleItem(value)}
      aria-expanded={expanded}
      className={cn('group', FOCUS_RING, className)}
      {...(expanded ? { 'data-expanded': '' } : { 'data-closed': '' })}
    >
      {children}
    </button>
  )
}

export function MotionAccordionContent({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { expandedValue, variants, transition, plays } = useAccordionCtx()
  const value = useContext(AccordionItemValue)
  const expanded = value !== null && value === expandedValue

  if (!plays) {
    return expanded ? (
      <div data-slot="motion-accordion-content" className={className}>
        {children}
      </div>
    ) : null
  }

  const resolved: Variants = {
    expanded: { height: 'auto', opacity: 1, ...variants?.expanded },
    collapsed: { height: 0, opacity: 0, ...variants?.collapsed },
  }

  return (
    <AnimatePresence initial={false}>
      {expanded ? (
        <m.div
          data-slot="motion-accordion-content"
          initial="collapsed"
          animate="expanded"
          exit="collapsed"
          variants={resolved}
          transition={transition}
          className={className}
        >
          {children}
        </m.div>
      ) : null}
    </AnimatePresence>
  )
}

// --- MotionDisclosure ---

type DisclosureCtx = {
  open: boolean
  toggle: () => void
  variants?: { expanded: Variant; collapsed: Variant } | undefined
  transition: Transition
  plays: boolean
  contentId: string
}

const DisclosureContext = createContext<DisclosureCtx | null>(null)

function useDisclosureCtx() {
  const ctx = useContext(DisclosureContext)
  if (!ctx) throw new Error('MotionDisclosure parts must be used within MotionDisclosure')
  return ctx
}

export type MotionDisclosureProps = {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  children: ReactNode
  className?: string | undefined
  variants?: { expanded: Variant; collapsed: Variant } | undefined
  transition?: Transition | undefined
  animated?: boolean | undefined
}

/** Spring-animated single-panel disclosure governed by Sigrid's motion settings. */
export function MotionDisclosure({
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  children,
  className,
  transition,
  variants,
  animated,
}: MotionDisclosureProps) {
  const bridge = useMotionBridge(animated, 'reveal', 'surface')
  const [internal, setInternal] = useState(defaultOpen)
  const open = controlled ?? internal
  const contentId = useId()
  const resolvedTransition = bridge.transition(transition)

  const toggle = () => {
    const next = !open
    if (controlled === undefined) setInternal(next)
    onOpenChange?.(next)
  }

  return (
    <MotionEngineRoot transition={resolvedTransition}>
      <DisclosureContext.Provider value={{ open, toggle, variants, transition: resolvedTransition, plays: bridge.plays, contentId }}>
        <div data-slot="motion-disclosure" className={className}>
          {children}
        </div>
      </DisclosureContext.Provider>
    </MotionEngineRoot>
  )
}

export function MotionDisclosureTrigger({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { toggle, open, contentId } = useDisclosureCtx()
  if (React.isValidElement(children)) {
    const el = children as ReactElement<Record<string, unknown>>
    const prevClick = el.props.onClick as ((event: React.MouseEvent) => void) | undefined
    return cloneElement(el, {
      onClick: (event: React.MouseEvent) => {
        prevClick?.(event)
        toggle()
      },
      'aria-expanded': open,
      'aria-controls': contentId,
      className: cn(className, el.props.className as string | undefined),
    })
  }
  return (
    <button type="button" onClick={toggle} aria-expanded={open} aria-controls={contentId} className={cn(FOCUS_RING, className)}>
      {children}
    </button>
  )
}

export function MotionDisclosureContent({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const { open, variants, transition, plays, contentId } = useDisclosureCtx()
  if (!plays) {
    return open ? (
      <div id={contentId} data-slot="motion-disclosure-content" className={cn('overflow-hidden', className)}>
        {children}
      </div>
    ) : null
  }
  const resolved: Variants = {
    expanded: { height: 'auto', opacity: 1, ...variants?.expanded },
    collapsed: { height: 0, opacity: 0, ...variants?.collapsed },
  }
  return (
    <div className={cn('overflow-hidden', className)}>
      <AnimatePresence initial={false}>
        {open ? (
          <m.div id={contentId} data-slot="motion-disclosure-content" initial="collapsed" animate="expanded" exit="collapsed" variants={resolved} transition={transition}>
            {children}
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

// --- MotionDock ---

type DockCtx = {
  mouseX: MotionValue<number>
  spring: SpringOptions
  labelDuration: number
  magnification: number
  distance: number
  plays: boolean
}

const DockContext = createContext<DockCtx | null>(null)
const DockItemContext = createContext<{ width: MotionValue<number>; isHovered: MotionValue<number> } | null>(null)

export type MotionDockProps = {
  children: ReactNode
  className?: string | undefined
  distance?: number | undefined
  panelHeight?: number | undefined
  magnification?: number | undefined
  spring?: SpringOptions | undefined
  'aria-label'?: string | undefined
  animated?: boolean | undefined
}

const DOCK_DEFAULT_SPRING: SpringOptions = { mass: 0.1, stiffness: 150, damping: 12 }

/** Spring-magnified desktop dock (`Rich` preset; clean static bar on touch, Calm or reduced motion). */
export function MotionDock({
  children,
  className,
  spring = DOCK_DEFAULT_SPRING,
  magnification = 72,
  distance = 140,
  panelHeight = 60,
  'aria-label': ariaLabel = 'Application dock',
  animated,
}: MotionDockProps) {
  const bridge = useMotionBridge(animated, 'magnetic', 'magnetic', { richOnly: true })
  const mouseX = useMotionValue(Infinity)
  const isHovered = useMotionValue(0)
  const maxHeight = useMemo(() => Math.max(112, magnification + magnification / 2 + 4), [magnification])
  const heightRow = useTransform(isHovered, [0, 1], [panelHeight, maxHeight])
  const springOpts = bridge.plays ? (bridge.spring(spring) as SpringOptions) : { duration: 0 }
  const height = useSpring(heightRow, springOpts)

  return (
    <MotionEngineRoot>
      <m.div
        data-slot="motion-dock-wrap"
        style={{ height: bridge.plays ? height : panelHeight, scrollbarWidth: 'none' }}
        className="mx-2 flex max-w-full items-end overflow-x-auto"
      >
        <div
          data-slot="motion-dock"
          onPointerMove={(event) => {
            if (!bridge.plays || event.pointerType === 'touch') return
            isHovered.set(1)
            mouseX.set(event.clientX)
          }}
          onPointerLeave={() => {
            isHovered.set(0)
            mouseX.set(Infinity)
          }}
          className={cn('mx-auto flex w-fit items-end gap-3 rounded-lg border border-line bg-raised px-3 pb-2 shadow-sm', className)}
          style={{ height: panelHeight }}
          role="toolbar"
          aria-label={ariaLabel}
        >
          <DockContext.Provider value={{ mouseX, spring: springOpts, labelDuration: bridge.duration(0.16), magnification, distance, plays: bridge.plays }}>
            {children}
          </DockContext.Provider>
        </div>
      </m.div>
    </MotionEngineRoot>
  )
}

export function MotionDockItem({
  children,
  className,
  onClick,
  'aria-label': ariaLabel,
}: {
  children: ReactNode
  className?: string | undefined
  onClick?: (() => void) | undefined
  'aria-label'?: string | undefined
}) {
  const ctx = useContext(DockContext)
  if (!ctx) throw new Error('MotionDockItem must be used within MotionDock')
  const ref = useRef<HTMLButtonElement>(null)
  const isHovered = useMotionValue(0)
  const mouseDistance = useTransform(ctx.mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect()
    return rect ? val - rect.left - rect.width / 2 : Infinity
  })
  const widthTransform = useTransform(mouseDistance, [-ctx.distance, 0, ctx.distance], [40, ctx.magnification, 40])
  const width = useSpring(widthTransform, ctx.plays ? ctx.spring : { duration: 0 })

  return (
    <DockItemContext.Provider value={{ width, isHovered }}>
      <m.button
        ref={ref}
        type="button"
        aria-label={ariaLabel}
        data-slot="motion-dock-item"
        style={{ width: ctx.plays ? width : 40 }}
        onHoverStart={() => isHovered.set(1)}
        onHoverEnd={() => isHovered.set(0)}
        onFocus={() => isHovered.set(1)}
        onBlur={() => isHovered.set(0)}
        onClick={onClick}
        className={cn('relative inline-flex aspect-square items-center justify-center rounded-full bg-paper-2 text-ink touch-area', FOCUS_RING, className)}
      >
        {children}
      </m.button>
    </DockItemContext.Provider>
  )
}

export function MotionDockLabel({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const item = useContext(DockItemContext)
  const dock = useContext(DockContext)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!item) return
    return item.isHovered.on('change', (latest) => setVisible(latest === 1))
  }, [item])

  return (
    <AnimatePresence>
      {visible ? (
        <m.span
          data-slot="motion-dock-label"
          initial={dock?.plays ? { opacity: 0, y: 0 } : false}
          animate={{ opacity: 1, y: -10 }}
          exit={{ opacity: 0, y: 0 }}
          transition={{ duration: dock?.labelDuration ?? 0 }}
          className={cn('pointer-events-none absolute -top-6 left-1/2 w-fit whitespace-pre rounded-md border border-line bg-raised px-2 py-0.5 text-xs text-ink shadow-xs', className)}
          role="tooltip"
          style={{ x: '-50%' }}
        >
          {children}
        </m.span>
      ) : null}
    </AnimatePresence>
  )
}

export function MotionDockIcon({ children, className }: { children: ReactNode; className?: string | undefined }) {
  const item = useContext(DockItemContext)
  const fallback = useMotionValue(40)
  const iconWidth = useTransform(item?.width ?? fallback, (val) => val / 2)
  return (
    <m.span data-slot="motion-dock-icon" style={{ width: iconWidth }} className={cn('flex items-center justify-center', className)}>
      {children}
    </m.span>
  )
}

// --- MotionCarousel ---

type CarouselCtx = {
  index: number
  setIndex: (next: number) => void
  itemsCount: number
  setItemsCount: (count: number) => void
  disableDrag: boolean
  transition: (override?: Transition) => Transition
}

const CarouselContext = createContext<CarouselCtx | null>(null)

function useCarouselCtx() {
  const ctx = useContext(CarouselContext)
  if (!ctx) throw new Error('MotionCarousel parts must be used within MotionCarousel')
  return ctx
}

export type MotionCarouselProps = {
  children: ReactNode
  className?: string | undefined
  initialIndex?: number | undefined
  index?: number | undefined
  onIndexChange?: ((newIndex: number) => void) | undefined
  disableDrag?: boolean | undefined
  animated?: boolean | undefined
}

/** Draggable spring carousel governed by Sigrid's motion settings and theme tokens. */
export function MotionCarousel({
  children,
  className,
  initialIndex = 0,
  index: controlled,
  onIndexChange,
  disableDrag = false,
  animated,
}: MotionCarouselProps) {
  const bridge = useMotionBridge(animated, 'swipe-page', 'surface')
  const [internal, setInternal] = useState(initialIndex)
  const [itemsCount, setItemsCount] = useState(0)
  const index = controlled ?? internal

  const setIndex = (next: number) => {
    const clamped = Math.max(0, Math.min(Math.max(0, itemsCount - 1), next))
    if (controlled === undefined) setInternal(clamped)
    onIndexChange?.(clamped)
  }

  return (
    <MotionEngineRoot>
      <CarouselContext.Provider value={{ index, setIndex, itemsCount, setItemsCount, disableDrag, transition: bridge.transition }}>
        <div data-slot="motion-carousel" className={cn('group relative', className)}>
          <div className="overflow-hidden">{children}</div>
        </div>
      </CarouselContext.Provider>
    </MotionEngineRoot>
  )
}

export function MotionCarouselContent({
  children,
  className,
  transition,
}: {
  children: ReactNode
  className?: string | undefined
  transition?: Transition | undefined
}) {
  const { index, setIndex, setItemsCount, disableDrag, transition: resolveTransition } = useCarouselCtx()
  const rtl = useWritingDirection() === 'rtl'
  const dragX = useMotionValue(0)
  const count = Children.count(children)

  useEffect(() => {
    setItemsCount(count)
  }, [count, setItemsCount])

  return (
    <m.div
      data-slot="motion-carousel-content"
      drag={disableDrag ? false : 'x'}
      dragConstraints={disableDrag ? undefined : { left: 0, right: 0 }}
      dragMomentum={false}
      style={{ x: disableDrag ? undefined : dragX }}
      animate={{ translateX: `${rtl ? index * 100 : -index * 100}%` }}
      onDragEnd={
        disableDrag
          ? undefined
          : () => {
              const delta = rtl ? -dragX.get() : dragX.get()
              if (delta <= -18 && index < count - 1) setIndex(index + 1)
              else if (delta >= 18 && index > 0) setIndex(index - 1)
            }
      }
      transition={resolveTransition(transition)}
      className={cn('flex items-center', !disableDrag && 'cursor-grab active:cursor-grabbing', className)}
    >
      {children}
    </m.div>
  )
}

export function MotionCarouselItem({ children, className }: { children: ReactNode; className?: string | undefined }) {
  return (
    <div data-slot="motion-carousel-item" className={cn('w-full min-w-0 shrink-0 grow-0 overflow-hidden', className)}>
      {children}
    </div>
  )
}

export function MotionCarouselNavigation({
  className,
  classNameButton,
  alwaysShow = true,
}: {
  className?: string | undefined
  classNameButton?: string | undefined
  alwaysShow?: boolean | undefined
}) {
  const { index, setIndex, itemsCount } = useCarouselCtx()
  const btnCls = cn(
    'pointer-events-auto relative inline-flex size-8 items-center justify-center rounded-full border border-line bg-raised text-ink shadow-xs touch-area disabled:opacity-40',
    EASE_OPACITY,
    !alwaysShow && 'opacity-0 group-hover:opacity-100',
    FOCUS_RING,
    classNameButton,
  )
  return (
    <div data-slot="motion-carousel-nav" className={cn('pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between', className)}>
      <button type="button" aria-label="Previous slide" className={btnCls} disabled={index === 0} onClick={() => setIndex(index - 1)}>
        <Icon name="back" className="size-4" />
      </button>
      <button type="button" aria-label="Next slide" className={btnCls} disabled={index + 1 >= itemsCount} onClick={() => setIndex(index + 1)}>
        <Icon name="chevron" className="size-4 rtl:-scale-x-100" />
      </button>
    </div>
  )
}

export function MotionCarouselIndicator({ className, classNameButton }: { className?: string | undefined; classNameButton?: string | undefined }) {
  const { index, setIndex, itemsCount } = useCarouselCtx()
  return (
    <div data-slot="motion-carousel-indicator" className={cn('flex w-full items-center justify-center gap-3 pointer-coarse:gap-10 pt-3', className)}>
      {Array.from({ length: itemsCount }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Go to slide ${i + 1}`}
          aria-current={index === i ? 'true' : undefined}
          onClick={() => setIndex(i)}
          className={cn('relative size-2 rounded-full touch-area', EASE_COLOURS, index === i ? 'bg-accent' : 'bg-line', FOCUS_RING, classNameButton)}
        />
      ))}
    </div>
  )
}

// --- ImageComparison ---

type ImageComparisonCtx = {
  sliderPosition: number
  setSliderPosition: (pct: number) => void
  motionSliderPosition: MotionValue<number>
}

const ImageComparisonContext = createContext<ImageComparisonCtx | null>(null)

export type ImageComparisonProps = {
  children: ReactNode
  className?: string | undefined
  enableHover?: boolean | undefined
  springOptions?: SpringOptions | undefined
  animated?: boolean | undefined
}

/** Spring-smoothed before/after image comparison slider with pointer + keyboard support. */
export function ImageComparison({ children, className, enableHover = false, springOptions, animated }: ImageComparisonProps) {
  const bridge = useMotionBridge(animated, 'detent', 'spotlight')
  const [dragging, setDragging] = useState(false)
  const [sliderPosition, setSliderPosition] = useState(50)
  const raw = useMotionValue(50)
  const springPos = useSpring(raw, bridge.plays && springOptions ? (bridge.spring(springOptions) as SpringOptions) : { bounce: 0, duration: 0 })

  const setPosition = (pct: number) => {
    const clamped = Math.min(100, Math.max(0, pct))
    raw.set(clamped)
    setSliderPosition(clamped)
  }

  const updateFromClientX = (el: HTMLElement, clientX: number) => {
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    setPosition(((clientX - rect.left) / rect.width) * 100)
  }

  return (
    <MotionEngineRoot>
      <ImageComparisonContext.Provider value={{ sliderPosition, setSliderPosition: setPosition, motionSliderPosition: springPos }}>
        <div
          data-slot="image-comparison"
          className={cn('relative overflow-hidden select-none', enableHover && 'cursor-ew-resize', className)}
          onPointerDown={(e) => {
            if (!enableHover) {
              setDragging(true)
              updateFromClientX(e.currentTarget, e.clientX)
            }
          }}
          onPointerMove={(e) => {
            if (dragging || (enableHover && e.pointerType !== 'touch')) {
              updateFromClientX(e.currentTarget, e.clientX)
            }
          }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          {children}
        </div>
      </ImageComparisonContext.Provider>
    </MotionEngineRoot>
  )
}

export function ImageComparisonImage({ className, alt, src, position }: { className?: string | undefined; alt: string; src: string; position: 'left' | 'right' }) {
  const ctx = useContext(ImageComparisonContext)
  if (!ctx) throw new Error('ImageComparisonImage must be used within ImageComparison')
  const leftClip = useTransform(ctx.motionSliderPosition, (v) => `inset(0 0 0 ${v}%)`)
  const rightClip = useTransform(ctx.motionSliderPosition, (v) => `inset(0 ${100 - v}% 0 0)`)
  return (
    <m.img
      data-slot="image-comparison-img"
      src={src}
      alt={alt}
      // The browser would otherwise start dragging the picture itself and cancel the pointer that moves the divider.
      draggable={false}
      className={cn('absolute inset-0 h-full w-full object-cover', className)}
      style={{ clipPath: position === 'left' ? leftClip : rightClip }}
    />
  )
}

export function ImageComparisonSlider({
  className,
  children,
  'aria-label': ariaLabel = 'Image comparison position',
}: {
  className?: string | undefined
  children?: ReactNode
  'aria-label'?: string | undefined
}) {
  const ctx = useContext(ImageComparisonContext)
  if (!ctx) throw new Error('ImageComparisonSlider must be used within ImageComparison')
  const left = useTransform(ctx.motionSliderPosition, (v) => `${v}%`)
  return (
    <m.div
      data-slot="image-comparison-slider"
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ctx.sliderPosition)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 5
        if (e.key === 'ArrowLeft') { e.preventDefault(); ctx.setSliderPosition(ctx.sliderPosition - step) }
        else if (e.key === 'ArrowRight') { e.preventDefault(); ctx.setSliderPosition(ctx.sliderPosition + step) }
        else if (e.key === 'Home') { e.preventDefault(); ctx.setSliderPosition(0) }
        else if (e.key === 'End') { e.preventDefault(); ctx.setSliderPosition(100) }
      }}
      className={cn('absolute inset-y-0 w-0.5 cursor-ew-resize touch-none bg-raised touch-area', FOCUS_RING, className)}
      style={{ left }}
    >
      {children}
    </m.div>
  )
}

// --- ToolbarDynamic ---

export type ToolbarDynamicProps = {
  collapsed: ReactNode
  expanded: ReactNode
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  collapsedWidth?: number | undefined
  expandedWidth?: number | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Width-morphing inline toolbar switching smoothly between compact and expanded controls. */
export function ToolbarDynamic({
  collapsed,
  expanded,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  collapsedWidth = 104,
  expandedWidth = 280,
  className,
  animated,
}: ToolbarDynamicProps) {
  const bridge = useMotionBridge(animated, 'reveal', 'surface')
  const [internal, setInternal] = useState(defaultOpen)
  const isOpen = controlled ?? internal
  const containerRef = useRef<HTMLDivElement>(null)

  const setOpen = (next: boolean) => {
    if (controlled === undefined) setInternal(next)
    onOpenChange?.(next)
  }

  useClickOutside(containerRef, () => setOpen(false), isOpen)

  return (
    <MotionEngineRoot transition={bridge.spring()}>
      <div ref={containerRef} data-slot="toolbar-dynamic" className={cn('inline-block rounded-lg border border-line bg-raised shadow-xs', className)}>
        <m.div
          animate={{ width: isOpen ? expandedWidth : collapsedWidth }}
          initial={false}
          transition={bridge.spring()}
          className="overflow-hidden p-2"
        >
          {isOpen ? expanded : collapsed}
        </m.div>
      </div>
    </MotionEngineRoot>
  )
}

// --- ToolbarExpandable ---

export type ToolbarExpandableItem = {
  id: string
  label: string
  icon: ReactNode
  content: ReactNode
}

export type ToolbarExpandableProps = {
  items: readonly ToolbarExpandableItem[]
  activeId?: string | null | undefined
  onActiveIdChange?: ((id: string | null) => void) | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Height-morphing contextual toolbar that reveals the active tool's panel smoothly above its button row. */
export function ToolbarExpandable({
  items,
  activeId: controlled,
  onActiveIdChange,
  className,
  animated,
}: ToolbarExpandableProps) {
  const bridge = useMotionBridge(animated, 'reveal', 'surface')
  const [internal, setInternal] = useState<string | null>(null)
  const activeId = controlled !== undefined ? controlled : internal
  const isOpen = activeId !== null
  const [contentRef, { height: contentHeight }] = useElementSize<HTMLDivElement>()
  const [menuRef, { width: menuWidth }] = useElementSize<HTMLDivElement>()
  const rootRef = useRef<HTMLDivElement>(null)

  const setActive = (next: string | null) => {
    if (controlled === undefined) setInternal(next)
    onActiveIdChange?.(next)
  }

  useClickOutside(rootRef, () => setActive(null), isOpen)
  const activeItem = items.find((item) => item.id === activeId) ?? null

  return (
    <MotionEngineRoot transition={bridge.spring()}>
      <div ref={rootRef} data-slot="toolbar-expandable" className={cn('inline-block rounded-lg border border-line bg-raised shadow-sm', className)}>
        <div className="overflow-hidden">
          <AnimatePresence initial={false} mode="sync">
            {activeItem ? (
              <m.div
                key="toolbar-panel"
                initial={bridge.plays ? { height: 0, opacity: 0 } : false}
                animate={{ height: contentHeight || 'auto', opacity: 1 }}
                exit={bridge.plays ? { height: 0, opacity: 0 } : { opacity: 0 }}
                transition={bridge.spring()}
                style={menuWidth > 0 ? { minWidth: menuWidth } : undefined}
              >
                <div ref={contentRef} className="border-b border-line p-3 text-sm text-ink">
                  {activeItem.content}
                </div>
              </m.div>
            ) : null}
          </AnimatePresence>
        </div>
        <div ref={menuRef} role="toolbar" className="flex items-center gap-1 p-2">
          {items.map((item) => {
            const selected = item.id === activeId
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-pressed={selected}
                onClick={() => setActive(selected ? null : item.id)}
                className={cn(
                  'relative inline-flex size-9 shrink-0 items-center justify-center rounded-md text-ink-soft touch-area hover:bg-ink/6 hover:text-ink',
                  EASE_COLOURS,
                  selected && 'bg-selected text-selected-ink',
                  FOCUS_RING,
                )}
              >
                {item.icon}
              </button>
            )
          })}
        </div>
      </div>
    </MotionEngineRoot>
  )
}
