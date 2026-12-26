// Theme colour, wheel harmony (`monochromatic`, `complementary`, `analogous`, `tetradic`), optional custom spot colour
// (auto from the harmony, none, or any colour the person picks), and vividness tone presets (`calm`, `balanced`, `vivid`).
// Surfaces and sidebar belong strictly to the active theme and per-component `tint` — never to ad-hoc colour pickers.
import { useId, useMemo, type CSSProperties } from 'react'
import { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, colorPalette, spotOf, type ColorHarmony } from '../color-palette'
import { COLORS } from '../colors'
import {
  TONE_PRESETS,
  isAccentColor,
  presetTone,
  tonePresetOf,
  type ThemeScheme,
  type ThemeTone,
  type TonePreset,
} from '../theme-engine'
import { themeVariables } from '../themes'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { ColorPicker } from '../components/color-picker'
import { RadioGroup, RadioGroupItem } from '../primitives/radio-group'
import { choiceBorder, radioArrows } from './LookSettings'

export interface ColorMatchProps {
  /** The theme colours ready to pick, besides one of the user's own. */
  colors: readonly { readonly color: string; readonly label: string }[]
  /** The theme colour, `#rrggbb`. */
  color: string
  /** Active wheel harmony (`monochromatic`, `complementary`, `analogous`, `tetradic`). */
  harmony?: ColorHarmony | undefined
  /** Spot colour: a custom `#rrggbb`, `null` for none, or `undefined` for the active harmony's automatic spot. */
  spot: string | null | undefined
  /** Active vividness tone (`calm`, `balanced`, `vivid`). */
  tone?: ThemeTone | null | undefined
  scheme: ThemeScheme
  onColor: (color: string) => void
  onHarmony?: ((harmony: ColorHarmony) => void) | undefined
  onSpot: (spot: string | null | undefined) => void
  onTone?: ((tone: ThemeTone | null) => void) | undefined
  text: {
    color: string
    harmony?: string | undefined
    harmonies?: Readonly<Record<ColorHarmony, string>> | undefined
    spot: string
    auto: string
    own: string
    none: string
    tone?: string | undefined
    tones?: Readonly<Record<TonePreset, string>> | undefined
    /** The words of the sample: a button, a chosen row, something due and its count, something running. */
    sample: { action: string; chosen: string; row: string; due: string; running: string }
  }
}

const DEFAULT_HARMONY_LABELS: Readonly<Record<ColorHarmony, string>> = {
  monochromatic: 'Monochromatic',
  complementary: 'Complementary',
  analogous: 'Analogous',
  tetradic: 'Tetradic',
}

const DEFAULT_TONE_LABELS: Readonly<Record<TonePreset, string>> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

const HARMONY_DOT_COUNT: Readonly<Record<ColorHarmony, number>> = {
  monochromatic: 1,
  complementary: 2,
  analogous: 3,
  tetradic: 4,
}

/** The colours are the ones chosen when no tone callback is wired. */
const AS_CHOSEN: ThemeTone = { intensity: 'theme', light: 'theme' }

/**
 * Configure a brand seed colour, one of the four colour-wheel harmonies, an optional spot colour (auto, none, or custom),
 * and the palette's vividness tone (`Calm`, `Balanced`, `Vivid`).
 */
export function ColorMatch({
  colors,
  color,
  harmony = DEFAULT_COLOR_HARMONY,
  spot,
  tone,
  scheme,
  onColor,
  onHarmony,
  onSpot,
  onTone,
  text,
}: ColorMatchProps) {
  const colorId = useId()
  const harmonyId = useId()
  const spotId = useId()
  const toneId = useId()
  const harmonyLabels = text.harmonies ?? DEFAULT_HARMONY_LABELS
  const toneLabels = text.tones ?? DEFAULT_TONE_LABELS
  const activeTone = tone === undefined ? AS_CHOSEN : tone
  const tonePreset = tonePresetOf(activeTone)
  const autoSpot = useMemo(() => spotOf({ color, harmony }), [color, harmony])
  const harmonyPreviews = useMemo(() => {
    const dotsFor = (mode: ColorHarmony): readonly string[] => {
      const vars = themeVariables({ theme: colorPalette({ id: 'sample', label: '', color, harmony: mode, spot }), scheme, tone: activeTone })
      return Array.from({ length: HARMONY_DOT_COUNT[mode] }, (_, idx) => vars[`--color-harmony-${idx + 1}`]!)
    }
    return {
      monochromatic: dotsFor('monochromatic'),
      complementary: dotsFor('complementary'),
      analogous: dotsFor('analogous'),
      tetradic: dotsFor('tetradic'),
    } satisfies Record<ColorHarmony, readonly string[]>
  }, [color, spot, scheme, activeTone])
  const sample = useMemo(
    () => themeVariables({ theme: colorPalette({ id: 'sample', label: '', color, harmony, spot }), scheme, tone: activeTone }) as CSSProperties,
    [color, harmony, spot, scheme, activeTone],
  )
  const ownColor = !colors.some((c) => c.color === color)
  const ownSpot = isAccentColor(spot)
  const autoSelected = spot === undefined

  return (
    <div className="flex flex-col gap-4">
      {onHarmony ? (
        <div className="flex flex-col gap-2">
          <p id={harmonyId} className="text-sm font-medium">{text.harmony ?? 'Harmony'}</p>
          <div role="radiogroup" aria-labelledby={harmonyId} onKeyDown={radioArrows} className="flex flex-wrap items-center gap-2">
            {COLOR_HARMONIES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={harmony === mode}
                tabIndex={harmony === mode ? 0 : -1}
                onClick={() => onHarmony(mode)}
                className={cn('flex items-center gap-2 rounded-md border px-2 py-1 text-sm touch-area', FOCUS_RING, choiceBorder(harmony === mode))}
              >
                <span aria-hidden="true" className="inline-flex items-center -space-x-1">
                  {harmonyPreviews[mode].map((hex, index) => (
                    <span key={`${mode}-${index}`} data-color-sample="" style={{ backgroundColor: hex }} className="size-3.5 rounded-full ring-1 ring-paper" />
                  ))}
                </span>
                {harmonyLabels[mode]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <p id={colorId} className="text-sm font-medium">{text.color}</p>
        <div className="flex flex-wrap items-center gap-2">
          <RadioGroup aria-labelledby={colorId} orientation="horizontal" value={ownColor ? '' : color} onValueChange={onColor} className="flex flex-wrap items-center gap-2">
            {colors.map((c) => (
              <RadioGroupItem key={c.color} value={c.color} variant="swatch" aria-label={c.label} title={c.label} style={{ backgroundColor: c.color }} />
            ))}
          </RadioGroup>
          <ColorPicker
            aria-label={`${text.color}: ${text.own}`}
            size="sm"
            value={color}
            harmony={harmony}
            swatches={COLORS}
            onValueChange={onColor}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p id={spotId} className="text-sm font-medium">{text.spot}</p>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-labelledby={spotId} onKeyDown={radioArrows} className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="radio"
              aria-checked={autoSelected}
              tabIndex={autoSelected || ownSpot ? 0 : -1}
              onClick={() => onSpot(undefined)}
              className={cn('flex items-center gap-2 rounded-md border px-2 py-1 text-sm touch-area', FOCUS_RING, choiceBorder(autoSelected))}
            >
              <span aria-hidden="true" data-color-sample="" style={{ backgroundColor: autoSpot ?? color }} className="size-4 rounded-full" />
              {text.auto}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={spot === null}
              tabIndex={spot === null ? 0 : -1}
              onClick={() => onSpot(null)}
              className={cn('rounded-md border px-2 py-1 text-sm touch-area', FOCUS_RING, choiceBorder(spot === null))}
            >
              {text.none}
            </button>
          </div>
          <ColorPicker
            aria-label={`${text.spot}: ${text.own}`}
            size="sm"
            value={ownSpot ? spot : (autoSpot ?? color)}
            swatches={COLORS}
            triggerLabel={ownSpot ? undefined : text.own}
            onValueChange={onSpot}
          />
        </div>
      </div>
      {onTone ? (
        <div className="flex flex-col gap-2">
          <p id={toneId} className="text-sm font-medium">{text.tone ?? 'Tone'}</p>
          <div role="radiogroup" aria-labelledby={toneId} onKeyDown={radioArrows} className="flex flex-wrap items-center gap-2">
            {TONE_PRESETS.map((preset) => {
              const checked = tonePreset === preset
              return (
                <button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => onTone(presetTone(preset))}
                  className={cn('rounded-md border px-3 py-1 text-sm touch-area', FOCUS_RING, choiceBorder(checked))}
                >
                  {toneLabels[preset]}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
      <div aria-hidden="true" data-slot="color-match-sample" data-scheme={scheme} data-harmony={harmony} data-sidebar="shared" style={sample} className="flex overflow-hidden rounded-lg border border-line bg-paper text-ink">
        <div className="flex w-1/3 flex-col gap-1 bg-sidebar-paper p-3 text-sm">
          <span className="flex items-center justify-between rounded-md bg-sidebar-selected px-2 py-1 font-medium text-sidebar-selected-ink">
            {text.sample.chosen}
            <span className="rounded-full bg-sidebar-selected-accent px-2 py-0.5 text-2xs font-medium text-sidebar-selected-accent-ink">3</span>
          </span>
          <span className="px-2 py-1 text-sidebar-ink">{text.sample.row}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 text-sm">
          <span className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2"><span data-color-sample="" className="size-2 rounded-full bg-spot-mark" /><span className="font-medium">{text.sample.due}</span></span>
            <span className="inline-flex items-center gap-1">
              <span data-color-sample="" style={{ backgroundColor: 'var(--color-harmony-1)' }} className="size-2.5 rounded-full" />
              <span data-color-sample="" style={{ backgroundColor: 'var(--color-harmony-2)' }} className="size-2.5 rounded-full" />
              <span data-color-sample="" style={{ backgroundColor: 'var(--color-harmony-3)' }} className="size-2.5 rounded-full" />
              <span data-color-sample="" style={{ backgroundColor: 'var(--color-harmony-4)' }} className="size-2.5 rounded-full" />
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-md bg-spot-soft px-2 py-1 text-xs font-semibold text-spot-ink">{text.sample.running}</span>
            <span className="inline-flex items-center gap-2 rounded-md bg-selected px-2 py-1 text-xs font-medium text-selected-ink">
              <span data-color-sample="" className="size-2 rounded-full bg-accent-mark" />
              {text.sample.chosen}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-md bg-primary px-3 py-1 font-medium text-primary-foreground">{text.sample.action}</span>
            <span className="rounded-md border border-line bg-raised px-3 py-1 font-medium text-ink">{text.sample.row}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
