// The `./tauri` entry of the package: the toolkit's window parts wired to a Tauri window, from the page's side. It is
// apart from the toolkit's source (`src/` knows nothing of a shell) and from its main entry: an app that runs only in a
// browser never imports it. `@tauri-apps/api` is an optional peer, imported only inside the functions, the first time
// one acts: a page in a browser that imports this entry calls and loads nothing of Tauri.
// - `TauriNative` and `useTauriNative`: zero-config root bridge combining `useNativeHost`, `useBackNavigation`,
//   auto-subscribed mobile `useHaptics`, mobile system-bars theme sync (`set_system_bars`), optional first-paint
//   `useWindowReady` (`ready`) and optional native desktop menu bar sync (`nativeMenu`).
// - `readHost()` and `readPlatform()`: in a Tauri window or not, on a phone or a computer, which OS (`ios`, `android`, `macos`, `windows`, `linux`, `web`).
// - `useNativeHost`: stamps `data-native-host`, `data-tauri` and `data-platform` on the root, so `theme.css` locks
//   document overscroll and page zoom, keeps the arrow cursor on controls and stops pictures and links from being
//   dragged out as ghosts.
// - `useWindowReady`: reveals a hidden desktop window (`visible: false`) or releases a mobile native splash screen (`app_ready`) after first paint.
// - `useTaskbarProgress` and `useAppBadge`: taskbar/dock progress bar, completion attention and app icon badge count.
// - `useSystemAccent`: reads and observes the host OS accent colour (`#rrggbb`) for `colorPalette` / `extendTheme`.
// - `useNativeMenu` and `popupNativeMenu`: mirrors `CommandsProvider` into the native OS menu bar (on macOS around
//   the menus every program has there, `withStandardMenus`) and opens native context menus.
// - `createNativeShare` and `createNativeClipboard`: native OS share sheet and clipboard adapters with browser fallbacks.
// - `useBackNavigation`: LIFO back handler stack wired to Android's hardware/gesture back button (`onBackButtonPress`), closing open overlays first.
// - `useHaptics` and `useInteractionFeedback`: forward semantic interaction events to Tauri mobile haptics or a native command.
// - `DRAG_REGION`: the attribute for `TitleBar dragProps`.
// - `useWindowControls`: the props of `WindowControls` (the three buttons, and whether the window is maximized).
// - `useZoom` and `createZoom`: Ctrl with + - 0 and the wheel, 50% to 200%, kept on the machine.
// - Opt-in, with the names the app's native side uses: `useSnapLayouts` (Windows 11's layouts over the maximize button)
//   and `useWindowTheme` (the scheme the page draws, told to the window or a mobile status-bar command).
// - Opt-in, with Tauri's dialog plugin: `createNativeDialogs`, the system's own windows for a message, a question that
//   can be taken back, and the files or the folder to open and where to save (forms and irreversible questions stay
//   Sigrid's `Dialog` and `ConfirmDialog`).
// - `useWindowState`: marks the window's focus, maximized and full-screen state on the root, so the bar goes quiet in
//   an inactive window, a window that fills the screen has square corners and macOS's own buttons keep their room.
// - `useCloseGuard`, `useNativeFileDrop` and `useDeepLinks`: a close asked while work would be lost, files dropped on
//   the window from the system, and the links that opened the app.
// - Opt-in, each with its official plugin: `createNativeNotifications`, `createNativeOpener`, `createNativeBiometric`,
//   `createNativeAutostart` and `createNativeUpdater`.
// - `SIGRID_PLUGIN`: the commands of the toolkit's own native plugin (`tauri-plugin-sigrid`: system bars, first
//   frame, accent, share sheet, insets), which `<TauriNative plugin />` and `createNativeShare` take.
// - `TAURI_PERMISSIONS`: what to grant in the app's capability file.
// A refused or failed call goes to the `onError` the app gives, never into an unhandled rejection. Each part takes an
// `api` to call instead of Tauri's (a fake window in a test). The native skeleton of an app (its Rust side, its
// config, its capabilities) is the tauri-app-builder plugin's; what every app would write the same way on the native
// side is the crate `tauri-plugin-sigrid` (`crates/tauri-plugin-sigrid`), which an app adds to that skeleton.
export {
  tauriApi,
  type TauriApi,
  type TauriBackPayload,
  type TauriCall,
  type TauriCloseRequest,
  type TauriDragDropPayload,
  type TauriErrorHandler,
  type TauriMenuHandle,
  type TauriMenuItem,
  type TauriMenuPosition,
  type TauriPredefinedMenuItem,
  type TauriProgressBarState,
  type TauriProgressBarStatus,
  type TauriRgbaImage,
  type TauriUserAttention,
  type TauriWebview,
  type TauriWindow,
  type Unlisten,
} from './api'
export {
  drawBadgeOverlay,
  useAppBadge,
  useTaskbarProgress,
  type AppBadgeOptions,
  type TaskbarProgressOptions,
} from './chrome'
export {
  createNativeDialogs,
  type NativeAskOptions,
  type NativeDialogKind,
  type NativeDialogs,
  type NativeDialogsOptions,
  type NativeFileFilter,
  type NativeMessageOptions,
  type NativeOpenOptions,
  type NativeSaveOptions,
} from './dialogs'
export { useBackNavigation, type BackNavigationHandler, type BackNavigationOptions } from './back'
export { DRAG_REGION, readHost, readPlatform, type HostPlatform, type TauriHost } from './host'
export {
  DEFAULT_FEEDBACK_KINDS,
  TAURI_HAPTIC_MAP,
  mapHapticEvent,
  useHaptics,
  useInteractionFeedback,
  type HapticCall,
  type HapticsOptions,
  type InteractionFeedbackEvent,
  type InteractionFeedbackOptions,
} from './interaction'
export {
  buildMenuItemsFromCommands,
  formatTauriAccelerator,
  popupNativeMenu,
  useNativeMenu,
  withStandardMenus,
  type BuildNativeMenuOptions,
  type NativeMenuCommand,
  type NativeMenuOptions,
  type PopupNativeMenuOptions,
  type StandardMenuOptions,
} from './menu'
export { TauriNative, useTauriNative, type TauriNativeOptions, type TauriNativeProps } from './native'
export { useNativeHost, type NativeHostOptions, type NativeHostState } from './native-host'
export { TAURI_PERMISSIONS } from './permissions'
export { SIGRID_PLUGIN, type NativeInsets } from './plugin'
export { DEFAULT_READY_COMMAND, useWindowReady, type WindowReadyOptions } from './ready'
export {
  createNativeClipboard,
  createNativeShare,
  type NativeClipboard,
  type NativeClipboardOptions,
  type NativeShare,
  type NativeShareOptions,
  type NativeSharePayload,
} from './share'
export { useSnapLayouts, type CaptionRect, type SnapLayoutsOptions, type SnapLayoutsWiring } from './snap-layouts'
export {
  createNativeAutostart,
  createNativeBiometric,
  createNativeNotifications,
  createNativeOpener,
  createNativeUpdater,
  type NativeAutostart,
  type NativeAutostartOptions,
  type NativeBiometric,
  type NativeBiometricOptions,
  type NativeBiometricPrompt,
  type NativeBiometricStatus,
  type NativeNotification,
  type NativeNotifications,
  type NativeNotificationsOptions,
  type NativeOpener,
  type NativeOpenerOptions,
  type NativeUpdate,
  type NativeUpdateProgress,
  type NativeUpdater,
  type NativeUpdaterOptions,
} from './system'
export {
  DEFAULT_SYSTEM_ACCENT_COMMAND,
  DEFAULT_SYSTEM_ACCENT_EVENT,
  normalizeHexColor,
  useSystemAccent,
  type SystemAccentOptions,
} from './system-accent'
export { useWindowControls, type WindowControlsOptions, type WindowControlsWiring } from './window-controls'
export {
  useCloseGuard,
  useDeepLinks,
  useNativeFileDrop,
  type CloseGuard,
  type CloseGuardOptions,
  type DeepLinksOptions,
  type NativeDropPoint,
  type NativeFileDropOptions,
  type NativeFileDropState,
} from './window-events'
export { useWindowState, type WindowState, type WindowStateOptions } from './window-state'
export { DEFAULT_SYSTEM_BARS_COMMAND, readGroundColor, useWindowTheme, type WindowThemeOptions } from './window-theme'
export { clampZoom, createZoom, stepZoom, useZoom, zoomKey, type UseZoomOptions, type ZoomController, type ZoomKey, type ZoomOptions } from './zoom'
