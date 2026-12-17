// Isolated bench for the native host system: the root marks `useNativeHost` and `useWindowState` write
// (`@acaprino/sigrid/tauri`) and how the toolkit's stylesheet answers them. A fake window stands in for Tauri's, so a
// spec can blur, maximize and fill the screen from the page, change the platform, and leave the host again to compare
// with a plain web page. Holds one of each thing the marks change: a title bar with the window's buttons, a card that
// is a link, a picture, a control that asks for the hand on the web, a link in read text, a label and its field.
// Zero inline styles and zero custom classes.
import * as React from 'react'
import { Button, Cluster, Column, Heading, Input, Picture, Text } from '../../src/primitives'
import { FormField, MediaCard, Prose } from '../../src/components'
import { TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, ToolbarTitle, WindowControls } from '../../src/layout'
import { useNativeHost, useWindowState, type HostPlatform, type TauriApi, type TauriWindow } from '../../tauri'

const COVER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#3b5b7a"/></svg>',
)}`

const PLATFORMS: readonly HostPlatform[] = ['windows', 'macos', 'linux', 'android', 'ios']

/** A window the bench drives: it answers what the hooks ask and tells them when a button changes it. */
function useFakeWindow() {
  const state = React.useRef({ maximized: false, fullscreen: false })
  const listeners = React.useRef<{ resized?: () => void; focus?: (focused: boolean) => void }>({})
  const api = React.useMemo<Partial<TauriApi>>(() => {
    const win: TauriWindow = {
      minimize: async () => {},
      toggleMaximize: async () => {},
      close: async () => {},
      isMaximized: async () => state.current.maximized,
      isFullscreen: async () => state.current.fullscreen,
      onResized: async (handler) => {
        listeners.current.resized = handler
        return () => {}
      },
      onFocusChanged: async (handler) => {
        listeners.current.focus = handler
        return () => {}
      },
      setTheme: async () => {},
    }
    return { window: () => win }
  }, [])
  const set = React.useCallback((next: Partial<{ maximized: boolean; fullscreen: boolean }>) => {
    state.current = { ...state.current, ...next }
    listeners.current.resized?.()
  }, [])
  const focus = React.useCallback((focused: boolean) => listeners.current.focus?.(focused), [])
  return { api, set, focus }
}

export default function NativeHostBench() {
  const [native, setNative] = React.useState(true)
  const [platform, setPlatform] = React.useState<HostPlatform>('windows')
  const [opened, setOpened] = React.useState(0)
  const [name, setName] = React.useState('')
  const fake = useFakeWindow()
  useNativeHost({ enabled: native, platform })
  const desktop = platform === 'windows' || platform === 'macos' || platform === 'linux'
  const win = useWindowState({ enabled: native && desktop, systemButtons: 'overlay', platform, api: fake.api })

  return (
    <Column gap="lg" data-testid="native-host-bench">
      <Heading level={1}>Native host</Heading>
      <Text variant="muted" data-testid="native-state">
        native:{String(native)} platform:{platform} focused:{String(win.focused)} maximized:{String(win.maximized)}{' '}
        fullscreen:{String(win.fullscreen)} opened:{opened}
      </Text>

      <Cluster gap="sm" wrap>
        <Button variant="outline" size="sm" onAction={() => setNative((on) => !on)}>
          {native ? 'Leave the native host' : 'Enter the native host'}
        </Button>
        {PLATFORMS.map((id) => (
          <Button key={id} variant="ghost" size="sm" aria-pressed={platform === id} onAction={() => setPlatform(id)}>
            {id}
          </Button>
        ))}
      </Cluster>
      <Cluster gap="sm" wrap>
        <Button variant="outline" size="sm" onAction={() => fake.focus(false)}>Blur the window</Button>
        <Button variant="outline" size="sm" onAction={() => fake.focus(true)}>Focus the window</Button>
        <Button variant="outline" size="sm" onAction={() => fake.set({ maximized: !win.maximized })}>Toggle maximized</Button>
        <Button variant="outline" size="sm" onAction={() => fake.set({ fullscreen: !win.fullscreen })}>Toggle full screen</Button>
      </Cluster>

      <Column as="section" gap="md" data-testid="native-titlebar">
        <Heading level={2}>The window's bar</Heading>
        <TitleBar
          windowControls={platform === 'macos' ? undefined : <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />}
        >
          <Toolbar aria-label="Window bar">
            <ToolbarBrand name="Atlas" />
            <ToolbarTitle>Quarterly report</ToolbarTitle>
            <ToolbarSpacer />
          </Toolbar>
        </TitleBar>
      </Column>

      <Column as="section" gap="md" data-testid="native-surfaces">
        <Heading level={2}>Links, pictures and controls</Heading>
        <MediaCard row title="Open the report" description="A card that is a link" href="#report" src={COVER} alt="" />
        <MediaCard row title="Count a press" description="A card that is a button" onClick={() => setOpened((n) => n + 1)} src={COVER} alt="" />
        <Picture src={COVER} alt="A flat blue cover" size="lg" />
        <Prose>
          <p>
            Read text keeps its links as links: <a href="#source">the source of the figure</a>.
          </p>
        </Prose>
        <FormField label="Name">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Type a name" />
        </FormField>
      </Column>
    </Column>
  )
}
