// Sound settings for a Sigrid app: preview the built-in library and assign sounds to interaction events.
import { useState } from 'react'
import { Disclosure } from '../components/disclosure'
import { SettingRow } from '../components/setting-row'
import { Icon } from '../icons'
import { INTERACTION_SOUND_CUES, playInteractionSound, type InteractionSoundCue, type InteractionSoundSamples } from '../internal/interaction-sound'
import {
  interactionSoundFor,
  INTERACTION_SOUNDS,
  isInteractionSoundName,
  recordedSoundName,
  type InteractionSoundName,
  type InteractionSoundPackId,
} from '../internal/interaction-sound-bank'
import { useMedia } from '../internal/media'
import { Button } from '../primitives/button'
import { Cluster, Column, Text } from '../primitives/layout'
import { Select } from '../primitives/select'
import { Slider } from '../primitives/slider'
import type { SigridLanguage } from '../languages'
import { DEFAULT_WORDS, useWords, type Words } from '../words'
import { ITALIAN_WORDS } from '../words-it'
import { SoundChoice } from './LookSettings'
import type { KeptSound } from './kept-sound'

/**
 * Labels for the sound preferences, built-in library and event assignments, in the app's language: the toolkit's words
 * (`Words['soundSettings']`), which a language pack of `WordsProvider` gives for every app.
 */
export type SoundSettingsText = Words['soundSettings']

/** The English labels for the sound settings and the built-in library: the toolkit's placeholders (`DEFAULT_WORDS.soundSettings`). */
export const DEFAULT_SOUND_SETTINGS_TEXT: SoundSettingsText = DEFAULT_WORDS.soundSettings

/** The Italian labels for the sound settings and the built-in library (`ITALIAN_WORDS.soundSettings`). */
export const ITALIAN_SOUND_SETTINGS_TEXT: SoundSettingsText = ITALIAN_WORDS.soundSettings

/**
 * The labels of the sound settings in each language the toolkit speaks (`SigridLanguage`), for an app that passes
 * `text` itself. An app that sets its language with `WordsProvider` needs none of these: `SoundSettings` reads its words there.
 */
export const SOUND_SETTINGS_TEXT_BY_LANGUAGE: Readonly<Record<SigridLanguage, SoundSettingsText>> = {
  en: DEFAULT_SOUND_SETTINGS_TEXT,
  it: ITALIAN_SOUND_SETTINGS_TEXT,
}

/** The app keeps the value with `useKeptSound` and passes it to `InteractionSound` for automatic playback. */
export type SoundSettingsProps = {
  value: KeptSound
  onChange: (next: Partial<KeptSound>) => void
  /** The words of these settings, for this one place. Absent: the toolkit's words (`WordsProvider`, `soundSettings`). */
  text?: SoundSettingsText | undefined
  /** Recorded sound set, shared with the app's `InteractionSound`. */
  samples?: InteractionSoundSamples | undefined
  /** Ambient sound pack used as the default for each cue, shared with the app's `InteractionSound`. Default `'corporate'`. */
  pack?: InteractionSoundPackId | undefined
  /** Pauses previews when the system asks for reduced motion. Default `true`. Pass the app's `InteractionSound` value. */
  respectReducedMotion?: boolean | undefined
}

/** Opt-in switch, output volume, on-demand audio previews, and a sound or silence for each UI event. */
export function SoundSettings({ value, onChange, text: ownText, samples, pack, respectReducedMotion = true }: SoundSettingsProps) {
  const words = useWords().soundSettings
  const text = ownText ?? words
  const [pickedSample, setPickedSample] = useState<InteractionSoundName | null>(null)
  const sample = pickedSample ?? interactionSoundFor(pack, 'commit')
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
        previewSound={value.sounds.toggle === undefined ? interactionSoundFor(pack, 'toggle') : value.sounds.toggle}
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
                setPickedSample(name)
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
          const fallbackSound = interactionSoundFor(pack, cue)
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
                      { value: 'default', label: text.defaultSound(samples ? text.sampleSounds?.[cue] ?? eventLabel : text.sounds[fallbackSound]) },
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
                      onClick={() => listen(assigned ?? fallbackSound)}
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
