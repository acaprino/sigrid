// The theme gallery: a compact picker of the app's themes, one tile each. A tile is drawn in its own theme, in the
// scheme, tone, harmony and material the app shows now (`themeVariables` on the tile alone): its name and harmony
// swatch dots on the theme's primary fill, then a small sketch of a window (the sidebar with a chosen row, two rows
// with a spot indicator, a button, and translucent `--glass-*` surfaces when glass is on), so the person sees the
// theme before choosing it. With swatches, the strip shows the source colours and the label sits on paper.
// The tiles are one radio group: one Tab stop, the arrows, Home and End move and choose
// (`radioArrows`, as the look settings' cards), and the chosen tile has the accent edge and a check in a dot (the
// choice is not shown by the edge alone). An optional last tile, dashed, stands for a theme of the person's own:
// choosing it calls the app, which opens its own editor; it is the chosen one when `selected` is null. Two columns,
// three from 448px of its own width (a container query: it fits a narrow settings panel). A name is always whole: in a
// narrow tile it goes on to a second line, and the heads of a row grow together so their sketches stay level.
import { useMemo, type CSSProperties } from 'react'
import type { ColorHarmony, ThemeDef } from '../theme-catalog'
import { isAccentColor, type ThemeScheme, type ThemeTone } from '../theme-engine'
import { themeVariables } from '../themes'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { radioArrows } from './LookSettings'

export interface ThemeGalleryProps<T extends ThemeDef> {
  themes: readonly T[]
  scheme: ThemeScheme
  tone?: ThemeTone | null | undefined
  /** Optional colour-wheel harmony override previewed across every tile. Absent: each theme's own harmony. */
  harmony?: ColorHarmony | null | undefined
  /** Optional surface material preview (`'glass'` translucent default or `'solid'` opaque). Absent: each theme's own material. */
  material?: 'glass' | 'solid' | undefined
  label: string
  selected: T['id'] | null
  onTheme: (theme: T) => void
  /** Show the exact seed and optional companion as swatches instead of a window preview. */
  swatches?: ((theme: T) => readonly string[]) | undefined
  custom?: { label: string; onChoose: () => void }
}

const HARMONY_SLOTS: Readonly<Record<ColorHarmony, readonly string[]>> = {
  monochromatic: ['bg-harmony-1'],
  complementary: ['bg-harmony-1', 'bg-harmony-2'],
  analogous: ['bg-harmony-1', 'bg-harmony-2', 'bg-harmony-3'],
  tetradic: ['bg-harmony-1', 'bg-harmony-2', 'bg-harmony-3', 'bg-harmony-4'],
}

const TILE = 'relative min-w-0 overflow-hidden rounded-lg border border-line text-start hover:border-input active:border-ink-mute aria-checked:border-accent-mark aria-checked:ring-1 aria-checked:ring-accent-mark'

/**
 * The check in a 16px dot of the primary. Its own path, not the toolkit's check: at 12px the set's check draws a 1px
 * line on a 24 grid, this one a 1.5px line on a 16 grid, which the small dot needs to be read.
 */
function ChosenMark() {
  return <span aria-hidden="true" className="absolute end-1.5 bottom-1.5 z-20 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground ring-1 ring-paper">
    <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2"><path d="m3 8 3 3 7-7" /></svg>
  </span>
}

/** A compact theme picker. Each tile samples its own surfaces in the active scheme, tone, harmony and material.
 * A null selection marks the optional custom tile, whose editor belongs to the caller. */
export function ThemeGallery<T extends ThemeDef>({ themes, scheme, tone, harmony, material, label, selected, onTheme, swatches, custom }: ThemeGalleryProps<T>) {
  const cards = useMemo(() => themes.map((theme) => {
    const effectiveTheme = material ? { ...theme, material } : theme
    const effectiveHarmony: ColorHarmony = harmony ?? theme.harmony ?? 'monochromatic'
    const isGlass = (material ?? theme.material ?? 'glass') === 'glass'
    return {
      theme,
      effectiveHarmony,
      isGlass,
      style: themeVariables({ theme: effectiveTheme, scheme, tone: tone ?? null, harmony: harmony ?? null }) as CSSProperties,
    }
  }), [themes, scheme, tone, harmony, material])
  const selectedPreset = themes.some((theme) => theme.id === selected)
  const customSelected = selected === null && Boolean(custom)
  return <div className="@container">
    <div role="radiogroup" aria-label={label} onKeyDown={radioArrows} className="grid grid-cols-2 gap-3 @md:grid-cols-3">
      {cards.map(({ theme, effectiveHarmony, isGlass, style }, index) => {
        const checked = theme.id === selected
        const dots = HARMONY_SLOTS[effectiveHarmony]
        const samples = swatches ? [...new Set(swatches(theme).filter(isAccentColor))] : undefined
        return <button type="button" role="radio" key={theme.id} aria-checked={checked}
          tabIndex={checked || (!selectedPreset && !customSelected && index === 0) ? 0 : -1}
          onClick={() => onTheme(theme)} className={cn(TILE, FOCUS_RING, 'flex flex-col')}>
          <span data-scheme={scheme} style={style} className="flex flex-1 flex-col">
            <span className={cn('flex flex-1 items-center justify-between gap-2 px-3 py-2 text-sm font-semibold', samples ? 'bg-paper text-ink' : 'bg-primary text-primary-foreground')}>
              <span className="min-w-0 wrap-break-word">{theme.label}</span>
              <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-0.5 rounded-full bg-paper/90 p-0.5">
                {dots.map((slot, dotIdx) => (
                  <span key={dotIdx} data-color-sample="" className={cn('size-2 rounded-full ring-1 ring-paper', slot)} />
                ))}
              </span>
            </span>
            {samples ? (
              <span aria-hidden="true" data-slot="palette-strip" className="flex h-12 shrink-0 bg-primary">
                {samples.map((hex, at) => (
                  <span key={hex} data-color-sample="" data-slot={at === 0 ? 'palette-seed' : 'palette-companion'}
                    className={cn('bg-(--palette-swatch)', at === 0 ? 'flex-1' : 'w-1/4')}
                    style={{ '--palette-swatch': hex } as CSSProperties} />
                ))}
              </span>
            ) : (
              <span aria-hidden="true" className="relative flex h-12 shrink-0 overflow-hidden bg-paper-2">
                {isGlass ? (
                  <span className="pointer-events-none absolute inset-0 overflow-hidden">
                    <span className="absolute -start-2 -top-3 size-10 rounded-full bg-accent-mark/25" />
                    <span className="absolute end-1 -bottom-3 size-9 rounded-full bg-spot/25" />
                  </span>
                ) : null}
                <span className={cn(
                  'relative z-10 w-1/5 border-e border-line px-1 pt-2',
                  isGlass && theme.sidebar === 'tenue' ? 'bg-(--glass-ground,var(--color-sidebar-paper))' : 'bg-sidebar-paper',
                )}>
                  <span className="block h-2 rounded-sm bg-sidebar-selected" />
                </span>
                <span className={cn(
                  'relative z-10 flex min-w-0 flex-1 flex-col items-start justify-center gap-1 px-2',
                  isGlass ? 'bg-(--glass-sheet,var(--color-paper))' : 'bg-paper',
                )}>
                  <span className="flex w-full items-center gap-1">
                    <span className="size-2 shrink-0 rounded-full border border-input" />
                    <span className="h-1 w-2/3 rounded-full bg-line" />
                    <span className="ms-auto size-1.5 shrink-0 rounded-full bg-spot" />
                  </span>
                  <span className="flex w-full items-center gap-1"><span className="size-2 shrink-0 rounded-full border border-input" /><span className="h-1 w-2/5 rounded-full bg-line" /></span>
                  <span className="mt-0.5 h-1.5 w-1/4 rounded-sm bg-accent-mark" />
                </span>
              </span>
            )}
          </span>
          {checked && <ChosenMark />}
        </button>
      })}
      {custom && <button type="button" role="radio" aria-checked={customSelected} tabIndex={customSelected || !cards.length ? 0 : -1}
        onClick={custom.onChoose} className={cn(TILE, FOCUS_RING, 'flex flex-col justify-center gap-2 border-dashed bg-raised px-3 text-sm font-medium')}>
        <span aria-hidden="true" className="flex"><i className="size-3 rounded-full bg-mark-5"/><i className="size-3 rounded-full bg-mark-8"/><i className="size-3 rounded-full bg-mark-11"/></span>
        {custom.label}
        {customSelected && <ChosenMark />}
      </button>}
    </div>
  </div>
}
