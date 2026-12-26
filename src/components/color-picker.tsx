// ColorPicker component on Ark UI (`@ark-ui/react/color-picker`): 2D saturation-brightness area, full-spectrum hue
// slider, unified hex field with live swatch and copy action, native EyeDropper trigger (where supported), quiet wheel
// harmony preview and circular preset swatches. Works as a field-styled popover trigger or inline inside panels.
import * as React from "react"
import { ColorPicker as ColorPickerPrimitive, parseColor, type Color } from "@ark-ui/react/color-picker"
import { COLORS, COLOR_NAMES } from "../colors"
import { Icon } from "../icons"
import { ChevronDown } from "../internal/chrome-glyphs"
import { resolveFieldVariant, useFieldRow, usePickerWords } from "../internal/field-group"
import { useMotionAllowed } from "../internal/motion"
import { PresentOverlayPortal } from "../internal/portal"
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF_NOW, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_PRESS, PICKER_QUIET, type FieldVariant } from "../lib/field"
import { FOCUS_FIELD, FOCUS_RING, FOCUS_RING_SWATCH, FOCUS_WITHIN_FIELD } from "../lib/focus"
import { PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from "../lib/rows"
import { cn } from "../lib/utils"
import { Tooltip } from "../primitives/tooltip"
import type { ColorHarmony } from "../theme-catalog"
import { harmonyColors, isAccentColor } from "../theme-engine"
import { useWords } from "../words"

const FALLBACK_HEX = COLORS[10]
const POSITIONING = { placement: "bottom-start", gutter: 6, overflowPadding: 8, strategy: "fixed" } as const
const COPY_FEEDBACK_MS = 1400

declare const process: { env?: { NODE_ENV?: string } } | undefined
function isProduction(): boolean {
  try {
    return process?.env?.NODE_ENV === "production"
  } catch {
    return false
  }
}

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
  inline,
}: {
  safeHex: string
  swatches: readonly string[]
  harmony?: ColorHarmony | undefined
  eyeDropper: boolean
  inline: boolean
}) {
  const words = useWords()
  const localizedNames: Readonly<Record<string, string | undefined>> = words.colors.names
  const hexLabel = words.colors.hex ?? "Hex colour"
  const copyHexLabel = words.colors.copyHex ?? "Copy hex colour"
  const copiedHexLabel = words.colors.copiedHex ?? "Copied hex colour"
  const pickFromScreenLabel = words.colors.pickFromScreen ?? "Pick colour from screen"
  const validSwatches = React.useMemo(() => swatches.filter((hex) => isAccentColor(hex)), [swatches])
  const harmonyPreview = React.useMemo(
    () => (harmony ? harmonyColors(safeHex, harmony) : null),
    [safeHex, harmony],
  )
  const supportsEyeDropper = eyeDropper && typeof window !== "undefined" && "EyeDropper" in window

  const [copied, setCopied] = React.useState(false)
  const copyTimer = React.useRef<number | null>(null)
  const hexInputRef = React.useRef<HTMLInputElement>(null)
  const mounted = React.useRef(true)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    }
  }, [])

  const selectHexFallback = () => {
    const input = hexInputRef.current
    if (!input) return
    input.focus()
    input.select()
  }

  const copyHex = () => {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined
    if (!clipboard?.writeText) {
      selectHexFallback()
      return
    }
    void clipboard.writeText(safeHex).then(
      () => {
        if (!mounted.current) return
        setCopied(true)
        if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
        copyTimer.current = window.setTimeout(() => {
          if (!mounted.current) return
          setCopied(false)
          copyTimer.current = null
        }, COPY_FEEDBACK_MS)
      },
      () => {
        if (!mounted.current) return
        selectHexFallback()
      },
    )
  }

  const checkedCutoutBorder = inline ? "data-[state=checked]:border-raised" : "data-[state=checked]:border-popover"

  return (
    <div className="flex flex-col gap-3">
      <ColorPickerPrimitive.Area
        data-slot="color-picker-area"
        className="relative h-36 w-full cursor-crosshair touch-none rounded-md select-none"
      >
        <ColorPickerPrimitive.AreaBackground className="size-full overflow-hidden rounded-[inherit] outline-1 -outline-offset-1 outline-(--image-outline)" />
        {/* Zag already centers AreaThumb with inline transform: translate(-50%, -50%); never double-translate here. */}
        <ColorPickerPrimitive.AreaThumb
          data-slot="color-picker-area-thumb"
          className={cn(
            "size-4 cursor-grab rounded-full border-2 border-picture-ink-light shadow-sm ring-1 ring-drop/30 touch-area active:cursor-grabbing",
            FOCUS_RING,
          )}
        />
      </ColorPickerPrimitive.Area>

      <ColorPickerPrimitive.ChannelSlider
        channel="hue"
        data-slot="color-picker-hue"
        className="relative flex min-h-5 w-full cursor-pointer touch-none items-center select-none pointer-coarse:min-h-11"
      >
        <ColorPickerPrimitive.ChannelSliderTrack className="h-3 w-full rounded-full outline-1 -outline-offset-1 outline-(--image-outline)" />
        <ColorPickerPrimitive.ChannelSliderThumb
          data-slot="color-picker-hue-thumb"
          className={cn(
            "top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-picture-ink-light shadow-sm ring-1 ring-drop/30 touch-area active:cursor-grabbing",
            FOCUS_RING,
          )}
        />
      </ColorPickerPrimitive.ChannelSlider>

      <div className="flex items-center gap-2">
        <div
          className={cn(
            "flex h-(--control-sm) min-w-0 flex-1 items-center gap-2 rounded-md border border-transparent bg-ink/6 ps-2 pe-1 hover:bg-ink/9 focus-within:bg-raised pointer-coarse:min-h-11",
            FOCUS_WITHIN_FIELD,
          )}
        >
          <ColorPickerPrimitive.ValueSwatch
            data-color-sample=""
            aria-hidden="true"
            className="size-5 shrink-0 rounded-sm outline-1 -outline-offset-1 outline-(--image-outline) pointer-coarse:size-6"
          />
          <ColorPickerPrimitive.ChannelInput
            ref={hexInputRef}
            channel="hex"
            aria-label={hexLabel}
            data-slot="color-picker-hex"
            className="h-full min-w-0 flex-1 self-stretch bg-transparent font-mono text-xs font-medium tracking-wide text-ink tabular-nums uppercase outline-hidden pointer-coarse:text-base"
          />
          <Tooltip label={copied ? copiedHexLabel : copyHexLabel}>
            <button
              type="button"
              onClick={copyHex}
              aria-label={copied ? copiedHexLabel : copyHexLabel}
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-ink-mute touch-area hover:bg-ink/8 hover:text-ink active:bg-ink/12",
                FOCUS_RING,
              )}
            >
              <Icon name={copied ? "check" : "copy"} className="size-3.5" />
            </button>
          </Tooltip>
          <span className="sr-only" aria-live="polite">
            {copied ? copiedHexLabel : ""}
          </span>
        </div>
        {supportsEyeDropper ? (
          <Tooltip label={pickFromScreenLabel}>
            <ColorPickerPrimitive.EyeDropperTrigger
              aria-label={pickFromScreenLabel}
              className={cn(
                "inline-flex size-(--control-sm) shrink-0 items-center justify-center rounded-md border border-transparent bg-ink/6 text-ink-soft touch-area hover:bg-ink/9 hover:text-ink active:bg-ink/12 pointer-coarse:size-11",
                FOCUS_RING,
              )}
            >
              <Icon name="target" className="size-4" />
            </ColorPickerPrimitive.EyeDropperTrigger>
          </Tooltip>
        ) : null}
      </div>

      {harmonyPreview ? (
        <div
          aria-hidden="true"
          data-slot="color-picker-harmony"
          className="flex items-center justify-between gap-2 px-0.5"
        >
          <span className="text-2xs font-medium text-ink-mute capitalize">{harmony}</span>
          <span className="inline-flex items-center gap-2">
            {harmonyPreview.map((hex, index) => (
              <span
                key={`${harmony}-${index}`}
                data-color-sample=""
                title={hex}
                style={{ backgroundColor: hex }}
                className="size-3.5 rounded-full outline-1 -outline-offset-1 outline-(--image-outline)"
              />
            ))}
          </span>
        </div>
      ) : null}

      {validSwatches.length > 0 ? (
        <ColorPickerPrimitive.SwatchGroup
          data-slot="color-picker-swatches"
          className={cn(
            "border-t border-(--line-subtle) pt-3",
            inline
              ? "flex flex-wrap items-center gap-2"
              : "grid grid-cols-9 justify-items-center gap-x-1 gap-y-2 pointer-coarse:grid-cols-6 pointer-coarse:gap-2",
          )}
        >
          {validSwatches.map((hex, index) => {
            const normalized = hex.toLowerCase()
            const swatchName = localizedNames[normalized] ?? COLOR_NAME_MAP[normalized] ?? words.colors.numbered(index + 1)
            return (
              <ColorPickerPrimitive.SwatchTrigger
                key={`${normalized}-${index}`}
                value={normalized}
                aria-label={swatchName}
                title={swatchName}
                className={cn(
                  "relative size-6 rounded-full touch-area pointer-coarse:size-9",
                  FOCUS_RING_SWATCH,
                )}
              >
                <ColorPickerPrimitive.Swatch
                  data-color-sample=""
                  value={normalized}
                  className={cn(
                    "block size-full rounded-full outline-1 -outline-offset-1 outline-(--image-outline)",
                    "hover:ring-2 hover:ring-ink/30",
                    "data-[state=checked]:border-2 data-[state=checked]:outline-none data-[state=checked]:ring-2 data-[state=checked]:ring-ink",
                    checkedCutoutBorder,
                  )}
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
  const words = useWords()
  const safeHex = isAccentColor(value) ? value.toLowerCase() : FALLBACK_HEX
  const warnedValue = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (isProduction() || !value || isAccentColor(value) || warnedValue.current === value) return
    warnedValue.current = value
    console.warn(`Sigrid ColorPicker: expected #rrggbb value, got ${JSON.stringify(value)}; falling back to ${FALLBACK_HEX}.`)
  }, [value])

  // Keep HSBA state locally while dragging so moving into black/white preserves the current hue slider angle.
  const [internal, setInternal] = React.useState<Color>(() => toHsba(safeHex))
  const parsedExternal = React.useMemo(() => toHsba(safeHex), [safeHex])
  const currentHex = internal.toString("hex").toLowerCase()
  const resolvedColor = currentHex === safeHex ? internal : parsedExternal

  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const surface = resolvedVariant === "quiet" ? PICKER_QUIET : resolvedVariant === "soft" ? FIELD_SOFT : FIELD_SURFACE
  const invalid = invalidProp || aria["aria-invalid"] === true || aria["aria-invalid"] === "true"

  const motion = useMotionAllowed(animated)
  const label = aria["aria-label"] ?? words.colors.choose ?? "Choose colour"
  // The button always has a name of its own, so its colour is always in the description. The `<label>` of a field, where
  // there is one and no `aria-label`, takes the place of the picker's own.
  const trigger = React.useRef<HTMLButtonElement>(null)
  const spoken = usePickerWords(trigger, { id, named: true, notes: [aria["aria-describedby"]] })
  const fieldLabel = aria["aria-label"] ? undefined : spoken.labelId
  const ids = React.useMemo(
    () => (id || fieldLabel ? { ...(id ? { trigger: id } : {}), ...(fieldLabel ? { label: fieldLabel } : {}) } : undefined),
    [id, fieldLabel],
  )

  const handleChange = (details: { value: Color }) => {
    const hsba = details.value.toFormat("hsba")
    setInternal(hsba)
    const nextHex = hsba.toString("hex").toLowerCase()
    if (isAccentColor(nextHex) && nextHex !== safeHex) onValueChange(nextHex)
  }

  return (
    <ColorPickerPrimitive.Root
      data-slot="color-picker"
      data-grip-motion={motion ? "" : undefined}
      value={resolvedColor}
      format="hsba"
      inline={inline}
      closeOnSelect={closeOnSelect}
      disabled={disabled}
      invalid={invalid || undefined}
      name={name}
      ids={ids}
      positioning={POSITIONING}
      lazyMount={!inline}
      unmountOnExit={!inline}
      onValueChange={handleChange}
      className={cn("min-w-0", inline ? "w-full" : size === "sm" ? "inline-flex" : "w-full", className)}
    >
      {fieldLabel ? null : <ColorPickerPrimitive.Label className="sr-only">{label}</ColorPickerPrimitive.Label>}
      <ColorPickerPrimitive.HiddenInput />

      {inline ? (
        <ColorPickerPrimitive.Content
          data-slot="color-picker-inline"
          aria-label={aria["aria-labelledby"] ? undefined : label}
          aria-labelledby={aria["aria-labelledby"]}
          aria-describedby={aria["aria-describedby"]}
          className="w-full rounded-lg bg-raised p-3 shadow-xs outline-hidden data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
        >
          <PickerPanel safeHex={safeHex} swatches={swatches} harmony={harmony} eyeDropper={eyeDropper} inline />
        </ColorPickerPrimitive.Content>
      ) : (
        <>
          <ColorPickerPrimitive.Control className="flex w-full min-w-0">
            <ColorPickerPrimitive.Trigger
              ref={trigger}
              aria-label={aria["aria-label"]}
              aria-labelledby={aria["aria-labelledby"]}
              aria-describedby={spoken.describedBy}
              aria-invalid={invalid || undefined}
              data-slot="color-picker-trigger"
              data-variant={resolvedVariant !== "outline" ? resolvedVariant : undefined}
              className={cn(
                "flex w-full items-center justify-between gap-2 touch-area outline-hidden",
                surface,
                PICKER_PRESS[resolvedVariant],
                FIELD_TEXT,
                resolvedVariant === "outline" && FIELD_HOVER,
                "not-aria-invalid:data-[state=open]:border-ring",
                disabled && FIELD_OFF_NOW,
                FOCUS_FIELD,
                size === "sm" ? cn(FIELD_HEIGHT_SM, "ps-2 pe-3") : cn(FIELD_HEIGHT, "ps-3 pe-(--pad-xs)"),
                row?.inRow && row.layout === "inline" && row.quietGroup && "pe-0",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ColorPickerPrimitive.ValueSwatch
                  data-color-sample=""
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-sm outline-1 -outline-offset-1 outline-(--image-outline)"
                />
                <span
                  id={triggerLabel ? undefined : spoken.valueId}
                  data-slot="color-picker-value"
                  className={cn("truncate", triggerLabel ? "text-sm font-medium" : "font-mono text-xs tabular-nums uppercase")}
                >
                  {triggerLabel ?? safeHex}
                </span>
                {triggerLabel ? <span id={spoken.valueId} hidden>{safeHex}</span> : null}
              </span>
              {size === "default" ? <ChevronDown className="size-4 shrink-0 text-ink-mute" /> : null}
            </ColorPickerPrimitive.Trigger>
          </ColorPickerPrimitive.Control>

          <PresentOverlayPortal>
            <ColorPickerPrimitive.Positioner data-slot="color-picker-positioner" className={cn("outline-none", PHONE_SHEET_POSITIONER)}>
              <ColorPickerPrimitive.Content
                data-slot="color-picker-content"
                data-anchor-side="bottom"
                data-surface-motion={motion ? "popup" : undefined}
                data-picker-surface=""
                aria-label={fieldLabel ? undefined : label}
                aria-labelledby={fieldLabel}
                onKeyDown={(e) => {
                  if (e.key === "Escape") e.stopPropagation()
                }}
                className={cn(
                  "relative w-68 max-w-(--available-width) max-h-(--available-height) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-lg outline-hidden",
                  PHONE_SHEET_SURFACE,
                  "max-md:pointer-coarse:w-full max-md:pointer-coarse:p-4",
                )}
              >
                <PickerPanel safeHex={safeHex} swatches={swatches} harmony={harmony} eyeDropper={eyeDropper} inline={false} />
              </ColorPickerPrimitive.Content>
            </ColorPickerPrimitive.Positioner>
          </PresentOverlayPortal>
        </>
      )}
    </ColorPickerPrimitive.Root>
  )
}

export { ColorPicker }
