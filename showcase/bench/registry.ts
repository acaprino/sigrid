// Lazy registry of isolated component and system benches for Playwright E2E suites.
import type * as React from 'react'

export type BenchModule = { default: React.ComponentType }

export const BENCH_PARTS = {
  button: () => import('./button'),
  combobox: () => import('./combobox'),
  dialog: () => import('./dialog'),
  select: () => import('./select'),
  'date-field': () => import('./date-field'),
  'searchable-select': () => import('./searchable-select'),
  'emoji-picker': () => import('./emoji-picker'),
  lightbox: () => import('./lightbox'),
  switch: () => import('./switch'),
  swatches: () => import('./swatches'),
  progress: () => import('./progress'),
  checkbox: () => import('./checkbox'),
  'radio-group': () => import('./radio-group'),
  'input-textarea': () => import('./input-textarea'),
  slider: () => import('./slider'),
  'pin-input': () => import('./pin-input'),
  'slide-to-confirm': () => import('./slide-to-confirm'),
  tabs: () => import('./tabs'),
  'toggle-group': () => import('./toggle-group'),
  'form-field': () => import('./form-field'),
  'chips-input': () => import('./chips-input'),
  card: () => import('./card'),
  'dropdown-menu': () => import('./dropdown-menu'),
  'popover-tooltip': () => import('./popover-tooltip'),
  sheet: () => import('./sheet'),
  'confirm-dialog': () => import('./confirm-dialog'),
  toasts: () => import('./toasts'),
  'speed-dial': () => import('./speed-dial'),
  'disclosure-controls': () => import('./disclosure-controls'),
  'feedback-status': () => import('./feedback-status'),
  'document-tabs': () => import('./document-tabs'),
  'day-strip': () => import('./day-strip'),
  'sidebar-rail-drawer': () => import('./sidebar-rail-drawer'),
  'toolbar-menubar': () => import('./toolbar-menubar'),
  'ribbon-tool-rail': () => import('./ribbon-tool-rail'),
  'split-pane': () => import('./split-pane'),
  'nav-controls': () => import('./nav-controls'),
  'tactile-controls': () => import('./tactile-controls'),
  media: () => import('./media'),
  'lists-tree': () => import('./lists-tree'),
  charts: () => import('./charts'),
  article: () => import('./article'),
  'code-box': () => import('./code-box'),
  'sound-system': () => import('./sound-system'),
  'color-system': () => import('./color-system'),
  themes: () => import('./themes'),
  'app-shell': () => import('./app-shell'),
  'motion-system': () => import('./motion-system'),
  'typography-system': () => import('./typography-system'),
  'icons-system': () => import('./icons-system'),
} as const satisfies Record<string, () => Promise<BenchModule>>

export type BenchPartId = keyof typeof BENCH_PARTS

export function isBenchPartId(value: string | null): value is BenchPartId {
  return value !== null && Object.prototype.hasOwnProperty.call(BENCH_PARTS, value)
}
