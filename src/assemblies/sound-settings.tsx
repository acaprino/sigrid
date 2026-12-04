// Sound settings for a Sigrid app: preview the built-in library and assign sounds to interaction events.
import { useState } from 'react'
import { Disclosure } from '../components/disclosure'
import { SettingRow } from '../components/setting-row'
import { Icon } from '../icons'
import { INTERACTION_SOUND_CUES, playInteractionSound, type InteractionSoundCue, type InteractionSoundSamples } from '../internal/interaction-sound'
import { INTERACTION_SOUNDS, isInteractionSoundName, recordedSoundName, type InteractionSoundName } from '../internal/interaction-sound-bank'
import { useMedia } from '../internal/media'
import { Button } from '../primitives/button'
import { Cluster, Column, Text } from '../primitives/layout'
import { Select } from '../primitives/select'
import { Slider } from '../primitives/slider'
import { SoundChoice, type SoundChoiceText } from './LookSettings'
import type { KeptSound } from './kept-sound'

/** Labels for the sound preferences, built-in library and event assignments, in the app's language. */
export type SoundSettingsText = {
  enabled: SoundChoiceText
  volume: string
  library: string
  play: string
  muted: string
  reducedMotion: string
  unavailable: string
  assignments: string
  /** Accessible name of the button that auditions an event's current assignment. */
  playEvent?: ((event: string) => string) | undefined
  defaultSound: (name: string) => string
  silent: string
  events: Readonly<Record<InteractionSoundCue, string>>
  sounds: Readonly<Record<InteractionSoundName, string>>
  /** Names for recordings. When absent, the event labels name the recordings. */
  sampleSounds?: Readonly<Record<InteractionSoundCue, string>> | undefined
}

/** English labels for the sound settings and the built-in library. */
export const DEFAULT_SOUND_SETTINGS_TEXT: SoundSettingsText = {
  enabled: { label: 'Interaction sounds', hint: 'Play a short sound for supported actions and state changes.' },
  volume: 'Sound volume',
  library: 'Sound library',
  play: 'Listen',
  muted: 'Raise the volume to listen.',
  reducedMotion: 'Sounds are paused while reduced motion is enabled.',
  unavailable: 'Audio playback is unavailable.',
  assignments: 'Sounds by event',
  playEvent: (event) => `Listen to ${event.toLowerCase()}`,
  defaultSound: (name) => `Default · ${name}`,
  silent: 'Silent',
  events: {
    commit: 'Action completed',
    toggle: 'Switch or checkbox changed',
    delete: 'Item deleted',
    reject: 'Action rejected',
    undo: 'Action undone',
    detent: 'Step or gesture threshold',
    cue: 'Feedback signal',
  },
  sampleSounds: {
    commit: 'Confirm',
    toggle: 'Switch',
    delete: 'Delete',
    reject: 'Error',
    undo: 'Undo',
    detent: 'Step',
    cue: 'Signal',
  },
  sounds: {
    commit: 'Classic · Double tap',
    toggle: 'Classic · Snap',
    delete: 'Classic · Drop',
    reject: 'Classic · Double thud',
    undo: 'Classic · Return',
    detent: 'Classic · Tick',
    cue: 'Classic · Ping',
    'felt-rise': 'Felt · Rise',
    'felt-click': 'Felt · Click',
    'felt-drop': 'Felt · Drop',
    'felt-thud': 'Felt · Double thud',
    'felt-return': 'Felt · Return',
    'felt-tick': 'Felt · Tick',
    'felt-ping': 'Felt · Ping',
  },
}

/** The app keeps the value with `useKeptSound` and passes it to `InteractionSound` for automatic playback. */
export type SoundSettingsProps = {
  value: KeptSound
  onChange: (next: Partial<KeptSound>) => void
  text?: SoundSettingsText | undefined
  /** Recorded sound set, shared with the app's `InteractionSound`. */
  samples?: InteractionSoundSamples | undefined
  /** Pauses previews when the system asks for reduced motion. Default `true`. Pass the app's `InteractionSound` value. */
  respectReducedMotion?: boolean | undefined
}

/** Opt-in switch, output volume, on-demand audio previews, and a sound or silence for each UI event. */
export function SoundSettings({ value, onChange, text = DEFAULT_SOUND_SETTINGS_TEXT, samples, respectReducedMotion = true }: SoundSettingsProps) {
  const [sample, setSample] = useState<InteractionSoundName>('commit')
  const [unavailable, setUnavailable] = useState(false)
  const reduce = useMedia('(prefers-reduced-motion: reduce)') && respectReducedMotion
  const previewDisabled = reduce ? text.reducedMotion : value.volume === 0 ? text.muted : undefined
  const soundNames = samples ? INTERACTION_SOUND_CUES : INTERACTION_SOUNDS
  const library = soundNames.map((name) => ({
    value: name,
    label: samples ? text.sampleSounds?.[recordedSoundName(name)] ?? text.events[recordedSoundName(name)] : text.sounds[name],
  }))
  const percentage = Math.round(value.volume * 100)

  function listen(sound: InteractionSoundName) {
    setUnavailable(false)
    if (!playInteractionSound(sound, {
      samples,
      volume: value.volume,
      respectReducedMotion,
      onPlaybackError: () => setUnavailable(true),
    })) setUnavailable(true)
  }

  function assign(cue: InteractionSoundCue, sound: string) {
    const sounds = { ...value.sounds }
    if (sound === 'default') delete sounds[cue]
    else if (sound === 'silent') sounds[cue] = null
    else if (isInteractionSoundName(sound)) sounds[cue] = sound
    else return
    onChange({ sounds })
  }

  return (
    <Column>
      <SoundChoice
        enabled={value.enabled}
        onEnabled={(enabled) => onChange({ enabled })}
        text={text.enabled}
        volume={value.volume}
        samples={samples}
        respectReducedMotion={respectReducedMotion}
        previewSound={value.sounds.toggle === undefined ? 'toggle' : value.sounds.toggle}
      />
      <SettingRow
        label={text.volume}
        description={`${percentage}%`}
        control={
          <Slider
            aria-label={text.volume}
            feedback={false}
            min={0}
            max={100}
            value={percentage}
            onValueChange={(volume) => {
              setUnavailable(false)
              onChange({ volume: volume / 100 })
            }}
          />
        }
      />
      <SettingRow
        label={text.library}
        control={
          <Cluster>
            <Select
              aria-label={text.library}
              options={library}
              value={samples ? recordedSoundName(sample) : sample}
              onValueChange={(name) => {
                if (!isInteractionSoundName(name)) return
                setSample(name)
                setUnavailable(false)
              }}
            />
            <Button
              variant="outline"
              disabled={previewDisabled !== undefined}
              disabledReason={previewDisabled}
              onClick={() => listen(sample)}
            >
              <Icon name="play" /> {text.play}
            </Button>
          </Cluster>
        }
      />
      {unavailable && <Text role="status">{text.unavailable}</Text>}
      <Disclosure label={text.assignments}>
        {INTERACTION_SOUND_CUES.map((cue) => {
          const assigned = value.sounds[cue]
          const eventLabel = text.events[cue]
          const disabledReason = assigned === null ? text.silent : previewDisabled
          return (
            <SettingRow
              key={cue}
              label={eventLabel}
              control={
                <Cluster gap="xs" wrap={false}>
                  <Select
                    aria-label={eventLabel}
                    options={[
                      { value: 'default', label: text.defaultSound(samples ? text.sampleSounds?.[cue] ?? eventLabel : text.sounds[cue]) },
                      { value: 'silent', label: text.silent },
                      ...library,
                    ]}
                    value={assigned === null ? 'silent' : samples && assigned ? recordedSoundName(assigned) : assigned ?? 'default'}
                    onValueChange={(name) => assign(cue, name)}
                  />
                  {text.playEvent && (
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={text.playEvent(eventLabel)}
                      disabled={disabledReason !== undefined}
                      disabledReason={disabledReason}
                      onClick={() => listen(assigned ?? cue)}
                    >
                      <Icon name="play" />
                    </Button>
                  )}
                </Cluster>
              }
            />
          )
        })}
      </Disclosure>
    </Column>
  )
}
