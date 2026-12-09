// Loads starter and per-ambient local sound recordings when the showcase is served from a local Sigrid checkout.
import { useEffect, useState } from 'react'
import { INTERACTION_SOUND_CUES, type AmbientId, type InteractionSoundSamples } from '../src'

const pendingByUrl = new Map<string, Promise<InteractionSoundSamples | undefined>>()

function readManifest(url: string): Promise<InteractionSoundSamples | undefined> {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return Promise.resolve(undefined)
  let pending = pendingByUrl.get(url)
  if (!pending) {
    pending = fetch(url)
      .then(async (response) => {
        if (!response.ok) return undefined
        const samples = await response.json() as InteractionSoundSamples
        return INTERACTION_SOUND_CUES.every((cue) => typeof samples[cue] === 'string') ? samples : undefined
      })
      .catch(() => undefined)
    pendingByUrl.set(url, pending)
  }
  return pending
}

export function readLocalSoundSamples(): Promise<InteractionSoundSamples | undefined> {
  return readManifest('/__sigrid/sounds/manifest.json')
}

export function readLocalAmbientSoundSamples(ambient: AmbientId): Promise<InteractionSoundSamples | undefined> {
  return readManifest(`/__sigrid/sounds/ambients/${ambient}/manifest.json`)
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

export function useLocalAmbientSoundSamples(ambient: AmbientId | null): InteractionSoundSamples | undefined {
  const [loaded, setLoaded] = useState<{ ambient: AmbientId; samples: InteractionSoundSamples | undefined } | null>(null)
  useEffect(() => {
    if (!ambient) return
    let active = true
    void readLocalAmbientSoundSamples(ambient).then((localSamples) => {
      if (active) setLoaded({ ambient, samples: localSamples })
    })
    return () => { active = false }
  }, [ambient])
  return ambient && loaded?.ambient === ambient ? loaded.samples : undefined
}
