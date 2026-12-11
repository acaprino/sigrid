// Tier 2 · Archetypes page: every archetype renders with the exact same four sections —
// 1. Spec card (who it is for, real origin app, and closed choices: surfaces, edges, corners, density, fonts, icons, sounds)
// 2. Window frame (Desktop and Phone 390px frames side by side)
// 3. Flagship model app (one deep multi-place application built strictly with Sigrid parts)
// 4. Side-by-side comparison (the active screen of the flagship app rendered in two directions at once)
import * as React from 'react'
import {
  DEFAULT_SOUND_VOLUME,
  ARCHETYPES,
  DREAMDIVER_ICONS,
  INTERACTION_SOUND_CUES,
  IconProvider,
  PortalContainerProvider,
  applyDensity,
  applyArchetype,
  applyTheme,
  colorTheme,
  densityVariables,
  archetypeById,
  archetypeFrame,
  fontById,
  interactionSoundFor,
  playInteractionSound,
  type ArchetypeId,
  type IconPack,
  type ThemeScheme,
} from '../src/index'
import type { KeptSound } from '../src/assemblies'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { TABLER_ICONS } from '../src/icons-tabler'
import { XIOX_ICONS } from '../src/icons-xiox'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Grid,
  Heading,
  Icon,
  Page as InnerPage,
  Select,
  Separator,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
  type SelectOption,
} from '../src/primitives'
import { CopyButton, DescriptionList } from '../src/components'
import {
  ArchetypeShell,
  StatusBar,
  StatusCell,
  WindowControls,
  type ArchetypePlace,
} from '../src/layout'
import { DIRECTION_CHAPTERS } from './catalog'
import { CleanDemo, OFFICE_SEEDS, type CleanPlaceId } from './clean-demo'
import { DESK_SEEDS, DeskDemo, type DeskPlaceId } from './desk-demo'
import { DreamdiverDemo, SUITE_SEEDS, type DreamdiverPlaceId } from './dreamdiver-demo'
import { KINETIC_SEEDS, KineticDemo, type KineticPlaceId } from './kinetic-demo'
import { useLocalAmbientSoundSamples } from './local-sound-samples'
import { NEOTOKYO_SEEDS, NeoTokyoDemo, type NeoTokyoPlaceId } from './neotokyo-demo'
import { Page } from './parts'
import { touchDensity } from './phone'

export type SkinChoice = 'base' | ArchetypeId

export const DIRECTION_ICON_PACKS: Readonly<Record<string, IconPack>> = {
  base: DREAMDIVER_ICONS,
  dreamdiver: DREAMDIVER_ICONS,
  neotokyo: NEOTOKYO_ICONS,
  desk: LUCIDE_ICONS,
  kinetic: PHOSPHOR_ICONS,
  clean: LUCIDE_ICONS,
  lucide: LUCIDE_ICONS,
  tabler: TABLER_ICONS,
  phosphor: PHOSPHOR_ICONS,
  xiox: XIOX_ICONS,
  remix: REMIX_ICONS,
}

type SeedOption = { readonly id: string; readonly label: string; readonly color: string }

type DirectionMeta = {
  readonly audience: string
  readonly originApp: string
  readonly surfacesSummary: string
  readonly physicsSummary: string
  readonly cornersSummary: string
  readonly selectionSummary: string
  readonly seeds: readonly SeedOption[]
  readonly defaultDevice: 'desktop' | 'phone'
  readonly places: readonly ArchetypePlace[]
}

const DIRECTION_META: Readonly<Record<ArchetypeId, DirectionMeta>> = {
  dreamdiver: {
    audience: 'Native desktop suites, knowledge studios, creative workbenches, and multi-tool environments',
    originApp: 'Imago desktop host (Daodan, Xiox, Muro, Shinatama, Mukade)',
    surfacesSummary: 'Slate-tinted outer window ground carrying an elevated neutral work sheet',
    physicsSummary: 'Machined control bevels, layered drop shadows, boxed keycaps, bold 700 top tabs',
    cornersSummary: 'Soft 4 / 6 / 10 px (4 px compact chips)',
    selectionSummary: 'Brand accent selection tint and indicator bar',
    seeds: SUITE_SEEDS,
    defaultDevice: 'desktop',
    places: [
      { id: 'triage', label: 'Triage', icon: 'tasks' },
      { id: 'board', label: 'Board', icon: 'structure' },
      { id: 'studio', label: 'Voice', icon: 'volume' },
      { id: 'vault', label: 'Vault', icon: 'layers' },
      { id: 'preferences', label: 'Suite', icon: 'sliders' },
    ],
  },
  neotokyo: {
    audience: 'AI engineering studios, multi-agent orchestrators, DevOps consoles, and real-time telemetry HUDs',
    originApp: 'Relay HUD · Section 9 industrial agent & code studio',
    // design-check-ignore-next-line color-value: documented direction surface hex
    surfacesSummary: 'Clinical ice-titanium (#edf2f7 / #ffffff) in light; abyssal blue-obsidian (#090e18 / #0e1625) in dark',
    physicsSummary: 'Zero drop shadows on cards — 45° machined chamfers, inset steel hairlines with anodized top rim, tracked Chakra Petch uppercase headings, phosphor active/focus glow in dark',
    cornersSummary: 'Machined 0 / 2 / 2 px edges with 45° card chamfers',
    selectionSummary: 'Complementary Electric Cyan × Amber 2049 vivid signal with luminous rail bar',
    seeds: NEOTOKYO_SEEDS,
    defaultDevice: 'desktop',
    places: [
      { id: 'session', label: 'Session', icon: 'ai' },
      { id: 'relay', label: 'Relay', icon: 'branch' },
      { id: 'code', label: 'Code', icon: 'terminal' },
      { id: 'traces', label: 'Traces', icon: 'stats' },
      { id: 'gates', label: 'Gates', icon: 'key' },
    ],
  },
  desk: {
    audience: 'Trading terminals, financial execution desks, ERP blotters, and high-density operations centers',
    originApp: 'Jupiter desktop workstation (acaprino/jupiter @ ff6590f)',
    // design-check-ignore-next-line color-value: documented direction surface hex
    surfacesSummary: 'Warm paper gutters under white panels in light; a terminal’s true black under near-black panels with warm ink in dark',
    physicsSummary: 'Flat controls, modular 4 px guttered Dock panes, flush menu + workspace tabs bar (expandable to icon ribbon), dual status + keys footer',
    cornersSummary: 'Square: no rounding on panes, controls or menus',
    selectionSummary: 'Monochromatic brand accent with tabular monospaced figures everywhere',
    seeds: DESK_SEEDS,
    defaultDevice: 'desktop',
    places: [
      { id: 'terminal', label: 'Terminal', icon: 'stats' },
      { id: 'board', label: 'Board', icon: 'layout' },
      { id: 'strategy', label: 'Strategy', icon: 'branch' },
      { id: 'playbook', label: 'Playbook', icon: 'globe' },
      { id: 'journal', label: 'Journal', icon: 'file' },
    ],
  },
  kinetic: {
    audience: 'Consumer mobile apps, daily health & nutrition trackers, habit coaches, and personal lifestyle tools',
    originApp: 'Phazly Calm mobile app (acaprino/phazly-app @ 61cc37d)',
    // design-check-ignore-next-line color-value: documented direction surface hex
    surfacesSummary: 'Cool near-white (#f4f5f7) under pure white cards in light; charcoal (#161719) under #212224 cards in dark',
    physicsSummary: 'Top inner highlight + soft ambient card drop, flat 12 px buttons, protruding center BottomTabs action',
    cornersSummary: 'Generous 8 / 12 / 20 px cards, 12 px buttons, 9999 px pill chips',
    selectionSummary: 'Neutral graphite selection — leaving the brand accent strictly to one primary action and live data',
    seeds: KINETIC_SEEDS,
    defaultDevice: 'phone',
    places: [
      { id: 'home', label: 'Home', icon: 'home' },
      { id: 'diario', label: 'Diario', icon: 'notebook' },
      { id: 'coach', label: 'Coach AI', icon: 'ai' },
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'profile', label: 'Profilo', icon: 'account' },
    ],
  },
  clean: {
    audience: 'Corporate back-office suites, 3-column email clients, legal/case management, and team operations',
    originApp: 'Qamille mail & Ethel task workspaces',
    // design-check-ignore-next-line color-value: documented direction surface hex
    surfacesSummary: 'Pure white (#ffffff) work canvas with whisper cool-gray sidebar in light; crisp charcoal (#111214) in dark',
    // design-check-ignore-next-line color-value: documented direction border hex
    physicsSummary: 'Zero chrome clutter — flat controls, 1 px hairline cards (#eceef2 / #23252a) in place of drop shadows',
    cornersSummary: 'Architectural 3 / 4 / 6 px corners (4 px buttons & chips)',
    selectionSummary: 'Monochromatic single brand accent with quiet plain keyboard hints',
    seeds: OFFICE_SEEDS,
    defaultDevice: 'desktop',
    places: [
      { id: 'overview', label: 'Panoramica', icon: 'stats' },
      { id: 'records', label: 'Oggi', icon: 'check' },
      { id: 'mail', label: 'Posta', icon: 'mail' },
      { id: 'agenda', label: 'Agenda', icon: 'date' },
      { id: 'settings', label: 'Impostazioni', icon: 'settings' },
    ],
  },
}

function applySkinToElement(el: HTMLElement, skin: SkinChoice, scheme: ThemeScheme, color: string, phone: boolean) {
  if (skin === 'base') {
    applyArchetype(el, null)
    // Base neutral look around the chosen seed colour
    applyTheme(el, { theme: colorTheme({ id: 'base-compare', label: 'Base', color }), scheme })
    const measures = phone ? touchDensity('normal') : null
    if (measures) {
      for (const [k, v] of Object.entries(densityVariables(measures))) el.style.setProperty(k, v)
      el.setAttribute('data-density', measures.id)
    } else {
      applyDensity(el, 'normal')
    }
    return
  }
  applyArchetype(el, skin, { scheme, color })
  if (phone) {
    const touch = touchDensity(archetypeById(skin).density)
    for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
    el.setAttribute('data-density', touch.id)
  }
}

/** Self-contained direction host: isolates `data-archetype`, CSS tokens, icon pack, and overlay portals. */
function IsolatedDirectionStage({
  stageId,
  skin,
  scheme,
  color,
  desktop,
  width,
  height,
  label,
  caption,
  children,
}: {
  stageId?: string
  skin: SkinChoice
  scheme: ThemeScheme
  color: string
  desktop: boolean
  width?: number
  height: number
  label: string
  caption?: string
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const phone = !desktop

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    applySkinToElement(el, skin, scheme, color, phone)
  }, [skin, scheme, color, phone])

  const iconPack = skin === 'base' ? DREAMDIVER_ICONS : (DIRECTION_ICON_PACKS[archetypeById(skin).iconPack] ?? DREAMDIVER_ICONS)

  return (
    <div role="group" aria-label={label} className="flex max-w-full min-w-0 flex-col gap-2">
      {caption ? (
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-mute">
          <span>{caption}</span>
        </div>
      ) : null}
      <div className="max-w-full overflow-x-auto pb-1">
        <div
          ref={ref}
          data-stage-id={stageId}
          data-sample="direction-stage"
          data-device={desktop ? 'desktop' : 'phone'}
          data-touch-text={phone ? '' : undefined}
          style={{
            width: width ? `min(${width}px, 100%)` : '100%',
            height: `${height}px`,
            ['--app-height' as string]: `${height}px`,
          }}
          className={`relative overflow-hidden border border-line bg-paper text-ink ${desktop ? 'rounded-lg' : 'mx-auto rounded-lg'}`}
        >
          <IconProvider pack={iconPack}>
            <PortalContainerProvider container={layer}>{children}</PortalContainerProvider>
            <div
              ref={setLayer}
              data-host-layer=""
              className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto"
            />
          </IconProvider>
        </div>
      </div>
    </div>
  )
}

/** Lightweight frame anatomy preview for Section 2 ("Telaio: desktop & phone side by side"). */
function FrameAnatomyShell({
  direction,
  appName,
  places,
  activePlace,
  onPlaceChange,
  desktop,
  animated,
}: {
  direction: ArchetypeId
  appName: string
  places: readonly ArchetypePlace[]
  activePlace: string
  onPlaceChange: (place: string) => void
  desktop: boolean
  animated: boolean
}) {
  const def = archetypeById(direction)
  const frame = archetypeFrame(direction)
  const current = places.find((p) => p.id === activePlace) ?? places[0]!
  const [query, setQuery] = React.useState('')

  return (
    <ArchetypeShell
      archetype={direction}
      desktop={desktop}
      animated={animated}
      brand={{ name: frame.nav === 'tabs' ? def.label : appName, page: frame.nav === 'tabs' ? undefined : [current.label] }}
      search={
        frame.searchBar === 'inset'
          ? { label: 'Search workspace', placeholder: 'Search…', shortcut: 'Ctrl K', value: query, onValueChange: setQuery }
          : undefined
      }
      places={places}
      place={current.id}
      onPlaceChange={onPlaceChange}
      windowControls={
        desktop && frame.top !== 'none' ? (
          <div inert aria-hidden="true" className="flex self-stretch">
            <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
          </div>
        ) : undefined
      }
      status={
        frame.statusBar ? (
          <StatusBar aria-label="Frame status">
            <StatusCell tone="success">{def.label.toUpperCase()} FRAME</StatusCell>
            <StatusCell>{`${frame.shell} · nav:${frame.nav}`}</StatusCell>
          </StatusBar>
        ) : undefined
      }
    >
      <InnerPage>
        <Card
          title={`${current.label} (${desktop ? 'Desktop frame' : 'Phone 390px frame'})`}
          description={
            desktop
              ? `Shell: ${frame.shell} · Top: ${frame.top} · Navigation: ${frame.nav}`
              : 'Converges automatically to PageHead at the head and BottomTabs at thumb reach'
          }
        >
          <Cluster gap="xs" wrap>
            {places.map((p) => {
              const active = p.id === current.id
              return (
                <Button
                  key={p.id}
                  size="xs"
                  variant={active ? 'outline' : 'ghost'}
                  aria-pressed={active}
                  onClick={() => onPlaceChange(p.id)}
                >
                  <Icon name={p.icon as IconName} />
                  {p.label}
                </Button>
              )
            })}
          </Cluster>
        </Card>
      </InnerPage>
    </ArchetypeShell>
  )
}

function FlagshipAppRenderer({
  ownerDirection,
  skin,
  scheme,
  onToggleScheme,
  desktop,
  activePlace,
  onPlaceChange,
  animated,
  keysIn,
}: {
  ownerDirection: ArchetypeId
  skin: SkinChoice
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop: boolean
  activePlace: string
  onPlaceChange: (place: string) => void
  animated: boolean
  keysIn?: string
}) {
  const effectiveDirection: ArchetypeId | null = skin === 'base' ? null : skin

  switch (ownerDirection) {
    case 'dreamdiver':
      return (
        <DreamdiverDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          direction={effectiveDirection}
          useDirectionFrame={skin !== 'base'}
          desktop={desktop}
          place={activePlace as DreamdiverPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'neotokyo':
      return (
        <NeoTokyoDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          direction={effectiveDirection}
          desktop={desktop}
          place={activePlace as NeoTokyoPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'desk':
      return (
        <DeskDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          direction={effectiveDirection ?? null}
          phone={!desktop}
          place={activePlace as DeskPlaceId}
          onPlaceChange={onPlaceChange}
          keysIn={keysIn}
        />
      )
    case 'kinetic':
      return (
        <KineticDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          direction={effectiveDirection}
          desktop={desktop}
          place={activePlace as KineticPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'clean':
      return (
        <CleanDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          direction={effectiveDirection}
          useDirectionFrame={skin !== 'base'}
          desktop={desktop}
          place={activePlace as CleanPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
  }
}

type CompareOption = SelectOption & { readonly value: SkinChoice; readonly swatch: string }

export type DirectionPageProps = {
  direction: ArchetypeId
  scheme: ThemeScheme
  animated: boolean
  sound: KeptSound
  onScheme: (scheme: ThemeScheme) => void
}

export default function DirectionPage({
  direction,
  scheme,
  animated,
  sound,
  onScheme,
}: DirectionPageProps) {
  const def = archetypeById(direction)
  const chapter = DIRECTION_CHAPTERS.find((c) => c.direction === direction)!
  const meta = DIRECTION_META[direction]
  const samples = useLocalAmbientSoundSamples(def.soundPack)

  const [seedColor, setSeedColor] = React.useState<string>(def.color)
  const [activePlace, setActivePlace] = React.useState<string>(meta.places[0]!.id)
  const [appDevice, setAppDevice] = React.useState<'desktop' | 'phone'>(meta.defaultDevice)
  const [compareTarget, setCompareTarget] = React.useState<SkinChoice>('base')
  const [compareOpen, setCompareOpen] = React.useState(false)

  const toggleScheme = React.useCallback(() => {
    onScheme(scheme === 'dark' ? 'light' : 'dark')
  }, [scheme, onScheme])

  const lookSnippet = React.useMemo(
    () =>
      [
        `// src/look.ts — an app writes only the archetype and its brand seed`,
        `// design-check-ignore-next-line color-value: app brand seed`,
        `export const LOOK = { archetype: '${direction}', color: '${seedColor}' } as const`,
      ].join('\n'),
    [direction, seedColor],
  )

  const compareOptions = React.useMemo<readonly CompareOption[]>(() => {
    const baseOpt: CompareOption = {
      value: 'base',
      label: 'Base (no archetype)',
      description: 'Sigrid neutral baseline without data-archetype',
      // design-check-ignore-next-line color-value: neutral baseline swatch
      swatch: '#71717a',
    }
    const others: CompareOption[] = ARCHETYPES.filter((d) => d.id !== direction).map((d) => ({
      value: d.id,
      label: d.label,
      description: d.description,
      swatch: d.color,
    }))
    return [baseOpt, ...others]
  }, [direction])

  const uiFont = fontById(def.font).label
  const headingFont = def.heading ? `${fontById(def.heading.font).label} (${def.heading.weight})` : `${uiFont} (shared)`
  const numericFont = def.numeric ? fontById(def.numeric.font).label : `${uiFont} tabular`
  const compareIsPhone = appDevice === 'phone'
  const pageTitle = chapter.appName.toLowerCase().startsWith(def.label.toLowerCase())
    ? chapter.appName
    : `${def.label} · ${chapter.appName}`

  return (
    <Page
      title={pageTitle}
      lead={chapter.description}
      actions={
        <Cluster gap="xs" align="center" wrap>
          {meta.seeds.map((s) => {
            const active = seedColor.toLowerCase() === s.color.toLowerCase()
            return (
              <Button
                key={s.id}
                size="xs"
                variant={active ? 'outline' : 'ghost'}
                aria-pressed={active}
                onClick={() => setSeedColor(s.color)}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                  style={{ background: s.color }}
                />
                {s.label}
              </Button>
            )
          })}
        </Cluster>
      }
    >
      <Column gap="2xl">
        {/* 1. SCHEDA (Spec card) */}
        <Column as="section" aria-labelledby="direction-spec-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="direction-spec-heading">
                1 · Spec card
              </Heading>
              <Text variant="soft">
                Who {def.label} is for, which production app it comes from, and every closed decision it locks in.
              </Text>
            </Column>
            <Badge variant="secondary">{`data-archetype="${direction}"`}</Badge>
          </Cluster>

          <div className="grid gap-4 @3xl/showcase:grid-cols-2">
            <Card title="Identity, surfaces &amp; physics" description={`Origin: ${meta.originApp}`}>
              <DescriptionList
                items={[
                  { name: 'For whom', value: meta.audience },
                  { name: 'Surfaces', value: meta.surfacesSummary },
                  { name: 'Edges & elevation', value: meta.physicsSummary },
                  { name: 'Corners', value: meta.cornersSummary },
                  { name: 'Selection & accent', value: meta.selectionSummary },
                  {
                    name: 'Measures',
                    value: `${def.density.control.md}/${def.density.control.sm}/${def.density.control.xs} px controls · ${def.density.row.height} px rows`,
                  },
                ]}
              />
            </Card>

            <Card
              title="Typography, icons, motion &amp; sound"
              description="Closed sensory profile paired with the window frame"
              end={<CopyButton size="xs" label="Copy look.ts" value={lookSnippet} showLabel />}
            >
              <Column gap="md">
                <DescriptionList
                  items={[
                    { name: 'Interface & titles', value: `${uiFont} · Titles: ${headingFont}` },
                    { name: 'Figures & code', value: numericFont },
                    { name: 'Icon pack', value: def.iconPack, code: true },
                    { name: 'Motion feel', value: `${def.motion.ease} · pace ${def.motion.pace}×` },
                    {
                      name: 'Window frame',
                      value: `${def.frame.shell} · top:${def.frame.top} · nav:${def.frame.nav}${def.frame.statusBar ? ' · status' : ''}`,
                      code: true,
                    },
                  ]}
                />
                <Separator />
                <Cluster justify="between" align="center" wrap>
                  <Text variant="caption">{`Audition ${def.soundPack ?? 'base'} sound cues:`}</Text>
                  <Cluster gap="xs" wrap>
                    {INTERACTION_SOUND_CUES.slice(0, 5).map((cue) => (
                      <Button
                        key={cue}
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          playInteractionSound(interactionSoundFor(def.soundPack ?? undefined, cue), {
                            volume: sound.volume ?? DEFAULT_SOUND_VOLUME,
                            samples: samples ?? undefined,
                            respectReducedMotion: false,
                          })
                        }}
                      >
                        <Icon name="volume" />
                        {cue}
                      </Button>
                    ))}
                  </Cluster>
                </Cluster>
              </Column>
            </Card>
          </div>
        </Column>

        <Separator decorative />

        {/* 2. TELAIO (Window frame: Desktop & Phone side by side) */}
        <Column as="section" aria-labelledby="direction-frame-heading" gap="md">
          <Column gap="xs">
            <Heading level={2} size="section" id="direction-frame-heading">
              2 · Window frame (Desktop &amp; Phone side by side)
            </Heading>
            <Text variant="soft">
              The exact same destinations ({meta.places.map((p) => p.label).join(', ')}) inside {def.label}&apos;s desktop chrome and its 390 px mobile convergence.
            </Text>
          </Column>

          <div className="grid min-w-0 items-start gap-6 @5xl/showcase:grid-cols-[minmax(0,1fr)_24.5rem]">
            <IsolatedDirectionStage
              skin={direction}
              scheme={scheme}
              color={seedColor}
              desktop
              height={360}
              label={`${def.label} desktop frame preview`}
              caption={`${def.label} · Desktop window (${def.frame.shell} · ${def.frame.nav})`}
            >
              <FrameAnatomyShell
                direction={direction}
                appName={chapter.appName}
                places={meta.places}
                activePlace={activePlace}
                onPlaceChange={setActivePlace}
                desktop
                animated={animated}
              />
            </IsolatedDirectionStage>

            <IsolatedDirectionStage
              skin={direction}
              scheme={scheme}
              color={seedColor}
              desktop={false}
              width={390}
              height={360}
              label={`${def.label} phone frame preview`}
              caption={`${def.label} · Phone 390 px (PageHead + BottomTabs)`}
            >
              <FrameAnatomyShell
                direction={direction}
                appName={chapter.appName}
                places={meta.places}
                activePlace={activePlace}
                onPlaceChange={setActivePlace}
                desktop={false}
                animated={animated}
              />
            </IsolatedDirectionStage>
          </div>
        </Column>

        <Separator decorative />

        {/* 3. APP MODELLO (Flagship model app) */}
        <Column as="section" aria-labelledby="direction-app-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="direction-app-heading">
                {`3 · Flagship app: ${chapter.appName}`}
              </Heading>
              <Text variant="soft">
                One complete multi-place application exercising Sigrid&apos;s workflows, state, commands, and undo under {def.label}.
              </Text>
            </Column>

            <ToggleGroup
              aria-label="Flagship app viewport"
              value={appDevice}
              onValueChange={(v) => (v === 'desktop' || v === 'phone') && setAppDevice(v)}
              animated={animated}
            >
              <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
              <ToggleGroupItem value="phone">Phone 390 px</ToggleGroupItem>
            </ToggleGroup>
          </Cluster>

          <IsolatedDirectionStage
            stageId="flagship"
            skin={direction}
            scheme={scheme}
            color={seedColor}
            desktop={appDevice === 'desktop'}
            width={appDevice === 'phone' ? 390 : undefined}
            height={appDevice === 'phone' ? 800 : 720}
            label={`${chapter.appName} live preview`}
            caption={`${chapter.appName} · ${def.label} · ${scheme === 'dark' ? 'Dark' : 'Light'} · ${appDevice === 'phone' ? '390×800' : 'Desktop'}`}
          >
            <FlagshipAppRenderer
              ownerDirection={direction}
              skin={direction}
              scheme={scheme}
              onToggleScheme={toggleScheme}
              desktop={appDevice === 'desktop'}
              activePlace={activePlace}
              onPlaceChange={setActivePlace}
              animated={animated}
              keysIn='[data-stage-id="flagship"]'
            />
          </IsolatedDirectionStage>
        </Column>

        <Separator decorative />

        {/* 4. CONFRONTO (Mounted on demand so every archetype page stays fast and mounts only one live toast group) */}
        <Column as="section" aria-labelledby="direction-compare-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="direction-compare-heading">
                4 · Side-by-side comparison
              </Heading>
              <Text variant="soft">
                Compare {chapter.appName} ({meta.places.find((p) => p.id === activePlace)?.label ?? activePlace}) dressed in {def.label} vs another archetype.
              </Text>
            </Column>

            <Cluster gap="sm" align="center" wrap>
              {compareOpen ? (
                <>
                  <Text variant="caption">Compare against:</Text>
                  <Select
                    size="sm"
                    aria-label="Comparison archetype"
                    options={compareOptions}
                    value={compareTarget}
                    animated={animated}
                    onValueChange={(v) => v && setCompareTarget(v as SkinChoice)}
                    renderMark={(opt) => (
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                        style={{ background: opt.swatch }}
                      />
                    )}
                  />
                </>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                aria-expanded={compareOpen}
                onClick={() => setCompareOpen((prev) => !prev)}
              >
                <Icon name={compareOpen ? 'close' : 'split'} />
                {compareOpen ? 'Hide comparison' : 'Open comparison'}
              </Button>
            </Cluster>
          </Cluster>

          {compareOpen ? (
            <Grid min="md" gap="lg">
              <IsolatedDirectionStage
                stageId="compare-primary"
                skin={direction}
                scheme={scheme}
                color={seedColor}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${chapter.appName} in ${def.label}`}
                caption={`${def.label} (native) · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <FlagshipAppRenderer
                  ownerDirection={direction}
                  skin={direction}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={activePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-primary"]'
                />
              </IsolatedDirectionStage>

              <IsolatedDirectionStage
                stageId="compare-secondary"
                skin={compareTarget}
                scheme={scheme}
                color={seedColor}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${chapter.appName} in ${compareTarget === 'base' ? 'Base' : archetypeById(compareTarget).label}`}
                caption={`${compareTarget === 'base' ? 'Base (no archetype)' : archetypeById(compareTarget).label} · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <FlagshipAppRenderer
                  ownerDirection={direction}
                  skin={compareTarget}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={activePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-secondary"]'
                />
              </IsolatedDirectionStage>
            </Grid>
          ) : null}
        </Column>
      </Column>
    </Page>
  )
}
