// Structural application frames (`FrameDef`) and official icon pack identifiers shared by Sigrid's themes and `ThemeShell`.
// A theme carries a preferred `FrameDef`; any app may override individual fields or pass a `FrameDef` directly.

/** Named structural frame patterns for `ThemeShell`. */
export const FRAME_IDS = ['hud', 'workstation', 'workspace', 'feed', 'focus', 'reading', 'scoreboard'] as const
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
 */
export type FrameTop = 'bar' | 'unified' | 'none' | 'menu'
/**
 * Where primary destinations sit on wide frames (`sidebar !== 'drawer'`). `'keys'`: a row of labelled keys under the
 * title bar (an icon over its word), with no sidebar, so the whole width is the work area's.
 */
export type FrameNav = 'sidebar' | 'rail' | 'tabs' | 'drawer' | 'keys'
/** Content surface: base page (`'paper'`) or sunken ground under a card feed (`'quiet'`). */
export type FrameGround = 'paper' | 'quiet'
/** Horizontal content measure, matching `Column`'s widths (`'page'`, `'prose'`) or full width (`'full'`). */
export type FrameMeasure = 'full' | 'page' | 'prose'

/** The height of the title bar: the thin caption of a classic desktop program (`'low'`), the toolkit's own (`'regular'`) or a roomy one (`'tall'`). */
export type FrameBar = 'low' | 'regular' | 'tall'
/** The corners of the window the frame fills: `'square'` 0px, `'soft'` 8px or `'round'` 14px. Only a host that clips the page to the window shows them. */
export type FrameWindow = 'square' | 'soft' | 'round'
/** What the foot of the window holds on wide frames: nothing, the app's status, the keys that work now, or both. */
export type FrameFoot = 'none' | 'status' | 'keys' | 'both'

/** Structural application frame carried by a Sigrid theme and consumed by `ThemeShell`. */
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
export type IconPackId = 'dreamdiver' | 'neotokyo' | 'xiox' | 'lucide' | 'tabler' | 'phosphor' | 'hugeicons' | 'remix'
