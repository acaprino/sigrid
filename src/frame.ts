// Structural application frames (`FrameDef`, `FRAME_PRESETS`) and official icon pack identifiers shared by
// `FrameShell` (`ThemeShell`) and Sigrid's themes. Layout (`FrameDef`) and visual style (`ThemePreset`) are orthogonal:
// the frame is the app's own, no theme carries one. An app may pick any named `FrameId` preset, pass a custom `FrameDef`, or compose `AppShell` directly.
import { warnDevOnce } from './internal/dev-warn'

/** Named structural frame patterns for `FrameShell` / `ThemeShell`. */
export const FRAME_IDS = ['workspace', 'suite', 'workstation', 'hud', 'feed', 'spaces', 'focus', 'reading', 'scoreboard', 'canvas', 'studio', 'sections', 'workbench'] as const
export type FrameId = (typeof FRAME_IDS)[number]

/** True when `value` is one of Sigrid's named frame ids. */
export function isFrameId(value: unknown): value is FrameId {
  return (FRAME_IDS as readonly unknown[]).includes(value)
}

/** Outer `AppShell` form: hairlines on paper (`'line'`) or a work sheet on the window ground (`'sheet'`). */
export type FrameShell = 'line' | 'sheet'
/**
 * Top bar form: standard `TitleBar` (`'bar'`), single top row on a sheet frame (`'unified'`), frameless full-height
 * columns (`'none'`), or the low bar of a classic desktop program with the app's menus flush in it (`'menu'`).
 * `'app-menu'` puts the same menu groups behind one button beside the brand.
 * `'inset'` starts the document bar at the work area beside a full-height rail and collection on a line frame.
 */
export type FrameTop = 'bar' | 'unified' | 'none' | 'menu' | 'app-menu' | 'inset'
/**
 * Where primary destinations sit on wide frames (`sidebar !== 'drawer'`). `'rail-sidebar'` pairs a compact icon rail
 * for top-level spaces or places with a docked resizable sidebar beside it. `'keys'`: a row of labelled keys under the
 * title bar (an icon over its word), with no sidebar, so the whole width is the work area's.
 * `'dock'` centres up to five places at the foot, `'switcher'` uses a single title-bar menu,
 * and `'strip'` draws a scrollable section index with descriptions below the title bar.
 */
export type FrameNav = 'sidebar' | 'rail' | 'rail-sidebar' | 'tabs' | 'drawer' | 'keys' | 'dock' | 'switcher' | 'strip'
/** Content surface: base page (`'paper'`) or sunken ground under a card feed (`'quiet'`). */
export type FrameGround = 'paper' | 'quiet'
/** Horizontal content measure, matching `Column`'s widths (`'page'`, `'prose'`) or full width (`'full'`). */
export type FrameMeasure = 'full' | 'page' | 'prose'

/** The height of the title bar: the thin caption of a classic desktop program (`'low'`), the toolkit's own (`'regular'`) or a roomy one (`'tall'`). */
export type FrameBar = 'low' | 'regular' | 'tall'
/**
 * The corners of the window the frame fills: `'square'` 0px, `'soft'` 8px or `'round'` 14px, never rounder than the
 * theme's own corners allow (under a square theme the window is square). Only a host that clips the page to the window
 * shows them.
 */
export type FrameWindow = 'square' | 'soft' | 'round'
/** What the foot of the window holds on wide frames: nothing, the app's status, the keys that work now, or both. */
export type FrameFoot = 'none' | 'status' | 'keys' | 'both'

/** Structural application frame an app chooses for itself and gives `ThemeShell`. */
export interface FrameDef {
  readonly id: FrameId
  readonly shell: FrameShell
  readonly top: FrameTop
  readonly nav: FrameNav
  readonly statusBar: boolean
  readonly ground: FrameGround
  readonly measure: FrameMeasure
  /** Absent: `'low'` where `top` is `'menu'`, else `'regular'`. */
  readonly bar?: FrameBar | undefined
  /** Absent: the host's own corners. */
  readonly window?: FrameWindow | undefined
  /** Absent: `'both'` (whatever the app gives the foot is drawn). */
  readonly foot?: FrameFoot | undefined
  /** Where secondary navigation (`sidebarHeader`/`sidebarExtra`) lives on wide frames when primary `nav` is `'tabs'`: `'drawer'` (default) or docked collapsible `'sidebar'`. */
  readonly secondaryDock?: 'drawer' | 'sidebar' | undefined
  /** Whether wide `ToolbarTabs` show a vertical separator after the brand. Default `true`. */
  readonly tabSeparator?: boolean | undefined
  /** Whether wide `ToolbarTabs` show icons beside place labels (narrow `BottomTabs` always show icons). Default `true`. */
  readonly tabIcons?: boolean | undefined
  /** How `ThemeShell`'s `search` sits in wide title bars: `'inset'` (centered expanding inset search bar) or `'icon'` (default compact button). */
  readonly searchBar?: 'icon' | 'inset' | undefined
}

/** Official Sigrid icon pack id paired with a theme (kept as data so core imports no optional packs). */
export type IconPackId = 'dreamdiver' | 'lucide' | 'tabler' | 'phosphor' | 'hugeicons' | 'remix' | 'carbon' | 'coolicons' | 'keyline' | 'tdesign' | 'siemens-ix' | 'iconaut' | 'fluent' | 'mingcute' | 'omakase'

/**
 * Built-in structural frame presets (`FRAME_PRESETS`). Layout topology is orthogonal to visual `ThemePreset`: any app
 * can render any `FrameId` under Base or any built-in theme via `<FrameShell frame="workspace" ...>` (or compose
 * `<AppShell>` directly without a frame preset).
 */
export const FRAME_PRESETS: readonly FrameDef[] = [
  {
    id: 'workspace',
    shell: 'line',
    top: 'menu',
    nav: 'sidebar',
    statusBar: false,
    ground: 'paper',
    measure: 'full',
    bar: 'regular',
    searchBar: 'inset',
  },
  {
    id: 'suite',
    shell: 'sheet',
    top: 'bar',
    nav: 'tabs',
    statusBar: true,
    ground: 'paper',
    measure: 'full',
    secondaryDock: 'sidebar',
    tabSeparator: false,
    tabIcons: false,
  },
  {
    id: 'workstation',
    shell: 'sheet',
    top: 'menu',
    nav: 'tabs',
    statusBar: true,
    ground: 'paper',
    measure: 'full',
    bar: 'low',
    window: 'soft',
    foot: 'both',
  },
  {
    id: 'hud',
    shell: 'line',
    top: 'bar',
    nav: 'rail',
    statusBar: true,
    ground: 'paper',
    measure: 'full',
    bar: 'low',
    window: 'square',
    foot: 'both',
  },
  {
    id: 'feed',
    shell: 'line',
    top: 'none',
    nav: 'sidebar',
    statusBar: false,
    ground: 'paper',
    measure: 'full',
  },
  {
    id: 'spaces',
    shell: 'line',
    top: 'none',
    nav: 'rail-sidebar',
    statusBar: false,
    ground: 'paper',
    measure: 'full',
  },
  {
    id: 'focus',
    shell: 'line',
    top: 'bar',
    nav: 'drawer',
    statusBar: false,
    ground: 'paper',
    measure: 'page',
  },
  {
    id: 'reading',
    shell: 'line',
    top: 'bar',
    nav: 'sidebar',
    statusBar: false,
    ground: 'paper',
    measure: 'prose',
  },
  {
    id: 'scoreboard',
    shell: 'line',
    top: 'bar',
    nav: 'keys',
    statusBar: true,
    ground: 'quiet',
    measure: 'full',
  },
  {
    id: 'canvas',
    shell: 'line',
    top: 'app-menu',
    nav: 'dock',
    statusBar: false,
    ground: 'quiet',
    measure: 'full',
    window: 'round',
  },
  {
    id: 'studio',
    shell: 'sheet',
    top: 'bar',
    nav: 'switcher',
    statusBar: true,
    ground: 'paper',
    measure: 'full',
    searchBar: 'inset',
  },
  {
    id: 'sections',
    shell: 'line',
    top: 'bar',
    nav: 'strip',
    statusBar: false,
    ground: 'paper',
    measure: 'page',
  },
  {
    id: 'workbench',
    shell: 'line',
    top: 'inset',
    nav: 'rail-sidebar',
    statusBar: false,
    ground: 'paper',
    measure: 'full',
  },
]

/** Looks up a built-in structural `FrameDef` by id; an unknown id warns once in dev and falls back to `'workspace'`. */
export function frameById(id: FrameId): FrameDef {
  const found = FRAME_PRESETS.find((preset) => preset.id === id)
  if (!found) {
    warnDevOnce(`frame:id:${String(id)}`, `[sigrid] Unknown frame id "${String(id)}" in frameById(); falling back to "workspace".`)
    return FRAME_PRESETS[0]!
  }
  return found
}

/** Derives a customized `FrameDef` from a built-in `FrameId` or existing `FrameDef`. */
export function extendFrame(base: FrameId | FrameDef, overrides: Partial<FrameDef>): FrameDef {
  const source = typeof base === 'string' ? frameById(base) : base
  return { ...source, ...overrides }
}
