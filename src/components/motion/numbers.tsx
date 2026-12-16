// Number motion primitives (`AnimatedNumber`, `SlidingNumber`) adapted from Motion Primitives (MIT)
// under Sigrid's configurability shell.
import { useEffect } from 'react'
import { m, useSpring, useTransform, type SpringOptions } from 'motion/react'
import { cn } from '../../lib/utils'
import { SlidingDigits } from '../../internal/motion-primitives'
import { MotionEngineRoot, useMotionBridge } from './shell'

export type AnimatedNumberProps = {
  value: number
  className?: string | undefined
  springOptions?: SpringOptions | undefined
  format?: ((value: number) => string) | undefined
  animated?: boolean | undefined
}

/** Spring-interpolated numeric counter in tabular figures. Resolves immediately when motion is off or reduced. */
export function AnimatedNumber({ value, className, springOptions, format, animated }: AnimatedNumberProps) {
  const bridge = useMotionBridge(animated, 'count-up', 'digit')
  const transition = bridge.spring(springOptions)
  const spring = useSpring(value, 'duration' in transition && transition.duration === 0 ? { duration: 0 } : (transition as SpringOptions))
  const display = useTransform(spring, (current) => (format ? format(current) : Math.round(current).toLocaleString()))

  useEffect(() => {
    if (!bridge.plays) {
      spring.jump(value)
      return
    }
    spring.set(value)
  }, [spring, value, bridge.plays])

  if (!bridge.plays) {
    return (
      <span data-slot="animated-number" className={cn('font-numeric tabular-nums', className)}>
        {format ? format(value) : Math.round(value).toLocaleString()}
      </span>
    )
  }

  return (
    <MotionEngineRoot>
      <m.span data-slot="animated-number" className={cn('font-numeric tabular-nums', className)}>
        {display}
      </m.span>
    </MotionEngineRoot>
  )
}

export type SlidingNumberProps = {
  value: number
  padStart?: boolean | undefined
  decimalSeparator?: string | undefined
  format?: ((value: number) => string) | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

/** Per-digit spring odometer with no layout measurements, exact `textContent` and clean clipboard copy. */
export function SlidingNumber({
  value,
  padStart = false,
  decimalSeparator = '.',
  format,
  className,
  animated,
}: SlidingNumberProps) {
  const bridge = useMotionBridge(animated, 'live', 'digit')
  const abs = Math.abs(value)
  const [rawInt = '0', rawDec] = abs.toString().split('.')
  const padded = padStart && parseInt(rawInt, 10) < 10 ? `0${rawInt}` : rawInt
  const defaultFormatted = `${value < 0 ? '-' : ''}${padded}${rawDec !== undefined ? `${decimalSeparator}${rawDec}` : ''}`
  const formatted = format ? format(value) : defaultFormatted
  const hasDecimal = !Number.isInteger(value)

  return (
    <span data-slot="sliding-number" className={cn('inline-flex items-baseline font-numeric tabular-nums', className)}>
      {bridge.plays ? <SlidingDigits formatted={formatted} hasDecimal={hasDecimal} movement="live" /> : formatted}
    </span>
  )
}
