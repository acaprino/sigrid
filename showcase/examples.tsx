// The showcase's app prototype gallery: one live prototype at a time with a clean single-row selector + pager
// (replacing the 14-button wall) and zero duplicated Look controls.
import * as React from 'react'
import { AMBIENTS, ambientById, colorTheme, fontById, isAmbientId, type AmbientId, type DensityId, type ThemeDef } from '../src/index'
import { Button, Cluster, Column, Heading, Icon, Select, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Disclosure } from '../src/components'
import { ToolbarPager } from '../src/layout'
import { PROTOTYPES, findPrototype, type PrototypeId } from './catalog'
import { Almanac, THEME as almanacTheme } from './almanac'
import { Daylist, THEME as daylistTheme } from './daylist'
import { Host, type AppProps, type Device, type HostKind, type Look } from './hosts'
import { LeafNotes, THEME as leafNotesTheme } from './leaf-notes'
import { Go } from './parts'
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
  category: 'workspace' | 'mobile'
  mode: 'both' | 'native' | 'web'
  prompt: string
}> = {
  'examples-daylist': { app: Daylist, theme: daylistTheme, category: 'workspace', mode: 'both', prompt: 'Move a task on the Board or schedule one from the Stack.' },
  'examples-mailroom': { app: Mailroom, theme: mailroomTheme, category: 'workspace', mode: 'both', prompt: 'Read the proposal, preview its attachment, and send a demo reply.' },
  'examples-runbench': { app: Runbench, theme: runbenchTheme, category: 'workspace', mode: 'native', prompt: 'Answer the paused run, then follow its plan and terminal output.' },
  'examples-disk-sweep': { app: DiskSweep, theme: diskSweepTheme, category: 'workspace', mode: 'native', prompt: 'Inspect a finding, review the cleanup, and see the space reclaimed in History.' },
  'examples-leaf-notes': { app: LeafNotes, theme: leafNotesTheme, category: 'workspace', mode: 'both', prompt: 'Edit a note or create one, then try archiving and restoring it.' },
  'examples-almanac': { app: Almanac, theme: almanacTheme, category: 'workspace', mode: 'both', prompt: 'Open a page from the tree, follow its index and a footnote, then turn to the next page.' },
  'examples-field-studio': { app: SignupExample, theme: signupTheme, category: 'workspace', mode: 'web', prompt: 'Set up a sample workspace and walk through onboarding.' },
  'examples-plate': { app: PlateExample, theme: plateTheme, category: 'mobile', mode: 'web', prompt: 'Log the next meal and watch the one large figure move; the rest of the screen stays quiet.' },
  'examples-ridge': { app: TrailsExample, theme: trailsTheme, category: 'mobile', mode: 'web', prompt: 'Open Week and choose a different day. The week stays in view as the walk below changes.' },
  'examples-needle': { app: RecordsExample, theme: recordsTheme, category: 'mobile', mode: 'web', prompt: 'Play the record, pick another from the library, and put it on.' },
  'examples-farther': { app: FartherExample, theme: fartherTheme, category: 'mobile', mode: 'web', prompt: 'Start on the first screen and go on with email or Apple: one question, the alerts, then the home.' },
  'examples-hours': { app: HoursExample, theme: hoursTheme, category: 'mobile', mode: 'web', prompt: 'Choose another day in the week strip: the hours below change and the strip stays.' },
  'examples-stride': { app: StrideExample, theme: strideTheme, category: 'mobile', mode: 'web', prompt: 'Open the Morning run: its route, its three figures and the splits, then save and undo.' },
  'examples-pocket-ledger': { app: WalletExample, theme: walletTheme, category: 'mobile', mode: 'web', prompt: 'Review a bill and record the sample payment. Find the same payee, amount and reference on the receipt.' },
}

const PROTOTYPE_GROUPS = [
  {
    label: 'Workspaces & desktop',
    options: PROTOTYPES.filter((item) => PREVIEWS[item.id].category === 'workspace').map(({ id, title, icon }) => ({
      value: id,
      label: title,
      icon,
    })),
  },
  {
    label: 'Mobile-first apps',
    options: PROTOTYPES.filter((item) => PREVIEWS[item.id].category === 'mobile').map(({ id, title, icon }) => ({
      value: id,
      label: title,
      icon,
    })),
  },
]

const STYLE_META: Readonly<Record<AmbientId, { readonly market: string; readonly fit: string; readonly packSymbol: string; readonly packEntry: string | null }>> = {
  neotokyo: { market: 'Programming · DevOps · AI agents', fit: 'Code workspaces, terminals, telemetry HUDs and real-time engineering tools', packSymbol: 'NEOTOKYO_ICONS', packEntry: '@acaprino/sigrid/icons-neotokyo' },
  desk: { market: 'Finance · Trading · Operations', fit: 'Multi-panel Dock workstations, financial consoles, ERP grids and high-density tables', packSymbol: 'TABLER_ICONS', packEntry: '@acaprino/sigrid/icons-tabler' },
  corporate: { market: 'Management · B2B · Team work', fit: 'Project management, billing, team mail, CRM and structured enterprise workflows', packSymbol: 'LUCIDE_ICONS', packEntry: '@acaprino/sigrid/icons-lucide' },
  warm: { market: 'Personal · Lifestyle · Consumer', fit: 'Habit trackers, travel, wellness, food diaries and friendly mobile-first apps', packSymbol: 'PHOSPHOR_ICONS', packEntry: '@acaprino/sigrid/icons-phosphor' },
  focus: { market: 'Productivity · ADHD · Daily focus', fit: 'Daily task stacks, single-item triage, calm calendars and low-noise work sessions', packSymbol: 'DREAMDIVER_ICONS', packEntry: null },
  editorial: { market: 'Learning · Knowledge · Reading', fit: 'Course readers, wikis, notes, documentation and long-form study tools', packSymbol: 'XIOX_ICONS', packEntry: '@acaprino/sigrid/icons-xiox' },
}

const STYLE_OPTIONS = [
  { value: 'default', label: 'App default look' },
  ...AMBIENTS.map((a) => ({ value: a.id, label: `${a.label} · ${STYLE_META[a.id].market}` })),
]

const RECOMMENDED_STYLE: Readonly<Record<PrototypeId, AmbientId>> = {
  'examples-daylist': 'focus',
  'examples-mailroom': 'corporate',
  'examples-runbench': 'neotokyo',
  'examples-disk-sweep': 'desk',
  'examples-leaf-notes': 'editorial',
  'examples-almanac': 'editorial',
  'examples-field-studio': 'corporate',
  'examples-plate': 'warm',
  'examples-ridge': 'warm',
  'examples-needle': 'warm',
  'examples-farther': 'warm',
  'examples-hours': 'focus',
  'examples-stride': 'warm',
  'examples-pocket-ledger': 'corporate',
}

function StyleSnippet({ ambient }: { ambient: AmbientId }) {
  const def = ambientById(ambient)
  const meta = STYLE_META[ambient]
  const code = [
    `import { IconProvider, ambientTheme, ambientTone, applyAmbient${meta.packEntry ? '' : `, ${meta.packSymbol}`} } from '@acaprino/sigrid'`,
    ...(meta.packEntry ? [`import { ${meta.packSymbol} } from '${meta.packEntry}'`] : []),
    `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
    ``,
    `const theme = ambientTheme({ ambient: '${def.id}' }) // pass color: '#rrggbb' for your brand`,
    `applyKeptScheme({ theme, tone: ambientTone('${def.id}'), storageKey: 'app.scheme' })`,
    `applyAmbient(document.documentElement, '${def.id}')`,
    `// Wrap root with <IconProvider pack={${meta.packSymbol}}>`,
  ].join('\n')
  return (
    <Disclosure label={`Artistic style: ${def.label} (${meta.market})`} summary={`${fontById(def.font).label}${def.heading ? ` + ${fontById(def.heading.font).label}` : ''} · ${def.density}`}>
      <Column gap="sm">
        <Text as="p" variant="soft">{meta.fit}. Recommended pack: <code>{meta.packSymbol}</code> (`{def.material}`, `{def.harmony}`, `{def.tone}`).</Text>
        <pre className="overflow-x-auto rounded-md bg-paper-2 p-3 font-mono text-xs text-ink">
          <code>{code}</code>
        </pre>
      </Column>
    </Disclosure>
  )
}

function HostGuide({ open }: { open: boolean }) {
  return (
    <section id="examples-hosts" aria-labelledby="examples-hosts-title">
      <Disclosure key={String(open)} label="Compare browser and native preview hosts" defaultOpen={open}>
        <Column gap="md">
          <Heading id="examples-hosts-title" level={2} size="small" tabIndex={-1} icon={<Icon name="device" />}>Preview hosts</Heading>
          <Text as="p" variant="soft"><strong>Browser.</strong> The address strip represents the browser. The app supplies its toolbar and the browser keeps its own Back, reload, and search shortcuts.</Text>
          <Text as="p" variant="soft"><strong>Native (Tauri).</strong> The desktop app supplies the title bar and window controls. Its overlays open below that bar. On phones the app extends into the system insets and keeps content clear of the clock and home indicator.</Text>
          <Text as="p" variant="soft">The showcase simulates the window and browser chrome. Device previews use the same React components and measure the space inside the frame.</Text>
        </Column>
      </Disclosure>
    </section>
  )
}

export function ExamplesView({
  id,
  animated,
  density,
  look,
  onOpenLook,
}: {
  id: string
  animated: boolean
  density: DensityId
  look: Look
  onOpenLook?: () => void
}) {
  const go = React.useContext(Go)
  const [selectedDevice, selectDevice] = React.useState<Device>(() => {
    const device = new URLSearchParams(location.search).get('device')
    if (device === 'phone' || device === 'desktop') return device
    return matchMedia('(width < 720px)').matches ? 'phone' : 'desktop'
  })
  const [selectedHost, selectHost] = React.useState<HostKind>(() => new URLSearchParams(location.search).get('host') === 'native' ? 'native' : 'web')
  const [selectedStyle, setSelectedStyle] = React.useState<'default' | AmbientId>(() => {
    const raw = new URLSearchParams(location.search).get('ambient')
    return isAmbientId(raw) ? raw : 'default'
  })
  const [run, setRun] = React.useState(0)

  const prototype = findPrototype(id) ?? PROTOTYPES[0]
  const index = PROTOTYPES.findIndex((item) => item.id === prototype.id)
  const { app: App, mode, prompt } = PREVIEWS[prototype.id]
  const device = mode === 'native' ? 'desktop' : selectedDevice
  const host = mode === 'both' ? selectedHost : mode
  const activeAmbient: AmbientId | null = selectedStyle === 'default' ? null : selectedStyle
  const suggestedAmbient = RECOMMENDED_STYLE[prototype.id]
  const effectiveLook: Look = activeAmbient ? { ...look, ambient: activeAmbient } : { ...look, ambient: null }

  return (
    <div data-showcase-page="app prototypes" className="pt-4">
      <Column gap="md">
        {/* Compact workbench bar: title, prototype selector, pager, and editor link on one row. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Heading id="showcase-title" tabIndex={-1} size="section">App prototypes</Heading>
            <div className="w-56 max-w-full min-w-0">
              <Select
                aria-label="Choose a prototype"
                options={[]}
                groups={PROTOTYPE_GROUPS}
                value={prototype.id}
                animated={animated}
                onValueChange={(value) => value && go('prototypes', value)}
                renderMark={({ icon }) => <Icon name={icon} />}
              />
            </div>
          </div>
          <Cluster gap="sm" align="center" wrap>
            <ToolbarPager
              position={index + 1}
              total={PROTOTYPES.length}
              previousLabel="Previous prototype"
              nextLabel="Next prototype"
              direction="horizontal"
              onPrevious={() => {
                const prev = PROTOTYPES[index - 1]
                if (prev) go('prototypes', prev.id)
              }}
              onNext={() => {
                const next = PROTOTYPES[index + 1]
                if (next) go('prototypes', next.id)
              }}
            />
            <Button size="sm" variant="outline" asChild>
              <a href="builder.html" target="_blank" rel="noopener noreferrer">
                <Icon name="external" />
                App editor
              </a>
            </Button>
          </Cluster>
        </div>

        <section id={prototype.id} aria-labelledby={`${prototype.id}-title`}>
          <h2 id={`${prototype.id}-title`} tabIndex={-1} className="sr-only">{prototype.title}</h2>
          <Column gap="md">
            <Cluster gap="sm" justify="between" wrap align="center">
              <Cluster gap="sm" role="group" aria-label="Preview settings" wrap align="center">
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
                <div className="w-60 max-w-full min-w-0">
                  <Select
                    aria-label="Artistic style"
                    options={STYLE_OPTIONS}
                    value={selectedStyle}
                    animated={animated}
                    onValueChange={(v) => setSelectedStyle(isAmbientId(v) ? v : 'default')}
                  />
                </div>
              </Cluster>

              <Cluster gap="xs" align="center">
                {activeAmbient !== suggestedAmbient ? (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedStyle(suggestedAmbient)}>
                    <Icon name="colors" />
                    Try {ambientById(suggestedAmbient).label}
                  </Button>
                ) : null}
                {onOpenLook ? (
                  <Button variant="ghost" size="sm" onClick={onOpenLook}>
                    <Icon name="sliders" />
                    Theme in Look
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" onAction={() => setRun((current) => current + 1)}>
                  <Icon name="refresh" />
                  Reset preview
                </Button>
              </Cluster>
            </Cluster>

            <div
              className={device === 'phone' ? '-mx-4 flex min-w-0 justify-center pb-2 @md/showcase:mx-0' : 'min-w-0 pb-2'}
              role="group"
              aria-label={`${prototype.name} live preview`}
            >
              <App key={`${prototype.id}:${device}:${host}:${run}`} device={device} host={host} animated={animated} density={density} look={effectiveLook} />
            </div>
            <Text as="p" variant="note">{prompt}</Text>
            <div role="status" className="sr-only">
              {run > 0 ? <span key={run}>Preview reset to sample data.</span> : null}
            </div>
            {activeAmbient ? <StyleSnippet ambient={activeAmbient} /> : null}
          </Column>
        </section>

        <HostGuide open={id === 'examples-hosts'} />
      </Column>
    </div>
  )
}
