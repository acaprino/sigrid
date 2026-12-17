// The system's own services, each through its official Tauri plugin and `invoke`, with no static plugin import: an
// app that does not use one neither loads nor installs it. Every adapter never throws (a failure goes to `onError`,
// and the answer says it failed), takes an `api` to call instead of Tauri's, and outside Tauri does what a page can:
// - `createNativeNotifications` (`tauri-plugin-notification`): a notice of the system, for what happens while the
//   window is not looked at. In a browser it uses the page's own `Notification`. What the person does in the window
//   stays a Sigrid notice (`Toasts`).
// - `createNativeOpener` (`tauri-plugin-opener`): a link in the person's browser, a file in its program, a file shown
//   in its folder. In a browser a link opens in a new tab.
// - `createNativeBiometric` (`tauri-plugin-biometric`): the fingerprint or face prompt of a phone, before something
//   only its owner may see or do.
// - `createNativeAutostart` (`tauri-plugin-autostart`): the program starts when the person signs in to the computer.
// - `createNativeUpdater` (`tauri-plugin-updater`, with `tauri-plugin-process` to start again): looks for a new
//   release, downloads it telling how far it is, and restarts into it.
import { apiOf, reporter, run, type TauriApi, type TauriCall, type TauriErrorHandler } from './api'
import { readHost } from './host'

type AdapterOptions = {
  /** Where a refused or failed call goes. Without it a failure is dropped, never thrown. */
  onError?: TauriErrorHandler | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

const isNative = (options: AdapterOptions) => options.api !== undefined || readHost().native

/** Runs a native call and gives `fallback` when it fails, telling `onError` as `what`. */
function calling(options: AdapterOptions, what: TauriCall) {
  const tauri = apiOf(options.api)
  const fail = reporter(() => options.onError)
  return {
    tauri,
    fail,
    async ask<T>(command: string, args: Record<string, unknown> | undefined, fallback: T, read: (answer: unknown) => T = (answer) => answer as T): Promise<T> {
      try {
        return read(await run(() => tauri.invoke(command, args)))
      } catch (error: unknown) {
        fail(what, error)
        return fallback
      }
    },
  }
}

/** A notice of the system. */
export type NativeNotification = {
  /** The first line, in bold. */
  title: string
  /** What happened, in a sentence. */
  body?: string | undefined
  /** A number of the app's own, to replace or cancel the notice later. */
  id?: number | undefined
  /** An Android channel made by the app, or the default one. */
  channelId?: string | undefined
  /** Do not play the system's sound. */
  silent?: boolean | undefined
}

export type NativeNotificationsOptions = AdapterOptions

export type NativeNotifications = {
  /** Whether the person has allowed notices; `null` while they have not been asked. */
  granted(): Promise<boolean | null>
  /** Asks the person once, with the system's own question. Resolves whether notices are allowed now. */
  request(): Promise<boolean>
  /** Shows a notice. Resolves `false` when notices are not allowed or the call failed. Never asks by itself. */
  send(notification: NativeNotification): Promise<boolean>
}

/** Creates the system's notices adapter (`tauri-plugin-notification`, or the page's `Notification` in a browser). */
export function createNativeNotifications(options: NativeNotificationsOptions = {}): NativeNotifications {
  const { ask, fail } = calling(options, 'notification')
  const page = () => (typeof Notification === 'undefined' ? undefined : Notification)
  const pageGranted = (): boolean | null => {
    const permission = page()?.permission
    return permission === 'granted' ? true : permission === 'denied' ? false : null
  }
  const granted = (): Promise<boolean | null> =>
    isNative(options)
      ? ask<boolean | null>('plugin:notification|is_permission_granted', undefined, false, (answer) => (typeof answer === 'boolean' ? answer : null))
      : Promise.resolve(page() ? pageGranted() : false)

  return {
    granted,
    async request() {
      if (isNative(options)) return ask('plugin:notification|request_permission', undefined, false, (answer) => answer === 'granted')
      const own = page()
      if (!own) return false
      try {
        return (await own.requestPermission()) === 'granted'
      } catch (error: unknown) {
        fail('notification', error)
        return false
      }
    },
    async send(notification) {
      if ((await granted()) !== true) return false
      if (isNative(options)) return ask('plugin:notification|notify', { options: notification }, false, () => true)
      const own = page()
      if (!own) return false
      try {
        new own(notification.title, {
          ...(notification.body !== undefined ? { body: notification.body } : {}),
          ...(notification.silent !== undefined ? { silent: notification.silent } : {}),
        })
        return true
      } catch (error: unknown) {
        fail('notification', error)
        return false
      }
    },
  }
}

export type NativeOpenerOptions = AdapterOptions

export type NativeOpener = {
  /** Opens a link in the person's browser (or in `program`). In a browser: a new tab. */
  openUrl(url: string, program?: string): Promise<boolean>
  /** Opens a file or a folder with the program the system has for it (or with `program`). Tauri only. */
  openPath(path: string, program?: string): Promise<boolean>
  /** Shows files in the system's file manager, selected. Tauri on a computer only. */
  reveal(paths: string | readonly string[]): Promise<boolean>
}

/** Creates the adapter that hands links and files to the system (`tauri-plugin-opener`). */
export function createNativeOpener(options: NativeOpenerOptions = {}): NativeOpener {
  const { ask } = calling(options, 'opener')
  const sent = () => true
  return {
    async openUrl(url, program) {
      if (isNative(options)) return ask('plugin:opener|open_url', { url, ...(program !== undefined ? { with: program } : {}) }, false, sent)
      if (typeof window === 'undefined' || typeof window.open !== 'function') return false
      window.open(url, '_blank', 'noopener,noreferrer')
      return true
    },
    async openPath(path, program) {
      if (!isNative(options)) return false
      return ask('plugin:opener|open_path', { path, ...(program !== undefined ? { with: program } : {}) }, false, sent)
    },
    async reveal(paths) {
      if (!isNative(options)) return false
      return ask('plugin:opener|reveal_item_in_dir', { paths: typeof paths === 'string' ? [paths] : [...paths] }, false, sent)
    },
  }
}

/** What the device can check, as `tauri-plugin-biometric` reports it. */
export type NativeBiometricStatus = {
  /** A fingerprint or a face is enrolled and can be asked for now. */
  readonly isAvailable: boolean
  /** `0` none, `1` Touch ID or a fingerprint, `2` Face ID or a face, `3` iris. */
  readonly biometryType: number
  /** Why it is not available, in the system's words. */
  readonly error?: string | undefined
  readonly errorCode?: string | undefined
}

export type NativeBiometricPrompt = {
  /** Let the person use the device's PIN, pattern or password instead. */
  allowDeviceCredential?: boolean | undefined
  /** Label of the button that gives up (Android). */
  cancelTitle?: string | undefined
  /** Label of the button for the device's password (iOS). */
  fallbackTitle?: string | undefined
  /** Title of the prompt (Android). */
  title?: string | undefined
  /** Second line of the prompt (Android). */
  subtitle?: string | undefined
  /** Ask the person to confirm after a face is recognised (Android). */
  confirmationRequired?: boolean | undefined
}

export type NativeBiometricOptions = AdapterOptions

export type NativeBiometric = {
  /** What the device can check. Outside Tauri, or when the call fails: not available. */
  status(): Promise<NativeBiometricStatus>
  /** Asks for the fingerprint or the face, saying why. Resolves `true` only when the person was recognised. */
  authenticate(reason: string, prompt?: NativeBiometricPrompt): Promise<boolean>
}

const NO_BIOMETRY: NativeBiometricStatus = { isAvailable: false, biometryType: 0 }

/** Creates the fingerprint and face prompt adapter (`tauri-plugin-biometric`, Android and iOS). */
export function createNativeBiometric(options: NativeBiometricOptions = {}): NativeBiometric {
  const { ask } = calling(options, 'biometric')
  return {
    async status() {
      if (!isNative(options)) return NO_BIOMETRY
      return ask<NativeBiometricStatus>('plugin:biometric|status', undefined, NO_BIOMETRY, (answer) =>
        typeof answer === 'object' && answer !== null && typeof (answer as NativeBiometricStatus).isAvailable === 'boolean' ? (answer as NativeBiometricStatus) : NO_BIOMETRY,
      )
    },
    async authenticate(reason, prompt) {
      if (!isNative(options)) return false
      return ask('plugin:biometric|authenticate', { reason, ...prompt }, false, () => true)
    },
  }
}

export type NativeAutostartOptions = AdapterOptions

export type NativeAutostart = {
  /** Whether the program starts when the person signs in. `false` outside Tauri or when the call fails. */
  isEnabled(): Promise<boolean>
  /** Turns starting at sign-in on or off. Resolves whether the change was made. */
  set(enabled: boolean): Promise<boolean>
}

/** Creates the start-at-sign-in adapter (`tauri-plugin-autostart`, on a computer). */
export function createNativeAutostart(options: NativeAutostartOptions = {}): NativeAutostart {
  const { ask } = calling(options, 'autostart')
  return {
    async isEnabled() {
      if (!isNative(options)) return false
      return ask('plugin:autostart|is_enabled', undefined, false, (answer) => answer === true)
    },
    async set(enabled) {
      if (!isNative(options)) return false
      return ask(enabled ? 'plugin:autostart|enable' : 'plugin:autostart|disable', undefined, false, () => true)
    },
  }
}

/** How far a download is: the bytes received, and the whole when the server says it. */
export type NativeUpdateProgress = {
  readonly downloaded: number
  readonly total: number | undefined
  /** From 0 to 100, or `undefined` while the whole is not known. */
  readonly percent: number | undefined
}

/** A release newer than the one running. */
export type NativeUpdate = {
  readonly version: string
  readonly currentVersion: string
  /** When it was published, if the server says it. */
  readonly date?: string | undefined
  /** Its notes, if the server gives them. */
  readonly notes?: string | undefined
  /**
   * Downloads and installs it, calling `onProgress` as the bytes arrive. Resolves `true` when it is installed; on
   * Windows the program ends by itself to run the installer. Then `restart()` starts the new one.
   */
  install(onProgress?: (progress: NativeUpdateProgress) => void): Promise<boolean>
  /** Lets go of the update without installing it. */
  dismiss(): Promise<void>
}

export type NativeUpdaterOptions = AdapterOptions

export type NativeUpdater = {
  /** Looks for a release newer than the one running. `null` when there is none, outside Tauri, or when the call fails. */
  check(): Promise<NativeUpdate | null>
  /** Starts the program again (`tauri-plugin-process`), into the release just installed. */
  restart(): Promise<boolean>
}

type UpdateMetadata = { rid: number; version: string; currentVersion: string; date?: string | null; body?: string | null }
type DownloadEvent = { event: 'Started'; data: { contentLength?: number | null } } | { event: 'Progress'; data: { chunkLength: number } } | { event: 'Finished' }

const isMetadata = (answer: unknown): answer is UpdateMetadata =>
  typeof answer === 'object' && answer !== null && typeof (answer as UpdateMetadata).rid === 'number' && typeof (answer as UpdateMetadata).version === 'string'

/** Creates the in-app update adapter (`tauri-plugin-updater` and `tauri-plugin-process`, on a computer). */
export function createNativeUpdater(options: NativeUpdaterOptions = {}): NativeUpdater {
  const { ask, tauri, fail } = calling(options, 'updater')
  return {
    async check() {
      if (!isNative(options)) return null
      const metadata = await ask<UpdateMetadata | null>('plugin:updater|check', {}, null, (answer) => (isMetadata(answer) ? answer : null))
      if (!metadata) return null
      return {
        version: metadata.version,
        currentVersion: metadata.currentVersion,
        ...(metadata.date ? { date: metadata.date } : {}),
        ...(metadata.body ? { notes: metadata.body } : {}),
        async install(onProgress) {
          let downloaded = 0
          let total: number | undefined
          const told = (event: DownloadEvent) => {
            if (event.event === 'Started') total = event.data.contentLength ?? undefined
            else if (event.event === 'Progress') downloaded += event.data.chunkLength
            else if (total !== undefined) downloaded = total
            onProgress?.({ downloaded, total, percent: total ? Math.min(100, Math.round((downloaded / total) * 100)) : undefined })
          }
          try {
            if (!tauri.channel) throw new Error('The updater needs a channel to report the download (`api.channel`).')
            const onEvent = await tauri.channel<DownloadEvent>(told)
            await run(() => tauri.invoke('plugin:updater|download_and_install', { onEvent, rid: metadata.rid }))
            return true
          } catch (error: unknown) {
            fail('updater', error)
            return false
          }
        },
        async dismiss() {
          await ask('plugin:resources|close', { rid: metadata.rid }, undefined, () => undefined)
        },
      }
    },
    async restart() {
      if (!isNative(options)) return false
      return ask('plugin:process|restart', undefined, false, () => true)
    },
  }
}
