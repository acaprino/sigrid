// Park UI / Ark UI ColorPicker primitive for @acaprino/sigrid: 2D saturation-brightness area, full-spectrum hue
// slider, editable hex field, native EyeDropper trigger (when supported), optional live wheel harmony preview and
// preset swatches. Works both as a compact field-styled popover trigger and inline inside panels/settings.
import * as React from "react"
import { ColorPicker as ColorPickerPrimitive, parseColor, type Color } from "@ark-ui/react/color-picker"
import { COLORS, COLOR_NAMES } from "../colors"
import { Icon } from "../icons"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"
import { useEntrance } from "../internal/motion"
import { PresentOverlayPortal } from "../internal/portal"
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF_NOW, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET, type FieldVariant } from "../lib/field"
import { FOCUS_FIELD, FOCUS_RING } from "../lib/focus"
import { useMergedRef } from "../lib/refs"
import { LIST_CARD, PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from "../lib/rows"
import { cn } from "../lib/utils"
import type { ColorHarmony } from "../theme-catalog"
import { harmonyColors, isAccentColor } from "../theme-engine"

const FALLBACK_HEX = COLORS[10]
const POSITIONING = { placement: "bottom-start", gutter: 6, overflowPadding: 8 } as const

function toHsba(hex: string): Color {
  const safe = isAccentColor(hex) ? hex.toLowerCase() : FALLBACK_HEX
  return parseColor(safe).toFormat("hsba")
}

export type ColorPickerProps = {
  /** Current colour as `#rrggbb`. */
  value: string
  /** Called with lowercase `#rrggbb` when the person picks or edits a colour. */
  onValueChange: (hex: string) => void
  /** Preset swatch colours (`#rrggbb`). Pass `[]` to omit swatches; omit to show Sigrid's 18 `COLORS`. */
  swatches?: readonly string[] | undefined
  /** Optional colour-wheel harmony preview strip shown inside the picker panel. */
  harmony?: ColorHarmony | undefined
  /** Render the picker panel inline instead of inside a popover. */
  inline?: boolean | undefined
  /** Close the popover automatically when a swatch is clicked. Default `false`. */
  closeOnSelect?: boolean | undefined
  /** Show the native EyeDropper button where the browser supports it. Default `true`. */
  eyeDropper?: boolean | undefined
  /** Compact (`sm`) or standard (`default`) trigger height. */
  size?: "sm" | "default" | undefined
  /** Visual weight of the trigger (`outline`, `soft`, `quiet`). */
  variant?: FieldVariant | undefined
  /** Optional label drawn beside the swatch in the trigger in place of the hex code. */
  triggerLabel?: string | undefined
  /** Accessible name of the picker. */
  "aria-label"?: string | undefined
  "aria-labelledby"?: string | undefined
  "aria-describedby"?: string | undefined
  "aria-invalid"?: boolean | "true" | "false" | undefined
  id?: string | undefined
  name?: string | undefined
  disabled?: boolean | undefined
  invalid?: boolean | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

const COLOR_NAME_MAP: Readonly<Record<string, string | undefined>> = COLOR_NAMES

function PickerPanel({
  safeHex,
  swatches,
  harmony,
  eyeDropper,
}: {
  safeHex: string
  swatches: readonly string[]
  harmony?: ColorHarmony | undefined
  eyeDropper: boolean
}) {
  const validSwatches = swatches.filter((hex) => isAccentColor(hex))
  const harmonyPreview = React.useMemo(
    () => (harmony ? harmonyColors(safeHex, harmony) : null),
    [safeHex, harmony],
  )

  return (
    <div className="flex flex-col gap-3">
      <ColorPickerPrimitive.Area
        data-slot="color-picker-area"
        className="relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-md border border-line"
      >
        <ColorPickerPrimitive.AreaBackground className="size-full rounded-[inherit]" />
        <ColorPickerPrimitive.AreaThumb
          data-slot="color-picker-area-thumb"
          className={cn(
            "size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper ring-1 ring-ink touch-area",
            FOCUS_RING,
          )}
        />
      </ColorPickerPrimitive.Area>

      <ColorPickerPrimitive.ChannelSlider
        channel="hue"
        data-slot="color-picker-hue"
        className="relative flex min-h-5 w-full cursor-pointer touch-none items-center pointer-coarse:min-h-11"
      >
        <ColorPickerPrimitive.ChannelSliderTrack className="h-2.5 w-full rounded-full border border-line" />
        <ColorPickerPrimitive.ChannelSliderThumb
          className={cn(
            "top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper ring-1 ring-ink touch-area",
            FOCUS_RING,
          )}
        />
      </ColorPickerPrimitive.ChannelSlider>

      <div className="flex items-center gap-2">
        <ColorPickerPrimitive.ValueSwatch
          aria-hidden="true"
          className="size-(--control-sm) shrink-0 rounded-md border border-line pointer-coarse:size-11"
        />
        <ColorPickerPrimitive.ChannelInput
          channel="hex"
          aria-label="Hex colour"
          data-slot="color-picker-hex"
          className={cn(
            "min-w-0 flex-1 px-2 font-mono uppercase outline-hidden",
            FIELD_SURFACE,
            FIELD_HEIGHT_SM,
            FIELD_TEXT,
            FIELD_HOVER,
            FOCUS_FIELD,
          )}
        />
        {eyeDropper ? (
          <ColorPickerPrimitive.EyeDropperTrigger
            aria-label="Pick colour from screen"
            title="Pick colour from screen"
            className={cn(
              "inline-flex size-(--control-sm) shrink-0 items-center justify-center rounded-md border border-line bg-raised text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/10 pointer-coarse:size-11",
              FOCUS_RING,
            )}
          >
            <Icon name="colors" className="size-4" />
          </ColorPickerPrimitive.EyeDropperTrigger>
        ) : null}
      </div>

      {harmonyPreview ? (
        <div
          aria-hidden="true"
          data-slot="color-picker-harmony"
          className="flex items-center justify-between gap-2 rounded-md border border-line px-2 py-1.5"
        >
          <span className="text-2xs font-medium text-ink-mute capitalize">{harmony}</span>
          <span className="inline-flex items-center gap-1">
            {harmonyPreview.map((hex, index) => (
              <span
                key={`${harmony}-${index}`}
                title={hex}
                style={{ backgroundColor: hex }}
                className="size-4 rounded-sm border border-line"
              />
            ))}
          </span>
        </div>
      ) : null}

      {validSwatches.length > 0 ? (
        <ColorPickerPrimitive.SwatchGroup
          data-slot="color-picker-swatches"
          className="grid grid-cols-6 gap-1.5 border-t border-line pt-2.5"
        >
          {validSwatches.map((hex, index) => {
            const normalized = hex.toLowerCase()
            const swatchName = COLOR_NAME_MAP[normalized] ?? `Color ${index + 1}`
            return (
              <ColorPickerPrimitive.SwatchTrigger
                key={`${normalized}-${index}`}
                value={normalized}
                aria-label={swatchName}
                title={swatchName}
                className={cn(
                  "relative grid place-items-center rounded-sm p-0.5 touch-area",
                  FOCUS_RING,
                )}
              >
                <ColorPickerPrimitive.Swatch
                  value={normalized}
                  className="size-6 rounded-sm border border-line data-[state=checked]:ring-2 data-[state=checked]:ring-ink data-[state=checked]:ring-offset-1 data-[state=checked]:ring-offset-popover pointer-coarse:size-9"
                />
              </ColorPickerPrimitive.SwatchTrigger>
            )
          })}
        </ColorPickerPrimitive.SwatchGroup>
      ) : null}
    </div>
  )
}

function ColorPicker({
  value,
  onValueChange,
  swatches = COLORS,
  harmony,
  inline = false,
  closeOnSelect = false,
  eyeDropper = true,
  size = "default",
  variant,
  triggerLabel,
  id,
  name,
  disabled = false,
  invalid: invalidProp = false,
  animated,
  className,
  ...aria
}: ColorPickerProps) {
  const safeHex = isAccentColor(value) ? value.toLowerCase() : FALLBACK_HEX
  // Keep HSBA state locally while dragging so moving into black/white preserves the current hue slider angle.
  const [internal, setInternal] = React.useState<Color>(() => toHsba(safeHex))
  const currentHex = internal.toString("hex").toLowerCase()
  const resolvedColor = currentHex === safeHex ? internal : toHsba(safeHex)

  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const surface = resolvedVariant === "quiet" ? PICKER_QUIET : resolvedVariant === "soft" ? FIELD_SOFT : FIELD_SURFACE
  const invalid = invalidProp || aria["aria-invalid"] === true || aria["aria-invalid"] === "true"

  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const enter = useEntrance<HTMLDivElement>(animated, (motion, el) => motion.enterPopup(el, triggerRef.current), open)
  const mergedContentRef = useMergedRef(contentRef, enter)
  const label = aria["aria-label"] ?? "Choose colour"

  const handleChange = (details: { value: Color }) => {
    const hsba = details.value.toFormat("hsba")
    setInternal(hsba)
    const nextHex = hsba.toString("hex").toLowerCase()
    if (isAccentColor(nextHex) && nextHex !== safeHex) onValueChange(nextHex)
  }

  return (
    <ColorPickerPrimitive.Root
      data-slot="color-picker"
      value={resolvedColor}
      format="hsba"
      inline={inline}
      closeOnSelect={closeOnSelect}
      disabled={disabled}
      invalid={invalid || undefined}
      name={name}
      ids={id ? { trigger: id } : undefined}
      positioning={POSITIONING}
      lazyMount={!inline}
      unmountOnExit={!inline}
      onOpenChange={(details) => setOpen(details.open)}
      onValueChange={handleChange}
      className={cn("min-w-0", inline ? "w-full" : size === "sm" ? "inline-flex" : "w-full", className)}
    >
      <ColorPickerPrimitive.Label className="sr-only">{label}</ColorPickerPrimitive.Label>
      <ColorPickerPrimitive.HiddenInput />

      {inline ? (
        <ColorPickerPrimitive.Content
          data-slot="color-picker-inline"
          aria-label={aria["aria-labelledby"] ? undefined : label}
          aria-labelledby={aria["aria-labelledby"]}
          aria-describedby={aria["aria-describedby"]}
          className="w-full rounded-lg border border-line bg-raised p-3"
        >
          <PickerPanel safeHex={safeHex} swatches={swatches} harmony={harmony} eyeDropper={eyeDropper} />
        </ColorPickerPrimitive.Content>
      ) : (
        <>
          <ColorPickerPrimitive.Control className={size === "sm" ? "inline-flex min-w-0" : "w-full min-w-0"}>
            <ColorPickerPrimitive.Trigger
              ref={triggerRef}
              aria-label={aria["aria-label"]}
              aria-labelledby={aria["aria-labelledby"]}
              aria-describedby={aria["aria-describedby"]}
              aria-invalid={invalid || undefined}
              data-slot="color-picker-trigger"
              data-variant={resolvedVariant !== "outline" ? resolvedVariant : undefined}
              className={cn(
                "flex items-center gap-2 px-(--pad-sm) touch-area active:bg-ink/6 outline-hidden",
                surface,
                FIELD_TEXT,
                resolvedVariant === "outline" && FIELD_HOVER,
                "not-aria-invalid:data-[state=open]:border-ring",
                disabled && FIELD_OFF_NOW,
                FOCUS_FIELD,
                size === "sm" ? cn(FIELD_HEIGHT_SM, "w-auto") : cn(FIELD_HEIGHT, "w-full justify-between"),
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ColorPickerPrimitive.ValueSwatch
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-sm border border-line"
                />
                <span data-slot="color-picker-value" className={cn("truncate", triggerLabel ? "text-sm" : "font-mono text-xs uppercase")}>
                  {triggerLabel ?? safeHex}
                </span>
              </span>
              {size === "default" ? <Icon name="colors" className="size-4 shrink-0 text-ink-mute" /> : null}
            </ColorPickerPrimitive.Trigger>
          </ColorPickerPrimitive.Control>

          <PresentOverlayPortal>
            <ColorPickerPrimitive.Positioner data-slot="color-picker-positioner" className={cn("outline-none", PHONE_SHEET_POSITIONER)}>
              <ColorPickerPrimitive.Content
                ref={mergedContentRef}
                data-slot="color-picker-content"
                data-picker-surface=""
                aria-label={label}
                className={cn(LIST_CARD, "w-64 p-3", PHONE_SHEET_SURFACE, "max-md:pointer-coarse:w-full max-md:pointer-coarse:p-4")}
              >
                <PickerPanel safeHex={safeHex} swatches={swatches} harmony={harmony} eyeDropper={eyeDropper} />
              </ColorPickerPrimitive.Content>
            </ColorPickerPrimitive.Positioner>
          </PresentOverlayPortal>
        </>
      )}
    </ColorPickerPrimitive.Root>
  )
}

export { ColorPicker }
