// Loads starter and per-ambient sound recordings for the showcase: prefers the local Vite dev manifest when
// editing WAVs on loopback, and falls back to the bundled `@acaprino/sigrid/sounds` chunks so static builds work too.
import { useEffect, useState } from 'react'
import { INTERACTION_SOUND_CUES, type AmbientId, type InteractionSoundSamples } from '../src'
import { loadAmbientSoundSamples, loadStarterSoundSamples } from '../src/sounds'

const pendingByUrl = new Map<string, Promise<InteractionSoundSamples | undefined>>()

function readManifest(url: string, fallback: () => Promise<InteractionSoundSamples>): Promise<InteractionSoundSamples | undefined> {
  let pending = pendingByUrl.get(url)
  if (!pending) {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
      ? fetch(url)
        .then(async (response) => {
          if (!response.ok) return undefined
          const raw: unknown = await response.json()
          if (typeof raw !== 'object' || raw === null) return undefined
          const samples = raw as Partial<InteractionSoundSamples>
          return INTERACTION_SOUND_CUES.every((cue) => typeof samples[cue] === 'string') ? (samples as InteractionSoundSamples) : undefined
        })
        .catch(() => undefined)
      : Promise.resolve(undefined)
    pending = local
      .then((found) => found ?? fallback().catch(() => undefined))
      .then((result) => {
        if (!result) pendingByUrl.delete(url)
        return result
      })
    pendingByUrl.set(url, pending)
  }
  return pending
}

export function readLocalSoundSamples(): Promise<InteractionSoundSamples | undefined> {
  return readManifest('/__sigrid/sounds/manifest.json', loadStarterSoundSamples)
}

export function readLocalAmbientSoundSamples(ambient: AmbientId): Promise<InteractionSoundSamples | undefined> {
  return readManifest(`/__sigrid/sounds/ambients/${ambient}/manifest.json`, () => loadAmbientSoundSamples(ambient))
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
