// Tier 2 · Theme page: every built-in generic theme renders with four uniform sections —
// 1. Spec card (surfaces, physics, corners, density, fonts, icons, sounds, preferred frame)
// 2. Window frame (Desktop and Phone 390px frames side by side)
// 3. Live example app (interactive multi-place app — switchable across all 5 examples to prove theme generality)
// 4. Side-by-side comparison (the active screen rendered in two themes at once)
import * as React from 'react'
import {
  DEFAULT_SOUND_VOLUME,
  DREAMDIVER_ICONS,
  INTERACTION_SOUND_CUES,
  IconProvider,
  PortalContainerProvider,
  THEME_PRESETS,
  applyDensity,
  applyTheme,
  applyThemePreset,
  colorPalette,
  densityVariables,
  fontById,
  interactionSoundFor,
  playInteractionSound,
  themeFrame,
  themePresetById,
  type ThemePresetId,
  type ThemeScheme,
} from '../src/index'
import type { KeptSound } from '../src/assemblies'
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
  StatusBar,
  StatusCell,
  ThemeShell,
  WindowControls,
  type ThemePlace,
} from '../src/layout'
import { THEME_CHAPTERS } from './catalog'
import { CleanDemo, type CleanPlaceId } from './clean-demo'
import { DeskDemo, type DeskPlaceId } from './desk-demo'
import { DreamdiverDemo, type DreamdiverPlaceId } from './dreamdiver-demo'
import { THEME_ICON_PACKS } from './hosts'
import { KineticDemo, type KineticPlaceId } from './kinetic-demo'
import { useLocalSoundPackSamples } from './local-sound-samples'
import { NeoTokyoDemo, type NeoTokyoPlaceId } from './neotokyo-demo'
import { Page } from './parts'
import { touchDensity } from './phone'

export type ThemeChoice = 'base' | ThemePresetId

type ThemeMeta = {
  readonly audience: string
  readonly originApp: string
  readonly surfacesSummary: string
  readonly physicsSummary: string
  readonly cornersSummary: string
  readonly selectionSummary: string
  readonly defaultDevice: 'desktop' | 'phone'
  readonly places: readonly ThemePlace[]
}

const THEME_META: Readonly<Record<ThemePresetId, ThemeMeta>> = {
  dreamdiver: {
    audience: 'Native desktop suites, knowledge studios, creative workbenches, and multi-tool environments',
    originApp: 'Imago desktop host (Daodan, Xiox, Muro, Shinatama, Mukade)',
    surfacesSummary: 'Slate-tinted outer window ground carrying an elevated neutral work sheet',
    physicsSummary: 'Machined control bevels, layered drop shadows, boxed keycaps, bold 700 top tabs',
    cornersSummary: 'Soft 4 / 6 / 10 px (4 px compact chips)',
    selectionSummary: 'Brand accent selection tint and indicator bar',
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
    originApp: 'Relay HUD · industrial agent & code studio',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Clinical ice-titanium (#edf2f7 / #ffffff) in light; abyssal blue-obsidian (#090e18 / #0e1625) in dark',
    physicsSummary: 'Zero drop shadows on cards — 45° machined chamfers, inset steel hairlines with anodized top rim, tracked Chakra Petch uppercase headings, phosphor active/focus glow in dark',
    cornersSummary: 'Machined 0 / 2 / 2 px edges with 45° card chamfers',
    selectionSummary: 'Complementary Electric Cyan × Amber 2049 vivid signal with luminous rail bar',
    defaultDevice: 'desktop',
    places: [
      { id: 'session', label: 'Session', icon: 'ai' },
      { id: 'relay', label: 'Relay', icon: 'branch' },
      { id: 'code', label: 'Code', icon: 'terminal' },
      { id: 'traces', label: 'Traces', icon: 'stats' },
      { id: 'gates', label: 'Gates', icon: 'key' },
    ],
  },
  margin: {
    audience: 'Trading terminals, financial execution desks, ERP blotters, and high-density operations centers',
    originApp: 'Margin Workstation · high-density terminal',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Warm paper gutters under white panels in light; true black under near-black panels with warm ink in dark',
    physicsSummary: 'Flat controls, modular 4 px guttered Dock panes, flush menu + workspace tabs bar (expandable to icon ribbon), dual status + keys footer',
    cornersSummary: 'Square: no rounding on panes, controls or menus',
    selectionSummary: 'Monochromatic brand accent with tabular monospaced figures everywhere',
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
    originApp: 'Phazly mobile app',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Cool near-white (#f4f5f7) under pure white cards in light; charcoal (#161719) under #212224 cards in dark',
    physicsSummary: 'Top inner highlight + soft ambient card drop, flat 12 px buttons, protruding center BottomTabs action',
    cornersSummary: 'Generous 8 / 12 / 20 px cards, 12 px buttons, 9999 px pill chips',
    selectionSummary: 'Neutral graphite selection — leaving the brand accent strictly to one primary action and live data',
    defaultDevice: 'phone',
    places: [
      { id: 'home', label: 'Home', icon: 'home' },
      { id: 'diario', label: 'Diario', icon: 'notebook' },
      { id: 'coach', label: 'Coach AI', icon: 'ai' },
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'profile', label: 'Profilo', icon: 'account' },
    ],
  },
  ashfall: {
    audience: 'Corporate back-office suites, 3-column email clients, legal/case management, and team operations',
    originApp: 'Venti Workspace · quiet back-office tools',
    // design-check-ignore-next-line color-value: documented theme surface hex
    surfacesSummary: 'Pure white (#ffffff) work canvas with whisper cool-gray sidebar in light; crisp charcoal (#111214) in dark',
    // design-check-ignore-next-line color-value: documented theme border hex
    physicsSummary: 'Zero chrome clutter — flat controls, 1 px hairline cards (#eceef2 / #23252a) in place of drop shadows',
    cornersSummary: 'Architectural 3 / 4 / 6 px corners (4 px buttons & chips)',
    selectionSummary: 'Monochromatic single brand accent with quiet plain keyboard hints',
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

function applyChoiceToElement(el: HTMLElement, choice: ThemeChoice, scheme: ThemeScheme, color: string, phone: boolean) {
  if (choice === 'base') {
    applyThemePreset(el, null)
    applyTheme(el, { theme: colorPalette({ id: 'base-compare', label: 'Base', color }), scheme })
    const measures = phone ? touchDensity('normal') : null
    if (measures) {
      for (const [k, v] of Object.entries(densityVariables(measures))) el.style.setProperty(k, v)
      el.setAttribute('data-density', measures.id)
    } else {
      applyDensity(el, 'normal')
    }
    return
  }
  applyThemePreset(el, choice, { scheme, color })
  if (phone) {
    const touch = touchDensity(themePresetById(choice).density)
    for (const [k, v] of Object.entries(densityVariables(touch))) el.style.setProperty(k, v)
    el.setAttribute('data-density', touch.id)
  }
}

/** Self-contained theme host: isolates CSS tokens, fonts, density, icon pack, and overlay portals. */
function IsolatedThemeStage({
  stageId,
  choice,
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
  choice: ThemeChoice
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
    applyChoiceToElement(el, choice, scheme, color, phone)
  }, [choice, scheme, color, phone])

  const iconPack = choice === 'base' ? DREAMDIVER_ICONS : (THEME_ICON_PACKS[themePresetById(choice).iconPack] ?? DREAMDIVER_ICONS)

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
          data-sample="theme-stage"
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

/** Lightweight frame anatomy preview for Section 2 ("Window frame: Desktop & Phone side by side"). */
function FrameAnatomyShell({
  themeId,
  appName,
  places,
  activePlace,
  onPlaceChange,
  desktop,
  animated,
}: {
  themeId: ThemePresetId
  appName: string
  places: readonly ThemePlace[]
  activePlace: string
  onPlaceChange: (place: string) => void
  desktop: boolean
  animated: boolean
}) {
  const def = themePresetById(themeId)
  const frame = themeFrame(themeId)
  const current = places.find((p) => p.id === activePlace) ?? places[0]!
  const [query, setQuery] = React.useState('')

  return (
    <ThemeShell
      theme={themeId}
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
    </ThemeShell>
  )
}

function ExampleAppRenderer({
  exampleId,
  choice,
  scheme,
  onToggleScheme,
  desktop,
  activePlace,
  onPlaceChange,
  animated,
  keysIn,
}: {
  exampleId: ThemePresetId
  choice: ThemeChoice
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop: boolean
  activePlace: string
  onPlaceChange: (place: string) => void
  animated: boolean
  keysIn?: string
}) {
  const effectivePreset: ThemePresetId | null = choice === 'base' ? null : choice

  switch (exampleId) {
    case 'dreamdiver':
      return (
        <DreamdiverDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          themePreset={effectivePreset}
          useThemeFrame={choice !== 'base'}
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
          themePreset={effectivePreset}
          desktop={desktop}
          place={activePlace as NeoTokyoPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'margin':
      return (
        <DeskDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          themePreset={effectivePreset ?? null}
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
          themePreset={effectivePreset}
          desktop={desktop}
          place={activePlace as KineticPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
    case 'ashfall':
      return (
        <CleanDemo
          scheme={scheme}
          onToggleScheme={onToggleScheme}
          themePreset={effectivePreset}
          useThemeFrame={choice !== 'base'}
          desktop={desktop}
          place={activePlace as CleanPlaceId}
          onPlaceChange={onPlaceChange}
          animated={animated}
          keysIn={keysIn}
        />
      )
  }
}

type CompareOption = SelectOption & { readonly value: ThemeChoice; readonly swatch: string }

export type ThemePageProps = {
  themeId: ThemePresetId
  scheme: ThemeScheme
  animated: boolean
  sound: KeptSound
  onScheme: (scheme: ThemeScheme) => void
}

export default function ThemePage({
  themeId,
  scheme,
  animated,
  sound,
  onScheme,
}: ThemePageProps) {
  const def = themePresetById(themeId)
  const chapter = THEME_CHAPTERS.find((c) => c.theme === themeId)!
  const meta = THEME_META[themeId]
  const samples = useLocalSoundPackSamples(def.soundPack)

  const [seedColor, setSeedColor] = React.useState<string>(def.color)
  const [exampleApp, setExampleApp] = React.useState<ThemePresetId>(themeId)
  const [activePlace, setActivePlace] = React.useState<string>(meta.places[0]!.id)
  const [appDevice, setAppDevice] = React.useState<'desktop' | 'phone'>(meta.defaultDevice)
  const [compareTarget, setCompareTarget] = React.useState<ThemeChoice>('base')
  const [compareOpen, setCompareOpen] = React.useState(false)

  const exampleChapter = THEME_CHAPTERS.find((c) => c.theme === exampleApp) ?? chapter
  const exampleMeta = THEME_META[exampleApp]
  const examplePlace = exampleMeta.places.some((p) => p.id === activePlace) ? activePlace : exampleMeta.places[0]!.id

  const toggleScheme = React.useCallback(() => {
    onScheme(scheme === 'dark' ? 'light' : 'dark')
  }, [scheme, onScheme])

  const lookSnippet = React.useMemo(
    () =>
      [
        `// src/look.ts — pick any generic theme and set your brand colour`,
        `import { extendTheme } from '@acaprino/sigrid'`,
        `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
        ``,
        `export const THEME = extendTheme('${themeId}', {`,
        `  id: 'my-app',`,
        `  label: 'My app',`,
        `  // design-check-ignore-next-line color-value: app brand seed`,
        `  color: '${seedColor}',`,
        `})`,
        ``,
        `applyKeptScheme({ theme: THEME, storageKey: 'my-app.scheme' })`,
      ].join('\n'),
    [themeId, seedColor],
  )

  const compareOptions = React.useMemo<readonly CompareOption[]>(() => {
    const baseOpt: CompareOption = {
      value: 'base',
      label: 'Base (neutral)',
      description: 'Sigrid invariant neutral baseline',
      // design-check-ignore-next-line color-value: neutral baseline swatch
      swatch: '#71717a',
    }
    const others: CompareOption[] = THEME_PRESETS.filter((d) => d.id !== themeId).map((d) => ({
      value: d.id as ThemePresetId,
      label: d.label,
      description: d.description,
      swatch: d.color,
    }))
    return [baseOpt, ...others]
  }, [themeId])

  const exampleOptions = React.useMemo<readonly SelectOption[]>(
    () => THEME_CHAPTERS.map((entry) => ({ value: entry.theme, label: entry.appName })),
    [],
  )

  const uiFont = fontById(def.font).label
  const headingFont = def.heading ? `${fontById(def.heading.font).label} (${def.heading.weight})` : `${uiFont} (shared)`
  const numericFont = def.numeric ? fontById(def.numeric.font).label : `${uiFont} tabular`
  const compareIsPhone = appDevice === 'phone'
  const pageTitle = def.label

  return (
    <Page
      title={pageTitle}
      lead={chapter.description}
      actions={
        <Cluster gap="xs" align="center" wrap>
          {def.palettes.map((p) => {
            const active = seedColor.toLowerCase() === p.color.toLowerCase()
            return (
              <Button
                key={p.id}
                size="xs"
                variant={active ? 'outline' : 'ghost'}
                aria-pressed={active}
                onClick={() => setSeedColor(p.color)}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-line"
                  style={{ background: p.color }}
                />
                {p.label}
              </Button>
            )
          })}
        </Cluster>
      }
    >
      <Column gap="2xl">
        {/* 1. SPEC CARD */}
        <Column as="section" aria-labelledby="theme-spec-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-spec-heading">
                1 · Theme spec
              </Heading>
              <Text variant="soft">
                Generic base-engine configuration bundled by {def.label}: shapes, surfaces, typography, density, icons, sounds, motion, and preferred frame.
              </Text>
            </Column>
            <Badge variant="secondary">{`theme: "${themeId}"`}</Badge>
          </Cluster>

          <div className="grid gap-4 @3xl/showcase:grid-cols-2">
            <Card title="Surfaces, shapes &amp; physics" description={`Reference: ${meta.originApp}`}>
              <DescriptionList
                items={[
                  { name: 'Best suited for', value: meta.audience },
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
              description="Bundled sensory defaults and preferred window frame"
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
                      name: 'Preferred frame',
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

        {/* 2. PREFERRED WINDOW FRAME */}
        <Column as="section" aria-labelledby="theme-frame-heading" gap="md">
          <Column gap="xs">
            <Heading level={2} size="section" id="theme-frame-heading">
              2 · Preferred window frame (Desktop &amp; Phone)
            </Heading>
            <Text variant="soft">
              The same destinations ({meta.places.map((p) => p.label).join(', ')}) inside {def.label}&apos;s desktop frame and its 390 px mobile convergence.
            </Text>
          </Column>

          <div className="grid min-w-0 items-start gap-6 @5xl/showcase:grid-cols-[minmax(0,1fr)_24.5rem]">
            <IsolatedThemeStage
              choice={themeId}
              scheme={scheme}
              color={seedColor}
              desktop
              height={360}
              label={`${def.label} desktop frame preview`}
              caption={`${def.label} · Desktop window (${def.frame.shell} · ${def.frame.nav})`}
            >
              <FrameAnatomyShell
                themeId={themeId}
                appName={chapter.appName}
                places={meta.places}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                desktop
                animated={animated}
              />
            </IsolatedThemeStage>

            <IsolatedThemeStage
              choice={themeId}
              scheme={scheme}
              color={seedColor}
              desktop={false}
              width={390}
              height={360}
              label={`${def.label} phone frame preview`}
              caption={`${def.label} · Phone 390 px (PageHead + BottomTabs)`}
            >
              <FrameAnatomyShell
                themeId={themeId}
                appName={chapter.appName}
                places={meta.places}
                activePlace={examplePlace}
                onPlaceChange={setActivePlace}
                desktop={false}
                animated={animated}
              />
            </IsolatedThemeStage>
          </div>
        </Column>

        <Separator decorative />

        {/* 3. LIVE EXAMPLE APP */}
        <Column as="section" aria-labelledby="theme-app-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-app-heading">
                {`3 · Live example: ${exampleChapter.appName}`}
              </Heading>
              <Text variant="soft">
                Interactive multi-place example app rendered in {def.label}. Switch examples or palettes above to verify that any app works in any theme.
              </Text>
            </Column>

            <Cluster gap="sm" align="center" wrap>
              <Select
                size="sm"
                aria-label="Example app"
                options={exampleOptions}
                value={exampleApp}
                animated={animated}
                onValueChange={(next) => {
                  if (next && next !== exampleApp) {
                    const id = next as ThemePresetId
                    setExampleApp(id)
                    setActivePlace(THEME_META[id].places[0]!.id)
                  }
                }}
              />
              <ToggleGroup
                aria-label="Example app viewport"
                value={appDevice}
                onValueChange={(v) => (v === 'desktop' || v === 'phone') && setAppDevice(v)}
                animated={animated}
              >
                <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                <ToggleGroupItem value="phone">Phone 390 px</ToggleGroupItem>
              </ToggleGroup>
            </Cluster>
          </Cluster>

          <IsolatedThemeStage
            stageId="example"
            choice={themeId}
            scheme={scheme}
            color={seedColor}
            desktop={appDevice === 'desktop'}
            width={appDevice === 'phone' ? 390 : undefined}
            height={appDevice === 'phone' ? 800 : 720}
            label={`${exampleChapter.appName} live preview`}
            caption={`${exampleChapter.appName} · ${def.label} · ${scheme === 'dark' ? 'Dark' : 'Light'} · ${appDevice === 'phone' ? '390×800' : 'Desktop'}`}
          >
            <ExampleAppRenderer
              exampleId={exampleApp}
              choice={themeId}
              scheme={scheme}
              onToggleScheme={toggleScheme}
              desktop={appDevice === 'desktop'}
              activePlace={examplePlace}
              onPlaceChange={setActivePlace}
              animated={animated}
              keysIn='[data-stage-id="example"]'
            />
          </IsolatedThemeStage>
        </Column>

        <Separator decorative />

        {/* 4. SIDE-BY-SIDE COMPARISON */}
        <Column as="section" aria-labelledby="theme-compare-heading" gap="md">
          <Cluster justify="between" align="center" wrap>
            <Column gap="xs">
              <Heading level={2} size="section" id="theme-compare-heading">
                4 · Side-by-side theme comparison
              </Heading>
              <Text variant="soft">
                Compare {exampleChapter.appName} ({exampleMeta.places.find((p) => p.id === examplePlace)?.label ?? examplePlace}) in {def.label} vs another theme.
              </Text>
            </Column>

            <Cluster gap="sm" align="center" wrap>
              {compareOpen ? (
                <>
                  <Text variant="caption">Compare against:</Text>
                  <Select
                    size="sm"
                    aria-label="Comparison theme"
                    options={compareOptions}
                    value={compareTarget}
                    animated={animated}
                    onValueChange={(v) => v && setCompareTarget(v as ThemeChoice)}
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
              <IsolatedThemeStage
                stageId="compare-primary"
                choice={themeId}
                scheme={scheme}
                color={seedColor}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${exampleChapter.appName} in ${def.label}`}
                caption={`${def.label} · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <ExampleAppRenderer
                  exampleId={exampleApp}
                  choice={themeId}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={examplePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-primary"]'
                />
              </IsolatedThemeStage>

              <IsolatedThemeStage
                stageId="compare-secondary"
                choice={compareTarget}
                scheme={scheme}
                color={seedColor}
                desktop={!compareIsPhone}
                width={compareIsPhone ? 390 : undefined}
                height={compareIsPhone ? 740 : 620}
                label={`${exampleChapter.appName} in ${compareTarget === 'base' ? 'Base' : themePresetById(compareTarget).label}`}
                caption={`${compareTarget === 'base' ? 'Base (neutral)' : themePresetById(compareTarget).label} · ${scheme === 'dark' ? 'Dark' : 'Light'}`}
              >
                <ExampleAppRenderer
                  exampleId={exampleApp}
                  choice={compareTarget}
                  scheme={scheme}
                  onToggleScheme={toggleScheme}
                  desktop={!compareIsPhone}
                  activePlace={examplePlace}
                  onPlaceChange={setActivePlace}
                  animated={animated}
                  keysIn='[data-stage-id="compare-secondary"]'
                />
              </IsolatedThemeStage>
            </Grid>
          ) : null}
        </Column>
      </Column>
    </Page>
  )
}
