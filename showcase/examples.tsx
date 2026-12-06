// The showcase's app gallery: one live prototype at a time, with its own address and simulated host.
import * as React from 'react'
import { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, TONE_PRESETS, colorTheme, isColorHarmony, presetTone, themeVariables, tonePresetOf, type ColorHarmony, type DensityId, type ThemeDef, type ThemeTone } from '../src/index'
import { Button, Cluster, Column, Heading, Icon, Select, Text, ToggleGroup, ToggleGroupItem, type SelectOption } from '../src/primitives'
import { Disclosure } from '../src/components'
import { PROTOTYPES, findPrototype, type PrototypeId } from './catalog'
import { Almanac, THEME as almanacTheme } from './almanac'
import { Daylist, THEME as daylistTheme } from './daylist'
import { Host, type AppProps, type Device, type HostKind, type Look } from './hosts'
import { LeafNotes, THEME as leafNotesTheme } from './leaf-notes'
import { Go, useShowcaseLinks } from './parts'
import { Mailroom, THEME as mailroomTheme } from './mailroom'
import { Runbench, THEME as runbenchTheme } from './runbench'
import { DiskSweep, THEME as diskSweepTheme } from './disk-sweep'
import { App as Farther } from './written/farther'
import { App as Hours } from './written/hours'
import { App as Plate } from './written/plate'
import { App as Records } from './written/records'
import { App as Signup } from './written/signup'
import { App as Stride } from './written/stride'
import { App as Trails } from './written/trails'
import { App as Wallet } from './written/wallet'

const signupTheme = colorTheme({ id: 'field-studio', label: 'Field Studio', color: '#315b9a' })
const plateTheme = colorTheme({ id: 'plate', label: 'Plate', color: '#3f6dd7' })
const trailsTheme = colorTheme({ id: 'ridge', label: 'Ridge', color: '#2f6f5e' })
const recordsTheme = colorTheme({ id: 'needle', label: 'Needle', color: '#c2452d' })
const fartherTheme = colorTheme({ id: 'farther', label: 'Farther', color: '#16708a' })
const hoursTheme = colorTheme({ id: 'hours', label: 'Hours', color: '#3d5bd9' })
const strideTheme = colorTheme({ id: 'stride', label: 'Stride', color: '#e0582b' })
const walletTheme = colorTheme({ id: 'pocket-ledger', label: 'Pocket Ledger', color: '#0d756b' })

function SignupExample(props: AppProps) {
  return <Host {...props} app="field-studio" theme={signupTheme} address="field-studio.example/signup"><Signup /></Host>
}

function PlateExample(props: AppProps) {
  return <Host {...props} app="plate" theme={plateTheme} address="plate.example"><Plate /></Host>
}

function TrailsExample(props: AppProps) {
  return <Host {...props} app="ridge" theme={trailsTheme} address="ridge.example"><Trails /></Host>
}

function RecordsExample(props: AppProps) {
  return <Host {...props} app="needle" theme={recordsTheme} address="needle.example"><Records /></Host>
}

function FartherExample(props: AppProps) {
  return <Host {...props} app="farther" theme={fartherTheme} address="farther.example"><Farther /></Host>
}

function HoursExample(props: AppProps) {
  return <Host {...props} app="hours" theme={hoursTheme} address="hours.example"><Hours /></Host>
}

function StrideExample(props: AppProps) {
  return <Host {...props} app="stride" theme={strideTheme} address="stride.example"><Stride /></Host>
}

function WalletExample(props: AppProps) {
  return <Host {...props} app="pocket-ledger" theme={walletTheme} address="pocket-ledger.example"><Wallet /></Host>
}

const PREVIEWS: Record<PrototypeId, {
  app: React.ComponentType<AppProps>
  theme: ThemeDef
  mode: 'both' | 'native' | 'web'
  prompt: string
}> = {
  'examples-daylist': { app: Daylist, theme: daylistTheme, mode: 'both', prompt: 'Move a task on the Board or schedule one from the Stack.' },
  'examples-mailroom': { app: Mailroom, theme: mailroomTheme, mode: 'both', prompt: 'Read the proposal, preview its attachment, and send a demo reply.' },
  'examples-runbench': { app: Runbench, theme: runbenchTheme, mode: 'native', prompt: 'Answer the paused run, then follow its plan and terminal output.' },
  'examples-disk-sweep': { app: DiskSweep, theme: diskSweepTheme, mode: 'native', prompt: 'Inspect a finding, review the cleanup, and see the space reclaimed in History.' },
  'examples-leaf-notes': { app: LeafNotes, theme: leafNotesTheme, mode: 'both', prompt: 'Edit a note or create one, then try archiving and restoring it.' },
  'examples-almanac': { app: Almanac, theme: almanacTheme, mode: 'both', prompt: 'Open a page from the tree, follow its index and a footnote, then turn to the next page.' },
  'examples-field-studio': { app: SignupExample, theme: signupTheme, mode: 'web', prompt: 'Set up a sample workspace and walk through onboarding.' },
  'examples-plate': { app: PlateExample, theme: plateTheme, mode: 'web', prompt: 'Log the next meal and watch the one large figure move; the rest of the screen stays quiet.' },
  'examples-ridge': { app: TrailsExample, theme: trailsTheme, mode: 'web', prompt: 'Open Week and choose a different day. The week stays in view as the walk below changes.' },
  'examples-needle': { app: RecordsExample, theme: recordsTheme, mode: 'web', prompt: 'Play the record, pick another from the library, and put it on.' },
  'examples-farther': { app: FartherExample, theme: fartherTheme, mode: 'web', prompt: 'Start on the first screen and go on with email or Apple: one question, the alerts, then the home. Save a place, and see the empty Saved list fill.' },
  'examples-hours': { app: HoursExample, theme: hoursTheme, mode: 'web', prompt: 'Choose another day in the week strip: the hours below change and the strip stays. Add an event with the plus, then open it.' },
  'examples-stride': { app: StrideExample, theme: strideTheme, mode: 'web', prompt: 'Open the Morning run: its route, its three figures and the splits, the fastest kilometre named in words. Save it, then take it back from the notice.' },
  'examples-pocket-ledger': { app: WalletExample, theme: walletTheme, mode: 'web', prompt: 'Review a bill and record the sample payment. Find the same payee, amount and reference at the top of the receipt.' },
}

type HarmonyPreviewOption = SelectOption & { value: ColorHarmony; dots: readonly string[] }

const PROTOTYPE_OPTIONS = PROTOTYPES.map(({ id, name, icon }) => ({ value: id, label: name, icon }))
const HARMONY_OPTIONS: readonly { value: ColorHarmony; label: string }[] = [
  { value: 'monochromatic', label: 'Monochromatic (1)' },
  { value: 'complementary', label: 'Complementary (2)' },
  { value: 'analogous', label: 'Analogous (3)' },
  { value: 'tetradic', label: 'Tetradic (4)' },
]
const TONE_LABELS: Readonly<Record<(typeof TONE_PRESETS)[number], string>> = { calm: 'Calm', balanced: 'Balanced', vivid: 'Vivid' }

function HostGuide({ open }: { open: boolean }) {
  return (
    <section id="examples-hosts" aria-labelledby="examples-hosts-title">
      <Heading id="examples-hosts-title" level={2} size="card" tabIndex={-1} icon={<Icon name="device" />}>Preview hosts</Heading>
      <Disclosure key={String(open)} label="Compare browser and native previews" defaultOpen={open}>
        <Column gap="md">
          <Text as="p" variant="soft"><strong>Browser.</strong> The address strip represents the browser. The app supplies its toolbar and the browser keeps its own Back, reload, and search shortcuts.</Text>
          <Text as="p" variant="soft"><strong>Native (Tauri).</strong> The desktop app supplies the title bar and window controls. Its overlays open below that bar. On phones the app extends into the system insets and keeps content clear of the clock and home indicator.</Text>
          <Text as="p" variant="soft">The showcase simulates the window and browser chrome. Device previews use the same React components and measure the space inside the frame.</Text>
        </Column>
      </Disclosure>
    </section>
  )
}

export function ExamplesView({ id, animated, density, look, onHarmony, onTone }: { id: string; animated: boolean; density: DensityId; look: Look; onHarmony?: (harmony: ColorHarmony) => void; onTone?: (tone: ThemeTone | null) => void }) {
  const link = useShowcaseLinks()
  const go = React.useContext(Go)
  const [selectedDevice, selectDevice] = React.useState<Device>(() => {
    const device = new URLSearchParams(location.search).get('device')
    if (device === 'phone' || device === 'desktop') return device
    return matchMedia('(width < 720px)').matches ? 'phone' : 'desktop'
  })
  const [selectedHost, selectHost] = React.useState<HostKind>(() => new URLSearchParams(location.search).get('host') === 'native' ? 'native' : 'web')
  const [run, setRun] = React.useState(0)
  const prototype = findPrototype(id) ?? PROTOTYPES[0]
  const { app: App, theme: appTheme, mode, prompt } = PREVIEWS[prototype.id]
  const harmonyOptions = React.useMemo<HarmonyPreviewOption[]>(() => {
    const counts: Readonly<Record<ColorHarmony, number>> = { monochromatic: 1, complementary: 2, analogous: 3, tetradic: 4 }
    return HARMONY_OPTIONS.filter((opt) => COLOR_HARMONIES.includes(opt.value)).map((opt) => {
      const vars = themeVariables({
        theme: appTheme,
        scheme: look.scheme,
        tone: look.tone ?? null,
        harmony: opt.value,
        sidebar: look.sidebar ?? null,
        ground: look.ground ?? null,
      })
      return {
        ...opt,
        dots: Array.from({ length: counts[opt.value] }, (_, idx) => vars[`--color-harmony-${idx + 1}`]!),
      }
    })
  }, [appTheme, look.scheme, look.tone, look.sidebar, look.ground])
  const device = mode === 'native' ? 'desktop' : selectedDevice
  const host = mode === 'both' ? selectedHost : mode

  return (
    <div data-showcase-page="app prototypes" className="min-w-0 pt-5 @3xl/showcase:pt-7">
      <Column gap="lg">
        <Heading id="showcase-title" size="page" tabIndex={-1}>App prototypes</Heading>

        <nav aria-label="Choose a prototype" className="hidden @3xl/showcase:block">
          <Cluster gap="xs">
            {PROTOTYPES.map((item) => {
              const current = item.id === prototype.id
              return (
                <Button key={item.id} variant={current ? 'outline' : 'ghost'} size="sm" asChild>
                  <a {...link('prototypes', item.id)} aria-current={current ? 'page' : undefined}>
                    <Icon name={item.icon} /> {item.name}
                  </a>
                </Button>
              )
            })}
          </Cluster>
        </nav>

        <div className="@3xl/showcase:hidden">
          <Select aria-label="Choose a prototype" options={PROTOTYPE_OPTIONS} value={prototype.id} animated={animated}
            onValueChange={(value) => go('prototypes', value)}
            renderMark={({ icon }) => <Icon name={icon} />}
          />
        </div>

        <section id={prototype.id} aria-labelledby={`${prototype.id}-title`}>
          <Column gap="md">
            <Column gap="xs">
              <Heading id={`${prototype.id}-title`} tabIndex={-1} icon={<Icon name={prototype.icon} />}>{prototype.title}</Heading>
              <Text variant="soft">{prompt}</Text>
            </Column>
            <Cluster gap="sm" justify="between">
              <Cluster gap="sm" role="group" aria-label="Preview settings">
                {mode !== 'native' ? (
                  <ToggleGroup aria-label="Preview device" value={device} onValueChange={selectDevice} animated={animated}>
                    <ToggleGroupItem value="desktop">Computer</ToggleGroupItem>
                    <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
                  </ToggleGroup>
                ) : null}
                {mode === 'both' ? (
                  <ToggleGroup aria-label="Preview host" value={host} onValueChange={selectHost} animated={animated}>
                    <ToggleGroupItem value="web">Browser</ToggleGroupItem>
                    <ToggleGroupItem value="native">Tauri</ToggleGroupItem>
                  </ToggleGroup>
                ) : <Text variant="note">{mode === 'native' ? 'Desktop · Tauri simulation' : 'Browser preview'}</Text>}
                {onHarmony ? (
                  <Select<HarmonyPreviewOption>
                    aria-label="Preview harmony"
                    options={harmonyOptions}
                    value={look.harmony ?? DEFAULT_COLOR_HARMONY}
                    animated={animated}
                    onValueChange={(value) => isColorHarmony(value) && onHarmony(value)}
                    renderMark={(opt) => (
                      <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                        {opt.dots.map((hex, index) => (
                          <span key={index} className="size-3 rounded-full ring-1 ring-paper" style={{ backgroundColor: hex }} />
                        ))}
                      </span>
                    )}
                  />
                ) : null}
                {onTone ? (
                  <ToggleGroup
                    aria-label="Preview tone"
                    value={tonePresetOf(look.tone ?? null)}
                    onValueChange={(value) => {
                      if (value === 'calm' || value === 'balanced' || value === 'vivid') onTone(presetTone(value))
                    }}
                    animated={animated}
                  >
                    {TONE_PRESETS.map((preset) => (
                      <ToggleGroupItem key={preset} value={preset}>{TONE_LABELS[preset]}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                ) : null}
              </Cluster>
              <Button variant="ghost" size="sm" onAction={() => setRun((current) => current + 1)}>
                <Icon name="refresh" /> Reset preview
              </Button>
            </Cluster>
            <div className="min-w-0 pb-2" role="group" aria-label={`${prototype.name} live preview`}>
              <App key={`${prototype.id}:${device}:${host}:${run}`} device={device} host={host} animated={animated} density={density} look={look} />
            </div>
            <div role="status" className="sr-only">
              {run > 0 ? <span key={run}>Preview reset to sample data.</span> : null}
            </div>
          </Column>
        </section>

        <HostGuide open={id === 'examples-hosts'} />
        <Cluster>
          <Button size="sm" variant="outline" asChild>
            <a href="builder.html" target="_blank" rel="noopener noreferrer"><Icon name="external" /> Open app editor</a>
          </Button>
        </Cluster>
      </Column>
    </div>
  )
}
