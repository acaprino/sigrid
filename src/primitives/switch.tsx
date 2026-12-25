// Binary switch primitive on Ark UI (`@ark-ui/react/switch`): a round 40x20px track and a round 16px thumb, 2px from
// the edge, that sits at the start when off and at the end when on.
// The track is one flat fill in both states, with no line around it, so off and on are the same shape and the
// thumb keeps the same 2px of track on every side: at rest the `control-edge` token (3:1 on every surface, WCAG
// 1.4.11), when on the accent mark. The thumb is a flat disc on it, with no shadow: on a full fill a
// shadow reads as a smudge. Only a switch that is invalid has a line, the red one; under the pointer an off track's
// edge sharpens, as a checkbox's does, and keeps its fill so the thumb stays 3:1 on it in dark. The hit area grows
// with a pseudo-element, as the checkbox's: 28px on every pointer, 44px on a coarse one, where a switch with its words is
// a row 44px tall. The track answers the pointer wherever it is on that label (`group/switch`), words included.
// Behaviour: Ark UI's Switch (a hidden checkbox with `role="switch"` inside a `<label>`; Space toggles). Without
// `animated` the thumb changes place at once; with it (or under a `MotionProvider`) it slides in 140 ms (the `stamp` movement), never with
// `prefers-reduced-motion`.
import * as React from "react"
import { ownColorAttrs } from "../internal/own-color"
import { Switch as SwitchPrimitive } from "@ark-ui/react/switch"
import { cn } from "../lib/utils"
import { useMotionAllowed, useMotionSettings } from "../internal/motion"
import { effectPlays, movementPlays } from "../internal/motion-registry"
import { useToggleInteraction } from "../internal/toggle-interaction"

export type SwitchProps = {
  /** On (controlled). */
  checked?: boolean | undefined
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean | undefined
  /** Called with the new state when the user turns it on or off. */
  onCheckedChange?: ((checked: boolean) => void) | undefined
  /** Emit a toggle on the interaction bridge after user activation. Default true. */
  feedback?: boolean | undefined
  disabled?: boolean | undefined
  invalid?: boolean | undefined
  required?: boolean | undefined
  name?: string | undefined
  /** The id of the control itself, for a `<label htmlFor>` elsewhere. */
  id?: string | undefined
  /** The name for screen readers when there is no visible label. */
  "aria-label"?: string | undefined
  "aria-describedby"?: string | undefined
  /** The visible label, after the control: a click on it toggles too. */
  children?: React.ReactNode
  className?: string | undefined
  /** The thumb slides to its new place (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /**
   * Opt-in tactile bouncy spring and press squash-and-stretch thumb physics (`switch-bounce` movement).
   * Automatically settles calmly when `Calm`/`Minimal` preset or `Bounce` effect is off, or under reduced motion.
   */
  bouncy?: boolean | undefined
  /** Track size: `default` (40×20 px) or `lg` (52×28 px). Tactile chrome sets both to 46×28 px, or 51×31 px with hairline elevation. */
  size?: "default" | "lg" | undefined
  /**
   * A colour of its own, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
}

function Switch({ checked, defaultChecked, onCheckedChange, feedback, disabled, invalid, required, name, id, children, className, animated, bouncy = false, size = "default", color, ...aria }: SwitchProps) {
  // The thumb moves with CSS alone: whether it may is all that is asked, and the Motion chunk is not loaded for it.
  const moving = useMotionAllowed(animated)
  const motionSettings = useMotionSettings()
  const bouncyOn = bouncy && moving && effectPlays("bounce", motionSettings) && movementPlays("switch-bounce", motionSettings)
  // Without a visible label Ark still points the input at its label part (`aria-labelledby`), which is not on the page:
  // the pointer is taken off, and the name is the caller's `aria-label` or the `<label htmlFor>` elsewhere.
  const input = React.useRef<HTMLInputElement>(null)
  const toggle = useToggleInteraction(aria["aria-label"] ?? (typeof children === "string" ? children : undefined), feedback)
  React.useLayoutEffect(() => {
    if (children == null) input.current?.removeAttribute("aria-labelledby")
  })
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size !== "default" ? size : undefined}
      data-bouncy={bouncyOn ? "" : undefined}
      {...ownColorAttrs(color)}
      className={cn("group/switch relative inline-flex items-center gap-3 align-middle data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50", children != null && "pointer-coarse:min-h-11", className)}
      {...(checked !== undefined ? { checked } : {})}
      {...(defaultChecked !== undefined ? { defaultChecked } : {})}
      {...(disabled !== undefined ? { disabled } : {})}
      {...(invalid !== undefined ? { invalid } : {})}
      {...(required !== undefined ? { required } : {})}
      {...(name !== undefined ? { name } : {})}
      {...(id !== undefined ? { ids: { hiddenInput: id } } : {})}
      onCheckedChange={(details) => {
        onCheckedChange?.(details.checked)
        toggle.commit()
      }}
    >
      {/* Ark leaves the input a plain checkbox: the role says what it is, as WAI-ARIA asks of an on/off control. */}
      <SwitchPrimitive.HiddenInput ref={input} role="switch" onClick={toggle.activated} {...aria} />
      <SwitchPrimitive.Control
        data-slot="switch-control"
        data-size={size !== "default" ? size : undefined}
        data-bouncy={bouncyOn ? "" : undefined}
        className={cn(
          "relative inline-flex shrink-0 items-center rounded-full bg-control-edge not-data-disabled:not-data-invalid:data-[state=unchecked]:group-hover/switch:inset-ring not-data-disabled:not-data-invalid:data-[state=unchecked]:group-hover/switch:inset-ring-ink-mute not-data-disabled:not-data-invalid:data-[state=unchecked]:group-active/switch:inset-ring-2 not-data-disabled:not-data-invalid:data-[state=unchecked]:group-active/switch:inset-ring-ink-mute not-data-disabled:not-data-invalid:data-[state=checked]:group-hover/switch:bg-accent-mark-hover not-data-disabled:not-data-invalid:data-[state=checked]:group-active/switch:bg-accent-mark-active not-data-disabled:data-[invalid]:data-[state=unchecked]:group-hover/switch:bg-[color-mix(in_srgb,var(--color-destructive)_10%,var(--color-destructive-soft))] not-data-disabled:data-[invalid]:data-[state=unchecked]:group-active/switch:inset-ring-2 not-data-disabled:data-[invalid]:data-[state=checked]:group-hover/switch:bg-destructive-hover not-data-disabled:data-[invalid]:data-[state=checked]:group-active/switch:bg-destructive-active outline-hidden after:absolute after:-inset-1 after:content-[''] pointer-coarse:after:-inset-3 data-[disabled]:cursor-not-allowed data-[focus-visible]:outline-solid data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ring data-[invalid]:bg-destructive-soft data-[invalid]:inset-ring data-[invalid]:inset-ring-destructive data-[state=checked]:bg-accent-mark data-[invalid]:data-[state=checked]:bg-destructive",
          size === "lg" ? "h-7 w-13" : "h-5 w-10",
        )}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          data-size={size !== "default" ? size : undefined}
          data-moving={moving || undefined}
          data-bouncy={bouncyOn ? "" : undefined}
          className={cn(
            "rounded-full bg-raised data-[state=checked]:bg-accent-mark-foreground",
            size === "lg"
              ? "size-6 translate-x-0.5 data-[state=checked]:translate-x-6.5 rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-6.5"
              : "size-4 translate-x-0.5 data-[state=checked]:translate-x-5.5 rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-5.5",
          )}
        />
      </SwitchPrimitive.Control>
      {children != null ? (
        <SwitchPrimitive.Label data-slot="switch-label" className="text-sm leading-5 font-medium select-none">
          {children}
        </SwitchPrimitive.Label>
      ) : null}
    </SwitchPrimitive.Root>
  )
}

export { Switch }
