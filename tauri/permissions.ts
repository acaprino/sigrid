// The permissions of Tauri 2 the entry's calls need, for the app's capability file (`src-tauri/capabilities/*.json`).
// The plain skeleton of an app grants `core:default`: it holds what only reads (whether the window is maximized, the
// double press that maximizes from the bar) and listening to events, but not the calls that change the window. The
// identifiers are those of Tauri's core permissions (https://v2.tauri.app/reference/acl/core-permissions/); a
// permission already in `core:default` is listed too, for a capability that does not grant it.
// A command of the app's own (Snap Layouts, a window theme through a command) needs no core permission: Tauri allows
// the app's commands to all its windows, unless the app narrows them with `AppManifest::commands` in its `build.rs`.

/** The permissions the entry needs: what the basics need, and what each opt-in adds to them. */
export const TAURI_PERMISSIONS = {
  /** `DRAG_REGION`, `useWindowControls` and `useZoom`. */
  basics: [
    'core:window:allow-start-dragging',
    'core:window:allow-internal-toggle-maximize',
    'core:window:allow-minimize',
    'core:window:allow-toggle-maximize',
    'core:window:allow-close',
    'core:window:allow-is-maximized',
    'core:event:allow-listen',
    'core:event:allow-unlisten',
    'core:webview:allow-set-webview-zoom',
  ],
  /** `useSnapLayouts`: nothing more of the core (it listens as the basics do); the app's own command and event. */
  snapLayouts: [],
  /** `useWindowTheme` through the window's `setTheme`; with a command of the app's own, nothing. */
  windowTheme: ['core:window:allow-set-theme'],
  /** Android Back listener (mobile plugin channel registration) and default root exit (Tauri 2.12+). */
  backNavigation: ['core:app:allow-register-listener', 'core:app:allow-remove-listener', 'core:app:allow-exit'],
  /** Default calls of `useHaptics`. Requires the native haptics plugin. */
  haptics: ['haptics:allow-selection-feedback', 'haptics:allow-impact-feedback', 'haptics:allow-notification-feedback'],
  /** Mobile native-first bundle for `TauriNative`: Android Back navigation (`useBackNavigation`) and haptics (`useHaptics`). */
  mobile: [
    'core:app:allow-register-listener',
    'core:app:allow-remove-listener',
    'core:app:allow-exit',
    'haptics:allow-selection-feedback',
    'haptics:allow-impact-feedback',
    'haptics:allow-notification-feedback',
  ],
  /** `createNativeDialogs`: the message and the question, and the open and save pickers. Requires the native dialog plugin. */
  dialogs: ['dialog:allow-message', 'dialog:allow-open', 'dialog:allow-save'],
  /** `useWindowReady` when revealing a hidden desktop window via `window.show()`. */
  windowReady: ['core:window:allow-show'],
  /** `useTaskbarProgress` and `useAppBadge`: taskbar/dock progress, icon badge and user attention. */
  chrome: [
    'core:window:allow-set-progress-bar',
    'core:window:allow-set-badge-count',
    'core:window:allow-set-badge-label',
    'core:window:allow-request-user-attention',
  ],
  /** `useNativeMenu` and `popupNativeMenu`: native OS menu bar and context popup (`@tauri-apps/api/menu`). */
  menu: ['core:menu:default'],
  /** `createNativeClipboard`: plain-text read/write through `tauri-plugin-clipboard-manager`. */
  clipboard: ['clipboard-manager:allow-read-text', 'clipboard-manager:allow-write-text'],
  /** `createNativeShare`: native iOS/Android share sheet through `tauri-plugin-sharesheet`. */
  share: ['sharesheet:allow-share-text', 'sharesheet:allow-share-file'],
  /** Native biometric authentication prompt (`tauri-plugin-biometric`, Android/iOS/macOS). */
  biometric: ['biometric:allow-authenticate', 'biometric:allow-status'],
} as const satisfies Record<
  string,
  readonly (
    | `core:${string}`
    | `haptics:${string}`
    | `dialog:${string}`
    | `clipboard-manager:${string}`
    | `sharesheet:${string}`
    | `biometric:${string}`
  )[]
>
