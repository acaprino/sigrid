// Native OS share sheet and clipboard adapters, with zero static plugin imports. Never throw: a failure goes to
// `onError`, and the page's own way (`navigator.share`, `navigator.clipboard`) is tried after it.
// - Sharing takes one of two native routes. `command` names one command that takes the whole payload and answers when
//   the sheet has been handed over (`SIGRID_PLUGIN.share`, the toolkit's own plugin: text, a link and files, on
//   Android and iOS). Without it, text and a link go to `tauri-plugin-sharesheet` (`share_text`). That plugin has no
//   command for a file, and on a phone it never answers its call: so its call counts as handed over once it has not
//   been refused within `handoffMs`, and a file needs `command` or a `fileCommand` of the app's own.
// - On a computer there is no share sheet plugin: the webview's own `navigator.share` is used where it exists.
// - The clipboard goes through `tauri-plugin-clipboard-manager`, which needs no press of the person to read or write.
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
  /** Local file paths to share together (native Tauri mobile only, with `command`). */
  files?: readonly string[] | undefined
  /** Optional MIME type for the files (e.g. `'application/pdf'`, `'image/png'`). */
  mimeType?: string | undefined
}

export type NativeShareOptions = {
  /**
   * One native command for everything: it receives `{ text, title, url, files, mimeType }` and answers when the sheet
   * has been handed over. `SIGRID_PLUGIN.share` is the toolkit's own. Given, the two commands below are not used.
   */
  command?: string | undefined
  /** Native command for sharing text and a link. Default `'plugin:sharesheet|share_text'`. */
  textCommand?: string | undefined
  /** Native command of the app's own for sharing a local file path: it receives `{ file, title, mimeType }`. No default. */
  fileCommand?: string | undefined
  /** How long `textCommand` has to refuse before the sheet counts as handed over. Default `400` ms. */
  handoffMs?: number | undefined
  /** Fall back to `navigator.share` in a browser, on a computer, and after a native failure. Default `true`. */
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

const defined = (entries: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined))

/** Settles when `call` answers, or after `ms` without a refusal; a refusal that comes later goes to `late`. */
function handedOver(call: Promise<unknown>, ms: number, late: (error: unknown) => void): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let over = false
    const timer = setTimeout(() => {
      over = true
      resolve()
    }, ms)
    call.then(
      () => {
        clearTimeout(timer)
        if (!over) resolve()
      },
      (error: unknown) => {
        clearTimeout(timer)
        if (over) late(error)
        else reject(error)
      },
    )
  })
}

/** Creates a native OS share sheet adapter with automatic `navigator.share` fallback. */
export function createNativeShare(options: NativeShareOptions = {}): NativeShare {
  const tauri = apiOf(options.api)
  const fail = reporter(() => options.onError)
  const textCommand = options.textCommand ?? 'plugin:sharesheet|share_text'
  const allowFallback = options.fallback !== false

  const shareOnPage = async (payload: NativeSharePayload): Promise<boolean> => {
    if (!allowFallback || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
    const data = defined({ title: payload.title, text: payload.text, url: payload.url })
    if (Object.keys(data).length === 0) return false
    try {
      await navigator.share(data)
      return true
    } catch (error: unknown) {
      // User dismissal in Web Share raises AbortError: not a runtime failure.
      if (error instanceof DOMException && error.name === 'AbortError') return false
      fail('share', error)
      return false
    }
  }

  const shareNatively = async (payload: NativeSharePayload): Promise<boolean> => {
    const files = payload.files?.length ? [...payload.files] : payload.file ? [payload.file] : undefined
    if (options.command !== undefined) {
      const command = options.command
      if (!files && !payload.text && !payload.url) return false
      await run(() => tauri.invoke(command, defined({ text: payload.text, title: payload.title, url: payload.url, files, mimeType: payload.mimeType })))
      return true
    }
    if (files) {
      const fileCommand = options.fileCommand
      if (fileCommand === undefined) throw new Error('Sharing a file needs `command` (SIGRID_PLUGIN.share) or a `fileCommand`: tauri-plugin-sharesheet shares text only.')
      for (const file of files) await run(() => tauri.invoke(fileCommand, defined({ file, title: payload.title, mimeType: payload.mimeType })))
      return true
    }
    const combined = [payload.text, payload.url].filter(Boolean).join(' ')
    if (!combined) return false
    await handedOver(
      run(() => tauri.invoke(textCommand, defined({ text: combined, title: payload.title }))),
      options.handoffMs ?? 400,
      (error) => fail('share', error),
    )
    return true
  }

  return {
    async share(payload) {
      const host = readHost()
      // A computer has no share sheet behind these commands (the toolkit's plugin refuses there): the webview's own.
      const native = options.api !== undefined || (host.native && host.mobile)
      if (!native) return shareOnPage(payload)
      try {
        return await shareNatively(payload)
      } catch (error: unknown) {
        fail('share', error)
        // The page's own sheet carries words only: a share of files that failed is not passed off as one without them.
        if (payload.files?.length || payload.file) return false
        return shareOnPage(payload)
      }
    },
  }
}

export type NativeClipboardOptions = {
  /** Fall back to `navigator.clipboard` in a browser and after a native failure. Default `true`. */
  fallback?: boolean | undefined
  /** Where a refused or failed clipboard operation goes, as `'clipboard'`. */
  onError?: TauriErrorHandler | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

export type NativeClipboard = {
  /** Copies plain text via Tauri's clipboard plugin (or `navigator.clipboard`). */
  writeText(text: string): Promise<boolean>
  /** Reads plain text via Tauri's clipboard plugin (or `navigator.clipboard`). Returns `null` when unavailable or failed. */
  readText(): Promise<string | null>
}

/** Creates a native OS clipboard adapter (`tauri-plugin-clipboard-manager`) with automatic `navigator.clipboard` fallback. */
export function createNativeClipboard(options: NativeClipboardOptions = {}): NativeClipboard {
  const tauri = apiOf(options.api)
  const fail = reporter(() => options.onError)
  const allowFallback = options.fallback !== false
  const native = () => options.api !== undefined || readHost().native
  const page = () => (allowFallback && typeof navigator !== 'undefined' ? navigator.clipboard : undefined)

  return {
    async writeText(text) {
      if (native()) {
        try {
          await run(() => tauri.invoke('plugin:clipboard-manager|write_text', { text }))
          return true
        } catch (error: unknown) {
          fail('clipboard', error)
        }
      }
      const clipboard = page()
      if (!clipboard?.writeText) return false
      try {
        await clipboard.writeText(text)
        return true
      } catch (error: unknown) {
        fail('clipboard', error)
        return false
      }
    },
    async readText() {
      if (native()) {
        try {
          const result = await run(() => tauri.invoke('plugin:clipboard-manager|read_text'))
          return typeof result === 'string' ? result : null
        } catch (error: unknown) {
          fail('clipboard', error)
        }
      }
      const clipboard = page()
      if (!clipboard?.readText) return null
      try {
        return await clipboard.readText()
      } catch (error: unknown) {
        fail('clipboard', error)
        return null
      }
    },
  }
}
