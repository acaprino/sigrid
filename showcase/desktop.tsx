// Native desktop Showcase entry: mounts the entire Sigrid Showcase inside `@acaprino/sigrid/shell` (`defineApp`,
// `startApp`, `AppWindow`), plus a live "Native shell" workbench exercising Mica/Acrylic glass, live theme & 15-pack
// icon switching, window chrome (title, taskbar progress, app badge, OS accent, WinRT desktop notice), zoom, motion,
// sound and kept notices.
import './showcase.css'
import * as React from 'react'
import {
  COLOR_HARMONIES,
  THEME_PRESET_IDS,
  TONE_PRESETS,
  type ColorHarmony,
  type MotionEase,
  type MotionSettings,
  type ThemePresetId,
  type TonePreset,
} from '@acaprino/sigrid'
import { ActionDisplayChoice, MotionChoice, SoundSettings, useKeptActionDisplay } from '@acaprino/sigrid/assemblies'
import { Places } from '@acaprino/sigrid/layout'
import { DescriptionList, FieldGroup, ItemGroup, ItemList, ItemRow, Note, SettingRow } from '@acaprino/sigrid/components'
import { Badge, Button, Card, Cluster, Column, Grid, Heading, Icon, Input, Page, Select, Switch, Text } from '@acaprino/sigrid/primitives'
import {
  AppWindow,
  defineApp,
  startApp,
  useGlass,
  useLook,
  useMotionChoice,
  useNotices,
  useNotify,
  useSoundChoice,
  useWindow,
  type AppView,
} from '@acaprino/sigrid/shell'
import { SCHEME_STORAGE_KEY } from './look-state'
import { ShowcaseShell } from './shell'

const SHOWCASE_APP = defineApp({
  id: 'sigrid-showcase',
  name: 'Sigrid',
  lang: 'en',
  accent: '#006398',
  keepNotices: true,
  storage: {
    scheme: SCHEME_STORAGE_KEY,
    zoom: 'sigrid-showcase.zoom',
    sidebar: 'sigrid-showcase.sidebar',
    motion: 'sigrid-showcase.motion',
    sound: 'sigrid-showcase.sound',
  },
})

type DesktopViewId = 'showcase' | 'native-shell'

const PRESET_OPTIONS = [
  { value: '__suite__', label: 'Suite default (Dreamdiver slate)' },
  ...THEME_PRESET_IDS.map((id) => ({ value: id, label: id })),
]

const HARMONY_OPTIONS = [
  { value: '__preset__', label: 'Preset default' },
  ...COLOR_HARMONIES.map((id) => ({ value: id, label: id })),
]

const TONE_OPTIONS = [
  { value: '__preset__', label: 'Preset default' },
  ...TONE_PRESETS.map((id) => ({ value: id, label: id })),
]

const ACCENT_SWATCHES = ['#006398', '#00714f', '#c2410c', '#6d28d9', '#be123c', '#0f766e'] as const

function NativeShellWorkbench() {
  const win = useWindow()
  const [glass, setGlass] = useGlass()
  const look = useLook()
  const notify = useNotify()
  const notices = useNotices()
  const [motion, setMotion] = useMotionChoice()
  const [sound, setSound] = useSoundChoice()
  const [actionDisplay, setActionDisplay] = useKeptActionDisplay({ storageKey: 'sigrid.showcase.action-display' })

  const [customTitle, setCustomTitle] = React.useState('')
  const [progress, setProgress] = useStateOrNull()
  const [badge, setBadge] = useStateOrNull()
  const [osAccent, setOsAccent] = React.useState<string | null>(null)
  const [harmony, setHarmony] = React.useState<string>('__preset__')

  const applyProgress = (next: number | null) => {
    setProgress(next)
    win.setProgress(next)
  }

  const applyBadge = (next: number | null) => {
    setBadge(next)
    win.setBadge(next)
  }

  const readOsAccent = async () => {
    const detected = await win.systemAccent()
    setOsAccent(detected)
    if (detected) {
      look.set({ accent: detected })
      notify(`Applied OS accent ${detected}`, { id: 'os-accent' })
    } else {
      notify('OS accent colour unavailable in this host.', { id: 'os-accent' })
    }
  }

  return (
    <Page wide>
      <Column gap="lg">
        <Cluster justify="between" gap="sm" wrap>
          <Heading level={1}>Native desktop shell</Heading>
          <Button
            variant="outline"
            disabled={look.own}
            onAction={() => {
              setHarmony('__preset__')
              look.reset()
            }}
          >
            <Icon name="refresh" />
            Reset look
          </Button>
        </Cluster>
        <Text variant="soft">
          Live workbench for @acaprino/sigrid/shell and tauri-plugin-sigrid (feature = shell): frameless window, Snap Layouts, Mica/Acrylic material, theme & 15-pack icon live preview, taskbar state and kept notices.
        </Text>

        {!win.own ? (
          <Note tone="info" title="Browser preview mode">
            Opened outside a native Tauri window (`window.own === false`). Theme, preset, icon pack, motion, sound and kept notices work in place; native DWM backdrop, taskbar progress, OS accent and desktop WinRT toasts activate inside `npm run showcase:desktop`.
          </Note>
        ) : null}

        <Grid min="lg" gap="lg">
          <Card pad="lg">
            <Column gap="md">
              <Heading level={3}>Window material & appearance</Heading>
              <FieldGroup>
                <SettingRow
                  label="Translucent window backdrop"
                  description="Toggles native Windows Mica / Acrylic (macOS vibrancy) and frosted sidebar tokens."
                  control={<Switch checked={glass} onCheckedChange={setGlass} disabled={!win.own} aria-label="Translucent window backdrop" />}
                />
                <SettingRow
                  label="Theme preset"
                  description="Switches typography, density, surfaces, sound and all 15 icon packs live."
                  control={
                    <Select
                      aria-label="Theme preset"
                      options={PRESET_OPTIONS}
                      value={look.preset ?? '__suite__'}
                      onValueChange={(value) => look.set({ preset: value === '__suite__' ? null : (value as ThemePresetId) })}
                    />
                  }
                />
                <SettingRow
                  label="Colour harmony"
                  description="Derives companion and spot hues from the active brand seed."
                  control={
                    <Select
                      aria-label="Colour harmony"
                      options={HARMONY_OPTIONS}
                      value={harmony}
                      onValueChange={(value) => {
                        setHarmony(value)
                        look.set({ harmony: value === '__preset__' ? null : (value as ColorHarmony) })
                      }}
                    />
                  }
                />
                <SettingRow
                  label="Tone vividness"
                  description="Adjusts chroma and surface contrast across both schemes."
                  control={
                    <Select
                      aria-label="Tone vividness"
                      options={TONE_OPTIONS}
                      value={look.tone}
                      onValueChange={(value) => look.set({ tone: value === '__preset__' ? null : (value as TonePreset) })}
                    />
                  }
                />
              </FieldGroup>
              <Cluster gap="sm" wrap>
                {ACCENT_SWATCHES.map((hex) => (
                  <Button
                    key={hex}
                    size="sm"
                    variant={look.accent === hex ? 'default' : 'outline'}
                    onAction={() => look.set({ accent: hex })}
                  >
                    {hex}
                  </Button>
                ))}
                <Button size="sm" variant="outline" onAction={readOsAccent}>
                  <Icon name="appearance" />
                  {osAccent ? `OS ${osAccent}` : 'Use OS accent'}
                </Button>
              </Cluster>
            </Column>
          </Card>

          <Card pad="lg">
            <Column gap="md">
              <Heading level={3}>Native window chrome & IPC</Heading>
              <DescriptionList
                aria-label="Native host state"
                items={[
                  { name: 'Host mode', value: win.own ? 'Native Tauri shell window' : 'Web browser' },
                  { name: 'Active scheme', value: look.scheme },
                  { name: 'Page zoom', value: `${Math.round(win.zoom * 100)}%` },
                  { name: 'Kept notices', value: `${notices.items.length} (${notices.unread} unread)` },
                ]}
              />
              <Cluster gap="sm" wrap>
                <Input
                  aria-label="Window title"
                  placeholder="Custom window title…"
                  value={customTitle}
                  onChange={(event) => {
                    const value = event.target.value
                    setCustomTitle(value)
                    win.setTitle(value.trim() ? value : null)
                  }}
                />
                <Button size="sm" variant="outline" onAction={() => win.setZoom(1)} disabled={!win.own || win.zoom === 1}>
                  Reset 100% zoom
                </Button>
              </Cluster>
              <Column gap="xs">
                <Text variant="note">Taskbar progress ({progress === null ? 'idle' : `${progress}%`})</Text>
                <Cluster gap="xs" wrap>
                  {[0, 35, 75, 100].map((pct) => (
                    <Button key={pct} size="sm" variant={progress === pct ? 'default' : 'outline'} onAction={() => applyProgress(pct)}>
                      {pct}%
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onAction={() => applyProgress(null)} disabled={progress === null}>
                    Clear
                  </Button>
                </Cluster>
              </Column>
              <Column gap="xs">
                <Text variant="note">App icon badge ({badge ?? 0})</Text>
                <Cluster gap="xs" wrap>
                  {[1, 5, 12].map((count) => (
                    <Button key={count} size="sm" variant={badge === count ? 'default' : 'outline'} onAction={() => applyBadge(count)}>
                      {count}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onAction={() => applyBadge(null)} disabled={badge === null}>
                    Clear
                  </Button>
                </Cluster>
              </Column>
              <Cluster gap="sm" wrap>
                <Button
                  size="sm"
                  variant="outline"
                  onAction={() => notify(`Saved snapshot at ${new Date().toLocaleTimeString()}`)}
                >
                  Log quiet notice
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onAction={() => notify('Action requires attention', {
                    kind: 'error',
                    undo: { label: 'Acknowledge', onClick: () => notify('Acknowledged') },
                  })}
                >
                  Float alert toast
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!win.own}
                  onAction={async () => {
                    const shown = await win.tell('Sigrid Showcase', 'Background job finished.', () => notify('Returned from desktop toast'))
                    if (!shown) notify('Window is focused: desktop toast suppressed by shell policy.')
                  }}
                >
                  Test background OS toast
                </Button>
              </Cluster>
            </Column>
          </Card>
        </Grid>

        <Card pad="lg">
          <Column gap="md">
            <Cluster gap="sm">
              <Heading level={3}>Kept notices inbox</Heading>
              {notices.unread > 0 ? <Badge variant="secondary">{notices.unread} new</Badge> : null}
              <Cluster gap="xs">
                <Button size="sm" variant="ghost" onAction={() => notices.read()} disabled={notices.unread === 0}>
                  Mark read
                </Button>
                <Button size="sm" variant="ghost" onAction={() => notices.clear()} disabled={notices.items.length === 0}>
                  Clear
                </Button>
              </Cluster>
            </Cluster>
            {notices.items.length === 0 ? (
              <Text variant="soft">Quiet notices sent via useNotify() land here without floating over the workspace.</Text>
            ) : (
              <ItemGroup title="Activity">
                <ItemList aria-label="Kept notices">
                  {notices.items.map((item) => (
                    <ItemRow
                      key={item.id}
                      title={item.text}
                      description={item.at.toLocaleTimeString()}
                      leading={<Icon name={item.kind === 'error' ? 'error' : 'notifications'} />}
                    />
                  ))}
                </ItemList>
              </ItemGroup>
            )}
          </Column>
        </Card>

        <Grid min="lg" gap="lg">
          <Card pad="lg">
            <Column gap="md">
              <Heading level={3}>Persisted action buttons</Heading>
              <ActionDisplayChoice value={actionDisplay} onChange={setActionDisplay} />
            </Column>
          </Card>
          <Card pad="lg">
            <Column gap="md">
              <Heading level={3}>Persisted motion preference</Heading>
              <MotionChoice value={motion} onChange={setMotion} />
            </Column>
          </Card>
          <Card pad="lg">
            <Column gap="md">
              <Heading level={3}>Persisted interaction sound</Heading>
              <SoundSettings value={sound} onChange={setSound} />
            </Column>
          </Card>
        </Grid>
      </Column>
    </Page>
  )
}

function useStateOrNull() {
  return React.useState<number | null>(null)
}

function formatBreadcrumb(breadcrumb: string | readonly string[] | undefined): string | undefined {
  if (!breadcrumb) return undefined
  return typeof breadcrumb === 'string' ? breadcrumb : breadcrumb.join(' · ')
}

function NativeShowcaseApp() {
  const [desktopView, setDesktopView] = React.useState<DesktopViewId>('showcase')
  const look = useLook()
  const notices = useNotices()
  const [motion, setMotion] = useMotionChoice()

  const views = React.useMemo<readonly AppView<DesktopViewId>[]>(() => [
    { id: 'showcase', label: 'Showcase', icon: 'layers', command: 'Go to Sigrid Showcase' },
    {
      id: 'native-shell',
      label: 'Native shell',
      icon: 'laptop',
      command: 'Go to Native shell workbench',
      ...(notices.unread > 0 ? { count: notices.unread } : {}),
    },
  ], [notices.unread])

  const setAnimated: React.Dispatch<React.SetStateAction<boolean>> = React.useCallback((next) => {
    const enabled = typeof next === 'function' ? next(motion.enabled) : next
    setMotion({ enabled })
  }, [motion.enabled, setMotion])

  const setEase: React.Dispatch<React.SetStateAction<MotionEase>> = React.useCallback((next) => {
    const ease = typeof next === 'function' ? next(motion.ease) : next
    setMotion({ ease })
  }, [motion.ease, setMotion])

  const setPace: React.Dispatch<React.SetStateAction<number>> = React.useCallback((next) => {
    const pace = typeof next === 'function' ? next(motion.pace) : next
    setMotion({ pace })
  }, [motion.pace, setMotion])

  const setMotionSettings: React.Dispatch<React.SetStateAction<MotionSettings>> = React.useCallback((next) => {
    const settings = typeof next === 'function' ? next(motion.settings) : next
    setMotion({ settings })
  }, [motion.settings, setMotion])

  return (
    <ShowcaseShell
      animated={motion.enabled}
      onAnimated={setAnimated}
      ease={motion.ease}
      onEase={setEase}
      pace={motion.pace}
      onPace={setPace}
      motionSettings={motion.settings}
      onMotionSettings={setMotionSettings}
      language="en"
      shellHost={{
        scheme: look.scheme,
        renderFrame: ({ contentLabel, breadcrumb, sidebar, children }) => {
          const trail = formatBreadcrumb(breadcrumb)
          return (
            <AppWindow
              views={views}
              view={desktopView}
              onView={(next) => {
                setDesktopView(next)
                if (next === 'native-shell') notices.read()
              }}
              contentLabel={desktopView === 'showcase' ? contentLabel : 'Native desktop shell'}
              sidebar={desktopView === 'showcase' ? (state) => sidebar(state) : undefined}
              footer={
                <Text variant="note">
                  {desktopView === 'showcase' && trail ? `Sigrid Showcase · ${trail}` : 'Sigrid Native Shell · @acaprino/sigrid/shell'}
                </Text>
              }
            >
              {/* R15: a view left comes back as it was, and the light one is prepared after the first paint. */}
              <Places current={desktopView} screens={{ showcase: children, 'native-shell': <NativeShellWorkbench /> }} prepare={['native-shell']} />
            </AppWindow>
          )
        },
      }}
    />
  )
}

startApp(SHOWCASE_APP, document.getElementById('root')!, <NativeShowcaseApp />)
