// Isolated bench for the Sound system (`InteractionSound`, `SoundSettings`, `useKeptSound`, all 7 procedural packs,
// cue emission on commit/toggle/reject/detent/delete, volume/mute and prefers-reduced-motion gating).
import * as React from 'react'
import {
  INTERACTION_SOUND_CUES,
  INTERACTION_SOUND_PACK_IDS,
  InteractionSound,
  interactionSoundFor,
  isInteractionSoundPackId,
  playInteractionSound,
  type InteractionSoundPackId,
} from '../../src/index'
import { Button, Cluster, Column, Heading, Icon, Select, Separator, Switch, Text } from '../../src/primitives'
import { SoundSettings, useKeptSound } from '../../src/assemblies'

const PACK_OPTIONS = INTERACTION_SOUND_PACK_IDS.map((id) => ({
  value: id,
  label: id.charAt(0).toUpperCase() + id.slice(1),
}))

export default function SoundSystemBench() {
  const [sound, updateSound] = useKeptSound('sigrid-bench-sound-v1')
  const [pack, setPack] = React.useState<InteractionSoundPackId>('precision')
  const [respectReducedMotion, setRespectReducedMotion] = React.useState(true)
  const [liked, setLiked] = React.useState(false)
  const [commits, setCommits] = React.useState(0)
  const [holds, setHolds] = React.useState(0)
  const [auditionResult, setAuditionResult] = React.useState('')

  const auditionCurrentPack = () => {
    const played = INTERACTION_SOUND_CUES.filter((cue) =>
      playInteractionSound(interactionSoundFor(pack, cue), {
        volume: sound.volume,
        respectReducedMotion,
      }),
    )
    setAuditionResult(`${pack}:${played.length}`)
  }

  return (
    <Column gap="lg">
      <InteractionSound
        enabled={sound.enabled}
        pack={pack}
        volume={sound.volume}
        sounds={sound.sounds}
        respectReducedMotion={respectReducedMotion}
      />

      <Column gap="xs">
        <Heading level={1}>Sound system bench</Heading>
        <Text variant="muted" data-testid="sound-telemetry">
          enabled:{String(sound.enabled)} pack:{pack} vol:{Math.round(sound.volume * 100)} commits:{commits} holds:{holds} audition:{auditionResult || 'none'}
        </Text>
      </Column>

      <Column gap="sm">
        <Heading level={2}>Pack and interactive cue triggers</Heading>
        <Cluster gap="sm" wrap align="center">
          <Select
            aria-label="Sound pack"
            options={PACK_OPTIONS}
            value={pack}
            onValueChange={(next) => {
              if (isInteractionSoundPackId(next)) setPack(next)
            }}
          />
          <Button variant="outline" onClick={auditionCurrentPack} data-testid="audition-pack">
            Audition all cues
          </Button>
          <Switch
            aria-label="Respect reduced motion"
            checked={respectReducedMotion}
            onCheckedChange={setRespectReducedMotion}
          >
            Respect reduced motion
          </Switch>
        </Cluster>

        <Cluster gap="sm" wrap align="center">
          <Button onAction={() => setCommits((n) => n + 1)}>
            Commit action
          </Button>
          <Button
            variant="ghost"
            pop
            aria-pressed={liked}
            onClick={() => setLiked((v) => !v)}
          >
            <Icon name="love" filled={liked} /> Toggle like
          </Button>
          <Button
            variant="outline"
            disabled
            disabledReason="Unavailable right now"
          >
            Blocked action
          </Button>
          <Button
            variant="destructive"
            hold={350}
            holdText="Keep holding…"
            confirmText="Held"
            onAction={() => setHolds((n) => n + 1)}
            data-testid="sound-hold-btn"
          >
            Hold for detent
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      <Column gap="sm">
        <Heading level={2}>Sound settings</Heading>
        <SoundSettings
          value={sound}
          onChange={updateSound}
          pack={pack}
          respectReducedMotion={respectReducedMotion}
        />
      </Column>
    </Column>
  )
}
