// Marks the document root when running inside a Tauri desktop or mobile host (`data-tauri` and `data-platform`), so
// Sigrid's stylesheet locks document overscroll (`overscroll-behavior: none`) and lets native host styles adapt without
// loading anything of `@tauri-apps/api`. Safe in a browser and on a server: outside Tauri it leaves the root untouched.
import { useLayoutEffect, useRef } from 'react'
import { readHost, readPlatform, type HostPlatform, type TauriHost } from './host'

export type NativeHostOptions = {
  /** Override whether the root markers are applied. Default: `readHost().native`. */
  enabled?: boolean | undefined
  /** Override the platform written to `data-platform`. Default: `readPlatform()`. */
  platform?: HostPlatform | undefined
  /** Element to stamp with `data-tauri` and `data-platform`. Default: `document.documentElement`. */
  target?: HTMLElement | null | undefined
}

export type NativeHostState = {
  readonly host: TauriHost
  readonly platform: HostPlatform
}

const ATTRIBUTES = ['data-native-host', 'data-tauri', 'data-platform'] as const
type Mount = { platform: HostPlatform }
const mounts = new WeakMap<HTMLElement, { entries: Mount[]; previous: (string | null)[] }>()

/**
 * Stamps `data-native-host`, `data-tauri` and `data-platform` on `document.documentElement` while running in Tauri,
 * locking root overscroll via `theme.css`. The last mounted marker determines the platform.
 */
export function useNativeHost(options: NativeHostOptions = {}): NativeHostState {
  const host = readHost()
  const platform = options.platform ?? readPlatform()
  const enabled = options.enabled ?? host.native
  const target = options.target === undefined && typeof document !== 'undefined' ? document.documentElement : options.target
  const current = useRef<Mount | null>(null)

  useLayoutEffect(() => {
    if (!enabled || !target) return
    let state = mounts.get(target)
    if (!state) {
      state = { entries: [], previous: ATTRIBUTES.map((attribute) => target.getAttribute(attribute)) }
      mounts.set(target, state)
      target.setAttribute('data-native-host', '')
      target.setAttribute('data-tauri', '')
    }
    const entry: Mount = { platform: 'web' }
    state.entries.push(entry)
    current.current = entry
    return () => {
      current.current = null
      const { entries, previous } = state
      const wasTop = entries[entries.length - 1] === entry
      entries.splice(entries.indexOf(entry), 1)
      const top = entries[entries.length - 1]
      if (top) {
        if (wasTop) target.setAttribute('data-platform', top.platform)
        return
      }
      mounts.delete(target)
      ATTRIBUTES.forEach((attribute, index) => {
        const value = previous[index]
        if (value == null) target.removeAttribute(attribute)
        else target.setAttribute(attribute, value)
      })
    }
  }, [enabled, target])

  useLayoutEffect(() => {
    const entry = current.current
    const entries = target && mounts.get(target)?.entries
    if (!entry || !target || !entries) return
    entry.platform = platform
    if (entries[entries.length - 1] === entry) target.setAttribute('data-platform', platform)
  }, [enabled, target, platform])

  return { host, platform }
}
