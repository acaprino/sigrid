// Where an example app runs (the Examples view): the four hosts of the suite's apps, drawn as quietly as possible so
// the eye stays on the app. A host is not part of the toolkit and not part of the app: it is what is around the page.
// - a browser tab on a computer: a strip with the address. The page is the app; the browser keeps its keys;
// - a Tauri window on a computer, with `decorations: false`: nothing is drawn around the app, which draws its own bar
//   and the window's buttons (`TitleBar` with `dragProps` and `WindowControls`, `AppShell desktop`);
// - a browser on a phone: the address bar above the page, which is as tall as what is left (the frame measures it:
//   `--app-height`);
// - a Tauri app on a phone: the page reaches under the clock and the home indicator (`viewport-fit=cover`), and the
//   frame keeps that room free itself (`env(safe-area-inset-*)`, the foot at its maximum). The clock and the indicator
//   are the system's, drawn here.
// The strips are `aria-hidden`: they are scenery. The frame of a phone is drawn with the sizes a finger gets
// (`touchDensity`, phone.tsx says why), and the overlays of an app open inside its frame, in a layer of their own.
// Each app brings its own theme (the toolkit ships none): it is put on the frame, in the scheme and the shape chosen
// for the page in Look, so the two apps are told apart by their colour as two windows of the suite are.
// A host is the window the app's frame fills: the app writes no height (no `h-full` around or on `AppShell`), and the
// host says how tall its window is (`--app-height`, the height `AppShell` takes, is the whole of the host's box). It
// also names the app it holds (`data-app`), so the keys of one example run only while the focus is in it
// (`CommandsProvider keysIn`): the example's shortcuts stay inside its preview.
import * as React from 'react'
import { DREAMDIVER_ICONS, IconProvider, InteractionProvider, InteractionSound, PortalContainerProvider, applyTheme, applyThemePreset, cn, createInteractionBridge, densityOf, densityVariables, themePresetById, type ColorHarmony, type DensityDef, type DensityId, type IconPack, type IconPackId, type SidebarKind, type ThemeDef, type ThemePresetId, type ThemeRadii, type ThemeScheme, type ThemeShape, type ThemeTone } from '../src/index'
import type { KeptSound } from '../src/assemblies'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { CARBON_ICONS } from '../src/icons-carbon'
import { TABLER_ICONS } from '../src/icons-tabler'
import { XIOX_ICONS } from '../src/icons-xiox'
import { Toasts, type ToastItem } from '../src/components'
import { TitleBar, Toolbar, WindowControls } from '../src/layout'
import { touchDensity } from './phone'
import { MotionScope, motionVariables, useMotionSettings, type MotionFeel } from '../src/internal/motion'

// CSS transitions and numeric feedback in each preview share its preset, leaving the gallery and its neighbours alone.
export function usePreviewMotion(feel: MotionFeel | undefined) {
  const settings = useMotionSettings()
  return React.useMemo(() => feel ? motionVariables(feel, settings) : undefined, [feel, settings])
}

export const THEME_ICON_PACKS: Readonly<Record<IconPackId, IconPack>> = {
  neotokyo: NEOTOKYO_ICONS,
  tabler: TABLER_ICONS,
  lucide: LUCIDE_ICONS,
  phosphor: PHOSPHOR_ICONS,
  dreamdiver: DREAMDIVER_ICONS,
  xiox: XIOX_ICONS,
  remix: REMIX_ICONS,
  carbon: CARBON_ICONS,
  hugeicons: HUGEICONS,
}

export function iconsForTheme(theme: ThemePresetId | null | undefined) {
  return theme ? THEME_ICON_PACKS[themePresetById(theme).iconPack] : DREAMDIVER_ICONS
}

/** What the page chose in Look, which an example app's preview follows: scheme, shape, custom radii, harmony, tone, sidebar, ground, sound and optional complete theme preset. */
export type Look = {
  scheme: ThemeScheme
  shape: ThemeShape
  radii?: ThemeRadii | null
  harmony?: ColorHarmony
  tone?: ThemeTone | null
  sidebar?: SidebarKind | null
  ground?: string | null
  /** Complete generic Sigrid theme: sets surfaces, look dials, fonts, density, icons and sounds. */
  themePreset?: ThemePresetId | null
  sound?: KeptSound
}
/** What every example app is given. */
export type AppProps = Setup & { density: DensityId; look: Look }

export type Device = 'desktop' | 'phone'
export type HostKind = 'web' | 'native'
/** How an example app is asked to draw itself. */
export type Setup = { device: Device; host: HostKind; animated: boolean }

const STRIP = 'flex shrink-0 items-center select-none'

/** The address strip of a browser: scenery, one line. */
export function Address({ address, device }: { address: string; device: Device }) {
  return (
    <div aria-hidden="true" data-host-strip="address" className={cn(STRIP, 'justify-center bg-paper-2 px-3', device === 'phone' ? 'h-11' : 'h-9')}>
      <span className={cn('truncate rounded-md bg-ink/6 px-3 py-1 text-2xs text-ink-mute', device === 'phone' ? 'w-full text-center' : 'w-96 max-w-full')}>{address}</span>
    </div>
  )
}

/** The clock of a phone, over the app's own surface: the room an app keeps free at the head. */
export function Clock() {
  return (
    <div aria-hidden="true" data-host-strip="status" className={cn(STRIP, 'h-9 justify-between bg-paper px-6 text-2xs font-semibold text-ink tabular-nums')}>
      <span>9:41</span>
      <span className="font-medium text-ink-mute">5G</span>
    </div>
  )
}

/** The home indicator of a phone: the room an app keeps free at the foot. */
export function HomeIndicator() {
  return (
    <div aria-hidden="true" data-host-strip="home" className={cn(STRIP, 'h-5 justify-center bg-paper')}>
      <span className="h-1 w-28 rounded-full bg-ink/30" />
    </div>
  )
}

/**
 * The bar at the head of an app, in its host. In a browser it is a top bar and nothing more. In a Tauri window on a
 * computer it is the window's bar: the host's drag mark on its empty parts and the three buttons at its end (here
 * they are decorative, while a real app calls `getCurrentWindow().minimize()` and the others).
 */
export function AppBar({ device, host, label, overlays, children }: Pick<Setup, 'device' | 'host'> & { label: string; overlays?: React.ReactNode; children: React.ReactNode }) {
  const isWindow = device === 'desktop' && host === 'native'
  return (
    <TitleBar
      dragProps={isWindow ? { 'data-tauri-drag-region': '' } : undefined}
      windowControls={isWindow ? (
        <div inert aria-hidden="true" className="hidden self-stretch @xl/showcase:flex">
          <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
        </div>
      ) : undefined}
    >
      <Toolbar aria-label={label} className={isWindow ? '@max-xl/showcase:pe-2' : undefined}>{children}</Toolbar>
      {/* What the app opens (a sheet, a palette) is declared here, inside the frame: in a window it then opens under this bar. */}
      {overlays}
    </TitleBar>
  )
}

export type HostProps = Setup & {
  /** The app it holds, as a word («ethel»): the place its keys are read in (`appKeys`). */
  app: string
  /** The app's own theme. */
  theme: ThemeDef
  look: Look
  /** The address of the page in a browser («ethel.app/today»). */
  address: string
  /** The density of the page: a phone gets its touch sizes from it. */
  density: DensityId
  /** The notices of the app, drawn at the foot of its frame as `Toasts` draws them at the foot of a window. */
  notices?: ToastItem[]
  onDismiss?: (id: string) => void
  /** A desktop window as wide as the page lets it be (up to 1200px) and 760px tall: for an app whose work needs the room. */
  wide?: boolean
  children: React.ReactNode
}

/** One of the four hosts, with the app inside it. */
/** Where the keys of the app in a host are read: inside its frame (`CommandsProvider keysIn`). */
export const appKeys = (app: string) => `[data-app="${app}"]`

/** The host is the window: the frame of the app inside it is as tall as the host's box. */
const WINDOW = { '--app-height': '100%' } as React.CSSProperties
const FOOT_SLOTS = ['app-shell-bottom', 'app-shell-footer', 'app-shell-actions'] as const

export function Host({ app, device, host, animated, theme, look, address, density, notices = [], onDismiss, wide = false, children }: HostProps) {
  const frame = React.useRef<HTMLDivElement>(null)
  const region = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const [foot, setFoot] = React.useState(0)
  const phone = device === 'phone'
  const preset = look.themePreset ? themePresetById(look.themePreset) : null
  const motionStyle = usePreviewMotion(preset?.motion)
  const [hostBridge] = React.useState(() => createInteractionBridge())
  const activeDensity: DensityId | DensityDef = preset ? preset.density : density
  const measures: DensityDef = phone ? touchDensity(activeDensity) : densityOf(activeDensity)
  // The notices sit above what the app keeps at its foot: the bar of the views, the status strip, the actions (a frame
  // that is the whole screen writes that room to `--bottom-bar-room`; this one is in a box, so the host measures it).
  React.useLayoutEffect(() => {
    const el = region.current
    if (!el) return
    let bars: (HTMLElement | null)[] = []
    const read = () => setFoot(bars.reduce((sum, bar) => sum + (bar?.offsetHeight ?? 0), 0))
    const resize = new ResizeObserver(read)
    const sync = () => {
      const current = FOOT_SLOTS.map((slot) => el.querySelector<HTMLElement>(`[data-slot="${slot}"]`))
      if (current.every((bar, index) => bar === bars[index])) return
      resize.disconnect()
      bars = current
      for (const bar of bars) {
        if (bar) resize.observe(bar)
      }
      read()
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(el, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      resize.disconnect()
    }
  }, [])
  React.useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    const onPhone = (touch: DensityDef) => {
      if (!phone) return
      for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
      el.setAttribute('data-density', touch.id)
    }
    if (look.themePreset) {
      applyThemePreset(el, look.themePreset, {
        scheme: look.scheme,
        ...(look.tone !== undefined ? { tone: look.tone } : {}),
        ...(look.harmony !== undefined ? { harmony: look.harmony } : {}),
        ...(look.sidebar !== undefined && look.sidebar !== null ? { sidebar: look.sidebar } : {}),
        ...(look.ground !== undefined ? { ground: look.ground } : {}),
      })
      onPhone(touchDensity(themePresetById(look.themePreset).density))
      return
    }
    applyThemePreset(el, null)
    for (const [k, v] of Object.entries(densityVariables(measures))) el.style.setProperty(k, v)
    el.setAttribute('data-density', measures.id)
    applyTheme(el, {
      theme: { ...theme, shape: look.shape, ...(look.radii ? { radii: look.radii } : {}) },
      scheme: look.scheme,
      tone: look.tone === undefined ? { intensity: 'theme', light: 'theme' } : look.tone,
      harmony: look.harmony,
      sidebar: look.sidebar ?? null,
      ground: look.ground ?? null,
    })
  }, [theme, phone, measures, look.themePreset, look.scheme, look.shape, look.radii, look.tone, look.harmony, look.sidebar, look.ground])
  const content = preset ? (
    <InteractionProvider bridge={hostBridge}>
      <InteractionSound
        enabled={look.sound?.enabled ?? false}
        volume={look.sound?.volume}
        sounds={look.sound?.sounds}
        pack={preset.soundPack ?? undefined}
      />
      <MotionScope.Provider value={preset.motion}>
        <IconProvider pack={THEME_ICON_PACKS[preset.iconPack]}>{children}</IconProvider>
      </MotionScope.Provider>
    </InteractionProvider>
  ) : children
  return (
    <div
      ref={frame}
      data-sample="example"
      data-app={app}
      data-device={device}
      data-host={host}
      data-density={measures.id}
      data-touch-text={phone ? '' : undefined}
      style={{ ...densityVariables(measures), ...motionStyle }}
      className={cn('relative flex w-full flex-col overflow-hidden rounded-lg bg-paper text-ink shadow-lg', phone ? 'h-190 max-w-97.5' : wide ? 'h-190 max-w-300' : 'h-160 max-w-300')}
    >
      {host === 'web' ? <Address address={address} device={device} /> : phone ? <Clock /> : null}
      <div ref={region} data-host-region="" style={WINDOW} className="relative min-h-0 flex-1">
        <PortalContainerProvider container={layer}>{content}</PortalContainerProvider>
        {/* Where the overlays of the app open: a layer of the frame, which also holds what is `fixed` inside it. */}
        <div ref={setLayer} data-host-layer="" className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        <div style={{ bottom: `${foot}px` }} className="pointer-events-none absolute inset-x-3 z-50 flex justify-end [&_[data-toasts]]:w-full">
          <div className={cn('min-w-0 w-full', !phone && 'max-w-88')}>
            <Toasts items={notices} inline max={3} durationMs={7000} onDismiss={onDismiss} animated={animated} />
          </div>
        </div>
      </div>
      {phone && host === 'native' ? <HomeIndicator /> : null}
    </div>
  )
}
