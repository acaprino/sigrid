// Visual theme gallery: each tile renders a live miniature window in its own Sigrid preset (surfaces, corners,
// elevation, region tints and heading font) in the active light/dark scheme so themes are compared before clicking.
import * as React from 'react'
import {
  THEME_PRESETS,
  applyThemePreset,
  type ThemePreset,
  type ThemePresetId,
  type ThemeScheme,
} from '../src/index'
import { FOCUS_RING } from '../src/lib/focus'
import { cn } from '../src/lib/utils'
import type { StagePick } from './theme-address'

export type ThemePresetGalleryProps = {
  selected: ThemePresetId
  scheme: ThemeScheme
  /** Live customizations applied to the currently selected theme's miniature preview. */
  activePick: StagePick
  tagsByTheme: Readonly<Record<ThemePresetId, readonly [string, string]>>
  onSelect: (theme: ThemePresetId) => void
}

function ChosenMark() {
  return (
    <span
      aria-hidden="true"
      className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
    >
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m3 8 3 3 7-7" />
      </svg>
    </span>
  )
}

function ThemePresetTile({
  preset,
  tags,
  scheme,
  checked,
  activePick,
  onSelect,
}: {
  preset: ThemePreset
  tags: readonly [string, string]
  scheme: ThemeScheme
  checked: boolean
  activePick: StagePick
  onSelect: () => void
}) {
  const previewRef = React.useRef<HTMLSpanElement>(null)
  const tileRef = React.useRef<HTMLButtonElement>(null)
  const id = preset.id as ThemePresetId

  React.useLayoutEffect(() => {
    const el = previewRef.current
    if (!el) return
    const overrides = checked ? activePick : undefined
    applyThemePreset(el, id, {
      scheme,
      palette: overrides?.palette,
      color: overrides?.color,
      harmony: overrides?.harmony,
      spot: overrides?.spot,
      ...(overrides?.tone !== undefined ? { tone: overrides.tone } : {}),
      ...(overrides?.tints !== undefined ? { tints: overrides.tints } : {}),
    })
  }, [id, scheme, checked, activePick])

  React.useEffect(() => {
    if (!checked) return
    const tile = tileRef.current
    const rail = tile?.parentElement
    if (!tile || !rail || rail.scrollWidth <= rail.clientWidth + 1) return
    const left = tile.offsetLeft
    const right = left + tile.offsetWidth
    if (left < rail.scrollLeft) rail.scrollLeft = left
    else if (right > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = right - rail.clientWidth
  }, [checked])

  const subtitle = `${tags[0]} · ${tags[1]}`

  return (
    <button
      ref={tileRef}
      type="button"
      role="radio"
      id={checked ? 'theme-picker' : undefined}
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      data-gallery-option=""
      data-theme-tile={id}
      title={`${preset.label} — ${subtitle}`}
      onClick={onSelect}
      className={cn(
        'group relative flex w-36 shrink-0 snap-start flex-col overflow-hidden rounded-lg border bg-raised text-start transition-colors @2xl/showcase:w-auto @2xl/showcase:min-w-0 @2xl/showcase:shrink',
        checked
          ? 'border-accent-mark ring-1 ring-accent-mark'
          : 'border-line hover:border-input active:border-ink-mute',
        FOCUS_RING,
      )}
    >
      {/* Live miniature window drawn strictly by Sigrid's preset engine (surfaces, tints, corners, elevation, heading face). */}
      <span
        ref={previewRef}
        aria-hidden="true"
        className="flex h-14 w-full flex-col overflow-hidden bg-paper text-ink"
      >
        <span
          data-tint-region="titleBar"
          className="flex h-3.5 shrink-0 items-center justify-between border-b border-line bg-paper px-2"
        >
          <span className="flex items-center gap-1">
            <span className="size-1 rounded-full bg-current opacity-45" />
            <span className="size-1 rounded-full bg-current opacity-30" />
          </span>
          <span className="h-1 w-5 rounded-full bg-current opacity-25" />
        </span>

        <span className="flex min-h-0 flex-1">
          <span
            data-tint-region="sidebar"
            className="flex w-[28%] shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-1"
          >
            <span className="flex h-1.5 w-full items-center overflow-hidden rounded-sm bg-sidebar-selected">
              <span className="h-full w-0.5 shrink-0 bg-sidebar-place-mark" />
            </span>
            <span className="h-1 w-3/4 rounded-full bg-sidebar-ink opacity-25" />
            <span className="h-1 w-1/2 rounded-full bg-sidebar-ink opacity-20" />
          </span>

          <span className="flex min-w-0 flex-1 flex-col justify-between gap-1 bg-paper p-1">
            <span className="flex items-center justify-between gap-1">
              <span className="font-heading text-xs leading-none text-ink">Aa</span>
              <span className="inline-flex items-center gap-0.5">
                <span className="size-1.5 rounded-full bg-primary" />
                <span className="size-1.5 rounded-full bg-spot" />
              </span>
            </span>
            <span
              data-tint-region="card"
              data-slot="card"
              className="flex items-center gap-1 rounded-md border border-line bg-raised px-1 py-1"
            >
              <span className="h-2 w-6 shrink-0 rounded-sm bg-primary" />
              <span className="h-1 min-w-0 flex-1 rounded-full bg-ink opacity-20" />
            </span>
          </span>
        </span>
      </span>

      <span className="flex flex-col border-t border-line bg-raised px-2 py-2">
        <span className="flex min-w-0 items-center justify-between gap-1">
          <span className="min-w-0 truncate text-sm leading-5 font-medium text-ink">
            {preset.label}
          </span>
          {checked ? (
            <ChosenMark />
          ) : (
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full ring-1 ring-line"
              style={{ backgroundColor: preset.color }}
            />
          )}
        </span>
        <span className="truncate text-xs leading-4 text-ink-mute">{subtitle}</span>
      </span>
    </button>
  )
}

export function ThemePresetGallery({
  selected,
  scheme,
  activePick,
  tagsByTheme,
  onSelect,
}: ThemePresetGalleryProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    let step = 0
    if (event.key === 'ArrowRight') step = rtl ? -1 : 1
    else if (event.key === 'ArrowLeft') step = rtl ? 1 : -1
    else if (event.key === 'ArrowDown') step = 1
    else if (event.key === 'ArrowUp') step = -1
    else if (event.key !== 'Home' && event.key !== 'End') return

    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'))
    const here = radios.indexOf(document.activeElement as HTMLElement)
    if (here < 0) return
    const next =
      event.key === 'Home'
        ? radios[0]
        : event.key === 'End'
          ? radios[radios.length - 1]
          : radios[(here + step + radios.length) % radios.length]
    if (!next) return
    event.preventDefault()
    next.focus()
    if (step !== 0 || next.getAttribute('aria-checked') !== 'true') next.click()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      onKeyDown={handleKeyDown}
      className="-m-1 flex snap-x gap-2 overflow-x-auto p-1 @2xl/showcase:grid @2xl/showcase:grid-cols-5 @6xl/showcase:grid-cols-none @6xl/showcase:grid-flow-col @6xl/showcase:auto-cols-[minmax(max-content,1fr)]"
    >
      {THEME_PRESETS.map((preset) => {
        const id = preset.id as ThemePresetId
        return (
          <ThemePresetTile
            key={id}
            preset={preset}
            tags={tagsByTheme[id]}
            scheme={scheme}
            checked={id === selected}
            activePick={activePick}
            onSelect={() => {
              if (id !== selected) onSelect(id)
            }}
          />
        )
      })}
    </div>
  )
}
