// The desktop shell entry (`@acaprino/sigrid/shell`): an app is defined, started and drawn in its window, while every visual part comes from Sigrid.
export { defineApp, type App, type AppDefinition } from './app'
export { startApp, type StartOptions } from './start'
export { AppWindow, type AppView, type AppWindowProps, type SidebarState } from './app-window'
export {
  useGlass,
  useLook,
  useMotionChoice,
  useNotices,
  useNotify,
  useSoundChoice,
  useWindow,
  type Glass,
  type KeptNotice,
  type Look,
  type MotionKept,
  type Notices,
  type Notify,
  type SoundKept,
  type WindowHandle,
} from './shell'
export { ScreenBoundary } from './screen-boundary'
export { focusContent, useFocusKept } from './focus'
export type { ShellWords } from './words'
