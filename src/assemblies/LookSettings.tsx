import { createContext, memo, useContext, useId } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { Check as CheckGlyph } from '../internal/sigrid-icons'
import { COLORS, COLOR_NAMES } from '../colors'
import { densityOf, type DensityDef } from '../density'
import { FOCUS_RING, FOCUS_RING_SWATCH } from '../lib/focus'
import { cn } from '../lib/utils'
import { SWATCH_CHOSEN } from '../primitives/radio-group'
import { Select } from '../primitives/select'
import { Slider } from '../primitives/slider'
import { Switch } from '../primitives/switch'
import { Disclosure } from '../components/disclosure'
import { SettingRow } from '../components/setting-row'
import { MOTION_EASES, MOTION_PACE, useMotion, useMotionAllowed, type MotionEase } from '../internal/motion'
import { MOTION_EFFECTS, MOTION_PRESETS, MOTION_PRESET_NAMES, MOTION_TIMES, MOVEMENTS, MOVEMENT_GROUPS, effectPlays, movementMs, movementPlays, movementsOf, type MotionEffect, type MotionPresetName, type MovementGroup, type MovementName, type MovementSpec } from '../internal/motion-registry'
import type { KeptMotion } from './motion-commands'
import { playInteractionSound, type InteractionSoundSamples } from '../internal/interaction-sound'
import type { InteractionSoundName } from '../internal/interaction-sound-bank'
import { PALETTE_COMBOS, type PaletteCombo, type PalettePick } from '../palette'
import type { ThemeDef } from '../theme-catalog'
import { TONE_PRESETS, presetTone, tonePresetOf, type ThemeScheme, type ThemeTone, type TonePreset } from '../theme-engine'
import { themeVariables, type ThemePick, toneHasEffect } from '../themes'
import { useWords } from '../words'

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
 * The mark on the chosen option: the choice is not shown by the border alone. The toolkit's check (the set's, as
 * `Icon name="check"` draws it) with a heavier stroke, which `Icon` does not take: it sits alone at the corner of a card.
 */
function Check({ className }: { className: string }) {
  return <CheckGlyph aria-hidden="true" strokeWidth={2.5} className={className} />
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
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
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

/** The same theme, scheme, own colours, tone and palette draw the same thing. */
function samePick(a: ThemePick, b: ThemePick): boolean {
  return a.theme === b.theme && a.scheme === b.scheme && JSON.stringify([a.own ?? null, a.tone ?? null, a.palette ?? null]) === JSON.stringify([b.own ?? null, b.tone ?? null, b.palette ?? null])
}

/**
 * A palette, not a miniature of the app (owner, 2026-11-20: «far vedere solo la palette e non tutto lo scheletro»): the
 * page, the sidebar, the selection, the accent and the filled button, in the scheme of the pick.
 */
export const PaletteStrip = memo(
  function PaletteStrip({ pick }: { pick: ThemePick }) {
    return (
      <span aria-hidden="true" data-slot="palette-strip" style={themeVariables(pick) as CSSProperties} className="flex h-full">
        <span className="flex-1 bg-paper" />
        <span className="flex-1 bg-sidebar-paper" />
        <span className="flex-1 bg-selected" />
        <span className="flex-1 bg-accent" />
        <span className="flex-1 bg-primary" />
      </span>
    )
  },
  (a, b) => samePick(a.pick, b.pick),
)

/** What a tone changes, side by side: the selected row on the sidebar (which no tone moves), four data colours and the filled button. */
export const TonePreview = memo(
  function TonePreview({ pick }: { pick: ThemePick }) {
    return (
      <span aria-hidden="true" data-slot="tone-preview" style={themeVariables(pick) as CSSProperties} className="flex h-full">
        <span className="flex w-2/5 flex-col justify-center gap-1.5 bg-sidebar-paper px-2">
          <span className="h-2.5 rounded-sm bg-sidebar-selected" />
          <span className="h-1 w-3/4 rounded-full bg-sidebar-mute" />
        </span>
        <span className="flex flex-1 items-center gap-1.5 bg-paper px-2">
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
export function ChoiceCards({ labelledBy, columns = 3, children }: { labelledBy: string; columns?: 2 | 3; children: ReactNode }) {
  const id = useId()
  return (
    <div className="w-full min-w-0 @container">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        onKeyDown={radioArrows}
        className={cn('grid grid-cols-1 gap-2 @xs:grid-cols-2', columns === 3 && '@md:grid-cols-3')}
      >
        <ChoiceHighlightId.Provider value={id}>{children}</ChoiceHighlightId.Provider>
      </div>
    </div>
  )
}

/** An option: a small preview of what it does, its name and note, and the mark when chosen. */
export function ChoiceCard({ choice, name, note, onChoose, preview, detail }: { choice: boolean; name: string; note: string; onChoose: () => void; preview?: ReactNode; /** A fact of the option at the end of its row, before the mark: a price, a size. */ detail?: ReactNode }) {
  const group = useContext(ChoiceHighlightId)
  const motion = useMotion()
  return (
    <button
      type="button"
      data-slot="choice-card"
      role="radio"
      aria-checked={choice}
      tabIndex={choice ? 0 : -1}
      onClick={onChoose}
      className={cn('relative flex min-w-0 flex-col rounded-lg border bg-raised px-3 py-2 text-start pointer-coarse:min-h-11', FOCUS_RING, choiceBorder(choice && !(motion && group)))}
    >
      {choice && motion && group ? <motion.Highlight id={group} className="pointer-events-none absolute -inset-px rounded-[inherit] border border-accent-mark ring-1 ring-accent-mark" /> : null}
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
 * The base colour: the theme's own colours, one of the ready colours, or any colour. A colour makes the palette
 * (`palette.ts`); `seed` is the colour a new palette starts from (the one on the page, so nothing jumps).
 */
export function BaseColorChoice({ palette, seed, onPalette, text }: { palette: PalettePick | null; seed: string; onPalette: (palette: PalettePick | null) => void; text: BaseColorText }) {
  const id = useId()
  const colorNames: Readonly<Record<string, string | undefined>> = useWords().colors.names
  const pick = (color: string) => onPalette({ seed: color, combo: palette?.combo ?? 'clean' })
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={radioArrows} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={!palette}
          tabIndex={palette ? -1 : 0}
          onClick={() => onPalette(null)}
          className={cn('flex h-(--control-xs) items-center rounded-md border bg-raised px-3 text-xs pointer-coarse:min-h-11', FOCUS_RING, choiceBorder(!palette))}
        >
          {text.theme}
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={palette?.seed === c}
            aria-label={colorNames[c] ?? COLOR_NAMES[c]}
            title={colorNames[c] ?? COLOR_NAMES[c]}
            tabIndex={palette?.seed === c ? 0 : -1}
            onClick={() => pick(c)}
            style={{ background: c }}
            // A swatch among other kinds of choice: the selection ring of every swatch, and the focus outside it.
            className={cn('size-(--control-xs) rounded-full border pointer-coarse:size-11', FOCUS_RING_SWATCH, palette?.seed === c ? cn('border-ink', SWATCH_CHOSEN) : 'border-line')}
          />
        ))}
      </div>
      <ColorField label={text.picker} value={palette?.seed ?? seed} onChange={pick} />
    </ChoiceGroup>
  )
}

export interface PaletteComboText {
  readonly label: string
  readonly hint: string
  readonly combos: Readonly<Record<PaletteCombo, ChoiceText>>
}

/** How the palette shares the page: each card shows the palette that combination makes from the base colour. */
export function PaletteComboChoice({ theme, scheme, tone, palette, seed, onPalette, text }: { theme: ThemeDef; scheme: ThemeScheme; tone: ThemeTone | null; palette: PalettePick | null; seed: string; onPalette: (palette: PalettePick) => void; text: PaletteComboText }) {
  const id = useId()
  return (
    <ChoiceGroup id={id} label={text.label} hint={text.hint}>
      <ChoiceCards labelledBy={id}>
        {PALETTE_COMBOS.map((k) => (
          <ChoiceCard
            key={k}
            choice={palette?.combo === k}
            name={text.combos[k].name}
            note={text.combos[k].note}
            onChoose={() => onPalette({ seed: palette?.seed ?? seed, combo: k })}
            preview={
              <ChoicePreview kind={`combo-${k}`}>
                <PaletteStrip pick={{ theme, scheme, tone, palette: { seed: palette?.seed ?? seed, combo: k } }} />
              </ChoicePreview>
            }
          />
        ))}
      </ChoiceCards>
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

/** The tone, among three: each card shows that tone on the colours in use (the palette, or the theme). */
export function TonePresetChoice({ theme, scheme, palette, tone, onTone, text }: { theme: ThemeDef; scheme: ThemeScheme; palette: PalettePick | null; tone: ThemeTone | null; onTone: (tone: ThemeTone | null) => void; text: TonePresetText }) {
  const id = useId()
  const chosen = tonePresetOf(tone)
  // A choice that changes nothing is not offered: three identical previews would say the control is broken.
  if (text.noEffect !== undefined && !toneHasEffect({ theme, scheme, palette })) {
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
                <TonePreview pick={{ theme, scheme, palette, tone: presetTone(k) }} />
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
      <div role="radiogroup" aria-labelledby={id} onKeyDown={radioArrows} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
              <span className="flex items-center gap-1.5 px-2.5 py-2">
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
    <span data-slot="density-preview" className="flex h-full flex-col justify-center px-2.5" style={{ gap: d.row.pad / 4 }}>
      {['w-10', 'w-14', 'w-8'].map((width) => (
        <span key={width} className="flex shrink-0 items-center gap-1.5" style={{ height: d.row.height / 4 }}>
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
  samples,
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
  /** Recordings to use for the preview. */
  samples?: InteractionSoundSamples | undefined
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
              playInteractionSound(previewSound, { volume, samples, respectReducedMotion })
            }
          }}
        />
      }
    />
  )
}

export interface MotionChoiceText {
  /** The name of the whole choice and what it is for. */
  readonly label: string
  readonly hint: string
  /** Moves the shared preset, behaviors, curve and pace into a fold with this label. */
  readonly sharedLabel?: string | undefined
  /** The switch that turns the interface's movement on and off: its name and what it does. */
  readonly enabled: ChoiceText
  /** Each preset's name and note. */
  readonly presets: Readonly<Record<MotionPresetName, ChoiceText>>
  /** The behaviours a person switches over what the preset says: the name of the group, and each one's name and note. */
  readonly effects: { readonly label: string; readonly items: Readonly<Record<MotionEffect, ChoiceText>> }
  /** The curve of every movement: the label of the field and the name of each curve. */
  readonly ease: { readonly label: string; readonly options: Readonly<Record<MotionEase, string>> }
  /** The pace: the label of the slider and how a value is said («×1.25»). */
  readonly pace: { readonly label: string; readonly value: (pace: number) => string }
  /** The fold with each movement on its own. */
  readonly advanced: {
    readonly label: string
    /** The name of each group of movements. */
    readonly groups: Readonly<Record<MovementGroup, string>>
    /** What a movement of the keyboard says under its name: it is used many times a day, so it is still until it is turned on. */
    readonly keyboard: string
    /** Said under the list while the quiet preset keeps only what answers a press. */
    readonly quiet: string
    /** The speed of one movement: how its field is named for a movement («Speed of Drawers»), and the word of each speed. */
    readonly speed: { readonly label: (movement: string) => string; readonly options: Readonly<Record<MotionSpeedStep, string>> }
    /** The name of a movement, by name. A movement without words here shows the registry's label. */
    readonly movements?: Readonly<Partial<Record<MovementName, string>>> | undefined
    /** Formats a movement's current time in milliseconds. Receives zero when the movement is disabled. */
    readonly duration?: ((milliseconds: number) => string) | undefined
  }
}

/** The speeds a movement is offered at, as multiples of its own time: half the time, its own, one and a half, twice. */
export const MOTION_SPEED_STEPS = ['0.5', '1', '1.5', '2'] as const

/** One of the speeds a movement is offered at. */
export type MotionSpeedStep = (typeof MOTION_SPEED_STEPS)[number]

/** The times of a preset as three bars to scale: how long a short, a middle and a long movement take. Still, never moving. */
function MotionPreview({ preset }: { preset: MotionPresetName }) {
  const { times } = MOTION_PRESETS[preset]
  const widest = MOTION_TIMES.peak
  return (
    <span data-slot="motion-preview" className="flex h-full flex-col justify-center gap-1.5 px-2.5">
      {[times.fast, times.normal, times.peak].map((ms, index) => (
        <span key={index} className="h-1 rounded-full bg-input" style={{ width: `${Math.round((ms / widest) * 100)}%` }} />
      ))}
    </span>
  )
}

/**
 * How the interface moves, among what the app offers: whether it moves at all, a preset (each card draws its three times
 * to scale), the behaviours switched one by one (the bounce, the stagger, the follow-through, the wide refusal), the
 * curve and the pace and, in a fold of its own, each movement of the registry (`MOVEMENTS`) turned on or off and
 * at its own speed. Choosing a preset puts the behaviours back to what it says. `value` is what the person chose (`KeptMotion`, from `useKeptMotion`) and `onChange` receives the part that
 * changed; the app keeps it and puts it on the page. The words are the app's.
 */
export function MotionChoice({ value, onChange, text, movements }: {
  value: KeptMotion
  onChange: (next: Partial<KeptMotion>) => void
  text: MotionChoiceText
  /** Show only these individual movements beside the main switch. Omit for the full registry. */
  movements?: readonly MovementName[] | undefined
}) {
  const id = useId()
  const allowed = useMotionAllowed(value.enabled)
  const { settings } = value
  const quiet = MOTION_PRESETS[settings.preset].onlyEssential
  const setPreset = (preset: MotionPresetName) => onChange({ enabled: true, settings: { ...settings, preset, effects: {} } })
  const setEffect = (effect: MotionEffect, on: boolean) => onChange({ settings: { ...settings, effects: { ...settings.effects, [effect]: on } } })
  const setSpeed = (name: MovementName, step: string) => {
    const speed = { ...settings.speed }
    if (step === '1') delete speed[name]
    else speed[name] = Number(step)
    onChange({ settings: { ...settings, speed } })
  }
  const speedOf = (name: MovementName): MotionSpeedStep => MOTION_SPEED_STEPS.find((step) => Number(step) === settings.speed[name]) ?? '1'
  const setMovement = (name: MovementName, on: boolean) => {
    const keyboard = (MOVEMENTS[name] as MovementSpec).frequency === 'keyboard'
    const off = on ? settings.off.filter((n) => n !== name) : settings.off.includes(name) ? settings.off : [...settings.off, name]
    const turnedOn = keyboard ? (on ? (settings.on.includes(name) ? settings.on : [...settings.on, name]) : settings.on.filter((n) => n !== name)) : settings.on
    onChange({ settings: { ...settings, off, on: turnedOn } })
  }
  const eases: MotionEase[] = ['fluent', ...(Object.keys(MOTION_EASES) as (keyof typeof MOTION_EASES)[])]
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
              const label = text.advanced.movements?.[name] ?? spec.label
              const keyboard = spec.frequency === 'keyboard' ? text.advanced.keyboard : undefined
              const ms = allowed ? Math.round(movementMs(name, settings) * value.pace) : 0
              const description = [text.advanced.duration?.(ms), keyboard].filter(Boolean).join(' · ')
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
      <SettingRow
        label={text.ease.label}
        control={<Select aria-label={text.ease.label} value={value.ease} onValueChange={(ease) => onChange({ ease: ease as MotionEase })} options={eases.map((ease) => ({ value: ease, label: text.ease.options[ease] }))} />}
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
      {movements && movementGroups.length > 0 ? individual : null}
      {text.sharedLabel ? <Disclosure label={text.sharedLabel}>{sharedControls}</Disclosure> : sharedControls}
      {movements === undefined ? (
        <Disclosure label={text.advanced.label}>{individual}</Disclosure>
      ) : null}
    </ChoiceGroup>
  )
}
