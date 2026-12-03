// Loads the starter recordings when the showcase is served from the local Sigrid checkout.
import { useEffect, useState } from 'react'
import { INTERACTION_SOUND_CUES, type InteractionSoundSamples } from '../src'

let pending: Promise<InteractionSoundSamples | undefined> | undefined

export function readLocalSoundSamples(): Promise<InteractionSoundSamples | undefined> {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return Promise.resolve(undefined)
  pending ??= fetch('/__sigrid/sounds/manifest.json')
    .then(async (response) => {
      if (!response.ok) return undefined
      const samples = await response.json() as InteractionSoundSamples
      return INTERACTION_SOUND_CUES.every((cue) => typeof samples[cue] === 'string') ? samples : undefined
    })
    .catch(() => undefined)
  return pending
}

export function useLocalSoundSamples(): InteractionSoundSamples | undefined {
  const [samples, setSamples] = useState<InteractionSoundSamples>()
  useEffect(() => {
    let active = true
    void readLocalSoundSamples().then((localSamples) => {
      if (active) setSamples(localSamples)
    })
    return () => { active = false }
  }, [])
  return samples
}
