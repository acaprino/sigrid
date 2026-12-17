// Native OS share sheet and clipboard adapters: call Tauri's mobile sharesheet (`tauri-plugin-sharesheet`) and
// clipboard (`tauri-plugin-clipboard-manager`) plugins through `invoke` with zero static plugin imports, and fall back
// cleanly to `navigator.share` / `navigator.clipboard` in a browser. Never throw: failures report to `onError`.
import { apiOf, reporter, run, type TauriApi, type TauriErrorHandler } from './api'
import { readHost } from './host'

/** Content passed to the native OS share sheet (iOS UIActivityViewController, Android Sharesheet, or Web Share). */
export type NativeSharePayload = {
  /** Text to share. */
  text?: string | undefined
  /** Optional title or subject line. */
  title?: string | undefined
  /** Optional URL to share. */
  url?: string | undefined
  /** Optional local file path (native Tauri mobile only). */
  file?: string | undefined
  /** Optional MIME type for `file` (e.g. `'application/pdf'`, `'image/png'`). */
  mimeType?: string | undefined
}

export type NativeShareOptions = {
  /** Native command for sharing text/URL. Default `'plugin:sharesheet|share_text'`. */
  textCommand?: string | undefined
  /** Native command for sharing a local file path. Default `'plugin:sharesheet|share_file'`. */
  fileCommand?: string | undefined
  /** Fall back to `navigator.share` in browsers. Default `true`. */
  fallback?: boolean | undefined
  /** Where a refused or failed share goes, as `'share'`. */
  onError?: TauriErrorHandler | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

export type NativeShare = {
  /** Opens the OS share sheet. Resolves `true` if handed off, `false` when unavailable, cancelled or failed. */
  share(payload: NativeSharePayload): Promise<boolean>
}

/** Creates a native OS share sheet adapter with automatic browser `navigator.share` fallback. */
export function createNativeShare(options: NativeShareOptions = {}): NativeShare {
  const tauri = apiOf(options.api)
  const fail = reporter(() => options.onError)
  const textCommand = options.textCommand ?? 'plugin:sharesheet|share_text'
  const fileCommand = options.fileCommand ?? 'plugin:sharesheet|share_file'
  const allowFallback = options.fallback !== false

  return {
    async share(payload) {
      const useNative = options.api !== undefined || readHost().native
      if (useNative) {
        try {
          if (payload.file) {
            await run(() =>
              tauri.invoke(fileCommand, {
                file: payload.file,
                ...(payload.title !== undefined ? { title: payload.title } : {}),
                ...(payload.mimeType !== undefined ? { mimeType: payload.mimeType } : {}),
              }),
            )
            return true
          }
          const combined = [payload.text, payload.url].filter(Boolean).join(payload.text && payload.url ? ' ' : '')
          if (!combined) return false
          await run(() =>
            tauri.invoke(textCommand, {
              text: combined,
              ...(payload.title !== undefined ? { title: payload.title } : {}),
            }),
          )
          return true
        } catch (error: unknown) {
          fail('share', error)
          return false
        }
      }
      if (!allowFallback || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
      try {
        await navigator.share({
          ...(payload.title !== undefined ? { title: payload.title } : {}),
          ...(payload.text !== undefined ? { text: payload.text } : {}),
          ...(payload.url !== undefined ? { url: payload.url } : {}),
        })
        return true
      } catch (error: unknown) {
        // User dismissal in Web Share raises AbortError: not a runtime failure.
        if (error instanceof DOMException && error.name === 'AbortError') return false
        fail('share', error)
        return false
      }
    },
  }
}

export type NativeClipboardOptions = {
  /** Fall back to `navigator.clipboard` in browsers. Default `true`. */
  fallback?: boolean | undefined
  /** Where a refused or failed clipboard operation goes, as `'clipboard'`. */
  onError?: TauriErrorHandler | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

export type NativeClipboard = {
  /** Copies plain text via Tauri's clipboard plugin (or `navigator.clipboard` in browsers). */
  writeText(text: string): Promise<boolean>
  /** Reads plain text via Tauri's clipboard plugin (or `navigator.clipboard` in browsers). Returns `null` when unavailable or failed. */
  readText(): Promise<string | null>
}

/** Creates a native OS clipboard adapter (`tauri-plugin-clipboard-manager`) with automatic browser fallback. */
export function createNativeClipboard(options: NativeClipboardOptions = {}): NativeClipboard {
  const tauri = apiOf(options.api)
  const fail = reporter(() => options.onError)
  const allowFallback = options.fallback !== false

  return {
    async writeText(text) {
      const useNative = options.api !== undefined || readHost().native
      if (useNative) {
        try {
          await run(() => tauri.invoke('plugin:clipboard-manager|write_text', { text }))
          return true
        } catch (error: unknown) {
          fail('clipboard', error)
          return false
        }
      }
      if (!allowFallback || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch (error: unknown) {
        fail('clipboard', error)
        return false
      }
    },
    async readText() {
      const useNative = options.api !== undefined || readHost().native
      if (useNative) {
        try {
          const result = await run(() => tauri.invoke('plugin:clipboard-manager|read_text'))
          return typeof result === 'string' ? result : null
        } catch (error: unknown) {
          fail('clipboard', error)
          return null
        }
      }
      if (!allowFallback || typeof navigator === 'undefined' || !navigator.clipboard?.readText) return null
      try {
        return await navigator.clipboard.readText()
      } catch (error: unknown) {
        fail('clipboard', error)
        return null
      }
    },
  }
}
