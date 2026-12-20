// Interactive UX flow gallery & walkthrough workbench: live mobile/desktop switching, Sigrid themes, OKLCH palettes,
// harmonies, motion presets, micro-acoustic sound packs, carried decision trails, and UX law annotations.
import * as React from 'react'
import {
  COLOR_HARMONIES,
  INTERACTION_SOUND_PACK_IDS,
  MOTION_PRESET_NAMES,
  NARROW,
  useMedia,
  PALETTE_PRESETS,
  THEME_PRESET_IDS,
  TONE_PRESETS,
  harmonyColors,
  interactionSoundFor,
  isColorHarmony,
  isInteractionSoundPackId,
  isMotionPreset,
  isPalettePresetId,
  isThemePresetId,
  palettePresetById,
  playInteractionSound,
  themePresetById,
  type ColorHarmony,
  type InteractionSoundCue,
  type InteractionSoundPackId,
  type MotionPresetName,
  type ThemePresetId,
  type TonePreset,
} from '../src/index'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Grid,
  Heading,
  Icon,
  Select,
  Separator,
  Split,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '../src/primitives'
import { Disclosure, Note } from '../src/components'
import { Go, Page, See, useShowcaseLinks } from './parts'
import { FlowIndex, screenAddress } from './flow-index'
import { studyInfo } from './discovery'
import { FlowIntake, readImports, type StudyStorage } from './flow-intake'
import {
  MOTION_PRESET_LABELS,
  SOUND_PACK_LABELS,
  THEME_LABELS,
  type FlowLook,
} from './flow-look'
import { decisionTrail, resolvePlates, type StudyInput } from './flow-responses'
import { FlowPreviewThumbnail, FlowStage, stepLawFor } from './flow-stage'
import { DesignPicker } from './stringers'
import { studies, type FlowStudy } from './flow-studies'

const HARMONY_LABELS: Readonly<Record<ColorHarmony, string>> = {
  monochromatic: 'Monochrome',
  complementary: 'Complementary',
  analogous: 'Analogous',
  tetradic: 'Tetradic',
}

const TONE_LABELS: Readonly<Record<TonePreset, string>> = {
  calm: 'Calm',
  balanced: 'Balanced',
  vivid: 'Vivid',
}

// Resume only the choices in this tab. Commits, free text and simulated permission grants are not restored as real actions.
function resumeChoices(key: string, flow: FlowStudy) {
  const values: Record<number, StudyInput> = {}
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (!Array.isArray(saved)) return values
    flow.templates?.forEach((template, i) => {
      const row = saved[i]
      if (!row || typeof row !== 'object') return
      const input: StudyInput = {}
      const inRange = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < template.rows.length
      if (inRange(row.picked)) input.picked = row.picked
      if (Array.isArray(row.checked)) input.checked = row.checked.filter(inRange)
      if (template.slider && Number.isFinite(row.level)) input.level = Math.max(template.slider.min, Math.min(template.slider.max, row.level))
      if (template.kind === 'permission' && typeof row.allowed === 'boolean') input.allowed = row.allowed
      values[i] = input
    })
  } catch { /* An unavailable or corrupt session starts at the study defaults. */ }
  return values
}

function Walkthrough({
  flow,
  index,
  id,
  showcaseAnimated,
}: {
  flow: FlowStudy
  index: number
  id: string
  showcaseAnimated: boolean
}) {
  const go = React.useContext(Go)
  const link = useShowcaseLinks()

  // Flow interaction state (preserved across step navigation inside this flow)
  const [task, setTask] = React.useState('Sketch tomorrow’s route')
  const [position, setPosition] = React.useState(12)
  const resumeKey = 'sigrid.ux-choices.v1.' + flow.id
  const [inputs, setInputs] = React.useState<Record<number, StudyInput>>(() => resumeChoices(resumeKey, flow))
  React.useEffect(() => {
    if (!flow.templates || !Object.keys(inputs).length) return
    const saved = flow.templates.map((_, i) => {
      const { picked, checked, allowed, level } = inputs[i] ?? {}
      return { picked, checked, allowed, level }
    })
    try { sessionStorage.setItem(resumeKey, JSON.stringify(saved)) } catch { /* Choices still work in memory. */ }
  }, [flow, inputs, resumeKey])

  // Start with the study's look and let people remix it live.
  const narrow = useMedia(NARROW)
  const defaultDevice = !narrow && flow.platform === 'desktop' ? 'desktop' : 'phone'
  const [previewDevice, setDevice] = React.useState<'phone' | 'desktop'>()
  const device = previewDevice ?? defaultDevice
  const [look, setLook] = React.useState<FlowLook>(flow.look)
  const [design, setDesign] = React.useState('')
  const [animatedOverride, setAnimatedOverride] = React.useState<boolean | null>(null)
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(false)
  const [soundNotice, setSoundNotice] = React.useState<string>('')

  const stageAnimated = animatedOverride ?? showcaseAnimated
  const plates = React.useMemo(() => flow.templates && resolvePlates(flow.templates, inputs), [flow, inputs])
  const resolved = React.useMemo(() => plates ? {
    ...flow,
    screens: flow.screens.map((step, i) => ({
      ...step, title: plates[i]?.title ?? step.title, detail: plates[i]?.subtitle ?? step.detail,
      action: plates[i]?.cta ?? step.action,
    })),
  } : flow, [flow, plates])
  const trail = React.useMemo(() => (plates ? decisionTrail(plates, index) : []), [plates, index])
  const harmonyDots = React.useMemo(() => harmonyColors(look.color, look.harmony), [look.color, look.harmony])

  const screen = resolved.screens[index] ?? resolved.screens[0]
  if (!screen) return null

  const law = stepLawFor(screen)
  const stepId = (i: number) => screenAddress(flow, i)
  const next = index + 1 < flow.screens.length ? stepId(index + 1) : ''
  const prev = index > 0 ? stepId(index - 1) : ''

  const playPreviewCue = (pack: InteractionSoundPackId, cue: InteractionSoundCue, volume: number, respectReducedMotion = true) => {
    const ok = playInteractionSound(interactionSoundFor(pack, cue), {
      volume,
      respectReducedMotion,
      onPlaybackError: () => setSoundNotice('Browser audio could not start. Check site sound permissions.'),
    })
    setSoundNotice(
      ok
        ? ''
        : respectReducedMotion
          ? 'Audio is muted while reduced motion is active or audio is unavailable. Use Test in Palette, motion & sound to audition.'
          : 'Web Audio is unavailable or blocked in this browser.',
    )
  }

  const isCustomized =
    device !== defaultDevice ||
    look.design !== flow.look.design ||
    look.theme !== flow.look.theme ||
    look.scheme !== flow.look.scheme ||
    look.palette !== flow.look.palette ||
    look.color !== flow.look.color ||
    look.harmony !== flow.look.harmony ||
    look.tone !== flow.look.tone ||
    (look.ground ?? null) !== (flow.look.ground ?? null) ||
    look.soundPack !== flow.look.soundPack ||
    look.motion !== flow.look.motion ||
    animatedOverride !== null

  const resetLook = () => {
    setDevice(undefined)
    setLook(flow.look)
    setDesign('')
    setAnimatedOverride(null)
    setSoundNotice('')
  }

  const updateTheme = (themeId: ThemePresetId) => {
    const preset = themePresetById(themeId)
    setLook(curr => ({
      ...curr,
      theme: themeId,
      design: undefined,
      soundPack: preset.soundPack ?? curr.soundPack,
    }))
  }

  const updatePalette = (value: string) => {
    if (value === 'study') {
      setLook(curr => ({
        ...curr,
        palette: flow.look.palette,
        color: flow.look.color,
        harmony: flow.look.harmony,
        ground: flow.look.ground,
      }))
      return
    }
    if (!isPalettePresetId(value)) return
    const preset = palettePresetById(value)
    setLook(curr => ({
      ...curr,
      palette: value,
      color: preset.color,
      harmony: preset.harmony,
      ground: preset.ground ?? null,
    }))
  }

  const parent = flow.exercise?.parent && studies.find(item => item.id === flow.exercise?.parent)
  const exercises = studies.filter(item => item.exercise?.parent === flow.id)
  const sequenceSection = flow.exercise ? (
    <Column gap="sm">
      <Heading size="small" level={2}>About this scenario</Heading>
      <Text as="p" variant="note">Original Sigrid exercise. Sample actions stay on this device.</Text>
      {parent && <See view="ux-flows" id={parent.id}>Related study · {parent.reference}</See>}
      <See back view="ux-flows">Back to gallery</See>
    </Column>
  ) : (
    <Column gap="lg">
      {trail.length > 0 ? (
        <Column gap="sm">
          <Heading size="small" level={2}>Carried decisions</Heading>
          <Cluster gap="xs" wrap>
            {trail.map(entry => (
              <Button
                key={entry.stepIndex}
                size="xs"
                variant="outline"
                asChild
              >
                <a {...link('ux-flows', stepId(entry.stepIndex))}>
                  <Text variant="caption">{entry.stepIndex + 1}.</Text>
                  <span>{entry.summary}</span>
                </a>
              </Button>
            ))}
          </Cluster>
        </Column>
      ) : null}

      <Column gap="sm">
        <Split>
          <Heading size="small" level={2}>Screen sequence</Heading>
          <Text variant="caption">Screen {index + 1} of {flow.screens.length}</Text>
        </Split>
        <nav aria-label="Screen sequence" className="flex flex-col items-start gap-1">
          {resolved.screens.map((step, i) => (
            <Button key={i} size="sm" variant={i === index ? 'outline' : 'ghost'} asChild>
              <a {...link('ux-flows', stepId(i))} aria-current={i === index ? 'step' : undefined}>
                <span className="tabular-nums text-ink-mute">{i + 1}</span>
                {step.title}
              </a>
            </Button>
          ))}
        </nav>
        <Cluster gap="sm" wrap>
          {prev ? (
            <Button asChild size="sm" variant="ghost">
              <a {...link('ux-flows', prev)}>Previous screen</a>
            </Button>
          ) : null}
          <Button asChild size="sm" variant="outline">
            <a {...link('ux-flows', next)}>{next ? 'Next screen' : 'Back to gallery'}</a>
          </Button>
        </Cluster>
      </Column>
    </Column>
  )

  const { related, labels } = studyInfo(flow)
  const insightsSection = (
    <Column gap="sm">
      <Cluster gap="xs" align="center" wrap>
        {!flow.exercise && <Badge tone="spot">{law.law}</Badge>}
        <Badge variant="secondary">{flow.flowType}</Badge>
        {labels.map(label => <Badge key={label} variant="secondary">{label}</Badge>)}
      </Cluster>
      {!flow.exercise && <>
        <Text as="p" variant="soft">{law.detail}</Text>
        <Text as="p" variant="note">{flow.note}</Text>
      </>}
      {exercises.length > 0 && <Column gap="xs" align="start">
        <Text variant="note">Related scenarios</Text>
        {exercises.map(item => <See key={item.id} view="ux-flows" id={item.id}>{item.title}</See>)}
      </Column>}
      {related.length > 0 && (
        <Cluster gap="sm" wrap>
          <Text variant="note">Related Sigrid patterns</Text>
          {related.map(demo => (
            <See key={demo.id} view={demo.view} id={demo.id}>{demo.title}</See>
          ))}
        </Cluster>
      )}

      {flow.benchmark ? (
        <Note
          tone={flow.benchmark.backlashPct !== undefined && flow.benchmark.backlashPct <= 25 ? 'success' : 'info'}
          title={`Stringers benchmark${flow.benchmark.mrr ? ` · ${flow.benchmark.mrr}` : ''}`}
        >
          {flow.benchmark.verdict}
          {flow.benchmark.backlashPct !== undefined ? ` (App Store paywall backlash: ${flow.benchmark.backlashPct}%)` : ''}
        </Note>
      ) : null}

      <Cluster gap="sm" wrap>
        {flow.source && <Button variant="ghost" size="xs" edge="start" asChild>
          <a href={flow.source} target="_blank" rel="noopener noreferrer">
            {flow.origin === 'Product documentation' ? 'Product documentation' : 'Stringers reference'}
            <Icon name="external" />
          </a>
        </Button>}
        {screen.original ? (
          <Button variant="ghost" size="xs" edge="start" asChild>
            <a href={screen.original} target="_blank" rel="noopener noreferrer">
              Original screen
              <Icon name="external" />
            </a>
          </Button>
        ) : null}
      </Cluster>
    </Column>
  )

  const companionPanel = (
    <Column gap="lg">
      {sequenceSection}
      <Separator decorative />
      {insightsSection}
    </Column>
  )

  return (
    <Column gap="lg">
      <div className="pt-4">
        <See back view="ux-flows">UX flow gallery</See>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <Column gap="xs">
          <Cluster gap="xs" align="center" wrap>
            <Text variant="note">{flow.reference}</Text>
            <Badge variant="secondary">{flow.platform === 'desktop' ? 'Desktop-first' : 'Mobile-first'}</Badge>
            <Badge tone="spot">{THEME_LABELS[look.theme]}</Badge>
          </Cluster>
          <Heading size="page" {...(flow.exercise ? { id: id + '-title', tabIndex: -1 } : {})}>{flow.title}</Heading>
        </Column>

        {/* Upfront workbench controls capped to 4 controls (R13) */}
        <Cluster gap="sm" wrap align="center">
          <ToggleGroup
            aria-label="Preview device"
            value={device}
            onValueChange={(value) => {
              if (value === 'phone' || value === 'desktop') setDevice(value)
            }}
          >
            <ToggleGroupItem value="phone">
              <Icon name="device" />
              Phone
            </ToggleGroupItem>
            <ToggleGroupItem value="desktop">
              <Icon name="laptop" />
              Desktop
            </ToggleGroupItem>
          </ToggleGroup>

          <Select
            size="sm"
            aria-label="Stage theme"
            value={look.theme}
            onValueChange={(value) => {
              if (isThemePresetId(value)) updateTheme(value)
            }}
            options={THEME_PRESET_IDS.map(themeId => ({ value: themeId, label: THEME_LABELS[themeId] }))}
          />

          <ToggleGroup
            aria-label="Stage colour scheme"
            value={look.scheme}
            onValueChange={(value) => {
              if (value === 'light' || value === 'dark') setLook(curr => ({ ...curr, scheme: value }))
            }}
          >
            <ToggleGroupItem value="light" aria-label="Light mode">
              <Icon name="sun" />
              Light
            </ToggleGroupItem>
            <ToggleGroupItem value="dark" aria-label="Dark mode">
              <Icon name="moon" />
              Dark
            </ToggleGroupItem>
          </ToggleGroup>

          <Button
            size="sm"
            variant="outline"
            aria-pressed={soundEnabled}
            onClick={() => {
              const nextSound = !soundEnabled
              setSoundEnabled(nextSound)
              if (nextSound) playPreviewCue(look.soundPack, 'toggle', 0.6)
              else setSoundNotice('')
            }}
          >
            <Icon name={soundEnabled ? 'volume' : 'mute'} />
            {soundEnabled ? 'Sound on' : 'Sound'}
          </Button>
        </Cluster>
      </div>

      <DesignPicker value={design} onChange={setDesign} onApply={mapped => setLook(curr => ({
        ...curr, design: mapped, theme: mapped.theme, scheme: mapped.scheme ?? curr.scheme,
        color: mapped.color ?? curr.color, palette: undefined, ground: null,
      }))} />
      <Disclosure
        label="Palette, motion & sound"
        summary={`${HARMONY_LABELS[look.harmony]} · ${TONE_LABELS[look.tone]} · ${SOUND_PACK_LABELS[look.soundPack]}`}
      >
        <Card>
          <Column gap="md">
            <Grid gap="md" min="sm">
              <Column gap="xs">
                <Text variant="strong">OKLCH palette</Text>
                <Select
                  size="sm"
                  aria-label="Stage palette"
                  value={look.palette ?? 'study'}
                  onValueChange={updatePalette}
                  options={[
                    { value: 'study', label: `${flow.reference} default` },
                    ...PALETTE_PRESETS.map(p => ({ value: p.id, label: p.label })),
                  ]}
                />
              </Column>

              <Column gap="xs">
                <Split>
                  <Text variant="strong">Harmony</Text>
                  <Cluster gap="xs" align="center">
                    {harmonyDots.map((hex, i) => (
                      <span
                        key={hex + i}
                        aria-hidden="true"
                        style={{ backgroundColor: hex }}
                        className="size-2.5 rounded-full border border-line"
                      />
                    ))}
                  </Cluster>
                </Split>
                <Select
                  size="sm"
                  aria-label="Colour harmony"
                  value={look.harmony}
                  onValueChange={(value) => {
                    if (isColorHarmony(value)) setLook(curr => ({ ...curr, harmony: value }))
                  }}
                  options={COLOR_HARMONIES.map(h => ({ value: h, label: HARMONY_LABELS[h] }))}
                />
              </Column>

              <Column gap="xs">
                <Text variant="strong">Vividness tone</Text>
                <ToggleGroup
                  aria-label="Colour tone"
                  value={look.tone}
                  onValueChange={(value) => {
                    if (value === 'calm' || value === 'balanced' || value === 'vivid') {
                      setLook(curr => ({ ...curr, tone: value }))
                    }
                  }}
                >
                  {TONE_PRESETS.map(t => (
                    <ToggleGroupItem key={t} value={t}>{TONE_LABELS[t]}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Column>

              <Column gap="xs">
                <Text variant="strong">Motion preset</Text>
                <Cluster gap="xs">
                  <Select
                    size="sm"
                    aria-label="Motion preset"
                    value={look.motion}
                    onValueChange={(value) => {
                      if (isMotionPreset(value)) setLook(curr => ({ ...curr, motion: value }))
                    }}
                    options={MOTION_PRESET_NAMES.map(m => ({ value: m, label: MOTION_PRESET_LABELS[m] }))}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-pressed={stageAnimated}
                    onClick={() => setAnimatedOverride(!stageAnimated)}
                  >
                    <Icon name="animations" />
                    {stageAnimated ? 'On' : 'Off'}
                  </Button>
                </Cluster>
              </Column>

              <Column gap="xs">
                <Text variant="strong">Sound pack</Text>
                <Cluster gap="xs">
                  <Select
                    size="sm"
                    aria-label="Sound pack"
                    value={look.soundPack}
                    onValueChange={(value) => {
                      if (!isInteractionSoundPackId(value)) return
                      setLook(curr => ({ ...curr, soundPack: value }))
                      if (soundEnabled) playPreviewCue(value, 'commit', 0.6)
                    }}
                    options={INTERACTION_SOUND_PACK_IDS.map(packId => ({ value: packId, label: SOUND_PACK_LABELS[packId] }))}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSoundEnabled(true)
                      playPreviewCue(look.soundPack, 'commit', 0.65, false)
                    }}
                  >
                    <Icon name="play" />
                    Test
                  </Button>
                </Cluster>
              </Column>
            </Grid>

            {isCustomized ? (
              <Cluster gap="sm">
                <Button size="xs" variant="ghost" edge="start" onClick={resetLook}>
                  <Icon name="undo" />
                  Reset to {flow.reference} default look
                </Button>
              </Cluster>
            ) : null}
          </Column>
        </Card>
      </Disclosure>

      {soundNotice ? (
        <Text as="p" variant="caption" role="status">{soundNotice}</Text>
      ) : null}

      <div
        className={
          device === 'phone'
            ? 'grid items-start gap-6 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]'
            : 'flex flex-col gap-6'
        }
      >
        <FlowStage
          flow={resolved}
          index={index}
          plates={plates}
          flowCommitted={Boolean(inputs[flow.screens.length - 1]?.committed)}
          look={look}
          device={device}
          headingId={id + '-title'}
          task={task}
          setTask={setTask}
          position={position}
          setPosition={setPosition}
          onInput={input => setInputs(current => {
            const updated = { ...current, [index]: { ...current[index], ...input } }
            const templates = flow.templates
            if (!templates || input.committed !== undefined) return updated
            const previous = current[index]?.picked ?? templates[index]?.initial?.picked ?? 0
            if (input.picked !== undefined && input.picked === previous) return current

            // Clear the entire dependent chain, stopping at the first independent step.
            for (let i = index + 1; templates[i]?.branch; i++) delete updated[i]
            const last = templates.length - 1
            if (updated[last]?.committed) updated[last] = { ...updated[last], committed: false }
            return updated
          })}
          onSelectStep={stepIdx => go('ux-flows', stepId(stepIdx))}
          onAdvance={() => go('ux-flows', next)}
          onBack={() => prev && go('ux-flows', prev)}
          animated={stageAnimated}
          soundEnabled={soundEnabled}
        />
        {device === 'phone' ? (
          companionPanel
        ) : (
          <Column gap="xl">
            <Separator decorative />
            <div className="grid items-start gap-8 md:grid-cols-2">
              {sequenceSection}
              {insightsSection}
            </div>
          </Column>
        )}
      </div>
    </Column>
  )
}

export function FlowGallery({
  id,
  storage,
  animated = true,
}: {
  id: string
  storage?: StudyStorage
  animated?: boolean
}) {
  const go = React.useContext(Go)
  const [imports, setImports] = React.useState(() => readImports(storage))

  React.useEffect(() => {
    const refresh = () => setImports(readImports(storage))
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [storage])

  const catalog = React.useMemo(() => [...studies, ...imports], [imports])
  const [slug, step] = id.split('/')
  const flow = catalog.find(item => item.id === slug)
  const parsed = Number(step ?? 1) - 1
  const index = Number.isInteger(parsed) && flow?.screens[parsed] ? parsed : 0
  const canonical = flow && screenAddress(flow, index)

  React.useEffect(() => {
    if (canonical && canonical !== id) go('ux-flows', canonical, true)
  }, [canonical, id, go])

  let detail: React.ReactNode
  if (id === 'flow-intake') {
    detail = (
      <FlowIntake
        storage={storage}
        onSave={saved => {
          setImports(readImports(storage))
          go('ux-flows', saved)
        }}
      />
    )
  } else if (flow) {
    detail = <Walkthrough key={flow.id} flow={flow} id={id} index={index} showcaseAnimated={animated} />
  } else if (id) {
    detail = (
      <Page title="Study unavailable" lead="Imported studies are stored in the browser where they were saved.">
        <See back view="ux-flows">UX flow gallery</See>
      </Page>
    )
  }

  return (
    <>
      <FlowIndex
        catalog={catalog}
        hidden={Boolean(id)}
        preview={(study, screenIdx) => <FlowPreviewThumbnail flow={study} index={screenIdx} />}
      />
      {detail}
    </>
  )
}
