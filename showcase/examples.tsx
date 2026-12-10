// The showcase's app prototype gallery: one live prototype at a time with a clean single-row selector + pager
// (replacing the wall of buttons) and zero duplicated Look controls.
import * as React from 'react'
import { AMBIENTS, DEFAULT_SOUND_VOLUME, DIRECTIONS, directionById, directionTheme, directionTone, isDirectionId, INTERACTION_SOUND_CUES, IconProvider, ambientById, ambientTheme, ambientTone, colorTheme, fontById, interactionSoundFor, isAmbientId, playInteractionSound, themeVariables, useWords, type AmbientId, type AmbientIconPackId, type DirectionId, type FontId, type DensityId, type ThemeDef } from '../src/index'
import { Badge, Button, Cluster, Column, Heading, Icon, Switch, Text, ToggleGroup, ToggleGroupItem, type IconName, type SelectGroup, type SelectOption } from '../src/primitives'
import { Disclosure } from '../src/components'
import type { KeptSound } from '../src/assemblies'
import { PROTOTYPES, findPrototype, type PrototypeId } from './catalog'
import { Almanac, THEME as almanacTheme } from './almanac'
import { Daylist, THEME as daylistTheme } from './daylist'
import { AMBIENT_PACKS, Host, type AppProps, type Device, type HostKind, type Look } from './hosts'
import { useLocalAmbientSoundSamples } from './local-sound-samples'
import { LeafNotes, THEME as leafNotesTheme } from './leaf-notes'
import { ChoiceGallery, Go, See, Step } from './parts'
import { Mailroom, THEME as mailroomTheme } from './mailroom'
import { Runbench, THEME as runbenchTheme } from './runbench'
import { DiskSweep, THEME as diskSweepTheme } from './disk-sweep'
import { App as Errands } from './written/errands'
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
const errandsTheme = colorTheme({ id: 'errands', label: 'Errands', color: '#00675b' })

function SignupExample(props: AppProps) {
  return <Host {...props} app="field-studio" theme={signupTheme} address="field-studio.example/signup"><Signup /></Host>
}
function PlateExample(props: AppProps) {
  return <Host {...props} app="plate" theme={plateTheme} address="plate.example"><Plate ambient={props.look.ambient} direction={props.look.direction} /></Host>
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

function ErrandsExample(props: AppProps) {
  return <Host {...props} app="errands" theme={errandsTheme} address="errands.example"><Errands /></Host>
}

type PrototypeWireframe = 'kanban' | 'split' | 'terminal' | 'treemap' | 'sheet' | 'auth' | 'ring' | 'feed' | 'player' | 'cover' | 'schedule' | 'hub'

const PREVIEWS: Record<PrototypeId, {
  app: React.ComponentType<AppProps>
  theme: ThemeDef
  category: 'workspace' | 'mobile'
  wireframe: PrototypeWireframe
  mode: 'both' | 'native' | 'web'
  prompt: string
}> = {
  'examples-daylist': { app: Daylist, theme: daylistTheme, category: 'workspace', wireframe: 'kanban', mode: 'both', prompt: 'Move a task on the Board or schedule one from the Stack.' },
  'examples-mailroom': { app: Mailroom, theme: mailroomTheme, category: 'workspace', wireframe: 'split', mode: 'both', prompt: 'Read the proposal, preview its attachment, and send a demo reply.' },
  'examples-runbench': { app: Runbench, theme: runbenchTheme, category: 'workspace', wireframe: 'terminal', mode: 'native', prompt: 'Answer the paused run, then follow its plan and terminal output.' },
  'examples-disk-sweep': { app: DiskSweep, theme: diskSweepTheme, category: 'workspace', wireframe: 'treemap', mode: 'native', prompt: 'Inspect a finding, review the cleanup, and see the space reclaimed in History.' },
  'examples-leaf-notes': { app: LeafNotes, theme: leafNotesTheme, category: 'workspace', wireframe: 'sheet', mode: 'both', prompt: 'Edit a note or create one, then try archiving and restoring it.' },
  'examples-almanac': { app: Almanac, theme: almanacTheme, category: 'workspace', wireframe: 'sheet', mode: 'both', prompt: 'Open a page from the tree, follow its index and a footnote, then turn to the next page.' },
  'examples-field-studio': { app: SignupExample, theme: signupTheme, category: 'workspace', wireframe: 'auth', mode: 'web', prompt: 'Set up a sample workspace and walk through onboarding.' },
  'examples-plate': { app: PlateExample, theme: plateTheme, category: 'mobile', wireframe: 'ring', mode: 'web', prompt: 'Log a meal or glass of water, then drag or resize the Today bento widgets; the one large figure stays on top.' },
  'examples-ridge': { app: TrailsExample, theme: trailsTheme, category: 'mobile', wireframe: 'feed', mode: 'web', prompt: 'Open Week and choose a different day. The week stays in view as the walk below changes.' },
  'examples-needle': { app: RecordsExample, theme: recordsTheme, category: 'mobile', wireframe: 'player', mode: 'web', prompt: 'Spin or flick the vinyl to scrub, switch tracks on the turntable, or pick another record from the library.' },
  'examples-farther': { app: FartherExample, theme: fartherTheme, category: 'mobile', wireframe: 'cover', mode: 'web', prompt: 'Start on the first screen and go on with email or Apple: one question, the alerts, then the home.' },
  'examples-hours': { app: HoursExample, theme: hoursTheme, category: 'mobile', wireframe: 'schedule', mode: 'web', prompt: 'Choose another day in the week strip: the hours below change and the strip stays.' },
  'examples-stride': { app: StrideExample, theme: strideTheme, category: 'mobile', wireframe: 'ring', mode: 'web', prompt: 'Open the Morning run: its route, its three figures and the splits, then save and undo.' },
  'examples-pocket-ledger': { app: WalletExample, theme: walletTheme, category: 'mobile', wireframe: 'hub', mode: 'web', prompt: 'Review a bill and record the sample payment. Find the same payee, amount and reference on the receipt.' },
  'examples-errands': { app: ErrandsExample, theme: errandsTheme, category: 'mobile', wireframe: 'schedule', mode: 'web', prompt: 'Filter by a project, search, group by project and tick a task: the rows change, the head and its tools stay, and every row keeps its height and its columns.' },
}

type PrototypeOption = SelectOption & { id: PrototypeId; icon: IconName; wireframe: PrototypeWireframe; category: 'workspace' | 'mobile' }

const PROTOTYPE_GROUPS: SelectGroup<PrototypeOption>[] = [
  {
    label: 'Workspaces & desktop',
    options: PROTOTYPES.filter((item) => PREVIEWS[item.id].category === 'workspace').map(({ id, name, title, icon }) => ({
      value: id,
      id,
      label: name,
      description: title.split(' · ')[1] ?? title,
      icon,
      wireframe: PREVIEWS[id].wireframe,
      category: 'workspace' as const,
    })),
  },
  {
    label: 'Mobile-first apps',
    options: PROTOTYPES.filter((item) => PREVIEWS[item.id].category === 'mobile').map(({ id, name, title, icon }) => ({
      value: id,
      id,
      label: name,
      description: title.split(' · ')[1] ?? title,
      icon,
      wireframe: PREVIEWS[id].wireframe,
      category: 'mobile' as const,
    })),
  },
]

const STYLE_META: Readonly<Record<AmbientId, { readonly market: string; readonly fit: string; readonly packSymbol: string; readonly packEntry: string | null; readonly sampleIcon: IconName }>> = {
  neotokyo: { market: 'Programming · DevOps · AI', fit: 'Code workspaces, terminals, telemetry HUDs and real-time engineering tools', packSymbol: 'NEOTOKYO_ICONS', packEntry: '@acaprino/sigrid/icons-neotokyo', sampleIcon: 'threads' },
  desk: { market: 'Finance · Trading · Ops', fit: 'Multi-panel Dock workstations, financial consoles, ERP grids and high-density tables', packSymbol: 'TABLER_ICONS', packEntry: '@acaprino/sigrid/icons-tabler', sampleIcon: 'stats' },
  corporate: { market: 'Management · B2B · Team', fit: 'Project management, billing, team mail, CRM and structured enterprise workflows', packSymbol: 'LUCIDE_ICONS', packEntry: '@acaprino/sigrid/icons-lucide', sampleIcon: 'mail' },
  warm: { market: 'Personal · Lifestyle · Consumer', fit: 'Habit trackers, travel, wellness, food diaries and friendly mobile-first apps', packSymbol: 'PHOSPHOR_ICONS', packEntry: '@acaprino/sigrid/icons-phosphor', sampleIcon: 'home' },
  focus: { market: 'Productivity · ADHD · Focus', fit: 'Daily task stacks, single-item triage, calm calendars and low-noise work sessions', packSymbol: 'DREAMDIVER_ICONS', packEntry: null, sampleIcon: 'focus' },
  editorial: { market: 'Learning · Knowledge · Reading', fit: 'Course readers, wikis, notes, documentation and long-form study tools', packSymbol: 'XIOX_ICONS', packEntry: '@acaprino/sigrid/icons-xiox', sampleIcon: 'file' },
  kinetic: { market: 'Sport · Fitness · Nutrition', fit: 'Athletic calm — calorie & macro trackers, workout logs, running splits and clean mobile-first telemetry', packSymbol: 'PHOSPHOR_ICONS', packEntry: '@acaprino/sigrid/icons-phosphor', sampleIcon: 'trophy' },
}

/** A style of the preview: the app's own, a direction (the physics as well as the colours) or an ambient. */
type StyleId = 'default' | AmbientId | `direction:${DirectionId}`
type StyleOption = SelectOption & { value: StyleId; ambient: AmbientId | null; direction: DirectionId | null }

const directionStyle = (id: DirectionId): StyleId => `direction:${id}`
const directionOf = (style: string | null): DirectionId | null => {
  const id = style?.startsWith('direction:') ? style.slice('direction:'.length) : null
  return isDirectionId(id) ? id : null
}
const DIRECTION_ICON: Readonly<Record<DirectionId, IconName>> = { dreamdiver: 'layers', neotokyo: 'threads', desk: 'stats', kinetic: 'home', clean: 'file' }

const DEFAULT_STYLE: StyleOption = { value: 'default', label: 'App default', description: 'The app’s own look', ambient: null, direction: null }
const DIRECTION_STYLES: StyleOption[] = DIRECTIONS.map((d) => ({ value: directionStyle(d.id), label: d.label, description: d.description, ambient: null, direction: d.id }))
const AMBIENT_STYLES: StyleOption[] = AMBIENTS.map((a) => ({ value: a.id, label: a.label, description: STYLE_META[a.id].market, ambient: a.id, direction: null }))

function AmbientMiniPreview({ ambient, direction = null, vars }: { ambient: AmbientId | null; direction?: DirectionId | null; vars: Record<string, string> }) {
  const def: { font: FontId; heading: { font: FontId; stretch?: string | undefined } | null; numeric?: { font: FontId; stretch?: string | undefined } | null | undefined; iconPack: AmbientIconPackId } | null = direction ? directionById(direction) : ambient ? ambientById(ambient) : null
  const sampleIcon: IconName = direction ? DIRECTION_ICON[direction] : ambient ? STYLE_META[ambient].sampleIcon : 'colors'
  const style: React.CSSProperties = {
    ...(vars as React.CSSProperties),
    '--font-sans': fontById(def ? def.font : 'instrument').stack,
    '--font-heading': fontById(def?.heading ? def.heading.font : def ? def.font : 'instrument').stack,
    '--font-heading-stretch': def?.heading?.stretch ?? 'normal',
    '--font-numeric': fontById(def?.numeric ? def.numeric.font : def ? def.font : 'instrument').stack,
    '--font-numeric-stretch': def?.numeric?.stretch ?? 'normal',
  } as React.CSSProperties
  const icon = def ? (
    <IconProvider pack={AMBIENT_PACKS[def.iconPack]}>
      <Icon name={sampleIcon} className="size-3 text-accent" />
    </IconProvider>
  ) : (
    <Icon name="colors" className="size-3 text-accent" />
  )
  return (
    <div style={style} className="flex min-h-16 w-full overflow-hidden rounded-md bg-paper text-ink outline-1 -outline-offset-1 outline-(--image-outline)">
      <div className="flex w-8 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-1.5">
        <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
        <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/30" />
        <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between p-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate font-heading text-xs leading-none text-ink">Aa</span>
          <span className="font-numeric text-2xs leading-none font-semibold text-ink">1,701</span>
          {icon}
        </div>
        <div className="flex items-center justify-between gap-1.5 rounded-sm border border-line bg-raised px-1.5 py-1">
          <span className="h-2.5 w-8 rounded-(--radius-button,var(--radius-md)) bg-primary" />
          <span className="size-2 rounded-(--radius-chip,var(--radius-md)) bg-spot" />
        </div>
      </div>
    </div>
  )
}

function PrototypeMiniPreview({ option, vars }: { option: PrototypeOption; vars: Record<string, string> }) {
  const style = vars as React.CSSProperties
  if (option.category === 'mobile') {
    return (
      <div style={style} className="flex h-16 w-full items-center justify-center rounded-md bg-paper-2 p-1.5 outline-1 -outline-offset-1 outline-(--image-outline)">
        <div className="flex h-full w-14 flex-col justify-between overflow-hidden rounded-sm border border-line bg-paper p-1.5">
          {option.wireframe === 'ring' ? (
            <>
              <span className="mx-auto size-5 rounded-full border-2 border-accent-mark" />
              <div className="flex flex-col gap-1">
                <span className="h-1 w-full rounded-sm bg-ink/25" />
                <span className="h-1 w-3/4 rounded-sm bg-ink/15" />
              </div>
            </>
          ) : option.wireframe === 'feed' ? (
            <>
              <div className="flex gap-1">
                <span className="h-1.5 w-4 rounded-full bg-primary" />
                <span className="h-1.5 w-4 rounded-full bg-ink/15" />
              </div>
              <span className="h-5 w-full rounded-sm bg-accent-soft" />
              <span className="h-2 w-full rounded-sm bg-raised" />
            </>
          ) : option.wireframe === 'player' ? (
            <>
              <span className="mx-auto size-6 rounded-full border-2 border-accent-mark/50 bg-ink/80" />
              <span className="h-1 w-full rounded-full bg-primary" />
            </>
          ) : option.wireframe === 'cover' ? (
            <>
              <span className="h-6 w-full rounded-sm bg-accent-soft" />
              <div className="flex flex-col gap-0.5 rounded-sm bg-raised p-1">
                <span className="h-1.5 w-full rounded-sm bg-primary" />
              </div>
            </>
          ) : option.wireframe === 'schedule' ? (
            <>
              <div className="grid grid-cols-5 gap-0.5">
                <span className="h-1.5 rounded-sm bg-ink/15" />
                <span className="h-1.5 rounded-sm bg-primary" />
                <span className="h-1.5 rounded-sm bg-ink/15" />
                <span className="h-1.5 rounded-sm bg-ink/15" />
                <span className="h-1.5 rounded-sm bg-ink/15" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="h-2 w-full rounded-sm bg-selected" />
                <span className="h-2 w-4/5 rounded-sm bg-ink/12" />
              </div>
            </>
          ) : (
            <div className="grid flex-1 grid-cols-2 gap-1">
              <span className="rounded-sm bg-selected" />
              <span className="rounded-sm bg-ink/10" />
              <span className="rounded-sm bg-ink/10" />
              <span className="rounded-sm bg-accent-soft" />
            </div>
          )}
        </div>
      </div>
    )
  }
  return (
    <div style={style} className="flex h-16 w-full overflow-hidden rounded-md bg-paper text-ink outline-1 -outline-offset-1 outline-(--image-outline)">
      {option.wireframe !== 'auth' ? (
        <div className="flex w-7 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-1.5">
          <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
          <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
          <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-1.5">
        {option.wireframe === 'kanban' ? (
          <div className="grid flex-1 grid-cols-3 gap-1">
            <span className="rounded-sm border border-line bg-raised" />
            <span className="rounded-sm border border-accent-mark bg-selected" />
            <span className="rounded-sm border border-line bg-raised" />
          </div>
        ) : option.wireframe === 'split' ? (
          <div className="grid flex-1 grid-cols-[2fr_3fr] gap-1">
            <div className="flex flex-col gap-1">
              <span className="h-2.5 rounded-sm bg-selected" />
              <span className="h-2.5 rounded-sm bg-ink/10" />
              <span className="h-2.5 rounded-sm bg-ink/10" />
            </div>
            <span className="rounded-sm border border-line bg-raised" />
          </div>
        ) : option.wireframe === 'terminal' ? (
          <>
            <span className="h-5 w-full rounded-sm border border-line bg-raised" />
            <span className="flex-1 rounded-sm bg-ink/85" />
          </>
        ) : option.wireframe === 'treemap' ? (
          <div className="grid flex-1 grid-cols-3 gap-1">
            <span className="col-span-2 rounded-sm bg-accent-soft border border-accent-mark/40" />
            <div className="flex flex-col gap-1">
              <span className="flex-1 rounded-sm bg-selected" />
              <span className="flex-1 rounded-sm bg-ink/12" />
            </div>
          </div>
        ) : option.wireframe === 'auth' ? (
          <div className="mx-auto my-auto flex w-20 flex-col gap-1 rounded-sm border border-line bg-raised p-1.5">
            <span className="h-1.5 w-10 rounded-sm bg-ink/30" />
            <span className="h-2 w-full rounded-sm border border-line" />
            <span className="h-2 w-full rounded-sm bg-primary" />
          </div>
        ) : (
          <>
            <div className="flex gap-1">
              <span className="h-2 w-8 rounded-sm bg-selected" />
              <span className="h-2 w-7 rounded-sm bg-ink/10" />
            </div>
            <div className="flex flex-1 flex-col gap-1 rounded-sm border border-line bg-raised p-1.5">
              <span className="h-1.5 w-3/4 rounded-sm bg-ink/30" />
              <span className="h-1 w-full rounded-sm bg-ink/15" />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const RECOMMENDED_STYLE: Readonly<Record<PrototypeId, AmbientId>> = {
  'examples-daylist': 'focus',
  'examples-mailroom': 'corporate',
  'examples-runbench': 'neotokyo',
  'examples-disk-sweep': 'desk',
  'examples-leaf-notes': 'editorial',
  'examples-almanac': 'editorial',
  'examples-field-studio': 'corporate',
  'examples-plate': 'kinetic',
  'examples-ridge': 'kinetic',
  'examples-needle': 'warm',
  'examples-farther': 'warm',
  'examples-hours': 'focus',
  'examples-stride': 'kinetic',
  'examples-pocket-ledger': 'corporate',
  'examples-errands': 'focus',
}

// The direction each app belongs to, now that the look is a direction's and «calm» a profile of its dials. Almanac is
// a pattern of reading of the base and belongs to none.
const RECOMMENDED_DIRECTION: Readonly<Partial<Record<PrototypeId, DirectionId>>> = {
  'examples-daylist': 'clean',
  'examples-errands': 'clean',
  'examples-hours': 'clean',
  'examples-mailroom': 'clean',
  'examples-field-studio': 'clean',
  'examples-pocket-ledger': 'clean',
  'examples-runbench': 'neotokyo',
  'examples-disk-sweep': 'desk',
  'examples-leaf-notes': 'dreamdiver',
  'examples-plate': 'kinetic',
  'examples-ridge': 'kinetic',
  'examples-stride': 'kinetic',
  'examples-needle': 'kinetic',
  'examples-farther': 'kinetic',
}

function StyleSnippet({ ambient, soundVolume }: { ambient: AmbientId; soundVolume: number }) {
  const def = ambientById(ambient)
  const meta = STYLE_META[ambient]
  const words = useWords().soundSettings
  const ambientSamples = useLocalAmbientSoundSamples(ambient)
  const previewVolume = soundVolume > 0 ? soundVolume : DEFAULT_SOUND_VOLUME
  const soundSymbol = `${def.soundPack.toUpperCase()}_SOUNDS`
  const code = [
    `import { IconProvider, InteractionSound, ambientTheme, ambientTone, applyAmbient${meta.packEntry ? '' : `, ${meta.packSymbol}`} } from '@acaprino/sigrid'`,
    ...(meta.packEntry ? [`import { ${meta.packSymbol} } from '${meta.packEntry}'`] : []),
    `import { ${soundSymbol} } from '@acaprino/sigrid/sounds-${def.soundPack}'`,
    `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
    ``,
    `const theme = ambientTheme({ ambient: '${def.id}' }) // pass color: '#rrggbb' for your brand`,
    `applyKeptScheme({ theme, tone: ambientTone('${def.id}'), storageKey: 'app.scheme' })`,
    `applyAmbient(document.documentElement, '${def.id}')`,
    `// Wrap root with <IconProvider pack={${meta.packSymbol}}> and <InteractionSound {...sound} pack="${def.soundPack}" samples={${soundSymbol}} />`,
  ].join('\n')
  const fontSummary = [
    fontById(def.font).label,
    ...(def.heading ? [`${fontById(def.heading.font).label} titles`] : []),
    ...(def.numeric ? [`${fontById(def.numeric.font).label} figures`] : []),
    def.density,
  ].join(' · ')
  return (
    <Disclosure label={`Artistic style: ${def.label} (${meta.market})`} summary={fontSummary}>
      <Column gap="sm">
        <Text as="p" variant="soft">{meta.fit}. Recommended pack: <code>{meta.packSymbol}</code>, sound pack <code>{def.soundPack}</code> (`{def.material}`, `{def.harmony}`, `{def.tone}`).</Text>
        <Cluster gap="xs" align="center" wrap>
          <Badge variant="outline">{ambientSamples ? 'Recorded WAVs' : 'Web Audio'}</Badge>
          {INTERACTION_SOUND_CUES.map((cue) => (
            <Button
              key={cue}
              size="sm"
              variant="outline"
              onClick={() => {
                playInteractionSound(interactionSoundFor(def.soundPack, cue), {
                  volume: previewVolume,
                  respectReducedMotion: false,
                  samples: ambientSamples,
                })
              }}
            >
              <Icon name="play" />
              {words.sampleSounds?.[cue] ?? cue}
            </Button>
          ))}
        </Cluster>
        <See view="foundations" id="sound-sets">Compare all sound sets</See>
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
  onSound,
  onOpenLook,
}: {
  id: string
  animated: boolean
  density: DensityId
  look: Look
  onSound?: (next: Partial<KeptSound>) => void
  onOpenLook?: () => void
}) {
  const go = React.useContext(Go)
  const [selectedDevice, selectDevice] = React.useState<Device>(() => {
    const device = new URLSearchParams(location.search).get('device')
    if (device === 'phone' || device === 'desktop') return device
    return matchMedia('(width < 720px)').matches ? 'phone' : 'desktop'
  })
  const [selectedHost, selectHost] = React.useState<HostKind>(() => new URLSearchParams(location.search).get('host') === 'native' ? 'native' : 'web')
  const [selectedStyle, setSelectedStyle] = React.useState<StyleId>(() => {
    const query = new URLSearchParams(location.search)
    const direction = query.get('direction')
    if (isDirectionId(direction)) return directionStyle(direction)
    const raw = query.get('ambient')
    return isAmbientId(raw) ? raw : 'default'
  })
  const [run, setRun] = React.useState(0)

  const prototype = findPrototype(id) ?? PROTOTYPES[0]
  const { app: App, mode, prompt } = PREVIEWS[prototype.id]
  const device = mode === 'native' ? 'desktop' : selectedDevice
  const host = mode === 'both' ? selectedHost : mode
  const activeDirection = directionOf(selectedStyle)
  const activeAmbient: AmbientId | null = isAmbientId(selectedStyle) ? selectedStyle : null
  const suggestedAmbient = RECOMMENDED_STYLE[prototype.id]
  const suggestedDirection = RECOMMENDED_DIRECTION[prototype.id] ?? null
  const effectiveLook: Look = { ...look, ambient: activeAmbient, direction: activeDirection }
  const prototypeVars = React.useMemo(
    () =>
      Object.fromEntries(
        PROTOTYPES.map(({ id }) => [id, themeVariables({ theme: PREVIEWS[id].theme, scheme: look.scheme })]),
      ) as Record<PrototypeId, Record<string, string>>,
    [look.scheme],
  )
  const ambientVars = React.useMemo(
    () =>
      Object.fromEntries(
        AMBIENTS.map((a) => [a.id, themeVariables({ theme: ambientTheme({ ambient: a.id }), scheme: look.scheme, tone: ambientTone(a.id) })]),
      ) as Record<AmbientId, Record<string, string>>,
    [look.scheme],
  )
  // A direction is shown in its own colour: it is a whole look, seen as it was made.
  const directionVars = React.useMemo(
    () =>
      Object.fromEntries(
        DIRECTIONS.map((d) => [d.id, themeVariables({ theme: directionTheme({ direction: d.id }), scheme: look.scheme, tone: directionTone(d.id) })]),
      ) as Record<DirectionId, Record<string, string>>,
    [look.scheme],
  )
  const styleVarsFor = (option: StyleOption) => (option.direction ? directionVars[option.direction] : option.ambient ? ambientVars[option.ambient] : prototypeVars[prototype.id])
  const styleTile = (option: StyleOption) => ({
    value: option.value,
    label: option.label,
    description: option.description,
    badge: (option.direction !== null && option.direction === suggestedDirection) || (option.ambient !== null && option.ambient === suggestedAmbient) ? 'Suggested for this app' : undefined,
    preview: <AmbientMiniPreview ambient={option.ambient} direction={option.direction} vars={styleVarsFor(option)} />,
  })

  return (
    <div data-showcase-page="app prototypes" className="pt-4">
      <Column gap="md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Column gap="xs">
            <Heading id="showcase-title" tabIndex={-1} size="section">App prototypes</Heading>
            <Text as="p" variant="soft">Fifteen whole apps made only of Sigrid&apos;s parts. Choose one, dress it in a style, then use it.</Text>
          </Column>
          <Button size="sm" variant="outline" asChild>
            <a href="builder.html" target="_blank" rel="noopener noreferrer">
              <Icon name="external" />
              App editor
            </a>
          </Button>
        </div>

        <Step n={1} title="Choose an app" hint={`${prototype.name} · ${prototype.title.split(' · ')[1] ?? prototype.title}`}>
          <ChoiceGallery<PrototypeId>
            label="App"
            value={prototype.id}
            onValueChange={(value) => go('prototypes', value)}
            groups={PROTOTYPE_GROUPS.map((group) => ({
              label: group.label,
              options: group.options.map((option) => ({
                value: option.id,
                label: option.label,
                description: option.description,
                preview: <PrototypeMiniPreview option={option} vars={prototypeVars[option.id]} />,
              })),
            }))}
          />
        </Step>

        <Step
          n={2}
          title="Choose a style"
          hint="Colours, corners, type, icons, sounds and frame change together."
          end={onOpenLook ? (
            <Button variant="ghost" size="sm" onClick={onOpenLook}>
              <Icon name="sliders" />
              Fine-tune in Look
            </Button>
          ) : null}
        >
          <ChoiceGallery<StyleId>
            label="Style"
            value={selectedStyle}
            onValueChange={setSelectedStyle}
            options={[styleTile(DEFAULT_STYLE)]}
            groups={[
              { label: 'Directions', options: DIRECTION_STYLES.map(styleTile) },
              { label: 'Ambients', options: AMBIENT_STYLES.map(styleTile) },
            ]}
          />
        </Step>

        <section id={prototype.id} aria-labelledby={`${prototype.id}-title`}>
          <h2 id={`${prototype.id}-title`} tabIndex={-1} className="sr-only">{prototype.title}</h2>
          <Column gap="md">
            <Step n={3} title="Use it" hint={prompt}>
              <Cluster gap="md" justify="between" wrap align="center">
                <Cluster gap="md" role="group" aria-label="Preview settings" wrap align="center">
                  {mode !== 'native' ? (
                    <Cluster gap="sm" align="center">
                      <Text variant="note">Device</Text>
                      <ToggleGroup aria-label="Preview device" value={device} onValueChange={selectDevice} animated={animated}>
                        <ToggleGroupItem value="desktop">Computer</ToggleGroupItem>
                        <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
                      </ToggleGroup>
                    </Cluster>
                  ) : null}
                  <Cluster gap="sm" align="center">
                    <Text variant="note">Window</Text>
                    {mode === 'both' ? (
                      <ToggleGroup aria-label="Preview host" value={host} onValueChange={selectHost} animated={animated}>
                        <ToggleGroupItem value="web">Browser</ToggleGroupItem>
                        <ToggleGroupItem value="native">Tauri</ToggleGroupItem>
                      </ToggleGroup>
                    ) : <Text variant="note">{mode === 'native' ? 'Desktop app (Tauri) only' : 'Browser only'}</Text>}
                  </Cluster>
                </Cluster>
                <Cluster gap="sm" align="center">
                  {onSound ? (
                    <Switch checked={look.sound?.enabled ?? false} onCheckedChange={(enabled) => onSound({ enabled })} animated={animated}>
                      Sounds
                    </Switch>
                  ) : null}
                  <Button variant="ghost" size="sm" onAction={() => setRun((current) => current + 1)}>
                    <Icon name="refresh" />
                    Start over
                  </Button>
                </Cluster>
              </Cluster>
            </Step>

            <div
              className={device === 'phone' ? '-mx-4 flex min-w-0 justify-center pb-2 @md/showcase:mx-0' : 'min-w-0 pb-2'}
              role="group"
              aria-label={`${prototype.name} live preview`}
            >
              <App key={`${prototype.id}:${device}:${host}:${run}`} device={device} host={host} animated={animated} density={density} look={effectiveLook} />
            </div>
            <div role="status" className="sr-only">
              {run > 0 ? <span key={run}>Preview reset to sample data.</span> : null}
            </div>
            {activeAmbient ? <StyleSnippet ambient={activeAmbient} soundVolume={look.sound?.volume ?? DEFAULT_SOUND_VOLUME} /> : null}
          </Column>
        </section>

        <HostGuide open={id === 'examples-hosts'} />
      </Column>
    </div>
  )
}
