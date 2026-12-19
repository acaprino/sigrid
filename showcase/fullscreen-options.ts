// Names shared by the live navigation sample, test bench and editor export.
import type { FullscreenMenuLayout, FullscreenMenuTransition } from '../src/layout'

export const MENU_LAYOUTS = [
  ['list', 'List'], ['big-type', 'Big type'], ['grid', 'Tile grid'],
] as const satisfies readonly [FullscreenMenuLayout, string][]

export const MENU_TRANSITIONS = [
  ['circle-reveal', 'Circle reveal'], ['curtain', 'Curtain drop'], ['blinds', 'Blinds'],
  ['push-back', 'Push back'], ['liquid', 'Liquid blob'], ['pill-expand', 'Pill expand'],
] as const satisfies readonly [FullscreenMenuTransition, string][]
