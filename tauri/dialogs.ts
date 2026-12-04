// The windows of the operating system that a Tauri app asks for, from the page's side: a message, a simple question,
// the choice of files or a folder to open and of where to save. They are the system's own (Windows' message box and
// file dialogs, macOS's alert and panels, GTK's dialogs), drawn by Tauri's dialog plugin (`tauri-plugin-dialog`, which
// the app's native side registers), and called through its commands (`plugin:dialog|message`, `|open`, `|save`), so
// the entry adds no dependency.
// Only where the system's window is the right one: what is only said, a question whose answer can be taken back, and
// files. A form, a list to choose from and the question before what cannot be undone stay Sigrid's `Dialog` and
// `ConfirmDialog` (the focus starts on Cancel, the button that destroys is red, the window waits while it is done),
// and so does every window of an app in a browser, where these calls are not made (`readHost().native`).

import { apiOf, reporter, run, type TauriApi, type TauriErrorHandler } from './api'

/** How a message looks: the system's icon for it. */
export type NativeDialogKind = 'info' | 'warning' | 'error'

export type NativeMessageOptions = {
  /** The title of the window; absent, the app's name. */
  title?: string | undefined
  kind?: NativeDialogKind | undefined
  /** The word of the one button; absent, the system's («OK»). */
  closeLabel?: string | undefined
}

export type NativeAskOptions = {
  title?: string | undefined
  kind?: NativeDialogKind | undefined
  /** The verb of what the answer yes does, on its button («Reload the file»): never «OK» or «Yes». */
  confirmLabel: string
  /** The word of the button that does nothing. Absent: «Cancel». */
  cancelLabel?: string | undefined
}

/** A kind of file a picker shows: its name and its extensions without the dot (`{ name: 'Images', extensions: ['png', 'jpg'] }`). */
export type NativeFileFilter = { name: string; extensions: string[] }

export type NativeOpenOptions = {
  title?: string | undefined
  filters?: NativeFileFilter[] | undefined
  /** The folder, or the file, the picker opens on. */
  defaultPath?: string | undefined
  /** Choose folders, not files (not on a phone). */
  directory?: boolean | undefined
  /** More than one. */
  multiple?: boolean | undefined
}

export type NativeSaveOptions = {
  title?: string | undefined
  filters?: NativeFileFilter[] | undefined
  /** The folder it opens on, or the name it proposes for the file. */
  defaultPath?: string | undefined
}

export type NativeDialogsOptions = {
  /** What is called in place of Tauri (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
  /** A refused or failed call (the plugin missing, a permission not granted), as `'dialog'`. The call answers as cancelled. */
  onError?: TauriErrorHandler | undefined
}

/** The system's windows. Each waits for the person and never throws: a call that fails answers as if cancelled. */
export type NativeDialogs = {
  /** Says something, with one button, and waits until it is closed. */
  message(text: string, options?: NativeMessageOptions): Promise<void>
  /** Asks a question that can be taken back: `true` when the person pressed `confirmLabel`. */
  ask(text: string, options: NativeAskOptions): Promise<boolean>
  /** The paths of the files or the folders chosen; none when the person cancels. */
  open(options?: NativeOpenOptions): Promise<string[]>
  /** The path to save to; `null` when the person cancels. */
  save(options?: NativeSaveOptions): Promise<string | null>
}

const CANCEL = 'Cancel'

/** The system's message, question, open and save windows, through Tauri's dialog plugin. */
export function createNativeDialogs({ api, onError }: NativeDialogsOptions = {}): NativeDialogs {
  const tauri = apiOf(api)
  const fail = reporter(() => onError)
  const call = <T>(command: string, args: Record<string, unknown>, cancelled: T, read: (answer: unknown) => T): Promise<T> =>
    run(() => tauri.invoke(command, args)).then(read, (error: unknown) => {
      fail('dialog', error)
      return cancelled
    })
  return {
    message: (text, options = {}) =>
      call(
        'plugin:dialog|message',
        { message: text, title: options.title, kind: options.kind, buttons: options.closeLabel ? { OkCustom: options.closeLabel } : undefined },
        undefined,
        () => undefined,
      ),
    ask: (text, options) => {
      const cancel = options.cancelLabel ?? CANCEL
      return call(
        'plugin:dialog|message',
        { message: text, title: options.title, kind: options.kind, buttons: { OkCancelCustom: [options.confirmLabel, cancel] } },
        false,
        // The plugin answers with the word of the button pressed.
        (answer) => answer === options.confirmLabel && options.confirmLabel !== cancel,
      )
    },
    open: (options = {}) =>
      call('plugin:dialog|open', { options: { ...options } }, [], (answer) =>
        typeof answer === 'string' ? [answer] : Array.isArray(answer) ? answer.filter((path): path is string => typeof path === 'string') : [],
      ),
    save: (options = {}) => call('plugin:dialog|save', { options: { ...options } }, null, (answer) => (typeof answer === 'string' ? answer : null)),
  }
}
