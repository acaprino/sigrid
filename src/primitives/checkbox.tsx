// Checkbox on Ark UI (`@ark-ui/react/checkbox`): an 18px box with `--radius-check` corners (defaulting to l1, or round
// when the theme chooses), filled with `accent-mark` and `accent-mark-foreground` when checked. The border at rest uses our
// `control-edge` token (3:1 on every surface, WCAG 1.4.11: nothing else names the box). The fill is `accent-mark`, with `accent-mark-foreground`
// paired for the mark (the owner's design of 2026-11-22; it was the ink). A theme can round the control independently with `radii.checkbox`.
// Behaviour: Ark UI's Checkbox (`@ark-ui/react/checkbox`: a hidden `<input type="checkbox">` inside a `<label>`, with
// native Space toggle, Enter ignored, and native `"indeterminate"` state). With `animated` the mark grows once and its
// stroke draws, with Motion from `motion-impl` (`popCheck`), only after the user's click, never on a mark already
// present at mount and never with `prefers-reduced-motion`.
// With `label` the box comes with its words: one `<label>` around both, so a press on the words checks it too, the
// row as tall as the smallest control (44px with a finger), in the text of what is around it. The box answers the pointer
// wherever it is on that label (`group/check`), words included.
import * as React from "react"
import { ownColorAttrs } from "../internal/own-color"
import { Checkbox as CheckboxPrimitive } from "@ark-ui/react/checkbox"
import { cn } from "../lib/utils"
import { useMotion } from "../internal/motion"
import { useToggleInteraction } from "../internal/toggle-interaction"
import { useMergedRef } from "../lib/refs"

type CheckedState = boolean | "indeterminate"

type CheckboxOwnProps = {
  /** Checked (controlled). "indeterminate" shows the dash; a click moves it to `true`. */
  checked?: CheckedState | undefined
  /** Initial state when uncontrolled. */
  defaultChecked?: CheckedState | undefined
  /** Called with the new state when the user checks or unchecks. */
  onCheckedChange?: ((checked: CheckedState) => void) | undefined
  disabled?: boolean | undefined
  required?: boolean | undefined
  name?: string | undefined
  value?: string | undefined
  id?: string | undefined
  className?: string | undefined
  /** The mark appears with a short animation when the user checks (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** Its words, beside it: a press on them checks it too, and they name it for screen readers. */
  label?: React.ReactNode
  /**
   * A colour of its own, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
}

/** The `<input>` attributes (ref, `aria-*`, `data-*`, handlers) go on the hidden checkbox control. */
type CheckboxNativeProps = Omit<
  React.ComponentPropsWithRef<"input">,
  keyof CheckboxOwnProps | "children" | "defaultValue" | "onChange" | "type"
>

const CONTROL_CLASS =
  "peer relative grid size-4.5 shrink-0 place-content-center rounded-sm after:absolute after:-inset-1.5 after:content-[''] pointer-coarse:after:-inset-3.5 border border-control-edge data-[state=unchecked]:bg-raised not-data-disabled:data-[state=unchecked]:group-hover/check:border-ink-mute not-data-disabled:data-[state=unchecked]:group-active/check:border-ink not-data-disabled:data-[state=unchecked]:group-active/check:bg-ink/6 not-data-disabled:data-[state=checked]:group-hover/check:border-accent-mark-hover not-data-disabled:data-[state=checked]:group-hover/check:bg-accent-mark-hover not-data-disabled:data-[state=checked]:group-active/check:border-accent-mark-active not-data-disabled:data-[state=checked]:group-active/check:bg-accent-mark-active not-data-disabled:data-[state=indeterminate]:group-hover/check:border-accent-mark-hover not-data-disabled:data-[state=indeterminate]:group-hover/check:bg-accent-mark-hover not-data-disabled:data-[state=indeterminate]:group-active/check:border-accent-mark-active not-data-disabled:data-[state=indeterminate]:group-active/check:bg-accent-mark-active data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[invalid]:border-destructive! data-[state=checked]:border-accent-mark data-[state=checked]:bg-accent-mark data-[state=checked]:text-accent-mark-foreground data-[state=indeterminate]:border-accent-mark data-[state=indeterminate]:bg-accent-mark data-[state=indeterminate]:text-accent-mark-foreground outline-hidden data-[focus-visible]:outline-solid data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ring"

function CheckPop({
  checked,
  toggled,
  motion,
  svg,
}: {
  checked: boolean
  toggled: React.RefObject<boolean>
  motion: ReturnType<typeof useMotion>
  svg: React.RefObject<SVGSVGElement | null>
}) {
  const prev = React.useRef(checked)
  React.useLayoutEffect(() => {
    const becameChecked = checked && !prev.current
    prev.current = checked
    if (becameChecked && toggled.current && motion && svg.current) {
      motion.popCheck(svg.current)
    }
    if (toggled.current) toggled.current = false
  }, [checked, motion, svg, toggled])
  return null
}

function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  required,
  name,
  value,
  id,
  className,
  animated,
  label,
  color,
  ref: outerRef,
  onClick,
  ...props
}: CheckboxOwnProps & CheckboxNativeProps) {
  const motion = useMotion(animated)
  const hasLabel = label != null && label !== false && label !== ""
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true"
  const input = React.useRef<HTMLInputElement>(null)
  const inputRef = useMergedRef(input, outerRef)
  const checkSvg = React.useRef<SVGSVGElement>(null)
  const toggled = React.useRef(false)
  const toggle = useToggleInteraction(props["aria-label"] ?? (typeof label === "string" ? label : undefined))

  // Without a visible label Ark still points the input at its label part (`aria-labelledby`), which is not on the page:
  // the pointer is taken off, and the name is the caller's `aria-label` or the `<label htmlFor>` elsewhere.
  React.useLayoutEffect(() => {
    if (!hasLabel) input.current?.removeAttribute("aria-labelledby")
  })

  return (
    <CheckboxPrimitive.Root
      data-slot={hasLabel ? "checkbox-label" : "checkbox"}
      {...ownColorAttrs(color)}
      className={
        hasLabel
          ? "group/check relative flex min-h-(--control-xs) min-w-0 items-center gap-2 text-sm pointer-coarse:min-h-11"
          : "group/check relative inline-flex items-center align-middle"
      }
      {...(checked !== undefined ? { checked } : {})}
      {...(defaultChecked !== undefined ? { defaultChecked } : {})}
      {...(disabled !== undefined ? { disabled } : {})}
      {...(invalid ? { invalid: true } : {})}
      {...(required !== undefined ? { required } : {})}
      {...(name !== undefined ? { name } : {})}
      {...(value !== undefined ? { value } : {})}
      {...(id !== undefined ? { ids: { hiddenInput: id } } : {})}
      onCheckedChange={(details) => {
        if (details.checked === true) toggled.current = true
        onCheckedChange?.(details.checked)
        toggle.commit()
      }}
    >
      <CheckboxPrimitive.Context>
        {(api) => {
          const state = api.indeterminate ? "indeterminate" : api.checked ? "checked" : "unchecked"
          return (
            <>
              <CheckPop checked={api.checked} toggled={toggled} motion={motion} svg={checkSvg} />
              <CheckboxPrimitive.HiddenInput
                ref={inputRef}
                data-state={state}
                aria-checked={api.indeterminate ? "mixed" : api.checked}
                onClick={(event) => {
                  onClick?.(event)
                  toggle.activated(event)
                }}
                {...props}
              />
              <CheckboxPrimitive.Control data-slot="checkbox-control" className={cn(CONTROL_CLASS, className)}>
                <CheckboxPrimitive.Indicator
                  data-slot="checkbox-indicator"
                  className="grid place-content-center text-current transition-none"
                  style={{ pointerEvents: "none" }}
                >
                  <svg
                    ref={checkSvg}
                    className="size-3"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </CheckboxPrimitive.Indicator>
                <CheckboxPrimitive.Indicator
                  indeterminate
                  data-slot="checkbox-indicator"
                  className="grid place-content-center text-current transition-none"
                  style={{ pointerEvents: "none" }}
                >
                  <svg
                    className="size-3"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M5 12h14" />
                  </svg>
                </CheckboxPrimitive.Indicator>
              </CheckboxPrimitive.Control>
              {hasLabel ? (
                <CheckboxPrimitive.Label className="min-w-0">
                  {label}
                </CheckboxPrimitive.Label>
              ) : null}
            </>
          )
        }}
      </CheckboxPrimitive.Context>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
