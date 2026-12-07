import { useSyncExternalStore } from 'react'

/** Narrow viewport threshold (860px, matching `--breakpoint-md` in `theme.css`) for phone pickers and narrow layouts; `AppShell` uses its own container width steps (620/850/1000px). */
export const NARROW = '(width < 860px)'
/** A finger, not a mouse: row swiping and the 44px sizes apply here. */
export const COARSE = '(pointer: coarse)'
/**
 * A short window: under 500px tall, a phone lying down or a window shrunk in height. The frame keeps its bars thin
 * there (the bottom bar is 44px); in classes it is the `short:` variant of theme.css.
 */
export const SHORT = '(height < 500px)'

/**
 * True if the media query holds now, and updates when it changes. Without `matchMedia` (tests in jsdom, server-side
 * rendering) it is always false: the usual version is drawn, the one for a wide window and a mouse.
 */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
      const media = window.matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  )
}

/** Phone: narrow screen and finger. This is where swipeable rows and capture from the «+» apply. */
export function usePhone(): boolean {
  const narrow = useMedia(NARROW)
  const coarse = useMedia(COARSE)
  return narrow && coarse
}
