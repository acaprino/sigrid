import { createContext, memo, useCallback, useContext, useEffect, useId, useRef } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { EmphasizedCheck } from '../internal/chrome-glyphs'
import { COLORS, COLOR_NAMES } from '../colors'
import { densityOf, type DensityDef } from '../density'
import { Icon } from '../icons'
import { FOCUS_RING, FOCUS_RING_SWATCH } from '../lib/focus'
import { cn } from '../lib/utils'
import { SWATCH_CHOSEN } from '../primitives/radio-group'
import { Select } from '../primitives/select'
import { Slider } from '../primitives/slider'
import { Switch } from '../primitives/switch'
import { Disclosure } from '../components/disclosure'
import { SettingRow } from '../components/setting-row'
import { FLUENT_BY_KIND, MOTION_EASES, MOTION_EASE_NAMES, MOTION_PACE, presetEase, useMotion, useMotionAllowed, useMotionState, type MotionEase } from '../internal/motion'
import { MOTION_CAUSES, MOTION_EFFECTS, MOTION_PRESETS, MOTION_PRESET_NAMES, MOTION_TIMES, MOVEMENTS, MOVEMENT_GROUPS, attentionDuration, causePlays, effectPlays, movementMs, movementPlays, movementsOf, withCause, withMovement, type MotionCause, type MotionEffect, type MotionPresetName, type MovementName, type MovementSpec } from '../internal/motion-registry'
import type { KeptMotion } from './motion-commands'
import { playInteractionSound } from '../internal/interaction-sound'
import type { InteractionSoundName } from '../internal/interaction-sound-bank'
import { ACTION_DISPLAY_MODES, type ActionDisplay, type ThemeDef } from '../theme-catalog'
import { TONE_PRESETS, presetTone, tonePresetOf, type ThemeScheme, type ThemeTone, type TonePreset } from '../theme-engine'
import { themeVariables, type ThemePick, toneHasEffect } from '../themes'
import { useWords, type Words } from '../words'

// The look settings of an app (owner, 2026-11-20): one base colour makes the palette, three combinations share it out,
// three tones set how lively it is. Every choice is a card with a preview of what it does; the app passes its own words.
// The icons are not a choice: Sigrid has one set, the same in every app (2026-11-23). The ready-made themes are the finer choice, for the app's «Advanced» fold.
// The density (compact, normal, large, or an app's own) is a choice of the same family: each card draws three rows to scale.

/** A choice's name and, below it, what it is for. */
export interface ChoiceText {
  readonly name: string
  readonly note: string
}

/**
 * The check at the corner of a card identifies the chosen option alongside its border.
 */
function Check({ className }: { className: string }) {
  return <EmphasizedCheck aria-hidden="true" className={className} />
}

/**
 * The border of an option that is a card or a pill: the accent with a 1px ring when chosen, the light divider
 * otherwise, one step darker under the pointer. The same in every choice of the look (and in `ColorMatch`).
 */
export function choiceBorder(chosen: boolean): string {
  return chosen ? 'border-accent-mark ring-1 ring-accent-mark' : 'border-line hover:border-input active:border-ink-mute active:bg-ink/4'
}

/**
 * The arrow keys move focus and choose, as in a radio group, and Home and End reach the first and the last option, as
 * in `RadioGroup`; Tab enters the group on the chosen option. For a group whose options are not all of one kind (cards,
 * a pill beside swatches), which the toolkit's `RadioGroup` cannot hold; a group of swatches alone is a `RadioGroup`
 * (`Swatches`, the theme colour of `ColorMatch`).
 */
export function radioArrows(e: KeyboardEvent<HTMLDivElement>): void {
  // Right-to-left the options run the other way, so the horizontal arrows swap; up and down keep their sense.
  const forward = getComputedStyle(e.currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
  const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'
  const step = e.key === forward || e.key === 'ArrowDown' ? 1 : e.key === back || e.key === 'ArrowUp' ? -1 : 0
  if (step === 0 && e.key !== 'Home' && e.key !== 'End') return
  const entries = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'))
  const here = entries.indexOf(document.activeElement as HTMLElement)
  const next = e.key === 'Home' ? entries[0] : e.key === 'End' ? entries[entries.length - 1] : entries[(here + step + entries.length) % entries.length]
  if (here < 0 || !next) return
  e.preventDefault()
  next.focus()
  // An arrow always lands on another option; Home or End on the one already chosen chooses nothing again.
  if (step !== 0 || next.getAttribute('aria-checked') !== 'true') next.click()
}

/** The same theme, scheme, own colours, tone, harmony, sidebar and ground draw the same thing. */
function samePick(a: ThemePick, b: ThemePick): boolean {
  return (
    a.theme === b.theme &&
    a.scheme === b.scheme &&
    a.harmony === b.harmony &&
    a.sidebar === b.sidebar &&
    a.ground === b.ground &&
    JSON.stringify([a.own ?? null, a.tone ?? null]) === JSON.stringify([b.own ?? null, b.tone ?? null])
  )
}

/**
 * A palette, not a miniature of the app (owner, 2026-11-20: «far vedere solo la palette e non tutto lo scheletro»): the
 * page, the sidebar, the selection, the accent and the filled button, in the scheme of the pick.
 */
export const PaletteStrip = memo(
  function PaletteStrip({ pick }: { pick: ThemePick }) {
    return (
      <span aria-hidden="true" data-slot="palette-strip" data-scheme={pick.scheme} style={themeVariables(pick) as CSSProperties} className="flex h-full">
        <span className="flex-1 bg-paper" />
        <span className="flex-1 bg-sidebar-paper" />
        <span className="flex-1 bg-selected" />
        <span className="flex-1 bg-primary" />
        <span className="flex-1 bg-spot" />
      </span>
    )
  },
  (a, b) => samePick(a.pick, b.pick),
)

/** What a tone changes, side by side: the selected row on the sidebar (which no tone moves), four data colours and the filled button. */
export const TonePreview = memo(
  function TonePreview({ pick }: { pick: ThemePick }) {
    return (
      <span aria-hidden="true" data-slot="tone-preview" data-scheme={pick.scheme} style={themeVariables(pick) as CSSProperties} className="flex h-full">
        <span className="flex w-2/5 flex-col justify-center gap-2 bg-sidebar-paper px-2">
          <span className="h-2.5 rounded-sm bg-sidebar-selected" />
          <span className="h-1 w-3/4 rounded-full bg-sidebar-mute" />
        </span>
        <span className="flex flex-1 items-center gap-2 bg-paper px-2">
          <span className="size-2 shrink-0 rounded-full bg-mark-1" />
          <span className="size-2 shrink-0 rounded-full bg-mark-5" />
          <span className="size-2 shrink-0 rounded-full bg-mark-11" />
          <span className="ms-auto h-3 w-6 shrink-0 rounded-sm bg-primary" />
        </span>
      </span>
    )
  },
  (a, b) => samePick(a.pick, b.pick),
)

/** The frame of a small preview inside an option: what choosing it looks like. */
export function ChoicePreview({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <span aria-hidden="true" data-preview={kind} className="mb-2 block h-14 w-full overflow-hidden rounded-md border border-line bg-paper">
      {children}
    </span>
  )
}

/**
 * A choice with its label and, right below it, what it is for; the options follow. The label names the group for
 * assistive technology (`aria-labelledby` on the options). Level 3 is a choice of the section, level 4 a part of one.
 */
export function ChoiceGroup({ id, label, hint, level = 3, children }: { id?: string; label: string; hint?: string; level?: 3 | 4; children: ReactNode }) {
  const Heading = level === 3 ? 'h3' : 'h4'
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <Heading id={id} className={level === 3 ? 'text-sm font-semibold' : 'text-sm font-medium text-ink-soft'}>
          {label}
        </Heading>
        {hint ? <p className="max-w-prose text-xs text-ink-mute">{hint}</p> : null}
      </div>
      {children}
    </div>
  )
}

const ChoiceHighlightId = createContext<string | null>(null)

/** The options of a choice as cards side by side: one column in narrow panels, two from 320px of container width, three (or two) from 448px. */
export function ChoiceCards({ labelledBy, columns = 3, children, required, invalid, describedBy }: {
  labelledBy: string
  columns?: 2 | 3
  children: ReactNode
  required?: boolean | undefined
  invalid?: boolean | undefined
  describedBy?: string | undefined
}) {
  const id = useId()
  return (
    <div className="w-full min-w-0 @container">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-required={required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onKeyDown={radioArrows}
        className={cn('isolate grid grid-cols-1 gap-2 @xs:grid-cols-2', columns === 3 && '@md:grid-cols-3')}
      >
        <ChoiceHighlightId.Provider value={id}>{children}</ChoiceHighlightId.Provider>
      </div>
    </div>
  )
}

/** An option: a small preview of what it does, its name and note, and the mark when chosen. */
export function ChoiceCard({ choice, name, note, onChoose, preview, detail, tabStop = choice, disabled }: {
  choice: boolean
  name: string
  note: string
  onChoose: () => void
  preview?: ReactNode
  /** A fact of the option at the end of its row, before the mark (a price or a size). */
  detail?: ReactNode
  /** Let the first option receive keyboard focus when the group has no selection yet. */
  tabStop?: boolean
  disabled?: boolean
}) {
  const group = useContext(ChoiceHighlightId)
  const motion = useMotion()
  return (
    <button
      type="button"
      data-slot="choice-card"
      role="radio"
      aria-checked={choice}
      disabled={disabled}
      tabIndex={tabStop ? 0 : -1}
      onClick={onChoose}
      className={cn('relative flex min-w-0 flex-col rounded-lg border bg-raised px-3 py-2 text-start pointer-coarse:min-h-11', FOCUS_RING, choiceBorder(choice && !(motion && group)))}
    >
      {choice && motion && group ? <motion.Highlight id={group} className="pointer-events-none absolute -inset-px z-10 rounded-[inherit] border border-accent-mark ring-1 ring-accent-mark" /> : null}
      {preview}
      <span className="flex w-full items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-sm font-medium">{name}</span>
          <span className="block text-xs text-ink-mute">{note}</span>
        </span>
        <span className="flex shrink-0 items-start gap-2">
          {detail === undefined || detail === null ? null : <span data-slot="choice-card-detail" className="text-sm font-semibold tabular-nums">{detail}</span>}
          {/* The mark keeps its room, so a detail does not move when the option is chosen. */}
          <span className="mt-0.5 inline-flex size-4">{choice ? <Check className="size-4" /> : null}</span>
        </span>
      </span>
    </button>
  )
}

/** A colour to pick freely: the system's colour picker with its label beside it. */
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const id = useId()
  return (
    <div className="flex items-center gap-3">
      <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className={cn('size-(--control-md) shrink-0 rounded-lg border border-input bg-raised p-1 pointer-coarse:size-11', FOCUS_RING)} />
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
    </div>
  )
}

export interface BaseColorText {
  readonly label: string
  readonly hint: string
  /** The first option: no palette, the theme's own colours. */
  readonly theme: string
  readonly picker: string
}

/**
 * The base colour: the theme's own colours (`null`), one of the ready colours, or any `#rrggbb` seed colour.
 * `seed` is the fallback hex shown in the colour input while the theme's own colour is active.
 */
export function BaseColorChoice({ color, seed, onColor, text }: { color: string | null; seed: string; onColor: (color: string | null) => void; text: BaseColorText }) {
  const id = useId()
  const colorNames: Readonly<Record<string, string | undefined>> = useWords().colors.names
  const inPresets = color !== null && (COLORS as readonly string[]).includes(color)
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={radioArrows} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={!color}
          tabIndex={!inPresets ? 0 : -1}
          onClick={() => onColor(null)}
          className={cn('flex h-(--control-xs) items-center rounded-md border bg-raised px-3 text-xs pointer-coarse:min-h-11', FOCUS_RING, choiceBorder(!color))}
        >
          {text.theme}
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={colorNames[c] ?? COLOR_NAMES[c]}
            title={colorNames[c] ?? COLOR_NAMES[c]}
            tabIndex={color === c ? 0 : -1}
            onClick={() => onColor(c)}
            data-color-sample=""
            style={{ background: c }}
            // A swatch among other kinds of choice: the selection ring of every swatch, and the focus outside it.
            className={cn('size-(--control-xs) rounded-full border pointer-coarse:size-11', FOCUS_RING_SWATCH, color === c ? cn('border-ink', SWATCH_CHOSEN) : 'border-line')}
          />
        ))}
      </div>
      <ColorField label={text.picker} value={color ?? seed} onChange={onColor} />
    </ChoiceGroup>
  )
}

export interface TonePresetText {
  readonly label: string
  readonly hint: string
  readonly presets: Readonly<Record<TonePreset, ChoiceText>>
  /**
   * Said in place of the three cards when the tone changes nothing: the colours in use have no hue (a gray theme), so
   * the cards would be three copies of one preview. Absent: the cards are shown all the same.
   */
  readonly noEffect?: string | undefined
}

/** The tone, among three: each card shows that tone on the colours in use. */
export function TonePresetChoice({ theme, scheme, tone, onTone, text }: { theme: ThemeDef; scheme: ThemeScheme; tone: ThemeTone | null; onTone: (tone: ThemeTone | null) => void; text: TonePresetText }) {
  const id = useId()
  const chosen = tonePresetOf(tone)
  // A choice that changes nothing is not offered: three identical previews would say the control is broken.
  if (text.noEffect !== undefined && !toneHasEffect({ theme, scheme })) {
    return <ChoiceGroup id={id} label={text.label} hint={text.noEffect}>{null}</ChoiceGroup>
  }
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <ChoiceCards labelledBy={id}>
        {TONE_PRESETS.map((k) => (
          <ChoiceCard
            key={k}
            choice={chosen === k}
            name={text.presets[k].name}
            note={text.presets[k].note}
            onChoose={() => onTone(presetTone(k))}
            preview={
              <ChoicePreview kind={`tone-${k}`}>
                <TonePreview pick={{ theme, scheme, tone: presetTone(k) }} />
              </ChoicePreview>
            }
          />
        ))}
      </ChoiceCards>
    </ChoiceGroup>
  )
}

export interface ThemeCatalogText {
  readonly label: string
  readonly hint: string
  /** Below each theme's name, by id: what it is for. */
  readonly notes: Readonly<Record<string, string>>
}

/**
 * The app's ready-made themes, one card each with the theme's palette in the scheme shown. `chosen` is the id of the
 * theme on the page, or null when a palette from a base colour replaces it (then none is chosen).
 */
export function ThemeCatalogChoice({ themes, chosen, scheme, tone, onTheme, text }: { themes: readonly ThemeDef[]; chosen: string | null; scheme: ThemeScheme; tone: ThemeTone | null; onTheme: (id: string) => void; text: ThemeCatalogText }) {
  const id = useId()
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <div className="@container">
      <div role="radiogroup" aria-labelledby={id} onKeyDown={radioArrows} className="grid grid-cols-2 gap-3 @md:grid-cols-3 @2xl:grid-cols-5">
        {themes.map((t) => {
          const on = chosen === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (chosen === null && t === themes[0]) ? 0 : -1}
              onClick={() => onTheme(t.id)}
              className={cn('group flex flex-col overflow-hidden rounded-lg border bg-raised text-start', FOCUS_RING, choiceBorder(on))}
            >
              <span className="block h-16 w-full overflow-hidden border-b border-line">
                <PaletteStrip pick={{ theme: t, scheme, tone }} />
              </span>
              <span className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{t.label}</span>
                  <span className="block text-xs text-ink-mute">{text.notes[t.id] ?? ''}</span>
                </span>
                {on ? <Check className="size-4 shrink-0" /> : null}
              </span>
            </button>
          )
        })}
      </div>
      </div>
    </ChoiceGroup>
  )
}

export interface DensityText {
  readonly label: string
  readonly hint: string
  /** Each density's name and note, by id. A density without words here shows its own label. */
  readonly densities: Readonly<Record<string, ChoiceText>>
}

/** Three rows of a list at a density, at a quarter of their size: the height of a row and the room between two. */
function DensityPreview({ density }: { density: DensityDef }) {
  const d = densityOf(density)
  return (
    <span
      data-slot="density-preview"
      className="flex h-full flex-col justify-center gap-(--preview-gap) px-3"
      style={{ '--preview-gap': `${d.row.pad / 4}px`, '--preview-height': `${d.row.height / 4}px` } as CSSProperties}
    >
      {['w-10', 'w-14', 'w-8'].map((width) => (
        <span key={width} className="flex h-(--preview-height) shrink-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full border border-input" />
          <span className={cn('h-1 rounded-full bg-input', width)} />
        </span>
      ))}
    </span>
  )
}

/**
 * The density, among the ones the app offers (the toolkit's presets, `DENSITIES`, or its own definitions): each card
 * draws three rows to scale. `chosen` is the id on the page; the app applies the one picked (`applyDensity`).
 */
export function DensityChoice<D extends DensityDef>({ densities, chosen, onDensity, text }: { densities: readonly D[]; chosen: string; onDensity: (density: D) => void; text: DensityText }) {
  const id = useId()
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <ChoiceCards labelledBy={id}>
        {densities.map((d) => (
          <ChoiceCard
            key={d.id}
            choice={chosen === d.id}
            name={text.densities[d.id]?.name ?? d.label}
            note={text.densities[d.id]?.note ?? ''}
            onChoose={() => onDensity(d)}
            preview={
              <ChoicePreview kind={`density-${d.id}`}>
                <DensityPreview density={d} />
              </ChoicePreview>
            }
          />
        ))}
      </ChoiceCards>
    </ChoiceGroup>
  )
}

export interface SoundChoiceText {
  readonly label: string
  readonly hint: string
}

/**
 * Opt-in toggle for interaction sounds (`<InteractionSound enabled={...} />`), laid out as a `SettingRow`
 * with a `Switch`. Turning sound on previews its assigned sound when `preview` is enabled (the default).
 */
export function SoundChoice({
  enabled,
  onEnabled,
  text,
  preview = true,
  volume,
  previewSound = 'toggle',
  respectReducedMotion,
}: {
  enabled: boolean
  onEnabled: (enabled: boolean) => void
  text: SoundChoiceText
  /** Plays a soft preview tick when turned on (default `true`). */
  preview?: boolean | undefined
  /** Preview volume from 0 to 1. Absent: `DEFAULT_SOUND_VOLUME`. */
  volume?: number | undefined
  /** Sound to preview on enable. Defaults to `toggle`; null keeps the switch silent. */
  previewSound?: InteractionSoundName | null | undefined
  /** Silences the preview when the system asks for reduced motion. Default `true`. */
  respectReducedMotion?: boolean | undefined
}) {
  return (
    <SettingRow
      label={text.label}
      description={text.hint}
      control={
        <Switch
          feedback={false}
          checked={enabled}
          aria-label={text.label}
          onCheckedChange={(next) => {
            onEnabled(next)
            if (next && preview && previewSound !== null) {
              playInteractionSound(previewSound, { volume, respectReducedMotion })
            }
          }}
        />
      }
    />
  )
}

/**
 * The words of `MotionChoice`, in the app's language: the toolkit's words (`Words['motionChoice']`), which a language
 * pack of `WordsProvider` gives for every app.
 */
export type MotionChoiceText = Words['motionChoice']

/** The speeds a movement is offered at, as multiples of its own time: half the time, its own, one and a half, twice. */
export const MOTION_SPEED_STEPS = ['0.5', '1', '1.5', '2'] as const

/** One of the speeds a movement is offered at. */
export type MotionSpeedStep = (typeof MOTION_SPEED_STEPS)[number]

type CubicCurve = readonly [number, number, number, number]

/** Base duration of the curve preview glide (2× `MOTION_TIMES.peak` so acceleration reads clearly). */
const CURVE_PREVIEW_BASE_MS = MOTION_TIMES.peak * 2

/** Equal time instants sampled along the glide rail so acceleration is legible even at rest. */
const CURVE_SAMPLE_TS = [0.2, 0.4, 0.6, 0.8] as const

const STAGE_PLOT_MIN = 8
const STAGE_PLOT_SPAN = 48
const STAGE_PLOT_MAX = STAGE_PLOT_MIN + STAGE_PLOT_SPAN

const TILE_PLOT_X0 = 3
const TILE_PLOT_W = 22
const TILE_PLOT_Y0 = 3
const TILE_PLOT_H = 18

const CURVE_SHORT_LABELS: Readonly<Record<MotionEase, string | null>> = {
  fluent: null,
  'ease-in-out': 'In-out',
  ease: 'Ease',
  'ease-out': 'Out',
  'ease-in': 'In',
}

function curvePointsOf(ease: MotionEase): CubicCurve {
  return ease === 'fluent' ? FLUENT_BY_KIND.enter : MOTION_EASES[ease]
}

function formatCurvePoints([x1, y1, x2, y2]: CubicCurve): string {
  return `${x1}, ${y1}, ${x2}, ${y2}`
}

function curveSvgPath([x1, y1, x2, y2]: CubicCurve, x0: number, y0: number, width: number, height: number): string {
  const bottom = y0 + height
  const right = x0 + width
  const p1x = (x0 + x1 * width).toFixed(2)
  const p1y = (bottom - y1 * height).toFixed(2)
  const p2x = (x0 + x2 * width).toFixed(2)
  const p2y = (bottom - y2 * height).toFixed(2)
  return `M ${x0} ${bottom} C ${p1x} ${p1y}, ${p2x} ${p2y}, ${right} ${y0}`
}

/** Evaluates a CSS cubic-Bézier curve y(t) with endpoints (0, 0) and (1, 1). */
function cubicBezierY([x1, y1, x2, y2]: CubicCurve, t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const sample = (u: number, a: number, b: number) => ((3 * (1 - u) * a + 3 * u * b) * (1 - u) + u * u) * u
  let lo = 0
  let hi = 1
  let u = t
  for (let i = 0; i < 8; i += 1) {
    const x = sample(u, x1, x2) - t
    if (Math.abs(x) < 1e-5) break
    if (x < 0) lo = u
    else hi = u
    const dx = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2)
    const next = Math.abs(dx) > 1e-6 ? u - x / dx : (lo + hi) / 2
    u = next > lo && next < hi ? next : (lo + hi) / 2
  }
  return sample(u, y1, y2)
}

export interface EaseCurveChoiceProps {
  /** Active easing curve (`MotionEase`). */
  value: MotionEase
  /** Called when the person selects a curve. */
  onValueChange: (ease: MotionEase) => void
  /** Pace multiplier applied to the live preview duration (default `1`). */
  pace?: number | undefined
  /** Whether the live preview animates after a gesture. Follows `MotionProvider` and reduced motion when omitted. */
  animated?: boolean | undefined
  /** Optional heading shown above the selector and linked to the radio group. */
  label?: string | undefined
  /** External heading id when the caller renders its own label. */
  labelledBy?: string | undefined
  /** Localized names for each curve. Defaults to `useWords().motionChoice.ease.options`. */
  options?: Readonly<Record<MotionEase, string>> | undefined
  /** Accessible label for the interactive replay stage. Defaults to the active curve name and control points. */
  replayLabel?: string | undefined
  /** Default curve linked to the active motion preset; shows preset origin or Custom + Reset when overridden. */
  defaultValue?: MotionEase | undefined
  /** Display name of the preset supplying `defaultValue` (e.g. `Rich`, `Calm`, `Minimal`). */
  defaultSource?: string | undefined
  className?: string | undefined
}

/**
 * Visual cubic-Bézier selector for `MotionEase`: displays the active curve's mathematical graph with tangent handles
 * alongside a synchronized glide track with velocity-sample markers, plus five curve cards below. Selecting a curve or
 * clicking the stage plays a single interruptible preview at the active pace and stays still when motion is disabled
 * or reduced motion is preferred.
 */
export function EaseCurveChoice({
  value,
  onValueChange,
  pace = 1,
  animated,
  label,
  labelledBy,
  options: ownOptions,
  replayLabel,
  defaultValue,
  defaultSource,
  className,
}: EaseCurveChoiceProps) {
  const autoLabelId = useId()
  const words = useWords().motionChoice.ease
  const options = ownOptions ?? words.options
  const { allowed, motion } = useMotionState(animated)
  const groupLabelId = labelledBy ?? (label ? autoLabelId : undefined)

  const trackRef = useRef<HTMLSpanElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const puckRef = useRef<HTMLSpanElement>(null)
  const dotRef = useRef<SVGCircleElement>(null)
  const haloRef = useRef<SVGCircleElement>(null)
  const guideVRef = useRef<SVGLineElement>(null)
  const guideHRef = useRef<SVGLineElement>(null)
  const stopRef = useRef<(() => void) | null>(null)
  const prevValueRef = useRef<MotionEase>(value)
  const selfChangedRef = useRef(false)

  const settleVisuals = useCallback(() => {
    if (dotRef.current) {
      dotRef.current.setAttribute('cx', String(STAGE_PLOT_MAX))
      dotRef.current.setAttribute('cy', String(STAGE_PLOT_MIN))
    }
    if (haloRef.current) {
      haloRef.current.setAttribute('cx', String(STAGE_PLOT_MAX))
      haloRef.current.setAttribute('cy', String(STAGE_PLOT_MIN))
      haloRef.current.setAttribute('opacity', '0')
    }
    if (guideVRef.current) guideVRef.current.setAttribute('opacity', '0')
    if (guideHRef.current) guideHRef.current.setAttribute('opacity', '0')
    if (puckRef.current) puckRef.current.style.transform = ''
    if (fillRef.current) fillRef.current.style.transform = ''
  }, [])

  const stopPreview = useCallback(() => {
    stopRef.current?.()
    stopRef.current = null
    settleVisuals()
  }, [settleVisuals])

  useEffect(() => stopPreview, [stopPreview])
  useEffect(() => {
    if (!allowed) stopPreview()
  }, [allowed, stopPreview])

  const previewMs = Math.max(MOTION_TIMES.fast, Math.round(CURVE_PREVIEW_BASE_MS * Math.max(0.25, pace)))

  const playPreview = useCallback(
    (ease: MotionEase) => {
      stopPreview()
      if (!allowed || !motion) return
      const curve = curvePointsOf(ease)
      const track = trackRef.current
      const travel = track ? track.clientWidth : 0
      const dir = track && typeof getComputedStyle === 'function' && getComputedStyle(track).direction === 'rtl' ? -1 : 1
      const duration = previewMs

      const paint = (t: number) => {
        const y = cubicBezierY(curve, t)
        const gx = STAGE_PLOT_MIN + t * STAGE_PLOT_SPAN
        const gy = STAGE_PLOT_MAX - y * STAGE_PLOT_SPAN
        const gxStr = gx.toFixed(2)
        const gyStr = gy.toFixed(2)
        if (dotRef.current) {
          dotRef.current.setAttribute('cx', gxStr)
          dotRef.current.setAttribute('cy', gyStr)
        }
        if (haloRef.current) {
          haloRef.current.setAttribute('cx', gxStr)
          haloRef.current.setAttribute('cy', gyStr)
          haloRef.current.setAttribute('opacity', '0.22')
        }
        if (guideVRef.current) {
          guideVRef.current.setAttribute('x1', gxStr)
          guideVRef.current.setAttribute('x2', gxStr)
          guideVRef.current.setAttribute('y1', String(STAGE_PLOT_MAX))
          guideVRef.current.setAttribute('y2', gyStr)
          guideVRef.current.setAttribute('opacity', '0.35')
        }
        if (guideHRef.current) {
          guideHRef.current.setAttribute('x1', String(STAGE_PLOT_MIN))
          guideHRef.current.setAttribute('x2', gxStr)
          guideHRef.current.setAttribute('y1', gyStr)
          guideHRef.current.setAttribute('y2', gyStr)
          guideHRef.current.setAttribute('opacity', '0.35')
        }
        if (puckRef.current) {
          puckRef.current.style.transform = `translate3d(${(dir * (y - 1) * travel).toFixed(2)}px, 0, 0)`
        }
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${y.toFixed(4)})`
        }
      }

      paint(0)
      // Time runs linearly: `paint` applies the curve itself, so the preview never eases twice.
      stopRef.current = motion.tween(0, 1, duration, 'linear', paint, () => {
        stopRef.current = null
        settleVisuals()
      })
    },
    [allowed, motion, previewMs, settleVisuals, stopPreview],
  )

  // When an external control (such as a motion preset button) changes the curve, preview the new curve once.
  useEffect(() => {
    if (prevValueRef.current === value) return
    prevValueRef.current = value
    if (selfChangedRef.current) {
      selfChangedRef.current = false
      return
    }
    playPreview(value)
  }, [playPreview, value])

  const activeCurve = curvePointsOf(value)
  const [x1, y1, x2, y2] = activeCurve
  const p1x = STAGE_PLOT_MIN + x1 * STAGE_PLOT_SPAN
  const p1y = STAGE_PLOT_MAX - y1 * STAGE_PLOT_SPAN
  const p2x = STAGE_PLOT_MIN + x2 * STAGE_PLOT_SPAN
  const p2y = STAGE_PLOT_MAX - y2 * STAGE_PLOT_SPAN
  const coords = formatCurvePoints(activeCurve)
  const activeName = options[value]
  const sampleYs = CURVE_SAMPLE_TS.map((t) => cubicBezierY(activeCurve, t))
  const isCustom = defaultValue !== undefined && value !== defaultValue
  const sourceCaption = defaultSource
    ? (words.fromPreset ? words.fromPreset(defaultSource) : `From ${defaultSource}`)
    : undefined

  return (
    <div data-slot="ease-curve-choice" className={cn('flex min-w-0 flex-col gap-2', className)}>
      {label || defaultValue !== undefined ? (
        <div className="flex min-w-0 items-center justify-between gap-2">
          {label ? (
            <span id={autoLabelId} className="truncate text-xs font-medium text-ink-soft">
              {label}
            </span>
          ) : (
            <span />
          )}
          {defaultValue !== undefined ? (
            isCustom ? (
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-2xs font-medium text-accent">{words.custom ?? 'Custom'}</span>
                <button
                  type="button"
                  onClick={() => {
                    selfChangedRef.current = true
                    onValueChange(defaultValue)
                    playPreview(defaultValue)
                  }}
                  className={cn(
                    'touch-area cursor-pointer rounded-sm text-2xs text-ink-mute underline decoration-line underline-offset-2 hover:text-ink [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)',
                    FOCUS_RING,
                  )}
                >
                  {words.reset ?? 'Reset'}
                </button>
              </span>
            ) : sourceCaption ? (
              <span className="shrink-0 text-2xs text-ink-mute">{sourceCaption}</span>
            ) : null
          ) : null}
        </div>
      ) : null}

      <div className="@container overflow-hidden rounded-lg border border-line bg-raised">
        <button
          type="button"
          data-slot="ease-curve-stage"
          aria-label={replayLabel ?? (words.replay ? words.replay(activeName, coords) : `Replay ${activeName} (${coords})`)}
          aria-disabled={!allowed || undefined}
          onClick={() => playPreview(value)}
          className={cn(
            'group flex w-full min-w-0 flex-col gap-3 p-3 text-start [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)',
            allowed ? 'cursor-pointer hover:bg-ink/2 active:bg-ink/4' : 'cursor-default',
            FOCUS_RING,
          )}
        >
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-xs font-medium text-ink">
                {value === 'fluent' ? (options.fluent.split(/\s+/)[0] || 'Fluent') : activeName}
              </span>
              <span className="truncate font-mono text-2xs text-ink-mute tabular-nums">{coords}</span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-ink/6 text-ink-soft [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)',
                allowed ? 'group-hover:bg-selected group-hover:text-ink' : 'opacity-45',
              )}
            >
              <Icon name="play" className="size-3" />
            </span>
          </span>

          <span className="flex min-w-0 items-center gap-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="size-14 shrink-0 overflow-visible"
            >
              <rect
                x={STAGE_PLOT_MIN}
                y={STAGE_PLOT_MIN}
                width={STAGE_PLOT_SPAN}
                height={STAGE_PLOT_SPAN}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.75"
                className="text-line"
              />
              <line
                x1={STAGE_PLOT_MIN}
                y1={STAGE_PLOT_MAX}
                x2={STAGE_PLOT_MAX}
                y2={STAGE_PLOT_MIN}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 2.5"
                className="text-ink-mute"
                opacity="0.3"
              />
              {value === 'fluent' ? (
                <path
                  d={curveSvgPath(FLUENT_BY_KIND.leave, STAGE_PLOT_MIN, STAGE_PLOT_MIN, STAGE_PLOT_SPAN, STAGE_PLOT_SPAN)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeDasharray="2.5 2"
                  strokeLinecap="round"
                  className="text-ink-mute"
                  opacity="0.35"
                />
              ) : null}
              <line
                x1={STAGE_PLOT_MIN}
                y1={STAGE_PLOT_MAX}
                x2={p1x}
                y2={p1y}
                stroke="currentColor"
                strokeWidth="1"
                className="text-accent-mark"
                opacity="0.3"
              />
              <line
                x1={STAGE_PLOT_MAX}
                y1={STAGE_PLOT_MIN}
                x2={p2x}
                y2={p2y}
                stroke="currentColor"
                strokeWidth="1"
                className="text-accent-mark"
                opacity="0.3"
              />
              <line
                ref={guideVRef}
                x1={STAGE_PLOT_MAX}
                y1={STAGE_PLOT_MAX}
                x2={STAGE_PLOT_MAX}
                y2={STAGE_PLOT_MIN}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="1.5 1.5"
                className="text-accent-mark"
                opacity="0"
              />
              <line
                ref={guideHRef}
                x1={STAGE_PLOT_MIN}
                y1={STAGE_PLOT_MIN}
                x2={STAGE_PLOT_MAX}
                y2={STAGE_PLOT_MIN}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="1.5 1.5"
                className="text-accent-mark"
                opacity="0"
              />
              <path
                d={curveSvgPath(activeCurve, STAGE_PLOT_MIN, STAGE_PLOT_MIN, STAGE_PLOT_SPAN, STAGE_PLOT_SPAN)}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="text-accent-mark"
              />
              <circle cx={p1x} cy={p1y} r="2" stroke="currentColor" strokeWidth="1.25" className="fill-raised text-accent-mark" />
              <circle cx={p2x} cy={p2y} r="2" stroke="currentColor" strokeWidth="1.25" className="fill-raised text-accent-mark" />
              <circle cx={STAGE_PLOT_MIN} cy={STAGE_PLOT_MAX} r="1.75" fill="currentColor" className="text-ink-mute" opacity="0.55" />
              <circle ref={haloRef} cx={STAGE_PLOT_MAX} cy={STAGE_PLOT_MIN} r="6" fill="currentColor" className="text-accent-mark" opacity="0" />
              <circle
                ref={dotRef}
                cx={STAGE_PLOT_MAX}
                cy={STAGE_PLOT_MIN}
                r="3"
                fill="currentColor"
                strokeWidth="1.5"
                className="stroke-raised text-accent-mark"
              />
            </svg>

            <span className="relative flex h-6 min-w-0 flex-1 items-center">
              <span ref={trackRef} className="relative mx-2 flex h-full flex-1 items-center">
                <span className="h-1 w-full overflow-hidden rounded-full bg-line">
                  <span ref={fillRef} className="block h-full w-full origin-left rounded-full bg-accent-mark/30 rtl:origin-right" />
                </span>
                {CURVE_SAMPLE_TS.map((sampleT, index) => (
                  <span
                    key={sampleT}
                    style={{ insetInlineStart: `${(sampleYs[index]! * 100).toFixed(2)}%` }}
                    className="pointer-events-none absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-soft/40 rtl:translate-x-1/2"
                  />
                ))}
                <span
                  ref={puckRef}
                  className="pointer-events-none absolute start-full top-1 z-10 -ms-2 size-4 rounded-full border-2 border-raised bg-accent-mark"
                />
              </span>
            </span>
          </span>
        </button>

        <div
          role="radiogroup"
          aria-labelledby={groupLabelId}
          aria-label={groupLabelId ? undefined : words.label}
          onKeyDown={radioArrows}
          className="grid grid-cols-3 @[22rem]:grid-cols-5 gap-1 border-t border-(--line-subtle) bg-paper/60 p-2"
        >
          {MOTION_EASE_NAMES.map((ease) => {
            const selected = value === ease
            const pts = curvePointsOf(ease)
            const shortLabel =
              ease === 'fluent'
                ? options.fluent.split(/\s+/)[0] || 'Fluent'
                : options[ease] === ease
                  ? (CURVE_SHORT_LABELS[ease] ?? options[ease])
                  : options[ease]
            return (
              <button
                key={ease}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={options[ease]}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  if (ease !== value) {
                    selfChangedRef.current = true
                    onValueChange(ease)
                  }
                  playPreview(ease)
                }}
                className={cn(
                  'group flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border px-1 py-2 text-center [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)',
                  selected
                    ? 'border-accent-mark bg-selected'
                    : 'border-transparent hover:bg-raised/80 active:bg-ink/4',
                  FOCUS_RING,
                )}
              >
                <svg aria-hidden="true" viewBox="0 0 28 24" className="h-5 w-6 shrink-0">
                  <line
                    x1={TILE_PLOT_X0}
                    y1={TILE_PLOT_Y0 + TILE_PLOT_H}
                    x2={TILE_PLOT_X0 + TILE_PLOT_W}
                    y2={TILE_PLOT_Y0}
                    stroke="currentColor"
                    strokeWidth="0.75"
                    strokeDasharray="1.5 2"
                    className="text-ink-mute"
                    opacity="0.3"
                  />
                  <path
                    d={curveSvgPath(pts, TILE_PLOT_X0, TILE_PLOT_Y0, TILE_PLOT_W, TILE_PLOT_H)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    className={selected ? 'text-accent-mark' : 'text-ink-soft group-hover:text-ink [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)'}
                  />
                </svg>
                <span
                  aria-hidden="true"
                  className={cn(
                    'max-w-full truncate text-2xs font-medium leading-none',
                    selected ? 'text-ink' : 'text-ink-soft',
                  )}
                >
                  {shortLabel}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** The times of a preset as three bars to scale: how long a short, a middle and a long movement take. Still, never moving. */
function MotionPreview({ preset }: { preset: MotionPresetName }) {
  const { times } = MOTION_PRESETS[preset]
  const widest = MOTION_TIMES.peak
  return (
    <span data-slot="motion-preview" className="flex h-full flex-col justify-center gap-2 px-3">
      {[times.fast, times.normal, times.peak].map((ms, index) => (
        <span key={index} className="h-1 rounded-full bg-input" style={{ width: `${Math.round((ms / widest) * 100)}%` }} />
      ))}
    </span>
  )
}

/**
 * How the interface moves, among what the app offers: whether it moves at all, a preset (each card draws its three times
 * to scale), the behaviours switched one by one (the bounce, the stagger, the follow-through, the wide refusal), the
 * movement the person did not start held by its cause (what moves by itself, what follows the pointer, what signals
 * from elsewhere: `MOTION_CAUSES`), the curve and the pace and, in a fold of its own, each movement of the registry (`MOVEMENTS`) turned on or off and
 * at its own speed. Choosing a preset puts the behaviours back to what it says. `value` is what the person chose (`KeptMotion`, from `useKeptMotion`) and `onChange` receives the part that
 * changed; the app keeps it and puts it on the page. While the system asks for reduced motion the choices keep what the
 * person set and a line under the switch says that nothing moves. The words are the toolkit's (`WordsProvider`,
 * `motionChoice`), or the app's own for this one place (`text`).
 */
export function MotionChoice({ value, onChange, text: ownText, movements }: {
  value: KeptMotion
  onChange: (next: Partial<KeptMotion>) => void
  /** The words of this choice, for this one place. Absent: the toolkit's words (`WordsProvider`, `motionChoice`). */
  text?: MotionChoiceText | undefined
  /** Show only these individual movements beside the main switch. Omit for the full registry. */
  movements?: readonly MovementName[] | undefined
}) {
  const id = useId()
  const toolkit = useWords().motionChoice
  const text = ownText ?? toolkit
  const allowed = useMotionAllowed(value.enabled)
  const { settings } = value
  const quiet = MOTION_PRESETS[settings.preset].onlyEssential
  const setPreset = (preset: MotionPresetName) => onChange({ enabled: true, settings: { ...settings, preset, effects: {} }, ease: presetEase(preset) })
  const setEffect = (effect: MotionEffect, on: boolean) => onChange({ settings: { ...settings, effects: { ...settings.effects, [effect]: on } } })
  const setSpeed = (name: MovementName, step: string) => {
    const speed = { ...settings.speed }
    if (step === '1') delete speed[name]
    else speed[name] = Number(step)
    onChange({ settings: { ...settings, speed } })
  }
  const speedOf = (name: MovementName): MotionSpeedStep => MOTION_SPEED_STEPS.find((step) => Number(step) === settings.speed[name]) ?? '1'
  const setMovement = (name: MovementName, on: boolean) => onChange({ settings: withMovement(name, on, settings) })
  const setCause = (cause: MotionCause, on: boolean) => onChange({ settings: withCause(cause, on, settings) })
  const causes = text.causes ?? toolkit.causes
  const movementGroups = MOVEMENT_GROUPS.map((group) => ({
    group,
    names: movementsOf(group).filter((name) => movements?.includes(name) ?? true),
  })).filter(({ names }) => names.length > 0)
  const individual = (
    <div className="flex min-w-0 flex-col gap-4">
      {movementGroups.map(({ group, names }) => (
        <ChoiceGroup key={group} level={4} label={text.advanced.groups[group]}>
          <div className="flex min-w-0 flex-col">
            {names.map((name) => {
              const spec: MovementSpec = MOVEMENTS[name]
              const label = text.advanced.movements?.[name] ?? toolkit.advanced.movements?.[name] ?? spec.label
              const keyboard = spec.frequency === 'keyboard' ? text.advanced.keyboard : undefined
              const ms = allowed ? Math.round(movementMs(name, settings) * value.pace) : 0
              const formatDuration = text.advanced.duration
              // What has no end has no time to show: only whether it is still.
              const duration = name === 'attention' && ms > 0 && formatDuration
                ? (['sheen', 'laser'] as const).map((form) => `${form} ${formatDuration(Math.round(attentionDuration(form, settings) * value.pace))}`).join(' · ')
                : spec.endless && ms > 0 ? undefined : formatDuration?.(ms)
              const description = [duration, keyboard].filter(Boolean).join(' · ')
              const playing = movementPlays(name, settings)
              return (
                <SettingRow
                  key={name}
                  label={label}
                  description={description}
                  control={
                    <span className="flex max-w-full min-w-0 items-center gap-2">
                      <Select aria-label={text.advanced.speed.label(label)} value={speedOf(name)} disabled={!playing} onValueChange={(step) => setSpeed(name, step)} options={MOTION_SPEED_STEPS.map((step) => ({ value: step, label: text.advanced.speed.options[step] }))} />
                      <Switch checked={playing} disabled={quiet && spec.essential !== true} aria-label={label} onCheckedChange={(on) => setMovement(name, on)} />
                    </span>
                  }
                />
              )
            })}
          </div>
        </ChoiceGroup>
      ))}
      {quiet && movementGroups.some(({ names }) => names.some((name) => (MOVEMENTS[name] as MovementSpec).essential !== true)) ? (
        <p className="max-w-prose text-xs text-ink-mute">{text.advanced.quiet}</p>
      ) : null}
    </div>
  )
  const sharedControls = (
    <div className="flex min-w-0 flex-col gap-3">
      <ChoiceCards labelledBy={id}>
        {MOTION_PRESET_NAMES.map((name) => (
          <ChoiceCard
            key={name}
            choice={settings.preset === name}
            name={text.presets[name].name}
            note={text.presets[name].note}
            onChoose={() => setPreset(name)}
            preview={
              <ChoicePreview kind={`motion-${name}`}>
                <MotionPreview preset={name} />
              </ChoicePreview>
            }
          />
        ))}
      </ChoiceCards>
      <ChoiceGroup level={4} label={text.effects.label}>
        <div className="flex flex-col">
          {MOTION_EFFECTS.map((effect) => (
            <SettingRow
              key={effect}
              label={text.effects.items[effect].name}
              description={text.effects.items[effect].note}
              control={<Switch checked={!quiet && effectPlays(effect, settings)} disabled={quiet} aria-label={text.effects.items[effect].name} onCheckedChange={(on) => setEffect(effect, on)} />}
            />
          ))}
        </div>
      </ChoiceGroup>
      {/* What moves without a decision of the person: one switch for each cause holds every movement of it. */}
      {causes ? (
        <ChoiceGroup level={4} label={causes.label}>
          <div data-slot="motion-choice-causes" className="flex flex-col">
            {MOTION_CAUSES.map((cause) => (
              <SettingRow
                key={cause}
                label={causes.items[cause].name}
                description={causes.items[cause].note}
                control={<Switch checked={causePlays(cause, settings)} disabled={quiet} aria-label={causes.items[cause].name} onCheckedChange={(on) => setCause(cause, on)} />}
              />
            ))}
          </div>
        </ChoiceGroup>
      ) : null}
      <EaseCurveChoice
        label={text.ease.label}
        value={value.ease}
        pace={value.pace}
        animated={value.enabled}
        options={text.ease.options}
        defaultValue={presetEase(settings.preset)}
        defaultSource={text.presets[settings.preset].name}
        onValueChange={(ease) => onChange({ ease })}
      />
      <SettingRow
        label={text.pace.label}
        description={text.pace.value(value.pace)}
        control={<Slider aria-label={text.pace.label} value={value.pace} min={MOTION_PACE.min} max={MOTION_PACE.max} step={0.25} onValueChange={(pace) => onChange({ pace })} />}
      />
    </div>
  )
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <SettingRow
        label={text.enabled.name}
        description={text.enabled.note}
        control={<Switch checked={value.enabled} aria-label={text.enabled.name} onCheckedChange={(enabled) => onChange({ enabled })} />}
      />
      {/* On, and the system asks for reduced motion: the choices stay as the person set them, and a line says why
          nothing moves (as `SoundSettings` says why its previews are off). */}
      {value.enabled && !allowed ? (
        <p data-slot="motion-choice-reduced" className="max-w-prose text-xs text-ink-mute">{text.reducedMotion ?? toolkit.reducedMotion}</p>
      ) : null}
      {value.enabled ? (
        <>
          {movements && movementGroups.length > 0 ? individual : null}
          {text.sharedLabel ? <Disclosure label={text.sharedLabel}>{sharedControls}</Disclosure> : sharedControls}
          {movements === undefined ? (
            <Disclosure label={text.advanced.label}>{individual}</Disclosure>
          ) : null}
        </>
      ) : null}
    </ChoiceGroup>
  )
}

/** The words of `ActionDisplayChoice`: optional override over the active `WordsProvider` pack. */
export type ActionDisplayText = Pick<Words['actionDisplay'], 'label' | 'hint' | 'modes' | 'preview'>

function ActionDisplayPreview({ mode, preview }: { mode: ActionDisplay; preview: ActionDisplayText['preview'] }) {
  const pill = 'inline-flex h-6 items-center justify-center gap-1 rounded-sm border border-line bg-raised text-2xs font-medium text-ink'
  const showIcon = mode !== 'labels'
  const showWord = mode !== 'icons'
  return (
    <span aria-hidden="true" data-slot="action-display-preview" data-mode={mode} className="flex h-full items-center justify-center gap-2 bg-paper-2 px-2">
      <span className={cn(pill, showWord ? 'px-2' : 'w-6')}>
        {showIcon ? <Icon name="check" className="size-3.5" /> : null}
        {showWord ? <span>{preview.done}</span> : null}
      </span>
      <span className={cn(pill, showWord ? 'px-2' : 'w-6')}>
        {showIcon ? <Icon name="close" className="size-3.5" /> : null}
        {showWord ? <span>{preview.remove}</span> : null}
      </span>
    </span>
  )
}

/**
 * Lets the person choose how action buttons with clear semantic icons display across the app: icons only with Tooltip
 * (`'icons'`), icon beside label (`'both'`), or text labels only (`'labels'`). Each card renders a live anticipatory
 * preview of `Done` and `Remove` before clicking. Reads its words from `WordsProvider` unless `text` is passed.
 */
export function ActionDisplayChoice({
  value,
  onChange,
  text: given,
}: {
  value: ActionDisplay
  onChange: (next: ActionDisplay) => void
  /** The words of the choice; omit to take them from `WordsProvider` (English or Italian). */
  text?: ActionDisplayText | undefined
}) {
  const words = useWords().actionDisplay
  const text = given ?? words
  const id = useId()
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <ChoiceCards labelledBy={id}>
        {ACTION_DISPLAY_MODES.map((mode) => (
          <ChoiceCard
            key={mode}
            choice={value === mode}
            name={text.modes[mode].name}
            note={text.modes[mode].note}
            onChoose={() => onChange(mode)}
            preview={
              <ChoicePreview kind={`action-display-${mode}`}>
                <ActionDisplayPreview mode={mode} preview={text.preview} />
              </ChoicePreview>
            }
          />
        ))}
      </ChoiceCards>
    </ChoiceGroup>
  )
}
