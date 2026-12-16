// A hinged deck of colour families. The exposed edges and the full-size radios below pick the same shades.
import * as React from 'react'
import { COLORS } from '../colors'
import { HUE_NAMES, hueScale } from '../hues'
import { Icon } from '../icons'
import { captureSwipe, releaseSwipe, usePinchCancel } from '../internal/gesture-target'
import { useInteractionBridge, type InteractionSource } from '../internal/interaction'
import { useMotion, useMotionFeel, useMotionSettings } from '../internal/motion'
import { effectPlays, movementPlays } from '../internal/motion-registry'
import { useChangedSinceMount } from '../internal/reveal'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { RadioGroup, RadioGroupItem } from '../primitives/radio-group'
import { isAccentColor } from '../theme-engine'
import { useWords, type Words } from '../words'

/** One named card, ordered from the tip towards the pin. Use distinct #rrggbb values across the deck. */
export type ColorFanCard = { readonly label: string; readonly shades: readonly string[] }

export type ColorFanProps = {
  /** Accessible name of the picker. */
  'aria-label'?: string | undefined
  /** Defaults to Sigrid's eighteen named colours with five shades each. Invalid and repeated colours are skipped. */
  cards?: readonly ColorFanCard[] | undefined
  /** Selected #rrggbb, controlled by the app. */
  value?: string | undefined
  /** Initial selection when uncontrolled. Defaults to the middle shade of the first card. */
  defaultValue?: string | undefined
  /** Receives one lowercase #rrggbb on selection, never an intermediate drag preview. */
  onValueChange?: ((hex: string) => void) | undefined
  /** Start spread out (default) or folded. */
  defaultOpen?: boolean | undefined
  disabled?: boolean | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

function fanCards(cards: readonly ColorFanCard[] | undefined, words: Words['colors']): ColorFanCard[] {
  // A paint sample is data. Keep its exact colour when the interface switches schemes.
  if (!cards) return HUE_NAMES.map((hue, i) => {
    const base = COLORS[i]!
    const { steps } = hueScale(hue, 'vivid', 'light')
    return { label: words.names[base] ?? words.numbered(i + 1), shades: [steps[4]!, steps[6]!, base, steps[10]!, steps[11]!] }
  })
  const seen = new Set<string>()
  return cards.flatMap(({ label, shades }, i) => {
    const valid = shades.filter(isAccentColor).map(hex => hex.toLowerCase()).filter(hex => {
      if (seen.has(hex)) return false
      seen.add(hex)
      return true
    })
    return valid.length ? [{ label: label.trim() || words.numbered(i + 1), shades: valid }] : []
  })
}

type Drag = { id: number; x: number; y: number; spread: number | null; origin: number; travel: number; moved: boolean }
type FanPointer = React.PointerEvent<HTMLDivElement>

// Pointer capture keeps the drag alive across gaps. Hit-test the actual rotated and overlapping paper.
function shadeAt({ currentTarget, clientX, clientY }: FanPointer) {
  const hit = currentTarget.ownerDocument.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-fan-shade]')
  return hit && currentTarget.contains(hit) ? hit.dataset.fanShade : undefined
}

function useFanSpread(open: boolean, held: boolean, drag: React.RefObject<Drag | null>, animated?: boolean) {
  const stage = React.useRef<HTMLDivElement>(null)
  const progress = React.useRef(Number(open))
  const settings = useMotionSettings(animated !== false)
  const motion = useMotion(movementPlays('color-fan', settings) ? animated : false)
  const { pace } = useMotionFeel()
  const speed = settings.speed['color-fan']
  const bounce = effectPlays('bounce', settings)
  // Pointer moves update one inherited property, without rendering every shade again.
  const paint = React.useCallback((spread: number) => {
    if (spread === progress.current && stage.current?.style.getPropertyValue('--fan-spread')) return
    progress.current = spread
    stage.current?.style.setProperty('--fan-spread', String(spread))
  }, [])
  React.useLayoutEffect(() => {
    if (held) return
    const target = Number(open)
    if (!motion || target === progress.current) {
      paint(target)
      return
    }
    return motion.settleColorFan(progress.current, target, spread => {
      // The spring can still deliver a last sample between pointerdown and effect cleanup.
      if (!drag.current) paint(spread)
    })
  }, [bounce, drag, held, motion, open, pace, paint, settings.preset, speed])
  return { stage, progress, paint, enabled: !!motion, stagger: !!motion && effectPlays('stagger', settings) }
}

/** Pick a shade from a fan of colour cards by tap, drag or the equivalent full-size controls. */
export function ColorFan({
  'aria-label': label, cards, value, defaultValue, onValueChange, defaultOpen = true, disabled = false, animated, className,
}: ColorFanProps) {
  const words = useWords().colors
  const deck = React.useMemo(() => fanCards(cards, words), [cards, words])
  const [own, setOwn] = React.useState(defaultValue)
  const [expanded, setExpanded] = React.useState(defaultOpen)
  const [preview, setPreview] = React.useState<string>()
  const [held, setHeld] = React.useState(false)
  const drag = React.useRef<Drag | null>(null)
  const pivot = React.useRef<HTMLButtonElement>(null)
  const activeShade = React.useRef<HTMLInputElement>(null)
  const radioSource = React.useRef<InteractionSource>('pointer')
  const watchPinch = usePinchCancel()
  const bridge = useInteractionBridge()
  const open = expanded || deck.length === 1
  const { stage, enabled, progress, paint, stagger } = useFanSpread(open, held, drag, deck.length > 1 ? animated : false)
  const requested = (value ?? own)?.toLowerCase()
  const index = Math.max(0, deck.findIndex(card => card.shades.includes(requested ?? '')))
  const card = deck[index]

  const cancel = React.useCallback(() => {
    const active = drag.current
    if (!active) return
    drag.current = null
    if (stage.current) releaseSwipe(stage.current, active.id)
    setHeld(false)
    setPreview(undefined)
  }, [stage])

  React.useLayoutEffect(() => {
    if (disabled || !deck.length) cancel()
  }, [disabled, deck.length, cancel])

  const changed = useChangedSinceMount(requested ?? '')
  if (!card) return <span data-slot="color-fan-empty" className="text-sm text-ink-mute">{words.emptyFan}</span>
  const selected = requested && card.shades.includes(requested) ? requested
    : value === undefined ? card.shades[Math.floor(card.shades.length / 2)]! : ''
  const shown = preview ?? selected
  const visible = preview ? deck.find(c => c.shades.includes(preview)) ?? card : card
  const row = Math.max(0, card.shades.indexOf(selected))

  function choose(hex: string, source: InteractionSource) {
    if (disabled || hex === selected) return
    const family = deck.find(c => c.shades.includes(hex))
    if (!family) return
    if (value === undefined) setOwn(hex)
    bridge?.emit({ kind: 'commit', tone: 'commit', source, label: words.shade(family.label, family.shades.indexOf(hex) + 1, family.shades.length) })
    onValueChange?.(hex)
  }

  function step(delta: number, source: InteractionSource) {
    const next = deck[(index + delta + deck.length) % deck.length]!
    choose(next.shades[Math.min(row, next.shades.length - 1)]!, source)
  }

  function start(event: FanPointer) {
    if (disabled || drag.current || !event.isPrimary || event.button !== 0) return
    const leaf = (event.target as Element).closest('[data-slot="color-fan-card"]')
    if (!leaf) return
    const hex = shadeAt(event)
    if (open && !hex && (event.target !== leaf || deck.length === 1)) return
    // Otherwise the following mousedown blurs the focused control and Escape goes to the document.
    event.preventDefault()
    const origin = progress.current
    const spread = open && hex ? null : origin
    const travel = spread === null ? 0 : Math.max(1, event.currentTarget.getBoundingClientRect().width * 0.4)
    const focus = pivot.current ?? activeShade.current
    focus?.focus({ preventScroll: true })
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, spread, origin, travel, moved: false }
    watchPinch(event, cancel)
    captureSwipe(event.currentTarget, event.pointerId)
    // Freeze the hinge under a pressed shade so a stationary release cannot select its neighbour.
    setHeld(true)
    if (spread === null) setPreview(hex)
  }

  function move(event: FanPointer) {
    const active = drag.current
    if (active?.id !== event.pointerId) return
    if (active.spread === null) return setPreview(shadeAt(event))
    const dx = Math.abs(event.clientX - active.x)
    if (Math.max(dx, Math.abs(event.clientY - active.y)) >= 4) active.moved = true
    const distance = dx / active.travel
    active.spread = open ? Math.max(0, active.origin - distance) : Math.min(1, active.origin + distance)
    paint(active.spread)
  }

  function finish(event: FanPointer) {
    const active = drag.current
    if (active?.id !== event.pointerId) return
    cancel()
    if (disabled) return
    if (active.spread !== null) {
      setExpanded(active.moved ? active.spread >= 0.5 : !open)
    } else {
      const hex = shadeAt(event)
      if (hex) choose(hex, 'pointer')
    }
  }

  return (
    <div
      data-slot="color-fan"
      data-motion-mode={enabled ? 'on' : 'off'}
      role="group"
      aria-label={label ?? words.group}
      aria-disabled={disabled || undefined}
      className={cn('flex w-full min-w-0 max-w-md flex-col gap-3', className)}
      onKeyDownCapture={event => {
        if (event.key !== 'Escape' || !drag.current) return
        event.preventDefault()
        event.stopPropagation()
        cancel()
      }}
    >
      <div className="relative">
        <div
          ref={stage}
          data-slot="color-fan-stage"
          data-motion-mode={enabled ? 'on' : 'off'}
          data-open={open}
          data-stagger={stagger || undefined}
          data-settle={enabled && changed || undefined}
          data-swipe-own=""
          aria-hidden="true"
          className={cn('@container relative isolate aspect-[7/6] select-none', disabled && 'pointer-events-none opacity-50')}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={event => { if (drag.current?.id === event.pointerId) cancel() }}
          onLostPointerCapture={event => { if (drag.current?.id === event.pointerId) cancel() }}
        >
          {deck.map((family, i) => (
            <div
              key={family.shades[0]}
              data-slot="color-fan-card"
              data-current={i === index || undefined}
              className="absolute overflow-hidden rounded-lg border border-line bg-raised shadow-sm"
              style={{
                '--fan-angle': `${deck.length === 1 ? 28 : -10 + 86 * i / (deck.length - 1)}deg`,
                '--fan-rank': deck.length === 1 ? 0 : i / (deck.length - 1),
                zIndex: deck.length - Math.abs(index - i),
              } as React.CSSProperties}
            >
              <div className="absolute inset-x-0 top-[5%] bottom-[17%] flex flex-col gap-1 @min-[24rem]:gap-2">
                {family.shades.map(hex => (
                  <span
                    key={hex}
                    data-slot="color-fan-shade"
                    data-fan-shade={hex}
                    data-preview={preview === hex || undefined}
                    className="grid min-h-0 flex-1 place-items-center"
                    style={{ backgroundColor: hex }}
                  >
                    {hex === selected && <span data-slot="color-fan-mark" className="pointer-events-none size-3 rounded-full border-2 border-paper ring-2 ring-ink" />}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        {deck.length > 1 && (
          <Button
            ref={pivot}
            className="absolute top-[86.8%] start-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full rtl:translate-x-1/2"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={open ? words.closeFan : words.openFan}
            aria-expanded={open}
            animated={animated}
            onClick={() => setExpanded(current => !current)}
          >
            <Icon name={open ? 'minus' : 'plus'} />
          </Button>
        )}
      </div>
      <div className="flex items-center justify-center gap-3">
        {deck.length > 1 && (
          <Button variant="outline" size="icon-sm" disabled={disabled} animated={animated} aria-label={words.previousCard}
            onClick={event => step(-1, event.detail ? 'pointer' : 'keyboard')}>
            <Icon name="back" />
          </Button>
        )}
        <span role="status" className="flex w-32 min-w-0 items-center justify-center gap-2 text-sm text-ink">
          {shown && <span aria-hidden="true" className="size-8 shrink-0 rounded-md outline-1 -outline-offset-1 outline-(--image-outline) forced-color-adjust-none" style={{ backgroundColor: shown }} />}
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{visible.label}</span>
            <span dir="ltr" className="font-mono text-xs text-ink-mute">{shown.toUpperCase() || words.choose}</span>
          </span>
        </span>
        {deck.length > 1 && (
          <Button variant="outline" size="icon-sm" disabled={disabled} animated={animated} aria-label={words.nextCard}
            onClick={event => step(1, event.detail ? 'pointer' : 'keyboard')}>
            <Icon name="chevron" className="rtl:-scale-x-100" />
          </Button>
        )}
      </div>
      <RadioGroup
        aria-label={card.label}
        orientation="horizontal"
        className="flex-wrap justify-center gap-3 p-2"
        disabled={disabled}
        value={selected}
        onKeyDown={() => { radioSource.current = 'keyboard' }}
        onPointerDownCapture={() => { radioSource.current = 'pointer' }}
        onValueChange={hex => choose(hex, radioSource.current)}
      >
        {card.shades.map((hex, i) => (
          <RadioGroupItem
            key={hex}
            ref={i === row ? activeShade : undefined}
            value={hex}
            variant="swatch"
            aria-label={words.shade(card.label, i + 1, card.shades.length)}
            style={{ backgroundColor: hex }}
          />
        ))}
      </RadioGroup>
    </div>
  )
}
