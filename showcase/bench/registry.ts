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
  lightbox: () => import('./lightbox'),
  switch: () => import('./switch'),
  'sound-system': () => import('./sound-system'),
  'color-system': () => import('./color-system'),
  themes: () => import('./themes'),
  'app-shell': () => import('./app-shell'),
} as const satisfies Record<string, () => Promise<BenchModule>>

export type BenchPartId = keyof typeof BENCH_PARTS

export function isBenchPartId(value: string | null): value is BenchPartId {
  return value !== null && Object.prototype.hasOwnProperty.call(BENCH_PARTS, value)
}
