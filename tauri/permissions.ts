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
  /** `createNativeShare` through `tauri-plugin-sharesheet`, which shares text and a link (it has no command for a file). */
  share: ['sharesheet:allow-share-text'],
  /** `createNativeBiometric`: the fingerprint or face prompt (`tauri-plugin-biometric`, Android and iOS). */
  biometric: ['biometric:allow-authenticate', 'biometric:allow-status'],
  /** `useWindowState`: whether the window is focused, maximized or full screen (all in `core:default` too). */
  windowState: ['core:window:allow-is-maximized', 'core:window:allow-is-fullscreen', 'core:window:allow-is-focused', 'core:event:allow-listen', 'core:event:allow-unlisten'],
  /** `useCloseGuard`: Tauri closes the window itself once the page listens to the request, and `close()` after a confirm. */
  closeGuard: ['core:window:allow-destroy', 'core:event:allow-listen', 'core:event:allow-unlisten'],
  /** `useNativeFileDrop`: only listening, as the basics do. The window keeps `dragDropEnabled` on (Tauri's default). */
  fileDrop: ['core:event:allow-listen', 'core:event:allow-unlisten'],
  /** `useAppBadge` on Windows, where the count is a small picture over the taskbar button. */
  badgeOverlay: ['core:window:allow-set-overlay-icon', 'core:image:allow-new'],
  /** `createNativeNotifications` (`tauri-plugin-notification`). */
  notifications: ['notification:allow-is-permission-granted', 'notification:allow-request-permission', 'notification:allow-notify'],
  /** `createNativeOpener` (`tauri-plugin-opener`). Which links and paths it may open is narrowed with a scope in the capability. */
  opener: ['opener:allow-open-url', 'opener:allow-open-path', 'opener:allow-reveal-item-in-dir'],
  /** `useDeepLinks` (`tauri-plugin-deep-link`). */
  deepLinks: ['deep-link:allow-get-current', 'core:event:allow-listen', 'core:event:allow-unlisten'],
  /** `createNativeAutostart` (`tauri-plugin-autostart`). */
  autostart: ['autostart:allow-enable', 'autostart:allow-disable', 'autostart:allow-is-enabled'],
  /** `createNativeUpdater` (`tauri-plugin-updater`, and `tauri-plugin-process` to start again). */
  updater: ['updater:allow-check', 'updater:allow-download-and-install', 'process:allow-restart'],
  /** The toolkit's own plugin (`tauri-plugin-sigrid`, `SIGRID_PLUGIN`): system bars, first frame, accent, share sheet and insets. */
  sigrid: ['sigrid:default'],
} as const satisfies Record<
  string,
  readonly (
    | `core:${string}`
    | `haptics:${string}`
    | `dialog:${string}`
    | `clipboard-manager:${string}`
    | `sharesheet:${string}`
    | `biometric:${string}`
    | `notification:${string}`
    | `opener:${string}`
    | `deep-link:${string}`
    | `autostart:${string}`
    | `updater:${string}`
    | `process:${string}`
    | `sigrid:${string}`
  )[]
>
