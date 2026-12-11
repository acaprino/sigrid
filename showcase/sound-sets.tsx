// The sound page of the showcase: audition each of the seven Web Audio interaction sound packs cue by cue, then hear
// the chosen pack answer live controls.
import * as React from 'react'
import {
  INTERACTION_SOUND_CUES, INTERACTION_SOUND_PACK_IDS, InteractionProvider, InteractionSound, createInteractionBridge,
  interactionSoundFor, isInteractionSoundPackId, playInteractionSound, useWords,
  type InteractionSoundCue, type InteractionSoundPackId,
} from '../src/index'
import { Badge, Button, Card, Checkbox, Cluster, Column, Heading, Icon, Select, Separator, Slider, Switch, Text } from '../src/primitives'
import { SettingRow } from '../src/components'
import { CommandsProvider, type KeptSound } from '../src/assemblies'
import { Row, Section, See } from './parts'

const PACK_LABELS: Readonly<Record<InteractionSoundPackId, string>> = {
  corporate: 'Corporate (Dreamdiver)',
  neotokyo: 'Neo-Tokyo',
  desk: 'Desk (Margin)',
  kinetic: 'Kinetic',
  focus: 'Focus (Ashfall)',
  warm: 'Warm',
  editorial: 'Editorial',
}

const PACK_OPTIONS: readonly { value: InteractionSoundPackId; label: string }[] = INTERACTION_SOUND_PACK_IDS.map((id) => ({
  value: id,
  label: PACK_LABELS[id],
}))

/** Milliseconds between two cues of «Play all seven», long enough for each to end before the next. */
const SEQUENCE_GAP_MS = 520

export function SoundSetsSection({ sound, onSound, animated }: { sound: KeptSound; onSound: (next: Partial<KeptSound>) => void; animated: boolean }) {
  const words = useWords().soundSettings
  const [pack, setPack] = React.useState<InteractionSoundPackId>(() => {
    const raw = new URLSearchParams(location.search).get('pack') ?? new URLSearchParams(location.search).get('ambient')
    return isInteractionSoundPackId(raw) ? raw : 'corporate'
  })
  const [unavailable, setUnavailable] = React.useState(false)
  const [playing, setPlaying] = React.useState<InteractionSoundCue | null>(null)
  const [bridge] = React.useState(createInteractionBridge)
  const timers = React.useRef<number[]>([])
  const [level, setLevel] = React.useState(40)

  const volume = sound.volume
  const percentage = Math.round(volume * 100)
  const blocked = volume === 0 ? words.muted : undefined

  const stop = React.useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer)
    timers.current = []
    setPlaying(null)
  }, [])
  React.useEffect(() => stop, [stop])
  // Another pack: a running sequence would go on in the old one.
  React.useEffect(stop, [pack, stop])

  function listen(cue: InteractionSoundCue) {
    setUnavailable(false)
    const requested = playInteractionSound(interactionSoundFor(pack, cue), {
      volume,
      respectReducedMotion: false,
      onPlaybackError: () => setUnavailable(true),
    })
    if (!requested) setUnavailable(true)
  }

  function listenAll() {
    stop()
    INTERACTION_SOUND_CUES.forEach((cue, index) => {
      timers.current.push(window.setTimeout(() => {
        setPlaying(cue)
        listen(cue)
      }, index * SEQUENCE_GAP_MS))
    })
    timers.current.push(window.setTimeout(() => setPlaying(null), INTERACTION_SOUND_CUES.length * SEQUENCE_GAP_MS))
  }

  return (
    <Section
      id="sound-sets"
      title="Sound sets"
      unframed
      note="Seven procedural Web Audio interaction sound packs covering Sigrid's five built-in themes plus extra moods, each with a synthesized cue for the seven events an app answers at zero audio bytes. Listen to each cue here, then hear the pack on real controls."
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card pad="lg" gap="md">
          <Column gap="xs">
            <Heading level={2} size="card">Listen to a set</Heading>
            <Text variant="muted">Choose a pack, then play one event or all seven in order.</Text>
          </Column>
          <Cluster gap="sm" align="center" wrap>
            <div className="w-52 max-w-full min-w-0">
              <Select
                aria-label="Sound set"
                options={PACK_OPTIONS}
                value={pack}
                animated={animated}
                onValueChange={(value) => { if (isInteractionSoundPackId(value)) setPack(value) }}
              />
            </div>
            <Badge variant="outline">Web Audio</Badge>
          </Cluster>
          <SettingRow
            label={words.volume}
            description={`${percentage}%`}
            control={
              <Slider
                aria-label={words.volume}
                feedback={false}
                min={0}
                max={100}
                value={percentage}
                onValueChange={(next) => onSound({ volume: next / 100 })}
              />
            }
          />
          <Column>
            {INTERACTION_SOUND_CUES.map((cue) => (
              <SettingRow
                key={cue}
                label={
                  <Cluster gap="xs" align="center">
                    {words.events[cue]}
                    {playing === cue ? <Badge tone="spot">Playing</Badge> : null}
                  </Cluster>
                }
                description={words.sounds[interactionSoundFor(pack, cue)]}
                control={
                  <Button
                    variant="outline"
                    size="sm"
                    data-sound-cue={cue}
                    aria-label={words.playEvent?.(words.events[cue]) ?? `${words.play}: ${words.events[cue]}`}
                    disabled={blocked !== undefined}
                    disabledReason={blocked}
                    onClick={() => { stop(); listen(cue) }}
                  >
                    <Icon name="play" /> {words.play}
                  </Button>
                }
              />
            ))}
          </Column>
          <Cluster gap="sm" align="center" wrap>
            <Button variant="outline" disabled={blocked !== undefined} disabledReason={blocked} onClick={listenAll}>
              <Icon name="play" /> Play all seven
            </Button>
            {unavailable ? <Text role="status" variant="note">{words.unavailable}</Text> : null}
          </Cluster>
        </Card>

        <Card pad="lg" gap="lg">
          <Column gap="xs">
            <Heading level={2} size="card">Hear it in use</Heading>
            <Text variant="muted">These controls always answer with the set chosen beside them, whatever the showcase's own switch says.</Text>
          </Column>
          <InteractionProvider bridge={bridge}>
            <CommandsProvider palette={false} keysIn="[data-sound-sets-live]">
              <InteractionSound enabled volume={volume} pack={pack} respectReducedMotion={false} />
              <Column gap="lg" data-sound-sets-live="">
                <Row label="Complete, delete, refuse">
                  <Cluster gap="sm" wrap>
                    <Button variant="outline" size="sm" confirmText="Saved" onAction={() => true}>Save</Button>
                    <Button variant="outline" size="sm" tone="delete" onAction={() => true}>Delete</Button>
                    <Button variant="outline" size="sm" onAction={() => false}>Refuse</Button>
                  </Cluster>
                </Row>
                <Row label="Switch and tick">
                  <Switch defaultChecked animated={animated}>Reminders</Switch>
                  <Checkbox label="Weekly summary" animated={animated} />
                </Row>
                <Row label="Step by step">
                  <div className="w-full">
                    <Slider aria-label="Level" min={0} max={100} step={10} value={level} onValueChange={setLevel} />
                  </div>
                </Row>
              </Column>
            </CommandsProvider>
          </InteractionProvider>
          <Separator decorative />
          <Switch checked={sound.enabled} onCheckedChange={(enabled) => onSound({ enabled })} animated={animated}>
            {words.enabled.label} across the showcase
          </Switch>
          <Row label="Hear a set in a whole app">
            <See view="theme-dreamdiver">Themes</See>
            <See view="adhd-flows" id="adhd-sensory">Sensory profile</See>
          </Row>
        </Card>
      </div>
    </Section>
  )
}
