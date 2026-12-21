// Layout, group and scroll motion primitives (`AnimatedBackground`, `AnimatedGroup`, `InView`, `TransitionPanel`,
// `InfiniteSlider`, `ScrollProgress`) adapted from Motion Primitives (MIT) under Sigrid's configurability shell.
import React, { Children, cloneElement, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from 'react'
import { animate } from 'motion'
import {
  AnimatePresence,
  m,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  type HTMLMotionProps,
  type SpringOptions,
  type Transition,
  type UseInViewOptions,
  type Variant,
  type Variants,
} from 'motion/react'
import { cn } from '../../lib/utils'
import { MotionEngineRoot, useElementSize, useMotionBridge, type MotionBridge } from './shell'

type GroupTag = 'div' | 'ul' | 'ol' | 'section' | 'span'

// --- AnimatedBackground ---

type BackgroundChildProps = {
  'data-id': string
  className?: string | undefined
  children?: ReactNode
}

export type AnimatedBackgroundProps = {
  children: ReactElement<BackgroundChildProps>[] | ReactElement<BackgroundChildProps>
  defaultValue?: string | undefined
  onValueChange?: ((newActiveId: string | null) => void) | undefined
  className?: string | undefined
  transition?: Transition | undefined
  enableHover?: boolean | undefined
  animated?: boolean | undefined
}

/** Shared-layout sliding highlight for tabs, nav items or card groups on click or hover. */
export function AnimatedBackground({
  children,
  defaultValue,
  onValueChange,
  className,
  transition,
  enableHover = false,
  animated,
}: AnimatedBackgroundProps) {
  const bridge = useMotionBridge(animated, enableHover ? 'hover-follow' : 'tab-pill', enableHover ? 'follow' : 'calm')
  const [activeId, setActiveId] = useState<string | null>(defaultValue ?? null)
  const uniqueId = useId()

  useEffect(() => {
    if (defaultValue !== undefined) setActiveId(defaultValue)
  }, [defaultValue])

  const select = (id: string | null) => {
    setActiveId(id)
    onValueChange?.(id)
  }

  const resolvedTransition = bridge.transition(transition)

  return (
    <MotionEngineRoot>
      {Children.map(children, (child, index) => {
        const id = child.props['data-id']
        const active = activeId === id
        const interactionProps = enableHover
          ? {
              onPointerEnter: (event: React.PointerEvent) => {
                if (event.pointerType !== 'touch') select(id)
              },
              onPointerLeave: () => select(null),
            }
          : { onClick: () => select(id) }

        return cloneElement(
          child as ReactElement<Record<string, unknown>>,
          {
            key: id ?? index,
            className: cn('relative inline-flex', child.props.className),
            'data-checked': active ? 'true' : 'false',
            'data-no-press-scale': '',
            ...interactionProps,
          },
          <>
            {bridge.plays ? (
              <AnimatePresence initial={false}>
                {active ? (
                  <m.div
                    aria-hidden="true"
                    layoutId={`sigrid-bg-${uniqueId}`}
                    className={cn('pointer-events-none absolute inset-0 rounded-[inherit] bg-selected', className)}
                    transition={resolvedTransition}
                    initial={{ opacity: defaultValue ? 1 : 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  />
                ) : null}
              </AnimatePresence>
            ) : active ? (
              <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 rounded-[inherit] bg-selected', className)} />
            ) : null}
            <div className="relative z-10">{child.props.children}</div>
          </>,
        )
      })}
    </MotionEngineRoot>
  )
}

// --- AnimatedGroup ---

export type AnimatedGroupPreset =
  | 'fade'
  | 'slide'
  | 'scale'
  | 'blur'
  | 'blur-slide'
  | 'zoom'
  | 'flip'
  | 'bounce'
  | 'rotate'
  | 'swing'

export type AnimatedGroupProps = {
  children: ReactNode
  className?: string | undefined
  variants?: { container?: Variants; item?: Variants } | undefined
  preset?: AnimatedGroupPreset | undefined
  as?: GroupTag | undefined
  asChild?: GroupTag | undefined
  animated?: boolean | undefined
}

function groupItemVariant(preset: AnimatedGroupPreset, { blur, spring }: MotionBridge): Variants {
  switch (preset) {
    case 'slide':
      return { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }
    case 'scale':
      return { hidden: { opacity: 0, scale: 0.86 }, visible: { opacity: 1, scale: 1 } }
    case 'blur':
      return { hidden: { opacity: 0, ...(blur ? { filter: 'blur(4px)' } : {}) }, visible: { opacity: 1, ...(blur ? { filter: 'blur(0px)' } : {}) } }
    case 'blur-slide':
      return {
        hidden: { opacity: 0, y: 16, ...(blur ? { filter: 'blur(4px)' } : {}) },
        visible: { opacity: 1, y: 0, ...(blur ? { filter: 'blur(0px)' } : {}) },
      }
    case 'zoom':
      return { hidden: { opacity: 0, scale: 0.6 }, visible: { opacity: 1, scale: 1 } }
    case 'flip':
      return { hidden: { opacity: 0, rotateX: -75 }, visible: { opacity: 1, rotateX: 0 } }
    case 'bounce':
      return {
        hidden: { opacity: 0, y: -28 },
        visible: { opacity: 1, y: 0, transition: spring({ stiffness: 380, damping: 14 }) },
      }
    case 'rotate':
      return { hidden: { opacity: 0, rotate: -90 }, visible: { opacity: 1, rotate: 0 } }
    case 'swing':
      return {
        hidden: { opacity: 0, rotate: -10 },
        visible: { opacity: 1, rotate: 0, transition: spring({ stiffness: 300, damping: 12 }) },
      }
    default:
      return { hidden: { opacity: 0 }, visible: { opacity: 1 } }
  }
}

/** Staggered child reveal across 10 presets; renders statically when motion is off or reduced. */
export function AnimatedGroup({
  children,
  className,
  variants,
  preset = 'fade',
  as = 'div',
  asChild = 'div',
  animated,
}: AnimatedGroupProps) {
  const bridge = useMotionBridge(animated, 'row-enter', 'layout')
  const ContainerTag = as
  const ChildTag = asChild

  if (!bridge.plays) {
    return (
      <ContainerTag data-slot="animated-group" className={className}>
        {Children.map(children, (child, index) => (
          <ChildTag key={React.isValidElement(child) && child.key != null ? child.key : index}>{child}</ChildTag>
        ))}
      </ContainerTag>
    )
  }

  const MotionContainer = m[as]
  const MotionChild = m[asChild]
  const containerVariants: Variants = variants?.container ?? {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: bridge.transition({ staggerChildren: 0.06 }) },
  }
  const itemVariants: Variants = variants?.item ?? groupItemVariant(preset, bridge)
  const itemTransition = bridge.spring()

  return (
    <MotionEngineRoot>
      <MotionContainer data-slot="animated-group" initial="hidden" animate="visible" variants={containerVariants} className={className}>
        {Children.map(children, (child, index) => (
          <MotionChild key={React.isValidElement(child) && child.key != null ? child.key : index} variants={itemVariants} transition={itemTransition}>
            {child}
          </MotionChild>
        ))}
      </MotionContainer>
    </MotionEngineRoot>
  )
}

// --- InView ---

export type InViewProps = {
  children: ReactNode
  variants?: { hidden: Variant; visible: Variant } | undefined
  transition?: Transition | undefined
  viewOptions?: UseInViewOptions | undefined
  as?: GroupTag | undefined
  once?: boolean | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Viewport intersection reveal; stays immediately visible when motion is off or reduced. */
export function InView({
  children,
  variants,
  transition,
  viewOptions,
  as = 'div',
  once = true,
  className,
  animated,
}: InViewProps) {
  const bridge = useMotionBridge(animated, 'reveal', 'surface')
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { ...viewOptions, once })
  const [viewed, setViewed] = useState(false)
  const Tag = as

  if (!bridge.plays) {
    return (
      <Tag data-slot="in-view" className={className}>
        {children}
      </Tag>
    )
  }

  const MotionTag = m[as]
  const resolvedVariants = variants ?? {
    hidden: { opacity: 0, y: 16, ...(bridge.blur ? { filter: 'blur(4px)' } : {}) },
    visible: { opacity: 1, y: 0, ...(bridge.blur ? { filter: 'blur(0px)' } : {}) },
  }

  return (
    <MotionEngineRoot>
      <MotionTag
        ref={ref as RefObject<never>}
        data-slot="in-view"
        className={className}
        initial="hidden"
        animate={inView || viewed ? 'visible' : 'hidden'}
        onAnimationComplete={() => {
          if (once && inView) setViewed(true)
        }}
        variants={resolvedVariants}
        transition={bridge.transition(transition)}
      >
        {children}
      </MotionTag>
    </MotionEngineRoot>
  )
}

// --- TransitionPanel ---

export type TransitionPanelProps = {
  children: ReactNode[]
  className?: string | undefined
  transition?: Transition | undefined
  activeIndex: number
  variants?: { enter: Variant; center: Variant; exit: Variant } | undefined
  /** AnimatePresence coordination mode. Default `'popLayout'`; pass `'wait'` for zero-overlap sequential swaps. */
  mode?: 'popLayout' | 'wait' | 'sync' | undefined
  animated?: boolean | undefined
} & Omit<HTMLMotionProps<'div'>, 'children'>

/** Directional `AnimatePresence` content switcher for tabs, steps and multi-panel views. */
export function TransitionPanel({
  children,
  className,
  transition,
  variants,
  activeIndex,
  mode = 'popLayout',
  animated,
  ...motionProps
}: TransitionPanelProps) {
  const bridge = useMotionBridge(animated, 'nav-page', 'surface')
  const panel = children[activeIndex] ?? null

  if (!bridge.plays) {
    return (
      <div data-slot="transition-panel" className={cn('relative', className)}>
        {panel}
      </div>
    )
  }

  const resolvedVariants = variants ?? {
    enter: { opacity: 0, y: -10, ...(bridge.blur ? { filter: 'blur(4px)' } : {}) },
    center: { opacity: 1, y: 0, ...(bridge.blur ? { filter: 'blur(0px)' } : {}) },
    exit: { opacity: 0, y: 10, ...(bridge.blur ? { filter: 'blur(4px)' } : {}) },
  }

  return (
    <MotionEngineRoot>
      <div data-slot="transition-panel" className={cn('relative', className)}>
        <AnimatePresence initial={false} mode={mode} custom={motionProps.custom}>
          <m.div
            key={activeIndex}
            variants={resolvedVariants}
            transition={bridge.transition(transition)}
            initial="enter"
            animate="center"
            exit="exit"
            {...motionProps}
          >
            {panel}
          </m.div>
        </AnimatePresence>
      </div>
    </MotionEngineRoot>
  )
}

// --- InfiniteSlider ---

export type InfiniteSliderProps = {
  children: ReactNode
  gap?: number | undefined
  speed?: number | undefined
  speedOnHover?: number | undefined
  direction?: 'horizontal' | 'vertical' | undefined
  reverse?: boolean | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Smooth continuous marquee with hover speed modulation (`Rich` preset; static row in `Calm` or reduced motion). */
export function InfiniteSlider({
  children,
  gap = 16,
  speed = 60,
  speedOnHover,
  direction = 'horizontal',
  reverse = false,
  className,
  animated,
}: InfiniteSliderProps) {
  const bridge = useMotionBridge(animated, 'loop', 'layout')
  const [hovering, setHovering] = useState(false)
  const [measureRef, { width, height }] = useElementSize<HTMLDivElement>()
  const translation = useMotionValue(0)
  const currentSpeed = bridge.plays ? Math.max(1, (hovering && speedOnHover ? speedOnHover : speed) / bridge.duration(1)) : 0

  useEffect(() => {
    if (!bridge.plays) {
      translation.jump(0)
      return
    }
    const size = direction === 'horizontal' ? width : height
    if (size <= 0) return
    const contentSize = size + gap
    const from = reverse ? -contentSize / 2 : 0
    const to = reverse ? 0 : -contentSize / 2
    const current = translation.get()
    const start = current >= Math.min(from, to) && current <= Math.max(from, to) ? current : from
    const remaining = Math.abs(to - start)
    const fullDistance = Math.abs(to - from)

    let active = true
    let controls = animate(translation, [start, to], {
      ease: 'linear',
      duration: Math.max(0.1, remaining / currentSpeed),
      onComplete: () => {
        if (!active) return
        translation.jump(from)
        controls = animate(translation, [from, to], {
          ease: 'linear',
          duration: Math.max(0.1, fullDistance / currentSpeed),
          repeat: Infinity,
          repeatType: 'loop',
          repeatDelay: 0,
        })
      },
    })

    return () => {
      active = false
      controls.stop()
    }
  }, [bridge.plays, width, height, gap, currentSpeed, direction, reverse, translation])

  const sliderStyle = { '--slider-gap': `${gap}px` } as CSSProperties

  if (!bridge.plays) {
    return (
      <div data-slot="infinite-slider" className={cn('overflow-x-auto', className)}>
        <div
          className={cn('flex w-max gap-(--slider-gap)', direction === 'horizontal' ? 'flex-row' : 'flex-col')}
          style={sliderStyle}
        >
          {children}
        </div>
      </div>
    )
  }

  return (
    <MotionEngineRoot>
      <div data-slot="infinite-slider" className={cn('overflow-hidden', className)}>
        <m.div
          ref={measureRef}
          className={cn('flex w-max gap-(--slider-gap)', direction === 'horizontal' ? 'flex-row' : 'flex-col')}
          style={{
            ...sliderStyle,
            ...(direction === 'horizontal' ? { x: translation } : { y: translation }),
          }}
          {...(speedOnHover
            ? {
                onHoverStart: () => setHovering(true),
                onHoverEnd: () => setHovering(false),
              }
            : {})}
        >
          {children}
          <div aria-hidden="true" className="contents">
            {children}
          </div>
        </m.div>
      </div>
    </MotionEngineRoot>
  )
}

// --- ScrollProgress ---

export type ScrollProgressProps = {
  className?: string | undefined
  springOptions?: SpringOptions | undefined
  containerRef?: RefObject<HTMLDivElement | null> | undefined
  animated?: boolean | undefined
}

const SCROLL_SPRING: SpringOptions = { stiffness: 200, damping: 50, restDelta: 0.001 }

/** Spring-smoothed scroll progress indicator attached to the window or a scrollable container. */
export function ScrollProgress({ className, springOptions, containerRef, animated }: ScrollProgressProps) {
  const bridge = useMotionBridge(animated, 'progress', 'layout')
  const { scrollYProgress } = useScroll(containerRef ? { container: containerRef } : {})
  const scaleX = useSpring(scrollYProgress, bridge.spring({ ...SCROLL_SPRING, ...springOptions }))

  return (
    <MotionEngineRoot>
      <m.div
        aria-hidden="true"
        data-slot="scroll-progress"
        className={cn('inset-x-0 top-0 h-1 origin-left rtl:origin-right bg-accent', className)}
        style={{ scaleX: bridge.plays ? scaleX : scrollYProgress }}
      />
    </MotionEngineRoot>
  )
}
